/* Rifthelm: Flashpoint's movement keys in Chromium (Playwright), as the Rudolf OS desktop opens it. The owner's report of
   2026-12-19: after aiming, W A S D and the arrows moved nothing until the Escape menu (the Chromium desktop; looking and the
   other keys still worked). A movement key pressed always moves now, whatever was left behind: aiming and letting go; an
   opposite key whose letting go was never seen; a touch stick whose touch never ended; a gamepad resting off centre.
     node tests/flashpoint_input_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8899), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};
/* (0.26.2) the desktop's key relay, as games58.js does it: a frame that asked for its keys gets each key the desktop's own
   document receives while the keyboard is not in that frame */
window.KEYS=null;addEventListener('message',e=>{const f=document.getElementById('A');if(e.source===f.contentWindow&&e.data&&e.data.rudolfGame===1&&e.data.op=='keys')KEYS=e.data.on?f:null},true);
const kr=e=>{const f=KEYS;if(!f||document.activeElement===f)return;f.contentWindow.postMessage({rudolfGame:1,op:'key',down:e.type=='keydown',code:e.code,key:e.key,repeat:e.repeat,c:e.ctrlKey,s:e.shiftKey,a:e.altKey,m:e.metaKey},'*')};
addEventListener('keydown',kr,true);addEventListener('keyup',kr,true);</script><button id=deskBtn style="position:fixed;left:-99px">desk</button>`);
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
		
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(5000);
		await f.evaluate(() => { const S = FpBattle.S; for (const u of S.units) if (u != FpBattle.me) { u.bot = false; u.state = 'dead'; u.goneAt = 1e9 } });
		await pg.mouse.click(500, 300); await sleep(300);
		/* (each walk from the same open ground, south of the ring, facing north: a wall met would read as the keys failing) */
		const heal = () => f.evaluate(() => { const me = FpBattle.me, F = FpBattle.S.F; me.hp = me.suit.hp = 1e6; me.state = 'alive'; me.x = 0; me.z = 30; me.y = F.groundAt(0, 30); me.vx = me.vz = 0; me.yaw = Math.PI; FpBattle.cam.yaw = Math.PI });
		/* how far a key held 0.8 s takes the mercenary, and which way in their own frame (ahead +, right +) */
		const walk = async key => { await heal(); const a = await f.evaluate(() => ({x: FpBattle.me.x, z: FpBattle.me.z, yaw: FpBattle.me.yaw})); const t0 = await f.evaluate(() => FpBattle.S.t); await pg.keyboard.down(key); for (let n = 0; n < 100 && await f.evaluate(t0 => FpBattle.S.t < t0 + 0.8, t0); n++) await sleep(50);   /* (held 0.8 s of the battle's own time: a slow machine's frames don't read as the keys failing) */
			const b = await f.evaluate(() => ({x: FpBattle.me.x, z: FpBattle.me.z})); await pg.keyboard.up(key); await sleep(250); const dx = b.x - a.x, dz = b.z - a.z; return {d: +Math.hypot(dx, dz).toFixed(2), ahead: +(dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)).toFixed(2), right: +(dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw)).toFixed(2)} };
		const w0 = await walk('KeyW');
		ok('1. W walks ahead', w0.ahead > 1.5, w0);
		/* aiming, letting go, then each movement key */
		await pg.mouse.down({button: 'right'}); await sleep(600); const aimed = await f.evaluate(() => FpBattle.g.ads); const wa = await walk('KeyA'); await pg.mouse.up({button: 'right'}); await sleep(300);
		const after = []; for (const k of ['KeyW', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft']) after.push(await walk(k));
		ok('2. aiming (moving slower while aimed), then letting go: W, S, D and the arrows each move as they should', aimed && wa.right < -0.5 && after[0].ahead > 1.5 && after[1].ahead < -1.5 && after[2].right > 1.5 && after[3].ahead > 1.5 && after[4].right < -1.5, {aimed, wa, after});
		/* S held, its letting go lost (the key-up never reaches the game): W still walks ahead, the later pressed winning */
		await f.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyS', key: 's', bubbles: true})) }); await sleep(100);
		const stale = await walk('KeyW'); await f.evaluate(() => { dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyS', key: 's', bubbles: true})) }); await sleep(300);
		ok('3. an opposite key left held (its key-up lost) doesn\'t cancel a fresh press: W walks ahead', stale.ahead > 1.5, stale);
		/* a touch on the stick's half whose end never came */
		await f.evaluate(() => { const c = document.getElementById('fpGL'), t = new Touch({identifier: 9, target: c, clientX: 80, clientY: 400}); c.dispatchEvent(new TouchEvent('touchstart', {touches: [t], changedTouches: [t], bubbles: true, cancelable: true})) }); await sleep(100);
		const touch = await walk('KeyD');
		ok('4. a touch stick left held (its touch never ended) doesn\'t take the keys over: D walks right', touch.right > 1.5, touch);
		/* a gamepad resting off centre */
		await f.evaluate(() => { const pad = {connected: true, axes: [0.6, 0.6, 0, 0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))}; navigator.getGamepads = () => [pad] });
		const pad = await walk('KeyW'); await f.evaluate(() => { navigator.getGamepads = () => [] }); await sleep(200);
		ok('5. a gamepad resting off centre doesn\'t take the keys over: W walks ahead', pad.ahead > 1.5, pad);
		/* (0.19.1) the input readout, F8: on, it shows what's held and read, and the last events; F8 again, off */
		await pg.keyboard.press('F8'); await sleep(200); await pg.keyboard.down('KeyW'); await sleep(300);
		const ro = await f.evaluate(() => FpBattle.g.readout && FpBattle.g.readout()); await shot('readout'); await pg.keyboard.up('KeyW'); await sleep(100); await pg.keyboard.press('F8'); await sleep(200);
		const ro2 = await f.evaluate(() => FpBattle.g.readout && FpBattle.g.readout());
		ok('6. F8 shows the input readout (held W, reading mz 1, moving, the key-down logged) and hides it again', ro && /held: f/.test(ro[1]) && /mz 1\.00/.test(ro[1]) && /moving [1-9]/.test(ro[3]) && ro.some(l => /keydown KeyW/.test(l)) && ro2 == null, ro);
		/* (0.21.1, the owner's report of 2026-12-19: F8 didn't reach the page on their laptop) the readout kept on by a setting */
		await f.evaluate(() => { FpDebug.game.fs.controls.readout = true }); await sleep(200);
		const ro3 = await f.evaluate(() => FpBattle.g.readout && FpBattle.g.readout()); await f.evaluate(() => { FpDebug.game.fs.controls.readout = false });
		const lbl = await f.evaluate(() => window.RiftFpSettings && RiftFpSettings.DEFAULTS().controls.readout === false);
		ok('6b. Settings\' "Show the input readout" keeps it on without F8 (off by default)', ro3 && /^input \(F8\)/.test(ro3[0]) && lbl, {ro3: ro3 && ro3[0], lbl});
		/* (0.26.2, the owner's third report of 2026-12-21: aiming stopped the movement keys again) the keyboard taken from the game's
		   frame by the desktop (as a captured right-click did): the battle asked for its keys, and they come on through the desktop */
		const wanted = await pg.evaluate(() => !!window.KEYS);
		await pg.mouse.down({button: 'right'}); await sleep(300); await pg.evaluate(() => document.getElementById('deskBtn').focus()); await pg.mouse.up({button: 'right'}); await sleep(200);
		const away = await pg.evaluate(() => document.activeElement && document.activeElement.id);
		const kw = await walk('KeyW'), kd = await walk('KeyD');
		await f.evaluate(() => { FpDebug.game.fs.controls.readout = true }); await sleep(150); const ro4 = await f.evaluate(() => FpBattle.g.readout && FpBattle.g.readout()); await f.evaluate(() => { FpDebug.game.fs.controls.readout = false });
		ok('6c. the keyboard taken from the game (the desktop holds it, after aiming): the battle asked for its keys, and W and D still walk, sent on by the desktop', wanted && away == 'deskBtn' && kw.ahead > 1.5 && kd.right > 1.5 && ro4 && ro4.some(l => /keydown KeyW \(sent on\)/.test(l)), {wanted, away, kw, kd, log: ro4 && ro4.filter(l => /key/.test(l)).slice(-4)});
		await f.evaluate(() => document.getElementById('fpGL').focus && 0);
		ok('7. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
