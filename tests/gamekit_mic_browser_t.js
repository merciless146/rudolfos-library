/* The game kit's microphone (gamekit 1.10.0, RG.mic; docs/plan-flashpoint-stage-d.md Part D11, item 6), in Chromium, against a stand-in
   desktop that answers as Rudolf OS 1.6.5's desktop/gamemic165.js does. (With the real desktop, on its three engines: RudolfOS's
   gamemic165_t.js, gamemic165_ci.py and native/gamemic165_t.js, which load this kit and voice.js.)
     node tests/gamekit_mic_browser_t.js [PORT] */
const {chromium} = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8786), KIT = path.join(__dirname, '..', 'lib/gamekit/gamekit.js');
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const PAGE = '<!doctype html><script src="gamekit.js"></script><script>window.EV=[];window.N=0;RG.on("mic",m=>EV.push(m));RG.mic.onsound=f=>{N+=f.length}</script>';
/* MIC: what the hello says; ANS: the answer to "mic" ('wait': none until go()); the port's own end kept in PT, what the game sends in GOT */
const DESK = `<!doctype html><iframe id=g src="/game.html"></iframe><script>window.MIC=true;window.ANS={ok:true,rate:48000};window.GOT=[];window.ASKS=[];window.PT=null;window.LATE=0;
addEventListener('message',e=>{const m=e.data;if(!m||m.rudolfGame!==1)return;const reply=(o,p)=>e.source.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id},o),'*',p||[]);
if(m.op=='hello')return setTimeout(()=>reply({ok:true,mic:MIC}),LATE);if(m.op!='mic')return reply({ok:true});ASKS.push(m.on);if(!m.on)return reply({ok:true});
window.go=()=>{if(!ANS.ok)return reply(ANS);const c=new MessageChannel();PT=c.port1;PT.onmessage=x=>GOT.push(x.data);reply(ANS,ANS.noport?[]:[c.port2])};if(!window.HOLD)go()})</script>`;
const srv = http.createServer((q, s) => { const u = q.url.split('?')[0], t = u == '/gamekit.js' ? [fs.readFileSync(KIT), 'text/javascript'] : u == '/game.html' ? [PAGE, 'text/html'] : u == '/desk.html' ? [DESK, 'text/html'] : null;
	s.writeHead(t ? 200 : 404, {'content-type': t ? t[1] : 'text/plain'}); s.end(t ? t[0] : '') }).listen(PORT, '127.0.0.1');
(async () => {
	const br = await chromium.launch(), errs = [];
	try {
		const d = await br.newPage(); d.on('pageerror', e => errs.push(e.message)); await d.goto(`http://127.0.0.1:${PORT}/desk.html`);
		const f = await (await d.waitForSelector('#g')).contentFrame(); await f.waitForFunction(() => window.RG && window.EV);
		const S = () => f.evaluate(() => ({can: RG.mic.can, active: RG.mic.active, open: RG.mic.open, talking: RG.mic.talking, n: N, ev: EV.slice()})), wait = ms => new Promise(r => setTimeout(r, ms));
		await d.evaluate(() => { MIC = undefined }); await f.evaluate(() => RG.init('rifthelm')); const a = await S(), a2 = await f.evaluate(() => RG.mic.on());
		ok('1. a desktop that says nothing of a microphone (before 1.6.5): none is offered, and none is asked for', a.can === false && a2.error == 'not here' && await d.evaluate(() => ASKS.length) == 0, {a, a2});
		await d.evaluate(() => { MIC = true }); await f.evaluate(() => RG.init('rifthelm')); await d.evaluate(() => { ANS = {ok: false, error: 'refused'} }); const b = await f.evaluate(() => RG.mic.on()), b2 = await S();
		ok('2. refused: said so, and nothing is on', b2.can === true && b.error == 'refused' && !b2.active && !b2.open, {b, b2});
		await d.evaluate(() => { ANS = {ok: true, noport: true} }); const b3 = await f.evaluate(() => RG.mic.on());
		ok('3. an answer without its port is not taken for a yes', !!b3.error && !(await S()).active, b3);
		await d.evaluate(() => { ANS = {ok: true, rate: 48000} }); const c = await f.evaluate(() => RG.mic.on()), c2 = await S();
		ok('4. allowed: on and open, the game told once', c.ok && c2.active && c2.open && !c2.talking && c2.ev.length == 1 && c2.ev[0].open, {c, c2});
		const send = n => d.evaluate(n => { for (let i = 0; i < n; i++) { const x = new Float32Array(960); PT.postMessage(x, [x.buffer]) } }, n);
		await send(3); await wait(100); const e0 = (await S()).n; await f.evaluate(() => { RG.mic.talk(true); RG.mic.talk(true) }); await send(5); await wait(100); const e1 = (await S()).n; await f.evaluate(() => RG.mic.talk(false)); await send(2); await wait(100); const e2 = (await S()).n;
		ok('5. sound reaches the game only while it talks; the desktop is told once of each change', e0 == 0 && e1 == 4800 && e2 == 4800 && JSON.stringify(await d.evaluate(() => GOT)) == '[{"talk":true},{"talk":false}]', {e0, e1, e2, g: await d.evaluate(() => GOT)});
		await f.evaluate(() => { RG.mic.talk(true); EV.length = 0 }); await d.evaluate(() => PT.postMessage({open: false, why: 'away'})); await wait(100); const g = await S(); await f.evaluate(() => RG.mic.talk(true)); await d.evaluate(() => PT.postMessage({open: true})); await wait(100); const g2 = await S();
		ok('6. closed by the desktop: not open, not talking, why; the next talk asks again, and open comes back', !g.open && !g.talking && g.active && g.ev.at(-1).why == 'away' && g2.open && g2.talking && (await d.evaluate(() => GOT.length)) == 4, {g, g2});
		await d.evaluate(() => PT.postMessage({end: 'refused'})); await wait(100); const h = await S(), h2 = await f.evaluate(() => RG.mic.talk(true)); await send(2); await wait(100);
		ok('7. taken back: off, and talking does nothing', !h.active && !h.open && h.ev.at(-1).on === false && h.ev.at(-1).why == 'refused' && h2 === false && (await S()).n == h.n, {h, h2});
		await d.evaluate(() => { HOLD = true }); await f.evaluate(() => { window.R1 = null; RG.mic.on().then(r => { R1 = r }) }); await wait(100); await f.evaluate(() => RG.mic.off()); await d.evaluate(() => go()); await wait(200); const i1 = await f.evaluate(() => R1), i2 = await S();
		ok('8. turned off while the player was still being asked: a yes that comes after opens nothing, and the desktop is told', i1 && i1.error == 'off' && !i2.active && !i2.open && JSON.stringify(await d.evaluate(() => ASKS.slice(-2))) == '[true,false]', {i1, i2});
		await d.evaluate(() => { HOLD = false; LATE = 2200 }); await d.evaluate(() => document.getElementById('g').contentWindow.location.reload()); await wait(500); const f2 = await (await d.$('#g')).contentFrame(); await f2.waitForFunction(() => window.RG && window.EV);
		await f2.evaluate(() => { window.SET = 0; RG.on('settings', () => SET++); return RG.init('rifthelm') }); const j = await f2.evaluate(() => RG.mic.can); await wait(1500);
		ok('9. a hello that comes late still offers it, and the game is told', j === false && await f2.evaluate(() => RG.mic.can && SET > 0), j);
		ok('10. no errors in the pages', !errs.length, errs);
	} catch (e) { ok('the test ran', false, e.stack) } finally { await br.close(); srv.close() }
	console.log(`${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
