/* ===== Rifthelm: Flashpoint: what the battle looks like (docs/plan-flashpoint.md Part 3b; Stage A) =====
   A frame for render.js from the battle's state (fp-battle.js): the camera over the shoulder (1.9 m back, 0.7 m to
   the side, 1.4 m and 0.5 m aiming down the sights, which side by the player's choice; pulled in where a rock or wall
   is behind) or at the eyes (first person, the weapon in view), the field, every soldier stood up from their parts and moved (walking, running, crouching, aiming,
   falling, lying downed, a clone phasing in), the cannon turned to the side that holds it, bolts' streaks and flashes,
   the pulses climbing to the carriers overhead.
   (0.5.0, Part 3b) Each weapon in hand: raised to the eye on its own sight in first person, or braced at the hip (the heavy
   ones); the coil marksman's 4x scope as a scope view whichever view is chosen; every weapon jumping with its shots (0.7.0: with whichever
   sight is on it), a
   gatling's barrels turning, a charge lighting the cells, steam while it vents; slugs, rockets and what they trail.
   (0.8.0, Part 2b, items 2, 3 and 8) In first person the player's own arms hold the weapon by its grips (fp-body.js arms),
   dirtied with it from the hands up as the battle goes on; and the bash, seen from inside and out.
   (0.10.0, Part 4c) A confined place (fp-halls.js) drawn by fp-hallview.js's meshes in place of the open field, its cannon and
   carriers; soldiers in it lit by its lamps; the near plane brought in to 12 cm and the weapon in hand drawn small and close
   (the same on the screen), so that neither it nor the view goes through a wall; rain and snow only under the open sky.
   (0.14.0, Part 4b) Bulwark: the Riftborn (fp-rift.js), their bolts of light, the tear they come out of, the seed (carried over its
   bearer's head, lying where it fell, glowing brighter as it is planted), the beacon's light, the residue drifting to the squad,
   and Plateholders' shells lying where they were knocked.
   y is up here; render.js takes any frame, so the ground's own is used throughout.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Bd = isNode ? require('./fp-body.js') : root.RiftFpBody;
const Dm = isNode ? require('./fp-damage.js') : root.RiftFpDamage, Hv = isNode ? require('./fp-hallview.js') : root.RiftFpHallView;
const Cv = isNode ? require('./fp-convoy.js') : root.RiftFpConvoy;   /* (0.16.0) */
const Lk = isNode ? require('./fp-look.js') : root.RiftFpLook;   /* (0.33.0) */
const Af = isNode ? require('./fp-afar.js') : root.RiftFpAfar;   /* (Stage D, Part D10) */
const Ob = isNode ? require('./fp-orbit.js') : root.RiftFpOrbit;   /* (0.24.0) */
const Sk = isNode ? require('./fp-sky.js') : root.RiftFpSky;   /* (Stage D, Part D10) */
const Rf = isNode ? require('./fp-rift.js') : root.RiftFpRift, Bw = isNode ? require('./fp-bulwark.js') : root.RiftFpBulwark;
const Ar = isNode ? require('./fp-arms.js') : root.RiftFpArms, Mo = isNode ? require('./fp-models.js') : root.RiftFpModels, Fd = isNode ? require('./fp-field.js') : root.RiftFpField, B = isNode ? require('./fp-battle.js') : root.RiftFpBattle;
/* ---------- 3×3 matrices, column-major (render.js's rot) ---------- */
const mul = (a, b) => { const o = new Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o };
const app = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c] };
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c] };
const LEVER = 0.95;   /* (0.28.0: how far a lever swings down and forward, rad) */
const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1] };
const scl = (m, k) => m.map(x => x * k);
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* a camera's quaternion [w, x, y, z] from its right, up and forward (render.js basis: r × u = f) */
function quat(r, u, f) { const m00 = r[0], m11 = u[1], m22 = f[2], tr = m00 + m11 + m22; let w, x, y, z;
	if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = 0.25 * s; x = (u[2] - f[1]) / s; y = (f[0] - r[2]) / s; z = (r[1] - u[0]) / s }
	else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; w = (u[2] - f[1]) / s; x = 0.25 * s; y = (u[0] + r[1]) / s; z = (f[0] + r[2]) / s }
	else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; w = (f[0] - r[2]) / s; x = (u[0] + r[1]) / s; y = 0.25 * s; z = (f[1] + u[2]) / s }
	else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; w = (r[1] - u[0]) / s; x = (f[0] + r[2]) / s; y = (f[1] + u[2]) / s; z = 0.25 * s }
	return [w, x, y, z] }
const dirOf = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
/* ---------- the camera (Part 3b, item 2) ----------
   cam: {yaw, pitch, ads (0..1), side (1 right shoulder, -1 left), fp (first person), kick (the view's recoil, radians up),
   sway ([across, up], radians: a long sight's at close range, fp-battle.js swayOf)} */
function camera(S, u, cam) {
	const lying = u.state != 'alive' && u.state != 'pod';
	/* lying (downed, or the body after termination): from above and behind, looking down on it */
	const sw = !lying && cam.sway || [0, 0], ads = cam.ads || 0, back = 1.9 - 0.5 * ads, over = (0.72 - 0.22 * ads) * (cam.side || 1), pitch = lying ? Math.min(cam.pitch, -0.55) : cam.pitch + (cam.kick || 0) + sw[1];
	const f = dirOf(cam.yaw + sw[0], pitch), r = norm(cross([0, 1, 0], f)), up = cross(f, r);
	const hk = Bd.skel(u.build || 'balanced', (u.suit && u.suit.size) || 'medium').h;   /* (0.6.0: the eyes at the body's own height) */
	const eye = [u.x, u.y + (lying ? 0.6 : B.eyeH(u) * hk + 0.22), u.z];
	let back2 = lying ? 4.2 : back;
	/* first person (Part 1, item 1): the camera at the eyes */
	const Ws = u.suit.w[u.weapon], scope = Ws.sight == 'scope' && ads > 0.6;
	/* (0.9.0) the player's field of view (fp-settings.js: over the shoulder; first person 8° more) */
	const sh0 = cam.fov || 62, fp0 = sh0 + 8;   /* (0.7.0: the sight on the weapon, fp-arms.js OPTICS) */
	if ((cam.fp || scope) && !lying) { const e2 = [u.x, u.y + B.eyeH(u) * hk, u.z], w = Ws.aim || 56; return {p: e2, q: quat(r, up, f), f, r, u: up, fov: scope ? w : Ws.sight == 'scope' ? fp0 - 14 * ads : fp0 - (fp0 - w) * ads, eye: e2, fp: true, scope} }
	const want = add(add(eye, f.map(x => -x * back2)), r.map(x => x * (lying ? 0 : over)));
	/* pulled in front of whatever is behind */
	const FL = S.F || Fd; let bk = FL.blocked(eye[0], eye[1], eye[2], want[0], want[1], want[2]);
	/* (0.10.0: indoors, looked for a little wider than a line, so the view's corner doesn't go into a wall beside it) */
	if (FL.CLOSE) for (const o of [[0.22, 0], [-0.22, 0], [0, 0.2], [0, -0.2]]) { const q = add(want, add(r.map(x => x * o[0]), up.map(x => x * o[1]))), b2 = FL.blocked(eye[0], eye[1], eye[2], q[0], q[1], q[2]); if (b2 && (!bk || b2.k < bk.k)) bk = b2 }
	let p = want; if (bk) { const k = Math.max(FL.CLOSE ? 0.04 : 0.15, bk.k - 0.12); p = [eye[0] + (want[0] - eye[0]) * k, eye[1] + (want[1] - eye[1]) * k, eye[2] + (want[2] - eye[2]) * k] }
	if (!FL.CLOSE) p[1] = Math.max(p[1], FL.groundAt(p[0], p[2]) + 0.25);
	return {p, q: quat(r, up, f), f, r, u: up, fov: sh0 - (Ws.sight == 'brace' ? 4 : 10) * ads, eye} }
/* what the sights are on: the first thing along the camera's centre line (for the shot's direction from the eye) */
function aimPoint(S, C, me) {
	const far = add(C.p, C.f.map(x => x * 220)), b = (S.F || Fd).blocked(C.p[0], C.p[1], C.p[2], far[0], far[1], far[2]); let best = b ? Math.hypot(b.x - C.p[0], b.y - C.p[1], b.z - C.p[2]) : 220;
	for (const e of S.units) { if (e == me || !(e.state == 'alive' || e.state == 'downed')) continue; const P = B.bodyOf(e), t1 = B.rayHits(C.p, C.f, P.a, P.b, P.r), t2 = B.rayHits(C.p, C.f, P.head, P.head, 0.16); for (const t of [t1, t2]) if (t != null && t < best && t > 1.2) best = t }
	const gn = B.API.guns.onLine(S, me.side, me.id, C.p, C.f, best, B.rayHits); if (gn && gn.t > 1.2) best = gn.t;   /* (Stage D, Part D10: a turret) */
	return add(C.p, C.f.map(x => x * best)) }
/* (Stage D, Part D10, item 1) models with a version for afar (fp-afar.js): what each may lose of its size, in metres (the Riftborn's
   parts: a share of the part's own reach, since they come from 0.8 to 22 m high). Drawn so once that is less than a pixel */
const FAR = {gun: 0.04, body: 0.08, rift: 0.05, limb: 0.1, cannon: 0.1, ship: 3, relay: 0.1, core: 0.05, pod: 0.2, turret: 0.1};
function both(V, id, m, g) { V.R.upload(id, m); V.R.upload(id + ':far', Af.afar(m, g)); V.afar[id] = {g, r: Af.reach(m)} }
const riftUp = (V, look) => { const P = Rf.made(look); for (const k in P) both(V, 'rift:' + look + ':' + k, P[k], k == 'limb' ? FAR.limb : FAR.rift * Af.reach(P[k])); V.rift[look] = 1 };
/* ---------- the view ---------- */
function create(R, opts) {
	const cols = opts.cols;   /* {A: {field, second, visor}, B: {...}} */
	const V = {R, cols, partsOf: {}, t0: 0, night: opts.night || 0, lite: opts.lite != null ? !!opts.lite : !!R.software, noFlash: false};   /* (0.9.0: lite, low quality or a software renderer; noFlash, reduced flashing) */
	/* (0.6.0) the soldiers' bodies (fp-body.js) are built when first seen: by people, frame, side, wear and dirt step */
	V.bodies = {}; V.st = {}; V.budget = 0; V.guns = {};
	V.afar = {}; const up = (id, m, g) => both(V, id, m, g);
	for (const [id, g] of Object.entries(Mo.GUNS)) { up('gun:' + id, g.mesh, FAR.gun); if (g.barrels) up('gun:' + id + ':b', g.barrels, FAR.gun); if (g.cyl) up('gun:' + id + ':c', g.cyl, FAR.gun); if (g.lev) up('gun:' + id + ':l', g.lev, FAR.gun); for (const [k, part] of [['d', 'drum'], ['g', 'gate'], ['s', 'ladder'], ['v', 'cover'], ['r', 'rod'], ['e', 'sel'], ['t', 'trg']]) if (g[part]) up('gun:' + id + ':' + k, g[part], FAR.gun); if (g.mags) for (const f in g.mags) up('gun:' + id + ':m:' + f, g.mags[f], FAR.gun) }
	R.upload('rcase', Mo.rcase());   /* (0.32.0) */
	R.upload('rocket', Mo.rocket()); R.upload('smoke', Mo.puff([0.5, 0.49, 0.48])); R.upload('steam', Mo.puff([0.82, 0.85, 0.88])); R.upload('trailCoil', Mo.bolt([0.5, 0.78, 1])); R.upload('nade', Mo.grenade()); R.upload('lgren', Mo.lgrenade()); R.upload('beamN', Mo.bolt([0.9, 0.84, 1]));
	V.turn = {}; V.drum = {};
	V.F = opts.field && opts.field.CLOSE ? opts.field : null;
	/* (0.16.0) a Dreadnought road: its ground and what stands on it drawn as the open field's are; the convoy in each side's colours */
	V.road = opts.field && opts.field.ROAD_FIELD ? opts.field : null; Mo.use(V.road);
	if (V.road) { for (const sd of ['A', 'B']) { R.upload('crawler' + sd, Af.afar(Cv.crawler(cols[sd]), 0)); R.upload('turret' + sd, Cv.turret(cols[sd])); R.upload('convoyCarrier' + sd, Af.afar(Cv.carrier(cols[sd]), 0)) } R.upload('wreck', Af.afar(Cv.crawler(cols.A, true), 0)); R.upload('uplink', Cv.uplink()) }
	/* (Stage D, Part D10: the convoy is too big to be seen from far enough for less: only what lies inside its own boxes is left out) */
	/* (0.11.1: each piece made around its own middle, so the renderer also leaves out what is past the screen's edges) */
	/* (0.11.2) and each piece again as it is seen from afar (fp-hallview.js far), drawn past 28 m (12 at low quality) */
	if (V.F) { const upHall = (list, tag) => { for (const p of list) { const P = p.mesh.p; for (let i = 0; i < P.length; i += 3) { P[i] -= p.c[0]; P[i + 1] -= p.c[1]; P[i + 2] -= p.c[2] } R.upload(p.id + tag, p.mesh); delete p.mesh } return list };
		V.hall = upHall(Hv.build(V.F, {night: opts.night || 0, lite: V.lite}), ''); V.hallFar = {}; for (const p of upHall(Hv.build(V.F, {night: opts.night || 0, lite: true, far: true}), ':far')) V.hallFar[p.id] = p }
	else { const ob = Mo.obstacles(); R.upload('works', ob.works); tiles(V, R);
	if (!V.road) { up('gunPost', Cv.post(), FAR.turret); up('gunPostX', Cv.post(true), FAR.turret); for (const [k, c] of [['A', cols.A], ['B', cols.B], ['N', null]]) up('gunHead' + k, Cv.head(c), FAR.turret); up('gunHeadX', Cv.head(null, true), FAR.turret) }   /* (Stage D, Part D10) */
	const cn = Mo.cannon(); up('cannonBase', cn.base, FAR.cannon); up('cannonBarrel', cn.barrel, FAR.cannon); }
	R.upload('beacon', Mo.beacon()); up('relay', Mo.relay(), FAR.relay); up('relayCore', Mo.relayCore(), FAR.core); up('pod', Mo.pod(), FAR.pod); R.upload('sky', Mo.sky(null, 0, V.lite));
	up('carrierA', Mo.carrier(cols.A), FAR.ship); up('carrierB', Mo.carrier(cols.B), FAR.ship);
	/* each side's light (visors, beacons, bolts, the HUD's marks): its field colour brightened; the enemy's turned to a
	   warning red when the two are hard to tell apart */
	const hex = Mo.hex, bright = c => { const v = hex(c), m = Math.max(...v) || 1; return v.map(x => 0.2 + 0.8 * x / m) };
	const gA = bright(cols.A.field), gB0 = bright(cols.B.field), apart = Math.hypot(gA[0] - gB0[0], gA[1] - gB0[1], gA[2] - gB0[2]);
	V.own = {A: gA, B: apart < 0.6 ? [1, 0.36, 0.3] : gB0};
	/* (0.9.0) the sides' light in a colour-blind palette (fp-settings.js PALETTES), or their own */
	V.setPalette = P => { V.glow = {A: (P ? P.A : V.own.A).slice(), B: (P ? P.B : V.own.B).slice(), N: [0.85, 0.85, 0.8]};
		V.boltCol = {A: V.glow.A.map(x => Math.min(1, x * 1.1)), B: V.glow.B.map(x => Math.min(1, x * 1.1))};
		R.upload('boltA', Mo.bolt(V.boltCol.A.map(x => 0.55 + 0.45 * x))); R.upload('boltB', Mo.bolt(V.boltCol.B.map(x => 0.55 + 0.45 * x))) };
	V.setPalette(opts.palette || null);
	R.upload('flash', Mo.flash('#ffd9a0'));
	/* (0.14.0) Bulwark's: the Riftborn's bolts, the seed, the tear; the Riftborn themselves as each look is first seen */
	if (V.F && V.F.ANCHOR) { R.upload('boltR', Mo.bolt([0.78, 0.6, 1])); R.upload('seed', Mo.flash('#b48cff')); R.upload('tear', Rf.tear()); V.rift = {};
		/* (0.15.0) the Lancer's bolt, the Sporecaster's globs, sentries */ R.upload('boltL', Mo.bolt([1, 0.78, 0.5])); R.upload('glob', Mo.flash('#9a6cff')); const st = Rf.sentry(); R.upload('sentry:base', st.base); R.upload('sentry:top', st.top);
		/* (0.35.0) the gates and the wall's weak stretches, in each step of their wear */ for (const b of V.F.BREAKS || []) for (let k = 0; k < 4; k++) R.upload('wall:' + b.id + ':' + k, Hv.breakMesh(b, k)) }
	return V }
/* (0.14.0) one of the Riftborn as items: its parts posed (fp-rift.js), lit where it stands, its veins in its kind's colour; a
   few points of its light so it shows far off */
function riftItems(V, S, u, items, t) {
	const look = u.look in Rf.LOOKS ? u.look : 'shardling'; if (!V.rift[look]) riftUp(V, look);
	const K = Bw.KINDS[u.kind] || {}, dead = u.state == 'dead' ? Math.max(0, t - (u.goneAt - (u.kind == 'hivewalker' ? 9 : u.recalled ? 0.6 : 4))) : null, i0 = items.length;
	const aim = u.aim && u.state == 'alive' ? [u.aim.x, u.aim.y + 1.2, u.aim.z] : null, charge = u.charge != null && dead == null ? Math.min(1, (t - u.charge) / 2) : 0, red = u.surged ? [1, 0.22, 0.16] : null;
	for (const q of Rf.pose(u, {t, aimAt: aim, seed: u.seed, vein: red || K.vein, dead, charge})) { items.push({id: 'rift:' + look + ':' + q.part, pos: q.pos, rot: q.rot, light: LIGHT, amb: AMB_U, vein: q.vein, veinC: q.veinC && !q.lanceTip ? (red || q.veinC) : q.veinC});
		/* (0.15.0) the lance's tip, glowing brighter as it charges */ if (q.lanceTip && charge) V.lamps.push({pos: q.lanceTip, radius: 0.15 + charge * 0.5, col: [1, 0.7, 0.4], alpha: 0.95, min: 0.003}) }
	/* what a Pilferer carries, held to its chest; a Harrow bracing, its head alight */
	if (u.loot && dead == null) { const p = [u.x + Math.sin(u.yaw) * 0.35, u.y + u.h * 0.55, u.z + Math.cos(u.yaw) * 0.35]; if (u.loot.kind == 'sentry') items.push({id: 'sentry:top', pos: p, rot: [0.7, 0, 0, 0, 0.7, 0, 0, 0, 0.7], light: LIGHT, amb: AMB_U}); V.lamps.push({pos: p, radius: 0.25, col: [0.35, 1, 0.42], alpha: 0.8, min: 0.003}) }
	if (u.brace != null && dead == null) V.lamps.push({pos: [u.x, u.y + u.h * 0.95, u.z], radius: 0.6 + 0.5 * Math.min(1, (t - u.brace) / 2), col: [1, 0.25, 0.18], alpha: 0.9, min: 0.004});
	lit(V, items, i0, u.x, u.y + Math.min(2, u.h * 0.5), u.z);
	if (dead == null && u != V.me) { const c = K.vein || [0.4, 0.95, 0.85], beat = 0.55 + 0.45 * Math.sin(t * 3 - u.i); V.lamps.push({pos: [u.x, u.y + u.h * 0.8, u.z], radius: Math.max(0.05, u.r * 0.12), col: c, alpha: 0.7 * beat, min: 0.0015}) }
	if (u.recalled && dead != null) V.lamps.push({pos: [u.x, u.y + 0.3, u.z], radius: u.r * 1.6 * (1 - Math.min(1, dead / 0.6)), col: [0.62, 0.35, 1], alpha: 0.8}) }
/* (0.14.0) Bulwark's field: the tear, the beacon's light, the seed, the residue, the shells */
function bulwarkItems(V, S, t, items) {
	const bw = S.bw, F = V.F, tr = F.RELAYS.find(r => r.side == 'B'), A = F.ANCHOR; if (!bw) return;
	items.push({id: 'tear', pos: [tr.x, tr.y + 0.2, tr.z], rot: [1 + 0.05 * Math.sin(t * 1.7), 0, 0, 0, 1, 0, 0, 0, 1], light: LIGHT, amb: 1});
	for (let i = 0; i < 3; i++) V.lamps.push({pos: [tr.x, tr.y + 1.2 + i * 1.6, tr.z], radius: 1.8 - i * 0.3 + 0.3 * Math.sin(t * 2.3 + i), col: [0.6, 0.35, 1], alpha: 0.6, min: 0.004});
	const sd = bw.seed, planting = sd && sd.state == 'planting';
	V.lamps.push({pos: [A.x, 9.8, A.z], radius: 0.9 + (planting ? 0.6 * Math.sin(t * 10) : 0.15 * Math.sin(t * 2)), col: planting ? [0.75, 0.4, 1] : [1, 0.72, 0.32], alpha: 0.95, min: 0.004});
	if (sd && sd.state != 'home' && sd.state != 'planted') { const lying = sd.state == 'dropped', y = lying ? sd.y + 0.35 + 0.08 * Math.sin(t * 3) : sd.y + 0.55, k = planting ? 0.3 + 0.25 * sd.plant / Bw.PLANT : 0.3;
		items.push({id: 'seed', pos: [sd.x, y, sd.z], rot: [k, 0, 0, 0, k, 0, 0, 0, k], light: LIGHT, amb: 1}); V.lamps.push({pos: [sd.x, y, sd.z], radius: 0.6 + 0.2 * Math.sin(t * 5), col: [0.7, 0.45, 1], alpha: 0.85, min: 0.004}) }
	/* (0.35.0) the gates and the wall as they stand (a puff of dust where one was just hit) */
	for (const w of bw.walls || []) { const br = (F.BREAKS || []).find(b => b.id == w.id); if (!br) continue; const i0 = items.length, cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2;
		items.push({id: 'wall:' + w.id + ':' + w.step, pos: [0, 0, 0], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], light: LIGHT, amb: AMB_U}); lit(V, items, i0, cx, 1.5, cz + (w.kind == 'gate' ? -1.2 : -1.6));
		if (t - w.hitAt < 0.35 && !w.broken) V.lamps.push({pos: [cx + Math.sin(w.hitAt * 7.3) * (w.x1 - w.x0) * 0.3, 1.2 + Math.abs(Math.sin(w.hitAt * 3.1)) * 2, w.z0 - 0.3], radius: 0.5, col: [0.95, 0.75, 0.45], alpha: 0.6 * (1 - (t - w.hitAt) / 0.35), min: 0.003}) }
	for (const m of bw.motes) V.lamps.push({pos: [m.x, m.y + 0.1 * Math.sin(t * 4 + m.x), m.z], radius: 0.12, col: [0.62, 0.4, 1], alpha: 0.9, min: 0.002});
	/* (0.15.0) sentries (the turret turned to its yaw; a flash as it fires; sparks while stunned), globs in flight, what was dropped */
	for (const st of bw.sentries) { if (st.state != 'alive') continue; const c = Math.cos(st.yaw), sn = Math.sin(st.yaw), i0 = items.length, k = 0.9 + 0.1 * st.tier;
		items.push({id: 'sentry:base', pos: [st.x, st.y, st.z], rot: [k, 0, 0, 0, k, 0, 0, 0, k], light: LIGHT, amb: AMB_U}, {id: 'sentry:top', pos: [st.x, st.y + 0.75 * k, st.z], rot: [c * k, 0, -sn * k, 0, k, 0, sn * k, 0, c * k], light: LIGHT, amb: AMB_U}); lit(V, items, i0, st.x, st.y + 0.8, st.z);
		if (t - st.firedAt < 0.06) V.lamps.push({pos: [st.x + sn * 0.9, st.y + 0.9, st.z + c * 0.9], radius: 0.25, col: [1, 0.85, 0.5], alpha: 0.9, min: 0.003});
		if (st.stunT > 0) V.lamps.push({pos: [st.x, st.y + 1.15 + 0.1 * Math.sin(t * 20), st.z], radius: 0.18, col: [0.7, 0.85, 1], alpha: 0.6 + 0.4 * Math.sin(t * 31), min: 0.003}) }
	for (const q of bw.globs) { items.push({id: 'glob', pos: [q.x, q.y, q.z], rot: [0.22, 0, 0, 0, 0.22, 0, 0, 0, 0.22], light: LIGHT, amb: 1}); V.lamps.push({pos: [q.x, q.y, q.z], radius: 0.35, col: [0.62, 0.4, 1], alpha: 0.85, min: 0.003}) }
	for (const L of bw.loot) { const p = [L.x, L.y + 0.3 + 0.08 * Math.sin(t * 3), L.z]; if (L.kind == 'sentry') items.push({id: 'sentry:top', pos: p, rot: [0.7, 0, 0, 0, 0.7, 0, 0, 0, 0.7], light: LIGHT, amb: AMB_U}); V.lamps.push({pos: p, radius: 0.3, col: [0.95, 0.75, 0.35], alpha: 0.8, min: 0.003}) }
	for (const s of bw.shells) { const look = 'plateholder'; if (!V.rift[look]) continue; items.push({id: 'rift:' + look + ':shell', pos: [s.x, s.y + 0.15, s.z], rot: [0.75, 0, 0, 0, 0, 0.75, 0, -0.75, 0], light: LIGHT, amb: AMB_U, vein: [0.5, t, 3, 0.75], veinC: [0.78, 0.96, 1]}) } }
/* the light: its direction this frame (the sun's, a moon's, or the night's), and the share the ambient takes; their
   colours and strengths go to the renderer as F.lightCol and F.ambCol (0.2.0) */
let LIGHT = norm([-0.55, 0.45, -0.7]);
const AMB = 0.5, AMB_U = 0.5;
/* ---------- a weapon in hand (0.5.0) ----------
   how much it jumps with its last shot (1 at the shot, settling), and its items: the body, a gatling's barrels turned,
   the charge in its cells and at its muzzle in the reticle's colour, red cells and steam while it vents. pos: the grip's
   place; R: its turn (a 3x3, with the scale in it) */
const jump = (u, t) => { const W = B.WEAPONS[u.weapon], age = t - (u.firedAt == null ? -9 : u.firedAt); return age >= 0 && age < 2 ? Math.exp(-age * W.settle * 1.4) : 0 };
/* (0.7.0) the weapon's mesh with the sight on it, built when first seen */
/* (0.33.0) and worn with its maker's look and its tier's finish (fp-look.js): the look of the weapon in hand, and its mesh */
const gunLook = u => Lk && u.suit && u.suit.look && u.suit.look.w ? Lk.item(u.suit.look.w[u.weapon]) : null;
const gunMesh = (u, o) => { const it = gunLook(u), g = Mo.GUNS[u.weapon], m = o ? Mo.gunWith(u.weapon, o).mesh : g.mesh; return it && it.tier != 'std' ? Lk.onGun(m, it, g.mz) : m };
function gunId(V, u) { const Ws = u.suit.w[u.weapon], o = Ws && (Ws.sight == 'amber' ? 'reflex' : Ws.sight), own = Ar.own(u.weapon), it = gunLook(u), lk = it && it.tier != 'std' ? ':' + Lk.key(it) : '';
	const sighted = own && o && o != own && Ar.OPTICS[o]; if (!sighted && !lk) return 'gun:' + u.weapon;
	const id = 'gun:' + u.weapon + (sighted ? ':' + o : '') + lk; if (!V.guns[id]) { V.guns[id] = 1; both(V, id, gunMesh(u, sighted ? o : null), FAR.gun) } return id }
/* (0.8.0, item 8) the player's own weapon with the dirt it has gathered, and their arms, built when first seen */
/* (fp-soil.js) what is seen of it: {kind, step 0..3, thin (mud rinsed above the knees)}, and its part of a model's name */
const soilAt = (kind, step, thin) => ({kind, step, thin: !!thin && step > 1}), soilOf = (V, u) => soilAt(u.grime || V.dirtKind, Bd.stepOf(u.dirt || 0), u.rinsed), soilKey = d => d.step ? d.kind + d.step + (d.thin ? 'r' : '') : '0';
function ownGun(V, u) { const clean = gunId(V, u), d = soilOf(V, u), step = d.step; if (!step) return clean; const id = clean + ':' + soilKey(d);
	if (!V.guns[id]) { if (V.budget <= 0) return clean; V.budget--; V.guns[id] = 1; const Ws = u.suit.w[u.weapon], g = Mo.GUNS[u.weapon]; V.R.upload(id, Bd.soil(gunMesh(u, Ws.sight == 'amber' ? 'reflex' : Ws.sight), d.kind, step, g.mz, d.thin)) } return id }
/* (0.33.0) a soldier's looks (fp-look.js): resolved, and their part of the bodies' names */
const looksOf = u => Lk && u.suit && u.suit.look ? Lk.suit(u.suit.look) : null;
const lookKey = L => L && ((L.plate && L.plate.tier != 'std') || (L.pack && L.pack.tier != 'std')) ? ':' + Lk.key(L.plate) + '/' + Lk.key(L.pack) : '';
function armsId(V, u, d) { const size = (u.suit && u.suit.size) || 'medium', L = looksOf(u), key = 'a:' + u.side + ':' + (u.build || 'balanced') + ':' + size + ':' + soilKey(d) + lookKey(L);
	if (!V.bodies[key]) { const P = Bd.arms({build: u.build || 'balanced', size, cols: V.cols[u.side], seed: 11 + (u.i % 2) * 7, dirt: d.step ? d : null, look: L ? Lk.forBody(L) : null}); for (const n of ['laL', 'laR', 'uaL', 'uaR']) V.R.upload(key + n, P[n]); V.bodies[key] = 1 }
	return key }
function gunItems(V, u, t, pos, R, items, amb, own) {
	const g = Mo.GUNS[u.weapon], W = B.WEAPONS[u.weapon], at = p => add(pos, app(R, p)), k = Math.hypot(R[0], R[1], R[2]);
	items.push({id: own ? ownGun(V, u) : gunId(V, u), pos, rot: R, light: LIGHT, amb});
	if (g.barrels) { const s = V.turn[u.id] || (V.turn[u.id] = {a: 0, t}); s.a = (s.a + Math.max(0, Math.min(0.1, t - s.t)) * (u.spin || 0) * 32) % 6.2832; s.t = t; items.push({id: 'gun:' + u.weapon + ':b', pos: at([0, g.by, 0]), rot: mul(R, rotZ(s.a)), light: LIGHT, amb}) }
	/* (0.27.0) a revolver's cylinder: a fifth of a turn for each round fired, swung out to the left while it's loaded */
	if (g.cyl) { const am = u.ammo && u.ammo[u.weapon], Ws = u.suit.w[u.weapon], fired = am && Ws ? Math.max(0, Ws.mag - am.mag) : 0, r = u.reload > 0 ? Math.min(1, u.reload * 5, (W.reload / ((Ws && Ws.quick) || 1) - u.reload) * 5) : 0;
		items.push({id: 'gun:' + u.weapon + ':c', pos: at([g.cyc[0] - 0.05 * r, g.cyc[1] - 0.012 * r, g.cyc[2]]), rot: mul(R, rotZ(fired * 1.2566 + r * 0.6)), light: LIGHT, amb}) }
	/* (0.28.0) a lever: swung down and forward and back after each shot (from 0.15 s to 0.6 s after it), and held open while shells
	   go in through the breech */
	if (g.lev) { const age = t - (u.firedAt == null ? -9 : u.firedAt), open = u.loading || (u.bot && u.reload > 0) ? Math.min(1, (u.loadOpen = (u.loadOpen || 0) + 0.2)) : (u.loadOpen = 0), sw = age > 0.15 && age < 0.6 ? Math.sin((age - 0.15) / 0.45 * Math.PI) : 0;
		items.push({id: 'gun:' + u.weapon + ':l', pos: at(g.lvc), rot: mul(R, rotX(-LEVER * Math.max(sw, open))), light: LIGHT, amb}) }
	/* (0.29.0) a grenade launcher's drum, turned a sixth by its spring at each shot and each round loaded (a click, quick); its gate swung
	   out while rounds go in; its ladder flipped up from flat as it comes to the eye (a bot's, while it has a target) */
	if (g.drum) { const am = u.ammo && u.ammo[u.weapon], s = V.drum[u.id] || (V.drum[u.id] = {m: am ? am.mag : 0, n: 0, a: 0, t}); if (am && am.mag != s.m) { s.n += Math.abs(am.mag - s.m); s.m = am.mag }
		const goal = s.n * 1.0472; s.a = Math.min(goal, s.a + Math.max(0, Math.min(0.1, t - s.t)) * 26); s.t = t;
		items.push({id: 'gun:' + u.weapon + ':d', pos: at(g.dc), rot: mul(R, rotZ(-s.a)), light: LIGHT, amb});
		const open = u.loading || (u.bot && u.reload > 0) ? 1 : 0; s.g = (s.g || 0) + (open - (s.g || 0)) * 0.3;
		items.push({id: 'gun:' + u.weapon + ':g', pos: at(g.gc), rot: mul(R, rotY(-1.2 * s.g)), light: LIGHT, amb});
		const up = u.bot ? (u.aim ? 1 : 0) : Math.min(1, (u.raise || 0) * 1.6); s.l = (s.l == null ? up : s.l) + (up - (s.l == null ? up : s.l)) * 0.35;
		items.push({id: 'gun:' + u.weapon + ':s', pos: at(g.lc), rot: mul(R, rotX(1.5708 * (1 - s.l))), light: LIGHT, amb}) }
	/* (0.30.0) a neutron lancer's coils, rear to front, lit as they charge (white-violet); once charged, all of them, breathing a little */
	if (g.coils && u.state == 'alive') { const on = B.coilK(u), n = g.coils.length / 3;
		for (let i = 0; i < g.coils.length; i++) { const r = Math.floor(i / 3), b = on >= 1 ? 0.8 + 0.2 * Math.sin(t * 5 + r) : Math.max(0, Math.min(1, on * n - r)); if (b > 0.02) V.lamps.push({pos: at(g.coils[i]), radius: (on >= 1 ? 0.014 : 0.01) * k, col: on >= 1 ? [0.92, 0.9, 1] : [0.62, 0.42, 1], alpha: 0.75 * b, min: 0.0008}) }
		if (on >= 1) V.lamps.push({pos: at([0, 0.005, g.mz]), radius: 0.02 * k, col: [0.85, 0.78, 1], alpha: 0.7, min: 0.001}) }
	if (g.cover) retroItems(V, u, t, pos, R, items, amb, own, g, at, k);
	/* (0.28.0) a pip lit for each shell in the tube */
	if (g.pips && u.state == 'alive') { const am = u.ammo && u.ammo[u.weapon], n = am ? am.mag : g.pips.length; for (let i = 0; i < Math.min(n, g.pips.length); i++) V.lamps.push({pos: at(g.pips[i]), radius: 0.0055 * k, col: [1, 0.72, 0.3], alpha: 0.85, min: 0.0007}) }
	if (g.lights && u.state == 'alive') { const on = W.charge && u.charge > 0 ? Math.min(1, u.charge / W.charge.full) : 0, hot = W.heat && u.vent > 0;
		if (hot) { for (const p of g.lights) V.lamps.push({pos: at(p), radius: 0.009 * k, col: [1, 0.2, 0.1], alpha: 0.7 * Math.min(1, u.vent), min: 0.0008});
			for (let i = 0; i < 6; i++) { const a = (t * 1.1 + i / 6) % 1; items.push({id: 'steam', pos: add(at([(i % 2 ? 0.05 : -0.05), 0.03, 0.05 + i * 0.05]), [Math.sin(i * 2.4 + t) * 0.05 * a, a * 0.32, Math.cos(i * 2.4) * 0.05 * a]), rot: scl(I3, 0.028 * Math.sin(a * 3.14) * k), light: LIGHT, amb}) } }
		else if (on > 0) { const col = W.charge.over ? Ar.chargeCol(u.weapon, u.charge) : [0.45, 0.78, 1], n = g.lights.length; g.lights.forEach((p, i) => { const b = Math.max(0, Math.min(1, on * n - i)); if (b > 0) V.lamps.push({pos: at(p), radius: 0.008 * k, col, alpha: 0.5 * b, min: 0.0008}) });
			V.lamps.push({pos: at([0, 0, g.mz]), radius: (0.008 + 0.014 * on) * k, col, alpha: 0.6 * on, min: 0.001}) } }
}
/* (0.32.0, Part 3d items 9 to 13) the Retro Carbine's moving parts, the mechanism's own cycle (fp-arms.js's 135 ms):
   0 ms the flash and a puff of gas at the block; 6 to 30 ms the cover, its rear sight and the rod back 4 cm; 42 ms the spent case up out
   of the top between the rear sight and the shroud, turning, with a wisp of smoke; 52 ms the rear assembly stops; 82 to 112 ms forward
   and closed. Its selector at the soldier's way of firing; its trigger pulled while fired (taken up again between single shots); in a
   reload the catch pressed, the magazine (or drum, or cassette) rocked forward about its front hook and out, the new one hooked in at the
   front and rocked back; from empty, then the rear sight pulled back and let fly. Parts drawn about the weapon's own frame (R at pos);
   own: the player's first-person weapon, whose left hand is sent where the reload has it (V.handL) */
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const RETRO_T = {back: [0.006, 0.03], fwd: [0.082, 0.112], caseAt: 0.042, caseLife: 0.5};
function retroCycle(age) { const [a0, a1] = RETRO_T.back, [b0, b1] = RETRO_T.fwd; return age < a0 ? 0 : age < a1 ? ease((age - a0) / (a1 - a0)) : age < b0 ? 1 : age < b1 ? 1 - ease((age - b0) / (b1 - b0)) : 0 }
/* where the magazine is in a reload with a round chambered, el seconds into the D it takes: {rock (rad, forward), drop (m down), shown} */
function retroMag(el, D) { const f = el / D; if (f < 0 || f >= 1) return {rock: 0, drop: 0, shown: true};
	if (f < 0.12) return {rock: 0.38 * f / 0.12, drop: 0, shown: true}; if (f < 0.3) return {rock: 0.38 + 0.3 * (f - 0.12) / 0.18, drop: 0.3 * ease((f - 0.12) / 0.18), shown: f < 0.28};
	if (f < 0.46) return {rock: 0.38, drop: 0.3, shown: false}; if (f < 0.62) return {rock: 0.38, drop: 0.3 * (1 - ease((f - 0.46) / 0.16)), shown: true};
	if (f < 0.72) return {rock: 0.38 * (1 - ease((f - 0.62) / 0.1)), drop: 0, shown: true}; return {rock: 0, drop: 0, shown: true} }
function retroItems(V, u, t, pos, R, items, amb, own, g, at, k) {
	const Ws = u.suit.w[u.weapon] || {}, age = t - (u.firedAt == null ? -9 : u.firedAt), rl = u.reload > 0 && u.state == 'alive', T = u.reloadT || Ws.reload || 2.4, el = rl ? T - u.reload : -1, empty = rl && u.reloadEmpty, D = T - (empty ? B.RACK : 0);
	let back = retroCycle(age) * g.travel, hand = null;
	if (empty && u.reload <= B.RACK) { const r = B.RACK - u.reload; back = g.travel * 1.5 * (r < 0.24 ? ease(r / 0.24) : r < 0.3 ? 1 - (r - 0.24) / 0.06 : 0); hand = add(g.rear, [0.012, 0.01, -back]) }   /* (the rear sight pulled to charge it: half as far again as a shot sends it) */
	const off = [0, 0, -back]; items.push({id: 'gun:retro:v', pos: at(off), rot: R, light: LIGHT, amb}, {id: 'gun:retro:r', pos: at(off), rot: R, light: LIGHT, amb});
	V.retro = V.retro || {}; const st = V.retro[u.id] || (V.retro[u.id] = {sel: null}); if (own) V.retroBack = back;
	const mode = B.modeOf(u), sa = mode == 'semi' ? -0.25 : -0.8; st.sel = st.sel == null ? sa : st.sel + (sa - st.sel) * 0.35;
	const piv = (id, c, rot, o) => items.push({id, pos: add(at(add(c, o || [0, 0, 0])), app(mul(R, rot), c.map(v => -v))), rot: mul(R, rot), light: LIGHT, amb});
	piv('gun:retro:e', g.selc, rotX(st.sel));
	piv('gun:retro:t', g.trgc, rotX((u.bot ? age < 0.08 : u.fireHeld && !rl) ? 0.35 : 0));
	const M = rl ? retroMag(el, D) : {rock: 0, drop: 0, shown: true}, feed = Ws.feedT || 'magazine';
	if (M.shown) piv('gun:retro:m:' + feed, g.magc, rotX(-M.rock), [0, -M.drop, 0]);
	if (rl && !hand) { const f = el / D; hand = f < 0.12 ? add(g.magc, [0, -0.03, -0.12]) : f < 0.72 ? add(g.magc, [0, -0.05 - M.drop, -0.07]) : null }
	if (own) V.handL = hand ? at(hand) : null;
	/* the gas at the block, the case out of the top, its wisp */
	if (u.state == 'alive' && age < 0.12) V.lamps.push({pos: at(g.gas), radius: 0.025 * k * (1 - age / 0.12), col: [1, 0.85, 0.6], alpha: 0.6, min: 0.0008});
	if (u.state == 'alive' && age < 0.25) items.push({id: 'smoke', pos: at(add(g.gas, [0, 0.01 + age * 0.1, age * 0.05])), rot: scl(I3, (0.008 + age * 0.06) * k), light: LIGHT, amb});
	/* the cases still in the air (one a shot; up to five on automatic), each from its own shot: up, a little forward and to the right */
	const sh = st.shots || (st.shots = []); if (u.firedAt != null && sh[sh.length - 1] !== u.firedAt) { sh.push(u.firedAt); if (sh.length > 6) sh.shift() }
	for (const f0 of sh) { const a = t - f0 - RETRO_T.caseAt; if (a < 0 || a > RETRO_T.caseLife) continue;
		const p = add(g.port, [0.55 * a, 2.1 * a - 4.9 * a * a, 0.35 * a]), sp = a * 40; items.push({id: 'rcase', pos: at(p), rot: mul(R, mul(rotX(sp), rotY(sp * 0.4))), light: LIGHT, amb});
		if (a < 0.2) items.push({id: 'smoke', pos: at(add(p, [0, 0.01, 0])), rot: scl(I3, (0.004 + a * 0.04) * k), light: LIGHT, amb}) }
	V.retroCases = sh.filter(f0 => { const a = t - f0 - RETRO_T.caseAt; return a >= 0 && a <= RETRO_T.caseLife }).length }
const SPARK = {servos: ['thR', [0, -0.45, 0.1]], cell: ['torso', [0, 0.3, -0.3]], battery: ['torso', [0.1, 0.22, -0.3]], jets: ['torso', [-0.1, 0.16, -0.25]], visor: ['head', [0, 0.14, 0.18]], seal: ['head', [0.1, 0.03, 0.1]]};
/* one soldier's parts as items (0.6.0: the body by people and frame, its pose by fp-body.js) */
function bodyId(V, u, d) { const size = (u.suit && u.suit.size) || 'medium', L = looksOf(u), key = 'b:' + u.side + ':' + (u.build || 'balanced') + ':' + size + ':' + (u.i % 2) + ':' + soilKey(d) + lookKey(L);
	if (!V.bodies[key]) { if (d.step && V.budget <= 0) return bodyId(V, u, soilAt(d.kind, d.step - 1, d.thin));   /* (0.11.1: at most one built every other frame, the cleaner one meanwhile: one is a few milliseconds' work) */
		V.budget--; const P = Bd.body({build: u.build || 'balanced', size, cols: V.cols[u.side], seed: 11 + (u.i % 2) * 7 + (u.side == 'B' ? 3 : 0), dirt: d.step ? d : null, look: L ? Lk.forBody(L) : null});
		for (const n of Bd.PARTS) both(V, key + n, P[n], FAR.body); V.bodies[key] = 1 }
	return key }
function soldierItems(V, S, u, items, t) {
	if (u.state == 'pod') return;
	if (u.state == 'dead' && u.termAt != null && t - u.termAt > 6) return;
	const i0 = items.length;
	const K = Bd.skel(u.build || 'balanced', (u.suit && u.suit.size) || 'medium'), st = V.st[u.id] || (V.st[u.id] = {});
	if (u.state == 'alive' && st.deadAt != null) { st.death = null; st.deadAt = null } if (u.state != 'alive' && st.deadAt == null) st.deadAt = t;
	const gun = Mo.GUNS[u.weapon], jp = u.state == 'alive' ? jump(u, t) * B.WEAPONS[u.weapon].gun : 0, P = Bd.pose(u, st, K, gun, B.WEAPONS[u.weapon], t, jp);
	const base = [u.x, u.y, u.z], key = bodyId(V, u, soilOf(V, u));
	for (const q of P.parts) items.push({id: key + q.part, pos: add(base, q.pos), rot: q.rot, light: LIGHT, amb: AMB_U});
	if (u.state != 'dead') gunItems(V, u, t, add(base, P.gun.pos), P.gun.rot, items, AMB);
	lit(V, items, i0, u.x, u.y, u.z);
	/* a clone phasing in: a shimmer round it (render.js has no transparency on parts: a glow does it) */
	if (u.phase > 0) V.lamps.push({pos: add(base, [0, 1, 0]), radius: 0.7, col: [0.5, 0.85, 1], alpha: 0.35 * u.phase / B.PHASE, min: 0.004});
	/* (0.7.0) a broken module sparks now and then, where it sits: the knees (servos), the pack (cell, battery, jets), the helmet */
	if (u.state == 'alive' && u.mods && Math.hypot(u.x - V.camP[0], u.z - V.camP[2]) < 60) for (const id of Dm.broken(u)) { const at = SPARK[id] || SPARK.cell, ph = t * 2.3 + id.length * 1.7 + u.i, k = ph % 1; if (k > 0.35 || Math.floor(ph) % 3 == 1) continue;
		const q = P.parts.find(x => x.part == at[0]); if (!q) continue; const c = add(base, add(q.pos, app(q.rot, at[1]))); for (let i = 0; i < 4; i++) { const a = i * 1.9 + Math.floor(ph) * 2.4, d = 0.02 + k * 0.9 * (0.4 + 0.2 * i); V.lamps.push({pos: add(c, [Math.cos(a) * d, 0.06 + k * (0.8 - k * 3.4) * (1 + i * 0.3), Math.sin(a) * d]), radius: 0.028, col: [1, 0.8, 0.45], alpha: 1 - k / 0.35, min: 0.0022, spark: id}) } }
	/* the visor, as a small lamp, so a soldier far off still shows */
	if (u.state != 'dead' && u != V.me) { const head = P.parts.find(q => q.part == 'head'), vp = add(base, add(head.pos, app(head.rot, [0, 0.13, 0.17]))), fw = app(head.rot, [0, 0, 1]);
		if (fw[0] * (V.camP[0] - vp[0]) + fw[2] * (V.camP[2] - vp[2]) > 0) V.lamps.push({pos: vp, radius: 0.04, col: V.glow[u.side], alpha: 0.8, min: 0.0015}) }
}
/* (0.10.0) items from i on given the light of where they are, in a confined place */
function lit(V, items, i, x, y, z) { if (!V.F) return; const L = Hv.light(V.F, V, x, y, z, V.sun); if (L) for (; i < items.length; i++) Object.assign(items[i], L) }
/* ---------- the sky (0.2.0, Part 1c) ----------
   env: {st (fp-sky.js at), wx (its weather now), stars (fp-sky.js stars), nv, flash, t}: the dome again every two seconds
   (the sun moves, the cloud drifts), the moons' discs every ten (their phases), what falls by the weather */
function sky(V, st, wx, t, env) {
	const s0 = st.suns[0], sk = st.sky;
	V.fogCol = sk.air > 0 ? mixc(mixc(sk.hor, sk.zen, 0.25), sk.cloudCol, Math.min(1, (wx ? wx.cloud : 0) * 0.8 + (wx && wx.vis < 300 ? 0.5 : 0))) : [0, 0, 0];
	if (wx && wx.tint) V.fogCol = mixc(V.fogCol, wx.tint.map(x => x * (0.15 + 0.7 * st.light.day * st.light.shine)), 0.6 * wx.tintK);
	if (V.skyAt == null || t - V.skyAt > 2 || t < V.skyAt) { V.skyAt = t;
		V.R.upload('sky', Mo.sky({zen: sk.zen, hor: sk.hor, sunHor: sk.sunHor, cloud: sk.cloud, cloudCol: sk.cloudCol, air: sk.air, sun: s0.dir, sunCol: s0.col, day: st.light.day * st.light.shine,
			glow: env.glow && {at: env.glow, rot: st.rot, k: Sk.glowSeen(st)}}, t * 0.004 * (wx ? 0.3 + wx.wind : 0.3), V.lite)) }
	/* (Stage D, Part D10: every two in an eclipse, when the sky behind them changes; a moon in its world's shadow goes dark, copper where the world has air) */
	if (V.discAt == null || t - V.discAt > (st.suns.some(x => x.ecl > 0) ? 2 : 10) || t < V.discAt) { V.discAt = t;
		st.moons.forEach((m, i) => V.R.upload('moon' + i, Mo.disc(mixc(m.col.map(x => x * 0.9 + 0.1), sk.air > 0 ? [0.3, 0.1, 0.05] : [0.02, 0.02, 0.02], m.shade || 0), m.sunDir, skyAt(st, m.dir))));
		if (st.planet) V.R.upload('planetDisc', Mo.disc(st.planet.col, st.planet.sunDir, skyAt(st, st.planet.dir)));
		st.suns.forEach((x, i) => { if (!V['sun' + i]) { V['sun' + i] = 1; V.R.upload('sun' + i, Mo.sunDisc(x.col)) } }) }
	const fall = wx && wx.fall; if (fall && V.fallKind != fall) { V.fallKind = fall; V.R.upload('fall', Mo.precip(fall, V.lite ? 350 : 700)) }
	if (env.stars && !V.starsUp) { V.starsUp = 1; V.R.upload('starsAll', Mo.stars(env.stars, 0)); V.R.upload('starsBright', Mo.stars(env.stars, 0.45, 1.2)) }
}
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/* the sky's colour in a direction (for a disc's dark side, which shows the sky behind it) */
function skyAt(st, d) { const sk = st.sky, e = d[1]; return e > 0 ? mixc(sk.hor, sk.zen, Math.pow(Math.min(1, e / 0.75), 0.6)) : sk.hor.map(x => x * 0.5) }
function skyItems(V, st, wx, C, items, env) {
	const R0 = 8600, sk = st.sky, cl = wx ? wx.cloud : 0, LT = st.light;
	LIGHT = LT.dir;
	/* the stars, turned as the world turns: all of them on a dark clear night, the brightest at dusk or through thin cloud */
	if (env.stars && sk.stars > 0.05) items.push({id: sk.stars > 0.55 ? 'starsAll' : 'starsBright', pos: C.p, rot: st.rot.map(x => x * 8800), light: LIGHT, amb: 1, nofog: true});
	/* the suns: up, or a little below the horizon (the dome hides them there); hidden by cloud as it thickens */
	st.suns.forEach((x, i) => { if (x.dir[1] < -0.08) return; const r = Math.max(x.ang, Sk.SEEN.sun) * R0, ecl = x.ecl || 0; if (cl < 0.85) items.push({id: 'sun' + i, pos: add(C.p, x.dir.map(v => v * R0)), rot: scl(I3, r), light: LIGHT, amb: 1, nofog: true});
		/* (Part D10) in an eclipse its glare, less by what is hidden, stands behind what hides it; hidden whole, its corona does.
		   (The renderer tests a lamp 2.5 of its radii nearer than it is: so much further off it is put, and so much larger) */
		const glare = (rad, col, alpha, back) => { const z = back ? R0 / (1 - 2.5 * rad / R0) : R0 * 0.98; V.lamps.push({pos: add(C.p, x.dir.map(v => v * z)), radius: back ? rad * z / R0 : rad, col, alpha, min: back ? 0.003 : 0.01, sky: true}) };
		const rad = Math.min(r * (sk.air > 0 ? 3 : 1.6), R0 * 0.2), a = (1 - cl * 0.8) * (sk.air > 0 ? 0.9 : 0.6);
		if (ecl < 1) glare(rad, x.col, a * Math.sqrt(1 - ecl), ecl > 0);
		if (ecl > 0.96) glare(Math.min(r * 2.4, R0 * 0.2), [0.8, 0.87, 1], (1 - cl) * 0.7 * (ecl - 0.96) * 25, true) });
	/* the moons and the planet, where they stand, at their size; behind thick cloud only a glow */
	const discs = st.moons.map((m, i) => ({id: 'moon' + i, m})).concat(st.planet ? [{id: 'planetDisc', m: st.planet}] : []);
	for (const {id, m} of discs) { if (m.dir[1] < -0.1) continue; const r = Math.max(m.ang, Sk.SEEN.disc) * R0 * 0.96;
		if (cl < 0.8) items.push({id, pos: add(C.p, m.dir.map(v => v * R0 * 0.96)), rot: scl(I3, r), light: LIGHT, amb: 1, nofog: true});
		if (cl > 0.25 && m.phase > 0.2 && LT.day < 0.3) V.lamps.push({pos: add(C.p, m.dir.map(v => v * R0 * 0.9)), radius: r * (2 + 3 * cl), col: [0.7, 0.75, 0.85], alpha: 0.35 * m.phase * (1 - 0.95 * (m.shade || 0)) * cl, min: 0.01, sky: true}) }
	/* what falls, in tiles round the camera, coming down as time passes (and blown by the wind) */
	if (wx && wx.fall && (wx.fallK || 0) > 0.05 && !(V.F && !V.F.open(C.p[0], C.p[1], C.p[2]))) { const sp = wx.fall == 'rain' ? 9 : wx.fall == 'snow' ? 1.3 : 0.6, dy = ((env.t || 0) * sp) % 18, dx = ((env.t || 0) * (wx.wind || 0) * (wx.fall == 'rain' ? 1.5 : 4)) % 24;
		const gx = Math.floor(C.p[0] / 24) * 24, gz = Math.floor(C.p[2] / 24) * 24, near = wx.fallK > 0.5 ? 1 : 0;
		for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!near && (i || j)) continue; for (const k of [0, 1]) items.push({id: 'fall', pos: [gx + i * 24 - dx, C.p[1] - 9 - dy + k * 18, gz + j * 24], rot: I3, light: LIGHT, amb: AMB, nofog: true}) } }
}
/* the open field (0.1.0; its own function since 0.10.0): the ground, what stands on it, the carriers, the cannon and its ring */
function openField(V, S, t, wx, items, glows) {
	/* (0.11.1) the ground and rocks in squares: fine near, coarse further off (sooner at low quality or in low-power mode),
	   and the renderer leaves out those off the screen */
	const nearD = V.lite ? 30 : 90;
	const cp = V.camP || [0, 0, 0]; for (const q of V.tiles || []) { const far = Math.hypot(q.c[0] - cp[0], q.c[2] - cp[2]) - q.half > nearD, k = far ? 'c' : 'f';
		items.push({id: q.id + ':g' + k, pos: q.c, rot: I3, light: LIGHT, amb: AMB}); if (q.rocks) items.push({id: q.id + ':r' + k, pos: q.c, rot: I3, light: LIGHT, amb: AMB}) }
	items.push({id: 'works', pos: [0, 0, 0], rot: I3, light: LIGHT, amb: AMB});
	if (V.road) { dreadItems(V, S, t, items, glows); if (S.orbit) orbitItems(V, S, t, wx, items, glows); return }
	/* (0.24.0) in a battle joined to an assault, the war overhead in their place */
	if (S.orbit) orbitItems(V, S, t, wx, items, glows);
	/* the carriers, far overhead: A's above its side, B's above its own */
	else for (const side of ['A', 'B']) { const z = side == 'A' ? 1400 : -1400, p = [side == 'A' ? 300 : -300, 2600, z], yaw = side == 'A' ? Math.PI : 0, clear = !wx || wx.cloud < 0.7;
		const d = S.sinking && S.sinking.side == side ? t - S.sinking.t : -1;   /* (0.26.0: sunk, it goes down; past its cascade, gone) */
		if (clear && d >= 0) sinking(V, p, yaw, d, (S.seed || 1) + side, 1 - (wx ? wx.cloud : 0) * 0.8); if (d >= B.SINK.CASCADE) continue;
		if (clear) items.push({id: 'carrier' + side, pos: p, rot: rotY(yaw), light: LIGHT, amb: 0.35, nofog: true});   /* (above the weather: hidden behind thick cloud) */
		if (S.hull[side] < 0.5) glows.push({pos: add(p, [40, 10, 60]), radius: 40, col: [1, 0.45, 0.15], alpha: (0.5 - S.hull[side]) * 1.6, scale: 3}) }
	/* the cannon: turned to the holder's foe's carrier, the barrel climbing; its rings lit in the holder's colour */
	const g = Fd.height(0, 0) + 2.2, holder = S.ring.held, foe = holder == 'A' ? 'B' : 'A';
	const yaw = holder ? Math.atan2(holder == 'A' ? -300 : 300, holder == 'A' ? -1400 : 1400) : 0.6, el = holder ? 1.05 : 0.35;
	V.cannonYaw = V.cannonYaw == null ? yaw : V.cannonYaw + (yaw - V.cannonYaw) * 0.03; V.cannonEl = V.cannonEl == null ? el : V.cannonEl + (el - V.cannonEl) * 0.03;
	items.push({id: 'cannonBase', pos: [0, g + 0.5, 0], rot: rotY(V.cannonYaw), light: LIGHT, amb: AMB});
	const Rbar = mul(rotY(V.cannonYaw), rotX(-V.cannonEl)), Rb2 = mul(Rbar, rotX(Math.PI / 2)), muzzle = add([0, g + 2.2, 0], app(Rbar, [0, 0, 5.4]));
	items.push({id: 'cannonBarrel', pos: [0, g + 2.2, 0], rot: Rb2, light: LIGHT, amb: AMB});
	const ringCol = holder ? V.glow[holder] : V.glow.N;
	/* a charge before each pulse; the pulses climbing */
	if (holder) { const since = t - S.ring.lastShot; if (since > B.PULSE - 3) V.lamps.push({pos: muzzle, radius: 0.5 + (since - B.PULSE + 3) * 0.4, col: ringCol, alpha: 0.9, min: 0.004}) }
	for (const q of S.pulses) { const k = (t - q.t0) / B.CLIMB; if (k < 0 || k > 1.15) continue; const tgt = [q.side == 'A' ? -300 : 300, 2600, q.side == 'A' ? -1400 : 1400];
		if (k <= 1) { const p = [muzzle[0] + (tgt[0] - muzzle[0]) * k, muzzle[1] + (tgt[1] - muzzle[1]) * k, muzzle[2] + (tgt[2] - muzzle[2]) * k]; V.lamps.push({pos: p, radius: 3 + k * 25, col: V.glow[q.side], alpha: 1, min: 0.006});
			if (k < 0.08) V.lamps.push({pos: muzzle, radius: 3, col: [1, 1, 1], alpha: 1 - k / 0.08}) }
		else glows.push({pos: tgt, radius: 80, col: [1, 0.7, 0.4], alpha: 1 - (k - 1) / 0.15, scale: 2.5}) }
	/* the ring's twelve beacons */
	for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, x = Math.cos(a) * Fd.RING, z = Math.sin(a) * Fd.RING, y = Fd.height(x, z); items.push({id: 'beacon', pos: [x, y, z], rot: I3, light: LIGHT, amb: AMB});
		const lit = S.ring.contested ? (Math.floor(t * 4) % 2 || V.noFlash ? [1, 0.25, 0.2] : ringCol) : Math.abs(S.ring.p) * 12 > i || holder ? (S.ring.p >= 0 ? V.glow.A : V.glow.B) : V.glow.N;
		V.lamps.push({pos: [x, y + 1.28, z], radius: 0.18, col: lit, alpha: 0.95, min: 0.002}) }
}
/* (0.24.0, "The next items" entry 2) the war overhead in a battle joined to an assault (fp-orbit.js): the two capital ships at their
   places, their escorts, the tracer fire between them and the fighters' trails, more on the side holding orbit; each capital
   ship's shield shimmering, flashing where fire lands. Above the weather: hidden behind thick cloud, as the carriers are, and
   dimmed by thinner cloud. Lite (low quality, low-power mode, a software renderer): the ships as silhouettes against the sky,
   no fighters, half the tracers */
const SIL = {lc: [0, 0, 0], ac: [0.025, 0.028, 0.035]};
/* (0.26.0, "The next items" entry 4) a carrier sunk from the ground goes down overhead as Rifthelm draws it (orbit.js sinkFx, the
   same model): small blasts racing over its hull for 2.6 s, then the larger blast and its ring spreading; d: s since it was sunk */
const ROrb = () => { if (!isNode) return root.RiftOrbit; try { return require('../orbit.js') } catch (e) { return null } };
const CARRIER = {len: 640, mid: -60};   /* (fp-models.js carrier: its length and its middle along it, m) */
function sinking(V, pos, yaw, d, seed, see) { const Ro = ROrb(); if (!Ro || d < 0 || d > B.SINK.CASCADE + B.SINK.BLAST) return; const R = rotY(yaw);
	/* (seen from the ground, 2.6 km below, the cascade's blasts drawn twice Rifthelm's size; its ring as it is) */
	for (const f of Ro.sinkFx(d, CARRIER.len, String(seed), V.lite, false)) V.lamps.push({pos: add(pos, app(R, [f.p[0], f.p[1], f.p[2] + CARRIER.mid])), radius: f.r * (f.col[0] == 1 ? 2 : 1), col: f.col, alpha: f.a * see, min: 0.002, sky: true}) }
function orbitItems(V, S, t, wx, items, glows) {
	const cl = wx ? wx.cloud : 0; if (cl >= 0.7) return; const see = 1 - cl * 0.8;
	if (!V.escorts) { V.R.upload('escortA', Mo.escort(V.cols.A)); V.R.upload('escortB', Mo.escort(V.cols.B)); V.escorts = true }
	const lay = Ob.layout(V.road, S.dr), O = Ob.scene(S.orbit, t, lay, V.lite), sil = V.lite ? SIL : null;
	const it = (id, pos, yaw) => items.push(Object.assign({id, pos, rot: rotY(yaw), light: LIGHT, amb: 0.35, nofog: true}, sil || {}));
	for (const sh of O.ships) { if (sh.sinking >= 0) sinking(V, sh.pos, sh.yaw, sh.sinking, S.orbit.seed + sh.side, see); if (sh.gone) continue;   /* (0.26.0: going down, then gone) */
		it('carrier' + sh.side, sh.pos, sh.yaw);
		if (!V.road && S.hull[sh.side] < 0.5) glows.push({pos: add(sh.pos, [40, 10, 60]), radius: 40, col: [1, 0.45, 0.15], alpha: (0.5 - S.hull[sh.side]) * 1.6, scale: 3});
		/* its shield: a faint shimmer over the hull while up */
		if (sh.shield && !V.lite) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + t * 0.15, c = Math.cos(sh.yaw), sn = Math.sin(sh.yaw), lx = Math.cos(a) * 95, lz = Math.sin(a) * 360;
			V.lamps.push({pos: [sh.pos[0] + lx * c + lz * sn, sh.pos[1] + 30 * Math.sin(t * 0.7 + i), sh.pos[2] - lx * sn + lz * c], radius: 70, col: Ob.ORB.SHIELD, alpha: (0.07 + 0.04 * Math.sin(t * 2 + i)) * see, min: 0.004, sky: true}) } }
	for (const e of O.escorts) { it('escort' + e.side, e.pos, e.yaw); V.lamps.push({pos: add(e.pos, [0, 0, 0]), radius: 6, col: V.glow[e.side], alpha: 0.6 * see, min: 0.0015, sky: true}) }
	/* tracers: a streak of three points in the side's colour; where they land on a shield, a flash of it */
	for (const q of O.tracers) { const col = V.boltCol[q.side].map(x => 0.5 + 0.5 * x);
		for (let k = 0; k <= 2; k++) V.lamps.push({pos: [q.a[0] + (q.b[0] - q.a[0]) * k / 2, q.a[1] + (q.b[1] - q.a[1]) * k / 2, q.a[2] + (q.b[2] - q.a[2]) * k / 2], radius: q.small ? 2 : 4, col, alpha: (1 - k * 0.3) * see, min: 0.0012, sky: true}) }
	for (const f of O.flashes) V.lamps.push({pos: f.pos, radius: f.ship ? 45 : 18, col: Ob.ORB.SHIELD, alpha: 0.5 * see, min: 0.003, sky: true});
	/* fighters: a bright point and a fading trail behind it */
	for (const f of O.fighters) { V.lamps.push({pos: f.pos, radius: 5, col: V.glow[f.side], alpha: 0.95 * see, min: 0.0016, sky: true});
		f.trail.forEach((p, k) => V.lamps.push({pos: p, radius: 4 - k * 0.5, col: [0.82, 0.84, 0.88], alpha: (0.45 - k * 0.08) * see, min: 0.001, sky: true})) }
}
/* (0.16.0) Dreadnought: the cannon at the road's end (turned to the convoy; wrecked by the siege gun), the Dreadnought (its turrets
   turned to their aim, its shield shimmering while up, burning as its hull goes; after its last blast, its wreck), the escort
   carriers (a fire where one has fallen), the phase's uplink beacons (lit in their holder's colour), charges, the strike coming
   down and the siege gun's shots */
/* (0.25.0, "The next items" entry 3) what the squad leaders call from orbit (fp-strike.js): a strike's circle marked on the ground in
   the caller's colour, its deadly core within in red, and the lance's light falling from the ship through its 3 s; landing, a
   column of light and a flash. A supply pod falling as a clone's does, smaller, then standing open with a light in its side's colour */
function callItems(V, S, t, items, glows) {
	const C = S.calls, Sr = isNode ? require('./fp-strike.js') : root.RiftFpStrike, K = Sr.CALL, H = (x, z) => (V.road || Fd).height(x, z), n = V.lite ? 12 : 24;
	for (const q of C.strikes) { const y0 = H(q.x, q.z), col = V.glow[q.side];
		if (!q.done) { const k = Math.min(1, (t - q.t0) / (q.land - q.t0)), pulse = 0.6 + 0.4 * Math.sin(t * 12);
			for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + t * 0.4, x = q.x + Math.cos(a) * K.R, z = q.z + Math.sin(a) * K.R; V.lamps.push({pos: [x, H(x, z) + 0.3, z], radius: 0.35, col, alpha: 0.9 * pulse, min: 0.002}) }
			for (let i = 0; i < n / 2; i++) { const a = i / (n / 2) * 6.2832 - t * 0.6, x = q.x + Math.cos(a) * K.KILL, z = q.z + Math.sin(a) * K.KILL; V.lamps.push({pos: [x, H(x, z) + 0.3, z], radius: 0.3, col: [1, 0.3, 0.18], alpha: 0.9 * pulse, min: 0.002}) }
			V.lamps.push({pos: [q.x, y0 + 20 + 900 * (1 - k), q.z], radius: 3 + k * 6, col, alpha: 0.9, min: 0.006}) }
		else { const a = 1 - (t - q.land) / 1.4; if (a > 0) { for (let j = 0; j < 14; j++) V.lamps.push({pos: [q.x, y0 + j * 45, q.z], radius: (j ? 5 : 9) * a + 1.5, col: [1, 0.92, 0.75], alpha: a, min: 0.004});
			glows.push({pos: [q.x, y0 + 4, q.z], radius: 16, col: [1, 0.75, 0.45], alpha: a, scale: 1.5}) } } }
	for (const q of C.drops) { const y0 = H(q.x, q.z), k = (t - q.t0) / q.fall, y = k < 1 ? y0 + 300 * Math.pow(1 - k, 2) : y0, open = q.landed && t < q.land + K.OPEN; if (k >= 1 && !open) continue;
		items.push({id: 'pod', pos: [q.x, y, q.z], rot: scl(I3, 0.7), light: LIGHT, amb: AMB});
		if (k < 1) V.lamps.push({pos: [q.x, y + 2.3, q.z], radius: 1.1, col: [1, 0.6, 0.25], alpha: 0.9, min: 0.003});
		else V.lamps.push({pos: [q.x, y0 + 2.4, q.z], radius: 0.45 + 0.15 * Math.sin(t * 4), col: V.glow[q.side], alpha: 0.95, min: 0.003}) }
	/* (Stage D, Part D8) what our leader has asked the pilots for: a slow light standing over the place, in our colour; a run's line on the ground */
	for (const q of C.asks || []) { if (q.kind == 'dread' || !V.me || q.side != V.me.side) continue; const y0 = H(q.x, q.z), col = V.glow[q.side], a = 0.45 + 0.25 * Math.sin(t * 2.5), m = V.lite ? 5 : 9;
		for (let j = 0; j < m; j++) V.lamps.push({pos: [q.x, y0 + 1 + j * 2.4, q.z], radius: 0.3 - 0.018 * j, col, alpha: a * (1 - j / (m + 1)), min: 0.002});
		if (q.kind == 'strafe') for (let i = 0; i <= 8; i++) { const d = -K.LEN / 2 + K.LEN * i / 8, x = q.x + q.dx * d, z = q.z + q.dz * d; V.lamps.push({pos: [x, H(x, z) + 0.3, z], radius: 0.22, col, alpha: a, min: 0.0015}) } }
	/* (0.26.0, entry 4) a strafing run: its line marked on the ground in the caller's colour, an arrowhead at its far end, the marks
	   going out as the fire passes; the fighter diving along it, its engines lit, its rounds a streak to where they land */
	if (C.runs.length && !V.fighters) { V.R.upload('fighterA', Mo.fighter(V.cols.A)); V.R.upload('fighterB', Mo.fighter(V.cols.B)); V.fighters = true }
	for (const q of C.runs) { const col = V.glow[q.side], gy = H(q.x, q.z), f = Sr.front(q, t), m = V.lite ? 10 : 20, at = (a, w) => { const x = q.x + q.dx * a + q.dz * w, z = q.z + q.dz * a - q.dx * w; return [x, H(x, z) + 0.3, z] };
		if (t < q.end) { const pulse = 0.6 + 0.4 * Math.sin(t * 10);
			for (let i = 0; i <= m; i++) { const a = -K.LEN / 2 + K.LEN * i / m; if (t >= q.start && a < f) continue; V.lamps.push({pos: at(a, 0), radius: 0.3, col, alpha: 0.85 * pulse, min: 0.002}) }
			for (const sg of [-1, 1]) for (let j = 1; j <= 3; j++) V.lamps.push({pos: at(K.LEN / 2 - j * 1.3, sg * j * 1.1), radius: 0.28, col, alpha: 0.85 * pulse, min: 0.002}) }
		const fg = Sr.fighter(q, t, gy); if (!fg) continue; const rot = mul(rotY(fg.yaw), rotX(fg.pitch)), nose = app(rot, [0, 0, 1]);
		items.push({id: 'fighter' + q.side, pos: fg.pos, rot, light: LIGHT, amb: 0.3});
		V.lamps.push({pos: add(fg.pos, nose.map(v => v * -7.6)), radius: 1.1, col: [1, 0.72, 0.4], alpha: 0.9, min: 0.003});
		if (fg.fire) { const hit = [fg.fire[0], H(fg.fire[0], fg.fire[2]) + 0.4, fg.fire[2]], from = add(fg.pos, nose.map(v => v * 8)), n2 = V.lite ? 3 : 6, flick = Math.floor(t * 30) % 2;
			for (let k = 0; k < n2; k++) { const u = ((k + flick * 0.5) / n2); V.lamps.push({pos: [from[0] + (hit[0] - from[0]) * u, from[1] + (hit[1] - from[1]) * u, from[2] + (hit[2] - from[2]) * u], radius: 0.45, col: V.boltCol[q.side].map(x => 0.5 + 0.5 * x), alpha: 0.9, min: 0.002}) }
			glows.push({pos: hit, radius: 2.2, col: [1, 0.8, 0.5], alpha: 0.7 + 0.3 * flick, scale: 1}) } } }
/* (Stage D, Part D10) the turrets on the bunkers (fp-turret.js): each turned as it is, its lamp in its holder's colour (paler while nobody's, blinking
   while it is being taken), a flash as it fires; a wreck burns a while, then smoulders */
function gunPosts(V, S, t, items) { for (const g of S.guns) { const dead = g.state != 'alive', y0 = g.y - B.API.guns.UP, col = g.held ? V.glow[g.held] : V.glow.N;
	items.push({id: dead ? 'gunPostX' : 'gunPost', pos: [g.x, y0, g.z], rot: I3, light: LIGHT, amb: AMB}, {id: 'gunHead' + (dead ? 'X' : g.held || 'N'), pos: [g.x, g.y - (dead ? 0.12 : 0), g.z], rot: dead ? mul(rotY(g.yaw), rotZ(0.16)) : rotY(g.yaw), light: LIGHT, amb: AMB});
	if (dead) { const k = Math.max(0.35, 1 - (t - g.hitAt) / 40); V.lamps.push({pos: [g.x, g.y + 0.35, g.z], radius: k * (0.55 + (V.noFlash ? 0 : 0.12 * Math.sin(t * 7 + g.i))), col: [1, 0.45, 0.16], alpha: 0.7 * k, min: 0.002}); continue }
	V.lamps.push({pos: [g.x, g.y + 0.52, g.z], radius: g.held ? 0.16 : 0.1, col, alpha: g.p > 0 && !V.noFlash && Math.sin(t * 12) < 0 ? 0.25 : 0.9, min: 0.002});
	if (t - g.firedAt < 0.06) V.lamps.push({pos: [g.x + Math.sin(g.yaw) * 1.75, g.y, g.z + Math.cos(g.yaw) * 1.75], radius: 0.3, col: [1, 0.85, 0.55], alpha: 0.9, min: 0.003}) } }
function dreadItems(V, S, t, items, glows) {
	const dr = S.dr, F = V.road; if (!dr) return; const att = dr.att, def = dr.def, rotY2 = a => rotY(a);
	/* the cannon */
	const C0 = F.CANNON, cy = F.height(C0.x, C0.z) + 2.2, yaw = Math.atan2(dr.x - C0.x, dr.z - C0.z), wrecked = dr.cannon <= 0;
	items.push({id: 'cannonBase', pos: [C0.x, cy + 0.5, C0.z], rot: rotY(yaw), light: LIGHT, amb: AMB});
	items.push({id: 'cannonBarrel', pos: [C0.x, cy + 2.2 - (wrecked ? 1.2 : 0), C0.z], rot: mul(mul(rotY(yaw), rotX(wrecked ? 0.5 : -0.25)), rotX(Math.PI / 2)), light: LIGHT, amb: AMB});
	if (dr.cannon < 1) V.lamps.push({pos: [C0.x, cy + 2.5, C0.z], radius: 1.5 + (1 - dr.cannon) * 3 + 0.4 * Math.sin(t * 9), col: [1, 0.5, 0.2], alpha: 0.85, min: 0.005});
	/* the siege gun's last shot, a line of light to the cannon for half a second */
	const shotAt = dr.siege.shots ? dr.siege.next - B.Dr.SIEGE : -99; if (t - shotAt < 0.5) { const m = F.world(dr, 0, 30); for (let k = 0; k <= 8; k++) { const f = k / 8; V.lamps.push({pos: [m[0] + (C0.x - m[0]) * f, dr.y + 13.6 + (cy + 2 - dr.y - 13.6) * f, m[1] + (C0.z - m[1]) * f], radius: 1.2, col: [1, 0.8, 0.5], alpha: 1 - (t - shotAt) * 2, min: 0.006}) } }
	/* the Dreadnought, or its wreck */
	const gone = dr.dead && t > dr.dead.t + 6; items.push({id: gone ? 'wreck' : 'crawler' + att, pos: [dr.x, dr.y - (gone ? 1.2 : 0), dr.z], rot: gone ? mul(rotY(dr.yaw), rotX(0.04)) : rotY(dr.yaw), light: LIGHT, amb: AMB});
	if (!gone) { for (const tu of dr.turrets) if (tu.x != null) items.push({id: 'turret' + att, pos: [tu.x, tu.y, tu.z], rot: rotY(tu.aim ? tu.yaw : dr.yaw), light: LIGHT, amb: AMB});
		for (const sx of [-1, 1]) for (const z of [-13.4, -3.4, 6.6]) { const p = F.world(dr, sx * 5.9, z); V.lamps.push({pos: [p[0], dr.y + 7.45, p[1]], radius: 0.25, col: V.glow[att], alpha: 0.85, min: 0.002}) }
		/* the shield: a shimmer over its hull while it holds; struck, a flash */
		if (dr.shield && !dr.dead) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + t * 0.6, p = F.world(dr, Math.cos(a) * 9, Math.sin(a) * 20); V.lamps.push({pos: [p[0], dr.y + 6 + 5 * Math.sin(t * 1.3 + i), p[1]], radius: 1.6, col: [0.55, 0.75, 1], alpha: 0.18 + 0.08 * Math.sin(t * 5 + i), min: 0.004}) }
		/* burning as its hull goes */
		const burn = 1 - dr.hull; for (let i = 0; i < Math.floor(burn * 8); i++) { const p = F.world(dr, ((i * 5) % 9) - 4, -14 + i * 4); V.lamps.push({pos: [p[0], dr.y + 9 + (i % 3), p[1]], radius: 1 + 0.4 * Math.sin(t * 7 + i), col: [1, 0.5, 0.18], alpha: 0.8, min: 0.004}) } }
	else for (let i = 0; i < 5; i++) { const p = F.world(dr, ((i * 3) % 7) - 3, -12 + i * 6); V.lamps.push({pos: [p[0], dr.y + 6, p[1]], radius: 1.4 + 0.5 * Math.sin(t * 5 + i), col: [1, 0.45, 0.15], alpha: 0.7, min: 0.004}) }
	/* the carriers */
	for (const c of dr.carriers) { if (c.down <= 0 && !dr.dead) items.push({id: 'convoyCarrier' + att, pos: [c.x, c.y, c.z], rot: rotY(c.yaw), light: LIGHT, amb: AMB}); else if (c.down < 1e8) V.lamps.push({pos: [c.x, c.y + 1.5, c.z], radius: 1.8 + 0.5 * Math.sin(t * 6 + c.i), col: [1, 0.45, 0.15], alpha: 0.75, min: 0.004}) }
	/* the uplink beacons: the phase's lit, its holder's colour; contested, flashing */
	for (const b of dr.beacons) { const y = F.height(b.x, b.z); items.push({id: 'uplink', pos: [b.x, y, b.z], rot: I3, light: LIGHT, amb: AMB}); if (b.phase != dr.phase) continue;
		const col = b.contested ? (Math.floor(t * 4) % 2 || V.noFlash ? [1, 0.25, 0.2] : V.glow.N) : b.held == 'def' ? V.glow[def] : b.held == 'att' ? V.glow[att] : V.glow.N;
		V.lamps.push({pos: [b.x, y + 5.6, b.z], radius: 0.45 + Math.abs(b.p) * 0.4, col, alpha: 0.95, min: 0.003}) }
	/* charges on the hull, blinking faster as they go */
	for (const q of dr.charges) { const k = (t - q.t0) / B.Dr.FUSE; if (Math.sin(t * (8 + k * 30)) > 0) V.lamps.push({pos: [q.x, q.y, q.z], radius: 0.22, col: [1, 0.2, 0.15], alpha: 1, min: 0.003}) }
	/* the strike: a point of light falling from orbit through its 6 s; landing, a column and a flash */
	if (dr.strike) { const k = (t - dr.strike.t0) / (dr.strike.land - dr.strike.t0);   /* (0.25.0: a strike the orbit delays) */ V.lamps.push({pos: [dr.x, dr.y + 900 * (1 - k), dr.z], radius: 4 + k * 10, col: V.glow[def], alpha: 0.9, min: 0.006}) }
	const landed = dr.window ? dr.window - B.Dr.WINDOW : -99; if (t - landed < 1.4) { const a = 1 - (t - landed) / 1.4; for (let k = 0; k < 10; k++) V.lamps.push({pos: [dr.x, dr.y + k * 30, dr.z], radius: 6 * a + 2, col: [1, 0.95, 0.85], alpha: a, min: 0.008}); glows.push({pos: [dr.x, dr.y + 10, dr.z], radius: 60, col: [1, 0.9, 0.7], alpha: a, scale: 2}) } }
/* the whole frame: S the battle, cam as for camera(), me the player's soldier; opts.env: the sky and weather (0.2.0) */
/* (0.11.1) the open field's ground and rocks as 8 by 8 squares of 40 m, each fine and coarse (the ground's cells 2.5 m and
   5 m, rocks as before and a quarter as fine; at low quality 5 and 10 m, and a quarter and a sixteenth), made around their
   own middles so the renderer can tell when one is off the screen. 0.11.0's ground and rocks were one mesh each, 230,000
   points drawn every frame whatever the settings */
function tiles(V, R) {
	/* (0.16.0) a road field's whole length, in the same 40 m squares */
	const E = V.road ? V.road.EXT : [-160, -160, 160, 160], w = 40, ni = Math.ceil((E[2] - E[0]) / w), nj = Math.ceil((E[3] - E[1]) / w), centred = (m, cx, cz) => { for (let i = 0; i < m.p.length; i += 3) { m.p[i] -= cx; m.p[i + 2] -= cz } return m };
	V.tiles = [];
	for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const box = [E[0] + i * w, E[1] + j * w, E[0] + (i + 1) * w, E[1] + (j + 1) * w], cx = box[0] + w / 2, cz = box[1] + w / 2, id = 't' + i + '.' + j;
		R.upload(id + ':gf', centred(Mo.ground(V.lite ? 5 : 2.5, box), cx, cz)); R.upload(id + ':gc', centred(Mo.ground(V.lite ? 10 : 5, box), cx, cz));
		const rf = Mo.obstacles(box, V.lite ? 1 : 2).rocks, has = rf.p.length > 0;
		if (has) { R.upload(id + ':rf', centred(rf, cx, cz)); R.upload(id + ':rc', centred(Mo.obstacles(box, V.lite ? 0 : 1).rocks, cx, cz)) }
		V.tiles.push({id, c: [cx, 0, cz], half: w * 0.71, rocks: has}) }
}
/* (0.11.1) every soldier's clean body made before the battle is shown, not as each first comes into view */
function prepare(V, S) { V.dirtKind = (S.dirt && S.dirt.kind) || 'mud'; for (const u of S.units) if (!u.rift) bodyId(V, u, {step: 0}); if (V.rift) for (const look of Object.keys(Rf.LOOKS)) riftUp(V, look) }
function frame(V, S, me, cam, opts) {
	opts = opts || {};
	const t = S.t, items = [], C = camera(S, me, cam); V.lamps = []; V.me = me; V.camP = C.p; const glows = []; V.budget = (V.fr = (V.fr || 0) + 1) % 2 ? 1 : 0; V.dirtKind = (S.dirt && S.dirt.kind) || 'mud';
	const env = opts.env, st = env && env.st, wx = env && env.wx, fogK = wx ? 2.6 / wx.vis : 0;
	if (st) sky(V, st, wx, t, env);
	items.push({id: 'sky', pos: C.p, rot: scl(I3, 9000), light: LIGHT, amb: 1, nofog: true});
	if (st) skyItems(V, st, wx, C, items, env);
	V.sun = {col: st ? st.light.col.map(x => x / (1 - AMB)) : [1, 1, 1], amb: st ? st.light.amb.map(x => x / AMB) : [1, 1, 1], dir: LIGHT, night: V.night};
	if (V.F) { const farD = V.lite ? 12 : 28; for (const p of Hv.ahead(V.hall, C)) { const f = V.hallFar && V.hallFar[p.id], far = f && Math.hypot(p.c[0] - C.p[0], p.c[1] - C.p[1], p.c[2] - C.p[2]) - p.r > farD;
		items.push(far ? {id: p.id + ':far', pos: f.c, rot: I3, light: LIGHT, amb: AMB} : {id: p.id, pos: p.c, rot: I3, light: LIGHT, amb: AMB}) } }
	else openField(V, S, t, wx, items, glows);
	/* the phase relays: the forward one in the holder's colour, the bases' in their own */
	const holder = S.ring.held;
	for (const o of V.F ? V.F.RELAYS : V.road ? [] : Fd.OBST) if ((V.F && !(S.bw && o.side == 'B')) || (!V.F && o.kind == 'relay')) { const y = V.F ? o.y : Fd.height(o.x, o.z), side = V.F ? o.side : o.of == 'F' ? holder : o.of; items.push({id: 'relay', pos: [o.x, y, o.z], rot: I3, light: LIGHT, amb: AMB});
		const p = [o.x, y + 3.75 + Math.sin(t * 1.4) * 0.08, o.z]; items.push({id: 'relayCore', pos: p, rot: scl(I3, side ? 1 : 0.6), light: LIGHT, amb: AMB}); V.lamps.push({pos: p, radius: 0.6, col: side ? V.glow[side] : V.glow.N, alpha: 0.8, min: 0.003}) }
	/* drop pods: falling for their 4 s (from 300 m), then standing a while */
	for (const pd of S.pods) { const k = t - pd.t0, fall = pd.dur || 4; if (k > 40) continue; const y0 = (V.road || Fd).height(pd.x, pd.z), y = k < fall ? y0 + 300 * Math.pow(1 - k / fall, 2) : y0; items.push({id: 'pod', pos: [pd.x, y, pd.z], rot: I3, light: LIGHT, amb: AMB});   /* (0.25.0: a pod the orbit delays falls longer) */
		if (k < fall) V.lamps.push({pos: [pd.x, y + 3.2, pd.z], radius: 1.4, col: [1, 0.6, 0.25], alpha: 0.9, min: 0.003}); else if (k < fall + 0.6) V.lamps.push({pos: [pd.x, y0 + 0.5, pd.z], radius: 5 * (1 - (k - fall) / 0.6), col: [1, 0.85, 0.6], alpha: 1}) }
	if (S.calls) callItems(V, S, t, items, glows);
	if (S.guns && !V.F && !V.road) gunPosts(V, S, t, items);
	/* the soldiers */
	for (const u of S.units) { const d = Math.hypot(u.x - C.p[0], u.z - C.p[2]); if (d > 240 || (C.fp && u == me)) continue; if (u.rift) { if (V.rift) riftItems(V, S, u, items, t) } else soldierItems(V, S, u, items, t) }
	if (V.rift) bulwarkItems(V, S, t, items);
	/* in first person, the weapon held low on the right (just past the renderer's near plane), raised to the eye aiming */
	const i0 = items.length, l0 = V.lamps.length; V.fpMz = null;
	if (C.fp && !C.scope) { const g = Mo.GUNS[me.weapon], Ws = me.suit.w[me.weapon], gw = Mo.gunWith(me.weapon, Ws.sight == 'amber' ? 'reflex' : Ws.sight), W = B.WEAPONS[me.weapon], a = g.hip ? 0 : cam.ads || 0, z = 1.4, jp = jump(me, t) * W.gun * (cam.ads > 0.5 ? 0.5 : 1), bs = Bd.swing(t - (me.bashAt == null ? -9 : me.bashAt)), low = me.swapT > 0 ? Math.min(1, me.swapT / 0.3) : me.reload > 0 && W.feed != 'single' ? 0.35 * Math.min(1, me.reload * 4, ((me.reloadT || W.reload) - me.reload) * 4) : 0;   /* (0.30.0: a lancer's coils charge in place) */
		/* (its back just past the renderer's near plane; the line through its sights on the view's centre when aiming; lowered for a swap or a reload) */
		const off = add(add(C.f.map(x => x * (0.55 + g.back * z + 0.06 - jp * 0.8 + bs * 0.22)), C.r.map(x => x * ((g.hip ? 0.3 : 0.2) * (1 - a) - bs * 0.1))), C.u.map(x => x * ((g.hip ? -0.4 : -0.24) * (1 - a) - gw.sy * z * a - low * 0.35 + bs * 0.08)));
		const Rg = mul([...C.r, ...C.u, ...C.f].map(x => x * z), mul(rotX(low * 0.5 - jp * 1.3 * (1 - 0.6 * a)), mul(rotY(-bs * 1.35), rotZ(bs * 0.3)))), at = add(C.p, off); gunItems(V, me, t, at, Rg, items, AMB_U, true); V.fpMz = add(at, app(Rg, [0, 0, g.mz]));   /* (0.30.0: where one's own beam is drawn from) */
		/* (0.8.0, Part 2b item 2) the arms: the right hand at the grip, the left at the foregrip, under a sidearm, or (reloading) at
		   the magazine */
		{ const K = Bd.skel(me.build || 'balanced', (me.suit && me.suit.size) || 'medium'), short = g.mz < 0.3, fz = Math.min(0.34, g.mz * 0.55), pull = me.reload > 0 && W.feed != 'single' && !g.cover ? Math.sin(Math.min(1, me.reload / W.reload) * Math.PI) : 0, key = armsId(V, me, soilOf(V, me));
			const L = short ? [-0.02, -0.075, 0] : [0, -0.045, fz], to = {R: add(at, app(Rg, [0, -0.05, -0.02])), L: add(add(at, app(Rg, [L[0], L[1] - 0.1 * pull, L[2] * (1 - 0.6 * pull)])), C.u.map(x => x * -0.1 * pull))};
			if (g.cover && V.handL) to.L = V.handL;   /* (0.32.0: the left hand at the magazine, or on the rear sight to charge it) */
			for (const q of Bd.viewArms(K, to, {r: C.r, u: C.u, f: C.f}, z)) items.push({id: key + q.part, pos: q.pos, rot: q.rot, light: LIGHT, amb: AMB_U}) }
		/* (the player's own flash at the muzzle that is drawn) */
		if (t - (me.firedAt == null ? -9 : me.firedAt) < 0.05 && me.weapon != 'needle') V.lamps.push({pos: add(at, app(Rg, [0, g.hip ? 0 : 0.005, g.mz])), radius: g.hip ? 0.06 : 0.035, col: g.coils ? [0.86, 0.76, 1] : [1, 0.88, 0.66], alpha: 0.8, min: 0.002}) }   /* (0.30.0: a lancer's flash white-violet) */
	/* (0.10.0) in a confined place: lit by where one stands, and drawn at a quarter of its size, four times nearer: the same
	   on the screen, but nearer than any wall can be */
	if (V.F && C.fp) { lit(V, items, i0, me.x, me.y, me.z); const q = 0.25, to = p => [C.p[0] + (p[0] - C.p[0]) * q, C.p[1] + (p[1] - C.p[1]) * q, C.p[2] + (p[2] - C.p[2]) * q]; if (V.fpMz) V.fpMz = to(V.fpMz); for (let i = i0; i < items.length; i++) { items[i].pos = to(items[i].pos); items[i].rot = scl(items[i].rot, q) } for (let i = l0; i < V.lamps.length; i++) { const l = V.lamps[i]; l.pos = to(l.pos); l.radius *= q } }
	/* (a flash close to the camera, the player's own, is kept small enough to see past) */
	const flashK = p => Math.min(1, 0.12 + Math.hypot(p[0] - C.p[0], p[1] - C.p[1], p[2] - C.p[2]) / 12);
	/* bolts: a streak running along each shot, and a flash at the muzzle */
	for (const b of S.bolts) { const k = Math.min(1, (t - b.t0) / Math.max(b.dur, 1e-3)), d = [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0], L = Math.hypot(...d) || 1, dn = d.map(x => x / L);
		const head = L * k, len = Math.min(2.6, head), p = [b.x0 + dn[0] * (head - len), b.y0 + dn[1] * (head - len), b.z0 + dn[2] * (head - len)];
		const a = norm(Math.abs(dn[1]) < 0.9 ? cross(dn, [0, 1, 0]) : cross(dn, [1, 0, 0])), c = cross(dn, a), wd = b.w == 'capacitor' ? 0.035 + 0.06 * (b.k || 0) : b.w == 'needle' ? 0.024 : b.w == 'rotary' ? 0.028 : 0.045;
		if (len > 0.05) items.push({id: 'bolt' + (b.lance ? 'L' : b.rift ? 'R' : b.side), pos: p, rot: [...a.map(x => x * wd), ...c.map(x => x * wd), ...dn.map(x => x * len)], light: LIGHT, amb: 1});
		V.lamps.push({pos: [b.x0 + dn[0] * head, b.y0 + dn[1] * head, b.z0 + dn[2] * head], radius: 0.12, col: b.rift ? [0.75, 0.55, 1] : V.boltCol[b.side], alpha: 0.9, min: 0.0015});
		if (t - b.t0 < 0.05 && b.w != 'needle' && !(C.fp && b.from == me.id)) V.lamps.push({pos: [b.x0, b.y0, b.z0], radius: 0.35 * flashK([b.x0, b.y0, b.z0]), col: [1, 0.9, 0.7], alpha: 0.9, min: 0.002}) }
	/* (0.5.0) slugs and rockets on their way, and what they leave behind them */
	for (const q of S.slugs) { const v = Math.hypot(q.vx, q.vy, q.vz) || 1, dn = [q.vx / v, q.vy / v, q.vz / v], near = Math.max(0, 1 - q.d / 18), p = [q.x + q.off[0] * near, q.y + q.off[1] * near, q.z + q.off[2] * near], a = norm(Math.abs(dn[1]) < 0.9 ? cross([0, 1, 0], dn) : cross([1, 0, 0], dn)), c = cross(dn, a);
		if (q.w == 'launcher') { items.push({id: 'lgren', pos: p, rot: [...a, ...c, ...dn], light: LIGHT, amb: AMB_U}); V.lamps.push({pos: p, radius: 0.05, col: q.d >= B.WEAPONS.launcher.arm.d ? [1, 0.45, 0.2] : [1, 0.8, 0.4], alpha: 0.85, min: 0.0012}) }   /* (0.29.0: a launched grenade, its lamp redder once armed) */
		else if (q.w == 'rockets') { items.push({id: 'rocket', pos: p, rot: [...a, ...c, ...dn], light: LIGHT, amb: AMB_U}); V.lamps.push({pos: add(p, dn.map(x => x * -0.36)), radius: 0.28, col: [1, 0.7, 0.35], alpha: 0.9, min: 0.003}) }
		else { const len = Math.min(q.w == 'coil' ? 4 : 2, q.d), wd = q.w == 'coil' ? 0.035 : 0.028; if (len > 0.05) items.push({id: q.w == 'coil' ? 'trailCoil' : 'bolt' + q.side, pos: add(p, dn.map(x => -x * len)), rot: [...a.map(x => x * wd), ...c.map(x => x * wd), ...dn.map(x => x * len)], light: LIGHT, amb: 1}); V.lamps.push({pos: p, radius: 0.06, col: q.w == 'coil' ? [0.55, 0.82, 1] : [1, 0.82, 0.5], alpha: 0.8, min: 0.0012}) }
		if (t - q.t0 < 0.06 && !(C.fp && q.from == me.id)) V.lamps.push({pos: q.mz, radius: (q.w == 'rockets' ? 0.6 : 0.35) * flashK(q.mz), col: [1, 0.85, 0.6], alpha: 0.8, min: 0.002}) }
	for (let r of V.lite ? S.trails.slice(-70) : S.trails) { if (r.kind == 'neutron' && C.fp && r.from == me.id && V.fpMz) r = Object.assign({}, r, {a: V.fpMz});   /* (0.30.0: one's own beam from the muzzle drawn in first person) */
		const k = (t - r.t0) / r.life; if (k < 0 || k >= 1) continue; const d = [r.b[0] - r.a[0], r.b[1] - r.a[1], r.b[2] - r.a[2]], L = Math.hypot(...d); if (L < 0.05) continue; const dn = d.map(x => x / L);
		/* (0.30.0) a neutron beam: a white-violet line hanging 0.4 s, thinning as it fades, and a faint ionised glow along it */
		if (r.kind == 'neutron') { const a = norm(Math.abs(dn[1]) < 0.9 ? cross(dn, [0, 1, 0]) : cross(dn, [1, 0, 0])), c = cross(dn, a), wd = 0.07 * (1 - k) + 0.012; items.push({id: 'beamN', pos: r.a, rot: [...a.map(x => x * wd), ...c.map(x => x * wd), ...d], light: LIGHT, amb: 1});
			for (let s = 4; s < L; s += 7) V.lamps.push({pos: [r.a[0] + dn[0] * s + Math.sin(s * 1.7 + r.t0 * 9) * 0.06 * k, r.a[1] + dn[1] * s + 0.08 * k, r.a[2] + dn[2] * s], radius: 0.16 * (1 - k) + 0.05, col: [0.72, 0.55, 1], alpha: 0.55 * (1 - k), min: 0.0015})
			if (t - r.t0 < 0.06 && !(C.fp && Math.hypot(r.a[0] - C.p[0], r.a[1] - C.p[1], r.a[2] - C.p[2]) < 1.6)) V.lamps.push({pos: r.a, radius: 0.5 * flashK(r.a), col: [0.86, 0.76, 1], alpha: 0.9, min: 0.002}) }
		else if (r.kind == 'smoke') items.push({id: 'smoke', pos: add(r.a, [0, k * 0.5, 0]), rot: scl(I3, Math.min(1, Math.max(0, Math.hypot(r.a[0] - C.p[0], r.a[1] - C.p[1], r.a[2] - C.p[2]) - 2.5) / 8) * (0.06 + 0.16 * Math.sqrt(k)) * (k > 0.55 ? (1 - k) / 0.45 : 1)), light: LIGHT, amb: AMB_U});
		else { const a = norm(Math.abs(dn[1]) < 0.9 ? cross(dn, [0, 1, 0]) : cross(dn, [1, 0, 0])), c = cross(dn, a), wd = 0.022 * (1 - k); items.push({id: 'trailCoil', pos: r.a, rot: [...a.map(x => x * wd), ...c.map(x => x * wd), ...d], light: LIGHT, amb: 1}) } }
	for (const h of S.hits) { const k = (t - h.t0) / (h.big ? 0.8 : 0.25); if (k > 1) continue;
		if (h.big) { items.push({id: 'flash', pos: [h.x, h.y, h.z], rot: scl(I3, 0.4 + 2.6 * k), light: LIGHT, amb: 1}); V.lamps.push({pos: [h.x, h.y, h.z], radius: 4 * (1 - k), col: [1, 0.6, 0.25], alpha: 1 - k}) }
		else V.lamps.push({pos: [h.x, h.y, h.z], radius: 0.22 * (1 - k) + 0.05, col: h.onUnit ? [1, 0.55, 0.35] : [1, 0.9, 0.7], alpha: 1 - k, min: 0.0015}) }
	for (const n of S.nades) if (!n.done) { items.push({id: n.w ? 'lgren' : 'nade', pos: [n.x, n.y, n.z], rot: I3, light: LIGHT, amb: AMB}); V.lamps.push({pos: [n.x, n.y + 0.07, n.z], radius: 0.06, col: [1, 0.5, 0.2], alpha: Math.floor((t - n.t0) * 6) % 2 ? 1 : 0.3, min: 0.0015}) }
	/* (0.2.0) at night, lamps on: each a bright point that shows the soldier from far off; the player's own as the
	   renderer's spotlight, ahead of the view */
	for (const u of S.units) if (u.lamp && u.state == 'alive' && u != me) { const hp = [u.x + Math.sin(u.yaw) * 0.18, u.y + B.eyeH(u) - 0.05, u.z + Math.cos(u.yaw) * 0.18]; V.lamps.push({pos: hp, radius: 0.1, col: [1, 0.95, 0.82], alpha: 0.95, min: 0.002}) }
	/* fog and haze dim every lamp with its distance (the sky's own discs aside) */
	if (fogK) for (const l of V.lamps) { if (l.sky) continue; const d = Math.hypot(l.pos[0] - C.p[0], l.pos[1] - C.p[1], l.pos[2] - C.p[2]); l.alpha = (l.alpha == null ? 1 : l.alpha) * Math.exp(-d * fogK * 0.8) }
	V.farN = V.noFar ? 0 : Af.level(V.afar, items, C.p, (V.tall || 720) / (2 * Math.tan(C.fov * Math.PI / 360)), V.lite);   /* (what is far enough drawn with its lighter model; noFar: a test's, all in full) */
	const F = {cam: {p: C.p, q: C.q}, fov: C.fov, items, glows, lamps: V.lamps, scale: V.scale, sharpen: V.sharpen}; if (V.F) F.near = 0.12;   /* (0.19.2: drawn at the resolution's share of the screen, sharpened onto it) */
	if (st) { const fl = env.flash || 0; F.lightCol = st.light.col.map(x => x / (1 - AMB)); F.ambCol = st.light.amb.map(x => (x + 2.4 * fl) / AMB);
		F.fog = {col: V.fogCol, k: fogK}; F.nightVision = env.nv ? 1 : 0;
		if (me.lamp && me.state == 'alive') { const e = C.eye || C.p; F.spot = {pos: [me.x, me.y + B.eyeH(me), me.z], dir: dirOf(cam.yaw, cam.pitch), strength: 1.6, cos: 0.86, range: 26} } }
	V.R.frame(F);
	return C }
/* a world point on the screen (for the HUD): [x, y] in 0..1 from the top left, and its distance; null behind */
function project(C, p, aspect) { const d = [p[0] - C.p[0], p[1] - C.p[1], p[2] - C.p[2]], z = d[0] * C.f[0] + d[1] * C.f[1] + d[2] * C.f[2]; if (z < 0.3) return null;
	const fy = 1 / Math.tan(C.fov * Math.PI / 360), x = (d[0] * C.r[0] + d[1] * C.r[1] + d[2] * C.r[2]) * fy / aspect / z, y = (d[0] * C.u[0] + d[1] * C.u[1] + d[2] * C.u[2]) * fy / z;
	return [0.5 + x / 2, 0.5 - y / 2, z] }
const RiftFpView = {retroCycle, retroMag, RETRO_T, create, frame, camera, aimPoint, project, quat, dirOf, prepare};
if (isNode) module.exports = RiftFpView; else root.RiftFpView = RiftFpView;
})(typeof window != 'undefined' ? window : globalThis);
