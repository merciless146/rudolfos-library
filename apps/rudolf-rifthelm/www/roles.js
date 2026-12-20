/* ===== Rifthelm: ships' role profiles (docs/plan-rifthelm-roles.md, Part 1; the owner, 2026-12-20) =====
   Every ship's effectiveness at combat, trade and exploration, worked out from its numbers as sold (ships.js's ships()
   and precursors(): a yard's hull, shields, agility and the rest), each divided by the best ship sold in its size class
   (the 40 stock ships'; a Precursor ship is measured against its size's and kept at 1 at most, so the rare ancient ships
   don't shrink every ship the yards sell), so 1 is the best of its size and a ship's triangle shows what it is *for*:
   - combat: the square root of firepower × (hull + shields), times (0.75 + 0.25 × agility / 120, at most 1); firepower is
     the hardpoints weighted small 1, medium 3, large 8, huge 20, plus 2 a fighter in the hangar;
   - trade: the hold × (0.85 + 0.15 × jump range / 20) (mining ships count here: they are rated by the hold);
   - exploration: the jump range × (0.7 + 0.15 × sensors' tech / 6 + 0.15 × speed / 420).
   Each at least FLOOR, so a triangle never folds flat. The numbers are *start* values.
   RiftRoles.rate(id) → [combat, trade, exploration]; RiftRoles.raw(ship); RiftRoles.all() → {id: [c, t, e]}.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined' && module.exports;
const S = isNode ? require('./ships.js') : root.RiftShips;
const W = {hard: [1, 3, 8, 20], hangar: 2, agility: 120, jump: 20, tech: 6, speed: 420}, FLOOR = 0.06, AXES = ['Combat', 'Trade', 'Exploration'];

function raw(s) {
	const fp = s.hard.reduce((a, n, i) => a + n * W.hard[i], 0) + (s.hangar || 0) * W.hangar;
	return [Math.sqrt(fp * (s.hull + s.shield)) * (0.75 + 0.25 * Math.min(1, s.agility / W.agility)),
		s.cargo * (0.85 + 0.15 * s.jump / W.jump),
		s.jump * (0.7 + 0.15 * (s.tech || 0) / W.tech + 0.15 * s.speed / W.speed)];
}
let CACHE = null, KEY = null;
function all() {
	const stock = S.ships(), list = stock.concat(S.precursors ? S.precursors() : []);
	if (CACHE && KEY === stock[0]) return CACHE;   /* (ships() is made once a galaxy: its first ship stands for it) */
	const best = {}, out = {};
	for (const s of stock) { const r = raw(s), b = best[s.size] = best[s.size] || [0, 0, 0]; r.forEach((v, k) => { if (v > b[k]) b[k] = v }) }
	for (const s of list) { const b = best[s.size] || [1, 1, 1]; out[s.id] = raw(s).map((v, k) => Math.max(FLOOR, Math.min(1, Math.round(v / (b[k] || 1) * 1000) / 1000))) }
	KEY = list[0]; CACHE = out; return out;
}
const rate = id => all()[id] || null;
const RiftRoles = {W, FLOOR, AXES, raw, all, rate};
if (isNode) module.exports = RiftRoles; else root.RiftRoles = RiftRoles;
})(typeof window != 'undefined' ? window : globalThis);
