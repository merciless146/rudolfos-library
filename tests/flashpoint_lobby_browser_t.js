/* Flashpoint 0.39.0 (docs/plan-flashpoint-stage-d.md Part D4): playing together, by the screens a player uses, in Chromium (Playwright):
   two or three pages, each the game as the Rudolf OS desktop opens it and each its own account, through the Node relay
   (tools/duel-relay/relay.mjs on loopback). The room opened and joined by its code, sides, the rules, ready, the start; the battle's end
   and both slips, the war's mark in the host's save only; a guest cut off who goes back in, one who does not, one removed; the host
   leaving; a room on the local network through a stand-in for Rudolf OS's service, on an older one too; no relay at all; a name that is
   markup; the names hidden; a phone's screen in German.
     node tests/flashpoint_lobby_browser_t.js [PORT] [SHOTDIR]   (uses PORT to PORT+2) */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8750), RELAY = PORT + 1, LAN = PORT + 2, TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpl-'));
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
 else if(m.op=='lanHost'){LANLOG.push(['host',m.ver,m.room]);reply(Object.assign({url:'ws://127.0.0.1:${LAN}/',code:'DENAAA',name:'den'},SEATS?{seats:SEATS}:{}))}
 else if(m.op=='lanFind'){LANLOG.push(['find',m.room]);reply({games:[{name:'den <b>',url:'ws://127.0.0.1:${LAN}/',code:'DENAAA',ver:window.LANVER||'?'},{name:'old',url:'ws://127.0.0.1:${LAN}/',code:'DENBBB',ver:'0.1.0'}]})}
 else if(m.op=='lanStop'){LANLOG.push(['stop']);reply({})}});
const q=new URLSearchParams(location.search);document.getElementById('A').src='www/flashpoint/index.html?game=flashpoint&debug&fast'+(q.has('norelay')?'':'&relay=ws://127.0.0.1:${RELAY}/');</script>`);
const errs = [];
(async () => {
	const relay = (p, more) => spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--host', '127.0.0.1', '--port', String(p)].concat(more || []), {stdio: 'ignore'});
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}), rel = relay(RELAY), lan = relay(LAN, ['--lan', 'DENAAA']);
	await sleep(900);
	const br = await chromium.launch();
	try {
		const open = async (name, power, o) => { o = o || {}; const ctx = await br.newContext({viewport: o.view || {width: 960, height: 640}, locale: o.locale}), pg = await ctx.newPage();
			pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock|WebSocket connection/i.test(m.text())) errs.push(name + ': ' + m.text()) }); pg.on('pageerror', e => errs.push(name + ': ' + String(e)));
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
		const inBattle = x => x.until(() => window.FpBattle && !document.getElementById('fpBattle').hidden && FpBattle.S.t > 0.5), fresh = x => x.ev(() => { window.FpBattle = null });
		const H = await open('Hana Vey', 0), G = await open('Bo Rask', 4); await G.ev(() => { FpDebug.game.m.name = '<i>Bo</i> Rask' });   /* (as a changed game might say it) */
		/* the way in, and the room */
		await H.click('#fpContracts'); await H.click('#fpTogether'); await H.has('#fpOpen'); await H.shot('1-together'); await H.fr().selectOption('#fpSize', '16'); await H.click('#fpOpen');
		const code = await H.has('#fpRoomCode') && await H.ev(() => document.getElementById('fpRoomCode').textContent), alone = await H.text();
		ok('1. from the board to a room of one\'s own: its code, and leave to start alone', /^[A-Z2-9]{6}$/.test(code) && /start alone/.test(alone) && /and 7 bots/.test(alone), {code, alone});
		await G.click('#fpTogether'); await G.has('#fpCode'); await G.fr().fill('#fpCode', 'zz9'); await G.click('#fpJoin'); const bad = await G.text(); await G.fr().fill('#fpCode', 'ZZZZ99'); await G.click('#fpJoin'); const none = await G.says('no battle with that code');
		await G.has('#fpCode'); await G.fr().fill('#fpCode', code.toLowerCase()); await G.pg.keyboard.press('Enter'); await G.has('#fpLbReady'); await G.says('Hana Vey'); await H.says('Rask');
		const lh = await H.text(), lg = await G.text(), tags = [await H.ev(() => document.querySelectorAll('#fpCols i i, #fpCols .fp-pers b').length), await H.ev(() => PLAYNAMES = FpDebug.PLAY.room.list().map(p => p.name + p.side).join())];
		ok('2. half a code and a wrong one are told so; the right one, typed small, joins: both see both, a side each, a name\'s markup gone', /six letters/.test(bad) && !!none && /not ready/.test(lh) && /host/.test(lg) && tags[0] == 0 && tags[1] == 'Hana VeyA,iBo/i RaskB', {bad, tags});
		/* the rules and the contract, as the guest sees them */
		await G.click('#fpLbReady'); await H.says('Everyone is ready'); const r1 = await H.ev(() => FpDebug.PLAY.room.allReady());
		await H.fr().check('#fpLbF'); await H.fr().selectOption('#fpLbG', 'adv'); await H.fr().selectOption('#fpLbD', 'rookie'); await G.says('Friendly fire: on'); await G.says('Bots: Rookie'); await sleep(400); const rg = await G.text(), r2 = await H.ev(() => FpDebug.PLAY.room.allReady());
		ok('3. ready; the host changes the rules: the guest is told them, and is asked again', r1 && !r2 && /Advanced at most/.test(rg) && /Bots: Rookie/.test(rg) && /Frostgate Crag/.test(rg) && /not used up/.test(rg), rg);
		await H.shot('2-room-host'); await G.shot('3-room-guest');
		/* the sides, and the names hidden */
		await G.click('[data-side="A"]'); await H.until(() => FpDebug.PLAY.room.list().every(p => p.side == 'A')); await G.until(() => FpDebug.PLAY.room.list().every(p => p.side == 'A')); await sleep(300); await G.click('[data-side="B"]'); await H.until(() => FpDebug.PLAY.room.list()[1].side == 'B');
		await G.fr().check('#fpLbN'); const hid = await G.text(); await G.fr().uncheck('#fpLbN'); ok('4. a guest changes sides and back; the others\' names hidden show as Player and a number', !/Hana/.test(hid) && /Player 1/.test(hid) && /Rask/.test(hid) && /Hana/.test(await G.text()), hid);
		/* the fitting from the room, and back */
		await G.click('#fpLbFit'); await G.has('#fpSlotList'); await G.click('#fpDone'); const back = await G.has('#fpLbReady'); ok('5. the fitting from the room, and back to it', !!back && (await H.ev(() => FpDebug.PLAY.room.list().length)) == 2);
		/* the battle: the host asked, since not everyone is ready */
		const h0 = await H.me(), g0 = await G.me(); await H.click('#fpLbStart'); const sure = await H.says('not everyone is ready'); await H.click('#fpLbStart'); await inBattle(H); await inBattle(G); await G.until(() => !FpBattle.me.bot);
		const same = [await H.ev(() => [FpBattle.S.ff, FpBattle.S.diff, FpBattle.S.units.map(u => u.name).join()]), await G.ev(() => [FpBattle.S.ff, FpBattle.S.diff, FpBattle.S.units.map(u => u.name).join()])];
		ok('6. the start: the same battle on both, by the room\'s rules', !!sure && same[0][0] === true && same[0][1] == 'rookie' && JSON.stringify(same[0]) == JSON.stringify(same[1]), same);
		/* friendly fire, by the host's own blast, on a bot of their side */
		await H.ev(() => { const S = FpBattle.S, me = FpBattle.me, b = S.units.find(u => u.side == 'A' && u.bot && u.state == 'alive'); b.phase = 0; b.hp = 1; b.sh = 0; window.BOT = b.name; S.nades.push({side: 'A', from: me.id, x: b.x, y: b.y + 0.6, z: b.z, vx: 0, vy: 0, vz: 0, t0: S.t - 99}) }); await sleep(700);
		const ff = await H.ev(() => ({ff: FpBattle.me.pts.ff, k: FpBattle.me.pts.kills, radio: FpBattle.g.radio.map(r => r.text).join('|'), bot: BOT})); ok('7. friendly fire: one of their own brought down is no kill, and is said, with its fine', ff.ff == 1 && ff.k == 0 && ff.radio.includes('Friendly fire: you brought down ' + ff.bot), ff);
		/* the end */
		await H.ev(() => { const S = FpBattle.S, u = S.units.find(q => q.id == 'B1'); u.pts.kills = 4; S.t += 0; S.hull.A = 0; S.over = S.t; S.winner = 'B'; S.how = 'sunk' }); await H.has('#fpSlip', 200); await G.has('#fpSlip', 200);
		const h1 = await H.me(), g1 = await G.me(), sh = await H.text(), sg = await G.text(), sum = w => Object.values(w).reduce((a, x) => a + x, 0); await H.shot('4-slip-host'); await G.shot('5-slip-guest');
		ok('8. the end: a defeat on the host\'s slip, with the fine; a victory on the guest\'s, for the other power and in its currency, ×0.75', /Defeat/.test(sh) && /Friendly fire: 1 brought down/i.test(sh) && /Victory/.test(sg) && /Won: \+100%/i.test(sg) && /× 0\.75/.test(sg) && g1.rec.wins == g0.rec.wins + 1 && h1.rec.wins == h0.rec.wins && sum(g1.w) > sum(g0.w), {sh, sg});
		ok('9. the war\'s mark in the host\'s galaxy only; the guest\'s own clock moves on two hours, and they are where they were', g1.wars == g0.wars && Math.abs(g1.day - (g0.day + 2 / 24)) < 1e-9 && JSON.stringify(g1.port) == JSON.stringify(g0.port) && Math.abs(h1.day - (h0.day + 2 / 24)) < 1e-9 && !/War effort/i.test(sg), {h0: h0.wars, h1: h1.wars, g0: g0.wars, g1: g1.wars});
		const sv = await G.saved(); ok('10. ...and it is in the guest\'s save', sv && sv.includes('"battles":' + g1.rec.battles), sv && sv.slice(0, 200));
		/* another battle; the guest's line drops, and they go back in */
		await H.click('#fpDone'); await G.click('#fpDone'); await G.has('#fpLbReady'); await G.click('#fpLbReady'); await H.says('Everyone is ready'); const g2 = await G.me(); await fresh(H); await fresh(G); await H.fr().uncheck('#fpLbF'); await G.says('Friendly fire: off'); await G.click('#fpLbReady'); await H.says('Everyone is ready');
		await H.click('#fpLbStart'); await inBattle(H); await inBattle(G); await G.until(() => !FpBattle.me.bot); await sleep(2500);
		await H.ev(() => { const u = FpBattle.S.units.find(q => q.id == 'B1'); u.pts.kills = 3 }); await sleep(400); await G.ev(() => FpDebug.PLAY.room.room.end('lost')); const cut = await G.has('#fpBackIn'); await G.shot('6-cut'); const mid = await G.me(); await fresh(G); await G.click('#fpBackIn'); await inBattle(G); const bk = await G.until(() => FpBattle.me && !FpBattle.me.bot && FpBattle.me.id == 'B1' && FpBattle.me.pts.kills >= 3, null, 500);
		ok('11. the line lost: nothing paid yet, and back in to the same place and score', !!cut && !!bk && mid.rec.battles == g2.rec.battles && mid.day == g2.day, {cut: !!cut, bk: !!bk, mid: mid.rec, g2: g2.rec});
		/* lost again, and not gone back to */
		await sleep(1500); await G.ev(() => FpDebug.PLAY.room.room.end('lost')); await G.click('#fpCutPay'); await G.has('#fpSlip'); const g3 = await G.me(), sc = await G.text(); await G.shot('7-cut-pay');
		ok('12. ...not gone back to: paid for the time fought, no win or loss, no standing moved', /cut short/i.test(sc) && g3.rec.battles == g2.rec.battles + 1 && g3.rec.wins == g2.rec.wins && JSON.stringify(g3.rep) == JSON.stringify(g2.rep) && sum(g3.w) > sum(g2.w), {sc, a: g2.rep, b: g3.rep});
		/* the host's players' list, someone removed, who cannot come back */
		await G.click('#fpDone'); await G.click('#fpTogether'); await G.has('#fpCode'); await G.fr().fill('#fpCode', code); await fresh(G); await G.click('#fpJoin'); await inBattle(G); await G.until(() => !FpBattle.me.bot, null, 500); await H.ev(() => FpBattle.pause()); await H.click('#fpPlayers'); await H.shot('8-players'); await H.click('#fpPeople [data-out]'); await H.click('#fpPeople [data-out]');
		const gone = await G.says('removed you'); const list = await H.ev(() => FpDebug.PLAY.room.list().length); await G.has('#fpDone', 20) && await G.click('#fpDone'); await G.click('#fpTogether'); await G.has('#fpCode'); await G.fr().fill('#fpCode', code); await G.click('#fpJoin'); await sleep(1500); const again = await G.text();
		ok('13. removed from the host\'s menu: told so, and not let in again', !!gone && list == 1 && !/Ready/.test(again), again);
		/* the host leaves the battle */
		const h4 = await H.me(); await H.ev(() => { if (!document.getElementById('fpLeave')) { document.getElementById('fpPeopleBack') && document.getElementById('fpPeopleBack').click() } }); await H.click('#fpLeave'); await H.click('#fpLeave'); await H.has('#fpSlip'); const h5 = await H.me(), sl = await H.text();
		ok('14. the host leaves: the battle ends, paid for the time, no standing moved, nothing for the war', /You left, and the battle ended/.test(sl) && JSON.stringify(h5.rep) == JSON.stringify(h4.rep) && h5.rec.battles == h4.rec.battles + 1 && (await H.ev(() => !FpDebug.PLAY.room && !FpDebug.PLAY.clock)), sl);
		await H.click('#fpDone'); await H.has('#fpContracts');
		/* the local network */
		const ver = await H.ev(() => /[\d.]+$/.exec(document.querySelector('.build').textContent)[0]); await G.pg.evaluate(v => { window.LANVER = v }, ver);
		await H.pg.evaluate(() => { window.SEATS = 0 }); await H.click('#fpTogether'); await H.fr().check('input[name=fpHow][value=lan]'); await H.click('#fpOpen'); const old = await H.says('hosts up to four'), oldLog = await H.pg.evaluate(() => LANLOG.slice());
		await H.pg.evaluate(() => { window.SEATS = 16; LANLOG.length = 0 }); await H.click('#fpOpen'); await H.has('#fpLbStart'); const lt = await H.text();
		ok('15. on this network: an older Rudolf OS says it holds four, and is stopped again; 1.6.4\'s opens a room, asked for by the game\'s own name', !!old && oldLog.some(l => l[0] == 'stop') && /on this network/i.test(lt) && (await H.pg.evaluate(v => LANLOG.some(l => l[0] == 'host' && l[1] == v && l[2] == 'flashpoint'), ver)), {oldLog, lt});
		await G.ev(() => FpDebug.closeRoom()); await G.ev(() => FpDebug.home()); await G.click('#fpTogether'); await G.has('#fpLan button'); const found = await G.text(), dis = await G.ev(() => document.querySelectorAll('#fpLan button')[1].disabled); await G.shot('9-lan'); await G.click('#fpLan button'); await G.has('#fpLbReady'); await H.says('Rask');
		await G.click('#fpLbReady'); await H.says('Everyone is ready'); await fresh(H); await fresh(G); await H.click('#fpLbStart'); await inBattle(H); const lb = await inBattle(G);
		ok('16. found on the network, another version\'s kept from; joined, and a battle fought through it', /den <b>/.test(found) && /version 0\.1\.0/.test(found) && dis && !!lb, found);
		await G.until(() => !FpBattle.me.bot); await sleep(2500);
		await H.ev(() => { FpBattle.S.hull.B = 0; FpBattle.S.over = FpBattle.S.t; FpBattle.S.winner = 'A'; FpBattle.S.how = 'sunk' }); await H.click('#fpDone'); await H.click('#fpLbLeave'); await H.click('#fpLbLeave'); await H.has('#fpOpen'); let stop = false; for (let i = 0; i < 50 && !stop; i++) { stop = await H.pg.evaluate(() => LANLOG.some(l => l[0] == 'stop')); if (!stop) await sleep(100) }   /* (the page's word to the desktop is on its way when the next screen shows) */
		
		await G.click('#fpDone'); const hl = await G.says('The host left'); ok('17. the host leaves the room: this computer\'s service stopped, the guest told when they look', stop && !!hl, await G.text());
		/* no relay set, in German, on a phone */
		const N = await open('Ines', 2, {norelay: true, locale: 'de-DE', view: {width: 390, height: 780}}); await N.click('#fpTogether'); await N.has('#fpOpen'); await sleep(300); const nt = await N.text(), wide = await N.ev(() => { const c = document.querySelector('.card'); return [c.scrollWidth, c.clientWidth] }), offd = await N.ev(() => [document.querySelector('input[value=online]').disabled, document.getElementById('fpJoin').disabled]); await N.shot('10-german-phone');
		ok('18. no relay set up: online says so plainly and its buttons are off, this network\'s are not; in German, no wider than a phone', /noch nicht eingerichtet/.test(nt) && offd.join() == 'true,true' && wide[0] <= wide[1] + 1, {nt, wide, offd});
		await N.click('#fpOpen'); await N.has('#fpLbStart', 60); const w2 = await N.ev(() => { const c = document.querySelector('.card'); return c ? [c.scrollWidth, c.clientWidth, document.getElementById('ov').innerText] : null }); await N.shot('11-german-room'); ok('19. ...and the room there', w2 && w2[0] <= w2[1] + 1 && /Der Raum/.test(w2[2]), w2);
		ok('20. no errors on any page', !errs.length, errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL the test itself - ' + (e && e.stack || e)); console.log(errs.slice(0, 5)) } finally { await br.close(); srv.kill(); rel.kill(); lan.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
