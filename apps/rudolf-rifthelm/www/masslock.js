/* ===== Rifthelm: mass lock from ships and asteroids (0.7.8) =====
   A port's and a world's mass lock (scene.js) stop a jump outright. Ships and asteroids nearby add mass of their own:
   - each ship weighs by its class (XS 1, S 2, M 4, L 8, XL 16, a capital ship 40), an asteroid by its size (a 60 m
     one 1, a 240 m one 8);
   - each holds out to a reach that grows with its weight (about 2.5 km for a weight of 1, 5 km for 8, 8.5 km for a
     capital ship), counted from its surface, and weighs less the farther off you are;
   - the lock is the sum. Under 1, nothing. From 1, a jump or cruise charges more slowly: half again as long for each
     point over 1 (2.5 times as long at 4). At 10 and over, it can't charge at all.
   So a lone fighter barely slows you, a wing of heavy ships close by stops you, and so does a dense asteroid field.
   The ship's own wing doesn't count (their drives charge together); nor does the ship itself.
   (0.7.9) A big ship's drive pushes through more: the lock it feels is divided by the cube root of half its own
   weight (XS and S ships 1, M 1.26, L 1.59, XL 2, a capital ship 2.71). So an L ship shrugs off a lone escort's
   lock but not a crowd's.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const LOCK = {w: {XS: 1, S: 2, M: 4, L: 8, XL: 16, Capital: 40}, reach: 2500, rock: 60, slow: 1, block: 10, per: 0.5};
const weight = size => LOCK.w[size] || 2;
const rockWeight = r => Math.pow(r / LOCK.rock, 1.5);
const reachOf = w => LOCK.reach * Math.cbrt(w);
const pull = (w, gap) => { const R = reachOf(w); return gap >= R ? 0 : w * Math.pow(1 - Math.max(0, gap) / R, 2) };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* the lock at p. ships: [{p, size, radius, name}]; rocks: [{pos, radius}]. Returns {level, factor (how many times as
   long a charge takes), blocked, by (the heaviest pull: its name), ships, rocks (how many pull)} */
const resistOf = size => size ? Math.max(1, Math.cbrt(weight(size) / 2)) : 1;
function level(p, ships, rocks, selfSize) {
	let L = 0, top = null, tw = 0, ns = 0, nr = 0;
	for (const o of ships || []) { const c = pull(weight(o.size), dist(p, o.p) - (o.radius || 0)); if (c > 0) { L += c; ns++; if (c > tw) { tw = c; top = o.name } } }
	for (const k of rocks || []) { const c = pull(rockWeight(k.radius), dist(p, k.pos) - k.radius); if (c > 0) { L += c; nr++; if (c > tw) { tw = c; top = k.name || 'an asteroid' } } }
	const raw = L; L /= resistOf(selfSize);
	return {level: L, raw, factor: factor(L), blocked: L >= LOCK.block, by: top, ships: ns, rocks: nr};
}
const factor = L => L < LOCK.slow ? 1 : 1 + (L - LOCK.slow) * LOCK.per;
/* a refusal or a HUD line */
function why(lk) { if (lk.belt) return 'Mass locked by ' + lk.belt + ': no cruise or jump charges among its asteroids'; const what = [lk.ships ? lk.ships + (lk.ships == 1 ? ' ship' : ' ships') : '', lk.rocks ? lk.rocks + (lk.rocks == 1 ? ' asteroid' : ' asteroids') : ''].filter(Boolean).join(' and '); return 'Mass locked by ' + what + ' nearby' + (lk.by ? ' (the heaviest: ' + lk.by + ')' : '') }
/* (the owner's notes, 2026-12-30: "Asteroids & planetary rings cause masslock for all ship classes"; asked how hard: "Full stop":
   no cruise or jump can charge inside a field or a ring, for any class. Fly clear first.) A lock made whole by a field or a
   ring the ship is in: blocked whatever its size, and named */
const belt = (lk, name) => Object.assign({}, lk, {level: Math.max(lk.level, LOCK.block), factor: factor(Math.max(lk.level, LOCK.block)), blocked: true, belt: name});
const RiftMassLock = {belt, resistOf, LOCK, weight, rockWeight, reachOf, pull, level, factor, why};
if (isNode) module.exports = RiftMassLock; else root.RiftMassLock = RiftMassLock;
})(typeof window != 'undefined' ? window : this);
