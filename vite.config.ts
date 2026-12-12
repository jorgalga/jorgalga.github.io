import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'
import { projectContent } from './build/content-plugin.ts'

/** En desarrollo, /admin/ debe abrir el panel del CMS y no la web (en GitHub Pages ya lo hace solo). */
const cmsPage = (): Plugin => ({
  name: 'cms-page',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url && /^\/admin\/?(\?.*)?$/.test(req.url)) req.url = '/admin/index.html'
      next()
    })
  },
})

export default defineConfig({
  plugins: [vue(), projectContent(), cmsPage()],
  // three.js ocupa unos 540 kB y se carga aparte
  build: { chunkSizeWarningLimit: 600 },
})
