import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { createExtractionHandler } from './server/extract.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'OPENAI_')
  const handler = createExtractionHandler(env.OPENAI_API_KEY, env.OPENAI_MODEL)
  return {
    plugins: [react(), tailwind(), {
      name: 'optional-task-extraction',
      configureServer(server) { server.middlewares.use('/api/extract', handler) },
      configurePreviewServer(server) { server.middlewares.use('/api/extract', handler) },
    }],
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
  }
})
