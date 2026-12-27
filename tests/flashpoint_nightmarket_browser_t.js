/* Rifthelm: Flashpoint 0.11.0's Night Market in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md
   Part 4c item 2; Stage B, item 9's second part): the skirmish on the board by the day, on a world with air at its local night;
   the place drawn, its stairs, gallery, hatch and ramp walked by the keys; dark sky, lit market; the bots fighting in it.
     node tests/flashpoint_nightmarket_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8888), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const pg = await br.newPage({viewport: {width: 1000, height: 620}});
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const S = () => pg.evaluate(() => JSON.parse(JSON.stringify(SAVES))), fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		/* (headless Chromium holding the pointer floods itself with mouse moves: refused here, where only keys are pressed) */
		await f.evaluate(() => { Element.prototype.requestPointerLock = () => {} });
		/* the board, a day on at a time until a skirmish in the Night Market is offered */
		const board = async () => { await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers')); return f.evaluate(() => { const o = FpDebug.offers(), t = o.filter(x => x.mode == 'tdm'), i = o.findIndex(x => x.field == 'market'); return {i, fields: t.map(x => x.field), text: i >= 0 ? document.querySelectorAll('.fp-offer')[i].textContent : '', base: i >= 0 ? o[i].base : 0, air: i >= 0 ? !!o[i].P.body.atmo : null, alive: i >= 0 ? !!(o[i].P.body.src && o[i].P.body.src.alive) : null, hour: i >= 0 ? o[i].hour : null, locked: i >= 0 ? o[i].locked : null, day: FpDebug.game.gal.day} }) };
		let b = await board(), seen = new Set(b.fields), days = 0; while (b.i < 0 && days < 4) { await f.click('#fpBack'); await f.evaluate(() => { FpDebug.game.gal.day += 1 }); days++; b = await board(); b.fields.forEach(x => seen.add(x)) }
		await shot('1-board');
		ok('1. a skirmish in the Night Market comes up on the board by the day, on a world with air, at its local night, half the base pay', b.i >= 0 && /Night Market/.test(b.text) && b.air && b.base == 300 && (b.locked || b.hour >= 20 || b.hour <= 4.5), Object.assign({seen: [...seen], days}, b));
		await f.click(`.fp-offer[data-i="${b.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); const when = await f.evaluate(() => (document.getElementById('fpWhen') || {}).textContent || ''); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && FpBattle.S.t < 8 && !document.getElementById('fpBattle').hidden); await sleep(1200);
		const s0 = await f.evaluate(() => ({mode: FpBattle.S.mode, F: FpBattle.S.F.id, ids: FpBattle.R.ids(), fits: FpBattle.S.F.fits(FpBattle.me.x, FpBattle.me.z, FpBattle.me.y), dirt: FpBattle.S.dirt})); await shot('2-start');
		ok('2. the battle is fought in the Night Market: its pieces drawn, nothing of the open field\'s; less dirt than outdoors', s0.mode == 'tdm' && s0.F == 'market' && s0.fits && s0.ids.filter(x => /^hall:market/.test(x)).length > 20 && !s0.ids.some(x => /^(ground|rocks|works|cannon|hall:shafts)/.test(x)) && s0.dirt.rate <= 0.5, {n: s0.ids.length, F: s0.F, dirt: s0.dirt, when});
		/* alone with the place */
		await f.evaluate(() => { const S = FpBattle.S; for (const u of S.units) if (u != FpBattle.me) { u.state = 'pod'; u.podT = 1e9 } });
		const at = (x, z, y, yaw, pitch) => f.evaluate(([x, z, y, yaw, pitch]) => { const u = FpBattle.me; u.x = x; u.z = z; u.y = y; u.vx = u.vz = u.vy = 0; u.onGround = true; FpBattle.cam.yaw = yaw; FpBattle.cam.pitch = pitch || 0; FpBattle.cam.fp = true }, [x, z, y, yaw, pitch]);
		const walk = async (key, test, n) => { await f.evaluate(() => { window.focus() }); await pg.keyboard.down(key); const r = await until(test, n || 60); await pg.keyboard.up(key); f = fr(); return !!r };
		await at(5.5, -10.5, 0, 0); const up = await walk('KeyW', () => FpBattle.me.y > 3.4); await at(8.5, -1.5, 3.5, 0); await walk('KeyW', () => FpBattle.me.z > 4, 40); await sleep(300); await shot('3-gallery');
		const g = await f.evaluate(() => [FpBattle.me.x, FpBattle.me.y, FpBattle.me.z]); ok('3. W climbs the hall\'s stairs to its gallery, and walks along it', up && Math.abs(g[1] - 3.5) < 0.01 && g[2] > 4, g);
		await at(3.5, -3, 0, Math.PI); const down = await walk('KeyW', () => FpBattle.me.y < -3.4, 60); await sleep(400); await shot('4-cellar');
		ok('4. through the hatch in the hall\'s floor, down into the cellar', down, await f.evaluate(() => [FpBattle.me.x, FpBattle.me.y, FpBattle.me.z]));
		await at(5, 21, 0, Math.PI); const ramp = await walk('KeyW', () => FpBattle.me.y < -3.4, 90); ok('5. down the ramp from the plaza to the cellar too', ramp, await f.evaluate(() => [FpBattle.me.x, FpBattle.me.y, FpBattle.me.z]));
		/* the plaza and the street, by night: lit by the lamps, the sky dark */
		await at(-8, -23, 0, Math.PI, -0.05); await sleep(500); await shot('5-plaza');
		const px = async () => { const png = (await pg.screenshot({type: 'png'})).toString('base64'); return pg.evaluate(async q => { const im = new Image(); im.src = 'data:image/png;base64,' + q; await im.decode(); const o = document.createElement('canvas'); o.width = 100; o.height = 62; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 100, 62); const d = x.getImageData(0, 0, 100, 62).data; let top = 0, mid = 0, warm = 0; for (let y = 0; y < 62; y++) for (let i = 0; i < 100; i++) { const k = (y * 100 + i) * 4, l = (d[k] + d[k + 1] + d[k + 2]) / 3; if (y < 8) top += l / 800; else if (y > 28 && y < 50) mid += l / 2100; if (d[k] > d[k + 2] + 30 && d[k] > 90) warm++ } return {top, mid, warm} }, png) };
		const p1 = await px(); ok('6. at night: a dark sky over a lit market, warm light in it', p1.top < 40 && p1.mid > p1.top && p1.warm > 20, p1);
		await at(22, -3, 0, 0, -0.05); await sleep(400); await shot('6-street'); await at(17, -2, 3.5, Math.PI / 2); await sleep(400); await shot('7-roof');
		await at(0, 6, 0, Math.PI, 0.25); await sleep(400); await shot('8-hall');
		/* the bots back, a while of fighting */
		await f.evaluate(() => { for (const u of FpBattle.S.units) if (u.state == 'pod') { u.podT = 0; u.state = 'dead'; u.respawn = 0 } FpBattle.me.state = 'dead'; FpBattle.me.respawn = 0.1; FpBattle.me.lost = 0 });
		f = await until(() => FpBattle.S.t > 40 && FpBattle.S.score.A + FpBattle.S.score.B > 0, 400); await shot('9-fight');
		const fight = await f.evaluate(() => ({t: FpBattle.S.t, s: FpBattle.S.score, inWall: FpBattle.S.units.filter(u => u.state == 'alive' && !FpBattle.S.F.fits(u.x, u.z, u.y, 1.3)).length}));
		ok('7. the bots fight there: kills on the board, nobody in a wall', fight.s.A + fight.s.B > 0 && fight.inWall == 0, fight);
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
