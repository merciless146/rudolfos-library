/* Rifthelm's own wreck, escape pods and salvage law (L4.6b, docs/plan-rifthelm-sites.md: salvage.js), in node: what a lost ship
   leaves and for how long, taking it back, the pods and what they fetch where, what is a crime and who sees it, the save.
     node tests/rifthelm_salvage_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = f => require(path.join(DIR, f));
const Q = req('salvage.js'), W = req('wrecksites.js'), St = req('sites.js'), S = req('ships.js'), F = req('factions.js'), G = req('galaxy.js'), Sv = req('save.js'), Tr = req('trade.js'), E = req('economy.js'), Ca = req('canisters.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const M = F.majors(), home = M[0].star, newP = () => Tr.newPlayer(M[0].id), trip = v => Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(v)))), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const mk = o => Object.assign({id: 'wreck:T:7', kind: 'wreck', world: 'T', seed: 77, ship: 'wren', size: S.hull('wren').size, length: S.hull('wren').length, day: 210, season: 7, dir: [0, 0, 1], radius: 900, faction: M[1].id, pod: true, recorder: true}, o);
try {
	/* the pilot's own wreck */
	const at = {star: home, world: 'Kesh b', dir: [0, 0.6, 0.8], ship: 'wren', day: 212.5}, p = newP(); p.cargo = {Iron: 20, Food: 3, Fuel: 1.4};
	const o = Q.lost(p, at);
	ok('1. a ship lost leaves her cargo where she came down, in whole tonnes', o && Q.tons(o) == 24 && o.c.Iron == 20 && o.c.Fuel == 1 && Q.owns(p).length == 1 && Q.lost(newP(), at) === null);
	const x = Q.sites(p, home.id, 213)[0];
	ok('2. it is a site of its own, the ship she was, with no recorder, scrap or core to take twice from the insurer', x && x.own === Q.owns(p)[0] && x.ship == 'wren' && x.fallen && !W.recorder(x) && !Q.hasPod(x, null, 213) && St.layout(x).hull.length == S.hull('wren').length && !Q.sites(p, 'elsewhere', 213).length);
	ok('3. there for seven days to the hour, and then gone, and said', Q.sites(p, home.id, 219.49).length == 1 && !Q.sites(p, home.id, 219.5).length && !Q.expire(p, 219.4).length && (() => { const q = trip(p), g = Q.expire(q, 219.5); return g.length == 1 && Q.tons(g[0]) == 24 && !Q.owns(q).length })());
	const n0 = Q.next(o, []), n1 = Q.next(o, n0.slice(0, 9));
	ok('4. a dozen canisters lie out at once, of each good some, and the next as they are taken', n0.length == 12 && ['Iron', 'Food', 'Fuel'].every(g => n0.includes(g)) && n1.length == 3 && Q.next(o, n0).length == 0, {n0, n1});
	{ const q = trip(p), w = Q.owns(q)[0], out = []; let k = 0; while (Q.tons(w) && k++ < 99) { out.push(...Q.next(w, out)); const g = out.shift(); if (!Q.took(w, g)) break } ok('5. every tonne comes back once, never more', k == 24 && !Q.tons(w) && !Q.took(w, 'Iron') && !Q.next(w, []).length, {k, w}) }
	{ const q = trip(p), w = Q.owns(q)[0]; q.cargo = {Iron: 2}; q.cost = {Iron: 12}; let k = 0; while (Q.load(q, w, Tr.held(q), 10)) k++; ok('6. a landed ship loads until her hold is full, and leaves the rest', k == 8 && Tr.held(q) == 10 && Q.tons(w) == 16 && q.cost.Iron < 12 && q.cost.Iron > 0, {k, q: q.cargo, w}) }
	{ const q = newP(); for (let i = 0; i < 5; i++) { q.cargo = {Iron: i + 1}; Q.lost(q, at) } ok('7. three are kept, the newest, each with a name of its own', Q.owns(q).map(w => Q.tons(w)).join() == '3,4,5' && new Set(Q.owns(q).map(w => w.id)).size == 3); }
	ok('8. the star map\'s card has it, with the days left', Q.known(p, home.id, 213)[0] == 'your own wreck (Kesh b): 24 t, 7 days left' && /1 day left$/.test(Q.known(p, home.id, 219.2)[0]) && !Q.known(p, home.id, 230).length, Q.known(p, home.id, 213));

	/* pods */
	const many = Array.from({length: 3000}, (_, i) => Q.podOf(mk({id: 'wreck:T' + i + ':7'}), M[0].id)), gang = Array.from({length: 3000}, (_, i) => Q.podOf(mk({id: 'wreck:T' + i + ':7', faction: 'pirate'}), M[0].id)), sh = L => L.filter(q => q.w).length / L.length;
	ok('9. someone with a name is in it; about one in eight is wanted by who holds the system, and three in five of a gang\'s', many.every(q => q.n && q.f == M[1].id) && gang.every(q => q.f === null) && Math.abs(sh(many) - 0.12) < 0.03 && Math.abs(sh(gang) - 0.6) < 0.04 && many.concat(gang).every(q => !q.w || (q.w.f == M[0].id && q.w.su >= 1500 && q.w.su <= 6000)), [sh(many), sh(gang)]);
	ok('10. the same every time, and nobody is wanted where no power holds', JSON.stringify(Q.podOf(mk(), M[0].id)) == JSON.stringify(Q.podOf(mk(), M[0].id)) && gang.every((_, i) => !Q.podOf(mk({id: 'wreck:T' + i + ':7', faction: 'pirate'}), null).w));
	const a = newP(); W.find(a, 's', mk(), 212); const r = () => W.recOf(a, 's', mk());
	ok('11. it is there for the days the beacon calls, and is taken once', Q.hasPod(mk(), r(), 215.9) && !Q.hasPod(mk(), r(), 216) && !Q.hasPod(mk({pod: false}), r(), 212) && !!Q.takePod(a, 's', mk(), M[0].id, 212.7) && !Q.hasPod(mk(), r(), 212.7) && Q.takePod(a, 's', mk(), M[0].id, 212.7) === null && Q.pods(a).length == 1);
	ok('12. it takes a tonne of the hold, and is no good of its', Tr.held(a) == 1 && !sum(a.cargo) && (() => { const c = Ca.make('Iron', [0, 0, 0], [0, 0, 0], 0), l = [c], y = Ca.scoop(l, {p: [0, 0, 0], v: [0, 0, 0], radius: 5}, [0, -1, 0], [0, 0, -1], a, 1); return y.full && l.length == 1 })());
	const pod = (w, f) => ({f: f === undefined ? M[1].id : f, n: 'Tavi Orko', at: 'T', w: w ? {f: M[2].id, su: 3000} : null, d: 212}), acts = (q, port, h, d) => Q.podDeals(q, port, h, d).map(z => z.act + ':' + z.su).join();
	ok('13. any port pays 2,000 within ten days, and nothing after; the power that wants them pays the warrant', acts(pod(), {}, M[0].id, 222) == 'rescue:2000' && acts(pod(), {}, null, 215) == 'rescue:2000' && acts(pod(), {}, M[0].id, 222.1) == 'late:0' && acts(pod(1), {}, M[2].id, 215) == 'warrant:3000' && acts(pod(1), {}, M[1].id, 215) == 'rescue:2000' && acts(pod(), null, null, 215) == '');
	const deal = (q, h, d, act) => { const c = newP(); let got = 0; c.salvage = {pods: [q]}; const r0 = c.rep[M[1].id], w0 = c.rep[M[2].id], z = Q.podDeal(c, 0, act, {}, h, d, v => got += v); return {ok: z.ok, got, rep: c.rep[M[1].id] - r0, law: c.rep[M[2].id] - w0, left: Q.pods(c).length} };
	const d1 = deal(pod(), M[1].id, 214, 'rescue'), d2 = deal(pod(), M[1].id, 230, 'late'), d3 = deal(pod(1, null), M[2].id, 214, 'warrant'), d4 = deal(pod(1), M[2].id, 214, 'rescue');
	ok('14. their people thank you by 25, or mind by 10 when it took too long; the law thanks you by 8', d1.ok && d1.got == 2000 && Math.abs(d1.rep - 25) < 1e-6 && !d1.left && d2.ok && !d2.got && Math.abs(d2.rep + 10) < 1e-6 && d3.got == 3000 && Math.abs(d3.law - 8) < 1e-6 && !d4.ok && d4.left == 1, {d1, d2, d3, d4});
	{ const q = newP(); q.salvage = {pods: [pod(), pod(1)]}; const w = Q.lost(q, at); ok('15. pods aboard a ship that is lost lie with her cargo, and can be taken up again', w.p.length == 2 && !Q.pods(q).length && Q.next(w, []).join() == 'pod,pod' && Q.load(q, w, 0, 9) == 'pod' && Q.pods(q).length == 1 && w.p.length == 1) }

	/* the law */
	const claimed = {owner: M[0].id, contested: false}, lawful = Object.keys(E.GOODS).filter(g => !Q.illegal(g));
	ok('16. the law is that of the great power that holds the system: none in the Rift, at the Maw, or where nobody does', Q.lawOf(home, claimed) == M[0].id && !Q.lawOf(Object.assign({}, home, {rift: true}), claimed) && !Q.lawOf(Object.assign({}, home, {heart: true}), claimed) && !Q.lawOf(home, {owner: null}) && !Q.lawOf(home, {owner: F.minors()[0].id}));
	ok('17. only what the smugglers carry is unlawful, and all of it is goods of the game', Q.LAW.goods.every(g => E.GOODS[g] > 0) && lawful.includes('Iron') && lawful.includes('Medicine') && Q.unlawful(['Iron', 'Munitions', 'Munitions', 'Uranium']) == 'munitions, uranium' && Q.unlawful(['Iron']) == '');
	const ship = (pos, o) => Object.assign({role: 'patrol', faction: M[0].id, p: pos}, o), R0 = 2e5, ball = [{p: [0, 0, -R0], r: R0 - 40}], me = [0, 0, 5], sees = (l, w) => !!Q.sees(M[0].id, l, me, w || ball);
	ok('18. seen by a patrol of that power within 10 km; not by a trader, another power\'s, or one far off', sees([ship([3000, 0, 1500])]) && !sees([ship([3000, 0, 1500], {role: 'trader'})]) && !sees([ship([3000, 0, 1500], {faction: M[1].id})]) && !sees([ship([10500, 0, 1500])]) && !Q.sees(null, [ship([10, 0, 9])], me, []) && Q.sees(M[0].id, [ship([5000, 0, 900]), ship([2000, 0, 900], {n: 2})], me, ball).n == 2);
	ok('19. nor by one with the world between', !sees([ship([0, 0, -900])]) && !Q.sees(M[0].id, [ship([8000, 0, -1500])], me, [{p: [0, 0, -2000], r: 1990}]));
	{ const c = newP(), r0 = c.rep[M[0].id], l0 = c.lawful, b = Q.crime(c, M[0].id, 212), code = M[0].currency.code; ok('20. a crime: its standing falls by 15, a step towards outlaw, and a bounty of 500 SU in its coin', Math.abs(r0 - c.rep[M[0].id] - 15) < 1e-6 && c.lawful < l0 && b.code == code && b.amount == c.bounties[code] && Math.abs(b.amount / E.rate(code, 212) - 500) < 2, b) }
	const lk = goods => { let k = 0, bad = 0; for (let i = 0; i < 2000; i++) { const n = Q.looks(mk({id: 'wreck:T' + i + ':7', pod: false}), M[0].id, 212, goods); if (n) k++; if (n > 2) bad++ } return bad ? -1 : k / 2000 };
	ok('21. a patrol comes to look at three calling wrecks in ten, and at six where there is something to look for', Math.abs(lk(['Iron']) - 0.3) < 0.04 && Math.abs(lk(['Munitions']) - 0.6) < 0.04 && !Q.looks(mk(), M[0].id, 217, ['Munitions']) && !Q.looks(mk(), null, 212, ['Munitions']) && Q.looks(mk(), M[0].id, 212.1, []) == Q.looks(mk(), M[0].id, 212.9, []), [lk(['Iron']), lk(['Munitions'])]);
	ok('22. they are its own navy\'s, small or medium, and armed', Q.patrol(M[0].id, 2, Math.random).every(n => n.role == 'patrol' && n.faction == M[0].id && ['S', 'M'].includes(n.ship.size) && n.ship.hard.some(Boolean)));
	const ms = Array.from({length: 3000}, (_, i) => Q.missionPod({id: 'ds:' + i, issuer: M[1].id}, 0, M[0].id)); ok('23. a distress mission\'s pod may hold someone wanted there, never by the power that sent for them', Math.abs(ms.filter(Boolean).length / 3000 - 0.12) < 0.03 && ms.every((_, i) => !Q.missionPod({id: 'ds:' + i, issuer: M[0].id}, 0, M[0].id)));

	/* the save */
	const s = newP(); s.cargo = {Iron: 5}; s.salvage = {pods: [pod(1)]}; Q.lost(s, at); s.salvage.pods = [pod(), pod(1, null)]; W.find(s, 's', mk(), 212); W.mark(s, 's', mk(), Q.POD.bit); const b1 = trip(s);
	ok('24. saved and back whole', JSON.stringify(b1.salvage.own) == JSON.stringify(s.salvage.own) && JSON.stringify(b1.salvage.pods) == JSON.stringify(s.salvage.pods) && W.recOf(b1, 's', mk()).b == 8 && trip(newP()).salvage === undefined, b1.salvage);
	s.salvage.pods.push({f: 'nobody', n: 'x', at: 'T', w: null, d: 1}, 7, Object.assign(pod(), {w: {f: M[0].id, su: 1e9}})); s.salvage.own.push({id: 'x', ship: 'none'}); s.salvage.own[0].c = {Iron: 5, Nonsense: 3, Food: -2, constructor: 4}; const b2 = trip(s);
	ok('25. what is unsound in it is dropped, and only that', b2.salvage.pods.length == 2 && b2.salvage.own.length == 1 && JSON.stringify(b2.salvage.own[0].c) == '{"Iron":5}' && !Object.keys(Q.clean('x')).length, b2.salvage);
} catch (e) { ok('threw', false, String(e.stack || e)) }
console.log('\n' + P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
