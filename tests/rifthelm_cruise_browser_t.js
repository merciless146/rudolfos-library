/* Rifthelm 0.9.87's cruise as a space of its own, in Chromium (Playwright): docs/plan-rifthelm-cruise.md, Part 1.
     node tests/rifthelm_cruise_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8781)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		/* (these scenes were laid out for a limit that is the plain distance to the nearest surface, and what they check is how ships in
		   cruise see, scan and catch one another, not the limit: so they are flown with the spheres' freeing switched off. The limit
		   itself, and such meetings under it, are checked in rifthelm_noterules_t.js and rifthelm_cruisespheres_browser_t.js) */
		await f.evaluate(() => { RiftScene.SOI.free = 1 });
		/* a ship of normal space beside you, targeted, as you enter cruise */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; open0();
			D.place([{role: 'trader', faction: g.P.origin, ship: RiftShips.ships().find(h => h.id == 'caravel'), where: 'arrival', range: 900, ai: 'hold', id: 'near1'}]);
			const n = g.npcs[0]; g.tgt = n; D.step(2); const before = {inst: D.instList().includes(n), blips: g.hudData.scanner.blips.length, items: D.game.lod && true};
			const c = ahead('trader', 'mule', 3, 1, 5); g.cruise.on = false; D.step(2); const out = {inst: D.instList().includes(c.n), see: c.see};
			g.tgt = n; g.npcs[0].s.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 30000)); g.cruise = {on: false, v: 0, charge: 0.01}; D.step(3);
			return {before, out, on: g.cruise.on, tgt: g.tgt === null, said: g.msgs.map(m => m.text).filter(t => /left behind/.test(t)), inst: D.instList().includes(n), blips: g.hudData.scanner.blips.length, npcs: g.npcs.length};
		});
		ok('1. in normal space its ships are there and those in cruise are not', A.before.inst && A.before.blips == 1 && !A.out.inst && !A.out.see, A);
		ok('2. going into cruise lets a ship target go, and says so; that ship is neither a target nor on the scanner', A.on && A.tgt && A.said.length == 1 && !A.inst && A.blips == 0 && A.npcs == 1, A);
		const B = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; D.cru.K.C.list.length = 0; open0(); cruise(0.5);
			window.t1 = ahead('trader', 'caravel', 3, 1, 7); window.fast = ahead('patrol', 'kestrel', 4, 6, 16); window.slow = ahead('smuggler', 'jackal', 2, 0.05, -5); window.pir = ahead('pirate', 'corsair', 5, 1, -11);
			D.step(4); g.tgt = t1.n; D.step(20);
			const T = g.hudData.target;
			return {see: [t1, fast, slow, pir].map(c => c.see), names: D.instList().filter(x => x.kind == 'ship').length, inst: [t1, fast, slow, pir].map(c => D.instList().includes(c.n)), blips: g.hudData.scanner.blips.length, range: g.hudData.scanner.range, v: g.cruise.v, marks: g.hudData.cruisers.map(m => m.name), T: {name: T.name, on: T.on, note: T.note, dist: T.dist, wire: T.wire && T.wire.n, arrows: !!T.arrows}, low: g.hudData.lowProfile};
		});
		ok('3. in cruise: ships at like speeds are seen and can be targeted; a much faster one is a streak that cannot; a much slower one is not there at all', B.see.join() == 'seen,streak,,seen' && B.inst.join() == 'true,false,false,true' && B.names == 2 && B.blips == 2, B);
		ok('4. the scanner reaches as far as your sensors do in cruise; the others have a marker', Math.abs(B.range - 30 * B.v) < 0.02 * B.range && B.marks.length == 1 && B.marks[0] == 'Unidentified ship', B);
		ok('5. the targeted one: its wireframe, its arrows, how far it is, and where the orrery is', B.T.on && B.T.wire > 0 && B.T.arrows && B.T.dist > 1e6 && B.T.note == 'Shown in the orrery (G, Tab)' && !B.low, B.T);
		await shot('cruise');
		/* held in the circle for four seconds, a pirate is identified in cruise too */
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.tgt = pir.n; const id0 = pir.n.known; for (let i = 0; i < 300; i++) { pir.thr = g.cruise.v / D.cru.K.world.limit(pir.p); const d = V.norm(V.sub(pir.p, D.s.p)); D.s.q = RiftScene.lookRotation(d, [0, 0, 1]); D.step(1, false) } D.step(1); return {id0, id: pir.n.known, see: pir.see, name: g.hudData.target.name, real: pir.n.name} });
		ok('6. the passive scan identifies a ship in cruise', !C.id0 && C.id && C.name == C.real, C);
		/* (the owner, 2026-12-29) each is a point of light in the colour of how it stands to you, and it pulses; no hull is drawn */
		const L1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''), ks = []; for (let i = 0; i < 90; i++) { D.step(2, false); D.step(1); ks.push(pir.n.light.k) }
			const C = RiftHUD.COLORS, hulls = D.drawn ? D.drawn().filter(x => x.id && [t1.n, pir.n].some(n => x.pos === n.show)).length : -1;
			return {friend: hex(t1.n.light.col), foe: hex(pir.n.light.col), green: C.green, red: C.red, lo: Math.min(...ks), hi: Math.max(...ks), hulls, st: [D.stanceOf ? D.stanceOf(t1.n) : null] } });
		ok('6a. a ship in cruise is a pulsing point of light in the HUD\'s colour for how it stands to you: a friend green, a pirate red', L1.friend == L1.green && L1.foe == L1.red && L1.lo < 0.75 && L1.hi > 1.25, L1);
		ok('6b. no hull is drawn for a ship in cruise', L1.hulls === 0, L1);
		/* the warrant scanner in cruise: within ten seconds of your flight, three seconds; not from farther */
		const S1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, K = RiftCruisers; D.ship.utility.warrant = true; pir.n.scanned = null; pir.n.scanT = 0; g.tgt = pir.n;
			const put = k => { const d = V.norm(V.sub(pir.p, D.s.p)); pir.p = V.add(D.s.p, V.mul(d, k * g.cruise.v)); pir.n.s.p = pir.p; pir.thr = g.cruise.v / D.cru.K.world.limit(pir.p) };
			let far = 0; for (let i = 0; i < 240; i++) { put(14); D.step(1, false); far = Math.max(far, pir.n.scanT || 0) } const farDone = !!pir.n.scanned, see = pir.see;
			let n = 0; for (; n < 400 && !pir.n.scanned; n++) { put(6); D.step(1, false) } D.step(1);
			return {far, farDone, see, secs: n / 60, got: pir.n.scanned, said: g.msgs.map(m => m.text).filter(t => /^Warrant scan/.test(t)).length, what: g.hudData.target.bars && g.hudData.target.bars.what} });
		ok('6c. the warrant scanner works in cruise on a ship in sight within ten seconds of your flight, in three seconds, and not from farther', S1.see == 'seen' && !S1.farDone && S1.far == 0 && S1.got && S1.got.warrant && S1.secs > 2.9 && S1.secs < 3.2 && S1.said == 1 && /WANTED|CLEAN/.test(S1.what || ''), S1);
		/* it cuts its speed: held three seconds, then lost; no wake */
		const D1 = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; pir.thr = 0.0001; const t0 = g.t; let gone = null, lost = null;
			for (let i = 0; i < 900 && lost == null; i++) { D.step(1, false); if (pir.see != 'seen' && gone == null) gone = g.t; if (!g.tgt) lost = g.t }
			D.step(1); return {gone: gone - t0, held: lost - gone, said: g.msgs.filter(m => m.text == 'Contact lost').length, there: D.cru.list().includes(pir), nav: D.navList().some(x => /wake/i.test(x.name || ''))};
		});
		ok('7. a target that slows out of sight is held three seconds, then the contact is lost; it is still in cruise, and leaves no wake', D1.held > 2.9 && D1.held < 3.2 && D1.said == 1 && D1.there && !D1.nav, D1);
		const E = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.throttle = 0; for (let i = 0; i < 240; i++) { pir.v = Math.min(pir.v, g.cruise.v); D.step(1, false) } D.step(1); const low = g.hudData.lowProfile, see = pir.see; g.throttle = 0.6; D.step(200); return {low, see, back: g.hudData.lowProfile} });
		ok('8. slowing down yourself hides you (Low profile) and finds it again', E.low && E.see == 'seen' && !E.back, E);
		/* the orrery */
		const O = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; D.cru.K.C.list.length = 0; open0(); cruise(0.5); const c = ahead('trader', 'caravel', 3, 1, 5); D.step(3); g.tgt = c.n; D.step(3); const shut = g.mapOpen;
			return {shut, mark: !!D.cru.mark(), p: c.p};
		});
		await f.evaluate(() => { RiftDebug.game.frozen = false }); await pg.keyboard.press('g'); await f.waitForFunction(() => RiftDebug.game.mapOpen); await pg.keyboard.press('Tab'); await f.waitForFunction(() => RiftDebug.map.orrery && RiftDebug.map.orrery.cruiser, null, {timeout: 20000}).catch(() => null);
		const O2 = await f.evaluate(() => { const c = RiftDebug.map.orrery && RiftDebug.map.orrery.cruiser; return c ? {x: c.x, y: c.y, h: c.heading, W: innerWidth, H: innerHeight} : null }); await shot('orrery');
		ok('9. targeting does not open the map; opened, the orrery shows where the ship is and its heading', !O.shut && O.mark && O2 && O2.x > 0 && O2.x < O2.W && O2.y > 0 && O2.y < O2.H && isFinite(O2.h), {O, O2});
		await pg.keyboard.press('Escape');
		/* out of cruise again */
		const Z = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.frozen = true; g.mapOpen = false; D.toggleCruise(); D.step(3); return {on: g.cruise.on, tgt: g.tgt, ships: D.instList().filter(x => x.kind == 'ship').map(x => x.id), marks: g.hudData.cruisers} });
		ok('10. dropping out leaves them in cruise, and normal space\'s ships are back', !Z.on && !Z.tgt && Z.ships.join() == 'near1' && Z.marks === null, Z);
		ok('11. no errors in the console', !errs.length, errs);
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await close(); done();
})();
