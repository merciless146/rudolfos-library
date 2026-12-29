/* Rifthelm's orrery in the game (docs/plan-rifthelm-carriers.md, Part 2), in Chromium (Playwright), as the Rudolf OS
   desktop opens it: G opens the map on the Galaxy tab; Tab and the tab bar switch to the Orrery, which opens on the
   current system; a visited system shows its bodies, one never visited only its stars (in the drawing as in the
   data); picking a world gives its details; a phone's tab bar keeps clear of the buttons; no errors.
     node tests/rifthelm_orrery_map_browser_t.js [PORT]   (RIFT_SHOTS=dir keeps the pictures) */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8844), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erorrerymap-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [];
async function frame(pg, test, tries) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) }
	return fr();
}
const shots = process.env.RIFT_SHOTS;
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch();
	try {
		const pg = await (await br.newContext({viewport: {width: 1100, height: 700}})).newPage();
		pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed|focus-without-user-activation/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html#debug`);
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		await f.evaluate(() => { RiftDebug.game.npcs.length = 0; document.getElementById('hud').focus() });
		/* G: the map, on the Galaxy tab */
		await pg.keyboard.press('KeyG'); await sleep(500);
		const A = await f.evaluate(() => { const m = RiftDebug.map; return {open: RiftDebug.game.mapOpen, tab: m.tab, tabs: (m.buttons || []).filter(b => b.tab).map(b => b.tab)} });
		ok('1. G opens the map on the Galaxy tab, with the tab bar (Galaxy | Orrery)', A.open && A.tab == 'galaxy' && A.tabs.join() == 'galaxy,orrery', A);
		await sleep(800); if (shots) fs.writeFileSync(path.join(shots, 'orrery-galaxy-tab.png'), await pg.screenshot());
		/* Tab: the orrery, on the system you are in (your home port's: visited, every body found) */
		await pg.keyboard.press('Tab'); await sleep(500);
		const B = await f.evaluate(() => { const D = RiftDebug, m = D.map, L = m.orrery.data(), planets = m.orrery.hits.filter(h => h.o.kind == 'planet').length;
			return {tab: m.tab, star: L.star.id, here: D.game.star.id, visited: L.visited, bodies: L.bodies.length, all: RiftGalaxy.system(D.game.star).planets.length, planets, ports: L.ports.length, panel: m.orrery.describe(null).map(l => l.t)} });
		ok('2. Tab switches to the Orrery, which opens on the current system', B.tab == 'orrery' && B.star == B.here, B);
		ok('3. a visited system: its stars and every world found, drawn and pickable, and its port', B.visited && B.bodies == B.all && B.planets == B.all && B.ports >= 1 && B.panel.some(t => /Bodies found/.test(t)), B);
		const shot1 = await pg.screenshot(); if (shots) fs.writeFileSync(path.join(shots, 'orrery-visited.png'), shot1);
		/* pick a world by clicking it */
		const hit = await f.evaluate(() => { const H = RiftDebug.map.orrery.hits, h = H.filter(h => h.o.kind == 'planet').find(h => H.every(q => q == h || Math.hypot(q.x - h.x, q.y - h.y) > 30)); const c = RiftDebug.toClient(h.x, h.y); return {x: c.x, y: c.y, name: h.o.name} });
		const box = await (await pg.$('#f')).boundingBox();
		await pg.mouse.click(box.x + hit.x, box.y + hit.y); await sleep(300);
		const C = await f.evaluate(() => { const o = RiftDebug.map.orrery; return {sel: o.sel && o.sel.name, lines: o.describe().map(l => l.t)} });
		ok('4. clicking a world picks it: its type, gravity, temperature, orbit and survey state', C.sel == hit.name && C.lines.some(t => / g · \d+ K/.test(t)) && C.lines.some(t => /AU from/.test(t)) && C.lines.some(t => /urvey|Landed/.test(t)), {hit, C});
		/* a system never visited, by the tab's own call (the galaxy tab's "Show in orrery" is the next part) */
		const D1 = await f.evaluate(() => {
			const D = RiftDebug, G = RiftGalaxy, X = RiftExplore, g = D.game, here = g.star;
			const s = G.starsNear(here.x, here.y, here.z, 25).find(x => x.kind == 'star' && x.companion && x.companion.kind == 'star' && G.system(x).planets.length >= 3 && !X.isCharted(g.P, x.id));
			D.map.setTab('orrery', s);
			return {id: s.id, planets: G.system(s).planets.length};
		});
		await sleep(400);
		const D2 = await f.evaluate(() => { const o = RiftDebug.map.orrery, L = o.data(); return {star: L.star.id, visited: L.visited, kinds: o.hits.map(h => h.star ? 'star' : h.o.kind), stars: L.stars.length, bodies: L.bodies.length, belts: L.belts.length, ports: L.ports.length, panel: o.describe(null).map(l => l.t)} });
		ok('5. a system never visited: its two stars and nothing else, in the drawing as in the data', D2.star == D1.id && !D2.visited && D2.stars == 2 && D2.kinds.length == 2 && D2.kinds.every(k => k == 'star') && !D2.bodies && !D2.belts && !D2.ports
			&& D2.panel.some(t => /Not visited/.test(t)) && !D2.panel.some(t => /planet|Bodies found/.test(t)), D2);
		const shot2 = await pg.screenshot(); if (shots) fs.writeFileSync(path.join(shots, 'orrery-unvisited.png'), shot2);
		/* the same system visited while wild, part of it found: only that part, then turned to see it from the side */
		const D3 = await f.evaluate(id => {
			const D = RiftDebug, X = RiftExplore, g = D.game, s = X.starById(id), all = X.bodies(s), some = all.filter(b => b.kind == 'planet').slice(0, 2).map(b => b.name);
			X.chartSystem(g.P, s, g.day, {wild: true}); X.see(g.P, s, some); D.map.setTab('orrery', s);
			return {some, all: all.length};
		}, D1.id);
		await sleep(400);
		const D4 = await f.evaluate(() => { const o = RiftDebug.map.orrery, L = o.data(); return {visited: L.visited, planets: o.hits.filter(h => h.o.kind == 'planet').map(h => h.o.name), found: L.found} });
		ok('5b. visited while wild, part of it found: the worlds found only', D4.visited && D4.planets.length == D3.some.length && D3.some.every(n => D4.planets.includes(n)) && D4.found < D3.all, {D3, D4});
		if (shots) fs.writeFileSync(path.join(shots, 'orrery-partial.png'), await pg.screenshot());
		await f.evaluate(() => { const m = RiftDebug.map; m.setTab('orrery', RiftDebug.game.star); m.turn(0.5, -0.9) });
		await sleep(400); if (shots) fs.writeFileSync(path.join(shots, 'orrery-turned.png'), await pg.screenshot());
		/* back to the galaxy by its tab, then close; G again opens on the galaxy */
		const tg = await f.evaluate(() => { const b = RiftDebug.map.buttons.find(b => b.tab == 'galaxy'); const c = RiftDebug.toClient(b.x + b.w / 2, b.y + b.h / 2); return c });
		await pg.mouse.click(box.x + tg.x, box.y + tg.y); await sleep(300);
		const E1 = await f.evaluate(() => RiftDebug.map.tab);
		await pg.keyboard.press('Tab'); await sleep(200); await pg.keyboard.press('KeyG'); await sleep(300); await pg.keyboard.press('KeyG'); await sleep(400);
		const E2 = await f.evaluate(() => ({open: RiftDebug.game.mapOpen, tab: RiftDebug.map.tab}));
		ok('6. the Galaxy tab by a click; closed on the Orrery, G opens the map on the Galaxy tab again', E1 == 'galaxy' && E2.open && E2.tab == 'galaxy', {E1, E2});
		/* Tab again: the orrery is back on the current system */
		await pg.keyboard.press('Tab'); await sleep(300);
		const E3 = await f.evaluate(() => ({tab: RiftDebug.map.tab, star: RiftDebug.map.orrery.data().star.id, here: RiftDebug.game.star.id}));
		ok('7. reopened, the orrery is on the current system again', E3.tab == 'orrery' && E3.star == E3.here, E3);
		/* a phone: the tab bar under the buttons, clear of them */
		await pg.setViewportSize({width: 390, height: 844}); await sleep(700);
		const Fp = await f.evaluate(() => { const b = RiftDebug.map.buttons, o = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h; return {n: b.length, clash: b.some((p, i) => b.some((q, j) => i < j && o(p, q)))} });
		ok('8. on a phone the tabs and the buttons keep clear of each other', Fp.n >= 6 && !Fp.clash, Fp);
		if (shots) fs.writeFileSync(path.join(shots, 'orrery-phone.png'), await pg.screenshot());
		ok('9. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
