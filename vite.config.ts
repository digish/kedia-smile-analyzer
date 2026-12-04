import { execSync } from 'node:child_process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function buildMetaPlugin() {
  return {
    name: 'kedia-build-meta',
    buildStart() {
      execSync('node scripts/write-build-meta.mjs', { stdio: 'inherit' })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [buildMetaPlugin(), react()],
  server: {
    host: true,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})