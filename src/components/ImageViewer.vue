<!--
  Imagen a pantalla completa con zoom.
  Móvil: pellizcar para ampliar, arrastrar para moverse, doble toque para alternar;
  sin ampliar, deslizar arriba o abajo cierra.
  Ordenador: rueda o doble clic para ampliar, arrastrar, Esc para salir.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue'

defineProps<{ src: string; alt: string }>()
const emit = defineEmits<{ close: [] }>()

const MAX = 5
const dialog = useTemplateRef('dialog')
const stage = useTemplateRef('stage')
const img = useTemplateRef('img')
const view = reactive({ x: 0, y: 0, scale: 1 })
const drag = ref(0) // desplazamiento del gesto de cerrar
const smooth = ref(false) // solo se anima lo que no sigue al dedo

const transform = computed(() => `translate(${view.x}px, ${view.y + drag.value}px) scale(${view.scale})`)

/** No deja sacar la imagen de la pantalla más allá de sus bordes. */
function clamp() {
  const box = stage.value!.getBoundingClientRect()
  const ratio = img.value!.naturalWidth / img.value!.naturalHeight || 1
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
  if (pointers.size === 1) {
    start = { x: event.clientX, y: event.clientY }
    pinched = false
  } else {
    pinched = true
    drag.value = 0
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
    drag.value = event.clientY - start.y
  }
}

function up(event: PointerEvent) {
  if (!pointers.delete(event.pointerId) || pointers.size) return
  const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y)
  if (Math.abs(drag.value) > 90) return close()
  smooth.value = true
  drag.value = 0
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
  drag.value = 0
}

function wheel(event: WheelEvent) {
  smooth.value = false
  zoomAt(fromCentre(event.clientX, event.clientY), view.scale * Math.exp(-event.deltaY * 0.0015))
}

function onKey(event: KeyboardEvent) {
  event.stopPropagation() // las teclas no llegan a lo que hay detrás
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
  emit('close')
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
        <img ref="img" :src="src" :alt="alt" draggable="false" :class="{ smooth }" :style="{ transform }">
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
img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  -webkit-touch-callout: none;
}
img.smooth {
  transition: transform 0.25s ease;
}
.close {
  position: absolute;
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
