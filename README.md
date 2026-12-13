# Aurel Site

The showcase website for [Aurel](https://github.com/MedRAM-RAM/Aurel): Jellyfin and a complete *arr stack in one Android app.

- Bilingual: Arabic (RTL, default) and English. Switch with the language button or `?lang=en`.
- Interactive stack explorer, step-by-step Full Sync demo, setup presets (indexers and quality profiles), storage layout, install guide.
- Latest stable release (APK + SHA-256 when available) loaded live from the GitHub API, with a built-in fallback.
- Plain HTML/CSS/JS built with Vite. No framework, no runtime dependencies.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # output in dist/
npm run preview
```

## Deploy

`.github/workflows/deploy.yml` builds the site and publishes `dist/` to GitHub Pages on every push.
In the repository go to **Settings › Pages** and set **Source** to **GitHub Actions** once.

Custom domain: `jellyarr.medram.win` (see `public/CNAME`). Point a DNS `CNAME` record for `jellyarr` at `medram-ram.github.io`.

The build uses relative paths (`base: './'`), so it works at `https://<owner>.github.io/<repo>/`,
at a user/organization site such as `https://jellyarr.github.io/`, or on a custom domain.
