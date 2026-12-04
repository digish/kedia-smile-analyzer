import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Regenerates shared/buildMeta.ts; increments build-number.json only on `vite build`. */
function buildMetaPlugin(increment: boolean): Plugin {
  return {
    name: 'kedia-build-meta',
    buildStart() {
      const flag = increment ? ' --increment' : ''
      execSync(`node scripts/write-build-meta.mjs${flag}`, {
        stdio: 'inherit',
        env: process.env,
      })
    },
    transformIndexHtml(html) {
      try {
        const metaPath = new URL('./shared/buildMeta.ts', import.meta.url)
        const src = readFileSync(metaPath, 'utf8')
        const buildNumber = /buildNumber:\s*(\d+)/.exec(src)?.[1] ?? '?'
        const gitSha = /gitSha:\s*"([^"]+)"/.exec(src)?.[1] ?? '?'
        const builtAt = /builtAt:\s*"([^"]+)"/.exec(src)?.[1] ?? ''
        const tag = `<meta name="x-kedia-deploy" content="build=${buildNumber};sha=${gitSha};at=${builtAt}" />`
        return html.replace('</head>', `    ${tag}\n  </head>`)
      } catch {
        return html
      }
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