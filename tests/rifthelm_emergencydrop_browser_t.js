/* Rifthelm: an emergency drop from cruise (leaving it above 300 km/s, or cruising into a world's lock) harms nothing inside
   the ship, no more than a cruisebreaker's pull does: it rests the drive as a pull does, and no more (the owner, 2026-12-29).
     node tests/rifthelm_emergencydrop_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const {f, errs, close} = await start(+(process.argv[2] || 8881));
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, hp = () => D.fit.modules.map(m => m.hp / m.max), sum = a => a.reduce((x, y) => x + y, 0);
			open0(); cruise(0.9); D.step(30); const v = g.cruise.v, before = sum(hp()), shield = g.pcs.shield, hull = g.pcs.hull;
			g.msgs.length = 0; D.toggleCruise(); D.step(2);
			const o = {v, fast: v > RiftScene.CRUISE.emergency, on: g.cruise.on, lost: before - sum(hp()), min: Math.min(...hp()), shield: g.pcs.shield == shield, hull: g.pcs.hull == hull, said: g.msgs.map(m => m.text), rest: g.driveRest - g.t, thrown: !!g.thrown};
			g.msgs.length = 0; D.toggleCruise(); D.step(2); o.again = g.cruise.on || g.cruise.charge > 0; o.refused = g.msgs.map(m => m.text);
			D.step(60 * 11, false); g.msgs.length = 0; D.toggleCruise(); D.step(4); o.later = g.cruise.on || g.cruise.charge > 0;
			return o });
		ok('1. leaving cruise above 300 km/s is an emergency drop, and says so', A.fast && !A.on && A.said.some(t => /^Emergency drop out/.test(t)), A);
		ok('2. it breaks nothing inside the ship: every module as it was, shields and hull too, and no tumbling', A.lost === 0 && A.min === 1 && A.shield && A.hull && !A.thrown, A);
		ok('3. it rests the drive as a cruisebreaker\'s pull does (ten seconds): cruise is refused at once, and starts after', A.rest > 9 && A.rest <= 10.1 && !A.again && A.refused.some(t => /Drive resting/.test(t)) && A.later, A);
		ok('4. no errors', !errs.length, errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await close() }
	done();
})();
