/* Rifthelm: Flashpoint 0.6.0's bodies, without a browser (docs/plan-flashpoint.md Part 2b, items 1 to 4 and 8): the
   three peoples and three frames (their proportions and parts), the split body (legs to the movement, the upper body
   to the aim, legs turning under a standing soldier, backpedalling), arms that reach the weapon's grips in every pose,
   crouching, a jump's tuck, three deaths, dirt by kind and step from the boots up, and dirt kept by the battle (a new
   clone clean, a revive keeping it, looks only).
     node tests/flashpoint_body_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const Bd = require(W + '/fp-body.js'), B = require(W + '/fp-battle.js'), Mo = require(W + '/fp-models.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const app = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
const add = (a, b) => a.map((x, i) => x + b[i]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const cols = {field: '#9fcbe8', second: '#5a1420', visor: '#ffcc66'};
/* ---- peoples and frames ---- */
const sk = (b, s) => Bd.skel(b, s), L = sk('light', 'medium'), M = sk('balanced', 'medium'), H = sk('heavy', 'medium'), HH = sk('balanced', 'heavy'), LL = sk('balanced', 'light');
ok('1. the three peoples: the light-built taller and slimmer, the heavy-built shorter and broader, than the balanced', L.height > M.height && L.w < M.w && L.l < M.l && H.height < M.height && H.w > M.w && H.l > M.l, {L: L.height, M: M.height, H: H.height});
ok('2. the frames: a heavy battlesuit bigger and broader, a light frame slimmer', HH.height > M.height && HH.w > M.w && LL.w < M.w);
let bad = null, tris = {}; for (const b of ['light', 'balanced', 'heavy']) for (const s of ['light', 'medium', 'heavy']) { const Pb = Bd.body({build: b, size: s, cols, seed: 4}); for (const k of Bd.PARTS) { const m = Pb[k]; if (!m || !m.p.length || m.p.length % 9 || m.p.some(x => !Number.isFinite(x)) || m.c.length != m.p.length / 3 * 4) bad = [b, s, k] } tris[b + '/' + s] = Bd.PARTS.reduce((a, k) => a + Pb[k].p.length / 9, 0) }
ok('3. every people in every frame builds its eleven parts', !bad, bad);
ok('4. a heavy frame carries more (braces, bigger pack) than a light one; the light-built wear their wings folded', tris['balanced/heavy'] > tris['balanced/light'] && tris['light/medium'] > tris['balanced/medium'], tris);
/* ---- the arms reach the grips ---- */
const hand = (p, s, K) => { const la = p.parts.find(q => q.part == 'la' + s); return add(la.pos, app(la.rot, [0, -K.la, 0])) };
let worst = 0; for (const b of ['light', 'balanced', 'heavy']) for (const pitch of [-0.6, 0, 0.5, 1.0]) for (const yaw of [0, 1.3, -2.5]) for (const vx of [0, 3]) {
	const K = sk(b, 'medium'), u = {yaw, pitch, vx, vz: 1, walk: 1.3, state: 'alive', onGround: true, i: 2, hurtAt: -9}, p = Bd.pose(u, {}, K, Mo.GUNS.carbine, {}, 2, 0);
	const fz = Math.min(0.34, Mo.GUNS.carbine.mz * 0.55), fore = add(p.gun.pos, app(p.gun.rot, [0, -0.04, fz]));   /* (the grips, wherever the weapon is held) */
	worst = Math.max(worst, dist(hand(p, 'R', K), p.gun.pos), dist(hand(p, 'L', K), fore)) }
ok('5. both hands on the weapon (the grip and the foregrip) for every people, aim, heading and stride: within 3 cm', worst < 0.03, worst);
/* ---- the split body ---- */
const K = M, fwd = r => app(r, [0, 0, 1]), yawOf = v => Math.atan2(v[0], v[2]), dyaw = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
let st = {}, p = Bd.pose({yaw: 0, pitch: 0, vx: 4, vz: 0, walk: 1, state: 'alive', onGround: true, i: 0}, st, K, Mo.GUNS.carbine, {}, 1, 0);
const legs = yawOf(fwd(p.parts.find(q => q.part == 'hips').rot)), chest = yawOf(fwd(p.parts.find(q => q.part == 'torso').rot));
ok('6. strafing: the legs turn towards the movement, the upper body stays on the aim', dyaw(legs, 0) > 0.8 && dyaw(chest, 0) < 0.05, {legs, chest});
st = {}; p = Bd.pose({yaw: 0, pitch: 0, vx: 0, vz: -4, walk: 1, state: 'alive', onGround: true, i: 0}, st, K, Mo.GUNS.carbine, {}, 1, 0);
ok('7. moving backwards: backpedalling, the legs still facing the aim', dyaw(yawOf(fwd(p.parts.find(q => q.part == 'hips').rot)), 0) < 0.1);
st = {leg: 0}; Bd.pose({yaw: 1.8, pitch: 0, vx: 0, vz: 0, walk: 0, state: 'alive', onGround: true, i: 0}, st, K, Mo.GUNS.carbine, {}, 1, 0);
ok('8. standing, the aim turned far: the legs step round under it', dyaw(st.leg, 1.8) < 0.65, st.leg);
const hipY = u => Bd.pose(u, {}, K, Mo.GUNS.carbine, {}, 1, 0).parts.find(q => q.part == 'hips').pos[1];
const base = {yaw: 0, pitch: 0, vx: 0, vz: 0, walk: 0, state: 'alive', onGround: true, i: 0};
ok('9. crouching lowers the hips by about 0.38 m; in the air the knees tuck', Math.abs(hipY(base) - hipY(Object.assign({}, base, {crouch: true})) - 0.38) < 0.01 && Bd.pose(Object.assign({}, base, {onGround: false}), {}, K, Mo.GUNS.carbine, {}, 1, 0).parts.find(q => q.part == 'thR').rot[4] < 0.75);
const deaths = new Set(); for (let i = 0; i < 12; i++) { const s2 = {}; Bd.pose({yaw: 0, pitch: 0, vx: 0, vz: 0, walk: 0, state: 'dead', fall: 1, termAt: 10 + i * 1.37, termHow: 'head', i}, s2, K, Mo.GUNS.carbine, {}, 12, 0); deaths.add(s2.death) }
ok('10. three deaths: back, forward, and onto a side', deaths.size == 3, [...deaths]);
const rl = {yaw: 0, pitch: 0, vx: 0, vz: 0, walk: 0, state: 'alive', onGround: true, i: 0, reload: 1}, pr = Bd.pose(rl, {}, K, Mo.GUNS.carbine, {}, 1, 0), pn = Bd.pose(base, {}, K, Mo.GUNS.carbine, {}, 1, 0);
ok('11. reloading: the weapon tilts and the off hand leaves the foregrip for the magazine', dist(hand(pr, 'L', K), hand(pn, 'L', K)) > 0.12 && Math.abs(pr.gun.rot[1] - pn.gun.rot[1]) > 0.2);
/* ---- dirt ---- */
const F = Bd.finish(cols, 5, {kind: 'mud', step: 3}, 1.8), F0 = Bd.finish(cols, 5, null, 1.8), boot = [0, 0.05, 0.1];
const c3 = F('plate', p => p[1])(boot, [0, 0, 1]), c0 = F0('plate', p => p[1])(boot, [0, 0, 1]), mud = Bd.DIRT.mud;
ok('12. dirt: a coated boot is the mud\'s colour; a clean one is the armour\'s', dist(c3, mud) < dist(c0, mud) && dist(c3, mud) < 0.16, {c3, c0});
const hi = Bd.finish(cols, 5, {kind: 'snow', step: 1}, 1.8)('plate', p => p[1])([0, 1.5, 0.1], [0, 0, 1]), lo = Bd.finish(cols, 5, {kind: 'snow', step: 1}, 1.8)('plate', p => p[1])([0, 0.1, 0.1], [0, 0, 1]);
ok('13. ...from the ground up: early on the boots are dirty and the chest is not', dist(lo, Bd.DIRT.snow) < dist(hi, Bd.DIRT.snow));
const df = Bd.dirtFor;
ok('14. its kind by the place and weather: mud in rain, snow in a blizzard and on cold worlds, dust in a dust storm, on dry worlds and without air', df({type: 'Terra'}, {kind: 'rain', fall: 'rain'}).kind == 'mud' && df({type: 'Terra'}, {kind: 'blizzard', fall: 'snow'}).kind == 'snow' && df({type: 'Tundra', Ts: 250}, {kind: 'clear'}).kind == 'snow' && df({type: 'Terra'}, {kind: 'dust', fall: 'dust'}).kind == 'dust' && df({type: 'Desert', Ts: 320}, {kind: 'clear'}).kind == 'dust' && df({air: 0}, null).kind == 'dust');
const S = B.make({seed: 3, bots: true, dirt: {kind: 'mud', rate: 1}, peoples: {A: 'light', B: 'heavy'}});
const u0 = S.units[0]; let at2 = null; for (let i = 0; i < 30 * 600; i++) { B.step(S); if (u0.state != 'alive') { at2 = null; break } if (at2 == null && Bd.stepOf(u0.dirt) >= 1 && S.t <= 125) at2 = S.t; if (S.t >= 480) break }
ok('15. the peoples come with the sides: side A\'s bots the light-built, side B\'s the heavy-built', S.units.filter(u => u.side == 'A').every(u => u.build == 'light') && S.units.filter(u => u.side == 'B').every(u => u.build == 'heavy'));
const T = B.make({seed: 4, bots: true, dirt: {kind: 'mud', rate: 1}}); const v = T.units[2]; v.pace = 0;
for (let i = 0; i < 30 * 120; i++) { B.step(T); if (v.state != 'alive') { v.state = 'alive'; v.hp = 100 } } const d2 = v.dirt;
for (let i = 0; i < 30 * 360; i++) { B.step(T); if (v.state != 'alive') { v.state = 'alive'; v.hp = 100 } } const d8 = v.dirt;
ok('16. in the worst of it a soldier is visibly dirty in two minutes alive and coated in about eight', Bd.stepOf(d2) >= 1 && d8 >= 0.95, {d2, d8});
v.state = 'dead'; v.respawn = 0.01; v.termAt = T.t; for (let i = 0; i < 3; i++) B.step(T);
ok('17. a new clone comes in clean', v.state != 'dead' && v.dirt < 0.01, {st: v.state, dirt: v.dirt});
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
