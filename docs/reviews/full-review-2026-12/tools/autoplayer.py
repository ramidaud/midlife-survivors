"""Part A2 Auto-player for Midlife Survivors 3D.

Plays strictly like a human: only presses WASD movement keys and clicks
level-up / gift-card buttons. Never modifies game state or calls test hooks
that alter gameplay.

Usage:
  python autoplayer.py --name 3d_run1_real_first --speed 1 --strategy first
  python autoplayer.py --name 3d_run2_4x_first --speed 4 --strategy first
  python autoplayer.py --name 3d_run3_4x_random --speed 4 --strategy random
"""
import argparse
import csv
import json
import math
import random
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

TOOLS_DIR = Path(__file__).resolve().parent
REVIEW_DIR = TOOLS_DIR.parent
LOGS_DIR = REVIEW_DIR / "logs"
SHOTS_DIR = REVIEW_DIR / "shots"
sys.path.insert(0, str(TOOLS_DIR))

from harness import BASE_URL, launch_browser, new_page, with_nostats, wait_3d_ready, punch_in_3d, save_jpg

SENSE_JS = r"""() => {
  const screen = document.querySelector('#screen')?.dataset.screen || '';
  const hero = PLAY.hero;
  const age = PLAY.age;
  const billsCount = PLAY.bills;
  const hx = hero.x, hz = hero.z;

  // Read enemy positions from crowd InstancedMeshes (read-only)
  const enemies = [];
  if (PLAY.crowd && PLAY.crowd.mesh) {
    PLAY.crowd.mesh.traverse(obj => {
      if (obj.isInstancedMesh && obj.count > 0 && obj.instanceMatrix) {
        const arr = obj.instanceMatrix.array;
        for (let i = 0; i < obj.count; i++) {
          const base = i * 16;
          const sx = Math.hypot(arr[base], arr[base + 1], arr[base + 2]);
          const ex = arr[base + 12];
          const ey = arr[base + 13];
          const ez = arr[base + 14];
          if (sx > 0.05 && ey > -2) {
            const dx = ex - hx, dz = ez - hz;
            const d2 = dx * dx + dz * dz;
            if (d2 < 225) { // within 15 m
              enemies.push([ex, ez, d2]);
            }
          }
        }
      }
    });
  }

  // Read gem/coin positions from OctahedronGeometry InstancedMesh (read-only)
  const gems = [];
  for (const child of PLAY.scene.children) {
    if (child.isInstancedMesh && child.geometry && child.geometry.type === 'OctahedronGeometry' && child.count > 0) {
      const arr = child.instanceMatrix.array;
      for (let i = 0; i < child.count; i++) {
        const base = i * 16;
        const gx = arr[base + 12];
        const gz = arr[base + 14];
        const dx = gx - hx, dz = gz - hz;
        const d2 = dx * dx + dz * dz;
        if (d2 < 100) gems.push([gx, gz, d2]);
      }
    }
  }

  // Nearby solid obstacles (walls, desks, props)
  const solids = [];
  const list = PLAY.room?.plan?.solids || [];
  for (const s of list) {
    const dx = s.x - hx, dz = s.z - hz;
    if (Math.abs(dx) < (s.w / 2 + 2.5) && Math.abs(dz) < (s.d / 2 + 2.5)) {
      solids.push([s.x, s.z, s.w, s.d]);
    }
  }

  // District name
  let district = 'corridors';
  const depts = window.START_AREA_LAYOUT?.departments || [];
  const px = window.OFFICE?.pixels || 80;
  for (const a of depts) {
    const ax0 = (a.x - a.width / 2) / px, ax1 = (a.x + a.width / 2) / px;
    const az0 = (a.y - a.height / 2) / px, az1 = (a.y + a.height / 2) / px;
    if (hx >= ax0 && hx <= ax1 && hz >= az0 && hz <= az1) {
      district = a.id;
      break;
    }
  }

  const weapons = Array.from(document.querySelectorAll('#hud .slots .slot')).map(s => s.getAttribute('aria-label') || '');
  const bounds = PLAY.room?.bounds || { x0: -45, x1: 45, z0: -30, z1: 30 };

  return {
    screen,
    age,
    hp: hero.hp,
    maxHp: hero.maxHp || 12,
    xp: hero.xp,
    need: hero.need,
    level: hero.level,
    killsWindow: (hero.kills || []).slice(),
    billsCount,
    hx,
    hz,
    enemies,
    gems,
    solids,
    bounds,
    district,
    weapons,
    scoreText: document.querySelector('#score')?.textContent || '0',
    clockText: document.querySelector('#clock')?.textContent || '00:00',
    fps: window.__AP_FPS || 0,
  };
}"""


def choose_movement(obs, stuck_angle=None):
    hx, hz = obs["hx"], obs["hz"]
    vx, vz = 0.0, 0.0

    # 1. Repel from enemies (stronger when closer) + tangential kiting
    nearest_d2 = 999.0
    near_5m = 0
    for ex, ez, d2 in obs["enemies"]:
        if d2 < 25.0:
            near_5m += 1
        if d2 < nearest_d2:
            nearest_d2 = d2
        if d2 < 49.0:
            dist = math.sqrt(max(d2, 0.04))
            weight = 1.0 / (dist * dist + 0.12)
            rx = (hx - ex) / dist
            rz = (hz - ez) / dist
            # Add slight tangential kite so we circle packs and sweep gems
            vx += (rx * 0.85 - rz * 0.45) * weight * 4.8
            vz += (rz * 0.85 + rx * 0.45) * weight * 4.8

    # 2. Drift toward nearest gem/pickup whenever not crowded
    if obs["gems"] and nearest_d2 > 4.2:
        obs["gems"].sort(key=lambda g: g[2])
        gx, gz, gd2 = obs["gems"][0]
        dist = math.sqrt(max(gd2, 0.04))
        pull = 2.4 if nearest_d2 > 9.0 else 1.0
        vx += ((gx - hx) / dist) * pull
        vz += ((gz - hz) / dist) * pull

    # 3. Avoid walls/bounds and solid obstacles
    b = obs["bounds"]
    margin = 3.0
    if hx - b["x0"] < margin:
        vx += (margin - (hx - b["x0"])) * 1.5
    if b["x1"] - hx < margin:
        vx -= (margin - (b["x1"] - hx)) * 1.5
    if hz - b["z0"] < margin:
        vz += (margin - (hz - b["z0"])) * 1.5
    if b["z1"] - hz < margin:
        vz -= (margin - (b["z1"] - hz)) * 1.5

    for sx, sz, sw, sd in obs["solids"]:
        dx = hx - sx
        dz = hz - sz
        ox = max(0.0, abs(dx) - sw / 2.0)
        oz = max(0.0, abs(dz) - sd / 2.0)
        d = math.hypot(ox, oz)
        if d < 0.72:
            push = (0.72 - d) * 2.4
            nd = math.hypot(dx, dz) or 0.1
            vx += (dx / nd) * push
            vz += (dz / nd) * push

    # 4. Gentle wander / anti-stuck override
    if stuck_angle is not None:
        vx = math.cos(stuck_angle) * 3.0
        vz = math.sin(stuck_angle) * 3.0
    elif math.hypot(vx, vz) < 0.25:
        # Gentle circle around bullpen/center so we keep moving
        ang = math.atan2(-hz, -hx) + 0.7
        vx += math.cos(ang) * 0.8
        vz += math.sin(ang) * 0.8

    # Convert world (vx, vz) -> isometric screen (sx, sy)
    # In play.js: dWorldX = sx - sy, dWorldZ = sx + sy
    # Inverse: sx = vx + vz, sy = vz - vx
    sx = vx + vz
    sy = vz - vx
    mag = math.hypot(sx, sy) or 1.0
    sx /= mag
    sy /= mag

    keys = set()
    if sx > 0.32:
        keys.add("d")
    elif sx < -0.32:
        keys.add("a")
    if sy > 0.32:
        keys.add("s")
    elif sy < -0.32:
        keys.add("w")
    return keys, near_5m


def run_3d(name: str, speed: int, strategy: str, max_real_sec: float, width=390, height=844, capture_levelup=False):
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = LOGS_DIR / f"{name}.csv"
    events_path = LOGS_DIR / f"{name}_events.json"

    rng = random.Random(42 if strategy == "first" else 1337)
    q = "phone" if width < 1024 else "high"
    url = with_nostats(f"{BASE_URL}/dev/play-3d/?q={q}&speed={speed}")

    rows = []
    events = {
        "name": name,
        "mode": "3d",
        "speed": speed,
        "strategy": strategy,
        "level_ups": [],
        "damage_hits": [],
        "death": None,
        "summary": {},
    }

    with sync_playwright() as p:
        browser = launch_browser(p)
        ctx, page, errs = new_page(browser, width, height)
        page.goto(url, wait_until="domcontentloaded")
        wait_3d_ready(page)
        punch_in_3d(page)

        # Install read-only FPS observer
        page.evaluate("""() => {
            let frames = 0, last = performance.now();
            window.__AP_FPS = 60;
            function tick(now) {
                frames++;
                if (now - last >= 1000) {
                    window.__AP_FPS = Math.round(frames * 1000 / (now - last));
                    frames = 0; last = now;
                }
                requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
        }""")

        held = set()
        seen_kill_ts = set()
        total_kills = 0
        prev_hp = None
        prev_level = 1
        last_log_game_sec = -5.0
        last_pos = None
        last_move_t = time.monotonic()
        stuck_until = 0.0
        stuck_angle = 0.0
        t_start = time.monotonic()
        captured_lv = False

        def sync_keys(desired: set):
            nonlocal held
            for k in list(held - desired):
                page.keyboard.up(k)
            for k in list(desired - held):
                page.keyboard.down(k)
            held = set(desired)

        while True:
            now_real = time.monotonic()
            if now_real - t_start > max_real_sec:
                events["death"] = {"reason": "timeout", "real_sec": round(now_real - t_start, 1)}
                break

            obs = page.evaluate(SENSE_JS)
            screen = obs["screen"]
            game_sec = (obs["age"] - 40.0) * 45.0

            # Track unique kills from rolling 6s window
            for kt in obs["killsWindow"]:
                k_round = round(kt, 3)
                if k_round not in seen_kill_ts:
                    seen_kill_ts.add(k_round)
                    total_kills += 1

            # Track damage hits
            if prev_hp is not None and obs["hp"] < prev_hp:
                events["damage_hits"].append({
                    "game_sec": round(game_sec, 1),
                    "age": round(obs["age"], 2),
                    "hp_before": prev_hp,
                    "hp_after": obs["hp"],
                    "delta": prev_hp - obs["hp"],
                    "district": obs["district"],
                    "enemies_alive": obs["billsCount"],
                })
            prev_hp = obs["hp"]

            if screen == "results":
                sync_keys(set())
                res = page.evaluate("""() => ({
                    kicker: document.querySelector('#results .kicker')?.textContent || '',
                    death: document.querySelector('#results .death')?.textContent || '',
                    joke: document.querySelector('#results .joke')?.textContent || '',
                    age: document.querySelector('#r-age')?.textContent || '',
                    paid: document.querySelector('#r-paid')?.textContent || '',
                    time: document.querySelector('#r-time')?.textContent || '',
                    level: document.querySelector('#r-level')?.textContent || '',
                    score: document.querySelector('#r-score')?.textContent || '',
                })""")
                events["death"] = {
                    **res,
                    "game_sec": round(game_sec, 1),
                    "real_sec": round(now_real - t_start, 1),
                    "district": obs["district"],
                }
                break

            if screen == "levelup":
                sync_keys(set())
                if capture_levelup and not captured_lv:
                    page.wait_for_timeout(250)
                    save_jpg(page, SHOTS_DIR / "levelup-phone-phone-cards.jpg")
                    captured_lv = True
                cards = page.locator("#cards button.card")
                cnt = cards.count()
                if cnt > 0:
                    idx = 0 if strategy == "first" else rng.randrange(cnt)
                    card_texts = [cards.nth(i).inner_text().replace("\n", " | ") for i in range(cnt)]
                    cards.nth(idx).click()
                    page.wait_for_timeout(80)
                    page.locator("#pick").click()
                    events["level_ups"].append({
                        "game_sec": round(game_sec, 1),
                        "age": round(obs["age"], 2),
                        "level": obs["level"],
                        "picked_idx": idx,
                        "picked": card_texts[idx] if idx < len(card_texts) else "",
                        "options": card_texts,
                        "district": obs["district"],
                    })
                    prev_level = obs["level"]
                    page.wait_for_timeout(150)
                continue

            if screen == "gift":
                sync_keys(set())
                foil = page.locator("#foil")
                if foil.is_visible() and foil.is_enabled():
                    foil.click()
                    page.wait_for_timeout(900)
                cash = page.locator("#cash")
                if cash.is_visible() and cash.is_enabled():
                    cash.click()
                    page.wait_for_timeout(200)
                continue

            if screen != "run":
                sync_keys(set())
                page.wait_for_timeout(200)
                continue

            # Stuck detection
            cur_pos = (obs["hx"], obs["hz"])
            if last_pos is None or math.hypot(cur_pos[0] - last_pos[0], cur_pos[1] - last_pos[1]) > 0.25:
                last_pos = cur_pos
                last_move_t = now_real
            elif now_real - last_move_t > 1.2 and now_real > stuck_until:
                stuck_angle = rng.uniform(0, 2 * math.pi)
                stuck_until = now_real + 0.8
                last_move_t = now_real

            desired_keys, near_5m = choose_movement(obs, stuck_angle if now_real < stuck_until else None)
            sync_keys(desired_keys)

            # Log every 5 game seconds
            if game_sec - last_log_game_sec >= 5.0:
                last_log_game_sec = game_sec
                rows.append({
                    "game_sec": round(game_sec, 1),
                    "age": round(obs["age"], 2),
                    "hp": obs["hp"],
                    "max_hp": obs["maxHp"],
                    "enemies_alive": obs["billsCount"],
                    "enemies_near_5m": near_5m,
                    "kills": total_kills,
                    "xp": obs["xp"],
                    "level": obs["level"],
                    "weapons": ";".join(obs["weapons"]),
                    "district": obs["district"],
                    "fps": obs["fps"],
                })

            page.wait_for_timeout(120)

        sync_keys(set())
        browser.close()

    # Write CSV
    fieldnames = [
        "game_sec", "age", "hp", "max_hp", "enemies_alive", "enemies_near_5m",
        "kills", "xp", "level", "weapons", "district", "fps",
    ]
    with csv_path.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(rows)

    events["summary"] = {
        "rows_logged": len(rows),
        "final_age": rows[-1]["age"] if rows else 40.0,
        "level_ups_count": len(events["level_ups"]),
        "damage_hits_count": len(events["damage_hits"]),
        "avg_fps": round(sum(r["fps"] for r in rows) / max(1, len(rows)), 1),
        "console_errors": len(errs),
    }
    events_path.write_text(json.dumps(events, indent=2))
    print(f"[{name}] Done! Death/End: {events['death']} | Summary: {events['summary']}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True)
    ap.add_argument("--speed", type=int, default=4)
    ap.add_argument("--strategy", choices=["first", "random"], default="first")
    ap.add_argument("--max-real-sec", type=float, default=1200.0)
    ap.add_argument("--width", type=int, default=390)
    ap.add_argument("--height", type=int, default=844)
    ap.add_argument("--capture-levelup", action="store_true")
    args = ap.parse_args()
    run_3d(args.name, args.speed, args.strategy, args.max_real_sec, args.width, args.height, args.capture_levelup)


if __name__ == "__main__":
    main()
