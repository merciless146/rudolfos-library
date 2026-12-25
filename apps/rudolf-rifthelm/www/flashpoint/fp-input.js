/* ===== Rifthelm: Flashpoint: the controls (docs/plan-flashpoint.md Part 1, items 1 to 4; Part 3b) =====
   Keyboard and mouse (the mouse held by pointer lock), a gamepad (the standard layout), and touch (a stick on the
   left, looking by dragging on the right, and buttons), all at once: whichever moves last is what the HUD's hints
   show.
     Keyboard and mouse: W A S D move, the mouse looks; left button fires, right aims down the sights; Shift sprints,
     C or Z crouches (held; 0.9.0: no longer Ctrl), Space jumps (and mantles onto cover); R reloads, Q changes weapon, (0.32.0) M the way it fires (1 the primary, 2 the sidearm, 3 a heavy frame's heavy weapon), G throws a grenade,
     X (or the middle button) bashes with the weapon; E held revives a downed ally with the injector (and, held while downed, gives up); V changes shoulder, T changes
     to first person and back; L the suit's lamp, N night vision; (0.25.0) B calls an orbital strike and H a supply drop on the point
     the sights are on, in a battle under an assault's orbit, (0.26.0) and J a strafing run along the way the view faces; Tab shows the scores; Esc pauses.
     Gamepad: the left stick moves, the right looks; right trigger fires, left aims; A jumps, B crouches, X reloads (held:
     revives or gives up), Y changes weapon (held: the way it fires, 0.32.0), right bumper throws, left bumper bashes, left stick's click sprints, right stick's click changes
     the view (right shoulder, left shoulder, first person); the D-pad's up the suit's lamp, its down night vision, its left a strike and its right a supply drop;
     (0.26.0) the D-pad's left while aiming down the sights a strafing run; View shows the scores; Menu pauses.
   (0.9.0) Those are the defaults: every key, mouse button, the wheel and gamepad button is the player's to rebind
   (fp-settings.js, opts.cfg() the settings), and crouching, aiming and sprinting held or toggled; mouse, aiming, gamepad and
   touch sensitivity, either pitch inverted, the gamepad's dead zone and a left-handed touch layout. Esc always pauses.
   read() gives what is held now and what was pressed since the last read (once each).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const Fs = typeof module != 'undefined' ? require('./fp-settings.js') : root.RiftFpSettings;
/* the settings' actions as this module knows them; the held ones (the rest count once a press) */
const INT = {forward: 'f', back: 'b', left: 'l', right: 'r'};
const HELD = new Set(['f', 'b', 'l', 'r', 'sprint', 'crouch', 'fire', 'ads', 'use', 'scores']), MOVE = new Set(['f', 'b', 'l', 'r']);
function create(canvas, opts) {
	opts = opts || {};
	const cfg = () => opts.cfg ? opts.cfg() : Fs.DEFAULTS();
	let keyMap = {}, padMap = {};
	/* the keys and buttons read from the settings again (when they change) */
	function config() { const S = cfg(), km = Fs.keyMap(S); keyMap = {}; for (const c in km) keyMap[c] = INT[km[c]] || km[c]; padMap = Fs.padMap(S) }
	const K = new Set(), P = {}, I = {dyaw: 0, dpitch: 0, tog: {}, last: typeof matchMedia != 'undefined' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', touch: {move: null, look: null, btn: {}}, padPrev: {}, at: {}};
	const press = k => { P[k] = true };
	const SENS = () => cfg().controls.mouseSens / 100 * 0.0022, inv = d => d == 'pad' ? (cfg().controls.invertPad ? -1 : 1) : d == 'mouse' ? (cfg().controls.invertMouse ? -1 : 1) : 1;
	const onKey = (e, down) => { const k = keyMap[e.code]; if (!k || !I.active) return; if (k != 'pause') e.preventDefault(); I.last = 'keys';
		if (down) { if (!K.has(k) && !e.repeat) { press(k); I.at[k] = performance.now() } K.add(k); if (MOVE.has(k)) T.move = null; } else K.delete(k) };
	const kd = e => onKey(e, true), ku = e => onKey(e, false);
	addEventListener('keydown', kd); addEventListener('keyup', ku);
	/* (0.19.1, the owner's report of 2026-12-19, again: aiming still stopped the movement keys on the Chromium desktop) An input
	   readout, F8 in a battle: what the game is given (the last events, trusted or made by the desktop's mouse capture), what it
	   holds and what it reads, so what happens on the owner's computer can be seen */
	const LOG = [], note = (t, e, x) => { LOG.push({t: performance.now(), s: t + (x != null ? ' ' + x : '') + (e && e.relayed ? ' (sent on)' : e && e.isTrusted === false ? ' (relayed)' : '') + (e && e.repeat ? ' rep' : '')}); if (LOG.length > 12) LOG.shift() };
	const logEv = e => { const t = e.type; note(t, e, t.startsWith('key') ? e.code : t == 'mousedown' || t == 'mouseup' || t == 'contextmenu' ? 'b' + e.button : null) };
	const LOGGED = ['keydown', 'keyup', 'mousedown', 'mouseup', 'contextmenu', 'touchstart', 'touchend'];
	for (const t of LOGGED) addEventListener(t, logEv, true);
	const lb = () => note('window blur'), lf = () => note('window focus'); addEventListener('blur', lb); addEventListener('focus', lf);
	document.addEventListener('pointerlockchange', () => note('lock ' + (locked() ? 'on' : 'off'))); document.addEventListener('visibilitychange', () => note('hidden ' + document.hidden));
	const f8 = e => { if (e.code == 'F8' && !e.repeat) { I.readout = !I.readout; e.preventDefault() } }; addEventListener('keydown', f8, true);
	addEventListener('blur', () => { K.clear() }); document.addEventListener('visibilitychange', () => { if (document.hidden) K.clear() });
	/* the mouse, held by pointer lock. (0.4.1, the owner's report on Rudolf OS's native desktop, 2026-12-15: the mouse
	   was never taken) The lock is asked for on mousedown, as Rifthelm asks for it (play.js mouseLock): WebKit, the
	   native desktop's engine, grants it only within a click or a key, and pointerdown didn't count there. Clicks fire
	   and aim whether or not the lock is granted; a key, while the mouse is free, asks for it too. Where the engine
	   still won't lock it, the mouse looks without the lock: its movement turns the view as it does locked, and held
	   near a window's edge it keeps turning that way (the pointer can't go further), so the battle can be fought. */
	/* (0.33.1, the owner's report of 2026-12-23, the mouse lost again on the Chromium desktop) Asked for once, on going on after Esc,
	   the mouse was refused (Chromium gives it back to no one for a second after Esc, and never for Esc itself), the refusal
	   counted twice, and after two the keys never asked again: the battle went on with the pointer loose. Now a battle only says
	   that it wants the mouse, and the game kit (1.8.0, RG.holdMouse) sees to it for as long as it does. */
	const locked = () => document.pointerLockElement == canvas, Kit = root.RG && root.RG.holdMouse ? root.RG : null;
	const wants = () => !!I.active && !I.typing && fineMouse() && (locked() || !(I.lastTouch && performance.now() - I.lastTouch < 800));   /* (a touch doesn't ask for it, nor let it go) */
	const hold = () => { if (Kit) Kit.holdMouse(canvas, wants()) };
	const ask = () => { if (Kit) return hold(); if (locked() || !canvas.requestPointerLock) return; I.asked = performance.now(); try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { I.refused = (I.refused || 0) + 1 }) } catch (er) { I.refused = (I.refused || 0) + 1 } };
	const md = e => { if (!I.active || I.typing || (I.lastTouch && performance.now() - I.lastTouch < 800)) return; I.last = 'keys';
		if (!locked() && fineMouse()) ask();   /* (the kit has asked already, in this click) */
		if (e.button == 1 || e.button > 2) e.preventDefault();   /* (the middle button's scrolling; Back and Forward would leave the battle) */
		const k = keyMap['mouse:' + e.button]; if (!k || k == 'pause') return; if (!K.has(k)) press(k); if (HELD.has(k)) K.add(k) };
	const mu = e => { if (e.button > 2 && I.active) e.preventDefault(); const k = keyMap['mouse:' + e.button]; if (k) K.delete(k) };
	/* (0.9.0) the wheel: a press of what it's bound to */
	const wh = e => { if (!I.active || I.typing || !e.deltaY) return; const k = keyMap[e.deltaY < 0 ? 'wheel:up' : 'wheel:down']; if (!k) return; e.preventDefault(); if (k != 'pause') press(k) };
	/* (a browser may report the pointer's whole jump as one movement as the lock takes hold: the first tenth of a second's
	   are dropped. 0.9.0: past that, a movement is dropped only when it leaps out of nowhere (over 300 px straight after
	   a still or slow mouse); a quick turn, which comes as a run of large movements, is kept, and capped at 1,000 px a
	   movement, where 0.8.0 dropped every movement over 300 px and a fast flick of the mouse turned the view in jerks) */
	const mm = e => { if (!I.active || I.typing) return;
		if (!locked()) { const r = canvas.getBoundingClientRect(); I.px = (e.clientX - r.left) / (r.width || 1); I.py = (e.clientY - r.top) / (r.height || 1); I.over = I.px >= 0 && I.px <= 1 && I.py >= 0 && I.py <= 1;
			if (!fineMouse() || !I.over || (I.lastTouch && performance.now() - I.lastTouch < 800)) return }
		else if (performance.now() - (I.lockedAt || 0) < 120) return;
		const mx0 = e.movementX || 0, my0 = e.movementY || 0, big = Math.max(Math.abs(mx0), Math.abs(my0)), now = performance.now(), prev = now - (I.mvAt || 0) < 60 ? I.mvBig || 0 : 0; I.mvAt = now; I.mvBig = big;
		if (big > 300 && prev < 40) return; const cap = v => Math.max(-1000, Math.min(1000, v)); e = {movementX: cap(mx0), movementY: cap(my0)}; I.dyaw += (e.movementX || 0) * SENS(); I.dpitch -= (e.movementY || 0) * SENS() * inv('mouse') };
	const fineMouse = () => typeof matchMedia == 'undefined' || !matchMedia('(pointer: coarse)').matches || matchMedia('(any-pointer: fine)').matches;
	canvas.addEventListener('mousedown', md); addEventListener('mouseup', mu); addEventListener('mousemove', mm); canvas.addEventListener('wheel', wh, {passive: false});
	document.addEventListener('pointerlockerror', () => { I.refused = (I.refused || 0) + 1 });
	canvas.addEventListener('contextmenu', e => e.preventDefault());
	document.addEventListener('pointerlockchange', () => { const own = I.letGo && !locked(); I.letGo = false; if (locked()) I.lockedAt = performance.now(); else if (!own) K.clear(); if (!locked() && I.active && I.wasLocked && !own && opts.onUnlock) opts.onUnlock(); I.wasLocked = locked() });
	/* touch: the left half a stick, the right half looking; the buttons (fp-hud draws them) by their own handlers */
	const T = I.touch;
	const ts = e => { if (!I.active) return; I.last = 'touch'; I.lastTouch = performance.now(); for (const t of e.changedTouches) { if (t.target.closest && t.target.closest('[data-tb]')) continue; const left = cfg().touch.left ? t.clientX > innerWidth * 0.58 : t.clientX < innerWidth * 0.42;   /* (0.9.0: the stick on the right, left-handed) */
		if (left && !T.move) T.move = {id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY}; else if (!left && !T.look) T.look = {id: t.identifier, x: t.clientX, y: t.clientY} } e.preventDefault() };
	const tm = e => { for (const t of e.changedTouches) { if (T.move && t.identifier == T.move.id) { T.move.x = t.clientX; T.move.y = t.clientY }
		if (T.look && t.identifier == T.look.id) { const k = cfg().touch.sens / 100 * 0.0055; I.dyaw += (t.clientX - T.look.x) * k; I.dpitch -= (t.clientY - T.look.y) * k; T.look.x = t.clientX; T.look.y = t.clientY } } if (I.active) e.preventDefault() };
	const te = e => { for (const t of e.changedTouches) { if (T.move && t.identifier == T.move.id) T.move = null; if (T.look && t.identifier == T.look.id) T.look = null } if (!e.touches || !e.touches.length) T.move = T.look = null };
	canvas.addEventListener('touchstart', ts, {passive: false}); addEventListener('touchmove', tm, {passive: false}); addEventListener('touchend', te); addEventListener('touchcancel', te);
	/* a touch button: down holds it; a press counts once */
	function button(el, k) { const dn = e => { e.preventDefault(); e.stopPropagation(); I.last = 'touch'; if (!T.btn[k]) press(k); T.btn[k] = true; el.classList.add('on') }, up = e => { e.preventDefault(); T.btn[k] = false; el.classList.remove('on') };
		el.addEventListener('touchstart', dn, {passive: false}); el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
		el.addEventListener('pointerdown', e => { if (e.pointerType != 'touch') { e.stopPropagation(); press(k) } }) }
	/* a gamepad, read each frame */
	const dz = v => { const z = Math.min(0.9, cfg().controls.deadzone / 100); return Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z) };
	function pad(dt) { let g = null; try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.connected) { g = p; break } } catch (e) {} if (!g) return null;
		const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4)), ax = i => dz(g.axes[i] || 0);
		/* (0.9.0) the buttons as the settings have them; the reload button, held, injects while the injector has none of its own */
		const pb = a => padMap[a] != null && b(padMap[a]), own = padMap.use != null;
		const st = {fire: pb('fire'), ads: pb('ads'), jump: pb('jump'), crouch: pb('crouch'), x: pb('reload'), use: own && pb('use'), swap: pb('swap'), mode: padMap.mode != null && pb('mode'), nade: pb('nade'), bash: pb('bash'), sprint: pb('sprint'), shoulder: pb('view'), scores: pb('scores'), pause: pb('pause'), lamp: pb('lamp'), nv: pb('nv'), strike: pb('strike'), drop: pb('drop'), mx: ax(0), mz: -ax(1), lx: ax(2), ly: ax(3)};
		const any = Object.entries(st).some(([k, v]) => v === true || (typeof v == 'number' && Math.abs(v) > 0.2)); if (any) I.last = 'pad';
		st.strafe = pb('strafe');   /* (0.26.0: a strafing run's own button, if one is bound; else the strike's while aiming down the sights) */
		for (const k of ['jump', 'nade', 'bash', 'pause', 'lamp', 'nv', 'strike', 'drop', 'strafe', 'fire', 'ads', 'crouch', 'sprint']) if (st[k] && !I.padPrev[k]) press(k == 'strike' && st.ads && padMap.strafe == null ? 'strafe' : k);
		if (st.shoulder && !I.padPrev.shoulder) press('cycle');   /* (the right stick's click: right shoulder, left, first person) */
		/* (0.32.0) the weapon button: pressed, the next weapon; while the fire mode has no button of its own, a tap (let go within 0.3 s)
		   changes weapon and a hold changes the way it fires */
		if (padMap.mode != null) { if (st.swap && !I.padPrev.swap) press('swap'); if (st.mode && !I.padPrev.mode) press('mode') }
		else { if (st.swap && !I.padPrev.swap) I.padYt = 0; if (st.swap) { I.padYt = (I.padYt || 0) + dt; if (I.padYt >= 0.3 && !I.padYdone) { I.padYdone = true; press('mode') } } if (!st.swap && I.padPrev.swap) { if (!I.padYdone) press('swap'); I.padYdone = false } }
		if (own) { if (st.x && !I.padPrev.x) press('reload') }
		else { if (st.x && !I.padPrev.x) { I.padXt = 0 } if (st.x) I.padXt = (I.padXt || 0) + dt; if (!st.x && I.padPrev.x && (I.padXt || 0) < 0.3) press('reload') }
		st.held = !own && st.x && (I.padXt || 0) >= 0.3;
		I.padPrev = st;
		/* looking: a curve, quicker the further the stick goes; slower aiming */
		const k = cfg().controls.padSens / 100 * 2.8 * dt, c = v => Math.sign(v) * Math.pow(Math.abs(v), 1.7);
		I.dyaw += c(st.lx) * k * (st.ads ? 0.55 : 1); I.dpitch -= c(st.ly) * k * 0.75 * (st.ads ? 0.55 : 1) * inv('pad');
		return st }
	function read(dt) {
		if (I.active) hold();
		const g = pad(dt || 1 / 60), out = {mx: 0, mz: 0};
		/* (the owner's report of 2026-12-19: after aiming, W A S D and the arrows moved nothing until the Escape menu,
		   on the Chromium desktop, while looking and the other keys went on working) A movement key pressed always moves: of two
		   opposite keys both held (one of them perhaps never seen let go) the later pressed wins, where they cancelled before;
		   and a touch stick or a gamepad's stick takes over only while no movement key is held, where either took it over
		   whenever it read anything (a stick still held from a touch whose end was never seen, a pad resting off centre) */
		const ax = (p, n) => K.has(p) && K.has(n) ? ((I.at[p] || 0) >= (I.at[n] || 0) ? 1 : -1) : K.has(p) ? 1 : K.has(n) ? -1 : 0;
		out.mz = ax('f', 'b'); out.mx = ax('r', 'l'); const keyed = !!(out.mz || out.mx);
		if (T.move && !keyed) { const dx = (T.move.x - T.move.x0) / 55, dy = (T.move.y - T.move.y0) / 55, l = Math.hypot(dx, dy); out.mx = Math.max(-1, Math.min(1, dx)); out.mz = Math.max(-1, Math.min(1, -dy)); if (l > 1) { out.mx /= l; out.mz /= l } }
		if (g && !keyed && (Math.abs(g.mx) > 0 || Math.abs(g.mz) > 0)) { out.mx = g.mx; out.mz = g.mz }
		const tb = T.btn, C = cfg().controls;
		out.fire = K.has('fire') || !!tb.fire || !!(g && g.fire);
		/* (0.9.0) held, or toggled by a press: aiming, crouching and sprinting (a toggled sprint stops when you stop going forward or aim) */
		/* (a toggle flips on each press, however short: a key let go before the frame read it still counts) */
		const tog = (name, raw, mode) => { const hit = !!P[name]; P[name] = false; if (mode != 'toggle') return raw; if (hit) I.tog[name] = !I.tog[name]; return !!I.tog[name] };
		out.ads = tog('ads', K.has('ads') || !!tb.ads || !!(g && g.ads), C.aim);
		out.crouch = tog('crouch', K.has('crouch') || !!tb.crouch || !!(g && g.crouch), C.crouch);
		out.sprint = tog('sprint', K.has('sprint') || !!(g && g.sprint), C.sprint) || (I.last == 'touch' && out.mz > 0.92);
		if (C.sprint == 'toggle' && I.tog.sprint && (out.mz < 0.3 || out.ads)) { I.tog.sprint = false; if (I.last != 'touch' || out.mz <= 0.92) out.sprint = false }
		if (C.aim == 'toggle' && I.tog.ads && out.sprint) { I.tog.ads = false; out.ads = false }
		out.use = K.has('use') || !!tb.use || !!(g && (g.use || g.held)); out.scores = K.has('scores') || !!tb.scores || !!(g && g.scores);
		for (const k of ['jump', 'reload', 'swap', 'mode', 'nade', 'bash', 'shoulder', 'view', 'cycle', 'pause', 'w1', 'w2', 'w3', 'lamp', 'nv', 'strike', 'drop', 'strafe', 'chat', 'chatChannel']) { out[k] = !!P[k]; P[k] = false }
		out.firePress = !!P.fire; P.fire = false;   /* (0.9.0: a click quicker than the battle's step still fires) */
		/* (0.4.1) unlocked, the pointer held at a window's edge: the view keeps turning that way, faster nearer the edge */
		if (I.active && !I.typing && !locked() && I.over && I.last == 'keys' && fineMouse()) { const k = cfg().controls.mouseSens / 100 * 2.2 * (dt || 1 / 60), e = (p, lo) => p < lo ? -(lo - p) / lo : p > 1 - lo ? (p - (1 - lo)) / lo : 0;
			I.dyaw += e(I.px, 0.06) * k; I.dpitch -= e(I.py, 0.06) * k * 0.6 * inv('mouse') }
		out.dyaw = I.dyaw; out.dpitch = I.dpitch; I.dyaw = 0; I.dpitch = 0; out.dev = I.last; out.locked = locked();
		I.lastOut = out; return out }
	/* (0.26.2, the owner's report of 2026-12-21) a battle asks the desktop for its keys wherever the keyboard goes (gamekit 1.7.1) */
	function setActive(on) { I.active = on; if (root.RG && root.RG.wantKeys) root.RG.wantKeys(on); if (on) hold(); else { K.clear(); I.tog = {}; for (const k in P) P[k] = false; T.move = T.look = null; for (const k in T.btn) T.btn[k] = false; if (Kit) Kit.holdMouse(canvas, false); else if (document.pointerLockElement == canvas) try { document.exitPointerLock() } catch (e) {} } }
	/* (Stage D, Part D11) chat's line open: its keys never come here (chatui.js); the mouse is let go of, by ourselves (no menu for it), and
	   turns and fires nothing. A key held as it opened goes on until it is let go */
	function typing(on) { on = !!on; if (on == !!I.typing) return; I.typing = on; if (!on) return; K.delete('fire'); K.delete('ads'); I.dyaw = I.dpitch = 0;
		if (locked()) { I.letGo = true; if (Kit) Kit.holdMouse(canvas, false); else try { document.exitPointerLock() } catch (e) {} } }
	function destroy() { setActive(false); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('keydown', f8, true); removeEventListener('blur', lb); removeEventListener('focus', lf); for (const t of LOGGED) removeEventListener(t, logEv, true); removeEventListener('mouseup', mu); removeEventListener('mousemove', mm); canvas.removeEventListener('wheel', wh); removeEventListener('touchmove', tm); removeEventListener('touchend', te); removeEventListener('touchcancel', te) }
	config();
	/* the readout's lines */
	function readout() { if (!I.readout && !cfg().controls.readout) return null;   /* (0.21.1: or always, by the setting) */ const g = I.lastOut || {}, pads = typeof navigator != 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [], now = performance.now();
		return ['input (F8): ' + (document.hasFocus() ? 'focused' : 'NOT FOCUSED') + ' · mouse ' + (locked() ? 'held' : 'free') + ' · last ' + I.last,
			'held: ' + ([...K].join(' ') || '-') + ' · reads mx ' + (g.mx || 0).toFixed(2) + ' mz ' + (g.mz || 0).toFixed(2) + (g.ads ? ' · aiming' : '') + (g.sprint ? ' · sprint' : '') + (g.crouch ? ' · crouch' : ''),
			'touch stick: ' + (T.move ? 'held' : '-') + ' · pads: ' + (pads.map(p => (p.id || '?').slice(0, 24) + ' [' + p.axes.slice(0, 4).map(v => v.toFixed(2)).join(' ') + ']').join(', ') || '-')]
			.concat(LOG.slice().reverse().map(l => ((now - l.t) / 1000).toFixed(1) + ' s  ' + l.s)) }
	return {readout, read, button, setActive, typing, active: () => !!I.active, destroy, config, locked, last: () => I.last, lock: ask, wantsClick: () => I.active && !I.typing && I.last == 'keys' && fineMouse() && !locked() && (Kit ? Kit.mouseHold.waiting && !Kit.mouseHold.never : !I.asked)};   /* (the hint whenever the mouse is loose, but for a host that never gives it) */
}
const RiftFpInput = {create};
if (typeof module != 'undefined') module.exports = RiftFpInput; else root.RiftFpInput = RiftFpInput;
})(typeof window != 'undefined' ? window : globalThis);
