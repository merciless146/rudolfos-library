/* Rifthelm: orbital lines, in cruise only since 2026-12-31 (the owner, 2026-12-29: "Orbital lines for planets, stars, moons, and starports should be
   visible outside of telescope view when charted/discovered. This visibility should be able to be toggled by a keybind.
   Undiscovered/uncharted celestial bodies still hide their orbital lines.")
     node tests/rifthelm_orbitlines_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const g = await start(+(process.argv[2] || 8887), {width: 1100, height: 700}), f = g.f;
	try {
		/* a look at the whole system from above and outside it, so that every path is in view */
		await f.evaluate(() => { const D = RiftDebug, W = window.T = {}; W.S = RiftScope;
			W.above = () => { const far = Math.max(...D.scene.bodies.map(b => V.len(b.pos))) * 2.2; D.s.p = [0, -far * 0.25, far]; D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.norm(V.mul(D.s.p, -1)), [0, 1, 0]); D.game.docked = false; D.step(2) };
			/* (the owner, 2026-12-31: "Orbital lines are invisible when flying in normal space, but are visible in cruise."): the looks below
			   are taken in cruise, held on for the one frame drawn, and T.flight() is the same look in normal space */
			W.look = cr => { const c = D.game.cruise, was = c.on; c.on = cr; D.step(0, true); const o = D.game.hudData.orbits; c.on = was; return o };
			W.now = () => { const o = W.look(true); return o ? o.map(x => x.kind) : null };
			W.flight = () => { const o = W.look(false); return o ? o.map(x => x.kind) : null };
			W.count = k => (W.now() || []).filter(x => x == k).length;
			W.wild = () => { const P = D.game.P; for (const s of RiftGalaxy.sampleGalaxy(900, 31)) { const sys = RiftGalaxy.system(s), pl = sys.planets.filter(p => !p.host); if (pl.length >= 3 && pl.some(p => (p.moons || []).length) && !RiftExplore.isCharted(P, s.id) && !RiftExplore.seenOf(P, s.id) && !RiftTravel.portFor(s, D.game.day)) return s } return null } });
		const a = await f.evaluate(() => { const D = RiftDebug; open0(); T.above(); const flight = T.flight(), kinds = T.now() || [], worlds = D.scene.bodies.filter(b => b.kind == 'planet' && !b.parent).length;
			/* the starport's, from near its world (from across the system it is too small to draw) */
			const st = D.scene.station, po = st && T.S.portOrbit(st, D.scene.bodies); let near = null, through = null;
			if (po) { D.s.p = V.add(po.c, V.add(V.mul(V.norm(V.cross(po.u, po.v)), po.a * 3), V.mul(V.norm(po.u), po.a * 0.5))); D.s.q = RiftScene.lookRotation(V.norm(V.sub(po.c, D.s.p)), [0, 1, 0]); near = T.now(); through = V.len(V.sub(T.S.orbitAt(po, 0), st.c)) / po.a }
			return {flight, kinds, worlds, near, through, port: !!D.scene.station, charted: RiftExplore.seenOf(D.game.P, D.game.star.id) == 'all', on: D.game.settings.hud.orbits} });
		ok('1. at home, where all is found: in cruise every world\'s path is drawn', a.on && a.charted && a.kinds.filter(k => k == 'world').length == a.worlds && a.worlds > 0, a);
		ok('1a. and in normal space none of them is', a.flight === null, a.flight);
		ok('1b. and the starport\'s about its world, through the port itself, seen from near that world', a.port && a.near && a.near.includes('port') && a.through < 1e-6, a);
		const b = await f.evaluate(() => { const D = RiftDebug, s = T.wild(); if (!s) return null; D.enterStar(s); D.game.sweep = 1e9; T.above(); const none = T.now();
			const pl = D.scene.bodies.filter(x => x.kind == 'planet' && !x.parent), withMoon = pl.find(p => D.scene.bodies.some(m => m.parent == p.name)), other = pl.find(p => p != withMoon);
			RiftExplore.see(D.game.P, D.game.star, [other.name]); const one = T.now();
			RiftExplore.observe(D.game.P, D.game.star, withMoon.name); const two = T.now();
			/* a moon's path shows from near its planet (from far it is too small to draw) */
			const moon = D.scene.bodies.find(m => m.parent == withMoon.name); RiftExplore.see(D.game.P, D.game.star, [withMoon.name]); const orb = T.S.orbitOf(moon, D.scene.bodies);
			D.s.p = V.add(withMoon.pos, [0, -orb.a * 0.8, orb.a * 3]); D.s.q = RiftScene.lookRotation(V.norm(V.sub(withMoon.pos, D.s.p)), [0, 1, 0]); const near = T.now(), moonKnown = RiftExplore.hasSeen(D.game.P, D.game.star.id, moon.name);
			return {none, one, two, near, moonKnown, worlds: pl.length} });
		ok('2. in a system not charted nothing is drawn: undiscovered worlds keep their paths hidden', b && b.none === null, b);
		ok('3. a world found has its path, and one observed through the telescope too; the others still none', b && b.one && b.one.join() == 'world' && b.two.filter(k => k == 'world').length == 2 && b.worlds >= 3, b);
		ok('4. a moon found has its own, seen from near its planet', b && b.moonKnown && b.near.includes('moon'), b);
		/* the key */
		const tap = async () => { await f.evaluate(() => { RiftDebug.game.frozen = false }); await g.pg.keyboard.press('F2'); await new Promise(r => setTimeout(r, 250)); await f.evaluate(() => { RiftDebug.game.frozen = true }) };
		await f.evaluate(() => { open0(); T.above() }); await tap(); const off = await f.evaluate(() => { RiftDebug.step(3); return {o: T.now(), set: RiftDebug.game.settings.hud.orbits, said: RiftDebug.game.msgs.map(m => m.text)} });
		await tap(); const on = await f.evaluate(() => { RiftDebug.step(3); return {o: T.now(), set: RiftDebug.game.settings.hud.orbits, said: RiftDebug.game.msgs.map(m => m.text), key: RG.bindings().orbits} });
		ok('5. the key (F2 at first) hides them and shows them again, and says so; the setting follows', off.o === null && off.set === false && off.said.includes('Orbital lines hidden') && on.o && on.set === true && on.said.includes('Orbital lines shown') && on.key.join() == 'F2', [off, on]);
		const c = await f.evaluate(() => { const D = RiftDebug; T.above(); const t0 = performance.now(); let lk; for (let i = 0; i < 30; i++) lk = T.look(true); const ms = (performance.now() - t0) / 30, pts = (lk || []).reduce((n, o) => n + o.lines.reduce((m, l) => m + l.length, 0), 0);
			D.game.scope = {f: [0, 0, 1], up: [0, 1, 0], zoom: 1}; let tele; try { D.step(1); tele = D.game.hudData.orbits } catch (e) { tele = 'threw' } D.game.scope = null; D.game.docked = true; const docked = T.look(true); D.game.docked = false; return {ms, pts, tele, docked} });
		ok('6. the work is bounded (a few thousand points at most), and docked there are none', c.pts > 50 && c.pts < 12000 && !c.docked, c);
		ok('7. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
