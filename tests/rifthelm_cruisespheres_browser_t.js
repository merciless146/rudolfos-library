/* Rifthelm: cruise under the spheres' limit (docs/plan-rifthelm-fights-and-looks.md, Part 3): the HUD says whose sphere
   slows a ship, and ships in cruise still see, scan and catch one another where they fly together.
     node tests/rifthelm_cruisespheres_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const g = await start(+(process.argv[2] || 8993), {width: 1200, height: 720}, '&big=0'), f = g.f;
	try {
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game, Sc = RiftScene, sc = D.scene, sun = sc.bodies[0], w = sc.bodies.filter(x => x.kind == 'planet' && !x.parent && !x.ring && !sc.bodies.some(m => m.parent == x.name)).sort((p, q) => Sc.sphereOf(sc, q) - Sc.sphereOf(sc, p))[0], dir = V.norm(V.sub(w.pos, sun.pos)), R = Sc.sphereOf(sc, w), at = k => V.add(w.pos, V.mul(dir, w.radius + R * k));
			window.AT = at; window.Wd = w; open0(); D.useShip('kestrel'); const go = k => { g.cruise.on = false; D.s.p = at(k); D.s.v = [0, 0, 0]; cruise(1); D.step(3); return {note: g.hudData.sphereNote, lim: Sc.cruiseLimit(sc, D.s.p), d: R * k} };
			const inside = go(0.5), edge = go(1.0), ramp = go(2), free = go(3.2), far = (() => { g.cruise.on = false; D.s.p = V.add(sun.pos, [0, 0, 1.2e13 * RiftGalaxy.WORLD_SCALE]); cruise(1); D.step(3); return {note: g.hudData.sphereNote, lim: Sc.cruiseLimit(sc, D.s.p)} })();
			return {world: w.name, free3: Sc.SOI.free, inside, edge, ramp, free, far, cap: Sc.CRUISE.cap} });
		ok('1. inside a world\'s sphere the HUD says whose sphere slows the ship, and the cap is its distance from the surface, as it always was', a.free3 == 3 && a.inside.note == 'Slowed in the sphere of ' + a.world && Math.abs(a.inside.lim - a.inside.d) < a.inside.d * 0.02, a.inside);
		ok('2. past the sphere\'s edge the world lets go: the cap rises smoothly to three times the distance, and the HUD says nothing of that world', Math.abs(a.edge.lim - a.edge.d) < a.edge.d * 0.03 && a.ramp.lim > a.ramp.d * 1.5 && a.ramp.lim < a.ramp.d * 2.9 && Math.abs(a.free.lim - 3 * a.free.d) < a.free.d * 0.1 && a.ramp.note != 'Slowed in the sphere of ' + a.world, [a.edge, a.ramp, a.free]);
		ok('3. between worlds a ship has its full speed, and the HUD names no sphere', a.far.lim == a.cap && a.far.note == null, a.far);
		/* ships that fly together still see and scan one another: inside a sphere, and in free space */
		const meetAt = async k => f.evaluate(k => { const D = RiftDebug, g = D.game, K = D.cru.K; g.cruise.on = false; K.C.list.length = 0; g.npcs.length = 0; g.msgs.length = 0; D.s.p = AT(k); D.s.v = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.norm(V.cross(V.norm(V.sub(Wd.pos, D.scene.bodies[0].pos)), [0, 0, 1])), [0, 0, 1]); cruise(0.5); D.step(2); const c = ahead('pirate', 'corsair', 6, 1, 0); D.ship.utility.warrant = true; c.n.scanned = null; c.n.scanT = 0; g.tgt = c.n;
			const keep = () => { c.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 6 * g.cruise.v)); c.n.s.p = c.p; c.v = g.cruise.v; c.thr = Math.min(1, g.cruise.v / K.world.limit(c.p)) }; let seenAt = null, n = 0; for (; n < 900 && !c.n.scanned; n++) { keep(); D.step(1, false); if (seenAt == null && c.see == 'seen') seenAt = n }
			const scanSecs = (n - seenAt) / 60; g.throttle = 0; let low = false, held = true; for (let i = 0; i < 300; i++) { c.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 2e5)); c.n.s.p = c.p; c.v = g.cruise.v; D.step(1, false); if (i > 200) { D.step(1); low = low || !!g.hudData.lowProfile; held = held && c.see == 'seen' } }
			return {see: c.see, seenAt, scanSecs, got: c.n.scanned && c.n.scanned.warrant, low, held, v: g.cruise.v} }, k);
		const inS = await meetAt(0.5), out = await meetAt(4);
		ok('4. inside a sphere a ship flying alongside is seen, and the warrant scanner takes its three seconds', inS.seenAt != null && inS.got && inS.scanSecs > 2.9 && inS.scanSecs < 3.3, inS);
		ok('5. and the same in free space past the sphere, at three times the speed', out.seenAt != null && out.got && out.scanSecs > 2.9 && out.scanSecs < 3.3, out);
		ok('6. slowing right down is still Low profile, there and here, with a ship beside you still in sight', inS.low && inS.held && out.low && out.held, [inS, out]);
		/* a cruisebreaker's contest under the new limit */
		const cb = await f.evaluate(() => { const D = RiftDebug, g = D.game, K = D.cru.K; g.cruise.on = false; K.C.list.length = 0; K.C.contests = []; if (K.me) K.me.X = null; g.npcs.length = 0; g.thrown = null; g.driveRest = g.breakerRest = 0; g.msgs.length = 0; D.s.p = AT(4); D.s.v = [0, 0, 0]; cruise(0.5); D.step(2); const c = ahead('pirate', 'corsair', -3, 1, 0); c.breaker = {grade: 'C', size: 2}; D.step(2);
			const X = RiftCruisers.begin(K.C, c, K.me, {skill: 1}); D.cru.begun(X); let i = 0; while (g.cruise.on && D.cru.X() && i++ < 60 * 40) D.step(1, false); D.step(3); return {mine: X.mine, how: X.over, secs: i / 60, said: g.msgs.map(m => m.text).filter(t => /Cruisebreaker on you/.test(t)).length} });
		ok('7. a cruisebreaker\'s contest in free space begins, is told, and ends as it does: pulled out or slipped', cb.mine == 'def' && cb.said == 1 && ['forced', 'escape'].includes(cb.how) && cb.secs > 1, cb);
		/* a breaker can take hold of a ship flying just ahead, in a sphere and in free space */
		const holdAt = k => f.evaluate(k => { const D = RiftDebug, g = D.game, K = D.cru.K, h = RiftShips.hull('corsair'), o = RiftOutfit.stock(h), i = RiftOutfit.layout(h).internal.findIndex(z => z >= 1); o.internal[i] = {id: 'breaker', size: 1, grade: 'B'}; D.useShip('corsair', o);
			g.cruise.on = false; K.C.list.length = 0; K.C.contests = []; if (K.me) K.me.X = null; g.npcs.length = 0; g.thrown = null; g.driveRest = g.breakerRest = 0; D.s.p = AT(k); D.s.v = [0, 0, 0]; cruise(0.5); D.step(2); const c = ahead('trader', 'mule', 3, 1, 4); let L = null;
			for (let n = 0; n < 240; n++) { c.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 3 * g.cruise.v)); c.n.s.p = c.p; c.v = g.cruise.v; c.thr = Math.min(1, g.cruise.v / K.world.limit(c.p)); D.step(1, false) } L = RiftCruisers.lights(D.cru.me ? D.cru.me() : K.me, c, K.world); g.tgt = c.n; D.cru.go(); for (let n = 0; n < 600 && !D.cru.X(); n++) { c.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 3 * g.cruise.v)); c.v = g.cruise.v; D.step(1, false) } const X = D.cru.X(); return {see: c.see, L, on: !!X, mine: X && X.mine} }, k);
		const hIn = await holdAt(0.5), hOut = await holdAt(4);
		ok('8. a cruisebreaker takes hold of a ship flying just ahead, inside a sphere and in free space', hIn.on && hIn.mine == 'att' && hOut.on && hOut.mine == 'att', [hIn, hOut]);
		ok('9. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
