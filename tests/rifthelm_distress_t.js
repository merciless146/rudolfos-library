/* Rifthelm: distress signals (apps/rudolf-rifthelm/www/distress.js; docs/plan-rifthelm-materials.md, Part 2, "Finding
   graveyards"): the missions at ship graveyards that are there, their cargo that nothing can sell, the search by ear and by
   eye, who waits there, and how it ends; in node.
     node tests/rifthelm_distress_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = f => require(path.join(DIR, f));
const D = req('distress.js'), Y = req('yards.js'), C = req('canisters.js'), F = req('factions.js'), G = req('galaxy.js'), E = req('economy.js'), En = req('encounters.js'), Sv = req('save.js'), Tr = req('trade.js'), Tl = req('scope.js'), S = req('ships.js'), TW = req('travelwords.js'), Wg = req('wing.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const rad = d => d * Math.PI / 180, view = mag => ({fov: rad(Tl.fovOf(70, mag)), H: 760}), len = a => Math.hypot(...a), sub = (a, b) => a.map((v, i) => v - b[i]);
try {
	const M = F.majors(), DAY = 212.4, port = {id: 'orbital', owner: M[0].id}, home = M[0].star, pilot = () => { const p = Tr.newPlayer(M[0].id); p.wallet = {}; return p };
	/* a fortnight of boards at every capital, with and without a phaser */
	const boards = []; for (const m of M) for (let d = 210; d < 224; d++) for (const phaser of [false, true]) boards.push({m, d, phaser, list: D.offers(pilot(), m.star, {id: 'orbital', owner: m.id}, d + 0.3, {phaser, portName: 'Halo'})});
	const all = boards.flatMap(b => b.list.map(x => Object.assign({b}, x)));
	/* the board */
	ok('1. posted at great powers\' ports, each at a ship graveyard that is there on the day, within 60 pc', all.length > 100 && all.every(x => { const s = x.star.id.startsWith('R:') ? G.riftOf(Y.ended(x.b.d, []).find(q => G.inRift(q.star) && G.riftOf(q.star).id == x.star.id).star) : Y.ended(x.b.d, []).find(q => q.star.id == x.star.id).star; return Y.yardsAt(s, x.b.d, []).some(f => f.id == x.yard && f.world == x.world) && x.dist <= 60 }), all.length);
	ok('2. none where there is no graveyard, at a port no great power holds, or in the Rift', !D.offers(pilot(), home, port, 201, {phaser: true}).length && !D.offers(pilot(), home, {id: 'orbital', owner: null}, DAY, {}).length && !D.offers(pilot(), G.riftOf(home), port, DAY, {}).length);
	ok('3. one or two a day, and one in the Rift for a ship that can cross; the same all that day, whoever asks', boards.every(b => b.list.filter(x => !x.rift).length <= 2 && b.list.filter(x => x.rift).length <= (b.phaser ? 1 : 0)) && all.some(x => x.rift) && JSON.stringify(D.offers(pilot(), home, port, 212.01, {})) == JSON.stringify(D.offers(pilot(), home, port, 212.99, {})));
	ok('4. a black box is one tonne; two to four escape pods, a tonne each; both kinds and all three dangers turn up', all.every(x => x.type == 'blackbox' ? x.n == 1 : x.type == 'pods' && x.n >= 2 && x.n <= 4) && ['blackbox', 'pods'].every(t => all.some(x => x.type == t)) && [1, 2, 3].every(k => all.some(x => x.danger == k)));
	const su = x => x.reward / E.rate(x.currency, x.b.d), avg = l => l.reduce((t, x) => t + su(x), 0) / l.length, by = k => avg(all.filter(x => !x.rift && x.danger == k)), war = M.flatMap(m => F.warMissions(m.id, 212, [])).map(x => x.reward);
	ok('5. high pay: more for more danger and more in the Rift, the least of them more than twice the best war mission of the day', by(1) < by(2) && by(2) < by(3) && avg(all.filter(x => x.rift)) > avg(all.filter(x => !x.rift)) && Math.min(...all.map(su)) > 2 * Math.max(...war), {by: [by(1), by(2), by(3)].map(Math.round), war: Math.max(...war)});
	ok('6. there for at least four days more, and it says until when', all.every(x => x.until == null || x.until >= x.b.d + D.DS.left - 1e-9));
	/* taking one */
	const box = Object.assign({}, all.find(x => x.type == 'blackbox' && !x.rift && x.danger == 1)), pods = Object.assign({}, all.find(x => x.type == 'pods' && !x.rift && x.n == 3)); delete box.b; delete pods.b;
	const me = pilot(); me.cargo = {Iron: 2}; me.cost = {Iron: 1};
	const t1 = D.accept(me, box, box.posted, 8), t2 = D.accept(me, pods, pods.posted, 8), a = t1.mission, b = t2.mission;
	ok('7. taken as any mission: three at once at most, due in 12 days; refused to a hold too small for it', t1.ok && t2.ok && a.due == box.posted + 12 && !D.accept(pilot(), pods, DAY, 2).ok && (() => { const p = pilot(); p.missions = [{}, {}, {}]; return !D.accept(p, box, DAY, 9).ok })());
	ok('8. what is to be done is said: find the signal with the telescope', /^Find the distress signal at .+ with the telescope/.test(En.need(a)) && D.here(me, a.site.id).includes(a) && !En.complete(a));
	/* the cargo */
	a.found = b.found = true; const h0 = Tr.held(me); D.take(b);
	ok('9. a pod aboard takes a tonne of the hold and is not among its goods: nothing there to sell, trade, store or spill', h0 == 2 && Tr.held(me) == 3 && D.aboard(me) == 1 && JSON.stringify(me.cargo) == '{"Iron":2}' && Object.keys(E.GOODS).every(g => !/pod|black box/i.test(g)) && /1 of 3/.test(En.need(b)));
	{ const cans = [], ship = {p: [0, 0, 0], v: [0, 0, 0], radius: 10}, put = () => { const c = C.make('Escape pod', C.hatchAt(ship, [0, -1, 0], [0, 0, -1]), [0, 0, 0], 0, () => 0.5); c.v = [0, 0, 0]; c.take = () => D.take(b); cans.push(c) }; put();
		const full = C.scoop(cans, ship, [0, -1, 0], [0, 0, -1], me, 3), was = b.aboard, got = C.scoop(cans, ship, [0, -1, 0], [0, 0, -1], me, 4);
		ok('10. scooped as any canister, if there is room, counting the pods already aboard; it goes to the mission', full.full && was == 1 && got.got.join() == 'Escape pod' && b.aboard == 2 && !me.cargo['Escape pod'] && !cans.length, {full, got});
		put(); C.step(cans, 5000, 1, () => [0, -9, 0]); ok('11. adrift it keeps its place, and does not break up in 15 minutes as a canister does', cans.length == 1 && len(cans[0].v) == 0); const x = C.make('Iron', [0, 0, 0], [0, 0, 0], 0), l = [x]; C.step(l, 901, 1); ok('12. (an ordinary canister still does)', !l.length) }
	/* giving it back */
	D.take(b); D.take(a);
	ok('13. with the last aboard, what is left is to return to the port that posted it', D.whole(a) && D.whole(b) && b.star.id == b.back.star.id && /^Return the escape pods to /.test(En.need(b)) && !D.take(b) && b.aboard == 3 && !D.here(me, b.site.id).length);
	ok('14. handed over there and nowhere else, and paid', !D.deliver(me, 'elsewhere', 'orbital').length && !D.deliver(me, a.back.star.id, 'other').length && D.deliver(me, a.back.star.id, a.back.port).includes(a) && En.complete(a) && (() => { const w = me.wallet[a.currency] || 0, r = En.settle(me, a.accepted + 1); return r.some(x => x.ok && x.mission == a) && me.wallet[a.currency] >= w + a.reward * 0.7 && !me.missions.includes(a) })());
	{ const p = pilot(), m = D.accept(p, box, 212, 8).mission; m.found = true; D.take(m); const l = D.lose(p), h = Tr.held(p), r = En.settle(p, 212.5); ok('15. the ship lost with it aboard: it is gone, and the mission has failed', l.length == 1 && l[0].n == 1 && h == 0 && r.length == 1 && !r[0].ok && !p.missions.length && Tr.held(p) == 0) }
	{ const p = pilot(), m = D.accept(p, box, 212, 8).mission; ok('16. lost with nothing aboard: the call still stands', !D.lose(p).length && m.due > 212); const r = En.settle(p, m.due + 0.1); ok('17. not brought back by the day due: failed', r.length == 1 && !r[0].ok) }
	/* the graveyard gone */
	{ const p = pilot(), m = D.accept(p, pods, pods.posted, 8).mission; const none = D.check(p, m.until - 0.1, [], null), here = D.check(p, m.until + 1, [], m.site.id); const r = D.check(p, m.until + 1, [], null);
		ok('18. when the graveyard goes, a call not yet answered is called off, with nothing held against the pilot; not while the pilot is there', !none.length && !here.length && r.length == 1 && /fallen silent/.test(r[0].text) && !p.missions.length && !En.settle(p, 999).length);
		const q = pilot(), k = D.accept(q, pods, pods.posted, 8).mission, pay = k.reward; k.found = true; D.take(k); D.take(k); const s = D.check(q, k.until + 1, [], null); ok('19. ...and with two of three pods aboard, those are to be returned, for two thirds of the pay', s.length == 1 && k.n == 2 && D.whole(k) && k.reward == Math.round(pay * 2 / 3) && k.star.id == k.back.star.id) }
	/* where */
	const world = {pos: [0, 0, 0], radius: 40000}, wrecks = [0, 1, 2, 3].map(i => ({p: [90000 + 3000 * Math.cos(i * 1.57), 3000 * Math.sin(i * 1.57), 200 * i], r: 120})), spots = Array.from({length: 60}, (_, i) => D.spot({id: 'q' + i}, wrecks, world));
	ok('20. it drifts beside its graveyard: 6 to 14 km from the field\'s middle, clear of every wreck and of the world, the same each time', spots.every(p => { const d = len(sub(p, [90000, 0, 300])); return d > 6000 && d < 14000 && wrecks.every(w => len(sub(w.p, p)) > w.r + 1500) && len(p) > world.radius * 1.1 }) && JSON.stringify(D.spot({id: 'q1'}, wrecks, world)) == JSON.stringify(spots[1]));
	ok('21. close over a world it is kept off the ground', Array.from({length: 40}, (_, i) => D.spot({id: 'z' + i}, wrecks.map(w => ({p: [w.p[0] - 46000, w.p[1], w.p[2]], r: w.r})), world)).every(p => len(p) >= world.radius * 1.12));
	/* who waits */
	const sizes = m => D.crew(m, false, Math.random).map(n => n.ship.size), mk = (danger, rift) => ({id: 'x' + danger, danger, rift});
	ok('22. scavengers wait: three ships up to size M, four up to L, four with two of L, by the danger told; and two more come at the worst', [1, 2, 3].every(k => sizes(mk(k)).join() == D.DS.crew[k - 1].join()) && D.crew(mk(3), true, Math.random).length == 2 && D.crewWord(mk(1)) == 'armed scavengers, 3 ships up to size M' && /and more to come/.test(D.crewWord(mk(3))));
	ok('23. in the Rift, the Riftborn: fewer, each three times as tough', [1, 2, 3].every(k => D.crew(mk(k, true), false, Math.random).every(n => n.role == 'riftborn' && n.ship.rift && n.ship.hull >= 2.9 * Math.min(...S.ships().filter(s => s.size == n.ship.size).map(s => s.hull)))) && D.crew(mk(3, true), true, Math.random).length == 1);
	{ const p = pilot(); for (const f of F.minors()) p.rep[f.id] = 900; ok('24. they fight whoever comes, a friend of the gangs too, and killing them is no crime', D.crew(mk(2), false, Math.random).every(n => En.hostile(p, n) && n.role == 'pirate' && !n.provokedByPlayer) && (() => { const n = D.crew(mk(1), false, Math.random)[0], r = En.killed(p, n, {star: home, day: 212, own: {}}); return r.pay.length == 1 && !r.msg.some(t => /Crime/.test(t)) })()) }
	/* the search */
	const seps = [3, 2, 1, 0.8, 0.5, 0.3, 0.1, 0.02, 0], cl = seps.map(s => D.clear(s, view(1)));
	ok('25. the static clears as the reticle nears the signal, all the way, and worsens as it leaves', cl.every((c, i) => !i || c > cl[i - 1]) && cl[0] < 0.02 && cl[cl.length - 1] == 1, cl.map(c => c.toFixed(3)));
	ok('26. ...measured against what the telescope shows, as the ping is: the same miss is less clear the more it is magnified; no jump where near begins', D.clear(0.02, view(1)) > D.clear(0.02, view(20)) && Math.abs(D.clear(Tl.SCOPE.hear * view(4).fov - 1e-9, view(4)) - D.clear(Tl.SCOPE.hear * view(4).fov + 1e-9, view(4))) < 1e-4);
	const L = [0, 0.2, 0.4, 0.6, 0.8, 1].map(D.levels);
	ok('27. nothing but static far off; Morse from under half; clear Morse with a breath of static on it', L[0].static == 1 && L[0].morse == 0 && L[2].morse == 0 && L[3].morse > 0 && L[5].morse == 1 && L[5].static < 0.1 && L.every((l, i) => !i || (l.static <= L[i - 1].static && l.morse >= L[i - 1].morse)));
	{ let s = '', on = false, from = 0; const T1 = D.SOS.len * D.DS.dot; for (let t = 0; t <= T1; t += 0.001) { const k = D.keyed(t); if (k != on) { if (on) s += (t - from) / D.DS.dot > 2 ? '-' : '.'; else if ((t - from) / D.DS.dot > 2 && s) s += ' '; on = k; from = t } } ok('28. the Morse is SOS, over and over', s == '... --- ...' && [0.05, 1.1, 2.7].every(t => D.keyed(t) == D.keyed(t + T1 * 3)), s) }
	const at = [0, 5e9, 0], B = Tl.basis([0, 1, 0], [0, 0, 1]), look = (mag, off) => D.sight(at, [0, 0, 0], Tl.dirAt(B, off || 0, 0, view(mag)), view(mag));
	ok('29. it can be identified once the inner circle lies on it: at about 260 times, from anywhere in the system, and not at 100', !look(100).glint && look(280).glint && !look(280, 200).glint && D.sight([0, 3e7, 0], [0, 0, 0], [0, 1, 0], view(280)).glint && !D.sight([0, 3e7, 0], [0, 0, 0], [0, 1, 0], view(100)).glint);
	/* for the eye */
	const var_ = l => l.reduce((t, v) => t + v * v, 0) / l.length, far = D.trace(0, 9, 200), on = D.trace(1, 9, 200), gaps = i => D.trace(1, D.SOS.len * D.DS.dot, 340).filter((v, k) => !D.keyed(k / 340 * D.SOS.len * D.DS.dot));
	ok('30. the same on the screen: a line of noise far off, and on the signal the dots and dashes alone', far.length == 200 && [...far, ...on].every(v => v >= -1 && v <= 1) && var_(far) > 0.1 && var_(gaps()) < 0.01 && on.filter(v => Math.abs(v) > 0.7).length > 60 && D.word(0) == 'Radio static' && D.word(1) == 'Morse: SOS');
	ok('31. with Reduce motion it stands still, the whole call shown', JSON.stringify(D.trace(0.7, 3, 90, true)) == JSON.stringify(D.trace(0.7, 8.4, 90, true)) && JSON.stringify(D.trace(0.7, 3, 90)) != JSON.stringify(D.trace(0.7, 8.4, 90)));
	/* the save */
	{ const p = pilot(), m = D.accept(p, pods, 212, 8).mission; m.found = true; D.take(m); m.beat = true;
		const g = {power: 1, ship: 'wren', day: DAY, t: 5, docked: false, s: {p: [0, 0, 0], v: [0, 0, 0], q: [1, 0, 0, 0], w: [0, 0, 0], fa: true}, throttle: 0, fit: {modules: [{id: 'power', hp: 1}]}, settings: {}, star: {id: 'abc', x: 1, y: 2, z: 3}, fuel: 1, player: p}, back = Sv.unpack(JSON.parse(JSON.stringify(Sv.pack(g))), {}).player;
		ok('32. the save keeps it: found, what is aboard, who has been beaten', D.mine(back).length == 1 && back.missions[0].found && back.missions[0].aboard == 1 && back.missions[0].beat && Tr.held(back) == 1);
		back.missions[0].aboard = 77; ok('33. an unsound one does nothing', !D.mine(back).length && !D.here(back, pods.site.id).length && typeof En.need(back.missions[0]) == 'string');
		ok('34. it is not one a wing can share: its cargo goes in one hold', Wg.unpackMission && Wg.packMission ? Wg.unpackMission(Wg.packMission(m)) === null : true) }
	const src = require('fs').readFileSync(path.join(DIR, 'play.js'), 'utf8'), said = ['Telescope: radio static', 'Telescope: Morse beeps', 'Click to identify', 'Black box', 'Escape pods: {n}', 'Contents', 'Over', 'Danger', '{n} ships, up to {s}', 'IDENTIFIED', 'warmer', 'colder', 'Radio static', 'Clearing: Morse', 'Morse: SOS', 'Distress signal identified: {what} over {world}', 'Magnify until the inner circle lies on the signal'];
	ok('35. every word of it on the telescope\'s screen is in every language', said.every(w => TW.WORDS[w] && TW.CODES.every(c => TW.WORDS[w][c] && (w.match(/\{\w+\}/g) || []).every(h => TW.WORDS[w][c].includes(h)))) && /tr\(Ds\.word/.test(src));
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
