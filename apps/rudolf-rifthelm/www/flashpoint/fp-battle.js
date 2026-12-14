/* ===== Rifthelm: Flashpoint: a battle (docs/plan-flashpoint.md Parts 1, 1b, 3, 3b and 4; Stage A) =====
   King of the hill over a particle cannon, sixteen soldiers in two sides of eight: the player and fifteen bots (or
   sixteen bots, for the tests). Pure and deterministic for bots alone (a seed), so node can run whole battles.
   - Soldiers: one medium frame in Standard gear for 0.1.0: a shield (60, back 4 s after a hit) over armour (100), the
     pulse carbine and the pulse pistol, two grenades, and a nanite injector (four doses).
   - Clones (Part 1b): a killing blow from an explosive, to the head, or to a soldier downed once already in this life
     ends that body (VITALS TERMINATED); any other leaves them downed (VITAL SIGNS FAILING, 20 s) for a medic's
     injector (2 s held beside them; back with 40% armour and no shield). A downed soldier shot in the head by an
     enemy is finished. The fallen come back after 10 s as a clone: phased in beside a phase relay their side holds
     (the base's, or the forward relay that goes with the cannon) within 25 m, out of enemy sight where it can, or
     dropped in a pod at the base (4 s); 2 s phase-shifted, unhurt and unable to take the ring, ended by firing.
   - The ring (10 m) turns to the side alone in it: 10 s from unheld for one soldier, faster with more (5 s for four),
     twice as long from the enemy's; a contested ring stops. The cannon fires while held, a pulse every 20 s (the first 1.8 s after it is taken), climbing 5.5 s to the
     enemy carrier in orbit and taking 1/30 of its hull when it lands; a pulse in flight lands whoever holds the ring.
     The battle is won when a carrier is gone, or at 25 minutes by the side whose carrier has more hull left.
   - Bots see along a clear line from the eyes to the body (fp-field.js blocked), go for the nearest enemy they can
     see, attack the ring in waves, hold it from cover, revive their own (two medics a side) and finish the downed.
     Their aim by the difficulty (Rookie, Pilot, Admiral), as career.js scales a pilot's foes.
   - The player's shots are rays: spread by stance and aim, stopped by the first thing they meet (ground, cover or a
     body), a head 0.16 m round on top of a body 0.38 m round. Bots' shots at anyone are rolls against their aim,
     along a clear line only, and every miss lands on what it hits.
   Times in seconds, distances in metres, y up.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Fd = isNode ? require('./fp-field.js') : root.RiftFpField;
const Sk = () => isNode ? require('./fp-sky.js') : root.RiftFpSky;   /* (the weather's numbers, 0.2.0) */
const {RING, BASE, FWD, COVER, groundAt, topAt, blocked, clearOf, rng} = Fd;
const DT = 1 / 30, LIMIT = 1500, PULSE = 20, CLIMB = 5.5, HIT = 1 / 30, RESPAWN = 10, DOWN = 20, PHASE = 2, POD = 4, REVIVE = 2;
const FRAME = {hp: 100, sh: 60, regen: 4, rate: 30};
/* (0.3.0, Part 2) a soldier's suit: its numbers from fp-gear.js's derive; SUIT0 is the medium assault frame's stock fit in
   Standard gear (0.1.0's soldier), which the bots wear and the tests check against fp-gear.js */
const SUIT0 = {frame: 'medium-assault', size: 'medium', hp: 100, sh: 60, regen: 4, rate: 30, speed: 1, jump: 1, nades: 2, inj: 4, heal: 0, scan: 0, repair: 0, hive: 0, cloak: 0, respawn: 10, pod: 4,
	w: {carbine: {dmg: 12, mag: 32, reserve: 192, hip: 2.2, ads: 0.45}, pistol: {dmg: 24, mag: 12, reserve: 60, hip: 1.8, ads: 0.5}}};
const fullAmmo = s => ({carbine: {mag: s.w.carbine.mag, res: s.w.carbine.reserve}, pistol: {mag: s.w.pistol.mag, res: s.w.pistol.reserve}});
const ended = u => { u.lost = (u.lost || 0) + 1 };   /* (a clone lost: VITALS TERMINATED, Part 2c item 5) */
const WEAPONS = {
	carbine: {name: 'Pulse carbine', auto: true, rate: 0.11, dmg: 12, mag: 32, reserve: 192, reload: 2.1, hip: 2.2, ads: 0.45, range: 200, speed: 170, kick: 0.012, kickAds: 0.0072, drift: 0.004, settle: 7},
	pistol: {name: 'Pulse pistol', auto: false, rate: 0.26, dmg: 24, mag: 12, reserve: 60, reload: 1.6, hip: 1.8, ads: 0.5, range: 120, speed: 160, kick: 0.03, kickAds: 0.018, drift: 0.006, settle: 10}};
const GRENADE = {fuse: 2.5, radius: 4.5, dmg: 140, speed: 16};
const DIFF = {rookie: {aim: 0.7, react: 0.55}, pilot: {aim: 1, react: 0.35}, admiral: {aim: 1.25, react: 0.22}};
const SPEED = {walk: 4.6, sprint: 7.0, crouch: 2.2, bot: 5.1};
const NAMES = {A: ['Vesk', 'Halloran', 'Ruuth', 'Ostrander', 'Kaile', 'Merrow', 'Dunmore', 'Tasker'], B: ['Ilith', 'Saarvo', 'Quenn', 'Brask', 'Tollis', 'Yvane', 'Corrow', 'Hesk']};
const PLAYER = 'A1';
/* opts: {seed, diff, g (the world's gravity in g), hull {A, B}, bots (true: the player's place taken by a bot too), names,
   wx (fp-sky.js weather: how far one sees, moment by moment), dark (0 day to 1 a moonless night);
   (0.3.0) suit (the player's, fp-gear.js derive), clones (how many clones' worth of its stock there is), suitStd (what
   the player wears once that runs out)} */
function make(opts) {
	opts = opts || {};
	const R = rng(opts.seed == null ? 1 : opts.seed), diff = DIFF[opts.diff] ? opts.diff : 'pilot';
	const S = {t: 0, seq: 0, R, diff, g: opts.g || 1, wx: opts.wx || null, dark: opts.dark || 0, vis: 130, units: [], bolts: [], hits: [], events: [], radio: [], kills: [], pods: [], nades: [], pulses: [],
		ring: {p: 0, held: null, heldAt: 0, contested: false, lastShot: 0, lastSide: null}, hull: {A: opts.hull ? opts.hull.A : 1, B: opts.hull ? opts.hull.B : 1}, said: {}, wave: {A: 0, B: 0}, over: 0, winner: null, how: null, shots: {A: 0, B: 0},
		playerId: opts.bots ? null : PLAYER, executions: 0, stats: {shots: 0, through: 0}};
	const names = opts.names || NAMES;
	for (const side of ['A', 'B']) for (let i = 0; i < 8; i++) { const b = BASE[side], dir = side == 'A' ? -1 : 1;
		const m = side == 'A' ? 1 : -1;   /* side B mirrors side A through the centre, as the field does */
		const mine = side == 'A' && i == 1 && !opts.bots, suit = mine && opts.suit ? opts.suit : SUIT0;
		const u = {id: side + i, suit, clones: mine && opts.clones != null ? opts.clones : null, suitStd: mine ? opts.suitStd || null : null, lost: 0, cloakE: suit.cloak, cloaked: false, side, i, name: names[side][i] || side + i, bot: !(side == 'A' && i == 1 && !opts.bots), x: b.x + m * (i - 3.5) * 4, z: b.z + dir * (6 + (i % 3) * 3), y: 0, vx: 0, vz: 0, vy: 0, yaw: side == 'A' ? Math.PI : 0, pitch: 0,
			hp: suit.hp, sh: suit.sh, hurtAt: -99, state: 'alive', downT: 0, downs: 0, respawn: 0, phase: 0, crouch: false, onGround: true, weapon: 'carbine', swapT: 0, cd: R() * 0.8, reload: 0,
			ammo: fullAmmo(suit), nades: suit.nades, medic: i == 1 || i == 4, inj: suit.inj, reviving: null, reviveT: 0, aim: null, aimAt: -9, goal: null, goalAt: -9, walk: R() * 6, born: 0, fall: 0,
			pts: {kills: 0, assists: 0, deaths: 0, revives: 0, obj: 0, caps: 0, execs: 0}, dmgBy: {}, pace: 0.9 + R() * 0.2, lane: m * [-36, 0, 36, -18, 18, -48, 48, 0][i], spawnPick: null};
		u.y = groundAt(u.x, u.z); S.units.push(u) }
	return S;
}
const alive = u => u.state == 'alive';
const live = u => u.state == 'alive' && u.phase <= 0;
const byId = (S, id) => S.units.find(u => u.id == id);
const player = S => S.playerId ? byId(S, S.playerId) : null;
function say(S, side, key, v) { S.radio.push({t: S.t, side, key, v: v || {}}); if (S.radio.length > 60) S.radio.splice(0, S.radio.length - 60) }
function ev(S, type, o) { S.events.push(Object.assign({t: S.t, type, n: ++S.seq}, o)) }   /* (n: a count that trimming doesn't move, for the sounds and the HUD) */
const eyeH = u => u.state == 'downed' ? 0.35 : u.crouch ? 1.05 : 1.6;
const chestH = u => u.state == 'downed' ? 0.3 : u.crouch ? 0.8 : 1.25;
/* (0.2.0, Part 1c items 6 and 7) how far a soldier sees another: 130 m, less in fog, snow, dust and storms (the
   weather's own distance); at night only 30 m (more by moonlight; the owner, 2026-12-14) unless the other shows a lamp or has just fired */
function sightOf(S, e) { const v = Math.min(130, S.vis || 130); if (e.cloaked) return Math.min(v, 6); if (!S.dark) return v; const lit = e.lamp || S.t - (e.firedAt || -9) < 1.5; return lit ? v : Math.min(v, 30 + (130 - 30) * (1 - S.dark)) }
function sees(S, u, e) { return Math.hypot(e.x - u.x, e.z - u.z) < sightOf(S, e) && !blocked(u.x, u.y + eyeH(u), u.z, e.x, e.y + chestH(e), e.z) }
function relayFor(S, side) { return S.ring.held == side ? FWD : BASE[side] }
/* where a clone comes back: within 25 m of the relay, the point farthest from the enemy and out of sight if there is one */
function spawnPoint(S, u, at) { const R = S.R; let best = null, bs = -1;
	for (let k = 0; k < 14; k++) { const a = R() * 6.283, d = 4 + R() * 21, x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d; if (topAt(x, z) > groundAt(x, z) + 0.1 || Math.abs(x) > 118 || Math.abs(z) > 118) continue;
		let m = 1e9, seen = false; for (const e of S.units) if (e.side != u.side && alive(e)) { const dd = Math.hypot(e.x - x, e.z - z); m = Math.min(m, dd); if (dd < 70 && !blocked(e.x, e.y + 1.6, e.z, x, groundAt(x, z) + 1.2, z)) seen = true }
		const sc = m + (seen ? 0 : 60); if (sc > bs) { bs = sc; best = [x, z] } }
	return best || [at.x + 3, at.z + 3] }
/* a killing blow: downed, or terminated (an explosive, the head, or downed once already in this life) */
function down(S, u, by, explosive, head) {
	const term = explosive || head || u.downs >= 1;
	u.pts.deaths++; u.hp = 0; u.sh = 0; u.aim = null; u.reviving = null; u.reviveT = 0;
	const k = byId(S, by); if (k) { k.pts.kills++; for (const id of Object.keys(u.dmgBy)) if (id != by && S.t - u.dmgBy[id] < 10) { const a = byId(S, id); if (a && a.side == k.side) a.pts.assists++ } }
	u.dmgBy = {}; S.kills.push({t: S.t, by, of: u.id, term}); if (S.kills.length > 40) S.kills.shift();
	ev(S, 'down', {id: u.id, by, term, explosive: !!explosive, head: !!head, x: u.x, z: u.z});
	if (term) { u.state = 'dead'; ended(u); u.respawn = u.suit.respawn; u.fall = 0; u.termAt = S.t; u.termBy = by; u.termHow = explosive ? 'explosive' : head ? 'head' : 'twice' }
	else { u.state = 'downed'; u.downs++; u.downT = DOWN; u.fall = 0; u.downAt = S.t }
}
function hurt(S, e, dmg, by, explosive, head) {
	if (!alive(e) || e.phase > 0 || S.over) return false;
	let d = dmg; if (e.sh > 0) { const s = Math.min(e.sh, d); e.sh -= s; d -= s } e.hp -= d; e.dmgBy[by] = S.t; e.hurtAt = S.t;
	if (e.hp <= 0) { down(S, e, by, explosive, head); return true } return false }
function terminateDowned(S, e, by) { e.state = 'dead'; ended(e); e.respawn = Math.max(0, e.suit.respawn - (S.t - e.downAt)); e.termAt = S.t; e.termBy = by; e.termHow = 'executed'; e.fall = Math.max(e.fall, 1); ev(S, 'execute', {id: e.id, by}); const k = byId(S, by); if (k) k.pts.execs++ }
/* ---------- the player's shot: a ray, with spread, against bodies, heads and the field ---------- */
function rayHits(o, d, a, b, r) {   /* the nearest t along o + d t (d unit) within r of the segment a-b, or null */
	const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ao = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], ee = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2], de = d[0] * ab[0] + d[1] * ab[1] + d[2] * ab[2];
	const da = d[0] * ao[0] + d[1] * ao[1] + d[2] * ao[2], ea = ab[0] * ao[0] + ab[1] * ao[1] + ab[2] * ao[2], den = dd * ee - de * de;
	let t = den > 1e-9 ? (de * ea - ee * da) / den : 0, s = ee > 1e-9 ? (ea + t * de) / ee : 0; s = Math.max(0, Math.min(1, s)); t = Math.max(0, (s * de - da) / dd);
	const p = [o[0] + d[0] * t - a[0] - ab[0] * s, o[1] + d[1] * t - a[1] - ab[1] * s, o[2] + d[2] * t - a[2] - ab[2] * s], dist = Math.hypot(p[0], p[1], p[2]);
	if (dist > r) return null; return Math.max(0, t - Math.sqrt(r * r - dist * dist)) }
function bodyOf(u) {   /* the body's segment and the head's centre */
	if (u.state == 'downed') { const fx = Math.sin(u.yaw), fz = Math.cos(u.yaw), y = u.y + 0.25; return {a: [u.x - fx * 0.7, y, u.z - fz * 0.7], b: [u.x + fx * 0.5, y, u.z + fz * 0.5], r: 0.32, head: [u.x + fx * 0.85, y, u.z + fz * 0.85]} }
	const top = u.crouch ? 1.0 : 1.45; return {a: [u.x, u.y + 0.15, u.z], b: [u.x, u.y + top, u.z], r: 0.38, head: [u.x, u.y + top + 0.23, u.z]} }
function playerShot(S, u, yaw, pitch, ads, moving) {
	const W = WEAPONS[u.weapon], Ws = u.suit.w[u.weapon], R = S.R, spr = (ads ? Ws.ads : Ws.hip * (moving ? 1.5 : 1) * (u.crouch ? 0.7 : 1)) * Math.PI / 180;
	const a = R() * 6.283, s = Math.sqrt(R()) * spr, y2 = yaw + Math.cos(a) * s, p2 = pitch + Math.sin(a) * s;
	const d = [Math.sin(y2) * Math.cos(p2), Math.sin(p2), Math.cos(y2) * Math.cos(p2)], o = [u.x, u.y + eyeH(u), u.z];
	const far = [o[0] + d[0] * W.range, o[1] + d[1] * W.range, o[2] + d[2] * W.range], wb = blocked(o[0], o[1], o[2], far[0], far[1], far[2]);
	let best = wb ? Math.hypot(wb.x - o[0], wb.y - o[1], wb.z - o[2]) : W.range, hit = null, head = false;
	for (const e of S.units) { if (e.side == u.side || !(e.state == 'alive' || e.state == 'downed')) continue; if (Math.hypot(e.x - u.x, e.z - u.z) > W.range + 2) continue;
		const B = bodyOf(e), th = rayHits(o, d, B.head, B.head, 0.16), tb = rayHits(o, d, B.a, B.b, B.r);
		if (th != null && th < best) { best = th; hit = e; head = true } if (tb != null && tb < best - 0.001) { best = tb; hit = e; head = false } }
	const end = [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best], mz = [u.x + Math.sin(yaw) * 0.6, u.y + eyeH(u) - 0.12, u.z + Math.cos(yaw) * 0.6];
	S.bolts.push({side: u.side, x0: mz[0], y0: mz[1], z0: mz[2], x1: end[0], y1: end[1], z1: end[2], t0: S.t, dur: best / W.speed, target: hit ? hit.id : null, head, from: u.id, dmg: Ws.dmg, w: u.weapon, ray: true});
	S.stats.shots++;
	return hit }
/* ---------- a grenade: thrown, bouncing, then 4.5 m of blast that cover between stops ---------- */
function throwNade(S, u) { const sp = GRENADE.speed, p = Math.max(-0.2, u.pitch) + 0.35; S.nades.push({side: u.side, from: u.id, x: u.x + Math.sin(u.yaw) * 0.5, y: u.y + eyeH(u) - 0.2, z: u.z + Math.cos(u.yaw) * 0.5, vx: Math.sin(u.yaw) * Math.cos(p) * sp + u.vx, vy: Math.sin(p) * sp, vz: Math.cos(u.yaw) * Math.cos(p) * sp + u.vz, t0: S.t}); u.nades--; ev(S, 'throw', {id: u.id}) }
function stepNades(S) { const g = 9.81 * S.g;
	for (const n of S.nades) { if (n.done) continue; n.vy -= g * DT; const nx = n.x + n.vx * DT, ny = n.y + n.vy * DT, nz = n.z + n.vz * DT, top = topAt(nx, nz);
		if (ny < top) { if (topAt(nx, n.z) > n.y) n.vx *= -0.4; if (topAt(n.x, nz) > n.y) n.vz *= -0.4; if (n.y >= top - 0.05) { n.vy = Math.abs(n.vy) * 0.35; n.vx *= 0.6; n.vz *= 0.6 } n.y = Math.max(n.y, top + 0.05) }
		else { n.x = nx; n.y = ny; n.z = nz }
		if (S.t - n.t0 >= GRENADE.fuse) { n.done = true; ev(S, 'boom', {x: n.x, y: n.y, z: n.z, small: true}); S.hits.push({x: n.x, y: n.y + 0.5, z: n.z, t0: S.t, big: true});
			for (const v of S.units) { if (v.side == n.side) continue; const d = Math.hypot(v.x - n.x, v.y + 0.9 - n.y, v.z - n.z); if (d > GRENADE.radius) continue;
				if (blocked(n.x, n.y + 0.3, n.z, v.x, v.y + chestH(v), v.z)) continue;
				if (v.state == 'downed') { terminateDowned(S, v, n.from); continue } hurt(S, v, GRENADE.dmg * (1 - d / GRENADE.radius * 0.7), n.from, true, false) } } }
	S.nades = S.nades.filter(n => !n.done || S.t - n.t0 < GRENADE.fuse + 0.2) }
/* ---------- the player, moved by the controls ----------
   input: {mx, mz (-1..1, to the right and ahead), yaw, pitch, shotYaw, shotPitch (the eye to what the sights are on), fire, ads, sprint, crouch, jump, reload, swap, nade, use, giveUp, spawn ('relay', 'pod')} */
function stepPlayer(S, u, I) {
	const t = S.t, g = 9.81 * S.g, slow = Math.pow(1 / Math.max(0.4, S.g), 0.25);
	if (I.spawn) u.spawnPick = I.spawn;
	if (u.state == 'downed') { if (I.giveUp && t - u.downAt >= 3) { u.state = 'dead'; ended(u); u.respawn = Math.max(0, u.suit.respawn - (t - u.downAt)); u.termAt = t; u.termHow = 'gaveup'; ev(S, 'giveup', {id: u.id}) } return }
	if (u.state != 'alive') return;
	u.yaw = I.yaw; u.pitch = Math.max(-1.4, Math.min(1.4, I.pitch));
	u.crouch = !!I.crouch && u.onGround;
	const sprint = I.sprint && !I.ads && !u.crouch && I.mz > 0.3 && !I.fire, sp = (u.crouch ? SPEED.crouch : sprint ? SPEED.sprint : SPEED.walk) * u.suit.speed * (I.ads ? 0.6 : 1) * slow * (u.reviving ? 0 : 1);
	const fx = Math.sin(u.yaw), fz = Math.cos(u.yaw), rx = Math.cos(u.yaw), rz = -Math.sin(u.yaw);
	let wx = fx * (I.mz || 0) + rx * (I.mx || 0), wz = fz * (I.mz || 0) + rz * (I.mx || 0);   /* (right: (cos yaw, 0, -sin yaw)) */ const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l }
	const acc = u.onGround ? 12 : 2.5; u.vx += (wx * sp - u.vx) * Math.min(1, acc * DT); u.vz += (wz * sp - u.vz) * Math.min(1, acc * DT);
	/* the grids: a step up of 0.4 m; in the air, a mantle onto anything within a metre of the feet (chest-high cover) */
	const tryMove = (nx, nz) => { const top = topAt(nx, nz); if (top <= u.y + 0.4) return true; if (!u.onGround && top <= u.y + 1.0) { u.y = top; u.vy = 0; u.onGround = true; ev(S, 'mantle', {id: u.id}); return true } return false };
	const nx = u.x + u.vx * DT, nz = u.z + u.vz * DT;
	if (tryMove(nx, u.z)) u.x = nx; else u.vx = 0;
	if (tryMove(u.x, nz)) u.z = nz; else u.vz = 0;
	for (const e of S.units) { if (e == u || !alive(e)) continue; const dx = u.x - e.x, dz = u.z - e.z, d = Math.hypot(dx, dz); if (d < 0.7 && d > 0.001) { u.x = e.x + dx / d * 0.7; u.z = e.z + dz / d * 0.7 } }
	u.x = Math.max(-120, Math.min(120, u.x)); u.z = Math.max(-120, Math.min(120, u.z));
	const top = topAt(u.x, u.z), floor = top <= u.y + 0.45 ? top : groundAt(u.x, u.z);
	if (u.onGround && I.jump && !u.crouch) { u.vy = 4.2 * u.suit.jump * slow; u.onGround = false; ev(S, 'jump', {id: u.id}) }
	u.vy -= g * DT; u.y += u.vy * DT;
	if (u.y <= floor) { if (!u.onGround && u.vy < -6) ev(S, 'land', {id: u.id, hard: true}); u.y = floor; u.vy = 0; u.onGround = true } else if (u.y > floor + 0.05) u.onGround = false;
	u.walk += Math.hypot(u.vx, u.vz) * DT * 1.55;
	u.phase = Math.max(0, u.phase - DT);
	/* the weapon: swap, reload, fire */
	const W = WEAPONS[u.weapon], Ws = u.suit.w[u.weapon], am = u.ammo[u.weapon];
	if (I.swap && u.swapT <= 0) { u.weapon = u.weapon == 'carbine' ? 'pistol' : 'carbine'; u.swapT = 0.45; u.reload = 0; ev(S, 'swap', {id: u.id, w: u.weapon}) }
	if (u.swapT > 0) u.swapT -= DT;
	if (u.reload > 0) { u.reload -= DT; if (u.reload <= 0) { const want = Ws.mag - am.mag, n = Math.min(want, am.res); am.mag += n; am.res -= n } }
	else if ((I.reload && am.mag < Ws.mag && am.res > 0) || (I.fire && am.mag <= 0 && am.res > 0)) { u.reload = W.reload; ev(S, 'reload', {id: u.id, w: u.weapon}) }
	u.cd -= DT;
	const trig = I.fire && (W.auto || !u.fireHeld);
	if (trig && u.cd <= 0 && u.reload <= 0 && u.swapT <= 0 && am.mag > 0 && !u.reviving) { u.cd = W.rate; am.mag--; u.phase = 0; u.firedAt = S.t; const hit = playerShot(S, u, I.shotYaw != null ? I.shotYaw : u.yaw, I.shotPitch != null ? I.shotPitch : u.pitch, I.ads, l > 0.2); ev(S, 'shot', {id: u.id, w: u.weapon, x: u.x, z: u.z}); if (hit) u.lastHit = S.t }
	u.fireHeld = !!I.fire;
	if (I.nade && u.nades > 0 && !u.nadeHeld) throwNade(S, u); u.nadeHeld = !!I.nade;
	/* the injector: held beside a downed ally */
	if (I.use && u.inj > 0) { let f = null, bd = 2.2; for (const e of S.units) if (e.side == u.side && e.state == 'downed') { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < bd) { bd = d; f = e } }
		if (f) { if (u.reviving != f.id) { u.reviving = f.id; u.reviveT = 0; ev(S, 'injstart', {id: u.id}) } u.reviveT += DT; if (u.reviveT >= REVIVE) revive(S, u, f) } else { u.reviving = null; u.reviveT = 0 } }
	else { u.reviving = null; u.reviveT = 0 }
	/* (0.3.0) the repair tool: Use held beside a hurt ally (not downed) mends their armour */
	u.repairing = null;
	if (I.use && !u.reviving && u.suit.repair) { let f = null, bd = 2.2; for (const e of S.units) if (e != u && e.side == u.side && alive(e) && e.hp < e.suit.hp) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < bd) { bd = d; f = e } }
		if (f) { f.hp = Math.min(f.suit.hp, f.hp + u.suit.repair * DT); u.repairing = f.id; u.pts.repair = (u.pts.repair || 0) + u.suit.repair * DT } }
	/* (0.3.0) the cloak: crouched, still and not firing, while the battery lasts; it comes back at a third of the pace */
	if (u.suit.cloak) { const still = u.crouch && Math.hypot(u.vx, u.vz) < 0.6 && t - (u.firedAt || -9) > 1.5 && !u.reviving && !u.repairing;
		const was = u.cloaked; u.cloaked = still && u.cloakE > 0.05; if (u.cloaked) u.cloakE = Math.max(0, u.cloakE - DT); else u.cloakE = Math.min(u.suit.cloak, u.cloakE + DT / 3);
		if (u.cloaked != was) ev(S, u.cloaked ? 'cloak' : 'uncloak', {id: u.id}) }
}
function revive(S, m, f) { f.state = 'alive'; f.hp = f.suit.hp * 0.4; f.sh = 0; f.hurtAt = S.t; f.phase = 0; m.inj--; m.pts.revives++; m.reviving = null; m.reviveT = 0; ev(S, 'revive', {id: f.id, by: m.id}) }
/* ---------- a bot ---------- */
function stepBot(S, u) {
	const R = S.R, t = S.t, D = DIFF[S.diff];
	u.phase = Math.max(0, u.phase - DT);
	/* what to do, every half second: revive, hold the ring from cover, or attack it in waves */
	if (t - u.goalAt > 0.5) { u.goalAt = t;
		const own = S.ring.held == u.side, d0 = Math.hypot(u.x, u.z); u.reviving = null;
		if (u.medic && u.inj > 0) { let best = null, bd = 38; for (const f of S.units) if (f.side == u.side && f.state == 'downed' && f.downT > 3) { const d = Math.hypot(f.x - u.x, f.z - u.z); if (d < bd && !S.units.some(m => m != u && m.reviving == f.id)) { bd = d; best = f } } if (best) { u.reviving = best.id; u.goal = [best.x, best.z] } }
		if (!u.reviving) {
			if (own) { const a = (u.i / 8) * 6.283 + (u.side == 'A' ? 0.3 : 0.3 + Math.PI) + Math.sin(t * 0.02 + u.i) * 0.3, rr = u.i % 4 == 0 ? 6 : 17 + (u.i % 2) * 8;
				let gx = Math.cos(a) * rr, gz = Math.sin(a) * rr + (u.side == 'A' ? -1 : 1) * 4;
				let bc = null, bd = 9; for (const c of COVER) { const d = Math.hypot(c.x - gx, c.z - gz); if (d < bd) { bd = d; bc = c } } if (bc && rr > 8) { gx = bc.x; gz = bc.z }
				u.goal = [gx, gz] }
			else { const dir = u.side == 'A' ? 1 : -1;
				const mates = S.units.filter(f => f.side == u.side && live(f) && Math.hypot(f.x, f.z) < 62 && Math.hypot(f.x, f.z) > 30).length;
				if (S.wave[u.side] < t && mates >= 5) S.wave[u.side] = t + 40;
				if (d0 > 36 && S.wave[u.side] < t && d0 < 70) u.goal = [u.lane * 0.8, dir * 48];
				else if (d0 > 36) { const mid = Math.max(24, Math.min(70, d0 - 18)); u.goal = [u.lane * Math.min(1, mid / 60), dir * mid] }
				else u.goal = [Math.cos(u.i * 0.8 + (u.side == 'A' ? 0 : Math.PI)) * 5, Math.sin(u.i * 0.8 + (u.side == 'A' ? 0 : Math.PI)) * 5] }
			/* a contested ring: round the plinth to the nearest enemy in it */
			if (S.ring.contested && d0 < RING + 4) { let ne = null, nd = 1e9; for (const e of S.units) if (e.side != u.side && live(e) && Math.hypot(e.x, e.z) < RING) { const dd = Math.hypot(e.x - u.x, e.z - u.z); if (dd < nd) { nd = dd; ne = e } } if (ne) u.goal = [ne.x, ne.z] } } }
	/* targets: the nearest enemy it can see, looked for again after its reaction time */
	if (t - u.aimAt > D.react || (u.aim && !live(u.aim))) { u.aimAt = t; let best = null;
		const cand = []; for (const e of S.units) if (e.side != u.side && live(e)) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < 70) cand.push([d, e]) }
		cand.sort((a, b) => a[0] - b[0]); for (const [, e] of cand.slice(0, 4)) if (sees(S, u, e)) { best = e; break }
		if (best && !u.aim) u.cd = Math.max(u.cd, D.react * 0.8);
		u.aim = best;
		if (!best && R() < 0.12) for (const e of S.units) if (e.side != u.side && e.state == 'downed' && Math.hypot(e.x - u.x, e.z - u.z) < 26 && sees(S, u, e)) { terminateDowned(S, e, u.id); S.bolts.push({side: u.side, x0: u.x, y0: u.y + 1.45, z0: u.z, x1: e.x, y1: e.y + 0.3, z1: e.z, t0: t, dur: 0.06, from: u.id}); ev(S, 'shot', {id: u.id, w: 'carbine', x: u.x, z: u.z}); break } }
	/* moving */
	const gx = u.goal ? u.goal[0] : u.x, gz = u.goal ? u.goal[1] : u.z, firing = !!u.aim;
	const dx = gx - u.x, dz = gz - u.z, d = Math.hypot(dx, dz), sp = SPEED.bot * u.pace * Math.pow(1 / Math.max(0.4, S.g), 0.25) * (firing ? 0.45 : 1) * (u.reviving && d < 3 ? 0.4 : 1);
	if (d > 1.2) { u.vx += (dx / d * sp - u.vx) * 0.12; u.vz += (dz / d * sp - u.vz) * 0.12 } else { u.vx *= 0.85; u.vz *= 0.85 }
	if (firing) { const sx = -(u.aim.z - u.z), sz = u.aim.x - u.x, n = Math.hypot(sx, sz) || 1, st = Math.sin(t * 1.3 + u.i * 2.1); u.vx += sx / n * st * 0.06; u.vz += sz / n * st * 0.06 }
	u.x += u.vx * DT; u.z += u.vz * DT; clearOf(u);
	for (const e of S.units) { if (e == u || !alive(e)) continue; const ex = u.x - e.x, ez = u.z - e.z, dd = Math.hypot(ex, ez); if (dd < 0.7 && dd > 0.001) { u.x = e.x + ex / dd * 0.7; u.z = e.z + ez / dd * 0.7 } }
	u.y = groundAt(u.x, u.z); u.walk += Math.hypot(u.vx, u.vz) * DT * 1.55;
	u.crouch = firing && !u.reviving && (u.i % 3 == 0);
	const face = firing ? Math.atan2(u.aim.x - u.x, u.aim.z - u.z) : Math.hypot(u.vx, u.vz) > 0.7 ? Math.atan2(u.vx, u.vz) : u.yaw;
	let dy = face - u.yaw; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283; u.yaw += dy * Math.min(1, DT * (firing ? 9 : 5));
	u.pitch = firing ? Math.atan2((u.aim.y + chestH(u.aim)) - (u.y + eyeH(u)), Math.hypot(u.aim.x - u.x, u.aim.z - u.z)) : 0;
	/* reviving: two seconds beside the downed */
	if (u.reviving) { const f = byId(S, u.reviving); if (!f || f.state != 'downed') { u.reviving = null; u.reviveT = 0 }
		else if (Math.hypot(f.x - u.x, f.z - u.z) < 1.8 && !(t - u.hurtAt < 0.5)) { u.reviveT += DT; if (u.reviveT >= REVIVE) revive(S, u, f) } else u.reviveT = 0 }
	/* firing: a roll against its aim, along a clear line; a miss lands on what it meets */
	const am = u.ammo.carbine;
	if (u.reload > 0) { u.reload -= DT; if (u.reload <= 0) am.mag = u.suit.w.carbine.mag }
	if (firing && u.reload <= 0 && (u.cd -= DT) <= 0 && Math.abs(dy) < 0.35) {
		u.cd = WEAPONS.carbine.rate * (1.4 + R() * 0.8); am.mag--; u.firedAt = t; if (am.mag <= 0) { u.reload = WEAPONS.carbine.reload; ev(S, 'reload', {id: u.id, w: 'carbine'}) }
		const e = u.aim, dd = Math.hypot(e.x - u.x, e.z - u.z), moving = Math.hypot(e.vx, e.vz) > 2;
		const pHit = Math.min(0.85, (0.5 - dd / 180) * (moving ? 0.75 : 1) * (e.crouch ? 0.75 : 1) * D.aim);
		const hit = R() < pHit, head = hit && R() < 0.05, x0 = u.x + Math.sin(u.yaw) * 0.6, y0 = u.y + eyeH(u) - 0.15, z0 = u.z + Math.cos(u.yaw) * 0.6;
		const tx = e.x + (hit ? 0 : (R() - 0.5) * 2.4), tz = e.z + (hit ? 0 : (R() - 0.5) * 2.4), ty = e.y + (hit ? (head ? chestH(e) + 0.45 : chestH(e)) : 0.2 + R() * 1.7);
		let ok = hit, ex = tx, ey = ty, ez = tz; const bk = blocked(x0, y0, z0, tx, ty, tz);
		if (bk) { ok = false; ex = bk.x; ey = bk.y; ez = bk.z }
		else if (!hit) { const fx = x0 + (tx - x0) * 1.4, fy = y0 + (ty - y0) * 1.4, fz = z0 + (tz - z0) * 1.4, b2 = blocked(x0, y0, z0, fx, fy, fz); if (b2) { ex = b2.x; ey = b2.y; ez = b2.z } else { ex = fx; ey = fy; ez = fz } }
		S.bolts.push({side: u.side, x0, y0, z0, x1: ex, y1: ey, z1: ez, t0: t, dur: Math.hypot(ex - x0, ez - z0) / WEAPONS.carbine.speed, target: ok ? e.id : null, head, from: u.id, dmg: u.suit.w.carbine.dmg, w: 'carbine'});
		S.stats.shots++; ev(S, 'shot', {id: u.id, w: 'carbine', x: x0, z: z0});
	}
}
/* ---------- one step of the battle ---------- */
function step(S, I) {
	const R = S.R, t = S.t; I = I || {};
	if (S.wx && Sk()) S.vis = Sk().wxAt(S.wx, t).vis;
	/* lamps: bots light theirs on a dark night (all but every third, who fight dark); the player's by the controls */
	if (S.dark > 0.6) for (const u of S.units) if (u.bot) u.lamp = u.state == 'alive' && u.i % 3 != 0;
	if (I.lamp != null) { const p = player(S); if (p) p.lamp = !!I.lamp }
	if (S.over) { for (const u of S.units) { u.vx *= 0.9; u.vz *= 0.9; if (u.state != 'alive') u.fall += DT } S.t += DT; S.bolts = S.bolts.filter(b => t < b.t0 + b.dur + 0.05); S.hits = S.hits.filter(h => t < h.t0 + 0.8); trim(S); return }
	for (const u of S.units) {
		/* shields come back 4 s after the last hit */
		if (alive(u) && t - u.hurtAt > u.suit.regen) u.sh = Math.min(u.suit.sh, u.sh + u.suit.rate * DT);
		/* (0.3.0) a medical kit mends armour 6 s after the last hit; a nanohive refills its holder's and those near them a
		   magazine's worth every 8 s (less at higher tiers) */
		if (u.suit.heal && alive(u) && t - u.hurtAt > 6 && u.hp < u.suit.hp) u.hp = Math.min(u.suit.hp, u.hp + u.suit.heal * DT);
		if (u.suit.hive && alive(u) && (u.hiveT = (u.hiveT || 0) + DT) >= 8 / u.suit.hive) { u.hiveT = 0;
			for (const f of S.units) if (f.side == u.side && alive(f) && Math.hypot(f.x - u.x, f.z - u.z) < 6) for (const w of ['carbine', 'pistol']) { const a = f.ammo[w], top = f.suit.w[w].reserve; if (a.res < top) { a.res = Math.min(top, a.res + f.suit.w[w].mag); ev(S, 'hive', {id: f.id, by: u.id}) } } }
		if (u.state == 'pod') { u.podT -= DT; if (u.podT <= 0) { u.state = 'alive'; u.phase = PHASE; u.y = groundAt(u.x, u.z); u.onGround = true; ev(S, 'land', {id: u.id, pod: true, x: u.x, z: u.z}) } continue }
		if (u.state == 'dead') { u.fall += DT; if ((u.respawn -= DT) <= 0) respawn(S, u); continue }
		if (u.state == 'downed') { u.fall += DT; u.downT -= DT;
			const medic = S.units.find(m => m.reviving == u.id);
			if (u.downT <= 0 || (u.bot && !medic && t - u.downAt > 12)) { u.state = 'dead'; ended(u); u.respawn = Math.max(0, u.suit.respawn - (t - u.downAt)); u.termAt = t; u.termHow = 'bled'; ev(S, 'bleedout', {id: u.id}) }
			if (!u.bot) stepPlayer(S, u, I);
			continue }
		if (u.bot) stepBot(S, u); else stepPlayer(S, u, I);
	}
	/* bolts land: a bot's on its target if it hit; the player's ray on its body or head (a downed enemy's head finishes them) */
	for (const b of S.bolts) if (!b.done && t >= b.t0 + b.dur) { b.done = true; const e = b.target && byId(S, b.target);
		S.hits.push({x: b.x1, y: b.y1, z: b.z1, t0: t, side: b.side, onUnit: !!e});
		if (e) { if (e.state == 'downed') { if (b.ray && b.head) terminateDowned(S, e, b.from) } else if (hurt(S, e, b.dmg * (b.head ? 2 : 1), b.from, false, b.head)) {} ev(S, 'hit', {id: e.id, by: b.from, head: b.head}) } }
	S.bolts = S.bolts.filter(b => t < b.t0 + b.dur + 0.05); S.hits = S.hits.filter(h => t < h.t0 + 0.8);
	stepNades(S);
	/* the ring turns to the side alone in it (phased clones don't count) */
	const inA = S.units.filter(u => u.side == 'A' && live(u) && Math.hypot(u.x, u.z) < RING), inB = S.units.filter(u => u.side == 'B' && live(u) && Math.hypot(u.x, u.z) < RING), rg = S.ring, was = rg.held;
	for (const u of inA.concat(inB)) u.pts.obj += DT;
	const rate = n => 0.1 + 0.04 * (n - 1);   /* (10 s from unheld for one soldier alone; 5 s for four) */
	if (inA.length && !inB.length) rg.p = Math.min(1, rg.p + DT * rate(inA.length)); else if (inB.length && !inA.length) rg.p = Math.max(-1, rg.p - DT * rate(inB.length));
	rg.contested = inA.length > 0 && inB.length > 0;
	if (rg.p >= 1) rg.held = 'A'; else if (rg.p <= -1) rg.held = 'B'; else if ((rg.held == 'A' && rg.p <= 0) || (rg.held == 'B' && rg.p >= 0)) rg.held = null;
	if (rg.held != was) { rg.heldAt = t; if (rg.held) { for (const u of (rg.held == 'A' ? inA : inB)) u.pts.caps++; say(S, rg.held, 'taken'); say(S, rg.held == 'A' ? 'B' : 'A', 'lost') } else if (was) { say(S, was, 'lost'); }
		ev(S, 'ring', {held: rg.held, was}) }
	/* the cannon: a pulse every 20 s while held; it lands 5.5 s later on the enemy's carrier */
	if (rg.held && t - rg.heldAt > 1.8 && (!rg.lastShot || t - rg.lastShot >= PULSE || rg.lastSide != rg.held)) { rg.lastShot = t; rg.lastSide = rg.held; S.pulses.push({side: rg.held, t0: t}); S.shots[rg.held]++; ev(S, 'cannon', {side: rg.held}) }
	for (const q of S.pulses) if (!q.landed && t >= q.t0 + CLIMB) { q.landed = true; const foe = q.side == 'A' ? 'B' : 'A'; S.hull[foe] = Math.max(0, S.hull[foe] - HIT); ev(S, 'pulsehit', {side: q.side});
		const p = Math.round(S.hull[foe] * 100); say(S, q.side, 'hit', {p}); say(S, foe, 'struck', {p});
		for (const m of [75, 50, 25, 10]) if (p <= m && !S.said[foe + m]) { S.said[foe + m] = 1; say(S, q.side, 'theirs', {p: m}); say(S, foe, 'ours', {p: m}) }
		if (S.hull[foe] <= 1e-6) { S.hull[foe] = 0; S.over = t; S.winner = q.side; S.how = 'sunk'; say(S, q.side, 'sunk'); say(S, foe, 'gone'); ev(S, 'sunk', {side: foe}) } }
	S.pulses = S.pulses.filter(q => t - q.t0 < 30);
	if (t >= LIMIT && !S.over) { S.over = t; S.winner = S.hull.A >= S.hull.B ? 'A' : 'B'; S.how = 'time'; say(S, S.winner, 'time') }
	S.t += DT; trim(S);
}
function respawn(S, u) {
	const R = S.R, t = S.t, pick = u.bot ? (R() < 0.25 ? 'pod' : 'relay') : (u.spawnPick || 'relay');
	/* (0.3.0, Part 2c item 5) the stock runs out: the next clone wears the Standard gear */
	if (u.clones != null && u.suitStd && u.suit != u.suitStd && u.lost >= u.clones) { u.suit = u.suitStd; ev(S, 'stockout', {id: u.id}) }
	const su = u.suit; u.cloakE = su.cloak; u.cloaked = false;
	u.hp = su.hp; u.sh = su.sh; u.downs = 0; u.ammo = fullAmmo(su); u.nades = su.nades; u.inj = su.inj; u.reload = 0; u.born = t; u.aim = null; u.crouch = false; u.vx = u.vz = u.vy = 0; u.weapon = 'carbine';
	if (pick == 'pod') { const [x, z] = spawnPoint(S, u, BASE[u.side]); u.x = x; u.z = z; u.state = 'pod'; u.podT = su.pod; S.pods.push({id: u.id, x, z, t0: t}); if (S.pods.length > 40) S.pods.shift(); ev(S, 'pod', {id: u.id, x, z}) }
	else { const at = relayFor(S, u.side), [x, z] = spawnPoint(S, u, at); u.x = x; u.z = z; u.y = groundAt(x, z); u.state = 'alive'; u.phase = PHASE; u.onGround = true; ev(S, 'phasein', {id: u.id, x, z, relay: at == FWD ? 'F' : u.side}) }
	u.yaw = u.side == 'A' ? Math.PI : 0; u.pitch = 0;
}
function trim(S) { if (S.events.length > 600) S.events.splice(0, S.events.length - 400) }
/* ---------- the scores, and the pay slip (Part 2d) ---------- */
const score = u => u.pts.kills * 10 + u.pts.assists * 5 + u.pts.revives * 8 + Math.round(u.pts.obj / 60 * 20) + u.pts.caps * 25;
/* c: the contract {base (SU), rate (the currency's per SU), code}; diff: the mercenary's difficulty */
function paySlip(S, side, id, c, diff) {
	const u = byId(S, id), won = S.winner == side, k = {rookie: 0.75, pilot: 1, admiral: 1.25}[diff] || 1, pts = score(u);
	const mates = S.units.filter(v => v.side == side), tot = mates.reduce((a, v) => a + score(v), 0) || 1;
	const lines = [['base', c.base], ['result', won ? (S.how == 'time' ? c.base * 0.5 : c.base) : 0], ['perf', pts * 4], ['share', won && S.how == 'sunk' ? Math.round(3000 * pts / tot) : 0]];
	const sub = lines.reduce((a, l) => a + l[1], 0), sum = Math.round(sub * k);
	return {won, pts, lines, k, su: sum, paid: Math.round(sum * c.rate), code: c.code, rank: S.units.slice().sort((a, b) => score(b) - score(a)).indexOf(u) + 1, execs: u.pts.execs} }
const RiftFpBattle = {sees, sightOf, DT, LIMIT, PULSE, CLIMB, HIT, RESPAWN, DOWN, PHASE, REVIVE, FRAME, SUIT0, fullAmmo, WEAPONS, GRENADE, DIFF, NAMES, PLAYER, make, step, player, byId, score, paySlip, eyeH, chestH, bodyOf, rayHits, alive, live};
if (isNode) module.exports = RiftFpBattle; else root.RiftFpBattle = RiftFpBattle;
})(typeof window != 'undefined' ? window : globalThis);
