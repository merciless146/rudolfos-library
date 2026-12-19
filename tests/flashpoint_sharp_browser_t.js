/* Rifthelm: Flashpoint 0.19.2's resolution and sharpening, in Chromium (Playwright) as the Rudolf OS desktop opens it (the owner's
   report of 2026-12-19: a battle soft even at 100%). On a graphics card (the test's software renderer taken as one, ?gpu) the
   battle's canvas is the screen's own pixels at every resolution, the scene drawn at the resolution's share of them and
   sharpened onto it, more the lower; over 100%, drawn larger; automatic resolution never under 70% of the player's; a software
   renderer keeps its small canvas; the settings offer sharpening and up to 150%; the picture drawn; no errors.
     node tests/flashpoint_sharp_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8903), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpt-'));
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
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}else reply({})});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const pg = await br.newPage({viewport: {width: 1100, height: 640}, deviceScaleFactor: 1.5});
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const f0 = () => pg.frames().find(x => x.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		const open = async (q, res, sharp) => { await pg.evaluate(q => go('www/flashpoint/index.html?game=flashpoint&debug&fast' + q), q);
			let f = await until(() => !!document.querySelector('#ovBody button[data-new], #fpContracts'));
			if (await f.evaluate(() => !!document.querySelector('#ovBody button[data-new="0"]'))) { await f.click('#ovBody button[data-new="0"]'); f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]'); f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade'); await f.click('#fpStart') }
			else { const cont = await f.evaluate(() => !!document.querySelector('#ovBody button[data-id]')); if (cont) { await f.click('#ovBody button[data-id]') } }
			f = await until(() => !!document.getElementById('fpContracts'));
			await f.evaluate(([r, s]) => { const g = FpDebug.game.fs.graphics; g.res = r; g.autoRes = false; g.sharp = s }, [res, sharp]);
			await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer'); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
			f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(1500);
			const png = (await pg.screenshot({type: 'png'})).toString('base64');   /* (the picture as shown: a WebGL canvas reads back blank) */
			const px = await pg.evaluate(async q => { const im = new Image(); im.src = 'data:image/png;base64,' + q; await im.decode(); const o = document.createElement('canvas'); o.width = 64; o.height = 36; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; lo = Math.min(lo, l); hi = Math.max(hi, l) } return {lo, hi} }, png);
			return Object.assign(px, await f.evaluate(() => { const c = document.getElementById('fpGL'), V = FpBattle.V; return {w: c.width, h: c.height, cw: Math.round(innerWidth * Math.min(2, devicePixelRatio)), scale: V && V.scale, sharpen: V && V.sharpen, sw: FpBattle.R.software} })) };
		const a = await open('&gpu', 100, 'auto'), b = await open('&gpu', 70, 'auto'), c = await open('&gpu', 150, 'off'), d = await open('', 100, 'auto');
		ok('1. on a graphics card at 100%: the canvas is the screen\'s own pixels (no longer capped at 1,600 across), drawn whole, lightly sharpened', a.w == a.cw && a.scale == 1 && a.sharpen > 0 && a.sharpen < 0.3 && a.hi - a.lo > 40, a);
		ok('2. at 70%: still the screen\'s pixels, the scene drawn at 70% of them and sharpened more', b.w == b.cw && Math.abs(b.scale - 0.7) < 1e-6 && b.sharpen > 0.45 && b.hi - b.lo > 40, b);
		ok('3. at 150%: drawn larger than the screen and brought down to it; sharpening off when asked', c.w == c.cw && Math.abs(c.scale - 1.5) < 1e-6 && c.sharpen === 0 && c.hi - c.lo > 40, c);
		ok('4. a software renderer keeps its small canvas, stretched as before', d.sw && d.w < d.cw && d.scale === undefined, d);
		const st = await f0().evaluate(() => { const g = RiftFpSettings.sanitise({graphics: {res: 400, sharp: 'ultra'}}, ['en']).graphics, src = String(RiftFpSettings.open || ''); return {res: g.res, sharp: g.sharp} }).catch(e => String(e));
		ok('5. the settings: resolution up to 150%, sharpening auto by default', st.res == 150 && st.sharp == 'auto', st);
		ok('6. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
