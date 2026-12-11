<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

const container = useTemplateRef('container')
let destroy: (() => void) | undefined
let unmounted = false

onMounted(async () => {
  try {
    // three.js se carga aparte para no retrasar el resto de la página
    const { createIntro } = await import('../intro/createIntro')
    if (!unmounted) destroy = createIntro(container.value!)
  } catch (error) {
    console.warn('No se pudo iniciar la intro (¿WebGL desactivado?)', error)
  }
})
onBeforeUnmount(() => {
  unmounted = true
  destroy?.()
})
</script>

<template>
  <div class="video" aria-hidden="true">
    <!-- póster: se ve al instante mientras llegan el código y el vídeo -->
    <img class="poster" src="/static/video/introhome-poster.jpg" alt="" fetchpriority="high" width="1280" height="640">
    <div ref="container" class="canvas-container"></div>
    <!-- tiñe el vídeo con los colores de la marca: rojo a un lado, azul al otro -->
    <div class="duotone"></div>
  </div>
</template>

<style scoped>
.video {
  position: absolute;
  inset: 0;
  overflow: hidden;
  isolation: isolate;
}
.poster,
.canvas-container {
  position: absolute;
  inset: 0;
}
.poster {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: grayscale(1) contrast(1.5) brightness(0.6);
  transform: scale(1.22);
}
.canvas-container {
  opacity: 0;
  transition: opacity 1.2s ease-in;
}
.canvas-container.ready {
  opacity: 1;
}
.canvas-container :deep(canvas) {
  display: block;
  filter: grayscale(1) contrast(1.5) brightness(0.6);
  /* oculta las franjas negras que deja la distorsión en los bordes */
  transform: scale(1.22);
}
.duotone {
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, #e0432c 38%, #a8434a 52%, #3f7fa3 68%);
  mix-blend-mode: color;
}
</style>
