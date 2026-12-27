/* Rifthelm: the carrier's short move within its system, in the game (the carriers plan, Part 4, item 1; the owner, 2026-12-26,
   "Moves within a system"), in Chromium (Playwright): the orrery has "Move carrier here" for a pilot with a carrier; a world picked
   there, it makes ready two hours and is by that world, with no Fuel; flying, the pilot is told; aboard, they go with it and its
   screen says so; the same button withdraws the order; a belt is refused; no errors.
     node tests/rifthelm_carrierlocal_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8996)), {pg, f, errs} = G, dir = process.argv[3];
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, m = D.map, m0 = m; g.cruise.on = false; g.throttle = 0; RiftTravel.lanes(); m.ready = true;
			D.openMap(); m0.setTab('orrery'); D.step(1); const none = (m.buttons || []).some(b => b.act == 'ocarrier'); D.closeMap();
			const home = g.port && g.port.world || D.scene.bodies.find(b => b.kind == 'planet').name;
			g.P.carrier = {name: 'Long Winter', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: home}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {}, hold: {Iron: 5000}, cost: {}, fuel: 0};
			D.enterStar(g.star); g.cruise.on = false; D.step(2); g.msgs.length = 0; D.openMap(); m0.setTab('orrery'); D.step(1);
			const btn = (m.buttons || []).find(b => b.act == 'ocarrier'), o = m.orrery, hits = o.hits.filter(h => h.o), worlds = hits.filter(h => h.o.kind == 'planet' && h.o.name != home), belt = hits.find(h => h.o.kind == 'belt');
			o.sel = null; D.mapAct('ocarrier'); const noPick = g.msgs.slice(-1)[0].text; let beltSaid = null; if (belt) { o.sel = belt.o; D.mapAct('ocarrier'); beltSaid = g.msgs.slice(-1)[0].text }
			window.HOMEW = home; window.TOW = worlds[0].o.name; o.sel = worlds[0].o; const act = m.down({x: btn.x + btn.w / 2, y: btn.y + btn.h / 2}); D.mapAct(act); const said = g.msgs.slice(-1)[0].text, mv = g.P.carrier.move && Object.assign({}, g.P.carrier.move); D.step(1);
			return {none, btn: btn && btn.label, act, noPick, beltSaid, hasBelt: !!belt, said, mv, to: TOW, hold: Object.assign({}, g.P.carrier.hold), day: g.day, has: !!g.cs, kinds: hits.map(h => h.o.kind).join()} });
		if (dir) await pg.screenshot({path: dir + '/1-orrery-move-carrier.png'});
		ok('1. the orrery has "Move carrier here" for a pilot with a carrier, and not for one without', !A.none && A.btn == 'Move carrier here' && A.act == 'ocarrier' && A.has, A);
		ok('2. with nothing picked it asks for a body; a belt is refused (it parks by a world, a moon or the star)', /Pick a body in the orrery first/.test(A.noPick) && (!A.hasBelt || /parks by a world, a moon or the star/.test(A.beltSaid)), A);
		ok('3. a world picked: ordered as a short move, told where and the hour it goes (two hours on), with no Fuel taken from its hold', new RegExp('^Long Winter: making ready to move to ' + A.to.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\. It goes at Day \\d+ · \\d\\d:\\d\\d\\. Be aboard to go with it\\.$').test(A.said) && A.mv && A.mv.local === true && A.mv.world == A.to && A.mv.fuel === 0 && Math.abs(A.mv.at - (A.day + 2 / 24)) < 0.001 && A.hold.Iron == 5000 && A.hold.Fuel === undefined, A);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, m = D.map, c = g.P.carrier, o = m.orrery; o.sel = o.hits.find(h => h.o && h.o.name == TOW).o; D.mapAct('ocarrier'); const cancelled = g.msgs.slice(-1)[0].text, gone = !c.move;
			D.mapAct('ocarrier'); const again = !!c.move; D.closeMap(); D.step(1); const V = RiftScene.v, w0 = D.scene.bodies.find(b => b.name == HOMEW), before = V.len(V.sub(g.cs.pos, w0.pos)) / w0.radius;
			g.day = c.move.at - 90 / 86400; g.msgs.length = 0; D.step(30); const still = c.at.world == HOMEW; D.step(90);
			const w1 = D.scene.bodies.find(b => b.name == TOW); return {cancelled, gone, again, before, still, world: c.at.world, star: c.at.star == g.star.id, radii: g.cs ? V.len(V.sub(g.cs.pos, w1.pos)) / w1.radius : null, move: !!c.move, said: g.msgs.map(x => x.text).filter(x => /Long Winter/.test(x)), nav: D.navList().includes(g.cs), ready: c.ready - g.day} });
		ok('4. the same button with the same world picked withdraws the order, and gives it again', /the order to move to .+ is withdrawn\.$/.test(B.cancelled) && B.gone && B.again, B);
		ok('5. two hours on it has moved: by the world picked (5 radii from it), in the same system, a navigation target there; the pilot, flying elsewhere, is told; it rests an hour', Math.abs(B.before - 5) < 0.01 && B.still && B.world == A.to && B.star && Math.abs(B.radii - 5) < 0.01 && !B.move && B.nav && B.said.some(x => /has moved to .+\.$/.test(x)) && B.ready > 0 && B.ready < 1.01 / 24, B);
		/* aboard it when it moves: back to the first world */
		const E1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, cs = g.cs, c = g.P.carrier; g.day = Math.max(g.day, c.ready + 0.01); D.useShip('seeker'); D.s.p = V.add(cs.pos, V.mul(cs.at.up, 2500)); D.s.v = [0, 0, 0]; g.msgs.length = 0; D.requestDock(); const pad = D.carrierPad(g.clearance.pad);
			D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 25)); D.s.v = V.mul(pad.up, -4); g.frozen = false; D.carrierStep(); const aboard = g.docked && g.aboard, m0 = D.map;
			D.openMap(); m0.setTab('orrery'); D.step(1); const o = D.map.orrery; o.sel = o.hits.find(h => h.o && h.o.name == HOMEW).o; D.mapAct('ocarrier'); const said = g.msgs.slice(-1)[0].text; D.closeMap(); return {aboard, said, at: c.move && c.move.at} });
		await sleep(400);
		const E2 = await f.evaluate(() => ({orders: (document.getElementById('crMove') || {}).textContent, cancel: !!document.querySelector('#port [data-act="crcancel"]')}));
		if (dir) await pg.screenshot({path: dir + '/2-carrier-screen-short-move.png'});
		const F2 = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier, V = RiftScene.v; g.frozen = true; g.day = c.move.at - 30 / 86400; g.msgs.length = 0; D.step(120); const w = D.scene.bodies.find(b => b.name == HOMEW);
			return {docked: g.docked, aboard: g.aboard, world: c.at.world, home: HOMEW, near: V.len(V.sub(D.s.p, g.cs.pos)), radii: V.len(V.sub(g.cs.pos, w.pos)) / w.radius, open: !document.getElementById('port').hidden, orders: (document.getElementById('crMove') || {}).textContent, said: g.msgs.map(m => m.text).filter(m => /Long Winter/.test(m))} });
		ok('6. docked aboard, its screen shows the short move ("no Fuel") and a way to withdraw it; at its hour the pilot goes with it: still aboard, by the other world, the screen open and back to "No orders"', E1.aboard && /making ready to move to/.test(E1.said) && /Under orders: it moves to .+ \(a short move: no Fuel\)\. Stay aboard/.test(E2.orders || '') && E2.cancel
			&& F2.docked && F2.aboard && F2.world == F2.home && F2.near < 1000 && Math.abs(F2.radii - 5) < 0.01 && F2.open && /^No orders\./.test(F2.orders || '') && F2.said.some(m => /has moved to .+, and you with it\./.test(m)), {E1, E2, F2});
		ok('7. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
