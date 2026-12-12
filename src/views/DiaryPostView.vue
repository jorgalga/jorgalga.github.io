<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import EditLink from '../components/EditLink.vue'
import FeedbackNote from '../components/FeedbackNote.vue'
import ImageViewer from '../components/ImageViewer.vue'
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

// La portada y las fotos del texto se abren a pantalla completa, y se pasa de una a otra
const article = useTemplateRef('article')
const viewer = ref<{ images: { src: string; alt: string }[]; start: number }>()
/** Las que ya son un enlace siguen funcionando como enlace. */
const photos = () => [...(article.value?.querySelectorAll('img') ?? [])].filter((img) => !img.closest('a, .compare'))

function open(event: Event) {
  const all = photos()
  const start = all.indexOf(event.target as HTMLImageElement)
  if (start < 0) return
  event.preventDefault()
  viewer.value = { images: all.map((img) => ({ src: img.getAttribute('src')!, alt: img.alt })), start }
}

// las del texto vienen del Markdown: se marcan para que también se puedan abrir con el teclado
watch(
  () => post.value?.file,
  async () => {
    viewer.value = undefined
    await nextTick()
    for (const img of photos()) {
      img.tabIndex = 0
      img.classList.add('zoomable')
      img.setAttribute('role', 'button')
    }
  },
  { immediate: true },
)

// Antes / después: la línea sigue al dedo o al ratón; con teclado se mueve el control oculto
function slide(event: Event) {
  const target = event.target as HTMLElement
  const figure = target.closest<HTMLElement>('.compare')
  if (!figure) return
  const range = figure.querySelector('input')!
  if (event instanceof PointerEvent) {
    if (event.type === 'pointerdown') figure.setPointerCapture(event.pointerId)
    else if (!figure.hasPointerCapture(event.pointerId)) return
    const box = figure.getBoundingClientRect()
    range.value = String(((event.clientX - box.left) / box.width) * 100)
  }
  figure.style.setProperty('--pos', `${range.value}%`)
}

const readingTime = computed(() => {
  const words = post.value?.html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length ?? 0
  return Math.max(1, Math.round(words / 220))
})

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
</script>

<template>
  <article v-if="post" ref="article" class="page post" @click="open" @keydown.enter="open" @input="slide" @pointerdown="slide" @pointermove="slide">
    <RouterLink class="back" to="/diary">← Dev Diary</RouterLink>
    <p class="meta">
      <time :datetime="post.date">{{ formatDate(post.date) }}</time> · {{ readingTime }} min read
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
    <ImageViewer v-if="viewer" v-bind="viewer" @close="viewer = undefined" />
  </article>
  <section v-else class="page post">
    <RouterLink class="back" to="/diary">← Dev Diary</RouterLink>
    <h1>Not found</h1>
    <p>That entry doesn't exist (anymore).</p>
  </section>
</template>

<style scoped>
.post {
  max-width: 720px;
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
.post :deep(.zoomable) {
  cursor: zoom-in;
}
.cover {
  display: block;
  width: 100%;
  margin: 24px 0 0;
  clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
}
.body {
  margin-top: 28px;
  font-size: 1.04rem;
  line-height: 1.8;
}
.body :deep(h2)::before {
  content: '';
  display: block;
  width: 36px;
  height: 3px;
  margin-bottom: 14px;
  background: var(--red);
}
/* pie de foto: una línea en cursiva justo debajo de una imagen */
.body :deep(p:has(> img)) {
  margin: 0;
}
.body :deep(p:has(> img) + p > em:first-child:last-child) {
  display: block;
  margin-top: -0.8em;
  color: var(--muted);
  font-size: 0.82rem;
}
/* entradilla: el primer párrafo, algo más grande */
.body :deep(> p:first-child) {
  font-size: 1.22rem;
  line-height: 1.55;
}
.body :deep(.note) {
  margin: 1.6em 0;
  padding: 18px 22px 4px;
  background: #12161b;
  border-left: 3px solid var(--red);
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
}
.body :deep(.note-title) {
  margin-bottom: 0.4em;
  color: #6c8fa3;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.body :deep(.compare) {
  position: relative;
  margin: 1.6em 0;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  cursor: ew-resize;
  touch-action: pan-y;
  user-select: none;
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
}
.body :deep(.compare img) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  object-fit: cover;
  clip-path: none;
  pointer-events: none;
}
.body :deep(.compare img:nth-of-type(2)) {
  clip-path: inset(0 0 0 var(--pos));
}
.body :deep(.compare::after) {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--pos);
  width: 3px;
  translate: -50%;
  background: var(--red);
}
.body :deep(.compare input) {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.body :deep(.compare:focus-within) {
  outline: 2px solid var(--red);
  outline-offset: -2px;
}
.body :deep(.compare .tag) {
  position: absolute;
  bottom: 10px;
  z-index: 1;
  padding: 2px 8px;
  background: rgb(11 13 16 / 0.7);
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.body :deep(.compare .before) {
  left: 10px;
}
.body :deep(.compare .after) {
  right: 10px;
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
