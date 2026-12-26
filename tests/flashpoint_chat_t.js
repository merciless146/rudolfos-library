/* Flashpoint's typed chat without its screens (docs/plan-flashpoint-stage-d.md Part D11, step 2), in node: a room of people (fp-room.js) through
   the relay's own code (tools/duel-relay/protocol.mjs) and net.js on one pretended clock: who hears Team and Instance in the lobby, after a
   change of side, in a battle, coming late, without a place, silenced, removed; a changed guest's forged messages; a relay without chat is told
   nothing new. And the settings: the filter, the names blocked, the two keys.     node tests/flashpoint_chat_t.js */
const path = require('path'), R = path.join(__dirname, '..'), W = R + '/apps/rudolf-rifthelm/www/';
const N = require(W + 'net.js'), B = require(W + 'flashpoint/fp-battle.js'), G = require(W + 'flashpoint/fp-gear.js'), Rm = require(W + 'flashpoint/fp-room.js'), Fs = require(W + 'flashpoint/fp-settings.js'), U = require(W + 'chatui.js');
let P = 0, X = 0; const js = JSON.stringify, ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { X++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + js(d).slice(0, 900) : '')) } };
const FIT = G.stockFit('medium-assault'), me = name => ({name, build: 'balanced', fit: 0, fits: [FIT], stock: {}});
const BR = {mode: 'koth', seed: 9, side: 'major0', foe: 'major1', star: '0,-1,19/#2', world: 'Ut 3', day: 200, names: {A: [], B: []}, peoples: {A: 'light', B: 'heavy'}};
(async () => {
const {Lobby} = await import(R + '/tools/duel-relay/protocol.mjs');
/* old: a relay from before chat (what a game asks of it is taken off, as it would not be read) */
function world(old) { let T = 0, k = 0, s = 11; const Q = [], at = (t, f) => Q.push([t, k++, f]), L = new Lobby({now: () => T, rnd: () => (s = s * 16807 % 2147483647) / 2147483647}), M = {rooms: [], sent: [], now: () => T};
	M.plug = who => { const tr = {closed: false}; let c = null; const w = () => T + 0.01, sock = {ip: who, send: t => at(w(), () => { if (tr.closed || !tr.onmessage) return; const m = JSON.parse(t); if (N.seatOk(t, m)) tr.onmessage(m) }), close: () => at(w(), () => { if (!tr.closed) { tr.closed = true; if (tr.onclose) tr.onclose('closed') } })};
		tr.send = m => { if (tr.closed) return false; if (old && m.t == 'hello') m = Object.assign({}, m, {chat: undefined, voice: undefined}); M.sent.push([who, m]); const t = js(m); at(w(), () => { if (c && !c.gone) L.message(c, t) }); return true };
		tr.close = () => { if (!tr.closed) { tr.closed = true; at(w(), () => { if (c) L.closed(c) }) } }; at(w(), () => { c = L.connect(sock); if (tr.onopen) tr.onopen() }); return tr };
	const hear = (x, name) => { x.got = []; x.no = []; x.nm = name; x.room.on('chat', m => x.got.push(m)); x.room.on('chatno', w => x.no.push(w)); M.rooms.push(x); return x };
	let n = 0; M.host = o => M.h = hear(Rm.host(Object.assign({tr: M.plug('Hana'), ver: 't', mode: 'koth', me: me('Hana'), now: M.now, key: () => 'key0000' + n++}, o)), 'Hana');
	M.join = (name, o) => { const tr = M.plug(name), x = Rm.guest(Object.assign({tr, ver: 't', code: M.h.code, me: me(name), now: M.now, on: (w, a) => { if (w == 'battle' && !(o && o.slow)) x.N = x.play(Rm.options(a)) }}, o)); x.tr0 = tr; return hear(x, name) };
	M.go = secs => { const end = T + secs; while (T < end) { T += 1 / 30; for (;;) { let b = -1; for (let i = 0; i < Q.length; i++) if (Q[i][0] <= T && (b < 0 || Q[i][0] < Q[b][0] || (Q[i][0] == Q[b][0] && Q[i][1] < Q[b][1]))) b = i; if (b < 0) break; Q.splice(b, 1)[0][2]() }
		for (const x of M.rooms) { x.tick(); if (x.role == 'host' && x.net) x.step({yaw: 0, pitch: 0}); if (x.N) x.N.frame(1 / 30, {yaw: 1, pitch: 0, mz: 0, mx: 0}) } } };
	/* x says s; the names of all who heard it, each with the seat it came from */
	M.say = (x, ch, s) => { M.go(1.1); x.room.say(ch, s); M.go(0.4); return M.rooms.filter(q => q.got.some(m => m.s == s && m.ch == ch && m.f === (x.role == 'host' ? 0 : x.id))).map(q => q.nm).sort().join() };
	return M }

{ const M = world(), h = M.host(); M.go(0.3); const a = M.join('Ann'), b = M.join('Bo'), c = M.join('Cid'); M.go(1.5);   /* Hana A, Ann B, Bo A, Cid B */
  ok('1. the lobby: Team is one\'s own side, the host\'s as well, before any battle', h.list().map(p => p.side).join('') == 'ABAB' && M.say(h, 'team', 'h1') == 'Bo,Hana' && M.say(a, 'team', 'a1') == 'Ann,Cid' && M.say(b, 'team', 'b1') == 'Bo,Hana', h.list());
  ok('2. Instance is everyone in the room, both sides', M.say(c, 'room', 'c1') == 'Ann,Bo,Cid,Hana');
  c.choose('A'); M.go(0.6); h.choose('B'); M.go(0.6);
  ok('3. a change of side, a guest\'s or the host\'s, goes with them at once: Cid no longer hears the side they left, nor it them', M.say(c, 'team', 'c2') == 'Bo,Cid' && M.say(a, 'team', 'a2') == 'Ann,Hana' && M.say(h, 'team', 'h2') == 'Ann,Hana');
  /* a changed guest: the host's words, another's seat, another's side */
  const f = [{t: 'chat', ch: 'team', s: 'as the host', f: 0}, {t: 'chat', ch: 'team', s: 'to B', side: 'B', to: 'B'}, {t: 'g', k: 'chat', t0: 1, f: 0, ch: 'team', s: 'in a game message'}];
  for (const m of f) { M.go(1.1); c.tr0.send(m) } M.go(0.5);
  ok('4. forged by a guest: the seat is the relay\'s, the side the host\'s, and a game message is no line', [h, a].every(x => !x.got.some(m => /host|to B|game message/.test(m.s))) && b.got.filter(m => /as the host|to B/.test(m.s)).every(m => m.f === c.id) && b.got.filter(m => /as the host|to B/.test(m.s)).length == 2, [b.got, h.got]);
  const o = h.start(BR), S = B.make(o); h.begin(S); M.go(2);
  ok('5. in the battle the same, and everybody is in it', [a, b, c].every(x => x.N && x.N.me) && M.say(a, 'team', 'a3') == 'Ann,Hana' && M.say(b, 'team', 'b3') == 'Bo,Cid' && M.say(h, 'room', 'h3') == 'Ann,Bo,Cid,Hana', [a, b, c].map(x => x.N && x.N.id));
  const d = M.join('Dee', {slow: true}); M.go(1); const side = h.list().find(p => p.name == 'Dee').side, mates = h.list().filter(p => p.side == side).map(p => p.name).sort().join();
  ok('6. somebody who comes late is on their side for chat before their page has drawn the battle', M.say(d, 'team', 'd1') == mates && !d.N, [side, mates]);
  Object.defineProperty(h.people.get(d.id), 'unit', {get: () => null, set: () => {}}); M.go(0.3);   /* (none is given, however many are free) */
  const who = M.say(d, 'team', 'd2'), all = M.say(d, 'room', 'd3'), t = M.say(b, 'team', 'b4');
  ok('7. waiting without a place in the battle: no side, so no Team, told so; the Instance still', who == '' && d.no.join() == 'side' && all == 'Ann,Bo,Cid,Dee,Hana' && t == 'Bo,Cid', [who, d.no, all, t]);
  h.room.silence(a.id, true); M.go(0.3); const s1 = M.say(a, 'team', 'a4'), s2 = M.say(h, 'team', 'h4'); h.room.silence(a.id, false); M.go(0.2);
  ok('8. silenced by the host: heard by nobody, told so, hears still; and let write again', s1 == '' && a.no.includes('silenced') && s2 == 'Ann,Hana' && M.say(a, 'team', 'a5') == 'Ann,Hana', [s1, a.no, s2]);
  h.remove(c.id); M.go(0.5); ok('9. somebody removed hears nothing more', M.say(b, 'room', 'b5') == 'Ann,Bo,Dee,Hana');
  h.done(); M.go(0.6); ok('10. back in the lobby after it, on the same sides, whoever waited too', M.say(h, 'team', 'h6') == h.list().filter(p => p.side == h.list().find(p => p.id == 0).side).map(p => p.name).sort().join(), h.list()) }
{ const M = world(true), h = M.host(); M.go(0.3); const a = M.join('Ann'); M.go(1); a.choose('A'); M.go(1); const before = M.sent.filter(x => ['side', 'talk', 'chat', 'at'].includes(x[1].t)); const said = h.room.say('team', 'x') || a.room.say('room', 'x');
  const S = B.make(h.start(BR)); h.begin(S); M.go(1.5);
  ok('11. a relay from before chat: nothing of it is sent, no line can be written, and the battle is as it was', !h.room.chat && !a.room.chat && !said && !before.length && a.N && a.N.me && !!M.sent.find(x => x[1].t == 'side' && x[1].id === a.id), before) }

/* ---- the settings ---- */
{ const D = Fs.sanitise({}), Z = Fs.sanitise({chat: {filter: false, blocked: ['Bo', 7, '', 'x'.repeat(61), 'Cy']}}), Y = Fs.sanitise({chat: 'x'});
  ok('12. the filter is on at first; what is saved comes back whole and tidy', D.chat.filter === true && !D.chat.blocked.length && Z.chat.filter === false && Z.chat.blocked.join() == 'Bo,Cy' && Y.chat.filter === true, [Z.chat, Y.chat]);
  const m = Fs.keyMap(D), T = Fs.sanitise({controls: {keys: {bash: ['Slash', null]}}}), t = Fs.keyMap(T);
  ok('13. / writes and \\ writes on the other channel; a player who had given / to something keeps it there, and chat waits for a key', m.Slash == 'chat' && m.Backslash == 'chatChannel' && t.Slash == 'bash' && !Fs.keysOf(T, 'chat').some(Boolean) && t.Backslash == 'chatChannel', [m.Slash, t.Slash, Fs.keysOf(T, 'chat')]);
  Fs.rebind(T, 'chat', 0, 'KeyY'); const T2 = Fs.sanitise(JSON.parse(js(T))); ok('14. ...which can be bound, and is kept', Fs.keyMap(T2).KeyY == 'chat' && Fs.keyMap(T2).Slash == 'bash');
  const bad = Object.entries(U.WORDS).filter(([, v]) => ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].some(l => !v[l])).map(x => x[0]); ok('15. every word of chat\'s screens is in the other eight languages (' + Object.keys(U.WORDS).length + ')', !bad.length && !!U.WORDS.Instance, bad) }
console.log(P + ' passed, ' + X + ' failed'); process.exit(X ? 1 : 0);
})();
