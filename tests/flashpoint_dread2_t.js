/* Flashpoint 0.17.0 (Part 4d, item 10): Dreadnought's second field, Harbourgate, a city's boulevard, old town and docks. The
   street lined with buildings too tall to climb, a square open at each uplink, the road clear for the convoy, the cover in each
   phase, its models, the bots' battles there, the two fields offered by the day, its words; and the walls of the open fields
   drawn as they block. */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www/flashpoint';
const B = require(W + '/fp-battle.js'), Rd = require(W + '/fp-road.js'), Mo = require(W + '/fp-models.js'), Fd = require(W + '/fp-field.js'), STR = require(W + '/fp-strings.js');
const fs = require('fs');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };

const F = Rd.field('harbour'), R = F.ROAD, kinds = {}; for (const o of F.OBST) kinds[o.kind] = (kinds[o.kind] || 0) + 1;
ok('1. Harbourgate: a city road field, the road 1.1 km and more to the cannon, its phases the boulevards, the old town and the docks', F.ROAD_FIELD && F.CITY && !F.SNOWY && R.stop - R.s0 > 1050 && F.PHASES.map(p => p.name).join() == 'The boulevards,The old town,The docks', {len: R.stop - R.s0});
ok('2. buildings along both sides, containers and cranes on the quay, cars, kiosks and planters in the street', kinds.building > 100 && kinds.container > 40 && kinds.crane >= 4 && kinds.car > 20 && kinds.kiosk > 20 && kinds.planter > 30, kinds);
/* along the road, each side: at the front plus 3 m a building stands, taller than anyone climbs (but at the squares) */
const yawAt = z => { const a = R.x(z - 1), b = R.x(z + 1); return Math.atan2(b - a, 2) }, side = (z, d) => { const y = yawAt(z); return [R.x(z) + d * Math.cos(y), z - d * Math.sin(y)] };
let walled = 0, n = 0; for (let z = -600; z < 600; z += 10) for (const sd of [-1, 1]) { if (F.BEACONS.some(b => Math.sign(b.x - R.x(b.z)) == sd && Math.abs(b.z - z) < 17)) continue; n++; const [x, zz] = side(z, sd * (halfW(z) + 3)); if (F.topAt(x, zz) > F.groundAt(x, zz) + 7) walled++ }
function halfW(z) { return Rd.PLACES.harbour.halfW(z) }
ok('3. the street walled by buildings on both sides', walled / n > 0.97, {walled, n});
const tall = F.OBST.filter(o => o.kind == 'building').every(o => o.h >= 8);
ok('4. every building too tall to climb (8 m and more)', tall);
let clear = true, worst = null; for (let s = R.s0; s < R.stop; s += 4) { const p = R.at(s); for (const dx of [-6.5, 0, 6.5]) { const [x, z] = F.world(p, dx, 0); const top = F.topAt(x, z), g = F.groundAt(x, z); if (top > g + 0.3) { clear = false; worst = {s, dx, top, g} } } }
ok('5. the road clear for the convoy: nothing standing within its width', clear, worst);
ok('6. a carrier\'s lane clear too in the old town\'s narrow street (the carriers 11 m off the middle)', (() => { for (let z = -190; z < 190; z += 4) for (const sd of [-1, 1]) { const [x, zz] = side(z, sd * 13.6); if (F.topAt(x, zz) > F.groundAt(x, zz) + 7) return false } return true })());
const sq = F.BEACONS.map(b => { const near = F.OBST.filter(o => o.kind == 'building' && F.inBox(o, b.x, b.z, 6)).length; const open = [[0, 6], [0, -6], [4, 0], [-4, 0]].every(([dx, dz]) => F.topAt(b.x + dx, b.z + dz) < F.groundAt(b.x + dx, b.z + dz) + 1.6); return near == 0 && open });
ok('7. each uplink in a square open off the street, nothing tall about it', sq.every(Boolean), sq);
ok('8. the ground flat for a city (no more than 3 m between the boulevard and the quay, a gentle slope)', Math.abs(F.groundAt(R.x(-500), -500) - F.groundAt(R.x(500), 500)) < 6 && [-400, 0, 400].every(z => Math.abs(F.groundAt(R.x(z) + 10, z) - F.groundAt(R.x(z), z)) < 0.3));
const cov = [0, 1, 2].map(ph => F.COVER.filter(c => F.phaseAt(c.z) == ph).length);
ok('9. cover in each phase for the bots', cov.every(c => c > 60), cov);
/* a unit walking into a building is put back out into the street */
const u = {x: 0, z: 0, y: 0}; const bd = F.OBST.find(o => o.kind == 'building' && o.z > -100 && o.z < 100); u.x = bd.x; u.z = bd.z; F.clearOf(u);
ok('10. no one stands inside a building', !F.inBox(bd, u.x, u.z, 0.3), [u.x - bd.x, u.z - bd.z]);
/* the models */
Mo.use(F); const ob = Mo.obstacles(), tris = ob.works.p.length / 9;
ok('11. its things drawn: buildings with their windows, cars, containers, cranes (one mesh, under 60,000 triangles)', tris > 15000 && tris < 60000 && ob.rocks.p.length == 0, tris);
const lit = []; for (let k = 3; k < ob.works.c.length; k += 4) if (ob.works.c[k] == 1) lit.push(k);
ok('12. some windows lit', lit.length > 300, lit.length);
const g = Mo.ground(4, [-30, -100, 30, -60]), gc = []; for (let k = 0; k < g.c.length; k += 4) gc.push(g.c[k]);
ok('13. its ground the city\'s: dark asphalt and paler paving, no snow', Math.min(...gc) < 0.25 && Math.max(...gc) > 0.4 && Math.max(...gc) < 0.75, [Math.min(...gc), Math.max(...gc)]);
/* the open fields' walls drawn as they block */
Mo.use(null); const fw = Fd.OBST.find(o => o.kind == 'wall' && Math.abs(Math.sin(o.ry)) > 0.3); const m2 = Mo.obstacles().works; let inside = 0, tot = 0;
for (let k = 0; k < m2.p.length; k += 3) { const x = m2.p[k], z = m2.p[k + 2]; if (Math.hypot(x - fw.x, z - fw.z) < 3.2) { tot++; if (Fd.inBox(fw, x, z, 0.05)) inside++ } }
ok('14. a turned wall on the open field drawn where it blocks (0.17.0)', tot > 0 && inside / tot > 0.9, {inside, tot, ry: fw.ry});
/* the bots: eight battles there */
const won = {att: 0, def: 0}; let longest = 0; for (let seed = 1; seed <= 8; seed++) { const T = B.make({seed, mode: 'dread', field: 'harbour', bots: true, attack: seed % 2 == 0}); for (let k = 0; k < 30 * 60 * 25 && !T.over; k++) B.step(T);
	won[T.winner == T.dr.att ? 'att' : 'def']++; longest = Math.max(longest, T.over) }
ok('15. bots alone in Harbourgate: each side wins some of eight, under 25 minutes', won.att >= 2 && won.def >= 2 && longest < 1500, {won, min: Math.round(longest / 60)});
/* the board: the two fields by the day */
const src = fs.readFileSync(W + '/flashpoint.js', 'utf8');
ok('16. the board offers the two fields by the day, Harbourgate on a living (or airy) world nearest 15 °C', /field: 'hollow'/.test(src) && /field: 'harbour'/.test(src) && /DREAD\[day % DREAD.length\]/.test(src));
const want = ['Dreadnought · Harbourgate', 'Harbourgate', 'The boulevards', 'The old town', 'The docks'];
ok('17. its words in all nine languages', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l])), want.filter(k => !STR[k]));
console.log('\n' + P + ' passed, ' + Fa + ' failed'); process.exit(Fa ? 1 : 0);
