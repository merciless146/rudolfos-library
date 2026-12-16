/* Rifthelm: Flashpoint 0.7.0's sights and damaged modules in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md Part 3b, item 2, and Part 3, item 2; Stage B, item 8): a sight chosen in the fitting and saved, the
   market's shelf of sights, the scope on a carbine in a battle, the optic in first person, a module broken and shown, the
   reserve of air, and the repair tool on one's own suit.
     node tests/flashpoint_damage_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8872), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpd-'));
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
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade Morrow'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { const m = FpDebug.game.m, G = FpDebug.Gr; m.fits = [G.stockFit('medium-assault', 'One'), G.stockFit('heavy-support', 'Two')]; m.fit = 0 });
		/* the fitting: the primary's sight */
		await f.click('#fpFitting'); f = await until(() => !!document.querySelector('.fp-srow[data-slot="optic.medium"]')); await f.click('.fp-srow[data-slot="optic.medium"]');
		f = await until(() => document.querySelectorAll('#fpOpts .fp-opt').length == 4);
		const opts = f && await f.evaluate(() => [...document.querySelectorAll('#fpOpts .fp-opt b')].map(b => b.textContent));
		ok('1. the primary\'s sight mount: iron sights, a reflex, the 2× optic and the 4× scope, each issued in Standard', opts && ['Iron sights', 'Reflex sight', '2× optic', '4× scope'].every((n, i) => opts[i].startsWith(n)), opts);
		f = fr(); await f.click('#fpOpts .fp-opt:nth-child(4)'); f = await until(() => /4× scope · 4×/.test(document.getElementById('fpStats').textContent)); await sleep(200); await shot('1-fitting');
		const sv = (await S())['rifthelm-merc-1'];
		ok('2. chosen, shown in the suit\'s numbers, and saved', !!f && sv.fits[0].optics.medium.id == 'scope', sv.fits[0].optics);
		/* the market's shelf */
		f = fr(); await f.click('#fpMarket'); f = await until(() => !!document.querySelector('#fpCats [data-cat="optic"]')); await f.click('#fpCats [data-cat="optic"]'); f = await until(() => document.querySelectorAll('#fpItems button').length == 4 && !!document.querySelector('#fpShelf .fp-ware'));
		const shelf = f && await f.evaluate(() => ({items: [...document.querySelectorAll('#fpItems button')].map(b => b.textContent), vary: document.querySelector('#fpShelf .fp-var').textContent, buy: document.querySelectorAll('#fpShelf [data-buy="1"]').length}));
		await shot('2-market'); ok('3. the market sells them, each maker\'s a little steadier or quicker', shelf && /quickness to the eye|aimed steadiness/.test(shelf.vary) && shelf.buy > 0, shelf);
		if (shelf) { await f.click('#fpShelf [data-buy="1"]'); await until(() => /Bought 1/.test(document.getElementById('fpMsg').textContent)) }
		const st = (await S())['rifthelm-merc-1'].stock; ok('4. one bought goes into the stock', Object.keys(st).some(k => /^(iron|reflex|optic|scope)\|adv\|/.test(k)), st);
		f = fr(); await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpDone')); await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')); await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && FpBattle.S.t < 60 && !document.getElementById('fpBattle').hidden);
		await f.evaluate(() => { const {S, me, cam} = FpBattle; window.EV = []; let n = 0;
			window.keep = setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; const near = u.side == 'A' && u.i < 4; u.x = near ? 3 * u.i - 5 : u.side == 'A' ? 90 + u.i : -90 - u.i; u.z = near ? 70 : 100; u.y = RiftFpField.groundAt(u.x, u.z) } me.x = 0; me.z = 80; for (const e of S.events) if (e.n > n) { n = e.n; if (e.id == me.id) EV.push({type: e.type, mod: e.mod}) } }, 33); cam.pitch = 0; cam.fp = false;
			window.sight = (w, o) => { me.suit = Object.assign({}, me.suit, {w: Object.assign({[w]: RiftFpArms.base(w, o)}, {pistol: RiftFpArms.base('pistol')})}); me.ammo[w] = {mag: RiftFpArms.ARMS[w].mag, res: RiftFpArms.ARMS[w].reserve}; me.weapon = w } });
		await pg.mouse.move(550, 340);
		const pixel = () => f.evaluate(() => { const c = document.getElementById('fpHUD'), x = c.getContext('2d'); return x.getImageData(Math.round(c.width * 0.04), Math.round(c.height * 0.3), 1, 1).data[3] });
		await pg.mouse.down({button: 'right'}); await until(() => FpBattle.me.raise >= 1, 60); await sleep(900);
		const edge = await pixel(); await shot('3-scope'); await pg.mouse.up({button: 'right'});
		ok('5. the carbine aimed through its scope: a scope view', edge > 240 && await f.evaluate(() => FpBattle.me.suit.w.carbine.sight == 'scope'), edge);
		for (const [i, [w, o]] of [['carbine', 'iron'], ['carbine', 'optic'], ['rotary', 'reflex'], ['coil', 'reflex'], ['capacitor', 'iron'], ['pistol', 'reflex']].entries()) { await f.evaluate(([w, o]) => { FpBattle.cam.fp = true; if (w == 'pistol') { const s = FpBattle.me.suit; FpBattle.me.suit = Object.assign({}, s, {w: Object.assign({}, s.w, {pistol: RiftFpArms.base('pistol', o)})}); FpBattle.me.weapon = 'pistol' } else sight(w, o) }, [w, o]); if (SHOTS) { await sleep(500); await shot('4-' + i + '-' + w + '-' + o + '-hip') } await pg.mouse.down({button: 'right'}); await sleep(SHOTS ? 900 : 300); await shot('4-' + i + '-' + w + '-' + o); await pg.mouse.up({button: 'right'}); await sleep(SHOTS ? 400 : 100) }
		ok('6. other sights on other weapons, in first person, drawn without a fault', errs.length == 0, errs.slice(0, 3));
		/* damage: a hit on the armour breaks the servos; the seal broken where the air can't be breathed */
		await f.evaluate(() => { const {S, me, cam} = FpBattle; cam.fp = false; sight('carbine', 'reflex'); S.breath = false; me.sh = 0; me.hurtAt = S.t; me.mods.servos.hp = 1; me.mods.jets.hp = 14; me.mods.battery.hp = 8; const rm = S.Rm; S.Rm = () => 0.2; S.bolts.push({side: 'B', x0: me.x, y0: 1, z0: me.z, x1: me.x, y1: 1, z1: me.z, t0: S.t - 1, dur: 0, target: me.id, head: false, from: 'B0', dmg: 20}); setTimeout(() => { S.Rm = rm; me.mods.seal.hp = 0 }, 400) });
		const g = await until(() => EV.some(e => e.type == 'broke' && e.mod == 'servos') && FpBattle.me.air < 58, 100); await shot('5-broken');
		ok('7. a hit that reaches the armour breaks the servos: the suit\'s figure and what it means on the HUD, and the reserve of air running', !!g, await f.evaluate(() => ({ev: EV.slice(-6), mods: FpBattle.me.mods, air: FpBattle.me.air})));
		await f.evaluate(() => { const m = FpBattle.me; m.suit = Object.assign({}, m.suit, {repair: 12, inj: 0}); m.inj = 0; for (const u of FpBattle.S.units) { u.hp = u.suit.hp; } });
		await f.evaluate(() => window.focus()); await pg.keyboard.down('e'); const rep = await until(() => EV.some(e => e.type == 'mended' && e.mod == 'servos') && EV.some(e => e.type == 'mended' && e.mod == 'seal'), 150); await shot('6-repair'); await pg.keyboard.up('e');
		ok('8. the repair tool on one\'s own suit, Use held: both work again', !!rep, await f.evaluate(() => ({ev: EV.slice(-6), mods: FpBattle.me.mods})));
		/* an ally with broken modules, seen from behind the shoulder (the sparks) */
		if (SHOTS) { await f.evaluate(() => { for (const u of FpBattle.S.units) if (u.side == 'A' && u.i < 4 && u != FpBattle.me) for (const id of ['servos', 'cell', 'battery']) u.mods[id].hp = 0; FpBattle.cam.fp = true }); for (let i = 0; i < 4; i++) { await sleep(170); await shot('7-sparks' + i) } }
		ok('9. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
