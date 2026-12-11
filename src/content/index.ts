import clientData from './clients.json'
import type { Client, Project } from './schema'

const files = import.meta.glob<Project>('./projects/*.md', { eager: true, import: 'default' })

/** Proyectos publicados, del más reciente al más antiguo. */
export const projects: Project[] = Object.values(files)
  .filter((p) => !p.draft)
  .sort((a, b) => b.id.localeCompare(a.id))

export const clients: Record<string, Client> = clientData

export function hasDetail(project: Project): boolean {
  return project.media.length > 0 || project.html !== ''
}

/** Busca por slug. Los enlaces antiguos usaban un trozo del título (#/Makers). */
export function findProject(key: string): Project | undefined {
  return projects.find((p) => p.slug === key) ?? projects.find((p) => p.title.includes(key))
}
