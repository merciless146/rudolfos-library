/* Rifthelm: the artificer on the Contacts screen, in Chromium (Playwright): docs/plan-rifthelm-crafting.md, Parts 1 and 2. A capital
   (technology level 5), a level 3 and a level 1 port: who works there and what is made; a module made (goods, fee and
   blueprint gone, the module in storage, ready to fit); a Precursor ship made, the old
   one traded in or stored; a core module made for a stored ship; the broker keeps the finds and makes nothing.
     node tests/rifthelm_artificer_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8996));
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await f.evaluate(() => { const c = document.getElementById('ptArtificer'); if (c) c.scrollIntoView() }); await sleep(300); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	const card = () => f.evaluate(() => { const c = document.getElementById('ptArtificer'); return c ? {t: c.innerText.replace(/\s+/g, ' '), rows: [...c.querySelectorAll('.pt-claim:not([data-up]):not([data-near])')].map(r => ({t: r.innerText.replace(/\s+/g, ' '), on: !r.querySelector('button').disabled}))} : null });
	const contacts = async () => { await f.click('#port [data-screen="station"]'); await sleep(150); const s = await f.evaluate(() => document.querySelector('#port .pt-main').innerText.replace(/\s+/g, ' ')); await f.click('#port [data-screen="contacts"]'); await sleep(300); return s };
	const dock = async id => { await f.evaluate(id => { const D = RiftDebug; D.enterStar(id == 'home' ? RiftDebug.game.home.star : window[id]); D.game.cruise.on = false; D.step(2, true); D.dock() }, id); await sleep(700) };
	try {
		/* ports of level 1 and 3 near home, by the game's own rule */
		const X = await f.evaluate(() => { const g = RiftDebug.game, h = g.home.star, near = RiftGalaxy.starsNear(h.x, h.y, h.z, 12).slice(0, 500), lv = s => { const a = RiftArtificer.system(g.P, s, RiftTravel.portsAt(s, g.day), g.day); return a && !a.main.surface ? a.level : 0 };
			window.L1 = near.find(s => lv(s) == 1); window.L3 = near.find(s => lv(s) == 3);
			const c = g.home.currency.code; g.P.wallet[c] = 1e8 * RiftEconomy.rate(c, g.day); g.P.blueprints = [];
			return {l1: L1 && L1.name, l3: L3 && L3.name, size: RiftOutfit.layout(RiftShips.hull(g.P.ship.model)).coreSize} });
		await dock('home');
		const s0 = await contacts(), c0 = await card();
		ok('1. the capital\'s Station screen gives its technology level and its artificer; without a blueprint, Contacts says what is made there and where blueprints are found', /TECHNOLOGY|Technology/i.test(s0) && /level 5 of 5 · artificer/.test(s0) && /technology level 5/i.test(c0.t) && /You hold no blueprints/.test(c0.t) && /Precursor ships/.test(c0.t) && !c0.rows.length, {s0: s0.slice(0, 500), c0});
		await f.evaluate(() => { const g = RiftDebug.game, O = RiftOutfit, pw = {id: 'precursor', mod: 'power', size: 0}, L = O.layout(RiftShips.hull(g.P.ship.model)); g.P.blueprints = [pw, {id: 'precursor', mod: 'shield', size: 4}, {id: 'alien', size: 2}, {id: 'hull', hull: 'opabinia', size: 0}]; g.P.cargo = Object.assign({}, O.recipe(pw, L.coreSize).goods); g.P.cost = {} });
		await contacts(); const c1 = await card(); await shot('capital');
		ok('2. each blueprint has its row: the goods with what is in the hold, the fee, what is short marked; only the one whose goods are there can be made', c1.rows.length == 4 && c1.rows[0].on && c1.rows.slice(1).every(r => !r.on && /\(have \d+\)/.test(r.t)) && !/\(have/.test(c1.rows[0].t) && /Plutonium/.test(c1.rows[0].t) && c1.rows[0].t.includes('size ' + X.size), c1.rows);
		const bk = await f.evaluate(() => [...document.querySelectorAll('#port .pt-card')].filter(x => /^Artifact broker/i.test(x.innerText)).map(x => ({t: x.innerText, b: x.querySelectorAll('button').length}))[0]);
		ok('3. the broker makes nothing now and says whose work it is; the finds are still there', bk && bk.b == 0 && /artificer's work now: see above/.test(bk.t) && await f.evaluate(() => !!document.getElementById('ptFinds')), bk);
		const w0 = await f.evaluate(() => RiftDebug.game.P.wallet[RiftDebug.game.home.currency.code]);
		await f.click('#ptArtificer [data-act="bpbuild"][data-j="0"]'); await sleep(400);
		const m = await f.evaluate(() => { const g = RiftDebug.game, c = g.home.currency.code; return {bps: g.P.blueprints.length, cargo: Object.keys(g.P.cargo).length, st: g.P.stored.slice(-1)[0], paid: g.P.wallet[c], rate: RiftEconomy.rate(c, g.day)} });
		ok('4. a power plant made for the ship flown: the fee for its size, the goods and the blueprint gone, the module in storage here', m.bps == 3 && m.cargo == 0 && m.st && m.st.id == 'power' && m.st.grade == 'P' && m.st.size == X.size && m.st.at && Math.abs((w0 - m.paid) / m.rate - 120000 * X.size) < 5, {m, w0});
		await f.click('#port [data-screen="outfitting"]'); await sleep(300); await f.evaluate(() => { const b = [...document.querySelectorAll('#port [data-act="offit"], #port [data-act="offitst"], #port [data-act^="of"]')]; window.OFB = b.map(x => x.dataset.act + ':' + x.innerText.trim()) });
		const of = await f.evaluate(() => ({t: document.querySelector('#port .pt-main').innerText.replace(/\s+/g, ' '), b: window.OFB}));
		ok('5. and the outfitter has it to fit at once', new RegExp('Power plant ' + X.size + 'P').test(of.t), of);
		/* a ship */
		await f.evaluate(() => { const g = RiftDebug.game; g.P.cargo = Object.assign({}, RiftOutfit.recipe({id: 'hull', hull: 'opabinia'}).goods) }); await contacts();
		const c2 = await card(); await f.click('#ptArtificer [data-act="bpbuild"][data-j="2"]'); await sleep(900);
		const h = await f.evaluate(() => { const g = RiftDebug.game; return {model: g.P.ship.model, bps: g.P.blueprints.length, docked: g.docked} });
		ok('6. a Precursor ship made at level 5, the old one in part-exchange', c2.rows[2].on && h.model == 'opabinia' && h.bps == 2 && h.docked, {c2: c2.rows, h});
		/* (Part 2) a core module for a stored ship, and a Precursor ship with the old one kept */
		const st = await f.evaluate(() => { const g = RiftDebug.game, O = RiftOutfit, S = RiftShips, pw = {id: 'precursor', mod: 'power', size: 0}, z = h => O.layout(h).coreSize, mine = z(S.hull(g.P.ship.model)), h = S.ships().find(s => z(s) == 1), was = g.P.ship;
			g.P.ship = {model: h.id, fit: O.stock(h)}; const c = g.P.cargo; g.P.cargo = {}; RiftHangar.storeShip(g.P, {fuel: 1}, RiftHangar.placeOf(g.star, g.port), g.day); g.P.ship = was;
			g.P.blueprints = [pw, {id: 'hull', hull: 'opabinia', size: 0}]; g.P.cargo = Object.assign({}, O.recipe(pw, 1).goods); g.P.cost = {}; return {name: h.name, mine} });
		await contacts(); const c5 = await card(), r5 = c5.rows.filter(r => /^Precursor power/.test(r.t)); await shot('for-which-ship');
		await f.click('#ptArtificer [data-act="bpbuild"][data-size="1"]'); await sleep(400);
		const m5 = await f.evaluate(() => { const g = RiftDebug.game; return {st: g.P.stored.slice(-1)[0], bps: g.P.blueprints.length, cargo: Object.keys(g.P.cargo).length} });
		ok('7. a core module has a row for each size of ship here, and is made for the stored one', st.mine != 1 && r5.length == 2 && /you are flying, size/.test(r5[0].t) && !r5[0].on && r5[1].t.includes('For the ' + st.name + ' stored here, size 1') && r5[1].on && m5.st.id == 'power' && m5.st.size == 1 && m5.bps == 1 && !m5.cargo, {st, c5, m5});
		await f.evaluate(() => { const g = RiftDebug.game; g.P.cargo = Object.assign({Water: 3}, RiftOutfit.recipe({id: 'hull', hull: 'opabinia'}).goods) }); await contacts(); await shot('ship-two-ways');
		const n0 = await f.evaluate(() => RiftDebug.game.P.hangar.length); await f.click('#ptArtificer [data-act="bpbuild"][data-keep]'); await sleep(900);
		const k = await f.evaluate(() => { const g = RiftDebug.game, h = g.P.hangar.slice(-1)[0]; return {n: g.P.hangar.length, old: h.ship.model, hold: Object.keys(h.cargo).length, cargo: g.P.cargo, model: g.P.ship.model, docked: g.docked, bps: g.P.blueprints.length, screen: document.querySelector('#port [aria-current="page"]').dataset.screen} });
		await f.click('#port [data-screen="shipyard"]'); await sleep(300); const yd = await f.evaluate(() => [...document.querySelectorAll('#port [data-act="hgswap"]')].length);
		ok('8. a Precursor ship with the old one stored here: the cargo comes along, and the old one can be flown again', k.n == n0 + 1 && k.old == 'opabinia' && !k.hold && k.cargo.Water == 3 && Object.keys(k.cargo).length == 1 && k.model == 'opabinia' && k.docked && !k.bps && k.screen == 'contacts' && yd == k.n, {k, yd});
		/* level 3 */
		await f.evaluate(() => { const g = RiftDebug.game, a = RiftOutfit.recipe({id: 'alien', size: 2}).goods, s = RiftOutfit.recipe({id: 'precursor', mod: 'shield', size: 4}).goods; g.P.blueprints = [{id: 'precursor', mod: 'shield', size: 4}, {id: 'alien', size: 2}, {id: 'hull', hull: 'opabinia', size: 0}]; g.P.cargo = {}; for (const o of [a, s]) for (const k in o) g.P.cargo[k] = (g.P.cargo[k] || 0) + o[k] });
		await dock('L3'); const s3 = await contacts(), c3 = await card(); await shot('level3');
		const by = r => c3.rows.find(x => r.test(x.t));
		ok('9. at a level 3 port: the alien module can be made, the Precursor work is listed and says which level makes it', X.l3 && /level 3 of 5 · artificer/.test(s3) && by(/^Alien relay/).on && !by(/^Precursor shield/).on && /technology level 4 and over/.test(by(/^Precursor shield/).t) && /technology level 5\./.test(by(/Precursor hull/).t), {s3: s3.slice(0, 300), c3});
		await dock('L1'); const s1 = await contacts(), c4 = await card(); await shot('level1');
		ok('10. at a level 1 port: none, why, and where they are found; nothing to make', X.l1 && /level 1 of 5(?! · artificer)/.test(s1) && /None in this system/.test(c4.t) && /Every capital has one/.test(c4.t) && await f.evaluate(() => !document.querySelector('#ptArtificer [data-act="bpbuild"], #ptArtificer [data-act="modup"]')), {s1: s1.slice(0, 300), c4});
		ok('11. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
