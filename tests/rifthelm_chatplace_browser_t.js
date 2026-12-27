/* The system's name in chat's place line and on the Wing screen (docs/plan-rifthelm-drydock-sectors.md, Part 3, items 3 and 4), in
   Chromium (Playwright), a wing of two through the Node relay on loopback: the System channel says which system it is read in, by
   the name the game shows it by (an unclaimed one by its sector's); the Wing screen says where each pilot is the same way, also
   for a system the other pilot's game has never been to; what a pilot types is never rewritten.
     node tests/rifthelm_chatplace_browser_t.js [PORT]   (uses PORT and PORT+1) */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8640), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rchpl-')), SHOTS = process.env.SHOTS || W;
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 1200) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden"><button id=b style="position:fixed;left:-99px">b</button><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh;display:block"></iframe><script>
window.SAVES={};window.WANT=[];
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 if(m.op=='keys'){WANT.push(m.on);return}
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [];   /* (this frame, unlike the desktop's, may not hold the mouse: Chromium says so when mouse flight asks. What is tested here is the pointer that steers) */
async function open(ctx, q) {
	const pg = await ctx.newPage();
	pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/'allow-pointer-lock'/.test(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) }
	return fr();
}
/* waits for a test of the page, for ms at most */
async function until(f, test, arg, ms) { for (let t = 0; t < (ms || 5000); t += 80) { if (await f.evaluate(test, arg).catch(() => false)) return true; await sleep(80) } return false }
const Q = `debug&relay=ws://127.0.0.1:${RELAY}/`;
async function pilot(ctx, name, origin) {
	const pg = await open(ctx, Q);
	let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="' + origin + '"]');
	f = await frame(pg, () => !!document.getElementById('crStart')); await f.fill('#crName', name); await f.click('#crStart');
	f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
	f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
	return {pg, f};
}
const press = (f, text) => f.evaluate(t => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == t).click(), text);
async function wing(x, how, code) {
	await screen(x); await x.f.click('#ovBody input[name=wingHow][value=' + how + ']');
	if (code) await x.f.fill('#wingCodeIn', code);
	await press(x.f, 'Start');
}
async function screen(x) { await x.f.evaluate(() => RG.pause()); await sleep(250); await press(x.f, 'Wing'); await sleep(250) }
/* what a page shows: each line over the HUD, or in the open panel */
const lines = f => f.evaluate(() => document.getElementById('chat').hidden ? [] : [...document.querySelectorAll('#chat .ch-l')].map(p => p.textContent));
const sees = (f, s) => until(f, s => [...document.querySelectorAll('#chat .ch-l')].some(p => p.textContent.includes(s)), s, 3000);
const state = f => f.evaluate(() => ({open: document.getElementById('chat').classList.contains('open'), shown: !document.getElementById('chat').hidden, active: document.activeElement && (document.activeElement.id || document.activeElement.className), ch: document.querySelector('#chat .ch-chan') && document.querySelector('#chat .ch-chan').textContent, val: document.getElementById('chatIn') && document.getElementById('chatIn').value, note: (n => n && !n.hidden ? n.textContent : '')(document.querySelector('#chat .ch-note'))}));
const hintOf = f => f.evaluate(() => document.querySelector('#chat > .ch-hint').textContent);
const openOn = async (x, ch) => { await x.pg.bringToFront(); await shut(x); await x.pg.evaluate(() => document.getElementById('f').focus()); await x.f.evaluate(() => { document.getElementById('hud').focus(); RG.resume() }); for (let i = 0; i < 6 && !(await state(x.f)).open; i++) { await sleep(500); if (await x.f.evaluate(() => !document.getElementById('ov').hidden && RiftDebug.game.ovKind == 'pause')) { await press(x.f, 'Resume'); await sleep(300) }   /* (the page's focus moving brought the pause menu up) */ await x.pg.keyboard.press('Slash'); await until(x.f, () => document.getElementById('chat').classList.contains('open'), null, 800) } if ((await state(x.f)).ch != ch) await x.pg.keyboard.press('Tab'); await sleep(120) };
/* any card that is up is put away by its own button */
const shut = async x => { for (let i = 0; i < 4 && await x.f.evaluate(() => !document.getElementById('ov').hidden); i++) { await x.f.evaluate(() => { const b = [...document.querySelectorAll('#ovBtns button')].find(b => ['Resume', 'Close', 'Back', 'Done'].includes(b.textContent)); if (b) b.click() }); await sleep(300); if (await x.f.evaluate(() => !document.getElementById('ov').hidden)) { await x.pg.evaluate(() => document.getElementById('f').focus()); await x.pg.keyboard.press('Escape'); await sleep(300) } if (await x.f.evaluate(() => !document.getElementById('ov').hidden)) { await x.f.evaluate(() => { document.getElementById('ov').hidden = true; RG.resume(); document.getElementById('hud').focus() }); await sleep(300) }   /* (a guest's Wing card has no button that only closes it: put away as the game itself does) */ } };
const wingWho = async x => { await x.pg.bringToFront(); await screen(x); const o = await x.f.evaluate(() => ({who: [...document.querySelectorAll('#wingWho li')].map(l => l.textContent), away: (document.getElementById('wingAway') || {}).textContent || ''})); await shut(x); return o };
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	const relay = spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--port', String(RELAY), '--host', '127.0.0.1'], {stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const ctxs = await Promise.all([0, 1].map(() => br.newContext({viewport: {width: 1100, height: 700}})));
		const A = await pilot(ctxs[0], 'Ada', 0);
		await wing(A, 'host'); await until(A.f, () => RiftDebug.game.wing && RiftDebug.game.wing.code); const code = await A.f.evaluate(() => RiftDebug.game.wing.code);
		const B = await pilot(ctxs[1], 'Brea', 0);
		await wing(B, 'join', code); await until(B.f, () => RiftDebug.game.wing && RiftDebug.game.wing.days, null, 15000); await sleep(600);
		/* at home, in a power's space */
		const home = await A.f.evaluate(() => RiftDebug.game.star.name);
		await openOn(A, 'System'); const h1 = await hintOf(A.f); await A.pg.keyboard.press('Tab'); await sleep(120); const h1t = await hintOf(A.f); await A.pg.keyboard.press('Escape'); await sleep(150);
		ok('1. the System channel\'s line says which system it is read in, by its name; the Team channel\'s names none', h1.startsWith('Read by the pilots of your wing in this star system: ' + home + '. ') && h1t.startsWith('Read by your whole wing, wherever they are. ') && !h1t.includes(home), [h1, h1t, home]);
		/* the host flies to an unclaimed system, which the guest's game has never been to */
		const Wd = await A.f.evaluate(() => { const D = RiftDebug, Se = RiftSectors, wild = RiftGalaxy.starsNear(150, 20, 10, 8).find(s => Se.unclaimed(s)); D.arriveBy(wild); D.step(3); return {gen: D.game.star.name, label: Se.label(wild), id: wild.id} });
		await until(B.f, id => RiftDebug.game.wing.star == id, Wd.id, 8000); await sleep(400);
		await openOn(A, 'System'); const h2 = await hintOf(A.f);
		ok('2. in an unclaimed system the line names it by its sector and its place there, never by its generated name', /^[A-Z][a-z]+ Sector \d{4}-\d{4}-\d{4}$/.test(Wd.label) && h2.startsWith('Read by the pilots of your wing in this star system: ' + Wd.label + '. ') && !h2.includes(Wd.gen), [h2, Wd]);
		/* what is typed is not rewritten, on either screen */
		await sleep(1050); if ((await state(A.f)).ch != 'Team') await A.pg.keyboard.press('Tab'); await A.pg.keyboard.type('meet me at ' + Wd.gen); await A.pg.keyboard.press('Enter'); await sleep(60);
		const typed = await sees(B.f, 'meet me at ' + Wd.gen) && await sees(A.f, 'meet me at ' + Wd.gen);
		ok('3. what a pilot types is shown as typed, on both screens: a line is never rewritten', typed && !(await lines(B.f)).some(l => l.includes('Sector')), [await lines(A.f), await lines(B.f)]);
		/* the eight other languages: the line translated, the name in it, the word Sector in the language */
		const bad = []; let ja = '';
		await openOn(A, 'System');
		for (const l of ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko']) { await A.f.evaluate(l => { RiftDebug.game.settings.lang = l; RiftDebug.applySettings('lang') }, l); await sleep(260); await A.f.evaluate(() => RiftDebug.step(1));   /* (the clock was stopped by the steps above: a frame is run by hand) */
			const x = await A.f.evaluate(() => ({hint: document.querySelector('#chat > .ch-hint').textContent, word: RiftSectors.word(), over: document.getElementById('chat').scrollWidth > document.getElementById('chat').clientWidth + 1})), want = Wd.label.replace(' Sector ', ' ' + x.word + ' ');
			if (l == 'ja') ja = x.hint; if (/Read by|sends/.test(x.hint) || !x.hint.includes(want) || x.hint.includes('{name}') || x.hint.includes(Wd.gen) || !x.word || (l != 'es' && x.word == 'Sector') || x.over) bad.push([l, x]) }
		ok('4. in the other eight languages the line is translated, fits, and holds the system\'s name with the word Sector in that language', !bad.length && /セクター/.test(ja), bad.length ? bad : ja);
		await A.f.evaluate(() => { RiftDebug.game.settings.lang = 'en'; RiftDebug.applySettings('lang') }); await A.pg.keyboard.press('Escape'); await sleep(300);
		/* the Wing screen: where each is */
		const wa = await wingWho(A), wb = await wingWho(B);
		ok('5. the host\'s Wing screen says where the host is by the sector\'s name, and the guest by its own system\'s', wa.who.some(l => l.startsWith('Ada (you, the host) · at ' + Wd.label + ' ·')) && wa.who.some(l => l.startsWith('Brea · at ' + home + ' ·')) && !wa.who.some(l => l.includes(Wd.gen)), wa);
		ok('6. the guest\'s Wing screen says the same of the host, and "Your wing is at" that name, though the guest\'s game has never been there', wb.who.some(l => l.startsWith('Ada (the host) · at ' + Wd.label + ' ·')) && wb.who.some(l => l.startsWith('Brea (you) · at ' + home + ' ·')) && wb.away.startsWith('Your wing is at ' + Wd.label + '.') && !(wb.who.join() + wb.away).includes(Wd.gen), wb);
		const msg = await B.f.evaluate(() => RiftDebug.game.msgs.map(m => m.text));
		ok('7. nor do the guest\'s ship\'s messages give the generated name', !msg.some(m => m.includes(Wd.gen)), msg);
		/* the guest's own channel: its own system */
		await openOn(B, 'System'); const h3 = await hintOf(B.f); await B.pg.keyboard.press('Escape');
		ok('8. the guest, elsewhere, reads its own system\'s name in its System channel', h3.startsWith('Read by the pilots of your wing in this star system: ' + home + '. '), h3);
		ok('9. no errors', !errs.length, errs);
		for (const c of ctxs) await c.close();
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
