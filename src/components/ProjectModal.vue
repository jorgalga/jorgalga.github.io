<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { clients } from '../content'
import { ROLES, type Project } from '../content/schema'
import ProjectMedia from './ProjectMedia.vue'

const props = defineProps<{ project?: Project }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef('dialog')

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
    <div v-if="project" class="frame panel">
      <button class="close btn panel" aria-label="Close" @click="emit('close')">✕</button>
      <div class="layout" :class="{ 'text-only': !project.media.length }">
        <div v-if="project.media.length" class="media">
          <ProjectMedia v-for="(item, i) in project.media" :key="`${project.id}-${i}`" :item="item" :title="project.title" />
        </div>
        <div class="info">
          <p class="client">{{ clients[project.client]!.name }}<template v-if="project.year"> · {{ project.year }}</template></p>
          <h2>{{ project.title }}</h2>
          <ul v-if="project.roles.length">
            <li v-for="r in project.roles" :key="r">{{ ROLES[r] }}</li>
          </ul>
          <p v-if="project.note"><i>{{ project.note }}</i></p>
          <div class="description" v-html="project.html"></div>
          <div class="links">
            <a v-for="link in project.links" :key="link.url" class="btn panel" :href="link.url" target="_blank" rel="noopener">{{ link.label }} ↗</a>
          </div>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(1120px, 100% - 24px);
  max-width: none;
  height: min(760px, 100% - 24px);
  max-height: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--paper);
}
dialog::backdrop {
  background: rgb(5 6 8 / 0.88);
}
.frame {
  --cut: 22px;
  --edge: var(--steel);
  height: 100%;
  padding: 16px;
}
.close {
  --cut: 7px;
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  min-height: 36px;
  padding: 0 12px;
}
.layout {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 24px;
  height: 100%;
}
.layout.text-only {
  grid-template-columns: minmax(0, 1fr);
}
.media,
.info {
  overflow-y: auto;
}
.media {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.info {
  padding: 40px 8px 8px 0;
}
.client {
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
.description :deep(a) {
  color: #8db4ca;
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
@media (max-width: 760px) {
  .layout,
  .layout.text-only {
    display: block;
    overflow-y: auto;
  }
  .media,
  .info {
    overflow: visible;
  }
  .media {
    padding-top: 40px;
  }
  .info {
    padding-top: 24px;
  }
}
</style>
