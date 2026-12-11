import { createRouter, createWebHashHistory, type RouteLocationNormalized } from 'vue-router'
import { findProject, sectionOfProject, type Section } from './content'
import AboutView from './views/AboutView.vue'
import ContactView from './views/ContactView.vue'
import CvView from './views/CvView.vue'
import HomeView from './views/HomeView.vue'
import ProjectsView from './views/ProjectsView.vue'

/** Lista a la que pertenece una ruta: la propia lista o la del proyecto abierto. */
export function sectionOf(route: RouteLocationNormalized): Section | undefined {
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
