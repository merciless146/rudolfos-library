/* ===== The duel relay on Cloudflare Workers (Rifthelm duels, 0.5.2) =====
   The same protocol as relay.mjs (protocol.mjs), with a Durable Object per match:
   - the Worker reads the hello's routing from the address (?want=host|join|quick&ver=&code=, net.js helloUrl) and
     sends the connection to the match's object (DuelRoom, named by the room's code): a new code for host; the code
     given for join; for quick, the queue (DuelQueue, one object) gives the code of the room waiting for that version,
     or a new one, which then waits;
   - each DuelRoom holds one room (Lobby with single: its code): it pairs the two, passes their messages, checks the
     versions and the limits, and tells the queue when its quick-match room starts or stops waiting.
   (Protocol 3, Flashpoint's rooms of sixteen: ?proto=3&want=quick&ver=&mode=) each room tells the queue its mode, how
   many are in it and whether it is open, when that changes and every 20 s; the queue sends a newcomer to the fullest. A
   room that filled or closed on the way answers "full" or "room", and the game asks again. Rooms say it again because an
   object with nothing to do is put away with all it had in memory: a duel's waiting room says so every 20 s too.
   Nothing is stored (the objects keep only what's in memory while the match lasts); no address is passed on or kept.
   Deploying it (README.md) needs a Cloudflare account: that is the owner's to do.
   GPL-2.0-or-later. ===== */
import {Lobby, makeCode, codeOk, modeOk, LIMITS} from './protocol.mjs';

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const verOk = v => typeof v == 'string' && /^[0-9A-Za-z.+-]{1,20}$/.test(v);
const json = o => new Response(JSON.stringify(o), {headers: {'Content-Type': 'application/json'}});
const ABOUT = 'Rifthelm duel relay (WebSocket): docs/duel-protocol.md\n';

export default {
	async fetch(req, env) {
		const u = new URL(req.url);
		if ((req.headers.get('Upgrade') || '').toLowerCase() != 'websocket') return new Response(ABOUT, {headers: {'Content-Type': 'text/plain; charset=utf-8'}});
		const want = u.searchParams.get('want'), ver = u.searchParams.get('ver') || '';
		let code;
		if (want == 'host') code = makeCode(rnd);
		else if (want == 'join') { code = (u.searchParams.get('code') || '').toUpperCase(); if (!codeOk(code)) code = 'NOROOM' }   /* (a room never made: it answers "no duel with that code") */
		else if (want == 'quick' && u.searchParams.get('proto') == '3' && verOk(ver) && modeOk(u.searchParams.get('mode'))) {
			const q = env.QUEUE.get(env.QUEUE.idFromName('queue'));
			code = (await (await q.fetch('https://queue/find', {method: 'POST', body: JSON.stringify({ver, mode: u.searchParams.get('mode')})})).json()).code;
		}
		else if (want == 'quick' && verOk(ver)) {
			const q = env.QUEUE.get(env.QUEUE.idFromName('queue'));
			code = (await (await q.fetch('https://queue/take', {method: 'POST', body: JSON.stringify({ver})})).json()).code;
		} else return new Response('A hello\'s routing is missing (?want=host|join|quick&ver=...)\n', {status: 400});
		const room = env.ROOMS.get(env.ROOMS.idFromName(code));
		return room.fetch(new Request('https://room/' + code, req));
	}
};

/* one match: its room, while it lasts */
export class DuelRoom {
	constructor(state, env) { this.state = state; this.env = env; this.lobby = null; this.timer = null; this.told = 0 }
	queue(path, o) { const q = this.env.QUEUE.get(this.env.QUEUE.idFromName('queue')); return q.fetch('https://queue' + path, {method: 'POST', body: JSON.stringify(o)}).catch(() => null) }
	/* (protocol 3) what the queue needs to know of this room */
	tell(r) { this.told = Date.now(); return this.queue('/room', {code: r.code, ver: r.ver, mode: r.mode, n: 1 + r.guests.length, size: r.size, open: !!r.open}) }
	again() {
		if (Date.now() - this.told < 20000) return; this.told = Date.now();
		for (const r of this.lobby.rooms.values()) if (r.proto == 3) this.tell(r); else if (r.quick && !r.guest) this.queue('/wait', {code: r.code, ver: r.ver, again: true});
	}
	async fetch(req) {
		const code = new URL(req.url).pathname.slice(1), ip = req.headers.get('CF-Connecting-IP') || null;
		if (!this.lobby) this.lobby = new Lobby({single: code, rnd,
			quickWait: (c, ver) => this.queue('/wait', {code: c, ver}),
			roomGone: r => { if (r.proto == 3) this.queue('/shut', {code: r.code, ver: r.ver}); else if (r.quick && !r.guest) this.queue('/gone', {code: r.code, ver: r.ver}) },
			roomSay: r => this.tell(r)});
		const pair = new WebSocketPair(), client = pair[0], server = pair[1];
		server.accept();
		const sock = {send: t => { try { server.send(t) } catch (e) {} }, close: (c, w) => { try { server.close(c, w) } catch (e) {} }, ip};   /* (ip: for a removed player only, in memory while the room lasts) */
		const c = this.lobby.connect(sock);
		server.addEventListener('message', e => this.lobby.message(c, typeof e.data == 'string' ? e.data : null));
		server.addEventListener('close', () => this.lobby.closed(c));
		server.addEventListener('error', () => this.lobby.closed(c));
		if (!this.timer) this.timer = setInterval(() => { this.lobby.sweep(); this.again(); if (!this.lobby.clients.size) { clearInterval(this.timer); this.timer = null } }, 1000);
		return new Response(null, {status: 101, webSocket: client});
	}
}

/* the quick-match queue: for each version, the code of the room waiting (for 10 minutes at most) */
export class DuelQueue {
	constructor(state) { this.state = state; this.waiting = new Map(); this.rooms = new Map(); this.taken = new Map() }
	async fetch(req) {
		const path = new URL(req.url).pathname, o = await req.json().catch(() => ({})), now = Date.now();
		if (!verOk(o.ver)) return json({error: 'bad'});
		for (const [v, w] of this.waiting) if (now - w.at > LIMITS.waiting * 1000) this.waiting.delete(v);
		if (path == '/take') {
			const w = this.waiting.get(o.ver);
			if (w) { this.waiting.delete(o.ver); this.taken.set(w.code, now); return json({code: w.code}) }
			const code = makeCode(rnd); this.waiting.set(o.ver, {code, at: now}); return json({code});
		}
		for (const [c, at] of this.taken) if (now - at > 30000) this.taken.delete(c);
		if (path == '/wait' && o.again && (this.taken.has(o.code) || this.waiting.has(o.ver))) return json({});   /* (someone is on the way to it, or another room waits) */
		/* protocol 3: the rooms as they last said, forgotten after a minute without a word */
		for (const [c, r] of this.rooms) if (now - r.at > 60000) this.rooms.delete(c);
		if (path == '/find' && modeOk(o.mode)) {
			let best = null; for (const r of this.rooms.values()) if (r.open && r.ver == o.ver && r.mode == o.mode && r.n < r.size && (!best || r.n > best.n)) best = r;
			if (best) { best.n++; return json({code: best.code}) }   /* (counted as there until the room says otherwise) */
			return json({code: makeCode(rnd)});
		}
		if (path == '/room' && codeOk(o.code) && modeOk(o.mode)) { this.rooms.set(o.code, {code: o.code, ver: o.ver, mode: o.mode, n: +o.n || 1, size: +o.size || 2, open: o.open === true, at: now}); return json({}) }
		if (path == '/shut' && codeOk(o.code)) { this.rooms.delete(o.code); return json({}) }
		if (path == '/wait' && codeOk(o.code)) { this.waiting.set(o.ver, {code: o.code, at: now}); return json({}) }
		if (path == '/gone' && codeOk(o.code)) { const w = this.waiting.get(o.ver); if (w && w.code == o.code) this.waiting.delete(o.ver); return json({}) }
		return json({error: 'bad'});
	}
}
