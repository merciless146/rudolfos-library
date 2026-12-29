/* Rifthelm's orrery, its controls (docs/plan-rifthelm-carriers.md, Part 2, items 1, 4 and 5), in Chromium
   (Playwright), as the Rudolf OS desktop opens it: a star picked in the galaxy tab is shown in the orrery by its
   panel's "Show in orrery" button or O (its stars only, never visited); the controller's shoulder buttons switch the
   tabs and its d-pad steps through the bodies; picking a body again zooms to it (by touch too); Enter, the Course
   button or the controller's A plot a course: to a body here, the navigation target; to one in another system, a
   route there and the body the navigation target on arrival; a phone's buttons keep clear; no errors.
     node tests/rifthelm_orrery_course_browser_t.js [PORT]   (RIFT_SHOTS=dir keeps the pictures) */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8846), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erorrerycourse-'));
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
		const pg = await (await br.newContext({viewport: {width: 1100, height: 700}, hasTouch: true})).newPage();
		pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed|focus-without-user-activation/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html#debug`);
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		await f.evaluate(() => {
			RiftDebug.game.npcs.length = 0; document.getElementById('hud').focus();
			/* a controller, all its buttons up (gamekit and the game read navigator.getGamepads) */
			window.PAD = {id: 'test pad', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))};
			Object.defineProperty(navigator, 'getGamepads', {value: () => [window.PAD], configurable: true});
		});
		const box = await (await pg.$('#f')).boundingBox();
		const click = async (x, y) => { const c = await f.evaluate(([x, y]) => RiftDebug.toClient(x, y), [x, y]); await pg.mouse.click(box.x + c.x, box.y + c.y) };
		const tap = async (x, y) => { const c = await f.evaluate(([x, y]) => RiftDebug.toClient(x, y), [x, y]); await pg.touchscreen.tap(box.x + c.x, box.y + c.y) };
		const btn = async act => f.evaluate(a => { const b = (RiftDebug.map.buttons || []).find(b => b.act == a); return b ? [b.x + b.w / 2, b.y + b.h / 2] : null }, act);
		const pad = async i => { await f.evaluate(i => { PAD.buttons[i] = {pressed: true, value: 1} }, i); await sleep(150); await f.evaluate(i => { PAD.buttons[i] = {pressed: false, value: 0} }, i); await sleep(150) };
		/* G, then a star never visited picked in the galaxy tab */
		await pg.keyboard.press('KeyG'); await sleep(600);
		const S = await f.evaluate(() => {
			const D = RiftDebug, G = RiftGalaxy, X = RiftExplore, g = D.game, here = g.star;
			const list = G.starsNear(here.x, here.y, here.z, 25).filter(x => x.kind == 'star' && x.id != here.id && G.system(x).planets.length >= 3 && !X.isCharted(g.P, x.id));
			const a = list.find(x => x.companion && x.companion.kind == 'star') || list[0], b = list.find(x => x != a);
			D.map.sel = a; D.map.info = null;
			return {a: a.id, b: b.id, aStars: a.companion && a.companion.kind == 'star' ? 2 : 1};
		});
		await sleep(400);
		const sb = await btn('orrery');
		ok('1. a star picked in the galaxy tab: its panel has a "Show in orrery" button', !!sb, sb);
		if (shots) fs.writeFileSync(path.join(shots, 'orrery-show-button.png'), await pg.screenshot());
		await click(...sb); await sleep(400);
		const A = await f.evaluate(() => { const m = RiftDebug.map, o = m.orrery, L = o.data(); return {tab: m.tab, star: L.star.id, visited: L.visited, kinds: o.hits.map(h => h.star ? 'star' : h.o.kind), panel: o.describe(null).map(l => l.t)} });
		ok('2. "Show in orrery" opens the orrery on that star: never visited, its stars only', A.tab == 'orrery' && A.star == S.a && !A.visited && A.kinds.length == S.aStars && A.kinds.every(k => k == 'star') && A.panel.some(t => /Not visited/.test(t)), A);
		if (shots) fs.writeFileSync(path.join(shots, 'orrery-shown-unvisited.png'), await pg.screenshot());
		/* the shoulder buttons: RB to the galaxy, LB back to the orrery (still on the star shown) */
		await pad(5); const t1 = await f.evaluate(() => RiftDebug.map.tab);
		await pad(4); const t2 = await f.evaluate(() => ({tab: RiftDebug.map.tab, star: RiftDebug.map.orrery.data().star.id}));
		ok('3. the controller\'s shoulder buttons switch the tabs (the orrery keeps the star shown)', t1 == 'galaxy' && t2.tab == 'orrery' && t2.star == S.a, {t1, t2});
		/* O: another star picked, shown by the key */
		await pg.keyboard.press('Tab'); await sleep(200);
		await f.evaluate(id => { const m = RiftDebug.map; m.sel = RiftExplore.starById(id); m.info = null }, S.b);
		await pg.keyboard.press('KeyO'); await sleep(300);
		const B = await f.evaluate(() => ({tab: RiftDebug.map.tab, star: RiftDebug.map.orrery.data().star.id}));
		ok('4. O shows the star picked in the orrery', B.tab == 'orrery' && B.star == S.b, B);
		/* Here: the current system (visited: every body); the d-pad steps through them */
		const hb = await btn('home'); await click(...hb); await sleep(300);
		const ord = await f.evaluate(() => RiftDebug.map.orrery.order().map(o => (o.main ? 'main' : o.companion ? 'B' : o.kind) + ':' + o.name));
		await pad(15); const s1 = await f.evaluate(() => RiftDebug.map.orrery.sel.name);
		await pad(15); const s2 = await f.evaluate(() => RiftDebug.map.orrery.sel.name);
		await pad(14); const s3 = await f.evaluate(() => RiftDebug.map.orrery.sel.name);
		ok('5. the d-pad steps through the stars, then each world with its moons, then the belts (back and forth)', ord[0].startsWith('main:') && ord.some(o => o.startsWith('planet:')) && s1 == ord[0].split(':').slice(1).join(':') && s2 == ord[1].split(':').slice(1).join(':') && s3 == s1, {ord: ord.slice(0, 6), s1, s2, s3});
		/* pick a world by a click, then again: it zooms to it */
		const w = await f.evaluate(() => { const H = RiftDebug.map.orrery.hits, h = H.filter(h => h.o.kind == 'planet').find(h => H.every(q => q == h || Math.hypot(q.x - h.x, q.y - h.y) > 30)); return {x: h.x, y: h.y, name: h.o.name} });
		await click(w.x, w.y); await sleep(250);
		const z0 = await f.evaluate(() => ({sel: RiftDebug.map.orrery.sel.name, D: RiftDebug.map.orrery.D}));
		const w2 = await f.evaluate(n => { const h = RiftDebug.map.orrery.hits.find(h => h.o.name == n); return [h.x, h.y] }, w.name);
		await click(...w2); await sleep(250);
		const z1 = await f.evaluate(() => { const o = RiftDebug.map.orrery; return {sel: o.sel.name, D: o.D, focus: o.focus, p: o.sel.p, lines: o.describe().map(l => l.t)} });
		ok('6. picking a world again zooms to it (its moons come into view)', z0.sel == w.name && z1.sel == w.name && z1.D < z0.D && Math.hypot(z1.focus[0] - z1.p[0], z1.focus[1] - z1.p[1]) < 1e-9 && z1.lines.some(t => /plot a course/.test(t)), {z0, z1});
		if (shots) fs.writeFileSync(path.join(shots, 'orrery-zoomed.png'), await pg.screenshot());
		/* Enter: a course to it, here: the navigation target */
		await pg.keyboard.press('Enter'); await sleep(250);
		const N1 = await f.evaluate(() => RiftDebug.navTarget().name);
		ok('7. Enter plots a course to the world picked here: it is the navigation target', N1 == w.name, {N1, w: w.name});
		/* the star, by the Course button; then a world by the controller's A */
		await f.evaluate(() => { const o = RiftDebug.map.orrery; o.sel = o.order()[0] });
		const cb = await btn('course'); await click(...cb); await sleep(250);
		const N2 = await f.evaluate(() => ({nav: RiftDebug.navTarget(), star: RiftDebug.game.star.name}));
		await f.evaluate(() => { const o = RiftDebug.map.orrery; o.sel = o.order().filter(x => x.kind == 'planet').slice(-1)[0] });
		const last = await f.evaluate(() => RiftDebug.map.orrery.sel.name);
		await pad(0); const N3 = await f.evaluate(() => RiftDebug.navTarget().name);
		ok('8. the Course button (the star) and the controller\'s A (the outermost world) plot courses too', N2.nav.kind == 'star' && N2.nav.name == N2.star && N3 == last, {N2: N2.nav.name, N3, last});
		/* another system, visited and found whole: a route there, and the world the navigation target on arrival */
		const R = await f.evaluate(id => {
			const D = RiftDebug, X = RiftExplore, g = D.game, s = X.starById(id);
			X.chartSystem(g.P, s, g.day); X.seeAll(g.P, s);
			D.map.setTab('orrery', s); const o = D.map.orrery, pl = o.order().find(x => x.kind == 'planet'); o.sel = pl;
			D.orreryCourse();
			return {route: g.route && g.route.to, course: g.course, pl: pl.name};
		}, S.b);
		ok('9. a course to a world in another system: a route there, the world remembered', R.route == S.b && R.course && R.course.star == S.b && R.course.name == R.pl, R);
		const R2 = await f.evaluate(id => { const D = RiftDebug; D.arriveBy(RiftExplore.starById(id)); return {here: D.game.star.id, nav: D.navTarget().name, course: D.game.course} }, S.b);
		ok('10. arrived there, the world is the navigation target', R2.here == S.b && R2.nav == R.pl && !R2.course, R2);
		/* a phone, by touch: Show in orrery, a world tapped twice, the Course button */
		await pg.setViewportSize({width: 390, height: 844}); await sleep(600);
		await f.evaluate(id => { const m = RiftDebug.map; m.setTab('galaxy'); m.sel = RiftExplore.starById(id); m.info = null }, S.a); await sleep(400);
		const tb = await btn('orrery'); await tap(...tb); await sleep(400);
		const Ph = await f.evaluate(() => ({tab: RiftDebug.map.tab, star: RiftDebug.map.orrery.data().star.id}));
		const hb2 = await btn('home'); await tap(...hb2); await sleep(400);
		const pw = await f.evaluate(() => { const H = RiftDebug.map.orrery.hits, h = H.filter(h => h.o.kind == 'planet').find(h => H.every(q => q == h || Math.hypot(q.x - h.x, q.y - h.y) > 24)); return {x: h.x, y: h.y, name: h.o.name} });
		await tap(pw.x, pw.y); await sleep(250); const d0 = await f.evaluate(() => RiftDebug.map.orrery.D);
		const pw2 = await f.evaluate(n => { const h = RiftDebug.map.orrery.hits.find(h => h.o.name == n); return [h.x, h.y] }, pw.name);
		await tap(...pw2); await sleep(250);
		const Pz = await f.evaluate(() => ({sel: RiftDebug.map.orrery.sel && RiftDebug.map.orrery.sel.name, D: RiftDebug.map.orrery.D}));
		const cb2 = await btn('course'); await tap(...cb2); await sleep(250);
		const Pn = await f.evaluate(() => RiftDebug.navTarget().name);
		const clash = await f.evaluate(() => { const b = RiftDebug.map.buttons, o = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h; return b.some((p, i) => b.some((q, j) => i < j && o(p, q))) });
		ok('11. on a phone, by touch: Show in orrery, a world tapped twice zooms to it, Course; the buttons keep clear', Ph.tab == 'orrery' && Ph.star == S.a && Pz.sel == pw.name && Pz.D < d0 && Pn == pw.name && !clash, {Ph, Pz, d0, Pn, clash});
		if (shots) fs.writeFileSync(path.join(shots, 'orrery-phone-course.png'), await pg.screenshot());
		await f.evaluate(() => { const m = RiftDebug.map; m.setTab('galaxy') }); await sleep(400);
		const gclash = await f.evaluate(() => { const b = RiftDebug.map.buttons, o = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h; return {n: b.length, clash: b.some((p, i) => b.some((q, j) => i < j && o(p, q)))} });
		ok('12. on a phone the galaxy tab\'s "Show in orrery" keeps clear of the other buttons', gclash.n >= 8 && !gclash.clash, gclash);
		if (shots) fs.writeFileSync(path.join(shots, 'orrery-phone-galaxy.png'), await pg.screenshot());
		ok('13. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
