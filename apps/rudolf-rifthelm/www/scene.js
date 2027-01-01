/* ===== Rifthelm: a star system to fly in (docs/plan-rifthelm.md, "Flight", "Three scales of travel", M1).
   Builds one real system from the galaxy model, in metres around its star: the star (and its companion), the
   planets on their orbits for the day, and a port. Ports come in the four station classes (Trefoil, Bloom,
   Lantern, Halo): each is a set of solid parts that spin about the station's axis for gravity, or stay still, and a
   dock mouth on the axis. The same parts are drawn (render.js) and collided with (here).
   - Docking: ask for clearance, then fly through the mouth slowly, nose in. At a spinning dock (Trefoil, Bloom) the
     ship must turn with the station; flight assist does that inside the port's frame (flight.js).
   - Cruise: within a system, a warp whose speed is set by the distance to the nearest surface (1/s × distance, up
     to a cap), so it slows on its own near planets and stations; a station's mass lock stops it engaging close by.
   - Collisions: against every part, with the ship as a sphere; how hard you hit sets the damage (modules.js).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const G = isNode ? require('./galaxy.js') : root.RiftGalaxy, Fl = isNode ? require('./flight.js') : root.RiftFlight;
const AU = 1.495978707e11, RE = 6.371e6, RSUN = 6.957e8, C = 2.998e8, G0 = 9.81;
/* in flight, systems are built at the world scale (galaxy.js WORLD_SCALE, 1/12): lengths times WS, times times TS */
const WS = G.WORLD_SCALE, TS = Math.sqrt(WS), AU_S = AU * WS, RE_S = RE * WS, RSUN_S = RSUN * WS;

/* ---- vectors ---- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.sqrt(dot(a, a)), norm = a => mul(a, 1 / (len(a) || 1));
/* a quaternion whose body z is f and body y is as near `up` as it can be (body x = y × z) */
function lookRotation(f, up) {
	const z = norm(f); let x = cross(up, z); if (len(x) < 1e-9) x = cross([1, 0, 0], z); if (len(x) < 1e-9) x = cross([0, 1, 0], z);
	x = norm(x); const y = cross(z, x);
	const m00 = x[0], m01 = y[0], m02 = z[0], m10 = x[1], m11 = y[1], m12 = z[1], m20 = x[2], m21 = y[2], m22 = z[2], t = m00 + m11 + m22;
	let q;
	if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [s / 4, (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s] }
	else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [(m21 - m12) / s, s / 4, (m01 + m10) / s, (m02 + m20) / s] }
	else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m02 - m20) / s, (m01 + m10) / s, s / 4, (m12 + m21) / s] }
	else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m10 - m01) / s, (m02 + m20) / s, (m12 + m21) / s, s / 4] }
	return q;
}
/* rotate about z by angle a */
const rotZ = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]] };

/* ---------- the station classes (see the design canvas, "Station classes") ----------
   Local metres: z is the spin axis, the dock mouth on +z. spin: 1 or -1 turns with (or against) the station's spin,
   0 is still. Shapes: cyl {r, z0, z1}; torus {R, a (radial half), b (axial half), z}; box {c, h (half sizes), rot};
   ell {c, r: [rx, ry, rz], rot}. n repeats a part n times around the axis.
   (0.9.98) rock {c, r, seed}: a large asteroid, an ell to fly against (its lumps are a few percent of it), drawn rough. */
const STATION = {
	trefoil: {name: 'Trefoil', size: 'small outpost', floor: 112, radius: 140, pads: 'S',
		dock: {z: 40, iris: 12, spins: true},
		/* (the notes' plan, Part 4; the owner, 2026-12-30: "Starport designs will be completely overhauled, with skins/models being
		   refined", and 2026-12-31: "Much finer", "Ports first") The Trefoil re-made. Its first three parts are the port as it was
		   (the hub, the three spars, the three pods: the mouth, the lane and what a pilot flies round are where they were); the
		   rest is new. A part marked fine is small detail against a solid part: drawn near (not at Low quality or far away), and
		   not a thing to hit. A part marked dim carries no lamp of its own (strobes.js), as a fine one carries none. */
		parts: [{shape: 'cyl', r: 22, z0: -40, z1: 40, spin: 1, col: 'hull'},
			{shape: 'box', c: [0, 66, 0], h: [3, 44, 3], n: 3, spin: 1, col: 'truss'},
			{shape: 'ell', c: [0, 112, 0], r: [30, 15, 15], n: 3, spin: 1, col: 'hab'},
			/* the hub: a collar behind the mouth with its approach lamps, a bearing where the spars meet it, an aft drum and a mast */
			{shape: 'cyl', r: 25, z0: 29, z1: 38, spin: 1, col: 'hull', dim: true}, {shape: 'box', c: [0, 23.6, 38.4], h: [1.3, 1.1, 0.6], n: 6, spin: 1, col: 'light', fine: true},
			{shape: 'cyl', r: 26.5, z0: -7, z1: 7, spin: 1, col: 'hull', dim: true}, {shape: 'cyl', r: 17, z0: -55, z1: -40, spin: 1, col: 'hull', dim: true},
			{shape: 'cyl', r: 2.2, z0: -82, z1: -55, spin: 1, col: 'truss'}, {shape: 'cyl', r: 6, z0: -70, z1: -68, spin: 1, col: 'truss', fine: true},
			{shape: 'box', c: [0, 23.2, -22], h: [5, 1.6, 9], n: 3, rot: 1.0472, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [0, 23.2, 18], h: [3.5, 1.4, 6], n: 3, rot: 1.0472, spin: 1, col: 'truss', fine: true},
			/* each spar a cage: four rails round it and a brace every 16 m, a root and a collar, two tanks, a radiator aft */
			{shape: 'box', c: [6, 66, 0], h: [0.8, 42, 0.8], n: 3, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [-6, 66, 0], h: [0.8, 42, 0.8], n: 3, spin: 1, col: 'truss', fine: true},
			{shape: 'box', c: [0, 66, 6], h: [0.8, 42, 0.8], n: 3, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [0, 66, -6], h: [0.8, 42, 0.8], n: 3, spin: 1, col: 'truss', fine: true},
			...[34, 50, 66, 82].flatMap(y => [{shape: 'box', c: [0, y, 0], h: [6.6, 0.6, 0.6], n: 3, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [0, y, 0], h: [0.6, 0.6, 6.6], n: 3, spin: 1, col: 'truss', fine: true}]),
			{shape: 'box', c: [0, 28, 0], h: [7, 4, 7], n: 3, spin: 1, col: 'truss'}, {shape: 'box', c: [0, 97, 0], h: [8, 3, 8], n: 3, spin: 1, col: 'truss'},
			{shape: 'ell', c: [10.5, 44, 0], r: [4.5, 9, 4.5], n: 3, spin: 1, col: 'hab', dim: true}, {shape: 'ell', c: [-10.5, 44, 0], r: [4.5, 9, 4.5], n: 3, spin: 1, col: 'hab', dim: true},
			{shape: 'box', c: [0, 60, -17], h: [0.4, 18, 10], n: 3, spin: 1, col: 'radiator'},
			/* each pod: a port at either end, a keel, a lit cupola at its tip and an aerial */
			{shape: 'ell', c: [30.5, 112, 0], r: [3, 7.5, 7.5], n: 3, spin: 1, col: 'hull', fine: true}, {shape: 'ell', c: [-30.5, 112, 0], r: [3, 7.5, 7.5], n: 3, spin: 1, col: 'hull', fine: true},
			{shape: 'box', c: [0, 112, -15.5], h: [19, 2.4, 1.6], n: 3, spin: 1, col: 'truss', fine: true}, {shape: 'ell', c: [0, 124, 0], r: [8, 3.4, 8], n: 3, spin: 1, col: 'window', fine: true},
			{shape: 'box', c: [14, 112, 19], h: [0.5, 0.5, 6], n: 3, spin: 1, col: 'truss', fine: true}, {shape: 'ell', c: [14, 112, 25.5], r: [3.6, 3.6, 1], n: 3, spin: 1, col: 'hull', fine: true},
			/* three wings of panels between the spars, aft */
			{shape: 'box', c: [0, 40, -47], h: [1.2, 18, 1.2], n: 3, rot: 1.0472, spin: 1, col: 'truss'}, {shape: 'box', c: [0, 60, -47], h: [11, 24, 0.4], n: 3, rot: 1.0472, spin: 1, col: 'radiator'}]},
	/* (0.9.8) A Precursor anchorage (the owner, 2026-12-08: "a style fitting the Precursors"). The Rift's old
	   automated docks were drawn as a Trefoil, the powers' small outpost; this is their own: cut, not assembled. A
	   six-sided hub with the Trefoil's own dock (so docking is as it was), three stepped stelae standing out from
	   it, a six-sided ring behind, and a spire aft. The scene uses it for an anchorage's port (play.js); the port
	   itself stays a small outpost in every other way. render.js draws its stone, circuits and lights. */
	anchorage: {name: 'Anchorage', size: 'Precursor anchorage', floor: 112, radius: 140, pads: 'S',
		dock: {z: 40, iris: 12, spins: true},
		parts: [{shape: 'cyl', r: 22, z0: -40, z1: 40, spin: 1, col: 'hull', seg: 6},
			{shape: 'box', c: [0, 50, 0], h: [10, 30, 17], n: 3, spin: 1, col: 'hull'},
			{shape: 'box', c: [0, 96, 0], h: [7, 17, 12], n: 3, spin: 1, col: 'hull'},
			{shape: 'box', c: [0, 123, 0], h: [4, 11, 7], n: 3, spin: 1, col: 'hull'},
			{shape: 'torus', R: 64, a: 5, b: 5, z: -28, seg: 6, rot: Math.PI / 6, spin: 1, col: 'hull', dark: true},
			{shape: 'cyl', r: 9, z0: -96, z1: -40, spin: 1, col: 'hull', seg: 6},
			{shape: 'cyl', r: 4, z0: -128, z1: -96, spin: 1, col: 'hull', seg: 6}]},
	bloom: {name: 'Bloom', size: 'colony port', floor: 150, radius: 180, pads: 'S',
		dock: {z: 104, iris: 12, spins: true},
		parts: [{shape: 'cyl', r: 14, z0: -90, z1: 104, spin: 1, col: 'hull'},
			{shape: 'cyl', r: 2, z0: -130, z1: -90, spin: 1, col: 'truss'},
			{shape: 'box', c: [0, 75, 31], h: [3, 43, 3], n: 4, spin: 1, col: 'truss'},
			{shape: 'ell', c: [0, 138, 31], r: [15, 26, 15], n: 4, spin: 1, col: 'hab'},
			/* The Bloom re-made (as the Trefoil above: its first four parts are the port as it was, the rest is new).
			   The stem: a collar behind the mouth with its approach lamps, three bands, a calyx where the arms meet it, a bulb aft
			   and a dish on the mast */
			{shape: 'cyl', r: 17, z0: 91, z1: 102, spin: 1, col: 'hull', dim: true}, {shape: 'box', c: [0, 15.7, 102.4], h: [1.1, 0.9, 0.6], n: 6, spin: 1, col: 'light', fine: true},
			{shape: 'cyl', r: 16, z0: 58, z1: 64, spin: 1, col: 'hull', dim: true}, {shape: 'cyl', r: 16, z0: -6, z1: 0, spin: 1, col: 'hull', dim: true}, {shape: 'cyl', r: 16.5, z0: -54, z1: -47, spin: 1, col: 'hull', dim: true},
			{shape: 'cyl', r: 22, z0: 23, z1: 39, spin: 1, col: 'hull', dim: true}, {shape: 'cyl', r: 19, z0: -104, z1: -90, spin: 1, col: 'hull', dim: true},
			{shape: 'cyl', r: 7, z0: -119, z1: -117, spin: 1, col: 'truss', fine: true}, {shape: 'cyl', r: 4, z0: -108, z1: -104, spin: 1, col: 'truss', fine: true},
			{shape: 'box', c: [0, 15, 77], h: [4, 1.4, 10], n: 4, rot: 0.7854, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [0, 15, -24], h: [3.5, 1.4, 14], n: 4, spin: 1, col: 'truss', fine: true},
			{shape: 'box', c: [0, 15, -72], h: [5, 1.6, 9], n: 4, rot: 0.7854, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [0, 15, 12], h: [2.5, 1.2, 7], n: 4, rot: 0.7854, spin: 1, col: 'truss', fine: true},
			/* each arm a cage: four rails and a brace every 16 m, a root and a collar, two tanks below the pod */
			{shape: 'box', c: [5.5, 75, 31], h: [0.8, 41, 0.8], n: 4, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [-5.5, 75, 31], h: [0.8, 41, 0.8], n: 4, spin: 1, col: 'truss', fine: true},
			{shape: 'box', c: [0, 75, 36.5], h: [0.8, 41, 0.8], n: 4, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [0, 75, 25.5], h: [0.8, 41, 0.8], n: 4, spin: 1, col: 'truss', fine: true},
			...[46, 62, 78, 94].flatMap(y => [{shape: 'box', c: [0, y, 31], h: [6.1, 0.6, 0.6], n: 4, spin: 1, col: 'truss', fine: true}, {shape: 'box', c: [0, y, 31], h: [0.6, 0.6, 6.1], n: 4, spin: 1, col: 'truss', fine: true}]),
			{shape: 'box', c: [0, 27, 31], h: [6, 5, 6], n: 4, spin: 1, col: 'truss'}, {shape: 'box', c: [0, 110, 31], h: [8, 3, 8], n: 4, spin: 1, col: 'truss'},
			{shape: 'ell', c: [9.5, 100, 31], r: [4, 7.5, 4], n: 4, spin: 1, col: 'hab', dim: true}, {shape: 'ell', c: [-9.5, 100, 31], r: [4, 7.5, 4], n: 4, spin: 1, col: 'hab', dim: true},
			/* each pod a flower's head: a leaf of panels on either side on its strut, a port fore and aft, a lit cupola at its tip */
			{shape: 'box', c: [25, 138, 31], h: [9, 20, 0.4], n: 4, spin: 1, col: 'radiator'}, {shape: 'box', c: [-25, 138, 31], h: [9, 20, 0.4], n: 4, spin: 1, col: 'radiator'},
			{shape: 'box', c: [0, 138, 31], h: [17, 0.8, 0.8], n: 4, spin: 1, col: 'truss', fine: true},
			{shape: 'ell', c: [0, 138, 46.5], r: [6, 6, 2.4], n: 4, spin: 1, col: 'hull', fine: true}, {shape: 'ell', c: [0, 138, 15.5], r: [6, 6, 2.4], n: 4, spin: 1, col: 'hull', fine: true},
			{shape: 'ell', c: [0, 160.5, 31], r: [7, 3.2, 7], n: 4, spin: 1, col: 'window', fine: true},
			/* four sepals of radiators aft, between the arms */
			{shape: 'box', c: [0, 30, -70], h: [1.2, 14, 1.2], n: 4, rot: 0.7854, spin: 1, col: 'truss'}, {shape: 'box', c: [0, 52, -70], h: [0.4, 26, 15], n: 4, rot: 0.7854, spin: 1, col: 'radiator'}]},
	lantern: {name: 'Lantern', size: 'system port', floor: 224, radius: 260, pads: 'S, M',
		dock: {z: 118, iris: 22, spins: false},
		parts: [{shape: 'cyl', r: 40, z0: -100, z1: 118, spin: 0, col: 'hull'},
			{shape: 'torus', R: 224, a: 18, b: 18, z: 55, seg: 6, spin: 1, col: 'hab'},
			{shape: 'torus', R: 224, a: 18, b: 18, z: -25, seg: 6, spin: -1, col: 'hab'},
			{shape: 'box', c: [0, 126, 55], h: [3, 83, 3], n: 6, spin: 1, col: 'truss'},
			{shape: 'box', c: [0, 126, -25], h: [3, 83, 3], n: 6, spin: -1, col: 'truss'},
			{shape: 'box', c: [95, 0, -76], h: [55, 2, 4], n: 2, spin: 0, col: 'radiator'},
			{shape: 'box', c: [85, 0, -92], h: [45, 2, 4], n: 2, spin: 0, col: 'radiator'}]},
	/* (0.9.98; the owner, 2026-12-23: "starports built using large asteroids as the shell and typically found within
	   asteroid fields") an asteroid port: a hollowed asteroid some 900 m across that does not turn, the dock a slot in a
	   collar on its upper face (clear of the field it sits in); round its waist, on a bearing band, a habitat ring
	   that does turn; domes on its upper slopes; a mast and radiators below */
	geode: {name: 'Geode', size: 'asteroid port', floor: 600, radius: 640, pads: 'S, M, L', field: true,
		dock: {z: 470, slot: [140, 52], spins: false},
		parts: [{shape: 'rock', c: [0, 0, 0], r: [430, 400, 440], seed: 11, spin: 0, col: 'rock'},
			{shape: 'cyl', r: 135, z0: 380, z1: 470, spin: 0, col: 'dock'},
			{shape: 'torus', R: 446, a: 10, b: 16, z: -40, seg: 24, spin: 0, col: 'hull', dark: true},
			{shape: 'torus', R: 600, a: 26, b: 22, z: -40, seg: 12, spin: 1, col: 'hab'},
			{shape: 'box', c: [0, 520, -40], h: [4, 64, 4], n: 6, spin: 1, col: 'truss'},
			{shape: 'ell', c: [0, 318, 250], r: [62, 62, 44], n: 3, spin: 0, col: 'hab'},
			{shape: 'cyl', r: 14, z0: -530, z1: -425, spin: 0, col: 'truss'},
			{shape: 'box', c: [72, 0, -492], h: [54, 2, 26], n: 4, spin: 0, col: 'radiator'}]},
	halo: {name: 'Halo', size: 'capital port', floor: 900, radius: 960, pads: 'S, M, L',
		dock: {z: 330, slot: [140, 52], spins: false},
		parts: [{shape: 'torus', R: 900, a: 30, b: 90, z: 0, seg: 12, spin: 1, col: 'hab'},
			{shape: 'box', c: [0, 510, 0], h: [8, 360, 8], n: 6, spin: 1, col: 'truss'},
			{shape: 'cyl', r: 150, z0: -260, z1: 260, spin: 1, col: 'hull'},
			{shape: 'cyl', r: 110, z0: 260, z1: 330, spin: 0, col: 'dock'}]}
};
/* spin rate for 1 g at the floor (rad/s) */
/* ---------- (the owner, 2026-12-25) the drydock ----------
   "Large and X-Large ships will be able to dock at a Drydock, an orbital structure built as a separate but complementary
   structure to an orbital port that is positionally locked at 1.5-2km away within the same instance. The entrance to the
   drydock will face away from the starport in the opposite direction and entering it with a Large or X-Large ship will grant
   access to the starport's services and contacts the same as docking with the starport itself."
   A hall that does not turn, 760 m across, its mouth a slot 560 m by 320 m (a hull of up to 1,000 m passes: inMouth), gantries
   down its sides, control pods, radiators and a mast behind. It stands DRY.off from its port's centre, to the port's side (its
   x), and its mouth looks straight away from the port, so the two ports' traffic never crosses. Not one of the port classes
   (STATION): it has no people, pads of its own or spin; the port's controller gives its berths (traffic.js). */
const DRYDOCK = {name: 'Drydock', size: 'L and XL berths', radius: 520, pads: 'L, XL', drydock: true,
	dock: {z: 300, slot: [560, 320], spins: false, deep: 0.25},   /* (deep: docked with a quarter of the hull's length inside, not at its centre's crossing: plan Part 2) */
	parts: [{shape: 'cyl', r: 420, z0: 120, z1: 300, spin: 0, col: 'dock'},
		{shape: 'cyl', r: 380, z0: -300, z1: 120, spin: 0, col: 'hull'},
		{shape: 'box', c: [0, 440, -90], h: [10, 62, 200], n: 4, spin: 0, col: 'truss'},
		{shape: 'ell', c: [0, 452, 70], r: [36, 30, 62], n: 2, spin: 0, col: 'hab'},
		{shape: 'box', c: [150, 0, -362], h: [110, 3, 52], n: 2, spin: 0, col: 'radiator'},
		{shape: 'cyl', r: 12, z0: -430, z1: -300, spin: 0, col: 'truss'}]};
/* (the owner, 2026-12-25: "The Anchorage will have a Drydock constructed nearby"; plan Part 6) a Precursor anchorage's: cut, not
   assembled, as the anchorage is: a six-sided hall with the same mouth, three stepped stelae down its sides, a spire aft; no pods,
   no radiators, and none of the powers' lights (play.js draws its stone and circuits as the anchorage's) */
const DRYDOCK_PREC = {name: 'Drydock', size: 'Precursor drydock', radius: 560, pads: 'L, XL', drydock: true, prec: true,
	dock: {z: 300, slot: [560, 320], spins: false, deep: 0.25},
	parts: [{shape: 'cyl', r: 420, z0: 120, z1: 300, spin: 0, col: 'dock', seg: 6},
		{shape: 'cyl', r: 380, z0: -300, z1: 120, spin: 0, col: 'hull', seg: 6},
		{shape: 'box', c: [0, 430, -40], h: [40, 70, 170], n: 3, spin: 0, col: 'hull'},
		{shape: 'box', c: [0, 500, -40], h: [26, 40, 110], n: 3, spin: 0, col: 'hull'},
		{shape: 'box', c: [0, 540, -40], h: [14, 20, 60], n: 3, spin: 0, col: 'hull'},
		{shape: 'cyl', r: 90, z0: -420, z1: -300, spin: 0, col: 'hull', seg: 6},
		{shape: 'cyl', r: 34, z0: -540, z1: -420, spin: 0, col: 'hull', seg: 6}]};
const DRY = {off: 1750, pop: 100000};
/* (the owner, 2026-12-25) "Drydocks will only appear in systems with a sufficient population count by default, or as a separately
   constructed assets by pilots in their colonies." By default: a system of DRY.pop people or more (travel.js population: the
   capitals, the system ports, the colony ports and the asteroid ports, not the small outposts' few thousand). A pilot's own
   colony has none until one is built there (own: its port is a pilot's; built: they have built it. Building it is to come:
   docs/plan-rifthelm-drydock-sectors.md) */
const drydockBy = (pop, own, built, anchorage) => anchorage ? true : own ? !!built : (pop || 0) >= DRY.pop;   /* (an anchorage's is the Precursors' own: whatever the head count) */
/* which classes of port can have one: every one (a Precursor anchorage's is of its own kind) */
const hasDrydock = cls => !!STATION[cls];
/* a port's drydock, placed: beside the port, its mouth away from it */
function drydockOf(station) {
	if (!station || !hasDrydock(station.cls)) return null;
	const def = station.cls == 'anchorage' ? DRYDOCK_PREC : DRYDOCK, axis = station.x, c = add(station.c, mul(axis, DRY.off)), xAx = norm(cross(station.axis, axis)), yAx = cross(axis, xAx);
	return {cls: 'drydock', def, name: station.name + ' ' + def.name, c, axis, x: xAx, y: yAx, spin: 0, parts: partsOfDef(def), world: station.world, field: station.field, of: station, drydock: true};
}
/* does a hull pass a port's mouth? (as inMouth: the ship's centre on the axis, three tenths of its radius to spare each side) */
const mouthTakes = (def, length) => { const D = def.dock, r = Math.max(2, length / 2) * 0.3; return D.iris ? r < D.iris : r < Math.min(D.slot[0], D.slot[1]) / 2 };
const spinOf = cls => Math.sqrt(G0 / STATION[cls].floor);
/* every part, its repeats placed (each with its own rotation about z) */
function partsOf(cls) { return partsOfDef(STATION[cls]) }
function partsOfDef(def) {
	const out = [];
	def.parts.forEach((p, pi) => { const n = p.n || 1; for (let k = 0; k < n; k++) out.push(Object.assign({}, p, {rot: (p.rot || 0) + k * 2 * Math.PI / n, n: 1, pi})) });   /* (0.7.7: pi, the part's place in its class, for its skin) */
	return out;
}


/* ---------- a port's economy, built on to it (docs/plan-rifthelm-fights-and-looks.md, Part 4) ----------
   The owner's notes, 2026-12-30: "Starport designs will be completely overhauled, with skins/models being refined. Models will
   have different features/structures depending on the orbited planet's economy. (hab. rings for agricultural, computer racks &
   tesla coils for high-tech, blast furnaces for industrial, etc.)"
   Each economy has a works, built on to the port's aft end, behind its hub and on its axis, so the docking mouth, the lane in
   to it and everything a pilot flies round are where they were. ECON_AT: where each class of port has the room: z, its aft
   end; L, how far back the works may reach; R, how far out; spin, the group it turns with. Every works stays inside the
   port's own radius (checked). ECON_KIT: the works, in shares of that room: z 0 (against the port) to 1 (farthest aft), r 0
   to 1 (out). A part is a stem or collar on the axis (cyl), a ring (torus), or n bodies round the axis (box, ell).
   They are parts like any other: solid, lit, drawn near and far. */
const ECON_AT = {trefoil: {z: -40, L: 85, R: 55, spin: 1}, bloom: {z: -92, L: 75, R: 55, spin: 1}, lantern: {z: -100, L: 130, R: 110, spin: 0}, geode: {z: -530, L: 80, R: 180, spin: 0}, halo: {z: -260, L: 380, R: 420, spin: 1}};
const ECON_KIT = {
	/* habitat rings and glasshouses */
	agriculture: [{s: 'cyl', r: 0.1, z: [0, 1], col: 'hull'}, {s: 'torus', R: 0.78, a: 0.13, b: 0.1, z: 0.32, col: 'glass'}, {s: 'box', at: 0.4, z: 0.32, h: [0.02, 0.36, 0.02], n: 4, col: 'truss'},
		{s: 'torus', R: 0.52, a: 0.1, b: 0.08, z: 0.68, col: 'glass'}, {s: 'box', at: 0.28, z: 0.68, h: [0.02, 0.22, 0.02], n: 4, rot: 0.785, col: 'truss'}, {s: 'ell', at: 0, z: 0.93, r: [0.24, 0.24, 0.09], col: 'glass'}],
	/* computer racks and tesla coils */
	hightech: [{s: 'cyl', r: 0.13, z: [0, 0.9], col: 'hull'}, {s: 'box', at: 0.46, z: 0.42, h: [0.13, 0.1, 0.34], n: 4, col: 'rack'}, {s: 'box', at: 0.46, z: 0.42, h: [0.135, 0.03, 0.3], n: 4, col: 'window'},
		{s: 'box', at: 0.86, z: 0.5, h: [0.025, 0.025, 0.44], n: 3, rot: 0.52, col: 'truss'}, {s: 'ell', at: 0.86, z: 0.96, r: [0.09, 0.09, 0.05], n: 3, rot: 0.52, col: 'coil'}, {s: 'torus', R: 0.86, a: 0.02, b: 0.015, z: 0.6, col: 'coil'}],
	/* blast furnaces and stacks */
	industrial: [{s: 'cyl', r: 0.16, z: [0, 0.8], col: 'hull'}, {s: 'ell', at: 0.5, z: 0.42, r: [0.27, 0.27, 0.36], n: 3, col: 'rack'}, {s: 'ell', at: 0.5, z: 0.8, r: [0.17, 0.17, 0.06], n: 3, col: 'furnace'},
		{s: 'box', at: 0.9, z: 0.5, h: [0.045, 0.045, 0.48], n: 3, rot: 1.047, col: 'truss'}, {s: 'ell', at: 0.9, z: 0.99, r: [0.05, 0.05, 0.02], n: 3, rot: 1.047, col: 'furnace'}, {s: 'box', at: 0.72, z: 0.16, h: [0.012, 0.26, 0.1], n: 6, col: 'radiator'}],
	/* ore hoppers and conveyors */
	extraction: [{s: 'cyl', r: 0.12, z: [0, 0.85], col: 'hull'}, {s: 'box', at: 0.62, z: 0.4, h: [0.2, 0.18, 0.26], n: 4, col: 'ore'}, {s: 'box', at: 0.3, z: 0.4, h: [0.03, 0.3, 0.03], n: 4, col: 'truss'},
		{s: 'box', at: 0.62, z: 0.74, h: [0.1, 0.1, 0.08], n: 4, col: 'truss'}, {s: 'ell', at: 0, z: 0.92, r: [0.36, 0.3, 0.09], col: 'ore'}],
	ice: [{s: 'cyl', r: 0.12, z: [0, 0.85], col: 'hull'}, {s: 'box', at: 0.62, z: 0.4, h: [0.2, 0.18, 0.26], n: 4, col: 'ice'}, {s: 'box', at: 0.3, z: 0.4, h: [0.03, 0.3, 0.03], n: 4, col: 'truss'},
		{s: 'box', at: 0.62, z: 0.74, h: [0.1, 0.1, 0.08], n: 4, col: 'truss'}, {s: 'ell', at: 0, z: 0.92, r: [0.36, 0.3, 0.09], col: 'ice'}],
	/* tanks and flare towers */
	refinery: [{s: 'cyl', r: 0.09, z: [0, 0.98], col: 'hull'}, {s: 'ell', at: 0.56, z: 0.33, r: [0.27, 0.27, 0.27], n: 4, col: 'tank'}, {s: 'torus', R: 0.56, a: 0.03, b: 0.02, z: 0.33, col: 'truss'},
		{s: 'ell', at: 0.48, z: 0.72, r: [0.19, 0.19, 0.19], n: 4, rot: 0.785, col: 'tank'}, {s: 'ell', at: 0, z: 1, r: [0.06, 0.06, 0.03], col: 'furnace'}],
	/* armour, gun galleries and hangars */
	military: [{s: 'cyl', r: 0.68, z: [0.12, 0.5], seg: 8, col: 'armor'}, {s: 'box', at: 0.82, z: 0.31, h: [0.09, 0.12, 0.1], n: 8, col: 'rack'}, {s: 'cyl', r: 0.44, z: [0.5, 0.92], seg: 6, col: 'armor'},
		{s: 'box', at: 0.45, z: 0.72, h: [0.16, 0.012, 0.09], n: 3, col: 'light'}, {s: 'cyl', r: 0.2, z: [0, 0.12], col: 'hull'}],
	/* promenades and viewing domes */
	tourism: [{s: 'cyl', r: 0.1, z: [0, 0.8], col: 'hull'}, {s: 'torus', R: 0.8, a: 0.1, b: 0.08, z: 0.34, col: 'hab'}, {s: 'box', at: 0.4, z: 0.34, h: [0.02, 0.38, 0.02], n: 5, col: 'truss'},
		{s: 'ell', at: 0.8, z: 0.34, r: [0.17, 0.17, 0.12], n: 5, rot: 0.628, col: 'dome'}, {s: 'ell', at: 0, z: 0.84, r: [0.36, 0.36, 0.15], col: 'dome'}],
	/* patched plating and hidden berths */
	contraband: [{s: 'cyl', r: 0.08, z: [0, 0.9], col: 'truss'}, {s: 'box', at: 0.42, z: 0.3, h: [0.3, 0.24, 0.2], rot: 0.4, col: 'patch'}, {s: 'box', at: 0.58, z: 0.58, h: [0.2, 0.3, 0.14], rot: 2.5, col: 'patch'},
		{s: 'box', at: 0.34, z: 0.8, h: [0.26, 0.16, 0.11], rot: 4.4, col: 'rack'}, {s: 'box', at: 0.5, z: 0.8, h: [0.02, 0.1, 0.06], rot: 4.4, col: 'light'}]};
const ECON_MAIN = mix => { let best = null; for (const e in mix || {}) if (ECON_KIT[e] && (best == null || mix[e] > mix[best])) best = e; return best };
function econParts(cls, econ) {
	const A = ECON_AT[cls], K = ECON_KIT[econ]; if (!A || !K) return [];
	const zOf = z => A.z - z * A.L, out = [];
	K.forEach((k, ki) => {
		let p;
		if (k.s == 'cyl') p = {shape: 'cyl', r: k.r * A.R, z0: zOf(k.z[1]), z1: zOf(k.z[0]), seg: k.seg};
		else if (k.s == 'torus') p = {shape: 'torus', R: k.R * A.R, a: k.a * A.R, b: k.b * A.L, z: zOf(k.z), seg: 16, dark: k.col != 'hab'};
		else if (k.s == 'box') p = {shape: 'box', c: [0, k.at * A.R, zOf(k.z)], h: [k.h[0] * A.R, k.h[1] * A.R, k.h[2] * A.L]};
		else p = {shape: 'ell', c: [0, k.at * A.R, zOf(k.z)], r: [k.r[0] * A.R, k.r[1] * A.R, k.r[2] * A.L]};
		const n = k.n || 1; for (let i = 0; i < n; i++) out.push(Object.assign({}, p, {col: k.col, spin: A.spin, rot: (k.rot || 0) + i * 2 * Math.PI / n, n: 1, pi: 'e' + ki, econ}));
	});
	return out;
}
/* how far a part reaches from the port's middle (for the check that a works stays inside its port) */
function partReach(p) { if (p.shape == 'cyl') return Math.hypot(p.r, Math.max(Math.abs(p.z0), Math.abs(p.z1))); if (p.shape == 'torus') return Math.hypot(p.R + p.a, Math.abs(p.z) + p.b); const h = p.h || p.r; return Math.hypot(Math.hypot(p.c[0], p.c[1]) + Math.hypot(h[0], h[1]), Math.abs(p.c[2]) + h[2]) }

/* ---------- signed distances (local, unspun) ---------- */
function sdPart(p, q) {
	const v = rotZ(q, -p.rot);
	switch (p.shape) {
		case 'cyl': { const d = Math.hypot(v[0], v[1]) - p.r, e = Math.max(p.z0 - v[2], v[2] - p.z1); return d > 0 && e > 0 ? Math.hypot(d, e) : Math.max(d, e) }
		case 'torus': { const a = (Math.hypot(v[0], v[1]) - p.R) / p.a, b = (v[2] - p.z) / p.b; return (Math.hypot(a, b) - 1) * Math.min(p.a, p.b) }
		case 'box': { const d = [0, 1, 2].map(i => Math.abs(v[i] - p.c[i]) - p.h[i]), o = len(d.map(x => Math.max(x, 0))); return o + Math.min(Math.max(d[0], d[1], d[2]), 0) }
		case 'ell': case 'rock': { const d = [0, 1, 2].map(i => (v[i] - p.c[i]) / p.r[i]); return (len(d) - 1) * Math.min(...p.r) }
	}
	return 1e9;
}

/* ---------- the system ---------- */
/* (0.9.103; the owner, 2026-12-24: "Orbital starports are traveling in orbit too fast. They need to go about a twentieth of
   the speed") a port in orbit holds still and its world turns under it, so how fast it passes over the ground is how fast the
   world turns: hundreds of metres a second at many, kilometres a second at a gas giant. While you fly, a world turns at a
   twentieth of its own rate. The galaxy's days count in full (turnOf), so a world's day is as long as it says from one day to
   the next, and a locked world keeps its face to its star */
const PACE = 1 / 20;
/* opts: day (orbits), port (station class), portWorld (the planet the port orbits: its name or index; the last
   planet if not given) */
function build(star, opts) {
	opts = opts || {};
	const day = opts.day || 0, sys = G.system(star), r = G.rng(G.hashStr('scene:' + star.id));
	/* a black hole: its horizon (2.95 km a sun), a wormhole's throat; the ship's safety holds it off (play.js) */
	const bh = star.kind == 'black hole';
	const bodies = [{kind: 'star', name: star.name, cls: star.cls, Ms: star.M, pos: [0, 0, 0], radius: bh ? 2953 * star.M : Math.max(0.01, star.R) * RSUN_S, T: star.T, L: star.L, bh}];
	if (star.companion && star.companion.kind == 'star') {
		const a = Math.exp(Math.log(20) + r() * Math.log(10)) * AU_S, th = r() * 2 * Math.PI;
		bodies.push({kind: 'star', name: star.name + ' B', cls: star.companion.cls, pos: [a * Math.cos(th), a * Math.sin(th), a * 0.05 * (r() - 0.5)], radius: Math.max(0.01, star.companion.R) * RSUN_S, T: star.companion.T, L: star.companion.L, companion: true});
	}
	for (const pl of sys.planets) {
		/* a companion's worlds orbit it (their own draws, so the primary's stay put) */
		const B = pl.host == 'B' ? bodies.find(b => b.companion) : null, rr = B ? G.rng(G.hashStr('orbitB:' + pl.name)) : r, hostM = B ? star.companion.M : star.M, o = B ? B.pos : [0, 0, 0];
		const P = (pl.year || Math.sqrt(Math.pow(pl.a, 3) / Math.max(0.05, hostM)) * 365.25) * TS, th = rr() * 2 * Math.PI + 2 * Math.PI * day / P, inc = (rr() - 0.5) * 0.06;
		const a = pl.a * AU_S;
		/* tilt: drawn per planet from its own seed (the orbits above keep theirs); its day (one turn, in days, from
		   the galaxy model: negative turns backwards) */
		const q = G.rng(G.hashStr('spin:' + pl.name)), tilt = (pl.locked ? 0.02 : 0.45) * q(), az = q() * 2 * Math.PI;
		const axis = [Math.sin(tilt) * Math.cos(az), Math.sin(tilt) * Math.sin(az), Math.cos(tilt)];
		q(); const dayLen = pl.locked ? P : (pl.day || 1) * TS;
		bodies.push({kind: 'planet', name: pl.name, type: pl.type, pos: [o[0] + a * Math.cos(th), o[1] + a * Math.sin(th), o[2] + a * Math.sin(inc) * Math.sin(th)], radius: pl.R * RE_S, g: pl.g, M: pl.M, karman: karmanOf(pl.M), Ts: pl.Ts, ring: pl.ring, ringDensity: pl.ringDensity, ringRes: pl.ringRes || null, host: pl.host || null, life: pl.life, seed: G.hashStr(pl.name),
			atmo: !!pl.atmo, locked: !!pl.locked, axis, pace: PACE, period: dayLen * 86400, phase: q() * 2 * Math.PI, src: pl});
	}
	/* moons: around their planets, tidally locked, at their distances in planet radii (their own draws), each in its
	   real month (the galaxy model's year for a moon: Kepler's law round its planet's mass) */
	for (const pb of bodies.filter(b => b.kind == 'planet' && b.src.moons && b.src.moons.length)) for (const mo of pb.src.moons) {
		const month = (mo.year || (2 + mo.dist * 0.4)) * TS, q = G.rng(G.hashStr('moon:' + mo.name)), th = q() * 2 * Math.PI + 2 * Math.PI * day / month, r0 = pb.radius * mo.dist;
		bodies.push({kind: 'planet', name: mo.name, type: mo.type, pos: [pb.pos[0] + r0 * Math.cos(th), pb.pos[1] + r0 * Math.sin(th), pb.pos[2] + r0 * 0.05 * (q() - 0.5)], radius: mo.R * RE_S, g: mo.g, M: mo.M, karman: karmanOf(mo.M), Ts: mo.Ts, ring: null, host: pb.host, parent: pb.name, life: 0, seed: G.hashStr(mo.name),
			atmo: !!mo.atmo, locked: true, axis: [0, 0, 1], pace: PACE, period: 86400 * month, phase: q() * 2 * Math.PI, src: mo});
	}
	/* at the world scale the ground keeps its full height, so a solid world's line is at least 2 km over its highest
	   ground (terrain.js bound) */
	for (const b of bodies) if (b.kind == 'planet' && !(b.src && b.src.gas) && Te()) b.karman = Math.max(b.karman, Te().bound(b) + 2000);
	const planets = bodies.filter(b => b.kind == 'planet');
	const prim = planets.filter(b => !b.host && !b.parent);
	const portWorld = (opts.portWorld != null ? (typeof opts.portWorld == 'string' ? planets.find(b => b.name == opts.portWorld) : prim[opts.portWorld]) : null) || prim[prim.length - 1] || planets[planets.length - 1] || null;
	/* no port: opts.port === null (most of the galaxy) */
	if (opts.port === null) return {star, bodies, station: null, day};
	const cls = opts.port || 'halo';
	/* the port: in orbit at one planetary radius up (two if the world has rings), on the day side; its axis points out from the planet, so the
	   mouth faces open space */
	let c, axis;
	if (portWorld) {
		const toStar = norm(mul(portWorld.pos, -1)), side = norm(cross(toStar, [0, 0, 1])), u = norm(add(mul(toStar, 0.8), mul(side, 0.6)));
		/* (and always above the world's Kármán line, where its gravity starts: a heavy giant's reaches past one radius) */
		c = add(portWorld.pos, mul(u, Math.max(portWorld.radius * (portWorld.ring ? 3 : 2), portWorld.radius + 1.5 * portWorld.karman))); axis = u;   /* clear of any rings (they reach 2.3 radii) */
	} else { c = [AU_S, 0, 0]; axis = [-1, 0, 0] }
	/* (0.9.98) a port in an asteroid field (an asteroid port): in its world's ring, in the densest band clear of the
	   world's hold, or at a belt's charted site; its mouth out of the field's sheet. Where the field cannot take it, it
	   stays in the orbit above */
	let field = null;
	if (opts.portField && STATION[cls].field) {
		const at = fieldSite(star, bodies, opts.portField, portWorld);
		if (at) { c = at.c; axis = at.axis; field = at.field }
	}
	const xAx = norm(cross([0, 0, 1], axis).every(v => Math.abs(v) < 1e-9) ? [1, 0, 0] : cross([0, 0, 1], axis)), yAx = cross(axis, xAx);
	const inBelt = field && field.belt;
	const station = {cls, def: STATION[cls], name: (inBelt ? field.name : portWorld ? portWorld.name : star.name) + ' ' + STATION[cls].name, c, axis, x: xAx, y: yAx, spin: spinOf(cls), parts: partsOf(cls).concat(econParts(cls, opts.econ)), econ: ECON_AT[cls] && ECON_KIT[opts.econ] ? opts.econ : null, world: inBelt ? null : portWorld, field: field ? field.id : null};
	return {star, bodies, station, drydock: opts.drydock === false ? null : drydockOf(station), day};
}
/* ---------- (0.9.98) where an asteroid port sits ---------- */
const Rg = () => isNode ? require('./rings.js') : root.RiftRings, Mi = () => isNode ? require('./mining.js') : root.RiftMining;
const GEODE = {clear: 1.05, off: 0};   /* how far over the world's hold (its radius and Kármán line) the band's middle must be */
/* the band of a ringed world's ring that can hold a port: stone or metal (an ice ring's bergs are no shell), not a gap,
   its middle clear of the world's hold; the densest first, then the outermost. b: {name, radius, karman, ring,
   ringDensity, seed} (a scene's body, or the same numbers from the galaxy's planet). null: none */
function geodeBand(b) {
	if (!b || !b.ring || b.ring == 'Ice' || !Rg()) return null;
	const B = Rg().bands(b.seed == null ? G.hashStr(b.name) : b.seed, b.ringDensity), rank = {dense: 2, moderate: 1, sparse: 0}, need = (b.radius + (b.karman || 0)) * GEODE.clear / b.radius;
	const ok = B.filter(x => !x.gap && (x.r0 + x.r1) / 2 >= need);
	return ok.sort((x, y) => (rank[y.density] - rank[x.density]) || (y.r0 - x.r0))[0] || null;
}
/* the same question of a planet as the galaxy gives it (no scene built): travel.js and colonies.js ask it */
const geodeWorld = pl => !!pl && !!pl.ring && !!geodeBand({name: pl.name, radius: pl.R * RE_S, karman: karmanOf(pl.M), ring: pl.ring, ringDensity: pl.ringDensity, seed: G.hashStr(pl.name)});
/* the place: {c, axis, field: {id, name, belt}} or null. which: 'ring' (the port world's), or a belt's id */
function fieldSite(star, bodies, which, portWorld) {
	if (which == 'ring') {
		const b = portWorld, B = geodeBand(b); if (!B) return null;
		const ring = Rg().ringOf(b, star), a = G.rng(G.hashStr('geode:' + b.name))() * 2 * Math.PI;
		return {c: Rg().worldAt(ring, (B.r0 + B.r1) / 2 * ring.R, a, 0), axis: ring.ax, field: {id: ring.id, name: ring.name, belt: false}};
	}
	if (!Mi()) return null;
	const f = Mi().fields({bodies}, star).find(x => x.id == which && x.belt == x.id);
	return f ? {c: f.pos.slice(), axis: norm(f.normal), field: {id: f.id, name: f.name, belt: true}} : null;
}

/* how far round a planet has turned (radians) at a game time: days since the epoch plus seconds */
const turnOf = (b, day, t) => b.period ? b.phase + 2 * Math.PI * ((day * 86400) % b.period + (t * (b.pace || 1)) % b.period) / b.period : 0;
/* a planet's frame: its axis as z, and an x and y perpendicular, turned by its rotation */
function bodyFrame(b, ang) {
	const z = b.axis || [0, 0, 1], x0 = norm(Math.abs(z[2]) < 0.9 ? cross([0, 0, 1], z) : cross([1, 0, 0], z)), y0 = cross(z, x0), c = Math.cos(ang || 0), s = Math.sin(ang || 0);
	return {x: add(mul(x0, c), mul(y0, s)), y: add(mul(x0, -s), mul(y0, c)), z};
}
/* station-local coordinates of a world point (unspun), and back */
const toLocal = (st, p) => { const d = sub(p, st.c); return [dot(d, st.x), dot(d, st.y), dot(d, st.axis)] };
const toWorldPt = (st, l) => add(st.c, add(add(mul(st.x, l[0]), mul(st.y, l[1])), mul(st.axis, l[2])));
const toWorldDir = (st, l) => add(add(mul(st.x, l[0]), mul(st.y, l[1])), mul(st.axis, l[2]));
/* the angle a spinning part has turned to at time t */
const angleAt = (st, t, spin) => spin * st.spin * t;
/* the frame flight assist flies in near the port: its spin only where the dock turns */
function frame(st) { return {c: st.c, v: [0, 0, 0], w: st.def.dock.spins ? mul(st.axis, st.spin) : [0, 0, 0]} }

/* (0.9.103) the frame a pilot's flight assist flies in near a port. A spinning dock's frame only on the run in to the mouth and
   inside it, where a ship turns with it: farther off it went round faster than any ship can fly (1,500 m/s at 5 km), and
   flight assist, chasing it, flung a ship holding still round the port, which looked like the port racing round its orbit */
const RUNIN = {rho: 40, cone: 0.05, back: 80, out: 1000};
function nearFrame(st, p) {
	const D = st.def.dock; if (!D.spins) return frame(st);
	const L = toLocal(st, p), z = L[2] - D.z;
	return z > -RUNIN.back && z < RUNIN.out && Math.hypot(L[0], L[1]) < RUNIN.rho + RUNIN.cone * Math.max(0, z) ? frame(st) : {c: st.c, v: [0, 0, 0], w: [0, 0, 0]};
}

/* the closest part to a point at time t: distance (m, negative inside), the part, and the outward normal (world) */
function nearestPart(st, p, t) {
	const L = toLocal(st, p);
	let best = {d: 1e18, part: null};
	for (const part of st.parts) {
		if (part.fine) continue;
		const q = rotZ(L, -angleAt(st, t, part.spin)), d = sdPart(part, q);
		if (d < best.d) best = {d, part, q};
	}
	if (best.part) {
		const e = 0.5, sp = best.part, q = best.q, n = [0, 1, 2].map(i => { const a = q.slice(), b = q.slice(); a[i] += e; b[i] -= e; return sdPart(sp, a) - sdPart(sp, b) });
		best.normal = norm(toWorldDir(st, rotZ(n, angleAt(st, t, sp.spin))));
	}
	return best;
}
/* the velocity a spinning part has at a world point */
function partVelocity(st, p, part) { return part && part.spin ? cross(mul(st.axis, part.spin * st.spin), sub(p, st.c)) : [0, 0, 0] }

/* ---------- docking ---------- */
/* is the point in the dock mouth (just outside to just inside the mouth plane)? */
function inMouth(st, p, t, shipR) {
	const D = st.def.dock, L = toLocal(st, p);
	if (L[2] > D.z + Math.max(10, shipR) || L[2] < D.z - 40 - (D.deep ? shipR * 2 * D.deep : 0)) return false;
	const q = D.spins ? rotZ(L, -st.spin * t) : L;
	return D.iris ? Math.hypot(q[0], q[1]) < D.iris - shipR * 0.3 : Math.abs(q[0]) < D.slot[0] / 2 - shipR * 0.3 && Math.abs(q[1]) < D.slot[1] / 2 - shipR * 0.3;
}
const DOCK = {speed: 60, align: 30, spin: 0.08};   /* m/s relative, degrees off the axis, rad/s of spin mismatch */
/* a ship (flight.js state) at the mouth: {ok} once it's through, or why not */
function dockCheck(st, s, t, clearance) {
	const shipR = s.radius || 5, D = st.def.dock;
	if (!inMouth(st, s.p, t, shipR)) return null;
	const L = toLocal(st, s.p);
	const rel = Fl.relative(s, frame(st)), speed = len(rel.v);
	const nose = Fl.forward(s), along = -dot(nose, st.axis), off = Math.acos(Math.max(-1, Math.min(1, along))) * 180 / Math.PI;
	const spinErr = D.spins ? len(rel.w) : 0;
	if (!clearance) return {ok: false, why: 'clearance', speed};
	if (speed > DOCK.speed) return {ok: false, why: 'speed', speed};
	if (off > DOCK.align) return {ok: false, why: 'align', off};
	if (spinErr > DOCK.spin) return {ok: false, why: 'spin', spinErr};
	return L[2] <= D.z - (D.deep ? shipR * 2 * D.deep : 0) ? {ok: true} : {ok: null, through: false};   /* (a drydock: with a quarter of its length inside) */
}

/* ---------- collisions: the ship as a sphere; returns the impact (relative speed into the surface) ---------- */
function collide(scene, s, t) {
	const shipR = s.radius || 5;
	/* planets and stars */
	for (const b of scene.bodies) {
		const d = sub(s.p, b.pos), r = len(d);
		if (r < b.radius + shipR) return {what: b, kind: b.kind, normal: norm(d), depth: b.radius + shipR - r, impact: Math.max(0, -dot(s.v, norm(d)))};
	}
	for (const st of [scene.station, scene.drydock]) {   /* (the port, and its drydock) */
		if (!st || len(sub(s.p, st.c)) > st.def.radius + 200 + shipR) continue;
		if (inMouth(st, s.p, t, shipR)) continue;   /* the mouth is open: dockCheck decides */
		const n = nearestPart(st, s.p, t);
		if (n.d > shipR) continue;
		const vrel = sub(s.v, partVelocity(st, s.p, n.part));
		return {what: st, kind: 'station', part: n.part, normal: n.normal, depth: shipR - n.d, impact: Math.max(0, -dot(vrel, n.normal)), partV: partVelocity(st, s.p, n.part)};
	}
	return null;
}
/* push the ship out and bounce it (30% of the impact kept); returns the module damage the impact does */
function resolve(s, hit) {
	s.p = add(s.p, mul(hit.normal, hit.depth + 0.01));
	const pv = hit.partV || [0, 0, 0], vrel = sub(s.v, pv), vn = dot(vrel, hit.normal);
	if (vn < 0) s.v = add(pv, sub(vrel, mul(hit.normal, 1.3 * vn)));
	return Math.max(0, hit.impact - 5) * 0.6;   /* hits under 5 m/s are scrapes */
}

/* ---------- gravity ----------
   A world's gravity takes hold of ships and loose things only below its Kármán line: an Earth's is 100 km up at
   full size, and every world's is that in proportion to its (model) mass, then at the world scale (an Earth's 8.3
   km; a moon of a hundredth of Earth's mass: 83 m; a giant of 300 Earths: 2,500 km). A solid world's is at least 2 km over its
   highest ground, which keeps its full height (3.4 km up on the smallest moons, 13 km on the largest rocky worlds). Below it, the pull is the world's surface gravity falling off with the square of the
   distance from its centre. Above it, none (as if everything up there were in orbit). Stars and black holes
   pull nothing here; ring rocks are in orbit and stay put. In cruise, nothing pulls. */
const KARMAN = 1e5;
function karmanOf(M) { return KARMAN * WS * Math.max(0, M || 0) }
function gravityAt(scene, p) {
	let a = [0, 0, 0];
	for (const b of scene.bodies) {
		if (b.kind != 'planet' || !b.karman) continue;
		const d = sub(p, b.pos), r = len(d); if (r - b.radius > b.karman || r < 1) continue;
		const g = b.g * G0 * Math.pow(b.radius / Math.max(r, b.radius), 2); a = add(a, mul(d, -g / r));
	}
	return a;
}
/* the world whose gravity holds you here, if any: {body, g (in g), alt} */
function gravityWell(scene, p) {
	let best = null;
	for (const b of scene.bodies) { if (b.kind != 'planet' || !b.karman) continue; const r = len(sub(p, b.pos)), alt = r - b.radius; if (alt <= b.karman && (!best || alt < best.alt)) best = {body: b, alt, g: b.g * Math.pow(b.radius / Math.max(r, b.radius), 2)} }
	return best;
}
/* ---------- a world's frame, and the surface (landing L1.1) ----------
   Below a world's Kármán line, flight runs relative to the world as it turns, like a station's spinning frame: its
   centre is the world's, its spin the world's axis times 2π a day (negative days turn backwards). A ship hovering
   with flight assist then stays over the same spot of ground. */
function worldFrame(b) { return {c: b.pos, v: [0, 0, 0], w: b.period ? mul(b.axis || [0, 0, 1], 2 * Math.PI * (b.pace || 1) / b.period) : [0, 0, 0], world: b.name} }
/* the terrain's height above the world's radius (m) at a direction in the world's own turning axes (terrain.js; the
   smooth sphere for stars and gas giants) */
const Te = () => isNode ? require('./terrain.js') : root.RiftTerrain;
const heightAt = (b, dir) => b.kind == 'planet' && !(b.src && b.src.gas) && Te() ? Te().height(b, dir) : 0;
/* a direction from a world's centre in its own turning axes, now */
function localDir(scene, b, d, t) { const bf = bodyFrame(b, turnOf(b, scene.day || 0, t || 0)); return [dot(d, bf.x), dot(d, bf.y), dot(d, bf.z)] }
/* height above the ground at p over world b: {alt, up (world), h} */
function groundAt(scene, b, p, t) { const d = sub(p, b.pos), r = len(d), up = mul(d, 1 / (r || 1)), h = heightAt(b, localDir(scene, b, up, t)); return {alt: r - b.radius - h, up, h} }
/* the readout below a world's line: altitude above the terrain, vertical and ground speed (relative to the turning
   ground), pitch and bank against the local horizon (degrees), latitude and longitude on the turning world (degrees),
   and whether it can be landed on (and by this ship, if one is given). null above every line */
function surfaceState(scene, s, t, ship) {
	const W = gravityWell(scene, s.p); if (!W) return null;
	const b = W.body, d = sub(s.p, b.pos), r = len(d), up = mul(d, 1 / (r || 1));
	const alt = r - b.radius - heightAt(b, localDir(scene, b, up, t)), F = worldFrame(b), vr = sub(s.v, cross(F.w, d)), vz = dot(vr, up), vh = len(sub(vr, mul(up, vz)));
	const fwd = Fl.toWorld(s.q, [0, 0, 1]), right = Fl.toWorld(s.q, [1, 0, 0]), deg = 180 / Math.PI;
	const pitch = Math.asin(Math.max(-1, Math.min(1, dot(fwd, up)))) * deg, bank = Math.asin(Math.max(-1, Math.min(1, -dot(right, up)))) * deg;
	const tilt = Math.acos(Math.max(-1, Math.min(1, dot(Fl.toWorld(s.q, [0, 1, 0]), up)))) * deg;   /* how far the ship's top leans off the local up */
	const bf = bodyFrame(b, turnOf(b, scene.day || 0, t || 0)), lat = Math.asin(Math.max(-1, Math.min(1, dot(up, bf.z)))) * deg, lon = Math.atan2(dot(up, bf.y), dot(up, bf.x)) * deg;
	const L = Ld(), land = L ? (ship ? L.canLand(ship, b.src || b) : L.landable(b.src || b)) : null;
	return {world: b.name, body: b, g: W.g, alt, vz, vh, pitch, bank, tilt, lat, lon, up, landable: land, frame: F};
}
const Ld = () => isNode ? require('./landing.js') : root.RiftLanding;
/* landed (L1.2): the ship fixed to the ground, turning with the world. Kept in the world's own (turning) axes: where
   the ship stands (its direction from the centre and its height off the radius) and which way its nose and top point.
   The ship sets down upright: its top along the local up, its nose along the horizon where it was heading */
function landAt(scene, s, b, t, height) {
	const bf = bodyFrame(b, turnOf(b, scene.day || 0, t || 0)), loc = v => [dot(v, bf.x), dot(v, bf.y), dot(v, bf.z)];
	const up = norm(sub(s.p, b.pos)), f0 = Fl.toWorld(s.q, [0, 0, 1]), fh = sub(f0, mul(up, dot(f0, up)));
	const fwd = len(fh) > 1e-6 ? norm(fh) : norm(cross(up, Math.abs(up[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
	return {world: b.name, dir: loc(up), h: height, f: loc(fwd), u: loc(up)};
}
/* where a landed ship is now, as the world turns: {p, q, v} (null if its world isn't in this scene) */
function pinLanded(scene, landed, t) {
	const b = scene.bodies.find(x => x.name == landed.world); if (!b) return null;
	const bf = bodyFrame(b, turnOf(b, scene.day || 0, t || 0)), w = v => add(add(mul(bf.x, v[0]), mul(bf.y, v[1])), mul(bf.z, v[2]));
	const up = norm(w(landed.dir)), p = add(b.pos, mul(up, b.radius + heightAt(b, norm(landed.dir)) + landed.h));
	return {p, q: lookRotation(norm(w(landed.f)), norm(w(landed.u))), v: cross(worldFrame(b).w, sub(p, b.pos)), body: b};
}

/* ---------- cruise ---------- */
const CRUISE = {k: 1, cap: 200 * C, min: 2000, charge: 3, lock: 10000, drop: {station: 10300, planet: 1.0, star: 5, ring: 4000, wreck: 2500, wake: 2000, fight: 5000}, emergency: 3e5};
/* the nearest surface, and how far (m) */
function nearest(scene, p) {
	let best = {d: Infinity, what: null};
	for (const b of scene.bodies) { const d = len(sub(p, b.pos)) - b.radius; if (d < best.d) best = {d, what: b} }
	for (const st of [scene.station, scene.drydock]) if (st) { const ds = len(sub(p, st.c)) - st.def.radius; if (ds < best.d) best = {d: ds, what: st} }
	return best;
}
/* a port's mass lock: no cruise (nor a jump) within 10 km of a space port, or of a surface port (0.3.6: 20 km
   before, and none round a surface port). scene.lockPoints, when play.js sets it, gives the surface ports' places now
   ({p, name}: they turn with their worlds) */
/* a world's surface locks cruise (landing L1.4): below its Kármán line (0.3.6: before, half a radius up when that
   was lower). Cruise can't start there (nor a jump), and cruising into it is an emergency drop */
const lockAlt = b => b.karman || 0;
const worldLock = (scene, p) => scene.bodies.find(b => b.kind == 'planet' && b.karman && len(sub(p, b.pos)) - b.radius < lockAlt(b)) || null;
const portLock = (scene, p) => (scene.lockPoints ? scene.lockPoints() : []).find(q => len(sub(p, q.p)) < CRUISE.lock) || null;
const stationLock = (scene, p) => !!scene.station && len(sub(p, scene.station.c)) < CRUISE.lock;
const massLocked = (scene, p) => stationLock(scene, p) || !!worldLock(scene, p) || !!portLock(scene, p);
/* what holds a ship there: {name, alt (m: the height a world's lock needs, else null)} or null */
function lockedBy(scene, p) {
	if (stationLock(scene, p)) return {name: scene.station.name, alt: null};
	const w = worldLock(scene, p); if (w) return {name: w.name, alt: lockAlt(w)};
	const q = portLock(scene, p); return q ? {name: q.name, alt: null} : null;
}
/* a world you could land on, targeted: cruise drops out above it at its Kármán line or 4.2 km up (50 km at full size), whichever is higher */
const landableTarget = b => b.kind == 'planet' && !b.atmo && !(b.src && b.src.gas) && !!Ld() && Ld().landable(b.src || b).ok;
const DROP_LAND = 5e4 * WS;
/* the fastest cruise allowed here */
/* (L3.2: a ringed world's rings count as well: the sheet between 1.35 and 2.3 radii, 400 m thick, in its equator) */
function ringDist(b, p) { const d = sub(p, b.pos), ax = b.axis || [0, 0, 1], z = dot(d, ax), r = len(sub(d, mul(ax, z))), rad = Math.max(0, 1.35 * b.radius - r, r - 2.3 * b.radius); return Math.hypot(rad, Math.max(0, Math.abs(z) - 200)) }
const ringsNear = (scene, p) => scene.bodies.reduce((m, b) => b.ring ? Math.min(m, ringDist(b, p)) : m, Infinity);
/* (the owner's notes, 2026-12-30: "Cruise speed maximum is affected by proximity to/within a celestial body's sphere of
   influence"; asked how: "Slower the deeper: full speed between worlds; the cap falls steadily inside a sphere, lowest at low
   orbit. Bigger bodies reach farther", and "A star's sphere slows cruise too".)
   A body's sphere (m from its surface): a world's or a moon's is its distance from what it orbits times the 2/5 power of
   their masses' ratio, no less than SOI.least and no more than SOI.most of its own radii, nor more than SOI.share of that
   distance; a star's is SOI.star of its radii (a black hole's SOI.hole m at full size). *start* values.
   The limit below is theirs. */
const SOI = {star: 60, hole: 5e9, least: 8, most: 400, share: 0.45, free: 3, ramp: 2, EARTH: 3.003e-6};
const SOI_OF = new WeakMap();   /* (kept beside the bodies, not on them: a scene built twice is the same scene) */
function sphereOf(scene, b) {
	if (SOI_OF.has(b)) return SOI_OF.get(b); const keep = v => { SOI_OF.set(b, v); return v };
	if (b.kind == 'star') return keep(b.bh ? SOI.hole * WS : SOI.star * b.radius);
	const par = b.parent ? scene.bodies.find(x => x.name == b.parent) : scene.bodies.filter(x => x.kind == 'star').sort((x, y) => len(sub(b.pos, x.pos)) - len(sub(b.pos, y.pos)))[0];
	if (!par || !(b.M > 0)) return keep(SOI.least * b.radius);
	const a = len(sub(b.pos, par.pos)), ratio = par.kind == 'star' ? b.M * SOI.EARTH / Math.max(0.05, par.Ms || 1) : b.M / Math.max(1e-6, par.M || 1);
	return keep(Math.max(SOI.least * b.radius, Math.min(SOI.most * b.radius, SOI.share * a, a * Math.pow(Math.min(1, ratio), 0.4))));
}
/* whose sphere a point is in: of those it is inside, the one whose surface is nearest, which is the one that sets the cap:
   {body, d (m from its surface), R (its sphere), depth (0 at the edge, 1 at the surface)} or null */
function sphereAt(scene, p) { let best = null; for (const b of scene.bodies) { const d = Math.max(0, len(sub(p, b.pos)) - b.radius), R = sphereOf(scene, b); if (d <= R && (!best || d < best.d)) best = {body: b, d, R, depth: 1 - d / R} } return best }
/* cruise's limit (the owner's notes, 2026-12-30, and "Build", 2026-12-31): inside a body's sphere it is what it always was, a
   metre a second for each metre from the surface, so it falls steadily and is lowest at low orbit. Past the sphere's edge the
   body lets go: over SOI.ramp more of the sphere's width the cap rises smoothly to SOI.free times what it was, and stays that many times
   it beyond, so between worlds a ship has its full speed that much sooner, and a small world, whose sphere is small, holds a
   ship back over far less space than a big one. The limit's shape is kept on purpose (it still grows with the distance, only
   faster): ships in cruise see, scan and catch one another by how near their speeds are, and a limit that leapt up past a
   sphere (its cube was tried) left ships a little apart blind to each other. Stations and rings slow a ship as before. */
function freeK(d, R) { if (d <= R) return 1; const x = Math.min(1, (d - R) / (SOI.ramp * R)), sm = x * x * (3 - 2 * x); return 1 + (SOI.free - 1) * sm }
function cruiseLimit(scene, p) {
	let lim = ringsNear(scene, p);
	for (const b of scene.bodies) { const d = Math.max(0, len(sub(p, b.pos)) - b.radius), l = d * freeK(d, sphereOf(scene, b)); if (l < lim) lim = l }
	for (const st of [scene.station, scene.drydock]) if (st) { const ds = len(sub(p, st.c)) - st.def.radius; if (ds < lim) lim = ds }
	return Math.min(CRUISE.cap, Math.max(CRUISE.min, CRUISE.k * Math.max(0, lim)));
}
/* (0.9.92) and on the way to a low wake: a point in the open, where nothing else slows a ship, so it is slowed for as it
   would be for a surface; less the further off the nose, and not at all once past it */
function cruiseLimitTo(scene, s, target) {
	const lim = cruiseLimit(scene, s.p); if (!target || target.kind != 'wake' && target.kind != 'fight' && target.kind != 'lock' && target.kind != 'zone' && target.kind != 'distress') return lim;
	const d = sub(target.pos, s.p), L = len(d), c = L > 1 ? dot(Fl.forward(s), d) / L : 1;
	return c <= 0 ? lim : Math.min(lim, Math.max(CRUISE.min, CRUISE.k * L / c));
}
/* how close to a target (its surface, m) the cruise drops out: a port at the edge of its 10 km lock. With cruise
   assist (autopilot.js) a world is left at the edge of its lock too (and a world you can land on no lower than its
   own drop point): a surface port's target drops out over its world, or at the edge of its own lock, first come;
   a ring (L3.2) 4 km from its nearest point */
const dropRange = (target, assist) => target.surface && target.body ? dropRange(target.body, assist) : target.kind == 'port' ? CRUISE.drop.station - (target.radius || 0) : target.kind == 'wreck' ? CRUISE.drop.wreck : target.kind == 'ring' ? CRUISE.drop.ring : target.kind == 'wake' ? CRUISE.drop.wake : target.kind == 'fight' || target.kind == 'distress' || target.kind == 'riftwing' || target.kind == 'rivalwing' || target.kind == 'tidewing' || target.kind == 'lock' || target.kind == 'zone' ? CRUISE.drop.fight :
	assist && target.kind == 'planet' && target.karman ? Math.max(lockAlt(target) * 1.03, landableTarget(target) ? Math.max(target.karman, DROP_LAND) : 0) : target.bh ? bhSafe(target) * 1.5 : landableTarget(target) ? Math.max(target.karman || 0, DROP_LAND) : target.kind == 'planet' ? target.radius * CRUISE.drop.planet : target.kind == 'star' ? target.radius * CRUISE.drop.star : CRUISE.drop.station - (target.def ? target.def.radius : 0);
/* the ship's proximity safety: how close it lets itself go. Black holes 2,000 km; stars 1.6 radii; worlds with air
   their atmosphere's top (1.12 radii); airless worlds their surface, 300 m up (no landing yet) */
const SAFE = {bh: 2e6, star: 1.6, atmo: 1.12, ground: 300};
/* (a black hole as big as the Maw, about 2,500 suns: three of its horizon's radii) */
function bhSafe(b) { return Math.max(SAFE.bh, 3 * b.radius) }
function safeDist(b) { return b.bh ? bhSafe(b) : b.kind == 'star' ? b.radius * SAFE.star : b.kind == 'planet' ? (b.atmo ? b.radius * SAFE.atmo : b.radius + SAFE.ground) : 0 }
/* how far is left (m) to the point where cruise drops out at a target (below zero: past it) */
const dropLeft = (target, p, assist) => { const T = target.surface && target.body ? target.body : target; return surfaceDist(T, p) - dropRange(target, assist) };
const surfaceDist = (target, p) => len(sub(p, target.pos || target.c)) - (target.radius || target.def.radius);
/* one cruise step: the ship turns as in flight (at half rates), and moves along its nose at the cruise speed.
   cz = {v (m/s)}; throttle 0..1; returns 'drop' when it should drop out at the target */
function cruiseStep(scene, s, cz, input, dt, target, assist) {
	const lim = cruiseLimitTo(scene, s, target), want = Math.max(0.02, input.throttle == null ? 1 : input.throttle) * lim;
	cz.v = Math.min(lim, cz.v + (want - cz.v) * Math.min(1, 1.5 * dt) + (want > cz.v ? 50 * dt : 0));
	const p0 = s.p;
	s.v = [0, 0, 0];
	Fl.step(s, {pitch: (input.pitch || 0) * 0.5, yaw: (input.yaw || 0) * 0.5, roll: (input.roll || 0) * 0.5, throttle: 0}, dt);
	const f = Fl.forward(s);
	s.p = add(p0, mul(f, cz.v * dt)); s.v = mul(f, cz.v);
	if (target && dropLeft(target, s.p, assist) < 0) return 'drop';
	/* at a port's lock: drop out at its edge */
	if (stationLock(scene, s.p) || portLock(scene, s.p)) return 'drop';
	/* into a world's lock: an emergency drop (L1.4) */
	if (worldLock(scene, s.p)) return assist ? 'drop' : 'lock';   /* (cruise assist has slowed for it: a plain drop) */
	/* too close to anything else: drop out (a star throws you out sooner, from three of its radii); a targeted world
	   you could land on is left to its own drop point above */
	const nb = nearest(scene, s.p);
	/* (the Lock stands where the safety holds ships off the Maw: on the way to it cruise is left to its own drop point: tide.js) */
	/* (a drydock is within its port's lock, which ends cruise at its own edge: not a second, wider one round the drydock) */
	if (nb.what && !nb.what.drydock && !(nb.what.bh && target && target.kind == 'lock') && !(nb.what == target && (landableTarget(target) || assist)) && nb.d < (nb.what.bh ? bhSafe(nb.what) : nb.what.kind == 'planet' ? 0.15 * nb.what.radius : nb.what.kind == 'star' ? 2 * nb.what.radius : CRUISE.lock - nb.what.def.radius)) return 'drop';
	return null;
}
/* (0.9.118) would cruise throw a ship out here, whatever it was heading for? (as cruiseStep does: for a ship another's game
   flies, wingcruise.js) */
function cruiseEnds(scene, p) {
	if (massLocked(scene, p)) return true;
	const {d, what: w} = nearest(scene, p);
	return !!w && !w.drydock && d < (w.bh ? bhSafe(w) : w.kind == 'planet' ? 0.15 * w.radius : w.kind == 'star' ? 2 * w.radius : CRUISE.lock - w.def.radius);
}
/* leaving cruise: the ship keeps its heading at up to its top speed; above 300 km/s it's an emergency drop */
function dropOut(s, cz, forced) {
	const f = Fl.forward(s), emergency = forced || cz.v > CRUISE.emergency;
	const was = cz.v; s.v = mul(f, Math.min(s.spec.vmax, cz.v)); cz.v = 0;
	return {emergency, v: was, harm: emergency ? dropHarm(was) : 0};
}
/* (the owner, 2026-12-29) what an emergency drop costs the ship's modules, as a share of all their health when whole: 1% at
   the least (at 300 km/s, where a drop becomes an emergency, and below it when a world's reach forced the drop), 10% at the
   most (at cruise's top speed), by the speed the ship was cruising at. Speeds in cruise run over five powers of ten, so
   the share rises with each tenfold of speed, not with each kilometre a second. */
const DROP_HARM = {min: 0.01, max: 0.1};
function dropHarm(v) {
	const lo = CRUISE.emergency, hi = CRUISE.cap, k = !(v > lo) ? 0 : Math.min(1, Math.log(v / lo) / Math.log(hi / lo));
	return DROP_HARM.min + (DROP_HARM.max - DROP_HARM.min) * k;
}

/* where a jump arrives: out from the star (40 of its radii, at least 0.02 AU) on the side of the port (or of the
   first planet), facing that way, so cruising straight ahead heads there */
function arrival(scene) {
	const sun = scene.bodies[0], goal = scene.station ? scene.station.c : (scene.bodies.find(b => b.kind == 'planet') || {pos: [AU_S, 0, 0]}).pos;
	const u = norm(sub(goal, sun.pos)), D = Math.max(40 * sun.radius, 0.02 * AU_S);
	return {p: add(sun.pos, mul(u, D)), q: lookRotation(u, Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])};
}
/* where a ship starts: outside the mouth, facing it */
function spawn(scene, dist, at) {
	const st = at || scene.station, D = st.def.dock, p = toWorldPt(st, [0, 0, D.z + (dist || 2500)]);
	return {p, q: lookRotation(mul(st.axis, -1), st.y)};
}

const RiftScene = {ECON_AT, ECON_KIT, ECON_MAIN, econParts, partReach, DROP_HARM, dropHarm, DRYDOCK_PREC, drydockBy, DRYDOCK, DRY, hasDrydock, drydockOf, mouthTakes, partsOfDef, PACE, RUNIN, nearFrame, geodeBand, geodeWorld, fieldSite, karmanOf, WS, TS, AU_S, RE_S, RSUN_S, DROP_LAND, lockAlt, worldLock, portLock, stationLock, lockedBy, dropLeft, landableTarget, localDir, groundAt, landAt, pinLanded, worldFrame, heightAt, surfaceState, AU, RE, RSUN, C, STATION, CRUISE, DOCK, build, turnOf, bodyFrame, spinOf, partsOf, sdPart, toLocal, toWorldPt, toWorldDir, angleAt, frame, nearestPart,
	KARMAN, karmanOf, gravityAt, gravityWell, SAFE, bhSafe, safeDist, inMouth, dockCheck, collide, resolve, nearest, massLocked, SOI, sphereOf, sphereAt, cruiseLimit, cruiseLimitTo, ringDist, ringsNear, dropRange, surfaceDist, cruiseStep, cruiseEnds, dropOut, spawn, arrival, lookRotation, rotZ,
	v: {add, sub, mul, dot, cross, len, norm}};
if (isNode) module.exports = RiftScene; else root.RiftScene = RiftScene;
})(typeof window != 'undefined' ? window : this);
