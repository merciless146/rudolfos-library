/* ===== Rifthelm: the story's frame (docs/plan-rifthelm-core.md, "How it's built"; M6.3) =====
   "The Lock", the Core's story, as a model: its state in the save, its missions as data with the triggers that start
   and finish them, the kinds of mission it is made of, its journal, the Steward contact, and its places. This is the
   frame (M6.3); Act I's own content is echoes.js (M6.4), Act II's vaults.js (M6.5: the vaults' sites, patrons and the rival), Act III's
   tide.js (M6.6: the tide, the anchorages held, the Lock, the Echo), and how the Lock is set and what follows ending.js (M6.7).
   STORY.built is the last act that can be played, STORY.endings whether the Lock can be set: no mission of a later act, nor "The
   setting" before then, begins (their triggers hold from then on, so a pilot who has finished goes straight on once it is built).
   - State, P.story (saved by pack(), read back by clean()): {a: act (0 not begun, 1 to 3, 4 after the setting), m: {mission id: 1 begun, 2 done}, f: flags,
     r: lodestones read (0 to 3), b: bearings held (once found: those fitted to the Lock too), p: patron, s: setting, d: the day it began, ad: [the day each act
     began, and the Lock was set], w: [woken anchorages' star ids], o: the current objectives' progress, n: the star the Riftborn crossed to (echoes.js;
     only once there is one)}. Under 200 bytes until anchorages
     wake; never trimmed. An older save has none: the triggers can fire from any later point.
   - Events. The game tells the story what happened (event(P, {t, ...}, day)): docked, crossed, read, arrived, opened,
     chose, won, lost, fitted, destroyed, set. Each mission starts when its trigger holds, once, and in order within its
     act; it is done when its objective is. The answer lists what began and what was done, for the game to say.
   - Mission kinds, each made of what the game has: go (to a system, a body or a site), survey (land at a site and open
     it), bring (items to a place), hear (dock and hear a contact), defend (a place, by waves), destroy (one ship),
     choose (a contact's choice). Story missions are no part of P.missions (the three a pilot can hold), and never expire.
   - The journal: the act, the missions under way with their place, and what has been learned.
   - The Steward: the anchorages' old mind. It speaks at any Precursor anchorage once the pilot carries a lodestone, or
     has heard it before.
   - Places, by seeded draws over the galaxy's own data, so every save has the same: three vaults (Core ruin systems
     with a site that can be landed at, spread round the Maw), the Lock (at the Maw, standing still at three of its
     radii, three docks), and two to four anchorages that wake near each vault.
   Text is through keys (TEXT: English; a key not there shows as itself), written round placeholders the game fills. LINES has the
   same keys in the other eight languages (storywords/es.js and its fellows put them in); one that is missing there is said in English.
   Pure functions. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), St = req('sites.js', 'RiftSites'), I = req('i18n.js', 'RiftI18n');
/* open: whether the story can begin; built: the last act that can be played through; endings: whether the Lock can be set (M6.7). vaults: how many; vaultR: how far from
   the Maw they are looked for (pc); wake: anchorages that wake by each vault, and within how far (pc); lock: its
   place, in the Maw's radii, and its docks; lodestones: how many are read; bearingsFor3: the bearings that begin Act III */
const STORY = {open: true, built: 3, endings: true, vaults: 3, vaultR: 1.1, wake: [2, 4], wakePc: 0.12, lock: {radii: 3, docks: 3, across: 3000}, lodestones: 3, bearingsFor3: 2, max: {w: 12}};
const PATRONS = ['power', 'marshals', 'freeport', 'syndicate', 'nobody'], SETTINGS = ['seal', 'bind', 'give'];
function open(v) { if (v !== undefined) STORY.open = !!v; return STORY.open }

/* ---------- the state ---------- */
const fresh = () => ({a: 0, m: {}, f: {}, r: 0, b: 0, p: null, s: null, d: null, ad: [], w: [], o: {}});
const state = P => P.story || null;
const begun = P => !!(P.story && P.story.a > 0);
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/* a saved story, made sound (anything that isn't is dropped; null when nothing of it holds) */
function clean(s) {
	if (!s || typeof s != 'object' || Array.isArray(s) || !int(s.a, 0, 4)) return null;
	const o = fresh(); o.a = s.a;
	if (typeof s.m == 'string') MISSIONS.forEach((M, i) => { if (s.m[i] == '1' || s.m[i] == '2') o.m[M.id] = +s.m[i] });   /* (as saved: a digit a mission, in the table's order) */
	else if (s.m && typeof s.m == 'object') for (const M of MISSIONS) if (s.m[M.id] === 1 || s.m[M.id] === 2) o.m[M.id] = s.m[M.id];
	if (s.f && typeof s.f == 'object') for (const k of Object.keys(s.f).slice(0, 24)) if (/^[a-z][a-zA-Z0-9]{0,15}$/.test(k) && (s.f[k] === 1 || int(s.f[k], 0, 1e6))) o.f[k] = s.f[k];
	o.r = int(s.r, 0, STORY.lodestones) ? s.r : 0; o.b = int(s.b, 0, STORY.vaults) ? s.b : 0;
	o.p = PATRONS.includes(s.p) || (typeof s.p == 'string' && /^(power|freeport|syndicate):[a-z0-9]{1,16}$/.test(s.p)) ? s.p : null;
	o.s = SETTINGS.includes(s.s) ? s.s : null;
	o.d = typeof s.d == 'number' && isFinite(s.d) ? s.d : null;
	o.ad = Array.isArray(s.ad) ? s.ad.slice(0, 4).map(v => typeof v == 'number' && isFinite(v) ? v : null) : [];
	o.w = Array.isArray(s.w) ? s.w.filter(v => typeof v == 'string' && v.length <= 40).slice(0, STORY.max.w) : [];
	if (s.o && typeof s.o == 'object') for (const M of MISSIONS) if (int(s.o[M.id], 0, 99)) o.o[M.id] = s.o[M.id];
	if (typeof s.n == 'string' && /^[-\d,]{5,24}\/\d{1,9}#\d{1,6}$/.test(s.n)) o.n = s.n;
	return o;
}
/* the story as the save keeps it: the missions as a digit each, nothing that is empty (under 200 bytes until anchorages wake) */
function pack(S) {
	if (!S) return undefined;
	const o = {a: S.a, m: MISSIONS.map(M => S.m[M.id] || 0).join('').replace(/0+$/, '')};
	if (Object.keys(S.f).length) o.f = S.f; if (S.r) o.r = S.r; if (S.b) o.b = S.b; if (S.p) o.p = S.p; if (S.s) o.s = S.s; if (S.d != null) o.d = S.d;
	if (S.ad.length) o.ad = S.ad; if (S.w.length) o.w = S.w; if (Object.keys(S.o).length) o.o = S.o; if (S.n) o.n = S.n;
	return o;
}

/* ---------- mission kinds ---------- */
/* an objective: {kind, ...}. progress(obj, n, ev): how far it has come (n so far) after an event; done at need(obj).
   - go: {kind: 'go', star}: arrived in the system (or star: 'vault:N', 'lock': a place of the story's own);
   - survey: {kind: 'survey', vault: N}: the site there landed at and its vault opened;
   - bring: {kind: 'bring', what, n}: n of an item brought to where it is wanted, one event each or several at once;
   - hear: {kind: 'hear', who}: docked, and the contact heard;
   - defend: {kind: 'defend', waves}: that many waves seen off (a lost wave isn't a loss: it doesn't count, that's all);
   - destroy: {kind: 'destroy', what}: the one ship destroyed;
   - choose: {kind: 'choose', of}: one of the choices made */
const KINDS = {
	go: {need: () => 1, on: (o, ev, pl) => ev.t == 'arrive' && ev.star == placeStar(o.star, pl) ? 1 : 0},
	survey: {need: () => 1, on: (o, ev) => ev.t == 'open' && ev.vault === o.vault ? 1 : 0},
	bring: {need: o => o.n, on: (o, ev) => (ev.t == 'read' || ev.t == 'fit' || ev.t == 'bring') && ev.what == o.what ? Math.max(1, ev.n | 0) : 0},
	hear: {need: () => 1, on: (o, ev) => ev.t == 'hear' && ev.who == o.who ? 1 : 0},
	defend: {need: o => o.waves, on: (o, ev) => ev.t == 'wave' && ev.won ? 1 : 0},
	destroy: {need: () => 1, on: (o, ev) => ev.t == 'destroyed' && ev.what == o.what ? 1 : 0},
	choose: {need: () => 1, on: (o, ev) => ev.t == 'choose' && ev.of == o.of && (o.among || []).concat(o.kinds || []).some(c => c == ev.value || String(ev.value).split(':')[0] == c) ? 1 : 0}};
const placeStar = (s, pl) => s == 'lock' ? 'heart' : /^vault:\d$/.test(s) ? (pl || places()).vaults[+s.slice(6)].star : s;
/* an objective's progress after an event: {n, done} */
function progress(obj, n, ev, pl) { const K = KINDS[obj.kind], need = K.need(obj), now = Math.min(need, (n || 0) + K.on(obj, ev, pl)); return {n: now, need, done: now >= need} }

/* ---------- the missions ---------- */
/* id, act, its objective, and when it starts: a test of the state and the event (each fires once; within an act a
   mission starts only when the one before it has, unless `free`). after: what it leaves in the state when done */
const done = (S, id) => S.m[id] === 2, on = (S, id) => S.m[id] === 1;
const MISSIONS = [
	{id: 'voice', act: 1, obj: {kind: 'hear', who: 'steward'},
		start: (S, ev) => (ev.t == 'dock' && ev.anchorage && ev.lodestones > 0) || (ev.t == 'marshals' && !!S.f.crossed)},
	{id: 'bearings', act: 1, obj: {kind: 'bring', what: 'lodestone', n: 3}, start: S => done(S, 'voice'), after: (S, n) => { S.r = Math.min(STORY.lodestones, n) }, each: (S, n) => { S.r = Math.min(STORY.lodestones, n) }},
	{id: 'nearside', act: 1, free: true, obj: {kind: 'choose', of: 'nearside', among: ['fight', 'warn']}, start: S => S.r >= 2, after: (S, n, ev) => { S.f.near = ev.value == 'fight' ? 1 : 2 }},
	{id: 'crowd', act: 2, obj: {kind: 'go', star: 'vault:0'}, start: S => S.r >= 3, begin: S => { S.f.chart = 1 }},
	{id: 'vault1', act: 2, obj: {kind: 'survey', vault: 0}, start: S => done(S, 'crowd'), after: S => { S.b = Math.max(S.b, 1) }},
	{id: 'patrons', act: 2, obj: {kind: 'choose', of: 'patron', kinds: PATRONS}, start: S => S.b >= 1, after: (S, n, ev) => { S.p = ev.value }},
	{id: 'vaults', act: 2, obj: {kind: 'bring', what: 'bearing', n: 2}, start: S => done(S, 'patrons'), each: (S, n) => { S.b = Math.max(S.b, 1 + n) }, after: S => { S.b = STORY.vaults }},
	{id: 'tide', act: 3, free: true, obj: {kind: 'choose', of: 'lock', among: SETTINGS}, start: S => S.b >= STORY.bearingsFor3, begin: S => { S.f.tide = 1 }, after: (S, n, ev) => { S.s = ev.value; delete S.f.tide }},
	{id: 'holding', act: 3, free: true, obj: {kind: 'defend', waves: 3}, start: S => on(S, 'tide') || done(S, 'tide')},
	{id: 'lock', act: 3, free: true, obj: {kind: 'bring', what: 'bearingFitted', n: 3}, start: S => S.b >= STORY.vaults && (on(S, 'tide') || done(S, 'tide'))},
	{id: 'echo', act: 3, obj: {kind: 'destroy', what: 'echo'}, start: S => done(S, 'lock')},
	{id: 'setting', act: 3, obj: {kind: 'choose', of: 'lock', among: SETTINGS}, start: S => done(S, 'echo'), after: (S, n, ev) => { S.s = ev.value; delete S.f.tide; S.a = 4 }}];
/* (the tide's own mission, "The tide rises", lasts until the Lock is set: its objective is the setting itself, so the
   one choice at the end finishes both it and "The setting"; a setting can be made only once the Echo is beaten) */
const byId = id => MISSIONS.find(M => M.id == id);
/* which woken anchorages a vault opened adds (mission 7, "The anchorages wake": each vault opened) */
function wake(S, n, pl) { for (const id of (pl || places()).anchorages[n] || []) if (!S.w.includes(id) && S.w.length < STORY.max.w) S.w.push(id) }

/* (Act III, tide.js) the woken anchorages awake on a day: one that fell to the Riftborn sleeps for a season (f.q0 to f.q11: the
   day it fell, by its place in w) */
const QUIET = 30;   /* days: a season (factions.js SEASON_DAYS) */
const asleep = (S, i, day) => S.f['q' + i] != null && day < S.f['q' + i] + QUIET;
const awake = (P, day) => { const S = P && P.story; return S ? S.w.filter((id, i) => !asleep(S, i, day == null ? Infinity : day)) : [] };

/* what is not made yet: a later act's missions, and the setting of the Lock until the endings are */
const closed = M => M.act > STORY.built || (M.id == 'setting' && !STORY.endings);

/* what happened is told to the story. ev: {t: 'dock', anchorage, lodestones} | {t: 'cross'} (the first crossing into
   the Rift) | {t: 'marshals'} (the Marshals at the Rift's Maw spoken to) | {t: 'hear', who} | {t: 'read', what:
   'lodestone', n} | {t: 'arrive', star} | {t: 'open', vault} | {t: 'bring', what: 'bearing', n} | {t: 'choose', of,
   value} | {t: 'wave', won} | {t: 'fit', what: 'bearingFitted', n} | {t: 'destroyed', what} | {t: 'lose', what:
   'bearing'} (to the rival: it waits at the flagship). Returns [{id, what: 'began' | 'done' | 'step', n, need}], in
   order; nothing while the story is closed and hasn't begun */
const AFTER = [];   /* what an act's own file settles once the story has been told something: (P, day) => {} (tide.js) */
function event(P, ev, day, pl) { const out = tellIt(P, ev, day, pl); if (P.story) for (const f of AFTER) f(P, day); return out }
function tellIt(P, ev, day, pl) {
	const out = [];
	if (!ev || (!STORY.open && !begun(P))) return out;
	let S = P.story;
	if (!S) { if (ev.t == 'cross') { P.story = S = fresh(); S.f.crossed = 1 } else if (!MISSIONS[0].start(fresh(), ev)) return out; else P.story = S = fresh() }
	if (ev.t == 'cross') S.f.crossed = 1;
	/* a bearing lost to the rival waits at its flagship: it counts once taken back (a 'bring' with back) */
	if (ev.t == 'lose' && ev.what == 'bearing' && on(S, 'vaults')) { S.f.lost = (S.f.lost || 0) + 1; out.push({id: 'vaults', what: 'lost'}) }
	if (ev.t == 'bring' && ev.what == 'bearing' && ev.back && S.f.lost) { S.f.lost--; if (!S.f.lost) delete S.f.lost }
	if (ev.t == 'open' && int(ev.vault, 0, STORY.vaults - 1) && begun(P)) wake(S, ev.vault, pl);
	/* the missions under way take the event; then, as often as anything changes, whatever can begin begins */
	for (const M of MISSIONS) {
		if (!on(S, M.id)) continue;
		if (M.id == 'setting' || M.id == 'tide') { if (ev.t == 'choose' && ev.of == 'lock' && !done(S, 'echo')) continue }   /* (the Lock can't be set before the Echo is beaten) */
		const was = S.o[M.id] || 0, p = progress(M.obj, was, ev, pl);
		if (p.n == was) continue;
		S.o[M.id] = p.n;
		if (p.done) { S.m[M.id] = 2; delete S.o[M.id]; if (M.after) M.after(S, p.n, ev); out.push({id: M.id, what: 'done'}) }
		else { if (M.each) M.each(S, p.n, ev); out.push({id: M.id, what: 'step', n: p.n, need: p.need}) }
	}
	for (let again = true; again;) {
		again = false;
		for (let i = 0; i < MISSIONS.length; i++) {
			const M = MISSIONS[i]; if (S.m[M.id] || closed(M)) continue;
			const prev = MISSIONS.slice(0, i).filter(x => x.act == M.act && !x.free).pop();
			if (!M.free && prev && !S.m[prev.id]) continue;
			if (!M.start(S, ev)) continue;
			S.m[M.id] = 1; again = true; out.push({id: M.id, what: 'began'}); if (M.begin) M.begin(S);
			if (S.a < M.act) { S.a = M.act; S.ad[M.act - 1] = day == null ? null : Math.floor(day); if (S.d == null) S.d = day == null ? null : Math.floor(day) }
		}
	}
	return out;
}

/* ---------- the journal ---------- */
/* English, by key; {x} is filled from what the game gives (text(key, fill)). Here are the missions' names and what
   each asks, from the plan's tables; what is said in Act I is echoes.js's, which adds it to these */
const TEXT = {
	'story.title': 'The Lock', 'story.act.0': 'Not begun', 'story.act.1': 'Act I: Echoes', 'story.act.2': 'Act II: The crowded heart', 'story.act.3': 'Act III: The tide', 'story.act.4': 'After the setting',
	'story.journal': 'Journal', 'story.none': 'Nothing yet.', 'story.learned': 'What has been learned', 'story.current': 'Under way', 'story.done': 'Done',
	'story.m.voice': 'A voice in the dock', 'story.m.voice.do': 'Precursor vaults on the Rift\'s worlds each hold a lodestone. Dock at a Precursor anchorage with one aboard, and hear what speaks there.',
	'story.m.bearings': 'Three bearings', 'story.m.bearings.do': 'Bring three lodestones to any anchorage to be read: {n} of 3 read.',
	'story.m.nearside': 'On the near side', 'story.m.nearside.do': 'A Riftborn wing has crossed to this side of the Maw, at {place}. Fight it, or warn the port there.',
	'story.m.crowd': 'Through the crowd', 'story.m.crowd.do': 'Reach the first vault\'s system, {place}, in the Core.',
	'story.m.vault1': 'The first vault', 'story.m.vault1.do': 'Land at the vault in {place} and open it.',
	'story.m.patrons': 'Patrons', 'story.m.patrons.do': 'Choose whom to tell of the bearing, or nobody.',
	'story.m.vaults': 'The second and third vaults', 'story.m.vaults.do': 'Open the vaults in {place} and {place2}: {n} of 2 bearings more.',
	'story.m.tide': 'The tide rises', 'story.m.tide.do': 'The Riftborn cross more and more often. It lasts until the Lock is set.',
	'story.m.holding': 'Holding the anchorages', 'story.m.holding.do': 'Defend the woken anchorages: {n} of 3 waves seen off.',
	'story.m.lock': 'The Lock', 'story.m.lock.do': 'At the Maw, fit the bearings at the Lock\'s three docks: {n} of 3 fitted.',
	'story.m.echo': 'The Echo', 'story.m.echo.do': 'The Lock\'s keepers have made a copy of your own ship. Beat it.',
	'story.m.setting': 'The setting', 'story.m.setting.do': 'Tell the Steward how the Lock should be set.',
	'story.l.steward': 'The Steward is the anchorages\' old mind. It keeps its makers\' house.', 'story.l.read': 'The lodestones read point into the Core: {places}.', 'story.l.near1': 'The Riftborn have crossed to the near side. You destroyed the wing at {place}.', 'story.l.near2': 'The Riftborn have crossed to the near side. You warned the port at {place}.',
	'story.wait': 'The Lock is open, and waits to be told how it should stand. The Steward is reading what it says; the tide goes on until it is set. (The ending is still being made: the story goes on from here once it is.)',
	'story.l.chart': 'The Steward\'s Core chart steadies jumps inside the Core.', 'story.l.bearing': 'The Lock\'s bearings were taken out long ago and hidden in vaults in the Core.',
	'story.l.woken': 'Precursor anchorages have woken in the Core: {n}.', 'story.l.patron': 'You have told: {who}.', 'story.l.tide': 'The Lock is failing: the tide is rising.', 'story.l.lock': 'The Lock stands still at the Maw, on this side, and has three docks.', 'story.l.fitted': 'The Lock has its three bearings again.', 'story.l.echo': 'The Lock\'s keepers made a copy of your ship, and you beat it.',
	'story.l.set.seal': 'The Lock is sealed.', 'story.l.set.bind': 'The Lock is bound to you.', 'story.l.set.give': 'The Lock is set, and its records given.',
	'story.steward': 'Steward', 'story.steward.silent': 'The docking computer answers and nothing else does.', 'story.steward.hears': 'Something in the docking computer turns towards the lodestone you carry.',
	'story.steward.hear': 'Hear it', 'story.steward.known': 'The Steward waits.',
	'story.patron.power': 'a great power', 'story.patron.marshals': 'the Interstellar Marshals', 'story.patron.freeport': 'a free port', 'story.patron.syndicate': 'a syndicate', 'story.patron.nobody': 'nobody',
	/* (what sentences are put together from, and what the game says round the story) */
	'story.the': 'the {name}', 'story.whoever': 'whoever holds it', 'story.edge': 'the Hearth’s edge', 'story.and': ' and ', 'story.pilot': 'pilot', 'story.maw': 'The Maw',
	'story.tell.began': 'Journal: {name}. {text}', 'story.tell.done': 'Journal: {name} · done', 'story.tell.step': 'Journal: {name} · {n} of {need}', 'story.begun': 'begun day {d}', 'story.plot': 'Plot a route to {place}', 'story.noplace': 'The journal names no place yet'};
const LINES = {};   /* {language: {key: text}} */
const line = key => { const L = I && LINES[I.lang()]; return L && L[key] || (TEXT[key] == null ? key : TEXT[key]) };
/* a power's name in a sentence: English says "the", the others have the name by itself */
const the = name => text('story.the', {name: String(name).replace(/^The /, '')});
/* is it the Steward who says this line? (its name stands before what it says) */
const speaks = l => { const n = text('story.steward'); return String(l).startsWith(n) && /^\s?[:：]/.test(String(l).slice(n.length)) };
const text = (key, fill) => line(key).replace(/\{(\w+)\}/g, (m, k) => fill && fill[k] != null ? String(fill[k]) : '…');
/* what there is has been played through, and the next is not built yet (the tide lasts until the Lock is set, and the anchorages
   can be held as long as it does: neither is waited for) */
const waiting = P => { const S = state(P); return !!S && S.a > 0 && S.a <= STORY.built && MISSIONS.some(M => closed(M) && !S.m[M.id]) && MISSIONS.every(M => closed(M) || done(S, M.id) || (M.act == 3 && ['tide', 'holding'].includes(M.id))) };
/* an act's own file says where a mission of its is to be done, and in what words (id: P => {star, name, text} or null), and
   the patron's name (patron) */
const WHERE = {};
/* what the journal shows: {title, act, current: [{id, name, text, place: {star, name} | null}], done: [names], learned: [lines], wait: a line, or null}; null before the story begins */
function journal(P, pl) {
	const S = state(P); if (!S || !begun(P)) return null;
	pl = pl || places();
	const V = pl.vaults, name = i => V[i] ? V[i].name : '…', where = M => M.obj.kind == 'go' || M.obj.kind == 'survey' ? V[M.obj.kind == 'go' ? +String(M.obj.star).slice(6) || 0 : M.obj.vault] : M.id == 'lock' || M.id == 'echo' || (M.id == 'setting' && !WHERE.setting) ? {star: 'heart', name: text('story.maw')} : M.id == 'vaults' && !WHERE.vaults ? V[Math.min(2, S.b)] : WHERE[M.id] ? WHERE[M.id](P) : M.id == 'nearside' && S.n ? near(S) : null;
	const current = MISSIONS.filter(M => on(S, M.id)).map(M => { const w = where(M); return {id: M.id, act: M.act, name: text('story.m.' + M.id), text: w && w.text || text('story.m.' + M.id + '.do', {n: S.o[M.id] || 0, place: w ? w.name : name(0), place2: name(2)}), place: w ? {star: w.star, name: w.name} : null} });
	{ const w = S.s && WHERE.archive ? WHERE.archive(P) : null; if (w) current.push({id: 'archive', act: 4, name: text('story.m.archive'), text: w.text, place: {star: w.star, name: w.name}}) }   /* (after the setting: the Lock's own vault, for as long as the pilot likes: ending.js) */
	const learned = [];
	if (S.m.voice == 2) learned.push(text('story.l.steward'));
	if (S.r > 0) learned.push(text('story.l.read', {places: V.slice(0, S.r).map(v => v.name).join(', ')}));
	if (S.f.near) learned.push(text('story.l.near' + S.f.near, {place: (near(S) || {name: '…'}).name}));
	if (S.f.chart) learned.push(text('story.l.chart'));
	if (S.b > 0 || S.m.vault1) learned.push(text('story.l.bearing'));
	if (S.w.length) learned.push(text('story.l.woken', {n: S.w.length}));
	if (S.p) learned.push(text('story.l.patron', {who: WHERE.patron ? WHERE.patron(P) : text('story.patron.' + String(S.p).split(':')[0])}));
	if (S.f.tide) learned.push(text('story.l.tide'));
	if (S.m.lock) learned.push(text(S.m.lock == 2 ? 'story.l.fitted' : 'story.l.lock'));
	if (S.m.echo == 2) learned.push(text('story.l.echo'));
	if (S.s) learned.push(text('story.l.set.' + S.s));
	return {title: text('story.title'), act: S.a, actName: text('story.act.' + S.a), current, done: MISSIONS.filter(M => done(S, M.id)).map(M => text('story.m.' + M.id)), learned, wait: waiting(P) ? text('story.wait') : null, day: S.d};
}
/* the near side's place, by its star's id */
const NEAR = new Map();
function near(S) { if (!S.n) return null; if (!NEAR.has(S.n)) { const s = G.inRealm('normal', () => G.lookup(S.n, null)); NEAR.set(S.n, s ? {star: s.id, name: s.name} : null) } return NEAR.get(S.n) }
/* the place to steer for: the first mission under way that has one ({star, name}), or null */
function target(P, pl) { const j = journal(P, pl); const c = j && j.current.find(x => x.place); return c ? c.place : null }

/* ---------- the Steward ---------- */
/* at a port: {present (a Precursor anchorage, not the Marshals' at the Maw), state: 'silent' | 'hears' | 'known',
   line (a key), canHear}. It speaks once the pilot carries a lodestone, or has heard it before */
const lodestones = P => (P.artifacts || []).filter(a => a && a.k == 'lodestone').length;
function steward(P, port) {
	const here = !!(port && port.anchorage && !port.maw);
	if (!here || (!STORY.open && !begun(P))) return {present: false};
	const S = state(P), known = !!(S && S.m.voice == 2), n = lodestones(P);
	return {present: true, state: known ? 'known' : n > 0 ? 'hears' : 'silent', line: 'story.steward.' + (known ? 'known' : n > 0 ? 'hears' : 'silent'), canHear: !known && n > 0, lodestones: n};
}
/* docking tells the story; hearing the Steward is the pilot's own act (the contact's button) */
const docked = (P, port, day, pl) => event(P, {t: 'dock', anchorage: !!(port && port.anchorage && !port.maw), lodestones: lodestones(P)}, day, pl);
function hear(P, port, day, pl) { const s = steward(P, port); if (!s.present || !s.canHear) return []; const a = docked(P, port, day, pl); return a.concat(event(P, {t: 'hear', who: 'steward'}, day, pl)) }
/* who may be chosen as patron (mission 6): a syndicate only by grey or outlaw pilots, the Marshals not by the wanted.
   who: {lawful ('lawful' | 'grey' | 'outlaw'), wanted, friendly: [power ids], origin} */
function patrons(who) {
	const out = [];
	for (const id of new Set([who.origin].concat(who.friendly || []).filter(Boolean))) out.push('power:' + id);
	if (!who.wanted) out.push('marshals');
	out.push('freeport');
	if (who.lawful == 'grey' || who.lawful == 'outlaw') out.push('syndicate');
	out.push('nobody');
	return out;
}

/* ---------- places ---------- */
/* the same in every save: seeded draws over the galaxy's own data, each on its own seed (no star, ruin or port moves).
   {vaults: [{star (id), name, at, site (id), world, kind}], lock: {star: 'heart', radii, docks: [unit vectors]},
   anchorages: [[star ids] by each vault]} */
let PLACES = null;
function places() {
	if (PLACES) return PLACES;
	return (PLACES = G.inRealm ? G.inRealm('normal', find) : find());
}
function find() {
	const r = G.rng(G.hashStr('story:vaults')), tilt = r() * Math.PI * 0.25, spin = r() * 2 * Math.PI, R0 = STORY.vaultR, vaults = [], anchorages = [];
	for (let k = 0; k < STORY.vaults; k++) {
		/* three ways out from the Maw, a third of a turn apart; the nearest ruin system there with a site to land at */
		const a = spin + k * 2 * Math.PI / STORY.vaults, p = [R0 * Math.cos(a), R0 * Math.sin(a) * Math.cos(tilt), R0 * Math.sin(a) * Math.sin(tilt)], seen = new Set(); let v = null;
		for (const R of [0.08, 0.12, 0.17, 0.23, 0.3, 0.4, 0.55, 0.8]) {
			for (const s of G.starsNear(p[0], p[1], p[2], R).filter(s => !s.heart && s.kind == 'star' && !seen.has(s.id)).sort((x, y) => x.d - y.d)) {
				seen.add(s.id); if (G.regionAt(s.x, s.y, s.z).name != 'Core' || !G.system(s).planets.some(q => q.ruins)) continue;
				const site = St.sitesAt(s, 0, {}).find(x => x.kind == 'field' || x.kind == 'outlier');
				if (site) { v = {star: s.id, name: s.name, at: [s.x, s.y, s.z], site: site.id, world: site.world, kind: site.kind}; break }
			}
			if (v) break;
		}
		vaults.push(v);
		/* two to four stars with worlds near it, by a draw of their own: the anchorages that wake when it is opened */
		const rr = G.rng(G.hashStr('story:wake:' + k)), n = STORY.wake[0] + Math.floor(rr() * (STORY.wake[1] - STORY.wake[0] + 1));
		const near = v ? G.starsNear(v.at[0], v.at[1], v.at[2], STORY.wakePc).filter(s => !s.heart && s.kind == 'star' && s.id != v.star && G.system(s).planets.length).sort((x, y) => x.d - y.d) : [], ids = [];
		for (let t = 0; ids.length < n && near.length && t < 60; t++) { const s = near[Math.floor(rr() * Math.min(near.length, 40))]; if (!ids.includes(s.id)) ids.push(s.id) }
		anchorages.push(ids);
	}
	const lr = G.rng(G.hashStr('story:lock')), a0 = lr() * 2 * Math.PI, docks = [0, 1, 2].map(i => [Math.cos(a0 + i * 2 * Math.PI / 3), Math.sin(a0 + i * 2 * Math.PI / 3), 0]);
	return {vaults, lock: {star: 'heart', radii: STORY.lock.radii, across: STORY.lock.across, docks}, anchorages};
}

/* the journal's heading on the pause screen, which is translated (i18n.js add; the story's own text is in English first, through its keys) */
const WORDS = {'Journal': {es: 'Diario', pt: 'Diário', fr: 'Journal', de: 'Logbuch', ru: 'Журнал', zh: '日志', ja: '航海日誌', ko: '일지'}};
if (!isNode && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftStory = {WORDS, STORY, PATRONS, SETTINGS, MISSIONS, KINDS, TEXT, LINES, open, fresh, state, begun, clean, pack, progress, byId, AFTER, event, text, the, speaks, waiting, WHERE, journal, target, QUIET, awake, asleep, closed, lodestones, steward, docked, hear, patrons, places, find};
if (isNode) module.exports = RiftStory; else root.RiftStory = RiftStory;
})(typeof window != 'undefined' ? window : this);
