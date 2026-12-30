/* ===== Rifthelm: the damage box (docs/plan-rifthelm-big-ships.md, Part 2) =====
   The owner, 2026-12-29: "Successful hits on targets show text feedback in a textbox in the upper right (opposite from the chat
   box), along with the amount of damage done to either shields (cyan) or armor (red) with a cyan arrow pointing to the right to
   indicate outgoing damage. A red arrow pointing left by contrast means incoming damage. Misses either way show as gray text."
   For every ship, with a setting (the owner's answer the same day). The game has shields and a hull, and no armour: the red
   amount is the hull's.
   No page here: what was hit, by whom, with what and how hard goes in (add), and the lines to show come out (lines).
   - A line: {out (true: you hit it; false: it hit you), who, kind (the weapon: combat.js WEAPONS; 'ram' a collision), shield,
     hull (the damage each took), miss, n (how many shots it is), t (its last), t0 (its first)}.
   - Not a flood: shots of one weapon, one way, at or from one ship, all hits or all misses, within JOIN seconds of the line's
     last are that line: their damage added and their count kept.
   - It holds the last KEEP lines; a line is shown for SHOW seconds after its last shot, fading over the last FADE of them.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const LOG = {join: 0.5, keep: 8, show: 6, fade: 1.5};
const create = () => ({lines: []});
/* e: {t, out, who, kind, shield, hull, miss}. Gives the line it became or joined */
function add(L, e) {
	const miss = !!e.miss, sh = miss ? 0 : Math.max(0, +e.shield || 0), hu = miss ? 0 : Math.max(0, +e.hull || 0);
	if (!miss && !(sh + hu > 0)) return null;   /* (a hit that did nothing: a disruptor's on a module alone, say) */
	const last = L.lines.find(l => l.out === !!e.out && l.who === e.who && l.kind === e.kind && l.miss === miss && e.t - l.t <= LOG.join && e.t >= l.t);
	if (last) { last.shield += sh; last.hull += hu; last.n++; last.t = e.t; return last }
	const line = {out: !!e.out, who: e.who || '', kind: e.kind, shield: sh, hull: hu, miss, n: 1, t: e.t, t0: e.t};
	L.lines.push(line); if (L.lines.length > LOG.keep) L.lines.splice(0, L.lines.length - LOG.keep);
	return line;
}
/* an amount as it is written: one decimal under ten, whole above */
const amount = v => v < 9.95 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v));
/* the lines to show at the time t, the newest last: {out, miss, who, kind, n, shield and hull (written, or '' for none), a (how
   plainly: 1, falling to 0 as it fades; still: no fading, it is there and then gone)} */
function lines(L, t, still) {
	L.lines = L.lines.filter(l => t - l.t < LOG.show && t >= l.t0 - 1);   /* (the clock put back: a new game) */
	return L.lines.map(l => ({out: l.out, miss: l.miss, who: l.who, kind: l.kind, n: l.n, shield: l.shield > 0 ? amount(l.shield) : '', hull: l.hull > 0 ? amount(l.hull) : '',
		a: still ? 1 : Math.max(0, Math.min(1, (LOG.show - (t - l.t)) / LOG.fade))}));
}
const RiftDamageLog = {LOG, create, add, lines, amount};
if (typeof module != 'undefined' && module.exports) module.exports = RiftDamageLog; else root.RiftDamageLog = RiftDamageLog;
})(typeof window != 'undefined' ? window : this);
