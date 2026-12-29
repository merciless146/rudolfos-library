/* ===== Sequencer: the instruments. These are Rifthelm's own (rudolfos-library apps/rudolf-rifthelm/www/music.js, its `voices`
   as of 2026-12-29, taken whole but for the part that plays a piece of Rifthelm's bar by bar): every sound is made here from
   oscillators, noise and filters, none is a recording. voices(C, out) builds them on an audio context (a live one to hear, an
   offline one to write a file) and gives one function for each: its time, length, note or notes, and loudness.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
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
	};
	return V;
}
const RudolfInstruments = {voices, hz};
if (typeof module != 'undefined' && module.exports) module.exports = RudolfInstruments; else root.RudolfInstruments = RudolfInstruments;
})(typeof self != 'undefined' ? self : this);
