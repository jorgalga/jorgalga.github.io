<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { findProject, hasDetail, projects } from '../content'
import ProjectCard from './ProjectCard.vue'
import ProjectModal from './ProjectModal.vue'
import SectionTitle from './SectionTitle.vue'

const props = defineProps<{ slug?: string }>()
const router = useRouter()

const search = ref('')
const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return projects.filter((p) => p.title.toLowerCase().includes(query))
})

// Rejilla tipo "masonry": las tarjetas se reparten por turnos entre las columnas.
const columnCount = ref(3)
const updateColumns = () => {
  const width = window.innerWidth
  columnCount.value = width <= 400 ? 1 : width <= 700 ? 2 : 3
}
onMounted(() => {
  updateColumns()
  window.addEventListener('resize', updateColumns)
})
onBeforeUnmount(() => window.removeEventListener('resize', updateColumns))

const columns = computed(() =>
  Array.from({ length: columnCount.value }, (_, column) =>
    filtered.value.filter((_, i) => i % columnCount.value === column),
  ),
)

const selected = computed(() => {
  const project = props.slug ? findProject(props.slug) : undefined
  return project && hasDetail(project) ? project : undefined
})
</script>

<template>
  <section class="portfolio">
    <SectionTitle text="What have I done?" />
    <input v-model="search" type="search" placeholder="Filter project" aria-label="Filter project">
    <div class="grid">
      <div v-for="(column, i) in columns" :key="i" class="column">
        <ProjectCard
          v-for="project in column"
          :key="project.id"
          :project="project"
          @open="router.push(`/${project.slug}`)"
        />
      </div>
    </div>
    <ProjectModal :project="selected" @close="router.push('/')" />
  </section>
</template>

<style scoped>
.portfolio {
  padding-top: 8vh;
}
input {
  font-size: 16px;
  text-align: center;
  margin: 15px 0 65px;
  padding: 10px;
  width: 100%;
  max-width: 300px;
  background-color: transparent;
  border: 2px solid white;
  font-family: 'Gilroy';
  font-weight: 800;
  color: white;
}
input::placeholder {
  color: white;
  opacity: 0.5;
}
.grid {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  max-width: 1024px;
  margin: 0 auto;
}
.column {
  flex: 1;
  min-width: 0;
}
@media only screen and (max-width: 700px) {
  .grid {
    gap: 10px;
  }
}
@media only screen and (max-width: 600px) {
  input {
    max-width: 75%;
  }
  .grid {
    max-width: 90%;
  }
}
</style>
