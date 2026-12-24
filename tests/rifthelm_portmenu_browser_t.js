/* Rifthelm's escape menu in port, in Chromium (Playwright) (0.9.23, the owner, 2026-12-15: "the escape menu needs to be
   accessible while in port the same way that it is available while flying"): Esc opens it over the starport, as in
   flight; so do P and the port's own Menu button; Resume closes it, back to the starport's screen with its keys; a
   key typed into a field in port (a ship's name) doesn't open it; no errors.
     node tests/rifthelm_portmenu_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8726), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erpmenu-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* the desktop's side, one account per page: saves kept, and each record's writes counted */
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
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
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const pg = await open(await br.newContext({viewport: {width: 1100, height: 700}}), 'debug');
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		const state = () => f.evaluate(() => ({ov: !document.getElementById('ov').hidden, t: (document.getElementById('ovT') || {}).textContent, paused: RG.paused, port: !document.getElementById('port').hidden, focusInPort: !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('#port'))}));
		await f.click('#port [data-screen="market"]'); await sleep(300);
		const s0 = await state();
		ok('0. docked: the starport\'s screen, no menu', s0.port && !s0.ov && !s0.paused, s0);
		await pg.keyboard.press('Escape'); await sleep(500);
		const s1 = await state();
		ok('1. Esc in port opens the escape menu over the starport, the game paused, as in flight', s1.ov && s1.t == 'Paused' && s1.paused && s1.port, s1);
		await f.click('#ovBtns button.primary'); await sleep(400);
		const s2 = await state();
		ok('2. Resume: the menu gone, back to the starport with the keys there (its screen focused)', !s2.ov && !s2.paused && s2.port && s2.focusInPort, s2);
		await pg.keyboard.press('2'); await sleep(300);
		const scr = await f.evaluate(() => !!document.querySelector('#port [data-screen="station"][aria-current="page"]'));
		ok('2b. ...and the starport\'s own keys still work (2: the Station, from the Market)', scr, scr);
		await pg.keyboard.press('KeyP'); await sleep(500);
		const s3 = await state();
		ok('3. P opens it too', s3.ov && s3.paused, s3);
		await f.click('#ovBtns button.primary'); await sleep(400);
		await f.click('#port .pt-menu'); await sleep(500);
		const s4 = await state();
		ok('4. the port\'s own Menu button (for the mouse and touch) opens it', s4.ov && s4.t == 'Paused' && s4.paused, s4);
		await f.click('#ovBtns button.primary'); await sleep(400);
		/* a field in port: typing P there is a letter, not the menu */
		const field = await f.evaluate(() => { const i = document.createElement('input'); i.id = 'pmTest'; document.querySelector('#port .pt-main').appendChild(i); i.focus(); return true });
		await pg.keyboard.press('KeyP'); await sleep(400);
		const s5 = await state(), typed = await f.evaluate(() => document.getElementById('pmTest').value);
		ok('5. a key typed into a field in port (P) is a letter, not the menu', field && !s5.ov && typed == 'p', {s5, typed});
		ok('6. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P}/${P + F} passed`); process.exit(F ? 1 : 0);
})();
