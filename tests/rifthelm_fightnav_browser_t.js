/* A war's fights as navigation targets (the owner, 2026-12-25): an encounter, a skirmish or a battle by its size, in the list
   and by the key, cruise dropping out at its edge, gone when it is over. In Chromium (Playwright).
     node tests/rifthelm_fightnav_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8796)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		await f.evaluate(() => { window.go = size => { const D = RiftDebug, g = D.game, En = RiftEncounters, F = RiftFactions; En.hostile = () => false; En.marshalsWant = () => null;
			for (const w of F.wars()) for (const sys of w.systems) for (let d = Math.floor(g.day); d < g.day + 400; d++) { const star = RiftGalaxy.lookup(sys.star.id, null); if (!star) continue; const w0 = En.warFight(star, d, g.P, g.visits); if (!w0 || w0.size != size) continue;
				g.day = d + 0.5; D.go(star); D.step(3); const T = D.navList().filter(x => x.kind == 'fight'), first = D.navTarget().kind; g.nav = T[0]; g.tgt = null; D.step(2); const h = g.hudData.target; return {n: T.length, name: T[0] && T[0].name, ships: g.fight.alive, kind: h && h.kind, sides: h && h.dock && h.dock.line1, said: g.msgs.map(m => m.text).filter(t => / between /.test(t)).pop(), first} } return null } });
		for (const [i, size, word] of [[1, 'encounter', 'Encounter'], [2, 'skirmish', 'Skirmish'], [3, 'battle', 'Battle']]) { const a = await f.evaluate(z => go(z), size); ok(i + '. ' + size + ': a navigation target named for its size and its two sides, with who is left on its card', a && a.n == 1 && a.name.startsWith(word + ': ') && / – /.test(a.name) && a.kind.startsWith(word) && a.sides && a.ships.length == 2 && a.first != 'fight', a) }
		await f.evaluate(() => { go('skirmish'); const D = RiftDebug; D.game.nav = D.navList().find(x => x.kind == 'fight'); D.step(1); document.getElementById('hud').focus() }); await pg.keyboard.down('5'); await f.evaluate(() => RiftDebug.step(20)); await shot('fight'); const l = await f.evaluate(() => { const h = RiftDebug.game.hudData.navPick; return h && h.items[h.sel] }); await pg.keyboard.up('5'); await f.evaluate(() => RiftDebug.step(2));
		ok('4. in the navigation list, by the same name, with its ships counted', l && /^Skirmish: /.test(l.name) && /^\d+ ships$/.test(l.kind), l);
		/* from far away, by cruise */
		const c = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = D.navList().find(x => x.kind == 'fight'), S = RiftScene, V = S.v; let best = null;
			for (const d of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [0, 1, 0], [0, -1, 0], [-1, 0, 0]]) { const p = V.add(T.pos, V.mul(d, 3e9)), k = S.nearest(D.scene, p).d; if (!best || k > best.k) best = {k, p, d} }
			D.s.p = best.p; D.s.q = S.lookRotation(V.mul(best.d, -1), [0.1, 0.2, 0.97]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; g.nav = T; g.fight.look = 1e12; g.ap = null; g.cruise = {on: true, v: 1e5, charge: 0}; g.throttle = 1; let n = 0; while (g.cruise.on && n < 60 * 240) { D.s.q = S.lookRotation(V.norm(V.sub(T.pos, D.s.p)), [0.1, 0.2, 0.97]); D.step(1, false); n++ }
			return {s: n / 60, left: V.len(V.sub(D.s.p, T.pos)) - T.radius, on: g.cruise.on, msg: g.msgs.map(m => m.text).filter(t => /^Dropped out/.test(t)).pop()} });
		ok('5. cruise to it from 3 million km: out at its edge, about 5 km short of it, and says where', !c.on && c.left > 1000 && c.left < 5200 && /near Skirmish: /.test(c.msg), c);
		/* over */
		const e = await f.evaluate(() => { const D = RiftDebug, g = D.game, k = g.fight.f.sides[1]; g.nav = g.fight.tgt; g.fight.look = 0; for (const n of g.npcs) if (n.fight && n.faction == k) n.cs.dead = true; D.step(3); return {n: D.navList().filter(x => x.kind == 'fight').length, nav: D.navTarget().kind, msg: g.msgs.map(m => m.text).pop()} });
		ok('6. one side gone: it is over, said so, and no longer a target', e.n == 0 && e.nav != 'fight' && /^Skirmish: .* · over$/.test(e.msg), e);
		ok('7. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
