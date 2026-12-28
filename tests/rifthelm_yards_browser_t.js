/* Rifthelm: finding ship graveyards in the game, in Chromium (Playwright): yards.js; docs/plan-rifthelm-materials.md, Part 2,
   item 5. A port's lounge sells the word of one, and a route to it; been there, the star map marks it and its panel says
   how long it lasts; fourteen days on the mark is gone.
     node tests/rifthelm_yards_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8994));
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(400); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	try {
		const day = d => f.evaluate(d => { const g = RiftDebug.game; g.day = d; if (g.galaxy) g.galaxy.day = d }, d);
		const lounge = async () => { await f.evaluate(() => { const D = RiftDebug; D.step(1, true); D.dock() }); await sleep(500); await f.click('#port [data-screen="carto"]'); await sleep(300); return f.evaluate(() => { const c = document.querySelector('#rumours'); return c ? {text: c.innerText.replace(/\s+/g, ' '), buy: [...c.querySelectorAll('[data-act="rumour"]')].map(b => b.innerText), plot: c.querySelectorAll('[data-act="rumourplot"]').length} : null }) };
		await day(200); const none = await lounge();
		ok('1. on a day when no war has just ended, the lounge says so', none && !none.buy.length && /Nobody here has word/.test(none.text), none);
		await day(212.4); await f.evaluate(() => { const P = RiftDebug.game.P; for (const m of RiftFactions.majors()) P.wallet[m.currency.code] = 0 });
		const a = await lounge(), names = await f.evaluate(() => { const g = RiftDebug.game; return RiftYards.near(g.star, g.day, [], {}).slice(0, 2).map(x => RiftSectors.show(x.star.name)) });
		ok('2. after one has, it sells the word of up to two ship graveyards: how far, how long ago, for how much, and no name', a.buy.length >= 1 && a.buy.length <= 2 && /About \d+ pc from here · the fighting ended/.test(a.text) && a.buy.every(b => /^Buy · /.test(b)) && names.every(n => !a.text.includes(n)), {a, names});
		await f.click('#rumours [data-act="rumour"]'); await sleep(250);
		const poor = await f.evaluate(() => ({r: Object.keys((RiftDebug.game.P.explore || {}).rumours || {}).length, said: RiftDebug.game.msgs.map(m => m.text).pop()}));
		ok('3. with no money it is refused', poor.r == 0 && /^Not enough/.test(poor.said), poor);
		await f.evaluate(() => { const P = RiftDebug.game.P; for (const m of RiftFactions.majors()) P.wallet[m.currency.code] = 1e6 }); const w0 = await f.evaluate(() => Object.assign({}, RiftDebug.game.P.wallet)); await lounge(); await shot('lounge');
		await f.click('#rumours [data-act="rumour"]'); await sleep(250);
		const b = await f.evaluate(w0 => { const g = RiftDebug.game, id = Object.keys(g.P.explore.rumours)[0]; return {id, name: RiftSectors.show(g.P.explore.rumours[id].n), text: document.querySelector('#rumours').innerText.replace(/\s+/g, ' '), paid: Object.keys(w0).filter(c => g.P.wallet[c] < w0[c]).length, said: g.msgs.map(m => m.text).pop(), marks: RiftDebug.yardList().length} }, w0);
		ok('4. paid for, the system is named and listed with a route; no mark is put on the map', b.paid == 1 && b.text.includes(b.name) && /Plot a route/.test(b.text) && /a ship graveyard at/.test(b.said) && b.marks == 0, b); await shot('heard');
		await f.click('#rumours [data-act="rumourplot"]'); await sleep(300);
		const r = await f.evaluate(() => { const g = RiftDebug.game; return {to: g.route && g.route.to, said: g.msgs.map(m => m.text).pop()} });
		ok('5. Plot a route plots it', r.to == b.id || /^No route/.test(r.said), r);
		await f.click('#port [data-screen="status"]'); await sleep(200);
		ok('6. the Status screen lists it too', await f.evaluate(n => { const t = document.querySelector('#port').textContent; return t.includes('Rumours') && t.includes(n) }, b.name));
		/* there */
		const go = await f.evaluate(id => { const D = RiftDebug, g = D.game, x = RiftYards.rumours(g.P, g.day, []).find(q => q.id == id); window.YS = x.star; g.docked = false; document.getElementById('port').hidden = true; g.msgs.length = 0; D.enterStar(x.star); D.step(2); return {said: g.msgs.map(m => m.text), wrecks: g.wrecks.filter(w => w.gy).length, marks: D.yardList().map(m => m.id)} }, b.id);
		ok('7. there, the wrecks are where the rumour said, and the pilot is told that the map marks them', go.wrecks >= 3 && go.said.some(t => /^The star map marks this ship graveyard/.test(t)) && go.marks.join() == b.id, go);
		await f.evaluate(() => { RiftDebug.openMap() }); for (let i = 0; i < 200 && !await f.evaluate(() => RiftDebug.map.ready); i++) await sleep(100);
		const map = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.cruise.on = false; D.map.sel = YS; D.map.info = null; D.map.focus = [YS.x, YS.y, YS.z]; D.map.D = 14; D.step(2); return {shown: D.map.yardsShown.map(y => y.id), line: D.map.info && D.map.info.yard, hit: D.map.hits.some(h => h.x == D.map.yardsShown[0].x && h.s.id == YS.id)} }); await shot('map');
		ok('8. the star map draws the mark by its star, which it picks, and the star\'s panel says where the wrecks lie and for how long', map.shown.join() == b.id && map.hit && /^Ship graveyard, \d+ days? left: \S/.test(map.line), map);
		const other = await f.evaluate(() => { const D = RiftDebug, s = RiftGalaxy.starsNear(YS.x, YS.y, YS.z, 8).find(x => x.id != YS.id); D.map.sel = s; D.map.info = null; D.step(2); return D.map.info && D.map.info.yard });
		ok('9. another star\'s panel says nothing of one', other === null, other);
		await day(212.4 + 15); const late = await f.evaluate(() => { const D = RiftDebug; D.map.sel = YS; D.map.info = null; D.step(3); return {shown: D.map.yardsShown.length, list: D.yardList().length, line: D.map.info && D.map.info.yard} });
		ok('10. fifteen days on, the graveyard and its mark are gone, the open map with it', late.shown == 0 && late.list == 0 && late.line === null, late);
		ok('11. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
