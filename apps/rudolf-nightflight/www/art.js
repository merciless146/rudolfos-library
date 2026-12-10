/* ===== Night Flight: the art, all drawn here in Canvas (no image files). GPL-2.0-or-later.
   Friendly characters (Rudolf, the snow bunnies) are soft and round: circles and ovals, a soft outline, one highlight
   and one shadow tone, big eyes with highlights. Corrupted ones are jagged and dark with narrow glowing eyes and no
   highlights. Each corrupted enemy also has a "restored" look (its own colours), shown while a Glow Burst lasts.
   Sprites are drawn once into small canvases at twice their size (sharp on high-density screens). ===== */
(function () {
'use strict';
const ART = window.NFART = {};
const SC = 2;
function mk(w, h, draw, sc) {
	sc = sc || SC;
	const c = document.createElement('canvas'); c.width = Math.ceil(w * sc); c.height = Math.ceil(h * sc);
	const x = c.getContext('2d'); x.scale(sc, sc); x.lineJoin = 'round'; x.lineCap = 'round'; draw(x, w, h);
	c.w = w; c.h = h; c.sc = sc; c.fn = draw; return c;
}

/* ---------- the atlas (0.1.2): sprites drawn again at the screen's own pixel size, into a few big canvases ----------
   The game draws its many small things (bullets, shots, items) from here with no scaling and no turning, at whole pixels:
   the fastest way a canvas has to copy an image, and a turning bullet costs no more than a still one. A sprite that turns
   gets n frames over the angle after which it looks the same again (per); its frames are drawn from its own drawing (not
   a turned copy of the bitmap), so they stay sharp. All of it is drawn again when the scale (k) changes. */
const AT = {k: 0, gen: 0, pages: [], free: [], pg: null, px: 0, py: 0, rowH: 0};
const PAGE = 1024;
function atlasPlace(w, h) {
	let p = AT.pg;
	if (p && AT.px + w > p.width) { AT.px = 0; AT.py += AT.rowH + 1; AT.rowH = 0 }
	if (!p || AT.py + h > p.height) {
		p = AT.free.pop() || document.createElement('canvas');
		p.width = Math.max(PAGE, w); p.height = Math.max(PAGE, h);   /* (setting the size also clears it) */
		AT.pages.push(p); AT.pg = p; AT.px = 0; AT.py = 0; AT.rowH = 0;
	}
	const at = {c: p, x: AT.px, y: AT.py}; AT.px += w + 1; AT.rowH = Math.max(AT.rowH, h); return at;
}
function atlasReset(k) { AT.k = k; AT.gen++; while (AT.pages.length) AT.free.push(AT.pages.pop()); AT.pg = null }
/* the frames of spr at scale k: {c, x, y, w, h, n, per}; frame i is at (x + i * w, y), its centre at the box's centre */
ART.frames = function (spr, k, n, per) {
	if (AT.k != k) atlasReset(k);
	let e = spr.at; if (e && e.gen == AT.gen) return e;
	n = n || 1;
	/* a turned sprite's frames are as wide as its drawing turns through (not its box's diagonal: fewer pixels to copy) */
	if (n > 1 && spr.rad === undefined) {
		const s = spr.width, t = spr.height, px = spr.getContext('2d').getImageData(0, 0, s, t).data; let m = 0;
		for (let y = 0; y < t; y++) for (let x = 0; x < s; x++) if (px[(y * s + x) * 4 + 3]) m = Math.max(m, Math.hypot(x + .5 - s / 2, y + .5 - t / 2));
		spr.rad = Math.min(m / spr.sc + .5, Math.hypot(spr.w, spr.h) / 2);
	}
	const d = n > 1 ? spr.rad * 2 : 0, w =Math.ceil((n > 1 ? d : spr.w) * k) + 2, h = Math.ceil((n > 1 ? d : spr.h) * k) + 2;
	const at = atlasPlace(w * n, h), g = at.c.getContext('2d');
	for (let i = 0; i < n; i++) {
		g.save(); g.setTransform(k, 0, 0, k, at.x + i * w + w / 2, at.y + h / 2); if (n > 1) g.rotate(i * per / n);
		g.translate(-spr.w / 2, -spr.h / 2); g.lineJoin = 'round'; g.lineCap = 'round'; spr.fn(g, spr.w, spr.h); g.restore();
	}
	return spr.at = {gen: AT.gen, c: at.c, x: at.x, y: at.y, w, h, n, per: per || 1};
};
/* draws frame (for angle a) of an atlas entry centred at device pixel (X, Y); the context's transform must be identity */
ART.blit = function (x, e, X, Y, a) {
	let i = 0; if (e.n > 1) { i = Math.round(a * e.n / e.per) % e.n; if (i < 0) i += e.n }
	x.drawImage(e.c, e.x + i * e.w, e.y, e.w, e.h, Math.round(X - e.w / 2), Math.round(Y - e.h / 2), e.w, e.h);
};
/* the atlas for scale k (drawn again when k has changed): its generation, which a sprite's entry must match */
ART.atlasScale = k => { if (AT.k != k) atlasReset(k); return AT.gen };
ART.atlasInfo = () => ({k: AT.k, gen: AT.gen, pages: AT.pages.length});
const oval = (x, cx, cy, rx, ry, rot) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2) };
const circ = (x, cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2) };
function fillLine(x, fill, line, lw) { x.fillStyle = fill; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = lw || 1.6; x.stroke() } }
/* a jagged outline: n points between r0 and r1, seeded so a sprite is always the same */
function jag(x, cx, cy, n, r0, r1, seed, sx, sy) {
	let s = seed || 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
	x.beginPath();
	for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, r = (i % 2 ? r0 : r1) * (.85 + rnd() * .3); x.lineTo(cx + Math.cos(a) * r * (sx || 1), cy + Math.sin(a) * r * (sy || 1)) }
	x.closePath();
}

/* ---------- Rudolf ----------
   Bullet-hell sized (0.1.1): 26 x 38 in the field's units (about 7% of its width), drawn at this size (not a scaled-down
   copy of a bigger drawing) with lines and details chosen for it, four canvas pixels to a unit so he stays crisp when the
   field is enlarged. The hit point is his chest, the knot of his scarf (ART.hitY); the nose (ART.noseY) is where the
   lasers come from. */
const FUR = '#f6eddc', FUR2 = '#e6d3b4', MUZ = '#e9c9a0', LINE = '#6b4a35', ANT = '#d9a85b', ANT2 = '#b98a42', SCARF = '#3aa7c9', SCARF2 = '#2b84a3', NOSE = '#e3283e', EYE = '#2b2230';
const RW = 26, RH = 38, R_SC = 4;
function rudolf(x, w, h, blink, cheer) {
	const cx = w / 2;
	/* antlers: one bend and one short branch each, round tips */
	const ant = s => {
		x.save(); x.translate(cx + s * 5, 6.5); x.scale(s, 1);
		const path = () => { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(1.6, -4.2, 6, -5.6); x.moveTo(1.8, -3); x.quadraticCurveTo(4.6, -2.6, 6.6, -1) };
		x.strokeStyle = LINE; x.lineWidth = 3.8; path(); x.stroke();
		x.strokeStyle = ANT; x.lineWidth = 2.4; path(); x.stroke();
		x.fillStyle = ANT2; circ(x, 6, -5.6, .8); x.fill();
		x.restore();
	};
	ant(-1); ant(1);
	/* legs and hooves, tucked (flying) */
	[-4.4, 4.4].forEach(dx => { oval(x, cx + dx, 32.6, 2.5, 2.8); fillLine(x, FUR2, LINE, 1); oval(x, cx + dx, 34.6, 2, 1.1); fillLine(x, '#8a6a52') });
	/* body */
	oval(x, cx, 27, 8, 6.8); fillLine(x, FUR, LINE, 1.1);
	oval(x, cx, 28.6, 4.6, 4.2); x.fillStyle = '#fffaf0'; x.fill();
	circ(x, cx + 7.4, 29, 1.9); fillLine(x, '#fffaf0', LINE, .9);   /* tail */
	/* scarf: the band round his neck, its knot on his chest (the hit point), one end hanging */
	x.beginPath(); x.moveTo(cx - 7.2, 18.6); x.quadraticCurveTo(cx, 22.6, cx + 7.2, 18.6); x.lineTo(cx + 7.2, 21); x.quadraticCurveTo(cx, 24.6, cx - 7.2, 21); x.closePath(); fillLine(x, SCARF, LINE, .9);
	x.beginPath(); x.moveTo(cx + 1.4, 21.8); x.lineTo(cx + 4.6, 27.8); x.lineTo(cx + 2, 28); x.lineTo(cx, 22.6); x.closePath(); fillLine(x, SCARF2, LINE, .8);
	circ(x, cx, 21.4, 1.5); fillLine(x, SCARF2, LINE, .8);
	/* ears */
	[-1, 1].forEach(s => { oval(x, cx + s * 9.6, 10.6, 3.6, 2, s * .45); fillLine(x, FUR, LINE, 1); oval(x, cx + s * 9.6, 10.6, 2, 1, s * .45); x.fillStyle = '#f2b6b8'; x.fill() });
	/* head */
	circ(x, cx, 11.6, 8.2); fillLine(x, FUR, LINE, 1.1);
	oval(x, cx - 3.2, 7.4, 3, 1.8, -.4); x.fillStyle = 'rgba(255,255,255,.7)'; x.fill();   /* highlight */
	oval(x, cx, 16, 4.6, 3.2); fillLine(x, MUZ, null);   /* muzzle */
	/* eyes: a little narrower than before (watchful, not wide) */
	if (blink) { x.strokeStyle = EYE; x.lineWidth = 1.2; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(cx + s * 3.3 - 1.5, 11.4); x.lineTo(cx + s * 3.3 + 1.5, 11.4); x.stroke() }) }
	else [-1, 1].forEach(s => {
		oval(x, cx + s * 3.3, 11.2, 1.8, cheer ? 1.5 : 2.3); x.fillStyle = EYE; x.fill();
		circ(x, cx + s * 3.3 + .6, 10.3, .7); x.fillStyle = '#fff'; x.fill();
	});
	[-1, 1].forEach(s => { oval(x, cx + s * 5.8, 14.4, 1.5, .9); x.fillStyle = 'rgba(240,140,150,.45)'; x.fill() });   /* cheeks */
	x.strokeStyle = LINE; x.lineWidth = .9; x.beginPath(); x.arc(cx, 17.6, cheer ? 2 : 1.4, Math.PI * .2, Math.PI * .8); x.stroke();   /* mouth */
	/* the nose (its glow is drawn by the game, brighter while the beam charges) */
	circ(x, cx, 15.6, 2.4); fillLine(x, NOSE, '#7a1420', .8);
	circ(x, cx - .8, 14.8, .7); x.fillStyle = 'rgba(255,255,255,.75)'; x.fill();
}
ART.rudolf = mk(RW, RH, (x, w, h) => rudolf(x, w, h, false), R_SC);
ART.rudolfBlink = mk(RW, RH, (x, w, h) => rudolf(x, w, h, true), R_SC);
ART.rudolfCheer = mk(RW, RH, (x, w, h) => rudolf(x, w, h, false, true), R_SC);
ART.noseY = 15.6 - RH / 2;   /* the nose, from the sprite's centre (where the lasers start) */
ART.hitY = 21.4 - RH / 2;    /* the hit point (the scarf's knot on his chest), from the sprite's centre */

/* ---------- glows (additive) ---------- */
function glow(r, col) { return mk(r * 2, r * 2, (x) => { const g = x.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, col); g.addColorStop(.35, col.replace(/[\d.]+\)$/, '.35)')); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2) }) }
ART.noseGlow = glow(28, 'rgba(255,90,80,1)');
ART.warmGlow = glow(24, 'rgba(255,214,120,1)');
ART.whiteGlow = glow(20, 'rgba(255,255,255,1)');
ART.purpleGlow = glow(24, 'rgba(190,80,255,1)');

/* ---------- snow bunnies: friends, and corrupted ---------- */
function bunny(x, w, h, bad) {
	const cx = w / 2;
	if (!bad) {
		[-1, 1].forEach(s => { oval(x, cx + s * 5, 7, 3.4, 8, s * .2); fillLine(x, '#ffffff', '#5d4b63', 1.4); oval(x, cx + s * 5, 7, 1.6, 5.5, s * .2); x.fillStyle = '#f7b9cf'; x.fill() });
		oval(x, cx, 25, 9.5, 8); fillLine(x, '#ffffff', '#5d4b63', 1.4);
		circ(x, cx, 16, 8.5); fillLine(x, '#ffffff', '#5d4b63', 1.4);
		[-1, 1].forEach(s => { oval(x, cx + s * 3.3, 15, 1.8, 2.4); x.fillStyle = '#2b2230'; x.fill(); circ(x, cx + s * 3.3 + .6, 14.2, .7); x.fillStyle = '#fff'; x.fill() });
		circ(x, cx, 18.4, 1.3); x.fillStyle = '#f08aa8'; x.fill();
		oval(x, cx + s0(1) * 6, 19, 1.8, 1.1); x.fillStyle = 'rgba(240,140,170,.5)'; x.fill(); oval(x, cx - 6, 19, 1.8, 1.1); x.fill();
		x.strokeStyle = '#ff8fb8'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 7, 23); x.quadraticCurveTo(cx, 26, cx + 7, 23); x.stroke();   /* a ribbon */
	} else {
		[-1, 1].forEach(s => { x.beginPath(); x.moveTo(cx + s * 3, 12); x.lineTo(cx + s * 9, 0); x.lineTo(cx + s * 6, 8); x.lineTo(cx + s * 7, 1); x.closePath(); fillLine(x, '#2a1f33', '#a64dff', 1.2) });
		jag(x, cx, 25, 7, 6, 10, 9); fillLine(x, '#2b2135', '#a64dff', 1.2);
		jag(x, cx, 16, 6, 6, 9, 4); fillLine(x, '#332640', '#a64dff', 1.2);
		[-1, 1].forEach(s => { x.beginPath(); x.moveTo(cx + s * 1.5, 15); x.lineTo(cx + s * 6, 13.5); x.lineTo(cx + s * 5, 16); x.closePath(); x.fillStyle = '#d6ff4a'; x.fill() });
		x.strokeStyle = '#d6ff4a'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - 3, 20); x.lineTo(cx - 1, 21); x.lineTo(cx + 1, 20); x.lineTo(cx + 3, 21); x.stroke();
	}
}
function s0(v) { return v }
ART.bunny = mk(24, 34, (x, w, h) => bunny(x, w, h, false));
ART.bunnyBad = mk(24, 34, (x, w, h) => bunny(x, w, h, true));

/* ---------- corrupted enemies, each with its restored look ---------- */
const BADP = {body: '#2a1b36', body2: '#3b2850', line: '#b04dff', eye: '#d6ff4a', crack: '#ff4fa3'};
const GOODP = {body: '#ff6f91', body2: '#ffd36e', line: '#7a3b52', eye: '#2b2230', crack: '#ffffff'};
/* a shard ornament (small, comes in swarms) */
function mite(x, w, h, P, good) {
	const cx = w / 2, cy = h / 2;
	if (good) { circ(x, cx, cy + 1, 7.5); fillLine(x, P.body, P.line, 1.4); x.fillRect(cx - 2.5, cy - 9, 5, 3); circ(x, cx - 2.5, cy - 1.5, 2); x.fillStyle = 'rgba(255,255,255,.7)'; x.fill(); return }
	jag(x, cx, cy, 6, 4, 9, 3); fillLine(x, P.body, P.line, 1.3);
	x.beginPath(); x.moveTo(cx - 5, cy - 1); x.lineTo(cx - 1, cy); x.lineTo(cx - 4, cy + 1.5); x.closePath(); x.moveTo(cx + 5, cy - 1); x.lineTo(cx + 1, cy); x.lineTo(cx + 4, cy + 1.5); x.closePath(); x.fillStyle = P.eye; x.fill();
}
/* a cracked bauble */
function bauble(x, w, h, P, good) {
	const cx = w / 2, cy = h / 2 + 2;
	circ(x, cx, cy, 11); fillLine(x, good ? '#4fb3ff' : P.body, P.line, 1.5);
	if (good) { x.fillStyle = '#ffe07a'; x.fillRect(cx - 11, cy - 2, 22, 4); circ(x, cx - 4, cy - 5, 3); x.fillStyle = 'rgba(255,255,255,.7)'; x.fill(); }
	x.beginPath(); x.moveTo(cx - 4, cy - 12); x.lineTo(cx - 5, cy - 16); x.lineTo(cx, cy - 13); x.lineTo(cx + 5, cy - 16); x.lineTo(cx + 4, cy - 12); x.closePath(); fillLine(x, good ? '#d9b14a' : '#4a3a58', P.line, 1.2);
	if (!good) {
		x.strokeStyle = P.crack; x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx - 6, cy - 8); x.lineTo(cx - 1, cy - 2); x.lineTo(cx - 4, cy + 3); x.lineTo(cx + 2, cy + 9); x.moveTo(cx - 1, cy - 2); x.lineTo(cx + 6, cy - 4); x.stroke();
		x.beginPath(); x.moveTo(cx - 7, cy + 1); x.lineTo(cx - 2, cy + 2); x.lineTo(cx - 6, cy + 4); x.closePath(); x.moveTo(cx + 7, cy + 1); x.lineTo(cx + 2, cy + 2); x.lineTo(cx + 6, cy + 4); x.closePath(); x.fillStyle = P.eye; x.fill();
	} else { [-1, 1].forEach(s => { oval(x, cx + s * 4, cy + 3, 1.6, 2.2); x.fillStyle = P.eye; x.fill() }) }
}
/* a wind-up toy gone wrong (a box with a key) */
function windup(x, w, h, P, good) {
	const cx = w / 2, cy = h / 2 + 3;
	/* the key */
	x.strokeStyle = good ? '#d9b14a' : '#6a5a78'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx, cy - 18); x.stroke();
	oval(x, cx - 4, cy - 19, 3.5, 2.5); fillLine(x, good ? '#ffe07a' : '#4a3a58', P.line, 1.2); oval(x, cx + 4, cy - 19, 3.5, 2.5); fillLine(x, good ? '#ffe07a' : '#4a3a58', P.line, 1.2);
	if (good) { x.beginPath(); x.roundRect(cx - 13, cy - 12, 26, 24, 7); fillLine(x, '#7ad38c', P.line, 1.5); [-1, 1].forEach(s => { circ(x, cx + s * 5, cy - 2, 2.5); x.fillStyle = P.eye; x.fill(); circ(x, cx + s * 5 + .8, cy - 3, .8); x.fillStyle = '#fff'; x.fill() }); x.strokeStyle = P.line; x.lineWidth = 1.4; x.beginPath(); x.arc(cx, cy + 3, 4, .2, Math.PI - .2); x.stroke(); return }
	x.beginPath(); x.moveTo(cx - 14, cy - 10); x.lineTo(cx - 6, cy - 13); x.lineTo(cx + 12, cy - 11); x.lineTo(cx + 14, cy + 2); x.lineTo(cx + 10, cy + 13); x.lineTo(cx - 3, cy + 11); x.lineTo(cx - 13, cy + 13); x.lineTo(cx - 15, cy); x.closePath(); fillLine(x, P.body2, P.line, 1.5);
	x.beginPath(); x.moveTo(cx - 9, cy - 4); x.lineTo(cx - 2, cy - 2); x.lineTo(cx - 9, cy - 1); x.closePath(); x.moveTo(cx + 9, cy - 4); x.lineTo(cx + 2, cy - 2); x.lineTo(cx + 9, cy - 1); x.closePath(); x.fillStyle = P.eye; x.fill();
	x.strokeStyle = P.eye; x.lineWidth = 1.3; x.beginPath(); x.moveTo(cx - 7, cy + 5); for (let i = 0; i < 7; i++) x.lineTo(cx - 7 + i * 2.3 + 1.1, cy + (i % 2 ? 5 : 8)); x.stroke();
	x.strokeStyle = P.crack; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx + 12, cy - 11); x.lineTo(cx + 7, cy - 6); x.lineTo(cx + 9, cy - 2); x.stroke();
}
/* a dark snow-wisp (a tattered cloak of dirty snow) */
function wisp(x, w, h, P, good) {
	const cx = w / 2, cy = h / 2;
	if (good) { circ(x, cx, cy - 2, 9); fillLine(x, '#ffffff', '#6a7f9a', 1.4); oval(x, cx, cy + 7, 7, 4); fillLine(x, '#eaf4ff', '#6a7f9a', 1.2); [-1, 1].forEach(s => { circ(x, cx + s * 3.5, cy - 3, 1.8); x.fillStyle = P.eye; x.fill() }); circ(x, cx, cy + 1, 1.4); x.fillStyle = '#ff9f43'; x.fill(); return }
	x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx + 10, cy - 2); x.lineTo(cx + 12, cy + 12); x.lineTo(cx + 6, cy + 7); x.lineTo(cx + 3, cy + 13); x.lineTo(cx - 1, cy + 7); x.lineTo(cx - 5, cy + 13); x.lineTo(cx - 7, cy + 6); x.lineTo(cx - 12, cy + 11); x.lineTo(cx - 10, cy - 2); x.closePath(); fillLine(x, P.body, P.line, 1.4);
	x.beginPath(); x.moveTo(cx - 6, cy - 2); x.lineTo(cx - 1, cy); x.lineTo(cx - 6, cy + 1); x.closePath(); x.moveTo(cx + 6, cy - 2); x.lineTo(cx + 1, cy); x.lineTo(cx + 6, cy + 1); x.closePath(); x.fillStyle = P.eye; x.fill();
}
const EN = {mite: [20, 20, mite], bauble: [28, 34, bauble], windup: [32, 40, windup], wisp: [28, 30, wisp]};
ART.enemy = {}; ART.enemyGood = {};
for (const k in EN) { const [w, h, f] = EN[k]; ART.enemy[k] = mk(w, h, (x, w, h) => f(x, w, h, BADP, false)); ART.enemyGood[k] = mk(w, h, (x, w, h) => f(x, w, h, GOODP, true)) }

/* ---------- bosses ---------- */
/* Grumblewreath: a wreath of thorny holly, cracked, with a scowling face in the ring */
function wreath(x, w, h, good) {
	const cx = w / 2, cy = h / 2;
	for (let i = 0; i < 14; i++) {
		const a = i / 14 * Math.PI * 2; x.save(); x.translate(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); x.rotate(a + Math.PI / 2);
		if (good) { oval(x, 0, 0, 7, 13); fillLine(x, '#3fa868', '#1f5d3a', 1.4) }
		else { jag(x, 0, 0, 5, 6, 14, i + 2, .7, 1); fillLine(x, i % 2 ? '#22182c' : '#2f2140', '#b04dff', 1.4) }
		x.restore();
	}
	for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + .3; circ(x, cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, 4); fillLine(x, good ? '#ff5c5c' : '#d6ff4a', good ? '#8a1f1f' : '#5a7a00', 1) }
	/* the face */
	circ(x, cx, cy, 24); fillLine(x, good ? '#ffe9b8' : '#1c1424', good ? '#a0763a' : '#b04dff', 2);
	if (good) { [-1, 1].forEach(s => { circ(x, cx + s * 8, cy - 3, 3); x.fillStyle = '#2b2230'; x.fill() }); x.strokeStyle = '#2b2230'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy + 4, 7, .3, Math.PI - .3); x.stroke(); return }
	x.beginPath(); x.moveTo(cx - 15, cy - 9); x.lineTo(cx - 3, cy - 3); x.lineTo(cx - 14, cy - 1); x.closePath(); x.moveTo(cx + 15, cy - 9); x.lineTo(cx + 3, cy - 3); x.lineTo(cx + 14, cy - 1); x.closePath(); x.fillStyle = '#ff3b6b'; x.fill();
	x.strokeStyle = '#ff3b6b'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 10, cy + 10); for (let i = 0; i < 9; i++) x.lineTo(cx - 10 + i * 2.5 + 1.25, cy + (i % 2 ? 9 : 13)); x.stroke();
	x.strokeStyle = '#ff4fa3'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx + 4, cy - 24); x.lineTo(cx + 1, cy - 16); x.lineTo(cx + 6, cy - 12); x.stroke();
}
ART.wreath = mk(110, 110, (x, w, h) => wreath(x, w, h, false));
ART.wreathGood = mk(110, 110, (x, w, h) => wreath(x, w, h, true));
/* The Cuckoo Clockwork: a crooked clock, its door hanging open, gears showing */
function clock(x, w, h, good) {
	const cx = w / 2;
	/* roof */
	x.beginPath(); x.moveTo(cx - 52, 40); x.lineTo(cx, 4); x.lineTo(cx + 52, 40); x.closePath(); fillLine(x, good ? '#a8673a' : '#2a1b36', good ? '#5a3418' : '#b04dff', 2);
	/* body */
	x.beginPath(); if (good) x.roundRect(cx - 42, 38, 84, 82, 6); else { x.moveTo(cx - 44, 38); x.lineTo(cx + 40, 36); x.lineTo(cx + 44, 118); x.lineTo(cx - 40, 122); x.closePath() }
	fillLine(x, good ? '#d9965a' : '#35254a', good ? '#5a3418' : '#b04dff', 2);
	/* face */
	circ(x, cx, 72, 26); fillLine(x, good ? '#fff6e0' : '#1c1424', good ? '#5a3418' : '#b04dff', 2);
	for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.fillStyle = good ? '#5a3418' : '#d6ff4a'; circ(x, cx + Math.cos(a) * 21, 72 + Math.sin(a) * 21, 1.6); x.fill() }
	if (!good) { x.strokeStyle = '#ff4fa3'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx - 20, 58); x.lineTo(cx - 8, 70); x.lineTo(cx - 14, 80); x.lineTo(cx - 2, 94); x.stroke() }
	/* the cuckoo's door */
	x.beginPath(); x.roundRect(cx - 9, 16, 18, 16, 3); fillLine(x, good ? '#ffe07a' : '#0d0a12', good ? '#5a3418' : '#b04dff', 1.5);
	if (!good) { x.beginPath(); x.moveTo(cx - 6, 24); x.lineTo(cx - 1, 25); x.lineTo(cx - 6, 27); x.closePath(); x.moveTo(cx + 6, 24); x.lineTo(cx + 1, 25); x.lineTo(cx + 6, 27); x.closePath(); x.fillStyle = '#ff3b6b'; x.fill() }
	else { circ(x, cx, 24, 4); x.fillStyle = '#7ec8ff'; x.fill() }
	/* pendulum weights */
	[-18, 18].forEach(dx => { x.strokeStyle = good ? '#5a3418' : '#6a5a78'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx + dx, 120); x.lineTo(cx + dx, 138); x.stroke(); x.beginPath(); x.moveTo(cx + dx - 4, 138); x.lineTo(cx + dx + 4, 138); x.lineTo(cx + dx + 3, 150); x.lineTo(cx + dx - 3, 150); x.closePath(); fillLine(x, good ? '#d9b14a' : '#4a3a58', good ? '#5a3418' : '#b04dff', 1.2) });
}
ART.clock = mk(110, 154, (x, w, h) => clock(x, w, h, false));
ART.clockGood = mk(110, 154, (x, w, h) => clock(x, w, h, true));
/* the clock's hands, drawn turning */
ART.hand = (x, cx, cy, len, ang, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len); x.stroke() };

/* ---------- bullets: a white core and a coloured rim, and a shape of their own (not colour alone) ---------- */
ART.COL = {pink: '#ff5fa2', cyan: '#4fd8ff', yellow: '#ffd84d', violet: '#b07cff', orange: '#ff9a3c', white: '#e8f0ff', lime: '#c6ff4a', blue: '#5f8bff'};
const BC = {};
ART.bullet = function (type, col, r) {
	const k = type + col + r; if (BC[k]) return BC[k];
	const c = ART.COL[col] || col;
	let s;
	if (type == 'ball') s = mk(r * 2 + 6, r * 2 + 6, x => { const m = r + 3; circ(x, m, m, r + 2); x.fillStyle = c.replace(/^#(..)(..)(..)$/, (z, a, b, d) => `rgba(${parseInt(a, 16)},${parseInt(b, 16)},${parseInt(d, 16)},.35)`); x.fill(); circ(x, m, m, r); x.fillStyle = c; x.fill(); circ(x, m, m, r * .55); x.fillStyle = '#fff'; x.fill() });
	else if (type == 'rice') s = mk(r * 3 + 4, r * 1.6 + 4, (x, w, h) => { oval(x, w / 2, h / 2, r * 1.5, r * .8); x.fillStyle = c; x.fill(); oval(x, w / 2, h / 2, r * 1.0, r * .4); x.fillStyle = '#fff'; x.fill() });
	else if (type == 'star') s = mk(r * 2 + 4, r * 2 + 4, (x, w, h) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .45 : r; x.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr) } x.closePath(); x.fillStyle = c; x.fill(); circ(x, w / 2, h / 2, r * .35); x.fillStyle = '#fff'; x.fill() });
	else if (type == 'flake') s = mk(r * 2 + 4, r * 2 + 4, (x, w, h) => { x.strokeStyle = c; x.lineWidth = 2.2; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; x.beginPath(); x.moveTo(w / 2 - Math.cos(a) * r, h / 2 - Math.sin(a) * r); x.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); x.stroke() } circ(x, w / 2, h / 2, r * .4); x.fillStyle = '#fff'; x.fill() });
	else s = mk(r * 2 + 4, r * 2 + 4, (x, w, h) => { x.beginPath(); x.moveTo(w / 2, h / 2 - r); x.lineTo(w / 2 + r * .7, h / 2); x.lineTo(w / 2, h / 2 + r); x.lineTo(w / 2 - r * .7, h / 2); x.closePath(); x.fillStyle = c; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.stroke() });
	return BC[k] = s;
};
/* how far inside each shape its hit circle lies (a share of r): inside the coloured body, never the faint rim or glow.
   ball: a body of r in a glow of r + 2; rice: an oval r * 1.5 by r * .8; star: points at r, hollows at r * .45;
   flake: three thin arms to r; shard: a diamond r tall and r * .7 wide */
ART.HITK = {ball: .8, rice: .7, star: .6, flake: .55, shard: .6};
/* the shapes drawn turned (0.1.2: as frames in the atlas): [frames, the angle after which the shape looks the same].
   Rice turns to its heading (an oval: the same after half a turn), a star (five points) and a flake (three bars, six
   arms) to their spin */
ART.TURN = {rice: [48, Math.PI], star: [16, Math.PI * 2 / 5], flake: [16, Math.PI / 3]};
/* Rudolf's own shots: warm, soft lasers (sized with him) */
ART.shot = mk(5, 15, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,90,80,.2)'); x.fillStyle = g; x.beginPath(); x.roundRect(0, 0, w, h, 2.5); x.fill(); x.fillStyle = '#fff'; x.fillRect(1.6, 1, 1.8, h * .6) });
ART.homing = mk(10, 10, (x) => { circ(x, 5, 5, 4.5); x.fillStyle = 'rgba(120,220,255,.5)'; x.fill(); circ(x, 5, 5, 2.5); x.fillStyle = '#fff'; x.fill() });

/* ---------- items ---------- */
ART.item = {
	glow: mk(16, 16, (x) => { circ(x, 8, 8, 7); x.fillStyle = '#ff6a5a'; x.fill(); circ(x, 8, 8, 4); x.fillStyle = '#ffd7c8'; x.fill(); x.fillStyle = '#7a1420'; x.font = 'bold 8px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('G', 8, 8.5) }),
	gift: mk(16, 16, (x) => { x.fillStyle = '#4f9dff'; x.fillRect(2, 5, 12, 10); x.fillStyle = '#ffd84d'; x.fillRect(7, 5, 2, 10); x.fillRect(2, 8, 12, 2); x.strokeStyle = '#ffd84d'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(5.5, 4, 2.5, 1.6, 0, 0, 7); x.ellipse(10.5, 4, 2.5, 1.6, 0, 0, 7); x.stroke() }),
	bomb: mk(18, 18, (x) => { const g = x.createRadialGradient(9, 9, 1, 9, 9, 8); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#ffd36e'); g.addColorStop(1, '#ff9a3c'); circ(x, 9, 9, 8); x.fillStyle = g; x.fill(); x.fillStyle = '#7a3b00'; x.font = 'bold 9px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('B', 9, 9.5) }),
	life: mk(18, 18, (x) => { x.fillStyle = '#ff5f8f'; x.beginPath(); x.moveTo(9, 15); x.bezierCurveTo(-2, 7, 4, 0, 9, 5); x.bezierCurveTo(14, 0, 20, 7, 9, 15); x.fill(); x.fillStyle = '#fff'; circ(x, 6, 6, 1.6); x.fill() }),
	star: mk(10, 10, (x) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 2 : 4.5; x.lineTo(5 + Math.cos(a) * rr, 5 + Math.sin(a) * rr) } x.closePath(); x.fillStyle = '#ffe67a'; x.fill() })};

/* ---------- the places (backgrounds) ----------
   A place scrolls down with the flight: its ground is a world that moves rate * scroll. Since 0.1.2 it is drawn in two
   layers:
   - what only scrolls (snow on the ground, the lane, roofs, trees, the workshop, the lanterns while none flicker) is drawn
     once, in bands of the world BAND units tall at the screen's own pixel size, and copied each frame at whole pixels
     (ART.place); a band is drawn just before it comes into sight and let go when it has gone;
   - what moves or blinks on it (strings of lights, smoke, windows and lanterns that flicker as the corruption drains
     them, falling snow) is drawn each frame on top, at the same whole-pixel scroll.
   Rows of houses, lanterns and trees are where they were before 0.1.2 (row r at world y H - 2 * ROW - r * ROW). Two old
   glitches are mended: the last row drawn could also come round as an extra copy off the rows' lattice near the bottom
   (a doubled pair of lanterns, the top edge of a house), shown for a moment and then gone; and a pine near the woods'
   path blinked in and out as it scrolled (it was kept off the path by its place on the screen, not in the world). */
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 };
ART.hash = hash;
const LIGHTS = ['#ff5f5f', '#ffd84d', '#4fd8ff', '#7dff8a', '#ff9af0', '#ffa94d'];
const md = (a, n) => ((a % n) + n) % n;
const BAND = 128, PL = {};
/* rows r of a lattice at world y = H - 2 * R - r * R whose span [y + e0, y + e1] meets [lo, hi]: f(r, y) in ascending r
   (the order they were always drawn in: the lower rows first) */
function rows(H, R, lo, hi, e0, e1, f, a, b, c) { const A = H - 2 * R; for (let r = Math.ceil((A + e0 - hi) / R); r <= Math.floor((A + e1 - lo) / R); r++) f(r, A - r * R, a, b, c) }
/* Stage 1: the village under a clear winter night, seen from above: snowy ground in the blue of night, a winding
   lane with lanterns, roofs heavy with snow and strung with lights, warm windows. dark 0..1: how far the corruption
   has drained it (0 here) */
const laneX = (W, wy) => W * .5 + Math.sin(wy * .006) * 90;
const V_ROW = 110, V_LR = 90;
/* row r's houses (and pines where the lane runs through it), at world y wy: f(house?, X, Y, w|r, h, id) */
function villageRow(W, r, wy, f, a, b) {
	const L = laneX(W, wy);
	for (let k = 0; k < 3; k++) {
		const hx = hash(r, k * 3 + 11) * (W - 70) + 5, hw = 48 + hash(r, k) * 22, hh = 34 + hash(r, k + 5) * 12;
		if (hx + hw > L - 34 && hx < L + 34) { if (hash(r, k + 50) > .4) f(false, hx + hw / 2, wy + hh / 2, 11 + hash(r, k) * 6, 0, r * 9 + k, a, b); continue }
		f(true, hx, wy, hw, hh, r * 13 + k, a, b);
	}
}
function lanterns(r, wy, x, W, sp) { const lit = !AN.dark || hash(r, Math.floor(AN.t * 4)) > AN.dark; lantern(x, laneX(W, wy) - 34, wy + sp, lit); lantern(x, laneX(W, wy) + 34, wy + sp, lit) }
function lantern(x, lx, y, lit) { x.drawImage(ART.warmGlow, lx - 14, y - 14, 28, 28); circ(x, lx, y, 2.2); x.fillStyle = lit ? '#ffe39a' : '#4a4660'; x.fill() }
PL.village = {rate: .6, top: '#24386e', bot: '#30508f', snow: {n: 70, h: 3, wob: [.7, 12], v: [30, 40], r: [.8, 1.6], col: 'rgba(255,255,255,.8)'},
	band(x, W, H, b0, b1, dark) {
		/* drifts: soft lighter patches (each comes round again every 900) */
		x.fillStyle = 'rgba(190,215,255,.07)';
		for (let i = 0; i < 14; i++) {
			const rx = 50 + hash(i, 42) * 60, ry = 18 + hash(i, 43) * 14, base = hash(i, 40) * 900 - 130;
			for (let m = Math.floor((b0 - ry - base) / 900); base + m * 900 - ry < b1; m++) { x.beginPath(); x.ellipse(hash(i, 41) * W, base + m * 900, rx, ry, 0, 0, 7); x.fill() }
		}
		/* the lane */
		const y0 = Math.floor((b0 - 24) / 16) * 16, y1 = Math.ceil((b1 + 24) / 16) * 16;
		x.fillStyle = 'rgba(225,236,255,.28)'; x.beginPath();
		for (let Y = y0; Y <= y1; Y += 16) x.lineTo(laneX(W, Y) - 26, Y);
		for (let Y = y1; Y >= y0; Y -= 16) x.lineTo(laneX(W, Y) + 26, Y);
		x.fill();
		/* lanterns along it (here while none flicker) */
		if (!dark) { AN.dark = 0; rows(H, V_LR, b0, b1, -16, 16, lanterns, x, W, 0) }
		/* houses and pines in rows, either side of the lane */
		rows(H, V_ROW, b0, b1, -12, 72, (r, y) => villageRow(W, r, y, villageStatic, x, dark));
	},
	anim(x, W, H, sp, t, dark) {
		AN.t = t; AN.dark = dark; AN.sp = sp;
		if (dark) rows(H, V_LR, -sp, H - sp, -16, 16, lanterns, x, W, sp);
		rows(H, V_ROW, -sp, H - sp, -30, 72, (r, y) => villageRow(W, r, y, villageAnim, x, 0));
	}};
function villageStatic(house, X, Y, w, h, id, x, dark) { if (house) roofStatic(x, X, Y, w, h, id, dark); else pineStatic(x, X, Y, w) }
const AN = {t: 0, dark: 0, sp: 0};
function villageAnim(house, X, Y, w, h, id, x) { if (house) roofAnim(x, X, Y + AN.sp, w, h, id, AN.t, AN.dark); else pineAnim(x, X, Y + AN.sp, w, id, AN.t, AN.dark) }
/* a house seen from above: a snowy roof with a ridge, coloured eaves, a chimney, lit windows below the eaves */
function roofStatic(x, X, Y, w, h, id, dark) {
	x.fillStyle = 'rgba(8,14,40,.35)'; x.fillRect(X + 5, Y + 6, w, h);
	/* windows glow onto the snow (with the roof, while none flicker) */
	if (!dark) for (let i = 0; i < 2; i++) x.drawImage(ART.warmGlow, X + 6 + i * (w - 24) - 6, Y + h - 6, 30, 22);
	x.fillStyle = ['#c86b5a', '#6f93c6', '#d9a45a', '#7fb07a', '#b07ab5'][md(id, 5)]; x.fillRect(X - 3, Y - 3, w + 6, h + 6);
	x.fillStyle = '#f4f8ff'; x.fillRect(X, Y, w, h / 2 - 1); x.fillStyle = '#dbe6f7'; x.fillRect(X, Y + h / 2 + 1, w, h / 2 - 1);
	x.fillStyle = 'rgba(120,140,190,.5)'; x.fillRect(X, Y + h / 2 - 1, w, 2);
	x.fillStyle = '#7a4a3a'; x.fillRect(X + w * .7, Y + 4, 8, 8); x.fillStyle = '#f4f8ff'; x.fillRect(X + w * .7, Y + 4, 8, 2);
}
function roofAnim(x, X, Y, w, h, id, t, dark) {
	/* flickering windows (a darkened village: drawn over the eaves' lower edge, where they used to be under it) */
	if (dark) for (let i = 0; i < 2; i++) if (hash(id, i + Math.floor(t * 3)) > dark * .8) x.drawImage(ART.warmGlow, X + 6 + i * (w - 24) - 6, Y + h - 6, 30, 22);
	/* smoke */
	for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; x.fillStyle = 'rgba(220,230,250,' + (.35 * (1 - k)) + ')'; circ(x, X + w * .7 + 4 + Math.sin(t * 2 + i) * 3, Y + 4 - k * 22, 3 + k * 4); x.fill() }
	/* lights along the eaves */
	for (let i = 0; i <= 7; i++) for (let s = 0; s < 2; s++) { const yy = s ? Y + h + 3 : Y - 3, lx = X - 2 + i * (w + 4) / 7, on = md(Math.floor(t * 2) + i + id, 3) != 0 && (!dark || hash(id + i, Math.floor(t * 5)) > dark); circ(x, lx, yy, 1.8); x.fillStyle = on ? LIGHTS[md(i + id, 6)] : '#40405a'; x.fill() }
}
/* Stage 2: the pine woods by the workshop; lights begin to flicker (the corruption's first touch) */
const pathX = (W, wy) => W * .5 + Math.sin(wy * .01) * 60;
const P_ROW = 70;
PL.woods = {rate: .7, top: '#163049', bot: '#2c5a68', snow: {n: 50, h: 13, wob: [.5, 10], v: [24, 30], r: [.7, 1.3], col: 'rgba(255,255,255,.75)'},
	band(x, W, H, b0, b1, dark) {
		/* paths of snow between the trees */
		const y0 = Math.floor((b0 - 24) / 20) * 20, y1 = Math.ceil((b1 + 24) / 20) * 20;
		x.fillStyle = 'rgba(230,242,250,.18)'; x.beginPath();
		for (let Y = y0; Y <= y1; Y += 20) x.lineTo(pathX(W, Y) - 40, Y);
		for (let Y = y1; Y >= y0; Y -= 20) x.lineTo(pathX(W, Y) + 40, Y);
		x.fill();
		/* pines seen from above, in rows; now and then the workshop */
		rows(H, P_ROW, b0, b1, -32, 64, (r, y) => woodsRow(x, W, r, y, 0, 0, 0, false));
	},
	anim(x, W, H, sp, t, dark) {
		rows(H, P_ROW, -sp, H - sp, -32, 64, (r, y) => woodsRow(x, W, r, y, sp, t, dark, true));
	}};
function woodsRow(x, W, r, wy, sp, t, dark, anim) {
	const L = pathX(W, wy);
	for (let k = 0; k < 4; k++) {
		const px = hash(r, k + 20) * W, pr = 14 + hash(r, k + 30) * 12;
		if (Math.abs(px - L) < 50) continue;
		if (anim) pineAnim(x, px, wy + sp, pr, r * 7 + k, t, dark); else pineStatic(x, px, wy, pr);
	}
	if (hash(r, 99) > .82) { const X = hash(r, 98) > .5 ? 20 : W - 120; if (anim) workshopAnim(x, X, wy + sp, r, t, dark); else workshopStatic(x, X, wy) }
}
function pineStatic(x, X, Y, r) {
	x.fillStyle = 'rgba(0,0,0,.2)'; circ(x, X + 4, Y + 5, r); x.fill();
	for (let i = 0; i < 3; i++) { const rr = r * (1 - i * .28); x.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, q = k % 2 ? rr * .78 : rr; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q) } x.closePath(); x.fillStyle = ['#1f6a4a', '#2a8059', '#3a9a68'][i]; x.fill() }
	x.fillStyle = 'rgba(240,250,255,.85)'; circ(x, X - r * .2, Y - r * .25, r * .3); x.fill();
}
function pineAnim(x, X, Y, r, id, t, dark) {
	if (md(id, 3) == 0) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + id, on = md(Math.floor(t * 2) + i, 4) != 0 && !(dark && hash(id + i, Math.floor(t * 6)) < dark * .6); circ(x, X + Math.cos(a) * r * .6, Y + Math.sin(a) * r * .6, 1.8); x.fillStyle = on ? LIGHTS[md(i + id, 6)] : '#2a3040'; x.fill() }
}
function workshopStatic(x, X, Y) {
	x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 5, Y + 5, 100, 56);
	x.fillStyle = '#b5604a'; x.fillRect(X, Y, 100, 56); x.fillStyle = '#f2f7fb'; x.fillRect(X, Y, 100, 24); x.fillStyle = '#d7e3ec'; x.fillRect(X, Y + 22, 100, 4);
	x.fillStyle = '#6a3a2a'; x.fillRect(X + 70, Y - 10, 12, 18);
}
function workshopAnim(x, X, Y, id, t, dark) {
	for (let i = 0; i < 3; i++) { const on = !(dark && hash(id + i, Math.floor(t * 4)) < dark * .7); x.fillStyle = on ? '#ffd77a' : '#353048'; x.fillRect(X + 10 + i * 30, Y + 32, 14, 12); if (on) x.drawImage(ART.warmGlow, X + 3 + i * 30, Y + 24, 28, 28) }
}
/* falling snow, over everything (in the field's own place, not the ground's) */
function snow(x, W, H, t, s) {
	x.fillStyle = s.col;
	for (let i = 0; i < s.n; i++) { const fx = (hash(i, s.h) * W + Math.sin(t * s.wob[0] + i) * s.wob[1] + W) % W, fy = (hash(i, s.h + 1) * H + t * (s.v[0] + hash(i, s.h + 2) * s.v[1])) % H; circ(x, fx, fy, s.r[0] + hash(i, s.h + 3) * s.r[1]); x.fill() }
}
/* draws place name at the scroll: k the device pixels to a unit, (ox, oy) the field's corner in device pixels. On entry the
   context's transform is the field's (k, ox, oy); on return it is k with the corner rounded to whole pixels. */
const TILES = new Map(), TFREE = []; let tKey = '', built = 0;
ART.place = function (x, name, W, H, scroll, t, dark, k, ox, oy) {
	const p = PL[name], key = name + ':' + (dark || 0) + ':' + k + ':' + W + ':' + H;
	if (key != tKey) { for (const c of TILES.values()) TFREE.push(c); TILES.clear(); tKey = key }
	if (!p.g) { p.g = x.createLinearGradient(0, 0, 0, H); p.g.addColorStop(0, p.top); p.g.addColorStop(1, p.bot) }
	const X0 = Math.round(ox), Y0 = Math.round(oy), spd = Math.round(scroll * p.rate * k), sp = spd / k;
	x.setTransform(k, 0, 0, k, X0, Y0); x.fillStyle = p.g; x.fillRect(0, 0, W, H);
	const j0 = Math.floor(-sp / BAND) - 1, j1 = Math.floor((H - sp) / BAND);
	x.setTransform(1, 0, 0, 1, 0, 0);
	for (let j = j0; j <= j1; j++) {
		let c = TILES.get(j);
		const top = Math.round(j * BAND * k);
		if (!c) {
			c = TFREE.pop() || document.createElement('canvas');
			c.width = Math.ceil(W * k) + 1; c.height = Math.round((j + 1) * BAND * k) - top;   /* (setting the size clears it) */
			const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, -top); g.lineJoin = 'round'; g.lineCap = 'round';
			p.band(g, W, H, j * BAND, (j + 1) * BAND, dark); TILES.set(j, c); built++;
		}
		if (j > j0) x.drawImage(c, X0, Y0 + top + spd);   /* (band j0 is above the field: drawn ahead, not shown yet) */
	}
	for (const [j, c] of TILES) if (j < j0 || j > j1) { TILES.delete(j); TFREE.push(c) }
	x.setTransform(k, 0, 0, k, X0, Y0);
	p.anim(x, W, H, sp, t, dark);
	snow(x, W, H, t, p.snow);
};
ART.placeInfo = () => ({bands: TILES.size, spare: TFREE.length, built});
ART.PL = PL;
/* the title screen's sky (stage 1's place, slowly drifting) */
ART.title = function (x, W, H, t) {
	const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1740'); g.addColorStop(.7, '#24468a'); g.addColorStop(1, '#3a66ad'); x.fillStyle = g; x.fillRect(0, 0, W, H);
	for (let i = 0; i < 80; i++) { const tw = .5 + .5 * Math.sin(t * 2 + i * 1.7); x.fillStyle = `rgba(255,255,240,${.3 + .55 * tw})`; x.fillRect(hash(i, 1) * W, hash(i, 2) * H * .7, 1.6, 1.6) }
	x.drawImage(ART.warmGlow, W - 120, 20, 90, 90); circ(x, W - 75, 65, 17); x.fillStyle = '#fff8e0'; x.fill();
	/* hills, with the village's houses along the near one */
	x.fillStyle = '#9fb7e0'; x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += 10) x.lineTo(X, H * .42 + Math.sin(X * .015 + 1) * 16); x.lineTo(W, H); x.fill();
	const hy = X => H * .49 + Math.sin(X * .02) * 10;
	for (let i = 0; i < 7; i++) {
		const X = 14 + i * 50 + hash(i, 9) * 10, w = 30 + hash(i, 8) * 12, h = 22 + hash(i, 7) * 10, Y = hy(X) - h + 6;
		x.fillStyle = ['#c86b5a', '#6f93c6', '#d9a45a', '#7fb07a'][i % 4]; x.fillRect(X, Y, w, h);
		x.fillStyle = '#f4f8ff'; x.beginPath(); x.moveTo(X - 4, Y + 2); x.lineTo(X + w / 2, Y - 12); x.lineTo(X + w + 4, Y + 2); x.closePath(); x.fill();
		x.fillStyle = '#ffd77a'; x.fillRect(X + w / 2 - 4, Y + 8, 8, 8); x.drawImage(ART.warmGlow, X + w / 2 - 14, Y - 2, 28, 28);
		for (let k = 0; k <= 5; k++) { circ(x, X - 2 + k * (w + 4) / 5, Y + 2 + Math.sin(k / 5 * Math.PI) * 3, 1.6); x.fillStyle = (Math.floor(t * 2) + k + i) % 3 ? LIGHTS[(k + i) % 6] : '#40405a'; x.fill() }
	}
	x.fillStyle = '#e8f0ff'; x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += 10) x.lineTo(X, hy(X) + 4); x.lineTo(W, H); x.fill();
	for (let i = 0; i < 60; i++) { const fx = (hash(i, 3) * W + Math.sin(t * .7 + i) * 12 + W) % W, fy = (hash(i, 4) * H + t * (24 + hash(i, 5) * 30)) % H; x.fillStyle = 'rgba(255,255,255,.8)'; circ(x, fx, fy, .8 + hash(i, 6) * 1.4); x.fill() }
};
})();
