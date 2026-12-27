/* ===== Rifthelm and Flashpoint: voice, without its screens and its microphone (0.9.116) =====
   docs/plan-flashpoint-stage-d.md Part D11, step 3. One module for both games. net.js carries the pieces (S.speak, 'voice'); who hears
   them is the relay's to decide. The microphone is not here: a game in its closed-off frame cannot open one on the Chromium desktop
   (measured; the plan says how), so Rudolf OS is to record for the game that was allowed, and hand it the sound that feed() takes.
   - A piece is 60 ms of speech as one Opus packet of about 180 bytes, in base64: 17 a second, only while someone talks.
   - mouth(o): speaking, by push to talk. press(channel) and release(); feed(sound) while held. Off until turn(true). A key held longer
     than a minute (or stuck) lets go by itself. open says whether speech is being taken: the mark on the screen follows it.
   - line(o): one speaker's pieces put back in order and given a time each. The first waits a moment (0.12 s), and longer where
     the pieces come unevenly or the page is slow to look; one lost is a gap of silence; one that comes after its time is left out.
   - ears(o): everyone heard: who speaks now, each one's own loudness (kept by name) and mute, and the game's sound a little lower meanwhile.
   - player(ctx, E): plays them (WebCodecs' Opus, in Chromium and in WebKit from 2.52). can(): whether this page can do both.
   Nothing is kept: a piece is played and forgotten. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
/* rate: samples a second; piece: seconds; bits a second; max: bytes a piece (the relay's limit); held: seconds a key may be held;
   wait, most: seconds the first piece waits, at least and at most; ahead: how long before its time a piece is taken to be decoded, at least;
   slow: the longest wait on a page slow to look (pace() below); gap: seconds without a piece that end a spell of speech;
   duck: how much of the game's sound is left while others speak; loud: the loudest a speaker can be set */
const VOICE = {rate: 48000, piece: 0.06, bits: 24000, max: 480, held: 60, wait: 0.12, most: 0.4, slow: 0.9, ahead: 0.08, gap: 0.6, duck: 0.6, loud: 2, names: 100};
const N = Math.round(VOICE.rate * VOICE.piece);

/* ---------- bytes and base64 ---------- */
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function pack(b) {
	let s = ''; for (let i = 0; i < b.length; i += 3) { const x = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); s += AB[x >> 18] + AB[x >> 12 & 63] + (i + 1 < b.length ? AB[x >> 6 & 63] : '=') + (i + 2 < b.length ? AB[x & 63] : '=') }
	return s;
}
/* null: not base64, or more than a piece holds */
function unpack(s) {
	if (typeof s != 'string' || s.length % 4 || s.length > VOICE.max / 3 * 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return null;
	const t = s.replace(/=+$/, ''), b = new Uint8Array(t.length * 3 >> 2); let x = 0, n = 0, j = 0;
	for (const c of t) { x = x << 6 | AB.indexOf(c); n += 6; if (n >= 8) { n -= 8; b[j++] = x >> n & 255; x &= (1 << n) - 1 } }
	return b;
}

/* ---------- speaking ---------- */
/* o: {send(channel, n, a, last), channels, coder(out) (Opus below; tests give their own), changed(open), now} */
function mouth(o) {
	const now = o.now || (() => performance.now() / 1000), make = o.coder || coder;
	const M = {on: false, open: false, channel: null}; let n = 0, cur = null;
	const set = open => { if (M.open !== open) { M.open = open; if (o.changed) o.changed(open) } };
	/* the end of a spell: said once, after its last piece. A new spell does not wait for the old one's */
	const end = s => { if (s.over) return; s.over = true; try { s.coder.close() } catch (e) {} o.send(s.ch, n++, '', true); if (cur == s) cur = null };
	M.turn = on => { M.on = !!on; if (!on) M.release(true) };
	M.press = ch => {
		if (!M.on || !(o.channels || ['room', 'team']).includes(ch)) return false;
		if (M.open && cur.ch == ch) return true;
		M.release(true);
		const s = {ch, at: now(), over: false, coder: null};
		try { s.coder = make(b => { if (!s.over && b.length && b.length <= VOICE.max) o.send(s.ch, n++, pack(b), false) }, () => { end(s); if (cur == null) { M.channel = null; set(false) } }) } catch (e) { return false }
		cur = s; M.channel = ch; set(true); return true;
	};
	/* at once: what is not coded yet is let go */
	M.release = at1 => {
		const s = cur; if (!s) return; if (M.open) { M.channel = null; set(false) }
		if (at1) end(s); else Promise.resolve(s.coder.finish()).then(() => end(s), () => end(s));
	};
	/* sound from the microphone: one channel, 48,000 samples a second, any length. Taken only while a key is held */
	M.feed = f => {
		if (!M.open || !cur) return false;
		if (now() - cur.at > VOICE.held) { M.release(); return false }
		cur.coder.feed(f); return true;
	};
	return M;
}

/* ---------- hearing: one speaker's pieces in order, each with its time ---------- */
/* hear(n, b, last, t): piece n came at t (last: nothing more of this spell, from n on). due(t): those to play by t, in order,
   {n, b (null: it has not come), at}. least({wait, ahead}) (pace() below): waits at least so long from now on, what waits already too. Times are the player's clock, in seconds */
function line() {
	const L = {wait: VOICE.wait, lost: 0, late: 0}; let Q = [], last = -1e9, lo = 0, hi = 0, floor = 0, ahead = VOICE.ahead, most = VOICE.most;   /* Q: spells of speech, each {first, next, came, wait, end, got, gone} */
	const at = (s, n) => s.came + s.wait + (n - s.first) * VOICE.piece;
	L.least = p => { floor = p.wait; ahead = p.ahead; most = Math.max(VOICE.most, floor + 0.2); for (const s of Q) s.wait = Math.max(s.wait, floor) };
	L.hear = (n, b, fin, t) => {
		/* a new spell: after the last one's end or a pause, or with numbers far from those before */
		let s = Q[Q.length - 1]; if (s && (s.end !== null && n >= s.end || t - last > VOICE.gap || Math.abs(n - s.next) > 50)) s = null;
		last = t;
		if (!s) {
			if (fin) return;
			/* how unevenly the last spell's pieces came sets this one's wait; it shortens again by and by. Never before the last one is through */
			L.wait = Math.max(floor, Math.min(most, Math.max(VOICE.wait, L.wait * 0.9, hi - lo + ahead + 0.03))); lo = hi = 0;
			const p = Q[Q.length - 1], came = p ? Math.max(t, at(p, Math.max(p.next, p.end || 0, ...[...p.got.keys()].map(k => k + 1))) - L.wait) : t;
			if (Q.length > 3) Q.shift(); Q.push(s = {first: n, next: n, came, wait: L.wait, end: null, got: new Map(), gone: 0});
		}
		if (fin) { s.end = n; return }
		const d = t - s.came - (n - s.first) * VOICE.piece; lo = Math.min(lo, d); hi = Math.max(hi, d);
		if (n < s.next) { L.late++; L.wait = s.wait = Math.max(s.wait, Math.min(most, d + ahead + 0.03)); return }   /* (too late to play: the rest wait longer, by enough that one as late as this is in time: it must be here `ahead` before its time, and is looked for every 20 ms) */
		s.got.set(n, b);
	};
	L.due = t => {
		const out = [];
		for (let s; (s = Q[0]);) {
			if (s.end !== null && s.next >= s.end || !s.got.size && (Q.length > 1 || t - last > VOICE.gap)) { Q.shift(); continue }
			if (at(s, s.next) > t) break;
			const b = s.got.get(s.next) || null; s.got.delete(s.next);
			if (b) { L.lost += s.gone; s.gone = 0 } else s.gone++;
			out.push({n: s.next, b, at: at(s, s.next)}); s.next++;
		}
		return out;
	};
	return L;
}

/* how seldom the page gets round to playing: a slow computer in a big battle draws for a tenth of a second and more at a time, and what was
   due meanwhile is past. look(t) -> {ahead, wait}: how long before its time a piece must be taken, and how long speech must wait for that.
   By the third longest pause of the last two seconds: a single stumble makes nobody wait */
function pace() {
	let G = [], was = null;
	return t => {
		if (was !== null && t - was > 0.05) G.push([t, t - was]); was = t; G = G.filter(g => t - g[0] < 2);
		const g = G.length > 2 ? G.map(g => g[1]).sort((a, b) => b - a)[2] : 0;
		return g ? {ahead: Math.min(VOICE.slow, Math.max(VOICE.ahead, 2 * g + 0.03)), wait: Math.min(VOICE.slow, Math.max(VOICE.wait, 2.5 * g + 0.05))} : {ahead: VOICE.ahead, wait: VOICE.wait};
	};
}

/* ---------- everyone heard ---------- */
/* o: {muted(f) (typed chat's mute and block, chat.js: they hold for the voice too), loud ([[name, loudness]], as saved), save(loud), now} */
function ears(o) {
	o = o || {}; const now = o.now || (() => performance.now() / 1000), P = new Map(), key = s => String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 40);
	const fit = x => typeof x == 'number' && x >= 0 && x <= VOICE.loud ? x : 1;
	const saved = new Map((Array.isArray(o.loud) ? o.loud : []).filter(x => Array.isArray(x) && key(x[0])).slice(-VOICE.names).map(x => [key(x[0]), fit(x[1])]));
	const fresh = () => { const l = line(); l.least(least); return l };
	const who = f => { let p = P.get(f); if (!p) P.set(f, p = {line: fresh(), name: '', loud: 1, mute: false, ch: null, at: -1e9}); return p };
	let least = {ahead: VOICE.ahead, wait: VOICE.wait}; const E = {on: true, ducked: 1};
	/* the page is slow to look (pace): everyone waits so long at least */
	E.least = w => { if (w.wait === least.wait) return; least = w; for (const p of P.values()) p.line.least(w) };
	E.sit = (f, name) => { const p = who(f); p.name = key(name); p.loud = saved.has(p.name) ? saved.get(p.name) : 1 };
	E.left = f => P.delete(f);
	/* what waits to be played let go: nobody hears later what was said while this page could not play */
	E.clear = () => { for (const p of P.values()) { p.line = fresh(); p.at = -1e9 } };
	E.loud = f => who(f).loud;
	E.setLoud = (f, x) => { const p = who(f); p.loud = Math.max(0, Math.min(VOICE.loud, +x || 0)); if (p.name) { saved.delete(p.name); if (p.loud != 1) saved.set(p.name, p.loud); while (saved.size > VOICE.names) saved.delete(saved.keys().next().value); if (o.save) o.save([...saved]) } };
	E.mute = (f, yes) => { who(f).mute = !!yes };
	E.isMuted = f => !!(P.has(f) && P.get(f).mute || o.muted && o.muted(f));
	/* a piece as net.js gives it */
	E.hear = m => {
		if (!E.on || E.isMuted(m.f)) return false; const b = m.a ? unpack(m.a) : null; if (!b && !m.e) return false;
		const p = who(m.f), t = now(); if (b) { p.line.hear(m.n, b, false, t); p.ch = m.ch; p.at = t } if (m.e) { p.line.hear(b ? m.n + 1 : m.n, null, true, t); p.at = Math.min(p.at, t - 0.2) } return true;
	};
	/* what to play by t, each with its speaker and loudness */
	E.due = t => { const out = []; for (const [f, p] of P) for (const d of p.line.due(t)) if (d.b && E.on && !E.isMuted(f)) out.push({f, n: d.n, b: d.b, at: d.at, loud: p.loud}); return out };
	/* who speaks now, for their names on the screen */
	E.talking = () => { const t = now(), out = []; for (const [f, p] of P) if (E.on && t - p.at < 0.4 && !E.isMuted(f)) out.push({f, ch: p.ch}); return out };
	/* the game's own sound: lower while someone speaks, and back; dt seconds since the last time */
	E.duck = dt => { const want = E.talking().some(x => P.get(x.f).loud > 0) ? VOICE.duck : 1, k = dt / (want < E.ducked ? 0.15 : 0.6); return E.ducked += Math.max(-k, Math.min(k, want - E.ducked)) };
	E.stats = () => { let lost = 0, late = 0, wait = 0; for (const p of P.values()) { lost += p.line.lost; late += p.line.late; wait = Math.max(wait, p.line.wait) } return {lost, late, wait} };
	return E;
}

/* ---------- the browser's part: Opus, and playing ---------- */
const HOW = {codec: 'opus', sampleRate: VOICE.rate, numberOfChannels: 1, bitrate: VOICE.bits, opus: {frameDuration: VOICE.piece * 1e6, application: 'voip'}}, READ = {codec: 'opus', sampleRate: VOICE.rate, numberOfChannels: 1};
async function can() {
	try { return typeof AudioData != 'undefined' && !!((await AudioEncoder.isConfigSupported(HOW)).supported && (await AudioDecoder.isConfigSupported(READ)).supported) } catch (e) { return false }
}
/* one spell's sound to packets: feed(sound), finish() (what is left, then done), close(). failed: it cannot go on */
function coder(out, failed) {
	let buf = new Float32Array(N), k = 0, t = 0;
	const C = new AudioEncoder({output: c => { const b = new Uint8Array(c.byteLength); c.copyTo(b); out(b) }, error: () => { if (failed) failed() }});
	C.configure(HOW);
	const put = () => { if (C.state != 'configured') return; const a = new AudioData({format: 'f32-planar', sampleRate: VOICE.rate, numberOfFrames: N, numberOfChannels: 1, timestamp: t, data: buf}); C.encode(a); a.close(); t += VOICE.piece * 1e6; k = 0; buf = new Float32Array(N) };
	return {
		feed(f) { for (let i = 0; i < f.length;) { const m = Math.min(N - k, f.length - i); buf.set(f.subarray(i, i + m), k); k += m; i += m; if (k == N) put() } },
		finish() { if (k) put(); return C.state == 'configured' ? C.flush() : Promise.resolve() },
		close() { if (C.state != 'closed') C.close() }
	};
}
/* plays E's speakers on ctx (its clock is E's: give ears() now: () => ctx.currentTime); tick() at least 20 times a second */
function player(ctx, E, dest) {
	const S = new Map(), out = ctx.createGain(), look = pace(); out.connect(dest || ctx.destination); let dead = false;
	const speaker = f => {
		let s = S.get(f); if (s && s.dec.state == 'configured') return s;
		s = {gain: s ? s.gain : ctx.createGain(), at: [], pos: 0, dec: null}; s.gain.connect(out);
		s.dec = new AudioDecoder({error: () => {}, output: a => {
			/* which piece it is, by the sound so far: Chromium's decoder counts its time marks on, whatever a lost piece left out, and
			   another may give one packet in several parts. (A speaker whose pieces are not 60 ms spoils only their own voice) */
			while (s.pos >= N && s.at.length) { s.pos -= N; s.at.shift() }
			const at = s.at[0], off = s.pos / VOICE.rate, fr = a.numberOfFrames; s.pos += fr;
			if (at === undefined || dead || !fr) return a.close();
			const b = ctx.createBuffer(1, fr, a.sampleRate); a.copyTo(b.getChannelData(0), {planeIndex: 0, format: 'f32-planar'}); a.close();
			const when = Math.round((at + off) * ctx.sampleRate) / ctx.sampleRate; if (when < ctx.currentTime - 0.02) return;
			const src = ctx.createBufferSource(); src.buffer = b; src.connect(s.gain); src.onended = () => src.disconnect(); src.start(Math.max(when, ctx.currentTime));
		}});
		s.dec.configure(READ); S.set(f, s); return s;
	};
	return {
		out,
		tick() { if (dead) return; if (ctx.state != 'running') return E.clear(); const p = look(ctx.currentTime); E.least(p); for (const d of E.due(ctx.currentTime + p.ahead)) { if (d.at < ctx.currentTime - 0.02) continue; let s = speaker(d.f); if (s.at.length > 20) { this.left(d.f); s = speaker(d.f) } s.gain.gain.value = d.loud; s.at.push(d.at); try { s.dec.decode(new EncodedAudioChunk({type: 'key', timestamp: d.n * VOICE.piece * 1e6, duration: VOICE.piece * 1e6, data: d.b})) } catch (e) {} } },
		left(f) { const s = S.get(f); if (!s) return; S.delete(f); try { s.dec.close() } catch (e) {} s.gain.disconnect() },
		close() { dead = true; for (const f of [...S.keys()]) this.left(f); out.disconnect() }
	};
}

const RiftVoice = {VOICE, pack, unpack, mouth, line, pace, ears, can, coder, player};
if (isNode) module.exports = RiftVoice; else root.RiftVoice = RiftVoice;
})(typeof window != 'undefined' ? window : globalThis);
