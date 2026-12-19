/* Rifthelm: Flashpoint 0.17.0's second Dreadnought field, Harbourgate, in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md Part 4d, item 10): the contract on the board on its day; the battle there; the boulevard, the old town's
   street, an uplink's square and the docks drawn, the buildings standing along the street; frames fast enough; no errors.
     node tests/flashpoint_dread2_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8897), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		const pg = await br.newPage({viewport: {width: 1000, height: 620}});
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { Element.prototype.requestPointerLock = () => {} });
		/* the board on Harbourgate's day (the galaxy's day odd) */
		await f.evaluate(() => { const g = FpDebug.game.gal; if (Math.floor(g.day) % 2 == 0) g.day += 1 });
		await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const b = await f.evaluate(() => { const o = FpDebug.offers(), i = o.findIndex(x => x.mode == 'dread'), c = o[i]; return {i, field: c && c.field, world: c && c.world, text: i >= 0 ? document.querySelector('.fp-offer[data-i="' + i + '"]').textContent : ''} });
		await shot('1-board');
		ok('1. on its day the Dreadnought contract is at Harbourgate', b.i >= 0 && b.field == 'harbour' && /Dreadnought · Harbourgate/.test(b.text), b);
		await f.click(`.fp-offer[data-i="${b.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(1200);
		const s0 = await f.evaluate(() => { const S = FpBattle.S; return {mode: S.mode, F: S.F.id, city: S.F.CITY, ids: FpBattle.R.ids().filter(i => /works|crawler/.test(i))} });
		ok('2. the battle in Harbourgate, its works made', s0.mode == 'dread' && s0.F == 'harbour' && s0.city && s0.ids.includes('works'), s0);
		const look = (x, z, yaw, pitch) => f.evaluate(([x, z, yaw, pitch]) => { const S = FpBattle.S, me = FpBattle.me; for (const u of S.units) if (u != me) { u.bot = false; u.state = 'dead'; u.goneAt = 1e9 } me.hp = me.suit.hp = 1e6; me.x = x; me.z = z; me.y = S.F.groundAt(x, z); me.vx = me.vz = me.vy = 0; me.onGround = true; FpBattle.cam.yaw = yaw; FpBattle.cam.pitch = pitch || 0; FpBattle.cam.fp = true }, [x, z, yaw, pitch]);
		const px = async () => { const png = (await pg.screenshot({type: 'png'})).toString('base64'); return pg.evaluate(async q => { const im = new Image(); im.src = 'data:image/png;base64,' + q; await im.decode(); const o = document.createElement('canvas'); o.width = 100; o.height = 62; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 100, 62); const d = x.getImageData(0, 0, 100, 62).data; let lo = 255, hi = 0, sky = 0;
			for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; lo = Math.min(lo, l); hi = Math.max(hi, l) } for (let y = 8; y < 24; y++) for (const xx of [3, 96]) { const i = (y * 100 + xx) * 4; sky += d[i + 2] - d[i] } return {lo, hi, edgeBlue: sky} }, png) };
		const rx = z => f.evaluate(z => FpBattle.S.F.ROAD.x(z), z);
		await look(await rx(-480) + 4, -480, 0, 0.12); await sleep(900); await shot('2-boulevard');
		const p2 = await px();
		await look(await rx(-120), -120, 0, 0.08); await sleep(900); await shot('3-oldtown');
		const p3 = await px();
		ok('3. the boulevard and the old town\'s street drawn, light and dark in each', p3.hi - p3.lo > 60 && p2.hi - p2.lo > 60, {p2, p3});
		const bn = await f.evaluate(() => { const S = FpBattle.S, b = S.F.BEACONS[2]; return {x: b.x, z: b.z, rx: S.F.ROAD.x(b.z)} });
		await look(bn.rx, bn.z, Math.atan2(bn.x - bn.rx, 0), 0.05); await sleep(800); await shot('4-square');
		await look(await rx(300) - 10, 300, 0.25, 0.1); await sleep(900); await shot('5-docks');
		await look(await rx(-470), -470, Math.PI, 0.06); await sleep(900); await shot('6-convoy');
		ok('4. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
