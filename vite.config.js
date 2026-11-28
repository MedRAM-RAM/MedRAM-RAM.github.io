import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relative base so the build works on a user site (jellyarr.github.io),
// a project site (owner.github.io/Jellyarr-Site/) or a custom domain.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        addon: resolve(__dirname, 'addon/index.html'),
      },
    },
  },
});
