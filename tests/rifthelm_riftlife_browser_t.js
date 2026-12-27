/* Rifthelm: a Wasteland world and a living world of the Rift as the player meets them, in Chromium (Playwright):
   docs/plan-rifthelm-ultra-worlds.md, Part 1 item 6 and Part 9 item 1. Flown to in the Rift: the navigation list's icon
   and name for a Wasteland, the telescope's reading of it in English and in another language, and the game drawing
   both systems without an error.
     node tests/rifthelm_riftlife_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {f, errs, close} = await start(+(process.argv[2] || 8999));
	try {
		/* two of the Rift's own stars near the pilot's home, turned over: one with a Wasteland world, one with a living world */
		const found = await f.evaluate(() => { const G = RiftGalaxy, g = RiftDebug.game, at = G.toRift([g.star.x, g.star.y, g.star.z]); G.realm('rift');
			try { let w = null, l = null; for (const s of G.starsNear(at[0], at[1], at[2], 14)) { if (s.heart) continue; const pl = G.system(s).planets; if (!w && pl.some(p => p.type == 'Wasteland')) w = s.id; if (!l && pl.some(p => p.alive) && !pl.some(p => p.type == 'Wasteland')) l = s.id; if (w && l) break } return {w, l} } finally { G.realm('normal') } });
		ok('1. the Rift near home has a system with a Wasteland world and one with a living world', !!(found.w && found.l), found);
		const seen = await f.evaluate(id => { const G = RiftGalaxy, D = RiftDebug, g = D.game, X = RiftExplore; G.realm('rift'); RiftRaids.under = () => false; const s = G.lookup(id, null); D.go(s); D.step(3);
			X.chartSystem(g.P, s, g.day, {wild: true}); X.seeAll(g.P, s); D.step(2);
			const p = G.system(s).planets.find(x => x.type == 'Wasteland'), b = D.scene.bodies.find(x => x.name == p.name), a = RiftNavIcons.about(b, {star: s, seen: n => X.hasSeen(g.P, s.id, n)});
			const c = document.createElement('canvas'); c.width = c.height = 48; const ctx = c.getContext('2d'); RiftNavIcons.draw(ctx, a.icon, 24, 24, '#ffffff', {size: 48}); const px = ctx.getImageData(0, 0, 48, 48).data; let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 128) lit++;
			const c2 = document.createElement('canvas'); c2.width = c2.height = 48; const x2 = c2.getContext('2d'); RiftNavIcons.draw(x2, 'Barren', 24, 24, '#ffffff', {size: 48}); const p2 = x2.getImageData(0, 0, 48, 48).data; let diff = 0; for (let i = 0; i < px.length; i += 4) if ((px[i] > 128) != (p2[i] > 128)) diff++;
			const rows = RiftScope.readout(p, {type: p.type}), life = rows.find(r => r[0] == 'Life')[1], I = RiftI18n, was = I.lang();
			I.setLang('de'); const de = [I.T(life), I.T(a.words[0]), I.T('A wasteland: the Riftborn are said to have held this world and ruined it.')]; I.setLang(was);
			return {rift: !!g.star.rift, type: b.type, icon: a.icon, words: a.words, lit, diff, life, de, inList: D.navList().some(t => t.name == p.name || t == b), worth: X.worth(p)} }, found.w);
		ok('2. flown to: the Wasteland world is in the navigation list with its own icon (drawn, and unlike a barren world\'s) and its name', seen.rift && seen.type == 'Wasteland' && seen.icon == 'Wasteland' && seen.words.join() == 'Wasteland world' && seen.lit > 60 && seen.diff > 20 && seen.inList, seen);
		ok('3. the telescope reads its life as "Laid waste"; in German the reading, the name and the survey\'s line are in German', seen.life == 'Laid waste' && seen.de[0] == 'Verwüstet' && seen.de[1] == 'Ödwelt' && /^Ein Ödland/.test(seen.de[2]), seen.de);
		await sleep(300); await f.evaluate(() => RiftDebug.step(30)); await sleep(300);
		const lv = await f.evaluate(id => { const G = RiftGalaxy, D = RiftDebug, g = D.game, X = RiftExplore; const s = G.lookup(id, null); D.go(s); D.step(3); X.chartSystem(g.P, s, g.day, {wild: true}); X.seeAll(g.P, s); D.step(30);
			const p = G.system(s).planets.find(x => x.alive), b = D.scene.bodies.find(x => x.name == p.name), a = RiftNavIcons.about(b, {star: s, seen: () => true}), dead = Object.assign({}, p, {alive: false});
			return {type: p.type, flora: p.flora, icon: a.icon, life: RiftScope.readout(p, {}).find(r => r[0] == 'Life')[1], more: X.worth(p) - X.worth(dead), pop: RiftTravel.worldsOf(s).n.alive} }, found.l);
		ok('4. a living world of the Rift: a living world\'s type and icon, vegetation, "Living world" in the telescope, life\'s worth in its data and its count among the system\'s worlds', /EarthLike|Forest|Terra|Ocean/.test(lv.type) && lv.icon == lv.type && !!lv.flora && lv.life == 'Living world' && Math.abs(lv.more - 2 * 1500) < 1e-6   /* (its system has no Wasteland world: no half again) */ && lv.pop >= 1, lv);
		await f.evaluate(() => { RiftGalaxy.realm('normal') });
		ok('5. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e)) }
	await close(); done();
})();
