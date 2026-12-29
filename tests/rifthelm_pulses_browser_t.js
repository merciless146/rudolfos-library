/* Rifthelm 0.9.79 (Flashpoint 0.29.1): a ground battle's pulses in Rifthelm, from the record it leaves, in Chromium (Playwright)
   (docs/plan-flashpoint.md, "The next items" entry 4's second part; Part 5, item 7's other half). A king-of-the-hill battle fought
   in Flashpoint on an assault's world that day is in the galaxy's record with its story (assaults.js battle); a pilot coming to
   the assault sees it below: the capital ships at the hulls the battle began with, the console saying so, the cannon taken and
   its pulses fired when they were and drawn climbing, each landing pulse taking its share, the hulls ending where the battle
   left them, then the computer's battle going on; the record never given back more hull than the battle left, and a second
   visit sees no story again; no errors.
     node tests/rifthelm_pulses_browser_t.js [PORT] [a folder for pictures] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8961), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhpu-'));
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
const SHOTS = process.argv[3] || null;
/* the battle's story, as Flashpoint's fp-battle.js keeps it (side A the attacker): A takes the cannon, fires twice, loses it; B
   takes it and fires twice; 80 s. Each ship hit twice before it ends: 0.9 to 0.7 and 0.8 to 0.6, a tenth a pulse */
const STORY = {h0: {A: 0.9, B: 0.8}, s: 80, e: [[2, 'A'], [3.9, 'a'], [23.9, 'a'], [30, '-'], [35, 'B'], [37, 'b'], [57, 'b']]};
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const pg = await (await br.newContext({viewport: {width: 1000, height: 640}})).newPage();
		pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html#debug`);
		const shot = async n => { if (SHOTS) await pg.screenshot({path: path.join(SHOTS, n + '.png')}) };
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		const until = async (test, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(150)) { const v = await f.evaluate(test); if (v) return v } return null };
		/* an assault on its first day, and a battle fought on its ground that day for its attacker, in the record */
		const a = await f.evaluate(T => {
			const D = RiftDebug, g = D.game, A = RiftAssaults; RiftEncounters.hostile = () => false; g.settings.graphics.autoRes = false; g.settings.graphics.power = 'off';
			for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) {
				if (x.from != d) continue;
				const star = RiftGalaxy.lookup(x.system, null); if (!star) continue;
				const kept = g.galaxy.world.assaults;
				A.battle(kept, g.P.warEvents, x, {id: 'test-1-' + d, side: x.attacker, won: false, mode: 'koth', hull: {A: 0.7, B: 0.6}, day: d, story: T});
				g.day = d; D.go(star); if (!g.as) return {none: x.id};
				return {id: x.id, day: d, tale: g.as.tale, h: g.as.h, rec: !!(g.as.G.rec), held: g.as.G.held, stateH: g.as.a.state.h, owed: RiftOrbit.owed(g.as.G)};
			}
			return null }, STORY);
		ok('1. arriving on the day of a battle fought below: the assault\'s ground is that battle, from its start (nobody holding the cannon), the ships at the hulls it began with, owing what it took',
			a && a.tale && a.rec && a.held === null && a.h[0] == 0.9 && a.h[1] == 0.8 && Math.abs(a.stateH[0] - 0.7) < 1e-9 && Math.abs(a.owed[0] - 0.2) < 1e-9 && Math.abs(a.owed[1] - 0.2) < 1e-9, a);
		const go = (along, up, across) => f.evaluate(([x, u, z]) => { const D = RiftDebug, g = D.game, S = g.as.S, s = D.s, p = RiftOrbit.placeAt(S, [x, u, z]), d = p.map((v, i) => S.c[i] - v), l = Math.hypot(...d); s.p = p; s.v = [0, 0, 0]; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation(d.map(v => v / l), S.up); g.throttle = 0; g.cruise = {on: false, v: 0, charge: 0}; g.nav = g.as.tgt }, [along, up, across]);
		await go(-3000, 2500, -9000);
		const b = await until(() => { const D = RiftDebug, g = D.game, at = D.asShip('att'), de = D.asShip('def'); if (!at || !de) return null;
			return {h: [at.cs.hull / at.cs.hullMax, de.cs.hull / de.cs.hullMax], said: g.msgs.map(m => m.text).filter(t => /battle the mercenaries fought today/.test(t)).length, t: g.as.G.t} }, 20000);
		ok('2. coming to it: the capital ships at those hulls, and the console says the battle below is the one the mercenaries fought today', b && Math.abs(b.h[0] - 0.9) < 0.01 && Math.abs(b.h[1] - 0.8) < 0.01 && b.said == 1, b);
		/* its first minute, stepped: the cannon taken when it was, the attacker's pulses landing at a tenth each */
		const m1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = g.as, G = V.G, out = [], at = D.asShip('att'), de = D.asShip('def');
			for (let i = 0; i < 2000 && G.t < 33; i++) { D.asStep(0.02) }
			const said = g.msgs.map(m => m.text);
			return {t: G.t, held: G.held, shots: G.shots, hDef: de.cs.hull / de.cs.hullMax, hAtt: at.cs.hull / at.cs.hullMax, taken: said.filter(t => /has taken the cannon/.test(t)).length, owed: RiftOrbit.owed(G)} });
		ok('3. 33 s in: the attacker took the cannon and fired twice; both pulses landed, each a tenth off the defender\'s ship; the attacker\'s still whole; nobody holds the cannon now',
			m1.shots.att == 2 && m1.shots.def == 0 && Math.abs(m1.hDef - 0.6) < 0.01 && Math.abs(m1.hAtt - 0.9) < 0.01 && m1.taken >= 1 && m1.held === null && Math.abs(m1.owed[1]) < 1e-9 && Math.abs(m1.owed[0] - 0.2) < 1e-9, m1);
		/* a save half-way: the record gets the battle's ends, never the hulls it began with */
		const rec = await f.evaluate(async () => { const D = RiftDebug, g = D.game; D.asStep(0.02); g.saving = false; D.persist(); await new Promise(r => setTimeout(r, 1200)); const k = (await D.GAL.load()).world.assaults.find(x => x.id == g.as.a.id), e = k && k.log[k.log.length - 1]; return {e} });
		ok('4. saved half-way: the record holds the hulls the battle left (0.7 and 0.6), the visit\'s own entry', rec.e && rec.e.k == 'o' && Math.abs(rec.e.h[0] - 0.7) < 0.01 && Math.abs(rec.e.h[1] - 0.6) < 0.01, rec);
		/* a pulse of the story, seen climbing */
		await f.evaluate(() => { const D = RiftDebug, g = D.game; for (let i = 0; i < 2000 && g.as.G.t < 39; i++) D.asStep(0.02) });
		if (SHOTS) await f.evaluate(() => { const D = RiftDebug, g = D.game, S = g.as.S, n = D.asShip('att'); D.s.p = n.s.p.map((v, i) => v + S.up[i] * 1600 - S.z[i] * 4200 - S.ax[i] * 1500); const d = S.site.map((v, i) => n.s.p[i] * 0.97 + v * 0.03 - D.s.p[i]), l = Math.hypot(...d); D.s.q = RiftScene.lookRotation(d.map(v => v / l), S.up) });
		const pul = await until(() => { const g = RiftDebug.game, V = RiftDebug.asView(), q = V && V.q.find(x => x[0] == 'def'); if (!q) return null; const lamps = g.lampsShown.filter(l => l.radius == 26); return lamps.length ? {age: q[1], n: lamps.length} : null }, 6000);
		await shot('1-story-pulse');
		ok('5. the defender\'s pulse of the story, drawn climbing to the attacker\'s ship', pul && pul.n >= 1, pul);
		/* to its end */
		const end = await f.evaluate(() => { const D = RiftDebug, g = D.game, G = g.as.G, at = D.asShip('att'), de = D.asShip('def');
			for (let i = 0; i < 4000 && G.t < 84; i++) D.asStep(0.02);
			return {t: G.t, rec: !!G.rec, shots: G.shots, h: [at.cs.hull / at.cs.hullMax, de.cs.hull / de.cs.hullMax], owed: RiftOrbit.owed(G), told: g.msgs.map(m => m.text).filter(t => /mercenaries' battle is over/.test(t)).length} });
		ok('6. at its end the ships are where the battle left them (0.7 and 0.6), nothing owed, and the console says the fight goes on',
			!end.rec && end.shots.def >= 2 && Math.abs(end.h[0] - 0.7) < 0.01 && Math.abs(end.h[1] - 0.6) < 0.01 && end.owed.every(v => v < 1e-9) && end.told == 1, end);
		const on = await f.evaluate(() => { const D = RiftDebug, g = D.game, G = g.as.G, n = G.shots.att + G.shots.def; for (let i = 0; i < 6000 && G.shots.att + G.shots.def == n; i++) D.asStep(0.05); return {more: G.shots.att + G.shots.def > n, held: G.held} });
		ok('7. then the computer\'s battle goes on: the cannon held and firing again', on.more && on.held, on);
		/* a second visit that day: the story seen, no more of it */
		const again = await f.evaluate(() => { const D = RiftDebug, g = D.game, star = g.star; D.persist(); D.go(star); return g.as ? {tale: g.as.tale, rec: !!g.as.G.rec, h: g.as.h} : null });
		ok('8. back in the system the same day: the computer\'s battle, from where the visit left it, with no story', again && !again.tale && !again.rec && again.h[0] < 0.75, again);
		const real = errs.filter(e => !/focus-without-user-activation/.test(e));
		ok('9. no errors', !real.length, real);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e)) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
