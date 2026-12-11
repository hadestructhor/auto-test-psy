import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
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
})
