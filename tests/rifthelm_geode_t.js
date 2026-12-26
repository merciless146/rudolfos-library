/* Rifthelm 0.9.98: asteroid ports (scene.js geode, meshes.js shellRock, travel.js portFor and asteroidSite, colonies.js
   the asteroid claim and the facility), in node.
     node tests/rifthelm_geode_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const req = n => require(path.join(DIR, n));
const Sc = req('scene.js'), Me = req('meshes.js'), T = req('travel.js'), G = req('galaxy.js'), F = req('factions.js'), Co = req('colonies.js'), Tr = req('trade.js'), Rg = req('rings.js'), Mi = req('mining.js'),
	Hg = req('hangar.js'), E = req('economy.js'), Atc = req('traffic.js'), Sv = req('save.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + JSON.stringify(d) : '')) } };
const V = Sc.v, day = 200;
try {
	/* ---- the class ---- */
	const D = Sc.STATION.geode, parts = Sc.partsOf('geode'), rock = parts.find(p => p.shape == 'rock');
	ok('1. a station class of its own: an asteroid some 900 m across as its shell, which does not turn; the dock a slot on its upper face, not spinning', D && D.name == 'Geode' && rock && rock.spin == 0 && Math.min(...rock.r) >= 400 && D.dock.slot && !D.dock.spins && D.dock.z > rock.r[2] && D.field === true);
	ok('2. a habitat ring round its waist that does turn, clear of the rock, and everything inside the class\'s radius', parts.some(p => p.shape == 'torus' && p.spin == 1 && p.R - p.a > Math.max(rock.r[0], rock.r[1])) && parts.every(p => p.shape != 'torus' || p.R + p.a <= D.radius) && D.dock.z < D.radius);
	const hi = Me.station(D, parts, 'hi'), lo = Me.station(D, parts, 'lo'), tri = g => g.reduce((a, x) => a + x.mesh.count(), 0);
	ok('3. drawn in two details, the far one a quarter of the near one or less; its rock rough, and never outside the ellipsoid it is flown against', tri(hi) > 1500 && tri(lo) * 4 <= tri(hi) && (() => { const m = Me.shellRock(rock.r, rock.seed, false); let mx = 0, mn = 9; for (let i = 0; i < m.p.length; i += 3) { const e = Math.hypot(m.p[i] / rock.r[0], m.p[i + 1] / rock.r[1], m.p[i + 2] / rock.r[2]); mx = Math.max(mx, e); mn = Math.min(mn, e) } return mx <= 1.02 && mn < 0.9 && mn > 0.7 })(), [tri(hi), tri(lo)]);
	ok('4. viewports glow in the rock up close; none from afar', (() => { const lit = m => { let n = 0; for (let i = 3; i < m.c.length; i += 12) if (m.c[i] > 0.5) n++; return n }; return lit(Me.shellRock(rock.r, rock.seed, false)) >= 40 && lit(Me.shellRock(rock.r, rock.seed, true)) == 0 })());
	/* ---- flown against ---- */
	const stn = {c: [0, 0, 0], axis: [0, 0, 1], x: [1, 0, 0], y: [0, 1, 0], spin: 0.1, def: D, parts};
	const near = p => Sc.nearestPart(stn, p, 0);
	ok('5. the rock is solid: a point inside it is inside, one 50 m off its flank is 50 m out, and the mouth is open in front of the collar', near([100, 50, 0]).d < 0 && (() => { const x = rock.r[0] * Math.sqrt(1 - Math.pow(120 / rock.r[2], 2)), d = near([x + 50, 0, 120]).d; return d > 30 && d < 60 })() && Sc.inMouth(stn, [0, 0, D.dock.z + 2], 0, 8) && !Sc.inMouth(stn, [200, 0, D.dock.z + 2], 0, 8));

	/* ---- where it sits ---- */
	const home = F.majors()[5], near0 = G.starsNear(home.star.x, home.star.y, home.star.z, 30).filter(s => s.kind == 'star');
	const ports = near0.map(s => [s, T.portFor(s, day)]).filter(x => x[1]);
	const geodes = ports.filter(x => x[1].cls == 'geode'), small = ports.filter(x => x[1].cls == 'trefoil' || x[1].cls == 'geode');
	const ringG = geodes.find(x => x[1].field == 'ring'), beltG = geodes.find(x => x[1].field != 'ring');
	ok('6. found in the galaxy: some of the small ports of systems with an asteroid field are asteroid ports (a tenth to a third of all small ports here), in rings and in belts', geodes.length > 3 && geodes.length / small.length > 0.1 && geodes.length / small.length < 0.34 && ringG && beltG, [geodes.length, small.length]);
	ok('7. only where there is a field to hold one, never on a front, and the same every time', geodes.every(([s, p]) => { const a = T.asteroidSite(s); return a && a.field == p.field && a.world == p.world && !p.contested && JSON.stringify(T.portFor(s, day)) == JSON.stringify(p) }) && small.filter(x => x[1].cls == 'trefoil' && x[1].contested).length >= 0);
	ok('8. a ring that can hold one is stone or metal with a band clear of its world\'s hold; an ice ring cannot', geodes.filter(x => x[1].field == 'ring').every(([s, p]) => { const pl = G.system(s).planets.find(q => q.name == p.world); return pl.ring && pl.ring != 'Ice' && Sc.geodeWorld(pl) }) && !Sc.geodeBand({name: 'x', radius: 1e6, karman: 1e4, ring: 'Ice', ringDensity: 'dense', seed: 5}) && !Sc.geodeBand({name: 'x', radius: 1e6, karman: 5e6, ring: 'Stone', ringDensity: 'dense', seed: 5}) && !!Sc.geodeBand({name: 'x', radius: 1e6, karman: 1e4, ring: 'Stone', ringDensity: 'dense', seed: 5}));
	const sR = Sc.build(ringG[0], {day, port: 'geode', portWorld: ringG[1].world, portField: 'ring'}), stR = sR.station, wR = sR.bodies.find(b => b.name == ringG[1].world), ring = Rg.ringOf(wR, ringG[0]), L = Rg.locate(ring, stR.c);
	ok('9. in a ring: in the ring\'s sheet, in a band that is not a gap, above the world\'s hold, its mouth out of the sheet', Math.abs(L.z) < 1 && L.band && !L.band.gap && L.r > wR.radius + wR.karman && Math.abs(V.dot(stR.axis, ring.ax)) > 0.999 && stR.field == ring.id && stR.name == wR.name + ' Geode' && stR.world == wR, {z: L.z, band: L.band});
	const sB = Sc.build(beltG[0], {day, port: 'geode', portWorld: beltG[1].world, portField: beltG[1].field}), stB = sB.station, fB = Mi.fields(sB, beltG[0]).find(f => f.id == beltG[1].field);
	ok('10. in a belt: at the belt\'s charted site, named for the belt, with no world of its own', fB && V.len(V.sub(stB.c, fB.pos)) < 1 && stB.name == fB.name + ' Geode' && stB.world == null && stB.field == fB.id, stB.name);
	const plain = Sc.build(ringG[0], {day, port: 'geode', portWorld: ringG[1].world});
	ok('11. with no field named, or a class that is not an asteroid port, it stays in the usual orbit', plain.station.field == null && V.len(V.sub(plain.station.c, stR.c)) > 1000 && Sc.build(ringG[0], {day, port: 'trefoil', portWorld: ringG[1].world, portField: 'ring'}).station.field == null);
	ok('12. the field\'s own asteroids at the site: some lie where the port is (the game clears them: play.js clearOfPort)', Rg.rocksAround(ring, stR.c, 7500, {}).length > 10);

	/* ---- what it offers ---- */
	const gp = Object.assign({id: 'orbital'}, ringG[1]);
	ok('13. a starport: ships up to L, modules up to size 5, storage; pads for S and M, and (2026-12-25, in its drydock, with a controller of its own) Large berths and two X-Large ones; a market that mines, refines and builds', Hg.yardSizes(gp).pop() == 'L' && Hg.services(gp).outfit.maxSize == 5 && Hg.services(gp).storage && Atc.padsOf(gp).every(p => p.size == 'S' || p.size == 'M') && Atc.padsOf({id: 'drydock', cls: 'geode', drydock: true}).some(p => p.size == 'L') && Atc.padsOf({id: 'drydock', cls: 'geode', drydock: true}).filter(p => p.size == 'XL').length == 2 && !!E.PORT_ECON.geode && E.PORT_ECON.geode.mix.extraction >= 0.5 && T.POP.ports.geode > T.POP.ports.trefoil);

	/* ---- colonies ---- */
	const K = Co.PORTS.asteroid, sum = o => Object.values(o).reduce((a, b) => a + b, 0);
	ok('14. a port to claim: an asteroid port, 6,400 t (less metal than a station, more machinery), tier 2', K && K.cls == 'geode' && K.field == 'ring' && sum(K.goods) == 6400 && K.goods.Iron < Co.PORTS.station.goods.Iron && K.goods.Machinery > Co.PORTS.station.goods.Machinery && sum(K.goods) < sum(Co.PORTS.station.goods));
	/* an unclaimed system with a ring that can hold one, and one without, within a jump of an office */
	let office = null, withRing = null, without = null;
	for (const [s, p] of ports) { if (p.owner != home.id) continue; const o = {star: s, owner: home.id}, c = Co.candidates(Tr.newPlayer(home.id), o, day, 6, 12); const a = c.find(x => T.ringWorlds(x).length), b = c.find(x => !T.ringWorlds(x).length); if (a && b) { office = o; withRing = a; without = b; break } }
	const me = Tr.newPlayer(home.id); me.wallet[home.currency.code] = 1e9; me.rep[home.id] = 300;
	const ck = office && Co.canClaim(me, office, withRing, 'asteroid', day, 6), no = office && Co.canClaim(me, office, without, 'asteroid', day, 6);
	ok('15. claimed only where a ringed world\'s ring can hold it: its world is that ringed world', office && ck.ok && T.ringWorlds(withRing).some(p => p.name == ck.world) && !no.ok && /ring/.test(no.why), {ck, no});
	const r = office && Co.claim(me, office, withRing, 'asteroid', day, 6), c = r && r.ok && me.colonies[0];
	ok('16. the claim is filed with that world, and asks for the asteroid port\'s goods', c && c.port == 'asteroid' && c.world == ck.world && sum(Co.left(c)) == 6400, c && {port: c.port, world: c.world});
	if (c) { Co.beacon(me, c, day); me.cargo = Object.assign({}, Co.left(c)); Co.deliver(me, c, day) }
	const po = c && Co.portOf(me, withRing, day + 2);
	ok('17. built, the colony\'s port is an asteroid port in that ring', po && po.cls == 'geode' && po.field == 'ring' && po.world == c.world && po.colony && Sc.build(withRing, {day: day + 2, port: po.cls, portWorld: po.world, portField: po.field}).station.field == 'ring:' + c.world, po);
	ok('18. the save keeps such a colony', (() => { const b = Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(me)))); return b && b.colonies[0] && b.colonies[0].port == 'asteroid' && b.colonies[0].world == c.world })());
	/* the facility: a colony on the ground gains a port in space */
	const FA = Co.FAC.aport, slot = Co.colonySlots(c, withRing).find(x => x.body == c.world), other = Co.colonySlots(c, withRing).find(x => !T.geodeWorld(x.p));
	ok('19. a facility too: tier 2, 6,400 t, built in orbit of a ringed world whose ring can hold one and nowhere else', FA && FA.tier == 2 && FA.t == 6400 && FA.where == 'orbit' && FA.needs(slot.p) && (!other || !FA.needs(other.p)) && (!other || !Co.canBuild(c, withRing, 'aport', other.body, 'orbit').ok));
	const g = {id: withRing.id, star: {id: withRing.id, name: withRing.name, at: [withRing.x, withRing.y, withRing.z]}, sponsor: home.id, port: 'soutpost', world: 'ground', stage: 'done', opens: day, builds: [], points: {t2: 0, t3: 0}}, pg = {colonies: [g]};
	ok('20. a colony whose port is on the ground has none in space, until its asteroid port is built: then that is its port in space', Co.portOf(pg, withRing, day + 1) === null && (() => { g.builds.push({fac: 'aport', body: ck.world, where: 'orbit', done: false}); const before = Co.portOf(pg, withRing, day + 1); g.builds[0].done = true; const after = Co.portOf(pg, withRing, day + 1); return before === null && after && after.cls == 'geode' && after.world == ck.world && after.field == 'ring' && after.colony })());
} catch (e) { N++; console.log('FAIL (exception) ' + (e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed');
process.exit(N ? 1 : 0);
