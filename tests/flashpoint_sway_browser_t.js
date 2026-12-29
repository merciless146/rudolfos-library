/* Flashpoint, Stage D Part D10 item 2, in Chromium (Playwright): long sights sway more at close range (docs/plan-flashpoint.md Part 4c
   item 4). The coil marksman's scope held on open ground stands still, held on somebody near it wanders, evenly between the battle's
   steps, and a shot goes where the cross was; the 2x optic over the shoulder a little; a reflex not; and the fitting says so.
     node tests/flashpoint_sway_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8874), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpy-'));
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
		/* (the pointer lock refused: headless Chromium, holding it, floods itself with mouse moves until it stalls or runs out of
		   memory. The buttons are what is tested here, and they work without the lock: fp-input.js, 0.4.1) */
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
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
		/* the fitting: the coil marksman's scope says what it does */
		await f.evaluate(() => { const m = FpDebug.game.m, G = FpDebug.Gr; m.fits = [G.put(G.stockFit('medium-assault', 'One'), 'mount.medium', {id: 'coil', tier: 'std'})]; m.fit = 0 });
		await f.click('#fpFitting'); f = await until(() => !!document.querySelector('.fp-srow[data-slot="optic.medium"]')); await f.click('.fp-srow[data-slot="optic.medium"]');
		f = await until(() => document.querySelectorAll('#fpOpts .fp-opt').length == 4); await sleep(300); await shot('1-fitting'); const says = await f.evaluate(() => [...document.querySelectorAll('#fpOpts .fp-opt')].map(b => b.textContent));
		ok('1. the 4× scope and the 2× optic say in the fitting that they sway at close range', /sways a little at close range/.test(says[2]) && /it sways at close range/.test(says[3]), says);
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')); await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && FpBattle.S.t < 60 && !document.getElementById('fpBattle').hidden);
		/* the others kept out of it; what happens is noted as the battle tells it */
		await f.evaluate(() => { const {S, me, cam} = FpBattle; window.EV = []; let n = 0; window.TOP = {charge: 0, scope: false};
			window.keep = setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; u.x = u.side == 'A' ? 90 + u.i : -90 - u.i; u.z = 100 } me.x = 0; me.z = 80; if (window.PREY != null) { const e = S.units.find(u => u.side == 'B'); e.x = 0; e.z = me.z + PREY; e.y = S.F.groundAt(0, e.z); e.state = 'alive'; e.vx = e.vz = 0; e.hp = 100; e.sh = 60; e.phase = 0 } for (const e of S.events) if (e.n > n) { n = e.n; if (e.id == me.id || e.type == 'boom') EV.push({type: e.type, w: e.w, k: e.k, what: e.what}) } TOP.charge = Math.max(TOP.charge, me.charge) }, 10);
			window.arm = id => { const A = RiftFpArms; me.suit = Object.assign({}, me.suit, {w: Object.assign({[id]: A.base(id)}, {pistol: A.base('pistol')})}); me.ammo[id] = {mag: A.ARMS[id].mag, res: A.ARMS[id].reserve}; me.weapon = id; me.cd = 0 }; me.cd = 0; cam.pitch = 0 });
		await pg.mouse.move(550, 340); await pg.mouse.down({button: 'right'});
		/* for a while, frame by frame: how far the view is from where it is held, against what the battle says */
		const watch = (id, prey, fp, ms) => f.evaluate(async ([id, prey, fp, ms]) => { const {S, me, cam} = FpBattle, B = RiftFpBattle, deg = 180 / Math.PI; window.PREY = prey; if (me.weapon != id) arm(id); cam.fp = fp; cam.yaw = 0; const e = S.units.find(u => u.side == 'B'); await new Promise(r => setTimeout(r, 40)); cam.pitch = prey == null ? 0.25 : Math.atan2(e.y + 1.2 - me.y - 1.6, prey);
			await new Promise(r => setTimeout(r, 1800)); const L = [], t0 = performance.now(); while (performance.now() - t0 < ms) { await new Promise(r => requestAnimationFrame(r)); L.push((cam.sway || [0, 0]).map(x => x * deg)) }
			return {n: L.length, across: Math.max(...L.map(x => Math.abs(x[0]))), up: Math.max(...L.map(x => Math.abs(x[1]))), sway: me.sway, raise: me.raise} }, [id, prey, fp, ms]);
		const open = await watch('coil', null, false, 1500); await shot('2-open');
		ok('2. the scope on open sky stands still', open.raise == 1 && open.across == 0 && open.up == 0, open);
		const near = await watch('coil', 9, false, 6000); await shot('3-near-a'); await sleep(900); await shot('4-near-b');
		ok('3. on somebody 9 m off it wanders, up to 1.2° across', near.sway > 1 && near.across > 0.7 && near.across <= 1.2 && near.up > 0.4 && near.up <= 0.85, near);
		/* the picture itself: the cross (its middle) is on another part of the soldier; the camera the frame was drawn with */
		const cams = await f.evaluate(async () => { const {S, me, cam} = FpBattle, V = RiftFpView, deg = 180 / Math.PI, L = []; for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 250)); const C = V.camera(S, me, cam), y = Math.atan2(C.f[0], C.f[2]) * deg, p = Math.asin(C.f[1]) * deg; L.push([y - cam.yaw * deg - cam.sway[0] * deg, p - (cam.pitch + cam.kick) * deg - cam.sway[1] * deg]) } return L });
		ok('4. the view is drawn that far from where it is held', cams.every(x => Math.hypot(...x) < 1e-6), cams);
		/* shots with the mouse at the soldier 9 m off: each passes where the cross was in a picture just before it (4 cm: the scope's own
		   spread is under 1 cm there), not where the view is held */
		await f.evaluate(() => { const {S, me, cam} = FpBattle, V = RiftFpView; window.OUT = []; window.WAS = []; const far = (q, a) => { const n = Math.hypot(q.vx, q.vy, q.vz), d = [q.vx / n, q.vy / n, q.vz / n], r = [a[0] - q.x, a[1] - q.y, a[2] - q.z], t = r[0] * d[0] + r[1] * d[1] + r[2] * d[2]; return Math.hypot(r[0] - d[0] * t, r[1] - d[1] * t, r[2] - d[2] * t) };
			const look = () => { const C = V.camera(S, me, cam), C0 = V.camera(S, me, Object.assign({}, cam, {sway: null})); WAS.push([V.aimPoint(S, C, me), V.aimPoint(S, C0, me)]); if (WAS.length > 8) WAS.shift(); me.ammo.coil.mag = 5; requestAnimationFrame(look) }; look();
			const push = Array.prototype.push, tell = q => { if (q.from == me.id && q.w == 'coil') OUT.push({cross: Math.min(...WAS.map(w => far(q, w[0]))), held: Math.min(...WAS.map(w => far(q, w[1])))}) }; let L = S.slugs; const own = l => { l.push = function (...a) { a.forEach(tell); return push.apply(this, a) }; return l }; own(L); Object.defineProperty(S, 'slugs', {get: () => L, set: v => { L = own(v) }}) });
		for (let i = 0; i < 6; i++) { await pg.mouse.down({button: 'left'}); await sleep(1300); await pg.mouse.up({button: 'left'}); await sleep(900) }
		const out = await f.evaluate(() => OUT); ok('5. a shot goes where the cross is, not where the view is held', out.length >= 4 && out.every(x => x.cross < 0.04) && out.some(x => x.held > 0.06), out);
		const two = await watch('capacitor', 9, true, 4000); await shot('5-optic'); const dot = await watch('carbine', 9, true, 1500);
		ok('6. the 2× optic a little (0.45°), a reflex not at all', two.across > 0.2 && two.across <= 0.45 && dot.raise == 1 && dot.across == 0, {two, dot});
		await pg.mouse.up({button: 'right'}); await sleep(500); ok('7. and none once the weapon is down', await f.evaluate(() => FpBattle.cam.sway.join() == '0,0'));
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
