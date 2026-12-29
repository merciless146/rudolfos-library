/* The bench (Rifthelm 0.9.64, Flashpoint 0.23.1; docs/plan-rifthelm-perf.md, Part 1), in Chromium (Playwright): fixed
   scenes, each drawn at a fixed size with automatic resolution and low-power mode off, from three fixed views (a second to
   settle, three measured). For each scene: frame times (the median and the slowest 1%), the renderer's time building a
   frame, and per frame the draws, setting changes and points drawn (bench.js), and the renderer's name.
   - Rifthelm: by the home station; an assault in orbit, its fleets in view; 6 km over a surface port.
   - Flashpoint: king of the hill (the open field); team deathmatch (the halls).
   (Flashpoint with ?gpu, as its tests do: on a software renderer it would otherwise draw at 60% of the size.)
   It also checks the games' own display of it: the slowest 1% beside the frame rate, and the renderer's name in Settings.
   The numbers are written as JSON, to compare a part's before and after.
     node tests/rifthelm_bench_browser_t.js [PORT] [results.json]
   On a computer with a graphics chip, CHROME=/path/to/chromium runs it in that browser, in a window, on the chip:
     CHROME=/usr/bin/chromium node tests/rifthelm_bench_browser_t.js 8890 bench-dell.json */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8890), OUT = process.argv[3] || null, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhbench-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZE = {width: 1280, height: 720}, SETTLE = 1000, MEASURE = 3000;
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
/* one view measured, in the page: frame times from the page's own frames, and the meter's counts (bench.js) */
const MEASURE_JS = `window.__measure = async (gl, R, ms) => { const B = RiftBench, m = B.meter(gl, R), times = []; let on = true, last = null;
	const t = n => { if (!on) return; if (last != null) times.push(n - last); last = n; requestAnimationFrame(t) };
	m.start(); requestAnimationFrame(t); await new Promise(r => setTimeout(r, ms)); on = false; const c = m.stop();
	return Object.assign({times, w: gl.drawingBufferWidth, h: gl.drawingBufferHeight, renderer: B.renderer().renderer, software: B.renderer().software}, c) }`;
/* a scene's views put together: every frame's time, the counts weighted by frames */
function sum(name, views) {
	const times = [].concat(...views.map(v => v.times)), s = times.slice().sort((a, b) => a - b), n = s.length, fr = views.reduce((a, v) => a + v.frames, 0) || 1;
	const per = k => Math.round(views.reduce((a, v) => a + v[k] * v.frames, 0) / fr * 100) / 100, r2 = x => Math.round(x * 100) / 100;
	return {scene: name, renderer: views[0].renderer, software: views[0].software, size: [views[0].w, views[0].h], frames: n,
		median: n ? r2(s[n >> 1]) : null, slow1: n ? r2(s[Math.min(n - 1, Math.floor(n * 0.99))]) : null, fps: n ? r2(1000 * n / times.reduce((a, b) => a + b, 0)) : null,
		build: per('build'), draws: per('draws'), sets: per('sets'), points: Math.round(per('points')), programs: per('programs')};
}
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
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries, arg) => { for (let i = 0; i < (tries || 400); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } return null };
		const views = async (f, look, glId, getR) => { const out = [];
			for (let k = 0; k < 3; k++) { await f.evaluate(look, k); await sleep(SETTLE);
				out.push(await f.evaluate(([id, gr, ms]) => window.__measure(document.getElementById(id).getContext('webgl2'), (0, eval)(gr)(), ms), [glId, String(getR), MEASURE]).catch(e => ({err: String(e)}))) }
			return out };

		/* ---------- Rifthelm ---------- */
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/index.html?debug'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await until(() => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await until(() => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await until(() => window.RiftDebug && !RiftDebug.game.docked);
		await f.evaluate(MEASURE_JS);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, G = g.settings.graphics; RiftEncounters.hostile = () => false;
			Object.assign(G, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}); g.dynRes = 1; g.dynTer = 1; D.applySettings('graphics') });
		await sleep(1500);
		/* the views about an axis: the first toward what the scene is about, then a third of a turn and two thirds round */
		const RH_LOOK = `window.__look = (c, up, k, down) => { const s = RiftDebug.s, d0 = c.map((v, i) => v - s.p[i]), l0 = Math.hypot(...d0), f = d0.map(v => v / l0);
			const a = k * 2.0944, ca = Math.cos(a), sa = Math.sin(a), u = up, ux = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], du = u[0] * f[0] + u[1] * f[1] + u[2] * f[2];
			let d = f.map((v, i) => v * ca + ux[i] * sa + u[i] * du * (1 - ca)); if (down) { d = d.map((v, i) => v - u[i] * down); const l = Math.hypot(...d); d = d.map(v => v / l) }
			s.q = RiftScene.lookRotation(d, u); s.v = s.v || [0, 0, 0]; s.w = [0, 0, 0]; RiftDebug.game.throttle = 0 }`;
		await f.evaluate(RH_LOOK);
		const rR = () => RiftDebug.R;
		/* 1. by the home station */
		const v1 = await views(f, k => { const st = RiftDebug.station, s = RiftDebug.s; s.v = [0, 0, 0]; window.__look(st.c, st.axis, k) }, 'gl', rR);
		results.push(sum('rifthelm-station', v1));
		/* the frame rate's line, with the slowest 1% beside it */
		const hud = await f.evaluate(() => ({fps: RiftDebug.game.fps, slow: RiftDebug.game.fpsSlow}));
		/* Settings: the renderer's name */
		const set = await f.evaluate(() => { const d = document.createElement('div'); RiftSettings.open(d, JSON.parse(JSON.stringify(RiftDebug.game.settings)), {apply: () => {}, osLang: () => 'en', nav: 'en'}); const p = d.querySelector('#stRenderer');
			return {text: p && p.textContent, want: RiftBench.shortName(RiftBench.renderer().renderer), soft: RiftBench.renderer().software, warned: !!(p && p.querySelector('.st-wait'))} });
		await f.evaluate(() => { window.__home = RiftDebug.game.star });
		/* 2. an assault in orbit: 12 km off its middle, across, as the assault test comes to it, its fleets out */
		const as = await f.evaluate(() => { const D = RiftDebug, g = D.game, A = RiftAssaults;
			for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) {
				if (x.from != d) continue; const star = RiftGalaxy.lookup(x.system, null); if (!star) continue; g.day = d; D.go(star); if (!g.as) continue;
				const S = g.as.S; window.__asS = S; D.s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); D.s.v = [0, 0, 0]; g.cruise = {on: false, v: 0, charge: 0}; return x.id }
			return null });
		let v2 = [];
		if (as && await until(() => RiftDebug.game.npcs.filter(x => x.asn).length >= 10, 150)) {
			await sleep(1500); v2 = await views(f, k => { const S = window.__asS, s = RiftDebug.s; s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); s.v = [0, 0, 0]; window.__look(S.c, S.up, k) }, 'gl', rR); results.push(sum('rifthelm-assault', v2)) }
		/* 3. 6 km over a surface port, looking out along the ground a little down */
		const sp = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.go(window.__home);
			const sp = (g.surfacePorts || []).find(x => !x.q.lone) || (g.surfacePorts || [])[0]; if (!sp) return null; window.__sp = sp; return sp.q.id });
		let v3 = [];
		if (sp) {
			const over = () => { const sp = window.__sp, at = RiftDebug.surfacePortAt(sp), s = RiftDebug.s, u = at.up; s.p = at.pos.map((v, i) => v + u[i] * 6000); s.v = RiftFlight.frameAt(RiftScene.worldFrame(sp.body), s.p).v; if (RiftDebug.game.cruise) RiftDebug.game.cruise.on = false;
				const e0 = Math.abs(u[2]) < 0.9 ? [u[1], -u[0], 0] : [0, u[2], -u[1]], l = Math.hypot(...e0); return {c: s.p.map((v, i) => v + e0[i] / l * 50000), up: u} };
			await f.evaluate(`window.__over = ${over.toString()}`); await f.evaluate(() => window.__over()); await sleep(2500);
			v3 = await views(f, k => { const o = window.__over(); window.__look(o.c, o.up, k, 0.25) }, 'gl', rR); results.push(sum('rifthelm-surface', v3)) }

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
			if (f) { await f.evaluate(MEASURE_JS); await f.evaluate(() => { window.__yaw0 = FpBattle.cam.yaw }); await sleep(2000) }
			return f };
		const fR = () => FpBattle.R, yaw = k => { FpBattle.cam.yaw = window.__yaw0 + k * 2.0944; FpBattle.g.yaw = FpBattle.cam.yaw };
		f = await battle('koth'); let v4 = [], v5 = [], fpHud = null, fpSet = null;
		if (f) { v4 = await views(f, yaw, 'fpGL', fR); results.push(sum('flashpoint-koth', v4)); fpHud = await f.evaluate(() => ({fps: FpBattle.g.fps, slow: FpBattle.g.slow})) }
		f = await battle('tdm');
		if (f) { v5 = await views(f, yaw, 'fpGL', fR); results.push(sum('flashpoint-tdm', v5)) }
		/* Flashpoint's Settings, from its home screen: the renderer's name */
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast&gpu'));
		f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.click('#fpStart'); f = await until(() => !!document.getElementById('fpContracts'));
		fpSet = await f.evaluate(async () => { FpDebug.settings(); await new Promise(r => setTimeout(r, 300)); const p = document.getElementById('fpRenderer'); return {text: p && p.textContent, want: RiftBench.shortName(RiftBench.renderer().renderer)} });

		const good = r => r && r.frames >= 20 && r.draws > 0 && r.points > 0 && r.build > 0 && !!r.renderer && r.size[0] == SIZE.width && r.size[1] == SIZE.height;
		const byName = n => results.find(r => r.scene == n);
		for (const r of results) console.log('  ' + r.scene + ': ' + r.fps + ' fps, median ' + r.median + ' ms, slowest 1% ' + r.slow1 + ' ms; building ' + r.build + ' ms; ' + Math.round(r.draws) + ' draws, ' + Math.round(r.sets) + ' settings, ' + Math.round(r.points / 1000) + 'k points');
		console.log('  renderer: ' + (results[0] && results[0].renderer) + (results[0] && results[0].software ? ' (software)' : ''));
		ok('1. Rifthelm by the home station: measured at the fixed size, from three views (frames, draws, points, the frame\'s building, the renderer)', good(byName('rifthelm-station')), v1.map(v => v.err || v.frames));
		ok('2. Rifthelm, an assault in orbit with its fleets in view: measured', good(byName('rifthelm-assault')), as ? v2.map(v => v.err || v.frames) : 'no assault found');
		ok('3. Rifthelm, 6 km over a surface port: measured', good(byName('rifthelm-surface')), sp ? v3.map(v => v.err || v.frames) : 'no surface port');
		ok('4. Flashpoint, king of the hill (the open field): measured', good(byName('flashpoint-koth')), v4.map(v => v.err || v.frames));
		ok('5. Flashpoint, team deathmatch (the halls): measured', good(byName('flashpoint-tdm')), v5.map(v => v.err || v.frames));
		ok('6. the frame rate shown with the slowest 1% beside it, in both games (Rifthelm ' + Math.round(hud.fps) + ' fps, ' + Math.round(hud.slow) + ' ms; Flashpoint ' + (fpHud && fpHud.fps) + ', ' + (fpHud && fpHud.slow) + ' ms)',
			hud.fps > 0 && hud.slow > 0 && fpHud && fpHud.fps > 0 && fpHud.slow > 0, {hud, fpHud});
		ok('7. Settings name the renderer, in both games ("' + (set.text || '') + '"), and say when it draws in software', set.text && set.want && set.text.includes(set.want) && set.warned == set.soft && fpSet && fpSet.text && fpSet.text.includes(fpSet.want), {set, fpSet});
		if (OUT) { fs.writeFileSync(OUT, JSON.stringify({when: new Date().toISOString(), size: SIZE, settle: SETTLE, measure: MEASURE, chrome: chip || 'playwright', results}, null, 1)); console.log('  written: ' + OUT) }
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)) }
	await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
