/* ===== Rifthelm: Flashpoint: independent colonies' security (docs/plan-flashpoint.md Part 2d, "The next items" entry 1) =====
   An independent colony (colonies.js's `independent`: no sponsor) hires its own defence when its port is raided. The offer
   comes from the colony itself, under its own name, and is paid in its scrip (`c.scrip`, at colonies.js scripRate's day
   rate, registered with the economy by registerScrips) from its treasury (25% of its trade). No standing with any power is
   asked for. A held defence gives the mercenary +20 standing with the colony, a loss (or leaving) −10, kept in the
   mercenary's record (`m.cols`: {colony id: standing}) and shown on the board. The scrip is a currency like any other in
   the wallet and at the exchange, at a free port's 8% spread wherever it is changed (15% on the black market).
   Pure: requireable in node, no DOM.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const STAND = {won: 20, lost: -10, min: -1000, max: 1000};
/* the most colonies a mercenary's record keeps standing with (the most recently changed kept) */
const KEEP = 200;
/* a scrip's code: colonies.js scripCode, 'X' and two letters (no great power's coin looks like it) */
const isScrip = code => typeof code == 'string' && /^X[A-HJ-NP-Z]{2}$/.test(code);
const num = v => typeof v == 'number' && isFinite(v);
const clamp = v => Math.max(STAND.min, Math.min(STAND.max, Math.round(v)));
/* the mercenary's standing with a colony (0 when they have never fought for it) */
const standing = (m, id) => (m && m.cols && num(m.cols[id])) ? m.cols[id] : 0;
/* a defence settled: won true (+20) or not (−10: lost, or left); the change */
function stand(m, id, won) {
	const d = won ? STAND.won : STAND.lost, cols = Object.assign({}, m.cols || {});
	delete cols[id]; cols[id] = clamp(standing(m, id) + d);   /* (the last changed last, so the oldest go first past KEEP) */
	const keys = Object.keys(cols); m.cols = Object.fromEntries(keys.slice(Math.max(0, keys.length - KEEP)).map(k => [k, cols[k]]));
	return d;
}
/* the record's standing from a save: string ids of sane length, whole numbers within the bounds; {} for anything else */
function clean(raw) {
	if (!raw || typeof raw != 'object' || Array.isArray(raw)) return {};
	const out = Object.entries(raw).filter(([k, v]) => typeof k == 'string' && k.length > 0 && k.length <= 64 && num(v)).map(([k, v]) => [k, clamp(v)]);
	return Object.fromEntries(out.slice(Math.max(0, out.length - KEEP)));
}
/* who pays for a colony's defence: an independent colony in its own scrip, under its own name; a sponsored one through its
   sponsor in the sponsor's coin. null when neither can (no scrip, or no sponsor) */
function payer(c, F) {
	if (!c) return null;
	if (c.independent) return c.scrip && isScrip(c.scrip) ? {indep: true, side: 'colony', code: c.scrip} : null;
	const p = c.sponsor && F && F.byId(c.sponsor); return p && p.currency ? {indep: false, side: c.sponsor, code: p.currency.code} : null;
}
/* an independent colony's militia, as the board and the battle show them: its name, and colours of its own from its id (a
   settlers' plain work colours, never a power's flag) */
const PAL = [['#6b6f4a', '#d9d3b8', '#e0b13c'], ['#4f6a6e', '#d6dcd5', '#e88a3a'], ['#6e5a44', '#e2d6c0', '#57b0c8'], ['#555d6e', '#dcd9cc', '#c4d64a'], ['#6a4c4c', '#e4dacb', '#7fc28b']];
function hashStr(t) { let h = 2166136261; for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0 }
function militia(col) {
	const p = PAL[hashStr('militia:' + (col && col.id)) % PAL.length];
	return {id: 'colony', indep: true, col: col && col.id, name: String((col && col.star && col.star.name) || 'Colony').slice(0, 40), cols: {field: p[0], second: p[1], visor: p[2]}};
}
/* the scrips the galaxy knows ({code: the colony's name}), for the exchange's lists */
function scrips(colonies) {
	const out = {}; for (const c of colonies || []) if (c && c.independent && isScrip(c.scrip) && !out[c.scrip]) out[c.scrip] = String((c.star && c.star.name) || c.scrip).slice(0, 40);
	return out;
}
const RiftFpColony = {STAND, KEEP, isScrip, standing, stand, clean, payer, militia, scrips};
if (isNode) module.exports = RiftFpColony; else root.RiftFpColony = RiftFpColony;
})(typeof window != 'undefined' ? window : globalThis);
