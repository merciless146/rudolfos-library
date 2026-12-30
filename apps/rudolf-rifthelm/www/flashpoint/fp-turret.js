/* ===== Rifthelm: Flashpoint: turrets to take or destroy (docs/plan-flashpoint.md Part 3, item 4; Stage D, Part D10) =====
   Two bunkers of Frostgate Crag, one on each side's half and each the other's mirror (fp-field.js GUNS), have a gun turret on the roof, as
   Rifthelm's forward bases do. King of the hill's alone: Dreadnought's convoy has its own, Bulwark its sentries.
   - At the start both stand idle, nobody's. Whoever holds Use beside the bunker (NEAR m from its walls) for TAKE s makes it their side's; the
     enemy's takes twice as long. It waits while one of the other side stands as near.
   - Held, it turns to the nearest enemy it can see within its reach (less in bad weather or the dark, and never one cloaked) and fires. What it
     shoots with is the Dreadnought's flank turret (fp-dread.js TURRET), as weighed there. What it brings down is counted for whoever took it.
   - It is hit by whatever meets it: shots, slugs, beams, blasts, orbital strikes and strafing runs, as armour is (fp-arms.js FAM), HP of it. At nothing it
     is a wreck, and stays one. Its own side's fire does it no harm. Rockets lock on to it (fp-lock.js).
   - The bots take none, and leave one that is nobody's alone, so a battle of bots goes as it did, step for step. One that is the enemy's they fire
     at when they see no soldier to fire at.
   S.guns, told to everyone (fp-net.js TOP): {id, i, x, y (its pivot), z, yaw, held, by, hp, max, state ('alive', 'wrecked'), p (0 to 1: being
   taken), to (by which side), firedAt, hitAt}. A guest's copy (S.ghost) hurts none. All are starting numbers: the plan gives none.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Dr = () => isNode ? require('./fp-dread.js') : root.RiftFpDread, Ar = isNode ? require('./fp-arms.js') : root.RiftFpArms, Fd = isNode ? require('./fp-field.js') : root.RiftFpField;
const DT = 1 / 30, TAKE = 3, NEAR = 1.6, HP = 500, UP = 0.95 /* the pivot over the roof */, R = 0.6, TURN = 2.2 /* rad/s */, LOOK = 0.3, SIDEWAYS = 0.12 /* how nearly it must point at what it fires at */;
const EYE = 1.25;   /* (a standing soldier's chest over their feet, fp-battle.js chestH: a bot aims there) */
function begin(S, api) { const G = S.F.GUNS; S.guns = null; if (S.mode != 'koth' || !G) return;
	S.guns = G.map((q, i) => ({id: 'T' + i, i, x: q.x, y: q.y + UP, z: q.z, yaw: q.z > 0 ? Math.PI : 0, held: null, by: null, hp: HP, max: HP, state: 'alive', p: 0, to: null, firedAt: -9, hitAt: -9, seekAt: -9, waitTill: 0, target: null}));
	S.Rg = Fd.rng((S.seed0 || 0) ^ 0x7a22e7);
	/* each as a bot takes aim at it: like a soldier, standing so that their chest is its middle */
	S.gunAt = S.guns.map(g => ({gun: g.i, id: g.id, x: g.x, y: g.y - EYE, z: g.z, vx: 0, vy: 0, vz: 0, crouch: false, phase: 0, get state() { return g.state == 'alive' && g.held ? 'alive' : 'dead' }, get firedAt() { return g.firedAt }})) }
const beside = (S, g, u) => { const q = S.F.GUNS && S.F.GUNS[g.i]; return !!q && Math.abs(u.y - S.F.groundAt(u.x, u.z)) < 1.5 && S.F.inBox(q.of, u.x, u.z, NEAR) };
/* the turret a soldier could take where they stand, or null */
const near = (S, u) => u.state != 'alive' || !S.guns ? null : S.guns.find(g => g.state == 'alive' && g.held != u.side && beside(S, g, u)) || null;
/* may this fire hurt it: the other side's; one that is nobody's only by a person's */
const open = (S, g, side, from) => g.state == 'alive' && g.held != side && (!!g.held || S.seats.includes(from));
function hurt(S, g, dmg, w, by, api) { if (S.ghost || S.over || g.state != 'alive') return; const K = w && Ar.ARMS[w] && Ar.FAM[Ar.ARMS[w].fam]; g.hp -= dmg * (K ? K.hp : 1); if (g.hitAt != S.t || g.hitBy != by) api.ev(S, 'hit', {id: g.id, by, head: false}); g.hitAt = S.t; g.hitBy = by;   /* (a shell's pellets: told once) */
	if (g.hp > 0) return; g.hp = 0; g.state = 'wrecked'; g.p = 0; g.to = null; const was = g.held; S.hits.push({x: g.x, y: g.y, z: g.z, t0: S.t, big: true}); api.ev(S, 'boom', {x: g.x, y: g.y, z: g.z, what: 'turret'});
	if (was) { api.say(S, was, 'gundown'); api.say(S, was == 'A' ? 'B' : 'A', 'gunkill') } }
/* the first turret on a line from o along d (unit) nearer than `far`: {g, t}, or null. One's own side's is shot past */
function onLine(S, side, from, o, d, far, rayHits) { let best = null; for (const g of S.guns || []) { if (g.state != 'alive' || g.held == side) continue; const t = rayHits(o, d, [g.x, g.y - 0.35, g.z], [g.x, g.y + 0.2, g.z], R); if (t != null && t < far) { far = t; best = {g, t} } } return best }
/* a shot of `from`'s that met it */
const shot = (S, g, side, from, dmg, w, api) => { if (open(S, g, side, from)) hurt(S, g, dmg, w, from, api) };
/* a bot's shot that was to land on it (its id) */
function landed(S, id, b, api) { const g = (S.guns || []).find(q => q.id == id); if (g) shot(S, g, b.side, b.from, b.dmg, b.w, api) }
/* a blast: as a soldier has it, less with distance */
function blast(S, x, y, z, radius, dmg, from, side, api) { for (const g of S.guns || []) { const d = Math.max(0, Math.hypot(g.x - x, g.y - y, g.z - z) - R); if (d <= radius && !S.F.blocked(x, y + 0.3, z, g.x, g.y, g.z)) shot(S, g, side, from, dmg * (1 - d / radius * 0.7), null, api) } }
/* what falls from above: at(g) says how much of it lands on one (0: none) */
function above(S, side, from, at, api) { for (const g of S.guns || []) { const d = at(g); if (d > 0) shot(S, g, side, from, d, null, api) } }
/* what a bot of `side` with no soldier to fire at fires at instead: the nearest turret of the enemy's that it sees */
function forBot(S, u, reach, sees) { let best = null, bd = reach; for (const q of S.gunAt || []) { const g = S.guns[q.gun]; if (g.state != 'alive' || !g.held || g.held == u.side) continue; const d = Math.hypot(g.x - u.x, g.z - u.z); if (d < bd && sees(S, u, q)) { bd = d; best = q } } return best }
/* ---------- each step ---------- */
function tick(S, api) { if (!S.guns || S.over) return; for (const g of S.guns) if (g.state == 'alive') { taking(S, g, api); if (g.held) fire(S, g, api) } }
function taking(S, g, api) {
	const at = S.units.filter(u => u.state == 'alive' && !(u.phase > 0) && beside(S, g, u)), who = at.filter(u => !u.bot && u.using && u.side != g.held);
	if (!who.length) { g.p = Math.max(0, g.p - DT); if (!g.p) g.to = null; return }
	const u = who[0]; if (at.some(e => e.side != u.side)) return;
	if (g.to != u.side) { g.to = u.side; g.p = 0 } g.p += DT / (g.held ? TAKE * 2 : TAKE); if (g.p < 1 - 1e-6) return;
	const was = g.held; g.held = u.side; g.by = u.id; g.p = 0; g.to = null; g.target = null; g.waitTill = S.t + 0.5; for (const e of S.units) if (e.aim && e.aim.gun === g.i) e.aim = null;
	api.ev(S, 'guntaken', {id: u.id, x: g.x, z: g.z, side: u.side}); api.say(S, u.side, 'gunours'); api.say(S, u.side == 'A' ? 'B' : 'A', was ? 'gunlost' : 'gunfoe') }
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
function fire(S, g, api) {
	const T = Dr().TURRET, t = S.t, Q = S.Rg, up = e => e.side != g.held && e.state == 'alive' && !(e.phase > 0), clear = e => { const d = Math.hypot(e.x - g.x, e.z - g.z); return d < Math.min(T.reach, api.sight(S, e)) && !e.cloaked && !S.F.blocked(g.x, g.y, g.z, e.x, e.y + api.chest(e), e.z) ? d : null };
	if (t - g.seekAt >= LOOK) { g.seekAt = t; let best = null, bd = 1e9; for (const e of S.units) if (up(e)) { const d = clear(e); if (d != null && d < bd) { bd = d; best = e } } g.target = best }
	const e = g.target; if (!e || !up(e)) { g.target = null; return }
	const off = turn(Math.atan2(e.x - g.x, e.z - g.z) - g.yaw); g.yaw = turn(g.yaw + Math.max(-TURN * DT, Math.min(TURN * DT, off))); if (Math.abs(off) > SIDEWAYS || t < g.waitTill) return;
	const d = Math.hypot(e.x - g.x, e.z - g.z), hit = Q() < Math.max(0.12, 0.42 - d / T.reach * 0.3) * (e.crouch ? 0.7 : 1) * (Math.hypot(e.vx, e.vz) > 2 ? 0.7 : 1), x0 = g.x + Math.sin(g.yaw) * 1.7, z0 = g.z + Math.cos(g.yaw) * 1.7;
	let x1 = e.x + (hit ? 0 : (Q() - 0.5) * 3), y1 = e.y + (hit ? api.chest(e) : 0.2 + Q() * 2), z1 = e.z + (hit ? 0 : (Q() - 0.5) * 3); const b = S.F.blocked(x0, g.y, z0, x1, y1, z1); if (b) { x1 = b.x; y1 = b.y; z1 = b.z }
	const o = api.byId(S, g.by); g.waitTill = t + T.every; g.firedAt = t;
	S.bolts.push({side: g.held, x0, y0: g.y, z0, x1, y1, z1, t0: t, dur: Math.hypot(x1 - x0, z1 - z0) / 260, target: hit && !b ? e.id : null, head: false, from: null, by: o && o.side == g.held ? o.id : null, gun: g.i, dmg: T.dmg, w: null, k: 1}); api.ev(S, 'gunshot', {x: g.x, z: g.z}) }
const RiftFpTurret = {TAKE, NEAR, HP, UP, R, TURN, begin, near, beside, hurt, onLine, shot, landed, blast, above, forBot, tick};
if (isNode) module.exports = RiftFpTurret; else root.RiftFpTurret = RiftFpTurret;
})(typeof window != 'undefined' ? window : globalThis);
