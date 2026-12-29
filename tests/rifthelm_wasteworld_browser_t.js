/* Rifthelm's Wasteland worlds as drawn, in Chromium (Playwright) (docs/plan-rifthelm-ultra-worlds.md, Part 9 item 1): at Ultra, with the
   maps' package there, a Wasteland is drawn from a map with a brownish sea and drained land, the Riftborn's marks lie on it
   where they are said to, and no lamp shines near one; at High it is the plain world it was; no errors.
     node tests/rifthelm_wasteworld_browser_t.js [PORT] [FILE.png] */
const {start, ok, done} = require('./cruise_harness.js');
const PORT = +(process.argv[2] || 8653), PIC = process.argv[3];
(async () => {
	const g = await start(PORT, {width: 720, height: 640}, '&quality=high', {maps: true});
	try {
		const f = g.f;
		await f.evaluate(() => {
			const D = RiftDebug, S = D.game.settings, A = RiftGalaxy.sampleGalaxy(3000, 99).map(s => RiftGalaxy.riftOf(s)), W = window.T = {}; for (const k of RiftUltra.FX) S.graphics.fx[k] = false; S.graphics.autoRes = false;
			W.go = test => { let w = null; for (const s of A) { const p = RiftGalaxy.system(s).planets.find(p => p.type == 'Wasteland' && !p.host && !p.ring && !p.locked && test(p)); if (p) { w = {s, p}; break } } D.enterStar(w.s); D.game.npcs.length = 0; W.b = D.scene.bodies.find(b => b.name == w.p.name); W.sun = D.scene.bodies[0]; return w.p.name };
			/* the camera along u (a way from the world's middle), `k` radii from it */
			W.put = (k, u) => { const b = W.b; D.s.p = V.add(b.pos, V.mul(u, b.radius * k)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(u, -1), Math.abs(u[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]); D.game.chase = false; D.step(1) };
			W.side = side => { const L = V.norm(V.sub(W.sun.pos, W.b.pos)), X = V.norm(V.cross(L, [0, 0, 1])); return V.norm(V.add(V.mul(L, side), V.mul(X, Math.sqrt(1 - side * side)))) };
			W.shot = (k, u) => { W.put(k, u); const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const x = c.getContext('2d'); W.put(k, u); x.drawImage(gl, 0, 0); W.cv = c; return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data} };
			W.wait = async () => { const t0 = performance.now(); while (!W.b.mapNow && performance.now() - t0 < 15000) { W.put(2.2, W.side(0.9)); await new Promise(r => setTimeout(r, 40)) } };
			/* each pixel's place on the world, in the map's own frame (mapworld.js mapDn), and its way from the world's middle */
			/* (a world's turn is reckoned as the game draws it: by the scene's day and the clock, not the game's running day; rifthelm_mapworld_browser_t.js) */
			W.seen = (P, fn, step) => { const b = W.b, B = RiftRender.basis(D.s.q), cam = V.add(D.s.p, V.mul(B.f, D.ship.length * 0.3)), o = V.sub(cam, b.pos), T = Math.tan(S.graphics.fov * Math.PI / 360), bf = RiftScene.bodyFrame(b, RiftScene.turnOf(b, D.scene.day, D.game.t)), m = b.mapNow, a = m ? m.turn * 2 * Math.PI : 0, ca = Math.cos(a), sa = Math.sin(a);
				for (let y = 0; y < P.h; y += step || 1) for (let x = 0; x < P.w; x += step || 1) { const v = V.norm(V.add(B.f, V.add(V.mul(B.r, (2 * (x + 0.5) / P.w - 1) * T * P.w / P.h), V.mul(B.u, (1 - 2 * (y + 0.5) / P.h) * T)))), h = V.dot(o, v), q = h * h - V.dot(o, o) + b.radius * b.radius; if (q < 0) continue;
					const n = V.norm(V.add(o, V.mul(v, -h - Math.sqrt(q)))); if (V.dot(n, v) > -0.35) continue; const X = V.dot(n, bf.x), Y = V.dot(n, bf.y), Z = V.dot(n, bf.z), i = (y * P.w + x) * 4; fn(m ? [X * ca + Y * sa, (Y * ca - X * sa) * m.east, Z * m.north] : [X, Y, Z], [P.d[i], P.d[i + 1], P.d[i + 2]], n) } };
			/* the way in space to a place in the map's frame */
			W.way = d => { const b = W.b, m = b.mapNow, a = m.turn * 2 * Math.PI, x = d[0], y = d[1] * m.east, z = d[2] * m.north, bf = RiftScene.bodyFrame(b, RiftScene.turnOf(b, D.scene.day, D.game.t)), X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a); return V.norm(V.add(V.add(V.mul(bf.x, X), V.mul(bf.y, Y)), V.mul(bf.z, z))) };
			W.marks = () => { const a = W.b.mapped.marks, o = []; for (let i = 0; i < a.length; i += 4) o.push([a[i], a[i + 1], a[i + 2], a[i + 3]]); return o };
			W.near = (d, m) => Math.hypot(d[0] - m[0], d[1] - m[1], d[2] - m[2]) / m[3];
			W.ultra = q => { S.graphics.quality = q; D.ultra.apply() };
			W.mean = P => { const s = [0, 0, 0]; let n = 0; W.seen(P, (d, c) => { n++; c.forEach((v, i) => s[i] += v) }, 3); return s.map(v => v / n) };
		});
		const a = await f.evaluate(async () => { const name = T.go(p => p.sand == 'tan' && p.sea > 0.4 && p.sea < 0.6 && p.ice > 60); T.high = T.shot(2.2, T.side(0.9)); await new Promise(r => setTimeout(r, 200)); return {name, map: !!T.b.mapNow} });
		ok('1. at High a Wasteland is the plain world it was, no map read (' + a.name + ')', !a.map);
		const b = await f.evaluate(async () => { T.ultra('ultra'); await T.wait(); const P = T.shot(2.2, T.side(0.9)), m = await RiftMaps.load(T.b.mapped.pick.id), sea = [0, 0, 0], land = [0, 0, 0]; let ns = 0, nl = 0; T.seen(P, (d, c) => { const h = m.px[Math.min(511, Math.floor(Math.acos(d[2]) / Math.PI * 512)) * 1024 + Math.min(1023, Math.floor((Math.atan2(d[1], d[0]) / (2 * Math.PI) + 0.5) * 1024))] / 255, s = T.b.mapNow.sea; if (h < s - 0.06) { ns++; c.forEach((v, i) => sea[i] += v) } else if (h > s + 0.03) { nl++; c.forEach((v, i) => land[i] += v) } }, 3); return {set: T.b.mapped.pick.m.set, n: T.b.mapped.marks.length / 4, ns, nl, sea: sea.map(v => v / ns), land: land.map(v => v / nl), png: T.cv.toDataURL()} });
		if (PIC) require('fs').writeFileSync(PIC, Buffer.from(b.png.split(',')[1], 'base64'));
		const sat = c => (Math.max(...c) - Math.min(...c)) / Math.max(...c); delete b.png;
		ok('2. at Ultra it is drawn from a map of the lifeless worlds\', its sea a dull brown and darker than its dun land', b.set == 'habitable' && b.ns > 500 && b.nl > 500 && b.sea[0] > b.sea[2] && b.land[0] > b.land[2] && b.sea[0] < b.land[0] * 0.85 && sat(b.sea) < 0.45 && sat(b.land) < 0.55, b);
		/* each mark looked at from over it, by day (the world turned to bring it there) */
		const c = await f.evaluate(() => { const out = [], b = T.b, p0 = b.phase; for (const m of T.marks()) { if (Math.abs(m[2]) > 0.85) continue; let best = -2, at = 0; for (let i = 0; i < 24; i++) { b.phase = p0 + i * Math.PI / 12; const k = V.dot(T.way(m), V.norm(V.sub(T.sun.pos, b.pos))); if (k > best) { best = k; at = b.phase } } b.phase = at; const P = T.shot(1.5, T.way(m)); let n = 0, dark = 0, sum = 0, ro = 0, no = 0; T.seen(P, (d, c) => { const r = T.near(d, m), l = c[0] + c[1] + c[2]; if (r < 0.6) { n++; sum += l } else if (r > 1.5 && r < 3) { no++; ro += l } }); out.push({n, k: +(sum / n / (ro / no)).toFixed(2), sun: +best.toFixed(2)}) } b.phase = p0; return out });
		ok('3. the marks lie where they are said to, far darker than the ground about them', c.length >= 2 && c.every(m => m.n > 20 && m.k < 0.6), c);
		/* lamps: a mark put where they stand thickest takes them away round it, and nowhere else */
		const d = await f.evaluate(() => { const b = T.b, D = RiftDebug, keep = b.mapped.marks, lit = () => { b.cityDay = Math.floor(D.game.day); b.city = [1, 77]; b.cityC = {cols: [[1, 0.8, 0.48]], avg: [1, 0.8, 0.48], locked: false} }, night = T.side(-0.95), look = () => { T.put(2.2, night); lit(); return T.shot(2.2, night) }, lamps = P => { const L = []; T.seen(P, (d, c) => { if (c[0] > 90 && c[0] > c[2] + 30) L.push(d) }); return L };
			b.mapped.marks = null; const before = lamps(look()); let best = null, n = 0; for (let i = 0; i < before.length; i += 5) { const m = [...before[i], 0.02], k = before.filter(d => T.near(d, m) < 7).length; if (k > n) { n = k; best = m } }
			b.mapped.marks = new Float32Array(best); const after = lamps(look()), own = (b.mapped.marks = keep, lamps(look())), M = T.marks(); b.city = null; b.cityC = null;
			return {before: before.length, near: n, left: after.filter(d => T.near(d, best) < 6.9).length, far0: before.filter(d => T.near(d, best) > 9).length, far: after.filter(d => T.near(d, best) > 9).length, own: own.length, bad: own.filter(d => M.some(m => T.near(d, m) < 6.9)).length} });
		ok('4. no lamp stands within three times a mark\'s width of it, and those farther off stay', d.near > 10 && d.left == 0 && d.far > 0.97 * d.far0 && d.own > 100 && d.bad == 0, d);
		/* black sand: a brown sea; from afar: the colour it has near by */
		const e = await f.evaluate(async () => { const near = [0, 0, 0]; for (let i = 0; i < 6; i++) { const t = T.b.mapped.pick.turn; T.b.mapped.pick.turn = i / 6; T.mean(T.shot(2.2, T.side(0.97))).forEach((v, j) => near[j] += v / 6); T.b.mapped.pick.turn = t } const far = RiftMapWorld.hazed(T.b.mapped.pal, T.b.mapped.look.haze); T.go(p => p.sand == 'black' && p.sea > 0.5 && p.sea < 0.7 && p.ice > 60); await T.wait(); return {near, far, black: T.mean(T.shot(2.2, T.side(0.9))), sea: T.b.mapped.look.cols[1]} });
		const part = c => c.map(v => v / (c[0] + c[1] + c[2]));
		ok('5. from afar it has the colour it has near by; one of black sand has a browner sea', part(e.near).every((v, i) => Math.abs(v - part(e.far)[i]) < 0.05) && sat(e.sea) > 0.5 && e.black[0] > e.black[2], e);
		const z = await f.evaluate(async () => { T.ultra('high'); T.go(p => p.sand == 'tan' && p.sea > 0.4 && p.sea < 0.6 && p.ice > 60); const P = T.shot(2.2, T.side(0.9)); let n = 0; for (let i = 0; i < P.d.length; i++) if (Math.abs(P.d[i] - T.high.d[i]) > 14) n++; return {map: !!T.b.mapNow, n: n / P.d.length} });
		ok('6. back at High, the plain world again', !z.map && z.n < 0.02, z);
		ok('7. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
