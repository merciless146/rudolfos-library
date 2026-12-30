/* Rifthelm: commanding a big ship with the pointer (docs/plan-rifthelm-big-ships.md, Part 4): the view, the pointer, the orders,
   the speed bar, and the keys of the ship in hand. Until Part 7 it is on only with `big` in the address.
     node tests/rifthelm_helmui_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
	const port = +(process.argv[2] || 8901);
	let g = await start(port, {width: 1200, height: 720}, '&big'), f = g.f;
	try {
		const run = async ms => { await f.evaluate(() => { RiftDebug.game.frozen = false }); await sleep(ms); await f.evaluate(() => { RiftDebug.game.frozen = true }) };
		await f.evaluate(() => { const D = RiftDebug; open0(); D.game.npcs.length = 0; D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.step(2) });
		const a = await f.evaluate(() => { const D = RiftDebug, B = RG.bindings(); return {on: D.bigOn(), helm: D.game.hudData.helm, pitch: B.pitchDown, appr: B.bigApproach, map: B.map} });
		ok('1. a small ship is flown as it was: its own keys are live, the big ships\' have none, and what every ship has stays', !a.on && !a.helm && a.pitch.length > 0 && a.appr.length == 0 && a.map.length > 0, a);
		/* a big ship, well out in space, a ship ahead of it and off to one side */
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.useShip('warden'); D.s.p = D.s.p.map((v, i) => v + (i == 2 ? 4e7 : 0)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; g.throttle = 0; g.chase = false; D.step(2);
			D.pirates(1); const n = g.npcs[0], fw = RiftFlight.forward(D.s), B = RiftRender.basis(D.s.q); n.s.p = V.add(D.s.p, V.add(V.mul(fw, 9000), V.mul(B.r, 2500))); n.s.v = [0, 0, 0]; n.pos = n.s.p; n.ai = Object.assign(n.ai || {}, {}); window.N = n; window.HOLD = setInterval(() => { n.s.v = [0, 0, 0]; n.s.w = [0, 0, 0] }, 5); D.step(2);
			const Bn = RG.bindings(), h = g.hudData.helm; return {on: D.bigOn(), helm: !!h, order: h && h.order, view: h && h.view, chase: g.chase, pitch: Bn.pitchDown, strafe: Bn.strafeL, appr: Bn.bigApproach, map: Bn.map, hint: g.hint && g.hint.id} });
		ok('2. in a big ship the game is in the big ships\' way: third-person, its orders\' keys live and the small ships\' not, the order in hand written', b.on && b.helm && b.chase && b.pitch.length == 0 && b.strafe.length == 0 && b.appr.join() == 'KeyQ' && b.map.length > 0 && b.view == 'Chase' && /heading/.test(b.order), b);
		/* the view key: Chase and Free-look, never the cockpit */
		const view = () => f.evaluate(() => ({free: RiftDebug.helm.cam.free, chase: RiftDebug.game.chase})), tap = async want => { for (let i = 0; i < 6; i++) { await g.pg.keyboard.press('KeyV'); await run(250); if ((await view()).free === want) break } return view() };
		await f.evaluate(() => document.getElementById('hud').focus()); await run(300); const v1 = await tap(true), v2 = await tap(false);
		ok('3. the view key changes Chase and Free-look; there is no cockpit view', v1.free && v1.chase && !v2.free && v2.chase, [v1, v2]);
		/* a click selects, a second approaches */
		const at = async x => f.evaluate(x => { RiftDebug.step(1); return RiftDebug.helmAt(x == 'N' ? window.N : x) }, x);
		let p = await at('N'); await g.pg.mouse.click(p.x, p.y); await sleep(600); const s1 = await f.evaluate(() => ({sel: RiftDebug.helm.sel === window.N, tgt: RiftDebug.game.tgt === window.N, order: RiftDebug.helm.order.k, mark: !!RiftDebug.game.hudData.helm}));
		p = await at('N'); await g.pg.mouse.click(p.x, p.y); await sleep(120); await g.pg.mouse.click(p.x, p.y); await sleep(100);
		const s2 = await f.evaluate(() => { const D = RiftDebug; D.step(1); return {order: D.helm.order.k, about: D.helm.order.about === window.N, text: D.game.hudData.helm.order, thr: D.game.throttle, d0: V.len(V.sub(window.N.s.p, D.s.p))} });
		ok('4. a click on a ship selects it (your target), and does not move the ship', s1.sel && s1.tgt && s1.order == 'way', s1);
		ok('5. a second click soon after orders an approach, and the speed bar is given way', s2.order == 'approach' && s2.about && /^Approaching · /.test(s2.text) && s2.thr > 0.3, s2);
		await f.evaluate(() => { RiftDebug.step(60 * 25, false); RiftDebug.step(1) }); const s3 = await f.evaluate(() => { const D = RiftDebug; return {d: V.len(V.sub(window.N.s.p, D.s.p)), toward: V.dot(RiftFlight.forward(D.s), V.norm(V.sub(window.N.s.p, D.s.p)))} });
		ok('6. and the helm flies it: the nose comes onto the ship and the distance closes', s3.d < s2.d0 - 1500 && s3.toward > 0.98, [s2.d0, s3]);
		/* empty space twice: fly that way */
		const dir = await f.evaluate(() => { const D = RiftDebug, B = RiftRender.basis(D.game.cam.q); D.step(1); for (const [a, b] of [[-0.45, 0.2], [-0.3, 0.3], [0.2, 0.35], [-0.5, -0.1], [0.4, 0.25], [-0.15, 0.4]]) { const d = V.norm(V.add(B.f, V.add(V.mul(B.r, a), V.mul(B.u, b)))); if (!D.helmAt(d).on) return d } return null });
		p = await at(dir); await g.pg.mouse.click(p.x, p.y); await sleep(120); await g.pg.mouse.click(p.x, p.y); await sleep(100);
		const w1 = await f.evaluate(dir => { const D = RiftDebug, o = D.helm.order; return {k: o.k, same: o.dir ? V.dot(o.dir, dir) : 0, sel: D.helm.sel} }, dir);
		ok('7. two clicks on empty space: fly that way (the way the pointer pointed)', w1.k == 'way' && w1.same > 0.999, w1);
		/* the right button: the orders, as buttons */
		p = await at('N'); await g.pg.mouse.click(p.x, p.y, {button: 'right'}); await sleep(150);
		const m1 = await f.evaluate(() => { const m = document.getElementById('helmMenu'); return m && {role: m.getAttribute('role'), items: [...m.querySelectorAll('button')].map(b => b.getAttribute('aria-label') || b.textContent), head: m.querySelector('.hm-head').textContent} });
		ok('8. the right button on a ship opens its orders: approach, orbit and keep at range at the distances offered, align, stop', m1 && m1.role == 'menu' && m1.items[0] == 'Approach' && m1.items.includes('Orbit 5 km') && m1.items.includes('Keep at range 20 km') && m1.items.includes('Align') && m1.items[m1.items.length - 1] == 'Stop' && m1.head.length > 2, m1);
		await f.evaluate(() => { [...document.querySelectorAll('#helmMenu button')].find(b => b.getAttribute('aria-label') == 'Orbit 5 km').click() }); await sleep(50);
		const m2 = await f.evaluate(() => { const D = RiftDebug; D.step(1); return {k: D.helm.order.k, r: D.helm.order.r, open: !!document.getElementById('helmMenu'), text: D.game.hudData.helm.order} });
		ok('9. choosing one gives the order and puts the menu away', m2.k == 'orbit' && m2.r == 5000 && !m2.open && /^Orbiting · .* · 5 km$/.test(m2.text), m2);
		/* the speed bar, the drag and the wheel */
		p = await at('bar'); await g.pg.mouse.click(p.x + p.w * 0.25, p.y); const t1 = await f.evaluate(() => RiftDebug.game.throttle);
		await g.pg.mouse.move(p.x + p.w * 0.25, p.y); await g.pg.mouse.down(); await g.pg.mouse.move(p.x + p.w * 0.8, p.y + 30, {steps: 3}); await g.pg.mouse.up(); const t2 = await f.evaluate(() => RiftDebug.game.throttle);
		ok('10. a click on the speed bar sets the speed, and a drag along it', Math.abs(t1 - 0.25) < 0.02 && Math.abs(t2 - 0.8) < 0.02, [t1, t2]);
		const c0 = await f.evaluate(() => Object.assign({}, RiftDebug.helm.cam)); await g.pg.mouse.move(300, 200); await g.pg.mouse.down(); await g.pg.mouse.move(420, 260, {steps: 4}); await g.pg.mouse.up(); await g.pg.mouse.wheel(0, 600); await sleep(80);
		const c1 = await f.evaluate(() => Object.assign({k: RiftDebug.helm.order.k}, RiftDebug.helm.cam));
		ok('11. a drag turns the view and gives no order; the wheel moves it out', Math.abs(c1.az - c0.az) > 0.3 && Math.abs(c1.el - c0.el) > 0.15 && c1.dist > c0.dist * 1.5 && c1.k == 'orbit', [c0, c1]);
		/* the keys */
		/* (a key is pressed until the game has seen it: the first press after the mouse may go by) */
		const key = async (code, seen) => { for (let i = 0; i < 6; i++) { await g.pg.keyboard.press(code); await run(220); if (await f.evaluate(seen)) return } };
		await f.evaluate(() => document.getElementById('hud').focus()); await run(150);
		await key('KeyX', () => RiftDebug.helm.order.k == 'stop'); const k1 = await f.evaluate(() => ({k: RiftDebug.helm.order.k, thr: RiftDebug.game.throttle}));
		await key('KeyQ', () => RiftDebug.helm.order.k == 'approach'); const k2 = await f.evaluate(() => ({k: RiftDebug.helm.order.k, about: RiftDebug.helm.order.about === window.N}));
		await f.evaluate(() => { RiftDebug.helm.sel = null; RiftDebug.game.msgs.length = 0 }); await key('KeyW', () => RiftDebug.game.msgs.some(m => /Select something first/.test(m.text))); const k3 = await f.evaluate(() => ({k: RiftDebug.helm.order.k, said: RiftDebug.game.msgs.map(m => m.text)}));
		ok('12. the keys give orders: Stop empties the speed bar, Approach goes for what is selected, and with nothing selected an order says so', k1.k == 'stop' && k1.thr == 0 && k2.k == 'approach' && k2.about && k3.k == 'approach' && k3.said.some(t => /Select something first/.test(t)), [k1, k2, k3]);
		const h = await f.evaluate(() => { const D = RiftDebug; D.game.hint = null; D.game.hintAt = 0; D.game.settings.hints.on = true; D.game.settings.hints.seen = D.game.settings.hints.seen.filter(x => x != 'bigship'); D.step(3); return D.game.hint && {id: D.game.hint.id, title: D.game.hint.title} });
		ok('13. the first time in a big ship, a short lesson', h && h.id == 'bigship' && h.title == 'Commanding a big ship', h);
		/* back in a small ship */
		const z = await f.evaluate(() => { clearInterval(window.HOLD); const D = RiftDebug; D.useShip('kestrel'); D.step(2); const B = RG.bindings(); return {on: D.bigOn(), helm: D.game.hudData.helm, pitch: B.pitchDown.length, appr: B.bigApproach.length, chase: D.game.chase, menu: !!document.getElementById('helmMenu')} });
		ok('14. and a small ship puts it all back: its keys, its own view', !z.on && !z.helm && z.pitch > 0 && z.appr == 0 && z.chase === false && !z.menu, z);
		ok('15. no errors', !g.errs.length, g.errs);
		await g.close();
		/* without `big` in the address: nothing of it */
		g = await start(port + 3, {width: 1200, height: 720}); f = g.f;
		const off = await f.evaluate(() => { const D = RiftDebug; open0(); D.useShip('warden'); D.step(2); const B = RG.bindings(); return {on: D.bigOn(), helm: D.game.hudData.helm, pitch: B.pitchDown.length, appr: B.bigApproach.length} });
		ok('16. until the plan\'s Part 7 turns it on, a big ship is flown as it always was', !off.on && !off.helm && off.pitch > 0 && off.appr == 0, off);
		ok('17. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
