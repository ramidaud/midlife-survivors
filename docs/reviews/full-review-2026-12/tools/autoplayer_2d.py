"""Part A2 Auto-player for the 2D Midlife Survivors game (index.html?nostats=1).

Runs at real speed (2D has no ?speed= switch), pressing only WASD movement keys
and clicking level-up cards, logging every 5 seconds to CSV for direct 2D vs 3D
comparison.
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
sys.path.insert(0, str(TOOLS_DIR))

from harness import BASE_URL, launch_browser, new_page, with_nostats

SENSE_2D_JS = r"""() => {
  const ageText = document.querySelector('#hud-age')?.textContent || '40';
  const ageMatch = ageText.match(/[\d.]+/);
  const age = ageMatch ? parseFloat(ageMatch[0]) : 40.0;

  const hpText = document.querySelector('#hud-hp-text')?.textContent || '12/12';
  const hpParts = hpText.split('/').map(s => parseInt(s.replace(/[^\d]/g, ''), 10));
  const hp = Number.isFinite(hpParts[0]) ? hpParts[0] : 12;
  const maxHp = Number.isFinite(hpParts[1]) ? hpParts[1] : 12;

  const lvText = document.querySelector('#hud-lv')?.textContent || '1';
  const lvMatch = lvText.match(/\d+/);
  const level = lvMatch ? parseInt(lvMatch[0], 10) : 1;

  const xpText = document.querySelector('#hud-xp-text')?.textContent || '0';
  const xpMatch = xpText.match(/\d+/);
  const xp = xpMatch ? parseInt(xpMatch[0], 10) : 0;

  const dept = (document.querySelector('#hud-dept')?.textContent || 'office').trim();
  const levelUpOpen = !!(document.querySelector('#levelup-modal') && getComputedStyle(document.querySelector('#levelup-modal')).display !== 'none' && document.querySelector('#levelup-modal').offsetParent !== null);
  const gameOverOpen = !!(document.querySelector('#gameover-modal') && getComputedStyle(document.querySelector('#gameover-modal')).display !== 'none' && document.querySelector('#gameover-modal').offsetParent !== null);

  // Read-only Phaser scene enemy count if accessible
  let enemiesAlive = 0, near5m = 0, kills = 0;
  let vx = 0, vz = 0;
  try {
    const sc = window.game && window.game.scene && window.game.scene.scenes && window.game.scene.scenes[0];
    if (sc && sc.children && sc.children.list) {
      // Try global arrays if exposed
    }
    if (typeof window.billsPaid === 'number') kills = window.billsPaid;
  } catch (e) {}

  return {
    age, hp, maxHp, level, xp, dept, levelUpOpen, gameOverOpen,
    enemiesAlive, near5m, kills, fps: window.__AP2D_FPS || 60,
  };
}"""


def run_2d(name: str, strategy: str, max_real_sec: float = 240.0):
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = LOGS_DIR / f"{name}.csv"
    events_path = LOGS_DIR / f"{name}_events.json"

    rng = random.Random(101 if strategy == "first" else 202)
    url = with_nostats(f"{BASE_URL}/index.html")
    rows = []
    events = {
        "name": name,
        "mode": "2d",
        "speed": 1,
        "strategy": strategy,
        "level_ups": [],
        "damage_hits": [],
        "death": None,
        "summary": {},
    }

    with sync_playwright() as p:
        browser = launch_browser(p)
        ctx, page, errs = new_page(browser, 1280, 800, is_mobile=False)
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_selector("#title-clockin-btn", timeout=20000)
        page.wait_for_timeout(500)
        # Dismiss first-run comfort/accessibility modal if present
        comfort = page.locator("#comfort-modal button")
        if comfort.count() > 0 and comfort.first.is_visible():
            comfort.last.click()
            page.wait_for_timeout(400)
        page.locator("#title-clockin-btn").click()
        page.wait_for_timeout(800)
        # Dismiss shift briefing if shown
        page.keyboard.press("Space")
        page.wait_for_timeout(400)
        page.mouse.click(640, 400)
        page.wait_for_timeout(400)

        page.evaluate("""() => {
            let frames = 0, last = performance.now();
            window.__AP2D_FPS = 60;
            function tick(now) {
                frames++;
                if (now - last >= 1000) {
                    window.__AP2D_FPS = Math.round(frames * 1000 / (now - last));
                    frames = 0; last = now;
                }
                requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
        }""")

        held = set()
        t_start = time.monotonic()
        last_log = -5.0
        prev_hp = None
        phase_t = t_start
        # Simple human-like circular kiting pattern (W/D/S/A loop)
        headings = [{"d"}, {"d", "s"}, {"s"}, {"a", "s"}, {"a"}, {"a", "w"}, {"w"}, {"d", "w"}]
        h_idx = 0

        def sync_keys(desired: set):
            nonlocal held
            for k in list(held - desired):
                page.keyboard.up(k)
            for k in list(desired - held):
                page.keyboard.down(k)
            held = set(desired)

        while True:
            now = time.monotonic()
            elapsed = now - t_start
            if elapsed > max_real_sec:
                events["death"] = {"reason": "time_cap", "real_sec": round(elapsed, 1)}
                break

            obs = page.evaluate(SENSE_2D_JS)
            if prev_hp is not None and obs["hp"] < prev_hp:
                events["damage_hits"].append({
                    "game_sec": round(elapsed, 1),
                    "age": obs["age"],
                    "hp_before": prev_hp,
                    "hp_after": obs["hp"],
                    "delta": prev_hp - obs["hp"],
                    "district": obs["dept"],
                })
            prev_hp = obs["hp"]

            if obs["gameOverOpen"]:
                sync_keys(set())
                events["death"] = {
                    "reason": "died",
                    "age": obs["age"],
                    "level": obs["level"],
                    "real_sec": round(elapsed, 1),
                    "district": obs["dept"],
                }
                break

            if obs["levelUpOpen"]:
                sync_keys(set())
                cards = page.locator("#levelup-modal button.upgrade-card, #levelup-modal .upgrade-card, #levelup-modal button")
                cnt = cards.count()
                if cnt > 0:
                    idx = 0 if strategy == "first" else rng.randrange(min(3, cnt))
                    cards.nth(idx).click()
                    events["level_ups"].append({
                        "game_sec": round(elapsed, 1),
                        "age": obs["age"],
                        "level": obs["level"],
                        "picked_idx": idx,
                    })
                    page.wait_for_timeout(250)
                continue

            if now - phase_t > 1.8:
                h_idx = (h_idx + 1) % len(headings)
                phase_t = now
            sync_keys(headings[h_idx])

            if elapsed - last_log >= 5.0:
                last_log = elapsed
                rows.append({
                    "game_sec": round(elapsed, 1),
                    "age": obs["age"],
                    "hp": obs["hp"],
                    "max_hp": obs["maxHp"],
                    "enemies_alive": obs["enemiesAlive"],
                    "enemies_near_5m": obs["near5m"],
                    "kills": obs["kills"],
                    "xp": obs["xp"],
                    "level": obs["level"],
                    "weapons": "",
                    "district": obs["dept"],
                    "fps": obs["fps"],
                })
            page.wait_for_timeout(150)

        sync_keys(set())
        browser.close()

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
    print(f"[{name}] Done! End: {events['death']} | Summary: {events['summary']}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True)
    ap.add_argument("--strategy", choices=["first", "random"], default="first")
    ap.add_argument("--max-real-sec", type=float, default=240.0)
    args = ap.parse_args()
    run_2d(args.name, args.strategy, args.max_real_sec)


if __name__ == "__main__":
    main()
