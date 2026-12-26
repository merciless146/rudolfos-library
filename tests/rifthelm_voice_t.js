/* Voice without its screens and its microphone (docs/plan-flashpoint-stage-d.md Part D11, step 3): who hears whom, at the Node relay
   over real WebSockets and at the Worker on a stand-in for its runtime, with forged pieces; net.js's side; and voice.js: push to talk,
   pieces put in order through 50 to 300 ms of delay with some lost, loudness, mute, the game's sound lowered.
     node tests/rifthelm_voice_t.js [PORT] */
const path = require('path'), PORT = +(process.argv[2] || 8798), ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tools/duel-relay'), WWW = path.join(ROOT, 'apps/rudolf-rifthelm/www');
const Net = require(path.join(WWW, 'net.js')), Voice = require(path.join(WWW, 'voice.js'));
let P = 0, X = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { X++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 1200) : '')) } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const hello = (proto, o) => JSON.stringify(Object.assign({t: 'hello', proto, game: proto == 3 ? 'flashpoint' : 'rifthelm', ver: '1.0', voice: 1}, proto == 3 && o.want != 'join' ? {size: 16, mode: 'koth'} : proto == 2 && o.want == 'host' ? {size: 4} : {}, o));
const b64 = s => Buffer.from(s).toString('base64');
/* the checks each relay must pass. con(first message, its routing for the Worker) gives {got, raw, closed, send} */
async function relay(name, con, k) {
	const all = [], pl = async (proto, o, off) => { const p = await con(hello(proto, o), 'want=' + o.want + '&ver=1.0&proto=' + proto + (o.code ? '&code=' + o.code : '')); if (!off) p.send({t: 'v', on: true}); all.push(p); return p };
	const pcs = p => p.got.filter(m => m.t == 'v' && m.a !== undefined), nos = p => p.got.filter(m => m.t == 'v' && m.no).map(m => m.no), heard = (ps, s) => ps.map((p, i) => pcs(p).some(m => m.a == b64(s)) ? i : '').join('');
	let n = 0; const say = async (p, ch, s, more) => { p.send(Object.assign({t: 'v', ch, n: n++, a: b64(s), e: 1}, more)); await wait(30) };
	/* a battle: the host; two of side A, two of B, one with no side, one not let in, one with voice off */
	const h = await pl(3, {want: 'host'}), code = h.got[0].code, g = []; for (let i = 0; i < 7; i++) g.push(await pl(3, {want: 'join', code}, i == 6));
	ok(k + 'a. ' + name + ': a game that asks for voice is told the relay carries it, and of chat nothing it did not ask', h.got[0].voice === 1 && g.every(p => p.got[0].voice === 1 && p.got[0].chat === undefined), [h.got, g[0].got]);
	h.send({t: 'side', id: 0, side: 'A'}); ['A', 'A', 'B', 'B', null, 'A', 'A'].forEach((s, i) => { h.send({t: 'side', id: i + 1, side: s}); if (i != 5) h.send({t: 'talk', id: i + 1, may: 'all'}) }); await wait(60);
	const R = [h, ...g];
	await say(g[0], 'room', 'to all'); await say(g[0], 'team', 'to A'); await say(g[2], 'team', 'to B'); await say(h, 'team', 'host to A');
	ok(k + 'b. ' + name + ': speech to the battle reaches everyone let in with voice on, a side\'s that side only, and never the speaker', heard(R, 'to all') == '02345' && heard(R, 'to A') == '02' && heard(R, 'to B') == '4' && heard(R, 'host to A') == '12', R.map(p => pcs(p)));
	ok(k + 'c. ' + name + ': the relay writes who speaks, and nothing but its own fields', pcs(g[1])[0].f === 1 && pcs(g[1]).slice(-1)[0].f === 0 && R.every(p => p.raw.filter(t => /"a":/.test(t)).every(t => /^\{"t":"v","f":\d+,"ch":"(room|team)","n":\d+,"a":"[A-Za-z0-9+/=]*"(,"e":1)?\}$/.test(t))), g[1].raw);
	await say(g[4], 'team', 'no side'); await say(g[5], 'room', 'uninvited'); await say(g[6], 'room', 'voice off');
	ok(k + 'd. ' + name + ': no side, not let in, voice off: heard by nobody, and told why', nos(g[4]).join() == 'side' && nos(g[5]).join() == 'wait' && nos(g[6]).join() == 'off' && !heard(R, 'no side') && !heard(R, 'uninvited') && !heard(R, 'voice off') && !pcs(g[5]).length && !pcs(g[6]).length, [nos(g[4]), nos(g[5]), nos(g[6])]);
	/* forged */
	await say(g[2], 'room', 'forged 1', {f: 1, side: 'A', id: 0}); g[2].send('{"t":"v","f":1,"ch":"team","n":5,"a":"' + b64('forged 2') + '","e":1,"f":0,"to":"A","side":"A"}'); await wait(40);
	const f1 = pcs(g[1]).find(m => m.a == b64('forged 1'));
	ok(k + 'e. ' + name + ': a seat, a side or a receiver the speaker puts in changes nothing', f1 && f1.f === 3 && f1.side === undefined && heard(R, 'forged 2') == '4' && pcs(g[3]).find(m => m.a == b64('forged 2')).f === 3, [f1, heard(R, 'forged 2')]);
	const n0 = g[1].raw.length, h0 = h.raw.length; h.send('{"t":"g","k":"x","t":"v","f":4,"ch":"room","n":1,"a":"AAAA"}'); g[3].send('{"t":"g","k":"x","t":"v","f":1,"ch":"team","n":1,"a":"AAAA"}'); await wait(50);
	const seen = [...g[1].raw.slice(n0), ...h.raw.slice(h0)]; ok(k + 'f. ' + name + ': speech hidden in a game message, the host\'s or a guest\'s, is not taken for a voice by the game', seen.length == 2 && seen.every(t => { const o = JSON.parse(t); return !Net.seatOk(t, o) || o.t == 'g' }), seen);
	await say(g[1], 'galaxy', 'nowhere'); g[1].send({t: 'v', ch: 'room', n: 9, a: 'A'.repeat(644)}); g[1].send({t: 'v', ch: 'room', n: 10, a: 'B'.repeat(640), e: 1}); await wait(40);
	ok(k + 'g. ' + name + ': an unknown channel and a piece over 480 bytes are refused, 480 pass', nos(g[1]).join() == 'channel,long' && pcs(g[0]).slice(-1)[0].a.length == 640, nos(g[1]));
	/* limits: a fast talker loses pieces, not the game */
	for (let i = 0; i < 100; i++) g[0].send({t: 'v', ch: 'room', n: 1000 + i, a: 'AAAA'}); await wait(80); const q = pcs(g[1]).filter(m => m.n >= 1000).length, nf = nos(g[0]).filter(x => x == 'fast').length; g[0].send({t: 'g', k: 'still'}); await wait(40);
	ok(k + 'h. ' + name + ': a hundred pieces at once: the first forty or so pass, one answer says "fast", and the game goes on', q >= 38 && q <= 44 && nf == 1 && !g[0].closed && h.got.some(m => m.k == 'still' && m.f === 1), [q, nf]);
	await wait(2100); for (let i = 0; i < 30; i++) { g[0].send({t: 'v', ch: 'room', n: 2000 + i, a: 'AAAA'}); await wait(58) } ok(k + 'i. ' + name + ': speech at its ordinary pace all passes', pcs(g[1]).filter(m => m.n >= 2000 && m.n < 2100).length == 30 && nos(g[0]).length == 1, pcs(g[1]).filter(m => m.n >= 2000).length);
	/* four at once in a channel; a side's is counted apart */
	await wait(700); for (const p of [h, g[0], g[1], g[2]]) p.send({t: 'v', ch: 'room', n: 3000, a: b64('many')}); g[3].send({t: 'v', ch: 'room', n: 3000, a: b64('fifth')}); g[3].send({t: 'v', ch: 'team', n: 3001, a: b64('own side')}); await wait(40);
	const busy = nos(g[3]).join(), fifth = heard(R, 'fifth'), own = heard(R, 'own side'); h.send({t: 'v', ch: 'room', n: 3001, a: '', e: 1}); g[3].send({t: 'v', ch: 'room', n: 3002, a: b64('now')}); await wait(40);
	ok(k + 'j. ' + name + ': four speak at once in a channel; a fifth is told so, may speak to their side, and gets the first place free', busy == 'busy' && fifth == '' && own == '3' && heard(R, 'now') == '01235', [busy, fifth, own, heard(R, 'now')]);
	/* the host's word, voice off, sides changed */
	await wait(1000); h.send({t: 'talk', id: 2, may: 'hear'}); await wait(20); await say(g[1], 'room', 'silenced?'); await say(h, 'room', 'still here'); h.send({t: 'side', id: 1, side: 'B'}); await wait(20); await say(g[2], 'team', 'new side'); g[0].send({t: 'v', on: false}); await wait(20); await say(h, 'room', 'after off');
	ok(k + 'k. ' + name + ': silenced: hears, is not heard; changed sides: hears the new one; voice off: is sent nothing more', nos(g[1]).slice(-1)[0] == 'silenced' && !heard(R, 'silenced?') && heard(R, 'still here') == '12345' && heard(R, 'new side') == '14' && heard(R, 'after off') == '2345', [nos(g[1]), heard(R, 'still here'), heard(R, 'new side'), heard(R, 'after off')]);
	const bad = [{t: 'v', ch: 'room', n: 1, a: '<b>x'}, {t: 'v', ch: 'room', n: 1.5, a: 'AAAA'}, {t: 'v', ch: 'room', n: 1, a: ''}, {t: 'v', ch: 'room', n: 1, a: 7}], B = []; for (const m of bad) { const p = await pl(3, {want: 'join', code}); p.send(m); B.push(p) } await wait(60);
	ok(k + 'l. ' + name + ': what is not a piece of speech lets its sender go, and only them', B.every(p => p.closed) && !h.closed && !g[1].closed, B.map(p => p.got));
	/* a wing, a duel, another room */
	const w = await pl(2, {want: 'host'}), wg = []; for (let i = 0; i < 3; i++) wg.push(await pl(2, {want: 'join', code: w.got[0].code})); for (let i = 1; i < 4; i++) w.send({t: 'talk', id: i, may: 'all'});
	w.send({t: 'at', at: '1234'}); wg[0].send({t: 'at', at: '1234'}); wg[1].send({t: 'at', at: '99'}); await wait(50); const WR = [w, ...wg]; await say(wg[0], 'room', 'here'); await say(wg[0], 'team', 'wing'); await say(wg[1], 'room', 'alone');
	ok(k + 'm. ' + name + ': a wing: all of it, or those in one\'s system; no other room hears', heard(WR, 'here') == '0' && heard(WR, 'wing') == '023' && heard(WR, 'alone') == '' && !heard(R, 'here') && !heard(R, 'wing') && !heard(WR, 'to all'), WR.map(p => pcs(p)));
	const d = await pl(1, {want: 'host'}), e = await pl(1, {want: 'join', code: d.got[0].code}); await say(e, 'room', 'luck'); await say(d, 'room', 'and you'); await say(d, 'team', 'no team');
	ok(k + 'n. ' + name + ': a duel: the two hear each other, as seats 0 and 1; it has no team', pcs(d).length == 1 && pcs(d)[0].f === 1 && pcs(e).length == 1 && pcs(e)[0].f === 0 && nos(d).join() == 'channel', [d.got, e.got]);
	/* games that did not ask */
	const o = await pl(1, {want: 'host', voice: undefined}, true), c = await pl(1, {want: 'join', code: o.got[0].code}); await say(c, 'room', 'hello?'); const before = JSON.stringify(o.got); o.send({t: 'v', ch: 'room', n: 1, a: 'AAAA'}); await wait(40);
	ok(k + 'o. ' + name + ': a game that did not ask hears nothing of voice, and what it is told is as before', before == JSON.stringify([{t: 'room', code: o.got[0].code}, {t: 'paired', role: 'host'}]) && o.closed && o.got[2].why == 'bad', o.got);
	ok(k + 'p. ' + name + ': nobody is told an address', !/10\.[12]\.\d|127\.0\.0/.test(all.flatMap(p => p.raw).join('\n')));
}
(async () => {
	const {serve} = await import(path.join(DIR, 'relay.mjs')), R = await serve({port: PORT, host: '127.0.0.1', proxy: true}); let ip = 0;
	const open = [], con = async first => { const w = new WebSocket('ws://127.0.0.1:' + PORT + '/', {headers: {'X-Forwarded-For': '10.1.0.' + ++ip}}), p = {w, got: [], raw: [], closed: false}; open.push(w); w.onmessage = e => { p.raw.push(e.data); p.got.push(JSON.parse(e.data)) }; w.onclose = () => { p.closed = true }; p.send = m => { if (w.readyState == 1) w.send(typeof m == 'string' ? m : JSON.stringify(m)) }; await new Promise(r => { w.onopen = r }); p.send(first); for (let i = 0; i < 50 && !p.got.length && !p.closed; i++) await wait(10); return p };
	const log = console.log, err = console.error;
	try { await relay('the Node relay', con, '1') } catch (e) { ok('(error) ' + e.stack, false) }
	/* ---- net.js through the same relay ---- */
	try {
		const url = 'ws://127.0.0.1:' + PORT + '/', mk = (kind, o) => { const l = {v: [], no: []}, S = Net[kind](Net.ws(url, WebSocket), Object.assign({ver: '1.0', voice: true, pilot: {name: 'P'}}, o)); S.on('voice', m => l.v.push(m)); S.on('voiceno', w => l.no.push(w)); return {S, l} };
		const h = mk('room', {proto: 3, game: 'flashpoint', mode: 'koth', want: 'host', size: 16}); h.S.voiceOn(true); await wait(80); const G = []; for (let i = 0; i < 3; i++) { G.push(mk('room', {proto: 3, game: 'flashpoint', want: 'join', code: h.S.code})); if (i < 2) G[i].S.voiceOn(true); await wait(80) }
		h.S.side(0, 'A'); h.S.side(1, 'A'); h.S.side(2, 'B'); await wait(30); const s1 = G[0].S.speak('team', 1, 'AAAA'), s2 = G[1].S.speak('room', 7, 'BBBB', true), s3 = G[2].S.speak('room', 1, 'CCCC'); await wait(50);
		ok('2a. net.js: voice turned on before the relay answers holds; a team\'s, a battle\'s; off: neither speaks nor hears', s1 && s2 && !s3 && JSON.stringify(h.l.v) == JSON.stringify([{f: 1, ch: 'team', n: 1, a: 'AAAA', e: false}, {f: 2, ch: 'room', n: 7, a: 'BBBB', e: true}]) && G[0].l.v.length == 1 && !G[1].l.v.length && !G[2].l.v.length, [h.l, G.map(g => g.l)]);
		h.S.silence(1, true); await wait(30); G[0].S.speak('room', 2, 'AAAA'); G[1].S.voiceOn(false); await wait(30); h.S.speak('room', 1, 'DDDD', true); await wait(40);
		ok('2b. net.js: silenced by the host: told so; turned off: hears no more', G[0].l.no.join() == 'silenced' && G[0].l.v.some(m => m.a == 'DDDD') && !G[1].l.v.length, [G[0].l, G[1].l]);
		const [x, y] = Net.pipe(0), seen = []; y.onmessage = m => { seen.push(m); if (m.t == 'hello') y.send({t: 'room', code: 'ABC234', chat: 1}) }; const old = Net.room(x, {ver: '1.0', want: 'host', size: 4, voice: true}); old.voiceOn(true); await wait(50); const said = old.speak('team', 1, 'AAAA');
		ok('2c. net.js: a relay without voice: not offered, and sent nothing of it', old.voice === false && said === false && seen.length == 1, seen);
		const [x2, y2] = Net.pipe(0), seen2 = []; y2.onmessage = m => { seen2.push(m); y2.send({t: 'room', code: 'ABC234', voice: 1}); y2.send({t: 'v', f: 1, ch: 'room', n: 1, a: 'AAAA'}) }; let got = 0; const not = Net.room(x2, {ver: '1.0', want: 'host', size: 4}); not.on('voice', () => got++); await wait(50);
		ok('2d. net.js: a game that does not ask says and hears nothing of voice (as today\'s)', !('voice' in seen2[0]) && not.voice === false && got == 0, seen2);
	} catch (e) { ok('(error) ' + e.stack, false) }
	/* nothing kept, nothing logged; a slow line is spared; places are given back */
	{ const {Lobby, VOICE} = await import(path.join(DIR, 'protocol.mjs')); const lines = []; console.log = console.error = console.info = (...a) => lines.push(a.join(' ')); let T = 1; const L = new Lobby({now: () => T}), mk = () => { const s = {slow: false, send(t) { s.out.push(t) }, close() {}, late: () => s.slow}; Object.defineProperty(s, 'out', {value: [], enumerable: false}); return [L.connect(s), s] }, [a, sa] = mk(), [b, sb] = mk();
	  const M = (c, m) => L.message(c, JSON.stringify(m)); L.message(a, hello(1, {want: 'host'})); L.message(b, hello(1, {want: 'join', code: JSON.parse(sa.out[0]).code})); M(a, {t: 'v', on: true}); M(b, {t: 'v', on: true}); M(a, {t: 'v', ch: 'room', n: 1, a: 'SECRETSOUND+'}); const n1 = sb.out.length; sb.slow = true; M(a, {t: 'v', ch: 'room', n: 2, a: 'AAAA'}); const n2 = sb.out.length; const room = a.room, held = room.talk.size; L.closed(a);
	  console.log = log; console.error = console.info = err;
	  const dump = (o, seen = new Set()) => { if (typeof o == 'string') return o; if (!o || typeof o != 'object' || seen.has(o)) return ''; seen.add(o); return [...(o instanceof Map ? [...o.keys(), ...o.values()] : o instanceof Set ? o : Object.values(o))].map(v => dump(v, seen)).join(' ') };
	  ok('3. the relay keeps no sound and logs none; a player whose line is behind is sent none; who leaves gives up their place', !lines.length && !/SECRETSOUND/.test(dump(L) + dump(a) + dump(room)) && sb.out[n1 - 1].includes('SECRETSOUND') && n2 == n1 && held == 1 && room.talk.size == 0 && VOICE.chars == Voice.VOICE.max / 3 * 4, [lines, n1, n2, held]) }
	for (const w of open) w.close(); R.server.close(); R.server.closeAllConnections && R.server.closeAllConnections();
	/* ---- the Worker ---- */
	class WS { constructor() { this.ls = {} } accept() {} addEventListener(n, f) { (this.ls[n] = this.ls[n] || []).push(f) } emit(n, e) { for (const f of this.ls[n] || []) f(e) } send(t) { const o = this.other; setTimeout(() => o.emit('message', {data: t}), 0) } close() { if (this.closed) return; this.closed = true; const o = this.other; setTimeout(() => { if (!o.closed) { o.closed = true; o.emit('close', {}) } }, 0) } }
	globalThis.WebSocketPair = function () { const a = new WS(), b = new WS(); a.other = b; b.other = a; this[0] = a; this[1] = b };
	globalThis.Response = class { constructor(b, i) { this.body = b; this.webSocket = i && i.webSocket } async json() { return JSON.parse(this.body) } };
	globalThis.Request = class { constructor(u, i) { this.url = u; this.headers = new Headers(i && i.headers); this._b = i && i.body } async json() { return JSON.parse(this._b) } };
	const W = await import(path.join(DIR, 'worker.mjs')), env = {}, ns = C => { const m = new Map(); return {idFromName: n => n, get: id => { if (!m.has(id)) m.set(id, new C({}, env)); return {fetch: (u, i) => m.get(id).fetch(typeof u == 'string' ? new Request(u, i) : u)} }} };
	env.ROOMS = ns(W.DuelRoom); env.QUEUE = ns(W.DuelQueue);
	const wcon = async (first, q) => { const r = await W.default.fetch(new Request('https://r/?' + q, {headers: {Upgrade: 'websocket', 'CF-Connecting-IP': '10.2.0.' + ++ip}}), env), w = r.webSocket, p = {got: [], raw: [], closed: false}; w.addEventListener('message', e => { p.raw.push(e.data); p.got.push(JSON.parse(e.data)) }); w.addEventListener('close', () => { p.closed = true }); p.send = m => w.send(typeof m == 'string' ? m : JSON.stringify(m)); p.send(first); for (let i = 0; i < 50 && !p.got.length && !p.closed; i++) await wait(5); return p };
	try { await relay('the Worker', wcon, '4') } catch (e) { ok('(error) ' + e.stack, false) }

	/* ---- voice.js ---- */
	const V = Voice.VOICE; { let bad = 0; for (let n = 0; n <= 480; n++) { const b = new Uint8Array(n).map(() => Math.random() * 256), s = Voice.pack(b); if (s != Buffer.from(b).toString('base64') || Buffer.compare(Buffer.from(Voice.unpack(s)), Buffer.from(b))) bad++ } ok('5a. bytes to base64 and back, 0 to 480; what is not base64, or too much, is nothing', !bad && [5, 'A', '<b>x', 'AA=A', 'A'.repeat(644)].every(s => Voice.unpack(s) === null), bad) }
	{ let T = 0; const out = [], marks = [], M = Voice.mouth({now: () => T, changed: o => marks.push(o), send: (ch, n, a, e) => { out.push([ch, n, a, e]); return true }, coder: got => { let k = 0; return {feed: f => { k += f.length; while (k >= 2880) { k -= 2880; got(new Uint8Array([1, 2, 3])) } }, finish: async () => { if (k) got(new Uint8Array([9])) }, close() {}} }}), pc = new Float32Array(1000);
	  const a = M.press('room'), f0 = M.feed(pc); M.turn(true); const none = !out.length; const b = M.press('galaxy'), c = M.press('room'); for (let i = 0; i < 4; i++) M.feed(pc); const during = M.open; M.release(); const after = M.feed(pc); await wait(5); const one = out.splice(0);
	  ok('5b. push to talk: nothing before voice is on; pieces while held, the rest and an end when let go; the mark follows', !a && !f0 && none && !b && c && during && !after && !M.open && JSON.stringify(one) == JSON.stringify([['room', 0, 'AQID', false], ['room', 1, 'CQ==', false], ['room', 2, '', true]]) && marks.join() == 'true,false', [one, marks]);
	  M.press('room'); M.feed(new Float32Array(2880)); M.press('team'); M.feed(new Float32Array(2880)); T = 61; const kept = M.feed(pc); await wait(5); const two = out.splice(0); ok('5c. the other channel\'s key ends the first at once; a key stuck for a minute lets go', two.map(x => x[0] + (x[3] ? '.' : '')).join() == 'room,room.,team,team.' && !kept && !M.open, two);
	  M.press('room'); M.feed(new Float32Array(2880)); M.turn(false); const three = out.splice(0); await wait(5); ok('5d. voice turned off stops it at once, end and all', three.length == 2 && three[1][3] && !out.length && !M.press('room') && !M.open, three) }
	/* speech of 5 s through a line with delay d1..d2 ms and a share lost; TCP keeps the order, but a piece may be missing where the relay held it back */
	const run = (d1, d2, lossy, spells) => { let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, L = Voice.line(), ev = []; let arr = 0, n = 0; const sent = [];
		for (let s = 0; s < spells; s++) { for (let i = 0; i < 83; i++) { const t = s * 6.5 + i * 0.06; arr = Math.max(arr, t + (d1 + rnd() * (d2 - d1)) / 1000); if (!(lossy && rnd() < lossy)) ev.push([arr, n, false]); sent.push([n, s]); n++ } ev.push([arr, n++, true]) }
		const play = []; let e = 0; for (let t = 0; t < spells * 6.5 + 1; t += 0.02) { while (e < ev.length && ev[e][0] <= t) { L.hear(ev[e][1], ev[e][2] ? null : new Uint8Array([1]), ev[e][2], ev[e][0]); e++ } for (const p of L.due(t + 0.08)) if (p.b && p.at >= t - 0.02) play.push(p) }
		const order = play.every((p, i) => !i || p.n > play[i - 1].n && p.at >= play[i - 1].at + 0.0599), lastSpell = play.filter(p => p.n >= (spells - 1) * 84).length; return {got: play.length, of: ev.length - spells, order, lastSpell, wait: +L.wait.toFixed(3), lost: L.lost, late: L.late} };
	{ const a = run(50, 50, 0, 2), b = run(50, 300, 0, 3), c = run(50, 300, 0.05, 3), d = run(300, 300, 0.05, 2);
	  ok('5e. an even line, 50 ms: every piece, 0.12 s behind', a.got == a.of && a.wait == 0.12 && a.order && !a.lost && !a.late, a);
	  ok('5f. 50 to 300 ms, uneven: in order, evenly spaced, and nearly all played once the wait has grown', b.order && b.got / b.of > 0.9 && b.lastSpell >= 80 && b.wait > 0.12 && b.wait <= 0.4, b);
	  /* (after two seconds of it, the wait has met the unevenness: on the third second and later, over 300 such lines) */
	  const late = []; for (let k = 1; k <= 300; k++) { let seed = k * 7919; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, L = Voice.line(), ev = []; let arr = 0, e = 0, got = 0; for (let i = 0; i < 80; i++) { arr = Math.max(arr, i * 0.06 + 0.05 + rnd() * 0.25); ev.push([arr, i]) }
		for (let t = 0; t < 6; t += 0.02) { while (e < 80 && ev[e][0] <= t) { L.hear(ev[e][1], new Uint8Array([1]), false, ev[e][0]); e++ } for (const p of L.due(t + V.ahead)) if (p.b && p.n >= 33) got++ } late.push(47 - got) }
	  ok('5f2. ...and grows by enough at once: from the third second on, of 300 such lines, 1 piece in 100 at most comes too late, and 3 of 47 in the worst', late.reduce((a, b) => a + b, 0) / 300 / 47 < 0.01 && Math.max(...late) <= 3, [late.reduce((a, b) => a + b, 0) / 300 / 47, Math.max(...late)]);
	  ok('5g. ...with 5 in 100 lost: gaps where they were, the rest in place', c.order && c.got / c.of > 0.9 && c.lost > 5 && d.order && d.got == d.of && d.wait == 0.12, [c, d]) }
	{ const L = Voice.line(), b = new Uint8Array(1); L.hear(10, b, false, 0); L.hear(11, b, false, 0.06); L.hear(12, null, true, 0.1); L.hear(13, b, false, 0.15); L.hear(14, b, false, 0.21); L.hear(900, b, false, 1); const p = L.due(5); ok('5h. let go and pressed again at once, or numbers that jump: nothing lost, nothing over the last words', p.filter(x => x.b).map(x => x.n).join() == '10,11,13,14,900' && p.filter(x => x.b).every((x, i, a) => !i || x.at >= a[i - 1].at + 0.0599) && !L.lost && L.due(9).length == 0, p) }
	{ let T = 0, saved = null, blocked = false; const E = Voice.ears({now: () => T, loud: [['ADA ', 0.5], ['x', 99], 7], save: l => { saved = l }, muted: f => f == 2 && blocked}); E.sit(1, 'Ada'); E.sit(2, 'Bo'); const say = (f, n, e) => E.hear({f, ch: 'team', n, a: e ? '' : 'AAAA', e: !!e});
	  say(1, 1); say(2, 1); const t1 = E.talking(), d1 = E.due(1); T = 0.1; blocked = true; const t2 = E.talking(), h2 = say(2, 2); E.mute(1, true); const h1 = say(1, 2); E.mute(1, false); say(1, 2); say(1, 3, true); T = 0.35; const t3 = E.talking();
	  ok('6a. who speaks, with their channel; loudness known again by name; a mute here, or typed chat\'s mute and block, is not heard', JSON.stringify(t1) == '[{"f":1,"ch":"team"},{"f":2,"ch":"team"}]' && d1.find(x => x.f == 1).loud == 0.5 && d1.find(x => x.f == 2).loud == 1 && t2.length == 1 && !h2 && !h1 && !t3.length, [t1, t2, t3]);
	  E.setLoud(2, 9); E.setLoud(1, 1); E.left(2); E.sit(3, 'BO'); ok('6b. loudness: 0 to twice, kept for the settings under the name, and forgotten at the ordinary', E.loud(3) == 2 && JSON.stringify(saved.filter(x => x[0] != 'x')) == '[["bo",2]]', saved);
	  T = 10; const quiet = E.duck(1); say(1, 50); for (let i = 0; i < 20; i++) E.duck(0.016); const low = E.ducked; T = 11; for (let i = 0; i < 60; i++) E.duck(0.016); ok('6c. the game\'s sound goes to six tenths while someone speaks, and back', quiet == 1 && Math.abs(low - V.duck) < 0.01 && E.ducked == 1, [quiet, low, E.ducked]);
	  E.on = false; ok('6d. voice off: nothing heard, nobody shown', !say(1, 60) && !E.talking().length && !E.hear({f: 1, ch: 'room', n: 1, a: '<b>x'})) }
	console.log(P + '/' + (P + X) + ' passed'); process.exit(X ? 1 : 0);
})();
