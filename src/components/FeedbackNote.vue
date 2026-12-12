<!--
  Opinión sobre una entrada, en privado: llega por correo (Web3Forms), no se publica.
  Cerrado ocupa una línea; la caja solo aparece al elegir una reacción.
-->
<script setup lang="ts">
import { reactive, ref, shallowRef } from 'vue'
import { site } from '../site'

// `support`: enlace mínimo a Ko-fi al final de la línea
const props = defineProps<{ title: string; support?: boolean }>()

// `icon` va en el asunto del correo; en la web se dibuja `path`, de líneas rectas como el logo
const REACTIONS = [
  { icon: '🔥', label: 'Love it', path: 'M12 2 18 9 20 15 16 21H8L4 15 6 8 9 11Z M12 11 15.5 16 12 21 8.5 16Z' },
  { icon: '👍', label: 'Nice', path: 'M3 10H7V21H3Z M7 11 11 3 14 4 13 9H20L21 11 18 20 16 21H7 M7 11 13 9' },
  { icon: '🤔', label: 'Not sure', path: 'M8 8 9 5 12 3.5 15.5 5 16.5 8.5 12 12.5V15.5 M12 18.5 14 20.5 12 22.5 10 20.5Z' },
]
const choice = shallowRef<(typeof REACTIONS)[number]>()
const form = reactive({ message: '', email: '', botcheck: false })
const status = ref<'idle' | 'sending' | 'sent' | 'error'>('idle')

async function send() {
  status.value = 'sending'
  try {
    const reaction = `${choice.value!.icon} ${choice.value!.label}`
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: site.formKey,
        subject: `${reaction} · ${props.title}`,
        entry: props.title,
        reaction,
        message: form.message || '(no message)',
        ...(form.email && { email: form.email }),
        botcheck: form.botcheck,
      }),
    })
    if (!(await response.json()).success) throw new Error()
    status.value = 'sent'
  } catch {
    status.value = 'error'
  }
}
</script>

<template>
  <div class="feedback" :class="{ support }">
    <a v-if="support" class="kofi" :href="site.kofi" target="_blank" rel="noopener">Support on Ko-fi ↗</a>
    <p v-if="status === 'sent'" class="thanks" role="status">Thanks for the note!</p>
    <template v-else>
      <div class="line" role="group" aria-label="What did you think?">
        <span aria-hidden="true">What did you think?</span>
        <button
          v-for="r in REACTIONS"
          :key="r.label"
          type="button"
          class="reaction panel"
          :aria-label="r.label"
          :title="r.label"
          :aria-pressed="choice === r"
          @click="choice = choice === r ? undefined : r"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="r.path" /></svg>
        </button>
      </div>
      <form v-if="choice" class="panel" @submit.prevent="send">
        <textarea v-model.trim="form.message" rows="3" maxlength="2000" aria-label="Your note (optional)" placeholder="Anything to add? (optional)"></textarea>
        <input v-model.trim="form.email" type="email" autocomplete="email" aria-label="Your email (optional)" placeholder="Email, if you want a reply (optional)">
        <!-- trampa para robots de spam: las personas no la ven -->
        <input v-model="form.botcheck" type="checkbox" class="trap" tabindex="-1" aria-hidden="true">
        <div class="submit">
          <button class="btn panel" :disabled="status === 'sending'">{{ status === 'sending' ? 'Sending…' : 'Send' }}</button>
          <small role="status">{{ status === 'error' ? 'It couldn’t be sent. Please try again later.' : 'Private: only the studio reads it.' }}</small>
        </div>
      </form>
    </template>
  </div>
</template>

<style scoped>
.feedback {
  margin-top: 40px;
}
/* flota a la derecha de las reacciones; si no cabe, baja */
.feedback.support {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 24px;
}
.kofi {
  order: 1;
  margin-left: auto;
  color: var(--muted);
  font-size: 0.85rem;
  text-underline-offset: 3px;
}
.kofi:hover,
.kofi:focus-visible {
  color: var(--paper);
  text-decoration-color: var(--red);
}
.support form {
  order: 2;
  width: 100%;
  margin-top: 2px;
}
.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 0.9rem;
}
.line span {
  margin-right: 6px;
}
.reaction {
  --cut: 8px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 40px;
  padding: 0;
  border: 0;
  background: none;
  color: #8db4ca;
  cursor: pointer;
  transition: translate 0.2s, color 0.2s;
}
.reaction svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linejoin: miter;
}
.reaction:hover,
.reaction:focus-visible {
  --edge: var(--red);
  color: var(--paper);
  translate: 0 -2px;
}
.reaction[aria-pressed='true'] {
  --edge: #e25a45;
  --fill: var(--red);
  color: white;
}
form {
  --cut: 12px;
  display: grid;
  gap: 10px;
  margin-top: 12px;
  padding: 16px;
}
textarea,
input[type='email'] {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--ink);
  color: var(--paper);
  font: 500 16px var(--font); /* con menos de 16px el iPhone hace zoom al escribir */
  resize: vertical;
}
.trap {
  display: none;
}
.submit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}
small,
.thanks {
  margin: 0;
  color: var(--muted);
}
</style>
