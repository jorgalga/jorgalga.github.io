<script setup lang="ts">
// Controles propios de un <video>: play/pausa, progreso, sonido y un hueco para más botones
import { onBeforeUnmount, ref, watch } from 'vue'
import { muted } from '../reelSound'

const props = defineProps<{ video: HTMLVideoElement | null }>()
const playing = ref(false)
const progress = ref(0)

function update() {
  const v = props.video
  if (!v) return
  playing.value = !v.paused
  progress.value = v.duration ? v.currentTime / v.duration : 0
}

const EVENTS = ['play', 'pause', 'timeupdate', 'emptied', 'ended']
watch(
  () => props.video,
  (next, previous) => {
    EVENTS.forEach((e) => previous?.removeEventListener(e, update))
    EVENTS.forEach((e) => next?.addEventListener(e, update))
    update()
  },
  { immediate: true },
)
onBeforeUnmount(() => EVENTS.forEach((e) => props.video?.removeEventListener(e, update)))

function toggle() {
  const v = props.video
  if (!v) return
  if (v.paused) v.play().catch(() => {})
  else v.pause()
}

function seek(event: Event) {
  const v = props.video
  if (!v?.duration) return
  progress.value = Number((event.target as HTMLInputElement).value)
  v.currentTime = progress.value * v.duration
}
</script>

<template>
  <div class="controls" @click.stop @pointerdown.stop @pointerup.stop @keydown.stop>
    <button type="button" :aria-label="playing ? 'Pause' : 'Play'" @click="toggle">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path :d="playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M8 5l11 7-11 7z'" />
      </svg>
    </button>
    <input type="range" min="0" max="1" step="0.001" :value="progress" aria-label="Seek" :style="{ '--p': `${progress * 100}%` }" @input="seek">
    <button type="button" :aria-label="muted ? 'Unmute' : 'Mute'" :aria-pressed="muted" @click="muted = !muted">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9z" />
        <path class="line" :d="muted ? 'M16 9l5 6M21 9l-5 6' : 'M16 9q3 3 0 6M18.5 6.5q6 5.5 0 11'" />
      </svg>
    </button>
    <slot />
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  color: white;
  touch-action: manipulation;
}
.controls :deep(button) {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}
.controls :deep(button:hover) {
  color: #ff8a76;
}
.controls :deep(svg) {
  width: 20px;
  height: 20px;
  fill: currentColor;
}
.controls :deep(.line) {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
input {
  flex: 1;
  min-width: 0;
  height: 24px;
  margin: 0 4px;
  appearance: none;
  background: transparent;
  cursor: pointer;
}
input::-webkit-slider-runnable-track {
  height: 3px;
  background: linear-gradient(90deg, var(--red) var(--p), rgb(255 255 255 / 0.3) var(--p));
}
input::-webkit-slider-thumb {
  width: 11px;
  height: 11px;
  margin-top: -4px;
  appearance: none;
  border: 0;
  background: white;
}
input::-moz-range-track {
  height: 3px;
  background: rgb(255 255 255 / 0.3);
}
input::-moz-range-progress {
  height: 3px;
  background: var(--red);
}
input::-moz-range-thumb {
  width: 11px;
  height: 11px;
  border: 0;
  border-radius: 0;
  background: white;
}
</style>
