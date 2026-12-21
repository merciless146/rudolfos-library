"""Rifthelm's paints (0.9.59; docs/plan-rifthelm-paint.md, Part 1): a 512 px sheet for each paint in paints.json.
  node tools/rifthelm-skins/templates.js && python3 tools/rifthelm-skins/skins.py   (first: out/atlas-*.png)
  node tools/rifthelm-skins/paintspec.js                                         (then: paints.json, out/emblem-*)
  python3 tools/rifthelm-skins/paints.py                                         (then: www/paints/*.js, www/paintlist.js)

A sheet's areas (AREAS: x, y, w, h in its 512 px; the plates and the trim with 8 px of themselves all round, so a
far-off, blurred copy sees the same plating past their edges):
  light    the plating over a hull and its sides     (tiles both ways; its length along the ship)
  dark     the plating under it                      (tiles both ways)
  trim     a strip for its stern's band and edges    (tiles both ways)
  engine   its engines' art                          (the owner's, from the paint's base skin, in the paint's glow)
  insignia its mark (with its own transparency)      (a great power's emblem, flags.js's; a minor faction's or a
                                                      pirate's mark, drawn here from its kind; none on a yard's paint)
Each plate starts from the owner's own plating (the base skin's plate, skins.py plates) and keeps its detail, its
panels, grime and wear, under the paint's colours; on it a pattern of the paint's own, drawn to repeat without a seam.
A sheet painted by hand (art/paints/<id>.png, 512 x 512, with transparency) is taken in its place: out/paint-<id>.svg
is its template (the made sheet, with its areas marked)."""
import json, os, io, base64, math, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
WWW = os.path.join(HERE, '..', '..', 'apps', 'rudolf-rifthelm', 'www')
SPEC = json.load(open(os.path.join(HERE, 'paints.json')))
S = 512
AREAS = {'light': (8, 8, 368, 176), 'dark': (8, 200, 368, 176), 'trim': (8, 392, 368, 48), 'engine': (8, 456, 48, 48), 'insignia': (392, 8, 112, 112)}
PLATE = {'light': (300, 290, 204, 100), 'dark': (300, 404, 204, 100)}   # where skins.py put the base skin's plates

def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

def wrap_resize(im, w, h):
    """a tiling image to w x h, still tiling (resized with itself round it, then cut)"""
    p = 16; big = cv2.copyMakeBorder(im, p, p, p, p, cv2.BORDER_WRAP)
    sx, sy = w / im.shape[1], h / im.shape[0]
    r = cv2.resize(big, (round(big.shape[1] * sx), round(big.shape[0] * sy)), interpolation=cv2.INTER_AREA if sx < 1 else cv2.INTER_CUBIC)
    ox, oy = round(p * sx), round(p * sy); return r[oy:oy + h, ox:ox + w]

def field(w, h, seed, scale):
    """smooth noise that repeats every w x h (random on the torus, blurred in its frequencies)"""
    rs = np.random.RandomState(seed); n = rs.randn(h, w)
    fy = np.fft.fftfreq(h)[:, None] * h; fx = np.fft.fftfreq(w)[None, :] * w
    k = np.exp(-(fx ** 2 + fy ** 2) / (2 * scale ** 2)); f = np.real(np.fft.ifft2(np.fft.fft2(n) * k))
    return (f - f.mean()) / (f.std() + 1e-9)

def wrapline(d, a, b, w, h, fill, width):
    for ox in (-w, 0, w):
        for oy in (-h, 0, h): d.line([(a[0] + ox, a[1] + oy), (b[0] + ox, b[1] + oy)], fill=fill, width=width)

def wraprect(d, x, y, rw, rh, w, h, fill):
    for ox in (-w, 0, w):
        for oy in (-h, 0, h): d.rectangle([x + ox, y + oy, x + ox + rw, y + oy + rh], fill=fill)

def plate(P, base, colour, other, accent, pattern, seed, w, h, under):
    """one plate: the owner's plating's detail under the paint's colour, and the paint's pattern"""
    src = np.asarray(Image.open(os.path.join(OUT, 'atlas-' + base + '.png')).convert('RGB').crop(
        (lambda b: (b[0], b[1], b[0] + b[2], b[1] + b[3]))(PLATE['dark' if under else 'light']))).astype(np.float32)
    src = wrap_resize(np.tile(src, (2, 2, 1)), w, h)
    L = src @ np.array([0.3, 0.59, 0.11], np.float32); d = (L / (L.mean() + 1e-6))[..., None]
    d = 1 + (d - 1) * (0.5 if base == 'civic' else 0.9)    # its panels, grime and wear, a little softened (the civic plating's broad shading more)
    c = np.broadcast_to(rgb(colour), (h, w, 3)).copy()
    rs = np.random.RandomState(seed + (7 if under else 0))
    if pattern == 'camo':
        f = field(w, h, seed, 3.0); c[f > 0.5] = rgb(other) * (0.7 if not under else 1); c[f < -0.7] = rgb(colour) * 0.7
    elif pattern == 'patchwork':
        im = Image.new('RGB', (w, h)); dr = ImageDraw.Draw(im); dr.rectangle([0, 0, w, h], fill=tuple(int(v) for v in rgb(colour)))
        for _ in range(14):
            k = rs.uniform(0.82, 1.18); t = tuple(int(min(255, v * k)) for v in (rgb(colour) if rs.rand() < 0.75 else rgb(other)))
            wraprect(dr, rs.randint(0, w), rs.randint(0, h), rs.randint(w // 10, w // 3), rs.randint(h // 8, h // 2), w, h, t)
        c = np.asarray(im).astype(np.float32)
    elif pattern == 'checks':
        X, Y = np.meshgrid(np.arange(w), np.arange(h)); n = 4
        q = ((X * n // w) + (Y * 2 // h)) % 2 == 1; c[q] = rgb(colour) * 0.5 + rgb(other) * 0.3   # bold checks, tinted by its trim
    pat = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(pat)   # dark lines and marks over it
    if pattern in ('panels', 'stripe', 'checks', 'hazard', 'patchwork'):
        for i in range(4): dr.line([(i * w // 4, 0), (i * w // 4, h)], fill=150, width=1)
        off = w // 8
        for j in range(2):
            y = j * h // 2; dr.line([(0, y), (w, y)], fill=150, width=1)
            for i in range(4): x = (i * w // 4 + (off if j else 0)) % w; dr.line([(x, y), (x, y + h // 2)], fill=90, width=1)
    if pattern == 'scarred':
        for _ in range(26):
            x, y = rs.randint(0, w), rs.randint(0, h); a = rs.uniform(-0.6, 0.6); l = rs.randint(w // 12, w // 4)
            wrapline(dr, (x, y), (x + l * math.cos(a), y + l * math.sin(a)), w, h, 200, int(rs.choice([1, 1, 2])))
    k = np.asarray(pat).astype(np.float32)[..., None] / 255
    out = c * d * (1 - 0.45 * k)
    if pattern == 'stripe' and not under:   # a band of its second colour along the ship, edged in its accent
        y0, y1 = int(h * 0.62), int(h * 0.74); out[y0:y1] = rgb(other) * d[y0:y1]; out[y0 - 2:y0] = rgb(accent) * d[y0 - 2:y0]; out[y1:y1 + 2] = rgb(accent) * d[y1:y1 + 2]
    if pattern == 'hazard' and under:       # the underside's warning stripes (whole stripes in the plate: it repeats)
        X, Y = np.meshgrid(np.arange(w), np.arange(h)); q = ((X / w * 8 + Y / h * 4) % 1) < 0.5; out[q] = rgb(other) * d[q]
    if pattern == 'panels' and not under:   # a navy's stencil marks: small ticks at the panels' corners
        for i in range(4):
            x = i * w // 4 + 6; out[4:7, x:x + 10] = rgb(accent) * 0.9
    return out.clip(0, 255).astype(np.uint8)

def trim(p, w, h):
    t = np.broadcast_to(rgb(p['trim']), (h, w, 3)).copy(); X, Y = np.meshgrid(np.arange(w), np.arange(h))
    if p['pattern'] in ('hazard',) or p['kind'] == 'pirate': q = ((X / w * 16 + Y / h) % 1) < 0.5; t[q] = rgb(p['dark'])
    elif p['kind'] == 'service': q = (((X / w * 12) - abs(Y / h - 0.5) * 1.2) % 1) < 0.3; t[q] = rgb(p['accent'])      # chevrons
    t[:3] = rgb(p['accent']); t[-3:] = rgb(p['accent'])
    return t.clip(0, 255).astype(np.uint8)

def engine(p, w, h):
    b = SPEC['engineBox']; a = Image.open(os.path.join(OUT, 'atlas-' + p['base'] + '.png')).convert('RGB').crop((b[0], b[1], b[0] + b[2], b[1] + b[3])).resize((w, h), Image.LANCZOS)
    a = np.asarray(a).astype(np.float32); L = (a @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]; L = L / (L.max() + 1e-6)   # each skin's art to its own brightest
    g = rgb(p['engine']); return (np.clip(L * 1.15, 0, 1) * g + np.clip(L - 0.6, 0, 1) * 2.5 * 255).clip(0, 255).astype(np.uint8)   # in its glow, white at its hottest

def mark(p, n):
    """a minor faction's or a pirate's mark, drawn large and brought down (its edges smooth): its kind's shape, its
    count and its turn from its own number"""
    Z = n * 4; im = Image.new('RGBA', (Z, Z), (0, 0, 0, 0)); d = ImageDraw.Draw(im); s = p['seed']; c = Z / 2
    A = tuple(int(v) for v in rgb(p['accent'])) + (255,); T = tuple(int(v) for v in rgb(p['trim'])) + (255,); D = tuple(int(v) for v in rgb(p['dark'])) + (255,)
    d.ellipse([Z * 0.04, Z * 0.04, Z * 0.96, Z * 0.96], fill=D, outline=A, width=Z // 28)
    kind = p['insignia'].split(':')[1]
    if kind == 'nomad':      # a wanderers' wheel: a ring and its riders
        k = 3 + s % 5; d.ellipse([c - Z * 0.24, c - Z * 0.24, c + Z * 0.24, c + Z * 0.24], outline=T, width=Z // 16)
        for i in range(k): a = 2 * math.pi * i / k + (s % 7) * 0.2; x, y = c + Z * 0.33 * math.cos(a), c + Z * 0.33 * math.sin(a); d.ellipse([x - Z * 0.06, y - Z * 0.06, x + Z * 0.06, y + Z * 0.06], fill=A)
    elif kind == 'criminal': # claw marks: three slashes
        for i in range(3):
            o = (i - 1) * Z * 0.15; d.polygon([(c + o - Z * 0.14, c + Z * 0.3), (c + o - Z * 0.07, c + Z * 0.3), (c + o + Z * 0.14, c - Z * 0.32), (c + o + Z * 0.1, c - Z * 0.32)], fill=T)
    elif kind == 'prospector':   # a cut crystal
        r = Z * 0.3; pts = [(c, c - r), (c + r * 0.7, c - r * 0.25), (c + r * 0.45, c + r), (c - r * 0.45, c + r), (c - r * 0.7, c - r * 0.25)]
        d.polygon(pts, fill=T, outline=A); d.line([(c, c - r), (c, c + r)], fill=A, width=Z // 40); d.line([(c - r * 0.7, c - r * 0.25), (c + r * 0.7, c - r * 0.25)], fill=A, width=Z // 40)
    elif kind == 'freeport': # an open gate
        r = Z * 0.26; w = Z // 14
        d.line([(c - r, c - r), (c + r, c - r), (c + r, c + r)], fill=T, width=w); d.line([(c - r, c - r), (c - r, c + r * 0.2)], fill=T, width=w)
        for (x, y) in ((c - r, c + r), (c + r * 0.4, c + r)): d.ellipse([x - w, y - w, x + w, y + w], fill=A)
    elif kind == 'pirate':   # a jagged star
        k = 7 + s % 3; pts = []
        for i in range(k * 2): a = math.pi * i / k - math.pi / 2; r = Z * (0.36 if i % 2 == 0 else 0.15 + 0.05 * ((s >> i) & 1)); pts.append((c + r * math.cos(a), c + r * math.sin(a)))
        d.polygon(pts, fill=T, outline=A)
    return im.resize((n, n), Image.LANCZOS)

def insignia(p, n):
    if p['insignia'] == 'none': return Image.new('RGBA', (n, n), (0, 0, 0, 0))
    if p['insignia'].startswith('emblem:'):
        png = subprocess.run(['rsvg-convert', '-w', str(n), '-h', str(n), os.path.join(OUT, 'emblem-' + p['insignia'][7:] + '.svg')], capture_output=True, check=True).stdout
        return Image.open(io.BytesIO(png)).convert('RGBA')
    return mark(p, n)

def sheet(p):
    hand = os.path.join(HERE, 'art', 'paints', p['id'] + '.png')
    if os.path.exists(hand): return Image.open(hand).convert('RGBA').resize((S, S))
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    def put(name, arr, wrap=True):
        x, y, w, h = AREAS[name]; m = 8 if wrap else 0
        a = np.pad(arr, ((m, m), (m, m), (0, 0)), mode='wrap') if wrap else arr
        if a.shape[2] == 3: a = np.concatenate([a, np.full(a.shape[:2] + (1,), 255, np.uint8)], 2)
        im.paste(Image.fromarray(a), (x - m, y - m))
    put('light', plate(p, p['base'], p['hull'], p['trim'], p['accent'], p['pattern'], p['seed'], AREAS['light'][2], AREAS['light'][3], False))
    put('dark', plate(p, p['base'], p['dark'], p['trim'], p['accent'], p['pattern'], p['seed'], AREAS['dark'][2], AREAS['dark'][3], True))
    put('trim', trim(p, AREAS['trim'][2], AREAS['trim'][3]))
    put('engine', engine(p, AREAS['engine'][2], AREAS['engine'][3]), False)
    x, y, w, h = AREAS['insignia']; im.paste(insignia(p, w), (x, y))
    return im

def mean_lab(im, area):
    x, y, w, h = AREAS[area]; a = np.asarray(im.convert('RGB').crop((x, y, x + w, y + h)))
    lab = cv2.cvtColor(a, cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32).mean(0)
    return [round(float(lab[0]) * 100 / 255, 1), round(float(lab[1]) - 128, 1), round(float(lab[2]) - 128, 1)]

os.makedirs(os.path.join(WWW, 'paints'), exist_ok=True)
cat = []
for i, p in enumerate(SPEC['paints']):
    im = sheet(p); im.save(os.path.join(OUT, 'paint-' + p['id'] + '.png'))
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=86, method=6); b = base64.b64encode(buf.getvalue()).decode()
    open(os.path.join(WWW, 'paints', p['id'] + '.js'), 'w').write("/* Rifthelm's paint '%s' (0.9.59): a 512 x 512 WebP sheet, as data (tools/rifthelm-skins/paints.py; its areas, paintlist.js); made from the owner's plating; GPL-2.0-or-later. */\n(window.RiftPaintData = window.RiftPaintData || {})['%s'] = 'data:image/webp;base64,%s';\n" % (p['id'], p['id'], b))
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="512" height="512" viewBox="0 0 512 512">'
           '<image width="512" height="512" xlink:href="paint-%s.png"/>' % p['id'] + ''.join(
           '<rect x="%d" y="%d" width="%d" height="%d" fill="none" stroke="#ff00ff" stroke-width="1"/><text x="%d" y="%d" font-size="10" fill="#ff00ff">%s</text>' % (x, y, w, h, x + 2, y + 11, n)
           for n, (x, y, w, h) in AREAS.items()) + '</svg>')
    open(os.path.join(OUT, 'paint-' + p['id'] + '.svg'), 'w').write(svg)
    e = {k: p[k] for k in ('id', 'name', 'kind', 'faction', 'sold', 'share')}
    if p.get('type'): e['type'] = p['type']
    e['look'] = mean_lab(im, 'light'); cat.append(e)
A = {k: [round(v / S, 6) for v in a] for k, a in AREAS.items()}
EB = SPEC['engineBox']; EF = [round(v / 2048, 6) for v in EB]   # the owner's engine art on a skin's atlas (rows down): the shader moves it to the paint's
open(os.path.join(WWW, 'paintlist.js'), 'w').write('''/* ===== Rifthelm: the paints (0.9.59; docs/plan-rifthelm-paint.md) =====
   Made by tools/rifthelm-skins (paintspec.js, then paints.py): do not edit by hand.
   - areas: where each part lies on every paint's 512 px sheet (x, y, w, h as fractions of it, rows down): the light
     and dark plating and the trim repeat; the engine art and the insignia (with its own transparency) don't.
   - engineFrom: where the engines' art lies on a skin's atlas (x, y, w, h, rows down), which a painted ship's
     engines take from its paint's engine area instead (0.9.60).
   - paints: each paint: its id (its sheet, paints/<id>.js), name, kind (service: a great power's security forces';
     fleet: its other ships'; minor: a minor faction's; pirate; yard: neutral), faction, where it is sold (never, at
     its faction's ports, or at any shipyard), its price as a share of the hull's, and look: its light plating's mean
     colour (CIE Lab), for the tests. */
'use strict';
(function (root) {
const RiftPaintList = {
	areas: ''' + json.dumps(A) + ''',
	engineFrom: ''' + json.dumps(EF) + ''',
	paints: [
''' + ',\n'.join('\t\t' + json.dumps(e) for e in cat) + '''
	]};
if (typeof module != 'undefined') module.exports = RiftPaintList; else root.RiftPaintList = RiftPaintList;
})(typeof window != 'undefined' ? window : this);
''')
print(len(cat), 'paints')
