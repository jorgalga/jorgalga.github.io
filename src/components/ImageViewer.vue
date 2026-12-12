<!--
  Imágenes a pantalla completa con zoom.
  Móvil: pellizcar para ampliar, arrastrar para moverse, doble toque para alternar;
  sin ampliar, deslizar a los lados cambia y arriba o abajo cierra.
  Ordenador: rueda o doble clic para ampliar, flechas para cambiar, Esc para salir.
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue'

const props = defineProps<{ images: { src: string; alt: string }[]; start?: number }>()
const emit = defineEmits<{ close: [index: number] }>()

const MAX = 5
const dialog = useTemplateRef('dialog')
const stage = useTemplateRef('stage')
const strip = useTemplateRef('strip')
const index = ref(props.start ?? 0)
const view = reactive({ x: 0, y: 0, scale: 1 }) // zoom de la imagen actual
const drag = ref({ x: 0, y: 0 }) // gesto de cambiar o cerrar
const smooth = ref(false) // solo se anima lo que no sigue al dedo
const sliding = ref(false)
const side = ref(1) // con solo dos imágenes, a qué lado asoma la otra

/** A cuántos huecos de la actual está cada imagen; la lista da la vuelta. */
function place(i: number) {
  const total = props.images.length
  const ahead = (i - index.value + total) % total
  if (total === 2 && ahead) return side.value
  return ahead > total / 2 ? ahead - total : ahead
}
// solo existen la actual y sus vecinas, ya cargadas
const slides = computed(() =>
  props.images.map((image, i) => ({ ...image, i, at: place(i) })).filter(({ at }) => Math.abs(at) <= 1),
)
const elements = new Map<number, HTMLImageElement>()
const setImage = (i: number, el: unknown) => {
  if (el) elements.set(i, el as HTMLImageElement)
  else elements.delete(i)
}
const zoomOf = (i: number) =>
  i === index.value ? { transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` } : {}

/** La tira vuelve a su sitio con una transición. */
function settle() {
  void strip.value?.offsetWidth
  sliding.value = true
  drag.value = { x: 0, y: 0 }
}

async function go(step: number) {
  const total = props.images.length
  if (total < 2) return settle()
  side.value = -step
  // las posiciones saltan un ancho: se compensa para que no se note
  sliding.value = false
  drag.value = { x: drag.value.x + step * stage.value!.clientWidth, y: 0 }
  smooth.value = false
  Object.assign(view, { x: 0, y: 0, scale: 1 })
  index.value = (index.value + step + total) % total
  await nextTick()
  settle()
}

/** No deja sacar la imagen de la pantalla más allá de sus bordes. */
function clamp() {
  const box = stage.value!.getBoundingClientRect()
  const img = elements.get(index.value)!
  const ratio = img.naturalWidth / img.naturalHeight || 1
  const width = Math.min(box.width, box.height * ratio)
  const maxX = Math.max(0, (width * view.scale - box.width) / 2)
  const maxY = Math.max(0, ((width / ratio) * view.scale - box.height) / 2)
  view.x = Math.min(maxX, Math.max(-maxX, view.x))
  view.y = Math.min(maxY, Math.max(-maxY, view.y))
}

/** Posición respecto al centro de la pantalla. */
function fromCentre(x: number, y: number) {
  const box = stage.value!.getBoundingClientRect()
  return { x: x - box.left - box.width / 2, y: y - box.top - box.height / 2 }
}

/** Amplía dejando quieto el punto señalado. */
function zoomAt(point: { x: number; y: number }, scale: number) {
  const next = Math.min(MAX, Math.max(1, scale))
  const k = next / view.scale
  view.x = point.x - (point.x - view.x) * k
  view.y = point.y - (point.y - view.y) * k
  view.scale = next
  clamp()
}

function toggle(point: { x: number; y: number }) {
  smooth.value = true
  zoomAt(point, view.scale > 1 ? 1 : 2.5)
}

const pointers = new Map<number, { x: number; y: number }>()
let start = { x: 0, y: 0 }
let lastTap = { time: 0, x: 0, y: 0 }
let pinched = false

const spread = () => {
  const [a, b] = [...pointers.values()]
  return { distance: Math.hypot(a!.x - b!.x, a!.y - b!.y), centre: fromCentre((a!.x + b!.x) / 2, (a!.y + b!.y) / 2) }
}

function down(event: PointerEvent) {
  if (event.button > 0 || pointers.size === 2) return
  stage.value!.setPointerCapture(event.pointerId)
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  smooth.value = false
  sliding.value = false
  if (pointers.size === 1) {
    start = { x: event.clientX, y: event.clientY }
    pinched = false
  } else {
    pinched = true
    drag.value = { x: 0, y: 0 }
  }
}

function move(event: PointerEvent) {
  const previous = pointers.get(event.pointerId)
  if (!previous) return
  const before = pointers.size === 2 ? spread() : undefined
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (before) {
    const now = spread()
    view.x += now.centre.x - before.centre.x
    view.y += now.centre.y - before.centre.y
    zoomAt(now.centre, view.scale * (now.distance / before.distance))
  } else if (view.scale > 1) {
    view.x += event.clientX - previous.x
    view.y += event.clientY - previous.y
    clamp()
  } else if (!pinched) {
    // un solo eje, siguiendo al dedo
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (Math.abs(x) <= Math.abs(y)) drag.value = { x: 0, y }
    else {
      if (x) side.value = x > 0 ? -1 : 1
      drag.value = { x: props.images.length < 2 ? x / 3 : x, y: 0 }
    }
  }
}

function up(event: PointerEvent) {
  if (!pointers.delete(event.pointerId) || pointers.size) return
  const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y)
  if (Math.abs(drag.value.y) > 90) return close()
  if (Math.abs(drag.value.x) > 50 && props.images.length > 1) return void go(drag.value.x < 0 ? 1 : -1)
  settle()
  smooth.value = true
  if (pinched || moved > 10) return
  // doble toque o doble clic
  const now = event.timeStamp
  if (now - lastTap.time < 320 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 40) {
    toggle(fromCentre(event.clientX, event.clientY))
    lastTap.time = 0
  } else {
    lastTap = { time: now, x: event.clientX, y: event.clientY }
  }
}

function cancel(event: PointerEvent) {
  pointers.delete(event.pointerId)
  settle()
}

function wheel(event: WheelEvent) {
  smooth.value = false
  zoomAt(fromCentre(event.clientX, event.clientY), view.scale * Math.exp(-event.deltaY * 0.0015))
}

function onKey(event: KeyboardEvent) {
  event.stopPropagation() // las teclas no llegan a lo que hay detrás
  if (event.key === 'ArrowLeft') return void go(-1)
  if (event.key === 'ArrowRight') return void go(1)
  smooth.value = true
  if (event.key === '+') zoomAt({ x: 0, y: 0 }, view.scale * 1.4)
  else if (event.key === '-') zoomAt({ x: 0, y: 0 }, view.scale / 1.4)
}

let closed = false
function close() {
  if (closed) return
  closed = true
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  dialog.value?.close()
  emit('close', index.value)
}
const onFullscreen = () => {
  if (!document.fullscreenElement) close()
}

onMounted(() => {
  dialog.value!.showModal()
  stage.value!.focus()
  // pantalla completa de verdad donde se pueda; si no (iPhone), el diálogo ya cubre la ventana
  stage.value!.requestFullscreen?.().catch(() => {})
  document.addEventListener('fullscreenchange', onFullscreen)
})
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreen)
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
})
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="viewer" aria-label="Image viewer" @cancel.prevent="close" @keydown="onKey">
      <div
        ref="stage"
        class="stage"
        tabindex="-1"
        :class="{ zoomed: view.scale > 1 }"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="cancel"
        @wheel.prevent="wheel"
      >
        <div ref="strip" class="track" :class="{ sliding }" :style="{ transform: `translate3d(${drag.x}px, ${drag.y}px, 0)` }">
          <img
            v-for="image in slides"
            :key="image.i"
            :ref="(el) => setImage(image.i, el)"
            :src="image.src"
            :alt="image.alt"
            draggable="false"
            :class="{ smooth: smooth && image.i === index }"
            :style="{ left: `${image.at * 100}%`, ...zoomOf(image.i) }"
          >
        </div>
        <template v-if="images.length > 1">
          <button type="button" class="arrow prev" aria-label="Previous" @pointerdown.stop @pointerup.stop @click="go(-1)">‹</button>
          <button type="button" class="arrow next" aria-label="Next" @pointerdown.stop @pointerup.stop @click="go(1)">›</button>
          <p class="counter">{{ index + 1 }} / {{ images.length }}</p>
        </template>
        <button type="button" class="close" aria-label="Close full screen" @pointerdown.stop @pointerup.stop @click="close">✕</button>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.viewer {
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: black;
  color: white;
}
.stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: black;
  outline: none;
  cursor: zoom-in;
  touch-action: none;
  user-select: none;
}
.stage.zoomed {
  cursor: grab;
}
.track {
  position: absolute;
  inset: 0;
  will-change: transform;
}
.track.sliding {
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
img {
  position: absolute;
  top: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  -webkit-touch-callout: none;
}
img.smooth {
  transition: transform 0.25s ease;
}
.arrow {
  position: absolute;
  top: 50%;
  translate: 0 -50%;
  width: 44px;
  height: 56px;
  border: 0;
  background: rgb(11 13 16 / 0.55);
  color: white;
  font-size: 1.8rem;
  cursor: pointer;
}
.arrow:hover {
  background: var(--red);
}
.prev { left: 10px; }
.next { right: 10px; }
/* con el dedo se desliza: las flechas sobran */
@media (hover: none) {
  .arrow {
    display: none;
  }
}
.counter {
  position: absolute;
  bottom: max(12px, env(safe-area-inset-bottom));
  left: 0;
  right: 0;
  margin: 0;
  color: rgb(255 255 255 / 0.7);
  font-size: 0.75rem;
  text-align: center;
  text-shadow: 0 0 6px black;
  pointer-events: none;
}
.close {
  position: absolute;
  z-index: 1;
  top: max(10px, env(safe-area-inset-top));
  right: 12px;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: white;
  font-size: 1.3rem;
  opacity: 0.75;
  text-shadow: 0 0 6px black;
  cursor: pointer;
}
</style>
