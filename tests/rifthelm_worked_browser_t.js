/* Rifthelm: a big ship's guns in the game (docs/plan-rifthelm-big-ships.md, Part 6): a weapon group that is on fires at the
   active target by itself, each shot worked out. On only with `big` in the address until Part 7.
     node tests/rifthelm_worked_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const port = +(process.argv[2] || 8903);
	let g = await start(port, {width: 1200, height: 720}, '&big'), f = g.f;
	try {
		const set = await f.evaluate(() => { const D = RiftDebug, g = D.game; open0(); g.npcs.length = 0; D.useShip('warden'); D.s.p = D.s.p.map((v, i) => v + (i == 2 ? 4e7 : 0)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; g.throttle = 0; D.step(2);
			D.pirates(1); const n = g.npcs[0]; window.N = n; window.PUT = d => { n.s.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), d)); n.s.v = [0, 0, 0]; n.s.w = [0, 0, 0]; n.pos = n.s.p }; PUT(1200); n.cs.shield = 1e6; n.cs.shieldMax = 1e6; window.HP = () => n.cs.shield;
			window.RUN = k => { for (let i = 0; i < k; i++) { D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; n.s.v = [0, 0, 0]; g.pcs.heat = 0; D.step(1, false) } };
			D.step(2); const sl = D.helmSlots(); return {on: D.bigOn(), slots: sl.map(x => x.id), guns: g.pcs.load.guns.map(x => x.kind + ':' + x.mount)} });
		ok('1. a big ship has its weapon groups as slots', set.on && set.slots.some(x => /^g:/.test(x)), set);
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game, sl = D.helmSlots(), i = sl.findIndex(x => /^g:/.test(x.id) && x.id != 'g:mining'); D.helmSlot(i); const h0 = HP(), n0 = g.shots.length; RUN(120); return {on: [...D.helm.on], dealt: h0 - HP(), shots: g.shots.length - n0, i} });
		ok('2. a group turned on with no target locked fires nothing', a.on.length == 1 && a.dealt == 0, a);
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game; const r = D.helmLock(N); RUN(60 * 20); const h0 = HP(), box0 = (g.hudData.damage || []).length; let rays = 0, hits = 0; for (let i = 0; i < 240; i++) { const k = g.shots.length; RUN(1) ; } const all = (D.game.dmgSeen = null, 0);
			D.step(1); return {name: N.name, lock: r, active: D.helmActive() === N, dealt: h0 - HP(), box: (g.hudData.damage || []).map(l => [l.who, l.with, l.out, l.n, l.miss]), heat: g.pcs.heat, shotAt: g.pcs.load.guns.filter(x => x.shotAt > 0).map(x => x.kind)} });
		ok('3. once the target is locked, the group fires at it by itself and its hits land', b.dealt > 0 && b.shotAt.length > 0, b);
		ok('4. only the group that is on fires', new Set(b.shotAt).size == 1 && 'g:' + b.shotAt[0] == a.on[0], [b.shotAt, a.on]);
		ok('5. what it does is written in the damage box, with the target\'s name', b.box.length > 0 && b.box.some(l => l[0] == b.name && l[1]), b.box);
		const c = await f.evaluate(() => { const D = RiftDebug, g = D.game, n = () => g.pcs.load.guns.reduce((a, x) => a + (x.shots || 0), 0); PUT(9000); RUN(30); const n0 = n(); RUN(240); const far = n() - n0; PUT(1200); RUN(30); const n1 = n(); RUN(120); const near = n() - n1, sl = D.helmSlots(), i = sl.findIndex(x => x.id == [...D.helm.on][0]); D.helmSlot(i); RUN(30); const n2 = n(); RUN(240); return {far, near, off: n() - n2, on: [...D.helm.on]} });
		ok('6. out of the weapon\'s reach it holds its fire; turned off, it stops', c.far == 0 && c.near > 0 && c.off == 0 && c.on.length == 0, c);
		/* heat: groups left on never lock the guns up hot */
		const hh = await f.evaluate(() => { const D = RiftDebug, g = D.game; PUT(1200); D.helmSlots().forEach((x, i) => { if (x.held && !D.helm.on.has(x.id)) D.helmSlot(i) }); const n = () => g.pcs.load.guns.reduce((a, x) => a + (x.worked || 0), 0); let hot = 0, top = 0, held = 0; const n0 = n(); let mid = 0; for (let i = 0; i < 60 * 60; i++) { PUT(1200); N.cs.shield = 1e6; D.s.v = [0, 0, 0]; D.step(1, false); if (g.pcs.hot) hot++; top = Math.max(top, g.pcs.heat); if (g.pcs.saving) held++; if (i == 60 * 40) mid = n() } const r = {on: D.helm.on.size, hot, top: +top.toFixed(2), held, first: mid - n0, later: n() - mid, said: g.msgs.some(m => /holding fire to cool/.test(m.text))}; D.helm.on.clear(); g.pcs.heat = 0; g.pcs.saving = false; return r });
		ok('6b. with every group left on for a minute the guns never lock up hot: they pace themselves under the limit and keep firing', hh.on >= 2 && hh.hot == 0 && hh.top < 0.8 && hh.top > 0.5 && hh.first > 0 && hh.later > hh.first * 0.2, hh);
		/* mining: in Analysis mode the mining lasers' slot works on the rock that is selected, and always lands */
		const m = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; g.pcs.load.guns.push({kind: 'mining', mount: 'turret', cool: 0}); const fl = g.fields.find(x => !x.hidden) || g.fields[0]; if (!fl) return {none: true};
			D.s.p = fl.pos.slice(); D.s.v = [0, 0, 0]; D.step(3); if (!g.rocks.length) return {none: true}; const rk = g.rocks.slice().sort((a, b) => V.len(V.sub(a.pos, D.s.p)) - V.len(V.sub(b.pos, D.s.p)))[0];
			D.s.p = V.add(rk.pos, V.mul(V.norm(V.sub(D.s.p, rk.pos)), rk.radius + 350)); g.mode = 'analysis'; D.step(2); const sl = D.helmSlots(), i = sl.findIndex(x => x.id == 'g:mining'), cans0 = g.cans.length, left0 = rk.left;
			const hold = () => { D.s.p = V.add(rk.pos, V.mul(V.norm(V.sub(D.s.p, rk.pos)), rk.radius + 350)); D.s.v = [0, 0, 0]; g.pcs.heat = 0 }; D.helmSlot(i); for (let k = 0; k < 200; k++) { hold(); D.step(1, false) } const idle = g.pcs.load.guns.at(-1).shots || 0;
			const things = D.helmPick ? 1 : 0; D.helm.sel = rk; for (let k = 0; k < 600; k++) { hold(); D.step(1, false) } const r = {i, safe: sl[i] && sl[i].safe, on: [...D.helm.on], idle, shots: g.pcs.load.guns.at(-1).shots || 0, ore: g.cans.length - cans0, left: [left0, rk.left]}; g.mode = 'combat'; D.helm.on.clear(); return r });
		ok('7. in Analysis mode the mining lasers\' slot works on the rock that is selected, and every shot lands: ore comes off it', !m.none && (m.i >= 0 && m.idle == 0 && m.shots > 0 && m.ore > 0), m);
		const d = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.useShip('kestrel'); D.step(2); return {on: D.bigOn(), helm: !!g.hudData.helm} });
		ok('8. a small ship\'s guns are fired by its pilot as before', !d.on && !d.helm, d);
		ok('9. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
