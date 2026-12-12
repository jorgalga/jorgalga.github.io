<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ComingSoon from '../components/ComingSoon.vue'
import EditLink from '../components/EditLink.vue'
import ProjectGrid from '../components/ProjectGrid.vue'
import ProjectModal from '../components/ProjectModal.vue'
import ServicesList from '../components/ServicesList.vue'
import SupportButton from '../components/SupportButton.vue'
import WireVisual from '../components/WireVisual.vue'
import { clients, findProject, hasDetail, projectsIn } from '../content'
import { ROLES, type Role } from '../content/schema'
import { sectionOf } from '../router'

const props = defineProps<{ slug?: string }>()
const router = useRouter()

// La misma vista sirve para Studio, Portfolio y Lab
const PAGES = {
  studio: { title: 'Studio', intro: 'New work from GeeGee Works Studios.' },
  portfolio: { title: 'Portfolio', intro: 'Past professional work.' },
  lab: { title: 'Lab', intro: 'Personal projects, experiments and student work.' },
}
const section = sectionOf(useRoute()) ?? 'studio'
const projects = projectsIn[section]

const search = ref('')
const role = ref<Role>()

/** Solo los roles que tienen algún proyecto */
const roles = (Object.keys(ROLES) as Role[]).filter((r) => projects.some((p) => p.roles.includes(r)))

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return projects.filter(
    (p) =>
      (!role.value || p.roles.includes(role.value)) &&
      `${p.title} ${p.year ?? ''} ${clients[p.client]!.name}`.toLowerCase().includes(query),
  )
})

const selected = computed(() => {
  const project = props.slug ? findProject(props.slug) : undefined
  return project && hasDetail(project) ? project : undefined
})
</script>

<template>
  <section class="page projects">
    <WireVisual v-if="section === 'studio'" shape="horse" />
    <WireVisual v-else-if="section === 'lab'" shape="icosahedron" />
    <WireVisual v-else shape="cube" />
    <h1>{{ PAGES[section].title }}</h1>
    <p class="intro">{{ PAGES[section].intro }}</p>
    <ServicesList v-if="section === 'studio'" />
    <EditLink collection="projects" label="new project" />
    <ComingSoon v-if="!projects.length" />
    <template v-else>
      <div class="search panel">
        <input v-model="search" type="search" placeholder="Search by title, year or client" aria-label="Search projects">
      </div>
      <div class="filters" role="group" aria-label="Filter by role">
        <button class="chip panel" :aria-pressed="!role" @click="role = undefined">All</button>
        <button
          v-for="r in roles"
          :key="r"
          class="chip panel"
          :aria-pressed="role === r"
          @click="role = role === r ? undefined : r"
        >{{ ROLES[r] }}</button>
      </div>
      <p class="count" aria-live="polite">{{ filtered.length }} / {{ projects.length }}</p>
      <ProjectGrid :projects="filtered" @open="(s) => router.push(`/projects/${s}`)" />
      <p v-if="!filtered.length">No projects match your search.</p>
    </template>
    <SupportButton v-if="section === 'studio'" />
    <ProjectModal :project="selected" @close="router.push(`/${section}`)" />
  </section>
</template>

<style scoped>
.projects {
  position: relative;
  margin-top: 56px;
}
.intro {
  color: var(--muted);
}
.search {
  --cut: 10px;
  max-width: 440px;
  padding: 6px;
}
input {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--ink);
  color: var(--paper);
  font: 500 0.9rem var(--font);
}
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}
.chip {
  --cut: 7px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border: 0;
  background: none;
  color: var(--paper);
  font: 600 0.78rem var(--font);
  cursor: pointer;
}
.chip[aria-pressed='true'] {
  --edge: var(--red);
  --fill: #3a1b18;
}
.chip:hover,
.chip:focus-visible {
  --edge: var(--paper);
}
.count {
  margin: 20px 0 12px;
  color: var(--muted);
  font-size: 0.8rem;
}
</style>
