/* Rifthelm's orrery, the map's second tab (docs/plan-rifthelm-carriers.md, Part 2; apps/rudolf-rifthelm/www/orrery.js):
   what it shows of a system: never visited, its stars only (two at most) and nothing else; visited, the stars and the
   bodies found on their orbits (a log scale), a companion's worlds about the companion, moons with their planet, belts,
   ports, colonies and the small factions' carriers; deterministic; old saves; the tab's words in every language; (0.9.20)
   the d-pad's order through the bodies, stepping, and what a course goes to; in node.
     node tests/rifthelm_orrery_map_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const O = require(path.join(DIR, 'orrery.js')), X = require(path.join(DIR, 'explore.js')), G = require(path.join(DIR, 'galaxy.js')), F = require(path.join(DIR, 'factions.js')),
	Tr = require(path.join(DIR, 'trade.js')), T = require(path.join(DIR, 'travel.js')), Sc = require(path.join(DIR, 'scene.js')), Mi = require(path.join(DIR, 'mining.js')),
	Sv = require(path.join(DIR, 'save.js')), I = require(path.join(DIR, 'i18n.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')) } };
const nothingBut = L => !L.bodies.length && !L.belts.length && !L.ports.length && !L.colony && !L.carriers.length && !L.found;
try {
	const home = F.majors()[0], cap = home.star, day = 200;
	const near = G.starsNear(cap.x, cap.y, cap.z, 30);
	/* a wild binary with worlds about the companion, some past a C sensor's reach */
	let wild = null;
	for (const s of near) {
		if (s.kind != 'star' || !T.wildAt(s, day) || !G.system(s).planets.some(p => p.host == 'B')) continue;
		const sc = Sc.build(s, {day, port: null}), f = Mi.fields(sc, s), C = X.inReach(sc, f, Sc.arrival(sc).p, 'C');
		if (C.length && C.length < X.bodies(s).length) { wild = {s, C}; break }
	}
	ok('0. a wild binary system near a capital, partly past a C sensor\'s reach', !!wild);
	const p1 = Tr.newPlayer(home.id);
	/* never visited: the stars only */
	const L0 = O.layout(p1, cap, day), Lw = O.layout(p1, wild.s, day);
	ok('1. a system never visited (even a capital with its port) shows its main star and nothing else', !L0.visited && L0.stars.length == (cap.companion && cap.companion.kind == 'star' ? 2 : 1) && nothingBut(L0), L0);
	ok('2. a binary never visited shows its two stars (by class and colour) and nothing else', !Lw.visited && Lw.stars.length == 2 && Lw.stars[1].companion && Lw.stars.every(s => s.cls && s.T > 0) && nothingBut(Lw)
		&& !JSON.stringify(Lw).includes(wild.s.name + ' b'), Lw.stars);
	/* visited, with a beacon: everything */
	X.chartSystem(p1, cap, day);
	const L1 = O.layout(p1, cap, day), sys = G.system(cap), all = X.bodies(cap);
	ok('3. a system with a port, visited: every planet on its orbit, their moons and its belts', L1.visited && L1.bodies.length == sys.planets.length && L1.bodies.reduce((t, b) => t + b.moons.length, 0) == all.filter(b => b.kind == 'moon').length
		&& L1.belts.length == Mi.beltNames(cap).length && L1.found == all.length, {b: L1.bodies.length, p: sys.planets.length, belts: L1.belts.length});
	ok('4. its port is shown at its world', L1.ports.length >= 1 && L1.ports.some(q => q.world == home.home.name && L1.bodies.some(b => b.name == q.world)), L1.ports);
	const prim = L1.bodies.filter(b => !b.host).sort((a, b) => a.au - b.au);
	ok('5. distances on a log scale: orbits in order, the outermost world within a few times the innermost\'s radius', prim.every((b, i) => !i || b.r > prim[i - 1].r) && prim.length > 1
		&& prim[prim.length - 1].au / prim[0].au > 20 && prim[prim.length - 1].r / prim[0].r < 12 && L1.bodies.every(b => Math.hypot(b.p[0], b.p[1]) <= L1.R), prim.map(b => [b.au.toFixed(2), b.r.toFixed(2)]));
	ok('6. each planet stands on its orbit, where the scene puts it today (its angle)', (() => { const sc = Sc.build(cap, {day, port: null}); return L1.bodies.filter(b => !b.host).every(b => { const s = sc.bodies.find(x => x.name == b.name); return Math.abs(Math.atan2(b.p[1], b.p[0]) - Math.atan2(s.pos[1], s.pos[0])) < 1e-9 && Math.abs(Math.hypot(b.p[0], b.p[1]) - b.r) < 1e-9 }) })());
	ok('7. the same every time (from the galaxy\'s seed and the record), and it moves with the days', JSON.stringify(O.layout(p1, cap, day)) == JSON.stringify(L1) && JSON.stringify(O.layout(p1, cap, day + 30).bodies.map(b => b.th)) != JSON.stringify(L1.bodies.map(b => b.th)));
	/* a wild system, partly found */
	X.chartSystem(p1, wild.s, day, {wild: true}); X.see(p1, wild.s, wild.C);
	const L2 = O.layout(p1, wild.s, day), names = new Set([...L2.bodies.map(b => b.name), ...L2.bodies.flatMap(b => b.moons.map(m => m.name)), ...L2.belts.map(b => b.name)]);
	const seen = X.foundBodies(p1, wild.s).map(b => b.name), unseen = X.bodies(wild.s).filter(b => !seen.includes(b.name));
	ok('8. a wild system visited: the bodies found, and none of the others', L2.visited && seen.every(n => names.has(n)) && unseen.length && unseen.every(b => !names.has(b.name)) && L2.found == seen.length, {seen, unseen: unseen.map(b => b.name)});
	X.see(p1, wild.s, X.bodies(wild.s).filter(b => b.host == 'B' && b.kind == 'planet').map(b => b.name));
	const L3 = O.layout(p1, wild.s, day), B = L3.stars[1], bw = L3.bodies.filter(b => b.host == 'B');
	ok('9. a companion\'s worlds go about the companion, inside its own small space', bw.length && bw.every(b => b.c == B.p && b.r < 0.25 * B.r && Math.hypot(b.p[0] - B.p[0], b.p[1] - B.p[1]) < 0.25 * B.r) && L3.bodies.filter(b => !b.host).every(b => b.c[0] == 0 && b.c[1] == 0), {B: B.r, bw: bw.map(b => b.r)});
	/* old saves: a system charted before 0.9.13 shows whole */
	const old = Tr.newPlayer(home.id); X.chartSystem(old, cap, day); delete old.explore.seen;
	const back = Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(old))));
	ok('10. an old save (no record of bodies found): a system it had charted shows every body', O.layout(back, cap, day).bodies.length == sys.planets.length && nothingBut(O.layout(back, wild.s, day)));
	/* the small factions' fleet carriers, where they are that day, only in a system visited */
	let fc = null;
	for (const m of F.minors()) { if (!m.carrier) continue; for (let d = 0; d < 400 && !fc; d += 7) { const w = F.whereIs(m, d); if (!w.moving && w.site && !/^deep:/.test(w.site.id)) { const s = X.starById(w.site.id); if (s) fc = {m, d, s} } } if (fc) break }
	const p2 = Tr.newPlayer(home.id), before = O.layout(p2, fc.s, fc.d);
	X.chartSystem(p2, fc.s, fc.d, {wild: false});
	const after = O.layout(p2, fc.s, fc.d);
	ok('11. a small faction\'s carrier shows in a system visited (by a world found, or its star), never in one not visited', !before.carriers.length && after.carriers.some(c => c.name == fc.m.carrier.name && (!c.world || after.bodies.some(b => b.name == c.world))), after.carriers);
	/* the Maw, a lone black hole */
	const maw = G.lookup('heart', [0, 0, 0]), Lm = O.layout(p1, maw, day);
	ok('12. the Maw: its black hole, alone', Lm.stars.length == 1 && Lm.stars[0].kind == 'black hole' && nothingBut(Lm));
	ok('13. the tabs\' words in every language', ['Galaxy', 'Orrery', 'Not visited: only its stars are known', 'Bodies found: {n}', 'Course', 'Show in orrery', 'Map: show in orrery'].every(e => I.EN.includes(e) && Object.values(I.TR).every(l => l.length == I.EN.length && l[I.EN.indexOf(e)])));
	/* (0.9.20) the controls' side of the view: the d-pad's order, stepping, and what a course goes to */
	const V = O.view({player: p1, here: cap, day}); V.show(cap);
	const ord = V.order(), L4 = V.data(), planets = ord.filter(o => o.kind == 'planet'), moons = ord.filter(o => o.kind == 'moon');
	ok('14. the d-pad\'s order: the stars, each world out from its star with its moons after it, then the belts; every body found once', ord[0].main && planets.length == L4.bodies.length
		&& moons.length == L4.bodies.reduce((t, b) => t + b.moons.length, 0) && ord.length == L4.stars.length + planets.length + moons.length + L4.belts.length
		&& planets.filter(b => !b.host).every((b, i, A) => !i || b.r > A[i - 1].r) && moons.every(m => { const i = ord.indexOf(m), pi = ord.findIndex(o => o.name == m.parent); return pi >= 0 && pi < i && ord.slice(pi + 1, i).every(o => o.kind == 'moon') })
		&& ord.slice(-L4.belts.length || ord.length).every(o => !L4.belts.length || o.kind == 'belt'), ord.map(o => o.kind + ':' + o.name).slice(0, 8));
	V.sel = null; const a1 = V.step(1), a2 = V.step(1), a0 = V.step(-1), z = V.step(-1), b2 = V.step(-1);
	ok('15. stepping: the first, the next, back again, and round from the first to the last', a1 == ord[0] && a2 == ord[1] && a0 == ord[0] && z == ord[ord.length - 1] && b2 == ord[ord.length - 2]);
	V.sel = planets[0]; const tg = V.target(), V2 = O.view({player: p1, here: home.star, day}); V2.show(wild.s); V2.sel = V2.order()[0];
	ok('16. a course goes to the system shown and the body picked (here, or elsewhere); nothing picked, none', tg.star.id == cap.id && tg.here && tg.o.name == planets[0].name && V2.target().here === false && V2.target().star.id == wild.s.id && (V.sel = null, V.target() === null));
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
