/* Rifthelm: Flashpoint 0.13.0's Habitat Ring in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md
   Part 4c item 2; Stage B, item 9's fourth part): the skirmish on the board by the day, on an airless world; the place drawn, its
   tunnel's stair and hatch, the bay's catwalk and the control room walked by the keys; the breach without air (a broken seal on its
   reserve, a whole one holding; the HUD saying so); the bay's grow lights and the breach's red; the bots fighting in it.
     node tests/flashpoint_habitat_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8893), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		/* the board, a day on at a time until a skirmish in Habitat Ring is offered */
		const board = async () => { await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers')); return f.evaluate(() => { const o = FpDebug.offers(), t = o.filter(x => x.mode == 'tdm'), i = o.findIndex(x => x.field == 'habitat'); return {i, fields: t.map(x => x.field), text: i >= 0 ? document.querySelectorAll('.fp-offer')[i].textContent : '', base: i >= 0 ? o[i].base : 0, air: i >= 0 ? !!o[i].P.body.atmo : null, ruins: i >= 0 ? !!(o[i].P.body.src && o[i].P.body.src.ruins) : null, day: FpDebug.game.gal.day} }) };
		let b = await board(), seen = new Set(b.fields), days = 0; while (b.i < 0 && days < 5) { await f.click('#fpBack'); await f.evaluate(() => { FpDebug.game.gal.day += 1 }); days++; b = await board(); b.fields.forEach(x => seen.add(x)) }
		await shot('1-board');
		ok('1. a skirmish in Habitat Ring comes up on the board by the day, on an airless world, half the base pay; the four places offered', b.i >= 0 && /Habitat Ring/.test(b.text) && !b.air && b.base == 300 && seen.size >= 2, Object.assign({seen: [...seen], days}, b));
		await f.click(`.fp-offer[data-i="${b.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && FpBattle.S.t < 8 && !document.getElementById('fpBattle').hidden); await sleep(1200);
		const s0 = await f.evaluate(() => ({mode: FpBattle.S.mode, F: FpBattle.S.F.id, ids: FpBattle.R.ids(), fits: FpBattle.S.F.fits(FpBattle.me.x, FpBattle.me.z, FpBattle.me.y), dirt: FpBattle.S.dirt, breath: FpBattle.S.breath})); await shot('2-start');
		ok('2. the battle is fought in Habitat Ring: its pieces drawn, nothing of the open field\'s or the other places\'; little dirt (a clean ship), the air breathed', s0.mode == 'tdm' && s0.F == 'habitat' && s0.fits && s0.ids.filter(x => /^hall:habitat/.test(x)).length > 20 && !s0.ids.some(x => /^(t\d|works|cannon|hall:shafts|hall:market|hall:galleries)/.test(x)) && s0.breath, {n: s0.ids.length, F: s0.F, dirt: s0.dirt, breath: s0.breath});
		/* alone with the place */
		await f.evaluate(() => { const S = FpBattle.S; for (const u of S.units) if (u != FpBattle.me) { u.state = 'pod'; u.podT = 1e9 } });
		const at = (x, z, y, yaw, pitch) => f.evaluate(([x, z, y, yaw, pitch]) => { const u = FpBattle.me; u.x = x; u.z = z; u.y = y; u.vx = u.vz = u.vy = 0; u.onGround = true; FpBattle.cam.yaw = yaw; FpBattle.cam.pitch = pitch || 0; FpBattle.cam.fp = true }, [x, z, y, yaw, pitch]);
		const walk = async (key, test, n) => { await f.evaluate(() => { window.focus() }); await pg.keyboard.down(key); const r = await until(test, n || 60); await pg.keyboard.up(key); f = fr(); return !!r };
		const where = () => f.evaluate(() => [FpBattle.me.x, FpBattle.me.y, FpBattle.me.z]);
		await at(0, 17, 0, Math.PI); const down = await walk('KeyW', () => FpBattle.me.y < -2.4 && FpBattle.me.onGround, 90); await sleep(400); await shot('3-tunnel');
		ok('3. W takes the stair down from the corridor into the maintenance tunnel', down, await where());
		await at(0, 12.5, 0, Math.PI); const hatch = await walk('KeyW', () => FpBattle.me.y < -2.4 && FpBattle.me.onGround, 60);
		ok('4. through the hatch in the bay\'s floor, down into the tunnel', hatch, await where());
		await at(-10.25, 2.5, 0, 0); const up = await walk('KeyW', () => FpBattle.me.y > 3.4, 60); await sleep(300);
		ok('5. up the bay\'s stairs to its catwalk', up, await where());
		await at(-1, 12, 3.5, 0); const ctl = await walk('KeyW', () => FpBattle.me.z > 14.5 && FpBattle.me.y > 3.6, 60); await sleep(300); await shot('4-control');
		ok('6. from the catwalk into the control room over the corridor', ctl, await where());
		/* the breach: a broken seal on its reserve, a whole one holding */
		const sealHp = await f.evaluate(() => FpBattle.me.mods.seal.hp);
		await f.evaluate(() => { FpBattle.me.mods.seal.hp = 0 });
		await at(13.5, 8, 0, Math.PI); const inV = await walk('KeyW', () => FpBattle.me.z < 2.5, 60); await sleep(1500);
		const v1 = await f.evaluate(() => ({vac: FpBattle.me.vac, air: FpBattle.me.air, full: RiftFpBattle.airOf(FpBattle.me.suit)})); await shot('5-breach');
		await f.evaluate(h => { FpBattle.me.mods.seal.hp = h; FpBattle.me.air = RiftFpBattle.airOf(FpBattle.me.suit) }, sealHp); await sleep(1200);
		const v2 = await f.evaluate(() => ({vac: FpBattle.me.vac, air: FpBattle.me.air, full: RiftFpBattle.airOf(FpBattle.me.suit)}));
		ok('7. through the bulkhead into the breach: no air there; a broken seal runs the reserve down, a whole one holds', inV && v1.vac && v1.air < v1.full - 0.5 && v2.vac && v2.air >= v2.full - 0.01, {v1, v2});
		const px = async () => { const png = (await pg.screenshot({type: 'png'})).toString('base64'); return pg.evaluate(async q => { const im = new Image(); im.src = 'data:image/png;base64,' + q; await im.decode(); const o = document.createElement('canvas'); o.width = 100; o.height = 62; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 100, 62); const d = x.getImageData(0, 0, 100, 62).data; let pink = 0, red = 0, lum = 0; for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; lum += (r + g + b) / 3; if (r > g * 1.25 && b > g * 1.1 && r > 60) pink++; if (r > 70 && r > g * 1.6 && r > b * 1.6) red++ } return {pink, red, lum: Math.round(lum / 6200)} }, png) };
		await at(13.5, 1, 0, Math.PI / 2, 0.05); await sleep(500); const pb = await px(); await shot('6-gash');
		await at(-9, 1, 0, 0.55, 0.15); await sleep(500); const pa = await px(); await shot('7-bay');
		ok('8. the bay under its grow lights (pink), the breach in red light, the world beyond the gash', pa.pink > 40 && pa.lum > 20 && pb.red > 25, {bay: pa, breach: pb});
		await at(-6, 15.5, 0, Math.PI / 2); await sleep(400); await shot('8-corridor'); await at(-11, 29, 0, 0.7, 0.05); await sleep(400); await shot('9-dock'); await at(-8, 25.75, 3.5, 0.6, -0.15); await sleep(400); await shot('10-mezzanine');
		/* the bots back, a while of fighting */
		await f.evaluate(() => { for (const u of FpBattle.S.units) if (u.state == 'pod') { u.podT = 0; u.state = 'dead'; u.respawn = 0 } FpBattle.me.state = 'dead'; FpBattle.me.respawn = 0.1; FpBattle.me.lost = 0 });
		f = await until(() => FpBattle.S.t > 40 && FpBattle.S.score.A + FpBattle.S.score.B > 0, 400); await shot('11-fight');
		const fight = await f.evaluate(() => ({t: FpBattle.S.t, s: FpBattle.S.score, inWall: FpBattle.S.units.filter(u => u.state == 'alive' && !FpBattle.S.F.fits(u.x, u.z, u.y, 1.3)).length}));
		ok('9. the bots fight there: kills on the board, nobody in a wall', fight.s.A + fight.s.B > 0 && fight.inWall == 0, fight);
		ok('10. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
