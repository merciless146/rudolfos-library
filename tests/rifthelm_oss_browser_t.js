/* Rifthelm: the Orbital Strike Suite in the game (docs/plan-rifthelm-big-ships.md, Part 10): over an assault's world a ship
   with the suite sees the strikes asked for, and the Strike order aligns, aims and fires.
     node tests/rifthelm_oss_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const g = await start(+(process.argv[2] || 8981), {width: 1200, height: 720}), f = g.f;
	try {
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game, A = RiftAssaults, O = RiftOutfit; open0(); RiftEncounters.hostile = () => false;
			const wh = RiftShips.hull('warden'), fit = O.stock(wh); fit.internal[fit.internal.findIndex(m => !m)] = {id: 'oss', size: 1, grade: 'C'}; window.FIT = fit; window.PLAIN = O.stock(wh);
			let found = null; for (let d = Math.floor(g.day) + 1; d < g.day + 400 && !found; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) { if (x.from != d) continue; const star = RiftGalaxy.lookup(x.system, null); if (!star) continue; g.day = d; D.go(star); if (g.as) { found = x; break } }
			if (!found) return {none: true}; D.useShip('warden', PLAIN); const V = g.as; D.s.p = V.S.c.slice(); D.s.v = [0, 0, 0]; g.npcs.forEach(n => { n.ai.mode = n.ai.base = 'hold' }); for (let i = 0; i < 200 && !V.on; i++) D.step(1, false);
			window.V0 = V; window.RUN = (k, each) => { for (let i = 0; i < k; i++) { D.s.v = [0, 0, 0]; g.pcs.shield = g.pcs.shieldMax; if (each) each(i); D.step(1, false) } };
			V.G.held = 'def'; V.G.turn = null; RUN(60 * 130); const none = {on: D.ossOn(), list: D.ossList().length, slot: D.helmSlots().some(x => x.id == 'strike'), req: !!V.G.req};
			return {on: V.on, over: !!V.over, alt: Math.round((V3len(D.s.p, V.b.pos) - V.b.radius) / 1000), none}; function V3len(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) } });
		ok('1. over an assault\'s world, low enough for a strike; a big ship without the suite sees no requests and has no slot', a && !a.none.on && a.on && !a.over && a.alt < 300 && a.none.list == 0 && !a.none.slot && !a.none.req, a);
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.useShip('warden', FIT); D.s.p = V0.S.c.slice(); D.s.v = [0, 0, 0]; g.msgs.length = 0; let n = 0; V0.G.held = 'def'; for (; n < 60 * 130 && !D.ossList().length; n++) { V0.G.held = 'def'; V0.G.turn = null; RUN(1) }
			const L = D.ossList(), x = L[0]; D.step(1); return {on: D.ossOn(), n: L.length, name: x && x.name, onWorld: x && Math.abs(Math.hypot(...V.sub(x.pos, V0.b.pos)) - V0.b.radius) < 1, side: x && x.req.side, slot: D.helmSlots().find(s => s.id == 'strike'), things: D.helmThings ? 1 : 0, said: g.msgs.some(m => /^Strike asked for/.test(m.text)), menu: (D.helmMenuFor(x), [...document.querySelectorAll('#helmMenu button')].map(q => q.textContent))} });
		ok('2. with the suite: the pressed side\'s request comes, is said, and is a marker on the world with its side and its seconds; the slot counts it', b.on && b.n == 1 && /^Strike request · .* · \d+ s$/.test(b.name) && b.onWorld && b.side == 'att' && b.slot && b.slot.n == 1 && b.said, b);
		ok('3. its orders have Strike', b.menu.includes('Strike'), b.menu);
		const c = await f.evaluate(() => { const D = RiftDebug, g = D.game, x = D.ossList()[0], code = (RiftFactions.byId(g.P.origin).currency || {code: 'SU'}).code, w0 = g.P.wallet[code] || 0, power = RiftOrbit.powerOf(V0.a, x.req.side), r0 = g.P.rep[power] || 0, c0 = V0.c;
			document.getElementById('helmMenu') && document.getElementById('helmMenu').remove(); g.msgs.length = 0; const r = D.ossOrder(x), st0 = g.hudData && 0; const states = []; let beams = 0, n = 0;
			for (; n < 60 * 40 && !g.lastStrike; n++) { V0.G.req.list.forEach(q => { q.t0 = V0.G.t - 5 }); RUN(1); if (n % 20 == 0) { D.step(1); states.push(g.hudData.helm.order) } }
			RUN(1); beams = g.beams.length; const L = g.lastStrike || {}; D.step(1);
			return {r, n, states: [...new Set(states)], L, beams, paid: (g.P.wallet[code] || 0) - w0, rep: (g.P.rep[power] || 0) - r0, c: +(V0.c - c0).toFixed(3), left: D.ossList().length, hot: g.pcs.load.guns.filter(q => q.cool > 20).length, order: D.helm.order.k, strike: D.helm.strike, news: g.msgs.map(m => m.text).filter(t => /Orbital strike landed|Paid for the strike/.test(t)).length} });
		ok('4. Strike: the helm aligns ("Aligning"), the weapons train ("Aimed"), and the ship fires by itself', c.r && c.states.some(t => /Aligning/.test(t)) && c.states.some(t => /Aimed/.test(t)) && c.L.guns > 0 && c.beams > 0, c);
		ok('5. the strike is the weapons\' that bear: their damage a second sets its circle, and they are hot for 30 s after', c.L.dps > 0 && c.L.lethal >= 3 && c.L.lethal <= 12 && c.L.none == c.L.lethal * 2 && c.hot == c.L.guns, c);
		ok('6. the request is answered: paid, standing gained with that side, the orbit moved its way, the marker gone, the order ended, and it is told', c.paid > 0 && c.rep > 0 && c.c > 0 && c.left == 0 && c.strike == null && c.order == 'stop' && c.news == 2, c);
		const d = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.msgs.length = 0; const none = D.ossOrder(); V0.G.req.next = 0; V0.G.held = 'def'; RUN(2); const x = D.ossList()[0]; if (!x) return {noreq: true};
			const up = V.sub(D.s.p, V0.b.pos), far = V.add(V0.b.pos, V.mul(V.norm(up), V0.b.radius + 400000)), p0 = D.s.p.slice(); D.s.p = far; const high = D.ossOrder(x); D.s.p = V.add(V0.b.pos, V.mul(V.norm(up), -(V0.b.radius + 80000))); const behind = D.ossOrder(x); D.s.p = p0;
			const ok2 = D.ossOrder(x); V0.G.req.list.forEach(q => { q.t0 = V0.G.t - 60 }); RUN(3); return {none, high, behind, ok2, lapsed: D.helm.strike == null, said: g.msgs.map(m => m.text).filter(t => /No strike is asked|Too high|over the horizon|lapsed/.test(t))} });
		ok('7. with nothing asked, too high, or the world in the way, the order is refused and says why; a request that lapses ends the order', d.none === false && d.high === false && d.behind === false && d.ok2 === true && d.lapsed && d.said.length == 4, d);
		ok('8. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
