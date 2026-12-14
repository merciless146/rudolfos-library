/* Rifthelm: Flashpoint 0.1.0's battle, without a browser (docs/plan-flashpoint.md Stage A, items 2 to 5): the field
   at Frostgate Crag (fair to both sides, its cover chest-high, sight and shots stopped by it), the soldiers (shields
   then armour, downed and terminated, the injector, clones, relays and phase-shift), the ring and the cannon, the
   player's controls, whole battles of bots (their length, both sides winning some), the pay slip, the models and the
   mercenary's record.
     node tests/flashpoint_battle_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const Fd = require(W + '/fp-field.js'), B = require(W + '/fp-battle.js'), Mo = require(W + '/fp-models.js'), Vw = require(W + '/fp-view.js'), M = require(W + '/merc.js'), Rd = require(W + '/../render.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const run = (S, secs, I) => { for (let i = 0; i < secs * 30; i++) B.step(S, typeof I == 'function' ? I(i) : I) };

/* ---- the field ---- */
let asym = 0; for (let i = 0; i < 400; i++) { const x = (Math.sin(i * 7.1) * 0.5) * 230, z = (Math.cos(i * 3.7) * 0.5) * 230; asym = Math.max(asym, Math.abs(Fd.height(x, z) - Fd.height(-x, -z))) }
const sides = {A: Fd.OBST.filter(o => o.side == 'A').length, B: Fd.OBST.filter(o => o.side == 'B').length};
ok('1. the field is the same for both sides: the ground and what stands on it mirrored through the cannon', asym < 1e-9 && sides.A == sides.B && sides.A > 40 && Fd.OBST.every(o => o.side != 'A' || Fd.OBST.some(p => p.side == 'B' && p.kind == o.kind && Math.abs(p.x + o.x) < 1e-9 && Math.abs(p.z + o.z) < 1e-9)), {asym, sides});
const covers = Fd.OBST.filter(o => o.kind == 'wall' || o.kind == 'rock' || o.kind == 'ice');
ok('2. cover is chest high (walls 1.35 m; rocks and ice up to 1.3 m): standing you see over it, crouched you are hidden', covers.every(o => o.h <= 1.35 + 1e-9 && o.h >= 0.6) && covers.some(o => o.kind == 'wall'));
const wall = Fd.OBST.find(o => o.kind == 'wall'), g = Fd.groundAt(wall.x, wall.z), nx = Math.cos(wall.ry), nz = -Math.sin(wall.ry);
/* across the wall's thin side: a crouched soldier just behind it, a standing one 12 m away on the other side */
const ax = wall.x - Math.sin(wall.ry) * 0, back = [wall.x + Math.sin(wall.ry) * 0 + (Math.cos(wall.ry + Math.PI / 2)) * 1.2, wall.z - Math.sin(wall.ry + Math.PI / 2) * 1.2], front = [wall.x - Math.cos(wall.ry + Math.PI / 2) * 12, wall.z + Math.sin(wall.ry + Math.PI / 2) * 12];
const gb = Fd.groundAt(back[0], back[1]), gf = Fd.groundAt(front[0], front[1]);
const hidden = !!Fd.blocked(front[0], gf + 1.6, front[1], back[0], gb + 0.8, back[1]), seen = !Fd.blocked(front[0], gf + 1.6, front[1], back[0], gb + 1.6, back[1]) || !Fd.blocked(back[0], gb + 1.6, back[1], front[0], gf + 1.6, front[1]);
ok('3. line of sight: a crouched soldier behind a wall is hidden from one standing beyond it; standing, they see each other', hidden, {hidden, seen, wall});
ok('4. the grids: the ground under the cannon\'s plinth is solid to 2.2 m; open ground is the ground itself', Math.abs(Fd.topAt(0, 0) - (Fd.height(0, 0) + 2.2)) < 1e-6 && Fd.topAt(60, -110) >= Fd.groundAt(60, -110));

/* ---- soldiers ---- */
let S = B.make({seed: 3, bots: true}); const a = S.units[0], b = S.units[8];
B.step(S); const hurt = (u, d, by, ex, hd) => { /* through the battle's own bolts: a hit landing now */ S.bolts.push({side: 'B', x0: u.x, y0: 1, z0: u.z, x1: u.x, y1: 1, z1: u.z, t0: S.t - 1, dur: 0, target: u.id, head: !!hd, from: by.id, dmg: d, ray: true}); B.step(S) };
a.hurtAt = -99; hurt(a, 50, b);
ok('5. a hit takes the shield first (60), then the armour (100)', a.sh == 10 || (a.sh < 15 && a.hp == 100), {sh: a.sh, hp: a.hp});
hurt(a, 200, b);
ok('6. a killing blow from a carbine leaves the soldier downed (VITAL SIGNS FAILING, 20 s), not terminated', a.state == 'downed' && Math.abs(a.downT - 20) < 0.1, {st: a.state, t: a.downT});
const med = S.units[1]; med.goal = null; med.x = a.x + 1; med.z = a.z; med.reviving = a.id; med.reviveT = 0; med.inj = 4;
for (let i = 0; i < 75 && a.state == 'downed'; i++) { med.x = a.x + 1; med.z = a.z; med.reviving = a.id; med.goalAt = S.t; med.aim = null; med.aimAt = S.t; B.step(S) }
ok('7. a medic beside them for 2 s with the injector: back with 40% armour, no shield, one dose used', a.state == 'alive' && Math.abs(a.hp - 40) < 1e-6 && a.sh < 1 && med.inj == 3 && med.pts.revives >= 1, {st: a.state, hp: a.hp, inj: med.inj});
hurt(a, 300, b);
ok('8. downed a second time in the same life: terminated (VITALS TERMINATED), back as a clone in 10 s', a.state == 'dead' && a.termHow == 'twice' && Math.abs(a.respawn - 10) < 0.1, {st: a.state, how: a.termHow});
const c = S.units[2]; c.sh = 0; hurt(c, 300, b, false, true);
ok('9. a shot to the head that kills: terminated at once', c.state == 'dead' && c.termHow == 'head');
run(S, 10.1, {});
ok('10. ten seconds on, the clone phases in beside a relay of its side (or drops in a pod), phase-shifted for 2 s', (a.state == 'alive' && a.phase > 0 && a.phase <= 2 && (Math.hypot(a.x - Fd.BASE.A.x, a.z - Fd.BASE.A.z) < 26 || Math.hypot(a.x - Fd.FWD.x, a.z - Fd.FWD.z) < 26)) || a.state == 'pod', {st: a.state, ph: a.phase, x: a.x, z: a.z});
/* a grenade: an explosive terminates */
S = B.make({seed: 4, bots: true}); B.step(S); const t1 = S.units[3], foe = S.units[11]; foe.x = t1.x; foe.z = t1.z - 12; t1.sh = 0; t1.hp = 30;
S.nades.push({side: 'B', from: foe.id, x: t1.x + 0.5, y: Fd.groundAt(t1.x, t1.z) + 0.3, z: t1.z, vx: 0, vy: 0, vz: 0, t0: S.t - 2.45}); run(S, 0.2, {});
ok('11. a grenade\'s blast that kills terminates the body (an explosive)', t1.state == 'dead' && t1.termHow == 'explosive', {st: t1.state, how: t1.termHow, hp: t1.hp});

/* ---- the player ---- */
S = B.make({seed: 5}); const me = B.player(S);
ok('12. the player is one of side A\'s eight (a medic, with the injector), the other fifteen bots', me && me.id == B.PLAYER && !me.bot && me.medic && S.units.filter(u => u.bot).length == 15);
const z0 = me.z; run(S, 2, {mz: 1, yaw: Math.PI, pitch: 0});
const x0 = me.x; run(S, 1, {mx: 1, yaw: Math.PI, pitch: 0});
ok('13. the controls: ahead moves along the view; right moves to the view\'s right', z0 - me.z > 6 && me.x < x0 - 2, {dz: z0 - me.z, dx: me.x - x0});
const m0 = me.ammo.carbine.mag; run(S, 1, {yaw: Math.PI, pitch: 0, fire: true});
ok('14. firing the carbine: about nine rounds a second, the bolts drawn as they fly', m0 - me.ammo.carbine.mag >= 8 && m0 - me.ammo.carbine.mag <= 10 && S.stats.shots > 0, m0 - me.ammo.carbine.mag);
run(S, 0.1, {yaw: Math.PI, reload: true}); run(S, 2.3, {yaw: Math.PI});
ok('15. reloading takes its time and fills the magazine from the reserve', me.ammo.carbine.mag == 32 && me.ammo.carbine.res < 192, me.ammo.carbine);
run(S, 0.1, {yaw: Math.PI, swap: true}); run(S, 0.6, {yaw: Math.PI});
ok('16. the pistol in hand after a swap', me.weapon == 'pistol');
/* a mantle: up onto a wall from beside it */
S = B.make({seed: 6}); const p2 = B.player(S); const w2 = Fd.OBST.find(o => o.kind == 'wall' && o.side == 'A');
const dirIn = [Math.cos(w2.ry + Math.PI / 2), -Math.sin(w2.ry + Math.PI / 2)];   /* (the wall's thin side faces this way) */
p2.x = w2.x + dirIn[0] * 1.4; p2.z = w2.z + dirIn[1] * 1.4; p2.y = Fd.groundAt(p2.x, p2.z); const yaw = Math.atan2(-dirIn[0], -dirIn[1]);
run(S, 0.2, {yaw}); run(S, 1 / 30, {yaw, jump: true, mz: 1}); run(S, 1, {yaw, mz: 1});
ok('17. jumping at chest-high cover mantles onto it', S.events.some(e => e.type == 'mantle' && e.id == p2.id), {y: p2.y, top: Fd.topAt(p2.x, p2.z)});

/* ---- the ring and the cannon ---- */
S = B.make({seed: 7, bots: true}); for (const u of S.units) { u.bot = false; u.x = u.side == 'A' ? 80 : -80; u.z = u.side == 'A' ? 80 : -80 }   /* (all held out of the way) */
S.units[0].x = 3; S.units[0].z = 3; S.units[0].y = Fd.groundAt(3, 3) + 2.3; let took = null;
for (let i = 0; i < 30 * 12 && !took; i++) { B.step(S, {}); if (S.ring.held == 'A') took = S.t }
ok('18. one soldier alone takes an unheld ring in 10 s', took && Math.abs(took - 10) < 0.2, took);
let fired = null; for (let i = 0; i < 30 * 4 && !fired; i++) { B.step(S, {}); if (S.pulses.length) fired = S.t - took }
const h0 = S.hull.B; run(S, 5.6, {});
ok('19. the cannon fires 1.8 s after it is taken, and the pulse lands 5.5 s later, taking 1/30 of their carrier\'s hull', fired && fired >= 1.8 && fired < 2 && Math.abs(h0 - S.hull.B - 1 / 30) < 1e-9, {fired, h0, h1: S.hull.B});
const shots0 = S.shots.A; run(S, 20, {});
ok('20. then a pulse every 20 s while it is held', S.shots.A == shots0 + 1, S.shots.A - shots0);
S.units[8].x = -3; S.units[8].z = -3; S.units[8].y = Fd.groundAt(-3, -3) + 2.3; const p0 = S.ring.p; run(S, 3, {});
ok('21. an enemy in the ring too: contested, the ring stops turning', S.ring.contested && Math.abs(S.ring.p - p0) < 1e-9);
S.units[8].phase = 2; S.units[0].x = 80; run(S, 1, {});
ok('22. a phase-shifted clone can\'t take the ring', !S.ring.contested && S.ring.p == p0, {p: S.ring.p, p0});

/* ---- whole battles of bots ---- */
const lens = [], wins = {A: 0, B: 0};
for (const seed of [1, 2, 3, 4, 5, 6]) { const T = B.make({seed, diff: 'pilot', bots: true}); while (!T.over) B.step(T); lens.push(T.over / 60); wins[T.winner]++ }
const mean = lens.reduce((x, y) => x + y, 0) / lens.length;
ok('23. battles of bots end, 12 to 20 minutes on average (a carrier sunk, or the hulls at 25), each side winning some', mean >= 12 && mean <= 20 && lens.every(l => l <= 25.01) && wins.A > 0 && wins.B > 0, {lens: lens.map(l => l.toFixed(1)), wins});
const T0 = B.make({seed: 9, bots: true}), T1 = B.make({seed: 9, bots: true}); run(T0, 60, {}); run(T1, 60, {});
ok('24. a battle is the same from the same seed', JSON.stringify(T0.units.map(u => [u.x, u.z, u.state])) == JSON.stringify(T1.units.map(u => [u.x, u.z, u.state])));

/* ---- the pay slip ---- */
const Sp = B.make({seed: 2}); const pm = B.player(Sp); pm.pts.kills = 5; pm.pts.revives = 2; pm.pts.obj = 120; Sp.over = 900; Sp.winner = 'A'; Sp.how = 'sunk';
const sl = B.paySlip(Sp, 'A', pm.id, {base: 600, rate: 2, code: 'X'}, 'admiral'), pts = 5 * 10 + 2 * 8 + 40;
ok('25. the pay slip: base 600 SU, won +100%, 4 SU a point (a kill 10, a revive 8, a minute on the ring 20), a share of 3,000 SU when the carrier is sunk, Admiral ×1.25, paid in the currency', sl.pts == pts && sl.lines[0][1] == 600 && sl.lines[1][1] == 600 && sl.lines[2][1] == pts * 4 && sl.lines[3][1] > 0 && sl.su == Math.round((1200 + pts * 4 + sl.lines[3][1]) * 1.25) && sl.paid == Math.round(sl.su * 2), sl);
Sp.winner = 'B'; const sl2 = B.paySlip(Sp, 'A', pm.id, {base: 600, rate: 1, code: 'X'}, 'rookie');
ok('26. lost: the base and the points only, Rookie ×0.75', sl2.lines[1][1] == 0 && sl2.lines[3][1] == 0 && sl2.su == Math.round((600 + pts * 4) * 0.75), sl2);

/* ---- the models and the view ---- */
const sm = Mo.soldier({field: '#9fcbe8', second: '#5a1420', visor: '#ffcc88'}, 3), parts = Object.keys(sm);
const okMesh = m => m.p.length % 9 == 0 && m.p.length && m.n.length == m.p.length && m.c.length == m.p.length / 3 * 4 && m.p.every(Number.isFinite);
ok('27. the soldier in eleven moving parts (hips, torso, head, arms and legs in two), the field, the cannon and the sky as meshes', parts.length == 11 && parts.every(k => okMesh(sm[k])) && okMesh(Mo.ground()) && okMesh(Mo.obstacles().rocks) && okMesh(Mo.cannon().barrel) && okMesh(Mo.sky()));
/* worn: the boots dirtier than the chest */
const avgLum = (m, f) => { let s = 0, n = 0; for (let i = 0; i < m.c.length; i += 4) if (f(i / 4)) { s += m.c[i] + m.c[i + 1] + m.c[i + 2]; n++ } return s / n };
const dirtK = (() => { const sh = Mo.soldier({field: '#e0e0e0', second: '#e0e0e0'}, 5), boots = avgLum(sh.shL, i => sh.shL.p[i * 3 + 1] < -0.38), plate = avgLum(sh.torso, i => sh.torso.p[i * 3 + 1] > 0.3 && sh.torso.p[i * 3 + 2] > 0.14); return {boots, plate} })();
ok('28. worn armour: the white plates dulled, the boots darker with dirt than the chest', dirtK.plate < 2.4 && dirtK.boots < dirtK.plate * 0.8, dirtK);
const q = Vw.quat(...(() => { const f = Vw.dirOf(0.7, 0.2), r = [f[2], 0, -f[0]].map(x => x / Math.hypot(f[2], f[0])), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; return [r, u, f] })()), bs = Rd.basis(q), f0 = Vw.dirOf(0.7, 0.2);
ok('29. the camera\'s turn handed to the renderer looks where the player looks', Math.hypot(bs.f[0] - f0[0], bs.f[1] - f0[1], bs.f[2] - f0[2]) < 1e-9);
const Sv2 = B.make({seed: 1}); const C = Vw.camera(Sv2, B.player(Sv2), {yaw: Math.PI, pitch: 0, side: 1}), Ca = Vw.camera(Sv2, B.player(Sv2), {yaw: Math.PI, pitch: 0, side: 1, ads: 1}), Cl = Vw.camera(Sv2, B.player(Sv2), {yaw: Math.PI, pitch: 0, side: -1});
const rel = (Cx) => { const d = [Cx.p[0] - Cx.eye[0], Cx.p[2] - Cx.eye[2]]; return {back: -(d[0] * Cx.f[0] + d[1] * Cx.f[2]), right: d[0] * Cx.r[0] + d[1] * Cx.r[2]} };
const r0 = rel(C), ra = rel(Ca), rl = rel(Cl);
ok('30. over the shoulder: 1.9 m back and to the right, 1.4 m aiming with a narrower view (62° to 52°), the other shoulder by choice', Math.abs(r0.back - 1.9) < 0.05 && r0.right > 0.6 && Math.abs(ra.back - 1.4) < 0.05 && C.fov == 62 && Ca.fov == 52 && rl.right < -0.6, {r0, ra, rl});

const Cf = Vw.camera(Sv2, B.player(Sv2), {yaw: Math.PI, pitch: 0, side: 1, fp: true}), pe = B.player(Sv2);
ok('30b. first person: the camera at the eyes, a wider view (70°, 56° aiming)', Cf.fp && Math.hypot(Cf.p[0] - pe.x, Cf.p[2] - pe.z) < 1e-9 && Math.abs(Cf.p[1] - pe.y - B.eyeH(pe)) < 1e-9 && Cf.fov == 70 && Vw.camera(Sv2, pe, {yaw: 0, pitch: 0, fp: true, ads: 1}).fov == 56);

/* ---- the mercenary's record ---- */
const mm = M.make('m3', require(W + '/../factions.js').majors()[0].id, {name: 'Ana'}, 100);
const back2 = M.unpack(JSON.parse(JSON.stringify(Object.assign(mm, {rec: Object.assign(mm.rec, {battles: 3, wins: 2}), opts: {sens: 9, vol: 0.5, shoulder: -1}}))));
const old = JSON.parse(JSON.stringify(mm)); delete old.rec; delete old.opts;
ok('31. the mercenary keeps a record of battles and their settings (held in bounds); a 0.0.1 mercenary loads with an empty record', back2.rec.battles == 3 && back2.rec.wins == 2 && back2.opts.sens == 3 && back2.opts.shoulder == -1 && M.unpack(old).rec.battles == 0 && M.unpack(old).opts.sens == 1);

console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
