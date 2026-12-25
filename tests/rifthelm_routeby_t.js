/* Rifthelm: routes by the fewest jumps or by the least fuel, and how far the tanks go along one (travel.js; the owner,
   2026-12-25).   node tests/rifthelm_routeby_t.js */
const T = require('../apps/rudolf-rifthelm/www/travel.js'), F = require('../apps/rudolf-rifthelm/www/factions.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' - ' + JSON.stringify(x))) };
const home = F.majors()[0], a = T.starNear(home.at), far = (dx, dy) => { const p = T.at(a).slice(); p[0] += dx; p[1] += dy; return T.starNear(p, s => s.id != a.id) };
const trips = [[20, 6, 6], [60, 18, 8], [150, 45, 10], [-40, 25, 7]].map(([dx, dy, range]) => { const b = far(dx, dy); return {b, range, J: T.route(a, b, range, home.id), E: T.route(a, b, range, home.id, 'fuel')} });
ok('1. both kinds of route arrive at the star asked for, every hop within the range', trips.every(t => [t.J, t.E].every(r => r.ok && r.legs[r.legs.length - 1].star.id == t.b.id && r.legs.every(l => l.kind != 'jump' || l.d <= t.range + 1e-9))), trips.map(t => [t.J.ok, t.E.ok]));
ok('2. a route says what it was plotted by; with nothing said, by the fewest jumps', trips.every(t => t.J.by == 'jumps' && t.E.by == 'fuel') && T.route(a, trips[0].b, 6, home.id, 'jumps').jumps == trips[0].J.jumps);
ok('3. the least-fuel route burns less (under four fifths) and takes more jumps, but no more than four times as many', trips.every(t => t.E.fuel < t.J.fuel * 0.8 && t.E.jumps > t.J.jumps && t.E.jumps <= t.J.jumps * 4), trips.map(t => [t.J.jumps, +t.J.fuel.toFixed(3), t.E.jumps, +t.E.fuel.toFixed(3)]));
ok('4. a jump\'s fuel is a parabola of its length: twice as far, four times the fuel; so two half jumps burn half of one whole', Math.abs(T.jumpCost(4, 8) * 4 - T.jumpCost(8, 8)) < 1e-12 && Math.abs(2 * T.jumpCost(4, 8) - T.jumpCost(8, 8) / 2) < 1e-12 && T.jumpCost(8, 8) == T.TRAVEL.fullJump);
ok('5. its fuel is the sum of its legs\'', trips.every(t => [t.J, t.E].every(r => Math.abs(r.fuel - T.fuelOf(r.legs, t.range)) < 1e-12)));
const near = far(2.5, 1), n1 = T.route(a, near, 6, home.id), n2 = T.route(a, near, 6, home.id, 'fuel');
ok('6. a star close by: one jump either way, or the least-fuel route no dearer', n1.ok && n2.ok && n1.jumps == 1 && n2.fuel <= n1.fuel + 1e-12, [n1.jumps, n2.jumps]);
/* how far the tanks go */
const L = [{kind: 'jump', d: 8}, {kind: 'jump', d: 8}, {kind: 'lane', d: 12}, {kind: 'jump', d: 4}], c = T.TRAVEL.fullJump;
ok('7. full tanks make it all; the tanks for two full jumps stop before the third leg; for none, before the first', T.dry(L, 8, 1).at == -1 && T.dry(L, 8, 2 * c).at == 2 && T.dry(L, 8, 2 * c + T.TRAVEL.laneCost).at == 3 && T.dry(L, 8, c - 0.01).at == 0 && T.dry([], 8, 0).at == -1);
ok('8. and what is left in them there', Math.abs(T.dry(L, 8, 1).left - (1 - 2 * c - T.TRAVEL.laneCost - c / 4)) < 1e-12 && Math.abs(T.dry(L, 8, 2 * c + 0.01).left - 0.01) < 1e-12);
const t0 = trips[2], dj = T.dry(t0.J.legs, t0.range, 1).at, de = T.dry(t0.E.legs, t0.range, 1).at, way = (r, k) => { const end = k < 0 ? r.legs.length : k; return end ? T.dist(T.at(a), T.at(r.legs[end - 1].star)) : 0 };
ok('9. on a long trip one tank goes further by the least-fuel route than by the fewest jumps', dj > 0 && de > dj && way(t0.E, de) > way(t0.J, dj), [dj, de, way(t0.J, dj), way(t0.E, de)]);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
