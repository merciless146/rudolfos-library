/* The game kit 1.8.0's hold on the mouse (RG.holdMouse), in Chromium: the owner's report of 2026-12-23, Flashpoint's mouse lost
   again on Rudolf OS's Chromium desktop. A page stands in for the desktop and answers "lock" as Chromium's shell does: refused for
   1.3 seconds after Esc let the pointer go. The game is Flashpoint's own input module, going on and pausing as a battle does.
     node tests/gamekit_mousehold_browser_t.js [PORT] */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8785), TOP = path.join(__dirname, '..'), FP = path.join(TOP, 'apps/rudolf-rifthelm/www/flashpoint');
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } }, W = ms => new Promise(r => setTimeout(r, ms));
const DESK = `<!doctype html><body style="margin:0"><iframe id=f sandbox="allow-scripts allow-pointer-lock" style="border:0;width:800px;height:500px"></iframe><script>
window.D={held:false,escAt:-1e9,ops:[],grants:0,refused:0,hello:0,delay:0,never:false};const f=document.getElementById('f'),post=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1},o),'*');
window.esc=()=>{D.held=false;D.escAt=performance.now();post({op:'lockchange',locked:false})};window.take=()=>{D.held=false;post({op:'lockchange',locked:false})};window.move=(dx,dy)=>post({op:'mouse',k:'move',dx,dy});
addEventListener('message',e=>{const m=e.data;if(!m||m.rudolfGame!==1)return;D.ops.push(m.op);const r=o=>post(Object.assign({op:'reply',id:m.id},o));
 if(m.op=='ready'){D.ready=true;return}if(m.op=='hello')setTimeout(()=>r({ok:true,lock:true,maxSave:6e6}),D.hello);
 else if(m.op=='lock')setTimeout(()=>{if(D.never||performance.now()-D.escAt<1300){D.refused++;return r({ok:false,error:'refused'})}D.held=true;D.grants++;r({ok:true})},D.delay);
 else if(m.op=='unlock'){D.held=false;r({ok:true})}else if(m.op!='keys')r({ok:true,data:null})});
window.go=()=>{f.src='/game'}</script>`;
const GAME = `<!doctype html><style>body{margin:0}canvas{width:800px;height:500px;display:block}#go{position:fixed;left:20px;top:20px;width:100px;height:40px;display:none}</style><canvas id=c></canvas><button id=go>Go on</button><script src=gamekit.js></script><script src=voice.js></script><script src=voiceui.js></script><script src=fp-settings.js></script><script src=fp-input.js></script><script>
RG.init('rifthelm').then(()=>{const FS=RiftFpSettings.DEFAULTS(),c=document.getElementById('c'),b=document.getElementById('go');window.G={paused:false};
 const IN=G.IN=RiftFpInput.create(c,{cfg:()=>FS,onUnlock:()=>{if(!G.paused)G.pause()}});const pk=e=>{if(e.code=='Escape'){e.preventDefault();G.resume()}};
 G.pause=()=>{G.paused=true;IN.setActive(false);b.style.display='block';addEventListener('keydown',pk)};G.resume=()=>{removeEventListener('keydown',pk);b.style.display='none';G.paused=false;IN.setActive(true);IN.lock()};b.onclick=G.resume;
 G.st=()=>({held:IN.locked(),hint:IN.wantsClick(),paused:G.paused,never:RG.mouseHold.never});IN.setActive(true);setInterval(()=>{const r=IN.read(1/60);G.yaw=(G.yaw||0)+(r.dyaw||0)},30);window.READY=1;parent.postMessage({rudolfGame:1,op:'ready'},'*')})</script>`;
const srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u == '/' || u == '/game') { s.writeHead(200, {'content-type': 'text/html'}); return s.end(u == '/' ? DESK : GAME) }
	const p = u == '/gamekit.js' ? path.join(TOP, 'lib/gamekit/gamekit.js') : path.join(/^.voice/.test(u) ? path.dirname(FP) : FP, path.basename(u));   /* (the settings read voice's own, voiceui.js) */ if (!fs.existsSync(p)) { s.writeHead(404); return s.end() } s.writeHead(200, {'content-type': 'text/javascript'}); s.end(fs.readFileSync(p)) });
(async () => {
	await new Promise(r => srv.listen(PORT, '127.0.0.1', r)); const br = await chromium.launch(), pg = await br.newPage({viewport: {width: 900, height: 600}}), errs = []; pg.on('pageerror', e => errs.push(String(e)));
	const open = async o => { await pg.goto(`http://127.0.0.1:${PORT}/`); await pg.evaluate(o => { Object.assign(D, o || {}); go() }, o); for (let i = 0; i < 80; i++) { if (await pg.evaluate(() => D.ready)) return pg.frames().find(x => x.url().endsWith('/game')); await W(100) }   /* (asked of the desktop's page: asking the game's would count there as a click) */ throw new Error('no game') };
	const D = () => pg.evaluate(() => JSON.parse(JSON.stringify(D)));
	try {
		let f = await open(); const st = () => f.evaluate(() => G.st()); await W(500);
		const d0 = await D(), a0 = await st(); await pg.mouse.click(400, 300); await W(200); const a1 = await st();
		ok('1. a battle wants the mouse: before any click it is not asked for, and says to click; a click takes it, and the hint goes', !a0.held && a0.hint && d0.ops.indexOf('lock') < 0 && a1.held && !a1.hint, {a0, a1, ops: d0.ops});
		await pg.evaluate(() => esc()); await W(300); const b0 = await st(); await pg.mouse.click(60, 40); await W(300); const b1 = await st(), r1 = (await D()).refused; await W(1500); const b2 = await st();
		ok('2. Esc, then Go on at once, while the mouse is refused (as Chromium does for about a second): asked again until given, with nothing more to do', b0.paused && !b1.held && r1 >= 1 && b2.held && !b2.paused, {b0, b1, b2, r1});
		await pg.evaluate(() => esc()); await W(200); await pg.keyboard.press('Escape'); await W(1900); const c0 = await st(), lk = (await D()).ops.filter(o => o == 'lock').length; await pg.keyboard.press('w'); await W(300); const c1 = await st();
		ok('3. Esc, then Esc to go on (no click a browser counts): the battle says to click, and the next key takes it', !c0.paused && !c0.held && c0.hint && c1.held, {c0, c1, lk});
		for (let i = 0; i < 6; i++) { await pg.evaluate(() => esc()); await W(60); await pg.mouse.click(60, 40); await W(60); await pg.evaluate(() => { if (!D.held) return; }); } await W(1900); const e0 = await st();
		ok('4. six times over, quickly: never given up', e0.held && !e0.paused, e0);
		await pg.evaluate(() => take()); await W(700); const g0 = await st(), n0 = (await D()).ops.filter(o => o == 'lock').length; await f.evaluate(() => { G.paused = false; G.IN.setActive(true) }); await W(700); const n1 = (await D()).ops.filter(o => o == 'lock').length;
		ok('5. taken by another window: not asked for until a click or key in the game', g0.paused && n1 == n0, {g0, n0, n1}); await pg.mouse.click(400, 300); await W(300); ok('6. ...which takes it again', (await st()).held);
		/* the desktop holds it and the game does not know */
		await f.evaluate(() => { G.y0 = G.yaw }); await pg.evaluate(() => { D.delay = 0 }); await f.evaluate(() => G.pause()); await W(300); await pg.evaluate(() => { D.held = true; D.ops.length = 0; move(30, 0) }); await W(200); const h = await D();
		ok('7. held for a game that does not want it: given back', h.ops.includes('unlock') && !h.held, h);
		await f.evaluate(() => { const g = G; g.paused = false }); await f.evaluate(() => G.IN.setActive(true)); await pg.evaluate(() => { D.held = true; D.ops.length = 0; move(30, 0) }); await W(200); const h2 = await st();
		ok('8. held for a game that wants it but was never told: taken', h2.held && !(await D()).ops.includes('unlock'), h2);
		f = await open({hello: 2500}); await pg.mouse.click(400, 300); await W(400); await pg.waitForTimeout(2200); await pg.mouse.click(400, 300); await W(300); const i0 = await f.evaluate(() => G.st()), i1 = await D();
		ok('9. the desktop\'s answer to the game\'s hello comes late: still taken, and the mouse is the desktop\'s to give', i0.held && i1.grants == 1, {i0, i1});
		f = await open({never: true}); for (let i = 0; i < 6; i++) { await pg.mouse.click(400, 300); await W(350) } const j0 = await f.evaluate(() => G.st()), jr = (await D()).refused; await W(1500); const jr2 = (await D()).refused;
		ok('10. a host that never gives it: said so, no hint that cannot be met, no more asking by itself', j0.never && !j0.hint && jr2 == jr, {j0, jr, jr2});
		ok('11. no errors', !errs.length, errs);
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await br.close(); srv.close(); console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
