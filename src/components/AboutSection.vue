<script setup lang="ts">
import SectionTitle from './SectionTitle.vue'

const contactUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSfJDn8YDm_Fhzda4x389G9HvnQ4dUmrpxP5fL0__8Cyf-mINA/viewform'
const cvUrl = 'https://docs.google.com/document/d/1CFnzFMKuqNPjmQVh1hOPp0VI7ZwMVLFW5-FZ5UweLEY/edit?usp=sharing'
</script>

<template>
  <section class="about">
    <SectionTitle text="Who am I?" />
    <img src="/static/avatar2.jpg" alt="Jorge Gálvez Gabarda">
    <h2 class="name">Jorge Gálvez Gabarda</h2>
    <h3>@jorgalga</h3>
    <h3><b>Creative developer</b> (Freelancer)</h3>
    <p>
      Creative developer and researcher on New Media. Expertise in development of hypermedia
      projects, digital media integration, audiovisual communication and software engineering.
      Currently based in Valencia as freelancer.<br><br>
      If you have any idea to carry on and you need some development feel free to contact me
      (jorgalga83@gmail.com).<br>
      <a class="btn" target="_blank" :href="contactUrl">Contact</a>
      <a class="btn" target="_blank" :href="cvUrl">CV</a>
    </p>
  </section>
</template>

<style scoped>
.about {
  padding: 8vh 0 10vh;
  min-height: 100vh;
  box-sizing: border-box;
}
img {
  width: 256px;
  height: auto;
  margin-bottom: 30px;
  filter: grayscale(1) contrast(1.2);
}
h1 {
  margin-bottom: 8vh;
}
.name {
  margin-bottom: 0;
}
p {
  width: 90%;
  max-width: 640px;
  margin: 0 auto 15px;
}
</style>
