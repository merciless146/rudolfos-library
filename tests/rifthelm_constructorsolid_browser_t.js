/* Rifthelm: a constructor ship that cannot be flown through, and the lights along the decks' edges, in the game (Chromium,
   Playwright): play.js update, edgeLamps; docs/plan-rifthelm-drydock-sectors.md Part 9.
     node tests/rifthelm_constructorsolid_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8653)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day);
			const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => s.id != g.star.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 2);
			window.build = (star, port, world, site) => { const c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port, world, stage: 'building', due: d + 60, beaconBy: d + 20, need: {Iron: 300}, got: {}, fee: 0}; if (site) c.site = site; g.P.colonies = (g.P.colonies || []).concat([c]); D.go(star); g.npcs = []; g.frozen = true; g.cruise.on = false; D.step(2, true) };
			window.put = (dx, dy, dz, v, nose) => { const F = D.siteFrame(), w = x => V.add(V.add(V.mul(F.right, x[0]), V.mul(F.up, x[1])), V.mul(F.fwd, x[2])); D.s.p = V.add(F.pos, w([dx, dy, dz])); D.s.v = V.add(D.siteVel(D.s.p), w(v)); D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(w(nose || v), Math.abs((nose || v)[1]) > 0.9 * V.len(nose || v) ? F.fwd : F.up); g.throttle = 0; D.s.fa = false };
			window.local = () => { const F = D.siteFrame(), q = V.sub(D.s.p, F.pos); return [V.dot(q, F.right), V.dot(q, F.up), V.dot(q, F.fwd)] };
			window.crash = (at, v, n) => { D.useShip('seeker'); D.step(1, false); g.msgs.length = 0; put(...at, v); const h0 = g.pcs.hull + g.pcs.shield; let deep = false; for (let i = 0; i < (n || 240); i++) { D.step(1, false); if (RiftCarriers.hit('constructor', D.siteFrame(), D.s.p, 2)) deep = true } return {end: local(), deep, hurt: h0 - g.pcs.hull - g.pcs.shield, said: g.msgs.map(m => m.text).filter(t => /Collision/.test(t))} };
			D.useShip('seeker'); build(star, 'station', Co.portWorld(star));
			return {down: crash([0, 300, 160], [0, -60, 0]), side: crash([-500, 0, 0], [60, 0, 0], 420), through: crash([-158, 300, 6], [0, -60, 0], 600), slow: crash([0, 200, 160], [0, -4, 0], 60 * 50)} });
		ok('1. flown down onto its spine at 60 m/s, a ship is thrown back, hurt, and told with what it collided', A.down.end[1] > 18 && !A.down.deep && A.down.hurt > 5 && /^Collision with the constructor at \d+ m\/s$/.test(A.down.said[0] || ''), A.down);
		ok('2. from the side it is stopped by the mooring\'s rail, not let through to the rings', A.side.end[0] < -190 && !A.side.deep && A.side.said.length >= 1, A.side);
		ok('3. where its framework is open a small ship flies through it: down between the rings and the mooring\'s rail and out below, untouched', A.through.end[1] < -100 && !A.through.said.length && !A.through.hurt, A.through);
		ok('4. a touch at 4 m/s is a scrape: stopped, and no harm', A.slow.end[1] > 18 && !A.slow.hurt && !A.slow.said.length, A.slow);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, see = (x, y, z) => { put(x, y, z, [0, 0, 0], [-x, -y, -z]); D.step(1, true); return (g.lampsShown || []).filter(l => l.what == 'edge') }, n = L => [L.length, L.filter(l => l.col[1] > 0.9).length, L.filter(l => l.col[0] > 0.9).length];
			return {over: n(see(-900, 700, -400)), under: n(see(900, -700, -400))} });
		ok('5. its edge lights: ten, all green from over the platform and outside the rail; all red from under it on the other side', B.over.join() == '10,10,0' && B.under.join() == '10,0,10', B);
		await f.evaluate(() => { put(-420, 330, -620, [0, 0, 0], [420, -330, 560]); RiftDebug.step(1, true) }); await shot('constructor-edge');
		await f.evaluate(() => { put(420, -330, -620, [0, 0, 0], [-420, 330, 560]); RiftDebug.step(1, true) }); await shot('constructor-edge-under');
		/* over a site on a world it turns with the ground: a ship at rest against it is not struck by it */
		const E = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies; let star = null, W = null; for (const st of RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 24)) { if (st.id == g.star.id || RiftTravel.portsAt(st, g.day).length || Co.colonyAt(g.P, st.id)) continue; const p = RiftGalaxy.system(st).planets.find(p => RiftLanding.landable(p).ok && !(p.atm > 0.001) && !(p.P > 0.001)); if (p) { star = st; W = p.name; break } }
			build(star, 'soutpost', W, {world: W, lat: 0.2, lon: 0.3, seed: 7}); if (!g.site || !g.site.ground) return {no: true};
			const rest = () => { D.useShip('seeker'); g.msgs.length = 0; put(0, 32, 160, [0, 0, 0], [0, 0, 1]); D.s.fa = true; const h0 = g.pcs.hull + g.pcs.shield; D.step(120, false); return {hurt: h0 - g.pcs.hull - g.pcs.shield, end: local(), said: g.msgs.map(m => m.text).filter(t => /Collision/.test(t))} };
			return {vg: V.len(D.siteVel(g.site.pos)), rest: rest(), down: crash([0, 200, 160], [0, -60, 0], 200)} });
		ok('6. over a site on the ground, a ship moving with it at its side is not struck, and one that flies into it is, by its speed against it', !E.no && !E.rest.hurt && !E.rest.said.length && E.down.said.length >= 1 && +/at (\d+)/.exec(E.down.said[0])[1] < 90, E);
		/* a carrier's edge */
		const Cz = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.P.carrier = {name: 'Long Winter', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: null}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {}, hold: {}, cost: {}, fuel: 0}; D.carrierHere(); const cs = g.cs, up = cs.at.up, see = k => { D.s.p = V.add(cs.pos, V.add(V.mul(up, k * 900), V.add(V.mul(cs.at.fwd, -900), V.mul(cs.at.right, 700)))); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.norm(V.sub(cs.pos, D.s.p)), up); g.npcs = []; D.step(1, true); const L = (g.lampsShown || []).filter(l => l.what == 'edge' && V.len(V.sub(l.pos, cs.pos)) < 1000); return [L.length, L.filter(l => l.col[1] > 0.9).length] };
			const under = see(-1), over = see(1); return {over, under} });
		ok('7. a carrier shows the twelve green lights of the face a ship is over, on either face', Cz.over.join() == '12,12' && Cz.under.join() == '12,12', Cz); await shot('carrier-edge');
		ok('8. no errors', !errs.length, errs);
	} catch (e) { ok('ran to its end', false, String(e.stack || e)) }
	await close(); done();
})();
