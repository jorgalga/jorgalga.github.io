import clientData from './clients.json'
import type { Client, Project } from './schema'

const files = import.meta.glob<Project>('./projects/*.md', { eager: true, import: 'default' })

/** Proyectos publicados, del más reciente al más antiguo. */
export const projects: Project[] = Object.values(files)
  .filter((p) => !p.draft)
  .sort((a, b) => b.id.localeCompare(a.id))

export const clients: Record<string, Client> = clientData

export type Section = 'projects' | 'lab'

export const projectsIn: Record<Section, Project[]> = {
  projects: projects.filter((p) => p.type === 'professional'),
  lab: projects.filter((p) => p.type === 'personal'),
}

export function sectionOfProject(project: Project): Section {
  return project.type === 'personal' ? 'lab' : 'projects'
}

export function hasDetail(project: Project): boolean {
  return project.media.length > 0 || project.html !== ''
}

/** Imagen de la tarjeta: la miniatura o, si no hay, la primera foto o vídeo. */
export function coverFor(project: Project): { image: string; hover?: string } | undefined {
  if (project.cover) return project.cover
  for (const item of project.media) {
    if (item.type === 'image') return { image: item.src }
    if (item.type === 'youtube') return { image: `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg` }
  }
}

/** Busca por slug. Los enlaces antiguos usaban un trozo del título (#/Makers). */
export function findProject(key: string): Project | undefined {
  return projects.find((p) => p.slug === key) ?? projects.find((p) => p.title.includes(key))
}
