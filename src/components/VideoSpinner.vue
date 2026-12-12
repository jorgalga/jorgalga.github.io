<!--
  Aviso de «el vídeo está arrancando» (o esperando datos), para que no parezca que la web se ha colgado.
  Solo aparece si la espera pasa de un instante.
-->
<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{ video: HTMLVideoElement | null }>()
const busy = ref(false)

const WAIT = ['play', 'waiting']
const DONE = ['playing', 'timeupdate', 'pause', 'ended', 'error']
const wait = () => (busy.value = true)
const done = () => (busy.value = false)

function listen(video: HTMLVideoElement | null | undefined, method: 'addEventListener' | 'removeEventListener') {
  WAIT.forEach((e) => video?.[method](e, wait))
  DONE.forEach((e) => video?.[method](e, done))
}
watch(
  () => props.video,
  (next, previous) => {
    listen(previous, 'removeEventListener')
    listen(next, 'addEventListener')
    // puede que ya estuviera arrancando cuando empezamos a escuchar
    busy.value = !!next && !next.paused && (next.readyState < 3 || next.currentTime === 0)
  },
  { immediate: true },
)
onBeforeUnmount(() => listen(props.video, 'removeEventListener'))
</script>

<template>
  <div v-if="busy" class="spinner" role="status" aria-label="Loading video">
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path class="track" pathLength="100" d="M12 3H28L37 12V28L28 37H12L3 28V12Z" />
      <path class="run" pathLength="100" d="M12 3H28L37 12V28L28 37H12L3 28V12Z" />
    </svg>
  </div>
</template>

<style scoped>
.spinner {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 56px;
  height: 56px;
  margin: -28px 0 0 -28px;
  pointer-events: none;
  /* no se ve hasta pasados 200 ms */
  animation: appear 0.2s 0.2s both;
}
svg {
  width: 100%;
  height: 100%;
  fill: none;
  stroke-width: 2.5;
  filter: drop-shadow(0 0 6px black);
}
.track {
  fill: rgb(11 13 16 / 0.55);
  stroke: rgb(255 255 255 / 0.25);
}
.run {
  stroke: var(--red);
  stroke-width: 3.5;
  stroke-dasharray: 30 70;
  animation: run 0.9s linear infinite;
}
@keyframes run {
  to {
    stroke-dashoffset: -100;
  }
}
@keyframes appear {
  from {
    opacity: 0;
  }
}
</style>
