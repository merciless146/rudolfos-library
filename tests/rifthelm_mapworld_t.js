/* Rifthelm's worlds drawn from maps (docs/plan-rifthelm-ultra-worlds.md, Parts 4 and 5), in node: which worlds have a map, which
   map (mapworld.js choose), the colours of a place (ground), and the map made ready for the graphics card (prepare).
   (What is drawn: rifthelm_mapworld_browser_t.js.)
     node tests/rifthelm_mapworld_t.js */
'use strict';
const path = require('path'), fs = require('fs'), WWW = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const G = require(WWW + '/galaxy.js'), W = require(WWW + '/mapworld.js'), RM = require(WWW + '/worldmaps.js');
const L = RM.unpack(JSON.parse(fs.readFileSync(path.join(__dirname, '../apps/rudolf-rifthelm-maps/www/list.json'), 'utf8')));
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const all = []; for (const s0 of G.sampleGalaxy(16000, 99)) for (const s of [s0, G.riftOf(s0)]) for (const p of G.system(s).planets) { all.push({s, p, id: G.worldId({id: s.id + (p.host ? ':B' : '')}, p)}); for (const m of p.moons || []) all.push({s, p: m, moon: true}) }
const has = all.filter(w => W.setOf(w.p)), pick = w => W.choose(w.p, w.id, L, G.hashStr, w.s.age), got = has.map(pick);
/* ---------- which worlds ---------- */
ok(`1. every living world and every one with traces of life has a map (${has.length} worlds of 32,000 systems), Earth-like ones from their own set, and the lifeless ones with water near Earth's conditions`, has.length > 2000 && all.every(({p, moon}) => { const s = W.setOf(p); return moon || !p.water || p.gas ? s === null : s === (p.alive ? p.type == 'EarthLike' ? 'earthlike' : 'living' : p.life ? 'traces' : p.esi >= 0.7 ? 'habitable' : null) }));
const wastes = has.filter(w => w.p.type == 'Wasteland');
ok('2. moons, gas giants and dry worlds have none; every Wasteland has one, of the `habitable` set', all.filter(w => w.moon || w.p.gas || !w.p.water).every(w => !W.setOf(w.p)) && wastes.length > 300 && wastes.length == all.filter(w => w.p.type == 'Wasteland').length && wastes.every(w => W.setOf(w.p) == 'habitable'), wastes.length);
/* ---------- which map ---------- */
ok('3. a world gets a map of its set, one made for a locked world if it is locked and never otherwise', got.every((g, i) => g && g.m.set == W.setOf(has[i].p) && !!g.m.locked == !!has[i].p.locked));
ok('4. the same world always gets the same map, turn and mirroring', has.slice(0, 400).every((w, i) => JSON.stringify(pick(w)) == JSON.stringify(got[i])));
{ const used = {}; for (const g of got) (used[g.m.set] = used[g.m.set] || new Map()).set(g.id, (used[g.m.set].get(g.id) || 0) + 1);
	const n = Object.fromEntries(Object.entries(used).map(([k, v]) => [k, v.size]));
	ok(`5. the maps are well used: of 512 for living worlds ${n.living}, of 512 for traces ${n.traces}, even in this sample`, n.living > 330 && n.traces > 330, n);
	const by = {}; let pairs = 0, same = 0; got.forEach((g, i) => { for (const o of by[g.id] || []) { pairs++; if (o.turn == g.turn && o.east == g.east && o.north == g.north) same++ } (by[g.id] = by[g.id] || []).push(g) });
	ok(`6. two worlds on one map are turned or mirrored otherwise (${pairs} pairs, ${same} alike)`, pairs > 1000 && same / pairs < 0.002) }
{ const off = has.map((w, i) => Math.abs(1 - got[i].m.high - w.p.sea)), r = has.map(w => { const a = L[W.setOf(w.p)].filter(m => !!m.locked == !!w.p.locked); return a.reduce((t, m) => t + Math.abs(1 - m.high - w.p.sea), 0) / a.length }), av = a => a.reduce((x, y) => x + y, 0) / a.length;
	ok(`7. the map suits the sea: its low ground is nearer the world's own share of sea (${av(off).toFixed(3)} off) than a map drawn at random (${av(r).toFixed(3)})`, av(off) < av(r) * 0.75, [av(off), av(r)]);
	const v = b => av(has.map((w, i) => [w, got[i]]).filter(([w]) => (w.p.sand == 'black') == b).map(([, g]) => g.m.volcanic));
	ok(`8. a world of black sand gets more volcanic maps (${v(true).toFixed(2)} against ${v(false).toFixed(2)})`, v(true) > v(false) * 1.5) }
/* ---------- the colours of a place ---------- */
const at = (p, o) => W.ground(Object.assign({h: 0.6, sea: 0.5, ang: 5, near: 0.7}, o), W.look(Object.assign({sea: 0.6, ice: 70, sand: 'tan', flora: 'green', floraCol: 'green', type: 'Terra'}, p))), hue = c => c.indexOf(Math.max(...c));
ok('9. under the sea\'s level it is sea, blue, and lighter over the shallows; above it land', at({}, {h: 0.3}).land == 0 && hue(at({}, {h: 0.3}).col) == 2 && at({}, {h: 0.485}).col[1] > at({}, {h: 0.2}).col[1] * 1.8 && at({}, {}).land == 1);
ok('10. ice at the poles, on land and sea, and on high ground nearer the equator; none low at the equator', at({}, {ang: 85}).ice > 0.95 && at({}, {ang: 85, h: 0.2}).ice > 0.95 && at({}, {ang: 45, h: 0.98}).ice > 0.9 && at({}, {ang: 45}).ice < 0.05 && at({}, {}).ice == 0);
ok('11. a world too warm for ice has none at its poles; one all ice is white at its equator', at({ice: 90}, {ang: 88}).ice < 0.05 && at({ice: 0}, {ang: 0}).ice > 0.4 && at({ice: 0}, {ang: 6}).ice > 0.95, [at({ice: 90}, {ang: 88}).ice, at({ice: 0}, {ang: 0}).ice, at({ice: 0}, {ang: 6}).ice]);
ok('12. plants where it rains and is low, in the world\'s own colour: green, or an alien violet, crimson, teal or near-black', hue(at({}, {}).col) == 1 && hue(at({floraCol: 'violet'}, {}).col) == 2 && hue(at({floraCol: 'crimson'}, {}).col) == 0 && at({floraCol: 'teal'}, {}).col[0] < 0.15 && Math.max(...at({floraCol: 'black'}, {}).col) < 0.12);
{ const dry = {ang: 26, near: 0.1}, sand = c => c[0] > c[1] && c[1] > c[2];
	ok('13. desert in the dry belt far from the sea: tan sand, or black', sand(at({}, dry).col) && at({}, dry).col[0] > 0.5 && Math.max(...at({sand: 'black'}, dry).col) < 0.25, [at({}, dry).col, at({sand: 'black'}, dry).col]);
	ok('14. sparse plants with only traces of life, none on a world without any', at({floraThin: true}, {near: 0.4}).col[0] > at({}, {near: 0.4}).col[0] + 0.05 && sand(at({flora: null, floraCol: null}, {}).col)) }
{ const p = {locked: true, ice: 120, type: 'Forest'};
	ok('15. a locked world, by the way from under its star: dry under it, green in the band towards the night, ice on the night side', hue(at(p, {ang: 5, near: 0.3}).col) == 0 && hue(at(p, {ang: 80}).col) == 1 && at(p, {ang: 150}).ice > 0.95 && at(p, {ang: 150, h: 0.2}).ice > 0.95) }
ok('16. towns stand low, by the sea and in mild country: none on the sea, on ice or on high mountains; an ocean world\'s ice will do', at({}, {}).suit > 0.6 && at({}, {near: 0.05}).suit < at({}, {}).suit * 0.6 && at({}, {h: 0.3}).suit == 0 && at({}, {h: 0.95}).suit == 0 && at({}, {ang: 85}).suit == 0 && at({type: 'Ocean'}, {ang: 85, h: 0.2}).suit > 0.95);
/* ---------- what the shader says is what this says ---------- */
{ const js = W.ground.toString(), gl = W.GLSL.decl, nums = s => (s.match(/\d+\.\d+/g) || []).map(Number), a = new Set(nums(gl)), miss = nums(js).filter(x => !a.has(x) && x != 0.5);
	ok('17. every number of the colours is in the shader\'s own too', nums(js).length > 40 && !miss.length, miss);
	const ren = fs.readFileSync(WWW + '/render.js', 'utf8'), play = fs.readFileSync(WWW + '/play.js', 'utf8'), html = fs.readFileSync(WWW + '/index.html', 'utf8');
	ok('18. at Ultra, and at High from the half-size map, never at Low or in low-power mode; the page has the reader and this before the drawing; Flashpoint\'s page neither', /const mapsOn = ultraOn\(\) \|\| game\.settings\.graphics\.quality != 'low' && !lowPower\(\) && R\.kind == 'webgl';/.test(play) && /const mapOf = \(b, near\) => mapsOn && !game\.noMaps && b\.src \? WMAPS\.of\(b, near, ultraOn\(\)\)/.test(play) && html.indexOf('"worldmaps.js"') < html.indexOf('"mapworld.js"') && html.indexOf('"mapworld.js"') < html.indexOf('"render.js"') && !/mapworld/.test(fs.readFileSync(WWW + '/flashpoint/index.html', 'utf8')) && /window\.RiftMapWorld \|\| null/.test(ren)) }
/* ---------- the air's glow ---------- */
{ const g = (air, bars) => W.airGlow({air, bars});
	ok('19. the air\'s glow by what it is made of, stronger the more there is; none for a gas giant or no air', hue(g('nitrogen-oxygen', 1)) == 2 && hue(g('methane', 1)) == 0 && g('sulphur', 1)[2] < 0.6 && g('nitrogen', 10)[3] > g('nitrogen', 0.1)[3] && W.airGlow({air: 'hydrogen', gas: true, bars: 3}) === null && W.airGlow({air: null}) === null) }
/* ---------- the map made ready ---------- */
(async () => {
	const w = 256, h = 128, px = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const lo = (x + 0.5) / w * 2 * Math.PI - Math.PI, la = Math.PI / 2 - (y + 0.5) / h * Math.PI; px[y * w + x] = Math.round(128 + 90 * Math.cos(la) * Math.cos(lo) + 20 * Math.sin(la)) }   /* (one great swell about longitude 0, higher to the north) */
	let rests = 0; const t = await W.prepare(px, w, h, 0.6, () => { rests++ }), m = t.mips[0], q = (x, y, k) => m[(y * w + x) * 4 + k];
	let sea = 0, tot = 0; for (let y = 0; y < h; y++) { const a = Math.sin((y + 0.5) / h * Math.PI); for (let x = 0; x < w; x++) { tot += a; if (q(x, y, 0) < t.sea) sea += a } }
	ok(`20. the sea stands where the world's own share of the globe is under it (${(sea / tot).toFixed(3)} for 0.6)`, Math.abs(sea / tot - 0.6) < 0.005);
	ok('21. slopes: up towards the swell from either side, up to the north, and as steep as they are', q(64, 64, 1) > 0.3 && q(192, 64, 1) < -0.3 && Math.abs(q(64, 64, 1) - 90 / 255) < 0.02 && Math.abs(q(64, 64, 2) - 20 / 255) < 0.02 && Math.abs(q(0, 64, 1)) < 0.03, [q(64, 64, 1), q(192, 64, 1), q(64, 64, 2), q(0, 64, 1)]);
	ok('22. near the sea: little in the middle of the land, much out at sea', q(128, 60, 3) < 0.05 && q(2, 64, 3) > 0.95, [q(128, 60, 3), q(2, 64, 3)]);
	ok('23. each size half the one before, down to one point, the mean kept; a pole is one height', t.mips.length == 9 && t.mips[8].length == 4 && t.mips[1].length == 128 * 64 * 4 && Math.abs(t.mips[8][0] - 128 / 255) < 0.02 && new Set(Array.from({length: w}, (_, x) => q(x, 0, 0))).size == 1, [t.mips.length, t.mips[8][0]]);
	ok('24. made in pieces, the game going on between them', rests > 10, rests);
	/* from afar */
	const lv = L.living[0].levels, look = p => W.look(Object.assign({sea: 0.6, ice: 70, sand: 'tan', flora: 'green', floraCol: 'green', type: 'Terra'}, p));
	const blue = W.average(look({sea: 0.97}), lv), dry = W.average(look({sea: 0.1, flora: null}), lv), white = W.average(look({ice: 0}), lv);
	ok('25. from afar a world has the colour of its surface: blue with sea, sandy without, white all in ice', hue(blue) == 2 && hue(dry) == 0 && Math.min(...white) > 0.6, [blue, dry, white]);
	/* what the game holds */
	const b = {name: 'X', src: has.find(w => w.p.alive).p}, up = new Set(); let loads = 0, here = true;
	const R = {setMap: n => { up.add(n); return true }, hasMap: n => up.has(n)}, mk = maps => W.keeper({maps, hash: G.hashStr, id: () => 'x', age: () => 5e9, renderer: () => R, alive: () => here}), wait = () => new Promise(r => setTimeout(r, 1200));
	let lists = 0; const K = mk({list: async () => { lists++; return L }, load: async () => { loads++; return {px, w, h} }}); const first = K.of(b, false); await new Promise(r => setTimeout(r, 5));
	const afar = K.of(b, false); await wait(); const l0 = loads, li0 = lists; K.of(b, true); await new Promise(r => setTimeout(r, 5)); K.of(b, true); K.of(b, true); await wait(); const near = K.of(b, true), then = K.of(b, false);
	ok('26. from afar nothing is read, not even the list (the game has the world\'s colours without it); near, the list and its map are read once and given, and its colour from afar is the map\'s from then on', first && first.pal === null && !first.map && afar.pal === null && !afar.map && l0 == 0 && li0 == 0 && lists == 1 && loads == 1 && near.map && near.map.tex == 'X' && near.map.sea > 0 && near.pal && then.pal && then.pal.length == 3, [l0, li0, lists, loads, near]);
	up.clear(); K.of(b, true); await wait(); ok('27. a map the graphics card let go is made again', loads == 2 && K.of(b, true).map);
	here = false; up.clear(); K.of(b, true); await wait(); ok('28. one whose world was left meanwhile is not kept', !up.size); here = true;
	const b2 = {name: 'Y', src: b.src}, N = mk({list: async () => null, load: async () => null}); N.of(b2, true); await wait(); { const n = N.of(b2, true); ok('29. without the maps there is no map and no colour of one, and no error', n && n.map === null && n.pal === null, n) }
	const b3 = {name: 'Z', src: b.src}; let tries = 0; const Q = mk({list: async () => L, load: async () => { tries++; return null }}); Q.of(b3, true); await new Promise(r => setTimeout(r, 5)); for (let i = 0; i < 4; i++) { Q.of(b3, true); await new Promise(r => setTimeout(r, 5)) } ok('30. a map that cannot be read is not asked for again and again', tries == 1 && !Q.of(b3, true).map, tries);
	/* ---------- Wastelands (Part 9 item 1) ---------- */
	const wl = p => W.look(Object.assign({type: 'Wasteland', water: true, air: 'nitrogen', bars: 1, sea: 0.5, ice: 90, sand: 'tan', flora: null, floraCol: null}, p)), wg = (p, o) => W.ground(Object.assign({h: 0.6, sea: 0.5, ang: 5, near: 0.7}, o), wl(p)).col, sat = c => (Math.max(...c) - Math.min(...c)) / Math.max(...c), warm = c => c[0] - c[2];
	ok('31. a Wasteland\'s sea is brownish grey beside brown land, brown beside black land or ice, never blue', W.wasteSea({sand: 'tan', ice: 90}) == 'grey' && W.wasteSea({sand: 'black', ice: 90}) == 'brown' && W.wasteSea({sand: 'tan', ice: 10}) == 'brown' && W.wasteSea({sand: 'tan', ice: 60, locked: true}) == 'brown' && W.wasteSea({sand: 'tan', ice: 60}) == 'grey' && [0.2, 0.45, 0.49].every(h => { const a = wg({}, {h}), b = wg({sand: 'black'}, {h}); return hue(a) == 0 && hue(b) == 0 && sat(a) < 0.25 && sat(b) > 0.5 && warm(b) > warm(a) }), [wg({}, {h: 0.2}), wg({sand: 'black'}, {h: 0.2})]);
	{ let mine = 0, other = 0, worst = -1, green = 0; for (const ang of [2, 20, 40, 60]) for (const h of [0.55, 0.7, 0.85, 0.97]) for (const near of [0.1, 0.8]) { const c = wg({}, {h, ang, near}), d = at({flora: null, floraCol: null, ice: 90}, {h, ang, near}).col; mine += sat(c); other += sat(d); worst = Math.max(worst, sat(c) - sat(d)); if (hue(c) == 1) green++ }
		ok('32. its land is drained of colour beside another lifeless world\'s, and nothing on it is green', mine < 0.75 * other && worst < 0.05 && !green, [mine / other, worst, green]) }
	{ const h = b => W.hazeOf({type: 'Wasteland', air: 'nitrogen', bars: b}), g = W.airGlow({type: 'Wasteland', air: 'nitrogen', bars: 1}), c = W.hazed([0, 0, 0], h(1)), d = W.hazed([0, 0, 0], h(20));
		ok('33. a thick, dusty haze over it, thicker with more air, its glow at the edge the same dust; none over other worlds', h(20)[3] > h(1)[3] && h(1)[3] > h(0.1)[3] && hue(h(1)) == 0 && hue(g.slice(0, 3)) == 0 && c[0] > 0.12 && d[0] > c[0] && W.look({type: 'Terra', sea: 0.5}).haze === undefined && W.hazed([0.1, 0.2, 0.3], null)[1] == 0.2, [h(1), c, d]) }
	{ const Li = require(WWW + '/lights.js'), M = [], w = 256, h = 128, N = w * h, map = s => { const px = new Uint8Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const lo = (x + 0.5) / w * 2 * Math.PI - Math.PI, la = Math.PI / 2 - (y + 0.5) / h * Math.PI, d = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; px[y * w + x] = 255 * (0.65 * Li.cNoise(d.map(v => v * 2), s) + 0.35 * Li.cNoise(d.map(v => v * 7), s + 1)) } return px };   /* (lands and seas of a noise: this test reads no picture files) */
		for (let i = 0; i < 12; i++) { const o = wastes[i], t = await W.prepare(map(i * 10), w, h, o.p.sea), H = Float32Array.from({length: N}, (_, k) => t.mips[0][k * 4]); M.push({t, a: W.marks(t, o.id, G.hashStr), again: W.marks(t, o.id, G.hashStr), other: W.marks(t, o.id + 'x', G.hashStr), H, s: o.p.sea}) }
		const hAt = (m, k) => m.H[Math.floor(Math.acos(k[2]) / Math.PI * h) * w + Math.floor((Math.atan2(k[1], k[0]) / (2 * Math.PI) + 0.5) * w) % w];
		ok('34. three to seven marks of the Riftborn\'s to a world (' + M.map(m => m.a.length).join(' ') + '), each 1.5 to 2.5 hundredths of its width across, the same each time, others on another world', M.every(m => m.a.length >= 3 && m.a.length <= 7 && m.a.every(k => k[3] >= 0.015 && k[3] <= 0.025 && Math.abs(Math.hypot(k[0], k[1], k[2]) - 1) < 1e-6) && JSON.stringify(m.a) == JSON.stringify(m.again) && JSON.stringify(m.a) != JSON.stringify(m.other)) && new Set(M.map(m => m.a.length)).size > 1);
		ok('35. all on land, most on its high ground and some lower, none beside another', M.every(m => { const top = W.levelOf(m.H, w, h, m.s + (1 - m.s) * 0.69), up = m.a.filter(k => hAt(m, k) > top).length; return m.a.every(k => hAt(m, k) > m.t.sea) && up > m.a.length / 2 && up < m.a.length && m.a.every((k, i) => m.a.every((q, j) => i == j || Math.hypot(k[0] - q[0], k[1] - q[1], k[2] - q[2]) > 0.07)) }), M.map(m => m.a.map(k => +(hAt(m, k) - m.t.sea).toFixed(2)))) }
	{ const C = require(WWW + '/clouds.js'), p = {type: 'Wasteland', water: true, air: 'nitrogen', bars: 30, Ts: 300}, a = C.params(p, 5, 9), b = C.params(Object.assign({}, p, {type: 'Ocean'}), 5, 9);
		ok('36. its clouds are soiled, and never hide it whole, however heavy its air', a.cover == C.CLOUD.waste && b.cover == 1 && a.col[2] < a.col[0] && b.col[2] == b.col[0], [a, b]) }
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
