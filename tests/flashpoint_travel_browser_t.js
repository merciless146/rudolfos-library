/* Rifthelm: Flashpoint 0.23.0's travel in Chromium (Playwright), as the Rudolf OS desktop opens it (the owner, 2026-12-20:
   the market's go-to "expanded on as its own travel function"): the home screen's Travel; the places and who hires at
   each; a port's board, its holder's contracts and a few tagged from its allies and neighbours (none against it); a free
   port's, the nearest powers' alone; a day's way; the background in the port holder's paint, trim and emblem; the
   market's Travel and Back; no errors.
     node tests/flashpoint_travel_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8874), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const S = () => pg.evaluate(() => JSON.parse(JSON.stringify(SAVES)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		const URL0 = 'www/flashpoint/index.html?game=flashpoint&debug&fast';
		const load = async q => { await pg.evaluate(u => go(u), URL0 + (q || '')); await sleep(300) };
		const make = async (slot, name) => {
			let f = await until(s => !!document.querySelector('#ovBody button[data-new]')); await f.click('#ovBody button[data-new="' + slot + '"]');
			f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
			f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', name); await f.click('#fpStart');
			return until(() => !!document.getElementById('fpMarket'));
		};
		const look = f => f.evaluate(() => ({m: JSON.parse(JSON.stringify(FpDebug.game.m)), day: FpDebug.game.gal.day, msg: (document.getElementById('fpMsg') || {}).textContent, at: (document.getElementById('fpAt') || {}).textContent, bad: !!document.querySelector('#fpMsg.bad'), list: FpDebug.game.gal.world.listings}));
		await load();
		let f = await make(0, 'Ria Volk');
		const bg = () => f.evaluate(() => { const b = document.getElementById('fpPortBg'); return b ? {on: b.classList.contains('on') && getComputedStyle(b).opacity == '1', paint: b.dataset.paint, wall: /^url\("?data:image\/png/.test(b.querySelector('.w').style.backgroundImage), mark: /^url\("?data:image\/png/.test(b.querySelector('.e').style.backgroundImage), glow: document.body.style.getPropertyValue('--fp-glow')} : null });
		const origin = await f.evaluate(() => FpDebug.game.m.origin);
		let g = null; for (let i = 0; i < 40; i++) { g = await bg(); if (g && g.on) break; await sleep(100) }
		ok('1. at home, the background is the home power\'s: its fleet colours\' plating, its emblem, its light', g && g.on && g.paint == 'fleet-' + origin && g.wall && g.mark && /^rgba\(/.test(g.glow), g);
		await shot('1-home');
		/* the board at home */
		const board = () => f.evaluate(() => { const m = FpDebug.game.m; return FpDebug.offers().filter(c => c.war && c.side && !c.indep).map(c => ({side: c.side, foe: c.foe, via: c.via || null, host: c.host || null, mode: c.mode || 'koth'})) });
		const B0 = await board(), mine0 = B0.filter(c => !c.via), via0 = B0.filter(c => c.via);
		ok('2. at a power\'s port its board is its own contracts, and a few from its allies (none against it; no more than 2 each, 4 in all)', mine0.length > 0 && mine0.every(c => c.side == origin) && via0.length <= 4 && via0.every(c => c.foe != origin && c.side != origin && c.via == 'ally') && Object.values(via0.reduce((a, c) => (a[c.side] = (a[c.side] || 0) + 1, a), {})).every(n => n <= 2), {mine0: mine0.length, via0});
		await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const tags = await f.evaluate(() => ({at: document.getElementById('fpBoardAt').textContent, via: [...document.querySelectorAll('.fp-via')].map(e => e.textContent)}));
		ok('3. the board says whose it is, and tags the others\' contracts', /^At .+: its holder's contracts/.test(tags.at) && tags.via.length == via0.length && tags.via.every(t => /^Offered here as an ally of /.test(t)), tags);
		await shot('2-board'); await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpTravelHome'));
		/* travel to a free port */
		await f.click('#fpTravelHome'); f = await until(() => !!document.getElementById('fpPlaces'));
		const T = await f.evaluate(() => ({here: document.getElementById('fpHere').textContent, rows: [...document.querySelectorAll('#fpPlaces button[data-p]')].map(b => b.textContent), places: RiftFpMarket.places(FpDebug.game.m)}));
		ok('4. Travel lists where they can go, each with who hires there, and where they are now', /^You are at /.test(T.here) && /hires here/.test(T.here) && T.rows.length == T.places.length && T.rows.every(r => /hires here|No power holds it/.test(r) && /Go: two hours/.test(r)), T.rows.slice(0, 3));
		await shot('3-travel');
		const fi = T.places.findIndex(p => p.k == 'free'), d0 = await f.evaluate(() => FpDebug.game.gal.day);
		await f.click('#fpPlaces button[data-p="' + fi + '"]'); f = await until(() => /^Arrived at /.test((document.getElementById('fpArrived') || {}).textContent || ''));
		const A1 = await f.evaluate(() => ({port: FpDebug.game.m.port, day: FpDebug.game.gal.day, where: document.getElementById('fpWhere').textContent}));
		for (let i = 0; i < 40; i++) { g = await bg(); if (g && g.paint == 'minor-' + T.places[fi].id) break; await sleep(100) }
		ok('5. two hours\' way to a free port (2026-12-26: a day before): there, the background its own paint and mark', A1.port.k == 'free' && Math.abs(A1.day - (d0 + 2 / 24)) < 1e-9 && g.paint == 'minor-' + T.places[fi].id && g.wall && g.mark, {A1, g});
		await shot('4-freeport');
		const B1 = await board();
		ok('6. a free port\'s board: the powers near it, a few each (no holder there)', B1.length > 0 && B1.length <= 4 && B1.every(c => c.via == 'near') && Object.values(B1.reduce((a, c) => (a[c.side] = (a[c.side] || 0) + 1, a), {})).every(n => n <= 2), B1);
		/* to another power's capital */
		await f.click('#fpTravelHome'); f = await until(() => !!document.getElementById('fpPlaces'));
		const P2 = await f.evaluate(o => { const L = RiftFpMarket.places(FpDebug.game.m); const i = L.findIndex(p => p.k == 'cap' && p.id != o); return {i, id: L[i] && L[i].id} }, origin);
		await f.click('#fpPlaces button[data-p="' + P2.i + '"]'); f = await until(() => /^Arrived at /.test((document.getElementById('fpArrived') || {}).textContent || ''));
		for (let i = 0; i < 40; i++) { g = await bg(); if (g && g.paint == 'fleet-' + P2.id) break; await sleep(100) }
		const B2 = await board(), mine2 = B2.filter(c => !c.via);
		ok('7. another power\'s capital: its contracts there, its paint as the background', mine2.length > 0 && mine2.every(c => c.side == P2.id) && B2.filter(c => c.via).every(c => c.foe != P2.id) && g.paint == 'fleet-' + P2.id, {P2, mine2: mine2.length, g});
		await shot('5-capital');
		/* the market's own way to Travel, and Back to it */
		await f.click('#fpMarket'); f = await until(() => !!document.getElementById('fpToTravel'));
		await f.click('#fpToTravel'); f = await until(() => !!document.getElementById('fpPlaces')); await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpTab'));
		ok('8. the market\'s Travel opens the same screen, and Back goes back to the market', !!f);
		ok('9. no errors', errs.length == 0, errs.slice(0, 4));
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await br.close(); srv.kill();
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
