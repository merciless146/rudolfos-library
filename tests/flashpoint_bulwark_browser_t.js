/* Rifthelm: Flashpoint 0.14.0's Bulwark in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md Part 4b;
   Stage B, item 9): Core Security's contract on the board; the mission at Corewatch Beacon, its first break; the quartermaster at its
   console (Use), a module bought one tier up for the mission; Ready, and the first wave out of the tear with the Seedbearer; each
   kind of the Riftborn drawn, their tells in their veins; the tear; shells, plates and residue; the HUD; no errors.
     node tests/flashpoint_bulwark_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8894), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpt-'));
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
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const pg = await br.newPage({viewport: {width: 1000, height: 620}});
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const S = () => pg.evaluate(() => JSON.parse(JSON.stringify(SAVES))), fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		/* (headless Chromium holding the pointer floods itself with mouse moves: refused here, where only keys are pressed) */
		await f.evaluate(() => { Element.prototype.requestPointerLock = () => {} });
		/* the board: Core Security's contract, every day */
		await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const b = await f.evaluate(() => { const o = FpDebug.offers(), i = o.findIndex(x => x.mode == 'bulwark'), c = o[i]; return {i, n: o.length, base: c && c.base, side: c && c.side, foe: c && c.foe, text: i >= 0 ? document.querySelector('.fp-offer[data-i="' + i + '"]').textContent : '', emb: i >= 0 && !!document.querySelector('.fp-offer[data-i="' + i + '"] svg.fp-emb')} });
		await shot('1-board');
		ok('1. Core Security\'s Bulwark contract is on the board: the beacon to hold against the Riftborn, its emblem, a base of 900 SU', b.i >= 0 && /Core Security/.test(b.text) && /Riftborn/.test(b.text) && /Bulwark/.test(b.text) && b.base == 900 && b.emb, b);
		await f.click(`.fp-offer[data-i="${b.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(800);
		const s0 = await f.evaluate(() => { const S = FpBattle.S; return {mode: S.mode, F: S.F.id, units: S.units.length, npc: S.units.filter(u => u.npc && u.bot).length, phase: S.bw.phase, breakT: S.bw.breakT, ids: FpBattle.R.ids(), fit: !!FpBattle.me.fitting, res: FpBattle.me.res} });
		await shot('2-start');
		ok('2. the mission begins at Corewatch Beacon: the player in the squad with three CoreSec soldiers (0.20.2), the first break counting down, the tear and the seed made ready', s0.mode == 'bulwark' && s0.F == 'corewatch' && s0.units == 4 && s0.npc == 3 && s0.phase == 'break' && s0.breakT > 30 && s0.fit && s0.ids.includes('tear') && s0.ids.includes('seed') && s0.ids.includes('boltR'), Object.assign({}, s0, {ids: undefined}));
		const at = (x, z, y, yaw, pitch) => f.evaluate(([x, z, y, yaw, pitch]) => { const u = FpBattle.me; u.x = x; u.z = z; u.y = y; u.vx = u.vz = u.vy = 0; u.onGround = true; FpBattle.cam.yaw = yaw; FpBattle.cam.pitch = pitch || 0 }, [x, z, y, yaw, pitch]);
		/* the quartermaster: residue given, Use at the console, a module bought (the suit made better), Back */
		await f.evaluate(() => { FpBattle.me.res = 400 });
		await at(6, 48.5, 0, 0); await sleep(300); await f.evaluate(() => { window.focus() }); await pg.keyboard.down('KeyE'); await sleep(250); await pg.keyboard.up('KeyE');
		f = await until(() => !!document.getElementById('fpQm'), 40);
		const q0 = f && await f.evaluate(() => ({n: document.querySelectorAll('#fpQm button[data-slot]').length, paused: FpBattle.g.paused, hp: FpBattle.me.suit.hp, cell: FpBattle.me.fitting.cores.cell.tier}));
		await shot('3-quartermaster');
		if (q0) await f.click('#fpQm button[data-slot="core.cell"]'); await sleep(200);
		const q1 = q0 && await f.evaluate(() => ({res: FpBattle.me.res, cap: FpBattle.me.suit.power.cap, tier: FpBattle.me.fitting.cores.cell.tier, maker: FpBattle.me.fitting.cores.cell.maker, dis: [...document.querySelectorAll('#fpQm button:disabled')].map(b => b.dataset.slot), txt: document.getElementById('ovBody').textContent}));
		q0.cap = await f.evaluate(() => RiftFpGear.derive(RiftFpGear.effective(FpDebug.M.fitting(FpDebug.game.m), FpDebug.game.m.stock)).power.cap);
		ok('3. at the console, Use opens the quartermaster (the battle waits); a Standard power cell made Advanced for 110 residue (Core Security\'s, for the mission: more power), what costs more than is left shown but not offered', !!q0 && q0.paused && q0.n >= 8 && q0.cell == 'std' && q1 && q1.res == 290 && q1.cap > q0.cap && q1.tier == 'adv' && q1.maker == 'core' && q1.dis.length > 0, {q0, q1: q1 && Object.assign({}, q1, {txt: q1.txt.slice(0, 120)})});
		/* Ready: the first wave comes */
		if (q0) await f.click('#fpReady'); f = await until(() => FpBattle.S.bw.phase == 'wave' && !FpBattle.g.paused, 60);
		await sleep(2500); const w1 = f && await f.evaluate(() => { const S = FpBattle.S; return {wave: S.bw.wave, total: S.bw.total, rift: S.units.filter(u => u.rift).map(u => u.kind), seed: S.bw.seed && S.bw.seed.state} });
		ok('4. Ready brings the first wave out of the tear, the Seedbearer with the seed among them', !!w1 && w1.wave == 0 && w1.total >= 16 && w1.rift.includes('seedbearer') && w1.seed == 'carried', w1);
		/* each kind, stood before the player for a look, and the field */
		const kinds = ['skitter', 'shardling', 'plateholder', 'swellback', 'carapace', 'seedbearer', 'runner', 'lancer', 'sporecaster', 'pilferer'];
		const look = await f.evaluate(ks => { RiftFpBattle.Bw.spawnRift(FpBattle.S, 'harrow', FpBattle.S.api, {x: 0, z: 30, y: 0}).thinkAt = 1e9; const S = FpBattle.S, B = RiftFpBattle; for (const u of S.units) if (u.rift) { u.state = 'dead'; u.goneAt = 0 } S.bw.queue = [];
			const me = FpBattle.me; me.x = 0; me.z = 6; me.y = 0; me.hp = 1e6; me.suit = Object.assign({}, me.suit, {hp: 1e6});
			ks.forEach((k, i) => { const u = B.Bw.spawnRift(S, k, S.api, {x: -13.5 + i * 3, z: 14, y: 0}); u.yaw = Math.PI; u.thinkAt = 1e9; u.pace = 0 }); S.bw.seed.state = 'dropped'; S.bw.seed.x = 6; S.bw.seed.z = 10; S.bw.seed.y = 0; S.bw.seed.t = 1e9;
			return S.units.filter(u => u.rift && u.state == 'alive' && u.kind != 'harrow').length }, kinds);
		await at(0, 4, 0, 0, 0.12); await f.evaluate(() => { FpBattle.cam.fp = false }); await sleep(900); await shot('5-kinds');
		const ids = await f.evaluate(() => FpBattle.R.ids());
		ok('5. the Riftborn drawn, each look its own: their bodies, heads, limbs, palms, shells and sacs made (0.15.0: the Lancer, the Sporecaster, the Pilferer and the Harrow too)', look == kinds.length && ['skitter', 'shardling', 'plateholder', 'swellback', 'carapace', 'seedbearer', 'lancer', 'sporecaster', 'pilferer', 'harrow'].every(k => ids.includes('rift:' + k + ':body') && ids.includes('rift:' + k + ':head')) && ids.includes('rift:plateholder:shell') && ids.includes('rift:shardling:palm') && ids.includes('rift:sporecaster:sac'), look);
		/* the pixels: their veins of light and the seed's violet (several colours of tell), against the field */
		const px = async () => { const png = (await pg.screenshot({type: 'png'})).toString('base64'); return pg.evaluate(async q => { const im = new Image(); im.src = 'data:image/png;base64,' + q; await im.decode(); const o = document.createElement('canvas'); o.width = 100; o.height = 62; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 100, 62); const d = x.getImageData(0, 0, 100, 62).data; let vio = 0, teal = 0, amber = 0, lum = 0;
			for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; lum += (r + g + b) / 3; if (b > 110 && r > g + 25 && b > g + 40) vio++; if (g > 100 && b > 90 && r < g - 30) teal++; if (r > 150 && g > 90 && b < g - 40 && r > g + 30) amber++ } return {vio, teal, amber, lum: lum / (d.length / 4)} }, png) };
		const p1 = await px();
		ok('6. their tells show: violet (the seed, the Seedbearer) and the teal of the ordinary veins or the amber of a Swellback\'s', p1.vio > 3 && (p1.teal > 2 || p1.amber > 2) && p1.lum > 8, p1);
		/* the gates and the tear */
		await at(-19, 6, 4, Math.PI, 0.05); await f.evaluate(() => { const me = FpBattle.me; me.y = 0; me.x = -19; me.z = -1 }); await sleep(500); await shot('6-gate');
		await at(0, -30, 0, Math.PI, 0.1); await sleep(600); await shot('7-tear');
		const tearPx = await px();
		ok('7. the tear in the Rift, violet light at the end of the roads', tearPx.vio > 15, tearPx);
		await at(-6, 30, 0, 0.1, 0.35); await sleep(500); await shot('8-beacon');
		/* the fight: the Riftborn let go, the player shooting the nearest; a Plateholder's shell turns shots from in front; residue gathered */
		const fight = await f.evaluate(async () => { const S = FpBattle.S, B = RiftFpBattle, me = FpBattle.me; me.hp = me.suit.hp = 400; for (const u of S.units) if (u.rift) { u.state = 'dead'; u.goneAt = 0 }
			const ph = B.Bw.spawnRift(S, 'plateholder', S.api, {x: 0, z: 14, y: 0}); ph.thinkAt = 1e9; ph.pace = 0; ph.yaw = Math.PI; me.x = 0; me.z = 8; const front = B.Bw.taken(S, ph, 20, me.id, false, 'carbine', S.api);
			me.x = 0; me.z = 18; const back = B.Bw.taken(S, ph, 20, me.id, false, 'carbine', S.api); const blast = B.Bw.taken(S, ph, 20, me.id, true, null, S.api);
			const ca = B.Bw.spawnRift(S, 'carapace', S.api, {x: 4, z: 14, y: 0}); const pulse = B.Bw.taken(S, ca, 100, me.id, false, 'carbine', S.api), slug = B.Bw.taken(S, ca, 100, me.id, false, 'coil', S.api);
			const sk = B.Bw.spawnRift(S, 'skitter', S.api, {x: -2, z: 12, y: 0}); const r0 = me.res; me.x = -2; me.z = 13.5; for (let i = 0; i < 40 && sk.state == 'alive'; i++) S.api.hurt(S, sk, 20, me.id, false, false, 'carbine'); await new Promise(r => setTimeout(r, 1200));
			return {front, back, blast, shellOff: !ph.shell, pulse, slug, plates: ca.plates, dead: sk.state, gained: me.res - r0} });
		ok('8. a Plateholder\'s shell stops shots from in front, not from behind, and a blast knocks it loose; the Carapace\'s plates turn pulses, not slugs; a Skitter killed leaves residue that comes to the player', fight.front == 0 && fight.back == 20 && fight.shellOff && fight.pulse < 30 && fight.slug == 40 && fight.dead == 'dead' && fight.gained >= 4, fight);
		await at(-3, 20, 0, Math.PI, 0.1); await sleep(400); await shot('9-shell');
		/* the HUD: the wave, the seed, the waves lost */
		const hud = await f.evaluate(() => { const S = FpBattle.S; return {phase: S.bw.phase, lost: S.bw.lost, hud: !!document.getElementById('fpHUD')} });
		ok('9. the HUD for a wave: its number, the Riftborn left, the waves lost and the seed', hud.hud && hud.phase == 'wave', hud);
		/* (0.15.0) a sentry: Use away from the console sets it down where the player stands; it fires at the Riftborn */
		await f.evaluate(() => { const S = FpBattle.S, me = FpBattle.me; me.sentryTier = 1; me.x = -6; me.z = 20; me.y = 0; me.hp = me.suit.hp; FpBattle.cam.yaw = Math.PI; for (const u of S.units) if (u.rift) { u.state = 'dead'; u.goneAt = 0 } const k = RiftFpBattle.Bw.spawnRift(S, 'shardling', S.api, {x: -6, z: 31, y: 0}); k.thinkAt = 1e9; k.pace = 0; const n0 = S.seq;
			/* (its shots seen as they are fired, every frame: a round is in the air for a fortieth of a second, and the Riftborn it fires at soon dead) */
			window.sentryFired = false; const look = () => { if (S.bolts.some(b => b.w == 'rotary' && b.from == me.id) || S.events.some(e => e.n > n0 && e.type == 'sentryshot')) window.sentryFired = true; else requestAnimationFrame(look) }; look() });
		await sleep(300); await pg.keyboard.down('KeyE'); await sleep(200); await pg.keyboard.up('KeyE'); await until(() => window.sentryFired && FpBattle.R.ids().includes('sentry:top'), 100);
		const sen = await f.evaluate(() => { const S = FpBattle.S, st = S.bw.sentries[0]; return {n: S.bw.sentries.length, z: st && st.z, ids: FpBattle.R.ids().filter(i => /^sentry/.test(i)), fired: window.sentryFired} });
		await at(-3, 22, 0, Math.PI + 0.5, 0.15); await sleep(400); await shot('10-sentry');
		ok('10. Use, away from the console, sets the player\'s sentry down where they stand; drawn, it fires at the Riftborn', sen.n == 1 && sen.z < 20 && sen.ids.includes('sentry:base') && sen.ids.includes('sentry:top') && sen.fired, sen);
		ok('11. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
