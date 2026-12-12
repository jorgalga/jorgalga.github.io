// Convierte los .md de src/content (proyectos y diario) en módulos JS, validando sus datos.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { marked } from 'marked'
import type { Plugin } from 'vite'
import { parse } from 'yaml'
import type { ZodType, z } from 'zod'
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

/** {{compare /antes.jpg /despues.jpg}}: dos capturas superpuestas con una línea que se arrastra. */
const compare = (before: string, after: string) =>
  `<figure class="compare" style="--pos: 50%"><img src="${before}" alt="Before"><img src="${after}" alt="After"><span class="tag before">Before</span><span class="tag after">After</span><input type="range" min="0" max="100" value="50" aria-label="Compare before and after"></figure>`

/** Un bloque entre «:::note Título» y «:::» sale como nota destacada. */
const note = (title: string, text: string) =>
  `<aside class="note">${title ? `<p class="note-title">${esc(title)}</p>` : ''}${marked.parse(text, { async: false })}</aside>`

/** {{youtube ID}} en una línea sola se convierte en el vídeo incrustado. */
function markdown(text: string): string {
  const withVideos = text.replace(
    /^\{\{youtube ([\w-]{11})\}\}[ \t]*$/gm,
    (_, id) =>
      `<div class="embed"><iframe src="https://www.youtube.com/embed/${id}?rel=0" title="YouTube video" loading="lazy" allow="autoplay; encrypted-media; fullscreen"></iframe></div>`,
  )
  const withBlocks = withVideos
    .replace(/^\{\{compare ([^\s"<>}]+) ([^\s"<>}]+)\}\}[ \t]*$/gm, (_, before, after) => compare(before, after))
    .replace(/^:::note[ \t]*(.*)\n([\s\S]*?)\n:::[ \t]*$/gm, (_, title, body) => note(title.trim(), body))
  return marked.parse(withBlocks.trim(), { async: false })
}

const SITE = 'https://jorgalga.github.io'
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const plain = (html: string) => html.replace(/<\/(p|li|h\d)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const shorten = (text: string) => (text.length > 200 ? `${text.slice(0, 200).replace(/\s\S*$/, '')}…` : text)
const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE}${path}`)

/** Cambia el contenido de una etiqueta <meta> de la página (por propiedad o nombre). */
function setMeta(html: string, key: string, value: string): string {
  const tag = new RegExp(`(<meta[^>]*(?:property|name)="${key}"[^>]*content=")[^"]*(")`)
  return html.replace(tag, `$1${esc(value)}$2`)
}

interface SharePage {
  /** Ruta de la página (p. ej. diary/mi-entrada) */
  path: string
  title: string
  description: string
  /** Dirección absoluta de la imagen para compartir */
  image?: string
  /** Contenido que ven los buscadores y robots que no ejecutan JavaScript */
  body: string
  /** Solo las entradas del diario: fecha AAAA-MM-DD y texto completo, para el RSS */
  date?: string
  html?: string
}

function readFrontmatter(file: string) {
  const parts = readFileSync(file, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  return parts ? { data: withoutEmpty(parse(parts[1]!)), text: parts[2]! } : undefined
}

function coverOf(project: z.infer<typeof projectSchema>): string | undefined {
  if (project.cover) return project.cover.image
  for (const item of project.media) {
    if (item.type === 'image') return item.src
    if (item.type === 'video') return item.poster
    if (item.type === 'youtube') return `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`
    if (item.preview) return `https://i.ytimg.com/vi/${item.preview}/hqdefault.jpg`
  }
  for (const { url } of project.links) {
    const id = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/)?.[1]
    if (id) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
  }
}

function collectPages(root: string): SharePage[] {
  const pages: SharePage[] = []
  const dir = (name: string) => resolve(root, 'src/content', name)
  const files = (name: string) => (existsSync(dir(name)) ? readdirSync(dir(name)).filter((f) => f.endsWith('.md')) : [])

  for (const file of files('diary')) {
    const name = file.match(/^(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md$/i)
    const doc = readFrontmatter(resolve(dir('diary'), file))
    const post = doc && diarySchema.safeParse(doc.data)
    if (!name || !post?.success || post.data.draft) continue
    const html = markdown(doc!.text)
    const description = post.data.summary ?? shorten(plain(html))
    pages.push({
      path: `diary/${name[2]}`,
      title: post.data.title,
      description,
      image: absolute(post.data.cover ?? '/static/share.jpg'),
      body: `<article><h1>${esc(post.data.title)}</h1><p>${esc(post.data.date)}</p>${html}</article>`,
      date: post.data.date,
      html,
    })
  }

  const clients: { clients: { id: string; name: string }[] } = JSON.parse(readFileSync(resolve(root, 'src/content/clients.json'), 'utf8'))
  for (const file of files('projects')) {
    const name = file.match(/^(PR\d{6}[a-z]?)-([a-z0-9-]+)\.md$/i)
    const doc = readFrontmatter(resolve(dir('projects'), file))
    const project = doc && projectSchema.safeParse(doc.data)
    if (!name || !project?.success || project.data.draft) continue
    const slug = name[2]!.toLowerCase()
    const html = markdown(doc!.text)
    const client = clients.clients.find((c) => c.id === project.data.client)?.name
    const fallback = [project.data.title, client, project.data.year].filter(Boolean).join(' · ')
    const cover = coverOf(project.data)
    pages.push({
      path: `projects/${slug}`,
      title: project.data.title,
      description: shorten(plain(html)) || fallback,
      image: absolute(cover ?? '/static/share.jpg'),
      body: `<article><h1>${esc(project.data.title)}</h1><p>${esc(fallback)}</p>${html}</article>`,
    })
  }
  return pages
}

/** Secciones de la web, cada una con su página. */
const SECTIONS: { path: string; title: string; hidden?: boolean }[] = [
  { path: 'studio', title: 'Studio' },
  { path: 'portfolio', title: 'Portfolio' },
  { path: 'lab', title: 'Lab' },
  { path: 'diary', title: 'Dev Diary' },
  { path: 'about', title: 'About' },
  { path: 'contact', title: 'Contact' },
  { path: 'cv', title: 'CV' },
  // sin interés para los buscadores
  { path: 'projects', title: 'Portfolio', hidden: true },
  { path: 'edit', title: 'Edit mode', hidden: true },
]

function renderSection(indexHtml: string, { path, title, hidden }: (typeof SECTIONS)[number]): string {
  const url = `${SITE}/${path}/`
  let html = indexHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)} · GeeGee Works Studios</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
  html = setMeta(html, 'og:url', url)
  html = setMeta(html, 'og:title', `${title} · GeeGee Works Studios`)
  return hidden ? html.replace('</head>', '    <meta name="robots" content="noindex">\n  </head>') : html
}

/**
 * Los previsualizadores (WhatsApp, LinkedIn, X...) y muchos buscadores no ejecutan JavaScript.
 * Por eso cada entrada del diario y cada proyecto tiene una página real (/diary/<slug>/, /projects/<slug>/)
 * con su título, descripción, imagen y texto. La web arranca sobre ella y sustituye ese texto.
 */
function renderPage(indexHtml: string, page: SharePage): string {
  const url = `${SITE}/${page.path}/`
  const title = `${page.title} · GeeGee Works Studios`
  let html = indexHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, '')
    .replace('<div id="app"></div>', `<div id="app"><div data-prerender>${page.body}</div></div>`)
  html = setMeta(html, 'description', page.description)
  html = setMeta(html, 'og:url', url)
  html = setMeta(html, 'og:type', 'article')
  html = setMeta(html, 'og:title', page.title)
  html = setMeta(html, 'og:description', page.description)
  html = setMeta(html, 'og:image', page.image ?? `${SITE}/static/share.jpg`)
  html = setMeta(html, 'og:image:alt', page.title)
  // con JavaScript no se llega a ver el texto suelto antes de que arranque la web
  return html.replace(
    '</head>',
    `    <script>document.documentElement.classList.add('js')</script>\n    <style>.js [data-prerender]{display:none}</style>\n  </head>`,
  )
}

/** Página para direcciones que no existen. Sin el script de la web, que se confundiría con la ruta. */
function notFoundPage(indexHtml: string): string {
  const html = indexHtml
    .replace(/<title>[^<]*<\/title>/, '<title>Page not found · GeeGee Works Studios</title>')
    .replace(/\s*<script type="module"[^>]*><\/script>/g, '')
    .replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
    .replace(/(<meta name="robots"[^>]*>)?\s*<\/head>/, '    <meta name="robots" content="noindex">\n  </head>')
    .replace(
      '<div id="app"></div>',
      `<div id="app"><main class="page" style="padding-top:20vh"><h1>Page not found</h1><p>That page doesn't exist (anymore).</p><p><a href="/">← Back to the home page</a></p></main></div>`,
    )
  return html
}

function sitemap(pages: SharePage[]): string {
  const urls = [
    `<url><loc>${SITE}/</loc></url>`,
    ...SECTIONS.filter((s) => !s.hidden).map((s) => `<url><loc>${SITE}/${s.path}/</loc></url>`),
    ...pages.map((p) => `<url><loc>${SITE}/${p.path}/</loc>${p.date ? `<lastmod>${p.date}</lastmod>` : ''}</url>`),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

function rssFeed(pages: SharePage[]): string {
  const posts = pages.filter((p) => p.date).sort((a, b) => b.date!.localeCompare(a.date!))
  const items = posts.map((p) => {
    const link = `${SITE}/${p.path}/`
    // en el lector las imágenes y enlaces propios deben ser absolutos
    const content = p.html!.replace(/(src|href)="\//g, `$1="${SITE}/`)
    return `<item><title>${esc(p.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(`${p.date}T12:00:00Z`).toUTCString()}</pubDate><description>${esc(p.description)}</description><content:encoded><![CDATA[${content.replace(/]]>/g, ']]&gt;')}]]></content:encoded></item>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n<channel>\n<title>GeeGee Works Studios · Dev Diary</title>\n<link>${SITE}/diary/</link>\n<description>Notes from the work in progress.</description>\n<language>en</language>\n${items.join('\n')}\n</channel>\n</rss>\n`
}

/**
 * Quita los borradores de las listas de ficheros de src/content/index.ts. Vaciarlos no basta:
 * su nombre, que suele llevar el título, seguiría escrito en el código publicado.
 */
function withoutDrafts(root: string, source: string): string {
  return source.replace(/'\.\/(projects|diary)\/\*\.md'/g, (pattern, folder: string) => {
    const dir = resolve(root, 'src/content', folder)
    const drafts = readdirSync(dir).filter((f) => f.endsWith('.md') && (readFrontmatter(resolve(dir, f))?.data as { draft?: boolean } | undefined)?.draft === true)
    return drafts.length ? JSON.stringify([`./${folder}/*.md`, ...drafts.map((f) => `!./${folder}/${f}`)]) : pattern
  })
}

export function projectContent(): Plugin {
  let root = process.cwd()
  let building = false

  return {
    name: 'project-content',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
      building = config.command === 'build'
    },
    generateBundle: {
      order: 'post', // cuando Vite ya ha generado el index.html final
      handler(_, bundle) {
        const index = bundle['index.html']
        if (index?.type !== 'asset') return
        const indexHtml = String(index.source)
        const pages = collectPages(root)
        const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
        for (const section of SECTIONS) emit(`${section.path}/index.html`, renderSection(indexHtml, section))
        for (const page of pages) emit(`${page.path}/index.html`, renderPage(indexHtml, page))
        emit('404.html', notFoundPage(indexHtml))
        emit('sitemap.xml', sitemap(pages))
        emit('feed.xml', rssFeed(pages))
      },
    },
    transform(source, id) {
      if (building && id.endsWith('/src/content/index.ts')) return { code: withoutDrafts(root, source), map: null }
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
        // un borrador no viaja con la web: ni siquiera queda dentro del código publicado
        if (data.draft) return { code: 'export default null', map: null }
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
        ...data.media.flatMap((m) => (m.type === 'image' ? [m.src] : m.type === 'video' ? [m.src, m.poster, ...(m.start ? [m.start] : [])] : [])),
      ])

      if (data.draft) return { code: 'export default null', map: null }

      const project = { ...data, file: fileName, id: name![1]!.toUpperCase(), slug: name![2]!.toLowerCase(), html }
      return { code: `export default ${JSON.stringify(project)}`, map: null }
    },
  }
}
