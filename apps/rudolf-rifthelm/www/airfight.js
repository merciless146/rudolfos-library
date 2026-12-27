/* ===== Rifthelm: flying over a Flashpoint battle that people fight (docs/plan-flashpoint-stage-d.md Part D8, its second part) =====
   Up to four pilots join a Flashpoint room by its code, on seats of its second layer (net.js, flashpoint/fp-room.js pilot()), and fly the
   assault in orbit over its battle on one side, against the computer's pilots. Its own page (?orbit), as duels are: a ship lent for it, and
   nothing of anybody's saved game is read into it but the pilot's name, nor written. This is what play.js needs for it, the model only:
   - Which assault it is (assault()): the battle's brief names the war, the system and the world, and the galaxy is the same in every game.
   - Below (below()): the ground battle as its host tells it, four times a second, in place of the computer's (orbit.js groundStep): who holds
     the cannon, its pulses, both hulls, the orbit's control. That game decides all of these; nothing done up here changes them by itself.
   - Above: one pilot's game runs the fight (the lead, net.js), as a wing's host does its system, and the others are its wing: the same
     messages (wing.js), over the orbit's own line (link()). Seats there: the lead 0, the others 1 to 8 by their place (seatOf).
   - What the lead reports (sum()): counts of what each side has lost since its game took the orbit over (fp-air.js says what they are worth).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
/* Flashpoint's version, which its rooms go by: counted and written as flashpoint.js's is (tools/release.py) */
const BUILD = {name: 'Rifthelm: Flashpoint', version: '0.39.0'};
const As = isNode ? require('./assaults.js') : root.RiftAssaults, F = isNode ? require('./factions.js') : root.RiftFactions;
/* what of Flashpoint a pilot's end of a room is made of, in the order it loads: only this page asks for it */
const FILES = ['fp-arms', 'fp-damage', 'fp-gear', 'fp-trade', 'fp-field', 'fp-road', 'fp-halls', 'fp-tdm', 'fp-bulwark', 'fp-dread', 'fp-raid', 'fp-orbit', 'fp-strike', 'fp-battle', 'fp-net', 'fp-air', 'fp-room'].map(f => 'flashpoint/' + f + '.js');
/* *start* values. FIRST: the orbit's first seat; back: s until a lost ship is replaced; edge, far: m from the fight's middle, warned and
   brought back; dock: m from one's own capital ship, slow: m/s, for: s there to be repaired and rearmed, calm: s since the last hit */
const AF = {FIRST: 16, seats: 9, back: 8, edge: 28000, far: 40000, dock: 1200, slow: 60, for: 4, calm: 6, climb: 5.5, heard: 4};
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
const heard = (role, m) => !!m && typeof m == 'object' && (role == 'host' ? m.k == 'in' : ['st', 'hit', 'kill'].includes(m.k));

/* ---------- the report ---------- */
/* what each side has lost while this game ran the orbit: [fighters, escorts, a shield generator put out, turrets put out], and how much of each
   capital ship's hull people's guns took */
const count = () => ({lost: {att: [0, 0, 0, 0], def: [0, 0, 0, 0]}, hull: {att: 0, def: 0}});
const kindOf = size => size == 'L' || size == 'XL' ? 1 : 0;
/* as fp-room.js report() takes it. shown: {att, def}: whose shields are down now */
function sum(K, of, fly, shown) { const o = {fly, lost: {}, hull: {}, stripped: {}}; for (const s of ['A', 'B']) { const q = of[s]; o.lost[s] = K.lost[q].slice(); o.hull[s] = Math.min(1, K.hull[q]); o.stripped[s] = !!shown[q] } return o }

/* where a pilot begins, or begins again: behind their own capital ship, in the fight's own axes (orbit.js placeAt). i: which of them */
const start = (side, i, sep) => { const sg = side == 'att' ? -1 : 1; return [sg * (sep / 2 + 500), 420, ((i % 4) - 1.5) * 160] };
const RiftAirFight = {BUILD, FILES, AF, assault, quiet, below, fall, seatOf, idOf, link, heard, count, kindOf, sum, start, other};
if (isNode) module.exports = RiftAirFight; else root.RiftAirFight = RiftAirFight;
})(typeof window != 'undefined' ? window : globalThis);
