import { computed, ref } from 'vue'
import { createRouter, createWebHistory, START_LOCATION, type RouteLocationNormalizedLoaded } from 'vue-router'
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

/** Lista de proyectos que corresponde a una ruta. */
export function sectionOf(route: RouteLocationNormalizedLoaded): Section | undefined {
  if (route.path === '/studio') return 'studio'
  if (route.path === '/portfolio') return 'portfolio'
  if (route.path === '/lab') return 'lab'
}

/** Las direcciones /projects/… son una ficha que se abre encima de otra página. */
const isProject = (route: RouteLocationNormalizedLoaded) => route.path.startsWith('/projects/')

/** La página que queda detrás de la ficha: desde la que se abrió, o la portada si se llega por un enlace. */
export const backdrop = ref('/')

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
    // Detalle de un proyecto: la ficha la pinta App.vue sobre la página de detrás
    { path: '/projects/:slug', component: HomeView },
    // Direcciones antiguas, sin «projects» delante
    { path: '/:slug', redirect: (to) => `/projects/${findProject(String(to.params.slug))?.slug ?? to.params.slug}` },
  ],
  // Abrir o cerrar un detalle no debe mover la página de detrás
  scrollBehavior(to, from) {
    if (isProject(to) && from !== START_LOCATION) return false
    if (isProject(from) && to.fullPath === backdrop.value) return false
    return { top: 0 }
  },
})

/** La ruta de la página que se ve (o que queda detrás de la ficha abierta). */
export const page = computed((): RouteLocationNormalizedLoaded => {
  const route = router.currentRoute.value
  return isProject(route) ? (router.resolve(backdrop.value) as RouteLocationNormalizedLoaded) : route
})

// GitHub Pages sirve cada página como carpeta (/about/): dentro de la web se usa sin la barra final
router.beforeEach((to) =>
  to.path.length > 1 && to.path.endsWith('/') ? { path: to.path.slice(0, -1), query: to.query, replace: true } : true,
)

router.beforeEach((to, from) => {
  // al pasar de una ficha a otra, o con atrás y adelante, se conserva la que hubiera
  if (isProject(to) && !isProject(from)) backdrop.value = from === START_LOCATION ? '/' : from.fullPath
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
