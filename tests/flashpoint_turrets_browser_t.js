/* Flashpoint, Stage D Part D10 item 2, in Chromium (Playwright): the turrets on Frostgate Crag's bunkers (fp-turret.js): one idle, how to take it said beside it,
   E held till it is ours, firing at an enemy, then in the enemy's hands firing at us, and shot to a wreck through the sights; no errors.
   (That its words lie on nothing, in nine languages and on a phone: flashpoint_hud_browser_t.js.)
     node tests/flashpoint_turrets_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8879), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const i = await f.evaluate(() => FpDebug.offers().findIndex(x => (!x.mode || x.mode == 'koth') && !x.field)); ok('1. a battle for the cannon on the board', i >= 0, i); await f.click(`.fp-offer[data-i="${i}"]`);
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy'); f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden);
		/* the others kept out of it (FOE: one of them stood 18 m in front of the turret); the player where AT says, looking where LOOK says */
		await f.evaluate(() => { const {S, me, cam} = FpBattle, F = S.F, g = S.guns[me.side == 'A' ? 0 : 1], out = g.z > 0 ? 1 : -1; let n = 0; window.G = g; window.EV = []; window.FOE = null; window.AT = [g.x + 7, g.z + 9 * out]; window.LOOK = [g.x, g.y, g.z];
			setInterval(() => { for (const u of S.units) if (u != me && u != FOE) { u.state = 'pod'; u.podT = 1e9 } if (FOE) { FOE.state = 'alive'; FOE.phase = 0; FOE.aim = null; FOE.aimAt = FOE.goalAt = S.t + 9; FOE.cd = 9; FOE.goal = null; FOE.x = g.x; FOE.z = g.z - 18 * out; FOE.y = F.groundAt(FOE.x, FOE.z); FOE.hp = FOE.suit.hp; FOE.vx = FOE.vz = 0 }
				if (me.state == 'alive') { me.hp = me.suit.hp; me.x = AT[0]; me.z = AT[1]; me.y = F.groundAt(me.x, me.z); me.vx = me.vz = 0 } for (const e of S.events) if (e.n > n) { n = e.n; EV.push(e.type + (e.what ? ':' + e.what : '')) } }, 8);
			const hold = () => { const C = RiftFpView.camera(S, me, cam), w = [0, 1, 2].map(i => LOOK[i] - C.p[i]); cam.yaw = Math.atan2(w[0], w[2]); cam.pitch = Math.atan2(w[1], Math.hypot(w[0], w[2])) - cam.kick; requestAnimationFrame(hold) }; hold(); window.OUT = out });
		const now = () => f.evaluate(() => ({held: G.held, p: G.p, hp: G.hp, state: G.state, side: FpBattle.me.side, ev: [...new Set(EV)], caps: FpBattle.g && FpBattle.g.caps.map(c => c.text)}));
		await sleep(1200); await shot('1-idle'); const a = await now(); ok('2. one stands on the bunker, nobody\'s', !a.held && a.state == 'alive', a);
		await f.evaluate(() => { AT = [G.x, G.z + 2.5 * OUT] }); await sleep(600); await shot('2-beside');
		await pg.mouse.click(550, 340); await pg.keyboard.down('e'); await until(() => G.p > 0.4); await shot('3-taking'); const b = await now(); ok('3. E held beside it begins to take it', b.p > 0.3, b);
		await until(() => G.held); await pg.keyboard.up('e'); const c = await now(); ok('4. and it is ours', c.held == c.side && c.ev.includes('guntaken'), c); await f.evaluate(() => { AT = [G.x + 7, G.z + 9 * OUT] }); await sleep(500); await shot('4-ours');
		await f.evaluate(() => { const {S, me} = FpBattle; FOE = S.units.find(u => u.side != me.side) }); await until(() => EV.filter(e => e == 'gunshot').length > 3); await shot('5-firing'); const d = await now(); ok('5. it fires at an enemy it sees', d.ev.includes('gunshot'), d);
		/* turned on us, and shot at with the weapon in hand */
		await f.evaluate(() => { FOE = null; G.held = FpBattle.me.side == 'A' ? 'B' : 'A'; AT = [G.x + 6, G.z + 16 * OUT] }); await sleep(900); await shot('6-theirs'); const e0 = await now(); ok('6. in the enemy\'s hands it fires at us', await f.evaluate(() => FpBattle.g.hurtFrom.length > 0 || EV.includes('hit')) || !!(await until(() => FpBattle.g.hurtFrom.length > 0)), e0);
		await pg.mouse.down({button: 'right'}); await sleep(300); await pg.mouse.down(); await until(() => G.hp < G.max * 0.6); await shot('7-hit'); await until(() => G.state == 'wrecked', 400); await pg.mouse.up(); await pg.mouse.up({button: 'right'}); await sleep(300); await shot('8-wreck'); const w = await now(); ok('7. the sights on it, the carbine wrecks it', w.state == 'wrecked' && w.ev.includes('boom:turret'), w);
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
