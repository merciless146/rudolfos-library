/* Rifthelm: Flashpoint 0.19.0's retainers (docs/plan-flashpoint.md Part 2d, item 1), in Chromium (Playwright) as the Rudolf OS
   desktop opens it: none offered below Allied; at Allied, one on the board from the power the mercenary stands best with; taken
   (asked first) and kept in the save; 15% more on a battle for that power, on the slip; the stipend a week on; a contract for one
   of its enemies asks first and ends it; a retainer lapsing when the standing falls below Allied; no errors.
     node tests/flashpoint_retainer_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8902), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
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
		const board = async () => { await f.click('#fpContracts'); f = await until(() => !!document.getElementById('fpOffers')); return f.evaluate(() => FpDebug.offers().map(o => o.mode || 'koth')) };
		const back = async () => { await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpContracts')) };
		const m0 = await f.evaluate(() => { const m = FpDebug.game.m; return {origin: m.origin, rep: m.rep[m.origin]} });
		const b0 = await board(); await back();
		ok('1. below Allied, no retainer on the board', m0.rep < 500 && !b0.includes('retainer'), {m0, b0});
		await f.evaluate(() => { const m = FpDebug.game.m; m.rep[m.origin] = 600 });
		const b1 = await board(); const r1 = await f.evaluate(() => { const o = FpDebug.offers()[0], b = document.querySelector('.fp-offer[data-i="0"]'); return {mode: o.mode, side: o.side, text: b.textContent} });
		ok('2. at Allied, a retainer from that power first on the board: a stipend a week, 15% more on its battles', r1.mode == 'retainer' && r1.side == m0.origin && /A retainer from/.test(r1.text) && /300 SU\) a week/.test(r1.text) && /\+15%/.test(r1.text), r1);
		await f.click('.fp-offer[data-i="0"]'); f = await until(() => !!document.getElementById('fpSure')); const q = await f.evaluate(() => document.getElementById('fpSure').textContent);
		await f.click('#fpYes'); f = await until(() => !!document.getElementById('fpRet'));
		const r2 = await f.evaluate(() => ({ret: FpDebug.game.m.retainer, modes: FpDebug.offers().map(o => o.mode || 'koth')}));
		const sv = await pg.evaluate(() => JSON.parse(JSON.stringify(SAVES['rifthelm-merc-1'] || null)));
		ok('3. taken (asked first): retained, kept in the save, no retainer offered while one is held', /15% more on every battle/.test(q) && r2.ret && r2.ret.p == m0.origin && !r2.modes.includes('retainer') && sv && sv.retainer && sv.retainer.p == m0.origin, {q, r2, sv: sv && sv.retainer});
		/* a battle for them, won quickly */
		const k = r2.modes.indexOf('koth'); await f.click(`.fp-offer[data-i="${k}"]`); f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.2 && !document.getElementById('fpBattle').hidden);
		await f.evaluate(() => { const S = FpBattle.S; S.hull.B = 1 / 30 - 1e-4; S.ring.p = 1; S.ring.held = 'A'; S.ring.heldAt = S.t - 5; S.ring.lastShot = S.t - 19.9; S.ring.lastSide = 'A'; for (const u of S.units) if (u.side == 'B') { u.x += u.x > 0 ? 40 : -40 } });
		f = await until(() => !!document.getElementById('fpSlip'), 400);
		const sl = await f.evaluate(() => { const dts = [...document.querySelectorAll('#fpSlip dt')].map(d => d.textContent), dds = [...document.querySelectorAll('#fpSlip dd')].map(d => +d.textContent.replace(/[^0-9]/g, '')); return {dts, dds, ret: FpDebug.game.m.retainer} });
		const ri = sl.dts.indexOf('Retainer: +15%'), rest = sl.dds.slice(0, ri).reduce((a, b) => a + b, 0);
		ok('4. a battle for them: 15% more on the slip', ri >= 0 && Math.abs(sl.dds[ri] - Math.round(rest * 0.15)) <= 1 && sl.ret.n == 1, sl);
		/* a week on: the stipend */
		const w0 = await f.evaluate(() => { const m = FpDebug.game.m; FpDebug.game.gal.day += 7; return m.wallet[m.retainer.code] });
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpStipend'));
		const st = await f.evaluate(() => { const m = FpDebug.game.m; return {text: document.getElementById('fpStipend').textContent, w: m.wallet[m.retainer.code], paid: m.retainer.paid, day: Math.floor(FpDebug.game.gal.day)} });
		ok('5. a week on, the stipend paid (300 SU in their currency), shown first', /300 SU/.test(st.text) && st.w > w0 && st.day - st.paid < 7, {st, w0});
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpContracts'));
		/* retained by one of the home power's enemies: a contract for the home power asks first, and ends it */
		const foe = await f.evaluate(() => { const m = FpDebug.game.m, w = RiftFactions.wars().find(x => x.a == m.origin || x.b == m.origin), e = w.a == m.origin ? w.b : w.a; m.rep[e] = 600; m.retainer = {p: e, code: RiftFactions.byId(e).currency.code, from: Math.floor(FpDebug.game.gal.day), paid: Math.floor(FpDebug.game.gal.day), n: 0, su: 0}; return e });
		await board(); const kk = await f.evaluate(() => FpDebug.offers().findIndex(o => !o.mode && o.war)); await f.click(`.fp-offer[data-i="${kk}"]`); f = await until(() => !!document.getElementById('fpSure'));
		const q2 = await f.evaluate(() => document.getElementById('fpSure').textContent); await f.click('#fpYes'); f = await until(() => !!document.getElementById('fpDeploy'));
		const r6 = await f.evaluate(() => FpDebug.game.m.retainer);
		ok('6. a contract for one of the retaining power\'s enemies asks first, then ends the retainer', /at war with/.test(q2) && /ends your retainer/.test(q2) && r6 == null, {q2, r6, foe});
		/* lapsing: the standing below Allied */
		await f.evaluate(() => { const m = FpDebug.game.m; m.retainer = {p: m.origin, code: RiftFactions.byId(m.origin).currency.code, from: Math.floor(FpDebug.game.gal.day), paid: Math.floor(FpDebug.game.gal.day), n: 0, su: 0}; m.rep[m.origin] = 300 });
		await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpLapsed'));
		const r7 = await f.evaluate(() => ({ret: FpDebug.game.m.retainer, t: document.getElementById('fpLapsed').textContent}));
		ok('7. the standing fallen below Allied: the retainer lapses, said first', r7.ret == null && /lapsed/.test(r7.t), r7);
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
