<script setup lang="ts">
import { editMode, editUrl } from '../editMode'

defineProps<{ collection: string; entry?: string; label?: string }>()
</script>

<template>
  <a v-if="editMode" class="edit-link" :href="editUrl(collection, entry)" target="_blank" rel="noopener" @click.stop>
    ✎ {{ label ?? 'edit' }}
  </a>
</template>

<style scoped>
.edit-link {
  position: relative;
  z-index: 3;
  display: inline-block;
  padding: 1px 9px;
  border: 1px dashed var(--steel);
  color: var(--muted);
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-decoration: none;
  text-transform: uppercase;
  white-space: nowrap;
}
.edit-link:hover,
.edit-link:focus-visible {
  border-color: var(--red);
  color: var(--paper);
}
@media print {
  .edit-link {
    display: none;
  }
}
</style>
