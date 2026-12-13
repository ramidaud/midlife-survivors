#!/usr/bin/env python3
"""Look test (stage 2 of the art and design pass, Dec 12 2026).

Builds one rough blockout of Accounts Payable (src/data/office-layout.js) and renders it
from two cameras:
  B  steeper 3/4: floor stays the same grid as today, walls and props stand up from it
  C  true 2:1 isometric: the floor becomes a diamond grid turned 45 degrees

Every render is drawn at 4x, then reduced by exactly 4 onto the devlog palette.
Colors are picked by material (carpet, wall, wood desk...), never by nearest color.
One light from the top-left; shadows fall away from it, soft, then stepped by the palette.

Outputs (art/look-test/):
  room.json            shared geometry: footprints, walls, doors, frames (the page uses it for collision)
  b-atlas.png/.json    view B sprites (one atlas, Phaser JSON-hash format)
  c-atlas.png/.json    view C sprites
  measurements.json    visible floor gaps measured on the renders (question 9)

Run: python3 tools/look-test/blockout.py
"""
import json, math, subprocess, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'art', 'look-test')
S = 4  # render scale; reduced by exactly this whole number

# ---------------------------------------------------------------- palette by material
HEX = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
P = {k: HEX(v) for k, v in dict(
    void='10142a', navy='171c35', slate='303750', slate2='526078', teal='3e7775', sage='83a89a',
    wood='a88b70', sand='d3b78d', cream='f2d7a1', paper='fff0cf', russet='874c3b', red='c45c4b',
    coffee='ef9347', skin='e5a995').items()}
# dark, mid, light for each material (three tones each)
RAMP = {
    'carpet':  ('navy', 'slate', 'slate2'),
    'woodfloor': ('russet', 'wood', 'sand'),
    'wall':    ('slate', 'teal', 'sage'),
    'walltop': ('teal', 'sage', 'sage'),   # no cream: a cream top means "breakable" in the world rules
    'desk':    ('russet', 'wood', 'sand'),
    'panel':   ('navy', 'slate', 'slate2'),
    'screen':  ('navy', 'navy', 'teal'),
    'paper':   ('sand', 'cream', 'paper'),
    'chair':   ('navy', 'slate', 'teal'),
    'copier':  ('slate2', 'sand', 'paper'),
    'metal':   ('slate', 'slate2', 'sage'),
    'leaf':    ('navy', 'teal', 'sage'),
    'pot':     ('navy', 'russet', 'red'),
    'pants':   ('navy', 'slate', 'slate2'),
    'shirt':   ('sand', 'cream', 'paper'),
    'skin':    ('russet', 'skin', 'skin'),
    'mug':     ('russet', 'coffee', 'coffee'),
    'bill':    ('navy', 'russet', 'red'),
    'billface': ('sand', 'cream', 'paper'),
}
MATS = ['none'] + list(RAMP)
MID = {m: i for i, m in enumerate(MATS)}

def tone(light):
    """Light value to ramp step. Three steps, hard edges."""
    return np.where(light < 0.56, 0, np.where(light < 0.86, 1, 2))

# ---------------------------------------------------------------- cameras
class CamB:
    name = 'b'; SH = 0.25; K = 0.75
    def p(self, x, y, z): return (x - self.SH * z, y - self.K * z)
    # visible faces and their light: top, south (+y), east (+x)
    faces = (('E', 0.45), ('S', 0.72), ('T', 1.0))
    shadow = (0.45, 0.30)            # floor offset per unit of height, away from the top-left light
    def key(self, box): return box[3]  # sort by the front edge (foot line) of the floor footprint
class CamC:
    name = 'c'; K = 1.22
    def p(self, x, y, z): return (x - y, (x + y) / 2 - self.K * z)
    faces = (('S', 0.74), ('E', 0.45), ('T', 1.0))  # +y face is screen-left (lit), +x is screen-right
    shadow = (0.55, 0.0)
    def key(self, box): return box[1] + box[3]    # front corner x1 + y1

# a part: (x0, x1, y0, y1, z0, z1, top material, side material)
def box_faces(cam, part):
    x0, x1, y0, y1, z0, z1, mt, ms = part
    p = cam.p
    F = {
        'T': ([p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], mt),
        'S': ([p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1)], ms),
        'E': ([p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)], ms),
    }
    return [(F[k][0], F[k][1], L) for k, L in cam.faces]

# ---------------------------------------------------------------- layout from the game data
def load_layout():
    js = ("global.window={};require(%r);const L=window.OFFICE_LAYOUT;"
          "const d=L.departments.find(d=>d.id==='accounts');"
          "console.log(JSON.stringify({d,props:L.environmentProps.filter(p=>Math.abs(p.x-d.x)<d.width/2+48&&Math.abs(p.y-d.y)<d.height/2+48)}))"
          % os.path.join(ROOT, 'src/data/office-layout.js'))
    return json.loads(subprocess.check_output(['node', '-e', js]))

WALL_H = 80      # world px; the hero is 64 tall
CUT_H = 16       # cut-away south wall
T = 16           # wall thickness
SEG = 32         # walls are split into 32 px pieces so depth sorting works piece by piece

def build_room():
    L = load_layout(); d = L['d']
    x0, x1 = d['x'] - d['width'] / 2, d['x'] + d['width'] / 2
    y0, y1 = d['y'] - d['height'] / 2, d['y'] + d['height'] / 2
    # Doorways: the y=-448 lane enters on the east side today; the west doorway faces the x=-1152 lane.
    door = (-528, -368)
    objs, notes = [], []
    def wall_pieces(axis, fixed, a, b, side, h, tag):
        cuts = [a]
        v = a
        while v + SEG < b: v += SEG; cuts.append(v)
        cuts.append(b)
        for s, e in zip(cuts, cuts[1:]):
            if axis == 'x':
                fp = (s, e, fixed, fixed + T)
            else:
                if door[0] < e and s < door[1]:
                    # clip around the doorway
                    parts = []
                    if s < door[0]: parts.append((s, door[0]))
                    if e > door[1]: parts.append((door[1], e))
                    for ps, pe in parts:
                        objs.append(dict(id=f'{tag}_{int(ps)}', kind='wall', side=side, fp=(fixed, fixed + T, ps, pe),
                                         parts=[(fixed, fixed + T, ps, pe, 0, h, 'walltop', 'wall')]))
                    continue
                fp = (fixed, fixed + T, s, e)
            objs.append(dict(id=f'{tag}_{int(s)}', kind='wall', side=side, fp=fp,
                             parts=[(*fp, 0, h, 'walltop', 'wall')]))
    wall_pieces('x', y0 - T, x0 - T, x1 + T, 'n', WALL_H, 'wall_n')
    wall_pieces('x', y1, x0 - T, x1 + T, 's', WALL_H, 'wall_s_full')
    wall_pieces('x', y1, x0 - T, x1 + T, 's', CUT_H, 'wall_s_cut')
    wall_pieces('y', x0 - T, y0, y1, 'w', WALL_H, 'wall_w')
    wall_pieces('y', x1, y0, y1, 'e', WALL_H, 'wall_e_full')
    wall_pieces('y', x1, y0, y1, 'e', CUT_H, 'wall_e_cut')

    for fx, fy, variant in d['desks']:
        parts = [
            (fx - 40, fx + 40, fy - 70, fy - 64, 0, 56, 'panel', 'panel'),     # cubicle back panel
            (fx - 40, fx + 40, fy - 64, fy - 30, 0, 30, 'desk', 'desk'),       # worktop
            (fx - 15, fx + 15, fy - 60, fy - 56, 30, 50, 'screen', 'panel'),   # monitor
            (fx - 12, fx + 12, fy - 26, fy - 8, 0, 16, 'chair', 'chair'),      # chair seat
            (fx - 12, fx + 12, fy - 8, fy - 3, 0, 34, 'chair', 'chair'),       # chair back
        ]
        if variant.startswith(('paperwork', 'y2009')):
            parts.append((fx + 12, fx + 32, fy - 52, fy - 38, 30, 48, 'paper', 'paper'))
        objs.append(dict(id=f'desk_{fx}_{fy}', kind='desk', variant=variant, fp=(fx - 40, fx + 40, fy - 70, fy + 2), parts=parts))
    # The landmark copier (prop_copier -> printer footprint 48 wide, 26 back, 4 front). Clamped to the wall line.
    cx, cy = d['propAt']
    objs.append(dict(id='copier', kind='prop', fp=(cx - 24, cx + 24, max(y0, cy - 26), cy + 4), parts=[
        (cx - 24, cx + 24, max(y0, cy - 26), cy + 4, 0, 40, 'copier', 'copier'),
        (cx - 16, cx + 12, max(y0, cy - 26) + 2, cy - 4, 40, 46, 'paper', 'paper')]))
    if max(y0, cy - 26) != cy - 26: notes.append(f'copier footprint trimmed {y0 - (cy - 26)} px at the back so it stops at the north wall')
    for pr in L['props']:
        px, py = pr['x'], pr['y']
        if pr['id'] == 'cabinet':
            nx = max(px, x0 + 21)
            if nx != px: notes.append(f'cabinet moved from x={px} to x={nx}: the layout puts it {x0 - (px - 19)} px outside the room\'s west edge, where the wall now stands')
            px = nx
            fp = (px - 19, px + 19, max(y0, py - 40), py + 4)
            objs.append(dict(id='cabinet', kind='prop', fp=fp, parts=[(*fp, 0, 64, 'metal', 'metal'),
                (px - 15, px + 15, fp[3] - 2, fp[3] - 1, 8, 60, 'paper', 'paper')]))
        elif pr['id'] == 'plant':
            objs.append(dict(id='plant', kind='prop', fp=(px - 12, px + 12, py - 15, py + 3), parts=[
                (px - 12, px + 12, py - 15, py + 3, 0, 18, 'pot', 'pot'),
                (px - 18, px + 18, py - 20, py + 2, 18, 40, 'leaf', 'leaf'),
                (px - 11, px + 11, py - 14, py - 2, 40, 58, 'leaf', 'leaf')]))
    room = dict(interior=(x0, x1, y0, y1), wallT=T, wallH=WALL_H, cutH=CUT_H, door=door,
                corridors=[(x0 - T - 96, x0 - T, door[0], door[1]), (x1 + T, x1 + T + 96, door[0], door[1])],
                notes=notes)
    return room, objs

HERO = [(-12, 12, -6, 0, 0, 22, 'pants', 'pants'), (-20, 20, -8, 0, 22, 46, 'shirt', 'shirt'),
        (-11, 11, -7, -1, 46, 64, 'skin', 'skin'), (20, 28, -5, 3, 28, 38, 'mug', 'mug')]
HERO_FP = (-24, 24, -10, 4)   # 48 px wide body, the hero's collision box
BILL = [(-14, 14, -5, 0, 2, 36, 'bill', 'bill'), (-9, 9, -0.5, 0.5, 18, 30, 'billface', 'billface'),
        (-12, -4, -3, 0, 0, 3, 'bill', 'bill'), (4, 12, -3, 0, 0, 3, 'bill', 'bill')]
BILL_FP = (-14, 14, -6, 2)

# ---------------------------------------------------------------- rasterizing
def raster(polys, bbox):
    """polys: [(points in 1x screen px, material, light)] painted in order. Returns 1x RGBA (+mat, light)."""
    l, t, r, b = bbox
    W, H = int(r - l) * S, int(b - t) * S
    mat = Image.new('L', (W, H), 0); lit = Image.new('L', (W, H), 0)
    dm, dl = ImageDraw.Draw(mat), ImageDraw.Draw(lit)
    for pts, m, L in polys:
        q = [((x - l) * S, (y - t) * S) for x, y in pts]
        dm.polygon(q, fill=MID[m]); dl.polygon(q, fill=int(L * 255))
    m = np.array(mat).reshape(H // S, S, W // S, S).transpose(0, 2, 1, 3).reshape(H // S, W // S, S * S)
    lv = np.array(lit, dtype=np.float32).reshape(H // S, S, W // S, S).transpose(0, 2, 1, 3).reshape(H // S, W // S, S * S) / 255
    cover = (m > 0).sum(-1)
    alpha = cover >= (S * S) // 2
    # most common material in each 4x4 block, mean light of covered pixels
    mode = np.zeros(m.shape[:2], np.int32); best = np.zeros(m.shape[:2], np.int32)
    for k in range(1, len(MATS)):
        c = (m == k).sum(-1); upd = c > best; mode[upd] = k; best[upd] = c[upd]
    light = np.where(cover > 0, (lv * (m > 0)).sum(-1) / np.maximum(cover, 1), 0)
    return alpha, mode, light

def colorize(alpha, mode, light, outline=True):
    h, w = alpha.shape
    rgba = np.zeros((h, w, 4), np.uint8)
    steps = tone(light)
    for k, name in enumerate(MATS):
        if k == 0: continue
        sel = alpha & (mode == k)
        if not sel.any(): continue
        ramp = np.array([P[c] for c in RAMP[name]], np.uint8)
        rgba[sel, :3] = ramp[steps[sel]]
        rgba[sel, 3] = 255
    if outline:
        a = rgba[..., 3] > 0
        grow = a.copy()
        grow[1:] |= a[:-1]; grow[:-1] |= a[1:]; grow[:, 1:] |= a[:, :-1]; grow[:, :-1] |= a[:, 1:]
        edge = grow & ~a
        rgba[edge] = (*P['navy'], 255)
    return rgba

def sprite(cam, parts, pad=4, outline=True):
    polys, pts = [], []
    order = sorted(parts, key=lambda q: (cam.key((q[0], q[1], q[2], q[3])), q[4]))
    for part in order:
        for poly, m, L in box_faces(cam, part):
            polys.append((poly, m, L)); pts += poly
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    bbox = (math.floor(min(xs)) - pad, math.floor(min(ys)) - pad, math.ceil(max(xs)) + pad, math.ceil(max(ys)) + pad)
    a, m, l = raster(polys, bbox)
    return colorize(a, m, l, outline), bbox[:2]

def wall_run_sprites(cam, pieces, pad=4):
    """Render a whole wall run once (one continuous outline), then cut it into its 32 px pieces,
    so the depth sort works piece by piece without an outline stripe at every joint."""
    polys_all, pts = [], []
    order = sorted(pieces, key=lambda o: (cam.key(o['fp'])))
    for o in order:
        for poly, m, L in box_faces(cam, o['parts'][0]): polys_all.append((poly, m, L)); pts += poly
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    bbox = (math.floor(min(xs)) - pad, math.floor(min(ys)) - pad, math.ceil(max(xs)) + pad, math.ceil(max(ys)) + pad)
    a, m, l = raster(polys_all, bbox)
    run = colorize(a, m, l, True)
    masks = {}
    for o in order:
        ma, _, _ = raster(box_faces(cam, o['parts'][0]), bbox)
        masks[o['id']] = ma
    owned = np.zeros(run.shape[:2], bool)
    for ma in masks.values(): owned |= ma
    out = {}
    for o in order:
        ma = masks[o['id']]
        g = ma.copy(); g[1:] |= ma[:-1]; g[:-1] |= ma[1:]; g[:, 1:] |= ma[:, :-1]; g[:, :-1] |= ma[:, 1:]
        keep = ma | (g & ~owned)
        keep &= run[..., 3] > 0
        ys_, xs_ = np.nonzero(keep)
        if not len(ys_): continue
        t, b, l_, r = ys_.min(), ys_.max() + 1, xs_.min(), xs_.max() + 1
        piece = np.zeros((b - t, r - l_, 4), np.uint8)
        sub = keep[t:b, l_:r]; piece[sub] = run[t:b, l_:r][sub]
        out[o['id']] = (piece, (int(bbox[0] + l_), int(bbox[1] + t)))
    return out

def shadow_mask(cam, parts_list, bbox, blur=6):
    l, t, r, b = bbox
    W, H = int(r - l) * S, int(b - t) * S
    img = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(img)
    ox, oy = cam.shadow
    for parts in parts_list:
        for x0, x1, y0, y1, z0, z1, *_ in parts:
            base = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
            tops = [(x + ox * z1, y + oy * z1) for x, y in base]
            lows = [(x + ox * z0, y + oy * z0) for x, y in base]
            pts = [cam.p(x, y, 0) for x, y in lows + tops]
            hull = convex_hull(pts)
            dr.polygon([((x - l) * S, (y - t) * S) for x, y in hull], fill=255)
    img = img.filter(ImageFilter.GaussianBlur(blur))
    a = np.array(img, np.float32).reshape(H // S, S, W // S, S).mean((1, 3)) / 255
    return a

def convex_hull(pts):
    pts = sorted(set((round(x, 3), round(y, 3)) for x, y in pts))
    if len(pts) < 3: return pts
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

def active(o, cam, v):
    """Which wall pieces exist for a camera and wall setting. v is 'full' or 'cut'.
    The near walls are cut away: the south wall in B; the south and east walls in C."""
    if o['kind'] != 'wall': return True
    if o['side'] == 's': return ('wall_s_' + v) in o['id']
    if o['side'] == 'e': return ('wall_e_' + (v if cam.name == 'c' else 'full')) in o['id']
    return True

def floor_layer(cam, room, objs, variant):
    x0, x1, y0, y1 = room['interior']; T = room['wallT']; d0, d1 = room['door']
    rects = [((x0, x1, y0, y1), 'carpet'), ((x0 - T, x0, d0, d1), 'carpet'), ((x1, x1 + T, d0, d1), 'carpet')]
    rects += [(c, 'woodfloor') for c in room['corridors']]
    pts = []
    for (a, b, c, d), _ in rects: pts += [cam.p(a, c, 0), cam.p(b, c, 0), cam.p(b, d, 0), cam.p(a, d, 0)]
    for o in objs:
        a, b, c, d = o['fp']; pts += [cam.p(a, c, 0), cam.p(b, d, 0), cam.p(a, d, 0), cam.p(b, c, 0)]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    bbox = (math.floor(min(xs)) - 48, math.floor(min(ys)) - 48, math.ceil(max(xs)) + 48, math.ceil(max(ys)) + 48)
    polys = []
    for (a, b, c, d), m in rects:
        polys.append(([cam.p(a, c, 0), cam.p(b, c, 0), cam.p(b, d, 0), cam.p(a, d, 0)], m, 0.75))
    al, mo, li = raster(polys, bbox)
    sh = shadow_mask(cam, [o['parts'] for o in objs if active(o, cam, variant)], bbox)
    # stepped soft shadow: light, shadow, contact core
    step = np.where(sh < 0.28, 2, np.where(sh < 0.72, 1, 0))
    h, w = al.shape
    rgba = np.zeros((h, w, 4), np.uint8); rgba[..., :3] = P['void']; rgba[..., 3] = 255
    for k, name in enumerate(MATS):
        sel = al & (mo == k)
        if k == 0 or not sel.any(): continue
        ramp = np.array([P[c] for c in RAMP[name]], np.uint8)
        rgba[sel, :3] = ramp[step[sel]]
    # quiet floor grid every 32 px (one tile), mid tone only, so movement reads against it
    return rgba, bbox[:2], al

def actor_shadow(cam, parts):
    """Two hard-edged translucent tones, like the game's foot shadows."""
    pts = []
    for x0, x1, y0, y1, z0, z1, *_ in parts:
        for x in (x0, x1):
            for y in (y0, y1):
                for z in (0, z1):
                    pts.append(cam.p(x + cam.shadow[0] * z, y + cam.shadow[1] * z, 0))
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    bbox = (math.floor(min(xs)) - 8, math.floor(min(ys)) - 8, math.ceil(max(xs)) + 8, math.ceil(max(ys)) + 8)
    m = shadow_mask(cam, [parts], bbox, blur=4)
    h, w = m.shape
    rgba = np.zeros((h, w, 4), np.uint8); rgba[..., :3] = P['navy']
    rgba[..., 3] = np.where(m > 0.7, 150, np.where(m > 0.3, 80, 0))
    return rgba, bbox[:2]

# ---------------------------------------------------------------- atlas
def pack(sprites, path_png, path_json):
    """sprites: {name: rgba array}. Simple shelf packer. Writes Phaser JSON-hash atlas."""
    items = sorted(sprites.items(), key=lambda kv: -kv[1].shape[0])
    best = None
    for W in (1024, 1280, 1536, 2048):   # pick the width that wastes the least memory
        if max(a.shape[1] for _, a in items) + 2 > W: continue
        x = y = shelf = 0; fr = {}
        for name, a in items:
            h, w = a.shape[:2]
            if x + w + 2 > W: x = 0; y += shelf + 2; shelf = 0
            fr[name] = (x, y, w, h); x += w + 2; shelf = max(shelf, h)
        H = y + shelf
        if best is None or W * H < best[0] * best[1]: best = (W, H, fr)
    W, H, frames = best
    sheet = np.zeros((H, W, 4), np.uint8)
    for name, a in items:
        fx, fy, w, h = frames[name]; sheet[fy:fy + h, fx:fx + w] = a
    Image.fromarray(sheet).save(path_png)
    json.dump({'frames': {n: {'frame': {'x': f[0], 'y': f[1], 'w': f[2], 'h': f[3]}, 'rotated': False, 'trimmed': False,
                              'spriteSourceSize': {'x': 0, 'y': 0, 'w': f[2], 'h': f[3]}, 'sourceSize': {'w': f[2], 'h': f[3]}}
                          for n, f in frames.items()},
               'meta': {'image': os.path.basename(path_png), 'size': {'w': W, 'h': H}, 'scale': 1}}, open(path_json, 'w'))
    return W, H

# ---------------------------------------------------------------- measuring (question 9)
def measure(cam, room, objs, variant, floor_alpha, floor_origin):
    """Visible walkable floor after props and walls are drawn over it.
    Walkable = inside the room or doorways, not inside any footprint (padded by the hero's half width).
    Hidden = covered by a sprite that sorts in front of that floor spot."""
    fx, fy = floor_origin; h, w = floor_alpha.shape
    X, Y = np.meshgrid(np.arange(w) + fx + 0.5, np.arange(h) + fy + 0.5)
    # back-project screen pixel to world floor (z = 0)
    if cam.name == 'b': WX, WY = X, Y
    else: WX = Y + X / 2; WY = Y - X / 2
    x0, x1, y0, y1 = room['interior']; d0, d1 = room['door']; T = room['wallT']
    inside = ((WX >= x0) & (WX < x1) & (WY >= y0) & (WY < y1)) | ((WY >= d0) & (WY < d1) & (WX >= x0 - T) & (WX < x1 + T))
    blocked = np.zeros_like(inside)
    for o in objs:
        a, b, c, d = o['fp']
        blocked |= (WX >= a) & (WX < b) & (WY >= c) & (WY < d)
    walk = inside & ~blocked
    hidden = np.zeros_like(walk)
    for o in objs:
        if not active(o, cam, variant): continue
        rgba, (l, t) = o['_sprite']
        k = cam.key(o['fp'])
        a = rgba[..., 3] > 0
        sl = slice(max(0, t - fy), min(h, t - fy + a.shape[0])); sc = slice(max(0, l - fx), min(w, l - fx + a.shape[1]))
        sub = a[sl.start - (t - fy):sl.stop - (t - fy), sc.start - (l - fx):sc.stop - (l - fx)]
        floor_key = (WY if cam.name == 'b' else WX + WY)[sl, sc]
        hidden[sl, sc] |= sub & (floor_key < k)
    vis = walk & ~hidden
    return walk, vis, (WX, WY)

def run_lengths(mask_col):
    runs, n = [], 0
    for v in mask_col:
        if v: n += 1
        elif n: runs.append(n); n = 0
    if n: runs.append(n)
    return runs

def main():
    os.makedirs(OUT, exist_ok=True)
    room, objs = build_room()
    out_room = dict(room=room, objects=[dict(id=o['id'], kind=o['kind'], side=o.get('side'), fp=o['fp'], parts=o['parts']) for o in objs],
                    hero=dict(fp=HERO_FP, width=48, height=64, parts=HERO), bill=dict(fp=BILL_FP, parts=BILL), cams={}, palette={k: '#%02x%02x%02x' % v for k, v in P.items()},
                    ramps=RAMP)
    meas = {}
    for cam in (CamB(), CamC()):
        sprites, meta = {}, {}
        variants = ['full', 'cut']
        for v in variants:
            fl, org, fal = floor_layer(cam, room, objs, v)
            sprites[f'floor_{v}'] = fl; meta[f'floor_{v}'] = dict(left=org[0], top=org[1])
        runs = {}
        for o in objs:
            if o['kind'] == 'wall': runs.setdefault(o['id'].rsplit('_', 1)[0], []).append(o)
        cut = {}
        for name, pieces in runs.items():
            # a run is one side between doorways; split the west and east runs at the doorway
            groups = {}
            for o in pieces: groups.setdefault('a' if o['fp'][2] < room['door'][0] or o['side'] in 'ns' else 'b', []).append(o)
            for g in groups.values(): cut.update(wall_run_sprites(cam, g))
        for o in objs:
            if cam.name == 'b' and 'wall_e_cut' in o['id']: continue
            rgba, org = cut[o['id']] if o['id'] in cut else sprite(cam, o['parts'])
            o['_sprite'] = (rgba, org)
            sprites[o['id']] = rgba
            meta[o['id']] = dict(left=org[0], top=org[1], sort=cam.key(o['fp']), kind=o['kind'], side=o.get('side'),
                                 wall=('cut' if '_cut_' in o['id'] else 'full' if '_full_' in o['id'] else 'any'))
        for name, parts, fp in (('hero', HERO, HERO_FP), ('bill', BILL, BILL_FP)):
            rgba, org = sprite(cam, parts)
            sprites[name] = rgba; meta[name] = dict(ox=org[0], oy=org[1])
            srgba, sorg = actor_shadow(cam, parts)
            sprites[name + '_shadow'] = srgba; meta[name + '_shadow'] = dict(ox=sorg[0], oy=sorg[1])
        W, H = pack(sprites, os.path.join(OUT, f'{cam.name}-atlas.png'), os.path.join(OUT, f'{cam.name}-atlas.json'))
        out_room['cams'][cam.name] = dict(sprites=meta, atlas=[W, H], proj=dict(b=dict(sh=CamB.SH, k=CamB.K), c=dict(k=CamC.K))[cam.name])
        # measurement on the full-height walls, and the cut-away variant for B
        for v in variants:
            fl, org, fal = floor_layer(cam, room, objs, v)
            walk, vis, (WX, WY) = measure(cam, room, objs, v, fal, org)
            res = gaps(cam, room, objs, walk, vis, WX, WY)
            meas[f'{cam.name}_{v}'] = res
            Image.fromarray(np.dstack([vis * 255, walk * 160, (walk & ~vis) * 255, np.full(vis.shape, 255)]).astype(np.uint8)).save(
                os.path.join(ROOT, 'tools', 'look-test', f'visible-floor-{cam.name}-{v}.png'))
    out_room['measurements'] = meas
    json.dump(out_room, open(os.path.join(OUT, 'room.json'), 'w'), indent=1, default=float)
    json.dump(meas, open(os.path.join(OUT, 'measurements.json'), 'w'), indent=1)
    print(json.dumps(meas, indent=1)); print(room['notes'])

def gaps(cam, room, objs, walk, vis, WX, WY):
    """Named routes, measured on the render. World gap = what collision allows (unchanged by the camera).
    Visible gap = how much of that floor you can actually see once walls and props are drawn."""
    x0, x1, y0, y1 = room['interior']
    desks = sorted([o for o in objs if o['kind'] == 'desk'], key=lambda o: (o['fp'][2], o['fp'][0]))
    row1 = [o for o in desks if o['fp'][3] < -500]; row2 = [o for o in desks if o['fp'][3] > -500]
    routes = {
        'aisle between desk rows': (max(o['fp'][3] for o in row1), min(o['fp'][2] for o in row2)),
        'south lane (desks to south wall)': (max(o['fp'][3] for o in row2), y1),
        'north lane (wall to desks)': (y0, min(o['fp'][2] for o in row1)),
    }
    res = {}
    for name, (a, b) in routes.items():
        # sample the route along its length (x = 0..640 inside the room, skipping desk columns does not matter: lanes are full width)
        world_gap = b - a
        vis_min = 1e9; hid_max = 0; fracs = []
        # stay 48 px clear of the side walls: those corners are judged separately
        for wx in range(int(x0) + 48, int(x1) - 48, 4):
            # pixels on the screen whose floor point lies on this route column
            col = (np.abs(WX - wx) < 2) & (WY >= a) & (WY < b)
            n_all = col.sum()
            if not n_all: continue
            n_vis = (col & vis).sum()
            # convert pixel counts back to world px along the route's width
            frac = n_vis / n_all; fracs.append(frac)
            vis_min = min(vis_min, frac * world_gap); hid_max = max(hid_max, (1 - frac) * world_gap)
        res[name] = dict(world_gap=world_gap, visible_gap_min=round(vis_min, 1), hidden_max=round(hid_max, 1),
                         visible_gap_typical=round(float(np.median(fracs)) * world_gap, 1),
                         passes_96_visible=bool(vis_min >= 96), passes_96_world=bool(world_gap >= 96))
    # gaps between desks in a row (not a main route, reported because they are under 96 today)
    res['between desks in a row'] = dict(world_gap=row1[1]['fp'][0] - row1[0]['fp'][1], note='today: blocked by chairs anyway')
    return res

if __name__ == '__main__':
    main()
