/* Typed chat without its screens (docs/plan-flashpoint-stage-d.md Part D11): who hears what, at the Node relay over real
   WebSockets and at the Worker on a stand-in for its runtime, with forged messages; net.js's side; and chat.js, its lines, mute and
   block, and the profanity filter with ordinary words of the nine languages it must leave alone. Rudolf OS's own relay has the
   same checks in its repository (duel162_t.sh).
     node tests/rifthelm_chat_t.js [PORT] */
const path = require('path'), fs = require('fs'), PORT = +(process.argv[2] || 8796), ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tools/duel-relay'), WWW = path.join(ROOT, 'apps/rudolf-rifthelm/www');
const Net = require(path.join(WWW, 'net.js')), Chat = require(path.join(WWW, 'chat.js')), I18n = require(path.join(WWW, 'i18n.js'));
let P = 0, X = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { X++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 1200) : '')) } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const hello = (proto, o) => JSON.stringify(Object.assign({t: 'hello', proto, game: proto == 3 ? 'flashpoint' : 'rifthelm', ver: '1.0', chat: 1}, proto == 3 && o.want != 'join' ? {size: 16, mode: 'koth'} : proto == 2 && o.want == 'host' ? {size: 4} : {}, o));
/* the checks each relay must pass. con(first message, its routing for the Worker) gives {got, raw, closed, send} */
async function relay(name, con, k) {
	const all = [], pl = async (proto, o) => { const p = await con(hello(proto, o), 'want=' + o.want + '&ver=1.0&proto=' + proto + (o.code ? '&code=' + o.code : '')); all.push(p); return p };
	const chats = p => p.got.filter(m => m.t == 'chat' && m.s !== undefined), nos = p => p.got.filter(m => m.t == 'chat' && m.no).map(m => m.no), heard = (ps, s) => ps.map((p, i) => chats(p).some(m => m.s == s) ? i : '').join('');
	/* a battle: the host, four guests on two sides, one with no side, one not let in */
	const h = await pl(3, {want: 'host'}), code = h.got[0].code, g = []; for (let i = 0; i < 6; i++) g.push(await pl(3, {want: 'join', code}));
	ok(k + 'a. ' + name + ': a game that asks for chat is told the relay carries it', h.got[0].chat === 1 && g.every(p => p.got[0].chat === 1), [h.got, g[0].got]);
	h.send({t: 'side', id: 0, side: 'A'}); [['A'], ['A'], ['B'], ['B'], [null]].forEach(([s], i) => { h.send({t: 'side', id: i + 1, side: s}); h.send({t: 'talk', id: i + 1, may: 'all'}) }); await wait(60);
	const R = [h, ...g], say = async (p, ch, s, more) => { p.send(Object.assign({t: 'chat', ch, s}, more)); await wait(40) };
	await say(g[0], 'room', 'to all'); await say(g[0], 'team', 'to A'); await say(g[2], 'team', 'to B'); await say(h, 'team', 'host to A'); await say(h, 'room', 'host to all');
	ok(k + 'b. ' + name + ': a line to the battle reaches everyone let in, the writer too; a side\'s line that side only, the host with its own', heard(R, 'to all') == '012345' && heard(R, 'to A') == '012' && heard(R, 'to B') == '34' && heard(R, 'host to A') == '012' && heard(R, 'host to all') == '012345', R.map(p => chats(p).map(m => m.s)));
	ok(k + 'c. ' + name + ': the relay writes who it is from, and nothing but its own fields', chats(g[3]).find(m => m.s == 'to all').f === 1 && chats(g[3]).find(m => m.s == 'host to all').f === 0 && R.every(p => p.raw.filter(t => /"s":/.test(t)).every(t => /^\{"t":"chat","f":\d+,"ch":"(room|team)","s":"/.test(t))), chats(g[3]));
	await say(g[4], 'team', 'no side'); await say(g[5], 'room', 'uninvited');
	ok(k + 'd. ' + name + ': someone with no side writes to none; someone the host has not let in neither writes nor hears', nos(g[4]).join() == 'side' && nos(g[5]).join() == 'wait' && !heard(R, 'no side') && !heard(R, 'uninvited') && !chats(g[5]).length, [nos(g[4]), nos(g[5])]);
	await wait(2200);
	/* forged */
	await say(g[2], 'room', 'forged 1', {f: 1, side: 'A', t: 'chat', id: 0}); g[2].send('{"t":"chat","f":1,"ch":"team","s":"forged 2","f":0,"to":"A","side":"A"}'); await wait(40);
	const f1 = chats(g[1]).find(m => m.s == 'forged 1');
	ok(k + 'e. ' + name + ': a seat, a side or a receiver the writer puts in changes nothing', f1 && f1.f === 3 && f1.side === undefined && heard(R, 'forged 2') == '34' && chats(g[3]).find(m => m.s == 'forged 2').f === 3, [f1, heard(R, 'forged 2')]);
	const n0 = g[1].raw.length; h.send('{"t":"g","k":"x","t":"chat","f":4,"ch":"room","s":"words in a mouth"}'); g[3].send('{"t":"g","k":"x","t":"chat","f":1,"ch":"team","s":"to the host"}'); await wait(50);
	const forged = g[1].raw.slice(n0), toHost = h.raw.filter(t => /to the host/.test(t));
	ok(k + 'f. ' + name + ': a line hidden in a game message, the host\'s or a guest\'s, is not heard as chat by the game', forged.length == 1 && !Net.seatOk(forged[0], JSON.parse(forged[0])) && toHost.length == 1 && JSON.parse(toHost[0]).t == 'g', [forged, toHost]);
	await say(g[1], 'galaxy', 'nowhere'); await say(g[1], 'room', 'x'.repeat(201)); await say(g[1], 'room', '😀'.repeat(200)); await say(g[1], 'room', ' two\nlines\u0000\u2028and \ud800 <b>"\\ ');
	ok(k + 'g. ' + name + ': an unknown channel and 201 characters are refused, 200 of any kind pass, and a line stays one line of whole characters', nos(g[1]).join() == 'channel,long' && heard([g[0]], '😀'.repeat(200)) == '0' && chats(g[0]).slice(-1)[0].s == 'two lines  and \ufffd <b>"\\', [nos(g[1]), chats(g[0]).slice(-1)]);
	await wait(3100); for (let i = 0; i < 8; i++) g[0].send({t: 'chat', ch: 'room', s: 'quick ' + i}); await wait(60); const q1 = chats(g[1]).filter(m => /^quick/.test(m.s)).length; await wait(1100); await say(g[0], 'room', 'after');
	ok(k + 'h. ' + name + ': eight lines at once: three pass, the rest are answered "fast", and one more a second later', q1 == 3 && nos(g[0]).filter(x => x == 'fast').length == 5 && heard([g[1]], 'after') == '0' && !g[0].closed, [q1, nos(g[0])]);
	h.send({t: 'talk', id: 2, may: 'hear'}); await wait(1100); await say(g[1], 'room', 'silenced?'); await say(h, 'room', 'still here'); h.send({t: 'talk', id: 2, may: 'all'}); await say(g[1], 'room', 'again');
	ok(k + 'i. ' + name + ': one the host has silenced hears but is not heard, until let speak again', nos(g[1]).slice(-1)[0] == 'silenced' && heard([g[1]], 'still here') == '0' && !heard([g[0]], 'silenced?') && heard([g[0]], 'again') == '0', nos(g[1]));
	h.send({t: 'side', id: 1, side: 'B'}); await say(g[2], 'team', 'new side'); ok(k + 'j. ' + name + ': changed sides: hears the new one, not the old', heard(R, 'new side') == '134', heard(R, 'new side'));
	g[4].send({t: 'talk', id: 4, may: 'none'}); g[5].send({t: 'chat', ch: 'room', s: 5}); await wait(60); ok(k + 'k. ' + name + ': a guest who gives the host\'s word, or no text at all, is let go; the others go on', g[4].closed && g[5].closed && !g[3].closed && !h.closed);
	/* another room, and a wing */
	const w = await pl(2, {want: 'host'}), wg = []; for (let i = 0; i < 3; i++) wg.push(await pl(2, {want: 'join', code: w.got[0].code})); for (let i = 1; i < 4; i++) w.send({t: 'talk', id: i, may: 'all'});
	w.send({t: 'at', at: '1234'}); wg[0].send({t: 'at', at: '1234'}); wg[1].send({t: 'at', at: '99'}); wg[2].send({t: 'at', at: '<b>'}); await wait(50); const WR = [w, ...wg];
	await say(wg[0], 'room', 'here'); await say(wg[0], 'team', 'wing'); await say(wg[1], 'room', 'alone');
	ok(k + 'l. ' + name + ': a wing: its line reaches all of it, a system\'s line those in the system; nobody in another room hears either', heard(WR, 'here') == '01' && heard(WR, 'wing') == '0123' && heard(WR, 'alone') == '2' && !heard(R, 'here') && !heard(R, 'wing') && !heard(WR, 'to all'), WR.map(p => chats(p).map(m => m.s)));
	/* a duel */
	const d = await pl(1, {want: 'host'}); d.send({t: 'chat', ch: 'room', s: 'nobody yet'}); const e = await pl(1, {want: 'join', code: d.got[0].code}); await say(e, 'room', 'good luck'); await say(d, 'room', 'and you'); await say(d, 'team', 'no team');
	ok(k + 'm. ' + name + ': a duel: the two hear each other as seats 0 and 1; it has no team', chats(d).find(m => m.s == 'good luck').f === 1 && chats(e).find(m => m.s == 'and you').f === 0 && nos(d).join() == 'channel' && !heard([e], 'nobody yet') && !heard([e], 'no team'), [d.got, e.got]);
	/* a game that does not ask */
	const o = await con(JSON.stringify({t: 'hello', proto: 2, game: 'rifthelm', ver: '1.0', want: 'join', code: 'NOROOM'}), 'want=join&ver=1.0&code=NOROOM'), oh = await con(JSON.stringify({t: 'hello', proto: 1, game: 'rifthelm', ver: '1.0', want: 'host'}), 'want=host&ver=1.0'), og = await pl(1, {want: 'join', code: oh.got[0].code});
	og.send({t: 'chat', ch: 'room', s: 'hello?'}); await wait(50); const before = JSON.stringify(oh.got); oh.send({t: 'chat', ch: 'room', s: 'x'}); await wait(50);
	ok(k + 'n. ' + name + ': a game that did not ask for chat hears nothing of it, and what it is told is as before', before == JSON.stringify([{t: 'room', code: oh.got[0].code}, {t: 'paired', role: 'host'}]) && oh.got.slice(2).every(m => m.t == 'error' && m.why == 'bad') && oh.closed && o.closed, oh.got);
	const text = all.flatMap(p => p.raw).join('\n'); ok(k + 'o. ' + name + ': nobody is told an address', !/10\.[12]\.\d|127\.0\.0/.test(text));
}
(async () => {
	const {serve} = await import(path.join(DIR, 'relay.mjs')), R = await serve({port: PORT, host: '127.0.0.1', proxy: true}); let ip = 0;
	const open = [], con = async first => { const w = new WebSocket('ws://127.0.0.1:' + PORT + '/', {headers: {'X-Forwarded-For': '10.1.0.' + ++ip}}), p = {w, got: [], raw: [], closed: false}; open.push(w); w.onmessage = e => { p.raw.push(e.data); p.got.push(JSON.parse(e.data)) }; w.onclose = () => { p.closed = true }; p.send = m => { if (w.readyState == 1) w.send(typeof m == 'string' ? m : JSON.stringify(m)) }; await new Promise(r => { w.onopen = r; w.onerror = r }); p.send(first); await wait(30); return p };
	const log = console.log, err = console.error;
	try { await relay('the Node relay', con, '1') } catch (e) { ok('(error) ' + e.stack, false) }
	/* ---- net.js through the same relay ---- */
	try {
		const url = 'ws://127.0.0.1:' + PORT + '/', mk = (kind, o) => { const l = {chat: [], no: [], end: null, joined: 0}, S = Net[kind](Net.ws(url, WebSocket), Object.assign({ver: '1.0', chat: true, pilot: {name: 'P'}}, o)); for (const [n, f] of [['chat', m => l.chat.push(m)], ['chatno', w => l.no.push(w)], ['end', e => { l.end = e }], ['joined', () => l.joined++]]) S.on(n, f); return {S, l} };
		const h = mk('room', {proto: 3, game: 'flashpoint', mode: 'koth', want: 'host', size: 16}); await wait(60); const G = []; for (let i = 0; i < 3; i++) { G.push(mk('room', {proto: 3, game: 'flashpoint', want: 'join', code: h.S.code})); await wait(60) }
		h.S.side(0, 'A'); h.S.side(1, 'A'); h.S.side(2, 'B'); await wait(30); const sent = G[0].S.say('team', 'with me'); await wait(30); G[1].S.say('room', 'hello'); await wait(40);
		ok('2a. net.js: a battle\'s room: the host\'s welcome lets a guest hear and write, sides hold, one\'s own line comes back', sent && h.S.chat && G.every(g => g.S.chat) && JSON.stringify(h.l.chat) == JSON.stringify([{f: 1, ch: 'team', s: 'with me'}, {f: 2, ch: 'room', s: 'hello'}]) && G[0].l.chat.length == 2 && G[1].l.chat.length == 1 && G[2].l.chat.length == 1, [h.l, G.map(g => g.l)]);
		h.S.silence(2, true); await wait(1100); G[1].S.say('room', 'hush'); await wait(40); const n1 = G[0].l.chat.length; h.S.kick(3, 'refused'); await wait(60); h.S.say('room', 'gone?'); await wait(40);
		ok('2b. net.js: silenced by the host: told so; one let go hears no more', G[1].l.no.join() == 'silenced' && n1 == 2 && G[2].l.end && !G[2].l.chat.some(m => m.s == 'gone?') && G[0].l.chat.some(m => m.s == 'gone?'), [G[1].l, G[2].l]);
		/* a changed game that never says hi, or stays after being turned away, hears nothing */
		const spy = await con(hello(3, {want: 'join', code: h.S.code})), spy2 = await con(hello(3, {want: 'join', code: h.S.code})); spy2.send('{"t":"g","k":"hi","proto":3,"ver":"0.9"}'); await wait(50); await wait(1000); h.S.say('room', 'private'); await wait(50);
		ok('2c. net.js: a game that never says who it is, or stays when turned away, hears no line', G[0].l.chat.some(m => m.s == 'private') && !spy.closed && !spy.raw.concat(spy2.raw).some(t => /private/.test(t)), [spy.got, spy2.got]);
		const w = mk('room', {want: 'host', size: 4}); await wait(60); const wg = [0, 1].map(() => mk('room', {want: 'join', code: w.S.code})); await wait(100); w.S.place(1234); wg[0].S.place(1234); wg[1].S.place(5); await wait(40); w.S.say('room', 'here'); w.S.say('team', 'all'); await wait(50);
		ok('2d. net.js: a wing: place() keeps a system\'s line to those in it', wg[0].l.chat.map(m => m.s).join() == 'here,all' && wg[1].l.chat.map(m => m.s).join() == 'all', wg.map(g => g.l));
		const a = mk('session', {want: 'host', ship: 'kestrel'}); await wait(60); const early = a.S.say('room', 'x'), b = mk('session', {want: 'join', code: a.S.code, ship: 'kestrel'}); await wait(120); b.S.say('room', 'luck'); await wait(40);
		ok('2e. net.js: a duel\'s two pilots', early === false && a.l.chat.length == 1 && a.l.chat[0].f === 1 && b.l.chat.length == 1, [a.l, b.l]);
		/* an older relay: it does not say chat, and closes on a message it does not know */
		const [x, y] = Net.pipe(0), seen = []; y.onmessage = m => { seen.push(m); if (m.t == 'hello') y.send({t: 'room', code: 'ABC234'}) }; const old = Net.room(x, {ver: '1.0', want: 'host', size: 4, chat: true}); await wait(50); const said = old.say('team', 'hi'); old.place(5); old.side(0, 'A'); old.silence(1, true); await wait(20);
		ok('2f. net.js: an older relay: chat is not offered, and nothing of it is sent', old.state == 'ready' && old.chat === false && said === false && seen.length == 1, seen);
		const [x2, y2] = Net.pipe(0), seen2 = []; y2.onmessage = m => { seen2.push(m); y2.send({t: 'room', code: 'ABC234', chat: 1}); y2.send({t: 'chat', f: 1, ch: 'room', s: 'x'}) }; let heard = 0; const not = Net.room(x2, {ver: '1.0', want: 'host', size: 4}); not.on('chat', () => heard++); await wait(50);
		ok('2g. net.js: a game that does not ask for chat says and hears nothing of it (as today\'s screens)', !('chat' in seen2[0]) && not.chat === false && heard == 0, seen2);
	} catch (e) { ok('(error) ' + e.stack, false) }
	/* nothing kept, nothing logged */
	{ const {Lobby} = await import(path.join(DIR, 'protocol.mjs')); const lines = []; console.log = console.error = console.info = (...a) => lines.push(a.join(' ')); const L = new Lobby({now: () => 1}), mk = () => L.connect({send() {}, close() {}}), a = mk(), b = mk(); L.message(a, hello(1, {want: 'host'})); L.message(b, hello(1, {want: 'join', code: [...L.rooms.keys()][0]})); L.message(b, '{"t":"chat","ch":"room","s":"SECRETWORD"}'); console.log = log; console.error = err; console.info = log;
	  const dump = (o, seen = new Set()) => { if (typeof o == 'string') return o; if (!o || typeof o != 'object' || seen.has(o)) return ''; seen.add(o); return [...(o instanceof Map ? [...o.keys(), ...o.values()] : o instanceof Set ? o : Object.values(o))].map(v => dump(v, seen)).join(' ') };
	  ok('3. the relay keeps no line and logs none', !lines.length && dump(L).includes('rifthelm') && !dump(L).includes('SECRETWORD'), lines) }
	for (const w of open) w.close(); R.server.close(); R.server.closeAllConnections && R.server.closeAllConnections();
	/* ---- the Worker ---- */
	class WS { constructor() { this.ls = {} } accept() {} addEventListener(n, f) { (this.ls[n] = this.ls[n] || []).push(f) } emit(n, e) { for (const f of this.ls[n] || []) f(e) } send(t) { const o = this.other; setTimeout(() => o.emit('message', {data: t}), 0) } close() { if (this.closed) return; this.closed = true; const o = this.other; setTimeout(() => { o.closed = true; o.emit('close', {}); this.emit('close', {}) }, 0) } }
	globalThis.WebSocketPair = function () { const a = new WS(), b = new WS(); a.other = b; b.other = a; this[0] = a; this[1] = b };
	globalThis.Response = class { constructor(b, i) { this.body = b; this.webSocket = i && i.webSocket } async json() { return JSON.parse(this.body) } };
	globalThis.Request = class { constructor(u, i) { this.url = u; this.headers = new Headers(i && i.headers); this._b = i && i.body } async json() { return JSON.parse(this._b) } };
	const W = await import(path.join(DIR, 'worker.mjs')), env = {}, ns = C => { const m = new Map(); return {idFromName: n => n, get: id => { if (!m.has(id)) m.set(id, new C({}, env)); return {fetch: (u, i) => m.get(id).fetch(typeof u == 'string' ? new Request(u, i) : u)} }} };
	env.ROOMS = ns(W.DuelRoom); env.QUEUE = ns(W.DuelQueue);
	const wcon = async (first, q) => { const r = await W.default.fetch(new Request('https://r/?' + q, {headers: {Upgrade: 'websocket', 'CF-Connecting-IP': '10.2.0.' + ++ip}}), env), w = r.webSocket, p = {got: [], raw: [], closed: false}; w.addEventListener('message', e => { p.raw.push(e.data); p.got.push(JSON.parse(e.data)) }); w.addEventListener('close', () => { p.closed = true }); p.send = m => w.send(typeof m == 'string' ? m : JSON.stringify(m)); p.send(first); await wait(25); return p };
	try { await relay('the Worker', wcon, '4') } catch (e) { ok('(error) ' + e.stack, false) }

	/* ---- chat.js: lines ---- */
	let T = 100, on = true, lang = 'en', saved = null; const B = Chat.book({kind: 'battle', now: () => T, filtering: () => on, lang: () => lang, blocked: ['Old Foe'], save: n => { saved = n }}); B.me = 0; B.sit(0, 'Me'); B.sit(1, 'Ada'); B.sit(2, 'shit head'); B.sit(3, 'OLD  foe');
	B.hear({f: 1, ch: 'room', s: '<img src=x onerror=alert(1)> https://example.org'}); B.hear({f: 2, ch: 'team', s: 'oh shit'}); B.hear({f: 3, ch: 'room', s: 'unheard'}); B.hear({f: 1, ch: 'galaxy', s: 'no such channel'}); B.hear({f: 0, ch: 'room', s: 'mine'});
	const l1 = B.lines(); on = false; const l2 = B.lines(); on = true;
	ok('5a. lines: kept as text, markup and all; the box changes what is shown, both ways, names too; a blocked name is not heard, in whatever letters', l1.length == 3 && l1[0].s == '<img src=x onerror=alert(1)> https://example.org' && l1[1].s == 'oh ****' && l1[1].who == '**** head' && l2[1].s == 'oh shit' && l2[1].who == 'shit head' && l1[2].mine, [l1, l2]);
	B.mute(1, true); const m1 = B.lines().length; B.hear({f: 1, ch: 'room', s: 'muted'}); B.mute(1, false); const m2 = B.lines().length; B.mute(1, true); B.left(1); B.sit(1, 'Bo'); const m3 = !!B.hear({f: 1, ch: 'room', s: 'another player'});
	ok('5b. mute: hides that player\'s lines and hears no more; it goes with the player, not to the next in the seat; nobody mutes themselves', m1 == 2 && m2 == 3 && m3 && (B.mute(0, true), !B.isMuted(0)), [m1, m2, m3]);
	B.block(2, true); const b1 = B.lines().some(l => l.f == 2), s1 = saved; B.left(2); B.sit(4, 'Shit Head'); const b2 = B.isMuted(4); B.unblock('shit head'); const again = Chat.book({kind: 'wing', blocked: s1}); again.sit(1, 'shithead');
	ok('5c. block: kept by name for the settings, known again in another seat and another room, and taken back', !b1 && s1.join() == 'Old Foe,shit head' && b2 && !B.isMuted(4) && saved.join() == 'Old Foe' && again.isMuted(1), [s1, saved]);
	T = 200; const w1 = B.write('  hi \n there  '), w2 = B.write('too soon'); T = 201; const w3 = B.write('x'.repeat(300)); B.next(); T = 203; const w4 = B.write('team'), w5 = B.write('  '); B.next();
	ok('5d. writing: one line a second, 200 characters, the channel chosen (and round again); an empty line is nothing', w1.s == 'hi there' && w1.ch == 'room' && w2.no == 'fast' && w3.s.length == 200 && w4.ch == 'team' && w5 === null && B.channel == 'room' && Chat.book({kind: 'duel'}).channels.join() == 'room', [w1, w2, w4]);
	B.hear({f: 1, ch: 'room', s: 'new'}); const r1 = B.recent().length; T += 10; const r2 = B.recent().length; for (let i = 0; i < 150; i++) B.hear({f: 1, ch: 'room', s: 'n' + i}); ok('5e. the last lines go from the HUD after some seconds; a hundred are kept to read back', r1 == 1 && r2 == 0 && B.lines().length == 100 && B.recent().length == 6);
	ok('5f. text is cleaned: direction marks and unseen characters out, at most three marks on a letter, joiners left alone', Chat.clean('a\u202eb\u200bc\u0007d') == 'abc d' && [...Chat.clean('e' + '\u0336'.repeat(30))].length == 4 && Chat.clean('👩‍🚀') == '👩‍🚀' && Chat.cleanName('n'.repeat(60)).length == 24);
	/* ---- the filter ---- */
	const f = Chat.filter, caught = {en: ['what the fuck', 'SHIT!', 'asshole', 'motherfucker'], es: ['hijo de puta', '¡Mierda!', 'cabrón', 'coño'], pt: ['caralho', 'que merda', 'foda-se', 'porra'], fr: ['merde alors', 'connard', 'enculé', 'petit con'], de: ['Scheiße', 'Arschloch', 'du Hurensohn', 'fick dich'], ru: ['сука', 'иди на хуй', 'блядь', 'пиздец', 'ёбаный'], zh: ['我操', '他妈的', '傻逼'], ja: ['死ね', 'クソゲー', 'くたばれ'], ko: ['씨발', '병신아', '개새끼야', 'ㅅㅂ']};
	const missed = []; for (const l in caught) for (const s of caught[l]) if (f(s, l) == s) missed.push(l + ': ' + s); ok('6a. the filter: words of each of the nine languages', !missed.length, missed);
	const across = ['fuck', 'mierda', 'caralho', 'connard', 'arschloch', 'пиздец', '他妈的', '死ね', '씨발'].filter(s => I18n.LANGS.some(([l]) => f(s, l) == s)); ok('6b. ...each in whatever language the player reads', !across.length, across);
	const dress = ['sh1t', '5hit', '$hit', 'sh*t', 'f**k', 's.h.i.t', 's h i t', 'S-H-I-T', 'fu.ck', 'shiiiit', 'fuuck', 'ｓｈｉｔ', 'shіt', 'sh\u200bit', 's\u0336h\u0336i\u0336t\u0336', 'BigShitFace', 'a$$', 'B1TCH', 'сyka сука', '傻 逼', 'f uu c k'].filter(s => f(s, 'en') == s); ok('6c. ...through the usual disguises: digits, signs, stars, dots, spaces, repeats, look-alike letters, unseen characters', !dress.length, dress);
	const fine = {en: ['Scunthorpe', 'class assassin passes the glass', 'a chink in the armour, cock the gun', 'moose, fodder, pros and cons', 'hello from the shell', 'bay A55, an F4G, hull 455', "it's.hits that count", 'as soon as so', 'I a m here', 'who** wins', '5 * 5 * 5', 'a bite of shiitake', 'Dickens', 'niggardly'], es: ['voy con el equipo', 'cono de luz', 'negro', 'disputa', 'computadora', 'cálculo', 'penetrar el escudo'], pt: ['ele pede ajuda', 'com o reator', 'disputar', 'Maricá', 'a nave é negra'], fr: ['un pique-nique', 'cul-de-sac', 'la conquête', 'concentré', 'il pede', 'député'],
		de: ['bitte ein Ass', 'die dicke Wand', 'hell und dick', 'ich aß Brot', 'die FDP', 'Barsch', 'Fuder', 'Glück'], ru: ['тебе и себе', 'хлеб и небо', 'учебник', 'хуже', 'мандарин', 'бляха', 'трахея', 'Нигерия', 'застрахуй корабль', 'сук дерева', 'жидкий'], zh: ['我操作飞船', '体操', '妈妈的船', '今日你妈妈来', '杂种优势', '傻'], ja: ['パチンコ', 'ジャクソン', '死ねば', '死ねない', 'ファックス', 'よくそんな', 'はやくそれ', '鎮魂 ちんこん', 'サクソフォン'], ko: ['시발점', '3개년 계획', '다시 발사', '보지 마', '자지 않는다', '니미츠', '아저씨 발']};
	const wrong = []; for (const l in fine) for (const s of fine[l]) if (f(s, l) != s) wrong.push(l + ': ' + s + ' > ' + f(s, l)); for (const [l, s] of [['es', 'bite pute con'], ['de', 'con bite porra'], ['en', 'con bite pute cons'], ['pt', 'con dick ass']]) if (f(s, l) != s) wrong.push(l + ': ' + s + ' > ' + f(s, l));
	ok('6d. ...ordinary words of nine languages left alone, those that are rude in another included', !wrong.length, wrong);
	{ const bad = []; let n = 0; const run = (l, s) => { if (typeof s != 'string') return; s = s.normalize('NFC'); n++; for (const v of [l, 'en']) if (f(s, v) != s) bad.push(l + ': ' + s.slice(0, 80)) }; for (const s of I18n.EN) run('en', s); for (const l in I18n.TR) for (const s of I18n.TR[l]) run(l, s); const FS = require(path.join(WWW, 'flashpoint/fp-strings.js')); for (const k in FS) { run('en', k); for (const l in FS[k]) run(l, FS[k][l]) }
	  ok('6e. ...and every string of both games, in every language (' + n + ')', n > 5000 && !bad.length, bad.slice(0, 10)) }
	{ const hard = ['*'.repeat(200), 'f*'.repeat(100), 's h i '.repeat(33), 'fuuuuuuuuuc'.repeat(18), 'a.'.repeat(100), 'shi'.repeat(66), 'クソ糞'.repeat(60)], t = hard.map(s => { const a = performance.now(); f(s, 'en'); return performance.now() - a }); ok('6f. ...no line takes long to read (' + Math.max(...t).toFixed(1) + ' ms at most)', Math.max(...t) < 60, t) }
	ok('6g. ...a star for each character, the rest as it was', f('oh shit, really', 'en') == 'oh ****, really' && f('nothing here', 'en') == 'nothing here');
	console.log(P + '/' + (P + X) + ' passed'); process.exit(X ? 1 : 0);
})();
