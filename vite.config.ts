import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  appType: 'spa',
  build: {
    target: 'es2022',
    sourcemap: false,
    assetsInlineLimit: 4096
  },
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  preview: { host: '0.0.0.0', port: 4173, strictPort: true }
});