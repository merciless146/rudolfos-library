/* ===== Rifthelm: music, made here with Web Audio (no sound files) =====
   Synthwave of the game's own (the owner, 2026-12-25): slow, wistful pieces for idling and travel, and fast ones for fights.
   (Its third round, the same day.) The quiet pieces each have a form and instruments of their own (Long Way Home: an electric
   piano and a saw lead over a soft kit; Parking Orbit: a harp, a whistle and hollow drums, no kit; Night Side: a muted pluck,
   a square lead and a swaying kit), and each comes in on its low instruments (a drone, low pads, the bass), the bells and
   snare taps arriving towards the middle. The fighting pieces are darker and played as a rock band would: distorted guitars
   (palm-muted chugs and power chords, double tracked), a lead guitar, a driven bass and punk drums, over low pads.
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
	half: {k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...', v: 0.9},
	/* a band's: a rock beat, punk's two-beat, a d-beat and a fast one */
	rock: {k: 'x.....x.x.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', v: 1},
	punk: {k: 'x...x...x...x...', s: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.', v: 1},
	dbeat: {k: 'x..xx...x..xx...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xo', v: 1},
	blast: {k: 'x.x.x.x.x.x.x.x.', s: '..x...x...x...x.', h: 'x.xxx.xxx.xxx.xo', v: 1}};
/* a synth fight's (Dead Reckoning): the kick off the beat, 3 + 3 + 2; the same with a push; a heartbeat for its breaks; and the fast ones */
Object.assign(DR, {
	roll: {k: 'x..x..x...x..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', v: 1},
	push: {k: 'x..x..x.x..x..x.', s: '....x.......x...', h: '..x...x...x...x.', v: 1},
	heart: {k: 'x.....x...x.....', h: '....x.......x...', v: 0.9},
	rush: {k: 'x..x..x.x.xx..x.', s: '....x..x.x..x...', h: 'xxxxxxoxxxxxxxox', v: 1},
	storm: {k: 'x.x...x.x.xx..x.', s: '....x.......x.xx', h: 'x.oxx.oxx.oxx.ox', v: 1},
	pound: {k: 'x...x...x...x...', h: '..x...x...x...x.', v: 1}});
/* Above the Asteroids' (a quiet piece written at half its felt pace: a step here is an eighth of its 140): a slow kick alone; its kit, the
   kick off the beat and a rim on two and four; and a barer one */
Object.assign(DR, {
	pulse: {k: 'x...x...x...x...', h: '................', v: 0.5},
	glide: {k: 'x..x.x..x..x...x', r: '..x...x...x...x.', h: 'xxx.xxx.xxx.xxxo', v: 0.6},
	under: {k: 'x..x.x..x..x.x.x', r: '......x.......x.', h: '..x...x...x...x.', v: 0.6}});
const HIGH = {rock: 'dbeat', punk: 'blast', roll: 'rush', push: 'storm', heart: 'pound'};
const sixteenths = f => Array.from({length: 16}, (_, i) => [i / 4, f(i), 0.21, i % 4 == 0 ? 1 : 0.8]);
const gallop = [0, 1, 2, 3].flatMap(b => [[b, 0, 0.42, 1], [b + 0.5, 0, 0.2, 0.8], [b + 0.75, 12, 0.2, 0.85]]);
const eighths = Array.from({length: 8}, (_, i) => [i / 2, 0, 0.42, i % 2 ? 0.75 : 1]);
/* a section's letters: n a low drone, P the pads low, p the pads, y keys, b bass, a arpeggio, l lead, h its harmony, d drums
   (its kit), t snare taps, o hollow drums, e bells, i the airy pad, c a crash at its start, r a riser through its last bar;
   q (a synth fight's) the one high note that pulses through it all.
   A quiet piece comes in low (drone, low pads, bass, then its own middle instrument), gathers towards the middle, where the
   bells, the taps and the lead arrive for the first chorus; a verse, a bridge on other chords, the chorus again and fuller,
   with the lead in harmony; and out as it came in. Each piece has its own (FORMS) */
const FORMS = {
	home: k => [['n', 'A', 4], ['nP', 'A', 4], ['nPb', 'A', 8], ['Pby', 'A', 8], ['Pbyo', 'B', 8], ['pbya', 'A', 8], ['pbyad', 'A', 8, k], ['pbaeltodc', 'A', 8, k, 'A'], ['pbaltod', 'B', 8, k, 'B'], ['pbye', 'A', 8],
		['pailr', 'C', 8, null, 'C'], ['pbalhtoidc', 'A', 8, k, 'A2'], ['pbalhtod', 'B', 8, k, 'B'], ['pbyalted', 'A', 8, k, 'A'], ['Pbyo', 'B', 8], ['nPy', 'A', 4], ['nP', 'A', 4], ['n', 'A', 4]],
	orbit: () => [['n', 'A', 4], ['nP', 'A', 8], ['nPo', 'A', 8], ['Pbo', 'B', 8], ['Pbao', 'A', 8], ['pbaoe', 'A', 8], ['pbaloteic', 'A', 8, null, 'A'], ['pbalot', 'B', 8, null, 'B'], ['pbae', 'A', 8],
		['pailr', 'C', 8, null, 'C'], ['pbalhotic', 'A', 8, null, 'A2'], ['pbalhot', 'B', 8, null, 'B'], ['Pbao', 'A', 8], ['nPo', 'A', 4], ['n', 'A', 4]],
	night: k => [['n', 'A', 4], ['nb', 'A', 4], ['nPb', 'A', 8], ['nPbo', 'A', 8], ['Pbo', 'B', 4], ['Pbao', 'B', 8], ['Pbaod', 'A', 8, k], ['pbaode', 'A', 8, k], ['pbaltodc', 'A', 8, k, 'A'], ['pbaltod', 'B', 8, k, 'B'], ['pbae', 'A', 8],
		['pailr', 'C', 8, null, 'C'], ['pbalhtoidc', 'A', 8, k, 'A2'], ['pbalhtod', 'B', 8, k, 'B'], ['pbaltedc', 'A', 8, k, 'A'], ['pbalhtod', 'B', 8, k, 'B'], ['Pbao', 'A', 8], ['nPb', 'A', 8], ['n', 'A', 4]]};
/* (Ascension) the cover's: its sequence comes in low after the drone, pads and bass, and stays to the end */
FORMS.ascend = k => [['n', 'A', 4], ['nP', 'A', 4], ['nPb', 'A', 4], ['Pba', 'A', 8], ['Pbao', 'B', 8], ['pbaod', 'A', 8, k], ['pbaoltedc', 'A', 8, k, 'A'], ['pbaltod', 'B', 8, k, 'B'], ['pbae', 'A', 8],
	['pailr', 'C', 8, null, 'C'], ['pbalhtoidc', 'A', 8, k, 'A2'], ['pbalhtod', 'B', 8, k, 'B'], ['pbaod', 'A', 8, k], ['Pbao', 'A', 8], ['nPa', 'A', 4], ['n', 'A', 4]];
/* (Above the Asteroids, as re-made 2026-12-28) a drone piece at double time: a slow kick alone first, the whole kit and the sequence
   after a fifth of the way, a stark stretch of bass and drums before the bridge, and its kits by name */
FORMS.above = () => [['n', 'A', 4], ['nP', 'A', 4], ['nPb', 'A', 8], ['nPbod', 'B', 8, 'pulse'], ['Pbaod', 'A', 8, 'glide'], ['pbaode', 'B', 8, 'glide'], ['pbaoltdic', 'A', 8, 'glide', 'A'], ['pbaltod', 'B', 8, 'glide', 'B'],
	['nbod', 'A', 8, 'under'], ['pailr', 'C', 8, null, 'C'], ['pbalhtoidc', 'A', 8, 'glide', 'A2'], ['pbalhtod', 'B', 8, 'glide', 'B'], ['Pbaod', 'A', 8, 'glide'], ['nPb', 'A', 4], ['n', 'A', 4]];
/* a fighting piece's: an introduction (skipped when a fight begins), then round and round. l: the melody plays at medium too */
const fight = (k1, k2) => [['Pb', 'A', 4], ['', 'A', 8, k1], ['l', 'A', 8, k1], ['l', 'B', 8, k2], ['', 'A', 8, k1], ['l', 'C', 8, k2], ['l', 'B', 8, k2], ['l', 'A', 8, k1], ['', 'C', 8, k2], ['l', 'B', 8, k2], ['', 'A', 8, k1], ['l', 'C', 8, k1], ['l', 'B', 8, k2], ['l', 'A', 8, k2]];
/* a synth fight's (Dead Reckoning): as a band's, with two breaks (x), where the drums fall back to a heartbeat, the sequence is left
   almost alone and a riser brings the rest back in */
const fightSynth = (k1, k2) => [['P', 'A', 4], ['', 'A', 8, k1], ['l', 'A', 8, k1], ['l', 'B', 8, k2], ['x', 'C', 4, 'heart'], ['', 'A', 8, k1], ['l', 'C', 8, k2], ['l', 'B', 8, k2], ['', 'A', 8, k1], ['x', 'B', 4, 'heart'], ['l', 'A', 8, k2], ['l', 'C', 8, k1], ['', 'B', 8, k2],
	['l', 'A', 8, k1], ['l', 'C', 8, k2], ['l', 'B', 8, k2]];
/* a band's parts: the chug (palm-muted, by level: x loud, g soft), the power chords' hits [beat, beats], the bass */
const CHUG = {a: ['x...x...x...x...', 'x.g.x.g.x.g.x.g.', 'xgg.xgg.xgg.xggg'], b: ['x.....x.x.......', 'x.gxg.x.x.gxg.x.', 'x.gxg.xgx.gxg.xg'], c: ['x...x...x...x...', 'xg..xg..xg..xg..', 'xgxgxgxgxgxgxgxg']};
/* (the owner, 2026-12-26) who a piece is by, shown with its name as it begins ("Now Playing:", hud.js). The game's own pieces are
   by OWN. A piece made from someone else's sample or melody, with their leave, is named after it with "(Remix)" or "(Cover)" at
   the end, and its `artist` is the original's: {name: 'Their Tune (Remix)', artist: 'Their Name'}. */
const OWN = 'Rifthelm';
/* a cover's original artist, as they are to be credited */
const COVER = {ascend: 'hijaq'};   /* (the owner, 2026-12-26: "Their name is 'hijaq.'") */
const TRACKS = [
	{id: 'home', name: 'Long Way Home', artist: OWN, mood: 'ambient', bpm: 84, root: 33,
		prog: {A: [0, 5, 2, 6], B: [3, 5, 0, 6], C: [5, 6, 0, 0]}, bass: [[0, 0, 2.7, 1], [3, 0, 0.9, 0.7]], arp: {step: 0.5, seq: [0, 1, 2, 3, 2, 1, 2, 1], v: 0.7},
		keys: [[0, 1.4, 0.9], [1.5, 0.9, 0.6], [2.5, 1.4, 0.75]],
		bell: [[1, 4], [2.5, 5], [3.5, 3]], hol: [[0.75, 0, 0.8], [1.5, 2, 0.6], [2.75, 0, 0.8], [3.5, 2, 0.6]], tap: '....x..g....x.g.',
		lead: {A: ['0:11:2 2:10:1 3:9:1', '0:9:3 3:7:1', '0:13:2 2:11:1 3:13:1', '0:10:4'], A2: ['0:14:1.5 1.5:13:.5 2:11:2', '0:12:2 2:14:1 3:12:1', '0:13:1 1:11:1 2:9:2', '0:10:2 2:8:1 3:10:1'],
			B: ['0:10:1.5 1.5:12:1.5 3:14:1', '0:12:3 3:11:1', '0:11:2 2:9:2', '0:8:2 2:10:2'], C: ['0:9:2 2:12:2', '0:10:2 2:13:2', '0:14:4', '0:11:2 2:9:2']},
		form: FORMS.home('soft')},
	{id: 'orbit', name: 'Parking Orbit', artist: OWN, mood: 'ambient', bpm: 72, root: 38, lo: 12, ao: 24, leadKind: 'sine', arpKind: 'harp', holV: 1.25,
		prog: {A: [0, 5, 2, 6], B: [0, 3, 5, 4], C: [5, 2, 6, 0]}, bass: [[0, 0, 3.6, 1]], arp: {step: 0.5, seq: [0, 2, 1, 3, 2, 4, 3, 2], v: 0.65},
		bell: [[0.5, 5], [2, 4], [3, 3]], hol: [[1, 0, 0.8], [2.5, 2, 0.6], [3.5, 0, 0.7]], tap: '....g.......x..g',
		lead: {A: ['0:11:3 3:10:1', '0:9:2 2:7:2', '0:11:1.5 1.5:13:1.5 3:11:1', '0:10:4'], A2: ['0:14:2 2:11:2', '0:12:1.5 1.5:14:1.5 3:12:1', '0:11:2 2:9:2', '0:10:3 3:8:1'],
			B: ['0:14:2 2:11:2', '0:12:3 3:10:1', '0:9:2 2:12:2', '0:8:4'], C: ['0:9:2 2:12:2', '0:11:3 3:9:1', '0:10:2 2:13:2', '0:11:4']},
		form: FORMS.orbit()},
	{id: 'night', name: 'Night Side', artist: OWN, mood: 'ambient', bpm: 92, root: 30, ao: 24, leadKind: 'square', arpKind: 'mute',
		prog: {A: [0, 2, 6, 5], B: [5, 6, 0, 0], C: [3, 5, 6, 6]}, bass: [[0, 0, 1.4, 1], [1.5, 0, 0.9, 0.7], [2.5, 0, 1.4, 0.85]], arp: {step: 0.25, seq: [0, -1, 2, -1, 1, -1, 3, -1, 2, -1, 1, -1, 2, -1, 4, -1], v: 0.6},
		bell: [[0.75, 5], [1.75, 4], [3.25, 5]], hol: [[0.5, 0, 0.8], [1.25, 0, 0.5], [2.5, 2, 0.8], [3.75, 0, 0.6]], tap: '....x.g.....x..g',
		lead: {A: ['0:11:2 2:9:2', '0:13:3 3:11:1', '0:10:2 2:8:2', '0:9:1 1:7:3'], A2: ['0:14:2 2:11:2', '0:16:1.5 1.5:13:1.5 3:11:1', '0:15:2 2:13:2', '0:14:1 1:12:3'],
			B: ['0:14:2 2:12:2', '0:13:2 2:10:2', '0:11:4', '2:9:1 3:10:1'], C: ['0:10:2 2:12:2', '0:14:2 2:12:2', '0:13:4', '0:15:2 2:13:2']},
		form: FORMS.night('sway')},
	/* (the owner, 2026-12-26) Ascension: a cover of hijaq's demo, "just turn it on and make something." (a friend of the owner's), used with their leave
	   and credited to them. Its sequence, as measured from the demo: one figure to a beat (a note held half the beat, then two
	   quick ones), C G B four times, then E G B four times, and so on round; later over F (F C E) and D (D A C); the demo's
	   bass a held note under each. Here "lowered by an octave, the tempo the same" (the owner): the demo's figures are 0.87 s
	   apart (138 beats a minute counted in halves, 69 counted as here), and its C3 G3 B3 is played as C2 G2 B2. Around it,
	   the game's own quiet-piece style: drone, pads, hollow drums, a soft kit, bells, and a lead of the game's own over the
	   choruses. Key: A minor, so C is its degree 2, D 3, E 4, F 5. */
	{id: 'ascend', name: 'Ascension (Cover)', artist: COVER.ascend, mood: 'ambient', bpm: 69, root: 33, ao: 24,
		prog: {A: [2, 4, 2, 4], B: [5, 2, 5, 2], C: [3, 2, 4, 5]}, bass: [[0, -12, 3.7, 1]], bassMin: 24, arp: {v: 0.75},
		motif: {2: [2, 6, 8], 4: [4, 6, 8], 5: [5, 9, 11], 3: [3, 7, 9]}, motifAt: [[0, 0, 0.5], [0.5, 1, 0.25], [0.75, 2, 0.25]],
		bell: [[0.5, 4], [1.5, 5], [3, 3]], hol: [[1, 0, 0.8], [2.5, 2, 0.6], [3.5, 0, 0.7]], tap: '....x.......x.g.',
		lead: {A: ['0:11:2 2:10:1 3:8:1', '0:8:3 3:6:1', '0:9:2 2:11:1 3:13:1', '0:11:4'], A2: ['0:13:1.5 1.5:11:.5 2:9:2', '0:11:2 2:8:2', '0:13:1 1:14:1 2:16:2', '0:13:2 2:11:2'],
			B: ['0:9:2 2:7:2', '0:9:3 3:6:1', '0:9:1.5 1.5:11:1.5 3:12:1', '0:13:4'], C: ['0:7:2 2:10:2', '0:9:2 2:6:2', '0:8:2 2:11:2', '0:12:2 2:9:2']},
		form: FORMS.ascend('soft')},
	/* (the owner, 2026-12-27; re-made whole 2026-12-28: "a complete re-work, with a key change to B minor and a bit faster pace")
	   Above the Asteroids: an answer to "Below the Asteroids" by RealX (Jon H Haraldsson), a released song, after a fan's remix of it
	   the owner gave as "MUCH closer to what we are trying to create" (AlienHand's). What it keeps of the remix is its character, by
	   measuring it: B minor held like a drone with few changes of chord, a heavy bass that never lets go, a driving beat with the kick off
	   the beat (134 there; 140 here, written as 70 so that a quiet piece's rules hold), a slow melody of long clear notes, a stark
	   stretch of bass and drums alone, a break before the last and fullest part. The chords, the sequence, the bass line, the drum
	   patterns and the melody are the game's own: none of the song's or the remix's tune or sound is in it.
	   sub: its bass is the deep one (V.sub); arp.mask: the sequence's rests (32 steps a bar) */
	{id: 'above', name: 'Above the Asteroids', artist: OWN + ', inspired by RealX', mood: 'ambient', bpm: 70, root: 35, ao: 24, arpKind: 'seq', leadKind: 'glass', sub: true,
		prog: {A: [0, 0, 5, 3], B: [5, 6, 0, 0], C: [3, 5, 6, 4]},
		bass: [[0, 0, 0.7, 0.8], [0.75, 0, 0.2, 0.55], [1, 0, 0.45, 0.68], [1.5, 0, 0.45, 0.6], [2, 0, 0.7, 0.76], [2.75, 0, 0.2, 0.55], [3, 0, 0.45, 0.68], [3.5, 12, 0.45, 0.48]],
		arp: {step: 0.125, seq: [0, 0, 3, 0, 2, 0, 3, 1, 0, 0, 4, 0, 2, 3, 1, 0, 0, 0, 3, 0, 2, 0, 5, 3, 0, 4, 3, 2, 1, 3, 2, 0], v: 0.42,
			mask: 'x.xxx.x.x.xx.xx.x.xxx.x.xxx.x.xx', acc: [0, 6, 10, 16, 22, 26]},
		bell: [[0.5, 3], [1.75, 5], [3.25, 4]], hol: [[0, 0, 0.8], [0.75, 2, 0.5], [1.5, 0, 0.6], [2.5, 2, 0.7], [3.25, 1, 0.5]], tap: '..x...x...x..gx.',
		lead: {A: ['0:11:4', '0:9:3 3:10:1', '0:12:2 2:9:2', '0:10:4', '0:7:2 2:11:2', '0:9:1 1:11:3', '0:12:3 3:11:1', '0:10:2 2:7:2'],
			A2: ['0:14:4', '0:11:2 2:14:2', '0:12:2 2:14:2', '0:14:1 1:12:3', '0:11:2 2:9:2', '0:13:1 1:14:3', '0:16:3 3:14:1', '0:12:2 2:10:2'],
			B: ['0:12:4', '0:13:2 2:10:2', '0:11:4', '0:9:2 2:7:2', '0:9:2 2:12:2', '0:13:3 3:12:1', '0:11:1 1:14:3', '0:11:4'],
			C: ['0:10:4', '0:9:4', '0:8:4', '0:8:2 2:11:2', '0:12:4', '0:14:4', '0:13:2 2:15:2', '0:15:2 2:13:2']},
		form: FORMS.above()},
	{id: 'burn', name: 'Burn Vector', artist: OWN, mood: 'combat', rock: true, bpm: 128, root: 28, lo: 12, leadKind: 'gtr', enter: 4, chug: CHUG.a, riff: [[[0, 1.4], [2, 1.4]], [[0, 0.7], [0.75, 0.6], [1.5, 1.8], [3.5, 0.45]]],
		prog: {A: [0, 5, 6, 0], B: [0, 2, 6, {r: 4, maj: true}], C: [5, 6, 0, 0]}, bass: eighths, bassHi: sixteenths(i => i % 4 == 2 ? 12 : 0), bassLow: [[0, 0, 1.8, 1], [2, 0, 1.8, 0.9]], arp: {step: 0.25, seq: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 4, 3, 2, 1], v: 0.36},
		hol: [[0.75, 0, 0.8], [1.5, 2, 0.7], [2.75, 0, 0.8], [3.25, 2, 0.6], [3.5, 0, 0.7]], stab: [0, 1.5, 3],
		lead: {A: ['0:11:1 1:14:1.5 2.5:13:.5 3:11:1', '0:12:2 2:11:1 3:9:1', '0:10:1.5 1.5:13:1.5 3:10:1', '0:11:3'], B: ['0:14:1 1:13:.5 1.5:11:1.5 3:9:1', '0:13:2 2:11:2', '0:10:1 1:13:1 2:15:2', '0:15:1.5 1.5:14:.5 2:15:2'],
			C: ['0:12:1 1:14:1 2:16:2', '0:15:1 1:13:1 2:10:2', '0:11:1.5 1.5:14:.5 2:16:2', '0:14:2 2:11:2']},
		form: fight('rock', 'punk')},
	{id: 'dock', name: 'Hard Dock', artist: OWN, mood: 'combat', rock: true, bpm: 120, root: 33, lo: 12, leadKind: 'gtr', enter: 4, chug: CHUG.b, riff: [[[0, 2.4], [3, 0.9]], [[0, 1.4], [1.5, 0.45], [2, 1.4], [3.5, 0.45]]],
		prog: {A: [0, 5, 2, 6], B: [3, 5, 6, {r: 4, maj: true}], C: [5, 6, 0, 0]}, bass: eighths, bassHi: gallop, bassLow: [[0, 0, 0.9, 1], [1.5, 0, 0.4, 0.8], [2, 0, 0.9, 0.9], [3.5, 0, 0.4, 0.8]], arp: {step: 0.5, seq: [3, 2, 1, 2, 4, 2, 1, 2], v: 0.4},
		hol: [[0.5, 0, 0.8], [1.5, 0, 0.6], [2.5, 2, 0.8], [3, 0, 0.6], [3.5, 2, 0.7]], stab: [0.5, 2, 3.5],
		lead: {A: ['0:11:1.5 1.5:9:.5 2:10:1 3:11:1', '0:12:2 2:14:2', '0:13:1.5 1.5:11:.5 2:9:2', '0:10:2 2:8:2'], B: ['0:14:1 1:12:1 2:10:2', '0:12:1 1:14:1 2:16:2', '0:15:2 2:13:2', '0:15:2 2:11:2'],
			C: ['0:16:2 2:14:1 3:12:1', '0:15:2 2:13:2', '0:14:1 1:11:1 2:9:2', '0:11:4']},
		form: fight('punk', 'rock')},
	{id: 'red', name: 'Red Line', artist: OWN, mood: 'combat', rock: true, bpm: 136, root: 30, lo: 12, leadKind: 'gtr', enter: 4, chug: CHUG.c, riff: [[[0, 0.9], [1, 0.9], [2, 1.8]], [[0, 0.45], [0.5, 0.45], [1, 0.9], [2, 0.45], [2.5, 1.4]]],
		prog: {A: [0, 5, 6, 4], B: [0, 2, 6, {r: 4, maj: true}], C: [5, 6, 0, 0]}, bass: eighths, bassHi: sixteenths(i => [3, 6, 11, 14].includes(i) ? 12 : 0), bassLow: [[0, 0, 0.9, 1], [1, 0, 0.9, 0.8], [2, 0, 0.9, 0.9], [3, 0, 0.9, 0.8]], arp: {step: 0.25, seq: [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 4, 2, 3, 2], v: 0.34},
		hol: [[0.75, 0, 0.8], [1.75, 0, 0.6], [2.5, 2, 0.8], [3.25, 0, 0.6], [3.75, 2, 0.7]], stab: [0, 0.75, 2.5],
		lead: {A: ['0:14:.5 .5:13:.5 1:11:1 2:9:2', '0:12:1.5 1.5:11:.5 2:9:2', '0:10:1 1:13:1 2:15:2', '0:11:2 2:8:1 3:11:1'], B: ['0:11:1 1:14:1 2:16:2', '0:16:1.5 1.5:15:.5 2:13:2', '0:15:2 2:13:1 3:10:1', '0:15:1 1:11:1 2:15:2'],
			C: ['0:9:1 1:12:1 2:14:2', '0:10:1 1:13:1 2:15:2', '0:16:2 2:14:2', '0:11:2 2:14:2']},
		form: fight('punk', 'rock')},
	/* (the owner, 2026-12-27) Dead Reckoning: a fast fight on synthesisers, not a band. Its character was taken from a clip the owner
	   gave as inspiration, by measuring it: a rolling sub bass, a kick off the beat, one high note pulsing through everything, a
	   sequence whose groups of three run across the bar, now and then left almost alone. No note, tune or sound of the clip is in
	   it: the key, the pace (140 against its 117), the chords, the sequence, the bass line and the melody are the game's own.
	   ping: the pulsing note (a scale degree: the fifth, which sits with every chord here) and its hits by level;
	   arp.mask: which of the sequence's notes play below high; arp.acc: the ones struck harder (doubled an octave up at high) */
	{id: 'reckon', name: 'Dead Reckoning', artist: OWN, mood: 'combat', synth: true, bpm: 140, root: 29, ao: 24, bassMin: 24, leadKind: 'hero', arpKind: 'seq', enter: 4,
		prog: {A: [0, 0, 5, 6], B: [3, 0, 5, {r: 4, maj: true}], C: [5, 6, 0, 2]},
		bass: [[0, 0, 0.3, 1], [0.5, 0, 0.22, 0.75], [0.75, 12, 0.2, 0.8], [1.5, 0, 0.45, 1], [2, 0, 0.3, 0.85], [2.5, 0, 0.45, 1], [3.25, 0, 0.22, 0.85], [3.5, 12, 0.4, 0.8]],
		bassHi: [[0, 0, 0.21, 1], [2, 0, 0.21, 0.9]].concat([0, 1, 2, 3].flatMap(b => [[b + 0.25, 0, 0.21, 0.85], [b + 0.5, b % 2 ? 12 : 0, 0.21, 1], [b + 0.75, 0, 0.21, 0.85]])), bassLow: [[0, 0, 1.4, 1], [1.5, 0, 0.9, 0.8], [2.5, 0, 1.3, 0.9]],
		arp: {step: 0.25, seq: [0, 3, 2, 0, 4, 2, 1, 5, 2, 3, 0, 4, 2, 3, 1, 2], v: 0.6, mask: 'x.xx.xx.x.xx.xx.', acc: [0, 3, 6, 9, 12, 14]},
		ping: {d: 4, o: 48, at: [[0, 1, 2, 3], [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], Array.from({length: 16}, (_, i) => i / 4)]},
		hol: [[0.75, 0, 0.8], [1.5, 2, 0.7], [2.75, 0, 0.8], [3.5, 2, 0.7]], stab: [0, 1.5, 3],
		lead: {A: ['0:11:1.5 1.5:9:.5 2:7:2', '0:9:1 1:10:1 2:11:2', '0:12:1.5 1.5:11:.5 2:9:2', '0:10:1.5 1.5:8:.5 2:13:2'], B: ['0:12:1 1:14:1 2:10:2', '0:11:1 1:9:1 2:14:2', '0:16:1.5 1.5:14:.5 2:12:2', '0:15:1.5 1.5:14:.5 2:15:2'],
			C: ['0:12:3 3:14:1', '0:13:3 3:15:1', '0:16:2 2:14:1 3:11:1', '0:13:2 2:11:2']},
		form: fightSynth('roll', 'push')}];
const beat = T => 60 / T.bpm, barLen = T => 240 / T.bpm, bars = T => T.form.reduce((n, f) => n + f[2], 0), seconds = T => bars(T) * barLen(T);
/* where a bar is in the piece: its section, its place in it, whether it is the section's last. A fighting piece has no end */
function at(T, bar) {
	const n = bars(T); if (bar >= n) { if (T.mood != 'combat') return null; bar = (T.enter || 0) + (bar - n) % (n - (T.enter || 0)) }
	let s = 0; for (let i = 0; i < T.form.length; i++) { const f = T.form[i]; if (bar < s + f[2]) return {f, i, k: bar - s, last: bar == s + f[2] - 1, end: i == T.form.length - 1 && T.mood != 'combat'}; s += f[2] }
	return null;
}
/* what plays in a fighting piece's section at a level (0 low, 1 medium, 2 high), and on which kit */
function layers(T, f, level, intro) {
	if (T.mood != 'combat') return {on: f[0], kit: f[3], low: false, lv: 1};
	if (intro) return {on: f[0], kit: null, low: false, lv: 0};
	const l = f[0].includes('l');
	/* a synth fight. low: low pads, a slow sub bass, half-time drums, hollow drums, the high note on each beat; medium: the rolling bass,
	   the off-beat kick, snare and claps, the sequence with gaps in it, the high note twice as often, the lead in some sections; high: the
	   sequence whole and doubled an octave up, the bass in sixteenths, a fast kit, stabs, the lead throughout and in harmony. In a break (x)
	   the snare and the lead drop out at medium, and the bass is the slow one; at high both stay but the snare */
	if (T.synth) { const x = f[0].includes('x'); return level <= 0 ? {on: 'Pbdoq', kit: 'half', low: true, lv: 0} : level == 1 ? {on: x ? 'Ppbadqr' : 'Pbadkq' + (l ? 'l' : ''), kit: f[3], low: x, lv: 1} : {on: x ? 'Ppbadlqr' : 'Ppbadkqslc' + (l ? 'h' : ''), kit: HIGH[f[3]] || 'rush', low: false, lv: 2} }
	/* low: low pads, a held bass, half-time drums, hollow drums and a slow chug; medium: the band (driving bass, chug, power chords, its
	   kit and claps, the lead guitar in some sections); high: all of it harder (the lead throughout and in harmony, a faster kit, the
	   synth arpeggio over the top, a crash at each section) */
	return level <= 0 ? {on: 'Pbdom', kit: 'half', low: true, lv: 0} : level == 1 ? {on: 'Pbdkmg' + (l ? 'l' : ''), kit: f[3], low: false, lv: 1} : {on: 'Ppbadkmglc' + (l ? 'h' : ''), kit: HIGH[f[3]] || 'dbeat', low: false, lv: 2};
}
/* the notes of a bar: {k (which instrument), t and d (beats), n (a MIDI note; a chord's: its notes), v (0 to 1)}.
   level: a fighting piece's (1 if not said); hit: it has just risen, so the bar opens with a crash */
function events(T, bar, level, hit) {
	const A = at(T, bar); if (!A) return null;
	const f = A.f, pk = f[1], Y = layers(T, f, level == null ? 1 : level, T.mood == 'combat' && bar < (T.enter || 0)), on = Y.on, P = T.prog[pk], ch = chordOf(T, P[A.k % P.length]), out = [], has = c => on.includes(c);
	const X = [...ch, ...ch.map(n => n + 12)], ao = T.ao || 36;
	const r0 = ch[0] - T.root > 7 ? ch[0] - 12 : ch[0], lv = Y.lv;   /* (the bass's note under the chord) */
	if (has('n')) { const dn = r0 + (T.bassMin && r0 < T.bassMin ? 12 : 0); out.push({k: 'drone', t: 0, d: 4, n: [dn, dn + ch[2] - ch[0]], v: has('b') ? 0.5 : 1}) }
	if (has('P')) out.push({k: 'pad', t: 0, d: 4, n: ch.map(n => n + 12), v: T.rock || T.synth ? (lv == 0 ? 0.85 : 0.5) : has('p') ? 0.6 : 1});
	if (has('p')) out.push({k: 'pad', t: 0, d: 4, n: ch.map(n => n + 24), v: has('P') ? (T.rock || T.synth ? 0.35 : 0.55) : has('d') ? 0.8 : 1});
	if (has('y') && T.keys) for (const [t, d, v] of T.keys) out.push({k: 'keys', t, d, n: ch.map(n => n + (has('P') ? 12 : 24)), v});   /* (low while the pads are) */
	if (has('m') && T.chug) { const c = T.chug[lv]; for (let i = 0; i < 16; i++) if (c[i] != '.') out.push({k: 'chug', t: i / 4, d: 0.2, n: [r0 + 12, r0 + 19], v: c[i] == 'x' ? 0.9 : 0.6}) }
	if (has('g') && T.riff) for (const [t, d] of T.riff[lv - 1] || T.riff[0]) out.push({k: 'gtr', t, d, n: [r0 + 12, r0 + 19, r0 + 24], v: 0.85});
	if (has('i')) out.push({k: 'air', t: 0, d: 4, n: [ch[0] + 36, ch[2] + 36], v: 0.8});
	if (has('b')) for (const [t, o, d, v] of Y.low && T.bassLow || lv == 2 && T.bassHi || T.bass) out.push({k: 'bass', t, d, n: r0 + o + (T.bassMin && r0 + o < T.bassMin ? 12 : 0), v});   /* (bassMin: a piece whose bass is written an octave down keeps it from going under this) */
	/* (Ascension) a piece with a written sequence plays that, where the others play their chord's arpeggio: T.motif gives, by the
	   chord's degree, the sequence's notes (scale degrees) and T.motifAt where each falls in a beat [beat's part, which note, beats] */
	if (has('a') && T.motif) { const m = T.motif[P[A.k % P.length]]; if (m) for (let b = 0; b < 4; b++) T.motifAt.forEach(([t, i, d], j) => out.push({k: 'arp', t: b + t, d, n: deg(T, m[i]), v: T.arp.v * (j ? 0.8 : 1), pan: j % 2 ? 0.35 : -0.35, kind: T.arpKind})) }
	/* a synth fight's sequence: its filter opens through each section (open, 0 to 1); below high some of its notes are left out */
	else if (has('a') && T.arp.mask) { const S = T.arp, open = clamp((A.k + 1) / f[2] * 0.7 + (lv == 2 ? 0.3 : 0), 0, 1); S.seq.forEach((i, j) => { if (lv < 2 && S.mask[j] != 'x') return; const hard = S.acc.includes(j), e = {k: 'arp', t: j * S.step, d: S.step, n: X[i] + ao, v: S.v * (hard ? 1 : 0.7), pan: j % 2 ? 0.35 : -0.35, kind: T.arpKind, open}; out.push(e); if (lv == 2 && hard) out.push(Object.assign({}, e, {n: e.n + 12, v: S.v * 0.5, pan: -e.pan})) }) }
	else if (has('a')) { const S = T.arp; S.seq.forEach((i, j) => { if (i < 0) return; const v = S.v * (j % (1 / S.step) == 0 ? 1 : 0.8), pan = j % 2 ? 0.35 : -0.35; out.push({k: 'arp', t: j * S.step, d: S.step, n: X[i] + ao, v, pan, kind: T.arpKind}) }) }
	if (has('e') && T.bell) for (const [t, i] of T.bell) out.push({k: 'bell', t, d: 0.5, n: X[i] + ao + 12, v: 0.7, pan: t % 1 ? 0.4 : -0.4});
	if (has('l')) { const L = T.lead[f[4] || pk]; for (const w of L[A.k % L.length].split(' ')) { const [t, d0, d] = w.split(':').map(Number); out.push({k: 'lead', t, d: d * 0.94, n: deg(T, d0) + (T.lo || 24), v: 0.8, kind: T.leadKind}); if (has('h')) out.push({k: 'lead', t, d: d * 0.94, n: deg(T, d0 + 2) + (T.lo || 24), v: 0.42, kind: T.leadKind}) } }
	if (has('q') && T.ping) for (const t of T.ping.at[lv]) out.push({k: 'ping', t, d: 0.12, n: deg(T, T.ping.d) + T.ping.o, v: t % 1 ? 0.5 : 0.8});
	if (has('s') && T.stab) for (const t of T.stab) out.push({k: 'stab', t, d: 0.35, n: ch.map(n => n + 36), v: 0.8});
	if (has('o') && T.hol) for (const [t, i, v] of T.hol) out.push({k: 'hollow', t, n: ch[i] + 12 - (ch[i] - T.root > 7 && ch[i] >= 36 ? 12 : 0), v: Math.min(1, v * (T.holV || 1))});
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
const SYNTH = {bass: 'sub'}, ROCK = {kick: 'rkick', snare: 'rsnare', bass: 'rbass'};   /* (a band's piece plays these in place of the drum machine's and the synth bass) */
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
	/* the band's amplifiers, made when first played: an overdriven stage (tanh), then the cabinet (a low-pass, a high-pass and a hump
	   in the middle). Two for the rhythm guitars (double tracked: left and right), one for the lead, a milder one for the bass */
	const curve = k => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) } return c };
	const amp = (drive, top, to, level) => { const pre = g(1), ws = C.createWaveShaper(), lp = flt('lowpass', top, 0.8), hp = flt('highpass', 95, 0.7), mid = flt('peaking', 1300, 1); ws.curve = curve(drive); mid.gain.value = 4; pre.connect(ws); ws.connect(lp); lp.connect(hp); hp.connect(mid); mid.connect(g(level, to)); return pre };
	let AMP = null; const amps = () => AMP || (AMP = {l: amp(7, 3300, pan(-0.7, dry), 0.17), r: amp(7, 3300, pan(0.7, dry), 0.17), lead: (() => { const o = g(1); o.connect(dry); o.connect(g(0.45, echo)); o.connect(g(0.35, room)); return amp(9, 3800, o, 0.1) })(), bass: amp(2.5, 1800, pump, 0.2)});
	const V = {C, mus, tempo(T) { dl.delayTime.value = 0.75 * 60 / T.bpm; V.beat = 60 / T.bpm }, beat: 0.5,
		off() { try { lim.disconnect() } catch (e) {} },
		bass(t, d, n, v) {
			const f = hz(n), e = t + d + 0.08, lp = flt('lowpass', f * 2, 5), a = g(0, pump); lp.connect(a);
			lp.frequency.setValueAtTime(f * 2, t); lp.frequency.linearRampToValueAtTime(f * 7, t + 0.012); lp.frequency.exponentialRampToValueAtTime(f * 2.4, t + Math.min(d, 0.25));
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.17 * v, t + 0.006); a.gain.setValueAtTime(0.17 * v, t + d * 0.8); a.gain.linearRampToValueAtTime(0, e);
			osc('sawtooth', f, t, e).connect(lp); osc('sine', f, t, e).connect(g(0.8, a));
		},
		/* a synth fight's bass: a deep sine, and over it two saws a little apart through a filter that growls shut on each note, driven */
		sub(t, d, n, v) {
			const f = hz(n), e = t + d + 0.05, lp = flt('lowpass', 300, 7), a = g(0, amps().bass); lp.connect(a);
			lp.frequency.setValueAtTime(180, t); lp.frequency.linearRampToValueAtTime(700 + 1300 * v, t + 0.02); lp.frequency.exponentialRampToValueAtTime(170, t + Math.max(0.12, Math.min(d, 0.5)));
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.75 * v, t + 0.006); a.gain.setValueAtTime(0.66 * v, t + d * 0.85); a.gain.linearRampToValueAtTime(0, e);
			osc('sawtooth', f, t, e, -14).connect(lp); osc('sawtooth', f, t, e, 14).connect(lp); osc('square', f * 2, t, e).connect(g(0.25, lp));
			const s = g(0, pump); osc('sine', f, t, e).connect(s); osc('sine', f * 2, t, e).connect(g(0.35, s)); s.gain.setValueAtTime(0, t); s.gain.linearRampToValueAtTime(0.26 * v, t + 0.006); s.gain.setValueAtTime(0.26 * v, t + d * 0.85); s.gain.linearRampToValueAtTime(0, e);
		},
		/* the one high note: a short glassy tick, a little of it in the echo */
		ping(t, d, n, v) {
			const f = hz(n), e = t + 0.16, a = g(0); a.connect(pan(0.12, dry)); a.connect(g(0.35, echo)); osc('sine', f, t, e).connect(a); osc('triangle', f * 2, t, e).connect(g(0.18, a));
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.085 * v, t + 0.003); a.gain.exponentialRampToValueAtTime(0.0006, t + 0.14); a.gain.linearRampToValueAtTime(0, e);
		},
		pad(t, d, ns, v) {
			const at = Math.min(0.9, d * 0.3), e = t + d + 1.5, lp = flt('lowpass', 650, 0.8), a = g(0); lp.connect(a); a.connect(pump); a.connect(g(0.5, room));
			lp.frequency.setValueAtTime(650, t); lp.frequency.linearRampToValueAtTime(1500, t + d * 0.6); lp.frequency.linearRampToValueAtTime(800, e);
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + at); a.gain.setValueAtTime(v, t + d); a.gain.linearRampToValueAtTime(0, e);
			const L = pan(-0.55, lp), R = pan(0.55, lp);
			for (const n of ns) { osc('sawtooth', hz(n), t, e, -9).connect(g(0.14, L)); osc('sawtooth', hz(n), t, e, 9).connect(g(0.14, R)) }
		},
		arp(t, d, n, v, p, kind, open) {
			/* a sequencer's voice: two saws and a resonant filter that snaps shut, opened wider as the section goes on */
			if (kind == 'seq') { const f = hz(n), len = 0.17, e = t + len + 0.02, top = 900 + 4200 * (open || 0) * (0.5 + v * 0.5), lp = flt('lowpass', top, 6), a = g(0), o = pan(p || 0, pump); lp.connect(a); a.connect(o); a.connect(g(0.4, echo)); a.connect(g(0.12, room));
				lp.frequency.setValueAtTime(top, t); lp.frequency.exponentialRampToValueAtTime(420, t + len); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.42 * v, t + 0.004); a.gain.exponentialRampToValueAtTime(0.003, t + len); a.gain.linearRampToValueAtTime(0, e);
				osc('sawtooth', f, t, e, -8).connect(lp); osc('sawtooth', f, t, e, 8).connect(lp); osc('square', f / 2, t, e).connect(g(0.3, lp)); return }
			/* a harp: a soft pluck that rings on in the hall */
			if (kind == 'harp') { const f = hz(n), e = t + 1.3, a = g(0), o = pan(p || 0, dry); a.connect(g(0.7, o)); a.connect(g(0.35, echo)); a.connect(g(0.7, room)); osc('triangle', f, t, e).connect(a); osc('sine', f * 2, t, e).connect(g(0.35, a)); osc('sine', f * 3, t, t + 0.2).connect(g(0.12, a));
				a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.3 * v, t + 0.004); a.gain.exponentialRampToValueAtTime(0.002, e - 0.03); a.gain.linearRampToValueAtTime(0, e); return }
			/* a muted pluck: a string damped by the hand, short and dark */
			if (kind == 'mute') { const f = hz(n), e = t + 0.16, lp = flt('lowpass', 1500, 1.5), a = g(0), o = pan(p || 0, dry); lp.connect(a); a.connect(g(0.8, o)); a.connect(g(0.5, echo)); osc('sawtooth', f, t, e).connect(lp); osc('triangle', f, t, e).connect(lp);
				lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.12); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.42 * v, t + 0.003); a.gain.exponentialRampToValueAtTime(0.003, t + 0.14); a.gain.linearRampToValueAtTime(0, e); return }
			const f = hz(n), len = Math.min(0.34, d * 1.7), e = t + len + 0.03, lp = flt('lowpass', 2600, 2.5), a = g(0); lp.connect(a); const o = pan(p || 0, dry); a.connect(g(0.75, o)); a.connect(g(0.55, echo));
			lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(900, t + len);
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.5 * v, t + 0.005); a.gain.exponentialRampToValueAtTime(0.004, t + len); a.gain.linearRampToValueAtTime(0, e);
			osc('square', f, t, e).connect(g(0.6, lp)); osc('sawtooth', f, t, e, 7).connect(lp);
		},
		lead(t, d, n, v, kind) {
			const f = hz(n), e = t + d + 0.22;
			/* a lead guitar: saws into its amplifier, bent up into the note, with a wide vibrato on long ones */
			if (kind == 'gtr') { const a = g(0, amps().lead), o1 = osc('sawtooth', f, t, e, -5), o2 = osc('sawtooth', f, t, e, 5), o3 = osc('square', f / 2, t, e); o1.connect(a); o2.connect(a); o3.connect(g(0.3, a));
				for (const o of [o1, o2]) { o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.05) }
				a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.5 * v, t + 0.012); a.gain.setValueAtTime(0.42 * v, t + d); a.gain.linearRampToValueAtTime(0, e);
				if (d > 0.45) { const vib = g(0), lfo = osc('sine', 5.8, t, e); lfo.connect(vib); vib.connect(o1.detune); vib.connect(o2.detune); vib.gain.setValueAtTime(0, t + 0.2); vib.gain.linearRampToValueAtTime(22, t + 0.5) } return }
			/* a synth fight's lead: five saws spread wide, its filter opening as the note is struck: broad and bright */
			if (kind == 'hero') { const lp = flt('lowpass', 1200, 1.5), a = g(0); lp.connect(a); a.connect(dry); a.connect(g(0.5, echo)); a.connect(g(0.45, room)); lp.frequency.setValueAtTime(1200, t); lp.frequency.linearRampToValueAtTime(4600, t + 0.06); lp.frequency.exponentialRampToValueAtTime(2400, t + Math.max(0.2, d));
				a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.2 * v, t + 0.012); a.gain.setValueAtTime(0.17 * v, t + d); a.gain.linearRampToValueAtTime(0, e);
				const vib = d > 0.45 ? g(0) : null; if (vib) { const lfo = osc('sine', 5.6, t, e); lfo.connect(vib); vib.gain.setValueAtTime(0, t + 0.2); vib.gain.linearRampToValueAtTime(14, t + 0.5) }
				for (const dt of [-16, -7, 0, 7, 16]) { const o = osc('sawtooth', f, t, e, dt); o.connect(g(dt ? 0.6 : 0.9, lp)); if (vib) vib.connect(o.detune) } return }
			/* a glass voice: a sine with a little of its octave, swelling in, long in the echo and the room */
			if (kind == 'glass') { const a = g(0); a.connect(dry); a.connect(g(0.6, echo)); a.connect(g(0.7, room)); osc('sine', f, t, e).connect(a); osc('sine', f * 2, t, e).connect(g(0.12, a)); osc('triangle', f, t, e, 6).connect(g(0.2, a));
				a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.115 * v, t + 0.07); a.gain.setValueAtTime(0.108 * v, t + d); a.gain.linearRampToValueAtTime(0, e); return }
			/* a whistle: nearly a sine, breathy at its start, with a slow deep vibrato */
			if (kind == 'sine') { const a = g(0); a.connect(dry); a.connect(g(0.45, echo)); a.connect(g(0.6, room)); const o1 = osc('sine', f, t, e), o2 = osc('triangle', f, t, e); o1.connect(a); o2.connect(g(0.25, a));
				a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.14 * v, t + 0.07); a.gain.setValueAtTime(0.12 * v, t + d); a.gain.linearRampToValueAtTime(0, e);
				const br = noise(t, t + 0.12), bf = flt('bandpass', f * 2, 2), bg = g(0, a); br.connect(bf); bf.connect(bg); bg.gain.setValueAtTime(0.25, t); bg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
				const vib = g(0), lfo = osc('sine', 4.6, t, e); lfo.connect(vib); vib.connect(o1.detune); vib.connect(o2.detune); vib.gain.setValueAtTime(0, t + 0.2); vib.gain.linearRampToValueAtTime(16, t + 0.7); return }
			/* a square lead: hollow and a little nasal, its filter opening on each note */
			if (kind == 'square') { const lp = flt('lowpass', 900, 3), a = g(0); lp.connect(a); a.connect(dry); a.connect(g(0.5, echo)); a.connect(g(0.4, room)); osc('square', f, t, e, -4).connect(g(0.6, lp)); osc('square', f, t, e, 4).connect(g(0.6, lp)); osc('sawtooth', f, t, e).connect(g(0.3, lp));
				lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(2400, t + 0.09); lp.frequency.exponentialRampToValueAtTime(1300, t + Math.max(0.2, d));
				a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.13 * v, t + 0.02); a.gain.setValueAtTime(0.11 * v, t + d); a.gain.linearRampToValueAtTime(0, e); return }
			const lp = flt('lowpass', 3000, 1.2), a = g(0); lp.connect(a); a.connect(dry); a.connect(g(0.5, echo)); a.connect(g(0.4, room));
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
		/* an electric piano: a round tone with a small bright tine at its start, swaying a little from side to side */
		keys(t, d, ns, v) {
			const e = t + d + 0.9, a = g(0), o = pan(Math.sin(t * 0.9) * 0.3, dry); a.connect(g(0.8, o)); a.connect(g(0.5, room)); a.connect(g(0.15, echo));
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.15 * v, t + 0.006); a.gain.exponentialRampToValueAtTime(0.065 * v, t + d); a.gain.exponentialRampToValueAtTime(0.001, e - 0.02); a.gain.linearRampToValueAtTime(0, e);
			for (const n of ns) { const f = hz(n); osc('sine', f, t, e).connect(a); osc('triangle', f, t, e, 3).connect(g(0.35, a)); const ti = g(0, a); osc('sine', f * 4, t, t + 0.25).connect(ti); ti.gain.setValueAtTime(0.22, t); ti.gain.exponentialRampToValueAtTime(0.001, t + 0.2) }
		},
		/* a low drone: a bowed string and a sine under it, swelling in and out with the bar */
		drone(t, d, ns, v) {
			const e = t + d + 1.6, lp = flt('lowpass', 240, 1), a = g(0); lp.connect(a); a.connect(dry); a.connect(g(0.5, room));
			lp.frequency.setValueAtTime(200, t); lp.frequency.linearRampToValueAtTime(420, t + d * 0.6); lp.frequency.linearRampToValueAtTime(220, e);
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + Math.min(1.4, d * 0.5)); a.gain.setValueAtTime(v, t + d); a.gain.linearRampToValueAtTime(0, e);
			ns.forEach((n, i) => { const f = hz(n), k = i ? 0.6 : 1; osc('sawtooth', f, t, e, -4).connect(g(0.16 * k, lp)); osc('sawtooth', f * 2, t, e, 5).connect(g(0.08 * k, lp)); osc('sine', f, t, e).connect(g(0.16 * k, a)) });
		},
		/* the rhythm guitars: a power chord's notes as saws, one take to each side's amplifier. gtr rings; chug is palm-muted: short,
		   dark, and tight */
		gtr(t, d, ns, v) {
			const A = amps(), e = t + d + 0.06;
			for (const [bus, det] of [[A.l, -7], [A.r, 7]]) { const a = g(0, bus); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.45 * v, t + 0.008); a.gain.setValueAtTime(0.4 * v, t + d); a.gain.linearRampToValueAtTime(0, e);
				ns.forEach((n, i) => osc('sawtooth', hz(n), t, e, det + i * 2).connect(g(i == 2 ? 0.5 : 1, a))) }
		},
		chug(t, d, ns, v) {
			const A = amps(), len = Math.min(0.16, d * V.beat * 2 + 0.05), e = t + len + 0.02;
			for (const [bus, det] of [[A.l, -6], [A.r, 6]]) { const lp = flt('lowpass', 2200, 1), a = g(0, bus); lp.connect(a); lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(420, t + len);
				a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.5 * v, t + 0.004); a.gain.exponentialRampToValueAtTime(0.01, t + len); a.gain.linearRampToValueAtTime(0, e);
				for (const n of ns) osc('sawtooth', hz(n), t, e, det).connect(lp) }
		},
		/* the band's bass: picked, through its own amplifier, with a sine under it */
		rbass(t, d, n, v) {
			const f = hz(n), e = t + d + 0.06, lp = flt('lowpass', f * 8, 2), a = g(0, amps().bass); lp.connect(a); lp.frequency.setValueAtTime(f * 10, t); lp.frequency.exponentialRampToValueAtTime(f * 3.5, t + Math.min(d, 0.2));
			a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.55 * v, t + 0.005); a.gain.setValueAtTime(0.45 * v, t + d * 0.85); a.gain.linearRampToValueAtTime(0, e);
			osc('sawtooth', f, t, e).connect(lp); osc('square', f, t, e).connect(g(0.4, lp));
			const sub = g(0, pump); osc('sine', f, t, e).connect(sub); sub.gain.setValueAtTime(0, t); sub.gain.linearRampToValueAtTime(0.12 * v, t + 0.006); sub.gain.setValueAtTime(0.12 * v, t + d * 0.85); sub.gain.linearRampToValueAtTime(0, e);
		},
		/* its drums: a kick with the beater's click, a snare with more wood and less hall */
		rkick(t, v) {
			const o = osc('sine', 150, t, t + 0.3), a = g(0, dry); o.connect(a); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.09); a.gain.setValueAtTime(0.66 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
			const s = noise(t, t + 0.02), hp = flt('highpass', 2800), c = g(0, dry); s.connect(hp); hp.connect(c); c.gain.setValueAtTime(0.2 * v, t); c.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
			pump.gain.setValueAtTime(1 - 0.45 * v, t); pump.gain.linearRampToValueAtTime(1, t + V.beat * 0.4);
		},
		rsnare(t, v) {
			const s = noise(t, t + 0.22), bp = flt('bandpass', 2100, 0.45), a = g(0); s.connect(bp); bp.connect(a); a.connect(dry); a.connect(g(0.45, room)); a.gain.setValueAtTime(0.5 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
			const o = osc('triangle', 215, t, t + 0.14), b = g(0, dry); o.connect(b); o.frequency.exponentialRampToValueAtTime(165, t + 0.1); b.gain.setValueAtTime(0.42 * v, t); b.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
		},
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
				if ((T.synth || T.sub) && SYNTH[k]) V[SYNTH[k]](t, e.d * b, e.n, e.v);
				else if (k == 'ping') V.ping(t, e.d * b, e.n, e.v);
				else if (T.rock && ROCK[k]) V[ROCK[k]](t, k == 'bass' ? e.d * b : e.v, k == 'bass' ? e.n : undefined, e.v);
				else if (k == 'pad' || k == 'air' || k == 'stab' || k == 'keys' || k == 'drone' || k == 'gtr') V[k](t, e.d * b, e.n, e.v); else if (k == 'chug') V.chug(t, e.d, e.n, e.v); else if (k == 'bass' || k == 'lead') V[k](t, e.d * b, e.n, e.v, e.kind); else if (k == 'arp') V.arp(t, e.d * b, e.n, e.v, e.pan, e.kind, e.open); else if (k == 'bell') V.bell(t, e.n, e.v, e.pan);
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
	P.cur = {T, V, kind, bar: from, next: now + 0.12, level: levelOf(kind), since: now, lv: kind == 'combat' ? levelOfJeopardy(danger()) : 1, down: 0, j: 0, n: P.n = (P.n || 0) + 1};
}
function leave(now, tc) { const c = P.cur; if (!c) return; c.V.mus.gain.cancelScheduledValues(now); c.V.mus.gain.setTargetAtTime(0, now, tc); P.old.push({V: c.V, at: now + tc * 5 + 4}); P.cur = null }
function tick() {
	const B = P.env && P.env.bus(); if (!B || B.C.state != 'running') return; const C = B.C, now = C.currentTime;
	P.old = P.old.filter(o => now < o.at || (o.V.off(), false));
	let want = S.on && S.vol > 0 ? P.env.mood() : null; if (want && !(levelOf(want) > 0)) want = null;
	const c = P.cur;
	if (c && c.kind != want) { leave(now, FADE[c.kind]); P.restAt = now + (want == 'ambient' ? REST.after : 0); return }
	/* (the owner, 2026-12-26: "the music should stop for a pilot when they dock and play from the beginning of a random non-combat
	   track when they exit") with no music wanted (docked: mood() gives none) any rest between pieces is over, so the next piece
	   wanted begins at once, from its beginning */
	if (!c) { if (!want) P.restAt = 0; else if (now >= P.restAt) start(C, B.out, want, now); return }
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
const state = () => ({kind: P.cur ? P.cur.kind : null, track: P.cur ? P.cur.T.id : null, name: P.cur ? P.cur.T.name : null, artist: P.cur ? P.cur.T.artist || OWN : null, n: P.cur ? P.cur.n : 0, bar: P.cur ? P.cur.bar : 0, level: P.cur ? P.cur.level : 0, intensity: P.cur && P.cur.kind == 'combat' ? P.cur.lv : null, jeopardy: P.cur ? P.cur.j : 0, settings: Object.assign({}, S)});
/* (a test's) the next quiet piece now, not after its rest */
const skipRest = () => { P.restAt = 0 };
const RiftMusic = {JEOPARDY, jeopardy, levelOfJeopardy, layers, TRACKS, OWN, COVER, DR, events, at, chordOf, deg, bars, barLen, seconds, voices, render, init, set, state, tick, skipRest, LEVEL};
if (typeof module != 'undefined') module.exports = RiftMusic; else root.RiftMusic = RiftMusic;
})(typeof window != 'undefined' ? window : globalThis);
