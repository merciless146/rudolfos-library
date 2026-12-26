/* Rifthelm: Flashpoint 0.4.0's market in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md
   Part 2c, items 2 and 7; Part 2d, items 4 and 6; Stage B, item 7's second part): the port a mercenary is at, gear bought
   singly and in bulk by maker, the tiers standing keeps shut, a fitting restocked, the exchange, a day's way to another
   port, a battle leaving them behind the front; and the black market between two mercenaries of one galaxy; the
   screen on a phone.
     node tests/flashpoint_market_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8866), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpm-'));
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
		const URL0 = 'www/flashpoint/index.html?game=flashpoint&debug&fast';
		const load = async q => { await pg.evaluate(u => go(u), URL0 + (q || '')); await sleep(300) };
		const make = async (slot, name) => {
			let f = await until(s => !!document.querySelector('#ovBody button[data-new]')); await f.click('#ovBody button[data-new="' + slot + '"]');
			f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
			f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', name); await f.click('#fpStart');
			return until(() => !!document.getElementById('fpMarket'));
		};
		const look = f => f.evaluate(() => ({m: JSON.parse(JSON.stringify(FpDebug.game.m)), day: FpDebug.game.gal.day, msg: (document.getElementById('fpMsg') || {}).textContent, at: (document.getElementById('fpAt') || {}).textContent, bad: !!document.querySelector('#fpMsg.bad'), list: FpDebug.game.gal.world.listings}));
		await load();
		let f = await make(0, 'Ria Volk');
		ok('1. the mercenary\'s screen says where they are (their home capital) and offers the market', f && await f.evaluate(() => { const o = RiftFactions.byId(FpDebug.game.m.origin); return document.getElementById('fpWhere').textContent == o.home.name + ', ' + o.name.replace(/^The /, '') }));
		await f.click('#fpMarket'); f = await until(() => !!document.getElementById('fpShelf'));
		const g0 = await f.evaluate(() => ({wares: document.querySelectorAll('.fp-ware').length, shut: document.querySelectorAll('.fp-ware.shut').length, first: document.querySelector('.fp-ware').textContent, buys: document.querySelectorAll('.fp-ware:first-child .fp-buy button').length, items: document.querySelectorAll('#fpItems button').length, worth: document.getElementById('fpWorth').textContent, restock: [...document.querySelectorAll('#fpRestock button')].map(b => b.disabled)}));
		ok('2. the market: thirteen weapons (0.27.0: the burst rifle and the magnum among them; 0.28.0: the lever-action shotgun; 0.29.0: the rotary grenade launcher; 0.30.0: the neutron lancer; 0.32.0: the Retro Carbine; the needle lance never), the carbine\'s makers with their strengths and prices for one, ten and fifty, those out of reach saying what standing they ask', g0.wares >= 10 && g0.shut > 0 && g0.buys == 3 && /5 in stock/.test(g0.first) && /%/.test(g0.first) && g0.items == 13 && /5 clones/.test(g0.worth) && g0.restock.join() == 'true,false,false', g0);
		await shot('1-market');
		const c0 = (await look(f)).m;
		const at = () => f.evaluate(() => document.querySelector('.fp-ware:first-child [data-buy="10"]').getBoundingClientRect().top);
		await f.evaluate(() => { document.querySelector('.card').scrollTop = 300 }); const y0 = await at();
		await f.click('.fp-ware:first-child [data-buy="10"]'); f = await until(() => /^Bought 10/.test(document.getElementById('fpMsg').textContent));
		await shot('1b-bought');
		await sleep(300);
		const c1 = (await look(f)).m, code = await f.evaluate(() => RiftFactions.byId(FpDebug.game.m.origin).currency.code), sv1 = (await S())['rifthelm-merc-1'], ck = Object.keys(c0.stock).find(k => /^carbine/.test(k));
		ok('3. ten carbines bought: in stock, paid in the home currency, saved; the button keeps the focus and its place', Math.abs(await at() - y0) < 2 && c1.stock[ck] == 15 && c1.wallet[code] < c0.wallet[code] && sv1.stock[ck] == 15 && sv1.wallet[code] == c1.wallet[code] && await f.evaluate(() => document.activeElement.dataset.buy == '10'), {a: c0.wallet, b: c1.wallet, y0, y1: await at()});
		await f.click('#fpRestock [data-restock="10"]'); f = await until(() => /^Restocked/.test(document.getElementById('fpMsg').textContent));
		const c2 = await f.evaluate(() => ({worth: document.getElementById('fpWorth').textContent, n: FpDebug.Gr.clones(FpDebug.M.fitting(FpDebug.game.m), FpDebug.game.m.stock), dis: document.querySelector('[data-restock="10"]').disabled}));
		ok('4. the fitting worn restocked to ten clones\' worth at once', c2.n == 10 && /^10 clones/.test(c2.worth) && c2.dis, c2);
		await f.click('#fpCats [data-cat="frame"]'); f = await until(() => document.querySelectorAll('#fpItems button').length == 9);
		await f.click('#fpTiers [data-tier="pro"]'); f = await until(() => document.querySelector('#fpTiers .on').dataset.tier == 'pro');
		const p0 = await f.evaluate(() => ({open: document.querySelectorAll('.fp-ware:not(.shut)').length, why: document.querySelector('.fp-shutwhy').textContent}));
		ok('5. Prototype frames: nothing open to a new mercenary, each maker saying Allied standing opens it', p0.open == 0 && /Opens at Allied/.test(p0.why), p0);
		await shot('2-prototype');
		/* a utility item never worn before, then chosen in the fitting */
		await f.click('#fpCats [data-cat="utility"]'); f = await until(() => !!document.querySelector('#fpItems [data-item="nanohive"]')); await f.click('#fpTiers [data-tier="adv"]'); await f.click('#fpItems [data-item="nanohive"]');
		f = await until(() => document.querySelector('#fpItems .on').dataset.item == 'nanohive' && !!document.querySelector('.fp-ware:not(.shut) [data-buy="1"]')); await f.click('.fp-ware:not(.shut) [data-buy="1"]');
		f = await until(() => /^Bought 1 × Nanohive/.test(document.getElementById('fpMsg').textContent));
		await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpFitting')); await f.click('#fpFitting'); f = await until(() => !!document.querySelector('.fp-plan'));
		await f.click('#fpSlotList .fp-srow[data-slot="utility.0"]'); f = await until(() => [...document.querySelectorAll('#fpOpts .fp-opt')].length > 3);
		ok('6. what was bought is there to fit', await f.evaluate(() => [...document.querySelectorAll('#fpOpts .fp-opt')].some(b => /Nanohive · Advanced/.test(b.textContent) && /1 in stock/.test(b.textContent))));
		/* the exchange, from the fitting's own way to the market */
		await f.click('#fpMarket'); f = await until(() => !!document.getElementById('fpTab')); await f.click('#fpTab [data-tab="exch"]'); f = await until(() => !!document.getElementById('fpExN'));
		const to = await f.evaluate(() => { const F = RiftFactions, me = FpDebug.game.m.origin, a = F.majors().find(x => F.relation(me, x.id) > 0 && x.id != me), e = F.majors().find(x => F.relation(me, x.id) < 0); return {ally: a.currency.code, foe: e.currency.code} });
		await f.fill('#fpExN', '1000'); await f.selectOption('#fpExTo', to.foe);
		const e0 = await f.evaluate(() => ({port: document.getElementById('fpExPort').disabled, t: document.getElementById('fpExPort').textContent, black: document.getElementById('fpExBlack').disabled}));
		await f.selectOption('#fpExTo', to.ally);
		const w0 = (await look(f)).m.wallet; await shot('3-exchange'); await f.click('#fpExPort'); f = await until(() => /^Changed/.test(document.getElementById('fpMsg').textContent));
		const w1 = (await look(f)).m.wallet;
		ok('7. the exchange: an enemy\'s coin refused at the port but not on the black market; an ally\'s changed at the port', e0.port && /refused/.test(e0.t) && !e0.black && Math.round(w0[code] - w1[code]) == 1000 && w1[to.ally] > 0, {e0, w1});
		/* to a free port */
		const d0 = (await look(f)).day;
		/* (0.23.0) going elsewhere is the Travel screen's: from the market, the last place (a free port), then back to the market */
		await f.click('#fpToTravel'); f = await until(() => !!document.getElementById('fpPlaces'));
		await f.evaluate(() => { const b = [...document.querySelectorAll('#fpPlaces button[data-p]')]; b[b.length - 1].click() }); f = await until(() => /^Arrived/.test((document.getElementById('fpArrived') || {}).textContent || ''));
		await f.click('#fpMarket'); f = await until(() => !!document.getElementById('fpTab'));
		await f.click('#fpTab [data-tab="gear"]'); f = await until(() => !!document.getElementById('fpShelf')); await sleep(300);
		const t1 = await look(f), svg = await S();
		ok('8. two hours\' way to a free port: prices in SU, the galaxy\'s day moved on, saved', Math.abs(t1.day - (d0 + 2 / 24)) < 1e-9 && t1.m.port.k == 'free' && /free port/.test(t1.at) && / SU/.test(await f.evaluate(() => document.querySelector('.fp-buy').textContent)) && svg['rifthelm-merc-1'].port.k == 'free' && Math.abs(svg['rifthelm-galaxy'].day - (d0 + 2 / 24)) < 1e-9, t1.at);
		await shot('4-freeport');
		/* Contraband listed (put in the stock here: it is only won against people) */
		const cb = await f.evaluate(() => { const G = FpDebug.Gr, m = FpDebug.game.m, k = G.key(G.ref('carbine', 'cb', m.origin)); m.stock[k] = 1; return k });
		await f.click('#fpTab [data-tab="black"]'); f = await until(() => !!document.getElementById('fpSell'));
		await f.fill('#fpSellN', '2000'); const fee = await f.evaluate(() => document.getElementById('fpFee').textContent);
		await f.click('#fpList'); f = await until(() => /^Listed/.test(document.getElementById('fpMsg').textContent)); await sleep(400);
		const l1 = await look(f), sv2 = await S();
		ok('9. a Contraband carbine listed: the 2% fee shown and paid, the item out of the save, the listing in the galaxy record', /Fee: 40 /.test(fee) && !l1.m.stock[cb] && sv2['rifthelm-galaxy'].world.listings.length == 1 && sv2['rifthelm-galaxy'].world.listings[0].price == 2000 && !sv2['rifthelm-merc-1'].stock[cb] && await f.evaluate(() => document.querySelectorAll('#fpMine .fp-ware').length) == 1, {fee, l: l1.list});
		await shot('5-black');
		/* a second mercenary buys it */
		await load('&mercs=1'); f = await make(1, 'Tov Anders');
		await f.click('#fpMarket'); f = await until(() => !!document.getElementById('fpTab')); await f.click('#fpTab [data-tab="black"]'); f = await until(() => !!document.querySelector('#fpBlack [data-take]'));
		const b0 = await look(f); await shot('6-buyer'); await f.click('#fpBlack [data-take]'); f = await until(() => /^Bought 1/.test(document.getElementById('fpMsg').textContent)); await sleep(400);
		const b1 = await look(f);
		ok('10. another mercenary of the galaxy buys it: the item theirs, the price paid', b1.m.id == 'm2' && b1.m.stock[cb] == 1 && Math.round(b0.m.wallet[code] - b1.m.wallet[code]) == 2000 && b1.list[0].st == 'sold', b1.list);
		/* the seller, next time */
		const own0 = (await S())['rifthelm-merc-1'].wallet[code];
		await load('&mercs=1'); f = await until(() => !!document.querySelector('#ovBody button[data-play="0"]')); await f.click('#ovBody button[data-play="0"]'); f = await until(() => !!document.getElementById('fpMarket')); await sleep(400);
		const s1 = await look(f), news = await f.evaluate(() => (document.querySelector('.fp-news') || {}).textContent);
		ok('11. the seller, next played, is paid and told', Math.round(s1.m.wallet[code] - own0) == 2000 && /Sold on the black market: Pulse carbine · Contraband/.test(news || '') && s1.list[0].st == 'done' && s1.m.lists.length == 0, {news, l: s1.list});
		/* a battle leaves the mercenary behind that front */
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer'); f = await until(() => !!document.getElementById('fpDeploy'));
		await f.click('#fpMarket'); f = await until(() => !!document.getElementById('fpTab')); const noGo = await f.evaluate(() => !document.getElementById('fpToTravel')); await f.click('#fpBack'); f = await until(() => !!document.getElementById('fpDeploy'));
		await f.click('#fpDeploy'); f = await until(() => window.FpBattle && !document.getElementById('fpBattle').hidden); await sleep(500);
		await f.evaluate(() => { const d = FpBattle; d.S.over = d.S.t; d.S.winner = 'A'; d.S.how = 'time'; d.finish(false) }); f = await until(() => !!document.getElementById('fpSlip')); await sleep(300);
		await f.click('#fpDone'); f = await until(() => !!document.getElementById('fpMarket')); await f.click('#fpMarket'); f = await until(() => !!document.getElementById('fpAt')); await f.click('#fpTab [data-tab="gear"]'); f = await until(() => !!document.getElementById('fpShelf'));
		const fr1 = await look(f);
		ok('12. the market open from a contract (its way back to it, no travel); after the battle the mercenary is at the port behind that front, at 40% over', noGo && fr1.m.port.k == 'front' && /behind the front, held by the /.test(fr1.at) && /40%/.test(fr1.at), fr1.at);
		await shot('7-front');
		ok('13. no errors', errs.length == 0, errs.slice(0, 5));
		/* on a phone, in German (the longest words) */
		const sv3 = await S(); sv3.rifthelm = Object.assign({}, sv3.rifthelm, {settings: Object.assign({}, sv3.rifthelm && sv3.rifthelm.settings, {lang: 'de'})}); sv3['rifthelm-fp-settings'] = Object.assign({}, sv3['rifthelm-fp-settings'], {lang: 'de'});   /* (0.9.0: Flashpoint's own language) */
		const ph = await br.newContext({viewport: {width: 390, height: 760}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
		const pp = await ph.newPage(); pp.on('pageerror', e => errs.push(String(e)));
		await pp.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pp.evaluate(([s, u]) => { window.SAVES = s; go(u) }, [sv3, URL0]);
		const fp = () => pp.frames().find(x => x.name() == 'A'), pu = async t => { for (let i = 0; i < 300; i++) { const x = fp(); if (x && await x.evaluate(t).catch(() => false)) return x; await sleep(100) } return null };
		let g = await pu(() => !!document.getElementById('fpMarket')); await g.evaluate(() => document.getElementById('fpMarket').click()); g = await pu(() => !!document.getElementById('fpShelf'));
		const wide = async n => { if (SHOTS) await pp.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}); return g.evaluate(() => { const c = document.querySelector('.card'); return c.scrollWidth - c.clientWidth }) };
		const o = [await wide('8-phone')]; const de = await g.evaluate(() => document.getElementById('ovT').textContent);
		await g.evaluate(() => document.getElementById('fpShelf').scrollIntoView()); await wide('9-phone-shelf');
		for (const t of ['exch', 'black']) { await g.evaluate(t => document.querySelector('#fpTab [data-tab="' + t + '"]').click(), t); await sleep(200); o.push(await wide('10-phone-' + t)) }
		ok('14. on a phone, in German: nothing on the three tabs wider than the screen', o.every(x => x <= 1) && de == 'Markt', {o, de});
		ok('15. no errors on the phone', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
