/* Rifthelm: ship graveyards in the game, in Chromium (Playwright): docs/plan-rifthelm-materials.md, Part 2, item 5. Into a
   system the fighting has just left: its graveyards' wrecks are there as targets, clear of the world, and drawn; close
   to one, its cargo works loose as canisters, and what is scooped is gone from it; fourteen days on they are gone; the
   Rift's self of the system has them too.
     node tests/rifthelm_graveyards_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {f, errs, close} = await start(+(process.argv[2] || 8996));
	try {
		/* a system whose fighting stopped as a season began (the wars' own record), with worlds; one the Rift keeps, if any */
		const X = await f.evaluate(() => { const F = RiftFactions, G = RiftGalaxy, C = RiftCanisters, out = [];
			for (const w of F.wars()) for (let S = 1; S <= 14 && out.length < 12; S++) { const a = F.warState(w, S * 30 - 1).systems, b = F.warState(w, S * 30).systems;
				for (let i = 0; i < a.length; i++) if (a[i].fighting && !b[i].fighting && C.graveyards(w.systems[i].star, S * 30 + 2).length) out.push({day: S * 30, star: w.systems[i].star, rift: G.inRift(w.systems[i].star)}) }
			const x = out.find(o => o.rift) || out[0]; window.GYX = x; return {n: out.length, day: x.day, id: x.star.id, rift: x.rift} });
		const into = (d, rift) => f.evaluate(([d, rift]) => { const D = RiftDebug, g = D.game, G = RiftGalaxy, C = RiftCanisters, x = window.GYX; g.day = x.day + d; G.realm(rift ? 'rift' : 'normal'); const star = rift ? G.riftOf(x.star) : x.star; g.msgs.length = 0; D.enterStar(star);
			const list = C.graveyards(star, g.day, g.P.warEvents || []), gw = g.wrecks.filter(w => w.gy), body = n => RiftScene.v && D.navList().find(b => b.kind == 'planet' && b.name == n), V = RiftScene.v;
			let clear = true, apart = Infinity; for (const w of gw) { const b = body(w.gy.world); if (!b || V.len(V.sub(w.pos, b.pos)) < b.radius * 1.1) clear = false; for (const o of gw) if (o != w) apart = Math.min(apart, V.len(V.sub(w.pos, o.pos)) - w.radius - o.radius) }
			return {fields: list.length, want: list.reduce((t, q) => t + q.wrecks.length, 0), got: gw.length, rift: list.every(q => q.rift), names: gw.map(w => w.name), nav: D.navList().filter(t => t.kind == 'wreck' && t.gy).length, said: g.msgs.map(m => m.text).filter(t => /^Ship graveyard/.test(t)), clear, apart: Math.round(apart), lens: gw.map(w => w.length), holds: gw.map(w => D.wreckHolds(w)), tons: gw.map(w => RiftCanisters.graveLeft(w.w, g.day - w.gy.ended, 0))} }, [d, rift]);
		const a = await into(2, false);
		ok('1. into a system the fighting left two days ago: its graveyards\' wrecks are there, one for each the record gives', X.n >= 3 && a.fields >= 1 && a.fields <= 3 && a.got == a.want && a.got >= 3, {X, a});
		ok('2. each a navigation target (a wreck, named for whose ship it was), and the pilot is told on arriving', a.nav == a.got && a.names.every(n => /^Graveyard wreck · \S/.test(n)) && a.said.length == 1 && /the fighting here ended 2 days ago/.test(a.said[0]) && /picked clean in \d+ days?/.test(a.said[0]), {names: a.names.slice(0, 3), said: a.said});
		ok('3. the wrecks lie clear of their world and of one another, hulls of different sizes', a.clear && a.apart > 100 && new Set(a.lens).size >= 2 && a.lens.every(l => l >= 20 && l <= 800), {apart: a.apart, lens: a.lens});
		ok('4. each holds what the days have left it', a.holds.join() == a.tons.join() && a.holds.some(t => t >= 4), a.holds);
		/* beside the fullest wreck, hatch shut: cargo works loose, a few canisters adrift at once */
		const near = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, gw = g.wrecks.filter(w => w.gy), w = gw.slice().sort((x, y) => D.wreckHolds(y) - D.wreckHolds(x))[0]; window.GW = w;
			g.cruise.on = false; g.hatch = false; g.npcs.length = 0; D.s.p = V.add(w.pos, V.mul(w.rot.u, w.radius + 400)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; g.tgt = w; D.step(120, true);
			const mine = g.cans.filter(c => c.wreck == w.id), goods = [...RiftCanisters.GRAVE.cargo, 'Plutonium'];
			return {holds: D.wreckHolds(w), cans: mine.length, goods: mine.map(c => c.good), okGoods: mine.every(c => goods.includes(c.good)), first: RiftCanisters.graveGood(w.w, w.w.tons - D.wreckHolds(w), false), meshes: D.meshIds().filter(i => /^wreck:/.test(i)).length} });
		ok('5. close to a wreck its cargo works loose: canisters of what the fleets carried, a few adrift at once, and the wreck is drawn', near.cans >= 1 && near.cans <= 6 && near.okGoods && near.goods[0] == near.first && near.meshes >= 1, near);
		/* scooping one: the hatch open, a canister brought to it */
		const sc = await f.evaluate(() => { const D = RiftDebug, g = D.game, w = window.GW, key = RiftOrbit.wreckKey(w.id), before = D.wreckHolds(w), held = RiftTrade.held(g.P), c = g.cans.find(c => c.wreck == w.id), good = c.good;
			g.P.cargo = {}; g.P.cost = {}; g.hatch = true; let n = 0;
			for (let i = 0; i < 40 && !n; i++) { c.p = D.s.p.slice(); c.pos = c.p; c.v = D.s.v.slice(); D.step(1); n = (g.P.mined || {})[key] || 0 }
			return {good, cargo: g.P.cargo, taken: n, before, after: D.wreckHolds(w), hatch: g.hatch} });
		ok('6. a canister scooped is in the hold, and gone from the wreck for good', sc.taken == 1 && sc.cargo[sc.good] >= 1 && sc.after == sc.before - 1, sc);
		const again = await into(2.5, false), kept = await f.evaluate(() => { const D = RiftDebug, g = D.game, w = g.wrecks.find(x => x.id == window.GW.id); return {holds: w ? D.wreckHolds(w) : null, plain: w ? RiftCanisters.graveLeft(w.w, g.day - w.gy.ended, 0) : null} });
		ok('7. coming back the same day, the wreck still lacks what was taken', again.got >= 3 && kept.holds == kept.plain - 1, kept);
		const late = await into(9, false);
		ok('8. a week on, less is left: fewer wrecks or fewer tonnes, and the pilot is told how long they last', late.got >= 1 && late.got <= a.got && late.tons.reduce((t, v) => t + v, 0) < a.tons.reduce((t, v) => t + v, 0) && /ended 9 days ago/.test(late.said[0] || ''), {got: late.got, tons: late.tons, said: late.said});
		const gone = await into(14.2, false), before = await into(-1, false);
		ok('9. fourteen days after the fighting ended they are gone; the day before it ended there were none', gone.got == 0 && gone.fields == 0 && !gone.said.length && before.got == 0 && !before.said.length, {gone: gone.got, before: before.got});
		if (X.rift) {
			const r = await into(1, true), rc = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, C = RiftCanisters, w = g.wrecks.filter(x => x.gy)[0]; let rift = 0, pu = 0, n = 0; for (const x of g.wrecks.filter(x => x.gy)) for (let k = 0; k < 300; k++) { const good = C.graveGood(x.w, k, x.gy.rift); n++; if (RiftEconomy.RIFT_GOODS.includes(good)) rift++; if (good == 'Plutonium') pu++ }
				g.cruise.on = false; g.hatch = false; g.npcs.length = 0; D.s.p = V.add(w.pos, V.mul(w.rot.u, w.radius + 400)); D.s.v = [0, 0, 0]; D.step(60, true); return {star: g.star.rift, rift: rift / n, pu: pu / n, cans: g.cans.filter(c => c.wreck == w.id).length} });
			ok('10. in the Rift too: the system\'s other self has its graveyards, with the Rift\'s own goods among the cargo and plutonium a little oftener', r.got >= 3 && r.rift && rc.star && rc.rift > 0.15 && rc.pu > 0.02 && rc.pu < 0.06 && rc.cans >= 1 && /Ship graveyard/.test(r.said[0] || ''), {r: {got: r.got, said: r.said}, rc});
		} else ok('10. in the Rift too (no system of the first found is kept by the Rift: node test 16 covers it)', true);
		await f.evaluate(() => RiftGalaxy.realm('normal'));
		ok('11. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
