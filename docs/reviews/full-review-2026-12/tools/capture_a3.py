"""Part A3: Player feedback clarity recordings at Phone size (390x844).

Captures 3 short MP4 clips (under 5 MB each) of key gameplay feedback moments
at Phone size (390x844, ?q=phone), plus logs DOM state of HUD, alarms, tickers,
and hit flashes during each moment.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

TOOLS_DIR = Path(__file__).resolve().parent
REVIEW_DIR = TOOLS_DIR.parent
CLIPS_DIR = REVIEW_DIR / "clips"
LOGS_DIR = REVIEW_DIR / "logs"
sys.path.insert(0, str(TOOLS_DIR))

from harness import BASE_URL, launch_browser, new_page, with_nostats, wait_3d_ready, punch_in_3d


def record_clip(page, out_mp4: Path, duration_s: float = 4.5, fps: int = 8, action_fn=None):
    """Capture frames and encode to MP4 (H.264, < 5 MB) using ffmpeg."""
    CLIPS_DIR.mkdir(parents=True, exist_ok=True)
    frames_count = int(duration_s * fps)
    interval_ms = int(1000 / fps)
    events = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        for i in range(frames_count):
            if action_fn:
                action_fn(i, frames_count)
            page.screenshot(path=str(tmp_path / f"f_{i:04d}.png"))
            state = page.evaluate("""() => ({
                screen: document.querySelector('#screen')?.dataset.screen || '',
                hurt: document.querySelector('#screen')?.classList.contains('hurt') || false,
                lowhp: document.querySelector('#lowhp')?.className || '',
                alarmHidden: document.querySelector('#alarm')?.hidden ?? true,
                alarmText: document.querySelector('#alarm')?.innerText || '',
                areaHidden: document.querySelector('#area')?.hidden ?? true,
                areaText: document.querySelector('#area')?.innerText || '',
                rewardHidden: document.querySelector('#reward')?.hidden ?? true,
                rewardText: document.querySelector('#reward')?.innerText || '',
                hp: PLAY.hero.hp,
                age: Number(PLAY.age.toFixed(2)),
                bills: PLAY.bills,
                xp: PLAY.hero.xp,
                level: PLAY.hero.level,
            })""")
            events.append({"frame": i, **state})
            page.wait_for_timeout(interval_ms)

        cmd = [
            "ffmpeg", "-y",
            "-framerate", str(fps),
            "-i", str(tmp_path / "f_%04d.png"),
            "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26",
            "-movflags", "+faststart",
            str(out_mp4),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    size_mb = out_mp4.stat().st_size / (1024 * 1024)
    print(f"Recorded {out_mp4.name}: {size_mb:.2f} MB ({frames_count} frames)")
    return events


def run():
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    all_logs = {}

    with sync_playwright() as p:
        browser = launch_browser(p)

        # Clip 1: Weapon hits, enemy death, and gem pickup in a busy phone fight (Age 55, weapons=all)
        ctx, page, errs = new_page(browser, 390, 844, is_mobile=True)
        page.goto(with_nostats(f"{BASE_URL}/dev/play-3d/?spot=busy&age=55&weapons=all&q=phone"), wait_until="domcontentloaded")
        wait_3d_ready(page)
        punch_in_3d(page)
        page.wait_for_timeout(500)

        def move_circle(i, total):
            if i == 0:
                page.keyboard.down("d")
            elif i == total // 3:
                page.keyboard.up("d"); page.keyboard.down("w")
            elif i == (2 * total) // 3:
                page.keyboard.up("w"); page.keyboard.down("a")
            elif i == total - 1:
                page.keyboard.up("a")

        all_logs["clip1_busy_hits_deaths"] = record_clip(
            page, CLIPS_DIR / "phone-busy-hits-deaths-pickups.mp4", duration_s=4.5, fps=8, action_fn=move_circle
        )
        ctx.close()

        # Clip 2: Taking damage on Phone (stand in busy crowd to see hurt feedback clearly)
        ctx, page, errs = new_page(browser, 390, 844, is_mobile=True)
        page.goto(with_nostats(f"{BASE_URL}/dev/play-3d/?spot=busy&age=55&q=phone"), wait_until="domcontentloaded")
        wait_3d_ready(page)
        punch_in_3d(page)
        page.wait_for_timeout(400)
        all_logs["clip2_taking_damage"] = record_clip(
            page, CLIPS_DIR / "phone-busy-taking-damage.mp4", duration_s=4.5, fps=8
        )
        ctx.close()

        # Clip 3: Door opening + Swarm/Boss transition at Age 44.9 -> 45.1 on Phone
        ctx, page, errs = new_page(browser, 390, 844, is_mobile=True)
        page.goto(with_nostats(f"{BASE_URL}/dev/play-3d/?spot=bullpen&age=44.92&weapons=all&speed=2&q=phone"), wait_until="domcontentloaded")
        wait_3d_ready(page)
        punch_in_3d(page)
        page.wait_for_timeout(300)

        def walk_north(i, total):
            if i == 0:
                page.keyboard.down("w")
            elif i == total // 2:
                page.keyboard.up("w"); page.keyboard.down("d")
            elif i == total - 1:
                page.keyboard.up("d")

        all_logs["clip3_age45_door_event"] = record_clip(
            page, CLIPS_DIR / "phone-age45-door-and-event.mp4", duration_s=5.0, fps=8, action_fn=walk_north
        )
        ctx.close()

        browser.close()

    (LOGS_DIR / "a3_feedback_clips.json").write_text(json.dumps(all_logs, indent=2))
    print("Part A3 clips complete.")


if __name__ == "__main__":
    run()
