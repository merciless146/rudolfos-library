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
   (The same plan's Part D8) A second layer in a room of protocol 3: up to eight pilots of Rifthelm in the orbit over the battle,
   seats 16 to 23, let in with the room's code and {layer: 'orbit'} while the room's host says so ({t:'air', on}; off at first). The
   answer to a host, {t:'room'}, says "orbit":1: a relay that does not would take {t:'air'} for an error, and let the host go.
   - one of them, the lead, runs the orbit for the others: the pilot who has been there longest, or whom the room's host names
     ({t:'lead', id}). All of the orbit and the room's host are told who ({t:'lead', id, ids: who is there}).
   - a pilot's message goes to the lead, the lead's to every other pilot or to one ("to":16-23), each with "f", its sender; one that
     begins {"t":"g","to":0, goes to the room's host. The host's go to the ground only, as they always did, to the whole orbit when they
     begin {"t":"g","to":"O", or to one pilot by seat. So neither layer hears the other's own messages.
   - the host's kick, side and talk are for pilots too, and chat's channels take them in.
   (Flashpoint and Rifthelm, the same plan's Part D11) Typed chat, in every protocol, for games whose hello says chat: 1 (the
   relay's answers then say "chat":1 too; a relay or a game that does not say it is as it was):
   - {t:'chat', ch: 'room' | 'team', s}: a line. The relay writes it anew, {"t":"chat","f":SEAT,"ch":...,"s":...}, and
     sends it to those of the channel, the writer too. The host's game never carries it, so it cannot change it.
   - 'room' is everyone in the room; in a wing (protocol 2), those who say they are at the same place ({t:'at', at}: a
     star's name, only compared). 'team' is the whole wing, or in protocol 3 the writer's side as the host told it (id 0:
     the host's own). A duel has no team.
   - in protocols 2 and 3 a guest hears and writes nothing until the host has let them in: {t:'talk', id, may: 'all' |
     'hear' | 'none'} ('hear': silenced).
   - a line not passed on is answered {t:'chat', no: 'long' | 'fast' | 'channel' | 'side' | 'silenced' | 'wait'}.
   No line is kept or logged.
   (The same Part, step 3) Voice, in every protocol, for games whose hello says voice: 1 (the answers then say "voice":1 too):
   - {t:'v', on: true | false}: the player's voice. Off at first: a player with it off is sent no sound and can send none.
   - {t:'v', ch: 'room' | 'team', n, a, e}: a piece of speech (a: Opus in base64; n: its number; e: 1, the last one). The relay
     writes it anew, {"t":"v","f":SEAT,"ch":...,"n":...,"a":...}, for those who would get a line of that channel and have voice on,
     never the speaker. Channels, places, sides and the host's 'talk' are typed chat's: the same rules, in one place (hears()).
   - at most four speak at once in a channel; pieces have a limit of their own, so speech never costs the game its messages.
   - a piece not passed on is answered {t:'v', no: ...} ('off' and 'busy' besides chat's), once a second at most.
   The sound is passed on and forgotten: never kept, never looked into, never logged.
   GPL-2.0-or-later. ===== */
export const PROTO = 1, PROTOS = [1, 2, 3], MAXSIZE = 4, MAXROOM = 16, AIR = {first: 16, max: 8};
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
	perIp: 24           /* connections from one address at once (the servers count them): a full room, its orbit too, behind one router */
};
/* chat: characters a line, lines a second (and at once, after a pause: the game itself keeps to one a second, the line may not) */
export const CHAT = {chars: 200, rate: 1, burst: 3};
/* voice: characters of base64 a piece (480 bytes: 60 ms of Opus at 24 kbit/s is about 180), pieces a second (they are 17) and at
   once (after a hiccup in the line), speakers at once in a channel, seconds without a piece until a speaker's place is free */
export const VOICE = {chars: 640, rate: 20, burst: 40, talkers: 4, hold: 0.6};
export const CODE = {chars: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', len: 6};
/* everyone in a room but its host: the ground's guests, then the orbit's pilots; is there anybody */
const all = r => r.air.length ? [...r.guests, ...r.air] : r.guests, peopled = r => r.guests.length > 0 || r.air.length > 0;
export const modeOk = m => typeof m == 'string' && /^[a-z]{2,12}$/.test(m);
const verOk = v => typeof v == 'string' && /^[0-9A-Za-z.+-]{1,20}$/.test(v);
const atOk = a => typeof a == 'string' && /^[0-9A-Za-z._:-]{1,24}$/.test(a);
/* a line as it goes out: one line of whole characters (control characters and line ends are spaces, half a surrogate pair is U+FFFD) */
export const chatText = s => s.replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, x => x.length == 2 ? x : '\ufffd').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/^ +| +$/g, '');
export const codeOk = c => typeof c == 'string' && c.length == CODE.len && [...c].every(x => CODE.chars.includes(x));
export function makeCode(rnd) { let c = ''; for (let i = 0; i < CODE.len; i++) c += CODE.chars[Math.floor(rnd() * CODE.chars.length)]; return c }
const TEXT = {
	bad: 'That is not a duel the relay knows.', version: 'The other player runs another version of the game.', room: 'There is no duel with that code.',
	full: 'That game is full.', air: 'That battle takes no pilots now.', busy: 'The relay is busy.', limit: 'Too much, too fast.', removed: 'The host removed you from this room.', time: 'Nothing heard in time.'};
const on = c => ({...(c.chat ? {chat: 1} : {}), ...(c.voice ? {voice: 1} : {})});   /* (said only to a game that asked) */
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
		const t = this.now(), c = {sock, room: null, role: null, at: t, heard: t, tokens: LIMITS.burst, filled: t, said: false, gone: false, chat: false, may: 'none', lines: CHAT.burst, wrote: t, place: null, side: null, voice: false, hearing: false, pieces: VOICE.burst, spoke: t, told: {}};
		this.clients.add(c); return c;
	}
	/* a text message from a player */
	message(c, text) {
		if (c.gone) return;
		const t = this.now();
		if (typeof text != 'string' || text.length > LIMITS.msg) return this.drop(c, 'limit');
		c.tokens = Math.min(LIMITS.burst, c.tokens + (t - c.filled) * LIMITS.rate); c.filled = t;
		const v = c.voice && c.room && text.startsWith('{"t":"v"'); let over = false;
		if (v) { c.pieces = Math.min(VOICE.burst, c.pieces + (t - c.spoke) * VOICE.rate); c.spoke = t; over = c.pieces < 1; if (!over) c.pieces-- }
		/* (speech within its own limit costs the game nothing; more than that counts as any other message, and is not passed on) */
		if ((!v || over) && --c.tokens < 0) return this.drop(c, 'limit');
		c.heard = t;
		/* after pairing: the game's messages pass on (protocol 1: to the other, as they are; 2: see route) */
		if (c.room && peopled(c.room) && text.startsWith('{"t":"g"')) return this.route(c, text);
		let m; try { m = JSON.parse(text) } catch (e) { return this.drop(c, 'bad') }
		if (!m || typeof m != 'object') return this.drop(c, 'bad');
		if (m.t == 'g') return;   /* (not paired yet: nobody to pass it to) */
		if (c.room && c.proto == 3 && c.role == 'host' && (m.t == 'open' || m.t == 'kick' || m.t == 'side' || m.t == 'air' || m.t == 'lead')) return this.rule(c, m);
		if (v && m.t == 'v') return this.voice(c, m, over);
		if (c.room && (c.chat && m.t == 'chat' || (c.chat || c.voice) && (m.t == 'at' || m.t == 'talk'))) return this.chat(c, m);
		if (m.t != 'hello' || c.said) return this.drop(c, 'bad');
		c.said = true;
		if (!PROTOS.includes(m.proto) || !(m.proto == 3 ? GAMES3 : GAMES).includes(m.game) || !verOk(m.ver) || !['host', 'join', 'quick'].includes(m.want)) return this.drop(c, 'bad');
		if (m.proto == 2 && m.want == 'quick') return this.drop(c, 'bad');   /* (quick match is for duels) */
		if (m.proto == 2 && m.want == 'host' && !(Number.isInteger(m.size) && m.size >= 2 && m.size <= MAXSIZE)) return this.drop(c, 'bad');
		if (m.proto == 3 && (m.want != 'join' && !(modeOk(m.mode) && Number.isInteger(m.size) && m.size >= 2 && m.size <= MAXROOM))) return this.drop(c, 'bad');
		if (m.layer !== undefined && !(m.layer === 'orbit' && m.proto == 3 && m.want == 'join')) return this.drop(c, 'bad');
		c.game = m.game; c.ver = m.ver; c.proto = m.proto; c.chat = m.chat === 1; c.voice = m.voice === 1;
		if (m.proto == 3 && m.want == 'quick') { const r = this.fullest(c, m.mode); return r ? this.pair(r, c) : this.host(c, true, m.size, m.mode) }
		if (m.want == 'host') return this.host(c, false, m.proto == 1 ? 2 : m.size, m.mode);
		if (m.want == 'join') {
			const r = codeOk(m.code) ? this.rooms.get(m.code) : null;
			if (!r || (r.quick && r.proto != 3) || !r.host || r.host.gone || r.proto != c.proto) return this.drop(c, 'room');
			if (this.barred(r, c)) return this.drop(c, 'removed');
			const up = m.layer === 'orbit'; if (up && !r.airs) return this.drop(c, 'air');
			if (up ? r.air.length >= AIR.max : r.guests.length >= r.size - 1) return this.drop(c, 'full');
			if (r.game != c.game || r.ver != c.ver) return this.drop(c, 'version', {ver: r.ver});
			return up ? this.fly(r, c) : this.pair(r, c);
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
		if (m.t == 'side' && m.id === 0) { c.side = m.side === 'A' || m.side === 'B' ? m.side : null; return }   /* (the host's own: for chat) */
		if (m.t == 'air') { r.airs = m.on === true; return }   /* (whoever is up there stays) */
		const g = all(r).find(g => g.id === m.id); if (!g) return;   /* (gone already) */
		if (m.t == 'lead') { if (r.air.includes(g) && r.lead != g) this.lead(r, g); return }
		if (m.t == 'side') { g.side = m.side === 'A' || m.side === 'B' ? m.side : null; return }
		if (g.sock.ip) (r.bars || (r.bars = new Set())).add(g.sock.ip);
		this.drop(g, 'removed');
	}
	/* (typed chat) a line, where a player is, and the host's word on who may hear and write. Who hears what is decided here,
	   by what the relay itself knows: the seat, the room, the side and the place */
	chat(c, m) {
		const r = c.room, host = c.role == 'host', no = why => c.sock.send(JSON.stringify({t: 'chat', no: why}));
		if (m.t == 'at') { c.place = atOk(m.at) ? m.at : null; return }
		if (m.t == 'talk') {
			if (!host || r.proto == 1) return this.drop(c, 'bad');
			const g = all(r).find(g => g.id === m.id); if (g) g.may = m.may === 'all' || m.may === 'hear' ? m.may : 'none'; return;
		}
		if (typeof m.s != 'string') return this.drop(c, 'bad');
		const s = chatText(m.s), may = host || r.proto == 1 ? 'all' : c.may, t = this.now(); if (!s) return;
		if (m.ch !== 'room' && !(m.ch === 'team' && r.proto != 1)) return no('channel');
		if (may != 'all') return no(may == 'hear' ? 'silenced' : 'wait');
		if ([...s].length > CHAT.chars) return no('long');
		if (m.ch == 'team' && r.proto == 3 && !c.side) return no('side');
		c.lines = Math.min(CHAT.burst, c.lines + (t - c.wrote) * CHAT.rate); c.wrote = t;
		if (c.lines < 1) return no('fast'); c.lines--;
		const text = JSON.stringify({t: 'chat', f: host ? 0 : r.proto == 1 ? 1 : c.id, ch: m.ch, s});
		for (const o of this.hears(c, m.ch)) if (o.chat) o.sock.send(text);
	}
	/* those of the room whom c reaches on a channel, typed or spoken, c among them */
	hears(c, ch) {
		const r = c.room;
		return [r.host, ...all(r)].filter(o => o && !o.gone && (o == r.host || r.proto == 1 || o.may != 'none') && (ch == 'team' ? r.proto != 3 || o.side == c.side : r.proto != 2 || o.place == c.place));
	}
	/* (voice) a player's voice on or off, or a piece of speech */
	voice(c, m, over) {
		const r = c.room, host = c.role == 'host', t = this.now(), no = why => { if (!(t - c.told[why] < 1)) { c.told[why] = t; c.sock.send(JSON.stringify({t: 'v', no: why})) } };
		if (typeof m.on == 'boolean') { c.hearing = m.on; if (!m.on) this.hush(c); return }
		const a = m.a, may = host || r.proto == 1 ? 'all' : c.may;
		if (typeof a != 'string' || !Number.isInteger(m.n) || m.n < 0 || m.n > 1e9) return this.drop(c, 'bad');
		if (a.length > VOICE.chars) return no('long');
		if (a.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(a) || (!a && m.e !== 1)) return this.drop(c, 'bad');
		if (m.ch !== 'room' && !(m.ch === 'team' && r.proto != 1)) return no('channel');
		if (!c.hearing) return no('off');
		if (may != 'all') return no(may == 'hear' ? 'silenced' : 'wait');
		if (m.ch == 'team' && r.proto == 3 && !c.side) return no('side');
		if (over) return no('fast');
		/* a place among the speakers of that channel (that side's, that system's), kept while the pieces come */
		const key = m.ch + ':' + (m.ch == 'team' ? r.proto == 3 ? c.side : '' : r.proto == 2 ? c.place || '' : ''), T = r.talk || (r.talk = new Map());
		if (c.talks !== key) this.hush(c);
		let at = T.get(key); if (!at) T.set(key, at = new Map());
		for (const [o, last] of at) if (o != c && t - last > VOICE.hold) this.hush(o);
		if (!at.has(c) && at.size >= VOICE.talkers) return no('busy');
		T.set(key, at); at.set(c, t); c.talks = key;
		const text = JSON.stringify({t: 'v', f: host ? 0 : r.proto == 1 ? 1 : c.id, ch: m.ch, n: m.n, a, ...(m.e === 1 ? {e: 1} : {})});
		/* (a player whose line is behind is not sent sound that would come too late anyway: the server says so, where it can) */
		for (const o of this.hears(c, m.ch)) if (o != c && o.voice && o.hearing && !(o.sock.late && o.sock.late())) o.sock.send(text);
		if (m.e === 1) this.hush(c);
	}
	/* c speaks no more: the place is free */
	hush(c) { const T = c.room && c.room.talk, at = T && T.get(c.talks); if (at) { at.delete(c); if (!at.size) T.delete(c.talks) } c.talks = null }
	say(r) { if (r.proto == 3 && this.opt.roomSay) try { this.opt.roomSay(r) } catch (e) {} }
	host(c, quick, size, mode) {
		const S = this.opt.single;
		if (S ? this.rooms.size : this.rooms.size >= LIMITS.rooms) return this.drop(c, 'busy');
		let code = S; if (!S) { do code = makeCode(this.rnd); while (this.rooms.has(code)) }
		const r = {code, game: c.game, ver: c.ver, proto: c.proto, quick, size, mode: mode || null, open: quick, host: c, guests: [], air: [], airs: false, lead: null, get guest() { return this.guests[0] || null }, made: this.now()};
		this.rooms.set(code, r); c.room = r; c.role = 'host';
		if (c.proto == 3) { c.sock.send(JSON.stringify({t: 'room', code, open: r.open, size, orbit: 1, ...on(c)})); this.say(r) }
		else if (quick) { c.sock.send(JSON.stringify({t: 'wait', ...on(c)})); if (this.opt.quickWait) this.opt.quickWait(code, c.ver) }
		else c.sock.send(JSON.stringify({t: 'room', code, ...on(c)}));
	}
	pair(r, c) {
		c.room = r; c.role = 'guest'; if (!r.paired) r.paired = this.now();
		if (r.proto == 1) { r.guests.push(c); r.host.sock.send(JSON.stringify({t: 'paired', role: 'host', ...on(r.host)})); c.sock.send(JSON.stringify({t: 'paired', role: 'guest', ...on(c)})); return }
		let id = 1; while (r.guests.some(g => g.id == id)) id++;   /* (the lowest free: a seat left is taken again) */
		c.id = id; r.guests.push(c);
		c.sock.send(JSON.stringify({t: 'paired', role: 'guest', id, size: r.size, ...(r.proto == 3 ? {code: r.code, mode: r.mode} : {}), ...on(c)})); r.host.sock.send(JSON.stringify({t: 'joined', id})); this.say(r);
	}
	/* (protocol 3) a pilot into the orbit over the battle: the lowest free seat from 16 */
	fly(r, c) {
		c.room = r; c.role = 'guest'; c.up = true; let id = AIR.first; while (r.air.some(g => g.id == id)) id++;
		c.id = id; r.air.push(c); if (!r.lead) r.lead = c;
		c.sock.send(JSON.stringify({t: 'paired', role: 'guest', layer: 'orbit', id, size: AIR.max, code: r.code, mode: r.mode, ...on(c)}));
		r.host.sock.send(JSON.stringify({t: 'joined', id, layer: 'orbit'})); this.lead(r, r.lead);
	}
	/* who runs the orbit, and who is in it: said to all of it and to the room's host whenever either changes */
	lead(r, g) { r.lead = g; const s = JSON.stringify({t: 'lead', id: g ? g.id : null, ids: r.air.map(a => a.id)}); for (const o of [r.host, ...r.air]) if (!o.gone) o.sock.send(s) }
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
		if (c.role == 'guest') {
			if (!text.endsWith('}')) return; const said = '{"t":"g","f":' + c.id + text.slice(8, -1) + ',"t":"g","f":' + c.id + '}';
			if (!c.up || text.startsWith('{"t":"g","to":0,')) { if (!r.host.gone) r.host.sock.send(said); return }
			/* (the orbit: a pilot to the lead, the lead to the others) */
			if (c != r.lead) { if (r.lead && !r.lead.gone) r.lead.sock.send(said); return }
			const one = /^\{"t":"g","to":(1[6-9]|2[0-3]),/.exec(text); if (!one && text.startsWith('{"t":"g","to":')) return;
			for (const g of r.air) if (g != c && !g.gone && (!one || g.id == +one[1])) g.sock.send(said);
			return;
		}
		if (r.proto == 3 && text.startsWith('{"t":"g","to":"O",')) { for (const g of r.air) if (!g.gone) g.sock.send(text); return }
		if (r.proto == 3 && text.startsWith('{"t":"g","to":"')) { const s = /^\{"t":"g","to":"([AB])",/.exec(text); for (const g of s ? r.guests : []) if (!g.gone && g.side == s[1]) g.sock.send(text); return }
		const to = (r.proto == 3 ? /^\{"t":"g","to":([1-9]|1\d|2[0-3]),/ : /^\{"t":"g","to":([1-3]),/).exec(text);
		for (const g of to ? all(r) : r.guests) if (!g.gone && (!to || g.id == +to[1])) g.sock.send(text);
	}
	/* a player gone (closed, or dropped): the other is told and let go; the room goes */
	closed(c) {
		if (c.gone) return; c.gone = true; this.clients.delete(c);
		const r = c.room; if (!r) return; this.hush(c);
		/* (protocols 2 and 3) a guest gone: the host is told, the room stays */
		if (r.proto >= 2 && c.role == 'guest') { if (c.up) r.air = r.air.filter(g => g != c); else r.guests = r.guests.filter(g => g != c); if (!peopled(r)) r.emptied = this.now(); if (!r.host.gone) try { r.host.sock.send(JSON.stringify({t: 'left', id: c.id})) } catch (e) {}
			if (c.up) this.lead(r, r.lead == c ? r.air[0] || null : r.lead); else this.say(r); return }
		this.rooms.delete(r.code);
		if (this.opt.roomGone) try { this.opt.roomGone(r) } catch (e) {}
		for (const o of c.role == 'host' ? all(r) : [r.host]) if (o && !o.gone) { o.gone = true; this.clients.delete(o); try { o.sock.send('{"t":"left"}') } catch (e) {} try { o.sock.close(1000, 'left') } catch (e) {} }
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
			else if (c.room && !peopled(c.room) && t - (c.room.emptied || c.room.made) > (c.proto == 3 ? LIMITS.alone : LIMITS.waiting)) this.drop(c, 'time');
			else if (c.room && (peopled(c.room) || c.proto == 3) && t - c.heard > LIMITS.quiet) this.drop(c, 'time');
		}
	}
	stats() { let paired = 0; for (const r of this.rooms.values()) if (r.guest) paired++; return {clients: this.clients.size, rooms: this.rooms.size, paired} }
}
