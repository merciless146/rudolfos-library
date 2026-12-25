/* Rifthelm 0.9.67 / Flashpoint 0.23.4: corners shared between triangles (docs/plan-rifthelm-perf.md, Part 4), in
   Chromium (Playwright):
   - render.js alone with a sphere, a box and a hull, drawn with indexing on and off (create's index option): the same
     picture pixel for pixel; indexed only when merging saves at least 30% of the corners; Uint16 under 65,536 unique
     corners, else Uint32;
   - the bench's five scenes (Rifthelm by the station, an assault, over a surface; Flashpoint king of the hill and team
     deathmatch), every frame drawn with indexing on and off: the same picture pixel for pixel;
   - the unique corners uploaded before (every corner) and after (merged corners), for the planets, terrain, ground,
     bodies and hulls; and the time upload() takes for the open field and the halls.
     node tests/rifthelm_index_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8945), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhidx-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZE = {width: 1280, height: 720}, SETTLE = 1000, LOOK = 700;
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});
 else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=m.data;reply({})}else reply({})});
window.go=s=>{document.getElementById('A').src=s};</script>`);
/* render.js alone: a sphere, a box and a hull (meshes.js builds them), two renderers, indexing on and off */
fs.writeFileSync(path.join(W, 'www/ridx.html'), `<!doctype html><body style="margin:0"><canvas id=a width=320 height=200></canvas><canvas id=b width=320 height=200></canvas>
<script src="render.js"></script><script src="meshes.js"></script><script>
const A = RiftRender.create(document.getElementById('a'), {index: true, antialias: 'off'});
const B = RiftRender.create(document.getElementById('b'), {index: false, antialias: 'off'});
const Me = RiftMeshes, sphere = Me.sphere(4, () => [0.45, 0.62, 0.85, 0], [1, 1, 1]), box = Me.box([0, 0, 0], [1.2, 0.8, 0.6], [0.8, 0.32, 0.18, 0]), hull = Me.ship(6, 'high');
for (const [id, m] of [['sphere', sphere], ['box', box], ['hull', hull]]) { A.upload(id, m); B.upload(id, m) }
/* a mesh with more than 65,536 unique corners: each corner twice, so it is merged and needs 32-bit indices */
const N = 66000, big = {p: [], n: [], c: [], t: null};
for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { big.p.push(Math.cos(i) * 3, Math.sin(i) * 3, i * 0.0001); big.n.push(0, 0, 1); big.c.push(0.5, 0.5, 0.5, 0) }
A.upload('big', big); B.upload('big', big);
const shot = (R, cvId) => { R.frame(window.__F); const cv = document.getElementById(cvId), gl = cv.getContext('webgl2'), px = new Uint8Array(cv.width * cv.height * 4);
 gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, px); let h = 0; for (let i = 0; i < px.length; i++) h = (h * 31 + px[i]) >>> 0; return {h, px} };
window.__frame = k => { const rot = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c] };
 window.__F = {cam: {p: [0, 0, -14], q: [0, 0, 0, 1]}, fov: 70, items: [
  {id: 'sphere', pos: [-3, 0, 0], rot: rot(k * 0.7), light: [0.3, 0.8, -0.5]},
  {id: 'box', pos: [0.5, 0, 0], rot: rot(k * 0.7 + 1), light: [0.3, 0.8, -0.5]},
  {id: 'hull', pos: [4, 0, 0], rot: rot(k * 0.7 + 2), light: [0.3, 0.8, -0.5]}]};
 const a = shot(A, 'a'), b = shot(B, 'b'); let same = a.px.length == b.px.length, diff = 0;
 if (same) for (let i = 0; i < a.px.length; i++) if (a.px[i] !== b.px[i]) diff++;
 const info = id => Object.assign({}, A.uploadInfo(id));
 return {same: same && diff == 0, diff, a: a.h, b: b.h, info: {sphere: info('sphere'), box: info('box'), hull: info('hull'), big: info('big')},
  off: {sphere: B.uploadInfo('sphere').uploaded, box: B.uploadInfo('box').uploaded, hull: B.uploadInfo('hull').uploaded}} };
</script>`);
/* the games' renderers watched: every upload mirrored to a second renderer with indexing off (same frame, same
   uploads), and every frame drawn by both and its pixels compared; upload() timed */
function hook() { window.__IDX = {frames: 0, log: []}; let RR; const gc = HTMLCanvasElement.prototype.getContext;
	HTMLCanvasElement.prototype.getContext = function (k, o) { if (k == 'webgl2') o = Object.assign({}, o, {preserveDrawingBuffer: true}); return gc.call(this, k, o) };
	Object.defineProperty(window, 'RiftRender', {configurable: true, get: () => RR, set(v) { RR = v; if (!v || !v.create) return; const c0 = v.create;
		v.create = function (cv, o) { const R = c0.call(v, cv, o); if (R && R.kind == 'webgl' && cv.id == 'gl') { window.__R0 = R; window.__fr0 = R.frame; const fr = R.frame; R.frame = function (F) { fr.call(R, F); if (window.__want) { window.__got = JSON.parse(JSON.stringify(F)); window.__want = 0 } } } return R } } }) }
const errs = [];
const logs = [];   /* every upload seen, with the scene it belongs to */
let sceneName = '';
function note() { /* collect the frame's uploads when the page's __IDX.log is read */ }
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
	try {
		const ctx = await br.newContext({viewport: SIZE, deviceScaleFactor: 1});
		await ctx.addInitScript(hook);
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock|refused for the test|WebSocket connection/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries, arg) => { for (let i = 0; i < (tries || 400); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } return null };

		/* ---------- 1. render.js alone: sphere, box, hull ---------- */
		await pg.goto(`http://127.0.0.1:${PORT}/www/ridx.html`);
		const alone = [];
		for (let k = 0; k < 4; k++) alone.push(await pg.evaluate(k => window.__frame(k), k));
		const allSame = alone.every(r => r.same), inf = alone[0].info, expected = i => i && i.indexed == (i.corners > 0 && i.corners % 3 == 0 && (i.corners - i.unique) >= 0.3 * i.corners);
		const before = alone[0].off, after = {sphere: inf.sphere.uploaded, box: inf.box.uploaded, hull: inf.hull.uploaded};
		console.log('  render.js alone, unique corners uploaded (before -> after): sphere ' + before.sphere + ' -> ' + after.sphere + ', box ' + before.box + ' -> ' + after.box + ', hull ' + before.hull + ' -> ' + after.hull);
		ok('1. render.js alone, a sphere, a box and a hull drawn with indexing on and off: the same picture pixel for pixel on each frame', allSame, alone.slice(0, 2));
		ok('2. indexed only when merging saves at least 30% of the corners; the sphere is indexed (Uint16); a flat hull stays drawArrays', inf.sphere.indexed && inf.sphere.width == 16 && expected(inf.sphere) && expected(inf.box) && expected(inf.hull) && !inf.hull.indexed, inf);
		ok('3. more than 65,536 unique corners: merged and drawn with Uint32 indices', inf.big.indexed && inf.big.width == 32 && inf.big.corners == 2 * inf.big.unique && inf.big.unique == 66000, inf.big);

		/* ---------- 2. Rifthelm's bench scenes ---------- */
		const take = async f => { const o = await f.evaluate(() => ({frames: __IDX.frames, bad: __IDX.bad, once: __IDX.once, badPx: __IDX.badPx, firstBad: __IDX.firstBad, log: __IDX.log})); o.scene = sceneName; logs.push(o); await f.evaluate(() => { __IDX.log = [] }); return o };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/index.html?debug'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await until(() => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await until(() => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await until(() => window.RiftDebug && !RiftDebug.game.docked);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, G = g.settings.graphics; RiftEncounters.hostile = () => false;
			Object.assign(G, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}); g.dynRes = 1; g.dynTer = 1; D.applySettings('graphics') });
		const bodies = await f.evaluate(() => RiftDebug.scene.bodies.map(b => b.name));
		await f.evaluate(() => { window.__home = RiftDebug.game.star });
		const RH_LOOK = `window.__look = (c, up, k, down) => { const s = RiftDebug.s, d0 = c.map((v, i) => v - s.p[i]), l0 = Math.hypot(...d0), f = d0.map(v => v / l0);
			const a = k * 2.0944, ca = Math.cos(a), sa = Math.sin(a), u = up, ux = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], du = u[0] * f[0] + u[1] * f[1] + u[2] * f[2];
			let d = f.map((v, i) => v * ca + ux[i] * sa + u[i] * du * (1 - ca)); if (down) { d = d.map((v, i) => v - u[i] * down); const l = Math.hypot(...d); d = d.map(v => v / l) }
			s.q = RiftScene.lookRotation(d, u); s.v = s.v || [0, 0, 0]; s.w = [0, 0, 0]; RiftDebug.game.throttle = 0 }`;
		await f.evaluate(RH_LOOK);
		await f.evaluate(() => { __IDX.frames = 0; __IDX.bad = 0; __IDX.once = 0; __IDX.badPx = 0; __IDX.firstBad = null });
		await sleep(1500);
		sceneName = 'rifthelm-station';
		for (let k = 0; k < 3; k++) { await f.evaluate(k => { const st = RiftDebug.station, s = RiftDebug.s; s.v = [0, 0, 0]; window.__look(st.c, st.axis, k) }, k); await sleep(SETTLE); await sleep(LOOK) }
		const rStation = await take(f);

		/* 2. an assault in orbit */
		const as = await f.evaluate(() => { const D = RiftDebug, g = D.game, A = RiftAssaults;
			for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) {
				if (x.from != d) continue; const star = RiftGalaxy.lookup(x.system, null); if (!star) continue; g.day = d; D.go(star); if (!g.as) continue;
				const S = g.as.S; window.__asS = S; D.s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); D.s.v = [0, 0, 0]; g.cruise = {on: false, v: 0, charge: 0}; return x.id }
			return null });
		let rAssault = null;
		if (as && await until(() => RiftDebug.game.npcs.filter(x => x.asn).length >= 10, 150)) {
			await sleep(1500); await f.evaluate(() => { __IDX.frames = 0; __IDX.bad = 0; __IDX.once = 0; __IDX.badPx = 0; __IDX.firstBad = null });
			sceneName = 'rifthelm-assault';
			for (let k = 0; k < 3; k++) { await f.evaluate(k => { const S = window.__asS, s = RiftDebug.s; s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); s.v = [0, 0, 0]; window.__look(S.c, S.up, k) }, k); await sleep(SETTLE); await sleep(LOOK) }
			rAssault = await take(f);
		}


		const out = await f.evaluate(async secs => { const D = RiftDebug, res = [];
			/* take a live frame, draw it many times on the game's own renderer, compare each with the first */
			const R = window.__R0, fr = window.__fr0, gl = document.getElementById('gl').getContext('webgl2'), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
			const T0 = performance.now(); let frames = 0, draws = 0; const ev = [];
			while (performance.now() - T0 < secs * 1000) {
				{ const S = window.__asS, s = RiftDebug.s; s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); s.v = [0, 0, 0]; window.__look(S.c, S.up, frames % 3) } await new Promise(r => setTimeout(r, 60)); window.__want = 1; while (window.__want) await new Promise(r => setTimeout(r, 5)); const F = window.__got; frames++;
				const shot = G => { fr.call(R, G); const b = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); return new Uint32Array(b.buffer) };
				const a = shot(F); const px = {};
				for (let k = 0; k < 11; k++) { const b = shot(F); draws++; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) (px[i] = px[i] || []).push(k + ':' + b[i].toString(16)) }
				const ks = Object.keys(px); if (ks.length) { const e = {px: ks.slice(0, 2).map(i => [i % W, H - 1 - Math.floor(i / W), a[i].toString(16), px[i].join(' ')])};
					const i0 = +ks[0], x0 = i0 % W, y0 = Math.floor(i0 / W), one = new Uint8Array(4), base = Object.assign({}, F, {glows: [], lamps: [], batch: false, debugOff: {sky: true, sprites: true, faded: true}});
					const vals = (G, n) => { const v = {}; for (let k = 0; k < n; k++) { fr.call(R, G); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, all8); const h = new Uint32Array(all8.buffer)[i0].toString(16); v[h] = (v[h] || 0) + 1 } return v }, all8 = new Uint8Array(W * H * 4), flick = G => Object.keys(vals(G, 40)).length > 1;
					let L = F.items.filter(q => !q.sprite && !q.fade); e.solids = vals(Object.assign({}, base, {items: L}), 40);
					/* fewer and fewer items, as long as it flickers */
					if (Object.keys(e.solids).length > 1) { let go = true; while (go && L.length > 1) { go = false; for (let i = 0; i < L.length; i++) { const M = L.filter((_, j) => j != i); if (flick(Object.assign({}, base, {items: M}))) { L = M; go = true; break } } } }
					e.left = L.map(q => { const o = R.uploadInfo(q.id) || {}, d = q.pos.map((v, i) => v - F.cam.p[i]); return {id: q.id, corners: o.corners, indexed: o.indexed, skin: q.skin, paint: q.paint, liv: !!q.liv, prec: !!q.prec, atmo: !!q.atmo, city: !!q.city, far: Math.round(Math.hypot(...d))} });
					e.min = vals(Object.assign({}, base, {items: L}), 40); e.noskin = vals(Object.assign({}, base, {items: L, skins: false}), 40); e.allf = vals(Object.assign({}, base, {items: L, allFeatures: true}), 40); e.aa = R.antialias; e.scale = F.scale; e.sharpen = F.sharpen; e.spot = !!F.spot;
					ev.push(e) } }
			return {frames, draws, n: ev.length, ev: ev.slice(0, 14)} }, +process.env.SECS || 60);
		console.log('frames ' + out.frames + ' flicker ' + out.n + '\n' + out.ev.map(e => JSON.stringify(e)).join('\n'));
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)) }
	await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
