import { defineConfig } from 'vite';

/**
 * Build used only to produce the standalone single-file preview that Mohamed
 * opens from Files on his tablet. Everything is folded into one bundle and every
 * asset becomes a data URI, so the result makes no network requests at all.
 *
 * The app's normal build (`vite.config.ts`) is untouched.
 */
export default defineConfig({
  base: './',
  // A saved file has no service worker and no install prompt, so the registration
  // branch is compiled out rather than left to fail at runtime.
  define: { 'import.meta.env.PROD': 'false' },
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: false,
    // Inline every asset (fonts, images) into the CSS/JS as a data URI.
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        format: 'iife',
        entryFileNames: 'app.js',
        assetFileNames: 'app.[ext]',
      },
    },
  },
});
