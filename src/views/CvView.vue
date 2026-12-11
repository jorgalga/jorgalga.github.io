<!--
  CV generado a partir de content/profile.json, los mismos datos que About.
  "Download PDF" abre el diálogo de impresión: ahí se elige "Guardar como PDF".
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import profile from '../content/profile.json'
import { site } from '../site'

const web = 'jorgalga.github.io'

// el título de la página es el nombre que el navegador propone para el PDF
const title = document.title
onMounted(() => (document.title = `CV - ${site.author}`))
onBeforeUnmount(() => (document.title = title))

const print = () => window.print()
</script>

<template>
  <section class="page cv-page">
    <div class="toolbar">
      <button class="btn panel" @click="print">Download PDF</button>
      <span>In the print dialog, choose “Save as PDF”.</span>
    </div>

    <article class="cv">
      <header>
        <div>
          <h1>{{ site.author }}</h1>
          <p class="headline">{{ profile.headline }}</p>
          <p class="keywords">{{ profile.keywords.join(' · ') }}</p>
          <p class="contact">
            {{ profile.location }} ·
            <a :href="`mailto:${site.email}`">{{ site.email }}</a> ·
            <a :href="`https://${web}`">{{ web }}</a> ·
            <a :href="profile.linkedin">LinkedIn</a>
          </p>
        </div>
        <img :src="site.brand.logo" alt="">
      </header>

      <h2>Profile</h2>
      <p v-for="text in profile.summary" :key="text">{{ text }}</p>

      <h2>Focus areas</h2>
      <p v-for="area in profile.focus" :key="area.title"><b>{{ area.title }}.</b> {{ area.text }}</p>

      <h2>Experience</h2>
      <div v-for="job in profile.experience" :key="`${job.company}-${job.period}`" class="entry">
        <div class="head">
          <h3>{{ job.role }} · {{ job.company }}</h3>
          <span>{{ job.period }}<template v-if="job.location"> · {{ job.location }}</template></span>
        </div>
        <p>{{ job.description }}</p>
        <ul>
          <li v-for="item in job.highlights" :key="item">{{ item }}</li>
        </ul>
      </div>

      <h2>Education</h2>
      <div v-for="item in profile.education" :key="item.title" class="entry head">
        <p><b>{{ item.title }}</b>, {{ item.place }}</p>
        <span>{{ item.period }}</span>
      </div>

      <h2>Skills & languages</h2>
      <p><b>Top skills:</b> {{ profile.skills.join(', ') }}</p>
      <p><b>Languages:</b> {{ profile.languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(', ') }}</p>
    </article>
  </section>
</template>

<style scoped>
.cv-page {
  max-width: 860px;
  margin-top: 32px;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  color: var(--muted);
  font-size: 0.85rem;
}
/* hoja en blanco, pensada para papel */
.cv {
  padding: clamp(20px, 6vw, 56px);
  background: white;
  color: #1a1f24;
  font-size: 0.85rem;
  line-height: 1.5;
}
header {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 16px;
  border-bottom: 3px solid var(--red);
}
header img {
  width: 52px;
  height: auto;
  align-self: center;
}
h1 {
  margin: 0 0 4px;
  font-size: 1.7rem;
}
header p {
  margin: 0;
}
.headline {
  color: var(--red);
  font-size: 1rem;
  font-weight: 700;
}
.keywords,
.contact {
  color: var(--steel);
}
a {
  color: inherit;
}
h2 {
  margin: 22px 0 10px;
  padding-bottom: 4px;
  border-bottom: 1px solid #cfd8de;
  color: var(--steel);
  font-size: 0.95rem;
  letter-spacing: 0.08em;
  break-after: avoid;
}
h3 {
  margin: 0;
  font-size: 0.9rem;
  text-transform: none;
}
p {
  margin: 0 0 6px;
}
.entry {
  margin-bottom: 12px;
  break-inside: avoid;
}
.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 0 16px;
}
.head span {
  color: var(--steel);
  font-size: 0.8rem;
  font-weight: 600;
}
.head p {
  margin: 0;
}
ul {
  margin: 0;
  padding-left: 18px;
}

@media print {
  .toolbar {
    display: none;
  }
  .cv-page {
    width: 100%;
    max-width: none;
    margin: 0;
  }
  .cv {
    padding: 0;
    font-size: 9.5pt;
  }
}
</style>

<!-- Al imprimir el CV se quitan la cabecera, el pie y el fondo de la web -->
<style>
@media print {
  @page {
    size: A4;
    margin: 14mm;
  }
  body:has(.cv) {
    min-height: 0;
    background: white;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  body:has(.cv) > #app > :not(main) {
    display: none;
  }
}
</style>
