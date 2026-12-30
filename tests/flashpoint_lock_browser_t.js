/* Flashpoint, Stage D Part D10 item 2, in Chromium (Playwright): rockets that lock on (docs/plan-flashpoint.md Part 3; fp-lock.js). The rocket
   tube's own words in the fitting; at Hollow Reach, the tube braced on a carrier of the convoy: the corners closing on it, the words under
   the sights, the lock; a rocket let go wide of it that comes round and strikes it; nothing drawn from the hip; no errors.
   (That its words lie on nothing, in nine languages and on a phone: flashpoint_hud_browser_t.js.)
     node tests/flashpoint_lock_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8878), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpl-'));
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
		await f.evaluate(() => { const m = FpDebug.game.m, G = FpDebug.Gr; m.fits = [G.put(G.stockFit('heavy-assault', 'One'), 'mount.large', {id: 'rockets', tier: 'std'})]; m.fit = 0 });
		await f.click('#fpFitting'); f = await until(() => !!document.querySelector('.fp-srow[data-slot="mount.large"]')); await f.click('.fp-srow[data-slot="mount.large"]');
		f = await until(() => document.querySelectorAll('#fpOpts .fp-opt').length > 1); await sleep(300); await shot('1-fitting'); const says = await f.evaluate(() => [...document.querySelectorAll('#fpOpts .fp-opt')].map(b => b.textContent));
		ok('1. the rocket tube says in the fitting what it locks on to', says.some(s => /aimed at a machine or a giant, they lock on/.test(s)), says);
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')); await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		/* the board's Dreadnought, fought on the side that stops it whichever the contract is for */
		await f.evaluate(() => { const make = RiftFpBattle.make; RiftFpBattle.make = o => make(Object.assign({}, o, {attack: false})) });
		const i = await f.evaluate(() => { const o = FpDebug.offers(), i = o.findIndex(x => x.mode == 'dread'); return i }); await f.click(`.fp-offer[data-i="${i}"]`);
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy'); f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden);
		const side = await f.evaluate(() => [FpBattle.S.dr.def, FpBattle.me.side]); ok('2. a battle to stop the Dreadnought', side[0] == side[1], side);
		/* the player held where the right-hand carrier is in clear sight, the others out of it, the sights kept on it (or OFF degrees beside it) */
		const where = await f.evaluate(() => { const {S, me, cam} = FpBattle, F = S.F, V = RiftFpView; window.EV = []; window.OFF = 0; let n = 0, at = null; const c = S.dr.carriers[1];
			const spot = () => { for (const x of [60, 50, 40, 30, 70]) for (const z of [0, 15, 30, -15, 45]) { const [a, b] = F.world({x: c.x, z: c.z, yaw: c.yaw}, x, z), g = F.groundAt(a, b); if (F.topAt(a, b) > g + 0.1) continue; const q = F.blocked(a, g + 1.6, b, c.x, c.y + 2.7, c.z); if (q && q.dyn && q.dyn.carrier == 1) return [x, z] } return null }; at = spot(); if (!at) return null;
			me.weapon = 'rockets'; me.cd = 0; window.HP = [];
			setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = u.goalAt = S.t + 9; u.cd = 9; u.goal = [u.x, u.z]; u.x = 60 + u.i; u.z = -170 } S.dr.turrets.forEach(t => { t.cd = 9 }); me.hp = me.suit.hp; me.ammo.rockets.res = 8; const [a, b] = F.world({x: c.x, z: c.z, yaw: c.yaw}, at[0], at[1]); me.x = a; me.z = b; me.y = F.groundAt(a, b); me.vx = me.vz = 0; HP.push(c.hp);
				for (const e of S.events) if (e.n > n) { n = e.n; if (e.id == me.id || e.type == 'boom') EV.push({type: e.type, what: e.what, t: e.t}) } }, 8);
			/* the view turned until the sight itself (the middle of the picture) is on it */
			const hold = () => { const C = V.camera(S, me, cam), want = [c.x - C.p[0], c.y + 2.7 - C.p[1], c.z - C.p[2]], yaw = Math.atan2(want[0], want[2]) + OFF * Math.PI / 180, pitch = Math.atan2(want[1], Math.hypot(want[0], want[2])); cam.yaw = yaw; cam.pitch = pitch - cam.kick; requestAnimationFrame(hold) }; if (V.camera(S, me, cam).p) hold(); return at });
		ok('3. somewhere in clear sight of a carrier', Array.isArray(where), where);
		const now = () => f.evaluate(() => { const me = FpBattle.me; return {lock: me.lock, k: me.lockK, raise: me.raise, drawn: FpBattle.g && FpBattle.g.lock, ev: EV.map(e => e.type), t: FpBattle.S.t} });
		await sleep(1500); const hip = await now(); ok('4. from the hip, nothing', hip.lock == null && !hip.drawn, hip);
		await pg.mouse.move(550, 340); await pg.mouse.down({button: 'right'});
		const part = await until(() => FpBattle.me.lock == 'carrier1' && FpBattle.me.lockK > 0.3 && FpBattle.me.lockK < 0.9); await shot('2-locking'); ok('5. braced on it, it begins to lock', !!part, await now());
		await until(() => FpBattle.me.lockK == 1); await sleep(400); await shot('3-locked'); const on = await now(); ok('6. and has it: told, and drawn over the carrier', on.k == 1 && on.ev.includes('locked') && on.drawn && on.drawn.on && Math.abs(on.drawn.x - 550) < 60 && Math.abs(on.drawn.y - 340) < 60, on);
		/* let go 9° wide of it */
		await f.evaluate(() => { OFF = 9 }); await sleep(250); const hp0 = await f.evaluate(() => FpBattle.S.dr.carriers[1].hp); await pg.mouse.down(); await until(() => FpBattle.S.slugs.some(q => q.w == 'rockets')); await pg.mouse.up(); await sleep(300); await shot('4-flying');
		const sk = await f.evaluate(() => EV.filter(e => e.type == 'boom').length); await until(() => EV.some(e => e.type == 'boom' && e.what == 'rocket'), 100); await shot('5-struck'); const hit = await f.evaluate(() => FpBattle.S.dr.carriers[1].hp);
		ok('7. a rocket let go 9° wide of it comes round and strikes it', sk == 0 && hp0 - hit > 100, [hp0, hit, sk]);
		await pg.mouse.up({button: 'right'}); await sleep(700); const off = await now(); ok('8. gone with the aim', off.lock == null && !off.drawn, off);
		ok('9. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
