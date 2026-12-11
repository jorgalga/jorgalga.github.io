<script setup lang="ts">
import studies from '../content/studies.json'
import { site } from '../site'
</script>

<template>
  <section class="page studio">
    <h1>Studio</h1>
    <div class="about panel">
      <img src="/static/avatar2.jpg" :alt="site.author">
      <div>
        <h2>{{ site.author }}</h2>
        <p class="job">{{ site.jobTitle }} · {{ site.alias }}</p>
        <p>
          Creative developer and researcher on New Media. Expertise in development of hypermedia
          projects, digital media integration, audiovisual communication and software engineering.
          Currently based in Valencia as freelancer.
        </p>
      </div>
    </div>

    <h2 class="label">Studies</h2>
    <ol>
      <li v-for="item in studies" :key="item.year" class="panel">
        <span class="year">{{ item.year }}</span>
        <p lang="es">{{ item.title }}</p>
        <p class="place">{{ item.place }}</p>
      </li>
    </ol>

    <p class="lab">Looking for personal work and experiments? <RouterLink to="/lab">Visit the Lab →</RouterLink></p>
  </section>
</template>

<style scoped>
.studio {
  margin-top: 56px;
}
.lab {
  margin-top: 40px;
  color: var(--muted);
  font-size: 0.9rem;
}
.about {
  --cut: 22px;
  display: flex;
  gap: 32px;
  align-items: center;
  padding: 32px;
  margin-bottom: 56px;
}
img {
  width: 220px;
  height: auto;
  filter: grayscale(1) contrast(1.2);
  clip-path: polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px);
}
.job {
  color: var(--red);
  font-weight: 700;
}
ol {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  padding: 20px;
}
li p {
  margin: 8px 0 0;
  font-size: 0.9rem;
}
.year {
  color: var(--red);
  font-size: 1.4rem;
  font-weight: 700;
}
li .place {
  color: var(--muted);
}
@media (max-width: 640px) {
  .about {
    flex-direction: column;
    align-items: flex-start;
    padding: 24px;
  }
}
</style>
