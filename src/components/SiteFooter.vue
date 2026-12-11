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
      </nav>
    </div>
    <div class="actions">
      <a class="btn panel" :href="site.contactUrl" target="_blank" rel="noopener">Contact</a>
      <a class="btn panel secondary" :href="site.cvUrl" target="_blank" rel="noopener">CV</a>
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
