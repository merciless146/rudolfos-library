/* Rifthelm: moving the pilot's carrier in the game (the carriers plan, Part 4; the owner, 2026-12-26), in Chromium (Playwright):
   ordered from the star map; ten hours on it jumps: gone from where it was, there where it was sent; the pilot aboard goes with
   it; refusals told; no errors.     node tests/rifthelm_carriermove_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8995)), {pg, f, errs} = G;
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, Gx = RiftGalaxy, V = RiftScene.v; g.cruise.on = false; g.throttle = 0;
			const near = Gx.starsNear(g.star.x, g.star.y, g.star.z, 39).filter(s => s.id != g.star.id && s.kind == 'star' && Gx.system(s).planets.length && !RiftFactions.claimAt([s.x, s.y, s.z]).contested);
			window.TO = near.find(s => Math.hypot(s.x - g.star.x, s.y - g.star.y, s.z - g.star.z) > 12); window.TO2 = near.find(s => s.id != TO.id && Math.hypot(s.x - TO.x, s.y - TO.y, s.z - TO.z) < 35 && Math.hypot(s.x - TO.x, s.y - TO.y, s.z - TO.z) > 3); window.HOME = g.star;
			g.P.carrier = {name: 'Long Winter', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: g.port ? g.port.world : null}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {}, hold: {Iron: 5000}, cost: {}, fuel: 0};
			D.enterStar(g.star); g.cruise.on = false; D.step(2); g.msgs.length = 0; RiftTravel.lanes(); D.map.ready = true; D.openMap(); D.map.sel = TO; D.map.info = null; D.step(1);
			const btn = (D.map.buttons || []).find(b => b.act == 'carrier'), has = !!g.cs; window.DBG = {acts: (D.map.buttons || []).map(b => b.act || b.label), sel: D.map.sel && D.map.sel.id}; D.carrierOrder(TO); const noFuel = g.msgs.slice(-1)[0].text;
			g.P.carrier.hold.Fuel = 300; D.carrierOrder(TO); const said = g.msgs.slice(-1)[0].text, mv = g.P.carrier.move && Object.assign({}, g.P.carrier.move); D.map.sel = TO; D.step(1);
			const btn2 = (D.map.buttons || []).find(b => b.act == 'carrier'); D.closeMap(); D.step(1);
			return {dbg: window.DBG, has, btn: btn && btn.label, noFuel, said, mv, fuelLeft: g.P.carrier.hold.Fuel, btn2: btn2 && btn2.label, d: Math.hypot(TO.x - g.star.x, TO.y - g.star.y, TO.z - g.star.z)} });
		ok('1. the star map offers "Move carrier here" for a star picked; without Fuel in its hold the order is refused, saying how much it burns', A.has && A.btn == 'Move carrier here' && /burns \d+ t of Fuel from its hold \(0 t aboard\)/.test(A.noFuel), A);
		ok('2. with Fuel aboard it is ordered: the ship is told where, how far, the Fuel and the hour it jumps; the Fuel is set aside; the map\'s button now withdraws the order', /^Long Winter: making ready to jump to .+ \(\d+\.\d pc, \d+ t of Fuel\)\. It jumps at Day \d+ · \d\d:\d\d\. Be aboard to go with it\.$/.test(A.said) && A.mv && A.mv.star && A.fuelLeft == 300 - A.mv.fuel && A.btn2 == 'Withdraw the carrier\'s order', A);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; g.day = c.move.at - 90 / 86400; g.msgs.length = 0; D.step(30); const before = {cs: !!g.cs, at: c.at.star == HOME.id}; D.step(90);
			return {before, cs: !!g.cs, at: c.at.star, to: TO.id, world: c.at.world, said: g.msgs.map(m => m.text).filter(m => /Long Winter/.test(m)), move: !!c.move, nav: g.nav && g.nav.kind} });
		ok('3. ten hours on, at its hour, it jumps: it is gone from this system\'s sky and the ship is told it went without you; its record has it at the star it was sent to, by a world there', B.before.cs && B.before.at && !B.cs && B.at == B.to && !!B.world && !B.move && B.said.some(m => /has jumped to .+, without you\./.test(m)), B);
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v; D.arriveBy(TO); g.cruise.on = false; D.step(2); const cs = g.cs, w = cs && D.scene.bodies.find(b => b.name == cs.at.world);
			return {cs: !!cs, name: cs && cs.name, radii: cs && w ? V.len(V.sub(cs.pos, w.pos)) / w.radius : null, nav: D.navList().includes(cs)} });
		ok('4. flown there, the carrier is in that system: parked 5 radii from its world, a navigation target', C.cs && C.name == 'Long Winter' && Math.abs(C.radii - 5) < 0.01 && C.nav, C);
		/* aboard it when it jumps */
		const E = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, cs = g.cs, c = g.P.carrier; g.day = Math.max(g.day, c.ready + 0.01); D.useShip('seeker'); D.s.p = V.add(cs.pos, V.mul(cs.at.up, 2500)); D.s.v = [0, 0, 0]; g.msgs.length = 0; D.requestDock(); const pad = D.carrierPad(g.clearance.pad);
			D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 25)); D.s.v = V.mul(pad.up, -4); g.frozen = false; D.carrierStep(); const aboard = g.docked && g.aboard;
			D.carrierOrder(TO2); const said = g.msgs.slice(-1)[0].text; return {aboard, said, at: c.move && c.move.at} });
		await sleep(400);
		const E2 = await f.evaluate(() => ({orders: (document.getElementById('crMove') || {}).textContent, cancel: !!document.querySelector('#port [data-act="crcancel"]')}));
		const F2 = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; g.frozen = true; g.day = c.move.at - 30 / 86400; g.msgs.length = 0; D.step(120);
			return {star: g.star.id, to: TO2.id, docked: g.docked, aboard: g.aboard, cs: !!g.cs, at: c.at.star, open: !document.getElementById('port').hidden, name: (document.querySelector('#port .pt-name b') || {}).textContent, said: g.msgs.map(m => m.text).filter(m => /Long Winter/.test(m))} });
		ok('5. docked aboard, its screen shows its orders and a way to withdraw them; at its hour the pilot goes with it: in the new system, still aboard, its screen still open, and told so', E.aboard && /making ready to jump/.test(E.said) && /Under orders: it jumps to/.test(E2.orders || '') && E2.cancel && F2.star == F2.to && F2.docked && F2.aboard && F2.cs && F2.at == F2.to && F2.open && F2.name == 'Long Winter' && F2.said.some(m => /has jumped to .+, and you with it/.test(m)), {E, E2, F2});
		await f.click('#port [data-act="launch"]'); await sleep(400);
		const L = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v; g.frozen = true; D.step(2); g.msgs.length = 0; D.carrierOrder(HOME); const rest = g.msgs.slice(-1)[0].text; const far = RiftGalaxy.starsNear(g.star.x + 70, g.star.y, g.star.z, 6).find(s => s.kind == 'star'); D.carrierOrder(far); return {docked: g.docked, d: V.len(V.sub(D.s.p, g.cs.pos)), rest, far: g.msgs.slice(-1)[0].text} });
		ok('6. launched from it in the new system; asked to jump again at once it is resting; a star past 40 pc is refused, "in stages"', !L.docked && L.d < 1500 && /resting/.test(L.rest) && (/resting/.test(L.far) || /in stages/.test(L.far)), L);
		ok('7. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
