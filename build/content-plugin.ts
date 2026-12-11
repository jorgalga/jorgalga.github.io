// Convierte cada src/content/projects/*.md en un módulo JS, validando sus datos.
import { existsSync, readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { marked } from 'marked'
import type { Plugin } from 'vite'
import { parse } from 'yaml'
import { projectSchema } from '../src/content/schema.ts'

export function projectContent(): Plugin {
  let root = process.cwd()

  return {
    name: 'project-content',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
    },
    transform(source, id) {
      if (!/\/src\/content\/projects\/[^/]+\.md$/.test(id)) return

      const file = basename(id)
      const fail = (message: string): never => this.error(`${file}: ${message}`)

      const name = file.match(/^(PR\d{6}[a-z]?)-([a-z0-9-]+)\.md$/)
      if (!name) fail('el nombre debe ser como PR202601-mi-proyecto.md')

      const parts = source.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
      if (!parts) fail('falta el bloque de datos entre líneas ---')

      const result = projectSchema.safeParse(parse(parts![1]!))
      if (!result.success) {
        fail(result.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`).join('; '))
      }
      const data = result.data!

      const clientsFile = resolve(root, 'src/content/clients.json')
      this.addWatchFile(clientsFile)
      const clients = JSON.parse(readFileSync(clientsFile, 'utf8'))
      if (!(data.client in clients)) fail(`el cliente "${data.client}" no está en clients.json`)

      const files = [
        data.cover?.image,
        data.cover?.hover,
        ...data.media.flatMap((m) => (m.type === 'image' ? [m.src] : m.type === 'video' ? [m.src, m.poster] : [])),
      ]
      for (const path of files) {
        if (path && !existsSync(resolve(root, 'public' + path))) fail(`no existe public${path}`)
      }

      const project = {
        ...data,
        id: name![1],
        slug: name![2],
        html: marked.parse(parts![2]!.trim(), { async: false }),
      }
      return { code: `export default ${JSON.stringify(project)}`, map: null }
    },
  }
}
