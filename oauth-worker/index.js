// Inicio de sesión con GitHub para el panel /admin (Decap CMS), como Cloudflare Worker.
// Hace de intermediario: GitHub no deja guardar el «client secret» en una web estática.
//
//   /auth      → manda al visitante a GitHub para que autorice
//   /callback  → GitHub vuelve aquí con un código; se cambia por un token y se le pasa al panel
//
// Variables: ALLOWED_ORIGIN (la web), y los secretos GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET.
// El token solo se entrega a la ventana del panel de ALLOWED_ORIGIN. Y aunque alguien más iniciase sesión,
// GitHub solo le deja guardar cambios si tiene permiso de escritura en el repositorio.

const SCOPE = 'public_repo' // el repositorio es público; basta para guardar cambios en él

const page = (body, status = 200, headers = {}) =>
  new Response(`<!doctype html><meta charset="utf-8"><title>Login</title>${body}`, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })

const cookieState = (request) => /(?:^|;\s*)oauth_state=([\w-]+)/.exec(request.headers.get('cookie') ?? '')?.[1]

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/auth') {
      const state = crypto.randomUUID()
      const github = new URL('https://github.com/login/oauth/authorize')
      github.search = new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        redirect_uri: `${url.origin}/callback`,
        scope: SCOPE,
        state,
      })
      return new Response(null, {
        status: 302,
        headers: {
          location: github.toString(),
          'set-cookie': `oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`,
          'cache-control': 'no-store',
        },
      })
    }

    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code')
      const state = url.searchParams.get('state')
      if (!code || !state || state !== cookieState(request)) {
        return page('<p>Invalid or expired login. Close this window and try again.</p>', 400)
      }
      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: `${url.origin}/callback`,
        }),
      })
      const data = await response.json().catch(() => ({}))
      const origin = JSON.stringify(env.ALLOWED_ORIGIN)
      const message = data.access_token
        ? `authorization:github:success:${JSON.stringify({ token: data.access_token, provider: 'github' })}`
        : `authorization:github:error:${JSON.stringify({ message: data.error_description ?? 'GitHub login failed' })}`

      // Protocolo de Decap: avisa a la ventana del panel y, cuando esta responde, le entrega el resultado
      return page(
        `<script>
          const allowed = ${origin}
          const message = ${JSON.stringify(message)}
          window.addEventListener('message', (e) => {
            if (e.origin !== allowed) return
            window.opener.postMessage(message, allowed)
            window.close()
          })
          window.opener.postMessage('authorizing:github', allowed)
        </script><p>Signing in…</p>`,
        200,
        { 'set-cookie': 'oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' },
      )
    }

    return page('<p>GeeGee CMS login service.</p>', 404)
  },
}
