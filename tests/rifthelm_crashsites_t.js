/* Rifthelm's crash sites (L4.6, docs/plan-rifthelm-sites.md: wrecksites.js), in node: which there are and that nothing else
   moved, the beacon's days, what each holds, the record and its save, recorders and what they fetch where, notices, the
   mesh on its ground.
     node tests/rifthelm_crashsites_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = f => require(path.join(DIR, f));
const W = req('wrecksites.js'), St = req('sites.js'), S = req('ships.js'), G = req('galaxy.js'), F = req('factions.js'), T = req('travel.js'), Sv = req('save.js'), Tr = req('trade.js'), O = req('outfit.js'), E = req('economy.js'), R = req('reputation.js'), Ca = req('canisters.js'), X = req('explore.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const M = F.majors(), home = M[0].star, at = s => [s.x, s.y, s.z], dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), newP = () => Tr.newPlayer(M[0].id);
try {
	const stars = M.slice(0, 6).flatMap(m => G.starsNear(m.at[0], m.at[1], m.at[2], 22)).filter(x => x.kind == 'star'), day = 214, season = F.seasonOf(day);
	const all = []; let port = 0, t0 = Date.now(), wrecks = 0;
	for (const s of stars) { const c = W.ctxOf(s, day), full = St.sitesAt(s, season, c); if (c.port) port++; for (const x of full) { if (x.kind == 'wreck') wrecks++; if (x.kind == 'hulk' || x.kind == 'wreck') all.push({s, x}) } }
	const ms = (Date.now() - t0) / stars.length;
	ok('1. there are old hulks and fresh wrecks round the powers, each on a world that can be landed on', all.filter(a => a.x.kind == 'hulk').length > 20 && all.filter(a => a.x.kind == 'wreck').length > 10 && all.every(({s, x}) => { const p = G.system(s).planets.flatMap(p => [p, ...(p.moons || [])]).find(p => p.name == x.world); return p && req('landing.js').landable(p).ok }), {stars: stars.length, hulks: all.filter(a => a.x.kind == 'hulk').length, wrecks, port, ms});
	ok('2. a wreck is not there before its day, is there from it to the season\'s end, and gone after', all.filter(a => a.x.kind == 'wreck').slice(0, 30).every(({s, x}) => { const on = d => W.here(null, s, d, W.ctxOf(s, d)).some(q => q.id == x.id); return !on(x.day - 0.5) && on(x.day) && on(season * 30 + 29.9) && !on(season * 30 + 30) }));
	ok('3. its beacon calls for six days; an old hulk\'s never', W.calling({kind: 'wreck', day: 10}, 15.9) && !W.calling({kind: 'wreck', day: 10}, 16) && !W.calling({kind: 'hulk'}, 10) && !W.calling({kind: 'wreck', fallen: true, day: 10}, 10));
	const hulkIds = d => all.filter(a => a.x.kind == 'hulk').slice(0, 40).map(({s}) => W.here(null, s, d, W.ctxOf(s, d)).filter(q => q.kind == 'hulk').map(q => q.id + q.ship + q.dir).join()).join('|');
	ok('4. old hulks are where they are, whatever the season', hulkIds(3) == hulkIds(214) && hulkIds(214) == hulkIds(900));
	const L = T.lanes(), long = L.edges.filter(e => e.kind == 'long'), relays = L.nodes.filter(n => n.kind == 'relay');
	ok('5. near a long lane is told without working the lanes out: at the capitals it joins and along it, not 40 pc off it', long.length > 0 && relays.every(n => W.nearLane(n.star) == (() => { const a = L.nodes[L.chains[n.chain].nodes[0]].at, b = L.nodes[L.chains[n.chain].nodes[L.chains[n.chain].nodes.length - 1]].at, v = b.map((q, i) => q - a[i]), k = v.reduce((t, q, i) => t + q * (n.at[i] - a[i]), 0) / v.reduce((t, q) => t + q * q, 0); return dist(n.at, a.map((q, i) => q + v[i] * k)) <= 10 })()) && L.chains.every(c => W.nearLane(L.nodes[c.nodes[0]].star)) && !W.nearLane({x: relays[0].at[0], y: relays[0].at[1], z: relays[0].at[2] + 40}));

	/* what they hold */
	const mk = (ship, o) => Object.assign({id: 'wreck:T:' + ship + ':7', kind: 'wreck', world: 'T', seed: 77, ship, size: S.hull(ship).size, length: S.hull(ship).length, day: 210, season: 7, dir: [0, 0, 1], radius: 900, faction: M[0].id, recorder: true}, o), byWho = w => S.ships().filter(s => s.who.includes(w) && W.CS.tons[s.size]);
	const navy = byWho('navy').filter(s => !s.who.includes('pirate')).map(s => W.hold(mk(s.id)));
	ok('6. a warship\'s wreck holds 2 to 6 t of munitions, a trader\'s its cargo, an old hulk nothing, a fallen ship nothing more', navy.every(h => h.length >= 2 && h.length <= 6 && h.every(g => g == 'Munitions')) && byWho('trader').every(s => { const h = W.hold(mk(s.id)); return h.length >= 1 && h.every(g => E.GOODS[g]) }) && !W.hold(mk('wren', {kind: 'hulk'})).length && !W.hold(mk('wren', {fallen: true})).length);
	const strips = S.ships().filter(s => W.CS.tons[s.size]).flatMap(s => [1, 2, 3, 4, 5].map(i => ({s, y: W.strip(mk(s.id, {seed: i * 991, id: 'hulk:T:' + i}))})));
	ok('7. stripped: 3 to 16 t of metals and electronics by its size', strips.every(({s, y}) => y.goods.length >= W.CS.tons[s.size][0] && y.goods.length <= W.CS.tons[s.size][1] && y.goods.every(g => E.GOODS[g])) && strips.some(({y}) => y.goods.includes('Electronics')) && strips.some(({y}) => y.goods.includes('Iron')));
	ok('8. and one or two of the modules it was built with, none of its core, 30 to 70% whole', strips.every(({s, y}) => { const f = O.stock(s), own = [...f.internal, ...f.external, ...f.utility].filter(Boolean).map(m => m.id + m.size); return y.modules.length <= 2 && (y.modules.length || !own.length) && y.modules.every(m => own.includes(m.id + m.size) && O.CAT[m.id].cat != 'core' && m.sv >= 0.3 && m.sv <= 0.7) }));
	const m0 = strips.find(q => q.y.modules.length).y.modules[0], whole = Object.assign({}, m0); delete whole.sv;
	ok('9. such a module is worth the health it has; making it whole costs four fifths of the rest, so it is no way to make money', Math.abs(O.price(m0) - O.price(whole) * m0.sv) <= 1 && O.price(m0) * 0.8 + O.mend(m0) >= O.price(whole) * 0.8 - 2 && O.mend(whole) == 0 && O.mend(null) == 0, [O.price(m0), O.price(whole), O.mend(m0)]);
	const pre = S.precursors().filter(h => W.CS.tons[h.size]), bps = Array.from({length: 600}, (_, i) => W.strip(mk(pre[i % pre.length].id, {kind: 'hulk', precursor: true, seed: i * 7919, id: 'hulk:P:' + i})));
	ok('10. an old Precursor craft gives no module, and three times in ten a module\'s blueprint, never a hull\'s', bps.every(y => !y.modules.length && (!y.bp || y.bp.id == 'precursor')) && Math.abs(bps.filter(y => y.bp).length / 600 - 0.3) < 0.06, bps.filter(y => y.bp).length / 600);
	ok('11. the same every time', JSON.stringify(W.strip(mk('wren'))) == JSON.stringify(W.strip(mk('wren'))) && JSON.stringify(W.hold(mk('wren'))) == JSON.stringify(W.hold(mk('wren'))));

	/* the record */
	const p = newP(), x = mk('wren');
	ok('12. found once; its hold taken a canister at a time', W.find(p, 's1', x, 212) && !W.find(p, 's1', x, 212) && (() => { const y = mk(byWho('trader')[0].id); W.find(p, 's1', y, 212); const n = W.hold(y).length; W.tookHold(p, 's1', y, 0); const left = W.holdLeft(y, W.recOf(p, 's1', y)); return left.length == n - 1 && left.every(q => q.i != 0) })());
	ok('13. each thing at it is done once', W.mark(p, 's1', x, W.STRIP) && !W.mark(p, 's1', x, W.STRIP) && !W.mark(p, 's1', {id: 'never found'}, W.STRIP));
	const f1 = W.fell(p, {ship: 'wren', world: 'Kesh b', dir: [0, 0.6, 0.8], star: 's2', day: 214.4, f: M[1].id, me: true}); for (let i = 0; i < 20; i++) W.fell(p, {ship: 'wren', world: 'Kesh c', dir: [1, 0, 0], star: 's2', day: 215, f: null});
	ok('14. a ship seen to fall is a site at once, for the season, sixteen at most, the oldest dropped first with its entry', f1.kind == 'wreck' && f1.fallen && p.salvage.fallen.length == 16 && !p.salvage.fallen.some(f => f.id == f1.id) && !W.recOf(p, 's2', f1) && new Set(p.salvage.fallen.map(f => f.id)).size == 16 && W.here(p, {id: 's2', x: 0, y: 0, z: 0, heart: true}, 216, {}).length == 16 && St.layout(f1).pois.length > 0);
	W.find(p, 's1', {id: 'hulk:Kesh b:0'}, 100);
	ok('15. the star map\'s card names those known at a star', W.known(p, 's1', 214).join() == 'a fresh wreck (T:wren),an old hulk (Kesh b)' || W.known(p, 's1', 214).some(t => t == 'an old hulk (Kesh b)') && W.known(p, 's2', 214).filter(t => t == 'a fallen ship (Kesh c)').length == 16, W.known(p, 's1', 214));
	const q = newP(); q.salvage = JSON.parse(JSON.stringify(p.salvage)); W.prune(q, 214); const kept = Object.keys(q.salvage.sites).length; W.prune(q, 241);
	ok('16. the season turned, its wrecks and fallen ships go, and an old hulk stays', kept == Object.keys(p.salvage.sites).length && !q.salvage.fallen.length && Object.keys(q.salvage.sites).join() == 's1|hulk:Kesh b:0', [kept, q.salvage]);

	/* recorders */
	const star = home, own = {surface: true, owner: M[0].id}, free = {surface: true, owner: null}, take = o => { const c = newP(), y = mk('wren', o); W.find(c, star.id, y, 212); return {c, it: W.takeRecorder(c, star, y, 212, []), y} };
	const a = take(), n0 = W.CS.step[S.hull('wren').size] * 1500;
	ok('17. a power\'s ship has a flight recorder, a pirate\'s none; an old hulk\'s is history; taken once', a.it.k == 'rec' && a.it.f == M[0].id && !W.takeRecorder(a.c, star, a.y, 212, []) && !take({faction: 'pirate'}).it && take({faction: null}).it.k == 'old' && take({kind: 'hulk', faction: null}).it.k == 'old' && take({riftborn: true}).it === null && take({precursor: true, kind: 'hulk'}).it === null);
	const acts = (it, port, h, d) => W.deals(it, port, h, d).map(z => z.act + ':' + z.su).join();
	ok('18. its power pays by the ship\'s size, a port nobody holds twice that, any other nothing; past 20 days it is history', acts(a.it, own, M[0].id, 215) == 'return:' + n0 && acts(a.it, free, null, 232) == 'black:' + n0 * 2 && acts(a.it, own, M[1].id, 215) == '' && acts(a.it, own, M[0].id, 233) == 'old:800' && acts(a.it, {colony: true}, null, 215) == '' && acts(a.it, null, null, 215) == '', [acts(a.it, own, M[0].id, 215), acts(a.it, free, null, 232)]);
	const mine = take({me: true, fallen: true}).it;
	ok('19. that of a ship you shot down is never taken back by its power', mine.me == 1 && acts(mine, own, M[0].id, 213) == '' && acts(mine, free, null, 213) == 'black:' + n0 * 2 && /shows your guns/.test(W.hint(mine, 213)));
	let got = 0; const r0 = a.c.rep[M[0].id], d1 = W.deal(a.c, 0, 'return', own, M[0].id, 215, v => got += v), b = take(), r1 = b.c.rep[M[0].id], l1 = b.c.lawful, d2 = W.deal(b.c, 0, 'black', free, null, 215, v => got += v);
	ok('20. returned, +15 standing; sold, -25 and a step towards outlaw; either way it is gone', d1.ok && Math.abs(a.c.rep[M[0].id] - r0 - 15) < 1e-6 && !a.c.salvage.rec.length && d2.ok && Math.abs(b.c.rep[M[0].id] - r1 + 25) < 1e-6 && b.c.lawful < l1 && got == n0 * 3 && !W.deal(b.c, 0, 'black', free, null, 215, () => { throw 1 }).ok);
	const w = F.wars()[0], sys = w.systems[0], front = {id: 'front', x: sys.at[0], y: sys.at[1], z: sys.at[2]}, c = newP(), y = mk('wren', {faction: w.a}); W.find(c, 'front', y, 212); const wi = W.takeRecorder(c, front, y, 212, []), e0 = c.warEvents.length; if (wi) W.deal(c, 0, 'return', own, w.a, 214, () => 0);
	ok('21. one lost on a front counts there, 4 of war effort for its side', wi && wi.war == w.id && c.warEvents.length == e0 + 1 && (e => e.side == w.a && e.effort == 4 && e.system == wi.key && e.war == w.id)(c.warEvents[e0]), wi);
	const ex = byWho('explorer')[0], cc = newP(), cx = mk(ex.id); W.find(cc, star.id, cx, 212); const ci = W.takeCore(cc, star, cx, 212);
	ok('22. a surveyor\'s wreck has its unsold charts, 1,000 to 8,000 SU at any port; an old hulk\'s are long out of date', ci && ci.su >= 1000 && ci.su <= 8000 && acts(ci, own, M[1].id, 900) == 'core:' + ci.su && !W.core(mk(ex.id, {kind: 'hulk'})) && !W.core(mk(byWho('passenger')[0].id)));

	/* the save */
	const trip = v => Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(v)))), sv = newP(); sv.salvage = {sites: Object.assign({}, p.salvage.sites), fallen: p.salvage.fallen.slice(), rec: [a.it, ci, wi]}; const bk = trip(sv);
	ok('23. saved and back whole; a save without any loads', JSON.stringify(bk.salvage) == JSON.stringify(W.clean(sv.salvage)) && bk.salvage.rec.length == 3 && bk.salvage.fallen.length == 16 && trip(newP()).salvage === undefined);
	sv.salvage.sites.bad = {d: 1, b: 99}; sv.salvage.sites.bad2 = 7; sv.salvage.fallen.push({id: 'x', ship: 'no such ship'}); sv.salvage.rec.push({k: 'rec', f: 'nobody', w: 'wren', n: 1, d: 1, at: 'T'}, {k: 'core', f: null, w: 'wren', n: 1, d: 1, at: 'T', su: 1e9}); const bk2 = trip(sv);
	ok('24. what is unsound in it is dropped, and only that', JSON.stringify(bk2.salvage) == JSON.stringify(bk.salvage) && W.clean('x') === undefined && W.clean({sites: []}) === undefined);
	const st = newP(); st.stored = [Object.assign({}, m0)]; ok('25. a salvaged module is kept with its health', trip(st).stored[0].sv == m0.sv);
	const can = [Ca.make('Iron', [0, 0, 0], [0, 0, 0], 0), Object.assign(Ca.make('Iron', [0, 0, 0], [0, 0, 0], 0), {keep: true})]; Ca.step(can, 1000, 0.1); ok('26. a canister at a crash site outlasts the quarter of an hour others have', can.length == 1 && can[0].keep);

	/* notices and charts */
	let nn = 0, bad = 0, chn = 0, tN = Date.now(); const ps = M.map(m => m.star).concat(stars.filter((_, i) => i % 97 == 0).slice(0, 20));
	for (const s of ps) { const l = W.notices(s, day); nn += l.length; for (const z of l) if (z.d > 8 || z.age < 0 || z.age > 29 || !W.here(null, z.star, day).some(k => k.id == z.site.id)) bad++; if (l.some((z, i) => i && z.d < l[i - 1].d) || l.length > 4) bad++; for (const z of W.charted(s, day)) { chn++; if (dist(at(z.star), at(s)) > 5.001 || z.site.kind != 'hulk') bad++ } }
	const per = (Date.now() - tN) / ps.length; ok('27. ports post the fresh wrecks within 8 pc, nearest first, and chart some of the hulks within 5', nn > 5 && chn > 0 && !bad && per < 150, {nn, chn, bad, per});
	ok('28. none in the Rift\'s boards, and none known to cost: a system\'s sites take under 2 ms', !W.notices({id: 'R:1', rift: true}, day).length && ms < 2, ms);

	/* on its ground */
	const Rb = 2e5, slope = d => 300 * d[0] + 40 * Math.sin(d[1] * 4000), dir = [0, 0, 1], g = W.groundOf(dir, [1, 0, 0], [0, 1, 0], Rb, slope);
	ok('29. a point of its ground is where the world\'s ground is', (() => { const v = g(300, -200), abs = [v[0], v[1], v[2] + Rb + slope(dir)], l = Math.hypot(...abs); return Math.abs(l - Rb - slope(abs.map(q => q / l))) < 1e-3 })());
	const shapes = S.ships().filter(s => W.CS.tons[s.size] && s.size != 'XL').map(s => { const z = mk(s.id, {kind: s.size == 'M' ? 'hulk' : 'wreck', radius: s.length * 7.2 + 60}), Lo = St.layout(z), hi = W.mesh(z, Lo, g, 'hi'), lo = W.mesh(z, Lo, g, 'lo'); let lowest = Infinity, top = -Infinity; for (let i = 0; i < hi.hull * 9; i += 3) { lowest = Math.min(lowest, hi.p[i + 2]); top = Math.max(top, hi.p[i + 2]) } return {id: s.id, L: s.length, rest: hi.p.length / 9 - hi.hull, lo: lo.p.length / 9, hi: hi.p.length / 9, lowest, top, fin: hi.p.every(Number.isFinite) && hi.c.every(v => v >= 0 && v <= 1.01), lit: hi.c.some((v, i) => i % 4 == 3 && v > 0)} });
	ok('30. each is its own ship\'s hull, partly buried and partly standing out, dark, with no lamp lit; the scar and debris at most 600 triangles', shapes.every(z => z.rest <= 600 && z.lo < z.hi && z.lowest < -0.03 * z.L && z.top > 0.04 * z.L && z.fin && !z.lit), shapes.filter(z => !(z.rest <= 600 && z.lo < z.hi && z.lowest < -0.03 * z.L && z.top > 0.04 * z.L && z.fin && !z.lit)).slice(0, 4));
	const spots = Array.from({length: 12}, (_, i) => W.spot(x, St.layout(x), 'hold', i, 12)); ok('31. its canisters lie round it, clear of the hull and of each other', spots.every(v => Math.hypot(...v) > x.length * 0.5 + 10) && spots.every((v, i) => spots.every((u, j) => i == j || dist(v, u) > 3)));
	ok('32. its data is not a ruin\'s: nothing of it goes to the cartographers\' list of surveys', !X.unsold(p).some(z => z.kind == 'site'));
} catch (e) { ok('threw', false, String(e.stack || e)) }
console.log('\n' + P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
