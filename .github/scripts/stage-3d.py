#!/usr/bin/env python3
"""Stage the public 3D preview at /3d/ (Dec 23, Rami's OK).

One maintained source: dev/play-3d/index.html. This turns it into _site/3d/index.html and a /3d/ manifest.
The page keeps `<base href="/dev/play-3d/">`, so its scripts, models, textures and sounds are the files already
published under /dev/play-3d/. That avoids a second 340 MB copy (the site is about 840 MB and Pages stops at 1 GB).
The address bar stays /3d/. Dev metadata (noindex, dev URL, dev share tags) stays in the dev page only.

Usage: python3 .github/scripts/stage-3d.py _site
"""
import json, re, sys
from pathlib import Path

site = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
src = Path("dev/play-3d/index.html").read_text(encoding="utf-8")
URL = "https://midlifesurvivors.com/3d/"
TITLE = "Midlife Survivors 3D Preview"
DESC = "Same midlife crisis, one extra dimension. Play the early 3D office: swarms of Bills, one coffee mug, and a 4:59 that never ends."
IMG = "https://midlifesurvivors.com/assets/share/dev.jpg"
ALT = "The 3D office bullpen mid-run: Artie in orange slacks surrounded by a swarm of Bills, spam phones and donuts between the desks."

def sub(pattern, repl, text, flags=0):
    new, n = re.subn(pattern, repl, text, count=1, flags=flags)
    if n != 1:
        sys.exit(f"stage-3d: expected to find {pattern!r} once in dev/play-3d/index.html")
    return new

html = src
html = sub(r'<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/dev/play-3d/">', html)
html = sub(r'<meta name="robots" content="noindex,nofollow">\n', '', html)
html = sub(r'<title>[^<]*</title>', f'<title>{TITLE}</title>\n<link rel="canonical" href="{URL}">', html)
html = sub(r'<link rel="manifest" href="[^"]*">', '<link rel="manifest" href="/3d/manifest.webmanifest">', html)
share = f'''<!-- PUBLIC-SHARE (stage-3d.py) -->
  <meta name="description" content="{DESC}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Midlife Survivors">
  <meta property="og:title" content="{TITLE}">
  <meta property="og:description" content="{DESC}">
  <meta property="og:url" content="{URL}">
  <meta property="og:image" content="{IMG}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="{ALT}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{TITLE}">
  <meta name="twitter:description" content="{DESC}">
  <meta name="twitter:image" content="{IMG}">
  <meta name="twitter:image:alt" content="{ALT}">
  <!-- /PUBLIC-SHARE -->'''
html = sub(r'<!-- DEV-SHARE start.*?<!-- DEV-SHARE end -->', lambda m: share, html, re.S)

out = site / "3d"
out.mkdir(parents=True, exist_ok=True)
(out / "index.html").write_text(html, encoding="utf-8")
(out / "manifest.webmanifest").write_text(json.dumps({
    "name": TITLE, "short_name": "Midlife 3D", "description": DESC,
    "id": "/3d/", "start_url": "/3d/", "scope": "/3d/", "display": "standalone", "orientation": "portrait",
    "background_color": "#10142A", "theme_color": "#10142A",
    "icons": [
        {"src": "/dev/play-3d/icon-180.png", "sizes": "180x180", "type": "image/png"},
        {"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
    ],
}, indent=2) + "\n", encoding="utf-8")
print(f"stage-3d: wrote {out}/index.html and manifest.webmanifest")
