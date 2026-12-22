/* Measured, not built (docs/plan-rifthelm-perf.md, Part 9): the halls' culling, in Chromium (Playwright).
   Part 5 merged the halls' fixed scenery into 42 m pieces, so whole pieces were drawn where only a corner of them was on
   the screen. Part 9 makes the pieces smaller (fp-hallview.js PIECE) while near or far is still chosen by the 42 m area
   each lies in (AREA), so the picture stays the same and what is off the screen is left out.
   - In a team deathmatch, from the bench's three views (the player's own view turned a third of the way round each time):
     a frame captured from the live game is drawn again with the halls made in pieces of 42 m (Part 5's), 21, 14, 10.5
     and 7 m, each against the 42 m one, pixel for pixel; and the game's own pieces (the frame as the game drew it).
   - For each size: the points and draws of the frame, and its time (drawn and read back, so finished; interleaved, the
     median of several rounds).
   - The game's own pieces: the size chosen, every piece with its far version, each in its 42 m area.
   - Measured, not built: near or far chosen by each smaller piece itself (RiftFpHallView.debug.farBy 'piece'), which
     draws fewer points but changes the picture; the pixels that differ and its points are printed.
   - The 2D-canvas fallback draws the halls in the game's own pieces.
     node tests/rifthelm_hallcull_browser_t.js [PORT] [results.json]
   CHROME=/path/to/chromium runs it on a graphics chip, in a window (as the bench does). Default port 8955. */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8955), OUT = process.argv[3] || null, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhhall-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZE = {width: 1280, height: 720}, ROUNDS = +(process.env.ROUNDS || 9), SIZES = [42, 21, 14, 10.5, 7];
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});
 else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=m.data;reply({})}else reply({})});
window.go=s=>{document.getElementById('A').src=s};</script>`);
const errs = [];
/* in the battle's page: the halls made again in each size (their meshes' ids marked with it); then, for a view, the next
   live frame captured and drawn again with each size's hall items in place of the game's own */
const PAGE_JS = `window.__hallSizes = sizes => { const B = FpBattle, V = B.V; window.__H = {}; for (const s of sizes) window.__H[s] = RiftFpView.hallMeshes(V, B.R, s); return sizes.map(s => window.__H[s].hall.length) };
window.__hallView = (rounds, sizes) => new Promise(res => { const B = FpBattle, R = B.R, V = B.V, fr = R.frame, cv = document.getElementById('fpGL'), gl = cv.getContext('webgl2'), Hv = RiftFpHallView;
	R.frame = function (F0) { R.frame = fr; const r = fr.apply(R, arguments); let restore = () => {}; try {
		const C = V.C, Wd = gl.drawingBufferWidth, Hd = gl.drawingBufferHeight, px = new Uint8Array(4);
		let draws = 0, points = 0; const D = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'], keep = D.map(k => gl[k]); restore = () => D.forEach((k, i) => { gl[k] = keep[i] });
		D.forEach((k, i) => { const f = keep[i], el = /Elements/.test(k), inst = /Instanced/.test(k); gl[k] = function () { draws++; points += (el ? arguments[1] : arguments[2]) * (inst ? arguments[el ? 4 : 3] : 1); return f.apply(gl, arguments) } });
		const first = F0.items.findIndex(i => /^hall:/.test(i.id)), rest = F0.items.filter(i => !/^hall:/.test(i.id));
		const withHall = (H, farBy) => { const own = Hv.debug.farBy; Hv.debug.farBy = farBy; const h = []; RiftFpView.hallItems(V, C, h, H); Hv.debug.farBy = own; const items = rest.slice(); items.splice(first < 0 ? items.length : first, 0, ...h); return Object.assign({}, F0, {items}) };
		const Gs = {own: F0}; for (const s of sizes) Gs[s] = withHall(window.__H[s]); Gs.byPiece = withHall(window.__H[sizes[sizes.length - 2]], 'piece');
		const shot = G => { draws = 0; points = 0; fr.call(R, G); const n = {draws, points}, b = new Uint8Array(Wd * Hd * 4); gl.readPixels(0, 0, Wd, Hd, gl.RGBA, gl.UNSIGNED_BYTE, b); n.px = b; n.hall = G.items.filter(i => /^hall:/.test(i.id)).length; n.far = G.items.filter(i => /^hall:.*:far$/.test(i.id)).length; return n };
		const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] != b[i] || a[i + 1] != b[i + 1] || a[i + 2] != b[i + 2]) n++; return n };
		const S = {}; for (const k in Gs) S[k] = shot(Gs[k]); const base = S[sizes[0]];
		const done = () => { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) }, T = {}; for (const k in Gs) T[k] = [];
		for (let q = 0; q < rounds; q++) for (const k in Gs) { done(); const a = performance.now(); fr.call(R, Gs[k]); done(); T[k].push(performance.now() - a) }
		restore();
		const med = t => { const s = t.slice().sort((a, b) => a - b); return Math.round(s[s.length >> 1] * 100) / 100 };
		const out = {}; for (const k in Gs) out[k] = {diff: diff(base.px, S[k].px), draws: S[k].draws, points: S[k].points, hall: S[k].hall, far: S[k].far, ms: med(T[k])};
		let lit = 0; for (let i = 0; i < base.px.length; i += 4) if (base.px[i] + base.px[i + 1] + base.px[i + 2] > 30) lit++;
		fr.call(R, F0); res({size: [Wd, Hd], err: gl.getError(), lit, out});
	} catch (e) { restore(); res({err: String(e.stack || e)}) } return r } });`;
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const chip = process.env.CHROME;
	const br = await chromium.launch(chip ? {executablePath: chip, headless: false, args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']} : {args: ['--autoplay-policy=no-user-gesture-required']});
	const views = [];
	try {
		const ctx = await br.newContext({viewport: SIZE, deviceScaleFactor: 1});
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock|refused for the test|WebSocket connection/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 400); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		/* team deathmatch, as the bench comes to it */
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast&gpu'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => Object.assign(FpDebug.game.fs.graphics, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}));
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer'));
		await f.evaluate(() => { const all = [...document.querySelectorAll('.fp-offer')], o = all.find(b => /skirmish|deathmatch/i.test(b.textContent)); (o || all[0]).click() });
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.me.state == 'alive' && !document.getElementById('fpBattle').hidden && !FpBattle.g.paused);
		if (!f) throw new Error('no battle');
		await f.evaluate(PAGE_JS);
		const own = await f.evaluate(() => { const V = FpBattle.V, Hv = RiftFpHallView; return {piece: Hv.PIECE, area: Hv.AREA, hall: V.hall.length, far: V.hall.filter(p => V.hallFar[p.id]).length, inArea: V.hall.every(p => p.area && Math.floor(p.c[0] / Hv.AREA) == p.area.i && Math.floor(p.c[2] / Hv.AREA) == p.area.j && p.r <= p.area.r + 1e-6), place: V.F.id} });
		const counts = await f.evaluate(s => window.__hallSizes(s), SIZES);
		await f.evaluate(() => { window.__yaw0 = FpBattle.cam.yaw }); await sleep(1500);
		for (let k = 0; k < 3; k++) {
			await f.evaluate(k => { FpBattle.cam.yaw = window.__yaw0 + k * 2.0944; FpBattle.g.yaw = FpBattle.cam.yaw }, k); await sleep(700);
			const r = await f.evaluate(([n, s]) => window.__hallView(n, s), [ROUNDS, SIZES]).catch(e => ({err: String(e)})); r.view = k; views.push(r) }
		/* the 2D-canvas fallback: the halls in the game's own pieces, on a renderer of its own */
		const c2 = await f.evaluate(() => { try { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const R2 = RiftRender.create(cv, {canvas2d: true}), V = FpBattle.V;
			const H = RiftFpView.hallMeshes(V, R2, 0), items = []; RiftFpView.hallItems(V, V.C, items, H); R2.frame({items, cam: {p: V.C.p, q: V.C.q}, fov: V.C.fov, glows: [], lamps: [], near: 0.12});
			const d = cv.getContext('2d').getImageData(0, 0, 320, 180).data; let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 30) lit++; return {kind: R2.kind, items: items.length, lit} } catch (e) { return {err: String(e.stack || e)} } });

		console.log('  the halls (' + own.place + '): the game\'s own pieces ' + own.piece + ' m, ' + own.hall + ' meshes; made in each size: ' + SIZES.map((s, i) => s + ' m ' + counts[i]).join(', '));
		console.log('  ' + 'view'.padEnd(6) + 'pieces'.padEnd(9) + 'frame'.padStart(10) + 'points'.padStart(10) + 'draws'.padStart(7) + 'halls'.padStart(7) + 'far'.padStart(6) + '  pixels differing from 42 m');
		for (const v of views) if (v.out) for (const k of Object.keys(v.out)) { const o = v.out[k]; console.log('  ' + String(v.view).padEnd(6) + (k == 'own' ? 'game' : k == 'byPiece' ? SIZES[SIZES.length - 2] + '*' : k).padEnd(9) + (o.ms + ' ms').padStart(10) + (Math.round(o.points / 1000) + 'k').padStart(10) + String(o.draws).padStart(7) + String(o.hall).padStart(7) + String(o.far).padStart(6) + '  ' + o.diff) }
		console.log('  (* near or far chosen by each piece itself: measured, not built)');
		const good = views.length == 3 && views.every(v => !v.err && v.err !== undefined && v.size[0] == SIZE.width && v.lit > 1000);
		ok('1. three views of team deathmatch drawn and read back at the fixed size', good, views.map(v => v.err || {lit: v.lit, size: v.size}));
		ok('2. every size of piece (' + SIZES.slice(1).join(', ') + ' m) draws the same picture as Part 5\'s 42 m pieces, pixel for pixel, in every view',
			good && views.every(v => SIZES.every(s => v.out[s].diff === 0)), views.map(v => v.out && SIZES.map(s => v.out[s].diff)));
		ok('3. the game\'s own frame (pieces of ' + own.piece + ' m) is the same picture as with 42 m pieces, in every view', good && views.every(v => v.out.own.diff === 0), views.map(v => v.out && v.out.own.diff));
		const pts = k => views.reduce((a, v) => a + (v.out ? v.out[k].points : 0), 0), ms = k => views.reduce((a, v) => a + (v.out ? v.out[k].ms : 0), 0);
		ok('4. the game\'s own pieces draw fewer points than 42 m ones (' + Math.round(pts('own') / 3000) + 'k against ' + Math.round(pts(42) / 3000) + 'k a frame), and fewer halls are drawn where they are smaller',
			good && pts('own') < pts(42) * 0.9 && SIZES.slice(1).every((s, i) => pts(s) <= pts(SIZES[i]) + 1000), SIZES.map(s => pts(s)));
		ok('5. the game\'s own pieces: ' + own.piece + ' m (a divisor of the ' + own.area + ' m areas), every one with its far version and within its area',
			own.area == 42 && Number.isInteger(own.area / own.piece) && own.piece < 42 && own.far >= own.hall - 2 && own.inArea, own);
		ok('6. near or far by each piece itself (not built) changes the picture: measured (' + views.map(v => v.out && v.out.byPiece.diff).join(', ') + ' pixels; ' + Math.round(pts('byPiece') / 3000) + 'k points)', good && views.some(v => v.out.byPiece.diff > 0), views.map(v => v.out && v.out.byPiece));
		ok('7. the 2D-canvas fallback draws the halls in the game\'s own pieces (' + c2.items + ' items, ' + c2.lit + ' lit pixels)', c2.kind == 'canvas' && !c2.err && c2.items > 0 && c2.lit > 0, c2);
		console.log('  frame time, the three views together: ' + SIZES.map(s => s + ' m ' + Math.round(ms(s))).join(', ') + ', game ' + Math.round(ms('own')) + ' ms');
		if (OUT) { fs.writeFileSync(OUT, JSON.stringify({when: new Date().toISOString(), size: SIZE, rounds: ROUNDS, chrome: chip || 'playwright', own, counts, views}, null, 1)); console.log('  written: ' + OUT) }
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)); if (errs.length) console.log('  page errors: ' + JSON.stringify(errs.slice(0, 5))) }
	await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
