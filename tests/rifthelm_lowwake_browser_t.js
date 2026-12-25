/* Rifthelm 0.9.92's low wakes, in Chromium (Playwright): docs/plan-rifthelm-cruise.md, Part 3.
     node tests/rifthelm_lowwake_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8786)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		await f.evaluate(() => {
			const D = RiftDebug, g = D.game;
			window.said = re => g.msgs.filter(m => re.test(m.text)).map(m => m.text);
			/* a fresh stretch of open space, in cruise, with one ship ahead; its place to drop is `secs` of its own flight on */
			window.fresh = () => { D.cru.K.C.list.length = 0; D.cru.K.C.drops.length = 0; g.npcs.length = 0; g.wakes = []; g.msgs.length = 0; g.nav = null; g.tgt = null; open0(); cruise(0.3) };
			window.bound = (role, hull, secs, deg, on) => { const c = ahead(role, hull, secs, 1, deg); c.to = {name: 'the Ferry Point', p: V.add(c.p, V.mul(c.f, c.v * on)), stop: c.v}; return c };
			window.fly = (n, stop) => { for (let i = 0; i < n; i++) { D.step(1, false); if (stop && stop()) return i } return -1 };
			/* its speed matched as it slows for its place (one that slows out of sight is lost, and leaves no wake) */
			window.after = (c, n) => { for (let i = 0; i < 1800 && !(c.gone && (!n || n.gone)); i++) { g.cruise.v = Math.max(2000, c.v); D.step(1, false) } };
			window.turnTo = p => { D.s.q = RiftScene.lookRotation(V.norm(V.sub(p, D.s.p)), [0, 0, 1]) };
		});
		/* two ships drop; one was targeted */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; fresh(); const nav0 = (D.step(1), g.nav);
			const a = bound('trader', 'caravel', 4, 6, 2), b = bound('trader', 'mule', 4, -8, 2); D.step(2); g.tgt = a.n; const n = a.n, name = n.name;
			after(a, b); D.step(1); const w = g.wakes[0]; window.w1 = w; window.n1 = n;
			return {gone: [a.gone, b.gone], n: g.wakes.length, name: w && w.name, ship: w && w.ship, at: w && V.len(V.sub(w.p, a.p)), known: name, tgt: g.tgt === null, nav: g.nav === nav0, listed: D.navList().includes(w), inst: D.instList().includes(w), said: said(/low wake/), marks: g.hudData.wakes, left: w && w.until - g.t, radial: D.cru.radial().includes('wake')};
		});
		ok('1. only the ship you had targeted leaves a low wake, where it dropped: a navigation target, named, that does not take the place of yours by itself', A.gone.every(Boolean) && A.n == 1 && A.at < 1 && A.tgt && A.nav && A.listed && !A.inst && A.name == 'Low wake: ' + A.ship && A.said.length == 1 && /^It left a low wake: \[\.\] to follow it, for 2:00$/.test(A.said[0]) && A.left > 119, A);
		ok('2. it has its mark in cruise, with its time; and the radial menu offers it', A.marks && A.marks.length == 1 && /^Low wake: .* · (2:00|1:5\d)$/.test(A.marks[0].name) && A.radial, A);
		/* targeted */
		const B = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; D.cru.nextNav(); turnTo(w1.p); fly(60); D.step(1); const T = g.hudData.target, m = D.cru.wakeMark();
			return {nav: g.nav === w1, said: said(/orrery/), T: {name: T.name, kind: T.kind, dock: T.dock, on: T.on, wire: T.wire && T.wire.n}, mark: g.hudData.wakes[0], m: m && m.name, map: g.mapOpen};
		});
		await shot('wake'); await f.evaluate(() => { const c = V.norm(V.sub(w1.p, RiftDebug.s.p)); RiftDebug.s.q = RiftScene.lookRotation(V.norm(V.add(c, [0.06, 0.12, 0.05])), [0, 0, 1]); RiftDebug.step(1) }); await shot('wake-aside');
		ok('3. the navigation key takes it first, and says where it is shown; the map does not open by itself', B.nav && B.said.length == 1 && /Low wake: .*Shown in the orrery \(G, Tab\)/.test(B.said[0]) && !B.map && B.T.kind == 'Low wake' && /^It fades in 1:5\d$/.test(B.T.dock.line1) && B.T.on && B.T.wire > 0 && B.mark.name === null && B.m, B);
		await f.evaluate(() => { RiftDebug.game.frozen = false }); await pg.keyboard.press('g'); await f.waitForFunction(() => RiftDebug.game.mapOpen); await pg.keyboard.press('Tab'); await f.waitForFunction(() => RiftDebug.map.orrery && RiftDebug.map.orrery.wake, null, {timeout: 20000}).catch(() => null);
		const O = await f.evaluate(() => { const c = RiftDebug.map.orrery && RiftDebug.map.orrery.wake; return c ? {x: c.x, y: c.y, W: innerWidth, H: innerHeight} : null }); await shot('orrery');
		ok('4. opened, the orrery highlights it', O && O.x > 0 && O.x < O.W && O.y > 0 && O.y < O.H, O);
		await pg.keyboard.press('Escape');
		/* arriving: by cruise assist, from the other side of nowhere */
		const C = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; g.frozen = true; g.mapOpen = false; fresh(); const nav0 = (D.step(1), g.nav), a = bound('trader', 'caravel', 5, 10, 3); D.step(2); g.tgt = a.n; const n = a.n; after(a); const w = g.wakes[0]; D.cru.nextNav();
			let i = 0; for (; i < 60 * 110 && g.cruise.on; i++) { const c = RiftAutopilot.cruise(D.s, w.p, RiftScene.dropLeft(w, D.s.p, true), RiftScene.cruiseLimitTo(D.cru.K.scene, D.s, w)); turnTo(w.p); g.throttle = c.throttle; D.step(1, false) }
			D.step(1); const fw = RiftFlight.forward(D.s), d = V.sub(w.p, D.s.p);
			return {secs: i / 60, on: g.cruise.on, off: V.len(d), facing: V.dot(fw, d) / V.len(d), there: g.npcs.includes(n), ship: V.len(V.sub(n.s.p, D.s.p)), cz: n.cz, tgt: g.tgt === n, nav: g.nav === nav0, wakes: g.wakes.length, v: V.len(D.s.v), said: said(/Dropped out where/), hull: g.pcs && g.pcs.hull, damaged: said(/Emergency/).length};
		});
		await shot('arrived');
		ok('5. arriving at it in cruise drops you where it dropped, within 2 km of the point and of the ship, facing it, with no emergency', !C.on && C.off < 2000 && C.facing > 0.99 && C.there && C.ship < 2000 && !C.cz && !C.damaged && C.said.length == 1, C);
		ok('6. the ship is your target again; the wake is used, and your navigation target is what it was before', C.tgt && C.nav && C.wakes === 0, C);
		/* two minutes */
		const E = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; fresh(); const nav0 = (D.step(1), g.nav), a = bound('trader', 'caravel', 5, 10, 3); D.step(2); g.tgt = a.n; after(a); const w = g.wakes[0], t0 = g.t; D.cru.nextNav(); g.throttle = 0; D.s.q = RiftScene.lookRotation(V.norm(V.sub(D.s.p, w.p)), [0, 0, 1]);
			g.ap = {mode: 'cruise', at: g.t}; const apWas = !!g.ap; const hold = RiftDebug.game; let gone = null, dim = null;
			for (let i = 0; i < 60 * 125 && gone == null; i++) { if (i > 5) { g.cruise.v = 2000; if (i < 7000) g.ap = null } if (i == 7000) g.ap = {mode: 'cruise', at: g.t}; D.step(1, i % 300 == 0); if (i == 6900) { g.nav = nav0; D.step(1); dim = g.hudData.wakes && g.hudData.wakes[0].fade; D.cru.wakeNav(w) } if (!g.wakes.length) gone = g.t }
			D.step(1); return {apWas, on: g.cruise.on, life: gone - t0, dim, listed: D.navList().includes(w), nav: g.nav === nav0, ap: g.ap, said: said(/faded/), marks: g.hudData.wakes, radial: D.cru.radial().includes('wake')};
		});
		ok('7. it is gone two minutes after the drop, fading first; cruise assist on its way there lets go, and nothing is left of it', E.on && Math.abs(E.life - 120) < 0.1 && E.dim > 0 && E.dim < 1 && !E.listed && E.nav && !E.ap && E.said.length == 1 && !E.marks && !E.radial, E);
		/* a contest's ends */
		const G = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, K = RiftCruisers, run = (how, who) => { fresh(); D.step(1); const a = ahead('pirate', 'corsair', 5, 1, 6, {breaker: {size: 3, grade: 'A'}}), b = ahead('trader', 'mule', 6.5, 1, 6); D.step(2); g.tgt = who == 'att' ? a.n : who == 'def' ? b.n : null; const n = g.tgt, X = K.begin(D.cru.K.C, a, b, {skill: 1}); X.gives = how == 'yield' ? -1 : null; if (how == 'forced') X.m = 0.9999; if (how == 'escape') X.m = -0.9999; X.as = how == 'forced' ? 9 : X.as; if (how != 'forced') a.f = V.norm(V.add(a.f, [0, 0, how == 'escape' ? 2 : 0]));
				let i = 0; while (!X.over && i++ < 1800) D.step(1, false); const w = g.wakes[0], k = w && X.drop.ships.find(q => q.c.n === n); return {how: X.over, n: g.wakes.length, right: !!k && V.len(V.sub(k.p, w.p)) < 1, w, n1: n, X} };
			const out = {}; for (const [h, w] of [['forced', 'att'], ['forced', 'def'], ['escape', 'att'], ['escape', 'def'], ['yield', 'def'], ['forced', null]]) { const r = run(h, w); out[h + ':' + w] = [r.how, r.n, r.right].join() }
			/* and followed: the two of them there, at each other */
			const r = run('yield', 'def'); D.cru.nextNav(); let i = 0; for (; i < 60 * 100 && g.cruise.on; i++) { turnTo(r.w.p); g.throttle = 1; D.step(1, false) } D.step(1);
			return {out, there: g.npcs.length, both: r.X.drop.ships.every(k => g.npcs.some(n => n.s && V.len(V.sub(n.s.p, D.s.p)) < 9000)), rival: r.n1.rival && r.n1.rival.name, near: V.len(V.sub(r.n1.s.p, D.s.p)), tgt: g.tgt === r.n1, secs: i / 60};
		});
		ok('8. a contest\'s ends: whichever of the two you had targeted leaves one if it dropped, and only then', G.out['forced:att'] == 'forced,1,true' && G.out['forced:def'] == 'forced,1,true' && G.out['escape:att'] == 'escape,1,true' && G.out['escape:def'] == 'escape,0,false' && G.out['yield:def'] == 'yield,1,true' && G.out['forced:null'] == 'forced,0,false', G);
		ok('9. followed, both of them are there, at each other, and yours within 2 km', G.there == 2 && G.both && G.rival && G.near < 2100 && G.tgt, G);
		/* yours: you slip a pirate, and it leaves one for you; another system has none of them */
		const H = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; fresh(); D.step(1); const a = ahead('pirate', 'corsair', -2, 1, 0, {breaker: {size: 3, grade: 'A'}}); D.step(2); const X = RiftCruisers.begin(D.cru.K.C, a, D.cru.K.me, {skill: 1}); D.cru.begun(X); D.step(2); D.cru.end(X, 'escape'); D.step(1);
			const r = {n: g.wakes.length, on: g.cruise.on, tgt: g.tgt}; const nx = g.star; D.enterStar(nx); r.after = g.wakes.length; r.nav = D.navList().some(x => x.kind == 'wake'); return r;
		});
		ok('10. a hunter you slipped leaves one for you to go back to; entering a system there are none', H.n == 1 && H.on && !H.tgt && H.after === 0 && !H.nav, H);
		/* what they cost */
		const N = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; D.cru.CRU.count = 0; g.cru = null; fresh(); D.step(2); const time = () => { const a = []; for (let i = 0; i < 60; i++) { const t = performance.now(); D.step(1); a.push(performance.now() - t) } a.sort((x, y) => x - y); return a[30] };
			const t0 = time(); for (let i = 0; i < 3; i++) { const p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), g.cruise.v * (200 + i * 60))); g.wakes.push(RiftCruisers.wake({p: V.add(p, V.mul([0, 0, 1], i * 2e7)), pos: p, f: [1, 0, 0], radius: 1, c: {}, ship: 'x', name: 'x'}, g.t)) } const t1 = time(); return {t0, t1, n: g.wakes.length};
		});
		console.log('  frame: ' + N.t0.toFixed(2) + ' ms without, ' + N.t1.toFixed(2) + ' ms with three low wakes');
		ok('11. three of them cost under 2 ms a frame here (a software renderer)', N.n == 3 && N.t1 - N.t0 < 2, N);
		ok('12. no errors in the console', !errs.length, errs);
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await close(); done();
})();
