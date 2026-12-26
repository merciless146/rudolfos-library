/* Rifthelm: a pilot's own drydock in the game (colonies.js FAC.drydock; plan Part 8; the owner, 2026-12-25), in Chromium
   (Playwright): a colony's port has no drydock until its pilot builds one; built, it stands by the port and an X-Large ship docks
   there; the colony's screen offers it, on the port and alongside it; no errors.
     node tests/rifthelm_drydockbuild_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8875)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		/* a colony of the pilot's, its station finished, at a star nobody holds */
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day);
			const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => s.id != g.star.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 2);
			const c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'station', world: Co.portWorld(star), stage: 'done', opens: d - 5, paid: d - 5, last: d, builds: [], points: {t2: 1, t3: 0}, pop: 2000, treas: 9000, need: {}, got: {}};
			g.P.colonies = (g.P.colonies || []).concat([c]); window.COL = c; window.STAR = star;
			D.enterStar(star); g.cruise.on = false; D.step(2);
			return {port: !!g.port, colony: g.port && g.port.colony, dry: g.port && g.port.drydock, st: !!D.scene.station, dd: !!D.drydock, pop: RiftTravel.population(star, g.day, 0)} });
		ok('1. a pilot\'s colony port without a drydock: the port stands alone', A.port && A.colony && A.dry === false && A.st && !A.dd, A);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, c = COL, r = Co.startBuild(c, STAR, 'drydock', c.world, 'orbit', g.day);
			D.enterStar(STAR); D.step(2); const mid = !!D.drydock; g.P.cargo = Object.assign(g.P.cargo || {}, r.build ? r.build.need : {}); const dl = Co.deliverBuilds(g.P, c, g.day);
			D.enterStar(STAR); g.cruise.on = false; D.step(2); const V = RiftScene.v, st = D.scene.station, dd = D.drydock;
			return {ok: r.ok, why: r.why, mid, done: dl.done.length, has: Co.hasDrydock(c), dry: g.port.drydock, dd: !!dd, name: dd && dd.name, port: st.name, d: dd && V.len(V.sub(dd.c, st.c)), nav: !!dd && D.navList().includes(dd)} });
		ok('2. ordered on the standing port: nothing in the sky while it is being built; its goods delivered, the drydock stands 1.75 km from the port, named for it', B.ok && !B.mid && B.done == 1 && B.has && B.dry === true && B.dd && B.name == B.port + ' Drydock' && B.d >= 1500 && B.d <= 2000 && B.nav, B);
		await shot('built-drydock');
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, dd = D.drydock; D.useShip('leviathan'); g.npcs.length = 0; g.msgs.length = 0;
			D.s.p = V.add(dd.c, V.add(V.mul(dd.axis, dd.def.dock.z + 2500), V.mul(dd.x, 200))); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(dd.axis, -1), dd.y); g.ap = null; D.step(2); D.requestDock(); D.step(2);
			const cl = g.clearance, said = g.msgs.map(m => m.text); D.ship.autopilot = true; if (!g.ap) D.apEngage('dock'); let n = 0; while (!g.docked && n < 60 * 240) { D.step(60, false); n += 60 }
			return {size: D.ship.size, cl, said, docked: g.docked, at: g.dockedAt, secs: n / 60, hull: g.pcs && g.pcs.hull / g.pcs.hullMax, open: !!document.querySelector('#port [data-screen="launch"]')} });
		ok('3. an X-Large ship is cleared to the pilot\'s drydock by its own controller, and the autopilot docks it there, undamaged, with the port\'s screens', C.size == 'XL' && C.cl && C.cl.port == 'drydock' && C.said.some(m => /Drydock: clearance granted, berth \d+/.test(m)) && C.docked && C.at == 'drydock' && C.hull > 0.99 && C.open, C);
		await shot('docked-at-built-drydock');
		/* the colony's screen, at its own port */
		await f.click('#port [data-screen="contacts"]'); await sleep(200); await f.click('#port button[data-screen="colonies"]'); await sleep(300);
		const E = await f.evaluate(() => { const sel = document.querySelector('#port select[data-pick="fac"]'), has = !!sel && [...sel.options].some(o => o.value == 'drydock' && /Drydock · tier 2/.test(o.textContent));
			if (sel) { sel.value = 'drydock'; sel.dispatchEvent(new Event('input', {bubbles: true})); sel.dispatchEvent(new Event('change', {bubbles: true})) } return {has} });
		await sleep(300);
		const E2 = await f.evaluate(() => ({text: (document.querySelector('#port .pt-main') || document.getElementById('port')).textContent, built: /Drydock/.test([...document.querySelectorAll('#port .pt-main li, #port .pt-main .pt-rep, #port .pt-main p')].map(x => x.textContent).join('|'))}));
		ok('4. the colony\'s screen lists the Drydock among the facilities; chosen again, it says the port has its drydock', E.has && /This port has its drydock/.test(E2.text), E);
		await shot('colony-screen');
		/* alongside a port still being built: the offer on the colony's card, and what it adds */
		const H = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day);
			const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => s.id != g.star.id && s.id != STAR.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 1);
			const c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'station', world: Co.portWorld(star), stage: 'building', due: d + 60, beaconBy: d + 20, need: {Iron: 300}, got: {}, fee: 0};
			g.P.colonies.push(c); window.COL2 = c; return true });
		await f.click('#port [data-screen="station"]'); await sleep(200); await f.click('#port [data-screen="contacts"]'); await sleep(200); await f.click('#port button[data-screen="colonies"]'); await sleep(300);
		const I = await f.evaluate(() => { const b = document.querySelector('#port [data-act="withdry"]'); return {btn: !!b, label: b && b.textContent, n: document.querySelectorAll('#port [data-act="withdry"]').length} });
		if (I.btn) await f.click('#port [data-act="withdry"]'); await sleep(300);
		const J = await f.evaluate(() => ({dry: COL2.dry, need: Object.values(COL2.need).reduce((a, b) => a + b, 0), btn: !!document.querySelector('#port [data-act="withdry"]'), text: /With a drydock, for Large and X-Large ships: built with the port/.test(document.getElementById('port').textContent), said: RiftDebug.game.msgs.map(m => m.text).slice(-2)}));
		ok('5. a port still being built offers "Add a drydock to this order (+4,000 t)", once; taken, the order grows by 4,000 t and the card says "With a drydock"', I.btn && I.n == 1 && /Add a drydock to this order \(\+4,000 t\)/.test(I.label) && J.dry == 'with' && J.need == 4300 && !J.btn && J.text, {I, J});
		await shot('alongside');
		ok('6. no errors', errs.length == 0, errs.slice(0, 3));
	} catch (e) { ok('ran', false, String(e.stack || e).slice(0, 600)) }
	await G.close(); done();
})();
