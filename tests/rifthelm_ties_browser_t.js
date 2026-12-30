/* Rifthelm's sites tied into the rest of the game (L4.8, docs/plan-rifthelm-sites.md), in Chromium: a power's recovery contract from
   its board to the pay; a gang's at a port nobody holds; a colony's excavation planned, built and seen at its ruin; a relic of note
   put on show and taken back; a raider shot down over the colony, and the colonial office that lists it.
     node tests/rifthelm_ties_browser_t.js [PORT] [folder for pictures] */
const H = require('./cruise_harness.js'), {ok, done, sleep} = H, fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8744), OUT = process.argv[3];
(async () => {
	const T = await H.start(PORT), f = T.f, shot = async n => { if (OUT) { fs.mkdirSync(OUT, {recursive: true}); await T.pg.screenshot({path: path.join(OUT, n + '.png')}) } };
	const screen = async n => { const r = await f.evaluate(n => { const b = document.querySelector('#port [data-screen="' + n + '"]'); if (b) b.click(); return !!b }, n); await sleep(250); return r };
	const office = async () => { await screen('contacts'); return screen('colonies') };
	const dock = async star => { await f.evaluate(star => { const D = RiftDebug, g = D.game; if (star) D.go(star == 'home' ? g.home.star : window[star]); clean(); g.cruise.on = false; D.step(2); D.dock() }, star); await sleep(500) };
	try {
		await f.evaluate(() => {
			const D = RiftDebug, g = D.game; RiftRaids.under = () => false; RiftSalvage.LAW.look = RiftSalvage.LAW.more = 0;
			window.V = RiftScene.v; window.W = RiftWrecks; window.said = []; const push = g.msgs.push.bind(g.msgs); g.msgs.push = m => { said.push(m.text); return push(m) };
			window.clean = () => { for (const n of g.npcs) n.gone = true; g.npcs = g.npcs.filter(n => 0) };
			window.over = (G, up, side, look) => { const b = G.body, s = D.s, a = D.gsAt(G, [side || 0, 0]), x = a.rot.slice(0, 3); s.p = V.add(a.pos, V.mul(a.up, up)); s.v = RiftFlight.frameAt(RiftScene.worldFrame(b), s.p).v; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation(look ? V.norm(V.sub(D.gsAt(G, [0, 0]).pos, s.p)) : x, a.up); g.cruise.on = false; g.throttle = 0; g.ap = null; g.landed = null };
			window.low = RiftLanding.lowest(RiftShips.hull(g.P.ship.model), true, 0).d;
		});
		/* a power's contract, at home, for a wreck this ship can land beside */
		const c0 = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, hull = RiftShips.hull(g.P.ship.model), R0 = RiftRecovery, X = RiftExplore;
			const can = m => { const s = RiftGalaxy.lookup(m.wreckStar, null), w = RiftGalaxy.system(s).planets.flatMap(p => [p, ...(p.moons || [])]).find(p => p.name == m.world), x = W.here(null, s, m.posted).find(q => q.id == m.site); return RiftLanding.canLand(hull, w).ok && w.g > 0.05 && w.g < 0.8 && x.length > 12 && x.length < 160 && m.star.id != g.home.star.id };
			for (let d = Math.floor(g.day) + 1; d < g.day + 900; d++) { const p = RiftTravel.portFor(g.home.star, d), m = R0.offers(g.P, g.home.star, p, g.P.origin, d, 'x').find(can); if (m) { g.day = d; window.M0 = m; window.S0 = RiftGalaxy.lookup(m.wreckStar, null); return {day: d, m} } }
			return null });
		ok('0. a day on which home asks for a recorder this ship can fetch', !!c0, c0); if (!c0) throw new Error('none');
		await dock('home'); await screen('bulletin');
		const b1 = await f.evaluate(() => { const e = document.getElementById('recovery'); if (!e) return null; e.scrollIntoView({block: 'center'}); return {rows: e.querySelectorAll('.pt-recovery').length, t: e.textContent, btn: !![...e.querySelectorAll('[data-act="acceptr"]')].find(b => b.dataset.m.startsWith(M0.id.slice(0, 6)))} }); await shot('1-board');
		ok('1. the bulletin board has the power\'s recovery contracts: which ship, where, how long, for how much', b1 && b1.rows > 0 && b1.btn && /Recover the flight recorder of our /.test(b1.t) && /the wreck lies there until day \d+ · due in 20 days/.test(b1.t), b1);
		await f.evaluate(() => { said.length = 0; [...document.querySelectorAll('#recovery [data-act="acceptr"]')].find(b => RiftRecovery.offers(RiftDebug.game.P, RiftDebug.game.star, RiftDebug.game.port, RiftDebug.game.P.origin, RiftDebug.game.day, '').find(m => m.id == b.dataset.m).site == M0.site).click() }); await sleep(200);
		const a1 = await f.evaluate(() => { const g = RiftDebug.game, m = g.P.missions.find(x => x.kind == 'recovery'); window.MI = m; return {m: !!m && m.site == M0.site, known: !!W.recOf(g.P, S0.id, M0.site), left: [...document.querySelectorAll('#recovery .pt-recovery')].length, said: said.slice()} });
		await screen('status'); const st = await f.evaluate(() => document.querySelector('#port .pt-main').innerText); ok('2. taken on, its wreck is on the charts and the mission is on the Status screen', a1.m && a1.known && a1.said.some(t => /^Mission accepted: Recover/.test(t)) && /Take the recorder from the wreck on /.test(st), a1);
		await f.evaluate(() => { document.querySelector('#port [data-screen="launch"]').click() }); await sleep(200); await f.evaluate(() => { document.querySelector('#port [data-act="launch"]').click() }); await sleep(300);
		const a2 = await f.evaluate(() => { const D = RiftDebug, g = D.game; said.length = 0; D.go(S0); clean(); window.G0 = g.crash.find(q => q.x.id == M0.site); D.gear = true; D.step(1); return {there: !!G0, nav: !!G0 && D.navList().includes(G0.tgt), said: said.slice()} });
		ok('3. arriving, the wreck is a navigation target, and the pilot is told', a2.there && a2.nav && a2.said.some(t => /^The wreck your contract asks after lies on /.test(t)), a2);
		await f.evaluate(() => { said.length = 0; over(G0, low - 0.02, -G0.x.length / 2 - 30); RiftDebug.step(640) });
		const a3 = await f.evaluate(() => { const g = RiftDebug.game; return {have: MI.have, id: MI.id, landed: !!RiftDebug.landed, c: g.P.salvage.rec.map(q => q.c), star: MI.star.id == g.home.star.id, said: said.filter(t => /recorder/.test(t)), need: RiftEncounters.need(MI)} });
		ok('4. landed beside it, the recorder comes aboard, and the contract knows it', a3.have && a3.c[0] == a3.id && a3.star && a3.said.some(t => /^Your contract's recorder is aboard: return the recorder to any port of the /.test(t)), a3);
		const rep = await f.evaluate(() => { said.length = 0; const g = RiftDebug.game; return {r: g.P.rep[g.P.origin], w: g.P.wallet[MI.currency] || 0} }); await dock('home');
		const a4 = await f.evaluate(() => { const g = RiftDebug.game; return {r: g.P.rep[g.P.origin], w: g.P.wallet[MI.currency] || 0, left: g.P.missions.length, rec: g.P.salvage.rec.length, said: said.slice(0, 12)} });
		ok('5. docked at home it is handed over and paid for', a4.r - rep.r > 40 && a4.w > rep.w && !a4.left && !a4.rec && a4.said.some(t => /^Handed over: the flight recorder from /.test(t)) && a4.said.some(t => /^Mission complete: /.test(t)), {rep, a4});
		/* where nobody holds the port */
		const fr = await f.evaluate(() => { const g = RiftDebug.game, d = Math.floor(g.day); for (const w of RiftFactions.wars()) for (const y of w.systems) { if (RiftGalaxy.numberDensity(...y.at) > 1) continue; for (const s of RiftGalaxy.starsNear(...y.at, 5).filter(x => x.kind == 'star').slice(0, 12)) for (const day of [d, d + 7, d + 14]) { const p = RiftTravel.portFor(s, day); if (p && !p.colony && !RiftEconomy.market(s, day, {port: p}).holder && RiftRecovery.offers(g.P, s, p, null, day, 'x').length) { g.day = day; window.FR = s; return {s: s.id, day} } } } return null });
		if (fr) { await dock('FR'); await screen('bulletin'); const g1 = await f.evaluate(() => { const e = document.getElementById('recovery'); return e && {t: e.parentNode.textContent, plot: !!document.querySelector('#notices [data-act="noticeplot"]'), bad: e.querySelectorAll('.bad').length} }); await shot('2-gang'); ok('6. at a port nobody holds, a gang asks for a power\'s, and says who will mind', g1 && /Work nobody signs for/.test(g1.t) && /Bring the flight recorder of an? /.test(g1.t) && /will hear of it/.test(g1.t) && g1.bad > 0 && g1.plot, g1) } else ok('6. (no such port found)', false);
		/* the colony, in a system with a ruin field this ship can land at */
		const k = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, X = RiftExplore, St = RiftSites, hull = RiftShips.hull(g.P.ship.model); let s = null, site = null;
			for (const q of X.ruinsNear([g.home.star.x, g.home.star.y, g.home.star.z], 60)) { const y = St.sitesAt(q.star, 0, {}).find(z => z.kind == 'field' || z.kind == 'outlier'), w = y && RiftGalaxy.system(q.star).planets.flatMap(p => [p, ...(p.moons || [])]).find(p => p.name == y.world); if (y && RiftTravel.wildAt(q.star, g.day) && RiftLanding.canLand(hull, w).ok) { s = q.star; site = y; break } }
			if (!s) return null; const d = Math.floor(g.day); window.K = s; window.SITE = site;
			const world = RiftColonies.portWorld ? RiftGalaxy.system(s).planets.slice().sort((a, b) => b.esi - a.esi || b.R - a.R)[0].name : null;
			window.COL = {id: s.id, star: {id: s.id, name: s.name, at: [s.x, s.y, s.z]}, sponsor: g.P.origin, independent: false, port: 'station', world, stage: 'done', claimed: d - 90, opens: d - 40, paid: d, last: d, need: {}, got: {}, builds: [{id: 'b1-research', fac: 'research', body: world, where: 'orbit', need: {}, got: {}, done: true, started: d - 30, finished: d - 10}], points: {t2: 0, t3: 0}, pop: 90000};
			g.P.colonies = [COL]; g.P.artifacts = [{k: 'relic', s: 'q|site:Old b:field', n: 'v', w: 'Old b', h: null, v: 23000, r: 0}];
			return {star: s.id, kind: site.kind, world: site.world} });
		ok('7. a colony in a system with a ruin', !!k, k); if (!k) throw new Error('no ruin');
		await dock('K'); await office();
		const pickDig = () => f.evaluate(() => { const s = document.querySelector('[data-pick="fac"]'); s.value = 'dig'; for (const t of ['input', 'change']) s.dispatchEvent(new Event(t, {bubbles: true})) });
		await pickDig(); await sleep(250);
		const d1 = await f.evaluate(() => { const b = document.querySelector('[data-act="startbuild"]'); return {off: b.disabled, why: b.closest('section').innerText.match(/An excavation goes at[^\n]*/)} });
		ok('8. an excavation is not to be had before the ruin\'s ground survey, and the office says so', d1.off && !!d1.why, d1);
		await f.evaluate(() => { const g = RiftDebug.game, Lo = RiftSites.layout(SITE), n = Lo.structs.length; RiftExplore.siteSeen(g.P, K, SITE, true, g.day).rec.b = ((1 << Math.min(3, n)) - 1) | RiftSites.BITS.VAULT; RiftExplore.find(g.P, K.id, SITE.id, g.day) }); await office(); await sleep(200);
		const d2 = await f.evaluate(() => { const b = document.querySelector('[data-act="startbuild"]'), at = document.querySelector('[data-pick="at"]'); b.scrollIntoView({block: 'center'}); return {off: b.disabled, at: [...at.options].map(o => o.textContent), t: b.closest('section').innerText} }); await shot('3-plan');
		ok('9. surveyed, it can be planned there: its goods, its Artefacts, the economy after', !d2.off && d2.at.length == 1 && / · (outlying ruin|ruin field), surveyed$/.test(d2.at[0]) && /(800|80\d|79\d|1,000) t of goods/.test(d2.t) && /then 0\.4 t of Artefacts a day to the port's market/.test(d2.t) && /Economy after: .*tourism/.test(d2.t), d2);
		await f.evaluate(() => { document.querySelector('[data-act="startbuild"]').click() }); await sleep(200);
		const d3 = await f.evaluate(() => { const g = RiftDebug.game, b = COL.builds.find(x => x.fac == 'dig'); if (!b) return null; g.P.cargo = Object.assign({}, b.need); g.P.cost = {}; document.querySelector('[data-act="givebuild"]').click(); return {done: b.done, id: b.dig.id == SITE.id, t2: COL.points.t2} }); await sleep(200);
		ok('10. its goods handed over, it stands', d3 && d3.done && d3.id && d3.t2 == 1, d3);
		/* the relic */
		const r1 = await f.evaluate(() => { const t = () => document.getElementById('ptTrade').textContent, e = document.getElementById('ptRelic'), before = t(); e.querySelector('[data-act="relicshow"]').click(); return {before} }); await sleep(200);
		const r2 = await f.evaluate(() => { const e = document.getElementById('ptRelic'); e.scrollIntoView({block: 'center'}); return {t: e.innerText, trade: document.getElementById('ptTrade').textContent, col: !!COL.relic, finds: RiftDebug.game.P.artifacts.length} }); await shot('4-relic');
		ok('11. the relic goes on show at the research station, and the colony\'s trade says what it brings', r2.col && !r2.finds && /shown here/.test(r2.t) && /visitors to its relic: \+\d/.test(r2.trade) && r2.trade != r1.before, {r1, r2});
		await f.evaluate(() => document.querySelector('[data-act="relicback"]').click()); await sleep(200); const r3 = await f.evaluate(() => ({col: !!COL.relic, finds: RiftDebug.game.P.artifacts.length})); ok('12. and it can be taken back', !r3.col && r3.finds == 1, r3);
		await dock('K'); await screen('market'); const mk = await f.evaluate(() => { const r = document.querySelector('.pt-row[data-good="Artefacts"]'); return r && r.innerText.replace(/\s+/g, ' ') }); ok('13. the colony\'s market has Artefacts to sell', !!mk && / \d+ t/.test(mk) && !/wants/.test(mk), mk);
		/* the camp */
		await f.evaluate(() => { document.querySelector('#port [data-screen="launch"]').click() }); await sleep(200); await f.evaluate(() => { document.querySelector('#port [data-act="launch"]').click() }); await sleep(300);
		const p1 = await f.evaluate(() => { const D = RiftDebug, g = D.game; clean(); D.gear = true; window.G1 = g.gsites.find(q => q.x.id == SITE.id); const n0 = G1.pieces.length; over(G1, 300, -G1.x.radius - 300, true); for (let i = 0; i < 40; i++) { clean(); D.step(1) } const c = G1.pieces.find(p => p.key == 'camp'); D.setTarget(G1.tgt); D.step(1); const t = g.hudData.target; return {n0, n: G1.pieces.length, camp: !!c, dock: t && t.dock} });
		ok('14. the camp stands at the ruin\'s edge, and the ruin\'s card says whose dig it is', p1.camp && p1.dock && /^Your excavation: 0\.4 t of Artefacts a day$/.test(p1.dock.line2), p1);
		await f.evaluate(() => { const D = RiftDebug, s = D.s, c = G1.pieces.find(p => p.key == 'camp'); const put = () => { const a = D.gsAt(G1, null, c); s.p = V.add(a.pos, V.add(V.mul(a.up, 26), V.add(V.mul(a.rot.slice(0, 3), 62), V.mul(a.rot.slice(3, 6), -40)))); s.v = RiftFlight.frameAt(RiftScene.worldFrame(G1.body), s.p).v; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation(V.norm(V.sub(V.add(a.pos, V.mul(a.up, 4)), s.p)), a.up); D.game.landed = null }; for (let i = 0; i < 40; i++) { clean(); put(); D.step(1) } }); await shot('5-camp');
		/* raiders down over the colony's world */
		const w1 = await f.evaluate(() => { const D = RiftDebug, g = D.game; said.length = 0; over(G1, 900, 600, true); D.step(1); const list = RiftEncounters.raiders(2, false, () => ({raid: 'test'})), n0 = g.npcs.length; D.place(list); const l = g.npcs.slice(n0); l.forEach((n, i) => { n.s.p = V.add(D.s.p, V.mul(D.gsAt(G1, [0, 0]).up, -200 - 60 * i)); n.s.v = D.s.v.slice(); D.kill(n, i == 0) }); const falls = g.falls.length; for (let i = 0; i < 8000 && g.falls.length; i++) { over(G1, 900, 600, true); D.step(1) } return {n: l.length, falls, down: g.crash.filter(q => q.x.fallen).length, said: said.filter(t => /came down on/.test(t)).length} });
		ok('15. raiders shot down over the colony\'s world fall and leave their wrecks there, whoever shot them', w1.n == 2 && w1.falls == 2 && w1.down == 2 && w1.said == 2, w1);
		await dock(); await office(); const w2 = await f.evaluate(() => { const e = document.getElementById('ptFallen'); if (e) e.scrollIntoView({block: 'center'}); return e && e.innerText }); await shot('6-office');
		ok('16. the colonial office lists them, and what is left to strip', !!w2 && /^2 on .+, 2 to strip/.test(w2) && /there until day \d+$/.test(w2), w2);
		ok('17. no errors on the page', !T.errs.length, T.errs.slice(0, 3));
	} catch (e) { ok('no exception', false, String(e.stack || e)) }
	await T.close(); done();
})();
