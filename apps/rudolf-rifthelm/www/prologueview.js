/* ===== Rifthelm: the prologue's panel (docs/plan-rifthelm-prologue.md, "The controller") =====
   What the air-traffic controller says, over the flight, and later the maps and the starport: a panel of its own in the page, since
   the HUD's messages go by in 8 seconds. Her line; the task, with how far it has come; the field for the pilot's name when she
   asks it; Again, Skip this lesson and Leave. And a ring about the thing meant, or an arrow at the edge of the screen when it is
   out of view. At the starport the panel lies between the port's screen and its bar, which make room for it, and the ring is a glow
   about the button meant; the port's own board and desk are drawn here too (board, desk). play.js says what they show (show, ring); nothing here moves by itself, and a screen reader says each line once.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const CSS = '#pro{position:fixed;z-index:6;box-sizing:border-box;left:50%;transform:translateX(-50%);padding:.7em .95em .75em;background:rgba(8,14,26,.9);border:1px solid #6b5426;border-top:3px solid #f2a33a;color:#e8edf6;font:14px/1.45 Inter,system-ui,sans-serif}'
	+ '#proBoard .tag{width:auto;min-width:88px;flex:none}' /* (the board's: "récupération" in 44 px lay over the job beside it, and in 88 px too where the computer's letters are wider than Inter's) */
	+ '#pro[hidden],#proRing[hidden],#pro [hidden]{display:none}#pro.solid{background:#05080f;border-color:#f2a33a}'
	+ '#pro .pro-top{display:flex;justify-content:space-between;gap:1em;font:600 .76em ui-monospace,Menlo,Consolas,monospace;letter-spacing:.05em;text-transform:uppercase;color:#f6c27a}#pro .pro-top span+span{color:#9fb0cc}'
	+ '#proSay{margin:.35em 0 .5em}#pro .pro-task{display:flex;gap:.7em;align-items:baseline;border-top:1px solid #243352;padding-top:.45em;font-weight:600}#pro .pro-task i{font:600 .76em ui-monospace,Menlo,Consolas,monospace;letter-spacing:.05em;text-transform:uppercase;color:#7fd1a8}#proCount{margin-left:auto;color:#9fb0cc;font-weight:500;white-space:nowrap}'
	+ '#pro:not(.port) .pro-task{flex-wrap:wrap}#pro:not(.port) #proTask{flex:1 1 0;min-width:min-content}' /* (how far it has come goes under the task where the task's longest word leaves it no room) */
	+ '#pro .pro-acts{display:flex;flex-wrap:wrap;gap:.5em;margin-top:.55em}#pro button{font:600 .86em Inter,system-ui,sans-serif;min-height:32px;padding:0 .8em;border:1px solid #33507a;background:#101a2d;color:#c9d4e6;cursor:pointer}#pro button:hover,#pro button:focus-visible{border-color:#f2a33a;outline:none}'
	+ '#proName{display:flex;gap:.5em;margin:.1em 0 .55em}#proName input{flex:1;min-width:0;font:inherit;padding:0 .6em;min-height:36px;background:#0e1830;border:1px solid #33507a;color:#e8edf6;box-sizing:border-box}#proName input:focus{border-color:#f2a33a;outline:none}#proName button{background:#f2a33a;border-color:#f2a33a;color:#1a1205;min-height:36px}'
	+ '#pro.small{padding:.45em .7em .5em}#pro.small #proSay{margin:.2em 0 .35em}#pro.small .pro-acts{display:none}#pro.coarse button{min-height:44px}'
	+ '#pro.tape{border-top-color:#e5484d}#pro.tape .pro-top{color:#ff9a9d}#pro.tape #proSay{font-style:italic}#pro.clear{pointer-events:none}#pro.clear button{pointer-events:auto}#pro.port{display:grid;grid-template-columns:1fr auto;gap:0 1.4em;transform:none;border-width:3px 0 0;padding:.5em 20px .55em}#pro.port .pro-top{grid-column:1/-1}#pro.port #proSay{margin:.2em 0 .35em}#pro.port .pro-task{grid-column:1;border-top:0;padding-top:0}#pro.port .pro-task #proCount{margin-left:.6em}#pro.port .pro-acts{grid-column:2;grid-row:2/4;align-self:center;margin:0;flex-wrap:nowrap}#pro.port.small{grid-template-columns:1fr;padding:.4em 12px .45em}'
	+ '#proRing{position:fixed;z-index:4;pointer-events:none;box-sizing:border-box;border:2px solid #f2a33a;border-radius:50%;transform:translate(-50%,-50%)}#proRing span{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:4px;white-space:nowrap;font:600 11px ui-monospace,Menlo,Consolas,monospace;color:#f6c27a;text-shadow:0 0 3px #000,0 0 3px #000}'
	+ '#proRing.off{border:0;width:0!important;height:0!important}#proRing b{display:none;position:absolute;left:0;top:0;width:0;height:0;border:9px solid transparent;border-bottom:18px solid #f2a33a;border-top:0;margin:-9px 0 0 -9px}#proRing.off b{display:block}#proRing.off span{margin-top:14px}';
/* o: {document, on: {again, skip, leave, name(text)}, keys(on): the game's keys asked of the desktop while a name is typed,
   back(): the keys to the flight again} */
function create(o) {
	const d = o.document, el = (tag, id, cls) => { const e = d.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; return e };
	const css = el('style'); css.textContent = CSS; d.head.appendChild(css); const css2 = el('style'); d.head.appendChild(css2); let lit = null;   /* (what the starport's page is given: room for the panel, and the glow. As a style, since its screens are drawn anew at every press) */
	const box = el('section', 'pro'), top = el('div', '', 'pro-top'), who = el('span'), ch = el('span'), say = el('p', 'proSay'), form = el('form', 'proName'), inp = el('input'), send = el('button'), row = el('div', '', 'pro-task'), tw = el('i'), task = el('span', 'proTask'), cnt = el('span', 'proCount'), acts = el('div', '', 'pro-acts');
	say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite'); inp.id = 'proNameIn'; inp.autocomplete = 'off'; inp.spellcheck = false; send.type = 'submit'; send.id = 'proSend';
	top.append(who, ch); form.append(inp, send); row.append(tw, task, cnt); box.append(top, say, form, row, acts); form.hidden = true; box.hidden = true;
	const B = {}; for (const k of ['again', 'skip', 'leave']) { const b = B[k] = el('button', 'pro' + k[0].toUpperCase() + k.slice(1)); b.type = 'button'; b.onclick = () => { o.on[k](); if (!box.hidden && form.hidden) o.back() }; acts.append(b) }
	form.onsubmit = e => { e.preventDefault(); const v = inp.value; inp.blur(); o.on.name(v); o.back() };
	inp.onfocus = () => o.keys(true); inp.onblur = () => o.keys(false);
	/* (what is typed, and the keys of the panel's own buttons, do not fly the ship) */
	for (const k of ['keydown', 'keyup']) box.addEventListener(k, e => { e.stopPropagation(); if (k == 'keydown' && e.key == 'Escape') { e.preventDefault(); if (d.activeElement) d.activeElement.blur(); o.back() } });
	const ring = el('div', 'proRing'), arrow = el('b'), lab = el('span'); ring.setAttribute('aria-hidden', 'true'); ring.append(arrow, lab); ring.hidden = true;
	d.body.append(ring, box);
	const set = (e, t) => { if (e.textContent !== t) e.textContent = t }, css1 = (e, k, v) => { if (e.style[k] !== v) e.style[k] = v };
	return {box,
		/* q: null, or {who, chapter, say, task, tw, count, name: null or {label, max, send, ph}, again, skip, leave, size, solid, small, coarse, top (or bottom: from the screen's lower edge), left, width,
		   tape: a recorder speaks and not she; clear: the pointer passes through it but for its buttons (over the map and the telescope, which the pointer works)} */
		show(q) {
			if (!q) { box.hidden = form.hidden = true; return }
			set(who, q.who); set(ch, q.chapter); set(say, q.say); set(tw, q.tw); set(task, q.task); set(cnt, q.count || ''); for (const k in B) set(B[k], q[k]);
			box.setAttribute('aria-label', q.who); box.className = (q.solid ? 'solid ' : '') + (q.port ? 'port ' : '') + (q.small ? 'small ' : '') + (q.tape ? 'tape ' : '') + (q.clear ? 'clear ' : '') + (q.coarse ? 'coarse' : '');
			css1(box, 'fontSize', q.size + 'px'); if (q.port) for (const [k, v] of [['width', '100%'], ['top', 'auto'], ['left', '0px'], ['transform', 'none']]) css1(box, k, v);
			else { css1(box, 'width', q.width + 'px'); css1(box, 'top', q.bottom != null ? 'auto' : q.top + 'px'); css1(box, 'bottom', q.bottom != null ? q.bottom + 'px' : ''); css1(box, 'left', q.left == null ? '50%' : q.left + 'px'); css1(box, 'transform', q.left == null ? '' : 'none') }
			const was = form.hidden; form.hidden = !q.name; box.hidden = false;
			if (q.name) { inp.maxLength = q.name.max; inp.setAttribute('aria-label', q.name.label); if (inp.placeholder !== q.name.label) inp.placeholder = q.name.label; set(send, q.name.send); if (was) { if (!inp.value) inp.value = q.name.was || ''; if (!q.coarse) inp.focus() } }
		},
		typed: () => inp.value,
		/* at the starport (its page p; null: away from it), after show(): pick(has) names the button meant; into view when it changes, or another
		   screen is opened (a phone's bar is wider than the phone) */
		dock(p, pick) {
			const bar = p && p.querySelector('.pt-bar'); if (!bar || box.hidden) { set(css2, ''); lit = null; if (p) css1(box, 'bottom', ''); return null }
			const b = d.defaultView.innerHeight - bar.getBoundingClientRect().top, at = pick(s => !!p.querySelector(s)); css1(box, 'bottom', Math.max(0, Math.round(b)) + 'px');
			set(css2, '#port .pt-main{margin-bottom:' + box.offsetHeight + 'px}' + (at ? '#port ' + at + '{box-shadow:0 0 0 3px #f2a33a,0 0 14px 5px rgba(242,163,58,.6)}' : ''));
			const e = at && p.querySelector(at), k = at + '@' + (p.querySelector('.pt-bar .on') || {dataset: {}}).dataset.screen; if (e && lit !== k) e.scrollIntoView({block: 'nearest', inline: 'nearest'}); lit = k; return at;
		},
		/* the same line said again: a screen reader says what changes */
		repeat() { const t = say.textContent; say.textContent = ''; setTimeout(() => { if (!say.textContent) say.textContent = t }, 60) },
		/* m: null, or {x, y, r (px), text, off: null or the way to it, radians from up} */
		mark(m) {
			if (!m) { ring.hidden = true; return } ring.hidden = false; ring.className = m.off != null ? 'off' : '';
			css1(ring, 'left', m.x.toFixed(1) + 'px'); css1(ring, 'top', m.y.toFixed(1) + 'px'); const w = (2 * m.r).toFixed(1) + 'px'; css1(ring, 'width', w); css1(ring, 'height', w); set(lab, m.text);
			css1(arrow, 'transform', m.off != null ? 'rotate(' + m.off.toFixed(3) + 'rad)' : '');
		}};
}
/* the school's board and its licensing desk, for port.js to put on its screens. t(id, fill): a line's text */
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
/* (Core Security's mark, of this game's own making: a slate shield, a white bar held across it, an amber light behind) */
const MARK = '<svg width="22" height="24" viewBox="0 0 22 24" style="align-self:center" aria-hidden="true"><path d="M11 1l9 3v8c0 5-4 9-9 11-5-2-9-6-9-11V4z" fill="#46515c" stroke="#e6e6df" stroke-width="1.4"/><circle cx="11" cy="8" r="2.6" fill="#f2a33a"/><path d="M5 13h12" stroke="#e6e6df" stroke-width="2.6"/></svg>';
/* m: the test run; taken; pc: how far; at: null at the school, or how it stands at the depot, 'hand' (to be handed in) or 'paid'; box: null, or the second job
   under it {m, taken, days, paid} */
function board(t, m, taken, pc, days, at, box) {
	const two = box ? '<div class="pt-ad pt-distress" id="proBox"><span class="tag">' + esc(t('box.tag')) + '</span><div><b>' + esc(box.m.text) + '</b><span class="muted">' + esc(t('box.line', {days: box.days})) + '</span><span class="gold small">' + esc(t('box.danger')) + '</span></div><span class="gold num">SU ' + box.m.reward + '</span>' + (box.paid || box.taken ? '<span class="good">' + esc(box.paid ? t('paid') : t('taken')) + '</span>' : '<button class="pt-ghost" data-act="probox">' + esc(t('accept')) + '</button>') + '</div>' : '';
	return '<div class="pt-h">' + MARK + '<h1>' + esc(t('board')) + '</h1><span>' + esc(t('boardSub')) + '</span></div><section class="pt-card" id="proBoard"><div class="pt-list"><div class="pt-ad"><span class="tag">' + esc(t('run.tag')) + '</span><div><b>' + esc(m.text) + '</b><span class="muted">' + esc(t('run.line', {pc: pc.toFixed(1), days})) + '</span></div><span class="gold num">SU ' + m.reward + '</span>'
		+ (at == 'hand' ? '<button class="pt-ghost" data-act="prohand">' + esc(t('hand')) + '</button>' : at ? '<span class="good">' + esc(t('paid')) + '</span>' : taken ? '<span class="good">' + esc(t('taken')) + '</span>' : '<button class="pt-ghost" data-act="proaccept">' + esc(t('accept')) + '</button>') + '</div>' + two + '</div><p class="muted small">' + esc(t('boardNote')) + '</p></section>';
}
/* (license: it lies there to be taken) */
const desk = (t, signed, license) => '<section class="pt-card" id="proDesk"><h2>' + esc(t('desk.head')) + '</h2><p class="small">' + esc(license ? t('desk.license') : t('desk.text')) + '</p>' + (license ? '<button class="pt-primary" data-act="prolicense">' + esc(t('desk.take')) + '</button>' : signed != null ? '<p class="good">' + esc(t('desk.signed', {day: signed})) + '</p>' : '<button class="pt-primary" data-act="prosign">' + esc(t('desk.sign')) + '</button>') + '</section>';
/* ---- in the ordinary game: the way here, and what is left of it ---- */
const words = () => root.RiftPrologueWords, lang = () => root.RiftI18n ? root.RiftI18n.lang() : 'en', say = (id, fill) => words().text(id, {lang: lang(), fill});
/* the door, for the origins and the pilots' screen: rec: the record; way: prologue.js door(rec). Its buttons: data-pro, 'go' or 'again' */
function doorHtml(rec, way) {
	return '<div class="pro-door" style="display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:12px 0;padding:10px 12px;border:1px solid #6b5426;border-left:3px solid #f2a33a;background:#0e1626">'
		+ ['go'].concat(way == 'on' ? ['again'] : []).map(k => '<button data-pro="' + k + '" style="min-height:44px;padding:0 14px;border:1px solid #f2a33a;background:' + (k == 'go' ? '#f2a33a;color:#1a1205' : 'transparent;color:#f6c27a') + ';font:600 13px Inter,system-ui,sans-serif;cursor:pointer">' + esc(say(k == 'go' ? 'door.' + way : 'door.again', {n: rec.ch})) + '</button>').join('')
		+ '<span class="small" style="flex:1 1 260px">' + esc(say('door.line')) + '</span></div>';
}
/* the license on the pilot's Status screen: x: {day, harrow} */
const licensed = x => '<dt>' + esc(say('license')) + '</dt><dd id="proLicensed">' + esc(say('license.line', {day: Math.floor(x.day)}) + (x.harrow ? ' · ' + say('license.harrow') : '')) + '</dd>';
/* where the ring stands on a screen w by h, for a thing seen at q (play.js project: x, y, z, dx, dy, k) r metres round; the free part
   of the screen starts at `top` */
function place(q, r, w, h, top) {
	const m = 34, seen = q.z > 0 && q.x > m && q.x < w - m && q.y > m && q.y < h - m;
	if (seen) return {x: q.x, y: q.y, r: Math.max(16, Math.min(Math.min(w, h) * 0.45, r * q.k / q.z)), off: null};
	let dx = q.dx, dy = q.dy; const l = Math.hypot(dx, dy); if (l < 1e-9) { dx = 0; dy = -1 } else { dx /= l; dy /= l }
	const side = Math.min(70, w / 4), cx = w / 2, y0 = Math.min(h / 2, top + m), cy = (y0 + h - m) / 2, k = Math.min(dx ? (cx - side) / Math.abs(dx) : 1e9, dy ? (h - m - y0) / 2 / Math.abs(dy) : 1e9);
	return {x: cx + dx * k, y: cy + dy * k, r: 0, off: Math.atan2(dx, -dy)};
}
const RiftPrologueView = {create, place, board, desk, doorHtml, licensed};
if (typeof module != 'undefined' && module.exports) module.exports = RiftPrologueView; else root.RiftPrologueView = RiftPrologueView;
})(typeof window != 'undefined' ? window : globalThis);
