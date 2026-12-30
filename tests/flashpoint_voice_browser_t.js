/* Rifthelm: Flashpoint 0.8.0's voices, bash and first-person arms in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md Part 2b, items 2, 3 and 5; Stage B, item 8): the arms on the weapon, the bash by its key and the
   middle button, the voices made and played (the shield's tone, a grunt, a shout), man down called and captioned.
     node tests/flashpoint_voice_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8880), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpv-'));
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
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && FpBattle.S.t < 60 && !document.getElementById('fpBattle').hidden);
		/* everyone held still and out of the way but four, side by side before the player; every sound the page starts counted */
		await f.evaluate(() => { const {S, me, cam} = FpBattle; window.EV = []; window.SAID = []; window.PLAYED = []; let n = 0, said = null;
			const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.sampleRate == RiftFpVoice.RATE) PLAYED.push(this.buffer.duration); return st.apply(this, a) };
			window.AT = {}; window.keep = setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; const p = AT[u.id] || (u.side == 'A' ? [90 + u.i * 3, 100] : [-90 - u.i * 3, 100]); if (!u.free) { u.x = p[0]; u.z = p[1]; u.y = RiftFpField.groundAt(u.x, u.z) } } if (window.HOLD) for (const id of ['A2', me.id]) S.units.find(u => u.id == id).bashAt = S.t - HOLD; if (!window.FREE) { me.x = 0; me.z = 80 } for (const e of S.events) if (e.n > n) { n = e.n; EV.push({type: e.type, id: e.id, by: e.by}) } if (FpBattle.g.lastSaid != said) { said = FpBattle.g.lastSaid; SAID.push(said) } }, 16);
			cam.yaw = Math.PI; cam.pitch = 0; cam.fp = true; window.hit = (id, dmg, head) => { const u = S.units.find(x => x.id == id); S.bolts.push({side: u.side == 'A' ? 'B' : 'A', x0: u.x, y0: 1, z0: u.z, x1: u.x, y1: 1, z1: u.z, t0: S.t - 1, dur: 0, target: id, head: !!head, from: u.side == 'A' ? 'B0' : 'A0', dmg}) } });
		await pg.mouse.move(550, 340); await pg.mouse.click(550, 340); await f.evaluate(() => window.focus()); await sleep(400);
		const near = (o) => f.evaluate(o => { FpBattle.S.units.forEach(u => { u.bashAt = -9 }); window.AT = o }, o);
		await shot('1-arms-hip');
		await pg.mouse.down({button: 'right'}); await until(() => FpBattle.me.raise >= 1, 60); await sleep(700); await shot('2-arms-ads'); await pg.mouse.up({button: 'right'}); await sleep(400);
		ok('1. first person: the arms and the weapon are drawn without a fault', errs.length == 0, errs.slice(0, 3));
		if (SHOTS) { for (const [i, [w, b, z, d]] of [['pistol', 'light', 'light', 0], ['coil', 'heavy', 'medium', 0.2], ['capacitor', 'balanced', 'heavy', 0.5], ['carbine', 'balanced', 'medium', 0.9], ['rotarycannon', 'heavy', 'heavy', 0.5], ['rockets', 'balanced', 'heavy', 0]].entries()) { await f.evaluate(([w, b, z, d]) => { const me = FpBattle.me; me.build = b; me.suit = Object.assign({}, me.suit, {size: z, w: Object.assign({[w]: RiftFpArms.base(w)}, w == 'pistol' ? {} : {pistol: RiftFpArms.base('pistol')})}); me.ammo = {pistol: {mag: 12, res: 40}, [w]: {mag: RiftFpArms.ARMS[w].mag, res: 90}}; me.weapon = w; RiftFpSoil.clean(me); RiftFpSoil.add(FpBattle.S, me, d) }, [w, b, z, d]); await sleep(900); await shot('3-' + i + '-' + w + '-' + b) }
			await f.evaluate(() => { const me = FpBattle.me; me.build = 'balanced'; me.suit = Object.assign({}, me.suit, {size: 'medium', w: {carbine: RiftFpArms.base('carbine'), pistol: RiftFpArms.base('pistol')}}); me.ammo = {carbine: {mag: 20, res: 90}, pistol: {mag: 12, res: 60}}; me.weapon = 'carbine'; RiftFpSoil.add(FpBattle.S, me, 0.5) }); await sleep(300); await pg.keyboard.press('r'); await sleep(900); await shot('4-reload'); await sleep(1600) }
		/* the bash, by its key, on an enemy in front */
		await near({B0: [0, 78.4], A2: [2.2, 78]}); await sleep(200); await f.evaluate(() => { const e = FpBattle.S.units.find(u => u.id == 'B0'); e.sh = 0; e.hurtAt = FpBattle.S.t; e.hp = 100; e.suit = Object.assign({}, e.suit, {rate: 0}) });
		await pg.keyboard.press('x'); await until(() => EV.some(e => e.type == 'bash' && e.id == FpBattle.me.id), 40); await shot('5-bash'); const b = await until(() => EV.some(e => e.type == 'bashed' && e.id == 'B0'), 40);
		ok('2. X bashes the enemy in front: the weapon\'s butt lands, and takes its damage', !!b && await f.evaluate(() => FpBattle.S.units.find(u => u.id == 'B0').hp == 100 - RiftFpBattle.BASH.dmg), await f.evaluate(() => EV.slice(-8)));
		const v1 = await f.evaluate(() => ({said: SAID.map(q => q && (q.set || q.tone)), played: PLAYED.length})); ok('3. heard: the mercenary\'s shout, made by the voices and played; (0.19.3) the one hit cries nothing', v1.said.includes('bash') && !v1.said.some(x => /^pain/.test(x)) && v1.played >= 1, v1);
		await sleep(1200); await pg.mouse.click(550, 340, {button: 'middle'}); ok('4. the middle button does the same', !!await until(() => EV.filter(e => e.type == 'bash' && e.id == FpBattle.me.id).length >= 2, 60));
		/* seen from over the shoulder, and from others */
		if (SHOTS) { await f.evaluate(() => { FpBattle.cam.fp = false }); for (const [i, h] of [0.07, 0.15, 0.3].entries()) { await f.evaluate(h => { window.HOLD = h }, h); await sleep(500); await shot('6-bash-out' + i) } await f.evaluate(() => { window.HOLD = 0 }); await f.evaluate(() => { FpBattle.cam.fp = true }) }
		/* a shield's tone; on the armour, no cry; an ally down, called and captioned */
		await near({A2: [2.2, 77], A3: [-2.2, 77]}); await sleep(300); await f.evaluate(() => { SAID.length = 0; const me = FpBattle.me; me.sh = 40; hit(me.id, 5) }); const tone = await until(() => SAID.some(q => q && q.tone == 'shield'), 40);
		await f.evaluate(() => { const me = FpBattle.me; me.sh = 0; me.hurtAt = FpBattle.S.t; hit(me.id, 10) }); await sleep(1500); const gr = await f.evaluate(() => SAID.some(q => q && /^pain/.test(q.set || '') && q.id == FpBattle.me.id));
		ok('5. the shield hit is the suit\'s tone; (0.19.3, the owner, 2026-12-19) the armour hit no cry', !!tone && !gr, await f.evaluate(() => SAID.map(q => q && (q.set || q.tone))));
		await f.evaluate(() => { const u = FpBattle.S.units.find(x => x.id == 'A2'); u.sh = 0; u.hp = 5; u.hurtAt = FpBattle.S.t; hit('A2', 20) }); const cap = await until(() => FpBattle.g.radio.some(r => /Man down! .+!/.test(r.text)), 60); await sleep(150); await shot('7-mandown');
		ok('6. an ally downed: "Man down!" over the radio, captioned with who calls and who fell', !!cap, await f.evaluate(() => FpBattle.g.radio.map(r => r.text)));
		const txt = cap && await f.evaluate(() => { const S = FpBattle.S, r = FpBattle.g.radio.find(r => /Man down/.test(r.text)); return {t: r.text, fell: S.units.find(u => u.id == 'A2').name, names: S.units.filter(u => u.side == 'A').map(u => u.name)} }); ok('7. ...by one of one\'s own side', txt && txt.t.endsWith(txt.fell + '!') && txt.names.some(n => n != txt.fell && txt.t.startsWith(n + ': ')), txt);
		/* a heavy frame, and the time a take costs */
		const cost = await f.evaluate(() => { const t0 = performance.now(); let n = 0; for (const p of ['light', 'balanced', 'heavy']) for (const s of RiftFpVoice.PAINS) RiftFpVoice.takes(p, s).forEach((_, i) => { RiftFpVoice.render(p, s, i); n++ }); return (performance.now() - t0) / n }); ok('8. a take is made quickly (under 40 ms here, once each)', cost < 40, cost);
		ok('9. no errors', errs.length == 0, errs.slice(0, 5));
		if (SHOTS) { const c2 = await br.newContext({viewport: {width: 812, height: 375}, hasTouch: true, isMobile: true}); const p2 = await c2.newPage(); await p2.goto(`http://127.0.0.1:${PORT}/desk.html`); await p2.evaluate(s => { window.SAVES = s; go('www/flashpoint/index.html?game=flashpoint&debug&fast') }, await S()); const g2 = async sel => { for (let i = 0; i < 200; i++) { const q = p2.frames().find(x => x.name() == 'A'); if (q && await q.evaluate(s => !!document.querySelector(s), sel).catch(() => false)) { await q.click(sel); return } await sleep(100) } }; await g2('#ovBody button[data-id]'); await g2('#fpContracts'); await g2('.fp-offer'); await g2('#fpDeploy'); await sleep(6000); await p2.screenshot({path: path.join(SHOTS, '8-touch.jpg'), type: 'jpeg', quality: 85}); await c2.close() }
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
