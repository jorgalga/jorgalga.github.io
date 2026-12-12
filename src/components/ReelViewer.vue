<script setup lang="ts">
// Pantalla completa de los reels.
// Deslizar a los lados (o flechas): cambia. Hacia arriba (o Esc): sale. Toque (o espacio): pausa.
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watchEffect } from 'vue'
import type { Media } from '../content/schema'
import { muted } from '../reelSound'
import ReelControls from './ReelControls.vue'

const props = defineProps<{
  items: Extract<Media, { type: 'video' }>[]
  start: number
  time: number
  autoplay: boolean
}>()
const emit = defineEmits<{ close: [state: { index: number; time: number; playing: boolean }] }>()

const dialog = useTemplateRef('dialog')
const stage = useTemplateRef('stage')
const video = useTemplateRef('video')
const index = ref(props.start)
const item = computed(() => props.items[index.value]!)
const paused = ref(true)
const idle = ref(false)
const drag = ref({ x: 0, y: 0 })
const from = ref('')

watchEffect(() => {
  if (video.value) video.value.muted = muted.value
})

// los controles se desvanecen solos; en pausa se quedan
let timer = 0
function wake() {
  idle.value = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (idle.value = true), 2500)
}

function play() {
  video.value?.play().catch(() => {})
}

function toggle() {
  if (video.value?.paused) play()
  else video.value?.pause()
  wake()
}

function go(step: number) {
  const next = index.value + step
  const v = video.value
  if (!v || next < 0 || next >= props.items.length) return
  index.value = next
  from.value = step > 0 ? 'from-right' : 'from-left'
  // el origen se cambia a mano para poder arrancar dentro del mismo gesto
  v.poster = item.value.poster
  v.src = item.value.src
  play()
  wake()
}

let closed = false
function close() {
  if (closed) return
  closed = true
  const v = video.value
  const state = { index: index.value, time: v?.currentTime ?? 0, playing: !!v && !v.paused }
  v?.pause()
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  dialog.value?.close()
  emit('close', state)
}

// salir de la pantalla completa (Esc, botón atrás…) también cierra el visor
const onFullscreen = () => {
  if (!document.fullscreenElement) close()
}

let origin: { x: number; y: number; id: number } | undefined
function down(event: PointerEvent) {
  if (!event.isPrimary || event.button > 0) return
  origin = { x: event.clientX, y: event.clientY, id: event.pointerId }
  stage.value?.setPointerCapture(event.pointerId)
}
function move(event: PointerEvent) {
  if (event.pointerType === 'mouse') wake()
  if (!origin || event.pointerId !== origin.id) return
  const x = event.clientX - origin.x
  const y = event.clientY - origin.y
  // se mueve en un solo eje, siguiendo al dedo
  drag.value = Math.abs(x) > Math.abs(y) ? { x, y: 0 } : { x: 0, y: Math.min(y, 0) }
}
function up(event: PointerEvent) {
  if (!origin || event.pointerId !== origin.id) return
  const x = event.clientX - origin.x
  const y = event.clientY - origin.y
  cancel()
  if (Math.hypot(x, y) < 10) toggle()
  else if (Math.abs(x) > Math.abs(y)) {
    if (Math.abs(x) > 50) go(x < 0 ? 1 : -1)
  } else if (y < -70) close()
}
function cancel() {
  origin = undefined
  drag.value = { x: 0, y: 0 }
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft') go(-1)
  else if (event.key === 'ArrowRight') go(1)
  else if (event.key === 'ArrowUp') close()
  else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) toggle()
  else return
  event.preventDefault()
}

onMounted(() => {
  dialog.value!.showModal()
  // Pantalla completa de verdad donde se pueda; si no (iPhone), el diálogo ya cubre la ventana
  stage.value!.requestFullscreen?.().catch(() => {})
  document.addEventListener('fullscreenchange', onFullscreen)
  const v = video.value!
  v.muted = muted.value
  v.src = item.value.src
  v.currentTime = props.time
  if (props.autoplay) play()
  stage.value!.focus()
  wake()
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('fullscreenchange', onFullscreen)
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
})
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="viewer" aria-label="Video player" @cancel.prevent="close" @keydown="onKey">
      <div
        ref="stage"
        class="stage"
        :class="{ idle: idle && !paused }"
        tabindex="-1"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="cancel"
      >
        <video
          ref="video"
          :class="from"
          :style="{ translate: `${drag.x}px ${drag.y}px` }"
          :poster="items[start]!.poster"
          playsinline
          @play="paused = false"
          @pause="paused = true"
          @ended="paused = true"
          @animationend="from = ''"
        ></video>

        <button type="button" class="close" aria-label="Close full screen" @pointerdown.stop @pointerup.stop @click="close">✕</button>

        <div class="bottom">
          <div class="text" @pointerdown.stop @pointerup.stop>
            <p v-if="item.caption">{{ item.caption }}</p>
            <a v-if="item.link" :href="item.link" target="_blank" rel="noopener">View on Instagram ↗</a>
          </div>
          <ReelControls :video="video" />
          <p class="counter">{{ index + 1 }} / {{ items.length }}</p>
        </div>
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
  touch-action: none;
  user-select: none;
}
video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.from-right {
  animation: from-right 0.3s ease-out;
}
.from-left {
  animation: from-left 0.3s ease-out;
}
@keyframes from-right {
  from { transform: translateX(35%); opacity: 0.2; }
}
@keyframes from-left {
  from { transform: translateX(-35%); opacity: 0.2; }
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
  transition: opacity 0.4s;
}
.idle .close {
  opacity: 0.35;
}
.bottom {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: min(100%, 560px);
  translate: -50% 0;
  padding: 40px 8px max(8px, env(safe-area-inset-bottom));
  background: linear-gradient(transparent, rgb(0 0 0 / 0.75));
  transition: opacity 0.4s;
}
.idle .bottom {
  opacity: 0;
  pointer-events: none;
}
.idle {
  cursor: none;
}
.text {
  padding: 0 10px;
  font-size: 0.8rem;
  line-height: 1.4;
}
.text p {
  display: -webkit-box;
  overflow: hidden;
  margin: 0 0 4px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.text a {
  color: white;
  font-weight: 700;
}
.counter {
  margin: 0;
  color: rgb(255 255 255 / 0.6);
  font-size: 0.7rem;
  text-align: center;
}
</style>
