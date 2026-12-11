<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

const container = useTemplateRef('container')
let destroy: (() => void) | undefined
let unmounted = false

onMounted(async () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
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
  <div ref="container" class="video" aria-hidden="true"></div>
</template>

<style scoped>
.video {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.video :deep(canvas) {
  display: block;
  filter: grayscale(1) contrast(1.5) brightness(0.45);
  /* oculta las franjas negras que deja la distorsión en los bordes */
  transform: scale(1.06);
}
</style>
