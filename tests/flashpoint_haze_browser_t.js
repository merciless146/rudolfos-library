/* Flashpoint, Stage D Part D10 item 2, in Chromium (Playwright): coloured haze on worlds of odd air (docs/plan-flashpoint.md Part 1c,
   item 6; fp-sky.js AIR, HAZE). A battle whose world, hour and weather are the test's own: a world each of carbon dioxide, methane and
   sulphur, beside the same haze in white, by day, at night, and at low quality. What is measured is the picture itself.
     node tests/flashpoint_haze_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8883), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fphz-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" allow="gamepad" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const ctx = await br.newContext({viewport: {width: 1100, height: 680}});
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade Morrow'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy'));
		/* the test's own worlds and weather: one world of each odd air, in a haze, at noon and at midnight */
		await f.evaluate(() => {
			const K = RiftFpSky, real = {at: K.at, stars: K.stars, glow: K.glow, wxAt: K.wxAt}, all = []; for (const w of RiftFactions.wars()) for (const s of w.systems) for (const p of RiftGalaxy.system(s.star).planets) all.push({star: s.star, p});
			const SKY = window.TSKY = {air: null, W: null, w: {}}; for (const k of Object.keys(K.AIR)) { const x = all.find(x => x.p.air == k && x.p.type == 'Exotic' && !x.p.locked && x.p.bars > 0.5), P = K.place(x.star, x.p.name, 7, 200); SKY.w[k] = {P, 12: K.when(P, 200, 13), 0: K.when(P, 200, 0)} }
			window.put = (k, hour, kind, white) => { const w = SKY.w[k]; SKY.P = w.P; SKY.day = w[hour]; SKY.W = {kind, next: kind, at: 1e9, air: white ? null : K.AIR[k]}; w.P.scene.day = null }; put('sulphur', 12, 'haze');
			K.at = () => real.at(SKY.P, SKY.day, 0, real.wxAt(SKY.W, 0)); K.stars = (P, l) => real.stars(SKY.P, l); K.glow = () => real.glow(SKY.P); K.wxAt = () => real.wxAt(SKY.W, 0) });
		await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden);
		/* two soldiers stand ahead, 14 and 45 m off, the rest out of the way; the view along the field, a little up */
		await f.evaluate(() => { const {S, me, cam} = FpBattle; let n = 0; const at = [[2, 66], [-4, 35]]; cam.fp = true; window.keep = setInterval(() => { n = 0; for (const u of S.units) { u.hp = 100; u.phase = 0; if (u != me) { const q = at[n++]; u.x = q ? q[0] : u.side == 'A' ? 120 + u.i : -120 - u.i; u.z = q ? q[1] : 120; u.vx = u.vz = 0; u.cd = 9; u.aim = null } } me.x = 0; me.z = 80; me.lamp = false; cam.yaw = Math.PI; cam.pitch = 0.1 }, 15) });
		/* the picture's own colours: the sky's upper part, the far ground at the horizon, the ground near by */
		const pic = async (name, k, hour, kind, white, lite) => { await f.evaluate(a => { put(...a.slice(0, 4)); FpBattle.V.lite = a[4] }, [k, hour, kind, white, !!lite]); await sleep(3200);
			const d = await f.evaluate(async () => { const R = FpBattle.R, was = R.frame; let out = null; await new Promise(res => { R.frame = q => { const r = was.call(R, q); if (!out) { const src = [...document.querySelectorAll('canvas')].find(k => k.getContext('webgl2')), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 40; const box = (y0, y1) => { x.drawImage(src, src.width * 0.05, src.height * y0, src.width * 0.9, src.height * (y1 - y0), 0, 0, 40, 40); const a = x.getImageData(0, 0, 40, 40).data, s = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) s[j] += a[i + j] / 1600; return s.map(v => Math.round(v * 10) / 10) }; out = {up: box(0, 0.15), far: box(0.4, 0.52), ground: box(0.72, 0.95)}; res() } return r } }); R.frame = was; return out });
			if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, name + '.png')}) } return d };
		const top = c => Math.max(...c), warm = c => c[2] / (c[0] || 1), lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], N = {};
		for (const [s, k] of [['co2', 'carbon-dioxide'], ['methane', 'methane'], ['sulphur', 'sulphur']]) { N[s] = {white: await pic(s + '-white', k, 12, 'haze', true), noon: await pic(s + '-noon', k, 12, 'haze'), night: await pic(s + '-night', k, 0, 'haze'), nightWhite: await pic(s + '-night-white', k, 0, 'haze', true)} }
		const blue = (a, b, where) => warm(a[where]) < warm(b[where]) * 0.9;
		ok('1. by day a haze on a world of odd air colours the sky, the distance and the ground; each air in its own colour', ['co2', 'methane', 'sulphur'].every(s => blue(N[s].noon, N[s].white, 'up') && blue(N[s].noon, N[s].white, 'far') && warm(N[s].noon.ground) < warm(N[s].white.ground)) && warm(N.methane.noon.far) < warm(N.sulphur.noon.far) && warm(N.sulphur.noon.far) < warm(N.co2.noon.far) && N.sulphur.noon.far[1] / N.sulphur.noon.far[0] > N.methane.noon.far[1] / N.methane.noon.far[0] + 0.1, N);
		ok('2. about as bright as a white one (within a fifth, as the eye has it)', ['co2', 'methane', 'sulphur'].every(s => Math.abs(lum(N[s].noon.far) / lum(N[s].white.far) - 1) < 0.2 && Math.abs(lum(N[s].noon.ground) / lum(N[s].white.ground) - 1) < 0.2), N);
		ok('3. at night it is dark', ['co2', 'methane', 'sulphur'].every(s => top(N[s].night.up) < 60 && top(N[s].night.far) < 70 && top(N[s].night.far) < top(N[s].noon.far) * 0.5), N);
		const clear = await pic('sulphur-clear', 'sulphur', 12, 'clear'), clear0 = await pic('sulphur-clear-white', 'sulphur', 12, 'clear', true); ok('4. the same world on a clear day looks as it did', ['up', 'far', 'ground'].every(w => clear[w].every((v, i) => Math.abs(v - clear0[w][i]) < 4)), {clear, clear0});
		const low = await pic('sulphur-low', 'sulphur', 12, 'haze', false, true); ok('5. at low quality too', ['up', 'far'].every(w => low[w].every((v, i) => Math.abs(v - N.sulphur.noon[w][i]) < 14)), {low, n: N.sulphur.noon});
		ok('6. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
