import { readFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const testsFile = path.resolve(import.meta.dirname, 'src/data/tests.json')

/**
 * Feature flag for copyright-restricted tests.
 *
 * `restricted: true` tests are included in local dev (`bun dev`) and dropped
 * from production builds (GitHub Pages), so their items never ship in the
 * public bundle. Override with VITE_SHOW_RESTRICTED_TESTS=true|false.
 */
function restrictedTestsPlugin(includeRestricted: boolean): Plugin {
  return {
    name: 'restricted-tests',
    enforce: 'pre',
    load(id) {
      if (id.split('?')[0] !== testsFile) return null
      const tests = JSON.parse(readFileSync(testsFile, 'utf8')) as { restricted?: boolean }[]
      const visible = includeRestricted ? tests : tests.filter((test) => !test.restricted)
      return JSON.stringify(visible)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const flag = env.VITE_SHOW_RESTRICTED_TESTS
  const includeRestricted = flag === 'true' || (flag !== 'false' && command === 'serve')

  return {
    plugins: [restrictedTestsPlugin(includeRestricted), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    base: './',
    build: {
      // The 90-test catalogue (bilingual items) dominates the bundle on purpose:
      // it ships as static data so the app works offline and without a server.
      chunkSizeWarningLimit: 1200,
    },
  }
})
