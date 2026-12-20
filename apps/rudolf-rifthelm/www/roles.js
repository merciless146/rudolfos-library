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
   (0.9.54, Part 3) rate(id, {all: true}): against the best of all ships sold, not the size class, so a larger ship's
   triangle is larger; on a logarithmic scale (log(1 + v) / log(1 + best)), since the ships run from a 4 t hold to a
   60,000 t one and a straight scale would leave all but the capital ships at the floor. fitted(ship, fit, opts): a ship as fitted (outfit.js's derive: its hull, shields, hold, jump range
   and the rest as fitted) with its firepower from the weapons it carries (fit.external, by their size), not every
   hardpoint filled, against the same best as rate().
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined' && module.exports;
const S = isNode ? require('./ships.js') : root.RiftShips;
const W = {hard: [1, 3, 8, 20], hangar: 2, agility: 120, jump: 20, tech: 6, speed: 420}, FLOOR = 0.06, AXES = ['Combat', 'Trade', 'Exploration'];

function raw(s, fire) {
	const fp = (fire != null ? fire : s.hard.reduce((a, n, i) => a + n * W.hard[i], 0)) + (s.hangar || 0) * W.hangar;
	return [Math.sqrt(fp * (s.hull + s.shield)) * (0.75 + 0.25 * Math.min(1, s.agility / W.agility)),
		s.cargo * (0.85 + 0.15 * s.jump / W.jump),
		s.jump * (0.7 + 0.15 * (s.tech || 0) / W.tech + 0.15 * s.speed / W.speed)];
}
let CACHE = null, KEY = null;
function bests() {
	const stock = S.ships();
	if (CACHE && KEY === stock[0]) return CACHE;   /* (ships() is made once a galaxy: its first ship stands for it) */
	const best = {}, top = [0, 0, 0];
	for (const s of stock) { const r = raw(s), b = best[s.size] = best[s.size] || [0, 0, 0]; r.forEach((v, k) => { if (v > b[k]) b[k] = v; if (v > top[k]) top[k] = v }) }
	const list = stock.concat(S.precursors ? S.precursors() : []), out = {}, outAll = {};
	for (const s of list) { const r = raw(s); out[s.id] = scale(r, best[s.size]); outAll[s.id] = scaleLog(r, top) }
	KEY = stock[0]; CACHE = {best, top, out, outAll}; return CACHE;
}
const scale = (r, b) => r.map((v, k) => Math.max(FLOOR, Math.min(1, Math.round(v / ((b || [1, 1, 1])[k] || 1) * 1000) / 1000)));
const scaleLog = (r, b) => r.map((v, k) => Math.max(FLOOR, Math.min(1, Math.round(Math.log1p(v) / Math.log1p(b[k] || 1) * 1000) / 1000)));
const all = opts => opts && opts.all ? bests().outAll : bests().out;
const rate = (id, opts) => all(opts)[id] || null;
function fitted(ship, fit, opts) {
	const B = bests(), fire = ((fit && fit.external) || []).reduce((a, m) => a + (m && m.size ? W.hard[Math.min(3, m.size - 1)] : 0), 0);
	return opts && opts.all ? scaleLog(raw(ship, fire), B.top) : scale(raw(ship, fire), B.best[ship.size]);
}
const RiftRoles = {W, FLOOR, AXES, raw, all, rate, fitted};
if (isNode) module.exports = RiftRoles; else root.RiftRoles = RiftRoles;
})(typeof window != 'undefined' ? window : globalThis);
