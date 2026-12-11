"""Fit Codex's street-end caps to the roads-kit street plates (Dec 11, 2026).

The caps (v4/street/street-end-*-v4.png) were painted for the old v4 street. Since the roads kit (Nov 14)
the plates have a narrower grass strip, so where each curve starts the curbs stepped: 2-4 px on the outer
curb, about 12 px on the inner one. This bends the cap's rows near the joint so every band (sidewalk edge,
grass strip, curb, asphalt) lands on the plate's rows, then eases back to the untouched painting over FADE px.
Pixels are only moved by whole rows (nearest), never blended, so the palette and pixel edges stay as painted.

Run from the repo root:  python3 tools/street_end_fit.py
Writes *-v4-fit.png next to the originals. Point MAPLE_HOLLOW streetEnds back at the -v4 files to undo.
"""
from PIL import Image

DIR = "assets/stage/home/v4/street/"
FADE = 64  # columns over which the fit eases back to the original painting

# Band starts down the joint column: [plate row, cap row]. Read off the pixels at the joint (outline, grass,
# inner curb outline, curb top, asphalt, ..., bottom curb, grass, outer outline, sidewalk).
KNOTS = {
    "left": {"joint": 127, "toward": -1, "pairs": [
        (0, 0), (65, 63), (67, 65), (84, 96), (86, 97), (91, 102), (96, 105),
        (415, 402), (416, 403), (419, 405), (424, 413), (427, 416), (444, 446), (446, 447), (511, 511)]},
    "right": {"joint": 336, "toward": +1, "pairs": [
        (0, 0), (65, 64), (67, 66), (84, 94), (86, 95), (91, 101), (96, 104),
        (415, 408), (416, 409), (419, 411), (424, 415), (427, 417), (444, 448), (446, 449), (511, 511)]},
}


def row_map(pairs, y):
    """Plate row y -> cap row, piecewise linear between the knots."""
    for (t0, s0), (t1, s1) in zip(pairs, pairs[1:]):
        if t0 <= y <= t1:
            return s0 + (s1 - s0) * (y - t0) / max(1, t1 - t0)
    return y


def fit(side):
    K = KNOTS[side]
    src = Image.open(f"{DIR}street-end-{side}-v4.png").convert("RGBA")
    out = src.copy()
    W, H = src.size
    sp, op = src.load(), out.load()
    for x in range(W):
        d = (K["joint"] - x) * -K["toward"]  # columns from the joint, into the curve
        if d < 0 or d >= FADE:
            continue
        w = 1 - d / FADE
        for y in range(H):
            sy = round(y + w * (row_map(K["pairs"], y) - y))
            op[x, y] = sp[x, min(H - 1, max(0, sy))]
    out.save(f"{DIR}street-end-{side}-v4-fit.png")
    print("wrote", f"{DIR}street-end-{side}-v4-fit.png")


if __name__ == "__main__":
    for s in ("left", "right"):
        fit(s)
