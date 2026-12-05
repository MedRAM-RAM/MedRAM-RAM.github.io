# Notes for Claude Code (Jellyarr site)

## Always publish
- Work directly on `main` (GitHub Pages deploys only from `main`, via `.github/workflows/deploy.yml`).
  If a change was made on another branch, merge it into `main` and push before finishing.
- After pushing, wait for the "Deploy site to GitHub Pages" run, check it succeeded and that
  https://jellyarr.medram.win shows the change, then tell the user.
- When a new app build is released (repo MedRAM-RAM/Jellyarr, `build-<run>-<version>`), update
  `FALLBACK_RELEASE` in `src/i18n.js` and the version in `index.html` to it.

## Working here
- Plain HTML/CSS/JS with Vite: `npm ci && npx vite build`. Arabic and English texts live in `src/i18n.js`.
- Footer credit must stay: "مبني على Fishbowl لـ Sujal Achari (GPLv3) · تطوير MedRAM". Do not mention the old
  app (com.fishbowl.app, 2.x) anywhere else.
- Service icons are the app's own logos in `public/icons/`.

## Skills
- `.claude/skills/scrolltide-ai-studio` (pinned in `tools/claude-skills/skills.lock.json`, see `docs/CLAUDE_SKILLS.md`):
  use it for scroll moments and to check pages with its checkpoint screenshots. Keep the site's stack, brand and footer
  credit; never put Scrolltide credits or download URLs in the site's files.
