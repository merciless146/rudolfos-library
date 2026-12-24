/* Protocol 3 of the relay (docs/plan-flashpoint-stage-d.md Part D2): Flashpoint's rooms of up to sixteen, in the Node relay
   over real WebSockets, and quick match in the Worker on a stand-in for its runtime. Protocols 1 and 2: rifthelm_duel_relay_t.js.
     node tests/flashpoint_relay_t.js [PORT] */
const path = require('path'), PORT = +(process.argv[2] || 8794), DIR = path.join(__dirname, '..', 'tools/duel-relay');
let P = 0, X = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { X++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const hi = o => JSON.stringify(Object.assign({t: 'hello', proto: 3, game: 'flashpoint', ver: '0.36.0'}, o)), host = o => hi(Object.assign({want: 'host', size: 16, mode: 'koth'}, o)), quick = o => hi(Object.assign({want: 'quick', size: 16, mode: 'koth'}, o));
const Net = require(path.join(__dirname, '..', 'apps/rudolf-rifthelm/www/net.js'));
(async () => {
	const {serve} = await import(path.join(DIR, 'relay.mjs')), {Lobby, LIMITS} = await import(path.join(DIR, 'protocol.mjs'));
	const R = await serve({port: PORT, host: '127.0.0.1', proxy: true});
	let ipn = 0;
	const pl = async (first, ip) => { const w = new WebSocket('ws://127.0.0.1:' + PORT + '/', {headers: {'X-Forwarded-For': ip || '10.1.' + (++ipn >> 8) + '.' + (ipn & 255)}}), p = {w, got: [], raw: [], closed: false}; w.onmessage = e => { p.raw.push(e.data); p.got.push(JSON.parse(e.data)) }; w.onclose = () => { p.closed = true };
		await new Promise(r => { w.onopen = r; w.onerror = r }); p.send = o => w.send(typeof o == 'string' ? o : JSON.stringify(o)); p.last = () => p.got[p.got.length - 1]; if (first) { p.send(first); await wait(25) } return p };
	try {
		const h = await pl(host()), code = h.got[0].code, gs = []; for (let i = 0; i < 15; i++) gs.push(await pl(hi({want: 'join', code})));
		const over = await pl(hi({want: 'join', code}));
		ok('1. a room of sixteen: fifteen guests take seats 1 to 15, each told the code and the kind of battle; the host hears each; a seventeenth is turned away ("full")', h.got[0].t == 'room' && h.got[0].open === false && gs.every((g, i) => g.last().t == 'paired' && g.last().id == i + 1 && g.last().mode == 'koth' && g.last().code == code) && h.got.filter(m => m.t == 'joined').length == 15 && over.got[0].why == 'full' && over.closed, [h.got.slice(0, 3), over.got]);
		h.send('{"t":"g","k":"st","n":1}'); h.send('{"t":"g","to":1,"k":"a"}'); h.send('{"t":"g","to":11,"k":"b"}'); h.send('{"t":"g","to":15,"k":"c"}'); await wait(80);
		const only = k => gs.map((g, i) => g.got.some(m => m.k == k) ? i + 1 : 0).filter(Boolean).join();
		ok('2. the host is heard by all, or by the one seat it names (1, 11 and 15 told apart)', gs.every(g => g.got.some(m => m.k == 'st')) && only('a') == '1' && only('b') == '11' && only('c') == '15', [only('a'), only('b'), only('c')]);
		const n0 = h.raw.length; gs[11].send('{"t":"g","f":2,"k":"in","n":1}'); gs[11].send('{"t":"g","k":"in","n":2,"f":2}'); gs[11].send('{"t":"g","k":"in","n":3,"t":"left","id":4}'); gs[11].send('{"t":"g","to":3,"k":"in","n":4}'); await wait(80);
		const f = h.raw.slice(n0); ok('3. a guest is heard by the host only, as its own seat (12), whatever seat or kind it writes', f.length == 4 && f.every(t => { const o = JSON.parse(t); return o.f == 12 && o.t == 'g' && Net.seatOk(t, o) }) && !gs[1].got.some(m => m.k == 'in') && !gs[2].got.some(m => m.k == 'in'), f);
		h.send({t: 'kick', id: 5}); await wait(80); const back = await pl(hi({want: 'join', code}), '10.1.0.6'), other = await pl(hi({want: 'join', code}));
		ok('4. the host removes seat 5: told so and let go, and cannot come back to this room; another takes the seat', gs[4].last().why == 'removed' && gs[4].closed && h.got.some(m => m.t == 'left' && m.id == 5) && back.got[0].why == 'removed' && other.last().id == 5, [gs[4].got, back.got, other.got]);
		const away = await pl(host(), '10.1.0.6'); ok('5. ...but may play elsewhere', away.got[0].t == 'room'); away.w.close();
		gs[0].send({t: 'kick', id: 2}); await wait(60); ok('6. a guest cannot remove anyone: it is let go itself', gs[0].closed && !gs[1].closed);
		h.w.close(); await wait(100); ok('7. the host leaves: everyone is told, and the room is gone', gs.slice(1, 4).every(g => g.last().t == 'left' && g.closed) && R.lobby.rooms.size == 0);
		/* quick match */
		const q1 = await pl(quick()); ok('8. quick match with no room waiting: the player hosts a new one, open', q1.got[0].t == 'room' && q1.got[0].open === true, q1.got);
		const q2h = await pl(host()); q2h.send({t: 'open', on: true}); await wait(20); const a1 = await pl(hi({want: 'join', code: q2h.got[0].code})), q3 = await pl(quick());
		ok('9. a newcomer is sent to the fullest open room', q3.last().code == q2h.got[0].code && q3.last().id == 2, q3.got);
		const t1 = await pl(quick({mode: 'tdm'})), v1 = await pl(quick({ver: '0.35.0'})); ok('10. another kind of battle, or another version, is not mixed in', t1.got[0].t == 'room' && v1.got[0].t == 'room');
		q2h.send({t: 'open', on: false}); await wait(20); const q4 = await pl(quick()); ok('11. a room its host has closed gets nobody by quick match (they go to the other), and still takes its code', q4.last().code == q1.got[0].code && (await pl(hi({want: 'join', code: q2h.got[0].code}))).last().id == 3, q4.got);
		const inv = await pl(hi({want: 'join', code: q1.got[0].code})); ok('12. a room made by quick match can be joined by its code too', inv.last().t == 'paired', inv.got);
		const bad = []; for (const m of [host({size: 17}), host({size: 1}), host({mode: undefined}), host({mode: 'K<b>'}), host({game: 'rifthelm'}), JSON.stringify({t: 'hello', proto: 2, game: 'flashpoint', ver: '1', want: 'host', size: 4})]) bad.push(await pl(m));
		ok('13. refused: a size of 17 or 1, no kind of battle or an odd one, another protocol\'s game', bad.every(b => b.got[0].why == 'bad' && b.closed), bad.map(b => b.got));
		const d = await pl(JSON.stringify({t: 'hello', proto: 1, game: 'rifthelm', ver: '0.36.0', want: 'join', code: q1.got[0].code})), w2 = await pl(JSON.stringify({t: 'hello', proto: 2, game: 'rifthelm', ver: '0.36.0', want: 'join', code: q1.got[0].code}));
		ok('14. a duel\'s or a wing\'s player cannot join a battle\'s room', d.got[0].why == 'room' && w2.got[0].why == 'room');
		const all = [h, ...gs, q1, q3, back].flatMap(p => p.raw).join('\n') + await (await fetch('http://127.0.0.1:' + PORT + '/health')).text(); ok('15. nobody is told an address', !/10\.1\.\d|127\.0\.0/.test(all));
		/* a slow line, and the timers */
		{ let T = 0; const out = [], L = new Lobby({now: () => T}), c = L.connect({send: t => out.push(t), close: (k, w) => out.push('closed ' + w)}); L.message(c, host()); T = 700; c.heard = T; L.sweep(); const still = !c.gone; T = 761; L.sweep();
		  ok('16. a host alone plays on past ten minutes (beside bots), and is let go after 60 s of silence', still && c.gone && out.includes('closed time'), out) }
		{ const net = require('net'), sh = await pl(host()), s = net.connect(PORT, '127.0.0.1'), m = Buffer.from(hi({want: 'join', code: sh.got[0].code})), mask = Buffer.alloc(4); s.write('GET / HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: AAAAAAAAAAAAAAAAAAAAAA==\r\nSec-WebSocket-Version: 13\r\n\r\n');
		  await new Promise(r => s.once('data', r)); s.write(Buffer.concat([Buffer.from([0x81, 0x80 | 126, m.length >> 8, m.length & 255]), mask, m])); await wait(80); s.pause(); s.on('error', () => {}); const joined = sh.got.some(x => x.t == 'joined');
		  let left = false; for (let i = 0; i < 1800 && !left; i++) { sh.send('{"t":"g","x":"' + 'x'.repeat(8000) + '"}'); if (i % 80 == 79) await wait(1000 * 80 / 85); left = sh.got.some(x => x.t == 'left') }
		  ok('17. a player who stops reading is let go once 1 MB waits for them; the host is told and plays on', joined && left && !sh.closed, {joined, left, closed: sh.closed, last: sh.last()}); s.destroy() }
		{ const bh = await pl(host()), bg = await pl(hi({want: 'join', code: bh.got[0].code})); for (let i = 0; i < 60; i++) bh.send('{"t":"g","n":' + i + ',"x":"' + 'x'.repeat(3600) + '"}'); await wait(200);
		  ok('17a. sixty states arriving at once (a line that stalled) are all passed on, and the host is not let go for it', !bh.closed && bg.got.filter(m => m.t == 'g').length == 60, {closed: bh.closed, n: bg.got.length}) }
	} catch (e) { ok('(error) ' + (e.stack || e), false) }
	R.server.close(); R.server.closeAllConnections && R.server.closeAllConnections();
	/* ---- the Worker's quick match ---- */
	class WS { constructor() { this.ls = {} } accept() {} addEventListener(n, f) { (this.ls[n] = this.ls[n] || []).push(f) } emit(n, e) { for (const f of this.ls[n] || []) f(e) } send(t) { const o = this.other; setTimeout(() => o.emit('message', {data: t}), 0) } close() { if (this.closed) return; this.closed = true; const o = this.other; setTimeout(() => { o.closed = true; o.emit('close', {}); this.emit('close', {}) }, 0) } }
	globalThis.WebSocketPair = function () { const a = new WS(), b = new WS(); a.other = b; b.other = a; this[0] = a; this[1] = b };
	globalThis.Response = class { constructor(b, i) { this.body = b; this.status = i && i.status || 200; this.webSocket = i && i.webSocket } async json() { return JSON.parse(this.body) } };
	globalThis.Request = class { constructor(u, i) { this.url = u; this.headers = new Headers(i && i.headers); this._b = i && i.body } async json() { return JSON.parse(this._b) } };
	const W = await import(path.join(DIR, 'worker.mjs')), env = {}, ns = C => { const m = new Map(); return {m, idFromName: n => n, get: id => { if (!m.has(id)) m.set(id, new C({}, env)); return {fetch: (u, i) => m.get(id).fetch(typeof u == 'string' ? new Request(u, i) : u)} }} };
	env.ROOMS = ns(W.DuelRoom); env.QUEUE = ns(W.DuelQueue);
	const con = async (q, first, ip) => { const r = await W.default.fetch(new Request('https://r/?' + q, {headers: {Upgrade: 'websocket', 'CF-Connecting-IP': ip || '10.2.0.1'}}), env), w = r.webSocket, p = {got: [], closed: false}; w.addEventListener('message', e => p.got.push(JSON.parse(e.data))); w.addEventListener('close', () => { p.closed = true }); p.send = o => w.send(typeof o == 'string' ? o : JSON.stringify(o)); p.close = () => w.close(); p.send(first); await wait(25); return p };
	const QQ = 'want=quick&proto=3&ver=0.36.0&mode=koth', a = await con(QQ, quick()), b = await con(QQ, quick()), c = await con(QQ, quick()), z = await con('want=quick&proto=3&ver=0.36.0&mode=tdm', quick({mode: 'tdm'}));
	ok('18. the Worker: the first by quick match hosts, the next two are sent to that room; another kind of battle gets a room of its own', a.got[0].open === true && b.got[0].code == a.got[0].code && c.got[0].id == 2 && z.got[0].t == 'room' && z.got[0].code != a.got[0].code, [a.got, b.got, c.got, z.got]);
	env.QUEUE.m.clear(); for (const r of env.ROOMS.m.values()) { r.told = 0; r.again() } await wait(20); const d = await con(QQ, quick());
	ok('19. ...the queue put away with all it knew: the rooms tell it again, and the next player still finds the battle', d.got[0].code == a.got[0].code && d.got[0].id == 3, d.got);
	a.send({t: 'kick', id: 1}); await wait(25); const k = await con('want=join&ver=0.36.0&code=' + a.got[0].code, hi({want: 'join', code: a.got[0].code}), '10.2.0.1');
	ok('20. ...a removed player is kept out of that room by the address Cloudflare gives', b.got.slice(-1)[0].why == 'removed' && k.got[0].why == 'removed', [b.got, k.got]);
	a.close(); await wait(30); const e = await con(QQ, quick()); ok('21. ...the host gone, the queue forgets the room', e.got[0].t == 'room' && e.got[0].code != a.got[0].code, e.got);
	console.log(P + '/' + (P + X) + ' passed'); process.exit(X ? 1 : 0);
})();
