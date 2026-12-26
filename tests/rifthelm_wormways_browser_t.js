/* Rifthelm, the Rift as a way across (plan Part 10; the owner, 2026-12-26), in Chromium (Playwright): a black hole of the galaxy
   leads to the matching star of the Rift; there the phaser triples the jump range; a phase lane from one black hole of the Rift
   to another; a black hole of the Rift leads home to the matching place; the map's card says where; no errors.
     node tests/rifthelm_wormways_browser_t.js [PORT] [DIR for pictures] */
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
		ok('2. with it, the wormhole says where it leads and takes the ship there: into the Rift, to the star at the matching place, in two hours of the clock', A.r.charging && /leads into the Rift, to /.test(A.r.said) && A.rift && A.star == A.want && A.d < 4 && Math.abs(A.days - 2 / 24) < 0.012 && A.msgs.some(m => /^Through the wormhole, into the Rift: /.test(m)) && !A.cruise, A);
		ok('3. in the Rift the phaser carries a jump three times as far', Math.abs(A.jr1 / A.jr0 - 3) < 1e-6, [A.jr0, A.jr1]);
		/* a phase lane: from one black hole of the Rift to another */
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.arriveBy(R1); g.cruise.on = false; D.step(2); g.msgs.length = 0; D.plot(R2); const route = g.route && {by: g.route.by, kind: g.route.legs[0].kind, fuel: g.route.fuel, to: g.route.legs[0].star.id}, said = g.msgs.map(m => m.text).pop(), fuel0 = g.fuelU, day0 = g.day, r = goPhase();
			return {route, said, r, star: g.star.id, want: R2.id, rift: !!g.star.rift, bhHere: !!D.scene.bodies.find(x => x.bh), fuel: g.fuelU - fuel0, days: g.day - day0, msgs: g.msgs.map(m => m.text), left: g.route} });
		ok('4. at a black hole of the Rift, a route plotted to another within 60 pc is a phase lane: one phase, no fuel, and the ship says so', B.route && B.route.by == 'phase' && B.route.kind == 'phase' && B.route.fuel == 0 && B.route.to == B.want && /^Phase lane to /.test(B.said), B);
		ok('5. phasing takes the ship along it: to that black hole, still in the Rift, two hours later, the tanks untouched', B.r.charging && /Along the phase lane to /.test(B.r.said) && B.star == B.want && B.rift && B.bhHere && B.fuel == 0 && Math.abs(B.days - 2 / 24) < 0.012 && B.msgs.some(m => /^Along the phase lane: /.test(m)) && !B.left, B);
		/* and home */
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, want = T.across(R2), r = goPhase(); return {r, star: g.star.id, want: want.id, rift: !!g.star.rift, d: Math.hypot(want.x - H2.x, want.y - H2.y, want.z - H2.z), msgs: g.msgs.map(m => m.text), jr: D.jumpRange()} });
		ok('6. with no lane plotted, that black hole leads home: to the star of the galaxy at the matching place (by the black hole it mirrors), and the jump range is the ship\'s own again', C.r.charging && /This wormhole leads home, to /.test(C.r.said) && !C.rift && C.star == C.want && C.d < 6 && C.msgs.some(m => /^Through the wormhole: /.test(m)) && Math.abs(C.jr - A.jr0) < A.jr0 * 0.2, C);
		/* the map */
		const M1 = await f.evaluate(() => { const D = RiftDebug; RiftTravel.lanes(); D.map.ready = true; D.openMap(); D.map.sel = H1; D.map.info = null; D.step(1); const a = D.map.info.planets; D.map.sel = R1; D.map.info = null; D.step(1); const b = D.map.info.planets, ph = D.map.phaser; D.closeMap(); return {a, b, ph} });
		ok('7. the map\'s card for a black hole names where its wormhole leads, and in the Rift the phase lanes too; with the phaser the map marks the black holes', /^A black hole: a wormhole into the Rift, to \S+, \d+ pc from its Maw, for a ship/.test(M1.a) && /^A black hole: a wormhole home, to .+, \d+ pc from the Maw; and a phase lane to any black hole of the Rift within 60 pc/.test(M1.b) && M1.ph === true, M1);
		/* (plan Part 10, item 4) a route through the Rift: plotted, drawn, and flown to its end */
		const Rt = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, F = RiftFactions, ms = F.majors(), A = ms[0].star; const far = [-A.x - 110 * Math.sign(A.x || 1), -A.y - 60, 0], B = RiftGalaxy.starsNear(far[0], far[1], far[2], 12).filter(x => x.kind == 'star').sort((p, q) => (p.id < q.id ? -1 : 1))[0], fd = T.dist([A.x, A.y, A.z], [B.x, B.y, B.z]);   /* (a star far across the galaxy) */
			D.useShip('seeker'); g.fuelU = D.ship.cells; D.arriveBy(A); g.cruise.on = false; D.step(2); const jr = D.jumpRange(); const sum = () => g.route && {via: g.route.via || null, n: g.route.legs.length, kinds: g.route.legs.map(l => l.kind[0] + (l.rift ? 'r' : '')).join('')}, last = () => g.msgs.map(m => m.text).pop();
			D.ship.phaser = false; g.msgs.length = 0; D.plot(B); const plain = sum();
			D.ship.phaser = true; g.settings.controls.routeRift = false; D.plot(B); const off = sum();
			g.settings.controls.routeRift = true; g.msgs.length = 0; D.plot(B); const via = sum(), said = last(); window.DEST = B;
			D.openMap(); D.step(2); const drawn = !!g.mapOpen; D.closeMap(); D.step(1);
			return {plain, off, via, said, drawn, fd, jr} });
		ok('9. a long route: without the phaser, or with routes through the Rift switched off in the settings, it keeps to the galaxy; with the phaser it goes through the Rift in fewer legs, and the ship says so', Rt.plain && !Rt.plain.via && Rt.off && !Rt.off.via && Rt.off.n == Rt.plain.n && Rt.via && Rt.via.via == 'rift' && Rt.via.n < Rt.plain.n && /c/.test(Rt.via.kinds) && /^Route to .+ through the Rift \(fewest jumps\): \d+ legs \(\d+ jumps, 2 crossings/.test(Rt.said) && Rt.drawn, Rt);
		if (process.argv[3]) { await f.evaluate(() => { RiftDebug.openMap(); RiftDebug.map.D = 420; RiftDebug.step(3) }); await pg.screenshot({path: process.argv[3] + '/rift-route-map.png'}); await f.evaluate(() => { RiftDebug.closeMap(); RiftDebug.step(1) }) }
		const Fl = await f.evaluate(() => { const D = RiftDebug, g = D.game, log = [], seen = []; let guard = 0;
			while (g.route && g.route.legs.length && guard++ < 60) { const l = g.route.legs[0], n0 = g.route.legs.length, was = g.star.id;
				if (l.kind == 'jump') { D.arriveBy(l.star); g.cruise.on = false; D.step(2) } else { const r = goPhase(); if (!r.charging) { log.push('not charging: ' + r.said); break } }
				seen.push(l.kind[0] + (g.star.rift ? 'r' : '')); if (g.star.id != l.star.id) { log.push('at ' + g.star.id + ' not ' + l.star.id); break } if (g.route && g.route.legs.length != n0 - 1) { log.push('route not advanced'); break } }
			D.openMap(); D.step(2); D.closeMap(); D.step(1);
			return {log, seen: seen.join(' '), at: g.star.id, want: DEST.id, rift: !!g.star.rift, route: !!g.route, said: g.msgs.map(m => m.text).filter(m => /Route complete|^Next: /.test(m)).slice(-3)} });
		ok('10. flown: each jump, crossing and phase in turn, the route standing through both crossings ("Next: ... (across, at the black hole here)"), into the Rift and out, to the target: "Route complete"', !Fl.log.length && Fl.at == Fl.want && !Fl.rift && !Fl.route && /r/.test(Fl.seen) && Fl.said.some(m => /Route complete/.test(m)), Fl);
		ok('11. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
