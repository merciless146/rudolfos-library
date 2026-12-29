/* Rifthelm 0.9.83's target information by scan, in Chromium (Playwright): a neutral or hostile ship is a contact
   (wireframe, distance and closing speed alone) until held in the targeting circle for 4 seconds; a friendly ship is
   detailed at once; bounties, cargo and passengers come from the scanners; the manifest's two tabs and the wanted
   icon; a wingmate in full at once.
     node tests/rifthelm_scan_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8770), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ersc-'));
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
async function open(ctx, q) {
	const pg = await ctx.newPage();
	pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed|focus-without-user-activation/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries, arg) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) }
	return fr();
}
async function launch(pg) {
	let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
	f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
	f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
	return frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
}
const rec = () => {
	const g = RiftDebug.game, T = g.hudData && g.hudData.target, n = g.tgt; if (!T) return {none: true};
	return {name: T.name, kind: T.kind, bars: T.bars ? T.bars.what : null, pool: !!T.pool, sub: !!T.sub, stance: T.stance, wire: T.wire ? T.wire.n : 0, dist: Math.round(T.dist), closing: typeof T.closing, line: T.dock ? T.dock.line1 : null, ident: T.ident ? {p: T.ident.p, held: T.ident.held, r: T.ident.r} : null, arrows: T.arrows || null, x: T.x, y: T.y, L: n && n.ship && n.ship.length,
		manifest: T.manifest ? {tab: T.manifest.tab, cargo: T.manifest.cargo, tons: T.manifest.tons, pax: T.manifest.pax.map(p => p.name + (p.wanted ? '!' : ''))} : null, at: T.manifestAt || null, known: !!(n && n.known), idT: n && n.idT, real: n && n.name, said: g.msgs.map(m => m.text).filter(t => /^Identified|^Passengers|^Manifest|^Warrant/.test(t)), H: document.getElementById('hud').clientHeight};
};

(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const pg = await open(await br.newContext({viewport: {width: 1360, height: 760}}), 'debug');
		const f = await launch(pg);
		/* a ship of a power that is neither friend nor foe, 40° off the nose; no scanners fitted */
		const setup = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, S = RiftShips; g.npcs.length = 0; window.__hostile = new Set(); RiftEncounters.hostile = (P, n) => window.__hostile.has(n.id);
			D.s.v = [0, 0, 0]; g.throttle = 0; D.utility().warrant = false; D.utility().manifest = false;
			const other = RiftFactions.minors().find(m => m.type != 'criminal' && RiftFactions.relation(g.P.origin, m.id) <= 0).id; window.__other = other;
			window.mk = (id, hull, faction, role) => { D.place([{role: role || 'trader', faction, ship: S.ships().find(h => h.id == hull), where: 'war', off: null, range: 0, ai: 'hold', id}]); return g.npcs.find(x => x.id == id) };
			window.put = (n, deg, d) => { const B = RiftRender.basis(D.s.q), a = deg * Math.PI / 180, dir = B.f.map((v, i) => v * Math.cos(a) + B.r[i] * Math.sin(a)); n.s.p = D.s.p.map((v, i) => v + dir[i] * (d || 1500)); n.s.v = [0, 0, 0]; n.s.w = [0, 0, 0]; n.home = n.s.p.slice(); n.next = 1e12 };
			const n = window.mk('c1', 'caravel', other); window.put(n, 40); g.tgt = n; g.msgs.length = 0;
			return {other, rel: RiftFactions.relation(g.P.origin, other), fov: RiftManifest.cone(70) * 180 / Math.PI};
		});
		await sleep(600);
		const A = await f.evaluate(rec);
		ok('1. an unscanned neutral ship is a contact: its wireframe in its colour, its distance and closing speed, and nothing else', setup.rel <= 0 && A.name == 'Unidentified ship' && A.kind == 'contact' && A.bars === null && !A.pool && !A.sub && !A.manifest && A.wire > 50 && A.stance == 'neutral' && Math.abs(A.dist - 1500) < 200 && A.closing == 'number' && A.real && A.real != A.name, A);
		ok('2. outside the targeting circle the panel says to hold it there, and the circle is drawn round the reticle', /^Hold it in the targeting circle to identify/.test(A.line) && A.ident && !A.ident.held && A.ident.p == 0 && Math.abs(A.ident.r - 0.2 * A.H) < 1, A);
		await sleep(4600);
		const B = await f.evaluate(rec);
		ok('3. targeted for longer than 4 seconds but never inside the circle: still a contact', !B.known && B.name == 'Unidentified ship' && B.idT === 0, B);
		await f.evaluate(() => window.put(RiftDebug.game.tgt, 0)); await sleep(1600);
		const C1 = await f.evaluate(rec);
		ok('4. held inside the circle, the scan runs: the panel counts it up', C1.ident && C1.ident.held && C1.ident.p > 0.2 && C1.ident.p < 0.65 && /^Identifying… \d+%$/.test(C1.line) && !C1.known, C1);
		await sleep(3000);
		const C2 = await f.evaluate(rec);
		ok('5. after 4 seconds it is identified: its name, its kind, its shields and armour', C2.known && C2.name == C2.real && C2.kind != 'contact' && C2.pool && C2.bars == 'CIVILIAN' && !C2.ident && C2.said.some(t => t.startsWith('Identified: ' + C2.real)), C2);
		ok('5a. a contact has no arrows round it; once identified it has three', A.arrows === null && C1.arrows === null && C2.arrows && C2.arrows.length == 3 && C2.arrows.every(q => q.length == 4), {A: A.arrows, C2: C2.arrows});
		ok('6. a passive scan gives no bounty, cargo or passengers', !/WANTED|CLEAN/.test(C2.bars) && !C2.manifest, C2);
		/* a hostile ship: let out of the circle half way, it starts again */
		await f.evaluate(() => { const n = window.mk('c2', 'corsair', window.__other, 'pirate'); window.__hostile.add('c2'); window.put(n, 0); RiftDebug.game.tgt = n }); await sleep(2000);
		const D1 = await f.evaluate(rec);
		await f.evaluate(() => window.put(RiftDebug.game.tgt, 40)); await sleep(500);
		const D2 = await f.evaluate(rec);
		await f.evaluate(() => window.put(RiftDebug.game.tgt, 0)); await sleep(2300);
		const D3 = await f.evaluate(rec);
		await sleep(2400);
		const D4 = await f.evaluate(rec);
		ok('7. a hostile ship is a contact too, in red; let out of the circle half way through, the scan starts again', D1.stance == 'hostile' && D1.name == 'Unidentified ship' && D1.ident.p > 0.3 && D2.idT === 0 && !D2.ident.held && !D3.known && D3.ident.p > 0.35 && D3.ident.p < 0.75 && D4.known && D4.bars == 'HOSTILE', {D1, D2, D3, D4});
		/* a friendly ship: detailed at once, but its bounty and its hold are its own */
		await f.evaluate(() => { const g = RiftDebug.game, n = window.mk('c3', 'ferry', g.P.origin); n.wanted = {code: 'NYA', amount: 900}; n.cargo = ['Coal', 'Coal', 'Fuel']; n.pax = [{name: 'Saru Quilthan', wanted: null}, {name: 'Bemi Osteko', wanted: {code: 'NYA', amount: 1250}}]; window.put(n, 40); g.tgt = n; g.msgs.length = 0 }); await sleep(400);
		const E1 = await f.evaluate(rec);
		ok('8. a friendly ship is detailed the moment it is targeted, anywhere in view: no scan', E1.stance == 'friend' && E1.name == E1.real && E1.pool && !E1.ident && !E1.known, E1);
		ok('9. its bounty, cargo and passengers are not shown without an active scan', E1.bars == 'CIVILIAN' && !E1.manifest, E1);
		/* its three arrows in the view: the ship flying straight away from the pilot, then across the view */
		const face = dir => f.evaluate(dir => { const D = RiftDebug, n = D.game.tgt, B = RiftRender.basis(D.s.q); window.put(n, 0, 1500); n.s.q = RiftScene.lookRotation(dir == 'right' ? B.r : B.f, B.u) }, dir);
		const px = 1 / Math.tan(35 * Math.PI / 180) * 760 / 2 / 1500, tipOf = q => q[0], baseOf = q => [1, 2, 3].reduce((m, i) => [m[0] + q[i][0] / 3, m[1] + q[i][1] / 3], [0, 0]);
		await face('away'); await sleep(400);
		const V1 = await f.evaluate(rec);
		const side = V1.arrows && [tipOf(V1.arrows[1])[0] - V1.x, tipOf(V1.arrows[2])[0] - V1.x], want = (0.34 * V1.L + 0.16 * V1.L) * px;
		ok('9a. a friendly ship has its three arrows at once. Flying away from the pilot: one in line with it, one off each side behind it', E1.arrows && E1.arrows.length == 3 && V1.arrows && Math.abs(tipOf(V1.arrows[0])[0] - V1.x) < 3 && side[0] < -8 && side[1] > 8 && Math.abs(side[0] + side[1]) < 4, {x: V1.x, side, front: tipOf(V1.arrows[0])});
		ok('9b. the gap is in proportion to the ship: for this one, half its width and a sixth of its length off its side', Math.abs(side[1] / want - 1) < 0.2, {side, want, L: V1.L});
		await face('right'); await sleep(400);
		const V2 = await f.evaluate(rec), half = V2.L / 2 * px, fb = baseOf(V2.arrows[0])[0] - V2.x, ft = tipOf(V2.arrows[0])[0] - V2.x, rear = [1, 2].map(i => tipOf(V2.arrows[i])[0] - V2.x);
		ok('9c. flying across the view: the front arrow ahead of the nose and pointing the way it flies, the other two behind the stern', fb > half + 2 && ft > fb + 3 && rear.every(r => r < -half - 2) && Math.abs((fb - half) / (0.16 * V2.L * px) - 1) < 0.25, {half, fb, ft, rear});
		if (process.env.SHOT) await pg.screenshot({path: process.env.SHOT + '-arrows.png'});
		await f.evaluate(() => window.put(RiftDebug.game.tgt, 40));
		/* the scanners: within 3 km for 3 s */
		await f.evaluate(() => { RiftDebug.utility().warrant = true; RiftDebug.utility().manifest = true }); await sleep(3600);
		const E2 = await f.evaluate(rec);
		ok('10. the warrant scanner gives its bounty', /^CIVILIAN · WANTED 900 NYA$/.test(E2.bars) && E2.said.some(t => /^Warrant scan/.test(t)), E2);
		ok('11. the manifest scanner gives its cargo, on the cargo tab, in a panel above the target\'s', E2.manifest && E2.manifest.tab == 'cargo' && JSON.stringify(E2.manifest.cargo) == '[["Coal",2],["Fuel",1]]' && E2.manifest.tons == 3 && E2.at && E2.at.y < E2.H - 118 - 16 && E2.at.h > 60, E2);
		ok('12. and says who is aboard', E2.said.some(t => /^Passengers, .*: 2 · 1 wanted$/.test(t)) && E2.manifest.pax.join() == 'Saru Quilthan,Bemi Osteko!', E2);
		const red = () => { const g = RiftDebug.game, A = g.hudData.target.manifestAt, cv = document.getElementById('hud'), k = cv.width / cv.clientWidth, im = cv.getContext('2d').getImageData(Math.round(A.x * k), Math.round((A.y - A.h) * k), Math.round(A.w * k), Math.round(A.h * k)).data; let rowRed = 0, tabRed = 0; const w = Math.round(A.w * k); for (let i = 0; i < im.length; i += 4) if (im[i] > 150 && im[i + 1] < 110 && im[i + 2] < 110) { if (Math.floor(i / 4 / w) / k < 30) tabRed++; else rowRed++ } return {rowRed, tabRed} };
		const R1 = await f.evaluate(red);
		await pg.keyboard.press('Comma'); await sleep(300);
		const E3 = await f.evaluate(rec), R2 = await f.evaluate(red);
		if (process.env.SHOT) await pg.screenshot({path: process.env.SHOT + '-pax.png'});
		ok('13. the key turns to the passengers tab; on the cargo tab the only red was the wanted mark beside "Passengers"', E3.manifest.tab == 'pax' && R1.tabRed > 12 && R1.rowRed == 0, {R1, tab: E3.manifest.tab});
		ok('14. the wanted passenger has a red wanted icon and a bounty in red', R2.rowRed > 80 && R2.tabRed > 12, R2);
		await pg.keyboard.press('Comma'); await sleep(300);
		const E4 = await f.evaluate(rec);
		ok('15. and back to cargo', E4.manifest.tab == 'cargo', E4.manifest);
		if (process.env.SHOT) await pg.screenshot({path: process.env.SHOT + '-cargo.png'});
		/* an active scan needs no passive one: a stranger outside the circle, scanned at 1.5 km */
		await f.evaluate(() => { const g = RiftDebug.game, n = window.mk('c4', 'mule', window.__other); n.wanted = null; window.put(n, 40); g.tgt = n; g.msgs.length = 0 }); await sleep(500);
		const G1 = await f.evaluate(rec); await sleep(3200);
		const G2 = await f.evaluate(rec);
		ok('16. an active scan identifies a stranger too, in full: no passive scan first', G1.name == 'Unidentified ship' && G2.known && G2.name == G2.real && /^CIVILIAN · CLEAN$/.test(G2.bars) && !!G2.manifest, {G1, G2});
		/* who is aboard is the same each time it is asked, and a liner carries passengers */
		const X = await f.evaluate(() => { const D = RiftDebug, n = window.mk('c5', 'ferry', window.__other), a = D.paxOf(n).map(p => p.name).join(), b = D.paxOf(n).map(p => p.name).join(), again = RiftManifest.passengers(n.ship, n.role, n.id + ':' + n.ship.id + ':' + D.game.star.id, 'X').map(p => p.name).join(); return {n: D.paxOf(n).length, same: a == b, seeded: a == again} });
		ok('17. a liner\'s passengers are made from the ship itself: the same each time, and for anyone who makes them', X.n >= 6 && X.n <= 12 && X.same && X.seeded, X);
		/* a wingmate: everything at once, from what they tell the wing */
		const Wm = await f.evaluate(async () => {
			const D = RiftDebug, g = D.game; D.utility().warrant = false; D.utility().manifest = false;
			const n = window.mk('c6', 'kestrel', null, 'wing'); n.member = 2; n.remote = false; n.about = RiftManifest.aboutOk({w: [['NYA', 300]], c: [['Coal', 2], ['Fuel', 1.5]], p: []}); window.put(n, 40); g.tgt = n;
			await new Promise(r => setTimeout(r, 400));
			const T = g.hudData.target, out = {stance: T.stance, name: T.name, real: n.name, bars: T.bars && T.bars.what, pool: !!T.pool, ident: !!T.ident, cargo: T.manifest && T.manifest.cargo, pax: T.manifest && T.manifest.pax.length};
			g.tgt = null; g.npcs = g.npcs.filter(x => x != n); return out;
		});
		/* a small ship far off: its arrows are never too small to see */
		const Far = await f.evaluate(async () => { const D = RiftDebug, g = D.game, n = window.mk('c7', 'wren', g.P.origin); window.put(n, 0, 6000); const B = RiftRender.basis(D.s.q); n.s.q = RiftScene.lookRotation(B.r, B.u); g.tgt = n; await new Promise(r => setTimeout(r, 400)); const T = g.hudData.target, q = T.arrows && T.arrows[0]; return q ? {len: Math.hypot(q[0][0] - (q[1][0] + q[2][0] + q[3][0]) / 3, q[0][1] - (q[1][1] + q[2][1] + q[3][1]) / 3), L: n.ship.length, n: T.arrows.length} : {none: true} });
		ok('17a. a small ship 6 km off, flying across the view, still has arrows that can be seen (9 px long)', Far.n == 3 && Far.len > 7 && Far.len < 12, Far);
		ok('18. a wingmate is known in full the moment they are targeted, with no scanner fitted: bounty, cargo and passengers', Wm.stance == 'wing' && Wm.name == Wm.real && Wm.pool && !Wm.ident && Wm.bars == 'WING · WANTED 300 NYA' && JSON.stringify(Wm.cargo) == '[["Coal",2],["Fuel",1.5]]' && Wm.pax === 0, Wm);
		await pg.close();
		ok('19. no errors in the console', errs.length == 0, errs.slice(0, 4));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e).slice(0, 900)) }
	await br.close(); srv.kill();
	fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
