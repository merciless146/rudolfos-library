/* ===== Rifthelm: Flashpoint: Contraband drops (docs/plan-flashpoint-stage-d.md Part D7; docs/plan-flashpoint.md Part 2c, item 6) =====
   At a battle's end, a mercenary may find one Contraband item: any item there is, by any of its makers, the needle lance among them.
   - Only in a battle with people: four at least in it together, on both sides where there are two (a squad of four where people
     fight on one side only), for five minutes at least while this player fought. None against bots alone.
   - The chance: 1% at the bottom of the scoreboard to 5% at its top, for a win: four fifths of the way by place (the share of the
     others whose score is lower; where people fight on one side, of one's own), the last fifth by the result (a draw is half of
     it). Someone who scored nothing at all has none.
   - One a battle at most, and none from one that was left or broken off: the pay slip asks once (flashpoint.js payout).
   Each player's own game rolls for its own mercenary, by the scoreboard as fp-room.js tally() holds it. Saves are kept on
   players' own computers, so a changed game could give itself anything: the plan's honest limit.
   Pure, for node and the page. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const B = isNode ? require('./fp-battle.js') : root.RiftFpBattle, G = isNode ? require('./fp-gear.js') : root.RiftFpGear;
const K = {people: 4, secs: 300, lo: 0.01, hi: 0.05, side: 0.2};
const one = S => S.mode == 'bulwark' || S.mode == 'raid';
/* whether enough people are in the battle at this moment (fp-game.js adds up how long) */
function crowd(S) { const L = B.people(S); return L.length >= K.people && (one(S) || (L.some(u => u.side == 'A') && L.some(u => u.side == 'B'))) }
/* soldier id's chance, 0 for none; secs: how long the crowd was there while they fought */
function chance(S, id, secs) {
	const u = B.byId(S, id); if (!u || !(secs >= K.secs) || !(S.over > 0)) return 0; const mine = B.score(u); if (!(mine > 0)) return 0;
	const L = S.units.filter(v => v !== u && !v.rift && (!one(S) || v.side == u.side)), place = L.length ? L.filter(v => B.score(v) < mine).length / L.length : 0, result = S.winner == u.side ? 1 : S.winner ? 0 : 0.5;
	return K.lo + (K.hi - K.lo) * ((1 - K.side) * place + K.side * result) }
/* any item, each as likely as another, then one of its makers */
const items = () => Object.keys(G.FRAMES).concat(Object.keys(G.MODS));
function pick(rnd) { const L = items(), id = L[Math.min(L.length - 1, Math.floor(rnd() * L.length))], M = G.makers().filter(m => G.makes(m, id)); return M.length ? G.ref(id, 'cb', M[Math.min(M.length - 1, Math.floor(rnd() * M.length))].id) : null }
/* {p (the chance), r (what was found, a reference, or null)} */
function roll(S, id, secs, rnd) { const p = chance(S, id, secs); return {p, r: p > 0 && rnd() < p ? pick(rnd) : null} }
const RiftFpDrop = {K, crowd, chance, items, pick, roll};
if (isNode) module.exports = RiftFpDrop; else root.RiftFpDrop = RiftFpDrop;
})(typeof window != 'undefined' ? window : globalThis);
