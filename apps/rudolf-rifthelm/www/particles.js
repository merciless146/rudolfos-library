/* ===== Rifthelm: particles (docs/plan-rifthelm-ultra-worlds.md, Part 7 item 4). At the Ultra quality only.
   - Engine exhaust: a ship under thrust leaves a short trail from each of its engines (meshes.js engines: where its
     nozzles' lit panels are): hot and small at the nozzle, widening, cooling and fading in about a second.
   - Sparks: a burst thrown out from where something blows up or is hit, each spark flying on and burning out.
   - Dust near stations and ice in rings: motes hanging in space round the camera, the same motes in the same places every
     time (they are worked out from where they are, nothing is kept), so flying through them shows the ship's own
     speed. Dust is faint and warm; a ring's ice is brighter, colder, and glints.
   Everything is given to the renderer as running lights (render.js F.lamps: drawn over the scene, behind what is nearer),
   so the frame's bloom takes them up. A budget (MAX) keeps the count down: the oldest go first.
   Kept apart from the game so that node can test it: no clock, no chance of its own (create(seed) seeds it).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const PART = {max: 700, exhaust: {rate: 26, life: [0.45, 1.0], speed: [6, 14], grow: 2.4, reach: 2600, alpha: 0.13, slowing: 1.5, clear: 0.05}, spark: {life: [0.35, 1.1], perM: 2.2, min: 8, max: 64},
	dust: {cell: 70, reach: 2, share: 0.5, size: [0.05, 0.16], col: [1, 0.9, 0.74], alpha: 0.3, near: 3000},
	ice: {cell: 110, reach: 2, share: 0.75, size: [0.08, 0.5], col: [0.8, 0.92, 1], alpha: 0.6},
	grit: {cell: 110, reach: 2, share: 0.6, size: [0.06, 0.3], col: [0.95, 0.84, 0.7], alpha: 0.32}};
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const create = seed => ({list: [], rnd: rng(seed == null ? 1 : seed), carry: {}});
const add = (PS, p) => { PS.list.push(p); if (PS.list.length > PART.max) PS.list.splice(0, PS.list.length - PART.max) };
const lerp = (a, b, k) => a + (b - a) * k;
/* a ship's exhaust for dt seconds. S: {id, p, v, B: {r, u, f} (its right, up and forward), engines: [{p, r}] (in its own
   frame, metres), thr (0 to 1)}. Each engine gives rate x thr particles a second (what is left over is carried to the
   next frame, so a slow frame rate gives as many). */
/* (the owner, 2026-12-29: "Some of them appear as if they are emitting thrust particles from in front of the engines instead of
   just behind them.") Three things put exhaust ahead of a nozzle, and none does now:
   - it was made and then moved on a frame before it was drawn, by the ship's whole speed (2.5 m at 150 m/s, more at a low
     frame rate): the game now moves what there is first and makes the new after (play.js; step() before exhaust());
   - a ship that slows is overtaken by what it left: behind() takes away any of a ship's exhaust that is no longer behind the
     nozzle it came from (each particle knows its ship and its nozzle's place);
   - engines do not push a ship that is slowing: none is made while it loses more than PART.exhaust.slowing m/s² along its
     nose (its speed against the frame before, kept in PS.was), nor for a throttle in reverse (thr below nothing). */
function behind(PS, S) {
	const f = S.B.f, L = PS.list, c = PART.exhaust.clear; let k = 0;
	for (let i = 0; i < L.length; i++) { const p = L[i]; if (p.kind == 'exhaust' && p.id === S.id && (p.p[0] - S.p[0]) * f[0] + (p.p[1] - S.p[1]) * f[1] + (p.p[2] - S.p[2]) * f[2] > p.z - c) continue; L[k++] = p }
	const gone = L.length - k; L.length = k; return gone;
}
function exhaust(PS, S, dt) {
	const E = PART.exhaust, thr = Math.max(0, Math.min(1, S.thr || 0)), W = PS.was || (PS.was = {}), w = W[S.id], f0 = S.B.f;
	const along = w && dt > 0 ? ((S.v[0] - w[0]) * f0[0] + (S.v[1] - w[1]) * f0[1] + (S.v[2] - w[2]) * f0[2]) / dt : 0; W[S.id] = [S.v[0], S.v[1], S.v[2]];
	if (S.engines && S.engines.length) behind(PS, S);
	if (!S.engines || !S.engines.length || thr < 0.03 || !(dt > 0) || along < -E.slowing) return 0;
	const due = (PS.carry[S.id] || 0) + E.rate * thr * dt * S.engines.length, n = Math.floor(due); PS.carry[S.id] = due - n;
	const {r, u, f} = S.B; let made = 0;
	for (let i = 0; i < n; i++) {
		const e = S.engines[Math.floor(PS.rnd() * S.engines.length) % S.engines.length], k = Math.max(0.15, e.r), jx = (PS.rnd() - 0.5) * k, jy = (PS.rnd() - 0.5) * k, back = lerp(E.speed[0], E.speed[1], PS.rnd()) * (0.5 + 0.5 * thr) * Math.max(1, Math.sqrt(k)), age = PS.rnd() * dt;
		const x = e.p[0] + jx, y = e.p[1] + jy, z = e.p[2], sx = (PS.rnd() - 0.5) * 0.8, sy = (PS.rnd() - 0.5) * 0.8;
		const v = [S.v[0] - f[0] * back + r[0] * sx + u[0] * sy, S.v[1] - f[1] * back + r[1] * sx + u[1] * sy, S.v[2] - f[2] * back + r[2] * sx + u[2] * sy];
		add(PS, {kind: 'exhaust', id: S.id, z: e.p[2],
			/* (made `age` ago, where the ship was then: since then it has fallen behind the ship by what it flies slower) */
			p: [S.p[0] + r[0] * x + u[0] * y + f[0] * z + (v[0] - S.v[0]) * age, S.p[1] + r[1] * x + u[1] * y + f[1] * z + (v[1] - S.v[1]) * age, S.p[2] + r[2] * x + u[2] * y + f[2] * z + (v[2] - S.v[2]) * age],
			v, t: age, life: lerp(E.life[0], E.life[1], PS.rnd()), r: k * 0.32, grow: E.grow, a: E.alpha * (0.5 + 0.5 * thr)});
		made++;
	}
	return made;
}
/* a burst of sparks: {p, v (what blew up was moving so), r (its size in metres), col} */
function burst(PS, b) {
	const Sp = PART.spark, n = Math.round(Math.max(Sp.min, Math.min(Sp.max, (b.r || 1) * Sp.perM))), v0 = b.v || [0, 0, 0], sp = 4 + 2.5 * Math.sqrt(b.r || 1);
	for (let i = 0; i < n; i++) {
		const z = PS.rnd() * 2 - 1, a = PS.rnd() * 2 * Math.PI, q = Math.sqrt(1 - z * z), d = [q * Math.cos(a), q * Math.sin(a), z], s = sp * (0.3 + 1.4 * PS.rnd() * PS.rnd());
		add(PS, {kind: 'spark', p: [b.p[0] + d[0] * (b.r || 1) * 0.3, b.p[1] + d[1] * (b.r || 1) * 0.3, b.p[2] + d[2] * (b.r || 1) * 0.3], v: [v0[0] + d[0] * s, v0[1] + d[1] * s, v0[2] + d[2] * s],
			t: 0, life: lerp(Sp.life[0], Sp.life[1], PS.rnd()), r: Math.max(0.06, Math.min(0.9, 0.035 * (b.r || 1))) * (0.6 + 0.8 * PS.rnd()), grow: 1, a: 0.9, col: b.col || null});
	}
	return n;
}
/* dt seconds on: each moves, ages, and goes when its life is over */
function step(PS, dt) {
	if (!(dt > 0)) return PS.list.length; const L = PS.list; let k = 0;
	for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; if (p.t >= p.life) continue; p.p[0] += p.v[0] * dt; p.p[1] += p.v[1] * dt; p.p[2] += p.v[2] * dt; L[k++] = p }
	L.length = k; return k;
}
/* a particle's look now: [radius, r, g, b, alpha]. Exhaust: blue-white at the nozzle, bluer, then gone; a spark: yellow-white
   cooling to orange and red */
function look(p) {
	const k = Math.min(1, p.t / p.life);
	if (p.kind == 'exhaust') return [p.r * (1 + (p.grow - 1) * k), lerp(0.75, 0.3, k), lerp(0.9, 0.5, k), 1, p.a * (1 - k) * (1 - k)];
	const c = p.col || [1, 0.85, 0.5];
	return [p.r, c[0], lerp(c[1], c[1] * 0.45, k), lerp(c[2], c[2] * 0.2, k), p.a * (1 - k * k)];
}
/* the smallest a running light is drawn (as a share of the picture's half height): a particle that would be smaller is drawn
   that size and as much fainter as it is smaller, so a far one fades out and does not stay a bright dot */
const MIN = 0.0022;
/* into the renderer's lamps. cam: {p, f (the way it looks), k (1 / tan of half the field of view)}; dim (Reduce flashing):
   sparks at half strength */
function lamps(PS, cam, out, dim) {
	let n = 0;
	for (const p of PS.list) {
		const L = look(p), dx = p.p[0] - cam.p[0], dy = p.p[1] - cam.p[1], dz = p.p[2] - cam.p[2], z = dx * cam.f[0] + dy * cam.f[1] + dz * cam.f[2]; if (z <= 0.5) continue;
		const s = L[0] / z * cam.k * 3.2, a = L[4] * (s < MIN ? (s / MIN) * (s / MIN) : 1) * (dim && p.kind == 'spark' ? 0.5 : 1); if (a < 0.004) continue;
		out.push({pos: p.p, radius: L[0], col: [L[1], L[2], L[3]], alpha: a, min: MIN, what: p.kind}); n++;
	}
	return n;
}
/* ---------- motes: dust near a station, ice (or grit) in a ring ---------- */
const mix32 = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0 };
const cellHash = (x, y, z, s) => mix32(Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647) ^ Math.imul(s | 0, 1274126177));
/* the motes round the camera. kind: 'dust', 'ice' or 'grit'; anchor: the place they hang about (a station's or a world's
   own position: they keep their places relative to it); cam as for lamps; strength: 0 to 1 (how many and how bright: 0 far
   from the station); t: the time, for the ice's glinting; calm (Reduce flashing): the ice does not glint.
   Space is cut into cells; a cell has a mote or not, where and how big, by a hash of the cell's own numbers. */
function motes(kind, anchor, cam, strength, t, calm, out) {
	const K = PART[kind]; if (!K || !(strength > 0)) return 0;
	const rel = [cam.p[0] - anchor[0], cam.p[1] - anchor[1], cam.p[2] - anchor[2]], c0 = rel.map(v => Math.floor(v / K.cell)), far = K.cell * (K.reach + 0.5), seed = kind == 'dust' ? 11 : kind == 'ice' ? 23 : 37;
	let n = 0;
	for (let ix = -K.reach; ix <= K.reach; ix++) for (let iy = -K.reach; iy <= K.reach; iy++) for (let iz = -K.reach; iz <= K.reach; iz++) {
		const cx = c0[0] + ix, cy = c0[1] + iy, cz = c0[2] + iz, h = cellHash(cx, cy, cz, seed); if ((h & 1023) / 1024 >= K.share * strength) continue;
		const h2 = mix32(h + 1), h3 = mix32(h + 2), px = (cx + (h2 & 1023) / 1024) * K.cell, py = (cy + ((h2 >>> 10) & 1023) / 1024) * K.cell, pz = (cz + ((h2 >>> 20) & 1023) / 1024) * K.cell;
		const dx = px - rel[0], dy = py - rel[1], dz = pz - rel[2], z = dx * cam.f[0] + dy * cam.f[1] + dz * cam.f[2]; if (z <= 1) continue;
		const d = Math.hypot(dx, dy, dz); if (d >= far) continue;
		const size = lerp(K.size[0], K.size[1], ((h3 & 255) / 255) ** 2), s = size / z * cam.k * 3.2, edge = 1 - d / far;
		let a = K.alpha * edge * edge * Math.min(1, strength * 1.5) * (s < MIN ? Math.max(0.12, s / MIN) : 1);
		if (kind == 'ice' && !calm) { const ph = ((h3 >>> 8) & 1023) / 1024 * 6.2832, f = 0.5 + ((h3 >>> 18) & 255) / 255 * 1.4, g = Math.sin(t * f + ph); a *= 0.45 + 0.55 * g * g }
		if (a < 0.006) continue;
		out.push({pos: [anchor[0] + px, anchor[1] + py, anchor[2] + pz], radius: size, col: K.col, alpha: a, min: MIN, what: kind}); n++;
	}
	return n;
}
/* how strongly a station's dust shows from d metres off its centre, the station R across: all of it close, none past `near` */
const dustNear = (d, R) => Math.max(0, Math.min(1, 1 - (d - (R || 0)) / PART.dust.near));

const RiftParticles = {PART, MIN, create, exhaust, behind, burst, step, look, lamps, motes, dustNear, rng};
if (typeof module != 'undefined') module.exports = RiftParticles; else root.RiftParticles = RiftParticles;
})(typeof window != 'undefined' ? window : globalThis);
