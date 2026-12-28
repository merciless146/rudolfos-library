/* Rifthelm 0.9.34 / Flashpoint 0.11.1: the frame's work cut (the owner, 2026-12-18: "There seems to be severe lag and framerate
   drops regardless of how I set the settings in Flashpoint. Is this something that can be resolved and can the same issue be
   resolved or prevented within Rifthelm?"), in Chromium (Playwright):
   - render.js (shared with Rifthelm) leaves out what is wholly off the screen: the picture is the same, pixel for pixel, as
     with everything drawn (F.cull false), on Rifthelm's renderer alone and in both of Flashpoint's battles;
   - the open field's ground and rocks in squares, fine near and coarse far (sooner at low quality): far fewer points drawn;
   - the voices' takes made a slice at a time between frames (none at once in the battle), said when ready;
   - (Flashpoint 0.11.2) the halls' pieces also made as seen from afar, and drawn so past 28 m.
   - (Stage D, Part D10) soldiers, weapons and the rest far enough away drawn with their lighter models (fp-afar.js): fewer points, the
     same picture but for a few pixels.
     node tests/flashpoint_perf_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8885), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpperf-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});
 else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=m.data;reply({})}else reply({})});
window.go=s=>{document.getElementById('A').src=s};</script>`);
/* render.js alone, as Rifthelm uses it: a few meshes in view, behind, past each edge, and one straddling an edge */
fs.writeFileSync(path.join(W, 'www/rcull.html'), `<!doctype html><canvas id=c width=320 height=200></canvas><script src="render.js"></script><script>
const R = RiftRender.create(document.getElementById('c'));
const box = (s, col) => { const p = [], n = [], c = []; const F = [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
 for (const [nn, a, b] of F) { const o = nn.map(v => v * s), q = [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]; for (const [u, v] of q) { p.push(o[0] + (a[0] * u + b[0] * v) * s, o[1] + (a[1] * u + b[1] * v) * s, o[2] + (a[2] * u + b[2] * v) * s); n.push(...nn); c.push(...col, 0) } } return {p, n, c} };
R.upload('big', box(3, [0.8, 0.3, 0.2])); R.upload('small', box(0.6, [0.2, 0.7, 0.9]));
const I3 = [1,0,0, 0,1,0, 0,0,1];
const items = [[0, 0, 20, 'big'], [0, 0, -20, 'big'], [60, 0, 10, 'small'], [-60, 0, 10, 'small'], [0, 50, 10, 'small'], [0, -50, 10, 'small'], [9.5, 0, 12, 'big'], [0, 7.6, 12, 'big'], [2, 1, 4, 'small'], [0, 0, 400, 'big']].map(([x, y, z, id]) => ({id, pos: [x, y, z], rot: I3, light: [0.3, 0.8, -0.5]}));
window.shot = cull => { R.frame({cam: {p: [0, 0, 0], q: [0, 0, 0, 1]}, fov: 70, items, cull}); const gl = document.getElementById('c').getContext('webgl2'), px = new Uint8Array(320 * 200 * 4); gl.readPixels(0, 0, 320, 200, gl.RGBA, gl.UNSIGNED_BYTE, px); let h = 0; for (let i = 0; i < px.length; i++) h = (h * 31 + px[i]) >>> 0; return {h, culled: R.stats.culled, items: R.stats.items} };
</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
	try {
		const ctx = await br.newContext({viewport: {width: 960, height: 540}, preserveDrawingBuffer: true});
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test'));
			/* (the pictures compared: the drawing kept to be read back) */
			const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { if (k == 'webgl2') o = Object.assign({}, o, {preserveDrawingBuffer: true}); return gc.call(this, k, o) } });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock|refused for the test/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
		await pg.goto(`http://127.0.0.1:${PORT}/www/rcull.html`);
		const a = await pg.evaluate(() => shot(true)), b = await pg.evaluate(() => shot(false));
		ok('1. render.js alone (as Rifthelm uses it): what is off the screen is left out (behind, past each edge, ' + a.culled + ' of ' + a.items + '), the picture the same pixel for pixel', a.h == b.h && a.culled == 5 && b.culled == 0, {a, b});
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 400); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const battle = async kind => {
			await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
			let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
			f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
			f = await until(() => !!document.getElementById('fpStart')); await f.click('#fpStart');
			f = await until(() => !!document.getElementById('fpContracts')); await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer'));
			await f.evaluate(k => { const all = [...document.querySelectorAll('.fp-offer')], o = all.find(b => /skirmish|deathmatch/i.test(b.textContent) == (k == 'tdm')); (o || all[0]).click() }, kind);
			f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
			return until(() => window.FpBattle && FpBattle.S && FpBattle.me.state == 'alive' && !document.getElementById('fpBattle').hidden && !FpBattle.g.paused);
		};
		/* the same frame drawn with and without leaving anything out, the battle held still; the points drawn counted */
		const same = f => f.evaluate(async () => { const B = FpBattle, R = B.R, gl = document.getElementById('fpGL').getContext('webgl2'), rf = R.frame; let k = null;
			await new Promise(r => { R.frame = F => { k = F; R.frame = rf; rf(F); r() } });
			const n0 = {}; let verts = 0; const da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl), di = gl.drawArraysInstanced.bind(gl), dei = gl.drawElementsInstanced.bind(gl); gl.drawArrays = (m, s, c) => { verts += c; return da(m, s, c) }; gl.drawElements = (m, c, t, o) => { verts += c; return de(m, c, t, o) }; gl.drawArraysInstanced = (m, s, c, n) => { verts += c * n; return di(m, s, c, n) }; gl.drawElementsInstanced = (m, c, t, o, n) => { verts += c * n; return dei(m, c, t, o, n) }; /* (Parts 4 and 5: indexed and instanced draws count too) */
			const pic = cull => { verts = 0; R.frame(Object.assign({}, k, {cull})); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let x = 0; for (let i = 0; i < px.length; i++) x = (x * 31 + px[i]) >>> 0; return {h: x, verts, culled: R.stats.culled} };
			const on = pic(true), off = pic(false); gl.drawArrays = da; gl.drawElements = de; gl.drawArraysInstanced = di; gl.drawElementsInstanced = dei; return {on, off} });
		let f = await battle('koth');
		await f.evaluate(() => { FpBattle.cam.yaw = 0.7; FpBattle.cam.pitch = -0.05 }); await sleep(400);
		const k1 = await same(f);
		ok('2. king of the hill: the frame the same with what is off the screen left out (' + k1.on.culled + ' things), ' + Math.round(k1.on.verts / 1000) + 'k points drawn of ' + Math.round(k1.off.verts / 1000) + 'k', k1.on.h == k1.off.h && k1.on.culled > 20 && k1.on.verts < k1.off.verts * 0.6, k1);
		const ids = await f.evaluate(() => FpBattle.R.ids());
		ok('3. the open field\'s ground and rocks in 8 by 8 squares, each fine and coarse (no longer one mesh each)', ['t0.0:gf', 't0.0:gc', 't7.7:gf', 't7.7:gc'].every(x => ids.includes(x)) && ids.some(x => /:rf$/.test(x)) && !ids.includes('ground') && !ids.includes('rocks'), ids.length);
		const lo = await f.evaluate(async () => { const B = FpBattle, R = B.R, gl = document.getElementById('fpGL').getContext('webgl2'); let v = 0; const da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl), di = gl.drawArraysInstanced.bind(gl), dei = gl.drawElementsInstanced.bind(gl), count = async () => { v = 0; gl.drawArrays = (m, s, c) => { v += c; return da(m, s, c) }; gl.drawElements = (m, c, t, o) => { v += c; return de(m, c, t, o) }; gl.drawArraysInstanced = (m, s, c, n) => { v += c * n; return di(m, s, c, n) }; gl.drawElementsInstanced = (m, c, t, o, n) => { v += c * n; return dei(m, c, t, o, n) }; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); gl.drawArrays = da; gl.drawElements = de; gl.drawArraysInstanced = di; gl.drawElementsInstanced = dei; return v };
			/* (high set here and not taken as found: Chromium's software renderer begins at low. The battle held still, so that both are of one moment) */
			const was = B.V.lite, step = RiftFpBattle.step; RiftFpBattle.step = () => {}; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); B.V.lite = false; const t0 = B.S.t, hi = await count(), again = await count(); B.V.lite = true; const low = await count(), held = B.S.t == t0; B.V.lite = was; RiftFpBattle.step = step; return {hi, again, low, held, was} });
		ok('4. low quality (or low-power mode) in a battle draws fewer points: the squares coarse sooner (' + Math.round(lo.hi / 1000) + 'k to ' + Math.round(lo.low / 1000) + 'k), of the same moment', lo.held && lo.hi == lo.again && lo.low < lo.hi * 0.95, lo);
		/* (Part D10, item 1) one frame drawn twice, everything in full and as the game does: the others stood in a row 45 m off, each with another weapon */
		const af = await f.evaluate(async () => { const B = FpBattle, S = B.S, V = B.V, me = B.me, gl = document.getElementById('fpGL'), g = gl.getContext('webgl2'), R = B.R, rf = R.frame, was = V.lite, step = RiftFpBattle.step, W = Object.keys(RiftFpModels.GUNS), kept = []; RiftFpBattle.step = () => {}; V.lite = false; V.noFar = true;
			const d = [Math.sin(B.cam.yaw), Math.cos(B.cam.yaw)]; S.units.filter(u => u != me).forEach((u, i) => { kept.push([u, Object.assign({}, u)]); const x = (i - 7) * 1.6; Object.assign(u, {state: 'alive', phase: 0, lamp: false, x: me.x + d[0] * 45 + d[1] * x, z: me.z + d[1] * 45 - d[0] * x, vx: 0, vz: 0, onGround: true, reload: 0, yaw: B.cam.yaw + i * 0.5}); u.y = RiftFpField.height(u.x, u.z); const w = W[i % W.length]; u.suit = Object.assign({}, u.suit, {w: Object.assign({[w]: {mag: 5}}, u.suit.w)}); u.ammo = Object.assign({[w]: {mag: 5, reserve: 5}}, u.ammo); u.weapon = w });
			let k = null; await new Promise(r => { let c = 0; R.frame = F => { if (++c > 4 && !k) { k = F; r() } rf(F) } }); R.frame = rf;
			let v = 0; const w = {}; for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { w[n] = g[n]; g[n] = function (m, a, b, c, e) { v += n == 'drawArrays' ? b : n == 'drawElements' ? a : n == 'drawArraysInstanced' ? b * c : a * e; return w[n].apply(g, arguments) } }
			const pic = far => { const F = Object.assign({}, k, {items: k.items.map(x => Object.assign({}, x))}), n = far ? RiftFpAfar.level(V.afar, F.items, F.cam.p, V.tall / (2 * Math.tan(F.fov * Math.PI / 360)), false) : 0; v = 0; rf(F); const px = new Uint8Array(gl.width * gl.height * 4); g.readPixels(0, 0, gl.width, gl.height, g.RGBA, g.UNSIGNED_BYTE, px); return {v, n, px} };
			const a = pic(false), b = pic(true); let off = 0; for (let i = 0; i < a.px.length; i += 4) if (Math.max(Math.abs(a.px[i] - b.px[i]), Math.abs(a.px[i + 1] - b.px[i + 1]), Math.abs(a.px[i + 2] - b.px[i + 2])) > 8) off++;
			for (const n in w) delete g[n]; for (const [u, o] of kept) Object.assign(u, o); V.noFar = false; V.lite = was; RiftFpBattle.step = step; return {full: a.v, far: b.v, n: b.n, off, of: a.px.length / 4} });
		ok('4a. soldiers and weapons 45 m off drawn with their lighter models (' + af.n + ' parts): ' + Math.round(af.full / 1000) + 'k points to ' + Math.round(af.far / 1000) + 'k, and ' + af.off + ' pixels of ' + af.of + ' not the same', af.n > 20 && af.far < af.full * 0.9 && af.off < af.of * 0.002, af);
		/* the voices */
		await pg.mouse.click(480, 270); await sleep(300);
		const v1 = await f.evaluate(async () => { const B = FpBattle, V = window.RiftFpVoice, SND = B.SND; let big = 0, n = 0; const rf = V.renderer; const sl = []; V.renderer = function () { const r = rf.apply(this, arguments); if (!r) return r; const st = r.step; r.step = ms => { const t = performance.now(); const d = st(ms); sl.push(performance.now() - t); return d }; return r };
			let whole = 0; const rr = V.render; V.render = function () { whole++; return rr.apply(this, arguments) };
			const left0 = SND.pending(); const said = SND.voice({id: 'test', people: 'heavy', set: 'death', take: 0, d: 0}, 0);
			await new Promise(r => setTimeout(r, 2500)); V.renderer = rf; V.render = rr;
			return {left0, left1: SND.pending(), said, whole, slices: sl.length, longest: Math.max(0, ...sl)} });
		ok('5. the voices\' takes made a slice at a time between frames (' + v1.slices + ' slices, the longest ' + v1.longest.toFixed(1) + ' ms), none at once; a take wanted before it\'s made is said when it is',
			v1.said === true && v1.whole === 0 && v1.slices > 0 && v1.longest < 12 && (v1.left1 < v1.left0 || v1.left0 == 0 && v1.left1 == 0), v1);   /* (0.13.0: on a quick machine every take is made before the check starts) */
		f = await battle('tdm');
		await sleep(400);
		const k2 = await same(f);
		ok('6. the halls (team deathmatch): the frame the same with what is off the screen left out (' + k2.on.culled + ' things)', k2.on.h == k2.off.h && k2.on.culled > 0, k2);
		/* (0.11.2) the halls' far pieces: each piece also made as seen from afar, drawn past 28 m; fewer points, the near pieces as before */
		const hf = await f.evaluate(async () => { const B = FpBattle, gl = document.getElementById('fpGL').getContext('webgl2'), da = gl.drawArrays.bind(gl), ids = B.R.ids(), rf = B.R.frame;
			const de = gl.drawElements.bind(gl), di = gl.drawArraysInstanced.bind(gl), dei = gl.drawElementsInstanced.bind(gl), count = async () => { let v = 0, used = 0; B.R.frame = F => { used = F.items.filter(i => /^hall:.*:far$/.test(i.id)).length; return rf(F) }; gl.drawArrays = (m, s, c) => { v += c; return da(m, s, c) }; gl.drawElements = (m, c, t, o) => { v += c; return de(m, c, t, o) }; gl.drawArraysInstanced = (m, s, c, n) => { v += c * n; return di(m, s, c, n) }; gl.drawElementsInstanced = (m, c, t, o, n) => { v += c * n; return dei(m, c, t, o, n) }; await new Promise(z => requestAnimationFrame(() => requestAnimationFrame(z))); gl.drawArrays = da; gl.drawElements = de; gl.drawArraysInstanced = di; gl.drawElementsInstanced = dei; B.R.frame = rf; return {v, used} };
			const out = {pieces: B.V.hall.length, far: ids.filter(x => /^hall:.*:far$/.test(x)).length}; B.cam.yaw = Math.atan2(-B.me.x, -B.me.z);
			out.withFar = await count(); const keep = B.V.hallFar; B.V.hallFar = null; out.allNear = await count(); B.V.hallFar = keep; return out });
		ok('7. the halls\' far pieces (0.11.2): every piece also made as seen from afar, drawn past 28 m (' + hf.withFar.used + ' of them here): ' + Math.round(hf.withFar.v / 1000) + 'k points where all near drew ' + Math.round(hf.allNear.v / 1000) + 'k',
			hf.far >= hf.pieces - 2 && hf.withFar.used > 0 && hf.allNear.used == 0 && hf.withFar.v < hf.allNear.v * 0.85, hf);
		ok('8. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)) }
	await br.close(); srv.kill();
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
