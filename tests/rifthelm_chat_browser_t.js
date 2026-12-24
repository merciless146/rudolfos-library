/* Typed chat on Rifthelm's screens (0.9.112; docs/plan-flashpoint-stage-d.md Part D11, items 2 and 8) in Chromium (Playwright), each page
   the game as the Rudolf OS desktop opens it (a sandboxed frame), through the Node relay on loopback. A wing of three: who sees a System
   and a Team line, with one of them in another star system; markup shown as text; keys typed that never reach the ship; keys the desktop
   sends on; the filter's checkbox; mute, block, the host's silencing. Then a duel, one of the two on a phone with touch.
     node tests/rifthelm_chat_browser_t.js [PORT]   (uses PORT and PORT+1; SHOTS=folder keeps the pictures) */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8860), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rchat-')), SHOTS = process.env.SHOTS || W;
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 1200) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden"><button id=b style="position:fixed;left:-99px">b</button><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh;display:block"></iframe><script>
window.SAVES={};window.WANT=[];
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 if(m.op=='keys'){WANT.push(m.on);return}
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [];   /* (this frame, unlike the desktop's, may not hold the mouse: Chromium says so when mouse flight asks. What is tested here is the pointer that steers) */
async function open(ctx, q) {
	const pg = await ctx.newPage();
	pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/'allow-pointer-lock'/.test(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) }
	return fr();
}
/* waits for a test of the page, for ms at most */
async function until(f, test, arg, ms) { for (let t = 0; t < (ms || 5000); t += 80) { if (await f.evaluate(test, arg).catch(() => false)) return true; await sleep(80) } return false }
const Q = `debug&relay=ws://127.0.0.1:${RELAY}/`;
async function pilot(ctx, name, origin) {
	const pg = await open(ctx, Q);
	let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="' + origin + '"]');
	f = await frame(pg, () => !!document.getElementById('crStart')); await f.fill('#crName', name); await f.click('#crStart');
	f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
	f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
	return {pg, f};
}
const press = (f, text) => f.evaluate(t => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == t).click(), text);
async function wing(x, how, code) {
	await screen(x); await x.f.click('#ovBody input[name=wingHow][value=' + how + ']');
	if (code) await x.f.fill('#wingCodeIn', code);
	await press(x.f, 'Start');
}
async function screen(x) { await x.f.evaluate(() => RG.pause()); await sleep(250); await press(x.f, 'Wing'); await sleep(250) }
/* what a page shows: each line over the HUD, or in the open panel */
const lines = f => f.evaluate(() => document.getElementById('chat').hidden ? [] : [...document.querySelectorAll('#chat .ch-l')].map(p => p.textContent));
const sees = (f, s) => until(f, s => [...document.querySelectorAll('#chat .ch-l')].some(p => p.textContent.includes(s)), s, 3000);
const state = f => f.evaluate(() => ({open: document.getElementById('chat').classList.contains('open'), shown: !document.getElementById('chat').hidden, active: document.activeElement && (document.activeElement.id || document.activeElement.className), ch: document.querySelector('#chat .ch-chan') && document.querySelector('#chat .ch-chan').textContent, val: document.getElementById('chatIn') && document.getElementById('chatIn').value, note: (n => n && !n.hidden ? n.textContent : '')(document.querySelector('#chat .ch-note'))}));
const ship = f => f.evaluate(() => { const g = RiftDebug.game; return JSON.stringify([g.gear, g.lights, g.nv, g.mapOpen, g.mode, g.mouseFly, g.chase, g.systems, RiftDebug.s.fa, !!g.radial, g.hatch, g.cruise.on, g.cruise.charge > 0, !document.getElementById('ov').hidden]) });
/* writes a line as a person does: the key, the words, Enter. Not sooner than a second after the last */
async function write(x, s, o) {
	o = o || {}; await sleep(1050); await x.pg.keyboard.press('Slash'); await until(x.f, () => document.getElementById('chat').classList.contains('open'));
	if (o.ch && (await state(x.f)).ch != o.ch) await x.pg.keyboard.press('Tab');
	await x.pg.keyboard.type(s); if (!o.stay) { await x.pg.keyboard.press('Enter'); await sleep(60) }
}
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	const relay = spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--port', String(RELAY), '--host', '127.0.0.1'], {stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	const shot = (x, n) => x.pg.screenshot({path: path.join(SHOTS, n + '.png')});
	try {
		const ctxs = await Promise.all([0, 1, 2].map(() => br.newContext({viewport: {width: 1100, height: 700}})));
		const A = await pilot(ctxs[0], 'Ada', 0);
		await A.pg.keyboard.press('Slash'); await sleep(200);
		ok('1. alone there is no chat: / opens nothing, and nothing shows', !(await state(A.f)).shown && !(await state(A.f)).open);
		await wing(A, 'host'); await until(A.f, () => RiftDebug.game.wing && RiftDebug.game.wing.code); const code = await A.f.evaluate(() => RiftDebug.game.wing.code);
		const B = await pilot(ctxs[1], 'Brea', 1), C = await pilot(ctxs[2], 'Shitface', 2);
		for (const x of [B, C]) { await wing(x, 'join', code); await until(x.f, () => RiftDebug.game.wing && RiftDebug.game.wing.days, null, 15000) }
		await sleep(600); const f = [A.f, B.f, C.f];
		const known = await Promise.all(f.map(x => x.evaluate(() => [...RiftDebug.game.wing.names.values()].sort().join())));
		ok('2. everyone in the wing knows who is in it, those who joined first too', known.every(k => k == 'Ada,Brea,Shitface'), known);
		/* the keys typed do not fly the ship */
		await A.f.evaluate(() => { document.getElementById('hud').focus(); for (const n of RiftDebug.game.npcs) if (!n.remote) n.cs.dead = true });
		const s0 = await ship(A.f), m0 = await A.f.evaluate(() => RiftDebug.game.shots.length);
		await write(A, 'glmzxc 123 ;;; gear? Jump! kbv o/h', {stay: true}); const s1 = await state(A.f), s2 = await ship(A.f);
		ok('3. / opens the line on the Team channel with nothing in it; every key typed is the line\'s and none the ship\'s (gear, lights, map, mode, view, guns, help)', s1.open && s1.ch == 'Team' && s1.active == 'chatIn' && s1.val == 'glmzxc 123 ;;; gear? Jump! kbv o/h' && s0 == s2 && await A.f.evaluate(() => !RiftDebug.game.shots.some(x => x.owner == 'me') && !RG.down('fire')), [s1, s0, s2, m0]);
		await shot(A, 'open'); await A.pg.keyboard.press('Enter');
		ok('4. Enter sends it and gives the keyboard back to the ship; all three see it, by the writer\'s name and channel, the writer as You', (await Promise.all(f.map(x => sees(x, 'glmzxc 123')))).every(Boolean) && (await lines(B.f)).some(l => l.startsWith('[Team] Ada: ')) && (await lines(A.f)).some(l => l.startsWith('[Team] You: ')) && !(await state(A.f)).open && (await state(A.f)).active == 'hud', [await lines(A.f), await lines(B.f), await state(A.f)]);
		const lay = await B.f.evaluate(() => { const g = RiftDebug.game, r = document.querySelector('#chat .ch-l').getBoundingClientRect(), t = g.hudData.target, a = t && t.scopeAt; return {r: [r.left, r.top, r.right, r.bottom], a} });
		ok('4a. the line stands clear of the target display and the panels', lay.a && (lay.r[3] < lay.a.y - lay.a.r - 14 || lay.r[0] > lay.a.x + lay.a.r) && lay.r[3] < 700 - 16 - 118 - 84 && lay.r[1] > 90, lay); await shot(B, 'hud'); await A.pg.keyboard.press('KeyM'); await sleep(200);
		ok('5. then the keys fly the ship again', await ship(A.f) != s0); await A.pg.keyboard.press('KeyM');
		/* a thruster held as the line opens, let go while it is open */
		await A.pg.keyboard.down('KeyR'); await sleep(200); await A.pg.keyboard.press('Slash'); await sleep(150); const held = await A.f.evaluate(() => RG.down('faster')); await A.pg.keyboard.up('KeyR'); await sleep(100);
		ok('6. a key held as the line opened goes on working until it is let go, then stops', held && !(await A.f.evaluate(() => RG.down('faster'))) && (await state(A.f)).open); await A.pg.keyboard.press('Escape'); await sleep(150);
		ok('7. Esc closes the line, sends nothing and opens no menu', !(await state(A.f)).open && await A.f.evaluate(() => document.getElementById('ov').hidden) && (await lines(A.f)).length <= 1);
		/* plain text */
		const mark = '<img src=x onerror="window.HIT=1"><b>bold</b> https://example.org'; await write(B, mark);
		ok('8. markup and links in a line show as the characters they are: no element, no link, nothing run', await sees(A.f, mark) && await A.f.evaluate(() => !document.querySelector('#chat img, #chat b, #chat a') && !window.HIT));
		/* the channels, with one of the wing in another system */
		await C.f.evaluate(() => { const g = RiftDebug.game; RiftDebug.enterStar(RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 6).find(k => k.kind == 'star' && k.id != g.star.id && !k.rift)) }); await sleep(900);
		await write(A, 'only here', {ch: 'System'}); const here = [await sees(B.f, 'only here'), (await lines(C.f)).some(l => l.includes('only here'))];
		await write(A, 'everywhere', {ch: 'Team'}); const all = [await sees(B.f, 'everywhere'), await sees(C.f, 'everywhere')];
		ok('9. a System line reaches those of the wing in that star system only; a Team line all of it, wherever they are', here[0] && !here[1] && all[0] && all[1] && (await lines(B.f)).some(l => l.startsWith('[System] Ada: only here')), [here, all, await lines(B.f), await lines(C.f)]);
		await write(C, 'alone out here', {ch: 'System'}); await sleep(500);
		ok('10. and one alone in another system is heard there by nobody', await sees(C.f, 'alone out here') && !(await lines(A.f)).concat(await lines(B.f)).some(l => l.includes('alone out')));
		/* the filter, and its checkbox */
		await write(C, 'this shit again, Scunthorpe', {ch: 'Team'}); await sleep(400);
		const a1 = (await lines(A.f)).filter(l => l.includes('again'));
		ok('11. the filter is on at first: the word and the name are stars, an ordinary word holding one is left', a1.length == 1 && a1[0] == '[Team] ********: this **** again, Scunthorpe', a1);
		await A.f.evaluate(() => RG.pause()); await sleep(200); await press(A.f, 'Settings'); await A.f.click('[data-tab="2"]'); const box = await A.f.evaluate(() => { const c = document.getElementById('stFilter'); return [c.type, c.checked, document.querySelector('label[for=stFilter]').textContent] });
		await A.f.locator('#stFilter').scrollIntoViewIfNeeded(); await shot(A, 'settings'); await A.f.click('#stFilter'); await press(A.f, 'Done'); await press(A.f, 'Resume'); await sleep(1300); await A.pg.keyboard.press('Slash'); await sleep(200);   /* (the open line shows the lines of a while ago too) */
		const a2 = (await lines(A.f)).filter(l => l.includes('again')), kept = await A.pg.evaluate(() => { const s = SAVES.rifthelm; return s && s.settings && s.settings.chat });
		ok('12. "Filter profanity in chat" is a checkbox in Settings; off, the words on the screen show at once, the choice is saved, and nobody else\'s screen changes', box.join() == 'checkbox,true,Filter profanity in chat' && kept && kept.filter === false && a2.length == 1 && a2[0].includes('Shitface: this shit again'), [box, a2, kept]); await A.pg.keyboard.press('Escape');
		await write(C, 'oh shit', {ch: 'Team'}); await sleep(400);
		ok('13. the same line, unfiltered for the one who turned it off, filtered for the other', (await lines(A.f)).some(l => l == '[Team] Shitface: oh shit') && (await lines(B.f)).some(l => l == '[Team] ********: oh ****'), [await lines(A.f), await lines(B.f)]);
		/* mute and block from the open line */
		await sleep(1050); await B.pg.keyboard.press('Slash'); await sleep(200); const seatC = await C.f.evaluate(() => RiftDebug.game.wing.N.id);
		await B.f.click('#chat .ch-name[data-seat="' + seatC + '"]'); const acts = await B.f.evaluate(() => [...document.querySelectorAll('#chat .ch-act')].map(b => b.textContent)); await shot(B, 'menu');
		await B.f.click('#chat .ch-act >> nth=0'); const b1 = await lines(B.f), foc = (await state(B.f)).active; await B.pg.keyboard.press('Escape');
		await write(C, 'still talking'); await sleep(400);
		ok('14. a name in the open line has Mute and Block; muted, their lines go and no more come, for that player only', acts.join() == 'Mute,Block' && foc == 'chatIn' && !b1.some(l => l.includes('oh ****')) && !(await lines(B.f)).some(l => l.includes('still talking')) && await sees(A.f, 'still talking'), [acts, b1, foc]);
		await screen(B); await B.f.click('[data-chact="mute' + seatC + '"]'); await sleep(100); await B.f.click('[data-chact="block' + seatC + '"]'); await sleep(1300); await shot(B, 'wing');
		const blk = await B.pg.evaluate(() => SAVES.rifthelm.settings.chat.blocked); await press(B.f, 'Leave the wing') .catch(() => {}); await sleep(100);
		ok('15. the Wing screen has them too: Block is kept in the settings by name', blk.join() == 'Shitface', blk);
		await until(A.f, () => !RiftDebug.game.wing.names.has(1), null, 3000); await sleep(400);
		ok('16. someone who leaves is gone from the others\' names, and their own chat closes', await C.f.evaluate(() => [...RiftDebug.game.wing.names.values()].sort().join()) == 'Ada,Shitface' && !(await state(B.f)).shown);
		/* the host silences one for everyone */
		await screen(A); await shot(A, 'wing-host'); await A.f.click('[data-chact="silence' + seatC + '"]'); await sleep(200); const lab = await A.f.evaluate(s => document.querySelector('[data-chact="silence' + s + '"]').textContent, seatC); await A.f.evaluate(() => { document.getElementById('ov').hidden = true; RG.resume(); document.getElementById('hud').focus() });
		await write(C, 'may I?'); await sleep(300); const cs = await state(C.f);
		ok('17. the host\'s Silence: the relay passes nothing on from them, and they are told', lab == 'Let them write' && /silenced you/.test(cs.note) && !(await lines(A.f)).some(l => l.includes('may I?')), [lab, cs]);
		/* the mouse; the keyboard off the game's frame, its keys sent on by the desktop */
		await sleep(1050); await A.f.evaluate(() => { RiftDebug.game.mouseFly = true }); await A.pg.mouse.move(900, 350); await A.pg.keyboard.press('Slash'); await sleep(200);
		const yaw = async () => A.f.evaluate(async () => { RiftDebug.s.w = [0, 0, 0]; const q = RiftDebug.s.q.slice(); await new Promise(r => setTimeout(r, 500)); return Math.hypot(...RiftDebug.s.q.map((v, i) => v - q[i])) }), y1 = await yaw();
		const shots0 = await A.f.evaluate(() => RiftDebug.game.shots.filter(x => x.owner == 'me').length); await A.pg.mouse.click(900, 200); await sleep(150); const after = await state(A.f), shots1 = await A.f.evaluate(() => RiftDebug.game.shots.filter(x => x.owner == 'me').length); const y2 = await yaw();
		ok('18. with mouse flight on, the mouse does not steer while the line is open; a click on the view closes it and fires nothing; then it steers again', y1 < 0.005 && y2 > 0.01 && !after.open && shots0 == shots1, {y1, y2, after, shots0, shots1});
		await A.f.evaluate(() => { RiftDebug.game.mouseFly = false }); await sleep(300);
		await A.pg.evaluate(() => { document.getElementById('b').focus(); WANT.length = 0 }); await sleep(100);
		const relayKey = async (code, key) => { for (const down of [true, false]) await A.pg.evaluate(m => document.getElementById('f').contentWindow.postMessage(Object.assign({rudolfGame: 1, op: 'key'}, m), '*'), {code, key, down}) };
		await A.f.evaluate(() => { document.getElementById('ov').hidden = true }); const r0 = await ship(A.f); await relayKey('Slash', '/'); await sleep(200);
		for (const [c, k] of [['KeyG', 'g'], ['KeyO', 'o'], ['KeyX', 'x'], ['Backspace', 'Backspace'], ['Digit1', '!'], ['KeyL', 'l'], ['KeyL', 'é']]) await relayKey(c, k); await sleep(150);
		const rs = await state(A.f), r1 = await ship(A.f), want = await A.pg.evaluate(() => WANT.slice()); await relayKey('Enter', 'Enter'); await sleep(200);
		ok('19. with the keyboard off the game\'s frame (Rudolf OS\'s Chromium desktop), the keys it sends on are written into the line, none reaches the ship, and it is asked for them only while the line is open', rs.open && rs.val == 'go!lé' && r0 == r1 && want.join() == 'true' && await sees(C.f, 'go!lé') && (await A.pg.evaluate(() => WANT.join())) == 'true,false', [rs, want, r0, r1]);
		/* docked: the line over the starport */
		await C.f.evaluate(() => { RiftDebug.go(RiftFactions.majors()[0].star); RiftDebug.dock() }); await until(C.f, () => !document.getElementById('port').hidden); await sleep(400);
		await A.pg.evaluate(() => document.getElementById('f').focus()); await A.f.evaluate(() => { document.getElementById('hud').focus(); RG.resume() }); await write(A, 'are you in port?');
		ok('20. a pilot in port reads the wing\'s Team lines over the starport\'s screen and has a Chat button', await C.f.evaluate(() => !document.getElementById('port').hidden) && await sees(C.f, 'are you in port?') && await C.f.evaluate(() => !document.querySelector('#chat .ch-open').hidden), await lines(C.f)); await shot(C, 'docked');
		/* every language: nothing left in English, nothing wider than the panel */
		await C.f.click('#chat .ch-open'); const bad = [];
		for (const l of ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko']) { await C.f.evaluate(l => { RiftDebug.game.settings.lang = l; RiftDebug.applySettings('lang') }, l); await sleep(350);
			const x = await C.f.evaluate(() => { const c = document.getElementById('chat'); return {hint: c.querySelector(':scope > .ch-hint').textContent, send: c.querySelector('.ch-send').textContent, over: c.scrollWidth > c.clientWidth + 1 || c.querySelector('.ch-row').scrollWidth > c.querySelector('.ch-row').clientWidth + 1} }); if (/Read by|sends/.test(x.hint) || x.send == 'Send' || x.over) bad.push([l, x]) }
		ok('21. in the other eight languages the panel is translated and fits', !bad.length, bad); await shot(C, 'korean'); await C.pg.keyboard.press('Escape');
		await A.f.evaluate(() => RiftDebug.game.wing.N.leave()); await sleep(500);
		ok('22. the wing over: chat is gone from both', !(await state(A.f)).shown && !(await state(C.f)).shown);
		for (const c of ctxs) await c.close();

		/* ---- a duel, one of the two on a phone ---- */
		const c1 = await br.newContext({viewport: {width: 1100, height: 700}}), c2 = await br.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
		const duel = async (ctx, how, code) => { const pg = await open(ctx, 'duel&' + Q), f = await frame(pg, () => !!document.querySelector('#ovBody input[name=duelOpp][value=ws]')); await f.check('#ovBody input[name=duelOpp][value=ws]'); await f.check('#ovBody input[name=duelWs][value=' + how + ']'); if (code) await f.fill('#duelCode', code); await press(f, 'Start'); return {pg, f} };
		const D = await duel(c1, 'host'); await until(D.f, () => document.querySelector('.duel-code')); const dc = await D.f.evaluate(() => document.querySelector('.duel-code').textContent), E = await duel(c2, 'join', dc);
		await until(D.f, () => RiftDebug.game.duel.m, null, 15000); await until(E.f, () => RiftDebug.game.duel.m, null, 15000); await sleep(1200);
		await write(D, 'good luck'); await shot(E, 'phone');
		ok('23. a duel: the other pilot reads the line, from "The other pilot"; it has one channel', await sees(E.f, '[System] The other pilot: good luck') && (await state(D.f)).ch == 'System', [await lines(E.f)]);
		const btn = await E.f.evaluate(() => { const b = RiftDebug.touchLayout().buttons.find(b => b.act == 'chat'); return b && Object.assign(RiftDebug.toClient(b.x + b.w / 2, b.y + b.h / 2), {w: b.w, h: b.h}) });
		await E.pg.touchscreen.tap(btn.x, btn.y); await sleep(300); const e1 = await state(E.f);
		const small = await E.f.evaluate(() => [...document.querySelectorAll('#chat button, #chat input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5 || r.right > innerWidth + 1) }).map(e => e.className));
		await E.pg.keyboard.type('you too'); await shot(E, 'phone-open'); await E.f.tap('#chat .ch-send');
		ok('24. on a phone a CHAT button opens the line across the top, its buttons 44 px and on the screen; Send sends; the touch controls stay while its keyboard types', btn.w >= 44 && btn.h >= 44 && e1.open && e1.active == 'chatIn' && !small.length && await sees(D.f, 'The other pilot: you too') && await E.f.evaluate(() => RiftDebug.game.hudData.touch), [btn, e1, small]);
		/* between duels: the card is up, and the two can still write */
		await D.f.evaluate(() => { const m = RiftDebug.game.duel.m; m.wins = [1, 0]; m.dealt = [100, 0]; m.t = 299.9 }); await until(D.f, () => !document.getElementById('ov').hidden, null, 20000); await sleep(700); await shot(D, 'over');
		await D.f.click('#chat .ch-open'); await D.pg.keyboard.type('well flown'); await D.pg.keyboard.press('Enter');
		ok('25. with the result\'s card up, a Chat button writes to the other pilot still', await sees(E.f, 'well flown'), [await state(D.f), await lines(E.f)]); await shot(E, 'phone-over');
		ok('26. no errors on any page', errs.length == 0, errs);
		console.log('screenshots: ' + SHOTS);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
