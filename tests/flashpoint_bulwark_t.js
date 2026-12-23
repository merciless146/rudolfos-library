/* Rifthelm: Flashpoint 0.14.0's Bulwark, without a browser (docs/plan-flashpoint.md Part 4b; Stage B, item 9's fifth part): Corewatch
   Beacon (its roads from the tear to the anchor, its posts, its levels); the squad and the waves (sized to it, their leaders, the break,
   Ready); the Riftborn (each kind's size and body, their steps along the roads, shells and plates, the Swellback's burst, the
   Hivewalker and its brood); the seed (carried, dropped, taken up by the nearest, home again, planted: a wave lost and fought again,
   three and the mission lost); the residue (drifting to the squad, shared, taken back with a lost wave) and the quartermaster's
   upgrades for the mission only; whole missions of the squad's bots, the waves growing with the squad; the pay slip; the meshes; the
   words.
     node tests/flashpoint_bulwark_t.js        (FAST=1: fewer whole missions) */
const path = require('path'), fs = require('fs'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const H = require(W + '/fp-halls.js'), B = require(W + '/fp-battle.js'), Bw = require(W + '/fp-bulwark.js'), Rf = require(W + '/fp-rift.js'), Gr = require(W + '/fp-gear.js'), STR = require(W + '/fp-strings.js'), Hv = require(W + '/fp-hallview.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const F = H.field('corewatch'), N = F.nav;
const make = o => B.make(Object.assign({seed: 1, mode: 'bulwark', field: 'corewatch', bots: true, squad: 1, quick: true}, o));
const run = (S, secs, I) => { for (let i = 0; i < secs * 30 && !S.over; i++) B.step(S, I) };
const quiet = S => { for (const u of S.units) if (u.rift) { u.state = 'dead'; u.goneAt = 0 } S.bw.queue = [] };

/* ---- the place ---- */
const A = N.nodeAt(F.ANCHOR.x, F.ANCHOR.z - F.ANCHOR.r, 0), D = N.wayTo(A), tear = F.RELAYS.find(r => r.side == 'B');
ok('1. Corewatch Beacon: 64 by 110 m, the beacon at the north end, Core Security\'s three relays behind it, the tear at the south', F.HX * 2 == 64 && F.HZ * 2 == 110 && F.ANCHOR.z > 30 && F.RELAYS.filter(r => r.side == 'A').length == 3 && tear && tear.z < -40 && F.QM && F.QM.z > F.ANCHOR.z);
const roads = Object.entries(F.ROADS).map(([k, pts]) => ({k, d: pts.map(p => D[N.nodeAt(p[0], p[1], 0)])}));
ok('2. three roads from the tear to the beacon (two by the gates, one by the sally port), every point on them walked to it, each nearer than the last', roads.length == 3 && roads.every(r => r.d.every(x => x < 1e8) && r.d.every((x, i) => i == 0 || x < r.d[i - 1])) && D[tear.node] < 100, roads);
const lv = {}; for (const p of F.POSTS) lv[p.level] = (lv[p.level] || 0) + 1;
ok('3. posts for the squad on every level (the wall walked on, the bunker\'s roof, the gantry, the outpost\'s), all reached', F.POSTS.length >= 30 && lv.up >= 10 && F.POSTS.every(p => D[p.node] < 1e8), lv);
ok('4. the wall stops sight but at its sally port, its gates once broken (0.35.0: closed, they stop it too) and over its parapet\'s crenels; the bunker\'s windows let it through', !!F.blocked(-8, 1.6, -8, -8, 1.6, 2) && !!F.blocked(-19, 1.6, -10, -19, 1.6, 5) && (F.setBroken('gateL', true), !F.blocked(-19, 1.6, -10, -19, 1.6, 5)) && (F.setBroken('gateL', false), true) && !F.blocked(0, 1.6, -10, 0, 1.6, 5) && !F.blocked(-20, 1.6, 17, -20, 1.6, 21) && !!F.blocked(-26, 1.6, 17, -26, 1.6, 22));
/* ---- the squad and the waves ---- */
let S = make({squad: 3});
ok('5. the squad alone, three of Core Security, each in a fitting their suit is made from (the medium assault frame\'s stock fit; its numbers as fp-gear.js makes them)', S.units.length == 3 && S.units.every(u => !u.rift && u.side == 'A' && u.fitting && u.suit.hp == Gr.derive(u.fitting).hp) && S.bw.squad == 3);
const q1 = Bw.queueOf(make({squad: 1}), 1), q3 = Bw.queueOf(S, 1), q6 = Bw.queueOf(make({squad: 6}), 5);
ok('6. the waves grow with the squad (a squad of three meets 2.6 times what one does: 70% of each count for one, 55% more for each more); the second wave led by a Carapace, the last by the Hivewalker', q3.length > q1.length * 2.3 && q3.length < q1.length * 2.9 && q1[0] == 'carapace' && q6[0] == 'hivewalker' && Bw.WAVES.length == 6, {q1: q1.length, q3: q3.length});
S = make({squad: 1, quick: false, bots: false}); run(S, 5);
ok('7. a break of 45 s before the first wave; a squad called ready brings it at once', S.bw.phase == 'break' && Math.abs(S.bw.breakT - 40) < 0.1 && (S.bw.ready[S.units[0].id] = true, run(S, 0.2), S.bw.phase == 'wave'));
run(S, 4); const out = S.units.filter(u => u.rift), came = S.events.filter(e => e.type == 'riftin');
ok('8. the wave comes out of the tear a few at a time, the Seedbearer first with the seed', out.length >= 2 && out.length <= 6 && out[0].kind == 'seedbearer' && S.bw.seed.state == 'carried' && S.bw.seed.by == out[0].id && came.every(e => Math.hypot(e.x - tear.x, e.z - tear.z) < 14), out.map(u => u.kind));
/* ---- the Riftborn ---- */
const sizes = Object.entries(Bw.KINDS).map(([k, K]) => [k, K.h]);
ok('9. each kind its own size, 0.7 m (Skitters) to 22 m (the Hivewalker), the girth to match; their bodies too (a Skitter low and long)', Bw.KINDS.skitter.h == 0.7 && Bw.KINDS.carapace.h == 3.6 && Bw.KINDS.hivewalker.h == 22 && (() => { const u = Bw.spawnRift(S, 'skitter', S.api, {x: 0, z: 0, y: 0}), b = B.bodyOf(u); return b.a[1] < 0.5 && Math.abs(b.a[2] - b.b[2]) > 0.3 })(), sizes);
quiet(S); const sh = Bw.spawnRift(S, 'shardling', S.api, null); let far = -1e9; for (let i = 0; i < 30 * 20; i++) { B.step(S); far = Math.max(far, sh.z) }
ok('10. one of them walks its road from the tear towards the beacon', far > -20, {far, wp: sh.wp, road: sh.road});
/* shells and plates */
quiet(S); const me = S.units[0], ph = Bw.spawnRift(S, 'plateholder', S.api, {x: 0, z: 0, y: 0}); ph.yaw = 0; me.x = 0; me.z = 6; const front = Bw.taken(S, ph, 20, me.id, false, 'carbine', S.api); me.z = -6; const back = Bw.taken(S, ph, 20, me.id, false, 'carbine', S.api);
me.z = 3; Bw.bashed(S, ph, S.api); const afterBash = Bw.taken(S, ph, 20, me.id, false, 'carbine', S.api);
ok('11. a Plateholder\'s shell stops shots from in front, not from behind; a bash knocks it loose (it lies there, and it goes back for it)', front == 0 && back == 20 && !ph.shell && afterBash == 20 && S.bw.shells.length == 1);
for (let i = 0; i < 30 * 8 && !ph.shell; i++) B.step(S); ok('12. ...and takes it up again', ph.shell || ph.state != 'alive', {shell: ph.shell, state: ph.state});
const ca = Bw.spawnRift(S, 'carapace', S.api, {x: 6, z: 0, y: 0}), p0 = ca.plates, pulse = Bw.taken(S, ca, 100, me.id, false, 'carbine', S.api), worn = p0 - ca.plates, gat = Bw.taken(S, ca, 100, me.id, false, 'rotary', S.api);
ok('13. the Carapace\'s plates: pulse fire mostly glances off and wears them slowly, a gatling\'s cracks them three times as fast and gets more through', pulse == 25 && worn == 50 && gat == 40 && p0 - ca.plates == 210, {pulse, worn, gat, plates: ca.plates});
ca.plates = 1; Bw.taken(S, ca, 10, me.id, true, null, S.api); ok('14. once cracked, everything gets through', ca.plates == 0 && Bw.taken(S, ca, 30, me.id, false, 'carbine', S.api) == 30);
/* the Swellback's burst */
quiet(S); const sw = Bw.spawnRift(S, 'swellback', S.api, {x: 0, z: 0, y: 0}), sk = Bw.spawnRift(S, 'skitter', S.api, {x: 2, z: 0, y: 0}); me.x = 0; me.z = 3; me.y = 0; me.hp = me.suit.hp; me.sh = me.suit.sh; me.phase = 0; me.state = 'alive';
const h0 = me.hp + me.sh; S.api.hurt(S, sw, 1e4, me.id, false, false, 'carbine');
ok('15. a Swellback bursts when it falls, hurting the squad and the Riftborn near it alike', sw.state == 'dead' && sk.state == 'dead' && me.hp + me.sh < h0 - 40, {me: me.hp + me.sh, h0, sk: sk.state});
/* the Hivewalker and its brood */
quiet(S); const hw = Bw.spawnRift(S, 'hivewalker', S.api, null); const hp0 = hw.hp; let brood = 0; for (let i = 0; i < 30 * 14; i++) { const n0 = S.units.length; B.step(S); brood += S.events.filter(e => e.type == 'brood' && e.t > S.t - B.DT * 1.5).length > 0 ? 1 : 0 }
ok('16. the Hivewalker: its strength by the squad, a gate\'s road, at a steady 1 m/s (nothing slows it), Skitters dropping from its belly', hp0 == Bw.KINDS.hivewalker.hp * (0.4 + 0.6) && (hw.road == 'left' || hw.road == 'right') && hw.z > tear.z + 10 && hw.z < tear.z + 20 && S.units.filter(u => u.kind == 'skitter' && u.state == 'alive').length >= 2, {z: hw.z, road: hw.road});
hw.x = F.ANCHOR.x; hw.z = F.ANCHOR.z - 6; run(S, 0.2); ok('17. ...and if it reaches the beacon, the mission is lost', S.over && S.winner == 'B' && S.how == 'walker');
/* ---- the seed ---- */
S = make({squad: 1}); run(S, 4); let sb = S.units.find(u => u.kind == 'seedbearer'); S.api.hurt(S, sb, 1e4, S.units[0].id, false, false, 'carbine');
ok('18. the Seedbearer down: the seed drops where it fell', S.bw.seed.state == 'dropped' && Math.hypot(S.bw.seed.x - sb.x, S.bw.seed.z - sb.z) < 0.01);
let taker = null; for (let i = 0; i < 30 * 20 && S.bw.seed.state == 'dropped'; i++) { B.step(S); if (S.bw.seed.claim) taker = taker || S.bw.seed.claim }
const carrier = B.byId(S, S.bw.seed.by);
ok('19. the nearest of them goes to it and, after 1.5 s beside it, takes it up (no giant ever does); it goes no faster than 1.6 m/s', S.bw.seed.state == 'carried' && carrier && !Bw.KINDS[carrier.kind].giant && taker == carrier.id && Bw.CARRY == 1.6 && Bw.TAKE == 1.5, {state: S.bw.seed.state, kind: carrier && carrier.kind});
quiet(S); const keep = Bw.spawnRift(S, 'skitter', S.api, {x: 25, z: 45, y: 0}); keep.thinkAt = 1e9; S.bw.seed.state = 'dropped'; S.bw.seed.t = S.t - 30; S.bw.seed.claim = null; Bw.tick(S, S.api); Bw.tick(S, S.api);
ok('20. left alone 25 s, the seed goes home and a new Seedbearer brings it', S.bw.seed.state == 'carried' && B.byId(S, S.bw.seed.by).kind == 'seedbearer');
/* planted: the wave lost, its residue taken back, the same wave again; three times, the mission */
S = make({squad: 1, bots: false}); run(S, 4); const u0 = S.units[0], res0 = u0.res; u0.x = 20; u0.z = 50; for (const u of S.units) if (u.rift && !u.seed) { u.state = 'dead'; u.goneAt = 0 } u0.res += 80;
sb = B.byId(S, S.bw.seed.by); sb.x = F.ANCHOR.x; sb.z = F.ANCHOR.z - 3; run(S, 4); const planting = S.bw.seed.state; run(S, 1.5);
ok('21. at the beacon its carrier plants the seed in 5 s: the wave lost, the Riftborn recalled, the residue gathered in it taken back; a break, then the same wave', planting == 'planting' && S.bw.lost == 1 && S.bw.phase == 'break' && S.bw.wave == 0 && u0.res == res0 && !S.units.some(u => u.rift && u.state == 'alive'), {planting, lost: S.bw.lost, phase: S.bw.phase, res: u0.res, res0});
for (let k = 0; k < 2; k++) { S.bw.ready[u0.id] = true; run(S, 3.5); const c = B.byId(S, S.bw.seed && S.bw.seed.by); if (c) { c.x = F.ANCHOR.x; c.z = F.ANCHOR.z - 3 } run(S, 6) }
ok('22. three waves lost, and the mission is', S.over && S.winner == 'B' && S.how == 'planted' && S.bw.lost == 3, {lost: S.bw.lost, over: S.over});
/* ---- residue and the quartermaster ---- */
S = make({squad: 2}); run(S, 4); quiet(S); const keep2 = Bw.spawnRift(S, 'skitter', S.api, {x: 25, z: -45, y: 0}); keep2.thinkAt = 1e9; const [a1, a0] = S.units; const k1 = Bw.spawnRift(S, 'shardling', S.api, {x: a1.x + 4, z: a1.z, y: a1.y}); const r0 = a1.res; S.api.hurt(S, k1, 1e4, a1.id, false, false, 'carbine'); run(S, 2);
ok('23. a Riftborn fallen leaves its residue, drifting to the nearest of the squad within 8 m, and each member gets the whole of it', a1.res - r0 == Bw.KINDS.shardling.residue && a0.res - r0 == Bw.KINDS.shardling.residue && !S.bw.motes.length, {a1: a1.res, a0: a0.res, r0});
S.bw.phase = 'break'; a1.res = 1000; const before = Gr.derive(a1.fitting), list = Bw.offers(a1), cell = list.find(x => x.slot == 'core.cell');
const bought = Bw.buy(S, a1, 'core.cell', S.api), after = a1.suit;
ok('24. the quartermaster offers each module worn below Prototype, one tier up for residue; bought, the suit is made again from the fitting (more power), Core Security\'s make', list.length >= 10 && cell && cell.to == 'adv' && cell.cost == 110 && bought && a1.res == 890 && after.power.cap > before.power.cap && a1.fitting.cores.cell.maker == 'core' && a1.hp == after.hp, {n: list.length, cell});
ok('25. ...only between waves, only what can be paid for, and never past Prototype', (S.bw.phase = 'wave', !Bw.buy(S, a1, 'core.servos', S.api)) && (S.bw.phase = 'break', a1.res = 5, !Bw.buy(S, a1, 'core.servos', S.api)) && (a1.res = 1e4, Bw.buy(S, a1, 'core.cell', S.api) && !Bw.offers(a1).some(x => x.slot == 'core.cell')));
ok('26. the player\'s fitting is a copy: the mercenary\'s own is never touched', (() => { const f = Gr.stockFit('medium-assault'), T = make({bots: false, fitting: f, suit: Gr.derive(f)}), p = B.player(T); T.bw.phase = 'break'; p.res = 1e4; Bw.buy(T, p, 'frame', T.api); return p.fitting.frame.tier == 'adv' && f.frame.tier != 'adv' })());
/* ---- whole missions ---- */
const many = (n, seeds) => seeds.map(sd => { const T = make({squad: n, seed: sd}); let k = 0, inWall = 0; while (!T.over && k < 30 * 60 * 45) { B.step(T); k++; if (k % 60 == 0) for (const u of T.units) if (u.state == 'alive' && !u.rift && u.onGround && !F.fits(u.x, u.z, u.y, 1.3)) inWall++ } return {w: T.winner, won: T.bw.wavesWon, min: T.t / 60, inWall, buys: T.units.filter(u => !u.rift).reduce((a, u) => a + (u.bought || []).length, 0)} });
const fast = !!process.env.FAST, M4 = many(4, fast ? [10, 11] : [10, 11, 12, 13]), M1 = many(1, fast ? [10] : [10, 11, 12, 13]);
ok('27. missions of the squad\'s bots end, won or lost, in 6 to 30 minutes, nobody of the squad standing in a wall, their residue spent between waves', M4.concat(M1).every(r => r.w && r.min > 6 && r.min < 30 && r.inWall == 0 && r.buys > 0), {M4, M1});
ok('28. a squad of four holds the beacon more often than not, and gets further than one alone', M4.filter(r => r.w == 'A').length >= M4.length / 2 && M4.reduce((a, r) => a + r.won, 0) / M4.length >= M1.reduce((a, r) => a + r.won, 0) / M1.length, {four: M4.map(r => r.won), one: M1.map(r => r.won)});
/* ---- (0.20.2, the owner, 2026-12-19) Core Security's soldiers in the empty slots, to make playing alone feasible ---- */
{ const N = make({squad: 1, npc: 3, bots: false}), npcs = N.units.filter(u => u.npc), me = N.units[0];
  ok('29a. three CoreSec soldiers after the player (bots, in stock fittings, one a support frame), no more than the six slots hold', N.units.length == 4 && npcs.length == 3 && !me.npc && npcs.every(u => u.bot && u.fitting) && npcs.some(u => Bw.support(u)) && make({squad: 5, npc: 3}).units.length == 6);
  ok('29b. the waves grow by half a member for each of them', N.bw.squad == 1 + 3 * Bw.NPC_K && Bw.queueOf(N, 1).length > Bw.queueOf(make({squad: 1}), 1).length && Bw.queueOf(N, 1).length < Bw.queueOf(make({squad: 4}), 1).length);
  const run1 = (npc, sd, idle) => { const T = make({squad: 1, npc, seed: sd}); if (idle) { T.units[0].bot = false; T.units[0].x = 0; T.units[0].z = 95 } let k = 0; while (!T.over && k < 30 * 60 * 45) { B.step(T); k++ } return {w: T.winner, won: T.bw.wavesWon, buys: T.units.filter(u => u.npc).reduce((a, u) => a + (u.bought || []).length, 0)} };
  const W3 = [10, 11].map(sd => run1(3, sd)), I3 = [10, 11].map(sd => run1(3, sd, true));
  ok('29c. with them a lone member holds the beacon; never upgraded; on their own (the player idle), they lose', W3.every(r => r.w == 'A' && r.buys == 0) && I3.every(r => r.w == 'B'), {W3, I3}); }
/* ---- the pay slip ---- */
const T = make({squad: 1}); T.bw.wavesWon = 3; T.over = 1; T.winner = 'B'; const slip = B.paySlip(T, 'A', T.units[0].id, {base: 900, rate: 1, code: 'X'}, 'pilot');
ok('29. the pay slip: the base, a sixth more for each wave held, the result, the points', slip.lines.map(l => l[0]).join() == 'base,waves,result,perf' && slip.lines[1][1] == 450 && slip.lines[2][1] == 0 && slip.rank == 1, slip.lines);
/* ---- what they look like ---- */
const looks = Object.keys(Rf.LOOKS), bad = []; for (const k of looks) { const P2 = Rf.made(k); for (const [n, m] of Object.entries(P2)) if (!m.p.every(Number.isFinite) || m.p.length < 9) bad.push(k + ':' + n);
	const K = Bw.KINDS[k] || Bw.KINDS.shardling, u = {look: k, kind: k, h: K.h, r: K.r, x: 0, y: 0, z: 0, yaw: 1, walk: 2, vx: 1, vz: 0, i: 1, shell: !!K.shell, plates: K.plates || 0, seed: k == 'seedbearer'};
	for (const dead of [null, 1]) for (const q of Rf.pose(u, {t: 1, aimAt: [3, 1, 3], vein: K.vein, dead})) if (!q.pos.every(Number.isFinite) || !q.rot.every(Number.isFinite)) bad.push(k + ':pose:' + q.part) }
ok('30. each look\'s parts made, and posed walking, aiming and dying, all sound; the Plateholder with its shell, the Carapace with its plates, the Shardling with its palms', !bad.length && Rf.made('plateholder').shell && Rf.made('carapace').plate && Rf.made('shardling').palm, bad);
const L = Hv.build(F, {lite: true}), v = L.reduce((x, p) => x + p.mesh.p.length / 3, 0);
ok('31. Corewatch Beacon as meshes, in pieces, sound, under 350,000 corners', L.length >= 4 && L.length <= 12 && v > 40000 && v < 350000 && L.every(p => p.mesh.p.every(Number.isFinite)), v);
/* ---- the words ---- */
const want = ['Core Security', 'The Riftborn', 'Bulwark · Corewatch Beacon', 'Quartermaster', 'Wave {n} of {of}: the Riftborn are coming.', 'The seed is down: keep them from taking it up.', 'Hivewalker', 'Waves held: {w} of {n}', 'Rift residue: {n}. What you buy here is for this mission only.', 'The seed is being planted: {p}%'];
const src = ['flashpoint.js', 'fp-game.js', 'fp-hud.js'].map(f => fs.readFileSync(path.join(W, f), 'utf8')).join('\n');
ok('32. its words in all nine languages, and used', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k.replace(/'/g, "\\'"))), want.filter(k => !STR[k]));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
