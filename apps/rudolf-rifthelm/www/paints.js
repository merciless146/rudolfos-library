/* ===== Rifthelm: who wears which paint (0.9.60; docs/plan-rifthelm-paint.md) =====
   The paints themselves are tools/rifthelm-skins's (paintlist.js, paints/*.js). This says which a ship wears:
   - a great power's security forces (its marshals, patrols, flagships and navy) wear its service colours, and its
     other ships its fleet colours;
   - a minor faction's ships wear its own paint (a criminal group's raiders theirs), and a pirate of no gang one of
     the two pirates' paints, by its own number;
   - your wing wears the paint of the ship you fly, and you yours (none until you choose one: your own skin);
   - Precursors, Riftborn, the ancients' sentinels and anything with no hull of its own shape wear none.
   A paint is its id; its layer in the renderer's paints is its place in the catalogue. */
'use strict';
(function (root) {
const L = typeof module != 'undefined' ? require('./paintlist.js') : root.RiftPaintList;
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
const RiftPaints = {SECURITY, forShip, index, byId, ids: () => L ? L.paints.map(p => p.id) : []};
if (typeof module != 'undefined') module.exports = RiftPaints; else root.RiftPaints = RiftPaints;
})(typeof window != 'undefined' ? window : this);
