import { execSync } from 'node:child_process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Regenerates shared/buildMeta.ts; increments build-number.json only on `vite build`. */
function buildMetaPlugin(increment: boolean) {
  return {
    name: 'kedia-build-meta',
    buildStart() {
      const flag = increment ? ' --increment' : ''
      execSync(`node scripts/write-build-meta.mjs${flag}`, { stdio: 'inherit' })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: command === 'build' ? [buildMetaPlugin(true), react()] : [react()],
  server: {
    host: true,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
}))