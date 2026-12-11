<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <h1 :aria-label="text">
    <span v-for="(letter, i) in text" :key="i" aria-hidden="true">{{ letter }}</span>
  </h1>
</template>

<style scoped>
span {
  min-width: 50px;
  display: inline-block;
  background-color: white;
  color: black;
  margin: 5px;
}
@media only screen and (max-width: 600px) {
  span {
    margin: 0 0 5px;
  }
}
</style>
