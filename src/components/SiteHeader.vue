<script setup lang="ts">
import { useRoute } from 'vue-router'
import { sectionOf } from '../router'
import { site } from '../site'

const route = useRoute()
const links = [
  { to: '/', label: 'Home', active: () => route.path === '/' },
  { to: '/studio', label: 'Studio', active: () => sectionOf(route) === 'studio' },
  { to: '/diary', label: 'Diary', active: () => route.path.startsWith('/diary') },
  { to: '/about', label: 'About', active: () => route.path === '/about' },
  { to: '/contact', label: 'Contact', active: () => route.path === '/contact' },
]
</script>

<template>
  <header class="page header">
    <RouterLink to="/" class="brand">
      <img :src="site.brand.logo" alt="" width="28" height="50">
      <span class="name">
        <span><b class="red">{{ site.brand.main }}</b> <b class="steel">{{ site.brand.accent }}</b></span>
        <small>• {{ site.brand.sub }} •</small>
      </span>
    </RouterLink>
    <nav aria-label="Principal">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        :class="{ current: link.active() }"
        :aria-current="link.active() ? 'page' : undefined"
      >{{ link.label }}</RouterLink>
    </nav>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 8px;
  z-index: 50;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  min-height: 72px;
  margin-top: 16px;
  background: rgb(18 22 27 / 0.94);
  border: 1px solid var(--line);
  clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px), 0 14px);
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 44px 8px 24px;
  background: #1a2128;
  clip-path: polygon(0 0, 100% 0, 100% 45%, calc(100% - 30px) 100%, 0 100%);
  text-decoration: none;
}
.brand img {
  object-fit: contain;
}
.name {
  display: flex;
  flex-direction: column;
  text-transform: uppercase;
  line-height: 1.2;
  font-size: 1.17rem; /* desde 14 pt en negrita cuenta como texto grande (contraste) */
}
.name small {
  text-align: center;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.25em;
  color: var(--muted);
}
.red { color: var(--red); }
.steel { color: #6c8fa3; }
nav {
  display: flex;
  align-items: center;
  gap: 32px;
  padding-right: 32px;
}
nav a {
  position: relative;
  padding: 8px 0;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-decoration: none;
}
nav a::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: var(--line);
  transition: background-color 0.2s;
}
nav a:hover::after { background: var(--red); }
nav a.current::after { background: var(--paper); }

@media (max-width: 640px) {
  .header {
    flex-direction: column;
  }
  .brand {
    justify-content: center;
    clip-path: none;
    padding: 8px;
  }
  .brand img {
    height: 38px;
    width: auto;
  }
  nav {
    justify-content: center;
    gap: clamp(8px, 3.4vw, 24px);
    padding: 4px 8px 8px;
  }
  nav a {
    font-size: clamp(0.66rem, 3vw, 0.85rem);
  }
}
</style>
