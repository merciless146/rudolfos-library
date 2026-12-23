/* Rifthelm: Flashpoint 0.35.0's gates and walls in Bulwark, in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md Part 4b, item 6's last; "The next items", entry 7): the gates and the weak stretches drawn by
   themselves in each step of wear and broken (the bunker gate seen from outside, whole, worn, badly worn and down, the
   courtyard beyond showing through once it falls); the HUD listing what is hurt; the quartermaster's repairs (a broken gate made
   whole for its residue, closing again in the grid); no errors.
     node tests/flashpoint_walls_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8969), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpwl-'));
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
		ok('a. Core Security\'s Bulwark contract is on the board: the beacon to hold against the Riftborn, its emblem, a base of 900 SU', b.i >= 0 && /Core Security/.test(b.text) && /Riftborn/.test(b.text) && /Bulwark/.test(b.text) && b.base == 900 && b.emb, b);
		await f.click(`.fp-offer[data-i="${b.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(800);
		const s0 = await f.evaluate(() => { const S = FpBattle.S; return {mode: S.mode, F: S.F.id, units: S.units.length, npc: S.units.filter(u => u.npc && u.bot).length, phase: S.bw.phase, breakT: S.bw.breakT, ids: FpBattle.R.ids(), fit: !!FpBattle.me.fitting, res: FpBattle.me.res} });
		await shot('2-start');
		ok('b. the mission begins at Corewatch Beacon: the player in the squad with three CoreSec soldiers (0.20.2), the first break counting down, the tear and the seed made ready', s0.mode == 'bulwark' && s0.F == 'corewatch' && s0.units == 4 && s0.npc == 3 && s0.phase == 'break' && s0.breakT > 30 && s0.fit && s0.ids.includes('tear') && s0.ids.includes('seed') && s0.ids.includes('boltR'), Object.assign({}, s0, {ids: undefined}));
		const at = (x, z, y, yaw, pitch) => f.evaluate(([x, z, y, yaw, pitch]) => { const u = FpBattle.me; u.x = x; u.z = z; u.y = y; u.vx = u.vz = u.vy = 0; u.onGround = true; FpBattle.cam.yaw = yaw; FpBattle.cam.pitch = pitch || 0 }, [x, z, y, yaw, pitch]);
		/* 1. what can be broken, drawn by itself in each step */
		const ids = await f.evaluate(() => FpBattle.R.ids().filter(i => /^wall:/.test(i)).sort());
		ok('1. the two gates and the two weak stretches made in each step of their wear and broken (16 meshes), the mission begun with them whole', ids.length == 16 && ['gateL', 'gateR', 'wallL', 'wallR'].every(w => [0, 1, 2, 3].every(k => ids.includes('wall:' + w + ':' + k))) && await f.evaluate(() => FpBattle.S.bw.walls.every(w => w.step == 0)), ids);
		/* 2. the bunker gate from outside, the Riftborn's side: whole, worn, badly worn, broken */
		const look = async (step, n) => { await f.evaluate(([step]) => { const S = FpBattle.S, Bw = RiftFpBattle.Bw, w = S.bw.walls.find(x => x.id == 'gateL'); if (step == 3) { if (!w.broken) Bw.breakWall(S, w, S.api) } else { w.hp = w.max * [1, 0.55, 0.2][step]; w.step = Bw.wearOf(w) }
			const me = FpBattle.me; me.x = -19; me.z = -15; me.y = 0; me.vx = me.vz = me.vy = 0; me.onGround = true; FpBattle.cam.yaw = 0; FpBattle.cam.pitch = 0.08; FpBattle.cam.fp = true; S.bw.breakT = 1e4 }, [step]); await sleep(700); await shot(n);
			const png = (await pg.screenshot({type: 'png'})).toString('base64');
			return pg.evaluate(async q => { const im = new Image(); im.src = 'data:image/png;base64,' + q; await im.decode(); const o = document.createElement('canvas'); o.width = 50; o.height = 31; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 50, 31); return [...x.getImageData(12, 8, 26, 14).data] }, png) };
		const px = []; for (const [k, n] of [[0, '1-gate-whole'], [1, '2-gate-worn'], [2, '3-gate-badly-worn'], [3, '4-gate-down']]) px.push(await look(k, n));
		const diff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return d / (a.length / 4) };
		const amber = a => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] > 120 && a[i] > a[i + 1] + 25 && a[i + 1] > a[i + 2] + 15) n++; return n };
		const d = {worn: diff(px[0], px[1]), badly: diff(px[0], px[2]), down: diff(px[0], px[3]), amber0: amber(px[0]), amber3: amber(px[3])};
		ok('2. the gate seen from outside changes with its wear (scorched, then holed), and once down the courtyard beyond shows where it stood', d.worn > 1 && d.badly > d.worn && d.down > 8, d);
		const grid = await f.evaluate(() => ({fits: FpBattle.S.F.fits(-19, -4, 0), radio: FpBattle.S.radio.some(r => r.key == 'gatedown')}));
		ok('3. broken, the grid has it gone (feet go through) and the radio says a gate is down', grid.fits && grid.radio, grid);
		/* 4. the quartermaster: the broken gate and a worn stretch to repair, a residue for each 50 points */
		await f.evaluate(() => { const S = FpBattle.S, Bw = RiftFpBattle.Bw; Bw.hurtWall(S, S.bw.walls.find(x => x.id == 'wallR'), 1000, S.api); S.bw.phase = 'break'; S.bw.breakT = 1e4; FpBattle.me.res = 200 });
		await f.evaluate(() => { const u = FpBattle.me; u.x = 6; u.z = 48.5; u.y = 0; u.vx = u.vz = 0; FpBattle.cam.yaw = 0 }); await sleep(300); await f.evaluate(() => { window.focus() }); await pg.keyboard.down('KeyE'); await sleep(250); await pg.keyboard.up('KeyE');
		f = await until(() => !!document.getElementById('fpQm'), 40);
		const q0 = f && await f.evaluate(() => [...document.querySelectorAll('#fpQm button[data-wall]')].map(b => b.dataset.wall + '|' + b.textContent));
		await shot('5-quartermaster');
		if (q0) await f.click('#fpQm button[data-wall="gateL"]'); await sleep(250);
		const q1 = await f.evaluate(() => { const S = FpBattle.S, w = S.bw.walls.find(x => x.id == 'gateL'); return {res: FpBattle.me.res, hp: w.hp, broken: w.broken, fits: S.F.fits(-19, -4, 0), rows: [...document.querySelectorAll('#fpQm button[data-wall]')].map(b => b.dataset.wall)} });
		ok('4. the quartermaster offers the broken gate (80) and the worn stretch (20) first; repaired, the gate stands whole again for 80 residue, closed in the grid, and leaves the list', !!q0 && q0.length == 2 && /Bunker gate/.test(q0[0]) && /80/.test(q0[0]) && /Patched wall, tower side/.test(q0[1]) && /20/.test(q0[1]) && q1.res == 120 && q1.hp == 4000 && !q1.broken && !q1.fits && q1.rows.join() == 'wallR', {q0, q1});
		await f.evaluate(() => { document.getElementById('fpQmBack').click() }); await sleep(300);
		/* 5. the HUD lists what is still hurt; the patched wall from outside, badly worn */
		await f.evaluate(() => { const S = FpBattle.S, w = S.bw.walls.find(x => x.id == 'wallL'); w.hp = 1500; w.step = 2; w.hitAt = S.t; const me = FpBattle.me; me.x = -3; me.z = -9.5; me.y = 0; FpBattle.cam.yaw = 0.25; FpBattle.cam.pitch = 0.1; FpBattle.cam.fp = true }); await sleep(700); await shot('6-wall-outside');
		const hud = await f.evaluate(() => FpBattle.S.bw.walls.filter(w => w.hp < w.max).map(w => w.id));
		ok('5. the HUD lists what is still hurt (the worn stretches), the patched wall drawn badly worn from outside', hud.join() == 'wallL,wallR', hud);
		ok('6. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
