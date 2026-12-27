/* Rifthelm: a pilot's own fleet carrier moved within a system, from the orrery, in Chromium (Playwright):
   docs/plan-rifthelm-carriers.md, Part 4, item 1 ("Moves within a system").
     node tests/rifthelm_carriershift_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8999)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		/* a carrier parked by the port's world, no Fuel aboard; the orrery open on this system, another world picked */
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.cruise.on = false; g.throttle = 0; window.V = RiftScene.v;
			g.P.carrier = {name: 'Long Winter', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: g.port ? g.port.world : null}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {}, hold: {Iron: 50}, cost: {}, fuel: 0};
			D.enterStar(g.star); g.cruise.on = false; D.step(2); g.msgs.length = 0; D.openMap(); D.map.setTab('orrery'); D.step(1);
			const O = D.map.orrery, list = O.order(), w0 = g.P.carrier.at.world, here = list.find(o => o.name == w0), other = list.find(o => o.kind == 'planet' && o.name != w0), belt = list.find(o => o.kind == 'belt');
			window.W0 = w0; window.W1 = other.name; window.pickBody = n => { O.sel = O.order().find(o => o.name == n) || null; D.step(1); return (D.map.buttons || []).find(b => b.act == 'shift') || null };
			const sys = O.describe(null).map(l => l.t); O.sel = here; D.step(1); const bHere = (D.map.buttons || []).find(b => b.act == 'shift'), dHere = O.describe().map(l => l.t), own0 = O.own && Object.assign({}, O.own);
			let bBelt = null; if (belt) { O.sel = belt; D.step(1); bBelt = (D.map.buttons || []).find(b => b.act == 'shift') || null }
			const b = pickBody(W1), c = D.toClient(b.x + b.w / 2, b.y + b.h / 2);
			return {w0, w1: W1, sys, bHere: !!bHere, dHere, own0, belt: !!belt, bBelt: !!bBelt, label: b && b.label, act: O.carrierAct(), at: c, bodies: list.length} });
		ok('1. the orrery of the system it is in says where the carrier is ("Your carrier: Long Winter, by …") and marks it there', A.sys.includes('Your carrier: Long Winter, by ' + A.w0) && A.own0 && A.own0.world == A.w0, A);
		ok('2. picking the body it is parked by says so and offers no move; a belt offers none either', !A.bHere && A.dHere.includes('Your carrier Long Winter is parked here') && !A.bBelt, A.dHere);
		ok('3. picking another body offers "Move carrier here"', A.label == 'Move carrier here' && A.act == 'move', A);
		await shot('shift-orrery');
		/* the button, with the mouse: no Fuel aboard */
		await pg.mouse.click(A.at.x, A.at.y); await sleep(150);
		const B0 = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(1); return {said: g.msgs.slice(-1)[0].text, move: !!g.P.carrier.move} });
		ok('4. pressed with no Fuel in its hold: refused, saying what the move burns', !B0.move && /^The move burns 5 t of Fuel from its hold \(0 t aboard\)\.$/.test(B0.said), B0);
		await f.evaluate(() => { RiftDebug.game.P.carrier.hold.Fuel = 30; RiftDebug.game.msgs.length = 0 });
		await pg.mouse.click(A.at.x, A.at.y); await sleep(150);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier, O = D.map.orrery; D.step(1); const b = (D.map.buttons || []).find(x => x.act == 'shift');
			return {said: g.msgs.slice(-1)[0].text, mv: c.move && Object.assign({}, c.move), fuel: c.hold.Fuel, day: g.day, label: b && b.label, line: O.describe().map(l => l.t), own: O.own && Object.assign({}, O.own), galaxy: (() => { D.map.setTab('galaxy'); D.map.sel = g.star; D.map.info = null; D.step(1); const x = (D.map.buttons || []).some(b => b.act == 'carrier'); D.map.setTab('orrery'); pickBody(W1); return x })()} });
		ok('5. with Fuel aboard it is ordered: the ship is told where, the Fuel and the hour (two hours on); the Fuel is set aside; the record is a move within the system', B.said.startsWith('Long Winter: making ready to move to ' + A.w1 + ' (5 t of Fuel). It moves at Day ') && /Be aboard to go with it\.$/.test(B.said) && B.mv && B.mv.local === true && B.mv.world == A.w1 && B.fuel == 25 && Math.abs(B.mv.at - B.day - 2 / 24) < 1e-3, B);
		ok('6. the orrery now marks where it is bound, says so at that body, and the same button withdraws the order; the star map offers no jump from its own system', B.label == 'Withdraw the carrier\'s order' && B.line.includes('Your carrier Long Winter is under orders to move here') && B.own && B.own.to == A.w1 && !B.galaxy, B);
		await pg.mouse.click(A.at.x, A.at.y); await sleep(150);
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; D.step(1); const b = (D.map.buttons || []).find(x => x.act == 'shift'); return {said: g.msgs.slice(-1)[0].text, move: !!c.move, fuel: c.hold.Fuel, label: b && b.label} });
		ok('7. withdrawn from the orrery: the order is gone, its Fuel back in the hold, and the button offers the move again', !C.move && C.fuel == 30 && C.said == 'Long Winter: the order to ' + A.w1 + ' is withdrawn. Its Fuel is back in the hold.' && C.label == 'Move carrier here', C);
		/* in German the button and the lines are German */
		const De = await f.evaluate(() => { const D = RiftDebug, was = RiftI18n.lang(); RiftI18n.setLang('de'); D.step(1); const b = (D.map.buttons || []).find(x => x.act == 'shift'), sys = D.map.orrery.describe(null).map(l => l.t); RiftI18n.setLang(was); D.step(1); return {label: b && b.label, sys} });
		ok('8. in German the button and the carrier\'s line are German', De.label == 'Flottenträger hierher verlegen' && De.sys.includes('Dein Flottenträger: Long Winter, bei ' + A.w0), De);
		/* ordered again, and its hour comes while the pilot flies beside it */
		await pg.mouse.click(A.at.x, A.at.y); await sleep(150);
		const E = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; D.closeMap(); D.step(1); const cs0 = g.cs, w0 = D.scene.bodies.find(b => b.name == W0), w1 = D.scene.bodies.find(b => b.name == W1);
			D.s.p = V.add(cs0.pos, V.mul(cs0.at.up, 3000)); D.s.v = [0, 0, 0]; g.nav = cs0; g.day = c.move.at - 90 / 86400; g.msgs.length = 0; D.step(30); const before = {world: g.cs.at.world, moving: !!c.move}; D.step(120);
			const cs = g.cs; return {before, world: c.at.world, star: c.at.star == g.star.id, move: !!c.move, csWorld: cs && cs.at.world, radii: cs ? V.len(V.sub(cs.pos, w1.pos)) / w1.radius : null, gone: cs ? V.len(V.sub(cs.pos, cs0.pos)) > 10000 : null, nav: g.nav == cs, said: g.msgs.map(m => m.text).filter(m => /Long Winter/.test(m)), ready: c.ready - g.day, inNav: D.navList().includes(cs)} });
		ok('9. two hours on, at its hour, it moves: it is parked 5 radii from the body it was sent to, still in this system and still a navigation target (the one set follows it); flying beside it, the pilot is left behind and told', E.before.world == A.w0 && E.before.moving && E.world == A.w1 && E.star && !E.move && E.csWorld == A.w1 && Math.abs(E.radii - 5) < 0.01 && E.gone && E.nav && E.inNav && E.said.includes('Long Winter has moved to ' + A.w1 + ', without you.'), E);
		ok('10. its drive then rests an hour', E.ready > 0 && E.ready < 1 / 24 + 1e-6, E.ready);
		/* aboard it: the carrier's screen shows the order and withdraws it; then the pilot goes with it */
		const Fa = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, c = g.P.carrier; g.day = c.ready + 0.01; D.useShip('seeker'); D.s.p = V.add(cs.pos, V.mul(cs.at.up, 2500)); D.s.v = [0, 0, 0]; D.step(1); g.msgs.length = 0; D.requestDock(); const pad = D.carrierPad(g.clearance.pad);
			D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 25)); D.s.v = V.mul(pad.up, -4); g.frozen = false; D.carrierStep(); return {aboard: g.docked && g.aboard} });
		await sleep(400);
		const F0 = await f.evaluate(() => ({none: (document.getElementById('crMove') || {}).textContent, parked: document.querySelector('#port .pt-name span').textContent}));
		await f.evaluate(() => { const D = RiftDebug, O = D.map.orrery; O.show(D.game.star); O.sel = O.order().find(o => o.name == W0); D.carrierShift() }); await sleep(300);
		const F1 = await f.evaluate(() => ({orders: (document.getElementById('crMove') || {}).textContent, cancel: !!document.querySelector('#port [data-act="crcancel"]'), fuel: RiftDebug.game.P.carrier.hold.Fuel}));
		ok('11. aboard, the carrier\'s screen says how a move within a system is ordered and what it costs; ordered, it shows where it is bound, the hour and the Fuel set aside, with a way to withdraw it', Fa.aboard && /Within a system: in the orrery .* pick a body you have found and press "Move carrier here": 5 t of Fuel, two hours to make ready, one to rest\./.test(F0.none) && F0.parked.endsWith('parked by ' + A.w1) && F1.orders.startsWith('Under orders: it moves to ' + A.w0 + ', in this system, at day ') && /\(5 t of Fuel set aside\)/.test(F1.orders) && F1.cancel && F1.fuel == 20, [F0, F1]);
		await f.click('#port [data-act="crcancel"]'); await sleep(200);
		const F2 = await f.evaluate(() => { const g = RiftDebug.game; return {move: !!g.P.carrier.move, fuel: g.P.carrier.hold.Fuel, said: g.msgs.slice(-1)[0].text, text: document.getElementById('crMove').textContent} });
		ok('12. withdrawn from the carrier\'s screen, like a jump: the Fuel is back in the hold', !F2.move && F2.fuel == 25 && F2.said == 'The order to ' + A.w0 + ' is withdrawn: its Fuel is back in the hold.' && /^No orders/.test(F2.text), F2);
		const H = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier, O = D.map.orrery; O.sel = O.order().find(o => o.name == W0); D.carrierShift(); g.day = c.move.at - 60 / 86400; g.msgs.length = 0; D.step(120); const cs = g.cs, w0 = D.scene.bodies.find(b => b.name == W0); g.frozen = false;
			return {world: c.at.world, docked: g.docked, aboard: g.aboard, radii: V.len(V.sub(cs.pos, w0.pos)) / w0.radius, near: V.len(V.sub(D.s.p, cs.pos)), pad: cs.pad, said: g.msgs.map(m => m.text).filter(m => /Long Winter/.test(m))} });
		await sleep(400); await shot('shift-aboard');
		const H2 = await f.evaluate(() => ({open: !document.getElementById('port').hidden, parked: document.querySelector('#port .pt-name span').textContent, text: document.getElementById('crMove').textContent}));
		ok('13. aboard when it moves, the pilot goes with it: still docked on its deck, the carrier now by the first world again, its screen saying so', H.world == A.w0 && H.docked && H.aboard && Math.abs(H.radii - 5) < 0.01 && H.near < 1000 && !!H.pad && H.said.includes('Long Winter has moved to ' + A.w0 + ', and you with it.') && H2.open && H2.parked.endsWith('parked by ' + A.w0) && /^No orders/.test(H2.text), [H, H2]);
		await f.click('#port [data-act="launch"]'); await sleep(400);
		const L = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(2, true); return {docked: g.docked, d: V.len(V.sub(D.s.p, g.cs.pos)), said: g.msgs.slice(-1)[0].text} });
		ok('14. and launches from it there, off the pad it came down on', !L.docked && L.d < 1000 && /Launched from Long Winter/.test(L.said), L);
		/* to the star itself */
		const St = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier, O = D.map.orrery; g.day = (c.ready || 0) + 0.01; D.openMap(); D.map.setTab('orrery'); O.sel = O.order()[0]; D.step(1); const b = (D.map.buttons || []).find(x => x.act == 'shift'); D.carrierShift(); const said = g.msgs.slice(-1)[0].text; D.closeMap(); g.day = c.move.at - 30 / 86400; D.step(90);
			const sun = D.scene.bodies[0]; return {label: b && b.label, said, world: c.at.world, radii: V.len(V.sub(g.cs.pos, sun.pos)) / sun.radius, name: sun.name} });
		ok('15. sent to the star itself it parks 20 of the star\'s radii out', St.label == 'Move carrier here' && St.said.startsWith('Long Winter: making ready to move to ' + St.name + ' (5 t of Fuel)') && St.world == null && Math.abs(St.radii - 20) < 0.01, St);
		ok('16. no errors in the page', errs.length == 0, errs);
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await G.close(); done();
})();
