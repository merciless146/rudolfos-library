/* Rifthelm's sectors in the game (sectors.js; the owner, 2026-12-25), in Chromium (Playwright): the map's Grid button and the
   grid; a star's sector on its card; an unclaimed system shown by its sector's name in the messages, on the HUD and on the map,
   while a save keeps the generated names; no errors.
     node tests/rifthelm_sectors_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8895)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	const fr = await (await pg.$('#f')).boundingBox();
	try {
		/* the map: the Grid button, the grid, the card */
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game; RiftTravel.lanes(); D.map.ready = true; D.openMap(); D.map.sel = g.star; D.map.info = null; D.step(1);
			const b = D.map.buttons.find(x => x.act == 'grid'), sec = RiftSectors.sectorAt([g.star.x, g.star.y, g.star.z]); return {b: b && {label: b.label, x: b.x + b.w / 2, y: b.y + b.h / 2}, n: D.map.buttons.filter(x => ['close', 'home', 'route', 'grid', 'out', 'in'].includes(x.act)).length, grid: !!D.map.grid, shown: D.map.gridShown, card: D.map.info.sector, sec: sec.name, home: g.star.name} });
		ok('1. the star map has a Grid button beside Route, off to begin with; a star\'s card names its sector and where it is in it', A.b && A.b.label == 'Grid' && A.n == 6 && !A.grid && !A.shown && new RegExp('^' + A.sec + ' Sector · [\\d.]+, [\\d.]+, [\\d.]+ pc$').test(A.card), A);
		await pg.mouse.click(fr.x + A.b.x, fr.y + A.b.y); await sleep(300);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.map.zoom(40); D.step(1); const near = D.map.gridShown; D.map.zoom(1 / 40); D.step(1); return {grid: D.map.grid, set: g.settings.mapGrid, near, here: RiftSectors.sectorAt(D.map.focus).name, D: D.map.D} });
		await f.evaluate(() => { RiftDebug.map.zoom(40); RiftDebug.step(1) }); await shot('sectors-grid');
		ok('2. pressed: the grid of 100 pc sectors is drawn in the layer the view is in, with the sectors\' names, the view\'s own among them; the choice is kept in the settings', B.grid && B.set === true && B.near && B.near.size == 100 && B.near.here == B.here && B.near.names.includes(B.here) && B.near.names.length >= 4 && B.near.names.every(n => /^[A-Z][a-z]+$/.test(n)), B);
		await pg.mouse.click(fr.x + A.b.x, fr.y + A.b.y); await sleep(300);
		const C = await f.evaluate(() => { const D = RiftDebug; D.step(1); const o = {grid: D.map.grid, shown: D.map.gridShown, set: D.game.settings.mapGrid}; D.closeMap(); return o });
		ok('3. pressed again: off, and nothing drawn', !C.grid && !C.shown && C.set === false, C);
		/* an unclaimed system */
		const W0 = await f.evaluate(() => { const D = RiftDebug, g = D.game, Se = RiftSectors; const wild = RiftGalaxy.starsNear(150, 20, 10, 8).find(s => Se.unclaimed(s) && RiftGalaxy.system(s).planets.length >= 2); g.msgs.length = 0; D.arriveBy(wild); D.step(3);
			const gen = wild.name, label = Se.label(wild), nav = D.navHud ? null : null, pl = D.scene.bodies.filter(b => b.kind == 'planet' && !b.parent)[0]; g.nav = pl; D.step(2); window.WILD = wild;
			return {gen, label, msgs: g.msgs.map(m => m.text), star: g.star.name, planet: pl.name, saved: JSON.stringify(g.star.name)} });
		ok('4. arriving in an unclaimed system: the ship names it by its sector and its place there, never by its generated name', W0.msgs.some(m => m.startsWith('Arrived: ' + W0.label + ' · unclaimed space')) && !W0.msgs.some(m => m.includes(W0.gen)) && /^[A-Z][a-z]+ Sector \d{4}-\d{4}-\d{4}$/.test(W0.label), W0);
		ok('5. underneath, the system and its worlds keep their generated names (what a save holds)', W0.star == W0.gen && W0.planet.startsWith(W0.gen + ' '), W0);
		/* on the HUD and the map: read the canvas's text as it is drawn */
		const drawn = async fn => f.evaluate(async fn => { const P = CanvasRenderingContext2D.prototype, was = P.fillText, got = []; P.fillText = function (t) { got.push(String(t)); return was.apply(this, arguments) }; try { await (0, eval)(fn)() } finally { P.fillText = was } return got }, fn);
		const H1 = await drawn('async () => { RiftDebug.step(2) }');
		ok('6. on the HUD the navigation target, a world of that system, reads by the sector name', H1.some(t => t.includes(W0.label + W0.planet.slice(W0.gen.length))) && !H1.some(t => t.includes(W0.gen)), H1.filter(t => t.includes(W0.label) || t.includes(W0.gen)).slice(0, 6));
		await shot('sectors-hud');
		const M1 = await drawn('async () => { const D = RiftDebug; D.openMap(); D.map.sel = WILD; D.map.info = null; D.step(1) }');
		ok('7. on the map its card is headed by the sector name, and says "Unclaimed space" and its sector', M1.includes(W0.label) && !M1.some(t => t.includes(W0.gen)) && M1.some(t => t == 'Unclaimed space') && M1.some(t => t.startsWith(W0.label.split(' ')[0] + ' Sector · ')), M1.filter(t => /Sector|Unclaimed/.test(t) || t.includes(W0.gen) || t.includes(W0.label)));
		await shot('sectors-card');
		const O1 = await drawn('async () => { const D = RiftDebug; D.map.setTab("orrery", WILD); D.step(1) }');
		ok('8. and in the orrery', O1.some(t => t.includes(W0.label)) && !O1.some(t => t.includes(W0.gen)), O1.filter(t => t.includes(W0.gen) || t.includes(W0.label)).slice(0, 6));
		await f.evaluate(() => RiftDebug.closeMap());
		/* a claimed system is as it was */
		const K = await f.evaluate(() => { const D = RiftDebug, g = D.game, home = RiftTravel.starNear(RiftFactions.majors()[0].at); g.msgs.length = 0; D.arriveBy(home); D.step(2); return {name: home.name, msgs: g.msgs.map(m => m.text), wild: RiftSectors.unclaimed(home)} });
		ok('9. a system in a power\'s space keeps its own name', !K.wild && K.msgs.some(m => m.startsWith('Arrived: ' + K.name + ' ·')), K);
		/* (plan Part 3) a page's text: the port screens are written through this */
		const Pg = await f.evaluate(() => { const Se = RiftSectors, gen = WILD.name, el = document.createElement('div'); el.innerHTML = '<h2 data-world="' + gen + ' b">' + gen + ' b Outpost</h2><p>Welcome to <b>' + gen + '</b>. <button data-act="go" data-star="' + gen + '">Launch</button></p><input value="' + gen + '">';
			const n = Se.showIn(el), label = Se.label(WILD); const out = {n, h2: el.querySelector('h2').textContent, b: el.querySelector('b').textContent, attr: el.querySelector('h2').dataset.world, star: el.querySelector('button').dataset.star, input: el.querySelector('input').value, gen, label, btn: el.querySelector('button').textContent};
			RiftI18n.setLang('ja'); out.ja = Se.label(WILD); out.jaShow = Se.show('Arrived: ' + gen); out.word = Se.word(); RiftI18n.setLang('en'); out.en = Se.show('Arrived: ' + gen); return out });
		ok('9a. a page\'s text shows the sector name (a heading, a word in bold), while its attributes and a box\'s contents keep the generated one, and other text is left alone', Pg.n == 2 && Pg.h2 == Pg.label + ' b Outpost' && Pg.b == Pg.label && Pg.attr == Pg.gen + ' b' && Pg.star == Pg.gen && Pg.input == Pg.gen && Pg.btn == 'Launch', Pg);
		ok('9b. the word Sector is in the game\'s language (Japanese here), the genus and the numbers the same; back in English it reads as before', Pg.word == 'セクター' && Pg.ja == Pg.label.replace(' Sector ', ' セクター ') && Pg.jaShow == 'Arrived: ' + Pg.ja && Pg.en == 'Arrived: ' + Pg.label, Pg);
		ok('10. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
