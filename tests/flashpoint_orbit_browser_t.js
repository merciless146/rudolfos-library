/* Rifthelm: Flashpoint 0.24.0's orbit overhead in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md,
   "The next items" entry 2; Part 5, item 9's first half): a battle in an assault starts from the control its record has; the two
   capital ships overhead with their escorts, the tracer fire and the fighters' trails, more on the side holding orbit, their
   shields shimmering; the HUD's orbit bar beside the hull; a landed pulse moving the control 0.02; low-power mode's silhouettes
   and no fighters; the battle's move back in the assault's record at its end; a battle outside any assault unchanged; no errors.
     node tests/flashpoint_orbit_browser_t.js [PORT] [SHOTS] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8955), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpo-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" allow="gamepad" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}else reply({})});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const pg = await br.newPage({viewport: {width: 1000, height: 620}});
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries, arg) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { Element.prototype.requestPointerLock = () => {} });
		const board = () => f.evaluate(() => [Math.floor(FpDebug.game.gal.day), FpDebug.offers().filter(c => c.P && c.mode != 'tour').map(c => [c.id, c.seed])]), before = await board();
		/* an assault under way at the first front offer's world, its orbit pushed the side's way (as pilots in orbit would) */
		const o0 = await f.evaluate(() => { const o = FpDebug.offers(), c = o.find(x => x.war && !x.mode && !x.free && x.P); if (!c) return null; const g = FpDebug.game, day = Math.floor(g.gal.day), W = g.gal.world;
			const a = RiftAssaults.open(W.assaults || (W.assaults = []), W.warEvents, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day}, W.colonies || []); if (!a) return null;
			RiftAssaults.push(W.assaults, W.warEvents, a, {side: c.side, by: 0.55, day: g.gal.day, who: 'pilot'});
			return {id: a.id, side: c.side, c: RiftAssaults.orbitFor(W.assaults.find(x => x.id == a.id), c.side, g.gal.day, W.warEvents)} });
		/* its battle, at midday under a clear sky (so the sky can be seen); the frames' items and lamps kept for the checks */
		const start = async (assault, low) => { await f.evaluate(([id, low]) => { const o = FpDebug.offers(), c = id ? o.find(x => x.assault == id && !x.mode && x.P) : o.find(x => x.free && !x.mode && x.P) || o.find(x => x.mode == 'tdm' && x.P); if (!c) throw new Error('no offer');
			c.W = {kind: 'clear', next: 'clear', at: 9999}; c.battleDay = RiftFpSky.when(c.P, c.day, 12); FpDebug.game.fs.graphics.quality = low ? 'low' : 'high'; window.FpBattle = null; FpDebug.battle(c, null) }, [assault, !!low]);
			f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3);
			await f.evaluate(low => { const R = FpBattle.R, fr0 = R.frame; R.frame = F => { window.LASTF = {ids: F.items.map(i => i.id.replace(/:far$/, ''))   /* (fp-afar.js: far off, a lighter model) */, sil: F.items.filter(i => i.lc && i.lc[0] == 0 && /^(carrier|escort)/.test(i.id)).length, lamps: F.lamps.length, sky: F.lamps.filter(l => l.sky && l.pos[1] > 1500).length}; return fr0(F) };
				const cx = CanvasRenderingContext2D.prototype, ft = cx.fillText; window.TEXTS = new Set(); cx.fillText = function (s, ...r) { TEXTS.add(String(s)); return ft.call(this, s, ...r) };
				const B = FpBattle, me = B.me; B.cam.yaw = Math.atan2(-300 - me.x, -1400 - me.z); B.cam.pitch = 1.0 }, low);
			/* (headless Chromium draws in software, which is lite: high quality is put back for the full sky) */
			if (!low) await f.evaluate(() => { FpBattle.V.lite = false; window.LASTF = null }) };
		await start(o0 && o0.id);
		await until(() => window.LASTF && TEXTS.size > 5); await sleep(300);
		const b1 = await f.evaluate(() => ({orbit: FpBattle.S.orbit && {c: FpBattle.S.orbit.c, c0: FpBattle.S.orbit.c0}, F: LASTF, hud: [...TEXTS].filter(s => /^Orbit/.test(s)), lite: FpBattle.V.lite}));
		ok('1. a battle in an assault starts from the control its record has (the side\'s way: held by our side)', !!o0 && b1.orbit && Math.abs(b1.orbit.c0 - o0.c) < 1e-9 && o0.c > 0.3, {o0, b1: b1.orbit});
		const nEsc = s => b1.F.ids.filter(i => i == 'escort' + s).length;
		ok('2. overhead: both capital ships, and more escorts on our side, which holds the orbit', b1.F.ids.includes('carrierA') && b1.F.ids.includes('carrierB') && nEsc('A') > nEsc('B') && nEsc('B') >= 1, {A: nEsc('A'), B: nEsc('B')});
		ok('3. the tracer fire, the fighters\' trails and the shields\' shimmer: many lights in the sky, far above the field', b1.F.sky > 60, b1.F);
		ok('4. the HUD: the orbit\'s bar beside the hull, saying it is ours', b1.hud.some(s => /^Orbit: ours \(\d+%\)$/.test(s)), b1.hud);
		await sleep(400); await shot('1-overhead');
		/* a pulse of ours lands: the control moves 0.02 our way */
		const m0 = await f.evaluate(() => { const S = FpBattle.S; S.ring.p = 1; S.ring.held = 'A'; S.ring.heldAt = S.t - 5; S.ring.lastShot = S.t - 19.95; S.ring.lastSide = 'A'; return {hits: S.orbit.hits.A, moved: S.orbit.moved} });
		f = await until(() => FpBattle.S.orbit.hits.A > 0, 200);
		const m1 = await f.evaluate(() => ({hits: FpBattle.S.orbit.hits.A, moved: FpBattle.S.orbit.moved}));
		ok('5. a pulse of ours lands on their ship: the orbit moves 0.02 our way', m0.hits == 0 && m1.hits >= 1 && Math.abs(m1.moved - 0.02 * m1.hits) < 1e-9, {m0, m1});
		/* the battle won: what it moved goes back into the assault's record */
		await f.evaluate(() => { const S = FpBattle.S; S.hull.B = 1e-6; S.ring.lastShot = S.t - 19.95; for (const u of S.units) if (u.side == 'B') u.x += u.x > 0 ? 40 : -40 });
		f = await until(() => !!document.getElementById('fpSlip'), 400);
		const rec = await f.evaluate(id => { const g = FpDebug.game, a = g.gal.world.assaults.find(x => x.id == id); return {orbit: a && a.orbit, merc: g.m.id} }, o0.id);
		const mine = (rec.orbit || []).filter(e => e.id.startsWith(String(rec.merc).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)));
		ok('6. the battle\'s move kept in the assault\'s record (assaults.js push), beside the pilots\'', mine.length == 1 && mine[0].by > 0.03 && rec.orbit.length == 2, rec);
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts'));
		/* (a contract takes two hours: the board of the same day, after it) */
		const after = await board(), was = new Map(before[1]), both = after[1].filter(c => was.has(c[0]));
		ok('6b. the same day\'s board, a battle later: its contracts are there still, and each is another battle, not the one fought again', after[0] == before[0] && both.length > 3 && both.every(c => c[1] != was.get(c[0])), {before, after});
		/* the assault was won there and then (their ship sunk), and that world has no other the same day: on to the next */
		await f.evaluate(() => { FpDebug.game.gal.day = Math.floor(FpDebug.game.gal.day) + 1 });
		/* low quality (as low-power mode and the software renderer): silhouettes, no fighters */
		const o2 = await f.evaluate(() => { const o = FpDebug.offers(), c = o.find(x => x.war && !x.mode && !x.free && x.P && !(x.assault && FpDebug.game.gal.world.assaults.some(a => a.id == x.assault && a.res))); if (!c) return null; const g = FpDebug.game, W = g.gal.world;
			if (c.assault) return c.assault; const a = RiftAssaults.open(W.assaults, W.warEvents, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day: Math.floor(g.gal.day)}, W.colonies || []); return a ? a.id : null });
		await start(o2, true); await until(() => window.LASTF && window.LASTF.ids.includes('carrierA'));
		await sleep(300);
		const b2 = await f.evaluate(() => ({o: !!FpBattle.S.orbit, F: LASTF, lite: FpBattle.V.lite, n: RiftFpOrbit.scene(FpBattle.S.orbit, FpBattle.S.t, RiftFpOrbit.layout(null, null), true)}));
		ok('7. low quality: the ships and escorts as silhouettes against the sky, no fighters, fewer lights', b2.lite && b2.F.sil >= 4 && b2.n.fighters.length == 0 && b2.F.sky < b1.F.sky, {sil: b2.F.sil, sky: b2.F.sky, was: b1.F.sky});
		await shot('2-lite');
		await f.evaluate(() => FpBattle.finish(true)).catch(() => {}); f = await until(() => !!document.getElementById('fpDone') || !!document.getElementById('fpContracts'));
		if (await f.evaluate(() => !!document.getElementById('fpDone'))) { await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')) }
		/* a battle outside any assault: no orbit, the carriers as before, no orbit bar */
		await start(null); await until(() => window.LASTF && TEXTS.size > 5); await sleep(300);
		const b3 = await f.evaluate(() => ({orbit: FpBattle.S.orbit, F: LASTF, hud: [...TEXTS].filter(s => /^Orbit/.test(s))}));
		ok('8. a battle outside any assault (a free system\'s, else a skirmish): no orbit simulated, no escorts, no orbit bar', b3.orbit === null && !b3.F.ids.some(i => /^escort/.test(i)) && b3.hud.length == 0, {o: b3.orbit, hud: b3.hud});
		await shot('3-plain');
		ok('9. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the run', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
