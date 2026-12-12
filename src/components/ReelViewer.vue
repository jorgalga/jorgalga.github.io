<script setup lang="ts">
// Pantalla completa de los reels.
// Deslizar a los lados (o flechas): cambia. Hacia arriba o hacia abajo (o Esc): sale. Toque (o espacio): pausa.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch, watchEffect } from 'vue'
import type { Media } from '../content/schema'
import { muted } from '../reelSound'
import ReelControls from './ReelControls.vue'

const props = defineProps<{
  items: Extract<Media, { type: 'video' }>[]
  start: number
  time: number
  autoplay: boolean
  /** Dónde está en la ficha el vídeo que se ve, para crecer desde ahí y volver */
  origin: () => DOMRect | undefined
}>()
const emit = defineEmits<{
  change: [index: number]
  close: [state: { index: number; time: number; playing: boolean }]
}>()

const dialog = useTemplateRef('dialog')
const stage = useTemplateRef('stage')
const strip = useTemplateRef('strip')
const backdrop = useTemplateRef('backdrop')
const index = ref(props.start)
const item = computed(() => props.items[index.value]!)
const paused = ref(true)
const idle = ref(false)
const zooming = ref(true)
const drag = ref({ x: 0, y: 0 })
const sliding = ref(false)

// La lista da la vuelta: el anterior al primero es el último.
const side = ref(1) // con solo dos vídeos, a qué lado asoma el otro
/** A cuántos huecos del actual está cada vídeo (-1 el anterior, 1 el siguiente). */
function place(i: number) {
  const total = props.items.length
  const ahead = (i - index.value + total) % total
  if (total === 2 && ahead) return side.value
  return ahead > total / 2 ? ahead - total : ahead
}
// Los elementos de todos existen desde que se abre el visor (ver onMounted), pero solo
// se descargan el actual y sus vecinos, y los que ya se han visto.
// Las descargas y la ficha de detrás esperan a que termine de deslizarse: `rest` es el vídeo en reposo.
const rest = ref(props.start)
const seen = new Set<number>()
const nearRest = (i: number) => {
  const gap = Math.abs(i - rest.value)
  return Math.min(gap, props.items.length - gap) <= 1
}
const slides = computed(() =>
  props.items.map((media, i) => {
    if (nearRest(i) || i === index.value) seen.add(i)
    return { media, i, at: place(i), load: seen.has(i), ahead: nearRest(i) }
  }),
)
let restTimer = 0
function settleDown() {
  clearTimeout(restTimer)
  restTimer = window.setTimeout(() => {
    rest.value = index.value
    emit('change', index.value)
  }, 360)
}
const videos = new Map<number, HTMLVideoElement>()
const setVideo = (i: number, el: unknown) => {
  if (!el) return void videos.delete(i)
  const video = el as HTMLVideoElement
  video.muted = muted.value
  videos.set(i, video)
}
const video = shallowRef<HTMLVideoElement | null>(null)
watch(index, () => (video.value = videos.get(index.value) ?? null), { flush: 'post' })
watchEffect(() => videos.forEach((v) => (v.muted = muted.value)))

// los controles se desvanecen solos; en pausa se quedan
let timer = 0
function wake() {
  idle.value = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (idle.value = true), 2500)
}

function play(i = index.value) {
  const v = videos.get(i)
  v?.play().catch((error: DOMException) => {
    // el navegador no deja arrancar con sonido: se arranca en silencio y el botón lo devuelve
    if (error.name !== 'NotAllowedError') return
    muted.value = v.muted = true
    v.play().catch(() => {})
  })
}

function toggle() {
  if (video.value?.paused) play()
  else video.value?.pause()
  wake()
}

function onState(i: number, event: Event) {
  if (i === index.value) paused.value = (event.target as HTMLVideoElement).paused
}

/** La tira vuelve a su sitio con una transición. */
function settle() {
  void strip.value?.offsetWidth // fija la posición de partida antes de animar
  sliding.value = true
  drag.value = { x: 0, y: 0 }
}

async function go(step: number) {
  const total = props.items.length
  if (total < 2) return settle()
  const next = (index.value + step + total) % total
  side.value = -step // el que se deja atrás queda al otro lado
  const previous = videos.get(index.value)
  // si se pasan varios seguidos, puede que aún no tenga su vídeo puesto
  const target = videos.get(next)
  if (target && !target.getAttribute('src')) target.src = props.items[next]!.src
  play(next) // dentro del mismo gesto, para que el móvil deje sonar
  // las posiciones saltan un ancho: se compensa para que no se note
  sliding.value = false
  drag.value = { x: drag.value.x + step * stage.value!.clientWidth, y: 0 }
  index.value = next
  paused.value = videos.get(next)?.paused ?? true
  settleDown()
  wake()
  await nextTick()
  settle()
  if (previous) {
    previous.pause()
    // se rebobina cuando ya ha salido de la vista, para que no se vea el salto
    setTimeout(() => {
      if (previous !== videos.get(index.value)) previous.currentTime = 0
    }, 350)
  }
}

const ZOOM = { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }

/** Cómo hay que colocar la tira para que el vídeo coincida con el de la ficha. */
function small() {
  const rect = props.origin()
  const box = stage.value!.getBoundingClientRect()
  if (!rect?.width) return 'scale(0.85)'
  const ratio = video.value?.videoWidth ? video.value.videoWidth / video.value.videoHeight : 9 / 16
  const scale = rect.width / Math.min(box.width, box.height * ratio)
  const x = rect.left + rect.width / 2 - (box.left + box.width / 2)
  const y = rect.top + rect.height / 2 - (box.top + box.height / 2)
  return `translate(${x}px, ${y}px) scale(${scale})`
}

async function zoom(open: boolean) {
  zooming.value = true
  const frames = [small(), 'none']
  const fade = [0, 1]
  const options: KeyframeAnimationOptions = { ...ZOOM, fill: 'both' }
  if (!open) {
    frames.reverse()
    fade.reverse()
  }
  backdrop.value!.animate({ opacity: fade }, options)
  const animation = strip.value!.animate({ transform: frames }, options)
  await animation.finished.catch(() => {})
  if (open) {
    animation.cancel()
    zooming.value = false
  }
}

let closed = false
let leaving = false
async function close() {
  if (closed) return
  closed = true
  const v = video.value
  const state = { index: index.value, time: v?.currentTime ?? 0, playing: !!v && !v.paused }
  sliding.value = false
  drag.value = { x: 0, y: 0 }
  if (document.fullscreenElement) {
    leaving = true
    await document.exitFullscreen().catch(() => {})
    // la ventana tarda un instante en recuperar su tamaño
    await new Promise((done) => setTimeout(done, 80))
  }
  await zoom(false)
  v?.pause()
  dialog.value?.close()
  emit('close', state)
}

// salir de la pantalla completa (Esc, botón atrás…) también cierra el visor
const onFullscreen = () => {
  if (!document.fullscreenElement && !leaving) close()
}

let touch: { x: number; y: number; id: number } | undefined
function down(event: PointerEvent) {
  if (closed || !event.isPrimary || event.button > 0) return
  touch = { x: event.clientX, y: event.clientY, id: event.pointerId }
  sliding.value = false
  stage.value?.setPointerCapture(event.pointerId)
}
function move(event: PointerEvent) {
  if (event.pointerType === 'mouse') wake()
  if (!touch || event.pointerId !== touch.id) return
  let x = event.clientX - touch.x
  const y = event.clientY - touch.y
  // se mueve en un solo eje, siguiendo al dedo
  if (Math.abs(x) <= Math.abs(y)) return void (drag.value = { x: 0, y })
  if (x) side.value = x > 0 ? -1 : 1
  if (props.items.length < 2) x /= 3
  drag.value = { x, y: 0 }
}
function up(event: PointerEvent) {
  if (!touch || event.pointerId !== touch.id) return
  const x = event.clientX - touch.x
  const y = event.clientY - touch.y
  touch = undefined
  if (Math.hypot(x, y) < 10) {
    settle()
    toggle()
  } else if (Math.abs(x) > Math.abs(y)) {
    if (Math.abs(x) > 50) go(x < 0 ? 1 : -1)
    else settle()
  } else if (Math.abs(y) > 70) close()
  else settle()
}
function cancel() {
  touch = undefined
  settle()
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft') go(-1)
  else if (event.key === 'ArrowRight') go(1)
  else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') close()
  else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) toggle()
  else return
  event.preventDefault()
}

onMounted(async () => {
  dialog.value!.showModal()
  document.addEventListener('fullscreenchange', onFullscreen)
  // Safari solo deja sonar a los vídeos tocados durante un gesto, y deslizar no cuenta:
  // se preparan todos ahora, dentro de la pulsación que ha abierto el visor
  videos.forEach((v) => v.load())
  const v = videos.get(index.value)!
  video.value = v
  v.currentTime = props.time
  if (props.autoplay) play()
  stage.value!.focus()
  wake()
  await zoom(true)
  // Pantalla completa de verdad donde se pueda; si no (iPhone), el diálogo ya cubre la ventana
  if (!closed) stage.value?.requestFullscreen?.().catch(() => {})
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  clearTimeout(restTimer)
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
        :class="{ idle: idle && !paused, zooming }"
        tabindex="-1"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="cancel"
      >
        <div ref="backdrop" class="backdrop"></div>
        <div ref="strip" class="strip">
          <div class="track" :class="{ sliding }" :style="{ transform: `translate3d(${drag.x}px, ${drag.y}px, 0)` }">
            <video
              v-for="{ media, i, at, load, ahead } in slides"
              :key="media.src"
              :ref="(el) => setVideo(i, el)"
              :class="{ side: i !== index, far: Math.abs(at) > 1 }"
              :style="{ left: `${at * 100}%`, backgroundImage: load ? `url(${media.start ?? media.poster})` : undefined }"
              :src="load ? media.src : undefined"
              :preload="ahead ? 'auto' : 'none'"
              playsinline
              @play="onState(i, $event)"
              @pause="onState(i, $event)"
              @ended="onState(i, $event)"
            ></video>
          </div>
        </div>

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
  background: transparent;
  color: white;
}
.viewer::backdrop {
  background: transparent;
}
.stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  outline: none;
  touch-action: none;
  user-select: none;
}
.backdrop,
.strip,
.track {
  position: absolute;
  inset: 0;
}
.backdrop {
  background: black;
}
.track {
  will-change: transform;
}
.track.sliding {
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
video {
  position: absolute;
  top: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  /* el primer fotograma va detrás: el vídeo lo tapa al pintar, sin cambiar de imagen */
  background: center / contain no-repeat;
}
.far {
  visibility: hidden;
}
/* mientras crece o encoge solo se ve el vídeo actual */
.zooming .side,
.zooming .close,
.zooming .bottom {
  visibility: hidden;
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
  transition: opacity 0.4s;
}
.idle .close {
  opacity: 0.35;
}
.bottom {
  position: absolute;
  z-index: 1;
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
