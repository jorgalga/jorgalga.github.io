<script setup lang="ts">
import { site } from '../site'
</script>

<template>
  <footer class="page">
    <div>
      <h2>Have an idea?</h2>
      <p>If you need some development, feel free to contact me: <a :href="`mailto:${site.email}`">{{ site.email }}</a></p>
      <nav class="archive" aria-label="Archive">
        <RouterLink to="/portfolio">Portfolio · past work</RouterLink>
        <RouterLink to="/lab">Lab · personal projects</RouterLink>
        <a :href="site.kofi" target="_blank" rel="noopener">Support on Ko-fi ↗</a>
      </nav>
    </div>
    <div class="actions">
      <RouterLink class="btn panel" to="/contact">Contact</RouterLink>
      <RouterLink class="btn panel secondary" to="/cv">CV</RouterLink>
    </div>
  </footer>
</template>

<style scoped>
footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-top: 96px;
  padding-block: 40px 56px;
  border-top: 1px solid var(--line);
}
p {
  margin: 0;
  color: var(--muted);
}
.archive {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: 12px;
  font-size: 0.8rem;
}
.archive a {
  color: var(--muted);
}
.actions {
  display: flex;
  gap: 12px;
}
</style>
