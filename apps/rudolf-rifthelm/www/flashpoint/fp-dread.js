/* ===== Rifthelm: Flashpoint: Dreadnought, the convoy (docs/plan-flashpoint.md Part 4d) =====
   A convoy mode after an older game's, its rules only (docs/plan-flashpoint.md Part 4d), called by fp-battle.js when a battle's
   mode is 'dread', on an fp-road.js field. One side attacks (S.dr.att: the convoy's), the other defends (S.dr.def).
   - The convoy (item 1): the attackers' Dreadnought, a siege crawler 34 m long and 15 m tall on six tracks, a siege gun along
     its spine, and two escort carriers of 10 m beside it, a little behind. It drives the road at 1.2 m/s and nothing stops it
     (items 1, 7): it is three solid boxes in the field (fp-road.js DYN) that block feet, sight and shots, and four turrets on
     its flanks fire at the defenders within 42 m of it.
   - The target (item 2): the defenders' particle cannon at the road's end. The Dreadnought stops 30 m short of it and fires its
     siege gun every 10 s; the third shot wrecks the cannon and the attackers win.
   - Three phases (item 3): the outskirts, the pass, the cannon's ground, by where the Dreadnought is. In each, two uplink
     beacons off the road, taken as the cannon's ring is (one alone: 10 s from neutral; more, sooner); a beacon the defenders
     hold charges the orbital strike (60 s alone, 30 with both), one the attackers hold is shut.
   - The strike and the window (item 4): the charge full, the defenders' ship fires; 6 s later it lands, the Dreadnought's
     shield falls for 25 s, and only then can its hull be hurt: by heavy weapons (the coil gun's slugs, the rocket tube's
     rockets and their blast; the gatling a little), and by charges planted against its hull (Use within 4 m: 3 s, then 650).
     Hull HULL: it takes about three good windows.
   - The attackers (item 5): unlimited; spawning at a carrier, or (both down) at the drop zone behind the convoy. A carrier is
     hurt any time (small arms a quarter as much) and comes back 60 s after it's destroyed.
   - The defenders (item 6): 150 respawns between them; spawning 80 m ahead of the convoy, but never past their phase's end. They win by
     destroying the Dreadnought, and lose when it wrecks the cannon or their respawns are spent with none of them standing.
   - Its end (item 8): destroyed, it stops, burns, and goes down in a cascade of blasts along its hull and a last one larger;
     its wreck stays on the road.
   - Bots: the defenders go for the phase's beacons and, in a window, for the hull (charges, the coil gun from range); the
     attackers split between shutting the beacons and escorting.
   Pure and deterministic for bots alone, as fp-battle.js is. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Ar = isNode ? require('./fp-arms.js') : root.RiftFpArms;
const Sr = () => isNode ? require('./fp-strike.js') : root.RiftFpStrike;   /* (0.25.0: what orbit does to the strike) */
const DT = 1 / 30, SPEED = 1.2, HULL = 10500, WINDOW = 30, LAND = 6, CHARGE = 140, BEACON_R = 8, REINF = 150, CARRIER = 1400, BACK = 60, SIEGE = 10, CHARGE_DMG = 650, FUSE = 3, TURRET = {reach: 42, every: 0.4, dmg: 7};
/* the convoy's shapes, in its own frame (x right, z ahead): the crawler's body and superstructure, a carrier */
const CRAWLER = [{x: 0, z: 0, hw: 6, hd: 17, y0: 0.4, y1: 9}, {x: 0, z: -2, hw: 3.6, hd: 10, y0: 9, y1: 15}], CARRIERS = [{dx: -11, ds: -16}, {dx: 11, ds: -16}], CARR = {hw: 2.6, hd: 5, y0: 0.3, y1: 5};
const TURRETS = [[-6.3, 7.5, 9], [6.3, 7.5, 9], [-6.3, 7.5, -9], [6.3, 7.5, -9]];
const heavy = w => { const W = w && Ar.ARMS[w]; return !!W && (W.fam == 'driver' || W.fam == 'missile' || W.fam == 'neutron') };   /* (0.30.0: and a neutron beam) */
/* opts: {attack (the player's side attacks)} */
function begin(S, opts) {
	const F = S.F, att = opts.attack ? 'A' : 'B', def = att == 'A' ? 'B' : 'A';
	S.dr = {att, def, s: F.ROAD.s0, hull: 1, hp: HULL, shield: true, window: 0, charge: 0, strike: null, phase: 0, reinf: REINF, siege: {shots: 0, next: 0}, said: {}, dead: null, cannon: 1, charges: [], booms: [],
		beacons: F.BEACONS.map(b => ({i: b.i, phase: b.phase, x: b.x, z: b.z, p: 0, held: null})), carriers: CARRIERS.map((c, i) => ({i, dx: c.dx, ds: c.ds, hp: CARRIER, down: 0, x: 0, z: 0, yaw: 0})), turrets: TURRETS.map(() => ({cd: 0, aim: null, yaw: 0})), windows: 0, planted: {}};
	S.time = 0; S.score = {A: 0, B: 0}; F.DYN.length = 0; place(S); base(S) }
/* where the convoy stands now: its boxes in the field */
function place(S) { const dr = S.dr, F = S.F, p = F.ROAD.at(dr.s), c = Math.cos(p.yaw), sn = Math.sin(p.yaw), g = F.height(p.x, p.z);
	dr.x = p.x; dr.z = p.z; dr.yaw = p.yaw; dr.y = g;
	const boxes = CRAWLER.map(b => { const [x, z] = F.world(p, b.x, b.z); return {x, z, hw: b.hw, hd: b.hd, y0: g + b.y0, y1: g + b.y1, yaw: p.yaw, crawler: true} });
	for (const cr of dr.carriers) { const q = F.ROAD.at(dr.s + cr.ds); [cr.x, cr.z] = F.world(q, cr.dx, 0); cr.yaw = q.yaw; cr.y = F.height(cr.x, cr.z) }
	const cb = dr.carriers.map(cr => ({x: cr.x, z: cr.z, hw: CARR.hw, hd: CARR.hd, y0: cr.y + CARR.y0, y1: cr.y + CARR.y1, yaw: cr.yaw, carrier: cr.i, off: cr.down > 0}));
	F.DYN.length = 0; F.DYN.push(...boxes, ...cb) }
/* the sides' spawns: the attackers at the drop zone behind the convoy (fp-battle.js's BASE; the carriers in spawnAt), the
   defenders ahead of it, at their phase's ground
   (0.20.1, the owner, 2026-12-19: the defenders' ground at the back of their phase, behind its uplinks, and on both sides of
   the road, not in the middle of it) */
function base(S) { const dr = S.dr, F = S.F, back = F.ROAD.at(dr.s - 55), last = dr.phase == F.PHASES.length - 1, z = last ? F.CANNON.z + 18 : F.PHASES[dr.phase].z1 - 15, x = F.ROAD.x(z), off = Math.max(11, Math.min(24, F.halfW(z) - 6));
	F.BASE[dr.att] = {x: back.x, z: back.z}; F.BASE[dr.def] = {x, z, sides: [{x: x - off, z}, {x: x + off, z}]} }
/* a defender's spot: their ground's side by their number, spread a little */
function defAt(S, u) { const b = S.F.BASE[S.dr.def], c = b.sides[u.i % 2], R = S.R; return {x: c.x + (R() - 0.5) * 8, z: c.z + (R() - 0.5) * 10} }
/* where one comes back (fp-battle.js respawn): an attacker at a carrier standing (else behind the convoy); a defender at their
   ground, if any respawns are left (false: none) */
function spawnAt(S, u) { const dr = S.dr, R = S.R;
	if (u.side == dr.def) { if (dr.reinf <= 0) return false; dr.reinf--; return defAt(S, u) }
	const up = dr.carriers.filter(c => c.down <= 0 && !dr.dead); if (up.length) { const c = up[Math.floor(R() * up.length)], side = c.dx < 0 ? -1 : 1, [x, z] = S.F.world(c, side * (CARR.hw + 1.5), (R() - 0.5) * 6); return {x, z, carrier: c.i} }
	const b = S.F.BASE[dr.att]; return {x: b.x + (R() - 0.5) * 16, z: b.z + (R() - 0.5) * 8} }
/* ---------- each step ---------- */
function tick(S, api) {
	const dr = S.dr, F = S.F, t = S.t; if (S.over) { wreck(S, api); return }
	/* driving, until 30 m from the cannon; then the siege gun */
	if (!dr.dead) { if (dr.s < F.ROAD.stop) { dr.s = Math.min(F.ROAD.stop, dr.s + SPEED * DT); if (dr.s >= F.ROAD.stop) { dr.siege.next = t + 4; api.say(S, dr.att, 'arrived'); api.say(S, dr.def, 'atcannon') } }
		else if (t >= dr.siege.next) { dr.siege.next = t + SIEGE; dr.siege.shots++; api.ev(S, 'siege', {shots: dr.siege.shots, x: F.CANNON.x, z: F.CANNON.z}); dr.cannon = 1 - dr.siege.shots / 3;
			if (dr.siege.shots >= 3) { dr.cannon = 0; end(S, dr.att, 'cannon', api); return } api.say(S, dr.def, 'siege', {n: 3 - dr.siege.shots}) } }
	place(S);
	const ph = Math.max(0, F.phaseAt(dr.z)); if (ph > dr.phase) { dr.phase = ph; api.say(S, dr.att, 'phase', {n: ph + 1}); api.say(S, dr.def, 'fallback', {n: ph + 1}); api.ev(S, 'phase', {ph}); for (const b of dr.beacons) if (b.phase < ph) { b.held = null; b.p = 0 } }
	base(S); beacons(S, api); strike(S, api); turrets(S, api); carriers(S, api); charges(S, api); pushOut(S);
	/* the defenders out of respawns and none standing */
	if (dr.reinf <= 0 && !S.units.some(u => u.side == dr.def && (u.state == 'alive' || u.state == 'downed' || u.state == 'pod'))) end(S, dr.att, 'spent', api) }
/* nobody inside the convoy: whoever it drives into is put out at its nearest side */
function pushOut(S) { const F = S.F; for (const u of S.units) { if (u.state == 'dead' || u.state == 'pod') continue; for (const b of F.DYN) { if (b.off || u.y > b.y1 - 0.5 || u.y < b.y0 - 2) continue; const [lx, lz] = F.local(b, u.x, u.z), pw = b.hw + 0.45, pd = b.hd + 0.45; if (Math.abs(lx) >= pw || Math.abs(lz) >= pd) continue;
	let nx = lx, nz = lz; if (pw - Math.abs(lx) < pd - Math.abs(lz)) nx = Math.sign(lx || 1) * (pw + 0.01); else nz = Math.sign(lz || 1) * (pd + 0.01); [u.x, u.z] = F.world(b, nx, nz); u.y = Math.max(u.y, F.groundAt(u.x, u.z)) } } }
/* the phase's beacons, taken as the ring is: the side alone within 8 m moves it its way */
function beacons(S, api) { const dr = S.dr, t = S.t;
	for (const b of dr.beacons) { if (b.phase != dr.phase) continue; const near = s => S.units.filter(u => u.side == s && u.state == 'alive' && u.phase <= 0 && Math.hypot(u.x - b.x, u.z - b.z) < BEACON_R);
		const D = near(dr.def), A = near(dr.att), rate = n => 0.1 + 0.04 * (n - 1), was = b.held; for (const u of D.concat(A)) u.pts.obj += DT;
		if (D.length && !A.length) b.p = Math.min(1, b.p + DT * rate(D.length)); else if (A.length && !D.length) b.p = Math.max(-1, b.p - DT * rate(A.length)); b.contested = D.length > 0 && A.length > 0;
		if (b.p >= 1) b.held = 'def'; else if (b.p <= -1) b.held = 'att'; else if ((b.held == 'def' && b.p <= 0) || (b.held == 'att' && b.p >= 0)) b.held = null;
		if (b.held != was) { const name = 'ABCDEF'[b.i]; if (b.held) for (const u of b.held == 'def' ? D : A) u.pts.caps++;
			if (b.held == 'def') { api.say(S, dr.def, 'uplink', {b: name}); api.say(S, dr.att, 'uplinklost', {b: name}) } else if (b.held == 'att') { api.say(S, dr.att, 'shut', {b: name}); api.say(S, dr.def, 'uplinkshut', {b: name}) }
			api.ev(S, 'beacon', {i: b.i, held: b.held, was}) } } }
/* the charge, the strike, the window */
function strike(S, api) { const dr = S.dr, t = S.t;
	if (dr.window > t) return; if (dr.window && !dr.shield) { dr.shield = true; api.say(S, dr.def, 'shieldup'); api.say(S, dr.att, 'shieldback'); api.ev(S, 'shield', {up: true}) }
	if (dr.strike) { if (t >= dr.strike.land) { dr.strike = null; dr.shield = false; dr.window = t + WINDOW; dr.windows++; dr.planted = {}; api.say(S, dr.def, 'window'); api.say(S, dr.att, 'shielddown'); api.ev(S, 'strike', {x: dr.x, z: dr.z}) } return }
	/* (0.25.0, "The next items" entry 3) in an assault, the charge runs faster with the orbit held, slower with it lost; the
	   attackers holding it delay the strike's landing up to 10 s (fp-strike.js dread) */
	const ok = S.orbit && Sr() ? Sr().dread(S) : {rate: 1, delay: 0};
	const held = dr.beacons.filter(b => b.phase == dr.phase && b.held == 'def').length; if (!held || dr.dead) return; dr.charge = Math.min(1, dr.charge + DT * held / CHARGE * ok.rate);
	for (const m of [0.5]) if (dr.charge >= m && !dr.said['c' + dr.windows + m]) { dr.said['c' + dr.windows + m] = 1; api.say(S, dr.def, 'charging', {p: Math.round(m * 100)}) }
	if (dr.charge >= 1) { api.say(S, dr.def, 'strike'); fire(S, ok.delay, api) } }
/* it is fired: by itself once charged, or (Stage D, Part D8) sooner, and with no delay, by a pilot in the orbit (fp-strike.js runs) */
function fire(S, delay, api) { const dr = S.dr, t = S.t; dr.charge = 0; dr.strike = {t0: t, land: t + LAND + delay, delay}; api.say(S, dr.att, 'strikecoming'); api.ev(S, 'strikecall', {}) }
/* the hull hurt (only in a window): dmg as dealt, what: 'heavy' (coil, rocket), 'gatling', 'charge', 'blast' */
function hurtHull(S, dmg, by, what, api) { const dr = S.dr; if (dr.dead || dr.shield) return 0; const k = what == 'gatling' ? 0.15 : what == 'blast' ? 0.5 : what == 'heavy' || what == 'charge' ? 1 : 0, d = dmg * k; if (d <= 0) return 0;
	dr.hp = Math.max(0, dr.hp - d); dr.hull = dr.hp / HULL; const u = by && api.byId(S, by); if (u) u.pts.obj += d / 40;
	const p = Math.round(dr.hull * 100); for (const m of [75, 50, 25]) if (p <= m && !dr.said['h' + m]) { dr.said['h' + m] = 1; api.say(S, dr.def, 'hull', {p: m}); api.say(S, dr.att, 'hullours', {p: m}) }
	if (dr.hp <= 0) { dr.dead = {t: S.t}; dr.booms = [0.4, 1.1, 1.7, 2.6, 3.2, 4.1, 4.9].map((k2, i) => ({t: S.t + k2, z: -15 + i * 5, done: false})).concat([{t: S.t + 6, z: 0, big: true, done: false}]);
		for (const c of dr.carriers) c.down = 1e9; end(S, dr.def, 'destroyed', api) } return d }
/* a hit on one of the convoy's boxes (fp-battle.js: a shot or slug that met it first): b the box, w the weapon */
function struck(S, b, w, dmg, by, api) { const dr = S.dr, W = w && Ar.ARMS[w];
	if (b.crawler) { if (dr.shield) { if (S.R() < 0.25) api.ev(S, 'shieldhit', {x: b.x, z: b.z}); return 0 } return hurtHull(S, dmg, by, heavy(w) ? 'heavy' : W && W.fam == 'gatling' ? 'gatling' : 'none', api) }
	if (b.carrier != null) { const c = dr.carriers[b.carrier]; if (c.down > 0) return 0; const d = dmg * (heavy(w) ? 1 : 0.25); c.hp -= d; if (c.hp <= 0) { c.hp = 0; c.down = BACK; api.ev(S, 'carrierdown', {i: c.i, x: c.x, z: c.z}); api.say(S, dr.def, 'carrierkill'); api.say(S, dr.att, 'carrierlost') } return d } return 0 }
/* a blast (fp-battle.js blast): the convoy within its reach. what: 'rocket' or 'grenade' */
function blast(S, x, y, z, r, dmg, by, side, what, api) { const dr = S.dr; if (side == dr.att) return;
	for (const b of S.F.DYN) { if (b.off) continue; const [qx, qz] = S.F.local(b, x, z), lx = Math.max(0, Math.abs(qx) - b.hw), lz = Math.max(0, Math.abs(qz) - b.hd), ly = Math.max(0, b.y0 - y, y - b.y1), d = Math.hypot(lx, lz, ly);
		if (d > r) continue; const k = 1 - d / r * 0.6; if (b.crawler) { if (what == 'rocket') hurtHull(S, dmg * k, by, 'blast', api); break } else if (b.carrier != null) struck(S, b, what == 'rocket' ? 'rockets' : null, dmg * k, by, api) } }
/* a charge planted against the hull (Use within 4 m of it, in a window, one each a window): 3 s, then 650 */
function plant(S, u, api) { const dr = S.dr; if (dr.shield || dr.dead || dr.planted[u.id] || u.side != dr.def) return false; const b = S.F.DYN.find(x => x.crawler); if (!b) return false;
	const [lx, lz] = S.F.local(b, u.x, u.z), ox = Math.max(0, Math.abs(lx) - b.hw), oz = Math.max(0, Math.abs(lz) - b.hd); if (Math.hypot(ox, oz) > 4) return false;
	/* stuck to the hull where it's nearest, and carried along with it */
	const dl = [Math.max(-b.hw - 0.15, Math.min(b.hw + 0.15, lx)), Math.max(-b.hd - 0.15, Math.min(b.hd + 0.15, lz))], [x, z] = S.F.world(b, dl[0], dl[1]);
	dr.planted[u.id] = true; dr.charges.push({x, y: u.y + 1, z, dl, t0: S.t, by: u.id}); api.ev(S, 'plant', {id: u.id, x, z}); return true }
function charges(S, api) { const dr = S.dr, b = S.F.DYN.find(x => x.crawler); dr.charges = dr.charges.filter(q => { if (b) [q.x, q.z] = S.F.world(b, q.dl[0], q.dl[1]);
	if (S.t - q.t0 < FUSE) return true; S.hits.push({x: q.x, y: q.y, z: q.z, t0: S.t, big: true}); api.ev(S, 'boom', {x: q.x, y: q.y, z: q.z, what: 'charge'}); hurtHull(S, CHARGE_DMG, q.by, 'charge', api); return false }) }
/* the carriers: back 60 s after they fall */
function carriers(S, api) { const dr = S.dr; for (const c of dr.carriers) if (c.down > 0 && c.down < 1e8) { c.down -= DT; if (c.down <= 0) { c.down = 0; c.hp = CARRIER; api.ev(S, 'carrierback', {i: c.i}); api.say(S, dr.att, 'carrierback') } } }
/* the flank turrets: each the nearest defender on its flank within 42 m and in its sight, a shot every 0.4 s */
function turrets(S, api) { const dr = S.dr, t = S.t, R = S.R; if (dr.dead) return;
	const me = {x: dr.x, z: dr.z, yaw: dr.yaw};
	dr.turrets.forEach((tu, i) => { const [lx, ly, lz] = TURRETS[i], [x, z] = S.F.world(me, lx, lz), y = dr.y + ly, [ox, oz] = S.F.world(me, lx + Math.sign(lx) * 0.8, lz); tu.x = x; tu.y = y; tu.z = z;
		if ((tu.cd -= DT) > 0) return; tu.cd = TURRET.every; let best = null, bd = TURRET.reach; for (const e of S.units) if (e.side == dr.def && e.state == 'alive' && e.phase <= 0) { const d = Math.hypot(e.x - x, e.z - z); if (d < bd && Math.sign(S.F.local(me, e.x, e.z)[0]) == Math.sign(lx) && !S.F.blocked(ox, y, oz, e.x, e.y + 1.2, e.z)) { bd = d; best = e } }
		tu.aim = best; if (!best) return; tu.yaw = Math.atan2(best.x - x, best.z - z); const hit = R() < Math.max(0.12, 0.42 - bd / TURRET.reach * 0.3) * (best.crouch ? 0.7 : 1) * (Math.hypot(best.vx, best.vz) > 2 ? 0.7 : 1);
		const tx = best.x + (hit ? 0 : (R() - 0.5) * 3), ty = best.y + (hit ? 1.2 : 0.2 + R() * 2), tz = best.z + (hit ? 0 : (R() - 0.5) * 3);
		S.bolts.push({side: dr.att, x0: x, y0: y, z0: z, x1: tx, y1: ty, z1: tz, t0: t, dur: Math.hypot(tx - x, tz - z) / 260, target: hit ? best.id : null, head: false, from: null, dmg: TURRET.dmg, w: null, k: 1, turret: true});
		if (Math.floor(t * 3) != Math.floor((t - DT) * 3)) api.ev(S, 'turret', {x, z}) }) }
/* its end: the cascade along its hull, then the last and larger one; the siege gun's shots at the cannon (the view) */
function wreck(S, api) { const dr = S.dr; if (!dr.dead) return;
	for (const b of dr.booms) if (!b.done && S.t >= b.t) { b.done = true; const [x, z] = S.F.world(dr, 0, b.z), y = dr.y + (b.big ? 9 : 5 + S.R() * 6); S.hits.push({x, y, z, t0: S.t, big: true}); api.ev(S, 'boom', {x, y, z, what: b.big ? 'dreadnought' : 'cascade', big: !!b.big}) } }
function end(S, who, how, api) { const dr = S.dr; if (S.over) return; S.over = S.t; S.winner = who; S.how = how;
	if (how == 'destroyed') { api.say(S, dr.def, 'destroyed'); api.say(S, dr.att, 'dreadlost') } else if (how == 'cannon') { api.say(S, dr.att, 'cannonwrecked'); api.say(S, dr.def, 'cannonlost') } else { api.say(S, dr.att, 'spentwon'); api.say(S, dr.def, 'spent') }
	api.ev(S, 'ended', {winner: who, how}) }
/* ---------- the bots ---------- */
/* every half second: a medic to a downed friend; in a window, a defender at the hull (a charge, or the coil gun from 25 to 45 m);
   else to a beacon of the phase (defenders to take and hold them; attackers to shut them, or with the convoy) */
function think(S, u, api) { const dr = S.dr, F = S.F, t = S.t, R = S.R; u.reviving = null;
	if (u.medic && u.inj > 0 && api.works(u, 'injector')) { let best = null, bd = 36; for (const f of S.units) if (f.side == u.side && f.state == 'downed' && f.downT > 3) { const d = Math.hypot(f.x - u.x, f.z - u.z); if (d < bd && !S.units.some(m => m != u && m.reviving == f.id)) { bd = d; best = f } } if (best) { u.reviving = best.id; u.goal = [best.x, best.z]; return } }
	const bs = dr.beacons.filter(b => b.phase == dr.phase), W2 = (lx, lz) => S.F.world(dr, lx, lz); u.rush = false;
	if (u.side == dr.def) {
		/* (a window, or a strike on its way: to the hull) */
		if ((!dr.shield || dr.strike) && !dr.dead) { const side = u.i % 2 ? 1 : -1; u.rush = true; if (u.weapon == 'coil') { u.goal = W2(side * 32, 10); u.hullAim = true; return }
			if (!dr.planted[u.id]) { u.goal = W2(side * 7.5, ((u.i * 7) % 5 - 2) * 5); if (!dr.shield && plant(S, u, api)) u.goal = W2(side * 22, 0); return } }
		u.hullAim = false; const b = bs[u.i % 2] || bs[0]; if (!b) return;
		/* round the beacon, at cover near it if there is any */
		const a = u.i * 1.3 + t * 0.01, r = b.held == 'def' && !b.contested ? 6 + (u.i % 3) * 3 : 3; let gx = b.x + Math.cos(a) * r, gz = b.z + Math.sin(a) * r; if (r > 5) { let bc = null, bd = 6; for (const cv of F.COVER) { const d = Math.hypot(cv.x - gx, cv.z - gz); if (d < bd) { bd = d; bc = cv } } if (bc) { gx = bc.x; gz = bc.z } }
		u.goal = [gx, gz]; return }
	/* attackers: five of eight to the beacons the defenders hold or are taking, the rest walking with the convoy, ahead of it */
	const want = bs.filter(b => b.held != 'att' || b.contested); if (u.i % 8 < 5 && want.length) { const b = want[u.i % want.length], a = u.i * 1.7; u.goal = [b.x + Math.cos(a) * 3, b.z + Math.sin(a) * 3]; return }
	u.goal = W2((u.i % 2 ? 1 : -1) * 12, 20 + (u.i % 3) * 8) }
/* a defender bot with the coil gun, in a window, fires at the hull when it can see it (every shot it would take; heavy) */
function botHull(S, u, api) { const dr = S.dr; if (dr.shield || dr.dead || u.side != dr.def || !u.hullAim || u.state != 'alive' || u.reload > 0) return false;
	const d = Math.hypot(dr.x - u.x, dr.z - u.z); if (d > 70 || (u.hullCd = (u.hullCd || 0) - DT) > 0) return false; const W = Ar.ARMS[u.weapon], am = u.ammo[u.weapon], Ws = u.suit.w[u.weapon]; if (!am || am.mag <= 0) return false;
	const tx = dr.x, ty = dr.y + 6, tz = dr.z, bk = S.F.blocked(u.x, u.y + 1.5, u.z, tx, ty, tz); if (!bk || !bk.dyn || !bk.dyn.crawler) return false;
	u.hullCd = W.rate + 0.9 + S.R() * 0.8; am.mag--; if (am.mag <= 0) { u.reload = W.reload } u.yaw = Math.atan2(tx - u.x, tz - u.z); u.firedAt = S.t;
	S.slugs.push({mz: [u.x, u.y + 1.4, u.z], w: u.weapon, side: u.side, from: u.id, x: u.x, y: u.y + 1.5, z: u.z, vx: (bk.x - u.x) / Math.hypot(bk.x - u.x, bk.y - u.y - 1.5, bk.z - u.z) * W.speed, vy: (bk.y - u.y - 1.5) / Math.hypot(bk.x - u.x, bk.y - u.y - 1.5, bk.z - u.z) * W.speed, vz: (bk.z - u.z) / Math.hypot(bk.x - u.x, bk.y - u.y - 1.5, bk.z - u.z) * W.speed, off: [0, 0, 0], d: 0, t0: S.t, dmg: Ws.dmg, k: 1});
	api.ev(S, 'shot', {id: u.id, w: u.weapon, x: u.x, z: u.z, k: 1}); return true }
/* the pay slip's lines: as a battle's (base, the result, the points) */
const RiftFpDread = {defAt, SPEED, HULL, WINDOW, LAND, CHARGE, BEACON_R, REINF, CARRIER, BACK, SIEGE, CHARGE_DMG, FUSE, TURRET, CRAWLER, CARRIERS, CARR, TURRETS, heavy, begin, fire, place, spawnAt, tick, hurtHull, struck, blast, plant, think, botHull, end};
if (isNode) module.exports = RiftFpDread; else root.RiftFpDread = RiftFpDread;
})(typeof window != 'undefined' ? window : globalThis);
