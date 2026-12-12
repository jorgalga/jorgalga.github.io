<script setup lang="ts">
import { computed, ref } from 'vue'
import EditLink from '../components/EditLink.vue'
import FeedbackNote from '../components/FeedbackNote.vue'
import SupportButton from '../components/SupportButton.vue'
import { findPost, projectOfPost } from '../content'

const props = defineProps<{ slug: string }>()
const post = computed(() => findPost(props.slug))
const project = computed(() => (post.value ? projectOfPost(post.value) : undefined))

// Enlace para compartir: página real con título e imagen propios (ver build/content-plugin.ts)
const shareUrl = computed(() => `${location.origin}/diary/${props.slug}/`)
const copied = ref(false)
async function copyLink() {
  await navigator.clipboard.writeText(shareUrl.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
</script>

<template>
  <article v-if="post" class="page post">
    <RouterLink class="back" to="/diary">← Dev Diary</RouterLink>
    <p class="meta">
      <time :datetime="post.date">{{ formatDate(post.date) }}</time>
      <template v-if="project"> · <RouterLink :to="`/projects/${project.slug}`">{{ project.title }}</RouterLink></template>
    </p>
    <h1>{{ post.title }}</h1>
    <EditLink collection="diary" :entry="post.file" />
    <p v-if="post.tags.length" class="tags">
      <RouterLink v-for="t in post.tags" :key="t" :to="{ path: '/diary', query: { tag: t } }">#{{ t }}</RouterLink>
    </p>
    <img v-if="post.cover" :src="post.cover" alt="" class="cover">
    <div class="body" v-html="post.html"></div>
    <FeedbackNote :key="post.file" :title="post.title" />
    <button class="share" type="button" @click="copyLink">{{ copied ? 'Link copied ✓' : 'Copy link to share' }}</button>
    <SupportButton />
  </article>
  <section v-else class="page post">
    <RouterLink class="back" to="/diary">← Dev Diary</RouterLink>
    <h1>Not found</h1>
    <p>That entry doesn't exist (anymore).</p>
  </section>
</template>

<style scoped>
.post {
  max-width: 760px;
  margin-top: 40px;
}
.back {
  color: var(--muted);
  font-size: 0.85rem;
  text-decoration: none;
}
.back:hover {
  color: var(--paper);
}
.meta {
  margin: 28px 0 6px;
  color: #6c8fa3;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.meta a {
  color: inherit;
}
h1 {
  margin-bottom: 12px;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 0 0 6px;
  font-size: 0.8rem;
  font-weight: 600;
}
.tags a {
  color: #6c8fa3;
  text-decoration: none;
}
.tags a:hover {
  color: var(--paper);
}
.share {
  margin-top: 32px;
  padding: 8px 16px;
  border: 1px dashed var(--steel);
  background: none;
  color: var(--muted);
  font: 600 0.75rem var(--font);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}
.share:hover,
.share:focus-visible {
  border-color: var(--red);
  color: var(--paper);
}
.cover {
  display: block;
  width: 100%;
  margin: 24px 0 0;
  clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
}
.body {
  margin-top: 28px;
  font-size: 1.02rem;
}
.body :deep(h2),
.body :deep(h3) {
  margin: 1.8em 0 0.5em;
}
.body :deep(p),
.body :deep(ul),
.body :deep(ol) {
  margin: 0 0 1.1em;
}
.body :deep(a) {
  color: var(--paper);
  text-decoration-color: var(--red);
  text-underline-offset: 3px;
}
.body :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 1.4em 0;
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
}
.body :deep(.embed) {
  margin: 1.4em 0;
  aspect-ratio: 16 / 9;
}
.body :deep(.embed iframe) {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: black;
}
.body :deep(blockquote) {
  margin: 1.2em 0;
  padding-left: 16px;
  border-left: 3px solid var(--red);
  color: var(--muted);
}
.body :deep(code) {
  padding: 1px 6px;
  background: #0b0d10;
  border: 1px solid var(--line);
  font-size: 0.9em;
}
.body :deep(pre) {
  overflow-x: auto;
  padding: 14px;
  background: #0b0d10;
  border: 1px solid var(--line);
}
.body :deep(pre code) {
  padding: 0;
  border: 0;
}
</style>
