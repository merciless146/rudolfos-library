/* ===== Rifthelm: the navigation list's icons and colours (track NI) =====
   At the left of each tab of the navigation list (navpick.js), what the target is at a glance, and the tab's colour by group
   (the owner, 2026-12-25). Pure drawing on a canvas context, no DOM, no images: tests/rifthelm_navicons_t.js.
   - about(x, o): what a navigation target is: {icon, group, mine, words}. o tells what it needs of the system:
     {star, port (the port in space), seen(name): has the pilot found this world (explore.js hasSeen, what the orrery shows),
     mine(port): is it your colony's};
   - draw(ctx, icon, x, y, col, o): the icon about (x, y), 24 px across, thin lines in one colour (o: {size, mine});
   - color(C, group): the group's colour, from the HUD's own (hud.js COLORS), so its palettes and high contrast carry over.
   A world not found yet is a plain circle, and nothing else about it is said: every type of world draws the same.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
/* ---------- the drawings ----------
   Each a list of strokes, 12 to a side about the middle, y down:
     ['l', x, y, x, y, ...] a line; ['p', ...] a closed one on the dark ground; ['c', x, y, r, from, to] a circle or an arc
     (in degrees, 0 to the right, clockwise); ['C', x, y, r] a circle on the ground; ['e', x, y, rx, ry, tilt, from, to] an
     ellipse; ['E', x, y, rx, ry, tilt] one on the ground */
const turn = (n, f) => Array.from({length: n}, (_, k) => f(k * 2 * Math.PI / n, k)), at = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];
const spokes = (n, r0, r1, off) => turn(n, a => ['l', ...at(r0, a + (off || 0)), ...at(r1, a + (off || 0))]);
const ground = ['l', -11.5, 8, 11.5, 8], dart = (x, y, d) => ['p', x + 3 * d, y, x - 2.2 * d, y - 2.3, x - 0.8 * d, y, x - 2.2 * d, y + 2.3], disc = ['C', 0, 0, 9.5];
const burst = (x, y, r) => turn(8, (a, k) => ['l', x + at(r * 0.4, a)[0], y + at(r * 0.4, a)[1], x + at(k % 2 ? r * 0.75 : r, a)[0], y + at(k % 2 ? r * 0.75 : r, a)[1]]);
const ICONS = {
	/* ports in space, by class (scene.js STATION): more arms, then rings, then the great wheel */
	trefoil: [...spokes(3, 2.6, 6), ['C', 0, 0, 2.6], ...turn(3, a => ['E', ...at(8.6, a), 3.4, 2, a * 180 / Math.PI])],
	bloom: [...spokes(4, 2.6, 5, Math.PI / 4), ['C', 0, 0, 2.6], ...turn(4, a => ['E', ...at(8.2, a + Math.PI / 4), 2.4, 3.6, a * 180 / Math.PI + 45])],
	lantern: [['p', -2.6, -11, 2.6, -11, 2.6, 11, -2.6, 11], ['e', 0, -4.5, 11, 3.2, 0, -76, 256], ['e', 0, 4, 11, 3.2, 0, -76, 256]],
	geode: [['p', -3, -9.5, 4, -10.5, 9.5, -5, 8, 2, 10, 5, 4, 10.5, -3, 9, -8.5, 7, -10.5, 0, -8, -6], ['p', -4.5, -2, 4.5, -2, 4.5, 2, -4.5, 2], ['l', -3, -9.5, -1, -5.5, 4, -10.5], ['l', 4, 10.5, 2, 5.5, -3, 9]],
	halo: [['c', 0, 0, 11.2], ['c', 0, 0, 8.4], ...spokes(6, 3.2, 8.4), ['C', 0, 0, 3.2]],
	/* the Precursors' own, cut and not assembled: a six-sided hub, three stepped stelae */
	anchorage: [...turn(3, a => { const q = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; return ['p', ...q(-2.8, -5), ...q(-2.8, -8), ...q(-1.3, -8), ...q(-1.3, -11.5), ...q(1.3, -11.5), ...q(1.3, -8), ...q(2.8, -8), ...q(2.8, -5)] }), ['p', ...turn(6, a => at(4.6, a + Math.PI / 6)).flat()]],
	/* the Marshals': a shield with a star in it */
	marshals: [['p', 0, -11, 9, -8, 9, 0, 6, 6.5, 0, 11, -6, 6.5, -9, 0, -9, -8], ['p', ...turn(10, (a, k) => { const [x, y] = at(k % 2 ? 2.1 : 5.2, a); return [x, y - 1] }).flat()]],
	/* a drydock (scene.js drydockOf): a hall open at one end, gantries down its sides, a long hull run in, its mast behind */
	drydock: [['l', 11.5, -8.5, -8, -8.5, -8, 8.5, 11.5, 8.5], ['l', -8, 0, -11.5, 0], ...[-3, 2.5, 8].flatMap(x => [['l', x, -8.5, x, -5], ['l', x, 8.5, x, 5]]), ['p', -4.5, -2.4, 6, -2.4, 11, 0, 6, 2.4, -4.5, 2.4]],
	carrier: [['p', -11.5, -4.5, 5, -4.5, 11.5, -1.5, 11.5, 1.5, 5, 4.5, -11.5, 4.5], ['c', -7.5, 0, 2], ['c', -2.2, 0, 2], ['c', 3.1, 0, 2], ['l', 8, -3, 8, 3], ['l', -9, -4.5, -9, -7, -4, -7, -3, -4.5]],
	/* ports on the ground (surface.js KIND), all standing on it */
	camp: [ground, ['l', -9, 8, -4.5, -8, 0, 8], ['l', -7.5, 2.5, -1.5, 2.5], ['l', -6.2, -2, -2.8, -2], ['p', 3.5, 8, 3.5, -1, 9.5, -1, 9.5, 8], ['l', 3.5, 2, 9.5, 2]],
	outpost: [ground, ['c', -3.5, 8, 5.5, 180, 360], ['l', 7, 8, 7, -8], ['l', 4, -4.5, 10, -4.5], ['c', 7, -9.2, 1.3]],
	settlement: [ground, ['c', 0, 8, 6.5, 180, 360], ['c', -9, 8, 2.6, 180, 360], ['c', 9, 8, 2.6, 180, 360], ['e', 0, 8, 2.8, 6.5, 0, 180, 360], ['l', 0, 1.5, 0, -4]],
	base: [ground, ['p', -11, 8, -7.5, 1.5, 6.5, 1.5, 10, 8], ['c', -1.5, 1.5, 4, 180, 360], ['l', 0.8, -1.7, 10, -8], ['l', -5, 5, 4, 5]],
	field: [['e', 0, 5.5, 11.5, 5], ['e', 0, 5.5, 6, 2.4], ['l', 0, -11, 0, 0.5], ['l', -4, -3.5, 0, 0.5, 4, -3.5]],
	starport: [ground, ['p', -2.2, 8, -2.2, -7, 2.2, -7, 2.2, 8], ['E', 0, -7, 6, 2], ['l', 0, -9, 0, -12], ['c', -6.8, 8, 4.4, 180, 360], ['c', 6.8, 8, 4.4, 180, 360]],
	/* sites on the ground (sites.js), and what is left of ships */
	ruins: [ground, ['p', -9.5, 8, -9.5, -6, -7.5, -8, -5.5, -5.5, -5.5, 8], ['p', -2, 8, -2, 0.5, 0, 2.5, 2, -0.5, 2, 8], ['p', 5.5, 8, 5.5, -9, 9.5, -9, 9.5, 8], ['l', 4.5, -9, 10.5, -9]],
	precursor: [ground, ['p', -3.5, 8, -2, -6, 0, -11, 2, -6, 3.5, 8], ['p', 0, -3.4, 1.4, -0.8, 0, 1.8, -1.4, -0.8], ['p', -10, 8, -9, 0, -7, 0, -6, 8], ['p', 6, 8, 7, 0, 9, 0, 10, 8]],
	waystation: [ground, ['l', -7, 8, -7, -1], ['c', 0, -1, 7, 180, 300], ['l', 7, 8, 7, 2], ['l', -3.6, 8, -3.6, -1], ['c', 0, -1, 3.6, 180, 290], ['l', 3.6, 8, 3.6, 3], ['c', 7.5, -7.5, 1.5]],
	hulk: [ground, ['p', -11, 8, -10, 3, -4, 0.5, 7, 1.5, 11, 8], ['l', -5.5, 8, -5.5, 1.2], ['l', -1.5, 8, -1.5, 0.8], ['l', 2.5, 8, 2.5, 1.2], ['l', -4, 0.5, -7, -5, -4.5, -5, -0.5, 0.8]],
	crash: [ground, ['p', 1, 8, -8.5, -6, -4.5, -10, 7.5, 4, 7, 8], ['l', -5.5, -2, -1.5, -6.3], ['l', -2, 3, 3, -1.2], ['l', -7, 8, -9, 5], ['l', 9.5, 5.5, 11, 2.5]],
	wreck: [['p', -11.5, 0, -7.5, -4, -1.5, -4.5, -3, -1.5, -0.8, 0.8, -2.8, 4, -8, 3.5], ['p', 3, -3, 8, -1.2, 11.5, -3.5, 11.5, 5.5, 4.5, 6, 2.2, 3.2, 4, 0.8], ['l', -0.5, -9, 1.5, -7], ['l', 0.5, 8.5, 2, 10]],
	/* fights: one against one, two against two, three against three with fire between them; over a world, its curve under it */
	encounter: [dart(-6, 0, 1), dart(6, 0, -1)],
	skirmish: [dart(-5, -5, 1), dart(-7.5, 5, 1), dart(7.5, -5, -1), dart(5, 5, -1)],
	battle: [dart(-6, -8.5, 1), dart(-9, 0, 1), dart(-6, 8.5, 1), dart(6, -8.5, -1), dart(9, 0, -1), dart(6, 8.5, -1), ...burst(0, 0, 5)],
	assault: [['c', 0, 20, 14.5, 218, 322], ['c', 0, 20, 11.8, 222, 318], dart(-8.5, -8, 1), dart(-8.5, 0, 1), dart(8.5, -8, -1), dart(8.5, 0, -1), ...burst(0, -4, 4.6)],
	/* worlds: one not found is a plain circle */
	unknown: [disc],
	Barren: [disc, ['c', -3, -3.5, 2.6], ['c', 4, 1, 1.8], ['c', -2.5, 5, 1.5]],
	Desert: [disc, ['l', -8.2, 4.5, -3, -0.5, 1.5, 4, 5, 0.8, 8.8, 3.5], ['l', -3, -0.5, -1.5, 8.8], ['l', 5, 0.8, 5.2, 7.5], ['c', 3, -4.5, 1.8]],
	Ocean: [disc, ...[-4, 0.5, 5].map((y, k) => { const w = [6, 8, 6][k], p = ['l']; for (let i = 0; i <= 12; i++) p.push(-w + w * i / 6, y + 1.5 * Math.sin(i * Math.PI / 3)); return p })],
	Tundra: [disc, ...spokes(6, 0, 6.6), ...turn(6, a => { const [x, y] = at(3.6, a), [p, q] = at(5.8, a + 0.42), [u, v] = at(5.8, a - 0.42); return ['l', p, q, x, y, u, v] })],
	Terra: [disc, ['p', -6.5, -4, -2, -7, 1, -4.5, -1.5, -1.5, -4.5, 0.5], ['p', 1.5, 1, 6, -1, 7, 3, 3.5, 7, 1.5, 4.5]],
	Forest: [disc, ['p', 0, -7, 3.4, -1.5, 1.8, -1.5, 5, 4, -5, 4, -1.8, -1.5, -3.4, -1.5], ['l', 0, 4, 0, 7.5]],
	EarthLike: [['C', 0, 0, 7.6], ['c', 0, 0, 10.8, 150, 300], ['c', 0, 0, 10.8, 330, 480], ['p', -4.5, -3, -0.5, -5.2, 2, -2.5, 0.5, 0, -2.5, 1.5], ['l', 2, 6.8, 2.5, 3, 6.5, 2.5]],
	Exotic: [disc, (() => { const p = ['l']; for (let i = 0; i <= 30; i++) { const a = i * 0.42, r = 0.6 + i * 0.215; p.push(r * Math.cos(a), r * Math.sin(a)) } return p })()],
	/* (the Ultra worlds plan, Part 9) a Wasteland: a world cracked across, with the Riftborn's dark marks on it */
	Wasteland: [disc, ['l', -8.6, -3.5, -4.5, -1.5, -5.5, 1.5, -1, 2.5, -2, 5.5, 2, 9], ['l', -4.5, -1.5, -0.5, -4.5, 3.5, -3.5, 5.5, -7.5], ['l', -1, 2.5, 3.5, 1.5], ['C', 5.2, 3.6, 1.5], ['C', -5.2, 5.2, 0.9]],
	Gas: [disc, ['l', -7.7, -5.5, 7.7, -5.5], ['l', -9.3, -2, 9.3, -2], ['l', -9, 3, -1.3, 3], ['l', 6.3, 3, 9, 3], ['l', -7, 6.4, 7, 6.4], ['e', 2.5, 3, 3.6, 1.8]],
	rings: [['e', 0, 0, 11.8, 4.8, -22], ['e', 0, 0, 7.2, 2.2, -22]],
	/* stars (galaxy.js evolve's kinds) */
	star: [['C', 0, 0, 5], ...spokes(8, 7.2, 10.8)],
	giant: [['C', 0, 0, 9], ...spokes(16, 10, 11.8), ['c', 0, 0, 6, 190, 260]],
	dwarf: [['C', 0, 0, 2.6], ...spokes(4, 4, 11.5), ...spokes(4, 4, 6, Math.PI / 4)],
	neutron: [['C', 0, 0, 3], ['l', 0.5, -4.6, 2, -11.8], ['l', 3.3, -3.3, 8.2, -8.7], ['l', -0.5, 4.6, -2, 11.8], ['l', -3.3, 3.3, -8.2, 8.7], ['c', 0, 0, 6.4, 0, 90], ['c', 0, 0, 6.4, 180, 270]],
	wolfrayet: [['C', 0, 0, 3.4], ...turn(5, a => { const p = ['l']; for (let i = 0; i <= 8; i++) p.push(...at(4.6 + i * 0.86, a + i * 0.17)); return p })],
	hole: [['c', 0, 0, 7.4], ['C', 0, 0, 4.4], ...[1, -1].flatMap(d => [['l', 7.4 * d, 0, 11.9 * d, 0], ['l', 7.2 * d, -1.9, 10.4 * d, -1.2], ['l', 7.2 * d, 1.9, 10.4 * d, 1.2]])],
	maw: [['c', 0, 0, 11.4], ...turn(9, a => ['l', ...at(11.4, a - 0.3), ...at(6.8, a), ...at(11.4, a + 0.3)]), ['C', 0, 0, 4]],
	/* wakes: as the view marks them (hud.js): two open arcs; a shaft going up from a ring */
	wake: [...[[5.5, 28], [10.5, 42]].flatMap(([r, g]) => [['c', 0, 0, r, g, 180 - g], ['c', 0, 0, r, 180 + g, 360 - g]]), ['c', 0, 0, 1.2]],
	/* a distress signal (distress.js): a point calling out on both sides */
	distress: [['C', 0, 0, 2.6], ...[6.4, 10.6].flatMap(r => [['c', 0, 0, r, -38, 38], ['c', 0, 0, r, 142, 218]])],
	highwake: [['e', 0, 7, 8, 3.6], ['l', 0, 7, 0, -11], ['l', -5, -6, 0, -11, 5, -6]]};
const DARK = 'rgba(8,14,26,0.72)', RAD = Math.PI / 180, FLAG = [['p', 6, -11.5, 12, -9, 6, -6.5], ['l', 6, -11.5, 6, -2.5]];   /* (yours: a pennant on it) */
function strokes(ctx, L, x, y, k) {
	for (const [t, ...v] of L) {
		ctx.beginPath(); const [a, b, c, d, e, f, g] = v;
		if (t == 'l' || t == 'p') { for (let i = 0; i < v.length; i += 2) i ? ctx.lineTo(x + v[i] * k, y + v[i + 1] * k) : ctx.moveTo(x + v[i] * k, y + v[i + 1] * k); if (t == 'p') ctx.closePath() }
		else if (t == 'c' || t == 'C') ctx.arc(x + a * k, y + b * k, c * k, d == null ? 0 : d * RAD, e == null ? 2 * Math.PI : e * RAD);
		else ctx.ellipse(x + a * k, y + b * k, c * k, d * k, (e || 0) * RAD, f == null ? 0 : f * RAD, g == null ? 2 * Math.PI : g * RAD);
		if (t == 'p' || t == 'C' || t == 'E') ctx.fill(); ctx.stroke();
	}
}
function draw(ctx, icon, x, y, col, o) {
	const k = (o && o.size || 24) / 24, L = ICONS[icon] || ICONS.unknown;
	ctx.save(); ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = 1.2; ctx.strokeStyle = col; ctx.fillStyle = DARK; strokes(ctx, L, x, y, k); if (o && o.mine) strokes(ctx, FLAG, x, y, k); ctx.restore();
}
/* ---------- the groups' colours: names of the HUD's own. Amber warns of a fight; red stays the hostile's ---------- */
const GROUPS = {structure: 'cyan', event: 'amber', body: 'text', trace: 'muted', site: 'purple', yours: 'green'};
const color = (C, g) => C[GROUPS[g]] || C.text;

/* ---------- what a target is ---------- */
const PORT = {trefoil: 'Small outpost', bloom: 'Colony port', lantern: 'System port', geode: 'Asteroid port', halo: 'Capital port', anchorage: 'Precursor anchorage'},
	SURFACE = {camp: 'Mining camp', outpost: 'Surface outpost', settlement: 'Settlement', starport: 'Surface starport', field: 'Heavy landing field', base: 'Forward base'},
	SITE = {field: ['ruins', 'Ruin field'], precursor: ['precursor', 'Precursor site'], outlier: ['waystation', 'Waystation ruin'], hulk: ['hulk', 'Hulk'], wreck: ['crash', 'Wreck']},
	WORLD = {Barren: 'Barren world', Desert: 'Desert world', Ocean: 'Ocean world', Tundra: 'Tundra world', Terra: 'Terran world', Forest: 'Forest world', EarthLike: 'Earth-like world', Exotic: 'Exotic world', Gas: 'Gas giant', Wasteland: 'Wasteland world'},
	STAR = {'star': ['star', 'Main-sequence star'], 'giant': ['giant', 'Giant star'], 'white dwarf': ['dwarf', 'White dwarf'], 'neutron star': ['neutron', 'Neutron star'], 'wolf-rayet': ['wolfrayet', 'Wolf-Rayet star'], 'black hole': ['hole', 'Black hole']};
/* a station's class: the scene's (scene.js STATION: an anchorage has a shape of its own), else the port's */
const classOf = (st, port) => st && PORT[st.cls] ? st.cls : port && PORT[port.cls] ? port.cls : 'trefoil';
function about(x, o) {
	o = o || {}; const mine = q => !!(q && o.mine && o.mine(q)), is = (icon, group, ...words) => ({icon, group, mine: group == 'yours', words});
	switch (x.kind) {
	case 'wake': return is('wake', 'trace', 'Low wake');
	case 'highwake': return is('highwake', 'trace', 'High wake');
	case 'carrier': return x.guest ? is('carrier', 'structure', 'The wing\'s fleet carrier') : is('carrier', 'yours', 'Your fleet carrier');   /* (a wing's host's, as its guests see it) */
	case 'port': { const q = x.sp && x.sp.q || {}, m = mine(q); return is(SURFACE[q.kind] ? q.kind : 'outpost', m ? 'yours' : 'structure', ...(m ? ['Your colony'] : []), SURFACE[q.kind] || 'Surface port') }
	case 'groundsite': { const S = SITE[x.g && x.g.x && x.g.x.kind] || ['ruins', 'Ground site']; return is(S[0], 'site', S[1]) }
	case 'wreck': return is('wreck', 'site', 'Wreck');
	case 'riftwing': return is('encounter', 'event', 'Riftborn wing');   /* (echoes.js) */
	case 'rivalwing': return is('encounter', 'event', 'Rival ships');   /* (vaults.js) */
	case 'tidewing': return is('encounter', 'event', 'Riftborn at a woken anchorage');   /* (tide.js) */
	case 'lock': return is('precursor', 'structure', 'The Lock');
	case 'distress': return is('distress', 'event', 'Distress signal');
	case 'assault': return is('assault', 'event', 'Battle');
	case 'fight': { const z = x.W && x.W.f && x.W.f.size || x.size; return is(ICONS[z] && ['encounter', 'skirmish', 'battle'].includes(z) ? z : 'encounter', 'event') }   /* (its name says its size, and its line counts its ships) */
	case 'zone': return is('distress', 'structure');   /* (the prologue's testing zone: its name says it) */
	case 'ring': return is('rings', 'body', 'Rings');
	case 'planet': if (!(o.seen && o.seen(x.name))) return is('unknown', 'body', 'Planet', 'not charted');
		return is(WORLD[x.type] ? x.type : 'unknown', 'body', ...(x.parent ? ['Moon'] : []), WORLD[x.type] || 'Planet');
	case 'star': { const s = o.star || {}, S = STAR[x.companion ? (s.companion || {}).kind : x.bh ? 'black hole' : s.kind] || STAR.star; return x.bh && s.heart && !x.companion ? is('maw', 'body', 'Black hole') : is(S[0], 'body', S[1]) }
	}
	const p = o.port, m = mine(p); if (x.drydock) return is('drydock', m ? 'yours' : 'structure', ...(m ? ['Your colony'] : []), x.def && x.def.prec ? 'Precursor drydock' : 'Drydock');   /* (beside the port, and its owner's) */
	if (p && p.maw) return is('marshals', 'structure', 'Marshals’ anchorage');
	const c = classOf(x, p); return is(c, m ? 'yours' : 'structure', ...(m ? ['Your colony'] : []), PORT[c]);
}
/* ---------- the words, in the languages the game offers ---------- */
const CODES = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], LIST = {
	'Small outpost': ['Puesto pequeño', 'Posto pequeno', 'Petit avant-poste', 'Kleiner Außenposten', 'Малый аванпост', '小型前哨站', '小型前哨基地', '소형 전초기지'],
	'Colony port': ['Puerto colonial', 'Porto colonial', 'Port colonial', 'Koloniehafen', 'Колониальный порт', '殖民地港', '植民地港', '식민지 항구'],
	'System port': ['Puerto del sistema', 'Porto do sistema', 'Port du système', 'Systemhafen', 'Порт системы', '星系港', '星系港', '성계 항구'],
	'Asteroid port': ['Puerto en asteroide', 'Porto em asteroide', 'Port d’astéroïde', 'Asteroidenhafen', 'Порт в астероиде', '小行星港', '小惑星港', '소행성 항구'],
	'Capital port': ['Puerto capital', 'Porto capital', 'Port capital', 'Hauptstadthafen', 'Столичный порт', '首府港', '首都港', '수도 항구'],
	'Precursor anchorage': ['Fondeadero precursor', 'Ancoradouro precursor', 'Mouillage des Précurseurs', 'Ankerplatz der Vorläufer', 'Якорная стоянка Предтеч', '先驱者锚地', '先駆者の停泊地', '선구자 정박지'],
	'Marshals’ anchorage': ['Fondeadero de los alguaciles', 'Ancoradouro dos xerifes', 'Mouillage des marshals', 'Ankerplatz der Marshals', 'Стоянка маршалов', '执法官锚地', 'マーシャルの停泊地', '보안관 정박지'],
	'Drydock': ['Dique seco', 'Doca seca', 'Cale sèche', 'Trockendock', 'Сухой док', '干船坞', '乾ドック', '드라이독'],
	'Precursor drydock': ['Dique seco precursor', 'Doca seca precursora', 'Cale sèche des Précurseurs', 'Trockendock der Vorläufer', 'Сухой док Предтеч', '先驱者干船坞', '先駆者の乾ドック', '선구자 드라이독'],
	'Mining camp': ['Campamento minero', 'Acampamento de mineração', 'Camp minier', 'Bergbaulager', 'Шахтёрский лагерь', '采矿营地', '採掘キャンプ', '채굴 캠프'],
	'Surface outpost': ['Puesto de superficie', 'Posto de superfície', 'Avant-poste au sol', 'Oberflächenposten', 'Наземный аванпост', '地表前哨站', '地上前哨基地', '지상 전초기지'],
	'Settlement': ['Asentamiento', 'Assentamento', 'Colonie', 'Siedlung', 'Поселение', '定居点', '居住地', '정착지'],
	'Surface starport': ['Puerto estelar de superficie', 'Espaçoporto de superfície', 'Port stellaire au sol', 'Raumhafen am Boden', 'Наземный космопорт', '地表星港', '地上宇宙港', '지상 우주항'],
	'Heavy landing field': ['Campo de aterrizaje pesado', 'Campo de pouso pesado', 'Aire d’atterrissage lourd', 'Schwerlastlandefeld', 'Поле для тяжёлых кораблей', '重型着陆场', '大型着陸場', '대형 착륙장'],
	'Forward base': ['Base avanzada', 'Base avançada', 'Base avancée', 'Vorgeschobene Basis', 'Передовая база', '前进基地', '前進基地', '전진 기지'],
	'Your colony': ['Tu colonia', 'Sua colônia', 'Votre colonie', 'Deine Kolonie', 'Ваша колония', '你的殖民地', 'あなたの植民地', '내 식민지'],
	'Ruin field': ['Campo de ruinas', 'Campo de ruínas', 'Champ de ruines', 'Ruinenfeld', 'Поле руин', '遗迹群', '遺跡群', '유적지'],
	'Precursor site': ['Emplazamiento precursor', 'Local precursor', 'Site des Précurseurs', 'Stätte der Vorläufer', 'Объект Предтеч', '先驱者遗址', '先駆者の遺跡', '선구자 유적'],
	'Waystation ruin': ['Ruina de una estación de paso', 'Ruína de um posto de passagem', 'Ruine d’un relais', 'Ruine einer Zwischenstation', 'Руины перевалочной станции', '驿站遗迹', '中継所の遺跡', '중계소 유적'],
	'Hulk': ['Casco abandonado', 'Casco abandonado', 'Carcasse', 'Schiffsrumpf', 'Остов', '废弃船体', '廃船', '폐선'],
	'Riftborn wing': ['Ala Riftborn', 'Ala Riftborn', 'Escadrille Riftborn', 'Riftborn-Staffel', 'Звено Riftborn', 'Riftborn 编队', 'Riftborn 編隊', 'Riftborn 편대'],
	'Rival ships': ['Naves rivales', 'Naves rivais', 'Vaisseaux rivaux', 'Rivalisierende Schiffe', 'Корабли соперников', '敌对竞争者舰船', '競争相手の船', '경쟁자 함선'],
	'Distress signal': ['Señal de socorro', 'Sinal de socorro', 'Signal de détresse', 'Notsignal', 'Сигнал бедствия', '求救信号', '救難信号', '조난 신호'],
	'not charted': ['sin cartografiar', 'não cartografado', 'non cartographiée', 'nicht kartiert', 'не картографирована', '未测绘', '未探査', '미탐사'],
	'Moon': ['Luna', 'Lua', 'Lune', 'Mond', 'Луна', '卫星', '衛星', '위성'],
	'Barren world': ['Mundo yermo', 'Mundo estéril', 'Monde stérile', 'Karge Welt', 'Бесплодный мир', '荒芜世界', '不毛の星', '불모 세계'],
	'Desert world': ['Mundo desértico', 'Mundo desértico', 'Monde désertique', 'Wüstenwelt', 'Пустынный мир', '沙漠世界', '砂漠の星', '사막 세계'],
	'Ocean world': ['Mundo oceánico', 'Mundo oceânico', 'Monde océanique', 'Ozeanwelt', 'Океанический мир', '海洋世界', '海の星', '바다 세계'],
	'Tundra world': ['Mundo de tundra', 'Mundo de tundra', 'Monde de toundra', 'Tundrawelt', 'Мир тундры', '苔原世界', 'ツンドラの星', '툰드라 세계'],
	'Terran world': ['Mundo terrano', 'Mundo terrano', 'Monde terran', 'Terranische Welt', 'Терранский мир', '类地世界', '地球型の星', '지구형 세계'],
	'Forest world': ['Mundo boscoso', 'Mundo florestal', 'Monde forestier', 'Waldwelt', 'Лесной мир', '森林世界', '森の星', '숲 세계'],
	'Earth-like world': ['Mundo gemelo de la Tierra', 'Mundo gêmeo da Terra', 'Monde jumeau de la Terre', 'Erdgleiche Welt', 'Двойник Земли', '孪生地球', '第二の地球', '쌍둥이 지구'],
	'Exotic world': ['Mundo exótico', 'Mundo exótico', 'Monde exotique', 'Exotische Welt', 'Экзотический мир', '奇异世界', '異質な星', '이색 세계'],
	'Wasteland world': ['Mundo devastado', 'Mundo devastado', 'Monde dévasté', 'Ödwelt', 'Опустошённый мир', '废土世界', '荒廃した星', '황무지 세계'],
	'Gas giant': ['Gigante gaseoso', 'Gigante gasoso', 'Géante gazeuse', 'Gasriese', 'Газовый гигант', '气态巨行星', '巨大ガス惑星', '가스 행성'],
	'Main-sequence star': ['Estrella de secuencia principal', 'Estrela da sequência principal', 'Étoile de la séquence principale', 'Hauptreihenstern', 'Звезда главной последовательности', '主序星', '主系列星', '주계열성'],
	'Giant star': ['Estrella gigante', 'Estrela gigante', 'Étoile géante', 'Riesenstern', 'Звезда-гигант', '巨星', '巨星', '거성'],
	'White dwarf': ['Enana blanca', 'Anã branca', 'Naine blanche', 'Weißer Zwerg', 'Белый карлик', '白矮星', '白色矮星', '백색왜성'],
	'Neutron star': ['Estrella de neutrones', 'Estrela de nêutrons', 'Étoile à neutrons', 'Neutronenstern', 'Нейтронная звезда', '中子星', '中性子星', '중성자별'],
	'Wolf-Rayet star': ['Estrella Wolf-Rayet', 'Estrela Wolf-Rayet', 'Étoile Wolf-Rayet', 'Wolf-Rayet-Stern', 'Звезда Вольфа — Райе', '沃尔夫-拉叶星', 'ウォルフ・ライエ星', '볼프-레이에별']};
const WORDS = Object.fromEntries(Object.entries(LIST).map(([en, l]) => [en, Object.fromEntries(CODES.map((c, i) => [c, l[i]]))]));
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftNavIcons = {about, draw, color, ICONS, GROUPS, PORT, SURFACE, SITE, WORLD, STAR, WORDS};
if (typeof module != 'undefined') module.exports = RiftNavIcons; else root.RiftNavIcons = RiftNavIcons;
})(typeof window != 'undefined' ? window : globalThis);
