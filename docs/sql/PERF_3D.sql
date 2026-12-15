-- 3D dev page performance summaries (Dec 14, 2026, Rami's OK on the decision card).
-- Applied by Claude through the Supabase connector on Dec 15 (UTC). One row per 3D shift, no names.
-- Sent by dev/play-3d/perflog.js. Insert only for the game; read it in the Supabase dashboard.
-- Leave Rami's devices out of reports with the IDs in docs/stats-exclude.md (same ms-player-id).
create table if not exists public.perf_3d (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  player_id text check (char_length(player_id) <= 40),
  version text check (char_length(version) <= 24),
  mode text check (char_length(mode) <= 16),          -- play, fps (FPS line on), dev
  quality text check (char_length(quality) <= 8),
  zoom text check (char_length(zoom) <= 8),
  outcome text check (char_length(outcome) <= 16),    -- died, retired, quit, restarted, closed
  age_reached real check (age_reached between 0 and 120),
  duration_sec integer check (duration_sec between 0 and 20000),
  avg_fps integer check (avg_fps between 0 and 1000),
  low_fps integer check (low_fps between 0 and 1000),
  first_half_fps integer check (first_half_fps between 0 and 1000),
  second_half_fps integer check (second_half_fps between 0 and 1000),
  slow_frames integer check (slow_frames between 0 and 10000000),   -- frames over 25 ms
  worst_ms integer check (worst_ms between 0 and 10000000),
  js_ms real check (js_ms between 0 and 10000),
  max_calls integer check (max_calls between 0 and 100000),
  max_tris_k integer check (max_tris_k between 0 and 1000000),
  max_bills integer check (max_bills between 0 and 100000),
  level integer check (level between 0 and 10000),
  form text check (char_length(form) <= 16),
  os text check (char_length(os) <= 16),
  browser text check (char_length(browser) <= 16),
  screen_size text check (char_length(screen_size) <= 16),
  dpr real check (dpr between 0 and 10),
  gpu text check (char_length(gpu) <= 120),
  samples jsonb check (octet_length(samples::text) <= 40000)  -- [age, fps, slow, js ms, Bills, calls, k tris, high] every 5 s
);
alter table public.perf_3d enable row level security;
create policy "anyone can add a 3d perf summary" on public.perf_3d for insert to anon with check (true);
revoke all on public.perf_3d from anon, authenticated;
grant insert on public.perf_3d to anon;
