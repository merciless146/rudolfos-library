/* Rifthelm's navigation list in the game (navpick.js), in Chromium (Playwright), with a real key and a real wheel.
     node tests/rifthelm_navpick_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const PORT = +(process.argv[2] || 8794), G = await start(PORT), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	const step = n => f.evaluate(n => RiftDebug.step(n), n || 2), look = () => f.evaluate(() => { const g = RiftDebug.game, h = g.hudData.navPick; return {open: !!g.navPick, sel: h && h.items[h.sel].name, n: h && h.items.length, at: RiftHUD.navPickAt, names: h && h.items.map(x => x.name), nav: g.nav && g.nav.name, thr: g.throttle, zoom: 0} });
	const down = async k => { await pg.keyboard.down(k); await step(1) }, up = async k => { await pg.keyboard.up(k); await step(2) }, wheel = async dy => { await pg.mouse.wheel(0, dy); await pg.waitForTimeout(60); await step(40) };
	try {
		await f.evaluate(() => { const D = RiftDebug, g = D.game; open0(); g.wakes = []; g.nav = null; g.tgt = null; window.focus(); D.step(3) }); await pg.mouse.move(700, 380); await f.evaluate(() => document.getElementById('hud').focus());
		await pg.keyboard.press('Period'); await step(2); const z = await look(); ok('1. nothing is shown until the key is held', !z.open && !z.at, z);
		await down('5'); await step(2); let a = await look(); await shot('open');
		ok('2. held: the list, at the left and half-way up, its middle on your navigation target, the arrow to the left of it', a.open && a.sel == a.nav && a.at.x < 40 && Math.abs(a.at.y - 380) < 2 && a.at.lx > a.at.x + 60 && a.at.lx + a.at.w < 500 && a.at.rows.find(r => r.sel).y == a.at.y && a.n > 4, a);
		const was = a.nav, i = a.names.indexOf(a.sel), s = i + 2 < a.n ? 1 : -1; await wheel(120 * s); await wheel(120 * s); let b = await look(); await shot('turned');
		ok('3. two notches of the wheel: two on, still in the middle; your target is as it was', b.sel == a.names[i + 2 * s] && Math.abs(b.at.rows.find(r => r.sel).y - b.at.y) < 1 && b.nav == was, b);
		await up('5'); let c = await look(); ok('4. let go: that is the navigation target, the list gone, and the messages say so', !c.open && !c.at && c.nav == b.sel && await f.evaluate(n => RiftDebug.game.msgs.some(m => m.text.startsWith('Navigation: ') && m.text.includes(n)), b.sel), c);
		await down('5'); await up('5'); const e = await look(); ok('5. held and let go with nothing turned: no change', e.nav == c.nav && !e.open, e);
		/* in cruise, flying on */
		await f.evaluate(() => { cruise(0.4); RiftDebug.step(2) }); await down('5'); await down('d'); await wheel(-120); const g1 = await f.evaluate(() => ({on: RiftDebug.game.cruise.on, yaw: RiftDebug.game.axes.yaw})); await shot('cruise'); await up('d'); const h = await look(); await up('5'); const j = await look();
		ok('6. in cruise too, the ship steered meanwhile; the choice is where cruise goes', g1.on && g1.yaw > 0.5 && j.nav == h.sel && j.nav != e.nav, {g1, h: h.sel, j: j.nav, e: e.nav});
		/* a pause puts it away */
		await down('5'); await wheel(120); await f.evaluate(() => RG.pause()); const k = await f.evaluate(() => { const o = {open: !!RiftDebug.game.navPick}; [...document.querySelectorAll('#ovBtns button')].find(x => /Resume/.test(x.textContent))?.click(); return o }); await step(3); Object.assign(k, await f.evaluate(() => { const o = {still: !!RiftDebug.game.navPick}; o.nav = RiftDebug.game.nav.name; return o }));
		await pg.keyboard.up('5'); await step(2);
		ok('7. a pause puts it away and takes nothing', !k.open && !k.still && k.nav == j.nav, k);
		/* a wake: named, with its time, taken as ever; one that fades leaves the list */
		const w = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.cruise.on = false; cruise(0.4); const c = ahead('trader', 'mule', 3, 1, 5); D.step(2); g.tgt = c.n; D.step(1); D.cru.wakeLeft(c, c.p.slice()); g.tgt = null; D.step(1); return g.wakes.length });
		await f.evaluate(() => document.getElementById('hud').focus()); await down('5'); await step(2); const l = await f.evaluate(() => RiftDebug.game.hudData.navPick.items.find(x => /^Low wake/.test(x.kind))); const n0 = (await look()).n; await f.evaluate(() => { RiftDebug.game.wakes[0].until = 0; RiftDebug.step(3) }); const n1 = (await look()).n; await up('5');
		ok('8. a low wake is in it with its time left, and leaves it when it fades', w == 1 && l && /\d:\d\d/.test(l.kind) && n1 == n0 - 1, {w, l, n0, n1});
		/* small, big HUD, another language */
		await pg.setViewportSize({width: 1024, height: 600}); await f.evaluate(() => { const g = RiftDebug.game; g.settings.lang = 'ja'; RiftI18n.setLang('ja'); RiftHUD.setOptions(Object.assign({}, RiftHUD.OPT, {size: 1.3})); RiftDebug.step(2) }); await down('5'); await step(2); const s1 = await f.evaluate(() => ({at: RiftHUD.navPickAt, k: RiftDebug.game.hudData.navPick.items.map(x => x.kind)})); await shot('small-ja'); await up('5');
		ok('9. a small window, a big HUD, Japanese: on the screen, in that language', s1.at && s1.at.y0 >= 0 && (s1.at.y1) * 1.3 <= 600 && s1.k.some(x => /惑星/.test(x)), s1);
		/* a gamepad: the target button held is the list, the D-pad's up and down turn it; a short press still targets */
		await pg.setViewportSize({width: 1360, height: 760}); await f.evaluate(() => { const g = RiftDebug.game; g.settings.lang = 'en'; RiftI18n.setLang('en'); RiftHUD.setOptions(Object.assign({}, RiftHUD.OPT, {size: 1})); g.cruise.on = false; g.wakes = []; g.msgs.length = 0;
			window.pads = Array.from({length: 17}, () => ({pressed: false, value: 0})); navigator.getGamepads = () => [{id: 'test', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: pads}];
			window.pad = (i, on, n) => { pads[i] = {pressed: !!on, value: on ? 1 : 0}; RG.pollPads(); RiftDebug.step(n || 2) }; RiftDebug.step(2) });
		const t0 = await f.evaluate(() => { const g = RiftDebug.game, o = {nav: g.nav.name}; pad(2, 1, 6); pad(2, 0, 2); o.tap = g.msgs.map(m => m.text).filter(t => /reticle|^Target: /.test(t)).length; o.open = !!g.navPick; return o });
		const t1 = await f.evaluate(() => { const g = RiftDebug.game, o = {}; g.msgs.length = 0; pad(2, 1, 12); o.early = !!g.navPick; RiftDebug.step(12); o.open = !!g.navPick; const h = () => g.hudData.navPick, i0 = h().sel; o.n = h().items.length;
			pad(13, 1, 2); pad(13, 0, 2); o.one = h().sel - i0; pad(13, 1, 40); o.held = h().sel - i0; pad(13, 0, 2); pad(12, 1, 2); pad(12, 0, 2); o.back = h().sel - i0; o.vert = RiftDebug.s.v.map(Math.abs).reduce((a, b) => a + b, 0);
			o.pick = h().items[h().sel].name; pad(2, 0, 3); o.nav = g.nav.name; o.shut = !g.navPick; o.noTarget = !g.msgs.some(m => /reticle|^Target: /.test(m.text)); return o });
		await f.evaluate(() => { pad(2, 1, 24) }); await shot('gamepad'); await f.evaluate(() => { pad(2, 0, 3) });
		ok('10. a gamepad: a short press of the target button targets as ever and opens no list', t0.tap == 1 && !t0.open, t0);
		ok('11. held 0.3 s it is the list; D-pad down is one step, held it repeats, up goes back; let go, that is the target, and nothing else was targeted', !t1.early && t1.open && t1.one == 1 && t1.held >= 3 && t1.held < t1.n && t1.back == t1.held - 1 && t1.nav == t1.pick && t1.nav != t0.nav && t1.shut && t1.noTarget, t1);
		const hp = await f.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyH', key: 'h', bubbles: true})); RiftDebug.step(1); window.dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyH', key: 'h', bubbles: true})); const r = [...document.querySelectorAll('#ovBody table tr')].map(x => x.textContent).find(t => /Navigation list/.test(t)); return r });
		ok('12. the Controls screen says both ways', /5/.test(hp) && /hold .{0,4}X, D-pad/.test(hp), hp);
		ok('13. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
