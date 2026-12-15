"""Part B: Accessibility audit script for Midlife Survivors 3D.

Checks across Phone (390x844), older iPhone (414x896), iPad portrait (820x1180),
iPad landscape (1180x820), and Desktop (1440x900):
- Text contrast ratios (WCAG 2.2 AA: 4.5:1 normal, 3.0:1 large/bold) + russet/teal small text rule
- Text sizes (< 14 px for readable body text at Phone size, Silkscreen > 4 words)
- Touch target sizes (< 44 px on tappable controls)
- Keyboard navigation (Tab, visible focus, Escape back, focus traps)
- ARIA / screen-reader labels on HTML menu buttons
- prefers-reduced-motion behavior & window.DEFAULT_ACCESSIBILITY audit
- Deuteranopia, protanopia, tritanopia colorblind simulation screenshots
"""
import io
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

TOOLS_DIR = Path(__file__).resolve().parent
REVIEW_DIR = TOOLS_DIR.parent
SHOTS_DIR = REVIEW_DIR / "shots"
LOGS_DIR = REVIEW_DIR / "logs"
sys.path.insert(0, str(TOOLS_DIR))

from harness import BASE_URL, launch_browser, new_page, with_nostats, wait_3d_ready, wait_title_ui, punch_in_3d, save_jpg

VIEWPORTS = [
    ("phone390", 390, 844, True),
    ("iphone414", 414, 896, True),
    ("ipadPort", 820, 1180, True),
    ("ipadLand", 1180, 820, True),
    ("desktop1440", 1440, 900, False),
]

AUDIT_JS = r"""() => {
  function parseRGBA(str) {
    if (!str) return null;
    const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  }
  function blend(fg, bg) {
    const a = fg[3];
    return [
      fg[0]*a + bg[0]*(1-a),
      fg[1]*a + bg[1]*(1-a),
      fg[2]*a + bg[2]*(1-a),
      1
    ];
  }
  function getBgColor(el) {
    let cur = el;
    const stack = [];
    while (cur && cur.nodeType === 1) {
      const c = parseRGBA(getComputedStyle(cur).backgroundColor);
      if (c && c[3] > 0) stack.push(c);
      if (c && c[3] >= 0.99) break;
      cur = cur.parentElement;
    }
    let bg = [16, 20, 42, 1]; // --ms-bg fallback
    for (let i = stack.length - 1; i >= 0; i--) bg = blend(stack[i], bg);
    return bg;
  }
  function lum(rgb) {
    const [r, g, b] = rgb.slice(0, 3).map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126*r + 0.7152*g + 0.0722*b;
  }
  function contrast(c1, c2) {
    const l1 = lum(c1), l2 = lum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function hex(rgb) {
    return '#' + rgb.slice(0,3).map(v => Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function isVisible(el) {
    if (!el || el.hidden) return false;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  const textIssues = [];
  const touchIssues = [];
  const ariaIssues = [];
  const silkscreenIssues = [];

  const all = Array.from(document.querySelectorAll('*'));
  for (const el of all) {
    if (!isVisible(el)) continue;
    const st = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const tag = el.tagName.toLowerCase();

    // Direct text check
    const directText = Array.from(el.childNodes)
      .filter(n => n.nodeType === 3)
      .map(n => n.textContent.trim())
      .join(' ').trim();

    if (directText.length > 0) {
      const fontSize = parseFloat(st.fontSize);
      const fontWeight = parseInt(st.fontWeight, 10) || 400;
      const fontFam = st.fontFamily || '';
      const isSilkscreen = fontFam.toLowerCase().includes('silkscreen');
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const minRatio = isLarge ? 3.0 : 4.5;
      const fgRaw = parseRGBA(st.color);
      const bg = getBgColor(el);
      const fg = fgRaw ? blend(fgRaw, bg) : [255,255,255,1];
      const ratio = contrast(fg, bg);
      const fgHex = hex(fg);
      const bgHex = hex(bg);
      const words = directText.split(/\s+/).filter(Boolean).length;

      // Russet (#C45C4B) or Teal (#3E7775) small text check
      const isRussetOrTeal = (fgHex === '#C45C4B' || fgHex === '#3E7775') && !isLarge;

      if (ratio < minRatio || isRussetOrTeal || (!isSilkscreen && fontSize < 14) || (isSilkscreen && fontSize < 11)) {
        textIssues.push({
          selector: tag + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0,2).join('.') : ''),
          text: directText.slice(0, 60),
          fontSize: Number(fontSize.toFixed(1)),
          fontFamily: isSilkscreen ? 'Silkscreen' : 'Atkinson/other',
          fg: fgHex,
          bg: bgHex,
          ratio: Number(ratio.toFixed(2)),
          minRatio,
          russetOrTealSmall: isRussetOrTeal,
          under14Read: !isSilkscreen && fontSize < 14,
        });
      }
      if (isSilkscreen && words > 4) {
        silkscreenIssues.push({
          selector: tag + (el.id ? '#' + el.id : ''),
          text: directText.slice(0, 80),
          words,
          fontSize: Number(fontSize.toFixed(1)),
        });
      }
    }

    // Interactive touch target & ARIA check
    if (tag === 'button' || tag === 'a' || el.getAttribute('role') === 'button') {
      if (el.disabled || el.getAttribute('aria-hidden') === 'true') continue;
      if (rect.width < 44 || rect.height < 44) {
        touchIssues.push({
          selector: tag + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0,2).join('.') : ''),
          text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40),
          w: Number(rect.width.toFixed(1)),
          h: Number(rect.height.toFixed(1)),
        });
      }
      const label = (el.innerText || '').trim() || (el.getAttribute('aria-label') || '').trim() || (el.getAttribute('title') || '').trim();
      if (!label) {
        ariaIssues.push({
          selector: tag + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0,2).join('.') : ''),
          reason: 'No accessible name (no text, aria-label, or title)',
        });
      }
    }
  }
  return { textIssues, touchIssues, ariaIssues, silkscreenIssues };
}"""


def simulate_cvd(img: Image.Image, mode: str) -> Image.Image:
    """Apply Viénot 1999 sRGB color-vision deficiency matrix."""
    arr = np.asarray(img.convert("RGB"), dtype=np.float32) / 255.0
    # sRGB to linear
    lin = np.where(arr <= 0.04045, arr / 12.92, ((arr + 0.055) / 1.055) ** 2.4)
    matrices = {
        "deuteranopia": np.array([
            [0.367322, 0.860646, -0.227968],
            [0.280085, 0.672501,  0.047413],
            [-0.011820, 0.042940, 0.968881],
        ], dtype=np.float32),
        "protanopia": np.array([
            [0.152286, 1.052583, -0.204868],
            [0.114503, 0.786281,  0.099216],
            [-0.003882, -0.048116, 1.051998],
        ], dtype=np.float32),
        "tritanopia": np.array([
            [1.255528, -0.076749, -0.178779],
            [-0.078411, 0.930809,  0.147602],
            [0.004733,  0.691367,  0.303900],
        ], dtype=np.float32),
    }
    M = matrices[mode]
    sim = np.clip(lin @ M.T, 0.0, 1.0)
    srgb = np.where(sim <= 0.0031308, sim * 12.92, 1.055 * (sim ** (1.0 / 2.4)) - 0.055)
    out = (np.clip(srgb, 0.0, 1.0) * 255.0).astype(np.uint8)
    return Image.fromarray(out, mode="RGB")


def run():
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    report = {"viewports": {}, "keyboard": {}, "reduced_motion": {}, "default_accessibility": {}}

    with sync_playwright() as p:
        browser = launch_browser(p)

        # 1. Surface-by-surface audit across viewports
        for vp_name, w, h, is_mob in VIEWPORTS:
            q = "phone" if w < 1024 else "high"
            ctx, page, errs = new_page(browser, w, h, is_mobile=is_mob)
            page.goto(with_nostats(f"{BASE_URL}/dev/play-3d/?q={q}"), wait_until="domcontentloaded")
            wait_3d_ready(page)
            wait_title_ui(page)
            vp_res = {}

            # Title screen
            vp_res["title"] = page.evaluate(AUDIT_JS)

            # Shop
            page.locator("nav.tabs button[data-go='shop']").click()
            page.wait_for_timeout(300)
            vp_res["shop"] = page.evaluate(AUDIT_JS)
            if vp_name == "phone390":
                save_jpg(page, SHOTS_DIR / "shop-phone-phone-a11y.jpg")
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)

            # Settings
            page.locator("nav.tabs button[data-go='settings']").click()
            page.wait_for_timeout(300)
            vp_res["settings"] = page.evaluate(AUDIT_JS)
            if vp_name == "phone390":
                save_jpg(page, SHOTS_DIR / "settings-phone-phone-a11y.jpg")
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)

            # Punch In -> HUD -> Pause
            punch_in_3d(page)
            page.wait_for_timeout(600)
            vp_res["hud"] = page.evaluate(AUDIT_JS)

            page.locator("#hud button[data-go='pause']").click()
            page.wait_for_timeout(300)
            vp_res["pause"] = page.evaluate(AUDIT_JS)
            if vp_name == "phone390":
                save_jpg(page, SHOTS_DIR / "pause-phone-phone-a11y.jpg")

            # End shift -> Results (tap twice to confirm)
            page.locator("#endshift").click()
            page.wait_for_timeout(150)
            page.locator("#endshift").click()
            page.wait_for_timeout(500)
            vp_res["results"] = page.evaluate(AUDIT_JS)
            if vp_name == "phone390":
                save_jpg(page, SHOTS_DIR / "results-phone-phone-a11y.jpg")

            report["viewports"][vp_name] = vp_res
            ctx.close()

        # 2. Keyboard navigation & focus test on Desktop 1440x900
        ctx, page, errs = new_page(browser, 1440, 900, is_mobile=False)
        page.goto(with_nostats(f"{BASE_URL}/dev/play-3d/?q=high"), wait_until="domcontentloaded")
        wait_3d_ready(page)
        wait_title_ui(page)

        kb = {}
        # Check initial focus on title
        kb["title_initial_focus"] = page.evaluate("() => document.activeElement?.id || document.activeElement?.tagName")
        # Tab 15 times on title and check focus outline visibility
        tabbed = []
        for _ in range(12):
            page.keyboard.press("Tab")
            info = page.evaluate("""() => {
                const el = document.activeElement;
                if (!el) return null;
                const st = getComputedStyle(el);
                return {
                    tag: el.tagName, id: el.id, text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0,25),
                    outlineStyle: st.outlineStyle, outlineWidth: st.outlineWidth, boxShadow: st.boxShadow.slice(0,40)
                };
            }""")
            tabbed.append(info)
        kb["title_tab_sequence"] = tabbed

        # Open Shop via click, test Escape back
        page.locator("nav.tabs button[data-go='shop']").click()
        page.wait_for_timeout(250)
        kb["shop_state"] = page.evaluate("() => document.querySelector('#screen').dataset.screen")
        page.keyboard.press("Escape")
        page.wait_for_timeout(250)
        kb["after_shop_esc"] = page.evaluate("() => document.querySelector('#screen').dataset.screen")

        # Open Settings, test Escape back
        page.locator("nav.tabs button[data-go='settings']").click()
        page.wait_for_timeout(250)
        page.keyboard.press("Escape")
        page.wait_for_timeout(250)
        kb["after_settings_esc"] = page.evaluate("() => document.querySelector('#screen').dataset.screen")

        # Open Title Sheet (Scores), test Escape back
        page.locator("nav.tabs button[data-sheet='scores']").click()
        page.wait_for_timeout(250)
        kb["sheet_open"] = page.evaluate("() => !document.querySelector('#sheet').hidden")
        page.keyboard.press("Escape")
        page.wait_for_timeout(250)
        kb["after_sheet_esc_open"] = page.evaluate("() => !document.querySelector('#sheet').hidden")

        # Punch in, press Escape to pause, Escape to resume
        punch_in_3d(page)
        page.keyboard.press("Escape")
        page.wait_for_timeout(250)
        kb["pause_on_esc"] = page.evaluate("() => document.querySelector('#screen').dataset.screen")
        page.keyboard.press("Escape")
        page.wait_for_timeout(250)
        kb["resume_on_esc"] = page.evaluate("() => document.querySelector('#screen').dataset.screen")

        # Inspect window.DEFAULT_ACCESSIBILITY
        report["default_accessibility"] = page.evaluate("() => window.DEFAULT_ACCESSIBILITY || null")
        report["keyboard"] = kb
        ctx.close()

        # 3. prefers-reduced-motion check
        ctx, page, errs = new_page(browser, 390, 844, is_mobile=True, reduced_motion=True)
        page.goto(with_nostats(f"{BASE_URL}/dev/play-3d/?q=phone"), wait_until="domcontentloaded")
        wait_3d_ready(page)
        rm = page.evaluate("""() => ({
            mediaMatches: matchMedia('(prefers-reduced-motion: reduce)').matches,
            bodyHasCalm: document.body.classList.contains('calm'),
            motionSwitchOn: document.querySelector('#sw-motion')?.classList.contains('on'),
            msSlow: getComputedStyle(document.documentElement).getPropertyValue('--ms-slow').trim(),
        })""")
        report["reduced_motion"] = rm
        ctx.close()

        # 4. Colorblind simulation screenshots (busy phone gameplay)
        ctx, page, errs = new_page(browser, 390, 844, is_mobile=True)
        page.goto(with_nostats(f"{BASE_URL}/dev/play-3d/?spot=busy&age=55&weapons=all&q=phone"), wait_until="domcontentloaded")
        wait_3d_ready(page)
        punch_in_3d(page)
        page.wait_for_timeout(1600)
        raw = page.screenshot(type="png")
        base_img = Image.open(io.BytesIO(raw)).convert("RGB")
        for mode in ("deuteranopia", "protanopia", "tritanopia"):
            sim = simulate_cvd(base_img, mode)
            sim.save(SHOTS_DIR / f"busy-phone-phone-{mode}.jpg", format="JPEG", quality=80, optimize=True)
        ctx.close()

        browser.close()

    (LOGS_DIR / "b_a11y_audit.json").write_text(json.dumps(report, indent=2))
    print("Part B audit complete. Saved to logs/b_a11y_audit.json")


if __name__ == "__main__":
    run()
