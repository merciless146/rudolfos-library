/* Rifthelm: Flashpoint 0.26.0's strafing runs and the ship going down in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md, "The next items" entry 4's first part; Part 5, items 6 and 7): in a battle under an assault's orbit
   held past +0.4 the HUD shows the strafing run and touch has its button; J calls one along the way the view faces (its line marked
   on the ground, an arrowhead at its far end), the fighter dives along it firing and an enemy on it is hit; an enemy's run over the
   player warns them; with the orbit not held enough the HUD says so and J is refused; a carrier sunk from the ground goes down
   overhead (Rifthelm's cascade, then the ring, the ship gone, its escorts scattering), the pay slip after it; a battle outside any
   assault sinks its carrier the same way; low quality draws fewer blasts; no errors.
     node tests/flashpoint_strafe_browser_t.js [PORT] [SHOTS] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8959), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpsf-'));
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
		/* an assault under way at the first front offer's world, its orbit pushed the side's way (as pilots in orbit would) */
		const o0 = await f.evaluate(() => { const o = FpDebug.offers(), c = o.find(x => x.war && !x.mode && !x.free && x.P); if (!c) return null; const g = FpDebug.game, day = Math.floor(g.gal.day), W = g.gal.world;
			const a = RiftAssaults.open(W.assaults || (W.assaults = []), W.warEvents, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day}, W.colonies || []); if (!a) return null;
			RiftAssaults.push(W.assaults, W.warEvents, a, {side: c.side, by: 0.8, day: g.gal.day, who: 'pilot'});
			return {id: a.id, side: c.side, c: RiftAssaults.orbitFor(W.assaults.find(x => x.id == a.id), c.side, g.gal.day, W.warEvents)} });
		/* its battle, at midday under a clear sky (so the sky can be seen); the frames' items and lamps kept for the checks */
		const start = async (assault, low) => { await f.evaluate(([id, low]) => { const o = FpDebug.offers(), c = id ? o.find(x => x.assault == id && !x.mode && x.P) : o.find(x => x.free && !x.mode && x.P) || o.find(x => x.mode == 'tdm' && x.P); if (!c) throw new Error('no offer');
			c.W = {kind: 'clear', next: 'clear', at: 9999}; c.battleDay = RiftFpSky.when(c.P, c.day, 12); FpDebug.game.fs.graphics.quality = low ? 'low' : 'high'; window.FpBattle = null; FpDebug.battle(c, null) }, [assault, !!low]);
			f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3);
			await f.evaluate(low => { const R = FpBattle.R, fr0 = R.frame; R.frame = F => { window.LASTF = {ids: F.items.map(i => i.id.replace(/:far$/, ''))   /* (fp-afar.js: far off, a lighter model) */, items: F.items.filter(i => /^(fighter|escort|carrier)/.test(i.id)).map(i => ({id: i.id, pos: i.pos})), lamps: F.lamps.map(l => l.pos)}; return fr0(F) };
				const cx = CanvasRenderingContext2D.prototype, ft = cx.fillText; window.TEXTS = new Set(); cx.fillText = function (s, ...r) { TEXTS.add(String(s)); return ft.call(this, s, ...r) };
				const B = FpBattle, me = B.me; B.cam.yaw = Math.atan2(-300 - me.x, -1400 - me.z); B.cam.pitch = 1.0 }, low);
			/* (headless Chromium draws in software, which is lite: high quality is put back for the full sky) */
			if (!low) await f.evaluate(() => { FpBattle.V.lite = false; window.LASTF = null }) };
		await start(o0 && o0.id);
		await until(() => window.LASTF && TEXTS.size > 5); await sleep(300);
		const hud = re => f.evaluate(src => [...TEXTS].filter(s => new RegExp(src).test(s)), re.source);
		const b1 = await f.evaluate(() => ({c: FpBattle.S.orbit.c, touch: [...document.querySelectorAll('#fpTouch button')].map(b => b.dataset.tb)}));
		const h1 = await hud(/^Strafing run (in \d+ s|ready)$/);
		ok('1. a battle under an assault\'s orbit held past +0.4: the HUD shows the strafing run (how long to it), touch its button', b1.c > 0.4 && h1.some(s => /^Strafing run in \d+ s$/.test(s)) && b1.touch.includes('strafe'), {b1, h1});
		const key = code => f.evaluate(async c => { dispatchEvent(new KeyboardEvent('keydown', {code: c})); await new Promise(r => setTimeout(r, 80)); dispatchEvent(new KeyboardEvent('keyup', {code: c})) }, code);
		const aimAt = d => f.evaluate(d => { const B = FpBattle, me = B.me; me.state = 'alive'; B.cam.fp = true; B.cam.yaw = Math.PI; B.cam.pitch = -Math.atan2(1.6, d); for (const u of B.S.units) if (u.side == 'B') { u.x = u.x > 0 ? 110 : -110; u.z = -110 } }, d);
		/* ready; the sights on the ground 30 m ahead (facing -z); an enemy put on the line, held there; J */
		await f.evaluate(() => { const S = FpBattle.S; S.calls.A.strafe = 1; S.calls.A.thought = S.calls.B.thought = 1e9; TEXTS.clear() }); await aimAt(30); await sleep(250);
		await f.evaluate(() => { const S = FpBattle.S, me = FpBattle.me, e = S.units.find(u => u.side == 'B' && u.bot); window.TGT = e.id; const hold = () => { if (!window.FpBattle) return; e.x = me.x; e.z = me.z - 38; e.vx = e.vz = 0; e.goal = null; e.goalAt = 1e9; requestAnimationFrame(hold) }; hold() });
		await key('KeyJ');
		f = await until(() => FpBattle.S.calls.runs.length > 0, 60);
		const q = await f.evaluate(() => { const S = FpBattle.S, q = S.calls.runs[0], me = FpBattle.me; return q && {d: Math.hypot(q.x - me.x, q.z - me.z), dx: q.dx, dz: q.dz, side: q.side} });
		ok('2. J calls a strafing run on the ground the sights are on (about 30 m ahead), along the way the view faces', q && q.side == 'A' && q.d > 20 && q.d < 40 && Math.abs(q.dx) < 1e-6 && Math.abs(q.dz + 1) < 1e-6, q);
		await sleep(600);
		const m1 = await f.evaluate(() => { const q = FpBattle.S.calls.runs[0], H = (x, z) => RiftFpField.height(x, z); return window.LASTF.lamps.filter(p => { const ex = p[0] - q.x, ez = p[2] - q.z, off = Math.abs(ex * q.dz - ez * q.dx), al = ex * q.dx + ez * q.dz; return off < 3.5 && Math.abs(al) < 21 && p[1] < H(p[0], p[2]) + 1 }).length });
		ok('3. its line marked on the ground in our colour, with an arrowhead at its far end', m1 >= 20, m1);
		await shot('1-marked');
		f = await until(() => FpBattle.S.events.some(e => e.type == 'strafe'), 60); await sleep(500);
		const p1 = await f.evaluate(() => { const L = window.LASTF, fg = L.items.find(i => i.id == 'fighterA'), q = FpBattle.S.calls.runs[0]; return {fg: fg && fg.pos, front: RiftFpStrike.front(q, FpBattle.S.t), qx: q.x, qz: q.z} });
		ok('4. 2 s on, the fighter dives along the line, low over it, firing', p1.fg && p1.fg[1] > 15 && p1.fg[1] < 140 && Math.abs(p1.fg[0] - p1.qx) < 2, p1);
		if (SHOTS) await f.evaluate(() => { const B = FpBattle, me = B.me, L = window.LASTF, fg = L.items.find(i => i.id == 'fighterA'); if (!fg) return; const dx = fg.pos[0] - me.x, dz = fg.pos[2] - me.z; B.cam.yaw = Math.atan2(dx, dz); B.cam.pitch = Math.atan2(fg.pos[1] - me.y - 1.6, Math.hypot(dx, dz)) - 0.12 });
		await sleep(150); await shot('2-pass');
		f = await until(() => FpBattle.S.calls.runs[0].done, 60);
		const t1 = await f.evaluate(() => { const e = FpBattle.S.units.find(u => u.id == TGT); return {hp: e.hp + e.sh, full: e.suit.hp + e.suit.sh, hit: FpBattle.S.events.filter(v => v.type == 'hit' && v.id == TGT && v.by == FpBattle.me.id).length} });
		ok('5. the enemy on the line hit by its fire, once, the hit ours (120, and whatever else found it)', t1.hit == 1 && t1.full - t1.hp >= 120 - 1e-6, t1);
		await f.evaluate(() => { window.TGT = null; const e = FpBattle.S.units.find(u => u.side == 'B' && u.bot); e.goalAt = 0 });
		/* an enemy's run over the player: the warning */
		await f.evaluate(() => { const S = FpBattle.S, me = FpBattle.me; S.orbit.c = -0.7; S.orbit.level = -0.7; const L = RiftFpStrike.leader(S, 'B'); L.x = me.x + 30; L.z = me.z; S.calls.B.strafe = 1; TEXTS.clear(); RiftFpStrike.call(S, 'B', 'strafe', me.x, me.z, L.id, RiftFpBattle.API, 0) });
		await sleep(400); const w1 = await hud(/^Strafing run! Get off the line$/), sb = await f.evaluate(() => FpBattle.S.calls.B.n.strafe);
		ok('6. on an enemy\'s marked line: the warning', sb == 1 && w1.length > 0, {sb, w1});
		await shot('3-warning');
		await f.evaluate(() => { const me = FpBattle.me; me.x += 30 }); await sleep(2500);
		/* the orbit not held enough: said on the HUD, J refused */
		await f.evaluate(() => { const S = FpBattle.S; S.orbit.c = 0.2; S.orbit.level = 0.2; S.calls.A.strafe = 1; TEXTS.clear(); FpBattle.g.radio.length = 0 }); await aimAt(25); await sleep(300); await key('KeyJ'); await sleep(300);
		const o1 = await f.evaluate(() => ({n: FpBattle.S.calls.A.n.strafe, radio: FpBattle.g.radio.map(r => r.text), hud: [...TEXTS].filter(s => /^Strafing run/.test(s))}));
		ok('7. with the orbit held less (0.2): the HUD says to hold more of it, and J is refused', o1.n == 1 && o1.hud.includes('Strafing run: hold more of the orbit') && o1.radio.some(s => /^No strafing run/.test(s)), o1);
		/* the enemy's carrier sunk: looking up at it */
		const sink = () => f.evaluate(() => { const S = FpBattle.S, B = FpBattle, me = B.me; S.hull.B = 0.001; S.ring.p = 1; S.ring.held = 'A'; S.ring.heldAt = S.t - 5; S.ring.lastShot = S.t - 19.9; S.ring.lastSide = 'A'; S.pulses.length = 0;
			for (const u of S.units) if (u.side == 'B') { u.x = 110; u.z = -110 } B.cam.fp = true; B.cam.yaw = Math.atan2(-300 - me.x, -1400 - me.z); B.cam.pitch = Math.atan2(2600, Math.hypot(-300 - me.x, -1400 - me.z)) });
		const near = (p, c, r) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < r;
		const look = () => f.evaluate(() => { const S = FpBattle.S, L = window.LASTF, c = S.orbit ? RiftFpOrbit.layout(null, null).B : [-300, 2600, -1400]; return {t: S.over ? S.t - S.over : -1, carrier: L.ids.includes('carrierB'), blasts: L.lamps.filter(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < 1400).length,
			esc: L.items.filter(i => i.id == 'escortB').map(i => Math.round(Math.hypot(i.pos[0] - c[0], i.pos[1] - c[1], i.pos[2] - c[2]))), slip: !!document.getElementById('fpSlip')} });
		await sink(); f = await until(() => FpBattle.S.over, 120); const e0 = await look(); await sleep(1300); const s1 = await look();
		ok('8. sunk from the ground: the battle over, the carrier going down in a cascade of blasts over its hull', e0.carrier && s1.t > 0.8 && s1.t < 2.6 && s1.carrier && s1.blasts >= 5, {e0, s1});
		await shot('4-cascade');
		await f.evaluate(() => new Promise(r => { const w = () => FpBattle.S.t - FpBattle.S.over > 3.4 ? r() : setTimeout(w, 50); w() })); const s2 = await look();
		ok('9. then the larger blast and its ring; the ship gone, its escorts scattered from it', !s2.carrier && s2.blasts >= 100 && s2.esc.length > 0 && Math.min(...s2.esc) > Math.max(...e0.esc.concat([0])) - 1, {s2, e0: e0.esc});
		await shot('5-ring');
		const s3 = await look(); await sleep(1500); const s4 = await look();
		f = await until(() => !!document.getElementById('fpSlip'), 120); const s5 = await f.evaluate(() => !!document.getElementById('fpSlip'));
		ok('10. the pay slip waits for it (not at 5 s, after 8)', !s3.slip && !s4.slip && s5, {s3: s3.t, s4: s4.t, s5});
		if (await f.evaluate(() => !!document.getElementById('fpDone'))) { await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')) }
		/* a battle outside any assault, at low quality: its carrier sinks the same way */
		await start(null, true); await until(() => window.LASTF && TEXTS.size > 5); await sleep(300);
		await sink(); f = await until(() => FpBattle.S.over, 120); await f.evaluate(() => new Promise(r => { const w = () => FpBattle.S.t - FpBattle.S.over > 3.4 ? r() : setTimeout(w, 50); w() })); const n1 = await look();
		const n0 = await f.evaluate(() => ({orbit: FpBattle.S.orbit, lite: FpBattle.V.lite, touch: [...document.querySelectorAll('#fpTouch button')].map(b => b.dataset.tb)}));
		ok('11. outside any assault (low quality): no strafing button; its carrier goes down the same way, fewer blasts drawn', !n0.orbit && n0.lite && !n0.touch.includes('strafe') && !n1.carrier && n1.blasts >= 40 && n1.blasts < s2.blasts, {n1, n0, was: s2.blasts});
		await shot('6-lite');
		ok('12. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the run', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
