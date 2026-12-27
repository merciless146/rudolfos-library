/* The map's list of the black holes within reach (docs/plan-rifthelm-drydock-sectors.md, Part 10; map.js holesPanel), in Chromium
   (Playwright): no button without the phaser; with it the Holes button opens the list of those within 60 pc, each with how far,
   how it is reached and where it leads; a row picks its black hole on the map and Route plots to it (jumps in the galaxy, a
   phase lane from a black hole of the Rift); the keys step through it; the words in Japanese; a phone's width; no errors.
     node tests/rifthelm_holes_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8642)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	const fr = await (await pg.$('#f')).boundingBox();
	const drawn = async fn => f.evaluate(async fn => { const P = CanvasRenderingContext2D.prototype, was = P.fillText, got = []; P.fillText = function (t) { got.push(String(t)); return was.apply(this, arguments) }; try { await (0, eval)(fn)() } finally { P.fillText = was } return got }, fn);
	const btn = () => f.evaluate(() => { const D = RiftDebug; D.step(1); const b = D.map.buttons.find(x => x.act == 'holes'); return b ? {label: b.label, x: b.x + b.w / 2, y: b.y + b.h / 2, r: b.x + b.w, l: b.x} : null });
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, Gx = RiftGalaxy; let pair = null;
			for (const c of [[20, 5, 0], [-40, 30, 5], [30, -30, 0], [60, 10, 0]]) { const L = Gx.starsNear(c[0], c[1], c[2], 14).filter(s => s.kind == 'black hole' && Gx.inRift(s)); for (let i = 0; i < L.length && !pair; i++) for (let j = i + 1; j < L.length && !pair; j++) { if (T.phaseLane(Gx.riftOf(L[i]), Gx.riftOf(L[j])).ok) pair = [L[i], L[j]] } if (pair) break }
			window.H1 = pair[0]; window.R1 = Gx.riftOf(pair[0]); window.FAR = Gx.starsNear(150, 20, 10, 8).find(s => s.kind == 'star');
			D.useShip('seeker'); g.fuelU = D.ship.cells; D.ship.phaser = false; D.arriveBy(FAR); g.cruise.on = false; D.step(2); T.lanes(); D.map.ready = true; D.openMap(); D.step(1);
			return {acts: D.map.buttons.map(b => b.act).join(), phaser: D.map.phaser} });
		ok('1. without a dimensional phaser the star map has no Holes button, and the keys that step the list say nothing of it', !A.phaser && !/holes/.test(A.acts) && /grid/.test(A.acts), A);
		await f.evaluate(() => { const D = RiftDebug; D.closeMap(); D.ship.phaser = true; D.openMap(); D.step(1) });
		const b1 = await btn(), before = await drawn('async () => { RiftDebug.step(1) }');
		ok('2. with the phaser there is a Holes button beside Grid; nothing of the list is drawn until it is pressed', b1 && b1.label == 'Holes' && !before.includes('Black holes within reach'), [b1, before.slice(0, 8)]);
		await pg.mouse.click(fr.x + b1.x, fr.y + b1.y); await sleep(200);
		const t1 = await drawn('async () => { RiftDebug.step(1) }');
		const L1 = await f.evaluate(() => { const D = RiftDebug, T = RiftTravel, L = T.holesNear(D.game.star); return {open: D.map.holes, rows: D.map.holeRows, want: L.map(e => ({name: RiftSectors.label(e.star), d: e.d, to: RiftSectors.label(T.across(e.star)), jumps: Math.max(1, Math.ceil(e.d / D.map.range - 1e-9))})), here: D.game.star.name, range: D.map.range, shown: RiftSectors.label(D.game.star)} });
		await shot('holes-list');
		ok('3. pressed: the list is headed "Black holes within reach" and "Within 60 pc of" the system the ship is in (by the name the game shows it by)', L1.open && t1.includes('Black holes within reach') && t1.some(t => t.startsWith('Within 60 pc of ' + L1.shown)) && !t1.some(t => t.includes(L1.here) && L1.here != L1.shown), [t1.filter(t => /Within|Black/.test(t)), L1.here, L1.shown]);
		ok('4. it lists the black holes within 60 pc, the nearest first: each with its name, how far it is, how many jumps of this ship\'s that is about, and the star of the Rift its wormhole leads to', L1.rows.length == L1.want.length && L1.rows.length >= 2 && L1.rows.every((r, i) => r.name == L1.want[i].name && Math.abs(r.d - L1.want[i].d) < 1e-9 && r.to == L1.want[i].to && r.how == (L1.want[i].jumps == 1 ? '1 jump' : 'about ' + L1.want[i].jumps + ' jumps') && t1.includes(r.d.toFixed(1) + ' pc · ' + r.how) && t1.includes('leads into the Rift, to ' + r.to)), [L1.rows, L1.want]);
		/* a row picks its black hole */
		const r1 = L1.rows[1]; await pg.mouse.click(fr.x + r1.x, fr.y + r1.y); await sleep(200);
		const S1 = await f.evaluate(() => { const D = RiftDebug; D.step(1); const s = D.map.sel; return {id: s && s.id, kind: s && s.kind, card: D.map.info && D.map.info.planets, D: D.map.D, d: RiftTravel.dist([s.x, s.y, s.z], [D.game.star.x, D.game.star.y, D.game.star.z])} });
		ok('5. a row pressed picks that black hole on the map, its card saying where the wormhole leads, the view wide enough for it and the ship', S1.id == r1.id && S1.kind == 'black hole' && /^A black hole: a wormhole into the Rift, to /.test(S1.card) && S1.D >= S1.d * 2 && S1.D <= S1.d * 3, S1);
		const R1 = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.msgs.length = 0; D.mapAct('route'); return {route: g.route && {ok: g.route.ok, to: g.route.to, jumps: g.route.jumps}, said: g.msgs.map(m => m.text).pop()} });
		ok('6. Route then plots to it as to any star picked: by jumps, here in the galaxy', R1.route && R1.route.ok && R1.route.to == r1.id && R1.route.jumps >= 1 && /^Route to /.test(R1.said), R1);
		/* the keys: E and Q step through the list */
		const selId = () => f.evaluate(() => RiftDebug.map.sel ? RiftDebug.map.sel.id : null);
		await f.evaluate(() => { const D = RiftDebug; document.getElementById('hud').focus(); D.map.sel = null; D.game.frozen = false });   /* (the game's own frames take the keys) */
		const K = []; for (const k of ['e', 'e', 'q']) { const was = await selId(); await pg.keyboard.press(k, {delay: 60}); await f.waitForFunction(w => (RiftDebug.map.sel ? RiftDebug.map.sel.id : null) !== w, was, {timeout: 8000}).catch(() => null); K.push(await selId()) }
		await f.evaluate(() => { RiftDebug.game.frozen = true });
		const Kq = await f.evaluate(() => { const D = RiftDebug; D.map.sel = null; D.map.stepHole(-1); return D.map.sel.id });
		ok('7. with none picked E picks the first black hole of the list, E again the next, Q the one before; Q with none picked, the last', K[0] == L1.rows[0].id && K[1] == L1.rows[1].id && K[2] == K[0] && Kq == L1.rows[L1.rows.length - 1].id, [K, L1.rows.map(r => r.id)]);
		/* in the Rift, at a black hole: phase lanes */
		const P = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel; D.closeMap(); D.arriveBy(R1); g.cruise.on = false; D.step(2); D.openMap(); D.map.holes = true; D.map.sel = null; D.step(1);
			const L = T.holesNear(g.star); return {rift: !!g.star.rift, hole: T.isHole(g.star), shown: L.map(e => RiftSectors.label(T.across(e.star))), rows: D.map.holeRows, want: L.map(e => [RiftSectors.label(e.star), e.phase]), more: !!L.more} });
		const t2 = await drawn('async () => { RiftDebug.step(1) }'); await shot('holes-rift');
		ok('8. at a black hole of the Rift every one listed is "one phase" away and leads home; where more than ten lie within reach the heading says these are the nearest', P.rift && P.hole && P.rows.length == P.want.length && P.rows.length >= 1 && P.rows.every((r, i) => r.name == P.want[i][0] && P.want[i][1] && r.how == 'one phase' && r.to == P.shown[i] && /^[A-Z][a-z]+ Sector \d{4}-\d{4}-\d{4}$|^[A-Z][a-z]+$/.test(r.to) && t2.includes('leads home, to ' + P.shown[i])) && (!P.more || t2.some(t => /· the nearest \d+$/.test(t))), [P, t2.filter(t => /nearest|Within/.test(t))]);
		const r2 = P.rows[P.rows.length - 1]; await pg.mouse.click(fr.x + r2.x, fr.y + r2.y); await sleep(200);
		const R2 = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(1); g.msgs.length = 0; g.route = null; D.mapAct('route'); return {sel: D.map.sel && D.map.sel.id, route: g.route && {by: g.route.by, kind: g.route.legs[0].kind, fuel: g.route.fuel, to: g.route.to}, said: g.msgs.map(m => m.text).pop()} });
		ok('9. a row there picked and Route pressed plots the phase lane to it: one phase, no fuel', R2.sel == r2.id && R2.route && R2.route.by == 'phase' && R2.route.kind == 'phase' && R2.route.fuel == 0 && R2.route.to == r2.id && /^Phase lane to /.test(R2.said), R2);
		/* Japanese */
		const J = await drawn('async () => { const D = RiftDebug; D.game.settings.lang = "ja"; D.applySettings("lang"); D.step(1) }'), jb = await btn(), jto = r2.to.replace(' Sector ', ' セクター ');
		await shot('holes-ja');
		ok('10. in Japanese the button, the heading and the rows are in Japanese, the names as they are', jb.label == 'BH一覧' && J.includes('到達できるブラックホール') && J.some(t => t.endsWith('位相1回')) && J.includes('故郷の銀河へ：' + jto) && !J.some(t => /Black holes within|one phase|leads home/.test(t)), [jb, J.filter(t => /到達|位相|故郷|Black|phase/.test(t)).slice(0, 6)]);
		await f.evaluate(() => { const D = RiftDebug; D.game.settings.lang = 'en'; D.applySettings('lang'); D.step(1) });
		/* a phone's width: the buttons and the list stay on the screen, the list clear of the card below */
		await pg.setViewportSize({width: 390, height: 844}); await sleep(500);
		const Ph = await f.evaluate(() => { const D = RiftDebug; D.step(2); const bs = D.map.buttons.filter(b => ['close', 'home', 'route', 'grid', 'holes', 'out', 'in'].includes(b.act)), rows = D.map.buttons.filter(b => b.hole), w = innerWidth, h = innerHeight; return {n: bs.length, in: bs.every(b => b.x >= 0 && b.x + b.w <= w), apart: bs.every((b, i) => !i || b.x >= bs[i - 1].x + bs[i - 1].w), rows: rows.length, rin: rows.every(b => b.x >= 0 && b.x + b.w <= w && b.y + b.h < h - 300), w, h} });
		await shot('holes-phone');
		ok('11. on a phone\'s screen the seven buttons stand side by side on the screen, and the list\'s rows above the star\'s card', Ph.n == 7 && Ph.in && Ph.apart && Ph.rows >= 1 && Ph.rin, Ph);
		ok('12. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
