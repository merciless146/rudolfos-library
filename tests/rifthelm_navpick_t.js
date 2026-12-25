/* Rifthelm's navigation list without a browser (navpick.js): its order, what the wheel does, what leaves and joins it while it
   is open, how many rows fit, its words in the nine languages.  node tests/rifthelm_navpick_t.js */
'use strict';
const N = require('../apps/rudolf-rifthelm/www/navpick.js'); let P = 0, F = 0;
const ok = (n, c, d) => { c ? P++ : F++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c || d === undefined ? '' : ' - ' + JSON.stringify(d))) };
const mk = (n, d) => ({name: n, d}), a = mk('a', 30), b = mk('b', 10), c = mk('c', 20), d = mk('d', 10), nm = p => p.list.map(x => x.name).join(''), dist = x => x.d;
let p = N.open([a, b, c, d], c, dist); ok('1. nearest first (equals as they came), opened at the navigation target', nm(p) == 'bdca' && p.i == 2 && p.pos == 2, p);
a.d = 1; N.refresh(p, [a, b, c, d]); ok('2. it does not reorder while it is open', nm(p) == 'bdca');
ok('3. a notch down is the next, up the one before; it stops at both ends', N.turn(p, 120) == 1 && p.i == 3 && N.turn(p, 120) == 0 && p.i == 3 && N.turn(p, -120) == -1 && N.turn(p, -100) == -1 && p.i == 1 && N.turn(p, -500) == -1 && p.i == 0, p.i);
ok('4. several notches at once move several; a wheel that counts in lines moves one', N.turn(p, 330) == 3 && N.turn(p, -3, 1) == -1 && p.i == 2, p.i);
p = N.open([a, b, c, d], b, dist); let m = 0; for (let k = 0; k < 9; k++) m += N.turn(p, 5); ok('5. a trackpad\'s small moves add up to a step, and turning back starts again', m == 1 && N.turn(p, -10) == 0 && N.turn(p, -31) == -1, [m, p.i]);
p = N.open([a, b, c, d], c, dist); const e = mk('e', 1); N.refresh(p, [b, c, d, e]); ok('6. one gone leaves it and a new one comes last; the middle stays on yours', p.list[p.i] == c && !p.list.includes(a) && p.list[p.list.length - 1] == e && p.pos == p.i, nm(p));
N.refresh(p, [b, d, e]); ok('7. the middle one gone: the next takes its place', p.i < p.list.length && !p.list.includes(c) && p.list[p.i] == e | p.list[p.i] == d, [nm(p), p.i]);
N.refresh(p, []); ok('8. an empty list breaks nothing', p.i == 0 && N.turn(p, 120) == 0 || p.list.length == 0, p);
p = N.open([a, b, c, d], b, dist); N.turn(p, 250); const q0 = p.pos; N.glide(p, 1 / 60); const q1 = p.pos; for (let k = 0; k < 60; k++) N.glide(p, 1 / 60); ok('9. it glides to where it is, or is there at once with motion reduced', q1 > q0 && q1 < p.i && p.pos == p.i && (N.turn(p, -120), N.glide(p, 1 / 60, true), p.pos == p.i), [q0, q1, p.pos, p.i]);
const R = [[1080, 120, 860], [760, 120, 540], [600, 120, 380], [400, 120, 180]].map(x => N.rows(...x)); ok('10. up to 4 rows each side of the middle, and always 1', R.every(r => r.up >= 1 && r.up <= 4 && r.down >= 1 && r.down <= 4) && R[0].up == 4 && R[1].down == 3, R);
const kinds = ['wake', 'highwake', 'port', 'groundsite', 'carrier', 'planet', 'star', 'ring', 'assault', 'wreck', undefined].map(kind => N.kindOf({kind})), C2 = require('../apps/rudolf-rifthelm/www/cruisers.js'), src = require('fs').readFileSync(__dirname + '/../apps/rudolf-rifthelm/www/cruisers.js', 'utf8');
ok('11. every kind and the key\'s name in all eight other languages', kinds.every(k => N.WORDS[k] && Object.values(N.WORDS[k]).filter(Boolean).length == 8 || src.includes("'" + k + "': {es")) && Object.values(N.WORDS['Navigation list (hold + wheel)']).filter(Boolean).length == 8 && N.kindOf({kind: 'star', bh: true}) == 'Black hole' && ['Encounter', 'Skirmish', 'Battle', 'over', '{n} ships', 'More ships may come'].every(k => Object.values(N.WORDS[k]).filter(Boolean).length == 8), kinds);
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
