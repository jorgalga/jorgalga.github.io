<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { clients, hasDetail } from '../content'
import { ROLES, type Project } from '../content/schema'

const props = defineProps<{ project: Project }>()
defineEmits<{ open: [] }>()

const client = computed(() => clients[props.project.client]!)
const roles = computed(() => props.project.roles.map((r) => ROLES[r]).join(' / '))

// La tarjeta aparece con una animación la primera vez que entra en pantalla.
const card = useTemplateRef('card')
const displayed = ref(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    displayed.value = true
    observer?.disconnect()
  })
  observer.observe(card.value!)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <article ref="card" class="card" :class="{ displayed }">
    <component
      :is="client.url ? 'a' : 'span'"
      class="client"
      :style="{ backgroundImage: `url(${client.logo})` }"
      :href="client.url"
      :target="client.url ? '_blank' : undefined"
      :title="client.name"
    />
    <div v-if="project.cover" class="cover">
      <img class="front" :src="project.cover.image" alt="" loading="lazy">
      <img class="floating" :src="project.cover.hover" alt="" loading="lazy">
      <div class="tint"></div>
    </div>
    <div class="text">
      <p><span class="year">{{ project.year }}</span></p>
      <p class="title"><b>{{ project.title }}<template v-if="project.note"><br>({{ project.note }})</template></b></p>
      <p v-if="roles">{{ roles }}</p>
      <p class="links">
        <a v-if="hasDetail(project)" :href="`#/${project.slug}`" @click.prevent="$emit('open')"><b>[+info]</b></a>
        <a v-for="link in project.links" :key="link.url" :href="link.url" target="_blank"><b>[{{ link.label }}]</b></a>
      </p>
    </div>
  </article>
</template>

<style scoped>
.card {
  position: relative;
  margin-bottom: 6px;
  border-radius: 2px;
  transition: 0.5s;
  opacity: 0;
  transform: translate3d(0, 35%, 0);
}
.card.displayed {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}
.client {
  position: absolute;
  top: 0;
  right: 15px;
  width: 60px;
  height: 59px;
  z-index: 15;
  background-color: white;
  background-size: contain;
  background-position: right top;
  background-repeat: no-repeat;
  box-shadow: 0 0 10px grey;
  opacity: 0.5;
  transition: 0.5s;
}
.cover {
  position: relative;
  z-index: 10;
}
.cover img {
  width: 100%;
  display: block;
  cursor: pointer;
}
.cover img.front {
  position: relative;
  z-index: 10;
  filter: grayscale(100%);
  transition: 0.5s;
}
.cover img.floating {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 5;
}
.tint {
  position: absolute;
  inset: 0;
  z-index: 11;
  background-color: #5a8288;
  mix-blend-mode: color;
  pointer-events: none;
}
@media only screen and (min-width: 600px) {
  .card:hover img.front,
  .card:hover .tint {
    opacity: 0;
  }
  .card:hover .client {
    opacity: 0.9;
  }
}
.text {
  position: relative;
  z-index: 5;
  padding: 65px 15px 55px;
  background-color: #07889b;
  text-align: left;
}
p {
  margin: 0 0 5px;
}
.title,
.links {
  margin-top: 25px;
}
.year {
  display: inline-block;
  background-color: #171717;
  color: white;
  padding: 6px 15px;
  font-weight: 900;
  font-size: 20px;
  font-style: italic;
  margin-left: -15px;
}
a {
  color: #943232;
}
.links a {
  margin-right: 6px;
}
</style>
