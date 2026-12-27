/* Rifthelm: a ringed world's shadows in Chromium (Playwright) (docs/plan-rifthelm-ultra-worlds.md, Part 5 item 5): at Ultra
   the rings behind a ringed world lie in its shadow while those towards the star stay lit, and the rings shade the world;
   at High nothing changes; no errors.
     node tests/rifthelm_ringshadow_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const PORT = +(process.argv[2] || 8644);
(async () => {
	const g = await start(PORT, {width: 1000, height: 700}, '&quality=ultra');
	try {
		const f = g.f;
		/* a system near home with a ringed world whose star stands low over the rings' plane (so the shadow lies along them) */
		const found = await f.evaluate(() => {
			const D = RiftDebug, G = RiftGalaxy, home = D.game.star, S = D.game.settings; for (const k of RiftUltra.FX) S.graphics.fx[k] = false;   /* (Ultra with every effect off: the frame as it is drawn) */
			S.graphics.autoRes = false;   /* (it goes by the real clock: on a busy machine the second of two pictures could come out smaller) */
			window.shot = () => { D.step(1); const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const x = c.getContext('2d'); x.drawImage(gl, 0, 0); return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data} };
			window.box = (S2, cx, cy, r) => { let sum = 0, n = 0; const a = Math.round((cx - r) * S2.w), b = Math.round((cx + r) * S2.w), c = Math.round((cy - r) * S2.h), e = Math.round((cy + r) * S2.h); for (let y = c; y < e; y++) for (let x = a; x < b; x++) { const i = (y * S2.w + x) * 4; sum += 0.3 * S2.d[i] + 0.59 * S2.d[i + 1] + 0.11 * S2.d[i + 2]; n++ } return sum / Math.max(1, n) };
			let tried = 0;
			for (const s of G.starsNear(home.x, home.y, home.z, 12).sort((a, b) => a.d - b.d)) {
				if (s.id == home.id || !(G.system(s).planets || []).some(p => p.ring)) continue; if (++tried > 14) break;
				D.enterStar(s); D.game.npcs.length = 0; const sun = D.scene.bodies[0];
				for (const b of D.scene.bodies) { if (!b.ring || b.kind != 'planet') continue;
					const ax = RiftScene.bodyFrame(b, 0).z, L = V.norm(V.sub(sun.pos, b.pos)), up = V.dot(L, ax); if (Math.abs(up) > 0.4 || Math.abs(up) < 0.05) continue;
					const B = RiftRings.bands(b.seed), solid = B.filter(x => !x.gap && (x.r0 + x.r1) / 2 * Math.abs(up) < 0.8); if (!solid.length) continue;
					window.RW = {b, ax, L, up, r: (solid[0].r0 + solid[0].r1) / 2}; return {star: s.name, world: b.name, up, r: window.RW.r, tried, type: b.type} } }
			return null });
		ok('1. a ringed world is found near home, its star low over its rings', !!found, found);
		if (found) {
			const R = await f.evaluate(() => { const D = RiftDebug, {b, ax, L, up, r} = window.RW, out = {};
				/* from over the pole on the far side of the rings' plane from the star, six radii off, the star's side of the picture up */
				const side = V.mul(ax, up > 0 ? -1 : 1), Lp = V.norm(V.sub(L, V.mul(ax, V.dot(L, ax))));
				const place = () => { D.s.p = V.add(b.pos, V.mul(side, b.radius * 6)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(side, -1), Lp); D.game.chase = false };
				const k = (r / 6) / Math.tan(D.game.settings.graphics.fov / 2 * Math.PI / 180) * 0.5, pk = (1 / 6) / Math.tan(D.game.settings.graphics.fov / 2 * Math.PI / 180) * 0.5;   /* (how far from the middle of the picture, as a share of its height) */
				const read = S2 => ({behind: box(S2, 0.5, 0.5 + k, 0.012), toward: box(S2, 0.5, 0.5 - k, 0.012), world: box(S2, 0.5, 0.5, pk * 0.6)});
				const diff = (A, B2) => { let dark = 0, light = 0; const x0 = Math.round(A.w / 2 - pk * A.h), x1 = Math.round(A.w / 2 + pk * A.h), y0 = Math.round(A.h * (0.5 - pk)), y1 = Math.round(A.h * (0.5 + pk)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * A.w + x) * 4, a = A.d[i] + A.d[i + 1] + A.d[i + 2], c = B2.d[i] + B2.d[i + 1] + B2.d[i + 2]; if (a < c - 24) dark++; if (a > c + 24) light++ } return {dark, light} };
				place(); D.step(3); const t0 = D.game.t, d0 = D.game.day, now = () => { D.game.t = t0; D.game.day = d0 };   /* (every picture at the same moment: the world turns) */
				now(); D.game.noRingSh = false; place(); const on = shot(); now(); D.game.noRingSh = true; place(); const off = shot(); D.game.noRingSh = false;
				/* the world's lit face, from the star's side and a little off the rings' plane, where their shadow falls across it */
				const sd = V.norm(V.add(V.cross(ax, Lp), V.add(V.mul(Lp, 0.5), V.mul(side, 0.45)))), face = () => { D.s.p = V.add(b.pos, V.mul(sd, b.radius * 6)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(sd, -1), ax) };
				now(); face(); const fOn = shot(); now(); D.game.noRingSh = true; face(); const fOff = shot(); D.game.noRingSh = false; out.face = [box(fOn, 0.5, 0.5, pk * 0.6), box(fOff, 0.5, 0.5, pk * 0.6)]; out.faceDiff = diff(fOn, fOff);
				out.on = read(on); out.off = read(off);
				D.game.settings.graphics.quality = 'high'; D.ultra.apply(); now(); place(); const h1 = shot(); now(); D.game.noRingSh = true; place(); const h2 = shot(); D.game.noRingSh = false;
				out.high = read(h1); let same = 0; for (let i = 0; i < h1.d.length; i += 4) if (h1.d[i] != h2.d[i] || h1.d[i + 1] != h2.d[i + 1] || h1.d[i + 2] != h2.d[i + 2]) same++; out.highDiffer = same / (h1.d.length / 4); out.k = k; return out });
			ok('2. at Ultra the rings behind the world lie in its shadow: far darker there than without the shadow, as lit as ever towards the star', R.off.behind > 12 && R.on.behind < R.off.behind * 0.45 && Math.abs(R.on.toward - R.off.toward) < Math.max(3, R.off.toward * 0.06), R);
			ok('3. and the rings shade the world: bands of its lit face are darker than without them, none of it lighter', R.faceDiff.dark > 200 && R.faceDiff.light == 0 && R.face[0] < R.face[1] - 0.5, {face: R.face, diff: R.faceDiff});
			ok('4. at High there are no such shadows (the rings behind the world are lit), and nothing about the picture has changed', R.high.behind > R.on.behind * 1.8 && R.highDiffer < 0.001, R);
		}
		await sleep(300);
		ok('5. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
