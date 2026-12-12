import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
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

// Los enlaces antiguos llevaban «#» (/#/about, /#/mi-proyecto): se traducen antes de arrancar
if (location.hash.startsWith('#/')) history.replaceState(history.state, '', location.hash.slice(1))

export const router = createRouter({
  history: createWebHistory(),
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
    // Detalle de un proyecto: se abre sobre su lista
    { path: '/projects/:slug', component: ProjectsView, props: true },
    // Direcciones antiguas, sin «projects» delante
    { path: '/:slug', redirect: (to) => `/projects/${findProject(String(to.params.slug))?.slug ?? to.params.slug}` },
  ],
  // Abrir o cerrar un detalle no debe mover la lista
  scrollBehavior(to, from) {
    const section = sectionOf(to)
    if (section && section === sectionOf(from)) return false
    return { top: 0 }
  },
})

// GitHub Pages sirve cada página como carpeta (/about/): dentro de la web se usa sin la barra final
router.beforeEach((to) =>
  to.path.length > 1 && to.path.endsWith('/') ? { path: to.path.slice(0, -1), query: to.query, replace: true } : true,
)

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
