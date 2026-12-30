/* ===== Rifthelm: Flashpoint: sound (Stage A) =====
   Made as it plays, with WebAudio, from noise and tones (no recordings): each weapon's shots
   (nearer, louder and brighter; a far one a dull crack), bolts cracking past, hits, a grenade's blast, the cannon's
   charge and its pulse, the ring's tones as it turns and is taken, a clone phasing in, a pod's fall, the injector,
   footfalls, (0.5.0) a gatling's barrels turning, a charge rising, the capacitor rifle's blip at full, its surge and its
   vent, the radio's click before each call; (0.8.0) the mercenaries' voices, made by fp-voice.js a take at a time and kept,
   each from where it is, through the suit of a heavy frame or the radio; the shield's tone when it takes a hit; a bash; (0.2.0) the weather (rain, wind, blown snow) and thunder. Quiet until the first touch or key (browsers' rule).
   (0.9.0) Each sound at its own volume (fp-settings.js): opts.volume(cat), cat one of arms (the weapons), battle (explosions, the
   cannon, pods, footsteps, the jets, bashes), voices, radio (its calls and clicks), world (the weather, thunder) and alerts
   (hits, the ring, the suit's warnings and tones).
   (0.10.0, Part 4c item 5) behind(true): what plays next comes through a wall, muffled; others' footsteps near by.
   (docs/plan-flashpoint-stage-d.md Part D10) a weapon changed, a grenade thrown and landing, a ledge climbed, shots stopped by the
   Dreadnought's shield, the seed taken up, and the battle's end.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
function create(opts) {
	opts = opts || {};
	let ctx = null, out = null, noise = null, low = null, duck = 1;
	let cat = 'battle', wall = null, muffled = false;
	/* where a sound goes: straight out, or through a wall first (its highs gone and half its level) */
	const way = () => { if (!muffled) return out; if (!wall) { wall = ctx.createBiquadFilter(); wall.type = 'lowpass'; wall.frequency.value = 620; const g = ctx.createGain(); g.gain.value = 0.55; wall.connect(g); g.connect(out) } return wall };
	const vol = () => (opts.volume ? opts.volume(cat) : 0.8);
	function start() { if (ctx) { if (ctx.state == 'suspended') ctx.resume().catch(() => {}); return true }
		try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return false }
		out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; low = ctx.createGain(); low.gain.value = duck; out.connect(low); low.connect(ctx.destination);
		const n = ctx.sampleRate * 1.5, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1 } noise = b; return true }
	const t0 = () => ctx.currentTime;
	function env(g, a, peak, hold, rel, at) { const t = at || t0(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.setValueAtTime(Math.max(0.0002, peak), t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel) }
	function nz(dur, f, q, peak, type, pan, at) { if (!ctx) return; const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1;
		const g = ctx.createGain(); env(g, 0.003, peak * vol(), 0, dur, at); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.connect(fl); fl.connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(way()) } else g.connect(way());
		s.start(at || t0(), Math.random()); s.stop((at || t0()) + dur + 0.05); return fl }
	function tone(f0, f1, dur, peak, type, pan, at) { if (!ctx) return; const o = ctx.createOscillator(); o.type = type || 'sine'; const t = at || t0(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
		const g = ctx.createGain(); env(g, 0.004, peak * vol(), 0, dur, t); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; o.connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(way()) } else g.connect(way()); o.start(t); o.stop(t + dur + 0.05) }
	/* the sounds: d the distance in metres, pan -1..1 */
	const near = d => 1 / (1 + (d || 0) / 12);
	const Vo = root.RiftFpVoice, takes = {}, talking = {};
	/* (0.11.1) a take as a buffer: made a slice at a time by pump(), in the frame's spare time (fp-voice.js renderer); a take
	   wanted before it's made goes first, and is said when it's ready, if it isn't too late (a call 1.5 s, anything else 0.4 s).
	   0.8.0 made each take at once, 15 to 60 ms of work: a stall in the frame each time, one every 120 ms for the battle's first
	   minute while the rest were readied */
	const jobs = [], making = {}, waiting = [], nowMs = () => performance.now();
	const keyOf = (people, set, n) => people + '|' + set + '|' + n;
	function want(people, set, n, first) { const k = keyOf(people, set, n); if (takes[k] || making[k]) { if (first && making[k] && jobs.indexOf(making[k]) > 0) { jobs.splice(jobs.indexOf(making[k]), 1); jobs.unshift(making[k]) } return }
		const r = Vo.renderer ? Vo.renderer(people, set, n) : null; if (!r) return; const j = making[k] = {k, r}; first ? jobs.unshift(j) : jobs.push(j) }
	function pump(ms) { if (!ctx || !jobs.length) return; const t0 = nowMs();
		while (jobs.length && nowMs() - t0 < ms) { const j = jobs[0]; if (!j.r.step(Math.max(0.5, ms - (nowMs() - t0)))) break; jobs.shift(); delete making[j.k]; const r = j.r.result; if (r) { const b = ctx.createBuffer(1, r.data.length, r.rate); b.getChannelData(0).set(r.data); takes[j.k] = b } }
		/* what was waiting for its take */
		for (let i = 0; i < waiting.length; i++) { const w = waiting[i], b = takes[keyOf(w.q.people, w.q.set, w.q.take)], late = nowMs() - w.at > (w.q.radio ? 1500 : 400);
			if (b || late || !making[keyOf(w.q.people, w.q.set, w.q.take)]) { waiting.splice(i--, 1); if (b && !late) say(w.q, w.pan, b) } } }
	/* a take said (fp-voice.js director's cue q) */
	function say(q, pan, buf) { const t = t0() + (q.radio ? 0.09 : 0), was = talking[q.id];
			if (was) { try { was.g.gain.cancelScheduledValues(t0()); was.g.gain.setTargetAtTime(0, t0(), 0.015); was.s.stop(t0() + 0.08) } catch (e) {} }
			const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = q.pitch || 1; let at = s; const to = n => { at.connect(n); at = n };
			for (const [type, f, Q, gain] of (q.suit ? Vo.SUIT : []).concat(q.radio ? Vo.RADIO : [])) { const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = Q; if (gain) fl.gain.value = gain; to(fl) }
			if (!q.radio && q.d > 6) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = Math.max(900, 9000 / (1 + q.d / 8)); to(fl) }   /* (the air takes the edge off a far one) */
			cat = q.radio ? 'radio' : 'voices'; g.gain.value = (q.radio ? 0.3 : 0.55 * (q.d > 0 ? near(q.d) : 0.6)) * (q.suit ? 0.8 : 1) * vol(); to(g);
			if (ctx.createStereoPanner && !q.radio) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)) * Math.min(1, (q.d || 0) / 3); to(p) }
			at.connect(q.radio ? out : way()); if (q.radio) { cat = 'radio'; nz(0.05, 2000, 2, 0.1, 'bandpass', 0) } s.start(t); const me = talking[q.id] = {s, g}; s.onended = () => { if (talking[q.id] == me) delete talking[q.id] }; return true}
	let lastShot = 0, lastWard = -9; const loops = {};
	/* a held tone (made the first time it's wanted): its pitch and level moved as it goes */
	function held(name, type, f, level, cut) { if (!ctx || (!loops[name] && !level)) return;
		if (!loops[name]) { const src = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); src.type = type; fl.type = 'lowpass'; fl.frequency.value = cut; g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(out); src.start(); loops[name] = {src, g, fl} }
		loops[name].src.frequency.setTargetAtTime(f, t0(), 0.03); loops[name].g.gain.setTargetAtTime(level * vol(), t0(), 0.04) }
	const S = {
		start,
		/* everything lower while others speak (../voiceui.js): 1 as it is */
		duck(k) { duck = k; if (low) low.gain.setTargetAtTime(k, t0(), 0.03) },
		shot(w, d, pan, mine, c) { if (!ctx) return; const k = near(d), t = t0(); if (!mine && t - lastShot < 0.012) return; lastShot = t;
			if (w == 'pistol') { tone(1400, 380, 0.09, 0.32 * k, 'square', pan); nz(0.08, 2600, 0.8, 0.5 * k, 'bandpass', pan) }
			else if (w == 'rotary') { nz(0.05, 1500, 0.8, 0.42 * k, 'bandpass', pan); nz(0.07, 260, 0.8, 0.4 * k, 'lowpass', pan) }
			else if (w == 'rotarycannon') { nz(0.06, 900, 0.7, 0.5 * k, 'bandpass', pan); nz(0.09, 170, 0.8, 0.62 * k, 'lowpass', pan) }
			else if (w == 'coil') { const p = 0.5 + 0.5 * (c == null ? 1 : c); tone(3200, 160, 0.16, 0.26 * k * p, 'sawtooth', pan); nz(0.05, 4200, 0.8, 0.6 * k * p, 'highpass', pan); nz(0.5, 180, 0.6, 0.6 * k * p, 'lowpass', pan) }
			else if (w == 'capacitor') { const p = 0.45 + 0.55 * (c == null ? 1 : c); tone(900 + 500 * p, 110, 0.12 + 0.16 * p, 0.34 * k * p, 'sawtooth', pan); nz(0.08 + 0.1 * p, 2300, 0.8, 0.5 * k * p, 'bandpass', pan); tone(120, 45, 0.25 * p, 0.4 * k * p, 'sine', pan) }
			/* (0.27.0, Part 3c item 12) the burst rifle's sharp crack (three to a pull); the magnum's boom, low and long */
			else if (w == 'burst') { tone(2300, 600, 0.05, 0.22 * k, 'square', pan); nz(0.05, 3000 - 1400 * (1 - k), 1.1, 0.5 * k, 'bandpass', pan); nz(0.1, 300, 0.7, 0.32 * k * k, 'lowpass', pan) }
			else if (w == 'magnum') { tone(520, 70, 0.22, 0.42 * k, 'triangle', pan); nz(0.07, 1900, 0.7, 0.62 * k, 'bandpass', pan); nz(0.45, 150, 0.6, 0.6 * k, 'lowpass', pan) }
			/* (0.28.0) the shotgun's blast, broad and short, then (one's own) the lever's two clacks as it is worked */
			else if (w == 'lever') { nz(0.09, 900, 0.5, 0.8 * k, 'bandpass', pan); nz(0.3, 180, 0.6, 0.62 * k, 'lowpass', pan); tone(260, 60, 0.12, 0.3 * k, 'triangle', pan);
				if (mine) { nz(0.035, 2100, 4, 0.2, 'bandpass', 0, t + 0.2); nz(0.02, 5200, 5, 0.07, 'bandpass', 0, t + 0.3); nz(0.04, 1500, 4, 0.24, 'bandpass', 0, t + 0.52) } }
			/* (0.29.0) the grenade launcher's hollow thump, and (one's own) the drum's click as its spring turns the next round up */
			else if (w == 'launcher') { tone(170, 55, 0.2, 0.55 * k, 'triangle', pan); nz(0.12, 520, 1.2, 0.5 * k, 'bandpass', pan); nz(0.22, 160, 0.7, 0.4 * k, 'lowpass', pan);
				if (mine) { nz(0.018, 3900, 6, 0.16, 'bandpass', 0, t + 0.22); nz(0.012, 5200, 7, 0.07, 'bandpass', 0, t + 0.25) } }
			/* (0.30.0) the neutron lancer's shot: a deep crack, a sub-bass drop and the beam's long hiss */
			else if (w == 'neutron') { const kk = near(d * 0.5); nz(0.06, 2600, 0.7, 0.7 * kk, 'bandpass', pan); tone(95, 32, 0.5, 0.7 * kk, 'sine', pan); tone(1900, 240, 0.22, 0.22 * kk, 'sawtooth', pan); nz(0.9, 6200, 0.5, 0.22 * kk, 'highpass', pan, t + 0.03) }
			/* (0.32.0, Part 3d item 15) the Retro Carbine: a deeper crack than the carbine's, then (heard near) two softer knocks a moment apart,
			   the cover stopping (30 ms) and the rear assembly stopping (52 ms), and a third as they close (112 ms); on automatic a rolling rattle.
			   One's own: the spent case ringing on the ground */
			else if (w == 'retro') { tone(1250, 280, 0.08, 0.3 * k, 'sawtooth', pan); nz(0.06, 2400 - 1100 * (1 - k), 0.8, 0.5 * k, 'bandpass', pan); nz(0.16, 170, 0.7, 0.44 * k * k, 'lowpass', pan);
				if (d < 30) { const q = mine ? 1 : near(d * 2); nz(0.025, 900, 3, 0.16 * q, 'bandpass', pan, t + 0.03); nz(0.03, 520, 3, 0.2 * q, 'bandpass', pan, t + 0.052); nz(0.022, 1300, 4, 0.13 * q, 'bandpass', pan, t + 0.112) }
				if (mine) { tone(4100, 3900, 0.09, 0.035, 'triangle', 0.3, t + 0.55); tone(6150, 5900, 0.05, 0.02, 'sine', 0.3, t + 0.56) } }
			else if (w == 'needle') { tone(2600, 1900, 0.06, 0.07 * k, 'sine', pan) }
			else if (w == 'rockets') { nz(0.5, 420, 0.6, 0.7 * k, 'lowpass', pan); nz(0.9, 1300, 0.6, 0.3 * k, 'bandpass', pan); tone(140, 60, 0.25, 0.4 * k, 'sine', pan) }
			else { tone(1800, 420, 0.07, 0.24 * k, 'sawtooth', pan); nz(0.06, 3400 - 1800 * (1 - k), 0.9, 0.42 * k, 'bandpass', pan); nz(0.14, 220, 0.7, 0.35 * k * k, 'lowpass', pan) } },
		/* (Part 3b, item 4) full charge's blip; the surge; the vent, hissing for as long as it lasts */
		blip() { tone(1480, 1480, 0.07, 0.13, 'sine') },
		/* (Stage D, Part D10) a rocket's lock: one low note as it begins, two high ones once it has it */
		lock(on) { if (!on) { tone(760, 760, 0.05, 0.08, 'square'); return } tone(1180, 1180, 0.08, 0.12, 'square'); if (ctx) tone(1580, 1580, 0.12, 0.12, 'square', 0, t0() + 0.09) },
		surge() { nz(0.25, 2600, 0.8, 0.5, 'bandpass'); tone(900, 70, 0.35, 0.3, 'sawtooth') },
		vent(s) { nz((s || 2.5) * 0.9, 4200, 0.6, 0.16, 'highpass'); nz(0.5, 1200, 0.8, 0.2, 'bandpass') },
		/* the barrels' whirr by their speed (0 to 1), and a charge's hum rising to full and, past it, wavering */
		whirr(v, big) { held('whirr', 'sawtooth', (big ? 46 : 70) + (big ? 90 : 150) * v, v > 0.02 ? 0.035 + 0.05 * v : 0, 900) },
		hum(c, full, over) { const k = Math.min(1, c / full), past = over ? Math.max(0, c - full) : 0; held('hum', 'triangle', 180 + 520 * k + (past ? 40 * Math.sin(c * 42) * Math.min(1, past) : 0), c > 0.12 ? 0.03 + 0.05 * k : 0, 2400) },
		/* (0.30.0) a neutron lancer's coils: one's own whine rising as they charge (k, 0 to 1), a faint high note held once charged;
		   anyone's ready, a two-note chime from where they stand */
		whine(k, ready) { held('whine', 'sawtooth', ready ? 1760 : 160 + 1250 * k * k, ready ? 0.008 : k > 0.01 ? 0.012 + 0.05 * k : 0, ready ? 5000 : 900 + 2600 * k) },
		coiled(d, pan) { if (!ctx) return; const k = near(d * 0.6), t = t0(); tone(1320, 1320, 0.09, 0.12 * k, 'triangle', pan, t); tone(1980, 1980, 0.16, 0.1 * k, 'sine', pan, t + 0.08) },
		crack(pan) { nz(0.03, 5200, 2, 0.18, 'highpass', pan) },
		hit(head) { tone(head ? 2400 : 1700, head ? 2200 : 1500, 0.05, 0.12, 'triangle') },
		/* (0.8.0) one voice cue (fp-voice.js director): pan from -1 to 1. A soldier says one thing at a time; a call comes after
		   the radio's click */
		voice(q, pan) { if (!ctx || !Vo) return false; const b = takes[keyOf(q.people, q.set, q.take)]; if (b) return say(q, pan, b);
			want(q.people, q.set, q.take, true); for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].q.id == q.id) waiting.splice(i, 1); waiting.push({q, pan, at: nowMs()}); return true },
		pump,
		/* how many takes are still to be made (for the tests) */
		pending() { return jobs.length },

		/* every take the sides' peoples may say, queued to be made in the frames' spare time (pump) (people: the sides') */
		ready(people) { if (!ctx || !Vo || S.readying) return; S.readying = true; for (const p of new Set(people)) for (const set of [...Vo.PAINS, 'death', ...Vo.CALLS]) Vo.takes(p, set).forEach((_, i) => want(p, set, i, false)) },
		/* the shield taking a hit: the suit's own tone, nearer its end the lower */
		shield(d, pan, left) { const k = near(d) * (d ? 0.5 : 1), f = 620 + 520 * (left == null ? 1 : left); tone(f, f * 0.82, 0.1, 0.16 * k, 'triangle', pan); tone(f * 2.02, f * 1.7, 0.06, 0.05 * k, 'sine', pan) },
		bash(d, pan) { nz(0.16, 700, 0.8, 0.2 * near(d), 'bandpass', pan) },
		thud(d, pan) { const k = near(d); nz(0.09, 320, 0.9, 0.8 * k, 'lowpass', pan); nz(0.04, 1700, 1.5, 0.35 * k, 'bandpass', pan); tone(150, 60, 0.12, 0.5 * k, 'sine', pan) },
		jets() { nz(0.22, 900, 0.7, 0.16, 'bandpass'); nz(0.16, 3200, 0.6, 0.07, 'highpass') },
		hurt() { nz(0.12, 500, 1.2, 0.4, 'lowpass'); tone(160, 90, 0.18, 0.18, 'sine') },
		/* (0.14.0) the Riftborn's: a bolt of light's crackle, a Skitter's chitter, a slam, a giant's screech, a shot glancing off
		   plate, a shell or plate cracking, residue gathered, the wave's horn and the seed's alarm */
		rift(what, d, pan) { if (!ctx) return; const k = near(d), t = t0();
			if (what == 'shot') { tone(1400, 380, 0.16, 0.3 * k, 'sawtooth', pan); nz(0.08, 3200, 2, 0.25 * k, 'bandpass', pan) }
			else if (what == 'chitter') { for (let i = 0; i < 5; i++) nz(0.025, 2600 + i * 300, 6, 0.35 * k, 'bandpass', pan, t + i * 0.035) }
			else if (what == 'slam') { nz(0.14, 260, 0.8, 0.8 * k, 'lowpass', pan); tone(120, 50, 0.16, 0.5 * k, 'sine', pan) }
			else if (what == 'screech') { const kk = near(d * 0.3); tone(620, 210, 1.3, 0.35 * kk, 'sawtooth', pan); tone(655, 240, 1.2, 0.25 * kk, 'sawtooth', pan); nz(1.1, 1300, 1.2, 0.3 * kk, 'bandpass', pan) }
			else if (what == 'glance') { tone(2400, 1900, 0.09, 0.2 * k, 'triangle', pan); nz(0.05, 5200, 3, 0.18 * k, 'bandpass', pan) }
			else if (what == 'crack') { nz(0.22, 1100, 0.7, 0.7 * k, 'bandpass', pan); tone(300, 90, 0.25, 0.35 * k, 'square', pan) }
			else if (what == 'residue') tone(880, 1320, 0.09, 0.12, 'sine', 0);
			else if (what == 'horn') { tone(110, 98, 1.4, 0.32, 'sawtooth', 0); tone(165, 147, 1.4, 0.2, 'sawtooth', 0) }
			/* (0.15.0) a lance charging and loosed; a glob lobbed and landing; the tear's keening; a Harrow's scream */
			else if (what == 'charge') tone(180, 1100, 2, 0.18 * k, 'sawtooth', pan);
			else if (what == 'lance') { tone(2200, 300, 0.3, 0.45 * k, 'sawtooth', pan); nz(0.2, 2400, 1.5, 0.4 * k, 'bandpass', pan) }
			else if (what == 'lob') nz(0.18, 600, 2, 0.4 * k, 'bandpass', pan);
			else if (what == 'splash') { nz(0.3, 500, 0.8, 0.55 * k, 'lowpass', pan); tone(220, 90, 0.25, 0.25 * k, 'sine', pan) }
			else if (what == 'keen') { tone(1250, 1650, 2.6, 0.18, 'sine', 0); tone(1320, 1580, 2.6, 0.14, 'sine', 0) }
			else if (what == 'scream') { const kk = near(d * 0.5); tone(900, 300, 1.1, 0.5 * kk, 'sawtooth', pan); tone(960, 340, 1.0, 0.35 * kk, 'square', pan); nz(1, 2600, 0.6, 0.5 * kk, 'bandpass', pan) }
			/* (Stage D, Part D10) a Seedbearer taking the seed up: a low swell, two voices a little apart */
			else if (what == 'seed') { const kk = near(d * 0.3); tone(98, 196, 0.9, 0.34 * kk, 'sawtooth', pan); tone(147, 298, 0.9, 0.2 * kk, 'sine', pan, t + 0.06) }
			else if (what == 'alarm') { for (let i = 0; i < 3; i++) tone(740, 520, 0.22, 0.3, 'square', 0, t + i * 0.3) } },
		/* (0.26.0) a fighter's strafing pass: its roar rising and its guns' rattle */
		flyby(d, pan) { const k = near(d * 0.25); nz(2.4, 520, 0.5, 0.55 * k, 'bandpass', pan); nz(1.8, 2600, 0.6, 0.22 * k, 'highpass', pan); tone(150, 70, 2.2, 0.12 * k, 'sawtooth', pan); for (let i = 0; i < 4; i++) nz(0.5, 1500 + 300 * i, 1.2, 0.15 * k, 'bandpass', pan) },
		boom(d, pan) { const k = near(d * 0.5); nz(0.9, 140, 0.6, 0.9 * k, 'lowpass', pan); nz(0.35, 900, 0.6, 0.45 * k, 'bandpass', pan); tone(90, 35, 0.6, 0.5 * k, 'sine', pan) },
		charge() { tone(120, 900, 2.8, 0.08, 'sawtooth') },
		pulse(d) { const k = near(d * 0.15); tone(70, 28, 1.6, 0.9 * k, 'sine'); nz(1.2, 260, 0.5, 0.6 * k, 'lowpass'); tone(2200, 300, 0.6, 0.12 * k, 'square') },
		ring(ours) { if (!ctx) return; const t = t0(); (ours ? [523, 659, 784] : [523, 415, 330]).forEach((f, i) => tone(f, f, 0.16, 0.14, 'triangle', 0, t + i * 0.12)) },
		tick() { tone(880, 880, 0.04, 0.05, 'square') },
		phase() { tone(300, 1400, 0.5, 0.12, 'sine'); nz(0.4, 3000, 3, 0.1, 'bandpass') },
		pod(d, pan) { const k = near(d * 0.3); nz(0.5, 300, 0.8, 0.7 * k, 'lowpass', pan); tone(110, 40, 0.5, 0.5 * k, 'sine', pan) },
		inject() { tone(600, 1200, 0.25, 0.08, 'sine') },
		revived() { tone(500, 1000, 0.35, 0.14, 'sine') },
		behind(v) { muffled = !!v },
		footfall(d, pan) { const k = near(d * 2.2); nz(0.06, 620, 1.4, 0.3 * k, 'bandpass', pan); nz(0.04, 150, 0.8, 0.25 * k, 'lowpass', pan) },
		step(run) { nz(0.05, run ? 900 : 700, 1.5, run ? 0.07 : 0.05, 'bandpass') },
		reload(w, o) { if (!ctx) return; const t = t0();
			/* (0.27.0) the revolver: the cylinder swung out, the empties dropped, the speedloader's push, its spin (a run of clicks) and the snap shut */
			/* (0.32.0) the Retro Carbine: the catch, the magazine rocked forward and out, the new one hooked in at the front and rocked back
			   until it clicks (a drum or a cassette slower and heavier), at its share of the reload's time (o.dur; from empty the last 0.5 s
			   is the charging handle's, rack()) */
			if (w == 'retro') { const D = (o && o.dur || 2.4) - (o && o.empty ? 0.5 : 0), hv = o && (o.feed == 'drum' || o.feed == 'cassette') ? 1.6 : 1;
				nz(0.03, 2600, 5, 0.16, 'bandpass', 0, t + 0.05); nz(0.07, 700 / hv, 2, 0.18 * hv, 'bandpass', 0, t + D * 0.12); nz(0.05, 400, 1.5, 0.08 * hv, 'lowpass', 0, t + D * 0.3);
				nz(0.06, 900 / hv, 2.5, 0.2 * hv, 'bandpass', 0, t + D * 0.48); nz(0.08, 520 / hv, 2, 0.22 * hv, 'bandpass', 0, t + D * 0.66); nz(0.02, 3800, 6, 0.2, 'bandpass', 0, t + D * 0.68); return }
			if (w == 'lever') { nz(0.04, 1900, 4, 0.2, 'bandpass', 0, t + 0.05); return }   /* (0.28.0: its action opened; each shell is round()) */
			if (w == 'neutron') { nz(0.05, 900, 2, 0.16, 'bandpass', 0, t); tone(120, 160, 0.3, 0.06, 'triangle', 0, t + 0.02); return }   /* (0.30.0: the spent cell out; the coils' whine is whine()) */
			if (w == 'launcher') { nz(0.05, 1300, 3, 0.2, 'bandpass', 0, t + 0.04); tone(900, 700, 0.06, 0.05, 'triangle', 0, t + 0.06); return }   /* (0.29.0: the gate swung open; each grenade is round(w)) */
			if (w == 'magnum') { nz(0.04, 2200, 3, 0.2, 'bandpass', 0, t); for (let i = 0; i < 4; i++) nz(0.03, 3400, 4, 0.08, 'bandpass', 0, t + 0.3 + i * 0.04); nz(0.06, 1300, 3, 0.22, 'bandpass', 0, t + 1.1); for (let i = 0; i < 7; i++) nz(0.012, 4200, 6, 0.1 * (1 - i / 9), 'bandpass', 0, t + 1.6 + i * 0.035); nz(0.05, 1800, 3, 0.26, 'bandpass', 0, t + 2.0); return }
			nz(0.04, 2500, 3, 0.2, 'bandpass', 0, t); nz(0.05, 1600, 3, 0.25, 'bandpass', 0, t + 0.6) },
		/* (0.28.0) a shell pushed in through the breech: a slide and a click; and the action shut again */
		round(w) { if (!ctx) return; const t = t0(); if (w == 'launcher') { nz(0.07, 650, 2, 0.2, 'bandpass', 0, t); nz(0.016, 4100, 6, 0.15, 'bandpass', 0, t + 0.09); return }   /* (0.29.0: a grenade pushed into its chamber, and the drum's click) */
			nz(0.05, 1100, 2.5, 0.16, 'bandpass', 0, t); nz(0.018, 3600, 6, 0.14, 'bandpass', 0, t + 0.06) },
		/* (0.29.0) a launched grenade that hadn't armed, striking something and bouncing off it */
		clink(d, pan) { if (!ctx) return; const k = near(d); nz(0.03, 2800, 5, 0.3 * k, 'bandpass', pan); tone(1500, 1100, 0.05, 0.08 * k, 'triangle', pan) },
		/* (Stage D, Part D10) the weapon in hand put away and the next brought up, a large one slower and heavier (small: a sidearm, quick
		   and light): a rustle, the grip taken, and the catch as it comes to the shoulder */
		swap(mount) { if (!ctx) return; const t = t0(), big = mount == 'large', at = big ? 0.62 : mount == 'small' ? 0.24 : 0.32, h = big ? 0.6 : mount == 'small' ? 1.4 : 1;
			nz(0.12, 1100 * h, 0.8, 0.09, 'bandpass', 0, t); nz(0.05, 700 * h, 2, 0.17, 'bandpass', 0, t + at * 0.5); nz(0.025, 2700 * h, 5, 0.17, 'bandpass', 0, t + at); if (big) tone(130, 80, 0.1, 0.1, 'sine', 0, t + at) },
		/* a grenade thrown: the pin's tick (one's own) and the arm's rush of air */
		toss(d, pan, mine) { if (!ctx) return; const k = near(d), t = t0(); if (mine) nz(0.015, 4300, 7, 0.15, 'bandpass', 0, t); nz(0.16, 780, 0.8, 0.26 * k, 'bandpass', pan, t + 0.03); nz(0.1, 1900, 0.9, 0.09 * k, 'bandpass', pan, t + 0.06) },
		/* ...and striking the ground, v how hard (0 to 1): a dull knock and the casing's ring */
		land(d, pan, v) { if (!ctx) return; const k = near(d) * (0.35 + 0.65 * v); nz(0.045, 1250, 2.5, 0.42 * k, 'bandpass', pan); tone(820, 610, 0.07, 0.12 * k, 'triangle', pan) },
		/* up over a ledge: the hands' slap on it, the suit dragged over, and the feet */
		climb(d, pan) { if (!ctx) return; const k = near(d * 1.5), t = t0(); nz(0.05, 480, 1.2, 0.34 * k, 'bandpass', pan, t); nz(0.2, 1300, 0.7, 0.1 * k, 'bandpass', pan, t + 0.05); nz(0.06, 260, 0.9, 0.36 * k, 'lowpass', pan, t + 0.22) },
		/* shots spent on the Dreadnought's shield: a glassy ring that sinks (one at a time, however many strike it) */
		ward(d, pan) { if (!ctx) return; const t = t0(); if (t - lastWard < 0.09) return; lastWard = t; const k = near(d * 0.5); tone(1150, 520, 0.22, 0.2 * k, 'sine', pan, t); tone(1740, 860, 0.14, 0.08 * k, 'triangle', pan, t); nz(0.06, 3600, 1.5, 0.12 * k, 'bandpass', pan, t) },
		/* the battle's end, after the radio's click: won, four notes rising; lost, three falling; a draw, one held */
		end(how) { if (!ctx) return; const t = t0() + 0.35, L = how == 'won' ? [392, 494, 587, 784] : how == 'lost' ? [392, 311, 233] : [392, 392];
			L.forEach((f, i) => { const last = i == L.length - 1, at = t + i * 0.17; tone(f, f, last ? 1.1 : 0.24, 0.1, 'triangle', 0, at); tone(f / 2, f / 2, last ? 1.2 : 0.24, 0.06, 'sine', 0, at) }) },
		/* (0.32.0) the Retro Carbine's rear sight pulled back and let fly; its selector's click; the disconnector's small one; the hammer on nothing */
		rack() { if (!ctx) return; const t = t0(); nz(0.09, 1500, 3, 0.18, 'bandpass', 0, t); nz(0.02, 3300, 6, 0.14, 'bandpass', 0, t + 0.1); nz(0.05, 1100, 3, 0.3, 'bandpass', 0, t + 0.24); nz(0.03, 520, 3, 0.2, 'bandpass', 0, t + 0.26) },
		selector() { if (!ctx) return; nz(0.012, 4600, 7, 0.14, 'bandpass', 0, t0()); tone(2100, 2000, 0.02, 0.04, 'square', 0, t0() + 0.01) },
		reset() { if (!ctx) return; nz(0.008, 5400, 8, 0.06, 'bandpass', 0, t0()) },
		dry() { if (!ctx) return; nz(0.015, 3000, 6, 0.22, 'bandpass', 0, t0()); tone(1700, 1500, 0.02, 0.05, 'triangle', 0, t0()) },
		shut() { if (!ctx) return; nz(0.04, 1500, 4, 0.24, 'bandpass', 0, t0()) },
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
	/* (0.9.0) which volume each sound is played at */
	const CAT = {lock: 'arms', whine: 'arms', coiled: 'arms', shot: 'arms', blip: 'arms', surge: 'arms', vent: 'arms', whirr: 'arms', hum: 'arms', crack: 'arms', reload: 'arms', click: 'arms', round: 'arms', clink: 'arms', shut: 'arms', rack: 'arms', selector: 'arms', reset: 'arms', dry: 'arms', swap: 'arms', ward: 'arms',
		hit: 'alerts', shield: 'alerts', ring: 'alerts', tick: 'alerts', hurt: 'alerts', down: 'alerts', broke: 'alerts', mended: 'alerts', air: 'alerts', inject: 'alerts', revived: 'alerts', phase: 'alerts', end: 'alerts',
		radio: 'radio', thunder: 'world', weather: 'world', voice: 'voices'};
	for (const k of Object.keys(S)) if (typeof S[k] == 'function' && !['start', 'quiet', 'ready', 'behind'].includes(k)) { const fn = S[k], c = CAT[k] || 'battle'; S[k] = function () { cat = c; return fn.apply(S, arguments) } }
	return S }
const RiftFpSound = {create};
if (typeof module != 'undefined') module.exports = RiftFpSound; else root.RiftFpSound = RiftFpSound;
})(typeof window != 'undefined' ? window : globalThis);
