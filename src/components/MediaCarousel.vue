<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import type { Media } from '../content/schema'
import ProjectMedia from './ProjectMedia.vue'
import ReelSlide from './ReelSlide.vue'
import ReelViewer from './ReelViewer.vue'

const props = defineProps<{ items: Media[]; title: string }>()

const track = useTemplateRef('track')
const current = ref(0)
// reels verticales: el slider es más alto y cada uno lleva su texto
const reels = computed(() => props.items.some((m) => m.type === 'video'))

// pantalla completa: recorre solo los vídeos
const videos = computed(() => props.items.filter((m) => m.type === 'video'))
const slides = new Map<number, InstanceType<typeof ReelSlide>>()
const setSlide = (i: number, slide: unknown) => {
  if (slide) slides.set(i, slide as InstanceType<typeof ReelSlide>)
  else slides.delete(i)
}
const viewer = ref<{ start: number; time: number; autoplay: boolean }>()

function openViewer(i: number) {
  const slide = slides.get(i)!
  const { time, playing } = slide.state()
  slide.pause()
  const start = videos.value.indexOf(props.items[i] as (typeof videos.value)[number])
  viewer.value = { start, time, autoplay: playing || !time }
}

// la ficha sigue por detrás al visor: al salir, se queda en el vídeo que se estaba viendo
function follow(index: number) {
  const i = props.items.indexOf(videos.value[index]!)
  const el = track.value!
  cancelAnimationFrame(frame)
  el.scrollLeft = i * el.clientWidth
  current.value = i
}
const viewerOrigin = () => slides.get(current.value)?.rect()

async function closeViewer({ index, time, playing }: { index: number; time: number; playing: boolean }) {
  viewer.value = undefined
  follow(index)
  const i = current.value
  await nextTick()
  slides.get(i)?.resume(time, playing)
}

// al pasar a otro, el que estaba sonando se pausa
watch(current, () => {
  slides.forEach((slide, i) => i !== current.value && slide.pause())
})

const DURATION = 600
let frame = 0

// Se anima a mano: el scroll suave del navegador se desactiva si el sistema
// tiene las animaciones apagadas, y el slider debe moverse siempre.
function goTo(index: number) {
  const el = track.value
  if (!el) return
  const target = Math.max(0, Math.min(index, props.items.length - 1))
  const from = el.scrollLeft
  const distance = target * el.clientWidth - from
  cancelAnimationFrame(frame)
  el.style.scrollSnapType = 'none' // si no, el ajuste automático salta al destino
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.max(0, Math.min((now - start) / DURATION, 1))
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    el.scrollLeft = from + distance * eased
    if (t < 1) frame = requestAnimationFrame(step)
    else el.style.scrollSnapType = ''
  }
  frame = requestAnimationFrame(step)
}

// el desplazamiento es nativo (dedo o trackpad); aquí solo se anota en cuál estamos
function onScroll() {
  const el = track.value!
  current.value = Math.round(el.scrollLeft / el.clientWidth)
}

function onKey(event: KeyboardEvent) {
  if (viewer.value) return
  if (event.key === 'ArrowLeft') goTo(current.value - 1)
  else if (event.key === 'ArrowRight') goTo(current.value + 1)
  else return
  event.preventDefault()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div class="carousel" role="group" aria-roledescription="carousel" :aria-label="title">
    <div class="viewport">
      <div ref="track" class="track" :class="{ reels }" @scroll.passive="onScroll">
        <div
          v-for="(item, i) in items"
          :key="i"
          class="slide"
          :class="{ active: i === current }"
          :aria-label="`${i + 1} / ${items.length}`"
          :inert="i !== current"
        >
          <ReelSlide v-if="item.type === 'video'" :ref="(el) => setSlide(i, el)" :item="item" :near="Math.abs(i - current) <= 1" @fullscreen="openViewer(i)" />
          <!-- el vídeo de YouTube solo existe mientras se ve, así deja de sonar al pasar -->
          <ProjectMedia v-else-if="item.type === 'image' || i === current" :item="item" :title="title" />
        </div>
      </div>
      <button class="arrow prev btn panel" aria-label="Previous" :disabled="current === 0" @click="goTo(current - 1)">‹</button>
      <button class="arrow next btn panel" aria-label="Next" :disabled="current === items.length - 1" @click="goTo(current + 1)">›</button>
    </div>
    <div class="bar">
      <div class="dots">
        <button
          v-for="(_, i) in items"
          :key="i"
          class="dot"
          :aria-label="`Go to ${i + 1}`"
          :aria-current="i === current"
          @click="goTo(i)"
        ></button>
      </div>
      <span class="counter" aria-live="polite">{{ current + 1 }} / {{ items.length }}</span>
    </div>
    <ReelViewer v-if="viewer" :items="videos" v-bind="viewer" :origin="viewerOrigin" @change="follow" @close="closeViewer" />
  </div>
</template>

<style scoped>
.viewport {
  position: relative;
}
.track {
  display: flex;
  aspect-ratio: 16 / 10;
  width: 100%;
  max-height: 62vh;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
.track.reels {
  aspect-ratio: auto;
  height: min(76vh, 680px);
  max-height: none;
}
.slide {
  display: flex;
  flex: 0 0 100%;
  align-items: center;
  justify-content: center;
  min-width: 0;
  height: 100%;
  scroll-snap-align: start;
  scroll-snap-stop: always;
}
.slide :deep(img) {
  width: 100%;
  height: 100%;
  max-height: none;
  object-fit: contain;
}
/* la que sale se encoge y se apaga; la que entra crece y se enciende */
.slide > :deep(*) {
  opacity: 0.15;
  scale: 0.88;
  transition:
    opacity 0.6s ease,
    scale 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.slide.active > :deep(*) {
  opacity: 1;
  scale: 1;
}
/* entrada al abrir el proyecto */
.carousel {
  animation: enter 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
@keyframes enter {
  from {
    opacity: 0;
    translate: 40px 0;
  }
}
.arrow {
  --cut: 8px;
  --edge: #7c9aab;
  --fill: rgb(11 13 16 / 0.75);
  position: absolute;
  top: 50%;
  translate: 0 -50%;
  width: 40px;
  padding: 0 0 4px;
  font-size: 1.6rem;
}
.arrow:hover {
  --edge: #e25a45;
  --fill: var(--red);
}
.arrow:disabled {
  visibility: hidden;
}
.arrow:active {
  scale: 0.9;
}
.prev { left: 10px; }
.next { right: 10px; }
.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 24px;
}
.dots {
  display: flex;
  flex-wrap: wrap;
}
.dot {
  display: grid;
  place-items: center;
  width: 26px;
  height: 24px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  transition: width 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.dot::before {
  content: '';
  width: 18px;
  height: 4px;
  background: var(--line);
  transition:
    background-color 0.3s,
    width 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.dot:hover::before { background: var(--muted); }
.dot[aria-current='true'] {
  width: 44px;
}
.dot[aria-current='true']::before {
  width: 36px;
  background: var(--red);
}
.counter {
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}
</style>
