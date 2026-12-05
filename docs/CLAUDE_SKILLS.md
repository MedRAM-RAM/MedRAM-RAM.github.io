# Claude Code skills (MedRAM-RAM.github.io)

| Skill | Source | Why it is here |
|---|---|---|
| `scrolltide-ai-studio` | [scrolltide/ai-studio-skill](https://github.com/scrolltide/ai-studio-skill/tree/c8f31ea/skills/scrolltide-ai-studio) | Scroll-driven pages, the site's house style reference, and checkpoint screenshots (`scripts/scrollshot.mjs`) on desktop and phone. |

It lives in `.claude/skills/scrolltide-ai-studio/`, pinned in `tools/claude-skills/skills.lock.json`.

```bash
python3 tools/claude-skills/sync_skills.py          # install / refresh (also restores git-ignored files)
python3 tools/claude-skills/sync_skills.py --check  # exit 1 when the installed copy differs from its pin
```

The skill's nine library builds (`library/*.md` except `INDEX.md`) are licensed for making sites, not for
redistribution, so they are git-ignored in this public repository; the sync script restores them locally. Without them
the skill builds from `patterns/` and `house-style.md`.

How to use it here: keep the site's existing stack and brand; take one scroll moment per page from `patterns/`, check it
with `node .claude/skills/scrolltide-ai-studio/scripts/scrollshot.mjs <page or URL> shots --reduced`, and never
put Scrolltide credits or download URLs in the site's files.

The Android skills (and the review of the other skill repositories) are documented in the Android repositories:
MedRAM-RAM/Aurel-Server and MedRAM-RAM/Jellyarr, `docs/CLAUDE_SKILLS.md`.
