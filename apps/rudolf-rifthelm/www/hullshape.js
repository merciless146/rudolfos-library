/* ===== Rifthelm: ships' hull families and their outlines (0.9.55; the owner, 2026-12-20: "The shapes of Rifthelm's
   ships seem to be almost identical in some cases. More variety is needed") =====
   A ship's family by its role (meshes.js draws each family its own way). A ship of 100 m and more collides, and is hit,
   by its outline (duel.js hullNear, combat.js hullRay): a tapered box from the nose (+z) to the stern, which every part of
   its drawn hull lies inside (meshes.js warps the design into it). At unit length, along k (0 at the nose, 1 at the stern):
     half width   W (b + (1 − b) k)
     bottom      −H (bl + (1 − bl) k)
     top          H (bt + (1 − bt) min(1, 2k / ridge))
   The wedge every ship had before (b, bl and bt 0: a point at the nose) stays for a ship of no family (the station's
   constructor, a capital ship in a ground battle's sky) and for the old test of it.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const WEDGE = {W: 0.36, H: 0.14, ridge: 1.55, b: 0, bl: 0, bt: 0};
const FAMILY = {fighter: 'fighter', interceptor: 'fighter', 'heavy fighter': 'fighter', racer: 'fighter', 'strike craft': 'fighter',
	bomber: 'gunship', gunship: 'gunship', raider: 'gunship', corvette: 'gunship', multirole: 'gunship',
	'light hauler': 'hauler', hauler: 'hauler', 'armoured trader': 'hauler', courier: 'hauler', salvager: 'hauler',
	'mining pod': 'industrial', miner: 'industrial', 'repair tender': 'industrial',
	scout: 'explorer', explorer: 'explorer', 'long-range explorer': 'explorer', 'stealth scout': 'explorer', 'deep explorer': 'explorer',
	shuttle: 'passenger', 'passenger shuttle': 'passenger', liner: 'passenger',
	frigate: 'warship', 'patrol cruiser': 'warship', destroyer: 'warship', battlecruiser: 'warship', battleship: 'warship', dreadnought: 'warship',
	freighter: 'freighter', 'bulk freighter': 'freighter', 'fuel tanker': 'freighter', 'mining refinery': 'freighter',
	'fleet carrier': 'carrier', 'colony ship': 'colony'};
/* the large ships' outlines, by family (a large gunship, the raider, takes the warship's; a large hauler the freighter's) */
const OUTLINE = {
	warship: {W: 0.3, H: 0.12, ridge: 1.1, b: 0.42, bl: 0.5, bt: 0.3},
	freighter: {W: 0.3, H: 0.16, ridge: 0.9, b: 0.6, bl: 0.75, bt: 0.7},
	carrier: {W: 0.34, H: 0.15, ridge: 0.8, b: 0.55, bl: 0.5, bt: 0.8},   /* (0.9.97: H 0.12 before; a carrier's island needs the height) */
	colony: {W: 0.32, H: 0.15, ridge: 1.0, b: 0.45, bl: 0.55, bt: 0.55},
	explorer: {W: 0.32, H: 0.1, ridge: 1.2, b: 0.15, bl: 0.3, bt: 0.2},
	precursor: {W: 0.33, H: 0.1, ridge: 1.4, b: 0.05, bl: 0.2, bt: 0.1}};
/* (0.9.56) the warships whose shapes still looked alike have outlines of their own, by role: the dreadnought a tall,
   blunt brick; the battleship low and broad at the bow for its three prows; the destroyer a narrow dagger; the raider
   broad-jawed and low; the battlecruiser lean, its stern as broad as its engine pods; the frigate compact and blunt */
const ROLE_OUTLINE = {
	dreadnought: {W: 0.33, H: 0.16, ridge: 0.7, b: 0.7, bl: 0.6, bt: 0.5},
	battleship: {W: 0.28, H: 0.1, ridge: 1.4, b: 0.55, bl: 0.5, bt: 0.25},
	destroyer: {W: 0.22, H: 0.13, ridge: 0.9, b: 0.15, bl: 0.2, bt: 0.2},
	raider: {W: 0.3, H: 0.1, ridge: 1.6, b: 0.5, bl: 0.6, bt: 0.2},
	battlecruiser: {W: 0.26, H: 0.12, ridge: 1.2, b: 0.3, bl: 0.5, bt: 0.25},
	frigate: {W: 0.32, H: 0.14, ridge: 1.0, b: 0.5, bl: 0.55, bt: 0.35}};
const BIG = 100;
/* (for weapons' mounts, combat.js) a small ship's half width and height at its widest, by family, as shares of its length;
   a large one's from its outline */
const DIMS = {fighter: [0.3, 0.08], gunship: [0.24, 0.1], hauler: [0.14, 0.12], industrial: [0.2, 0.14], explorer: [0.12, 0.08], passenger: [0.12, 0.12], precursor: [0.28, 0.1]};
const familyOf = h => !h ? null : h.precursor || /^precursor/.test(h.role || '') ? 'precursor' : FAMILY[h.role] || (h.role ? 'gunship' : null);
/* the family a large ship is drawn and outlined as */
function bigFamily(h) { const f = familyOf(h); return f == 'hauler' ? 'freighter' : ['warship', 'freighter', 'carrier', 'colony', 'explorer', 'precursor'].includes(f) ? f : 'warship' }
/* a ship's outline: its family's for a large ship of a family, else null (a ball if small, the wedge if large) */
function outlineOf(h, length) { const L = length != null ? length : h && h.length; if (!h || !h.role || !(L >= BIG)) return null; const f = bigFamily(h); return (f == 'warship' && ROLE_OUTLINE[h.role]) || OUTLINE[f] }
/* the outline's half width, bottom and top at z, for a hull of `length` (z from −length/2 at the stern to +length/2) */
function at(o, length, z) {
	o = o || WEDGE; const L = length / 2, zz = Math.max(-L, Math.min(L, z)), k = (L - zz) / (2 * L), r = Math.min(1, 2 * k / o.ridge);
	return {w: o.W * length * (o.b + (1 - o.b) * k), lo: -o.H * length * (o.bl + (1 - o.bl) * k), hi: o.H * length * (o.bt + (1 - o.bt) * r), z: zz};
}
/* its seven planes, n·p ≤ c, for a hull of half length L (combat.js's rays) */
function planes(o, L) {
	o = o || WEDGE; const W = o.W, H = o.H, t = 2 * H * (1 - o.bt) / o.ridge;
	return [[[1, 0, W * (1 - o.b)], W * L * (1 + o.b)], [[-1, 0, W * (1 - o.b)], W * L * (1 + o.b)], [[0, -1, H * (1 - o.bl)], H * L * (1 + o.bl)],
		[[0, 1, t], 2 * H * L * o.bt + t * L], [[0, 1, 0], 2 * H * L], [[0, 0, 1], L], [[0, 0, -1], L]];
}
function dims(h) { const o = outlineOf(h); if (o) return [o.W, o.H]; const f = familyOf(h); return (f && DIMS[f]) || [WEDGE.W, WEDGE.H] }
const RiftHullShape = {WEDGE, FAMILY, OUTLINE, ROLE_OUTLINE, BIG, DIMS, familyOf, bigFamily, outlineOf, at, planes, dims};
if (typeof module != 'undefined' && module.exports) module.exports = RiftHullShape; else root.RiftHullShape = RiftHullShape;
})(typeof window != 'undefined' ? window : globalThis);
