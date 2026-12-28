/* ===== Rifthelm: Flashpoint: playing together: the screens (docs/plan-flashpoint-stage-d.md Part D4; 0.39.0) =====
   Two of them, on flashpoint.js's card. together(): open a room (online, for a code to give, or on this network through Rudolf OS's
   LAN game service), join one by its code, or join one found on the network. lobby(): the room before a battle and between two: a
   column for each side, everyone's name and whether they are ready; the host chooses the contract and the rules, may remove someone,
   and starts; a guest sees what is chosen, takes a side, sees to their fitting and says they are ready.
   The room itself is fp-room.js's, the battle and its pay flashpoint.js's (env). What the others are called is written as text (esc);
   anyone can have them shown as Player and a number instead. No relay set up (net.js RELAY is empty) and no Rudolf OS: said so, and the
   buttons that need them are off.
   (Part D6) The host picks any battle of the board; one with a single side for people shows who they are against in the second column,
   and whoever is past the places it has waits in the room (fp-room.js).
   (Part D6, its second half) Quick match: together() asks for one, by the kind of battle; match() is its room, where nothing is chosen: the
   battle and when it starts, the two sides, one's fitting, and whether one has typed chat there (fp-chat.js). The relay may make this player its host, and it says so.
   (Part D9) Trade, beside a name in a room by code or on the network: asked, and if they will, trade() is the two offers side by side
   (fp-trade.js has the rules and changes this mercenary's save). A trade cut off before is settled in any room, whatever is on the screen.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const MODES = {koth: 'King of the hill', tdm: 'Team deathmatch', dread: 'Dreadnought'};
const SIZES = [2, 4, 6, 8, 10, 12, 14, 16];
/* env: {game, tr, esc, card, $, RG, Nt, Rm, F, version, PLAY, openRoom, closeRoom, home, fitting, contracts(): the board's that a
   room can fight, line(c): one in a line, plan(c), about(b): a brief's lines, warn(c, side), start(room, c, diff), Tx (fp-trade.js), refText, money, keep() (the mercenary saved), blocked(name), tellHome(text) (said on the mercenary's own screen), diffs, diffLabel, cut(why: a room's end, or words): a
   battle broken off that this ends: true when it has a screen of its own, save, imgOf, quick(mode): a contract for a quick match this game is to host, or null, sideOf(b, s): who fights on a brief's side} */
function make(env) {
	const {game, tr, esc, card, $, RG, Nt, F, PLAY, Tx} = env, Gr = root.RiftFpGear, X = {}, L = {mode: 'koth', q: null, how: null, size: 16, games: null, c: null, diff: null, cap: '', ff: false, sure: false, note: ''};
	const MODE = 'koth', lanOk = () => !!(RG.lan && RG.inDesktop), online = () => !!Nt.relayUrl(location.search);
	/* why a room ended, in the player's language (net.js's own words are English) */
	const WHY = {bfull: 'That battle is full.', broom: 'There is no battle with that code (it may have ended).', bleft: 'The host left: the battle is over.', blost: 'The connection to the battle\'s host was lost.', bremoved: 'The host removed you from this battle.', brefused: 'The host turned you away.',
		bunreachable: 'Could not reach the relay.', busy: 'The relay is busy: try again in a minute.', limit: 'Too many messages: the relay closed the connection.', closed: 'The relay closed the connection.', bad: 'The relay did not understand this game.'};
	X.why = e => !e ? '' : e.why == 'bversion' ? tr('The host runs version {a} and you run {b}: both need the same version.', {a: e.theirs || '?', b: env.version}) : tr(WHY[e.why] || WHY.closed);
	/* what someone is called */
	const called = p => p.id == me() || !game.fs || game.fs.hud.people ? p.id == me() || !env.shown ? p.name : env.shown(p.name) : tr('Player {n}', {n: p.id + 1}), me = () => PLAY.room ? PLAY.room.role == 'host' ? 0 : PLAY.room.id : null;
	const note = t => { const n = $('fpTgNote'); if (n) n.textContent = t };

	/* ---------- the way in ---------- */
	X.together = said => {
		if (PLAY.room) return X.lobby(); const on = online(), lan = lanOk(); if (L.how == null || (L.how == 'online' && !on) || (L.how == 'lan' && !lan)) L.how = on ? 'online' : lan ? 'lan' : null;
		const opt = (v, ok, t, why) => '<label' + (ok ? '' : ' class="fp-off"') + '><input type="radio" name="fpHow" value="' + v + '"' + (L.how == v ? ' checked' : '') + (ok ? '' : ' disabled') + '> <b>' + esc(t) + '</b> <span>' + esc(why) + '</span></label>';
		const quick = '<h2 class="org-h">' + esc(tr('Quick match')) + '</h2><p class="small">' + esc(tr('With whoever else is looking for one. It starts with sixteen people, or after a minute with bots in the empty places. Sides are given, and gear is Advanced at most.')) + '</p>' + (on ? '' : '<p class="small" id="fpQNo">' + esc(tr('Online') + ': ' + tr('not set up yet: Rifthelm has no relay online so far')) + '</p>')
			+ '<div class="fp-go"><label>' + esc(tr('The battle')) + '<select id="fpQMode"' + (on ? '' : ' disabled') + '>' + env.Rm.QUICK.map(k => '<option value="' + k + '"' + (k == L.mode ? ' selected' : '') + '>' + esc(tr(MODES[k])) + '</option>').join('') + '</select></label><button id="fpQuick"' + (on ? '' : ' disabled') + '>' + esc(tr('Find a battle')) + '</button></div>';
		card('<h1 id="ovT">' + esc(tr('Play together')) + '</h1><p class="small">' + esc(tr('Any battle of the contract board but the raiders\' and the Riftborn\'s side of it, with up to sixteen people and bots in the empty places. The host\'s game decides the battle; everyone takes their own pay home.')) + '</p>'
			+ '<p id="fpTgNote" role="status">' + esc(said || '') + '</p>' + (on ? quick : '')
			+ '<h2 class="org-h">' + esc(tr('Host a battle')) + '</h2><div class="cr-diff" id="fpHowL">' + opt('online', on, tr('Online'), on ? tr('you get a code to give your friends') : tr('not set up yet: Rifthelm has no relay online so far')) + opt('lan', lan, tr('On this network'), lan ? tr('for computers with Rudolf OS on the same network') : tr('needs Rudolf OS itself, 1.6.4 or later')) + '</div>'
			+ '<div class="fp-go"><label>' + esc(tr('People, at most')) + '<select id="fpSize">' + SIZES.map(n => '<option' + (n == L.size ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label><button id="fpOpen"' + (L.how ? '' : ' disabled') + '>' + esc(tr('Open the room')) + '</button></div>'
			+ '<h2 class="org-h">' + esc(tr('Join a battle')) + '</h2>'
			+ '<div class="fp-go"><label>' + esc(tr('With a code')) + '<input id="fpCode" maxlength="8" placeholder="ABC234" autocomplete="off" spellcheck="false" autocapitalize="characters"' + (on ? '' : ' disabled') + '></label><button id="fpJoin"' + (on ? '' : ' disabled') + '>' + esc(tr('Join')) + '</button></div>'
			+ '<div id="fpLan" class="fp-offers" role="group" aria-label="' + esc(tr('Battles on this network')) + '"></div>' + (lan ? '<div class="fp-go"><button id="fpLook">' + esc(tr('Look for battles on this network')) + '</button></div>' : '') + (on ? '' : quick),
			[[tr('Back'), env.home, false, 'fpBack']]);
		const code = $('fpCode'); code.oninput = () => { code.value = Nt.normCode(code.value).slice(0, Nt.NET.codeLen) }; code.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); join() } };   /* (or the Enter would press Leave, which has the keyboard next) */
		const join = () => { const c = Nt.normCode(code.value); if (!Nt.validCode(c)) return note(tr('Type the six letters and digits the host was given.')); X.go('join', {code: c}) };
		$('ovBody').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id == 'fpQuick') X.go('quick', {mode: L.mode}); else if (b.id == 'fpOpen') host(); else if (b.id == 'fpJoin') join(); else if (b.id == 'fpLook') look(); else if (b.dataset.g != null) { const g = (L.games || [])[+b.dataset.g]; if (g) X.go('join', {url: g.url, code: g.code, lan: true}) } };
		$('ovBody').onchange = e => { if (e.target.name == 'fpHow') L.how = e.target.value; if (e.target.id == 'fpSize') L.size = +e.target.value; if (e.target.id == 'fpQMode') L.mode = e.target.value };
		(L.how ? $('fpOpen') : $('fpBack')).focus(); if (lan) look() };
	async function look() { const box = $('fpLan'); if (!box) return; const say = t => { box.innerHTML = '<p class="small">' + esc(t) + '</p>' }; say(tr('Looking for battles on this network…'));
		const r = await RG.lan.find({room: env.Rm.GAME}); if (!box.isConnected) return; if (!r || r.error) return say(tr(r ? 'Could not look on this network.' : 'This computer did not answer: it needs Rudolf OS 1.6.4 or later.')); L.games = r.games;
		if (!r.games.length) return say(tr('No battle is hosted on this network yet.'));
		box.innerHTML = r.games.map((g, i) => { const same = g.ver == env.version; return '<button class="fp-offer" data-g="' + i + '"' + (same ? '' : ' disabled') + '><b>' + esc(tr('Join the battle on {n}', {n: g.name})) + '</b>' + (same ? '' : '<span>' + esc(tr('It runs version {v}: both need the same version.', {v: g.ver})) + '</span>') + '</button>' }).join('') }
	async function host() { if (!L.how) return; if (L.how == 'online') return X.go('host', {size: L.size});
		const b = $('fpOpen'); b.disabled = true; note(tr('Starting this computer\'s game service…')); const r = await RG.lan.host({ver: env.version, room: env.Rm.GAME}), still = b.isConnected; if (still) b.disabled = false;
		if (!r || r.error || !r.url) return note(tr(r ? 'This computer\'s game service could not start.' : 'This computer did not answer: it needs Rudolf OS 1.6.4 or later.'));
		/* (before 1.6.4 the service holds four, and does not know a battle's room) */
		if (r.seats < 5) { RG.lan.stop(); return note(tr('This computer\'s Rudolf OS hosts up to four, for Rifthelm\'s duels and wings: a battle needs Rudolf OS 1.6.4 or later.')) }
		if (!still) { RG.lan.stop(); return }
		X.go('host', {url: r.url, code: r.code, size: Math.min(L.size, r.seats), lan: true}) }
	/* a room opened or joined, and its screen */
	X.go = (want, o) => { T.close(true); L.sure = false; L.note = ''; L.left = false; if (want == 'host') { if (!L.diff) L.diff = game.m.diff } const r = env.openRoom(want, Object.assign({mode: MODE, cap: L.cap, ff: L.ff}, o, {on: (w, a) => heard(w, a), tick: () => T.tick()})); if (!r) return X.together(tr('Could not reach the relay.')); X.lobby() };
	/* a quick match's battle, when it is time (the host's: fp-room.js says when) */
	const go = () => { const r = PLAY.room, c = L.q; L.q = null; Promise.resolve(c && env.start(r, c, 'pilot')).catch(e => { console.error(e); env.closeRoom(); env.home() }) };
	const showing = () => !!$('fpLobby') && !$('ov').hidden;
	function heard(w, a) { if (w == 'trade') { T.list(PLAY.room.list()); return T.hear(a.from, a.m) } if (w == 'list') T.list(PLAY.room.list()); else if (w == 'battle' || w == 'go') T.close(false); else if (w == 'end') T.close(true); if (!PLAY.room) return;
		if (w == 'go') return go(); if (w == 'found') { L.q = null; if (showing()) X.lobby(); return } if (w == 'end') { if (PLAY.room.role == 'host') { if (showing()) over() } else if (PLAY.room.phase != 'battle' && showing()) over(); return }
		if (w == 'list' && PLAY.cut && PLAY.room.role == 'guest' && PLAY.room.on == 'lobby') { env.cut(tr('The battle ended while you were away.')); return }   /* (back in the room, and the battle dropped out of is over) */
		if (showing()) { if (w == 'room' || w == 'paired') X.lobby(); else paint() } }
	/* the room is gone */
	function over() { T.close(true); const e = PLAY.room ? PLAY.room.role == 'host' ? PLAY.room.lost : PLAY.room.gone() : null; env.closeRoom(); if (PLAY.cut && env.cut(e)) return; X.together(X.why(e)) }

	/* ---------- the room ---------- */
	const chosen = () => { const list = L.list || []; return list.find(c => c.id == L.c) || list[0] || null };
	const plan = () => { const r = PLAY.room, c = chosen(); if (r && r.role == 'host') r.set({cap: L.cap, ff: L.ff, plan: c ? Object.assign(env.plan(c), {diff: L.diff}) : null}) };
	X.lobby = () => {
		const r = PLAY.room; if (!r) return X.together(); if (r.role == 'host' ? r.lost : r.gone()) return over(); L.sure = false; if (T.s && (T.s.st == 'open' || T.s.st == 'settling')) return X.trade(); if (r.quick) return match();
		const host = r.role == 'host', wait = host ? !r.code : r.phase == 'joining', back = [tr('Leave'), leave, false, 'fpLbLeave'];
		if (wait) { card('<h1 id="ovT">' + esc(tr('Play together')) + '</h1><p class="small" id="fpLobby">' + esc(tr('Connecting…')) + '</p>', [back]); $('fpLbLeave').focus(); return }
		const sel = (id, label, v, opts) => '<label>' + esc(label) + '<select id="' + id + '">' + opts.map(([k, t]) => '<option value="' + esc(k) + '"' + (k == v ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>', list = L.list = host ? env.contracts() : [], c = host ? chosen() : null; if (c) L.c = c.id;
		card('<div id="fpLobby"><h1 id="ovT">' + esc(tr('The room')) + '</h1>'
			+ (host ? PLAY.lan ? '<p>' + esc(tr('Your friends find it under Play together, on this network.')) + '</p>' : '<p>' + esc(tr('The code to give your friends:')) + ' <b class="fp-code" id="fpRoomCode">' + esc(r.code) + '</b></p>' : '')
			+ (host ? '<div class="fp-go fp-rules">' + (list.length ? sel('fpLbC', tr('The contract'), L.c, list.map(x => [x.id, env.line(x)])) : '') + sel('fpLbD', tr('The bots'), L.diff, env.diffs.map(d => [d, env.diffLabel(d)])) + sel('fpLbG', tr('Gear'), L.cap, [['', tr('Everything')], ['adv', tr('Advanced at most')]]) + '</div>'
				+ '<label class="fp-tick" id="fpLbFw"><input type="checkbox" id="fpLbF"' + (L.ff ? ' checked' : '') + '> ' + esc(tr('Friendly fire: people\'s shots and blasts hurt their own side, and bringing one down costs {n} SU', {n: env.fine})) + '</label>' : '')
			+ '<div id="fpLbAsk" role="status"></div><div id="fpLbInfo"></div><div class="fp-cols" id="fpCols"></div>'
			+ '<label class="fp-tick"><input type="checkbox" id="fpLbN"' + (game.fs.hud.people ? '' : ' checked') + '> ' + esc(tr('Hide the other players\' names')) + '</label><p class="small" id="fpLbNote" role="status"></p></div>',
			[host ? [tr('Start'), start, true, 'fpLbStart'] : [tr('Ready'), ready, true, 'fpLbReady'], [tr('Fitting'), () => env.fitting(null), false, 'fpLbFit'], back]);
		$('ovBody').onchange = e => { const t = e.target; if (t.id == 'fpLbC') L.c = t.value; else if (t.id == 'fpLbD') L.diff = t.value; else if (t.id == 'fpLbG') L.cap = t.value; else if (t.id == 'fpLbF') L.ff = t.checked; else if (t.id == 'fpLbN') { game.fs.hud.people = !t.checked; env.save() } else return; L.sure = false; plan(); paint() };
		$('ovBody').onclick = e => { const b = e.target.closest('button'); if (!b || !PLAY.room) return; if (b.dataset.side) { PLAY.room.choose(b.dataset.side); L.sure = false; paint() }
			else if (b.dataset.out) drop(b); else if (b.dataset.trade) { L.note = ''; T.list(PLAY.room.list());   /* (the host's page shows who is there before it is told so) */ if (!T.ask(+b.dataset.trade) && T.why()) X.say(tr('You have too many trades that were cut off: meet those people again first.')) } else if (b.id == 'fpTrYes') T.accept(); else if (b.id == 'fpTrNope') { if (T.s && T.s.st == 'asked') T.decline(); else T.leave() } };
		if (host) plan(); else r.ready(false, env.claim());   /* (the gear as it is now: another battle has used some, or the fitting was changed) */
		L.out = null; paint(); $(host ? 'fpLbStart' : 'fpLbReady').focus() };
	/* (Part D6) a quick match's room */
	let beat = 0;
	function match() {
		const r = PLAY.room, host = r.role == 'host', leaveB = [tr('Leave'), leave, false, 'fpLbLeave']; L.out = null; L.note = '';
		if (r.role == 'quick' || r.phase == 'joining') { card('<h1 id="ovT">' + esc(tr('Quick match')) + '</h1><p class="small" id="fpLobby" role="status">' + esc(tr('Looking for a battle…')) + '</p>', [leaveB]); $('fpLbLeave').focus(); return }
		if (host && r.phase == 'lobby') { if (!L.q) { const c = L.q = env.quick(r.mode); if (!c) { env.closeRoom(); return X.together(tr('No war has a battle of that kind today: try another.')) } r.set({plan: Object.assign(env.plan(c), {diff: 'pilot'})}) } r.here() }
		card('<div id="fpLobby"><h1 id="ovT">' + esc(tr('Quick match')) + '</h1><p id="fpLbCount" role="timer"></p><div id="fpLbInfo"></div><div class="fp-cols" id="fpCols"></div>'
			+ '<label class="fp-tick"><input type="checkbox" id="fpLbN"' + (game.fs.hud.people ? '' : ' checked') + '> ' + esc(tr('Hide the other players\' names')) + '</label>'
			+ (r.room.chat ? '<label class="fp-tick"><input type="checkbox" id="fpLbChat" aria-describedby="fpLbChatT"' + (game.fs.chat.quick ? ' checked' : '') + '> ' + esc(tr('Typed chat in quick matches')) + '</label><p class="small" id="fpLbChatT">' + esc(tr('The others in a quick match may be strangers. With this on, those who have it on too read what you write there, under your mercenary\'s name, and you read what they write.')) + '</p>' : '') + '<p class="small" id="fpLbNote" role="status"></p></div>', [[tr('Fitting'), () => env.fitting(null), true, 'fpLbFit'], leaveB]);
		$('ovBody').onchange = e => { if (e.target.id == 'fpLbN') { game.fs.hud.people = !e.target.checked; env.save(); paint() } else if (e.target.id == 'fpLbChat') { game.fs.chat.quick = e.target.checked; env.save() } };
		$('ovBody').onclick = e => { const b = e.target.closest('button[data-out]'); if (b) drop(b) };
		if (!host) r.ready(true, env.claim());   /* (here, with the gear as it is now: in the next battle, or the one that is on) */
		paint(); clearInterval(beat); beat = setInterval(() => { if (PLAY.room && PLAY.room.quick && showing()) count(); else clearInterval(beat) }, 500); $('fpLbFit').focus() }
	function count() { const r = PLAY.room, p = $('fpLbCount'); if (!p) return; const s = r.starts == null || r.on == 'battle' ? null : Math.max(0, Math.ceil(r.starts - performance.now() / 1000)), t = s == null ? '' : s ? tr('The battle starts in {s} s, or as soon as sixteen people are here.', {s}) : tr('The battle is starting…'); if (p.textContent != t) p.textContent = t }
	/* the host's Remove, pressed twice */
	/* (Part D8) the pilots over the battle, by side; the host may remove one */
	const skies = (r, host) => ['A', 'B'].map(s => { const Q = r.flyers ? r.flyers().filter(q => q.side == s) : [], o = r.plan ? env.sideOf(r.plan, s) : null; return Q.length ? '<p class="small fp-sky" data-sky="' + s + '">' + esc(tr('Pilots in orbit for {p}:', {p: o ? tr(o.name).replace(/^The /, '') : tr(s == 'A' ? 'The first side' : 'The second side')})) + ' ' + Q.map(q => '<i>' + esc(called(q)) + '</i>' + (host ? ' <button data-out="' + q.id + '" aria-label="' + esc(tr('Remove') + ': ' + called(q)) + '">' + esc(L.out == String(q.id) ? tr('Remove: sure?') : tr('Remove')) + '</button>' : '')).join(' ') + '</p>' : '' }).join('');
	const drop = b => { if (L.out != b.dataset.out) { L.out = b.dataset.out; paint(); return } L.out = null; PLAY.room.remove(+b.dataset.out); paint() };
	/* what changes while it is shown; the host's choices are left alone under their hand */
	function paint() {
		const r = PLAY.room; if (!r || !$('fpCols')) return; if (r.quick) count(); const host = r.role == 'host', b = r.plan, list = r.list(), mine = list.find(p => p.id == me()), at = document.activeElement, key = at && at.dataset && (at.dataset.side ? '[data-side="' + at.dataset.side + '"]' : at.dataset.out ? '[data-out="' + at.dataset.out + '"]' : at.dataset.trade ? '[data-trade="' + at.dataset.trade + '"]' : null);
		const one = env.Rm.one(r.mode), top = env.Rm.places(r.mode), about = b ? env.about(b) : null, away = !host && r.on == 'battle', col = s => { const L1 = list.filter(p => p.side == s), o = b ? env.sideOf(b, s) : null, full = L1.length >= 8;
			if (one && s == 'B') return '<div data-col="B">' + (o ? '<b>' + env.imgOf(o, 16) + esc(tr(o.name).replace(/^The /, '')) + '</b>' : '') + '<span class="small">' + esc(tr(r.mode == 'bulwark' ? 'Six waves; the last brings a Hivewalker' : 'Bots only: everyone here defends the colony')) + '</span></div>';
			return '<div data-col="' + s + '"><b>' + (o ? env.imgOf(o, 16) + esc(tr(o.name).replace(/^The /, '')) : esc(tr(s == 'A' ? 'The first side' : 'The second side'))) + '</b>'
				+ L1.map((p, i) => '<span class="fp-pers' + (p.id == me() ? ' me' : '') + '"><i>' + esc(called(p)) + '</i><em>' + esc(away ? tr(p.in ? 'in the battle' : 'waiting for a place') : i >= top ? tr('waits for a place') : !p.id ? tr('host') : p.ready ? tr('ready') : tr('not ready')) + '</em>' + (host && p.id ? '<button data-out="' + p.id + '" aria-label="' + esc(tr('Remove') + ': ' + called(p)) + '">' + esc(L.out == String(p.id) ? tr('Remove: sure?') : tr('Remove')) + '</button>' : '') + (p.id !== me() && !r.quick && !(away && p.in) ? '<button data-trade="' + p.id + '" aria-label="' + esc(tr('Trade') + ': ' + called(p)) + '"' + (T.s ? ' disabled' : '') + '>' + esc(tr('Trade')) + '</button>' : '') + '</span>').join('')
				+ '<span class="small">' + esc(r.mode == 'bulwark' ? L1.length < top ? tr('and {n} of Core Security\'s soldiers', {n: Math.min(3, top - L1.length)}) : '' : L1.length < 8 ? tr('and {n} bots', {n: 8 - L1.length}) : '') + '</span>' + (mine && mine.side != s && !one && !away && !r.quick ? '<button class="fp-side" data-side="' + s + '"' + (full ? ' disabled' : '') + '>' + esc(tr('Fight on this side')) + '</button>' : '') + '</div>' };
		$('fpCols').innerHTML = col('A') + col('B'); 		const warn = b && mine && !r.quick ? env.warn(host ? chosen() : b, mine.side) : [];
		$('fpLbInfo').innerHTML = (about ? about.map(t => '<p class="small">' + esc(t) + '</p>').join('') : r.quick ? '' : '<p class="small">' + esc(host ? tr('There is no battle for a room on this port\'s board today: travel to another port, or wait a day.') : tr(away ? 'A battle is on.' : 'The host is choosing the battle.')) + '</p>')
			+ (host && !r.quick ? '' : '<p class="small">' + esc([tr('Bots: {d}', {d: env.diffLabel(b ? b.diff : 'pilot')}), tr(r.cap ? 'Gear: Advanced at most' : 'Gear: everything'), tr(r.ff ? 'Friendly fire: on' : 'Friendly fire: off')].join(' · ')) + '</p>') + (r.cap ? '<p class="small">' + esc(tr('A better item counts as Advanced here, and is not used up.')) + '</p>' : '') + (r.quick ? '<p class="small">' + esc(tr('Nobody chose their side here, so a quick match ends no tour and no retainer.')) + '</p>' : '') + skies(r, host) + (host && !r.quick && r.room.orbit && b && (r.mode == 'koth' || r.mode == 'dread') && !r.flyers().length ? '<p class="small" id="fpLbSky">' + esc(tr('Pilots of Rifthelm can hold the orbit over this battle, with the same code: Fly over a battle, in Rifthelm\'s menu.')) + '</p>' : '') + (list.length > top && one ? '<p class="small">' + esc(tr('This battle takes {n} people: whoever came last waits here, and comes in when a place is free.', {n: top})) + '</p>' : '') + warn.map(t => '<p class="fp-warn">' + esc(t) + '</p>').join('');
		if (key) { const q = $('fpLobby').querySelector(key); if (q) q.focus() }
		askBar(); { const f = $('fpLbFw'); if (f) f.hidden = one }   /* (a squad's battle has none: "Decided" item 3) */
		const st = $('fpLbStart'), rd = $('fpLbReady'); if (st) { st.disabled = !b; st.textContent = L.sure ? tr('Start: not everyone is ready. Sure?') : tr('Start') } if (rd) rd.textContent = mine && mine.ready ? tr('Not ready') : tr('Ready');
		$('fpLbNote').textContent = L.note ? L.note : r.quick ? host ? tr('Your game runs this battle for everyone in it: if you leave, it ends for them too.') : away ? tr('Joining the battle…') : r.starts == null ? tr('The host is not back in the room yet: the next battle starts a minute after they are. You can leave and look for another.') : '' : host ? list.length < 2 ? tr('You can start alone: friends may join while the battle is on.') : r.allReady() ? tr('Everyone is ready.') : '' : away ? tr(one && list.filter(p => p.in).length >= top ? 'The battle has all the people it takes: you go in as soon as a place is free.' : 'Joining the battle…') : mine && mine.ready ? tr('Waiting for the host to start.') : '' }
	function ready() { const r = PLAY.room, p = r && r.list().find(q => q.id == me()); if (!p) return; L.note = ''; r.ready(!p.ready, env.claim()) }
	function leave() { const r = PLAY.room, b = $('fpLbLeave'); if (r && r.role == 'host' && r.list().length > 1 && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = tr('Leave: the room closes for everyone?'); return } T.leave(); T.close(true); env.closeRoom(); if (PLAY.cut && env.cut(null)) return; X.together() }
	async function start() { const r = PLAY.room, c = chosen(); if (!r || !c) return; if (!r.allReady() && !L.sure) { L.sure = true; paint(); return } L.sure = false; L.note = ''; T.close(false); await env.start(r, c, L.diff) }
	/* ---------- (Part D9) a trade ---------- */
	/* what an offer holds, in words */
	const lines = o => Object.entries(o.items).map(([k, n]) => [k, n + ' × ' + env.refText(Gr.parseKey(k))]).concat(o.money ? [['money', env.money(o.money[0], o.money[1])]] : []), goods = X.goods = o => lines(o).map(l => l[1]).join(', ') || tr('nothing');
	const trading = () => !!$('fpTrade') && !$('ov').hidden, named = n => env.shown ? game.fs.hud.people ? env.shown(n) : tr('the other player') : n;
	const T = X.T = Tx.make({me, m: () => game.m, day: () => Math.floor(game.gal.day), now: () => performance.now() / 1000, send: (to, m) => { if (PLAY.room && PLAY.room.trade) PLAY.room.trade(to, m) }, keep: env.keep, refuse: id => { const p = PLAY.room && PLAY.room.list().find(q => q.id == id); return !p || env.blocked(p.name) },
		free: () => !!(PLAY.room && !PLAY.room.quick && PLAY.room.phase == 'lobby'), key: () => Array.from(root.crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join(''), on: traded });
	const ENDS = {no: '{n} does not want to trade now.', busy: '{n} is busy: try again in a while.', silent: '{n} did not answer.', end: '{n} left the trade: nothing changed hands.', gone: 'The trade ended: nothing changed hands.', save: 'Your save could not be written: nothing changed hands.'};
	function traded(w, a) {
		if (w == 'asked') { if (showing()) paint(); return }
		if (w == 'change') { if (trading()) { if (T.s) return deal(); return X.lobby() } if (showing()) { if (T.s && T.s.st == 'open') X.trade(); else paint() } return }
		if (w == 'over' && a.st == 'asked') { if (showing()) paint(); return }
		const n = named(a.name), said = w == 'done' ? tr('Traded with {n}: you gave {a}, and have {b}.', {n, a: goods(a.give), b: goods(a.get)}) : w == 'back' ? tr('The trade with {n} did not happen: {a} is yours again.', {n, a: goods(a.give)})
			: a.why == 'cut' ? tr(T.held().some(x => x.name == a.name) ? 'The line was cut as the trade was made. What you gave is held aside until you and {n} next meet in a room, or for thirty days.' : 'The line was cut before the trade was made: nothing changed hands.', {n}) : tr(ENDS[a.why] || ENDS.gone, {n});
		if (trading()) { X.lobby(); X.say(said) } else if (showing()) { X.say(said); if (w != 'over' && PLAY.room && PLAY.room.role == 'guest' && !PLAY.room.quick) { const p = PLAY.room.list().find(q => q.id == me()); PLAY.room.ready(!!(p && p.ready), env.claim()) } } else if (w != 'over') env.tellHome(said) }   /* (the gear has changed: the host is told) */
	/* somebody asks, or is asked */
	function askBar() { const b = $('fpLbAsk'), s = T.s; if (!b) return; const h = !s || (s.st != 'asked' && s.st != 'asking') ? '' : '<div class="fp-go"><b>' + esc(tr(s.st == 'asked' ? '{n} wants to trade with you.' : 'Asked {n} to trade: waiting for an answer.', {n: called(s)})) + '</b>' + (s.st == 'asked' ? '<button id="fpTrYes">' + esc(tr('Trade')) + '</button><button id="fpTrNope">' + esc(tr('Not now')) + '</button>' : '<button id="fpTrNope">' + esc(tr('Never mind')) + '</button>') + '</div>'; if (b.dataset.h != h) { b.dataset.h = h; b.innerHTML = h } }
	let watch = 0;
	const stockOf = () => Object.entries(game.m.stock).filter(([k, n]) => n > 0).map(([k, n]) => ({k, n, r: Gr.parseKey(k)})).filter(x => x.r).sort((a, b) => Gr.TIER_IDS.indexOf(b.r.tier) - Gr.TIER_IDS.indexOf(a.r.tier) || (a.k < b.k ? -1 : 1)), coins = () => Object.keys(game.m.wallet).filter(c => Tx.coin(c) && game.m.wallet[c] >= 1);
	X.trade = () => { const s = T.s, r = PLAY.room; if (!s || !r) return X.lobby(); if (r.role == 'guest') r.ready(false, env.claim()); const n = called(s), C = coins();
		card('<div id="fpTrade"><h1 id="ovT">' + esc(tr('A trade with {n}', {n})) + '</h1><p class="small">' + esc(tr('Each of you says what you give. When both agree, it changes hands at once; before that, nothing does. Whoever changes their offer has to be agreed with again.')) + '</p>'
			+ '<div class="fp-cols"><div data-col="mine"><b>' + esc(tr('You give')) + '</b><div id="fpTrMine"></div></div><div data-col="theirs"><b>' + esc(tr('You get')) + '</b><div id="fpTrTheirs"></div></div></div>'
			+ '<div class="fp-ex" id="fpTrAdd"><label>' + esc(tr('Item')) + '<select id="fpTrK"></select></label><label>' + esc(tr('Copies')) + '<input id="fpTrN" type="number" min="1" step="1" value="1" inputmode="numeric"></label><button id="fpTrPut">' + esc(tr('Offer it')) + '</button></div>'
			+ (C.length ? '<div class="fp-ex"><label>' + esc(tr('Money')) + '<input id="fpTrM" type="number" min="0" step="1" value="0" inputmode="numeric"></label><label>' + esc(tr('Currency')) + '<select id="fpTrC">' + C.map(c => '<option value="' + esc(c) + '">' + esc(env.money(c, Math.floor(game.m.wallet[c]))) + '</option>').join('') + '</select></label><button id="fpTrPay">' + esc(tr('Offer this money')) + '</button></div>' : '')
			+ '<p id="fpTrSay" role="status"></p></div>', [[tr('Agree'), () => { if (T.s) T.agree(!T.s.mine.ok) }, true, 'fpTrOk'], [tr('Leave the trade'), () => { if (T.leave()) { X.lobby(); X.say(tr('You left the trade: nothing changed hands.')) } }, false, 'fpTrNo']]);
		$('ovBody').onchange = null; $('ovBody').onclick = e => { const b = e.target.closest('button'), s = T.s; if (!b || !s) return; const q = JSON.parse(JSON.stringify(s.mine.off));
			if (b.dataset.un) { if (b.dataset.un == 'money') q.money = null; else delete q.items[b.dataset.un]; mind(T.offer(q)) }
			else if (b.id == 'fpTrPut') { const k = $('fpTrK').value, n = Math.floor(+$('fpTrN').value), all = (q.items[k] || 0) + n; if (!k) return; if (!(n >= 1) || all > (game.m.stock[k] || 0)) return mind(false); if (!q.items[k] && Object.keys(q.items).length >= Tx.K.lines) return mind(false, tr('An offer holds {n} kinds of item at most.', {n: Tx.K.lines})); q.items[k] = all; mind(T.offer(q)) }
			else if (b.id == 'fpTrPay') { const n = Math.floor(+$('fpTrM').value), c = $('fpTrC').value; if (!(n >= 0) || n > Math.floor(game.m.wallet[c] || 0)) return mind(false); q.money = n ? [c, n] : null; mind(T.offer(q)) } };
		L.bad = ''; deal(); clearInterval(watch); watch = setInterval(() => { if (trading() && T.s) status(); else clearInterval(watch) }, 300); ($('fpTrK').options.length ? $('fpTrK') : $('fpTrNo')).focus() };
	const mind = (ok, t) => { L.bad = ok ? '' : t || tr('You do not have that many.'); status() };
	/* the two offers, as they stand */
	function deal() { const s = T.s, at = document.activeElement, key = at && at.dataset ? at.dataset.un : null, shut = s.st != 'open', set = (id, h) => { const b = $(id); if (b.dataset.h != h) { b.dataset.h = h; b.innerHTML = h } }, none = '<span class="small">' + esc(tr('Nothing yet')) + '</span>';
		set('fpTrMine', lines(s.mine.off).map(([k, t]) => '<span class="fp-pers"><i>' + esc(t) + '</i><button data-un="' + esc(k) + '" aria-label="' + esc(tr('Take back') + ': ' + t) + '"' + (shut ? ' disabled' : '') + '>' + esc(tr('Take back')) + '</button></span>').join('') || none); set('fpTrTheirs', lines(s.their.off).map(([, t]) => '<span class="fp-pers"><i>' + esc(t) + '</i></span>').join('') || none);
		const K = $('fpTrK'), was = K.value, h = stockOf().map(x => [x, x.n - (s.mine.off.items[x.k] || 0)]).filter(x => x[1] > 0).map(([x, n]) => '<option value="' + esc(x.k) + '">' + esc(env.refText(x.r) + ' × ' + n) + '</option>').join(''); if (K.dataset.h != h) { K.dataset.h = h; K.innerHTML = h; if ([...K.options].some(o => o.value == was)) K.value = was } $('fpTrAdd').hidden = !K.options.length;
		for (const id of ['fpTrPut', 'fpTrPay', 'fpTrNo']) if ($(id)) $(id).disabled = shut; if (key) { const b = $('fpTrMine').querySelector('[data-un="' + CSS.escape(key) + '"]'); (b || $('fpTrOk')).focus() } status() }
	function status() { const s = T.s, p = $('fpTrSay'); if (!s || !p) return; const n = called(s), stop = T.stop(), theirs = s.their.ok && s.their.seen == s.mine.n, E = Tx.empty, busy = s.st == 'settling';
		const t = L.bad || (busy ? tr('Making the trade…') : [stop == 'wait' ? tr('{n} changed their offer: look at it again.', {n}) : stop == 'full' ? tr('You can\'t keep more copies of that.') : s.mine.ok ? tr('You agree. Waiting for {n}.', {n}) : theirs ? tr('{n} agrees to this.', {n}) : '', stop == 'empty' ? tr('Nothing is offered yet.') : E(s.their.off) ? tr('As it stands, you get nothing.') : E(s.mine.off) ? tr('As it stands, you give nothing.') : ''].filter(Boolean).join(' '));
		if (p.textContent != t) p.textContent = t; const ok = $('fpTrOk'), l = tr(s.mine.ok && !busy ? 'Don\'t agree after all' : 'Agree'); if (ok.textContent != l) ok.textContent = l; ok.disabled = busy || (!s.mine.ok && !!stop) }
	X.say = t => { L.note = t; if (showing()) paint() };
	return X }
const RiftFpLobby = {make};
root.RiftFpLobby = RiftFpLobby;
})(window);
