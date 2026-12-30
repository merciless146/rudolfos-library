/* Rifthelm: an artificer's upgrades on the Contacts screen, in Chromium (Playwright): docs/plan-rifthelm-crafting.md, Part 3. At a
   capital: what is fitted and what is stored, each with its next step, goods and fee; a fitted module and a stored one
   raised a step, the ship the stronger for it at once; the focus stays with the module; its name everywhere; the
   outfitter's prices; at a level 3 port, only to step 2; a save and a load keep it.
     node tests/rifthelm_upgrades_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8997));
	const shot = async (n, sel) => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await f.evaluate(s => { const c = document.querySelector(s); if (c) c.scrollIntoView() }, sel || '#ptArtificer [data-up]'); await sleep(300); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	const rows = () => f.evaluate(() => [...document.querySelectorAll('#ptArtificer [data-up]')].map(r => { const b = r.querySelector('button'); return {k: r.dataset.up, t: r.innerText.replace(/\s+/g, ' '), on: !!b && !b.disabled, b: !!b, f: !!b && document.activeElement == b} }));
	const contacts = async () => { await f.click('#port [data-screen="station"]'); await sleep(150); await f.click('#port [data-screen="contacts"]'); await sleep(300) };
	const dock = async id => { await f.evaluate(id => { const D = RiftDebug; D.enterStar(id == 'home' ? RiftDebug.game.home.star : window[id]); D.game.cruise.on = false; D.step(2, true); D.dock() }, id); await sleep(700) };
	const say = () => f.evaluate(() => document.getElementById('port').innerText);
	try {
		const X = await f.evaluate(() => { const g = RiftDebug.game, h = g.home.star, near = RiftGalaxy.starsNear(h.x, h.y, h.z, 12).slice(0, 500), lv = s => { const a = RiftArtificer.system(g.P, s, RiftTravel.portsAt(s, g.day), g.day); return a && !a.main.surface ? a.level : 0 };
			window.L3 = near.find(s => lv(s) == 3); const c = g.home.currency.code; g.P.wallet[c] = 1e8 * RiftEconomy.rate(c, g.day); g.P.blueprints = []; g.P.cargo = {}; return {l3: L3 && L3.name} });
		await dock('home'); await contacts(); const r0 = await rows(); await shot('upgrades-none');
		ok('1. with no blueprint and an empty hold: every module that can be upgraded is listed, what is short marked, nothing to press', r0.length > 7 && r0.every(r => !r.on && r.b && /Step 1 of 5/.test(r.t) && /\(have 0\)/.test(r.t)) && r0[0].t.startsWith('Power plant') && /MW → /.test(r0[0].t) && !r0.some(r => /Autopilot|Cargo rack|receiver/.test(r.t)), r0);
		await f.evaluate(() => { const g = RiftDebug.game; g.P.cargo = {Electronics: 5, Beryllium: 5, Lithium: 9, Titanium: 9}; g.P.cost = {}; g.P.stored = [{id: 'shield', size: 2, grade: 'B', at: RiftHangar.placeOf(g.star, g.port), ready: 0}] }); await contacts();
		const r1 = await rows(), st = r1.find(r => r.k == 'stored:0'); await shot('upgrades');
		ok('2. with the goods they can be made, the one in storage too', r1[0].on && st && st.on && /Shield generator 2B/.test(st.t), r1);
		const pw = () => f.evaluate(() => { const g = RiftDebug.game, c = g.home.currency.code; return {up: g.P.ship.fit.core.power.up || 0, st: g.P.stored[0] && g.P.stored[0].up || 0, cargo: Object.assign({}, g.P.cargo), su: g.P.wallet[c] / RiftEconomy.rate(c, g.day), fee: RiftOutfit.upFee(g.P.ship.fit.core.power, 1), goods: RiftOutfit.upGoods(g.P.ship.fit.core.power, 1), mw: RiftOutfit.derive(RiftShips.hull(g.P.ship.model), g.P.ship.fit).power.out} });
		const a = await pw(); await f.click('#ptArtificer [data-act="modup"][data-key="core:power"]'); await sleep(400); const b = await pw(), r2 = await rows();
		ok('3. the power plant a step up: its fee and goods once; the row shows the next step and keeps the focus', b.up == 1 && Math.abs(a.su - b.su - a.fee) < 5 && Object.keys(a.cargo).every(g => (b.cargo[g] || 0) == a.cargo[g] - (a.goods[g] || 0)) && b.mw > a.mw && /\+1/.test(r2[0].t) && /Step 2 of 5/.test(r2[0].t) && (r2[0].f || !r2[0].on), {a, b, r: r2[0]});
		await f.click('#ptArtificer [data-act="modup"][data-key="stored:0"]'); await sleep(400); const c = await pw(); ok('4. and the one in storage', c.st == 1 && c.up == 1, c);
		const guns = r2.find(r => r.k.startsWith('external')); await f.evaluate(() => { const g = RiftDebug.game; g.P.cargo = {Electronics: 9, Lithium: 9, Titanium: 9, Beryllium: 9} }); await contacts(); await f.click('#ptArtificer [data-act="modup"][data-key="' + guns.k + '"]'); await sleep(400);
		const g1 = await f.evaluate(k => { const g = RiftDebug.game, i = +k.split(':')[1], d = RiftOutfit.derive(RiftShips.hull(g.P.ship.model), g.P.ship.fit), L = RiftCombat.loadout(d); return {up: g.P.ship.fit.external[i].up, k: L.guns.map(x => x.k || 1), live: g.pcs.load.guns.map(x => x.k || 1)} }, guns.k), r3 = await rows();
		ok('5. a gun: the ship in play hits harder by it at once', guns && / → [\d.]+ dmg/.test(guns.t) && g1.up == 1 && g1.live.some(x => Math.abs(x - 1.03) < 1e-9), {guns, g1});
		await shot('upgraded');
		await f.click('#port [data-screen="outfitting"]'); await sleep(300); const of = await say(); await shot('outfitting', '#port .pt-main'); await f.click('#port [data-oftab="internal"]'); await sleep(200); const slot = await f.evaluate(() => { const b = [...document.querySelectorAll('#port [data-ofslot]')].find(b => /Shield|size [2-9]/.test(b.innerText)); b.click(); return b.innerText }); await sleep(250); const oi = await say(); await shot('outfitting-stored', '#port .pt-main');
		ok('6. the outfitter names it with its steps, and says that recycling loses them', /Power plant \d[CBA] \+1/.test(of) && /Shield generator 2B \+1/.test(oi) && /its upgrades are lost/.test(oi), {slot, oi: oi.slice(0, 1500)});
		/* all of them, and a save */
		await f.evaluate(() => { const g = RiftDebug.game; g.P.ship.fit.core.power.up = 5; g.P.stored = [] }); await contacts(); const r5 = await rows(); ok('7. with all its steps it says so, with nothing to press', /Fully upgraded/.test(r5[0].t) && !r5[0].b, r5[0]);
		const sv = await f.evaluate(() => { const S = RiftSave, P = S.unpackPlayer(JSON.parse(JSON.stringify(S.packPlayer(RiftDebug.game.P)))); return P.ship.fit.core.power.up }); ok('8. and a save keeps it', sv == 5, sv);
		await f.evaluate(() => { const g = RiftDebug.game; g.P.ship.fit.core.power.up = 2; g.P.ship.fit.core.thrusters.up = 1; g.P.cargo = {Electronics: 20, Lithium: 20, Titanium: 20, Beryllium: 20} }); await dock('L3'); await contacts(); const r6 = await rows(), by = k => r6.find(r => r.k == k); await shot('level3');
		ok('9. at a level 3 port, to step 2: the third is another port\'s work, and it says which', X.l3 && !by('core:power').on && /Step 3 is made at technology level 4 and over/.test(by('core:power').t) && by('core:thrusters').on, r6);
		await pg.setViewportSize({width: 390, height: 780}); await sleep(400); await contacts(); const wide = await f.evaluate(() => [...document.querySelectorAll('#ptArtificer [data-up]')].every(r => { const b = r.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1 })); await shot('phone');
		ok('10. and it fits a phone\'s screen', wide);
		ok('11. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
