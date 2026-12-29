import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Needs the Firebase emulators, so it runs apart from `npm test`: see `npm run test:rules`.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    include: ['tests/rules/**/*.test.ts'],
    // Every file seeds the same emulators.
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
  },
})
