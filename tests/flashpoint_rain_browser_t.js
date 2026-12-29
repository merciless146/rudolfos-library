/* Flashpoint, Stage D Part D10 item 2, in Chromium (Playwright): dirt changes with the weather (docs/plan-flashpoint.md Part 2b item 8;
   fp-soil.js). A battle's soldiers coated in dust; it begins to rain; the dust goes, and mud rinsed above the knees is what is left: on
   the enemy, on the player's own arms and weapon, and on everyone.
     node tests/flashpoint_rain_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8873), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fprn-'));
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
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && FpBattle.S.t < 60 && !document.getElementById('fpBattle').hidden);
		const has = await f.evaluate(() => { const {S} = FpBattle; return {wx: !!S.wx, ground: S.dirt.ground, dirt: S.dirt.kind} });
		ok('1. the battle knows its weather and the place\'s own dirt', has.wx && has.ground && ['mud', 'snow', 'dust'].includes(has.ground.kind) && has.ground.rate > 0, has);
		/* two of the enemy before the player, one turned away; the rest out of it; dry weather on dry ground */
		await f.evaluate(() => { const {S, me, cam} = FpBattle; Object.assign(S.wx, {kind: 'overcast', next: 'overcast', at: 0}); S.dirt = RiftFpSoil.place({type: 'Desert', Ts: 310, air: 1}, null, 1); S.dark = 0;
			window.keep = setInterval(() => { let n = 0; for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; u.vx = u.vz = 0; if (u.side == 'B' && n < 2) { u.x = n ? 0.9 : -0.9; u.z = 83.2; u.y = S.F.groundAt(u.x, u.z); u.yaw = n ? 2.6 : -0.5; u.state = 'alive'; u.hp = 100; u.phase = 0; n++ } else { u.x = u.side == 'A' ? 90 + u.i : -90 - u.i; u.z = 100 } } me.x = 0; me.z = 80; me.hp = 100; me.phase = 0 }, 10);
			window.age = s => { for (let i = 0; i < s * 30; i++) RiftFpSoil.step(S, RiftFpSky.wxAt(S.wx, S.t), 1 / 30) }; window.kinds = () => S.units.filter(u => u.state == 'alive').map(u => [u.grime, +u.dirt.toFixed(2), u.rinsed]); cam.fp = true; cam.yaw = 0; cam.pitch = -0.12 });
		/* what is drawn: the ids given to the renderer in a frame */
		const drawn = () => f.evaluate(async () => { const R = FpBattle.R, was = R.frame; let L = []; R.frame = q => { L = q.items.map(i => i.id); return was.call(R, q) }; for (let i = 0; i < 40; i++) await new Promise(r => requestAnimationFrame(r)); R.frame = was; const of = p => [...new Set(L.filter(i => i.startsWith(p)).map(i => (/:(mud|snow|dust|ash)\d(r?)/.exec(i) || [''])[0].replace(':', '')))].sort().join(); return {enemy: of('b:B'), arms: of('a:A'), gun: of('gun:')} });
		await sleep(1200); const c = await drawn(); await shot('1-clean');
		await f.evaluate(() => { for (const u of FpBattle.S.units) { RiftFpSoil.clean(u); u.soil.dust = 0.95; RiftFpSoil.show(u) } }); const a = await drawn(); await shot('2-dust');
		ok('2. coated in dust: the enemy, my arms and my weapon', c.enemy == '' && a.enemy == 'dust3' && a.arms == 'dust3' && /dust3/.test(a.gun), {c, a});
		await sleep(1500); const dry = await f.evaluate(() => FpBattle.me.soil.dust); await f.evaluate(() => { FpBattle.S.wx.kind = FpBattle.S.wx.next = 'rain' }); await sleep(3000); const wet = await f.evaluate(() => ({d: FpBattle.me.soil.dust, hud: FpBattle.S.gather.kind}));
		ok('3. it begins to rain, and the battle\'s own steps wash it', dry >= 0.95 && wet.d < dry - 0.01 && wet.hud == 'mud', {dry, wet});
		await f.evaluate(() => age(60)); const h = await drawn(), hk = await f.evaluate(() => kinds()); await shot('3-a-minute-of-rain');
		await f.evaluate(() => age(200)); const m = await drawn(), mk = await f.evaluate(() => kinds()); await shot('4-four-minutes');
		ok('4. a minute of rain leaves about half of it; four leave none on anybody, but mud, rinsed above the knees', /dust[12]/.test(h.enemy) && /mud2r/.test(m.enemy) && /mud2r/.test(m.arms) && /mud2r/.test(m.gun) && mk.every(x => x[0] == 'mud' && x[2]), {h, hk: hk.slice(0, 3), m, mk: mk.slice(0, 3)});
		await f.evaluate(() => { for (const u of FpBattle.S.units) { u.soil.mud = 0.95; u.soil.rinse = 0; FpBattle.S.wx.kind = FpBattle.S.wx.next = 'overcast'; RiftFpSoil.show(u) } }); const t = await drawn(); await shot('5-mud-dry'); await f.evaluate(() => { for (const u of FpBattle.S.units) { u.soil.rinse = 1; RiftFpSoil.show(u) } }); const r = await drawn(); await shot('6-mud-rinsed'); ok('5. a whole coat of mud, and the same rinsed', t.enemy == 'mud3' && r.enemy == 'mud3r', {t, r});
		ok('6. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
