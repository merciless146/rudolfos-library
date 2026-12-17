/* Rifthelm: the assault encounter's model (docs/plan-flashpoint.md, Part 5, items 3, 6, 7 and 8; Rifthelm 0.9.28, track
   R's third PR): orbit.js (where it is fought, the ground battle beside the pilot and how the orbit tilts it, the capital
   ships' shields and crews, the ship going down, the wreck, what a wing sees), encounters.js's fleets, and assaults.js's
   record of a pilot's visit, with its merge (save.js).
     node tests/rifthelm_orbit_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const A = require(W + '/assaults.js'), O = require(W + '/orbit.js'), En = require(W + '/encounters.js'), F = require(W + '/factions.js'), Sc = require(W + '/scene.js'), G = require(W + '/galaxy.js'), Sv = require(W + '/save.js'), C = require(W + '/combat.js'), Of = require(W + '/outfit.js'), Me = require(W + '/meshes.js'), E = require(W + '/economy.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const clone = x => JSON.parse(JSON.stringify(x)), len = v => Math.hypot(...v), sub = (a, b) => a.map((v, i) => v - b[i]);

/* where: every assault of a few seasons, over its own world */
const list = []; for (let d = 200; d < 400; d += 30) for (const a of A.all(d, [], [])) if (!list.some(x => x.id == a.id)) list.push(a);
const starOf = a => F.wars().find(w => w.id == a.war).systems.find(s => s.id == a.system).star;
const places = list.slice(0, 60).map(a => { const sc = Sc.build(starOf(a), {day: a.from}), b = sc.bodies.find(x => x.kind == 'planet' && x.name == a.world); return {a, sc, b, S: b && O.spot(a, b, sc.bodies[0], [], En.ASSAULT.sep)} });
ok('1. each is fought over its own world, found in its system', places.length == 60 && places.every(x => x.b), places.filter(x => !x.b).map(x => x.a.world));
ok('2. both ships clear of the world\'s lock and its air, farther up than cruise throws you out (0.15 of its radius), 13 km apart, over the side its star lights', places.every(({sc, b, S}) => [S.att, S.def].every(p => !Sc.worldLock(sc, p) && len(sub(p, b.pos)) - b.radius > 0.15 * b.radius + 5000) && Math.abs(len(sub(S.att, S.def)) - 13000) < 1 && S.up.reduce((t, v, i) => t + v * (sc.bodies[0].pos[i] - b.pos[i]), 0) > 0));
ok('3. the same place every time, its axes square', places.every(({a, sc, b, S}) => JSON.stringify(O.spot(a, b, sc.bodies[0], [], 13000)) == JSON.stringify(S) && Math.abs(S.up.reduce((t, v, i) => t + v * S.ax[i], 0)) < 1e-9 && len(O.dirAt(S, [0, 0, 1])) - 1 < 1e-9));
{ const x = places[0], st = {p: x.S.c, r: 900}, T = O.spot(x.a, x.b, x.sc.bodies[0], [st], 13000); ok('4. kept clear of a port in the same orbit', len(sub(T.c, st.p)) > 60000, len(sub(T.c, st.p))) }

/* the fleets */
const a0 = list[0], r = G.rng(5), fl = En.assaultFleet(a0, r, false), low = En.assaultFleet(a0, r, true);
ok('5. the two capital ships, of the assault\'s classes, each with 2 escorts (L, XL) and 6 fighters (XS to M); low-power mode 1 and 4', ['att', 'def'].every(s => { const m = fl.filter(n => n.asn.side == s); return m.length == 9 && m.filter(n => n.asn.ship).length == 1 && m.find(n => n.asn.ship).ship.id == a0.ships[s].cls && m.filter(n => /^X?L$/.test(n.ship.size)).length == 2 && m.filter(n => ['XS', 'S', 'M'].includes(n.ship.size)).length == 6 && m.every(n => n.faction == (s == 'att' ? a0.attacker : a0.defender) && n.war == a0.war) }) && low.length == 12);
ok('6. the fighters between the two ships, each escort by its own', fl.filter(n => !n.asn.ship).every(n => Math.abs(n.off[0]) < 6500 && (n.off[0] < 0) == (n.asn.side == 'att')) );
{ const w = [...Array(200)].map(() => En.assaultWave(a0, r, {att: 3, def: 8}, false)), full = En.assaultWave(a0, r, {att: 9, def: 9}, false); ok('7. reinforcements for the side with fewer, 2 or 3 at a time, never past its cap', w.every(x => x.side == 'att' && x.ships.length >= 2 && x.ships.length <= 3) && full.ships.length == 0 && [...Array(50)].every(() => En.assaultWave(a0, r, {att: 8, def: 9}, false).ships.length == 1)) }

/* the ground battle */
const run = (seed, c, end) => { const g = O.ground(seed, c), ev = []; let t = 0; for (; t < end; t += 0.1) for (const e of O.groundStep(g, 0.1, c, false)) ev.push(Object.assign({t}, e)); return {g, ev} };
const share = c => { let x = 0, y = 0; for (let i = 0; i < 80; i++) { const {g} = run('s' + i, c, 900); x += g.time.att; y += g.time.def } return x / (x + y) };
const sh = [-1, -0.5, 0, 0.5, 1].map(share);
ok('8. with the orbit even, each side holds the cannon about half the time; the more of the orbit, the more of the cannon (over 70% with all of it)', Math.abs(sh[2] - 0.5) < 0.06 && sh.every((v, i) => !i || v > sh[i - 1] + 0.03) && sh[4] > 0.7 && sh[0] < 0.3, sh);
{ const {ev} = run('p', 0, 900), shots = ev.filter(e => e.e == 'shot'), hits = ev.filter(e => e.e == 'hit');
  const same = shots.slice(1).map((e, i) => [e, shots[i]]).filter(([x, y]) => x.side == y.side);
  ok('9. a pulse every 20 s from the side that holds it, landing 5.5 s later, whoever holds it then', shots.length > 25 && same.every(([x, y]) => x.t - y.t > 19.8) && hits.every(h => shots.some(x => x.side == h.side && Math.abs(h.t - x.t - 5.5) < 0.16)) && hits.length >= shots.length - 1, [shots.length, hits.length]) }
{ const at = c => [...Array(20)].flatMap((_, i) => run('q' + i, c, 600).ev.filter(e => e.e == 'strike')), lost = at(0.8); ok('10. past -0.6 a side calls no strikes; the other calls them faster', lost.length > 5 && lost.every(e => e.side == 'att')) }
ok('11. item 6\'s numbers: strikes wait half as long with all the orbit and half again as long with none, pods 3 s later past -0.6; a hit 1/30, 1/20 on a stripped ship', A.effects(1).cool == 0.5 && A.effects(-1).cool == 1.5 && A.effects(-0.61).strikes === false && A.effects(-0.6).strikes && A.effects(-0.7).respawn == 3 && A.effects(0).respawn == 0 && A.hitShare(false) == 1 / 30 && A.hitShare(true) == 1 / 20);
{ const g = O.ground('z', 0); for (let t = 0; t < 60; t += 0.1) O.groundStep(g, 0.1, 0, false); const n = g.shots.att + g.shots.def; for (let t = 0; t < 120; t += 0.1) O.groundStep(g, 0.1, 0, true); ok('12. a ship gone, the cannon is silent', g.shots.att + g.shots.def == n) }

/* the capital ships */
for (const id of A.CAPITALS) {
	const hull = Of.derive(require(W + '/ships.js').ships().find(s => s.id == id)), cs = O.ready(C.state(hull), 0.4), down = {}, M = k => cs.fit.modules.find(m => m.id == k);
	const at0 = Math.abs(cs.hull / cs.hullMax - 0.4) < 1e-9 && !O.stripped(cs) && O.crew(cs, down, 0).length == 0;
	cs.shield = 0; const bare = O.stripped(cs); cs.shield = cs.shieldMax; M('shields').hp = 0;
	const out = O.crew(cs, down, 10), again = O.crew(cs, down, 11), still = O.stripped(cs), back = O.crew(cs, down, 10 + O.ORB.repair);
	ok('13. ' + id + ': starts with the hull the assault left it; stripped with its shields or its generator down, told once, until its crew has the generator back', at0 && bare && out.length == 1 && out[0].id == 'shields' && out[0].out && !again.length && still && back.length == 1 && !back[0].out && !O.stripped(cs));
}
ok('14. the ship the cannon fires on holds its fire on pilots about half the time, the other never', (() => { let n = 0; for (let t = 0; t < 300; t += 0.1) { if (O.guarding('att', 'def', t)) n++; if (O.guarding('att', 'att', t) || O.guarding(null, 'def', t)) return false } return Math.abs(n / 3000 - 0.5) < 0.05 })());
ok('15. what a loss moves the orbit by: a fighter 0.02, an escort 0.06', O.worth('XS') == 0.02 && O.worth('M') == 0.02 && O.worth('L') == 0.06 && O.worth('XL') == 0.06);

/* going down, and the wreck */
{ const at = t => O.sinkFx(t, 1600, 'x', false, false), small = at(1.3), big = at(3), L = O.sinkFx(3, 1600, 'x', true, false), D = O.sinkFx(3, 1600, 'x', false, true);
  ok('16. small explosions over the hull first, then a larger one and a ring that spreads; over after 5.6 s; fewer lights in low-power mode, dimmer with reduced flashing', small.length > 3 && small.every(e => e.r < 1600 * 0.06 && Math.abs(e.p[2]) <= 800) && Math.max(...big.map(e => e.r)) > 1600 * 0.1 && Math.max(...at(4).map(e => len(e.p))) > Math.max(...big.map(e => len(e.p))) && !at(5.7).length && L.length < big.length && Math.max(...D.map(e => e.a)) < Math.max(...big.map(e => e.a)) / 2) }
for (const q of ['low', 'high']) { const m = Me.wreck(1600, q, 7), n = m.p.length / 9; ok('17. a wreck\'s model (' + q + '): sound, and small', n > 20 && n < 600 && m.p.every(isFinite) && m.n.every(isFinite) && m.c.length == n * 12 && JSON.stringify(Me.wreck(1600, q, 7).p) == JSON.stringify(m.p), n) }
ok('18. 40 t to salvage, counted in the galaxy\'s record, of goods the markets know', O.wreckLeft('s7-a', {}) == 40 && O.wreckLeft('s7-a', {[O.wreckKey('s7-a')]: 12}) == 28 && O.wreckLeft('s7-a', {[O.wreckKey('s7-a')]: 50}) == 0 && [...Array(40)].every((_, i) => E.GOODS[O.salvageAt('s7-a', i)]));

/* the record of a visit */
const open = list.find(a => A.stateOf(a, a.from, []).open), day = open.from, st = [], ev = [];
const v1 = A.inOrbit(st, ev, open, {day: day + 0.2, h: [0.9, 0.8]}), v2 = A.inOrbit(st, ev, open, {day: day + 0.2, h: [0.85, 0.5]});
ok('19. a pilot\'s visit is kept in the record as that day\'s hulls, one entry brought up to date; no ground battle\'s effort', st.length == 1 && st[0].log.length == 1 && st[0].log[0].k == 'o' && v2.state.h.join() == '0.85,0.5' && v1.state.h.join() == '0.9,0.8' && !ev.length);
ok('20. Flashpoint\'s next battle there starts with them', A.hulls(st[0], open.attacker, day + 0.5, ev).B == 0.5);
A.battle(st, ev, st[0], {id: 'b', side: open.attacker, won: false, mode: 'koth', hull: {A: 0.8, B: 0.4}, day: day + 0.3}); A.inOrbit(st, ev, open, {day: day + 0.4, h: [0.7, 0.3]});
ok('21. after a battle there, another visit is an entry of its own', st[0].log.map(e => e.k).join() == 'o,g,o' && A.clean(clone(st[0])).log.length == 3);
{ const s2 = clone(st), e2 = clone(ev); A.inOrbit(s2, e2, open, {day: day + 0.5, h: [0.6, 0]});
  const wr = A.wrecks(open.system, day + 1, e2, s2).find(w => w.assault == open.id);
  ok('22. a ship sunk in orbit settles it: +30 to the winner, and its wreck for the season, on its own side', s2[0].res && s2[0].res.winner == open.attacker && s2[0].res.how == 'sunk' && e2.filter(e => e.id == 'ae-' + open.id && e.effort == 30).length == 1 && wr && wr.side == 'def' && wr.power == open.defender);
  ok('23. nothing more is recorded once it is over, nor outside its days', A.inOrbit(s2, e2, open, {day: day + 0.6, h: [0.5, 0.5]}) === null && A.inOrbit([], [], open, {day: day - 1, h: [1, 1]}) === null && A.inOrbit([], [], open, {day: day + 3, h: [1, 1]}) === null) }
{ const g = x => Object.assign(Sv.newGalaxy(day), {world: Object.assign(Sv.newGalaxy(day).world, {assaults: [x]})}), mk = h => Object.assign(clone(st[0]), {log: [{d: day, h, k: 'o'}]}), worn = mk([0.7, 0.4]), older = mk([0.9, 0.8]);
  const m = (a, b) => Sv.mergeGalaxy(g(a), g(b), {pilot: 'p1'}).world.assaults[0].log[0].h.join();
  ok('24. two games\' copies of one visit: the one worn further stands, whichever saves', m(worn, older) == '0.7,0.4' && m(older, worn) == '0.7,0.4') }

/* the wing */
{ const S = places[0].S, V = {w: 'Veiss <b>', p: [a0.attacker, a0.defender], h: [0.5, 0], x: [true, false], c: -0.25, held: 'def', site: S.site, att: S.att, def: S.def, q: [['att', 2.5], ['def', 0.1]], k: {side: 'def', age: 1.2, length: 1600, f: S.ax, up: S.up}}, o = S.c.map(Math.round), m = clone(O.pack(V, o)), U = O.unpack(m, o);
  ok('25. what the host sends of it comes out the same on the others\' side (to the metre), under 500 bytes', U && U.w == 'Veiss b' && U.held == 'def' && U.c == -0.25 && len(sub(U.att, S.att)) < 2 && U.q[0][1] == 2.5 && U.k.side == 'def' && U.k.length == 1600 && JSON.stringify(m).length < 500, JSON.stringify(m).length);
  const bad = [null, 5, {}, Object.assign({}, m, {h: [2, 0]}), Object.assign({}, m, {c: 'x'}), Object.assign({}, m, {s: [1, 2]}), Object.assign({}, m, {q: Array(9).fill([0, 1])}), Object.assign({}, m, {q: [[0, 1e9]]}), Object.assign({}, m, {k: [0, 1, 1e9, [0, 0, 1], [0, 1, 0]]}), Object.assign({}, m, {w: 'x'.repeat(99)}), Object.assign({}, m, {a: [NaN, 0, 0]})];
  ok('26. anything unsound is refused', bad.every(x => O.unpack(x, o) === null)) }
console.log(P + '/' + (P + Fa) + ' passed'); process.exit(Fa ? 1 : 0);
