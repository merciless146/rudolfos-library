/* ===== Rifthelm: Flashpoint: the confined places (docs/plan-flashpoint.md Part 4c, items 2 and 7) =====
   Team deathmatch's fields: built on more than one level, with doors, stairs, windows and corridors. The same calls as
   fp-field.js's open ground (groundAt, topAt, blocked, BASE...), so a battle runs on either; CLOSE says which it is.
   - What stands there is one list of boxes on a half-metre grid (and what is dug out of the ground). Each cell of the grid
     keeps its solid spans, from below to above, so floors lie over floors: the same spans stop sight, shots, feet and
     heads, and fp-hallview.js draws exactly them.
   - Feet: a body 0.6 m across and 1.8 m tall (1.3 m crouched); a step up of 0.45 m (a stair's are 0.25 m); a mantle of a
     metre from a jump; a fall from any edge.
   - The bots' way round: every place a soldier can stand, joined to its neighbours along the floor, up and down the stairs,
     through the doors, and down (never up) off the open edges. The way to a place is worked out once, from everywhere at
     once, and kept.
   - Drift Shafts, the first of the four: a mining camp on a frozen world. A crusher hall of two levels in the middle, a
     sorting shed and a bunkhouse at each end joined to it by conveyor gantries, ice tunnels under both yards with a drift
     between them under the hall, and shafts in the hall's floor to drop through. The same turned half round, so neither
     side is favoured. z > 0 is side A's end.
   - (0.11.0) The Night Market, the second: a city's covered market at night (below). A place has its own ground (snow, or paving),
     snow or none on what faces the sky, whether it is fought at night, and how much dirt it puts on a soldier (DIRT).
   - (0.12.0) The Galleries, the third: a Precursor ruin (below). A place may light its doorways' frames itself (FRAME), and a lamp
     may be a strip of light along a wall (its `strip`, in metres) rather than a fitting.
   - (0.13.0) Habitat Ring, the fourth: a colony's pressurised ring (below). A place may have stretches without air (`vacuum`: boxes
     in its plan's own x and z): there only a whole seal keeps a soldier breathing (fp-battle.js breathe).
   - (0.14.0) Corewatch Beacon, Bulwark's ground (Part 4b): not the same for two sides, but a squad's against the Rift (below). A place
     may name its anchor, its quartermaster and the Riftborn's roads (ROADS: lists of points from the tear to the anchor).
   - (0.35.0, Part 4b item 6's last) What can be broken (BREAKS: Corewatch's two gates and the wall's two weakest stretches): each a box
     of its own material in the grid, whose spans setBroken() takes out of their cells and puts back. The bots' ways are worked out
     once with every one of them broken; while one stands, the places a body would overlap it are shut (nav.shut): a way is never
     worked through them, so the ways go round until it falls. The grid changes in a battle for the first time.
   Metres; y up. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Fd = isNode ? require('./fp-field.js') : root.RiftFpField;
const GS = 0.5, K = 8, STEP = 0.45, R = 0.3, TALL = 1.8, LOW = 1.3, DEEP = -20;
/* ---------- a place from its plan ----------
   P: {id, name, hx, hz (half its size), build(b)}; b: box(material, x0, z0, x1, z1, y0, y1), dig(x0, z0, x1, z1, y0, y1),
   wall (with its openings), stairs, and both(fn): fn's pieces, and the same turned half round */
function place(P) {
	const X0 = -P.hx - 2, Z0 = -P.hz - 2, NX = Math.round((P.hx + 2) * 2 / GS), NZ = Math.round((P.hz + 2) * 2 / GS), N = NX * NZ;
	/* the spans: for cell c, n[c] of them, lo and hi and what they're made of, never overlapping */
	const n = new Uint8Array(N), lo = new Float32Array(N * K), hi = new Float32Array(N * K), mt = new Uint8Array(N * K), MATS = [];
	const matOf = m => { let i = MATS.indexOf(m); if (i < 0) { MATS.push(m); i = MATS.length - 1 } return i };
	const list = c => { const o = []; for (let i = 0; i < n[c]; i++) o.push([lo[c * K + i], hi[c * K + i], mt[c * K + i]]); return o };
	const put = (c, L) => { L.sort((a, b) => a[0] - b[0]); const o = []; for (const s of L) { const q = o[o.length - 1]; if (q && q[2] == s[2] && Math.abs(q[1] - s[0]) < 1e-4) q[1] = s[1]; else if (s[1] - s[0] > 1e-4) o.push(s) }
		if (o.length > K) throw new Error('too many levels in one place'); n[c] = o.length; o.forEach((s, i) => { lo[c * K + i] = s[0]; hi[c * K + i] = s[1]; mt[c * K + i] = s[2] }) };
	const cells = (x0, z0, x1, z1, fn) => { for (let i = Math.max(0, Math.round((x0 - X0) / GS)); i < Math.min(NX, Math.round((x1 - X0) / GS)); i++) for (let j = Math.max(0, Math.round((z0 - Z0) / GS)); j < Math.min(NZ, Math.round((z1 - Z0) / GS)); j++) fn(i * NZ + j) };
	const ground = matOf(P.ground || 'snow'); for (let c = 0; c < N; c++) put(c, [[DEEP, 0, ground]]);
	const lamps = [], openings = [], marks = [], posts = [], relays = [], BOXES = [], BREAKS = [];
	let turn = 1;
	const flip = (x0, z0, x1, z1) => turn > 0 ? [x0, z0, x1, z1] : [-x1, -z1, -x0, -z0];
	const b = {
		/* a box fills only what is still open there: what was put down first stays */
		box(m, x0, z0, x1, z1, y0, y1) { const q = flip(x0, z0, x1, z1), k = matOf(m); BOXES.push({m, x0: q[0], z0: q[1], x1: q[2], z1: q[3], y0, y1});
			cells(...q, c => { let free = [[y0, y1]]; const L = list(c); for (const s of L) free = free.flatMap(f => s[1] <= f[0] || s[0] >= f[1] ? [f] : [[f[0], s[0]], [s[1], f[1]]].filter(g => g[1] - g[0] > 1e-4)); put(c, L.concat(free.map(f => [f[0], f[1], k]))) }) },
		/* dug out: whatever was solid between y0 and y1 is gone; m: what the sides and floor of the cut are made of */
		dig(x0, z0, x1, z1, y0, y1, m) { const q = flip(x0, z0, x1, z1), k = m ? matOf(m) : -1; cells(...q, c => { const L = list(c).flatMap(s => s[1] <= y0 || s[0] >= y1 ? [s] : [[s[0], y0, s[2]], [y1, s[1], s[2]]].filter(g => g[1] - g[0] > 1e-4)); put(c, L) });
			/* the rock round the cut, half a metre into it */
			if (k >= 0) cells(q[0] - 0.5, q[1] - 0.5, q[2] + 0.5, q[3] + 0.5, c => put(c, list(c).flatMap(s => { if (s[2] != ground && MATS[s[2]] != m) return [s]; const a = Math.max(s[0], y0 - 0.5), e = Math.min(s[1], Math.min(y1 + 0.5, -0.25)); return a >= e ? [s] : [[s[0], a, s[2]], [a, e, k], [e, s[1], s[2]]].filter(g => g[1] - g[0] > 1e-4) }))) },
		/* a wall from (x0, z0) to (x1, z1), y0 to y1, with openings {a, b (along it, in the plan's own x or z), y0, y1} */
		wall(m, x0, z0, x1, z1, y0, y1, open) { const along = x1 - x0 > z1 - z0; for (const o of open || []) openings.push({along, a: turn > 0 ? o.a : -o.b, b: turn > 0 ? o.b : -o.a, y0: o.y0, y1: o.y1, t0: turn > 0 ? (along ? z0 : x0) : -(along ? z1 : x1), t1: turn > 0 ? (along ? z1 : x1) : -(along ? z0 : x0), door: o.y0 % 3.5 == 0});
			const cut = [...new Set([along ? x0 : z0, along ? x1 : z1].concat((open || []).flatMap(o => [o.a, o.b])))].sort((p, q) => p - q);
			for (let i = 0; i + 1 < cut.length; i++) { const p = cut[i], q = cut[i + 1]; let free = [[y0, y1]]; for (const o of open || []) if (o.a <= p && o.b >= q) free = free.flatMap(f => [[f[0], Math.min(f[1], o.y0)], [Math.max(f[0], o.y1), f[1]]].filter(g => g[1] - g[0] > 1e-4));
				for (const f of free) along ? b.box(m, p, z0, q, z1, f[0], f[1]) : b.box(m, x0, p, x1, q, f[0], f[1]) } },
		/* stairs: from (along z) z0 at y0 to z1 at y1, between x0 and x1, a quarter metre a step, solid below (or 'under' thick) */
		stairs(m, x0, x1, z0, z1, y0, y1, thick) { const s = Math.round(Math.abs(z1 - z0) / GS), d = Math.sign(z1 - z0); for (let i = 0; i < s; i++) { const a = z0 + d * i * GS, y = y0 + (y1 - y0) * (i + 1) / s; b.box(m, x0, Math.min(a, a + d * GS), x1, Math.max(a, a + d * GS), thick ? Math.max(y0, y - thick) : y0, y) } },
		/* a ramp cut down into the ground, from z0 (the surface) to z1 (y1) */
		ramp(m, x0, x1, z0, z1, y1) { const s = Math.round(Math.abs(z1 - z0) / GS), d = Math.sign(z1 - z0); for (let i = 0; i < s; i++) { const a = z0 + d * i * GS, y = y1 * (i + 1) / s; b.dig(x0, Math.min(a, a + d * GS), x1, Math.max(a, a + d * GS), y, 0.01, m) } },
		lamp(x, y, z, o) { lamps.push(Object.assign({x: x * turn, y, z: z * turn, col: [1, 0.82, 0.58], k: 1, along: 'x'}, o)) },
		/* paint on a floor: hazard stripes round a drop, a side's arrow */
		mark(kind, x0, z0, x1, z1, y) { const q = flip(x0, z0, x1, z1); marks.push({kind, x0: q[0], z0: q[1], x1: q[2], z1: q[3], y}) },
		post(x, z, y) { posts.push({x: (x + 0.1) * turn, z: (z + 0.1) * turn, y: y || 0}) },
		/* (0.35.0) a box that can be broken in a battle (o: {hp, road (the road it closes), y0 of what stays over it}): its material its own */
		breakable(id, kind, m, x0, z0, x1, z1, y0, y1, o) { const q = flip(x0, z0, x1, z1); b.box(m, x0, z0, x1, z1, y0, y1); BREAKS.push(Object.assign({id, kind, m, x0: q[0], z0: q[1], x1: q[2], z1: q[3], y0, y1, broken: false}, o || {})) },
		relay(x, z, side) { relays.push({x: x * turn, z: z * turn, y: 0, side: side || (turn > 0 ? 'A' : 'B')}) },   /* (0.14.0: a side named, where a place has no halves) */
		both(fn) { turn = 1; fn(b); turn = -1; fn(b); turn = 1 }};
	P.build(b);
	/* (0.35.0) what can be broken: its cells and its spans in them, kept to put back; taken out while the ways are worked out */
	for (const br of BREAKS) { const k = matOf(br.m); br.cells = []; br.spans = []; cells(br.x0, br.z0, br.x1, br.z1, c => { br.cells.push(c); for (const s of list(c)) if (s[2] == k && s[0] >= br.y0 - 1e-4 && s[1] <= br.y1 + 1e-4) br.spans.push([c, s[0], s[1], k]) }) }
	const cut = (br, on) => { const k = matOf(br.m); for (const c of br.cells) { const L = list(c).filter(s => !(s[2] == k && s[0] >= br.y0 - 1e-4 && s[1] <= br.y1 + 1e-4)); if (on) for (const s of br.spans) if (s[0] == c) L.push([s[1], s[2], s[3]]); put(c, L) } };
	for (const br of BREAKS) cut(br, false);
	/* ---------- looking things up ---------- */
	const cell = (x, z) => { const i = Math.floor((x - X0) / GS), j = Math.floor((z - Z0) / GS); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : i * NZ + j };
	const solid = (x, y, z) => { const c = cell(x, z); if (c < 0) return true; for (let i = c * K, e = i + n[c]; i < e; i++) if (y > lo[i] && y < hi[i]) return true; return false };
	/* the cells a body's feet are over */
	const over = (x, z, fn, r) => { r = r == null ? R : r; const i0 = Math.floor((x - r - X0) / GS), i1 = Math.floor((x + r - X0) / GS), j0 = Math.floor((z - r - Z0) / GS), j1 = Math.floor((z + r - Z0) / GS);
		for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (fn(i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : i * NZ + j) === false) return false; return true };
	/* whether a body with its feet at y fits there: nothing solid between a step's height and its head */
	const fits = (x, z, y, tall) => over(x, z, c => { if (c < 0) return false; const a = y + STEP, e = y + (tall || TALL); for (let i = c * K, m = i + n[c]; i < m; i++) if (hi[i] > a + 1e-4 && lo[i] < e) return false; return true });
	/* the floor under feet at about y: the highest top no more than a step above them */
	const floorAt = (x, z, y) => { let f = DEEP; over(x, z, c => { if (c < 0) return true; for (let i = c * K, m = i + n[c]; i < m; i++) if (hi[i] <= y + STEP + 1e-4 && hi[i] > f) f = hi[i]; return true }); return f };
	const topIn = (c, y) => { let f = DEEP; if (c >= 0) for (let i = c * K, m = i + n[c]; i < m; i++) if (hi[i] <= y && hi[i] > f) f = hi[i]; return f };
	const groundAt = (x, z, y) => topIn(cell(x, z), y == null ? 0.5 : y + STEP);
	const topAt = (x, z, y) => { const c = cell(x, z); if (c < 0) return 50; return y == null ? hi[c * K + n[c] - 1] : topIn(c, y) };
	/* open sky over a point */
	const open = (x, y, z) => { const c = cell(x, z); return c >= 0 && hi[c * K + n[c] - 1] <= y + 0.3 };
	/* a line from a to b: the first place it meets anything solid ({x, y, z, k}), or null; cell by cell, exactly */
	function blocked(ax, ay, az, bx, by, bz) {
		const dx = bx - ax, dy = by - ay, dz = bz - az; let i = Math.floor((ax - X0) / GS), j = Math.floor((az - Z0) / GS), t = 0;
		const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ti = dx ? GS / Math.abs(dx) : Infinity, tj = dz ? GS / Math.abs(dz) : Infinity;
		let ni = dx ? ((i + (dx > 0 ? 1 : 0)) * GS + X0 - ax) / dx : Infinity, nj = dz ? ((j + (dz > 0 ? 1 : 0)) * GS + Z0 - az) / dz : Infinity;
		for (;;) { const e = Math.min(1, ni, nj);
			if (i < 0 || j < 0 || i >= NX || j >= NZ) return {x: ax + dx * t, y: ay + dy * t, z: az + dz * t, k: t};
			const c = i * NZ + j, y0 = ay + dy * t, y1 = ay + dy * e; let hit = Infinity;
			for (let s = c * K, m = s + n[c]; s < m; s++) { const l = lo[s], h = hi[s]; if (y0 > l && y0 < h) { hit = t; break } if (y0 >= h && y1 < h) hit = Math.min(hit, (h - ay) / dy); else if (y0 <= l && y1 > l) hit = Math.min(hit, (l - ay) / dy) }
			if (hit < Infinity) return {x: ax + dx * hit, y: ay + dy * hit, z: az + dz * hit, k: hit};
			if (e >= 1) return null; t = e; if (ni <= nj) { i += si; ni += ti } else { j += sj; nj += tj } } }
	/* ---------- a body moved ----------
	   by (dx, dz) with its own rise or fall (u.vy, u.onGround): kept out of what's solid, up and down steps, off edges; while in
	   the air, up onto what's within a metre of its feet. What happened: 'mantle', 'land' or null */
	function move(u, dx, dz, dt, g, mantle) {
		const tall = u.crouch ? LOW : TALL; let what = null;
		for (const [ax, az] of [[dx, 0], [0, dz]]) { if (!ax && !az) continue; const x = u.x + ax, z = u.z + az;
			if (fits(x, z, u.y, tall) && (!u.onGround || fits(x, z, Math.max(u.y, floorAt(x, z, u.y)), tall))) { u.x = x; u.z = z; continue }
			if (mantle && !u.onGround) { let top = -99; over(x, z, c => { const f = topIn(c, u.y + 1); if (f > top) top = f; return true }); if (top > u.y + STEP && fits(x, z, top, tall)) { u.x = x; u.z = z; u.y = top; u.vy = 0; u.onGround = true; what = 'mantle'; continue } }
			if (ax) u.vx = 0; else u.vz = 0 }
		const f = floorAt(u.x, u.z, u.y);
		if (u.onGround && u.vy <= 0 && u.y - f <= STEP + 0.05) { u.y = f; u.vy = 0; return what }
		if (u.vy > 0 && !over(u.x, u.z, c => { for (let i = c * K, m = i + n[c]; c >= 0 && i < m; i++) if (lo[i] >= u.y + 1 && lo[i] < u.y + tall + u.vy * dt) return false; return true })) u.vy = 0;   /* (a head under a ceiling) */
		u.onGround = false; u.vy -= g * dt; u.y += u.vy * dt;
		if (u.y <= f) { if (u.vy < -6) what = 'land'; u.y = f; u.vy = 0; u.onGround = true;
			/* (0.14.0) landed overlapping something beside it (a fall down a stair's open side): out to the nearest place it fits, within 0.4 m */
			if (!fits(u.x, u.z, u.y, tall)) for (let r = 0.1; r <= 0.41; r += 0.1) { let done = false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = u.x + Math.cos(a) * r, z = u.z + Math.sin(a) * r; if (fits(x, z, u.y, tall) && Math.abs(floorAt(x, z, u.y) - u.y) < 0.05) { u.x = x; u.z = z; done = true; break } } if (done) break } }
		return what }
	/* pushed a little by somebody else: only where there's room */
	const nudge = (u, x, z) => { if (fits(x, z, u.y, u.crouch ? LOW : TALL)) { u.x = x; u.z = z } };
	/* ---------- where a soldier can stand, and how to get from one place to another ---------- */
	const at = new Map(), nx = [], ny = [], nz = [], near = [];
	const key = (c, y) => c * 64 + Math.round((y + 8) * 4);
	for (let i = 1; i < NX - 1; i++) for (let j = 1; j < NZ - 1; j++) { const c = i * NZ + j, x = X0 + (i + 0.5) * GS, z = Z0 + (j + 0.5) * GS; for (let s = 0; s < n[c]; s++) { const y = hi[c * K + s]; if (y > 5 || y < -6 || !fits(x, z, y)) continue; at.set(key(c, y), nx.length); nx.push(x); ny.push(y); nz.push(z) } }
	const M = nx.length, side8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
	/* the place to stand in cell (i, j) nearest to height y, within a step of it */
	const stand = (i, j, y, down) => { if (i < 0 || j < 0 || i >= NX || j >= NZ) return -1; const c = i * NZ + j; let best = -1, bd = 1e9; for (let s = 0; s < n[c]; s++) { const h = hi[c * K + s], d = Math.abs(h - y); if (down ? h >= y - STEP || y - h > 5 : d > STEP) continue; if (d < bd) { const q = at.get(key(c, h)); if (q != null) { bd = d; best = q } } } return best };
	const to = new Int32Array(M * 8).fill(-1), drops = [];
	for (let q = 0; q < M; q++) { const i = Math.floor((nx[q] - X0) / GS), j = Math.floor((nz[q] - Z0) / GS), y = ny[q];
		side8.forEach(([a, e], d) => { const s = stand(i + a, j + e, y); if (s < 0) { if (d < 4 && fits(nx[q] + a * GS, nz[q] + e * GS, y) && fits(nx[q] + 2 * a * GS, nz[q] + 2 * e * GS, y) && floorAt(nx[q] + 2 * a * GS, nz[q] + 2 * e * GS, y) < y - STEP) { const f = stand(i + 2 * a, j + 2 * e, y, true); if (f >= 0) drops.push([q, f]) } return }
			if (d > 3 && (stand(i + a, j, y) < 0 || stand(i, j + e, y) < 0)) return; to[q * 8 + d] = s }) }
	/* a place by a wall costs a little more, so they don't scrape along it */
	const edge = new Uint8Array(M); for (let q = 0; q < M; q++) { let k = 0; for (let d = 0; d < 8; d++) if (to[q * 8 + d] < 0) k++; edge[q] = k ? 1 : 0 }
	/* only what can be reached from the relays */
	/* (who leads to each place, and at what cost, in twentieths of a metre: packed, for wayTo) */
	const bn = new Int32Array(M + 1); const each = fn => { for (let q = 0; q < M; q++) for (let d = 0; d < 8; d++) { const s = to[q * 8 + d]; if (s >= 0) fn(q, s, (d < 4 ? 10 : 14) + (edge[s] ? (d < 4 ? 5 : 7) : 0)) } for (const [q, s] of drops) fn(q, s, 50) };
	each((q, s) => bn[s + 1]++); for (let q = 0; q < M; q++) bn[q + 1] += bn[q]; const bq = new Int32Array(bn[M]), bw = new Uint8Array(bn[M]), bf = bn.slice(); each((q, s, w) => { bq[bf[s]] = q; bw[bf[s]++] = w });
	const dropTo = {}; for (const [q, s] of drops) (dropTo[q] = dropTo[q] || []).push(s);
	const reach = new Uint8Array(M);
	/* the nearest place to stand to a point (the same level first) */
	function nodeAt(x, z, y, any) { const i0 = Math.floor((x - X0) / GS), j0 = Math.floor((z - Z0) / GS); let best = -1, bd = 1e9; for (let r = 0; r < 12 && (best < 0 || r < 3); r++) for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) != r || i < 0 || j < 0 || i >= NX || j >= NZ) continue; const c = i * NZ + j; for (let s = 0; s < n[c]; s++) { const q = at.get(key(c, hi[c * K + s])); if (q == null || (!any && !reach[q])) continue; const d = Math.hypot(nx[q] - x, nz[q] - z) + Math.abs(ny[q] - y) * 4; if (d < bd) { bd = d; best = q } } } return best }
	{ const q0 = relays.map(r => nodeAt(r.x + (r.side == 'A' ? 1.6 : -1.6), r.z, 0, true)).filter(q => q >= 0), st = q0.slice(); for (const q of st) reach[q] = 1; while (st.length) { const q = st.pop(); for (let d = 0; d < 8; d++) { const s = to[q * 8 + d]; if (s >= 0 && !reach[s]) { reach[s] = 1; st.push(s) } } for (const s of dropTo[q] || []) if (!reach[s]) { reach[s] = 1; st.push(s) } } }
	/* how far every place is from a goal, along the way there, in metres (kept: the last 240 goals). Worked outwards from the goal
	   in rings of a twentieth of a metre, no step being longer than 50 of them */
	const ways = new Map(), FAR = 1e9, rings = Array.from({length: 64}, () => []), shut = new Uint8Array(M);   /* (0.35.0: shut, places a standing breakable overlaps) */
	function wayTo(g) { let D = ways.get(g); if (D) { ways.delete(g); ways.set(g, D); return D }
		D = new Float32Array(M).fill(FAR); D[g] = 0; rings[0].push(g); let left = 1;
		for (let r = 0; left > 0; r++) { const L = rings[r & 63]; for (let i = 0; i < L.length; i++) { const q = L[i]; left--; if (D[q] != r || (shut[q] && q != g)) continue; for (let k = bn[q], e = bn[q + 1]; k < e; k++) { const p = bq[k], d = r + bw[k]; if (d < D[p]) { D[p] = d; rings[d & 63].push(p); left++ } } } L.length = 0 }
		for (let q = 0; q < M; q++) if (D[q] < FAR) D[q] /= 20;
		ways.set(g, D); if (ways.size > 240) ways.delete(ways.keys().next().value); return D }
	const nextOf = (D, q) => { let b2 = -1, d = D[q]; const sq = shut[q]; for (let k = 0; k < 8; k++) { const s = to[q * 8 + k]; if (s >= 0 && D[s] < d && (sq || !shut[s])) { d = D[s]; b2 = s } } for (const s of dropTo[q] || []) if ((sq || !shut[s]) && (D[s] + 2.5 < d + 0.01 || (b2 < 0 && D[s] < d))) { d = D[s]; b2 = s } return b2 };
	/* a straight walk from one point to another along the floor, with no drop deeper than a step */
	function walkable(x, z, y, x1, z1) { const d = Math.hypot(x1 - x, z1 - z), m = Math.ceil(d / 0.25); for (let i = 1; i <= m; i++) { const a = x + (x1 - x) * i / m, e = z + (z1 - z) * i / m; if (!fits(a, e, y)) return null; const f = floorAt(a, e, y); if (y - f > STEP) return null; y = f } return y }
	/* the point to walk to next on the way to g from (x, z, y): as far along the way as a straight walk goes (a drop: over the
	   edge). {x, z, y, left (metres still to go)}, or null when there's no way */
	function steer(x, z, y, g) { const D = wayTo(g); let q = nodeAt(x, z, y); if (q < 0 || D[q] > 1e8) return null; const left = D[q]; let last = q; if (Math.hypot(nx[q] - x, nz[q] - z) > 0.75 || walkable(x, z, y, nx[q], nz[q]) == null) return {x: nx[q], z: nz[q], y: ny[q], left};
		const path = []; for (let i = 0; i < 16; i++) { const s = nextOf(D, q); if (s < 0) break; if (ny[q] - ny[s] > STEP) { if (i == 0 || Math.hypot(nx[q] - x, nz[q] - z) < 0.5) return {x: nx[s], z: nz[s], y: ny[s], left, drop: true}; break } q = s; path.push(q) }
		for (let i = path.length - 1; i >= 0; i = i > 3 ? Math.floor(i * 0.6) : i - 1) if (i == 0 || walkable(x, z, y, nx[path[i]], nz[path[i]]) != null) { last = path[i]; break }
		return {x: nx[last], z: nz[last], y: ny[last], left} }
	/* the relays, and where clones come in round each: places within 11 m of it on foot, on its level */
	relays.forEach((r, i) => { r.i = i; const s = r.side == 'A' ? 1 : -1, g = nodeAt(r.x + 1.6 * s, r.z + 0.1 * s, 0), D = wayTo(g); r.node = g; r.near = []; for (let q = 0; q < M; q++) if (D[q] < 11 && Math.abs(ny[q]) < 0.3 && Math.hypot(nx[q] - r.x, nz[q] - r.z) > 2 && !edge[q]) r.near.push(q) });
	/* the posts the bots patrol between, each with what kind of place it is */
	const POSTS = posts.map(p => { const q = nodeAt(p.x, p.z, p.y); return {x: nx[q], z: nz[q], y: ny[q], node: q, level: ny[q] < -1 ? 'under' : ny[q] > 2 ? 'up' : P.inside(nx[q], nz[q]) ? 'in' : 'yard'} }).filter(p => p.node >= 0);
	/* a doorway or a passage under 2.6 m wide, or a stair: where a heavy frame is slower (item 4) */
	const tight = (x, z, y) => { const q = nodeAt(x, z, y); if (q < 0) return false; if (edge[q] && Math.abs(ny[q] * 2 - Math.round(ny[q] * 2)) > 0.01) return true; const w = (a, e) => { let k = 0; for (const s of [1, -1]) for (let d = 1; d <= 6; d++) { if (!fits(nx[q] + a * s * d * GS, nz[q] + e * s * d * GS, ny[q])) break; k++ } return k }; return Math.min(w(1, 0), w(0, 1)) <= 3 };
	const mid = s => { const r = relays.filter(q => q.side == s); return {x: r.reduce((a, q) => a + q.x, 0) / r.length, z: r.reduce((a, q) => a + q.z, 0) / r.length} };
	/* (0.13.0) where there's no air: the plan's boxes, and the same turned half round */
	const VAC = (P.vacuum || []).flatMap(q => [q, [-q[2], -q[3], -q[0], -q[1]]]);
	const vacuum = (x, y, z) => VAC.some(q => x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3]);
	/* (0.35.0) each breakable's places to stand that a body would overlap while it stands; then put back, standing */
	for (const br of BREAKS) { const set = new Set(br.cells), nodes = []; for (let q = 0; q < M; q++) { if (nx[q] < br.x0 - 1 || nx[q] > br.x1 + 1 || nz[q] < br.z0 - 1 || nz[q] > br.z1 + 1 || ny[q] >= br.y1 || ny[q] + TALL <= br.y0) continue; if (!over(nx[q], nz[q], c => !set.has(c))) nodes.push(q) }
		br.nodes = Int32Array.from(nodes); cut(br, true); for (const q of nodes) shut[q]++ }
	/* broken (its spans out of the grid, its places open) or standing again */
	function setBroken(id, on) { const br = BREAKS.find(x => x.id == id); if (!br || br.broken == !!on) return false; br.broken = !!on; cut(br, !on); for (const q of br.nodes) shut[q] += on ? -1 : 1; ways.clear(); return true }
	return {BREAKS, setBroken, id: P.id, name: P.name, CLOSE: true, ROADS: P.roads || null, ANCHOR: P.anchor || null, QM: P.qm || null, VACUUM: VAC, vacuum, GROUND: P.ground || 'snow', SNOW: P.snow !== false, NIGHT: !!P.night, DIRT: P.dirt == null ? 1 : P.dirt, FRAME: P.frame || null, GS, STEP, HALF: Math.max(P.hx, P.hz), HX: P.hx, HZ: P.hz, RING: 0, BASE: {A: mid('A'), B: mid('B')}, OBST: [], COVER: [], BOXES, LAMPS: lamps, MARKS: marks, OPENINGS: openings, RELAYS: relays, POSTS, rng: Fd.rng,
		grid: {X0, Z0, NX, NZ, K, n, lo, hi, mt, MATS}, cell, solid, fits, floorAt, groundAt, topAt, height: (x, z) => groundAt(x, z), open, blocked, move, nudge, clearOf() {}, tight,
		nav: {n: M, x: nx, y: ny, z: nz, to, edge, reach, drops, nodeAt, wayTo, steer, walkable, shut}};
}
/* ---------- Drift Shafts ---------- */
const SHAFTS = {id: 'shafts', name: 'Drift Shafts', hx: 32, hz: 42,
	inside: (x, z) => Math.abs(x) < 13 && Math.abs(z) < 14 || [1, -1].some(s => x * s > 3 && x * s < 17 && z * s > 20 && z * s < 31 || x * s > -14 && x * s < -4 && z * s > 20 && z * s < 28 || x * s > -22 && x * s < -17 && z * s > 6 && z * s < 11),
	build(b) {
		const door = (a, w, y) => ({a, b: a + w, y0: y || 0, y1: (y || 0) + 2.5}), win = (a, w, y) => ({a, b: a + w, y0: (y || 0) + 1.25, y1: (y || 0) + 2.25});
		/* the ice tunnels, under the yards: each bends at the drift chamber in its middle; the drift between them runs under the
		   hall, with a shaft down into it on each side of the crusher */
		b.both(b => {
			b.dig(20, 5, 23, 20, -4, -1, 'ice'); b.dig(18.5, -5, 27.5, 5, -4, -1, 'ice'); b.dig(24, -20, 27, -5, -4, -1, 'ice');
			b.ramp('ice', 20, 23, 28, 20, -4); b.ramp('ice', 24, 27, -28, -20, -4);
			b.dig(0, -1.5, 18.5, 1.5, -4, -1, 'ice');
			b.dig(4, -1.5, 6.5, 1.5, -1.5, 0.01);
			b.box('rock', 22, -1, 24, 1, -4, -1); b.box('crate', 19, 3, 20.5, 4.5, -4, -2.75); b.box('crate', 25.5, -4.5, 27, -3, -4, -2.75); b.box('rock', 24, -12.5, 25, -11.5, -4, -1); b.box('rock', 22, 12, 23, 13, -4, -1); b.box('crate', 10.5, 0.5, 11.5, 1.5, -4, -2.75);
			for (const [x, z] of [[21.5, 17], [21.5, 10], [25.5, -10], [25.5, -16.5], [20.5, 0], [25.5, 2.5], [13, 0], [5.25, 0]]) b.lamp(x, -1, z, {col: [0.62, 0.85, 1], k: 0.75, along: 'z'}) });
		/* the crusher hall: 26 by 28 m, a walkway all round at 3.5 m with a bridge over the crusher */
		b.box('machine', -3, -2, 3, 2, 0, 3.25); b.box('deck', -9.5, -1, 9.5, 1, 3.25, 3.5);
		b.both(b => {
			b.wall('metal', -13, 13.5, 13, 14, 0, 8, [door(-9, 2), door(4, 2.5), door(8.5, 2, 3.5), door(-10, 2, 3.5), win(-4, 3, 0), win(-4, 4, 3.5), {a: 1, b: 5, y0: 4.75, y1: 5.75}]);
			b.wall('metal', 12.5, -13.5, 13, 13.5, 0, 8, [door(3, 2), door(-11, 2), win(-6, 3, 0), win(6.5, 3, 0), win(-9, 4, 3.5), win(4, 4, 3.5)]);
			b.box('deck', -12.5, 10.5, 12.5, 13.5, 3.25, 3.5); b.box('deck', 9.5, -10.5, 12.5, 10.5, 3.25, 3.5);
			/* its rail, chest high, open at the bridge, at the stairs' head and where one can drop */
			b.box('rail', -8, 10.5, -1, 11, 3.5, 4.5); b.box('rail', 1.5, 10.5, 9.5, 11, 3.5, 4.5); b.box('rail', 9.5, 3, 10, 10.5, 3.5, 4.5); b.box('rail', 9.5, -10.5, 10, -4, 3.5, 4.5);
			b.stairs('deck', 7.5, 9.5, -9, -2, 0, 3.5); b.box('deck', 7.5, -2, 9.5, -1, 0, 3.5);
			b.box('crate', 4, 6, 6, 8, 0, 1.25); b.box('crate', -6.5, 4.5, -5, 7, 0, 1.25); b.box('crate', -2, 6.5, 0, 8, 0, 1.25); b.box('hopper', -12.5, 4, -10.5, 7.5, 0, 2.75); b.box('crate', 10.5, 7, 12, 8.5, 3.5, 4.75); b.box('crate', -3, 12, -1.5, 13.5, 3.5, 4.75);
			b.box('pillar', 9, 9.5, 9.5, 10.5, 0, 3.25); b.box('pillar', -9.5, 9.5, -9, 10.5, 0, 3.25);
			b.mark('hazard', 3.5, -2, 7, 2, 0);
			for (const [x, y, z] of [[0, 8, 7], [8, 8, 7], [-8, 8, 7]]) b.lamp(x, y, z, {k: 2.1}); for (const [x, z] of [[11, 0.5], [11, 8], [0, 12], [-7, 12]]) b.lamp(x, 3.25, z, {k: 0.9}); });
		b.box('roof', -13.5, -14.5, 13.5, 14.5, 8, 8.5);
		b.both(b => {
			/* the sorting shed, two floors, its stairs along the east wall; its conveyor gantry to the hall */
			b.wall('metal', 3, 30.5, 17, 31, 0, 7, [door(5, 2), win(9, 3), win(5, 3, 3.5), win(10, 4, 3.5)]); b.wall('metal', 3, 20, 17, 20.5, 0, 7, [door(12, 2), win(5, 3), door(8.5, 2, 3.5), win(4, 3, 3.5), win(12, 3, 3.5)]);
			b.wall('metal', 3, 20.5, 3.5, 30.5, 0, 7, [door(24, 2), win(27, 2, 3.5), win(21.5, 2, 3.5)]); b.wall('metal', 16.5, 20.5, 17, 30.5, 0, 7, [door(20.5, 1.5), win(24, 3, 3.5)]);
			b.box('deck', 3.5, 20.5, 14.5, 30.5, 3.25, 3.5); b.box('deck', 14.5, 20.5, 16.5, 22, 3.25, 3.5); b.stairs('deck', 14.5, 16.5, 29, 22, 0, 3.5); b.box('roof', 2.5, 19.5, 17.5, 31.5, 7, 7.5);
			b.box('rail', 14, 24, 14.5, 30.5, 3.5, 4.5); b.box('hopper', 8, 23.5, 11, 25.5, 0, 2.5); b.box('crate', 10, 27, 12, 28.5, 0, 1.25); b.box('crate', 4.5, 21.5, 6, 23, 0, 1.25); b.box('crate', 6, 26, 8, 27.5, 3.5, 4.75); b.box('hopper', 10.5, 23, 12.5, 25.5, 3.5, 5.75);
			b.box('deck', 8, 14, 11, 20, 3.25, 3.5); b.box('rail', 8, 14, 8.5, 20, 3.5, 4.75); b.box('rail', 10.5, 14, 11, 20, 3.5, 4.75); b.box('roof', 7.5, 14.5, 11.5, 19.5, 6.25, 6.5); for (const z of [14, 16.5, 19.5]) for (const x of [8, 10.5]) b.box('pillar', x, z, x + 0.5, z + 0.5, 4.75, 6.25); for (const x of [8, 10.5]) b.box('pillar', x, 16.5, x + 0.5, 17, 0, 3.25);
			for (const [x, z] of [[6, 25.5], [13, 25.5]]) { b.lamp(x, 3.25, z, {k: 1}); b.lamp(x, 7, z, {k: 1.3}) } b.lamp(9.5, 6.25, 17, {k: 0.8, along: 'z'});
			/* the bunkhouse, one floor; stairs outside to its roof, and the open gantry from there to the hall */
			b.wall('metal', -14, 27.5, -4, 28, 0, 3.25, [door(-10, 2), win(-13, 2), win(-7, 2)]); b.wall('metal', -14, 20, -4, 20.5, 0, 3.25, [door(-7.5, 2), win(-12, 3)]); b.wall('metal', -14, 20.5, -13.5, 27.5, 0, 3.25, []); b.wall('metal', -4.5, 20.5, -4, 27.5, 0, 3.25, [door(23, 2)]);
			b.box('roof', -14, 20, -4, 28, 3.25, 3.5); b.stairs('deck', -16, -14, 28, 21, 0, 3.5); b.box('deck', -16, 20, -14, 21, 0, 3.5); b.box('rail', -14, 27.5, -6, 28, 3.5, 4.5); b.box('rail', -4.5, 20, -4, 26, 3.5, 4.5); b.box('rail', -8, 20, -4.5, 20.5, 3.5, 4.5); b.box('rail', -14, 20, -10, 20.5, 3.5, 4.5); b.box('hopper', -12, 23, -10, 25, 3.5, 5);
			b.wall('panel', -9.5, 20.5, -9, 25.5, 0, 3.25, []); b.box('crate', -13.5, 25, -12, 27, 0, 1.25); b.box('crate', -6.5, 25.5, -4.5, 27.5, 0, 1.25); b.box('crate', -13, 21, -11.5, 22, 0, 1.25);
			b.box('deck', -10.5, 14, -7.5, 20, 3.25, 3.5); b.box('rail', -10.5, 14, -10, 20, 3.5, 4.5); b.box('rail', -8, 14, -7.5, 16, 3.5, 4.5); b.box('rail', -8, 18, -7.5, 20, 3.5, 4.5); for (const x of [-10.5, -8]) b.box('pillar', x, 16.5, x + 0.5, 17, 0, 3.25);
			for (const [x, z] of [[-11.5, 24], [-6.5, 23.5]]) b.lamp(x, 3.25, z, {k: 0.9});
			/* the pump house */
			b.wall('metal', -22, 10.5, -17, 11, 0, 3, [door(-20.5, 2)]); b.wall('metal', -22, 6, -17, 6.5, 0, 3, [door(-19.5, 2)]); b.wall('metal', -22, 6.5, -21.5, 10.5, 0, 3, [win(7.5, 2)]); b.wall('metal', -17.5, 6.5, -17, 10.5, 0, 3, [win(7.5, 2)]); b.box('roof', -22.5, 5.5, -16.5, 11.5, 3, 3.5); b.lamp(-19.5, 3, 8.5, {k: 0.9});
			/* the yards: containers, crates and ice */
			b.box('contain', 15, 8, 17.5, 14, 0, 2.5); b.box('contain2', 27, 3, 29.5, 9, 0, 2.5); b.box('crate', 18.5, 15.5, 20, 17, 0, 1.25); b.box('ice', 29, 15, 32, 18.5, 0, 3); b.box('crate', 24.5, 10.5, 26.5, 12, 0, 1.25); b.box('crate', 14.5, 3, 16, 4, 0, 1.25); b.box('crate', 20, 2, 22, 3.5, 0, 1.25); b.box('contain', 25, 21, 31, 23.5, 0, 2.5); b.box('crate', 18, 24, 19, 26, 0, 1.25);
			b.box('contain2', -31, 2, -28.5, 8, 0, 2.5); b.box('contain', -26, 14, -20, 16.5, 0, 2.5); b.box('crate', -16, 12.5, -14.5, 14, 0, 1.25); b.box('crate', -27, 9.5, -25.5, 11.5, 0, 1.25); b.box('ice', -32, 18, -29, 22, 0, 3.5); b.box('crate', -19, 1, -17, 2.5, 0, 1.25); b.box('crate', -21, 21, -19, 22.5, 0, 1.25); b.box('crate', -15.5, 17, -13.5, 18, 0, 1.25);
			b.box('hopper', -1.5, 23, 1.5, 25, 0, 2.5); b.box('crate', -3, 16, -1, 17.5, 0, 1.25); b.box('crate', 1.5, 28, 3, 29.5, 0, 1.25); b.box('crate', 4.5, 16, 6, 17.5, 0, 1.25);
			/* the tunnels' mouths: kerbs beside the ramps */
			b.box('kerb', 19.5, 20, 20, 27, 0, 1); b.box('kerb', 23, 20, 23.5, 27, 0, 1); b.box('kerb', 19.5, 19.5, 23.5, 20, 0, 1.25); b.box('kerb', -24, 20, -23.5, 27, 0, 1); b.box('kerb', -27.5, 20, -27, 27, 0, 1); b.box('kerb', -27.5, 19.5, -23.5, 20, 0, 1.25);
			/* the landing yard behind it all: three relays, screened from the front */
			b.box('contain2', -24, 31.5, -18, 34, 0, 2.5); b.box('contain', -5, 32.5, 1, 35, 0, 2.5); b.box('contain2', 10, 33.5, 16, 36, 0, 2.5); b.box('contain', 22, 31, 28, 33.5, 0, 2.5); b.box('crate', -13, 33, -11, 34.5, 0, 1.25); b.box('crate', 5, 35, 6.5, 36.5, 0, 1.25); b.box('ice', -32, 30, -29.5, 35, 0, 3); b.box('ice', 29.5, 35, 32, 42, 0, 4);
			for (const x of [-21, -2, 19]) { b.relay(x, 38.5); b.box('relay', x - 1, 37.5, x + 1, 39.5, 0, 0.5); b.box('relay', x - 0.5, 38, x + 0.5, 39, 0.5, 3.5) }
			for (const [x, z] of [[-13, 36], [8, 37.5], [25, 27.5], [-19, 18.5], [19, 6], [1, 18.5], [-28.5, 27]]) { b.box('pole', x, z, x + 0.5, z + 0.5, 0, 5.5); b.lamp(x + 0.25, 5.5, z + 0.25, {k: 2.6, pole: true}) }
			for (const p of [[0, 11.5], [-6, 2.5], [7, 11], [3, 4.5], [-11.5, 10], [11, 11.7, 3.5], [11, 5, 3.5], [3, 0, 3.5], [-9, 12, 3.5], [9, 28.5, 3.5], [6, 22, 3.5], [-8, 24, 3.5], [9.5, 17, 3.5], [-9, 17, 3.5], [18.5, 12], [30, 12], [24, 14.5], [14.2, 6], [25, 26.5], [29, 19.8], [18.3, 22],
				[-19.5, 8.5], [-28, 13], [-15, 5], [-24.5, 6], [-18.5, 19], [-28, 25], [-18, 28], [21.5, 14, -4], [20, -3, -4], [26, 3, -4], [13, 0, -4], [25.5, -14, -4], [-2.5, 20], [2, 21], [-2, 29.5], [5, 25.5], [12.5, 22], [-7, 22.5], [-11, 26], [-8, 31], [8, 32]]) b.post(...p) });
		/* the cliffs round it, uneven, the same turned half round */
		const r = Fd.rng(77), cut = (q, h) => b.both(b => b.box('rock', ...q, 0, h));
		for (let x = -34; x < 34; x += 2) cut([x, 42, x + 2, 44], 8 + Math.round(r() * 8) / 2); for (let z = -44; z < 44; z += 2) cut([32, z, 34, z + 2], 8 + Math.round(r() * 8) / 2);
		for (let x = -30; x < 30; x += 3) if (r() < 0.5) cut([x, 41, x + 2, 42], 3 + Math.round(r() * 8) / 2); for (let z = -40; z < 40; z += 3) if (r() < 0.5) cut([31, z, 32, z + 2], 3 + Math.round(r() * 8) / 2);
	}};
/* ---------- Night Market (0.11.0) ----------
   A city's covered market at night: the market hall in the middle (stalls on its floor, a gallery along each long side with
   stairs up to it, a cellar under it with hatches in the floor and a ramp down from each plaza), alleys either side of it and a
   row of shops beyond each alley whose roofs are walked on (a footbridge from the gallery, stairs from the street), the streets
   along the edges, a plaza of stalls under awnings at each end, and a row of two-storey houses across each end with an archway
   through them, screening the relays behind. Paved, wet and lit: string lights, lanterns, signs, street lamps. The same turned
   half round; z > 0 is side A's end. */
const MARKET = {id: 'market', name: 'Night Market', hx: 30, hz: 40, ground: 'paving', snow: false, night: true, dirt: 0.5,
	inside: (x, z) => { const ax = Math.abs(x), az = Math.abs(z); return ax < 10 && az < 12 || ax > 14.5 && ax < 19.5 && az < 9.5 || ax < 19.5 && az > 24.5 && az < 29.5 },
	build(b) {
		const door = (a, w, y) => ({a, b: a + w, y0: y || 0, y1: (y || 0) + 2.5}), win = (a, w, y) => ({a, b: a + w, y0: (y || 0) + 1.25, y1: (y || 0) + 2.25});
		const WARM = [1, 0.74, 0.46], PINK = [1, 0.36, 0.72], CYAN = [0.36, 0.88, 1], GREEN = [0.5, 1, 0.55];
		/* the cellar under the hall, its floor a slab; a ramp down to it from each plaza, and a hatch in the floor each side */
		b.dig(-6, -8, 6, 8, -3.5, 0.01, 'concrete');
		b.both(b => { b.ramp('concrete', 3.5, 6.5, 19, 13, -3.5); b.dig(3.5, 8, 6.5, 13, -3.5, -1, 'concrete') });
		b.box('concrete', -6, -8, 6, 8, -0.25, 0);
		b.both(b => {
			b.dig(2.5, -7, 4.5, -4.5, -0.3, 0.01); b.mark('hazard', 2, -7.5, 4.5, -4, 0);
			b.box('concrete', 2.5, 2.5, 3.5, 3.5, -3.5, -0.25); b.box('concrete', -3.5, 2.5, -2.5, 3.5, -3.5, -0.25);
			b.box('crate', 0.5, 5, 2, 6.5, -3.5, -2.25); b.box('crate', -5.5, 0, -4, 1.5, -3.5, -2.25); b.box('crate', 4.3, -1, 5.5, 0.2, -3.5, -2.25);
			b.lamp(0, -0.25, 4, {col: [1, 0.86, 0.6], k: 0.8}); b.lamp(5, -1, 10.5, {col: [1, 0.86, 0.6], k: 0.7, along: 'z'});
			/* the ramps' kerbs */
			b.box('kerb', 3, 13.5, 3.5, 19, 0, 1); b.box('kerb', 6.5, 13.5, 7, 19, 0, 1); b.box('kerb', 3, 12.5, 7, 13, 0, 1) });
		/* the market hall: 21 by 25 m, 7.5 m to its roof; galleries 3.5 m up along both long walls */
		b.box('stone', -1.2, -1.2, 1.2, 1.2, 0, 0.9); b.box('stone', -0.35, -0.35, 0.35, 0.35, 0.9, 7.5); b.box('roof', -11, -13, 11, 13, 7.5, 8);
		b.both(b => {
			b.wall('brick', -10.5, 12, 10.5, 12.5, 0, 7.5, [{a: -3, b: 3, y0: 0, y1: 3.5}, door(-9, 2), door(7.5, 2), win(-9.5, 2, 3.5), win(7.5, 2, 3.5), win(-5, 2, 3.5), win(3, 2, 3.5)]);
			b.wall('brick', 10, -12, 10.5, 12, 0, 7.5, [door(-9.5, 2), door(3, 2), win(-5, 3), win(7.5, 2.5), door(5.5, 2, 3.5), win(-6, 3, 3.5), win(0, 3, 3.5)]);
			b.box('deck', 7, -12, 10, 12, 3.25, 3.5); b.stairs('deck', 4.5, 6.5, -9, -2, 0, 3.5); b.box('deck', 4.5, -2, 7, -1, 0, 3.5);
			b.box('rail', 7, -0.5, 7.4, 3, 3.5, 4.5); b.box('rail', 7, 5, 7.4, 12, 3.5, 4.5); b.box('rail', 7, -12, 7.4, -2.5, 3.5, 4.5);
			b.box('stall', 1.5, 2.5, 4.5, 3.5, 0, 1.1); b.box('stall', -3.5, 7, -0.5, 8, 0, 1.1); b.box('stall', 2, 8, 3, 10.5, 0, 1.1); b.box('stall', -4, -8, -1, -7, 0, 1.1); b.box('crate', -9.3, 9, -8.1, 10.2, 0, 1.25); b.box('crate', 9, 9, 10, 10.2, 3.5, 4.75);
			for (const [x, z] of [[0, 6], [-5, 9], [4, -5]]) b.lamp(x, 7.5, z, {k: 2}); for (const z of [-6, 2, 9]) b.lamp(8.5, 3.25, z, {k: 0.9, along: 'z'}); b.lamp(8.5, 7.5, 0, {k: 1.2, along: 'z'});
			b.lamp(0, 4.3, 12.6, {col: PINK, k: 1.4}); b.lamp(10.6, 5.6, -3, {col: CYAN, k: 1.1, along: 'z'});
			/* the alley beside it, a footbridge over it to the shops' roof */
			b.box('deck', 10.5, 5.5, 14, 7.5, 3.25, 3.5); b.box('crate', 10.6, -4, 11.8, -2.8, 0, 1.25); b.box('cart', 12.5, 1, 13.9, 3.5, 0, 1.3);
			for (const z of [-8, -1, 10]) b.lamp(12.25, 4.2, z, {col: WARM, k: 1, along: 'z'});
			/* the row of shops: two, a wall between; their roof walked on, behind a parapet; stairs up from the street */
			b.wall('plaster', 14, -10, 14.5, 10, 0, 3.5, [door(-8, 1.5), door(3, 1.5), win(-4, 2.5), win(6.5, 2)]);
			b.wall('plaster', 19.5, -10, 20, 10, 0, 3.5, [door(-6, 2), door(5, 2), win(-1, 3)]);
			b.wall('plaster', 14.5, 9.5, 19.5, 10, 0, 3.5, [door(16, 1.5)]); b.wall('plaster', 14.5, -10, 19.5, -9.5, 0, 3.5, [win(16, 2)]);
			b.wall('panel', 14.5, 0, 19.5, 0.5, 0, 3.25, [door(16.5, 1.5)]); b.box('roof', 14, -10, 20, 10, 3.25, 3.5);
			b.box('parapet', 14, -10, 14.5, 5.5, 3.5, 4.5); b.box('parapet', 14, 7.5, 14.5, 10, 3.5, 4.5); b.box('parapet', 19.5, -0.5, 20, 10, 3.5, 4.5); b.box('parapet', 19.5, -10, 20, -5.5, 3.5, 4.5); b.box('parapet', 19.5, -4, 20, -2.5, 3.5, 4.5);
			b.box('parapet', 14.5, 9.5, 19.5, 10, 3.5, 4.5); b.box('parapet', 14.5, -10, 19.5, -9.5, 3.5, 4.5);
			b.box('stall', 15, -8, 16, -4, 0, 1.1); b.box('crate', 18, 2, 19.3, 3.3, 0, 1.25); b.box('stall', 17, 6, 19.4, 7, 0, 1.1); b.box('crate', 16, -6, 17.2, -4.8, 3.5, 4.75); b.box('tank', 17.5, 3, 19, 5, 3.5, 5.5);
			b.lamp(17, 3.25, -5, {k: 0.9}); b.lamp(17, 3.25, 5, {k: 0.9});
			b.stairs('deck', 20, 22, -9, -2, 0, 3.5); b.box('deck', 20, -2, 22, -1, 0, 3.5);
			/* the street along the edge, its façades lit by signs */
			b.box('cart', 23, 4, 25, 8, 0, 1.6); b.box('crate', 25.5, -6, 27, -4.5, 0, 1.25); b.box('stall', 26.5, 10, 27.8, 14, 0, 1.1); b.box('awning', 26, 9.5, 28, 14.5, 2.4, 2.55); b.box('cart', 24, -16, 26, -12, 0, 1.6); b.box('crate', 21, 14, 22.5, 15.5, 0, 1.25);
			b.lamp(27.9, 4, -8, {col: CYAN, k: 1.3, along: 'z'}); b.lamp(27.9, 5, 12, {col: PINK, k: 1.3, along: 'z'}); b.lamp(27.9, 3.6, 30, {col: GREEN, k: 1.2, along: 'z'}); b.lamp(27.9, 4.5, -26, {col: WARM, k: 1.2, along: 'z'});
			/* the plaza: stalls under awnings, string lights over them */
			for (const [x0, z0, x1, z1] of [[-14, 15, -11, 16], [-7, 18, -4, 19], [10, 15.5, 13, 16.5], [14.5, 19.5, 17.5, 20.5]]) { b.box('stall', x0, z0, x1, z1, 0, 1.1); b.box(x0 < 0 ? 'awning' : 'awning2', x0 - 0.5, z0 - 0.7, x1 + 0.5, z1 + 0.7, 2.4, 2.55) }
			b.box('crate', -17, 21, -15.5, 22.5, 0, 1.25); b.box('crate', 8, 21, 9.5, 22.5, 0, 1.25); b.box('crate', -2.5, 21, -1, 22.5, 0, 1.25); b.box('cart', -24, 15, -22, 19, 0, 1.6);
			for (const [x, z] of [[-12, 18.5], [-5, 15], [0, 20], [8, 18.5], [15, 15.5], [-17, 17]]) b.lamp(x, 3.6, z, {col: WARM, k: 1.1});
			/* the row of houses across the end: an archway through the middle, two floors, stairs inside and out */
			b.wall('brick', -20, 24, 20, 24.5, 0, 7, [door(-17, 2.5), {a: -2, b: 2, y0: 0, y1: 3}, door(12, 2.5), win(-10, 3), win(6, 3), win(-14, 3, 3.5), win(-6, 2, 3.5), win(2, 2, 3.5), win(10, 3, 3.5)]);
			b.wall('brick', -20, 29.5, 20, 30, 0, 7, [door(-17, 2.5), {a: -2, b: 2, y0: 0, y1: 3}, door(12, 2.5), win(-9, 3), win(5, 2), win(-13, 3, 3.5), win(4, 3, 3.5)]);
			b.wall('brick', -20, 24.5, -19.5, 29.5, 0, 7, [door(27.5, 1.5, 3.5)]); b.wall('brick', 19.5, 24.5, 20, 29.5, 0, 7, [door(26, 2), win(26, 2, 3.5)]);
			b.wall('panel', -2.5, 24.5, -2, 29.5, 0, 3.25, [door(26, 1.5)]); b.wall('panel', 2, 24.5, 2.5, 29.5, 0, 3.25, [door(27, 1.5)]);
			b.box('deck', -19.5, 24.5, 15, 29.5, 3.25, 3.5); b.box('deck', 17, 24.5, 19.5, 29.5, 3.25, 3.5); b.stairs('deck', 15, 17, 25, 29.5, 0, 3.5);
			b.box('rail', 14.5, 24.5, 15, 28, 3.5, 4.5); b.box('rail', 17, 24.5, 17.5, 28, 3.5, 4.5); b.box('roof', -20.5, 23.5, 20.5, 30.5, 7, 7.5);
			b.box('crate', -12, 26, -10.5, 27.5, 0, 1.25); b.box('stall', 5, 25.5, 8, 26.5, 0, 1.1); b.box('crate', -8, 25.5, -6.5, 27, 3.5, 4.75); b.box('crate', 6, 27.5, 7.5, 29, 3.5, 4.75);
			for (const x of [-10, 8]) { b.lamp(x, 3.25, 27, {k: 0.9}); b.lamp(x, 7, 27, {k: 1.1}) } b.lamp(0, 3.25, 27, {k: 0.8, along: 'z'});
			b.stairs('deck', -22, -20, 21, 28, 0, 3.5); b.box('deck', -22, 28, -20, 29, 0, 3.5);
			/* the yard behind: three relays, screened */
			b.box('cart', -3, 31.5, 3, 33.5, 0, 2.2); b.box('crate', 11, 32, 12.5, 33.5, 0, 1.25); b.box('crate', -18, 32, -16.5, 33.5, 0, 1.25); b.box('contain', -28, 33, -25.5, 38, 0, 2.5); b.box('cart', 23, 26, 25, 30, 0, 1.6); b.box('crate', -26, 25, -24.5, 26.5, 0, 1.25);
			for (const x of [-19, -6, 13]) { b.relay(x, 35.5); b.box('relay', x - 1, 34.5, x + 1, 36.5, 0, 0.5); b.box('relay', x - 0.5, 35, x + 0.5, 36, 0.5, 3.5) }
			for (const [x, z] of [[24.5, 0], [24.5, -20], [-19.5, 13], [19.5, 22.5], [-25, 31], [22, 36.5], [-11, 37]]) { b.box('pole', x, z, x + 0.5, z + 0.5, 0, 5.5); b.lamp(x + 0.25, 5.5, z + 0.25, {k: 2.4, pole: true, col: [1, 0.8, 0.55]}) }
			/* the façades round it all */
			b.box('facade', 28, -42, 32, 42, 0, 10); b.box('facade', -32, 38, 32, 42, 0, 10);
			for (const p of [[0, 4], [-4, 9], [4, 9.5], [-8, 3], [8.5, 0], [3, -2], [8.5, 8, 3.5], [8.5, -6, 3.5], [-3, 5, -3.5], [3, 0, -3.5], [5, 10.5, -3.5], [12.25, -6], [12.25, 9], [17, -6], [17, 4], [17, -2, 3.5], [16, 7, 3.5],
				[24, -10], [24, 10], [24, 20], [-10, 20], [0, 17], [10, 20], [-16, 14], [-10, 27], [0, 27], [9, 27], [-12, 27, 3.5], [5, 27, 3.5], [18, 26, 3.5], [-10, 33], [6, 34], [24, 32], [-25, 18], [-25, 28]]) b.post(...p) });
	}};
/* ---------- The Galleries (0.12.0) ----------
   A Precursor ruin's halls, lit by their own circuits (strips of light along the walls, round the doorways and on the core), with
   collapsed floors to drop through. The Great Gallery in the middle, 25 m square and 9 m high, its core standing in it, a ledge
   all round 3.5 m up (fallen in on one side of each half, onto rubble), its roof fallen in over each half; an undercroft beneath
   it, reached down a ramp from each court and, one way only, through a floor fallen in on each side. A court at each end, and the
   Hall of Circuits across it, its upper floor joined to the ledge by a bridge over the court, fallen through in one place. A
   reliquary along each side, its roof walked on, joined to the ledge by a bridge over the lane; the lanes of broken columns
   along the edges; the landing court behind each hall, its three relays screened by fallen blocks. Cliffs of rock round it all.
   Dust underfoot, no snow; the same turned half round; z > 0 is side A's end. */
const GALLERIES = {id: 'galleries', name: 'The Galleries', hx: 30, hz: 42, ground: 'grit', snow: false, dirt: 0.7,
	frame: {door: [0.14, 0.5, 0.46], win: [0.1, 0.3, 0.34], glow: true},
	inside: (x, z) => { const ax = Math.abs(x), az = Math.abs(z); return ax < 12 && az < 12 || ax < 13.5 && az > 20.5 && az < 31.5 || ax > 17.5 && ax < 23.5 && az < 7.5 },
	build(b) {
		const door = (a, w, y) => ({a, b: a + w, y0: y || 0, y1: (y || 0) + 2.5}), win = (a, w, y) => ({a, b: a + w, y0: (y || 0) + 1.25, y1: (y || 0) + 2.25});
		const TEAL = [0.32, 0.95, 0.86], VIOLET = [0.66, 0.46, 1], PALE = [0.62, 0.9, 1];
		/* the undercroft under the Great Gallery, its floor a slab; a ramp down to it from each court */
		b.dig(-7, -10, 7, 10, -3.5, 0.01, 'ruin');
		b.both(b => { b.ramp('ruin', -6.5, -3.5, 18, 12.5, -3.5); b.dig(-6.5, 10, -3.5, 12.5, -3.5, -1, 'ruin') });
		b.box('slab', -7, -10, 7, 10, -0.3, 0);
		b.both(b => {
			/* the floor fallen in, onto a heap of rubble: a way down, never up */
			b.dig(-4.5, -8, -1.5, -5, -0.4, 0.01); b.box('rubble', -4, -7.5, -2, -5.5, -3.5, -2.8);
			b.box('ruin', 2.5, 2.5, 3.5, 3.5, -3.5, -0.3); b.box('ruin', -3.5, 2.5, -2.5, 3.5, -3.5, -0.3);
			b.box('block', -6.5, -1, -5, 0.5, -3.5, -2.4); b.box('core', -0.5, 8, 1, 9.5, -3.5, -2.2);
			b.lamp(-6.85, -1.6, 4, {col: VIOLET, k: 0.8, along: 'z', strip: 5}); b.lamp(6.85, -1.6, -4, {col: VIOLET, k: 0.8, along: 'z', strip: 5}); b.lamp(-5, -1.2, 11.5, {col: VIOLET, k: 0.7, along: 'x', strip: 2.5});
			/* the ramps' kerbs */
			b.box('ledge', -7, 13, -6.5, 17.5, 0, 1); b.box('ledge', -3.5, 13, -3, 17.5, 0, 1); b.box('ledge', -7, 12.5, -3, 13, 0, 1) });
		/* the Great Gallery: 25 by 25 m, 9 m high, its core in the middle */
		b.box('core', -1.5, -1.5, 1.5, 1.5, 0, 6.5);
		b.both(b => {
			b.wall('ruin', -12.5, 12, 12.5, 12.5, 0, 9, [{a: -2.5, b: 2.5, y0: 0, y1: 4}, door(-10, 2), door(6.5, 2), door(9, 2.5, 3.5), win(-7, 2, 3.5), win(4, 2, 3.5), {a: -2, b: 2, y0: 6.5, y1: 7.5}]);
			b.wall('ruin', 12, -12, 12.5, 12, 0, 9, [door(-3, 2), door(6, 2), door(-7, 2, 3.5), win(1, 2), win(-10, 2), win(1, 3, 3.5), win(8, 2, 3.5)]);
			/* the ledge 3.5 m up: along the long wall (fallen in at z 2 to 5) and across the end */
			b.box('slab', 9, -12, 12, 2, 3.25, 3.5); b.box('slab', 9, 5, 12, 12, 3.25, 3.5); b.box('slab', -12, 9.5, 12, 12, 3.25, 3.5);
			b.box('rubble', 9.5, 2, 12, 5, 0, 0.8); b.box('rubble', 10, 2.5, 11.5, 4.5, 0.8, 1.2);
			b.box('ledge', 9, 5.5, 9.5, 9.5, 3.5, 4.5); b.box('ledge', 9, -9.5, 9.5, -3, 3.5, 4.5); b.box('ledge', -8, 9.5, -3, 10, 3.5, 4.5); b.box('ledge', 3, 9.5, 8, 10, 3.5, 4.5);
			b.stairs('slab', 7, 9, -9, -2, 0, 3.5); b.box('slab', 7, -2, 9, -1, 0, 3.5);
			b.box('pillar', 5, 5, 6, 6, 0, 9); b.box('pillar', -6, 5, -5, 6, 0, 9);
			/* the roof, fallen in over each half, onto the floor below */
			b.box('roof', -12.5, 0, -8, 12.5, 9, 9.5); b.box('roof', -3, 0, 12.5, 12.5, 9, 9.5); b.box('roof', -8, 0, -3, 3, 9, 9.5); b.box('roof', -8, 8, -3, 12.5, 9, 9.5);
			b.box('rubble', -7, 4, -4, 7, 0, 0.6); b.box('block', -6.5, 4.5, -5, 6, 0.6, 1.5); b.box('block', -9.5, -9, -7.5, -7.5, 0, 1.2); b.box('block', 2.5, -7, 4, -5.5, 0, 1.2);
			/* its circuits: strips along the walls at two heights, round the core, under the ledge */
			b.lamp(11.85, 2.6, -6, {col: TEAL, k: 0.9, along: 'z', strip: 7}); b.lamp(11.85, 6.6, 6, {col: TEAL, k: 1.2, along: 'z', strip: 9}); b.lamp(-6.5, 6.6, 11.85, {col: TEAL, k: 1.2, along: 'x', strip: 9});
			b.lamp(0, 5.4, 1.6, {col: PALE, k: 1.4, along: 'x', strip: 2.6}); b.lamp(1.6, 3.2, 0, {col: TEAL, k: 1, along: 'z', strip: 2.6}); b.lamp(10.5, 3.2, 8, {col: TEAL, k: 0.7, along: 'z', strip: 3}); b.lamp(-6, 2.9, 11.85, {col: TEAL, k: 0.7, along: 'x', strip: 4});
			/* the court beyond: fallen blocks, a column lying across it */
			b.box('block', 2, 15, 4.5, 16.5, 0, 1.4); b.box('block', -12, 15.5, -8, 16.5, 0, 1); b.box('block', 12.5, 14, 14, 17, 0, 2.2); b.box('rubble', -1.5, 18, 0.5, 19.5, 0, 0.8);
			/* the bridge from the ledge over the court to the Hall of Circuits' upper floor */
			b.box('slab', 8.5, 12.5, 12, 20, 3.25, 3.5); b.box('ledge', 8.5, 12.5, 9, 20, 3.5, 4.5); b.box('ledge', 11.5, 12.5, 12, 20, 3.5, 4.5);
			/* the Hall of Circuits: 28 by 12 m, two floors; its upper floor fallen through in one place, its roof over it too */
			b.wall('ruin', -14, 20, 14, 20.5, 0, 7.5, [door(-9, 2), door(3, 2), door(9, 2.5, 3.5), win(-4, 2), win(-12, 2, 3.5), win(-4, 3, 3.5), win(4, 2, 3.5)]);
			b.wall('ruin', -14, 31.5, 14, 32, 0, 7.5, [door(-6, 2), door(7, 2), win(0, 3), win(-10, 2, 3.5), win(4, 3, 3.5)]);
			b.wall('ruin', -14, 20.5, -13.5, 31.5, 0, 7.5, [door(21, 2), win(27, 2), win(23, 2, 3.5)]); b.wall('ruin', 13.5, 20.5, 14, 31.5, 0, 7.5, [door(27, 2), win(22.5, 2), win(28, 2, 3.5)]);
			b.box('slab', -13.5, 25, -11, 31.5, 3.25, 3.5); b.box('slab', -11, 28.5, -9, 31.5, 3.25, 3.5); b.box('slab', -9, 25, 13.5, 31.5, 3.25, 3.5); b.box('slab', 8.5, 20.5, 13.5, 25, 3.25, 3.5);
			b.stairs('slab', -11, -9, 21.5, 28.5, 0, 3.5);
			b.dig(2, 26, 5.5, 29, 3.2, 3.6); b.box('rubble', 2.5, 26.5, 5, 28.5, 0, 0.7);
			b.box('ledge', -9, 25, 1, 25.5, 3.5, 4.5); b.box('ledge', 6, 25, 8.5, 25.5, 3.5, 4.5); b.box('ledge', 8.5, 20.5, 9, 23, 3.5, 4.5);
			b.box('roof', -14, 20, 1, 32, 7.5, 8); b.box('roof', 6.5, 20, 14, 32, 7.5, 8); b.box('roof', 1, 20, 6.5, 25, 7.5, 8); b.box('roof', 1, 30, 6.5, 32, 7.5, 8);
			b.box('ruin', -6, 23, -2, 24, 0, 1.1); b.box('core', 6, 22, 7, 23, 0, 2); b.box('block', 10.5, 28, 12, 29.5, 0, 1.2); b.box('block', -6, 29, -4.5, 30.5, 3.5, 4.6); b.box('ruin', 9, 29.5, 12, 30.5, 3.5, 4.6);
			b.lamp(0, 2.6, 20.65, {col: TEAL, k: 0.9, along: 'x', strip: 8}); b.lamp(-4, 6.4, 31.35, {col: TEAL, k: 1.1, along: 'x', strip: 9}); b.lamp(-4, 2.9, 31.35, {col: VIOLET, k: 0.8, along: 'x', strip: 6}); b.lamp(13.35, 6.2, 26, {col: TEAL, k: 0.9, along: 'z', strip: 5}); b.lamp(-13.35, 2.6, 27, {col: TEAL, k: 0.8, along: 'z', strip: 4}); b.lamp(10.5, 2.9, 22.5, {col: PALE, k: 0.7, along: 'x', strip: 3});
			/* the reliquary beside the gallery: its roof walked on, a bridge to it from the ledge, stairs up its far side */
			b.wall('ruin', 17, -8, 17.5, 8, 0, 3.25, [door(1, 2), win(-4, 2)]); b.wall('ruin', 23.5, -8, 24, 8, 0, 3.25, [door(-5, 2)]);
			b.wall('ruin', 17.5, -8, 23.5, -7.5, 0, 3.25, [door(19.5, 2)]); b.wall('ruin', 17.5, 7.5, 23.5, 8, 0, 3.25, [door(20, 2)]); b.box('roof', 17, -8, 24, 8, 3.25, 3.5);
			b.box('core', 20, -1, 21.5, 1, 0, 1.4); b.box('block', 18, 4, 19.5, 5.5, 0, 1.2);
			b.box('ledge', 17, -8, 17.5, -7.5, 3.5, 4.5); b.box('ledge', 17, -4.5, 17.5, 8, 3.5, 4.5); b.box('ledge', 23.5, -8, 24, 0, 3.5, 4.5); b.box('ledge', 23.5, 1, 24, 8, 3.5, 4.5); b.box('ledge', 17.5, 7.5, 23.5, 8, 3.5, 4.5); b.box('ledge', 17.5, -8, 23.5, -7.5, 3.5, 4.5);
			b.box('slab', 12.5, -7.5, 17, -4.5, 3.25, 3.5); b.box('ledge', 12.5, -7.5, 17, -7, 3.5, 4.5); b.box('ledge', 12.5, -5, 17, -4.5, 3.5, 4.5);
			b.stairs('slab', 24, 26, 8, 1, 0, 3.5); b.box('slab', 24, 0, 26, 1, 0, 3.5);
			b.lamp(20.5, 3.1, 0, {col: PALE, k: 1, along: 'z', strip: 5}); b.lamp(20.75, 1.6, 1.2, {col: TEAL, k: 0.6, along: 'x', strip: 1.4});
			/* the lane along the edge: broken columns, fallen blocks */
			for (const [z, h] of [[-22, 6], [-14, 2.5], [-6, 7], [2, 4], [10, 6.5], [18, 1.6], [26, 5]]) b.box('pillar', 26.5, z, 27.5, z + 1, 0, h);
			b.box('block', 14, 4, 15.5, 6, 0, 1.3); b.box('block', 24.5, 12, 27, 13.5, 0, 1.1); b.box('rubble', 15, -16, 17, -13.5, 0, 0.9); b.box('block', 20, -22, 22.5, -20.5, 0, 1.6); b.box('block', 18, 18, 19.5, 21, 0, 1.4); b.box('block', 20, 26, 23, 27.5, 0, 1.8); b.box('block', 14, -20, 17, -18.5, 0, 1.8); b.box('block', 25, -30, 26.5, -28, 0, 2); b.box('block', 25.5, 15, 27, 16.5, 0, 2);
			b.lamp(27, 5.8, 10.5, {col: TEAL, k: 0.6, along: 'z', strip: 0.8});
			/* the landing court behind: three relays, each screened by fallen blocks */
			for (const x of [-18, -3, 16]) { b.relay(x, 37); b.box('relay', x - 1, 36, x + 1, 38, 0, 0.5); b.box('relay', x - 0.5, 36.5, x + 0.5, 37.5, 0.5, 3.5); b.box('block', x - 2, 33, x + 1, 34, 0, 2.4) }
			b.box('block', -26, 30, -23.5, 32, 0, 1.6); b.box('rubble', 22, 33, 24.5, 35, 0, 0.9); b.box('pillar', 8, 38, 9, 39, 0, 4.5); b.box('pillar', -11, 36, -10, 37, 0, 3);
			for (const p of [[0, 6], [-6.5, 8.5], [6, -8], [-9, -2], [6, 2], [-3, 10.5], [10.5, -6, 3.5], [10.5, 9, 3.5], [-6, 10.75, 3.5], [4.5, -1.5, -3.5], [-5, 5, -3.5], [4.5, -8, -3.5], [-5, 11.5, -3.5], [-9, 14], [5, 18], [-10, 18], [12, 18],
				[10.25, 16, 3.5], [-6, 22.5], [0, 27], [9, 26], [-12, 24], [11, 23, 3.5], [-6, 28, 3.5], [8, 28, 3.5], [-12, 30, 3.5], [20.5, -4], [20.5, 4], [21, -2, 3.5], [14.75, -6, 3.5], [15, 0], [20, -12], [24, 16], [20, 24],
				[25, -5], [22, -28], [15, 26], [-20, 28], [-8, 35], [6, 34], [22, 38]]) b.post(...p) });
		/* the cliffs round it, uneven, the same turned half round */
		const r = Fd.rng(91), cut = (q, h) => b.both(b => b.box('rock', ...q, 0, h));
		for (let x = -30; x < 30; x += 2) cut([x, 40, x + 2, 42], 8 + Math.round(r() * 8) / 2); for (let z = -42; z < 42; z += 2) cut([28, z, 30, z + 2], 8 + Math.round(r() * 8) / 2);
		for (let x = -26; x < 26; x += 3) if (r() < 0.5) cut([x, 39, x + 2, 40], 2 + Math.round(r() * 6) / 2); for (let z = -38; z < 38; z += 3) if (r() < 0.5) cut([27.5, z, 28, z + 2], 2 + Math.round(r() * 6) / 2);
	}};
/* ---------- (0.13.0) Habitat Ring ----------
   A colony's pressurised ring, sunk in its world: the hydroponics bay in the middle (racks of crops under grow lights, the water
   tank at its heart, a catwalk 3.5 m up across each end), the ring's corridor round it, and across each end the crew's quarters,
   two connectors and the docking hall (a mezzanine along its front, three relays under the far wall). Above each end's corridor
   the control room, looking down into the bay, joins the bay's catwalk to the docking hall's mezzanine; under the bay a
   maintenance tunnel runs end to end (a stair down from each end's corridor, a hatch in the bay's floor, 3 by 4 m, to drop through). A stretch
   of each side's corridor is breached, its hull torn open onto the world outside and its air gone: bulkheads either end, red
   light, and there only a whole seal keeps a soldier breathing. Everything is solid hull but what is cut out of it. */
const HABITAT = {id: 'habitat', name: 'Habitat Ring', hx: 30, hz: 42, ground: 'deckplate', snow: false, dirt: 0.3,
	frame: {door: [0.78, 0.6, 0.16], win: [0.3, 0.32, 0.34]},
	vacuum: [[11.5, -6, 24, 6]],
	inside: (x, z) => { const ax = Math.abs(x), az = Math.abs(z); return ax < 11 && az < 13 || az > 17.5 },
	build(b) {
		const door = (a, w, y) => ({a, b: a + w, y0: y || 0, y1: (y || 0) + 2.5}), win = (a, w, y) => ({a, b: a + w, y0: (y || 0) + 1.25, y1: (y || 0) + 2.25});
		const WHITE = [0.8, 0.9, 1], GROW = [1, 0.42, 0.86], RED = [1, 0.16, 0.1], WARM = [1, 0.85, 0.62], SCREEN = [0.3, 0.9, 0.82], DIM = [0.45, 1, 0.62];
		/* the world's rock round each breach, then the hull everywhere, to be cut out */
		b.both(b => b.box('regolith', 15.5, -6.5, 24.5, 6.5, 0, 7.5));
		b.box('hull', -30, -42, 30, 42, 0, 7.5);
		b.both(b => {
			/* ---- the cuts ---- */
			b.dig(-11, 0, 11, 13, 0, 7); b.dig(-11.5, 13, 11.5, 13.5, 0, 7); b.dig(11, -13, 11.5, 13, 0, 7);   /* the bay and its walls */
			b.dig(-15.5, 13.5, 15.5, 17.5, 0, 3.5); b.dig(11.5, -17.5, 15.5, 17.5, 0, 3.5);   /* the corridor: across the end, down the side */
			b.dig(-6, 13.5, 6, 17.5, 3.75, 6.5); b.dig(-1.5, 17.5, 1.5, 24.5, 3.75, 6.25);   /* the control room over it, the passage to the docking hall */
			b.dig(7, 17.5, 10, 24, 0, 3.5); b.dig(-10, 17.5, -7, 24, 0, 3.5); b.dig(-7, 17.5, 7, 24, 0, 3);   /* the connectors, the quarters */
			b.dig(-14, 24, 14, 38, 0, 6.5);   /* the docking hall */
			b.dig(15.5, -2.5, 16, 2.5, 0.25, 3.2); b.dig(16, -5, 23.5, 5, 0, 7.6);   /* the breach: the hull torn open, the world outside */
			/* the maintenance tunnel under the bay, a stair down to it from the corridor, a hatch to drop through */
			b.dig(-3, 0, 3, 13, -2.5, 0.01, 'deckplate'); b.dig(-1.5, 13, 1.5, 13.5, -2.5, 0.01, 'deckplate');
			b.ramp('deckplate', -1.5, 1.5, 16.5, 13.5, -2.5);
		});
		/* (everything cut for both halves before anything is put in either: a cut made for one half would take away what the other had put) */
		b.both(b => {
			/* the bay's floor over the tunnel, round the hatch */
			b.box('deckplate', -3, 0, 3, 7, -0.3, 0); b.box('deckplate', -3, 11, 3, 13, -0.3, 0); b.box('deckplate', -3, 7, -1.5, 11, -0.3, 0); b.box('deckplate', 1.5, 7, 3, 11, -0.3, 0); b.mark('hazard', -2, 6.5, 2, 11.5, 0);
			b.box('rail', -2, 13.5, -1.5, 16, 0, 1); b.box('rail', 1.5, 13.5, 2, 16, 0, 1);
			/* ---- the bay ---- */
			b.wall('hull', -11.5, 13, 11.5, 13.5, 0, 7, [door(-6.5, 2), door(4.5, 2), win(-3, 2), win(1, 2), {a: -2, b: 0, y0: 3.5, y1: 6}, {a: -6, b: -3, y0: 4.5, y1: 5.75}, {a: 2, b: 5, y0: 4.5, y1: 5.75}]);
			b.wall('hull', 11, -13, 11.5, 13, 0, 7, [door(8, 2), door(-12.5, 2), win(11, 1.5, 3.5), win(-9, 2)]);
			for (const [x0, x1] of [[-8.5, -7.5], [-4.5, -3.5], [3.5, 4.5], [7.5, 8.5]]) { b.box('planter', x0, 2, x1, 10, 0, 0.9); b.box('leaves', x0, 2.5, x1, 9.5, 0.9, 1.45); b.lamp((x0 + x1) / 2, 4.2, 6, {col: GROW, k: 0.7, along: 'z', strip: 7}) }
			b.box('grate', -11, 10.5, 11, 13, 3.25, 3.5); b.box('rail', -11, 10.5, -2.5, 11, 3.5, 4.5); b.box('rail', 0.5, 10.5, 11, 11, 3.5, 4.5);
			b.stairs('grate', -11, -9.5, 3, 10.5, 0, 3.5); b.box('rail', -9.5, 3, -9, 10.5, 0, 1);
			b.box('crate', 9, 3, 10.5, 4.5, 0, 1.2); b.box('crate', -6, 0.5, -5, 1.5, 0, 1); b.box('tank', -3.5, 11, -2.5, 12.5, 0, 2.2);
			b.lamp(0, 6.6, 6, {col: WHITE, k: 0.7, along: 'x', strip: 14}); b.lamp(0, 3, 12.6, {col: WHITE, k: 0.6, along: 'x', strip: 10});
			/* ---- the corridor ---- */
			b.box('crate', -13.5, 14, -12, 15.5, 0, 1.1); b.box('crate', 4, 16, 5.5, 17.5, 0, 1.2); b.box('crate', 14, 9, 15.5, 10.5, 0, 1.1); b.box('crate', 11.5, -12, 13, -10.5, 0, 1.2);
			b.lamp(-8, 3.3, 15.5, {col: WHITE, k: 0.8, along: 'x', strip: 6}); b.lamp(8, 3.3, 15.5, {col: WHITE, k: 0.8, along: 'x', strip: 6}); b.lamp(13.5, 3.3, 12, {col: WHITE, k: 0.8, along: 'z', strip: 5}); b.lamp(13.5, 3.3, -12, {col: WHITE, k: 0.8, along: 'z', strip: 5});
			/* the breach: bulkheads either end (their doors not in line), torn panels, red light */
			b.wall('bulkhead', 11.5, 6, 15.5, 6.5, 0, 3.5, [door(12, 2)]); b.wall('bulkhead', 11.5, -6.5, 15.5, -6, 0, 3.5, [door(13.5, 2)]);
			b.mark('hazard', 11.5, 4.75, 15.5, 6, 0); b.mark('hazard', 11.5, -6, 15.5, -4.75, 0);
			b.box('hull', 12.5, -1.5, 14, 0, 0, 0.5); b.box('hull', 14.5, 3, 15.5, 4.5, 0, 1.2); b.box('hull', 11.5, -4.5, 13, -4, 2.6, 3.5); b.box('hull', 15.5, -3.5, 16, -2.5, 0.25, 2.2);
			b.lamp(11.65, 2.9, 0, {col: RED, k: 0.6, along: 'z', strip: 4}); b.lamp(15.35, 3.1, 4.5, {col: RED, k: 0.7, along: 'z', strip: 1.5}); b.lamp(15.35, 3.1, -4.5, {col: RED, k: 0.7, along: 'z', strip: 1.5});
			b.box('regolith', 16, -5, 23.5, 5, 0, 0.25); b.box('regolith', 19, -3.5, 21, -2, 0.25, 1.2); b.box('regolith', 20.5, 2, 22.5, 4, 0.25, 1.6); b.box('hull', 16.5, 0.5, 18, 1, 0.25, 2.2);
			/* ---- the control room over the corridor, the passage on to the docking hall ---- */
			b.box('console', -5.5, 16.5, -1.5, 17.5, 3.75, 4.8); b.box('console', 2, 16.5, 5.5, 17.5, 3.75, 4.8); b.box('console', -5.5, 14, -4, 15.5, 3.75, 4.6);
			b.lamp(0, 6.1, 15.5, {col: SCREEN, k: 0.8, along: 'x', strip: 6}); b.lamp(0, 5.9, 21, {col: WHITE, k: 0.5, along: 'z', strip: 3});
			/* ---- the connectors and the crew's quarters ---- */
			b.wall('hull', 7, 17.5, 10, 18, 0, 3.5, [door(7.5, 2)]); b.wall('hull', -10, 17.5, -7, 18, 0, 3.5, [door(-9.5, 2)]);
			b.wall('hull', -7, 17.5, 7, 18, 0, 3, [door(-4, 2)]); b.wall('hull', 0, 18, 0.5, 24, 0, 3, [door(21, 2)]);
			b.wall('hull', 6.5, 18, 7, 24, 0, 3, [door(19.5, 2)]); b.wall('hull', -7, 18, -6.5, 24, 0, 3, [door(21.5, 2)]);
			b.box('bunk', -6, 22.5, -3, 24, 0, 0.75); b.box('bunk', -6.5, 18, -5.5, 19.5, 0, 2); b.box('bunk', 3, 22.5, 6, 24, 0, 0.75); b.box('bunk', 5.5, 18, 6.5, 19.5, 0, 2); b.box('crate', 1.5, 19.5, 2.5, 20.5, 0, 0.9);
			b.lamp(-3.5, 2.8, 21, {col: WARM, k: 0.7, along: 'z', strip: 3}); b.lamp(3.5, 2.8, 21, {col: WARM, k: 0.7, along: 'z', strip: 3}); b.lamp(8.5, 3.3, 21, {col: WHITE, k: 0.7, along: 'z', strip: 3}); b.lamp(-8.5, 3.3, 21, {col: WHITE, k: 0.7, along: 'z', strip: 3});
			/* ---- the docking hall: the mezzanine along its front (stairs up at one side), the relays under the far wall ---- */
			b.wall('hull', -14, 24, 14, 24.5, 0, 6.5, [door(-9.5, 2), door(7.5, 2), door(2, 2), {a: -1.5, b: 1.5, y0: 3.5, y1: 6}]);
			b.box('grate', -14, 24.5, 14, 27, 3.25, 3.5); b.box('rail', -14, 26.5, 10.5, 27, 3.5, 4.5); b.stairs('grate', 11.5, 13.5, 34, 27, 0, 3.5); b.box('rail', 11, 27, 11.5, 34, 0, 1);
			b.box('crate', -12, 29, -10.5, 30.5, 0, 1.2); b.box('contain2', 3, 28.5, 6.5, 30, 0, 2.4); b.box('crate', -4, 30, -2.5, 31.5, 0, 1.1); b.box('contain', 7, 31, 8.5, 33.5, 0, 2.4); b.box('crate', -9, 32.5, -7.5, 33.5, 0, 0.9);
			for (const x of [-8, 0, 8]) { b.relay(x, 36); b.box('relay', x - 1, 35, x + 1, 37, 0, 0.5); b.box('relay', x - 0.5, 35.5, x + 0.5, 36.5, 0.5, 3.5) }
			b.lamp(0, 6.2, 31, {col: WHITE, k: 1.6, along: 'x', strip: 14}); b.lamp(0, 6.2, 35, {col: WHITE, k: 1, along: 'x', strip: 14}); b.lamp(0, 3, 25.5, {col: WHITE, k: 0.6, along: 'x', strip: 10}); b.lamp(0, 4.5, 37.85, {col: WARM, k: 0.8, along: 'x', strip: 6});
			/* ---- the tunnel's light ---- */
			b.lamp(2.85, -1, 6, {col: DIM, k: 0.6, along: 'z', strip: 6}); b.lamp(-2.85, -1, 11, {col: DIM, k: 0.5, along: 'z', strip: 3});
			/* ---- the bots' posts ---- */
			for (const p of [[0, 5], [-6, 4], [6, 7], [-9.75, 1.5], [9.5, 1.5], [-2, 12], [2.25, 8], [-6, 11], [6, 11.75],
				[-8, 11.75, 3.5], [-1, 11.75, 3.5], [8, 11.75, 3.5], [-3, 15.5, 3.75], [3, 15.5, 3.75], [0, 21, 3.75],
				[-13, 15.5], [-6, 15.5], [6, 15.5], [13, 15.5], [13.5, 11], [13.5, 2], [13.5, -2.5], [13.5, -10], [13.5, -15], [19.5, 0.5, 0.25], [18, -3.5, 0.25],
				[0, 6, -2.5], [-1.5, 12, -2.5], [1.5, 2, -2.5],
				[8.5, 21], [-8.5, 21], [-3.5, 20], [3.5, 22], [-10, 29], [0, 30], [10, 29], [-6, 34], [5, 34], [12, 36], [-12, 36],
				[-8, 25.75, 3.5], [4, 25.75, 3.5], [12, 25.75, 3.5]]) b.post(...p) });
		b.box('tank', -1.5, -1.5, 1.5, 1.5, 0, 5); b.lamp(0, 5.2, 1.65, {col: [0.4, 0.85, 1], k: 0.9, along: 'x', strip: 2.6});
	}};
/* ---------- Corewatch Beacon (0.14.0, Part 4b): Bulwark's ground ----------
   Not a place for two sides but for one squad and what comes out of the Rift: the Core's beacon (the anchor) at the north end
   (z > 0), Core Security's three relays behind it and the quartermaster's console beside them; a wall across the middle, 4 m
   high and walked on, broken by two gates 10 m wide (closed: 0.35.0) and a sally port between them; a courtyard inside with a low inner line, a
   bunker whose roof is walked on and a gantry tower; and outside, the approach: three roads between outcrops of rock, down to the
   basin where the tear in the Rift opens (the one relay of the other "side", z < 0, where the Riftborn come in). Cliffs round it.
   The roads are the Riftborn's (fp-bulwark.js): the giants keep to the gates', the rest go by any of the three. 64 by 110 m. */
const COREWATCH = {id: 'corewatch', name: 'Corewatch Beacon', hx: 32, hz: 55, ground: 'grit', snow: false, dirt: 0.6,
	frame: {door: [0.95, 0.62, 0.18], win: [0.3, 0.32, 0.34]},
	inside: (x, z) => x > -26 && x < -14 && z > 18 && z < 30,
	anchor: {x: 0, z: 36, r: 4.5}, qm: {x: 6, z: 50.5},
	roads: {left: [[-10, -38], [-19, -22], [-19, -2], [-17, 12], [-8, 27], [0, 32]], right: [[10, -38], [19, -22], [19, -2], [17, 12], [8, 27], [0, 32]],
		mid: [[0, -36], [0, -14], [0, -2], [0, 10], [0, 31]]},
	build(b) {
		const door = (a, w) => ({a, b: a + w, y0: 0, y1: 2.5}), win = (a, w) => ({a, b: a + w, y0: 1.25, y1: 2.25});
		const AMBER = [1, 0.7, 0.3], WHITE = [0.85, 0.9, 1], VIOLET = [0.62, 0.35, 1];
		/* the cliffs round it, uneven */
		const cliff = [[-34, -57, -30, 57, 8], [30, -57, 34, 57, 8.5], [-34, 53, 34, 57, 9], [-34, -57, 34, -53, 9], [-30, -53, -27, -40, 6.5], [27, -53, 30, -36, 7], [-30, -20, -28, -8, 5.5], [28, -28, 30, -14, 6], [-30, 40, -27, 53, 7], [27, 44, 30, 53, 7.5], [-27, -53, -22, -49, 6], [22, -53, 26, -48, 6.5]];
		for (const [x0, z0, x1, z1, h] of cliff) b.box('rock', x0, z0, x1, z1, 0, h);
		/* ---- the approach ---- */
		/* the basin round the tear, a little below the ground */
		b.dig(-9, -52, 9, -42, -0.4, 0.01, 'grit');
		for (const [x0, z0, x1, z1, h] of [[-12, -46, -9.5, -43, 1.5], [9.5, -47, 12, -44, 1.5], [-3, -53, 3, -52, 2]]) b.box('rock', x0, z0, x1, z1, 0, h);
		/* the outcrops between the roads: tall, then low cover nearer the wall */
		for (const [x0, z0, x1, z1, h] of [[-8, -32, -3.5, -16, 5], [3.5, -30, 8, -15, 4.5], [-6.5, -16, -3.5, -10, 2.5], [3.5, -15, 6, -10, 2], [-29, -40, -24, -28, 3], [24, -40, 29, -30, 3.5], [-14, -30, -11.5, -26, 1.5], [11.5, -27, 14, -23, 1.25], [-25, -14, -23, -11, 1.25], [23, -12, 25, -9, 1.25]]) b.box('rock', x0, z0, x1, z1, 0, h);
		/* a ruined outpost on the left road: its walls broken, a stair to its roof */
		b.wall('concrete', -27, -26, -22, -25.5, 0, 3, [door(-25.5, 2)]); b.wall('concrete', -27, -21.5, -23.5, -21, 0, 3, [win(-26, 2)]); b.wall('concrete', -27, -25.5, -26.5, -21.5, 0, 3);
		b.box('concrete', -27, -26, -23.5, -21, 3, 3.25); b.stairs('concrete', -23.5, -22, -22, -25.5, 0, 3);
		/* craters and rubble */
		for (const [x0, z0, x1, z1] of [[13, -38, 16, -35], [-17, -10, -14.5, -7.5], [9, -8, 11.5, -6]]) b.dig(x0, z0, x1, z1, -0.4, 0.01, 'grit');
		for (const [x, z] of [[-15, -33], [15, -18], [-21, -16], [21, -8], [-2, -40], [2, -22], [-12, -6], [12, -12]]) b.box('rubble', x, z, x + 1, z + 1, 0, 0.75);
		/* ---- (0.35.0) what the Riftborn can break, put down before the wall so the wall leaves it be: the two gates (slabs of plate
		   1.2 m thick between their posts, closing the side roads), and the wall's two weakest stretches either side of the sally port
		   (old blockwork under the walkway, which is carried over them on a grate and stays when they fall) ---- */
		b.breakable('gateL', 'gate', 'gate', -24, -4.6, -14, -3.4, 0, 4.2, {hp: 4000, road: 'left', name: 'Bunker gate'});
		b.breakable('gateR', 'gate', 'gate', 14, -4.6, 24, -3.4, 0, 4.2, {hp: 4000, road: 'right', name: 'Tower gate'});
		b.breakable('wallL', 'stretch', 'breach', -6.5, -5, -2.5, -3, 0, 3.75, {hp: 6000, name: 'Patched wall, bunker side'});
		b.breakable('wallR', 'stretch', 'breach', 2.5, -5, 6.5, -3, 0, 3.75, {hp: 6000, name: 'Patched wall, tower side'});
		b.box('grate', -6.5, -5, -2.5, -3, 3.75, 4); b.box('grate', 2.5, -5, 6.5, -3, 3.75, 4);
		/* ---- the wall: 4 m high and 2 m thick, walked on, a parapet on its outer edge; two gates and a sally port ---- */
		const segs = [[-30, -24], [-14, -1.5], [1.5, 14], [24, 30]];
		for (const [x0, x1] of segs) { b.box('slate', x0, -5, x1, -3, 0, 4); b.box('parapet', x0, -5, x1, -4.5, 4, 5.25);
			/* crenels in the parapet, every 4 m */
			for (let x = x0 + 1.5; x + 1 <= x1 - 0.5; x += 4) b.dig(x, -5, x + 1, -4.5, 4.75, 5.25) }
		b.box('grate', -1.5, -5, 1.5, -3, 3.75, 4); b.box('parapet', -1.5, -5, 1.5, -4.5, 4, 5.25);   /* (the walkway carried over the sally port) */
		/* the gates' posts, amber-striped */
		for (const x of [-24.5, -14, 14, 24]) b.box('bulkhead', x, -5.5, x + 0.5, -2.5, 0, 4.5);
		/* stairs up from the courtyard: two to the middle stretch, one each to the ends */
		b.stairs('grate', -10, -8.5, 5, -3, 0, 4); b.stairs('grate', 8.5, 10, 5, -3, 0, 4); b.stairs('grate', -30, -28.5, 5, -3, 0, 4); b.stairs('grate', 28.5, 30, 5, -3, 0, 4);
		/* ---- the courtyard ---- */
		/* the inner line: low walls to crouch behind, with gaps for the roads */
		for (const [x0, x1] of [[-30, -20], [-13, -3], [3, 13], [20, 30]]) b.box('concrete', x0, 15.5, x1, 16, 0, 1.1);
		/* barricades and crates */
		for (const [x0, z0, x1, z1, h] of [[-22, 4, -19, 4.5, 1.1], [19, 6, 22, 6.5, 1.1], [-6, 8, -3, 8.5, 1.1], [3, 4, 6, 4.5, 1.1], [-12, 24, -9, 24.5, 1.1], [9, 22, 12, 22.5, 1.1], [-5, 26, -2.5, 26.5, 1.1], [2.5, 28, 5, 28.5, 1.1]]) b.box('ward', x0, z0, x1, z1, 0, h);
		for (const [x, z, h] of [[-25, 9, 1.5], [24, 11, 1.5], [-14, 8, 1], [13, 9, 1.5], [-20, 38, 1.5], [18, 36, 1], [-8, 44, 1.5], [12, 44, 1]]) b.box('crate', x, z, x + 1.5, z + 1.5, 0, h);
		/* the bunker: walls, a door to the courtyard and one to the north, windows facing the wall; its roof walked on */
		b.wall('slate', -26, 18, -14, 18.5, 0, 3.5, [win(-24, 2), door(-21, 2), win(-17, 2)]); b.wall('slate', -26, 29.5, -14, 30, 0, 3.5, [door(-17, 2)]);
		b.wall('slate', -26, 18.5, -25.5, 29.5, 0, 3.5, [win(22, 2)]); b.wall('slate', -14.5, 18.5, -14, 29.5, 0, 3.5, [win(21, 2), win(25, 2)]);
		b.box('slate', -26, 18, -14, 30, 3.5, 3.75); b.box('parapet', -26, 18, -14, 18.5, 3.75, 4.75); b.stairs('grate', -13.5, -12, 30, 22, 0, 3.75); b.box('grate', -14, 22, -13.5, 24, 3.5, 3.75);   /* (the stair's top, over to the roof) */
		b.box('crate', -24.5, 26, -23, 28, 0, 1); b.box('console', -18, 28, -16, 29, 0, 1);
		/* the gantry tower: four legs, a deck 3.5 m up with a rail, a stair */
		for (const [x, z] of [[16, 20], [21.5, 20], [16, 25.5], [21.5, 25.5]]) b.box('slate', x, z, x + 0.5, z + 0.5, 0, 3.25);
		b.box('grate', 16, 20, 22, 26, 3.25, 3.5); b.box('bulkhead', 16, 20, 22, 20.5, 3.5, 4.6); b.box('bulkhead', 21.5, 20.5, 22, 26, 3.5, 4.6); b.box('bulkhead', 16, 20.5, 16.5, 23, 3.5, 4.6);
		b.stairs('grate', 16.5, 18, 33, 26, 0, 3.5);
		/* ---- the anchor: the beacon on its plinth, the relays behind it, the quartermaster's console ---- */
		b.box('ward', -3, 33, 3, 39, 0, 0.4); b.box('slate', -1, 35, 1, 37, 0.4, 9.5); b.mark('hazard', -4.5, 31.5, 4.5, 40.5, 0);
		b.box('console', 5, 50, 7, 51, 0, 1.2); b.mark('hazard', 4, 49, 8, 52, 0);
		b.relay(-10, 49); b.relay(0, 50); b.relay(10, 49);
		/* the tear: the one relay of the Riftborn's "side" (where they come in) */
		b.relay(0, -47, 'B');
		/* ---- the lamps: the beacon's bands, the wall's poles (lit at night), the bunker's and the tower's ---- */
		for (const y of [3, 5.5, 8]) b.lamp(0, y, 36, {col: AMBER, k: 1.1, along: 'x', strip: 2.2});
		for (const x of [-27, -18, -8, 8, 18, 27]) b.lamp(x, 6.2, -2.6, {col: WHITE, k: 1.2, pole: true});
		for (const [x, z] of [[-20, 10], [20, 10], [-14, 40], [14, 40]]) b.lamp(x, 5.5, z, {col: WHITE, k: 1, pole: true});
		b.lamp(-20, 3.2, 24, {col: [1, 0.86, 0.64], k: 1, along: 'x', strip: 8}); b.lamp(19, 3.1, 23, {col: AMBER, k: 0.8, along: 'x', strip: 4});
		b.lamp(0, 2.2, -47, {col: VIOLET, k: 1.6, along: 'x', strip: 6});
		/* ---- posts: where the squad stands (fp-bulwark.js picks among them) ---- */
		for (const p of [[-27, -3.75, 4], [-20, -1], [-11.5, -3.75, 4], [-5, -3.75, 4], [0, -3.75, 4], [5, -3.75, 4], [11.5, -3.75, 4], [20, -1], [27, -3.75, 4],
			[-22, 6], [-8, 10], [8, 10], [22, 8], [-16, 14], [16, 14], [-5, 17], [5, 17], [-24, 17], [24, 17],
			[-20, 21, 3.75], [-16, 26, 3.75], [-22, 24], [19, 23, 3.5], [18, 28], [-6, 30], [6, 30], [-12, 34], [12, 34], [0, 44], [-6, 41], [6, 41],
			[-16, -20], [16, -20], [-24, -23.5, 3.25], [0, -12], [-12, -15], [12, -15]]) b.post(...p);
	}};
const PLACES = {shafts: SHAFTS, market: MARKET, galleries: GALLERIES, habitat: HABITAT, corewatch: COREWATCH}, made = {};
/* a place, built the first time it's wanted */
const field = id => PLACES[id] ? made[id] || (made[id] = place(PLACES[id])) : null;
const RiftFpHalls = {field, place, PLACES, STEP, TALL};
if (isNode) module.exports = RiftFpHalls; else root.RiftFpHalls = RiftFpHalls;
})(typeof window != 'undefined' ? window : globalThis);
