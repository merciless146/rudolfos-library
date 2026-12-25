/* Rifthelm 0.9.89's cruisebreaker, in Chromium (Playwright): docs/plan-rifthelm-cruise.md, Part 5.
     node tests/rifthelm_cruisebreaker_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8783)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		await f.evaluate(() => {
			const D = RiftDebug, g = D.game; window.fit0 = (hull, b) => { const h = RiftShips.ships().find(x => x.id == hull), o = RiftOutfit.stock(h); if (b) { const i = RiftOutfit.layout(h).internal.findIndex(z => z >= b.size); o.internal[i] = Object.assign({id: 'breaker'}, b) } D.useShip(hull, o) };
			window.said = () => g.msgs[g.msgs.length - 1].text;
			window.meet = (role, hull, secs, k, deg, thr) => { g.cruise.on = false; D.cru.K.C.list.length = 0; g.npcs.length = 0; g.driveRest = 0; open0(); cruise(thr || 0.5); const c = ahead(role, hull, secs, k, deg); D.step(2); g.tgt = c.n; D.step(1); return c };
			window.cb = () => { const b = g.hudData.target.cb; return b && [b.range, b.los, b.speed, b.all].map(Number).join('') };
		});
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; fit0('corsair'); meet('trader', 'mule', 3, 1, 5); o.none = cb(); D.cru.go(); o.noneSaid = said(); o.radial0 = D.radialItems ? JSON.stringify(D.radialItems()).includes('Cruisebreaker') : null;
			fit0('corsair', {size: 1, grade: 'C'}); meet('trader', 'mule', 3, 1, 5); o.lit = cb(); o.note = g.hudData.target.cb.note; o.radial1 = D.radialItems ? JSON.stringify(D.radialItems()).includes('Cruisebreaker') : null; return o;
		});
		await shot('breaker');
		ok('1. without the module there are no lights and no use of it; with it, three lights by the target, and its key once all are lit', A.none === undefined && /^No cruisebreaker fitted/.test(A.noneSaid) && A.lit == '1111' && /^4: Cruisebreaker$/.test(A.note), A);
		const B = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}, go = (...a) => { meet(...a); const x = cb(), n = g.hudData.target.cb.note; D.cru.go(); return [x, said(), n, g.cruise.on] };
			o.far = go('trader', 'mule', 9, 1, 3); o.fast = go('trader', 'mule', 3, 1.6, 3); o.big = go('trader', 'caravel', 3, 1, 3); o.nose = go('trader', 'mule', 3, 1, 40); return o;
		});
		ok('2. each light alone unlit refuses, and says why; so do a ship too big for it, and one off the nose', B.far[0] == '0110' && /^Out of range/.test(B.far[1]) && B.fast[0] == '1100' && /^Too fast to hold/.test(B.fast[1]) && /^Too big to hold/.test(B.big[1]) && /^Too big/.test(B.big[2]) && /^Bring it within 30/.test(B.nose[1]) && Object.values(B).every(x => x[3]), B);
		const C = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; g.cruise.on = false; D.toggleCruise(); o.off = (g.cruise.charge = 0, D.cru.go(), said());
			g.own = {owner: g.P.origin, contested: false}; let c = meet('trader', 'mule', 3, 1, 5); c.n.wanted = null; o.crime = D.cru.crime(c.n); c.n.wanted = {code: 'X', amount: 1}; o.wanted = D.cru.crime(c.n); c.n.wanted = null; g.own = {owner: null}; o.wild = D.cru.crime(c.n); const p = ahead('pirate', 'corsair', 3, 1, 9); g.own = {owner: g.P.origin}; o.pirate = D.cru.crime(p.n); return o;
		});
		ok('3. it works only in cruise; on a ship that has done nothing it is a crime where there is law, and none on the wanted, on a pirate or in the wild', /^A cruisebreaker works only in cruise/.test(C.off) && C.crime && !C.wanted && !C.wild && !C.pirate, C);
		/* (through Part 5's own way of ending it, a yield: both drop together, clean; 0.9.117: held on it, as the other ship now turns as its hull can) */
		const E = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; g.own = {owner: g.P.origin, contested: false}; const c = meet('trader', 'mule', 3, 1, 5), n = c.n; n.wanted = null; D.cru.go(); const X = D.cru.X(); X.gives = 0.3; let i = 0; while (g.cruise.on && i++ < 60 * 40) { D.s.q = RiftScene.lookRotation(X.b, [0, 0, 1]); D.s.w = [0, 0, 0]; D.step(1, false) } D.step(1);
			const d = V.len(V.sub(n.s.p, D.s.p)), a = V.dot(V.norm(V.sub(n.s.p, D.s.p)), RiftFlight.forward(D.s)), o = {on: g.cruise.on, inst: D.instList().includes(n), d, a, prov: n.provoked, tgt: g.tgt == n, list: D.cru.list().includes(c), rest: n.restTill - g.t, said: g.msgs.map(m => m.text).filter(t => /crime|with you/.test(t))};
			D.step(180, false); o.mode = n.ai.mode; o.stand = n.stand; o.rival = n.rival == D.ME || n.rival === null; return o;
		});
		ok('4. used, both drop together: the other 3 to 5 km ahead, targeted, provoked, and its drive resting', !E.on && E.inst && E.d > 2900 && E.d < 5600 && E.prov && E.tgt && !E.list && E.rest > 5 && E.said.some(t => /a crime here/.test(t)) && ['flee', 'attack'].includes(E.mode), E);
		const G = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; g.driveRest = g.t + 10; D.toggleCruise(); const a = [said(), g.cruise.charge]; D.step(601, false); g.npcs.length = 0; D.toggleCruise(); return {a, b: g.cruise.charge, t: said()} });
		ok('5. a drive that rests refuses cruise for ten seconds, then charges as usual', /^Drive resting/.test(G.a[0]) && !(G.a[1] > 0) && G.b > 0, G);
		ok('6. no errors in the console', !errs.length, errs);
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await close(); done();
})();
