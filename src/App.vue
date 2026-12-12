<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ProjectModal from './components/ProjectModal.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import { findProject, hasDetail } from './content'
import { backdrop, page, sectionOf } from './router'

const route = useRoute()
const router = useRouter()
const selected = computed(() => {
  const project = route.path.startsWith('/projects/') ? findProject(String(route.params.slug)) : undefined
  return project && hasDetail(project) ? project : undefined
})
</script>

<template>
  <SiteHeader />
  <main>
    <!-- la clave reinicia buscador y filtros al pasar de Projects a Lab -->
    <RouterView v-slot="{ Component, route: shown }" :route="page">
      <component :is="Component" :key="sectionOf(shown) ?? shown.path" />
    </RouterView>
  </main>
  <ProjectModal :project="selected" @close="router.push(backdrop)" />
  <SiteFooter />
</template>
