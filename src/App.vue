<script setup lang="ts">
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import { sectionOf } from './router'
</script>

<template>
  <SiteHeader />
  <main>
    <!-- la clave reinicia buscador y filtros al pasar de Projects a Lab -->
    <RouterView v-slot="{ Component, route }">
      <component :is="Component" :key="sectionOf(route) ?? route.path" />
    </RouterView>
  </main>
  <SiteFooter />
</template>
