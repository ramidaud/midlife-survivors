"""Part A1 visual audit capture script.

Captures Title, Punch In, all 8 districts + busy across Phone (390x844, q=phone)
and Desktop (1440x900, q=high), baseline metrics at ?weapons=all&age=55&spot=busy,
and 3 Default vs ?look=grown side-by-side comparison pairs.
"""
import io
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

TOOLS_DIR = Path(__file__).resolve().parent
REVIEW_DIR = TOOLS_DIR.parent
SHOTS_DIR = REVIEW_DIR / "shots"
LOGS_DIR = REVIEW_DIR / "logs"
sys.path.insert(0, str(TOOLS_DIR))

from harness import BASE_URL, launch_browser, new_page, with_nostats, wait_3d_ready, wait_title_ui, punch_in_3d, save_jpg

DISTRICTS = [
    "lobby",
    "bullpen",
    "parking",
    "breakroom",
    "server",
    "conference",
    "executive",
    "wellness",
    "busy",
]


def grab_metrics(page):
    return page.evaluate("""() => {
        const info = PLAY.renderer.info.render;
        return {
            quality: PLAY.quality(),
            calls: info.calls,
            triangles: info.triangles,
            bills: PLAY.bills,
            age: Number(PLAY.age.toFixed(2)),
            heroX: Number(PLAY.hero.x.toFixed(2)),
            heroZ: Number(PLAY.hero.z.toFixed(2)),
            screen: document.querySelector('#screen')?.dataset.screen || ''
        };
    }""")


def make_side_by_side(img_left: Image.Image, img_right: Image.Image, label_left: str, label_right: str, out_path: Path):
    w, h = img_left.size
    gap = 8
    header = 34
    canvas = Image.new("RGB", (w * 2 + gap, h + header), (16, 20, 42))
    canvas.paste(img_left, (0, header))
    canvas.paste(img_right, (w + gap, header))
    draw = ImageDraw.Draw(canvas)
    draw.text((12, 10), label_left, fill=(255, 240, 207))
    draw.text((w + gap + 12, 10), label_right, fill=(239, 147, 71))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format="JPEG", quality=80, optimize=True)


def run():
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    results = {"captures": [], "baseline_busy_weapons_all": {}, "errors": []}

    with sync_playwright() as p:
        browser = launch_browser(p)

        # 1. Title screen + Punch In (Phone 390x844 q=phone, Desktop 1440x900 q=high)
        for label, w, h, q in [("phone", 390, 844, "phone"), ("desktop", 1440, 900, "high")]:
            ctx, page, errs = new_page(browser, w, h)
            url = with_nostats(f"{BASE_URL}/dev/play-3d/?q={q}")
            page.goto(url, wait_until="domcontentloaded")
            wait_3d_ready(page)
            wait_title_ui(page)
            page.wait_for_timeout(600)
            m_title = grab_metrics(page)
            fname = f"title-{label}-{q}-screen.jpg"
            save_jpg(page, SHOTS_DIR / fname)
            results["captures"].append({"name": fname, "metrics": m_title, "errors": list(errs)})

            # Punch In
            punch_in_3d(page)
            page.wait_for_timeout(800)
            m_run = grab_metrics(page)
            fname2 = f"punchin-{label}-{q}-start.jpg"
            save_jpg(page, SHOTS_DIR / fname2)
            results["captures"].append({"name": fname2, "metrics": m_run, "errors": list(errs)})
            if errs:
                results["errors"].extend([f"title-{label}: {e}" for e in errs])
            ctx.close()

        # 2. All 8 districts + busy (Phone 390x844 q=phone AND Desktop 1440x900 q=high)
        for label, w, h, q in [("phone", 390, 844, "phone"), ("desktop", 1440, 900, "high")]:
            ctx, page, errs = new_page(browser, w, h)
            for spot in DISTRICTS:
                errs.clear()
                extra = "&gates=open"
                if spot == "busy":
                    extra += "&age=55"
                url = with_nostats(f"{BASE_URL}/dev/play-3d/?spot={spot}&q={q}{extra}")
                page.goto(url, wait_until="domcontentloaded")
                wait_3d_ready(page)
                punch_in_3d(page)
                # Let crowd/scene settle briefly
                page.wait_for_timeout(1200)
                m = grab_metrics(page)
                fname = f"{spot}-{label}-{q}-overview.jpg"
                save_jpg(page, SHOTS_DIR / fname)
                results["captures"].append({"name": fname, "spot": spot, "size": label, "tier": q, "metrics": m, "errors": list(errs)})
                if errs:
                    results["errors"].extend([f"{spot}-{label}: {e}" for e in errs])
            ctx.close()

        # 3. Baseline draw calls & triangles at ?weapons=all&age=55&spot=busy (Phone & High)
        for label, w, h, q in [
            ("phone-390x844-qphone", 390, 844, "phone"),
            ("phone-390x844-qhigh", 390, 844, "high"),
            ("desktop-1440x900-qphone", 1440, 900, "phone"),
            ("desktop-1440x900-qhigh", 1440, 900, "high"),
        ]:
            ctx, page, errs = new_page(browser, w, h)
            url = with_nostats(f"{BASE_URL}/dev/play-3d/?weapons=all&age=55&spot=busy&q={q}&fps=1")
            page.goto(url, wait_until="domcontentloaded")
            wait_3d_ready(page)
            punch_in_3d(page)
            page.wait_for_timeout(2500)
            m = grab_metrics(page)
            meter_text = page.locator("#meter").text_content() or ""
            m["meter"] = meter_text
            results["baseline_busy_weapons_all"][label] = m
            if label in ("phone-390x844-qphone", "desktop-1440x900-qhigh"):
                tier = "phone" if q == "phone" else "high"
                sz = "phone" if w == 390 else "desktop"
                save_jpg(page, SHOTS_DIR / f"busy-{sz}-{tier}-weaponsall.jpg")
            ctx.close()

        # 4. Default vs ?look=grown (3 side-by-side pairs)
        pairs = [
            ("bullpen", "desktop", 1440, 900, "high", "&gates=open"),
            ("lobby", "desktop", 1440, 900, "high", "&gates=open"),
            ("busy", "phone", 390, 844, "phone", "&weapons=all&age=55"),
        ]
        for spot, sz, w, h, q, extra in pairs:
            imgs = []
            for look_param in ("", "&look=grown"):
                ctx, page, errs = new_page(browser, w, h)
                url = with_nostats(f"{BASE_URL}/dev/play-3d/?spot={spot}&q={q}{extra}{look_param}")
                page.goto(url, wait_until="domcontentloaded")
                wait_3d_ready(page)
                punch_in_3d(page)
                page.wait_for_timeout(1400)
                raw = page.screenshot(type="png")
                imgs.append(Image.open(io.BytesIO(raw)).convert("RGB"))
                ctx.close()
            out = SHOTS_DIR / f"{spot}-{sz}-{q}-default-vs-grown.jpg"
            make_side_by_side(imgs[0], imgs[1], f"DEFAULT ({spot}, {q})", f"?look=grown ({spot}, {q})", out)
            results["captures"].append({"name": out.name, "pair": True})

        browser.close()

    (LOGS_DIR / "a1_metrics.json").write_text(json.dumps(results, indent=2))
    print("A1 capture complete. Total captures:", len(results["captures"]), "Errors:", len(results["errors"]))
    print("Baseline busy+weapons=all:")
    for k, v in results["baseline_busy_weapons_all"].items():
        print(f"  {k}: {v['calls']} calls, {v['triangles']} tris, {v['bills']} bills | {v['meter']}")


if __name__ == "__main__":
    run()
