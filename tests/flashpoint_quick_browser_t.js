/* Flashpoint's quick match (docs/plan-flashpoint-stage-d.md Part D6, its second half), by the screens a player uses, in Chromium (Playwright): three
   pages, each the game as the Rudolf OS desktop opens it and each its own account, through the Node relay (tools/duel-relay/relay.mjs on
   loopback). Find a battle: the first hosts, the second is sent to them; the wait told to both; it starts by itself; a third sent into it; the
   slips (no tour, retainer or port changed by it); the next battle; a line lost and gone back into; the host leaving; Team deathmatch and
   Dreadnought; in Russian on a phone; no relay at all.
     node tests/flashpoint_quick_browser_t.js [PORT] [SHOTDIR]   (uses PORT and PORT+1) */
const {notice} = require('./notices.js');
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8770), RELAY = PORT + 1, TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpq-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 1200) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* the desktop: saves, and the LAN game service's answers (window.SEATS: as 1.6.4 says it; none: before) */
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" allow="gamepad" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.LANLOG=[];window.SEATS=16;
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*'),k=m.game;
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[k]===undefined?null:JSON.parse(JSON.stringify(SAVES[k]))});else if(m.op=='save'){if(m.data===null)delete SAVES[k];else SAVES[k]=JSON.parse(JSON.stringify(m.data));reply({})}
 else if(m.op=='lanHost'){LANLOG.push(['host',m.ver,m.room]);reply(Object.assign({url:'ws://127.0.0.1:0/',code:'DENAAA',name:'den'},SEATS?{seats:SEATS}:{}))}
 else if(m.op=='lanFind'){LANLOG.push(['find',m.room]);reply({games:[{name:'den <b>',url:'ws://127.0.0.1:0/',code:'DENAAA',ver:window.LANVER||'?'},{name:'old',url:'ws://127.0.0.1:0/',code:'DENBBB',ver:'0.1.0'}]})}
 else if(m.op=='lanStop'){LANLOG.push(['stop']);reply({})}});
const q=new URLSearchParams(location.search);document.getElementById('A').src='www/flashpoint/index.html?game=flashpoint&debug&fast'+(q.has('norelay')?'':'&relay=ws://127.0.0.1:${RELAY}/');</script>`);
const errs = [];
(async () => {
	const relay = (p, more) => spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--host', '127.0.0.1', '--port', String(p)].concat(more || []), {stdio: 'ignore'});
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}), rel = relay(RELAY);
	await sleep(900);
	const br = await chromium.launch();
	try {
		const open = async (name, power, o) => { o = o || {}; const ctx = await br.newContext({viewport: o.view || {width: 960, height: 640}, locale: o.locale}), pg = await ctx.newPage();
			pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/pointer ?lock|WebSocket connection/i.test(m.text())) errs.push(name + ': ' + m.text()) }); pg.on('pageerror', e => errs.push(name + ': ' + String(e)));
			await pg.goto(`http://127.0.0.1:${PORT}/desk.html${o.norelay ? '?norelay' : ''}`); const x = {pg, name, ctx, fr: () => pg.frames().find(f => f.name() == 'A')};
			x.until = async (test, arg, tries) => { for (let i = 0; i < (tries || 400); i++) { const f = x.fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } return null };
			x.has = (sel, tries) => x.until(s => { const e = document.querySelector(s); return !!e && !document.getElementById('ov').hidden }, sel, tries); x.click = async sel => { await x.has(sel); await x.fr().click(sel) };
			x.ev = (f, a) => x.fr().evaluate(f, a); x.text = () => x.ev(() => document.getElementById('ov').hidden ? '' : document.getElementById('ov').innerText); x.says = (re, tries) => x.until(r => new RegExp(r, 'i').test(document.getElementById('ov').hidden ? '' : document.getElementById('ov').innerText), re, tries);
			x.shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 88}) } };
			let f = await x.until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
			f = await x.until(() => document.querySelectorAll('#ovBody button[data-id]').length > 3); await f.evaluate(i => document.querySelectorAll('#ovBody button[data-id]')[i].click(), power);
			f = await x.until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', name); await f.click('#fpStart'); await x.has('#fpContracts');
			x.me = () => x.ev(() => { const m = FpDebug.game.m; return JSON.parse(JSON.stringify({w: m.wallet, rep: m.rep, rec: m.rec, port: m.port, stock: m.stock, day: FpDebug.game.gal.day, wars: (FpDebug.game.gal.world.warEvents || []).length + (FpDebug.game.gal.world.assaults || []).length, ret: m.retainer || null})) });
			x.saved = () => pg.evaluate(() => JSON.stringify(SAVES[Object.keys(SAVES).find(k => /merc-1$/.test(k))] || null)); return x };
		const inBattle = x => x.until(() => window.FpBattle && FpBattle.S && !document.getElementById('fpBattle').hidden && FpBattle.S.t > 0.5), fresh = x => x.ev(() => { window.FpBattle = null });
		const N = await open('Nobody', 1, {norelay: true}); await N.click('#fpTogether'); await N.has('#fpOpen'); const nt = await N.text(), no = await N.ev(() => [document.getElementById('fpQuick').disabled, document.getElementById('fpQMode').disabled]); await N.shot('0-no-relay'); await N.ctx.close();
		ok('1. no relay set up: quick match is there, off, and says why', no.join() == 'true,true' && /Quick match/i.test(nt) && /Online: not set up yet/.test(nt), nt);
		const H = await open('Hana Vey', 0), G = await open('Bo Rask', 4), room = (x, f) => x.ev(f), soon = s => H.ev(s => { FpDebug.PLAY.room.starts = performance.now() / 1000 + s }, s);   /* (the minute is flashpoint_quick_t.js's to wait for) */
		await H.click('#fpTogether'); await H.has('#fpQuick'); const tg = await H.text(); await H.shot('1-together'); await H.click('#fpQuick'); await H.says('Your game runs this battle'); const h1 = await H.text(), hb = await H.ev(() => [...document.querySelectorAll('#ov button')].map(b => b.textContent.trim()).join('|')); await H.shot('2-room-host-alone');
		ok('2. Find a battle: nobody else looking, so this game hosts, and is told so; when it starts; nothing to choose but the fitting', /It starts with sixteen people/.test(tg) && /The battle starts in (5\d|60) s/.test(h1) && /and 7 bots/.test(h1) && hb == 'Fitting|Leave' && !(await H.ev(() => document.getElementById('fpRoomCode'))) && /Frostgate Crag/.test(h1), [h1, hb]);
		await G.click('#fpTogether'); await G.click('#fpQuick'); await G.says('Hana Vey'); await H.says('Bo Rask'); await G.says('The battle starts in'); const g1 = await G.text(); await G.shot('3-room-guest'); await H.shot('4-room-host');
		const same = [await H.ev(() => JSON.stringify(Object.assign({}, FpDebug.PLAY.room.plan, {cap: null}))), await G.ev(() => JSON.stringify(Object.assign({}, FpDebug.PLAY.room.plan, {cap: null})))]; ok('3. the next to look is sent there: the same battle and wait told, a side each, the fixed rules', same[0] == same[1] && /Bots: Pilot · Gear: Advanced at most · Friendly fire: off/.test(g1) && /ends no tour and no retainer/.test(g1) && !/Fight on this side/i.test(g1) && !(await G.ev(() => document.getElementById('fpLbReady'))), g1);
		ok('4. no chat between strangers: no button, no lines', !(await G.ev(() => FpDebug.Cht.live())) && !(await H.ev(() => FpDebug.Cht.live())));
		/* the fitting from the room, and back; the wait goes on */
		await H.click('#fpLbFit'); await H.has('#fpSlotList'); const s0 = await H.ev(() => FpDebug.PLAY.room.starts); await H.click('#fpDone'); await H.has('#fpLbCount'); const s1 = await H.ev(() => FpDebug.PLAY.room.starts); await H.click('#fpLbFit'); await H.has('#fpSlotList');
		/* a tour of the host's, a retainer of the guest's with the power they are given to fight against */
		await H.ev(() => { FpDebug.game.m.tour = {a: 'x', war: 'x', system: 'x', world: 'x', side: FpDebug.PLAY.room.plan.side, code: 'X', from: 1, n: 0, su: 0} }); await G.ev(() => { const g = FpDebug.game; g.m.retainer = {p: FpDebug.PLAY.room.plan.side, code: 'X', from: g.gal.day, paid: g.gal.day, n: 0, su: 0} }); const hm = await H.me(), gm = await G.me();
		await soon(1.5); await inBattle(H); await inBattle(G); await G.until(() => !FpBattle.me.bot); await sleep(2500); await H.shot('5-battle-host'); await G.shot('6-battle-guest');
		const b = [await H.ev(() => [FpBattle.S.mode, FpBattle.me.id, FpBattle.S.diff, !!FpBattle.S.ff, FpBattle.S.units.map(u => u.name).join()]), await G.ev(() => [FpBattle.S.mode, FpBattle.me.id, FpBattle.S.diff, !!FpBattle.S.ff, FpBattle.S.units.map(u => u.name).join()])];
		ok('5. it starts by itself, with the host at their fitting: the same sixteen on both pages', s0 === s1 && b[0].slice(0, 4).join() == 'koth,A1,pilot,false' && b[1][1] == 'B1' && b[0][4] == b[1][4], b);
		/* a third, sent into it */
		const T = await open('Ines Oka', 2); await T.click('#fpTogether'); await T.click('#fpQuick'); await inBattle(T); const tin = await T.until(() => !FpBattle.me.bot, null, 500); ok('6. a third looks while it is on, and is fighting in it at a bot\'s next clone', !!tin && (await H.ev(() => FpDebug.PLAY.room.list().length)) == 3); await T.shot('7-battle-late'); await sleep(2500);
		await H.ev(() => { FpBattle.S.hull.B = 0; FpBattle.S.over = 2; FpBattle.S.winner = 'A'; FpBattle.S.how = 'sunk' }); await H.has('#fpSlip', 250); await G.has('#fpSlip', 250); await T.has('#fpSlip', 250); const hs = await H.text(), gs = await G.text(), h2 = await H.me(), g2 = await G.me(), tour = await H.ev(() => !!FpDebug.game.m.tour), sum = w => Object.values(w).reduce((a, x) => a + x, 0); await H.shot('8-slip-host'); await G.shot('9-slip-guest');
		ok('7. the slips: paid as for the side each was given; the tour and the retainer stand, though fought against; nobody is moved to another port', /Victory/.test(hs) && /Defeat/.test(gs) && sum(h2.w) > sum(hm.w) && tour && g2.ret && !/Your retainer/.test(gs) && JSON.stringify(h2.port) == JSON.stringify(hm.port) && JSON.stringify(g2.port) == JSON.stringify(gm.port), {hs, gs, tour, ret: g2.ret});
		/* the next battle waits for the host */
		await G.click('#fpDone'); const w = await G.says('The host is not back in the room yet'); const ga = await G.text(); await G.shot('10-host-away'); await fresh(H); await fresh(G); const seed = JSON.parse(same[0]).seed; await H.click('#fpDone'); await H.says('The battle starts in'); await G.says('The battle starts in'); const p2 = await H.ev(() => FpDebug.PLAY.room.plan.seed);
		await soon(1); await inBattle(H); await inBattle(G); await G.until(() => !FpBattle.me.bot); const who = await H.ev(() => FpBattle.S.units.filter(u => !u.bot).map(u => u.name).sort().join()); ok('8. the next one waits for the host (who is not said to be choosing it), and is another battle; the third, still at their slip, is not taken from it', !!w && !/is choosing/.test(ga) && p2 != seed && who == 'Bo Rask,Hana Vey' && (await T.ev(() => !!document.getElementById('fpSlip') && !document.getElementById('ov').hidden)), {who, seed, p2});
		await T.click('#fpDone'); await fresh(T); const t2 = await inBattle(T); ok('9. ...and is in it once back in the room', !!t2); await T.ev(() => { FpDebug.closeRoom(); FpDebug.home() });
		/* a line lost */
		await sleep(2500); await G.ev(() => FpDebug.PLAY.room.room.end('lost')); await G.has('#fpBackIn'); await fresh(G); await G.click('#fpBackIn'); const bk = await inBattle(G) && await G.until(() => FpBattle.me && !FpBattle.me.bot && FpBattle.me.id == 'B1', null, 500); ok('10. a line lost, and back into the same place', !!bk && (await G.ev(() => FpDebug.PLAY.room.quick === true)));
		/* the host leaves */
		await sleep(1500); const g3 = await G.me(); await H.ev(() => FpBattle.pause()); await H.click('#fpLeave'); await H.click('#fpLeave'); await H.has('#fpSlip'); await G.has('#fpSlip'); const gl = await G.text(), g4 = await G.me(); ok('11. the host leaves: the guest is paid for the time fought, no standing moved, their retainer theirs still', /cut short/i.test(gl) && JSON.stringify(g3.rep) == JSON.stringify(g4.rep) && g4.ret && g4.rec.battles == g3.rec.battles + 1, gl);
		for (const x of [H, G]) { await x.ev(() => { FpDebug.game.m.tour = FpDebug.game.m.retainer = null }); await x.click('#fpDone') }   /* (made up above: home would settle them) */
		/* the other two kinds */
		for (const [mode, name, n] of [['tdm', 'Team deathmatch', 12], ['dread', 'Dreadnought', 13]]) { await fresh(H); await fresh(G); for (const x of [H, G]) { await x.click('#fpTogether'); await x.has('#fpQMode'); await x.fr().selectOption('#fpQMode', mode); await x.click('#fpQuick'); await x.says('The battle starts in') } await H.says('Bo Rask'); const t = await G.text(); await H.shot(n + '-' + mode + '-room'); await soon(1); await inBattle(H); await inBattle(G); await G.until(() => !FpBattle.me.bot); await sleep(2000); await G.shot(n + '-' + mode + '-battle'); const m = await G.ev(() => FpBattle.S.mode); ok(n + '. ' + name + ' by quick match', m == mode && t.includes(name + ' · '), [m, t]); await G.ev(() => { FpDebug.closeRoom() }); await H.ev(() => { FpDebug.closeRoom() }); for (const x of [H, G]) await x.click('#fpDone') }
		/* in Russian, on a phone */
		const R = await open('Ines', 2, {locale: 'ru-RU', view: {width: 390, height: 780}}), wide = () => R.ev(() => { const c = document.querySelector('.card'); return [c.scrollWidth, c.clientWidth, document.getElementById('ov').innerText] }); await R.click('#fpTogether'); await R.has('#fpQuick'); const w1 = await wide(); await R.shot('14-russian-phone'); await R.click('#fpQuick'); await R.has('#fpLbFit'); await sleep(700); const w2 = await wide(); await R.shot('15-russian-phone-room');
		ok('14. in Russian on a phone, before and in the room: no wider than the screen', w1[0] <= w1[1] + 1 && w2[0] <= w2[1] + 1 && /Быстрый бой/i.test(w1[2]) && /Бой начнётся через/.test(w2[2]) && !/quick match|battle/i.test(w2[2]), [w1, w2]);
		await R.click('#fpLbLeave'); ok('15. leaving goes back to where it was asked for', !!(await R.has('#fpQuick')) && (await R.ev(() => !FpDebug.PLAY.room && !FpDebug.PLAY.clock)));
		ok('16. no errors on any page', !errs.length, errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL the test itself - ' + (e && e.stack || e)); console.log(errs.slice(0, 5)); for (const c of br.contexts()) for (const p of c.pages()) console.log(await p.frames().find(f => f.name() == 'A').evaluate(() => document.getElementById('ov').hidden ? '(no card)' : document.getElementById('ov').innerText.slice(0, 300)).catch(String)) } finally { await br.close(); srv.kill(); rel.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
