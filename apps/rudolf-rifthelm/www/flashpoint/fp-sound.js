/* ===== Rifthelm: Flashpoint: sound (Stage A) =====
   Made as it plays, with WebAudio, from noise and tones (no recordings): each weapon's shots
   (nearer, louder and brighter; a far one a dull crack), bolts cracking past, hits, a grenade's blast, the cannon's
   charge and its pulse, the ring's tones as it turns and is taken, a clone phasing in, a pod's fall, the injector,
   footfalls, (0.5.0) a gatling's barrels turning, a charge rising, the capacitor rifle's blip at full, its surge and its
   vent, the radio's click before each call; (0.2.0) the weather (rain, wind, blown snow) and thunder. Quiet until the first touch or key (browsers' rule).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
function create(opts) {
	opts = opts || {};
	let ctx = null, out = null, noise = null;
	const vol = () => (opts.volume ? opts.volume() : 0.8);
	function start() { if (ctx) { if (ctx.state == 'suspended') ctx.resume().catch(() => {}); return true }
		try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return false }
		out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.connect(ctx.destination);
		const n = ctx.sampleRate * 1.5, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1 } noise = b; return true }
	const t0 = () => ctx.currentTime;
	function env(g, a, peak, hold, rel, at) { const t = at || t0(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.setValueAtTime(Math.max(0.0002, peak), t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel) }
	function nz(dur, f, q, peak, type, pan, at) { if (!ctx) return; const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1;
		const g = ctx.createGain(); env(g, 0.003, peak * vol(), 0, dur, at); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.connect(fl); fl.connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(out) } else g.connect(out);
		s.start(at || t0(), Math.random()); s.stop((at || t0()) + dur + 0.05); return fl }
	function tone(f0, f1, dur, peak, type, pan, at) { if (!ctx) return; const o = ctx.createOscillator(); o.type = type || 'sine'; const t = at || t0(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
		const g = ctx.createGain(); env(g, 0.004, peak * vol(), 0, dur, t); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; o.connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(out) } else g.connect(out); o.start(t); o.stop(t + dur + 0.05) }
	/* the sounds: d the distance in metres, pan -1..1 */
	const near = d => 1 / (1 + (d || 0) / 12);
	let lastShot = 0; const loops = {};
	/* a held tone (made the first time it's wanted): its pitch and level moved as it goes */
	function held(name, type, f, level, cut) { if (!ctx || (!loops[name] && !level)) return;
		if (!loops[name]) { const src = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); src.type = type; fl.type = 'lowpass'; fl.frequency.value = cut; g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(out); src.start(); loops[name] = {src, g, fl} }
		loops[name].src.frequency.setTargetAtTime(f, t0(), 0.03); loops[name].g.gain.setTargetAtTime(level * vol(), t0(), 0.04) }
	const S = {
		start,
		shot(w, d, pan, mine, c) { if (!ctx) return; const k = near(d), t = t0(); if (!mine && t - lastShot < 0.012) return; lastShot = t;
			if (w == 'pistol') { tone(1400, 380, 0.09, 0.32 * k, 'square', pan); nz(0.08, 2600, 0.8, 0.5 * k, 'bandpass', pan) }
			else if (w == 'rotary') { nz(0.05, 1500, 0.8, 0.42 * k, 'bandpass', pan); nz(0.07, 260, 0.8, 0.4 * k, 'lowpass', pan) }
			else if (w == 'rotarycannon') { nz(0.06, 900, 0.7, 0.5 * k, 'bandpass', pan); nz(0.09, 170, 0.8, 0.62 * k, 'lowpass', pan) }
			else if (w == 'coil') { const p = 0.5 + 0.5 * (c == null ? 1 : c); tone(3200, 160, 0.16, 0.26 * k * p, 'sawtooth', pan); nz(0.05, 4200, 0.8, 0.6 * k * p, 'highpass', pan); nz(0.5, 180, 0.6, 0.6 * k * p, 'lowpass', pan) }
			else if (w == 'capacitor') { const p = 0.45 + 0.55 * (c == null ? 1 : c); tone(900 + 500 * p, 110, 0.12 + 0.16 * p, 0.34 * k * p, 'sawtooth', pan); nz(0.08 + 0.1 * p, 2300, 0.8, 0.5 * k * p, 'bandpass', pan); tone(120, 45, 0.25 * p, 0.4 * k * p, 'sine', pan) }
			else if (w == 'needle') { tone(2600, 1900, 0.06, 0.07 * k, 'sine', pan) }
			else if (w == 'rockets') { nz(0.5, 420, 0.6, 0.7 * k, 'lowpass', pan); nz(0.9, 1300, 0.6, 0.3 * k, 'bandpass', pan); tone(140, 60, 0.25, 0.4 * k, 'sine', pan) }
			else { tone(1800, 420, 0.07, 0.24 * k, 'sawtooth', pan); nz(0.06, 3400 - 1800 * (1 - k), 0.9, 0.42 * k, 'bandpass', pan); nz(0.14, 220, 0.7, 0.35 * k * k, 'lowpass', pan) } },
		/* (Part 3b, item 4) full charge's blip; the surge; the vent, hissing for as long as it lasts */
		blip() { tone(1480, 1480, 0.07, 0.13, 'sine') },
		surge() { nz(0.25, 2600, 0.8, 0.5, 'bandpass'); tone(900, 70, 0.35, 0.3, 'sawtooth') },
		vent(s) { nz((s || 2.5) * 0.9, 4200, 0.6, 0.16, 'highpass'); nz(0.5, 1200, 0.8, 0.2, 'bandpass') },
		/* the barrels' whirr by their speed (0 to 1), and a charge's hum rising to full and, past it, wavering */
		whirr(v, big) { held('whirr', 'sawtooth', (big ? 46 : 70) + (big ? 90 : 150) * v, v > 0.02 ? 0.035 + 0.05 * v : 0, 900) },
		hum(c, full, over) { const k = Math.min(1, c / full), past = over ? Math.max(0, c - full) : 0; held('hum', 'triangle', 180 + 520 * k + (past ? 40 * Math.sin(c * 42) * Math.min(1, past) : 0), c > 0.12 ? 0.03 + 0.05 * k : 0, 2400) },
		crack(pan) { nz(0.03, 5200, 2, 0.18, 'highpass', pan) },
		hit(head) { tone(head ? 2400 : 1700, head ? 2200 : 1500, 0.05, 0.12, 'triangle') },
		hurt() { nz(0.12, 500, 1.2, 0.4, 'lowpass'); tone(160, 90, 0.18, 0.18, 'sine') },
		boom(d, pan) { const k = near(d * 0.5); nz(0.9, 140, 0.6, 0.9 * k, 'lowpass', pan); nz(0.35, 900, 0.6, 0.45 * k, 'bandpass', pan); tone(90, 35, 0.6, 0.5 * k, 'sine', pan) },
		charge() { tone(120, 900, 2.8, 0.08, 'sawtooth') },
		pulse(d) { const k = near(d * 0.15); tone(70, 28, 1.6, 0.9 * k, 'sine'); nz(1.2, 260, 0.5, 0.6 * k, 'lowpass'); tone(2200, 300, 0.6, 0.12 * k, 'square') },
		ring(ours) { if (!ctx) return; const t = t0(); (ours ? [523, 659, 784] : [523, 415, 330]).forEach((f, i) => tone(f, f, 0.16, 0.14, 'triangle', 0, t + i * 0.12)) },
		tick() { tone(880, 880, 0.04, 0.05, 'square') },
		phase() { tone(300, 1400, 0.5, 0.12, 'sine'); nz(0.4, 3000, 3, 0.1, 'bandpass') },
		pod(d, pan) { const k = near(d * 0.3); nz(0.5, 300, 0.8, 0.7 * k, 'lowpass', pan); tone(110, 40, 0.5, 0.5 * k, 'sine', pan) },
		inject() { tone(600, 1200, 0.25, 0.08, 'sine') },
		revived() { tone(500, 1000, 0.35, 0.14, 'sine') },
		step(run) { nz(0.05, run ? 900 : 700, 1.5, run ? 0.07 : 0.05, 'bandpass') },
		reload() { if (!ctx) return; const t = t0(); nz(0.04, 2500, 3, 0.2, 'bandpass', 0, t); nz(0.05, 1600, 3, 0.25, 'bandpass', 0, t + 0.6) },
		radio() { nz(0.06, 2000, 2, 0.12, 'bandpass'); tone(1800, 1800, 0.05, 0.05, 'square') },
		down() { tone(400, 60, 0.9, 0.3, 'sine'); nz(0.6, 400, 1, 0.3, 'lowpass') },
		/* (0.7.0) a module breaking: a crack and the suit's falling two tones; one working again: two rising; the reserve's warning */
		broke() { if (!ctx) return; const t = t0(); nz(0.12, 3400, 1.2, 0.3, 'bandpass'); tone(620, 600, 0.12, 0.14, 'square', 0, t + 0.08); tone(390, 370, 0.22, 0.14, 'square', 0, t + 0.22) },
		mended() { if (!ctx) return; const t = t0(); tone(440, 440, 0.09, 0.1, 'triangle', 0, t); tone(660, 660, 0.14, 0.1, 'triangle', 0, t + 0.1) },
		air(left) { if (!ctx) return; const t = t0(); for (let i = 0; i < (left > 0 ? 2 : 4); i++) tone(980, 980, 0.08, 0.12, 'square', 0, t + i * 0.16) },
		click() { tone(1200, 1200, 0.02, 0.05, 'square') },
		/* (0.2.0) thunder, rolling, and the weather's own sound: rain, wind, blown snow or dust (looped, its level by how
		   hard it falls and blows) */
		thunder(d) { if (!ctx) return; const t = t0(), k = 1 / (1 + (d || 1000) / 1500); nz(2.6, 90, 0.5, 0.9 * k, 'lowpass', 0, t); nz(1.2, 300, 0.6, 0.4 * k, 'lowpass', 0, t + 0.15); tone(55, 30, 2, 0.4 * k, 'sine', 0, t) },
		weather(fall, wind, k) { if (!ctx) return; const want = {rain: fall == 'rain' ? 0.22 * k : 0, wind: Math.max(0, wind - 0.15) * 0.3, hiss: (fall == 'snow' || fall == 'dust') ? 0.08 * k : 0};
			for (const [name, f, type, q] of [['rain', 2800, 'bandpass', 0.5], ['wind', 380, 'lowpass', 0.8], ['hiss', 1500, 'bandpass', 0.7]]) {
				if (!loops[name] && want[name] > 0.003) { const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(out); src.start(); loops[name] = {src, g, fl} }
				if (loops[name]) { loops[name].g.gain.setTargetAtTime(want[name] * vol(), t0(), 0.8); if (name == 'wind') loops[name].fl.frequency.setTargetAtTime(300 + 260 * Math.sin(t0() * 0.37) * Math.sin(t0() * 0.11), t0(), 0.5) } } },
		quiet() { for (const k in loops) { try { loops[k].src.stop() } catch (e) {} delete loops[k] } }};
	return S }
const RiftFpSound = {create};
if (typeof module != 'undefined') module.exports = RiftFpSound; else root.RiftFpSound = RiftFpSound;
})(typeof window != 'undefined' ? window : globalThis);
