/* Voice on Rifthelm's screens (voiceui.js; docs/plan-flashpoint-stage-d.md Part D11, item 3) in Chromium (Playwright), each page the game as the
   Rudolf OS desktop opens it, through the Node relay on loopback, with a stand-in for the desktop's microphone (micdesk.js): a wing of three.
   Off until turned on; the mark; a key for each channel; who hears and who does not; keys typed that do not talk; mute, a loudness of one's own, the
   host's silencing; the microphone taken back, closed after a while, refused; the open microphone. Then a duel, one of the two on a phone.
     node tests/rifthelm_talk_browser_t.js [PORT]   (uses PORT and PORT+1; SHOTS=folder keeps the pictures) */
const {chromium} = require('playwright'), {notice} = require('./notices.js'), {DESK, TAP} = require('./micdesk.js'), {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8880), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rtalk-')), SHOTS = process.env.SHOTS || W;
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 1400) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden"><button id=b style="position:fixed;left:-99px">b</button><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh;display:block"></iframe><script>
window.SAVES={};${DESK}
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1||m.op=='keys')return;
 const reply=(o,p)=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*',p||[]);
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576,mic:true});else if(m.op=='mic')MIC.op(m,reply);else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [], Q = `debug&relay=ws://127.0.0.1:${RELAY}/`;
async function open(ctx, q) {
	const pg = await ctx.newPage(); await pg.addInitScript(TAP);
	pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/'allow-pointer-lock'/.test(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`); return pg;
}
async function frame(pg, test) { const fr = () => pg.frames().find(f => f.url().includes('/www/index.html')); for (let i = 0; i < 300; i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return fr() }
async function until(f, test, arg, ms) { for (let t = 0; t < (ms || 5000); t += 60) { if (await f.evaluate(test, arg).catch(() => false)) return true; await sleep(60) } return false }
const press = (f, text) => f.evaluate(t => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == t).click(), text);
async function pilot(ctx, name, origin) {
	const pg = await open(ctx, Q); let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="' + origin + '"]');
	f = await frame(pg, () => !!document.getElementById('crStart')); await f.fill('#crName', name); await f.click('#crStart');
	f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked); return {pg, f};
}
async function wing(x, how, code) { await x.f.evaluate(() => RG.pause()); await sleep(250); await press(x.f, 'Wing'); await sleep(250); await x.f.click('#ovBody input[name=wingHow][value=' + how + ']'); if (code) await x.f.fill('#wingCodeIn', code); await press(x.f, 'Start') }
/* the mark, the panel's part of voice, and the last note */
const look = x => x.f.evaluate(() => { const q = s => document.querySelector(s), on = e => e && !e.hidden && e.getClientRects().length ? e.textContent : null, m = q('.vo-mark'), r = m && m.getBoundingClientRect(); return {mark: on(q('.vo-mic')), who: [...document.querySelectorAll('.vo-one')].map(e => e.textContent), turn: on(q('.vo-turn')), more: on(q('.vo-more')), hint: on(q('.ch-voice .ch-hint')), note: on(q('#chat .ch-note')), at: m && !m.hidden ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null} });
const mic = x => x.pg.evaluate(() => ({asks: MIC.asks.slice(), talks: MIC.talks.slice()}));
const hears = (x, hz, ms) => until(x.f, hz => { const h = HEAR(); return h.db > -45 && Math.abs(h.hz - hz) < 14 }, hz, ms || 3000);
const silent = x => until(x.f, () => HEAR().db < -80 && !document.querySelector('.vo-one'), null, 3000);
const line = async x => { await x.pg.keyboard.press('Slash'); await until(x.f, () => document.getElementById('chat').classList.contains('open')) };
const turnOn = async x => { await line(x); await x.f.click('.vo-turn'); await sleep(250) };
const fly = x => x.f.evaluate(() => { document.getElementById('ov').hidden = true; RG.resume(); document.getElementById('hud').focus() });
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}), relay = spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--port', String(RELAY), '--host', '127.0.0.1'], {stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required']}), shot = (x, n) => x.pg.screenshot({path: path.join(SHOTS, n + '.png')});
	try {
		const ctxs = await Promise.all([0, 1, 2].map(() => br.newContext({viewport: {width: 1100, height: 700}})));
		const A = await pilot(ctxs[0], 'Ada', 0); await A.pg.keyboard.down('BracketRight'); await sleep(150); await A.pg.keyboard.up('BracketRight');
		await wing(A, 'host'); await until(A.f, () => RiftDebug.game.wing && RiftDebug.game.wing.code); const code = await A.f.evaluate(() => RiftDebug.game.wing.code);
		const B = await pilot(ctxs[1], 'Brea', 1), C = await pilot(ctxs[2], 'Shitface', 2); for (const x of [B, C]) { await wing(x, 'join', code); await until(x.f, () => RiftDebug.game.wing && RiftDebug.game.wing.days, null, 15000) }
		await sleep(700); for (const x of [A, B, C]) await fly(x);
		/* off */
		await A.pg.keyboard.down('BracketRight'); await sleep(300); const off = await look(A); await A.pg.keyboard.up('BracketRight'); await line(A); const p0 = await look(A); await shot(A, 'talk-off');
		ok('1. in a wing voice is off: nothing was asked of the desktop, no mark; the key to talk says where it is turned on; the open chat has Turn voice on, and who hears whom', !(await mic(A)).asks.length && !off.mark && /Voice is off/.test(off.note) && p0.turn == 'Turn voice on' && /whole wing.*star system/.test(p0.hint) && !p0.mark, [off, p0, await mic(A)]);
		await A.f.click('.vo-turn'); await sleep(300); const p1 = await look(A); await shot(A, 'talk-on'); await A.pg.keyboard.press('Escape'); await sleep(300); const p2 = await look(A);
		ok('2. turned on by a click: the desktop is asked once, and the mark says the microphone is open, in the panel and with it closed; no word is taken yet', JSON.stringify(await mic(A)) == '{"asks":[true],"talks":[]}' && p1.mark == 'MIC OPEN' && p1.turn == 'Turn voice off' && p1.hint == 'Hold to talk: ] / Mouse 4 (Team), Ins / Mouse 5 (System)' && p2.mark == 'MIC OPEN' && !p2.turn, [p1, p2, await mic(A)]);
		await C.f.evaluate(() => { RiftDebug.game.wing.N.voice = false }); await line(C); await sleep(250); const old = await C.f.evaluate(() => document.querySelector('.ch-voice').getClientRects().length), oldK = await look(C); await C.pg.keyboard.press('Escape'); await C.f.evaluate(() => { RiftDebug.game.wing.N.voice = true });
		ok('2a. where the relay carries no voice (an older Rudolf OS), nothing of it shows', old == 0 && !oldK.turn, [old, oldK]);
		/* one who has it off hears nothing */
		await turnOn(B); await B.pg.keyboard.press('Escape'); await A.pg.keyboard.down('BracketRight'); const h1 = await hears(B, 440); await sleep(200); const a1 = await look(A), b1 = await look(B), c1 = await look(C); await shot(A, 'talk-talking'); await shot(B, 'talk-heard');
		ok('3. ] held talks to the team: the mark is lit and says so; who has voice on hears it as it was said and sees the name; who has not hears and sees nothing', h1 && a1.mark == 'TALKING: Team' && b1.who.join() == 'Ada · Team' && !c1.who.length && !c1.at && await C.f.evaluate(() => HEAR().db < -900), [h1, a1, b1, c1, await B.f.evaluate(() => HEAR())]);
		const clear = await B.f.evaluate(() => { const m = document.querySelector('.vo-mark').getBoundingClientRect(), t = RiftDebug.game.hudData.target, a = t && t.scopeAt; return [m.bottom, m.left, a && [a.x, a.y, a.r]] });
		ok('3a. the mark stands clear of the combat panel and of the target\'s display', clear[0] < 700 - 16 - 118 - 78 && (!clear[2] || clear[0] < clear[2][1] - clear[2][2] || clear[1] > clear[2][0] + clear[2][2]), clear);
		await A.pg.keyboard.up('BracketRight'); const s1 = await silent(B), a2 = await look(A);
		ok('4. let go: silence, the name gone, the mark back to the open microphone, the desktop told', s1 && a2.mark == 'MIC OPEN' && JSON.stringify((await mic(A)).talks) == '[true,false]', [s1, a2, await mic(A)]);
		/* the channels */
		await turnOn(C); await C.pg.keyboard.press('Escape'); await C.f.evaluate(() => { const g = RiftDebug.game; RiftDebug.enterStar(RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 6).find(k => k.kind == 'star' && k.id != g.star.id && !k.rift)) }); await sleep(900);
		await A.pg.keyboard.down('Insert'); const h2 = await hears(B, 440); await sleep(400); const c2 = await look(C), a3 = await look(A), q2 = await C.f.evaluate(() => HEAR().db); await A.pg.keyboard.up('Insert'); await silent(B);
		await A.pg.mouse.move(700, 200); await A.pg.evaluate(() => { MIC.hz = 660 }); await A.f.evaluate(() => { const h = document.getElementById('hud'); h.dispatchEvent(new MouseEvent('mousedown', {button: 3, bubbles: true, cancelable: true})) }); const h3 = await hears(C, 660), a4 = await look(A), c3 = await look(C); await A.f.evaluate(() => document.getElementById('hud').dispatchEvent(new MouseEvent('mouseup', {button: 3, bubbles: true, cancelable: true}))); await silent(C);
		ok('5. the other key talks to the system: one of the wing in another system does not hear it; Mouse 4 talks to the team, which they do hear, a rude name hidden', h2 && a3.mark == 'TALKING: System' && !c2.who.length && q2 < -80 && h3 && a4.mark == 'TALKING: Team' && c3.who.join() == 'Ada · Team', [h2, a3, c2, q2, h3, a4, c3]);
		await C.pg.evaluate(() => { MIC.hz = 550 }); await C.pg.keyboard.down('BracketRight'); await hears(B, 550); const b2 = await look(B); await C.pg.keyboard.up('BracketRight'); await silent(B);
		ok('5a. the filter hides a rude name here too', b2.who.join() == '******** · Team', b2);
		/* typing */
		const n0 = (await mic(A)).talks.length; await line(A); await A.pg.keyboard.type('a]b]'); await sleep(200); const val = await A.f.evaluate(() => document.getElementById('chatIn').value), n1 = (await mic(A)).talks.length; await A.pg.keyboard.press('Escape');
		await A.pg.keyboard.down('BracketRight'); await sleep(200); await A.pg.evaluate(() => document.getElementById('b').focus()); await sleep(250); const a5 = await look(A), n2 = (await mic(A)).talks.slice(-1)[0]; await A.pg.evaluate(() => document.getElementById('f').focus()); await fly(A); await A.pg.keyboard.up('BracketRight');
		ok('6. ] typed into the open line is a letter and does not talk; the keyboard gone elsewhere lets go of the key', val == 'a]b]' && n1 == n0 && a5.mark == 'MIC OPEN' && n2 === false, [val, n0, n1, a5, n2]);
		/* a loudness of one's own, mute */
		await line(B); await B.f.click('#chat .ch-name >> text=Ada'); await B.f.evaluate(() => { const r = document.querySelector('.vo-loud input'); r.value = 0; r.oninput(); r.onchange() }); await shot(B, 'talk-loud'); await B.pg.keyboard.press('Escape'); await A.pg.keyboard.down('BracketRight'); await hears(C, 660); await sleep(400); const z = await B.f.evaluate(() => HEAR().db), zw = await look(B); await A.pg.keyboard.up('BracketRight'); await sleep(1200);
		const kept = await B.pg.evaluate(() => SAVES.rifthelm.settings.voice); await line(B); await B.f.click('#chat .ch-name >> text=Ada'); await B.f.evaluate(() => { const r = document.querySelector('.vo-loud input'); r.value = 100; r.oninput(); r.onchange() }); await B.f.click('#chat .ch-act >> text=Mute'); await B.pg.keyboard.press('Escape'); await A.pg.keyboard.down('BracketRight'); await hears(C, 660); await sleep(400); const mu = await look(B), mz = await B.f.evaluate(() => HEAR().db); await A.pg.keyboard.up('BracketRight'); await line(B); await B.f.click('#chat .ch-name >> text=Ada'); await B.f.click('#chat .ch-act >> text=Unmute'); await B.pg.keyboard.press('Escape');
		ok('7. a name in the open chat has a loudness, kept by name: at nothing not heard, but shown; muted, neither', z < -80 && zw.who.join() == 'Ada · Team' && JSON.stringify(kept && kept.loud) == '[["ada",0]]' && !mu.who.length && mz < -80, [z, zw, kept, mu, mz]);
		/* the desktop closes the microphone after a while; the next word opens it */
		await A.pg.evaluate(() => MIC.shut('idle')); await sleep(250); const i1 = await look(A); await A.pg.keyboard.down('BracketRight'); const h4 = await hears(B, 660), i2 = await look(A); await A.pg.keyboard.up('BracketRight'); await silent(B);
		ok('8. closed by Rudolf OS after a while without a word: no mark; the next key held opens it, and is heard', !i1.mark && !i1.note && h4 && i2.mark == 'TALKING: Team', [i1, h4, i2]);
		/* the open microphone: words, not the room's noise */
		await A.pg.evaluate(() => { MIC.amp = .03; MIC.hz = 330 }); await A.f.evaluate(() => { RiftDebug.game.settings.voice.mode = 'open' }); await sleep(3500); const o1 = await look(A), ob = await look(B); await A.pg.evaluate(() => { MIC.amp = .4 }); const h5 = await hears(B, 330), o2 = await look(A), cw = await look(C); await A.pg.evaluate(() => { MIC.amp = .03 }); const s5 = await silent(B), o3 = await look(A);
		ok('9. with the microphone open by choice, a steady noise sends nothing; a voice over it is heard by the team, and stops after it', o1.mark == 'MIC OPEN' && !ob.who.length && h5 && o2.mark == 'TALKING: Team' && cw.who.join() == 'Ada · Team' && s5 && o3.mark == 'MIC OPEN', [o1, ob, h5, o2, cw, s5, o3]);
		await A.f.evaluate(() => { RiftDebug.game.settings.voice.mode = 'push' }); await sleep(300); await A.pg.evaluate(() => { MIC.amp = .4 }); await sleep(600); ok('9a. back to a key held: nothing is taken without one', (await mic(A)).talks.slice(-1)[0] === false && !(await look(B)).who.length, await mic(A));
		/* the host silences one */
		const seatB = await B.f.evaluate(() => RiftDebug.game.wing.N.id); await A.f.evaluate(s => RiftDebug.game.wing.N.silence(s, true), seatB); await sleep(200); await B.pg.keyboard.down('BracketRight'); await sleep(500); const sb = await look(B), sa = await look(A); await B.pg.keyboard.up('BracketRight'); await A.f.evaluate(s => RiftDebug.game.wing.N.silence(s, false), seatB);
		ok('10. silenced by the host: told so, the mark not lit, and nobody hears', /silenced you: you can hear/.test(sb.note) && sb.mark == 'MIC OPEN' && !sa.who.length, [sb, sa]);
		/* taken back in Rudolf OS's Settings */
		await B.pg.evaluate(() => MIC.end('refused')); await sleep(300); const t1 = await look(B); await A.pg.keyboard.down('BracketRight'); const h6 = await hears(B, 330); await A.pg.keyboard.up('BracketRight'); await line(B); const t2 = await look(B); await B.pg.evaluate(() => { MIC.answer = 'refused' }); await B.f.click('.vo-more'); await sleep(250); const t3 = await look(B); await shot(B, 'talk-refused'); await B.pg.keyboard.press('Escape');
		ok('11. taken back in Rudolf OS\'s Settings: said so, the mark gone; the others are still heard; the panel offers the microphone again, and a refusal is said', !t1.mark && /does not let this game/.test(t1.note) && h6 && t2.more == 'Use the microphone' && /only listen/.test(t2.hint) && !t3.mark && /does not let/.test(t3.note) && t3.turn == 'Turn voice off', [t1, h6, t2, t3]);
		/* over the menu, the settings, the port */
		await A.f.evaluate(() => RG.pause()); await sleep(200); await press(A.f, 'Settings'); await A.f.click('[data-tab="2"]'); await sleep(200); const set = await A.f.evaluate(() => { const v = [...document.querySelectorAll('#ovBody [data-set^="voice."]')].map(e => e.dataset.set), m = document.querySelector('.vo-mark').getBoundingClientRect(), e = document.elementsFromPoint(m.left + 5, m.top + 5); return {v, on: !document.querySelector('.vo-mark').hidden, z: +getComputedStyle(document.querySelector('.vo-mark')).zIndex > +getComputedStyle(document.getElementById('ov')).zIndex} }); await A.f.locator('[data-set="voice.vol"]').scrollIntoViewIfNeeded(); await shot(A, 'talk-settings');
		const bd = async () => { await A.f.click('[data-tab="1"]'); await A.f.click('[data-bind=talk][data-slot="0"]'); const n = (await mic(A)).talks.length; await A.pg.keyboard.press('BracketRight'); await sleep(200); return (await mic(A)).talks.length == n }; const quiet = await bd(); await press(A.f, 'Done'); await press(A.f, 'Resume');
		ok('12. the mark stays over the menu and the settings, which have How to talk and the volume; a key being bound does not talk', set.on && set.z && set.v.join() == 'voice.mode,voice.vol' && quiet, [set, quiet]);
		await C.f.evaluate(() => { RiftDebug.go(RiftFactions.majors()[0].star); RiftDebug.dock() }); await until(C.f, () => !document.getElementById('port').hidden); await sleep(400); await C.pg.keyboard.down('BracketRight'); const h7 = await hears(A, 550); await sleep(150); const pc = await look(C); await shot(C, 'talk-port'); await C.pg.keyboard.up('BracketRight');
		ok('13. from a starport too', h7 && pc.mark == 'TALKING: Team' && pc.at[3] <= 700 - 84, [h7, pc]);
		/* the languages */
		await C.f.click('#chat .ch-open'); await C.f.click('#chat .ch-name >> nth=0'); const bad = []; for (const l of ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko']) { await C.f.evaluate(l => { RiftDebug.game.settings.lang = l; RiftDebug.applySettings('lang') }, l); await sleep(400); const x = await C.f.evaluate(() => { const c = document.getElementById('chat'), t = s => document.querySelector(s).textContent; return {t: [t('.vo-turn'), t('.ch-voice .ch-hint'), t('.vo-mic'), t('.vo-loud')], over: c.scrollWidth > c.clientWidth + 1, top: c.getBoundingClientRect().top} }); if (/Turn voice|Hold to|MIC OPEN|Loudness/.test(x.t.join()) || x.over || x.top < 0) bad.push([l, x]) }
		ok('14. in the other eight languages voice\'s part of the panel is translated and fits', !bad.length, bad); await shot(C, 'talk-korean'); await C.pg.keyboard.press('Escape');
		/* the wing over */
		await A.f.evaluate(() => RiftDebug.game.wing.N.leave()); await sleep(700); const e1 = await look(A), e3 = await look(C);
		ok('15. the wing over: the microphone is given back at once by both, no mark', (await mic(A)).asks.slice(-1)[0] === false && (await mic(C)).asks.slice(-1)[0] === false && !e1.mark && !e3.mark, [await mic(A), await mic(C), e1, e3]);
		for (const c of ctxs) await c.close();

		/* ---- a duel, one of the two on a phone ---- */
		const k1 = await br.newContext({viewport: {width: 1100, height: 700}}), k2 = await br.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
		const duel = async (ctx, how, code) => { const pg = await open(ctx, 'duel&' + Q), f = await frame(pg, () => !!document.querySelector('#ovBody input[name=duelOpp][value=ws]')); await f.check('#ovBody input[name=duelOpp][value=ws]'); await f.check('#ovBody input[name=duelWs][value=' + how + ']'); if (code) await f.fill('#duelCode', code); await press(f, 'Start'); return {pg, f} };
		const D = await duel(k1, 'host'); await until(D.f, () => document.querySelector('.duel-code')); const dc = await D.f.evaluate(() => document.querySelector('.duel-code').textContent), E = await duel(k2, 'join', dc); await until(D.f, () => RiftDebug.game.duel.m, null, 15000); await until(E.f, () => RiftDebug.game.duel.m, null, 15000); await sleep(1200);
		await turnOn(D); const d0 = await look(D); await D.pg.keyboard.press('Escape'); const at = a => E.f.evaluate(a => { const b = RiftDebug.touchLayout().buttons.find(b => b.act == a); return b && Object.assign(RiftDebug.toClient(b.x + b.w / 2, b.y + b.h / 2), {w: b.w, h: b.h}) }, a), no = await at('talk'), cb = await at('chat');
		await E.pg.touchscreen.tap(cb.x, cb.y); await sleep(300); const e0 = await E.f.evaluate(() => { const p = document.getElementById('chat').getBoundingClientRect(); return {small: [...document.querySelectorAll('#chat button, #chat input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5 || r.right > innerWidth + 1) }).map(e => e.className), b: p.bottom} }); await shot(E, 'talk-phone-open'); await E.f.tap('.vo-turn'); await sleep(300); await E.f.tap('#chat .ch-shut'); await sleep(300); const tb = await at('talk');
		const cdp = await k2.newCDPSession(E.pg); await E.pg.evaluate(() => { MIC.hz = 700 }); await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: tb.x, y: tb.y, id: 3}]}); const h8 = await hears(D, 700); const pe = await look(E), pd = await look(D); await shot(E, 'talk-phone'); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); const s8 = await silent(D);
		ok('16. a duel, by touch: the TALK button comes with voice, beside CHAT, 44 px; held, the other pilot hears; let go, not', !no && tb && tb.w >= 44 && tb.h >= 44 && !e0.small.length && h8 && pe.mark == 'TALKING: System' && pd.who.join() == 'The other pilot · System' && s8 && /you and the other pilot|Hold to talk: \]/.test(d0.hint), [no, tb, e0, h8, pe, pd, s8, d0]);
		ok('17. no errors on any page', errs.length == 0, errs); console.log('screenshots: ' + SHOTS);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); relay.kill(); console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
