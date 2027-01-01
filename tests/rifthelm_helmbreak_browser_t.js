/* Rifthelm: the cruisebreaker by order on a big ship (docs/plan-rifthelm-big-ships.md, Part 7, item 4): Break turns the ship
   on to a ship in cruise and fires; the contest is flown by the helm from both seats. On only with `big` in the address.
     node tests/rifthelm_helmbreak_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const g = await start(+(process.argv[2] || 8931), {width: 1200, height: 720}, '&big'), f = g.f;
	try {
		/* (this scene was laid out for a limit that is the plain distance to the nearest surface; what it checks is the helm's Break,
		   not the limit, so it is flown with the spheres' freeing switched off. A breaker's hold under the new limit is checked in
		   rifthelm_cruisespheres_browser_t.js) */
		await f.evaluate(() => { RiftScene.SOI.free = 1 });
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game, h = RiftShips.hull('warden'), o = RiftOutfit.stock(h), i = RiftOutfit.layout(h).internal.findIndex((z, j) => z >= 3 && !(o.internal[j] && o.internal[j].id == 'shield')); o.internal[i] = {id: 'breaker', size: 3, grade: 'B'}; D.useShip('warden', o);
			D.s.spec = RiftFlight.create(h, {p: D.s.p, q: D.s.q, v: [0, 0, 0]}).spec; window.said = re => g.msgs.map(m => m.text).filter(t => re.test(t)).length;
			window.meet = (role, hull, secs, k, deg, o2) => { g.cruise.on = false; D.cru.K.C.list.length = 0; D.cru.K.C.contests = []; if (D.cru.K.me) D.cru.K.me.X = null; g.npcs.length = 0; g.driveRest = g.breakerRest = 0; g.thrown = null; g.vision = null; D.s.fa = true; g.msgs.length = 0; D.helm.brk = null; D.helm.go = null; D.helm.order = {k: 'stop'}; open0(); cruise(0.4); const c = ahead(role, hull, secs, k, deg, o2); D.step(2); return c };
			const c = meet('trader', 'atlas', 3, 1, 50); window.C1 = c; g.tgt = null; const none0 = D.helm.brk; const r = D.helmBreak(); const picked = D.helm.brk && D.helm.brk.c === c, f0 = RiftFlight.forward(D.s).slice(); let n = 0; for (; n < 60 * 30 && !D.cru.X(); n++) D.step(1, false);
			const X = D.cru.X(); return {big: D.bigOn(), breaker: !!RiftDebug.game.pcs, r, picked, n, on: !!X, mine: X && X.mine, turned: Math.acos(Math.min(1, V.dot(f0, RiftFlight.forward(D.s)))) * 57.3, said: said(/^Helm: coming about/), told: said(/the helm holds it/), brk: D.helm.brk} });
		ok('1. Break: the helm picks the ship in cruise, comes about on to it by itself and fires the cruisebreaker', a.big && a.r && a.picked && a.on && a.mine == 'att' && a.turned > 8 && a.said == 1 && a.brk == null, a);
		ok('2. the pilot is told the helm has it, and how to let go', a.told == 1, a);
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game, X = D.cru.X(); X.gives = null; let i = 0, held = 0; while (g.cruise.on && D.cru.X() && i++ < 60 * 30) { D.step(1, false); if (X.held) held++ } D.step(4); return {how: X.over, t: X.t, held: held / Math.max(1, i), m: X.m, thrown: !!g.thrown} });
		ok('3. the contest is flown by the helm with no hand on the controls, and a slow freighter is pulled out', b.how == 'forced' && b.held > 0.6 && b.thrown, b);
		/* letting go */
		const c = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = meet('trader', 'atlas', 3, 1, 10); g.tgt = c.n; D.helmBreak(); let n = 0; for (; n < 60 * 20 && !D.cru.X(); n++) D.step(1, false); const X = D.cru.X(); if (!X) return {no: true}; D.step(30, false); X.tap = true; D.step(2, false); return {how: X.over, said: said(/^You let go of it/)} });
		ok('4. the cruise key lets go, as for any pilot', !c.no && c.how == 'escape' && c.said == 1, c);
		/* the defender's seat */
		const d = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = meet('pirate', 'corsair', -3, 1, 0), K1 = RiftCruisers; c.breaker = {grade: 'C', size: 3}; D.step(2); const X = K1.begin(D.cru.K.C, c, D.cru.K.me, {skill: 1}); D.cru.begun(X); const f0 = RiftFlight.forward(D.s).slice(); let i = 0, worst = 0; const turned = []; while (g.cruise.on && D.cru.X() && i++ < 60 * 30) { D.step(1, false); if (i % 30 == 0) turned.push(Math.acos(Math.min(1, V.dot(f0, RiftFlight.forward(D.s)))) * 57.3) }
			return {mine: X.mine, how: X.over, t: X.t, moved: Math.max(...turned, 0), told: said(/the helm is evading/), i} });
		ok('5. held by another\'s cruisebreaker, the helm evades by itself and the pilot is told how to yield', d.mine == 'def' && d.told == 1 && d.moved > 10 && ['forced', 'escape'].includes(d.how), d);
		const e = await f.evaluate(() => { const D = RiftDebug, g = D.game; meet('trader', 'atlas', 3, 1, 5); D.cru.K.C.list.length = 0; D.step(2); g.tgt = null; g.msgs.length = 0; const r = D.helmBreak(); return {r, said: said(/^No ship in cruise/)} });
		ok('6. with no ship in cruise to hold, Break says so', !e.r && e.said == 1, e);
		ok('7. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
