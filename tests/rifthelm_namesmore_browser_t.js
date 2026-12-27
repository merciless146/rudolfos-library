/* Rifthelm: names for belts and facilities in the game, and the naming screen in another language (naming.js, port.js;
   docs/plan-rifthelm-drydock-sectors.md Part 7, what was left), in Chromium (Playwright): the colonial office lists the belts
   and the finished facilities; a belt named reads by its name on the screens and in space; a facility named is headed by its
   name in the colony's list; in Japanese the list, its buttons and a refusal are in Japanese; no errors.
     node tests/rifthelm_namesmore_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8644)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day);
			const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 20).find(s => s.id != g.star.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 2 && RiftMining.beltNames(s).length >= 1);
			const W = Co.portWorld(star), c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'station', world: W, stage: 'done', opens: d - 5, paid: d - 5, last: d, points: {t2: 0, t3: 0}, pop: 2000, treas: 9000, need: {}, got: {},
				builds: [{fac: 'industrial', body: W, where: 'orbit', done: true, finished: d - 2, need: {}, got: {}}, {fac: 'relay', body: W, where: 'orbit', done: true, finished: d - 1, need: {}, got: {}}]};
			g.P.colonies = (g.P.colonies || []).concat([c]); window.COL = c; window.STAR = star; window.BELT = RiftMining.beltNames(star)[0];
			D.enterStar(star); g.cruise.on = false; D.step(2); D.dock(); D.step(2);
			return {docked: g.docked, id: star.id, belt: BELT, world: W, beltShown: RiftSectors.show(BELT)} });
		const key = k => A.id + '|' + k;
		await f.click('#port [data-screen="contacts"]'); await sleep(200); await f.click('#port button[data-screen="colonies"]'); await sleep(300);
		const B = await f.evaluate(() => { const rows = [...document.querySelectorAll('#port [data-nrow]')]; return {kinds: rows.map(r => r.dataset.nkind), belt: (rows.find(r => r.dataset.nkind == 'belt') || {textContent: ''}).querySelector('span').textContent, facs: rows.filter(r => r.dataset.nkind == 'facility').map(r => r.querySelector('span').textContent), help: document.querySelector('#port .pt-name-row').previousElementSibling.textContent} });
		ok('1. the colonial office lists the system\'s belts and the colony\'s finished facilities among what may be named, each with a box, Random and Keep', A.docked && B.kinds.includes('belt') && B.belt == 'Belt · ' + A.beltShown && B.facs.length == 2 && B.facs[0] == 'Facility · Industrial yard at ' + A.world.replace(/^\S+/, A.beltShown.replace(/ belt A$/, '')) && /its worlds and belts, your port and your facilities/.test(B.help), {A, B});
		const type = async (k, v) => { await f.fill('#port input[data-name="' + k + '"]', v); await f.click('#port [data-nrow="' + k + '"] [data-act="nameset"]'); await sleep(250); return f.evaluate(() => RiftDebug.game.msgs.slice(-1)[0].text) };
		const m1 = await type(key(A.belt), 'The Shoals'), m2 = await type(key('#0'), 'Anvil Yard'), m3 = await type(key('#1'), 'the shoals'), m4 = await type(key('#1'), 'Sh1t Relay');
		const C = await f.evaluate(() => { const g = RiftDebug.game, n = g.P.explore.names, list = [...document.querySelectorAll('#port .pt-rep')].map(r => r.textContent).filter(t => /Industrial yard|Relay beacon/.test(t)), b = document.querySelector('#port .pt-facname');
			return {belt: n[STAR.id + '|' + BELT], fac: n[STAR.id + '|#0'], other: n[STAR.id + '|#1'], list, b: b && b.textContent, row: document.querySelector('#port [data-nkind="belt"] span').textContent, val: document.querySelector('#port [data-nkind="belt"] input').value} });
		ok('2. Keep names the belt and the facility; a facility\'s name already used for the belt is refused as taken, a profane one as not allowed', /Named: The Shoals/.test(m1) && /Named: Anvil Yard/.test(m2) && /taken/.test(m3) && /not allowed/.test(m4) && C.belt == 'The Shoals' && C.fac == 'Anvil Yard' && C.other === undefined, {m1, m2, m3, m4, C});
		ok('3. the colony\'s list of facilities heads the named one with its name, before its kind; the other is as it was; the belt\'s row reads by its name', C.b == 'Anvil Yard' && C.list.some(t => t.startsWith('Anvil Yard · Industrial yard · ')) && C.list.some(t => t.startsWith('Relay beacon · ')) && C.row == 'Belt · The Shoals' && C.val == 'The Shoals', C);
		await shot('names-more');
		/* Japanese */
		await f.evaluate(() => { const D = RiftDebug; D.game.settings.lang = 'ja'; D.applySettings('lang') }); await f.click('#port [data-screen="contacts"]'); await sleep(200); await f.click('#port button[data-screen="colonies"]'); await sleep(300);
		const J = await f.evaluate(() => { const rows = [...document.querySelectorAll('#port [data-nrow]')], h = rows[0].previousElementSibling; return {h3: h.previousElementSibling.textContent, help: h.textContent, kinds: [...new Set(rows.map(r => r.querySelector('span').textContent.split(' · ')[0]))], btns: [...rows[0].querySelectorAll('button')].map(b => b.textContent), ph: rows[0].querySelector('input').placeholder} });
		const m5 = await type(key('#1'), 'The Shoals'), m6 = await type(key('#1'), 'x'), m7 = await type(key('#1'), 'Beacon One'), m8 = await type(key('#1'), '');
		await shot('names-ja');
		ok('4. in Japanese the list is in Japanese: its heading and its help, the kinds of thing, Random and Keep, the box\'s hint', J.h3 == '名前' && /小惑星帯/.test(J.help) && !/Yours to name/.test(J.help) && ['恒星とその星系', 'あなたの港', '天体', '小惑星帯', '施設'].every(k => J.kinds.includes(k)) && J.btns.join() == 'ランダム,決定' && J.ph == '名前', J);
		ok('5. and so is what the ship says: a name taken (and who has it), a name too short, a name kept, the default back', /使用済み/.test(m5) && /別の名前/.test(m5) && /2〜24/.test(m6) && m7 == '命名：Beacon One。名前は星図に載ります。' && m8 == '既定の名前に戻りました。' && ![m5, m6, m7, m8].some(m => /That name|A name is|Named:|default name/.test(m)), [m5, m6, m7, m8]);
		await f.evaluate(() => { const D = RiftDebug; D.game.settings.lang = 'en'; D.applySettings('lang') });
		/* in space: the belt by its name */
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(300);
		const H = await f.evaluate(() => { const D = RiftDebug, S = RiftSectors; D.step(10); const fs = RiftMining.fields(D.scene, D.game.star).filter(x => x.belt).map(x => x.name), nav = D.navList().map(x => x.name || '');
			return {fields: fs.slice(0, 4), shown: fs.slice(0, 4).map(n => S.show(n)), navBelt: nav.filter(n => n.includes(BELT)).map(n => S.show(n))} });
		ok('6. launched: the belt\'s field and its sites read by the belt\'s name wherever the ship writes them ("The Shoals · site 1")', H.fields.some(n => n.startsWith(A.belt)) && H.shown.filter((n, i) => H.fields[i].startsWith(A.belt)).every(n => n.startsWith('The Shoals') && !n.includes(' belt A')) && H.navBelt.every(n => n.startsWith('The Shoals')), H);
		ok('7. no errors', errs.length == 0, errs.slice(0, 3));
	} catch (e) { ok('ran', false, String(e.stack || e).slice(0, 600)) }
	await G.close(); done();
})();
