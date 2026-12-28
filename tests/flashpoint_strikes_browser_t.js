/* Rifthelm: Flashpoint 0.25.0's strikes and supply drops in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md, "The next items" entry 3; Part 5, item 6): in a battle under an assault's orbit the HUD shows the squad
   leader's calls and touch has their buttons; B calls an orbital strike on the ground the sights are on (its circle marked there,
   the lance's light falling, then the column of light and the blast), H a supply drop (the pod falling, standing open, taken from:
   ammunition and a shield charge); an enemy's strike on the player warns them; the sky out of reach is refused; a ship stripped
   in the record shows on the HUD; low quality draws it all; a battle outside any assault has none of it; no errors.
     node tests/flashpoint_strikes_browser_t.js [PORT] [SHOTS] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8957), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fps-'));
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
			RiftAssaults.push(W.assaults, W.warEvents, a, {side: c.side, by: 0.55, day: g.gal.day, who: 'pilot'});
			return {id: a.id, side: c.side, c: RiftAssaults.orbitFor(W.assaults.find(x => x.id == a.id), c.side, g.gal.day, W.warEvents)} });
		/* its battle, at midday under a clear sky (so the sky can be seen); the frames' items and lamps kept for the checks */
		const start = async (assault, low) => { await f.evaluate(([id, low]) => { const o = FpDebug.offers(), c = id ? o.find(x => x.assault == id && !x.mode && x.P) : o.find(x => x.free && !x.mode && x.P) || o.find(x => x.mode == 'tdm' && x.P); if (!c) throw new Error('no offer');
			c.W = {kind: 'clear', next: 'clear', at: 9999}; c.battleDay = RiftFpSky.when(c.P, c.day, 12); FpDebug.game.fs.graphics.quality = low ? 'low' : 'high'; window.FpBattle = null; FpDebug.battle(c, null) }, [assault, !!low]);
			f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3);
			await f.evaluate(low => { const R = FpBattle.R, fr0 = R.frame; R.frame = F => { const S = FpBattle.S, C = S.calls, q = C && C.strikes[0], H = (x, z) => RiftFpField.height(x, z); window.LASTF = {ids: F.items.map(i => i.id.replace(/:far$/, ''))   /* (fp-afar.js: far off, a lighter model) */, lamps: F.lamps.length,
					mark: q && !q.done ? F.lamps.filter(l => Math.abs(Math.hypot(l.pos[0] - q.x, l.pos[2] - q.z) - 12) < 0.2 && l.pos[1] < H(l.pos[0], l.pos[2]) + 1).length : 0,
					fall: q && !q.done ? F.lamps.filter(l => Math.hypot(l.pos[0] - q.x, l.pos[2] - q.z) < 0.1 && l.pos[1] > 30).length : 0,
					column: q && q.done ? F.lamps.filter(l => Math.hypot(l.pos[0] - q.x, l.pos[2] - q.z) < 0.1).length : 0,
					pods: C ? F.items.filter(i => i.id.replace(/:far$/, '') == 'pod' && C.drops.some(d => Math.hypot(i.pos[0] - d.x, i.pos[2] - d.z) < 0.1)).length : 0}; return fr0(F) };
				const cx = CanvasRenderingContext2D.prototype, ft = cx.fillText; window.TEXTS = new Set(); cx.fillText = function (s, ...r) { TEXTS.add(String(s)); return ft.call(this, s, ...r) };
				const B = FpBattle, me = B.me; B.cam.yaw = Math.atan2(-300 - me.x, -1400 - me.z); B.cam.pitch = 1.0 }, low);
			/* (headless Chromium draws in software, which is lite: high quality is put back for the full sky) */
			if (!low) await f.evaluate(() => { FpBattle.V.lite = false; window.LASTF = null }) };
		await start(o0 && o0.id);
		await until(() => window.LASTF && TEXTS.size > 5); await sleep(300);
		const hud = re => f.evaluate(src => [...TEXTS].filter(s => new RegExp(src).test(s)), re.source);
		const b1 = await f.evaluate(() => ({calls: !!FpBattle.S.calls, touch: [...document.querySelectorAll('#fpTouch button')].map(b => b.dataset.tb), c: FpBattle.S.orbit.c}));
		const h1 = await hud(/^(Orbital strike|Supply drop) (in \d+ s|ready)$/);
		ok('1. a battle under an assault\'s orbit: the HUD shows the leader\'s calls (how long to each), touch their two buttons', b1.calls && h1.some(s => /^Orbital strike in \d+ s$/.test(s)) && h1.some(s => /^Supply drop in \d+ s$/.test(s)) && b1.touch.includes('strike') && b1.touch.includes('drop'), {b1, h1});
		/* the strike ready; the sights on the ground 30 m ahead; B */
		const key = code => f.evaluate(async c => { dispatchEvent(new KeyboardEvent('keydown', {code: c})); await new Promise(r => setTimeout(r, 80)); dispatchEvent(new KeyboardEvent('keyup', {code: c})) }, code);
		const aimAt = d => f.evaluate(d => { const B = FpBattle, me = B.me; me.state = 'alive'; B.cam.fp = true; const tx = me.x, tz = me.z - d; B.cam.yaw = Math.PI; B.cam.pitch = -Math.atan2(1.6, d); for (const u of B.S.units) if (u.side == 'B') { u.x = u.x > 0 ? 110 : -110; u.z = -110 } }, d);
		await f.evaluate(() => { const S = FpBattle.S; S.calls.A.strike = 1; TEXTS.clear() }); await aimAt(30); await sleep(250); await key('KeyB');
		f = await until(() => FpBattle.S.calls.strikes.length > 0, 60);
		const q = await f.evaluate(() => { const S = FpBattle.S, q = S.calls.strikes[0], me = FpBattle.me; return q && {x: q.x, z: q.z, d: Math.hypot(q.x - me.x, q.z - me.z), side: q.side} });
		ok('2. B calls the strike on the ground the sights are on (about 30 m ahead), marked there', q && q.side == 'A' && q.d > 20 && q.d < 40, q);
		await sleep(700);
		const m1 = await f.evaluate(() => { const q = FpBattle.S.calls.strikes[0], L = window.LASTF; return {ring: L.mark, fall: L.fall} });
		ok('3. its circle marked on the ground in our colour (the 6 m core in red), the lance\'s light falling', m1.ring >= 20 && m1.fall >= 1, m1);
		await shot('1-marked');
		f = await until(() => FpBattle.S.events.some(e => e.type == 'orbstrike'), 60);
		await sleep(150); const m2 = await f.evaluate(() => window.LASTF.column);
		ok('4. 3 s later the lance lands: a column of light and the blast', m2 >= 8, m2);
		await shot('2-lance');
		/* the supply drop: H, then the pod taken from */
		await f.evaluate(() => { const S = FpBattle.S, me = FpBattle.me; S.calls.A.drop = 1; for (const w of Object.keys(me.ammo)) me.ammo[w].res = 0; me.sh = 0 }); await aimAt(12); await sleep(250); await key('KeyH');
		f = await until(() => FpBattle.S.calls.drops.length > 0, 60); await sleep(500);
		const d1 = await f.evaluate(() => ({pods: window.LASTF.pods, q: FpBattle.S.calls.drops[0] && {fall: FpBattle.S.calls.drops[0].fall}}));
		ok('5. H calls a supply drop there: the pod falling (4 s)', d1.q && d1.q.fall == 4 && d1.pods >= 1, d1);
		f = await until(() => FpBattle.S.calls.drops[0].landed, 80); await sleep(400); await shot('3-pod');
		await f.evaluate(() => { const q = FpBattle.S.calls.drops[0], me = FpBattle.me; me.x = q.x + 0.5; me.z = q.z; me.vx = me.vz = 0 });
		f = await until(() => FpBattle.S.events.some(e => e.type == 'resupply' && e.id == FpBattle.me.id), 40);
		const r1 = await f.evaluate(() => { const me = FpBattle.me; return {res: Object.keys(me.ammo).every(w => me.ammo[w].res == me.suit.w[w].reserve), sh: me.sh, radio: FpBattle.g.radio.map(r => r.text)} });
		ok('6. taken from: ammunition and a shield charge, said on the radio', r1.res && r1.sh > 0 && r1.radio.some(s => /^Resupplied/.test(s)), r1);
		/* an enemy's strike on the player: the warning */
		await f.evaluate(() => { const S = FpBattle.S, me = FpBattle.me, L = RiftFpStrike.leader(S, 'B'); L.x = me.x + 30; L.z = me.z; S.calls.B.strike = 1; S.calls.B.thought = S.t + 99; TEXTS.clear(); RiftFpStrike.call(S, 'B', 'strike', me.x + 2, me.z, L.id, S.api || RiftFpBattle.API) });
		await sleep(400); const w1 = await hud(/^Orbital strike! Get out of the circle: [\d.]+ s$/);
		ok('7. standing in an enemy\'s marked circle: the warning, with the seconds left', w1.length > 0, w1);
		await shot('4-warning');
		await f.evaluate(() => { const me = FpBattle.me; me.x += 40 });
		/* the sky is out of reach */
		await f.evaluate(() => { const S = FpBattle.S; S.calls.A.strike = 1; FpBattle.cam.pitch = 0.9; FpBattle.g.radio.length = 0 }); await sleep(200); await key('KeyB'); await sleep(300);
		const o1 = await f.evaluate(() => ({n: FpBattle.S.calls.A.n.strike, radio: FpBattle.g.radio.map(r => r.text)}));
		ok('8. aimed at the sky: refused (out of reach), the strike kept', o1.n == 1 && o1.radio.some(s => /^Out of range/.test(s)), o1);
		await f.evaluate(() => FpBattle.finish(true)).catch(() => {}); f = await until(() => !!document.getElementById('fpDone') || !!document.getElementById('fpContracts'));
		if (await f.evaluate(() => !!document.getElementById('fpDone'))) { await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')) }
		/* their ship stripped by pilots (the record's), at low quality */
		const o2 = await f.evaluate(() => { const o = FpDebug.offers(), g = FpDebug.game, W = g.gal.world, c = o.find(x => x.war && !x.mode && !x.free && x.P && !(x.assault && W.assaults.some(a => a.id == x.assault && a.res))); if (!c) return null;
			const a = c.assault ? W.assaults.find(x => x.id == c.assault) || RiftAssaults.open(W.assaults, W.warEvents, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day: Math.floor(g.gal.day)}, W.colonies || []) : RiftAssaults.open(W.assaults, W.warEvents, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day: Math.floor(g.gal.day)}, W.colonies || []);
			if (!a) return null; const foeIsAtt = c.side != a.attacker; RiftAssaults.inOrbit(W.assaults, W.warEvents, a, {day: g.gal.day, h: [0.9, 0.9], x: foeIsAtt ? [true, false] : [false, true]}); return a.id });
		await start(o2, true); await until(() => window.LASTF && TEXTS.size > 5); await sleep(400);
		const s1 = await f.evaluate(() => ({st: FpBattle.S.stripped, k: FpBattle.S.hitK, hud: [...TEXTS].filter(s => /shields are down/.test(s)), lite: FpBattle.V.lite}));
		ok('9. their ship stripped of its shields by pilots, as the record has it: 1/20 a pulse, said on the HUD', s1.st && s1.st.B && !s1.st.A && Math.abs(s1.k.B - 0.05) < 1e-12 && s1.hud.includes('Their ship\'s shields are down'), s1);
		await f.evaluate(() => { const S = FpBattle.S; S.calls.A.strike = 1 }); await aimAt(25); await sleep(250); await key('KeyB'); await sleep(900);
		const l1 = await f.evaluate(() => ({mark: window.LASTF.mark, lite: FpBattle.V.lite}));
		ok('10. low quality: the marked circle drawn with fewer lights', l1.lite && l1.mark >= 10 && l1.mark < m1.ring, {l1, was: m1.ring});
		await shot('5-lite');
		await f.evaluate(() => FpBattle.finish(true)).catch(() => {}); f = await until(() => !!document.getElementById('fpDone') || !!document.getElementById('fpContracts'));
		if (await f.evaluate(() => !!document.getElementById('fpDone'))) { await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')) }
		/* a battle outside any assault: none of it */
		await start(null); await until(() => window.LASTF && TEXTS.size > 5); await sleep(300);
		const n1 = await f.evaluate(() => ({calls: FpBattle.S.calls, touch: [...document.querySelectorAll('#fpTouch button')].map(b => b.dataset.tb), hud: [...TEXTS].filter(s => /^(Orbital strike|Supply drop)/.test(s))}));
		ok('11. a battle outside any assault: no calls, no buttons for them, nothing on the HUD', n1.calls === null && !n1.touch.includes('strike') && n1.hud.length == 0, n1);
		ok('12. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the run', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
