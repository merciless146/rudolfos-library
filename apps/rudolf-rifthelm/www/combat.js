/* ===== Rifthelm: combat (docs/plan-rifthelm.md, "Combat", M4).
   Ships fight with what their hardpoints carry (the weapons rework, 0.3.1):
   - lasers (pulse, heavy, Precursor needle and lance, mining) are hitscan: a beam that lands the instant it fires,
     out to its range, on the first thing in its way. Better against shields, and they make heat;
   - gatlings (small, medium, large): a stream of rounds, better against hulls, on ammunition;
   - the mass driver (medium): equal against shields and hulls. Holding the trigger charges it,
     letting go fires; a shot let go early is weaker, and one held past full charge heats the ship;
   - missile racks (medium) and torpedo racks (huge): homing, on a lock.
   Mounts: lasers, gatlings and needles come fixed or gimballed. Fixed guns fire along the nose: the HUD shows the
   point to aim at. Gimballed guns track a target by themselves within a circle about 40% of the screen across
   (an angle from the field of view), for 15% less damage and half again the price. Projectile guns aim where the
   target will be: its course, speed and turn (its acceleration) against the shot's flight time; lasers just aim at
   it. The mass driver, lance, missiles and torpedoes have one mount. Flagships' guns are turrets.
   Heat: a hot ship is easier to lock: missile and torpedo locks reach further and come sooner the hotter it runs.
   Damage meets the shields first; what gets through hits the hull, and the hull's damage lands on the modules
   (modules.js), so a hit can take out the engines, the canopy or the power plant. Shields come back a few seconds
   after the last hit, if the shield generator and the power plant work. Lasers make heat: past full, the guns lock
   until it falls, and staying hot cooks the modules. Missiles lock on (2 s in a 15° cone) and home; a flare
   decoys each missile chasing you with a 70% chance.
   AI pilots fly the same flight model with flight assist, through the same controls: attack (lead the target, hold
   the range, fire when the nose is on), jink when hit, flee when badly hurt, patrol, trade, or hold station.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const HS = typeof module != 'undefined' && module.exports && typeof window == 'undefined' ? require('./hullshape.js') : root.RiftHullShape;   /* (0.9.55) hull outlines */
const isNode = typeof module != 'undefined';
const Fl = isNode ? require('./flight.js') : root.RiftFlight, M = isNode ? require('./modules.js') : root.RiftModules;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.sqrt(dot(a, a)), norm = a => mul(a, 1 / (len(a) || 1));
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

/* the weapons, by hardpoint size. dmg per hit; rate per second; speed m/s; range m; heat per shot (of the ship's
   capacity); vs shields and hull multipliers; ammo (null: lasers need none). (0.5.4) type: energy (lasers: they heat
   the ship), ballistic (gatlings, torpedoes, missiles: no heat at all) or hybrid (the mass driver, the disruptor:
   energy-driven rounds, which still heat the ship) */
/* tuned so a fighter duel lasts about a minute: a Thylacine's two lasers strip a Thylacine's shields in ~6 s of hits and
   its hull in ~12 s more; a missile takes a third of a fighter's hull */
const WEAPONS = {
	pulse: {name: 'Pulse laser', type: 'energy', size: 0, dmg: 1.2, rate: 6, hitscan: true, range: 2500, heat: 0.022, vsShield: 1.2, vsHull: 0.7, ammo: null, col: [1, 0.45, 0.25], beam: 0.07},
	/* the mass driver: dmg at full charge (charge s); a shot let go
	   early hits for its share of the charge (at least minCharge); held past full, holdHeat a second; recover s between */
	driver: {name: 'Mass driver', type: 'hybrid', size: 1, dmg: 9, rate: 4, charge: 0.6, minCharge: 0.15, holdHeat: 0.3, speed: 6000, range: 4000, heat: 0.02, vsShield: 1, vsHull: 1, ammo: 150, perTon: 150, col: [0.55, 0.85, 1]},
	/* (0.7.9) the burst laser: a medium hardpoint's laser, between the pulse and the heavy */
	burst: {name: 'Burst laser', type: 'energy', size: 1, dmg: 2.2, rate: 5, hitscan: true, range: 2800, heat: 0.028, vsShield: 1.2, vsHull: 0.7, ammo: null, col: [1, 0.55, 0.3], beam: 0.09},
	heavy: {name: 'Heavy laser', type: 'energy', size: 2, dmg: 9, rate: 1.5, hitscan: true, range: 4000, heat: 0.08, vsShield: 1.2, vsHull: 0.8, ammo: null, col: [0.5, 0.8, 1], beam: 0.12},
	/* gatlings: a stream of rounds, better against hulls */
	gatling: {name: 'Light gatling', type: 'ballistic', size: 0, dmg: 0.5, rate: 14, speed: 2200, range: 2200, heat: 0, vsShield: 0.6, vsHull: 1.4, ammo: 1500, perTon: 1500, col: [1, 0.8, 0.45]},
	gatlingM: {name: 'Gatling', type: 'ballistic', size: 1, dmg: 0.9, rate: 12, speed: 2200, range: 2600, heat: 0, vsShield: 0.6, vsHull: 1.4, ammo: 2000, perTon: 1000, col: [1, 0.8, 0.45]},
	gatlingL: {name: 'Heavy gatling', type: 'ballistic', size: 2, dmg: 1.6, rate: 10, speed: 2400, range: 3000, heat: 0, vsShield: 0.6, vsHull: 1.4, ammo: 2500, perTon: 800, col: [1, 0.8, 0.45]},
	torpedo: {name: 'Torpedo rack', type: 'ballistic', size: 3, dmg: 150, rate: 0.2, speed: 400, range: 9000, heat: 0, vsShield: 0.8, vsHull: 1.6, ammo: 8, perTon: 1, homing: 1.2, col: [1, 1, 0.9]},
	mining: {name: 'Mining laser', type: 'energy', size: 0, dmg: 0.4, rate: 4, hitscan: true, beam: 0.05, range: 600, heat: 0.008, vsShield: 0.5, vsHull: 0.5, ammo: null, col: [0.45, 1, 0.55]},
	/* Precursor work (outfit.js): hits like the next size up, and runs cool */
	needle: {name: 'Precursor needle', type: 'energy', size: 0, dmg: 3, rate: 6, hitscan: true, beam: 0.05, range: 3000, heat: 0.012, vsShield: 1.2, vsHull: 1.1, ammo: null, col: [0.75, 0.55, 1]},
	lance: {name: 'Precursor lance', type: 'energy', size: 2, dmg: 26, rate: 1.5, hitscan: true, beam: 0.12, range: 5000, heat: 0.05, vsShield: 1.2, vsHull: 1.2, ammo: null, col: [0.85, 0.6, 1]},
	/* the Interstellar Marshals' (encounters.js): each hit also cuts into the shield generator itself, shields up or
	   not, a twenty-fifth of it, so a wing's disruptors put shields out in seconds */
	disruptor: {name: 'Marshal disruptor', type: 'hybrid', size: 1, dmg: 5, rate: 2, speed: 3500, range: 3500, heat: 0.01, vsShield: 1, vsHull: 1, ammo: null, col: [0.4, 0.9, 1], module: 'shields', moduleShare: 0.04},
	/* (0.5.0) not a weapon: a collision's damage (duel.js bump), even against shields and hulls */
	ram: {name: 'Collision', type: 'ballistic', size: -9, dmg: 0, rate: 0, speed: 0, range: 0, heat: 0, vsShield: 1, vsHull: 1, ammo: null, col: [1, 0.8, 0.6]},
	missile: {name: 'Missile', type: 'ballistic', size: -1, dmg: 30, rate: 1, speed: 600, range: 7000, heat: 0, vsShield: 1, vsHull: 1.5, ammo: 4, homing: 2.2, col: [1, 1, 1]}};
/* (0.5.4) a shot's heat: none from a ballistic weapon, whatever a variant (or an old save's numbers) say */
const shotHeat = W => W.type == 'ballistic' ? 0 : W.heat;
const BY_SIZE = ['pulse', 'driver', 'heavy', 'torpedo'];
/* gimballed mounts: their module ids (outfit.js), the gun each carries */
const GIMBALLED = {pulseG: 'pulse', heavyG: 'heavy', needleG: 'needle', gatlingG: 'gatling', gatlingMG: 'gatlingM', gatlingLG: 'gatlingL', burstG: 'burst'};
/* (0.7.9) turreted mounts: small and medium lasers and gatlings, and the mining laser, on a turret that turns to aim
   anywhere in its arc (a hemisphere and a little more round the way its hardpoint faces) */
const TURRETED = {pulseT: 'pulse', gatlingT: 'gatling', gatlingMT: 'gatlingM', burstT: 'burst', miningT: 'mining'};
const gunOf = id => GIMBALLED[id] ? {kind: GIMBALLED[id], mount: 'gimbal'} : TURRETED[id] ? {kind: TURRETED[id], mount: 'turret'} : {kind: id, mount: 'fixed'};
/* where a hardpoint faces (outfit.js layout's faces), in the ship's own axes: +z the nose, +x right, +y up */
const FACE = {fwd: [0, 0, 1], aft: [0, 0, -1], port: [-1, 0, 0], stbd: [1, 0, 0], dorsal: [0, 1, 0], ventral: [0, -1, 0]};
/* turretDmg: a turret's damage (it trades some for its reach); turretArc: how far from its face it turns (degrees) */
const TURRET = {dmg: 0.7, arc: 100, modes: ['manual', 'auto', 'forward']};
/* the gimbal's reach: a circle 40% of the screen's height across, as an angle (degrees) at a field of view */
const gimbalFor = fov => Math.atan(0.4 * Math.tan((fov || 70) / 2 * Math.PI / 180)) * 180 / Math.PI;
/* gimbalDmg: a gimballed gun's damage; heatLock: how much further and sooner a hot target is locked (at full heat:
   twice as far, in half the time) */
const COMBAT = {gimbalDmg: 0.85, gimbalDeg: gimbalFor(70), heatLock: 1, lockCone: 15, lockTime: 2, flares: 6, flareChance: 0.7, regenDelay: 2.5, regenTime: 15, coolRate: 0.12, overheat: 1, cooled: 0.6, cookRate: 4, moduleShare: 0.6};

/* a ship's guns from its hardpoints [S, M, L, H]; each medium mount also carries a missile pylon */
function loadout(ship) {
	/* a fitted ship (outfit.js) carries what its external modules are; missile racks hold four missiles each */
	if (ship.guns) {
		const guns = ship.guns.map((k, i) => [k, i]).filter(([k]) => k != 'missile').map(([k, i]) => { const g = gunOf(k), o = {kind: g.kind, mount: g.mount, cool: 0, ammo: WEAPONS[g.kind].ammo}; if (ship.gunK && ship.gunK[i] > 1) o.k = ship.gunK[i]; if (ship.gunFaces && ship.gunFaces[i]) o.face = ship.gunFaces[i]; return o });   /* (o.k: a contraband or upgraded gun's damage, 0.5.7; o.face: its hardpoint's way, 0.7.9) */
		return {guns, missiles: ship.guns.filter(k => k == 'missile').length * WEAPONS.missile.ammo, flares: COMBAT.flares, turrets: ship.size == 'Capital'};
	}
	const guns = [], h = ship.hard || [0, 0, 0, 0];
	/* (unfitted AI ships: by hardpoint size, every other small and large one a gatling; their guns gimballed) */
	h.forEach((n, size) => { for (let k = 0; k < n; k++) { const kind = k % 2 && size == 0 ? 'gatling' : k % 2 && size == 2 ? 'gatlingL' : BY_SIZE[size]; guns.push({kind, mount: WEAPONS[kind].charge || kind == 'torpedo' ? 'fixed' : 'gimbal', cool: 0, ammo: WEAPONS[kind].ammo}) } });
	return {guns, missiles: h[1] * WEAPONS.missile.ammo, flares: COMBAT.flares, turrets: ship.size == 'Capital'};
}
/* (0.4.3) where each gun is mounted on the ship (body axes, m: +x right, +y up, +z the nose), on the hull's own
   shape (meshes.js ship): one gun under the nose; more in pairs under the wings, left then right, each pair further
   out and further back. Shots leave from there, not from the cockpit */
/* (0.9.57) a hull of its own shape (meshes.js hullMesh) has its mounts brought to rest on it: each where the old
   wedge's rule puts it, then moved to the nearest point of the hull's own surface (meshes.js onHull), so its guns are
   drawn on it and fire from it (they had hung in the air beside a narrow nose or a wing, up to 6% of its length off) */
const Me = () => typeof window != 'undefined' ? root.RiftMeshes : (() => { try { return require('./meshes.js') } catch (e) { return null } })();
const MOUNTS = new Map();
function mounts(ship, n, faces) {
	const at = wedgeMounts(ship, n, faces), M = ship && ship.role && Me();
	if (!M || !M.onHull) return at;
	const k = (ship.id || ship.name) + ':' + ship.length + ':' + n + ':' + (faces || []).join(','); let v = MOUNTS.get(k);
	if (!v) { v = M.onHull(ship, ship.length || 20, at); if (MOUNTS.size > 500) MOUNTS.clear(); MOUNTS.set(k, v) }
	return v.map(p => p && p.slice());
}
function wedgeMounts(ship, n, faces) {
	const len = ship.length || 20, D = HS && ship.role ? HS.dims(ship) : [0.36, 0.14], W = len * D[0], H = len * D[1], L = len / 2;   /* (0.9.55: its family's width and height) */
	/* (0.7.9) hardpoints facing elsewhere than ahead: on that side of the hull, spread along it */
	if (faces && faces.some(f => f && f != 'fwd')) {
		const fwd = faces.map((f, i) => (!f || f == 'fwd') ? i : -1).filter(i => i >= 0), at = wedgeMounts(ship, fwd.length), out = [], seen = {};
		fwd.forEach((i, k) => { out[i] = at[k] });
		const count = {}; faces.forEach(f => { if (f && f != 'fwd') count[f] = (count[f] || 0) + 1 });
		faces.forEach((f, i) => {
			if (!f || f == 'fwd') return;
			const k = seen[f] = (seen[f] || 0) + 1, z = count[f] > 1 ? 0.3 - 0.9 * (k - 1) / (count[f] - 1) : -0.3, w = W * (1 - z) / 2;   /* (the wedge's half-width at z, as a share of L) */
			out[i] = f == 'port' ? [-w * 0.95, 0, L * z] : f == 'stbd' ? [w * 0.95, 0, L * z] : f == 'dorsal' ? [0, H * Math.min(1, (1 - z) / 1.55) * 0.95, L * z] : f == 'ventral' ? [0, -H * (1 - z) / 2 * 0.95, L * z] : [(k % 2 ? -1 : 1) * W * 0.3 * Math.ceil(k / 2), 0, -L * 0.98];
		});
		return out;
	}
	if (n <= 1) return [[0, -H * 0.6, L * 0.35]];
	const out = [];
	/* (0.4.5: each pair a third of the half-length further back, three quarters of the way out to the wing's edge
	   there, so every mount is under the wing) */
	for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), z = Math.max(-0.9, 0.1 - 0.3 * row); out.push([side * W * 0.75 * (1 - z) / 2, -H * 0.55, L * z]) }
	return out;
}
/* a ship's fighting state: shields, hull, heat, guns, modules */
function state(ship, fit) {
	/* (0.4.5: a fitted ship's guns take their own hardpoints' mounts, as the outfitting plan shows them) */
	const load = loadout(ship), at = mounts(ship, ship.gunSlots ? ship.hardSlots : load.guns.length, ship.hardFaces); load.guns.forEach((g, i) => { g.at = at[ship.gunSlots ? ship.gunSlots[i] : i] });
	return {turretMode: 'auto', dmgK: ship.dmgK || 1, hullMax: ship.hull, hull: ship.hull, shieldMax: ship.shield, shield: ship.shield, heat: 0, hot: false, lastHit: -1e9, fit: fit || M.fit(ship), load, lock: {id: null, t: 0}, dead: false};
}
/* a hit: shields first, then the hull and its modules. Returns what it did */
/* focus (0.8.2): a module sub-targeted: most of the hull's damage to the modules goes to it */
/* (0.8.2) sub-targets: where each module sits in the hull's wedge (x of the half-width at the stern, y of the height,
   z of the half-length; +z the nose), to aim at; and the share of the hull damage's module part a sub-targeted one
   takes (plus the triple share's worth of the hull damage reaching it: moduleShare stays the same, it is aimed) */
const SUB = {focus: 0.7, at: {power: [0, 0, -0.25], engines: [0, -0.1, -0.92], jump: [0, 0.35, -0.6], canopy: [0, 0.75, 0.3], rcs: [0.55, 0, -0.5], acs: [0, 0, 0.55], shields: [0, 0.3, 0], life: [0, 0.45, -0.15], sensors: [0, 0.1, 0.85], weapons: [0, -0.55, 0.35], hatch: [0, -0.85, -0.35], gear: [0, -0.85, 0.2]}};
function subPoint(s, length, id) {
	const f = SUB.at[id]; if (!f) return s.p;
	const L = length / 2, z = f[2] * L, k = (L - z) / (2 * L);
	return add(s.p, Fl.toWorld(s.q, [f[0] * HULLSHAPE.W * length * k, f[1] * HULLSHAPE.H * length * k, z]));
}
function damage(cs, dmg, kind, t, rnd, focus) {
	const W = WEAPONS[kind] || WEAPONS.pulse, out = {shield: 0, hull: 0, alerts: []};
	cs.lastHit = t;
	let left = dmg;
	/* a disruptor's hit on the module itself (it reaches through raised shields) */
	if (W.module) { const m = M.get(cs.fit, W.module); if (m && m.hp > 0) { const a = M.damage(cs.fit, W.module, m.max * W.moduleShare); if (a) out.alerts.push(a); out.module = W.module } }
	const shieldsUp = M.works(cs.fit, 'shields') && M.works(cs.fit, 'power');
	if (shieldsUp && cs.shield > 0) {
		const s = left * W.vsShield;
		if (s <= cs.shield) { cs.shield -= s; out.shield = s; return out }
		out.shield = cs.shield; left = (s - cs.shield) / W.vsShield; cs.shield = 0;
	}
	const h = left * W.vsHull;
	cs.hull = Math.max(0, cs.hull - h); out.hull = h;
	/* the hull's damage reaches the modules */
	let m = h * COMBAT.moduleShare;
	const fm = focus && M.get(cs.fit, focus);
	if (fm && fm.hp > 0) { const a = M.damage(cs.fit, focus, m * SUB.focus); if (a) out.alerts.push(a); out.module = focus; m *= 1 - SUB.focus }
	while (m > 0) { const r = M.hit(cs.fit, Math.min(m, 6), rnd ? rnd() : Math.random()); if (r.alert) out.alerts.push(r.alert); m -= 6 }
	if (cs.hull <= 0) cs.dead = true;
	return out;
}
/* (0.9.9) A crash (the owner, 2026-12-08: crashing at full speed on Admiral killed a pilot outright). An impact
   costs a share of the ship's own shields and hull, never a fixed amount, so a big hull and a small one fare alike:
   - At 350 m/s (relative to what it hit), at most 40% of the shields, or 15% of the hull; in between, in proportion
     to the speed past a 5 m/s scrape; no faster crash costs more.
   - The shields take it first. Where they hold less than the share the impact asks of them, the rest of the impact
     rolls over to the hull at the hull's lower share (shields with half of what was asked: the hull takes half its
     share). Shields that are down or unpowered take none of it.
   - Those are an Admiral's figures: a Pilot takes 1/1.3 of them and a Rookie 0.7/1.3 (career.js's taken).
   - Two ships: shared by weight, as before (the heavier takes less), never more than the whole share.
   share: that weight's share (1 against a rock, a station or the ground); taken: the difficulty's factor. */
const CRASH = {ref: 350, scrape: 5, shield: 0.4, hull: 0.15, admiral: 1.3};
const crashShare = v => Math.max(0, Math.min(1, (v - CRASH.scrape) / (CRASH.ref - CRASH.scrape)));
function crash(cs, v, share, taken, t) {
	const f = crashShare(v) * Math.max(0, Math.min(1, share == null ? 1 : share)) * Math.min(1, (taken == null ? 1 : taken) / CRASH.admiral), out = {shield: 0, hull: 0, alerts: [], f};
	if (f <= 0) return out;
	let rest = 1;
	if (M.works(cs.fit, 'shields') && M.works(cs.fit, 'power') && cs.shield > 0) {
		const ask = f * CRASH.shield * cs.shieldMax;
		if (ask <= cs.shield) { cs.shield -= ask; out.shield = ask; cs.lastHit = t; return out }
		out.shield = cs.shield; rest = 1 - cs.shield / ask; cs.shield = 0;
	}
	const o = damage(cs, rest * f * CRASH.hull * cs.hullMax, 'ram', t);
	out.hull = o.hull; out.alerts = o.alerts; return out;
}
/* every step: shields recharge after a quiet spell; heat drains; hot ships lock their guns and cook */
function tick(cs, t, dt) {
	const powered = M.works(cs.fit, 'power');
	if (powered && M.works(cs.fit, 'shields') && t - cs.lastHit > COMBAT.regenDelay) cs.shield = Math.min(cs.shieldMax, cs.shield + cs.shieldMax / COMBAT.regenTime * dt);
	cs.heat = Math.max(0, cs.heat - COMBAT.coolRate * dt);
	if (cs.heat > COMBAT.overheat) cs.hot = true; else if (cs.hot && cs.heat < COMBAT.cooled) cs.hot = false;
	if (cs.heat > COMBAT.overheat * 1.15) { const r = M.hit(cs.fit, COMBAT.cookRate * dt, Math.random()); return r.alert ? [r.alert] : [] }
	for (const g of cs.load.guns) g.cool = Math.max(0, g.cool - dt);
	return [];
}
/* where to aim: the point to send a shot of this speed at (it carries the shooter's own velocity) so it meets the
   target. From the distance and the relative velocity (a straight course), then, if the target's acceleration is
   known (toA: its turn and thrust, from track), along its curving path: t again from where it will be, a few times.
   No speed (a laser): the target itself */
function lead(from, fromV, to, toV, speed, toA) {
	if (!speed) return to;
	const r = sub(to, from), v = sub(toV, fromV), a = dot(v, v) - speed * speed, b = 2 * dot(r, v), c = dot(r, r);
	let t;
	if (Math.abs(a) < 1e-9) t = -c / b; else { const d = b * b - 4 * a * c; if (d < 0) return to; const s = Math.sqrt(d), t1 = (-b - s) / (2 * a), t2 = (-b + s) / (2 * a); t = Math.min(t1, t2) > 0 ? Math.min(t1, t2) : Math.max(t1, t2) }
	if (!(t > 0)) return to;
	const at = tt => add(add(r, mul(v, tt)), toA ? mul(toA, 0.5 * tt * tt) : [0, 0, 0]);
	if (toA && dot(toA, toA) > 1e-6) for (let k = 0; k < 4; k++) t = len(at(t)) / speed;
	return add(from, at(t));
}
/* a ship's acceleration, for others' aim: smoothed from its velocity a step at a time (capped at 30 g) */
function track(s, dt) {
	if (!s.vLast) { s.vLast = s.v.slice(); s.acc = [0, 0, 0]; return }
	let a = mul(sub(s.v, s.vLast), 1 / Math.max(dt, 1e-3)); const la = len(a); if (la > 300) a = mul(a, 300 / la);
	const k = Math.min(1, dt * 6); s.acc = add(mul(s.acc, 1 - k), mul(a, k)); s.vLast = s.v.slice();
}
/* where one gun points: along the nose (fixed), at the target's lead within the gimbal (gimballed), anywhere
   (turrets). gimbalDeg: the reach (the player's from the field of view) */
/* (0.4.3) a gun's muzzle in the world: its mount on the ship */
const muzzle = (s, g) => g.at ? add(s.p, Fl.toWorld(s.q, g.at)) : s.p;
/* fixed guns converge on the nose's line: at the target's distance when it's ahead (150 m to 3 km), else 800 m */
const CONVERGE = {near: 150, far: 3000, none: 800};
/* (0.7.9) a turret's aim: at the target's lead if it's in the turret's arc (forward mode: along the nose, if the arc
   reaches it); null when it can't bear */
const arcOf = (s, g) => Fl.toWorld(s.q, FACE[g.face] || FACE.fwd);
function inArc(s, g, dir) { return dot(dir, arcOf(s, g)) >= Math.cos(TURRET.arc * Math.PI / 180) }
function turretAim(cs, s, g, target) {
	const W = WEAPONS[g.kind], from = muzzle(s, g);
	if (cs.turretMode == 'forward' || !target) { const nose = Fl.forward(s); return inArc(s, g, nose) ? {dir: nose, tracking: false} : null }
	const L = norm(sub(lead(from, s.v, target.p, target.v || [0, 0, 0], W.hitscan ? 0 : W.speed, target.a), from));
	return inArc(s, g, L) ? {dir: L, tracking: true} : null;
}
function aimOf(cs, s, g, target) {
	const nose = Fl.forward(s), W = WEAPONS[g.kind], from = muzzle(s, g);
	const fixed = () => { const d = target ? clamp(dot(sub(target.p, s.p), nose), CONVERGE.near, CONVERGE.far) : CONVERGE.none; return {dir: g.at ? norm(sub(add(s.p, mul(nose, d)), from)) : nose, tracking: false} };
	if (g.mount == 'turret') return turretAim(cs, s, g, target);
	if (!target || (g.mount != 'gimbal' && !cs.load.turrets)) return fixed();
	const L = norm(sub(lead(from, s.v, target.p, target.v, W.hitscan ? 0 : W.speed, target.a), from));
	if (cs.load.turrets || Math.acos(clamp(dot(L, nose), -1, 1)) * 180 / Math.PI < (cs.gimbalDeg || COMBAT.gimbalDeg)) return {dir: L, tracking: true};
	return fixed();
}
/* (0.7.9) turrets on auto: each fires at the nearest of the candidates ({p, v, a, id, r}, nearest first) in its arc
   and its range, by itself. only: as fire's */
function fireTurrets(cs, s, t, cands, out, only) {
	if (cs.hot || !M.works(cs.fit, 'weapons') || !M.works(cs.fit, 'power') || !cands || !cands.length) return 0;
	let n = 0;
	for (const g of cs.load.guns) {
		if (g.mount != 'turret') continue;
		if (only && !(typeof only == 'function' ? only(g) : only.includes(g.kind))) continue;
		const W = WEAPONS[g.kind]; if (g.cool > 0 || (g.ammo != null && g.ammo <= 0)) continue;
		for (const c of cands) {
			if (len(sub(c.p, s.p)) - (c.r || 0) > W.range) break;
			const aim = turretAim({turretMode: 'auto'}, s, g, c); if (!aim) continue;
			g.wantDir = aim.dir; g.wantAt = t;
			if (isGatling(g.kind) && !spooled(g, t)) break;   /* (0.8.2: spooling up) */
			cs.now = t; shoot(cs, s, g, W, aim.dir, out); g.cool = 1 / W.rate; cs.heat += shotHeat(W); n++; break;
		}
	}
	return n;
}
const hasTurrets = cs => cs.load.guns.some(g => g.mount == 'turret');
/* ===== worked-out turrets (docs/plan-rifthelm-big-ships.md, Part 6): a big ship's guns =====
   The owner, 2026-12-29, asked how a big ship's weapons decide a hit: "Mixed": turrets and beams are worked out (a chance from
   range, tracking, and the target's size and speed); missiles and torpedoes still fly.
   Every gun of a big ship is a turret that trains on the target by itself. Each time one fires, whether it hits is a chance:
   - the range: full out to WORKED.full of the weapon's range, falling in a straight line to nothing at WORKED.none of it;
   - tracking against size: how fast the target crosses the line of sight (rad/s) against how fast a turret of the weapon's
     size can follow (WORKED.track), and how long the target is against the length that size of turret is made for
     (WORKED.made): the chance halves when the one ratio times the other is 1, and falls fast past it. A huge turret cannot
     follow a fighter passing close; a small one can; a big ship is easy for both.
   - never more than WORKED.most.
   A hit is a shot that lands at once on the target (a ray, settled by stepProjectiles like a laser's, so it does what any hit
   does and another ship in the way takes it instead); a miss is the same shot sent past it. No mount's penalty: it does the
   weapon's damage. A mass driver fires full shots, its charging counted into its time between them. */
const WORKED = {full: 0.6, none: 1.3, track: [0.5, 0.3, 0.14, 0.07], made: [25, 60, 140, 320], most: 0.97, wide: 110, past: [1.7, 3.5]};
function hitChance(W, d, cross, length) {
	const R = W.range, k = d <= R * WORKED.full ? 1 : d >= R * WORKED.none ? 0 : 1 - (d - R * WORKED.full) / (R * (WORKED.none - WORKED.full));
	if (k <= 0) return 0; const z = W.size == null ? 1 : Math.max(0, Math.min(3, W.size)), q = (cross / Math.max(1, d)) / WORKED.track[z] * WORKED.made[z] / Math.max(1, length);
	return Math.min(WORKED.most, k * Math.pow(0.5, q * q));
}
/* whether a gun can bear: a turret by its face; any other gun by its place on the hull (it bears on the side it is on, WORKED.wide
   degrees from straight out); one with no place, anywhere */
function bears(s, g, dir) {
	if (g.mount == 'turret' && g.face) return dot(dir, arcOf(s, g)) >= Math.cos(WORKED.wide * Math.PI / 180);
	if (!g.at) return true; const out = Fl.toWorld(s.q, norm(g.at)); return dot(dir, out) >= Math.cos(WORKED.wide * Math.PI / 180);
}
/* fires every gun that is ready, allowed (only: as fire's) and can bear, at the target {p, v, r, length, id}; rnd: 0 to 1.
   Gives how many fired; each shot is put in out with worked: true and hit: whether it was aimed to land. A rock (always: true)
   is always hit. */
function fireWorked(cs, s, t, target, out, only, rnd) {
	if (!target || cs.hot || !M.works(cs.fit, 'weapons') || !M.works(cs.fit, 'power')) return 0;
	const to = sub(target.p, s.p), d = len(to), rel = sub(target.v || [0, 0, 0], s.v), u = d > 1e-6 ? mul(to, 1 / d) : Fl.forward(s), cross = len(sub(rel, mul(u, dot(rel, u)))), r = target.r || 0; let n = 0;
	for (const g of cs.load.guns) {
		const W = WEAPONS[g.kind]; if (W.homing || g.cool > 0 || (g.ammo != null && g.ammo <= 0)) continue;
		if (only && !(typeof only == 'function' ? only(g) : only.includes(g.kind))) continue;
		if (d - r > W.range * (target.always ? 1 : WORKED.none)) continue;
		const from = muzzle(s, g), dir = norm(sub(target.p, from)); if (!bears(s, g, dir)) continue;
		g.wantDir = dir; g.wantAt = t;
		if (isGatling(g.kind) && !spooled(g, t)) continue;
		const p = target.always ? 1 : hitChance(W, Math.max(0, d - r), cross, target.length || 2 * r), hit = rnd() < p;
		let aim = dir;
		if (!hit) { const a = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e1 = norm(cross3(dir, a)), e2 = cross3(dir, e1), an = rnd() * 2 * Math.PI, by = Math.max(r, 4) * (WORKED.past[0] + rnd() * (WORKED.past[1] - WORKED.past[0]));
			aim = norm(add(mul(dir, d), add(mul(e1, Math.cos(an) * by), mul(e2, Math.sin(an) * by)))) }
		const origin = g.at ? add(from, mul(aim, 2)) : add(s.p, mul(aim, s.radius * 1.2)), dmg = W.dmg * (cs.dmgK || 1) * (g.k || 1);
		out.push({kind: g.kind, p: origin, dir: aim, range: hit ? d + r + 50 : d + 6 * Math.max(r, 20) + 200, ray: true, ttl: 1, dmg, owner: cs.id, target: null, worked: true, hit, chance: p});
		if (g.ammo != null) g.ammo--; cs.now = t; g.aimDir = aim; g.shotAt = t; g.shots = (g.shots || 0) + 1; g.worked = (g.worked || 0) + 1; if (hit) g.hits = (g.hits || 0) + 1;
		g.cool = 1 / W.rate + (W.charge || 0); cs.heat += shotHeat(W); n++;
	}
	return n;
}
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* (0.8.2) a gatling's barrels spool up before it fires: asked to fire at t, it starts turning (or keeps turning, if it
   was asked within the last quarter second) and fires once it has turned for spool seconds. Its spin, 0..1 (for its
   model and its whine), runs down over spinDown seconds after the last time it was asked */
const GATLING = {spool: 0.3, keep: 0.25, spinDown: 0.9};
const isGatling = kind => /^gatling/.test(kind);
function spooled(g, t) {
	if (g.askAt == null || t - g.askAt > GATLING.keep) { g.spoolFrom = t; g.spoolSaid = false }
	g.askAt = t;
	return t - g.spoolFrom >= GATLING.spool;
}
function spinOf(g, t) {
	if (g.askAt == null) return 0;
	const up = Math.min(1, (g.askAt - g.spoolFrom) / GATLING.spool + Math.max(0, Math.min(t, g.askAt + GATLING.keep) - g.askAt) / GATLING.spool);
	return t - g.askAt <= GATLING.keep ? up : Math.max(0, up * (1 - (t - g.askAt - GATLING.keep) / GATLING.spinDown));
}
function shoot(cs, s, g, W, dir, out, k) {
	/* (from the gun's mount, a little out along its line; ships without mounts, from just ahead of the hull) */
	const origin = g.at ? add(muzzle(s, g), mul(dir, 2)) : add(s.p, mul(dir, s.radius * 1.2)), dmg = W.dmg * (cs.dmgK || 1) * (g.mount == 'gimbal' ? COMBAT.gimbalDmg : g.mount == 'turret' ? TURRET.dmg : 1) * (g.k || 1) * (k == null ? 1 : k);
	/* a laser: a ray, settled in the next step (stepProjectiles); anything else flies */
	if (W.hitscan) out.push({kind: g.kind, p: origin, dir, range: W.range, ray: true, ttl: 1, dmg, owner: cs.id, target: null});
	else out.push({kind: g.kind, p: origin, v: add(s.v, mul(dir, W.speed)), ttl: W.range / W.speed, dmg, owner: cs.id, target: null, from: origin.slice()});
	if (g.ammo != null) g.ammo--;
	/* (0.8.2) where it fired, and when: its model turns to it (a turret or a gimbal), the flash at its muzzle */
	g.aimDir = dir; g.shotAt = cs.now == null ? 0 : cs.now; g.shots = (g.shots || 0) + 1;
}
/* fire the guns that are ready, as projectiles from a ship (s: flight state, radius), towards a target (or straight
   ahead). Guns aim along the nose, or at the target's lead within the gimbal; turrets aim anywhere */
/* only: the kinds of gun to fire (Analysis mode: the mining lasers), all if omitted */
function fire(cs, s, t, target, out, only) {
	if (cs.hot || !M.works(cs.fit, 'weapons') || !M.works(cs.fit, 'power')) return 0;
	const nose = Fl.forward(s); let n = 0;
	for (const g of cs.load.guns) {
		if (only && !(typeof only == 'function' ? only(g) : only.includes(g.kind))) continue;
		const W = WEAPONS[g.kind];
		if (g.cool > 0 || W.homing || W.charge || (g.ammo != null && g.ammo <= 0)) continue;
		if (g.mount == 'turret' && (cs.turretMode == 'auto' || (cs.turretMode == 'manual' && !target))) continue;   /* (0.7.9: auto turrets fire by themselves, fireTurrets; manual ones need a target) */
		const aim = aimOf(cs, s, g, target); if (!aim) continue;
		g.wantDir = aim.dir; g.wantAt = t;
		if (isGatling(g.kind) && !spooled(g, t)) continue;   /* (0.8.2: spooling up) */
		cs.now = t; shoot(cs, s, g, W, aim.dir, out);
		g.cool = 1 / W.rate; cs.heat += shotHeat(W); n++;
	}
	return n;
}
/* mass drivers, every step: holding the trigger charges them; letting go fires each charged one (its share of the
   charge, if at least minCharge); held past full, they heat the ship. A hot ship, or broken weapons, lose the charge */
function railStep(cs, s, t, target, out, holding, dt) {
	let n = 0;
	const able = !cs.hot && M.works(cs.fit, 'weapons') && M.works(cs.fit, 'power');
	for (const g of cs.load.guns) {
		const W = WEAPONS[g.kind]; if (!W.charge) continue;
		if (!able || (g.ammo != null && g.ammo <= 0)) { g.charge = 0; continue }
		if ((typeof holding == 'function' ? holding(g) : holding) && g.cool <= 0) { g.charge = (g.charge || 0) + dt; if (g.charge > W.charge) cs.heat += W.holdHeat * dt; continue }
		if (!g.charge) continue;
		const k = Math.min(1, g.charge / W.charge); g.charge = 0;
		if (k < W.minCharge) continue;
		cs.now = t; shoot(cs, s, g, W, aimOf(cs, s, g, target).dir, out, k);
		g.cool = 1 / W.rate; cs.heat += shotHeat(W); n++;
	}
	return n;
}
/* fire groups (0.3.4): a gun's group, 1 (primary: the left mouse button) or 2 (secondary: the right). Lasers are
   primary, guns that fire rounds (gatlings, the mass driver) secondary, unless the fit says otherwise (g.group) */
const groupOf = g => g.group || (WEAPONS[g.kind].hitscan ? 1 : 2);
/* whether the mass drivers are at full charge (AI pilots let go then) */
const railReady = cs => cs.load.guns.some(g => WEAPONS[g.kind].charge && g.charge >= WEAPONS[g.kind].charge);
/* the heat a target runs at stretches a lock: range and speed times (1 + heat) */
const heatK = target => 1 + COMBAT.heatLock * clamp(target.heat || 0, 0, 1);
/* missiles: once locked (target in the 15° cone for 2 s), one per press; torpedo racks fire with them */
function updateLock(cs, s, target, dt) {
	if (!target) { cs.lock = {id: null, t: 0}; return false }
	const ang = Math.acos(clamp(dot(norm(sub(target.p, s.p)), Fl.forward(s)), -1, 1)) * 180 / Math.PI, dist = len(sub(target.p, s.p));
	if (ang < COMBAT.lockCone && dist < WEAPONS.missile.range * heatK(target)) { if (cs.lock.id != target.id) cs.lock = {id: target.id, t: 0}; cs.lock.t += dt * heatK(target) } else cs.lock = {id: null, t: 0};
	return cs.lock.t >= COMBAT.lockTime;
}
function launch(cs, s, target, out) {
	if (!target || cs.lock.id != target.id || cs.lock.t < COMBAT.lockTime || !M.works(cs.fit, 'weapons')) return 0;
	let n = 0;
	const torp = cs.load.guns.find(g => g.kind == 'torpedo' && g.cool <= 0 && g.ammo > 0);
	const kinds = []; if (cs.load.missiles > 0) kinds.push('missile'); if (torp) kinds.push('torpedo');
	for (const k of kinds) {
		const W = WEAPONS[k], dir = Fl.forward(s);
		out.push({kind: k, p: add(s.p, mul(dir, s.radius * 1.3)), v: add(s.v, mul(dir, W.speed * 0.5)), ttl: W.range / W.speed * 1.5, dmg: W.dmg * (cs.dmgK || 1) * (k == 'torpedo' && torp.k || 1), owner: cs.id, target: target.id});
		if (k == 'missile') cs.load.missiles--; else { torp.ammo--; torp.cool = 1 / W.rate }
		n++;
	}
	return n;
}
/* a flare: each missile chasing this ship loses it with a 70% chance */
function flare(cs, projectiles, rnd) {
	if (cs.load.flares <= 0) return 0;
	cs.load.flares--;
	let n = 0; for (const m of projectiles) if (m.target == cs.id && (rnd ? rnd() : Math.random()) < COMBAT.flareChance) { m.target = null; n++ }
	return n;
}
/* move every projectile; missiles home; returns the hits [{proj, ship}] (ships: [{id, s (p, v, radius), cs}]) */
/* beams: where lasers' rays went this step, for drawing ([{a, b, kind}]) */
/* (0.7.8) a big ship's hull (L, XL and capital ships, 100 m and over: radius 50 m and up), as weapons and collisions
   (duel.js) see it: the wedge every hull is drawn with (meshes.js ship). In the ship's own frame, half-length L, the
   nose at +L: across |x| <= 0.36 (L - z); below y >= -0.14 (L - z); above y <= 0.28 (L - z) / 1.55 and y <= 0.28 L.
   As planes n.x <= c, for a ray's entry (Cyrus-Beck); smaller ships keep their ball */
const HULLSHAPE = {min: 100, W: 0.36, H: 0.14, ridge: 1.55};
const bigHull = s => s.radius * 2 >= HULLSHAPE.min && s.q;
function hullPlanes(L) { const W = HULLSHAPE.W, H = HULLSHAPE.H, t = 2 * H / HULLSHAPE.ridge; return [[[1, 0, W], W * L], [[-1, 0, W], W * L], [[0, -1, H], H * L], [[0, 1, t], t * L], [[0, 1, 0], 2 * H * L], [[0, 0, 1], L], [[0, 0, -1], L]] }
/* where along a ray from p (unit dir) between s0 and s1 it enters ship s's hull, or null */
function hullRay(s, p, dir, s0, s1) {
	const L = s.radius, o = Fl.toBody(s.q, sub(p, s.p)), d = Fl.toBody(s.q, dir);
	for (const [n, c] of (HS && s.env ? HS.planes(s.env, L) : hullPlanes(L))) {   /* (0.9.55: its own outline, or the wedge) */
		const num = c - dot(n, o), den = dot(n, d);
		if (Math.abs(den) < 1e-12) { if (num < 0) return null; continue }
		const k = num / den; if (den < 0) s0 = Math.max(s0, k); else s1 = Math.min(s1, k);
		if (s0 > s1) return null;
	}
	return s0;
}
/* gone (if given): what ended without hitting a ship is put there, a ray that met nothing and a round or a missile that ran out (the damage box's misses) */
function stepProjectiles(list, ships, dt, beams, gone) {
	const hits = [];
	for (let i = list.length - 1; i >= 0; i--) {
		const m = list[i], W = WEAPONS[m.kind];
		/* a laser's ray: the nearest ship along it, out to its range */
		if (m.ray) {
			let hit = null, best = m.range;
			for (const x of ships) {
				if (x.id == m.owner || x.cs.dead) continue;
				const B = bigHull(x.s), r = x.s.radius * (B ? 1.25 : 0.85), d = sub(x.s.p, m.p), along = dot(d, m.dir); if ((along < 0 && !B) || along - r > best) continue;   /* (a big hull's corners reach 1.23 of its half-length out) */
				const q = sub(d, mul(m.dir, along)), q2 = dot(q, q); if (q2 >= r * r) continue;
				let at = Math.max(0, along - Math.sqrt(r * r - q2));
				if (bigHull(x.s)) { const h = hullRay(x.s, m.p, m.dir, 0, best); if (h == null) continue; at = h }   /* (0.7.8: by its hull) */
				if (at < best) { best = at; hit = x }
			}
			const end = add(m.p, mul(m.dir, best));
			if (beams) beams.push({a: m.p, b: end, kind: m.kind});
			list.splice(i, 1);
			if (hit) { m.p = end; hits.push({proj: m, ship: hit}) } else if (gone) gone.push(m);
			continue;
		}
		m.ttl -= dt; if (m.ttl <= 0) { list.splice(i, 1); if (gone) gone.push(m); continue }
		if (W.homing && m.target != null) {
			const tg = ships.find(x => x.id == m.target && !x.cs.dead);
			if (tg) { const want = norm(sub(lead(m.p, [0, 0, 0], tg.s.p, tg.s.v, W.speed), m.p)), cur = norm(m.v), turn = Math.min(1, W.homing * dt); m.v = mul(norm(add(mul(cur, 1 - turn), mul(want, turn))), Math.min(W.speed, len(m.v) + W.speed * dt)) }
		}
		const p0 = m.p, p1 = add(m.p, mul(m.v, dt)), seg = sub(p1, p0), sl = len(seg) || 1e-9, u = mul(seg, 1 / sl);
		let hit = null;
		for (const x of ships) {
			if (x.id == m.owner || x.cs.dead) continue;
			const r = x.s.radius * (bigHull(x.s) ? 1.25 : 0.85), d = sub(x.s.p, p0), along = clamp(dot(d, u), 0, sl), q = sub(d, mul(u, along));
			if (dot(q, q) < r * r) { if (bigHull(x.s) && hullRay(x.s, p0, u, 0, sl) == null) continue; hit = x; break }
		}
		if (hit) { hits.push({proj: m, ship: hit}); list.splice(i, 1); continue }
		m.p = p1;
	}
	return hits;
}

/* ---------- AI pilots ---------- */
/* controls that turn the nose towards a point: roll it into the pitch plane, pull up to it; yaw for the last bit */
/* (0.7.8) steering clear of a ship ahead on a closing course: away from it, past its side */
function steerClear(s, o) {
	const rel = sub(o.p, s.p), d = len(rel), fw = Fl.forward(s);
	if (d < 1 || dot(norm(rel), fw) < 0.3) return null;
	const side = sub(rel, mul(fw, dot(rel, fw))), sl = len(side), out = sl > 1 ? mul(side, -1 / sl) : Fl.toWorld(s.q, [0, 1, 0]);
	return steer(s, add(s.p, add(mul(fw, d), mul(out, (o.r || 50) * 3 + 200))));
}
function steer(s, point, ease) {
	const d = Fl.toBody(s.q, sub(point, s.p)), x = d[0], y = d[1], z = d[2], off = Math.atan2(Math.hypot(x, y), z), k = ease || 1;
	const rollErr = Math.atan2(x, y), roll = off > 0.08 && Math.hypot(x, y) > 1e-6 ? clamp(-rollErr * 1.5, -1, 1) : 0;
	const pitch = clamp(-Math.atan2(y, z) * 3 * k, -1, 1), yaw = clamp(Math.atan2(x, z) * 3 * k, -1, 1);
	return {pitch, yaw: off < 0.4 ? yaw : yaw * 0.3, roll: Math.abs(rollErr) > Math.PI / 2 && off < 0.3 ? 0 : roll, off};
}
/* one AI decision. me: {s, cs, ship, ai: {mode, jink, ...}}, target: {p, v, id} or null; home: a point to patrol
   or head for. Returns the controls, and whether to fire / launch */
/* below a world's Kármán line (landing L1.5): flight assist already holds a ship against the world's gravity; an AI
   pilot also keeps 450 m off the ground (the safety in play.js holds every ship at 300 m), lifting on its vertical
   thrusters, harder the lower, easing off the throttle and pulling up while its nose points down; falling, it
   reckons by where it could stop. Pirates chase a landed pilot
   down to there, but don't land. up: the world's up at the ship; alt: its height over the ground */
const GROUND = {keep: 450, ramp: 150};
function groundKeep(s, up, alt, c) {
	/* (falling, it looks ahead by its stopping distance on the thrusters it has, less the pull, and half a second more) */
	const vz = s.v[0] * up[0] + s.v[1] * up[1] + s.v[2] * up[2], g = s.grav ? Math.hypot(...s.grav) : 0, brake = Math.max(1, Math.max(s.spec.aRcs, s.spec.aRetro) - g);
	const ahead = alt - (vz < 0 ? vz * vz / (2 * brake) - vz * 0.5 : 0);
	if (!(ahead < GROUND.keep)) return {strafe: [0, 0], throttle: c.throttle};
	const ub = Fl.toBody(s.q, up), k = Math.min(1, (GROUND.keep - ahead) / GROUND.ramp);
	const out = {strafe: [ub[0] * k, ub[1] * k], throttle: ub[2] < 0 ? c.throttle * Math.max(0, 1 + 2 * ub[2]) : c.throttle};
	/* nose down, it pulls up toward the horizon (its retros alone may not hold it): pitch, and yaw, the nose toward up */
	if (ub[2] < 0.2) { const cl = v => Math.max(-1, Math.min(1, v)); out.pitch = -cl(Math.abs(ub[1]) < 0.05 && Math.abs(ub[0]) < 0.05 ? 1 : ub[1] * 3); out.yaw = cl(ub[0] * 3) }
	return out;
}
/* (0.5.6) skill: how well a ship fights (1 as before; career.js gives it for ships fighting the player: 0.75 a Rookie's
   enemies, 1.25 an Admiral's). Under 1 its aim wanders (a few degrees at 0.75) and it holds fire for a tighter line;
   over 1 it fires on a wider line, jinks more when hit and flees later */
const SKILL = {wander: 0.12, cone: 1, jink: 0.6, jinkPer: 0.8, flee: 0.8};
/* (0.7.8) `war`: a fight between two ships neither of them the player's (play.js's war wings, pirates on traders'
   escorts...). Two such pilots of one make used to chase each other's tails at a crawl, a few hundred metres apart, and
   all but stop firing (a minute of it, no kills). Between them now: a pilot who can't bring its nose round extends,
   flying out to about 1.5 km at full throttle, and turns back for another pass; and it fires once the target fills its
   sights (its own size against the distance), not only within 2° of dead centre. Against the player, and in duels,
   nothing changes. */
const WAR = {stuck: 3.5, stuckOff: 25 * Math.PI / 180, near: 900, out: 1200, maxOut: 4, minSpeed: 0.45, heavy: 30, standoff: 1400, closest: 150};
/* (0.7.8, war) a pilot minding its heat: past 80% it holds its lasers and fires only what runs cool (gatlings), until
   it's down to 45%, so its guns never lock up hot. For C.fire's `only` */
function heatWise(cs) { if (cs.heat > 0.8) cs.saving = true; else if (cs.heat < 0.45) cs.saving = false; return cs.saving ? g => shotHeat(WEAPONS[g.kind]) == 0 : null }
/* (0.7.8) a war fleet's guns: its lasers and gatlings gimballed (navies at war fit them so) */
function warFit(cs) { for (const g of cs.load.guns) if (g.mount == 'fixed' && !WEAPONS[g.kind].charge && !WEAPONS[g.kind].homing) g.mount = 'gimbal'; return cs }
/* (0.7.8) a pilot's sense of the fight round it, and how well it uses it, by the player's difficulty (career.js skill:
   Rookie 0.75, Pilot 1, Admiral 1.25):
   - dodging: an enemy's nose held on it (sense.threat) for long enough (react, s) and it breaks hard, likelier the
     better the pilot; a good pilot holds its own shot instead, while its target is in its sights, its shields hold
     and only one gun is on it;
   - other ships: one ahead on a closing course (sense.avoid) is steered round;
   - its time on target: a good pilot in a close turning fight eases off the throttle to turn tighter;
   - fleeing: very low on hull or with no working guns, it runs from its enemies (sense.from), dodging, while its
     drive charges to jump out (play.js, mass lock permitting). */
const PILOT = {dodge: 0.5, dodgePer: 1.4, react: 0.35, reactPer: 0.8, hold: 0.4, corner: 0.35, cornerOff: 1.1, cornerNear: 900, avoidK: 1.2};
const dodgeOdds = k => clamp(PILOT.dodge + (k - 1) * PILOT.dodgePer, 0.1, 0.9), reactOf = k => clamp(PILOT.react - (k - 1) * PILOT.reactPer, 0.1, 0.6);
/* (0.7.8) what a pilot sees round it, for think's sense. me: its flight state; foes: its enemies' flight states (the
   player's too, if it's fighting them); near: the other ships close by (not its target), to fly round; k: skill.
   Returns {threat: {n, p} (the enemies with their noses on it, the nearest), from (where its enemies are), avoid} */
const SENSE = {threat: 3000, near: 6000, aim: 0.1, ahead: 1.5, aheadPer: 3};
function senseOf(me, foes, near, k) {
	const p = me.p; let thr = null, td = Infinity, tn = 0, from = [0, 0, 0], nf = 0;
	for (const o of foes) {
		const rel = sub(p, o.p), d = len(rel); if (d < SENSE.near) { from = add(from, o.p); nf++ }
		if (d > SENSE.threat || d < 1) continue;
		if (dot(Fl.forward(o), mul(rel, 1 / d)) > Math.cos(Math.max(SENSE.aim, Math.atan2(me.radius * 2, d)))) { tn++; if (d < td) { td = d; thr = o.p } }
	}
	/* the ship it'd fly into within a second or few (the better the pilot, the further ahead it looks) */
	let avoid = null, ad = Infinity; const T = SENSE.ahead + Math.max(0, (k || 1) - 0.75) * SENSE.aheadPer;
	for (const o of near) {
		const rel = sub(o.p, p), d = len(rel) || 1, close = -dot(sub(o.v, me.v), mul(rel, 1 / d)); if (close <= 0) continue;
		const gap = d - (o.radius || 0) - me.radius; if (gap < close * T + 60 && gap < ad) { ad = gap; avoid = {p: o.p, r: o.radius || 0} }
	}
	return {threat: thr ? {n: tn, p: thr} : null, from: nf ? mul(from, 1 / nf) : null, avoid};
}
/* no gun it can fire: the weapons or the power out, or every gun out of ammunition */
function disarmed(cs) { return !M.works(cs.fit, 'weapons') || !M.works(cs.fit, 'power') || !cs.load.guns.length || cs.load.guns.every(g => g.ammo != null && g.ammo <= 0) }
function think(me, target, home, t, rnd, skill, war, sense) {
	const s = me.s, A = me.ai, hp = me.cs.hull / me.cs.hullMax, k = skill > 0 ? skill : 1;
	const r = rnd || Math.random;
	if (me.cs.lastHit > (A.lastHit || -1e9)) { A.lastHit = me.cs.lastHit; if (r() < Math.min(0.95, SKILL.jink + (k - 1) * SKILL.jinkPer)) A.jinkUntil = t + 0.8 + r() * 1.2, A.jinkDir = [r() * 2 - 1, r() * 2 - 1] }
	if (A.mode == 'attack' && hp < (A.fleeAt || 0.25) * (k > 1 ? 1 - (k - 1) * SKILL.flee : 1)) A.mode = 'flee';
	if (sense && A.mode == 'attack' && A.fleeAt > 0 && disarmed(me.cs)) A.mode = 'flee';   /* (0.7.8) */
	/* (0.7.8) a threat: some enemy's guns on it, for long enough to notice */
	const thr = sense && sense.threat, light = s.radius < WAR.heavy;
	A.threatT = thr ? (A.threatT || 0) + Math.max(0, t - (A.senseT == null ? t : A.senseT)) : 0; A.senseT = t;
	const noticed = thr && A.threatT >= reactOf(k);
	if (A.mode == 'flee' && (target || (sense && sense.from))) {
		const from = sense && sense.from ? sense.from : target.p, away = add(s.p, mul(norm(sub(s.p, from)), 5000)), c = steer(s, away);
		if (noticed && light && t >= (A.jinkUntil || 0) && r() < dodgeOdds(k) + 0.2) { A.jinkUntil = t + 0.5 + r() * 0.6; A.jinkDir = [r() < 0.5 ? -1 : 1, r() * 2 - 1] }
		if (t < (A.jinkUntil || 0)) { c.pitch = clamp(c.pitch + A.jinkDir[0], -1, 1); c.yaw = clamp(c.yaw + A.jinkDir[1] * 0.5, -1, 1) }
		const av = sense && sense.avoid && steerClear(s, sense.avoid); if (av) { c.pitch = av.pitch; c.yaw = av.yaw }
		return {pitch: c.pitch, yaw: c.yaw, roll: c.roll, throttle: 1, fire: false};
	}
	if (A.mode == 'attack' && target) {
		const g0 = me.cs.load.guns.find(g => !WEAPONS[g.kind].homing) || {kind: 'pulse', mount: 'fixed'}, W = WEAPONS[g0.kind], aim = lead(s.p, s.v, target.p, target.v, W.hitscan ? 0 : W.speed, target.a).slice(), dist = len(sub(target.p, s.p));
		/* a less skilled pilot's aim wanders round the lead point (a new offset every second or so). (0.7.8: on a copy:
		   lead() can hand back the target's own position, which the wander used to move, the player's ship included) */
		if (k < 1) { if (!A.wander || t > A.wander.until) A.wander = {d: [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], until: t + 0.8 + r() * 0.6}; const w = (1 - k) * SKILL.wander * dist; aim[0] += A.wander.d[0] * w; aim[1] += A.wander.d[1] * w; aim[2] += A.wander.d[2] * w }
		let c = steer(s, aim);
		/* (0.7.8, war) nose held off the target too long at close range: extend, then turn back for a pass */
		/* (0.7.8, war) a heavy ship (M's Halberd and up) doesn't dogfight: it closes to about 1.4 km, slows, and turns
		   in place to keep its guns on the target */
		const heavy = war && s.radius >= WAR.heavy;
		if (war && !heavy) {
			if (A.ext && (dist > WAR.out || t > A.ext)) A.ext = 0;
			/* one of a circling pair breaks away (each its own patience, and not while its target is breaking away): the
			   other then has it ahead, going away, and fires at it as it goes */
			if (A.patience == null) A.patience = WAR.stuck * (0.7 + 0.6 * r());
			if (!A.ext) { A.stuckT = c.off > WAR.stuckOff && dist < WAR.near && !target.ext ? (A.stuckT || 0) + (t - (A.lastT == null ? t : A.lastT)) : 0; if (A.stuckT > A.patience) { A.ext = t + WAR.maxOut; A.stuckT = 0; A.patience = null } }
			A.lastT = t;
			if (A.ext) { const away = norm(sub(s.p, target.p)), out = add(s.p, mul(norm(add(away, mul(Fl.forward(s), 0.6))), 2000)), ce = steer(s, out);
				return {pitch: ce.pitch, yaw: ce.yaw, roll: ce.roll, throttle: 1, fire: false} }
		}
		/* too close: break off past them, then come round */
		if (dist < (heavy ? s.radius * 1.5 + (target.r || 0) + 100 : war ? WAR.closest + (target.r || 0) : 350)) { A.breakUntil = t + (war ? 1.5 : 2.5) }
		if (t < (A.breakUntil || 0)) { const out = add(s.p, add(mul(Fl.forward(s), 2000), mul(Fl.toWorld(s.q, [0, 1, 0]), 800))); c = steer(s, out) }
		/* (0.7.8) a dodge: guns on it, noticed; held off while a good pilot has its own shot */
		const cone0 = (g0.mount == 'gimbal' ? COMBAT.gimbalDeg : 2) * Math.PI / 180;
		if (noticed && light && t >= (A.jinkUntil || 0) && t >= (A.dodgeNext || 0)) {
			const pressing = k >= 1 && c.off < cone0 * 2 && dist < W.range && me.cs.shield > me.cs.shieldMax * PILOT.hold && thr.n < 2;
			A.dodgeNext = t + 0.6 + r() * 0.8;
			if (!pressing && r() < dodgeOdds(k)) { A.jinkUntil = t + 0.5 + r() * 0.6; A.jinkDir = [r() < 0.5 ? -1 : 1, r() * 2 - 1] }
		}
		if (t < (A.jinkUntil || 0)) { c.pitch = clamp(c.pitch + A.jinkDir[0], -1, 1); c.yaw = clamp(c.yaw + A.jinkDir[1] * 0.5, -1, 1) }
		/* (0.7.8) another ship in the way: round it */
		const av = sense && sense.avoid && steerClear(s, sense.avoid); if (av) { c.pitch = av.pitch; c.yaw = av.yaw; c.off = Math.max(c.off, 1) }
		/* far: close at full speed; near: match the target's speed, plus a little to hold about 600 m, so the turn
		   circle stays tight enough to keep the nose on it */
		const vmax = (s.spec && s.spec.vmax) || 300, want = len(target.v) + (dist - 600) * 0.25;
		let throttle = heavy ? clamp((dist - WAR.standoff) * 0.15 / vmax, 0.02, 1) : dist > 2500 ? 1 : clamp(want / vmax, war ? WAR.minSpeed : 0.08, 1);   /* (0.7.8: no crawl in a war fight) */
		/* (0.7.8) a good pilot in a close turning fight: off the throttle, to turn inside its target */
		if (sense && light && k >= 1 && c.off > PILOT.cornerOff && dist < PILOT.cornerNear && !(t < (A.jinkUntil || 0))) throttle = Math.min(throttle, PILOT.corner);
		/* (a gimballed gun fires once the target is inside its circle; a fixed one once the nose is within 2°) */
		const cone = (g0.mount == 'gimbal' ? COMBAT.gimbalDeg : 2) * Math.PI / 180 * (k > 1 ? 1 + (k - 1) * SKILL.cone : 1), sight = war && target.r ? Math.atan2(target.r * (target.r * 2 >= HULLSHAPE.min ? 0.3 : 0.8), dist) : 0;   /* (a big hull is about 0.3 of its half-length across, seen from anywhere) */
		const fire = c.off < Math.max(cone, sight) && dist < W.range && t >= (A.breakUntil || 0);
		return {pitch: c.pitch, yaw: c.yaw, roll: c.roll, throttle, fire, missile: dist < WEAPONS.missile.range && dist > 800};
	}
	if (A.mode == 'hold') return {pitch: 0, yaw: 0, roll: 0.05, throttle: 0, fire: !!target && me.cs.load.turrets};
	/* patrol, trade, or nothing to fight: fly towards home, slowing near it, and circle */
	if (!home) return {pitch: 0, yaw: 0, roll: 0, throttle: 0.4, fire: false};
	const d = len(sub(home, s.p)), around = d < 1500 ? add(home, mul(Fl.toWorld(s.q, [1, 0, 0]), 3000)) : home, c = steer(s, around, 0.6);
	return {pitch: c.pitch, yaw: c.yaw, roll: c.roll, throttle: A.mode == 'trade' ? 0.8 : d > 3000 ? 0.7 : 0.35, fire: false};
}

/* ---------- between flights: what a ship carries over (hull as a share, ammunition), and restocking ---------- */
function keep(cs) { return {hull: +(cs.hull / cs.hullMax).toFixed(4), ammo: cs.load.guns.map(g => g.ammo), missiles: cs.load.missiles, flares: cs.load.flares} }
function restore(cs, k) {
	if (!k) return cs;
	if (typeof k.hull == 'number') cs.hull = Math.max(1, Math.min(1, k.hull) * cs.hullMax);
	if (Array.isArray(k.ammo)) cs.load.guns.forEach((g, i) => { if (g.ammo != null && typeof k.ammo[i] == 'number') g.ammo = Math.max(0, Math.min(WEAPONS[g.kind].ammo, k.ammo[i])) });
	if (typeof k.missiles == 'number') cs.load.missiles = Math.max(0, Math.min(cs.load.missiles, k.missiles));
	if (typeof k.flares == 'number') cs.load.flares = Math.max(0, Math.min(COMBAT.flares, k.flares));
	return cs;
}
/* munitions to fill up, in tonnes: 150 mass-driver slugs a tonne, gatling rounds 1,500 (light) to 800 (heavy) a tonne, a
   torpedo a tonne, a missile a quarter, a flare 1/20 */
function missing(ship, k) {
	const full = loadout(ship), cur = k || {};
	let t = 0;
	full.guns.forEach((g, i) => { if (g.ammo != null) { const have = cur.ammo && typeof cur.ammo[i] == 'number' ? cur.ammo[i] : g.ammo; t += (g.ammo - have) / (WEAPONS[g.kind].perTon || 150) } });
	t += (full.missiles - (cur.missiles != null ? cur.missiles : full.missiles)) * 0.25 + (full.flares - (cur.flares != null ? cur.flares : full.flares)) * 0.05;
	return Math.max(0, t);
}
function refill(ship, k) { const full = loadout(ship); return {hull: k && typeof k.hull == 'number' ? k.hull : 1, ammo: full.guns.map(g => g.ammo), missiles: full.missiles, flares: full.flares} }

/* (0.8.2) spin a ship's gatlings up at once (for tests and duels that start mid-fight) */
function spinUp(cs, t) { for (const g of cs.load.guns) if (isGatling(g.kind)) { g.askAt = t; g.spoolFrom = t - GATLING.spool - 1e-6 } return cs }
const RiftCombat = {WORKED, hitChance, bears, fireWorked, CRASH, crashShare, crash, SUB, subPoint, spinUp, GATLING, isGatling, spinOf, TURRETED, TURRET, FACE, turretAim, fireTurrets, hasTurrets, inArc, HULLSHAPE, hullRay, WAR, PILOT, SENSE, senseOf, dodgeOdds, reactOf, disarmed, steerClear, heatWise, warFit, SKILL, shotHeat, mounts, muzzle, CONVERGE, groupOf, GIMBALLED, gunOf, gimbalFor, track, aimOf, railStep, railReady, heatK, GROUND, groundKeep, keep, restore, missing, refill, WEAPONS, COMBAT, loadout, state, damage, tick, lead, fire, updateLock, launch, flare, stepProjectiles, steer, think, v: {add, sub, mul, dot, len, norm}};
if (isNode) module.exports = RiftCombat; else root.RiftCombat = RiftCombat;
})(typeof window != 'undefined' ? window : this);
