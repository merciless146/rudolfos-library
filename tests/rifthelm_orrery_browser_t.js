/* Rifthelm's orrery, its data in play (docs/plan-rifthelm-carriers.md, Part 1), in Chromium (Playwright), as the Rudolf
   OS desktop opens it: in a wild binary system the arrival sweep finds only what lies within the cartographic
   sensor's reach, flying out to a world past it finds it, holding still runs the long sweep (LONG SWEEP on the HUD);
   a system with a port is found whole; the bodies found are saved; no errors.
     node tests/rifthelm_orrery_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8840), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erorrery-'));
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
		/* an explorer (a C cartographic sensor), into a wild binary system whose companion's worlds lie past its reach */
		const A = await f.evaluate(() => {
			const D = RiftDebug, G = RiftGalaxy, T = RiftTravel, X = RiftExplore, g = D.game, here = g.star;
			D.useShip('seeker'); g.npcs.length = 0;
			const star = G.starsNear(here.x, here.y, here.z, 30).find(s => {
				if (s.kind != 'star' || !T.wildAt(s, g.day) || !G.system(s).planets.some(p => p.host == 'B') || X.isCharted(g.P, s.id)) return false;
				const sc = RiftScene.build(s, {day: g.day, port: null}), fl = RiftMining.fields(sc, s);
				return X.inReach(sc, fl, RiftScene.arrival(sc).p, 'C').length < X.bodies(s).length;
			});
			D.enterStar(star); g.msgs.length = 0; D.s.v = [0, 0, 0];
			return {id: star.id, sweep: g.sweep, carto: D.ship.carto, util: !!D.ship.utility.carto, all: X.bodies(star).length};
		});
		ok('1. arriving in a wild system, the sweep starts (a C cartographic sensor fitted)', A.id && A.sweep == 8 && A.carto == 'C' && A.util, A);
		await f.evaluate(() => { RiftDebug.game.sweep = 0.2 });
		await sleep(1500);
		const B = await f.evaluate(id => {
			const D = RiftDebug, X = RiftExplore, g = D.game, v = X.seenOf(g.P, id), want = X.inReach(D.scene, g.fields, D.s.p, 'C');
			return {charted: X.isCharted(g.P, id), seen: v, want, said: g.msgs.map(m => m.text).filter(t => /System charted within 40 AU/.test(t))};
		}, A.id);
		ok('2. the sweep finds the bodies within 40 AU, and only those', B.charted && Array.isArray(B.seen) && B.seen.length && B.seen.length < A.all && B.want.every(n => B.seen.includes(n)) && B.said.length == 1, B);
		/* out to a world past the reach */
		const C = await f.evaluate(id => {
			const D = RiftDebug, X = RiftExplore, g = D.game, far = D.scene.bodies.find(b => b.kind == 'planet' && !b.parent && !X.hasSeen(g.P, id, b.name));
			D.s.p = far.pos.map((v, i) => v + (i == 2 ? far.radius * 40 : 0)); D.s.v = [0, 0, 0]; g.msgs.length = 0;
			return {far: far.name};
		}, A.id);
		await sleep(1600);
		const C2 = await f.evaluate(([id, far]) => ({seen: RiftExplore.hasSeen(RiftDebug.game.P, id, far), said: RiftDebug.game.msgs.map(m => m.text).filter(t => /^Found: /.test(t))}), [A.id, C.far]);
		ok('3. flying within reach of a world past it finds it, and says so', C2.seen && C2.said.some(t => t.includes(C.far)), Object.assign(C, C2));
		/* holding still: the long sweep, on the HUD */
		/* (back where the sweep was, with only what it found: the far world forgotten again) */
		await f.evaluate(([id, seen]) => { const D = RiftDebug, g = D.game; g.P.explore.seen[id] = seen.slice(); D.s.p = RiftScene.arrival(D.scene).p; D.s.v = [0, 0, 0]; g.throttle = 0; g.longAt = null; g.longT = 10 }, [A.id, B.seen]);
		await sleep(600);
		const D1 = await f.evaluate(id => { const D = RiftDebug, g = D.game, X = RiftExplore; return {longT: g.longT, dbg: {v: Math.hypot(...D.s.v), sweep: g.sweep, ports: g.ports.length, seen: X.seenOf(g.P, id), landed: !!g.landed, docked: g.docked, carto: D.ship.carto}} }, A.id);
		const shot = await pg.screenshot();
		await f.evaluate(() => { RiftDebug.game.longT = RiftExplore.EXPLORE.longSweep - 0.3 });
		await sleep(1200);
		const D2 = await f.evaluate(() => ({longT: RiftDebug.game.longT, at: !!RiftDebug.game.longAt, said: RiftDebug.game.msgs.map(m => m.text).filter(t => /^Long sweep/.test(t))}));
		ok('4. holding still runs the long sweep, which ends with what it found (or nothing more)', D1.longT > 10 && D2.at && D2.said.length == 1, {D1, D2});
		if (process.env.RIFT_SHOTS) fs.writeFileSync(path.join(process.env.RIFT_SHOTS, 'orrery-long-sweep.png'), shot);
		/* a system with a port: found whole */
		const E = await f.evaluate(() => { const D = RiftDebug, X = RiftExplore, g = D.game, home = g.home.star; D.enterStar(home); g.sweep = 0.1; return home.id });
		await sleep(1200);
		const E2 = await f.evaluate(id => RiftExplore.seenOf(RiftDebug.game.P, id), E);
		ok('5. a system with a nav beacon is found whole', E2 == 'all', E2);
		/* the save */
		const S = await f.evaluate(async id => { RiftDebug.persist(); await new Promise(r => setTimeout(r, 400)); return null }, A.id);
		const saved = await pg.evaluate(id => { for (const k in SAVES) { const v = SAVES[k]; const p = v && (v.player || (v.data && v.data.player)); if (p && p.explore && p.explore.seen && p.explore.seen[id]) return p.explore.seen[id] } return JSON.stringify(SAVES).includes('"seen"') ? 'somewhere' : null }, A.id);
		ok('6. the bodies found are saved', !!saved, saved);
		ok('7. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
