/* Rifthelm: Flashpoint 0.31.0's raids from both sides (docs/plan-flashpoint.md Part 5 item 11, "The next items" entry 5), in
   Chromium (Playwright) as the Rudolf OS desktop opens it: a colony's raid beaten in the air by Rifthelm's pilots that day sends
   half its ships down (the board says so; one ship's raid in two waves); lost in the air, the board says the port was looted,
   held on the ground half the air's loot goes back to the port's stock, lost on the ground nothing more is taken; no errors.
     node tests/flashpoint_bothraids_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8963), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		const air = (day, won, got) => ({id: 'air:' + COL.id + ':' + day, col: COL.id, day, n: 2, won, got: got || []});
		const put = (day, raids) => f.evaluate(([c, day, raids]) => { const g = FpDebug.game, W = g.gal.world; W.colonies = [Object.assign({}, c, {treas: 50000})]; W.defence = W.defence || []; W.raids = raids; g.gal.day = day }, [COL, day, raids]);
		const board = async () => { await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers')); return f.evaluate(() => { const o = FpDebug.offers(), i = o.findIndex(x => x.mode == 'raid'); return {i, c: i >= 0 ? {base: o[i].base, raiders: o[i].raiders, full: o[i].full, air: o[i].air} : null, text: i >= 0 ? document.querySelector('.fp-offer[data-i="' + i + '"]').textContent : ''} }) };
		const back = async () => { await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpContracts')) };
		const deploy = async i => { await f.click(`.fp-offer[data-i="${i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
			f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(800) };
		const slip = async () => { f = await until(() => !!document.getElementById('fpSlip'), 400); return f.evaluate(id => { const W = FpDebug.game.gal.world; return {how: FpBattle.S.how, d: (document.getElementById('fpDefence') || {}).textContent, def: W.defence.filter(e => e.col == id), markets: JSON.stringify(W.markets)} }, COL.id) };
		const done = async () => { await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts')) };
		/* the raid day without the air's side, then beaten in the air */
		await put(112, []); const b0 = await board(); await back();
		await put(112, [air(112, true)]); const b1 = await board();
		ok('1. beaten in the air by pilots that day: half the raid\'s ships come down (one of two), its base the reward for one, the board saying so', b0.c && b0.c.raiders == 2 && b1.c && b1.c.raiders == 1 && b1.c.full == 2 && b1.c.base == b0.c.base / 2 && /Beaten in the air by pilots today: 1 of the raid's 2 ships come down/.test(b1.text), {b0, b1});
		await shot('1-board-air-won');
		await deploy(b1.i);
		const s1 = await f.evaluate(() => { const S = FpBattle.S; return {n: S.raid.n, waves: S.raid.waves.join()} });
		ok('2. the battle: what is left of the raid, two waves (3 and 5)', s1.n == 1 && s1.waves == '3,5', s1);
		await f.evaluate(() => { const S = FpBattle.S; RiftFpRaid.end(S, 'A', 'driven', S.api) }); const sl1 = await slip();
		ok('3. held: recorded as a one-ship raid, nothing given back (the air was won)', sl1.how == 'driven' && sl1.def.length == 1 && sl1.def[0].n == 1 && sl1.def[0].won && !sl1.def[0].back && /held: its security/.test(sl1.d || ''), sl1);
		await done();
		/* lost in the air: then held on the ground (half its loot back), and on another day lost on the ground (nothing more) */
		await f.evaluate(() => { const Rr = window.RiftRaids; Rr._under = Rr.under; Rr.under = () => true });
		const loot = [{good: 'Iron', tons: 120}, {good: 'Water', tons: 61}];
		await put(127, [air(127, false, loot)]); const b2 = await board();
		ok('4. lost in the air: the whole raid comes down, the board saying the port was looted from above', b2.c && b2.c.raiders == 2 && b2.c.air && b2.c.air.won === false && /Lost in the air today: the port was looted from above/.test(b2.text), b2);
		await shot('2-board-air-lost');
		const m0 = await f.evaluate(() => JSON.stringify(FpDebug.game.gal.world.markets));
		await deploy(b2.i); await f.evaluate(() => { const S = FpBattle.S; RiftFpRaid.end(S, 'A', 'driven', S.api) }); const sl2 = await slip();
		const e2 = sl2.def.find(e => e.day == 127);
		ok('5. held on the ground after the air was lost: half the air\'s loot back to the port\'s stock (60 t iron, 30 t water), on the record and the slip', e2 && e2.won && JSON.stringify(e2.back) == JSON.stringify([{good: 'Iron', tons: 60}, {good: 'Water', tons: 30}]) && /held: half the air raid's loot back \(60 t .*30 t /.test(sl2.d || '') && sl2.markets != m0, {e2, d: sl2.d});
		await shot('3-slip-back');
		await done();
		await put(130, [air(130, false, loot)]); const b3 = await board(); const m1 = await f.evaluate(() => JSON.stringify(FpDebug.game.gal.world.markets));
		await deploy(b3.i); await f.evaluate(() => { const S = FpBattle.S; RiftFpRaid.end(S, 'B', 'looted', S.api) }); const sl3 = await slip();
		ok('6. lost on the ground after the air was lost: looted once, nothing more taken from the port\'s stock', sl3.how == 'looted' && /looted already from the air: nothing more taken/.test(sl3.d || '') && sl3.markets == m1 && sl3.def.find(e => e.day == 130).won === false, {d: sl3.d, same: sl3.markets == m1});
		await f.evaluate(() => { const Rr = window.RiftRaids; Rr.under = Rr._under });
		ok('7. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
