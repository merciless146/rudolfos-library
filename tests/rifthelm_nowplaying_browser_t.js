/* Rifthelm: "Now Playing:" (the owner, 2026-12-26), in Chromium (Playwright): as a piece of music begins a small alert at the
   bottom of the screen names it in white with who it is by, smaller and grey, under it; it rises from the screen's edge, a
   progress bar's wireframe point (orange in Combat mode, blue in Analysis) goes left to right, and at its end it goes back down;
   it is clear of the scanner and the target's panel; a long name (a sample's, "(Remix)") takes two lines; no errors.
     node tests/rifthelm_nowplaying_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8987)), {pg, f, errs} = G, dir = process.argv[3];
	try {
		const at = (age, mode, name, artist) => f.evaluate(([age, mode, name, artist]) => { const D = RiftDebug; if (mode) D.game.mode = mode; D.nowPlaying(name || 'Long Way Home', artist || 'Rifthelm', age); D.step(1); const h = D.game.hudData; return {now: RiftHUD.nowAt, data: h.nowPlaying, W: innerWidth, H: innerHeight, target: !!h.target, NOW: RiftHUD.NOW, C: RiftHUD.COLORS} }, [age, mode, name, artist]);
		const none = await f.evaluate(() => { const D = RiftDebug; D.nowPlaying(null); D.step(1); return {now: RiftHUD.nowAt, data: D.game.hudData.nowPlaying} });
		ok('1. with no piece just begun there is no alert', none.now == null && none.data == null, none);
		const a = await at(0.1, 'combat'), b = await at(3.95, 'combat'); if (dir) await pg.screenshot({path: dir + '/1-now-playing.png'});
		const c = await at(6, 'analysis'), N = b.NOW, d = await at(N.wipe + N.show + N.wipe * 0.7, 'combat'), e = await at(N.wipe * 2 + N.show + 0.1, 'combat');
		ok('2. it rises from below the screen\'s edge as it starts, and rests at the bottom', a.now && a.now.up < 0.5 && a.now.y > a.now.rest + a.now.h * 0.5 && b.now.up == 1 && b.now.y == b.now.rest && b.now.rest + b.now.h <= b.H - 8 && b.now.rest > b.H * 0.75, {a: a.now, b: b.now});
		ok('3. the name and who it is by are handed to the HUD', b.data && b.data.name == 'Long Way Home' && b.data.artist == 'Rifthelm', b.data);
		ok('4. the progress bar\'s point goes left to right: at the left as it starts, half-way in the middle of its time, further on later', a.now.prog == 0 && Math.abs(b.now.prog - 0.5) < 0.01 && c.now.prog > b.now.prog && c.now.point.x > b.now.point.x && b.now.point.x > a.now.point.x && Math.abs(b.now.point.x - (b.now.x + b.now.w / 2)) < 2, {a: a.now.prog, b: b.now.prog, c: c.now.prog});
		ok('5. the point is orange in Combat mode and blue in Analysis mode', b.now.point.col == b.C.amber && c.now.point.col == b.C.cyan, [b.now.point.col, c.now.point.col]);
		ok('6. at the end of the bar it goes back down, and then is gone', d.now && d.now.prog == 1 && d.now.up < 0.5 && d.now.y > d.now.rest && e.now == null, {d: d.now, e: e.now});
		ok('7. clear of the scanner (to its left) and of the target\'s panel (to its right)', b.target && b.now.wide && b.now.x > b.W / 2 + 150 && b.now.x + b.now.w <= b.W - 16 - 280 - 16 + 1, b.now);
		const L = await at(4, 'combat', 'A Friend\'s Sample With A Long Name (Remix)', 'Original Artist'); if (dir) await pg.screenshot({path: dir + '/2-remix.png'});
		ok('8. a long name takes two lines in the same place, the box taller', L.now.lines == 2 && L.now.wide && L.now.h > b.now.h && L.now.x + L.now.w <= L.W - 16 - 280 - 16 + 1 && L.now.x > L.W / 2 + 150, L.now);
		ok('9. no errors', errs.length == 0, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
