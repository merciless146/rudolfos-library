/* Rifthelm: Flashpoint 0.10.0's team deathmatch in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md Part 4c; Stage B, item 9): skirmishes on the contract board, Drift Shafts drawn (its near plane
   brought in, nothing of the open field), the score on the HUD, the stairs climbed by the keys, the next clone's fitting
   picked while terminated, the 75th kill, the pay slip (half a battle's base and standing, nothing for the war), leaving one;
   and a battle on the open field after it as it was.
     node tests/flashpoint_tdm_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8884), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		const m0 = await f.evaluate(() => JSON.parse(JSON.stringify(FpDebug.game.m)));
		const board = async () => { await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers')); return f.evaluate(() => { const o = FpDebug.offers(), i = o.findIndex(x => x.field == 'shafts'); if (i < 0) return {i, koth: o.findIndex(x => x.mode != 'tdm')}; return {i, n: o.filter(x => x.mode == 'tdm').length, text: document.querySelectorAll('.fp-offer')[i].textContent, base: o[i].base, Ts: o[i].P.body.src.Ts, koth: o.findIndex(x => x.mode != 'tdm')} }) };
		/* (0.11.0) the skirmish's place goes by the day: a day on at a time until Drift Shafts is offered */
		let b = await board(); for (let d = 0; b.i < 0 && d < 3; d++) { await f.click('#fpBack'); await f.evaluate(() => { FpDebug.game.gal.day += 1 }); b = await board() } await shot('1-board');
		ok('1. the contract board offers skirmishes too: team deathmatch at Drift Shafts, on a cold world, half the base pay', b.i > 0 && b.n >= 1 && b.n <= 2 && /Skirmish at/.test(b.text) && /Team deathmatch · Drift Shafts/.test(b.text) && /300 SU/.test(b.text) && b.base == 300 && b.Ts < 275, b);
		const fight = async i => { await f.click(`.fp-offer[data-i="${i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy'); f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && FpBattle.S.t < 8 && !document.getElementById('fpBattle').hidden) };
		const warEv0 = await f.evaluate(() => JSON.stringify(FpDebug.game.gal.world.warEvents));
		await fight(b.i); await sleep(1200);
		const s0 = await f.evaluate(() => ({mode: FpBattle.S.mode, F: FpBattle.S.F.id, ids: FpBattle.R.ids(), y: FpBattle.me.y, fits: FpBattle.S.F.fits(FpBattle.me.x, FpBattle.me.z, FpBattle.me.y)})); await shot('2-start');
		ok('2. the battle is fought in Drift Shafts: its pieces drawn, none of the open field\'s, its cannon\'s or its carriers\'', s0.mode == 'tdm' && s0.F == 'shafts' && s0.fits && s0.ids.filter(x => /^hall:shafts/.test(x)).length > 20 && !s0.ids.some(x => /^(ground|rocks|works|cannon)/.test(x)), {n: s0.ids.length, y: s0.y});
		/* alone with the place: everyone else out of it */
		await f.evaluate(() => { const S = FpBattle.S; for (const u of S.units) if (u != FpBattle.me) { u.state = 'pod'; u.podT = 1e9 } const u = FpBattle.me; u.x = 8.5; u.z = -10; u.y = 0; u.vx = u.vz = 0; FpBattle.cam.yaw = 0; FpBattle.cam.pitch = 0; FpBattle.cam.fp = true });
		await f.evaluate(() => { window.focus() }); await pg.keyboard.down('KeyW'); const up = await until(() => FpBattle.me.y > 3.4, 60); await pg.keyboard.up('KeyW'); await shot('3-up');
		ok('3. W climbs the hall\'s stairs to the walkway', !!up, await fr().evaluate(() => [FpBattle.me.x, FpBattle.me.y, FpBattle.me.z])); f = fr();
		/* the nose against a wall: the wall fills the view, nothing seen through it */
		await f.evaluate(() => { const u = FpBattle.me; u.x = 0.5; u.z = 14.35; u.y = 0; u.vx = u.vz = 0; FpBattle.cam.yaw = Math.PI; FpBattle.cam.pitch = 0 }); await sleep(500); await shot('4-wall');
		const png = (await pg.screenshot({type: 'png', clip: {x: 250, y: 120, width: 200, height: 160}})).toString('base64');
		const flat = await pg.evaluate(async q => { const im = new Image(); im.src = 'data:image/png;base64,' + q; await im.decode(); const o = document.createElement('canvas'); o.width = 40; o.height = 32; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 40, 32); const d = x.getImageData(0, 0, 40, 32).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4) { lo = Math.min(lo, d[i + 1]); hi = Math.max(hi, d[i + 1]) } return hi - lo }, png);
		ok('4. up against a wall, the wall fills the view: nothing is seen through it', flat < 70, flat);
		/* terminated: another fitting picked for the next clone */
		const picked = await (async () => { await f.evaluate(() => { const m = FpDebug.game.m; if (m.fits.length < 2) throw new Error('one fitting'); const u = FpBattle.me; u.state = 'dead'; u.lost = 1; u.lostBy = {[u.fit]: 1}; u.respawn = 3; u.termAt = FpBattle.S.t }); await until(() => !document.getElementById('fpSpawn').hidden, 30);
			const t = await f.evaluate(() => ({n: document.querySelectorAll('#fpSpawn button[data-fit]').length, relay: document.querySelectorAll('#fpSpawn button[data-sp]').length, on: document.querySelector('#fpSpawn button.on').dataset.fit, was: FpBattle.me.fit})); await shot('5-clone'); const to = t.was == 0 ? 1 : 0; await pg.keyboard.press('Digit' + (to + 1)); await sleep(200); t.now = await f.evaluate(() => document.querySelector('#fpSpawn button.on').dataset.fit); t.to = to; f = await until(() => FpBattle.me.state == 'alive', 100); Object.assign(t, await f.evaluate(() => ({fit: FpBattle.me.fit, relay2: FpBattle.S.F.RELAYS.some(r => r.side == 'A' && Math.hypot(r.x - FpBattle.me.x, r.z - FpBattle.me.z) < 13), hp: FpBattle.me.suit.hp}))); return t })();
		ok('5. terminated: the saved fittings offered (no relay to choose), a number key picks one, and the clone comes back in it by a relay of its side', picked.n >= 2 && picked.relay == 0 && +picked.on == picked.was && +picked.now == picked.to && picked.fit == picked.to && picked.relay2, picked);
		/* the 75th */
		await f.evaluate(() => { const S = FpBattle.S; S.score.A = 74; S.score.B = 60; const e = S.units[8], u = FpBattle.me; e.state = 'alive'; e.bot = false; e.x = u.x; e.z = u.z - 4; e.y = 0; e.sh = 0; e.hp = 1; e.phase = 0; S.bolts.push({side: 'A', x0: e.x, y0: 1, z0: e.z, x1: e.x, y1: 1, z1: e.z, t0: S.t - 1, dur: 0, target: e.id, from: u.id, dmg: 99, ray: true}) });
		f = await until(() => FpBattle.S.over > 0, 60); await sleep(500); await shot('6-victory');
		const end = await f.evaluate(() => ({w: FpBattle.S.winner, how: FpBattle.S.how, s: FpBattle.S.score, k: FpBattle.me.pts.kills})); ok('6. the 75th kill wins it', end.w == 'A' && end.how == 'score' && end.s.A == 75 && end.k == 1, end);
		f = await until(() => !!document.getElementById('fpSlip'), 120); await sleep(400); await shot('7-slip');
		const slip = await f.evaluate(() => ({t: document.getElementById('ovBody').textContent, dt: [...document.querySelectorAll('#fpSlip dt')].map(x => x.textContent), dd: [...document.querySelectorAll('#fpSlip dd')].map(x => x.textContent), m: JSON.parse(JSON.stringify(FpDebug.game.m)), war: JSON.stringify(FpDebug.game.gal.world.warEvents)}));
		ok('7. the pay slip: 75 kills to 60, half a battle\'s base, won +100%, no objective share; standing +10; the war where it was', /75 kills to 60/.test(slip.t) && slip.dd[0] == '300 SU' && slip.dd[1] == '300 SU' && !slip.dt.some(x => /Objective/.test(x)) && slip.m.rep[m0.origin] == m0.rep[m0.origin] + 10 && slip.m.rec.wins == 1 && slip.war == warEv0, {t: slip.t, rep: [m0.rep[m0.origin], slip.m.rep[m0.origin]]});
		/* leaving one */
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')); b = await board(); for (let d = 0; b.i < 0 && d < 3; d++) { await f.click('#fpBack'); await f.evaluate(() => { FpDebug.game.gal.day += 1 }); b = await board() } await fight(b.i);
		await f.evaluate(() => FpBattle.pause()); f = await until(() => !!document.getElementById('fpLeave')); await f.click('#fpLeave'); await f.click('#fpLeave'); f = await until(() => /You left the battle/.test((document.getElementById('ovT') || {}).textContent || ''));
		await sleep(400); const sv = (await S())['rifthelm-merc-1']; ok('8. leaving a skirmish: no pay, standing −5', sv.rep[m0.origin] == m0.rep[m0.origin] + 5 && /−5/.test(await f.evaluate(() => document.getElementById('ovBody').textContent)), sv.rep[m0.origin]);
		/* the open field after it */
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')); b = await board(); await fight(b.koth); await sleep(800); await shot('8-koth');
		const k = await f.evaluate(() => ({mode: FpBattle.S.mode, ids: FpBattle.R.ids(), close: !!FpBattle.S.F.CLOSE})); ok('9. king of the hill after it, on the open field as before', k.mode == 'koth' && !k.close && ['t0.0:gf', 't0.0:gc', 'works', 'cannonBase', 'carrierA'].every(x => k.ids.includes(x)) && k.ids.some(x => /^t\d\.\d:rf$/.test(x))   /* (0.11.1: the ground and rocks in squares) */, k.ids.length);
		ok('10. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
