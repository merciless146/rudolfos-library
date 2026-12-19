/* Rifthelm: Flashpoint 0.16.0's Dreadnought in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md
   Part 4d; Stage B, item 9): the contract on the board; the battle at Hollow Reach; the convoy drawn (the crawler, its turrets,
   the carriers), the uplinks, the cannon; the strike falling and the window; Use plants a charge on the hull; the cascade and the
   wreck; no errors.
     node tests/flashpoint_dread_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8896), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		/* the board: a Dreadnought contract from the wars */
		await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const b = await f.evaluate(() => { const o = FpDebug.offers(), i = o.findIndex(x => x.mode == 'dread'), c = o[i]; return {i, base: c && c.base, field: c && c.field, attack: c && c.attack, text: i >= 0 ? document.querySelector('.fp-offer[data-i="' + i + '"]').textContent : ''} });
		await shot('1-board');
		ok('1. a Dreadnought contract is on the board: at Hollow Reach, to escort or stop it, a base of 600 SU', b.i >= 0 && b.field == 'hollow' && b.base == 600 && /Dreadnought · Hollow Reach/.test(b.text) && (b.attack ? /Escort the Dreadnought/ : /Stop the Dreadnought/).test(b.text), b);
		await f.click(`.fp-offer[data-i="${b.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(1200);
		const s0 = await f.evaluate(() => { const S = FpBattle.S; return {mode: S.mode, F: S.F.id, n: S.units.length, att: S.dr.att, side: FpBattle.me.side, ids: FpBattle.R.ids(), z: FpBattle.me.z, dz: S.dr.z} });
		await shot('2-start');
		ok('2. the battle at Hollow Reach: sixteen, the player\'s side as the contract says, starting on their side of the convoy', s0.mode == 'dread' && s0.F == 'hollow' && s0.n == 16 && (s0.att == 'A') == !!b.attack && (b.attack ? s0.z < s0.dz : s0.z > s0.dz), s0);
		ok('3. the convoy\'s models made: crawler, turrets, carriers, the wreck, the uplinks', ['crawlerA', 'crawlerB', 'turretA', 'turretB', 'convoyCarrierA', 'convoyCarrierB', 'wreck', 'uplink'].every(i => s0.ids.includes(i)), s0.ids.filter(i => /crawl|turret|Carrier|wreck|uplink/.test(i)));
		/* the player held still and out of harm, the bots stopped, for the looks */
		const look = (x, z, yaw, pitch, y) => f.evaluate(([x, z, yaw, pitch, y]) => { const S = FpBattle.S, me = FpBattle.me; for (const u of S.units) if (u != me) { u.bot = false; u.state = 'dead'; u.goneAt = 1e9 } me.hp = me.suit.hp = 1e6; me.x = x; me.z = z; me.y = y != null ? y : S.F.groundAt(x, z); me.vx = me.vz = me.vy = 0; me.onGround = true; FpBattle.cam.yaw = yaw; FpBattle.cam.pitch = pitch || 0; FpBattle.cam.fp = true }, [x, z, yaw, pitch, y]);
		const px = async () => { const png = (await pg.screenshot({type: 'png'})).toString('base64'); return pg.evaluate(async q => { const im = new Image(); im.src = 'data:image/png;base64,' + q; await im.decode(); const o = document.createElement('canvas'); o.width = 100; o.height = 62; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 100, 62); const d = x.getImageData(0, 0, 100, 62).data; let lum = 0, blue = 0, warm = 0, lo = 255, hi = 0;
			for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], l = (r + g + b) / 3; lum += l; lo = Math.min(lo, l); hi = Math.max(hi, l); if (b > 140 && b > r + 30) blue++; if (r > 170 && g > 90 && b < g - 30) warm++ } return {lum: Math.round(lum / (d.length / 4)), lo, hi, blue, warm} }, png) };
		/* the convoy from its flank */
		const dr = await f.evaluate(() => { const d = FpBattle.S.dr; return {x: d.x, z: d.z, yaw: d.yaw} });
		await look(dr.x + 34 * Math.cos(dr.yaw), dr.z - 34 * Math.sin(dr.yaw), -Math.PI / 2 + dr.yaw, 0.12); await sleep(900); await shot('3-convoy');
		const p3 = await px();
		ok('4. the convoy stands out on its field: dark and light in it, the shield\'s shimmer', p3.hi - p3.lo > 90 && p3.lum > 25, p3);
		/* an uplink of the phase */
		const up = await f.evaluate(() => { const S = FpBattle.S, bn = S.dr.beacons.find(b => b.phase == S.dr.phase); return {x: bn.x, z: bn.z} });
		await look(up.x, up.z - 16, 0, 0.05); await sleep(700); await shot('4-uplink');
		/* the strike called, then landing: the window */
		await f.evaluate(() => { const d = FpBattle.S.dr; d.charge = 0.999; const bn = d.beacons.find(b => b.phase == d.phase); bn.held = 'def'; bn.p = 1 });
		await look(dr.x + 60 * Math.cos(dr.yaw), dr.z - 60 * Math.sin(dr.yaw), -Math.PI / 2 + dr.yaw, 0.35); await until(() => FpBattle.S.dr.strike && FpBattle.S.dr.strike.land - FpBattle.S.t < 2.5, 120); await shot('5-strike');
		await until(() => !FpBattle.S.dr.shield, 60); await sleep(400); await shot('6-window');
		const win = await f.evaluate(() => { const d = FpBattle.S.dr; return {shield: d.shield, windows: d.windows, left: d.window - FpBattle.S.t} });
		ok('5. the strike lands and opens the window: the shield down for 30 s', !win.shield && win.windows == 1 && win.left > 25, win);
		/* beside the hull, Use plants a charge (the player made a defender for it if they attack) */
		await f.evaluate(() => { const S = FpBattle.S; S.dr.window = S.t + 25 });
		const pl = await f.evaluate(() => { const S = FpBattle.S, me = FpBattle.me, d = S.dr; if (me.side != d.def) { d.att = me.side == 'A' ? 'B' : 'A'; d.def = me.side } const b = S.F.DYN.find(x => x.crawler), [x, z] = S.F.world(b, b.hw + 2.2, 0); me.x = x; me.z = z; me.y = S.F.groundAt(x, z); me.state = 'alive'; FpBattle.cam.yaw = Math.atan2(b.x - x, b.z - z); return d.charges.length });
		await sleep(300); await f.evaluate(() => { window.focus() }); await pg.keyboard.down('KeyE'); await sleep(250); await pg.keyboard.up('KeyE'); await sleep(300); await shot('7-plant');
		const pl2 = await f.evaluate(() => ({n: FpBattle.S.dr.charges.length, hp: FpBattle.S.dr.hp}));
		await sleep(3600); const pl3 = await f.evaluate(() => FpBattle.S.dr.hp);
		ok('6. Use beside the hull in a window plants a charge, and it takes 650 off when it goes', pl == 0 && pl2.n == 1 && Math.abs(pl2.hp - pl3 - 650) < 1, {pl, pl2, pl3});
		/* the cannon at the road's end */
		const cn = await f.evaluate(() => FpBattle.S.F.CANNON); await look(cn.x - 5, cn.z - 40, 0.1, 0.12); await sleep(800); await shot('8-cannon');
		/* the hull's end: the cascade, the wreck */
		await f.evaluate(() => { const S = FpBattle.S, me = FpBattle.me; me.x += 40; me.z += 0; me.y = S.F.groundAt(me.x, me.z); RiftFpBattle.Dr.hurtHull(S, 1e6, null, 'heavy', S.api) });
		const d2 = await f.evaluate(() => { const d = FpBattle.S.dr; return {x: d.x, z: d.z, yaw: d.yaw} });
		await look(d2.x + 50 * Math.cos(d2.yaw), d2.z - 50 * Math.sin(d2.yaw), -Math.PI / 2 + d2.yaw, 0.15); await sleep(2500); await shot('9-cascade');
		const p8 = await px();
		await sleep(5000); await shot('10-wreck');
		const end = await f.evaluate(() => ({over: FpBattle.S.over, how: FpBattle.S.how, booms: FpBattle.S.events.filter(e => e.type == 'boom' && /cascade|dreadnought/.test(e.what)).length}));
		ok('7. the hull gone: the defenders win, the cascade along it and the last blast, its fires', end.how == 'destroyed' && end.booms >= 6 && p8.warm > 3, {end, p8});
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
