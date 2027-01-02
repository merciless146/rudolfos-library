/* Flashpoint, Stage D Part D10 item 2, without a browser: coloured haze on worlds of odd air (docs/plan-flashpoint.md Part 1c, item 6;
   fp-sky.js AIR, HAZE, weather, wxAt): its colour is the world's own air's, as Rifthelm shows it from above; where the air is not odd all is
   as it was; it comes and goes without a jump; and nothing of the play changes with it.
     node tests/flashpoint_haze_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const K = require(W + '/flashpoint/fp-sky.js'), Mw = require(W + '/mapworld.js'), F = require(W + '/factions.js'), G = require(W + '/galaxy.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const top = a => Math.max(...a), same = (a, b) => JSON.stringify(a) == JSON.stringify(b);
ok('1. the colours are those Rifthelm gives the same air from above', Object.keys(K.AIR).length == 3 && Object.keys(K.AIR).every(k => same(K.AIR[k], Mw.AIR[k])), K.AIR);
/* ---- the galaxy's own worlds near the fronts ---- */
const all = [], seen = new Set(); for (const w of F.wars()) for (const s of w.systems) { if (seen.has(s.star.id)) continue; seen.add(s.star.id); for (const p of G.system(s.star).planets) for (const b of [p].concat(p.moons || [])) if (!b.gas) all.push({star: s.star, b}) }
const hazes = {}, other = {}; let wrong = 0, n = 0, airless = 0;
for (const x of all) for (const seed of [7, 19]) { const Q = K.place(x.star, x.b.name, seed, 200); for (let d = 200; d < 206; d++) { const q = K.weather(Q, d); n++; if (!x.b.atmo) { if (q.kind != 'none' || q.air) airless++; continue } if (!same(q.air, K.AIR[x.b.air] || null)) wrong++; if (q.kind == 'haze') { const o = K.AIR[x.b.air] ? hazes : other; (o[x.b.air] = o[x.b.air] || {n: 0, x, Q, d, q}).n++ } } }
ok('2. on real worlds: hazes of carbon dioxide, methane and sulphur come in their colours, others white, and none without air', !wrong && !airless && ['carbon-dioxide', 'methane', 'sulphur'].every(k => hazes[k] && hazes[k].n > 3) && Object.keys(other).length > 1, {wrong, airless, n, h: Object.entries(hazes).map(([k, v]) => [k, v.n]), o: Object.entries(other).map(([k, v]) => [k, v.n])});
const h = hazes.sulphur, again = K.weather(K.place(h.x.star, h.x.b.name, 7, h.d), h.d); const first = K.weather(K.place(h.x.star, h.x.b.name, 7, h.d), h.d);
ok('3. the same place and day: the same haze for everybody', same(again, first) && same(again.air, K.AIR.sulphur));
/* ---- the numbers of it ---- */
const A = (kind, next, air) => ({kind, next: next || kind, at: 100, air: air || null}), S = K.AIR.sulphur;
const plain = K.wxAt(A('haze'), 0), col = K.wxAt(A('haze', null, S), 0), strip = o => { const c = Object.assign({}, o); delete c.tint; delete c.tintK; delete c.hazeK; return c };
ok('4. how far one sees, the cloud, the wind and what falls are as in a white haze', same(strip(plain), strip(col)) && Math.abs(col.vis - K.WX.haze.vis) < 1e-6 && plain.tint === null && plain.hazeK === 0 && same(col.tint, S) && col.hazeK === 1);
ok('5. in odd air every other weather is as it was: only a haze takes the colour', K.KINDS.filter(k => k != 'haze').every(k => same(K.wxAt(A(k), 0), K.wxAt(A(k, null, S), 0))) && same(K.wxAt(A('dust'), 0).tint, K.WX.dust.tint) && K.wxAt(A('dust', null, S), 0).tintK === 1 && K.wxAt(A('rain'), 0).tintK === 0);
/* ---- the sky: a world of each air, at noon and at midnight ---- */
const world = air => { const x = all.find(x => x.b.air == air && !x.b.locked && !x.b.moon && x.b.bars > 0.5); const Q = K.place(x.star, x.b.name, 7, 200), at = (hour, wx) => K.at(Q, K.when(Q, 200, hour), 0, wx); return {Q, noon: wx => at(12, wx), night: wx => at(0, wx)} };
const hue = c => c.map(v => v / (top(c) || 1)), off = (a, b) => top(hue(a).map((v, i) => Math.abs(v - hue(b)[i]))), R = {};
for (const k of Object.keys(K.AIR)) { const w = world(k), t = K.wxAt(A('haze', null, K.AIR[k]), 0), c = w.noon(t), p = w.noon(plain), m = w.night(t), mp = w.night(plain); R[k] = {hor: c.sky.hor, to: off(c.sky.hor, K.AIR[k]), was: off(p.sky.hor, K.AIR[k]), zen: off(c.sky.zen, K.AIR[k]), zwas: off(p.sky.zen, K.AIR[k]), sun: [top(c.light.col), top(p.light.col)], amb: [c.light.amb, p.light.amb], night: top(m.sky.hor), nwas: top(mp.sky.hor), stars: m.sky.stars} }
ok('6. by day the horizon is the haze\'s colour, and the sky overhead most of the way to it', Object.values(R).every(r => r.to < 0.1 && r.to < r.was * 0.5 && r.zen < r.zwas * 0.7), R);
ok('7. the light takes some of it, and is never the brighter for it', Object.values(R).every(r => r.sun[0] <= r.sun[1] + 1e-9 && r.amb[0].every((v, i) => v <= r.amb[1][i] + 1e-9) && r.amb[0][2] < r.amb[1][2] * 0.85), R);
ok('8. at night it is dark, not a light of its own', Object.values(R).every(r => r.night < 0.14), R);
/* ---- coming and going ---- */
let jump = 0, was = null; const w = world('sulphur'), Q = K.when(w.Q, 200, 12); for (let t = 90; t <= 230; t += 1) { const x = K.wxAt(A('clear', 'haze', S), t), o = K.at(w.Q, Q, 0, x), v = o.sky.hor.concat(o.sky.zen, o.light.col, o.light.amb, [x.tintK, x.hazeK]); if (was) jump = Math.max(jump, ...v.map((y, i) => Math.abs(y - was[i]))); was = v }
ok('9. it comes over two minutes without a jump, and goes so', jump < 0.02 && K.wxAt(A('clear', 'haze', S), 99).hazeK === 0 && K.wxAt(A('clear', 'haze', S), 221).hazeK === 1 && K.wxAt(A('haze', 'clear', S), 221).hazeK === 0 && Math.abs(K.wxAt(A('dust', 'haze', S), 160).tintK - 1) < 1e-9, jump);
ok('10. a dust storm still to come, or over, leaves the distance alone; it comes and goes with the dust', K.wxAt(A('clear', 'dust'), 99).tintK === 0 && K.wxAt(A('clear', 'dust'), 221).tintK === 1 && K.wxAt(A('dust', 'clear'), 221).tintK === 0);
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
