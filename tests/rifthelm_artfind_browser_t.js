/* Rifthelm: finding an artificer in the game, in Chromium (Playwright): artfind.js; docs/plan-rifthelm-crafting.md, Part 4. A port
   without one names the nearest and plots the route; the Status screen lists the blueprints with what each needs, who makes it
   and which port has the goods; the star map's panel gives a system's technology level.
     node tests/rifthelm_artfind_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8993));
	const shot = async (n, id) => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); if (id) await f.evaluate(id => { const c = document.getElementById(id); if (c) c.scrollIntoView() }, id); await sleep(400); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	const screen = async s => { await f.click('#port [data-screen="' + s + '"]'); await sleep(350) };
	const dock = async id => { await f.evaluate(id => { const D = RiftDebug; D.enterStar(id == 'home' ? D.game.home.star : window[id]); D.game.cruise.on = false; D.step(2, true); D.dock() }, id); await sleep(700) };
	const near = () => f.evaluate(() => [...document.querySelectorAll('#ptArtificer [data-near]')].map(r => ({l: +r.dataset.near, t: r.innerText.replace(/\s+/g, ' '), k: (r.querySelector('button') || {dataset: {}}).dataset.k})));
	const show = id => f.evaluate(id => RiftSectors.show(RiftArtFind.star(id).name), id);
	try {
		await f.evaluate(() => { const g = RiftDebug.game, h = g.home.star; window.L1 = RiftGalaxy.starsNear(h.x, h.y, h.z, 12).slice(0, 500).find(s => { const a = RiftArtFind.system(g.P, s, g.day); return a && !a.main.surface && a.level == 1 && RiftTravel.ownerOf(s, g.day).owner == g.home.id }); g.P.blueprints = [] });
		await dock('L1'); await screen('contacts');
		const n1 = await near(), w1 = await f.evaluate(() => { const g = RiftDebug.game, x = RiftArtFind.nearest(g.P, g.star, g.day, {level: 3, origin: g.home.id}); return {id: x.star.id, d: x.d.toFixed(1), l: x.level} });
		ok('1. at a port without an artificer, Contacts names the nearest known, how far and of what level', n1.length == 1 && n1[0].k == w1.id && n1[0].t.includes(await show(w1.id)) && n1[0].t.includes('Technology level ' + w1.l + ' · ' + w1.d + ' pc from here'), {n1, w1}); await shot('contacts', 'ptArtificer');
		await f.click('#ptArtificer [data-act="findplot"]'); await sleep(300);
		const r = await f.evaluate(() => { const g = RiftDebug.game; return {to: g.route && g.route.to, said: g.msgs.map(m => m.text).pop()} });
		ok('2. Plot a route plots it', r.to == w1.id && /^Route to/.test(r.said), r);
		await screen('status'); ok('3. without a blueprint the Status screen says nothing of them', await f.evaluate(() => !document.getElementById('blueprints')));
		await f.evaluate(() => { const g = RiftDebug.game, P = g.P; P.blueprints = [{id: 'hull', hull: 'opabinia', size: 0}, {id: 'precursor', mod: 'power', size: 0}, {id: 'precursor', mod: 'power', size: 0}]; P.cargo = {Titanium: 1}; for (const s of RiftGalaxy.nearestStars([g.star.x, g.star.y, g.star.z], 80)) if (RiftTravel.portsAt(s, g.day).length) P.explore.sys[s.id] = 1 });
		await screen('status');
		const b = await f.evaluate(() => { const e = document.getElementById('blueprints'), t = x => x.innerText.replace(/\s+/g, ' '); return {rows: [...e.querySelectorAll('.pt-claim:not([data-good-at])')].map(t), goods: Object.fromEntries([...e.querySelectorAll('[data-good-at]')].map(x => [x.dataset.goodAt, {t: t(x), b: !!x.querySelector('button')}])), none: (document.getElementById('goodsNone') || {}).innerText} }); await shot('status', 'blueprints');
		ok('4. it lists each blueprint, what it still needs and the nearest artificer for it', b.rows.length == 2 && /Opabinia/i.test(b.rows[0]) && /× 2/.test(b.rows[1]) && b.rows.every(t => /Still needed: \d+ t /.test(t) && /Nearest artificer for it: \S+/.test(t) && /Plot a route/.test(t)) && /For a ship of size \d/.test(b.rows[1]), b.rows);
		ok('5. and for each of the goods missing the port that has it today, and which none has', /t today/.test(b.goods.Titanium.t) && /^No port you have been to has these today: .*Nullite \(mined in the Rift\)/.test(b.none) && !b.goods.Nullite && Object.values(b.goods).filter(g => g.b).length >= 3, b);
		const g1 = await f.evaluate(() => { const x = document.querySelector('#blueprints [data-good-at] [data-act="findplot"]'); const k = x.dataset.k; x.click(); const g = RiftDebug.game; return {k, to: g.route && g.route.to, said: g.msgs.map(m => m.text).pop(), at: g.star.id} });
		ok('6. with a route there (or word that the ship\'s jumps do not reach)', g1.to == g1.k || /^No route to/.test(g1.said), g1);
		await screen('contacts'); const n2 = await near();
		ok('7. Contacts gives the nearest that can make the ship too', n2.length == (w1.l == 5 ? 1 : 2) && (w1.l == 5 || (n2[1].l == 5 && /For Precursor ships/.test(n2[1].t) && /level 5/.test(n2[1].t))), n2);
		/* the map */
		await f.evaluate(() => { document.getElementById('port').hidden = true; RiftDebug.game.docked = false; RiftDebug.openMap() }); for (let i = 0; i < 200 && !await f.evaluate(() => RiftDebug.map.ready); i++) await sleep(100);
		const pick = id => f.evaluate(id => { const D = RiftDebug, s = id ? RiftArtFind.star(id) : RiftGalaxy.nearestStars([0, 0, 60], 5)[0]; D.map.sel = s; D.map.info = null; D.map.focus = [s.x, s.y, s.z]; D.map.D = 14; D.step(2); return D.map.info.tech || null }, id);
		const m1 = await pick(w1.id); await shot('map'); const m2 = await pick(await f.evaluate(() => L1.id)), m3 = await pick(null);
		ok('8. the star map\'s panel gives the technology level, and the artificer where there is one; nothing of a system nobody holds and the pilot has not seen', m1 == 'Technology level ' + w1.l + ' · artificer' && m2 == 'Technology level 1' && m3 === null, {m1, m2, m3});
		await f.evaluate(() => RiftI18n.setLang ? RiftI18n.setLang('de') : 0);
		await pg.setViewportSize({width: 390, height: 780}); await sleep(300); await pick(w1.id); await shot('map-phone');
		ok('9. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
