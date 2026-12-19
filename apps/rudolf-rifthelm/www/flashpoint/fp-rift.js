/* ===== Rifthelm: Flashpoint: the Riftborn on foot, as they look (docs/plan-flashpoint.md Part 4b, item 4) =====
   Grown like their ships (meshes.js riftShape, render.js's veins): a dark skin, nothing quite even (the left side a little fuller,
   the left horn longer), horns trailing back from the head, knuckles down the spine, no eyes; arthropods, on jointed legs, their
   bodies in plated segments. render.js runs veins of light over each part, a pulse running down them from head to tail; their
   colour is the kind's tell (fp-bulwark.js KINDS vein; the ordinary ones teal and violet).
   - Each look's parts are made once (made(look)): the body's segments, a head, and one limb segment (a tapered, knuckled prism a
     metre long, scaled to each). pose(u, t) stands them up: the body on its hips, the legs stepping with its walk by a two-bone
     reach for each foot, the arms (Shardlings', Plateholders', the Carapace's, the Seedbearer's) raised to the aim; falling when
     it dies, sinking back into the Rift when recalled.
   - Skitter: low, six-legged, quick. Shardling: upright on two legs, its open palms forward. Plateholder: heavier, a grown shell
     held before it. Swellback: four-legged, its back swollen. Carapace: a giant, its shoulders plated until they crack.
   Seedbearer: thin, the seed held up over its head. Hivewalker: a body 14 m long on six legs, 22 m high.
   (0.15.0) Lancer: tall and thin, a spine-lance as long as itself in its right hand, its tip glowing as it charges. Sporecaster:
   hunched, a swollen sac on its back. Pilferer: lean and quick, low to the ground, what it stole held to its chest. Harrow: 4.5 m,
   gaunt, its arms long, its horns longer. And Core Security's sentry turret (sentry()): three legs, a turret, a barrel.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Me = isNode ? require('../meshes.js') : root.RiftMeshes;
const SKIN = [0.07, 0.062, 0.092, 0], BELLY = [0.045, 0.045, 0.06, 0], HORN = [0.11, 0.1, 0.12, 0], SHELL = [0.16, 0.17, 0.2, 0];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => a.map(x => x * k);
/* a body grown along z (tail at -L/2, head at +L/2): prof(t) gives its half width, half height and how far its middle is raised */
function sweep(L, prof, o) {
	o = o || {}; const N = o.N || 12, M = o.M || 10, m = new Me.Mesh(), P = [];
	for (let i = 0; i <= N; i++) { const t = i / N, p = prof(t), z = -L / 2 + L * t, row = [];
		for (let j = 0; j < M; j++) { const a = j / M * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), left = c < 0 ? 1.07 : 1;
			const kn = s > 0.6 && o.knuckles ? o.knuckles * Math.pow(Math.abs(Math.sin(t * Math.PI * (o.kn || 5))), 3) * (s - 0.6) / 0.4 : 0;
			/* the segments: a little waist between each */
			const seg = o.segs ? 1 - 0.12 * Math.pow(Math.abs(Math.cos(t * Math.PI * o.segs)), 8) : 1;
			row.push([p.w * c * left * seg, p.y + (s > 0 ? p.h * s * seg + kn : p.h * (o.flat || 0.7) * s * seg), z]) } P.push(row) }
	for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = (j + 1) % M, top = Math.sin((j + 0.5) / M * 2 * Math.PI) > 0, col = top ? SKIN : BELLY;
		m.tri(P[i][j], P[i + 1][k], P[i][k], col); m.tri(P[i][j], P[i + 1][j], P[i + 1][k], col) }
	for (const [i, d] of [[0, -1], [N, 1]]) { const c = [0, P[i].reduce((a, q) => a + q[1], 0) / M, P[i][0][2]]; for (let j = 0; j < M; j++) { const k = (j + 1) % M; if (d > 0) m.tri(c, P[i][j], P[i][k], BELLY); else m.tri(c, P[i][k], P[i][j], BELLY) } }
	return m }
/* a horn: from a root, swept back and drooping, tapering to a point */
function horn(m, at, len, out, droop) { const R = 0.09 * len, n = 6, tip = add(at, [out * len * 0.35, -droop * len, -len]);
	const ax = norm(sub(tip, at)), u = norm(cross(ax, [0, 1, 0])), v = cross(u, ax), ring = []; for (let j = 0; j < n; j++) { const a = j / n * 2 * Math.PI; ring.push(add(at, add(mul(u, Math.cos(a) * R), mul(v, Math.sin(a) * R)))) }
	for (let j = 0; j < n; j++) m.tri(ring[j], ring[(j + 1) % n], tip, HORN) }
/* one limb segment, a metre long along z, a unit round (scaled), tapering, a knuckle at its root */
function limb() { const m = new Me.Mesh(), n = 6, rings = [[0, 1.15], [0.12, 0.9], [0.6, 0.72], [1, 0.42]].map(([z, r]) => Array.from({length: n}, (_, j) => { const a = j / n * 2 * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r * 0.85, z] }));
	for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; m.tri(rings[i][j], rings[i + 1][k], rings[i][k], SKIN); m.tri(rings[i][j], rings[i + 1][j], rings[i + 1][k], SKIN) }
	const e = rings[3], c = [0, 0, 1.08]; for (let j = 0; j < n; j++) m.tri(e[j], e[(j + 1) % n], c, SKIN); return m }
/* an open palm: a flat spread of three fingers, facing +z */
function palm() { const m = new Me.Mesh(); for (const a of [-0.5, 0, 0.5]) { const b = [Math.sin(a) * 0.05, 0, 0], tip = [Math.sin(a) * 0.5, Math.cos(a) * 0.06, Math.cos(a) * 0.5 + 0.1]; m.tri(add(b, [-0.09, 0, 0]), add(b, [0.09, 0, 0]), tip, SKIN); m.tri(add(b, [0.09, 0, 0]), add(b, [-0.09, 0, 0]), tip, BELLY) } return m }
/* a Plateholder's shell: a curved shield of grown plate, 1.2 m across, 1.5 m high, facing +z */
function shell() { const m = new Me.Mesh(), N = 6, M = 5, P = []; for (let i = 0; i <= N; i++) { const row = []; for (let j = 0; j <= M; j++) { const a = (i / N - 0.5) * 1.6, y = j / M; row.push([Math.sin(a) * 0.7 * (1 - 0.15 * Math.abs(y - 0.5)), y * 1.5 - 0.75, Math.cos(a) * 0.35 - 0.35 + 0.08 * Math.sin(y * Math.PI)]) } P.push(row) }
	for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { m.tri(P[i][j], P[i + 1][j + 1], P[i + 1][j], SHELL); m.tri(P[i][j], P[i][j + 1], P[i + 1][j + 1], SHELL); m.tri(P[i][j], P[i + 1][j], P[i + 1][j + 1], SKIN); m.tri(P[i][j], P[i + 1][j + 1], P[i][j + 1], SKIN) } return m }
/* the looks: each body's sweep and head, its hips and shoulders (in the body's own frame: x right, y up, z ahead), legs and arms */
/* an upright body, tail (its hips) at t 0 and its shoulders near t 1: a narrow waist, broad shoulders, a rounded top */
const upright = (w, h) => t => { const sh = Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.5), cap = t > 0.86 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.86) / 0.14, 2))) : 1, hipK = t < 0.15 ? 0.75 + t / 0.15 * 0.25 : 1;
	return {w: w * (0.42 + 0.58 * sh) * cap * hipK + 0.01, h: h * (0.55 + 0.45 * sh) * cap * hipK + 0.01, y: -h * 0.15 * Math.sin(t * Math.PI)} };
const LOOKS = {
	skitter: {L: 1.0, prof: t => ({w: 0.26 * Math.sin(Math.min(1, t * 1.2 + 0.08) * Math.PI) + 0.03, h: 0.13 * Math.sin(t * Math.PI) + 0.03, y: 0}), seg: 3, knuckles: 0.05, hip: 0.38, head: {L: 0.28, w: 0.11, at: 0.55, horns: 0.32},
		legs: [[0.15, 0.25, 0.32, 0.6, 0.3], [0.17, 0, 0.36, 0.6, 0.32], [0.15, -0.25, 0.32, 0.5, 0.3]], legR: 0.035, stride: 0.3, lift: 0.12},
	shardling: {L: 0.95, up: true, prof: upright(0.27, 0.18), seg: 3, knuckles: 0.06, hip: 1.0, head: {L: 0.34, w: 0.13, at: 0.6, horns: 0.55},
		legs: [[0.16, 0, 0.55, 0.55, 0.25]], legR: 0.06, arms: [0.27, 0.32, 0.38, 0.06], palms: true, stride: 0.42, lift: 0.16},
	plateholder: {L: 1.05, up: true, prof: upright(0.36, 0.24), seg: 3, knuckles: 0.08, hip: 1.05, head: {L: 0.3, w: 0.14, at: 0.62, horns: 0.45},
		legs: [[0.2, 0, 0.6, 0.58, 0.27]], legR: 0.08, arms: [0.33, 0.33, 0.35, 0.075], shell: true, stride: 0.36, lift: 0.14},
	swellback: {L: 2.0, prof: t => ({w: 0.3 + 0.55 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI), 0.8), h: 0.3 + 0.62 * Math.pow(Math.sin(Math.min(1, t * 1.25) * Math.PI), 0.7), y: 0.2 * Math.sin(t * Math.PI)}), seg: 4, knuckles: 0.14, hip: 1.0, head: {L: 0.45, w: 0.2, at: 1.05, horns: 0.6},
		legs: [[0.55, 0.55, 0.75, 0.85, 0.5], [0.55, -0.55, 0.75, 0.8, 0.5]], legR: 0.11, stride: 0.45, lift: 0.18},
	carapace: {L: 1.7, up: true, prof: upright(0.68, 0.46), seg: 4, knuckles: 0.16, hip: 1.75, head: {L: 0.55, w: 0.24, at: 1.1, horns: 1.1},
		legs: [[0.4, 0, 1.0, 1.05, 0.5]], legR: 0.16, arms: [0.62, 0.58, 0.62, 0.15], plates: true, stride: 0.62, lift: 0.24},
	seedbearer: {L: 0.85, up: true, prof: upright(0.2, 0.14), seg: 3, knuckles: 0.05, hip: 0.85, head: {L: 0.28, w: 0.1, at: 0.52, horns: 0.42},
		legs: [[0.13, 0, 0.47, 0.47, 0.2]], legR: 0.05, arms: [0.2, 0.3, 0.32, 0.05], raised: true, stride: 0.34, lift: 0.13},
	lancer: {L: 1.05, up: true, prof: upright(0.24, 0.16), seg: 4, knuckles: 0.07, hip: 1.25, head: {L: 0.36, w: 0.12, at: 0.6, horns: 0.7},
		legs: [[0.16, 0, 0.68, 0.66, 0.24]], legR: 0.055, arms: [0.26, 0.36, 0.42, 0.055], lance: 2.2, stride: 0.5, lift: 0.18},
	sporecaster: {L: 0.9, up: true, prof: upright(0.3, 0.22), seg: 3, knuckles: 0.05, hip: 0.95, head: {L: 0.3, w: 0.13, at: 0.55, horns: 0.4},
		legs: [[0.18, 0, 0.52, 0.52, 0.26]], legR: 0.065, arms: [0.28, 0.3, 0.34, 0.06], sac: 0.42, stride: 0.38, lift: 0.14},
	pilferer: {L: 0.85, up: true, prof: upright(0.2, 0.14), seg: 3, knuckles: 0.05, hip: 0.92, head: {L: 0.3, w: 0.11, at: 0.55, horns: 0.35},
		legs: [[0.15, 0, 0.5, 0.52, 0.22]], legR: 0.05, arms: [0.2, 0.3, 0.34, 0.05], hunch: 0.45, stride: 0.5, lift: 0.2},
	harrow: {L: 1.7, up: true, prof: upright(0.42, 0.26), seg: 5, knuckles: 0.12, hip: 2.1, head: {L: 0.6, w: 0.2, at: 1.2, horns: 1.6},
		legs: [[0.3, 0, 1.15, 1.15, 0.4]], legR: 0.1, arms: [0.46, 0.95, 1.05, 0.09], palms: true, stride: 0.7, lift: 0.3},
	hivewalker: {L: 14, prof: t => ({w: 2.6 + 2.2 * Math.sin(Math.min(1, t * 1.1) * Math.PI), h: 1.6 + 1.5 * Math.sin(t * Math.PI), y: 0}), seg: 5, knuckles: 0.9, hip: 13, head: {L: 3, w: 1.3, at: 7.8, horns: 7},
		legs: [[3.4, 4.5, 9, 11, 6], [3.8, 0, 9.5, 11, 6.5], [3.4, -4.5, 9, 11, 6]], legR: 0.55, stride: 2.6, lift: 1.2, belly: true}};
/* legs: [hip's x out, hip's z along, upper length, lower length, foot's x out from the hip]; arms: [shoulder's x out, upper, fore, girth] */
const MADE = {};
function made(look) { if (MADE[look]) return MADE[look]; const K = LOOKS[look], o = {};
	o.body = sweep(K.L, K.prof, {segs: K.seg, knuckles: K.knuckles, kn: K.seg + 2, N: look == 'hivewalker' ? 18 : 12, M: look == 'hivewalker' ? 14 : 10});
	/* the head: a small sweep, eyeless, its horns trailing back from its crown (the left one longer) */
	const H = K.head; o.head = sweep(H.L, t => ({w: H.w * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.1 + 0.1) * Math.PI)), h: H.w * 0.8 * Math.sin(Math.min(1, t * 1.2 + 0.05) * Math.PI) + H.w * 0.1, y: 0}), {N: 6, M: 8});
	horn(o.head, [-H.w * 0.6, H.w * 0.55, -H.L * 0.1], H.horns * 1.1, -1, 0.18); horn(o.head, [H.w * 0.6, H.w * 0.55, -H.L * 0.1], H.horns, 1, 0.2);
	o.limb = limb(); if (K.palms || K.arms) o.palm = palm(); if (K.shell) o.shell = shell();
	if (K.sac) o.sac = sweep(K.sac * 2, t => ({w: K.sac * Math.sin(Math.min(1, t * 1.05) * Math.PI) + 0.02, h: K.sac * 0.9 * Math.sin(t * Math.PI) + 0.02, y: 0}), {N: 8, M: 10, knuckles: 0.04, kn: 4});
	if (K.plates) o.plate = shell();   /* (its shoulder plates: grown shell, curved over each shoulder) */
	return (MADE[look] = o) }
/* ---------- the pose ---------- */
/* 3×3 column-major (render.js's rot) from three axes, each scaled */
const basis = (x, y, z, sx, sy, sz) => [...mul(x, sx), ...mul(y, sy), ...mul(z, sz)];
const yawM = a => { const c = Math.cos(a), s = Math.sin(a); return {x: [c, 0, -s], y: [0, 1, 0], z: [s, 0, c]} };
const inB = (B, p) => add(add(mul(B.x, p[0]), mul(B.y, p[1])), mul(B.z, p[2]));
/* a limb from a to b (its girth r), turned so that its sides face round the bend's way */
function seg(a, b, r, side) { const d = sub(b, a), L = Math.hypot(...d) || 1e-3, z = mul(d, 1 / L); let x = norm(cross([0, 1, 0], z)); if (!isFinite(x[0]) || Math.hypot(...x) < 0.5) x = norm(cross(side, z)); const y = cross(z, x); return {pos: a, rot: basis(x, y, z, r, r, L)} }
/* two bones from a hip to a foot, the knee out and up */
function reach(hip, foot, a, b, out) { const d = sub(foot, hip), L = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, Math.hypot(...d))), u = norm(d), f = Math.min(L, Math.hypot(...d));
	const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)); let p = norm(sub(out, mul(u, out[0] * u[0] + out[1] * u[1] + out[2] * u[2]))); if (!isFinite(p[0])) p = [0, 1, 0];
	return {knee: add(add(hip, mul(u, x)), mul(p, h)), foot: add(hip, mul(u, f))} }
/* u's parts as render.js items, and its lamps: {parts: [{part, pos, rot, vein}], lamps: [{pos, radius, col, alpha}]}. o: {aimAt
   ([x, y, z] it is aiming at), seed (it carries it), vein (its colour or null), t (the battle's time), dead (seconds since)} */
function pose(u, o) {
	const K = LOOKS[u.look] || LOOKS.shardling, P = made(u.look in LOOKS ? u.look : 'shardling'), k = u.h / (u.look == 'hivewalker' ? 22 : (K.up ? K.hip + K.L + K.head.L * 0.6 : K.hip + K.prof(0.5).h * 2 + 0.05)), t = o.t, out = [];
	const Y = yawM(u.yaw), base = [u.x, u.y, u.z], ph = u.walk || 0, moving = Math.hypot(u.vx || 0, u.vz || 0) > 0.3;
	/* dying: tipping over and settling (the giants slower); recalled: sinking into the ground */
	const dead = o.dead, tip = dead == null ? 0 : Math.min(1, dead / (u.r > 2 ? 2.5 : 0.7)), sink = u.recalled && dead != null ? Math.min(1, dead / 0.6) * u.h : 0;
	const bob = moving && dead == null ? Math.abs(Math.sin(ph)) * K.lift * 0.25 : 0;
	/* the body's frame: upright kinds' bodies stand (their z along the world's y, leaning into the walk) */
	const lean = K.up ? 0.18 + (moving ? 0.12 : 0) + (K.hunch || 0) + (K.sac ? 0.25 : 0) : 0, roll = tip * 1.4 * (u.i % 2 ? 1 : -1);
	let bx = Y.x, by = Y.y, bz = Y.z;
	if (K.up) { const f = Y.z, upv = [0, 1, 0]; bz = norm(add(mul(upv, Math.cos(lean)), mul(f, Math.sin(lean)))); by = norm(add(mul(f, -Math.cos(lean)), mul(upv, Math.sin(lean)))); bx = cross(by, bz) }
	if (roll) { const c = Math.cos(roll), s = Math.sin(roll), nx = add(mul(bx, c), mul(by, s)), ny = add(mul(by, c), mul(bx, -s)); bx = nx; by = ny }
	const B = {x: bx, y: by, z: bz}, hipY = (K.hip + bob) * k * (1 - tip * 0.65) - sink, root = add(base, [0, hipY, 0]);
	const vein = (L, seed) => [(L > 1.01 || L < 0.99 ? 0.6 : 0.35) * (dead == null ? 1 : Math.max(0, 1 - dead / 3)), t, seed, L / 2], V = o.vein || null, sd = (u.i * 7) % 97;   /* (the body's veins at 0.6, the limbs' fainter) */
	const bodyAt = K.up ? add(root, mul(B.z, K.L * k / 2)) : root;
	out.push({part: 'body', pos: bodyAt, rot: basis(B.x, B.y, B.z, k, k, k), vein: vein(K.L, sd), veinC: V});
	const headAt = K.up ? add(root, mul(B.z, (K.L + K.head.L * 0.3) * k)) : add(root, inB(B, [0, K.prof(1).h * 0.4, K.head.at]).map(x => x * k));
	/* the head: on top of an upright body facing ahead (its z the body's forward), or at the front of the rest */
	const hz = K.up ? Y.z : B.z, hy = K.up ? [0, 1, 0] : B.y, hx = cross(hy, hz);
	out.push({part: 'head', pos: headAt, rot: basis(hx, hy, hz, k, k, k), vein: vein(K.head.L, sd + 3), veinC: V});
	/* legs: each foot stepping with the walk (alternate pairs half a stride apart), the knee out and up */
	const legs = K.up ? [[-K.legs[0][0], 0, K.legs[0][2], K.legs[0][3], -K.legs[0][4]], K.legs[0]] : K.legs.flatMap(l => [l, [-l[0], l[1], l[2], l[3], -l[4]]]);
	const hipBase = K.up ? root : root, gy = u.y - sink;
	legs.forEach((l, i) => { const side = Math.sign(l[0]) || 1, phase = ph + (i % 2 ? Math.PI : 0) + Math.floor(i / 2) * (K.up ? 0 : Math.PI / 3) + (side < 0 ? Math.PI : 0) * (K.up ? 0 : 1);
		const hip = add(hipBase, inB(Y, [l[0] * k, K.up ? 0 : -K.prof(0.5).h * 0.3 * k, l[1] * k])), stride = moving && dead == null ? Math.sin(phase) * K.stride * k : 0, lift = moving && dead == null ? Math.max(0, Math.cos(phase)) * K.lift * k : 0;
		const foot = add([u.x, gy + lift, u.z], inB(Y, [(l[0] + l[4]) * k * (1 + tip * 0.6), 0, l[1] * k * 1.15 + stride]));
		const R = reach(hip, foot, l[2] * k, l[3] * k, add([0, 1, 0], inB(Y, [side * 0.9, 0, K.up ? 0.6 : 0]))), r = K.legR * k;
		out.push(Object.assign(seg(hip, R.knee, r, Y.x), {part: 'limb', vein: vein(1, sd + i), veinC: V}), Object.assign(seg(R.knee, R.foot, r * 0.75, Y.x), {part: 'limb', vein: vein(1, sd + i + 9), veinC: V})) });
	/* the Hivewalker's belly, from which the Skitters drop: a lower swell under the body */
	if (K.belly) out.push({part: 'head', pos: add(root, [0, -2.4, 0]), rot: basis(B.x, mul(B.y, -1), mul(B.z, -1), 2.6, 1.6, 1.4), vein: vein(K.head.L, sd + 11), veinC: [0.62, 0.35, 1]});
	/* arms: from the shoulders, to the aim (palms open towards it), up holding the seed, or forward bracing the shell */
	if (K.arms) { const [sx, ua, fa, g] = K.arms, sh = K.up ? add(root, mul(B.z, K.L * 0.82 * k)) : root, tgt = o.aimAt;
		for (const side of [-1, 1]) { const s0 = add(sh, mul(B.x, side * sx * k)); let hand;
			if (o.seed || K.raised && u.seed) hand = add(s0, [side * 0.06 * k, (ua + fa) * 0.92 * k, 0]);
			else if (u.shell && K.shell) hand = add(s0, add(mul(Y.z, (ua + fa) * 0.7 * k), mul(B.x, -side * sx * 0.5 * k)));
			else if (tgt && dead == null) { const d = norm(sub(tgt, s0)); hand = add(s0, mul(d, (ua + fa) * 0.9 * k)) }
			else hand = add(s0, add(mul(Y.z, (ua + fa) * 0.35 * k), [0, -(ua + fa) * 0.75 * k, 0]));
			const R = reach(s0, hand, ua * k, fa * k, add([0, -0.5, 0], mul(Y.z, -0.8)));
			out.push(Object.assign(seg(s0, R.knee, g * k, Y.x), {part: 'limb', vein: vein(1, sd + 20 + side), veinC: V}), Object.assign(seg(R.knee, R.foot, g * 0.8 * k, Y.x), {part: 'limb', vein: vein(1, sd + 23 + side), veinC: V}));
			if (P.palm) { const d = norm(sub(R.foot, R.knee)), x = norm(cross([0, 1, 0], d)), y = cross(d, x); out.push({part: 'palm', pos: R.foot, rot: basis(x, y, d, k * 0.9, k * 0.9, k * 0.9), vein: vein(1, sd + 30), veinC: V}) } } }
	/* (0.15.0) a Sporecaster's sac, on its back; a Lancer's lance, from its right hand to its aim (glowing as it charges, o.charge 0 to 1) */
	if (K.sac) out.push({part: 'sac', pos: add(add(root, mul(B.z, K.L * 0.6 * k)), mul(B.y, -K.prof(0.6).h * 1.2 * k)), rot: basis(B.x, B.z, mul(B.y, -1), k, k, k), vein: vein(K.sac * 2, sd + 60), veinC: [0.66, 0.4, 1]});
	if (K.lance && dead == null) { const hand = add(add(root, mul(B.z, K.L * 0.7 * k)), mul(Y.x, 0.32 * k)), tgt = o.aimAt, dir = tgt ? norm(sub(tgt, hand)) : norm(add(Y.z, [0, 0.9, 0])), tip = add(hand, mul(dir, K.lance * k));
		out.push(Object.assign(seg(add(hand, mul(dir, -0.4 * k)), tip, 0.045 * k, Y.x), {part: 'limb', vein: [0.6 + (o.charge || 0) * 2.5, t, sd + 70, 0.5], veinC: o.charge ? [1, 0.75, 0.45] : null, lanceTip: tip})) }
	/* the shell held before it */
	if (K.shell && u.shell) out.push({part: 'shell', pos: add(add(root, mul(Y.z, 0.62 * k)), [0, 0.45 * k, 0]), rot: basis(Y.x, [0, 1, 0], Y.z, k, k, k), vein: vein(1.5, sd + 40), veinC: [0.78, 0.96, 1]});
	/* the Carapace's plates over its shoulders, while they hold */
	if (K.plates && u.plates > 0) for (const side of [-1, 1]) { const out2 = mul(B.x, side), at = add(add(root, mul(B.z, K.L * 0.84 * k)), mul(B.x, side * 0.62 * k)), fw = cross(out2, [0, 1, 0]).map(x => x * side);
		out.push({part: 'plate', pos: at, rot: basis(mul(fw, side), [0, 1, 0], out2, 0.55 * k, 0.42 * k, 0.55 * k), vein: vein(1.5, sd + 50), veinC: [0.55, 0.62, 0.7]}) }
	return out }
/* the tear in the Rift: a jagged slit of violet light 6 m high, brighter at its heart (its colours glow: render.js's fourth channel) */
function tear() { const m = new Me.Mesh(), N = 14, P = []; let w = 0;
	for (let i = 0; i <= N; i++) { const y = i / N * 6, k = Math.sin(i / N * Math.PI), j = (Math.sin(i * 2.7) * 0.35 + Math.sin(i * 1.3) * 0.2) * k; w = 0.15 + 1.1 * Math.pow(k, 1.4); P.push([j - w, y, j + w, j]) }
	for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], edge = [0.55, 0.3, 1, 1], core = [0.92, 0.84, 1, 1];
		for (const z of [0.02, -0.02]) { m.quad([a[0], a[1], z], [a[3], a[1], z], [b[3], b[1], z], [b[0], b[1], z], [edge, core, core, edge]); m.quad([a[3], a[1], z], [a[2], a[1], z], [b[2], b[1], z], [b[3], b[1], z], [core, edge, edge, core]) } }
	return m }
/* (0.15.0) Core Security's sentry turret: three slate legs, a white turret with an amber band, a dark barrel; its base at y 0,
   the turret's pivot at 0.75 m, facing +z (the turret and barrel a part of their own, turned to its yaw) */
function sentry() { const base = new Me.Mesh(), top = new Me.Mesh(), SL = [0.27, 0.3, 0.34, 0], WH = [0.82, 0.82, 0.78, 0], AM = [0.95, 0.62, 0.18, 0], DK = [0.08, 0.08, 0.09, 0];
	const box = (m, x0, y0, z0, x1, y1, z1, c) => { const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
		for (const [a, b, cc, d] of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]]) m.quad(P[a], P[b], P[cc], P[d], c) };
	for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * Math.PI, x = Math.sin(a) * 0.5, z = Math.cos(a) * 0.5; base.tri([x * 0.15, 0.72, z * 0.15], [x - 0.04, 0, z], [x + 0.04, 0, z + 0.04], SL); base.tri([x * 0.15, 0.72, z * 0.15], [x + 0.04, 0, z + 0.04], [x - 0.04, 0, z], SL) }
	box(base, -0.09, 0.55, -0.09, 0.09, 0.75, 0.09, SL);
	box(top, -0.24, -0.02, -0.28, 0.24, 0.26, 0.24, WH); box(top, -0.245, 0.06, -0.285, 0.245, 0.11, 0.245, AM); box(top, -0.05, 0.08, 0.24, 0.05, 0.16, 0.85, DK); box(top, -0.15, 0.26, -0.15, 0.15, 0.32, 0.1, SL);
	return {base, top} }
const RiftFpRift = {LOOKS, made, pose, sweep, limb, palm, shell, tear, sentry};
if (isNode) module.exports = RiftFpRift; else root.RiftFpRift = RiftFpRift;
})(typeof window != 'undefined' ? window : globalThis);
