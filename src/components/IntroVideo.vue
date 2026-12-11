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
  <div class="intro">
    <div ref="container" class="canvas-container"></div>
    <div class="logo-intro"></div>
  </div>
</template>

<style scoped>
.intro {
  width: 100%;
  height: 80vh;
  background-color: black;
  position: relative;
  overflow: hidden;
}
.canvas-container {
  position: absolute;
  inset: 0;
}
.canvas-container :deep(canvas) {
  display: block;
  opacity: 0.7;
  filter: contrast(1.5);
}
.logo-intro {
  position: absolute;
  width: 30vh;
  height: 30vh;
  top: 50%;
  left: 50%;
  transform: translate3d(-50%, -50%, 0);
  background-image: url('/static/img/logo_jgg_white_.jpg');
  background-size: contain;
  background-repeat: no-repeat;
  mix-blend-mode: darken;
  opacity: 0.85;
  filter: invert(1);
}
</style>
