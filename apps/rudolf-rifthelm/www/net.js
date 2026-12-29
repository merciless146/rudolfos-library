/* ===== Rifthelm: duels over a network (0.5.2), and co-op rooms of up to four (0.6.0) =====
   Two people's games in one duel, on a LAN or online. Both talk to a relay (a WebSocket server): online, the duel
   relay (tools/duel-relay, with room codes and a quick-match queue); on a LAN, Rudolf OS's duel service on the host's
   computer (asked for through the game kit, RG.lan, and found on the network by mDNS). It's the same protocol and the
   same code either way: only where the relay is differs. The relay passes messages between the two and never tells
   either the other's address.
   - The relay's part (docs/duel-protocol.md): {t:'hello', proto, game, ver, want: 'host' | 'join' | 'quick', code};
     back {t:'room', code} (hosting: the code to give), {t:'wait'} (in the quick-match queue), {t:'paired', role:
     'host' | 'guest'}, {t:'error', why, text} or {t:'left'} (the other went). Then {t:'g', ...} messages pass
     between the two as they are.
   - The game's part: each says hello ({k:'hi', ver, proto, ship}); both must run the same version, or the duel is
     refused with a message. The host's game decides (duel.js's match: hits, kills, collisions, the clock); 30 times
     a second the guest sends its own ship's state and controls, the shots it fired and what happened to it (a rock,
     a flare) ({k:'in'}), and flies its own ship at once; the host sends its ship, both ships' shields and hull, the
     match, its shots and what happened ({k:'st'}). Each smooths the other's ship (ghost). The arena is seeded, so
     only the ships and the shots travel, and positions go relative to the arena's centre.
   - Ending: a closed connection, 10 s without a word, a version mismatch or leaving ends the duel cleanly (end()).
   Transports are {send(o), close(), onopen, onmessage(o), onclose(why)}: ws(url) for a WebSocket, pipe() for tests.
   (0.6.0) room(): a co-op wing of up to four (docs/plan-rifthelm-pilots.md P5) over the relay's protocol 2. The
   host's game is the room's: each guest says hello ({k:'hi', ver, pilot}) and the host welcomes them ({k:'welcome',
   id}) or turns them away ({k:'bye', why}: another version, or the host's own rule, admit(): a Hardcore host's,
   Hardcore pilots only). Then the host sends to every guest, or to one (sendTo), and each guest to the host, who
   hears who sent it (m.f). A guest gone quiet for 10 s is let go; a host gone quiet ends the guest's session (longer while a
   Flashpoint battle opens: S.opening()).
   (0.9.110) Typed chat (docs/plan-flashpoint-stage-d.md Part D11), in both: with o.chat the hello asks for it, and S.chat is true
   once the relay has said it carries it (an older one does not, and nothing is offered). S.say(channel, text) writes a line,
   'room' or 'team'; 'chat' hears one, {f (the seat, the relay's word), ch, s}, the writer's own too; 'chatno' why one was not
   passed on. A line goes from the relay straight to those of its channel: no game carries another's. The page shows it (chat.js).
   (0.9.116) Voice (the same Part, step 3), in both, the same way: with o.voice the hello asks for it, and S.voice is true once the
   relay has said it carries it. S.voiceOn(true | false): this player hears and may speak; off at first, and the relay then sends no
   sound here. S.speak(channel, n, a, last) sends a piece of speech (a: Opus in base64); 'voice' hears another's, {f, ch, n, a, e};
   'voiceno' why one was not passed on. voice.js makes the pieces and plays them.
   (Flashpoint's Stage D plan, Part D8) A room of protocol 3 has a second layer: pilots in the orbit over its battle, joining with the
   same code and o.layer 'orbit' (seats 16 to 23), once the host lets them (S.air(true); only of a relay that says it has one: S.orbit). To a pilot, S.send and 'msg' are the room's
   host's as to any guest; sendAir(m), sendAirTo(id, m) and 'air' (m, whose) are the orbit's own: from the lead to the others, from the
   others to the lead. S.lead is whose game runs the orbit and S.pilots who is there ('lead' when either changes); the host is told too,
   may name another (S.leads(id)), and says to the whole orbit at once what sendOrbit(m) holds.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
/* (0.9.83) a message's size as it travels (UTF-8): the relay counts bytes, and closes a connection that sends too many */
const bytes = s => typeof TextEncoder != 'undefined' ? new TextEncoder().encode(s).length : unescape(encodeURIComponent(s)).length;
/* (0.9.83) who a relayed message is from. The relay writes a guest's seat first, as {"t":"g","f":SEAT, and then the
   guest's own text. A guest that wrote an "f" of its own had it read in the seat's place (the last of two keys of one
   name wins), and so spoke as another pilot of the wing. The seat the relay wrote is the one at the very start of
   the text: a message whose "f" is not that one is not heard. This holds whatever relay is in use. */
/* (0.9.85) and its kind the same way: a pilot's text begins {"t":"g", and one with a second "t" of its own ("left", "joined",
   "error") was read as the relay's own word, so a guest could have the host believe that another pilot had left. */
/* (0.9.110) and chat: only the relay's own line begins {"t":"chat". A message from the host's game always begins {"t":"g", whatever
   it holds after, so a host cannot put words in another's mouth. (0.9.116) Nor a voice: the relay's begin {"t":"v". */
function seatOk(text, o) { if (o && (o.t === 'chat' || o.t === 'v') && !text.startsWith('{"t":"' + o.t + '",')) return false; if (/^\{"t":"g"/.test(text) && !(o && o.t === 'g')) return false; const m = /^\{"t":"g","f":(\d+)/.exec(text); return !m || (o && o.f === +m[1]) }
const NET = {proto: 1, game: 'rifthelm', rate: 30, max: 8192, quiet: 10, ping: 1, snap: 400, blend: 8, reach: 2e5, shots: 24,
	codeChars: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', codeLen: 6};
/* the online relay's address: none until the owner puts one up (docs/plan-rifthelm.md); a page's ?relay= (a ws or
   wss address: tests, or someone running their own) takes its place */
const RELAY = '';
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const r2 = x => Math.round(x * 100) / 100, r4 = x => Math.round(x * 1e4) / 1e4;
const fin = x => typeof x == 'number' && isFinite(x);
const vec = (a, n, max) => Array.isArray(a) && a.length == n && a.every(x => fin(x) && Math.abs(x) <= max);
const clock = () => (typeof performance != 'undefined' ? performance.now() : Date.now()) / 1000;

/* a room code: six letters and digits, none of those easily mixed up (0/O, 1/I/L) */
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const validCode = c => typeof c == 'string' && c.length == NET.codeLen && [...c].every(x => NET.codeChars.includes(x));
function makeCode(rnd) { let c = ''; for (let i = 0; i < NET.codeLen; i++) c += NET.codeChars[Math.floor((rnd || Math.random)() * NET.codeChars.length)]; return c }
/* the relay to use online: ?relay= if it's a ws(s) address, else RELAY ('' = not set up) */
function relayUrl(search) {
	let q = null; try { q = new URLSearchParams(search || '').get('relay') } catch (e) {}
	if (q && /^wss?:\/\/[^\s/?#]+(\/[^\s]*)?$/.test(q)) return q;
	return RELAY;
}

/* the relay's address with the hello's routing in its query (want, ver, code): a relay that routes before it reads
   any message (Cloudflare's Worker, to the match's Durable Object) needs it; the others ignore it */
function helloUrl(url, o) {
	return String(url).replace(/[?#].*$/, '') + '?want=' + encodeURIComponent(o.want) + '&ver=' + encodeURIComponent(o.ver) + (o.code ? '&code=' + encodeURIComponent(o.code) : '') + (o.proto == 3 ? '&proto=3' + (o.mode ? '&mode=' + encodeURIComponent(o.mode) : '') : '');
}

/* ---------- transports ---------- */
/* a WebSocket (the browser's, or one given: node's) */
function ws(url, WS) {
	WS = WS || root.WebSocket;
	const t = {onopen: null, onmessage: null, onclose: null, open: false, closed: false, url};
	const done = why => { if (t.closed) return; t.closed = true; t.open = false; if (t.onclose) t.onclose(why) };
	let w = null;
	try { w = new WS(url) } catch (e) { setTimeout(() => done('unreachable'), 0) }
	if (w) {
		w.onopen = () => { t.open = true; if (t.onopen) t.onopen() };
		w.onmessage = e => { const d = e.data; if (typeof d != 'string' || d.length > NET.max) return; let o; try { o = JSON.parse(d) } catch (x) { return } if (!seatOk(d, o)) return; if (o && typeof o == 'object' && !Array.isArray(o) && t.onmessage) t.onmessage(o) };
		w.onclose = () => done(t.open ? 'closed' : 'unreachable');
		w.onerror = () => {};
	}
	t.send = o => { if (!t.open || t.closed) return false; const s = JSON.stringify(o); if (bytes(s) > NET.max) return false; try { w.send(s); return true } catch (e) { return false } };   /* (0.9.83: in bytes, as the relay counts) */
	t.close = () => { const was = t.closed; t.closed = true; t.open = false; try { if (w) w.close(1000) } catch (e) {} return !was };
	return t;
}
/* two transports joined end to end (tests): each one's sends arrive at the other after `lag` ms, as JSON */
function pipe(lag) {
	const mk = () => ({onopen: null, onmessage: null, onclose: null, open: false, closed: false});
	const a = mk(), b = mk(); a.peer = b; b.peer = a;
	for (const t of [a, b]) {
		t.send = o => { if (!t.open || t.closed) return false; const s = JSON.stringify(o); if (s.length > NET.max) return false; setTimeout(() => { if (!t.peer.closed && t.peer.onmessage) t.peer.onmessage(JSON.parse(s)) }, lag || 0); return true };
		t.close = () => { if (t.closed) return false; t.open = false; t.closed = true; setTimeout(() => { if (!t.peer.closed) { t.peer.closed = true; if (t.peer.onclose) t.peer.onclose('closed') } }, lag || 0); return true };
	}
	setTimeout(() => { for (const t of [a, b]) { t.open = true; if (t.onopen) t.onopen() } }, 0);
	return [a, b];
}

/* ---------- (0.9.110) typed chat, the same in a duel and a room ---------- */
/* S.chat (the relay carries it), S.say(channel, text) and what is heard. asked: o.chat; ready(): one may write now */
const SEATS = 24;   /* (sixteen on the ground, eight pilots over it) */
const CHANNELS = ['room', 'team'], CHATNO = ['long', 'fast', 'channel', 'side', 'silenced', 'wait'];
function chatOf(S, tr, emit, asked, ready) {
	S.chat = false;
	S.say = (ch, s) => !!(S.chat && !S.ended && ready() && CHANNELS.includes(ch) && typeof s == 'string' && s.trim() && tr.send({t: 'chat', ch, s}));
	/* a message of the relay's: true when it was chat's own */
	return m => {
		if (asked && m.chat === 1 && (m.t == 'room' || m.t == 'wait' || m.t == 'paired')) S.chat = true;
		if (m.t != 'chat') return false;
		if (!S.chat) return true;
		if (typeof m.no == 'string') { if (CHATNO.includes(m.no)) emit('chatno', m.no); return true }
		if (Number.isInteger(m.f) && m.f >= 0 && m.f < SEATS && CHANNELS.includes(m.ch) && typeof m.s == 'string' && m.s.length <= 400) emit('chat', {f: m.f, ch: m.ch, s: m.s});
		return true;
	};
}

/* ---------- (0.9.116) voice, the same in a duel and a room ---------- */
const VOICENO = ['long', 'fast', 'channel', 'side', 'silenced', 'wait', 'off', 'busy'], PIECE = 640;
function voiceOf(S, tr, emit, asked, ready) {
	let want = false; S.voice = false;
	const tell = () => { if (S.voice && !S.ended) tr.send({t: 'v', on: want}) };
	S.voiceOn = on => { on = !!on; if (on === want) return; want = on; tell() };   /* (kept when said before the relay answered) */
	S.speak = (ch, n, a, last) => !!(S.voice && want && !S.ended && ready() && CHANNELS.includes(ch) && typeof a == 'string' && a.length <= PIECE && (a || last) && tr.send({t: 'v', ch, n, a, e: last ? 1 : undefined}));
	return m => {
		if (asked && m.voice === 1 && !S.voice && (m.t == 'room' || m.t == 'wait' || m.t == 'paired')) { S.voice = true; if (want) tell() }
		if (m.t != 'v') return false;
		if (!S.voice || !want) return true;
		if (typeof m.no == 'string') { if (VOICENO.includes(m.no)) emit('voiceno', m.no); return true }
		if (Number.isInteger(m.f) && m.f >= 0 && m.f < SEATS && CHANNELS.includes(m.ch) && Number.isInteger(m.n) && m.n >= 0 && typeof m.a == 'string' && m.a.length <= PIECE) emit('voice', {f: m.f, ch: m.ch, n: m.n, a: m.a, e: m.e === 1});
		return true;
	};
}

/* ---------- a session: the relay's handshake, then the other pilot ---------- */
const WHY = {
	version: o => 'The other pilot runs Rifthelm ' + (o.theirs || 'another version') + ' and you run ' + o.ver + ': both need the same version to duel.',
	left: () => 'The other pilot left the duel.',
	lost: () => 'The connection to the other pilot was lost.',
	closed: () => 'The duel relay closed the connection.',
	unreachable: o => 'Could not reach the duel relay' + (o.where ? ' (' + o.where + ')' : '') + '.',
	room: () => 'There is no duel with that code (it may have ended).',
	full: () => 'That duel already has two pilots.',
	busy: () => 'The duel relay is busy: try again in a minute.',
	limit: () => 'Too many messages: the relay closed the connection.',
	bad: () => 'The duel relay did not understand this game.',
	mine: () => 'You left the duel.',
	/* (0.9.106) a Flashpoint battle's room */
	bfull: () => 'That battle is full.',
	bair: () => 'That battle takes no pilots now.',
	bnoair: () => 'The relay there does not carry pilots.',   /* (Rudolf OS's service before it had a second layer) */
	broom: () => 'There is no battle with that code (it may have ended).',
	bleft: () => 'The host left: the battle is over.',
	blost: () => 'The connection to the battle\'s host was lost.',
	bversion: o => 'The host runs version ' + (o.theirs || '(another)') + ' and you run ' + o.ver + ': both need the same version.',
	bremoved: () => 'The host removed you from this battle.',
	brefused: o => o.text || 'The host turned you away.',
	bunreachable: () => 'Could not reach the relay.',
	bmine: () => 'You left the battle.',
	/* (0.6.0) the co-op wing's */
	wfull: () => 'That wing is full (four pilots at most).',
	wroom: () => 'There is no wing with that code (it may have ended).',
	wleft: () => 'The wing\'s host left: the wing is over.',
	wlost: () => 'The connection to the wing\'s host was lost.',
	wversion: o => 'The wing\'s host runs Rifthelm ' + (o.theirs || 'another version') + ' and you run ' + o.ver + ': all need the same version.',
	hardcore: () => 'This wing\'s host flies Hardcore: only Hardcore pilots may join.',
	refused: o => o.text || 'The wing\'s host turned you away.',
	wmine: () => 'You left the wing.'};
const whyText = (why, o) => (WHY[why] || (() => String(why || 'The duel ended.')))(o || {});
/* o: {ver, want: 'host' | 'join' | 'quick', code, ship, chat (typed chat wanted), now (seconds; a clock for tests)} */
function session(tr, o) {
	const now = o.now || clock;
	const S = {state: 'connecting', role: null, code: null, peer: null, rtt: null, heard: now(), pinged: 0, ended: null, sent: 0, got: 0, handlers: {}};
	const emit = (n, a) => { const f = S.handlers[n]; if (f) try { f(a) } catch (e) { console.error(e) } };
	S.on = (n, f) => { S.handlers[n] = f; return S };
	const chat = chatOf(S, tr, emit, o.chat, () => S.state == 'ready'), voice = voiceOf(S, tr, emit, o.voice, () => S.state == 'ready');   /* (the host is seat 0, the guest 1) */
	function end(why, more) {
		if (S.ended) return;
		S.ended = {why, text: whyText(why, Object.assign({ver: o.ver, where: tr.url}, more || {}))}; S.state = 'over';
		tr.onmessage = null; tr.onclose = null; try { tr.close() } catch (e) {}
		emit('end', S.ended);
	}
	S.end = end;
	S.send = m => { if (S.state != 'ready' && !(S.state == 'paired' && m.k == 'hi') && m.k != 'bye') return false; S.sent++; return tr.send(Object.assign({t: 'g'}, m)) };
	S.leave = () => { if (S.ended) return; if (S.state == 'paired' || S.state == 'ready') tr.send({t: 'g', k: 'bye', why: 'left'}); end('mine') };
	S.tick = () => {
		if (S.ended) return;
		const t = now();
		if ((S.state == 'paired' || S.state == 'ready') && t - S.heard > NET.quiet) return end('lost');
		if (S.state == 'ready' && t - S.pinged > NET.ping) { S.pinged = t; tr.send({t: 'g', k: 'ping', at: r4(t)}) }
	};
	tr.onopen = () => { S.state = 'relay'; S.heard = now(); tr.send({t: 'hello', proto: NET.proto, game: NET.game, ver: o.ver, want: o.want, code: o.code || undefined, chat: o.chat ? 1 : undefined, voice: o.voice ? 1 : undefined}) };
	tr.onclose = why => end(S.state == 'paired' || S.state == 'ready' ? 'lost' : why == 'unreachable' ? 'unreachable' : 'closed');
	tr.onmessage = m => {
		if (S.ended) return;
		S.heard = now(); S.got++; if (voice(m) || chat(m)) return;
		if (m.t == 'room' && validCode(m.code)) { S.code = m.code; S.state = 'waiting'; return emit('room', m.code) }
		if (m.t == 'wait') { S.state = 'waiting'; return emit('waiting') }
		if (m.t == 'paired' && (m.role == 'host' || m.role == 'guest')) { S.role = m.role; S.state = 'paired'; S.send({k: 'hi', proto: NET.proto, ver: o.ver, ship: o.ship}); return emit('paired', m.role) }
		if (m.t == 'error') return end(typeof m.why == 'string' && WHY[m.why] ? m.why : 'bad', {theirs: typeof m.ver == 'string' ? m.ver.slice(0, 20) : null});
		if (m.t == 'left') return end('left');
		if (m.t != 'g' || typeof m.k != 'string') return;
		if (m.k == 'hi') {
			if (m.proto !== NET.proto || m.ver !== o.ver) { tr.send({t: 'g', k: 'bye', why: 'version', ver: o.ver}); return end('version', {theirs: typeof m.ver == 'string' ? m.ver.slice(0, 20) : '?'}) }
			S.peer = {ver: m.ver, ship: typeof m.ship == 'string' ? m.ship.slice(0, 20) : null}; S.state = 'ready'; return emit('ready', S.peer);
		}
		if (m.k == 'bye') return end(m.why == 'version' ? 'version' : 'left', {theirs: typeof m.ver == 'string' ? m.ver.slice(0, 20) : null});
		if (m.k == 'ping') { tr.send({t: 'g', k: 'pong', at: m.at}); return }
		if (m.k == 'pong') { if (fin(m.at)) S.rtt = Math.max(0, now() - m.at); return }
		if (S.state == 'ready') emit('msg', m);
	};
	if (tr.open) setTimeout(() => { if (S.state == 'connecting' && tr.onopen) tr.onopen() }, 0);   /* (a transport already open) */
	return S;
}

/* ---------- (0.6.0) a co-op room: the host and up to three guests ---------- */
/* (0.9.106) proto 3, a Flashpoint battle's room (docs/duel-protocol.md): o.proto 3, o.game, o.mode, size to 16, and want 'quick': the
   relay's answer says who hosts. side(id, 'A' | 'B') tells the relay whose side a guest is on, and sendSide reaches that side only;
   open(on) opens it to quick match; kick(id, 'removed') is the relay's own, and lasts. Messages too long for one frame go in parts */
/* o: {ver, want: 'host' | 'join', code, layer ('orbit': a pilot's, protocol 3), size (2-4, hosting), pilot (what a guest tells the host: name, hc...),
   chat (typed chat wanted), admit(pilot) (the host's rule: null, or why not as {why, text}), now} */
const WING = {size: 4, quiet: 10,
	slow: 45, opening: 60,   /* (Flashpoint) whoever opens a battle (S.opening(), until S.opened(), or this long) may say nothing for so long: it stops a slow computer's page for many seconds. (The relay says at once when a line is closed, and lets go itself after 60 s) */
	asleep: 2};   /* a page that has not looked for longer than this was stopped itself: nobody else is to blame for that time */
const PART = 7600;   /* (0.9.106) characters of a long message in one frame, at most */
function room(tr, o) {
	const now = o.now || clock, P3 = o.proto == 3, up = P3 && o.layer == 'orbit', G = up ? {t: 'g', to: 0} : {t: 'g'}; let host = o.want == 'host' && !up;
	const S = {state: 'connecting', role: host ? 'host' : 'guest', id: host ? 0 : null, code: null, size: host ? o.size || WING.size : null, members: new Map(), rtt: null, heard: now(), pinged: 0, ended: null, handlers: {}, layer: up ? 'orbit' : null, orbit: false /* the relay has a second layer */, lead: null, pilots: []};
	const emit = (n, a, b) => { const f = S.handlers[n]; if (f) try { f(a, b) } catch (e) { console.error(e) } };
	S.on = (n, f) => { S.handlers[n] = f; return S };
	/* (0.9.110) typed chat. The relay lets a guest hear and write once the host has welcomed them (may), and no longer once let go; the
	   host may silence one. place(at): the system one is in, so that a wing's 'room' line reaches those in it only */
	const chat = chatOf(S, tr, emit, o.chat, () => S.state == 'ready'), voice = voiceOf(S, tr, emit, o.voice, () => S.state == 'ready'), may = (id, m) => { if ((S.chat || S.voice) && host) tr.send({t: 'talk', id, may: m}) };
	/* the host's page (told of by a guest's game) or a guest's (by the host's, by id) opens a battle: patience with it, and the end of that */
	let looked = null; const whose = id => host ? S.members.get(id) : S, quiet = (w, t) => t < (w.easy || 0) ? WING.slow : WING.quiet;
	S.opening = id => { const w = whose(id); if (w) w.easy = now() + WING.opening }; S.opened = id => { const w = whose(id); if (w) w.easy = 0 };
	let place = null; S.place = at => { at = String(at); if ((S.chat || S.voice) && !P3 && !S.ended && at !== place) { place = at; tr.send({t: 'at', at}) } };
	S.silence = (id, yes) => { if (host && S.members.has(id) && S.members.get(id).ok) { S.members.get(id).silent = !!yes; may(id, yes ? 'hear' : 'all') } };
	const wy = w => P3 ? ({full: 'bfull', air: 'bair', noair: 'bnoair', room: 'broom', left: 'bleft', lost: 'blost', version: 'bversion', mine: 'bmine', removed: 'bremoved', refused: 'brefused', unreachable: 'bunreachable'})[w] || w : !host && ({full: 'wfull', room: 'wroom', left: 'wleft', lost: 'wlost', version: 'wversion', mine: 'wmine'})[w] || w;
	function end(why, more) {
		if (S.ended) return;
		S.ended = {why: wy(why), text: whyText(wy(why), Object.assign({ver: o.ver, where: tr.url}, more || {})), theirs: more && more.theirs || null}; S.state = 'over';
		tr.onmessage = null; tr.onclose = null; try { tr.close() } catch (e) {}
		emit('end', S.ended);
	}
	S.end = end;
	/* sending: the host to every welcomed guest (or to one), a guest to the host */
	const put = m => { if (!P3) return tr.send(m); const s = JSON.stringify(m); if (bytes(s) <= NET.max - 60) return tr.send(m);
		const head = m.to != null ? {t: 'g', to: m.to} : {t: 'g'}, parts = []; let ok = true;
		/* as much in each as fits: the relay counts messages as well as bytes */
		for (let i = 0; i < s.length;) { let c = PART; while (bytes(JSON.stringify(s.slice(i, i + c))) > NET.max - 100) c = Math.floor(c * 0.85); parts.push(s.slice(i, i + c)); i += c }
		parts.forEach((s, i) => { ok = tr.send(Object.assign({}, head, {k: 'part', i, n: parts.length, s})) && ok }); return ok };
	/* a long message's parts, put together again: in order, from one sender at a time, and only so many */
	const whole = (who, m) => { if (m.k != 'part') return m; if (!P3 || typeof m.s != 'string' || !Number.isInteger(m.i) || !Number.isInteger(m.n) || m.n < 1 || m.n > (host || who.up ? 24 : 400)) return null;
		if (m.i === 0) who.part = []; if (!who.part || who.part.length !== m.i) { who.part = null; return null } who.part.push(m.s); if (who.part.length < m.n) return null; const s = who.part.join(''); who.part = null; try { const q = JSON.parse(s); return q && typeof q.k == 'string' && q.k != 'part' ? q : null } catch (e) { return null } };
	const from = {}, above = new Map();   /* (above: whoever of the orbit is heard) */
	S.sendSide = (side, m) => P3 && host && S.state == 'ready' && put(Object.assign({t: 'g', to: side}, m));
	S.side = (id, side) => { if (P3 && host && id === 0) { if (S.chat || S.voice) tr.send({t: 'side', id, side}); return } if (P3 && host && S.members.has(id)) { S.members.get(id).side = side; tr.send({t: 'side', id, side}) } };
	S.air = on => { if (P3 && host && S.orbit) tr.send({t: 'air', on: !!on}) };
	S.leads = id => { if (P3 && host && S.pilots.includes(id)) tr.send({t: 'lead', id}) };
	S.sendOrbit = m => P3 && host && S.state == 'ready' && put(Object.assign({t: 'g', to: 'O'}, m, {t: 'g', to: 'O'}));
	/* (a "to" of the message's own would send it to the room's host, or to one pilot only) */
	S.sendAir = m => { if (!up || S.state != 'ready') return false; m = Object.assign({t: 'g'}, m); delete m.to; return put(m) };
	S.sendAirTo = (id, m) => up && S.state == 'ready' && S.lead === S.id && S.pilots.includes(id) && id !== S.id && put(Object.assign({t: 'g', to: id}, m, {t: 'g', to: id}));
	S.open = on => { if (P3 && host) tr.send({t: 'open', on: !!on}) };
	S.send = m => S.state == 'ready' && put(up ? Object.assign({t: 'g', to: 0}, m, G) : Object.assign({t: 'g'}, m));
	S.sendTo = (id, m) => host && S.members.has(id) && S.members.get(id).ok && put(Object.assign({t: 'g', to: id}, m, {t: 'g', to: id}));   /* (0.9.104: written over whatever m holds: the host passes guests' messages on, and one with a "t" or "to" of its own went out as the relay's word, or to another) */
	S.leave = () => { if (S.ended) return; if (S.state == 'ready' || S.state == 'paired') tr.send(Object.assign({}, G, {k: 'bye', why: 'left'})); end('mine') };
	/* the host lets a guest go (their seat freed when they close) */
	S.kick = (id, why, text) => { if (!host || !S.members.has(id)) return; may(id, 'none'); tr.send({t: 'g', to: id, k: 'bye', why: why || 'refused', text}); if (P3 && why == 'removed') tr.send({t: 'kick', id}); S.members.delete(id); emit('left', id, why || 'refused') };
	S.tick = () => {
		if (S.ended) return;
		const t = now(), stopped = looked != null && t - looked > WING.asleep ? t - looked : 0; looked = t;
		/* (what the others said meanwhile waits behind this very step: they were given up for lost before it was read) */
		if (stopped) for (const w of [S, ...S.members.values()]) w.heard = Math.min(t, w.heard + stopped);
		if (host) {
			if (S.state == 'ready' && t - S.pinged > NET.ping) { S.pinged = t; tr.send(Object.assign({}, G, {k: 'ping', at: r4(t)})) }
			for (const [id, m] of S.members) if (t - m.heard > quiet(m, t)) S.kick(id, 'lost');
		} else if (S.state == 'paired' || S.state == 'ready') {
			if (t - S.heard > quiet(S, t)) return end('lost');
			if (S.state == 'ready' && t - S.pinged > NET.ping) { S.pinged = t; tr.send(Object.assign({}, G, {k: 'ping', at: r4(t)})) }
		}
	};
	tr.onopen = () => { S.state = 'relay'; S.heard = now(); tr.send({t: 'hello', proto: P3 ? 3 : 2, game: o.game || NET.game, ver: o.ver, want: P3 ? o.want : host ? 'host' : 'join', code: o.code || undefined, layer: up ? 'orbit' : undefined, size: host || o.want == 'quick' ? S.size || o.size : undefined, mode: P3 && o.want != 'join' ? o.mode : undefined, chat: o.chat ? 1 : undefined, voice: o.voice ? 1 : undefined}) };
	tr.onclose = why => end(S.state == 'paired' || S.state == 'ready' ? 'lost' : why == 'unreachable' ? 'unreachable' : 'closed');
	tr.onmessage = m => {
		if (S.ended) return;
		const high = up && m.t == 'g' && Number.isInteger(m.f); if (!high) S.heard = now();   /* (the orbit's own talk does not say that the room's host is there) */
		if (voice(m) || chat(m)) return;
		if (m.t == 'room' && validCode(m.code)) { if (o.want == 'quick') { host = true; S.role = 'host'; S.id = 0; S.size = o.size } S.code = m.code; S.orbit = P3 && m.orbit === 1; S.state = 'ready'; return emit('room', m.code) }   /* (the host is ready at once: guests come and go) */
		if (m.t == 'joined' && host && Number.isInteger(m.id)) { S.members.set(m.id, {ok: false, heard: now(), pilot: null, up: m.layer == 'orbit'}); return }
		if (m.t == 'paired' && !host && Number.isInteger(m.id)) { if (up && m.layer !== 'orbit') return end('noair');   /* (a relay with no second layer seats a pilot among the soldiers: left before the host hears of it) */
				S.id = m.id; S.size = m.size; if (P3) { S.code = m.code; S.mode = m.mode } S.state = 'paired'; put(Object.assign({}, G, {k: 'hi', proto: P3 ? 3 : 2, ver: o.ver, pilot: o.pilot || null})); return emit('paired', m.id) }
		if (m.t == 'error') return end(typeof m.why == 'string' && WHY[wy(m.why)] ? m.why : 'bad', {theirs: typeof m.ver == 'string' ? m.ver.slice(0, 20) : null});
		if (m.t == 'left') { if (host && Number.isInteger(m.id)) { const was = S.members.get(m.id); S.members.delete(m.id); if (was && was.ok) emit('left', m.id, 'left'); return } return end('left') }
		if (m.t == 'lead') { if ((host || up) && Array.isArray(m.ids)) { S.pilots = m.ids.filter(x => Number.isInteger(x) && x >= 16 && x < SEATS); S.lead = S.pilots.includes(m.id) ? m.id : null; for (const k of above.keys()) if (!S.pilots.includes(k)) above.delete(k); emit('lead', S.lead, S.pilots) } return }
		if (m.t != 'g' || typeof m.k != 'string') return;
		/* (the orbit's: only from the lead, or to it) */
		if (high) { if (S.state != 'ready' || m.f === S.id || !S.pilots.includes(m.f) || (m.f !== S.lead && S.id !== S.lead)) return; if (!above.has(m.f)) above.set(m.f, {up: true}); const f = m.f; m = whole(above.get(f), m); if (m) emit('air', m, f); return }
		if (host) {
			const id = m.f, who = S.members.get(id); if (!who) return;
			who.heard = now(); m = whole(who, m); if (!m) return;
			if (m.k == 'hi') {
				if (P3 && who.ok) return;
				if (m.proto !== (P3 ? 3 : 2) || m.ver !== o.ver) return S.kick(id, 'version', null);
				const no = o.admit ? o.admit(m.pilot || {}) : null;
				if (no) return S.kick(id, no.why || 'refused', no.text);
				who.ok = true; who.pilot = m.pilot || {}; may(id, 'all'); tr.send({t: 'g', to: id, k: 'welcome', id, size: S.size});
				return emit('joined', id, who.pilot);
			}
			if (m.k == 'bye') { S.members.delete(id); return emit('left', id, 'left') }
			if (m.k == 'ping') { tr.send({t: 'g', to: id, k: 'pong', at: m.at}); return }
			if (m.k == 'pong') return;
			if (who.ok) emit('msg', m, id);
			return;
		}
		m = whole(from, m); if (!m) return;
		if (m.k == 'welcome') { S.state = 'ready'; return emit('ready', S.id) }
		if (m.k == 'bye') return end(m.why == 'version' ? 'version' : m.why == 'hardcore' ? 'hardcore' : m.why == 'left' ? 'left' : m.why == 'lost' ? 'lost' : P3 && m.why == 'removed' ? 'removed' : 'refused', {text: typeof m.text == 'string' ? m.text.slice(0, 200) : null, theirs: null});
		if (m.k == 'ping') { tr.send(Object.assign({}, G, {k: 'pong', at: m.at})); return }
		if (m.k == 'pong') { if (fin(m.at)) S.rtt = Math.max(0, now() - m.at); return }
		if (S.state == 'ready') emit('msg', m, 0);
	};
	if (tr.open) setTimeout(() => { if (S.state == 'connecting' && tr.onopen) tr.onopen() }, 0);
	return S;
}

/* ---------- what travels ---------- */
/* a ship's flight state, relative to the arena's centre c */
const packShip = (s, c) => ({p: sub(s.p, c).map(r2), v: s.v.map(r2), q: s.q.map(r4), w: (s.w || [0, 0, 0]).map(r4)});
function unpackShip(o, c) {
	if (!o || !vec(o.p, 3, NET.reach) || !vec(o.v, 3, 1e4) || !vec(o.q, 4, 2) || !vec(o.w, 3, 50)) return null;
	const ql = Math.hypot(...o.q); if (ql < 0.5) return null;
	return {p: add(o.p, c), v: o.v.slice(), q: o.q.map(x => x / ql), w: o.w.slice()};
}
/* a shot, from its shooter's side: the receiver owns it to the other ship, and a homing one's target (tg: 1, the
   receiver) mapped */
const KINDS = () => (isNode ? require('./combat.js') : root.RiftCombat).WEAPONS;
function packShot(m, c, foe) {
	const o = {k: m.kind, p: sub(m.p, c).map(r2), ttl: r4(m.ttl), dmg: r4(m.dmg)};
	if (m.ray) { o.ray = 1; o.dir = m.dir.map(r4); o.range = r2(m.range) } else o.v = m.v.map(r2);
	if (m.target != null) o.tg = m.target == foe ? 1 : 0;
	return o;
}
function unpackShot(o, c, owner, me) {
	const W = KINDS();
	if (!o || typeof o.k != 'string' || !Object.prototype.hasOwnProperty.call(W, o.k) || !vec(o.p, 3, NET.reach) || !fin(o.ttl) || !fin(o.dmg) || o.dmg < 0 || o.dmg > 5000) return null;
	const m = {kind: o.k, p: add(o.p, c), ttl: Math.min(30, Math.max(0, o.ttl)), dmg: o.dmg, owner, target: o.tg == 1 ? me : null, net: 1};
	if (o.ray) { if (!vec(o.dir, 3, 1.01) || !fin(o.range) || o.range < 0 || o.range > 2e4) return null; m.ray = true; m.dir = o.dir.slice(); m.range = o.range }
	else { if (!vec(o.v, 3, 1e5)) return null; m.v = o.v.slice() }
	return m;
}
/* the match as it travels (duel.js's match, without the seed's arena); and seen from the guest's side, swapped */
const packMatch = m => ({round: m.round, wins: m.wins.slice(), phase: m.phase, t: r2(m.t), dealt: m.dealt.map(r2), wait: r2(m.wait), ships: m.ships.slice(), seed: m.seed, last: m.last ? {winner: m.last.winner, how: m.last.how, round: m.last.round, dealt: m.last.dealt.map(r2), t: r2(m.last.t)} : null});
const sw = a => [a[1], a[0]];
const PHASES = ['fight', 'sudden', 'between', 'over'];
function mirror(p) {
	if (!p || !fin(p.round) || !Array.isArray(p.wins) || !Array.isArray(p.dealt) || !Array.isArray(p.ships) || !PHASES.includes(p.phase)) return null;
	return {round: p.round, wins: sw(p.wins), phase: p.phase, t: p.t, dealt: sw(p.dealt), wait: p.wait, ships: sw(p.ships), seed: p.seed, last: p.last ? {winner: 1 - p.last.winner, how: p.last.how, round: p.last.round, dealt: sw(p.last.dealt), t: p.last.t} : null};
}
/* a ship's shields and hull, as they travel */
const packCond = cs => ({sh: r2(cs.shield), hu: r2(cs.hull), dead: cs.dead ? 1 : 0});
const condOk = c => c && fin(c.sh) && fin(c.hu) && c.sh >= 0 && c.hu >= 0;

/* ---------- smoothing the other's ship ---------- */
/* a ghost: the last state heard (and when), which the shown ship follows: carried on by its own velocity each step,
   pulled towards where the last state says it is now (extrapolated, half a second at most), snapped there if it's
   more than 400 m off; its velocity and rotation eased the same way */
const ghost = () => ({snap: null, at: 0, n: 0});
function ghostSet(g, st, at) { if (!st) return false; g.snap = st; g.at = at; g.n++; return true }
function nlerp(a, b, k) {
	const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1;
	const q = a.map((x, i) => x + (b[i] * s - x) * k), l = Math.hypot(...q) || 1;
	return q.map(x => x / l);
}
function ghostStep(g, s, dt, now) {
	if (!g.snap) return null;
	const age = Math.min(0.5, Math.max(0, now - g.at)), want = add(g.snap.p, mul(g.snap.v, age)), k = Math.min(1, NET.blend * dt);
	s.p = add(s.p, mul(s.v, dt));
	const err = sub(want, s.p), e = len(err);
	if (e > NET.snap || g.n == 1 && !g.placed) { s.p = want.slice(); s.v = g.snap.v.slice(); s.q = g.snap.q.slice(); g.placed = true }
	else { s.p = add(s.p, mul(err, k)); s.v = add(s.v, mul(sub(g.snap.v, s.v), k)); s.q = nlerp(s.q, g.snap.q, Math.min(1, k * 1.5)) }
	s.w = g.snap.w.slice();
	return e;
}

const RiftNet = {NET, SEATS, WING, room, RELAY, relayUrl, helloUrl, makeCode, normCode, validCode, ws, pipe, session, whyText, packShip, unpackShip, packShot, unpackShot, packMatch, mirror, packCond, condOk, ghost, ghostSet, ghostStep, nlerp, bytes, seatOk};
if (isNode) module.exports = RiftNet; else root.RiftNet = RiftNet;
})(typeof window != 'undefined' ? window : globalThis);
