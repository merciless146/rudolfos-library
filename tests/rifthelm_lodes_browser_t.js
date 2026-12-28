/* Rifthelm: lithium and sodium found by a pilot in a belt, in a ring's hotspot and in the ground, in Chromium (Playwright):
   docs/plan-rifthelm-materials.md, Part 3, "The rest as built".
     node tests/rifthelm_lodes_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js'), os = require('os'), path = require('path');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8992)), dir = process.env.SHOTS || os.tmpdir();
	try {
		await f.evaluate(() => { const D = RiftDebug, G = RiftGalaxy; RiftRaids.under = () => false; window.NEW = ['Lithium', 'Sodium'];
			/* the nearest system that `test` finds something in: {star, x} */
			window.__find = test => { const h = D.game.home.star; for (const s of G.starsNear(h.x, h.y, h.z, 14).sort((a, b) => a.d - b.d)) { if (s.kind != 'star' || s.heart) continue; const x = test(s); if (x) return {s, x} } return null };
			window.__at = p => { const s = D.s; s.p = p; s.v = [0, 0, 0]; s.w = [0, 0, 0]; D.game.cruise = {on: false, v: 0, charge: 0}; D.game.npcs = [] } });
		/* a belt */
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game, k = __find(s => { const x = RiftMining.fields(RiftScene.build(s, {day: g.day, port: null}), s).find(x => x.belt && !x.hidden && x.res.length); return x && x.id });
			D.go(k.s); const fd = g.fields.find(x => x.id == k.x); __at(V.add(fd.pos, [0, 0, 900])); D.step(3); const l = g.rocks.filter(r => NEW.some(n => r.comp[n])); if (!l.length) return {res: fd.res, n: g.rocks.length, lode: 0};
			const r = l.sort((a, b) => b.radius - a.radius)[0]; __at(V.add(r.pos, [0, 0, r.radius + 500])); g.tgt = r; D.ship.utility.prospector = true; g.msgs.length = 0; D.step(260); g.msgs = g.msgs.filter(m => 1);
			return {res: fd.res, n: g.rocks.length, lode: l.length, said: g.msgs.map(m => m.text).filter(t => /Prospected/.test(t)), good: Object.keys(r.comp)} });
		ok('1. at a belt that holds one of them, a few of its asteroids carry it, and the resource scanner reads it', b.lode > 0 && b.lode < b.n / 3 && b.said.length == 1 && b.res.some(g => b.said[0].includes(g + ' ')), b);
		/* a hotspot */
		const h = await f.evaluate(() => { const D = RiftDebug, g = D.game, k = __find(s => { if (!RiftGalaxy.system(s).planets.some(p => p.ring && p.ringRes.length)) return null; const x = RiftMining.fields(RiftScene.build(s, {day: g.day, port: null}), s).find(x => x.hotspot && x.hotspot.lode); return x && x.id });
			if (!k) return null; D.go(k.s); const u = D.ship.utility, fd = g.fields.find(x => x.id == k.x); u.array = false; const hid = D.shownFields().includes(fd); u.array = true; const seen = D.shownFields().includes(fd);
			g.msgs.length = 0; __at(V.add(fd.pos, V.mul(fd.normal, 700))); D.step(4); g.tgt = fd; D.step(2, true); const l = g.rocks.filter(r => r.hot == fd.id);
			return {name: fd.name, good: fd.hotspot.good, hid, seen, n: l.length, all: l.every(r => r.comp[fd.hotspot.good] > 0.3), said: g.msgs.map(m => m.text)} });
		await pg.screenshot({path: path.join(dir, 'lode-hotspot.png')});
		ok('2. a ring\'s hotspot of one of them shows only with a prospecting array, says what it is, and all its asteroids carry it', h && !h.hid && h.seen && h.n > 3 && h.all && h.name.startsWith(h.good + ' hotspot') && h.said.some(t => t.startsWith('Mineral hotspot: ' + h.good)), h);
		/* the ground: a deposit in a valley, where the ship is under the radius the world is reckoned by (two thirds of an airless
		   world's ground lies under it, and until this was built nothing was scanned, scooped or fought over it) */
		const d = await f.evaluate(() => { const D = RiftDebug, g = D.game, X = RiftExplore; let at = null;
			const k = __find(s => { for (const p of RiftGalaxy.system(s).planets) for (const w of [p].concat(p.moons || [])) { if (!w.res.includes('Lithium') || !RiftLanding.landable(w).ok) continue; const b = {name: w.name, radius: w.R * 6.371e6 * RiftGalaxy.WORLD_SCALE}, l = X.deposits(b, w, [1, 0, 0], 4000).find(x => x.res == 'Lithium'); if (!l) continue; const bd = RiftScene.build(s, {day: g.day, port: null}).bodies.find(x => x.name == w.name); if (bd && RiftScene.heightAt(bd, l.dir) < -950) { at = l; return w.name } } return null });
			if (!k) return null; D.go(k.s); const b = D.scene.bodies.find(x => x.name == k.x), dir = at.dir, put = () => { const bf = RiftScene.bodyFrame(b, RiftScene.turnOf(b, D.scene.day != null ? D.scene.day : g.day, g.t)), w = V.add(V.add(V.mul(bf.x, dir[0]), V.mul(bf.y, dir[1])), V.mul(bf.z, dir[2])); __at(V.add(b.pos, V.mul(w, b.radius + RiftScene.heightAt(b, dir) + 900))); D.s.v = RiftFlight.frameAt(RiftScene.worldFrame(b), D.s.p).v; D.s.q = RiftScene.lookRotation(V.mul(w, -1), bf.z) };
			g.msgs.length = 0; for (let i = 0; i < 45; i++) { put(); D.step(10) } const t = (g.deposits || []).find(x => x.dep.id == at.id); if (t) g.tgt = t; put(); D.step(2, true);
			return {world: k.x, found: t && t.name, rec: (g.P.deposits || {})[at.id], low: RiftScene.heightAt(b, dir) + 900, said: g.msgs.map(m => m.text).filter(x => /Ground scan/.test(x))} });
		await pg.screenshot({path: path.join(dir, 'lode-ground.png')});
		ok('3. low in a valley, the ground scan finds a lithium deposit, names it, and puts it in the record a colony\'s surface mines are planned from', d && d.low < 0 && d.found == 'Lithium deposit' && d.rec && d.rec.res == 'Lithium' && d.said.some(t => /Lithium/.test(t)), d);
		ok('4. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e)) }
	await close(); done();
})();
