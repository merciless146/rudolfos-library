#!/usr/bin/env python3
"""Rifthelm's world maps: a height map of a whole world, made from a seed (docs/plan-rifthelm-ultra-worlds.md, Part 2).
GPL-2.0-or-later.

A map is the world's height only, longitude by latitude (1024 by 512), land and sea bed together: no sea level, no
colour, no cloud. The game puts those on (the plan's Parts 4 and 5), so one map serves many worlds. Nothing is drawn by
hand or taken from outside: plates, their collisions, old ranges, volcanoes, craters and rivers are all worked out here
from the map's seed, and the same seed always gives the same file.

  worldmaps.py plan                     the four sets' counts, and how many of each are made for a tidally locked world
  worldmaps.py build OUT [--per-set N] [--jobs J]
                                        the maps (OUT/SET/NNNN.webp) and their manifest (OUT/maps.json); --per-set N
                                        makes only the first N of each set
  worldmaps.py sheet OUT PICTURE [--grey] [--cols C]
                                        a contact sheet of what OUT holds: small pictures, tinted and shaded as a guess
                                        at an Earth-like look, or (--grey) the heights as they are stored
  worldmaps.py one SET INDEX FILE       one map alone
  worldmaps.py ship OUT MAPS MANIFEST   what the maps' package carries: OUT's maps into MAPS (apps/rudolf-rifthelm-maps/www)
                                        with the short list the game chooses from (MAPS/list.json), and the manifest
                                        into MANIFEST (docs/rifthelm-worldmaps.json); only from a complete build
  worldmaps.py check MAPS MANIFEST      whether MAPS holds every map of MANIFEST, byte for byte, its list, and no more

docs/rifthelm-worldmaps.md describes the manifest. Needs numpy and OpenCV (cv2). This tool is not shipped with
the game; the maps it made are, as the package rudolf-rifthelm-maps.
"""
import argparse, hashlib, json, math, os, shutil, sys, time
import numpy as np
import cv2

VERSION = 2                      # raised when the same seed would give another map
W, H = 1024, 512
QUALITY = 85                     # 8-bit WebP (the plan's Part 2, item 5)
SETS = [('earthlike', 1024), ('living', 512), ('traces', 512), ('habitable', 1024)]
LOCKED_EVERY = 4                 # every fourth map of a set is made for a tidally locked world (a quarter)
WANDER = ((0.55, 9.0), (0.55, 19.0), (0.45, 41.0))   # how uneven the ground is that rivers cross: (how much, how fine)
POLE_ROWS = 6                    # the rows nearest a pole are drawn together into one height

# What a set's worlds tend to be: (odds of islands, roughness low..high, volcanic odds and most, craters odds and most)
KIND = {
    'earthlike': dict(islands=0.15, rough=(0.30, 0.80), volc=(0.35, 0.6), crat=(0.05, 6)),
    'living':    dict(islands=0.40, rough=(0.25, 0.85), volc=(0.40, 0.7), crat=(0.10, 10)),
    'traces':    dict(islands=0.25, rough=(0.35, 1.00), volc=(0.50, 1.0), crat=(0.40, 40)),
    'habitable': dict(islands=0.30, rough=(0.30, 1.00), volc=(0.50, 1.0), crat=(0.50, 60)),
}

# ---------------------------------------------------------------- numbers from a seed
# Only whole-number hashing and the exactly rounded operations (+ - * / sqrt) are used to make a map, and the few
# sines and cosines are rounded to nine places, so that another computer's numpy gives the same heights.

M64 = (1 << 64) - 1

class Rng:
    """splitmix64: the same numbers from the same seed, whatever the numpy"""
    def __init__(self, seed): self.s = seed & M64
    def u64(self):
        self.s = (self.s + 0x9E3779B97F4A7C15) & M64
        z = self.s
        z = ((z ^ (z >> 30)) * 0xBF58476D1CE4E5B9) & M64
        z = ((z ^ (z >> 27)) * 0x94D049BB133111EB) & M64
        return z ^ (z >> 31)
    def f(self): return (self.u64() >> 11) / float(1 << 53)
    def r(self, a, b): return a + (b - a) * self.f()
    def i(self, a, b): return a + self.u64() % (b - a + 1)          # a..b, both ends
    def unit(self):
        """a point on the unit sphere, evenly"""
        while True:
            x, y, z = self.r(-1, 1), self.r(-1, 1), self.r(-1, 1)
            d = x * x + y * y + z * z
            if 0.02 < d <= 1.0:
                d = math.sqrt(d); return (x / d, y / d, z / d)

def seed_of(set_name, index):
    """a map's seed: from its set and its number in the set"""
    d = hashlib.sha256(f'rifthelm-worldmap:{VERSION}:{set_name}:{index}'.encode()).digest()
    return int.from_bytes(d[:6], 'big')          # 48 bits: with 32, two of version 2's 3,072 maps had one seed

def _mix(h):
    h ^= h >> 15; h *= 0x85EBCA6B; h ^= h >> 13; h *= 0xC2B2AE35; h ^= h >> 16
    return h

def vnoise(x, y, z, seed):
    """value noise in space, -1..1, from a lattice of hashed numbers"""
    xf, yf, zf = np.floor(x), np.floor(y), np.floor(z)
    tx, ty, tz = x - xf, y - yf, z - zf
    tx = tx * tx * tx * (tx * (tx * 6 - 15) + 10); ty = ty * ty * ty * (ty * (ty * 6 - 15) + 10)
    tz = tz * tz * tz * (tz * (tz * 6 - 15) + 10)
    ax = xf.astype(np.int64).astype(np.uint32) * np.uint32(0x8DA6B343)
    ay = yf.astype(np.int64).astype(np.uint32) * np.uint32(0xD8163841)
    az = zf.astype(np.int64).astype(np.uint32) * np.uint32(0xCB1AB31F) + np.uint32(seed & 0xFFFFFFFF)
    bx, by, bz = ax + np.uint32(0x8DA6B343), ay + np.uint32(0xD8163841), az + np.uint32(0xCB1AB31F)
    k = 2.0 / 4294967296.0
    def c(a, b, d): return _mix(a ^ b ^ d).astype(np.float64)
    def lx(b, d):
        v = c(ax, b, d); return v + (c(bx, b, d) - v) * tx
    v00, v10, v01, v11 = lx(ay, az), lx(by, az), lx(ay, bz), lx(by, bz)
    v0 = v00 + (v10 - v00) * ty; v1 = v01 + (v11 - v01) * ty
    return (v0 + (v1 - v0) * tz) * k - 1.0

def turned(P, g):
    """the sphere's points turned at random about the centre: noise read there has its lattice at another slant"""
    a = g.unit(); b = g.unit(); d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    while abs(d) > 0.9: b = g.unit(); d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    b = [b[i] - d * a[i] for i in range(3)]; l = math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]); b = [v / l for v in b]
    c = (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    return tuple(P[0] * v[0] + P[1] * v[1] + P[2] * v[2] for v in (a, b, c))

class Field:
    """noise over the sphere's points"""
    def __init__(self, P, rng): self.P, self.rng = P, rng
    def octave(self, f):
        # each octave has a lattice turned its own way: left square to the map, the lattices' own planes show as ridges
        # and valleys along its rows and columns
        g = self.rng; x, y, z = turned(self.P, g)
        return vnoise(x * f + g.r(3, 90), y * f + g.r(3, 90), z * f + g.r(3, 90), g.u64())
    def fbm(self, f, n, gain=0.5, lac=2.07):
        s, a, t = 0.0, 1.0, 0.0
        for _ in range(n):
            s = s + a * self.octave(f); t += a; a *= gain; f *= lac
        return s / t
    def ridged(self, f, n, gain=0.5, lac=2.11):
        """0..1, with sharp crests"""
        s, a, t, w = 0.0, 1.0, 0.0, 1.0
        for _ in range(n):
            r = 1.0 - np.abs(self.octave(f)); r = r * r
            s = s + a * r * w; t += a; w = np.minimum(1.0, r * 1.6); a *= gain; f *= lac
        return s / t

def grid():
    """every pixel's point on the unit sphere (x towards longitude 0 on the equator, z north), and each row's share
    of the surface"""
    lon = (np.arange(W) + 0.5) / W * 2 * math.pi - math.pi
    lat = math.pi / 2 - (np.arange(H) + 0.5) / H * math.pi
    cl, sl = np.round(np.cos(lat), 9), np.round(np.sin(lat), 9)
    co, so = np.round(np.cos(lon), 9), np.round(np.sin(lon), 9)
    x = cl[:, None] * co[None, :]; y = cl[:, None] * so[None, :]; z = sl[:, None] * np.ones(W)[None, :]
    return (x, y, z), cl

_GRID = None
def the_grid():
    global _GRID
    if _GRID is None: _GRID = grid()
    return _GRID

def sat(v): return np.clip(v, 0.0, 1.0)
def smooth(v): v = sat(v); return v * v * (3 - 2 * v)
def bell(d, c, w):
    """1 at c, falling away over w (no exp: see above)"""
    t = (d - c) / w; t = 1.0 + t * t
    return 1.0 / (t * t)
def quantile_w(v, w, q):
    """the value below which the share q of the surface lies (w: each pixel's share)"""
    o = np.argsort(v, axis=None, kind='stable'); c = np.cumsum(w.ravel()[o])
    return float(v.ravel()[o[min(len(o) - 1, int(np.searchsorted(c, q * c[-1])))]])

# ---------------------------------------------------------------- neighbours on the map (east joins west; over a pole
# lies the same row half a world round)

def padded(h):
    p = np.empty((H + 2, W + 2), h.dtype)
    p[1:-1, 1:-1] = h
    p[0, 1:-1] = np.roll(h[0], W // 2); p[-1, 1:-1] = np.roll(h[-1], W // 2)
    p[:, 0] = p[:, -2]; p[:, -1] = p[:, 1]
    return p
def blur(h, n=1):
    for _ in range(n):
        p = padded(h)
        h = (p[1:-1, 1:-1] * 4 + (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) * 2
             + p[:-2, :-2] + p[:-2, 2:] + p[2:, :-2] + p[2:, 2:]) / 16.0
    return h
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]

# ---------------------------------------------------------------- what a map is to be

def recipe(set_name, index):
    """what the seed decides before any height is made: the map's tags as asked for"""
    k = KIND[set_name]; seed = seed_of(set_name, index); g = Rng(seed * 0x9E3779B1 + 17)
    islands = g.f() < k['islands']
    locked = None
    if index % LOCKED_EVERY == LOCKED_EVERY - 1: locked = 'basin' if g.f() < 0.5 else 'highland'
    else: g.f()
    volc = round(g.f() ** 2 * k['volc'][1], 2) if g.f() < k['volc'][0] else (g.f() and 0.0)
    crat = 1 + int(g.f() ** 2.2 * k['crat'][1]) if g.f() < k['crat'][0] else int(g.f() * 0)
    return dict(seed=seed, form='islands' if islands else 'continents', locked=locked,
                rough_ask=round(g.r(*k['rough']), 3), volcanic=volc, craters=crat,
                plates=g.i(12, 22) if islands else g.i(7, 14),
                land=round(g.r(0.07, 0.20) if islands else g.r(0.24, 0.50), 3))

# ---------------------------------------------------------------- the making

def heights(rc):
    """the world's heights, in rough kilometres about its natural shore (0), before they are packed into 8 bits"""
    (x, y, z), cl = the_grid(); g = Rng(rc['seed']); area = cl[:, None] * np.ones(W)[None, :]
    F0 = Field((x, y, z), g)
    # the points are pushed about before the plates are looked up, so that no plate's edge is a straight line
    wa = 0.15
    P = (x + wa * F0.fbm(1.7, 3), y + wa * F0.fbm(1.7, 3), z + wa * F0.fbm(1.7, 3))
    P = (P[0] + 0.035 * F0.fbm(6.0, 2), P[1] + 0.035 * F0.fbm(6.0, 2), P[2] + 0.035 * F0.fbm(6.0, 2))
    F = Field(P, g)

    # -- plates: a centre, a spin (its drift), and whether it carries a continent
    n = rc['plates']; cen = []
    while len(cen) < n:
        c = g.unit()
        if all(c[0] * o[0] + c[1] * o[1] + c[2] * o[2] < 0.93 for o in cen) or g.f() < 0.05: cen.append(c)
    cen = np.array(cen); spin = np.array([[g.r(-1, 1), g.r(-1, 1), g.r(-1, 1)] for _ in range(n)])
    want = min(0.9, rc['land'] * 1.5 + 0.08); cont = np.zeros(n, bool); order = sorted(range(n), key=lambda _: g.f())
    dots = P[0][..., None] * cen[:, 0] + P[1][..., None] * cen[:, 1] + P[2][..., None] * cen[:, 2]
    near = dots.copy()
    pi = np.argmax(dots, axis=2); d1 = np.take_along_axis(dots, pi[..., None], 2)[..., 0]
    np.put_along_axis(dots, pi[..., None], -9.0, 2)
    pj = np.argmax(dots, axis=2); d2 = np.take_along_axis(dots, pj[..., None], 2)[..., 0]
    np.put_along_axis(dots, pj[..., None], -9.0, 2); d3 = dots.max(axis=2); del dots
    share = np.bincount(pi.ravel(), weights=area.ravel(), minlength=n) / area.sum(); got = 0.0
    for i in order:
        if got < want: cont[i] = True; got += share[i]
    ci, cj = cont[pi], cont[pj]
    N = cen[pj] - cen[pi]; nl = np.sqrt((N * N).sum(2)); dn = (d1 - d2) / np.maximum(nl, 1e-6)   # how far from the edge
    Wd = spin[pi] - spin[pj]
    conv = ((Wd[..., 1] * z - Wd[..., 2] * y) * N[..., 0] + (Wd[..., 2] * x - Wd[..., 0] * z) * N[..., 1]
            + (Wd[..., 0] * y - Wd[..., 1] * x) * N[..., 2]) / np.maximum(nl, 1e-6)
    conv = np.clip(conv / 1.2, -1.0, 1.0); closing, parting = np.maximum(conv, 0.0), np.maximum(-conv, 0.0)
    del N, Wd

    # -- continents: each plate's own crust, blended across the edges by how near every plate is (not only the nearest
    # two: where three meet, the second and third change places, and the land stood in a cliff along that line), and a
    # slow noise so that coasts wander
    crust = np.zeros((H, W)); w = np.zeros((H, W))
    for k in range(n):
        t = np.maximum(0.0, 1.0 - (d1 - near[..., k]) / 0.13); t = t * t
        w += t; crust += t if cont[k] else -t
    crust = crust / w; del near, w
    E = crust * (0.30 if rc['form'] == 'continents' else 0.16) + F.fbm(1.25, 5, 0.55) * 1.0 + F.fbm(4.5, 4, 0.6) * 0.20
    if rc['locked']:
        # a tidally locked world: one great basin or highland under the star, at the map's middle (longitude 0)
        b = smooth((x - 0.42) / 0.5) * (0.85 + 0.3 * F0.fbm(2.2, 2))
        E = E + (b * 1.5 if rc['locked'] == 'highland' else -b * 1.6)
    E = E - quantile_w(E, area, 1.0 - rc['land'])
    land = E > 0
    # land rises gently from the shore (from nought: a step there, however low, the relief below made a cliff of a
    # kilometre, one pixel wide); the sea bed falls from a shelf to the deep plain
    up = np.maximum(E, 0.0); dp = np.maximum(-E, 0.0); sh = 0.035
    h = np.where(land, 0.08 * sat(up / 0.03) + 1.5 * up / (1.0 + 0.9 * up),
                 -0.12 * np.minimum(dp, sh) / sh - 2.3 * np.maximum(dp - sh, 0.0) / (np.maximum(dp - sh, 0.0) + 0.22))

    # -- where plates meet: ranges, arcs, trenches, ridges and rifts
    rg = F.ridged(9.0, 4); along = 0.45 + 0.55 * smooth(F.fbm(3.0, 2) * 1.4 + 0.5)
    tex = (0.30 + 0.70 * rg) * along; first = pi < pj
    m = np.zeros((H, W))
    cc, co, oc, oo = ci & cj, ci & ~cj, ~ci & cj, ~ci & ~cj
    m += np.where(cc, closing * 4.6 * tex * (bell(dn, 0.0, 0.075) + 0.35 * bell(dn, 0.0, 0.16)), 0.0)
    m += np.where(co, closing * 4.0 * tex * bell(dn, 0.035, 0.036) * smooth(dn / 0.022), 0.0)
    m += np.where(oc, -closing * 1.2 * along * bell(dn, 0.016, 0.018) * smooth(dn / 0.010), 0.0)
    arc = smooth((rg - 0.38) / 0.3) * along
    m += np.where(oo & first, closing * 3.3 * arc * bell(dn, 0.032, 0.02) * smooth(dn / 0.016), 0.0)
    m += np.where(oo & ~first, -closing * 1.1 * along * bell(dn, 0.016, 0.018) * smooth(dn / 0.010), 0.0)
    m += np.where(oo, parting * 0.9 * (0.6 + 0.4 * rg) * bell(dn, 0.0, 0.03), 0.0)
    m += np.where(cc, parting * along * (-0.5 * bell(dn, 0.0, 0.028) + 0.5 * bell(dn, 0.06, 0.035)), 0.0)
    # where three plates meet, the two nearest change places: what the edge raised fades out there, so nothing steps
    h = h + m * smooth((d2 - d3) / 0.035)

    # -- the land's own relief: old worn ranges inside the continents, hills, and the sea bed's swells
    R = rc['rough_ask']
    old = sat((F.ridged(2.6, 3) - 0.48) / 0.4)
    rel = F.ridged(5.2, 6)
    hill = F.fbm(21.0, 3)
    lw = smooth((h + 0.05) / 0.25)                                  # 1 on land, 0 under the sea
    h = h + lw * (0.55 * F.fbm(2.4, 3) + R * (2.3 * old * old + 2.2 * (rel - 0.40) * (0.6 + sat(h / 1.6)) + 0.26 * hill))
    h = h + (1.0 - lw) * (0.22 * F.fbm(7.0, 4) + 0.05 * hill)

    # -- volcanoes: chains of cones over hot spots, each chain a line along the plate's drift
    if rc['volcanic'] > 0:
        for _ in range(max(1, int(round(rc['volcanic'] * 14)))):
            c = g.unit(); ax = g.unit(); step = g.r(0.035, 0.08); k = g.i(2, 8); big = g.r(0.9, 2.6); rad = g.r(0.028, 0.07)
            # the next cone lies a step on, round the axis: a small turn of c about ax (Rodrigues, with a rounded angle)
            ca, sa = round(math.cos(step), 9), round(math.sin(step), 9)
            for q in range(k):
                dist = np.sqrt(np.maximum(0.0, 2.0 - 2.0 * (x * c[0] + y * c[1] + z * c[2])))
                age = 1.0 - 0.75 * q / k; r = rad * (0.6 + 0.4 * age); cone = np.maximum(0.0, 1.0 - dist / r)
                # a cone stands on what is there; on the sea bed it is taller, so some break the surface as islands
                h = h + cone * np.sqrt(cone) * big * age * (1.6 - 0.6 * smooth((h + 0.3) / 0.6))
                d = ax[0] * c[0] + ax[1] * c[1] + ax[2] * c[2]
                cr = (ax[1] * c[2] - ax[2] * c[1], ax[2] * c[0] - ax[0] * c[2], ax[0] * c[1] - ax[1] * c[0])
                c = tuple(c[i] * ca + cr[i] * sa + ax[i] * d * (1 - ca) for i in range(3))
                l = math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2]); c = (c[0] / l, c[1] / l, c[2] / l)

    # -- craters: a bowl, a rim, a middle peak in the great ones; the older the softer
    for _ in range(rc['craters']):
        c = g.unit(); r = 0.012 + 0.11 * g.f() ** 3; age = g.r(0.25, 1.0); deep = (0.35 + 6.0 * r) * age
        dist = np.sqrt(np.maximum(0.0, 2.0 - 2.0 * (x * c[0] + y * c[1] + z * c[2]))) / r
        bowl = np.where(dist < 1.0, -deep * (1.0 - dist * dist), 0.0)
        rim = 0.45 * deep * bell(dist, 1.0, 0.22) * (dist < 2.2)
        peak = (0.4 * deep * np.maximum(0.0, 1.0 - dist / 0.22)) if r > 0.05 else 0.0
        h = h + (bowl + rim + peak) * (0.55 + 0.45 * lw)

    h = np.where(h > 3.4, 3.4 + (h - 3.4) * 0.55, h)                 # the highest peaks are worn down
    h = erode(h, R, g)
    # -- coasts: the last smoothing, strongest at the shore, so that beaches and shelves are even
    sm = blur(h, 1); k = bell(h, 0.0, 0.18)
    return h + (sm - h) * 0.7 * k

def ways(land, hard, c2):
    """how hard it is for the water of each place to reach the sea, by the easiest way (0 at sea). A step goes to any of
    sixteen neighbours (the eight that touch, and the eight a knight's move away): with the eight alone a way at any
    slant but theirs counts as up to a twelfth longer than it is, and the ways gather along them in straight lines"""
    import heapq
    h2, w2 = land.shape; hard = hard.ravel().tolist(); isl = land.ravel().tolist()
    INF = 1e30; cost = np.where(land, INF, 0.0).ravel().tolist()
    steps = [(dy, dx) for dy in (-2, -1, 0, 1, 2) for dx in (-2, -1, 0, 1, 2) if (dy or dx) and (abs(dy) + abs(dx) == 3 or max(abs(dy), abs(dx)) == 1)]
    length = [[(dy, dx, float(math.sqrt(dy * dy + dx * dx * c * c))) for dy, dx in steps] for c in c2.tolist()]
    # start from the sea's pixels that touch land
    p = np.pad(land, ((1, 1), (0, 0)), mode='edge'); near = p[:-2] | p[2:] | np.roll(land, 1, 1) | np.roll(land, -1, 1)
    heap = [(0.0, int(i)) for i in np.flatnonzero((near & ~land).ravel())]; heapq.heapify(heap)
    pop, push = heapq.heappop, heapq.heappush
    while heap:
        c, i = pop(heap)
        if c > cost[i]: continue
        yy = i // w2; xx = i - yy * w2; hi = hard[i]
        for dy, dx, l in length[yy]:
            ny = yy + dy
            if ny < 0 or ny >= h2: continue
            j = ny * w2 + (xx + dx) % w2
            if not isl[j]: continue
            n = c + l * (hi + hard[j])
            if n < cost[j]: cost[j] = n; push(heap, (n, j))
    C = np.array(cost).reshape(h2, w2)
    return np.where(C >= INF, 0.0, C)

# the eight triangles about a pixel: the neighbour that shares its side, and the one at the corner beside it
FACETS = [((0, 1), (-1, 1)), ((-1, 0), (-1, 1)), ((-1, 0), (-1, -1)), ((0, -1), (-1, -1)),
          ((0, -1), (1, -1)), ((1, 0), (1, -1)), ((1, 0), (1, 1)), ((0, 1), (1, 1))]

def gathered(C, land):
    """the water each pixel gathers: its own, and all that drains into it. The water leaves a pixel straight down the
    slope of C, whatever its slant: it is shared between the two neighbours that lie on either side of that line (were it
    all given to one of them, it could run in eight directions only)"""
    _, cl = the_grid(); c = np.maximum(cl, 0.03)[:, None]; Cp = padded(C); yy, xx = np.mgrid[0:H, 0:W]
    best = np.zeros((H, W)); one = np.full((H, W), -1, np.int64); two = one.copy(); part = np.zeros((H, W))
    def at(d): return Cp[1 + d[0]:H + 1 + d[0], 1 + d[1]:W + 1 + d[1]]
    def index(d):
        ny = yy + d[0]; nx = (xx + d[1]) % W; over = (ny < 0) | (ny >= H)
        return np.clip(ny, 0, H - 1) * W + np.where(over, (nx + W // 2) % W, nx)
    for side, corner in FACETS:
        # the slope along the side's own way, and across it towards the corner, on the sphere's distances
        a, b = (c, 1.0) if side[0] == 0 else (1.0, c)
        s1 = (C - at(side)) / a; s2 = (at(side) - at(corner)) / b
        to_side = s2 <= 0.0; to_corner = s2 * a > s1 * b                  # the slope points outside the triangle
        lc = np.sqrt(a * a + b * b) * np.ones((H, W)); sc = (C - at(corner)) / lc
        s = np.where(to_side, s1, np.where(to_corner, sc, np.sqrt(s1 * s1 + s2 * s2)))
        # how much goes to the corner: the slope's slant within the triangle (0 along the side, 1 along the corner)
        t = np.where(to_side, 0.0, np.where(to_corner, 1.0, s2 * a / np.maximum(s1 * b, 1e-12)))
        take = s > best
        best = np.where(take, s, best); one = np.where(take, index(side), one); two = np.where(take, index(corner), two)
        part = np.where(take, t, part)
    cell = np.maximum(cl, 0.03)[:, None] * np.ones(W)[None, :]
    idx = np.flatnonzero(land.ravel() & (one.ravel() >= 0))
    idx = idx[np.argsort(-C.ravel()[idx], kind='stable')]                 # the furthest from the sea first
    acc = (cell * land).ravel().tolist()
    for i, a, b, t in zip(idx.tolist(), one.ravel()[idx].tolist(), two.ravel()[idx].tolist(), part.ravel()[idx].tolist()):
        v = acc[i]
        if t < 1.0: acc[a] += v * (1.0 - t)
        if t > 0.0: acc[b] += v * t
    return np.array(acc).reshape(H, W)

def erode(h, R, g):
    """rivers: every piece of land drains to the sea by the easiest way down (low country is easy going, high country
    hard, so the ways gather in the valleys and go round the ranges; the ground itself is harder here and softer there,
    so that they wander), and the water gathered along a way cuts its valley. The ways are found on the map at half
    size, where distances are the sphere's own, then followed at full size"""
    P, cl = the_grid(); land = h > 0.0
    if not land.any() or land.all(): return h
    h2, w2 = H // 2, W // 2
    hs = h.reshape(h2, 2, w2, 2).mean(axis=(1, 3)); ls = hs > 0.0
    if not ls.any() or ls.all(): return h
    c2 = np.maximum(cl.reshape(h2, 2).mean(axis=1), 0.03)
    Ps = tuple(v.reshape(h2, 2, w2, 2).mean(axis=(1, 3)) for v in P)
    soft = sum(a * Field(turned(Ps, g), g).octave(f) for a, f in WANDER)
    hard = (0.25 + np.maximum(hs, 0.0) * (1.0 + 0.6 * R)) * np.maximum(1.0 + soft, 0.15)
    C = ways(ls, hard, c2)
    Cf = blur(np.repeat(np.repeat(C, 2, axis=0), 2, axis=1), 1)
    A = gathered(np.where(land, Cf + 1e-6, 0.0), land)
    cut = np.minimum(1.0, np.sqrt(np.sqrt(A / 1500.0))) * (A > 2.0)            # a valley's depth by its water
    cut = np.maximum(cut, blur(cut, 1) * 1.2); cut = blur(cut, 1) * smooth(cl / 0.3)[:, None]
    depth = (0.36 + 0.6 * R) * (0.42 + 0.58 * sat(h / 1.4))                    # deeper in high country
    h = np.where(land, np.maximum(h - cut * depth, 0.012), h)
    # slopes between the valleys soften a little
    return np.where(land, h + (blur(h, 1) - h) * 0.3, h)

def pack(h):
    """the heights in 8 bits, lowest 0 and highest 255, the rows at each pole drawn together"""
    _, cl = the_grid(); v = h.copy()
    # near a pole a pixel is a sliver from east to west: each row there is evened over as many pixels as make it as
    # wide as it is tall, so that the map is no finer one way than the other
    for row in range(H):
        k = min(W // 2, int(0.5 / max(cl[row], 1e-3)))
        if k >= 1:
            t = np.concatenate([v[row, -k:], v[row], v[row, :k]]); c = np.concatenate([[0.0], np.cumsum(t)])
            v[row] = (c[2 * k + 1:] - c[:-(2 * k + 1)]) / (2 * k + 1)
    for r in range(POLE_ROWS):
        w = 1.0 - r / POLE_ROWS
        for row in (r, H - 1 - r): v[row] = v[row] + (v[row].mean() - v[row]) * w
    # stretched to 0..255 last: a lowest or highest place near a pole is evened out above
    lo, hi = float(v.min()), float(v.max()); v = (v - lo) / max(hi - lo, 1e-9) * 255.0
    q = np.clip(np.floor(v + 0.5), 0, 255).astype(np.uint8)
    return q, int(min(255, max(0, math.floor((0.0 - lo) / max(hi - lo, 1e-9) * 255.0 + 0.5))))

def measure(q, shore):
    """the tags read from the finished map: the share of high ground (above the natural shore), how rough the high
    ground is, how many separate lands there are, and the heights at which a tenth, two tenths ... of the surface lie
    below (so that the game can set any sea level without reading the picture first)"""
    _, cl = the_grid(); area = cl[:, None] * np.ones(W)[None, :]; tot = float(area.sum())
    hist = np.bincount(q.ravel(), weights=area.ravel(), minlength=256); cum = np.cumsum(hist) / tot
    levels = [int(np.searchsorted(cum, k / 10.0)) for k in range(1, 10)]
    hi = q > shore; f = q.astype(np.float64); p = padded(f)
    gx = (p[1:-1, 2:] - p[1:-1, :-2]) / np.maximum(cl, 0.05)[:, None]; gy = p[2:, 1:-1] - p[:-2, 1:-1]
    sl = np.sqrt(gx * gx + gy * gy) * 0.5; inner = np.zeros((H, W), bool); inner[POLE_ROWS + 8:H - POLE_ROWS - 8] = True
    m = hi & inner
    rough = float((sl * area)[m].sum() / max(1e-9, area[m].sum())) if m.any() else 0.0
    # lands: joined pieces of high ground of more than a 2000th of the surface, east joined to west
    nlab, lab = cv2.connectedComponents(hi.astype(np.uint8), connectivity=8)
    same = {}
    def root(a):
        while same.get(a, a) != a: a = same[a]
        return a
    for a, b in set(zip(lab[:, 0].tolist(), lab[:, -1].tolist())):
        if a and b and root(a) != root(b): same[root(a)] = root(b)
    sizes = np.bincount(lab.ravel(), weights=area.ravel(), minlength=nlab); tot_by = {}
    for a in range(1, nlab): tot_by[root(a)] = tot_by.get(root(a), 0.0) + float(sizes[a])
    big = sorted((v / tot for v in tot_by.values() if v / tot > 0.0005), reverse=True)
    return dict(high=round(float(area[hi].sum()) / tot, 3), rough=round(min(1.0, rough / 9.0), 3), lands=len(big),
                largest=round(big[0], 3) if big else 0.0, shore=shore, levels=levels)

def encode(q):
    ok, b = cv2.imencode('.webp', q, [cv2.IMWRITE_WEBP_QUALITY, QUALITY])
    if not ok: raise RuntimeError('WebP was not written')
    return b.tobytes()
def decode(data):
    d = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_UNCHANGED)
    return d if d.ndim == 2 else d[..., 1]

def make(set_name, index):
    """one map: its 8-bit heights, its file's bytes and its entry in the manifest"""
    rc = recipe(set_name, index); q, shore = pack(heights(rc)); data = encode(q); ms = measure(q, shore)
    return q, data, dict(id=f'{set_name}-{index:04d}', set=set_name, file=f'{set_name}/{index:04d}.webp', seed=rc['seed'],
                         form=rc['form'], locked=rc['locked'], volcanic=rc['volcanic'], craters=rc['craters'],
                         rough=ms['rough'], high=ms['high'], lands=ms['lands'], largest=ms['largest'], shore=ms['shore'],
                         levels=ms['levels'], bytes=len(data), sha256=hashlib.sha256(data).hexdigest())

def plan(per_set=None):
    """every map there is to make: (set, index), in the manifest's order"""
    return [(s, i) for s, n in SETS for i in range(n if per_set is None else min(n, per_set))]

def manifest(entries, per_set=None):
    sets = {}
    for s, n in SETS:
        mine = [e for e in entries if e['set'] == s]
        sets[s] = dict(count=len(mine), of=n, locked=sum(1 for e in mine if e['locked']))
    return dict(format=1, tool=f'worldmaps.py {VERSION}', width=W, height=H, encoding=f'webp-q{QUALITY}-8bit',
                complete=per_set is None, sets=sets, maps=entries)

def _job(a):
    s, i, out = a; q, data, e = make(s, i)
    os.makedirs(os.path.join(out, s), exist_ok=True)
    with open(os.path.join(out, e['file']), 'wb') as f: f.write(data)
    return e

def build(out, per_set=None, jobs=1, quiet=False):
    todo = [(s, i, out) for s, i in plan(per_set)]; t0 = time.time(); es = []
    os.makedirs(out, exist_ok=True)
    if jobs > 1:
        import multiprocessing as mp
        with mp.Pool(jobs) as pool:
            for k, e in enumerate(pool.imap(_job, todo, chunksize=4)):
                es.append(e)
                if not quiet and (k + 1) % 64 == 0: print(f'  {k + 1} of {len(todo)}  {time.time() - t0:.0f} s', flush=True)
    else:
        for k, a in enumerate(todo):
            es.append(_job(a))
            if not quiet and (k + 1) % 64 == 0: print(f'  {k + 1} of {len(todo)}  {time.time() - t0:.0f} s', flush=True)
    m = manifest(es, per_set)
    with open(os.path.join(out, 'maps.json'), 'w', encoding='utf-8') as f:
        f.write(dump(m))
    if not quiet:
        b = sum(e['bytes'] for e in es)
        print(f'{len(es)} maps, {b / 1e6:.1f} MB ({b / max(1, len(es)) / 1000:.1f} KB a map), {time.time() - t0:.0f} s')
    return m

def dump(m):
    """the manifest as text: one map a line, always the same bytes for the same maps"""
    head = {k: v for k, v in m.items() if k != 'maps'}
    s = json.dumps(head, indent=1, sort_keys=False)[:-2] + ',\n "maps": [\n'
    return s + ',\n'.join('  ' + json.dumps(e, separators=(',', ':')) for e in m['maps']) + '\n ]\n}\n'

# ---------------------------------------------------------------- what the maps' package carries

FORMS = ['continents', 'islands']; LOCKED = [None, 'basin', 'highland']
FIELDS = ['form', 'locked', 'volcanic', 'craters', 'rough', 'high', 'lands', 'largest', 'shore', 'levels']

def short(m):
    """the game's own list (www/worldmaps.js reads it): the tags alone, a row a map in the order of its number"""
    row = lambda e: [FORMS.index(e['form']), LOCKED.index(e['locked'])] + [e[k] for k in FIELDS[2:-1]] + e['levels']
    head = dict(format=1, tool=m['tool'], width=W, height=H, fields=FIELDS)
    s = json.dumps(head, separators=(',', ':'))[:-1] + ',"sets":{\n'
    return s + ',\n'.join(f'"{n}":[\n' + ',\n'.join(json.dumps(row(e), separators=(',', ':')) for e in m['maps'] if e['set'] == n) + ']' for n, _ in SETS) + '}}\n'

def ship(out, maps, manifest_file):
    m = json.load(open(os.path.join(out, 'maps.json'), encoding='utf-8'))
    if not m['complete'] or len(m['maps']) != len(plan()): sys.exit(f'worldmaps: {out} does not hold the full sets')
    for s, _ in SETS:
        d = os.path.join(maps, s); shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    for e in m['maps']: shutil.copyfile(os.path.join(out, e['file']), os.path.join(maps, e['file']))
    with open(os.path.join(maps, 'list.json'), 'w', encoding='utf-8') as f: f.write(short(m))
    with open(manifest_file, 'w', encoding='utf-8') as f: f.write(dump(m))
    return check(maps, manifest_file)

def check(maps, manifest_file):
    """what is wrong with the maps the package carries: a list of words, empty when nothing is"""
    m = json.load(open(manifest_file, encoding='utf-8')); bad = []
    if [(e['set'], int(e['id'][-4:])) for e in m['maps']] != plan() or m['tool'] != f'worldmaps.py {VERSION}': bad.append('the manifest is not that of the full sets by this tool')
    for e in m['maps']:
        try: b = open(os.path.join(maps, e['file']), 'rb').read()
        except OSError: bad.append(e['file'] + ' is missing'); continue
        if len(b) != e['bytes'] or hashlib.sha256(b).hexdigest() != e['sha256']: bad.append(e['file'] + ' is not the manifest\'s')
    have = {os.path.relpath(os.path.join(r, f), maps) for r, _, fs in os.walk(maps) for f in fs}
    bad += [f + ' does not belong there' for f in sorted(have - {e['file'] for e in m['maps']} - {'list.json'})]
    try:
        if open(os.path.join(maps, 'list.json'), encoding='utf-8').read() != short(m): bad.append('list.json is not the manifest\'s')
    except OSError: bad.append('list.json is missing')
    return bad

# ---------------------------------------------------------------- the contact sheet

def tinted(q, shore):
    """a guess at the look, for review only: a sea at the map's natural shore, land coloured by height, lit from the
    north-west"""
    f = q.astype(np.float32); p = padded(f)
    _, cl = the_grid()
    gx = (p[1:-1, 2:] - p[1:-1, :-2]) * 0.5 / np.maximum(cl, 0.3)[:, None].astype(np.float32); gy = (p[2:, 1:-1] - p[:-2, 1:-1]) * 0.5
    shade = np.clip(1.0 + (-gx - gy) * 0.085, 0.45, 1.5)
    a = np.clip((f - shore) / max(1.0, 255.0 - shore), 0, 1); d = np.clip((shore - f) / max(1.0, shore), 0, 1)
    stops = [(0.0, (104, 150, 92)), (0.10, (132, 164, 98)), (0.28, (190, 178, 124)), (0.50, (150, 120, 92)),
             (0.75, (150, 140, 132)), (1.0, (250, 250, 250))]
    land = np.zeros(f.shape + (3,), np.float32)
    for (a0, c0), (a1, c1) in zip(stops, stops[1:]):
        t = np.clip((a - a0) / (a1 - a0), 0, 1)[..., None]; sel = (a >= a0)[..., None]
        land = np.where(sel, np.array(c0, np.float32) * (1 - t) + np.array(c1, np.float32) * t, land)
    land = land * shade[..., None]
    sea = (np.array((150, 196, 222), np.float32) * (1 - np.sqrt(d))[..., None] + np.array((22, 52, 110), np.float32) * np.sqrt(d)[..., None])
    sea = sea * (0.92 + 0.08 * shade[..., None])
    rgb = np.where((f > shore)[..., None], land, sea)
    return np.clip(rgb, 0, 255).astype(np.uint8)[..., ::-1]             # as OpenCV wants it (blue first)

def sheet(out, picture, grey=False, cols=None, tw=320):
    m = json.load(open(os.path.join(out, 'maps.json'), encoding='utf-8'))
    th = tw // 2; cap = 30; gap = 6; head = 40
    groups = [(s, [e for e in m['maps'] if e['set'] == s]) for s, _ in SETS]; groups = [g for g in groups if g[1]]
    per = max(len(es) for _, es in groups); c = cols or max(1, int(round(math.sqrt(per))))
    rows = -(-per // c); bw = c * (tw + gap) + gap; bh = head + rows * (th + cap + gap) + gap
    across = 2 if len(groups) > 1 else 1; down = -(-len(groups) // across)
    img = np.full((down * bh, across * bw, 3), 24, np.uint8); font = cv2.FONT_HERSHEY_SIMPLEX
    for gi, (s, es) in enumerate(groups):
        ox, oy = (gi % across) * bw, (gi // across) * bh
        cv2.putText(img, f'{s}  ({len(es)} of {dict(SETS)[s]})', (ox + gap + 2, oy + 28), font, 0.8, (235, 235, 235), 2, cv2.LINE_AA)
        for k, e in enumerate(es):
            q = decode(open(os.path.join(out, e['file']), 'rb').read())
            pic = cv2.cvtColor(q, cv2.COLOR_GRAY2BGR) if grey else tinted(q, e['shore'])
            pic = cv2.resize(pic, (tw, th), interpolation=cv2.INTER_AREA)
            px, py = ox + gap + (k % c) * (tw + gap), oy + head + (k // c) * (th + cap + gap)
            img[py:py + th, px:px + tw] = pic
            l1 = f"{e['id']}  {e['form']}" + (f"  locked:{e['locked']}" if e['locked'] else '')
            l2 = f"high {e['high']:.2f}  rough {e['rough']:.2f}  volc {e['volcanic']:.2f}  craters {e['craters']}"
            cv2.putText(img, l1, (px + 1, py + th + 12), font, 0.38, (225, 225, 225), 1, cv2.LINE_AA)
            cv2.putText(img, l2, (px + 1, py + th + 26), font, 0.36, (170, 170, 170), 1, cv2.LINE_AA)
    ext = os.path.splitext(picture)[1].lower()
    par = [cv2.IMWRITE_JPEG_QUALITY, 88] if ext in ('.jpg', '.jpeg') else [cv2.IMWRITE_WEBP_QUALITY, 88] if ext == '.webp' else []
    if not cv2.imwrite(picture, img, par): raise RuntimeError('the sheet was not written: ' + picture)
    return img.shape

def main(argv=None):
    ap = argparse.ArgumentParser(description="Rifthelm's world maps (docs/rifthelm-worldmaps.md)")
    sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('plan')
    b = sub.add_parser('build'); b.add_argument('out'); b.add_argument('--per-set', type=int); b.add_argument('--jobs', type=int, default=1)
    s = sub.add_parser('sheet'); s.add_argument('out'); s.add_argument('picture'); s.add_argument('--grey', action='store_true')
    s.add_argument('--cols', type=int); s.add_argument('--thumb', type=int, default=320)
    o = sub.add_parser('one'); o.add_argument('set', choices=[n for n, _ in SETS]); o.add_argument('index', type=int); o.add_argument('file')
    p = sub.add_parser('ship'); p.add_argument('out'); p.add_argument('maps'); p.add_argument('manifest')
    c = sub.add_parser('check'); c.add_argument('maps'); c.add_argument('manifest')
    a = ap.parse_args(argv)
    if a.cmd == 'plan':
        for name, n in SETS:
            print(f'{name:10} {n:5} maps, {sum(1 for i in range(n) if i % LOCKED_EVERY == LOCKED_EVERY - 1)} for locked worlds')
        print(f'{"all":10} {sum(n for _, n in SETS):5} maps, {W} by {H}, 8-bit WebP at quality {QUALITY}')
    elif a.cmd == 'build': build(a.out, a.per_set, max(1, a.jobs))
    elif a.cmd == 'sheet': print('%d by %d' % sheet(a.out, a.picture, a.grey, a.cols, a.thumb)[1::-1])
    elif a.cmd == 'one':
        if not 0 <= a.index < dict(SETS)[a.set]: sys.exit(f'worldmaps: {a.set} has maps 0 to {dict(SETS)[a.set] - 1}')
        q, data, e = make(a.set, a.index)
        with open(a.file, 'wb') as f: f.write(data)
        print(json.dumps(e))
    elif a.cmd in ('ship', 'check'):
        bad = ship(a.out, a.maps, a.manifest) if a.cmd == 'ship' else check(a.maps, a.manifest)
        for w in bad[:20]: print('worldmaps: ' + w)
        print(f'{len(plan())} maps: ' + (f'{len(bad)} wrong' if bad else 'all as the manifest says'))
        return 1 if bad else 0
    return 0

if __name__ == '__main__': sys.exit(main())
