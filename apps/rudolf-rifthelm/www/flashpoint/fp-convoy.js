/* ===== Rifthelm: Flashpoint: Dreadnought's convoy, as it looks (docs/plan-flashpoint.md Part 4d, items 1, 3 and 8) =====
   Made of boxes and cylinders (fp-models.js), in the attackers' power's colours: original designs, nothing borrowed.
   - The Dreadnought, a siege crawler 34 m long, 12 wide and 15 high: six track units (three a side, each 10 m long), a long
     lower hull with a sloped glacis at its front, a stepped superstructure, a siege gun 22 m long along its spine, four flank
     turrets (separate parts, turned to their aim), lamps along its flanks. Its frame: x right, y up, z ahead; its middle at the
     origin, the tracks' undersides at y 0.
   - An escort carrier: a tracked box 10 m long, 5 wide and 5 high, a hatch at its back.
   - An uplink beacon: a mast 5.5 m high on a base, a dish near its top (its lamp the holder's colour, the view's).
   - The wreck: the crawler's shape, burnt black and broken, settled lower.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Me = isNode ? require('../meshes.js') : root.RiftMeshes, Mo = isNode ? require('./fp-models.js') : root.RiftFpModels;
const hex = h => { const v = parseInt(h.replace('#', ''), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255] };
const shade = (c, k) => c.map(x => Math.max(0, Math.min(1, x * k)));
/* the crawler: cols {field, second} (a power's colours, hex) */
function crawler(cols, burnt) {
	const m = new Me.Mesh(), F = burnt ? [0.07, 0.065, 0.06] : shade(hex(cols.field), 0.85), S2 = burnt ? [0.05, 0.05, 0.05] : shade(hex(cols.second || '#555'), 0.8), DK = burnt ? [0.03, 0.03, 0.03] : [0.12, 0.12, 0.13], MT = burnt ? [0.08, 0.07, 0.06] : [0.32, 0.33, 0.35];
	const c = col => (p, n) => { const v = 0.9 + 0.1 * Math.sin(p[0] * 1.7 + p[2] * 0.9); return [col[0] * v, col[1] * v, col[2] * v, 0] };
	/* the tracks: three units a side */
	for (const sx of [-1, 1]) for (const z0 of [-16, -5, 6]) { Mo.box(m, [sx * 6 - 1.2, 0, z0], [sx * 6 + 1.2, 3.2, z0 + 10], c(DK)); for (let k = 0; k < 5; k++) Mo.box(m, [sx * 6 - 1.25, 0.6, z0 + 0.8 + k * 1.9], [sx * 6 + 1.25, 2.6, z0 + 1.4 + k * 1.9], c(MT)) }
	/* the lower hull, its sloped glacis at the front */
	Mo.box(m, [-5.6, 2.6, -17], [5.6, 8.6, 13], c(F));
	for (let i = 0; i < 6; i++) { const z = 13 + i * 0.7, y1 = 8.6 - i * 0.9; Mo.box(m, [-5.6 + i * 0.15, 2.6 + i * 0.25, z], [5.6 - i * 0.15, y1, z + 0.7], c(shade(F, 0.95))) }
	Mo.box(m, [-6.1, 8.2, -17.2], [6.1, 9, 13.2], c(S2));   /* the deck's rim, in the second colour */
	/* the superstructure, stepped */
	Mo.box(m, [-3.6, 9, -12], [3.6, 12.5, 8], c(F)); Mo.box(m, [-2.6, 12.5, -9], [2.6, 14.8, 4], c(shade(F, 1.05))); Mo.box(m, [-1.4, 14.8, -6], [1.4, 15.4, 1], c(S2));
	/* the siege gun along its spine: a breech, a barrel 22 m long, a muzzle brake */
	Mo.box(m, [-1.6, 12.6, 2], [1.6, 14.6, 7], c(MT));
	for (let i = 0; i < 12; i++) { const z = 7 + i * 1.85, r = 0.85 - i * 0.02; Mo.box(m, [-r, 13.6 - r, z], [r, 13.6 + r, z + 1.85], c(i % 4 == 3 ? DK : MT)) }
	Mo.box(m, [-1.1, 12.5, 29], [1.1, 14.7, 30.4], c(DK));
	/* lamps' housings along its flanks; the rear's exhausts */
	for (const sx of [-1, 1]) for (const z of [-14, -4, 6]) Mo.box(m, [sx * 5.6 - 0.2, 7.2, z], [sx * 5.6 + 0.2, 7.7, z + 1.2], c(S2));
	for (const sx of [-1.8, 1.8]) Mo.box(m, [sx - 0.6, 9, -17.6], [sx + 0.6, 13, -16.4], c(DK));
	if (burnt) { /* broken: the gun snapped, the superstructure torn */ for (let i = 0; i < 18; i++) { const a = i * 2.4, x = Math.sin(a) * 4, z = -12 + (i * 7) % 26; Mo.box(m, [x - 0.6, 8.6, z], [x + 0.6, 9.4 + (i % 3) * 0.8, z + 1.1], c(DK)) } }
	return m }
/* a flank turret: a ball mount and twin barrels, facing +z (the view turns it to its aim) */
function turret(cols) { const m = new Me.Mesh(), F = shade(hex(cols.field), 0.75), MT = [0.2, 0.2, 0.22], c = col => () => [col[0], col[1], col[2], 0];
	Mo.box(m, [-0.7, -0.6, -0.7], [0.7, 0.6, 0.7], c(F)); for (const x of [-0.25, 0.25]) Mo.box(m, [x - 0.1, -0.1, 0.6], [x + 0.1, 0.1, 2.4], c(MT)); return m }
/* an escort carrier */
function carrier(cols) { const m = new Me.Mesh(), F = shade(hex(cols.field), 0.85), S2 = shade(hex(cols.second || '#555'), 0.8), DK = [0.12, 0.12, 0.13], MT = [0.3, 0.31, 0.33], c = col => () => [col[0], col[1], col[2], 0];
	for (const sx of [-1, 1]) { Mo.box(m, [sx * 2.1 - 0.5, 0, -4.8], [sx * 2.1 + 0.5, 1.6, 4.8], c(DK)); for (let k = 0; k < 4; k++) Mo.box(m, [sx * 2.1 - 0.55, 0.3, -4.2 + k * 2.4], [sx * 2.1 + 0.55, 1.3, -3.6 + k * 2.4], c(MT)) }
	Mo.box(m, [-2.3, 1.2, -5], [2.3, 4, 4.2], c(F)); for (let i = 0; i < 4; i++) Mo.box(m, [-2.3 + i * 0.1, 1.2 + i * 0.2, 4.2 + i * 0.25], [2.3 - i * 0.1, 4 - i * 0.6, 4.45 + i * 0.25], c(F));
	Mo.box(m, [-2.4, 3.9, -5.1], [2.4, 4.2, 4.3], c(S2)); Mo.box(m, [-1.2, 1.4, -5.15], [1.2, 3.4, -5], c(DK)); Mo.box(m, [-0.5, 4.2, -1], [0.5, 4.9, 1], c(MT)); return m }
/* an uplink beacon: a base, a mast, a dish */
function uplink() { const m = new Me.Mesh(), SL = [0.3, 0.31, 0.33], WH = [0.75, 0.76, 0.74], DK = [0.1, 0.1, 0.11], c = col => () => [col[0], col[1], col[2], 0];
	Mo.box(m, [-1, 0, -1], [1, 0.8, 1], c(SL)); Mo.cyl(m, 0, 0, 0.22, 0.14, 0.8, 5.5, 8, c(WH)); Mo.box(m, [-0.6, 4.3, -0.6], [0.6, 4.6, 0.6], c(DK));
	for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832; m.tri([0, 4.9, 0.4], [Math.cos(a) * 1.1, 4.9 + Math.sin(a) * 1.1, 0.75], [Math.cos(b) * 1.1, 4.9 + Math.sin(b) * 1.1, 0.75], [WH[0], WH[1], WH[2], 0]); m.tri([0, 4.9, 0.4], [Math.cos(b) * 1.1, 4.9 + Math.sin(b) * 1.1, 0.75], [Math.cos(a) * 1.1, 4.9 + Math.sin(a) * 1.1, 0.75], [DK[0], DK[1], DK[2], 0]) }
	return m }
/* (Stage D, Part D10) a turret on a bunker's roof (fp-turret.js), after no other: its post, standing on the roof (y 0), and its head, turning about its
   own middle, facing +z: a wedge-fronted housing with a stripe of its side's colour, twin barrels, an ammunition box at its left. cols null:
   nobody's, plain grey; burnt: the wreck, its barrels down */
function post(burnt) { const m = new Me.Mesh(), c = col => () => [...(burnt ? col.map(x => x * 0.3) : col), 0]; Mo.box(m, [-0.8, 0, -0.8], [0.8, 0.12, 0.8], c([0.3, 0.31, 0.33])); Mo.cyl(m, 0, 0, 0.42, 0.3, 0.12, 0.6, 10, c([0.36, 0.37, 0.39])); return m }
function head(cols, burnt) { const m = new Me.Mesh(), c = (col, k) => () => [...(burnt ? [0.06, 0.055, 0.05] : col.map(x => x * (k || 1))), 0], W = [0.5, 0.51, 0.49], MT = [0.17, 0.17, 0.19], F = cols ? shade(hex(cols.field), 0.9) : [0.34, 0.35, 0.36];
	Mo.box(m, [-0.5, -0.35, -0.6], [0.5, 0.35, 0.35], c(W)); for (let i = 0; i < 3; i++) Mo.box(m, [-0.46 + i * 0.05, -0.32 + i * 0.05, 0.35 + i * 0.1], [0.46 - i * 0.05, 0.3 - i * 0.1, 0.45 + i * 0.1], c(W, 0.92)); Mo.box(m, [-0.52, 0.06, -0.62], [0.52, 0.2, 0.36], c(F)); Mo.box(m, [-0.3, 0.35, -0.45], [0.3, 0.43, 0.1], c(F));
	Mo.box(m, [-0.82, -0.25, -0.4], [-0.5, 0.2, 0.15], c(MT, 1.3)); const y = burnt ? -0.18 : 0; for (const x of [-0.2, 0.2]) { Mo.box(m, [x - 0.06, y - 0.06, 0.5], [x + 0.06, y + 0.06, burnt && x > 0 ? 0.9 : 1.6], c(MT)); if (!burnt) Mo.box(m, [x - 0.085, -0.085, 1.5], [x + 0.085, 0.085, 1.7], c(MT, 0.7)) } return m }
const RiftFpConvoy = {post, head, crawler, turret, carrier, uplink};
if (isNode) module.exports = RiftFpConvoy; else root.RiftFpConvoy = RiftFpConvoy;
})(typeof window != 'undefined' ? window : globalThis);
