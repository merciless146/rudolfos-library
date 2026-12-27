/* Rifthelm: Flashpoint's first battle (0.1.0; its sky 0.2.0) in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md Stage A, items 2 to 5): a mercenary's contract board, the fitting, the queue against bots,
   the battle (the renderer, the HUD, the controls moving the soldier and firing), pausing and leaving (no pay, standing
   down), a battle fought to its end and its pay slip (paid into the wallet in the employer's currency, standing moved,
   the record kept), and the battle on a phone's screen with touch's buttons.
     node tests/flashpoint_battle_browser_t.js [PORT] [SHOTDIR] */
const FPV = /const BUILD = \{name: 'Rifthelm: Flashpoint', version: '([^']+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint/flashpoint.js'), 'utf8'))[1];   /* Flashpoint's own version */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8862), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpb-'));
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
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const S = () => pg.evaluate(() => JSON.parse(JSON.stringify(SAVES)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		/* a mercenary: Flashpoint chosen, the first home power, the defaults */
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade Morrow'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		const day0 = (await S())['rifthelm-galaxy'].day;
		const h0 = await f.evaluate(() => ({build: document.querySelector('.build').textContent, rec: document.getElementById('fpRec').textContent, m: JSON.parse(JSON.stringify(FpDebug.game.m))}));
		ok('1. Flashpoint: the mercenary\'s screen offers Contracts, and shows their record (no battles yet)', h0.build == 'Rifthelm: Flashpoint ' + FPV && /^0 fought, 0 won/.test(h0.rec) && h0.m.rec && h0.m.rec.battles == 0, h0);
		/* the contract board */
		await f.click('#fpContracts');
		f = await until(() => !!document.getElementById('fpOffers') || /No one is hiring/.test(document.getElementById('ovBody').textContent));
		const board = await f.evaluate(() => ({n: document.querySelectorAll('.fp-offer').length, first: document.querySelector('.fp-offer') && document.querySelector('.fp-offer').textContent, offers: FpDebug.offers().map(o => ({side: o.side, code: o.code, g: o.g, hour: o.hour, wx: o.W && o.W.kind}))}));
		const o0 = board.offers[0], code = o0 && o0.code;
		ok('2. the contract board: offers from the home power\'s wars, each a front system and a world there, king of the hill at Frostgate Crag, its local time and weather (with two tours, a Dreadnought, the two skirmishes and Bulwark, twelve at most; 0.23.0: and up to four from the port\'s allies and neighbours), the base pay in the employer\'s currency and in SU',
			board.n >= 1 && board.n <= 16 && o0.side == h0.m.origin && /King of the hill/.test(board.first) && /(\d\d:\d\d local|Locked world)/.test(board.first) && new RegExp(code).test(board.first) && /600 SU/.test(board.first) && o0.g >= 0.4 && o0.g <= 1.6, board);
		await shot('1-contracts');
		await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy'));
		const fit = await f.evaluate(() => document.getElementById('ovBody').textContent);
		ok('3. the fitting (0.3.0): a medium assault frame, its plan and slots, the shield, armour, pulse carbine, pulse pistol, grenades and nanite injector', /Medium assault frame/.test(fit) && /Pulse carbine/.test(fit) && /Pulse pistol/.test(fit) && /Nanite injector/.test(fit), fit.slice(0, 200));
		await shot('2-fitting');
		await f.click('#fpDeploy');
		f = await until(() => !!document.querySelector('.fp-roster'), 50);
		const roster = f && await f.evaluate(() => ({a: document.querySelectorAll('.fp-roster div:first-child span').length, b: document.querySelectorAll('.fp-roster div:last-child span').length, me: document.querySelector('.fp-roster .me').textContent}));
		ok('4. the queue against bots: eight a side, the mercenary among their side', roster && roster.a == 8 && roster.b == 8 && roster.me == 'Kade Morrow', roster);
		/* the battle */
		f = await until(() => window.FpBattle && document.getElementById('fpGL') && !document.getElementById('fpBattle').hidden);
		await until(() => FpBattle.S.t > 0.5, 200); await sleep(1000);   /* (it runs: a slow machine draws its first frames slower than a second and a half) */
		const b0 = await f.evaluate(() => { const d = FpBattle; return {t: d.S.t, units: d.S.units.length, me: d.me.id, name: d.me.name, x: d.me.x, z: d.me.z, R: d.R.kind, w: document.getElementById('fpGL').width, hud: document.getElementById('fpHUD').width} });
		ok('5. the battle runs: sixteen soldiers, the player one of them, drawn by Rifthelm\'s own renderer (WebGL 2) with the HUD over it', b0.t > 0.5 && b0.units == 16 && b0.me == 'A1' && b0.name == 'Kade Morrow' && b0.R == 'webgl' && b0.w > 100 && b0.hud > 100, b0);
		await shot('3-battle');
		/* the canvas has something on it: the picture isn't one colour */
		const png = (await pg.screenshot({type: 'png'})).toString('base64');
		const px = await pg.evaluate(async b => { const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); const o = document.createElement('canvas'); o.width = 64; o.height = 36; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data, set = new Set(); for (let i = 0; i < d.length; i += 4) set.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return set.size }, png);
		ok('6. the field is drawn (sky, ground, soldiers: many colours)', px > 12, px);
		/* the controls: W held moves the soldier; the mouse fires (pointer lock or not) */
		await pg.mouse.move(550, 340);
		const before = await f.evaluate(() => ({x: FpBattle.me.x, z: FpBattle.me.z, mag: FpBattle.me.ammo.carbine.mag}));
		await pg.keyboard.down('KeyW'); await pg.mouse.down(); await sleep(1600); await pg.mouse.up(); await pg.keyboard.up('KeyW'); await sleep(300);
		const after = await f.evaluate(() => ({x: FpBattle.me.x, z: FpBattle.me.z, mag: FpBattle.me.ammo.carbine.mag, res: FpBattle.me.ammo.carbine.res, shots: FpBattle.S.bolts.length, state: FpBattle.me.state}));
		const moved = Math.hypot(after.x - before.x, after.z - before.z);
		ok('7. the controls: W moves the soldier ahead, the mouse button fires the carbine (its rounds go down)', moved > 2.5 && (after.mag < before.mag || after.res < 192 || after.state != 'alive'), {before, after, moved});
		await shot('4-moved');
		/* (0.4.1, the owner's report: on the native desktop the mouse was never locked) the click took it here (Chromium grants
		   it on mousedown); where an engine refuses it, the mouse still looks, and the pointer at an edge keeps turning */
		const lk = await f.evaluate(() => ({locked: document.pointerLockElement && document.pointerLockElement.id, asked: true}));
		await f.evaluate(() => { document.getElementById('fpGL').requestPointerLock = () => {}; document.exitPointerLock() });
		await until(() => !!document.getElementById('fpResume'), 30); await f.evaluate(() => FpBattle.resume()); await sleep(300);
		const y0 = await f.evaluate(() => FpBattle.cam.yaw); await pg.mouse.move(550, 340); await pg.mouse.move(700, 340, {steps: 6}); await sleep(250);
		const y1 = await f.evaluate(() => FpBattle.cam.yaw), m1 = await f.evaluate(() => FpBattle.me.ammo[FpBattle.me.weapon].mag + FpBattle.me.ammo[FpBattle.me.weapon].res);
		await pg.mouse.down(); await sleep(500); await pg.mouse.up();
		const m2 = await f.evaluate(() => FpBattle.me.ammo[FpBattle.me.weapon].mag + FpBattle.me.ammo[FpBattle.me.weapon].res);
		await pg.mouse.move(1095, 340, {steps: 4}); await sleep(100); const y2 = await f.evaluate(() => FpBattle.cam.yaw); await sleep(700); const y3 = await f.evaluate(() => FpBattle.cam.yaw);
		ok('7b. the mouse: a click locks it (Chromium); where an engine won\'t, moving it still turns the view, clicks still fire, and at the window\'s edge the view keeps turning',
			lk.locked == 'fpGL' && y1 - y0 > 0.1 && m2 < m1 && y3 - y2 > 0.2, {lk, y0, y1, y2, y3, m1, m2});
		await pg.mouse.move(550, 340, {steps: 4});
		/* recoil and the sights: aiming kicks less (the view's kick, per shot) */
		const kick = await f.evaluate(() => { const W = FpBattle.S && RiftFpBattle.WEAPONS.carbine; return {hip: W.kick, ads: W.kickAds, less: 1 - W.kickAds / W.kick} });
		ok('8. recoil: aiming down the sights kicks the view 40% less', Math.abs(kick.less - 0.4) < 0.01, kick);
		/* pausing (Esc: the pause key) and leaving: no pay, standing −10 */
		const rep0 = await f.evaluate(() => FpDebug.game.m.rep[FpDebug.game.m.origin]);
		await f.evaluate(() => FpBattle.pause());
		f = await until(() => !!document.getElementById('fpLeave'));
		const t1 = await f.evaluate(() => FpBattle.S.t); await sleep(700); const t2 = await f.evaluate(() => FpBattle.S.t);
		ok('9. paused: the battle waits (bots too), with Go on, Settings (0.9.0) and Leave', t1 == t2 && await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].map(b => b.id).join() == 'fpResume,fpSettings,fpLeave'), {t1, t2});
		await shot('5-paused');
		await f.click('#fpLeave'); const sure = await f.evaluate(() => document.getElementById('fpLeave').textContent); await f.click('#fpLeave');
		f = await until(() => /You left the battle/.test((document.getElementById('ovT') || {}).textContent || ''));
		await sleep(500); let sv = await S();
		const left = sv['rifthelm-merc-1'];
		ok('10. leaving asks first, then pays nothing and counts as a loss: standing −10, a battle on the record, the wallet as it was', /no pay/i.test(sure) && left.rep[left.origin] == rep0 - 10 && left.rec.battles == 1 && left.rec.wins == 0 && left.wallet[code] == h0.m.wallet[code], {sure, rep: left.rep[left.origin], rep0, rec: left.rec});
		/* a second battle, fought to its end (the test makes it quick: its carriers nearly gone, the ring the player's side's) */
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')); await f.click('#fpContracts');
		f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.2 && !document.getElementById('fpBattle').hidden && FpBattle.S.t < 6);
		if (!f) console.log('waiting on the second battle:', await fr().evaluate(() => ({ov: document.getElementById('ovBody').textContent.slice(0, 200), hidden: document.getElementById('fpBattle').hidden, t: window.FpBattle && FpBattle.S.t})));
		await f.evaluate(() => { const S = FpBattle.S; S.hull.B = 1 / 30 - 1e-4; S.ring.p = 1; S.ring.held = 'A'; S.ring.heldAt = S.t - 5; S.ring.lastShot = S.t - 19.9; S.ring.lastSide = 'A'; for (const u of S.units) if (u.side == 'B') { u.x += u.x > 0 ? 40 : -40 } });
		f = await until(() => FpBattle.S.over > 0, 200);
		const end = await f.evaluate(() => ({won: FpBattle.S.winner, how: FpBattle.S.how, t: FpBattle.S.t}));
		await sleep(600); await shot('6-victory');
		ok('11. the cannon\'s last pulse lands: their carrier is gone, the battle won', end.won == 'A' && end.how == 'sunk', end);
		f = await until(() => !!document.getElementById('fpSlip'), 120);
		const slip = await f.evaluate(() => ({h: document.getElementById('ovT').textContent, rows: [...document.querySelectorAll('#fpSlip dt')].map(d => d.textContent), dd: [...document.querySelectorAll('#fpSlip dd')].map(d => d.textContent), m: JSON.parse(JSON.stringify(FpDebug.game.m))}));
		await shot('7-pay-slip');
		await sleep(500); sv = await S(); const won = sv['rifthelm-merc-1'];
		const paidSU = won.rec.paidSU;
		ok('12. the pay slip: base fee, the result (won: +100%), performance, the objective share, the difficulty; paid in the employer\'s currency', slip.h == 'Victory' && /Base fee/.test(slip.rows[0]) && /Won: \+100%/.test(slip.rows[1]) && /Performance/.test(slip.rows[2]) && /Objective share/.test(slip.rows[3]) && new RegExp(code).test(slip.dd[slip.dd.length - 1]) && paidSU >= 1200, slip);
		ok('13. paid into the wallet and saved: money up, standing +20 with the side fought for, the record (2 battles, 1 won), the galaxy two hours on for each contract (2026-12-26: a day before)', won.wallet[code] > h0.m.wallet[code] && won.rep[won.origin] == rep0 - 10 + 20 && won.rec.battles == 2 && won.rec.wins == 1 && sv['rifthelm-galaxy'].mercs[0].cash.n == Math.round(won.wallet[code]) && Math.abs(sv['rifthelm-galaxy'].day - (day0 + 2 * 2 / 24)) < 1e-9, {day: sv['rifthelm-galaxy'].day, day0, w: won.wallet[code], w0: h0.m.wallet[code], rep: won.rep[won.origin], rec: won.rec});
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpRec'));
		const rec = await f.evaluate(() => document.getElementById('fpRec').textContent);
		ok('14. the mercenary\'s screen shows the record', /^2 fought, 1 won/.test(rec), rec);
		ok('15. no errors', errs.length == 0, errs.slice(0, 5));
		/* a phone: touch's buttons, the stick moving the soldier */
		const ph = await br.newContext({viewport: {width: 780, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
		const pp = await ph.newPage(); pp.on('pageerror', e => errs.push(String(e)));
		await pp.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pp.evaluate(s => { Object.assign(SAVES, s) }, sv);
		await pp.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		const fp = () => pp.frames().find(x => x.name() == 'A');
		const u2 = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const x = fp(); if (x && await x.evaluate(test).catch(() => false)) return x; await sleep(100) } return null };
		let g = await u2(() => !!document.getElementById('fpContracts')); await g.tap('#fpContracts');
		g = await u2(() => !!document.querySelector('.fp-offer')); await g.tap('.fp-offer');
		g = await u2(() => !!document.getElementById('fpDeploy')); await g.tap('#fpDeploy');
		g = await u2(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 1 && !document.getElementById('fpBattle').hidden);
		const tb = await g.evaluate(() => ({shown: !document.getElementById('fpTouch').hidden, n: document.querySelectorAll('#fpTouch button:not([hidden])').length, calls: !!(window.FpBattle && FpBattle.S && FpBattle.S.calls), fire: (() => { const r = document.querySelector('#fpTouch [data-tb=fire]').getBoundingClientRect(); return [r.width, r.height] })()}));
		/* (Stage D, Part D10) the buttons along the top in columns beside the HUD's middle, and the HUD told where they are */
		await sleep(500); const top = await g.evaluate(() => { const q = [...document.querySelectorAll('#fpTouch button')].filter(b => !b.hidden).map(b => b.getBoundingClientRect()), t = FpBattle.g.touch; return {in: ['scores', 'pause', 'lamp', 'nv'].every(k => document.querySelector('#fpTop > [data-tb=' + k + ']')), on: q.every(r => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight), r: t && [t.top.r, document.getElementById('fpHUD').width / 2, t.grid.l], n: q.length} });
		ok('(Part D10) a phone: every button on the screen, the top ones clear of the HUD\'s middle, the HUD told where they stand', top.in && top.on && top.r && (top.r[0] < top.r[1] - 200) && top.r[2] > top.r[1], top);
		/* a drag on the left half: the stick */
		const b1 = await g.evaluate(() => ({x: FpBattle.me.x, z: FpBattle.me.z}));
		const cdp = await ph.newCDPSession(pp);
		await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 120, y: 250, id: 1}]});
		await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 120, y: 180, id: 1}]});
		await sleep(1500);
		await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
		const b2 = await g.evaluate(() => ({x: FpBattle.me.x, z: FpBattle.me.z}));
		if (SHOTS) await pp.screenshot({path: path.join(SHOTS, '8-phone.jpg'), type: 'jpeg', quality: 85});
		ok('16. on a phone: touch\'s buttons (fire, aim, jump, crouch, the lamp, night vision and more; 0.25.0: a strike and a drop under an assault\'s orbit, 0.26.0: and a strafing run; 0.32.0: the fire mode\'s only while a weapon with two is in hand; each at least 44 px), and the left half a stick that moves the soldier', tb.shown && tb.n == (tb.calls ? 16 : 13) && tb.fire[0] >= 44 && tb.fire[1] >= 44 && Math.hypot(b2.x - b1.x, b2.z - b1.z) > 2, {tb, b1, b2});
		ok('17. no errors on the phone', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
