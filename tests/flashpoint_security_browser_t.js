/* Rifthelm: Flashpoint 0.20.0's security contracts (docs/plan-flashpoint.md Part 2d item 1, the owner's choices of 2026-12-19),
   in Chromium (Playwright) as the Rudolf OS desktop opens it: a colony with a port on its ground, on a day raids.js has it
   raided, offers its defence on the board, paid from its treasury; the battle at its port (the raiders in waves, the stockpile);
   held, the defence recorded and paid; lost, recorded and the port's stock looted; the treasury holding the pay; no errors.
     node tests/flashpoint_security_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8904), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { Element.prototype.requestPointerLock = () => {} });
		const COL = {"id": "-3,0,23/#0", "owner": "p1", "star": {"id": "-3,0,23/#0", "name": "Ulu", "at": [-8.198891710489988, 2.224881714209914, 94.03285910561681]}, "stage": "done", "port": "soutpost", "sponsor": "major3", "site": {"world": "Ulu f", "lat": 0.2, "lon": 0.3, "seed": 7}, "opens": 1, "paid": 1, "last": 1, "builds": [], "points": {"t2": 0, "t3": 0}, "pop": 2000, "treas": 9000, "need": {}, "got": {}};
		const put = (treas, day) => f.evaluate(([c, treas, day]) => { const g = FpDebug.game, W = g.gal.world; W.colonies = [Object.assign({}, c, {treas})]; W.defence = W.defence || []; g.gal.day = day }, [COL, treas, day]);
		const board = async () => { await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers')); return f.evaluate(() => { const o = FpDebug.offers(), i = o.findIndex(x => x.mode == 'raid'); return {i, c: i >= 0 ? {base: o[i].base, side: o[i].side, raiders: o[i].raiders, field: o[i].field, col: o[i].col} : null, text: i >= 0 ? document.querySelector('.fp-offer[data-i="' + i + '"]').textContent : ''} }) };
		await put(9000, 113); const b0 = await board(); await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpContracts'));
		await put(9000, 112); const b1 = await board();
		ok('1. a colony\'s defence on the board only on its raid day: its port held against two raiders, the defence reward (3,000 SU) as the base, through its sponsor', b0.i < 0 && b1.i >= 0 && b1.c.base == 3000 && b1.c.raiders == 2 && b1.c.side == COL.sponsor && b1.c.field == 'colonyport' && /Security · /.test(b1.text) && /port against a raid/.test(b1.text), {b0, b1});
		await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpContracts')); await put(1800, 112); const b2 = await board();
		ok('2. a treasury short of it pays what it holds', b2.c && b2.c.base == 1800, b2);
		await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpContracts')); await put(9000, 112); await board();
		await f.click(`.fp-offer[data-i="${b1.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(1500);
		const s0 = await f.evaluate(() => { const S = FpBattle.S; return {mode: S.mode, F: S.F.id, n: S.raid && S.raid.n, waves: S.raid && S.raid.waves, outB: S.units.filter(u => u.side == 'B' && u.out).length} });
		ok('3. the battle at the colony\'s port: the raiders kept back for their waves (three, for two raiders)', s0.mode == 'raid' && s0.F == 'colonyport' && s0.n == 2 && s0.waves.length == 3 && s0.outB == 8, s0);
		await f.evaluate(() => { const me = FpBattle.me; me.hp = me.suit.hp = 1e6; FpBattle.cam.yaw = Math.PI; FpBattle.cam.pitch = 0.08 }); await f.evaluate(() => { const me = FpBattle.me, S = FpBattle.S; me.x = 4; me.z = 30; me.y = S.F.groundAt(4, 30) });
		await until(() => FpBattle.S.raid.wave >= 1, 200); await sleep(2500); await shot('1-wave');
		const w1 = await f.evaluate(() => ({wave: FpBattle.S.raid.wave, up: FpBattle.S.units.filter(u => u.side == 'B' && !u.out).length}));
		ok('4. the first wave lands: three raiders', w1.wave == 1 && w1.up == 3, w1);
		/* held: every raider down, wave after wave */
		await f.evaluate(() => { const S = FpBattle.S; S.raid.wave = S.raid.waves.length; for (const u of S.units) if (u.side == 'B' && !u.out) { u.state = 'dead'; u.respawn = S.t + 10 } });
		f = await until(() => !!document.getElementById('fpSlip'), 400);
		const sl = await f.evaluate(id => { const W = FpDebug.game.gal.world, c = W.colonies[0]; return {how: FpBattle.S.how, d: (document.getElementById('fpDefence') || {}).textContent, def: W.defence.filter(e => e.col == id), till: RiftColonies.treasury(c, W.defence), dts: [...document.querySelectorAll('#fpSlip dt')].map(x => x.textContent)} }, COL.id);
		ok('5. held: the raid driven off, the defence recorded (won, its pay out of the treasury), the slip says so', sl.how == 'driven' && /held/.test(sl.d || '') && sl.def.length == 1 && sl.def[0].won && sl.def[0].su > 0 && sl.till == 9000 - sl.def[0].su, sl);
		/* the next raid day: lost, the stock looted */
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { FpDebug.game.gal.day = 127 }); const b3 = await board();
		await f.click(`.fp-offer[data-i="${b3.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(800);
		await f.evaluate(() => { const S = FpBattle.S; RiftFpRaid.end(S, 'B', 'looted', S.api) });
		f = await until(() => !!document.getElementById('fpSlip'), 400);
		const sl2 = await f.evaluate(id => { const W = FpDebug.game.gal.world; return {how: FpBattle.S.how, d: (document.getElementById('fpDefence') || {}).textContent, def: W.defence.filter(e => e.col == id).map(e => e.won)} }, COL.id);
		ok('6. lost: the raiders away with the stockpile, the defence recorded as lost, the port\'s stock looted (goods taken from its market)', sl2.how == 'looted' && /looted: .* t .*taken/.test(sl2.d || '') && sl2.def.join() == 'true,false', sl2);
		/* (0.21.0) a big raid (three ships) on the next raid day: the team battle over the port's three points */
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { const Rr = window.RiftRaids; Rr._size = Rr._size || Rr.size; Rr._under = Rr._under || Rr.under; Rr.size = () => 3; Rr.under = () => true; FpDebug.game.gal.world.colonies[0].treas = 50000; FpDebug.game.gal.day = 128 }); const b4 = await board();
		ok('7. a big raid on the board: three ships, its base the bigger reward', b4.i >= 0 && b4.c.raiders == 3 && /big raid \(3 ships\)/.test(b4.text) && b4.c.base > b1.c.base, b4);
		await f.click(`.fp-offer[data-i="${b4.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(1500);
		await f.evaluate(() => { const me = FpBattle.me, S = FpBattle.S; me.hp = me.suit.hp = 1e6; me.x = 6; me.z = 30; me.y = S.F.groundAt(6, 30); FpBattle.cam.yaw = Math.PI + 0.25; FpBattle.cam.pitch = 0.05 }); await sleep(2500); await shot('2-points');
		const p0 = await f.evaluate(() => { const S = FpBattle.S, rd = S.raid; return {kind: rd.kind, held: rd.pts.map(p => p.held).join(), out: S.units.filter(u => u.out).length, A: rd.score.A} });
		ok('8. the battle over the port\'s three points: the landing control the raiders\', the other two the militia\'s, scoring', p0.kind == 'points' && p0.held == 'B,A,A' && p0.out == 0 && p0.A > 0, p0);
		await f.evaluate(() => { const rd = FpBattle.S.raid; rd.score.B = rd.goal.B });
		f = await until(() => !!document.getElementById('fpSlip'), 400);
		const sl3 = await f.evaluate(id => ({how: FpBattle.S.how, d: (document.getElementById('fpDefence') || {}).textContent, def: FpDebug.game.gal.world.defence.filter(e => e.col == id).map(e => e.n)}), COL.id);
		ok('9. the raiders at their goal: the port stripped, recorded as a three-ship raid', sl3.how == 'looted' && /looted/.test(sl3.d || '') && sl3.def.join() == '2,2,3', sl3);
		await f.evaluate(() => { const Rr = window.RiftRaids; Rr.size = Rr._size; Rr.under = Rr._under });
		ok('10. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
