/* ===== Rifthelm: the navigation list =====
   Held on a key (5), the system's navigation targets in a list at the left of the screen, half-way up; the mouse wheel moves
   it, and letting the key go takes whatever is at its middle as the navigation target (the owner, 2026-12-25).
   - open(list, now, dist): the list, nearest first as it is at that moment (it does not reorder while you read it), at `now`;
   - refresh(P, list): what is gone leaves it (a wake fades) and what is new comes at its end;
   - move(P, n): n steps, by a gamepad's D-pad; turn(P, dy, mode): the wheel; each returns how far it moved. A notch is a step, a trackpad's small moves add up to one;
   - glide(P, dt, still): the list drawn moving to where it is, or there at once with motion reduced;
   - rows(H, top, bottom): how many show above the middle and below it;
   - draw(ctx, o): the arrow, a wireframe with a compass set in it (it never turns), and the tabs.
   No DOM: tests/rifthelm_navpick_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const ROW = 38, NOTCH = 40, MOST = 4, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function open(list, now, dist) {
	const L = list.map((x, k) => ({x, k, d: dist(x)})).sort((a, b) => a.d - b.d || a.k - b.k).map(o => o.x), i = Math.max(0, L.indexOf(now));
	return {list: L, i, pos: i, acc: 0};
}
function refresh(P, list) {
	const at = P.list[P.i], has = new Set(list);
	if (P.list.length == list.length && P.list.every(x => has.has(x))) return;
	const before = P.list.slice(0, P.i).filter(x => has.has(x)).length, had = new Set(P.list), off = P.pos - P.i;
	P.list = P.list.filter(x => has.has(x)).concat(list.filter(x => !had.has(x)));
	P.i = has.has(at) ? P.list.indexOf(at) : clamp(before, 0, Math.max(0, P.list.length - 1)); P.pos = P.i + off;
}
function turn(P, dy, mode) {
	if (!dy) return 0; let n;
	if (mode || Math.abs(dy) >= NOTCH) { P.acc = 0; n = Math.sign(dy) * (mode ? 1 : clamp(Math.round(Math.abs(dy) / 110), 1, 5)) }
	else { if (P.acc * dy < 0) P.acc = 0; P.acc += dy; n = Math.trunc(P.acc / NOTCH); P.acc -= n * NOTCH }
	return move(P, n);
}
/* n steps down (or up), as far as its ends; how far it went */
function move(P, n) { const to = Math.max(0, clamp(P.i + n, 0, P.list.length - 1)), by = to - P.i; P.i = to; return by }
function glide(P, dt, still) { P.pos = still || Math.abs(P.i - P.pos) < 0.01 ? P.i : P.pos + (P.i - P.pos) * (1 - Math.exp(-18 * dt)) }
const rows = (H, top, bottom) => ({up: clamp(Math.floor((H / 2 - top) / ROW - 0.5), 1, MOST), down: clamp(Math.floor((bottom - H / 2) / ROW - 0.5), 1, MOST)});

/* the arrow: an outline, a second one inside it, and the lines that join their corners; the compass set in the middle of it */
const ARROW = {w: 78, h: 54};
function arrow(ctx, x, y, col) {
	const {w, h} = ARROW, n = w * 0.68, out = [[0, -h * 0.36], [n, -h * 0.36], [n, -h / 2], [w, 0], [n, h / 2], [n, h * 0.36], [0, h * 0.36]], i = 5,
		inn = [[i, -h * 0.36 + i], [n + i * 0.8, -h * 0.36 + i], [n + i * 0.8, -h / 2 + i * 2.2], [w - i * 1.5, 0], [n + i * 0.8, h / 2 - i * 2.2], [n + i * 0.8, h * 0.36 - i], [i, h * 0.36 - i]];
	const ring = P => { ctx.beginPath(); P.forEach(([a, b], k) => k ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b)); ctx.closePath() };
	ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = col;
	ring(out); ctx.fillStyle = 'rgba(8,14,26,0.72)'; ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke();
	ctx.globalAlpha *= 0.55; ctx.lineWidth = 1; ring(inn); ctx.stroke(); ctx.beginPath(); out.forEach(([a, b], k) => { ctx.moveTo(x + a, y + b); ctx.lineTo(x + inn[k][0], y + inn[k][1]) }); ctx.stroke(); ctx.restore();
	compass(ctx, x + w * 0.4, y, 12.5, col);
}
/* a ring with its marks, and a needle of two halves each folded down its middle, north up */
function compass(ctx, x, y, r, col) {
	ctx.save(); ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineWidth = 1.2;
	ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = 'rgba(8,14,26,0.9)'; ctx.fill(); ctx.stroke();
	ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? r - 2 : r - 3.6; ctx.moveTo(x + Math.sin(a) * r, y - Math.cos(a) * r); ctx.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q) } ctx.stroke();
	const t = r * 0.68, b = r * 0.25; ctx.lineWidth = 1.1;
	ctx.beginPath(); ctx.moveTo(x, y - t); ctx.lineTo(x + b, y); ctx.lineTo(x, y + t); ctx.lineTo(x - b, y); ctx.closePath(); ctx.moveTo(x - b, y); ctx.lineTo(x + b, y); ctx.moveTo(x, y - t); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
}
/* what fits, with … at its end */
function fit(ctx, s, room) { if (ctx.measureText(s).width <= room) return s; const c = [...s]; while (c.length > 1 && ctx.measureText(c.join('') + '…').width > room) c.pop(); return c.join('').trimEnd() + '…' }
const icons = () => root.RiftNavIcons;
/* o: {C (the HUD's colours), text, H, x, w, top, bottom, title, pos, sel, items: [{name, kind, dist, now, icon, group, mine}]}; the
   icon at a tab's left and the colour of its edge say what it is (navicons.js) */
function draw(ctx, o) {
	const {C, text} = o, cy = Math.round(o.H / 2), N = rows(o.H, o.top, o.bottom), lx = o.x + ARROW.w + 8, w = o.w, y0 = cy - (N.up + 0.5) * ROW, y1 = cy + (N.down + 0.5) * ROW, out = {x: o.x, y: cy, lx, w, y0, y1, row: ROW, rows: []};
	/* (little room: it stands over the panels, so on a ground of its own) */
	if (y0 < o.top || y1 > o.bottom) { ctx.fillStyle = 'rgba(5,9,18,0.94)'; ctx.fillRect(o.x - 6, y0 - 20, lx + w + 6 - (o.x - 6), y1 - y0 + 24) }
	ctx.save(); ctx.beginPath(); ctx.rect(lx - 2, y0, w + 4, y1 - y0); ctx.clip();
	o.items.forEach((it, k) => {
		const d = k - o.pos, y = cy + d * ROW, near = Math.max(0, 1 - Math.abs(d)); if (y < y0 - ROW || y > y1 + ROW) return;
		const edge = clamp(Math.min(y + ROW / 2 - y0, y1 - y + ROW / 2) / ROW, 0, 1); ctx.globalAlpha = edge * (1 - 0.16 * Math.min(4, Math.abs(d)));
		const x = lx + (1 - near) * 10, ww = w - (1 - near) * 10, hh = ROW - 4; out.rows.push({name: it.name, y, sel: k == o.sel});
		ctx.fillStyle = C.panel; ctx.fillRect(x, y - hh / 2, ww, hh); if (near > 0) { ctx.fillStyle = 'rgba(108,201,232,' + 0.2 * near + ')'; ctx.fillRect(x, y - hh / 2, ww, hh) }
		ctx.strokeStyle = near > 0.5 ? C.cyan : C.line; ctx.lineWidth = near > 0.5 ? 1.6 : 1; ctx.strokeRect(x + 0.5, y - hh / 2 + 0.5, ww - 1, hh - 1);
		const Ic = it.icon && icons(), gc = Ic && Ic.color(C, it.group), tx = x + (Ic ? 40 : 10);
		if (Ic) { const a = ctx.globalAlpha; ctx.fillStyle = gc; ctx.globalAlpha = a * 0.1; ctx.fillRect(x, y - hh / 2, ww, hh); ctx.globalAlpha = Math.min(1, a * 1.4); ctx.fillRect(x, y - hh / 2, 3, hh); Ic.draw(ctx, it.icon, x + 21, y, gc, {mine: it.mine}); ctx.globalAlpha = a }
		text(ctx, it.dist, x + ww - 10, y + 5, {mono: true, size: 12, align: 'right', col: near > 0.5 ? C.text : C.muted}); const room = ww - 20 - (tx - x) - ctx.measureText(it.dist).width;
		ctx.font = '600 13px ' + o.font; text(ctx, fit(ctx, it.name, room), tx, y - 1, {size: 13, weight: 600, col: near > 0.5 ? C.text : C.muted});
		ctx.font = '500 10px ' + o.font; text(ctx, fit(ctx, it.kind, room - (it.now ? 12 : 0)), tx + (it.now ? 12 : 0), y + 12, {size: 10, col: it.now ? C.cyan : C.muted});
		if (it.now) { ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.2; const a = tx + 4, b = y + 8.5; ctx.beginPath(); ctx.moveTo(a, b - 4); ctx.lineTo(a + 4, b); ctx.lineTo(a, b + 4); ctx.lineTo(a - 4, b); ctx.closePath(); ctx.stroke() }   /* (your navigation target now: its diamond in the view) */
	});
	ctx.restore(); ctx.save(); arrow(ctx, o.x, cy, C.cyan); ctx.restore();
	text(ctx, o.title + ' · ' + (o.sel + 1) + '/' + o.items.length, lx + 2, y0 - 6, {mono: true, size: 10, col: C.muted});
	return out;
}
/* what a target is, said short; in the languages the game offers (wakes: cruisewords.js and cruisers.js have theirs) */
const CODES = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], LIST = {
	'Navigation list (hold + wheel)': ['Lista de navegación (mantener + rueda)', 'Lista de navegação (segurar + roda)', 'Liste de navigation (maintenir + molette)', 'Navigationsliste (halten + Rad)', 'Список навигации (удерживать + колесо)', '导航列表（按住 + 滚轮）', 'ナビ一覧（長押し + ホイール）', '항법 목록 (누른 채 휠)'],
	'hold {k}, D-pad ↑ ↓': ['mantener {k}, cruceta ↑ ↓', 'segurar {k}, direcional ↑ ↓', 'maintenir {k}, croix ↑ ↓', '{k} halten, Steuerkreuz ↑ ↓', 'удерживать {k}, крестовина ↑ ↓', '按住 {k}，方向键 ↑ ↓', '{k} 長押し、十字キー ↑ ↓', '{k} 누른 채 방향 패드 ↑ ↓'],
	'Starport': ['Puerto estelar', 'Espaçoporto', 'Port stellaire', 'Raumhafen', 'Звёздный порт', '星港', '宇宙港', '우주항'],
	'Surface port': ['Puerto de superficie', 'Porto de superfície', 'Port de surface', 'Oberflächenhafen', 'Наземный порт', '地表港口', '地上港', '지상 항구'],
	'Ground site': ['Emplazamiento en tierra', 'Local em solo', 'Site au sol', 'Bodenanlage', 'Наземный объект', '地面遗址', '地上サイト', '지상 유적'],
	'Your fleet carrier': ['Tu portanaves', 'Seu porta-naves', 'Votre porte-vaisseaux', 'Dein Flottenträger', 'Ваш носитель', '你的舰队母舰', 'あなたの艦隊母艦', '내 함대 모함'],
	'The wing\'s fleet carrier': ['Portanaves de la escuadrilla', 'Porta-naves da esquadrilha', 'Porte-vaisseaux de l’escadrille', 'Flottenträger der Rotte', 'Носитель звена', '僚机编队的舰队母舰', '編隊の艦隊母艦', '편대의 함대 모함'],   /* (a wing's host's, as its guests see it) */
	'Planet': ['Planeta', 'Planeta', 'Planète', 'Planet', 'Планета', '行星', '惑星', '행성'], 'Star': ['Estrella', 'Estrela', 'Étoile', 'Stern', 'Звезда', '恒星', '恒星', '항성'], 'Black hole': ['Agujero negro', 'Buraco negro', 'Trou noir', 'Schwarzes Loch', 'Чёрная дыра', '黑洞', 'ブラックホール', '블랙홀'],
	/* a war's fights by size (encounters.js warFight); an assault is the biggest: a battle */
	'Encounter': ['Encuentro', 'Encontro', 'Accrochage', 'Gefecht', 'Стычка', '遭遇战', '遭遇戦', '조우전'],
	'Skirmish': ['Escaramuza', 'Escaramuça', 'Escarmouche', 'Scharmützel', 'Перестрелка', '小规模交战', '小競り合い', '소규모 교전'],
	'Battle': ['Batalla', 'Batalha', 'Bataille', 'Schlacht', 'Битва', '大会战', '会戦', '전투'],
	'over': ['terminada', 'terminada', 'terminé', 'vorbei', 'окончено', '已结束', '終了', '종료'],
	'{n} ships': ['{n} naves', '{n} naves', '{n} vaisseaux', '{n} Schiffe', 'кораблей: {n}', '{n} 艘飞船', '{n} 隻', '함선 {n}척'],
	'More ships may come': ['Pueden llegar más naves', 'Podem chegar mais naves', 'D’autres vaisseaux peuvent venir', 'Weitere Schiffe können kommen', 'Могут прийти ещё корабли', '可能还有飞船赶来', '増援が来るかもしれない', '함선이 더 올 수 있음'],
	'Rings': ['Anillos', 'Anéis', 'Anneaux', 'Ringe', 'Кольца', '行星环', '環', '고리'], 'Wreck': ['Restos', 'Destroços', 'Épave', 'Wrack', 'Обломки', '残骸', '残骸', '잔해']};
const WORDS = Object.fromEntries(Object.entries(LIST).map(([en, l]) => [en, Object.fromEntries(CODES.map((c, i) => [c, l[i]]))]));
const kindOf = x => ({wake: 'Low wake', highwake: 'High wake', port: 'Surface port', groundsite: 'Ground site', carrier: x.guest ? 'The wing\'s fleet carrier' : 'Your fleet carrier', planet: 'Planet', star: x.bh ? 'Black hole' : 'Star', ring: 'Rings', assault: 'Battle', wreck: 'Wreck'})[x.kind] || 'Starport';
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftNavPick = {open, refresh, turn, move, glide, rows, draw, arrow, compass, kindOf, WORDS, ROW, ARROW};
if (typeof module != 'undefined') module.exports = RiftNavPick; else root.RiftNavPick = RiftNavPick;
})(typeof window != 'undefined' ? window : globalThis);
