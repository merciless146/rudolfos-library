/* Rifthelm: Flashpoint 0.6.0's weapons in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md
   Parts 3 and 3b; Stage B, item 8): chosen in the fitting (the capacitor rifle; a rocket tube on a heavy frame; the
   needle lance not offered), and used in a battle: the mouse held charges and let go fires, the charge's ring on the
   screen, the surge and the vent, the weapon keys, the coil marksman's scope, a rocket's flight and blast.
     node tests/flashpoint_weapons_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8868), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpw-'));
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
		/* the fitting: a copy of the Standard one, its primary the capacitor rifle */
		await f.evaluate(() => { const m = FpDebug.game.m, G = FpDebug.Gr; m.fits = [G.stockFit('medium-assault', 'One'), G.stockFit('heavy-assault', 'Two')]; m.fit = 0 });
		await f.click('#fpFitting'); f = await until(() => !!document.querySelector('.fp-srow[data-slot="mount.medium"]')); await f.click('.fp-srow[data-slot="mount.medium"]');
		f = await until(() => document.querySelectorAll('#fpOpts .fp-opt').length == 9);
		const opts = f && await f.evaluate(() => [...document.querySelectorAll('#fpOpts .fp-opt b')].map(b => b.textContent));
		ok('1. the primary\'s choices: the carbine, the rotary rifle, the coil marksman, the capacitor rifle, (0.27.0) the burst rifle, (0.28.0) the lever-action shotgun and (0.29.0) the rotary grenade launcher and (0.32.0) the Retro Carbine, each issued in Standard (and the Advanced carbines in stock); the needle lance not offered to one who has none', opts && ['Pulse carbine', 'Pulse carbine', 'Rotary rifle', 'Coil marksman', 'Capacitor rifle', 'Burst rifle', 'Lever-action shotgun', 'Rotary grenade launcher', 'Retro Carbine'].every((n, i) => opts[i].startsWith(n)), opts);
		f = fr(); await f.click('#fpOpts .fp-opt:nth-child(5)'); f = await until(() => /Capacitor rifle/.test(document.getElementById('fpStats').textContent));
		const st = await f.evaluate(() => document.getElementById('fpStats').textContent);
		ok('2. the suit\'s numbers show it: 15 to 70, no rounds, the same against both', /15–70 · no rounds: it heats · the same against both/.test(st), st.slice(0, 400)); await shot('1-fitting');
		await f.click('#fpFits [data-fit="1"]'); f = await until(() => !!document.querySelector('.fp-srow[data-slot="mount.large"]')); await f.click('.fp-srow[data-slot="mount.large"]');
		f = await until(() => /Rocket tube/.test(document.getElementById('fpOpts').textContent)); await f.click('#fpOpts .fp-opt:nth-child(2)'); await sleep(300);
		const sv = (await S())['rifthelm-merc-1'];
		ok('3. a heavy frame\'s heavy weapon: the rocket tube chosen, and both fittings saved', sv.fits[0].mounts.medium.id == 'capacitor' && sv.fits[1].mounts.large.id == 'rockets', sv.fits.map(x => x.mounts));
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')); await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && FpBattle.S.t < 60 && !document.getElementById('fpBattle').hidden);
		/* the others kept out of it; what happens is noted as the battle tells it */
		await f.evaluate(() => { const {S, me, cam} = FpBattle; window.EV = []; let n = 0; window.TOP = {charge: 0, scope: false};
			window.keep = setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; u.x = u.side == 'A' ? 90 + u.i : -90 - u.i; u.z = 100 } me.x = 0; me.z = 80; for (const e of S.events) if (e.n > n) { n = e.n; if (e.id == me.id || e.type == 'boom') EV.push({type: e.type, w: e.w, k: e.k, what: e.what}) } TOP.charge = Math.max(TOP.charge, me.charge) }, 10);
			window.arm = id => { const A = RiftFpArms; me.suit = Object.assign({}, me.suit, {w: Object.assign({[id]: A.base(id)}, {pistol: A.base('pistol')})}); me.ammo[id] = {mag: A.ARMS[id].mag, res: A.ARMS[id].reserve}; me.weapon = id; me.cd = 0 }; me.cd = 0; cam.pitch = 0 });
		const w0 = await f.evaluate(() => ({w: FpBattle.me.weapon, carried: RiftFpArms.carried(FpBattle.me.suit.w), hp: FpBattle.me.suit.hp}));
		ok('4. the heavy frame in the battle, with its carbine, pistol and rocket tube', w0.carried.join() == 'carbine,pistol,rockets' && w0.hp > 150, w0);
		const evs = t => f.evaluate(x => EV.filter(e => e.type == x), t);
		await pg.mouse.move(550, 340);
		/* (the key again until it's heard: the frame may not have the keyboard yet on a busy machine) */
		for (let i = 0; i < 20 && await f.evaluate(() => FpBattle.me.weapon != 'rockets'); i++) { await f.evaluate(() => window.focus()); await pg.keyboard.press('Digit3'); await sleep(400) }
		let g = await until(() => FpBattle.me.weapon == 'rockets' && FpBattle.me.swapT <= 0, 60); await pg.mouse.down(); await sleep(200); await shot('2-rocket'); await pg.mouse.up();
		g = await until(() => EV.some(e => e.type == 'boom'), 120);
		ok('5. the 3 key takes the rocket tube; a press fires a rocket, which flies and blows up', !!g && (await evs('shot')).some(e => e.w == 'rockets') && (await evs('boom'))[0].what == 'rocket', await f.evaluate(() => EV));
		await f.evaluate(() => { arm('capacitor'); TOP.charge = 0; FpBattle.cam.fp = true }); await until(() => FpBattle.me.armed, 60); /* (a charge starts only once the trigger has been seen let go) */ await pg.mouse.down(); await until(() => FpBattle.me.charge >= 1.5, 100);
		const n0 = (await evs('shot')).filter(e => e.w == 'capacitor').length; await shot('3-charged'); await pg.mouse.up(); await until(() => EV.some(e => e.type == 'shot' && e.w == 'capacitor'), 60);
		const cs = (await evs('shot')).filter(e => e.w == 'capacitor');
		ok('6. the capacitor rifle: held, it charges and doesn\'t fire (the blip at full); let go, it fires a full shot and heats', n0 == 0 && (await evs('charged')).length == 1 && cs.length == 1 && cs[0].k == 1 && await f.evaluate(() => FpBattle.me.heat > 0.15), {n0, cs, heat: await f.evaluate(() => FpBattle.me.heat)});
		await pg.mouse.down(); await until(() => EV.some(e => e.type == 'surge'), 150); await sleep(400); await shot('4-vent'); await pg.mouse.up();
		ok('7. held too long it surges and vents', (await evs('surge')).length == 1 && (await evs('vent')).length == 1 && await f.evaluate(() => FpBattle.me.vent > 0));
		await f.evaluate(() => { arm('coil'); FpBattle.cam.fp = false }); await pg.mouse.down({button: 'right'}); await sleep(1200);
		const corner = await f.evaluate(() => { const c = document.getElementById('fpHUD'), x = c.getContext('2d'), a = x.getImageData(Math.round(c.width * 0.04), Math.round(c.height * 0.5), 1, 1).data, b = x.getImageData(Math.round(c.width * 0.45), Math.round(c.height * 0.4), 1, 1).data; return {edge: a[3], glass: b[3]} });
		await shot('5-scope'); await pg.mouse.up({button: 'right'});
		ok('8. the coil marksman aimed: a scope view, dark round the glass and clear through it', corner.edge > 240 && corner.glass < 20, corner);
		ok('9. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
