/* Rifthelm: Flashpoint 0.13.0's Habitat Ring, without a browser (docs/plan-flashpoint.md Part 4c item 2; Stage B, item 9's fourth
   part): the place (the same for both sides, its size and levels, its ways round), sight against its walls, bulkheads and windows,
   feet on its stairs, catwalk and hatch, the breaches without air (a broken seal on its reserve, a whole one holding, the air back
   outside them, a bot with a broken seal keeping out), whole battles of bots in it (their length, fairness, nobody in a wall, no
   shot through one), its meshes and light (the grow lights, the breach's red, the sky only through the gash), and the other three
   places as they were.
     node tests/flashpoint_habitat_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const H = require(W + '/fp-halls.js'), B = require(W + '/fp-battle.js'), Hv = require(W + '/fp-hallview.js'), STR = require(W + '/fp-strings.js'), Dm = require(W + '/fp-damage.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const F = H.field('habitat'), N = F.nav, G = F.grid;
const make = o => B.make(Object.assign({seed: 1, mode: 'tdm', field: 'habitat', breath: true}, o)), run = (S, secs, I) => { for (let i = 0; i < secs * 30; i++) B.step(S, typeof I == 'function' ? I(i) : I) };
const clear = (S, keep) => { for (const u of S.units) if (!keep.includes(u)) { u.state = 'pod'; u.podT = 1e9; u.x = u.side == 'A' ? 10 : -10; u.z = u.side == 'A' ? 33 : -33 } };
const put = (u, x, z, y) => { u.x = x; u.z = z; u.y = y || 0; u.vx = u.vz = u.vy = 0; u.onGround = true; u.state = 'alive'; u.phase = 0 };

/* ---- the place ---- */
let odd = 0; for (let c = 0; c < G.NX * G.NZ; c++) { const d = G.NX * G.NZ - 1 - c; if (G.n[c] != G.n[d]) { odd++; continue } for (let s = 0; s < G.n[c]; s++) if (G.lo[c * G.K + s] != G.lo[d * G.K + s] || G.hi[c * G.K + s] != G.hi[d * G.K + s]) { odd++; break } }
ok('1. Habitat Ring is the same for both sides: every wall, stair, bulkhead and hatch turned half round, three relays each', odd == 0 && F.RELAYS.filter(r => r.side == 'A').length == 3 && F.RELAYS.every(r => F.RELAYS.some(q => q.side != r.side && Math.abs(q.x + r.x) < 0.01 && Math.abs(q.z + r.z) < 0.01)), odd);
const lv = {}; for (const p of F.POSTS) lv[p.level] = (lv[p.level] || 0) + 1;
ok('2. a confined place, 60 by 84 m, on three levels (the tunnel, the decks, the catwalks, control rooms and mezzanines)', F.HX * 2 == 60 && F.HZ * 2 == 84 && lv.under >= 6 && lv.up >= 12 && lv.in >= 12 && lv.yard >= 12, lv);
ok('3. deck plates underfoot, no snow, not fought at night, little dirt; plain amber door frames; a breach on each side without air', F.GROUND == 'deckplate' && !F.SNOW && !F.NIGHT && F.DIRT < 0.5 && F.FRAME && !F.FRAME.glow
	&& F.VACUUM.length == 2 && F.vacuum(13.5, 1, 0) && F.vacuum(-13.5, 1, 0) && F.vacuum(20, 1, 3) && !F.vacuum(13.5, 1, 9) && !F.vacuum(0, 1, 0) && !F.vacuum(0, 1, 30));
const D = N.wayTo(F.RELAYS[0].node); let lost = 0; for (let q = 0; q < N.n; q++) if (N.reach[q] && D[q] > 1e8) lost++;
ok('4. every place that can be reached from the relays has a way back, every post among them', lost == 0 && F.POSTS.length >= 70 && F.POSTS.every(p => N.reach[p.node] && D[p.node] < 150), {lost, n: F.POSTS.length});
const fair = s => F.POSTS.map(p => Math.min(...F.RELAYS.filter(r => r.side == s).map(r => N.wayTo(p.node)[r.node]))).sort((x, y) => x - y), fA = fair('A'), fB = fair('B'), gap = Math.max(...fA.map((x, i) => Math.abs(x - fB[i])));
ok('5. the posts are as far from one side\'s relays as from the other\'s, to about a metre', gap < 1.2, gap);
/* sight */
ok('6. the bay\'s end wall stops sight, its windows don\'t; nor do they the control room\'s', !!F.blocked(9, 1.6, 10, 9, 1.6, 15) && !F.blocked(2, 1.6, 10, 2, 1.6, 15) && !F.blocked(3.5, 5, 11, 3.5, 5, 16) && !!F.blocked(8, 5, 11, 8, 5, 16));
ok('7. the bulkheads stop sight but for their doors, and those not in line; the hull stops it but for the gash', !!F.blocked(15, 1.6, 9, 15, 1.6, 3) && !F.blocked(13, 1.6, 9, 13, 1.6, 3) && !!F.blocked(12.25, 1.6, 9, 12.25, 1.6, -9) && !!F.blocked(13, 1.6, -9, 13, 1.6, 9)
	&& !F.blocked(13.5, 1.6, 0, 20, 1.6, 0) && !!F.blocked(13.5, 1.6, 4.5, 20, 1.6, 4.5));
ok('8. the relays can\'t be seen from the far end\'s', F.RELAYS.filter(r => r.side == 'A').every(a => F.RELAYS.filter(r => r.side == 'B').every(b => !!F.blocked(a.x, 1.6, a.z, b.x, 1.6, b.z))));
let longest = 0; for (const y of [1, 1.6]) for (let x = -27.75; x <= 27.75; x += 0.25) { const h = F.blocked(x, y, 37.5, x, y, -37.5); longest = Math.max(longest, h ? h.k * 75 : 75) }
ok('9. short sightlines: none from one end to the other longer than 36 m', longest < 36, longest);
ok('10. the sky only through the gash: open over the world outside, nowhere inside', F.open(20, 1, 0) && F.open(-20, 1, 0) && !F.open(0, 1, 6) && !F.open(13.5, 1, 0) && !F.open(0, 1, 30) && !F.open(0, -2, 6));

/* ---- on foot ---- */
let S = make(), me = B.player(S); clear(S, [me]);
const go = (x, z, y, yaw, secs, until) => { put(me, x, z, y); for (let i = 0; i < secs * 30; i++) { B.step(S, {yaw, mz: 1}); if (until && until()) break } return [me.x, me.y, me.z] };
go(0, 17, 0, Math.PI, 3, () => me.y < -2.4 && me.onGround); ok('11. down the stair from the corridor into the maintenance tunnel', me.y == -2.5, [me.x, me.y, me.z]);
go(0, 12, -2.5, Math.PI, 8, () => me.z < -14.5 && me.y > -0.5); ok('12. along the tunnel under the bay and up the stair at the far end, into the other side\'s corridor', me.z < -14.5 && me.y > -0.5, [me.x, me.y, me.z]);
go(0, 12.5, 0, Math.PI, 2.5, () => me.y < -2.4 && me.onGround); ok('13. through the hatch in the bay\'s floor, down into the tunnel', me.y == -2.5 && me.onGround, [me.x, me.y, me.z]);
const back = N.wayTo(N.nodeAt(0, 12, 0))[N.nodeAt(0, 9, -2.5)];
ok('14. a way down, never up: from under the hatch back to the bay is round by the stair', back > 6 && back < 40 && N.drops.some(([q, s]) => N.y[q] > -0.1 && N.y[s] < -2.3), back);
go(-10.25, 2.5, 0, 0, 2.5, () => me.y > 3.4); ok('15. up the bay\'s stairs to its catwalk', Math.abs(me.y - 3.5) < 0.01, [me.x, me.y, me.z]);
go(-1, 12, 3.5, 0, 2, () => me.z > 14.5); ok('16. from the catwalk into the control room over the corridor', me.z > 14.5 && Math.abs(me.y - 3.75) < 0.01, [me.x, me.y, me.z]);
go(0, 15, 3.75, 0, 4, () => me.z > 25.5); ok('17. along the passage over the quarters, out onto the docking hall\'s mezzanine', me.z > 25.5 && me.y > 3.4, [me.x, me.y, me.z]);
go(12.5, 34.5, 0, Math.PI, 3, () => me.y > 3.4); ok('18. up the docking hall\'s stairs to its mezzanine', Math.abs(me.y - 3.5) < 0.01, [me.x, me.y, me.z]);
/* the breach */
const full = B.airOf(me.suit);
put(me, 13.5, 0); me.air = full; run(S, 3, {}); const a1 = me.air, v1 = me.vac;
me.mods.seal.hp = 0; run(S, 3, {}); const a2 = me.air;
ok('19. in a breach there\'s no air: a whole seal holds, a broken one runs the reserve down a second a second', v1 && a1 == full && !Dm.works(me, 'seal') && Math.abs(a2 - (full - 3)) < 0.1, {v1, a1, a2, full});
put(me, 13.5, 10); run(S, 2, {}); const a3 = me.air;
ok('20. out past the bulkhead the air is back: the reserve fills again, the seal still broken', !me.vac && a3 > a2 + 1, {a2, a3});
put(me, 13.5, 0); me.air = 0.5; me.hp = 8; run(S, 3, {}); ok('21. and with the reserve gone there, its wearer chokes and goes down', me.state != 'alive', me.state);
/* a bot with a broken seal */
S = make({bots: true, seed: 7}); clear(S, []); const bot = S.units.find(u => u.bot && u.side == 'A'); put(bot, 13.5, 1); bot.mods.seal.hp = 0; bot.air = 25; bot.post = null; let left = false;
for (let i = 0; i < 30 * 12; i++) { B.step(S); if (bot.state == 'alive' && !F.vacuum(bot.x, bot.y + 1, bot.z)) { left = true; break } }
ok('22. a bot whose seal is broken, short of air in a breach, makes for air and gets there', left && bot.state == 'alive', [bot.x, bot.z, bot.air, bot.state]);
/* shots */
S = make(); me = B.player(S); const foe = S.units[8]; clear(S, [me, foe]); const aim = (t, o) => { me.ammo.carbine.mag = 32; run(S, t, Object.assign({yaw: 0, pitch: 0}, o)) };
const hold = (x, z, y) => { put(foe, x, z, y); foe.bot = false; foe.sh = 60; foe.hp = 100 };
put(me, 9, 10); hold(9, 15.5); aim(1.4, {fire: true}); ok('23. shots at someone behind the bay\'s end wall all land on the wall', foe.hp == 100 && foe.sh == 60 && S.stats.shots > 3, {hp: foe.hp, sh: foe.sh});
put(me, 2, 10); hold(2, 15.5); aim(0.6, {fire: true}); ok('24. the same through its window hit them', foe.sh < 60, foe.sh);

/* ---- the bots ---- */
let badFit = 0, through = 0, shots = 0, vacBroken = 0, samples = 0; const wins = {A: 0, B: 0}, lens = [], lvs = new Set();
for (const seed of (process.env.FAST ? [41] : [41, 42, 43, 44, 45, 46])) { const T = make({seed, bots: true}); let k = 0; while (!T.over) { B.step(T); if (++k % 15 == 0) for (const u of T.units) if (u.state == 'alive') { samples++; lvs.add(u.y < -1 ? 'under' : u.y > 2 ? 'up' : 'floor'); if (!T.F.fits(u.x, u.z, u.y, 1.3)) badFit++; if (u.vac && !Dm.works(u, 'seal') && u.air < 10) vacBroken++ }
		for (const q of T.bolts) if (q.t0 == T.t - B.DT && !q.seen) { q.seen = 1; if (q.target) { shots++; if (F.blocked(q.x0, q.y0, q.z0, q.x1, q.y1, q.z1)) through++ } } }
	lens.push(+(T.over / 60).toFixed(1)); if (T.winner) wins[T.winner]++ }
ok('25. battles of bots there end by 75 kills or ten minutes, about 4 to 8 minutes long, each side winning some', lens.every(l => l >= 3.5 && l <= 11) && (process.env.FAST || wins.A > 0 && wins.B > 0), {lens, wins});
ok('26. nobody in a wall, no shot that hits goes through one, the bots use all three levels, and hardly any choke in a breach', badFit == 0 && through == 0 && shots > 400 && lvs.size == 3 && vacBroken < samples * 0.002, {badFit, through, shots, lv: [...lvs], vacBroken, samples});

/* ---- the picture ---- */
const L = Hv.build(F, {lite: true}), v = L.reduce((x, p) => x + p.mesh.p.length / 3, 0), Lf = Hv.build(F, {lite: true, far: true}), vf = Lf.reduce((x, p) => x + p.mesh.p.length / 3, 0);
ok('27. the place as meshes, in pieces, all of it sound; under 350,000 corners, its far pieces under half that', L.length >= 4 && L.length <= 12 && v > 50000 && v < 350000 && vf < v / 2 && L.every(p => p.mesh.p.every(Number.isFinite) && p.mesh.c.every(Number.isFinite)), {pieces: L.length, v, vf});
let snowy = false; for (const p of L) { const c = p.mesh.c; for (let i = 0; i < c.length; i += 4) if (c[i] > 0.7 && c[i + 1] > 0.72 && c[i + 2] > 0.75 && c[i + 3] < 1 && p.mesh.n[i / 4 * 3 + 1] > 0.5) snowy = true }
ok('28. no snow lies anywhere in it', !snowy);
const bay = Hv.lightAt(F, [0, 1.2, 6], null), breach = Hv.lightAt(F, [13.5, 1.2, 0], null), tunnel = Hv.lightAt(F, [0, -1.5, 6], null), out = Hv.lightAt(F, [20, 1.2, 0], null), dock = Hv.lightAt(F, [0, 1.2, 31], null);
ok('29. the bay under its grow lights (pink), the breach red, the tunnel green, the docking hall white; the sky only outside the gash', bay.e[0] > bay.e[1] + 0.1 && bay.e[2] > bay.e[1] + 0.1 && bay.s == 0 && breach.e[0] > breach.e[1] * 2.5 && tunnel.e[1] > tunnel.e[0] && dock.e[2] > 0.3 && out.s > 0.3, {bay, breach, tunnel, out: out.s});
const others = ['shafts', 'market', 'galleries'].map(id => Hv.build(H.field(id), {lite: true}).length);
ok('30. Drift Shafts, the Night Market and the Galleries as they were, with no air missing in any', others.every(n => n >= 4 && n <= 12) && ['shafts', 'market', 'galleries'].every(id => H.field(id).VACUUM.length == 0 && !H.field(id).vacuum(0, 1, 0)), others);
/* ---- the words ---- */
const src = require('fs').readFileSync(W + '/flashpoint.js', 'utf8'), hud = require('fs').readFileSync(W + '/fp-hud.js', 'utf8'), want = ['Team deathmatch · Habitat Ring', 'NO AIR · seal holding', 'NO AIR · seal broken: on your reserve'];
ok('31. its name and the HUD\'s air in all nine languages', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && (src.includes(k) || hud.includes(k))), want.filter(k => !STR[k]));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
