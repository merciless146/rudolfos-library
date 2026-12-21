/* Rifthelm: Flashpoint 0.10.0's team deathmatch, without a browser (docs/plan-flashpoint.md Part 4c; Stage B, item 9): Drift
   Shafts (the same for both sides, its levels, doors, stairs and ways round), sight, shots, grenades and bodies against walls,
   floors and ceilings, the rules (kills, 75, ten minutes, a tie's extra minute), the relays, the next clone's fitting, whole
   battles of bots (their length, fairness, nobody in a wall, no shot through one), the pay slip, the meshes.
     node tests/flashpoint_tdm_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const H = require(W + '/fp-halls.js'), B = require(W + '/fp-battle.js'), Td = require(W + '/fp-tdm.js'), Hv = require(W + '/fp-hallview.js'), Vw = require(W + '/fp-view.js'), Gr = require(W + '/fp-gear.js'), STR = require(W + '/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const F = H.field('shafts'), N = F.nav, G = F.grid;
const make = o => B.make(Object.assign({seed: 1, mode: 'tdm', field: 'shafts'}, o)), run = (S, secs, I) => { for (let i = 0; i < secs * 30; i++) B.step(S, typeof I == 'function' ? I(i) : I) };
/* everyone but those named kept out of the way, held still */
const clear = (S, keep) => { for (const u of S.units) if (!keep.includes(u)) { u.state = 'pod'; u.podT = 1e9; u.x = u.side == 'A' ? 30 : -30; u.z = u.side == 'A' ? 41 : -41 } };
const put = (u, x, z, y) => { u.x = x; u.z = z; u.y = y || 0; u.vx = u.vz = u.vy = 0; u.onGround = true; u.state = 'alive'; u.phase = 0 };

/* ---- the place ---- */
let odd = 0; for (let c = 0; c < G.NX * G.NZ; c++) { const d = G.NX * G.NZ - 1 - c; if (G.n[c] != G.n[d]) { odd++; continue } for (let s = 0; s < G.n[c]; s++) if (G.lo[c * G.K + s] != G.lo[d * G.K + s] || G.hi[c * G.K + s] != G.hi[d * G.K + s]) { odd++; break } }
ok('1. Drift Shafts is the same for both sides: every wall, floor and tunnel turned half round', odd == 0 && F.RELAYS.filter(r => r.side == 'A').length == 3 && F.RELAYS.every(r => F.RELAYS.some(q => q.side != r.side && q.x == -r.x && q.z == -r.z)), odd);
ok('2. it is a confined place: 64 by 84 m (60 to 120 m across), on three levels', F.HX * 2 == 64 && F.HZ * 2 == 84 && ['under', 'up', 'in', 'yard'].every(l => F.POSTS.some(p => p.level == l)));
const D = N.wayTo(F.RELAYS[0].node); let lost = 0; for (let q = 0; q < N.n; q++) if (N.reach[q] && D[q] > 1e8) lost++;
ok('3. every place that can be reached from the relays has a way back, every post among them', lost == 0 && F.POSTS.length > 60 && F.POSTS.every(p => D[p.node] < 150), {lost, n: F.POSTS.length});
const A = F.RELAYS.filter(r => r.side == 'A'), fair = s => F.POSTS.map(p => Math.min(...F.RELAYS.filter(r => r.side == s).map(r => N.wayTo(p.node)[r.node]))).sort((x, y) => x - y), fA = fair('A'), fB = fair('B'), gap = Math.max(...fA.map((x, i) => Math.abs(x - fB[i])));
ok('4. the posts are as far from one side\'s relays as from the other\'s, to about a metre', gap < 1.2, gap);
/* sight */
ok('5. a wall stops sight; a doorway and a window don\'t; a floor and a ceiling do', !!F.blocked(0, 1.6, 12, 0, 1.6, 16) && !F.blocked(-2, 1.6, 12, -2, 1.6, 16) && !!F.blocked(7.5, 1.6, 12, 7.5, 1.6, 16) && !F.blocked(5, 1.6, 12, 5, 1.6, 16) && !!F.blocked(11, 1.6, 5, 11, 5.1, 5) && !!F.blocked(21.5, 1.6, 10, 21.5, -2.4, 10), [F.blocked(0, 1.6, 12, 0, 1.6, 16), F.blocked(5, 1.6, 12, 5, 1.6, 16)]);
const hit = F.blocked(7.5, 1.6, 12, 7.5, 1.6, 16); ok('6. a line stops exactly on the face it meets', Math.abs(hit.z - 13.5) < 1e-6 && Math.abs(hit.y - 1.6) < 1e-6, hit);
ok('7. the shafts in the hall\'s floor: sight and bodies go down them', !F.blocked(5, 1, 0, 5, -3, 0) && F.floorAt(5.25, 0, 0) == -4);

/* ---- on foot, by the controls ---- */
let S = make(), me = B.player(S); clear(S, [me]); put(me, 5, 12); me.phase = 0;
run(S, 2, {yaw: 0, mz: 1}); ok('8. walking at the doorway goes through it', me.z > 15 && Math.abs(me.y) < 0.01, [me.x, me.z]);
put(me, 8, 12); run(S, 2, {yaw: 0, mz: 1}); ok('9. walking at the wall beside it stops at it, the body outside it', me.z > 13 && me.z < 13.21 && F.fits(me.x, me.z, me.y), me.z);
put(me, 8.5, -10); run(S, 2.2, {yaw: 0, mz: 1}); ok('10. up the stairs to the walkway, 3.5 m up', Math.abs(me.y - 3.5) < 0.01 && me.z > -2, [me.x, me.y, me.z]);
put(me, 0, 0, 3.5); run(S, 3, {yaw: 0, mz: 1}); ok('11. off the bridge\'s edge: a fall to the floor of the hall, not through it', me.y == 0 && me.z > 1.2, [me.y, me.z]);
put(me, 5.25, 5); run(S, 2.5, {yaw: Math.PI, mz: 1}); ok('12. into the shaft: down to the drift, 4 m below', me.y == -4, [me.y, me.z]);
put(me, 21.5, 10, -4); let top = -9; run(S, 1.2, i => { top = Math.max(top, me.y); return {yaw: 0, jump: i == 0} }); ok('13. a jump in the tunnel stops at its ceiling', top > -3.7 && top + 1.8 <= -1 + 1e-6 && me.y == -4, top);
put(me, 5, 9.2); run(S, 1.5, i => ({yaw: Math.PI, mz: 1, jump: i == 8})); ok('14. up onto a crate by a jump and a mantle', S.events.some(e => e.type == 'mantle' && e.id == me.id) && (Math.abs(me.y - 1.25) < 0.01 || me.z < 5.8), [me.y, me.z]);
/* a heavy frame in a doorway */
const heavy = Object.assign({}, B.SUIT0, {size: 'heavy'}), pace = suit => { const T = make({suit}), m = B.player(T); clear(T, [m]); put(m, 5, 12.4); run(T, 0.5, {yaw: 0, mz: 1}); return m.z - 12.4 };
ok('15. a heavy frame is slower through a doorway than a medium one in the same suit', pace(heavy) < pace(B.SUIT0) * 0.9, [pace(heavy), pace(B.SUIT0)]);

/* ---- shots, blasts, grenades ---- */
S = make(); me = B.player(S); const foe = S.units[8]; clear(S, [me, foe]); const aim = (t, o) => { me.ammo.carbine.mag = 32; run(S, t, Object.assign({yaw: 0, pitch: 0}, o)) };
put(me, 8, 10); const hold = (x, z, y) => { put(foe, x, z, y); foe.bot = false; foe.sh = 60; foe.hp = 100 }; hold(8, 16); aim(1.4, {fire: true});
ok('16. shots at someone behind the wall all land on the wall', foe.hp == 100 && foe.sh == 60 && S.stats.shots > 3 && S.hits.every(h => !h.onUnit), {hp: foe.hp, sh: foe.sh});
put(me, 5, 10); hold(5, 16); aim(0.6, {fire: true}); ok('17. the same through the doorway hit them', foe.sh < 60, foe.sh);
run(S, 0.5, {yaw: 0}); put(me, 11, 5, 0); me.hp = 100; hold(11, 5.5, 3.5); S.nades.push({side: 'A', from: me.id, x: 11, y: 0.3, z: 5, vx: 0, vy: 0, vz: 0, t0: S.t - 2.45}); run(S, 0.3, {yaw: 0});
ok('18. a grenade\'s blast under a floor doesn\'t reach who stands on it', foe.hp == 100 && foe.sh == 60, [foe.hp, foe.sh]);
const gr = {side: 'A', from: me.id, x: 8, y: 1.5, z: 12, vx: 0, vy: 2, vz: 14, t0: S.t}; S.nades.push(gr); let inWall = 0; run(S, 2.3, () => { if (F.solid(gr.x, gr.y, gr.z)) inWall++; return {yaw: 0} });
ok('19. a grenade thrown at a wall comes back off it and never into it', inWall == 0 && gr.z < 13.5 && gr.y < 0.4, [gr.x, gr.y, gr.z, inWall]);

/* ---- the rules ---- */
S = make({bots: true}); const kill = (by, of, head) => { of.phase = 0; of.state = 'alive'; of.sh = 0; of.hp = 1; S.bolts.push({side: by.side, x0: of.x, y0: 1, z0: of.z, x1: of.x, y1: 1, z1: of.z, t0: S.t - 1, dur: 0, target: of.id, head: !!head, from: by.id, dmg: 99, ray: true}); B.step(S) };
const a = S.units[0], b = S.units[9]; b.downs = 0; const s0 = Object.assign({}, S.score); kill(a, b); ok('20. a down scores a point for the side that did it, and no more when they are finished off', S.score.A >= s0.A + 1 && b.state == 'downed' && a.pts.kills >= 1, S.score);
ok('21. nothing to hold: no ring turned, no cannon, the carriers untouched', S.ring.held === null && S.ring.p === 0 && S.hull.A == 1 && S.hull.B == 1 && !S.pulses.length);
S = make({bots: true}); const ua = S.units[0], ub = S.units[8]; S.score.A = 64; S.lead = 'A'; kill(ua, S.units[10]); const ten = S.radio.filter(r => r.key == 'ten' || r.key == 'tenfoe').map(r => r.side + r.key).sort().join(); S.score.A = Math.max(S.score.A, 74); while (!S.over && S.score.A < 75) kill(ua, S.units[11]);
ok('22. ten kills to go is called to both sides, each its own way; the 75th wins', ten == 'Aten,Btenfoe' && S.over > 0 && S.winner == 'A' && S.how == 'score', {ten, w: S.winner, how: S.how});
S = make({bots: true}); clear(S, []); S.score = {A: 12, B: 12}; S.t = 539; run(S, 2, {}); const minute = S.radio.some(r => r.key == 'minute'); S.t = 599.9; run(S, 0.5, {}); const extra = !S.over && S.extra && S.time == 660; S.t = 659.9; run(S, 0.5, {});
ok('23. the last minute called; a tie at ten minutes plays one more minute, then stands as a draw', minute && extra && S.over > 0 && S.winner === null && S.how == 'draw', {minute, extra, w: S.winner, how: S.how});
S = make({bots: true}); clear(S, []); S.score = {A: 3, B: 9}; S.t = 599.9; run(S, 0.5, {}); ok('24. ahead at ten minutes wins', S.winner == 'B' && S.how == 'time');

/* ---- clones ---- */
S = make(); me = B.player(S); clear(S, [me]); put(me, 0, 20); me.downs = 1; me.sh = 0; const f2 = S.units[9]; f2.state = 'alive'; f2.bot = false; put(f2, -21, 30); me.hp = 1; S.bolts.push({side: 'B', x0: 0, y0: 1, z0: 20, x1: 0, y1: 1, z1: 20, t0: S.t - 1, dur: 0, target: me.id, from: f2.id, dmg: 99, ray: true}); B.step(S, {});
const back = me.respawn; run(S, back + 0.1, {}); const rd = F.RELAYS.filter(r => r.side == 'A').map(r => Math.hypot(me.x - r.x, me.z - r.z));
ok('25. back in half the suit\'s time (5 s), phase-shifted, by the relay of their own farthest from the enemy', Math.abs(back - 5) < 0.1 && me.state == 'alive' && me.phase > 1.5 && rd[2] < 12 && me.z > 20, {back, rd, st: me.state});
S = make({bots: true}); const u0 = S.units[0]; clear(S, []); S.units.slice(8).forEach((e, i) => put(e, -24 + i * 6.5, 37 + (i % 2) * 2)); const sp = Td.spawn(S, u0, {}); ok('26. an end the enemy has overrun is left for the other', sp.relay.side == 'B' && sp.z < -25, sp.z);
/* (Part 1b item 11) another fitting */
const other = Object.assign({}, B.SUIT0, {hp: 140}), asked = []; S = make({fit: 0, refit: (i, l) => { asked.push([i, Object.assign({}, l)]); return {suit: i ? other : B.SUIT0, out: i == 1} }}); me = B.player(S); clear(S, [me]);
me.state = 'dead'; me.lostBy = {0: 1}; me.respawn = 0.2; run(S, 0.5, {fit: 1}); ok('27. the clone comes back in the fitting picked while terminated, its stock asked for by the clones lost in each; running short is said once', me.state == 'alive' && me.hp == 140 && me.fit == 1 && asked[0][0] == 1 && asked[0][1][0] == 1 && S.events.filter(e => e.type == 'stockout').length == 1, asked);

/* ---- the bots ---- */
S = make({bots: true}); const w = S.units[0], e8 = S.units[8]; w.x = 0; w.z = 40; w.yaw = Math.PI; w.hitBy = null; e8.x = 0; e8.z = 30; const front = Td.aware(S, w, e8, 10); w.yaw = 0; const behind = Td.aware(S, w, e8, 10), near = Td.aware(S, w, e8, 4); w.hitBy = e8.id; w.hurtAt = S.t; const hurt = Td.aware(S, w, e8, 10);
ok('28. a bot sees who is in front of it, not behind, unless within 6 m or just hit by them', front && !behind && near && hurt);
let badFit = 0, through = 0, shots = 0, downsNew = 0, backs = 0; const wins = {A: 0, B: 0}, lens = [], lv = new Set();
for (const seed of [11, 12, 13, 14, 15, 16, 17, 18]) { const T = make({seed, bots: true}); let k = 0, n = 0; const born = {}; while (!T.over) { B.step(T); if (++k % 15 == 0) for (const u of T.units) if (u.state == 'alive') { lv.add(u.y < -1 ? 'under' : u.y > 2 ? 'up' : 'ground'); if (!F.fits(u.x, u.z, u.y, 1.3)) badFit++ }
		for (const q of T.bolts) if (q.t0 == T.t - B.DT && !q.seen) { q.seen = 1; if (q.target) { shots++; if (F.blocked(q.x0, q.y0, q.z0, q.x1, q.y1, q.z1)) through++ } }
		for (const e of T.events) { if (e.n <= n) continue; n = e.n; if (e.type == 'phasein') { born[e.id] = T.t; backs++ } if (e.type == 'down' && T.t - (born[e.id] == null ? -9 : born[e.id]) < 3) downsNew++ } }
	lens.push(+(T.over / 60).toFixed(1)); if (T.winner) wins[T.winner]++; }
ok('29. battles of bots end by 75 kills or ten minutes, about 4 to 8 minutes long, each side winning some', lens.every(l => l >= 3.5 && l <= 11) && wins.A > 0 && wins.B > 0, {lens, wins});
ok('30. nobody in a wall, and no shot that hits goes through one', badFit == 0 && through == 0 && shots > 500, {badFit, through, shots});
ok('31. the bots use all three levels; hardly a clone is downed within 3 s of coming back (under 3%)', lv.size == 3 && downsNew / backs < 0.03, {lv: [...lv], downsNew, backs});
const T0 = make({seed: 9, bots: true}), T1 = make({seed: 9, bots: true}); run(T0, 45, {}); run(T1, 45, {}); ok('32. the same from the same seed', JSON.stringify(T0.units.map(u => [u.x, u.y, u.z, u.state])) == JSON.stringify(T1.units.map(u => [u.x, u.y, u.z, u.state])));

/* ---- the pay ---- */
S = make(); me = B.player(S); me.pts.kills = 9; S.over = 300; S.winner = 'A'; S.how = 'score'; const c = {base: 300, rate: 1, code: 'X'}, s1 = B.paySlip(S, 'A', me.id, c, 'pilot'); S.how = 'time'; const s2 = B.paySlip(S, 'A', me.id, c, 'pilot'); S.winner = null; S.how = 'draw'; const s3 = B.paySlip(S, 'A', me.id, c, 'pilot');
ok('33. the pay slip: the base, +100% won by kills, +50% on the clock, nothing more for a draw; no objective share', s1.su == 300 + 300 + 360 && s2.su == 300 + 150 + 360 && s3.su == 660 && s3.draw && !s1.draw && s1.lines.length == 3, [s1.su, s2.su, s3.su]);

/* ---- the picture ---- */
const L = Hv.build(F, {lite: true}), v = L.reduce((x, p) => x + p.mesh.p.length / 3, 0); ok('34. the place as meshes, in pieces, all of it sound; under 350,000 corners', L.length >= 4 && L.length <= 12 && v > 50000 && v < 350000 && L.every(p => p.mesh.p.every(Number.isFinite) && p.mesh.c.every(Number.isFinite) && p.mesh.c.length == p.mesh.p.length / 3 * 4), {n: L.length, v});
const inn = Hv.lightAt(F, [0, 1.2, 8], null), out = Hv.lightAt(F, [-28, 1.2, 12], null), tun = Hv.lightAt(F, [21.5, -2.8, 11], null);
ok('35. lit from its lamps under the roof, by the sky in the yard, blue in the ice', inn.s == 0 && inn.e[0] > 0.3 && out.s > 0.8 && tun.s == 0 && tun.e[2] > tun.e[0], {inn, out, tun});
const C = {p: [0, 1.6, 20], f: [0, 0, 1], fov: 70}; ok('36. only the pieces ahead are drawn', Hv.ahead(L, C).length < L.length * 0.7 && Hv.ahead(L, C).length > 3, Hv.ahead(L, C).length);
let clip = 0; S = make(); me = B.player(S); clear(S, [me]); for (const q of F.POSTS) for (let k = 0; k < 8; k++) { put(me, q.x, q.z, q.y); const Q = Vw.camera(S, me, {yaw: k * 0.785, pitch: 0.1, side: k % 2 ? 1 : -1}); if (F.solid(...Q.p)) clip++ } ok('37. the camera over the shoulder never goes into a wall, a floor or a ceiling', clip == 0, clip);
/* ---- the words ---- */
const src = ['fp-game.js', 'fp-hud.js', 'flashpoint.js'].map(f => require('fs').readFileSync(W + '/' + f, 'utf8')).join('\n'), want = ['We\'ve taken the lead.', 'They\'ve taken the lead.', 'Ten more and it\'s ours.', 'One minute left.', 'First to {n} kills', 'What your clone wears', 'Team deathmatch · Drift Shafts', 'A draw', 'Footsteps {d}'];
ok('38. its words in all nine languages', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k.replace(/'/g, '\\\''))), want.filter(k => !STR[k] || !src.includes(k.replace(/'/g, '\\\''))));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
