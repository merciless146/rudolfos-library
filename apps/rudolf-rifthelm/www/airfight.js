/* ===== Rifthelm: flying over a Flashpoint battle that people fight (docs/plan-flashpoint-stage-d.md Part D8, its second and last parts) =====
   Up to eight pilots, four a side, join a Flashpoint room by its code, on seats of its second layer (net.js, flashpoint/fp-room.js pilot()), and
   fly the assault in orbit over its battle, beside the computer's pilots of either side. Its own page (?orbit), as duels are: a ship lent for it, and
   nothing of anybody's saved game is read into it but the pilot's name, nor written. This is what play.js needs for it, the model only:
   - Which assault it is (assault()): the battle's brief names the war, the system and the world, and the galaxy is the same in every game.
   - Below (below()): the ground battle as its host tells it, four times a second, in place of the computer's (orbit.js groundStep): who holds
     the cannon, its pulses, both hulls, the orbit's control. That game decides all of these; nothing done up here changes them by itself.
   - Above: one pilot's game runs the fight (the lead, net.js), as a wing's host does its system, and the others are its wing: the same
     messages (wing.js), over the orbit's own line (link()). Seats there: the lead 0, the others 1 to 8 by their place (seatOf).
   - Pilot against pilot: the lead decides. A hit on a pilot is claimed by the shooter's game, looked at by the lead's (claims(): a gun that ship
     has, no more than it can fire, near enough and in front of it) and told to the one hit. The lead keeps its own account of every pilot's
     ship (account()): one that should be lost, whatever its own game says, is lost for everyone, and hits nobody, for as long as a new one takes.
   - Runs for the ground (RUN, gate(), lined(), pick()): a run the squads ask for has a place in the orbit, between the fight and the ground.
     Whoever flies there and holds their nose on the battlefield for a moment has flown it; the lead looks at that too (flew()).
   - What the lead reports (sum()): counts of what each side has lost since its game took the orbit over (fp-air.js says what they are worth).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
/* Flashpoint's version, which its rooms go by: counted and written as flashpoint.js's is (tools/release.py) */
const BUILD = {name: 'Rifthelm: Flashpoint', version: '0.39.0'};
const As = isNode ? require('./assaults.js') : root.RiftAssaults, F = isNode ? require('./factions.js') : root.RiftFactions, C = isNode ? require('./combat.js') : root.RiftCombat, Du = isNode ? require('./duel.js') : root.RiftDuel, M = isNode ? require('./modules.js') : root.RiftModules;
/* what of Flashpoint a pilot's end of a room is made of, in the order it loads: only this page asks for it */
const FILES = ['fp-arms', 'fp-damage', 'fp-gear', 'fp-trade', 'fp-field', 'fp-road', 'fp-halls', 'fp-tdm', 'fp-bulwark', 'fp-dread', 'fp-raid', 'fp-orbit', 'fp-strike', 'fp-battle', 'fp-net', 'fp-air', 'fp-room'].map(f => 'flashpoint/' + f + '.js');
/* *start* values. FIRST: the orbit's first seat; back: s until a lost ship is replaced; edge, far: m from the fight's middle, warned and
   brought back; dock: m from one's own capital ship, slow: m/s, for: s there to be repaired and rearmed, calm: s since the last hit */
const AF = {FIRST: 16, seats: 9, back: 8, edge: 28000, far: 40000, dock: 1200, slow: 60, for: 4, calm: 6, climb: 5.5, heard: 4};
/* *start* values of a run: low: m below the fight's middle; off: m to the sides of it; ring: m to its mark, cone: degrees from the battlefield's middle, hold: s
   so; slack: what the lead allows for a line's delay (times ring and cone); again: s after which a run said to be flown and still asked for is offered again */
const RUN = {low: 6000, off: 2600, ring: 700, cone: 10, hold: 2.5, slack: 2.2, again: 5};
const num = v => typeof v == 'number' && isFinite(v), other = s => s == 'att' ? 'def' : 'att';

/* ---------- which assault ---------- */
/* b: the battle's brief (fp-room.js brief()). Returns {a (as assaults.js keeps one), of: {A, B}: which side of it each of the battle's is},
   or null: no war this galaxy knows */
function assault(b) {
	if (!b || !b.star || !b.world || !b.side || !b.foe || b.side == b.foe) return null;
	const w = F.wars().find(w => [w.a, w.b].includes(b.side) && [w.a, w.b].includes(b.foe) && w.systems.some(s => s.id == b.star)); if (!w) return null;
	const a = As.clean({id: 'air-' + (b.seed >>> 0).toString(36), war: w.id, system: b.star, from: Math.floor(num(b.day) ? b.day : 0), days: As.AS.days, attacker: b.attack ? b.side : b.foe, world: b.world});
	return a && {a, of: b.attack ? {A: 'att', B: 'def'} : {A: 'def', B: 'att'}} }

/* ---------- below ---------- */
/* the ground battle as V.G has it (orbit.js ground(), as far as the fight and the picture need it), before a word of it was heard */
const quiet = () => ({t: 0, held: null, pulses: [], at: null});
/* a word of the ground (g: fp-air.js heard()) into the fight V: {h, c, G}, of: assault()'s. Returns what is new: [{e: 'taken' | 'lost' |
   'shot' | 'call', side, kind}] */
function below(V, g, of) {
	const G = V.G, out = [], first = G.at == null, side = s => s ? of[s] : null; G.at = g.t;
	V.h = of.A == 'att' ? [g.hull.A, g.hull.B] : [g.hull.B, g.hull.A]; V.c = (of.A == 'att' ? 1 : -1) * g.c + 0;
	if (first || Math.abs(G.t - g.t) > 0.6) { const by = g.t - G.t; for (const q of G.pulses) q.t0 += by; G.t = g.t } else G.t += (g.t - G.t) * 0.2;
	const held = side(g.held); if (held != G.held) { if (!first) out.push(held ? {e: 'taken', side: held} : {e: 'lost', side: G.held}); G.held = held }
	for (const q of g.pulses) { const s = of[q.side], t0 = G.t - q.age; if (q.age > AF.climb || G.pulses.some(p => p.side == s && Math.abs(p.t0 - t0) < 3)) continue; G.pulses.push({side: s, t0}); if (!first) out.push({e: 'shot', side: s}) }
	/* what the squads have called, and when each is due */
	const had = G.calls || []; G.calls = g.marks.map(m => ({id: m.kind + m.n + m.side, kind: m.kind, side: of[m.side], at: G.t + m.left}));
	for (const m of G.calls) if (!first && !had.some(x => x.id == m.id)) out.push({e: 'call', side: m.side, kind: m.kind});
	return out }
/* dt on: the pulses that land now ([side]); what has landed is gone a second later */
function fall(G, dt) { G.t += dt; const out = []; for (const q of G.pulses) if (!q.landed && G.t >= q.t0 + AF.climb) { q.landed = true; out.push(q.side) } G.pulses = G.pulses.filter(q => G.t - q.t0 < AF.climb + 1); return out }

/* ---------- the seats, and the line between the pilots' games ---------- */
const seatOf = (id, lead) => id == lead ? 0 : id - AF.FIRST + 1, idOf = (seat, lead) => seat == 0 ? lead : seat + AF.FIRST - 1;
/* what a wing's messages go over: P (fp-room.js pilot()); me, lead: seats of the room. As net.js room() to the wing's part of play.js */
function link(P, me, lead) {
	return {role: me === lead ? 'host' : 'guest', id: seatOf(me, lead), lead, state: 'ready', ended: null, members: new Map(), air: true, tick() {}, leave() {}, send: m => P.air(m), sendTo: (seat, m) => P.airTo(idOf(seat, lead), m)} }
/* what is heard on it: a follower's own ship by the lead, the fight by the others. Nothing else of a wing's belongs here (its markets, missions,
   systems, jumps) */
const heard = (role, m) => !!m && typeof m == 'object' && (role == 'host' ? m.k == 'in' : ['st', 'kill'].includes(m.k));

/* ---------- the report ---------- */
/* what each side has lost while this game ran the orbit: [fighters, escorts, a shield generator put out, turrets put out], and how much of each
   capital ship's hull people's guns took */
const count = () => ({lost: {att: [0, 0, 0, 0], def: [0, 0, 0, 0]}, hull: {att: 0, def: 0}, runs: []});
const kindOf = size => size == 'L' || size == 'XL' ? 1 : 0;
/* as fp-room.js report() takes it. shown: {att, def}: whose shields are down now */
function sum(K, of, fly, shown) { const o = {fly, lost: {}, hull: {}, stripped: {}}; for (const s of ['A', 'B']) { const q = of[s]; o.lost[s] = K.lost[q].slice(); o.hull[s] = Math.min(1, K.hull[q]); o.stripped[s] = !!shown[q] } o.runs = K.runs.slice(-8); return o }

/* ---------- pilot against pilot ---------- */
/* the lent ship by its name: as every pilot's game builds it (duel.js). null: not one of them */
const lent = {}, shipOf = id => !Du.ROSTER.some(r => r.id == id) ? null : lent[id] || (lent[id] = Du.build(id).ship);
/* *start* values. over: how much faster than its guns fire a pilot's hits may come in, burst: s of them at once (a line that stalled); far, near: m added to
   a gun's reach, and within which its nose does not matter; nose: degrees; slack: the share of the damage the lead's account counts, wait: s a ship
   it holds for lost may still be said to fly */
const PVP = {over: 1.3, burst: 3, far: 500, near: 600, nose: 70, slack: 0.85, wait: 1.5, credit: 12};
/* what one pilot's guns may do: kinds: {kind: the most of one hit}, rate: damage a second, shots: hits a second at the most, missiles: how many it carries */
function guns(ship) { const k = {}, L = C.loadout(ship); let rate = 0, shots = 0; for (const g of L.guns) { const W = C.WEAPONS[g.kind], one = W.dmg * (ship.dmgK || 1) * (g.k || 1); k[g.kind] = Math.max(k[g.kind] || 0, one); const per = W.charge ? 1 / (W.minCharge * W.charge + 1 / W.rate) : W.rate; shots += per; rate += one * (W.charge ? 1 / (W.charge + 1 / W.rate) : W.rate) } if (L.missiles) k.missile = C.WEAPONS.missile.dmg * (ship.dmgK || 1); return {kinds: k, rate, shots, missiles: L.missiles} }
/* the lead's looking at hits claimed by a pilot whose ship is `model`: returns ok(e, from {p, f}, at, t): e {dmg, kind}, from: where their ship is and faces, at: where what they hit is */
function claims(model) {
	const ship = shipOf(model), G = ship ? guns(ship) : {kinds: {}, rate: 0, shots: 0, missiles: 0}; let left = G.rate * PVP.burst, n0 = G.shots * PVP.burst, msl = G.missiles, was = null;
	return (e, from, at, t) => { const most = G.kinds[e.kind], W = C.WEAPONS[e.kind]; if (!most || !W || !(e.dmg > 0) || e.dmg > most * 1.05) return false;
		const dt = was == null ? 0 : Math.max(0, t - was); was = t; left = Math.min(G.rate * PVP.burst, left + dt * G.rate * PVP.over); n0 = Math.min(G.shots * PVP.burst, n0 + dt * G.shots * PVP.over); msl = Math.min(G.missiles, msl + dt * G.missiles / 40);
		const d = at.map((x, i) => x - from.p[i]), n = Math.hypot(...d); if (n > W.range + PVP.far) return false;
		if (!W.homing && n > PVP.near && (d[0] * from.f[0] + d[1] * from.f[1] + d[2] * from.f[2]) / n < Math.cos(PVP.nose * Math.PI / 180)) return false;
		if (e.kind == 'missile') { if (msl < 1) return false; msl--; return true } if (left < e.dmg || n0 < 1) return false; left -= e.dmg; n0--; return true } }
/* what happened between pilots since the lead's last state, which carries it (as `pv`), so that however much is hit the relay is sent no more messages:
   h: [[seat hit, kind, damage]], f: [seats that let a flare go], k: [[seat that did it, seat shot down]] */
function news() { let h = new Map(), f = new Set(), k = []; return {
	hit(seat, kind, dmg) { const i = seat + '|' + kind; h.set(i, (h.get(i) || 0) + dmg) }, flare(seat) { f.add(seat) }, kill(by, seat) { if (k.length < 16) k.push([by, seat]) },
	take() { if (!h.size && !f.size && !k.length) return null; const o = {h: [...h].slice(0, 32).map(([i, d]) => { const [s, kind] = i.split('|'); return [+s, kind, Math.round(d * 100) / 100] }), f: [...f], k}; h = new Map(); f = new Set(); k = []; return o } } }
/* ...as another pilot's game hears it */
function newsIn(o) { const L = (a, f) => (Array.isArray(a) ? a.slice(0, 32) : []).filter(f), seat = s => Number.isInteger(s) && s >= 0 && s < AF.seats; if (!o || typeof o != 'object') return {h: [], f: [], k: []};
	return {h: L(o.h, q => Array.isArray(q) && seat(q[0]) && typeof q[1] == 'string' && Object.prototype.hasOwnProperty.call(C.WEAPONS, q[1]) && num(q[2]) && q[2] > 0 && q[2] < 5000), f: L(o.f, seat), k: L(o.k, q => Array.isArray(q) && seat(q[0]) && seat(q[1]))} }
/* the lead's own account of a pilot's ship: hit(dmg, kind, t): it was hit; said(dead, t): what its own game says of it; step(t, dt); whole(): repaired.
   out(t): is it to be held for lost, though its own game says it flies */
function account(model) {
	const ship = shipOf(model) || Du.build(Du.ROSTER[0].id).ship, make = () => C.state(ship, M.fit(ship)); let cs = make(), dead = null, away = null, held = null;
	const A = {ship, model, get cs() { return cs }, by: null, whole() { if (!cs.dead) { const h = cs.lastHit; cs = make(); cs.lastHit = h } },
		hit(dmg, kind, t, by) { if (away != null || cs.dead) return; C.damage(cs, dmg * PVP.slack, kind, t); if (by != null) A.by = {seat: by, t}; if (cs.dead) dead = t },
		/* returns true once, when it is lost: as its own game says, or as it should have said */
		said(gone, t) { if (gone) { const first = away == null && held == null; away = t; held = null; cs = make(); dead = null; return first } if (away != null) { away = null; cs = make(); dead = null }
			if (dead != null && held == null && t - dead > PVP.wait) { held = t; return true } if (held != null && t - held > AF.back) { held = null; dead = null; cs = make() } return false },
		step(t, dt) { C.tick(cs, t, dt) }, out: () => held != null,
		/* who shot it down: whoever hit it last, if that was lately */
		killer: t => A.by && t - A.by.t < PVP.credit ? A.by.seat : null };
	return A }

/* ---------- a run for the ground ---------- */
/* where it is flown from, in the fight's own axes (orbit.js placeAt): under the fight, somewhat to its side's half, elsewhere for each */
const gate = (side, n) => { const a = n * 2.399963, sg = side == 'att' ? -1 : 1; return [sg * RUN.off * (0.35 + 0.35 * Math.cos(a)), -RUN.low, RUN.off * Math.sin(a)] };
/* how a ship at p facing f stands to it: {d (m from the mark), a (degrees its nose is off the battlefield), in, on}. site: the battlefield, k: slack */
function lined(p, f, at, site, k) { const d = Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]), g = site.map((x, i) => x - p[i]), n = Math.hypot(...g) || 1, a = Math.acos(Math.max(-1, Math.min(1, (g[0] * f[0] + g[1] * f[1] + g[2] * f[2]) / n))) * 180 / Math.PI; return {d, a, in: d < RUN.ring * (k || 1), on: a < RUN.cone * (k || 1)} }
/* the lead's word on one flown by another: their ship is there, and faces the ground */
const flew = (p, f, at, site) => { const q = lined(p, f, at, site, RUN.slack); return q.in && q.on };
/* the one to fly now: of those asked by my side and not flown a moment ago, the one there is least time for. done: {number: when} */
const pick = (asks, mine, done, t) => (asks || []).filter(q => q.side == mine && !(t - (done[q.n] == null ? -1e9 : done[q.n]) < RUN.again)).sort((a, b) => (a.left == null ? 1e3 : a.left) - (b.left == null ? 1e3 : b.left))[0] || null;

/* where a pilot begins, or begins again: behind their own capital ship, in the fight's own axes (orbit.js placeAt). i: which of them */
const start = (side, i, sep) => { const sg = side == 'att' ? -1 : 1; return [sg * (sep / 2 + 500), 420, ((i % 4) - 1.5) * 160] };
const RiftAirFight = {BUILD, FILES, AF, RUN, PVP, shipOf, guns, claims, account, news, newsIn, gate, lined, flew, pick, assault, quiet, below, fall, seatOf, idOf, link, heard, count, kindOf, sum, start, other};
if (isNode) module.exports = RiftAirFight; else root.RiftAirFight = RiftAirFight;
})(typeof window != 'undefined' ? window : globalThis);
