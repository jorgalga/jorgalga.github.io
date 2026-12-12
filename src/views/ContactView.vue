<!--
  Formulario de contacto sin backend.
  Con site.formKey (clave de web3forms.com) el mensaje se envía desde la web;
  sin ella, se abre el programa de correo con el mensaje ya escrito.
-->
<script setup lang="ts">
import { reactive, ref } from 'vue'
import WireVisual from '../components/WireVisual.vue'
import profile from '../content/profile.json'
import { site } from '../site'

const form = reactive({ name: '', email: '', message: '', botcheck: false })
const status = ref<'idle' | 'sending' | 'sent' | 'error'>('idle')
const copied = ref(false)
const direct = Boolean(site.formKey)

async function send() {
  const subject = `${site.brand.main} contact from ${form.name}`
  if (!direct) {
    const body = `${form.message}\n\n${form.name} (${form.email})`
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    return
  }
  status.value = 'sending'
  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: site.formKey, subject, ...form }),
    })
    if (!(await response.json()).success) throw new Error()
    status.value = 'sent'
    Object.assign(form, { name: '', email: '', message: '' })
  } catch {
    status.value = 'error'
  }
}

async function copyEmail() {
  await navigator.clipboard.writeText(site.email)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}
</script>

<template>
  <section class="page contact">
    <WireVisual shape="envelope" />
    <h1>Contact</h1>
    <p class="lead">Got a project in mind? Tell me about it.</p>

    <form class="panel" @submit.prevent="send">
      <label>
        <span>Name</span>
        <input v-model.trim="form.name" name="name" autocomplete="name" required>
      </label>
      <label>
        <span>Email</span>
        <input v-model.trim="form.email" name="email" type="email" autocomplete="email" required>
      </label>
      <label class="wide">
        <span>Message</span>
        <textarea v-model.trim="form.message" name="message" rows="6" required></textarea>
      </label>
      <!-- trampa para robots de spam: las personas no la ven -->
      <input v-model="form.botcheck" type="checkbox" name="botcheck" class="trap" tabindex="-1" aria-hidden="true">
      <div class="wide submit">
        <button class="btn panel" :disabled="status === 'sending'">
          {{ status === 'sending' ? 'Sending…' : 'Send message' }}
        </button>
        <p role="status">
          <template v-if="status === 'sent'">Message sent. Thanks, I’ll get back to you soon.</template>
          <template v-else-if="status === 'error'">It couldn’t be sent. Please email me directly.</template>
          <template v-else-if="!direct">Opens your email app with the message ready to send.</template>
        </p>
      </div>
    </form>

    <div class="direct">
      <span>Or reach me directly:</span>
      <a :href="`mailto:${site.email}`">{{ site.email }}</a>
      <button type="button" @click="copyEmail">{{ copied ? 'Copied ✓' : 'Copy email' }}</button>
      <a :href="profile.linkedin" target="_blank" rel="noopener">LinkedIn ↗</a>
    </div>
  </section>
</template>

<style scoped>
.contact {
  position: relative;
  max-width: 760px;
  margin-top: 48px;
}
/* más pequeño que en las listas: aquí la cabecera es más baja */
.contact .wire {
  top: -20px;
  width: 150px;
}
.lead {
  color: var(--muted);
  font-size: 1.1rem;
}
form {
  --cut: 18px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  padding: 32px;
}
label {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
label span {
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
input,
textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 0;
  background: #0b0d10;
  color: var(--paper);
  font: 400 1rem var(--font);
}
textarea {
  resize: vertical;
}
input:focus-visible,
textarea:focus-visible {
  outline: none;
  border-color: var(--red);
}
.wide {
  position: relative;
  grid-column: 1 / -1;
}
.trap {
  display: none;
}
.submit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}
.submit p {
  margin: 0;
  color: var(--muted);
  font-size: 0.85rem;
}
.direct {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 20px;
  margin-top: 24px;
  color: var(--muted);
  font-size: 0.9rem;
}
.direct a {
  color: var(--paper);
}
.direct button {
  padding: 4px 12px;
  border: 1px solid var(--steel);
  background: none;
  color: var(--paper);
  font: 500 0.8rem var(--font);
  cursor: pointer;
}
.direct button:hover {
  border-color: var(--red);
}
@media (max-width: 640px) {
  form {
    grid-template-columns: 1fr;
    padding: 24px 20px;
  }
}
</style>
