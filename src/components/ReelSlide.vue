<script setup lang="ts">
// Un reel dentro de la ficha: vídeo con controles propios, su texto y el enlace
import { ref, useTemplateRef, watchEffect } from 'vue'
import type { Media } from '../content/schema'
import { muted } from '../reelSound'
import ReelControls from './ReelControls.vue'
import VideoSpinner from './VideoSpinner.vue'

defineProps<{ item: Extract<Media, { type: 'video' }>; near: boolean }>()
const emit = defineEmits<{ fullscreen: [] }>()
const video = useTemplateRef('video')
const paused = ref(true)

watchEffect(() => {
  if (video.value) video.value.muted = muted.value
})

function toggle() {
  const v = video.value!
  if (v.paused) v.play().catch(() => {})
  else v.pause()
}

defineExpose({
  rect: () => video.value!.getBoundingClientRect(),
  state: () => ({ time: video.value!.currentTime, playing: !video.value!.paused }),
  pause: () => video.value?.pause(),
  rewind() {
    if (video.value?.currentTime) video.value.currentTime = 0
  },
  resume(time: number, playing: boolean) {
    const v = video.value!
    // con preload="none" la posición solo se puede fijar cuando hay datos
    if (v.readyState) v.currentTime = time
    else if (time) {
      v.addEventListener('loadedmetadata', () => (v.currentTime = time), { once: true })
      v.load()
    }
    if (playing) v.play().catch(() => {})
  },
})
</script>

<template>
  <figure class="reel">
    <div class="room">
      <div class="box">
        <video
          ref="video"
          :src="item.src"
          :style="{ backgroundImage: `url(${item.start ?? item.poster})` }"
          playsinline
          :preload="near ? 'auto' : 'none'"
          @click="toggle"
          @play="paused = false"
          @pause="paused = true"
        ></video>
        <VideoSpinner :video="video" />
      <button v-if="paused" type="button" class="big" aria-label="Play" @click="toggle">▶</button>
        <ReelControls class="bar" :video="video">
          <button type="button" aria-label="Full screen" @click="emit('fullscreen')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path class="line" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>
          </button>
        </ReelControls>
      </div>
    </div>
    <figcaption v-if="item.caption || item.link">
      <span v-if="item.caption">{{ item.caption }}</span>
      <a v-if="item.link" :href="item.link" target="_blank" rel="noopener">View on Instagram ↗</a>
    </figcaption>
  </figure>
</template>

<style scoped>
.reel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: min(100%, 520px);
  height: 100%;
  margin: 0;
  padding: 20px 24px;
}
/* el hueco libre sobre el texto */
.room {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 0;
  container-type: size;
}
/* el mayor 9:16 que cabe en el hueco, sin depender del tamaño del vídeo */
.box {
  position: relative;
  flex: none;
  width: min(100cqw, 100cqh * 9 / 16);
  height: min(100cqh, 100cqw * 16 / 9);
  background: black;
}
video {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  /* el primer fotograma va detrás: el vídeo lo tapa al pintar, sin cambiar de imagen */
  background: center / contain no-repeat;
  cursor: pointer;
}
.big {
  position: absolute;
  z-index: 1;
  transform: translateZ(0);
  top: 50%;
  left: 50%;
  translate: -50% -50%;
  width: 64px;
  height: 64px;
  padding: 0 0 0 4px;
  border: 1.5px solid white;
  background: rgb(11 13 16 / 0.65);
  color: white;
  font-size: 1.4rem;
  cursor: pointer;
}
.big:hover {
  border-color: var(--red);
  background: var(--red);
}
.bar {
  position: absolute;
  z-index: 1;
  transform: translateZ(0);
  right: 0;
  bottom: 0;
  left: 0;
  padding-top: 24px;
  background: linear-gradient(transparent, rgb(0 0 0 / 0.75));
}
figcaption {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  height: 8.6em;
  color: var(--muted);
  font-size: 0.8rem;
  line-height: 1.4;
}
/* el texto largo se desplaza dentro de su hueco; el enlace siempre se ve */
figcaption span {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
}
figcaption a {
  flex: none;
  font-weight: 700;
}
</style>
