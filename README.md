# jorgalga.github.io

Portfolio personal. Vue 3 + TypeScript + Vite.

## Arrancar en local

Necesita Node.js 22.12 o superior.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # comprueba tipos y genera dist/
npm run preview   # sirve dist/
```

## Añadir un proyecto

Crea un fichero en `src/content/projects/` llamado `PR<año><número>-<nombre-en-la-url>.md`.
Se ordenan por la primera parte, del más reciente al más antiguo.

```markdown
---
title: "Mi proyecto"
year: 2026
client: freelancer            # clave de src/content/clients.json
type: studio                  # studio (trabajo nuevo, sale en la portada),
                              # professional (Portfolio) o personal (Lab)
roles: [frontend, 3d]         # ver ROLES en src/content/schema.ts
note: "Not Active"            # opcional
draft: false                  # true para no publicarlo
pinned: false                 # true para que salga el primero de su lista
links:
  - label: site
    url: "https://example.com"
cover:                        # opcional; ficheros dentro de public/
  image: "/static/mi-miniatura-c.jpg"
  hover: "/static/mi-miniatura.jpg"
media:
  - type: image
    src: "/static/mi-foto.jpg"
    alt: "Descripción de la foto"
  - type: video                # vídeo propio, p. ej. un reel vertical (MP4 H.264 en public/)
    src: "/static/reels/mi-reel.mp4"
    poster: "/static/reels/mi-reel.jpg"
    caption: "Texto bajo el vídeo"       # opcional
    link: "https://www.instagram.com/p/..."   # opcional: sale como «View on Instagram»
  - type: youtube
    id: "dQw4w9WgXcQ"
    start: 30                 # opcional, en segundos
  - type: youtube-playlist
    list: "PL..."
    preview: "dQw4w9WgXcQ"    # opcional: vídeo de la lista que se usa de miniatura
---

Descripción en **Markdown**.
```

Si falta un campo, hay uno mal escrito o una imagen no existe, la compilación falla indicando el fichero.

## Editar el contenido con el CMS (Decap)

Los proyectos, el diario y el perfil se pueden editar desde un panel web en `/admin/`, sin tocar ficheros.
Cada guardado («Publish») es un commit en `master`, y GitHub Actions publica la web.

**En local** (sin iniciar sesión):

```bash
npm run dev    # la web
npm run cms    # en otra terminal: permite al panel guardar en tu carpeta
```

Abre <http://localhost:5173/admin/>. Los cambios quedan como ficheros sin commit.

**Enlaces «editar» en la web.** Visita `#/edit` una vez para activarlos en ese navegador (y otra vez para
quitarlos). Salen en cada proyecto, entrada del diario y en About, y abren su pantalla en el panel.
Solo los ves tú: se guardan en ese navegador y editar de verdad exige iniciar sesión en el panel.

**Qué se edita:** `Projects` (`src/content/projects`), `Dev Diary` (`src/content/diary`) y `Settings`
(perfil y lista de clientes). La configuración está en `public/admin/config.yml`.

**Dev Diary.** Cada entrada es un `.md` con título, fecha, texto, portada opcional y proyecto opcional. En el
texto, un vídeo de YouTube es una línea sola con `{{youtube ID}}` (el panel tiene un botón para ello).

**Ojo con los ficheros pesados.** El panel sube tal cual lo que le des. Los vídeos hay que comprimirlos antes
(MP4 H.264) y las fotos conviene dejarlas por debajo de 1,5 MB.

**Editar desde internet** usa un servicio de inicio de sesión con GitHub: un Cloudflare Worker (`oauth-worker/`).
Montaje, una sola vez:

1. En GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.
   *Homepage URL* `https://jorgalga.github.io`; *Authorization callback URL* `https://geegee-cms-auth.geegee-works.workers.dev/callback`.
   Apunta el *Client ID* y genera un *Client secret*.
2. Con una cuenta gratuita de Cloudflare, desde `oauth-worker/`:
   ```bash
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   ```
3. En `public/admin/config.yml`, descomenta `base_url` y pon la dirección del Worker. Commit y push.

Después, `https://jorgalga.github.io/admin/` pide entrar con GitHub. Solo puede guardar cambios quien tenga permiso
de escritura en el repositorio (tú). Hasta entonces `/admin/` solo sirve en local.

## CV

La página `#/cv` se genera con los datos de `src/content/profile.json` (los mismos que About).
Para actualizar el CV basta con editar ese fichero.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/content/` | Proyectos, clientes, perfil (About) y el modelo de datos |
| `src/components/`, `src/views/` | Interfaz |
| `src/intro/` | Animación de la portada (three.js) |
| `build/` | Plugin de Vite que lee y valida los proyectos |
| `public/` | Ficheros que se publican tal cual (imágenes, vídeo, webs antiguas) |

## Publicación

Cada push a `master` compila la web y la publica en GitHub Pages (`.github/workflows/deploy.yml`).

La primera vez hay que cambiar en GitHub **Settings → Pages → Build and deployment → Source** a **GitHub Actions**.
Hazlo antes de fusionar en `master`.
