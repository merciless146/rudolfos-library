/* The game kit 1.7.0's stand-in for the mouse's capture on Rudolf OS's Chromium desktop (the owner, 2026-12-15: Rifthelm's mouse
   flight did not hide the pointer, and Flashpoint's battles never held the mouse there). A stand-in desktop answers the hello
   with lock: true, as Rudolf OS 1.6.4's does inside its shell; the game asks with the browser's own requestPointerLock, and gets
   pointerlockchange, document.pointerLockElement and the movement, button and wheel events the desktop sends, as a browser
   makes them. Without lock in the hello, nothing is replaced.
     node tests/gamekit_shelllock_browser_t.js [PORT] */
const {chromium} = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8716), KIT = path.join(__dirname, '..', 'lib/gamekit/gamekit.js');
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
/* the game: a canvas that asks for the capture on a click, as Flashpoint's does, and notes every event it gets */
const GAME = `<!doctype html><style>html,body{margin:0}canvas{width:400px;height:300px;display:block}</style><canvas id=c></canvas><script src="gamekit.js"></script><script>
window.EV=[];const c=document.getElementById('c');
['pointermove','pointerdown','pointerup','mousemove','mousedown','mouseup','click','wheel'].forEach(t=>c.addEventListener(t,e=>{if(e.isTrusted&&/move/.test(t))return;EV.push([t,e.movementX|0,e.movementY|0,e.button,e.buttons,t=='wheel'?e.deltaY:0,e.target===c])}));
addEventListener('mouseup',e=>{if(!e.isTrusted)EV.push(['win:mouseup',e.button])});
document.addEventListener('pointerlockchange',()=>EV.push(['change',document.pointerLockElement===c]));
document.addEventListener('pointerlockerror',()=>EV.push(['error']));
/* (asked as the game starts, with no click: Playwright's evaluate counts as one, so this is the page's own) */
window.EARLY=RG.init('flashpoint-t').then(()=>c.requestPointerLock()).then(()=>'granted',e=>e.name);
c.addEventListener('mousedown',e=>{if(e.isTrusted&&document.pointerLockElement!==c){const r=c.requestPointerLock();r&&r.catch&&r.catch(()=>{})}});
</script>`;
/* the desktop: answers hello (lock as asked in the address), lock and unlock; window.SEND sends the game the shell's events */
const DESK = `<!doctype html><iframe id=g src="/game.html" style="width:420px;height:320px"></iframe><script>
const LOCK=location.search.includes('lock=1');window.OPS=[];const g=document.getElementById('g');
addEventListener('message',e=>{const m=e.data;if(!m||m.rudolfGame!==1||m.op=='reply')return;OPS.push(m.op);
 const r=m.op=='hello'?{ok:true,lock:LOCK}:m.op=='lock'?{ok:!!(navigator.userActivation&&navigator.userActivation.isActive)}:{ok:true};
 e.source.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id},r),'*')});
window.SEND=o=>g.contentWindow.postMessage(Object.assign({rudolfGame:1},o),'*');
</script>`;
const srv = http.createServer((q, s) => { const u = q.url.split('?')[0];
	const t = {'/gamekit.js': [fs.readFileSync(KIT), 'text/javascript'], '/game.html': [GAME, 'text/html'], '/desk.html': [DESK, 'text/html']}[u];
	if (!t) { s.writeHead(404); return s.end() }
	s.writeHead(200, {'content-type': t[1]}); s.end(t[0]) }).listen(PORT, '127.0.0.1');
const pause = ms => new Promise(r => setTimeout(r, ms));
(async () => {
	const br = await chromium.launch();
	try {
		const dk = await br.newPage(); await dk.goto(`http://127.0.0.1:${PORT}/desk.html?lock=1`);
		const f = await (await dk.waitForSelector('#g')).contentFrame(); await f.waitForFunction(() => window.RG);
		await f.waitForFunction(() => window.EARLY);
		const A = await f.evaluate(async () => { const err = await EARLY; await new Promise(r => setTimeout(r, 50)); return {err, v: RG.version, el: document.pointerLockElement, ev: EV.slice()} });
		const ops0 = await dk.evaluate(() => OPS.slice());
		ok('1. kit 1.7.0: the desktop offers the capture; asked without a click it is refused, as a browser refuses it, and the desktop is not asked',
			A.v >= '1.7.0' && A.err == 'NotAllowedError' && A.el === null && JSON.stringify(A.ev) == '[["error"]]' && !ops0.includes('lock'), {A, ops0});
		await f.evaluate(() => { EV.length = 0 });
		await dk.mouse.click(110, 90); await pause(200);
		const B = await f.evaluate(() => ({el: document.pointerLockElement === document.getElementById('c'), ev: EV.filter(e => e[0] == 'change')}));
		const ops1 = await dk.evaluate(() => OPS.slice());
		ok('2. a click: the desktop is asked, and the canvas holds the mouse (pointerLockElement, pointerlockchange)', B.el && JSON.stringify(B.ev) == '[["change",true]]' && ops1.filter(o => o == 'lock').length == 1, {B, ops1});
		await f.evaluate(() => { EV.length = 0 });
		await dk.evaluate(() => { SEND({op: 'mouse', k: 'move', dx: 12, dy: -5}); SEND({op: 'mouse', k: 'move', dx: -3, dy: 7}) }); await pause(100);
		const C = await f.evaluate(() => EV.slice());
		ok('3. the shell\'s movement: pointermove then mousemove on the canvas, with movementX/Y', JSON.stringify(C.map(e => e.slice(0, 3))) == '[["pointermove",12,-5],["mousemove",12,-5],["pointermove",-3,7],["mousemove",-3,7]]' && C.every(e => e[6]), C);
		await f.evaluate(() => { EV.length = 0 });
		await dk.evaluate(() => { SEND({op: 'mouse', k: 'button', b: 0, down: true}); SEND({op: 'mouse', k: 'button', b: 2, down: true}); SEND({op: 'mouse', k: 'button', b: 2, down: false}); SEND({op: 'mouse', k: 'button', b: 0, down: false}) }); await pause(100);
		const D = await f.evaluate(() => EV.map(e => e[0] + ':' + e[3] + ':' + e[4]));
		ok('4. the buttons: pointerdown for the first, mousedown for each, mouseup (to the window too) and a click for the left, with buttons held',
			JSON.stringify(D) == JSON.stringify(['pointerdown:0:1', 'mousedown:0:1', 'pointermove:2:3', 'mousedown:2:3', 'pointermove:2:1', 'mouseup:2:1', 'win:mouseup:undefined:undefined', 'pointerup:0:0', 'mouseup:0:0', 'win:mouseup:undefined:undefined', 'click:0:0']), D);
		await f.evaluate(() => { EV.length = 0 });
		await dk.evaluate(() => SEND({op: 'mouse', k: 'wheel', dy: -120})); await pause(80);
		const E = await f.evaluate(() => EV.slice());
		ok('5. the wheel', E.length == 1 && E[0][0] == 'wheel' && E[0][5] == -120, E);
		await f.evaluate(() => { EV.length = 0; document.exitPointerLock() }); await pause(100);
		const G = await f.evaluate(() => ({el: document.pointerLockElement, ev: EV.slice()}));
		const ops2 = await dk.evaluate(() => OPS.slice());
		ok('6. exitPointerLock: the desktop is told (unlock), pointerlockchange, nothing held', G.el === null && JSON.stringify(G.ev) == '[["change",false]]' && ops2.at(-1) == 'unlock', {G, ops2});
		await dk.mouse.click(110, 90); await pause(200);
		await f.evaluate(() => { EV.length = 0 });
		await dk.evaluate(() => { SEND({op: 'mouse', k: 'button', b: 0, down: true}); SEND({op: 'lockchange', locked: false}) }); await pause(120);
		const H = await f.evaluate(() => ({el: document.pointerLockElement, ev: EV.map(e => e[0])}));
		ok('7. the desktop ends it (Esc, the window hidden) with the left button held: it is let go, then pointerlockchange',
			H.el === null && JSON.stringify(H.ev) == JSON.stringify(['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'win:mouseup', 'click', 'change']), H);
		await dk.evaluate(() => SEND({op: 'mouse', k: 'move', dx: 5, dy: 5})); await pause(60);
		const I = await f.evaluate(() => EV.filter(e => /move/.test(e[0])).length);
		ok('8. ...and movement the desktop sends after that is not made into events', I == 0, I);
		/* a desktop without the shell's capture (the Native desktop, an older Rudolf OS): the browser's own */
		const d2 = await br.newPage(); await d2.goto(`http://127.0.0.1:${PORT}/desk.html`);
		const f2 = await (await d2.waitForSelector('#g')).contentFrame(); await f2.waitForFunction(() => window.RG);
		const J = await f2.evaluate(async () => { await EARLY; return {native: /\[native code\]/.test(String(Element.prototype.requestPointerLock)), own: Object.getOwnPropertyDescriptor(document, 'pointerLockElement')} });
		ok('9. without lock in the hello, the browser\'s own capture is left alone', J.native && J.own === undefined, J);
	} catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)) }
	await br.close(); srv.close();
	console.log(`${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
