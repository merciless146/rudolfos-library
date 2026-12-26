/* Rifthelm: names of one's own in the game (naming.js; plan Part 7; the owner, 2026-12-25), in Chromium (Playwright): at the
   pilot's own colony port the colonial office lists what may be named; Keep names the star, its worlds and the port, on the
   port's screens and in space; a taken name and a profane one are refused; Random fills the box; an empty box gives the default
   back; no errors.     node tests/rifthelm_naming_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8890)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day);
			const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => s.id != g.star.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 2);
			const c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'station', world: Co.portWorld(star), stage: 'done', opens: d - 5, paid: d - 5, last: d, builds: [], points: {t2: 0, t3: 0}, pop: 2000, treas: 9000, need: {}, got: {}};
			g.P.colonies = (g.P.colonies || []).concat([c]); window.COL = c; window.STAR = star; window.GEN = star.name;
			D.enterStar(star); g.cruise.on = false; D.step(2); D.dock(); D.step(2);
			return {docked: g.docked, gen: star.name, world: c.world, def: RiftSectors.label(star), title: document.querySelector('#port').textContent.slice(0, 200)} });
		await f.click('#port [data-screen="contacts"]'); await sleep(200); await f.click('#port button[data-screen="colonies"]'); await sleep(300);
		const key = k => A_id + '|' + k; const A_id = await f.evaluate(() => STAR.id);
		const B = await f.evaluate(() => { const rows = [...document.querySelectorAll('#port [data-nrow]')]; return {n: rows.length, kinds: rows.map(r => r.querySelector('span').textContent.split(' · ')[0]), star: rows[0] && rows[0].querySelector('span').textContent, btns: rows[0] ? [...rows[0].querySelectorAll('button')].map(b => b.textContent) : [], worlds: RiftGalaxy.system(STAR).planets.length} });
		ok('1. docked at the pilot\'s own port, the colonial office lists what may be named: the star, the port and each world, each with a box, Random and Keep; the unnamed star reads by its default name', A.docked && B.n >= B.worlds + 2 && B.kinds[0] == 'The star and its system' && B.kinds[1] == 'Your port' && B.btns.join() == 'Random,Keep' && B.star == 'The star and its system · ' + A.def, {A, B});
		await shot('names-list');
		const type = async (k, v) => { await f.fill('#port input[data-name="' + k + '"]', v); await f.click('#port [data-nrow="' + k + '"] [data-act="nameset"]'); await sleep(250); return f.evaluate(() => RiftDebug.game.msgs.slice(-1)[0].text) };
		const m1 = await type(key('*'), 'Haven');
		const C = await f.evaluate(() => { const g = RiftDebug.game, t = document.getElementById('port').textContent; return {rec: g.P.explore.names[STAR.id + '|*'], head: (document.querySelector('#port h1, #port .pt-top') || document.getElementById('port')).textContent.slice(0, 120), gen: t.includes(GEN), haven: (t.match(/Haven/g) || []).length, world: t.includes('Haven ' + COL.world.split(' ').pop()), val: document.querySelector('#port input[data-name="' + STAR.id + '|*"]').value} });
		ok('2. Keep: the star is named ("Named: Haven"), the record has it, and the port\'s screens read by it at once: the system, its worlds, the port (the generated name is nowhere in the text)', /Named: Haven/.test(m1) && C.rec == 'Haven' && !C.gen && C.haven > 3 && C.world && C.val == 'Haven', {m1, C});
		const m2 = await type(key('@'), 'Free Harbour'), m3 = await type(key(A.world), 'Haven'), m4 = await type(key(A.world), 'Canis'), m5 = await type(key(A.world), 'Sh1t Hole'), m6 = await type(key(A.world), 'Eden');
		const E = await f.evaluate(() => { const g = RiftDebug.game, n = g.P.explore.names; return {n, top: document.getElementById('port').textContent.slice(0, 60)} });
		ok('3. the port named; for a world, a name the pilot already used and a sector\'s are refused as taken, a profane one as not allowed, and a free one is kept', /Named: Free Harbour/.test(m2) && /taken/.test(m3) && /taken/.test(m4) && /not allowed/.test(m5) && /Named: Eden/.test(m6) && E.n[key('@')] == 'Free Harbour' && E.n[key(A.world)] == 'Eden' && /Free Harbour/.test(E.top), {m2, m3, m4, m5, m6, E});
		await shot('named');
		/* Random */
		const other = await f.evaluate(() => RiftGalaxy.system(STAR).planets.find(p => p.name != COL.world).name);
		await f.click('#port [data-nrow="' + key(other) + '"] [data-act="namernd"]'); await sleep(250); const r1 = await f.evaluate(k => document.querySelector('#port input[data-name="' + k + '"]').value, key(other));
		await f.click('#port [data-nrow="' + key(other) + '"] [data-act="namernd"]'); await sleep(250); const r2 = await f.evaluate(k => document.querySelector('#port input[data-name="' + k + '"]').value, key(other));
		const kept = await f.evaluate(k => RiftDebug.game.P.explore.names[k], key(other));
		await f.click('#port [data-nrow="' + key(other) + '"] [data-act="nameset"]'); await sleep(250); const kept2 = await f.evaluate(k => RiftDebug.game.P.explore.names[k], key(other));
		ok('4. Random puts a name in the box, a new one each press, allowed; nothing is named until Keep', r1 && r2 && r1 != r2 && kept === undefined && kept2 == r2 && /^[A-Z][a-z]+$/.test(r2), {r1, r2, kept, kept2});
		/* in space */
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(300);
		const H = await f.evaluate(() => { const D = RiftDebug, g = D.game, S = RiftSectors; D.step(30); D.requestDock(); D.step(2); const st = D.scene.station, nav = D.navList().map(x => S.show(x.name || ''));
			return {docked: g.docked, st: st.name, shown: S.show(st.name), said: g.msgs.slice(-3).map(m => m.text), nav, star: S.show(STAR.name), world: S.show(COL.world)} });
		ok('5. launched: the port answers by its name ("Free Harbour: clearance granted"); the navigation list has Haven, Eden and Free Harbour, and no generated name', !H.docked && H.shown == 'Free Harbour' && H.said.some(m => /^Free Harbour: /.test(m) || /Free Harbour/.test(m)) && H.star == 'Haven' && H.world == 'Eden' && H.nav.includes('Eden') && H.nav.includes('Free Harbour') && !H.nav.some(n => n.includes(A.gen)), H);
		await f.evaluate(() => { RiftDebug.step(2) }); await shot('in-space');
		/* the default back */
		const I = await f.evaluate(() => { const D = RiftDebug, g = D.game, r = RiftNaming.set(g.P, STAR.id + '|*', ''), r2 = RiftNaming.set(g.P, STAR.id + '|@', ''); return {r, r2, star: RiftSectors.show(STAR.name), st: RiftSectors.show(D.scene.station.name), def: RiftSectors.label(STAR), world: RiftSectors.show(COL.world)} });
		ok('6. an empty name gives the default back: the system by its default name again, the port by its world\'s (which keeps its own name)', I.r.ok && I.r.name === null && I.star == I.def && I.st == 'Eden Lantern' && I.world == 'Eden', I);
		ok('7. no errors', errs.length == 0, errs.slice(0, 3));
	} catch (e) { ok('ran', false, String(e.stack || e).slice(0, 600)) }
	await G.close(); done();
})();
