/* Rifthelm's city lights (0.9.2), the model: which worlds show them, how thick by the system's people, and where
   on a world they can stand (land, never sea or ice).
     node tests/rifthelm_lights_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Li = require(path.join(W, 'lights.js')), Me = require(path.join(W, 'meshes.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const alive = {name: 'A', alive: true}, life = {name: 'B', life: true}, hz = {name: 'C', inHZ: true}, esi = {name: 'D', esi: 0.7}, barren = {name: 'E', esi: 0.2}, gas = {name: 'G', gas: true, inHZ: true};

ok('1. the level runs from nothing under about 3,000 people to all of it at 3 billion, by the logarithm', Li.level(0) == 0 && Li.level(3000) == 0 && Li.level(3.2e9) == 1 && Li.level(1e12) == 1 && Math.abs(Li.level(3.16e6) - 0.5) < 0.01, [Li.level(3000), Li.level(3.16e6), Li.level(3.2e9)]);
ok('2. more people, more lights', [1e4, 1e5, 1e6, 1e7, 1e8, 1e9].every((p, i, a) => !i || Li.density(alive, p) > Li.density(alive, a[i - 1])));
ok('3. nobody in the system: no lights, even on a living world', Li.density(alive, 0) == 0 && Li.density(alive, 500) == 0);
ok('4. the kinds as the population formula sorts them: living, traces of life, otherwise habitable (the zone, or a good ESI)', Li.kindOf(alive) == 'alive' && Li.kindOf(life) == 'life' && Li.kindOf(hz) == 'habitable' && Li.kindOf(esi) == 'habitable' && Li.kindOf(barren) == null && Li.kindOf(gas) == null);
ok('5. a living world shows the most, traces of life less, another habitable one less still', Li.density(alive, 1e9) > Li.density(life, 1e9) && Li.density(life, 1e9) > Li.density(hz, 1e9) && Li.density(hz, 1e9) > 0, [Li.density(alive, 1e9), Li.density(life, 1e9), Li.density(hz, 1e9)]);
ok('6. barren worlds and gas giants show none, however many people', Li.density(barren, 3e9) == 0 && Li.density(gas, 3e9) == 0);
ok('7. a colony\'s own world is settled whatever its kind (never a gas giant); the other barren worlds stay dark', Li.density(barren, 1e7, 'E') > 0 && Li.density(barren, 1e7, 'A') == 0 && Li.density(gas, 1e7, 'G') == 0 && Li.density(alive, 1e7, 'A') == Li.density(alive, 1e7));
/* where: the mesh's land marks */
const land = Me.planetLand('EarthLike', 5), col = Me.planetColour('EarthLike', 5), r = (() => { let s = 9; return () => (s = (s * 16807) % 2147483647) / 2147483647 })();
let sea = 0, dry = 0, bad = 0, ice = 0;
for (let k = 0; k < 4000; k++) { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z), v = [q * Math.cos(a), q * Math.sin(a), z], l = land(v), c = col(v);
	if (Math.abs(z) > 0.86) { ice++; if (l) bad++; continue }
	if (l) { dry++; if (c[2] > c[1] * 1.15) bad++ } else { sea++; if (c[1] > c[2]) bad++ } }
ok('8. a living world: land where the colour is land, none on the seas or the ice caps', sea > 400 && dry > 400 && ice > 100 && bad == 0, {sea, dry, ice, bad});
ok('9. a desert world is land all over; a gas giant has none', Me.planetLand('Desert', 3)([0, 0, 1]) == 1 && Me.planetLand('Desert', 3)([1, 0, 0]) == 1 && Me.planetLand('Gas', 3)([1, 0, 0]) == 0);
const oc = Me.planetLand('Ocean', 11);
ok('9b. an ocean world has no land: its cities stand on the ice caps, nowhere else', oc([0, 0, 1]) == 1 && oc([0, 0.3, -0.954]) == 1 && [[1, 0, 0], [0, 1, 0], [0.6, 0.6, 0.53], [0.7, -0.5, -0.5]].every(v => oc(v) == 0));
const m = Me.planet({type: 'Ocean', seed: 11}, 'low'), n = m.p.length / 3;
let marks = 0, noSkin = true; for (let i = 0; i < n; i++) { if (!(m.t[i * 2] <= -1 && m.t[i * 2] > -2)) noSkin = false; if (m.t[i * 2 + 1] == 1) marks++ }   /* (Part 8: -1 to -1.99, how good a place it is; under 0 is still no skin) */
ok('10. a planet\'s mesh carries the marks (and still no skin)', m.t.length == n * 2 && noSkin && marks > 0 && marks < n, {n, marks});
/* ---------- docs/plan-rifthelm-ultra-worlds.md, Part 8 (items 1, 2, 4, 6, 7): towns, colours, a locked world's band ---------- */
const fs = require('fs'), G = require(path.join(W, 'galaxy.js')), REN = fs.readFileSync(path.join(W, 'render.js'), 'utf8'), PLAY = fs.readFileSync(path.join(W, 'play.js'), 'utf8');
const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }, pts = (k, seed) => { const r2 = rnd(seed), o = []; for (let i = 0; i < k; i++) { const z = r2() * 2 - 1, a = r2() * 6.283, q = Math.sqrt(1 - z * z); o.push([q * Math.cos(a), q * Math.sin(a), z]) } return o };
/* item 1: how many stays as it is */
const want = (kind, pop) => Math.round(Math.max(0, Math.min(1, (Math.log10(Math.max(1, pop)) - 3.5) / 6)) * kind * 1000) / 1000;
ok('11. how thick a world\'s lights are for a head count is unchanged: the same numbers as before for each kind of world', [3e3, 5e4, 2e6, 4e8, 3.2e9, 1e11].every(p2 => Li.density(alive, p2) == want(1, p2) && Li.density(life, p2) == want(0.8, p2) && Li.density(hz, p2) == want(0.6, p2) && Li.density(barren, p2, 'E') == want(0.6, p2)) && JSON.stringify(Li.LIGHTS) == '{"lo":3.5,"hi":9.5,"kinds":{"alive":1,"life":0.8,"habitable":0.6},"colony":0.6}');
/* and as much light as before, for the same thickness: the towns' share of lamps lit against the old patches' */
const P8 = pts(12000, 3), oldShare = (v, d, sd) => Math.max(0, Math.min(1, (Li.cNoise(v.map(x => x * 3), sd) * 0.6 + Li.cNoise(v.map(x => x * 9), sd + 1) * 0.4 - (0.72 - 0.42 * d)) * 5)) * (0.35 + 0.65 * d);
const amount = [0.12, 0.3, 0.5, 0.8, 1].map(d => { let a = 0, b = 0; for (const v of P8) { a += Li.towns(v, d, 77).share; b += oldShare(v, d, 77) } return [d, a / P8.length, b / P8.length] });
ok('12. gathered into towns, a world shows about as many lamps as it did (within a quarter, at every thickness), and more with more people', amount.every(([d, a, b]) => a > b * 0.75 && a < b * 1.3) && amount.every((x, i) => !i || x[1] > amount[i - 1][1]), amount);
/* item 2: towns */
const t1 = P8.slice(0, 3000).map(v => Li.towns(v, 0.6, 1234)), t2 = P8.slice(0, 3000).map(v => Li.towns(v, 0.6, 1234)), t3 = P8.slice(0, 3000).map(v => Li.towns(v, 0.6, 1235));
ok('13. the same world always has the same towns; another world has others', JSON.stringify(t1) == JSON.stringify(t2) && JSON.stringify(t1) != JSON.stringify(t3) && t1.some(t => t.share > 0) && t1.some(t => t.share == 0));
/* the patches on a stretch of the world, counted: a few great, many small */
const sizes = (d, seed) => { const NX = 520, NY = 300, st = 0.004, g = new Uint8Array(NX * NY); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const lat = (y - NY / 2) * st, lon = x * st, c = Math.cos(lat); if (Li.towns([c * Math.cos(lon), c * Math.sin(lon), Math.sin(lat)], d, seed).share > 0) g[y * NX + x] = 1 }
	const out = []; for (let i = 0; i < g.length; i++) { if (g[i] != 1) continue; let n2 = 0; const st2 = [i]; g[i] = 2; while (st2.length) { const k = st2.pop(); n2++; const x = k % NX, y = (k - x) / NX; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= NX || Y >= NY) continue; const j = Y * NX + X; if (g[j] == 1) { g[j] = 2; st2.push(j) } } } out.push(n2) } return out.sort((a, b) => b - a) };
const sz = sizes(0.4, 77), small = sz.filter(a => a < 40).length, great = sz.filter(a => a > 600).length, med = sz[Math.floor(sz.length / 2)], szFew = sizes(0.15, 77);
ok('14. towns of many sizes: a few great cities, many small towns (a stretch of a half-settled world: the largest many times the usual one)', sz.length > 40 && great >= 1 && great <= 12 && small > great * 5 && sz[0] > med * 30, {towns: sz.length, great, small, largest: sz[0], median: med});
ok('15. with few people: fewer towns, and smaller', szFew.length > 3 && szFew.reduce((a, b) => a + b, 0) < sz.reduce((a, b) => a + b, 0) * 0.5 && szFew[0] < sz[0], {few: szFew.length, largest: szFew[0]});
/* where they stand */
const E5 = Me.planetSettle('EarthLike', 5), L5 = Me.planetLand('EarthLike', 5);
let onSea = 0, onIce = 0, peak = 0, coast = [0, 0], up = [0, 0], mild = [0, 0], cold = [0, 0], range = true;
for (const v of pts(20000, 11)) { const s2 = E5(v), l = L5(v), c = Me.planetColour('EarthLike', 5)(v); if (s2 < 0 || s2 > 1) range = false;
	if (!l && s2 > 0) onSea++; if (Math.abs(v[2]) > 0.86 && s2 > 0) onIce++; if (!l) continue;
	const rock = Math.abs(c[0] - 0.55) < 0.02 && Math.abs(c[1] - 0.5) < 0.02 && Math.abs(c[2] - 0.36) < 0.02;   /* (the high mountains' own colour: all rock) */
	if (rock && s2 > 0) peak++;
	const green = c[1] > c[0] * 1.4;   /* (low country keeps the land's own green; it greys with height) */
	(green ? coast : up)[0] += s2; (green ? coast : up)[1]++; (Math.abs(v[2]) < 0.5 ? mild : cold)[0] += s2; (Math.abs(v[2]) < 0.5 ? mild : cold)[1]++ }
ok('16. no town on the sea, on the ice or on the high mountains', onSea == 0 && onIce == 0 && peak == 0 && range, {onSea, onIce, peak});
ok('17. likeliest on the coasts and lowlands, and in mild country: better there than on the uplands, or towards the cold', coast[1] > 500 && up[1] > 200 && coast[0] / coast[1] > 1.5 * up[0] / up[1] && mild[0] / mild[1] > 1.15 * cold[0] / cold[1] && coast[0] / coast[1] > 0.6, {coast: coast[0] / coast[1], up: up[0] / up[1], mild: mild[0] / mild[1], cold: cold[0] / cold[1]});
const D3 = Me.planetSettle('Desert', 3), dv = pts(6000, 5).map(D3), T3 = Me.planetSettle('Tundra', 3), O11 = Me.planetSettle('Ocean', 11);
ok('18. a desert world: towns in its low country, none in the deep desert; a gas giant none; an ocean world on its ice caps alone', dv.filter(x => x == 0).length > 1500 && dv.filter(x => x > 0.8).length > 800 && Me.planetSettle('Gas', 3)([1, 0, 0]) == 0 && O11([0, 0, 1]) == 1 && O11([1, 0, 0]) == 0 && pts(2000, 7).some(v => T3(v) > 0.5));
const mesh = Me.planet({type: 'EarthLike', seed: 5}, 'high'), nv = mesh.p.length / 3; let agree = true, some = 0;
for (let i = 0; i < nv; i++) { const v = [mesh.p[i * 3], mesh.p[i * 3 + 1], mesh.p[i * 3 + 2]], s2 = (mesh.t[i * 2] + 1.99) / 0.99; if (Math.abs(s2 - E5(v)) > 1e-9 || (mesh.t[i * 2 + 1] == 0 && Math.abs(s2) > 1e-9)) agree = false; if (s2 > 0.5) some++ }
ok('19. the world\'s model carries it for the renderer, beside the land marks (as the shader reads it back); a model made without it is good all over', agree && some > 100 && /vec2 site = vT;/.test(REN) && /clamp\(\(site\.x \+ 1\.99\) \/ 0\.99, 0\.0, 1\.0\)/.test(REN), {nv, some});
/* item 4: colours */
const colOf = n2 => JSON.stringify(Li.colours({res: n2})), C = Li.COLOURS;
ok('20. cyan where the world has copper, bright red with lithium, yellow-white with sodium, amber with coal', colOf(['Iron', 'Copper']) == JSON.stringify([C.Copper]) && colOf(['Lithium']) == JSON.stringify([C.Lithium]) && colOf(['Water', 'Sodium']) == JSON.stringify([C.Sodium]) && colOf(['Coal']) == JSON.stringify([C.Coal])
	&& C.Copper[2] > 0.9 && C.Copper[1] > 0.9 && C.Copper[0] < 0.5 && C.Lithium[0] == 1 && C.Lithium[1] < 0.3 && C.Lithium[2] < 0.3 && C.Sodium[0] == 1 && C.Sodium[1] > 0.9 && C.Sodium[2] > 0.6 && C.Coal[0] == 1 && C.Coal[1] < 0.85 && C.Coal[2] < 0.5 && Object.values(Li.NAMES).join() == 'cyan,red,yellow-white,amber');
ok('21. amber too on a world with none of them (and on one whose materials are not known)', colOf(['Iron', 'Titanium', 'Water']) == JSON.stringify([C.Coal]) && colOf([]) == JSON.stringify([C.Coal]) && JSON.stringify(Li.colours(null)) == JSON.stringify([C.Coal]) && JSON.stringify(Li.colours({})) == JSON.stringify([C.Coal]));
const two = Li.look({res: ['Copper', 'Coal', 'Iron']}), four = Li.look({res: ['Coal', 'Sodium', 'Lithium', 'Copper']});
const shareOf = L => { const n2 = L.cols.map(() => 0); let k = 0; for (const v of P8) { const t = Li.towns(v, 0.7, 501); if (!(t.share > 0)) continue; n2[L.cols.indexOf(Li.colourAt(L, t.pick))]++; k++ } return n2.map(x => x / k) };
const s2 = shareOf(two), s4 = shareOf(four);
ok('22. a world with two shows both, its towns shared equally between them; with all four, each a quarter', two.cols.length == 2 && JSON.stringify(two.cols) == JSON.stringify([C.Copper, C.Coal]) && s2.every(x => Math.abs(x - 0.5) < 0.06) && four.cols.length == 4 && s4.every(x => Math.abs(x - 0.25) < 0.05), {s2, s4});
ok('23. the far-off glow takes the same colours: their average', JSON.stringify(two.avg) == JSON.stringify([0, 1, 2].map(i => (C.Copper[i] + C.Coal[i]) / 2)) && JSON.stringify(Li.look({res: ['Copper']}).avg) == JSON.stringify(C.Copper) && JSON.stringify(Li.look({}).avg) == JSON.stringify(C.Coal));
/* (until track W's lithium and sodium are in main, no world has them: copper and coal only, as the plan says) */
const seen = new Set(); for (const s3 of G.starsNear(40, 10, 5, 6).slice(0, 60)) for (const p2 of G.system(s3).planets || []) for (const m2 of Li.materials(p2)) seen.add(m2);
const haveW = /Lithium/.test(fs.readFileSync(path.join(W, 'galaxy.js'), 'utf8'));
ok('24. the worlds as they are in this galaxy: copper and coal' + (haveW ? ', and lithium and sodium (they are in the game)' : ' only (lithium and sodium are not in the game yet: no world is red or yellow-white)'), seen.has('Copper') && seen.has('Coal') && (haveW || (!seen.has('Lithium') && !seen.has('Sodium'))), [...seen]);
/* item 6: a locked world */
ok('25. a tidally locked world: its lights at full strength in the dusk towards the night side, fading towards the full day, none on the frozen night side beyond', [-0.24, -0.15, -0.05, 0.03].every(mu => Li.band(mu) > 0.97) && Li.band(-0.45) == 0 && Li.band(-1) == 0 && Li.band(0.2) > 0.2 && Li.band(0.2) < 0.8 && Li.band(0.35) == 0 && Li.band(1) == 0
	&& Li.look({locked: true, res: []}).locked === true && Li.look({res: []}).locked === false);
ok('26. a turning world\'s lights are on its night side alone, as before', Li.night(-0.2) == 1 && Li.night(0.1) == 0 && Li.night(1) == 0 && Li.night(-0.02) > 0.4 && Li.night(-0.02) < 0.6);
/* the renderer draws from the same numbers */
const lit = v => JSON.stringify(v).replace(/"/g, '');
const tw = /const TW = LI && LI\.TOWNS \|\| (\{[^;]*?\}), BD = LI && LI\.BAND \|\| (\{[^;]*?\});/.exec(REN);
ok('27. render.js writes its shader from lights.js\'s numbers, and its own copy for a page without lights.js is the same', !!tw && lit(new Function('return ' + tw[1])()) == lit(Li.TOWNS) && lit(new Function('return ' + tw[2])()) == lit(Li.BAND) && /\$\{TW\.oct\.map\(/.test(REN) && /\$\{BD\.night\[0\]\.toFixed\(3\)\}/.test(REN) && /uCityC\[int\(min\(d \* uCityK\.x, uCityK\.x - 1\.0\)\)\]/.test(REN));
ok('28. the game gives each lit world its colours and whether it is locked; the far-off sprite and low-power mode\'s glow take the average', /b\.cityC = d > 0 \? Li\.look\(b\.src\) : null/.test(PLAY) && /cityC: b\.cityC/.test(PLAY) && /gl\.uniform4f\(U\.sprite\.uCityS, a\[0\], a\[1\], a\[2\], cc && cc\.locked \? 1 : 0\)/.test(REN) && /vec3 cc = uCityA;/.test(REN));
/* ---------- Part 9, item 8: a Wasteland world shows half the lights another world would for the same head count ---------- */
{ const wst = {name: 'W', type: 'Wasteland', inHZ: true, esi: 0.8}, bare = Object.assign({}, wst, {type: 'Barren'}), pops = [2e4, 3e5, 2e6, 4e7, 1e9, 4e9], seeds = [11, 502, 2077], Q = pts(4000, 21);
	const lampsOf = d => seeds.reduce((a, sd) => a + Q.reduce((t, v) => t + Li.towns(v, d, sd).share, 0), 0), ratio = pops.slice(2).map(p2 => [p2, +(lampsOf(Li.density(wst, p2)) / lampsOf(Li.density(bare, p2))).toFixed(3)]);
	ok('29. a Wasteland world shows half the lamps another habitable world would for the same head count', ratio.every(([, k]) => k > 0.42 && k < 0.58), ratio);
	ok('30. with few people it shows fewer than the other, but some; with nobody, none; more people, more lights', pops.every(p2 => Li.density(wst, p2) > 0 && Li.density(wst, p2) < Li.density(bare, p2)) && Li.density(wst, 0) == 0 && Li.density(wst, 2000) == 0 && pops.every((p2, i) => !i || Li.density(wst, p2) >= Li.density(wst, pops[i - 1])), pops.map(p2 => [Li.density(bare, p2), Li.density(wst, p2)]));
	ok('31. a colony\'s own world too, if it is a Wasteland; a living world and any other beside it are as they were', Li.density({name: 'W', type: 'Wasteland', esi: 0.2}, 2e6, 'W') == Math.round(Li.half(Li.level(2e6) * 0.6) * 1000) / 1000 && Li.density(Object.assign({type: 'EarthLike', wastes: true}, alive), 2e6) == want(1, 2e6) && Li.density(Object.assign({}, bare, {wastes: true}), 2e6) == want(0.6, 2e6));
	const WS = Me.planetSettle('Wasteland', 9); ok('32. and there is ground on a Wasteland for its towns to stand on', pts(3000, 8).filter(v => WS(v) > 0.3).length > 600) }
console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
