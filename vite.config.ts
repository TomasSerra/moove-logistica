import { readFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'

const read = (file: string) => readFileSync(path.resolve(__dirname, file), 'utf8')

// Inlines the truck in index.html so the splash shows before React loads.
// React imports the same SVG file, so there is only one drawing to maintain.
function inlineSplash(): Plugin {
  return {
    name: 'moove-inline-splash',
    transformIndexHtml: (html) =>
      html
        .replace('<!--truck-css-->', () => `<style>${read('src/styles/truck.css')}</style>`)
        .replace('<!--truck-svg-->', () => read('src/assets/truck.svg')),
  }
}

export default defineConfig({
  plugins: [react(), inlineSplash()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    // The date bug only shows west of UTC, so tests run in the users' time zone.
    env: { TZ: 'America/Argentina/Buenos_Aires' },
  },
})
