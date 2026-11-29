import { defineConfig } from 'vite';
export default defineConfig({
  root: 'apps/classroom',
  build: {
    outDir: '../../dist/classroom',
    emptyOutDir: true,
  },
  server: { host: '127.0.0.1' },
});
