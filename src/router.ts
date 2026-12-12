import { createRouter, createWebHashHistory, type RouteLocationNormalized } from 'vue-router'
import { findPost, findProject, sectionOfProject, type Section } from './content'
import { toggleEditMode } from './editMode'
import { site } from './site'
import AboutView from './views/AboutView.vue'
import ContactView from './views/ContactView.vue'
import CvView from './views/CvView.vue'
import DiaryPostView from './views/DiaryPostView.vue'
import DiaryView from './views/DiaryView.vue'
import HomeView from './views/HomeView.vue'
import ProjectsView from './views/ProjectsView.vue'

/** Lista a la que pertenece una ruta: la propia lista o la del proyecto abierto. */
export function sectionOf(route: RouteLocationNormalized): Section | undefined {
  if (route.path.startsWith('/diary')) return undefined
  if (route.path === '/studio') return 'studio'
  if (route.path === '/portfolio') return 'portfolio'
  if (route.path === '/lab') return 'lab'
  const project = route.params.slug ? findProject(String(route.params.slug)) : undefined
  if (project) return sectionOfProject(project)
  return route.params.slug ? 'studio' : undefined
}

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/studio', component: ProjectsView },
    { path: '/portfolio', component: ProjectsView },
    { path: '/lab', component: ProjectsView },
    { path: '/about', component: AboutView },
    { path: '/cv', component: CvView },
    { path: '/contact', component: ContactView },
    { path: '/diary', component: DiaryView },
    { path: '/diary/:slug', component: DiaryPostView, props: true },
    // Activa o desactiva los enlaces «editar» en este navegador
    { path: '/edit', redirect: () => (toggleEditMode(), '/') },
    { path: '/projects', redirect: '/portfolio' },
    // Detalle de un proyecto: se abre sobre su lista (mantiene las URLs antiguas)
    { path: '/:slug', component: ProjectsView, props: true },
  ],
  // Abrir o cerrar un detalle no debe mover la lista
  scrollBehavior(to, from) {
    const section = sectionOf(to)
    if (section && section === sectionOf(from)) return false
    return { top: 0 }
  },
})

// Título de cada página en la pestaña. El del CV es el nombre que propone el navegador al guardar el PDF.
const base = `${site.brand.main} ${site.brand.accent} ${site.brand.sub}`
const pageTitles: Record<string, string> = {
  '/studio': 'Studio',
  '/portfolio': 'Portfolio',
  '/lab': 'Lab',
  '/about': 'About',
  '/contact': 'Contact',
  '/diary': 'Dev Diary',
}
router.afterEach((to) => {
  if (to.path === '/cv') {
    document.title = `CV - ${site.author}`
    return
  }
  const slug = to.params.slug ? String(to.params.slug) : undefined
  const title = to.path.startsWith('/diary/') ? findPost(slug!)?.title : slug ? findProject(slug)?.title : undefined
  const page = title ?? pageTitles[to.path]
  document.title = page ? `${page} · ${base}` : base
})
