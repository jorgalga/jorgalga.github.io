<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EditLink from '../components/EditLink.vue'
import { diary, projectOfPost } from '../content'
import type { DiaryPost } from '../content/schema'

const route = useRoute()
const router = useRouter()
const allTags = [...new Set(diary.flatMap((p) => p.tags))].sort()
// el filtro vive en la dirección (#/diary?tag=ui) para poder compartirlo
const tag = computed(() => (typeof route.query.tag === 'string' && allTags.includes(route.query.tag) ? route.query.tag : undefined))
const shown = computed(() => (tag.value ? diary.filter((p) => p.tags.includes(tag.value!)) : diary))
const setTag = (t?: string) => router.replace({ path: '/diary', query: t ? { tag: t } : {} })

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

/** El resumen escrito a mano o, si no hay, el principio del texto. */
function summaryOf(post: DiaryPost) {
  if (post.summary) return post.summary
  const text = post.html
    .replace(/<\/(p|li|h\d)>|<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > 190 ? `${text.slice(0, 190).replace(/\s\S*$/, '')}…` : text
}
</script>

<template>
  <section class="page diary">
    <h1>Dev Diary</h1>
    <p class="lead">Notes from the work in progress.</p>
    <p v-if="!diary.length" class="empty">The first entry is on its way.</p>
    <EditLink collection="diary" label="new entry" />

    <div v-if="allTags.length" class="filters" role="group" aria-label="Filter by tag">
      <button class="chip panel" :aria-pressed="!tag" @click="setTag()">All</button>
      <button v-for="t in allTags" :key="t" class="chip panel" :aria-pressed="tag === t" @click="setTag(t)">#{{ t }}</button>
    </div>

    <ul v-if="diary.length" class="list">
      <li v-for="post in shown" :key="post.file" class="item panel">
        <img v-if="post.cover" :src="post.cover" alt="" loading="lazy" class="cover">
        <div class="text">
          <p class="meta">
            <time :datetime="post.date">{{ formatDate(post.date) }}</time>
            <template v-if="projectOfPost(post)"> · {{ projectOfPost(post)!.title }}</template>
          </p>
          <h2>
            <RouterLink class="main" :to="`/diary/${post.slug}`">{{ post.title }}</RouterLink>
          </h2>
          <p class="summary">{{ summaryOf(post) }}</p>
          <p v-if="post.tags.length" class="tags">{{ post.tags.map((t) => `#${t}`).join('  ') }}</p>
          <EditLink collection="diary" :entry="post.file" />
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.lead {
  color: var(--muted);
  font-size: 1.1rem;
}
.empty {
  color: var(--muted);
}
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}
.chip {
  --cut: 7px;
  padding: 8px 14px;
  border: 0;
  background: none;
  color: var(--paper);
  font: 600 0.78rem var(--font);
  cursor: pointer;
}
.chip[aria-pressed='true'] {
  --edge: var(--red);
  --fill: #3a1b18;
}
.chip:hover,
.chip:focus-visible {
  --edge: var(--paper);
}
.tags {
  margin: -4px 0 12px;
  color: #6c8fa3;
  font-size: 0.75rem;
  font-weight: 600;
}
.list {
  display: grid;
  gap: 20px;
  margin: 24px 0 0;
  padding: 0;
  list-style: none;
}
.item {
  --cut: 14px;
  position: relative;
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 24px;
  padding: 20px;
}
.item:hover,
.item:focus-within {
  --edge: var(--red);
}
.item:not(:has(.cover)) {
  grid-template-columns: 1fr;
}
.cover {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  filter: grayscale(1) brightness(0.85);
  transition: filter 0.3s;
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
}
.item:hover .cover {
  filter: none;
}
.meta {
  margin: 0 0 4px;
  color: #6c8fa3;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
h2 {
  margin: 0 0 8px;
  font-size: 1.3rem;
}
h2 a {
  text-decoration: none;
}
/* toda la tarjeta es pulsable */
.main::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
}
.summary {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 0.9rem;
}
@media (max-width: 640px) {
  .item {
    grid-template-columns: 1fr;
    padding: 16px;
  }
}
</style>
