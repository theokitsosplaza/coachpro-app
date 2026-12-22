import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname),
      // Only means something inside Next's bundler.
      'server-only': path.resolve(import.meta.dirname, 'test/empty.ts'),
    },
  },
  test: { include: ['test/**/*.test.ts'] },
})
