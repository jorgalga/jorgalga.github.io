<script setup lang="ts">
import services from '../content/services.json'
import EditLink from './EditLink.vue'

// Iconos de trazo: acero para la forma y rojo para un acento, como el logo
const ICONS: Record<string, string> = {
  cube: `<path d="M24 5 41 14.5v19L24 43 7 33.5v-19Z"/><path d="m7 14.5 17 9.5 17-9.5"/><path class="hot" d="M24 24v19"/>`,
  scan: `<path d="M7 14V7h7M34 7h7v7M41 34v7h-7M14 41H7v-7"/><g class="dots"><circle cx="16" cy="30" r="1.7"/><circle cx="22" cy="26" r="1.7"/><circle cx="28" cy="30" r="1.7"/><circle cx="19" cy="21" r="1.7"/><circle cx="26" cy="19" r="1.7"/><circle cx="32" cy="24" r="1.7"/><circle cx="24" cy="33" r="1.7"/></g><path class="hot" d="M10 24h28" stroke-dasharray="3 3"/>`,
  code: `<path d="M17 14 7 24l10 10M31 14l10 10-10 10"/><path class="hot" d="m27 9-6 30"/>`,
  game: `<path d="M12 15h24l8 12-4 8h-7l-5-6h-8l-5 6H8l-4-8Z"/><path d="M14 21v8M10 25h8"/><path class="hot" d="M31 22.5h2.5v2.5H31zM36 25.5h2.5V28H36z"/>`,
}
const icon = (name: string) => ICONS[name] ?? ICONS.cube!
const index = (i: number) => String(i + 1).padStart(2, '0')
</script>

<template>
  <section class="services" aria-labelledby="services-title">
    <h2 id="services-title">What we do</h2>
    <EditLink collection="settings" entry="services" label="edit services" />
    <ul>
      <li v-for="(s, i) in services.services" :key="s.title" class="panel">
        <div class="top">
          <svg viewBox="0 0 48 48" width="54" height="54" aria-hidden="true" v-html="icon(s.icon)"></svg>
          <span class="n" aria-hidden="true">{{ index(i) }}</span>
        </div>
        <h3>{{ s.title }}</h3>
        <p>{{ s.text }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.services {
  margin: 32px 0 44px;
}
h2 {
  margin: 0 0 14px;
  font-size: 0.8rem;
  letter-spacing: 0.1em;
  color: #6c8fa3;
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 16px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}
li {
  --cut: 12px;
  padding: 18px 20px 20px;
  transition: transform 0.2s;
}
li:hover {
  --edge: var(--red);
}
.top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 14px;
}
svg {
  fill: none;
  stroke: #6c8fa3;
  stroke-width: 1.6;
  stroke-linejoin: miter;
  stroke-linecap: square;
  transition: stroke 0.2s;
}
svg :deep(.hot) {
  stroke: var(--red);
}
svg :deep(.dots circle) {
  fill: #6c8fa3;
  stroke: none;
}
li:hover svg {
  stroke: var(--paper);
}
.n {
  color: var(--steel);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.12em;
}
h3 {
  margin: 0 0 8px;
  font-size: 1rem;
}
p {
  margin: 0;
  color: var(--muted);
  font-size: 0.9rem;
}
</style>
