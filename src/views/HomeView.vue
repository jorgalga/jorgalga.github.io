<script setup lang="ts">
import AboutSection from '../components/AboutSection.vue'
import IntroVideo from '../components/IntroVideo.vue'
import PortfolioSection from '../components/PortfolioSection.vue'

defineProps<{ slug?: string }>()
</script>

<template>
  <div class="home">
    <IntroVideo />
    <AboutSection />
    <PortfolioSection :slug="slug" />
  </div>
</template>

<style scoped>
.home {
  background-color: #171717;
}
</style>
