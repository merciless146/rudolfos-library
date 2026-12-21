/* Rifthelm: Flashpoint 0.11.0's Night Market, without a browser (docs/plan-flashpoint.md Part 4c item 2; Stage B, item 9's second
   part): the place (the same for both sides, its size and levels, its ways round), sight and shots against its walls, slabs and
   arches, feet on its stairs, its hatch and its ramp, whole battles of bots in it (their length, fairness, nobody in a wall, no shot
   through one), its meshes and light (paved, no snow; lamps indoors, the sky over the plaza), and Drift Shafts as it was.
     node tests/flashpoint_nightmarket_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const H = require(W + '/fp-halls.js'), B = require(W + '/fp-battle.js'), Hv = require(W + '/fp-hallview.js'), STR = require(W + '/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const F = H.field('market'), N = F.nav, G = F.grid;
const make = o => B.make(Object.assign({seed: 1, mode: 'tdm', field: 'market'}, o)), run = (S, secs, I) => { for (let i = 0; i < secs * 30; i++) B.step(S, typeof I == 'function' ? I(i) : I) };
const clear = (S, keep) => { for (const u of S.units) if (!keep.includes(u)) { u.state = 'pod'; u.podT = 1e9; u.x = u.side == 'A' ? 26 : -26; u.z = u.side == 'A' ? 37 : -37 } };
const put = (u, x, z, y) => { u.x = x; u.z = z; u.y = y || 0; u.vx = u.vz = u.vy = 0; u.onGround = true; u.state = 'alive'; u.phase = 0 };

/* ---- the place ---- */
let odd = 0; for (let c = 0; c < G.NX * G.NZ; c++) { const d = G.NX * G.NZ - 1 - c; if (G.n[c] != G.n[d]) { odd++; continue } for (let s = 0; s < G.n[c]; s++) if (G.lo[c * G.K + s] != G.lo[d * G.K + s] || G.hi[c * G.K + s] != G.hi[d * G.K + s]) { odd++; break } }
ok('1. the Night Market is the same for both sides: every wall, floor, stair and cellar turned half round, three relays each', odd == 0 && F.RELAYS.filter(r => r.side == 'A').length == 3 && F.RELAYS.every(r => F.RELAYS.some(q => q.side != r.side && q.x == -r.x && q.z == -r.z)), odd);
const lv = {}; for (const p of F.POSTS) lv[p.level] = (lv[p.level] || 0) + 1;
ok('2. a confined place, 60 by 80 m, on three levels (the cellar, the ground, the gallery and roofs), indoors and out', F.HX * 2 == 60 && F.HZ * 2 == 80 && lv.under >= 4 && lv.up >= 8 && lv.in >= 12 && lv.yard >= 12, lv);
ok('3. paved, without snow, fought at night, with less dirt than outdoors; Drift Shafts still snow, by day or night', F.GROUND == 'paving' && !F.SNOW && F.NIGHT && F.DIRT < 1 && H.field('shafts').SNOW && H.field('shafts').GROUND == 'snow' && !H.field('shafts').NIGHT && H.field('shafts').DIRT == 1);
const D = N.wayTo(F.RELAYS[0].node); let lost = 0; for (let q = 0; q < N.n; q++) if (N.reach[q] && D[q] > 1e8) lost++;
ok('4. every place that can be reached from the relays has a way back, every post among them', lost == 0 && F.POSTS.length >= 60 && F.POSTS.every(p => N.reach[p.node] && D[p.node] < 150), {lost, n: F.POSTS.length});
const fair = s => F.POSTS.map(p => Math.min(...F.RELAYS.filter(r => r.side == s).map(r => N.wayTo(p.node)[r.node]))).sort((x, y) => x - y), fA = fair('A'), fB = fair('B'), gap = Math.max(...fA.map((x, i) => Math.abs(x - fB[i])));
ok('5. the posts are as far from one side\'s relays as from the other\'s, to about a metre', gap < 1.2, gap);
/* sight */
ok('6. the hall\'s end wall stops sight, its archway doesn\'t; its gallery\'s floor and the cellar\'s ceiling do; the hatch doesn\'t', !!F.blocked(6, 1.6, 10, 6, 1.6, 15) && !F.blocked(0.5, 1.6, 10, 0.5, 1.6, 15) && !!F.blocked(8.5, 1.6, 0, 8.5, 5, 0) && !!F.blocked(0, 1.6, 4, 0, -2, 4) && !F.blocked(3.5, 1.6, -5.75, 3.5, -2.5, -5.75));
ok('7. the relays can\'t be seen from the far end\'s: the cart behind the archway screens them', F.RELAYS.filter(r => r.side == 'A').every(a => F.RELAYS.filter(r => r.side == 'B').every(b => !!F.blocked(a.x, 1.6, a.z, b.x, 1.6, b.z))));
const arch = F.blocked(0.5, 1.6, 40, 0.5, 1.6, -40); ok('8. no sightline down the middle from end to end', !!arch && arch.k < 0.25, arch);

/* ---- on foot ---- */
let S = make(), me = B.player(S); clear(S, [me]);
/* (the highest the feet got on the way) */
const climb = (x, z, y, yaw, secs) => { put(me, x, z, y); let top = -9; run(S, secs, () => { top = Math.max(top, me.y); return {yaw, mz: 1} }); return top };
let top = climb(5.5, -10.5, 0, 0, 2.2); ok('9. up the hall\'s stairs to its gallery, 3.5 m up', Math.abs(top - 3.5) < 0.01, [top, me.x, me.y, me.z]);
put(me, 8.5, -1.5, 3.5); run(S, 3, {yaw: 0, mz: 1}); ok('10. along the gallery past the crates', Math.abs(me.y - 3.5) < 0.01 && me.z > 8, [me.x, me.y, me.z]);
put(me, 8.5, 6.5, 3.5); run(S, 3, {yaw: Math.PI / 2, mz: 1}); ok('11. through the gallery\'s door and over the footbridge onto the shops\' roof', Math.abs(me.y - 3.5) < 0.01 && me.x > 15, [me.x, me.y, me.z]);
put(me, 3.5, -3); run(S, 3, {yaw: Math.PI, mz: 1}); ok('12. through the hatch: down into the cellar, 3.5 m below', me.y == -3.5, [me.x, me.y, me.z]);
put(me, 5, 21); run(S, 4, {yaw: Math.PI, mz: 1}); ok('13. down the ramp from the plaza to the cellar too', me.y == -3.5, [me.x, me.y, me.z]);
top = climb(21, -10, 0, 0, 2.2); ok('14. up the street\'s stairs to the shops\' roof', Math.abs(top - 3.5) < 0.01, [top, me.x, me.y, me.z]);
put(me, 16, 25.5); run(S, 3, {yaw: 0, mz: 1}); ok('15. up the stairs inside the row of houses to its upper floor', Math.abs(me.y - 3.5) < 0.01, [me.x, me.y, me.z]);
top = climb(-21, 20, 0, 0, 2.2); ok('16. and up the stairs outside it', Math.abs(top - 3.5) < 0.01, [top, me.x, me.y, me.z]);
/* shots */
S = make(); me = B.player(S); const foe = S.units[8]; clear(S, [me, foe]); const aim = (t, o) => { me.ammo.carbine.mag = 32; run(S, t, Object.assign({yaw: 0, pitch: 0}, o)) };
const hold = (x, z, y) => { put(foe, x, z, y); foe.bot = false; foe.sh = 60; foe.hp = 100 };
put(me, 6, 9); hold(6, 15); aim(1.4, {fire: true}); ok('17. shots at someone behind the hall\'s wall all land on the wall', foe.hp == 100 && foe.sh == 60 && S.stats.shots > 3, {hp: foe.hp, sh: foe.sh});
put(me, 0.5, 9); hold(0.5, 15); aim(0.6, {fire: true}); ok('18. the same through the archway hit them', foe.sh < 60, foe.sh);

/* ---- the bots ---- */
let badFit = 0, through = 0, shots = 0; const wins = {A: 0, B: 0}, lens = [], lvs = new Set();
for (const seed of (process.env.FAST ? [21] : [21, 22, 23, 24, 25, 26])) { const T = make({seed, bots: true}); let k = 0; while (!T.over) { B.step(T); if (++k % 15 == 0) for (const u of T.units) if (u.state == 'alive') { lvs.add(u.y < -1 ? 'under' : u.y > 2 ? 'up' : 'ground'); if (!F.fits(u.x, u.z, u.y, 1.3)) badFit++ }
		for (const q of T.bolts) if (q.t0 == T.t - B.DT && !q.seen) { q.seen = 1; if (q.target) { shots++; if (F.blocked(q.x0, q.y0, q.z0, q.x1, q.y1, q.z1)) through++ } } }
	lens.push(+(T.over / 60).toFixed(1)); if (T.winner) wins[T.winner]++ }
ok('19. battles of bots there end by 75 kills or ten minutes, about 4 to 8 minutes long, each side winning some', lens.every(l => l >= 3.5 && l <= 11) && wins.A > 0 && wins.B > 0, {lens, wins});
ok('20. nobody in a wall, no shot that hits goes through one, and the bots use all three levels', badFit == 0 && through == 0 && shots > 400 && lvs.size == 3, {badFit, through, shots, lv: [...lvs]});

/* ---- the picture ---- */
const L = Hv.build(F, {lite: true, night: 1}), v = L.reduce((x, p) => x + p.mesh.p.length / 3, 0); ok('21. the place as meshes, in pieces, all of it sound; under 350,000 corners', L.length >= 4 && L.length <= 12 && v > 50000 && v < 350000 && L.every(p => p.mesh.p.every(Number.isFinite) && p.mesh.c.every(Number.isFinite)), {n: L.length, v});
const snowy = L.some(p => { const c = p.mesh.c; for (let i = 0; i < c.length; i += 4) if (c[i] > 0.7 && c[i + 1] > 0.72 && c[i + 2] > 0.75) return true; return false });
ok('22. no snow lies anywhere in it', !snowy);
const hall = Hv.lightAt(F, [0, 1.2, 6], null), cel = Hv.lightAt(F, [0, -2.3, 4], null), pl = Hv.lightAt(F, [-10, 1.2, 18], null, false, 1), plDay = Hv.lightAt(F, [-10, 1.2, 18], null, false, 0);
ok('23. the hall and the cellar lit by their own lamps, the plaza by the sky and, at night, the street lamps too', hall.s == 0 && hall.e[0] > 0.3 && cel.s == 0 && cel.e[0] > 0.15 && pl.s > 0.5 && pl.e[0] > plDay.e[0], {hall, cel, pl: pl.e, plDay: plDay.e});
/* ---- the words ---- */
const src = require('fs').readFileSync(W + '/flashpoint.js', 'utf8'), want = ['Team deathmatch · Night Market', 'Team deathmatch · Drift Shafts'];
ok('24. its name in all nine languages', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k)), want.filter(k => !STR[k] || !src.includes(k)));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
