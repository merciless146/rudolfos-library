/* Rifthelm 0.9.101 in Chromium (Playwright): the flight panel's row of states inside its box, and the autopilot and the
   port's traffic keeping clear of each other at the mouth.
     node tests/rifthelm_lanes_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8785)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		/* beside the home port, mass locked, the autopilot flying a docking: the row the owner photographed, and a longer one */
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, st = D.scene.station; D.ship.autopilot = true; D.s.p = RiftScene.toWorldPt(st, [0, 0, st.def.dock.z + 2500]); D.s.v = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(st.axis, -1), st.y);
			g.frozen = true; D.step(2, true); D.requestDock(); D.step(2, true); D.requestDock(); D.step(3, true);
			const row = () => Object.assign({}, g.hudData.chipRow, {scope: g.hudData.target && g.hudData.target.scopeAt}), a = row(); g.gear = true; g.lights = true; D.step(2, true); const b = row(); g.gear = false; g.lights = false;
			return {ap: !!g.ap, cl: g.clearance && g.clearance.pad, a, b, said: g.msgs.slice(-3).map(m => m.text)} });
		await shot('row');
		const inside = r => r && r.x1 <= r.max + 0.5 && r.n >= 4;
		ok('1. the autopilot is flying the docking, with a clearance', A.ap && A.cl, A.said);
		ok('2. the row of states ends inside its panel, left of the throttle bar, and well short of the target display', inside(A.a) && (!A.a.scope || A.a.x1 < A.a.scope.x - A.a.scope.r), A.a);
		ok('3. with the gear down and the lights on as well it still does', inside(A.b) && A.b.of >= A.a.of + 2, A.b);
		/* a large ship coming in on autopilot, and a large one sent out: at the drydock, where the Large ships dock (2026-12-25) */
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, st = D.drydock, Dk = st.def.dock; D.useShip('leviathan'); D.ship.autopilot = true; g.npcs.length = 0;
			D.s.p = RiftScene.toWorldPt(st, [0, 0, Dk.z + 2600]); D.s.v = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(st.axis, -1), st.y); D.s.radius = D.ship.length / 2;
			g.clearance = null; g.ap = null; D.step(2, false); D.requestDock(); D.step(2, false); if (!g.ap) D.requestDock(); D.step(30, false);
			D.trafficEvent('drydock', {k: 'npcOut', pad: 1, size: 'XL'}); const n = g.npcs.find(x => x.traffic), born = !!n; let sep = 1e9, held = 0, t = 0, nOut = false;
			for (; t < 60 * 240 && !g.docked; t++) { D.step(1, false); if (g.ap && g.ap.stage == 'hold') held++; if (n && !n.gone) sep = Math.min(sep, V.len(V.sub(n.s.p, D.s.p)) - n.s.radius - D.s.radius); else nOut = true }
			return {born, hullK: g.pcs.hull / g.pcs.hullMax, sep: Math.round(sep), held: Math.round(held / 60), docked: g.docked, secs: Math.round(t / 60), nOut, hull: n && n.ship.size, said: g.msgs.map(m => m.text).filter(x => /holding for traffic|Collision/.test(x)), lane: RiftAutopilot.laneOf(st, D.ship.length / 2, 1)} });
		ok('4. at the drydock, an X-Large ship on autopilot meets an X-Large one leaving (hulls too wide to pass in the mouth): it waits to one side ("holding for traffic leaving"), their hulls never touch, and it docks after', B.born && B.hullK > 0.999 && B.sep > -150 && B.held >= 2 && B.docked && B.said.some(x => /holding for traffic leaving/.test(x)) && !B.said.some(x => /Collision/.test(x)), B);
		/* launched again and back in the last of the run in: the port sends none out to meet it */
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game; const st = D.drydock, Dk = st.def.dock; return new Promise(res => { g.frozen = false; document.querySelector('#port [data-screen="launch"]').click(); setTimeout(() => { document.querySelector('#port [data-act="launch"]').click(); setTimeout(() => {
			g.frozen = true; const L0 = RiftScene.toLocal(st, D.s.p), lane = RiftAutopilot.laneOf(st, D.ship.length / 2, -1); g.npcs.length = 0;
			D.s.p = RiftScene.toWorldPt(st, [0, 0, Dk.z + 180]); D.s.v = V.mul(st.axis, -30); D.s.q = RiftScene.lookRotation(V.mul(st.axis, -1), st.y);
			D.trafficEvent('drydock', {k: 'npcOut', pad: 1, size: 'XL'}); const close = g.npcs.filter(x => x.traffic).length;
			D.s.p = RiftScene.toWorldPt(st, [3000, 0, Dk.z + 3000]); D.s.v = [0, 0, 0]; D.trafficEvent('drydock', {k: 'npcOut', pad: 1, size: 'XL'}); const far = g.npcs.filter(x => x.traffic).length;
			res({launchedAt: [Math.round(L0[0]), Math.round(L0[1])], lane, close, far}) }, 500) }, 250) }) });
		ok('5. the drydock sends no X-Large ship out while one is in the last of its run in; with the way clear it does', C.close == 0 && C.far == 1, C);
		ok('6. a launch puts the ship in the lane of those going out (a wide hull: the middle)', Math.abs(C.launchedAt[0] - C.lane) < 3 && Math.abs(C.launchedAt[1]) < 3, C);
		/* a small ship in, a small one out: no waiting */
		const E = await f.evaluate(() => { const D = RiftDebug, g = D.game, st = D.scene.station, Dk = st.def.dock; D.useShip('wren'); D.ship.autopilot = true; g.npcs.length = 0; D.s.radius = D.ship.length / 2;
			D.s.p = RiftScene.toWorldPt(st, [0, 0, Dk.z + 1500]); D.s.v = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(st.axis, -1), st.y); g.clearance = null; g.ap = null; D.step(2, false); D.requestDock(); D.step(2, false); if (!g.ap) D.requestDock(); D.step(20, false);
			D.trafficEvent(g.port.id, {k: 'npcOut', pad: 2, size: 'S'}); const n = g.npcs.find(x => x.traffic); let sep = 1e9, held = 0, t = 0, side = null;
			for (; t < 60 * 200 && !g.docked; t++) { D.step(1, false); if (g.ap && g.ap.stage == 'hold') held++; if (n && !n.gone) { const d = V.len(V.sub(n.s.p, D.s.p)) - n.s.radius - D.s.radius; if (d < sep) { sep = d; side = [RiftScene.toLocal(st, D.s.p)[0], RiftScene.toLocal(st, n.s.p)[0]].map(Math.round) } } }
			return {born: !!n, sep: Math.round(sep), held, docked: g.docked, side, said: g.msgs.map(m => m.text).filter(x => /Collision/.test(x))} });
		ok('7. a small ship on autopilot and a small one leaving pass in their lanes, on opposite sides of the mouth, without waiting', E.born && E.docked && E.held == 0 && E.sep > 5 && E.side && E.side[0] > 10 && E.side[1] < -10 && !E.said.length, E);
		ok('8. no errors in the page', errs.length == 0, errs);
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
