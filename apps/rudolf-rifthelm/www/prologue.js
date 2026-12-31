/* ===== Rifthelm: the tutorial and prologue (docs/plan-rifthelm-prologue.md) =====
   A flying test at a Core Security port near the middle of the galaxy, taught by its air-traffic controller: opened by
   ?prologue, a game of its own (play.js game.pro) that reads and writes no pilot and no galaxy. This file is its rules,
   without drawing: tests/rifthelm_prologue_t.js.
   - PLACE: where it is; CHAPTERS: the chapters in order and their lessons, as data. A lesson: {id, say (the lines she says, by
     their ids in prologuewords.js), task, other (another way of saying it, after 25 s without getting on), need, after (what she
     says when it is done), full (a lesson for the Full controls only: with Simple ones it is passed over), guns (one for combat mode), hurt (one for a damaged ship: whoever
     Control brought in has none)}. A chapter's `led`: what she says first to a pilot brought in.
   - need: {all: [events]} each of them, in any order; {seq: [events]} one after the other; {n, ev} that many of one.
   - the session: begin(), tell() what happened (an event: lessons end on what the game saw, never on a key), step() the time,
     fly() what a step of flight showed (turned, faster, stopped, slid, assist, a gate), dock() what stands, at the port and between the
     stars (the tanks, the job, the hold, the desk; clear of the port, the route, the system, the worlds observed), and in the testing
     zone (there, the internal systems open, what was broken mended), and at the graveyard (the signal identified, there, the black box aboard, clear
     of the Riftborn, in cruise, near the port), bound() the one system a
     jump may go to, may() what the port sells to a learner, skip(), aside() a word in between.
   - the testing zone (zone): off Voria h and its rings, its beacons, and the drones there, where each is at a moment (droneAt).
   - the graveyard (yard): 60 km on from the zone: the recorder, three old hulks and two that are not; the ambush's hours and numbers (AMBUSH,
     hour, chaser).
   - ring: what of the starport's buttons is meant, the first that is there: [only while this is there too, or null, the button].
   - the record 'prologue' (fresh, sound, reached): which chapter to go on with. A chapter begins from its own fixed state
     (start), so nothing of the flight is kept.
   - the license (license, graduate, used): what the pilot chose at the end, kept in the record as `pend` until the ordinary game has made
     the pilot of it (play.js start); door: what the buttons that lead here say.
   BUILT: the last chapter there is. While `open` is false no button in the game leads here. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.sqrt(dot(a, a)), norm = a => { const l = len(a) || 1; return mul(a, 1 / l) };

const BUILT = 11, open = true;
/* Voria, 2.5 pc from the Maw: its starport a Bloom over Voria f, held by no power; and Ixarmos, the next system,
   with the school's depot, a small Trefoil over Ixarmos c. day: one on which Voria itself is well out of the way from the port to
   Voria h (on day 200 the star stands in it, and throws a ship out of cruise), and the port's mouth looks that way */
const PLACE = {star: '0,0,-1/4273#6', next: '0,0,-1/4273#14', day: 204, hull: 'wren', port: {cls: 'bloom', world: 'Voria f', owner: null, capital: true, core: true}, depot: {cls: 'trefoil', world: 'Ixarmos c', owner: null, core: true}};
/* (starting values, to be tuned in play) */
const TUNE = {quiet: 25, turn: 0.6, quick: [30, 0.15], still: 2, slide: 0.5, gates: 4, gate: {r: 70, first: 800, step: 700, off: 130, keep: 1100}, name: 24, money: 1000, load: 2, good: 'Machinery', run: {id: 'pro-run', pay: 150, days: 10}, worlds: 2, out: 13000,
	box: {id: 'pro-box', pay: 400, days: 10, world: 'Voria h'},
	/* the zone: over Voria h, so many of its radii from the middle, so high over the rings (degrees); its beacons this far from the buoy; there: within this */
	zone: {world: 'Voria h', far: 3.2, high: 18, beacon: 2600, drop: 5000, there: 9000, keep: 12000}, drone: {hull: 15, length: 8, r: 500, v: 50},
	/* the graveyard: so far on from the zone; there: within this of the recorder; port: within this of the starport she has the pilot in sight */
	yard: {far: 60000, there: 9000, port: 16000}};
/* the ambush. entry: s of the recorder's last words; lamps, turn: s in which the two light up, and then turn; hunt: from then on. hunter, big: which
   Riftborn they are; speed: the hunter's (the Harrow hurt it); hit: of what its guns would do, this much is done (in effect every other shot); ease: less at
   each new try; blow: s after which its first shot goes home, whatever the pilot does, on the small jets (jets: what is left of them) and the
   hull; keep: what gets the pilot home is never shot below this share; led: from this many lost tries on she offers to bring the pilot in */
const AMBUSH = {entry: 8.5, lamps: 2.5, turn: 3, hunter: 'wisp', big: 'shrike', guard: 'pike', speed: 150, hit: 0.5, ease: [1, 0.7, 0.4], blow: 1.5, jets: 0.35, hull: 0.85, keep: 0.5, whole: ['engines', 'power', 'acs', 'life', 'canopy', 'sensors', 'hatch'], led: 2};
/* from which chapter on a thing may be done: before it she says that it comes later */
const HOLDS = {dock: 3, map: 5, cruise: 5, jump: 5};

const OUT = [[null, '[data-act="launch"]'], [null, '[data-screen="launch"]']];   /* (docked in between: out again) */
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
		{id: 'home', say: ['home'], task: 'home.task', other: 'home.other', need: {all: ['home']}, ring: [[null, '[data-act="launch"]'], [null, '[data-screen="launch"]']]}]},
	{id: 'second', start: {fuel: 3, done: true, home: true}, lessons: [
		{id: 'back', say: ['back.1', 'back.2'], task: 'back.task', other: 'back.other', need: {all: ['docked']}},
		{id: 'box', say: ['box'], task: 'box.task', other: 'box.other', need: {all: ['accepted']}, ring: [[null, '[data-act="probox"]'], [null, '[data-screen="bulletin"]']]},
		{id: 'sortie', say: ['sortie'], task: 'sortie.task', other: 'sortie.other', need: {all: ['launched']}, ring: [[null, '[data-act="launch"]'], [null, '[data-screen="launch"]']]}]},
	/* (guns: a lesson for combat mode; in the other one the guns are safe, and she says so to whoever pulls the trigger) */
	{id: 'zone', start: {fuel: 3, done: true, box: true}, lessons: [
		{id: 'tozone', say: ['tozone'], task: 'tozone.task', other: 'tozone.other', need: {all: ['zoned']}},
		{id: 'still', say: ['still.1', 'still.2'], task: 'still.task', other: 'still.other', need: {n: 1, ev: 'drone'}, guns: true},
		{id: 'moving', say: ['moving'], task: 'moving.task', other: 'moving.other', need: {n: 1, ev: 'drone'}, guns: true},
		{id: 'pair', say: ['pair'], task: 'pair.task', other: 'pair.other', need: {n: 2, ev: 'drone'}, guns: true},
		{id: 'drill', say: ['drill.1', 'drill.2'], task: 'drill.task', other: 'drill.other', need: {all: ['looked']}},
		{id: 'reboot', say: ['reboot'], task: 'reboot.task', other: 'reboot.other', need: {all: ['mended']}, after: () => ['reboot.done', 'zone.done']}]},
	{id: 'yard', start: {fuel: 3, done: true, box: true, zone: true}, lessons: [
		{id: 'signal', say: ['signal.1', 'signal.2'], task: 'signal.task', other: 'signal.other', need: {all: ['identified']}, ring: OUT, after: () => ['signal.done']},
		{id: 'reach', say: ['reach'], task: 'reach.task', other: 'reach.other', need: {all: ['reached']}, ring: OUT},
		{id: 'pulse', say: ['pulse'], task: 'pulse.task', other: 'pulse.other', need: {all: ['pulsed']}, ring: OUT, after: () => ['pulse.1', 'pulse.2']},
		{id: 'scoop', say: ['scoop'], task: 'scoop.task', other: 'scoop.other', need: {all: ['scooped']}, ring: OUT, after: () => ['scooped']}]},
	{id: 'ambush', start: {fuel: 3, done: true, box: true, yard: true}, lessons: [
		{id: 'flee', say: ['last.1', 'last.2', 'last.3', 'flee'], task: 'flee.task', other: 'flee.other', need: {all: ['clear']}},
		{id: 'spool', say: ['spool'], task: 'spool.task', other: 'spool.other', need: {all: ['cruising']}, after: () => ['spool.done']},
		{id: 'haven', say: ['haven'], task: 'haven.task', other: 'haven.other', need: {all: ['near']}},
		{id: 'pad', say: ['pad'], task: 'pad.task', other: 'pad.other', need: {all: ['docked']}}]},
	/* (nothing waits for her to finish: the license is at the desk from the first of these on, for whoever goes there while she speaks) */
	{id: 'license', start: {fuel: 3, done: true, handed: true, hurt: true, docked: true}, led: 'mend.led', lessons: [
		{id: 'mend', say: ['mend.1', 'mend.2'], task: 'mend.task', other: 'mend.other', need: {all: ['whole']}, ring: [[null, '[data-act="repair"]:not([disabled])']], hurt: true},
		{id: 'hear', say: ['hear.1', 'hear.2', 'hear.3', 'hear.4'], task: 'flee.hush', other: 'hear.4', need: {all: ['heard']}},
		{id: 'sign', say: ['sign'], task: 'sign.task', other: 'sign.other', need: {all: ['licensed']}, ring: [[null, '[data-act="prolicense"]'], [null, '[data-screen="contacts"]']]}]}];
const chapter = n => CHAPTERS[n - 1] || null;

/* ---- the session ---- */
/* a line stays as long as it takes to read, then gives way to the next; the last one stays */
/* (a letter of Chinese, Japanese or Korean says as much as 2.4 of the others: as in cruisewords.js) */
const secs = text => { let n = 0; for (const c of String(text || '')) n += /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(c) ? 2.4 : 1; return Math.max(2.5, 1.2 + n / 16) };
const lines = ids => (ids || []).map(id => ({id, t: 0}));
function begin(n, o) {
	o = o || {}; if (!chapter(n)) return null;
	const S = {ch: n, i: -1, simple: !!o.simple, led: !!o.led, lines: lines(o.first), over: false};
	if (S.led && chapter(n).led) S.lines.push(...lines([chapter(n).led]));
	next(S); return S;
}
const lesson = S => S && !S.over ? chapter(S.ch).lessons[S.i] || null : null;
function next(S) {
	const L = chapter(S.ch).lessons; S.i++;
	while (L[S.i] && (L[S.i].full && S.simple || L[S.i].hurt && S.led)) S.i++;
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
   that this port buys), paid (the run is handed in), box (the second job is in hand), zone (in the testing zone, out of cruise),
   systems (the internal systems are open), mended (what she broke works again), found (the signal is identified), yard (at the graveyard, out of
   cruise), boxed (the black box is aboard), free (they are awake, and none within the 5 km that hold a drive), cruise, near (the port is), whole (nothing on the ship is damaged), heard (she has
   said it all)}. The events not yet told */
const STANDS = {refuel: o => o.fuel >= o.cells - 0.05 && 'refuelled', job: o => o.job && 'accepted', load: o => o.held >= TUNE.load && 'loaded', desk: o => o.signed && 'signed',
	clear: o => [o.clear && 'clear', o.map && 'mapped'], route: o => (o.route == PLACE.next || o.star == PLACE.next) && 'plotted', jump: o => o.star == PLACE.next && 'arrived',
	scope: o => (o.scope || o.docked) && 'scoped', worlds: o => o.seen >= TUNE.worlds && 'observed', depot: o => o.docked && o.star == PLACE.next && 'docked', sell: o => o.docked && !o.wanted && 'sold', handin: o => o.paid && 'paid', home: o => o.star == PLACE.star && 'home',
	back: o => o.docked && o.star == PLACE.star && 'docked', box: o => o.box && 'accepted', tozone: o => o.zone && 'zoned', drill: o => o.systems && 'looked', reboot: o => o.mended && 'mended',
	signal: o => o.found && 'identified', reach: o => (o.yard || o.boxed) && 'reached', pulse: o => o.boxed && 'pulsed', scoop: o => o.boxed && 'scooped',
	flee: o => (o.free || o.docked) && 'clear', spool: o => (o.cruise || o.docked) && 'cruising', haven: o => (o.near || o.docked) && 'near', pad: o => o.docked && 'docked', mend: o => o.whole && 'whole', hear: o => o.heard && 'heard'};
const LEVEL = {load: o => o.held, worlds: o => o.seen};
function dock(S, o) { const L = lesson(S); if (!L) return []; S.level = LEVEL[L.id] ? LEVEL[L.id](o) : 0; return STANDS[L.id] ? [].concat(STANDS[L.id](o)).filter(e => e && !S.got.includes(e)) : [] }
/* the one system a jump may go to now: its id; null: none, there is something to do here first; undefined: she does not mind */
const bound = S => !S ? undefined : S.ch == 5 ? PLACE.next : S.ch == 6 ? (lesson(S) || {}).id == 'home' ? PLACE.star : null : S.ch > 6 ? null : undefined;
/* what the school's port does for a learner: null, or what she says instead ('later.' + it). The ship is the school's: it is not sold,
   changed or insured here; and nobody launches before the rest is done */
const DOES = ['menu', 'refuel', 'tankfuel', 'repair', 'restock', 'buy', 'sell', 'proaccept', 'prosign', 'prohand', 'probox', 'prolicense', 'pin', 'unpin', 'sizereset'];
const STAY = ['refuel', 'job', 'load', 'desk', 'sell', 'handin', 'box', 'mend', 'hear', 'sign'];   /* (the lessons that nobody launches from) */
const may = (S, act) => act == 'prolicense' && (lesson(S) || {}).id == 'mend' ? 'mend' : act == 'launch' ? STAY.includes((lesson(S) || {}).id) ? 'launch' : null : DOES.includes(act) ? null : 'yard';
/* the ring's button: has(sel) says whether the page has one; good: what stands for $good */
const ringAt = (L, has, good) => { const r = L && L.ring && L.ring.map(q => q.map(s => s && s.replace('$good', good || TUNE.good))).find(([when, sel]) => (!when || has(when)) && has(sel)); return r ? r[1] : null };
/* the test run, as the board posts it and as it is taken. to: the star; text, need: its words */
const testRun = (to, day, text, need) => ({id: TUNE.run.id, kind: 'prologue', type: 'run', star: {id: to.id, name: to.name, at: [to.x, to.y, to.z]}, text, need, reward: TUNE.run.pay, currency: 'SU', due: Math.floor(day) + TUNE.run.days});
/* the second job: one of the game's own distress missions (distress.js), written here and not drawn by lot: the school's graveyard,
   in this very system, and the recorder adrift there. port: the school's, by its id and name */
const boxRun = (star, day, text, port) => { const K = TUNE.box, d0 = Math.floor(day), at = {id: star.id, name: star.name, at: [star.x, star.y, star.z]}; return {id: K.id, kind: 'distress', type: 'blackbox', issuer: null, of: null, star: at, site: at, systemName: star.name, yard: 'gy:school', world: K.world, n: 1, danger: 1, rift: false, until: null, back: {star: at, port: port.id, portName: port.name}, text, reward: K.pay, currency: 'SU', dist: 0, posted: d0, accepted: d0, due: d0 + K.days, aboard: 0, found: false, beat: true /* (nobody waits at the signal: whoever does is the prologue's own) */, done: false} };
/* ---- the testing zone ---- */
/* off the ringed world w ({pos, radius}, its rings' axis ax), on its sunlit side (sun: the star's place) and a little over the rings: {c (its
   middle, the buoy), f (from there to the world), u, r (up and right, looking so), beacons} */
function zone(w, ax, sun) {
	const K = TUNE.zone, n = norm(ax); let to = norm(sub(sun, w.pos)), e = sub(to, mul(n, dot(to, n))); if (len(e) < 0.05) e = cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]);
	const h = K.high * Math.PI / 180, up = dot(to, n) < 0 ? mul(n, -1) : n, d = add(mul(norm(e), Math.cos(h)), mul(up, Math.sin(h))), f = mul(d, -1), r = norm(cross(f, up)), u = cross(r, f), c = add(w.pos, mul(d, w.radius * K.far));
	return {c, f, u, r, beacons: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => add(c, mul(add(mul(r, x), mul(u, y)), K.beacon * Math.SQRT1_2)))};
}
/* the drones of a lesson, by its id: how many are out at its start */
const DRONES = {still: 1, moving: 1, pair: 2};
/* where the i-th of a lesson's drones is at the time t: {p, v, f (where it looks)}. The first waits by the buoy; the others go
   round it, across the view of whoever comes in */
function droneAt(Z, id, i, t) {
	const K = TUNE.drone; if (id == 'still') return {p: add(Z.c, mul(Z.u, 160)), v: [0, 0, 0], f: mul(Z.f, -1)};
	const R = id == 'pair' ? K.r * 0.8 : K.r, sg = i ? -1 : 1, w = sg * K.v / R, a = w * t + i * Math.PI, y = norm(add(Z.u, mul(Z.f, id == 'pair' ? 0.5 * sg : 0.2))), v = mul(add(mul(Z.r, -Math.sin(a)), mul(y, Math.cos(a))), w * R);
	return {p: add(Z.c, mul(add(mul(Z.r, Math.cos(a)), mul(y, Math.sin(a))), R)), v, f: norm(v)};
}
/* the drone's hull, for encounters' and combat's rules: small, unarmed, unshielded */
const DRONE = {id: 'prodrone', name: 'Target drone', size: 'XS', role: 'drone', hull: TUNE.drone.hull, shield: 0, speed: 60, agility: 60, cargo: 0, jump: 0, hard: [0, 0, 0, 0], length: TUNE.drone.length, value: 0, who: []};
/* ---- the graveyard ---- */
/* on from the zone Z, over the same world; home: the starport's place. {c (the recorder), h (the way home), hulks: the school's three,
   cold: the two that are not wrecks; each {p, length, f, u}; both lie on the far side of the recorder from the port, so that the way home leads
   away from them} */
function yard(Z, home) {
	const c = add(Z.c, mul(Z.r, TUNE.yard.far)), h = norm(sub(home, c)), e = norm(cross(h, Z.u)), u = cross(e, h), at = (x, y, z) => add(c, add(add(mul(h, x), mul(e, y)), mul(u, z)));
	const lie = (x, y, z, length, a) => ({p: at(x, y, z), length, f: norm(add(mul(e, Math.cos(a)), add(mul(h, Math.sin(a)), mul(u, 0.3)))), u});
	return {c, h, u, hulks: [lie(700, 1200, 250, 90, 0.4), lie(-900, -1300, 500, 70, 2.1), lie(1500, -700, -900, 52, 4)], cold: [lie(-2250, 1000, -350, 21, 1.2), lie(-3500, -4700, 700, 24, 5.1)]};
}
/* how far it has come, t seconds after the recorder began: 'rest', 'lamps', 'turn', 'hunt' */
const hour = t => { const A = AMBUSH; return t < A.entry ? 'rest' : t < A.entry + A.lamps ? 'lamps' : t < A.entry + A.lamps + A.turn ? 'turn' : 'hunt' };
/* the hunter at the pilot's (tries + 1)-th go, from the Riftborn ship it is (encounters.js riftborn) */
const chaser = (ship, tries) => Object.assign({}, ship, {speed: AMBUSH.speed, dmgK: (ship.dmgK || 1) * AMBUSH.hit * AMBUSH.ease[Math.min(tries || 0, AMBUSH.ease.length - 1)]});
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
/* (tries: the ambushes lost since it was last got through; led: Control brought the pilot in from it) */
const fresh = () => ({v: 1, ch: 1, top: 1, name: '', tries: 0, led: false, ended: false, pend: null});
const nameOf = t => String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TUNE.name).trim();
const ALL = 11;
/* the license as the pilot has filled it in: {name, diff, hardcore, power (its id), harrow (the recorder was flown home by the pilot, not by
   Control), id (the pilot the ordinary game is making of it; null: not begun)}. Anything unsound is none */
const DIFFS = ['rookie', 'pilot', 'admiral'];
function license(x) {
	if (!x || typeof x != 'object' || Array.isArray(x) || typeof x.power != 'string' || !/^[\w-]{1,40}$/.test(x.power)) return null;
	return {name: typeof x.name == 'string' ? nameOf(x.name) : '', diff: DIFFS.includes(x.diff) ? x.diff : 'pilot', hardcore: x.hardcore === true, power: x.power, harrow: x.harrow === true, id: typeof x.id == 'string' && /^p[0-9]{1,6}$/.test(x.id) ? x.id : null};
}
/* the prologue finished: the license waits to be used, and all of its chapters can be played again, from the first */
function graduate(rec, x) { rec.pend = license(Object.assign({}, x, {harrow: !rec.led, id: null})); rec.ended = true; rec.ch = 1; rec.top = ALL; return rec }
/* the pilots a license may have been made into already (slots: the galaxy's six): the page was closed before the record said so */
const used = (rec, slots) => !!(rec.pend && rec.pend.id && slots.some(x => x && x.id == rec.pend.id));
/* what the button that leads here says: 'first' (never gone far enough to go on), 'on' (half way), 'replay' (finished once) */
const door = rec => rec.ch > 1 ? 'on' : rec.ended ? 'replay' : 'first';
function sound(x) {
	const D = fresh(); if (!x || typeof x != 'object' || Array.isArray(x) || x.v !== 1) return D;
	const whole = (q, lo, hi) => Number.isInteger(q) && q >= lo && q <= hi; if (!whole(x.ch, 1, ALL) || !whole(x.top, x.ch, ALL)) return D;
	return {v: 1, ch: x.ch, top: x.top, name: typeof x.name == 'string' ? nameOf(x.name) : '', tries: whole(x.tries, 0, 1e6) ? x.tries : 0, led: x.led === true, ended: x.ended === true, pend: license(x.pend)};
}
/* a chapter done: the record goes on to the next */
function reached(rec, done) { rec.ch = Math.min(ALL, done + 1); rec.top = Math.max(rec.top, rec.ch); return rec }

const RiftPrologue = {BUILT, open, PLACE, TUNE, AMBUSH, HOLDS, CHAPTERS, ALL, chapter, secs, begin, lesson, count, tell, skip, step, shown, again, aside, holds, fly, dock, bound, may, ringAt, testRun, boxRun, zone, DRONES, droneAt, DRONE, yard, hour, chaser, lay, passed, gateNext, fresh, sound, reached, license, graduate, used, door, nameOf};
if (typeof module != 'undefined' && module.exports) module.exports = RiftPrologue; else root.RiftPrologue = RiftPrologue;
})(typeof window != 'undefined' ? window : globalThis);
