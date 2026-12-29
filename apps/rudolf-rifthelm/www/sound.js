/* ===== Rifthelm: sound, made here with Web Audio (no sound files, so it costs almost nothing to download).
   Continuous layers follow the flight every frame (RiftSound.update):
   - the main drive: a low roar and rumble, louder with thrust, higher with speed;
   - the side and attitude thrusters (RCS, ACS): a hiss that puffs with every correction flight assist makes;
   - cruise: a drone that climbs with the cruise speed;
   - a quiet cockpit hum;
   - (cruise plan, Part 8) the low hum of the wake you have targeted, a high wake's a fifth above; and in a cruisebreaker's
     contest a tone that rises as the meter's mark goes to the attacker's end and falls as it goes to the defender's.
   Under g with the canopy broken, everything muffles as the strain rises and a heartbeat comes in; a blackout is
   near silence. One-off cues (RiftSound.cue): (M4) gunfire, hits on shields and hull, explosions, missile lock and
   incoming-missile warnings; alerts (orange: two tones; red: three fast), clearance, docking,
   collisions, cruise spool-up and drop-out, flight assist on and off, targeting; (0.8.1) a hit marker when your shot
   lands on another ship.
   (0.8.0) Where sounds come from: a cue given a place (cue's third argument: where it is from the camera, and how
   fast it's moving against you) is heard from there, through a panner that follows the camera's facing (listen):
   - on Headphones, all round (HRTF: left and right, ahead and behind, above and below); on Speakers, left and right;
     Off, from the middle as before (Settings, 3D sound);
   - farther off, quieter and duller (a low-pass that closes with distance), each kind with its own reach (gunfire a
     few hundred metres, explosions much farther);
   - coming or going, higher or lower (a Doppler shift from how fast it's closing);
   - the nearest few ships' engines heard all the time (ships), each from where it is, louder with its throttle;
   - in the cockpit a faint resonance of its own, none in the third-person view.
   At most 24 placed sounds play at once; past that a cue plays from the middle, as before.
   GPL-2.0-or-later. ===== */
(function () {
'use strict';
const A = window.RiftSound = {on: true};
let C = null, master, muffle, bus, noiseBuf, L = null, held = false, beatAt = 0;
/* (0.8.0) the space: headphones, speakers or off; placed voices playing; the pitch of the cue being made; the cockpit's resonance */
const GSPOOL = 0.3;   /* (0.8.2: a gatling's spool, as combat.js GATLING.spool) */
let SPACE = 'speakers', voices = 0, pk = 1, verb = null, verbIn = null, chaseView = false, SH = null;
const SP = {voices: 24, c: 2200, dullAt: 1600, dullMin: 450, ref: {gun: 140, hit: 25, boom: 700, crash: 120, engine: 90}, max: 12000, rolloff: 1.1, engines: 4, reach: 2500, verb: 0.1};
/* the mix (Settings): master, engines and ambience (the layers), effects (the cues), alerts and warnings */
let resumedAt = 0;
let eng, fx, alr, dest, VOL = {master: 80, engines: 80, effects: 80, alerts: 100};
const MASTER = 0.6, ALERTS = ['warning', 'critical', 'clearance', 'refused', 'lock', 'incoming', 'blackout'];
let DUCK = 1;   /* (voiceui.js: lower while others speak) */
const mv = () => A.on ? MASTER * VOL.master / 80 * DUCK : 0;
function ctx() {
	/* (0.9.10: while the browser holds sound back, asked again at most once a second, not on every frame) */
	if (C) { if (C.state == 'suspended' && !held) { const t = Date.now(); if (t - resumedAt > 1000) { resumedAt = t; C.resume().catch(() => {}) } } return C }
	try { C = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return null }
	master = C.createGain(); master.gain.value = mv(); master.connect(C.destination);
	muffle = C.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.5;
	const comp = C.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
	muffle.connect(comp); comp.connect(master);
	bus = C.createGain(); bus.gain.value = 1; bus.connect(muffle);
	eng = C.createGain(); eng.connect(bus); fx = C.createGain(); fx.connect(bus); alr = C.createGain(); alr.connect(bus); mix(); dest = fx;
	/* (0.8.0) the cockpit's resonance: a short, dark room the engines and effects pass through a little of */
	try {
		verb = C.createConvolver(); const n = Math.floor(C.sampleRate * 0.28), ir = C.createBuffer(2, n, C.sampleRate);
		for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.25; d[i] = lp * Math.pow(1 - i / n, 3) } }
		verb.buffer = ir; verbIn = C.createGain(); verbIn.gain.value = SP.verb; eng.connect(verbIn); fx.connect(verbIn); verbIn.connect(verb); verb.connect(bus);
	} catch (e) { verb = null }
	noiseBuf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
	const d = noiseBuf.getChannelData(0); let s = 7, b = 0;
	for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; const w = s / 1073741823.5 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.5 + b * 3 }
	layers();
	return C;
}
const noiseSrc = () => { const s = C.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s };
function filt(type, f, q) { const x = C.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q || 0.7; return x }
function gain(v) { const g = C.createGain(); g.gain.value = v; return g }
/* the continuous layers, started once and steered by update() */
function layers() {
	L = {};
	/* main drive: filtered noise plus two detuned saws */
	L.drive = gain(0); L.drive.connect(eng);
	L.driveF = filt('lowpass', 220, 0.9); L.driveF.connect(L.drive);
	const n1 = noiseSrc(); n1.connect(L.driveF); n1.start();
	L.saw = [55, 55.7].map(f => { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = gain(0.05); o.connect(g); g.connect(L.driveF); o.start(); return o });
	/* thrusters: band-passed hiss */
	L.rcs = gain(0); L.rcs.connect(eng);
	const rf = filt('bandpass', 1700, 1.2); rf.connect(L.rcs); const n2 = noiseSrc(); n2.playbackRate.value = 1.3; n2.connect(rf); n2.start();
	/* cruise: a drone with a slow beat */
	L.cruise = gain(0); L.cruise.connect(eng);
	L.cz = [110, 110.6, 165].map(f => { const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(L.cruise); o.start(); return o });
	/* cockpit hum */
	L.hum = gain(0.012); L.hum.connect(eng);
	const h = C.createOscillator(); h.type = 'sine'; h.frequency.value = 60; h.connect(L.hum); h.start();
	/* a wake's hum: two low sines a little apart, so that it beats, and their octave */
	L.wake = gain(0); L.wake.connect(eng);
	L.wk = [HUM, HUM * 1.02, HUM * 2.01].map((f, i) => { const o = C.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = gain(i == 2 ? 0.35 : 1); o.connect(g); g.connect(L.wake); o.start(); return o });
	/* the contest's tone: a triangle and its fifth */
	L.tug = gain(0); L.tug.connect(fx);
	L.tg = [TUG.f, TUG.f * 1.5].map((f, i) => { const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = gain(i ? 0.35 : 1); o.connect(g); g.connect(L.tug); o.start(); return o });
}
/* (distress.js) a distress signal in the telescope: radio static, hiss with a crackle in it, and over it a Morse tone. s: {static 0..1,
   morse 0..1, key (the tone is on)}, every frame while it is listened to; null: silent. Made at its first use */
let SG = null, sgAt = 0, sgOn = null;
A.signal = s => {
	/* (its captions: the static as it begins, the beeps as they come through; told with the sound off too) */
	const w = !s ? null : s.morse > 0.5 ? 'morse' : 'static'; if (w != sgOn) { sgOn = w; if (w && A.onCue) A.onCue(w) }
	if (!C || held || !L) return; if (!SG) { if (!s) return;
		SG = {st: gain(0), mo: gain(0), key: gain(0)}; SG.st.connect(fx); SG.mo.connect(fx); SG.key.connect(SG.mo);
		const hiss = filt('bandpass', 2100, 0.5), n = noiseSrc(); n.connect(hiss); hiss.connect(SG.st); n.start();
		/* the crackle: slow noise turns a second hiss up and down */
		const cr = filt('highpass', 900, 0.7), n2 = noiseSrc(), am = gain(0), lf = filt('lowpass', 9, 0.7), n3 = noiseSrc(), dp = gain(5); n2.playbackRate.value = 0.8; n3.playbackRate.value = 0.37; n2.connect(cr); cr.connect(am); am.connect(SG.st); n3.connect(lf); lf.connect(dp); dp.connect(am.gain); n2.start(0, 0.7); n3.start(0, 1.1);
		SG.o = [640, 1280].map((f, i) => { const o = C.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = gain(i ? 0.12 : 1); o.connect(g); g.connect(SG.key); o.start(); return o }) }
	sgAt = s ? C.currentTime : 0; set(SG.st.gain, s ? 0.2 * s.static : 0, 0.05); set(SG.mo.gain, s ? 0.075 * s.morse : 0, 0.05); set(SG.key.gain, s && s.key ? 1 : 0, 0.004);
};
/* (for the tests) as it is heard now */
A.signalNow = () => SG && {static: SG.st.gain.value, morse: SG.mo.gain.value, key: SG.key.gain.value};
/* a wake's hum, Hz; the contest's tone: in the middle of the meter, and how many octaves to either end */
const HUM = 74, TUG = {f: 260, oct: 1.1};
const tugFreq = m => TUG.f * Math.pow(2, TUG.oct * Math.max(-1, Math.min(1, m)));
const set = (p, v, tc) => p.setTargetAtTime(v, C.currentTime, tc || 0.06);

A.unlock = () => ctx();
/* (music.js) the context and where music goes in: past the cockpit's muffling, under the master volume; null until sound has begun */
A.bus = () => C && master ? {C, out: master} : null;
A.duck = k => { DUCK = k; if (C) set(master.gain, mv(), 0.03) };
A.setOn = on => { A.on = on; if (C) set(master.gain, mv(), 0.05) };
function mix() { if (!C) return; eng.gain.value = VOL.engines / 80; fx.gain.value = VOL.effects / 80; alr.gain.value = VOL.alerts / 100 }
A.setVolumes = v => { for (const k in VOL) if (typeof v[k] == 'number') VOL[k] = Math.max(0, Math.min(100, v[k])); if (C) { set(master.gain, mv(), 0.05); mix() } };
/* told of every cue (the captions) */
A.onCue = null;
/* pausing holds the sound */
A.hold = on => { held = on; if (!C) return; try { on ? C.suspend() : C.resume() } catch (e) {} };

/* every frame: f = {main 0..1, rcs 0..1, speed 0..1 (of top speed), cruise 0..1 or 0, strain 0..1, conscious, docked} */
let hums = false, tugs = false;
A.update = function (f) {
	/* (their captions, as each begins; told with the sound off too, as a cue's is) */
	if (!!f.wake != hums) { hums = !!f.wake; if (hums && A.onCue) A.onCue('wakehum') }
	if (!!f.tug != tugs) { tugs = !!f.tug; if (tugs && A.onCue) A.onCue('tug') }
	if (!C || held || !L) return;
	if (SG && sgAt && C.currentTime - sgAt > 0.3) A.signal(null);   /* (nobody listens to it any more: docked, a jump) */
	const out = f.docked ? 0 : 1;
	set(L.drive.gain, out * (0.03 + 0.32 * f.main) * (f.engines === false ? 0 : 1));
	set(L.driveF.frequency, 160 + 420 * f.main + 300 * f.speed);
	L.saw.forEach((o, i) => set(o.frequency, (52 + 30 * f.speed + 14 * f.main) * (i ? 1.013 : 1), 0.2));
	set(L.rcs.gain, out * Math.min(0.22, 0.25 * f.rcs), 0.03);
	set(L.cruise.gain, out * (f.cruise > 0 ? 0.05 + 0.05 * f.cruise : 0), 0.3);
	L.cz.forEach((o, i) => set(o.frequency, [110, 110.6, 165][i] * (1 + 1.5 * f.cruise), 0.4));
	set(L.hum.gain, f.docked ? 0.02 : 0.012);
	set(L.wake.gain, f.wake ? out * 0.075 * f.wake.k : 0, 0.35);
	if (f.wake) L.wk.forEach((o, i) => set(o.frequency, HUM * [1, 1.02, 2.01][i] * (f.wake.high ? 1.5 : 1), 0.2));
	set(L.tug.gain, f.tug ? (f.tug.held ? 0.045 : 0.028) : 0, 0.08);
	if (f.tug) L.tg.forEach((o, i) => set(o.frequency, tugFreq(f.tug.m) * (i ? 1.5 : 1), 0.08));
	/* g: muffle with strain; out cold, nearly silent */
	set(muffle.frequency, !f.conscious ? 180 : 18000 * Math.pow(0.04, Math.min(1, f.strain * 1.2)), 0.25);
	set(bus.gain, f.conscious ? 1 : 0.35, 0.4);
	/* a heartbeat once the strain is past halfway, faster as it climbs */
	if (f.strain > 0.5 || !f.conscious) {
		const now = C.currentTime, gap = !f.conscious ? 0.95 : 0.9 - 0.45 * (f.strain - 0.5) / 0.5;
		if (now > beatAt) { beatAt = now + gap; thump(now, 0.5); thump(now + 0.16, 0.35) }
	}
};
function thump(t, g) {
	const o = C.createOscillator(), a = C.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
	a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
	o.connect(a); a.connect(master); o.start(t); o.stop(t + 0.25);   /* straight to master: the heartbeat isn't muffled */
}
function tone(t, f, d, type, g, f2) {
	const o = C.createOscillator(), a = C.createGain(); o.type = type; o.frequency.setValueAtTime(f * pk, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2 * pk, t + d);
	a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); a.connect(dest || bus); o.start(t); o.stop(t + d + 0.02);
}
function burst(t, d, g, type, f) {
	const s = C.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = pk; const x = filt(type || 'lowpass', (f || 400) * pk); const a = C.createGain();
	a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(x); x.connect(a); a.connect(dest || bus); s.start(t, Math.random()); s.stop(t + d + 0.02);
}
const last = {};
A.cue = function (k, arg, at) {
	if (A.onCue) try { A.onCue(k) } catch (e) {}
	if (!A.on || !ctx() || held) return;
	dest = ALERTS.includes(k) ? alr : fx; pk = 1;
	/* (0.8.0) a cue with a place: heard from there */
	if (at && at.rel && !ALERTS.includes(k)) { const pl = placed(at.rel, at.vel, SP.ref[REACH[k] || 'gun']); if (pl) { dest = pl.node; pk = pl.k; if (k == 'boom') arg = 1 } }   /* (an explosion's distance is the panner's now) */
	const t = C.currentTime, now = performance.now();
	const gap = {collide: 250, warning: 400, critical: 400, tick: 60, pulse: 70, burst: 120, mining: 80, gatling: 45, driver: 120, heavy: 200, spool: 250, spooldown: 300, railCharge: 300, shieldHit: 90, hullHit: 120, hitmark: 40, boom: 150, lock: 600, incoming: 900}[k] || 0; if (gap && now - (last[k] || 0) < gap) return; last[k] = now;
	switch (k) {
	case 'warning': tone(t, 880, 0.14, 'square', 0.05); tone(t + 0.17, 660, 0.18, 'square', 0.05); break;
	case 'critical': for (let i = 0; i < 3; i++) tone(t + i * 0.11, 1250, 0.08, 'square', 0.06); break;
	case 'clearance': tone(t, 660, 0.12, 'sine', 0.08); tone(t + 0.13, 990, 0.2, 'sine', 0.08); break;
	case 'refused': tone(t, 300, 0.22, 'sawtooth', 0.05, 220); break;
	case 'docked': [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.09, f, 0.35, 'sine', 0.07)); break;
	case 'launch': burst(t, 1.2, 0.4, 'lowpass', 300); tone(t, 90, 1.0, 'sawtooth', 0.05, 140); break;
	case 'collide': burst(t, 0.45, Math.min(0.9, 0.25 + (arg || 0) / 60), 'lowpass', 260); tone(t, 120, 0.3, 'square', 0.05, 50); break;
	/* (L4.4, unstable.js) the ground about to go, a long low rumble; and going */
	case 'rumble': burst(t, 1.7, 0.7, 'lowpass', 110); tone(t, 46, 1.6, 'triangle', 0.14, 34); burst(t + 0.5, 1.1, 0.5, 'lowpass', 160); break;
	case 'cavein': burst(t, 2.0, 0.95, 'lowpass', 200); tone(t, 70, 1.4, 'triangle', 0.14, 26); for (let i = 0; i < 4; i++) burst(t + 0.25 + i * 0.22, 0.25, 0.4, 'lowpass', 520 - i * 70); break;
	case 'charge': tone(t, 140, 3.0, 'sawtooth', 0.035, 560); break;
	case 'cruise': burst(t, 1.4, 0.35, 'bandpass', 900); tone(t, 220, 0.9, 'triangle', 0.06, 880); break;
	case 'drop': burst(t, 1.0, 0.4, 'lowpass', 500); tone(t, 700, 0.8, 'triangle', 0.06, 120); break;
	/* (cruise plan, Part 8) a contest's four ends: forced out together, a crack and a long tumble down; thrown out alone, a snap and
	   a fall; a yield, two soft steps down; and slipping it, the hold's snap and a step up */
	case 'thrown': burst(t, 0.05, 0.4, 'highpass', 2200); burst(t, 1.7, 0.8, 'lowpass', 240); tone(t, 420, 1.5, 'sawtooth', 0.05, 55); tone(t + 0.25, 300, 1.2, 'triangle', 0.05, 70); break;
	case 'castout': burst(t, 0.04, 0.35, 'highpass', 3000); tone(t + 0.03, 980, 1.1, 'triangle', 0.07, 90); burst(t + 0.05, 1.1, 0.5, 'lowpass', 320); break;
	case 'yielded': burst(t, 0.9, 0.25, 'lowpass', 420); tone(t, 520, 0.35, 'sine', 0.06, 500); tone(t + 0.28, 390, 0.6, 'sine', 0.06, 370); break;
	case 'slip': burst(t, 0.03, 0.3, 'highpass', 3000); tone(t + 0.03, 520, 0.14, 'sine', 0.07, 700); tone(t + 0.16, 880, 0.4, 'sine', 0.06, 1050); break;
	case 'emergency': burst(t, 1.3, 0.8, 'lowpass', 220); for (let i = 0; i < 3; i++) tone(t + 0.2 + i * 0.11, 1250, 0.08, 'square', 0.06); break;
	case 'faOn': tone(t, 520, 0.08, 'sine', 0.06); tone(t + 0.08, 780, 0.1, 'sine', 0.06); break;
	case 'faOff': tone(t, 780, 0.08, 'sine', 0.06); tone(t + 0.08, 520, 0.1, 'sine', 0.06); break;
	case 'tick': tone(t, 1600, 0.03, 'square', 0.03); break;
	case 'radio': tone(t, 1250, 0.025, 'square', 0.02); tone(t + 0.05, 900, 0.03, 'square', 0.018); break;   /* (the prologue: a controller begins to speak) */
	case 'blackout': burst(t, 1.6, 0.3, 'lowpass', 120); break;
	case 'wake': tone(t, 300, 0.6, 'sine', 0.05, 600); break;
	case 'jump': set(L.wake.gain, 0, 0.2); burst(t, 2.6, 0.5, 'bandpass', 700); tone(t, 110, 2.4, 'sawtooth', 0.05, 1400); tone(t + 0.4, 220, 2.0, 'triangle', 0.05, 1800); break;
	case 'arrive': burst(t, 1.2, 0.45, 'lowpass', 600); tone(t, 900, 1.0, 'triangle', 0.06, 140); break;
	case 'destroyed': burst(t, 2.2, 1, 'lowpass', 180); tone(t, 80, 1.8, 'sawtooth', 0.08, 30); break;
	/* combat (M4): guns, hits, explosions at a distance (arg: 0..1 loudness), missile lock and warning */
	/* (0.8.2) the guns, each in layers: a click as it fires, its body, a thump through the hull; lasers pitch up as the
	   ship heats (arg: heat 0..1+); slow guns get ready again where you can hear it */
	case 'pulse': { const h = 1 + 0.3 * Math.min(1.2, arg || 0); burst(t, 0.012, 0.12, 'highpass', 4000); tone(t, 1650 * h, 0.08, 'sawtooth', 0.02, 520 * h); tone(t, 2400 * h, 0.05, 'sine', 0.018, 900 * h); tone(t, 140, 0.05, 'sine', 0.05, 70); break }
	case 'burst': { const h = 1 + 0.3 * Math.min(1.2, arg || 0); for (let i = 0; i < 3; i++) { burst(t + i * 0.045, 0.01, 0.1, 'highpass', 3800); tone(t + i * 0.045, 1250 * h, 0.06, 'sawtooth', 0.02, 430 * h) } tone(t, 120, 0.12, 'sine', 0.05, 60); break }
	case 'heavy': { const h = 1 + 0.3 * Math.min(1.2, arg || 0); burst(t, 0.02, 0.2, 'bandpass', 2600); tone(t, 760 * h, 0.32, 'sawtooth', 0.04, 150 * h); tone(t, 95, 0.25, 'sine', 0.08, 40);
		tone(t + 0.25, 180 * h, 0.55, 'sine', 0.012, 1100 * h); break }   /* (its capacitors charging again) */
	case 'mining': tone(t, 380, 0.09, 'triangle', 0.02, 360); burst(t, 0.08, 0.05, 'bandpass', 2400); break;
	case 'gatling': burst(t, 0.009, 0.2, 'highpass', 3000); burst(t, 0.035, 0.16, 'bandpass', 1500); tone(t, 105, 0.04, 'sine', 0.06, 55); break;
	case 'spool': tone(t, 180, GSPOOL, 'sawtooth', 0.022, 760); burst(t, GSPOOL, 0.05, 'bandpass', 1400); break;
	case 'spooldown': tone(t, 760, 0.8, 'sawtooth', 0.016, 140); break;
	case 'driver': burst(t, 0.015, 0.4, 'highpass', 2500); burst(t, 0.25, 0.45, 'lowpass', 900); tone(t, 60, 0.4, 'sine', 0.12, 28); tone(t, 2300, 0.6, 'sine', 0.015, 2150);
		burst(t + 0.35, 0.4, 0.08, 'highpass', 3500); tone(t + 0.55, 240, 0.06, 'square', 0.03, 200); tone(t + 0.62, 200, 0.06, 'square', 0.03, 160); break;   /* (the crack, the ring of the rails, the vent and the clack of the next slug) */
	case 'railCharge': tone(t, 140, Math.max(0.2, arg || 0.6), 'sawtooth', 0.02, 1400); tone(t, 280, Math.max(0.2, arg || 0.6), 'sine', 0.015, 2800); break;
	case 'missile': burst(t, 0.06, 0.3, 'lowpass', 600); burst(t, 0.9, 0.3, 'bandpass', 1600); tone(t, 400, 0.6, 'sawtooth', 0.025, 1200);
		tone(t + 0.7, 160, 0.08, 'square', 0.04, 120); burst(t + 0.72, 0.1, 0.1, 'lowpass', 500); tone(t + 0.85, 260, 0.05, 'square', 0.03, 240); break;   /* (the rack bringing the next one up) */
	case 'torpedo': burst(t, 0.1, 0.5, 'lowpass', 300); burst(t + 0.05, 1.6, 0.25, 'bandpass', 900); tone(t, 70, 1.0, 'sawtooth', 0.04, 220);
		tone(t + 1.4, 110, 0.15, 'square', 0.05, 80); burst(t + 1.45, 0.3, 0.15, 'lowpass', 400); break;
	case 'flare': burst(t, 0.3, 0.3, 'highpass', 2500); break;
	case 'shieldHit': tone(t, 300, 0.18, 'sine', 0.06, 900); burst(t, 0.15, 0.15, 'highpass', 1800); break;
	case 'hullHit': burst(t, 0.3, 0.6, 'lowpass', 300); tone(t, 90, 0.2, 'square', 0.05, 50); break;
	case 'boom': burst(t, 1.4, 0.2 + 0.6 * (arg == null ? 1 : arg), 'lowpass', 260); break;
	case 'lock': tone(t, 1800, 0.06, 'sine', 0.05); tone(t + 0.08, 1800, 0.06, 'sine', 0.05); tone(t + 0.16, 2400, 0.2, 'sine', 0.05); break;
	/* (the telescope, scope.js) its ping: arg {hz, vol}; and on a world that can be observed, two quick high notes */
	case 'scope': { const hz = arg && arg.hz || 400, v = arg && arg.vol || 0.5; tone(t, hz, 0.13, 'sine', 0.025 + 0.05 * v); tone(t, hz * 2, 0.05, 'sine', 0.012 * v); break }
	case 'scopeLock': tone(t, 1568, 0.07, 'sine', 0.06); tone(t + 0.075, 2093, 0.1, 'sine', 0.06); break;
	case 'chart': [880, 1175, 1568].forEach((f, i) => tone(t + i * 0.07, f, 0.12, 'sine', 0.045)); break;
	case 'hatch': burst(t, 0.6, 0.25, 'lowpass', 500); tone(t, 180, 0.5, 'square', 0.03, 120); break;
	case 'scoop': tone(t, 520, 0.08, 'triangle', 0.06); tone(t + 0.1, 780, 0.12, 'triangle', 0.06); burst(t, 0.3, 0.2, 'lowpass', 700); break;
	case 'incoming': for (let i = 0; i < 4; i++) tone(t + i * 0.09, 2100, 0.05, 'square', 0.05); break;
	/* (0.8.1) a hit marker: your own shot landing on another ship, a tick under the gunfire. On shields, a high glassy
	   tick; on the hull, a lower, drier one (arg 'hull') */
	case 'hitmark': if (arg == 'hull') { tone(t, 1750, 0.035, 'triangle', 0.045, 1300); burst(t, 0.018, 0.08, 'bandpass', 2600) } else { tone(t, 3100, 0.03, 'triangle', 0.035, 2600); burst(t, 0.012, 0.05, 'highpass', 5000) } break;
	}
	pk = 1; dest = fx;
};
/* ---------- (0.8.0) the space ---------- */
const REACH = {burst: 'gun', mining: 'gun', torpedo: 'gun', spool: 'gun', spooldown: 'gun', railCharge: 'gun', pulse: 'gun', gatling: 'gun', driver: 'gun', heavy: 'gun', missile: 'gun', flare: 'gun', shieldHit: 'hit', hullHit: 'hit', boom: 'boom', collide: 'crash'};
const len3 = v => Math.hypot(v[0], v[1], v[2]);
function setPos(p, v) { if (p.positionX) { p.positionX.value = v[0]; p.positionY.value = v[1]; p.positionZ.value = v[2] } else p.setPosition(v[0], v[1], v[2]) }
function panner(ref) {
	const p = C.createPanner(); p.panningModel = SPACE == 'headphones' ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse';
	p.refDistance = ref; p.maxDistance = SP.max; p.rolloffFactor = SP.rolloff; return p;
}
/* the pitch of something closing at vr m/s (negative: going away): a Doppler shift, kept within a fifth */
const doppler = vr => Math.max(0.67, Math.min(1.5, SP.c / (SP.c - vr)));
/* a placed cue's way in: dull with distance, then the panner; its pitch from how fast it's closing. Null: play it
   from the middle (3D sound off, or too many placed already) */
function placed(rel, vel, ref) {
	if (SPACE == 'off' || voices >= SP.voices) return null;
	const d = len3(rel), lp = filt('lowpass', Math.max(SP.dullMin, 18000 * Math.exp(-d / SP.dullAt))), p = panner(ref);
	setPos(p, rel); lp.connect(p); p.connect(fx); voices++;
	setTimeout(() => { voices--; try { lp.disconnect(); p.disconnect() } catch (e) {} }, 3200);
	const vr = vel && d > 1 ? -(vel[0] * rel[0] + vel[1] * rel[1] + vel[2] * rel[2]) / d : 0;
	return {node: lp, k: doppler(vr)};
}
A.setSpace = m => { SPACE = ['headphones', 'speakers', 'off'].includes(m) ? m : 'speakers'; if (SH) SH.forEach(v => { v.p.panningModel = SPACE == 'headphones' ? 'HRTF' : 'equalpower' }) };
A.space = () => SPACE;
/* every frame: the camera's facing (f, u: unit vectors in the world), and whether it's the third-person view */
A.listen = (f, u, chase) => {
	if (!C || held) return;
	const l = C.listener;
	if (l.forwardX) { l.forwardX.value = f[0]; l.forwardY.value = f[1]; l.forwardZ.value = f[2]; l.upX.value = u[0]; l.upY.value = u[1]; l.upZ.value = u[2] } else l.setOrientation(f[0], f[1], f[2], u[0], u[1], u[2]);
	if (chase != chaseView && verbIn) { chaseView = chase; set(verbIn.gain, chase ? 0 : SP.verb, 0.3) }
};
/* every frame: the nearest ships ({id, rel, vel, thrust 0..1, size (its length, m)}, nearest first): their engines */
A.ships = list => {
	if (!C || held || !L) return;
	if (!SH) SH = Array.from({length: SP.engines}, () => {
		const g = gain(0), lp = filt('lowpass', 300, 0.8), p = panner(SP.ref.engine), n = noiseSrc(); n.connect(lp);
		const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 48; const og = gain(0.05); o.connect(og); og.connect(lp);
		lp.connect(g); g.connect(p); p.connect(eng); n.start(); o.start();
		return {id: null, g, lp, p, o};
	});
	const on = SPACE != 'off' ? (list || []).slice(0, SP.engines) : [], used = new Set();
	for (const s of on) {
		let v = SH.find(x => x.id == s.id && !used.has(x)) || SH.find(x => !used.has(x) && !on.some(o => o.id == x.id)); if (!v) continue;
		used.add(v); v.id = s.id; setPos(v.p, s.rel);
		const d = len3(s.rel), vr = d > 1 ? -(s.vel[0] * s.rel[0] + s.vel[1] * s.rel[1] + s.vel[2] * s.rel[2]) / d : 0, k = doppler(vr), big = Math.min(1, Math.sqrt((s.size || 20) / 60));
		set(v.g.gain, (0.05 + 0.25 * (s.thrust || 0)) * (0.5 + 0.5 * big), 0.15);
		set(v.lp.frequency, (220 + 380 * (s.thrust || 0)) * k * (1.3 - 0.5 * big), 0.1); set(v.o.frequency, (60 - 22 * big + 20 * (s.thrust || 0)) * k, 0.1);
	}
	for (const v of SH) if (!used.has(v)) { set(v.g.gain, 0, 0.3); v.id = null }
};
A.placedNow = () => voices;
/* (for the tests) the wake's hum and the contest's tone as they are heard now */
A.layersNow = () => L && {wake: L.wake.gain.value, hum: L.wk[0].frequency.value, tug: L.tug.gain.value, tone: L.tg[0].frequency.value};
A.tugFreq = tugFreq;
A.engineVoices = () => (SH || []).map(v => ({id: v.id, at: v.p.positionX ? [v.p.positionX.value, v.p.positionY.value, v.p.positionZ.value] : null, model: v.p.panningModel}));
})();
