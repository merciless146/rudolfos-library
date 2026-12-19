/* ===== Rifthelm: Flashpoint: Dreadnought's fields, a road across long ground (docs/plan-flashpoint.md Part 4d, item 10) =====
   Open ground as Frostgate Crag's (fp-field.js), with the same things to ask of it (height, groundAt, topAt, blocked, clearOf,
   OBST, COVER, BASE), but long and narrow and made from a plan: a road the convoy drives from the attackers' drop zone (z < 0) to
   the defenders' particle cannon at the far end (z > 0), through three phases (the outskirts, a pass, the cannon's own ground),
   each with two uplink beacons off the road and the defenders' spawn ahead of it; cover on both sides of the road; the valley's
   sides rising to cliffs. Metres; y up.
   - The road: its middle line ROAD.x(z) and its points every 2 m (ROAD.pts, each {x, z, s (metres along it), yaw}); at(s) the
     place s metres along it. Flattened 7 m either side of its middle.
   - Things that move (fp-dread.js: the Dreadnought, its carriers, their wrecks) are boxes in DYN: they block sight, shots and
     feet as the field's own things do.
   - Hollow Reach, the first: a tundra valley 1.2 km long and 180 m wide (rocks, ice, walls, bunkers, an old wreck or two), the
     pass in its middle a third as wide between cliffs.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const GS = 0.5;
/* ---------- the places ---------- */
const PLACES = {
	hollow: {id: 'hollow', name: 'Hollow Reach', HX: 90, HZ: 620, seed: 9137, ground: 'tundra',
		roadX: z => 16 * Math.sin(z / 140) + 7 * Math.sin(z / 57 + 1),
		/* the valley's half width along it: the outskirts wide, the pass narrow, the cannon's ground wide again */
		halfW: z => z < -230 ? 62 : z < -170 ? 62 - (z + 230) / 60 * 34 : z < 170 ? 28 : z < 230 ? 28 + (z - 170) / 60 * 30 : 58,
		phases: [{name: 'The outskirts', z0: -620, z1: -200}, {name: 'The pass', z0: -200, z1: 200}, {name: 'The cannon\'s ground', z0: 200, z1: 620}],
		start: -560, cannon: 588, stop: 556}};
/* the field: built once for each place */
const MADE = {};
function field(id) { if (MADE[id]) return MADE[id]; const P = PLACES[id]; if (!P) return null; const r = rng(P.seed), HX = P.HX, HZ = P.HZ;
	const NX = Math.round(2 * (HX + 10) / GS) + 1, NZ = Math.round(2 * (HZ + 10) / GS) + 1, X0 = -HX - 10, Z0 = -HZ - 10;
	/* the road's middle and its points every 2 m, with how far along each is */
	const pts = []; let s = 0; for (let z = P.start - 40, px = null, pz = null; z <= P.stop + 0.01; z += 2) { const x = P.roadX(z); if (px != null) s += Math.hypot(x - px, z - pz); pts.push({x, z, s, yaw: 0}); px = x; pz = z }
	for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; pts[i].yaw = Math.atan2(b.x - a.x, b.z - a.z) }
	const len = pts[pts.length - 1].s, s0 = pts.find(p => p.z >= P.start).s;
	const at = sv => { sv = Math.max(0, Math.min(len, sv)); let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s <= sv) lo = m; else hi = m } const a = pts[lo], b = pts[hi], k = (sv - a.s) / Math.max(1e-6, b.s - a.s); return {x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + (b.yaw - a.yaw) * k, s: sv} };
	/* the ground: rolling, the valley's sides rising to cliffs, the ends banked; the road flattened */
	const raw = (x, z) => { const rx = P.roadX(z), side = Math.abs(x - rx), W = P.halfW(z);
		let h = 1.6 * Math.cos(x * 0.05 + 1) * Math.cos(z * 0.031) + 0.7 * Math.cos(x * 0.13 + z * 0.07) + 0.35 * Math.cos(x * 0.23 - z * 0.19) + 0.9 * Math.sin(z * 0.011);
		h += 26 * (1 - Math.exp(-Math.max(0, side - W) / 14)) * (1 + 0.3 * Math.sin(z * 0.05 + x * 0.1));
		h += 30 * (1 - Math.exp(-Math.max(0, Math.abs(z) - HZ + 18) / 16)); return h };
	const roadH = z => 0.9 * Math.sin(z * 0.011) + 0.4 * Math.cos(z * 0.031);
	const height = (x, z) => { const rx = P.roadX(z), k = Math.exp(-Math.pow((x - rx) / 7, 4)); return raw(x, z) * (1 - k) + roadH(z) * k };
	const roadDist = (x, z) => Math.abs(x - P.roadX(z));
	/* what stands there: the beacons' masts, the cannon's plinth, cover off the road, rocks and ice up the sides */
	const OBST = [], BEACONS = [];
	P.phases.forEach((ph, i) => { const zc = i == 0 ? -380 : i == 1 ? 0 : 380; for (const [k, side] of [[-1, -1], [1, 1]]) { const z = zc + k * 38, rx = P.roadX(z), off = Math.min(30, P.halfW(z) - 8) * side, x = rx + off;
		BEACONS.push({i: BEACONS.length, phase: i, x, z}); OBST.push({kind: 'uplink', x, z, r: 0.9, h: 5.5});
		/* walls round it, on its three outer sides */
		for (const [dx, dz, ry] of [[side * 6, 0, Math.PI / 2], [0, 7, 0], [0, -7, 0]]) OBST.push({kind: 'wall', x: x + dx, z: z + dz, hw: 3, hd: 0.45, h: 1.35, ry}) } });
	const cx = P.roadX(P.cannon); OBST.push({kind: 'plinth', x: cx, z: P.cannon, r: 4.2, h: 2.2});
	const free = (x, z, R) => roadDist(x, z) > 9 + R && Math.abs(x) < HX - 4 && Math.abs(z) < HZ - 14 && !OBST.some(o => Math.hypot(o.x - x, o.z - z) < (o.r || Math.max(o.hw, o.hd)) + R + 2) && !BEACONS.some(b => Math.hypot(b.x - x, b.z - z) < 10) && Math.hypot(x - cx, z - P.cannon) > 16;
	for (let n = 0; n < 900 && OBST.length < 420; n++) { const z = -HZ + 30 + r() * (2 * HZ - 60), W = P.halfW(z), x = P.roadX(z) + (r() < 0.5 ? -1 : 1) * (9 + r() * (W + 6)), s1 = 1 + r() * 1.7, kind = r();
		if (kind < 0.55) { if (free(x, z, s1 * 1.2)) OBST.push({kind: r() < 0.7 ? 'rock' : 'ice', x, z, r: s1 * 1.2, h: Math.min(1.3, 0.6 + s1 * 0.4), ry: r() * 6}) }
		else if (kind < 0.85) { if (free(x, z, 3.2) && height(x, z) < 6) OBST.push({kind: 'wall', x, z, hw: 3, hd: 0.45, h: 1.35, ry: r() * 6}) }
		else if (free(x, z, 4) && height(x, z) < 6) OBST.push({kind: 'bunker', x, z, hw: 3.2, hd: 1.6, h: 2.6, ry: r() * 6}) }
	/* the grids: the ground's height and the top of whatever is solid there, every half metre */
	const HG = new Float32Array(NX * NZ), TG = new Float32Array(NX * NZ);
	for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const h = height(X0 + i * GS, Z0 + j * GS); HG[i * NZ + j] = h; TG[i * NZ + j] = h }
	const inBox = (o, x, z, pad) => { pad = pad || 0; const c = Math.cos(-o.ry), sn = Math.sin(-o.ry), dx = x - o.x, dz = z - o.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c; return Math.abs(lx) < o.hw + pad && Math.abs(lz) < o.hd + pad };
	for (const o of OBST) { const R = o.r != null ? o.r * 0.85 : Math.hypot(o.hw, o.hd) + 0.5, gh = height(o.x, o.z) + o.h;
		for (let i = Math.max(0, Math.floor((o.x - R - X0) / GS)); i <= Math.min(NX - 1, Math.ceil((o.x + R - X0) / GS)); i++) for (let j = Math.max(0, Math.floor((o.z - R - Z0) / GS)); j <= Math.min(NZ - 1, Math.ceil((o.z + R - Z0) / GS)); j++) {
			const x = X0 + i * GS, z = Z0 + j * GS; if (o.r != null ? Math.hypot(x - o.x, z - o.z) < R : inBox(o, x, z)) TG[i * NZ + j] = Math.max(TG[i * NZ + j], gh) } }
	const cell = (x, z) => { const i = Math.round((x - X0) / GS), j = Math.round((z - Z0) / GS); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : i * NZ + j };
	const groundAt = (x, z) => { const c = cell(x, z); return c < 0 ? height(x, z) : HG[c] };
	/* the moving boxes (fp-dread.js): {x, z, y0, y1, hw, hd, yaw}, each a solid block from y0 to y1 */
	/* a box's own frame (x right, z ahead) to the world's and back: world = (b.x + lx cos + lz sin, b.z - lx sin + lz cos) */
	const local = (b, x, z) => { const c = Math.cos(b.yaw), sn = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return [dx * c - dz * sn, dx * sn + dz * c] };
	const world = (b, lx, lz) => { const c = Math.cos(b.yaw), sn = Math.sin(b.yaw); return [b.x + lx * c + lz * sn, b.z - lx * sn + lz * c] };
	const DYN = [], inDyn = (b, x, z, pad) => { const [lx, lz] = local(b, x, z); return Math.abs(lx) < b.hw + (pad || 0) && Math.abs(lz) < b.hd + (pad || 0) };
	const topAt = (x, z) => { const c = cell(x, z); let t = c < 0 ? height(x, z) + 50 : TG[c]; for (const b of DYN) if (!b.off && inDyn(b, x, z)) t = Math.max(t, b.y1); return t };
	function blocked(ax, ay, az, bx, by, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(d / 0.5)), dyn = DYN.filter(b => !b.off && segNear(b, ax, az, bx, bz));
		for (let i = 1; i < n; i++) { const k = i / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = az + (bz - az) * k, c = cell(x, z); if (c >= 0 && y < TG[c]) return {x, y, z, k};
			for (const b of dyn) if (y > b.y0 && y < b.y1 && inDyn(b, x, z)) return {x, y, z, k, dyn: b} } return null }
	const segNear = (b, ax, az, bx, bz) => { const R = Math.hypot(b.hw, b.hd) + 1, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.z - az) * dz) / L2)); return Math.hypot(ax + dx * k - b.x, az + dz * k - b.z) < R };
	/* feet kept out of solid things, the moving boxes too, and inside the field */
	function clearOf(u) { for (const o of OBST) { if (Math.abs(o.x - u.x) > 6 || Math.abs(o.z - u.z) > 6) continue;
		if (o.r != null) { const dx = u.x - o.x, dz = u.z - o.z, d = Math.hypot(dx, dz), R = o.r + 0.45; if (d < R) { u.x = o.x + dx / (d || 1) * R; u.z = o.z + dz / (d || 1) * R } }
		else if (inBox(o, u.x, u.z, 0.45)) push(o, u, o.ry, 0.45) }
		for (const b of DYN) if (!b.off && u.y < b.y1 - 0.5 && inDyn(b, u.x, u.z, 0.45)) { const [lx, lz] = local(b, u.x, u.z); let nx = lx, nz = lz; if (b.hw + 0.45 - Math.abs(lx) < b.hd + 0.45 - Math.abs(lz)) nx = Math.sign(lx || 1) * (b.hw + 0.46); else nz = Math.sign(lz || 1) * (b.hd + 0.46); [u.x, u.z] = world(b, nx, nz) }
		u.x = Math.max(-HX + 2, Math.min(HX - 2, u.x)); u.z = Math.max(-HZ + 2, Math.min(HZ - 2, u.z)) }
	function push(o, u, ry, pad) { const c = Math.cos(-ry), sn = Math.sin(-ry), dx = u.x - o.x, dz = u.z - o.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c; let nx = lx, nz = lz; if (o.hw + pad - Math.abs(lx) < o.hd + pad - Math.abs(lz)) nx = Math.sign(lx || 1) * (o.hw + pad + 0.01); else nz = Math.sign(lz || 1) * (o.hd + pad + 0.01); const c2 = Math.cos(ry), s2 = Math.sin(ry); u.x = o.x + nx * c2 - nz * s2; u.z = o.z + nx * s2 + nz * c2 }
	const COVER = []; for (const o of OBST) { if (o.kind == 'uplink' || o.kind == 'plinth') continue; const R = (o.r || Math.max(o.hw, o.hd)) + 1.1; for (const a of [0, 1.57, 3.14, 4.71]) COVER.push({x: o.x + Math.cos(a) * R, z: o.z + Math.sin(a) * R, o}) }
	const sp = at(s0), BASE = {A: {x: sp.x, z: P.start - 30}, B: {x: P.roadX(P.cannon + 20), z: P.cannon + 20}};
	const phaseAt = z => P.phases.findIndex(ph => z >= ph.z0 && z < ph.z1);
	/* the ground's look (fp-models.js ground): the road's packed gravel, worn tundra beside it, snow up the sides */
	const tint = (x, z, c) => { const d = roadDist(x, z); return d < 5.5 ? [0.36, 0.34, 0.31] : d < 8 ? c.map((v, i) => v * 0.55 + [0.38, 0.36, 0.33][i] * 0.45) : c };
	return (MADE[id] = {id, name: P.name, ROAD_FIELD: true, HX, HZ, EXT: [-HX, -HZ, HX, HZ], GS, height, groundAt, topAt, blocked, clearOf, inBox, cell, rng, local, world, OBST, COVER, BASE, DYN, BEACONS, PHASES: P.phases, phaseAt, tint, roadDist,
		ROAD: {x: P.roadX, pts, len, s0, at, stop: pts.find(p => p.z >= P.stop - 0.01) ? pts.find(p => p.z >= P.stop - 0.01).s : len}, CANNON: {x: cx, z: P.cannon, y: height(cx, P.cannon) + 2.2}, RING: 10}) }
const RiftFpRoad = {PLACES, field, rng};
if (isNode) module.exports = RiftFpRoad; else root.RiftFpRoad = RiftFpRoad;
})(typeof window != 'undefined' ? window : globalThis);
