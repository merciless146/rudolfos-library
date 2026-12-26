/* Rifthelm: the clock in the game (the owner, 2026-12-26), in Chromium (Playwright): it runs flying and docked, a minute of play an
   hour; a jump takes two hours, a lane leg one; the HUD and a port's bar show the day and the time; at midnight the day's turn is
   taken; worlds do not turn any faster for it; a wing's guest's own travel adds no time; no errors.
     node tests/rifthelm_clock_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8985)), {pg, f, errs} = G;
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, V = RiftScene.v; g.cruise.on = false; g.throttle = 0; const d0 = g.day, w = D.scene.bodies.find(b => b.kind == 'planet'), t0 = RiftScene.turnOf(w, D.scene.day, g.t);
			D.step(600);   /* (ten seconds of play) */
			const flying = (g.day - d0) * 1440, hud = g.hudData && g.hudData.clock; return {flying, hud, want: T.clock(g.day).text, sceneDay: D.scene.day == Math.floor(D.scene.day) || D.scene.day <= d0} });
		ok('1. flying, ten seconds of play are ten minutes on the clock; the HUD shows the day and the time', Math.abs(A.flying - 10) < 0.05 && A.hud == A.want && /^Day \d+ · \d\d:\d\d$/.test(A.hud), A);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.frozen = false; D.dock(); return {docked: g.docked} });
		await sleep(300);
		const B2 = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.frozen = true; const d0 = g.day, el = () => (document.querySelector('#port [data-clock]') || {}).textContent, a = el(); D.step(660, false); return {docked: g.docked, mins: (g.day - d0) * 1440, a, b: el(), want: (() => { const c = RiftTravel.clock(g.day); return c.day + ' · ' + c.time })()} });
		ok('2. docked, the clock runs on the same: eleven seconds, eleven minutes; the port\'s bar shows it and is kept to the minute', B.docked && B2.docked && Math.abs(B2.mins - 11) < 0.05 && /^\d+ · \d\d:\d\d$/.test(B2.a) && B2.b == B2.want && B2.a != B2.b, B2);
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(300);
		const J = await f.evaluate(() => { const D = RiftDebug, g = D.game, near = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 5).filter(s => s.id != g.star.id && s.kind == 'star'); g.frozen = true; g.msgs.length = 0;
			const d0 = g.day; D.arriveJump(near[0]); const jump = (g.day - d0) * 24, d1 = g.day; D.arriveBy(near[1] || near[0]); const lane = (g.day - d1) * 24;
			return {jump, lane, arrived: g.star.id == (near[1] || near[0]).id} });
		ok('3. a jump takes two hours of the clock and a lane leg one (a day and half a day before)', Math.abs(J.jump - 2) < 1e-6 && Math.abs(J.lane - 1) < 1e-6 && J.arrived, J);
		const M = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies; g.cruise.on = false; g.throttle = 0;
			/* a hired haul due tomorrow: it comes at midnight, with the day's turn */
			const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => s.id != g.star.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 1), d = Math.floor(g.day);
			const c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'outpost', world: Co.portWorld(star), stage: 'building', beacon: d, due: d + 30, beaconBy: d, need: {Iron: 400}, got: {}, coming: {Iron: 100}, fee: 0};
			g.P.colonies = (g.P.colonies || []).concat([c]); g.P.hauls = [{colony: c.id, job: 'port', good: 'Iron', tons: 100, eta: d + 1, ship: 'Aurochs'}];
			g.day = d + 1 - 30 / 86400; g.msgs.length = 0; D.step(20); const before = {got: c.got.Iron || 0, said: g.msgs.length}; D.step(60);
			return {before, got: c.got.Iron || 0, day: Math.floor(g.day) == d + 1, said: g.msgs.map(m => m.text), again: (() => { const n = g.msgs.length; D.step(120); return g.msgs.length - n })()} });
		ok('4. at midnight the day\'s turn is taken where the ship is, with no jump: the hauler due that day delivers, and the new day is told once', M.before.got == 0 && M.got == 100 && M.day && M.said.some(m => /^Day \d+ · 00:00$/.test(m)) && M.again == 0, M);
		const Sp = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v; if (!D.scene.bodies.some(b => b.kind == 'planet' && b.period)) { D.enterStar(RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => RiftGalaxy.system(s).planets.length >= 2)); g.cruise.on = false; D.step(2) } const w = D.scene.bodies.find(b => b.kind == 'planet' && b.period), a0 = RiftScene.turnOf(w, D.scene.day, g.t), day0 = g.day; D.step(600);
			const a1 = RiftScene.turnOf(w, D.scene.day, g.t), want = 2 * Math.PI * (600 / 60) * (w.pace || 1) / w.period; return {turned: a1 - a0, want, clock: (g.day - day0) * 86400, sceneDay: D.scene.day <= day0} });
		ok('5. a world turns no faster for it: in ten seconds of play it turns as ten seconds did before, though the clock went on ten minutes', Math.abs(Sp.turned - Sp.want) < 1e-9 + Math.abs(Sp.want) * 1e-6 && Math.abs(Sp.clock - 600) < 2 && Sp.sceneDay, Sp);
		const Wg = await f.evaluate(() => { const D = RiftDebug, g = D.game, d0 = g.day; D.travelTime(2 / 24); const host = (g.day - d0) * 24, was = g.wing;
			g.wing = {N: {state: 'ready', role: 'guest', send() {}}, days: {}, names: new Map(), spots: new Map(), days0: new Map(), where: new Map(), at: new Map()}; const d1 = g.day; let guest = null, err = null; try { D.travelTime(2 / 24); guest = (g.day - d1) * 24 } catch (e) { err = String(e) } g.wing = was; return {host, guest, err} });
		ok('6. with guests, only the host\'s travel moves the clock: a guest\'s own jump adds nothing', Math.abs(Wg.host - 2) < 1e-6 && Wg.guest === 0 && !Wg.err, Wg);
		ok('7. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
