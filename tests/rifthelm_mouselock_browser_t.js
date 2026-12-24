/* Rifthelm's mouse flight with the mouse locked, in Chromium (Playwright) (0.7.8): turning mouse flight on holds the
   pointer (Pointer Lock) and hides it; moving the mouse steers through a virtual pointer drawn on the HUD; the radial
   menu frees it and it's held again when the menu goes; the escape menu frees it and Resume takes it back; a click that
   takes the lock back doesn't fire; in a frame that refuses the lock, mouse flight works as before.
     node tests/rifthelm_mouselock_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8706), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ermlock-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* the desktop's side, one account per page: saves kept, and each record's writes counted */
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.WRITES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){WRITES[m.game]=(WRITES[m.game]||0)+1;SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [];
async function open(ctx, q) {
	const pg = await ctx.newPage();
	pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries, arg) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) }
	return fr();
}




(async () => {
	fs.writeFileSync(path.join(W, 'desk0.html'), fs.readFileSync(path.join(W, 'desk.html'), 'utf8').replace(' allow-pointer-lock', ''));
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	const launchIn = async (desk) => {
		const pg = await br.newPage({viewport: {width: 1000, height: 640}});
		pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/WebSocket|Blocked pointer lock .*sandboxed/.test(m.text())) errs.push(m.text()) });
		await pg.goto(`http://127.0.0.1:${PORT}/${desk}#debug`);
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		await f.evaluate(() => { RiftEncounters.hostile = () => false; RiftDebug.game.npcs.length = 0 });
		return {pg, f};
	};
	const st = f => f.evaluate(() => { const g = RiftDebug.game, h = document.getElementById('hud'); return {locked: document.pointerLockElement === h, ptr: g.ptr && [Math.round(g.ptr.x), Math.round(g.ptr.y)], mstick: !!g.hudData && !!g.hudData.mstick, radial: !!g.radial, ov: !document.getElementById('ov').hidden, shots: g.shots.filter(x => x.owner == g.pcs.id || x.owner == 'me').length, w: RiftDebug.s.w ? RiftDebug.s.w.map(v => +v.toFixed(3)) : null} });
	/* (headless Chromium floods itself with moves under a lock, and can be seconds behind in freeing the mouse or giving it: waited for) */
	const freed = async (f, free) => { for (let i = 0; i < 80 && (await st(f)).locked == free; i++) await sleep(100) };
	try {
		const {pg, f} = await launchIn('desk.html');
		await pg.mouse.move(500, 320);
		/* mouse flight on (with a click in the flight, the gesture the browser wants) */
		await f.evaluate(() => { RiftDebug.game.mouseFly = true });
		await pg.mouse.click(500, 320); await sleep(600);
		const A = await st(f);
		ok('1. with mouse flight on, a click holds the mouse (locked to the frame, hidden) and doesn\'t fire', A.locked && A.shots == 0, A);
		/* moving the mouse: the virtual pointer moves off the centre, and the ship turns */
		/* (headless Chromium's own mouse moves under a lock come as nonsense pairs, so the moves are sent as the browser
		   sends a hand's: pointer events carrying movementX) */
		for (let i = 0; i < 10; i++) { await f.evaluate(() => document.getElementById('hud').dispatchEvent(new PointerEvent('pointermove', {movementX: 20, movementY: 0, bubbles: true, pointerType: 'mouse'}))); await sleep(30) }
		await sleep(800);
		const B = await st(f), Wd = await f.evaluate(() => [innerWidth, innerHeight]);
		ok('2. moving the locked mouse moves the virtual pointer (drawn on the HUD) and the ship turns', B.locked && B.ptr && B.mstick && Math.abs(B.ptr[0] - A.ptr[0]) > 20 && B.w && Math.hypot(...B.w) > 0.01, {A, B, Wd});
		/* the radial menu: hold the backquote key */
		await pg.keyboard.down('Backquote'); await sleep(500);
		const C = await st(f);
		await pg.keyboard.up('Backquote'); await sleep(900);
		const D = await st(f);
		ok('3. the radial menu frees the mouse; when it goes, the mouse is held again', C.radial && !C.locked && !D.radial && D.locked, {C, D});
		/* (0.9.14) mouse flight turned on from the radial menu, held longer than the engine's moment after a key: held when the key
		   is let go, without a click */
		await f.evaluate(() => { RiftDebug.game.mouseFly = false }); await freed(f, true); await sleep(400);
		await pg.keyboard.down('Backquote'); await sleep(400);
		const Rm = await f.evaluate(() => { const g = RiftDebug.game, L = g.hudData && g.hudData.radial ? g.hudData.radial.items : []; const i = L.findIndex(x => /^Mouse flight/.test(x.name)); return {i, n: L.length} });
		await f.evaluate(() => Object.defineProperty(navigator, 'userActivation', {value: {isActive: false}, configurable: true}));
		await sleep(1600);
		/* (the item chosen as the pointer's direction would: the pointer kept still, at the centre) */
		await f.evaluate(i => { const g = RiftDebug.game; g.ptr = null; if (g.radial) g.radial.sel = i }, Rm.i);
		await pg.keyboard.up('Backquote'); await sleep(900); await freed(f, false);
		const Rk = Object.assign(await st(f), {fly: await f.evaluate(() => RiftDebug.game.mouseFly)});
		await f.evaluate(() => { delete navigator.userActivation });
		ok('3b. mouse flight chosen in the radial menu (held long, the engine\'s moment after a key past): the mouse is held when the key is let go, no click', Rm.i >= 0 && Rk.fly && Rk.locked && !Rk.radial && Rk.shots == D.shots, {Rm, Rk});
		/* (0.9.31) what made 3b open the escape menu now and then: the mouse asked for twice (in the key's release, and again as the
		   menu closed, before the first was answered), and Chromium's 'not locked' of a lock never yet held taken for Esc. Here with
		   the asking only counted, and that answer given by hand: no lock is taken */
		await f.evaluate(() => { RiftDebug.game.mouseFly = false }); await freed(f, true); await sleep(400);
		await pg.keyboard.down('Backquote'); await sleep(400);
		await f.evaluate(i => { const g = RiftDebug.game, h = document.getElementById('hud'); window.ASKED = 0; h.requestPointerLock = () => { window.ASKED++ };
			window.addEventListener('keyup', () => { g.ptr = null; if (g.radial) g.radial.sel = i; setTimeout(() => { window.SOON = window.ASKED }, 400) }, {once: true, capture: true}) }, Rm.i);
		await pg.keyboard.up('Backquote'); await sleep(700);
		const Rs = await f.evaluate(() => { const g = RiftDebug.game, o = {fly: g.mouseFly, soon: window.SOON}; document.dispatchEvent(new Event('pointerlockchange')); return o }); await sleep(300);
		Object.assign(Rs, await st(f)); await f.evaluate(() => { delete document.getElementById('hud').requestPointerLock });
		ok('3c. the release asks for the mouse once; an answer that it isn\'t held, before it ever was, doesn\'t open the escape menu', Rs.fly && Rs.soon == 1 && !Rs.ov, Rs);
		await pg.mouse.click(500, 320); await sleep(600); await freed(f, false);
		/* the escape menu */
		await pg.keyboard.press('Escape'); await sleep(600);
		const E1 = await st(f);
		await f.click('#ovBtns button'); await sleep(900);
		const E2 = await st(f);
		ok('4. Esc opens the escape menu with the mouse free; Resume closes it and holds the mouse again', E1.ov && !E1.locked && !E2.ov && E2.locked, {E1, E2});
		/* freed with no gesture left: the next click takes it back, and doesn't fire */
		/* (the browser's grace after a click or key, a few seconds, made to have run out) */
		await f.evaluate(() => Object.defineProperty(navigator, 'userActivation', {value: {isActive: false}, configurable: true}));
		await pg.keyboard.press('Escape'); await sleep(500);
		await f.evaluate(() => { document.querySelector('#ovBtns button').click() }); await sleep(1500);   /* (closed by the page itself: no gesture to lock with) */
		const F1 = Object.assign(await st(f), {said: await f.evaluate(() => RiftDebug.game.msgs.some(m => /Click to fly with the mouse again/.test(m.text)))});
		await pg.mouse.click(500, 320); await sleep(700);
		const F2 = await st(f), Wd0 = await f.evaluate(() => [RiftDebug.game.lastView ? RiftDebug.game.lastView.w / 2 : 0]);
		ok('5. with no click or key to lock with (the menu closed by the page), it waits; the next click in flight takes it back without firing', !F1.locked && !F1.ov && F2.locked && F2.shots == F1.shots && F2.ptr && Math.abs(F2.ptr[0] - Wd0[0]) < 5 && F1.said, {F1, F2});
		/* mouse flight off: freed */
		await f.evaluate(() => { RiftDebug.game.mouseFly = false }); await sleep(400);
		ok('6. mouse flight off frees the mouse', !(await st(f)).locked);
		/* a frame that refuses the lock: mouse flight as before, the pointer seen and steering from where it is */
		const X = await launchIn('desk0.html');
		await X.f.evaluate(() => { RiftDebug.game.mouseFly = true });
		await X.pg.mouse.click(500, 320); await sleep(500);
		await X.pg.mouse.move(800, 320); await sleep(800);
		const G = await st(X.f), G2 = await X.f.evaluate(() => ({ok: RiftDebug.game && true}));
		ok('7. where the host refuses the lock, mouse flight works as before: the pointer free, steering from where it is', !G.locked && G.ptr && G.ptr[0] > 600 && G.w && Math.hypot(...G.w) > 0.01, G);
		ok('8. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
