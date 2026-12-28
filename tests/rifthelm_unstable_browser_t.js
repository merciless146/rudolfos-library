/* Rifthelm's unstable ground (L4.4, docs/plan-rifthelm-sites.md) in the game, in Chromium: the ground scan's red ring, the
   warning, the fall and how it is caught, lifting off in time, the undercroft and its cache lying in the pit and scooped,
   the pit there again on coming back.
     node tests/rifthelm_unstable_browser_t.js [PORT] [folder for pictures] */
const H = require('./cruise_harness.js'), {ok, done} = H, fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8740), OUT = process.argv[3];
(async () => {
	const T = await H.start(PORT), f = T.f, shot = async n => { if (OUT) { fs.mkdirSync(OUT, {recursive: true}); await T.pg.screenshot({path: path.join(OUT, n + '.png')}) } };
	try {
		const where = await f.evaluate(() => {
			const g = RiftDebug.game, hull = RiftShips.hull(g.P.ship.model);
			for (const k of RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 60).sort((a, b) => a.d - b.d)) {
				if (k.kind != 'star' || !RiftGalaxy.system(k).planets.some(p => p.ruins)) continue;
				for (const x of RiftSites.sitesAt(k, 0, {})) { if (x.kind != 'field' && x.kind != 'outlier') continue; const hs = RiftUnstable.hollows(x, RiftSites.layout(x)), y = RiftGalaxy.system(k), w = y.planets.flatMap(p => [p, ...(p.moons || [])]).find(p => p.name == x.world);
					if (!hs.length || !RiftLanding.canLand(hull, w).ok || w.g < 0.12 || w.g > 0.6) continue;
					RiftRaids.under = () => false; RiftDebug.go(k); const G0 = RiftDebug.gsites.find(q => q.x.id == x.id), h = G0 && G0.hollows[0]; if (!h || RiftTerrain.height(G0.body, h.dir) < 150) continue;
					return {id: k.id, site: x.id, g: w.g, n: h.n, r: h.r, depth: h.depth, after: h.after} }
			}
			return null;
		});
		ok('0. near home, a ruin with a hollow beside one of its structures', !!where, where); if (!where) throw new Error('none');
		await f.evaluate(w => {
			const D = RiftDebug, g = D.game; window.V = RiftScene.v; window.G0 = D.gsites.find(q => q.x.id == w.site); window.h0 = G0.hollows[0]; window.said = [];
			const push = g.msgs.push.bind(g.msgs); g.msgs.push = m => { said.push(m.text); return push(m) };
			for (const x of G0.Lo.wardens) { const r = RiftExplore.siteSeen(g.P, g.star, G0.x, true, g.day).rec; r.w = (r.w || 0) | 1 << (x.n - 1); r.ws = RiftFactions.seasonOf(g.day) }   /* (its wardens down already) */
			window.over = (dir, up, side) => { const b = G0.body, a = D.gsAt(G0, null, {dir, h: RiftTerrain.height(b, dir)}), s = D.s, x = a.rot.slice(0, 3); s.p = V.add(V.add(a.pos, V.mul(a.up, up)), V.mul(x, side || 0)); s.v = RiftFlight.frameAt(RiftScene.worldFrame(b), s.p).v; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation(x, a.up); g.cruise.on = false; g.throttle = 0; g.ap = null };
			window.alt = p => RiftScene.groundAt(D.scene, G0.body, p, g.t).alt; window.low = RiftLanding.lowest(RiftShips.hull(g.P.ship.model), true, 0).d;
			window.rec = () => RiftExplore.siteRec(g.P, g.star.id, G0.x.id);
			window.state = () => ({landed: !!D.landed, open: RiftUnstable.isOpen(rec(), h0.n), fa: D.s.fa, falling: !!g.falling, loose: g.loose && {t: g.loose.t, w: g.loose.warned}, over: !!g.overLoose, hull: g.pcs.hull / g.pcs.hullMax, shield: g.pcs.shield / g.pcs.shieldMax, dead: !!g.pcs.dead, plumes: g.plumes.length});
		}, where);
		const st = () => f.evaluate(() => state()), step = n => f.evaluate(n => { RiftDebug.step(n) }, n);
		/* the ground scan */
		await f.evaluate(() => { over(h0.dir, 900, 1200) }); await step(420);
		const farOff = await f.evaluate(() => !!(G0.known && G0.known[h0.n]));
		await f.evaluate(() => { over(h0.dir, 260, -120); }); await step(300); const early = await f.evaluate(() => !!(G0.known && G0.known[h0.n])); await step(90);
		const kn = await f.evaluate(() => ({known: !!(G0.known && G0.known[h0.n]), said: said.filter(t => /loose ground/.test(t)), ring: h0.ring && h0.ring.length, found: RiftDebug.navList().some(t => t.kind == 'groundsite')}));
		ok('1. the ground scan marks loose ground within 1 km, after 6 s: not from farther, said once, a ring drawn round it', !farOff && !early && kn.known && kn.said.length == 1 && kn.ring >= 20 && kn.found, {farOff, early, kn});
		const card = await f.evaluate(() => { const g = RiftDebug.game, pc = G0.pieces.find(p => p.key == 's' + h0.n), t = RiftDebug.gsParts().find(x => x.pc == pc); RiftDebug.setTarget(t); RiftDebug.step(1); return g.hudData.target && g.hudData.target.dock });
		ok('2. its structure\'s card says so', card && /Loose ground beside it/.test(card.line2 || ''), card);
		await f.evaluate(() => { over(h0.dir, 130, -190); const s = RiftDebug.s, a = RiftDebug.gsAt(G0, null, {dir: h0.dir, h: RiftTerrain.height(G0.body, h0.dir)}), d = V.norm(V.sub(a.pos, s.p)); s.q = RiftScene.lookRotation(d, a.up); for (let i = 0; i < 60; i++) RiftDebug.step(1) }); await shot('1-ring');
		/* landed on it, and away before it stirs */
		const land = side => f.evaluate(side => { RiftDebug.gear = true; over(h0.dir, low - 0.02, side || 0); RiftDebug.step(2) }, side);
		await land(); await step(60); const l1 = await st();
		ok('3. landed on it: the HUD says LOOSE GROUND, and nothing happens at once', l1.landed && l1.over && !l1.open && l1.loose && !l1.loose.w && await f.evaluate(() => RiftDebug.game.hudData.loose === true), l1);
		await f.evaluate(() => { over(h0.dir, 60); }); await f.evaluate(() => { RiftDebug.game.landed = null; over(h0.dir, 60); RiftDebug.step(700) }); const l2 = await st();
		ok('4. off again before it stirs, it holds', !l2.open && !l2.loose && l2.hull == 1, l2);
		/* the rumble; lifted off in time */
		await land(); await step(Math.round((where.after - 1.5) * 60) + 4); const w1 = await st();
		ok('5. a second and a half before, a rumble and dust', w1.landed && w1.loose && w1.loose.w && w1.plumes == 1 && !w1.open && await f.evaluate(() => said.some(t => /The ground rumbles/.test(t))), w1);
		await f.evaluate(() => { RiftDebug.game.chase = true; for (let i = 0; i < 40; i++) RiftDebug.step(1); }); await shot('2-dust'); await f.evaluate(() => { RiftDebug.game.chase = false });
		await f.evaluate(() => { RiftDebug.game.landed = null; over(h0.dir, 25) }); await step(100); const w2 = await st();
		const deep = await f.evaluate(() => alt(RiftDebug.s.p));
		ok('6. lifted off in time, the ship is unhurt over the pit that opens below it', !w2.landed && w2.open && !w2.falling && w2.fa && w2.hull == 1 && w2.shield == 1 && deep > where.depth * 0.8, {w2, deep, depth: where.depth});
		await f.evaluate(() => { over(h0.dir, 140, -110); const s = RiftDebug.s, a = RiftDebug.gsAt(G0, null, {dir: h0.dir, h: RiftTerrain.height(G0.body, h0.dir)}), d = V.norm(V.sub(a.pos, s.p)); s.q = RiftScene.lookRotation(d, a.up); for (let i = 0; i < 90; i++) RiftDebug.step(1) }); await shot('3-pit');
		/* closed again for the test: the fall */
		const shut = () => f.evaluate(() => { const g = RiftDebug.game; delete rec().c; delete rec().u; const id = g.star.id, k = G0.known, site = G0.x.id; RiftDebug.go(RiftGalaxy.lookup(id, null)); G0 = RiftDebug.gsites.find(q => q.x.id == site); h0 = G0.hollows[0]; G0.known = k; g.pcs.hull = g.pcs.hullMax; g.pcs.shield = g.pcs.shieldMax; for (const m of Object.values(RiftDebug.fit.modules)) m.hp = m.max; said.length = 0 });
		await shut(); await land(); await step(Math.round(where.after * 60) + 6); const a1 = await st();
		ok('7. staying, the ship falls: flight assist lets go of it', a1.open && !a1.landed && a1.falling && !a1.fa && await f.evaluate(() => said.some(t => /You are falling/.test(t))), a1);
		await f.evaluate(() => { for (let i = 0; i < 1500 && !RiftDebug.landed; i++) RiftDebug.step(1, false) }); const a2 = await f.evaluate(() => Object.assign(state(), {below: (() => { const b = G0.body, r = V.len(V.sub(RiftDebug.s.p, b.pos)) - b.radius; return r - low - RiftTerrain.height(b, h0.dir) })(), said: said.slice(-6)}));
		ok('8. and strikes the pit\'s floor: the touchdown rules say what it costs; it stands there, flight assist back', a2.landed && !a2.falling && a2.fa && !a2.dead && (a2.hull < 1 || a2.shield < 1) && Math.abs(a2.below) < 6 && a2.said.some(t => /^(Crash|Hard landing)/.test(t)), a2);
		await step(1); await shot('4-in-the-pit');
		/* the undercroft */
		await step(520); const c1 = await f.evaluate(() => { const g = RiftDebug.game, c = RiftUnstable.croft(G0.x, h0.n), cans = g.cans.filter(x => x.good == c.good); return {want: c.tons, n: cans.length, done: RiftUnstable.isDone(rec(), h0.n), alts: cans.map(x => alt(x.p)), off: cans.map(x => V.len(V.sub(x.p, RiftDebug.gsAt(G0, null, G0.pieces.find(p => p.croft)).pos))), b: rec().b, find: (g.P.artifacts || []).filter(a => a.n == 'u' + h0.n).length, holds: !!RiftArtifacts.findAt(G0.x, 'u' + h0.n)} });
		ok('9. the undercroft is surveyed from the floor in 8 s: its cache lies on the pit\'s floor, not in the air over it, and its find is yours if it has one', c1.done && c1.n == c1.want && c1.n >= 2 && c1.alts.every(a => Math.abs(a - 2) < 0.6) && c1.off.every(d => d < 45) && c1.find == (c1.holds ? 1 : 0), c1);
		await step(1200); const c2 = await f.evaluate(() => RiftDebug.game.cans.filter(x => x.good == 'Artefacts').map(x => ({alt: alt(x.p), off: V.len(V.sub(x.p, RiftDebug.gsAt(G0, null, G0.pieces.find(p => p.croft)).pos))})));
		ok('10. twenty seconds on they lie where they lay, the world turning under them', c2.length == c1.n && c2.every((c, i) => Math.abs(c.alt - 2) < 0.6 && Math.abs(c.off - c1.off[i]) < 1.5), {c2, off: c1.off});
		const sc = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.landed = null; g.P.cargo = {}; g.hatch = true; g.fit = null; const c = g.cans.find(x => x.good == 'Artefacts'), n0 = g.cans.length; const up = V.norm(V.sub(c.p, G0.body.pos)); for (let i = 0; i < 30; i++) { D.s.p = V.add(c.p, V.mul(up, low + 1)); D.s.v = c.v.slice(); D.step(1); if (g.cans.length < n0) break } g.hatch = false; return {got: g.P.cargo.Artefacts || 0, left: n0 - g.cans.length} });
		ok('11. and the hatch scoops one there', sc.got >= 1 && sc.left >= 1, sc);
		/* back again */
		const bk = await f.evaluate(() => { const D = RiftDebug, g = D.game, id = g.star.id, site = G0.x.id, before = RiftTerrain.height(G0.body, h0.dir); const P = RiftSave.unpackPlayer(JSON.parse(JSON.stringify(RiftSave.packPlayer(g.P)))); const same = JSON.stringify(P.explore.site) == JSON.stringify(g.P.explore.site); D.go(RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 20).find(k => k.kind == 'star' && k.id != id)); D.go(RiftGalaxy.lookup(id, null)); G0 = D.gsites.find(q => q.x.id == site); h0 = G0.hollows[0]; return {same, open: RiftUnstable.isOpen(rec(), h0.n), croft: G0.pieces.filter(p => p.croft).length, after: RiftTerrain.height(G0.body, h0.dir), before, structs: G0.pieces.filter(p => p.struct && !p.croft).length} });
		ok('12. away and back, the pit is there still, once, as deep, its undercroft in it, and the save keeps it', bk.same && bk.open && bk.croft == 1 && Math.abs(bk.after - bk.before) < 1e-6, bk);
		/* caught in the fall */
		await shut(); await land(); await step(Math.round(where.after * 60) + 20); await f.evaluate(() => { const g = RiftDebug.game; window.kt = RiftTouch.axes; RiftTouch.axes = (...a) => Object.assign(kt(...a), {vert: 1}); RiftDebug.step(3); RiftTouch.axes = kt }); await step(240); const e1 = await st();
		ok('13. a thrust up catches the fall: flight assist holds the ship over the floor, no damage', e1.open && !e1.landed && !e1.falling && e1.fa && e1.hull == 1 && e1.shield == 1, e1);
		const other = await f.evaluate(() => { const g = RiftDebug.game, id = g.star.id, d = h0.dir, b = G0.body, deep = RiftTerrain.height(b, d), keep = g.P; g.P = Object.assign({}, keep, {explore: null}); delete g.P.explore; RiftDebug.go(RiftGalaxy.lookup(id, null)); const whole = RiftTerrain.height(b, d); g.P = keep; return whole - deep });
		ok('14. another pilot, who never landed there, finds the ground whole', other > where.depth * 0.9, other);
		ok('15. no errors', T.errs.length == 0, T.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) }
	await T.close(); done();
})();
