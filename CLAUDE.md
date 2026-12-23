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

## Version numbers (owner's standing order, all repositories)
Every release is exactly **one step** above the release before it, however big the change is. Never skip or jump.
- **Stable:** the last number goes up by one: `1.1.1`, `1.1.2`, ... `1.1.9`, and after 9 comes `1.2.0` (after `1.9.9` comes `2.0.0`).
- **Beta (pre-release):** also one step at a time, written as one more digit behind the last stable: after `1.2.0` come
  `1.2.01`, `1.2.02`, ...; after `1.2.1` come `1.2.11`, `1.2.12`, ...
- The stable after some betas is one step above the last **stable**: `1.2.0`, `1.2.01`, `1.2.02`, then `1.2.1` (not `1.3.0`).
- Before you choose a number, look up the newest release and the newest stable, and count from them.
