/* Rifthelm's low-power mode (0.5.3), measured in Chromium (Playwright) with its CPU slowed four times (DevTools'
   throttling) on a phone (390 × 844 at 3 device pixels to the CSS pixel, touch): the 3D view's pixels, the frames drawn
   and the game's own time against the clock, off and on; Auto turns it on for a phone and leaves a desktop as it was.
     node tests/rifthelm_power_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8814), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'er-power-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh;display:block"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}});
document.getElementById('f').src='www/index.html?'+(location.hash.slice(1)||'debug');</script>`);
async function frame(pg, test) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < 400; i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) }
	return fr();
}
const ready = () => !!(window.RiftDebug && RiftDebug.s && !document.getElementById('load'));
/* over ms: frames the browser offered, the 3D view's frames drawn (its draw calls), and game seconds per real second */
const measure = (f, ms) => f.evaluate(ms => new Promise(res => {
	const g = RiftDebug.game, gl = document.getElementById('gl'), t0 = performance.now(), gt0 = g.t; let raf = 0, drawn = 0, last = g.fpsAt;
	const tick = () => { raf++; if (g.fpsAt != last) { drawn++; last = g.fpsAt } if (performance.now() - t0 < ms) requestAnimationFrame(tick); else { const s = (performance.now() - t0) / 1000; res({raf: raf / s, drawn: drawn / s, gameRate: (g.t - gt0) / s, px: gl.width * gl.height, w: gl.width, h: gl.height}) } };
	requestAnimationFrame(tick);
}), ms);
const setPower = (f, v) => f.evaluate(v => { RiftDebug.game.settings.graphics.power = v; RiftDebug.applySettings && RiftDebug.applySettings('graphics') }, v);

(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		/* a phone: 390 × 844, 3 device pixels to the CSS pixel, the CPU four times slower */
		const ctx = await br.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 3, hasTouch: true, isMobile: true});
		const pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html#debug&power=0&spawn=2500`);
		const f = await frame(pg, ready); await sleep(1500);
		const auto = await f.evaluate(() => ({power: RiftDebug.game.settings.graphics.power, phone: RiftDebug.game.phone, low: RiftDebug.lowPower()}));
		ok('1. Auto: on a phone (a touch screen, its short side under 600 px) low-power mode is on', auto.power == 'auto' && auto.phone && auto.low, auto);
		await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
		await setPower(f, 'off'); await sleep(2500);
		const off = await measure(f, 6000);
		await setPower(f, 'on'); await sleep(2500);
		const on = await measure(f, 6000);
		await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1});
		/* the view's size alone, without the automatic resolution */
		const size = async v => { await f.evaluate(v => { RiftDebug.game.settings.graphics.autoRes = false; RiftDebug.game.settings.graphics.power = v; RiftDebug.applySettings('graphics') }, v); await sleep(2600); return f.evaluate(() => [document.getElementById('gl').width, document.getElementById('gl').height]) };
		const szOff = await size('off'), szOn = await size('on');
		console.log('  off: ' + JSON.stringify(off) + '\n  on:  ' + JSON.stringify(on));
		ok('2. on: the 3D view at the CSS pixels times 0.8 (312 × 675, not the device\'s 1170 × 2532): a fourteenth of the pixels (the automatic resolution aside)', szOn[0] == 312 && szOn[1] == 675 && szOff[0] == 1170 && szOff[1] == 2532, {szOff, szOn});
		ok('3. with the CPU four times slower (and the automatic resolution on, as it is by default), low-power mode keeps the game running better: more of the browser\'s frames go by (the main thread has room), and the game keeps time at least as well', on.raf > off.raf * 1.2 && on.gameRate >= off.gameRate * 0.95, {off, on});
		/* the clock itself, for browsers giving any number of frames: never over 30, and not far under when there are enough */
		const clock = await f.evaluate(() => [20, 31.5, 33, 35, 48, 60, 75, 120, 144].map(hz => { let due = 0, n = 0; for (let i = 0; i < hz * 60; i++) { const d = RiftDebug.drawDue(due, 1000 + i * 1000 / hz); if (d != null) { due = d; n++ } } return [hz, n / 60] }));
		ok('3b. its clock draws at most 30 frames a second whatever the browser gives (a browser giving 32 to 35 too), and all of them under 30', clock.every(([hz, n]) => n <= 30.1 && n >= Math.min(hz, 30) - 1), clock);
		/* unthrottled (the browser offering 60 frames a second): 30 drawn, by the clock */
		const free = await measure(f, 3000);
		/* (a runner too busy to give the page 45 frames a second can't show the halving: the cap is still checked, and the
		   rest said to be unmeasured rather than failed, as on GitHub's runner on 2026-12-14, 28 frames a second) */
		if (free.raf > 45) ok('4. it draws at most 30 frames a second, by the clock (about every other frame at 60 Hz; so too at 120 Hz)', on.drawn <= 31.5 && free.drawn <= 31.5 && free.drawn > 24, {on, free});
		else { ok('4. it draws at most 30 frames a second (the browser itself gave only ' + free.raf.toFixed(0) + ' a second here, so the halving is unmeasured)', on.drawn <= 31.5 && free.drawn <= 31.5 && free.drawn <= free.raf + 0.5, {on, free}); console.log('NOTE 4: the browser gave ' + free.raf.toFixed(1) + ' frames a second: too few to measure the halving') }
		const det = await f.evaluate(() => ({quality: RiftDebug.quality}));
		ok('5. on, the models are the low-detail ones', det.quality == 'low', det);
		await ctx.close();
		/* asteroids: a duel's field, off and on (the small ones, under 40 m, only within 5 km; the rest within 15 km) */
		const ctx3 = await br.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}), pg3 = await ctx3.newPage();
		await pg3.goto(`http://127.0.0.1:${PORT}/desk.html#debug&duel`);
		const f3 = await frame(pg3, () => !!document.querySelector('#ovBody input[name=duelShip]'));
		await f3.click('#ovBtns button.primary'); await sleep(1500);
		const rocks = async v => { await setPower(f3, v); await sleep(800); return f3.evaluate(() => RiftDebug.game.lod.rocks) };
		const rOff = await rocks('off'), rOn = await rocks('on'), total = await f3.evaluate(() => RiftDebug.game.rocks.length);
		ok('5b. in a duel\'s asteroid field, low-power mode draws fewer asteroids (the far and the small ones left out)', rOff > 0 && rOn < rOff && rOff <= total, {total, rOff, rOn});
		await ctx3.close();
		/* a desktop: Auto leaves it as it was (full resolution, every frame, the models at the Quality setting) */
		const ctx2 = await br.newContext({viewport: {width: 1280, height: 720}}), pg2 = await ctx2.newPage();
		await pg2.goto(`http://127.0.0.1:${PORT}/desk.html#debug&power=0&spawn=2500`);
		const f2 = await frame(pg2, ready); await sleep(1500);
		await f2.evaluate(() => { RiftDebug.game.settings.graphics.autoRes = false; RiftDebug.applySettings('graphics') }); await sleep(2600);
		const d = await measure(f2, 3000), dd = await f2.evaluate(() => ({low: RiftDebug.lowPower(), phone: RiftDebug.game.phone, quality: RiftDebug.quality}));
		ok('6. a desktop (1280 × 720, a mouse): Auto leaves low-power mode off; the 3D view at full resolution, drawn every frame, the models at high detail', !dd.low && !dd.phone && dd.quality == 'high' && d.w == 1280 && d.h == 720 && d.drawn > d.raf * 0.9, {d, dd});
		await ctx2.close();
	} catch (e) { ok('the run', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill() }
	fs.rmSync(W, {recursive: true, force: true});
	console.log(`\n${P}/${P + F} passed`);
	process.exit(F ? 1 : 0);
})();
