/* Rifthelm 0.9.65 / Flashpoint 0.23.2: the nearest drawn first (docs/plan-rifthelm-perf.md, Part 2), in Chromium
   (Playwright):
   - render.js's solid items are grouped by program (progOf), nearest the camera first within each group; the sort
     works on a copy (F.items unchanged), the faded items stay last, and F.order false keeps the given order;
   - the picture is the same, pixel for pixel, with the sort on and off, and the draws per frame are unchanged:
     render.js alone (overlapping boxes given far-first), and Flashpoint's king of the hill and team deathmatch
     (each frame drawn twice with preserveDrawingBuffer).
     node tests/rifthelm_order_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8941), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rorder-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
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
/* render.js alone, as Rifthelm uses it: overlapping boxes given far-first, plain and city programs mixed; the draw
   order is read from uOff (each solid item's position relative to the camera) */
fs.writeFileSync(path.join(W, 'www/rorder.html'), `<!doctype html><canvas id=c width=320 height=200></canvas><script src="render.js"></script><script>
const R = RiftRender.create(document.getElementById('c'));
const box = (s, col) => { const p = [], n = [], c = []; const F = [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
 for (const [nn, a, b] of F) { const o = nn.map(v => v * s), q = [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]; for (const [u, v] of q) { p.push(o[0] + (a[0] * u + b[0] * v) * s, o[1] + (a[1] * u + b[1] * v) * s, o[2] + (a[2] * u + b[2] * v) * s); n.push(...nn); c.push(...col, 0) } } return {p, n, c} };
R.upload('big', box(3, [0.8, 0.3, 0.2])); R.upload('small', box(0.6, [0.2, 0.7, 0.9]));
const I3 = [1,0,0, 0,1,0, 0,0,1];
/* given far-first: three city items (meshCity), then two plain ones (mesh); all overlap on the screen */
const items = [
  {id: 'big', pos: [0, 0, 26], rot: I3, light: [0.3, 0.8, -0.5], city: [0.6, 7, 0]},
  {id: 'big', pos: [0, 0, 18], rot: I3, light: [0.3, 0.8, -0.5], city: [0.6, 9, 0]},
  {id: 'small', pos: [0, 0, 9], rot: I3, light: [0.3, 0.8, -0.5], city: [0.6, 11, 0]},
  {id: 'big', pos: [0, 0, 30], rot: I3, light: [0.3, 0.8, -0.5]},
  {id: 'small', pos: [0, 0, 5], rot: I3, light: [0.3, 0.8, -0.5]}
];
const gl = document.getElementById('c').getContext('webgl2'), da = gl.drawArrays.bind(gl), locs = new Map(); let seq = [];
gl.drawArrays = (m, s, c) => { const pr = gl.getParameter(gl.CURRENT_PROGRAM); let L = locs.get(pr);
  if (L === undefined) { L = null; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) if (gl.getActiveUniform(pr, i).name == 'uOff') L = gl.getUniformLocation(pr, 'uOff'); locs.set(pr, L) }
  const o = L ? gl.getUniform(pr, L) : null; seq.push(o ? Math.round(o[2] * 100) / 100 : null); return da(m, s, c) }; { const de = gl.drawElements.bind(gl), wa = gl.drawArrays; gl.drawElements = (m, c, t, o) => { wa.call(gl, m, 0, 0); return de(m, c, t, o) } };   /* (Part 4: an indexed draw recorded as the plain one is) */
window.shot = order => { seq = []; const given = items.map(i => i.pos[2]).join();
  R.frame({cam: {p: [0, 0, 2], q: [0, 0, 0, 1]}, fov: 70, items, order, batch: false});
  const px = new Uint8Array(320 * 200 * 4); gl.readPixels(0, 0, 320, 200, gl.RGBA, gl.UNSIGNED_BYTE, px); let h = 0; for (let i = 0; i < px.length; i++) h = (h * 31 + px[i]) >>> 0;
  return {h, seq: seq.slice(), draws: seq.length, culled: R.stats.culled, items: R.stats.items, given, after: items.map(i => i.pos[2]).join()} };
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
		pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/focus-without-user-activation|pointer ?lock|refused for the test/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
		await pg.goto(`http://127.0.0.1:${PORT}/www/rorder.html`);
		const a = await pg.evaluate(() => shot(true)), b = await pg.evaluate(() => shot(false));
		/* camera at z 2: the city items (z 9, 18, 26) are nearest-first in their group, then the plain ones (z 5, 30) */
		const wantOn = [7, 16, 24, 3, 28].join(), wantOff = [24, 16, 7, 28, 3].join();
		ok('1. render.js alone, overlapping boxes given far-first: grouped by program and nearest first within each group, the picture the same pixel for pixel, the draws unchanged, F.items not changed',
			a.h == b.h && a.draws == 5 && b.draws == 5 && a.culled == 0 && b.culled == 0 && a.seq.join() == wantOn && b.seq.join() == wantOff && a.given == '26,18,9,30,5' && a.after == a.given && b.after == a.given, {a, b});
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
		/* the same frame drawn with the sort on and off, the battle held still; the draws and the order read as it draws */
		const same = f => f.evaluate(async () => { const B = FpBattle, R = B.R, gl = document.getElementById('fpGL').getContext('webgl2'), rf = R.frame; let k = null;
			await new Promise(r => { R.frame = F => { k = F; R.frame = rf; rf(F); r() } });
			const da = gl.drawArrays.bind(gl), locs = new Map(); let seq = [], draws = 0, verts = 0;
			gl.drawArrays = (m, s, c) => { draws++; verts += c; const pr = gl.getParameter(gl.CURRENT_PROGRAM); let L = locs.get(pr);
				if (L === undefined) { L = null; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) if (gl.getActiveUniform(pr, i).name == 'uOff') L = gl.getUniformLocation(pr, 'uOff'); locs.set(pr, L) }
				const o = L ? gl.getUniform(pr, L) : null; seq.push(o ? Math.round(o[2] * 100) / 100 : null); return da(m, s, c) }; { const de = gl.drawElements.bind(gl), wa = gl.drawArrays; gl.drawElements = (m, c, t, o) => { wa.call(gl, m, 0, 0); return de(m, c, t, o) } };   /* (Part 4: an indexed draw recorded as the plain one is) */
			const given = k.items.map(i => i.id).join();
			const pic = order => { draws = 0; verts = 0; seq = []; R.frame(Object.assign({}, k, {order, batch: false}));
				const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let x = 0; for (let i = 0; i < px.length; i++) x = (x * 31 + px[i]) >>> 0;
				return {h: x, draws, verts, seq: seq.join(), culled: R.stats.culled} };
			const on = pic(true), off = pic(false); gl.drawArrays = da;
			return {on, off, given, after: k.items.map(i => i.id).join()} });
		let f = await battle('koth');
		await f.evaluate(() => { FpBattle.cam.yaw = 0.7; FpBattle.cam.pitch = -0.05 }); await sleep(400);
		const k1 = await same(f);
		ok('2. king of the hill: the nearest first gives the same picture pixel for pixel, the draws unchanged (' + k1.on.draws + ' draws, ' + Math.round(k1.on.verts / 1000) + 'k points), the order changed, F.items not changed',
			k1.on.h == k1.off.h && k1.on.draws == k1.off.draws && k1.on.verts == k1.off.verts && k1.on.draws > 0 && k1.on.seq != k1.off.seq && k1.given == k1.after, {on: k1.on, off: k1.off, given: k1.given == k1.after});
		f = await battle('tdm');
		await sleep(400);
		const k2 = await same(f);
		ok('3. the halls (team deathmatch): the nearest first gives the same picture pixel for pixel, the draws unchanged (' + k2.on.draws + ' draws, ' + Math.round(k2.on.verts / 1000) + 'k points), the order changed, F.items not changed',
			k2.on.h == k2.off.h && k2.on.draws == k2.off.draws && k2.on.verts == k2.off.verts && k2.on.draws > 0 && k2.on.seq != k2.off.seq && k2.given == k2.after, {on: k2.on, off: k2.off, given: k2.given == k2.after});
		ok('4. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)) }
	await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
