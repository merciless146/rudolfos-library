/* Rifthelm: the bulletin board of a Wasteland system's port and its missions in the game, in Chromium (Playwright):
   docs/plan-rifthelm-ultra-worlds.md, Part 9, item 6. The board; a warship and a graveyard taken; the warship waiting at its
   system, destroyed and paid; the wrecks recorded one by one and paid; the save; another anchorage's board as it was.
     node tests/rifthelm_wastework_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8997));
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(300); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	try {
		const X = await f.evaluate(() => { const G = RiftGalaxy, g = RiftDebug.game, at = G.toRift([g.star.x, g.star.y, g.star.z]), l = RiftTravel.havensNear(at, 90).map(x => x.star); window.WS = l.find(s => G.wasteland(s)); window.NS = l.find(s => !G.wasteland(s));
			/* a day whose board has both */
			for (let d = 210; d < 260; d++) { const b = RiftWork.offers(g.P, WS, RiftTravel.portsAt(WS, d)[0], d); if (b.some(m => m.type == 'warship') && b.some(m => m.type == 'graveyard')) { window.DAY = d; break } } return {w: WS.id, n: NS.id, day: window.DAY} });
		const dock = async (which, day) => { await f.evaluate(([w, d]) => { const D = RiftDebug; RiftGalaxy.realm('rift'); D.game.day = d; D.enterStar(w == 'w' ? WS : NS); D.game.cruise.on = false; D.step(2, true); D.dock() }, [which, day]); await sleep(600) };
		await dock('w', X.day + 0.2); await f.click('#port [data-screen="bulletin"]'); await sleep(300); await shot('board');
		const b = await f.evaluate(() => { const g = RiftDebug.game, l = RiftWork.offers(g.P, WS, g.port, g.day); return {n: l.length, rows: document.querySelectorAll('#ptWork [data-act="acceptw"]').length, t: document.querySelector('#port .pt-main').innerText.replace(/\s+/g, ' '), texts: l.map(m => m.text)} });
		ok('1. the board of a port in a Wasteland system: research for Universal Cartographics and work against the Riftborn for the Marshals, every mission of the day', b.n >= 4 && b.rows == b.n && b.texts.every(t => b.t.includes(t)) && /RESEARCH · UNIVERSAL CARTOGRAPHICS/i.test(b.t) && /AGAINST THE RIFTBORN · THE INTERSTELLAR MARSHALS/i.test(b.t), b);
		const take = async type => { await f.evaluate(ty => { const g = RiftDebug.game, m = RiftWork.offers(g.P, WS, g.port, g.day).find(x => x.type == ty); [...document.querySelectorAll('#ptWork [data-act="acceptw"]')].find(e => e.dataset.m == m.id).click() }, type); await sleep(300) };
		await take('warship'); await take('graveyard');
		await f.click('#port [data-screen="status"]'); await sleep(200); const st = await f.evaluate(() => ({t: document.querySelector('#port .pt-main').innerText.replace(/\s+/g, ' '), ms: RiftDebug.game.P.missions.map(m => m.type)}));
		ok('2. two taken: they are on the Status screen with what is left to do', st.ms.join() == 'warship,graveyard' && /Destroy the Riftborn warship .+ at /.test(st.t) && /Record 4 more wrecks of the graveyard over .+: within 2 km of each for 8 s/.test(st.t), st);
		/* the warship */
		const w = await f.evaluate(() => { const D = RiftDebug, g = D.game, m = g.P.missions[0], s = RiftGalaxy.lookup(m.star.id, null); document.querySelector('#port [data-screen="launch"]').click(); document.querySelector('#port [data-act="launch"]').click(); D.enterStar(s); g.msgs.length = 0; D.arriveBy(s);
			const n = g.npcs.find(x => x.mission == m.id); window.FOE = n; return {here: g.star.id == m.star.id, name: n && n.name, foe: m.foe, role: n && n.role, len: n && n.ship.length, n: g.npcs.length, said: g.msgs.map(x => x.text).filter(t => /Mission here/.test(t))} });
		ok('3. at the system it names the warship is waiting, by its name, and the pilot is told what the mission here is', w.here && w.name == w.foe && w.role == 'riftborn' && w.len >= 100 && w.said.some(t => t.includes(w.foe)), w);
		const k = await f.evaluate(() => { const D = RiftDebug, g = D.game, m = g.P.missions[0], c = m.currency, was = g.P.wallet[c] || 0, rep = JSON.stringify(g.P.rep); D.destroyed(FOE, true); D.step(5, true); return {left: g.P.missions.map(x => x.type), paid: Math.round((g.P.wallet[c] || 0) - was), want: Math.round(m.reward), k: RiftCareer.reward(g.P, m.reward), rep: rep == JSON.stringify(g.P.rep), said: g.msgs.map(x => x.text).filter(t => /Mission complete/.test(t))} });
		ok('4. destroyed: the mission is complete and paid, and no power\'s standing moves', k.left.join() == 'graveyard' && k.paid == k.k && k.rep && k.said.length == 1, k);
		/* the graveyard */
		const y = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, m = g.P.missions[0], s = RiftGalaxy.lookup(m.star.id, null); D.enterStar(s); g.cruise.on = false; g.npcs.length = 0; g.hatch = false; const ws = g.wrecks.filter(w => w.gy && w.gy.id == m.site), out = []; g.msgs.length = 0; const card0 = D.wreckCard(ws[0]).dock.line2;
			for (const w of ws.slice(0, 4)) { for (let i = 0; i < 40 && !(m.seen || []).includes(w.id); i++) { g.npcs.length = 0; D.s.p = V.add(w.pos, V.mul(w.rot.u, w.radius + 600)); D.s.v = [0, 0, 0]; D.step(30, true) } out.push((m.seen || []).length); if (out.length == 1) window.C1 = D.wreckCard(w).dock.line2 }
			return {out, card0, card1: window.C1, said: g.msgs.map(x => x.text).filter(t => /Wreck recorded|Mission complete/.test(t)), left: g.P.missions.length} });
		ok('5. a graveyard to record: the wreck\'s card says how; each is recorded in turn; the fourth completes and pays it', y.out.join() == '1,2,3,4' && /^To record: stay within 2 km for 8 s$/.test(y.card0) && !/record/i.test(y.card1) && y.said.filter(t => /Wreck recorded for Universal Cartographics/.test(t)).length == 4 && y.said.some(t => /Mission complete/.test(t)) && y.left == 0, y);
		await dock('n', X.day + 1.2); await f.click('#port [data-screen="bulletin"]'); await sleep(300);
		const n = await f.evaluate(() => document.querySelector('#port .pt-main').innerText);
		ok('6. another anchorage\'s board is as it was: nobody posts', !/RESEARCH/i.test(n) && /No great power posts here/.test(n), n);
		await f.evaluate(() => RiftGalaxy.realm('normal'));
		ok('7. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
