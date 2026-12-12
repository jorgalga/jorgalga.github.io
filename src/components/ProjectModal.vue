<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { clients } from '../content'
import { ROLES, type Project } from '../content/schema'
import EditLink from './EditLink.vue'
import FeedbackNote from './FeedbackNote.vue'
import ImageViewer from './ImageViewer.vue'
import MediaCarousel from './MediaCarousel.vue'
import ProjectMedia from './ProjectMedia.vue'

const props = defineProps<{ project?: Project }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef('dialog')
// imagen suelta (un cartel) abierta a pantalla completa
const zoomed = ref(false)
watch(() => props.project?.id, () => (zoomed.value = false))

// Enlace para compartir: página real con título e imagen propios (ver build/content-plugin.ts)
const copied = ref(false)
async function copyLink() {
  await navigator.clipboard.writeText(`${location.origin}/projects/${props.project!.slug}/`)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}

// <dialog> nativo: gestiona el foco, la tecla Escape y bloquea lo que hay detrás
async function sync() {
  document.body.classList.toggle('no-scroll', !!props.project)
  await nextTick()
  if (props.project && !dialog.value?.open) dialog.value?.showModal()
  if (!props.project) dialog.value?.close()
}
watch(() => props.project, sync)
onMounted(sync)
onBeforeUnmount(() => document.body.classList.remove('no-scroll'))
</script>

<template>
  <dialog ref="dialog" :aria-label="project?.title" @cancel.prevent="emit('close')" @click.self="emit('close')">
    <div v-if="project" :key="project.id" class="frame panel">
      <button class="close btn panel" aria-label="Close" @click="emit('close')">✕</button>
      <!-- Todo hace scroll junto, recortado con las mismas esquinas que el marco -->
      <div class="scroll">
        <div v-if="project.media.length" class="media">
          <MediaCarousel v-if="project.media.length > 1 || project.media[0]?.type === 'video'" :items="project.media" :title="project.title" />
          <button v-else-if="project.media[0]?.type === 'image'" type="button" class="poster" aria-label="View image full screen" @click="zoomed = true">
            <ProjectMedia :item="project.media[0]!" :title="project.title" />
          </button>
          <ProjectMedia v-else :item="project.media[0]!" :title="project.title" />
          <ImageViewer
            v-if="zoomed && project.media[0]?.type === 'image'"
            :images="[{ src: project.media[0].src, alt: project.media[0].alt ?? project.title }]"
            @close="zoomed = false"
          />
        </div>
        <div class="info" :class="{ 'text-only': !project.media.length }">
          <p class="client">{{ clients[project.client]!.name }}<template v-if="project.year"> · {{ project.year }}</template></p>
          <h2>{{ project.title }}</h2>
          <button class="share" type="button" @click="copyLink">{{ copied ? 'Link copied ✓' : 'Copy link' }}</button>
          <EditLink class="edit" collection="projects" :entry="project.file" />
          <ul v-if="project.roles.length">
            <li v-for="r in project.roles" :key="r">{{ ROLES[r] }}</li>
          </ul>
          <p v-if="project.note"><i>{{ project.note }}</i></p>
          <div class="description" v-html="project.html"></div>
          <div v-if="project.links.length" class="links">
            <a v-for="link in project.links" :key="link.url" class="btn panel" :href="link.url" target="_blank" rel="noopener">{{ link.label }} ↗</a>
          </div>
          <!-- la opinión solo se pide en los proyectos personales (Lab) -->
          <FeedbackNote v-if="project.type === 'personal'" :title="project.title" support />
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  /* en pantallas bajas se estrecha para que el vídeo quepa entero */
  width: min(920px, 100% - 24px, 135vh);
  min-width: min(560px, 100% - 24px);
  max-width: none;
  max-height: none;
  padding: 0;
  border: 0;
  overflow: visible;
  background: transparent;
  color: var(--paper);
}
dialog::backdrop {
  background: rgb(5 6 8 / 0.88);
}
.frame {
  --cut: 22px;
  --edge: var(--steel);
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  padding: 1.5px;
}
.scroll {
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--steel) transparent;
  clip-path: polygon(
    21px 0, calc(100% - 21px) 0, 100% 21px, 100% calc(100% - 21px),
    calc(100% - 21px) 100%, 21px 100%, 0 calc(100% - 21px), 0 21px
  );
}
.close {
  --cut: 7px;
  position: absolute;
  top: 12px;
  right: 20px;
  z-index: 2;
  min-height: 36px;
  padding: 0 12px;
}
/* recibe el foco al abrir: basta con el borde blanco de .btn, sin el recuadro */
.close:focus-visible {
  outline: none;
}
.poster {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
}
.media {
  background: var(--ink);
  border-bottom: 3px solid var(--red);
}
.info {
  padding: 24px 32px 32px;
}
.info.text-only {
  padding-top: 64px;
}
.client {
  margin-bottom: 8px;
  color: #6c8fa3;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0;
  list-style: none;
}
li {
  padding: 3px 10px;
  border: 1px solid var(--line);
  font-size: 0.75rem;
}
.description {
  font-size: 0.92rem;
  overflow-wrap: break-word;
}
.description :deep(:last-child) {
  margin-bottom: 0;
}
.description :deep(a) {
  color: #8db4ca;
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 20px;
}
@media (max-width: 600px) {
  .info {
    padding: 20px;
  }
}
.edit {
  margin-bottom: 14px;
}
.share {
  margin: 0 8px 14px 0;
  padding: 1px 9px;
  border: 1px dashed var(--steel);
  background: none;
  color: var(--muted);
  font: 600 0.7rem var(--font);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}
.share:hover,
.share:focus-visible {
  border-color: var(--red);
  color: var(--paper);
}
</style>
