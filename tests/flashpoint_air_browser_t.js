/* Pilots over a battle (docs/plan-flashpoint-stage-d.md Part D8, its first part), in Chromium (Playwright): two pages, each the game as the
   Rudolf OS desktop opens it and each its own account, and a third whose page holds a pilot's end of the room (fp-room.js pilot(); its fight a
   stand-in: Rifthelm's own is in rifthelm_airfight_browser_t.js), all through the Node relay (tools/duel-relay/relay.mjs on loopback). What the room
   shows of the pilot, the battle under them on both pages, the war's record after it, removal, and the room in Russian on a phone.
     node tests/flashpoint_air_browser_t.js [PORT] [SHOTDIR]   (uses PORT and PORT+1) */
const {notice} = require('./notices.js');
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8971), RELAY = PORT + 1, TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpa-'));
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
const VER = /const BUILD = \{[^}]*version: '([^']+)'/.exec(fs.readFileSync(path.join(TOP, 'apps/rudolf-rifthelm/www/flashpoint/flashpoint.js'), 'utf8'))[1];
const errs = [];
(async () => {
	const relay = (p, more) => spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--host', '127.0.0.1', '--port', String(p)].concat(more || []), {stdio: 'ignore'});
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}), rel = relay(RELAY);
	await sleep(900);
	const br = await chromium.launch();
	try {
		const open = async (name, power, o) => { o = o || {}; const ctx = await br.newContext({viewport: o.view || {width: 960, height: 640}, locale: o.locale}), pg = await ctx.newPage();
			pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/pointer ?lock/i.test(m.text())) errs.push(name + ': ' + m.text()) }); pg.on('pageerror', e => errs.push(name + ': ' + String(e)));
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
		const inBattle = x => x.until(() => window.FpBattle && !document.getElementById('fpBattle').hidden && FpBattle.S.t > 0.5);
		const hud = x => x.ev(() => new Promise(r => { const c = document.getElementById('fpHUD').getContext('2d'), f = c.fillText.bind(c), L = new Set(); c.fillText = (s, x, y) => { L.add(String(s)); f(s, x, y) }; setTimeout(() => { delete c.fillText; r([...L]) }, 700) }));
		const H = await open('Hana Vey', 0), G = await open('Bo Rask', 4), K = await open('Page', 2);
		/* a pilot, on the third page: o what they have done so far, reported while they fly */
		const fly = (code, name) => K.ev(([code, name, url, v]) => { const P = RiftFpRoom.pilot({tr: RiftNet.ws(RiftNet.helloUrl(url, {want: 'join', ver: v, code, proto: 3})), ver: v, code, name, on: (w, a) => { P.log.push(w) }}); P.log = []; P.sum = {fly: [], lost: {A: [0, 0, 0, 0], B: [0, 0, 0, 0]}, hull: {A: 0, B: 0}, stripped: {A: false, B: false}}; setInterval(() => { P.tick(); if (P.sum.fly.length) P.report(P.sum) }, 60); window.Pilot = P }, [code, name, 'ws://127.0.0.1:' + RELAY + '/', VER]);
		/* an assault under way at the first front of the host's board */
		const as = await H.ev(() => { const c = FpDebug.offers().find(x => x.war && !x.mode && !x.free && x.P), g = FpDebug.game, day = Math.floor(g.gal.day), W = g.gal.world, a = RiftAssaults.open(W.assaults || (W.assaults = []), W.warEvents, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day}, W.colonies || []); return a && a.id });
		const orbit = x => x.ev(id => { const a = (FpDebug.game.gal.world.assaults || []).find(q => q.id == id); return a && a.orbit ? [a.orbit.reduce((n, e) => n + e.by, 0), a.attacker] : null }, as);
		await H.click('#fpTogether'); await H.ev(() => { FpDebug.PLAY.pilots = false }); await H.click('#fpOpen'); await H.has('#fpRoomCode'); let code = await H.ev(() => document.getElementById('fpRoomCode').textContent);
		await fly(code, 'Vik'); const no = await K.until(() => window.Pilot.gone() && window.Pilot.gone().why, null, 60); ok('1. a game that takes no pilots lets none into its room, and says so', !!no && await K.ev(() => Pilot.gone().why) == 'bair'); await H.click('#fpLbLeave');
		await H.has('#fpOpen'); await H.ev(() => { FpDebug.PLAY.pilots = true }); await H.click('#fpOpen'); await H.has('#fpRoomCode'); code = await H.ev(() => document.getElementById('fpRoomCode').textContent);
		const pick = await H.ev(id => FpDebug.offers().find(x => x.assault == id && !x.mode).id, as); await H.fr().selectOption('#fpLbC', pick);
		await G.has('#fpTogether'); await G.click('#fpTogether'); await G.has('#fpCode'); await G.fr().fill('#fpCode', code); await G.click('#fpJoin'); await G.has('#fpLbReady'); await H.says('Rask');
		await fly(code, '<img src=x>Vik'); await H.says('Pilots in orbit for'); await G.says('Pilots in orbit for'); const sky = x => x.ev(() => [...document.querySelectorAll('.fp-sky')].map(p => p.innerText.replace(/\s+/g, ' ') + (p.querySelector('img') ? ' IMG' : ''))), s1 = [await sky(H), await sky(G)];
		ok('2. a pilot joins by the room\'s code: named over the battle on both pages, with their side, as text; only the host may remove them', s1.every(L => L.length == 1 && /^Pilots in orbit for .+: img src=xVik/.test(L[0]) && !/IMG/.test(L[0])) && /Remove/.test(s1[0][0]) && !/Remove/.test(s1[1][0]), s1); await H.shot('1-room-host'); await G.shot('1-room-guest');
		const cols = await H.ev(() => document.getElementById('fpCols').innerText); ok('3. ...and takes no soldier\'s place', !/Vik/.test(cols) && (cols.match(/and 7 bots/g) || []).length == 2, cols);
		await H.fr().click('#fpLbN'); const hid = await sky(H); await H.fr().click('#fpLbN'); ok('4. names hidden, a pilot is a number too', /: Player 17/.test(hid[0]), hid);
		await K.until(() => Pilot.mode == 'koth'); await K.ev(() => Pilot.choose('B')); await G.until(() => FpDebug.PLAY.room.flyers()[0].side == 'B'); const c0 = await orbit(H);
		await G.click('#fpLbReady'); await H.says('Everyone is ready'); await H.click('#fpLbStart'); await inBattle(H); await inBattle(G); await G.until(() => !FpBattle.me.bot); await K.until(() => !!Pilot.ground);
		await K.ev(() => { Pilot.sum.fly = [16] }); await G.until(() => FpBattle.S.orbit && FpBattle.S.orbit.air); await sleep(500); const t1 = [await hud(H), await hud(G)];
		ok('5. the battle under them: on the HUD, their side\'s "Our pilots in orbit", the other\'s "Their pilots"', t1[0].includes('Their pilots in orbit: 1') && t1[1].includes('Our pilots in orbit: 1'), t1);
		const b0 = await H.ev(() => FpBattle.S.orbit.c); await K.ev(() => { Pilot.sum.lost.A = [2, 1, 1, 0]; Pilot.sum.stripped.A = true; Pilot.sum.hull.A = 0.02 }); await G.until(() => FpBattle.S.stripped.A); await sleep(500); const b1 = await H.ev(() => [FpBattle.S.orbit.c, FpBattle.S.hull.A]), t2 = [await hud(H), await hud(G)]; await H.shot('2-battle-host'); await G.shot('2-battle-guest');
		ok('6. what they do above is seen below, on both pages: the control moved, the ship\'s shields down', Math.abs(b0 - b1[0] - 0.25) < 0.01 && t2[0].some(s => /Our ship's shields are down/.test(s)) && t2[1].some(s => /Their ship's shields are down/.test(s)), [b0, b1, t2[0]]);
		await H.ev(() => { const S = FpBattle.S; S.calls.A.drop = 1; RiftFpStrike.call(S, 'A', 'drop', 12, 40, null, RiftFpBattle.API) }); const mark = await K.until(() => Pilot.ground.marks.some(m => m.kind == 'drop' && m.side == 'A' && m.x == 12 && m.z == 40), null, 60), gr = await K.ev(() => ({n: Pilot.log.filter(x => x == 'ground').length, h: Pilot.ground.hull.A, w: Pilot.brief.world})); ok('7. the pilot hears of the battle, and of what its squads call', !!mark && gr.n > 8 && gr.h < 1 && !!gr.w, gr);
		/* both pages out of view would stop their drawing, not the battle: the host's is, here */
		const cover = await H.ctx.newPage(); await cover.goto('about:blank'); await cover.bringToFront(); const n0 = await K.ev(() => Pilot.log.filter(x => x == 'ground').length); await sleep(3000); const n1 = await K.ev(() => Pilot.log.filter(x => x == 'ground').length); await cover.close(); ok('8. the host\'s page out of view, the orbit still hears the ground', n1 - n0 >= 8, n1 - n0);
		await H.ev(() => { const S = FpBattle.S; S.over = S.t; S.winner = 'B'; S.how = 'time' }); await H.has('#fpSlip', 250); await G.has('#fpSlip', 250); const c1 = await orbit(H), mine = await orbit(G), moved = await H.ev(() => [FpBattle.S.orbit.moved, FpDebug.PLAY.room.role]);
		ok('9. what they did to the orbit is in the host\'s war afterwards, and only there', !c0[0] && Math.abs(Math.abs(c1[0]) - Math.abs(moved[0])) < 1e-6 && Math.abs(moved[0]) > 0.15 && mine === null, [c0, c1, mine, moved]);
		await H.click('#fpDone'); await G.click('#fpDone'); await H.has('#fpLbStart'); await K.until(() => Pilot.phase == 'lobby'); await H.says('Pilots in orbit for'); await H.fr().click('.fp-sky button'); await sleep(400); const foc = await H.ev(() => document.activeElement.dataset.out); await H.fr().click('.fp-sky button'); const out = await K.until(() => Pilot.gone(), null, 60), why = await K.ev(() => Pilot.gone() && Pilot.gone().why); await G.until(() => !document.querySelector('.fp-sky'), null, 60);
		ok('10. the battle over, the pilot waits in the room; the host removes them (asked twice, the keyboard staying on the button)', !!out && why == 'bremoved' && foc == '16' && !(await sky(G)).length && !(await sky(H)).length, [why, foc]);
		await fly(code, 'Vik'); const again = await K.until(() => Pilot.gone(), null, 60), w2 = await K.ev(() => Pilot.gone() && Pilot.gone().why); ok('11. ...and they do not come back', !!again && w2 == 'bremoved', w2);
		/* in Russian, on a phone (its own room) */
		await H.click('#fpLbLeave'); await H.fr().click('#fpLbLeave').catch(() => {}); const M = await open('Mira', 0, {view: {width: 390, height: 780}, locale: 'ru-RU'}); await M.ev(() => { FpDebug.PLAY.pilots = true }); await M.click('#fpTogether'); await M.click('#fpOpen'); await M.has('#fpRoomCode'); await fly(await M.ev(() => document.getElementById('fpRoomCode').textContent), 'Vik'); await M.has('.fp-sky'); await sleep(300); await M.shot('3-room-phone-ru');
		const fit = await M.ev(() => { const d = document.documentElement, b = document.querySelector('.fp-sky button').getBoundingClientRect(); return {t: document.querySelector('.fp-sky').innerText, over: d.scrollWidth - d.clientWidth, right: b.right, h: b.height} }); ok('12. in Russian on a phone it fits', /Пилоты на орбите/.test(fit.t) && fit.over <= 0 && fit.right <= 390, fit);
		ok('13. no errors on any page', !errs.length, errs.slice(0, 6));
	} catch (e) { ok('(error) ' + (e.stack || e), false); }
	finally { await br.close(); srv.kill(); rel.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
