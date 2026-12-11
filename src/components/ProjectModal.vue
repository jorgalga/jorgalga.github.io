<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Project } from '../content/schema'
import ProjectMedia from './ProjectMedia.vue'

const props = defineProps<{ project?: Project }>()
const emit = defineEmits<{ close: [] }>()

// Se conserva el último proyecto para que no se vacíe durante la animación de cierre.
const shown = ref<Project>()
const open = computed(() => props.project !== undefined)

/** Un único vídeo se muestra centrado sobre fondo negro. */
const centered = computed(
  () => shown.value?.media.length === 1 && shown.value.media[0]!.type !== 'image',
)

watch(
  () => props.project,
  (project) => {
    if (project) shown.value = project
    document.getElementById('app')?.classList.toggle('no-scroll', open.value)
  },
  { immediate: true },
)

const onKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && open.value) emit('close')
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="backdrop" :class="{ active: open }" @click.self="emit('close')">
    <div v-if="shown" class="dialog" :class="{ centered }" role="dialog" aria-modal="true">
      <button class="close" aria-label="Cerrar" @click="emit('close')">×</button>
      <div class="info">
        <h2>{{ shown.title }}</h2>
        <h3>{{ shown.year }}</h3>
        <div v-html="shown.html"></div>
      </div>
      <div class="scroll">
        <!-- Al cerrar se quitan los vídeos para que dejen de sonar -->
        <div v-if="open" class="media" :class="{ centered }">
          <ProjectMedia v-for="(item, i) in shown.media" :key="`${shown.id}-${i}`" :item="item" :title="shown.title" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  z-index: 999;
  background-color: #110011dd;
  opacity: 0;
  transition: 0.5s;
  pointer-events: none;
  visibility: hidden;
}
.backdrop.active {
  opacity: 1;
  pointer-events: all;
  visibility: visible;
}
.dialog {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate3d(-50%, -40%, 0);
  transition: 0.5s;
  width: 80%;
  max-width: 1024px;
  height: 84%;
  background-color: white;
  overflow: hidden;
}
.active .dialog {
  transform: translate3d(-50%, -50%, 0);
}
.dialog.centered {
  background-color: black;
}
.close {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 20;
  width: 36px;
  height: 36px;
  border: 0;
  background-color: #171717;
  color: white;
  font-size: 24px;
  cursor: pointer;
}
.info {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 10;
  width: calc(50% - 60px);
  max-height: 100%;
  overflow-y: auto;
  box-sizing: border-box;
  padding: 30px;
  text-align: left;
  background-color: #ffffffdd;
  color: #112;
  text-shadow: 0 0 4px #cccccc;
  box-shadow: 0 0 4px #cccccc;
  transition: 0.25s;
  transform: translate3d(calc(100% - 50px), 0, 0);
}
.info:hover,
.info:focus-within {
  transform: translate3d(0, 0, 0);
}
.scroll {
  height: 100%;
  overflow-y: auto;
}
.media {
  padding-bottom: 30px;
}
.media.centered {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0;
}
.media.centered :deep(iframe) {
  margin: 0 auto;
}
@media only screen and (max-width: 600px) {
  .dialog {
    width: 100%;
    height: 100%;
  }
  .info {
    width: 100%;
  }
}
</style>
