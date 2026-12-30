/* ===== Rifthelm: the tutorial and prologue (docs/plan-rifthelm-prologue.md) =====
   A flying test at a Core Security port near the middle of the galaxy, taught by its air-traffic controller: opened by
   ?prologue, a game of its own (play.js game.pro) that reads and writes no pilot and no galaxy. This file is its rules,
   without drawing: tests/rifthelm_prologue_t.js.
   - PLACE: where it is; CHAPTERS: the chapters in order and their lessons, as data. A lesson: {id, say (the lines she says, by
     their ids in prologuewords.js), task, other (another way of saying it, after 25 s without getting on), need, after (what she
     says when it is done), full (a lesson for the Full controls only: with Simple ones it is passed over)}.
   - need: {all: [events]} each of them, in any order; {seq: [events]} one after the other; {n, ev} that many of one.
   - the session: begin(), tell() what happened (an event: lessons end on what the game saw, never on a key), step() the time,
     fly() what a step of flight showed (turned, faster, stopped, slid, assist, a gate), dock() what stands, at the port and between the
     stars (the tanks, the job, the hold, the desk; clear of the port, the route, the system, the worlds observed), bound() the one system
     a jump may go to, may() what the port sells to a learner, skip(), aside() a word in between.
   - ring: what of the starport's buttons is meant, the first that is there: [only while this is there too, or null, the button].
   - the record 'prologue' (fresh, sound, reached): which chapter to go on with. A chapter begins from its own fixed state
     (start), so nothing of the flight is kept.
   Built so far: the chapters up to BUILT. While `open` is false no button in the game leads here. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.sqrt(dot(a, a)), norm = a => { const l = len(a) || 1; return mul(a, 1 / l) };

const BUILT = 6, open = false;
/* Voria, 2.5 pc from the Maw: its starport a Bloom over Voria f, held by no power; and Ixarmos, the next system,
   with the school's depot, a small Trefoil over Ixarmos c */
const PLACE = {star: '0,0,-1/4273#6', next: '0,0,-1/4273#14', day: 200, hull: 'wren', port: {cls: 'bloom', world: 'Voria f', owner: null, capital: true, core: true}, depot: {cls: 'trefoil', world: 'Ixarmos c', owner: null, core: true}};
/* (starting values, to be tuned in play) */
const TUNE = {quiet: 25, turn: 0.6, quick: [30, 0.15], still: 2, slide: 0.5, gates: 4, gate: {r: 70, first: 800, step: 700, off: 130, keep: 1100}, name: 24, money: 1000, load: 2, good: 'Machinery', run: {id: 'pro-run', pay: 150, days: 10}, worlds: 2, out: 13000};
/* from which chapter on a thing may be done: before it she says that it comes later */
const HOLDS = {dock: 3, map: 5, cruise: 5, jump: 5};

const CHAPTERS = [
	{id: 'hold', start: {fuel: 1}, lessons: [
		{id: 'name', say: ['hold.1', 'hold.2'], task: 'hold.task', other: 'hold.other', need: {all: ['named']}, after: v => [v ? 'hold.named' : 'hold.nameless']}]},
	{id: 'handling', start: {fuel: 1}, lessons: [
		{id: 'look', say: ['look'], task: 'look.task', other: 'look.other', need: {all: ['pitch', 'yaw', 'roll']}},
		{id: 'speed', say: ['speed'], task: 'speed.task', other: 'speed.other', need: {seq: ['quick', 'still']}},
		{id: 'slide', say: ['slide'], task: 'slide.task', other: 'slide.other', need: {all: ['slid']}},
		{id: 'assist', say: ['assist'], task: 'assist.task', other: 'assist.other', need: {seq: ['fa:off', 'fa:on']}, full: true},
		{id: 'gates', say: ['gates'], task: 'gates.task', other: 'gates.other', need: {n: TUNE.gates, ev: 'gate'}}]},
	{id: 'coming', start: {fuel: 1}, lessons: [
		{id: 'ask', say: ['ask'], task: 'ask.task', other: 'ask.other', need: {all: ['cleared']}, after: () => ['ask.done']},
		{id: 'dock', say: ['dock'], task: 'dock.task', other: 'dock.other', need: {all: ['docked']}, back: {revoked: ['ask', 'dock.revoked']}}]},
	/* (at the port what stands is asked, not what was pressed: whoever took the job before the fuel has done both) */
	{id: 'starport', start: {fuel: 1, docked: true}, lessons: [
		{id: 'refuel', say: ['port.1', 'port.2'], task: 'refuel.task', other: 'refuel.other', need: {all: ['refuelled']}, ring: [[null, '[data-act="refuel"]:not([disabled])']]},
		{id: 'job', say: ['job'], task: 'job.task', other: 'job.other', need: {all: ['accepted']}, ring: [[null, '[data-act="proaccept"]'], [null, '[data-screen="bulletin"]']]},
		{id: 'load', say: ['load'], task: 'load.task', other: 'load.other', need: {all: ['loaded'], of: TUNE.load}, ring: [['.pt-row.on[data-good="' + TUNE.good + '"]', '[data-act="buy"][data-n="1"]:not([disabled])'], [null, '.pt-row[data-good="' + TUNE.good + '"]'], [null, '[data-screen="market"]']]},
		{id: 'desk', say: ['desk'], task: 'desk.task', other: 'desk.other', need: {all: ['signed']}, ring: [[null, '[data-act="prosign"]'], [null, '[data-screen="contacts"]']], after: () => ['desk.done']},
		{id: 'launch', say: ['launch'], task: 'launch.task', other: 'launch.other', need: {all: ['launched']}, ring: [[null, '[data-act="launch"]'], [null, '[data-screen="launch"]']]}]},
	/* (between the stars too what stands is asked: the map may be opened before the port lets go, and a route left out for a star picked) */
	{id: 'between', start: {fuel: 3, laden: true}, lessons: [
		{id: 'clear', say: ['clear'], task: 'clear.task', other: 'clear.other', need: {all: ['clear', 'mapped']}},
		{id: 'route', say: ['route'], task: 'route.task', other: 'route.other', need: {all: ['plotted']}},
		{id: 'jump', say: ['jump'], task: 'jump.task', other: 'jump.other', need: {all: ['arrived']}}]},
	{id: 'ixarmos', start: {fuel: 3, laden: true, next: true}, lessons: [
		{id: 'scope', say: ['scope.1', 'scope.2'], task: 'scope.task', other: 'scope.other', need: {all: ['scoped']}},
		{id: 'worlds', say: ['worlds'], task: 'worlds.task', other: 'worlds.other', need: {all: ['observed'], of: TUNE.worlds}, after: () => ['worlds.done']},
		{id: 'depot', say: ['depot.1', 'depot.2'], task: 'depot.task', other: 'depot.other', need: {all: ['docked']}},
		{id: 'sell', say: ['sell'], task: 'sell.task', other: 'sell.other', need: {all: ['sold']}, ring: [['.pt-row.on[data-good="$good"]', '[data-act="sell"][data-n="all"]:not([disabled])'], [null, '.pt-row[data-good="$good"]'], [null, '[data-screen="market"]']], after: v => [v == null ? 'sell.none' : v < 0 ? 'sell.down' : 'sell.up']},
		{id: 'handin', say: ['handin'], task: 'handin.task', other: 'handin.other', need: {all: ['paid']}, ring: [[null, '[data-act="prohand"]'], [null, '[data-screen="bulletin"]']], after: () => ['handin.done']},
		{id: 'home', say: ['home'], task: 'home.task', other: 'home.other', need: {all: ['home']}, ring: [[null, '[data-act="launch"]'], [null, '[data-screen="launch"]']]}]}];
const chapter = n => CHAPTERS[n - 1] || null;

/* ---- the session ---- */
/* a line stays as long as it takes to read, then gives way to the next; the last one stays */
const secs = text => Math.max(2.5, 1.2 + String(text || '').length / 16);
const lines = ids => (ids || []).map(id => ({id, t: 0}));
function begin(n, o) {
	o = o || {}; if (!chapter(n)) return null;
	const S = {ch: n, i: -1, simple: !!o.simple, lines: lines(o.first), over: false};
	next(S); return S;
}
const lesson = S => S && !S.over ? chapter(S.ch).lessons[S.i] || null : null;
function next(S) {
	const L = chapter(S.ch).lessons; S.i++;
	while (L[S.i] && L[S.i].full && S.simple) S.i++;
	fresh0(S); S.over = !L[S.i];
	if (!S.over) S.lines.push(...lines(L[S.i].say));
}
function fresh0(S) { S.got = []; S.level = 0; S.idle = 0; S.turned = [0, 0, 0]; S.slid = 0; S.told = false; S.was = null; S.through = [] }
/* how far it has come: [done, of] (of: an amount, the tonnes aboard) */
const wants = N => N.n || (N.all || N.seq).length;
function count(S) { const L = lesson(S); if (!L) return [0, 0]; const N = L.need; return N.of ? [Math.min(S.level, N.of), N.of] : [S.got.length, wants(N)] }
/* something happened. Null when it is nothing to this lesson; else {done: the lesson is, over: the chapter is, id} */
function tell(S, ev, v) {
	const L = lesson(S); if (!L) return null; const N = L.need;
	if (L.back && L.back[ev]) { const [to, say] = L.back[ev], k = chapter(S.ch).lessons.findIndex(x => x.id == to); S.i = k; fresh0(S); S.lines = lines([say]); return {back: true, id: to} }
	if (N.n ? ev != N.ev : N.seq ? ev != N.seq[S.got.length] : !N.all.includes(ev) || S.got.includes(ev)) return null;
	S.got.push(ev); S.idle = 0;
	if (S.got.length < wants(N)) return {done: false, id: L.id};
	return finish(S, L, v);
}
function finish(S, L, v) { S.lines = lines(L.after ? L.after(v) : []); next(S); return {done: true, over: S.over, id: L.id} }
/* Skip this lesson: as if done */
function skip(S) { const L = lesson(S); return L ? finish(S, L, null) : null }
/* time passes: the lines give way one to another, and after a while without getting on she says it another way. textOf: a line's
   text by its id (its length is how long it stays). Whether what is shown changed */
function step(S, dt, textOf) {
	const L = lesson(S); if (!L) return false; let ch = false;
	if (S.lines.length > 1) { S.lines[0].t += dt; if (S.lines[0].t >= secs(textOf ? textOf(S.lines[0].id) : '')) { S.lines.shift(); ch = true } return ch }
	S.idle += dt;
	if (!S.told && L.other && S.idle >= TUNE.quiet) { S.told = true; S.lines = lines([L.other]); ch = true }
	return ch;
}
const shown = S => S.lines.length ? S.lines[0].id : null;
/* the lesson's lines again, from the first */
function again(S) { const L = lesson(S); if (L) { S.lines = lines(L.say); S.idle = 0; S.told = false } }
/* a word in between; what she said last comes back after it */
function aside(S, id) { const L = lesson(S); if (!L || shown(S) == id) return false; const last = S.lines.length ? S.lines[S.lines.length - 1].id : L.say[L.say.length - 1]; S.lines = lines(last == id ? [id] : [id, last]); return true }
const holds = (S, what) => !!S && HOLDS[what] != null && S.ch < HOLDS[what];

/* what one step of flight showed. o: {w (body turn rate, rad/s), v (speed, m/s), vmax, strafe [x, y] asked of the jets, fa, p
   (position), auto (the autopilot flies: none of it is the pilot's)}; S.gates: the gates (lay). The events, in order */
function fly(S, o, dt) {
	const L = lesson(S), out = []; if (!L) return out;
	if (L.id == 'look' && !o.auto) ['pitch', 'yaw', 'roll'].forEach((a, i) => { S.turned[i] += Math.abs(o.w[i]) * dt; if (S.turned[i] >= TUNE.turn && !S.got.includes(a)) out.push(a) });
	if (L.id == 'speed') { if (!S.got.length) { if (o.v > Math.max(TUNE.quick[0], TUNE.quick[1] * o.vmax)) out.push('quick') } else if (o.v < TUNE.still) out.push('still') }
	if (L.id == 'slide' && !o.auto) { S.slid += Math.min(1, Math.abs(o.strafe[0]) + Math.abs(o.strafe[1])) * dt; if (S.slid >= TUNE.slide) out.push('slid') }
	if (L.id == 'assist') out.push(o.fa ? 'fa:on' : 'fa:off');
	if (L.id == 'gates' && S.gates) { for (const g of S.gates) if (S.was && !S.through.includes(g.n) && passed(g, S.was, o.p)) { S.through.push(g.n); out.push('gate') } S.was = o.p.slice() }
	return out;
}
/* what stands. o: {fuel, cells, job (the test run is in hand), held (tonnes aboard), signed, docked, star (the system's id), clear (nothing
   holds the drive), map (it is open), route (where to: a star's id), scope (it is open), seen (worlds observed here), wanted (tonnes aboard
   that this port buys), paid (the run is handed in)}. The events not yet told */
const STANDS = {refuel: o => o.fuel >= o.cells - 0.05 && 'refuelled', job: o => o.job && 'accepted', load: o => o.held >= TUNE.load && 'loaded', desk: o => o.signed && 'signed',
	clear: o => [o.clear && 'clear', o.map && 'mapped'], route: o => (o.route == PLACE.next || o.star == PLACE.next) && 'plotted', jump: o => o.star == PLACE.next && 'arrived',
	scope: o => (o.scope || o.docked) && 'scoped', worlds: o => o.seen >= TUNE.worlds && 'observed', depot: o => o.docked && o.star == PLACE.next && 'docked', sell: o => o.docked && !o.wanted && 'sold', handin: o => o.paid && 'paid', home: o => o.star == PLACE.star && 'home'};
const LEVEL = {load: o => o.held, worlds: o => o.seen};
function dock(S, o) { const L = lesson(S); if (!L) return []; S.level = LEVEL[L.id] ? LEVEL[L.id](o) : 0; return STANDS[L.id] ? [].concat(STANDS[L.id](o)).filter(e => e && !S.got.includes(e)) : [] }
/* the one system a jump may go to now: its id; null: none, there is something to do here first; undefined: she does not mind */
const bound = S => !S ? undefined : S.ch == 5 ? PLACE.next : S.ch == 6 ? (lesson(S) || {}).id == 'home' ? PLACE.star : null : undefined;
/* what the school's port does for a learner: null, or what she says instead ('later.' + it). The ship is the school's: it is not sold,
   changed or insured here; and nobody launches before the rest is done */
const DOES = ['menu', 'refuel', 'tankfuel', 'repair', 'restock', 'buy', 'sell', 'proaccept', 'prosign', 'prohand', 'pin', 'unpin', 'sizereset'];
const STAY = ['refuel', 'job', 'load', 'desk', 'sell', 'handin'];   /* (the lessons that nobody launches from) */
const may = (S, act) => act == 'launch' ? STAY.includes((lesson(S) || {}).id) ? 'launch' : null : DOES.includes(act) ? null : 'yard';
/* the ring's button: has(sel) says whether the page has one; good: what stands for $good */
const ringAt = (L, has, good) => { const r = L && L.ring && L.ring.map(q => q.map(s => s && s.replace('$good', good || TUNE.good))).find(([when, sel]) => (!when || has(when)) && has(sel)); return r ? r[1] : null };
/* the test run, as the board posts it and as it is taken. to: the star; text, need: its words */
const testRun = (to, day, text, need) => ({id: TUNE.run.id, kind: 'prologue', type: 'run', star: {id: to.id, name: to.name, at: [to.x, to.y, to.z]}, text, need, reward: TUNE.run.pay, currency: 'SU', due: Math.floor(day) + TUNE.run.days});
/* ---- the gates ---- */
/* four ahead of the ship (p, looking along f, up u), first left and right of its way, in a line that keeps clear of the port at c:
   {n, p (its middle), f (the way through), r, u} */
function lay(p, f, u, c) {
	const K = TUNE.gate; let d = norm(f);
	/* (towards the port, or near it: turned aside just so far that the line passes it `keep` metres off, so that the first gate is still in view) */
	if (c) { const D = len(sub(c, p)), to = norm(sub(c, p)), k = dot(d, to), a = D > K.keep ? Math.asin(K.keep / D) : Math.PI * 0.6; if (k > Math.cos(a)) { let q = sub(d, mul(to, k)); if (len(q) < 0.05) q = cross(d, u); if (len(q) < 0.05) q = cross(to, Math.abs(to[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); d = add(mul(to, Math.cos(a)), mul(norm(q), Math.sin(a))) } }
	let up = sub(u, mul(d, dot(u, d))); if (len(up) < 0.05) up = cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); up = norm(up); const r = cross(up, d);
	const at = [[0, 0], [1, 0.4], [-0.4, 0.8], [-1, -0.5]], P = at.slice(0, TUNE.gates).map(([x, y], i) => add(add(add(p, mul(d, K.first + K.step * i)), mul(r, x * K.off)), mul(up, y * K.off)));
	return P.map((q, i) => { const way = norm(sub(P[Math.min(P.length - 1, i + 1)], i ? P[i - 1] : p)); return {n: i + 1, p: q, f: way, u: norm(sub(up, mul(way, dot(up, way)))), r: K.r} });
}
/* whether the way from a to b goes through a gate, from either side */
function passed(g, a, b) {
	const da = dot(sub(a, g.p), g.f), db = dot(sub(b, g.p), g.f); if (da == db || da > 0 == db > 0) return false;
	const q = add(a, mul(sub(b, a), da / (da - db))); return len(sub(q, g.p)) <= g.r;
}
/* the gate to fly to: the first not yet flown through */
const gateNext = S => S && S.gates ? S.gates.find(g => !S.through.includes(g.n)) || null : null;

/* ---- the record ---- */
const fresh = () => ({v: 1, ch: 1, top: 1, name: '', tries: 0, ended: false, pend: null});
const nameOf = t => String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TUNE.name).trim();
const ALL = 11;   /* (the plan's chapters: a record may be from a later build) */
function sound(x) {
	const D = fresh(); if (!x || typeof x != 'object' || Array.isArray(x) || x.v !== 1) return D;
	const whole = (q, lo, hi) => Number.isInteger(q) && q >= lo && q <= hi; if (!whole(x.ch, 1, ALL) || !whole(x.top, x.ch, ALL)) return D;
	return {v: 1, ch: x.ch, top: x.top, name: typeof x.name == 'string' ? nameOf(x.name) : '', tries: whole(x.tries, 0, 1e6) ? x.tries : 0, ended: x.ended === true, pend: x.pend && typeof x.pend == 'object' && !Array.isArray(x.pend) ? x.pend : null};
}
/* a chapter done: the record goes on to the next */
function reached(rec, done) { rec.ch = Math.min(ALL, done + 1); rec.top = Math.max(rec.top, rec.ch); return rec }

const RiftPrologue = {BUILT, open, PLACE, TUNE, HOLDS, CHAPTERS, ALL, chapter, secs, begin, lesson, count, tell, skip, step, shown, again, aside, holds, fly, dock, bound, may, ringAt, testRun, lay, passed, gateNext, fresh, sound, reached, nameOf};
if (typeof module != 'undefined' && module.exports) module.exports = RiftPrologue; else root.RiftPrologue = RiftPrologue;
})(typeof window != 'undefined' ? window : globalThis);
