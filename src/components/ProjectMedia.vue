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
    allowfullscreen
  ></iframe>
</template>

<style scoped>
img {
  display: block;
  width: 75%;
  max-width: 700px;
  margin: 30px auto 0;
  box-shadow: 0 2px 10px #80808080;
}
iframe {
  display: block;
  width: 100%;
  max-width: 700px;
  aspect-ratio: 16 / 9;
  border: 0;
  margin: 30px auto 0;
}
</style>
