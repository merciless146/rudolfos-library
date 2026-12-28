/* ===== Rifthelm: the security patrols about a pilot's fleet carrier (docs/plan-rifthelm-carriers.md, Part 5, item 1; the owner,
   2026-12-08: never attacked, "but patrolled by the system's security as its other stations are") =====
   - Whose (holder): the great power whose stations are patrolled in the system it is parked in: the one that holds the space, or
     the one that holds the port of a colony it sponsors in space nobody claims. None in space no power holds, on a front, at the
     Maw, or anywhere in the Rift: there a ship that waits for the pilot is the pilot's own affair.
   - How many, and what they fly (muster): as at the system's port. One or two of the power's own navy hulls, up to Medium; in its
     capital's system one more, up to Large. Where the power holds the space and there is no port, one ship.
   - Where they fly (point, next): round the carrier in the plane of its deck, BEAT.ring off its middle, so that they are never in
     the way of a ship coming down on a pad (from above or from below), never fly through it, and hold nobody's jump drive by their
     mass. A chase over, a ship takes up its round again from the nearest point of it.
   What they do is any patrol's (encounters.js: the wanted, the power's enemies and pirates are fought; a shot at one is a crime).
   play.js puts them there (carrierGuard) and gives each its next point (guardStep). GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined', req = (f, n) => isNode ? require('./' + f) : root[n];
const F = req('factions.js', 'RiftFactions'), S = req('ships.js', 'RiftShips'), T = req('travel.js', 'RiftTravel'), G = req('galaxy.js', 'RiftGalaxy');
/* m: the round's radius about an M hull and about a bigger one; how near a point is reached (more than the 1,500 m at which a
   patrol turns to circle: combat.js think); the points on a round; how far off the pilot a ship that has nothing left to guard is
   let go */
const BEAT = {ring: 4500, ringBig: 6000, near: 1700, points: 6, gone: 20000};
const SIZES = ['XS', 'S', 'M', 'L'];
const major = id => { const f = id && F.byId(id); return f && f.kind == 'major' ? id : null };
/* the power whose security patrols a carrier parked at this star, or null. port: the system's space port (travel.js), or null */
function holder(star, day, port) {
	if (!star || star.rift || star.heart) return null;
	const own = T.ownerOf(star, day); if (own.contested) return null;
	return major(port && port.owner) || major(own.owner);
}
const isCapital = star => F.majors().some(m => m.star.id == star.id);
function hulls(size, maker) { const all = S.ships().filter(s => s.who.includes('navy') && SIZES.indexOf(s.size) >= 0 && SIZES.indexOf(s.size) <= SIZES.indexOf(size)), own = all.filter(s => s.maker == maker); return own.length ? own : all }
function rng(seed) { let a = seed || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
/* the patrols: [{role, faction, ship, ai, watch: {a (where on the round, radians), way (1 or -1), ring}}], as the encounters' cast
   has them. visit: a count, so that each arrival differs */
function muster(star, day, port, visit) {
	const own = holder(star, day, port); if (!own) return [];
	const r = rng(G.hashStr('carrierguard:' + star.id + ':' + Math.floor(day) + ':' + (visit || 0))), cap = isCapital(star), k = port ? 1 + Math.floor(r() * 2) + (cap ? 1 : 0) : 1, L = hulls(cap ? 'L' : 'M', own), a0 = r() * 2 * Math.PI, way = r() < 0.5 ? 1 : -1;
	return Array.from({length: k}, (_, i) => { const ship = L[Math.floor(r() * L.length)]; return {role: 'patrol', faction: own, ship, where: 'carrier', range: 1, ai: 'patrol', watch: {a: a0 + i / k * 2 * Math.PI, way, ring: ship.size == 'L' ? BEAT.ringBig : BEAT.ring}} });
}
/* the point of the round it is making for. at: where the carrier is: {pos, at: {right, fwd}} (play.js game.cs) */
function point(w, cs) { const c = Math.cos(w.a) * w.ring, s = Math.sin(w.a) * w.ring; return [0, 1, 2].map(i => cs.pos[i] + cs.at.right[i] * c + cs.at.fwd[i] * s) }
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* the same, moved on once it is reached; from far off (a chase), the round is taken up at its nearest point. p: where the ship is */
function next(w, cs, p, busy) {
	if (busy) { w.off = true; return point(w, cs) }
	if (w.off) { w.off = false; const d = [0, 1, 2].map(i => p[i] - cs.pos[i]), dot = v => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], x = dot(cs.at.right), z = dot(cs.at.fwd); if (Math.hypot(x, z) > 1) w.a = Math.atan2(z, x) }
	if (dist(p, point(w, cs)) < BEAT.near) w.a += w.way * 2 * Math.PI / BEAT.points;
	return point(w, cs);
}
/* what the deck's screen says of them. {name (the power's), n} or null: none */
function report(star, day, port) { const own = holder(star, day, port); return own ? {owner: own, name: F.byId(own).name} : null }
const RiftPatrols = {BEAT, holder, muster, point, next, report};
if (isNode) module.exports = RiftPatrols; else root.RiftPatrols = RiftPatrols;
})(typeof window != 'undefined' ? window : globalThis);
