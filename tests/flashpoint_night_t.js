/* Flashpoint, Stage D Part D10 item 2, without a browser: the galaxy's glow at night and eclipses (docs/plan-flashpoint.md Part 1c,
   items 4 and 5; fp-sky.js glow, cover, at; fp-models.js sky): how much of a sun is hidden, a planet's eclipse met on a moon of the
   galaxy's own, its light and its sky, the same for everybody; a moon in its world's shadow; the glow from a system's place alone; and the
   dome by day as it was.
     node tests/flashpoint_night_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const K = require(W + '/flashpoint/fp-sky.js'), Mo = require(W + '/flashpoint/fp-models.js'), F = require(W + '/factions.js'), G = require(W + '/galaxy.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-9), top = a => Math.max(...a);
/* ---- what is hidden ---- */
ok('1. how much of a disc is hidden: none beside it, all by one as large or larger, a ring\'s share by a smaller', K.cover(1, 1, 2) === 0 && K.cover(1, 1, 0) === 1 && K.cover(1, 3, 1.5) === 1 && near(K.cover(1, 0.5, 0.2), 0.25));
ok('2. half way, two equal discs: 39.1% (the lens between them)', near(K.cover(1, 1, 1), 2 / 3 - Math.sqrt(3) / (2 * Math.PI), 1e-9));
let mono = true, last = 1; for (let d = 0; d <= 2.2; d += 0.01) { const k = K.cover(1, 1.1, d); if (k > last + 1e-12 || k < 0) mono = false; last = k } ok('3. less and less as it moves off, without a jump', mono && last === 0);
/* ---- an eclipse of the galaxy's own: the first moon near the fronts whose planet hides its sun in twelve days ---- */
let E = null; const seen = new Set();
find: for (const w of F.wars()) for (const s of w.systems) { if (seen.has(s.star.id)) continue; seen.add(s.star.id); for (const p of G.system(s.star).planets) for (const m of (p.moons || []).slice(0, 2)) { const Q = K.place(s.star, m.name, 7, 200); for (let d = 200; d < 212; d += 0.04) { const o = K.at(Q, d, 0, null); if (o.suns[0].big && o.suns[0].ecl === 1 && o.elev > 0.2) { E = {Q, d, o, star: s.star, name: m.name}; break find } } } }
ok('4. eclipses come of the orbits alone: on a moon near the fronts its planet hides the sun, high in its sky', E && E.o.suns[0].by == E.o.planet.name, E && [E.name, E.d]);
const lit = (() => { for (let d = E.d; d < E.d + 30; d += 0.04) { const o = K.at(E.Q, d, 0, null); if (!o.suns[0].ecl && o.elev > 0.2) return o } })(), o = E.o;
ok('5. then no sunlight and little else; the day\'s own height is as it was (what the contract calls the hour)', top(o.light.col) === 0 && top(o.light.amb) < top(lit.light.amb) * 0.6 && o.light.shine === 0 && o.light.day > 0.9 && lit.light.shine === 1 && top(lit.light.col) > 0.1, {o: o.light, l: lit.light});
ok('6. the glow whole in it, and a fifth beside the sun in the same black sky', o.air > 0 || (near(K.glowSeen(o), 1) && near(K.glowSeen(lit), 0.2, 0.02)), [K.glowSeen(o), K.glowSeen(lit)]);
const again = K.at(K.place(E.star, E.name, 7, 200), E.d, 0, null); ok('7. the same place and moment: the same eclipse for everybody', JSON.stringify(again.suns) == JSON.stringify(o.suns) && JSON.stringify(again.light) == JSON.stringify(o.light));
/* ---- a moon in its world's shadow ---- */
let L = null, un = 0; seen.clear();
look: for (const w of F.wars()) for (const s of w.systems) { if (seen.has(s.star.id)) continue; seen.add(s.star.id); for (const p of G.system(s.star).planets) { if (p.gas || !(p.moons || []).length) continue; const Q = K.place(s.star, p.name, 7, 200); for (let d = 200; d < 212; d += 0.04) { const q = K.at(Q, d, 0, null); for (const m of q.moons) { if (m.shade > 0 && m.phase < 0.9) un++; if (!L && m.shade > 0.95 && m.dir[1] > 0.2) L = {q, m} } } if (seen.size > 40 && L) break look } }
ok('8. a moon goes into its world\'s shadow when it is full, and only then, with the sun down', L && L.m.phase > 0.95 && un === 0 && L.q.elev < 0, L && [L.m, L.q.elev, un]);
/* ---- the glow ---- */
/* (from half way out in the galaxy's plane) */
const S = {x: 120, y: 30, z: 4}, g = K.glow({star: S}), g2 = K.glow({star: S}), core = [-S.x, -S.y, -S.z].map(v => v / Math.hypot(S.x, S.y, S.z));
const mean = f => { let s = 0, n = 0; for (let i = 0; i < 4000; i++) { const z = -1 + 2 * (i + 0.5) / 4000, a = i * 2.399963, r = Math.sqrt(1 - z * z), d = [r * Math.cos(a), r * Math.sin(a), z]; if (!f(d)) continue; s += g(d).reduce((x, y) => x + y) / 3; n++ } return s / n }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const band = mean(d => Math.abs(d[2]) < 0.15), poles = mean(d => Math.abs(d[2]) > 0.8), to = mean(d => Math.abs(d[2]) < 0.3 && dot(d, core) > 0.7), fro = mean(d => Math.abs(d[2]) < 0.3 && dot(d, core) < -0.7);
ok('9. the galaxy\'s glow: a band along its plane, next to none at right angles to it, brighter towards its centre', band > poles * 5 && to > fro * 1.5 && band > 0.02 && to < 0.3, {band, poles, to, fro});
ok('10. from the system\'s place alone: the same for everybody', [[1, 0, 0], [0, 1, 0], [0.6, 0, 0.8], [0, 0, 1], [0, 0, -1], [-1, 0, 0]].every(d => JSON.stringify(g(d)) == JSON.stringify(g2(d)) && g(d).every(v => v >= 0 && v < 0.6)));
const ring = a => g([Math.cos(a), Math.sin(a), 0.02])[0]; let jump = 0; for (let i = 0; i < 2000; i++) jump = Math.max(jump, Math.abs(ring(i / 2000 * 2 * Math.PI) - ring((i + 1) / 2000 * 2 * Math.PI)));
ok('11. without a seam or a step all the way round', jump < 0.015 && Math.abs(ring(-1e-7) - ring(0)) < 1e-4, jump);
/* ---- the dome ---- */
const base = {zen: [0.01, 0.01, 0.02], hor: [0.02, 0.02, 0.04], sunHor: [0.02, 0.02, 0.04], cloud: 0, cloudCol: [0, 0, 0], air: 1, sun: [0, -1, 0], sunCol: [1, 1, 1], day: 0}, I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const plain = Mo.sky(base, 0, false), off = Mo.sky(Object.assign({glow: {at: g, rot: I, k: 0}}, base), 0, false), on = Mo.sky(Object.assign({glow: {at: g, rot: I, k: 1}}, base), 0, false), low = Mo.sky(Object.assign({glow: {at: g, rot: I, k: 1}}, base), 0, true), hid = Mo.sky(Object.assign({}, base, {cloud: 1, glow: {at: g, rot: I, k: 1}}), 0, true), hid0 = Mo.sky(Object.assign({}, base, {cloud: 1}), 0, true);
const cols = m => m.c, peak = m => { let t = 0; const c = cols(m); for (let i = 0; i < c.length; i += 4) t = Math.max(t, c[i]); return t };
ok('12. none by day: the dome is the one it was; at night the glow is over it, at low quality too, coarser', cols(plain).length == cols(off).length && cols(plain).every((v, i) => v === cols(off)[i]) && peak(on) > peak(plain) + 0.05 && peak(low) > peak(plain) + 0.03 && low.p.length < on.p.length / 3, [peak(plain), peak(on), peak(low), on.p.length, low.p.length]);
ok('13. a whole cover of cloud hides all but a tenth of it at most (with the stars, the view asks for none of it there)', peak(hid) - peak(hid0) < 0.1 * (peak(low) - peak(plain)), [peak(hid), peak(hid0)]);
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
