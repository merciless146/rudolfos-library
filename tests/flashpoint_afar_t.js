/* Flashpoint's models as they are seen from afar, without a browser (fp-afar.js; docs/plan-flashpoint-stage-d.md Part D10, item 1):
   every weapon, body, Riftborn and ship has a lighter one, nothing of it sticking out of the full one or falling short of it; what is
   left out inside a model is seen from nowhere; and it is the size on the screen that decides, sights that magnify included.
     node tests/flashpoint_afar_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const Af = require(W + '/fp-afar.js'), Mo = require(W + '/fp-models.js'), Bd = require(W + '/fp-body.js'), Rf = require(W + '/fp-rift.js'), Cv = require(W + '/fp-convoy.js'), Vw = require(W + '/fp-view.js');
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const cols = {field: '#9fcbe8', second: '#5a1420', visor: '#ffcc88'}, pts = m => m.p.length / 3;
/* what the view gives the renderer */
const up = {}, V = Vw.create({software: false, upload: (id, m) => { up[id] = m }, frame() {}}, {cols: {A: cols, B: cols}});
const box = m => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.p[i]); hi[i % 3] = Math.max(hi[i % 3], m.p[i]) } return {lo, hi} };
const guns = Object.keys(Mo.GUNS), all = Object.keys(V.afar);
const whole = id => all.filter(k => k == 'gun:' + id || k.startsWith('gun:' + id + ':') && !/:m:(?!magazine)/.test(k))   /* (one of a weapon's magazines at a time) */.reduce((a, k) => [a[0] + pts(up[k]), a[1] + pts(up[k + ':far'])], [0, 0]), G = guns.map(g => [g, ...whole(g)]);
ok('1. every weapon has a lighter one for afar, of under four fifths of its points; those of over 2,500 of half, all of them together ' + G.reduce((a, g) => a + g[1], 0) + ' to ' + G.reduce((a, g) => a + g[2], 0), guns.length >= 14 && G.every(g => g[2] > 0 && g[2] < g[1] * 0.8) && G.filter(g => g[1] > 2500).every(g => g[2] < g[1] / 2), G);
const bad = []; for (const id of all) { const a = box(up[id]), f = up[id + ':far'], g = V.afar[id].g; if (!f || f.p.length % 9 || f.n.length != f.p.length || f.c.length != f.p.length / 3 * 4 || f.p.some(x => !Number.isFinite(x))) { bad.push([id, 'broken']); continue } if (!f.p.length) { if (a.hi.map((x, i) => x - a.lo[i]).sort((x, y) => y - x)[1] > 3 * g) bad.push([id, 'gone']); continue }
	const b = box(f); for (let i = 0; i < 3; i++) if (b.lo[i] < a.lo[i] - 1e-6 || b.hi[i] > a.hi[i] + 1e-6 || b.lo[i] > a.lo[i] + 2.5 * g || b.hi[i] < a.hi[i] - 2.5 * g) bad.push([id, i, a, b, g]) }
ok('2. each stays within the full one, and reaches as far on every side but for what is small (' + all.length + ' meshes)', !bad.length, bad.slice(0, 4));
const T = []; for (const build of ['light', 'balanced', 'heavy']) for (const size of ['light', 'medium', 'heavy']) { const B = Bd.body({build, size, cols, seed: 4}), a = Bd.PARTS.reduce((s, k) => s + pts(B[k]), 0), f = Bd.PARTS.map(k => pts(Af.afar(B[k], 0.08))); T.push([build + '/' + size, a, f.reduce((x, y) => x + y, 0), Math.min(...f)]) }
ok('3. every people in every frame too: every part of the body still there, fewer points', T.every(t => t[3] >= 36 && t[2] < t[1] * 0.92), T);
const R = Object.keys(Rf.LOOKS).map(l => { const M = Rf.made(l); let a = 0, f = 0; for (const k in M) { a += pts(M[k]); f += pts(Af.afar(M[k], k == 'limb' ? 0.1 : 0.05 * Af.reach(M[k]))) } return [l, a, f] });
ok('4. and every kind of the Riftborn, under two thirds', R.every(r => r[2] > 100 && r[2] < r[1] * 0.67), R);
/* what lies inside a model's own boxes, left out of the convoy at any distance: rays from outside meet the same surface, of the same colour */
const hit = (m, o, d) => { let best = 1e9, c = null; const p = m.p; for (let i = 0; i < p.length; i += 9) { const e1 = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], e2 = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]], h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], a = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(a) < 1e-9) continue;
	const s = [o[0] - p[i], o[1] - p[i + 1], o[2] - p[i + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / a; if (u < 0 || u > 1) continue; const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / a; if (v < 0 || u + v > 1) continue;
	const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / a; if (t > 1e-6 && t < best) best = t } return best };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let off = 0, met = 0; const less = [];
for (const [n, m] of [['the Dreadnought', Cv.crawler(cols)], ['its wreck', Cv.crawler(cols, true)], ['a carrier', Cv.carrier(cols)]]) { const f = Af.afar(m, 0), b = box(m), c = b.lo.map((x, i) => (x + b.hi[i]) / 2), r = Af.reach(m) * 2; less.push([n, pts(m), pts(f)]);
	for (let i = 0; i < 1500; i++) { const a = rnd() * 6.2832, e = rnd() * 2 - 1, k = Math.sqrt(1 - e * e), o = [c[0] + r * k * Math.cos(a), c[1] + r * e, c[2] + r * k * Math.sin(a)], to = b.lo.map((x, j) => x + (b.hi[j] - x) * rnd()), l = Math.hypot(...to.map((x, j) => x - o[j])), d = to.map((x, j) => (x - o[j]) / l), A = hit(m, o, d), B = hit(f, o, d); if (A < 1e8) met++; if (Math.abs(A - B) > 1e-6) off++ } }
ok('5. the convoy without what lies inside its own boxes is the same from anywhere (' + met + ' rays met it, of 4,500): ' + less.map(l => l.join(' ')).join(', '), met > 1500 && !off && less.every(l => l[2] < l[1]), {off, less});
/* which is drawn */
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1], px = (h, fov) => h / (2 * Math.tan(fov * Math.PI / 360)), at = (id, d, h, fov, lite, k) => { const it = {id, pos: [0, 0, d], rot: I.map(x => x * (k || 1))}; Af.level(V.afar, [it], [0, 0, 0], px(h, fov), lite); return it.id.endsWith(':far') };
const first = (h, fov, lite, k) => { for (let d = 1; d < 400; d++) if (at('gun:lever', d, h, fov, lite, k)) return d; return 400 };
const D = {base: first(1080, 70), sharp: first(2160, 70), scope: first(1080, 20), low: first(1080, 70, true), big: first(1080, 70, false, 2)};
ok('6. a weapon is drawn lighter from where 4 cm is under a pixel (' + D.base + ' m at 1080 lines); later on a sharper screen (' + D.sharp + '), through a sight that magnifies (' + D.scope + ') or at twice its size (' + D.big + '), sooner at low quality (' + D.low + ')', D.base > 25 && D.base < 36 && D.sharp > D.base * 1.8 && D.scope > D.base * 3 && D.big > D.base * 1.8 && D.low < D.base * 0.75, D);
ok('7. and never in one\'s own hands', !at('gun:lever', 0.6, 720, 70, true) && !at('gun:lever', 0.15, 720, 70, true, 0.25));
console.log('  weapons: ' + G.map(g => g.join(' ')).join(', ') + '; bodies: ' + T.map(t => t.join(' ')).join(', ') + '; Riftborn: ' + R.map(t => t.join(' ')).join(', '));
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
