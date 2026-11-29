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
    C = json.load(open(f'{OUT}/{a}.charts.json')); cs = [cand(k, c) for c in cands]
    tex = Image.new('RGB', (S, S), (120, 122, 128)); amax = max(carea(ch) for ch in C); cmax = max(c['area'] for c in cs)
    for ch in C:
        m, bb = cmask(ch); asp = (bb[2] - bb[0]) / max(bb[3] - bb[1], 1e-6); cl = lum(ch['col']) * 255; fa = carea(ch) / amax; best = None
        for ci, c in enumerate(cs):
            ba = c['box'][2] / c['box'][3]
            for r in range(4):
                for f in (0, 1):
                    a2 = asp if r % 2 == 0 else 1 / asp; om = orient(m, r, f); iou = (om & c['m']).sum() / max((om | c['m']).sum(), 1)
                    s = iou - 0.6 * abs(np.log(a2 / ba)) - 0.3 * abs(cl - lum(c['col'])) / 255 - (0.25 * abs(np.log(max(fa, 1e-4) / max(c['area'] / cmax, 1e-4))) if len(C) > 1 and len(cs) > 1 else 0)
                    if best is None or s > best[0]: best = (s, ci, r, f)
        s, ci, r, f = best; a_ = cs[ci]['img']
        if f: a_ = a_[:, ::-1]
        a_ = np.rot90(a_, -r)
        pw = max(1, int(round((bb[2] - bb[0]) * S)) + 3); ph = max(1, int(round((bb[3] - bb[1]) * S)) + 3)
        tex.paste(Image.fromarray(np.ascontiguousarray(a_)).resize((pw, ph), Image.LANCZOS), (int(bb[0] * S) - 1, int((1 - bb[3]) * S) - 1))
    return tex
K = json.load(open(f'{OUT}/uvkeys.json')); keys = list(K.keys()); A = 2048
slots = {'ship': (0, 0, 512)}; used = {(x, y) for x in (0, 256) for y in (0, 256)}
free = [(x, y) for y in range(0, A, 256) for x in range(0, A, 256)]
for k in keys:
    if k == 'ship': continue
    p = next(q for q in free if q not in used); used.add(p); slots[k] = (p[0], p[1], 256)
os.makedirs(os.path.join(WWW, 'skins'), exist_ok=True)
for sk in SKINS:
    atlas = Image.new('RGB', (A, A), (120, 122, 128))
    for k in keys:
        a = K[k]['sheet']; x, y, S = slots[k]
        if a in spec[sk]: atlas.paste(tile(sk, spec[sk][a], a, S), (x, y))
        elif a in spec['kit']: atlas.paste(tile('civic', spec['kit'][a], a, S), (x, y))
    buf = io.BytesIO(); atlas.save(buf, 'WEBP', quality=82, method=6); b = base64.b64encode(buf.getvalue()).decode()
    open(os.path.join(WWW, 'skins', sk + '.js'), 'w').write("/* Ember Reach's %s skin (0.7.7): a 2048 x 2048 WebP atlas, as data (an image fetched by URL can't reach WebGL from the game's sandboxed frame). The owner's art, fitted to the models' templates (tools/emberreach-skins); GPL-2.0-or-later. */\n(window.EmberSkinData = window.EmberSkinData || {})[%r] = 'data:image/webp;base64,%s';\n" % (sk, sk, b))
lines = []
for k in keys:
    x, y, S = slots[k]; u0 = x / A; v0 = 1 - (y + S) / A; s = S / A; flat = []
    for t in K[k]['uv']: flat += [-1] * 6 if t is None else [round(u0 + t[i] * s if i % 2 == 0 else v0 + t[i] * s, 4) for i in range(6)]
    lines.append('\t%s: [%s]' % (json.dumps(k), ','.join('%g' % v for v in flat)))
open(os.path.join(WWW, 'skinuv.js'), 'w').write('''/* ===== Ember Reach: where each textured model's triangles fall on a skin (0.7.7) =====
   Made by tools/emberreach-skins from the game's own models: for each key, six numbers a triangle (u, v of its three
   corners) on a skin's 2048 x 2048 atlas (skins/*.js), in the order the model's code makes its triangles; -1 where a
   triangle has none (a degenerate one). Keys: 'ship' (every hull: one shape, scaled), 'station:CLASS:PART' and
   'station:CLASS:dock', 'bld:TYPE' (surface buildings), 'pad:SIZE'. Generated, not edited by hand. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const EmberSkinUV = {
''' + ',\n'.join(lines) + '''
};
if (typeof module != 'undefined') module.exports = EmberSkinUV; else root.EmberSkinUV = EmberSkinUV;
})(typeof window != 'undefined' ? window : globalThis);
''')
print('skins:', ', '.join(SKINS), '·', len(keys), 'models')
