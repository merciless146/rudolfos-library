/* ===== Rifthelm: Flashpoint: the controls (docs/plan-flashpoint.md Part 1, items 1 to 4; Part 3b) =====
   Keyboard and mouse (the mouse held by pointer lock), a gamepad (the standard layout), and touch (a stick on the
   left, looking by dragging on the right, and buttons), all at once: whichever moves last is what the HUD's hints
   show.
     Keyboard and mouse: W A S D move, the mouse looks; left button fires, right aims down the sights; Shift sprints,
     C crouches (held), Space jumps (and mantles onto cover); R reloads, Q changes weapon (1 the primary, 2 the sidearm, 3 a heavy frame's heavy weapon), G throws a grenade,
     X (or the middle button) bashes with the weapon; E held revives a downed ally with the injector (and, held while downed, gives up); V changes shoulder, T changes
     to first person and back; L the suit's lamp, N night vision; Tab shows the scores; Esc pauses.
     Gamepad: the left stick moves, the right looks; right trigger fires, left aims; A jumps, B crouches, X reloads (held:
     revives or gives up), Y changes weapon, right bumper throws, left bumper bashes, left stick's click sprints, right stick's click changes
     the view (right shoulder, left shoulder, first person); the D-pad's up the suit's lamp, its down night vision;
     View shows the scores; Menu pauses.
   read() gives what is held now and what was pressed since the last read (once each).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
function create(canvas, opts) {
	opts = opts || {};
	const K = new Set(), P = {}, I = {dyaw: 0, dpitch: 0, mouse: {fire: false, ads: false}, last: typeof matchMedia != 'undefined' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', touch: {move: null, look: null, btn: {}}, padPrev: {}};
	const press = k => { P[k] = true };
	const SENS = () => (opts.sens ? opts.sens() : 1) * 0.0022;
	const keyMap = {KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'crouch', ControlLeft: 'crouch', Space: 'jump', KeyR: 'reload', KeyQ: 'swap', Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', KeyG: 'nade', KeyX: 'bash', KeyE: 'use', KeyF: 'use', KeyV: 'shoulder', KeyT: 'view', KeyL: 'lamp', KeyN: 'nv', Tab: 'scores', Escape: 'pause', KeyP: 'pause', KeyH: 'help'};
	const onKey = (e, down) => { const k = keyMap[e.code]; if (!k || !I.active) return; if (k != 'pause') e.preventDefault(); I.last = 'keys';
		if (down) { if (!K.has(k)) press(k); K.add(k); if (!locked() && I.last == 'keys' && k != 'pause' && fineMouse() && !(I.refused > 1)) ask() } else K.delete(k) };
	const kd = e => onKey(e, true), ku = e => onKey(e, false);
	addEventListener('keydown', kd); addEventListener('keyup', ku);
	addEventListener('blur', () => { K.clear(); I.mouse.fire = I.mouse.ads = false });
	/* the mouse, held by pointer lock. (0.4.1, the owner's report on Rudolf OS's native desktop, 2026-12-15: the mouse
	   was never taken) The lock is asked for on mousedown, as Rifthelm asks for it (play.js mouseLock): WebKit, the
	   native desktop's engine, grants it only within a click or a key, and pointerdown didn't count there. Clicks fire
	   and aim whether or not the lock is granted; a key, while the mouse is free, asks for it too. Where the engine
	   still won't lock it, the mouse looks without the lock: its movement turns the view as it does locked, and held
	   near a window's edge it keeps turning that way (the pointer can't go further), so the battle can be fought. */
	const locked = () => document.pointerLockElement == canvas;
	const ask = () => { if (locked() || !canvas.requestPointerLock) return; I.asked = performance.now(); try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { I.refused = (I.refused || 0) + 1 }) } catch (er) { I.refused = (I.refused || 0) + 1 } };
	const md = e => { if (!I.active || (I.lastTouch && performance.now() - I.lastTouch < 800)) return; I.last = 'keys';
		if (!locked() && fineMouse()) ask();
		if (e.button == 0) I.mouse.fire = true; if (e.button == 2) I.mouse.ads = true; if (e.button == 1) { e.preventDefault(); press('bash') } };
	const mu = e => { if (e.button == 0) I.mouse.fire = false; if (e.button == 2) I.mouse.ads = false };
	/* (a browser may report the pointer's whole jump as one movement as the lock takes hold: the first tenth of a second's,
	   and any single movement too large to be a hand's, are dropped) */
	const mm = e => { if (!I.active) return;
		if (!locked()) { const r = canvas.getBoundingClientRect(); I.px = (e.clientX - r.left) / (r.width || 1); I.py = (e.clientY - r.top) / (r.height || 1); I.over = I.px >= 0 && I.px <= 1 && I.py >= 0 && I.py <= 1;
			if (!fineMouse() || !I.over || (I.lastTouch && performance.now() - I.lastTouch < 800)) return }
		else if (performance.now() - (I.lockedAt || 0) < 120) return;
		if (Math.abs(e.movementX || 0) > 300 || Math.abs(e.movementY || 0) > 300) return; I.dyaw += (e.movementX || 0) * SENS(); I.dpitch -= (e.movementY || 0) * SENS() };
	const fineMouse = () => typeof matchMedia == 'undefined' || !matchMedia('(pointer: coarse)').matches || matchMedia('(any-pointer: fine)').matches;
	canvas.addEventListener('mousedown', md); addEventListener('mouseup', mu); addEventListener('mousemove', mm);
	document.addEventListener('pointerlockerror', () => { I.refused = (I.refused || 0) + 1 });
	canvas.addEventListener('contextmenu', e => e.preventDefault());
	document.addEventListener('pointerlockchange', () => { if (locked()) I.lockedAt = performance.now(); if (!locked() && I.active && I.wasLocked && opts.onUnlock) opts.onUnlock(); I.wasLocked = locked() });
	/* touch: the left half a stick, the right half looking; the buttons (fp-hud draws them) by their own handlers */
	const T = I.touch;
	const ts = e => { if (!I.active) return; I.last = 'touch'; I.lastTouch = performance.now(); for (const t of e.changedTouches) { if (t.target.closest && t.target.closest('[data-tb]')) continue; const left = t.clientX < innerWidth * 0.42;
		if (left && !T.move) T.move = {id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY}; else if (!left && !T.look) T.look = {id: t.identifier, x: t.clientX, y: t.clientY} } e.preventDefault() };
	const tm = e => { for (const t of e.changedTouches) { if (T.move && t.identifier == T.move.id) { T.move.x = t.clientX; T.move.y = t.clientY }
		if (T.look && t.identifier == T.look.id) { const k = (opts.sens ? opts.sens() : 1) * 0.0055; I.dyaw += (t.clientX - T.look.x) * k; I.dpitch -= (t.clientY - T.look.y) * k; T.look.x = t.clientX; T.look.y = t.clientY } } if (I.active) e.preventDefault() };
	const te = e => { for (const t of e.changedTouches) { if (T.move && t.identifier == T.move.id) T.move = null; if (T.look && t.identifier == T.look.id) T.look = null } };
	canvas.addEventListener('touchstart', ts, {passive: false}); addEventListener('touchmove', tm, {passive: false}); addEventListener('touchend', te); addEventListener('touchcancel', te);
	/* a touch button: down holds it; a press counts once */
	function button(el, k) { const dn = e => { e.preventDefault(); e.stopPropagation(); I.last = 'touch'; if (!T.btn[k]) press(k); T.btn[k] = true; el.classList.add('on') }, up = e => { e.preventDefault(); T.btn[k] = false; el.classList.remove('on') };
		el.addEventListener('touchstart', dn, {passive: false}); el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
		el.addEventListener('pointerdown', e => { if (e.pointerType != 'touch') { e.stopPropagation(); press(k) } }) }
	/* a gamepad, read each frame */
	const dz = v => Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85;
	function pad(dt) { let g = null; try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.connected) { g = p; break } } catch (e) {} if (!g) return null;
		const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4)), ax = i => dz(g.axes[i] || 0);
		const st = {fire: b(7), ads: b(6), jump: b(0), crouch: b(1), x: b(2), swap: b(3), nade: b(5), bash: b(4), sprint: b(10), shoulder: b(11), scores: b(8), pause: b(9), lamp: b(12), nv: b(13), mx: ax(0), mz: -ax(1), lx: ax(2), ly: ax(3)};
		const any = Object.entries(st).some(([k, v]) => v === true || (typeof v == 'number' && Math.abs(v) > 0.2)); if (any) I.last = 'pad';
		for (const k of ['jump', 'swap', 'nade', 'bash', 'pause', 'lamp', 'nv']) if (st[k] && !I.padPrev[k]) press(k);
		if (st.shoulder && !I.padPrev.shoulder) press('cycle');   /* (the right stick's click: right shoulder, left, first person) */
		if (st.x && !I.padPrev.x) { I.padXt = 0 } if (st.x) I.padXt = (I.padXt || 0) + dt; if (!st.x && I.padPrev.x && (I.padXt || 0) < 0.3) press('reload');
		I.padPrev = st;
		/* looking: a curve, quicker the further the stick goes; slower aiming */
		const k = (opts.sens ? opts.sens() : 1) * 2.8 * dt, c = v => Math.sign(v) * Math.pow(Math.abs(v), 1.7);
		I.dyaw += c(st.lx) * k * (st.ads ? 0.55 : 1); I.dpitch -= c(st.ly) * k * 0.75 * (st.ads ? 0.55 : 1);
		return st }
	function read(dt) {
		const g = pad(dt || 1 / 60), out = {mx: 0, mz: 0};
		out.mz = (K.has('f') ? 1 : 0) - (K.has('b') ? 1 : 0); out.mx = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0);
		if (T.move) { const dx = (T.move.x - T.move.x0) / 55, dy = (T.move.y - T.move.y0) / 55, l = Math.hypot(dx, dy); out.mx = Math.max(-1, Math.min(1, dx)); out.mz = Math.max(-1, Math.min(1, -dy)); if (l > 1) { out.mx /= l; out.mz /= l } }
		if (g && (Math.abs(g.mx) > 0 || Math.abs(g.mz) > 0)) { out.mx = g.mx; out.mz = g.mz }
		const tb = T.btn;
		out.fire = I.mouse.fire || !!tb.fire || !!(g && g.fire); out.ads = I.mouse.ads || !!tb.ads || !!(g && g.ads);
		out.sprint = K.has('sprint') || !!(g && g.sprint) || (I.last == 'touch' && out.mz > 0.92); out.crouch = K.has('crouch') || !!tb.crouch || !!(g && g.crouch);
		out.use = K.has('use') || !!tb.use || !!(g && g.x && (I.padXt || 0) >= 0.3); out.scores = K.has('scores') || !!tb.scores || !!(g && g.scores);
		for (const k of ['jump', 'reload', 'swap', 'nade', 'bash', 'shoulder', 'view', 'cycle', 'pause', 'help', 'w1', 'w2', 'w3', 'lamp', 'nv']) { out[k] = !!P[k]; P[k] = false }
		/* (0.4.1) unlocked, the pointer held at a window's edge: the view keeps turning that way, faster nearer the edge */
		if (I.active && !locked() && I.over && I.last == 'keys' && fineMouse()) { const k = (opts.sens ? opts.sens() : 1) * 2.2 * (dt || 1 / 60), e = (p, lo) => p < lo ? -(lo - p) / lo : p > 1 - lo ? (p - (1 - lo)) / lo : 0;
			I.dyaw += e(I.px, 0.06) * k; I.dpitch -= e(I.py, 0.06) * k * 0.6 }
		out.dyaw = I.dyaw; out.dpitch = I.dpitch; I.dyaw = 0; I.dpitch = 0; out.dev = I.last; out.locked = locked();
		return out }
	function setActive(on) { I.active = on; if (!on) { K.clear(); I.mouse.fire = I.mouse.ads = false; for (const k in P) P[k] = false; T.move = T.look = null; for (const k in T.btn) T.btn[k] = false; if (document.pointerLockElement == canvas) try { document.exitPointerLock() } catch (e) {} } }
	function destroy() { setActive(false); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('mouseup', mu); removeEventListener('mousemove', mm); removeEventListener('touchmove', tm); removeEventListener('touchend', te); removeEventListener('touchcancel', te) }
	return {read, button, setActive, destroy, locked, last: () => I.last, lock: ask, wantsClick: () => I.active && I.last == 'keys' && fineMouse() && !locked() && !I.asked};   /* (the hint until the first ask: after that, locked or looking without it) */
}
const RiftFpInput = {create};
if (typeof module != 'undefined') module.exports = RiftFpInput; else root.RiftFpInput = RiftFpInput;
})(typeof window != 'undefined' ? window : globalThis);
