#!/usr/bin/env python3
"""Give every page inside dev/ the /dev share card (assets/share/dev.jpg).

Run after adding a dev page:   python3 devlog/scripts/dev_share_tags.py
Safe to run again: it replaces the block between the DEV-SHARE markers.
"""
import html, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = "https://midlifesurvivors.com/"
IMG = SITE + "assets/share/dev.jpg"
DESC = "Test pages for the 3D game, rooms and cast. Unfinished on purpose."
ALT = ("The 3D office bullpen mid-run: Artie in orange slacks surrounded by a swarm of "
       "Bills, spam phones and donuts between the desks.")
START, END = "<!-- DEV-SHARE start (devlog/scripts/dev_share_tags.py) -->", "<!-- DEV-SHARE end -->"


def block(title: str, url: str) -> str:
    t, d, a = (html.escape(x, quote=True) for x in (title, DESC, ALT))
    return "\n".join([
        f"  {START}",
        f'  <meta property="og:type" content="website">',
        f'  <meta property="og:site_name" content="Midlife Survivors">',
        f'  <meta property="og:title" content="{t}">',
        f'  <meta property="og:description" content="{d}">',
        f'  <meta property="og:url" content="{url}">',
        f'  <meta property="og:image" content="{IMG}">',
        f'  <meta property="og:image:width" content="1200">',
        f'  <meta property="og:image:height" content="630">',
        f'  <meta property="og:image:alt" content="{a}">',
        f'  <meta name="twitter:card" content="summary_large_image">',
        f'  <meta name="twitter:title" content="{t}">',
        f'  <meta name="twitter:description" content="{d}">',
        f'  <meta name="twitter:image" content="{IMG}">',
        f'  <meta name="twitter:image:alt" content="{a}">',
        f"  {END}",
    ])


def main():
    for f in sorted((ROOT / "dev").rglob("*.html")):
        rel = f.relative_to(ROOT).as_posix()
        s = f.read_text(encoding="utf-8")
        if f.name == "index.html" and rel == "dev/index.html":
            continue  # the hub page carries its own hand-written tags
        if "<!-- OWN-SHARE -->" in s:
            continue  # pages with their own share card (e.g. dev/last-life, Dec 16)
        m = re.search(r"<title>(.*?)</title>", s, re.S)
        if not m:
            print("SKIPPED (no <title>)", rel); continue
        title = html.unescape(m.group(1).strip())
        url = SITE + (rel[:-len("index.html")] if f.name == "index.html" else rel)
        new = block(title, url)
        if START in s:
            s = re.sub(re.escape("  " + START) + r".*?" + re.escape(END), new, s, flags=re.S)
        else:
            s = s.replace(m.group(0), m.group(0) + "\n" + new, 1)
        f.write_text(s, encoding="utf-8")
        print("tagged", rel)


if __name__ == "__main__":
    main()
