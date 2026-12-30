/* ===== Rifthelm: Flashpoint: the field (docs/plan-flashpoint.md Part 1, item 6; Part 4, item 1) =====
   Frostgate Crag, the first battle's ground: rolling ground round a crag in the middle, the particle cannon on its
   plinth at the top, its control ring, and the two sides' drop zones at opposite edges (z > 0 is side A's). Metres; y
   is up here (the view turns it to Rifthelm's z-up as it draws).
   One list of what stands on the field (OBST: rocks, ice, walls, bunkers, the plinth, the phase relays), each with its
   shape and height: the view draws exactly that list, and the same list blocks sight, shots and feet. Cover is chest
   high on purpose (1.2 to 1.35 m): standing, you see and shoot over it; crouched behind it, you can't be seen or hit
   through it. Everything is kept on two grids every half metre (the ground's height, and the top of whatever is solid
   there), so a line of sight or a shot is a walk along a line.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const RING = 10, HALF = 125;
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
/* ---------- the ground ---------- */
function height(x, z) {
	const d = Math.hypot(x, z);
	/* every term even under (x, z) to (-x, -z): the same ground for both sides */
	let h = 1.3 * Math.cos(x * 0.045) * Math.cos(z * 0.038) + 0.6 * Math.cos(x * 0.11 + z * 0.07) + 0.3 * Math.cos(x * 0.21 - z * 0.17) + 0.5 * Math.sin(x * 0.05) * Math.sin(z * 0.06);
	h += 3.2 * Math.exp(-((d / 15) ** 2));                        /* the crag */
	h += 16 * (1 - Math.exp(-Math.max(0, d - HALF + 8) / 22)) * (1 + 0.35 * Math.sin(Math.atan2(z, x) * 6));   /* banks of snow round the field */
	return h;
}
const BASE = {A: {x: 0, z: 92}, B: {x: 0, z: -92}}, FWD = {x: 15.5, z: 0.5};
/* ---------- what stands on the field: the south half, mirrored through the centre so neither side is favoured ---------- */
const OBST = (() => { const r = rng(4711), o = [], half = [];
	for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 200, z = 12 + r() * 95, s = 1 + r() * 1.6; if (Math.hypot(x, z) < 17 || Math.hypot(x - BASE.A.x, z - BASE.A.z) < 12 || Math.abs(x) < 4 && z > 60) continue;
		half.push({kind: r() < 0.6 ? 'rock' : 'ice', x, z, r: s * 1.2, h: Math.min(1.3, 0.6 + s * 0.4), ry: r() * 6}) }
	for (const [x, z, ry] of [[-26, 34, 0.2], [24, 30, -0.3], [-48, 52, 0.1], [46, 56, -0.1], [-8, 46, 0], [10, 62, 0.4], [-70, 30, 0.6], [68, 26, -0.5]]) half.push({kind: 'wall', x, z, hw: 3, hd: 0.45, h: 1.35, ry});
	for (const [x, z] of [[-24, 20], [26, 18]]) half.push({kind: 'bunker', x, z, hw: 3.2, hd: 1.6, h: 2.6, ry: 0});
	for (const p of half) { o.push(Object.assign({}, p, {side: 'A'})); o.push(Object.assign({}, p, {x: -p.x, z: -p.z, ry: (p.ry || 0) + Math.PI, side: 'B'})) }
	o.push({kind: 'plinth', x: 0, z: 0, r: 4.2, h: 2.2});
	o.push({kind: 'relay', x: BASE.A.x, z: BASE.A.z, r: 1.1, h: 4.2, of: 'A'}, {kind: 'relay', x: BASE.B.x, z: BASE.B.z, r: 1.1, h: 4.2, of: 'B'}, {kind: 'relay', x: FWD.x, z: FWD.z, r: 0.9, h: 3.6, of: 'F'});
	return o })();
const inBox = (o, x, z, pad) => { pad = pad || 0; const c = Math.cos(-o.ry), s = Math.sin(-o.ry), dx = x - o.x, dz = z - o.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < o.hw + pad && Math.abs(lz) < o.hd + pad };
/* the grids: the ground's height (HG) and the top of whatever is solid (TG), every 0.5 m */
const G0 = -135, GS = 0.5, GN = 540, HG = new Float32Array(GN * GN), TG = new Float32Array(GN * GN);
for (let i = 0; i < GN; i++) for (let j = 0; j < GN; j++) { const h = height(G0 + i * GS, G0 + j * GS); HG[i * GN + j] = h; TG[i * GN + j] = h }
for (const o of OBST) { const R = o.r != null ? o.r * 0.85 : Math.hypot(o.hw, o.hd) + 0.5, gh = height(o.x, o.z) + o.h;
	for (let i = Math.max(0, Math.floor((o.x - R - G0) / GS)); i <= Math.min(GN - 1, Math.ceil((o.x + R - G0) / GS)); i++) for (let j = Math.max(0, Math.floor((o.z - R - G0) / GS)); j <= Math.min(GN - 1, Math.ceil((o.z + R - G0) / GS)); j++) {
		const x = G0 + i * GS, z = G0 + j * GS; if (o.r != null ? Math.hypot(x - o.x, z - o.z) < R : inBox(o, x, z)) TG[i * GN + j] = Math.max(TG[i * GN + j], gh) } }
const cell = (x, z) => { const i = Math.round((x - G0) / GS), j = Math.round((z - G0) / GS); return i < 0 || j < 0 || i >= GN || j >= GN ? -1 : i * GN + j };
const groundAt = (x, z) => { const c = cell(x, z); return c < 0 ? height(x, z) : HG[c] };
const topAt = (x, z) => { const c = cell(x, z); return c < 0 ? height(x, z) + 50 : TG[c] };
/* a line from a to b: the first place it meets the ground or anything standing ({x, y, z, k}), or null if clear */
function blocked(ax, ay, az, bx, by, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(d / 0.5));
	for (let i = 1; i < n; i++) { const k = i / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = az + (bz - az) * k, c = cell(x, z); if (c >= 0 && y < TG[c]) return {x, y, z, k} } return null }
/* feet kept out of solid things (the bots'; the player walks by the grids, fp-battle.js) */
function clearOf(u) { for (const o of OBST) { if (Math.abs(o.x - u.x) > 6 || Math.abs(o.z - u.z) > 6) continue;
	if (o.r != null) { const dx = u.x - o.x, dz = u.z - o.z, d = Math.hypot(dx, dz), R = o.r + 0.45; if (d < R) { u.x = o.x + dx / (d || 1) * R; u.z = o.z + dz / (d || 1) * R } }
	else if (inBox(o, u.x, u.z, 0.45)) { const c = Math.cos(-o.ry), s = Math.sin(-o.ry), dx = u.x - o.x, dz = u.z - o.z, lx = dx * c - dz * s, lz = dx * s + dz * c; let nx = lx, nz = lz; if (o.hw + 0.45 - Math.abs(lx) < o.hd + 0.45 - Math.abs(lz)) nx = Math.sign(lx || 1) * (o.hw + 0.46); else nz = Math.sign(lz || 1) * (o.hd + 0.46); const c2 = Math.cos(o.ry), s2 = Math.sin(o.ry); u.x = o.x + nx * c2 - nz * s2; u.z = o.z + nx * s2 + nz * c2 } }
	const lim = HALF - 3; u.x = Math.max(-lim, Math.min(lim, u.x)); u.z = Math.max(-lim, Math.min(lim, u.z)) }
/* cover points: beside every rock, wall and bunker, on four sides */
const COVER = (() => { const c = []; for (const o of OBST) { if (o.kind == 'relay' || o.kind == 'plinth') continue; const R = (o.r || Math.max(o.hw, o.hd)) + 1.1;
	for (const a of [0, 1.57, 3.14, 4.71]) c.push({x: o.x + Math.cos(a) * R, z: o.z + Math.sin(a) * R, o}) } return c })();
/* (Stage D, Part D10) the turrets (fp-turret.js): on the roof of a bunker on each half, a mirrored pair; y: the roof's top, as it is drawn */
const GUNS = OBST.filter(o => o.kind == 'bunker' && Math.abs(o.x) == 26).map(o => ({x: o.x, y: height(o.x, o.z) + o.h + 0.25, z: o.z, of: o}));
const RiftFpField = {RING, HALF, BASE, FWD, OBST, COVER, GUNS, height, groundAt, topAt, blocked, clearOf, inBox, rng, cell};
if (typeof module != 'undefined') module.exports = RiftFpField; else root.RiftFpField = RiftFpField;
})(typeof window != 'undefined' ? window : globalThis);
