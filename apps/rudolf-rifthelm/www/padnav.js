/* ===== Rifthelm: the menus by controller (docs/plan-rifthelm-prologue.md, Part 2, item 1) =====
   The game's cards (the choice of a game, a pilot's origin, a new pilot, the pilots, the pause menu, the settings) and the starport are
   the page's own buttons and fields. With a controller alone none of them could be worked. Here:
     D-pad or left stick   to the next button or field that way (what is held repeats)
     A                     press it; on a slider, a dropdown or a number: take it, then the D-pad changes it, and A or B lets it go
     B                     back: the card's own way back (a button with data-back); in the starport to its bar of screens
     LB, RB                the screen before and after (the starport's, a carrier's, the settings' pages)
     right stick           scrolls
     Start                 closes the pause menu
   play.js asks held(i): is the button still down from a press in a menu, so that letting it go in flight does nothing.
   Only what is on top is worked, and only by a press that began while it was there. A line at the bottom says what the buttons do,
   while the controller is what is in use. Flying, the maps and the telescope are play.js's.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const TUNE = {again: 0.38, every: 0.1, stick: 0.55, scroll: 900, dead: 0.25};
const CODES = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'];
const LIST = {
	'D-pad: move': ['Cruceta: mover', 'Direcional: mover', 'Croix : se déplacer', 'Steuerkreuz: bewegen', 'Крестовина: перемещение', '方向键：移动', '方向パッド：移動', '방향 패드: 이동'],
	'D-pad: change': ['Cruceta: cambiar', 'Direcional: alterar', 'Croix : modifier', 'Steuerkreuz: ändern', 'Крестовина: изменить', '方向键：更改', '方向パッド：変更', '방향 패드: 변경'],
	'A: choose': ['A: elegir', 'A: escolher', 'A : choisir', 'A: wählen', 'A: выбрать', 'A：选择', 'A：決定', 'A: 선택'],
	'A: done': ['A: listo', 'A: pronto', 'A : terminé', 'A: fertig', 'A: готово', 'A：完成', 'A：完了', 'A: 완료'],
	'B: back': ['B: volver', 'B: voltar', 'B : retour', 'B: zurück', 'B: назад', 'B：返回', 'B：戻る', 'B: 뒤로'],
	'LB, RB: screens': ['LB, RB: pantallas', 'LB, RB: telas', 'LB, RB : écrans', 'LB, RB: Seiten', 'LB, RB: экраны', 'LB、RB：切换页面', 'LB・RB：画面切替', 'LB, RB: 화면'],
	'Right stick: scroll': ['Stick derecho: desplazar', 'Analógico direito: rolar', 'Stick droit : défiler', 'Rechter Stick: blättern', 'Правый стик: прокрутка', '右摇杆：滚动', '右スティック：スクロール', '오른쪽 스틱: 스크롤']};
const WORDS = {}; for (const en in LIST) { const by = WORDS[en] = {}; CODES.forEach((c, i) => { by[c] = LIST[en][i] }) }

/* ---- pure (tests/rifthelm_padnav_t.js) ---- */
const DIR = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
/* of the boxes L ([{l, t, r, b}]), the one next to box c in direction d: its index, or -1. Nearest along the way counts first, being off
   to a side counts double, and one that overlaps c's own row or column is not off to a side at all */
function next(c, L, d) {
	const v = DIR[d], across = v[0] != 0; let best = -1, bs = Infinity;
	L.forEach((x, i) => {
		const mx = (x.l + x.r) / 2, my = (x.t + x.b) / 2, cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2;
		const ahead = across ? (v[0] > 0 ? x.l - c.r : c.l - x.r) : (v[1] > 0 ? x.t - c.b : c.t - x.b), way = (mx - cx) * v[0] + (my - cy) * v[1]; if (way < 1 || ahead < -6) return;
		const gap = across ? Math.max(0, x.t - c.b, c.t - x.b) : Math.max(0, x.l - c.r, c.l - x.r), lean = across ? Math.abs(my - cy) : Math.abs(mx - cx);
		if (across && gap > 0) return;   /* (left and right keep to the row) */
		const sc = Math.max(0, ahead) + gap * 2 + lean * 0.08; if (sc < bs) { bs = sc; best = i }
	});
	return best;
}
/* of the points L ([{x, y}]) the one to go to from c in direction d (the star map's stars): the nearest in the quarter that way, being off to a
   side counting as far as it is (double, and some star could never be reached). Its index, or -1 */
function toward(c, L, d) {
	const v = DIR[d]; let best = -1, bs = Infinity;
	L.forEach((q, i) => { const x = q.x - c.x, y = q.y - c.y, on = x * v[0] + y * v[1], off = Math.abs(x * v[1]) + Math.abs(y * v[0]); if (on < 3 || off > on) return; const sc = on + off; if (sc < bs) { bs = sc; best = i } });
	return best;
}
/* a number's step: one at first, held on ten, a hundred, a thousand at a time (n: how many steps it has been held) */
const stride = n => n < 12 ? 1 : n < 24 ? 10 : n < 36 ? 100 : 1000;
const nudge = (v, by, lo, hi) => { const x = (parseFloat(v) || 0) + by, r = Math.round(x * 1000) / 1000; return Math.max(lo == null ? 0 : lo, hi == null ? r : Math.min(hi, r)) };
/* the way asked for: the D-pad, or the left stick well over; null for none */
function wayOf(btn, ax) {
	if (btn(12)) return 'up'; if (btn(13)) return 'down'; if (btn(14)) return 'left'; if (btn(15)) return 'right';
	const x = ax[0] || 0, y = ax[1] || 0; if (Math.max(Math.abs(x), Math.abs(y)) < TUNE.stick) return null;
	return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down';
}

/* ---- the page ---- */
const S = {down: new Set(), menu: new Set(), scope: null, way: null, wayT: 0, n: 0, hold: null, rect: null, sig: null, on: false, last: 0};
const N = {TUNE, WORDS, CODES, next, toward, stride, nudge, wayOf, held: i => S.menu.has(i), active: () => S.on, holding: () => !!S.hold,
	/* play.js's: press() at every press (sound may start), back() where a card has no button for it: true if it went back */
	press: null, back: null};
if (typeof module != 'undefined' && module.exports) { module.exports = N; return }
root.RiftPadNav = N;
if (root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const D = root.document, T = t => root.RiftI18n ? root.RiftI18n.T(t) : t, $ = id => D.getElementById(id);
const css = D.createElement('style');
css.textContent = 'body.padnav.padmenu :focus{outline:2px solid #6cc9e8!important;outline-offset:2px}body.padnav.padmenu .padhold{outline:3px solid #f2a33a!important;outline-offset:2px}'
	+ '#padHint{position:fixed;left:0;right:0;bottom:0;z-index:60;height:26px;box-sizing:border-box;display:none;align-items:center;justify-content:center;gap:20px;padding:0 10px;overflow:hidden;white-space:nowrap;background:#05080f;border-top:1px solid #243352;color:#c3cde0;font:600 12px Inter,system-ui,sans-serif;pointer-events:none}'
	+ 'body.padnav.padmenu #padHint{display:flex}body.padnav.padmenu #port,body.padnav.padmenu #ov,body.padnav.padmenu #gameChoice{bottom:26px}';
D.head.appendChild(css);
const hint = D.createElement('div'); hint.id = 'padHint'; hint.setAttribute('aria-hidden', 'true');
const pad = () => { try { return [...(root.navigator.getGamepads ? root.navigator.getGamepads() : [])].find(Boolean) || null } catch (e) { return null } };
const shown = e => !!e && !e.hidden;
/* what is on top, or null: then the controller flies */
const top = () => $('gameChoice') || (shown($('ov')) ? $('ov') : shown($('port')) ? $('port') : null);
const PICK = 'button, a[href], input, select, textarea, [role="tab"], [tabindex]:not([tabindex="-1"])';
const box = e => { const r = e.getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom} };
const list = sc => [...sc.querySelectorAll(PICK)].filter(e => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility != 'hidden');
const scrolls = e => { const o = getComputedStyle(e).overflowY; return (o == 'auto' || o == 'scroll') && e.scrollHeight > e.clientHeight + 1 };
/* the boxes that scroll about an element, the nearest first, up to the menu itself */
function scrollers(e, sc) { const out = []; for (let p = e.parentElement; p; p = p.parentElement) { if (scrolls(p)) out.push(p); if (p === sc) break } return out }
/* an element known again after a screen has been drawn anew */
const sigOf = e => JSON.stringify([e.tagName, e.id, e.name || '', e.type == 'radio' ? e.value : '', Object.assign({}, e.dataset, {sure: undefined}), Object.keys(e.dataset).length || e.id || e.name ? '' : (e.textContent || '').slice(0, 60)]);
const isText = e => e.tagName == 'INPUT' && !/^(range|checkbox|radio|button|submit)$/.test(e.type), isNum = e => isText(e) && (e.type == 'number' || /^(numeric|decimal)$/.test(e.inputMode || ''));
const takes = e => !!e && (e.tagName == 'SELECT' || (e.tagName == 'INPUT' && e.type == 'range') || isNum(e));
const here = sc => { const a = D.activeElement; return a && a !== D.body && a !== sc && sc.contains(a) && a.getClientRects().length && !a.disabled ? a : null };
function focus(e) { e.focus({preventScroll: true}); e.scrollIntoView({block: 'nearest', inline: 'nearest'}); mark(e) }
function mark(e) { S.rect = box(e); S.sig = sigOf(e) }
/* where the player is: the focus; lost to a screen drawn anew, the same element there, or what now stands nearest to where it was */
function where(sc) {
	let e = here(sc); if (e) { if (S.on) mark(e); return e }
	const L = list(sc); if (!L.length) return null;
	if (S.sig) e = L.find(x => sigOf(x) == S.sig);
	if (!e && S.rect) { const d = x => { const b = box(x); return Math.hypot((b.l + b.r - S.rect.l - S.rect.r) / 2, (b.t + b.b - S.rect.t - S.rect.b) / 2) }; e = L.reduce((a, x) => !a || d(x) < d(a) ? x : a, null) }
	if (!e) e = L.find(x => x.classList.contains('primary')) || L[0];
	focus(e); return e;
}
function go(sc, d) {
	const c = where(sc); if (!c) return scroll(sc, d == 'down' ? 90 : d == 'up' ? -90 : 0);
	const L = list(sc).filter(x => x !== c && !x.contains(c) && !c.contains(x)), at = box(c), groups = [...scrollers(c, sc), sc];
	for (const g of groups) {
		/* (what lies in another box that scrolls counts only where it can be seen) */
		const near = scrollers(c, sc), G = L.filter(x => g.contains(x) && scrollers(x, sc).every(p => { if (near.includes(p)) return true; const b = box(p), q = box(x), my = (q.t + q.b) / 2, mx = (q.l + q.r) / 2; return my >= b.t && my <= b.b && (mx >= b.l && mx <= b.r || p.scrollWidth > p.clientWidth + 1) }));
		const i = next(at, G.map(box), d); if (i >= 0) { focus(G[i]); return }
	}
	if (d == 'up' || d == 'down') scroll(sc, d == 'down' ? 90 : -90);
}
function scroll(sc, by) {
	if (!by) return; const a = here(sc), L = a ? scrollers(a, sc) : [], p = L[0] || [sc, ...sc.querySelectorAll('.card, .pt-main')].find(scrolls); if (p) p.scrollTop += by;
}
const fire = (e, k) => e.dispatchEvent(new Event(k, {bubbles: true}));
function change(e, d, n) {
	const up = d == 'up' || d == 'right' ? 1 : -1;
	if (e.tagName == 'SELECT') { let i = e.selectedIndex, k = d == 'down' || d == 'right' ? 1 : -1; do i += k; while (e.options[i] && e.options[i].disabled); if (!e.options[i]) return; e.selectedIndex = i }
	else if (e.type == 'range') { const v = e.value, st = parseFloat(e.step) || 1; e.value = parseFloat(v) + up * st * (n > 14 ? 3 : 1); if (e.value == v) return }
	else { const v = nudge(e.value, up * stride(n), 0, null), s = String(v); if (e.maxLength > 0 && s.length > e.maxLength) return; e.value = s }
	mark(e); fire(e, 'input'); fire(e, 'change');
}
function let_go() { if (S.hold) for (const e of D.querySelectorAll('.padhold')) e.classList.remove('padhold'); S.hold = null }
/* the field taken: found again if the menu was drawn anew by the change */
function taken(sc) {
	if (!S.hold) return null; let e = S.hold.e; if (!e.isConnected || !sc.contains(e)) { e = list(sc).find(x => sigOf(x) == S.hold.sig); if (!e) { let_go(); return null } S.hold.e = e }
	if (D.activeElement !== e) focus(e); e.classList.add('padhold'); return e;
}
function press(sc) {
	const e = where(sc); if (!e) return;
	if (takes(e)) { S.hold = {e, sig: sigOf(e)}; taken(sc); return }
	mark(e); if (e.click) e.click(); else e.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
}
function back(sc) {
	const b = [...sc.querySelectorAll('[data-back]')].find(e => !e.disabled && e.getClientRects().length); if (b) { b.click(); return }
	if (sc.id == 'port') { const n = sc.querySelector('.pt-bar button.on, .pt-tabs [data-cscr].on, [data-act="launch"]'); if (n) focus(n); return }
	if (N.back) N.back();
}
const PAGES = ['[data-screen]', '[data-cscr]', '.st-tabs [data-tab]'];
const pages = sc => { for (const q of PAGES) { const L = [...sc.querySelectorAll(q)].filter(e => !e.disabled); if (L.length > 1) return L } return [] };
function page(sc, k) { const L = pages(sc), i = L.findIndex(e => e.classList.contains('on')); if (!L.length) return; const b = L[(Math.max(0, i) + k + L.length) % L.length]; S.sig = S.rect = null; b.click(); if (!here(sc)) { const n = pages(sc).find(e => e.classList.contains('on')); if (n) focus(n) } }
/* presses made here are over for the flight: it does not see them as its own when the menu closes */
function settle() { const G = root.RG; if (G && G.pollPads && G.frame) { G.pollPads(); G.frame() } }
function say(sc) {
	const t = !sc ? '' : (S.hold ? [T('D-pad: change'), T('A: done')] : [T('D-pad: move'), T('A: choose'), T('B: back'), ...(pages(sc).length ? [T('LB, RB: screens')] : []), ...(root.innerWidth > 700 ? [T('Right stick: scroll')] : [])]).join('\n');
	if (hint.dataset.t === t) return; hint.dataset.t = t; hint.textContent = ''; for (const x of t.split('\n')) { const s = D.createElement('span'); s.textContent = x; hint.appendChild(s) }
}
function step(now) {
	const dt = Math.min(0.1, Math.max(0, (now - S.last) / 1000)); S.last = now;
	const g = pad(), sc = top(); if (!g) { if (S.down.size) { S.down.clear(); S.menu.clear() } if (S.on) idle(); return }
	const btn = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5)), was = S.down, now1 = new Set(); g.buttons.forEach((b, i) => { if (btn(i)) now1.add(i) });
	const fresh = [...now1].filter(i => !was.has(i)); S.down = now1; for (const i of [...S.menu]) if (!now1.has(i)) S.menu.delete(i);
	const way = wayOf(btn, g.axes), same = sc && sc === S.scope;
	if (fresh.length || way) { S.on = true; if (root.RG && sc) root.RG.lastInput = 'pad' }
	if (fresh.length && N.press) N.press();
	if (sc !== S.scope) { let_go(); S.sig = S.rect = null; S.scope = sc; S.way = way; S.wayT = TUNE.again }   /* (what was pressed before it came is not for it) */
	const cl = D.body.classList; if (cl.contains('padnav') != S.on) cl.toggle('padnav', S.on); if (cl.contains('padmenu') != !!sc) cl.toggle('padmenu', !!sc);
	if (!sc) return;
	if (S.on) { if (!hint.parentNode) D.body.appendChild(hint); say(sc) }
	/* (a key being given an action in the settings: the next button is the settings') */
	const giving = !!sc.querySelector('.st-key.on'), gave = S.giving; S.giving = giving; if (giving || gave) { fresh.forEach(i => S.menu.add(i)); S.way = way; return }   /* (gave: the settings took it earlier in this frame) */
	if (S.on && !here(sc)) where(sc);
	if (!same) return;
	const F = taken(sc);
	if (way != S.way) { S.way = way; S.wayT = TUNE.again; S.n = 0; if (way) F ? change(F, way, 0) : go(sc, way) }
	else if (way && (S.wayT -= dt) <= 0) { S.wayT += TUNE.every; if (S.wayT < 0) S.wayT = 0; S.n++; const F1 = taken(sc); F1 ? change(F1, way, S.n) : go(sc, way) }
	const ry = g.axes[3] || 0; if (Math.abs(ry) > TUNE.dead && !(D.activeElement && D.activeElement.tagName == 'CANVAS')) scroll(sc, (ry - Math.sign(ry) * TUNE.dead) / (1 - TUNE.dead) * TUNE.scroll * dt);
	for (const i of fresh) {
		if (![0, 1, 4, 5, 9].includes(i)) continue;
		if (i == 9 && sc.id == 'port') continue;   /* (in the starport Start is the game's: the pause menu) */
		S.menu.add(i);
		if (S.hold) { if (i == 0 || i == 1) let_go(); continue }
		if (i == 0) press(sc); else if (i == 1) back(sc); else if (i == 9) { if (sc.id == 'ov' && sc.querySelector('[data-close]')) sc.querySelector('[data-close]').click() } else page(sc, i == 4 ? -1 : 1);
		settle(); if (top() !== sc) break;
	}
}
/* another device in use: its own ways, until the controller is touched again */
function idle() { S.on = false; let_go(); D.body.classList.remove('padnav') }
for (const k of ['keydown', 'pointerdown', 'pointermove', 'wheel']) root.addEventListener(k, e => { if (S.on && (k != 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) idle() }, {capture: true, passive: true});
/* every frame while there is a controller, and only then: without one a frame asked for each time, from the page's first moment, kept a slow
   computer from the game's own start (seen on a phone's test: its first frames came seconds later) */
let going = false;
const loop = t => { try { step(t) } catch (e) { console.error(e) } if (pad()) root.requestAnimationFrame(loop); else going = false };
const wake = () => { if (!going && pad()) { going = true; S.last = root.performance.now(); root.requestAnimationFrame(loop) } };
root.addEventListener('gamepadconnected', wake); root.setInterval(wake, 500); wake();
})(typeof window != 'undefined' ? window : globalThis);
