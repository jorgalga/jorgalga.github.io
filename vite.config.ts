import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { projectContent } from './build/content-plugin.ts'

export default defineConfig({
  plugins: [vue(), projectContent()],
  // three.js ocupa unos 540 kB y se carga aparte
  build: { chunkSizeWarningLimit: 600 },
})
