/* Rifthelm's orrery, its data (docs/plan-rifthelm-carriers.md, Part 1; apps/rudolf-rifthelm/www/explore.js): the
   bodies a pilot has found, by system; a system with a nav beacon found whole, a wild one body by body by the
   cartographic sensor's reach and grade; old saves; in node.
     node tests/rifthelm_orrery_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const X = require(path.join(DIR, 'explore.js')), G = require(path.join(DIR, 'galaxy.js')), F = require(path.join(DIR, 'factions.js')), Tr = require(path.join(DIR, 'trade.js')),
	T = require(path.join(DIR, 'travel.js')), Sc = require(path.join(DIR, 'scene.js')), Mi = require(path.join(DIR, 'mining.js')), Sv = require(path.join(DIR, 'save.js')),
	O = require(path.join(DIR, 'outfit.js')), S = require(path.join(DIR, 'ships.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + d : '')) } };
const roundTrip = pl => Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(pl))));
try {
	const home = F.majors()[0], cap = home.star, day = 200;
	/* a wild system with a companion whose worlds lie past a C sensor's reach from the arrival point */
	let wild = null;
	for (const s of G.starsNear(cap.x, cap.y, cap.z, 30)) {
		if (s.kind != 'star' || !T.wildAt(s, day) || !G.system(s).planets.some(p => p.host == 'B')) continue;
		const sc = Sc.build(s, {day, port: null}), f = Mi.fields(sc, s), at = Sc.arrival(sc).p;
		const C = X.inReach(sc, f, at, 'C'), B = X.inReach(sc, f, at, 'B'), A = X.inReach(sc, f, at, 'A');
		if (C.length && C.length < B.length && B.length < A.length) { wild = {s, sc, f, at, C, B, A}; break }
	}
	ok('0. a wild system with worlds past a C and a B sensor\'s reach lies near a capital', !!wild);
	const all = X.bodies(wild.s), names = all.map(b => b.name);
	ok('1. a system\'s bodies: its planets, their moons and its belts, from the seed (the same every time)', all.length && all.some(b => b.kind == 'planet') && JSON.stringify(X.bodies(wild.s)) == JSON.stringify(all)
		&& all.filter(b => b.kind == 'moon').every(m => names.includes(m.parent)) && Mi.beltNames(wild.s).every(n => names.includes(n))
		&& wild.A.length == all.length && wild.A.every(n => names.includes(n)));
	/* a system with a nav beacon: found whole */
	const p1 = Tr.newPlayer(home.id);
	ok('2. a system with a nav beacon (any port) is found whole when charted', X.chartSystem(p1, cap, day) && X.seenOf(p1, cap.id) == 'all' && X.foundBodies(p1, cap).length == X.bodies(cap).length);
	ok('3. a system never visited: nothing found (its stars only, on the orrery)', X.seenOf(p1, wild.s.id) === null && !X.foundBodies(p1, wild.s).length && !X.hasSeen(p1, wild.s.id, names[0]));
	/* a wild one: body by body */
	ok('4. a wild system charted: nothing found until the sweep\'s reach is applied', X.chartSystem(p1, wild.s, day, {wild: true}) && X.isCharted(p1, wild.s.id) && Array.isArray(X.seenOf(p1, wild.s.id)) && !X.seenOf(p1, wild.s.id).length);
	const got = X.see(p1, wild.s, wild.C);
	ok('5. the arrival sweep finds what is within a C sensor\'s reach (40 AU), and no more', got.length == wild.C.length && wild.C.every(n => X.hasSeen(p1, wild.s.id, n)) && X.foundBodies(p1, wild.s).length == wild.C.length
		&& wild.A.filter(n => !wild.C.includes(n)).every(n => !X.hasSeen(p1, wild.s.id, n)));
	const far = wild.sc.bodies.find(b => b.kind == 'planet' && !b.parent && !wild.C.includes(b.name));
	ok('6. a world past the reach stays unfound until approached', !!far && !X.hasSeen(p1, wild.s.id, far.name) && X.inReach(wild.sc, wild.f, far.pos, 'C').includes(far.name)
		&& X.see(p1, wild.s, X.inReach(wild.sc, wild.f, far.pos, 'C')).includes(far.name) && X.hasSeen(p1, wild.s.id, far.name));
	const moonsOf = all.filter(b => b.kind == 'moon' && b.parent == far.name).map(b => b.name);
	ok('7. a planet\'s moons are found with it', moonsOf.every(n => X.hasSeen(p1, wild.s.id, n)), moonsOf.length + ' moons');
	ok('8. a better sensor reaches further (B 80 AU, A the whole system), and a long sweep twice as far', X.reachOf('B') == 2 * X.reachOf('C') && X.reachOf('A') == Infinity && X.reachOf('C', X.EXPLORE.longK) == X.reachOf('B')
		&& JSON.stringify(X.inReach(wild.sc, wild.f, wild.at, 'C', X.EXPLORE.longK)) == JSON.stringify(wild.B));
	ok('9. every body found: the record becomes 1 (all of it), and finding more adds nothing', (X.see(p1, wild.s, wild.A), true) && p1.explore.seen[wild.s.id] === 1 && X.seenOf(p1, wild.s.id) == 'all' && !X.see(p1, wild.s, names).length);
	/* a surveyed or landed-on world is found */
	const p2 = Tr.newPlayer(home.id); X.chartSystem(p2, wild.s, day, {wild: true});
	const pw = G.system(wild.s).planets[0]; X.survey(p2, wild.s, pw, null, day);
	ok('10. a world surveyed is a world found', X.hasSeen(p2, wild.s.id, pw.name));
	/* buying or selling data finds nothing */
	const before = JSON.stringify(p2.explore.seen); X.sell(p2, home.id, home.currency.code, day);
	ok('11. selling cartographic data changes nothing found', JSON.stringify(p2.explore.seen) == before && X.seenOf(p2, wild.s.id).length < all.length);
	/* a wild system that got a port: charted in full when next there */
	X.chartSystem(p2, wild.s, day + 5, {wild: false});
	ok('12. a wild system with a port now is found whole on the next arrival', X.seenOf(p2, wild.s.id) == 'all');
	/* the save */
	const p3 = Tr.newPlayer(home.id); X.chartSystem(p3, wild.s, day, {wild: true}); X.see(p3, wild.s, wild.C); X.chartSystem(p3, cap, day);
	const back = roundTrip(p3);
	ok('13. the bodies found are kept in the save', JSON.stringify(back.explore.seen) == JSON.stringify(p3.explore.seen) && back.explore.seen[cap.id] === 1);
	const old = JSON.parse(JSON.stringify(Sv.packPlayer(p3))); delete old.explore.seen;
	const mig = Sv.unpackPlayer(old);
	ok('14. an older save: every system it charted counts as found whole (nothing a pilot had is lost)', mig.explore && X.seenOf(mig, wild.s.id) == 'all' && X.seenOf(mig, cap.id) == 'all' && Object.keys(mig.explore.seen).length == Object.keys(mig.explore.sys).length);
	const bad = JSON.parse(JSON.stringify(Sv.packPlayer(p3))); bad.explore.seen = {x: 'all'};
	ok('15. a damaged record of bodies found is not trusted', Sv.unpackPlayer(bad).explore === null);
	/* the cartographic sensor's grades */
	const hull = S.ships().find(s => O.stock(s).utility.some(m => m && m.id == 'carto')), fit = O.stock(hull);
	const fitA = JSON.parse(JSON.stringify(fit)); fitA.utility.find(m => m && m.id == 'carto').grade = 'A';
	ok('16. the cartographic sensor comes in grades C, B and A; the ship knows its best', O.CAT.carto.grades == 'CBA' && O.derive(hull, fit).carto == 'C' && O.derive(hull, fitA).carto == 'A' && O.valid(hull, fitA) && O.price({id: 'carto', grade: 'A'}) > O.price({id: 'carto', grade: 'C'}));
	/* (plan-rifthelm-drydock-sectors Part 4, item 2) a port with a drydock says so; a small system's does not */
	{ const T2 = require(path.join(DIR, 'travel.js')), G2 = require(path.join(DIR, 'galaxy.js')), Sc2 = require(path.join(DIR, 'scene.js')), Or = require(path.join(DIR, 'orrery.js')), F2 = require(path.join(DIR, 'factions.js'));
		const home = F2.majors()[0].star, near = G2.starsNear(home.x, home.y, home.z, 25).filter(s => T2.portsAt(s, 200).some(q => !q.surface)), pop = s => T2.population(s, 200, 0);
		const big = near.find(s => pop(s) >= Sc2.DRY.pop), small = near.find(s => pop(s) < Sc2.DRY.pop), seen = st => ({explore: {sys: {}, pl: {}, sold: {}, names: {}, seen: {[st.id]: 1}}}), Lb = Or.layout(seen(big), big, 200), Ls = Or.layout(seen(small), small, 200), sp = L => L.ports.filter(q => !q.surface);
		ok('17. the orrery\'s port line says "with a drydock" where the system has the people for one, and not at a small port; a port on the ground never', big && small && sp(Lb).length && sp(Lb).every(q => q.dry === true) && sp(Ls).length && sp(Ls).every(q => q.dry === false) && [...Lb.ports, ...Ls.ports].filter(q => q.surface).every(q => !q.dry), [big && pop(big), small && pop(small), Lb.ports, Ls.ports]) }
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
