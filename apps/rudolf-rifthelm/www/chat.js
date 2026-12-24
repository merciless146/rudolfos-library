/* ===== Rifthelm and Flashpoint: chat, without its screens (0.9.107) =====
   docs/plan-flashpoint-stage-d.md Part D11. One module for both games: the channels, the last lines, who is muted or
   blocked, and the profanity filter. No page and no network here: net.js carries the lines (S.say, 'chat'), the screens draw them.
   - A line is text and nothing else: clean() takes out what could draw over a neighbour or turn the writing round, and a
     page must put it in as textContent. No link is ever made of one.
   - book(o): the lines of one room. hear() takes one from net.js; lines() and recent() give what this player should see, with
     the filter as it is set now, so ticking the box changes what is on the screen already. The filter changes nothing for others.
   - Mute is a seat's, until its player leaves. Block is a name's, kept by the game in the player's settings: names are all
     that one game knows of another's player, so somebody who takes a new name is not known again.
   - filter(text, language): hides the words of chatwords.js, whole words only, through the usual disguises: digits and signs
     for letters, dots or spaces between them, letters repeated, a star in a letter's place, letters of another alphabet that
     look the same. Every language's list is used, whichever the player reads, but for words that are ordinary in another.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const W = isNode ? require('./chatwords.js') : root.RiftChatWords;
/* characters a line and a name; seconds between one's own lines; seconds a line stays over the HUD; lines kept */
const CHAT = {chars: 200, name: 24, every: 1, shown: 9, kept: 100, blocked: 200};
/* the channels of each kind of room: 'room' is the star system (Rifthelm) or the battle (Flashpoint) */
const CHANNELS = {duel: ['room'], wing: ['room', 'team'], battle: ['room', 'team']};

/* ---------- text ---------- */
/* one line: control characters and line ends are spaces; marks that turn the writing's direction, and unseen ones but the two that
   join letters, are gone; at most three marks on a letter; spaces together are one */
function clean(s, max) {
	s = String(s == null ? '' : s).replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, x => x.length == 2 ? x : '').normalize('NFC')
		.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ').replace(/(?![\u200c\u200d])[\p{Cf}\p{Co}]/gu, '').replace(/(\p{M}{3})\p{M}+/gu, '$1').replace(/\s+/gu, ' ').trim();
	const a = [...s]; return a.length > (max || CHAT.chars) ? a.slice(0, max || CHAT.chars).join('').trim() : s;
}
const cleanName = n => clean(n, CHAT.name);
/* a name as it is compared */
const nameKey = n => cleanName(n).normalize('NFKC').toLowerCase().replace(/[\s\p{Cf}]/gu, '');

/* ---------- the filter ---------- */
const LEET = {a: '@4', b: '8', e: '3€', g: '9', i: '1!|¡', l: '1|', o: '0', s: '5$', t: '7+', z: '2'};
/* letters of the Cyrillic and Latin alphabets that look alike */
const ALIKE = {a: 'а', c: 'с', e: 'е', o: 'о', p: 'р', x: 'х', y: 'у', k: 'к', i: 'і', s: 'ѕ', j: 'ј'};
for (const k of Object.keys(ALIKE)) ALIKE[ALIKE[k]] = k;
const SEP = '.-_*~,·', DIGIT = /[0-9]/, LETTER = /[\p{L}\p{N}]/u;
const script = c => c == null ? '' : /[\p{Script=Latin}\p{Script=Cyrillic}]/u.test(c) ? 'l' : /[\p{Script=Han}]/u.test(c) ? 'h' : /[\p{Script=Katakana}ー]/u.test(c) ? 'k' : /\p{Script=Hiragana}/u.test(c) ? 'r' : /\p{Script=Hangul}/u.test(c) ? 'g' : DIGIT.test(c) ? 'd' : '';
/* a text as the units matched: c, the letter without case or accents; r, as written in small letters; at, where in the text (in
   characters); up, a capital */
function units(chars) {
	const U = [];
	chars.forEach((ch, at) => {
		if (/[\p{M}\p{Cf}]/u.test(ch) && !/[ﾞﾟ]/.test(ch)) return;
		const low = ch.toLowerCase(), r = low.normalize('NFC');
		let c = low == 'ß' ? 'ss' : low == 'æ' ? 'ae' : low == 'œ' ? 'oe' : low.normalize('NFKC'); if ([...c].some(x => script(x) == 'l')) c = c.normalize('NFKD').replace(/\p{M}/gu, '');
		for (const x of c) U.push({c: x, r, at, up: ch != low, s: script(x)});
	});
	return U;
}
/* the lists read once: each entry's letters, whether its start and end are open, its language if only that one's players are to have it */
let ENTRIES = null, PLAIN = null, STRETCH = null;
function read() {
	if (ENTRIES) return; const list = [];
	for (const lang in W.WORDS) for (let w of W.WORDS[lang].split(/\s+/)) {
		if (!w) continue; const only = w[0] == '~' ? lang : null, exact = w[0] == '='; if (only || exact) w = w.slice(1);
		const pre = w[0] == '*', post = w.endsWith('*'); w = w.slice(pre ? 1 : 0, post ? -1 : undefined);
		const U = units([...w.normalize('NFC')].filter(c => c != '-')); if (U.length) list.push({w: U.map(u => u.c), raw: exact ? U.map(u => u.r) : null, only, pre, post, s: U[0].s, e: U[U.length - 1].s});
	}
	PLAIN = new Set(); STRETCH = [];
	for (const w of W.ORDINARY.split(/\s+/)) if (w) { if (script([...w][0]) == 'l') PLAIN.add(w); else STRETCH.push([...w.replace(/\*$/, '')].map(c => c.normalize('NFKC')).join('')) }
	ENTRIES = list;
}
const same = (u, c) => u.c === c || (LEET[c] || '').includes(u.c) || ALIKE[c] === u.c;
/* may a word begin after p (the unit before) at u, or end before n? By the kind of writing: see chatwords.js */
const starts = (s, p, u) => !p || (s == 'l' ? p.s != 'l' || (u.up && !p.up) : s == 'g' ? p.s != 'g' && p.s != 'd' : s == 'k' ? p.s != 'k' : s == 'r' ? p.s != 'r' && p.s != 'h' : true);
const ends = (s, l, n) => !n || (s == 'l' ? n.s != 'l' || (n.up && !l.up) : s == 'g' ? n.s != 'g' : s == 'k' ? n.s != 'k' : true);
/* the entry E from unit i on: the unit after its last, or -1. free: anywhere in a word spelled out with spaces */
function match(U, i, E, free) {
	const m = E.w.length, seen = new Set(), latin = E.s == 'l';
	const go = (j, k, sep) => {
		const key = (j * 64 + k) * 4 + sep; if (seen.has(key)) return -1; seen.add(key);
		if (k == m) return E.post || free || ends(E.e, U[j - 1], U[j]) ? (count(j) ? j : -1) : -1;
		const u = U[j]; if (!u) return -1; let r = -1;
		if (E.raw ? u.r === E.raw[k] : same(u, E.w[k])) {
			r = go(j + 1, k + 1, 0); if (r >= 0) return r;
			/* the letter repeated: three or more, or two where that makes no ordinary word (bitte is not bite) */
			let a = j, b = j; while (a > i && U[a - 1].c === u.c) a--; while (U[b + 1] && U[b + 1].c === u.c) b++;
			if (b > j && (b - a >= 2 || (m >= 4 && !E.only))) for (let e = b + 1; e > j + 1 && r < 0; e--) r = go(e, k + 1, 0);
			if (r >= 0) return r;
		}
		if (k && k < m - 1 && latin && u.c == '*') { r = go(j + 1, k + 1, 0); if (r >= 0) return r }
		if (k && sep < 2 && (SEP.includes(u.c) || (!latin && u.c == ' '))) r = go(j + 1, k, sep + 1);
		return r;
	};
	/* enough of it written in letters: a55 and F4G are names of things, and a row of stars is nothing */
	const count = j => { if (!latin) return true; let l = 0, d = 0, w = 0, p = 0, at = i, one = false; for (let x = i; x < j; x++) U[x].s == 'l' ? l++ : U[x].s == 'd' ? d++ : U[x].c == '*' && w++;
		/* parted by dots or dashes: at every letter, or into pieces of two letters or more (s.hits is a full stop left without its space) */
		for (let x = i; x <= j; x++) if (x == j || (U[x].c != '*' && SEP.includes(U[x].c))) { if (x > at) { p++; if (x - at < 2) one = true } at = x + 1 }
		if (p > 1 && one && p < l + d + w) return false;
		return l > 0 && (m > 3 ? d <= l : !d) && (w <= l || l >= m) };
	return go(i, 0, 0);
}
/* which characters of a text to hide */
function marks(chars, lang) {
	read(); const hide = new Set(), U = units(chars), text = U.map(u => u.c).join('');
	const plain = (a, b) => {   /* an ordinary word after all? */
		if (U[a].s == 'l') { while (a > 0 && (U[a - 1].s == 'l' || U[a - 1].c == '-')) a--; while (U[b] && (U[b].s == 'l' || U[b].c == '-')) b++; return PLAIN.has(chars.slice(U[a].at, U[b - 1].at + 1).join('').toLowerCase()) }
		return STRETCH.some(w => { for (let x = text.indexOf(w); x >= 0; x = text.indexOf(w, x + 1)) if (x < b && x + w.length > a) return true; return false });
	};
	const look = (V, free, skip) => { for (const E of ENTRIES) { if (E.only && E.only != lang) continue;
		for (let i = 0; i < V.length; i++) { if (!same(V[i], E.w[0])) continue; const any = E.pre || E.s == 'h' || (free && E.w.length > 3); if (!any && !starts(E.s, V[i - 1], V[i])) continue;
			let j = match(V, i, E, free && E.w.length > 3); if (j < 0 || (skip && skip(i, j))) continue;
			let a = i; if (!free && E.s == 'l') { if (E.pre) while (a > 0 && V[a - 1].s == 'l') a--; if (E.post) while (V[j] && V[j].s == 'l') j++ }
			for (let x = a; x < j; x++) hide.add(V[x].at) } } };
	look(U, false, plain);
	/* spelled out: three letters or more, each alone between spaces */
	for (let i = 0; i < U.length;) {
		const run = []; let j = i, n = 0;
		while (j < U.length && U[j].c != ' ') { let e = j; while (U[e] && U[e].c != ' ') e++; const t = U.slice(j, e); if (t.some(u => u.c !== t[0].c) || !(LETTER.test(t[0].c) || same(t[0], 'a') || same(t[0], 's') || same(t[0], 'i'))) break; run.push(...t); n++; j = e; while (U[j] && U[j].c == ' ') j++ }
		if (n >= 3 && run.some(u => u.s == 'l')) look(run, true);
		if (j == i || n) { while (j < U.length && U[j].c != ' ') j++; while (j < U.length && U[j].c == ' ') j++ }
		i = j;
	}
	return hide;
}
/* the text with those words as stars, a star for each character */
function filter(text, lang) {
	const chars = [...String(text)], hide = marks(chars, lang); if (!hide.size) return String(text);
	return chars.map((c, i) => hide.has(i) || (hide.has(i - 1) && /[\p{M}\p{Cf}]/u.test(c)) ? (hide.has(i) ? '*' : '') : c).join('');
}

/* ---------- a room's lines ---------- */
/* o: {kind: 'duel' | 'wing' | 'battle', lang(), filtering() (the Settings' checkbox), blocked (names, from the settings), save(names), now()} */
function book(o) {
	const now = o.now || (() => Date.now() / 1000), names = new Map(), muted = new Set(), blocked = new Map(), L = []; let n = 0, last = -1e9;
	/* (kept once worked out: the HUD asks again at every frame) */
	const done = new Map(), say = s => { if (o.filtering && !o.filtering()) return s; const g = o.lang ? o.lang() : 'en', k = g + ' ' + s; if (!done.has(k)) { if (done.size > 300) done.clear(); done.set(k, filter(s, g)) } return done.get(k) };
	for (const b of Array.isArray(o.blocked) ? o.blocked.slice(-CHAT.blocked) : []) { const k = typeof b == 'string' && nameKey(b); if (k) blocked.set(k, cleanName(b)) }
	const B = {channels: (CHANNELS[o.kind] || CHANNELS.duel).slice(), channel: 'room', me: null};
	const keep = () => { if (o.save) o.save([...blocked.values()]) };
	B.pick = ch => { if (B.channels.includes(ch)) B.channel = ch; return B.channel };
	B.next = () => B.pick(B.channels[(B.channels.indexOf(B.channel) + 1) % B.channels.length]);
	/* who sits where: the host's word, through the game */
	B.sit = (seat, name) => { names.set(seat, cleanName(name)) };
	B.left = seat => { names.delete(seat); muted.delete(seat) };
	const raw = seat => names.get(seat) || '';
	B.name = seat => say(raw(seat));
	B.isBlocked = seat => blocked.has(nameKey(raw(seat)));
	B.isMuted = seat => seat !== B.me && (muted.has(seat) || B.isBlocked(seat));
	B.mute = (seat, on) => { if (seat === B.me) return; if (on) muted.add(seat); else muted.delete(seat) };
	B.block = (seat, on) => { const k = nameKey(raw(seat)); if (seat === B.me || !k) return false; if (on) { blocked.delete(k); blocked.set(k, raw(seat)); while (blocked.size > CHAT.blocked) blocked.delete(blocked.keys().next().value) } else blocked.delete(k); keep(); return true };
	B.unblock = name => { if (blocked.delete(nameKey(name))) keep() };
	B.blocked = () => [...blocked.values()];
	/* a line heard: kept as it came, with the writer's name then; nothing from one who is muted */
	B.hear = m => { if (!m || !B.channels.includes(m.ch) || typeof m.s != 'string' || B.isMuted(m.f)) return null; const s = clean(m.s); if (!s) return null;
		const l = {n: ++n, at: now(), ch: m.ch, f: m.f, who: raw(m.f), s, mine: m.f === B.me}; L.push(l); if (L.length > CHAT.kept) L.shift(); return l };
	const show = l => ({n: l.n, at: l.at, ch: l.ch, f: l.f, mine: l.mine, who: say(l.who), s: say(l.s)});
	const seen = l => l.mine || !(blocked.has(nameKey(l.who)) || (muted.has(l.f) && l.who === raw(l.f)));
	B.lines = () => L.filter(seen).map(show);
	B.recent = max => { const t = now(); return L.filter(l => t - l.at < CHAT.shown && seen(l)).slice(-(max || 6)).map(show) };
	/* what was typed: {ch, s} to send, {no: 'fast'} too soon after the last (the page keeps the line), or null for nothing */
	B.write = text => { const s = clean(text); if (!s) return null; const t = now(); if (t - last < CHAT.every) return {no: 'fast'}; last = t; return {ch: B.channel, s} };
	return B;
}
const RiftChat = {CHAT, CHANNELS, clean, cleanName, nameKey, filter, book};
if (isNode) module.exports = RiftChat; else root.RiftChat = RiftChat;
})(typeof window != 'undefined' ? window : globalThis);
