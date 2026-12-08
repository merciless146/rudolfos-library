/* Rifthelm's crash damage (0.9.9; the owner, 2026-12-08): at 350 m/s at most 40% of the shields or 15% of the hull, an
   Admiral's figures; shields first, the rest rolling over to the hull at its lower share; by speed in between; shared
   by weight between two ships; never more for a faster crash; the same for every hull.
     node tests/rifthelm_crash_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const C = require(path.join(W, 'combat.js')), S = require(path.join(W, 'ships.js')), Cr = require(path.join(W, 'career.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-6);
const fresh = id => { const h = S.ships().find(x => x.id == id) || S.ships()[0]; return C.state(h) };
const ADM = Cr.DIFF ? Cr.DIFF.admiral.taken : 1.3, PIL = 1, ROOK = 0.7;
let a = fresh('shrike'), o = C.crash(a, 350, 1, ADM, 0);
ok('1. head-on at 350 m/s on Admiral, shields full: 40% of the shields, the hull untouched', near(o.shield, a.shieldMax * 0.4) && near(a.shield, a.shieldMax * 0.6) && a.hull == a.hullMax && !a.dead, o);
a = fresh('shrike'); a.shield = 0; o = C.crash(a, 350, 1, ADM, 0);
ok('2. at 350 m/s with no shields: 15% of the hull', near(o.hull, a.hullMax * 0.15) && near(a.hull, a.hullMax * 0.85) && !a.dead, o);
a = fresh('shrike'); a.shield = a.shieldMax * 0.1; o = C.crash(a, 350, 1, ADM, 0);
ok('3. shields at 10% (a quarter of the 40% asked): they take it all, and the other three quarters roll over to the hull at its share: 11.25% of the hull', near(o.shield, a.shieldMax * 0.1) && a.shield == 0 && near(o.hull, a.hullMax * 0.15 * 0.75), {o, hm: a.hullMax});
a = fresh('shrike'); o = C.crash(a, 177.5, 1, ADM, 0);
ok('4. in between, by the speed past a 5 m/s scrape (177.5 m/s: half of it), and nothing at a scrape', near(o.shield, a.shieldMax * 0.2) && C.crash(fresh('shrike'), 5, 1, ADM, 0).f == 0 && C.crash(fresh('shrike'), 3, 1, ADM, 0).shield == 0);
a = fresh('shrike'); o = C.crash(a, 2000, 1, ADM, 0);
ok('5. no faster crash costs more than at 350 m/s', near(o.shield, a.shieldMax * 0.4));
ok('6. a Pilot takes 1/1.3 of it, a Rookie 0.7/1.3', near(C.crash(fresh('shrike'), 350, 1, PIL, 0).shield, fresh('shrike').shieldMax * 0.4 / 1.3) && near(C.crash(fresh('shrike'), 350, 1, ROOK, 0).shield, fresh('shrike').shieldMax * 0.4 * 0.7 / 1.3));
/* the owner's case: full speed, Admiral, again and again: it takes many crashes to lose the ship */
a = fresh('shrike'); let n = 0; while (!a.dead && n < 50) { C.crash(a, 350, 1, ADM, n * 0.1); n++ }
ok('7. full-speed crashes on Admiral, one after another with no time to recharge: the first several are survived (the ship lasts 8)', n >= 7 && a.dead, n);
ok('8. the same share for every hull, small or capital', S.ships().filter(h => h.hull > 0).every(h => { const c = C.state(h); c.shield = 0; C.crash(c, 350, 1, ADM, 0); return near(c.hull, c.hullMax * 0.85, 1e-6 * c.hullMax) }));
a = fresh('shrike'); o = C.crash(a, 350, 0.4, ADM, 0); const b = fresh('shrike'), o2 = C.crash(b, 350, 1.6, ADM, 0);
ok('9. between two ships the heavier takes less, the lighter never more than the whole share', near(o.shield, a.shieldMax * 0.16) && near(o2.shield, b.shieldMax * 0.4));
a = fresh('shrike'); a.fit.find ? 0 : 0; const M = require(path.join(W, 'modules.js')), sh = M.get(a.fit, 'shields'); if (sh) sh.hp = 0; o = C.crash(a, 350, 1, ADM, 0);
ok('10. shields that are down take none of it: the hull takes its 15%', !sh || (o.shield == 0 && near(o.hull, a.hullMax * 0.15)), o);
console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
