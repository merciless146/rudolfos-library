/* ===== Rifthelm: who wears which paint (0.9.60; docs/plan-rifthelm-paint.md) =====
   The paints themselves are tools/rifthelm-skins's (paintlist.js, paints/*.js). This says which a ship wears:
   - a great power's security forces (its marshals, patrols, flagships and navy) wear its service colours, and its
     other ships its fleet colours;
   - a minor faction's ships wear its own paint (a criminal group's raiders theirs), and a pirate of no gang one of
     the two pirates' paints, by its own number;
   - your wing wears the paint of the ship you fly, and you yours (none until you choose one: your own skin);
   - Precursors, Riftborn, the ancients' sentinels and anything with no hull of its own shape wear none.
   A paint is its id; its layer in the renderer's paints is its place in the catalogue.
   (0.9.61, Part 3) The paint shop, at a port's shipyard:
   - what it sells: the yards' paints anywhere; a great power's fleet colours at its ports, to a pilot Neutral or
     better with it; a minor faction's paint at its own ports (a criminal group's only there, as every minor
     faction's); never service colours, nor pirates';
   - a paint's price: its share of the hull's value (ships.js value), at least 400 SU, in the port's own coin;
   - what you own (P.paints) you may wear on any of your ships, at no cost, at any shipyard; each ship keeps its own
     paint (P.ship.paint; a stored ship's with it); none is your own colours. */
'use strict';
(function (root) {
const isNode = typeof module != 'undefined', req = (n, g) => isNode ? require('./' + n) : root[g];
const L = req('paintlist.js', 'RiftPaintList'), S = req('ships.js', 'RiftShips'), E = req('economy.js', 'RiftEconomy');
const SECURITY = new Set(['marshal', 'patrol', 'flagship', 'navy']);
const INDEX = {}; (L ? L.paints : []).forEach((p, i) => { INDEX[p.id] = i });
const has = id => id != null && INDEX[id] != null;
const num = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h };
/* a ship's paint: n an NPC ({role, faction, ship, member, rift, id}); mine the paint you fly in (for your wing) */
function forShip(n, mine) {
	if (!n || !n.ship || !n.ship.role) return null;
	if (n.ship.precursor || n.ship.maker == 'precursor' || n.rift || n.role == 'riftborn' || n.role == 'sentinel' || n.faction == 'ancients') return null;
	if (n.member != null || n.role == 'wing') return has(mine) ? mine : null;
	const f = n.faction;
	if (f && has('service-' + f)) return SECURITY.has(n.role) || n.ship.marshal ? 'service-' + f : 'fleet-' + f;
	if (f && has('minor-' + f)) return 'minor-' + f;
	if (n.role == 'pirate') return 'pirate-' + (num(n.id || n.name || (n.ship.id + ':' + (n.ship.length | 0))) % 2);
	return null;
}
const index = id => has(id) ? INDEX[id] : -1;
const byId = id => has(id) ? L.paints[INDEX[id]] : null;
const MIN = 400, NEUTRAL = -100;
/* (0.9.62, Part 4) your commission's service and fleet colours are yours while you hold it (its fleet colours yours
   to keep: reputation.js enlist) */
const owns = (P, id) => id == null || ((P && P.paints) || []).includes(id) || (!!(P && P.commission) && (id == 'service-' + P.commission || id == 'fleet-' + P.commission));
const ownList = P => { const o = ((P && P.paints) || []).filter(id => byId(id)); if (P && P.commission) for (const id of ['service-' + P.commission, 'fleet-' + P.commission]) if (byId(id) && !o.includes(id)) o.push(id); return o };
/* is it sold at a port its owner holds? (owner: the port's faction's id) */
function sold(id, owner, P) {
	const p = byId(id); if (!p) return false;
	if (p.sold == 'any') return true;
	if (p.sold != 'faction' || !owner || p.faction != owner) return false;
	return p.kind != 'fleet' || (((P && P.rep) || {})[owner] || 0) >= NEUTRAL;
}
const forSale = (owner, P) => (L ? L.paints : []).filter(p => sold(p.id, owner, P)).map(p => p.id);
/* its price for this hull, in this coin (SU, or a power's at its rate that day) */
function price(id, hull, code, day) {
	const p = byId(id); if (!p || !hull) return null;
	const su = Math.max(MIN, (p.share || 0) * S.value(hull)), k = !code || code == 'SU' ? 1 : E.rate(code, day);
	return {amount: Math.round(su * k), currency: code || 'SU'};
}
/* buy it here and put it on: {ok, amount, currency} or {ok: false, why} */
function buy(P, id, hull, owner, code, day) {
	if (!byId(id)) return {ok: false, why: 'No such paint.'};
	if (owns(P, id)) return {ok: false, why: 'You own it already.'};
	if (!sold(id, owner, P)) return {ok: false, why: 'It isn\'t sold here.'};
	const q = price(id, hull, code, day), have = (P.wallet || {})[q.currency] || 0;
	if (have < q.amount) return {ok: false, why: 'You haven\'t ' + q.amount + ' ' + q.currency + '.'};
	P.wallet[q.currency] = have - q.amount; (P.paints = P.paints || []).push(id); P.ship.paint = id;
	return {ok: true, amount: q.amount, currency: q.currency};
}
/* put on one you own (or none: your own colours), free */
function wear(P, id) {
	if (id != null && !byId(id)) return false; if (!owns(P, id)) return false;
	const was = P.ship.paint || null; if (was && !/^service-/.test(was)) P.ship.paintPrev = was; else if (!was) delete P.ship.paintPrev;   /* (what to go back to, should service colours go) */
	P.ship.paint = id || null; return true;
}
/* (0.9.62) at a dock: a ship wearing colours that are no longer yours (a commission's service colours, once it has
   ended) goes back to the paint it wore before them, if that is still yours, else to its own colours. Your ships in
   storage too. Returns how many were put back */
function settle(P) {
	let n = 0; for (const sh of [P && P.ship, ...((P && P.hangar) || []).map(h => h && h.ship)]) { if (!sh || !sh.paint || owns(P, sh.paint)) continue;
		sh.paint = sh.paintPrev && owns(P, sh.paintPrev) ? sh.paintPrev : null; delete sh.paintPrev; n++ }
	return n;
}
const RiftPaints = {SECURITY, MIN, forShip, index, byId, ids: () => L ? L.paints.map(p => p.id) : [], owns, ownList, sold, forSale, price, buy, wear, settle};
if (typeof module != 'undefined') module.exports = RiftPaints; else root.RiftPaints = RiftPaints;
})(typeof window != 'undefined' ? window : this);
