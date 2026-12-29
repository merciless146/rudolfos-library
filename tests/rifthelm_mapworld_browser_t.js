/* Rifthelm's worlds drawn from their maps, in Chromium (Playwright) (docs/plan-rifthelm-ultra-worlds.md, Parts 4 and 5): at Ultra, with
   the maps' package there, a living world shows the land and sea of its own map, where the map has them; a locked world's map
   faces its star; its towns stand on its land, and stay there as the game's time passes; from afar it has the colour it has near by; at High (the owner, 2026-12-29) the same map
   half as fine; at Low no map is read; no errors.
     node tests/rifthelm_mapworld_browser_t.js [PORT] [FILE.png] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const PORT = +(process.argv[2] || 8652), PIC = process.argv[3];
(async () => {
	const g = await start(PORT, {width: 720, height: 640}, '&quality=high', {maps: true}), asked = [], all = [];
	g.pg.on('request', r => { const m = /rudolf-rifthelm-maps\/www\/(.+)$/.exec(r.url()); if (m) { asked.push(m[1]); all.push(m[1]) } });
	try {
		const f = g.f;
		await f.evaluate(() => {
			const D = RiftDebug, S = D.game.settings, A = RiftGalaxy.sampleGalaxy(400, 99), W = window.T = {}; for (const k of RiftUltra.FX) S.graphics.fx[k] = false; S.graphics.autoRes = false;
			W.find = test => { for (const s of A) { const p = RiftGalaxy.system(s).planets.find(p => !p.host && RiftMapWorld.setOf(p) && !p.ring && test(p)); if (p) return {s, p} } throw new Error('no such world') };
			W.go = w => { D.enterStar(w.s); D.game.npcs.length = 0; W.b = D.scene.bodies.find(b => b.name == w.p.name); W.sun = D.scene.bodies[0]; return {name: W.b.name, type: W.b.type, set: RiftMapWorld.setOf(W.b.src)} };
			/* over the world, `k` from its middle in radii, `side` of the way to the star (1: over the middle of its day) */
			W.put = (k, side) => { const b = W.b, L = V.norm(V.sub(W.sun.pos, b.pos)), X = V.norm(V.cross(L, [0, 0, 1])), u = V.norm(V.add(V.mul(L, side), V.mul(X, Math.sqrt(1 - side * side)))); D.s.p = V.add(b.pos, V.mul(u, b.radius * k)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(u, -1), [0, 0, 1]); D.game.chase = false; D.step(1) };
			W.shot = (k, side) => { W.put(k, side); const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const x = c.getContext('2d'); W.put(k, side); x.drawImage(gl, 0, 0); W.cv = c; return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data} };
			W.wait = async (k, side) => { const t0 = performance.now(); let last = t0, gap = 0; W.put(k, side); while (!W.b.mapNow && performance.now() - t0 < 15000) { await new Promise(r => setTimeout(r, 4)); const n = performance.now(); gap = Math.max(gap, n - last); if (n - (W.at || 0) > 60) { W.at = n; W.put(k, side) } last = performance.now() } return {ms: Math.round(performance.now() - t0), gap: Math.round(gap)} };
			W.differ = (a, b, lim) => { let n = 0; for (let i = 0; i < a.d.length; i += 4) if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > lim) n++; return n / (a.d.length / 4) };
			/* how far the world has turned, as the game draws it (play.js spinDay): by the day its system was entered on (the scene's) and
			   the clock since. Not by the game's day, which runs on with the clock, sixty times as fast: reckoned from that, a place
			   seemed to slide along the map by more than half a degree in each second of play, and the towns to stand in the sea
			   (found 2026-12-29: the world itself never moved against its map) */
			W.turn = () => RiftScene.turnOf(W.b, D.scene.day, D.game.t);
			/* the places seen in a picture just taken: each pixel's way from the world's middle, in the world's own frame */
			W.seen = (P, step, fn) => { const b = W.b, B = RiftRender.basis(D.s.q), cam = V.add(D.s.p, V.mul(B.f, D.ship.length * 0.3)), o = V.sub(cam, b.pos), T = Math.tan(D.game.settings.graphics.fov * Math.PI / 360), bf = RiftScene.bodyFrame(b, W.turn());
				for (let y = 0; y < P.h; y += step) for (let x = 0; x < P.w; x += step) { const v = V.norm(V.add(B.f, V.add(V.mul(B.r, (2 * (x + 0.5) / P.w - 1) * T * P.w / P.h), V.mul(B.u, (1 - 2 * (y + 0.5) / P.h) * T)))), h = V.dot(o, v), q = h * h - V.dot(o, o) + b.radius * b.radius; if (q < 0) continue;
					const n = V.norm(V.add(o, V.mul(v, -h - Math.sqrt(q)))); if (V.dot(n, v) > -0.35) continue; const i = (y * P.w + x) * 4; fn([V.dot(n, bf.x), V.dot(n, bf.y), V.dot(n, bf.z)], [P.d[i], P.d[i + 1], P.d[i + 2]], n) } };
			/* the map's height there, by hand: turned, mirrored, read */
			W.height = (n, m, px, L) => { const a = m.look.locked ? Math.atan2(L[1], L[0]) : m.turn * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), x = n[0] * c + n[1] * s, y = (n[1] * c - n[0] * s) * m.east, z = n[2] * m.north; return px[Math.min(511, Math.floor(Math.acos(z) / Math.PI * 512)) * 1024 + Math.min(1023, Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 0.5) * 1024))] / 255 };
			W.ultra = q => { S.graphics.quality = q; D.ultra.apply() };
		});
		/* ---------- Low, High, then Ultra ---------- */
		/* (the game opens at High, over a world of its own: what that asked for is not this test's) */
		await f.evaluate(() => T.ultra('low')); await sleep(400); asked.length = 0;
		const a = await f.evaluate(async () => { const w = T.find(p => p.alive && !p.locked && p.floraCol == 'green' && p.sand == 'tan' && p.sea > 0.4 && p.sea < 0.7 && p.ice > 60); const at = T.go(w); T.w1 = w; T.high = T.shot(2.2, 0.9); await new Promise(r => setTimeout(r, 300)); T.high2 = T.shot(2.2, 0.9); return {at, map: !!T.b.mapNow, still: T.differ(T.high, T.high2, 0)} });
		ok('1. at Low the world is drawn without a map, and neither a map nor their list is read', !a.map && !asked.length && a.still < 0.001, [a, asked]);
		const hi = await f.evaluate(async () => { T.ultra('high'); const t = await T.wait(2.2, 0.9), P = T.shot(2.2, 0.9); T.hi = P; return {t, half: T.b.mapNow && T.b.mapNow.half, cloud: !!T.b.cloudNow, diff: T.differ(T.high, P, 40)} });
		ok('1b. at High it is drawn from its map, half as fine, without clouds: the list and that one map are read', hi.half === true && !hi.cloud && hi.diff > 0.1 && asked.filter(x => /\.webp$/.test(x)).length == 1, [hi, asked]);
		const b = await f.evaluate(async () => { T.ultra('ultra'); const t = await T.wait(2.2, 0.9); for (let i = 0; i < 400 && (!T.b.mapNow || T.b.mapNow.half); i++) { T.put(2.2, 0.9); await new Promise(r => setTimeout(r, 50)) } const P = T.shot(2.2, 0.9); T.near = P; const fine = T.b.mapNow && !T.b.mapNow.half, same = T.differ(T.hi, P, 90); if (!fine) return {t, map: null}; T.near = P; return {t, map: T.b.mapNow && {sea: T.b.mapNow.sea}, id: T.b.mapped.pick.id, diff: T.differ(T.high, P, 40), png: T.cv.toDataURL()} });
		if (PIC) require('fs').writeFileSync(PIC, Buffer.from(b.png.split(',')[1], 'base64'));
		console.log('  ' + a.at.name + ' (' + a.at.type + '): ' + b.id + ', read and made ready in ' + b.t.ms + ' ms, no piece of it over ' + b.t.gap + ' ms');
		ok('2. at Ultra it is drawn from the whole map: that one map was read once, for both settings', b.map && b.diff > 0.1 && asked.join() == b.id.replace('-', '/') + '.webp', [b.map, b.diff, asked, all]);
		const c = await f.evaluate(async () => { const m = await RiftMaps.load(T.b.mapped.pick.id), k = T.b.mapNow; let n = 0, right = 0, land = 0; T.seen(T.near, 4, (d, c) => { const h = T.height(d, k, m.px), white = Math.min(...c) > 110; if (Math.abs(h - k.sea) < 0.02 || white || Math.abs(d[2]) > 0.8) return; n++; const isLand = c[2] < Math.max(c[0], c[1]); if (h > k.sea) land++; if (isLand == (h > k.sea)) right++ }); return {n, right: right / n, land: land / n} });
		ok('3. land and sea lie where the map has them, at the world\'s own sea level (' + (c.right * 100).toFixed(1) + '% of ' + c.n + ' places)', c.n > 1000 && c.right > 0.94 && c.land > 0.03 && c.land < 0.97, c);
		/* ---------- two worlds on one map; from afar ---------- */
		const d = await f.evaluate(async () => { const m = T.b.mapped.pick, t0 = m.turn, e0 = m.east; m.turn = (t0 + 0.37) % 1; m.east = -e0; const P = T.shot(2.2, 0.9); m.turn = t0; m.east = e0; const back = T.shot(2.2, 0.9); return {other: T.differ(T.near, P, 40), back: T.differ(T.near, back, 0)} });
		ok('4. another world on the same map, turned and mirrored otherwise, looks another world; the same one the same', d.other > 0.05 && d.back < 0.001, d);
		const e = await f.evaluate(() => { const mean = P => { const s = [0, 0, 0]; let n = 0; T.seen(P, 3, (d, c) => { for (let i = 0; i < 3; i++) s[i] += c[i]; n++ }); return s.map(v => v / n / 255) }, near = [0, 0, 0]; for (let i = 0; i < 6; i++) { const t = T.b.mapped.pick.turn; T.b.mapped.pick.turn = i / 6; mean(T.shot(2.2, 0.97)).forEach((v, j) => near[j] += v / 6); T.b.mapped.pick.turn = t } T.put(400, 0.97); return {near, pal: T.b.mapped.pal, far: T.b.mapNow === null} });
		ok('5. from afar it is a dot in the colour its surface has on average', e.far && e.near.every((v, i) => Math.abs(v / (e.near[0] + e.near[1] + e.near[2]) - e.pal[i] / (e.pal[0] + e.pal[1] + e.pal[2])) < 0.08), e);
		/* ---------- its towns ---------- */
		const lampsOf = () => f.evaluate(async () => { const b = T.b, D = RiftDebug, lit = () => { b.cityDay = Math.floor(D.game.day); b.city = [1, 77]; b.cityC = {cols: [[1, 0.8, 0.48]], avg: [1, 0.8, 0.48], locked: false} }; const m = await RiftMaps.load(b.mapped.pick.id); let lamps = 0, wet = 0;
			for (let i = 0; i < 4; i++) { const t = b.mapped.pick.turn; b.mapped.pick.turn = i / 4; T.put(2.2, -0.95); lit(); const P = T.shot(2.2, -0.95), k = b.mapNow; T.seen(P, 1, (d, c) => { if (c[0] > 120 && c[0] > c[2] + 30) { lamps++; if (T.height(d, k, m.px) < k.sea - 0.03) wet++ } }); b.mapped.pick.turn = t } b.city = null; b.cityC = null; b.cityDay = undefined; return {lamps, wet, off: (RiftScene.turnOf(b, D.game.day, D.game.t) - T.turn()) * 57.3} });
		const h = await lampsOf();
		ok('6. at night its towns stand on its land, none out at sea (' + h.lamps + ' lit points)', h.lamps > 200 && h.wet / h.lamps < 0.01, h);
		/* (2026-12-29) and they stay there as the game's time passes: a minute of play (an hour of the game's clock), then a day and a
		   half more as a journey adds them, then an hour of the world's own turning. Each time the coasts and the towns are where the
		   map has them */
		const coast = () => f.evaluate(async () => { const m = await RiftMaps.load(T.b.mapped.pick.id), P = T.shot(2.2, 0.9), k = T.b.mapNow; let n = 0, right = 0; T.seen(P, 4, (d, c) => { const h = T.height(d, k, m.px); if (Math.abs(h - k.sea) < 0.02 || Math.min(...c) > 110 || Math.abs(d[2]) > 0.8) return; n++; if ((c[2] < Math.max(c[0], c[1])) == (h > k.sea)) right++ }); return {n, right: right / n} });
		const later = [], was = await f.evaluate(() => [RiftDebug.game.t, RiftDebug.game.day]);
		for (const pass of [() => { RiftDebug.step(3600, false) }, () => { RiftDebug.game.day += 1.5; RiftDebug.step(2, false) }, () => { RiftDebug.game.t += 72000; RiftDebug.step(2, false) }]) { const t0 = await f.evaluate(() => T.turn()); await f.evaluate(pass); const c = await coast(), l = await lampsOf(); later.push({turned: (await f.evaluate(() => T.turn()) - t0) * 57.3, right: c.right, n: c.n, lamps: l.lamps, wet: l.wet, off: l.off}) }
		await f.evaluate(was => { RiftDebug.game.t = was[0]; RiftDebug.game.day = was[1] }, was);   /* (the clock back, for check 8's picture of the world as it stood) */
		ok('6b. a minute of play later, a day and a half later, an hour of its turning later: its coasts and its towns are where the map has them (' + later.map(x => (x.right * 100).toFixed(1) + '%, ' + x.wet + ' of ' + x.lamps + ' at sea').join('; ') + ')',
			later.every(x => x.n > 1000 && x.right > 0.94 && x.lamps > 200 && x.wet / x.lamps < 0.01) && Math.abs(later[0].off) > 20 && later[2].turned > 20, later);
		/* ---------- a locked world ---------- */
		const l = await f.evaluate(async () => { const w = T.find(p => p.alive && p.locked && p.ice > 95 && p.ice < 150); const at = T.go(w), t = await T.wait(2.2, 1), P = T.shot(2.2, 1), b = T.b; b.phase += 1.3; const Q = T.shot(2.2, 1), mid = V.norm(V.sub(T.sun.pos, b.pos)), m = await RiftMaps.load(b.mapped.pick.id), k = b.mapNow; let n = 0, right = 0;
			const R = T.shot(2.2, 1), bf = RiftScene.bodyFrame(b, T.turn()), L = [V.dot(mid, bf.x), V.dot(mid, bf.y), V.dot(mid, bf.z)]; T.seen(R, 4, (d, c) => { const hh = T.height(d, k, m.px, L); if (Math.abs(hh - k.sea) < 0.02) return; n++; if ((c[2] < Math.max(c[0], c[1])) == (hh > k.sea)) right++ });
			const N = T.shot(2.2, -0.9); let ice = 0, open = 0; T.seen(N, 4, (d, c, v) => { const a = Math.acos(V.dot(v, mid)) * 57.3; if (a > b.src.ice + 12) { open++; if (Math.max(...c) >= 6 && Math.min(...c) > 0.7 * Math.max(...c)) ice++ } });
			return {at, turned: T.differ(P, Q, 40), right: right / n, n, locked: b.mapped.pick.m.locked, open, ice: open ? ice / open : -1} });
		ok('7. a locked world\'s map, one made for it, has its middle under the star, however the world is turned; its night side is iced over', l.locked && l.turned < 0.02 && l.right > 0.9 && l.open > 300 && l.ice > 0.8, l);
		/* ---------- back at Low ---------- */
		asked.length = 0; const z = await f.evaluate(async () => { T.ultra('low'); T.go(T.w1); const P = T.shot(2.2, 0.9); await new Promise(r => setTimeout(r, 200)); return {map: !!T.b.mapNow, atmo: true, n: T.differ(P, T.high, 40)} });
		ok('8. back at Low: the world without its map again, nothing read', !z.map && z.n < 0.02 && !asked.length, [z, asked]);
		await sleep(300);
		ok('9. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
