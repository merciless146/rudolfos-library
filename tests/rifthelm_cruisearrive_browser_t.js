/* Rifthelm (the owner, 2026-12-25), in Chromium (Playwright): a jump ends in cruise at its lowest speed; routes by the
   fewest jumps or the least fuel, from the map's card and Settings; the map's line perforated past the fuel; no errors.
     node tests/rifthelm_cruisearrive_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8805)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, to = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 8).filter(k => k.id != g.star.id)[0]; g.msgs.length = 0; g.cruise.on = false; g.throttle = 0.6; D.arriveBy(to); D.step(30);
			return {star: g.star.id == to.id, on: g.cruise.on, thr: g.throttle, v: g.cruise.v, lim: RiftScene.cruiseLimit(D.scene, D.s.p), said: g.msgs.some(m => /lowest speed/.test(m.text)), docked: g.docked} });
		ok('1. a jump ends in cruise, not in normal space: the throttle at nothing, the speed cruise\'s lowest (a fiftieth of what is allowed there), and the ship says so', A.star && A.on && A.thr == 0 && A.v > 0 && A.v <= A.lim * 0.021 + 60 && A.said, A);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(600); return {on: g.cruise.on, v: g.cruise.v, lim: RiftScene.cruiseLimit(D.scene, D.s.p)} });
		ok('2. and stays there, at that speed, until the pilot does something', B.on && B.v <= B.lim * 0.021 + 60, B);
		/* where there is no cruise to be had, in normal space as before */
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, was = RiftScene.massLocked; RiftScene.massLocked = () => true; const to = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 8).filter(k => k.id != g.star.id)[0]; D.arriveBy(to); RiftScene.massLocked = was; const o = {on: g.cruise.on, v: Math.hypot(...D.s.v)}; return o });
		ok('3. arriving inside a mass lock: in normal space, at rest', !C.on && C.v == 0, C);
		/* routes */
		const R = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel; T.lanes(); D.map.ready = true; const jr = D.jumpRange(); let to = null; for (const c of RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, jr * 6).filter(k => k.d > jr * 2.5).sort((a, b) => b.d - a.d).slice(0, 60)) { const r1 = T.route(g.star, c, jr, g.home.id), r2 = r1.ok && T.route(g.star, c, jr, g.home.id, 'fuel'); if (r2 && r2.ok && r2.jumps > r1.jumps && r1.jumps >= 3) { to = c; break } } g.fuelU = D.ship.cells; g.msgs.length = 0;
			g.settings.controls.routeBy = 'jumps'; D.plot(to); const a = {by: g.route.by, jumps: g.route.jumps, fuel: g.route.fuel, said: g.msgs.map(m => m.text).pop()};
			g.settings.controls.routeBy = 'fuel'; D.plot(to); const b = {by: g.route.by, jumps: g.route.jumps, fuel: g.route.fuel, said: g.msgs.map(m => m.text).pop()}; window.TO = to; return {a, b} });
		ok('4. a route by the fewest jumps, then by the least fuel: more jumps, less fuel, and each says which it is', R.a.by == 'jumps' && R.b.by == 'fuel' && R.b.jumps > R.a.jumps && R.b.fuel < R.a.fuel && /fewest jumps/.test(R.a.said) && /least fuel/.test(R.b.said), R);
		/* the map: the card's button, and the line */
		const M1 = await f.evaluate(async () => { const D = RiftDebug, g = D.game; g.fuelU = D.ship.cells * 0.5; D.openMap(); D.map.sel = TO; D.map.info = null; D.step(1);
			const b = D.map.buttons.find(x => x.act == 'routeBy'), dry = RiftTravel.dry(g.route.legs, D.map.range, D.map.fuel).at; return {b: b && b.label, dryAt: D.map.dryAt, dry, legs: g.route.legs.length, x: b && b.x + b.w / 2, y: b && b.y + b.h / 2} });
		await shot('map-fuel');
		ok('5. the map with half a tank: the route\'s line is perforated from the leg the fuel cannot make, and the card has a button saying what routes go by', M1.b == 'Route by: Least fuel' && M1.dry > 0 && M1.dry < M1.legs && M1.dryAt == M1.dry, M1);
		const fr = await (await pg.$('#f')).boundingBox(); await pg.mouse.click(fr.x + M1.x, fr.y + M1.y); await sleep(300); await f.evaluate(() => RiftDebug.step(1));
		const M2 = await f.evaluate(() => { const D = RiftDebug, g = D.game, b = D.map.buttons.find(x => x.act == 'routeBy'); return {b: b && b.label, by: g.route && g.route.by, set: g.settings.controls.routeBy, jumps: g.route && g.route.jumps, dryAt: D.map.dryAt} });
		await shot('map-jumps');
		ok('6. the button pressed: routes go by the fewest jumps, kept in the settings, and the route is plotted again that way', M2.b == 'Route by: Fewest jumps' && M2.by == 'jumps' && M2.set == 'jumps' && M2.jumps == R.a.jumps, M2);
		const M3 = await f.evaluate(async () => { const D = RiftDebug, g = D.game; g.fuelU = D.ship.cells; D.map.fuel = g.fuelU / RiftFuel.stockUnits(D.ship); const far = RiftTravel.dry(g.route.legs, D.map.range, D.map.fuel).at; g.fuelU = 0.01; D.step(1); return {far, none: D.map.dryAt} });
		ok('7. with next to no fuel the whole line is perforated', M3.none == 0, M3);
		await f.evaluate(() => RiftDebug.closeMap());
		/* Settings */
		await f.evaluate(() => RG.pause()); await f.waitForSelector('#ovBtns button'); await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => /Settings/.test(b.textContent)).click()); await f.waitForSelector('.st-tabs, [data-page]');
		const S1 = await f.evaluate(async () => { const tab = [...document.querySelectorAll('button, [data-page]')].find(b => /^Controls$/.test(b.textContent.trim())); if (tab) tab.click(); await new Promise(r => setTimeout(r, 200)); const e = document.querySelector('[data-set="controls.routeBy"]'); if (!e) return null;
			const o = {label: e.closest('.st-row').querySelector('label').textContent, v: e.value, opts: [...e.options].map(x => x.textContent).join('|')}; e.value = 'fuel'; e.dispatchEvent(new Event('change', {bubbles: true})); o.set = RiftDebug.game.settings.controls.routeBy;
			o.kept = RiftSettings.sanitise({controls: {routeBy: 'fuel'}}, [], ['en']).controls.routeBy + ',' + RiftSettings.sanitise({controls: {routeBy: 'x'}}, [], ['en']).controls.routeBy + ',' + RiftSettings.sanitise({}, [], ['en']).controls.routeBy; return o });
		ok('8. Settings, Controls: "Routes plotted by", Fewest jumps or Least fuel; kept, and an old save plots by the fewest jumps', S1 && S1.label == 'Routes plotted by' && S1.v == 'jumps' && S1.opts == 'Fewest jumps|Least fuel' && S1.set == 'fuel' && S1.kept == 'fuel,jumps,jumps', S1);
		const de = await f.evaluate(() => { RiftI18n.setLang('de'); const o = ['Routes plotted by', 'Fewest jumps', 'Least fuel'].map(x => RiftI18n.T(x)).join('|'); RiftI18n.setLang('en'); return o });
		ok('9. its words in the other languages (German here)', de == 'Routen geplant nach|Wenigste Sprünge|Wenigster Treibstoff', de);
		ok('10. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
