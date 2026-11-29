#!/usr/bin/env python3
"""Ember Reach's skins (0.7.7): the owner's art sheets (art/*.webp) cut out and fitted onto the templates.

  node tools/emberreach-skins/templates.js        (first: out/, the templates and out/uvkeys.json)
  python3 tools/emberreach-skins/skins.py         (then: www/skins/*.js and www/skinuv.js)

Each sheet's pieces are found (its background left out), and spec.json says, for each model, which pieces (by number,
or a box [x, y, w, h] for the civic sheet's busier background) may stand for its template's pieces; each template piece
takes the best of them by shape, proportion, size and lightness, turned and mirrored as fits, stretched to the
piece's box, the sheet's background around it filled from its edges. The surface buildings come from the civic
sheet's kit ("kit") in every skin. Each skin is a 2048 x 2048 atlas: the ship 512 px, every other model 256 px.
GPL-2.0-or-later."""
import numpy as np, json, os, sys, base64, io, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT', os.path.join(HERE, 'out'))
WWW = os.path.join(HERE, '..', '..', 'apps', 'rudolf-emberreach', 'www')
SKINS = ['civic', 'trade', 'own', 'military']; DARK = {'civic': True}; R = 48
spec = json.load(open(os.path.join(HERE, 'spec.json')))
ims = {k: Image.open(os.path.join(HERE, 'art', k + '.webp')).convert('RGB') for k in SKINS}
arr = {k: np.asarray(ims[k]).astype(int) for k in SKINS}
def fg_of(k, a):
    if DARK.get(k): ref = arr[k][5:20, 5:20].reshape(-1, 3).mean(0); return np.abs(a - ref).sum(2) > 45
    return (a.min(2) < 232) | (np.ptp(a, axis=2) > 25)
blobs, labs = {}, {}
for k in SKINS:
    a = arr[k]
    if DARK.get(k): f = fg_of(k, a)
    else: f = fg_of(k, a)
    f = nd.binary_opening(f, iterations=1); f = nd.binary_fill_holes(f)
    lab, n = nd.label(f); L = []
    for i, s in enumerate(nd.find_objects(lab)):
        if (lab[s] == i + 1).sum() < 120: continue
        L.append({'lab': i + 1, 'x': s[1].start, 'y': s[0].start, 'w': s[1].stop - s[1].start, 'h': s[0].stop - s[0].start})
    blobs[k], labs[k] = L, lab
def cand(k, c):
    if isinstance(c, int): b = blobs[k][c]; x, y, w, h = b['x'], b['y'], b['w'], b['h']; m = labs[k][y:y+h, x:x+w] == b['lab']
    else: x, y, w, h = c; m = fg_of(k, arr[k][y:y+h, x:x+w])
    col = arr[k][y:y+h, x:x+w][m].mean(0) if m.any() else np.array([128, 128, 128])
    mm = np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize((R, R))) > 127
    crop = np.ascontiguousarray(arr[k][y:y+h, x:x+w].astype(np.uint8))
    img = cv2.inpaint(crop, (~m).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA) if m.any() else crop
    return {'box': (x, y, w, h), 'm': mm, 'col': col, 'img': img, 'area': float(m.sum())}
def cmask(ch):
    pts = np.array([p for t in ch['tris'] for p in t]); x0, y0 = pts.min(0); x1, y1 = pts.max(0)
    w = max(x1 - x0, 1e-6); h = max(y1 - y0, 1e-6); im = Image.new('L', (R, R)); d = ImageDraw.Draw(im)
    for t in ch['tris']: d.polygon([((p[0] - x0) / w * (R - 1), (1 - (p[1] - y0) / h) * (R - 1)) for p in t], fill=255)
    return np.asarray(im) > 127, (x0, y0, x1, y1)
lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
def orient(m, r, f): m = np.rot90(m, r); return m[:, ::-1] if f else m
def carea(ch): return sum(abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]))/2 for t in ch['tris'])
def tile(k, cands, a, S):
    fixed = {}; mirrors = []
    if isinstance(cands, dict): fixed = {int(i): c for i, c in cands.get('charts', {}).items()}; mirrors = cands.get('mirror', []); cands = cands['cands']
    C = json.load(open(f'{OUT}/{a}.charts.json')); cs = [cand(k, c) for c in cands]
    tex = Image.new('RGB', (S, S), (120, 122, 128)); amax = max(carea(ch) for ch in C); cmax = max(c['area'] for c in cs)
    for ch_i, ch in enumerate(C):
        m, bb = cmask(ch); asp = (bb[2] - bb[0]) / max(bb[3] - bb[1], 1e-6); cl = lum(ch['col']) * 255; fa = carea(ch) / amax; best = None
        for ci, c in enumerate(cs):
            if ch_i in fixed and ci != fixed[ch_i]: continue
            ba = c['box'][2] / c['box'][3]
            for r in ((0,) if ch_i in fixed else range(4)):
                for f in (0,):   # never mirrored: the art's lettering and emblems would read backwards
                    a2 = asp if r % 2 == 0 else 1 / asp; om = orient(m, r, f); iou = (om & c['m']).sum() / max((om | c['m']).sum(), 1)
                    s = iou - 0.6 * abs(np.log(a2 / ba)) - 0.3 * abs(cl - lum(c['col'])) / 255 - (0.25 * abs(np.log(max(fa, 1e-4) / max(c['area'] / cmax, 1e-4))) if len(C) > 1 and len(cs) > 1 else 0)
                    s -= (0, 0.12, 0.2, 0.12)[r]   # the sheets keep the templates' way up: turn a piece only when its shape says so
                    if best is None or s > best[0]: best = (s, ci, r, f)
        s, ci, r, f = best; a_ = cs[ci]['img']
        if f: a_ = a_[:, ::-1]
        a_ = np.rot90(a_, -r)
        pw = max(1, int(round((bb[2] - bb[0]) * S)) + 3); ph = max(1, int(round((bb[3] - bb[1]) * S)) + 3)
        tex.paste(Image.fromarray(np.ascontiguousarray(a_)).resize((pw, ph), Image.LANCZOS), (int(bb[0] * S) - 1, int((1 - bb[3]) * S) - 1))
    # a ship's two sides are one design: where the spec says, one triangle of a piece is painted as the mirror of its
    # neighbour across their shared edge (the lighter of the two, if 'auto'), so the hull reads the same from both sides
    for ci, a_src, b_src in mirrors:
        ch = C[ci]; T = dict(zip(ch['src'], ch['tris']))
        if a_src == 'auto':
            A_, B_ = b_src
            lumv = []
            for t in (T[A_], T[B_]):
                mm = Image.new('L', (S, S)); ImageDraw.Draw(mm).polygon([(p[0] * S, (1 - p[1]) * S) for p in t], fill=255)
                lumv.append(np.asarray(tex)[np.asarray(mm) > 0].mean())
            a_src, b_src = (A_, B_) if lumv[0] >= lumv[1] else (B_, A_)
        ta, tb = T[a_src], T[b_src]
        shared = [p for p in tb if any(abs(p[0] - q[0]) < 1e-4 and abs(p[1] - q[1]) < 1e-4 for q in ta)]
        if len(shared) < 2: continue
        P = np.array([shared[0][0] * S, (1 - shared[0][1]) * S]); Q = np.array([shared[1][0] * S, (1 - shared[1][1]) * S]); d = (Q - P) / np.linalg.norm(Q - P)
        mm = Image.new('L', (S, S)); ImageDraw.Draw(mm).polygon([(p[0] * S, (1 - p[1]) * S) for p in tb], fill=255)
        mm = np.asarray(Image.fromarray(np.asarray(mm)).filter(__import__('PIL.ImageFilter', fromlist=['x']).MaxFilter(5))) > 0
        ys, xs = np.nonzero(mm); X = np.stack([xs + 0.5, ys + 0.5], 1) - P; proj = (X @ d)[:, None] * d; Xr = P + 2 * proj - X
        src = np.asarray(tex).copy(); out = src.copy()
        xi = np.clip(Xr[:, 0].astype(int), 0, S - 1); yi = np.clip(Xr[:, 1].astype(int), 0, S - 1)
        out[ys, xs] = src[yi, xi]; tex = Image.fromarray(out)
    return tex
K = json.load(open(f'{OUT}/uvkeys.json')); A = 2048
MAT = ['ship', 'hull', 'truss', 'radiator', 'pod', 'ring', 'dock', 'pad', 'hab', 'silo', 'tank', 'plant', 'hangar', 'solar', 'dome', 'greenhouse']   # meshes.js MAT
REG = {'side': (0, 0, 1, 0.75), 'end': (0, 0.75, 0.25, 1), 'full': (0, 0, 1, 1)}
def material(k, regs, slot, atlas):
    X0, Y0 = (slot % 4) * 512, (slot // 4) * 512
    for reg, (x, y, w, h, rot) in regs.items():
        c = cand(k, [x, y, w, h]); img = Image.fromarray(c['img']).rotate(rot, expand=True)
        r = REG[reg]; pw, ph = int(round((r[2] - r[0]) * 506)) + 6, int(round((r[3] - r[1]) * 506)) + 6
        atlas.paste(img.resize((pw, ph), Image.LANCZOS), (X0 + int(r[0] * 506), Y0 + int(r[1] * 506)))
os.makedirs(os.path.join(WWW, 'skins'), exist_ok=True)
M = spec['materials']
for sk in SKINS:
    atlas = Image.new('RGB', (A, A), (120, 122, 128))
    atlas.paste(tile(sk, spec[sk]['ships/ship-hull'], 'ships/ship-hull', 512), (0, 0))
    for slot, name in enumerate(MAT):
        if name in M[sk]: material(sk, M[sk][name], slot, atlas)
        elif name in M['kit']: material('civic', M['kit'][name], slot, atlas)
    atlas.save(os.path.join(OUT, 'atlas-' + sk + '.png'))
    buf = io.BytesIO(); atlas.save(buf, 'WEBP', quality=84, method=6); b = base64.b64encode(buf.getvalue()).decode()
    open(os.path.join(WWW, 'skins', sk + '.js'), 'w').write("/* Ember Reach's %s skin (0.7.7): a 2048 x 2048 WebP atlas, as data (an image fetched by URL can't reach WebGL from the game's sandboxed frame). The owner's art (tools/emberreach-skins): the ship's pieces fitted to its template, and a 512 px square for each material (meshes.js MAT); GPL-2.0-or-later. */\n(window.EmberSkinData = window.EmberSkinData || {})[%r] = 'data:image/webp;base64,%s';\n" % (sk, sk, b))
flat = []
for t in K['ship']['uv']: flat += [-1] * 6 if t is None else [round(t[i] * 0.25 if i % 2 == 0 else 0.75 + t[i] * 0.25, 4) for i in range(6)]
open(os.path.join(WWW, 'skinuv.js'), 'w').write('''/* ===== Ember Reach: where the ship's triangles fall on a skin (0.7.7) =====
   Made by tools/emberreach-skins from the game's own ship model: six numbers a triangle (u, v of its three corners) on
   a skin's 2048 x 2048 atlas (skins/*.js; the ship's 512 px square at its top left), in the order meshes.js ship()
   makes them. Every hull is that one shape, scaled. (Everything else takes its skin by its shape: meshes.js paint.)
   Generated, not edited by hand. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const EmberSkinUV = {
\t"ship": [''' + ','.join('%g' % v for v in flat) + ''']
};
if (typeof module != 'undefined') module.exports = EmberSkinUV; else root.EmberSkinUV = EmberSkinUV;
})(typeof window != 'undefined' ? window : globalThis);
''')
print('skins:', ', '.join(SKINS))
