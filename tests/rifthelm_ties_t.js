/* Rifthelm's sites tied into the rest of the game (L4.8, docs/plan-rifthelm-sites.md), in node: recovery contracts (recovery.js), a
   colony's excavation and its relic of note (colonies.js), and the ships that fall over it.
     node tests/rifthelm_ties_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const Rc = req('recovery.js'), W = req('wrecksites.js'), G = req('galaxy.js'), F = req('factions.js'), T = req('travel.js'), Tr = req('trade.js'), En = req('encounters.js'), E = req('economy.js'), Sv = req('save.js'), Co = req('colonies.js'), X = req('explore.js'), St = req('sites.js'), Ar = req('artifacts.js'), Wg = req('wing.js'), S = req('ships.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), copy = o => JSON.parse(JSON.stringify(o)), at = s => [s.x, s.y, s.z];
try {
	/* ports to ask at: each power's capital and the ports about it; and those nobody holds, on the fronts */
	const day = 185, port = (s, d) => T.portFor(s, d), mk = (s, p, d) => E.market(s, d, {port: p}).holder;
	const near = (p, r, n) => G.starsNear(...p, Math.min(r, Math.cbrt(400 / (4.19 * (G.numberDensity(...p) + 1e-9))))).filter(x => x.kind == 'star').slice(0, n);   /* (toward the Core they crowd) */
	const held = [], free = [];
	for (const m of F.majors()) for (const s of [m.star].concat(near(m.at, 9, 14))) { const p = port(s, day); if (p) { const h = mk(s, p, day); if (h) held.push({s, p, h}) } }
	for (const w of F.wars()) for (const y of w.systems.slice(0, 4)) for (const s of free.length > 24 ? [] : near(y.at, 5, 8)) { const p = port(s, day); if (p && !p.colony && !mk(s, p, day) && !free.some(q => q.s.id == s.id)) free.push({s, p, h: null}) }
	const pilot = () => { const q = Tr.newPlayer(F.majors()[0].id); return q };
	const all = l => l.flatMap(x => Rc.offers(pilot(), x.s, x.p, x.h, day, 'Test port').map(m => ({m, x}))), navy = all(held), gang = all(free);
	ok('0. ports of the powers and ports nobody holds, to ask at', held.length > 100 && free.length > 5, [held.length, free.length]);
	ok('1. a power posts for its own lost ships, within 8 pc, in its own coin: the recorder\'s worth to it and 500 SU a parsec', navy.length > 5 && navy.every(({m, x}) => { const w = W.notices(x.s, day).find(q => q.site.id == m.site && q.star.id == m.star.id), su = 1500 * W.stepOf(w.site) + 500 * w.d; return m.type == 'recover' && m.issuer == x.h && m.of == x.h && w.site.faction == x.h && w.d <= 8 && m.currency == F.byId(x.h).currency.code && Math.abs(m.reward - su * E.rate(m.currency, day)) <= 1 }), navy.filter(({m, x}) => { const w = W.notices(x.s, day).find(q => q.site.id == m.site && q.star.id == m.star.id); return !(w && w.site.faction == x.h && w.d <= 8 && m.issuer == x.h && Math.abs(m.reward - (1500 * W.stepOf(w.site) + 500 * w.d) * E.rate(m.currency, day)) <= 1) }).slice(0, 2).map(({m, x}) => [m, x.h, W.notices(x.s, day).map(q => [q.site.id, q.site.size, q.site.faction, q.d])]));
	ok('2. where nobody holds the port a gang asks for a power\'s recorder: twice its worth and 500 SU a parsec, less the traders\' cut; never its own backer\'s', gang.length > 2 && gang.every(({m, x}) => { const w = W.notices(x.s, day).find(q => q.site.id == m.site && q.star.id == m.star.id), g = F.byId(m.issuer), su = (3000 * W.stepOf(w.site) + 500 * w.d) * 0.92; return m.type == 'leak' && g.type == 'criminal' && g.sponsor != m.of && F.byId(m.of).kind == 'major' && Math.abs(m.reward - su * E.rate(m.currency, day)) <= 1 }), gang.map(q => q.m));
	console.log('  (posted: ' + navy.length + ' at ' + held.length + ' ports held, ' + gang.length + ' at ' + free.length + ' free ones)');
	ok('3. two at most, the same all day; none in a season\'s last days, none in the Rift, none at a small power\'s', navy.concat(gang).every(({x}) => Rc.offers(pilot(), x.s, x.p, x.h, day, 'a').length <= 2) && JSON.stringify(Rc.offers(pilot(), navy[0].x.s, navy[0].x.p, navy[0].x.h, day + 0.7, 'a')) == JSON.stringify(Rc.offers(pilot(), navy[0].x.s, navy[0].x.p, navy[0].x.h, day, 'a'))
		&& held.slice(0, 60).every(x => !Rc.offers(pilot(), x.s, x.p, x.h, 207, 'a').length) && !Rc.offers(pilot(), Object.assign({}, navy[0].x.s, {rift: true}), navy[0].x.p, null, day, 'a').length && !Rc.offers(pilot(), navy[0].x.s, navy[0].x.p, F.minors()[0].id, day, 'a').length);
	/* taken on, done */
	const run = ({m, x}) => { const p = pilot(), r = Rc.accept(p, m, day), star = G.lookup(m.wreckStar, null), w = W.here(null, star, day).find(q => q.id == m.site); return {p, r, star, w, x, m: r.mission} };
	const a = run(navy[0]), known = !!W.recOf(a.p, a.star.id, a.w), need0 = En.need(a.m), again = Rc.offers(a.p, a.x.s, a.x.p, a.x.h, day, 'a').some(q => q.site == a.m.site);
	ok('4. taken on, its wreck is known, it is due in 20 days, and it is not offered again', a.r.ok && known && a.m.due == day + 20 && !again && /^Take the recorder from the wreck on .+: land within 60 m of it for 10 s, before day 210$/.test(need0) && !Rc.accept(Object.assign(pilot(), {missions: [1, 2, 3].map(i => ({id: 'x' + i}))}), navy[0].m, day).ok, {need0, again});
	const early = Rc.deliver(a.p, a.x.p, a.x.h, day).length, it = W.takeRecorder(a.p, a.star, a.w, day + 1, []), tk = Rc.took(a.p, a.star.id, a.w, it), need1 = En.need(a.m);
	ok('5. its recorder taken, what is left is to bring it back: the way is the port\'s', !early && tk === a.m && a.m.have && a.m.star.id == a.x.s.id && /^Return the recorder to any port of the /.test(need1) && !Rc.wanted(a.p, a.star.id, a.w), {need1});
	const saved = Sv.unpackPlayer(copy(Sv.packPlayer(a.p))), other = F.majors().find(q => q.id != a.x.h);
	const wrong = Rc.deliver(a.p, a.x.p, other.id, day + 2).length, rep0 = a.p.rep[a.x.h], w0 = a.p.wallet[a.m.currency] || 0, law0 = a.p.lawful, got = Rc.deliver(a.p, a.x.p, a.x.h, day + 2), rep1 = a.p.rep[a.x.h], pay = En.settle(a.p, day + 2);
	ok('6. any port of that power takes it, no other: its standing for the recorder (+15) and for the mission (+30), and the pay once', !wrong && got.length == 1 && Math.abs(rep1 - rep0 - 15) < 1e-9 && Math.abs(a.p.rep[a.x.h] - rep1 - 30) < 1e-9 && a.p.lawful == law0 + 2 && !a.p.salvage.rec.length && pay.length == 1 && pay[0].ok && a.p.wallet[a.m.currency] - w0 >= a.m.reward * 0.5 && !a.p.missions.length, {rep: [rep0, rep1, a.p.rep[a.x.h]], pay});
	ok('7. the save keeps it, and which recorder it is', saved.missions.length == 1 && saved.missions[0].have && saved.salvage.rec[0].c == saved.missions[0].id && Rc.deliver(saved, a.x.p, a.x.h, day + 2).length == 1);
	/* the gang's */
	const b = run(gang[0]), bi = W.takeRecorder(b.p, b.star, b.w, day + 1, []); Rc.took(b.p, b.star.id, b.w, bi); const nb = En.need(b.m), r0 = [b.p.rep[b.m.of], b.p.rep[b.m.issuer]], atHeld = Rc.deliver(b.p, navy[0].x.p, navy[0].x.h, day + 2).length, atFree = Rc.deliver(b.p, free.find(x => x.s.id != b.x.s.id).p, null, day + 2).length, set = En.settle(b.p, day + 2);
	ok('8. the gang\'s goes to any port nobody holds, not to a power\'s: that power minds, the gang is pleased', !atHeld && atFree == 1 && set[0].ok && b.p.rep[b.m.of] < r0[0] - 20 && b.p.rep[b.m.issuer] > r0[1] + 25 && /, or any port nobody holds$/.test(nb), {nb, r0, r1: [b.p.rep[b.m.of], b.p.rep[b.m.issuer]]});
	/* what ends one */
	const c = run(navy[0]), before = Rc.check(c.p, 209).length, gone = Rc.check(c.p, 210), repc = copy(c.p.rep);
	ok('9. the season turned with the recorder not taken: the contract goes with the wreck, and nobody minds', !before && gone.length == 1 && /cleared away/.test(gone[0].text) && !c.p.missions.length && !En.settle(c.p, 211).length && JSON.stringify(repc) == JSON.stringify(c.p.rep));
	const d = run(navy[0]); Rc.took(d.p, d.star.id, d.w, W.takeRecorder(d.p, d.star, d.w, day, [])); const kept = Rc.check(d.p, 215).length; W.deal(d.p, 0, 'black', {id: 'orbital'}, null, day + 1, () => 0); const lost = Rc.check(d.p, day + 1), twice = Rc.check(d.p, day + 1).length, fail = En.settle(d.p, day + 1);
	ok('10. in hand, it outlasts the season; sold elsewhere, the contract has failed, once', !kept && lost.length == 1 && !twice && fail.length == 1 && !fail[0].ok && !d.p.missions.length, {lost, fail});
	const e = run(navy[0]), took1 = Rc.took(e.p, e.star.id, e.w, {k: 'old'}), other2 = Rc.took(e.p, e.star.id, {id: 'wreck:nowhere'}, {k: 'rec'});
	ok('11. another wreck\'s recorder does not count, and a wing is not offered it', !took1 && !other2 && !Wg.unpackMission(Wg.packMission(e.m)));
	const sick = [{kind: 'recovery', id: 'q', type: 'recover', star: {id: 'a', name: 'b', at: [0, 0, 0]}, due: 500, text: 'x'}]; ok('12. one a hand has spoilt in the save harms nothing', !Rc.deliver({missions: sick}, {}, null, 1).length && !Rc.check({missions: sick}, 1).length && En.need(sick[0]) == 'x' && !En.settle(Object.assign(pilot(), {missions: sick}), 10).length);

	/* ---- the excavation ---- */
	let star = null, site = null; const c0 = F.majors()[2].at;
	for (const q of X.ruinsNear(c0, 45)) { const l = St.sitesAt(q.star, 0, {}).find(y => y.kind == 'field'); if (l && T.wildAt(q.star, day)) { star = q.star; site = l; break } }
	ok('13. a system with a ruin field, and no port of its own', !!star); if (!star) throw new Error('no ruin');
	const me = pilot(), col = {id: star.id, star: {id: star.id, name: star.name, at: at(star)}, sponsor: null, independent: true, port: 'outpost', world: G.system(star).planets[0].name, stage: 'done', opens: 1, paid: day, last: day, need: {}, got: {}, builds: [], points: {t2: 0, t3: 0}, pop: 50000}; me.colonies = [col];
	const can = () => Co.canBuild(col, star, 'dig', site.world, 'surface', Co.openDigs(me, col, star)[0] || null, me), no0 = can(), Lo = St.layout(site);
	const m1 = bits => { X.siteSeen(me, star, site, false, day).rec.b = bits; return can() }; const some = m1(3), three = m1(7 & ((1 << Lo.structs.length) - 1)), full = m1((7 & ((1 << Lo.structs.length) - 1)) | St.BITS.VAULT);
	ok('14. an excavation goes only at a ruin surveyed from the ground: three of its structures and the vault', !no0.ok && /surveyed from the ground/.test(no0.why) && no0.why.includes(site.world) && !some.ok && !three.ok && full.ok, {no0, some, three, full});
	const none = Co.canBuild(Object.assign({}, col, {star: {name: 'Bare'}}), G.starsNear(...c0, 3).find(s => s.kind == 'star' && !G.system(s).planets.some(p => p.ruins)), 'dig', 'x', 'surface', null, me); ok('15. none where there is no ruin', !none.ok && /has no ruin/.test(none.why), none);
	const u0 = Co.used(col, site.world, 'surface'), e0 = Co.economy(col, star), bl = Co.startBuild(col, star, 'dig', site.world, 'surface', day, Co.openDigs(me, col, star)[0], me), again2 = Co.canBuild(col, star, 'dig', site.world, 'surface', Co.ruins(me, col, star)[0], me), f0 = Co.feeds(col, star, day);
	ok('16. about 800 t of goods, the most of it machinery; one a ruin; it takes no slot', bl.ok && Math.abs(sum(bl.build.need) - 800 * (G.system(star).planets.concat(...G.system(star).planets.map(p => p.moons || [])).find(p => p.name == site.world).g > 1.5 ? 1.25 : 1)) < 5 && Object.values(bl.build.need).every(v => v <= bl.build.need.Machinery) && !again2.ok && /has its excavation/.test(again2.why) && Co.used(col, site.world, 'surface') == u0 && !Co.openDigs(me, col, star).length && !Object.keys(f0).length, {bl, again2});
	bl.build.got = Object.assign({}, bl.build.need); Co.finishBuild(col, bl.build, day + 1); const e1 = Co.economy(col, star), feed = Co.feeds(col, star, day + 2);
	ok('17. built, it counts as research and as tourism, earns its tier 2 point, and feeds 0.4 t of Artefacts a day to the port', !Object.keys(e0).length && e1.hightech > 0 && e1.tourism > 0 && Object.keys(e1).length == 2 && col.points.t2 == 1 && feed.Artefacts == 0.4 && Object.keys(feed).length == 1, {e1, feed});
	const ctx = {port: {id: 'orbital', cls: 'trefoil', world: col.world, colony: true}, econ: e1, people: col.pop, P: me}, m0 = E.market(star, day + 3, ctx).prices.Artefacts, m2 = E.market(star, day + 3, Object.assign({feed}, ctx)).prices.Artefacts;
	ok('18. ten days of it at most on the market\'s shelf', m0.none && !m2.none && m2.stock >= 1 && m2.stock <= 4, {m0, m2});
	/* ---- the relic ---- */
	const relic = {k: 'relic', s: star.id + '|' + site.id, n: 'v', w: site.world, h: null, v: 22000, r: 0}; me.artifacts = [{k: 'device', s: 'a|b', n: '1', w: 'Q', h: null, v: 0, r: 0}, relic];
	const early2 = Co.showRelic(me, col, 1); col.builds.push({id: 'r', fac: 'research', body: col.world, where: 'orbit', need: {}, got: {}, done: true, finished: day});
	const q0 = Co.stats(col, star), t0 = Co.tradeOf(col, q0), dev = Co.showRelic(me, col, 0), sh = Co.showRelic(me, col, 1), q1 = Co.stats(col, star), t1 = Co.tradeOf(col, q1), odd = s => s.tourism / s.hightech;
	ok('19. a relic of note is shown at a research station, and nothing else is', !early2.ok && /research station/.test(early2.why) && !dev.ok && sh.ok && me.artifacts.length == 1 && col.relic === relic, {early2, dev});
	ok('20. the colony\'s tourism counts a tenth more, and so does the trade it brings', Math.abs(odd(q1.econ) / odd(q0.econ) - 1.1) < 1e-9 && Math.abs(t1 / t0 - (1 + 0.1 * q1.econ.tourism)) < 1e-9 && t1 > t0, {q0: q0.econ, q1: q1.econ, t0, t1});
	me.artifacts.push(Object.assign({}, relic, {n: '3'})); const two = Co.showRelic(me, col, 1), sv = Sv.unpackPlayer(copy(Sv.packPlayer(me))).colonies[0], back = Co.takeRelic(me, col);
	ok('21. one a colony; the save keeps it; taken back it is among the finds again', !two.ok && sv.relic && sv.relic.v == 22000 && sv.builds[0].dig.id == site.id && back.ok && !col.relic && me.artifacts.length == 3 && !Co.takeRelic(me, col).ok && Ar.nameOf(back.relic).startsWith('the '));
	me.artifacts = Array.from({length: 64}, (_, i) => ({k: 'chart', s: 's' + i, n: 'v', w: 'Q', h: null, v: 0, r: 0})); col.relic = relic; ok('22. not taken back into records that are full', !Co.takeRelic(me, col).ok && col.relic === relic);
	/* the camp */
	const sites = X.ruinsNear(c0, 60).slice(0, 40).flatMap(q => St.sitesAt(q.star, 0, {})).filter(s => s.kind == 'field' || s.kind == 'outlier');
	ok('23. the camp stands clear outside the ruin, the same every time, for few triangles', sites.length > 5 && sites.every(s => { const k = St.camp(s), m = St.pieceMesh(k, 'hi'); return Math.hypot(...k.c) - k.r > s.radius && JSON.stringify(k) == JSON.stringify(St.camp(s)) && m.p.length / 9 < 400 && m.p.every(Number.isFinite) }), sites.length);
	/* a raider down over a colony */
	const fell = W.fell(me, {star: star.id, world: site.world, dir: [1, 0, 0], ship: S.ships().find(s => s.who.includes('pirate')).id, day, f: null, me: 1});
	ok('24. a raider down over a colony is a crash site there for the season', fell.fallen && W.here(me, star, day).some(x => x.id == fell.id) && !W.here(me, star, 215).some(x => x.id == fell.id));
} catch (e) { ok('no exception', false, String(e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
