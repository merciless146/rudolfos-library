/* Rifthelm's assault encounter, in Chromium (Playwright) (0.9.28; docs/plan-flashpoint.md, Part 5, items 3, 6, 7 and 8):
   arriving in a system under assault says so and makes it a navigation target; coming to it puts the two capital ships
   over the world with their escorts and fighters; the ground battle runs beside the pilot, its pulses drawn climbing; a
   stripped ship loses half again as much to a hit; kills move the orbit; a ship sunk from the ground ends the assault in
   the galaxy's record, goes down and leaves a wreck, whose cargo comes loose and is counted; low-power mode; no errors.
     node tests/rifthelm_assault_browser_t.js [PORT] [a folder for pictures] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8876), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhas-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* the desktop's side, one account per page: saves kept, and each record's writes counted */
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.WRITES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){WRITES[m.game]=(WRITES[m.game]||0)+1;SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [];
async function open(ctx, q) {
	const pg = await ctx.newPage();
	pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries, arg) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) }
	return fr();
}

const SHOTS = process.argv[3] || null;
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const pg = await open(await br.newContext({viewport: {width: 1000, height: 640}}), 'debug');
		const shot = async n => { if (SHOTS) await pg.screenshot({path: path.join(SHOTS, n + '.png')}) };
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		const until = async (test, ms, arg) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(150)) { const v = await f.evaluate(test, arg); if (v) return v } return null };
		/* a system under assault, its first day (the pilot kept out of the fight: nobody is their enemy) */
		const a = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, A = RiftAssaults; RiftEncounters.hostile = () => false; g.settings.graphics.autoRes = false; g.settings.graphics.power = 'off';
			for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) {
				if (x.from != d) continue;
				const star = RiftGalaxy.lookup(x.system, null); if (!star) continue; g.day = d; D.go(star); if (!g.as) return {none: x.id};
				return {id: x.id, day: d, world: x.world, said: g.msgs.map(m => m.text).filter(t => /^Assault on /.test(t)), nav: D.navList().includes(g.as.tgt), wrecks: g.wrecks.length, far: Math.hypot(...g.as.S.c.map((v, i) => v - D.s.p[i])), out: g.npcs.some(n => n.asn), kept: g.galaxy.world.assaults.length} }
			return null });
		ok('1. arriving in a system under assault: the console says so, and it is a navigation target; its ships wait over the world, and nothing is kept in the record yet', a && a.said && a.said.length == 1 && a.nav && !a.out && a.far > 1e6 && a.kept == 0, a);
		/* to it: 12 km off its middle, across, looking at it with the world beyond */
		const go = (along, up, across) => f.evaluate(([x, u, z]) => { const D = RiftDebug, g = D.game, S = g.as ? g.as.S : window.SPOT; window.SPOT = S; const s = D.s, p = RiftOrbit.placeAt(S, [x, u, z]), d = p.map((v, i) => S.c[i] - v), l = Math.hypot(...d); s.p = p; s.v = [0, 0, 0]; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation(d.map(v => v / l), S.up); g.throttle = 0; g.cruise = {on: false, v: 0, charge: 0}; if (g.as) g.nav = g.as.tgt }, [along, up, across]);
		await go(-3000, 2500, -9000);
		const b = await until(() => { const g = RiftDebug.game, n = g.npcs.filter(x => x.asn); if (!n.length) return null; const c = n.filter(x => x.asn.ship), V = g.as, w = V.b;
			return {n: n.length, caps: c.length, alt: c.map(x => Math.hypot(...x.s.p.map((v, i) => v - w.pos[i])) - w.radius), lock: !!RiftScene.worldLock(RiftDebug.scene, V.S.c), apart: Math.hypot(...c[0].s.p.map((v, i) => v - c[1].s.p[i])), sides: new Set(n.map(x => x.faction)).size, shield: c.map(x => x.cs.shieldMax), hull: c.map(x => x.cs.hull / x.cs.hullMax), hud: RiftDebug.asHud(), kept: g.galaxy.world.assaults.map(x => x.id)} }, 15000);
		ok('2. coming to it: two capital ships 13 km apart over the world, above its lock, with escorts and fighters of both powers, and the HUD\'s panel', b && b.n == 18 && b.caps == 2 && b.sides == 2 && Math.abs(b.apart - 13000) < 5 && b.alt.every(x => x > 15000) && !b.lock && b.hull.every(x => x == 1) && b.hud && b.hud.sides.length == 2, b);
		await sleep(5000); await shot('1-fight');
		/* a pulse, seen on its way up */
		const pul = await until(() => { const g = RiftDebug.game, V = RiftDebug.asView(), q = V && V.q.find(x => x[1] > 2.5 && x[1] < 5); if (!q) return null; const lamps = g.lampsShown.filter(l => l.radius == 26); return lamps.length ? {age: q[1], n: lamps.length, up: Math.hypot(...lamps[0].pos.map((v, i) => v - g.as.b.pos[i])) - g.as.b.radius, alt: g.as.S.alt, held: V.held} : null }, 60000);
		ok('3. the cannon below fires, and its pulse is drawn climbing between the ground and the ship', pul && pul.up > 0 && pul.up < pul.alt, pul);
		if (SHOTS) { await f.evaluate(() => { const D = RiftDebug, g = D.game, S = g.as.S, n = D.asShip('def'); D.s.p = n.s.p.map((v, i) => v + S.up[i] * 1600 - S.z[i] * 4200 - S.ax[i] * 1500); const d = S.site.map((v, i) => n.s.p[i] * 0.97 + v * 0.03 - D.s.p[i]), l = Math.hypot(...d); D.s.q = RiftScene.lookRotation(d.map(v => v / l), S.up); g.as.G.pulses.push({side: 'att', t0: g.as.G.t - 5.3}) }); await f.evaluate(() => new Promise(r => { const g = RiftDebug.game, q = g.as.G.pulses[g.as.G.pulses.length - 1], k = setInterval(() => { q.t0 = g.as.G.t - 5.3 }, 2); setTimeout(() => r(), 500); setTimeout(() => clearInterval(k), 3000) })); await shot('2-pulse') }
		/* a hit on a whole ship, and on a stripped one; the orbit moved by what goes */
		const hits = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = g.as, n = D.asShip('def'), G = V.G, land = () => { n.cs.hull = n.cs.hullMax * 0.8; G.pulses = [{side: 'att', t0: G.t - RiftOrbit.GND.climb + 0.01}]; const x = n.cs.hull; D.asStep(0.02); return (x - n.cs.hull) / n.cs.hullMax };
			const c0 = V.c; n.cs.shield = n.cs.shieldMax; const whole = land(); const c1 = V.c; n.cs.fit.modules.find(m => m.id == 'shields').hp = 0; n.cs.shield = 0; D.asStep(0.001); const c2 = V.c, bare = land();
			return {whole, bare, c0, c1, c2, kept: g.galaxy.world.assaults.find(x => x.id == V.a.id).orbit.length, said: g.msgs.map(m => m.text).filter(t => /shield generator out|shields down/.test(t)).length} });
		ok('4. a hit takes a thirtieth of its hull, a twentieth once its shield generator is out; and that moves the orbit to the other side (+0.15), in the record', hits && Math.abs(hits.whole - 1 / 30) < 1e-6 && Math.abs(hits.bare - 1 / 20) < 1e-6 && Math.abs(hits.c2 - hits.c1 - 0.15) < 0.021 && hits.kept >= 1, hits);
		const kill = await f.evaluate(() => { const D = RiftDebug, g = D.game, n = g.npcs.find(x => x.asn && !x.asn.ship && x.asn.side == 'att' && x.ship.size == 'L' && !x.cs.dead) || g.npcs.find(x => x.asn && !x.asn.ship && x.asn.side == 'att' && !x.cs.dead), c = g.as.c; D.destroyed(n, false); return {size: n.ship.size, d: g.as.c - c} });
		/* (the clock, 2026-12-26) the clock runs now, so the orbit has drifted a hair (a tenth of the way each game hour, assaults.js) since the
		   last push it is measured from: within a thousandth, where it was exact */
		ok('5. a ship of the attacker\'s lost moves the orbit to the defender', kill && Math.abs(kill.d + (/L/.test(kill.size) ? 0.06 : 0.02)) < 1e-3, kill);
		/* the hulls saved */
		const rec = await f.evaluate(async () => { const D = RiftDebug, g = D.game; D.asStep(0.02); g.saving = false; D.persist(); await new Promise(r => setTimeout(r, 1200)); const k = (await D.GAL.load()).world.assaults.find(x => x.id == g.as.a.id), e = k && k.log[k.log.length - 1]; return {e, n: k && k.log.length, h: g.as.h} });
		ok('6. the hulls are in the galaxy\'s record at a save, as one visit', rec.e && rec.e.k == 'o' && rec.n == 1 && Math.abs(rec.e.h[1] - rec.h[1]) < 0.06, rec);
		/* sunk from the ground */
		await go(6500, 1800, -5200);
		await f.evaluate(() => { const D = RiftDebug, S = D.game.as.S, d = S.def.map((v, i) => v - D.s.p[i]), l = Math.hypot(...d); D.s.q = RiftScene.lookRotation(d.map(v => v / l), S.up) });
		const sunk = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = g.as, n = D.asShip('def'); n.cs.hull = n.cs.hullMax * 0.01; V.G.pulses = [{side: 'att', t0: V.G.t - RiftOrbit.GND.climb + 0.01}]; D.asStep(0.02);
			const k = g.galaxy.world.assaults.find(x => x.id == V.a.id), e = g.P.warEvents.filter(x => x.id == 'ae-' + V.a.id); return {res: k.res, att: V.a.attacker, def: V.a.defender, e, flee: g.npcs.filter(x => x.asn && x.asn.side == 'def' && !x.cs.dead).every(x => x.ai.mode == 'flee'), sink: !!V.sink, said: g.msgs.map(m => m.text).filter(t => / has won the assault on /.test(t)).length} });
		ok('7. sunk from the ground: the assault is settled for the attacker, +30 war effort, its escorts scatter, and it goes down', sunk && sunk.res && sunk.res.how == 'sunk' && sunk.res.winner == sunk.att && sunk.res.sunk == sunk.def && sunk.e.length == 1 && sunk.e[0].effort == 30 && sunk.flee && sunk.sink && sunk.said == 1, sunk);
		if (SHOTS) { await until(() => RiftDebug.game.as.sink.age > 1.4, 9000); await shot('3-cascade'); await until(() => !RiftDebug.game.as.sink || RiftDebug.game.as.sink.age > 3.3, 9000); await shot('4-ring') }
		const wr = await until(() => { const g = RiftDebug.game; return g.wrecks.length && !g.as.sink ? {n: g.wrecks.length, id: g.wrecks[0].id, nav: RiftDebug.navList().includes(g.wrecks[0]), mesh: RiftDebug.meshIds().includes('wreck:' + g.wrecks[0].length)} : null }, 20000);
		ok('8. then its wreck is there: drawn, and a navigation target', wr && wr.n == 1 && wr.id == a.id && wr.nav && wr.mesh, wr); await shot('5-wreck');
		/* salvage: canisters work loose; one scooped is gone from the wreck */
		await f.evaluate(() => { const D = RiftDebug, g = D.game, w = g.wrecks[0]; D.s.p = w.pos.map((v, i) => v + w.rot.u[i] * 1400 - w.rot.f[i] * 1200); const d = w.pos.map((v, i) => v - D.s.p[i]), l = Math.hypot(...d); D.s.q = RiftScene.lookRotation(d.map(v => v / l), w.rot.u); g.nav = w; g.tgt = null });
		const cans = await until(() => { const g = RiftDebug.game, n = g.cans.filter(c => c.wreck); return n.length >= 4 ? {n: n.length, far: Math.max(...n.map(c => Math.hypot(...c.p.map((v, i) => v - g.wrecks[0].pos[i]))))} : null }, 20000); await shot('6-salvage');
		const got = await f.evaluate(async () => { const D = RiftDebug, g = D.game, w = g.wrecks[0]; g.hatch = true; g.P.cargo = {}; const c = g.cans.find(x => x.wreck); const s = D.s; s.v = c.v.slice(); const t0 = Date.now(); while (Date.now() - t0 < 6000 && !Object.keys(g.P.cargo).length) { c.p = RiftCanisters.hatchAt(s, RiftRender.basis(s.q).u.map(v => -v), RiftRender.basis(s.q).f.map(v => -v)); c.v = s.v.slice(); await new Promise(r => setTimeout(r, 30)) } return {cargo: g.P.cargo, left: RiftOrbit.wreckLeft(w.id, g.P.mined)} });
		ok('9. its cargo works loose near by, and what is scooped is gone from it', cans && cans.far < 2200 && got && Object.values(got.cargo)[0] >= 1 && got.left == 40 - Object.values(got.cargo).reduce((t, v) => t + v, 0), {cans, got});
		/* back later that season: no assault, the wreck still there, with what is left of it (where sinking the ship ended the system's fighting, the
		   war's graveyards lie there too: docs/plan-rifthelm-materials.md, Part 2, item 5; they are not counted here) */
		const back = await f.evaluate(() => { const D = RiftDebug, g = D.game, star = g.star; D.go(star); return {as: !!g.as, n: g.wrecks.filter(w => !w.gy).length, gy: g.wrecks.filter(w => w.gy).length, left: g.wrecks.length && RiftOrbit.wreckLeft(g.wrecks[0].id, g.P.mined), kept: g.galaxy.world.assaults.length} });
		ok('10. back in the system: the assault is over, its wreck lies there with what is left', !back.as && back.n == 1 && back.left < 40 && back.kept == 1, back);
		/* another, in low-power mode: fewer ships, the pulses still drawn */
		const low = await f.evaluate(() => { const D = RiftDebug, g = D.game, A = RiftAssaults; g.settings.graphics.power = 'on'; for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) { const star = RiftGalaxy.lookup(x.system, null); if (!star) continue; g.day = d; D.go(star); if (g.as) return {low: D.lowPower()} } return null });
		await go(-3000, 2500, -9000);
		const lw = await until(() => { const g = RiftDebug.game, n = g.npcs.filter(x => x.asn && !x.jumped).length; return n ? n : null }, 15000);
		await f.evaluate(() => { const V = RiftDebug.game.as; V.G.pulses.push({side: V.G.held || 'att', t0: V.G.t - 2}) });
		const lp = await until(() => RiftDebug.game.lampsShown.some(l => l.radius == 26), 6000); await shot('7-low');
		ok('11. low-power mode: 12 ships, the pulses still drawn', low && low.low && lw == 12 && lp, {low, lw, lp});
		/* the panel in another language, and on a phone's screen */
		await f.evaluate(() => { RiftDebug.game.settings.graphics.power = 'off'; RiftI18n.setLang('de') }); await sleep(500); await shot('8-german');
		ok('12. the panel\'s words in every language', await f.evaluate(() => RiftI18n.LANGS.filter(l => l[0] != 'en').every(([c]) => { RiftI18n.setLang(c); return ['ASSAULT', 'ORBIT', 'CANNON', 'Nobody', 'SHIELDS DOWN', 'LOST'].every(k => RiftI18n.T(k) != k || (c == 'de' && k == 'ORBIT')) })));
		await f.evaluate(() => RiftI18n.setLang('en'));
		const real = errs.filter(e => !/focus-without-user-activation/.test(e));
		ok('13. no errors', !real.length, real);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e)) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
