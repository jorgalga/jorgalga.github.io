<script setup lang="ts">
import type { Media } from '../content/schema'

defineProps<{ item: Media; title: string }>()

function embedUrl(item: Exclude<Media, { type: 'image' }>): string {
  if (item.type === 'youtube-playlist') {
    return `https://www.youtube.com/embed/videoseries?list=${item.list}`
  }
  const start = item.start ? `&start=${item.start}` : ''
  return `https://www.youtube.com/embed/${item.id}?rel=0${start}`
}
</script>

<template>
  <img v-if="item.type === 'image'" :src="item.src" :alt="item.alt ?? title">
  <iframe
    v-else
    :src="embedUrl(item)"
    :title="title"
    allow="autoplay; encrypted-media; fullscreen"
  ></iframe>
</template>

<style scoped>
img {
  display: block;
  width: 100%;
  height: auto;
  /* los carteles verticales se ven enteros sin esconder el título */
  max-height: 62vh;
  object-fit: contain;
}
iframe {
  display: block;
  flex-shrink: 0;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 0;
  background: black;
}
</style>
