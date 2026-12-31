import { defineConfig } from 'vite'

// Append a standalone entry without changing the original page's chunk graph.
export default defineConfig({
  build: { copyPublicDir: false, emptyOutDir: false, rollupOptions: { input: 'evolution.html' } },
})
