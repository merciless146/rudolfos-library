/* Rifthelm 0.9.66 / Flashpoint 0.23.3 (docs/plan-rifthelm-perf.md, Part 3): the solid items' shader in versions, one
   #define for each feature, compiled once at create(). In Chromium (Playwright):
   - render.js alone: one item per feature (skin, paint, livery, city lights, atmosphere, spotlight, fade; and the
     city lights' glow-only version), each feature's picture the same pixel for pixel as with every feature switch on,
     each feature seen to change the picture (so the check means something), and one item with all of them;
   - the bench's scenes: Rifthelm by the station, an assault in orbit, low over a surface port; Flashpoint's king of
     the hill and team deathmatch: each frame the same pixel for pixel drawn with the items' own versions and with
     every feature switch on;
   - the order: grouped by version, nearest the camera first within each group (Part 2's order), stable; F.order
     false keeps the order given; the same picture;
   - programs per frame reported (the items grouped by version).
     node tests/rifthelm_shaders_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8943), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhfx-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZE = {width: 1280, height: 720};
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});
 else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=m.data;reply({})}else reply({})});
window.go=s=>{document.getElementById('A').src=s};</script>`);
/* render.js alone, as Rifthelm uses it: test skins and paints (one flat colour each), one mesh per kind, one scene per feature */
fs.writeFileSync(path.join(W, 'www/rshaders.html'), `<!doctype html><canvas id=c width=640 height=360></canvas>
<script src="skinuv.js"></script><script src="paintlist.js"></script><script src="render.js"></script><script>
const cv = document.getElementById('c'), R = RiftRender.create(cv), gl = cv.getContext('webgl2'), I3 = [1,0,0, 0,1,0, 0,0,1];
/* a cube of half-size s, its corners' texture points from tf(v, u, w, normal) ([x, y] or none) */
function cube(s, tf) { const F = [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
 const p = [], n = [], c = [], t = []; let v = 0;
 for (const [nn, a, b] of F) { const o = nn.map(x => x * s), q = [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  for (const [u, w] of q) { p.push(o[0] + (a[0] * u + b[0] * w) * s, o[1] + (a[1] * u + b[1] * w) * s, o[2] + (a[2] * u + b[2] * w) * s); n.push(...nn); c.push(0.55, 0.6, 0.65, 0); const xy = tf ? tf(v++, u, w, nn) : null; t.push(xy ? xy[0] : -1, xy ? xy[1] : -1) } }
 return {p, n, c, t} }
R.upload('plain', cube(0.45));
R.upload('skin', cube(0.45, v => [0.15 + 0.12 * (v % 9), 0.3 + 0.05 * (v % 5)]));
R.upload('paint', cube(0.45, v => [2.2 + 0.07 * (v % 7), 0.08 * (v % 6)]));
R.upload('liv', cube(0.45));
R.upload('city', cube(0.45, () => [0.5, 0.85]));
R.upload('atmo', cube(0.45));
R.upload('fade', cube(0.45));
R.upload('all', cube(0.45, (v, u, w, nn) => nn[0] != 0 ? [2.2 + 0.07 * (v % 7), 0.08 * (v % 6)] : [0.15 + 0.12 * (v % 9), 0.7 + 0.04 * (v % 5)]));
const PICTURE = {cam: {p: [0, 0, 0], q: [0, 0, 0, 1]}, fov: 70, items: []};
const at = (id, x, more) => Object.assign({id, pos: [x, 0, 6], rot: I3, light: [-0.3, 0.5, -0.8]}, more || {});
window.setup = async () => { const mk = fill => new Promise(ok => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, 256, 256); const im = new Image(); im.onload = () => ok(im); im.src = c.toDataURL() });
 R.setSkins([await mk('#c85028')]); R.setPaints([await mk('#28c878')]); return {skins: R.skins(), paints: R.paints()} };
window.snap = (F, allFeatures) => { R.frame(Object.assign({}, F, allFeatures ? {allFeatures: true} : {})); const w = cv.width, h = cv.height, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let x = 0; for (let i = 0; i < px.length; i++) x = (x * 31 + px[i]) >>> 0; return x };
window.progs = (F, all) => { let n = 0; const f = gl.useProgram; gl.useProgram = function (p) { n++; return f.apply(gl, arguments) }; try { R.frame(Object.assign({}, F, all ? {allFeatures: true} : {})) } finally { gl.useProgram = f } return n };
const SPOT = {pos: [0, 1, 2], dir: [0, -0.15, 1], strength: 0.85, cos: Math.cos(20 * Math.PI / 180), range: 30};
const FEATURES = {
 skin: {mesh: 'skin', item: {skin: 0}},
 paint: {mesh: 'paint', item: {paint: 0, paintB: [-0.4, 0.4, 0.8]}},
 liv: {mesh: 'liv', item: {liv: {a: [0.9, 0.2, 0.2], b: [0.1, 0.25, 0.8], L: 0.8}}},
 city: {mesh: 'city', item: {city: [0.85, 4242, 0]}, light: [0.3, -0.5, 1]},
 cityGlow: {mesh: 'city', item: {city: [0.85, 4242, 1]}, light: [0.3, -0.5, 1]},
 atmo: {mesh: 'atmo', item: {atmo: [0.3, 0.5, 0.95, 0.9]}},
 spot: {mesh: 'plain', item: {}, frame: {spot: SPOT}},
 fade: {mesh: 'fade', item: {fade: [2.5, 9]}, pos: [1.6, 0, 5.5]},
 all: {mesh: 'all', item: {skin: 0, paint: 0, paintB: [-0.4, 0.4, 0.8], liv: {a: [0.9, 0.2, 0.2], b: [0.1, 0.25, 0.8], L: 0.8}, city: [0.85, 4242, 0], atmo: [0.3, 0.5, 0.95, 0.9], fade: [2.5, 9]}, frame: {spot: SPOT}, pos: [1.6, 0, 5.5]}
};
/* the order: the solid items grouped by version, nearest the camera first within each group (stable), F.order false the order given */
window.orderShot = order => {
 const items = [
  {id: 'city', pos: [0, 0, 26], rot: I3, light: [-0.3, 0.5, -0.8], city: [0.85, 4242, 0]},
  {id: 'city', pos: [0, 0, 18], rot: I3, light: [-0.3, 0.5, -0.8], city: [0.85, 4242, 0]},
  {id: 'city', pos: [0, 0, 9], rot: I3, light: [-0.3, 0.5, -0.8], city: [0.85, 4242, 0]},
  {id: 'plain', pos: [0, 0, 30], rot: I3, light: [-0.3, 0.5, -0.8]},
  {id: 'plain', pos: [0, 0, 5], rot: I3, light: [-0.3, 0.5, -0.8]}
 ];
 const given = items.map(i => i.pos[2]).join(), da = gl.drawArrays.bind(gl), locs = new Map(); let seq = [];
 gl.drawArrays = (m, s, c) => { const pr = gl.getParameter(gl.CURRENT_PROGRAM); let L = locs.get(pr);
  if (L === undefined) { L = null; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) if (gl.getActiveUniform(pr, i).name == 'uOff') L = gl.getUniformLocation(pr, 'uOff'); locs.set(pr, L) }
  const o = L ? gl.getUniform(pr, L) : null; seq.push(o ? Math.round(o[2] * 100) / 100 : null); return da(m, s, c) }; { const de = gl.drawElements.bind(gl), wa = gl.drawArrays; gl.drawElements = (m, c, t, o) => { wa.call(gl, m, 0, 0); return de(m, c, t, o) } };   /* (Part 4: an indexed draw recorded as the plain one is) */
 let h;
 try { R.frame({cam: {p: [0, 0, 2], q: [0, 0, 0, 1]}, fov: 70, items, order, batch: false}); const w = cv.width, hh = cv.height, px = new Uint8Array(w * hh * 4); gl.readPixels(0, 0, w, hh, gl.RGBA, gl.UNSIGNED_BYTE, px); let x = 0; for (let i = 0; i < px.length; i++) x = (x * 31 + px[i]) >>> 0; h = x } finally { gl.drawArrays = da }
 return {h, seq: seq.join(), draws: seq.length, culled: R.stats.culled, items: R.stats.items, given, after: items.map(i => i.pos[2]).join()};
};
window.feature = name => {
 const f = FEATURES[name], frame = Object.assign({}, PICTURE, f.frame || {}), pos = f.pos || [1.6, 0, 6], light = f.light || [-0.3, 0.5, -0.8];
 const item = more => Object.assign({id: f.mesh, pos, rot: I3, light}, more);
 const one = Object.assign({}, frame, {items: [at('plain', -1.6), item(f.item)]});
 const off = Object.assign({}, PICTURE, {items: [at('plain', -1.6), item({})]});
 return {on: window.snap(one), all: window.snap(one, true), off: window.snap(off), programs: window.progs(one), programsAll: window.progs(one, true)};
};
</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
	try {
		const ctx = await br.newContext({viewport: SIZE, deviceScaleFactor: 1});
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test'));
			const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { if (k == 'webgl2') o = Object.assign({}, o, {preserveDrawingBuffer: true}); return gc.call(this, k, o) } });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/focus-without-user-activation|pointer ?lock|refused for the test|WebSocket connection/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));

		/* ---------- render.js alone: one item per feature, and one with all of them ---------- */
		await pg.goto(`http://127.0.0.1:${PORT}/www/rshaders.html`);
		const setup = await pg.evaluate(() => window.setup());
		ok('1. render.js alone: the test skins and paints are in (' + setup.skins + ' skin, ' + setup.paints + ' paints)', setup.skins == 1 && setup.paints == 1, setup);
		const names = ['skin', 'paint', 'liv', 'city', 'cityGlow', 'atmo', 'spot', 'fade', 'all'];
		const res = {};
		for (const n of names) res[n] = await pg.evaluate(n => window.feature(n), n);
		for (const [i, n] of names.entries()) {
			const r = res[n];
			ok((i + 2) + '. render.js alone, ' + n + ': its own version draws the same picture pixel for pixel as every feature switch on (' + r.programs + ' program uses a frame, ' + r.programsAll + ' with every switch on), and the feature changes the picture', r.on == r.all && r.on != r.off && r.programs > 0, r);
		}

		/* the order kept inside each version group (Part 2): nearest the camera first, stable; F.order false keeps the order given */
		const oOn = await pg.evaluate(() => window.orderShot(true)), oOff = await pg.evaluate(() => window.orderShot(false));
		ok('11. the solid items grouped by version, nearest the camera first within each group (' + oOn.seq + '); F.order false keeps the order given (' + oOff.seq + '); the same picture, F.items not changed', oOn.h == oOff.h && oOn.seq == '7,16,24,3,28' && oOff.seq == '24,16,7,28,3' && oOn.given == oOn.after && oOn.draws == 5 && oOff.draws == 5, {on: oOn, off: oOff});

		/* ---------- the bench's scenes: the same frame with the items' versions and with every switch on ---------- */
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries, arg) => { for (let i = 0; i < (tries || 400); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } return null };
		/* the frame the game last drew: drawn again with the items' own versions and with every feature on; programs counted */
		const same = (f, glId, rExpr) => f.evaluate(([id, re]) => new Promise(done => {
			const B = eval(re), R = B.R, gl = document.getElementById(id).getContext('webgl2'), rf = R.frame;
			R.frame = F => { R.frame = rf;
				const draw = all => { let n = 0; const up = gl.useProgram; gl.useProgram = function (p) { n++; return up.apply(gl, arguments) };
					try { rf(Object.assign({}, F, all ? {allFeatures: true} : {})) } finally { gl.useProgram = up }
					const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let x = 0; for (let i = 0; i < px.length; i++) x = (x * 31 + px[i]) >>> 0; return {h: x, programs: n} };
				done({on: draw(false), all: draw(true), items: F.items.length}); return rf(F) };
		}), [glId, rExpr]);
		/* ---------- Rifthelm ---------- */
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/index.html?debug'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await until(() => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await until(() => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await until(() => window.RiftDebug && !RiftDebug.game.docked);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, G = g.settings.graphics; RiftEncounters.hostile = () => false;
			Object.assign(G, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}); g.dynRes = 1; g.dynTer = 1; D.applySettings('graphics') });
		await sleep(1500);
		await f.evaluate(`window.__look = (c, up, k, down) => { const s = RiftDebug.s, d0 = c.map((v, i) => v - s.p[i]), l0 = Math.hypot(...d0), f = d0.map(v => v / l0);
			const a = k * 2.0944, ca = Math.cos(a), sa = Math.sin(a), u = up, ux = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], du = u[0] * f[0] + u[1] * f[1] + u[2] * f[2];
			let d = f.map((v, i) => v * ca + ux[i] * sa + u[i] * du * (1 - ca)); if (down) { d = d.map((v, i) => v - u[i] * down); const l = Math.hypot(...d); d = d.map(v => v / l) }
			s.q = RiftScene.lookRotation(d, u); s.v = s.v || [0, 0, 0]; s.w = [0, 0, 0]; RiftDebug.game.throttle = 0 }`);
		/* 1. by the home station */
		await f.evaluate(() => { const st = RiftDebug.station, s = RiftDebug.s; s.v = [0, 0, 0]; window.__look(st.c, st.axis, 0) }); await sleep(700);
		const s1 = await same(f, 'gl', '({get R() { return RiftDebug.R }})');
		ok('12. Rifthelm by the station: the frame with each item\'s own shader version is the same pixel for pixel as with every feature switch on (' + s1.on.programs + ' programs a frame, ' + s1.all.programs + ' with every switch on; ' + s1.items + ' items)', s1.on.h == s1.all.h, s1);
		await f.evaluate(() => { window.__home = RiftDebug.game.star });
		/* 2. an assault in orbit: 12 km off its middle, as the bench comes to it */
		const as = await f.evaluate(() => { const D = RiftDebug, g = D.game, A = RiftAssaults;
			for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) {
				if (x.from != d) continue; const star = RiftGalaxy.lookup(x.system, null); if (!star) continue; g.day = d; D.go(star); if (!g.as) continue;
				const S = g.as.S; window.__asS = S; D.s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); D.s.v = [0, 0, 0]; g.cruise = {on: false, v: 0, charge: 0}; return x.id }
			return null });
		let s2 = null;
		if (as && await until(() => RiftDebug.game.npcs.filter(x => x.asn).length >= 10, 150)) {
			await sleep(1500); await f.evaluate(() => { const S = window.__asS, s = RiftDebug.s; s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); s.v = [0, 0, 0]; window.__look(S.c, S.up, 0) }); await sleep(700);
			s2 = await same(f, 'gl', '({get R() { return RiftDebug.R }})');
		}
		ok('13. Rifthelm, an assault in orbit with its fleets in view: the same picture, pixel for pixel (' + (s2 ? s2.on.programs + ' programs a frame, ' + s2.all.programs + ' with every switch on; ' + s2.items + ' items' : 'no assault found') + ')', !!s2 && s2.on.h == s2.all.h, s2);
		/* 3. 6 km over a surface port, looking out along the ground a little down */
		const sp = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.go(window.__home);
			const sp = (g.surfacePorts || []).find(x => !x.q.lone) || (g.surfacePorts || [])[0]; if (!sp) return null; window.__sp = sp; return sp.q.id });
		let s3 = null;
		if (sp) {
			const over = () => { const sp = window.__sp, at = RiftDebug.surfacePortAt(sp), s = RiftDebug.s, u = at.up; s.p = at.pos.map((v, i) => v + u[i] * 6000); s.v = RiftFlight.frameAt(RiftScene.worldFrame(sp.body), s.p).v; if (RiftDebug.game.cruise) RiftDebug.game.cruise.on = false;
				const e0 = Math.abs(u[2]) < 0.9 ? [u[1], -u[0], 0] : [0, u[2], -u[1]], l = Math.hypot(...e0); return {c: s.p.map((v, i) => v + e0[i] / l * 50000), up: u} };
			await f.evaluate(`window.__over = ${over.toString()}`); await f.evaluate(() => window.__over()); await sleep(2500);
			await f.evaluate(() => { const o = window.__over(); window.__look(o.c, o.up, 0, 0.25) }); await sleep(700);
			s3 = await same(f, 'gl', '({get R() { return RiftDebug.R }})');
		}
		ok('14. Rifthelm, 6 km over a surface port: the same picture, pixel for pixel (' + (s3 ? s3.on.programs + ' programs a frame, ' + s3.all.programs + ' with every switch on; ' + s3.items + ' items' : 'no surface port') + ')', !!s3 && s3.on.h == s3.all.h, s3);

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
			if (f) { await f.evaluate(() => { window.__yaw0 = FpBattle.cam.yaw }); await sleep(1500) }
			return f };
		const FPE = '({R: FpBattle.R})';
		f = await battle('koth');
		let s4 = null;
		if (f) { await f.evaluate(() => { FpBattle.cam.yaw = window.__yaw0 + 0.7; FpBattle.cam.pitch = -0.05; FpBattle.g.yaw = FpBattle.cam.yaw }); await sleep(600); s4 = await same(f, 'fpGL', FPE) }
		ok('15. Flashpoint, king of the hill: the frame with each item\'s own shader version is the same pixel for pixel as with every feature switch on (' + (s4 ? s4.on.programs + ' programs a frame, ' + s4.all.programs + ' with every switch on; ' + s4.items + ' items' : 'no battle') + ')', !!s4 && s4.on.h == s4.all.h, s4);
		f = await battle('tdm');
		let s5 = null;
		if (f) { s5 = await same(f, 'fpGL', FPE) }
		ok('16. Flashpoint, team deathmatch (the halls): the same picture, pixel for pixel (' + (s5 ? s5.on.programs + ' programs a frame, ' + s5.all.programs + ' with every switch on; ' + s5.items + ' items' : 'no battle') + ')', !!s5 && s5.on.h == s5.all.h, s5);
		/* the programs a frame, reported */
		const rep = {skin: res.skin, paint: res.paint, liv: res.liv, city: res.city, atmo: res.atmo, spot: res.spot, fade: res.fade, all: res.all, station: s1, assault: s2, surface: s3, koth: s4, tdm: s5};
		console.log('  programs a frame (items\' own versions / every switch on):');
		for (const k of Object.keys(rep)) if (rep[k]) console.log('    ' + k + ': ' + (rep[k].programs != null ? rep[k].programs + ' / ' + rep[k].programsAll : rep[k].on.programs + ' / ' + rep[k].all.programs) + (rep[k].items != null ? ', ' + rep[k].items + ' items' : ''));
		ok('17. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)) }
	await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
