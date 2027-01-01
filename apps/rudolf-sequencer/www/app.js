/* ===== Sequencer: the page. A note grid (time across, pitch up and down) drawn on one canvas, the instruments at its side,
   playing through instruments.js, and the files of song.js. The desktop opens it in a sandboxed frame: files are saved as
   downloads and opened with the file chooser, and the song being worked on is kept by the desktop (the game kit's save), so it
   is there again next time. GPL-2.0-or-later. ===== */
(function () {
'use strict';
const R = RSong, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const cv = $('#cv'), cx = cv.getContext('2d'), roll = $('#roll'), space = $('#space');
if (!cx.roundRect) cx.roundRect = function (x, y, w, h) { this.rect(x, y, w, h) };   /* (an older engine: square corners) */
const KEYW = 62, RULER = 22, RATE = 44100, MAXSECS = 20 * 60;
let S = R.fresh(), cur = 'lead', tool = 'draw', snap = 0.25, zoom = 1, vel = 0.8, lastLen = 0.25, cursor = 0, loop = false;
let sel = new Set(), clip = [], undo = [], redo = [], drag = null, saveT = 0, busy = false;
const beatW = () => 56 * zoom, rowH = () => cur == 'drums' ? 26 : 15;
const rows = () => cur == 'drums' ? R.DRUMS.map(d => d.n) : Array.from({length: R.HI - R.LO + 1}, (_, i) => R.HI - i);
const rowOf = n => { const r = rows().indexOf(n); return r };
const shown = n => cur == 'drums' ? n.i == 'drums' : n.i != 'drums';
const totalBeats = () => Math.max(16, R.barsOf(S) / S.beats + 8) * S.beats;
const say = (t, keep) => { $('#msg').textContent = t; clearTimeout(say.t); if (!keep) say.t = setTimeout(() => { if ($('#msg').textContent == t) $('#msg').textContent = '' }, 6000) };

/* ---------- changes, and their undoing ---------- */
function commit() { undo.push(JSON.stringify(S)); if (undo.length > 200) undo.shift(); redo.length = 0 }
function changed(quiet) { clearTimeout(saveT); saveT = setTimeout(() => { try { RG.save(S).catch(() => {}) } catch (e) {} }, 700); P.dirty = true; if (!quiet) ui(); layout(); draw() }
function back(from, to) { if (!from.length) return; to.push(JSON.stringify(S)); S = R.clean(JSON.parse(from.pop())); sel = new Set(); changed() }
function setSong(o, name) { commit(); S = o; sel = new Set(); cursor = 0; stop(); cur = (S.notes.find(n => n.i != 'drums') || S.notes[0] || {i: 'lead'}).i; changed(); roll.scrollLeft = 0; centre(); if (name) say(name) }

/* ---------- the picture ---------- */
function layout() {
	const w = roll.clientWidth, h = roll.clientHeight, d = window.devicePixelRatio || 1;
	if (cv.width != Math.round(w * d) || cv.height != Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px' }
	space.style.width = KEYW + totalBeats() * beatW() + 'px'; space.style.height = RULER + rows().length * rowH() + 'px';
}
function centre() { if (cur == 'drums') { roll.scrollTop = 0; return } const ns = S.notes.filter(shown), mid = ns.length ? ns.reduce((a, n) => a + n.n, 0) / ns.length : 64; roll.scrollTop = Math.max(0, RULER + (R.HI - mid) * rowH() - roll.clientHeight / 2) }
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function draw() {
	const d = window.devicePixelRatio || 1, w = roll.clientWidth, h = roll.clientHeight, sx = roll.scrollLeft, sy = roll.scrollTop, bw = beatW(), rh = rowH(), rs = rows(), dark = document.documentElement.classList.contains('dark');
	cx.setTransform(d, 0, 0, d, 0, 0); cx.fillStyle = css('--bg'); cx.fillRect(0, 0, w, h);
	const X = t => KEYW + t * bw - sx, Y = r => RULER + r * rh - sy, drums = cur == 'drums';
	/* the rows */
	const r0 = Math.max(0, Math.floor(sy / rh)), r1 = Math.min(rs.length, Math.ceil((sy + h) / rh));
	for (let r = r0; r < r1; r++) { const n = rs[r], black = !drums && [1, 3, 6, 8, 10].includes(n % 12), out = !drums && !R.inScale(S, n);
		cx.fillStyle = out ? (dark ? '#0d0f13' : '#dfe2e9') : black ? (dark ? '#191c24' : '#e9ebf0') : (dark ? '#1f232d' : '#f8f9fb'); cx.fillRect(KEYW, Y(r), w, rh);
		cx.fillStyle = dark ? (!drums && n % 12 == 0 ? '#3a4050' : '#272b36') : (!drums && n % 12 == 0 ? '#b9bfcc' : '#dde0e7'); cx.fillRect(KEYW, Y(r) + rh - 1, w, 1) }
	/* the lines of time: the grid's steps, the beats, the bars */
	const t0 = Math.max(0, Math.floor(sx / bw / snap) * snap), t1 = (sx + w) / bw;
	if (snap * bw >= 7) for (let k = Math.round(t0 / snap); k * snap < t1; k++) { const t = k * snap; if (Math.abs(t - Math.round(t)) < 1e-6) continue; cx.fillStyle = dark ? '#252934' : '#e3e6ec'; cx.fillRect(Math.round(X(t)), RULER, 1, h) }
	for (let b = Math.floor(t0); b < t1; b++) { const bar = b % S.beats == 0; cx.fillStyle = bar ? (dark ? '#4a5164' : '#a4abba') : (dark ? '#2f3442' : '#cfd3dc'); cx.fillRect(Math.round(X(b)), RULER, 1, h) }
	/* the notes: this instrument's bright, the others' behind them */
	const mine = [], others = [];
	for (const n of S.notes) { if (!shown(n)) continue; const x = X(n.t); if (x > w || x + n.d * bw < KEYW) continue; (n.i == cur ? mine : others).push(n) }
	for (const [list, a] of [[others, dark ? 0.42 : 0.6], [mine, 1]]) for (const n of list) { const r = rowOf(n.n); if (r < 0) continue; const x = X(n.t), y = Y(r), ww = Math.max(3, n.d * bw - 1);
		cx.globalAlpha = a * (R.heard(S, n.i) ? 1 : 0.35) * (0.55 + 0.45 * n.v); cx.fillStyle = R.BY[n.i].col; cx.beginPath(); cx.roundRect(x, y + 1, ww, rh - 3, 3); cx.fill(); if (!dark) { cx.strokeStyle = 'rgba(0,0,0,.35)'; cx.lineWidth = 1; cx.stroke() }
		cx.globalAlpha = 1; if (sel.has(n)) { cx.strokeStyle = dark ? '#fff' : '#000'; cx.lineWidth = 2; cx.beginPath(); cx.roundRect(x + 1, y + 2, ww - 2, rh - 5, 3); cx.stroke() } }
	if (drag && drag.kind == 'box') { cx.strokeStyle = css('--acc'); cx.lineWidth = 1; cx.setLineDash([4, 3]); cx.strokeRect(Math.min(drag.x0, drag.x1) - sx, Math.min(drag.y0, drag.y1) - sy, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0)); cx.setLineDash([]) }
	/* where the song ends, where playing begins, and where it is */
	cx.fillStyle = dark ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; const ex = X(R.barsOf(S)); if (S.notes.length && ex < w) cx.fillRect(Math.max(KEYW, ex), RULER, w, h);
	cx.fillStyle = css('--acc'); cx.fillRect(Math.round(X(cursor)), 0, 2, h);
	if (P.on) { cx.fillStyle = '#ff5a5a'; cx.fillRect(Math.round(X(P.pos())), 0, 2, h) }
	/* the strip of bar numbers */
	cx.fillStyle = css('--panel'); cx.fillRect(0, 0, w, RULER); cx.fillStyle = css('--line'); cx.fillRect(0, RULER - 1, w, 1); cx.fillStyle = css('--dim'); cx.font = '11px system-ui, sans-serif'; cx.textBaseline = 'middle';
	for (let b = Math.floor(t0 / S.beats) * S.beats; b < t1; b += S.beats) { const x = X(b); if (x >= KEYW - 2) cx.fillText(String(b / S.beats + 1), x + 4, RULER / 2) }
	/* the keys */
	cx.fillStyle = css('--panel'); cx.fillRect(0, 0, KEYW, h);
	for (let r = r0; r < r1; r++) { const n = rs[r], y = Y(r); if (y + rh <= RULER) continue;
		if (drums) { cx.fillStyle = dark ? '#262a35' : '#eef0f4'; cx.fillRect(0, y, KEYW - 1, rh - 1); cx.fillStyle = css('--ink'); cx.font = '10.5px system-ui, sans-serif'; cx.fillText(R.DRUM[n].name, 4, y + rh / 2) }
		else { const black = [1, 3, 6, 8, 10].includes(n % 12); cx.fillStyle = black ? '#22252d' : '#fbfbfd'; cx.fillRect(0, y, KEYW - 1, rh - 1); if (n % 12 == 0 || rh >= 18) { cx.fillStyle = black ? '#cfd3dc' : '#3a3f4b'; cx.font = '10px system-ui, sans-serif'; cx.fillText(R.noteName(n), 4, y + rh / 2) } } }
	cx.fillStyle = css('--panel'); cx.fillRect(0, 0, KEYW, RULER); cx.fillStyle = css('--line'); cx.fillRect(KEYW - 1, 0, 1, h);
	const b = P.on ? P.pos() : cursor; $('#pos').textContent = 'Bar ' + (Math.floor(b / S.beats) + 1) + ', beat ' + (Math.floor(b % S.beats) + 1) + ' · ' + S.notes.length + ' notes · ' + time(R.secondsOf(S));
}
const time = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

/* ---------- the controls ---------- */
function ui() {
	if (document.activeElement != $('#title')) $('#title').value = S.title; if (document.activeElement != $('#bpm')) $('#bpm').value = S.bpm;
	$('#beats').value = S.beats; $('#key').value = S.key; $('#scale').value = S.scale; $('#vel').value = Math.round(([...sel][0] ? [...sel][0].v : vel) * 100);
	$('#loop').setAttribute('aria-pressed', loop); $('#play').textContent = P.on ? '■ Stop' : '▶ Play'; $('#play').setAttribute('aria-pressed', P.on);
	for (const b of $$('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool == tool); cv.style.touchAction = tool == 'pan' ? 'pan-x pan-y' : 'none';
	$('#undo').disabled = !undo.length; $('#redo').disabled = !redo.length;
	const used = new Set(S.notes.map(n => n.i));
	for (const el of $$('.inst')) { const id = el.dataset.id, st = R.stateOf(S, id); el.classList.toggle('cur', id == cur); el.querySelector('.nm').classList.toggle('has', used.has(id));
		el.querySelector('[data-ms=m]').setAttribute('aria-pressed', st.mute); el.querySelector('[data-ms=s]').setAttribute('aria-pressed', st.solo) }
	$('#vol').value = Math.round(R.stateOf(S, cur).vol * 100);
}
function build() {
	$('#insts').innerHTML = R.INSTRUMENTS.map(I => `<div class="inst" data-id="${I.id}"><span class="dot" style="background:${I.col}"></span><button class="nm" title="${I.name}">${I.name}</button><button class="ms" data-ms="m" aria-pressed="false" title="Mute">M</button><button class="ms" data-ms="s" aria-pressed="false" title="Solo: only this and the other soloed ones">S</button></div>`).join('');
	$('#key').innerHTML = R.NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
	$('#snap').value = '0.25';
}
function pick(id) { if (id == cur) return; const was = cur == 'drums'; cur = id; sel = new Set(); layout(); if (was != (cur == 'drums')) centre(); ui(); draw() }
function inst(id) { return S.inst[id] || (S.inst[id] = {vol: 1, mute: false, solo: false}) }
$('#insts').addEventListener('click', e => { const el = e.target.closest('.inst'); if (!el) return; const id = el.dataset.id, ms = e.target.dataset.ms;
	if (ms) { commit(); const st = inst(id); if (ms == 'm') st.mute = !st.mute; else st.solo = !st.solo; changed() } else { pick(id); preview({i: id, n: id == 'drums' ? 36 : id == 'bass' || id == 'sub' || id == 'rbass' || id == 'drone' ? 40 : 64, d: 0.5, v: vel}) } });
$('#vol').addEventListener('input', e => { inst(cur).vol = +e.target.value / 100; changed(true) });
$('#vol').addEventListener('pointerdown', commit);
$('#title').addEventListener('change', e => { commit(); S.title = e.target.value.trim().slice(0, 80) || 'Untitled'; changed() });
$('#bpm').addEventListener('change', e => { commit(); S.bpm = Math.max(30, Math.min(300, Math.round(+e.target.value || 120))); changed(); if (P.on) { const at = P.pos(); stop(); play(at) } });
$('#beats').addEventListener('change', e => { commit(); S.beats = +e.target.value; changed() });
$('#key').addEventListener('change', e => { commit(); S.key = +e.target.value; changed() });
$('#scale').addEventListener('change', e => { commit(); S.scale = e.target.value; changed() });
$('#snap').addEventListener('change', e => { snap = +e.target.value; lastLen = snap; draw() });
$('#vel').addEventListener('input', e => { vel = +e.target.value / 100; if (sel.size) { if (!$('#vel').held) { commit(); $('#vel').held = true } for (const n of sel) n.v = vel; changed(true) } });
$('#vel').addEventListener('change', () => { $('#vel').held = false });
for (const b of $$('[data-tool]')) b.addEventListener('click', () => { tool = b.dataset.tool; ui() });
$('#undo').addEventListener('click', () => back(undo, redo)); $('#redo').addEventListener('click', () => back(redo, undo));
const zoomTo = z => { const at = (roll.scrollLeft + roll.clientWidth / 2 - KEYW) / beatW(); zoom = Math.max(0.25, Math.min(4, z)); layout(); roll.scrollLeft = Math.max(0, at * beatW() - roll.clientWidth / 2 + KEYW); draw() };
$('#zin').addEventListener('click', () => zoomTo(zoom * 1.4)); $('#zout').addEventListener('click', () => zoomTo(zoom / 1.4));
$('#loop').addEventListener('click', () => { loop = !loop; ui() });
$('#play').addEventListener('click', () => P.on ? stop() : play(cursor));

/* ---------- the grid under the pointer ---------- */
const q = t => Math.round(t / snap) * snap, fl = t => Math.floor(t / snap + 1e-6) * snap;
function where(e) { const b = cv.getBoundingClientRect(), vx = e.clientX - b.left, vy = e.clientY - b.top, x = vx + roll.scrollLeft, y = vy + roll.scrollTop, rs = rows(), r = Math.floor((y - RULER) / rowH());
	return {vx, vy, x, y, t: (x - KEYW) / beatW(), r, n: r >= 0 && r < rs.length ? rs[r] : null, keys: vx < KEYW, ruler: vy < RULER} }
function noteAt(p) { let hit = null; for (const n of S.notes) if (shown(n) && n.n === p.n && p.t >= n.t && p.t < n.t + Math.max(n.d, 4 / beatW())) if (!hit || n.i == cur) hit = n; return hit }
function add(p, d) { const n = {i: cur, n: p.n, t: Math.max(0, fl(p.t)), d, v: vel}; S.notes.push(n); return n }
const fitsDrum = n => cur != 'drums' || !!R.DRUM[n];
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
	if (busy) return; roll.focus({preventScroll: true}); const p = where(e), right = e.button == 2 || e.button == 1;
	if (p.ruler) { cursor = Math.max(0, q(p.t)); if (P.on) { stop(); play(cursor) } draw(); return }
	if (p.n == null) return;
	if (p.keys) { preview({i: cur, n: p.n, d: 0.5, v: vel}); return }
	if (tool == 'pan' && !right) { if (e.pointerType != 'touch') { cv.setPointerCapture(e.pointerId); drag = {kind: 'pan', cx: e.clientX, cy: e.clientY, l: roll.scrollLeft, t: roll.scrollTop} } return }
	cv.setPointerCapture(e.pointerId); const hit = noteAt(p);
	if (right || tool == 'erase') { drag = {kind: 'erase', did: false}; rub(p); return }
	if (hit) { if (hit.i != cur) { cur = hit.i; ui() }
		if (e.shiftKey) { sel.has(hit) ? sel.delete(hit) : sel.add(hit) } else if (!sel.has(hit)) sel = new Set([hit]);
		const edge = p.x > KEYW + (hit.t + hit.d) * beatW() - 7 && hit.d * beatW() > 10;
		drag = {kind: edge ? 'size' : 'move', p0: p, hit, start: [...sel].map(n => ({n, t: n.t, d: n.d, p: n.n})), did: false}; preview(hit); ui(); draw(); return }
	if (tool == 'select') { if (!e.shiftKey) sel = new Set(); drag = {kind: 'box', x0: p.x, y0: p.y, x1: p.x, y1: p.y, keep: new Set(sel)}; draw(); return }
	if (S.notes.length >= R.MAXNOTES) { say('A song holds at most ' + R.MAXNOTES + ' notes.'); return }
	commit(); const n = add(p, lastLen); sel = new Set([n]); drag = {kind: 'new', n, did: true}; preview(n); changed();
});
function rub(p) { const hit = noteAt(p); if (!hit) return; if (!drag.did) { commit(); drag.did = true } S.notes.splice(S.notes.indexOf(hit), 1); sel.delete(hit); changed() }
cv.addEventListener('pointermove', e => {
	if (!drag) { const p = where(e), hit = !p.ruler && !p.keys && p.n != null ? noteAt(p) : null; cv.style.cursor = p.ruler ? 'col-resize' : hit ? (p.x > KEYW + (hit.t + hit.d) * beatW() - 7 && hit.d * beatW() > 10 ? 'ew-resize' : 'grab') : tool == 'erase' ? 'not-allowed' : tool == 'pan' ? 'grab' : 'crosshair'; return }
	if (drag.kind == 'pan') { roll.scrollLeft = drag.l - (e.clientX - drag.cx); roll.scrollTop = drag.t - (e.clientY - drag.cy); return }
	const p = where(e);
	if (drag.kind == 'erase') rub(p);
	else if (drag.kind == 'new') { const d = Math.max(snap, q(p.t - drag.n.t + snap / 2)); if (d != drag.n.d) { drag.n.d = d; changed(true) } }
	else if (drag.kind == 'box') { drag.x1 = p.x; drag.y1 = p.y; const a = Math.min(drag.x0, drag.x1), b = Math.max(drag.x0, drag.x1), c = Math.min(drag.y0, drag.y1), d = Math.max(drag.y0, drag.y1), bw = beatW(), rh = rowH();
		sel = new Set(drag.keep); for (const n of S.notes) { if (!shown(n)) continue; const r = rowOf(n.n), x = KEYW + n.t * bw, y = RULER + r * rh; if (r >= 0 && x < b && x + n.d * bw > a && y < d && y + rh > c) sel.add(n) } draw() }
	else if (drag.kind == 'size') { const dt = q(p.t - drag.p0.t); if (!drag.did && dt) { commit(); drag.did = true } if (drag.did) { for (const s of drag.start) s.n.d = Math.max(snap, s.d + dt); changed(true) } }
	else if (drag.kind == 'move') { const dt = q(p.t - drag.p0.t), rs = rows(), dr = p.r - drag.p0.r; if (!drag.did && (dt || dr)) { commit(); drag.did = true }
		if (drag.did) { const min = Math.min(...drag.start.map(s => s.t)), ddt = Math.max(-min, dt), was = drag.hit.n;
			for (const s of drag.start) { const r = rs.indexOf(s.p) + dr; s.n.t = s.t + ddt; if (drag.start.every(z => { const k = rs.indexOf(z.p) + dr; return k >= 0 && k < rs.length })) s.n.n = rs[r] }
			if (drag.hit.n != was) preview(drag.hit); changed(true) } }
});
function drop(e) { if (!drag) return; if (drag.kind == 'new') lastLen = drag.n.d; if (drag.kind == 'size' && drag.did) lastLen = drag.hit.d; drag = null; ui(); draw(); try { cv.releasePointerCapture(e.pointerId) } catch (x) {} }
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
roll.addEventListener('scroll', draw);
roll.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoomTo(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)) } }, {passive: false});

/* ---------- the keyboard ---------- */
function nudge(dt, dn) { if (!sel.size) return; const rs = rows(), list = [...sel]; if (dt < 0 && Math.min(...list.map(n => n.t)) + dt < -1e-9) return;
	if (dn && !list.every(n => { const r = rs.indexOf(n.n) - dn; return r >= 0 && r < rs.length })) return; commit(); for (const n of list) { n.t = Math.max(0, n.t + dt); if (dn) n.n = rs[rs.indexOf(n.n) - dn] } if (dn && list.length == 1) preview(list[0]); changed() }
function remove() { if (!sel.size) return; commit(); S.notes = S.notes.filter(n => !sel.has(n)); sel = new Set(); changed() }
function copySel() { if (!sel.size) return; const t0 = Math.min(...[...sel].map(n => n.t)); clip = [...sel].map(n => ({i: n.i, n: n.n, t: n.t - t0, d: n.d, v: n.v})); say(clip.length + ' notes copied') }
function paste() { if (!clip.length) return; if (S.notes.length + clip.length > R.MAXNOTES) { say('A song holds at most ' + R.MAXNOTES + ' notes.'); return } commit(); sel = new Set(); for (const c of clip) { const n = {i: c.i, n: c.n, t: cursor + c.t, d: c.d, v: c.v}; S.notes.push(n); sel.add(n) } cursor = q(Math.max(...[...sel].map(n => n.t + n.d))); if ([...sel][0].i == 'drums' != (cur == 'drums')) cur = [...sel][0].i; changed() }
addEventListener('keydown', e => {
	if (busy || !$('#help').hidden) { if (e.key == 'Escape') $('#help').hidden = true; return }
	const el = document.activeElement, typing = el && (el.tagName == 'SELECT' || (el.tagName == 'INPUT' && el.type != 'range')); if (typing) { if (e.key == 'Enter' || e.key == 'Escape') el.blur(); return }
	const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey, did = () => { e.preventDefault() };
	if (k == ' ') { did(); P.on ? stop() : play(cursor) }
	else if (c && k == 'z') { did(); e.shiftKey ? back(redo, undo) : back(undo, redo) } else if (c && k == 'y') { did(); back(redo, undo) }
	else if (c && k == 'a') { did(); sel = new Set(S.notes.filter(shown)); ui(); draw() }
	else if (c && k == 'c') { did(); copySel() } else if (c && k == 'x') { did(); copySel(); remove() } else if (c && k == 'v') { did(); paste() }
	else if (c) return;
	else if (k == 'delete' || k == 'backspace') { did(); remove() }
	else if (k == 'arrowleft') { did(); nudge(-snap, 0) } else if (k == 'arrowright') { did(); nudge(snap, 0) }
	else if (k == 'arrowup') { did(); nudge(0, e.shiftKey && cur != 'drums' ? 12 : 1) } else if (k == 'arrowdown') { did(); nudge(0, e.shiftKey && cur != 'drums' ? -12 : -1) }
	else if (k == 'escape') { sel = new Set(); $('#fileMenu').hidden = true; ui(); draw() }
	else if (k == 'home') { did(); cursor = 0; roll.scrollLeft = 0; draw() }
	else if (k == 'd') { tool = 'draw'; ui() } else if (k == 's') { tool = 'select'; ui() } else if (k == 'e') { tool = 'erase'; ui() } else if (k == 'm') { tool = 'pan'; ui() }
});

/* ---------- playing ---------- */
/* P: the player. The song's events are put on the audio clock a quarter of a second ahead, so the page being busy is not heard;
   a change to the song while it plays is taken up from where playing is. */
const P = {on: false, C: null, V: null, pv: null, t0: 0, from: 0, ev: [], k: 0, timer: 0, dirty: false, end: 0,
	pos() { return P.on ? Math.max(0, (P.C.currentTime - P.t0) * S.bpm / 60) : cursor }};
function context() { if (!P.C) { const A = window.AudioContext || window.webkitAudioContext; P.C = new A({latencyHint: 'interactive'}) } if (P.C.state == 'suspended') P.C.resume().catch(() => {}); return P.C }
function load(from) { P.ev = R.events(S); P.end = R.barsOf(S); P.k = P.ev.findIndex(e => e.t >= from - 1e-6); if (P.k < 0) P.k = P.ev.length; P.dirty = false }
function play(from) {
	if (busy) return; const C = context(), beat = 60 / S.bpm; if (from >= R.barsOf(S) - 1e-6) from = 0;
	P.V = RudolfInstruments.voices(C, C.destination); P.V.tempo({bpm: S.bpm}); P.V.mus.gain.value = R.LEVEL;
	P.on = true; P.t0 = C.currentTime + 0.09 - from * beat; load(from); clearInterval(P.timer); P.timer = setInterval(tick, 30); tick(); ui(); frame();
}
function tick() {
	if (!P.on) return; const C = P.C, beat = 60 / S.bpm, now = P.pos(); if (P.dirty) load(now + 0.05);
	const until = now + 0.28 / beat;
	while (P.k < P.ev.length && P.ev[P.k].t < until) { const e = P.ev[P.k++]; if (e.t < P.end) R.play(P.V, e, Math.max(C.currentTime, P.t0 + e.t * beat), beat) }
	if (now >= P.end - 0.28 / beat && P.k >= P.ev.length || now >= P.end) { if (loop && S.notes.length) { if (until >= P.end) { P.t0 += (P.end - cursorLoop()) * beat; load(cursorLoop()) } } else if (now >= P.end) stop() }
}
const cursorLoop = () => cursor < R.barsOf(S) - 1e-6 ? cursor : 0;
function stop() { if (!P.on) return; P.on = false; clearInterval(P.timer); const V = P.V, C = P.C; try { V.mus.gain.cancelScheduledValues(C.currentTime); V.mus.gain.setTargetAtTime(0, C.currentTime, 0.02) } catch (e) {} setTimeout(() => V.off(), 400); P.V = null; ui(); draw() }
function frame() { if (!P.on) return; const x = KEYW + P.pos() * beatW(), l = roll.scrollLeft, w = roll.clientWidth; if (!drag && (x > l + w - 40 || x < l + KEYW)) roll.scrollLeft = Math.max(0, x - KEYW - 40); draw(); requestAnimationFrame(frame) }
/* a note heard as it is drawn or picked */
function preview(n) { if (P.on || busy) return; try { const C = context(); if (!P.pv || P.pvBpm != S.bpm) { if (P.pv) P.pv.off(); P.pv = RudolfInstruments.voices(C, C.destination); P.pv.tempo({bpm: S.bpm}); P.pv.mus.gain.value = R.LEVEL; P.pvBpm = S.bpm }
	const I = R.BY[n.i]; R.play(P.pv, {i: n.i, t: 0, d: Math.min(n.d || 0.5, 1), ns: [n.n], v: (n.v || 0.8) * I.lvl * R.stateOf(S, n.i).vol}, C.currentTime + 0.02, 60 / S.bpm) } catch (e) {} }

/* ---------- files ---------- */
/* the whole song as sound: played into a context that is not heard, as fast as the computer can */
async function render(song) {
	const secs = R.secondsOf(song) + R.TAIL; if (!song.notes.length) throw new Error('There are no notes to save yet.'); if (secs > MAXSECS) throw new Error('A song of more than twenty minutes cannot be saved as sound; save it as MIDI.');
	const A = window.OfflineAudioContext || window.webkitOfflineAudioContext, C = new A(2, Math.ceil(secs * RATE), RATE); R.playAll(C, RudolfInstruments.voices, song, 0.02);
	const buf = await C.startRendering(), L = buf.getChannelData(0), Rr = buf.getChannelData(1); let peak = 0; for (let i = 0; i < L.length; i++) { const a = Math.abs(L[i]), b = Math.abs(Rr[i]); if (a > peak) peak = a; if (b > peak) peak = b }
	if (peak > 0.98) { const k = 0.98 / peak; for (let i = 0; i < L.length; i++) { L[i] *= k; Rr[i] *= k } }
	return {L, R: Rr, peak};
}
async function mp3(L, Rr, song, progress) {
	const enc = new lamejs.Mp3Encoder(2, RATE, 192), n = L.length, STEP = 1152 * 40, out = [], a = new Int16Array(STEP), b = new Int16Array(STEP), take = x => { if (x && x.length) out.push(new Uint8Array(x)) };
	for (let o = 0; o < n; o += STEP) { const m = Math.min(STEP, n - o); for (let i = 0; i < m; i++) { a[i] = Math.max(-32768, Math.min(32767, Math.round(L[o + i] * 32767))); b[i] = Math.max(-32768, Math.min(32767, Math.round(Rr[o + i] * 32767))) }
		take(enc.encodeBuffer(a.subarray(0, m), b.subarray(0, m))); if (progress) progress(o / n); await new Promise(r => setTimeout(r, 0)) }
	take(enc.flush()); return R.toMp3(out, song);
}
/* (Rudolf OS 1.6.5 and on asks where it goes, or knows: rudolfSave; anywhere else, and before, a download) */
async function download(bytes, name, type) { const blob = new Blob([bytes], {type}); if (typeof window.rudolfSave == 'function') { const r = await window.rudolfSave(blob, name); if (r == 'saved') return 'Saved ' + name; if (r != 'no') return 'Not saved' }
	const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1000); return 'Saved ' + name + ' to Downloads' }
async function save(kind) {
	if (busy) return; stop(); const song = R.clean(S);
	try {
		if (kind == 'mid') { if (!song.notes.length) throw new Error('There are no notes to save yet.'); const b = R.toMidi(song); say(await download(b, R.fileName(song, 'mid'), 'audio/midi')); return b }
		busy = true; document.body.style.cursor = 'progress'; say('Making the sound…', true); await new Promise(r => setTimeout(r, 30));
		const a = await render(song); let b;
		if (kind == 'wav') b = R.toWav(a.L, a.R, RATE, song); else b = await mp3(a.L, a.R, song, f => say('Making the MP3… ' + Math.round(f * 100) + '%', true));
		document.body.style.cursor = ''; const said = await download(b, R.fileName(song, kind), kind == 'wav' ? 'audio/wav' : 'audio/mpeg'); say(said + (/^Saved/.test(said) ? ' (' + (b.length / 1048576).toFixed(1) + ' MB)' : '')); return b;
	} catch (e) { say(e.message || String(e), true); return null } finally { busy = false; document.body.style.cursor = '' }
}
async function openFile(f) {
	try { if (f.size > 400 * 1048576) throw new Error('That file is too large.'); const o = R.open(new Uint8Array(await f.arrayBuffer())), lost = o.lost || []; delete o.lost; delete o.own; setSong(o);
		say('Opened ' + f.name + ': ' + o.notes.length + ' notes' + (lost.length ? '. Not kept: ' + lost.join('; ') + '.' : ''), lost.length > 0) }
	catch (e) { say(e.message || String(e), true) }
}
$('#file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f) });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) openFile(f) });
$('#fileBtn').addEventListener('click', () => { const m = $('#fileMenu'); m.hidden = !m.hidden; $('#fileBtn').setAttribute('aria-expanded', !m.hidden) });
addEventListener('pointerdown', e => { if (!e.target.closest('#fileMenu, #fileBtn')) $('#fileMenu').hidden = true });
$('#fileMenu').addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (!b) return; $('#fileMenu').hidden = true; const c = b.dataset.cmd;
	if (c == 'new') { setSong(R.fresh()); say('A new song. Undo brings the last one back.') } else if (c == 'open') $('#file').click(); else if (c == 'help') $('#help').hidden = false; else save(c) });
$('#helpOk').addEventListener('click', () => { $('#help').hidden = true });

/* ---------- the song a first visit begins with: eight bars of its own, to hear what the instruments do ---------- */
function first() {
	const o = R.fresh(); o.title = 'First steps'; o.bpm = 104; o.key = 9; o.scale = 'minor'; const N = (i, n, t, d, v) => o.notes.push({i, n, t, d, v: v || 0.8});
	const prog = [[45, [57, 60, 64]], [41, [57, 60, 65]], [36, [55, 60, 64]], [43, [55, 59, 62]]], tune = [[0, 76, 1.5], [1.5, 72, .5], [2, 74, 1], [3, 72, 1], [4, 69, 2], [6, 72, 1], [7, 74, 1], [8, 76, 1.5], [9.5, 79, .5], [10, 76, 1], [11, 72, 1], [12, 74, 3], [15, 71, 1]];
	for (let rep = 0; rep < 2; rep++) prog.forEach(([b, ch], k) => { const t = rep * 16 + k * 4; for (const n of ch) N('pad', n, t, 4, 0.7); for (let s = 0; s < 8; s++) N('bass', b - 12 + (s % 4 == 3 ? 12 : 0), t + s * 0.5, 0.45, 0.9);
		if (rep) for (let s = 0; s < 8; s++) N('pluck', ch[[0, 1, 2, 1, 0, 2, 1, 2][s]] + 12, t + s * 0.5, 0.25, 0.6);
		for (let s = 0; s < 4; s++) { N('drums', 36, t + s, 0.25, 1); if (s % 2) N('drums', 38, t + s, 0.25, 0.8); N('drums', 42, t + s + 0.5, 0.25, 0.6) } });
	for (const [t, n, d] of tune) N('glass', n, 16 + t, d, 0.8);
	return R.clean(o);
}

/* ---------- start ---------- */
async function start() {
	build();
	try { await RG.init('rudolf-sequencer'); const v = await RG.load(); S = v ? R.clean(v) : first() } catch (e) { S = first() }
	cur = S.notes.some(n => n.i == 'glass') ? 'glass' : (S.notes.find(n => n.i != 'drums') || {i: 'lead'}).i;
	RG.onPause(() => stop()); RG.on('settings', () => draw());
	new ResizeObserver(() => { layout(); draw() }).observe(roll);
	ui(); layout(); centre(); draw();
	/* (for the tests, and for nothing else) */
	window.__seq = {R, song: () => S, set: o => setSong(R.clean(o)), state: () => ({cur, tool, snap, zoom, cursor, loop, sel: sel.size, playing: P.on, pos: P.pos(), undo: undo.length, busy, ctx: P.C ? P.C.state : null}),
		render, mp3, save, geo: () => ({KEYW, RULER, beatW: beatW(), rowH: rowH(), rows: rows()}), pick, play, stop, P};
}
start();
})();
