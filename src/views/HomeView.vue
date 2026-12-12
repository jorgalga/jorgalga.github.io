<script setup lang="ts">
import { useRouter } from 'vue-router'
import ComingSoon from '../components/ComingSoon.vue'
import IntroVideo from '../components/IntroVideo.vue'
import ProjectGrid from '../components/ProjectGrid.vue'
import { projectsIn } from '../content'
import { site } from '../site'

const router = useRouter()
// En la portada solo sale el trabajo nuevo del estudio
const projects = projectsIn.studio
const latest = projects.slice(0, 6)
</script>

<template>
  <section class="page">
    <div class="hero panel">
      <div class="screen">
        <IntroVideo />
        <div class="tint"></div>
      </div>
      <div class="content">
        <img :src="site.brand.logo" alt="" class="mark" width="240" height="430">
        <div>
          <h1>
            <span class="red">{{ site.brand.main }}</span> {{ site.brand.accent }} {{ site.brand.sub }}
          </h1>
          <p>{{ site.tagline }}</p>
          <div class="actions">
            <RouterLink class="btn panel" to="/studio">The studio</RouterLink>
            <RouterLink class="btn panel secondary" to="/about">About</RouterLink>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="page latest">
    <h2 class="label">From the studio</h2>
    <ComingSoon v-if="!projects.length" />
    <ProjectGrid v-else :projects="latest" @open="(slug) => router.push(`/projects/${slug}`)" />
    <p v-if="projects.length > latest.length" class="more">
      <RouterLink class="btn panel secondary" to="/studio">All {{ projects.length }} projects</RouterLink>
    </p>
  </section>
</template>

<style scoped>
.hero {
  --cut: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: min(76vh, 660px);
  margin-top: 24px;
}
.screen {
  position: absolute;
  inset: 8px;
  overflow: hidden;
  clip-path: polygon(18px 0, calc(100% - 18px) 0, 100% 18px, 100% calc(100% - 18px), calc(100% - 18px) 100%, 18px 100%, 0 calc(100% - 18px), 0 18px);
}
.tint {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, rgb(11 13 16 / 0.82) 15%, rgb(11 13 16 / 0.55) 45%, rgb(11 13 16 / 0.1) 85%);
}
.content {
  position: relative;
  text-shadow: 0 2px 12px rgb(0 0 0 / 0.8);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 40px 24px;
  text-align: center;
}
.mark {
  width: 120px;
  height: auto;
  filter: drop-shadow(0 6px 18px rgb(0 0 0 / 0.7));
}
h1 {
  margin-top: 0;
}
.red { color: var(--red); }
p {
  max-width: 44ch;
  margin-inline: auto;
  font-size: 1.1rem;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 28px;
}
.latest {
  margin-top: 72px;
}
.more {
  max-width: none;
  margin-top: 32px;
  text-align: center;
}
@media (max-width: 640px) {
  .mark {
    width: 80px;
  }
}
</style>
