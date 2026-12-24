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
function hook() {
	window.__IDX = {frames: 0, bad: 0, once: 0, badPx: 0, firstBad: null, log: [], mirrors: 0};
	const gc = HTMLCanvasElement.prototype.getContext;
	HTMLCanvasElement.prototype.getContext = function (k, o) { if (k == 'webgl2') o = Object.assign({}, o, {preserveDrawingBuffer: true}); return gc.call(this, k, o) };
	let RR;
	Object.defineProperty(window, 'RiftRender', {configurable: true, get: () => RR, set(v) {
		RR = v; if (!v || !v.create || v.__idxWrapped) return;
		const c0 = v.create;
		v.create = function (cv, opts) {
			const R = c0.call(v, cv, opts), I = window.__IDX;
			if (I && R && R.kind == 'webgl' && (cv.id == 'gl' || cv.id == 'fpGL')) {
				const scv = document.createElement('canvas'); scv.width = cv.width; scv.height = cv.height; scv.style.display = 'none'; document.body.appendChild(scv);
				const S = c0.call(v, scv, Object.assign({}, opts, {index: false}));
				const up = R.upload, fr = R.frame, cl = R.clear, dr = R.drop, sk = R.setSky, ss = R.setSkins, sp = R.setPaints;
				R.upload = function (id, m) { const t = performance.now(), r = up.call(R, id, m), ms = performance.now() - t; S.upload(id, m);
					const o = R.uploadInfo(id), b = S.uploadInfo(id); if (o) I.log.push(Object.assign({id, ms, before: b ? b.uploaded : o.corners}, o)); return r };
				R.clear = function () { cl.call(R); S.clear() };
				R.drop = function (id) { dr.call(R, id); S.drop(id) };
				if (sk) R.setSky = a => { sk.call(R, a); S.setSky(a) };
				if (ss) R.setSkins = a => { ss.call(R, a); S.setSkins(a) };
				if (sp) R.setPaints = a => { sp.call(R, a); S.setPaints(a) };
				const gl = cv.getContext('webgl2'), sg = scv.getContext('webgl2');
				R.frame = function (F) {
					if (scv.width != cv.width || scv.height != cv.height) { scv.width = cv.width; scv.height = cv.height }
					const w = cv.width, h = cv.height, a = new Uint8Array(w * h * 4), b = new Uint8Array(w * h * 4);
					/* (a rare difference of a shade in a pixel or two is a loaded software rasterizer's: drawn again it is gone, or
					   somewhere else. One that indexing makes is in the same place each time: what differs in all three counts) */
					let diff = 0, at = null;
					for (let tryN = 0; tryN < 3; tryN++) {
						fr.call(R, F); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); S.frame(F); sg.readPixels(0, 0, w, h, sg.RGBA, sg.UNSIGNED_BYTE, b);
						const now = []; if (at) { for (const i of at) if (a[i] !== b[i]) now.push(i) } else for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) now.push(i);
						at = now; diff = at.length; if (tryN == 0 && diff) I.once++;
						if (!diff) break;
					}
					if (diff && !I.firstBad) I.firstBad = {i: at[0], x: at[0] % (w * 4) >> 2, y: h - 1 - Math.floor(at[0] / 4 / w), a: a[at[0]], b: b[at[0]], n: diff};
					I.frames++; if (diff) { I.bad++; I.badPx += diff }
				};
				I.mirrors++;
			}
			return R;
		};
		v.__idxWrapped = 1;
	} });
}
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

		/* 3. 6 km over a surface port (terrain tiles) */
		const sp = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.go(window.__home);
			const sp = (g.surfacePorts || []).find(x => !x.q.lone) || (g.surfacePorts || [])[0]; if (!sp) return null; window.__sp = sp; return sp.q.id });
		let rSurface = null;
		if (sp) {
			const over = () => { const sp = window.__sp, at = RiftDebug.surfacePortAt(sp), s = RiftDebug.s, u = at.up; s.p = at.pos.map((v, i) => v + u[i] * 6000); s.v = RiftFlight.frameAt(RiftScene.worldFrame(sp.body), s.p).v; if (RiftDebug.game.cruise) RiftDebug.game.cruise.on = false;
				const e0 = Math.abs(u[2]) < 0.9 ? [u[1], -u[0], 0] : [0, u[2], -u[1]], l = Math.hypot(...e0); return {c: s.p.map((v, i) => v + e0[i] / l * 50000), up: u} };
			await f.evaluate(`window.__over = ${over.toString()}`); await f.evaluate(() => window.__over());
			/* (every tile uploaded since coming here counts, however soon: a machine that has them all up before the first look has
			   none left to upload during it) */
			await until(() => __IDX.log.some(e => /^ter:/.test(e.id)), 300); await sleep(2500);
			await f.evaluate(() => { __IDX.frames = 0; __IDX.bad = 0; __IDX.once = 0; __IDX.badPx = 0; __IDX.firstBad = null });
			sceneName = 'rifthelm-surface';
			for (let k = 0; k < 3; k++) { await f.evaluate(k => { const o = window.__over(); window.__look(o.c, o.up, k, 0.25) }, k); await sleep(SETTLE); await sleep(LOOK) }
			rSurface = await take(f);
		}

		/* ---------- 3. Flashpoint's bench scenes ---------- */
		const battle = async kind => {
			await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast&gpu'));
			let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
			f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
			f = await until(() => !!document.getElementById('fpStart')); await f.click('#fpStart');
			f = await until(() => !!document.getElementById('fpContracts'));
			await f.evaluate(() => Object.assign(FpDebug.game.fs.graphics, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}));
			await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer'));
			await f.evaluate(k => { const all = [...document.querySelectorAll('.fp-offer')], o = all.find(b => /skirmish|deathmatch/i.test(b.textContent) == (k == 'tdm')); (o || all[0]).click() }, kind);
			f = await until(() => !!document.getElementById('fpDeploy'));
			await f.evaluate(() => { __IDX.log = [] });   /* time the battle's own uploads */
			await f.click('#fpDeploy');
			f = await until(() => window.FpBattle && FpBattle.S && FpBattle.me.state == 'alive' && !document.getElementById('fpBattle').hidden && !FpBattle.g.paused);
			if (f) { await f.evaluate(() => { window.__yaw0 = FpBattle.cam.yaw; __IDX.frames = 0; __IDX.bad = 0; __IDX.once = 0; __IDX.badPx = 0; __IDX.firstBad = null }); await sleep(2000) }
			return f };
		const yaw = k => { FpBattle.cam.yaw = window.__yaw0 + k * 2.0944; FpBattle.g.yaw = FpBattle.cam.yaw };
		let rKoth = null, rTdm = null;
		let f2 = await battle('koth');
		if (f2) {
			sceneName = 'flashpoint-koth';
			for (let k = 0; k < 3; k++) { await f2.evaluate(yaw, k); await sleep(SETTLE); await sleep(LOOK) }
			rKoth = await take(f2);
		}
		f2 = await battle('tdm');
		if (f2) {
			sceneName = 'flashpoint-tdm';
			for (let k = 0; k < 3; k++) { await f2.evaluate(yaw, k); await sleep(SETTLE); await sleep(LOOK) }
			rTdm = await take(f2);
		}

		/* ---------- report ---------- */
		const bodySet = new Set(bodies || []);
		const cats = {planets: {before: 0, after: 0, n: 0}, terrain: {before: 0, after: 0, n: 0}, ground: {before: 0, after: 0, n: 0}, bodies: {before: 0, after: 0, n: 0}, hulls: {before: 0, after: 0, n: 0}};
		const seen = {};
		for (const sn of logs) for (const e of sn.log) {
			if (seen[e.id] && seen[e.id] == sn.scene) continue;
			const key = sn.scene + ':' + e.id; if (seen[key]) continue; seen[key] = 1;
			let c = null;
			if (bodySet.has(e.id) || (/:rings$/.test(e.id) && bodySet.has(e.id.slice(0, -6)))) c = 'planets';
			else if (/^ter:/.test(e.id)) c = 'terrain';
			else if (/^t\d+\.\d+:(gf|gc)$/.test(e.id)) c = 'ground';
			else if (/^b:/.test(e.id)) c = 'bodies';
			else if (sn.scene.indexOf('rifthelm') == 0 && (/^(ship|constructor)$/.test(e.id) || /^npc:/.test(e.id) || /^wreck:/.test(e.id) || /^rift:\d+$/.test(e.id))) c = 'hulls';
			if (c) { cats[c].before += e.before; cats[c].after += e.uploaded; cats[c].n++ }
		}
		console.log('  unique corners uploaded, before -> after:');
		for (const k of Object.keys(cats)) { const c = cats[k]; console.log('    ' + k + ': ' + c.before + ' -> ' + c.after + (c.before ? ' (' + Math.round((c.after - c.before) / c.before * -100) + '% saved)' : '') + ', ' + c.n + ' meshes') }
		const upTime = sn => { const u = logs.filter(x => x.scene == sn).flatMap(x => x.log); let tot = 0, mx = 0; for (const e of u) { tot += e.ms; if (e.ms > mx) mx = e.ms } return {n: u.length, total: Math.round(tot * 10) / 10, max: Math.round(mx * 100) / 100} };
		const tKoth = rKoth ? upTime('flashpoint-koth') : null, tTdm = rTdm ? upTime('flashpoint-tdm') : null;
		console.log('  upload() time: open field (king of the hill) ' + JSON.stringify(tKoth) + ' ms; halls (team deathmatch) ' + JSON.stringify(tTdm) + ' ms (total, slowest single)');
		for (const r of [rStation, rAssault, rSurface, rKoth, rTdm]) if (r) console.log('  ' + r.scene + ': ' + r.frames + ' frames, ' + r.bad + ' different' + (r.bad ? ' (' + r.badPx + ' colour values)' : '') + (r.once ? ', ' + r.once + ' the first time drawn' : ''));

		ok('4. Rifthelm by the home station: every frame the same picture pixel for pixel with indexing on and off', rStation && rStation.frames > 0 && rStation.bad == 0, rStation && {frames: rStation.frames, bad: rStation.bad, firstBad: rStation.firstBad});
		ok('5. Rifthelm, an assault in orbit: every frame the same picture pixel for pixel', rAssault && rAssault.frames > 0 && rAssault.bad == 0, as ? rAssault && {frames: rAssault.frames, bad: rAssault.bad, firstBad: rAssault.firstBad} : 'no assault found');
		ok('6. Rifthelm, 6 km over a surface port (terrain): every frame the same picture pixel for pixel, the terrain indexed', rSurface && rSurface.frames > 0 && rSurface.bad == 0 && cats.terrain.after > 0 && cats.terrain.after < cats.terrain.before * 0.7, sp ? rSurface && {frames: rSurface.frames, bad: rSurface.bad, firstBad: rSurface.firstBad, terrain: cats.terrain} : 'no surface port');
		ok('7. Flashpoint, king of the hill (the open field): every frame the same picture pixel for pixel, the ground indexed', rKoth && rKoth.frames > 0 && rKoth.bad == 0 && cats.ground.after > 0 && cats.ground.after < cats.ground.before * 0.7, rKoth && {frames: rKoth.frames, bad: rKoth.bad, firstBad: rKoth.firstBad, ground: cats.ground});
		ok('8. Flashpoint, team deathmatch (the halls): every frame the same picture pixel for pixel', rTdm && rTdm.frames > 0 && rTdm.bad == 0, rTdm && {frames: rTdm.frames, bad: rTdm.bad, firstBad: rTdm.firstBad});
		ok('9. planets, terrain, ground, bodies and hulls all measured, their unique corners uploaded lower after', ['planets', 'terrain', 'ground', 'bodies', 'hulls'].every(k => cats[k].before > 0 && cats[k].after > 0 && cats[k].after <= cats[k].before), cats);
		ok('10. upload() timed for the open field and the halls, no single upload stalls (slowest ' + Math.max(tKoth ? tKoth.max : 0, tTdm ? tTdm.max : 0) + ' ms)', tKoth && tTdm && tKoth.n > 0 && tTdm.n > 0 && tKoth.max < 200 && tTdm.max < 200, {tKoth, tTdm});
		ok('11. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)) }
	await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
