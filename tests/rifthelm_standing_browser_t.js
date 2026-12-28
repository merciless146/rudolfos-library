/* Rifthelm: a Wasteland system's standing ship graveyards in the game, in Chromium (Playwright):
   docs/plan-rifthelm-ultra-worlds.md, Part 9, item 2. Into such a system: the wrecks are there as targets, of both makes,
   clear of the worlds, and the pilot is told; a Riftborn wreck is drawn as the hull it was; cargo works loose near one and
   what is scooped is gone from it, still gone on coming back, and there again a month after; none in another system.
     node tests/rifthelm_standing_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8997));
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(500); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	try {
		const X = await f.evaluate(() => { const G = RiftGalaxy, g = RiftDebug.game, at = G.toRift([g.star.x, g.star.y, g.star.z]); G.realm('rift');
			try { let w = null, n = null; for (const s of G.starsNear(at[0], at[1], at[2], 16)) { if (s.heart || s.kind != 'star') continue; if (!w && G.wasteland(s)) w = s; if (!n && !G.wasteland(s) && G.system(s).planets.length) n = s; if (w && n) break } window.WX = {w, n}; return {w: w && w.id, n: n && n.id} } finally { G.realm('normal') } });
		ok('1. the Rift near home has a Wasteland system and another', !!(X.w && X.n), X);
		const into = (which, day) => f.evaluate(([which, day]) => { const D = RiftDebug, g = D.game, C = RiftCanisters, V = RiftScene.v, star = window.WX[which]; RiftGalaxy.realm('rift'); g.day = day; g.msgs.length = 0; D.enterStar(star);
			const list = C.standing(star), gw = g.wrecks.filter(w => w.gy && w.gy.standing), nav = D.navList(), body = n => nav.find(b => b.kind == 'planet' && b.name == n);
			let clear = true, apart = Infinity; for (const w of gw) { const b = body(w.gy.world); if (!b || V.len(V.sub(w.pos, b.pos)) < b.radius * 1.1) clear = false; for (const o of gw) if (o != w) apart = Math.min(apart, V.len(V.sub(w.pos, o.pos)) - w.radius - o.radius) }
			return {fields: list.length, want: list.reduce((t, q) => t + q.wrecks.length, 0), got: gw.length, names: gw.map(w => w.name), rift: gw.filter(w => w.rift).length, nav: nav.filter(t => t.kind == 'wreck' && t.gy && t.gy.standing).length, said: g.msgs.map(m => m.text).filter(t => /^Ship graveyard/.test(t)), clear, apart: Math.round(apart), holds: gw.map(w => D.wreckHolds(w)), tons: gw.map(w => w.w.tons)} }, [which, day]);
		const a = await into('w', 100.2);
		ok('2. into a Wasteland system: every wreck of its standing graveyards is there, a navigation target each', a.fields >= 1 && a.fields <= 3 && a.got == a.want && a.nav == a.got && a.got >= 4, a);
		ok('3. of both makes, named for whose ships they were', a.rift >= 1 && a.rift < a.got && a.names.some(n => n == 'Graveyard wreck · Riftborn') && a.names.some(n => /^Graveyard wreck · \S/.test(n) && !/Riftborn/.test(n)), a.names);
		ok('4. the pilot is told on arriving, in one line, with where they lie and that what is taken comes back', a.said.length == 1 && /^Ship graveyards? over .+: wrecks of the living and of the Riftborn/.test(a.said[0]) && /comes back within 30 days/.test(a.said[0]), a.said);
		ok('5. clear of their worlds and of one another, and whole', a.clear && a.apart > 100 && a.holds.join() == a.tons.join(), {apart: a.apart, holds: a.holds});
		const beside = rift => f.evaluate(rift => { const D = RiftDebug, g = D.game, V = RiftScene.v, w = g.wrecks.filter(x => x.gy && x.gy.standing && !!x.rift == rift).sort((x, y) => y.length - x.length)[0]; window.GW = w; g.cans.length = 0;
			const sun = D.navList().find(b => b.kind == 'star'), lit = V.norm(V.sub(sun.pos, w.pos)), off = V.norm(V.add(lit, V.mul(w.rot.r, 0.8)));
			g.cruise.on = false; g.hatch = false; g.npcs.length = 0; D.s.p = V.add(w.pos, V.mul(off, w.radius * 2 + 60)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(off, -1), w.rot.u); g.tgt = null; g.nav = w; D.step(120, true);
			const mine = g.cans.filter(c => c.wreck == w.id);
			return {len: w.length, cans: mine.length, goods: mine.map(c => c.good), ok: mine.every(c => c.good == 'Plutonium' || RiftCanisters.YARD.cargo[rift ? 'riftborn' : 'living'].includes(c.good)), meshes: D.meshIds().filter(i => /^wreck:/.test(i)), card: D.wreckCard(w).dock} }, rift);
		const h = await beside(false); await shot('living');
		ok('6. close to one of the living\'s wrecks its cargo works loose: crafting\'s materials, a few canisters at once', h.cans >= 1 && h.cans <= 6 && h.ok && /^\d+ t left to salvage · it comes back$/.test(h.card.line1), h);
		const r = await beside(true); await shot('riftborn');
		ok('7. a Riftborn wreck: the Rift\'s own goods, and drawn as a broken Riftborn hull', r.cans >= 1 && r.cans <= 6 && r.ok && r.meshes.some(i => i == 'wreck:rift:' + r.len), r);
		const sc = await f.evaluate(() => { const D = RiftDebug, g = D.game, w = window.GW, before = D.wreckHolds(w), c = g.cans.find(c => c.wreck == w.id), good = c.good, taken = () => before - D.wreckHolds(w);
			g.P.cargo = {}; g.P.cost = {}; g.hatch = true; for (let i = 0; i < 40 && !taken(); i++) { c.p = D.s.p.slice(); c.pos = c.p; c.v = D.s.v.slice(); D.step(1) }
			g.hatch = false; return {good, cargo: g.P.cargo, taken: taken(), key: Object.keys(g.P.mined).filter(k => /^wreck\|gw:/.test(k)), pilot: g.pilotId} });
		ok('8. a canister scooped is in the hold and gone from the wreck, counted for this pilot and this day', sc.taken == 1 && sc.cargo[sc.good] >= 1 && sc.key.length == 1 && sc.key[0].endsWith('|' + sc.pilot + '|100'), sc);
		const again = async d => { await into('w', d); return f.evaluate(() => { const w = RiftDebug.game.wrecks.find(x => x.id == window.GW.id); return w.w.tons - RiftDebug.wreckHolds(w) }) };
		const b1 = await again(115), b2 = await again(130.1);
		ok('9. coming back a fortnight on it is still missing; a month on the wreck is whole again', b1 == 1 && b2 == 0, [b1, b2]);
		const n = await into('n', 100.2);
		ok('10. a system of the Rift without a Wasteland world has none', n.got == 0 && n.fields == 0, n);
		await f.evaluate(() => RiftGalaxy.realm('normal'));
		ok('11. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
