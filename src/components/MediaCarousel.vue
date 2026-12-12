<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import type { Media } from '../content/schema'
import ImageViewer from './ImageViewer.vue'
import ProjectMedia from './ProjectMedia.vue'
import ReelSlide from './ReelSlide.vue'
import ReelViewer from './ReelViewer.vue'

const props = defineProps<{ items: Media[]; title: string }>()

const track = useTemplateRef('track')
// reels verticales: el slider es más alto y cada uno lleva su texto
const reels = computed(() => props.items.some((m) => m.type === 'video'))

// Los reels dan la vuelta: hay una copia del último delante del primero y otra del primero al final.
// Al detenerse en una copia se salta, sin que se note, al original.
const loop = computed(() => reels.value && props.items.length > 1)
const offset = computed(() => (loop.value ? 1 : 0))
const slots = computed(() => {
  const real = props.items.map((item, i) => ({ item, i, key: `${i}`, copy: false }))
  if (!loop.value) return real
  const first = real[0]!
  const last = real[real.length - 1]!
  return [{ ...last, key: 'before', copy: true }, ...real, { ...first, key: 'after', copy: true }]
})
/** Hueco que se ve (contando las copias) y vídeo o imagen al que corresponde. */
const position = ref(offset.value)
const current = computed(() => (position.value - offset.value + props.items.length) % props.items.length)
const jumping = ref(false)
let settleTimer = 0
let animating = false

function place(slot: number) {
  const el = track.value!
  position.value = slot
  el.scrollLeft = slot * el.clientWidth
}

/** Si se está en una copia, pasa al original. */
function unwrap() {
  if (!loop.value || position.value === current.value + offset.value) return
  jumping.value = true // sin transición: es la misma imagen en el mismo sitio
  place(current.value + offset.value)
  requestAnimationFrame(() => requestAnimationFrame(() => (jumping.value = false)))
}

// pantalla completa de las fotos: recorre solo las imágenes
const images = computed(() =>
  props.items.flatMap((m) => (m.type === 'image' ? [{ src: m.src, alt: m.alt ?? props.title }] : [])),
)
const zoomed = ref<number>()
const imageItems = () => props.items.filter((m) => m.type === 'image')
const openImage = (i: number) => (zoomed.value = imageItems().indexOf(props.items[i] as ReturnType<typeof imageItems>[number]))
// al salir, la ficha se queda en la foto que se estaba viendo
function closeImage(n: number) {
  zoomed.value = undefined
  const i = props.items.indexOf(imageItems()[n]!)
  cancelAnimationFrame(frame)
  animating = false
  track.value!.style.scrollSnapType = ''
  place(i + offset.value)
}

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
  animating = false
  el.style.scrollSnapType = ''
  place(i + offset.value)
}
const viewerOrigin = () => slides.get(current.value)?.rect()

async function closeViewer({ index, time, playing }: { index: number; time: number; playing: boolean }) {
  viewer.value = undefined
  follow(index)
  const i = current.value
  await nextTick()
  slides.get(i)?.resume(time, playing)
}

// al pasar a otro, el que estaba sonando se pausa y, ya fuera de la vista, vuelve al principio
let rewindTimer = 0
const rest = ref(current.value)
watch(current, () => {
  slides.forEach((slide, i) => i !== current.value && slide.pause())
  clearTimeout(rewindTimer)
  rewindTimer = window.setTimeout(() => {
    rest.value = current.value // la precarga de los vecinos no estorba al deslizamiento
    slides.forEach((slide, i) => i !== current.value && slide.rewind())
  }, 700)
})

const DURATION = 600
let frame = 0

// Se anima a mano: el scroll suave del navegador se desactiva si el sistema
// tiene las animaciones apagadas, y el slider debe moverse siempre.
function goTo(slot: number) {
  const el = track.value
  if (!el) return
  const target = Math.max(0, Math.min(slot, slots.value.length - 1))
  const from = el.scrollLeft
  const distance = target * el.clientWidth - from
  cancelAnimationFrame(frame)
  clearTimeout(settleTimer)
  animating = true
  el.style.scrollSnapType = 'none' // si no, el ajuste automático salta al destino
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.max(0, Math.min((now - start) / DURATION, 1))
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    el.scrollLeft = from + distance * eased
    if (t < 1) frame = requestAnimationFrame(step)
    else {
      el.style.scrollSnapType = ''
      animating = false
      position.value = target
      unwrap()
    }
  }
  frame = requestAnimationFrame(step)
}

/** Anterior (-1) o siguiente (1). */
function move(by: number) {
  if (!animating) unwrap()
  goTo(position.value + by)
}

// el desplazamiento es nativo (dedo o trackpad); aquí solo se anota en cuál estamos
function onScroll() {
  const el = track.value!
  if (!el.clientWidth) return
  position.value = Math.round(el.scrollLeft / el.clientWidth)
  clearTimeout(settleTimer)
  if (animating) return
  settleTimer = window.setTimeout(() => {
    if (Math.abs(el.scrollLeft - position.value * el.clientWidth) < 2) unwrap()
  }, 120)
}

function onKey(event: KeyboardEvent) {
  // mientras se escribe (la nota de opinión), las flechas mueven el cursor, no el carrusel
  if (viewer.value || zoomed.value !== undefined || (event.target as HTMLElement).closest('input, textarea')) return
  if (event.key === 'ArrowLeft') move(-1)
  else if (event.key === 'ArrowRight') move(1)
  else return
  event.preventDefault()
}
// al montarse (el diálogo aún no tiene tamaño) y al cambiar la ventana, se recoloca
const resize = new ResizeObserver(() => place(position.value))
onMounted(() => {
  window.addEventListener('keydown', onKey)
  resize.observe(track.value!)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  cancelAnimationFrame(frame)
  clearTimeout(settleTimer)
  clearTimeout(rewindTimer)
  resize.disconnect()
})
</script>

<template>
  <div class="carousel" role="group" aria-roledescription="carousel" :aria-label="title">
    <div class="viewport">
      <div ref="track" class="track" :class="{ reels, jumping }" @scroll.passive="onScroll">
        <div
          v-for="(slot, n) in slots"
          :key="slot.key"
          class="slide"
          :class="{ active: n === position }"
          :aria-label="`${slot.i + 1} / ${items.length}`"
          :aria-hidden="slot.copy || undefined"
          :inert="n !== position"
        >
          <ReelSlide
            v-if="slot.item.type === 'video'"
            :ref="(el) => !slot.copy && setSlide(slot.i, el)"
            :item="slot.item"
            :near="!slot.copy && Math.abs(slot.i - rest) <= 1"
            @fullscreen="openViewer(slot.i)"
          />
          <!-- el vídeo de YouTube solo existe mientras se ve, así deja de sonar al pasar -->
          <button v-else-if="slot.item.type === 'image'" type="button" class="photo" aria-label="View image full screen" @click="openImage(slot.i)">
            <ProjectMedia :item="slot.item" :title="title" />
          </button>
          <ProjectMedia v-else-if="slot.i === current" :item="slot.item" :title="title" />
        </div>
      </div>
      <button class="arrow prev btn panel" aria-label="Previous" :disabled="!loop && current === 0" @click="move(-1)">‹</button>
      <button class="arrow next btn panel" aria-label="Next" :disabled="!loop && current === items.length - 1" @click="move(1)">›</button>
    </div>
    <div class="bar">
      <div class="dots">
        <button
          v-for="(_, i) in items"
          :key="i"
          class="dot"
          :aria-label="`Go to ${i + 1}`"
          :aria-current="i === current"
          @click="goTo(i + offset)"
        ></button>
      </div>
      <span class="counter" aria-live="polite">{{ current + 1 }} / {{ items.length }}</span>
    </div>
    <ImageViewer v-if="zoomed !== undefined" :images="images" :start="zoomed" @close="closeImage" />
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
.photo {
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
}
.jumping .slide > :deep(*) {
  transition: none;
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
