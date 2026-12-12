<script setup lang="ts">
// Enlace a Ko-fi. Es un enlace normal: sin el widget, que cargaría código y cookies de terceros.
import { site } from '../site'
</script>

<template>
  <aside class="support panel">
    <div>
      <h2>Support the studio</h2>
      <p>If you enjoy what's being built here, you can help keep the development and the content coming.</p>
    </div>
    <a class="btn panel" :href="site.kofi" target="_blank" rel="noopener">Support on Ko-fi ↗</a>
  </aside>
</template>

<style scoped>
.support {
  --cut: 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 40px;
  padding: 20px 24px;
}
h2 {
  margin: 0 0 4px;
  font-size: 1.05rem;
}
p {
  margin: 0;
  max-width: 46ch;
  color: var(--muted);
  font-size: 0.9rem;
}
@media print {
  .support {
    display: none;
  }
}
</style>
