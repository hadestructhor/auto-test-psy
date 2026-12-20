import { readFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const testsFile = path.resolve(import.meta.dirname, 'src/data/tests.json')

/** Strips restricted items so the test stays available as a reference sheet. */
function stripRestrictedItems<T extends { restricted?: boolean; publicAllowed?: boolean; items?: unknown[] }>(
  test: T,
): T {
  if (!test.restricted || test.publicAllowed) return test
  return { ...test, items: [], values: [], options: [], optionsFr: [], bands: undefined }
}

/**
 * Feature flag for copyright-restricted tests.
 *
 * In local dev (`bun dev`) restricted tests ship full interactive items.
 * Production builds (GitHub Pages) keep them as reference sheets: description,
 * summary, credit and official links, but no reproduced items. Override with
 * VITE_SHOW_RESTRICTED_TESTS=true|false.
 */
function restrictedTestsPlugin(includeItems: boolean): Plugin {
  return {
    name: 'restricted-tests',
    enforce: 'pre',
    load(id) {
      if (id.split('?')[0] !== testsFile) return null
      const tests = JSON.parse(readFileSync(testsFile, 'utf8')) as { restricted?: boolean; items?: unknown[] }[]
      const visible = includeItems ? tests : tests.map(stripRestrictedItems)
      return JSON.stringify(visible)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const flag = env.VITE_SHOW_RESTRICTED_TESTS
  const includeItems = flag === 'true' || (flag !== 'false' && command === 'serve')

  return {
    plugins: [restrictedTestsPlugin(includeItems), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    base: './',
    build: {
      // The 90-test catalogue (bilingual items) dominates the bundle on purpose:
      // it ships as static data so the app works offline and without a server.
      chunkSizeWarningLimit: 1300,
    },
  }
})
