/* Rifthelm 0.9.99's high wakes, in Chromium (Playwright): docs/plan-rifthelm-cruise.md, Part 4.
     node tests/rifthelm_highwake_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8789)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		await f.evaluate(() => {
			const D = RiftDebug, g = D.game;
			window.said = re => g.msgs.filter(m => re.test(m.text)).map(m => m.text);
			window.clean = () => { D.cru.K.C.list.length = 0; D.cru.K.C.drops.length = 0; g.npcs.length = 0; g.wakes = []; g.bound = []; g.msgs.length = 0; g.nav = null; g.tgt = null; g.route = null; D.map.sel = null; open0() };
			window.calm = () => { clean(); g.cruise = {on: false, v: 0, charge: 0}; g.throttle = 0; D.step(1) };
			window.turnTo = p => { D.s.q = RiftScene.lookRotation(V.norm(V.sub(p, D.s.p)), [0, 0, 1]) };
			/* a pirate that has had enough, `m` metres ahead: it runs, and jumps when its drive is charged */
			window.runner = (m, deg) => { const had = g.npcs.slice(); D.pirates(12); const n = g.npcs.find(x => !had.includes(x) && x.ship.jump > 0); g.npcs.splice(0, g.npcs.length, ...had, n); g.msgs.length = 0; const F = RiftFlight.forward(D.s), B = RiftRender.basis(D.s.q), a = (deg || 0) * Math.PI / 180; n.s.p = V.add(D.s.p, V.mul(V.add(V.mul(F, Math.cos(a)), V.mul(B.r, Math.sin(a))), m)); n.pos = n.s.p; n.s.q = RiftScene.lookRotation(V.norm(V.add(V.mul(F, 0.3), V.add(B.r, V.mul(B.u, 0.6)))), [0, 0, 1]); n.ai.mode = 'flee'; n.ai.base = 'trade'; n.ai.fleeAt = 2; n.jc = 0.05; return n };
			/* those in cruise keep their nerve: a trader that sees another behind it now and then drops to the lowest speed to hide
			   (cruisers.js step), which has a test of its own (rifthelm_cruisers_t.js) and would lose the ship these look at */
			window.steady = () => { D.cru.K.C.r = () => 0.5 };
			window.gone = n => { for (let i = 0; i < 1200 && !n.escaped; i++) D.step(1, false); D.step(1) };
		});
		/* from normal space */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; calm(); const nav0 = g.nav, n = runner(1500); g.tgt = n; gone(n); const w = g.wakes[0]; window.w1 = w; window.n1 = n;
			return {esc: n.escaped, n: g.wakes.length, kind: w && w.kind, at: w && V.len(V.sub(w.p, n.s.p)), star: w && w.star.name, d: w && w.star.d, range: n.ship.jump, other: w && w.star.id != g.star.id, nav: g.nav === nav0, navs: [nav0 && nav0.name, g.nav && g.nav.name], tgt: g.tgt === null, listed: D.navList().includes(w), said: said(/jumped|high wake/), marks: g.hudData.wakes, left: w && w.until - g.t, radial: D.cru.radial(), cruise: g.cruise.on};
		});
		await shot('left');
		ok('1. a ship that jumps from normal space leaves a high wake where it jumped, for two minutes, seen from normal space; it does not take the navigation target\'s place by itself', A.esc && A.n == 1 && A.kind == 'highwake' && A.at < 1 && A.other && A.d <= A.range && A.nav && A.tgt && A.listed && A.left > 119 && !A.cruise && A.marks && A.marks.length == 1 && A.marks[0].high && /^High wake: .* · (2:00|1:5\d)$/.test(A.marks[0].name), A);
		ok('2. it is told, and not yet where it went; the radial menu offers it, and no low wake', A.said.length == 2 && /jumped out to hyperspace$/.test(A.said[0]) && /^It left a high wake: \[\.\] to read it, for 2:00$/.test(A.said[1]) && !A.said.join().includes(A.star) && A.radial.includes('highwake') && !A.radial.includes('wake'), A);
		await pg.waitForTimeout(100);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.cru.nextNav(); turnTo(w1.p); for (let i = 0; i < 90; i++) D.step(1, false); D.step(1); const T = g.hudData.target; return {nav: g.nav === w1, said: said(/bound for/), sys: w1.star.name, T: {name: T.name, kind: T.kind, dock: T.dock, on: T.on}, map: g.mapOpen, low: D.cru.wakeMark(), to: D.cru.cruiseTo().kind} });
		await shot('read');
		ok('3. the navigation key reads it: bound for the system, shown in the galaxy map; the map does not open by itself', B.nav && B.said.length == 1 && B.said[0] == 'High wake: bound for ' + B.sys + '. Shown in the galaxy map (G)' && !B.map && B.T.kind == 'High wake' && B.T.dock.line1 == 'Bound for ' + B.sys && B.T.on && !B.low, B);
		await f.evaluate(() => { RiftDebug.game.frozen = false }); await pg.keyboard.press('g'); await f.waitForFunction(() => RiftDebug.game.mapOpen && RiftDebug.map.ready && RiftDebug.map.highAt, null, {timeout: 60000}).catch(() => null);
		const G = await f.evaluate(() => { const M = RiftDebug.map; return {at: M.highAt, sel: M.sel && M.sel.id == w1.star.id, tab: M.tab, name: M.high && M.high.name, W: innerWidth, H: innerHeight, range: M.range, d: w1.star.d} }); await shot('map');
		console.log('  jump range ' + G.range + ' pc, the system ' + G.d.toFixed(2) + ' pc off');
		ok('4. opened, the galaxy map highlights the system it went to, picked, with you in the view', G.at && G.at.x > 0 && G.at.x < G.W && G.at.y > 0 && G.at.y < G.H && G.sel && G.tab == 'galaxy' && /^High wake: /.test(G.name), G);
		await pg.keyboard.press('g'); await f.waitForFunction(() => !RiftDebug.game.mapOpen);
		/* followed, inside the two minutes */
		const C = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; g.frozen = true; w1.star; const to = w1.star, n = n1, home = g.star; n.cs.hull *= 0.6; const hull = n.cs.hull; window.home0 = home;
			g.npcs.length = 0; g.jump = {leg: {kind: 'jump', star: to, d: to.d}, charge: 0, tunnel: 0.01, cost: 0.01}; const rnd = Math.random; Math.random = () => 0.999; g.cruise.on = false; D.cru.CRU.count = 0; for (let i = 0; i < 200 && g.star === home; i++) D.step(1, false); Math.random = rnd; D.step(1);
			const c = D.cru.list().find(x => x.n === n), arr = D.s.p.slice();
			return {there: g.star.id == to.id, wakes: g.wakes.length, marks: g.hudData.wakes, cz: !!c, d: c && V.len(V.sub(c.p, arr)), npcs: g.npcs.includes(n), hull: n.cs.hull == hull, dead: n.cs.dead, said: said(/cruise|Arrived/), where: said(/High wake: bound|in cruise across/).length, nav: g.nav && g.nav.kind};
		});
		ok('5. following it goes to that system\'s usual point, with nothing there to say where the ship is; it is out in cruise, the same ship, as damaged as it left', C.there && C.cz && C.d > 1e7 && !C.npcs && C.hull && !C.dead && C.wakes == 0 && !C.marks, C);
		const M2 = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, n = n1, c = n.cz, K = D.cru.K; c.thr = 0.3; c.hunter = false; steady();
			/* six seconds of its flight from it, on the side with the most room: which system it went to is chance, and straight behind it
			   may be beside a world, where cruise holds you to a fraction of its speed (all you would see of it is a streak) */
			const B = RiftRender.basis(D.s.q), sides = [c.f, B.r, B.u, B.f].flatMap(u => [u, V.mul(u, -1)]).map(u => V.add(c.p, V.mul(u, c.v * 6))).filter(p => !RiftCruisers.hidden(K.world, p, c.p)).sort((a, b) => K.world.limit(b) - K.world.limit(a));
			D.s.p = sides[0]; g.cruise = {on: true, v: Math.max(2000, c.v), charge: 0}; turnTo(c.p); for (let i = 0; i < 5; i++) { g.cruise.v = c.v; D.step(1, false) }
			const seen = D.cru.seen().includes(n); g.tgt = n; D.step(1); g.cruise.v = c.v; c.to = {name: 'here', p: V.add(c.p, V.mul(c.f, c.v * 2)), stop: c.v}; for (let i = 0; i < 900 && !c.gone; i++) { g.cruise.v = Math.max(2000, c.v); D.step(1, false) } D.step(1);
			return {seen, gone: c.gone, low: g.wakes.map(w => w.kind), ship: g.wakes[0] && g.wakes[0].n === n};
		});
		ok('6. there it can be met in cruise, targeted, and seen to drop: a low wake', M2.seen && M2.gone && M2.low.join() == 'wake' && M2.ship, M2);
		/* the last-player rule */
		const E = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, away = g.star, hop = to => { const from = g.star; g.jump = {leg: {kind: 'jump', star: to, d: 1}, charge: 0.02, tunnel: null, cost: 0.01}; g.cruise = {on: false, v: 0, charge: 0}; g.npcs.length = 0; D.s.q = RiftScene.lookRotation(V.norm([1, 0, 0]), [0, 0, 1]); g.jump.charge = 0; g.jump.tunnel = 0.01; const r = Math.random; Math.random = () => 0.999; for (let i = 0; i < 200 && g.star === from; i++) D.step(1, false); Math.random = r; D.step(1) };
			hop(home0); const own = {star: g.star.id == home0.id, n: g.wakes.length};   /* back where you left from, within the two minutes */
			calm(); gone(runner(1500)); const two = g.wakes.length, t = g.t; hop(away); const out = g.wakes.length; hop(home0); return {own, two, out, back: g.wakes.length, secs: g.t - t, marks: g.hudData.wakes, listed: D.navList().some(x => x.kind == 'highwake')};
		});
		ok('7. no players, no wakes: your own is not there when you come back, and those standing when you left are gone, within the two minutes', E.own.star && E.own.n == 0 && E.two == 1 && E.out == 0 && E.back == 0 && E.secs < 120 && !E.marks && !E.listed, E);
		/* from cruise */
		const F1 = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; clean(); cruise(0.3); D.step(1); steady(); const nav0 = g.nav, c = ahead('trader', 'caravel', 4, 1, 5), n = c.n; D.step(2); g.tgt = n; c.from = {name: 'back', p: D.s.p.slice(), stop: 1}; c.leaves = 2; const p = []; for (let i = 0; i < 60 * 12 && !c.gone; i++) { D.step(1, false); p[0] = c.p } D.step(1); const w = g.wakes[0]; window.w2 = w;
			return {gone: c.gone, n: g.wakes.length, kind: w && w.kind, at: w && V.len(V.sub(w.p, p[0])), said: said(/jumped|Contact lost|dropped/), tgt: g.tgt === null, mark: g.hudData.wakes, nav: g.nav === nav0};
		});
		await f.evaluate(() => { turnTo(V.add(w2.p, V.mul(RiftRender.basis(RiftDebug.s.q).r, 4e6))); RiftDebug.step(1) }); await shot('cruise');
		ok('8. one that jumps from cruise leaves one too, seen from cruise: jumped, not lost nor dropped', F1.gone && F1.n == 1 && F1.kind == 'highwake' && F1.at < 1 && F1.said.length == 1 && /jumped out to hyperspace$/.test(F1.said[0]) && F1.tgt && F1.nav && F1.mark && F1.mark[0].high, F1);
		const H = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, nav0 = g.nav; D.cru.wakeNav(w2); const to = D.cru.cruiseTo() === nav0, w = w2; turnTo(w.p); g.throttle = 1; let near = Infinity; for (let i = 0; i < 60 * 8 && g.cruise.on; i++) { turnTo(w.p); if (V.len(V.sub(w.p, D.s.p)) < 5e6) break; D.step(1, false) } const on = g.cruise.on;
			/* and in normal space beside it */
			g.cruise = {on: false, v: 0, charge: 0}; D.s.v = [0, 0, 0]; g.nav = nav0; D.s.p = V.add(w.p, [4e5, 0, 0]); D.step(1); const near1 = D.navList().includes(w), m = !!g.hudData.wakes; D.s.p = V.add(w.p, [6e5, 0, 0]); D.step(1); const far = D.navList().includes(w), m2 = !!g.hudData.wakes; D.s.p = V.add(w.p, [1000, 200, 0]); D.step(1);
			return {to, on, near1, m, far, m2};
		});
		ok('9. it is read, not flown to: cruise and its assist keep to where you were going', H.to && H.on, H);
		ok('10. and it is seen from the other space too, within 500 km of it', H.near1 && H.m && !H.far && !H.m2, H);
		/* two minutes */
		const T = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; calm(); const nav0 = g.nav, n = runner(1500); gone(n); const w = g.wakes[0]; D.cru.nextNav(); g.t = w.until - 5; D.step(1); const dim = g.hudData.navMark || g.hudData.target; for (let i = 0; i < 400 && g.wakes.length; i++) D.step(1, false); D.step(1); return {life: g.t - w.born, n: g.wakes.length, nav: g.nav === nav0, said: said(/faded/), high: D.cru.highMark(), radial: D.cru.radial().includes('highwake'), marks: g.hudData.wakes};
		});
		ok('11. gone after two minutes: a line says so, and the navigation target is what it was', T.life > 119.9 && T.life < 120.2 && T.n == 0 && T.nav && T.said.length == 1 && !T.high && !T.radial && !T.marks, T);
		/* one far off is there, but does not come first; a dozen at most; what they cost */
		const N = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; calm(); const a = runner(60000); gone(a); const quiet = {n: g.wakes.length, seen: g.wakes[0].seen, said: said(/jumped|high wake/).length, listed: D.navList().includes(g.wakes[0])};
			const time = () => { const q = []; for (let i = 0; i < 80; i++) { const t = performance.now(); D.step(1); q.push(performance.now() - t) } q.sort((x, y) => x - y); return q[40] };
			g.wakes = []; g.npcs.length = 0; const t0 = time(); const n = runner(2000); g.npcs.length = 0; const l = []; g.roundOf = null; for (let i = 0; i < 15; i++) { const t = performance.now(); D.cru.highLeft(n, V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 1500 + i * 60)), [0, 0, 1], 'trader', false); l.push(performance.now() - t) } const most = g.wakes.length, t1 = time(); return {quiet, most, t0, t1, first: l[0], next: Math.max(...l.slice(1))};
		});
		console.log('  frame: ' + N.t0.toFixed(2) + ' ms without, ' + N.t1.toFixed(2) + ' ms with twelve high wakes; the first in a system ' + N.first.toFixed(1) + ' ms to leave, the rest at most ' + N.next.toFixed(1) + ' ms');
		ok('12. one far off is there to be read, but says nothing; twelve at most, for under 2 ms a frame here (a software renderer)', N.quiet.n == 1 && N.quiet.seen && !N.quiet.said && N.quiet.listed && N.most == 12 && N.t1 - N.t0 < 2, N);
		ok('13. no errors in the console', !errs.length, errs);
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await close(); done();
})();
