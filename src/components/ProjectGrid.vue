<script setup lang="ts">
import type { Project } from '../content/schema'
import ProjectCard from './ProjectCard.vue'

defineProps<{ projects: Project[] }>()
defineEmits<{ open: [slug: string] }>()
</script>

<template>
  <ul class="grid">
    <li v-for="project in projects" :key="project.id">
      <ProjectCard :project="project" @open="$emit('open', project.slug)" />
    </li>
  </ul>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: grid;
}
</style>
