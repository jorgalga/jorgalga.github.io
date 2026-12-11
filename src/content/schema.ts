// Modelo de datos del portfolio. Cada proyecto es un fichero en ./projects/
import { z } from 'zod'

/** Roles disponibles y el texto que se muestra en la web. */
export const ROLES = {
  game: 'Game development',
  frontend: 'Front-end development',
  fullstack: 'Full-stack development',
  wordpress: 'Wordpress development',
  'wordpress-backend': 'Wordpress back-end development',
  android: 'Cordova / Android',
  '3d': '3D Modeling',
  'graphic-design': 'Graphic design',
  video: 'Video editing',
  photography: 'Photography',
} as const

export type Role = keyof typeof ROLES

const url = z.string().regex(/^(https?:)?\/\//, 'debe ser una URL (http://, https:// o //)')
const localFile = z.string().startsWith('/', 'debe ser una ruta dentro de public/, empezando por /')

const media = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('image'), src: localFile, alt: z.string().optional() }),
  /** Vídeo propio (MP4 en public/), p. ej. un reel vertical */
  z.strictObject({
    type: z.literal('video'),
    src: localFile,
    poster: localFile,
    caption: z.string().optional(),
    /** Dónde está publicado (p. ej. Instagram) */
    link: url.optional(),
  }),
  z.strictObject({ type: z.literal('youtube'), id: z.string(), start: z.number().int().optional() }),
  z.strictObject({
    type: z.literal('youtube-playlist'),
    list: z.string(),
    /** id de un vídeo de la lista, para la miniatura de la tarjeta */
    preview: z.string().optional(),
  }),
])

export const projectSchema = z.strictObject({
  title: z.string().min(1),
  /** Opcional mientras el proyecto está sin completar */
  year: z.number().int().optional(),
  /** Clave de clients.json */
  client: z.string(),
  /**
   * studio: trabajo nuevo, lo único que sale en la portada.
   * professional: trabajo anterior (Portfolio). personal: Lab.
   */
  type: z.enum(['studio', 'professional', 'personal']),
  roles: z.array(z.enum(Object.keys(ROLES) as [Role, ...Role[]])).default([]),
  /** Aclaración bajo el título, p. ej. "Not Active" */
  note: z.string().optional(),
  /** Sale al principio de su lista, sin importar el año */
  pinned: z.boolean().default(false),
  /** Los borradores no se publican */
  draft: z.boolean().default(false),
  links: z.array(z.strictObject({ label: z.string(), url })).default([]),
  /** Miniatura de la tarjeta; `hover` se ve al pasar el ratón */
  cover: z.strictObject({ image: localFile, hover: localFile }).optional(),
  media: z.array(media).default([]),
})

export type Media = z.infer<typeof media>

export type Project = z.infer<typeof projectSchema> & {
  /** Primera parte del nombre del fichero (PR201402). Determina el orden. */
  id: string
  /** Resto del nombre del fichero (agora-table). Se usa en la URL. */
  slug: string
  /** Descripción ya convertida a HTML */
  html: string
}

export interface Client {
  name: string
  logo?: string
  url?: string
}
