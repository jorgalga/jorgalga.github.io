// Convierte los .md de src/content (proyectos y diario) en módulos JS, validando sus datos.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { marked } from 'marked'
import type { Plugin } from 'vite'
import { parse } from 'yaml'
import type { ZodType } from 'zod'
import { diarySchema, projectSchema } from '../src/content/schema.ts'

/** El CMS escribe campos vacíos como "" o null: se tratan como si no estuvieran. */
function withoutEmpty(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutEmpty)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== null && v !== undefined && v !== '')
        .map(([k, v]) => [k, withoutEmpty(v)]),
    )
  }
  return value
}

/** {{youtube ID}} en una línea sola se convierte en el vídeo incrustado. */
function markdown(text: string): string {
  const withVideos = text.replace(
    /^\{\{youtube ([\w-]{11})\}\}[ \t]*$/gm,
    (_, id) =>
      `<div class="embed"><iframe src="https://www.youtube.com/embed/${id}?rel=0" title="YouTube video" loading="lazy" allow="autoplay; encrypted-media; fullscreen"></iframe></div>`,
  )
  return marked.parse(withVideos.trim(), { async: false })
}

const SITE = 'https://jorgalga.github.io'
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Cambia el contenido de una etiqueta <meta>/<link> de la página (por propiedad o nombre). */
function setMeta(html: string, key: string, value: string): string {
  const tag = new RegExp(`(<meta[^>]*(?:property|name)="${key}"[^>]*content=")[^"]*(")`)
  return html.replace(tag, `$1${esc(value)}$2`)
}

/**
 * Los previsualizadores (WhatsApp, LinkedIn, X...) no ejecutan JavaScript ni leen lo que va tras el «#».
 * Por eso cada entrada del diario tiene también una página real en /diary/<slug>/ con su título e imagen,
 * que lleva a quien la abre a la entrada de verdad. Ese es el enlace para compartir.
 */
function sharePages(root: string, indexHtml: string): Record<string, string> {
  const dir = resolve(root, 'src/content/diary')
  const pages: Record<string, string> = {}
  if (!existsSync(dir)) return pages
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const parts = readFileSync(resolve(dir, file), 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
    const name = file.match(/^\d{4}-\d{2}-\d{2}-([a-z0-9-]+)\.md$/i)
    if (!parts || !name) continue
    const post = diarySchema.safeParse(withoutEmpty(parse(parts[1]!)))
    if (!post.success || post.data.draft) continue
    const slug = name[1]!
    const text = markdown(parts[2]!).replace(/<\/(p|li|h\d)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    const description = post.data.summary ?? (text.length > 200 ? `${text.slice(0, 200).replace(/\s\S*$/, '')}…` : text)
    const title = `${post.data.title} · GeeGee Works Studios`
    const url = `${SITE}/diary/${slug}/`
    let html = indexHtml
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
      .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
      .replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, '')
    html = setMeta(html, 'description', description)
    html = setMeta(html, 'og:url', url)
    html = setMeta(html, 'og:type', 'article')
    html = setMeta(html, 'og:title', post.data.title)
    html = setMeta(html, 'og:description', description)
    html = setMeta(html, 'og:image', `${SITE}${post.data.cover ?? '/static/share.jpg'}`)
    html = setMeta(html, 'og:image:alt', post.data.cover ? post.data.title : 'GeeGee Works Studios')
    // quien llega de verdad (no un robot) pasa a la entrada
    html = html.replace('</head>', `    <script>location.replace('/#/diary/${slug}')</script>\n  </head>`)
    pages[`diary/${slug}/index.html`] = html
  }
  return pages
}

export function projectContent(): Plugin {
  let root = process.cwd()

  return {
    name: 'project-content',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
    },
    generateBundle: {
      order: 'post', // cuando Vite ya ha generado el index.html final
      handler(_, bundle) {
        const index = bundle['index.html']
        if (index?.type !== 'asset') return
        for (const [fileName, source] of Object.entries(sharePages(root, String(index.source)))) {
          this.emitFile({ type: 'asset', fileName, source })
        }
      },
    },
    transform(source, id) {
      const kind = /\/src\/content\/projects\/[^/]+\.md$/.test(id)
        ? 'project'
        : /\/src\/content\/diary\/[^/]+\.md$/.test(id)
          ? 'diary'
          : undefined
      if (!kind) return

      const file = basename(id)
      const fail = (message: string): never => this.error(`${file}: ${message}`)

      const parts = source.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
      if (!parts) fail('falta el bloque de datos entre líneas ---')

      const validate = <T>(schema: ZodType<T>): T => {
        const result = schema.safeParse(withoutEmpty(parse(parts![1]!)))
        if (!result.success) {
          fail(result.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`).join('; '))
        }
        return result.data!
      }
      const checkFiles = (paths: (string | undefined)[]) => {
        for (const path of paths) {
          if (path && !existsSync(resolve(root, 'public' + path))) fail(`no existe public${path}`)
        }
      }
      const fileName = file.replace(/\.md$/, '')
      const html = markdown(parts![2]!)

      if (kind === 'diary') {
        const name = file.match(/^(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md$/i)
        if (!name) fail('el nombre debe ser como 2026-12-31-mi-entrada.md')
        const data = validate(diarySchema)
        checkFiles([data.cover])
        const post = { ...data, file: fileName, slug: name![2], html }
        return { code: `export default ${JSON.stringify(post)}`, map: null }
      }

      // El CMS crea los nombres en minúsculas (pr202612-...): se aceptan, y el id se normaliza
      const name = file.match(/^(PR\d{6}[a-z]?)-([a-z0-9-]+)\.md$/i)
      if (!name) fail('el nombre debe ser como PR202601-mi-proyecto.md')
      const data = validate(projectSchema)

      const clientsFile = resolve(root, 'src/content/clients.json')
      this.addWatchFile(clientsFile)
      const clients: { clients: { id: string }[] } = JSON.parse(readFileSync(clientsFile, 'utf8'))
      if (!clients.clients.some((c) => c.id === data.client)) fail(`el cliente "${data.client}" no está en clients.json`)

      checkFiles([
        data.cover?.image,
        data.cover?.hover,
        ...data.media.flatMap((m) => (m.type === 'image' ? [m.src] : m.type === 'video' ? [m.src, m.poster] : [])),
      ])

      const project = { ...data, file: fileName, id: name![1]!.toUpperCase(), slug: name![2]!.toLowerCase(), html }
      return { code: `export default ${JSON.stringify(project)}`, map: null }
    },
  }
}
