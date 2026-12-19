/* ===== Rifthelm: Flashpoint: the mercenaries' voices (docs/plan-flashpoint.md Part 2b, item 5; 0.8.0) =====
   Every grunt, cry and call is made here, from nothing: no recording of anyone, and no voice of anyone's copied. A
   throat is worked out sample by sample, as speech synthesis has done since the 1960s: folds that open and close (the
   pitch, its wobble and its roughness), breath through them, and four resonances of a mouth that moves between vowels.
   - Each people a voice of its own (VOICES): the light-built high and quick, a second note over the first as a bird's two
     voices make; the balanced in between; the heavy-built deep and slow, with an undertone an octave down.
   - Pain in four sets by the armour left (above 75%, 50 to 75, 25 to 50, below 25), each longer, louder and higher-strung
     than the last; efforts (a jump's burst, a hard landing, a bash); three deaths.
   - Radio calls (the cannon taken, rounds wanted, man down): short words in each people's own tongue, captioned in the
     player's language by the HUD.
   - A heavy frame's wearer is heard through the suit (SUIT), and a call over the radio through a radio's narrow band
     (RADIO): fp-sound.js sets those filters as it plays them.
   takes(people, set) lists a set's takes; render(people, set, n) makes one ({rate, data: Float32Array}), the same every
   time; picker(rnd) chooses, never the same twice in a row. director(rnd) listens to a battle (fp-battle.js's events) and
   says who makes which sound and which call is captioned: a hit the shield takes is the suit's tone, not a voice; (0.19.3,
   the owner, 2026-12-19) one on the armour no cry at all, the cries kept for going down (the worst pain set) and death.
   Pure, for node and the page. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const RATE = 22050;
/* pitch (Hz), how much shorter the throat is than the balanced people's (its resonances higher), pace (times shorter),
   breath, rough (how uneven the folds are), over (a second note, a fifth up), under (an undertone, an octave down) */
const VOICES = {
	balanced: {f0: 132, tract: 1, pace: 1, breath: 0.05, rough: 0.16, over: 0, under: 0.12},
	light: {f0: 226, tract: 1.2, pace: 1.28, breath: 0.07, rough: 0.07, over: 0.42, under: 0},
	heavy: {f0: 74, tract: 0.8, pace: 0.8, breath: 0.07, rough: 0.28, over: 0, under: 0.55}};
/* the filters a voice is played through: [type, Hz, Q, gain dB] */
const SUIT = [['highpass', 170, 0.7], ['peaking', 620, 1.6, 9], ['peaking', 1500, 2.5, 5], ['lowpass', 2300, 0.9]];
const RADIO = [['highpass', 420, 0.8], ['peaking', 1400, 0.9, 6], ['lowpass', 2900, 1]];
/* the mouth's resonances (Hz) for each vowel; N: the mouth shut, humming through the nose */
const VOWEL = {a: [760, 1210, 2550, 3500], e: [520, 1780, 2500, 3500], i: [310, 2180, 2950, 3600], o: [500, 880, 2480, 3400], u: [340, 780, 2300, 3300], A: [640, 1120, 2400, 3400], N: [270, 1050, 2200, 3200]};
const BW = [80, 100, 140, 220];
/* ---------- what is said: segments {d (s), v, w (the vowel at its start and end), p, q (the pitch there, times the
   voice's), a, b (loudness there), h (breath 0..1), r (roughness added), c (a consonant's burst: [Hz, loudness])} ---------- */
const g = (d, v, w, p, q, a, b, h, r, c) => ({d, v, w: w || v, p, q, a, b, h: h || 0, r: r || 0, c});
const PAIN = [   /* (four sets, three takes each) */
	[[g(0.05, 'N', 'A', 1.1, 1.25, 0.3, 0.6, 0.2), g(0.11, 'A', 'N', 1.25, 0.95, 0.6, 0.05, 0.15)],
		[g(0.07, 'A', 'A', 1, 1, 0.1, 0.35, 0.9), g(0.09, 'A', 'u', 1.2, 0.9, 0.5, 0.04, 0.3)],
		[g(0.15, 'N', 'N', 1.35, 0.95, 0.75, 0.05, 0.1, 0.1)]],
	[[g(0.05, 'A', 'a', 1.2, 1.5, 0.4, 0.9, 0.2), g(0.2, 'a', 'A', 1.5, 1, 0.9, 0.06, 0.15, 0.1)],
		[g(0.04, 'u', 'o', 1.1, 1.45, 0.4, 0.9, 0.1), g(0.17, 'o', 'N', 1.45, 0.9, 0.9, 0.05, 0.2, 0.15)],
		[g(0.04, 'N', 'e', 1.2, 1.55, 0.5, 0.9, 0.1, 0.1), g(0.17, 'e', 'A', 1.55, 1.05, 0.85, 0.05, 0.25, 0.1)]],
	[[g(0.06, 'A', 'a', 1.3, 1.85, 0.5, 1, 0.15, 0.15), g(0.2, 'a', 'a', 1.85, 1.6, 1, 0.7, 0.15, 0.25), g(0.14, 'a', 'A', 1.6, 1, 0.7, 0.04, 0.3, 0.2)],
		[g(0.05, 'N', 'A', 1.2, 1.7, 0.6, 1, 0.1, 0.2), g(0.26, 'A', 'o', 1.75, 1.2, 1, 0.3, 0.15, 0.3), g(0.1, 'o', 'N', 1.2, 0.9, 0.3, 0.03, 0.4)],
		[g(0.05, 'e', 'a', 1.4, 2, 0.5, 1, 0.1, 0.1), g(0.14, 'a', 'e', 2, 1.6, 1, 0.5, 0.2, 0.2), g(0.16, 'A', 'N', 1.5, 1.05, 0.65, 0.04, 0.3, 0.25)]],
	[[g(0.07, 'A', 'a', 1.4, 2.2, 0.5, 1, 0.15, 0.2), g(0.36, 'a', 'a', 2.25, 1.85, 1, 0.8, 0.2, 0.45), g(0.24, 'a', 'A', 1.8, 0.95, 0.8, 0.03, 0.45, 0.35)],
		[g(0.12, 'N', 'N', 1.6, 1.9, 0.5, 0.85, 0.1, 0.4), g(0.3, 'A', 'a', 2, 1.7, 1, 0.7, 0.2, 0.45), g(0.12, 'A', 'A', 1.2, 1.1, 0.06, 0.4, 0.95), g(0.12, 'o', 'N', 1.3, 0.95, 0.5, 0.03, 0.4, 0.3)],
		[g(0.05, 'e', 'a', 1.5, 2.35, 0.6, 1, 0.1, 0.15), g(0.2, 'a', 'e', 2.35, 1.9, 1, 0.6, 0.2, 0.4), g(0.3, 'a', 'A', 2, 1, 0.9, 0.03, 0.4, 0.45)]]];
const SETS = {pain0: PAIN[0], pain1: PAIN[1], pain2: PAIN[2], pain3: PAIN[3],
	/* a jump's burst: held breath let go; a hard landing: the wind knocked out; a bash: a shout cut short */
	jump: [[g(0.05, 'N', 'A', 1.2, 1.4, 0.35, 0.5, 0.2), g(0.07, 'A', 'A', 1.4, 1.2, 0.4, 0.03, 0.7)], [g(0.04, 'A', 'e', 1.3, 1.45, 0.3, 0.45, 0.3), g(0.06, 'e', 'N', 1.4, 1.15, 0.4, 0.03, 0.6)]],
	land: [[g(0.05, 'u', 'A', 1.1, 1, 0.5, 0.8, 0.2), g(0.16, 'A', 'A', 1, 0.8, 0.7, 0.03, 0.65, 0.1)], [g(0.04, 'A', 'o', 1.2, 1, 0.6, 0.8, 0.1), g(0.2, 'o', 'N', 1, 0.78, 0.7, 0.03, 0.5, 0.15)]],
	bash: [[g(0.04, 'A', 'a', 1.3, 1.75, 0.5, 1, 0.1, 0.1, [1800, 0.25]), g(0.12, 'a', 'A', 1.75, 1.2, 1, 0.04, 0.25, 0.25)], [g(0.05, 'N', 'A', 1.3, 1.6, 0.6, 0.95, 0.1, 0.2), g(0.11, 'A', 'o', 1.6, 1.1, 0.95, 0.04, 0.3, 0.3)], [g(0.04, 'e', 'a', 1.4, 1.9, 0.5, 1, 0.1, 0.1, [2300, 0.2]), g(0.1, 'a', 'a', 1.9, 1.5, 1, 0.04, 0.3, 0.2)]],
	/* three deaths: a cry that breaks and falls; a choked one, with its last breath after; a long breath let go */
	death: [[g(0.07, 'A', 'a', 1.4, 2.1, 0.5, 1, 0.15, 0.25), g(0.3, 'a', 'A', 2.1, 1.3, 1, 0.6, 0.25, 0.5), g(0.45, 'A', 'u', 1.2, 0.6, 0.6, 0.02, 0.6, 0.5)],
		[g(0.1, 'N', 'A', 1.7, 1.5, 0.8, 0.5, 0.1, 0.6), g(0.06, 'N', 'N', 1, 1, 0.02, 0.02, 0.5), g(0.14, 'A', 'o', 1.4, 1, 0.75, 0.1, 0.3, 0.6), g(0.1, 'N', 'N', 1, 1, 0.02, 0.02, 0.5), g(0.5, 'A', 'A', 0.8, 0.6, 0.35, 0.01, 0.97, 0.3)],
		[g(0.05, 'o', 'a', 1.5, 1.8, 0.6, 0.95, 0.1, 0.2), g(0.16, 'a', 'o', 1.7, 1.1, 0.9, 0.35, 0.3, 0.4), g(0.6, 'o', 'N', 1.05, 0.55, 0.4, 0.01, 0.75, 0.5)]]};
/* the calls, in each people's own tongue (made up here): syllables of a consonant and a vowel, - a short silence; up: the
   melody over the words, from the first syllable to the last (times the voice's pitch) */
const WORDS = {
	taken: {up: [1.5, 1.75, 2, 1.55], balanced: ['ta ro ve na', 'ta ro - ve na'], light: ['ki si re ta i', 'ki si - re ta'], heavy: ['go ru - da ga', 'go ru da']},
	ammo: {up: [1.7, 1.45, 1.75, 1.4], balanced: ['sa ke lo - sa ke', 'sa ke lo ka'], light: ['ti re - ti re se', 'ti re se ti'], heavy: ['ba do mu', 'ba do - ba do']},
	mandown: {up: [2, 2.05, 1.6, 1.15], balanced: ['ka ne - do ma', 'ka ne do'], light: ['i la - na se', 'i la na'], heavy: ['ra gu mo', 'ra gu - mo na']}};
const CONS = {t: [3600, 0.5, 1], k: [1900, 0.55, 1], s: [5200, 0.4, 0], d: [2600, 0.25, 1], g: [1400, 0.3, 1], b: [700, 0.3, 1]};   /* [Hz, loudness, a stop: silence before it] */
function words(text, up) {
	const syl = text.split(' '), out = [], n = syl.filter(x => x != '-').length; let i = 0;
	for (const s of syl) { if (s == '-') { out.push(g(0.05, 'N', 'N', 1, 1, 0, 0, 0)); continue }
		const c = s.length > 1 ? s[0] : '', v = s[s.length - 1], x = n > 1 ? i / (n - 1) * (up.length - 1) : 0, j = Math.min(up.length - 2, Math.floor(x)), p = up[j] + (up[j + 1] - up[j]) * (x - j), last = i == n - 1, C = CONS[c]; i++;
		if (C) { if (C[2]) out.push(g(0.028, 'N', 'N', p, p, 0, 0, 0)); out.push(g(C[2] ? 0.022 : 0.075, v, v, p, p, 0, 0.1, 0.5, 0, [C[0], C[1]])) }
		else if (c == 'r' || c == 'l' || c == 'v') out.push(g(0.04, 'N', v, p, p, 0.35, 0.5, 0.1)); else if (c) out.push(g(0.05, 'N', 'N', p, p, 0.5, 0.5, 0));
		out.push(g(last ? 0.2 : 0.095, v, v, p * 1.03, p * (last ? 0.82 : 0.98), 0.95, last ? 0.04 : 0.7, 0.08, 0.12)) }
	return out }
const CALLS = Object.keys(WORDS), PAINS = ['pain0', 'pain1', 'pain2', 'pain3'];
const takes = (people, set) => WORDS[set] ? WORDS[set][VOICES[people] ? people : 'balanced'].map(w => words(w, WORDS[set].up)) : SETS[set] || [];
/* ---------- the throat ---------- */
const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 };
/* one opening of the folds (0 to 1 through a cycle): the air's push rising, then cut off sharply, then shut */
const fold = x => x < 0.42 ? 0.5 * Math.sin(Math.PI * x / 0.42) : x < 0.6 ? -Math.sin(Math.PI * (x - 0.42) / 0.36) : x < 0.66 ? -(0.66 - x) / 0.06 : 0;
/* (Flashpoint 0.11.1) renderer(): the same take made a slice at a time, step(ms) working for at most about that long and
   saying whether it's done (its result then); render() makes it at once. A take is 15 to 60 ms of work: made at once
   during a battle, each one held up a frame (0.8.0 to 0.11.0 made them so, one every 120 ms for the battle's first minute) */
const now = () => (typeof performance != 'undefined' ? performance.now() : Date.now());
function render(people, set, n) { const r = renderer(people, set, n); if (!r) return null; r.step(Infinity); return r.result }
function renderer(people, set, n) {
	const V = VOICES[people] || VOICES.balanced, all = takes(people, set); if (!all.length) return null; const T = all[((n | 0) % all.length + all.length) % all.length], R = rng(hash(people + set + n));
	const len = T.reduce((a, s) => a + s.d / V.pace, 0), N = Math.ceil((len + 0.05) * RATE), data = new Float32Array(N), BLOCK = 32;
	/* four resonances one after another (each y = a x + b y1 + c y2), moved every few samples; and a fifth for a burst */
	const st = [0, 1, 2, 3, 4].map(() => ({a: 1, b: 0, c: 0, y1: 0, y2: 0})), tune = (s, f, bw) => { const r = Math.exp(-Math.PI * bw / RATE); s.c = -r * r; s.b = 2 * r * Math.cos(2 * Math.PI * Math.min(f, RATE * 0.47) / RATE); s.a = 1 - s.b - s.c }, pass = (s, x) => { const y = s.a * x + s.b * s.y1 + s.c * s.y2; s.y2 = s.y1; s.y1 = y; return y };
	let ph = R(), ph2 = R(), phU = R(), amp = 0, jit = 0, shim = 1, lowN = 0, k0 = 0, seg = 0, i0 = 0, i1 = Math.round(T[0].d / V.pace * RATE), prev = 0, prevN = 0;
	let i = 0, result = null;
	const step = ms => { if (result) return true; const t0 = now();
	while (i < N) { const end = Math.min(N, i + 1024); for (; i < end; i++) {
		while (i >= i1 && seg < T.length - 1) { seg++; i0 = i1; i1 = i0 + Math.max(1, Math.round(T[seg].d / V.pace * RATE)) }
		const s = T[seg], done = i >= i1, x = done ? 1 : (i - i0) / (i1 - i0);
		if (i % BLOCK == 0) { const A = VOWEL[s.v], B = VOWEL[s.w]; for (let j = 0; j < 4; j++) tune(st[j], (A[j] + (B[j] - A[j]) * x) * V.tract, BW[j] * (1 + s.h) * (j ? 1 : 1 + s.r)); if (s.c) tune(st[4], s.c[0] * (0.6 + 0.4 * V.tract), s.c[0] * 0.35) }
		const want = done ? 0 : s.a + (s.b - s.a) * x; amp += (want - amp) * 0.012;   /* (about 4 ms to follow) */
		const rough = Math.min(0.9, V.rough + s.r), f = V.f0 * (s.p + (s.q - s.p) * x) * (1 + jit);
		ph += f / RATE; if (ph >= 1) { ph -= 1; jit = (R() - 0.5) * 0.09 * rough; shim = 1 - R() * 0.55 * rough }
		ph2 += f * 1.5 / RATE; ph2 %= 1; phU += f * 0.5 / RATE; phU %= 1;
		const nz = R() * 2 - 1; lowN += (nz - lowN) * 0.5;
		let src = fold(ph) * shim + (V.over ? V.over * fold(ph2) * (0.6 + 0.4 * Math.sin(i / RATE * 2 * Math.PI * 27)) : 0) + (V.under ? V.under * fold(phU) : 0);
		const h = Math.min(1, V.breath + s.h); src = src * (1 - h) + lowN * h * 0.55 * (0.5 + 0.5 * Math.abs(fold(ph)) + (s.h > 0.6 ? 0.5 : 0));
		let y = src * amp; for (let j = 0; j < 4; j++) y = pass(st[j], y);
		/* the lips: what leaves them is the change in the air's push */
		const out = y - 0.88 * prev; prev = y;
		let burst = 0; if (s.c && !done) { const hn = nz - prevN; burst = pass(st[4], hn) * s.c[1] * Math.sin(Math.PI * Math.min(1, x * 1.02)) * 0.5 } prevN = nz;
		data[i] = out + burst }
	if (i < N && now() - t0 >= ms) return false }
	/* as loud as its loudest segment asks, its ends soft */
	let peak = 1e-6; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(data[i])); const loud = 0.5 + 0.45 * Math.min(1, Math.max(...T.map(s => Math.max(s.a, s.b)))), k = loud / peak, e = Math.round(0.004 * RATE), z = Math.round(0.03 * RATE);
	for (let i = 0; i < N; i++) data[i] *= k * Math.min(1, i / e) * Math.min(1, (N - 1 - i) / z);
	result = {rate: RATE, data}; return true };
	return {step, get result() { return result }};
}
/* ---------- which take: never the one that people last used in that set ---------- */
function picker(rnd) { const last = {}; return (people, set) => { const n = takes(people, set).length, k = people + set; if (!n) return -1; if (n == 1) return 0;
	let i = Math.floor(rnd() * (last[k] == null ? n : n - 1)); if (last[k] != null && i >= last[k]) i++; i = Math.min(i, n - 1); return (last[k] = i) } }
/* the set a hit on the armour calls for, by the share of it left */
const painSet = left => left > 0.75 ? 'pain0' : left > 0.5 ? 'pain1' : left > 0.25 ? 'pain2' : 'pain3';
const RANK = {jump: 0, land: 1, pain0: 1, pain1: 2, bash: 2, pain2: 3, pain3: 4, taken: 5, ammo: 5, mandown: 5, death: 6};
/* how far off each is heard (m); a call by radio is heard anywhere, by its own side */
const FAR = {jump: 18, land: 22, bash: 30, death: 60, pain: 45};
const CAPTION = {ammo: 'I need ammo!', mandown: 'Man down! {n}!'};
/* ---------- who makes which sound ----------
   on(S, e, me): the battle's event e, heard by the player's soldier me: a list of cues {id, people, set, take, pitch (a
   voice of each soldier's own), suit (through a heavy frame), radio (a call), text, v (its caption), d (metres off), tone: 'shield' (the suit's
   tone, with no set)}; tick(S, me): what isn't an event (the player's rounds running out) */
function director(rnd) {
	rnd = rnd || Math.random; const pick = picker(rnd), busy = {}, D = {called: -99, low: false};
	const pitchOf = u => 0.93 + 0.14 * ((hash(u.id + u.name) % 1000) / 1000), lenOf = (p, set) => set.startsWith('pain') ? 0.18 + 0.12 * +set[4] : set == 'death' ? 1 : WORDS[set] ? 0.9 : 0.2;
	function cue(S, u, set, me, x) {
		if (!u) return []; const b = busy[u.id], t = S.t; if (b && t < b.until && RANK[set] <= b.rank) return [];
		const d = u == me ? 0 : Math.hypot(u.x - me.x, u.z - me.z), radio = !!(x && x.radio); if (!radio && d > (FAR[set] || FAR.pain)) return [];
		const people = VOICES[u.build] ? u.build : 'balanced'; busy[u.id] = {until: t + (lenOf(people, set) + 0.12) / VOICES[people].pace, rank: RANK[set]};
		return [Object.assign({id: u.id, people, set, take: pick(people, set), pitch: pitchOf(u), suit: !!(u.suit && u.suit.size == 'heavy'), d, x: u.x, z: u.z, radio}, x)] }
	const at = (S, id) => S.units.find(u => u.id == id);
	D.on = (S, e, me) => {
		const u = e.id != null ? at(S, e.id) : null; if (u && u.rift) return [];   /* (0.14.0: the Riftborn have no voices of a people) */
		if (e.type == 'struck') { if (!u) return []; if (!(e.loss > 0)) { const d = u == me ? 0 : Math.hypot(u.x - me.x, u.z - me.z); return d > 25 ? [] : [{id: u.id, tone: 'shield', d, x: u.x, z: u.z}] } return [] }   /* (0.19.3, the owner, 2026-12-19: no cry for a hit, only for going down) */
		if (e.type == 'down') { const out = cue(S, u, e.term ? 'death' : 'pain3', me);
			/* man down: the nearest of the player's side still up calls it, at most once in eight seconds */
			if (u && u.side == me.side && !e.term && S.t - D.called > 8) { let m = null, bd = 30; for (const f of S.units) if (f != u && f.side == u.side && f.state == 'alive') { const d = Math.hypot(f.x - u.x, f.z - u.z); if (d < bd) { bd = d; m = f } }
				if (m) { const c = cue(S, m, 'mandown', me, {radio: true, text: CAPTION.mandown, v: {n: u.name}}); if (c.length) D.called = S.t; out.push(...c) } }
			return out }
		if (e.type == 'bleedout') return cue(S, u, 'death', me);
		if (e.type == 'jump') return cue(S, u, 'jump', me);
		if (e.type == 'land' && e.hard) return cue(S, u, 'land', me);
		if (e.type == 'bash') return cue(S, u, 'bash', me);
		/* the cannon taken: one of those in the ring says so */
		if (e.type == 'ring' && e.held == me.side && !S.raid) {   /* (0.20.0: a raid's stockpile cleared isn't the cannon taken) */ const on = S.units.filter(f => f.side == me.side && f.state == 'alive').sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]; return cue(S, on, 'taken', me, {radio: true}) }
		return [] };
	/* the player's rounds: the weapon in hand has a magazine or less left in all; said once, until it's been filled again */
	D.tick = (S, me) => { const Ws = me.suit.w[me.weapon], am = me.ammo[me.weapon]; if (me.state != 'alive' || !Ws || !Ws.mag) return []; const left = am.mag + am.res, low = left <= Ws.mag * 0.5; if (left > Ws.mag) D.low = false;
		if (!low || D.low) return []; const c = cue(S, me, 'ammo', me, {radio: true, text: CAPTION.ammo}); if (c.length) D.low = true; return c };
	return D }
const RiftFpVoice = {RATE, VOICES, SUIT, RADIO, VOWEL, SETS, WORDS, CALLS, PAINS, FAR, CAPTION, takes, render, renderer, picker, painSet, director};
if (typeof module != 'undefined') module.exports = RiftFpVoice; else root.RiftFpVoice = RiftFpVoice;
})(typeof window != 'undefined' ? window : globalThis);
