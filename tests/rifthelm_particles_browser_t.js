/* Rifthelm's particles in Chromium (Playwright) (docs/plan-rifthelm-ultra-worlds.md, Part 7 item 4): at Ultra a ship under
   thrust trails exhaust from its engines (seen from outside, not from the cockpit), a blast throws sparks that burn out,
   and dust hangs near the port; none of it at High, with the switch off, or (the dust) with Reduce motion; no errors.
     node tests/rifthelm_particles_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const PORT = +(process.argv[2] || 8642);
(async () => {
	const g = await start(PORT, {width: 1100, height: 700}, '&quality=ultra');
	try {
		const f = g.f;
		await f.evaluate(() => {
			const D = RiftDebug;
			window.kinds = () => { const o = {exhaust: 0, spark: 0, dust: 0, ice: 0, grit: 0}; for (const l of D.ultra.lamps || []) if (l.what in o) o[l.what]++; return o };
			window.shot = () => { D.step(1); const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const x = c.getContext('2d'); x.drawImage(gl, 0, 0); return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data} };
			window.box = (S, x0, y0, x1, y1) => { let sum = 0, n = 0; const a = Math.round(x0 * S.w), b = Math.round(x1 * S.w), c = Math.round(y0 * S.h), e = Math.round(y1 * S.h); for (let y = c; y < e; y++) for (let x = a; x < b; x++) { const i = (y * S.w + x) * 4; sum += 0.3 * S.d[i] + 0.59 * S.d[i + 1] + 0.11 * S.d[i + 2]; n++ } return sum / Math.max(1, n) };
			/* (the particles move when a frame is drawn, as in play: so a frame for every step) */
			window.steps = n => { for (let i = 0; i < n; i++) D.step(1) };
			const S = D.game.settings; for (const k of RiftUltra.FX) S.graphics.fx[k] = true; S.graphics.fx.grain = false; S.graphics.autoRes = false; S.a11y.motion = false; S.a11y.flash = 'off'; D.game.npcs.length = 0;   /* (autoRes: it goes by the real clock, and would change the picture's size between two pictures on a busy machine) */
			/* out in open space, looking away from the star, at rest */
			window.away = () => { const sun = D.scene.bodies[0]; window.open0(); const d = V.norm(V.sub(D.s.p, sun.pos)); D.s.q = RiftScene.lookRotation(d, [0, 0, 1]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0] };
		});
		/* exhaust */
		const ex = await f.evaluate(() => { const D = RiftDebug, out = {}; away(); D.game.chase = true; D.game.throttle = 1; steps(40); out.chase = kinds(); out.n = D.ultra.parts.list.filter(p => p.kind == 'exhaust').length;
			const fw = RiftFlight.forward(D.s), rel = D.ultra.parts.list.filter(p => p.kind == 'exhaust').map(p => V.dot(V.sub(p.p, D.s.p), fw)); out.astern = rel.every(z => z < 0); out.close = rel.every(z => z > -400);
			const lit = shot(); D.game.settings.graphics.fx.particles = false; const dark = shot(); out.off = kinds(); D.game.settings.graphics.fx.particles = true; out.light = [box(lit, 0.3, 0.3, 0.7, 0.9), box(dark, 0.3, 0.3, 0.7, 0.9)];
			D.game.throttle = 0; steps(90); out.rest = kinds(); out.restN = D.ultra.parts.list.length;
			D.game.chase = false; D.game.throttle = 1; steps(40); out.cockpit = kinds(); D.game.throttle = 0; return out });
		ok('1. seen from outside, a ship under thrust trails exhaust: particles astern of it, close behind', ex.chase.exhaust > 10 && ex.n > 10 && ex.astern && ex.close, ex);
		ok('2. they light the picture behind the ship; with the Particles switch off there are none', ex.light[0] > ex.light[1] && ex.off.exhaust == 0, ex);
		ok('3. the throttle closed, the trail is gone within a second and a half; from the cockpit one\'s own exhaust is not drawn', ex.rest.exhaust == 0 && ex.restN == 0 && ex.cockpit.exhaust == 0, ex);
		/* sparks */
		/* (the owner, 2026-12-29) at speed, each frame as it is drawn: none of the ship's exhaust is ahead of its nozzles; nor when it slows */
		const xb = await f.evaluate(() => { const D = RiftDebug, g = D.game, out = {}; away(); g.chase = true; g.throttle = 1; steps(60);
			const eng = RiftMeshes.engines(RiftMeshes.ship(D.ship.length, D.quality, D.baseShip || D.ship)), zN = Math.max(...eng.map(e => e.p[2]));
			const ahead = () => { const fw = RiftFlight.forward(D.s); return D.ultra.parts.list.filter(p => p.kind == 'exhaust' && V.dot(V.sub(p.p, D.s.p), fw) > zN + 0.01).length };
			let fast = 0, n = 0, v = 0; for (let i = 0; i < 90; i++) { D.s.v = V.mul(RiftFlight.forward(D.s), 300); D.step(1); fast += ahead(); n += D.ultra.parts.list.filter(p => p.kind == 'exhaust').length; v = V.len(D.s.v) }
			let slow = 0, made = 0; g.throttle = 0.2; for (let i = 0; i < 90; i++) { const k = D.ultra.parts.list.filter(p => p.kind == 'exhaust' && p.t < 0.02).length; D.s.v = V.mul(RiftFlight.forward(D.s), Math.max(20, 300 - i * 3)); D.step(1); slow += ahead(); made += D.ultra.parts.list.filter(p => p.kind == 'exhaust' && p.t < 0.02).length }
			return {zN, fast, n, v, slow, made} });
		ok('3a. at 300 m/s none of the ship\'s exhaust is drawn ahead of its nozzles, in any frame; nor while it slows, when its engines give none', xb.n > 200 && xb.fast == 0 && xb.slow == 0 && xb.made == 0, xb);
		const sp = await f.evaluate(() => { const D = RiftDebug, out = {}; away(); const fw = RiftFlight.forward(D.s); D.step(2);
			D.game.booms.push({pos: V.add(D.s.p, V.mul(fw, 120)), t: D.game.t, r: 12, col: [1, 0.72, 0.4], life: 1.8}); D.game.booms.push({pos: V.add(D.s.p, V.mul(fw, 200)), t: D.game.t, r: 12, col: [0.6, 0.75, 1], life: 1.2});
			D.step(2); out.first = kinds().spark; out.made = D.ultra.parts.list.filter(p => p.kind == 'spark').length; steps(20); out.later = kinds().spark; steps(90); out.end = D.ultra.parts.list.filter(p => p.kind == 'spark').length; return out });
		ok('4. a blast throws sparks once (an arrival\'s cool flash none), and they burn out in about a second', sp.first > 10 && sp.made == sp.first && sp.later > 0 && sp.later <= sp.first && sp.end == 0, sp);
		/* dust near the port */
		const du = await f.evaluate(() => { const D = RiftDebug, out = {}, st = D.station, sun = D.scene.bodies[0], o = V.norm(V.sub(st.c, sun.pos));
			D.s.p = V.add(st.c, V.mul(o, st.def.radius + 600)); D.s.q = RiftScene.lookRotation(o, [0, 0, 1]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.step(2); out.near = kinds().dust;
			const a = (D.ultra.lamps || []).filter(l => l.what == 'dust').map(l => V.sub(l.pos, st.c).map(v => v.toFixed(2)).join()); steps(30); const b = new Set((D.ultra.lamps || []).filter(l => l.what == 'dust').map(l => V.sub(l.pos, st.c).map(v => v.toFixed(2)).join())); out.held = a.filter(k => b.has(k)).length / Math.max(1, a.length);
			D.game.settings.a11y.motion = true; D.step(2); out.motion = kinds().dust; D.game.settings.a11y.motion = false;
			D.game.settings.graphics.fx.particles = false; D.step(2); out.off = kinds().dust; D.game.settings.graphics.fx.particles = true;
			away(); D.step(2); out.far = kinds().dust; return out });
		ok('5. dust hangs near the port, the same motes holding their places about it; none out in open space', du.near > 5 && du.held > 0.8 && du.far == 0, du);
		ok('6. with Reduce motion no dust streams past; with the switch off none either', du.motion == 0 && du.off == 0, du);
		/* High */
		const hi = await f.evaluate(() => { const D = RiftDebug, st = D.station, sun = D.scene.bodies[0], o = V.norm(V.sub(st.c, sun.pos)); D.game.settings.graphics.quality = 'high'; D.ultra.apply();
			D.s.p = V.add(st.c, V.mul(o, st.def.radius + 600)); D.game.chase = true; D.game.throttle = 1; D.game.booms.push({pos: V.add(D.s.p, V.mul(o, 100)), t: D.game.t, r: 12, col: [1, 0.72, 0.4], life: 1.8}); steps(30); const k = kinds(); D.game.chase = false; D.game.throttle = 0; return k });
		ok('7. at High there are no particles at all', hi.exhaust + hi.spark + hi.dust + hi.ice + hi.grit == 0, hi);
		await sleep(300);
		ok('8. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
