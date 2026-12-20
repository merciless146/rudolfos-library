/* Rifthelm: Flashpoint 0.22.0's security for independent colonies (docs/plan-flashpoint.md "The next items" entry 1, Part 2d),
   in Chromium (Playwright) as the Rudolf OS desktop opens it: an independent colony raided on its ground offers its defence
   under its own name, paid in its scrip from its treasury, with the mercenary's standing with it on the board; held, paid in
   the scrip, +20 standing with the colony and none with any power, the defence recorded; lost, −10; the scrip at the
   exchange at 8%; no errors.
     node tests/flashpoint_indep_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8905), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		const COL = {"id": "-3,0,23/#0", "owner": "p1", "star": {"id": "-3,0,23/#0", "name": "Ulu", "at": [-8.198891710489988, 2.224881714209914, 94.03285910561681]}, "stage": "done", "port": "soutpost", "sponsor": null, "independent": true, "site": {"world": "Ulu f", "lat": 0.2, "lon": 0.3, "seed": 7}, "opens": 1, "paid": 1, "last": 1, "builds": [], "points": {"t2": 0, "t3": 0}, "pop": 2000, "treas": 9000, "need": {}, "got": {}};
		COL.scrip = await f.evaluate(c => RiftColonies.scripCode(c.star), COL);
		/* the raid's day and size held still (raids.js's odds are its own tests'), the galaxy's colony put in */
		await f.evaluate(c => { const Rr = window.RiftRaids; Rr.size = () => 2; Rr.under = () => true; const g = FpDebug.game, W = g.gal.world; W.colonies = [c]; W.defence = []; g.gal.day = 140; FpDebug.scripsOn() }, COL);
		const board = async () => { await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers')); return f.evaluate(() => { const o = FpDebug.offers(), i = o.findIndex(x => x.mode == 'raid'); return {i, c: i >= 0 ? {base: o[i].base, side: o[i].side, indep: o[i].indep, code: o[i].code, rate: o[i].rate, emp: o[i].mil && o[i].mil.name} : null, text: i >= 0 ? document.querySelector('.fp-offer[data-i="' + i + '"]').textContent : '', svg: i >= 0 ? !!document.querySelector('.fp-offer[data-i="' + i + '"] svg.fp-emb') : false} }) };
		const rep0 = await f.evaluate(() => JSON.stringify(FpDebug.game.m.rep)), port0 = await f.evaluate(() => JSON.stringify(FpDebug.game.m.port));
		const b1 = await board(); await shot('1-board');
		ok('1. the independent colony\'s defence on the board under its own name, paid in its scrip, the base its defence reward', b1.i >= 0 && b1.c.indep && b1.c.side == 'colony' && b1.c.emp == 'Ulu' && b1.c.code == COL.scrip && b1.c.base == 3000 && b1.c.rate > 0 && /^Ulu against/.test(b1.text) && b1.text.includes(COL.scrip) && b1.svg, b1);
		ok('2. the mercenary\'s standing with it shown: none yet', /your standing with Ulu: 0 \(held \+20, lost −10\)/.test(b1.text), b1.text);
		await f.click(`.fp-offer[data-i="${b1.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(1500);
		const s0 = await f.evaluate(() => ({mode: FpBattle.S.mode, F: FpBattle.S.F.id}));
		ok('3. the battle at the colony\'s port', s0.mode == 'raid' && s0.F == 'colonyport', s0);
		await f.evaluate(() => { const me = FpBattle.me, S = FpBattle.S; me.hp = me.suit.hp = 1e6; me.x = 4; me.z = 30; me.y = S.F.groundAt(4, 30); FpBattle.cam.yaw = Math.PI; FpBattle.cam.pitch = 0.08 });
		await until(() => FpBattle.S.raid.wave >= 1, 200); await sleep(2000); await shot('2-battle');
		await f.evaluate(() => { const S = FpBattle.S; S.raid.wave = S.raid.waves.length; for (const u of S.units) if (u.side == 'B' && !u.out) { u.state = 'dead'; u.respawn = S.t + 10 } });
		f = await until(() => !!document.getElementById('fpSlip'), 400); await shot('3-slip');
		const sl = await f.evaluate(([id, code]) => { const g = FpDebug.game, W = g.gal.world, m = g.m; return {how: FpBattle.S.how, paid: [...document.querySelectorAll('#fpSlip dd b')].map(x => x.textContent).join(' '), wallet: m.wallet[code] || 0, cols: m.cols[id], rep: JSON.stringify(m.rep), port: JSON.stringify(m.port), def: W.defence.filter(e => e.col == id), till: RiftColonies.treasury(W.colonies[0], W.defence), std: document.querySelector('#ovBody').textContent.match(/Standing\s*Ulu \+20/) != null} }, [COL.id, COL.scrip]);
		ok('4. held: paid in the scrip from the treasury, the defence recorded', sl.how == 'driven' && sl.paid.includes(COL.scrip) && sl.wallet > 0 && sl.def.length == 1 && sl.def[0].won && sl.till == 9000 - sl.def[0].su, sl);
		ok('5. +20 standing with the colony, shown on the slip; no power\'s standing moved, and the mercenary still at the port they left from', sl.cols == 20 && sl.std && sl.rep == rep0 && sl.port == port0, sl);
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { FpDebug.game.gal.day = 150 }); const b2 = await board();
		ok('6. the next raid: the standing on the board', b2.i >= 0 && /your standing with Ulu: 20 /.test(b2.text), b2.text);
		await f.click(`.fp-offer[data-i="${b2.i}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden); await sleep(800);
		await f.evaluate(() => { const S = FpBattle.S; RiftFpRaid.end(S, 'B', 'looted', S.api) });
		f = await until(() => !!document.getElementById('fpSlip'), 400);
		const sl2 = await f.evaluate(id => ({cols: FpDebug.game.m.cols[id], def: FpDebug.game.gal.world.defence.filter(e => e.col == id).map(e => e.won).join()}), COL.id);
		ok('7. lost: −10 with the colony, the defence recorded as lost', sl2.cols == 10 && sl2.def == 'true,false', sl2);
		/* the exchange: the scrip held, changed at the port at 8% */
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts'));
		const ex = await f.evaluate(code => { const g = FpDebug.game, m = g.m, Mk = FpDebug.Mk, st = Mk.station(m.port), to = RiftFactions.byId(m.origin).currency.code, r = Mk.change(100, code, to, st, Math.floor(g.gal.day), {events: g.gal.world.warEvents}); return {r, to} }, COL.scrip);
		ok('8. the scrip at the exchange: changed at the port at 8%', ex.r.ok && ex.r.cut == 0.08, ex);
		await f.click('#fpMarket'); f = await until(() => !!document.querySelector('#fpTab [data-tab="exch"]')); await f.click('#fpTab [data-tab="exch"]');
		f = await until(() => !!document.getElementById('fpExFrom')); const lists = await f.evaluate(() => [...document.querySelectorAll('#fpExFrom option')].map(x => x.textContent));
		await shot('4-exchange');
		ok('9. the scrip in the exchange\'s list, named for its colony', lists.some(t => t.startsWith(COL.scrip + ' · ') && /Ulu/.test(t)), lists);
		ok('10. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
