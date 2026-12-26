/* The game kit's former ids (gamekit 1.5.0; Ember Reach became Rifthelm, 2026-12-05), in Chromium: RG.init('new',
   {formerly: ['old']}). In a browser, a save kept under the old id (and each slot's) is found and moved to the new one;
   a save file of the old game imports, another game's does not; in Rudolf OS the kit tells the desktop the old ids, slot
   by slot (Rudolf OS 1.6.2 moves the save, desktop/pkgren62.js).
     node tests/gamekit_formerly_browser_t.js [PORT] */
const {chromium} = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8714), KIT = path.join(__dirname, '..', 'lib/gamekit/gamekit.js');
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const PAGE = '<!doctype html><script src="gamekit.js"></script>';
/* a stand-in desktop: the game in a frame; it answers hello and records each load's message */
const DESK = `<!doctype html><iframe id=g src="/game.html"></iframe><script>window.LOADS=[];addEventListener('message',e=>{const m=e.data;if(!m||m.rudolfGame!==1)return;
if(m.op=='load')LOADS.push(m);e.source.postMessage({rudolfGame:1,op:'reply',id:m.id,ok:true,data:m.op=='load'?null:undefined},'*')})</script>`;
const srv = http.createServer((q, s) => { const u = q.url.split('?')[0];
	if (u == '/gamekit.js') { s.writeHead(200, {'content-type': 'text/javascript'}); return s.end(fs.readFileSync(KIT)) }
	if (u == '/game.html') { s.writeHead(200, {'content-type': 'text/html'}); return s.end(PAGE) }
	if (u == '/desk.html') { s.writeHead(200, {'content-type': 'text/html'}); return s.end(DESK) }
	s.writeHead(404); s.end() }).listen(PORT, '127.0.0.1');
(async () => {
	const br = await chromium.launch();
	try {
		const pg = await br.newPage(); await pg.goto(`http://127.0.0.1:${PORT}/game.html`); await pg.waitForFunction(() => window.RG);
		/* the old game's saves, kept by an older kit in this browser */
		await pg.evaluate(async () => { await RG.init('ember-reach'); await RG.save({pilots: 2}); await RG.save({name: 'Vega'}, 'pilot-1'); await RG.save({name: 'Orin'}, 'pilot-2') });
		await pg.reload(); await pg.waitForFunction(() => window.RG);
		const A = await pg.evaluate(async () => { await RG.init('rifthelm', {formerly: ['ember-reach', 'Bad Id!', 'rifthelm']}); return {f: RG.formerly, main: await RG.load(), p1: await RG.load('pilot-1'), p3: await RG.load('pilot-3'), v: RG.version} });
		ok('1. kit 1.5.0: RG.init keeps only valid former ids, never the game\'s own', +A.v.split('.')[1] >= 5 && JSON.stringify(A.f) == '["ember-reach"]', A);
		ok('2. in a browser, the save under the old id is found, and each slot\'s', A.main && A.main.pilots == 2 && A.p1 && A.p1.name == 'Vega' && A.p3 === undefined, A);
		await pg.reload(); await pg.waitForFunction(() => window.RG);
		const B = await pg.evaluate(async () => { await RG.init('rifthelm'); const n = await RG.load('pilot-1'); await RG.init('ember-reach'); return {now: n, old: await RG.load('pilot-1'), oldMain: await RG.load(), p2: await RG.load('pilot-2')} });
		ok('3. ...moved: under the new id now, gone from the old (a slot not loaded yet stays until it is)', B.now && B.now.name == 'Vega' && B.old === undefined && B.oldMain === undefined && B.p2 && B.p2.name == 'Orin', B);
		await pg.reload(); await pg.waitForFunction(() => window.RG);
		const C = await pg.evaluate(async () => { await RG.init('rifthelm', {formerly: ['ember-reach']}); const r = {};
			try { r.old = await RG.importText(JSON.stringify({rudolfGame: 'ember-reach', version: 1, data: {pilots: 5}})) } catch (e) { r.oldErr = e.message }
			try { await RG.importText(JSON.stringify({rudolfGame: 'fault-lines', version: 1, data: {}})); r.other = 'accepted' } catch (e) { r.other = e.message }
			return r });
		ok('4. a save file of the old game imports; another game\'s is refused', C.old && C.old.pilots == 5 && /not a save of this game/.test(C.other), C);
		/* in Rudolf OS: the kit sends the old ids with each load */
		const dk = await br.newPage(); await dk.goto(`http://127.0.0.1:${PORT}/desk.html`);
		const f = await (await dk.waitForSelector('#g')).contentFrame(); await f.waitForFunction(() => window.RG);
		await f.evaluate(async () => { await RG.init('rifthelm', {formerly: ['ember-reach']}); await RG.load(); await RG.load('pilot-4') });
		const L = await dk.evaluate(() => LOADS.map(m => [m.game, m.formerly]));
		ok('5. in Rudolf OS, each load names the old ids, slot by slot (for 1.6.2\'s move)', JSON.stringify(L) == '[["rifthelm",["ember-reach"]],["rifthelm-pilot-4",["ember-reach-pilot-4"]]]', L);
		await f.evaluate(async () => { await RG.init('fault-lines'); await RG.load() });
		const L2 = await dk.evaluate(() => LOADS[LOADS.length - 1]);
		ok('6. a game with no former ids sends its loads as before', L2.game == 'fault-lines' && !('formerly' in L2), L2);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e)) }
	finally { await br.close(); srv.close() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
