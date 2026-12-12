import clientData from './clients.json'
import type { Client, DiaryPost, Project } from './schema'

const files = import.meta.glob<Project | null>('./projects/*.md', { eager: true, import: 'default' })

/** Proyectos publicados: primero los fijados, luego del más reciente al más antiguo. */
export const projects: Project[] = Object.values(files)
  .filter((p) => p !== null) // los borradores llegan vacíos
  .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.id.localeCompare(a.id))

export const clients: Record<string, Client> = Object.fromEntries(
  clientData.clients.map(({ id, ...client }) => [id, client]),
)

const diaryFiles = import.meta.glob<DiaryPost | null>('./diary/*.md', { eager: true, import: 'default' })

/** Entradas del diario publicadas, de la más reciente a la más antigua. */
export const diary: DiaryPost[] = Object.values(diaryFiles)
  .filter((post) => post !== null)
  .sort((a, b) => b.date.localeCompare(a.date) || b.file.localeCompare(a.file))

export const findPost = (slug: string) => diary.find((post) => post.slug === slug)

/** Proyecto al que se refiere una entrada del diario (por el nombre de su fichero). */
export const projectOfPost = (post: DiaryPost) => projects.find((p) => p.file === post.project)

export type Section = 'studio' | 'portfolio' | 'lab'

const SECTION_OF_TYPE: Record<Project['type'], Section> = {
  studio: 'studio',
  professional: 'portfolio',
  personal: 'lab',
}

export function sectionOfProject(project: Project): Section {
  return SECTION_OF_TYPE[project.type]
}

const inSection = (section: Section) => projects.filter((p) => sectionOfProject(p) === section)

export const projectsIn: Record<Section, Project[]> = {
  studio: inSection('studio'),
  portfolio: inSection('portfolio'),
  lab: inSection('lab'),
}

export function hasDetail(project: Project): boolean {
  return project.media.length > 0 || project.html !== ''
}

const youtubeThumb = (id: string) => ({ image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` })

/** Imagen de la tarjeta: la miniatura o, si no hay, la primera foto o vídeo (también enlazado). */
export function coverFor(project: Project): { image: string; hover?: string } | undefined {
  if (project.cover) return project.cover
  for (const item of project.media) {
    if (item.type === 'image') return { image: item.src }
    if (item.type === 'video') return { image: item.poster }
    if (item.type === 'youtube') return youtubeThumb(item.id)
    if (item.preview) return youtubeThumb(item.preview)
  }
  for (const { url } of project.links) {
    const id = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/)?.[1]
    if (id) return youtubeThumb(id)
  }
}

/** Busca por slug. Los enlaces antiguos usaban un trozo del título (/#/Makers). */
export function findProject(key: string): Project | undefined {
  return projects.find((p) => p.slug === key) ?? projects.find((p) => p.title.includes(key))
}
