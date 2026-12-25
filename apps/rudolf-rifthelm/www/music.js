/* ===== Rifthelm: music, made here with Web Audio (no sound files) =====
   Synthwave of the game's own (the owner, 2026-12-25): slow, wistful pieces for idling and travel, and fast ones for fights.
   Every note is written below and played by simple synthesisers (a saw bass, detuned pads and an airy one above them, a plucked
   arpeggio, a lead with vibrato and its harmony, bells, brassy stabs; a drum machine's kick, gated snare, hats, toms, claps and
   crash, and for the quiet pieces snare taps and hollow drums; a riser, a tape echo and a hall), so the music costs nothing to
   download.
   - TRACKS: each a tempo, a key (natural minor on `root`, a MIDI note in the bass's octave), chord progressions by scale
     degree, melodies, and a form of sections: [instruments, progression, bars, drum kit, melody].
   - events(T, bar, level): the notes of one bar (null: the piece has ended). A quiet piece plays its form through. A fighting
     piece goes round from `enter`, and what plays depends on the level, 0 low, 1 medium, 2 high: low is pads, a plain bass,
     half-time drums and hollow drums; medium the full bass, the arpeggio, the drums and claps, the melody in some sections;
     high adds driving hats, the melody with its harmony, stabs, the arpeggio doubled, a crash at each section.
   - jeopardy({n, gear, lock}): 0 to 1, how much danger you are in: the enemies within 10 km, how well equipped they are on
     average against you (1: your equals), and the mass lock you feel (0 none, 10 held). levelOfJeopardy turns it into a level.
   - voices(C, out): the instruments on an audio context; render(...): bars played into a context (a test's, and samples).
   - init({bus, mood, jeopardy}): the player. mood() says 'ambient', 'combat' or null (none) ten times a second; a change fades
     one piece out and starts another: a fighting piece at once and at its first full section, a quiet one after a breath and
     from its beginning. Between quiet pieces there is half a minute of none. In a fight the level follows jeopardy() bar by
     bar: up at the next bar, down only after two bars lower. set({on, vol, ambient, combat}): Settings, Audio.
   The composing is plain data, so it runs without a browser: tests/rifthelm_music_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const SC = [0, 2, 3, 5, 7, 8, 10], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const deg = (T, d) => T.root + 12 * Math.floor(d / 7) + SC[((d % 7) + 7) % 7];
/* a chord of the key: its three notes; {r, maj}: with its third raised (the dominant) */
function chordOf(T, c) { const r = typeof c == 'object' ? c.r : c; return [deg(T, r), deg(T, r + 2) + (typeof c == 'object' && c.maj ? 1 : 0), deg(T, r + 4)] }
const DR = {
	soft: {k: 'x.......x.......', r: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', v: 0.55},
	sway: {k: 'x.....x.x.......', r: '....x.......x...', h: '..x...x...x...x.', v: 0.6},
	four: {k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', v: 1},
	drive: {k: 'x...x...x...x...', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xo', v: 1},
	break: {k: 'x.....x.x...x...', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.', v: 1},
	half: {k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...', v: 0.9}};
const sixteenths = f => Array.from({length: 16}, (_, i) => [i / 4, f(i), 0.21, i % 4 == 0 ? 1 : 0.8]);
const gallop = [0, 1, 2, 3].flatMap(b => [[b, 0, 0.42, 1], [b + 0.5, 0, 0.2, 0.8], [b + 0.75, 12, 0.2, 0.85]]);
const eighths = Array.from({length: 8}, (_, i) => [i / 2, 0, 0.42, i % 2 ? 0.75 : 1]);
/* a section's letters: p pads, b bass, a arpeggio, l lead, h its harmony, d drums (its kit), t snare taps, o hollow drums,
   e bells, i the airy pad, c a crash at its start, r a riser through its last bar.
   A quiet piece's shape: pads alone, the arpeggio, the bass, bells; a chorus with the lead, taps and hollow drums; a verse
   without drums; a bridge on other chords; the chorus again, fuller, with the lead in harmony; and out as it came in */
const quiet = kit => { const d = kit ? 'd' : ''; return [['p', 'A', 4], ['pa', 'A', 4], ['pab', 'A', 8], ['pabe' + d, 'A', 8, kit], ['pablto' + d + 'c', 'A', 8, kit, 'A'], ['pablto' + d, 'B', 8, kit, 'B'], ['pabe', 'A', 8],
	['pailr', 'C', 8, null, 'C'], ['pablhtoi' + d + 'c', 'A', 8, kit, 'A2'], ['pablhto' + d, 'B', 8, kit, 'B'], ['pablte' + d, 'A', 8, kit, 'A'], ['pabe', 'B', 4], ['pa', 'A', 4], ['p', 'A', 4]] };
/* a fighting piece's: an introduction (skipped when a fight begins), then round and round. l: the melody plays at medium too */
const fight = (k1, k2) => [['pb', 'A', 4], ['', 'A', 8, k1], ['l', 'A', 8, k1], ['l', 'B', 8, k2], ['', 'A', 8, k1], ['l', 'C', 8, k2], ['l', 'B', 8, k2], ['l', 'A', 8, k1], ['l', 'B', 8, k2], ['', 'C', 8, k1], ['l', 'A', 8, k2]];
const TRACKS = [
	{id: 'home', name: 'Long Way Home', mood: 'ambient', bpm: 84, root: 33,
		prog: {A: [0, 5, 2, 6], B: [3, 5, 0, 6], C: [5, 6, 0, 0]}, bass: [[0, 0, 2.7, 1], [3, 0, 0.9, 0.7]], arp: {step: 0.5, seq: [0, 1, 2, 3, 2, 1, 2, 1], v: 0.7},
		bell: [[1, 4], [2.5, 5], [3.5, 3]], hol: [[0.75, 0, 0.8], [1.5, 2, 0.6], [2.75, 0, 0.8], [3.5, 2, 0.6]], tap: '....x..g....x.g.',
		lead: {A: ['0:11:2 2:10:1 3:9:1', '0:9:3 3:7:1', '0:13:2 2:11:1 3:13:1', '0:10:4'], A2: ['0:14:1.5 1.5:13:.5 2:11:2', '0:12:2 2:14:1 3:12:1', '0:13:1 1:11:1 2:9:2', '0:10:2 2:8:1 3:10:1'],
			B: ['0:10:1.5 1.5:12:1.5 3:14:1', '0:12:3 3:11:1', '0:11:2 2:9:2', '0:8:2 2:10:2'], C: ['0:9:2 2:12:2', '0:10:2 2:13:2', '0:14:4', '0:11:2 2:9:2']},
		form: quiet('soft')},
	{id: 'orbit', name: 'Parking Orbit', mood: 'ambient', bpm: 72, root: 38, lo: 12, ao: 24,
		prog: {A: [0, 5, 2, 6], B: [0, 3, 5, 4], C: [5, 2, 6, 0]}, bass: [[0, 0, 3.6, 1]], arp: {step: 0.5, seq: [0, 2, 1, 3, 2, 4, 3, 2], v: 0.65},
		bell: [[0.5, 5], [2, 4], [3, 3]], hol: [[1, 0, 0.8], [2.5, 2, 0.6], [3.5, 0, 0.7]], tap: '....g.......x..g',
		lead: {A: ['0:11:3 3:10:1', '0:9:2 2:7:2', '0:11:1.5 1.5:13:1.5 3:11:1', '0:10:4'], A2: ['0:14:2 2:11:2', '0:12:1.5 1.5:14:1.5 3:12:1', '0:11:2 2:9:2', '0:10:3 3:8:1'],
			B: ['0:14:2 2:11:2', '0:12:3 3:10:1', '0:9:2 2:12:2', '0:8:4'], C: ['0:9:2 2:12:2', '0:11:3 3:9:1', '0:10:2 2:13:2', '0:11:4']},
		form: quiet(null)},
	{id: 'night', name: 'Night Side', mood: 'ambient', bpm: 92, root: 30,
		prog: {A: [0, 2, 6, 5], B: [5, 6, 0, 0], C: [3, 5, 6, 6]}, bass: [[0, 0, 1.4, 1], [1.5, 0, 0.9, 0.7], [2.5, 0, 1.4, 0.85]], arp: {step: 0.25, seq: [0, -1, 2, -1, 1, -1, 3, -1, 2, -1, 1, -1, 2, -1, 4, -1], v: 0.6},
		bell: [[0.75, 5], [1.75, 4], [3.25, 5]], hol: [[0.5, 0, 0.8], [1.25, 0, 0.5], [2.5, 2, 0.8], [3.75, 0, 0.6]], tap: '....x.g.....x..g',
		lead: {A: ['0:11:2 2:9:2', '0:13:3 3:11:1', '0:10:2 2:8:2', '0:9:1 1:7:3'], A2: ['0:14:2 2:11:2', '0:16:1.5 1.5:13:1.5 3:11:1', '0:15:2 2:13:2', '0:14:1 1:12:3'],
			B: ['0:14:2 2:12:2', '0:13:2 2:10:2', '0:11:4', '2:9:1 3:10:1'], C: ['0:10:2 2:12:2', '0:14:2 2:12:2', '0:13:4', '0:15:2 2:13:2']},
		form: quiet('sway')},
	{id: 'burn', name: 'Burn Vector', mood: 'combat', bpm: 128, root: 28, enter: 4,
		prog: {A: [0, 5, 6, 0], B: [0, 2, 6, {r: 4, maj: true}], C: [5, 6, 0, 0]}, bass: sixteenths(i => i % 4 == 2 ? 12 : 0), bassLow: eighths, arp: {step: 0.25, seq: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 4, 3, 2, 1], v: 0.6},
		hol: [[0.75, 0, 0.8], [1.5, 2, 0.7], [2.75, 0, 0.8], [3.25, 2, 0.6], [3.5, 0, 0.7]], stab: [0, 1.5, 3],
		lead: {A: ['0:11:1 1:14:1.5 2.5:13:.5 3:11:1', '0:12:2 2:11:1 3:9:1', '0:10:1.5 1.5:13:1.5 3:10:1', '0:11:3'], B: ['0:14:1 1:13:.5 1.5:11:1.5 3:9:1', '0:13:2 2:11:2', '0:10:1 1:13:1 2:15:2', '0:15:1.5 1.5:14:.5 2:15:2'],
			C: ['0:12:1 1:14:1 2:16:2', '0:15:1 1:13:1 2:10:2', '0:11:1.5 1.5:14:.5 2:16:2', '0:14:2 2:11:2']},
		form: fight('four', 'drive')},
	{id: 'dock', name: 'Hard Dock', mood: 'combat', bpm: 120, root: 36, lo: 12, ao: 24, enter: 4,
		prog: {A: [0, 5, 2, 6], B: [3, 5, 6, {r: 4, maj: true}], C: [5, 6, 0, 0]}, bass: gallop, bassLow: [[0, 0, 0.9, 1], [1.5, 0, 0.4, 0.8], [2, 0, 0.9, 0.9], [3.5, 0, 0.4, 0.8]], arp: {step: 0.5, seq: [3, 2, 1, 2, 4, 2, 1, 2], v: 0.65},
		hol: [[0.5, 0, 0.8], [1.5, 0, 0.6], [2.5, 2, 0.8], [3, 0, 0.6], [3.5, 2, 0.7]], stab: [0.5, 2, 3.5],
		lead: {A: ['0:11:1.5 1.5:9:.5 2:10:1 3:11:1', '0:12:2 2:14:2', '0:13:1.5 1.5:11:.5 2:9:2', '0:10:2 2:8:2'], B: ['0:14:1 1:12:1 2:10:2', '0:12:1 1:14:1 2:16:2', '0:15:2 2:13:2', '0:15:2 2:11:2'],
			C: ['0:16:2 2:14:1 3:12:1', '0:15:2 2:13:2', '0:14:1 1:11:1 2:9:2', '0:11:4']},
		form: fight('break', 'drive')},
	{id: 'red', name: 'Red Line', mood: 'combat', bpm: 136, root: 31, enter: 4,
		prog: {A: [0, 5, 6, 4], B: [0, 2, 6, {r: 4, maj: true}], C: [5, 6, 0, 0]}, bass: sixteenths(i => [3, 6, 11, 14].includes(i) ? 12 : 0), bassLow: eighths, arp: {step: 0.25, seq: [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 4, 2, 3, 2], v: 0.55},
		hol: [[0.75, 0, 0.8], [1.75, 0, 0.6], [2.5, 2, 0.8], [3.25, 0, 0.6], [3.75, 2, 0.7]], stab: [0, 0.75, 2.5],
		lead: {A: ['0:14:.5 .5:13:.5 1:11:1 2:9:2', '0:12:1.5 1.5:11:.5 2:9:2', '0:10:1 1:13:1 2:15:2', '0:11:2 2:8:1 3:11:1'], B: ['0:11:1 1:14:1 2:16:2', '0:16:1.5 1.5:15:.5 2:13:2', '0:15:2 2:13:1 3:10:1', '0:15:1 1:11:1 2:15:2'],
			C: ['0:9:1 1:12:1 2:14:2', '0:10:1 1:13:1 2:15:2', '0:16:2 2:14:2', '0:11:2 2:14:2']},
		form: fight('four', 'drive')}];
const beat = T => 60 / T.bpm, barLen = T => 240 / T.bpm, bars = T => T.form.reduce((n, f) => n + f[2], 0), seconds = T => bars(T) * barLen(T);
/* where a bar is in the piece: its section, its place in it, whether it is the section's last. A fighting piece has no end */
function at(T, bar) {
	const n = bars(T); if (bar >= n) { if (T.mood != 'combat') return null; bar = (T.enter || 0) + (bar - n) % (n - (T.enter || 0)) }
	let s = 0; for (let i = 0; i < T.form.length; i++) { const f = T.form[i]; if (bar < s + f[2]) return {f, i, k: bar - s, last: bar == s + f[2] - 1, end: i == T.form.length - 1 && T.mood != 'combat'}; s += f[2] }
	return null;
}
/* what plays in a fighting piece's section at a level (0 low, 1 medium, 2 high), and on which kit */
function layers(T, f, level, intro) {
	if (T.mood != 'combat') return {on: f[0], kit: f[3], low: false};
	if (intro) return {on: f[0], kit: null, low: false};
	const l = f[0].includes('l');
	return level <= 0 ? {on: 'pbdo', kit: 'half', low: true} : level == 1 ? {on: 'pbadk' + (l ? 'l' : ''), kit: f[3] == 'drive' ? 'four' : f[3], low: false} : {on: 'pbaAdklsc' + (l ? 'h' : ''), kit: 'drive', low: false};
}
/* the notes of a bar: {k (which instrument), t and d (beats), n (a MIDI note; a chord's: its notes), v (0 to 1)}.
   level: a fighting piece's (1 if not said); hit: it has just risen, so the bar opens with a crash */
function events(T, bar, level, hit) {
	const A = at(T, bar); if (!A) return null;
	const f = A.f, pk = f[1], Y = layers(T, f, level == null ? 1 : level, T.mood == 'combat' && bar < (T.enter || 0)), on = Y.on, P = T.prog[pk], ch = chordOf(T, P[A.k % P.length]), out = [], has = c => on.includes(c);
	const X = [...ch, ...ch.map(n => n + 12)], ao = T.ao || 36;
	if (has('p')) out.push({k: 'pad', t: 0, d: 4, n: ch.map(n => n + 24), v: has('d') ? 0.8 : 1});
	if (has('i')) out.push({k: 'air', t: 0, d: 4, n: [ch[0] + 36, ch[2] + 36], v: 0.8});
	if (has('b')) { const r = ch[0] - T.root > 7 ? ch[0] - 12 : ch[0]; for (const [t, o, d, v] of Y.low && T.bassLow || T.bass) out.push({k: 'bass', t, d, n: r + o, v}) }
	if (has('a')) { const S = T.arp; S.seq.forEach((i, j) => { if (i < 0) return; const v = S.v * (j % (1 / S.step) == 0 ? 1 : 0.8), pan = j % 2 ? 0.35 : -0.35; out.push({k: 'arp', t: j * S.step, d: S.step, n: X[i] + ao, v, pan}); if (has('A') && j % 2) out.push({k: 'arp', t: j * S.step, d: S.step, n: X[i] + ao + 12, v: v * 0.5, pan: -pan}) }) }
	if (has('e') && T.bell) for (const [t, i] of T.bell) out.push({k: 'bell', t, d: 0.5, n: X[i] + ao + 12, v: 0.7, pan: t % 1 ? 0.4 : -0.4});
	if (has('l')) { const L = T.lead[f[4] || pk]; for (const w of L[A.k % L.length].split(' ')) { const [t, d0, d] = w.split(':').map(Number); out.push({k: 'lead', t, d: d * 0.94, n: deg(T, d0) + (T.lo || 24), v: 0.8}); if (has('h')) out.push({k: 'lead', t, d: d * 0.94, n: deg(T, d0 + 2) + (T.lo || 24), v: 0.42}) } }
	if (has('s') && T.stab) for (const t of T.stab) out.push({k: 'stab', t, d: 0.35, n: ch.map(n => n + 36), v: 0.8});
	if (has('o') && T.hol) for (const [t, i, v] of T.hol) out.push({k: 'hollow', t, n: ch[i] + 12 - (ch[i] - T.root > 7 ? 12 : 0), v});
	if (has('t') && T.tap) for (let i = 0; i < 16; i++) if (T.tap[i] != '.') out.push({k: 'tap', t: i / 4, v: T.tap[i] == 'x' ? 0.8 : 0.4});
	if ((has('c') && A.k == 0) || hit) out.push({k: 'crash', t: 0, v: T.mood == 'combat' ? 0.9 : 0.45});
	if (has('r') && A.last) out.push({k: 'rise', t: 0, d: 4, v: 0.8});
	if (has('d') && DR[Y.kit]) {
		const D = DR[Y.kit], fill = A.last && !A.end;
		for (let i = 0; i < 16; i++) {
			const t = i / 4; if (fill && i >= 12) continue;
			if (D.k[i] == 'x') out.push({k: 'kick', t, v: D.v});
			if (D.s && D.s[i] == 'x') { out.push({k: 'snare', t, v: D.v}); if (has('k')) out.push({k: 'clap', t, v: 0.7}) }
			if (D.r && D.r[i] == 'x') out.push({k: 'rim', t, v: D.v});
			if (D.h[i] != '.') out.push({k: 'hat', t, v: D.v * (i % 4 == 2 ? 1 : 0.7), open: D.h[i] == 'o'});
		}
		/* into the next section: toms down the last beat (a quiet piece: two soft ones) */
		if (fill) (D.s ? [[3, 62], [3.25, 62], [3.5, 57], [3.75, 52]] : [[3.5, 57], [3.75, 52]]).forEach(([t, n]) => out.push({k: 'tom', t, n, v: D.v * 0.8}));
	}
	return out;
}
/* ---------- how much danger: the level of a fighting piece ----------
   n: the enemies within 10 km; gear: how well equipped they are on average, against you (1: your equals; from 0.2 to 3);
   lock: the mass lock you feel (masslock.js's level: under 1 none, 10 and over held; a port's or a world's counts as held).
   Enemies count for most, each less than the one before, and the better equipped the more; a lock adds up to a third,
   and nothing without an enemy. Under a third it is low, under two thirds medium, over that high */
const JEOPARDY = {radius: 10000, per: 2.5, foes: 0.76, lock: 0.24, held: 10, medium: 0.34, high: 0.67, stick: 0.04};
function jeopardy(o) {
	const n = Math.max(0, o.n || 0); if (!n) return 0;
	return clamp(JEOPARDY.foes * (1 - Math.exp(-n / JEOPARDY.per)) * clamp(o.gear == null ? 1 : o.gear, 0.2, 3) + JEOPARDY.lock * clamp((o.lock || 0) / JEOPARDY.held, 0, 1), 0, 1);
}
/* the level for it; `was`: the level now, which it keeps while the danger is within a little of a border */
function levelOfJeopardy(j, was) {
	const lv = j >= JEOPARDY.high ? 2 : j >= JEOPARDY.medium ? 1 : 0; if (was == null || lv == was) return lv;
	const edge = lv > was ? (was == 0 ? JEOPARDY.medium : JEOPARDY.high) + JEOPARDY.stick : (was == 2 ? JEOPARDY.high : JEOPARDY.medium) - JEOPARDY.stick;
	return lv > was ? (j >= edge ? Math.max(lv, was + 1) : was) : (j < edge ? lv : was);
}

/* ---------- the instruments ---------- */
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function voices(C, out, raw) {
	const g = (v, to) => { const x = C.createGain(); x.gain.value = v; if (to) x.connect(to); return x };
	const flt = (type, f, q) => { const x = C.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q || 0.7; return x };
	const pan = (p, to) => { if (!C.createStereoPanner) return to; const x = C.createStereoPanner(); x.pan.value = p; x.connect(to); return x };
	const mus = g(0), lim = C.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 3; lim.attack.value = 0.004; lim.release.value = 0.2;
	if (raw) mus.connect(out); else { mus.connect(lim); lim.connect(out) }   /* (raw: a test's, to measure the mix itself) */
	const dry = g(1, mus), pump = g(1, mus);
	/* the echo (a dotted eighth, set with the tempo) and the hall */
	const dl = C.createDelay(1.5), fb = g(0.38), dlp = flt('lowpass', 2600), echo = g(1, dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(g(0.4, mus));
	const hall = C.createConvolver(), hn = Math.floor(C.sampleRate * 2.6), ir = C.createBuffer(2, hn, C.sampleRate); let sd = 12345;
	for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < hn; i++) { sd = (sd * 16807) % 2147483647; lp += ((sd / 1073741823.5 - 1) - lp) * 0.45; d[i] = lp * Math.pow(1 - i / hn, 2.6) * (i < 400 ? i / 400 : 1) } }
	hall.buffer = ir; const room = g(1, hall); hall.connect(g(0.55, mus));
	const nb = C.createBuffer(1, C.sampleRate, C.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) { sd = (sd * 16807) % 2147483647; nd[i] = sd / 1073741823.5 - 1 }
	const osc = (type, f, t, end, det) => { const o = C.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(end); return o };
	const noise = (t, end) => { const s = C.createBufferSource(); s.buffer = nb; s.loop = true; s.start(t, (t * 0.37) % 0.6); s.stop(end); return s };
	const V = {C, mus, tempo(T) { dl.delayTime.value = 0.75 * 60 / T.bpm; V.beat = 60 / T.bpm }, beat: 0.5,
		off() { try { lim.disconnect() } catch (e) {} },
		bass(t, d, n, v) {
			const f = hz(n), e = t + d + 0.08, lp = flt('lowpass', f * 2, 5), a = g(0, pump); lp.connect(a);
			lp.frequency.setValueAtTime(f * 2, t); lp.frequency.linearRampToValueAtTime(f * 7, t + 0.012); lp.frequency.exponentialRampToValueAtTime(f * 2.4, t + Math.min(d, 0.25));
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.17 * v, t + 0.006); a.gain.setValueAtTime(0.17 * v, t + d * 0.8); a.gain.linearRampToValueAtTime(0, e);
			osc('sawtooth', f, t, e).connect(lp); osc('sine', f, t, e).connect(g(0.8, a));
		},
		pad(t, d, ns, v) {
			const at = Math.min(0.9, d * 0.3), e = t + d + 1.5, lp = flt('lowpass', 650, 0.8), a = g(0); lp.connect(a); a.connect(pump); a.connect(g(0.5, room));
			lp.frequency.setValueAtTime(650, t); lp.frequency.linearRampToValueAtTime(1500, t + d * 0.6); lp.frequency.linearRampToValueAtTime(800, e);
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + at); a.gain.setValueAtTime(v, t + d); a.gain.linearRampToValueAtTime(0, e);
			const L = pan(-0.55, lp), R = pan(0.55, lp);
			for (const n of ns) { osc('sawtooth', hz(n), t, e, -9).connect(g(0.14, L)); osc('sawtooth', hz(n), t, e, 9).connect(g(0.14, R)) }
		},
		arp(t, d, n, v, p) {
			const f = hz(n), len = Math.min(0.34, d * 1.7), e = t + len + 0.03, lp = flt('lowpass', 2600, 2.5), a = g(0); lp.connect(a); const o = pan(p || 0, dry); a.connect(g(0.75, o)); a.connect(g(0.55, echo));
			lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(900, t + len);
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.5 * v, t + 0.005); a.gain.exponentialRampToValueAtTime(0.004, t + len); a.gain.linearRampToValueAtTime(0, e);
			osc('square', f, t, e).connect(g(0.6, lp)); osc('sawtooth', f, t, e, 7).connect(lp);
		},
		lead(t, d, n, v) {
			const f = hz(n), e = t + d + 0.22, lp = flt('lowpass', 3000, 1.2), a = g(0); lp.connect(a); a.connect(dry); a.connect(g(0.5, echo)); a.connect(g(0.4, room));
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.17 * v, t + 0.03); a.gain.setValueAtTime(0.15 * v, t + d); a.gain.linearRampToValueAtTime(0, e);
			const o1 = osc('sawtooth', f, t, e, -6), o2 = osc('sawtooth', f, t, e, 6); o1.connect(lp); o2.connect(lp);
			if (d > 0.5) { const vib = g(0), lfo = osc('sine', 5.3, t, e); lfo.connect(vib); vib.connect(o1.detune); vib.connect(o2.detune); vib.gain.setValueAtTime(0, t + 0.28); vib.gain.linearRampToValueAtTime(9, t + 0.6) }
		},
		kick(t, v) {
			const o = osc('sine', 165, t, t + 0.34), a = g(0, dry); o.connect(a); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
			a.gain.setValueAtTime(0.62 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
			/* the pads and the bass duck under it, and swell back: the pulse of this music */
			pump.gain.setValueAtTime(1 - 0.6 * v, t); pump.gain.linearRampToValueAtTime(1, t + V.beat * 0.48);
		},
		snare(t, v) {
			const s = noise(t, t + 0.26), bp = flt('bandpass', 1900, 0.7), a = g(0); s.connect(bp); bp.connect(a); a.connect(dry); a.connect(g(0.9, room));
			a.gain.setValueAtTime(0.42 * v, t); a.gain.exponentialRampToValueAtTime(0.24 * v, t + 0.13); a.gain.exponentialRampToValueAtTime(0.001, t + 0.24);   /* (held, then shut: the gated snare) */
			const o = osc('triangle', 200, t, t + 0.12), b = g(0, dry); o.connect(b); o.frequency.exponentialRampToValueAtTime(150, t + 0.09); b.gain.setValueAtTime(0.3 * v, t); b.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
		},
		rim(t, v) { const s = noise(t, t + 0.07), bp = flt('bandpass', 2400, 4), a = g(0); s.connect(bp); bp.connect(a); a.connect(dry); a.connect(g(0.8, room)); a.gain.setValueAtTime(0.6 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.06) },
		hat(t, v, open) { const len = open ? 0.2 : 0.04, s = noise(t, t + len + 0.02), hp = flt('highpass', 7500), a = g(0, pan(0.25, dry)); s.connect(hp); hp.connect(a); a.gain.setValueAtTime(0.16 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + len) },
		tom(t, n, v) { const f = hz(n), o = osc('sine', f, t, t + 0.3), a = g(0); o.connect(a); a.connect(dry); a.connect(g(0.35, room)); o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.2); a.gain.setValueAtTime(0.5 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.28) },
		/* the quiet pieces' drums: a snare tapped, and hollow drums, each tuned to the chord */
		tap(t, v) { const s = noise(t, t + 0.1), bp = flt('bandpass', 2600, 1), a = g(0); s.connect(bp); bp.connect(a); a.connect(dry); a.connect(g(0.6, room)); a.gain.setValueAtTime(0.3 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
			const o = osc('triangle', 230, t, t + 0.07), b = g(0, dry); o.connect(b); o.frequency.exponentialRampToValueAtTime(185, t + 0.05); b.gain.setValueAtTime(0.14 * v, t); b.gain.exponentialRampToValueAtTime(0.001, t + 0.06) },
		hollow(t, n, v) {
			const f = hz(n), o = osc('triangle', f * 1.3, t, t + 0.5), bp = flt('bandpass', f * 2, 2.5), a = g(0); o.connect(bp); o.connect(g(0.35, a)); bp.connect(a); a.connect(dry); a.connect(g(0.6, room));
			o.frequency.setValueAtTime(f * 1.3, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); a.gain.setValueAtTime(0.55 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
			const s = noise(t, t + 0.03), c = g(0, a); const cb = flt('bandpass', f * 4, 1.5); s.connect(cb); cb.connect(c); c.gain.setValueAtTime(0.25, t); c.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
		},
		/* a bell: one sine bending another, the bend dying away */
		bell(t, n, v, p) {
			const f = hz(n), e = t + 1.7, c = osc('sine', f, t, e), m = osc('sine', f * 3.5, t, e), i = g(0), a = g(0); m.connect(i); i.connect(c.frequency); c.connect(a);
			i.gain.setValueAtTime(f * 1.6, t); i.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.7); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.26 * v, t + 0.004); a.gain.exponentialRampToValueAtTime(0.001, e - 0.05);
			a.connect(g(0.7, pan(p || 0, dry))); a.connect(g(0.5, echo)); a.connect(g(0.6, room));
		},
		/* the airy pad above the others */
		air(t, d, ns, v) {
			const e = t + d + 2, lp = flt('lowpass', 2400, 0.7), a = g(0); lp.connect(a); a.connect(g(0.6, dry)); a.connect(g(0.9, room));
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + Math.min(1.6, d * 0.5)); a.gain.setValueAtTime(v, t + d); a.gain.linearRampToValueAtTime(0, e);
			for (const n of ns) { osc('triangle', hz(n), t, e, -5).connect(g(0.09, lp)); osc('triangle', hz(n), t, e, 6).connect(g(0.09, lp)); osc('sine', hz(n + 12), t, e).connect(g(0.03, lp)) }
		},
		/* a brassy chord, struck and gone */
		stab(t, d, ns, v) {
			const e = t + d + 0.12, lp = flt('lowpass', 700, 3), a = g(0); lp.connect(a); a.connect(dry); a.connect(g(0.45, room)); a.connect(g(0.3, echo));
			lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(3600, t + 0.02); lp.frequency.exponentialRampToValueAtTime(900, t + d);
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.006); a.gain.setValueAtTime(v * 0.8, t + d * 0.7); a.gain.linearRampToValueAtTime(0, e);
			for (const n of ns) { osc('sawtooth', hz(n), t, e, -8).connect(g(0.075, lp)); osc('sawtooth', hz(n), t, e, 8).connect(g(0.075, lp)) }
		},
		crash(t, v) { const s = noise(t, t + 2), hp = flt('highpass', 5200), a = g(0); s.connect(hp); hp.connect(a); a.connect(dry); a.connect(g(0.5, room)); a.gain.setValueAtTime(0.26 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 1.8) },
		clap(t, v) { const s = noise(t, t + 0.2), bp = flt('bandpass', 1300, 1.2), a = g(0); s.connect(bp); bp.connect(a); a.connect(dry); a.connect(g(0.7, room));
			for (const o of [0, 0.011, 0.024]) { a.gain.setValueAtTime(0.5 * v, t + o); a.gain.exponentialRampToValueAtTime(0.08 * v, t + o + 0.009) } a.gain.exponentialRampToValueAtTime(0.001, t + 0.17) },
		/* a riser: hiss swept upward through the bar before a chorus */
		rise(t, d, v) { const s = noise(t, t + d + 0.05), bp = flt('bandpass', 300, 2), a = g(0); s.connect(bp); bp.connect(a); a.connect(dry); a.connect(g(0.4, room));
			bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(7000, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.22 * v, t + d * 0.95); a.gain.linearRampToValueAtTime(0, t + d + 0.04) },
		/* one bar of a piece, beginning at t0; false: it has ended */
		bar(T, bar, t0, level, hit) {
			const E = events(T, bar, level, hit); if (!E) return false; const b = 60 / T.bpm;
			for (const e of E) { const t = t0 + e.t * b, k = e.k;
				if (k == 'pad' || k == 'air' || k == 'stab') V[k](t, e.d * b, e.n, e.v); else if (k == 'bass' || k == 'lead') V[k](t, e.d * b, e.n, e.v); else if (k == 'arp') V.arp(t, e.d * b, e.n, e.v, e.pan); else if (k == 'bell') V.bell(t, e.n, e.v, e.pan);
				else if (k == 'tom' || k == 'hollow') V[k](t, e.n, e.v); else if (k == 'hat') V.hat(t, e.v, e.open); else if (k == 'rise') V.rise(t, e.d * b, e.v); else V[k](t, e.v) }
			return true;
		}};
	return V;
}
/* bars of a piece played into a context from its start (a test renders them, and the owner's samples) */
/* lv(i): the level of the i-th bar (a fighting piece's) */
function render(C, T, from, n, level, raw, lv) { const V = voices(C, C.destination, raw); V.tempo(T); V.mus.gain.value = level == null ? LEVEL : level; let was = null; for (let i = 0; i < n; i++) { const L = lv ? lv(i) : 1; if (!V.bar(T, from + i, 0.1 + i * barLen(T), L, was != null && L > was)) break; was = L } return V }

/* ---------- the player ---------- */
const LEVEL = 0.5, AHEAD = 0.5, FADE = {combat: 1.1, ambient: 0.45}, REST = {ambient: [22, 40], after: 4};
const S = {on: true, vol: 60, ambient: 100, combat: 100}, P = {env: null, timer: 0, cur: null, restAt: 0, last: {}, old: []};
const QUIET = 0.8;   /* (the quiet pieces sit a little under the fighting ones) */
const levelOf = kind => S.on ? LEVEL * (kind == 'ambient' ? QUIET : 1) * S.vol / 100 * (S[kind] == null ? 100 : S[kind]) / 100 : 0;
function pickTrack(kind) { const L = TRACKS.filter(t => t.mood == kind && t.id != P.last[kind]); const T = L[Math.floor(Math.random() * L.length)] || TRACKS.find(t => t.mood == kind); P.last[kind] = T.id; return T }
const danger = () => { try { return P.env && P.env.jeopardy ? clamp(+P.env.jeopardy() || 0, 0, 1) : 0.5 } catch (e) { return 0.5 } };
function start(C, out, kind, now) {
	const T = pickTrack(kind), V = voices(C, out), from = kind == 'combat' ? T.enter || 0 : 0; V.tempo(T);
	V.mus.gain.setValueAtTime(0, now); V.mus.gain.linearRampToValueAtTime(levelOf(kind), now + (kind == 'combat' ? 0.25 : 2.5));
	P.cur = {T, V, kind, bar: from, next: now + 0.12, level: levelOf(kind), since: now, lv: kind == 'combat' ? levelOfJeopardy(danger()) : 1, down: 0, j: 0};
}
function leave(now, tc) { const c = P.cur; if (!c) return; c.V.mus.gain.cancelScheduledValues(now); c.V.mus.gain.setTargetAtTime(0, now, tc); P.old.push({V: c.V, at: now + tc * 5 + 4}); P.cur = null }
function tick() {
	const B = P.env && P.env.bus(); if (!B || B.C.state != 'running') return; const C = B.C, now = C.currentTime;
	P.old = P.old.filter(o => now < o.at || (o.V.off(), false));
	let want = S.on && S.vol > 0 ? P.env.mood() : null; if (want && !(levelOf(want) > 0)) want = null;
	const c = P.cur;
	if (c && c.kind != want) { leave(now, FADE[c.kind]); P.restAt = now + (want == 'ambient' ? REST.after : 0); return }
	if (!c) { if (want && now >= P.restAt) start(C, B.out, want, now); return }
	const lv = levelOf(c.kind); if (Math.abs(lv - c.level) > 1e-4 && now - c.since > 0.3) { c.level = lv; c.V.mus.gain.cancelScheduledValues(now); c.V.mus.gain.setTargetAtTime(lv, now, 0.08) }
	while (c.next < now + AHEAD) {
		/* a fight's level, bar by bar: up at once (with a crash), down only when two bars running ask for less */
		let hit = false; if (c.kind == 'combat') { c.j = danger(); const w = levelOfJeopardy(c.j, c.lv); if (w > c.lv) { c.lv = w; c.down = 0; hit = true } else if (w < c.lv) { if (++c.down >= 2) { c.lv = Math.max(w, c.lv - 1); c.down = 0 } } else c.down = 0 }
		if (!c.V.bar(c.T, c.bar, Math.max(c.next, now + 0.02), c.lv, hit)) { P.old.push({V: c.V, at: now + 8}); P.cur = null; P.restAt = now + REST.ambient[0] + Math.random() * (REST.ambient[1] - REST.ambient[0]); return }
		c.bar++; c.next += barLen(c.T);
	}
}
/* env: {bus(): {C, out} or null (no sound yet), mood(): 'ambient' | 'combat' | null, jeopardy(): 0 to 1 (a fight's danger)} */
function init(env) { P.env = env; if (!P.timer && typeof setInterval == 'function') P.timer = setInterval(() => { try { tick() } catch (e) { if (!P.failed) { P.failed = true; console.warn('music', e) } } }, 100) }
function set(o) { for (const k of ['vol', 'ambient', 'combat']) if (typeof o[k] == 'number') S[k] = Math.max(0, Math.min(100, o[k])); if (o.on != null) S.on = !!o.on }
const state = () => ({kind: P.cur ? P.cur.kind : null, track: P.cur ? P.cur.T.id : null, name: P.cur ? P.cur.T.name : null, bar: P.cur ? P.cur.bar : 0, level: P.cur ? P.cur.level : 0, intensity: P.cur && P.cur.kind == 'combat' ? P.cur.lv : null, jeopardy: P.cur ? P.cur.j : 0, settings: Object.assign({}, S)});
/* (a test's) the next quiet piece now, not after its rest */
const skipRest = () => { P.restAt = 0 };
const RiftMusic = {JEOPARDY, jeopardy, levelOfJeopardy, layers, TRACKS, DR, events, at, chordOf, deg, bars, barLen, seconds, voices, render, init, set, state, tick, skipRest, LEVEL};
if (typeof module != 'undefined') module.exports = RiftMusic; else root.RiftMusic = RiftMusic;
})(typeof window != 'undefined' ? window : globalThis);
