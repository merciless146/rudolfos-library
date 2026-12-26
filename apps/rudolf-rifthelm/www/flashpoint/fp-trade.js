/* ===== Rifthelm: Flashpoint: a trade between two people in a room (docs/plan-flashpoint-stage-d.md Part D9) =====
   Two mercenaries in one lobby each offer items above Standard and money in one of the powers' currencies; both agree to the same two
   offers; each game then changes its own save, and only as its own screen showed. Nothing is stored anywhere but in the two saves.
   Everything goes by way of the host's game (fp-room.js), which passes on only what clean() makes of it.
   - What is said: 'ask', 'no', 'busy', 'end'; 'st', one's whole side of the trade as it stands {n (which offer this is), off, seen (which of
     the other's), ok}, said again every 2 s, so that a message lost does no harm. An offer changed undoes both agreements, and the
     other can agree to it only WAIT s later.
   - The change itself, in two steps, each written to the save before the next word is said. Of the two, the one with the lower number in
     the room decides (C), the other prepares (P):
       C writes 'open', says 'go'; P takes what it gives out of its stock and wallet, writes it as 'held', says 'ready'; C changes its
       save and writes 'done', says 'done'; P takes what it gets, drops the record, says 'ack'; C drops its own.
     Broken off before 'ready' is heard: nothing has changed for C, and it will say 'undone', whenever it is asked. Broken off after: P holds
     its goods aside and asks whoever it meets in a room, by the trade's number (random, told to nobody else), until C says which.
     Not met again in HOLD days of the game: P's goods come back to it.
   - The honest limit: saves are players' own. A changed game can promise what it does not have, or not give what it says it gave; the
     other still gets what their screen showed, and loses no more than they agreed to.
   A mercenary keeps the records in m.trades (merc.js): {id, st: 'held' | 'open' | 'done' | 'undone', day, and, held, name, give, get}.
   Pure (no page, no clock of its own), for node and the page. Times in seconds. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const G = isNode ? require('./fp-gear.js') : root.RiftFpGear, F = isNode ? require('../factions.js') : root.RiftFactions;
const K = {lines: 8, max: 9999 /* copies of one item (fp-market.js) */, money: 1e9, WAIT: 2, SAY: 0.25, AGAIN: 2, ask: 30 /* how long a question stands */, deaf: 20 /* after a no */, GIVE: 12 /* C waits for 'ready', P for 'done' */, REASK: 20, held: 10, kept: 40, HOLD: 30 /* days */};
const obj = o => !!o && typeof o == 'object' && !Array.isArray(o), int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, ID = /^[0-9a-f]{16}$/, WORDS = ['ask', 'no', 'busy', 'end'], IDS = ['ready', 'done', 'undone', 'ack'];
let CODES = null; const coin = c => (CODES || (CODES = new Set(F.majors().map(m => m.currency.code)))).has(c);
const none = () => ({items: {}, money: null}), empty = o => !Object.keys(o.items).length && !o.money;
/* an offer as another computer sent it, or a save: items the game knows, whole copies, one sum of money; what is not so is left out */
function offer(raw) { const o = none(); if (!obj(raw)) return o; let n = 0;
	if (obj(raw.items)) for (const k of Object.keys(raw.items).slice(0, 40)) { const r = G.parseKey(k); if (!r || r.tier == 'std' || G.key(r) !== k || !int(raw.items[k], 1, K.max) || n >= K.lines) continue; o.items[k] = raw.items[k]; n++ }
	if (Array.isArray(raw.money) && coin(raw.money[0]) && int(raw.money[1], 1, K.money)) o.money = [raw.money[0], raw.money[1]];
	return o }
/* a message as another computer sent it: plain values of the kinds above, or null */
function clean(m) { if (!obj(m)) return null; if (WORDS.includes(m.a)) return {a: m.a};
	if (m.a == 'st') return int(m.n, 0, 1e6) && int(m.seen, 0, 1e6) ? {a: 'st', n: m.n, off: offer(m.off), seen: m.seen, ok: m.ok === true} : null;
	if (m.a == 'go') return typeof m.id == 'string' && ID.test(m.id) && int(m.n, 0, 1e6) && int(m.seen, 0, 1e6) ? {a: 'go', id: m.id, n: m.n, seen: m.seen} : null;
	if (IDS.includes(m.a)) { const L = Array.isArray(m.ids) ? m.ids.slice(0, K.held).filter(x => typeof x == 'string' && ID.test(x)) : []; return L.length ? {a: m.a, ids: L} : null }
	return null }
const settles = m => IDS.includes(m.a);
/* the records from a save */
function records(raw) { const out = [], seen = new Set(); for (const x of Array.isArray(raw) ? raw.slice(-(K.kept + K.held)) : []) { if (!obj(x) || typeof x.id != 'string' || !ID.test(x.id) || seen.has(x.id) || !['held', 'open', 'done', 'undone'].includes(x.st) || typeof x.day != 'number' || !isFinite(x.day)) continue; seen.add(x.id);
	out.push(x.st == 'held' ? {id: x.id, st: 'held', day: Math.floor(x.day), name: typeof x.name == 'string' ? x.name.replace(/[<>]/g, '').slice(0, 24) : '', give: offer(x.give), get: offer(x.get)} : {id: x.id, st: x.st, day: Math.floor(x.day)}) } return out }

/* ---------- a mercenary's goods ---------- */
const has = (m, o) => Object.entries(o.items).every(([k, n]) => (m.stock[k] || 0) >= n) && (!o.money || (m.wallet[o.money[0]] || 0) >= o.money[1]);
/* room for what comes, once what goes is gone */
const room = (m, o, give) => Object.entries(o.items).every(([k, n]) => (m.stock[k] || 0) - (give && give.items[k] || 0) + n <= K.max);
function take(m, o) { for (const [k, n] of Object.entries(o.items)) { const q = (m.stock[k] || 0) - n; if (q > 0) m.stock[k] = q; else delete m.stock[k] } if (o.money) m.wallet[o.money[0]] = Math.max(0, (m.wallet[o.money[0]] || 0) - o.money[1]) }
function put(m, o) { for (const [k, n] of Object.entries(o.items)) m.stock[k] = Math.min(K.max, (m.stock[k] || 0) + n); if (o.money) m.wallet[o.money[0]] = (m.wallet[o.money[0]] || 0) + o.money[1] }
/* what was held aside too long comes back: the records it was, to tell of */
function expire(m, day) { const L = (m.trades || []).filter(x => x.st == 'held' && day >= x.day + K.HOLD); for (const x of L) put(m, x.give); if (L.length) m.trades = m.trades.filter(x => !L.includes(x)); return L }

const heldBy = m => (m.trades || []).filter(x => x.st == 'held');

/* ---------- one player's side of it ---------- */
/* o: {me() (one's number in the room, or null), m() (the mercenary), day(), send(to, message), keep() (the mercenary written to the save: a
   promise), free() (whether a trade may begin now), refuse(id) (a name blocked), now(), key() (a number for a trade), on(what, a)}
   on: 'asked' (somebody wants to trade), 'change', 'over' (why: 'no', 'busy', 'silent', 'end', 'gone', 'cut', 'full', 'save'), 'done' ({give, get, name, late}), 'back'
   ({give, name}: a held trade undone) */
function make(o) {
	const T = {s: null}, deaf = new Map(), asked = new Map(), tell = (w, a) => { if (o.on) o.on(w, a) }; let list = [], chain = Promise.resolve(), working = 0;
	const recs = () => o.m().trades || (o.m().trades = []), rec = id => recs().find(x => x.id == id) || null, drop = id => { o.m().trades = recs().filter(x => x.id != id) }, held = () => heldBy(o.m());
	const add = x => { const L = recs(); L.push(x); while (L.filter(q => q.st != 'held').length > K.kept) L.splice(L.findIndex(q => q.st != 'held'), 1) };
	/* one after the other, so that each step stands on a save already written */
	const then = f => { working++; const p = chain.then(f).catch(e => { console.error(e) }).then(() => { working-- }); chain = p; return p };
	const fresh = (id, st) => ({id, st, name: (list.find(p => p.id == id) || {}).name || '?', at: o.now(), said: -9, dirty: true, mine: {n: 0, off: none(), ok: false}, their: {n: 0, off: none(), ok: false, seen: -1, at: o.now()}});
	const over = (why, quiet) => { const s = T.s; T.s = null; if (s && !quiet) tell('over', {why, name: s.name, st: s.st}) };
	const say = () => { const s = T.s; s.dirty = false; s.said = o.now(); o.send(s.id, {a: 'st', n: s.mine.n, off: s.mine.off, seen: s.their.n, ok: s.mine.ok}) };
	const agreed = s => s.mine.ok && s.their.ok && s.their.seen == s.mine.n;
	T.held = held; T.idle = () => chain;
	/* whether a trade may be asked for or agreed to: '' or why not */
	T.why = () => held().length >= K.held ? 'held' : '';
	T.ask = id => { if (T.s || !o.free() || id === o.me() || !list.some(p => p.id == id) || T.why()) return false; T.s = fresh(id, 'asking'); deaf.delete(id); T.s.said = o.now(); o.send(id, {a: 'ask'}); tell('change'); return true };
	const open = s => { s.st = 'open'; s.their.at = o.now(); say(); tell('change') };
	T.accept = () => { if (!T.s || T.s.st != 'asked' || !o.free()) return false; open(T.s); return true };
	T.decline = () => { const s = T.s; if (!s || s.st != 'asked') return; deaf.set(s.id, o.now() + K.deaf); o.send(s.id, {a: 'no'}); over('', true); tell('change') };
	/* one's own offer; false: not one that can be made */
	T.offer = q => { const s = T.s; if (!s || s.st != 'open') return false; q = offer(q); if (!has(o.m(), q)) return false; if (JSON.stringify(q) == JSON.stringify(s.mine.off)) return true; s.mine = {n: s.mine.n + 1, off: q, ok: false}; s.dirty = true; tell('change'); return true };
	/* what keeps one from agreeing: '' when nothing does */
	T.stop = () => { const s = T.s; if (!s || s.st != 'open') return 'shut'; if (empty(s.mine.off) && empty(s.their.off)) return 'empty'; if (!has(o.m(), s.mine.off)) return 'short'; if (!room(o.m(), s.their.off, s.mine.off)) return 'full'; return o.now() - s.their.at < K.WAIT && s.their.n > 0 ? 'wait' : '' };
	T.agree = on => { const s = T.s; if (!s || s.st != 'open' || (on && T.stop())) return false; s.mine.ok = !!on; s.dirty = true; tell('change'); if (on) begin(); return true };
	/* leaving it: not while the change is being made */
	T.leave = () => { const s = T.s; if (!s || s.st == 'settling') return false; o.send(s.id, {a: 'end'}); over('', true); tell('change'); return true };
	/* (a battle begins, or the room is gone) */
	T.close = gone => { if (T.s && (gone || T.s.st != 'settling')) { if (!gone) o.send(T.s.id, {a: 'end'}); over(T.s.st == 'settling' ? 'cut' : 'gone') } if (gone) { list = []; asked.clear(); deaf.clear() } };
	/* C: both have agreed to the same two offers */
	function begin() { const s = T.s; if (!s || s.st != 'open' || !agreed(s) || !(o.me() < s.id)) return; s.st = 'settling'; s.at = o.now(); s.tid = o.key(); tell('change');
		then(async () => { if (T.s !== s) return; const x = {id: s.tid, st: 'open', day: o.day()}; add(x); try { await o.keep() } catch (e) { drop(x.id); if (T.s === s) { o.send(s.id, {a: 'end'}); over('save') } return } if (T.s === s && s.tid == x.id && s.st == 'settling') { s.going = true; go(s) } }) }
	const go = s => { s.said = o.now(); o.send(s.id, {a: 'go', id: s.tid, n: s.mine.n, seen: s.their.n}) };
	/* P: what is given is put aside, and said to be ('go' is C's own agreement to those two offers: it may come before the 'st' that says so) */
	function prepare(m) { const s = T.s; if (s.st == 'settling') { if (s.tid == m.id && s.going) ready(s); return } if (s.st != 'open' || !s.mine.ok || m.n !== s.their.n || m.seen !== s.mine.n || rec(m.id) || !(s.id < o.me()) || !has(o.m(), s.mine.off) || T.why()) { s.mine.ok = false; say(); tell('change'); return }
		s.st = 'settling'; s.at = o.now(); s.tid = m.id; tell('change'); const give = s.mine.off, get = s.their.off;
		then(async () => { const x = {id: m.id, st: 'held', day: o.day(), name: s.name, give, get}; take(o.m(), give); add(x); try { await o.keep() } catch (e) { put(o.m(), give); drop(x.id); if (T.s === s) { o.send(s.id, {a: 'end'}); over('save') } return } s.going = true; if (T.s === s) ready(s) }) }
	const ready = s => { s.said = o.now(); o.send(s.id, {a: 'ready', ids: [s.tid]}) };
	/* C: the other has put its goods aside. Asked of a trade that is over, the same answer as was given, or would have been */
	function answer(from, id) { then(async () => { const x = rec(id), s = T.s; if (!x || x.st == 'held') return;
		if (x.st == 'open') { const live = s && s.st == 'settling' && s.tid == id && s.id == from && has(o.m(), s.mine.off) ? s : null;
			if (live) { take(o.m(), live.mine.off); put(o.m(), live.their.off); x.st = 'done'; try { await o.keep() } catch (e) { take(o.m(), live.their.off); put(o.m(), live.mine.off); x.st = 'undone'; if (T.s === live) over('save') } if (x.st == 'done') { if (T.s === live) T.s = null; o.send(from, {a: 'done', ids: [id]}); tell('done', {give: live.mine.off, get: live.their.off, name: live.name}); return } }
			else { x.st = 'undone'; try { await o.keep() } catch (e) { x.st = 'open'; return } if (s && s.tid == id && T.s === s) over('end') } }
		o.send(from, {a: x.st, ids: [id]}) }) }
	/* P: which way it went */
	function settle(from, id, did) { then(async () => { const x = rec(id), s = T.s && T.s.tid == id ? T.s : null; if (x && x.st == 'held') { const m = o.m(), q = did ? x.get : x.give; put(m, q); drop(id); try { await o.keep() } catch (e) { take(m, q); add(x); return } if (s && T.s === s) T.s = null; tell(did ? 'done' : 'back', {give: x.give, get: x.get, name: x.name, late: !s}) } if (!x || x.st == 'held') o.send(from, {a: 'ack', ids: [id]}) }) }
	/* a message heard from somebody in the room (clean() is done here too: a guest hears it from the host's computer) */
	T.hear = (from, raw) => { const m = clean(raw), s = T.s && T.s.id === from ? T.s : null; if (!m || !int(from, 0, 15) || from === o.me()) return;
		if (m.a == 'ready') { for (const id of m.ids) if (rec(id)) answer(from, id); return }
		if (m.a == 'done' || m.a == 'undone') { for (const id of m.ids) settle(from, id, m.a == 'done'); return }
		if (m.a == 'ack') { for (const id of m.ids) { const x = rec(id); if (x && x.st != 'held' && x.st != 'open') { drop(id); then(() => o.keep()) } } return }
		if (m.a == 'ask') { if (s) { if (s.st == 'asking') open(s); else if (s.st == 'open') say(); else s.at = o.now(); return } if ((deaf.get(from) || 0) > o.now() || o.refuse && o.refuse(from) || !list.some(p => p.id == from)) return;
			if (T.s || !o.free() || T.why()) { o.send(from, {a: 'busy'}); return } T.s = fresh(from, 'asked'); tell('asked', T.s); return }
		if (!s) { if (m.a == 'st' || m.a == 'go') o.send(from, {a: 'end'}); return }
		if (m.a == 'no' || m.a == 'busy') { if (s.st == 'asking') over(m.a); return }
		if (m.a == 'end') { over(s.st == 'settling' ? 'cut' : 'end'); return }
		if (m.a == 'go') { prepare(m); return }
		/* 'st' */
		if (s.st == 'asking') open(s); if (s.st == 'asked') return;
		const t = s.their, was = JSON.stringify([t.n, t.ok, t.seen]); if (m.n < t.n) return;
		if (s.st == 'settling') { if (o.me() < s.id && (m.n !== t.n || !m.ok || m.seen !== s.mine.n)) { s.st = 'open'; s.tid = null; s.going = false; s.mine.ok = false } else return }   /* (C: they have thought better of it, and have put nothing aside. The record stays, never to be done) */
		if (m.n > t.n) { t.n = m.n; t.off = m.off; t.at = o.now(); s.mine.ok = false; s.dirty = true } t.ok = m.ok; t.seen = m.seen;
		if (JSON.stringify([t.n, t.ok, t.seen]) != was) tell('change'); begin() };
	/* who is in the room now: [{id, name}] */
	T.list = L => { const mine = o.me(); for (const id of [...asked.keys()]) if (!L.some(p => p.id == id && list.some(q => q.id == id && q.name == p.name))) asked.delete(id); list = L.filter(p => p.id !== mine).map(p => ({id: p.id, name: p.name})); const s = T.s; if (s && !list.some(p => p.id == s.id && p.name == s.name)) over(s.st == 'settling' ? 'cut' : 'gone') };
	T.tick = () => { const t = o.now(), s = T.s;
		if (s) { if (s.st == 'asking') { if (t - s.at > K.ask) { o.send(s.id, {a: 'end'}); over('silent') } else if (t - s.said > K.AGAIN * 2) { s.said = t; o.send(s.id, {a: 'ask'}) } }
			else if (s.st == 'asked') { if (t - s.at > K.ask) { over('', true); tell('change') } }
			else if (s.st == 'open') { if (t - s.said > (s.dirty ? K.SAY : K.AGAIN)) say() }
			else if (t - s.at > K.GIVE && !working) over('cut'); else if (s.going && t - s.said > K.AGAIN) (o.me() < s.id ? go : ready)(s) }
		/* what is held from before: whoever is here is asked, one at a time */
		const L = held().filter(x => !(T.s && T.s.tid == x.id)); if (L.length && o.me() != null && !(t - (T.reAt || -9) < 0.5)) { const p = list.find(p => !(t - (asked.get(p.id) || -1e9) < K.REASK)); if (p) { T.reAt = t; asked.set(p.id, t); o.send(p.id, {a: 'ready', ids: L.map(x => x.id)}) } } };
	return T }
const RiftFpTrade = {K, make, clean, settles, offer, none, empty, records, has, room, take, put, expire, heldBy, coin};
if (isNode) module.exports = RiftFpTrade; else root.RiftFpTrade = RiftFpTrade;
})(typeof window != 'undefined' ? window : globalThis);
