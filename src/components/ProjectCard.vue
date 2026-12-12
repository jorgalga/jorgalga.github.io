<script setup lang="ts">
import { computed, ref } from 'vue'
import { clients, coverFor, hasDetail } from '../content'
import { ROLES, type Project } from '../content/schema'
import CoverPlaceholder from './CoverPlaceholder.vue'
import EditLink from './EditLink.vue'

const props = defineProps<{ project: Project }>()
const emit = defineEmits<{ open: [] }>()

const client = computed(() => clients[props.project.client]!)
const cover = computed(() => coverFor(props.project))
const roles = computed(() => props.project.roles.map((r) => ROLES[r]).join(' / '))
const detail = computed(() => hasDetail(props.project))
// p. ej. la miniatura de un vídeo que ya no existe en YouTube
const broken = ref(false)

/** El título lleva al detalle o, si no lo hay, al primer enlace externo. */
const href = computed(() => (detail.value ? `/projects/${props.project.slug}` : props.project.links[0]?.url))

function onClick(event: MouseEvent) {
  // con Ctrl/Cmd se deja que el navegador abra otra pestaña
  if (!detail.value || event.ctrlKey || event.metaKey || event.shiftKey) return
  event.preventDefault()
  emit('open')
}
</script>

<template>
  <article class="card panel" :class="{ clickable: href }">
    <div class="cover">
      <template v-if="cover && !broken">
        <img class="base" :src="cover.image" alt="" loading="lazy" @error="broken = true">
        <img v-if="cover.hover" class="hover" :src="cover.hover" alt="" loading="lazy">
      </template>
      <CoverPlaceholder v-else class="placeholder" :seed="project.id" />
      <span v-if="project.year" class="year">{{ project.year }}</span>
      <EditLink class="edit" collection="projects" :entry="project.file" />
    </div>
    <div class="body">
      <p class="client">{{ client.name }}</p>
      <h3>
        <a v-if="href" class="main" :href="href" :target="detail ? undefined : '_blank'" rel="noopener" @click="onClick">{{ project.title }}</a>
        <template v-else>{{ project.title }}</template>
      </h3>
      <p v-if="roles" class="roles">{{ roles }}</p>
      <p v-if="project.note" class="note">{{ project.note }}</p>
      <p v-if="project.links.length" class="links">
        <a v-for="link in project.links" :key="link.url" :href="link.url" target="_blank" rel="noopener">{{ link.label }} ↗</a>
      </p>
    </div>
  </article>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
  padding: 8px;
}
.card.clickable:hover,
.card:focus-within {
  --edge: var(--red);
}
.cover {
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--ink);
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
}
.cover img,
.placeholder {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* algo apagado, y a todo color al pasar el ratón, como las fotos */
.placeholder {
  filter: saturate(0.55) brightness(0.85);
  transition: filter 0.3s;
}
.card:hover .placeholder {
  filter: none;
}
.cover img {
  filter: grayscale(1) brightness(0.85);
  transition: filter 0.3s, opacity 0.3s;
}
.cover .hover {
  opacity: 0;
}
.card:hover .cover img {
  filter: none;
}
.card:hover .cover .hover {
  opacity: 1;
}
.edit {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgb(11 13 16 / 0.85);
}
.year {
  position: absolute;
  left: 0;
  bottom: 0;
  padding: 2px 16px 2px 10px;
  background: var(--red);
  font-size: 0.8rem;
  font-weight: 700;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 100%, 0 100%);
}
.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 14px 8px 8px;
}
p {
  margin: 0;
  font-size: 0.85rem;
}
.client {
  color: #6c8fa3;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
h3 {
  margin: 4px 0 8px;
  line-height: 1.35;
}
h3 a {
  text-decoration: none;
}
/* toda la tarjeta es pulsable */
.main::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
}
.roles {
  color: var(--muted);
}
.note {
  color: var(--muted);
  font-style: italic;
}
.links {
  display: flex;
  gap: 16px;
  margin-top: auto;
  padding-top: 12px;
}
.links a {
  position: relative;
  z-index: 2;
  font-weight: 700;
  text-transform: uppercase;
  font-size: 0.75rem;
}
.links a:hover {
  color: var(--red);
}
</style>
