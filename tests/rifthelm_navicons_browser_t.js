/* The navigation list's icons and colours in the game (navicons.js), in Chromium (Playwright): each tab's own, a wild system's
   worlds before and after the sweep, the palettes, a small window.
     node tests/rifthelm_navicons_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8798)), {pg, f, errs} = G, D0 = process.argv[3], shot = (n, clip) => D0 ? pg.screenshot({path: D0 + '/' + n + '.png', clip}) : null;
	const step = n => f.evaluate(n => RiftDebug.step(n), n || 2), items = () => f.evaluate(() => { const h = RiftDebug.game.hudData.navPick; return h && h.items }), at = () => f.evaluate(() => RiftHUD.navPickAt);
	const hold = async () => { await f.evaluate(() => { window.focus(); document.getElementById('hud').focus() }); await pg.keyboard.down('5'); await step(2) }, let_ = async () => { await pg.keyboard.up('5'); await step(2) };
	const list = {x: 0, y: 200, width: 520, height: 380};
	/* the pixels of a tab's icon on the page: how many are near a colour */
	const near = (row, hex) => f.evaluate(([row, hex]) => { const A = RiftHUD.navPickAt, r = A.rows[row], c = document.getElementById('hud'), k = c.width / c.clientWidth * (RiftHUD.OPT.size || 1), x0 = r.sel ? A.lx : A.lx + 10, d = c.getContext('2d').getImageData((x0 + 8) * k, (r.y - 13) * k, 26 * k, 26 * k).data, v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100 && v.every((w, j) => Math.abs(w - d[i + j]) < 70)) n++; return n }, [row, hex]);
	try {
		/* a sheet of them all, at 1x and 2x */
		if (D0) { const P2 = await pg.context().browser().newPage(); for (const s of [1, 2]) { await P2.setViewportSize({width: 900 * s, height: 470 * s}); await P2.setContent('<body style="margin:0;background:#0b1424"><canvas id=c></canvas>'); await P2.addScriptTag({path: require('path').join(__dirname, '../apps/rudolf-rifthelm/www/navicons.js')});
			await P2.evaluate(s => { const c = document.getElementById('c'); c.width = 900 * s; c.height = 470 * s; const x = c.getContext('2d'); x.scale(s, s); Object.keys(RiftNavIcons.ICONS).forEach((k, i) => { const X = 46 + i % 10 * 88, Y = 30 + Math.floor(i / 10) * 90; RiftNavIcons.draw(x, k, X, Y, '#e8edf6'); RiftNavIcons.draw(x, k, X + 32, Y, '#6cc9e8', {size: 18}); x.fillStyle = '#9fb0cc'; x.font = '11px sans-serif'; x.textAlign = 'center'; x.fillText(k, X + 14, Y + 30) }) }, s); await P2.screenshot({path: D0 + '/sheet-' + s + 'x.png'}) } await P2.close() }
		await f.evaluate(() => { const g = RiftDebug.game; g.wakes = []; g.nav = null; g.tgt = null; window.focus(); RiftDebug.step(3) }); await pg.mouse.move(700, 380);
		await hold(); const a = await items(); await shot('settled', list);
		ok('1. at home every tab has its icon, its group and says what it is', a && a.length > 4 && a.every(x => x.icon && x.icon != 'unknown' && x.group && x.kind) && a.some(x => x.icon == 'halo' && x.group == 'structure' && x.kind == 'Capital port') && a.some(x => x.group == 'body' && / world$|^Gas giant$/.test(x.kind)), a);
		const A = await at(), sel = A.rows.findIndex(r => r.sel), col = {structure: '#6cc9e8', body: '#e8edf6', site: '#b98cff'}[a.find(x => x.name == A.rows[sel].name).group]; ok('2. drawn at the left of the middle tab, in its group\'s colour', await near(sel, col) > 25, [col, await near(sel, col)]); await let_();
		/* a wild system: nothing of its worlds is told until the sweep finds them */
		const w = await f.evaluate(() => { const D = RiftDebug, g = D.game, P = g.star, X = RiftExplore, sees = s => RiftGalaxy.system(s).planets; let best = null;
			for (const r of [8, 15, 25]) { for (const s of RiftGalaxy.starsNear(P.x, P.y, P.z, r)) { if (s.id == P.id || X.isCharted(g.P, s.id) || !RiftTravel.wildAt(s, g.day)) continue; const n = new Set(sees(s).map(p => p.type)).size; if (!best || n > best.n) best = {s, n} } if (best && best.n > 3) break }
			D.go(best.s); D.step(1); return {n: best.n, name: best.s.name, seen: X.seenOf(g.P, best.s.id), types: sees(best.s).map(p => p.type)} });
		await hold(); const b = await items(); await shot('uncharted', list); const bp = b.filter(x => x.icon == 'unknown'), planets = await f.evaluate(() => RiftDebug.navList().filter(x => x.kind == 'planet').length);
		ok('3. a wild system before its sweep: every world a blank planet, all told alike, not charted', w.n > 2 && w.seen == null && bp.length == planets && planets > 2 && bp.every(x => x.kind == 'Planet · not charted' && x.group == 'body'), {w, b});
		ok('4. nothing of a type in their tabs', !b.some(x => x.icon == 'unknown' && new RegExp(w.types.join('|') + '|world|giant', 'i').test(x.kind)) && b.some(x => x.group == 'body' && /star|dwarf|hole/i.test(x.kind)));
		/* the sweep, the list held the while: the icons change where they are */
		await f.evaluate(() => { const D = RiftDebug, g = D.game; g.throttle = 0; for (let i = 0; i < 40 && !RiftExplore.isCharted(g.P, g.star.id); i++) D.step(30, false); D.step(2) }); const c = await items(), sn = await f.evaluate(() => RiftExplore.seenOf(RiftDebug.game.P, RiftDebug.game.star.id)); await shot('charted', list);
		const real = await f.evaluate(() => { const D = RiftDebug, g = D.game; return Object.fromEntries(D.navList().filter(x => x.kind == 'planet').map(x => [RiftExplore.nameOf(g.P, g.star.id, x.name), {type: x.type, seen: RiftExplore.hasSeen(g.P, g.star.id, x.name)}])) });
		const told = c.filter(x => real[x.name]);
		ok('5. the sweep finds them, and each icon changes with the list still up: those found by their type, any beyond its reach still blank', sn != null && told.length == planets && told.some(x => x.icon != 'unknown') && told.every(x => x.icon == (real[x.name].seen ? real[x.name].type : 'unknown')) && c.map(x => x.name).join() == b.map(x => x.name).join(), {sn, told, real}); await let_();
		/* all the rest, given to the list by hand: what a system rarely has together */
		const many = await f.evaluate(() => { const D = RiftDebug, H = RiftHUD, N = RiftNavIcons, c = document.createElement('canvas'); c.id = 'all'; c.width = 1040; c.height = 760; const x = c.getContext('2d'); x.scale(2, 2); x.fillStyle = '#0b1424'; x.fillRect(0, 0, 520, 380);
			const text = (c, s, x, y, o) => { o = o || {}; c.font = (o.weight || 500) + ' ' + (o.size || 13) + 'px ' + (o.mono ? 'monospace' : 'sans-serif'); c.fillStyle = o.col || H.COLORS.text; c.textAlign = o.align || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y) };
			const L = [['halo', 'structure', 'Nyarmos IV Halo', 'Capital port'], ['lantern', 'yours', 'Velis II Lantern', 'Your colony · System port', 1], ['carrier', 'yours', 'Long Reach', 'Your fleet carrier'], ['battle', 'event', 'Battle: Nyarmos – Isharroias', '24 ships'], ['assault', 'event', 'Assault on Velis II', 'Battle'], ['Ocean', 'body', 'Velis II', 'Ocean world'], ['unknown', 'body', 'Velis III', 'Planet · not charted'], ['highwake', 'trace', 'Mule', 'High wake · 1:12'], ['ruins', 'site', 'Ruin field · Velis I', 'Ruin field']].map(([icon, group, name, kind, mine], i) => ({icon, group, name, kind, mine: !!mine, dist: (i * 3 + 1) + '.2 Mm', now: i == 6}));
			const at = RiftNavPick.draw(x, {C: H.COLORS, text, font: 'sans-serif', H: 380, x: 16, w: 330, top: 0, bottom: 380, title: 'NAVIGATION', pos: 4, sel: 4, items: L}); return {n: at.rows.length, url: c.toDataURL()} }); if (D0) require('fs').writeFileSync(D0 + '/all-groups.png', Buffer.from(many.url.split(',')[1], 'base64')); ok('6. all six groups in one list', many.n >= 8, many.n);
		/* the palettes and high contrast */
		const tint = {}; for (const [n, o] of [['rg', {palette: 'rg'}], ['by', {palette: 'by'}], ['contrast', {palette: 'off', contrast: true}]]) { await f.evaluate(o => { RiftHUD.setOptions(Object.assign({palette: 'off', contrast: false}, o)); RiftDebug.step(2) }, o); await hold(); await shot('palette-' + n, list); const A = await at(), i = A.rows.findIndex(r => r.sel), g = (await items()).find(x => x.name == A.rows[i].name).group, hex = await f.evaluate(g => RiftNavIcons.color(RiftHUD.COLORS, g), g); tint[n] = [g, hex, await near(i, hex)]; await let_() }
		ok('7. the colour-blind palettes and the high-contrast HUD carry over', Object.values(tint).every(t => t[2] > 15), tint);
		/* a small window, the smallest HUD, and another language */
		await f.evaluate(() => { const g = RiftDebug.game; g.settings.lang = 'de'; RiftI18n.setLang('de'); RiftHUD.setOptions({palette: 'off', contrast: false, size: 0.75}); RiftDebug.step(2) }); await pg.setViewportSize({width: 640, height: 480}); await step(3); await hold(); const s1 = {at: await at(), k: (await items()).map(x => x.kind)}; await shot('small-de');
		ok('8. a small window, the smallest HUD, German: on the screen, in that language', s1.at && s1.at.y0 >= 0 && s1.at.y1 * 0.75 <= 480 && (s1.at.lx + s1.at.w) * 0.75 <= 640 && s1.k.some(x => /Welt|riese/.test(x)), s1); await let_();
		ok('9. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
