/* ===== The duel relay's protocol: rooms, codes and the quick-match queue (Rifthelm duels, 0.5.2; co-op rooms, 0.6.0) =====
   The same in every relay: relay.mjs (Node, anywhere: online, or a LAN's single room), worker.mjs (Cloudflare
   Workers, a Durable Object per match) and Rudolf OS's duel service (rudolf-duel, in C, the LAN's). Described in
   docs/duel-protocol.md. The relay only pairs two players and passes their game's messages between them: it never
   tells either the other's address, keeps nothing once a match ends, and limits what it takes (size, rate, time).
   A connection is {send(text), close(code, why), ip}; the server calls connect(), message(), closed() and, now and
   then, sweep().
   (0.6.0) Protocol 2: rooms of two to four (Rifthelm's co-op wing: docs/plan-rifthelm-pilots.md P5). A host
   says {t:'hello', proto: 2, ..., want: 'host', size: 2-4}; each guest who joins gets {t:'paired', role: 'guest', id:
   1-3, size}, and the host {t:'joined', id}. The host's game messages go to every guest, or to one when they begin
   {"t":"g","to":N, (N 1-3); a guest's go to the host only, the relay adding who sent it: {"t":"g","f":N, ...}.
   A guest leaving: the host gets {t:'left', id}, and the room stays open for another. The host leaving: every guest
   gets {t:'left'}, and the room closes. Protocol 1 (duels) is as it was: two players, no ids, quick match.
   (Flashpoint, docs/plan-flashpoint-stage-d.md Part D2) Protocol 3: rooms of two to sixteen. As protocol 2, with
   seats 1 to 15, and:
   - a room has a kind of battle (mode), and quick match brings a newcomer to the fullest open room of the same game,
     version and mode with a place; with none, they host a new one, open;
   - the host opens or closes its room to quick match ({t:'open', on}); a room made with 'host' starts closed;
   - the host says whose side each guest is on ({t:'side', id, side: 'A' | 'B' | null}), and a message of its beginning
     {"t":"g","to":"A", goes to that side only: what one side may not know is never sent to it;
   - the host removes a player ({t:'kick', id}), whose address cannot join that room again. Addresses are held in memory
     for the room's life only, and told to nobody.
   GPL-2.0-or-later. ===== */
export const PROTO = 1, PROTOS = [1, 2, 3], MAXSIZE = 4, MAXROOM = 16;
/* the games of each protocol */
export const GAMES = ['rifthelm'], GAMES3 = ['flashpoint'];
export const LIMITS = {
	msg: 8192,          /* bytes a message, at most */
	rate: 90, burst: 180,   /* messages a second (a game sends 30 and a ping), and a burst above it */
	hello: 10,          /* seconds to say hello */
	waiting: 600,       /* seconds a room or the queue waits for the second player */
	quiet: 60,          /* seconds a paired player may say nothing */
	rooms: 2000,        /* rooms at once */
	alone: 7200,        /* (protocol 3) seconds a host may play on with no guest: it fights beside bots meanwhile */
	perIp: 20           /* connections from one address at once (the servers count them): a full room behind one router */
};
export const CODE = {chars: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', len: 6};
export const modeOk = m => typeof m == 'string' && /^[a-z]{2,12}$/.test(m);
const verOk = v => typeof v == 'string' && /^[0-9A-Za-z.+-]{1,20}$/.test(v);
export const codeOk = c => typeof c == 'string' && c.length == CODE.len && [...c].every(x => CODE.chars.includes(x));
export function makeCode(rnd) { let c = ''; for (let i = 0; i < CODE.len; i++) c += CODE.chars[Math.floor(rnd() * CODE.chars.length)]; return c }
const TEXT = {
	bad: 'That is not a duel the relay knows.', version: 'The other player runs another version of the game.', room: 'There is no duel with that code.',
	full: 'That game is full.', busy: 'The relay is busy.', limit: 'Too much, too fast.', removed: 'The host removed you from this room.', time: 'Nothing heard in time.'};
const err = (why, more) => JSON.stringify(Object.assign({t: 'error', why, text: TEXT[why]}, more || {}));

/* opt: {now() (seconds), rnd() (0-1: crypto's), single: a code (one room only: a LAN's service, or a Durable Object's
   match), quickWait(code, ver) (the Worker: a quick-match room now waits), roomGone(room) (a room closed),
   roomSay(room) (protocol 3: a room made, opened, closed to quick match, joined or left)} */
export class Lobby {
	constructor(opt) {
		this.opt = opt || {}; this.now = this.opt.now || (() => Date.now() / 1000); this.rnd = this.opt.rnd || Math.random;
		this.rooms = new Map(); this.clients = new Set();
	}
	connect(sock) {
		const t = this.now(), c = {sock, room: null, role: null, at: t, heard: t, tokens: LIMITS.burst, filled: t, said: false, gone: false};
		this.clients.add(c); return c;
	}
	/* a text message from a player */
	message(c, text) {
		if (c.gone) return;
		const t = this.now();
		if (typeof text != 'string' || text.length > LIMITS.msg) return this.drop(c, 'limit');
		c.tokens = Math.min(LIMITS.burst, c.tokens + (t - c.filled) * LIMITS.rate); c.filled = t;
		if (--c.tokens < 0) return this.drop(c, 'limit');
		c.heard = t;
		/* after pairing: the game's messages pass on (protocol 1: to the other, as they are; 2: see route) */
		if (c.room && c.room.guest && text.startsWith('{"t":"g"')) return this.route(c, text);
		let m; try { m = JSON.parse(text) } catch (e) { return this.drop(c, 'bad') }
		if (!m || typeof m != 'object') return this.drop(c, 'bad');
		if (m.t == 'g') return;   /* (not paired yet: nobody to pass it to) */
		if (c.room && c.proto == 3 && c.role == 'host' && (m.t == 'open' || m.t == 'kick' || m.t == 'side')) return this.rule(c, m);
		if (m.t != 'hello' || c.said) return this.drop(c, 'bad');
		c.said = true;
		if (!PROTOS.includes(m.proto) || !(m.proto == 3 ? GAMES3 : GAMES).includes(m.game) || !verOk(m.ver) || !['host', 'join', 'quick'].includes(m.want)) return this.drop(c, 'bad');
		if (m.proto == 2 && m.want == 'quick') return this.drop(c, 'bad');   /* (quick match is for duels) */
		if (m.proto == 2 && m.want == 'host' && !(Number.isInteger(m.size) && m.size >= 2 && m.size <= MAXSIZE)) return this.drop(c, 'bad');
		if (m.proto == 3 && (m.want != 'join' && !(modeOk(m.mode) && Number.isInteger(m.size) && m.size >= 2 && m.size <= MAXROOM))) return this.drop(c, 'bad');
		c.game = m.game; c.ver = m.ver; c.proto = m.proto;
		if (m.proto == 3 && m.want == 'quick') { const r = this.fullest(c, m.mode); return r ? this.pair(r, c) : this.host(c, true, m.size, m.mode) }
		if (m.want == 'host') return this.host(c, false, m.proto == 1 ? 2 : m.size, m.mode);
		if (m.want == 'join') {
			const r = codeOk(m.code) ? this.rooms.get(m.code) : null;
			if (!r || (r.quick && r.proto != 3) || !r.host || r.host.gone || r.proto != c.proto) return this.drop(c, 'room');
			if (this.barred(r, c)) return this.drop(c, 'removed');
			if (r.guests.length >= r.size - 1) return this.drop(c, 'full');
			if (r.game != c.game || r.ver != c.ver) return this.drop(c, 'version', {ver: r.ver});
			return this.pair(r, c);
		}
		/* quick match: the first waiting room of the same game and version, or a new one */
		for (const r of this.rooms.values()) if (r.quick && !r.guest && r.host && !r.host.gone && r.game == c.game && r.ver == c.ver) return this.pair(r, c);
		return this.host(c, true, 2);
	}
	/* (protocol 3) the open room of this game, version and mode with the most people and a place left; the oldest of equals */
	fullest(c, mode) {
		let best = null;
		for (const r of this.rooms.values()) if (r.proto == 3 && r.open && r.mode == mode && r.game == c.game && r.ver == c.ver && r.host && !r.host.gone && r.guests.length < r.size - 1 && !this.barred(r, c) && (!best || r.guests.length > best.guests.length)) best = r;
		return best;
	}
	barred(r, c) { return !!(r.bars && c.sock.ip && r.bars.has(c.sock.ip)) }
	/* (protocol 3) the host's word to the relay: open or closed to quick match; a player removed */
	rule(c, m) {
		const r = c.room;
		if (m.t == 'open') { r.open = m.on === true; this.say(r); return }
		const g = r.guests.find(g => g.id === m.id); if (!g) return;   /* (gone already) */
		if (m.t == 'side') { g.side = m.side === 'A' || m.side === 'B' ? m.side : null; return }
		if (g.sock.ip) (r.bars || (r.bars = new Set())).add(g.sock.ip);
		this.drop(g, 'removed');
	}
	say(r) { if (r.proto == 3 && this.opt.roomSay) try { this.opt.roomSay(r) } catch (e) {} }
	host(c, quick, size, mode) {
		const S = this.opt.single;
		if (S ? this.rooms.size : this.rooms.size >= LIMITS.rooms) return this.drop(c, 'busy');
		let code = S; if (!S) { do code = makeCode(this.rnd); while (this.rooms.has(code)) }
		const r = {code, game: c.game, ver: c.ver, proto: c.proto, quick, size, mode: mode || null, open: quick, host: c, guests: [], get guest() { return this.guests[0] || null }, made: this.now()};
		this.rooms.set(code, r); c.room = r; c.role = 'host';
		if (c.proto == 3) { c.sock.send(JSON.stringify({t: 'room', code, open: r.open, size})); this.say(r) }
		else if (quick) { c.sock.send('{"t":"wait"}'); if (this.opt.quickWait) this.opt.quickWait(code, c.ver) }
		else c.sock.send(JSON.stringify({t: 'room', code}));
	}
	pair(r, c) {
		c.room = r; c.role = 'guest'; if (!r.paired) r.paired = this.now();
		if (r.proto == 1) { r.guests.push(c); r.host.sock.send('{"t":"paired","role":"host"}'); c.sock.send('{"t":"paired","role":"guest"}'); return }
		let id = 1; while (r.guests.some(g => g.id == id)) id++;   /* (the lowest free: a seat left is taken again) */
		c.id = id; r.guests.push(c);
		c.sock.send(JSON.stringify({t: 'paired', role: 'guest', id, size: r.size, ...(r.proto == 3 ? {code: r.code, mode: r.mode} : {})})); r.host.sock.send(JSON.stringify({t: 'joined', id})); this.say(r);
	}
	/* a game's message: protocol 1, to the other as it is; protocol 2, the host's to every guest (or to one: "to"),
	   a guest's to the host with "f" (who) added */
	route(c, text) {
		const r = c.room;
		if (r.proto == 1) { const o = c.role == 'host' ? r.guest : r.host; if (o && !o.gone) o.sock.send(text); return }
		/* a guest's message goes to the host with its seat, "f". The seat is written twice: first, where the game looks
		   for it, and last, because the guest's own text lies between and the last of two keys of one name is the one
		   read. Written only first, a guest that sent an "f" of its own was heard as another seat. A text that does
		   not end as an object does is not passed on. The kind ("t":"g") is written last too: a guest's own
		   "t":"left","id":1 told the host that another pilot had gone, as if the relay had said so. */
		if (c.role == 'guest') { if (!r.host.gone && text.endsWith('}')) r.host.sock.send('{"t":"g","f":' + c.id + text.slice(8, -1) + ',"t":"g","f":' + c.id + '}'); return }
		if (r.proto == 3 && text.startsWith('{"t":"g","to":"')) { const s = /^\{"t":"g","to":"([AB])",/.exec(text); for (const g of s ? r.guests : []) if (!g.gone && g.side == s[1]) g.sock.send(text); return }
		const to = (r.proto == 3 ? /^\{"t":"g","to":([1-9]|1[0-5]),/ : /^\{"t":"g","to":([1-3]),/).exec(text);
		for (const g of r.guests) if (!g.gone && (!to || g.id == +to[1])) g.sock.send(text);
	}
	/* a player gone (closed, or dropped): the other is told and let go; the room goes */
	closed(c) {
		if (c.gone) return; c.gone = true; this.clients.delete(c);
		const r = c.room; if (!r) return;
		/* (protocols 2 and 3) a guest gone: the host is told, the room stays */
		if (r.proto >= 2 && c.role == 'guest') { r.guests = r.guests.filter(g => g != c); if (!r.guests.length) r.emptied = this.now(); if (!r.host.gone) try { r.host.sock.send(JSON.stringify({t: 'left', id: c.id})) } catch (e) {} this.say(r); return }
		this.rooms.delete(r.code);
		if (this.opt.roomGone) try { this.opt.roomGone(r) } catch (e) {}
		for (const o of c.role == 'host' ? r.guests : [r.host]) if (o && !o.gone) { o.gone = true; this.clients.delete(o); try { o.sock.send('{"t":"left"}') } catch (e) {} try { o.sock.close(1000, 'left') } catch (e) {} }
	}
	drop(c, why, more) {
		if (c.gone) return;
		try { c.sock.send(err(why, more)) } catch (e) {}
		try { c.sock.close(why == 'limit' ? 1008 : 1000, why) } catch (e) {}
		this.closed(c);
	}
	/* now and then: those who never said hello, rooms waiting too long, players gone quiet */
	sweep() {
		const t = this.now();
		for (const c of [...this.clients]) {
			if (!c.said && t - c.at > LIMITS.hello) this.drop(c, 'time');
			else if (c.room && !c.room.guest && t - (c.room.emptied || c.room.made) > (c.proto == 3 ? LIMITS.alone : LIMITS.waiting)) this.drop(c, 'time');
			else if (c.room && (c.room.guest || c.proto == 3) && t - c.heard > LIMITS.quiet) this.drop(c, 'time');
		}
	}
	stats() { let paired = 0; for (const r of this.rooms.values()) if (r.guest) paired++; return {clients: this.clients.size, rooms: this.rooms.size, paired} }
}
