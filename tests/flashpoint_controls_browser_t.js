/* Rifthelm: Flashpoint 0.9.0's controls and settings in Chromium (Playwright), as the Rudolf OS desktop opens it (the owner,
   2026-12-17: "Resolve the existing issues with Flashpoint's firing, aiming, and movement functions. Keybinds that break or
   don't work properly need to be diagnosed and fixed as well." and the settings in the escape menu, kept apart from Rifthelm's).
   At 60 frames a second (the renderer's drawing skipped, as a fast machine runs it), every press and quick click reaches the
   battle: 0.8.0 lost most of them between its 30 steps a second. The pause menu's settings: a key rebound and working at once,
   a toggled crouch, aiming with the sprint key held standing still, the mouse's Back button kept from the page, a fast turn of
   the mouse kept, captions; Flashpoint's language and settings in their own save, Rifthelm's untouched.
     node tests/flashpoint_controls_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8882), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpc-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* the desktop, with a Rifthelm save whose settings say German */
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={rifthelm:{settings:{lang:'de',graphics:{quality:'low',fov:80},controls:{mouseSens:150}}}};
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});
 else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=m.data;reply({})}else reply({})});
window.go=s=>{document.getElementById('A').src=s};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const ctx = await br.newContext({viewport: {width: 1000, height: 640}});
		/* (the pointer lock refused: headless Chromium, holding it, floods itself with mouse moves; the buttons and keys work without it) */
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock|refused for the test/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 600)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		const s0 = await f.evaluate(() => ({lang: document.documentElement.lang, fs: JSON.parse(JSON.stringify(FpDebug.game.fs))}));
		ok('1. the first settings: Rifthelm\'s language (German), and nothing else of Rifthelm\'s (its low quality, wider view and faster mouse stay its own)',
			s0.lang == 'de' && s0.fs.lang == 'de' && s0.fs.graphics.quality == 'high' && s0.fs.graphics.fov == 62 && s0.fs.controls.mouseSens == 100, s0);
		/* (0.38.1) the contracts in German; the settings' controls named, for a screen reader, as their rows are */
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); const de = await f.evaluate(() => [...document.querySelectorAll('.fp-offer')].map(b => b.textContent));
		ok('1a. (0.38.1) the board in German: "Angriff bei" and "verteidigen", no "Attack at" or "Defend"', de.some(t => /Angriff bei |verteidigen/.test(t)) && !de.some(t => /Attack at|Defend /.test(t)), de.slice(0, 4));
		if (process.argv[3]) { fs.mkdirSync(process.argv[3], {recursive: true}); await pg.screenshot({path: path.join(process.argv[3], 'board-de.png')}) }
		await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpSettingsHome'));
		/* the settings from the mercenary's screen: the language to English */
		await f.click('#fpSettingsHome'); f = await until(() => document.querySelectorAll('#fpSet .st-tabs button').length == 3);
		const named = []; for (const t of [0, 1, 2]) { await f.click('#fpSet .st-tabs button[data-tab="' + t + '"]'); named.push(...await f.evaluate(() => [...document.querySelectorAll('#fpSetPage [data-set]')].map(c => [c.getAttribute('aria-label'), c.closest('.st-row').querySelector('label').textContent]))) }
		ok('1b. (0.38.1) each of the settings\' ' + named.length + ' sliders and lists has its row\'s words as its name, not its place in the save', named.length > 40 && named.every(([a, l]) => a && a == l) && named.some(([a]) => a == 'Auflösung'), named.filter(([a, l]) => a != l).slice(0, 5));
		await f.click('#fpSet .st-tabs button[data-tab="2"]'); await f.selectOption('select[data-set="lang"]', 'en'); await sleep(500);
		const s1 = await f.evaluate(() => ({lang: document.documentElement.lang, tab: document.querySelector('#fpSet .st-tabs button.on').dataset.tab, title: document.getElementById('ovT').textContent}));
		await f.click('#fpSetBack'); f = await until(() => !!document.getElementById('fpContracts'));
		const sv1 = await pg.evaluate(() => JSON.parse(JSON.stringify(SAVES)));
		ok('2. the mercenary\'s screen has Settings: Flashpoint\'s own language chosen, the page in it at once, kept in Flashpoint\'s own save; Rifthelm\'s save untouched (still German)',
			s1.lang == 'en' && s1.tab == '2' && s1.title == 'Settings' && sv1['rifthelm-fp-settings'] && sv1['rifthelm-fp-settings'].lang == 'en' && sv1.rifthelm.settings.lang == 'de' && sv1.rifthelm.settings.graphics.quality == 'low', {s1, fps: sv1['rifthelm-fp-settings'], r: sv1.rifthelm});
		/* a battle, the others kept away; drawn cheaply so it runs at the screen's rate */
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.me.state == 'alive' && !document.getElementById('fpBattle').hidden && !FpBattle.g.paused);
		await f.evaluate(() => { const {S, me, R} = FpBattle; R.frame = () => {};
			window.keep = setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; u.x = u.side == 'A' ? 90 + u.i : -90 - u.i; u.z = 140 } me.hp = me.suit.hp; for (const w in me.ammo) me.ammo[w].res = 999 }, 50);
			window.EV = []; let n = 0; setInterval(() => { for (const e of S.events) if (e.n > n) { n = e.n; if (e.id == me.id) EV.push(e.type) } }, 20);
			window.FR = 0; const c = () => { FR++; requestAnimationFrame(c) }; requestAnimationFrame(c) });
		await pg.mouse.click(500, 320); await sleep(400);
		const rate = await f.evaluate(async () => { const a = FR, t = FpBattle.S.t; await new Promise(r => setTimeout(r, 1000)); return {fps: FR - a, steps: Math.round((FpBattle.S.t - t) * 30)} });
		const count = t => f.evaluate(x => EV.filter(e => e == x).length, t), clear = () => f.evaluate(() => { EV.length = 0 });
		await pg.keyboard.press('Digit2'); await sleep(900); await clear();
		for (let i = 0; i < 10; i++) { await pg.mouse.down(); await sleep(6); await pg.mouse.up(); await sleep(420) }
		const shots = await count('shot');
		await f.evaluate(() => { FpBattle.me.ammo.pistol.mag = 2 }); await clear();
		for (let i = 0; i < 6; i++) { await pg.keyboard.press('KeyR'); await sleep(2100); await f.evaluate(() => { FpBattle.me.ammo.pistol.mag = 2 }) }
		const reloads = await count('reload');
		for (let i = 0; i < 6; i++) { await f.evaluate(() => { const me = FpBattle.me; me.x = 0; me.z = 60 }); await pg.keyboard.press('KeyX'); await sleep(1100) }
		const bashes = await count('bash');
		ok('3. at ' + rate.fps + ' frames a second (' + rate.steps + ' battle steps): every quick click fires (10 of 10), every R reloads (6 of 6), every X bashes (6 of 6); 0.8.0 lost most of them between steps',
			rate.fps > rate.steps * 1.5 && shots == 10 && reloads == 6 && bashes == 6, {rate, shots, reloads, bashes});
		let jumps = 0; for (let i = 0; i < 5; i++) { await until(() => FpBattle.me.onGround, 60); await sleep(150); const a = await count('jump'); await pg.keyboard.press('Space'); await sleep(250); if (await count('jump') > a) jumps++ }
		ok('4. every Space on the ground jumps (5 of 5)', jumps == 5, jumps);
		/* aiming with the sprint key held, standing still (0.8.0: the sights stayed down) */
		await pg.keyboard.press('Digit1'); await sleep(900);
		await pg.keyboard.down('ShiftLeft'); await pg.mouse.down({button: 'right'}); await sleep(500); const adsStill = await f.evaluate(() => FpBattle.g.ads);
		await pg.keyboard.down('KeyW'); await sleep(500); const adsRun = await f.evaluate(() => FpBattle.g.ads); await pg.keyboard.up('KeyW'); await pg.mouse.up({button: 'right'}); await pg.keyboard.up('ShiftLeft');
		ok('5. aiming with the sprint key held standing still; a sprint that runs lowers the sights', adsStill === true && adsRun === false, {adsStill, adsRun});
		/* the mouse's Back and Forward buttons, kept from the page; a fast turn kept, a lone leap dropped */
		const mb = await f.evaluate(() => { const c = document.getElementById('fpGL'), r = []; for (const b of [3, 4]) for (const t of ['mousedown', 'mouseup']) { const e = new MouseEvent(t, {button: b, bubbles: true, cancelable: true}); c.dispatchEvent(e); r.push(e.defaultPrevented) } return r });
		const turn = await f.evaluate(async () => { const c = document.getElementById('fpGL'), b = c.getBoundingClientRect(), cam = FpBattle.cam, mv = (dx, dy) => dispatchEvent(new MouseEvent('mousemove', {clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, movementX: dx, movementY: dy, bubbles: true}));
			const wait = ms => new Promise(r => setTimeout(r, ms));
			mv(1, 0); await wait(150); const y0 = cam.yaw; mv(500, 0); await wait(50); const y1 = cam.yaw;   /* (a leap out of a still mouse: dropped) */
			await wait(150); for (const d of [60, 180, 340, 420, 380]) { mv(d, 0); await wait(16) } await wait(60); const y2 = cam.yaw; return {leap: y1 - y0, run: y2 - y1} });
		ok('6. the mouse\'s Back and Forward buttons don\'t leave the battle; a fast turn (movements over 300 px in a run) turns the view, a lone leap from a still mouse is dropped',
			mb.every(Boolean) && Math.abs(turn.leap) < 0.01 && turn.run > 2, {mb, turn});
		/* the pause menu */
		await pg.keyboard.press('Escape'); f = await until(() => FpBattle.g.paused && !!document.getElementById('fpSettings'));
		const menu = await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].map(b => b.id));
		ok('7. Esc pauses: going on, the settings, or leaving', menu.join() == 'fpResume,fpSettings,fpLeave', menu);
		await f.click('#fpSettings'); f = await until(() => document.querySelectorAll('#fpSet .st-tabs button').length == 3);
		const pages = [];
		for (const t of [0, 1, 2]) { await f.click('#fpSet .st-tabs button[data-tab="' + t + '"]'); pages.push(await f.evaluate(() => [...document.querySelectorAll('#fpSetPage h3')].map(h => h.textContent).join(','))) }
		ok('8. the settings over the battle: three pages, made for the ground battle', pages[0] == 'Graphics,Audio,HUD' && pages[1] == 'How the keys work,Keyboard and gamepad,Mouse,Gamepad,Touch controls' && pages[2] == 'Language,Accessibility,Chat,Voice', pages);
		/* jump rebound to F (taken from Inject and repair); crouch to toggle; captions on */
		await f.click('#fpSet .st-tabs button[data-tab="1"]'); await f.click('.st-key[data-bind="jump"][data-kslot="0"]'); await pg.keyboard.press('KeyF'); await sleep(200);
		const note = await f.evaluate(() => document.getElementById('fpSetPage').textContent);
		await f.selectOption('select[data-set="controls.crouch"]', 'toggle');
		await f.click('#fpSet .st-tabs button[data-tab="2"]'); await f.selectOption('select[data-set="a11y.captions"]', '1');
		await pg.keyboard.press('Escape'); await sleep(200); const back = await f.evaluate(() => !!document.getElementById('fpResume'));
		await pg.keyboard.press('Escape'); await sleep(300); const resumed = await f.evaluate(() => !FpBattle.g.paused);
		ok('9. a key rebound (F to jump: "Taken from Inject and repair"); Esc from the settings to the menu, Esc again to the battle', /Taken from Inject and repair/.test(note) && back && resumed, {back, resumed});
		await pg.mouse.click(500, 320); await sleep(300);
		let fj = 0, sj = 0; for (let i = 0; i < 2; i++) { await until(() => FpBattle.me.onGround, 60); await sleep(150); let a = await count('jump'); await pg.keyboard.press('KeyF'); await sleep(250); if (await count('jump') > a) fj++;
			await until(() => FpBattle.me.onGround, 60); await sleep(150); a = await count('jump'); await pg.keyboard.press('Space'); await sleep(250); if (await count('jump') > a) sj++ }
		const hint = await f.evaluate(() => FpBattle.g.hint('revive'));
		ok('10. F jumps at once, Space no longer does; the prompts name the keys as bound (the injector on E alone)', fj == 2 && sj == 0 && hint == 'Hold E to inject', {fj, sj, hint});
		await pg.keyboard.press('KeyC'); await sleep(300); const c1 = await f.evaluate(() => FpBattle.me.crouch); await sleep(400); const c2 = await f.evaluate(() => FpBattle.me.crouch);
		await pg.keyboard.press('KeyC'); await sleep(300); const c3 = await f.evaluate(() => FpBattle.me.crouch);
		ok('11. crouch toggled: one press down, staying down, another up', c1 && c2 && !c3, {c1, c2, c3});
		await f.evaluate(() => { FpBattle.me.nades = 3 }); await pg.keyboard.press('KeyG'); const capt = await until(() => FpBattle.g.caps.some(c => /^Explosion (ahead|behind|to the (left|right))$/.test(c.text)), 80);
		ok('12. captions on: the grenade\'s blast captioned, and where it was', !!capt, await f.evaluate(() => FpBattle.g.caps));
		await sleep(600);
		const sv2 = await pg.evaluate(() => JSON.parse(JSON.stringify(SAVES)));
		const fsv = sv2['rifthelm-fp-settings'], merc = sv2['rifthelm-merc-1'];
		ok('13. kept in Flashpoint\'s own save (the key, the toggle, the captions); Rifthelm\'s save as it was',
			fsv && fsv.controls.keys.jump[0] == 'KeyF' && fsv.controls.crouch == 'toggle' && fsv.a11y.captions === true && JSON.stringify(sv2.rifthelm) == JSON.stringify({settings: {lang: 'de', graphics: {quality: 'low', fov: 80}, controls: {mouseSens: 150}}}) && !!merc, {fsv: fsv && fsv.controls, r: sv2.rifthelm});
		ok('14. no errors on the page', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)) }
	await br.close(); srv.kill();
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
