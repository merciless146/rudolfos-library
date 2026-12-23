/* Rifthelm 0.9.88's traffic in cruise, in Chromium (Playwright): docs/plan-rifthelm-cruise.md, Part 2.
     node tests/rifthelm_cruise_traffic_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8782)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		/* a trader leaves the space port as you watch, goes into cruise, and is met there */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, st = D.station; g.npcs.length = 0; D.s.p = V.add(st.c, V.add(V.mul(st.axis, 9000), V.mul(st.x, 3000))); D.s.v = [0, 0, 0]; g.throttle = 0; D.step(1, false); D.cru.K.count = 1;
			D.trafficEvent('orbital', {k: 'npcOut', size: 'M', pad: 1}); const n = g.npcs.find(x => x.traffic); if (!n) return {none: g.ports.map(p => p.id)};
			window.n0 = n; const name = n.name, id = n.id; g.tgt = n; let t = 0; while (!n.cz && t++ < 60 * 300) D.step(1, false);
			const c = n.cz; return {name, id, secs: t / 60, cz: !!c, role: c && c.role, inNpcs: g.npcs.includes(n), tgt: g.tgt === null, to: c && c.to.name, off: c && V.len(V.sub(c.p, st.c)), said: g.msgs.some(m => m.text == n.name + ' went into cruise')};
		});
		ok('1. a trader seen leaving a port goes into cruise once clear of it, the same ship, on its way to another of the system\'s places', A.cz && A.role == 'trader' && !A.inNpcs && A.tgt && A.said && A.off > 10000 && A.to, A);
		const B = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, c = n0.cz; for (let i = 0; i < 120; i++) D.step(1, false);
			/* you go after it: into cruise behind it, at its speed */
			D.s.p = V.sub(c.p, V.mul(c.f, c.v * 3)); D.s.q = RiftScene.lookRotation(c.f, [0, 0, 1]); cruise(0.5); g.cruise.v = c.v; g.throttle = Math.min(1, c.v / D.cru.K.world.limit(D.s.p)); D.step(2);
			const seen = D.instList().includes(n0); g.tgt = n0; D.step(1); const T = g.hudData.target, r = {seen, name: T.name, real: n0.name, id: n0.id, to: c.to.name};
			let t = 0; while (n0.cz && t++ < 60 * 400) { D.s.p = V.sub(c.p, V.mul(c.f, Math.max(2e4, c.v * 3))); D.s.q = RiftScene.lookRotation(c.f, [0, 0, 1]); g.cruise.on = true; g.cruise.v = c.v; g.throttle = 0.5; g.tgt = n0; D.step(1, false); if (!D.cru.list().includes(c)) break }
			return Object.assign(r, {secs: t / 60, there: V.len(V.sub(c.p, c.to.p)) / c.to.stop, tgt: g.tgt === null, said: g.msgs.filter(m => /dropped out of cruise at/.test(m.text)).map(m => m.text)});
		});
		ok('2. it is met again in cruise, the same ship, and seen to arrive', B.seen && B.id == A.id && B.there < 1.05 && B.tgt && B.said.includes(B.real + ' dropped out of cruise at ' + B.to), B);
		/* one arriving at the port where you are comes into normal space and goes in to dock */
		const C = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, st = D.station, K = D.cru.K; g.cruise = {on: false, v: 0, charge: 0}; g.npcs.length = 0; K.count = 0; K.C.list.length = 0; D.s.p = V.add(st.c, V.add(V.mul(st.axis, 9000), V.mul(st.x, 3000))); D.s.v = [0, 0, 0]; g.throttle = 0;
			const port = K.world.places.find(p => p.port), far = K.world.places[3], u = V.norm(V.add(V.mul(st.axis, 1), [0.2, 0.1, 0])); const c = D.cru.spawn({role: 'trader', from: far, to: port, p: V.add(st.c, V.mul(u, 400000)), f: V.mul(u, -1), v: 60000, thr: 0.8}, 'packet'), n = c.n;
			let t = 0; while (n.cz && t++ < 60 * 200) D.step(1, false); const at = V.len(V.sub(n.s.p, st.c)), there = g.npcs.includes(n), way = n.traffic && n.traffic.way; let t2 = 0; while (!n.gone && g.npcs.includes(n) && t2++ < 60 * 400) { g.npcs = g.npcs.filter(x => x == n); D.step(1, false) }   /* (the port's other traffic out of its way) */
			return {at, there, way, inst: D.instList().includes(n), secs: [t / 60, t2 / 60], docked: n.gone, born: g.t};
		});
		ok('3. one that drops out at the port you are by comes into normal space there, and goes in to dock', C.there && C.at < 11500 && C.way == 'in' && C.docked && C.secs[1] < 400, C);
		/* the usual numbers, by themselves; and what they cost */
		const N = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; g.npcs.length = 0; open0(); const time = n => { const a = []; for (let i = 0; i < 40; i++) { const t = performance.now(); D.step(1); a.push(performance.now() - t) } a.sort((x, y) => x - y); return a[20] };
			cruise(0.5); D.cru.K.C.list.length = 0; D.step(2); const t0 = time(); for (let i = 0; i < 8; i++) ahead(['trader', 'pirate', 'patrol', 'trader'][i % 4], ['caravel', 'corsair', 'kestrel', 'mule'][i % 4], 3 + i, 1, -20 + i * 6); D.step(2); const t1 = time(), seen = D.cru.seen().length;
			D.cru.CRU.count = undefined; g.cru = null; D.step(2); const L = D.cru.list(); return {t0, t1, seen, n: L.length, want: RiftCruisers.count(D.cru.K.C.sys), roles: L.map(c => c.role), named: L.every(c => c.n && c.n.name && c.n.cs && c.n.ship)};
		});
		await shot('traffic');
		ok('4. a system has its number of them from the start, each a whole ship', N.n == N.want && N.n >= 2 && N.n <= 8 && N.named, N);
		ok('5. eight in sight cost under 4 ms a frame here (a software renderer)', N.seen >= 6 && N.t1 - N.t0 < 4, N);
		ok('6. no errors in the console', !errs.length, errs);
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await close(); done();
})();
