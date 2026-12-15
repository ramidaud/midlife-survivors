"""Shared Playwright harness for Midlife Survivors Stage 1 full review.

Always appends ?nostats=1 and blocks supabase.co, goatcounter.com, and gc.zgo.at
so no test traffic ever reaches real stats or leaderboards.
"""
import io
import os
from pathlib import Path
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
from PIL import Image
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("MS_BASE_URL", "http://127.0.0.1:8765")
CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CDN_CACHE = Path("/Users/ramidaud/.gemini/antigravity/brain/91a6a5b8-33e6-415b-8173-37336ab076f7/scratch/cdn")

BLOCKED_HOSTS = ("supabase.co", "goatcounter.com", "gc.zgo.at")


def with_nostats(url: str) -> str:
    parsed = urlparse(url)
    qs = parse_qs(parsed.query, keep_blank_values=True)
    qs["nostats"] = ["1"]
    new_query = urlencode(qs, doseq=True)
    return urlunparse(parsed._replace(query=new_query))


def attach_routes(context):
    def handle_route(route):
        url = route.request.url
        if any(h in url for h in BLOCKED_HOSTS):
            return route.abort()
        if "three.min.js" in url and (CDN_CACHE / "three.min.js").exists():
            return route.fulfill(
                status=200,
                content_type="application/javascript",
                body=(CDN_CACHE / "three.min.js").read_bytes(),
            )
        if "phaser.min.js" in url and (CDN_CACHE / "phaser.min.js").exists():
            return route.fulfill(
                status=200,
                content_type="application/javascript",
                body=(CDN_CACHE / "phaser.min.js").read_bytes(),
            )
        if "fonts.googleapis.com" in url or "fonts.gstatic.com" in url:
            return route.abort()
        return route.continue_()

    context.route("**/*", handle_route)


def launch_browser(p):
    return p.chromium.launch(
        executable_path=CHROME_PATH,
        headless=True,
        args=[
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--disable-background-timer-throttling",
            "--disable-renderer-backgrounding",
            "--autoplay-policy=no-user-gesture-required",
        ],
    )


def new_page(browser, width=390, height=844, is_mobile=None, dpr=None, reduced_motion=False):
    if is_mobile is None:
        is_mobile = width <= 500
    if dpr is None:
        dpr = 2 if is_mobile else 1
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=dpr,
        is_mobile=is_mobile,
        has_touch=is_mobile,
        reduced_motion="reduce" if reduced_motion else "no-preference",
    )
    attach_routes(ctx)
    page = ctx.new_page()
    errors = []
    page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)
    page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
    return ctx, page, errors


def wait_3d_ready(page, timeout_ms=30000):
    page.wait_for_function(
        "() => window.PLAY && document.querySelector('#curtain') && document.querySelector('#curtain').hidden",
        timeout=timeout_ms,
    )
    page.wait_for_timeout(400)


def wait_title_ui(page, timeout_ms=20000):
    """Wait until title UI (PUNCH IN button) is actually visible after the opening crane."""
    page.wait_for_function(
        """() => {
            const sc = document.querySelector('#screen');
            if (!sc) return false;
            if (sc.dataset.screen === 'run') return true;
            const p = document.querySelector('#punch');
            if (!p) return false;
            const st = getComputedStyle(p);
            const r = p.getBoundingClientRect();
            return st.visibility !== 'hidden' && parseFloat(st.opacity) > 0.8 && r.width > 0 && r.height > 0;
        }""",
        timeout=timeout_ms,
    )
    page.wait_for_timeout(400)


def punch_in_3d(page):
    """Clicks PUNCH IN if on title screen and waits for HUD to be active."""
    state = page.evaluate("() => document.querySelector('#screen')?.dataset.screen || ''")
    if state == "title":
        wait_title_ui(page)
        btn = page.locator("#punch")
        if btn.is_visible():
            btn.click()
            page.wait_for_timeout(300)
            rep = page.locator("#replace-shift")
            if rep.is_visible():
                rep.click()
            page.wait_for_function(
                "() => document.querySelector('#screen')?.dataset.screen === 'run'",
                timeout=20000,
            )
            page.wait_for_timeout(500)


def save_jpg(page, path: Path, quality: int = 80):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = page.screenshot(type="png")
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    im.save(path, format="JPEG", quality=quality, optimize=True)
    return path
