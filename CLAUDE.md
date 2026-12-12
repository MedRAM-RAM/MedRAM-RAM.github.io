# Notes for Claude Code (Aurel Server site)

## Always publish
- Work directly on `main` (GitHub Pages deploys only from `main`, via `.github/workflows/deploy.yml`).
  If a change was made on another branch, merge it into `main` and push before finishing.
- After pushing, wait for the "Deploy site to GitHub Pages" run, check it succeeded and that
  https://jellyarr.medram.win shows the change, then tell the user.
- When a new app build is released (repo MedRAM-RAM/Jellyarr, `build-<run>-<version>`), update
  `FALLBACK_RELEASE` in `src/i18n.js` and the version in `index.html` to it.

## Working here
- Plain HTML/CSS/JS with Vite: `npm ci && npx vite build`. Arabic and English texts live in `src/i18n.js`.
- Footer credit: "تطوير MedRAM · مفتوح المصدر GPLv3". Do not mention the old upstream project or the old app
  (com.fishbowl.app, 2.x) on the site; the upstream copyright notice lives in the app repo's THIRD_PARTY_LICENSES.md.
- Service icons are the app's own logos in `public/icons/`.
