/* Rifthelm: the board of a Wasteland system's port (apps/rudolf-rifthelm/www/wastework.js; docs/plan-rifthelm-ultra-worlds.md,
   Part 9, item 6): research and anti-Riftborn missions, offered nowhere else in the Rift; the new kinds done, paid and
   failed; the ships they bring; the save and the wing; in node.
     node tests/rifthelm_wastework_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const Wk = req('wastework.js'), G = req('galaxy.js'), T = req('travel.js'), F = req('factions.js'), E = req('economy.js'), En = req('encounters.js'), X = req('explore.js'), Ct = req('contracts.js'), Tr = req('trade.js'), S = req('ships.js'), Ca = req('canisters.js'), Sv = req('save.js'), Wg = req('wing.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
try {
	const M0 = F.majors()[0], at = G.toRift([M0.star.x, M0.star.y, M0.star.z]), anch = T.havensNear(at, 120).map(x => x.star), WS = anch.filter(s => G.wasteland(s)), W = WS[0], O0 = anch.find(s => !G.wasteland(s));
	const pilot = () => { const p = Tr.newPlayer(M0.id); p.explore = null; p.missions = []; return p }, port = s => T.portsAt(s, 5)[0], me = pilot(), K = Wk.WORK;
	const days = [...Array(40)].map((_, i) => 100 + i), boards = WS.slice(0, 6).flatMap(s => days.map(d => ({s, d, l: Wk.offers(me, s, port(s), d + 0.3)}))), all = boards.flatMap(b => b.l), of = t => all.filter(m => m.type == t);
	ok('1. a port in a Wasteland system has a board every day, with research and work against the Riftborn on it', WS.length >= 3 && boards.every(b => b.l.filter(m => m.by == Wk.BY.research).length >= 2 && b.l.filter(m => m.by == Wk.BY.marshals).length >= 1), boards.filter(b => b.l.length < 3).slice(0, 2));
	ok('2. no other port of the Rift has one, nor the Maw\'s, nor any this side: nothing changes there', !Wk.offers(me, O0, port(O0), 100).length && !Wk.offers(me, G.RIFT_HEART, T.portsAt(G.RIFT_HEART, 5)[0], 100).length && F.majors().slice(0, 5).every(m => !Wk.offers(me, m.star, T.portsAt(m.star, 5)[0], 100).length) && !En.offers(me, port(O0), 100, [], at).length && !X.offers(me, O0, port(O0), 100).length);
	const mean = t => of(t).length / boards.length;
	ok('3. the kinds the game had (surveys, ruins) and new ones of both sorts (graveyard, samples; hunt, warship)', ['survey', 'graveyard', 'samples', 'hunt', 'warship'].every(t => of(t).length > 20) && of('ruin').length > 5 && mean('samples') > 1.2 && mean('hunt') > 1.5 && mean('warship') > 0.45 && mean('warship') < 0.75, ['survey', 'ruin', 'graveyard', 'samples', 'hunt', 'warship'].map(t => t + ' ' + mean(t).toFixed(2)));
	ok('4. the same board for every pilot on a day, another the next day; each with an id of its own', JSON.stringify(Wk.offers(pilot(), W, port(W), 100.1)) == JSON.stringify(Wk.offers(pilot(), W, port(W), 100.9)) && JSON.stringify(Wk.offers(me, W, port(W), 100)) != JSON.stringify(Wk.offers(me, W, port(W), 101)) && new Set(all.map(m => m.id)).size == all.length);
	const coin = M0.currency.code;
	ok('5. paid in the pilot\'s own coin; each place within 14 pc, a star of the Rift that is there', all.every(m => m.currency == coin && m.reward > 0 && m.issuer === null && m.dist <= 14 && /^R:/.test(m.star.id)) && all.slice(0, 60).every(m => { const s = G.inRealm('rift', () => G.lookup(m.star.id, null)); return s && Math.hypot(s.x - m.star.at[0], s.y - m.star.at[1], s.z - m.star.at[2]) < 1e-6 }));
	ok('6. what each asks is there: a world to survey, a ruin, a standing graveyard with that many wrecks', all.slice(0, 200).every(m => { const s = G.inRealm('rift', () => G.lookup(m.star.id, null)), pl = G.system(s).planets; return m.type == 'survey' ? pl.some(p => p.name == m.planet) : m.type == 'ruin' ? pl.some(p => p.name == m.planet && p.ruins) : m.type == 'graveyard' ? Ca.standing(s).some(y => y.id == m.site && y.world == m.world && y.wrecks.length >= m.n && m.n == 4) : true }));
	const su = m => m.reward / (E.rate(coin, m.posted) * 0.92);
	ok('7. the pay: surveys and ruins at twice what they pay this side; samples 1.8 to 2.4 times the goods\' worth and 500 SU; 8,000 SU a ship hunted; a warship far more', of('survey').every(m => Math.abs(su(m) - 2 * (300 + 120 * m.dist)) < 2) && of('ruin').every(m => Math.abs(su(m) - 2 * (2500 + 200 * m.dist)) < 2) && of('samples').every(m => { const g = m.tons * E.GOODS[m.good]; return su(m) > 1.79 * g + 498 && su(m) < 2.41 * g + 502 }) && of('hunt').every(m => Math.abs(su(m) - 8000 * m.n - 200 * m.dist) < 2) && of('warship').every(m => su(m) > 40000), of('warship').slice(0, 6).map(m => [m.hull, Math.round(su(m))]));

	/* a hunt */
	const start = m => { const p = pilot(), r = Wk.accept(p, m, 100); return {p, m: r.mission} }, starOf = m => G.inRealm('rift', () => G.lookup(m.star.id, null));
	{ const {p, m} = start(of('hunt').find(x => x.n == 3)), s = starOf(m), c = En.cast(s, 101, p, {visit: 1}), mine = c.filter(n => n.mission == m.id), none = En.cast(s, 101, pilot(), {visit: 1});
		ok('8. a hunt: its ships are at the system it names, Riftborn, as many as it asks, beside whoever else is there; none for a pilot without it', mine.length == 3 && mine.every(n => n.role == 'riftborn' && n.faction == 'riftborn' && En.hostile(p, n) && ['XS', 'S', 'M'].includes(n.ship.size)) && c.length == none.length + 3 && !none.some(n => n.mission) && new Set(c.map(n => n.id)).size == c.length, [mine.length, c.length, none.length]);
		const rep0 = JSON.stringify(p.rep), w0 = p.wallet[coin], need0 = En.need(m); mine.slice(0, 2).forEach(n => En.killed(p, n, {star: s, day: 101, own: {}}));
		const half = [m.kills, En.complete(m), En.need(m), En.cast(s, 101, p, {visit: 2}).filter(n => n.mission).length]; En.killed(p, {role: 'riftborn', faction: 'riftborn', ship: En.riftborn(S.hull('kestrel'))}, {star: s, day: 101, own: {}}); const out = En.settle(p, 101.2);
		ok('9. any Riftborn destroyed there counts; those left come again; then it is paid, and nobody\'s standing moves', /^3 Riftborn ships to destroy at /.test(need0) && half[0] == 2 && !half[1] && /^1 Riftborn ship to destroy/.test(half[2]) && half[3] == 1 && out.length == 1 && out[0].ok && p.wallet[coin] == w0 + m.reward && JSON.stringify(p.rep) == rep0 && !p.missions.length, {half, out, need0});
		const q = start(of('hunt')[0]); En.killed(q.p, {role: 'riftborn', faction: 'riftborn', ship: En.riftborn(S.hull('kestrel'))}, {star: W.id == q.m.star.id ? O0 : W, day: 101, own: {}});
		ok('10. one destroyed anywhere else does not', !(q.m.kills > 0)) }
	/* a warship */
	{ const {p, m} = start(of('warship')[0]), s = starOf(m), c = En.cast(s, 101, p, {visit: 1}), w = c.find(n => n.mission == m.id), none = En.cast(s, 101, pilot(), {visit: 1}), h = S.hull(m.hull);
		ok('11. a warship: a named large hull three times as tough as the one it copies, with an escort of two', w && w.name == m.foe && w.ship.size == 'L' && w.ship.hull == h.hull * 3 && c.length == none.length + 3 && c.filter(n => n.mission).length == 1 && Wk.NAMES.includes(m.foe), w && [w.name, w.ship.hull, c.length, none.length]);
		En.killed(p, c.find(n => !n.mission), {star: s, day: 101, own: {}}); const early = En.complete(m); En.killed(p, w, {star: s, day: 101, own: {}});
		ok('12. only the warship itself counts, not its escort; gone once it is destroyed', !early && En.complete(m) && !Wk.foes(p, s.id).length && En.settle(p, 101)[0].ok) }
	/* samples */
	{ const {p, m} = start(of('samples').find(x => x.star.id == W.id)), g = m.good; p.cargo = {[g]: m.tons - 1, Munitions: 20}; p.cost = {[g]: 5}; En.tick(p, W.id, 0, true); const no = [m.delivered, p.cargo[g], p.cargo.Munitions];
		p.cargo[g] = m.tons + 2; En.tick(p, O0.id, 0, true); const away = m.delivered; En.tick(p, W.id, 0, false); const flying = m.delivered; En.tick(p, W.id, 0, true);
		ok('13. samples: taken from the hold when docked at a port of that system with all of them aboard, not before, and never the munitions', !no[0] && no[1] == m.tons - 1 && no[2] == 20 && !away && !flying && m.delivered && p.cargo[g] == 2 && p.cargo.Munitions == 20, {no, cargo: p.cargo});
		const out = En.settle(p, 100.5), again = Wk.offers(p, W, port(W), 100.6), list = Wk.offers(pilot(), W, port(W), m.posted + 0.6);
		const p2 = pilot(); p2.missions = [Object.assign({}, m, {done: false})]; En.settle(p2, m.posted + 0.1);
		ok('14. paid at once; and what was paid for is not on the board again that day', out[0].ok && list.some(x => x.id == m.id) && !Wk.offers(p2, W, port(W), m.posted + 0.6).some(x => x.id == m.id) && p2.workDone.length == 1 && Array.isArray(again)) }
	{ const p = pilot(); p.missions = [{id: 'sd:x', kind: 'surface', type: 'delivery', issuer: M0.id, star: {id: 'x', name: 'X', at: [0, 0, 0]}, port: 'surface:X b:camp', good: 'Food', tons: 5, reward: 100, currency: coin, due: 200, done: false}]; p.cargo = {Munitions: 9}; En.tick(p, 'x', 0, true);
		ok('15. a surface delivery is not taken for a load of munitions (it was: 5 t of munitions at any port there finished it)', !p.missions[0].delivered && p.cargo.Munitions == 9) }
	/* a graveyard recorded */
	{ const {p, m} = start(of('graveyard')[0]), s = starOf(m), y = Ca.standing(s).find(q => q.id == m.site), w = y.wrecks.map(q => q.id), go = (id, d, t) => { let r = null; for (let i = 0; i < t * 10 && !r; i++) r = Wk.record(p, s.id, y.id, id, d, 0.1); return r };
		const far = go(w[0], 2500, 20), part = go(w[0], 500, 5), left = Wk.record(p, s.id, y.id, w[0], 3000, 0.1), short = go(w[0], 500, 5), one = go(w[0], 500, 4), twice = go(w[0], 500, 20), n1 = En.need(m);
		ok('16. a graveyard: a wreck is recorded after 8 seconds together within 2 km of it, once', !far && !part && !left && !short && one && one.n == 1 && !one.done && !twice && /^Record 3 more wrecks of the graveyard over /.test(n1), {one, twice, n1});
		const other = Wk.record(p, 'R:none', y.id, w[1], 10, 60), r2 = go(w[1], 100, 9), r3 = go(w[2], 100, 9), r4 = go(w[3], 100, 9);
		ok('17. four of them, and it is done and paid', !other && r2.n == 2 && r3.n == 3 && r4.done && En.complete(m) && En.settle(p, 101)[0].ok && !Wk.recording(p, s.id, y.id, w[0])) }
	/* survey: explore.js's own */
	{ const {p, m} = start(of('survey')[0]); X.surveyDone(p, m.star.id, m.planet); ok('18. a survey from this board is done as any other survey', En.settle(p, 101)[0].ok && /^Survey /.test(m.text)) }
	/* the limit, the time */
	{ const p = pilot(), l = Wk.offers(p, W, port(W), 100); l.slice(0, 3).forEach(m => Wk.accept(p, m, 100)); const four = Wk.accept(p, all[50], 100), left = Wk.offers(p, W, port(W), 100), rep0 = JSON.stringify(p.rep), late = En.settle(p, 121);
		ok('19. three missions at once, those taken off the board; late after 20 days, and no power minds', l.length >= 3 && !four.ok && left.length == l.length - 3 && p.missions.length == 0 && late.length == 3 && late.every(x => !x.ok) && JSON.stringify(p.rep) == rep0 && !En.settle(p, 121).length) }
	/* the save */
	{ const {p, m} = start(of('graveyard')[0]); m.seen = ['a', 'b']; p.workDone = ['wm0:x:orbital:100']; const back = Sv.unpackPlayer ? Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(p)))) : null;
		ok('20. the save keeps the missions in hand, the work done on them, and what was paid for that day', back && back.missions.length == 1 && back.missions[0].seen.join() == 'a,b' && back.missions[0].n == 4 && back.workDone.join() == 'wm0:x:orbital:100', back && back.missions) }
	/* the wing */
	{ const ms = ['hunt', 'warship', 'samples', 'graveyard'].map(t => start(of(t)[0]).m), u = ms.map(m => Wg.unpackMission(JSON.parse(JSON.stringify(Wg.packMission(m)))));
		ok('21. a wing can share them: each kind travels whole', u.every((x, i) => x && x.m.type == ms[i].type && x.m.kind == 'waste' && x.m.text == ms[i].text && (x.m.n || null) == (ms[i].n || null) && x.m.by == ms[i].by) && u[1].m.hull == ms[1].hull && u[1].m.foe == ms[1].foe && u[3].m.site == ms[3].site && En.need(u[1].m) == En.need(ms[1]));
		const bad = (i, o) => Wg.unpackMission(Object.assign(JSON.parse(JSON.stringify(Wg.packMission(ms[i]))), o));
		ok('22. and a broken one is refused', !bad(0, {n: 0}) && !bad(0, {n: 999}) && !bad(0, {n: null}) && !bad(0, {kind: 'x'}) && !bad(0, {type: 'x'})) }
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
