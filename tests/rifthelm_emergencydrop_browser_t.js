/* Rifthelm: an emergency drop from cruise (leaving it above 300 km/s, or cruising into a world's reach). The owner,
   2026-12-29: "Non-cruisebreaker Emergency drops should do a maximum of 10% spread module damage (off of total module health,
   not module health at time of drop) with the minimum being 1% spread module damage. The damage taken is relative to the
   pilot's cruising speed at the time of emergency drop." A cruisebreaker's pull harms nothing.
     node tests/rifthelm_emergencydrop_browser_t.js [PORT] */
const path = require('path');
const {start, ok, done} = require('./cruise_harness.js');
const Sc = require(path.join(__dirname, '../apps/rudolf-rifthelm/www/scene.js'));
(async () => {
	const C = Sc.CRUISE, H = Sc.dropHarm, near = (a, b) => Math.abs(a - b) < 1e-9;
	ok('1. the share: 1% at 300 km/s and below, 10% at cruise\'s top speed and above, rising between with the speed, each tenfold alike', near(H(C.emergency), 0.01) && near(H(1000), 0.01) && near(H(0), 0.01) && near(H(C.cap), 0.1) && near(H(C.cap * 5), 0.1)
		&& H(1e6) > 0.01 && H(1e7) > H(1e6) && H(1e9) > H(1e7) && H(1e9) < 0.1 && near(H(3e7) - H(3e6), H(3e8) - H(3e7)), [H(1e6), H(1e7), H(3e8), H(1e9)]);
	const {f, errs, close} = await start(+(process.argv[2] || 8881));
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, S = RiftScene, M = D.fit.modules, total = () => M.reduce((t, m) => t + m.max, 0), have = () => M.reduce((t, m) => t + m.hp, 0), mend = () => { for (const m of M) m.hp = m.max };
			const drop = (v, hurt) => { mend(); if (hurt) M[0].hp = M[0].max * 0.5; open0(); cruise(0.5); D.step(10); g.cruise.v = v; D.s.v = V.mul(RiftFlight.forward(D.s), v); const was = have(), each0 = M.map(m => m.hp); g.msgs.length = 0; g.driveRest = 0; D.toggleCruise(); D.step(2);
				return {v, want: S.dropHarm(v), lost: (was - have()) / total(), each: M.map((m, i) => (each0[i] - m.hp) / m.max), said: g.msgs.map(m => m.text), on: g.cruise.on, rest: (g.driveRest || 0) > g.t, thrown: !!g.thrown, shield: g.pcs.shield >= g.pcs.shieldMax - 1e-6, hull: g.pcs.hull >= g.pcs.hullMax - 1e-6} };
			const o = {slow: drop(3.05e5), mid: drop(3e7), top: drop(S.CRUISE.cap), hurt: drop(3e7, true)};
			mend(); open0(); cruise(0.5); D.step(10); g.cruise.v = 2e5; const w = have(); g.msgs.length = 0; D.toggleCruise(); D.step(2); o.calm = {lost: w - have(), said: g.msgs.map(m => m.text)};
			return o });
		const same = (r, k) => Math.abs(r.lost - r.want) < 1e-6 && r.each.every(e => Math.abs(e - r.want) < 1e-6) && r.said.some(t => t == 'Emergency drop out: ' + k + '% damage to every module');
		ok('2. just above 300 km/s: 1% of all the modules\' health, the same share from each', same(A.slow, 1) && A.slow.want < 0.012, A.slow);
		ok('3. at 30,000 km/s more, and at cruise\'s top speed 10%, never more; said in the message', same(A.mid, Math.round(A.mid.want * 100)) && A.mid.want > 0.03 && A.mid.want < 0.07 && same(A.top, 10) && Math.abs(A.top.want - 0.1) < 1e-9, [A.mid, A.top]);
		ok('4. the share is of a module\'s health when whole, not of what it has left: one at half loses as much as it would whole', Math.abs(A.hurt.each[0] - A.hurt.want) < 1e-6 && Math.abs(A.hurt.lost - A.hurt.want) < 1e-6, A.hurt);
		ok('5. shields and hull are not touched, the drive is not rested, and the ship does not tumble', [A.slow, A.mid, A.top].every(r => r.shield && r.hull && !r.rest && !r.thrown && !r.on), A.top);
		ok('6. under 300 km/s leaving cruise is no emergency and costs nothing', A.calm.lost === 0 && A.calm.said.includes('Dropped out of cruise'), A.calm);
		ok('7. no errors', !errs.length, errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await close() }
	done();
})();
