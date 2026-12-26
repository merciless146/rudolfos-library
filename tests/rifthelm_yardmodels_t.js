/* Rifthelm 0.9.97: the construction ship's own model and the fleet carrier's new hull
   (apps/rudolf-rifthelm/www/meshes.js constructorShip and HULLS.carrier), in node.
     node tests/rifthelm_yardmodels_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Me = require(path.join(DIR, 'meshes.js')), S = require(path.join(DIR, 'ships.js')), HS = require(path.join(DIR, 'hullshape.js')), fs = require('fs');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + JSON.stringify(d) : '')) } };
const box = m => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.p.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.p[i + k]); hi[k] = Math.max(hi[k], m.p[i + k]) } return {lo, hi} };
/* triangles of a colour (to 2 places), and those that are lit (the colour's fourth number) */
const lit = m => { let n = 0; for (let i = 3; i < m.c.length; i += 12) if (m.c[i] >= 0.8) n++; return n };
const has = (m, c) => { for (let i = 0; i < m.c.length; i += 12) if (Math.abs(m.c[i] - c[0]) < 0.01 && Math.abs(m.c[i + 1] - c[1]) < 0.01 && Math.abs(m.c[i + 2] - c[2]) < 0.01) return true; return false };
try {
	const c = Me.constructorShip(600, 'high'), cl = Me.constructorShip(600, 'low'), b = box(c), old = Me.ship(600, 'high');
	ok('1. the construction ship has a model of its own: not the old wedge, and many times its triangles', c.count() > old.count() * 10 && cl.count() > old.count() * 5, [c.count(), cl.count(), old.count()]);
	ok('2. as long as asked, nose on +z, and every number finite', Math.abs(b.hi[2] - 300) < 2 && Math.abs(b.lo[2] + 300) < 2 && !c.p.some(x => !isFinite(x)) && !c.n.some(x => !isFinite(x)), b);
	ok('3. 1,150 triangles at most (a thousand, and its pads: the auxiliary platform and the mooring booms, 2026-12-26), and no more at low quality', c.count() <= 1150 && cl.count() <= c.count(), [c.count(), cl.count()]);
	ok('4. its assembly rings and crane booms in hazard yellow, wider than its bridge and its engines', has(c, [0.86, 0.62, 0.12]) && b.hi[0] > 600 * 0.2 && b.hi[1] > 600 * 0.15, b);
	ok('5. lit: floodlights at the rings\' corners and the booms\' tips, its bridge\'s windows, its engines', lit(c) >= 10 * 12 + 2 && lit(cl) >= 10 * 12, [lit(c), lit(cl)]);
	ok('6. the same ship every time it is made (its stock of containers is seeded)', JSON.stringify(Me.constructorShip(600, 'high').p) == JSON.stringify(c.p));
	const src = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8');
	ok('7. the game draws it, and its target picture, from that model (the wedge no longer)', /R\.upload\('constructor', Me\.constructorShip\(600, quality\)\)/.test(src) && /Wi\.edges\(Me\.constructorShip\(600, 'low'\)\.p\)/.test(src) && !/Me\.ship\(600,/.test(src));

	const h = S.ships().find(x => x.id == 'bastion'), m = Me.ship(h.length, 'high', h), ml = Me.ship(h.length, 'low', h), mb = box(m), O = HS.outlineOf(h, h.length) || HS.OUTLINE.carrier;
	ok('8. the fleet carrier: still a carrier\'s hull, inside its outline (what it collides with)', m.family == 'carrier' && (() => { for (let i = 0; i < m.p.length; i += 3) { const z = Math.max(-h.length / 2, Math.min(h.length / 2, m.p[i + 2])), E = HS.at(O, h.length, z), t = h.length * 0.012; if (Math.abs(m.p[i]) > E.w + t || m.p[i + 1] > E.hi + t || m.p[i + 1] < E.lo - t) return false } return true })());
	ok('9. a lit ship: its deck\'s edges, dashes and pad bars, its hangar bays, its bridge and mast, six engines', lit(m) >= 150 && lit(ml) >= 60, [lit(m), lit(ml)]);
	/* the deck is the widest thing aboard; the island stands well above it, to one side */
	let deckY = null, top = -1e9, topX = 0; for (let i = 0; i < m.p.length; i += 3) { if (m.p[i] >= mb.hi[0] - 1e-6) deckY = deckY == null ? m.p[i + 1] : Math.max(deckY, m.p[i + 1]); if (m.p[i + 1] > top) { top = m.p[i + 1]; topX = m.p[i] } }
	ok('10. an island stands over the flight deck, to starboard: its mast is the ship\'s highest point, a third of the hull\'s height above the deck', topX > h.length * 0.05 && top - deckY > (mb.hi[1] - mb.lo[1]) * 0.33, {deckY, top, topX, h: mb.hi[1] - mb.lo[1]});
	ok('11. within the hulls\' budget: 700 triangles at most, fewer at low quality', m.count() <= 700 && ml.count() < m.count(), [m.count(), ml.count()]);

	/* ---- (0.9.100) a pilot's own fleet carrier ---- */
	const oc = Me.ownCarrier(1800, 'high', [0.9, 0.1, 0.1]), ol = Me.ownCarrier(1800, 'low'), ob = box(oc);
	ok('12. a pilot\'s own carrier has a design of its own: 1.8 km, two pontoons and a lattice between them (2026-12-26), not the Bastion\'s hull', Math.abs(ob.hi[2] - ob.lo[2] - 1800) < 8 && ob.hi[0] - ob.lo[0] > 500 && oc.count() != m.count() && !oc.family && !oc.p.some(x => !isFinite(x)), ob);
	ok('13. 2,500 triangles at most (its lattice, and the containers in it), fewer than half of them at low quality', oc.count() <= 2500 && ol.count() * 2 < oc.count(), [oc.count(), ol.count()]);
	ok('14. lit: its pads\' bars and lamps on both faces, its ports, its bridge, eight engines, a red lamp to port and a green to starboard', lit(oc) >= 150 && has(oc, [0.95, 0.15, 0.12]) && has(oc, [0.15, 0.9, 0.3]) && (() => { let red = 0, green = 0; for (let i = 0; i < oc.c.length; i += 12) { if (Math.abs(oc.c[i] - 0.95) < 0.01 && Math.abs(oc.c[i + 1] - 0.15) < 0.01) red += oc.p[i / 4 * 3]; if (Math.abs(oc.c[i] - 0.15) < 0.01 && Math.abs(oc.c[i + 1] - 0.9) < 0.01) green += oc.p[i / 4 * 3] } return red < 0 && green > 0 })(), lit(oc));
	{ const D = Me.DECK.carrier, L = 1800, plate = (p) => { for (let i = 0; i < oc.p.length; i += 3) if (Math.abs(oc.p[i] - (p.x - (p.hw || p.r * 0.86)) * L) < 1 && Math.abs(oc.p[i + 1] - p.y * L) < 1) return true; return false };
		let above = 0, below = 0, cont = 0, contAft = 0, win = [0, 0], zmin = 1e9, engZ = 1e9; for (let i = 1; i < oc.p.length; i += 3) { if (oc.p[i] > 0.045 * L) above++; if (oc.p[i] < -0.045 * L) below++; zmin = Math.min(zmin, oc.p[i + 1]) }
		const isStock = i => [[0.58, 0.3, 0.16], [0.26, 0.36, 0.5], [0.66, 0.66, 0.62], [0.32, 0.42, 0.3]].some(c => Math.abs(oc.c[i] - c[0]) < 0.01 && Math.abs(oc.c[i + 1] - c[1]) < 0.01 && Math.abs(oc.c[i + 2] - c[2]) < 0.01);
		for (let i = 0; i < oc.c.length; i += 4) { const v = i / 4 * 3, x = oc.p[v], y = oc.p[v + 1], z = oc.p[v + 2];
			if (isStock(i) && Math.abs(x) < 0.11 * L && Math.abs(y) < 0.036 * L) { cont++; if (z < (D.pads[0].z + D.pads[0].hl) * L) contAft++ }
			if (oc.c[i + 3] > 0.5 && Math.abs(oc.c[i] - 1) < 0.2 && oc.c[i + 2] < 0.7 && z < -0.4 * L && Math.abs(x) < 0.06 * L) engZ = Math.min(engZ, 0);   /* (lit things right aft on the centre line: the bridge) */
			if (z < -0.45 * L && Math.abs(x) < 0.05 * L) { if (y > 0.08 * L) win[0]++; if (y < -0.08 * L) win[1]++ } }
		let glowZ = 1e9; for (let i = 0; i < oc.c.length; i += 4) { const v = i / 4 * 3; if (Math.abs(Math.abs(oc.p[v]) - 0.15 * L) < 0.04 * L && oc.p[v + 2] < -0.43 * L) glowZ = Math.min(glowZ, oc.p[v + 2]) }
		ok('14b. pads on both faces alike (a main pad aft, four auxiliary pads on the pontoons, each face); the bridge stands off the upper face and the comms arrays off the lower, right aft, a little behind the engines; the containers are inside the lattice between the pontoons, all of them forward of the main pads', D.pads.length == 10 && D.pads.every(plate) && above > 30 && below > 30 && win[0] > 10 && win[1] > 10 && zmin < glowZ - 0.04 * L && Math.abs(zmin + 0.5 * L) < 8 && cont > 300 && contAft == 0, [above, below, win, zmin, glowZ, cont, contAft]) }
	ok('15. in the pilot\'s colour: a band of it down each hull and round the tower, and another pilot\'s is another colour', has(oc, [0.9, 0.1, 0.1]) && !has(Me.ownCarrier(1800, 'high', [0.1, 0.8, 0.2]), [0.9, 0.1, 0.1]) && has(Me.ownCarrier(1800, 'high', [0.1, 0.8, 0.2]), [0.1, 0.8, 0.2]));
	ok('16. the game draws it, and its target picture, from that model', /R\.upload\('owncarrier', Me\.ownCarrier\(1800, quality, carrierColour\(\)\)\)/.test(src) && /Wi\.edges\(Me\.ownCarrier\(1800, 'low'\)\.p\)/.test(src));
} catch (e) { N++; console.log('FAIL (exception) ' + (e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed');
process.exit(N ? 1 : 0);
