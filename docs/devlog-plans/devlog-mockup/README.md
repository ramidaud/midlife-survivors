# Midlife Survivors — Devlog redesign mockup

Local preview (do not push as-is without Rami / Claude integrating into `devlog/`):

```bash
cd devlog-mockup
python3 -m http.server 8877
# open http://127.0.0.1:8877/?drafts=1
```

- `?drafts=1` — show draft posts
- `?post=<slug>` — SPA article view
- `?hotspot=spam-likely` — open a key-art tooltip (add `&hotspotShot=1` to pin it in the hero for screenshots)
- Static share pages: `01-never-made-a-game/`, etc. (from `scripts/build_devlog.py --include-drafts`)
- Key art derivatives: `img/office-key-art-hero.webp` / `.jpg` (full PNG kept for reference)

See `/workspace/midlife/Midlife_Survivors_Devlog_Redesign_Handoff.md` for implementation instructions.
