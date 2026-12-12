<script setup lang="ts">
import { ref } from 'vue'
import ProjectGrid from '../components/ProjectGrid.vue'
import ProjectModal from '../components/ProjectModal.vue'
import { findProject, hasDetail, projects, projectsIn } from '../content'
import type { Project } from '../content/schema'
import profile from '../content/profile.json'
import EditLink from '../components/EditLink.vue'
import { site } from '../site'

// El detalle se abre aquí mismo, sin salir de About
const selected = ref<Project>()

const byId = (ids: string[]) => ids.flatMap((id) => projects.find((p) => p.id === id) ?? [])
</script>

<template>
  <section class="page studio">
    <h1>About</h1>
    <div class="about panel">
      <!-- retrato low-poly como el logo; al pasar el ratón (o tocar) se ve la foto -->
      <div class="avatar" tabindex="0">
        <img src="/brand/avatar-poly.jpg" :alt="site.author" width="600" height="600">
        <img class="photo" src="/brand/avatar.jpg" alt="" width="600" height="600">
      </div>
      <div>
        <h2>{{ site.author }}</h2>
        <EditLink collection="settings" entry="profile" label="edit profile" />
        <p class="job">{{ profile.headline }}</p>
        <p class="meta">{{ profile.keywords.join(' · ') }}</p>
        <p class="meta">{{ profile.location }} · <a :href="profile.linkedin" target="_blank" rel="noopener">LinkedIn ↗</a> · <RouterLink to="/cv">CV</RouterLink></p>
      </div>
    </div>

    <div class="intro">
      <div class="summary">
        <p v-for="text in profile.summary" :key="text">{{ text }}</p>
      </div>
      <aside class="side panel">
        <h3>Top skills</h3>
        <ul class="tags">
          <li v-for="skill in profile.skills" :key="skill">{{ skill }}</li>
        </ul>
        <h3>Languages</h3>
        <dl>
          <div v-for="language in profile.languages" :key="language.name">
            <dt>{{ language.name }}</dt>
            <dd>{{ language.level }}</dd>
          </div>
        </dl>
      </aside>
    </div>
    <ul class="grid focus">
      <li v-for="area in profile.focus" :key="area.title" class="panel">
        <h3>{{ area.title }}</h3>
        <p>{{ area.text }}</p>
      </li>
    </ul>

    <h2 class="label">Experience</h2>
    <ol class="timeline">
      <li v-for="job in profile.experience" :key="`${job.company}-${job.period}`">
        <div class="when">
          <span>{{ job.period }}</span>
          <span v-if="job.location" class="meta">{{ job.location }}</span>
        </div>
        <div class="job-card panel">
          <h3>{{ job.company }}</h3>
          <p class="job">{{ job.role }}</p>
          <p>{{ job.description }}</p>
          <ul>
            <li v-for="item in job.highlights" :key="item">{{ item }}</li>
          </ul>
          <div v-if="byId(job.projects).length" class="related">
            <template v-for="project in byId(job.projects)" :key="project.id">
              <button v-if="hasDetail(project)" type="button" @click="selected = project">{{ project.title }}</button>
              <a v-else-if="project.links[0]" :href="project.links[0].url" target="_blank" rel="noopener">{{ project.title }} ↗</a>
              <span v-else>{{ project.title }}</span>
            </template>
          </div>
        </div>
      </li>
    </ol>

    <h2 class="label">Education</h2>
    <ol class="grid">
      <li v-for="item in profile.education" :key="item.title" class="panel">
        <span class="year">{{ item.period }}</span>
        <p>{{ item.title }}</p>
        <p class="meta">{{ item.place }}</p>
      </li>
    </ol>

    <h2 class="label work">Professional work</h2>
    <ProjectGrid :projects="projectsIn.portfolio" @open="(slug) => (selected = findProject(slug))" />

    <p class="archive">
      Looking for personal experiments? <RouterLink to="/lab">Visit the Lab →</RouterLink>
    </p>
    <ProjectModal :project="selected" @close="selected = undefined" />
  </section>
</template>

<style scoped>
.studio {
  margin-top: 56px;
}
.about {
  --cut: 22px;
  display: flex;
  gap: 32px;
  align-items: center;
  padding: 32px;
}
.avatar {
  position: relative;
  flex-shrink: 0;
  width: 220px;
  aspect-ratio: 1;
  clip-path: polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px);
}
.avatar img {
  display: block;
  width: 100%;
  height: 100%;
}
.avatar .photo {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 1.6s ease-in-out;
}
.avatar:hover .photo,
.avatar:focus .photo {
  opacity: 1;
}
.job {
  margin-bottom: 8px;
  color: var(--red);
  font-weight: 700;
}
.meta {
  margin: 0;
  color: var(--muted);
  font-size: 0.85rem;
}
.intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  align-items: start;
  gap: 40px;
  margin: 32px 0;
}
.summary > :last-child {
  margin-bottom: 0;
}
.side {
  padding: 24px;
}
.side h3 {
  color: #8db4ca;
  font-size: 0.85rem;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 24px;
  padding: 0;
  list-style: none;
}
.tags li {
  padding: 3px 10px;
  border: 1px solid var(--line);
  font-size: 0.78rem;
}
dl {
  margin: 0;
  font-size: 0.85rem;
}
dl div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
  border-top: 1px solid var(--line);
}
dd {
  margin: 0;
  color: var(--muted);
  text-align: right;
}
@media (max-width: 800px) {
  .intro {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
}
.label {
  margin-top: 56px;
}
ol,
.grid {
  margin: 0;
  padding: 0;
  list-style: none;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  gap: 16px;
}
.grid > li {
  padding: 20px;
}
.grid p {
  margin: 8px 0 0;
  font-size: 0.9rem;
}
.grid h3 {
  margin: 0;
  line-height: 1.35;
}
.grid .meta {
  color: var(--muted);
}
.focus {
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
}
.focus h3 {
  color: #8db4ca;
}
.year {
  color: var(--red);
  font-size: 1.2rem;
  font-weight: 700;
}

/* Cronología: fechas a la izquierda, línea y tarjeta */
.timeline > li {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  gap: 32px;
}
.when {
  display: flex;
  flex-direction: column;
  padding-top: 20px;
  text-align: right;
  font-size: 0.85rem;
  font-weight: 700;
}
.job-card {
  margin-bottom: 16px;
  padding: 20px 24px;
  font-size: 0.9rem;
}
.timeline > li {
  position: relative;
}
.timeline > li::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 195px;
  width: 2px;
  background: var(--line);
}
.timeline > li::after {
  content: '';
  position: absolute;
  top: 24px;
  left: 191px;
  width: 10px;
  height: 10px;
  background: var(--red);
  rotate: 45deg;
}
.job-card h3 {
  margin-bottom: 2px;
}
.job-card ul {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
  font-size: 0.85rem;
}
.related {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 14px;
}
.related > * {
  padding: 3px 10px;
  border: 1px solid var(--line);
  background: none;
  color: var(--muted);
  font: 500 0.75rem var(--font);
  text-align: left;
  text-decoration: none;
}
.related button,
.related a {
  border-color: var(--steel);
  color: var(--paper);
  cursor: pointer;
}
.related button:hover,
.related a:hover {
  border-color: var(--red);
}
.archive {
  margin-top: 40px;
  color: var(--muted);
  font-size: 0.9rem;
}

@media (max-width: 640px) {
  .about {
    flex-direction: column;
    align-items: flex-start;
    padding: 24px;
  }
  .timeline > li {
    display: block;
    padding-left: 20px;
  }
  .timeline > li::before {
    left: 4px;
  }
  .timeline > li::after {
    left: 0;
    top: 6px;
  }
  .when {
    padding: 0 0 8px;
    text-align: left;
  }
}
</style>
