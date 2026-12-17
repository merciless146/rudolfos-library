/* Rifthelm: Flashpoint 0.3.0's fitting in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md
   Parts 2 and 2c; Stage B, item 7): the fitting screen (the plan of the suit with every slot, the fittings kept, the
   slot's choices of Standard and the stock by maker), a new frame, the power cell's limit keeping a fitting from being
   deployed, a copy of a fitting saved, the suit worn in the battle, and the stock used up by the clones lost, on the
   pay slip and in the save; the screen on a phone.
     node tests/flashpoint_gear_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8864), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpg-'));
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
		const ctx = await br.newContext({viewport: {width: 1100, height: 680}});
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const S = () => pg.evaluate(() => JSON.parse(JSON.stringify(SAVES)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Ria Volk'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpFitting'));
		await f.click('#fpFitting');
		f = await until(() => !!document.querySelector('.fp-plan'));
		const s0 = await f.evaluate(() => ({tabs: document.querySelectorAll('#fpFits button[data-fit]').length, on: document.querySelector('#fpFits button.on').textContent, dots: document.querySelectorAll('.fp-plan .fp-pdot').length, rows: document.querySelectorAll('.fp-srow').length,
			clones: document.getElementById('fpClones').textContent, line: document.getElementById('fpFrameLine').textContent, text: document.getElementById('ovBody').textContent, done: !!document.getElementById('fpDone')}));
		ok('1. the fitting screen: two fittings (Standard and Advanced, the Advanced worn), a plan of the suit with a mark for every slot, the stock good for five clones', s0.tabs == 2 && s0.on == 'Advanced' && s0.dots == s0.rows - 1 && s0.rows >= 14 && /5 clones' worth/.test(s0.clones) && /Medium assault frame/.test(s0.line) && /Advanced/.test(s0.text) && s0.done, s0);
		await shot('1-fitting');
		const o0 = await f.evaluate(() => [...document.querySelectorAll('#fpOpts .fp-opt')].map(b => b.textContent));
		ok('2. the frame\'s choices: the nine frames in Standard, never running out, and the Advanced frame in stock, by its maker', o0.length == 10 && o0.filter(t => /never runs out/.test(t)).length == 9 && o0.some(t => /Advanced/.test(t) && /5 in stock/.test(t) && /Made by/.test(t)), o0);
		/* a heavy frame */
		await f.evaluate(() => { const b = [...document.querySelectorAll('#fpOpts .fp-opt')].find(x => /^Heavy assault frame · Standard/.test(x.textContent)); b.click() });
		f = await until(() => /Heavy assault frame/.test(document.getElementById('fpFrameLine').textContent));
		const s1 = await f.evaluate(() => ({rows: [...document.querySelectorAll('.fp-srow span')].map(x => x.textContent), m: JSON.parse(JSON.stringify(FpDebug.game.m.fits[FpDebug.game.m.fit]))}));
		ok('3. a heavy frame: its heavy weapon\'s mount and five internal slots on the plan, kept in the fitting', s1.rows.includes('Heavy weapon') && s1.rows.filter(x => /^Internal slot/.test(x)).length == 5 && s1.m.frame.id == 'heavy-assault', s1.rows);
		await shot('2-heavy');
		/* to a contract, with a light frame overloaded */
		await f.evaluate(() => { FpDebug.game.m.fit = 0; FpDebug.contracts() });
		f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy'));
		await f.evaluate(() => { const G = FpDebug.Gr, m = FpDebug.game.m; let x = G.stockFit('light-assault'); x = G.put(x, 'internal.0', G.ref('emitter')); x = G.put(x, 'internal.1', G.ref('emitter')); x = G.put(x, 'internal.2', G.ref('emitter')); m.fits[0] = x });
		await f.click('#fpSlotList .fp-srow[data-slot="internal.0"]');
		f = await until(() => !!document.getElementById('fpWhy'));
		const s2 = await f.evaluate(() => ({dis: document.getElementById('fpDeploy').disabled, why: document.getElementById('fpWhy').textContent, pw: document.querySelector('#fpStats dd.bad') && document.querySelector('#fpStats dd.bad').textContent}));
		ok('4. modules drawing more than the power cell gives: the reason shown, and Deploy refused', s2.dis && /draw more than the power cell/.test(s2.why) && / W$/.test(s2.pw || ''), s2);
		await shot('3-over');
		/* an emitter out: Empty */
		await f.evaluate(() => { [...document.querySelectorAll('#fpOpts .fp-opt')].find(x => /^Empty/.test(x.textContent)).click() });
		f = await until(() => !document.getElementById('fpWhy'));
		ok('5. the slot emptied: within the cell again, Deploy offered', f && await f.evaluate(() => !document.getElementById('fpDeploy').disabled));
		/* a copy, saved */
		await f.click('#fpCopy'); f = await until(() => document.querySelectorAll('#fpFits button[data-fit]').length == 3);
		await sleep(400);
		const sv = await S(), m1 = sv['rifthelm-merc-1'];
		ok('6. a copy of the fitting, worn and saved with the mercenary (three fittings, the light frame without the emptied emitter)', m1 && m1.fits.length == 3 && m1.fit == 2 && m1.fits[2].frame.id == 'light-assault' && m1.fits[2].internal[0] == null, m1 && {n: m1.fits.length, fit: m1.fit});
		/* the Advanced fitting to battle */
		await f.evaluate(() => { [...document.querySelectorAll('#fpFits button[data-fit]')][1].click() });
		f = await until(() => document.querySelector('#fpFits button.on') && document.querySelector('#fpFits button.on').textContent == 'Advanced');
		const want = await f.evaluate(() => FpDebug.suitOf(FpDebug.game.m));
		await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && !document.getElementById('fpBattle').hidden);
		await sleep(800);
		const b0 = await f.evaluate(() => ({hp: FpBattle.me.hp, sh: FpBattle.me.sh, suit: FpBattle.me.suit, clones: FpBattle.me.clones, std: FpBattle.me.suitStd && FpBattle.me.suitStd.hp}));
		ok('7. in the battle the player wears the Advanced fitting (on the heavy frame now): its armour and shield, five clones\' worth, the Standard gear behind it', b0.hp == want.suit.hp && b0.sh == want.suit.sh && b0.hp > b0.std && b0.clones == 5 && b0.std == want.suitStd.hp, b0);
		await shot('4-battle');
		/* two clones lost, then the battle's end */
		await f.evaluate(() => { const d = FpBattle; d.me.lost = 2; d.me.lostBy = {[d.me.fit]: 2}; d.S.over = d.S.t; d.S.winner = 'A'; d.S.how = 'time'; d.finish(false) });
		f = await until(() => !!document.getElementById('fpSlip'));
		await sleep(400);
		const slip = await f.evaluate(() => document.getElementById('fpUsed') && document.getElementById('fpUsed').textContent), sv2 = await S(), st = sv2['rifthelm-merc-1'].stock;
		ok('8. the pay slip shows the stock the two lost clones used; the save keeps three clones\' worth of what they wore (the Advanced frame, not worn, untouched)', /^2 × /.test(slip || '') && /Advanced/.test(slip) && Object.keys(st).length == 4 && Object.entries(st).every(([k, n]) => n == (/^medium-assault/.test(k) ? 5 : 3)), {slip, st});
		await shot('5-slip');
		ok('9. no errors', errs.length == 0, errs.slice(0, 5));
		/* on a phone */
		const ph = await br.newContext({viewport: {width: 390, height: 760}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
		const pp = await ph.newPage(); pp.on('pageerror', e => errs.push(String(e)));
		await pp.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pp.evaluate(s => { window.SAVES = s; go('www/flashpoint/index.html?game=flashpoint&debug&fast') }, sv2);
		const fp = () => pp.frames().find(x => x.name() == 'A');
		let g = null; for (let i = 0; i < 300 && !g; i++) { const x = fp(); if (x && await x.evaluate(() => !!document.getElementById('fpFitting')).catch(() => false)) g = x; else await sleep(100) }
		await g.evaluate(() => document.getElementById('fpFitting').click());
		for (let i = 0; i < 100; i++) { if (await g.evaluate(() => !!document.querySelector('.fp-plan')).catch(() => false)) break; await sleep(100) }
		const ph0 = await g.evaluate(() => { const c = document.querySelector('.card'); return {plan: document.querySelector('.fp-plan').getBoundingClientRect().width, over: c.scrollWidth - c.clientWidth} });
		if (SHOTS) await pp.screenshot({path: path.join(SHOTS, '6-phone.jpg'), type: 'jpeg', quality: 85});
		ok('10. on a phone: the plan above the slots, nothing wider than the screen', ph0.plan > 200 && ph0.over <= 1, ph0);
		ok('11. no errors on the phone', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
