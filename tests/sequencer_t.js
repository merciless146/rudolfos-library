/* Sequencer: the song and its files (apps/rudolf-sequencer/www/song.js), without a page.
     node tests/sequencer_t.js */
const path = require('path'), fs = require('fs'), vm = require('vm'), WWW = path.join(__dirname, '../apps/rudolf-sequencer/www');
const R = require(WWW + '/song.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 600) : '')) } };
const song = () => { const S = R.fresh(); S.title = 'Tést: a/b'; S.bpm = 96; S.beats = 3; S.key = 9; S.scale = 'minor';
	S.notes = [{i: 'lead', n: 60, t: 0, d: 1, v: 0.8}, {i: 'pad', n: 48, t: 0, d: 3, v: 0.6}, {i: 'pad', n: 55, t: 0, d: 3, v: 0.5}, {i: 'pad', n: 52, t: 3, d: 3, v: 0.6}, {i: 'drums', n: 36, t: 0, d: 0.25, v: 1}, {i: 'drums', n: 42, t: 0.5, d: 0.25, v: 0.7}, {i: 'bell', n: 84, t: 2.5, d: 0.5, v: 0.5}, {i: 'bass', n: 33, t: 1 / 3, d: 1 / 6, v: 0.9}];
	S.inst.pad = {vol: 0.7, mute: false, solo: false}; return S };
const same = (a, b) => { const k = n => [n.i, n.n, n.t.toFixed(4), n.d.toFixed(4), n.v.toFixed(2)].join(), x = a.map(k).sort(), y = b.map(k).sort(); return x.length == y.length && x.every((v, i) => v == y[i]) };

/* ---------- the instruments ---------- */
{ const V = require(WWW + '/instruments.js'), src = fs.readFileSync(WWW + '/instruments.js', 'utf8'), ids = R.INSTRUMENTS.map(I => I.id);
	ok('1. twenty-three instruments and a drum kit, each with a name, a colour and a voice that instruments.js has', R.INSTRUMENTS.length == 24 && new Set(ids).size == 24 && R.INSTRUMENTS.every(I => I.name && /^#[0-9a-f]{6}$/.test(I.col) && (I.id == 'drums' || new RegExp('\\n\\t\\t' + I.fn + '\\(').test(src)) && (!I.kind || src.includes("kind == '" + I.kind + "'"))) && typeof V.voices == 'function');
	ok('2. thirteen drums, each on General MIDI\'s own number, each a voice there is', R.DRUMS.length == 13 && new Set(R.DRUMS.map(d => d.n)).size == 13 && R.DRUMS.every(d => d.n >= 35 && d.n <= 54 && new RegExp('\\n\\t\\t' + d.fn + '\\(').test(src)));
	ok('3. the instruments file says where its voices are from, and has none of the game\'s own pieces in it', /Rifthelm's own/.test(src) && !/TRACKS|FORMS|events\(/.test(src)); }

/* ---------- a song is made safe ---------- */
{ const S = R.clean({title: 'x\u0000y', bpm: 9999, beats: 99, key: -3, scale: 'nope', notes: [{i: 'lead', n: 60, t: 0, d: 1}, {i: 'nope', n: 60, t: 0, d: 1}, {i: 'lead', n: 300, t: 0, d: 1}, {i: 'lead', n: 60, t: -1, d: 1}, {i: 'lead', n: 60, t: 0, d: 0}, {i: 'drums', n: 60, t: 0, d: 1}, {i: 'drums', n: 38, t: 1, d: 1, v: 7}, null, 'x'], inst: {lead: {vol: 99, mute: 1}, nope: {vol: 1}}});
	ok('4. what is read is made a song: bad notes dropped, numbers kept in their bounds', S.title == 'x y' && S.bpm == 300 && S.beats == 7 && S.key == 0 && S.scale == '' && S.notes.length == 2 && S.notes[1].v == 1 && S.inst.lead.vol == 1.5 && S.inst.lead.mute === true && !S.inst.nope, S);
	let threw = 0; for (const bad of [null, 5, 'x', {}, {notes: 5}]) try { R.clean(bad) } catch (e) { threw++ } ok('5. what is no song is refused', threw == 5);
	ok('6. a song\'s length is in whole bars', R.barsOf(song()) == 6 && Math.abs(R.secondsOf(song()) - 6 * 60 / 96) < 1e-9 && R.barsOf(R.fresh()) == 4) }

/* ---------- its notes as calls to the instruments ---------- */
{ const S = song(), E = R.events(S), pad = E.filter(e => e.i == 'pad');
	ok('7. notes of a chord instrument struck together are one chord; the rest one each, in order of time', E.length == 7 && pad.length == 2 && pad[0].ns.join() == '48,55' && pad[1].ns.join() == '52' && E.every((e, i) => !i || e.t >= E[i - 1].t), E);
	ok('8. loudness: the note\'s, the instrument\'s own level and its volume', Math.abs(pad[0].v - 0.6 * R.BY.pad.lvl * 0.7) < 1e-9);
	S.inst.lead = {vol: 1, mute: true, solo: false}; const m = R.events(S); S.inst.lead.mute = false; S.inst.bass = {vol: 1, mute: false, solo: true}; const so = R.events(S);
	ok('9. a muted instrument is left out; with a solo only the soloed are heard', !m.some(e => e.i == 'lead') && m.length == 6 && so.length == 1 && so[0].i == 'bass');
	const calls = [], V = new Proxy({}, {get: (_, k) => (...a) => calls.push([k, ...a])}); for (const e of R.events(song())) R.play(V, e, 10 + e.t * 0.5, 0.5);
	const by = k => calls.filter(c => c[0] == k);
	ok('10. each is played by its own voice with its own arguments', by('lead').length == 1 && by('lead')[0][2] == 0.5 && by('lead')[0][3] == 60 && by('pad')[0][3].join() == '48,55' && by('pad')[0][2] == 1.5 && by('kick').length == 1 && by('kick')[0][1] == 10 && by('hat')[0][3] === false && by('bell')[0][2] == 84 && by('bass')[0][3] == 33, calls) }

/* ---------- MIDI ---------- */
{ const S = song(), m = R.toMidi(S), back = R.fromMidi(m);
	ok('11. a MIDI file: its header, a track of tempo and one for each instrument with notes', R.kindOf(m) == 'mid' && String.fromCharCode(...m.subarray(0, 4)) == 'MThd' && (m[8] << 8 | m[9]) == 1 && (m[10] << 8 | m[11]) == 6 && (m[12] << 8 | m[13]) == 480);
	ok('12. read back: the same notes on the same instruments, the tempo, the bar, the title, the volume', back.own && same(back.notes, R.clean(S).notes) && back.bpm == 96 && back.beats == 3 && back.title == 'Tést: a/b' && Math.abs(back.inst.pad.vol - 0.7) < 0.01 && !back.lost.length, back);
	/* a file from another program: format 0, running status, a program of General MIDI, drums on channel 10, a note-on of no loudness as its end */
	const f0 = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96, 0x4D, 0x54, 0x72, 0x6B, 0, 0, 0, 0], tr = [0, 0xFF, 0x51, 3, 0x07, 0xA1, 0x20, 0, 0xC0, 56, 0, 0x90, 60, 100, 96, 60, 0, 0, 64, 80, 48, 64, 0, 0, 0x99, 41, 127, 24, 41, 0, 0, 0xE0, 0, 64, 0, 0x90, 10, 90, 96, 10, 0, 0, 0xFF, 0x2F, 0];
	f0[21] = tr.length; const o = R.fromMidi(Uint8Array.from([...f0, ...tr]));
	ok('13. a MIDI file from elsewhere: its notes on the nearest instruments, its drums on ours, and what could not be kept is said', !o.own && o.bpm == 120 && o.notes.length == 4 && o.notes[0].i == 'stab' && o.notes[0].d == 1 && o.notes[1].t == 1 && o.notes[1].d == 0.5 && o.notes.some(n => n.i == 'drums' && n.n == 45) && o.notes.some(n => n.n == 34) && o.lost.some(t => /bends/.test(t)) && o.lost.some(t => /octave/.test(t)), o);
	let e1 = '', e2 = ''; try { R.fromMidi(Uint8Array.from([1, 2, 3, 4, 5])) } catch (e) { e1 = e.message } try { R.fromMidi(Uint8Array.from([...f0.slice(0, 14)])) } catch (e) { e2 = e.message }
	ok('14. what is no MIDI file, or has no notes, is refused in plain words', /not a MIDI file/.test(e1) && /no notes/.test(e2), [e1, e2]) }

/* ---------- WAV and MP3 ---------- */
{ const S = song(), L = Float32Array.from({length: 4410}, (_, i) => Math.sin(i / 10) * 1.4), Rr = new Float32Array(4410), w = R.toWav(L, Rr, 44100, S), dv = new DataView(w.buffer);
	ok('15. a WAV: 16 bits, two channels, its sound clipped to what 16 bits hold, its size right', R.kindOf(w) == 'wav' && dv.getUint32(4, true) == w.length - 8 && dv.getUint16(20, true) == 1 && dv.getUint16(22, true) == 2 && dv.getUint32(24, true) == 44100 && dv.getUint32(40, true) == 4410 * 4 && dv.getInt16(44 + 16 * 4, true) == 32767 && dv.getInt16(46, true) == 0);
	ok('16. the song is inside it, after the sound, and comes back the same', same(R.songInWav(w).notes, R.clean(S).notes) && R.songInWav(w).title == S.title && String.fromCharCode(...w.subarray(44 + 4410 * 4, 48 + 4410 * 4)) == 'rSEQ' && w.length % 2 == 0);
	let e = ''; try { R.songInWav(R.toWav(L, Rr, 44100)) } catch (x) { e = x.message } ok('17. a WAV with no song in it is refused in plain words', /no notes/.test(e), e);
	const frames = [Uint8Array.from([255, 251, 144, 0, 1, 2, 3])], m = R.toMp3(frames, S), tag = 10 + (m[6] << 21 | m[7] << 14 | m[8] << 7 | m[9]);
	ok('18. an MP3: a tag at its front with the title and the song, then the sound untouched', R.kindOf(m) == 'mp3' && m[3] == 3 && tag == m.length - 7 && m[tag] == 255 && String.fromCharCode(...m.subarray(10, 14)) == 'TIT2' && same(R.songInMp3(m).notes, R.clean(S).notes) && R.songInMp3(m).bpm == 96);
	let e2 = '', e3 = ''; try { R.songInMp3(frames[0]) } catch (x) { e2 = x.message } try { R.open(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])) } catch (x) { e3 = x.message }
	ok('19. an MP3 with no song, and a file of no kind, are refused in plain words', /no notes/.test(e2) && /none of those/.test(e3), [e2, e3]);
	ok('20. open tells the kinds apart by their bytes', same(R.open(w).notes, R.clean(S).notes) && same(R.open(m).notes, R.clean(S).notes) && same(R.open(R.toMidi(S)).notes, R.clean(S).notes));
	const big = R.fresh(); for (let i = 0; i < 3000; i++) big.notes.push({i: 'pluck', n: 48 + i % 36, t: i / 4, d: 0.25, v: 0.5 + (i % 5) / 10}); const j = R.pack(big);
	ok('21. base64 there and back, for a long song too', same(R.unpack(R.unb64(R.b64(j))).notes, big.notes) && [0, 1, 2, 3, 4, 5].every(n => { const b = Uint8Array.from({length: n}, (_, i) => i * 37 + 200 & 255); return R.unb64(R.b64(b)).join() == b.join() }));
	ok('22. a file\'s name from the title', R.fileName(S, 'mp3') == 'Tést-ab.mp3' && R.fileName({title: '///'}, 'wav') == 'song.wav') }

/* ---------- the MP3 encoder, as the page uses it ---------- */
{ const box = {}; vm.runInNewContext(fs.readFileSync(WWW + '/lame.js', 'utf8') + '; this.lamejs = lamejs;', box); const enc = new box.lamejs.Mp3Encoder(2, 44100, 192), n = 44100, a = new Int16Array(n), b = new Int16Array(n); for (let i = 0; i < n; i++) { a[i] = Math.round(Math.sin(i * 0.0627) * 12000); b[i] = a[i] }
	const out = []; for (let o = 0; o < n; o += 1152) { const x = enc.encodeBuffer(a.subarray(o, o + 1152), b.subarray(o, o + 1152)); if (x.length) out.push(new Uint8Array(x)) } const f = enc.flush(); if (f.length) out.push(new Uint8Array(f));
	const m = R.toMp3(out, song()), tag = 10 + (m[6] << 21 | m[7] << 14 | m[8] << 7 | m[9]), size = m.length - tag;
	ok('23. lamejs makes MP3 frames at 192 kbit/s from a second of sound (about 24 KB), and it is LGPL with its licence beside it', m[tag] == 255 && (m[tag + 1] & 0xFE) == 0xFA && size > 20000 && size < 30000 && /LGPL-3\.0/.test(fs.readFileSync(WWW + '/LICENSE-lamejs.txt', 'utf8')), size) }

/* ---------- the package ---------- */
{ const info = fs.readFileSync(path.join(WWW, '../PKGINFO'), 'utf8'), html = fs.readFileSync(WWW + '/index.html', 'utf8');
	ok('24. the package: a web app with its name, and a page that loads the kit, the instruments, the song, the encoder and the app', /^name = rudolf-sequencer$/m.test(info) && /^kind = webapp$/m.test(info) && /^version = \d+\.\d+\.\d+$/m.test(info) && /LGPL-3\.0/.test(info) && ['gamekit.js', 'instruments.js', 'song.js', 'lame.js', 'app.js'].every(s => html.includes('src="' + s + '"')) && !/https?:\/\//.test(html)) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
