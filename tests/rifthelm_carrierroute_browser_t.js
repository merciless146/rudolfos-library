/* Rifthelm: a fleet carrier's route of several jumps, and the power's notice on arrival, in the game, in Chromium (Playwright)
   (docs/plan-rifthelm-carriers.md, Part 4, items 2 and 5): "Move carrier here" on a star farther than one jump orders a route;
   the map draws it; aboard, the pilot is carried jump by jump; it is withdrawn from the map or the carrier's screen; a power the
   pilot is hostile to fines the carrier on arrival.
     node tests/rifthelm_carrierroute_browser_t.js [PORT]   (pictures in $SHOTS if set) */
const path = require('path');
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const X = await start(+(process.argv[2] || 9021)), {pg, f, errs} = X;
	const shot = async name => { if (process.env.SHOTS) await pg.screenshot({path: path.join(process.env.SHOTS, name + '.png')}) };
	try {
		await f.evaluate(() => { const D = RiftDebug, g = D.game, Gx = RiftGalaxy, K = RiftCarriers; g.cruise.on = false; g.throttle = 0;
			window.drawn = () => { const out = [], P0 = CanvasRenderingContext2D.prototype, f0 = P0.fillText; P0.fillText = function (t) { out.push(String(t)); return f0.apply(this, arguments) }; try { D.step(1) } finally { P0.fillText = f0 } return out };
			g.P.carrier = {name: 'Long Winter', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: g.port ? g.port.world : null}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {}, hold: {Fuel: 3000}, cost: {}, fuel: 0};
			D.carrierHere(); window.HOME = g.star;
			/* a star some three or four jumps off where it may park, with worlds */
			window.FAR = [120, 105, 135, 150].map(dx => Gx.starsNear(g.star.x + dx, g.star.y, g.star.z, 8).find(s => s.kind == 'star' && !K.stopWhy(g.P, s) && Gx.system(s).planets.length)).find(Boolean);
			window.said = () => g.msgs.map(m => m.text);
			window.aboard = () => { const cs = g.cs; D.s.p = V.add(cs.pos, V.add(V.mul(cs.at.up, 1500), V.mul(cs.at.fwd, -1500))); D.s.v = [0, 0, 0]; g.nav = cs; g.clearance = null; D.requestDock(); const pad = D.carrierPad(g.clearance.pad); D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 30)); D.s.v = V.mul(pad.up, -5); D.s.w = [0, 0, 0]; D.carrierStep(); return g.docked && g.aboard };
			/* the jump in hand goes now; the drive is rested now */
			window.jumpNow = () => { g.day = g.P.carrier.move.at - 30 / 86400; D.step(60) }; window.restNow = () => { g.day = Math.max(g.day, g.P.carrier.ready) + 1 / 86400; D.step(3) };
			D.openMap() });
		for (let i = 0; i < 50 && !(await f.evaluate(() => RiftDebug.map.ready)); i++) await sleep(100);
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; D.map.sel = FAR; D.map.info = null; D.step(1); const btn = (D.map.buttons || []).find(b => b.act == 'carrier'); g.msgs.length = 0;
			const plan = RiftCarriers.planRoute(g.P, FAR, g.day); D.carrierOrder(FAR); const text = said().slice(-1)[0], mv = c.move && Object.assign({}, c.move), route = c.route && JSON.parse(JSON.stringify(c.route));
			D.map.D = 220; D.map.focus = [(g.star.x + FAR.x) / 2, (g.star.y + FAR.y) / 2, (g.star.z + FAR.z) / 2]; D.step(1); const at = D.map.carrierAt && JSON.parse(JSON.stringify(D.map.carrierAt)), btn2 = (D.map.buttons || []).find(b => b.act == 'carrier');
			const hit = at && at.to && (D.map.hits || []).find(h => h.kind == 'star' && Math.hypot(h.x - at.to.x, h.y - at.to.y) < 1);
			D.map.sel = g.star; D.map.info = null; const here = drawn().filter(t => /carrier/i.test(t));
			return {far: FAR && {name: FAR.name, shown: RiftSectors.show(FAR.name), d: Math.hypot(FAR.x - g.star.x, FAR.y - g.star.y, FAR.z - g.star.z)}, btn: btn && btn.label, text, jumps: plan.legs && plan.legs.length, fuel: plan.fuel, mv, route, at, btn2: btn2 && btn2.label, hit: hit && hit.s.id == FAR.id, here, fuelLeft: c.hold.Fuel, w: innerWidth, h: innerHeight} });
		await shot('route-map');
		const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		ok('1. the star map offers "Move carrier here" for a star several jumps off, and it is ordered as a route: the ship is told how many jumps, how far, the Fuel in all, the first stop and its hour, and the hour it is there', A.far && A.far.d > 80 && A.btn == 'Move carrier here' && A.jumps >= 3 && new RegExp('^Long Winter: a route of ' + A.jumps + ' jumps to ' + esc(A.far.shown) + ' \\(\\d+\\.\\d pc, ' + A.fuel.toLocaleString('en') + ' t of Fuel in all\\)\\. Making ready for the first, to .+: it jumps at Day \\d+ · \\d\\d:\\d\\d, and is at ' + esc(A.far.shown) + ' by Day \\d+ · \\d\\d:\\d\\d\\. Be aboard to go with it\\.$').test(A.text), A);
		ok('2. the first jump is in hand with its own Fuel set aside, and the stops after it are kept, the end last', A.mv && A.route && A.route.stops.length == A.jumps - 1 && A.route.stops[A.route.stops.length - 1].name == A.far.name && A.fuelLeft == 3000 - A.mv.fuel && A.mv.fuel < A.fuel, A);
		ok('3. the map draws the route: the stops joined from the carrier\'s mark to a hollow mark at its end, which picks that star; the end\'s card withdraws the order, and its own star says it is under orders', A.at && A.at.stops == A.jumps - 1 && A.at.to && A.at.next && A.at.to.x > 0 && A.at.to.x < A.w && A.at.to.y > 0 && A.at.to.y < A.h && Math.hypot(A.at.to.x - A.at.x, A.at.to.y - A.at.y) > 40 && A.hit && A.btn2 == 'Withdraw the carrier\'s order' && A.here.includes('Your carrier Long Winter is parked here, under orders'), A);
		/* aboard: the carrier's screen says the route, and the pilot is carried jump by jump */
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.closeMap(); D.step(1); const on = aboard(); return {on, move: (document.getElementById('crMove') || {}).textContent, cancel: !!document.querySelector('#port [data-act="crcancel"]')} });
		await sleep(300);
		ok('4. aboard, its screen says the jump in hand, how many follow and where the route ends', B.on && new RegExp('^Under orders: it jumps to .+ at day .+ \\(\\d+ t of Fuel set aside\\)\\. Then ' + (A.jumps - 1) + ' more jumps to ' + esc(A.far.name) + ', each when its drive has rested\\. Stay aboard to go with it\\.$').test(B.move) && B.cancel, B);
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier, first = c.move.star, second = c.route.stops[0].name; g.msgs.length = 0; jumpNow();
			const s1 = said(), there = g.star.id == first, docked = g.docked && g.aboard, move1 = (document.getElementById('crMove') || {}).textContent, world = c.at.world, blocked = RiftCarriers.canMove(g.P, HOME, g.day).why;
			g.msgs.length = 0; restNow(); const s2 = said(), move2 = (document.getElementById('crMove') || {}).textContent;
			return {there, docked, s1, move1, world, blocked, s2, move2, second, secondShown: RiftSectors.show(second), next: c.move && c.move.name, left: c.route ? c.route.stops.length : 0} });
		ok('5. at its hour it jumps to the first stop with the pilot aboard, and parks by the star there; its screen says it is on a route, resting, and what comes next; it takes no other order meanwhile', C.there && C.docked && C.s1.some(t => /^Long Winter has jumped to .+, and you with it\.$/.test(t)) && C.world == null && new RegExp('^On a route to ' + esc(A.far.name) + ': ' + (A.jumps - 1) + ' more jumps?\\. Its drive rests until day .+, then it makes ready for ' + esc(C.second) + '\\. Stay aboard to go with it\\.$').test(C.move1) && /is on its way to /.test(C.blocked), C);
		ok('6. its drive rested, the next jump is ordered by itself, and the ship and the screen say so', C.next == C.second && C.left == A.jumps - 2 && C.s2.some(t => t.startsWith('Long Winter: making ready for the next jump, to ' + C.secondShown + (C.left ? ' (' + C.left + ' more to ' + A.far.shown + ')' : ', the end of its route') + '. It jumps at ')) && /^Under orders: it jumps to /.test(C.move2), C);
		const E = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier, all = []; let n = 0;
			while (c.move && n++ < 20) { g.msgs.length = 0; jumpNow(); all.push(...said()); if (c.route) { g.msgs.length = 0; restNow(); all.push(...said()) } }
			D.openMap(); const K = D.map.carrier, at = K && {at: K.at == FAR.id, move: K.move, route: K.route, routeTo: K.routeTo}; D.closeMap(); D.step(1);   /* (what the map is told: it is not drawn over the carrier's screen) */
			return {star: g.star.id == FAR.id, at: c.at.star == FAR.id, world: c.at.world, docked: g.docked && g.aboard, route: !!c.route, move: !!c.move, all, mark: at, screen: (document.getElementById('crMove') || {}).textContent, fuel: c.hold.Fuel, cs: !!g.cs} });
		ok('7. so on to the end: it is at the star asked for, by a world there, the pilot still aboard; the last jump was told as the end of its route; no orders are left, and the map is told it is there with nothing ahead', E.star && E.at && !!E.world && E.docked && E.cs && !E.route && !E.move && E.all.some(t => /, the end of its route\. It jumps at /.test(t)) && E.mark && E.mark.at && E.mark.move == null && E.mark.route == null && E.mark.routeTo == null && /^No orders\./.test(E.screen) && E.fuel >= 3000 - A.fuel && E.fuel < 3000, E);
		/* withdrawn from the map at the route's end; then again from the carrier's screen at a stop */
		const W = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; c.ready = 0; const fuel0 = c.hold.Fuel; g.msgs.length = 0; D.carrierOrder(HOME); const had = !!c.route && !!c.move, s1 = said().slice(-1)[0]; g.msgs.length = 0; D.carrierOrder(HOME); const s2 = said().slice(-1)[0], gone = !c.route && !c.move, back = c.hold.Fuel == fuel0;
			D.carrierOrder(HOME); g.msgs.length = 0; jumpNow(); const mid = !!c.route && !c.move, stop = c.at.star; window.W_STOP = {id: c.at.star, p: c.at.p.slice()}; RiftPort.refresh(); return {had, s1, s2, gone, back, mid, stop, home: HOME.name, btn: !!document.querySelector('#port [data-act="crcancel"]')} });
		await f.click('#port [data-act="crcancel"]'); await sleep(200);
		const W2 = await f.evaluate(() => { const g = RiftDebug.game, c = g.P.carrier; return {route: !!c.route, move: !!c.move, at: c.at.star, said: said().slice(-1)[0], screen: (document.getElementById('crMove') || {}).textContent} });
		ok('8. the same button on the star a route ends at withdraws the whole route, the jump\'s Fuel back in the hold', W.had && /^Long Winter: a route of \d+ jumps to /.test(W.s1) && W.s2 == 'Long Winter: the order to ' + W.home + ' is withdrawn, and its route with it. Its Fuel is back in the hold.' && W.gone && W.back, W);
		ok('9. at a stop between two jumps, "Withdraw the order" on its screen gives the route up: it stays where it is, with no orders', W.mid && W.btn && !W2.route && !W2.move && W2.at == W.stop && W2.said == 'The order to ' + W.home + ' is withdrawn, and its route with it: its Fuel is back in the hold.' && /^No orders\./.test(W2.screen), {W, W2});
		/* the power's notice: a jump into the space of a power the pilot is hostile to */
		const N = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier, Gx = RiftGalaxy, Fx = RiftFactions; c.ready = 0;
			const X0 = Gx.starsNear(c.at.p[0], c.at.p[1], c.at.p[2], 39).find(s => { if (s.kind != 'star' || s.id == c.at.star || RiftCarriers.stopWhy(g.P, s)) return false; const cl = Fx.claimAt([s.x, s.y, s.z]); return cl.owner && !cl.contested && !Fx.majors().some(m => m.star.id == s.id) });
			if (!X0) return {none: true}; const owner = Fx.claimAt([X0.x, X0.y, X0.z]).owner, m = Fx.byId(owner), code = m.currency.code;
			g.P.rep[owner] = 0; g.msgs.length = 0; D.carrierOrder(X0); jumpNow(); const s1 = said(), b1 = (g.P.bounties || {})[code] || 0;
			/* back, and in again as a pilot it holds hostile */
			c.ready = 0; const back = Gx.lookup(W_STOP.id, W_STOP.p); D.carrierOrder(back); jumpNow(); c.ready = 0; g.P.rep[owner] = -600; g.msgs.length = 0; D.carrierOrder(X0); jumpNow(); const s2 = said(), b2 = (g.P.bounties || {})[code] || 0;
			return {name: m.name, code, s1, b1, s2, b2, want: Math.round(50000 * RiftEconomy.rate(code, g.day)), at: c.at.star == X0.id} }).catch(e => ({threw: String(e)}));
		ok('10. arrived in a power\'s space it is noted and not fined; arrived again as a pilot that power holds hostile, the carrier is fined 50,000 SU in its coin, owed there as a bounty is, and the ship is told', N.none || (N.at && N.s1.some(t => t == N.name + ' notes Long Winter\'s arrival in its space.' || t == N.name + ' welcomes Long Winter to its space.') && N.b1 == 0 && N.s2.some(t => t.startsWith(N.name + ' has marked Long Winter in its space: the carrier of a pilot it holds hostile is fined ') && t.endsWith(' ' + N.code + ', owed at its ports.')) && Math.abs(N.b2 - N.want) <= 1), N);
		ok('11. no errors', errs.length == 0, errs);
	} catch (e) { ok('(threw) ' + (e.stack || e), false) }
	await X.close(); done();
})();
