/* Rifthelm, the Rift as a way across (plan Part 10; the owner, 2026-12-26), in Chromium (Playwright): a black hole of the galaxy
   leads to the matching star of the Rift; there the phaser triples the jump range; a phase lane from one black hole of the Rift
   to another; a black hole of the Rift leads home to the matching place; the map's card says where; no errors.
     node tests/rifthelm_wormways_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8975)), {pg, f, errs} = G;
	try {
		const setup = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, Gx = RiftGalaxy; let pair = null, hole = null;
			/* two black holes that are in the Rift too and within 60 pc of each other there */
			for (const c of [[20, 5, 0], [-40, 30, 5], [30, -30, 0], [60, 10, 0]]) { const L = Gx.starsNear(c[0], c[1], c[2], 14).filter(s => s.kind == 'black hole' && Gx.inRift(s)); for (let i = 0; i < L.length && !pair; i++) for (let j = i + 1; j < L.length && !pair; j++) { const a = Gx.riftOf(L[i]), b = Gx.riftOf(L[j]); if (T.phaseLane(a, b).ok) pair = [L[i], L[j]] } if (pair) break }
			if (!pair) return null; window.H1 = pair[0]; window.H2 = pair[1]; window.R1 = Gx.riftOf(pair[0]); window.R2 = Gx.riftOf(pair[1]);
			window.goPhase = () => { const b = D.scene.bodies.find(x => x.bh), V = RiftScene.v; D.game.cruise.on = false; D.game.throttle = 0; D.s.p = V.add(b.pos, [Math.max(RiftScene.bhSafe(b) * 1.15, 1.5e6), 0, 0]); D.s.v = [0, 0, 0]; D.game.nav = b; D.step(2); D.game.msgs.length = 0; D.pressJump(); const charging = !!(D.game.jump && D.game.jump.phase), said = D.game.msgs.map(m => m.text).pop(); let n = 0; while (D.game.jump && n < 60 * 40) { D.step(60, false); n += 60 } D.step(2); return {charging, said, secs: n / 60} };
			D.ship.phaser = false; D.arriveBy(H1); g.cruise.on = false; D.step(2); const b = D.scene.bodies.find(x => x.bh), V = RiftScene.v; D.s.p = V.add(b.pos, [Math.max(RiftScene.bhSafe(b) * 1.15, 1.5e6), 0, 0]); g.nav = b; g.msgs.length = 0; D.pressJump(); const no = {jump: !!g.jump, said: g.msgs.map(m => m.text).pop()};
			return {no, lane: T.phaseLane(R1, R2).d, h1: H1.name, bh: !!b} });
		ok('1. black holes are found, and without the alien phaser a wormhole is not to be had', setup && setup.bh && !setup.no.jump && /dimensional phaser/.test(setup.no.said), setup);
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel; D.ship.phaser = true; const want = T.across(H1), day0 = g.day, jr0 = D.jumpRange(), r = goPhase();
			return {r, star: g.star.id, want: want.id, rift: !!g.star.rift, days: g.day - day0, msgs: g.msgs.map(m => m.text), jr0, jr1: D.jumpRange(), cruise: g.cruise.on, d: Math.hypot(...RiftGalaxy.toRift([H1.x, H1.y, H1.z]).map((v, i) => v - [g.star.x, g.star.y, g.star.z][i]))} });
		ok('2. with it, the wormhole says where it leads and takes the ship there: into the Rift, to the star at the matching place, in a day', A.r.charging && /leads into the Rift, to /.test(A.r.said) && A.rift && A.star == A.want && A.d < 4 && A.days == 1 && A.msgs.some(m => /^Through the wormhole, into the Rift: /.test(m)) && !A.cruise, A);
		ok('3. in the Rift the phaser carries a jump three times as far', Math.abs(A.jr1 / A.jr0 - 3) < 1e-6, [A.jr0, A.jr1]);
		/* a phase lane: from one black hole of the Rift to another */
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.arriveBy(R1); g.cruise.on = false; D.step(2); g.msgs.length = 0; D.plot(R2); const route = g.route && {by: g.route.by, kind: g.route.legs[0].kind, fuel: g.route.fuel, to: g.route.legs[0].star.id}, said = g.msgs.map(m => m.text).pop(), fuel0 = g.fuelU, day0 = g.day, r = goPhase();
			return {route, said, r, star: g.star.id, want: R2.id, rift: !!g.star.rift, bhHere: !!D.scene.bodies.find(x => x.bh), fuel: g.fuelU - fuel0, days: g.day - day0, msgs: g.msgs.map(m => m.text), left: g.route} });
		ok('4. at a black hole of the Rift, a route plotted to another within 60 pc is a phase lane: one phase, no fuel, and the ship says so', B.route && B.route.by == 'phase' && B.route.kind == 'phase' && B.route.fuel == 0 && B.route.to == B.want && /^Phase lane to /.test(B.said), B);
		ok('5. phasing takes the ship along it: to that black hole, still in the Rift, a day later, the tanks untouched', B.r.charging && /Along the phase lane to /.test(B.r.said) && B.star == B.want && B.rift && B.bhHere && B.fuel == 0 && B.days == 1 && B.msgs.some(m => /^Along the phase lane: /.test(m)) && !B.left, B);
		/* and home */
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, want = T.across(R2), r = goPhase(); return {r, star: g.star.id, want: want.id, rift: !!g.star.rift, d: Math.hypot(want.x - H2.x, want.y - H2.y, want.z - H2.z), msgs: g.msgs.map(m => m.text), jr: D.jumpRange()} });
		ok('6. with no lane plotted, that black hole leads home: to the star of the galaxy at the matching place (by the black hole it mirrors), and the jump range is the ship\'s own again', C.r.charging && /This wormhole leads home, to /.test(C.r.said) && !C.rift && C.star == C.want && C.d < 6 && C.msgs.some(m => /^Through the wormhole: /.test(m)) && Math.abs(C.jr - A.jr0) < A.jr0 * 0.2, C);
		/* the map */
		const M1 = await f.evaluate(() => { const D = RiftDebug; RiftTravel.lanes(); D.map.ready = true; D.openMap(); D.map.sel = H1; D.map.info = null; D.step(1); const a = D.map.info.planets; D.map.sel = R1; D.map.info = null; D.step(1); const b = D.map.info.planets, ph = D.map.phaser; D.closeMap(); return {a, b, ph} });
		ok('7. the map\'s card for a black hole names where its wormhole leads, and in the Rift the phase lanes too; with the phaser the map marks the black holes', /^A black hole: a wormhole into the Rift, to \S+, \d+ pc from its Maw, for a ship/.test(M1.a) && /^A black hole: a wormhole home, to .+, \d+ pc from the Maw; and a phase lane to any black hole of the Rift within 60 pc/.test(M1.b) && M1.ph === true, M1);
		ok('8. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
