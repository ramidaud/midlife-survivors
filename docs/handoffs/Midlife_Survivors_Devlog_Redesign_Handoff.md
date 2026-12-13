# Midlife Survivors — Devlog Redesign Handoff

**For:** Claude or Codex implementing in `ramidaud/midlife-survivors`  
**Mockup reference:** `docs/devlog-plans/devlog-mockup/`  
**Screenshots:** `/workspace/midlife/devlog-mockup-shots/`  
**Do not push / open PRs from this handoff alone** — integrate into `devlog/` when Rami asks.  
**Keep all posts `draft: true`** until Rami approves (preview with `?drafts=1`).

---

## Context

The live SPA lives at `devlog/index.html` + `devlog/posts.js` + `devlog/posts/*.md` + `devlog/img/`. It is a single-page app (list vs `?post=`), Silkscreen + Atkinson Hyperlegible, dark navy UI. Rami wants it to feel like **Midlife Survivors** — HR memos, game palette, shareable per-post URLs, and a memorable use of **office key art** (`assets/art-direction/office-key-art-v1.png`, 1536×1024). Style guide: `assets/art-direction/STYLE_GUIDE.md`.

## Goals

1. Visual post cards (cover + teaser + orange version pill).
2. Typography: **Silkscreen only for short labels** (eyebrow, buttons, pills); **post titles in bold Atkinson Hyperlegible**; dates ≥13px.
3. Palette from the style guide (teal `#3E7775`, cream `#F2D7A1`, coffee orange `#EF9347`, navy `#171C35`, etc.).
4. Humor: frame posts as **HR memos** (`MEMO · RE: …`, sign-off “Filed by Rami. Survived to V. x.y”).
5. Images: crop to art, `image-rendering: pixelated` / crisp-edges where appropriate; support GIF / before-after later.
6. Per-post CTA: Play this build, What changed, Next up, prev/next, follow placeholders (RSS / email / Discord marked **TODO**).
7. Shareability: static `devlog/<slug>/index.html` with Open Graph / Twitter meta + RSS via a tiny build script.
8. Compact header on post pages.
9. **Key-art hero** on the main page (see below).
10. Accessibility (`prefers-reduced-motion`) + performance (compressed hero webp/jpg, not the 2MB PNG on the critical path).

**Use the mockup files as the visual/behavior reference.** Rami can attach the zip or folder. Port ideas into `devlog/`; do not invent a second design system.

---

## Suggested file changes (repo `devlog/`)

| Path | Action |
|---|---|
| `devlog/index.html` | Replace with mockup structure (header, hero, list/post shells) or merge carefully |
| `devlog/styles.css` | **New** — copy from mockup; wire from `index.html` |
| `devlog/app.js` | **New** — list/post routing, hotspots, memo chrome (from mockup) |
| `devlog/posts.js` | Extend schema (below); keep `draft: true` |
| `devlog/posts.json` | Optional sidecar for the build script (mockup has one) |
| `devlog/posts/*.md` | Unchanged content; image paths stay `img/...` relative to `devlog/` |
| `devlog/img/` | Add hero derivatives + covers; do not commit huge unused masters if avoidable |
| `devlog/scripts/build_devlog.py` | **New** — static pages + `feed.xml` |
| `devlog/<slug>/index.html` | Generated; gitignore or commit generated output — pick one and document |
| `devlog/feed.xml` | Generated |
| Game `index.html` / Extras link | Ensure Devlog still points at `/devlog/` |

Copy key art into `devlog/img/` as:

- `office-key-art-hero.webp` (~160KB) + `office-key-art-hero.jpg` fallback (~240KB)
- Optional: `office-key-art-hero-960.jpg` for small screens / OG
- Full PNG only if needed for art direction; **hero CSS must use webp/jpg**

---

## New `posts.js` schema

Existing fields kept: `slug`, `date`, `title`, `version`, `draft`.

**Add (all optional except where noted):**

```js
{
  slug: "03-office-with-some-history",       // required — matches posts/<slug>.md
  date: "2026-11-01",                        // required ISO date
  title: "…",                                // required
  version: "V. 1.24.1",
  draft: true,                               // keep true until Rami approves
  cover: "img/03-office-with-some-history.jpg",  // card + OG image; fallback to hero jpg
  teaser: "One-line plain summary for cards and OG description.",
  changes: [ "Bullet for the What changed box", "…" ],
  nextUp: "One sentence under Next up.",
  playUrl: "https://ramidaud.github.io/midlife-survivors/"  // Play this build
}
```

Graceful fallbacks (already in mockup `app.js`):

- Missing `cover` → `img/office-key-art-hero-960.jpg` (or hero jpg)
- Missing `teaser` → “Open memo for the full debrief.”
- Missing `changes` / `nextUp` → omit those boxes
- Missing `playUrl` → site root playtest URL

Also export **`window.DEVLOG_HOTSPOTS`** (can live in `posts.js` or `hotspots.js`):

```js
{
  id: "spam-likely",
  label: "Spam Likely",
  x: 71, y: 22,          // percent of key-art width/height (center of hit target)
  w: 10, h: 16,          // optional size hint
  joke: "Answered a call about your car's extended warranty.",  // from deaths.js voice
  tip: "Spam Likely rings before it charges. Step aside.",       // from tips.js
  post: "01-never-made-a-game"   // optional related memo slug
}
```

---

## Key-art hero spec

### Concept

**“Office war room memo.”** Full-bleed key art behind a cream **sticky HR memo** title card, teal/cream **pixel frame**, light **scanlines**, slow **Ken Burns pan** (disabled when `prefers-reduced-motion: reduce`). Orange **hotspot rings** over enemies (and You) open tooltips with enemy name + death-line joke + tip + link to a related memo. On viewports ≤720px, hide absolute hotspots and show a **chip strip** under the hero instead.

### Asset

- Source: `assets/art-direction/office-key-art-v1.png` (1536×1024)
- Serve: `img/office-key-art-hero.webp` with JPEG fallback via `image-set` / CSS `background-image` (see mockup `.hero-stage`)

### Hotspot coordinates (% of image — verified against the art)

| id | label | x% | y% | joke (tooltip) | tip | related post |
|---|---|---|---|---|---|---|
| `bill-left` | Bill | **29** | **40** | Paper-cut to death by a water bill. | Bills chase you. Pay them off fast or they split into Late Fees. | `01-never-made-a-game` |
| `spam-likely` | Spam Likely | **71** | **22** | Answered a call about your car's extended warranty. | Spam Likely rings before it charges. Step aside. | `01-never-made-a-game` |
| `late-night-donut` | Late-Night Donut | **86** | **45** | Ate four glazed donuts at 11:30 PM and entered a food coma. | Donuts slow you down if they touch you. Tempting, but no. | `03-office-with-some-history` |
| `bill-right` | Bill (Final Notice) | **64** | **63** | Buried under 'FINAL NOTICE' envelopes. | Leave one unpaid and it becomes two athletic Late Fees. | `01-never-made-a-game` |
| `you` | You (Age 40) | **50** | **50** | Coffee in hand. Tie in the wind. No meetings declined yet. | One input: move. Everything else attacks automatically. | `02-three-different-strides` |

Re-check visually after any crop/letterboxing. Prefer **percentages**, not px. Tooltip placement: prefer anchoring with hero `%` (see mockup `placeTipForHotspot` / `mountPinnedTip`) so layout races don’t pin tips to (0,0).

### Motion / a11y

- `@media (prefers-reduced-motion: reduce)` → no `heroPan` animation, no hotspot pulse.
- Hotspots are `<button>` with `aria-label`; tooltip `role="dialog"` + `aria-live="polite"`; Escape + click-outside closes.
- Memo card can use `pointer-events: none` so left-side hotspots stay clickable underneath.

---

## Typography & chrome rules

- **Silkscreen:** eyebrows, nav buttons, version/draft pills, “What changed” heading, “Filed by Rami”, hotspot labels — keep short.
- **Atkinson Hyperlegible bold:** post titles (list + article), hero H1.
- **Atkinson regular:** body, teasers, dates (**≥13px** — mockup uses 13–14px for dates).
- List cards: thumbnail | date + orange version pill + draft pill | title | teaser.
- Article: cream `MEMO · RE:` strip → title → meta → Play button → changes box → next-up → markdown body → sign-off → prev/next → follow TODO row.
- Post pages: `site-header.is-compact` (hide subtitle).

---

## Static pages / OG / RSS build script

Mockup script: `devlog-mockup/scripts/build_devlog.py`.

**Behavior:**

1. Read `posts.json` if present, else parse `window.DEVLOG_POSTS` from `posts.js` (fragile — prefer maintaining `posts.json` or a tiny export).
2. Skip drafts unless `--include-drafts`.
3. For each post: write `<slug>/index.html` with:
   - `og:title`, `og:description` (teaser), `og:image` (absolute URL to cover), `og:url`, `twitter:card=summary_large_image`
   - Compact header, memo chrome, Play / changes / next-up, markdown body (Python `markdown` if installed; else minimal fallback)
   - Rewrite `src="img/` → `src="../img/`
4. Write `feed.xml` RSS 2.0.
5. CLI: `--root`, `--site-url https://ramidaud.github.io/midlife-survivors/devlog`, `--include-drafts`.

Wire into docs / CI later; for now document “run before publish” in `CLAUDE.md` or `devlog/README`.

SPA can remain the editor-friendly preview; static pages are the **share** targets. Optionally make list cards link to `/devlog/<slug>/` when static exists, with `?post=` as fallback.

---

## Follow links (placeholders)

Keep clearly marked TODO until Rami has real destinations:

- RSS → `feed.xml` once published (then remove TODO)
- Email list · TODO
- Discord · TODO

---

## Accessibility & performance checklist

- [ ] Hero uses webp/jpg ≤ ~250KB, not the 2MB PNG
- [ ] `prefers-reduced-motion` respected
- [ ] Focus styles on cards, buttons, hotspots
- [ ] Hotspots keyboard-activatable; Escape closes tip
- [ ] Mobile: chip strip instead of tiny absolute targets
- [ ] Dates readable (≥13px)
- [ ] Draft posts hidden unless `?drafts=1`
- [ ] No layout shift from web fonts if possible (`display=swap` already)

---

## Acceptance criteria

1. `devlog/?drafts=1` shows three draft cards with covers, teasers, orange version pills, draft badges.
2. Main page hero shows key art + memo title + working hotspots (desktop) / chips (mobile).
3. Tooltip shows enemy name + joke + tip + related memo link.
4. Opening a post shows compact header, memo strip, Play this build, What changed, Next up, pixelated images, sign-off, prev/next.
5. `python3 scripts/build_devlog.py --include-drafts` emits slug folders + `feed.xml` with OG tags.
6. `prefers-reduced-motion: reduce` stops pan/pulse.
7. Matches mockup look closely (compare to `devlog-mockup-shots/*.png`).
8. Posts remain `draft: true`; production list empty without `?drafts=1`.

---

## Implementation order

1. Copy CSS/JS/HTML structure from mockup into `devlog/`; add hero image derivatives.
2. Extend `posts.js` (+ optional `posts.json`); keep drafts.
3. Verify SPA list + post + hotspots locally.
4. Add `scripts/build_devlog.py`; generate static pages; spot-check OG with a debugger.
5. Mobile pass + reduced-motion.
6. Rami visual OK → only then undraft / push when he asks.

---

## Hero concept (one-liner for Rami)

A full-bleed office key-art war room with a cream sticky **HR memo** for the title, scanlines and a slow pan, and orange hotspot rings on Bill / Spam Likely / the Donut / You that pop death-line jokes like tooltips — mobile gets a chip list instead of fidgety targets.
