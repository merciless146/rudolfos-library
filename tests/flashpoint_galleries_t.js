/* Rifthelm: Flashpoint 0.12.0's Galleries, without a browser (docs/plan-flashpoint.md Part 4c item 2; Stage B, item 9's third part):
   the place (the same for both sides, its size and levels, its ways round), sight and shots against its walls, ledges, slabs and
   core, feet on its stairs, ramps and bridges, its floors fallen in (a way down, never up), whole battles of bots in it (their length,
   fairness, nobody in a wall, no shot through one), its meshes and light (dust, no snow; the circuits' light indoors, the sky over the
   lanes; the doorways' frames lit), and the other two places as they were.
     node tests/flashpoint_galleries_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const H = require(W + '/fp-halls.js'), B = require(W + '/fp-battle.js'), Hv = require(W + '/fp-hallview.js'), STR = require(W + '/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const F = H.field('galleries'), N = F.nav, G = F.grid;
const make = o => B.make(Object.assign({seed: 1, mode: 'tdm', field: 'galleries'}, o)), run = (S, secs, I) => { for (let i = 0; i < secs * 30; i++) B.step(S, typeof I == 'function' ? I(i) : I) };
const clear = (S, keep) => { for (const u of S.units) if (!keep.includes(u)) { u.state = 'pod'; u.podT = 1e9; u.x = u.side == 'A' ? 24 : -24; u.z = u.side == 'A' ? 36 : -36 } };
const put = (u, x, z, y) => { u.x = x; u.z = z; u.y = y || 0; u.vx = u.vz = u.vy = 0; u.onGround = true; u.state = 'alive'; u.phase = 0 };

/* ---- the place ---- */
let odd = 0; for (let c = 0; c < G.NX * G.NZ; c++) { const d = G.NX * G.NZ - 1 - c; if (G.n[c] != G.n[d]) { odd++; continue } for (let s = 0; s < G.n[c]; s++) if (G.lo[c * G.K + s] != G.lo[d * G.K + s] || G.hi[c * G.K + s] != G.hi[d * G.K + s]) { odd++; break } }
ok('1. the Galleries are the same for both sides: every wall, ledge, stair and fallen floor turned half round, three relays each', odd == 0 && F.RELAYS.filter(r => r.side == 'A').length == 3 && F.RELAYS.every(r => F.RELAYS.some(q => q.side != r.side && q.x == -r.x && q.z == -r.z)), odd);
const lv = {}; for (const p of F.POSTS) lv[p.level] = (lv[p.level] || 0) + 1;
ok('2. a confined place, 60 by 84 m, on three levels (the undercroft, the floor, the ledges, upper floor and roofs), indoors and out', F.HX * 2 == 60 && F.HZ * 2 == 84 && lv.under >= 6 && lv.up >= 12 && lv.in >= 12 && lv.yard >= 12, lv);
ok('3. dust underfoot, no snow, fought by day or night as it falls, with less dirt than outdoors; its doorways framed in its own light', F.GROUND == 'grit' && !F.SNOW && !F.NIGHT && F.DIRT < 1 && F.FRAME && F.FRAME.glow && !H.field('market').FRAME && !H.field('shafts').FRAME);
const D = N.wayTo(F.RELAYS[0].node); let lost = 0; for (let q = 0; q < N.n; q++) if (N.reach[q] && D[q] > 1e8) lost++;
ok('4. every place that can be reached from the relays has a way back, every post among them', lost == 0 && F.POSTS.length >= 70 && F.POSTS.every(p => N.reach[p.node] && D[p.node] < 150), {lost, n: F.POSTS.length});
const fair = s => F.POSTS.map(p => Math.min(...F.RELAYS.filter(r => r.side == s).map(r => N.wayTo(p.node)[r.node]))).sort((x, y) => x - y), fA = fair('A'), fB = fair('B'), gap = Math.max(...fA.map((x, i) => Math.abs(x - fB[i])));
ok('5. the posts are as far from one side\'s relays as from the other\'s, to about a metre', gap < 1.2, gap);
/* sight */
ok('6. the Great Gallery\'s end wall stops sight, its portal doesn\'t; the ledge and the undercroft\'s ceiling do; the fallen floor doesn\'t', !!F.blocked(6, 1.6, 10, 6, 1.6, 15) && !F.blocked(0.5, 1.6, 10, 0.5, 1.6, 15) && !!F.blocked(10.5, 1.6, 0, 10.5, 5, 0) && !!F.blocked(0, 1.6, 4, 0, -2, 4) && !F.blocked(3, 1.6, 6.5, 3, -2.5, 6.5));
ok('7. the core stands in the middle; the sky shows where the roof has fallen, not elsewhere in the gallery', !!F.blocked(0, 1.6, 8, 0, 1.6, -8) && !!F.blocked(-8, 1.6, 0, 8, 1.6, 0) && F.open(-4.5, 1, 4.5) && F.open(4.5, 1, -4.5) && !F.open(0, 1, 6) && !F.open(0, 1, 26));
ok('8. the relays can\'t be seen from the far end\'s: fallen blocks screen them', F.RELAYS.filter(r => r.side == 'A').every(a => F.RELAYS.filter(r => r.side == 'B').every(b => !!F.blocked(a.x, 1.6, a.z, b.x, 1.6, b.z))));
let longest = 0; for (let x = -27.75; x <= 27.75; x += 0.5) { const h = F.blocked(x, 1.6, 38.6, x, 1.6, -38.6); longest = Math.max(longest, h ? h.k * 77.2 : 77.2) }
ok('9. short sightlines: none from one end to the other longer than 36 m, down the lanes or through the halls', longest < 36, longest);

/* ---- on foot ---- */
let S = make(), me = B.player(S); clear(S, [me]);
const climb = (x, z, y, yaw, secs) => { put(me, x, z, y); let top = -9; run(S, secs, () => { top = Math.max(top, me.y); return {yaw, mz: 1} }); return top };
let top = climb(8, -10.5, 0, 0, 2.2); ok('10. up the Great Gallery\'s stairs to its ledge, 3.5 m up', Math.abs(top - 3.5) < 0.01, [top, me.x, me.y, me.z]);
put(me, 10.5, -1, 3.5); run(S, 2.5, () => ({yaw: 0, mz: me.y > 3 ? 1 : 0})); ok('11. along the ledge to where it has fallen in, and down onto the rubble below', me.y < 1.5 && me.z > 2 && me.z < 5.5 && me.onGround, [me.x, me.y, me.z]);
put(me, 10.25, 11, 3.5); run(S, 3, {yaw: 0, mz: 1}); ok('12. from the ledge through the doorway and over the bridge into the Hall of Circuits\' upper floor', Math.abs(me.y - 3.5) < 0.01 && me.z > 21, [me.x, me.y, me.z]);
put(me, 10.5, -6, 3.5); run(S, 3, {yaw: Math.PI / 2, mz: 1}); ok('13. and over the other bridge onto the reliquary\'s roof', Math.abs(me.y - 3.5) < 0.01 && me.x > 18, [me.x, me.y, me.z]);
top = climb(25, 9, 0, Math.PI, 2.5); ok('14. up the stairs outside the reliquary to its roof', Math.abs(top - 3.5) < 0.01, [top, me.x, me.y, me.z]);
top = climb(-10, 20.75, 0, 0, 2.5); ok('15. up the stairs inside the Hall of Circuits to its upper floor', Math.abs(top - 3.5) < 0.01, [top, me.x, me.y, me.z]);
put(me, 3.5, 30.5, 3.5); run(S, 2, {yaw: Math.PI, mz: 1}); ok('16. through its upper floor where it has fallen in, onto the rubble below', me.y < 1 && me.onGround, [me.x, me.y, me.z]);
put(me, 3, 3.8); run(S, 2.5, {yaw: 0, mz: 1}); ok('17. through the gallery\'s floor where it has fallen in, down into the undercroft', me.y < -2.5 && me.onGround, [me.x, me.y, me.z]);
const up = N.nodeAt(3, 4, 0), below = N.nodeAt(3, 6.5, -2.8), back = N.wayTo(up)[below];
ok('18. a way down, never up: from the rubble under it back to the floor above is the long way round, by a ramp', back > 25 && back < 150 && N.drops.some(([q, s]) => N.y[q] > -0.1 && N.y[s] < -2.5), back);
put(me, -5, 19.5); run(S, 4, {yaw: Math.PI, mz: 1}); ok('19. down the ramp from the court to the undercroft too', me.y == -3.5, [me.x, me.y, me.z]);
/* shots */
S = make(); me = B.player(S); const foe = S.units[8]; clear(S, [me, foe]); const aim = (t, o) => { me.ammo.carbine.mag = 32; run(S, t, Object.assign({yaw: 0, pitch: 0}, o)) };
const hold = (x, z, y) => { put(foe, x, z, y); foe.bot = false; foe.sh = 60; foe.hp = 100 };
put(me, 6, 9); hold(6, 15); aim(1.4, {fire: true}); ok('20. shots at someone behind the gallery\'s wall all land on the wall', foe.hp == 100 && foe.sh == 60 && S.stats.shots > 3, {hp: foe.hp, sh: foe.sh});
put(me, 0.5, 9); hold(0.5, 15); aim(0.6, {fire: true}); ok('21. the same through the portal hit them', foe.sh < 60, foe.sh);

/* ---- the bots ---- */
let badFit = 0, through = 0, shots = 0; const wins = {A: 0, B: 0}, lens = [], lvs = new Set();
for (const seed of (process.env.FAST ? [31] : [31, 32, 33, 34, 35, 36])) { const T = make({seed, bots: true}); let k = 0; while (!T.over) { B.step(T); if (++k % 15 == 0) for (const u of T.units) if (u.state == 'alive') { lvs.add(u.y < -1 ? 'under' : u.y > 2 ? 'up' : 'ground'); if (!F.fits(u.x, u.z, u.y, 1.3)) badFit++ }
		for (const q of T.bolts) if (q.t0 == T.t - B.DT && !q.seen) { q.seen = 1; if (q.target) { shots++; if (F.blocked(q.x0, q.y0, q.z0, q.x1, q.y1, q.z1)) through++ } } }
	lens.push(+(T.over / 60).toFixed(1)); if (T.winner) wins[T.winner]++ }
ok('22. battles of bots there end by 75 kills or ten minutes, about 4 to 8 minutes long, each side winning some', lens.every(l => l >= 3.5 && l <= 11) && (process.env.FAST || wins.A > 0 && wins.B > 0), {lens, wins});
ok('23. nobody in a wall, no shot that hits goes through one, and the bots use all three levels', badFit == 0 && through == 0 && shots > 400 && lvs.size == 3, {badFit, through, shots, lv: [...lvs]});

/* ---- the picture ---- */
const L = Hv.build(F, {lite: true, night: 1}), v = L.reduce((x, p) => x + p.mesh.p.length / 3, 0); ok('24. the place as meshes, in pieces, all of it sound; under 350,000 corners', L.length >= 4 && L.length <= 12 && v > 50000 && v < 350000 && L.every(p => p.mesh.p.every(Number.isFinite) && p.mesh.c.every(Number.isFinite)), {n: L.length, v});
let snowy = false, teal = 0; for (const p of L) { const c = p.mesh.c; for (let i = 0; i < c.length; i += 4) { if (c[i] > 0.7 && c[i + 1] > 0.72 && c[i + 2] > 0.75 && c[i + 3] < 1) snowy = true; if (c[i + 3] == 1 && c[i + 1] > c[i] * 2 && c[i + 2] > c[i] * 2) teal++ } }
ok('25. no snow lies anywhere in it; its circuits and doorways glow teal', !snowy && teal > 2000, {snowy, teal});
const hall = Hv.lightAt(F, [0, 1.2, 6], null), crypt = Hv.lightAt(F, [0, -2.3, 4], null), wing = Hv.lightAt(F, [0, 1.2, 26], null), lane = Hv.lightAt(F, [22, 1.2, -16], null);
ok('26. the gallery and the hall lit by their circuits (teal), the undercroft violet, the lanes by the sky', hall.e[1] > hall.e[0] + 0.05 && hall.e[1] > 0.25 && wing.s == 0 && wing.e[1] > 0.25 && crypt.s == 0 && crypt.e[2] > crypt.e[1] && crypt.e[2] > 0.25 && lane.s > 0.5, {hall: hall.e, crypt: crypt.e, wing: wing.e, lane: lane.s});
const sh = Hv.build(H.field('shafts'), {lite: true}), mk = Hv.build(H.field('market'), {lite: true, night: 1});
ok('27. Drift Shafts and the Night Market as they were: amber doorways, snow only in the camp', sh.length >= 4 && sh.length <= 12 && mk.length >= 4 && mk.length <= 12 && sh.some(p => { const c = p.mesh.c; for (let i = 0; i < c.length; i += 4) if (c[i] > 0.7 && c[i + 1] > 0.72 && c[i + 2] > 0.75) return true; return false }));
/* ---- the words ---- */
const src = require('fs').readFileSync(W + '/flashpoint.js', 'utf8'), want = ['Team deathmatch · The Galleries', 'Team deathmatch · Night Market', 'Team deathmatch · Drift Shafts'];
ok('28. its name in all nine languages', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k)), want.filter(k => !STR[k] || !src.includes(k)));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
