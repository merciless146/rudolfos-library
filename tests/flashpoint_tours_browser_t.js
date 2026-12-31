/* Rifthelm: Flashpoint 0.18.0's contracts joined to the assaults, and tours (docs/plan-flashpoint.md Part 2d, items 1, 2 and 5;
   Part 5, items 1, 2 and 4), in Chromium (Playwright) as the Rudolf OS desktop opens it: an assault under way in a war on the
   board, its day and its ships' hulls; a tour of it offered, taken (asked first); its battle first on the board, starting with the
   hulls the assault left; the battle in the war's record (its effort on the slip, the hulls carried over); the tour's end and its
   completion bonus; another contract ending a tour (asked first); a tour kept in the save; (Stage D, Part D10) a tour
   won after its mercenary moved on: the bonus waits at the employer's ports, is told at home and on Travel, and is paid there once; no errors.
     node tests/flashpoint_tours_browser_t.js [PORT] [SCREENSHOT DIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8901), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		/* an assault under way in the home power's war: the first front offer's system, opened there (as taking it would) */
		await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const o0 = await f.evaluate(() => { const o = FpDebug.offers(), c = o.find(x => x.war && !x.mode && !x.free); if (!c) return null; const g = FpDebug.game, day = Math.floor(g.gal.day);
			const a = RiftAssaults.open(g.gal.world.assaults, g.gal.world.warEvents, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day}, g.gal.world.colonies || []); return {c: {war: c.war, system: c.system, world: c.world, side: c.side}, a: a && {id: a.id, world: a.world, attacker: a.attacker}} });
		await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpContracts')); await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const b1 = await f.evaluate(() => { const o = FpDebug.offers(); return {as: o.filter(x => x.assault && !x.mode).map(x => ({i: o.indexOf(x), id: x.assault, world: x.world, hull: x.hull, day: x.asDay})), tours: o.filter(x => x.mode == 'tour').map(x => ({i: o.indexOf(x), id: x.assault, base: x.base})),
			text: [...document.querySelectorAll('.fp-offer')].map(b => b.textContent)} });
		ok('1. the assault under way is on the board: a battle at its world, its day and both ships\' hulls, and a tour of it', !!o0 && !!o0.a && b1.as.some(x => x.id == o0.a.id && x.day == 1 && x.hull.A == 1 && x.hull.B == 1) && b1.tours.some(x => x.id == o0.a.id && x.base == 1500)
			&& b1.text.some(t => /Assault on .*day 1 of 3/.test(t)) && b1.text.some(t => /A tour for/.test(t) && /1,500 SU/.test(t)), {o0, b1});
		/* the tour taken: asked first; then its battle fitted for, and first on the board */
		const ti = b1.tours.find(x => x.id == o0.a.id).i; await f.click(`.fp-offer[data-i="${ti}"]`); f = await until(() => !!document.getElementById('fpSure'));
		const q = await f.evaluate(() => document.getElementById('fpSure').textContent); await f.click('#fpYes'); f = await until(() => !!document.getElementById('fpDeploy'));
		const t1 = await f.evaluate(() => ({tour: FpDebug.game.m.tour, first: FpDebug.offers()[0]}));
		ok('2. taking the tour asks first; then the mercenary is on it, and its battle comes first on the board', /every battle of the assault/i.test(q) && t1.tour && t1.tour.a == o0.a.id && t1.tour.n == 0 && t1.first.tour && t1.first.assault == o0.a.id, {q, t1});
		/* the battle: starts with the assault's hulls (worn here first, as an earlier day's would be) */
		await f.evaluate(id => { const g = FpDebug.game, a = g.gal.world.assaults.find(x => x.id == id); a.log.push({d: Math.floor(g.gal.day), h: a.attacker == g.m.origin ? [0.8, 0.5] : [0.5, 0.8], k: 'g'}) }, o0.a.id);
		await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpOffers')); await f.click('.fp-offer[data-i="0"]'); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.2 && !document.getElementById('fpBattle').hidden);
		const h0 = await f.evaluate(() => ({A: FpBattle.S.hull.A, B: FpBattle.S.hull.B}));
		ok('3. the battle starts with the hulls the assault has left: ours 80%, theirs 50%', Math.abs(h0.A - 0.8) < 1e-6 && Math.abs(h0.B - 0.5) < 1e-6, h0);
		/* won quickly: their ship sunk */
		await f.evaluate(() => { const S = FpBattle.S; S.hull.B = 1 / 30 - 1e-4; S.ring.p = 1; S.ring.held = 'A'; S.ring.heldAt = S.t - 5; S.ring.lastShot = S.t - 19.9; S.ring.lastSide = 'A'; for (const u of S.units) if (u.side == 'B') { u.x += u.x > 0 ? 40 : -40 } });
		f = await until(() => !!document.getElementById('fpSlip'), 400);
		const slip = await f.evaluate(id => ({eff: (document.getElementById('fpEffort') || {}).textContent, as: (document.getElementById('fpAssault') || {}).textContent, ev: FpDebug.game.gal.world.warEvents.filter(e => e.assault == id).map(e => e.effort), res: (FpDebug.game.gal.world.assaults.find(x => x.id == id) || {}).res, tour: FpDebug.game.m.tour, share: [...document.querySelectorAll('#fpSlip dt')].map(d => d.textContent)}), o0.a.id);
		ok('4. the slip: the war effort (+18) and the assault, over and won (their ship sunk ends it: +30 more to the war), the tour\'s battle counted', /\+18/.test(slip.eff || '') && /won/.test(slip.as || '') && slip.ev.includes(18) && slip.ev.includes(30) && slip.res && slip.res.how == 'sunk' && slip.tour && slip.tour.n == 1, slip);
		/* back home: the tour is over, its bonus paid */
		const w0 = await f.evaluate(() => { const m = FpDebug.game.m; return m.wallet[m.tour.code] || 0 });
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpTourEnd'));
		const te = await f.evaluate(() => { const m = FpDebug.game.m; return {text: document.getElementById('fpTourEnd').textContent, tour: m.tour, wallet: m.wallet, rec: m.rec.paidSU} });
		const code = slip.tour.code;
		ok('5. the assault won, the tour ends with its completion bonus paid (1,500 SU in the employer\'s currency)', !te.tour && te.wallet[code] > w0 && /1,500 SU/.test(te.text), {te, w0});
		/* a second tour, ended by taking another contract (asked first) */
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { const g = FpDebug.game, o = FpDebug.offers(), c = o.find(x => x.war && !x.mode && !x.free && !x.assault); if (c) RiftAssaults.open(g.gal.world.assaults, g.gal.world.warEvents, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day: Math.floor(g.gal.day)}, g.gal.world.colonies || []) });
		await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const t2 = await f.evaluate(() => FpDebug.offers().findIndex(x => x.mode == 'tour')); if (t2 >= 0) { await f.click(`.fp-offer[data-i="${t2}"]`); f = await until(() => !!document.getElementById('fpYes')); await f.click('#fpYes'); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpOffers')) }
		const sv = await pg.evaluate(() => JSON.parse(JSON.stringify(SAVES['rifthelm-merc-1'] || null)));
		const other = await f.evaluate(() => FpDebug.offers().findIndex(x => x.mode == 'bulwark')); await f.click(`.fp-offer[data-i="${other}"]`); f = await until(() => !!document.getElementById('fpSure'));
		const q2 = await f.evaluate(() => document.getElementById('fpSure').textContent); await f.click('#fpYes'); f = await until(() => !!document.getElementById('fpDeploy'));
		const t3 = await f.evaluate(() => FpDebug.game.m.tour);
		ok('6. a tour kept in the save; another contract taken on it asks first, then ends it', t2 >= 0 && sv && sv.tour && sv.tour.a && /ends your tour/i.test(q2) && t3 == null, {t2, svTour: sv && sv.tour, q2, t3});
		/* (Stage D, Part D10) moved on to a free port with a tour running, the assault won meanwhile by others */
		await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpOffers')); await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpTravelHome'));
		const go = async pick => { await f.click('#fpTravelHome'); f = await until(() => !!document.getElementById('fpPlaces')); await shot('travel'); const i = await f.evaluate(k => RiftFpMarket.places(FpDebug.game.m).findIndex(p => k == 'free' ? p.k == 'free' : k == 'other' ? p.k == 'cap' && p.id != window.EMP : p.k == 'cap' && p.id == window.EMP), pick);
			const row = await f.evaluate(i => document.querySelector('#fpPlaces button[data-p="' + i + '"]').textContent, i); await f.click('#fpPlaces button[data-p="' + i + '"]'); await until(() => !document.getElementById('fpPlaces')); f = await until(() => !!document.getElementById('fpDone') || !!document.getElementById('fpArrived')); return row };
		const T = await f.evaluate(() => { const g = FpDebug.game, w = RiftFactions.wars().find(w => w.a == g.m.origin || w.b == g.m.origin), sys = w.systems.find(s => RiftAssaults.fpWorlds(s.star).length && !g.gal.world.assaults.some(a => a.system == s.id)), day = Math.floor(g.gal.day), side = g.m.origin; window.EMP = side;
			const a = RiftAssaults.open(g.gal.world.assaults, g.gal.world.warEvents, {war: w.id, system: sys.id, world: RiftAssaults.fpWorlds(sys.star)[0].name, side, attack: true, day}, []);
			g.m.tour = {a: a.id, war: w.id, system: sys.id, world: a.world, side, code: RiftFactions.byId(side).currency.code, from: day, n: 1, su: 900}; window.TA = a; return {code: g.m.tour.code, world: a.world} });
		await go('free');
		const w1 = await f.evaluate(c => { const g = FpDebug.game; RiftAssaults.battle(g.gal.world.assaults, g.gal.world.warEvents, window.TA, {id: 'tt', side: window.EMP, won: true, mode: 'koth', hull: {A: 0.6, B: 0}, day: Math.floor(g.gal.day)}); return [g.m.wallet[c] || 0, g.m.rec.paidSU] }, T.code);
		await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpTourEnd')); await shot('tour-end-waits');
		const e1 = await f.evaluate(c => { const m = FpDebug.game.m; return {text: document.getElementById('fpTourEnd').textContent, tour: m.tour, w: [m.wallet[c] || 0, m.rec.paidSU], owed: m.owed} }, T.code), sv1 = await pg.evaluate(() => SAVES['rifthelm-merc-1'].owed);
		ok('7. a tour won after moving on to a free port: its bonus is not paid but waits at the employer\'s ports, and is in the save', e1.tour === null && /1,500 SU\), waiting for you at any port of /.test(e1.text) && String(e1.w) == String(w1) && e1.owed.length == 1 && e1.owed[0].world == T.world && sv1 && sv1.length == 1 && sv1[0].n == e1.owed[0].n, {e1, w1, sv1});
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpOffers')); await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpMoney')); await shot('home-waits');
		const h1 = await f.evaluate(() => [...document.querySelectorAll('.fp-owed')].map(x => x.textContent)); const rowO = await go('other'), o1 = await f.evaluate(c => ({w: FpDebug.game.m.wallet[c] || 0, n: FpDebug.game.m.owed.length, card: !!document.querySelector('.fp-owedpaid')}), T.code);
		ok('8. home says what waits and where; at another power\'s capital it goes on waiting', h1.length == 1 && /^Waiting for you at any port of .+ the completion bonus for the assault on /.test(h1[0]) && h1[0].includes(T.world) && !/waits here/.test(rowO) && o1.w == w1[0] && o1.n == 1 && !o1.card, {h1, rowO, o1});
		const rowE = await go('emp'); await shot('paid'); const p1 = await f.evaluate(c => ({t: (document.querySelector('.fp-owedpaid') || {}).textContent, w: [FpDebug.game.m.wallet[c] || 0, FpDebug.game.m.rec.paidSU], n: FpDebug.game.m.owed.length}), T.code), sv2 = await pg.evaluate(c => [SAVES['rifthelm-merc-1'].wallet[c], SAVES['rifthelm-merc-1'].owed.length], T.code);
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpArrived')); await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers'));
		const p2 = await f.evaluate(c => FpDebug.game.m.wallet[c], T.code), sum = w1[0] + e1.owed[0].n;
		ok('9. Travel marks the employer\'s capital; arriving there pays it, once, says so, and saves it', /Your completion bonus waits here: /.test(rowE) && / paid your completion bonus for the assault on .+1,500 SU/.test(p1.t || '') && p1.w[0] == sum && p1.w[1] == w1[1] + 1500 && p1.n == 0 && sv2[0] == sum && sv2[1] == 0 && p2 == sum, {rowE, p1, sv2, p2, sum});
		ok('10. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
