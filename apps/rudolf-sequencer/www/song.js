/* ===== Sequencer: the song and its files. No sound and no page here: what a song is, which instruments there are, how its
   notes become calls to the instruments (instruments.js), and the three kinds of file:
     - MIDI (.mid): written and read whole, so a song goes to and comes from other music programs;
     - WAV (.wav) and MP3 (.mp3): the sound, with the song itself kept inside the file (a chunk of its own in a WAV, a tag in an
       MP3). Any player plays them; Sequencer opens them again as notes. A WAV or MP3 from elsewhere has no notes in it, and
       this says so instead of guessing them from the sound.
   A song: {v: 1, title, bpm, beats (to the bar: 2 to 7), key (0 to 11, C = 0), scale ('minor', 'major' or ''), notes, inst}.
   A note: {i (the instrument's id), n (the MIDI note number: 60 is middle C; for the drums, which drum), t and d (its start and
   its length in beats, a beat being a quarter note), v (its loudness, 0 to 1)}. inst: {id: {vol (0 to 1.5), mute, solo}}.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';

/* ---------- the instruments ---------- */
/* how: 'one' (a note at a time), 'chord' (notes struck together are one chord), 'hit' (no length: it rings as long as it rings),
   'drums'. fn and kind: the voice in instruments.js. lvl: what its loudest note is played at, so they sit together.
   gm: the General MIDI program a MIDI file names for it (other programs then play something near). lo, hi: where it sounds well. */
const INSTRUMENTS = [
	{id: 'lead', name: 'Lead', col: '#ffb454', how: 'one', fn: 'lead', kind: '', lvl: 0.8, gm: 81},
	{id: 'glass', name: 'Glass lead', col: '#7ee0ff', how: 'one', fn: 'lead', kind: 'glass', lvl: 1.2, gm: 98},
	{id: 'hero', name: 'Wide lead', col: '#ff7ad9', how: 'one', fn: 'lead', kind: 'hero', lvl: 0.65, gm: 90},
	{id: 'sine', name: 'Soft lead', col: '#b9f27c', how: 'one', fn: 'lead', kind: 'sine', lvl: 1, gm: 79},
	{id: 'square', name: 'Square lead', col: '#f2e46b', how: 'one', fn: 'lead', kind: 'square', lvl: 1, gm: 80},
	{id: 'leadgtr', name: 'Lead guitar', col: '#ff6b5e', how: 'one', fn: 'lead', kind: 'gtr', lvl: 0.8, gm: 29},
	{id: 'pluck', name: 'Pluck', col: '#5ee6b0', how: 'one', fn: 'arp', kind: '', lvl: 1, gm: 87},
	{id: 'seq', name: 'Acid pluck', col: '#c5f04a', how: 'one', fn: 'arp', kind: 'seq', lvl: 0.8, gm: 84},
	{id: 'harp', name: 'Harp', col: '#d9b3ff', how: 'one', fn: 'arp', kind: 'harp', lvl: 1.3, gm: 46},
	{id: 'mute', name: 'Muted pluck', col: '#c9a27a', how: 'one', fn: 'arp', kind: 'mute', lvl: 1.3, gm: 28},
	{id: 'ping', name: 'Ping', col: '#e8f6ff', how: 'one', fn: 'ping', lvl: 2.5, gm: 112},
	{id: 'bell', name: 'Bell', col: '#ffd9a0', how: 'hit', fn: 'bell', lvl: 1, gm: 14},
	{id: 'keys', name: 'Keys', col: '#8fb0ff', how: 'chord', fn: 'keys', lvl: 0.9, gm: 4},
	{id: 'pad', name: 'Pad', col: '#9c8cff', how: 'chord', fn: 'pad', lvl: 0.6, gm: 89},
	{id: 'air', name: 'Air pad', col: '#bfe9ff', how: 'chord', fn: 'air', lvl: 0.8, gm: 91},
	{id: 'stab', name: 'Brass stab', col: '#ff9966', how: 'chord', fn: 'stab', lvl: 0.8, gm: 62},
	{id: 'drone', name: 'Drone', col: '#7d8fb3', how: 'chord', fn: 'drone', lvl: 0.6, gm: 48},
	{id: 'gtr', name: 'Rhythm guitar', col: '#e0523c', how: 'chord', fn: 'gtr', lvl: 0.6, gm: 30},
	{id: 'chug', name: 'Muted guitar', col: '#b8452f', how: 'chord', fn: 'chug', lvl: 0.9, gm: 28},
	{id: 'bass', name: 'Synth bass', col: '#4f9dff', how: 'one', fn: 'bass', lvl: 0.85, gm: 38},
	{id: 'sub', name: 'Growl bass', col: '#3d6fe0', how: 'one', fn: 'sub', lvl: 0.5, gm: 39},
	{id: 'rbass', name: 'Bass guitar', col: '#2fb5a0', how: 'one', fn: 'rbass', lvl: 0.65, gm: 33},
	{id: 'hollow', name: 'Hollow drum', col: '#c98f5a', how: 'hit', fn: 'hollow', lvl: 1.3, gm: 117},
	{id: 'drums', name: 'Drums', col: '#d0d4dc', how: 'drums', lvl: 1, gm: 0}
];
const BY = {}; for (const I of INSTRUMENTS) BY[I.id] = I;
/* the drums: which note is which drum (General MIDI's own numbers, so a MIDI file's drums land on the right ones). tom: the
   pitch the tom is tuned to */
const DRUMS = [
	{n: 49, name: 'Crash', fn: 'crash'}, {n: 46, name: 'Open hat', fn: 'hat', open: true}, {n: 42, name: 'Hat', fn: 'hat'},
	{n: 54, name: 'Tap', fn: 'tap'}, {n: 39, name: 'Clap', fn: 'clap'}, {n: 37, name: 'Rim', fn: 'rim'},
	{n: 50, name: 'High tom', fn: 'tom', tom: 52}, {n: 47, name: 'Mid tom', fn: 'tom', tom: 47}, {n: 45, name: 'Low tom', fn: 'tom', tom: 42},
	{n: 40, name: 'Rock snare', fn: 'rsnare'}, {n: 38, name: 'Snare', fn: 'snare'}, {n: 35, name: 'Rock kick', fn: 'rkick'}, {n: 36, name: 'Kick', fn: 'kick'}
];
const DRUM = {}; for (const d of DRUMS) DRUM[d.n] = d;
/* a MIDI file's drum that is none of ours: the nearest of ours */
const DRUM_NEAR = {41: 45, 43: 45, 48: 47, 51: 42, 44: 42, 52: 49, 55: 49, 57: 49, 59: 42, 53: 42, 56: 37, 31: 37, 32: 37, 33: 36, 34: 36, 27: 36, 28: 39, 29: 39, 30: 39, 58: 54, 69: 54, 70: 54, 82: 54};
const drumOf = n => DRUM[n] ? n : DRUM_NEAR[n] || (n < 37 ? 36 : n < 41 ? 38 : n < 49 ? 47 : n < 60 ? 42 : 54);
/* a MIDI file's program that names none of ours: by its family of eight (General MIDI's groups) */
const GM_FAMILY = ['keys', 'bell', 'keys', 'leadgtr', 'rbass', 'air', 'pad', 'stab', 'sine', 'sine', 'lead', 'pad', 'glass', 'harp', 'hollow', 'ping'];
function ofProgram(p) {
	p = p & 127; const same = INSTRUMENTS.find(I => I.gm == p && I.id != 'drums'); if (same) return same.id;
	if (p >= 24 && p <= 27) return 'harp'; if (p == 28) return 'mute'; if (p >= 29 && p <= 31) return 'gtr'; if (p >= 38 && p <= 39) return 'bass'; if (p >= 45 && p <= 46) return 'harp';
	return GM_FAMILY[p >> 3];
}

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const noteName = n => NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
const SCALES = {'': null, major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10]};
const inScale = (S, n) => { const sc = SCALES[S.scale]; return !sc || sc.includes((((n - S.key) % 12) + 12) % 12) };
const LO = 24, HI = 107;   /* the rows of the roll: C1 to B7 */

/* ---------- the song ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fresh = () => ({v: 1, title: 'Untitled', bpm: 120, beats: 4, key: 0, scale: '', notes: [], inst: {}});
/* whatever was read from a file or a save, made a song or refused: nothing in it is trusted */
const MAXNOTES = 20000;
function clean(o) {
	if (!o || typeof o != 'object' || !Array.isArray(o.notes)) throw new Error('This is not a song of Sequencer\'s.');
	const S = fresh();
	if (typeof o.title == 'string') S.title = o.title.replace(/[\u0000-\u001f]/g, ' ').slice(0, 80) || 'Untitled';
	if (isFinite(o.bpm)) S.bpm = clamp(Math.round(+o.bpm), 30, 300);
	if (isFinite(o.beats)) S.beats = clamp(Math.round(+o.beats), 2, 7);
	if (isFinite(o.key)) S.key = clamp(Math.round(+o.key), 0, 11);
	if (typeof o.scale == 'string' && o.scale in SCALES) S.scale = o.scale;
	for (const n of o.notes.slice(0, MAXNOTES)) {
		if (!n || !BY[n.i] || !isFinite(n.n) || !isFinite(n.t) || !isFinite(n.d)) continue;
		const q = x => Math.round(x * 960) / 960, t = q(+n.t), d = q(+n.d); if (t < 0 || t > 40000 || d <= 0) continue;
		const p = Math.round(+n.n); if (n.i == 'drums' ? !DRUM[p] : p < LO || p > HI) continue;
		S.notes.push({i: n.i, n: p, t, d: Math.min(d, 64), v: isFinite(n.v) ? clamp(Math.round(+n.v * 100) / 100, 0.05, 1) : 0.8});
	}
	if (o.inst && typeof o.inst == 'object') for (const I of INSTRUMENTS) { const s = o.inst[I.id]; if (s && typeof s == 'object') S.inst[I.id] = {vol: isFinite(s.vol) ? clamp(+s.vol, 0, 1.5) : 1, mute: !!s.mute, solo: !!s.solo} }
	return S;
}
const copy = S => JSON.parse(JSON.stringify(S));
const lengthOf = S => S.notes.reduce((m, n) => Math.max(m, n.t + n.d), 0);
/* its length in whole bars (at least one), in beats: where it ends, and where a loop turns round */
const barsOf = S => Math.max(1, Math.ceil(lengthOf(S) / S.beats - 1e-9)) * S.beats;
const secondsOf = S => barsOf(S) * 60 / S.bpm;
const stateOf = (S, id) => S.inst[id] || {vol: 1, mute: false, solo: false};
const heard = (S, id) => { const st = stateOf(S, id), solo = INSTRUMENTS.some(I => stateOf(S, I.id).solo); return solo ? st.solo : !st.mute };

/* ---------- its notes as calls to the instruments ---------- */
/* the song as what is to be played, in order of time: {t and d in beats, i, ns (the notes: one, or a chord's), v}. Notes of a
   chord instrument that start together and are as long are one chord; muted instruments are left out. */
function events(S) {
	const out = [], chords = new Map();
	for (const n of S.notes) {
		const I = BY[n.i]; if (!I || !heard(S, n.i)) continue; const v = n.v * I.lvl * stateOf(S, n.i).vol;
		if (I.how == 'chord') { const k = n.i + '|' + n.t + '|' + n.d; let e = chords.get(k); if (!e) { e = {t: n.t, d: n.d, i: n.i, ns: [], v: 0}; chords.set(k, e); out.push(e) } if (!e.ns.includes(n.n)) e.ns.push(n.n); e.v = Math.max(e.v, v) }
		else out.push({t: n.t, d: n.d, i: n.i, ns: [n.n], v});
	}
	for (const e of out) e.ns.sort((a, b) => a - b);
	return out.sort((a, b) => a.t - b.t || a.i.localeCompare(b.i) || a.ns[0] - b.ns[0]);
}
/* plays one of them on the instruments V (instruments.js voices) at the time `at` (seconds), a beat being `beat` seconds long */
function play(V, e, at, beat) {
	const I = BY[e.i], d = e.d * beat, n = e.ns[0];
	if (I.how == 'drums') { const D = DRUM[n]; if (!D) return; if (D.fn == 'hat') V.hat(at, e.v, !!D.open); else if (D.fn == 'tom') V.tom(at, D.tom, e.v); else V[D.fn](at, e.v); return }
	if (I.how == 'hit') { V[I.fn](at, n, e.v, 0); return }
	if (I.how == 'chord') { V[I.fn](at, I.fn == 'chug' ? e.d : d, e.ns, e.v); return }
	if (I.fn == 'lead') V.lead(at, d, n, e.v, I.kind || undefined); else if (I.fn == 'arp') V.arp(at, d, n, e.v, 0, I.kind || undefined, 0.6); else V[I.fn](at, d, n, e.v);
}
const LEVEL = 0.5, TAIL = 2.5;   /* (the instruments' own level in Rifthelm; the seconds a file rings on after its last bar) */
/* the whole song played into a context from its start (an offline one: a file's sound). Gives the instruments. */
function playAll(C, voices, S, t0) {
	const V = voices(C, C.destination), beat = 60 / S.bpm; V.tempo({bpm: S.bpm}); V.mus.gain.value = LEVEL;
	for (const e of events(S)) play(V, e, (t0 || 0) + e.t * beat, beat);
	return V;
}

/* ---------- bytes ---------- */
const utf8 = s => { if (typeof TextEncoder != 'undefined') return new TextEncoder().encode(s); return Uint8Array.from(Buffer.from(s, 'utf8')) };
const text = b => { if (typeof TextDecoder != 'undefined') return new TextDecoder('utf-8').decode(b); return Buffer.from(b).toString('utf8') };
const join = parts => { const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length } return out };
const ascii = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255);
const str = (b, o, n) => { let s = ''; for (let i = 0; i < n && o + i < b.length; i++) s += String.fromCharCode(b[o + i]); return s };
const u32be = v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255], u16be = v => [v >>> 8 & 255, v & 255];
const u32le = v => [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255], u16le = v => [v & 255, v >>> 8 & 255];
const rd32be = (b, o) => (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0, rd32le = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64(b) { let s = ''; for (let i = 0; i < b.length; i += 3) { const x = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); s += B64[x >> 18] + B64[x >> 12 & 63] + (i + 1 < b.length ? B64[x >> 6 & 63] : '=') + (i + 2 < b.length ? B64[x & 63] : '=') } return s }
function unb64(s) { s = s.replace(/[^A-Za-z0-9+/]/g, ''); const out = new Uint8Array(Math.floor(s.length * 3 / 4)); let o = 0; for (let i = 0; i + 1 < s.length; i += 4) { const x = B64.indexOf(s[i]) << 18 | B64.indexOf(s[i + 1]) << 12 | (i + 2 < s.length ? B64.indexOf(s[i + 2]) << 6 : 0) | (i + 3 < s.length ? B64.indexOf(s[i + 3]) : 0); out[o++] = x >> 16 & 255; if (i + 2 < s.length) out[o++] = x >> 8 & 255; if (i + 3 < s.length) out[o++] = x & 255 } return out.subarray(0, o) }
/* the song as it is kept inside a WAV or an MP3 */
const MARK = 'RudolfSequencer';
const pack = S => utf8(JSON.stringify(clean(S)));
const unpack = b => { let o; try { o = JSON.parse(text(b)) } catch (e) { throw new Error('The song kept in this file is damaged.') } return clean(o) };

/* ---------- MIDI ---------- */
const PPQ = 480;
const vlq = v => { const out = [v & 127]; while (v >>= 7) out.unshift(v & 127 | 128); return out };
/* a standard MIDI file (format 1): a first track with the tempo, the bar and the title, then one track for each instrument
   that has notes, named 'Sequencer: ID' so that this program finds its own instrument again, with the General MIDI program
   nearest to it for every other program. The drums are on channel 10, as MIDI has them. */
function toMidi(S) {
	S = clean(S); const tracks = [], meta = (type, bytes) => [0, 255, type, ...vlq(bytes.length), ...bytes];
	const us = Math.round(60e6 / S.bpm), name = Array.from(utf8(S.title));
	tracks.push([...meta(3, name), ...meta(88, [S.beats, 2, 24, 8]), ...meta(81, [us >> 16 & 255, us >> 8 & 255, us & 255]), ...meta(47, [])]);
	let ch = 0;
	for (const I of INSTRUMENTS) {
		const ns = S.notes.filter(n => n.i == I.id); if (!ns.length) continue;
		const c = I.id == 'drums' ? 9 : ch == 9 ? ++ch : ch; if (I.id != 'drums') ch = (ch + 1) % 16;
		const ev = []; for (const n of ns) { const a = Math.round(n.t * PPQ), b = Math.max(a + 1, Math.round((n.t + n.d) * PPQ)); ev.push([a, 1, n.n, Math.max(1, Math.round(n.v * 127))]); ev.push([b, 0, n.n, 0]) }
		ev.sort((x, y) => x[0] - y[0] || x[1] - y[1]);   /* (at the same moment a note's end comes before the next one's start) */
		const st = stateOf(S, I.id), tr = [...meta(3, Array.from(ascii('Sequencer: ' + I.id)))];
		if (I.id != 'drums') tr.push(0, 0xC0 | c, I.gm);
		tr.push(0, 0xB0 | c, 7, clamp(Math.round(st.vol * 100), 0, 127));
		let at = 0; for (const [t, on, n, v] of ev) { tr.push(...vlq(t - at), (on ? 0x90 : 0x80) | c, n, v); at = t }
		tr.push(0, 255, 47, 0); tracks.push(tr);
	}
	const out = [ascii('MThd'), Uint8Array.from([...u32be(6), ...u16be(1), ...u16be(tracks.length), ...u16be(PPQ)])];
	for (const t of tracks) out.push(ascii('MTrk'), Uint8Array.from(u32be(t.length)), Uint8Array.from(t));
	return join(out);
}
/* any standard MIDI file (format 0 or 1) as a song. Kept: the notes with their loudness, the first tempo, the bar, the title,
   each track's volume. Not kept, and said in `lost`: later changes of tempo, bends, pedals and the like. */
function fromMidi(b) {
	if (!(b instanceof Uint8Array)) b = new Uint8Array(b);
	if (str(b, 0, 4) != 'MThd' || b.length < 14) throw new Error('This is not a MIDI file.');
	const ntr = b[10] << 8 | b[11], div = b[12] << 8 | b[13]; if (div & 0x8000) throw new Error('This MIDI file counts time in film frames, which Sequencer does not read.');
	const S = fresh(), lost = new Set(); let o = 8 + rd32be(b, 4), tempo = null, own = 0; const prog = new Array(16).fill(0), raw = [], tempos = new Set();
	for (let k = 0; k < ntr && o + 8 <= b.length; k++) {
		if (str(b, o, 4) != 'MTrk') { o += 8 + rd32be(b, o + 4); continue }
		const end = Math.min(b.length, o + 8 + rd32be(b, o + 4)); let p = o + 8, t = 0, run = 0, mine = null; const open = {}, tp = prog.slice(), tv = {};
		const num = () => { let v = 0; for (let i = 0; i < 4 && p < end; i++) { const c = b[p++]; v = v << 7 | c & 127; if (!(c & 128)) break } return v };
		while (p < end) {
			t += num(); let s = b[p]; if (s & 128) p++; else s = run;
			if (s == 255) { const type = b[p++], n = num();
				if (type == 81 && n == 3) { const us = b[p] << 16 | b[p + 1] << 8 | b[p + 2]; if (us > 0) { tempos.add(us); if (tempo == null) tempo = us } }
				else if (type == 88 && n >= 2 && !S.sig) { S.sig = 1; S.beats = clamp(Math.round(b[p] * 4 / Math.pow(2, b[p + 1])), 2, 7) }
				else if (type == 3) { const nm = text(b.subarray(p, p + n)); const m = /^Sequencer: ([a-z]+)$/.exec(nm); if (m && BY[m[1]]) { mine = m[1]; own++ } else if (k == 0 && nm.trim() && S.title == 'Untitled') S.title = nm.trim() }
				p += n; if (type == 47) break; continue }
			if (s == 240 || s == 247) { p += num(); continue }
			run = s; const hi = s & 240, c = s & 15;
			if (hi == 0xC0) { tp[c] = b[p++]; prog[c] = tp[c]; continue } if (hi == 0xD0) { p++; continue }
			const d1 = b[p++], d2 = b[p++];
			if (hi == 0x90 && d2 > 0) { (open[c + ':' + d1] = open[c + ':' + d1] || []).push([t, d2]) }
			else if (hi == 0x80 || hi == 0x90) { const q = open[c + ':' + d1]; if (q && q.length) { const [a, v] = q.shift(); raw.push({c, n: d1, a, b: t, v, mine, p: tp[c], k}) } }
			else if (hi == 0xB0) { if (d1 == 7) tv[c] = d2; else if (d1 == 64 && d2 >= 64) lost.add('the sustain pedal') }
			else if (hi == 0xE0) lost.add('pitch bends');
		}
		for (const r of raw) if (r.k == k && r.vol == null) r.vol = tv[r.c] == null ? null : tv[r.c];
		o = end;
	}
	if (tempos.size > 1) lost.add('changes of tempo (the first is kept)');
	if (tempo) S.bpm = clamp(Math.round(60e6 / tempo), 30, 300);
	delete S.sig; let low = 0, high = 0, many = 0;
	for (const r of raw) {
		const i = r.mine || (r.c == 9 ? 'drums' : ofProgram(r.p)); let n = r.n;
		if (i == 'drums') n = drumOf(n); else { while (n < LO) { n += 12; low++ } while (n > HI) { n -= 12; high++ } }
		if (S.notes.length >= MAXNOTES) { many++; continue }
		S.notes.push({i, n, t: r.a / div, d: Math.max(1 / 16, (r.b - r.a) / div), v: clamp(r.v / 127, 0.05, 1)});
		if (r.vol != null && !S.inst[i]) S.inst[i] = {vol: clamp(r.vol / 100, 0, 1.5), mute: false, solo: false};
	}
	if (low || high) lost.add('the octave of ' + (low + high) + ' notes outside C1 to B7 (moved inside)');
	if (many) lost.add(many + ' notes past the first ' + MAXNOTES);
	if (!S.notes.length) throw new Error('This MIDI file has no notes in it.');
	const out = clean(S); out.lost = [...lost]; out.own = own > 0; return out;
}

/* ---------- WAV ---------- */
/* 16-bit sound (left and right as numbers from -1 to 1) as a WAV file; with a song, the song is kept in a chunk of its own
   ('rSEQ') after the sound, which players pass over */
function toWav(L, R, rate, S) {
	const n = L.length, pcm = new Uint8Array(n * 4), dv = new DataView(pcm.buffer);
	for (let i = 0; i < n; i++) { dv.setInt16(i * 4, Math.round(clamp(L[i], -1, 1) * 32767), true); dv.setInt16(i * 4 + 2, Math.round(clamp(R[i], -1, 1) * 32767), true) }
	const parts = [ascii('WAVE'), ascii('fmt '), Uint8Array.from([...u32le(16), ...u16le(1), ...u16le(2), ...u32le(rate), ...u32le(rate * 4), ...u16le(4), ...u16le(16)]), ascii('data'), Uint8Array.from(u32le(pcm.length)), pcm];
	if (S) { const j = pack(S); parts.push(ascii('rSEQ'), Uint8Array.from(u32le(j.length)), j); if (j.length & 1) parts.push(new Uint8Array(1)) }
	const body = join(parts);
	return join([ascii('RIFF'), Uint8Array.from(u32le(body.length)), body]);
}
function songInWav(b) {
	if (!(b instanceof Uint8Array)) b = new Uint8Array(b);
	if (str(b, 0, 4) != 'RIFF' || str(b, 8, 4) != 'WAVE') throw new Error('This is not a WAV file.');
	for (let o = 12; o + 8 <= b.length;) { const id = str(b, o, 4), n = rd32le(b, o + 4); if (id == 'rSEQ') return unpack(b.subarray(o + 8, Math.min(b.length, o + 8 + n))); o += 8 + n + (n & 1) }
	throw new Error('This WAV file has sound in it but no notes: only a WAV saved by Sequencer can be opened as a song.');
}

/* ---------- MP3 ---------- */
/* the tag at the front of an MP3 (ID3v2.3): its title, and the song in a text frame of its own, which players pass over */
const sync = v => [v >> 21 & 127, v >> 14 & 127, v >> 7 & 127, v & 127];
function id3(S) {
	const frame = (id, body) => join([ascii(id), Uint8Array.from([...u32be(body.length), 0, 0]), body]);
	const t = utf8(clean(S).title), frames = join([frame('TIT2', join([Uint8Array.from([3]), t])), frame('TXXX', join([Uint8Array.from([0]), ascii(MARK), Uint8Array.from([0]), ascii(b64(pack(S)))]))]);
	return join([ascii('ID3'), Uint8Array.from([3, 0, 0, ...sync(frames.length)]), frames]);
}
/* an MP3: the tag, then the sound as the encoder made it */
const toMp3 = (frames, S) => join(S ? [id3(S), ...frames] : frames);
function songInMp3(b) {
	if (!(b instanceof Uint8Array)) b = new Uint8Array(b);
	const none = () => new Error('This MP3 file has sound in it but no notes: only an MP3 saved by Sequencer can be opened as a song.');
	if (str(b, 0, 3) != 'ID3') { if (b.length > 2 && b[0] == 255 && (b[1] & 224) == 224) throw none(); throw new Error('This is not an MP3 file.') }
	const end = Math.min(b.length, 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]));
	for (let o = 10; o + 10 <= end;) { const id = str(b, o, 4), n = b[3] == 4 ? (b[o + 4] << 21 | b[o + 5] << 14 | b[o + 6] << 7 | b[o + 7]) : rd32be(b, o + 4); if (!/^[A-Z0-9]{4}$/.test(id) || n <= 0) break;
		if (id == 'TXXX' && str(b, o + 11, MARK.length) == MARK && b[o + 11 + MARK.length] == 0) return unpack(unb64(str(b, o + 12 + MARK.length, n - 2 - MARK.length)));
		o += 10 + n }
	throw none();
}
/* what a file is, by its first bytes (its name may say anything) */
function kindOf(b) {
	if (str(b, 0, 4) == 'MThd') return 'mid'; if (str(b, 0, 4) == 'RIFF' && str(b, 8, 4) == 'WAVE') return 'wav';
	if (str(b, 0, 3) == 'ID3' || (b.length > 2 && b[0] == 255 && (b[1] & 224) == 224)) return 'mp3';
	if (b[0] == 123) return 'json'; return '';
}
/* any file this program opens, as a song */
function open(b) {
	if (!(b instanceof Uint8Array)) b = new Uint8Array(b);
	const k = kindOf(b);
	if (k == 'mid') return fromMidi(b); if (k == 'wav') return songInWav(b); if (k == 'mp3') return songInMp3(b); if (k == 'json') return unpack(b);
	throw new Error('Sequencer opens MIDI files, and WAV and MP3 files that it saved itself. This file is none of those.');
}
const fileName = (S, ext) => (S.title.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-') || 'song') + '.' + ext;

const RSong = {INSTRUMENTS, BY, DRUMS, DRUM, drumOf, ofProgram, NAMES, noteName, SCALES, inScale, LO, HI, MAXNOTES, fresh, clean, copy, lengthOf, barsOf, secondsOf, stateOf, heard,
	events, play, playAll, LEVEL, TAIL, PPQ, toMidi, fromMidi, toWav, songInWav, id3, toMp3, songInMp3, kindOf, open, fileName, pack, unpack, b64, unb64, MARK};
if (typeof module != 'undefined' && module.exports) module.exports = RSong; else root.RSong = RSong;
})(typeof self != 'undefined' ? self : this);
