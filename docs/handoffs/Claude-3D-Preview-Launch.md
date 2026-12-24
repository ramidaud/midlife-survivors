# Claude 3D Preview Launch (Rami, Dec 23, 2026)

Brief from Rami, saved as sent (shortened only where it repeats itself).

## Goal
Add a secondary 3D preview button under PUNCH IN on the homepage and publish the playable preview at https://midlifesurvivors.com/3d/. It is the destination for the Artie Reel: a visitor from Instagram reaches the 3D title screen with no second marketing page. 2D stays the default game.

## Rules
- Branch off latest main in a clean worktree. Verify the main build plays before promoting it. Keep combat, balance, 2D progress and saved runs intact.
- Homepage: one genuine same-tab link to /3d/ inside the `.tp-punch` group in `src/ui.js`, below PUNCH IN and the resume banner, before the shift controls. PUNCH IN stays orange, first and unchanged. Button TRY THE 3D PREVIEW (Silkscreen, cream on dark teal, navy outline, short offset shadow), small orange NEW tag, helper line "Same midlife crisis. One extra dimension.", a small cutout that peeks once (pixel clock if no light Artie portrait), 2 px lift on hover, press into the shadow on tap, visible focus ring, 44 px target, reduced motion respected. On short screens drop the decoration and helper line first. Global Enter and Space handlers must not start 2D from the link. No 3D scripts or models load on the homepage.
- Public route: real `_site/3d/index.html` generated during staging in `.github/workflows/pages.yml` from the one playable source. No second full copy of the dev tree. Leave review, tools, diagnostics and QA out. Title "Midlife Survivors 3D Preview", canonical and og:url https://midlifesurvivors.com/3d/, an existing approved preview image, manifest start URL, scope and icons under /3d/. Dev metadata stays separate.
- Visible Back to classic link on the preview title. If WebGL or assets fail, a short explanation and Play classic. Preview saves stay isolated from classic saves.
- Test locally and on the public domain after deploy. Report transfer size and time to playable, and say which devices were real and which were emulated. Revert through the same workflow if production fails.
- Scope: homepage entry and public 3D preview only. No replacement of the original game, no unrelated merges, no video uploads or social posting.

## What was built (build 499, V. 2.55.81)
- Homepage link `#title-3d-link` (CSS `.tp3d*` in `index.html`). It is a `nav-item` at row 9.5, so arrows and a controller reach it. Its own keydown handler stops Enter and Space from reaching the global menu handler.
- `.github/scripts/stage-3d.py` writes `_site/3d/index.html` and `_site/3d/manifest.webmanifest` from `dev/play-3d/index.html`. The page keeps `<base href="/dev/play-3d/">`, so scripts, models and sounds are the files already published under /dev/play-3d/. Reason: the site is about 840 MB and Pages stops at 1 GB, so a 340 MB copy of the models would not fit. The address bar stays /3d/.
- Three in-game links that began with `?` now start with `location.pathname` (they would otherwise resolve against the base and jump to /dev/play-3d/).
- 3D title has a Back to classic chip. The loader shows a Play classic button when WebGL is missing, a file fails to load, or the load stalls for 10 seconds.
- Saves: 3D uses `midlife_survivors_3d_save_v1` and `midlife_survivors_3d_active_run_v1`. `career.js` has `SAVE_SHARED=false`, so the classic key `midlife_survivors_save_v1` is only read once to seed a new 3D save. Checked in a browser: the classic key is byte-identical after a 3D shift.

## Open
- Real iPhone Safari and the Instagram in-app browser were not tested from here. Random iPhone Safari exits to the Home Screen are still an open problem (see the thread "Stop iPhone Safari crashes in 3D").
