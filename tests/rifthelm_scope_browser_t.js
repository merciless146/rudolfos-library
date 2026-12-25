/* Rifthelm's telescope in the game (scope.js, scopeview.js; the owner, 2026-12-25), in Chromium (Playwright): only in cruise at
   its lowest speed; the wheel magnifies about the pointer; the ping rises towards a world; blurred until observed; a glint and
   a click once the inner circle lies on it; the readout at the right; ruins kept for a visit; no errors.
     node tests/rifthelm_scope_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8832)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	const fr = await (await pg.$('#f')).boundingBox(), move = async (x, y) => { await pg.mouse.move(fr.x + x, fr.y + y); await sleep(60) }, step = n => f.evaluate(n => RiftDebug.step(n), n || 2);
	try {
		/* when it may be used */
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, out = {}; open0(); g.cruise.on = false; g.throttle = 0; g.msgs.length = 0; D.toggleScope(); out.normal = [!!g.scope, g.msgs.map(m => m.text).pop()];
			cruise(0.5); g.throttle = 0.5; D.step(2); D.toggleScope(); out.fast = [!!g.scope, g.msgs.map(m => m.text).pop()];
			cruise(0); g.throttle = 0; D.step(2); const p0 = D.s.p.slice(); D.toggleScope(); out.on = !!g.scope; out.said = g.msgs.map(m => m.text).pop(); D.step(120); out.moved = Math.hypot(...D.s.p.map((v, i) => v - p0[i])); out.fov = D.fovNow(); out.n = D.scene.bodies.filter(b => b.kind == 'planet').length; return out });
		ok('1. the telescope is refused in normal space and in cruise with the throttle up, each with its reason', !A.normal[0] && /only in cruise/.test(A.normal[1]) && !A.fast[0] && /lowest speed/.test(A.fast[1]), A);
		ok('2. in cruise at its lowest speed it comes up, says how many worlds are not yet observed, and the drive holds the ship still under it', A.on && new RegExp('^Telescope: ' + A.n + ' worlds here not yet observed').test(A.said) && A.moved < 1 && Math.abs(A.fov - 70) < 0.01, A);
		/* the pointer carries the reticle */
		await move(680, 380); await step();
		const P0 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v; window.TB = D.scene.bodies.filter(x => x.kind == 'planet' && !x.parent).sort((a, b) => V.len(V.sub(a.pos, D.s.p)) - V.len(V.sub(b.pos, D.s.p)))[1]; const dirs = D.scene.bodies.filter(x => x.kind == 'planet').map(x => V.norm(V.sub(x.pos, D.s.p))); let far = null, best = -1; for (let i = 0; i < 400; i++) { const z = 1 - 2 * (i + 0.5) / 400, r = Math.sqrt(1 - z * z), a = i * 2.399963, c = [r * Math.cos(a), r * Math.sin(a), z], m = Math.min(...dirs.map(d => Math.acos(V.dot(d, c)))); if (m > best) { best = m; far = c } } D.scopeAim(far); D.step(40); const a = Object.assign({}, g.scope.lastPing), n1 = g.scope.pinged, t1 = g.t; D.step(240); const rateFar = (g.scope.pinged - n1) / (g.t - t1);
			const d = V.norm(V.sub(TB.pos, D.s.p)), B = RiftScope.basis(d, g.scope.up); D.scopeAim(V.norm(V.add(d, V.mul(B.r, 0.25)))); D.step(40); const b = Object.assign({}, g.scope.lastPing); D.scopeAim(d); D.step(40); const n2 = g.scope.pinged, t2 = g.t; D.step(240); const c = Object.assign({}, g.scope.lastPing);
			return {a, b, c, rateFar, rateOn: (g.scope.pinged - n2) / (g.t - t2), ptr: g.ptr, H: D.scopeHud()} });
		ok('3. the ping: low and slow with the reticle across the sky from a world, higher with it in view, highest and several times as fast on it', P0.a.hz < P0.b.hz && P0.b.hz < P0.c.hz && P0.a.near == 0 && P0.b.near > 0 && P0.c.near > 0.99 && P0.rateOn > P0.rateFar * 4 && P0.rateFar > 0.5, {a: P0.a, b: P0.b, c: P0.c, far: P0.rateFar, on: P0.rateOn});
		ok('4. the reticle is where the pointer is (the screen\'s middle here)', P0.ptr && Math.abs(P0.H.x - 680) < 2 && Math.abs(P0.H.y - 380) < 2, [P0.ptr, P0.H.x, P0.H.y]);
		/* the wheel magnifies about the pointer: a world under it stays under it */
		await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, d = V.norm(V.sub(TB.pos, D.s.p)), view = {fov: 70 * Math.PI / 180, H: 760}; g.scope.mag = 1; g.scope.f = RiftScope.aimKeeping(d, g.scope.up, 250, -140, view) });
		await move(680 + 250, 380 - 140); await step();
		const W0 = await f.evaluate(() => { const S = RiftDebug.game.scope.S, me = S.all.find(x => x.b == TB); return {sep: me.sep, fov: RiftDebug.fovNow(), mag: RiftDebug.game.scope.mag, x: RiftDebug.scopeHud().x} });
		for (let i = 0; i < 12; i++) { await pg.mouse.wheel(0, -100); await sleep(40) } await step();
		const W1 = await f.evaluate(() => { const D = RiftDebug, S = D.game.scope.S, me = S.all.find(x => x.b == TB); return {sep: me.sep, fov: D.fovNow() * Math.PI / 180, mag: D.game.scope.mag, cover: me.cover, glint: me.glint, thr: D.game.throttle} });
		for (let i = 0; i < 3; i++) { await pg.mouse.wheel(0, 100); await sleep(40) } await step();
		const W2 = await f.evaluate(() => RiftDebug.game.scope.mag);
		ok('5. twelve notches of the wheel in magnify about twenty-three times, the world still under the pointer (within a fiftieth of the view), the throttle untouched; three out come back', Math.abs(W0.x - 930) < 2 && W0.mag == 1 && Math.abs(W1.mag - Math.pow(1.3, 12)) < 0.01 && W1.sep < W1.fov / 50 && W1.thr == 0 && Math.abs(W2 - Math.pow(1.3, 9)) < 0.01, {W0, W1, W2});
		/* not yet a glint: blurred, and a click does nothing */
		await move(680, 380);
		const B1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, d = V.norm(V.sub(TB.pos, D.s.p)); D.scopeAim(d); D.step(2); const me = g.scope.S.all.find(x => x.b == TB); window.FIT = RiftScope.magToFit(me.alpha, 70); D.scopeZoomTo(FIT * 0.4); D.scopeAim(V.norm(V.sub(TB.pos, D.s.p))); D.step(3);
			const H = D.scopeHud(); return {state: H.state, cover: H.cover, prompt: H.prompt, filter: document.getElementById('gl').style.filter, marks: H.marks.filter(m => m.glint).length, rows: H.rows} });
		await shot('scope-blurred'); await pg.mouse.click(fr.x + 680, fr.y + 380); await step();
		const B2 = await f.evaluate(() => ({seen: RiftExplore.observed(RiftDebug.game.P, RiftDebug.game.star.id, TB.name), said: RiftDebug.game.msgs.map(m => m.text).pop()}));
		ok('6. at two fifths of the magnification that fits it the world is no glint: its picture is blurred, the arc shows how much of the circle lies on it, and a click only says to come closer', B1.state != 'glint' && B1.cover > 0.05 && B1.cover < 0.5 && /blur\(/.test(B1.filter) && !B1.marks && !B1.rows && /Magnify/.test(B1.prompt) && !B2.seen && /closer in/.test(B2.said), {B1, B2});
		/* a glint: click */
		const C1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v; D.scopeZoomTo(FIT * 1.1); D.scopeAim(V.norm(V.sub(TB.pos, D.s.p))); D.step(3); const H = D.scopeHud(); return {state: H.state, cover: H.cover, prompt: H.prompt, marks: H.marks.filter(m => m.glint).length, filter: document.getElementById('gl').style.filter, left: D.scene.bodies.filter(b => b.kind == 'planet' && !RiftExplore.observed(g.P, g.star.id, b.name)).length} });
		await shot('scope-glint');
		ok('7. magnified until the inner circle lies on it: a pulsing glint on the world, the circle amber, "Click to observe", still blurred', C1.state == 'glint' && C1.cover >= 0.8 && C1.marks == 1 && C1.prompt == 'Click to observe' && /blur\(/.test(C1.filter), C1);
		await f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); await pg.mouse.click(fr.x + 680, fr.y + 380); await step(3);
		const C2 = await f.evaluate(() => { const D = RiftDebug, g = D.game, H = D.scopeHud(), X = RiftExplore; return {seen: X.observed(g.P, g.star.id, TB.name), surveyed: X.surveyed(g.P, g.star.id, TB.name), tele: !!(g.P.explore.tele && g.P.explore.tele[X.keyOf(g.star.id, TB.name)]), msgs: g.msgs.map(m => m.text), state: H.state, name: H.name, sub: H.sub, rows: H.rows, filter: document.getElementById('gl').style.filter, panel: g.scopeShown && g.scopeShown.panel, mark: H.marks.find(m => m.seen),
			left: D.scene.bodies.filter(b => b.kind == 'planet' && !X.observed(g.P, g.star.id, b.name)).length, fired: g.shots ? g.shots.length : 0} });
		await shot('scope-observed');
		const row = k => (C2.rows || []).find(r => r[0] == k);
		ok('8. the click observes it: recorded (and surveyed, as from close by), told, one world fewer to find', C2.seen && C2.surveyed && C2.tele && C2.msgs.some(m => /^Observed: /.test(m)) && C2.msgs.some(m => /^Survey of /.test(m)) && C2.left == C1.left - 1, C2);
		ok('9. observed, its picture is sharp and its readout stands at the right of the reticle: its name, type, distance, size, gravity, temperature, air, orbit, life and resources', C2.state == 'seen' && C2.filter == '' && C2.name == C2.mark.name && /OBSERVED/.test(C2.sub) && C2.panel && C2.panel.x > 680 + 0.3 * 760 * 0.5 && ['Type', 'Distance', 'Radius', 'Mass', 'Gravity', 'Temperature', 'Atmosphere', 'Orbit', 'Life', 'Data'].every(row) && C2.rows.length >= 13, {rows: C2.rows, panel: C2.panel, state: C2.state});
		/* observed worlds are quiet; a world with ruins is seen but kept for a visit */
		const R = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, X = RiftExplore, quiet = !g.scope.S.near || g.scope.S.near.b != TB;
			const b = D.scene.bodies.find(x => x.kind == 'planet' && !x.parent && x != TB && !X.observed(g.P, g.star.id, x.name)); b.src.ruins = true; g.msgs.length = 0; const d = V.norm(V.sub(b.pos, D.s.p)); g.scope.mag = 1; D.scopeAim(d); D.step(2); const me = g.scope.S.all.find(x => x.b == b); D.scopeZoomTo(RiftScope.magToFit(me.alpha, 70) * 1.15); D.scopeAim(V.norm(V.sub(b.pos, D.s.p))); D.step(2); const gl = !!g.scope.S.glint && g.scope.S.glint.b == b; D.scopeClick(); D.step(2);
			const H = D.scopeHud(), out = {quiet, gl, seen: X.observed(g.P, g.star.id, b.name), surveyed: X.surveyed(g.P, g.star.id, b.name), msgs: g.msgs.map(m => m.text), ruins: (H.rows || []).find(r => r[0] == 'Ruins'), cans: g.cans.length, sub: H.sub}; delete b.src.ruins; return out });
		ok('10. an observed world pings no more; a world with ruins is observed and its ruins told, but its survey (and its cache) wait for a visit', R.quiet && R.gl && R.seen && !R.surveyed && R.msgs.some(m => /Ruins of an earlier people/.test(m)) && R.ruins && /close by/.test(R.ruins[1]) && R.cans == 0 && R.sub == 'OBSERVED', R);
		/* panning by the pointer at an edge */
		await move(1356, 380); const E = await f.evaluate(() => { const D = RiftDebug, g = D.game, f0 = g.scope.f.slice(), B = RiftScope.basis(f0, g.scope.up); D.step(30); const f1 = g.scope.f; return {right: f1.reduce((t, v, i) => t + v * B.r[i], 0), ang: Math.acos(Math.min(1, f1.reduce((t, v, i) => t + v * f0[i], 0))), fov: D.fovNow() * Math.PI / 180, x: D.scopeHud().x} });
		ok('11. the pointer at the right edge turns the telescope to the right, by a share of what it shows', E.right > 0 && E.ang > E.fov * 0.2 && E.ang < E.fov * 0.6 && E.x > 1340, E);
		await move(680, 380);
		/* stowed: by its key, by the throttle, by leaving cruise */
		const Z = await f.evaluate(() => { const D = RiftDebug, g = D.game, out = {}; D.toggleScope(); out.key = !g.scope; D.toggleScope(); out.again = !!g.scope; g.throttle = 0.4; D.step(2); out.thr = [!g.scope, g.msgs.map(m => m.text).pop()]; g.throttle = 0; D.step(2); D.toggleScope(); g.cruise.on = false; D.step(2); out.drop = !g.scope; out.fov = D.fovNow(); out.filter = document.getElementById('gl').style.filter; return out });
		ok('12. its key stows it; so does the throttle ("the ship is under way") and leaving cruise; the view is the game\'s own again', Z.key && Z.again && Z.thr[0] && /under way/.test(Z.thr[1]) && Z.drop && Math.abs(Z.fov - 70) < 0.01 && Z.filter == '', Z);
		/* the help and the other languages */
		const L = await f.evaluate(() => { const rows = RiftDebug.helpRows ? RiftDebug.helpRows() : null; RiftI18n.setLang('ja'); const o = ['Telescope', 'Click to observe', 'Gravity', 'Living world'].map(x => RiftI18n.T(x)).join('|'); RiftI18n.setLang('en'); return {o, key: RG.bindings().scope, act: RiftSettings.ACTION ? RiftSettings.ACTION.scope : null} });
		ok('13. bound to [ (to be changed in Settings, Controls: "Telescope (in cruise, at the lowest speed)"); its words in the other languages (Japanese here)', L.o == '望遠鏡|クリックで観測|重力|生命のある世界' && L.key && L.key[0] == 'BracketLeft', L);
		ok('14. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
