import { defineConfig } from 'vite';

// Relative base so the build works on a user site (jellyarr.github.io),
// a project site (owner.github.io/Jellyarr-Site/) or a custom domain.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', assetsInlineLimit: 0 },
});
