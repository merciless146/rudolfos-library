/* Rifthelm's crash sites (L4.6, docs/plan-rifthelm-sites.md) in the game, in Chromium: a fresh wreck's beacon on arriving,
   its card, landing beside it, the recorder, the stripping, its hold scooped and kept; an old hulk found by the pulse
   scanner; a ship shot down over a moon coming down and leaving a site; the notices and the salvage at a port.
     node tests/rifthelm_crashsites_browser_t.js [PORT] [folder for pictures] */
const H = require('./cruise_harness.js'), {ok, done} = H, fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8742), OUT = process.argv[3];
(async () => {
	const T = await H.start(PORT), f = T.f, shot = async n => { if (OUT) { fs.mkdirSync(OUT, {recursive: true}); await T.pg.screenshot({path: path.join(OUT, n + '.png')}) } };
	try {
		const where = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, W = RiftWrecks, hull = RiftShips.hull(g.P.ship.model), out = {}; RiftRaids.under = () => false;
			const fit = (k, x) => { const w = RiftGalaxy.system(k).planets.flatMap(p => [p, ...(p.moons || [])]).find(p => p.name == x.world); return RiftLanding.canLand(hull, w).ok && w.g > 0.1 && w.g < 0.6 };
			for (const k of RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 60).sort((a, b) => a.d - b.d)) {
				if (k.kind != 'star' || k.id == g.star.id) continue;
				const L = RiftSites.sitesAt(k, RiftFactions.seasonOf(g.day), W.ctxOf(k, g.day));
				for (const x of L) if (fit(k, x)) { if (x.kind == 'hulk' && !out.hulk && !x.precursor) out.hulk = {id: k.id, site: x.id}; if (x.kind == 'wreck' && !out.wreck && x.length > 20 && x.day % 30 > 1 && x.day % 30 < 18 && x.faction && x.faction != 'pirate' && W.hold(x).length > 1) out.wreck = {id: k.id, site: x.id, day: x.day, faction: x.faction, ship: x.ship} }
				if (out.hulk && out.wreck) break;
			}
			return out;
		});
		ok('0. near home, an old hulk and a power\'s fresh wreck on worlds this ship can land on', !!where.hulk && !!where.wreck, where); if (!where.hulk || !where.wreck) throw new Error('none');
		await f.evaluate(() => {
			const D = RiftDebug, g = D.game; window.V = RiftScene.v; window.W = RiftWrecks; window.said = []; const push = g.msgs.push.bind(g.msgs); g.msgs.push = m => { said.push(m.text); return push(m) };
			window.over = (G, up, side, look) => { const b = G.body, s = D.s, a = D.gsAt(G, [side || 0, 0]), x = a.rot.slice(0, 3); s.p = V.add(a.pos, V.mul(a.up, up)); s.v = RiftFlight.frameAt(RiftScene.worldFrame(b), s.p).v; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation(look ? V.norm(V.sub(D.gsAt(G, [0, 0]).pos, s.p)) : x, a.up); g.cruise.on = false; g.throttle = 0; g.ap = null; g.landed = null };
			window.low = RiftLanding.lowest(RiftShips.hull(g.P.ship.model), true, 0).d; window.site = () => g.crash.find(q => q.x.id == window.sid); window.rec = () => W.recOf(g.P, g.star.id, site().x);
			window.card = () => { D.setTarget(site().tgt); D.step(1); const t = g.hudData.target; return t && {name: t.name, kind: t.kind, dock: t.dock} };
			window.clean = () => { for (const n of g.npcs) n.gone = true; g.npcs = g.npcs.filter(n => 0) };
		});
		const step = n => f.evaluate(n => { RiftDebug.step(n) }, n);
		/* a fresh wreck */
		const w0 = await f.evaluate(w => { const D = RiftDebug, g = D.game, k = RiftGalaxy.lookup(w.id, null); window.sid = w.site; const d0 = g.day; g.day = w.day - 1; D.go(k); const before = !!site(); g.day = w.day + 9; D.go(k); const late = {there: !!site(), known: !!rec()}; g.P.salvage = undefined; g.day = w.day + 2; said.length = 0; D.go(k); return {before, late, there: !!site(), known: !!rec(), nav: D.navList().some(t => t.g && t.g.x && t.g.x.id == w.site), said: said.filter(t => /beacon/.test(t))} }, where.wreck);
		ok('1. it is not there before its day; its beacon makes it a target on arriving for six days, and not after', !w0.before && w0.late.there && !w0.late.known && w0.there && w0.known && w0.nav && w0.said.length == 1, w0);
		await f.evaluate(() => { clean(); RiftDebug.gear = true; over(site(), 22, -site().x.length * 0.5 - 45, true) }); await step(30); const c1 = await f.evaluate(() => Object.assign(card(), {cans: RiftDebug.game.cans.filter(c => c.crash).length, want: W.hold(site().x).length, meshes: RiftDebug.game.lod.crash}));
		ok('2. its card says what it was and what it holds; its hold lies round it', / · 2 days$/.test(c1.kind) && /^Holds: recorder,/.test(c1.dock.line1) && /, scrap$/.test(c1.dock.line1) && c1.cans == c1.want && c1.want > 1 && c1.meshes == 1, c1);
		await f.evaluate(() => { over(site(), site().x.length * 0.7 + 12, -site().x.length * 1.5 - 20, true); const s = RiftDebug.s, p = s.p, q = s.q; for (let i = 0; i < 90; i++) RiftDebug.step(1) }); await shot('1-wreck');
		await f.evaluate(() => { over(site(), 160, 230, true); for (let i = 0; i < 90; i++) RiftDebug.step(1) }); await shot('2-scar');
		/* landed */
		await f.evaluate(() => { said.length = 0; over(site(), low - 0.02, -site().x.length / 2 - 35); RiftDebug.step(2) }); const l0 = await f.evaluate(() => ({landed: !!RiftDebug.landed, d: RiftDebug.crashFrom(site()), hull: RiftDebug.game.pcs.hull / RiftDebug.game.pcs.hullMax})); await step(300); const l1 = await f.evaluate(() => Object.assign(card(), {b: rec().b}));
		ok('3. landed beside it: the card shows the recorder coming free', l0.landed && l0.d < 60 && l0.hull == 1 && /Taking its recorder… \d+%/.test(l1.dock.line1) && l1.b == 0, {l0, l1});
		await step(330); const l2 = await f.evaluate(() => ({b: rec().b, rec: RiftDebug.game.P.salvage.rec, said: said.filter(t => /^Taken/.test(t))}));
		ok('4. after ten seconds it is the pilot\'s, and the message says who pays for it', (l2.b & 2) && l2.rec[0].k == 'rec' && l2.rec[0].f == where.wreck.faction && l2.said.length >= 1 && /pays for it, for 20 more days/.test(l2.said[0]), l2);
		await step(1300); const l3 = await f.evaluate(() => { const g = RiftDebug.game, y = W.strip(site().x), c = g.cans.filter(q => q.keep && !q.crash && !q.pod); return {b: rec().b, cans: c.length, want: y.goods.length, stored: (g.P.stored || []).filter(m => m.sv).length, mods: y.modules.length, alts: c.map(q => RiftScene.groundAt(RiftDebug.scene, site().body, q.p, g.t).alt), said: said.filter(t => /^(Stripped|Recovered)/.test(t))} });
		ok('5. after thirty it is stripped, once: the metals lie on the ground round it, its modules are in the records', (l3.b & 1) && l3.cans == l3.want && l3.stored == l3.mods && l3.alts.every(a => Math.abs(a - 2) < 0.8) && l3.said.length == (l3.mods ? 2 : 1), l3);
		await step(1); await shot('3-stripped');
		const sc = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.landed = null; g.P.cargo = {}; g.hatch = true; const c = g.cans.find(x => x.crash), n0 = g.cans.length, up = V.norm(V.sub(c.p, site().body.pos)); for (let i = 0; i < 60; i++) { D.s.p = V.add(c.p, V.mul(up, low + 1)); D.s.v = c.v.slice(); D.step(1); if (g.cans.length < n0) break } g.hatch = false; return {good: c.good, got: g.P.cargo[c.good] || 0, h: rec().h || 0, left: W.holdLeft(site().x, rec()).length, want: W.hold(site().x).length} });
		await step(180); const again = await f.evaluate(() => RiftDebug.game.cans.filter(c => c.crash).length);
		ok('6. the hatch scoops its hold, and what is taken does not come back', sc.got >= 1 && sc.h > 0 && sc.left < sc.want && again == sc.left, {sc, again});
		const bk = await f.evaluate(() => { const D = RiftDebug, g = D.game, id = g.star.id; const P = RiftSave.unpackPlayer(JSON.parse(JSON.stringify(RiftSave.packPlayer(g.P)))), same = JSON.stringify(P.salvage) == JSON.stringify(W.clean(g.P.salvage)); D.go(RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 20).find(k => k.kind == 'star' && k.id != id)); D.go(RiftGalaxy.lookup(id, null)); clean(); over(site(), 60, 60); D.step(70); return {same, b: rec().b, cans: g.cans.filter(c => !c.pod).length, left: W.holdLeft(site().x, rec()).length} });
		ok('7. away and back: stripped still, only the rest of its hold there, and the save keeps it', bk.same && (bk.b & 3) == 3 && bk.cans == bk.left, bk);
		/* an old hulk, by the pulse scanner */
		const h0 = await f.evaluate(w => { const D = RiftDebug, g = D.game; window.sid = w.site; D.go(RiftGalaxy.lookup(w.id, null)); clean(); const G = site(), known = !!rec(); over(G, 1500, 9000); D.step(5); const far = !!rec(); said.length = 0; g.pulseAt = null; D.pulse(); return {there: !!G, known, far, after: !!rec(), said: said.slice()} }, where.hulk);
		ok('8. an old hulk is known to nobody; the pulse scanner finds it from low over its world, and says where', h0.there && !h0.known && !h0.far && h0.after && h0.said.some(t => /^Metal on the ground, .*, bearing \d{3}$/.test(t)) && h0.said.some(t => /an old hulk on /.test(t)), h0);
		await f.evaluate(() => { over(site(), site().x.length * 0.6 + 10, -site().x.length * 1.3 - 20, true); RiftDebug.step(1) }); await shot('4-hulk'); const hc = await f.evaluate(() => card()); ok('9. and its card', / · \d+ m$/.test(hc.kind) && hc.dock.line1 == 'Holds: old recorder, scrap', hc);
		const map = await f.evaluate(() => { const g = RiftDebug.game; return RiftWrecks.known(g.P, g.star.id, g.day) }); ok('10. the star map\'s card has it', map.length == 1 && /^an old hulk \(/.test(map[0]), map);
		/* a ship shot down over it */
		const f0 = await f.evaluate(() => { const D = RiftDebug, g = D.game, G = site(), S = RiftShips.ships().find(s => s.who.includes('trader') && s.size == 'M'); said.length = 0; over(G, 400, 1500); D.step(1); g.P.salvage.fallen = [];
			const n0 = g.npcs.length; D.place([{role: 'trader', faction: RiftFactions.majors()[1].id, ship: S, where: 'arrival', range: 500, ai: 'pass'}]); const n = g.npcs[n0]; n.s.p = V.add(D.s.p, V.mul(V.norm(V.sub(D.s.p, G.body.pos)), 250)); n.s.v = D.s.v.slice(); D.kill(n, true); return {falls: g.falls.length, crash: g.crash.length} });
		await f.evaluate(() => { const D = RiftDebug, s = D.s; for (let i = 0; i < 40; i++) { s.q = RiftScene.lookRotation(V.norm(V.sub(D.game.falls[0].p, s.p)), V.norm(V.sub(s.p, site().body.pos))); D.step(1) } }); await shot('5-falling'); await f.evaluate(() => { for (let i = 0; i < 6000 && RiftDebug.game.falls.length; i++) { over(site(), 400, 1500); RiftDebug.step(1) } });
		const f1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, x = g.crash.find(q => q.x.fallen); if (!x) return {none: true, falls: g.falls.length, said}; window.sid = x.x.id; const o = {n: g.crash.length, nav: D.navList().includes(x.tgt), me: x.x.me, off: V.len(V.sub(D.gsAt(x, [0, 0]).pos, D.gsAt(g.crash[0], [1500, 0]).pos)), fallen: g.P.salvage.fallen.length, said: said.filter(t => /came down on/.test(t))}; over(x, 60, -170, true); D.setTarget(x.tgt); for (let i = 0; i < 80; i++) D.step(1); return o });
		await shot('6-fallen');
		ok('11. a ship shot down over a moon falls, and where it hits is a crash site and a target at once', f0.falls == 1 && !f1.none && f1.n == f0.crash + 1 && f1.nav && f1.me && f1.off < 1500 && f1.fallen == 1 && f1.said.length == 1, {f0, f1});
		const f2 = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.go(RiftGalaxy.lookup(g.star.id, null)); const still = !!site() && !!rec(); g.day = (RiftFactions.seasonOf(g.day) + 1) * 30 + 1; D.go(RiftGalaxy.lookup(g.star.id, null)); return {still, gone: !site(), hulk: g.crash.some(q => q.x.kind == 'hulk'), fallen: g.P.salvage.fallen.length} });
		ok('12. it is there again on coming back, and gone when the season has turned; the old hulk stays', f2.still && f2.gone && f2.hulk && !f2.fallen, f2);
		/* at a port */
		const p1 = await f.evaluate(w => { const D = RiftDebug, g = D.game, home = RiftFactions.byId(w.faction).star, S = RiftWrecks; let day = g.day; for (let i = 0; i < 40 && !S.notices(home, day).length; i++) day += 5; g.day = day; D.go(home); g.P.salvage = {rec: [{k: 'rec', f: w.faction, w: w.ship, n: 2, d: Math.floor(day) - 3, at: 'Test b'}, {k: 'core', f: null, w: w.ship, n: 1, d: 3, at: 'Test c', su: 4200}]}; g.docked = true; g.dockPort = null; D.openPort(); return {n: S.notices(home, day).length} }, where.wreck);
		const open = n => f.evaluate(n => { const b = [...document.querySelectorAll('[data-screen],[data-tab],[data-go]')].find(b => [b.dataset.screen, b.dataset.tab, b.dataset.go].includes(n)); if (b) b.click(); return !!b }, n);
		const b1 = await open('bulletin'), nt = await f.evaluate(() => { const e = document.getElementById('notices'); return e && {rows: e.querySelectorAll('.pt-notice').length, top: e.scrollIntoView(), text: e.textContent.slice(0, 200), plot: e.querySelectorAll('[data-act="noticeplot"]').length} }); await shot('7-notices');
		ok('13. the bulletin board has the salvage notices, with a route to each', b1 && nt && nt.rows == p1.n && nt.rows > 0 && /down on/.test(nt.text), {b1, nt, p1});
		await open('contacts'); await f.evaluate(() => document.getElementById('ptSalvage').scrollIntoView()); await shot('8-salvage'); const s1 = await f.evaluate(() => { const g = RiftDebug.game, e = document.getElementById('ptSalvage'); if (!e) return null; const before = {rep: g.P.rep[g.port.owner], w: Object.values(g.P.wallet).reduce((a, b) => a + b, 0)}, acts = [...e.querySelectorAll('[data-act="wreckdeal"]')].map(b => b.dataset.k); e.querySelector('[data-k="return"]').click(); const e2 = document.getElementById('ptSalvage'); return {acts, rep: g.P.rep[g.port.owner] - before.rep, more: Object.values(g.P.wallet).reduce((a, b) => a + b, 0) > before.w, left: g.P.salvage.rec.map(q => q.k), after: [...e2.querySelectorAll('[data-act="wreckdeal"]')].map(b => b.dataset.k)} });
		ok('14. Contacts: a port of its power takes the recorder back, for money and standing; the charts are still there to sell', s1 && s1.acts.join() == 'return,core' && Math.abs(s1.rep - 15) < 0.01 && s1.more && s1.left.join() == 'core' && s1.after.join() == 'core', s1);
		ok('15. no errors', T.errs.length == 0, T.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) }
	await T.close(); done();
})();
