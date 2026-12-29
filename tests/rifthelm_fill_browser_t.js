/* Rifthelm 0.9.72, Flashpoint 0.26.1: what fills the screen (docs/plan-rifthelm-perf.md, Part 8), in Chromium
   (Playwright). render.js's F.debugOff switches (for measuring only) leave out one piece of a frame at a time: the clear,
   the sky (stars), the glows, the sprites, the solid items, the faded items, the running lights, the sharpening/upscale
   pass and the multisampled frame with its resolve.
   - render.js alone: each switch takes its own piece out of the picture and nothing else breaks; every switch false is
     the same picture, pixel for pixel, as no switches at all; the multisampled frame's switch where the browser has one;
     the 2D-canvas fallback still draws with the switches given (it has none of its own).
   - The bench's five scenes (Rifthelm by the station, an assault, over a surface; Flashpoint's king of the hill and team
     deathmatch), from the bench's first view: a frame captured from the live game, drawn again with every switch false
     and with none, the same picture pixel for pixel; then each piece's share of the frame's time: the frame drawn (and
     read back, so the drawing is finished) with every piece in, and with each piece left out in turn, interleaved,
     the median of several rounds.
     node tests/rifthelm_fill_browser_t.js [PORT] [results.json]
   On a computer with a graphics chip, CHROME=/path/to/chromium runs it there, in a window (as the bench does).
   Default port 8953. */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8953), OUT = process.argv[3] || null, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhfill-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZE = {width: 1280, height: 720}, ROUNDS = +(process.env.ROUNDS || 15);
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});
 else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=m.data;reply({})}else reply({})});
window.go=s=>{document.getElementById('A').src=s};</script>`);
/* render.js alone: one of each piece (stars, a glow, a sprite, two solid boxes, a faded box, a lamp), on a WebGL canvas
   drawn through the sharpening pass (F.sharpen), on one with antialiasing on (the multisampled frame), and on the 2D
   fallback */
fs.writeFileSync(path.join(W, 'www/fill.html'), `<!doctype html><canvas id=a width=240 height=160></canvas><canvas id=b width=240 height=160></canvas><canvas id=c width=240 height=160></canvas>
<script src="render.js"></script><script>
const box = (s, col) => { const p = [], n = [], c = []; const F = [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
 for (const [nn, a, b] of F) { const o = nn.map(v => v * s), q = [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]; for (const [u, v] of q) { p.push(o[0] + (a[0] * u + b[0] * v) * s, o[1] + (a[1] * u + b[1] * v) * s, o[2] + (a[2] * u + b[2] * v) * s); n.push(...nn); c.push(...col, 0) } } return {p, n, c} };
const I3 = [1,0,0, 0,1,0, 0,0,1], stars = []; for (let i = 0; i < 400; i++) { const z = 0.6 + 0.4 * ((i * 37) % 100) / 100, a = i * 2.39996, r = Math.sqrt(1 - z * z); stars.push(r * Math.cos(a), r * Math.sin(a), z, 1, 1, 1, 2.5) }
const scene = {cam: {p: [0, 0, 0], q: [0, 0, 0, 1]}, fov: 70,
 items: [{id: 'big', pos: [-1.6, -0.4, 8], rot: [0.8, 0, -0.6, 0, 1, 0, 0.6, 0, 0.8], light: [0.3, 0.8, -0.5]}, {id: 'small', pos: [1.2, 0.5, 6], rot: I3, light: [0.3, 0.8, -0.5]},
  {id: 'small', pos: [2.2, -1.2, 7], rot: I3, light: [0.3, 0.8, -0.5], fade: [0.4, 0.4]},
  {id: 'ball', pos: [3.2, 2.6, 30], rot: I3, light: [0.3, 0.8, -0.5], sprite: {radius: 1.2, col: [0.4, 0.6, 0.9]}}],
 glows: [{pos: [2, 1.8, 20], radius: 1, col: [1, 0.7, 0.4], alpha: 0.9, scale: 4}],
 lamps: [{pos: [0.6, -0.8, 5], radius: 0.25, col: [1, 0.3, 0.2], alpha: 1}]};
const make = (id, o) => { const R = RiftRender.create(document.getElementById(id), o); R.upload('big', box(1.3, [0.8, 0.3, 0.2])); R.upload('small', box(0.5, [0.2, 0.7, 0.9])); R.setSky(stars); return R };
const Ra = make('a', {antialias: 'off'}), Rb = make('b', {antialias: 'on'}), Rc = make('c', {canvas2d: true});
/* a frame drawn and read back: its pixels' hash, and how many pixels differ from another's */
window.fillShot = (which, extra) => { try { const R = which == 'b' ? Rb : which == 'c' ? Rc : Ra, cv = document.getElementById(which);
  R.frame(Object.assign({}, scene, which == 'c' ? {} : {sharpen: 0.5}, extra || {}));
  let d; if (R.kind == 'webgl') { const gl = cv.getContext('webgl2'); d = new Uint8Array(cv.width * cv.height * 4); gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, d); const e = gl.getError(); if (e) return {err: 'gl error ' + e} }
  else d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 30) lit++;
  return {kind: R.kind, aa: R.antialias, lit, px: Array.from(d)} } catch (e) { return {err: String(e.stack || e)} } };
</script>`);
const errs = [];
/* in the game's page: hook R.frame once; the next live frame's F is drawn again under each set of switches */
const PAGE_JS = `window.__fill = (R, glId, rounds) => new Promise(res => { const fr = R.frame, cv = document.getElementById(glId), gl = cv.getContext('webgl2');
	R.frame = function (F) { R.frame = fr; const r = fr.apply(R, arguments); try {
		const Wd = cv.width, Hd = cv.height, px = new Uint8Array(4);
		const shot = G => { fr.call(R, G); const b = new Uint8Array(Wd * Hd * 4); gl.readPixels(0, 0, Wd, Hd, gl.RGBA, gl.UNSIGNED_BYTE, b); return b };
		const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] != b[i] || a[i + 1] != b[i + 1] || a[i + 2] != b[i + 2]) n++; return n };
		const plain = shot(F), again = shot(F), allFalse = shot(Object.assign({}, F, {debugOff: {clear: false, sky: false, glows: false, sprites: false, solids: false, faded: false, lamps: false, upscale: false, msaa: false}}));
		const pieces = ['clear', 'sky', 'glows', 'sprites', 'solids', 'faded', 'lamps', 'upscale', 'msaa'];
		const Gs = [F].concat(pieces.map(k => Object.assign({}, F, {debugOff: {[k]: true}}))), T = Gs.map(() => []);
		/* (finished: gl.finish, then a pixel read back, so every frame the drawing used is done, not only the canvas's) */
		const done = () => { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) };
		for (const G of Gs) { fr.call(R, G); done() }
		for (let k = 0; k < rounds; k++) Gs.forEach((G, i) => { done(); const a = performance.now(); fr.call(R, G); done(); T[i].push(performance.now() - a) });
		const med = t => { const s = t.slice().sort((a, b) => a - b); return Math.round(s[s.length >> 1] * 100) / 100 };
		const all = med(T[0]), share = {}, ms = {};
		pieces.forEach((k, i) => { ms[k] = med(T[i + 1]); share[k] = Math.round(Math.max(0, all - ms[k]) / all * 1000) / 10 });
		const items = F.items.filter(it => !it.sprite && !it.fade).length;
		fr.call(R, F);
		res({size: [Wd, Hd], all, ms, share, same: diff(plain, allFalse), steady: diff(plain, again), err: gl.getError(), aa: !!R.antialias, software: !!R.software,
			used: {sky: true, glows: (F.glows || []).length, sprites: F.items.filter(it => it.sprite).length, solids: items, faded: F.items.filter(it => it.fade).length, lamps: (F.lamps || []).length, upscale: !!(F.scale > 0 && F.scale != 1 || F.sharpen > 0)}});
	} catch (e) { res({err: String(e.stack || e)}) } return r } });`;
const results = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const chip = process.env.CHROME;
	const br = await chromium.launch(chip ? {executablePath: chip, headless: false, args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']} : {args: ['--autoplay-policy=no-user-gesture-required']});
	try {
		const ctx = await br.newContext({viewport: SIZE, deviceScaleFactor: 1});
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/focus-without-user-activation|pointer ?lock|refused for the test|WebSocket connection/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));

		/* ---------- render.js alone ---------- */
		await pg.goto(`http://127.0.0.1:${PORT}/www/fill.html`);
		const alone = await pg.evaluate(() => {
			const diff = (a, b) => { if (!a.px || !b.px) return -1; let n = 0; for (let i = 0; i < a.px.length; i += 4) if (a.px[i] != b.px[i] || a.px[i + 1] != b.px[i + 1] || a.px[i + 2] != b.px[i + 2]) n++; return n };
			const out = {}, base = fillShot('a'), keys = ['sky', 'glows', 'sprites', 'solids', 'faded', 'lamps', 'upscale'];
			out.base = {lit: base.lit, err: base.err}; out.allFalse = diff(base, fillShot('a', {debugOff: {sky: false, glows: false, sprites: false, solids: false, faded: false, lamps: false, upscale: false, clear: false, msaa: false}}));
			out.off = {}; for (const k of keys) { const s = fillShot('a', {debugOff: {[k]: true}}); out.off[k] = s.err || diff(base, s) }
			/* the clear left out: drawn over the frame before, its depth kept, so the same items fail the depth test */
			fillShot('a'); const nc = fillShot('a', {debugOff: {clear: true}}); out.off.clear = nc.err || diff(base, nc);
			const mb = fillShot('b'), mo = fillShot('b', {debugOff: {msaa: true}}); out.msaa = {aa: mb.aa, err: mb.err || mo.err, diff: diff(mb, mo), lit: mo.lit, again: diff(mb, fillShot('b'))};
			const c0 = fillShot('c'), c1 = fillShot('c', {debugOff: {sky: true, solids: true}}); out.c2d = {kind: c0.kind, err: c0.err || c1.err, lit: c0.lit, same: diff(c0, c1)};
			return out });
		const offOk = Object.entries(alone.off).every(([k, v]) => typeof v == 'number' && v > 0);
		ok('1. render.js alone: every switch false is the same picture as none (' + alone.allFalse + ' pixels differ), and each switch takes its piece out (' + Object.entries(alone.off).map(([k, v]) => k + ' ' + v).join(', ') + ' pixels)',
			!alone.base.err && alone.base.lit > 0 && alone.allFalse === 0 && offOk, alone);
		ok('2. the multisampled frame\'s switch: ' + (alone.msaa.aa ? 'drawn without it, ' + alone.msaa.diff + ' pixels differ (the edges), the rest drawn' : 'no multisampling in this browser, the switch draws the same frame'),
			!alone.msaa.err && alone.msaa.lit > 0 && alone.msaa.again === 0 && (alone.msaa.aa ? alone.msaa.diff > 0 : alone.msaa.diff === 0), alone.msaa);
		ok('3. the 2D-canvas fallback draws with the switches given (it has none of its own: the same picture)', alone.c2d.kind == 'canvas' && !alone.c2d.err && alone.c2d.lit > 0 && alone.c2d.same === 0, alone.c2d);

		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 400); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const measure = async (f, name, getR, glId) => { const r = await f.evaluate(([gr, id, n]) => window.__fill((0, eval)(gr)(), id, n), [String(getR), glId, ROUNDS]).catch(e => ({err: String(e)})); r.scene = name; results.push(r); return r };

		/* ---------- Rifthelm (as the bench comes to its scenes) ---------- */
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/index.html?debug'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await until(() => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await until(() => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await until(() => window.RiftDebug && !RiftDebug.game.docked);
		await f.evaluate(PAGE_JS);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, G = g.settings.graphics; RiftEncounters.hostile = () => false;
			Object.assign(G, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}); g.dynRes = 1; g.dynTer = 1; D.applySettings('graphics') });
		await sleep(1500);
		await f.evaluate(`window.__look = (c, up, down) => { const s = RiftDebug.s, d0 = c.map((v, i) => v - s.p[i]), l0 = Math.hypot(...d0); let d = d0.map(v => v / l0);
			if (down) { d = d.map((v, i) => v - up[i] * down); const l = Math.hypot(...d); d = d.map(v => v / l) }
			s.q = RiftScene.lookRotation(d, up); s.v = s.v || [0, 0, 0]; s.w = [0, 0, 0]; RiftDebug.game.throttle = 0 }`);
		const rR = () => RiftDebug.R;
		/* 1. by the home station */
		await f.evaluate(() => { const st = RiftDebug.station, s = RiftDebug.s; s.v = [0, 0, 0]; window.__look(st.c, st.axis); window.__home = RiftDebug.game.star }); await sleep(1000);
		await measure(f, 'rifthelm-station', rR, 'gl');
		/* 2. an assault in orbit, 12 km off its middle, its fleets out */
		const as = await f.evaluate(() => { const D = RiftDebug, g = D.game, A = RiftAssaults;
			for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) {
				if (x.from != d) continue; const star = RiftGalaxy.lookup(x.system, null); if (!star) continue; g.day = d; D.go(star); if (!g.as) continue;
				const S = g.as.S; window.__asS = S; D.s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); D.s.v = [0, 0, 0]; g.cruise = {on: false, v: 0, charge: 0}; return x.id }
			return null });
		if (as && await until(() => RiftDebug.game.npcs.filter(x => x.asn).length >= 10, 150)) {
			await sleep(1500); await f.evaluate(() => { const S = window.__asS, s = RiftDebug.s; s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); s.v = [0, 0, 0]; window.__look(S.c, S.up) }); await sleep(1000);
			await measure(f, 'rifthelm-assault', rR, 'gl') }
		/* 3. 6 km over a surface port, looking out along the ground a little down */
		const sp = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.go(window.__home);
			const sp = (g.surfacePorts || []).find(x => !x.q.lone) || (g.surfacePorts || [])[0]; if (!sp) return null; window.__sp = sp; return sp.q.id });
		if (sp) {
			const over = () => { const sp = window.__sp, at = RiftDebug.surfacePortAt(sp), s = RiftDebug.s, u = at.up; s.p = at.pos.map((v, i) => v + u[i] * 6000); s.v = RiftFlight.frameAt(RiftScene.worldFrame(sp.body), s.p).v; if (RiftDebug.game.cruise) RiftDebug.game.cruise.on = false;
				const e0 = Math.abs(u[2]) < 0.9 ? [u[1], -u[0], 0] : [0, u[2], -u[1]], l = Math.hypot(...e0); return {c: s.p.map((v, i) => v + e0[i] / l * 50000), up: u} };
			await f.evaluate(`window.__over = ${over.toString()}`); await f.evaluate(() => window.__over()); await sleep(2500);
			await f.evaluate(() => { const o = window.__over(); window.__look(o.c, o.up, 0.25) }); await sleep(1000);
			await measure(f, 'rifthelm-surface', rR, 'gl') }

		/* ---------- Flashpoint ---------- */
		const battle = async kind => {
			await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast&gpu'));
			let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
			f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
			f = await until(() => !!document.getElementById('fpStart')); await f.click('#fpStart');
			f = await until(() => !!document.getElementById('fpContracts'));
			await f.evaluate(() => Object.assign(FpDebug.game.fs.graphics, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}));
			await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer'));
			await f.evaluate(k => { const all = [...document.querySelectorAll('.fp-offer')], o = all.find(b => /skirmish|deathmatch/i.test(b.textContent) == (k == 'tdm')); (o || all[0]).click() }, kind);
			f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
			f = await until(() => window.FpBattle && FpBattle.S && FpBattle.me.state == 'alive' && !document.getElementById('fpBattle').hidden && !FpBattle.g.paused);
			if (f) { await f.evaluate(PAGE_JS); await sleep(3000) }
			return f };
		const fR = () => FpBattle.R;
		f = await battle('koth'); if (f) await measure(f, 'flashpoint-koth', fR, 'fpGL');
		f = await battle('tdm'); if (f) await measure(f, 'flashpoint-tdm', fR, 'fpGL');

		const byName = n => results.find(r => r.scene == n);
		const L = ['clear', 'sky', 'glows', 'sprites', 'solids', 'faded', 'lamps', 'upscale', 'msaa'];
		console.log('  each piece\'s share of the frame (the frame drawn and read back; median of ' + ROUNDS + ' rounds):');
		console.log('  ' + 'scene'.padEnd(18) + 'frame'.padStart(9) + L.map(k => k.padStart(9)).join(''));
		for (const r of results) if (!r.err) console.log('  ' + r.scene.padEnd(18) + (r.all + ' ms').padStart(9) + L.map(k => (r.share[k] + '%').padStart(9)).join(''));
		console.log('  (antialiasing ' + (results[0] && results[0].aa ? 'on' : 'off') + (results[0] && results[0].software ? ', drawing in software' : '') + ')');
		const n = (k, name) => { const r = byName(name); return r && !r.err && r.size[0] == SIZE.width && r.err === 0 && r.same === 0 && r.steady === 0 && r.all > 0 };
		ok('4. Rifthelm by the station: every switch false the same picture as none, pixel for pixel; shares measured', n(4, 'rifthelm-station'), byName('rifthelm-station'));
		ok('5. Rifthelm, an assault: the same picture; shares measured', n(5, 'rifthelm-assault'), as ? byName('rifthelm-assault') : 'no assault found');
		ok('6. Rifthelm, over a surface: the same picture; shares measured', n(6, 'rifthelm-surface'), sp ? byName('rifthelm-surface') : 'no surface port');
		ok('7. Flashpoint, king of the hill: the same picture; shares measured', n(7, 'flashpoint-koth'), byName('flashpoint-koth'));
		ok('8. Flashpoint, team deathmatch: the same picture; shares measured', n(8, 'flashpoint-tdm'), byName('flashpoint-tdm'));
		const st = byName('rifthelm-station');
		ok('9. by the station, the solid items are most of the frame (' + (st && st.share && st.share.solids) + '%): what fills the screen is the station and the world behind it',
			st && st.share && st.share.solids > 50, st && st.share);
		if (OUT) { fs.writeFileSync(OUT, JSON.stringify({when: new Date().toISOString(), size: SIZE, rounds: ROUNDS, chrome: chip || 'playwright', results}, null, 1)); console.log('  written: ' + OUT) }
		ok('10. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)); if (errs.length) console.log('  page errors: ' + JSON.stringify(errs.slice(0, 5))) }
	await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
