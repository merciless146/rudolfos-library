/* Rifthelm's music without a browser (music.js): the pieces as written. Every note in its key and its instrument's range, the
   quiet pieces slow and the fighting ones fast, melodies resting on their chords, forms that end or go round, and the player's
   choices with a pretended audio context.  node tests/rifthelm_music_t.js */
'use strict';
const M = require('../apps/rudolf-rifthelm/www/music.js'); let P = 0, F = 0;
const ok = (n, c, d) => { c ? P++ : F++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c || d === undefined ? '' : ' - ' + JSON.stringify(d).slice(0, 600))) };
const A = M.TRACKS.filter(t => t.mood == 'ambient'), C = M.TRACKS.filter(t => t.mood == 'combat'), all = T => { const o = []; for (let b = 0; b < M.bars(T); b++) o.push(M.events(T, b)); return o };
ok('1. three quiet pieces and three for fighting, each with a name and an id of its own', A.length == 3 && C.length == 3 && new Set(M.TRACKS.map(t => t.id)).size == 6 && M.TRACKS.every(t => t.name && /^[A-Z]/.test(t.name)));
ok('2. the quiet ones are slow (under 100 beats a minute) and two to three minutes long; the fighting ones fast (118 and up)', A.every(t => t.bpm < 100 && M.seconds(t) > 120 && M.seconds(t) < 200) && C.every(t => t.bpm >= 118 && t.bpm <= 140), M.TRACKS.map(t => [t.id, t.bpm, Math.round(M.seconds(t))]));
const SC = [0, 2, 3, 5, 7, 8, 10], bad = [];
for (const T of M.TRACKS) all(T).forEach((E, b) => { const at = M.at(T, b), P0 = T.prog[at.f[1]], c = P0[at.k % P0.length], maj = typeof c == 'object' && c.maj ? (M.chordOf(T, c)[1]) % 12 : -1;
	for (const e of E) for (const n of [].concat(e.n == null ? [] : e.n)) { if (e.k == 'tom') continue; const pc = ((n - T.root) % 12 + 12) % 12; if (!SC.includes(pc) && n % 12 != maj) bad.push([T.id, b, e.k, n]) } });
ok('3. every note is in its piece\'s key (or the raised third of its dominant chord)', !bad.length, bad.slice(0, 6));
const R = {bass: [24, 56], pad: [45, 82], arp: [55, 96], lead: [55, 90]}, out = [];
for (const T of M.TRACKS) for (const E of all(T)) for (const e of E) if (R[e.k]) for (const n of [].concat(e.n)) if (n < R[e.k][0] || n > R[e.k][1]) out.push([T.id, e.k, n]);
ok('4. each instrument stays in its range (the bass low, the lead where it sings)', !out.length, out.slice(0, 6));
const late = []; for (const T of M.TRACKS) for (const E of all(T)) for (const e of E) if (!(e.t >= 0 && e.t < 4) || (e.d != null && !(e.d > 0 && e.t + e.d <= 4.01)) || !(e.v > 0 && e.v <= 1)) late.push([T.id, e]);
ok('5. every note begins in its bar, ends by its end, and has a loudness', !late.length, late.slice(0, 3));
const rest = []; for (const T of M.TRACKS) for (const pk in T.lead) T.lead[pk].forEach((w, k) => { const P0 = T.prog[pk], ch = M.chordOf(T, P0[k % P0.length]).map(n => n % 12); for (const x of w.split(' ')) { const [t, d, l] = x.split(':').map(Number); if (l >= 2 && !ch.includes(M.deg(T, d) % 12)) rest.push([T.id, pk, k, x]) } });
ok('6. a melody\'s long notes are notes of the chord under them', !rest.length, rest);
ok('7. a quiet piece begins and ends with its pads alone, and ends; a fighting one goes round again from its first full section, drums and all', A.every(T => all(T)[0].every(e => e.k == 'pad') && all(T)[M.bars(T) - 1].every(e => e.k == 'pad') && M.events(T, M.bars(T)) === null) && C.every(T => { const E = M.events(T, M.bars(T)), E0 = M.events(T, T.enter); return E && T.enter > 0 && JSON.stringify(E) == JSON.stringify(E0) && E.some(e => e.k == 'kick') && E.some(e => e.k == 'bass') }));
ok('8. the fighting pieces have a kick on every beat or a broken one, a snare, and a bass in sixteenths or a gallop; the quiet ones no snare at all', C.every(T => { const E = M.events(T, T.enter + 9); return E.filter(e => e.k == 'kick').length >= 3 && E.some(e => e.k == 'snare') && E.filter(e => e.k == 'bass').length >= 12 }) && A.every(T => all(T).every(E => !E.some(e => e.k == 'snare'))));
ok('9. a section\'s last bar leads into the next with toms, and the same bar asked for twice is the same', C.every(T => all(T).some(E => E.filter(e => e.k == 'tom').length == 4)) && M.TRACKS.every(T => JSON.stringify(M.events(T, 9)) == JSON.stringify(M.events(T, 9))));
/* the player, on a pretended context: only what it chooses */
const param = () => ({value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}}), node = () => ({connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), pan: param(), delayTime: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), buffer: null, loop: false});
const ctx = {state: 'running', currentTime: 0, sampleRate: 8000, createGain: node, createOscillator: node, createBiquadFilter: node, createStereoPanner: node, createDelay: node, createConvolver: node, createDynamicsCompressor: node, createBufferSource: node, createBuffer: (c, n) => ({getChannelData: () => new Float32Array(n)})};
let mood = 'ambient', bus = null; const real = global.setInterval; global.setInterval = () => 1; M.init({bus: () => bus, mood: () => mood}); global.setInterval = real;
const run = secs => { for (let t = 0; t < secs; t += 0.1) { ctx.currentTime += 0.1; M.tick() } return M.state() };
let s = run(1); ok('10. nothing until sound has begun', s.kind === null, s);
bus = {C: ctx, out: node()}; s = run(1); const first = s.track; ok('11. then a quiet piece, from its beginning', s.kind == 'ambient' && A.some(t => t.id == first) && s.bar <= 2, s);
mood = 'combat'; s = run(1); ok('12. a fight: a fighting piece within a second, from its first full section', s.kind == 'combat' && C.some(t => t.id == s.track) && s.bar >= 4 && s.bar <= 6, s);
const fought = s.track; mood = 'ambient'; s = run(2); const gap = s.kind; s = run(4); ok('13. the fight over: a breath of silence, then a quiet piece, and not the one before', gap === null && s.kind == 'ambient' && s.track != first, [gap, s, first]);
mood = 'combat'; s = run(1); ok('14. the next fight has another piece', s.kind == 'combat' && s.track != fought, [s.track, fought]);
M.set({combat: 0}); s = run(1); ok('15. the fighting pieces\' slider at nothing: none in a fight', s.kind === null, s); M.set({combat: 100, vol: 0}); s = run(1); const v0 = s.kind; M.set({vol: 50, on: false}); s = run(1);
ok('16. the volume at nothing, or the checkbox off: none; on again, music again', v0 === null && s.kind === null && (M.set({on: true}), run(1).kind == 'combat'), [v0, s.kind]);
mood = 'ambient'; M.set({vol: 60}); run(6); const t0 = M.state().track, T0 = M.TRACKS.find(t => t.id == t0); s = run(M.seconds(T0) + 3); const ended = s.kind; s = run(21); const still = s.kind; s = run(22);
ok('17. a quiet piece played out is followed by 22 to 40 s of none, then another', ended === null && still === null && s.kind == 'ambient' && s.track != t0, [ended, still, s.track, t0]);
ok('18. half as loud at 50% as at 100%, and the quiet pieces a little under the fighting ones', (M.set({vol: 100}), run(1), M.state().level) > 0 && Math.abs((M.set({vol: 50}), run(1), M.state().level) / (M.set({vol: 100}), run(1), M.state().level) - 0.5) < 1e-6 && M.state().level < M.LEVEL, M.state());
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
