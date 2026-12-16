# Counting the 3D game and the trailer page (Dec 16)

Everything uses what the site already had: GoatCounter (visits, events, no cookies) at https://midlifesurvivors.goatcounter.com/ and the Supabase `perf_3d` table (one row per 3D shift).

## Where to look
- **Visits and clicks:** the GoatCounter dashboard. Pages `/dev/play-3d/` and `/dev/last-life/` are the visits. Where visitors came from shows under Referrers and Campaigns (`?ref=` values).
- **Events (the "Events" filter in GoatCounter):**
  - `3d/run-start`, `3d/run-resume`: a 3D shift began
  - `3d/run-end-died`, `3d/run-end-retired`, `3d/run-end-quit`: how it ended
  - `3d/share`, `3d/share-sent`: tapped SHARE on the results screen, and finished sharing (the phone's share sheet or copied link)
  - `trailer/play`, `trailer/watched-end`, `trailer/feedback-sent`, `trailer/share`, `trailer/share-sent`
  - `trailer/to-3d`, `trailer/to-2d`, `trailer/to-devlog`: link taps out of the trailer page
- **Shared links:** the SHARE buttons put `?ref=3d-share` or `?ref=trailer-share` on the link, so visits that arrive from a share show up as that referrer.
- **Real shifts, depth, device:** Supabase `perf_3d` (age reached, duration, device). Leave out the IDs in `docs/stats-exclude.md`.

## Rules
- Nothing is sent with `?nostats=1`, in `?diag=1` / `?meter=1`, in automated browsers, or on a browser that opened `midlifesurvivors.com/?me=1`.
- No names, no cookies. Same GoatCounter as the 2D game.
- Share counts only say someone tapped Share. A shared link is a guess until a visit comes in with the `?ref=` value.
