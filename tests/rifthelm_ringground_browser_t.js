/* Rifthelm: the shadows of a ringed world close to it, in Chromium (Playwright) (docs/plan-rifthelm-ultra-worlds.md, Part 5
   item 5, "The rest of item 5 as built"): at Ultra the ground of an airless ringed world (its terrain tiles) takes the rings'
   shadow as the world seen from afar does, light coming through the gaps; the rings' asteroids behind the world are in its
   shadow, and a ship among them; at High nothing changes; no errors.
     node tests/rifthelm_ringground_browser_t.js [PORT] [folder for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js'), fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8646), OUT = process.argv[3];
(async () => {
	const g = await start(PORT, {width: 1000, height: 700}, '&quality=ultra');
	try {
		const f = g.f, shot = async n => { if (OUT) { fs.mkdirSync(OUT, {recursive: true}); await g.pg.screenshot({path: path.join(OUT, n + '.png')}) } };
		const found = await f.evaluate(() => {
			const D = RiftDebug, G = RiftGalaxy, home = D.game.star, S = D.game.settings, V = RiftScene.v; for (const k of RiftUltra.FX) S.graphics.fx[k] = false;
			S.graphics.autoRes = false;   /* (or two pictures could differ in size) */
			window.shot = () => { D.step(1); const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const x = c.getContext('2d'); x.drawImage(gl, 0, 0); return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data} };
			window.mean = (S2, r) => { let sum = 0, n = 0; const a = Math.round((0.5 - r) * S2.w), b = Math.round((0.5 + r) * S2.w), c = Math.round((0.5 - r) * S2.h), e = Math.round((0.5 + r) * S2.h); for (let y = c; y < e; y++) for (let x = a; x < b; x++) { const i = (y * S2.w + x) * 4; sum += S2.d[i] + S2.d[i + 1] + S2.d[i + 2]; n++ } return sum / n / 3 };
			let tried = 0;
			for (const s of G.starsNear(home.x, home.y, home.z, 40).sort((a, b) => a.d - b.d)) {
				if (s.id == home.id || !(G.system(s).planets || []).some(p => p.ring && !p.atmo && !p.gas)) continue; if (++tried > 120) break;
				D.enterStar(s); D.game.npcs.length = 0; const sun = D.scene.bodies[0];
				for (const b of D.scene.bodies) { if (!b.ring || b.kind != 'planet' || b.atmo || b.src && b.src.gas) continue;
					/* a place on its day side under the middle of a thick band's shadow, and one under a gap's (on the meridian towards the star) */
					const ax = RiftScene.bodyFrame(b, 0).z, L = V.norm(V.sub(sun.pos, b.pos)), up = V.dot(L, ax); if (Math.abs(up) < 0.12 || Math.abs(up) > 0.85) continue;
					const Lp = V.norm(V.sub(L, V.mul(ax, up))), side = up > 0 ? -1 : 1, B = RiftRings.bands(b.seed), at = {};
					for (let phi = 0.05; phi < 1.3; phi += 0.002) { const d = V.add(V.mul(Lp, Math.cos(phi)), V.mul(ax, side * Math.sin(phi))); if (V.dot(d, L) < 0.15) break;
						const r = Math.cos(phi) + Math.sin(phi) * Math.sqrt(1 - up * up) / Math.abs(up), q = B.find(x => r >= x.r0 && r < x.r1); if (!q) continue; const mid = Math.abs((r - q.r0) / (q.r1 - q.r0) - 0.5); if (mid > 0.1) continue;
						if (!q.gap && q.density != 'sparse' && !at.band) at.band = d; if (q.gap && !at.gap) at.gap = d }
					const behind = B.find(x => !x.gap && (x.r0 + x.r1) / 2 * Math.abs(up) < 0.75);
					if (!at.band || !at.gap || !behind) continue;
					window.RW = {b, ax, L, Lp, at, r: (behind.r0 + behind.r1) / 2 * b.radius, V}; return {star: s.name, world: b.name, up, R: b.radius, tried} } }
			return {none: true, tried} });
		ok('1. an airless ringed world is found near home, with a thick band\'s shadow and a gap\'s light on its day side', !found.none, found);
		if (!found.none) {
			const G = await f.evaluate(() => { const D = RiftDebug, {b, at, ax, L, V} = window.RW, g = D.game, out = {R: b.radius}; g.chase = false;
				const sun = D.scene.bodies[0]; window.hover = (d, h) => { D.s.p = V.add(b.pos, V.mul(d, b.radius + h)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(d, -1), V.norm(V.cross(d, V.cross(ax, d)))); g.cruise.on = false; g.throttle = 0; g.ap = null };
				const H = 2.5e4, t0 = g.t, d0 = g.day, same = () => { g.t = t0; g.day = d0 };
				for (const k of ['band', 'gap']) { for (let i = 0; i < 400; i++) { hover(at[k], H); D.step(1); same(); if (i > 20 && g.lod.terrain && g.lod.terrain.tiles > 20 && window.nb == g.lod.terrain.built) break; window.nb = g.lod.terrain && g.lod.terrain.built }
					g.noRingSh = false; same(); hover(at[k], H); const on = shot(), tiles = g.lod.terrain; g.noRingSh = true; same(); hover(at[k], H); const off = shot(); g.noRingSh = false; out[k] = {on: mean(on, 0.012), off: mean(off, 0.012), tiles: tiles && tiles.tiles} }
				/* the same place, the world as its sphere (no tiles) */
				out.want = 1 - RiftMeshes.ringShadowOnWorld((() => { const f = RiftScene.bodyFrame(b, 0), d = at.band; return [V.dot(d, f.x), V.dot(d, f.y), V.dot(d, f.z)] })(), (() => { const f = RiftScene.bodyFrame(b, 0); return [V.dot(L, f.x), V.dot(L, f.y), V.dot(L, f.z)] })(), RiftRings.bands(b.seed).map(x => x.gap ? 0 : {dense: 0.9, moderate: 0.65, sparse: 0.4}[x.density]), 1.35, 2.3) * 0.8;
				return out });
			ok('2. the ground under a thick band (drawn from its tiles) is as much darker as the shadow is dark', G.band.tiles > 5 && G.band.off > 12 && Math.abs(G.band.on / G.band.off - G.want) < 0.1, G);
			ok('3. and under a gap the light comes through', G.gap.off > 12 && Math.abs(G.gap.on / G.gap.off - 1) < 0.03, G);
			await f.evaluate(() => { hover(RW.at.band, 9e4); RiftDebug.step(1); for (let i = 0; i < 120; i++) { hover(RW.at.band, 9e4); RiftDebug.step(1) } }); await shot('ground');
			const K = await f.evaluate(() => { const D = RiftDebug, {b, L, Lp, ax, r, V} = window.RW, g = D.game, out = {};
				const go = k => { const p = V.add(b.pos, V.mul(Lp, r * k)); D.s.p = p; D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.norm(V.cross(ax, Lp)), ax); g.cruise.on = false; g.throttle = 0; g.ap = null };
				const read = () => { const it = D.drawn(), rocks = it.filter(x => g.rocks.some(q => q.mesh == x.id && q.pos == x.pos)), me = it.find(x => x.id == 'ship'); return {rocks: rocks.length, lit: rocks.reduce((a, x) => a + (x.lc ? x.lc[0] : 1), 0) / Math.max(1, rocks.length), ship: me && (me.lc ? me.lc[0] : 1)} };
				for (const [n, k] of [['behind', -1], ['toward', 1]]) { g.chase = true; for (let i = 0; i < 3; i++) { go(k); D.step(1) } go(k); D.step(1); out[n] = read(); g.chase = false;   /* (the pictures without the ship: its lamps blink) */
					go(k); const t0 = g.t, d0 = g.day; const on = shot(); g.t = t0; g.day = d0; g.noRingSh = true; go(k); const off = shot(); g.noRingSh = false;
					let dark = 0, light = 0; for (let i = 0; i < on.d.length; i += 4) { const a = on.d[i] + on.d[i + 1] + on.d[i + 2], c = off.d[i] + off.d[i + 1] + off.d[i + 2]; if (a < c - 24) dark++; if (a > c + 24) light++ } out[n].dark = dark; out[n].light = light }
				return out });
			ok('4. the rings\' asteroids behind the world are in its shadow (6% of the star\'s light), and the ship among them: the picture is darker there, nothing lighter', K.behind.rocks > 5 && Math.abs(K.behind.lit - 0.06) < 0.02 && Math.abs(K.behind.ship - 0.06) < 0.02 && K.behind.dark > 200 && K.behind.light == 0, K);
			ok('5. those towards the star are as lit as ever', K.toward.rocks > 5 && K.toward.lit == 1 && K.toward.ship == 1 && K.toward.dark == 0 && K.toward.light == 0, K);
			await f.evaluate(() => { const D = RiftDebug, {b, Lp, ax, r, V} = window.RW; D.s.p = V.add(b.pos, V.mul(Lp, -r)); D.s.q = RiftScene.lookRotation(V.norm(V.cross(ax, Lp)), ax); D.game.chase = true; D.step(2) }); await shot('rocks');
			const H = await f.evaluate(() => { const D = RiftDebug, g = D.game, {at} = window.RW; g.settings.graphics.quality = 'high'; D.ultra.apply(); g.chase = false; for (let i = 0; i < 60; i++) { hover(at.band, 2.5e4); D.step(1) }
				const t0 = g.t, d0 = g.day; hover(at.band, 2.5e4); const a = shot(); g.t = t0; g.day = d0; g.noRingSh = true; hover(at.band, 2.5e4); const c = shot(); g.noRingSh = false; let n = 0; for (let i = 0; i < a.d.length; i++) if (Math.abs(a.d[i] - c.d[i]) > 2) n++; return {differ: n / a.d.length, lit: mean(a, 0.012), shaded: g.lod.shaded || 0, lc: D.drawn().filter(x => x.lc).length} });
			ok('6. at High the ground there is lit as before', H.differ < 0.001 && H.lit > G.band.on * 1.5 && H.lc == 0, H);
		}
		await sleep(300);
		ok('7. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
