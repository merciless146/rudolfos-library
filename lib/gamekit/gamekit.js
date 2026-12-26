/* ===== rudolf-gamekit: what every Rudolf OS game shares (docs/plan-games.md in RudolfOS, "Rules for every game").
   Copied into each game's www/ when the Library is built (tools/publish.sh: a game whose index.html loads gamekit.js),
   so a package has everything inside it. One global, RG.
   - Input: keyboard, mouse, touch and gamepad at once, mapped to the game's actions (RG.bind, RG.down, RG.pressed);
     pointers in the game's own coordinates (RG.pointer), with tap, long-press and right-click; RG.lastInput says
     which was used last, so on-screen controls appear only after touch. From 1.2.0 mouse buttons and the wheel can
     be bound like keys ('mouse:0' left, 'mouse:1' middle, 'mouse:2' right, 'wheel:up', 'wheel:down'), fed by the
     game from its own canvas (RG.mouse, RG.wheel), so clicks on menus never count.
   - Any window shape: RG.fit keeps a canvas sharp at the window's size and the screen's pixel density.
   - Saves: the desktop keeps them (a message to the Rudolf OS desktop, which stores them in its database, mirrored
     and backed up by rudolfd); in a plain browser, the browser's storage when it may be used; always export and
     import as a file.
   - Pausing: the window hidden or minimised, the desktop locked or the screen saver on (the desktop says so), focus
     elsewhere; RG.onPause / RG.onResume.
   - Settings from the desktop: dark theme, reduce flashing, and Rudolf OS's language (RG.lang / RG.locale, null
     unless the person lets Rudolf OS share it with apps).
   - A fixed time step (RG.loop): 60 updates a second whatever the screen's rate, so games are deterministic.
   - (1.3.0) Games on the local network (RG.lan): Rudolf OS's duel service (1.6.1), a relay for two players' games on
     one network. RG.lan.host({ver}) starts it on this computer for one match (-> {url, code}: a WebSocket address the
     game joins, and the room's code), RG.lan.find() lists those hosted on the network (mDNS: -> {games: [{name, url,
     code, ver}]}), RG.lan.stop() stops this computer's. Each resolves to null outside Rudolf OS (or a desktop without
     the service), or {error} if the desktop refused. (1.9.0) host({ver, room}) and find({room}): an app with two games in it says
     which one the room is for (Rudolf OS 1.6.4; before, it is not heard), and host's answer has seats, the most players this
     computer's service holds in a room (4 where it doesn't say: before 1.6.4).
   - (1.7.0) The mouse captured on Rudolf OS's Chromium desktop: there the desktop runs in a frame of Rudolf OS's shell, which
     alone may capture the pointer, so a game's own requestPointerLock was refused (the owner, 2026-12-15: Rifthelm's mouse
     flight did not hide the pointer, and Flashpoint's battles never held the mouse). When the desktop says it can (its
     hello's lock), the kit stands in for requestPointerLock, exitPointerLock and document.pointerLockElement: the desktop
     has the shell capture the pointer for this game, and the kit makes the movement, button and wheel events it sends on
     the captured element (pointer and mouse events with movementX/Y, as a browser does), and pointerlockchange /
     pointerlockerror. Games need no change. Elsewhere (a browser, the Native desktop) the browser's own capture, as before.
   - (1.7.1, the owner's third report of 2026-12-21: aiming in Flashpoint still stopped the movement keys) Keys relayed
     by the desktop: when the keyboard is anywhere but the game's frame (the shell or the desktop took it, by a right-click,
     a menu or anything else) while the game holds the captured mouse, or while it has asked for its keys (RG.wantKeys,
     a battle or a flight), the desktop sends each key on ({op: 'key'}) and the kit makes the keydown or keyup on the
     game's document, as the key would have made it. A key goes to one document only, so none comes twice.
   - (1.8.0, the owner, 2026-12-23: Flashpoint's mouse lost again, on the Chromium desktop) The mouse held for as long as a game
     wants it: RG.holdMouse(element, wanted), said as often as the game likes. Before, a game asked once, at one moment, and
     was left without the mouse whenever that one request failed. It fails by rule: Chromium refuses for about a second
     after Esc let the pointer go, and always without a click or key just before (Esc is not one); and a message could be
     late or lost. The kit now looks ten times a second, and at each click and key, whether the mouse is as wanted, and asks
     again until it is. No number of refusals is final. Taken away by anything but the game, it waits for a click or key in the
     game. RG.mouseHold: {held, waiting (wanted, not held, for a third of a second: say "click"), never (this host has refused
     every one of several clicks and never once given it)}.
   - (1.8.1, the owner, 2026-12-23: "Rifthelm on Chromium is now not capturing the mouse when mouse flight is toggled on")
     The keyboard can be off a game's frame on the Chromium desktop while the game plays on: the shell or the desktop has
     it, and the game's keys are relayed (1.7.1). Two things then went wrong. A relayed key is a person's key, but the
     frame has no "user activation" from it, so the kit refused its own capture asked for a frame later (a key that turns
     mouse flight on is read in the game's next frame; on a slow desktop that is more than a moment): a relayed key now
     counts for a second, here and in holdMouse. And a game could not tell that the desktop holds the mouse for it
     whatever has the keyboard: RG.mouseHold.byDesktop says so (a game that lets the mouse go when its frame loses the
     keyboard, as a browser's own capture ends, must not do that there). RG.mouseHold.why: the desktop's reason for its
     last refusal ('no click', 'not shown', 'refused'), or null. And the keyboard leaving the frame while the desktop holds
     the mouse no longer pauses the game (it did, and a game that shows a dialog when paused let go of the mouse with
     no key able to reach it): the pause comes when the desktop lets go with the keyboard still away.
   - (1.10.0) The microphone (RG.mic), for a game that Rudolf OS lets ask: its PKGINFO says "permissions = microphone", the Library
     signed it, and Rudolf OS is 1.6.5 or later (RG.mic.can, from the hello; "settings" is emitted when it comes late). The
     frame itself can open none: the desktop asks the player, records, and hands the sound here. RG.mic.on() from a click or a
     key -> {ok: true} or {error: 'refused', 'no click', 'not shown', 'no microphone', 'in use', ...}; RG.mic.talk(true) while the
     player holds the key to talk, talk(false) after; RG.mic.off(). RG.mic.onsound(Float32Array): 48,000 samples a second, one
     channel, only while talking (voice.js's feed() takes it). RG.mic.open: whether the microphone is open now, for the game's own
     mark; "mic" is emitted at every change with {on, open, talking, why}. The desktop closes it by itself when the window is
     hidden, the computer locks or nothing was said for a while (the next talk(true) opens it again), and ends it (on: false)
     when the player takes the permission back.
   The page runs sandboxed (no storage of its own, no same-origin access): everything goes through messages.
   GPL-2.0-or-later. ===== */
(function () {
'use strict';
const RG = window.RG = {version: '1.10.0', id: '', formerly: [], paused: false, lastInput: 'mouse'};   /* (1.5.0) formerly: a renamed game's old ids (RG.init); (1.6.0) RG.load(slot, {fresh: true}) */
const Q = new URLSearchParams(location.search);
const mm = q => { try { return matchMedia(q).matches } catch (e) { return false } };
RG.dark = Q.get('theme') == 'dark' || (Q.get('theme') != 'light' && mm('(prefers-color-scheme: dark)'));
RG.reduceFlash = Q.get('flash') == 'reduce' || mm('(prefers-reduced-motion: reduce)');
/* Rudolf OS's language ('de') and locale ('de-DE'): null outside the desktop, or while it isn't shared with apps */
RG.lang = null; RG.locale = null;
const takeLang = m => { RG.lang = typeof m.lang == 'string' && /^[a-z]{2,3}$/.test(m.lang) ? m.lang : null; RG.locale = RG.lang && typeof m.locale == 'string' && /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(m.locale) ? m.locale : null };
const ev = {}; const emit = (n, a) => (ev[n] || []).slice().forEach(f => { try { f(a) } catch (e) { console.error(e) } });
RG.on = (n, f) => { (ev[n] = ev[n] || []).push(f); return f };
RG.onPause = f => RG.on('pause', f); RG.onResume = f => RG.on('resume', f);

/* ---------- the desktop (parent page) ---------- */
const inFrame = (() => { try { return window.parent && window.parent !== window } catch (e) { return false } })();
RG.inDesktop = false;   /* true once the Rudolf OS desktop answered */
let seq = 0; const wait = new Map();
function ask(op, o, ms) {
	if (!inFrame) return Promise.resolve(null);
	const id = ++seq;
	return new Promise(r => {
		wait.set(id, r);
		try { parent.postMessage(Object.assign({rudolfGame: 1, op, id, game: RG.id}, o || {}), '*') } catch (e) { wait.delete(id); r(null); return }
		setTimeout(() => { if (wait.get(id) === r) { wait.delete(id); if (op == 'hello') wait.set(id, lateHello); r(null) } }, ms || 1500);   /* (1.8.0: a hello's late answer is still taken) */
	});
}
addEventListener('message', e => {
	if (!inFrame || e.source !== parent) return;
	const m = e.data; if (!m || m.rudolfGame !== 1 || typeof m.op != 'string') return;
	if (m.op == 'reply') { const w = wait.get(m.id); if (w) { wait.delete(m.id); RG.inDesktop = true; m.port = e.ports && e.ports[0] || null; w(m) } return }
	if (m.op == 'pause') reason('desktop', true);
	else if (m.op == 'resume') reason('desktop', false);
	else if (m.op == 'mouse') shellMouse(m);
	else if (m.op == 'lockchange') { if (!m.locked) shellFree() }
	else if (m.op == 'key') relayedKey(m);
	else if (m.op == 'settings') {
		if (typeof m.dark == 'boolean') RG.dark = m.dark;
		if (typeof m.reduceFlash == 'boolean') RG.reduceFlash = m.reduceFlash;
		takeLang(m);   /* (no lang: the person stopped sharing it) */
		emit('settings', RG);
	}
});

/* ---------- (1.7.1) a key relayed by the desktop (above): made on this document as the key would have made it ---------- */
function relayedKey(m) {
	if (typeof KeyboardEvent == 'undefined' || typeof m.code != 'string' || m.code.length > 32) return;
	let e; try { e = new KeyboardEvent(m.down ? 'keydown' : 'keyup', {code: m.code, key: typeof m.key == 'string' ? m.key.slice(0, 32) : '', repeat: !!m.repeat, ctrlKey: !!m.c, shiftKey: !!m.s, altKey: !!m.a, metaKey: !!m.m, bubbles: true, cancelable: true}) } catch (x) { return }
	try { Object.defineProperty(e, 'relayed', {value: true}) } catch (x) {}
	RELAY.at = performance.now();   /* (1.8.1: a person's key, for the capture's rule of a click or key just before) */
	RG.lastInput = 'keys'; (document.activeElement && document.activeElement !== document.body ? document.activeElement : document).dispatchEvent(e);
}
const RELAY = {at: -1e9, live: 1000}, relayFresh = () => performance.now() - RELAY.at < RELAY.live;
/* the game wants its keys relayed while the keyboard is elsewhere (on), or no longer (off): a battle, a flight */
let wantingKeys = false;
RG.wantKeys = on => { on = !!on; if (on === wantingKeys) return; wantingKeys = on; if (inFrame) try { parent.postMessage({rudolfGame: 1, op: 'keys', on, game: RG.id}, '*') } catch (e) {} };

/* ---------- (1.7.0) the mouse captured by Rudolf OS's shell (the Chromium desktop; above) ---------- */
const SL = {on: false, el: null, want: null, x: 0, y: 0, b: 0};
const slFire = n => setTimeout(() => { try { document.dispatchEvent(new Event(n)) } catch (e) {} }, 0);
const slRefused = () => new DOMException('The mouse could not be captured', 'NotAllowedError');
function shellLockSetup() {
	if (SL.on || typeof Element == 'undefined') return; SL.on = true;
	/* (where the pointer was: a captured pointer's events keep it, as a browser's do) */
	addEventListener('mousemove', e => { if (e.isTrusted) { SL.x = e.clientX; SL.y = e.clientY } }, true);
	try { Object.defineProperty(document, 'pointerLockElement', {configurable: true, get: () => SL.el}) } catch (e) {}
	Element.prototype.requestPointerLock = function () {
		const el = this;
		if (SL.el === el) return Promise.resolve();
		const act = navigator.userActivation;
		if (act && !act.isActive && !relayFresh()) { SL.why = 'no click'; slFire('pointerlockerror'); return Promise.reject(slRefused()) }   /* (only within a click or a key, as a browser's; 1.8.1: or a key the desktop relayed) */
		SL.want = el;
		/* (1.8.0: asked for again just after letting go: the shell's word that it let go, still on its way, was taken by desktops before
		   Rudolf OS 1.6.4's 2026-12-23 for the new capture's end, and the pointer stayed hidden with no one holding it) */
		const since = performance.now() - (SL.let || -1e9);
		return (since < 200 ? new Promise(r => setTimeout(r, 200 - since)) : Promise.resolve()).then(() => SL.want === el ? ask('lock', null, 6000) : null).then(r => {
			const mine = SL.want === el; if (mine) SL.want = null;
			SL.why = r && r.ok ? null : r ? String(r.error || 'refused').slice(0, 40) : 'no answer';   /* (1.8.1) */
			if (r && r.ok && mine && el.isConnected) {
				if (SL.el !== el) { slRelease(); SL.el = el; if (!SL.x && !SL.y) { const b = el.getBoundingClientRect(); SL.x = b.left + b.width / 2; SL.y = b.top + b.height / 2 } slFire('pointerlockchange') }
				return;
			}
			if (r && r.ok) ask('unlock');   /* (given up while the desktop asked: given back) */
			slFire('pointerlockerror'); throw slRefused();
		});
	};
	document.exitPointerLock = function () { SL.want = null; if (!SL.el) return; slRelease(); SL.el = null; SL.let = performance.now(); ask('unlock'); slFire('pointerlockchange') };
}
/* (1.8.0) ---------- the mouse held for as long as the game wants it (above) ---------- */
const MH = {el: null, want: false, busy: 0, next: 0, gestureAt: -1e9, lostAt: -1e9, freeAt: null, was: false, no: 0, given: false, timer: 0};
const mhHeld = () => !!MH.el && document.pointerLockElement === MH.el;
RG.mouseHold = {get byDesktop() { return SL.on }, get why() { return SL.why || null }, get held() { return mhHeld() }, get waiting() { return MH.want && !mhHeld() && MH.freeAt !== null && performance.now() - MH.freeAt > 330 }, get never() { return !MH.given && MH.no >= 4 }};
RG.holdMouse = function (el, want) {
	want = !!want && !!el && !!el.requestPointerLock;
	if (el && el !== MH.el) { MH.el = el; MH.was = false }
	if (want !== MH.want) { MH.want = want; MH.freeAt = want && !mhHeld() ? performance.now() : null; if (want) MH.next = 0 }
	if (!MH.timer) { MH.timer = setInterval(mhLook, 100);
		document.addEventListener('pointerlockchange', () => { const h = mhHeld(); if (h) { MH.given = true; MH.no = 0; MH.freeAt = null } else if (MH.was) { MH.lostAt = performance.now(); MH.freeAt = MH.want ? MH.lostAt : null } MH.was = h });
		/* a click or a key of the person's (not Esc, which lets go of the mouse). A key the desktop sent on counts: it was pressed */
		const g = e => { if (!e.isTrusted && !e.relayed || e.code == 'Escape' || e.key == 'Escape' || e.pointerType == 'touch') return; MH.gestureAt = performance.now(); if (MH.want && !mhHeld()) mhTry(e.type == 'mousedown') };
		for (const t of ['mousedown', 'mouseup', 'keydown', 'keyup']) addEventListener(t, g, true);
	}
	mhLook();
};
function mhLook() {
	if (!MH.el) return;
	if (!MH.want) { if (mhHeld() && !MH.busy) { try { document.exitPointerLock() } catch (e) {} } return }
	if (mhHeld() || performance.now() < MH.next) return;
	if (!MH.el.isConnected || document.hidden) return;
	mhTry(false);
}
function mhTry(click) {
	const now = performance.now(), act = navigator.userActivation;
	if (MH.busy && now - MH.busy < 6000 || MH.gestureAt < MH.lostAt || (now - MH.gestureAt > 60 && (act ? !act.isActive && !relayFresh() : now - MH.gestureAt > 900))) return;   /* (within the click or key itself, always: an engine may allow a key's release and not count it as active) */
	/* (a host that never gives it: only a click asks again) */
	if (!click && RG.mouseHold.never) return;
	const me = MH.busy = now; MH.next = now + 300; let did = false;
	const end = ok => { if (did) return; did = true; if (MH.busy === me) MH.busy = 0; if (ok) { if (!MH.want) mhLook() } else { MH.next = performance.now() + 300; if (click) MH.no++ } };
	document.addEventListener('pointerlockchange', () => end(mhHeld()), {once: true}); document.addEventListener('pointerlockerror', () => end(false), {once: true});
	try { const r = MH.el.requestPointerLock(); if (r && r.then) r.then(() => end(true), () => end(false)) } catch (e) { end(false) }
}
/* the events a browser makes for a captured pointer, on the captured element */
function slEv(t, o) {
	const el = SL.el; if (!el) return;
	const base = {bubbles: true, cancelable: true, composed: true, view: window, clientX: SL.x, clientY: SL.y, screenX: SL.x, screenY: SL.y, buttons: SL.b};
	try { el.dispatchEvent(t == 'wheel' ? new WheelEvent(t, Object.assign(base, o)) : /^pointer/.test(t) ? new PointerEvent(t, Object.assign(base, {pointerId: 1, pointerType: 'mouse', isPrimary: true}, o)) : new MouseEvent(t, Object.assign(base, o))) } catch (e) {}
}
const SL_BIT = [1, 4, 2, 8, 16];   /* (a button's number -> its bit in buttons) */
function shellMouse(m) {
	/* (1.8.0) the desktop holds the mouse for this game, and the game knows nothing of it (the answer came too late): taken if it is
	   wanted, given back if not. It was held by no one before, with the pointer hidden, until Esc */
	if (!SL.el && !SL.want && SL.on) { if (MH.want && MH.el && MH.el.isConnected) { SL.el = MH.el; slFire('pointerlockchange') } else if (performance.now() - (SL.freed || -1e9) > 500) { SL.freed = performance.now(); ask('unlock') } }
	if (!SL.el) return;
	if (m.k == 'move') { const o = {movementX: Math.round(+m.dx || 0), movementY: Math.round(+m.dy || 0)}; slEv('pointermove', o); slEv('mousemove', o) }
	else if (m.k == 'button') { const b = m.b | 0; if (b < 0 || b > 4) return; const was = SL.b;
		if (m.down) { if (was & SL_BIT[b]) return; SL.b |= SL_BIT[b]; slEv(was ? 'pointermove' : 'pointerdown', {button: b}); slEv('mousedown', {button: b}) }
		else { if (!(was & SL_BIT[b])) return; SL.b &= ~SL_BIT[b]; slEv(SL.b ? 'pointermove' : 'pointerup', {button: b}); slEv('mouseup', {button: b}); if (b == 0) slEv('click', {button: 0}) } }
	else if (m.k == 'wheel') slEv('wheel', {deltaY: +m.dy || 0, deltaMode: 0});
}
/* buttons held as the capture ends: let go (a game would keep firing) */
function slRelease() { for (let b = 0; b < 5; b++) if (SL.b & SL_BIT[b]) shellMouse({k: 'button', b, down: false}) }
/* the desktop ended it (Esc, the window hidden, another capture) */
function shellFree() { SL.want = null; if (!SL.el) return; slRelease(); SL.el = null; slFire('pointerlockchange');
	/* (1.8.1) the desktop let go and the keyboard is not on the game's frame: what its leaving would have done, done now */
	if (document.hasFocus && !document.hasFocus()) { keys.clear(); mice.clear(); reason('focus', true) } }

/* ---------- saves: one JSON value per game ----------
   (Rifthelm 0.5.5) a game may keep more than one: RG.load(slot) / RG.save(v, slot), a slot being a short name
   (a-z, 0-9, -). Each slot is a value of its own, kept by the desktop under the game id "<id>-<slot>" (the desktop
   takes any id of a-z, 0-9 and -, up to 40), and in the browser under its own key. Without a slot, the game's one
   value as before.
   (Rifthelm 0.5.8) A value may be up to RG.maxSave: what the desktop says in its hello (6 MB from Rudolf OS
   1.6.2), 256 KB from a desktop that doesn't say (1.6.1 and before), and 6 MB in a browser, which keeps saves in
   IndexedDB (localStorage, the old place, is still read, and used when IndexedDB can't be). */
const MAXSAVE = 6 * 1024 * 1024, OLDMAX = 256 * 1024;
RG.maxSave = MAXSAVE;
const SLOT = /^[a-z0-9][a-z0-9-]{0,19}$/;
const gid = slot => slot === undefined || slot === null || slot === '' ? RG.id : RG.id + '-' + slot;
const slotOk = slot => slot === undefined || slot === null || slot === '' || (typeof slot == 'string' && SLOT.test(slot) && gid(slot).length <= 40);
const cache = new Map(); const lsKey = g => 'rudolf-game:' + g;
function lsGet(g) { try { const s = localStorage.getItem(lsKey(g)); return s ? JSON.parse(s) : undefined } catch (e) { return undefined } }
function lsSet(g, v) { try { if (v === null) localStorage.removeItem(lsKey(g)); else localStorage.setItem(lsKey(g), JSON.stringify(v)); return true } catch (e) { return false } }
/* the browser's IndexedDB (none in the desktop's sandboxed frame: the desktop keeps the saves there) */
let idb = null;
const idbOpen = () => idb || (idb = new Promise(res => { try { const q = indexedDB.open('rudolf-games', 1); q.onupgradeneeded = () => q.result.createObjectStore('saves'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); q.onblocked = () => res(null) } catch (e) { res(null) } }));
const idbDo = (mode, f) => idbOpen().then(db => db ? new Promise(res => { try { const t = db.transaction('saves', mode), st = t.objectStore('saves'), q = f(st); let v; if (q) q.onsuccess = () => { v = q.result }; t.oncomplete = () => res({ok: true, v}); t.onerror = t.onabort = () => res(null) } catch (e) { res(null) } }) : null);
async function bGet(g) { const r = await idbDo('readonly', st => st.get(lsKey(g))); return r && r.v !== undefined ? r.v : lsGet(g) }
async function bSet(g, v) {
	const r = await idbDo('readwrite', st => v === null ? st.delete(lsKey(g)) : st.put(v, lsKey(g)));
	if (r) { lsSet(g, null); return true }   /* (kept in IndexedDB: the old localStorage copy goes) */
	return lsSet(g, v);
}
/* the game's saved value (undefined when there is none). (1.6.0) {fresh: true} reads it again from the desktop or
   the browser, not from what this page last loaded or saved: for a value another window of the same game may have
   saved meanwhile (Rifthelm and Flashpoint, one galaxy) */
RG.load = async function (slot, opt) {
	if (!slotOk(slot)) throw new Error('bad save slot');
	const g = gid(slot);
	if (cache.has(g) && !(opt && opt.fresh)) return clone(cache.get(g));
	/* (1.5.0) a renamed game: its old ids, slot by slot. Rudolf OS 1.6.2 and later move a save found under one (and
	   under the package the game's package replaces) to the new id; older ones ignore them. In a browser the kit moves it */
	const old = RG.formerly.map(f => slot === undefined || slot === null || slot === '' ? f : f + '-' + slot).filter(f => f.length <= 40);
	const r = await ask('load', old.length ? {game: g, formerly: old} : {game: g});
	let v = r && r.ok ? r.data : undefined;
	if ((v === undefined || v === null) && !RG.inDesktop) {   /* (the desktop answered: it holds the saves) */
		v = await bGet(g);
		for (const f of old) { if (v !== undefined && v !== null) break; const w = await bGet(f); if (w !== undefined && w !== null) { v = w; if (await bSet(g, w)) await bSet(f, null) } }
	}
	else if (v === undefined || v === null) { v = lsGet(g); for (const f of old) { if (v !== undefined && v !== null) break; v = lsGet(f) } }
	v = v === null ? undefined : v; cache.set(g, v);
	return clone(v);
};
/* keeps v (anything JSON can hold, up to RG.maxSave; null clears the slot); true when the desktop or the browser kept it */
RG.save = async function (v, slot) {
	if (!slotOk(slot)) throw new Error('bad save slot');
	const g = gid(slot), s = JSON.stringify(v === undefined ? null : v);
	if (s.length > RG.maxSave) throw new Error('save too large');
	const d = JSON.parse(s); cache.set(g, d === null ? undefined : d);
	const r = await ask('save', {game: g, data: d});
	if (r && r.ok) return true;
	return RG.inDesktop ? false : bSet(g, d);
};
const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
/* the save as a file the person keeps (Downloads); (0.5.5) with slots: the game's value and each slot named */
RG.exportSave = async function (slots) {
	const v = await RG.load(), out = {rudolfGame: RG.id, version: 1, saved: new Date().toISOString(), data: v === undefined ? null : v};
	if (Array.isArray(slots)) { out.slots = {}; for (const k of slots.filter(slotOk).slice(0, 32)) { const x = await RG.load(k); out.slots[k] = x === undefined ? null : x } }
	const blob = new Blob([JSON.stringify(out, null, 1)], {type: 'application/json'});
	const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = RG.id + '-save.json';
	document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1000);
};
/* reads a file made by exportSave; resolves to the data, or rejects with a reason a person can read */
RG.importSave = function () {
	return new Promise((ok, no) => {
		const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.style.display = 'none';
		i.onchange = async () => {
			const f = i.files && i.files[0]; i.remove(); if (!f) return no(new Error('No file was chosen.'));
			try { ok(await RG.importText(await f.text())) } catch (e) { no(e) }
		};
		document.body.appendChild(i); i.click();
	});
};
RG.importText = async function (t) {
	const slots = /"slots"\s*:/.test(t);   /* (a file with slots holds several saves) */
	if (t.length > MAXSAVE * (slots ? 34 : 2)) throw new Error('That file is too large to be a save.');
	let j; try { j = JSON.parse(t) } catch (e) { throw new Error('That file is not a save.') }
	if (!j || (j.rudolfGame !== RG.id && !RG.formerly.includes(j.rudolfGame))) throw new Error('That file is not a save of this game.');   /* (1.5.0: or of its old name) */
	const S = j.slots && typeof j.slots == 'object' && !Array.isArray(j.slots) ? Object.entries(j.slots).filter(([k]) => k && slotOk(k)).slice(0, 32) : [];
	for (const [k, v] of S) await RG.save(v, k);
	await RG.save(j.data); return clone(j.data);
};

/* ---------- (1.3.0) the local network: Rudolf OS's duel service ---------- */
const lanErr = r => r ? {error: typeof r.error == 'string' ? r.error.slice(0, 200) : 'refused'} : null;
const wsUrl = u => typeof u == 'string' && /^wss?:\/\/[^\s/?#]+\/?[^\s]*$/.test(u) && u.length < 200;
const codeOk = c => typeof c == 'string' && /^[A-Z0-9]{4,8}$/.test(c);
const roomOf = o => o && typeof o.room == 'string' && /^[a-z][a-z0-9-]{1,23}$/.test(o.room) ? {room: o.room} : {};   /* (1.9.0) */
RG.lan = {
	host: async o => { const r = await ask('lanHost', Object.assign({ver: String((o && o.ver) || '').slice(0, 20)}, roomOf(o)), 15000); return r && r.ok && wsUrl(r.url) ? {url: r.url, code: codeOk(r.code) ? r.code : null, seats: Number.isInteger(r.seats) ? Math.max(2, Math.min(64, r.seats)) : 4} : lanErr(r) },
	find: async o => { const r = await ask('lanFind', roomOf(o), 10000); if (!r || !r.ok) return lanErr(r);
		return {games: (Array.isArray(r.games) ? r.games : []).filter(g => g && wsUrl(g.url) && codeOk(g.code)).slice(0, 32).map(g => ({name: String(g.name || 'a computer').slice(0, 64), url: g.url, code: g.code, ver: String(g.ver || '').slice(0, 20)}))} },
	stop: async () => { const r = await ask('lanStop', {}, 5000); return r && r.ok ? {} : lanErr(r) }
};

/* ---------- (1.10.0) the microphone, opened by the desktop for this game (above) ---------- */
{
	let port = null, asked = 0;
	const M = RG.mic = {can: false, on: null, off: null, talk: null, open: false, talking: false, active: false, onsound: null};
	const tell = why => emit('mic', {on: M.active, open: M.open, talking: M.talking, why: why || null});
	const drop = why => { const was = port; port = null; if (was) { was.onmessage = null; was.close() } const did = M.active || M.open; M.active = M.open = M.talking = false; if (did) tell(why) };
	const heard = m => {
		if (m instanceof Float32Array) { if (M.talking && M.onsound) try { M.onsound(m) } catch (e) { console.error(e) } return }
		if (!m || typeof m != 'object') return; const why = typeof m.why == 'string' ? m.why.slice(0, 40) : typeof m.end == 'string' ? m.end.slice(0, 40) : null;
		if ('end' in m) return drop(why);
		if (typeof m.open == 'boolean') { M.open = m.open; if (!m.open) M.talking = false; tell(why) }
	};
	M.on = async () => {
		if (!M.can) return {error: 'not here'}; if (M.active) return {ok: true};
		const n = ++asked; try { if (document.pointerLockElement) document.exitPointerLock() } catch (e) {}
		const p = await ask('mic', {on: true}, 600000);   /* (as long as the player takes to answer) */
		if (!p || !p.ok || !p.port) return {error: p && typeof p.error == 'string' ? p.error.slice(0, 40) : 'no answer'};
		if (n !== asked) { p.port.close(); return {error: 'off'} }   /* (turned off while the player was asked) */
		port = p.port; M.active = M.open = true; port.onmessage = e => heard(e.data); tell(); return {ok: true};
	};
	M.off = () => { asked++; if (M.can) ask('mic', {on: false}); drop('off') };
	M.talk = yes => { yes = !!yes; if (!port || yes === M.talking) return !!port; M.talking = yes; port.postMessage({talk: yes}); tell(); return true };
}

/* ---------- pausing ---------- */
const why = new Set();
function reason(r, on) {
	const was = why.size > 0; on ? why.add(r) : why.delete(r);
	const now = why.size > 0; if (now == was) return;
	RG.paused = now; RG.pauseReasons = [...why]; emit(now ? 'pause' : 'resume', [...why]);
}
document.addEventListener('visibilitychange', () => reason('hidden', document.hidden));
/* (1.8.1) while the desktop holds the mouse for the game, the keyboard leaving its frame is not the person leaving: the desktop
   relays the keys, and ends the capture itself when the game's window is no longer the active one (slLost pauses then) */
addEventListener('blur', () => { if (SL.on && SL.el) return; reason('focus', true) });
addEventListener('focus', () => reason('focus', false));
/* the game's own pause (a key or a button) */
RG.pause = () => reason('player', true);
RG.resume = () => { reason('player', false); reason('focus', false) };
RG.pauseReasons = [];

/* ---------- input: actions ---------- */
/* RG.bind({left:['ArrowLeft','KeyA','pad:14','pad:axis0-'], fire:['KeyZ','pad:0']}) */
let binds = {}; const keys = new Set(), pads = new Set(), edge = new Set(), mice = new Set(), wheels = new Set();
RG.bind = function (map) { binds = {}; for (const a in map) binds[a] = map[a].slice() };
RG.bindings = () => JSON.parse(JSON.stringify(binds));
/* remapping: one more key or button for an action (or in place of the others, with only) */
RG.rebind = (a, code, only) => { binds[a] = only ? [code] : (binds[a] || []).filter(c => c != code).concat(code) };
const active = c => keys.has(c) || pads.has(c) || mice.has(c) || wheels.has(c);
RG.down = a => (binds[a] || []).some(active);
/* true once per press (until RG.frame) */
RG.pressed = a => (binds[a] || []).some(c => edge.has(c));
RG.frame = () => { edge.clear(); wheels.clear() };
/* 1.2.0: mouse buttons and the wheel as bindable inputs. The game feeds them from its own canvas's events (so a click
   on a menu or a button never fires): RG.mouse(e.button, true or false) from mousedown and mouseup ('mouse:0' left,
   'mouse:1' middle, 'mouse:2' right, 'mouse:3' and 'mouse:4' the side buttons); RG.wheel(e.deltaY) from wheel
   ('wheel:up' or 'wheel:down': pressed, and down, for one update) */
RG.mouse = (button, down) => { const c = 'mouse:' + button; if (down) { if (!mice.has(c)) edge.add(c); mice.add(c); RG.lastInput = 'mouse' } else mice.delete(c) };
RG.wheel = dy => { if (!dy) return; const c = dy < 0 ? 'wheel:up' : 'wheel:down'; edge.add(c); wheels.add(c) };
/* whether a code is bound to anything (a game skips the browser's own use of it then: the right-click menu) */
RG.isBound = code => Object.values(binds).some(l => l.includes(code));
const typing = e => { const t = e.target; return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) };
addEventListener('keydown', e => {
	if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
	RG.lastInput = 'keyboard';
	if (!keys.has(e.code)) edge.add(e.code); keys.add(e.code);
	if (Object.values(binds).some(l => l.includes(e.code))) e.preventDefault();
	emit('key', e);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { if (SL.on && SL.el) return; keys.clear(); mice.clear() });

/* gamepads: the standard mapping (0 A, 1 B, 2 X, 3 Y, 8 Back, 9 Start, 12-15 d-pad), sticks as pad:axisN- / pad:axisN+ */
RG.pollPads = function () {
	let gp = []; try { gp = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [] } catch (e) {}
	const now = new Set();
	for (const g of gp) {
		(g.buttons || []).forEach((b, i) => { if (b && (b.pressed || b.value > .5)) now.add('pad:' + i) });
		(g.axes || []).forEach((v, i) => { if (v < -.5) now.add('pad:axis' + i + '-'); else if (v > .5) now.add('pad:axis' + i + '+') });
	}
	for (const c of now) if (!pads.has(c)) { edge.add(c); RG.lastInput = 'pad' }
	pads.clear(); now.forEach(c => pads.add(c));
	return gp.length;
};
addEventListener('gamepadconnected', () => { RG.lastInput = 'pad'; emit('pad', true) });

/* ---------- the canvas: any window shape ---------- */
/* RG.fit(canvas, layout): layout(cssW, cssH) returns {w, h} (the game's own units); the canvas fills its box,
   the game's units are scaled to fit and centred. Returns the view, kept up to date: {scale, ox, oy, w, h, cw, ch} */
RG.fit = function (cv, layout) {
	const view = {scale: 1, ox: 0, oy: 0, w: 0, h: 0, cw: 0, ch: 0, dpr: 1};
	const ctx = cv.getContext('2d');
	function size() {
		const r = cv.getBoundingClientRect(), cw = Math.max(1, r.width), ch = Math.max(1, r.height);
		const dpr = Math.min(3, window.devicePixelRatio || 1);
		const L = layout(cw, ch), s = Math.min(cw / L.w, ch / L.h);
		Object.assign(view, {scale: s, w: L.w, h: L.h, cw, ch, dpr, ox: (cw - L.w * s) / 2, oy: (ch - L.h * s) / 2});
		const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
		if (cv.width != pw || cv.height != ph) { cv.width = pw; cv.height = ph }
		emit('resize', view);
	}
	view.begin = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, view.dpr * view.ox, view.dpr * view.oy); return ctx };
	view.toGame = (cx, cy) => { const r = cv.getBoundingClientRect(); return {x: (cx - r.left - view.ox) / view.scale, y: (cy - r.top - view.oy) / view.scale} };
	view.refit = size;
	try { new ResizeObserver(size).observe(cv) } catch (e) { addEventListener('resize', size) }
	size(); return view;
};

/* ---------- pointers: mouse, pen and touch ---------- */
/* RG.pointer(canvas, view, {tap(p), secondary(p), long(p), down(p), move(p), up(p)}): p = {x, y, touch, button} in the
   game's units. A touch held still for 450 ms is a long-press (and no tap follows); the right button is secondary. */
RG.pointer = function (cv, view, h) {
	let st = null;
	const P = (e, extra) => Object.assign(view.toGame(e.clientX, e.clientY), {touch: e.pointerType == 'touch', pen: e.pointerType == 'pen', button: e.button, id: e.pointerId}, extra || {});
	cv.style.touchAction = 'none';
	cv.addEventListener('contextmenu', e => e.preventDefault());
	cv.addEventListener('pointerdown', e => {
		RG.lastInput = e.pointerType == 'touch' ? 'touch' : 'mouse';
		try { cv.setPointerCapture(e.pointerId) } catch (x) {}
		const p = P(e); h.down && h.down(p);
		if (e.button == 2) { h.secondary && h.secondary(p); st = null; return }
		if (e.button != 0) return;
		st = {id: e.pointerId, x: e.clientX, y: e.clientY, long: false, t: 0};
		if (p.touch || p.pen) st.t = setTimeout(() => { if (st) { st.long = true; h.long ? h.long(p) : h.secondary && h.secondary(p) } }, 450);
	});
	cv.addEventListener('pointermove', e => {
		h.move && h.move(P(e));
		if (st && st.id == e.pointerId && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 10) { clearTimeout(st.t); st.moved = true }
	});
	const end = e => {
		h.up && h.up(P(e));
		if (!st || st.id != e.pointerId) return; clearTimeout(st.t);
		const s = st; st = null;
		if (e.type == 'pointerup' && !s.long && !s.moved) h.tap && h.tap(P(e));
	};
	cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
};

/* ---------- the loop: fixed updates, drawing at the screen's rate ---------- */
/* RG.loop(update, draw): update(dt) 60 times a game second (not while paused, unless it says so), draw(alpha) each frame */
RG.loop = function (update, draw, opt) {
	const STEP = 1 / 60; let acc = 0, last = performance.now(), on = true;
	function f(t) {
		if (!on) return;
		let d = Math.min(.25, (t - last) / 1000); last = t;
		RG.pollPads();
		if (!RG.paused || (opt && opt.whilePaused)) { acc += d; while (acc >= STEP) { update(STEP); RG.frame(); acc -= STEP } }
		else { acc = 0; RG.frame() }
		draw(acc / STEP);
		requestAnimationFrame(f);
	}
	requestAnimationFrame(f);
	return {stop() { on = false }};
};

/* ---------- a small seeded random (daily puzzles, replays) ---------- */
RG.rng = function (seed) {
	let a = typeof seed == 'number' ? seed >>> 0 : [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
	return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
};
/* today as YYYY-MM-DD, local time (the daily puzzle changes at the person's midnight) */
RG.today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* ---------- start ---------- */
/* RG.init('game-id'): says hello to the desktop (which answers with its settings); (1.5.0) RG.init('new-id', {formerly:
   ['old-id']}) for a renamed game: its saves and save files under the old ids are found (RG.load, RG.importText) */
RG.init = async function (id, o) {
	if (!/^[a-z0-9-]{2,40}$/.test(id)) throw new Error('bad game id');
	RG.id = id; document.documentElement.classList.toggle('dark', RG.dark);
	RG.formerly = (o && Array.isArray(o.formerly) ? o.formerly : []).filter(f => typeof f == 'string' && /^[a-z0-9-]{2,40}$/.test(f) && f != id).slice(0, 4);
	hello(await ask('hello', {kit: RG.version}));
	RG.on('settings', () => document.documentElement.classList.toggle('dark', RG.dark));
	if (document.hidden) reason('hidden', true);
	return RG;
};
/* the desktop's answer; (1.8.0) also one that comes late, from a busy desktop: without it the mouse was asked of the browser, which
   refuses inside the desktop, for as long as the game was open */
function lateHello(r) { hello(r); emit('settings', RG) }
function hello(r) {
	if (r && r.ok) {
		if (typeof r.dark == 'boolean') RG.dark = r.dark;
		if (typeof r.reduceFlash == 'boolean') RG.reduceFlash = r.reduceFlash;
		if (r.lock === true) shellLockSetup();   /* (1.7.0) the Chromium desktop: the shell captures the mouse */
		RG.maxSave = typeof r.maxSave == 'number' && r.maxSave >= 64 * 1024 ? Math.min(MAXSAVE, Math.floor(r.maxSave)) : OLDMAX;   /* (0.5.8) */
		RG.mic.can = r.mic === true;   /* (1.10.0) */
		takeLang(r);
		document.documentElement.classList.toggle('dark', RG.dark);
	}
}
})();
