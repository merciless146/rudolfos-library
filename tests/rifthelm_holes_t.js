/* The black holes within reach (docs/plan-rifthelm-drydock-sectors.md, Part 10; travel.js holesNear), without a browser: the
   nearest ten within a phase's reach, in the ship's own galaxy, the nearest first; which are one phase away; where each leads;
   the list's words in nine languages.
     node tests/rifthelm_holes_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const G = require(path.join(DIR, 'galaxy.js')), T = require(path.join(DIR, 'travel.js')), TW = require(path.join(DIR, 'travelwords.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const at = s => [s.x, s.y, s.z], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const brute = (s, R) => G.inRealm(s.rift ? 'rift' : 'normal', () => G.starsNear(s.x, s.y, s.z, R).filter(x => T.isHole(x) && x.id != s.id).map(x => ({id: x.id, d: dist(at(x), at(s))})).filter(e => e.d <= R).sort((a, b) => a.d - b.d || (String(a.id) < String(b.id) ? -1 : 1)));
const ids = L => L.map(e => e.star.id).join('|');
/* far out, where few lie within reach: the whole list */
const far = G.starsNear(220, 0, 0, 6)[0], Lf = T.holesNear(far), Bf = brute(far, T.WORM.reach);
ok('1. far out the list is every black hole within a phase\'s reach (60 pc) of the star, the nearest first, the star itself not among them', T.WORM.reach == 60 && Lf.length == Bf.length && Lf.length > 0 && Lf.length <= 10 && !Lf.more && ids(Lf) == Bf.map(e => e.id).join('|') && Lf.every((e, i) => T.isHole(e.star) && e.d <= 60 && (!i || e.d >= Lf[i - 1].d)), [Lf.length, Bf.length]);
/* where they are thick: the ten nearest, and word that there are more */
const mid = G.starsNear(60, 20, 5, 6)[0], Lm = T.holesNear(mid), Bm = brute(mid, Lm[Lm.length - 1].d + 1e-6);
ok('2. where black holes are thick the list is the ten nearest, truly the nearest (none nearer is left out), and says that there are more', Lm.length == 10 && Lm.more === true && ids(Lm) == Bm.slice(0, 10).map(e => e.id).join('|') && Bm.length == 10, [Lm.map(e => +e.d.toFixed(2)), Bm.length]);
ok('3. in the galaxy none is a phase away: each is reached by jumps, and its wormhole leads to a star of the Rift', [...Lf, ...Lm].every(e => !e.phase && !e.star.rift) && Lm.slice(0, 4).every(e => { const o = T.across(e.star); return o && o.rift && o.kind == 'star' }));
/* in the Rift, from a black hole: phase lanes */
const h = T.nearestHole([60, 20, 5], 'normal', 96), over = T.across(h), rh = T.nearestHole(at(over), 'rift', 96), Lr = T.holesNear(rh);
ok('4. from a black hole of the Rift every one listed is one phase away (a phase lane stands between them), all of the Rift, and each leads home to a star of the galaxy', rh.rift && Lr.length > 0 && Lr.every(e => e.phase && e.star.rift && T.phaseLane(rh, e.star).ok && e.d <= T.WORM.reach) && Lr.slice(0, 4).every(e => { const o = T.across(e.star); return o && !o.rift }), Lr.map(e => [e.star.name, +e.d.toFixed(1), e.phase]));
ok('5. from a star of the Rift that is no black hole, none is a phase away: a phase lane runs from black hole to black hole', (() => { const L = T.holesNear(over); return over.rift && !T.isHole(over) && L.length > 0 && L.every(e => !e.phase && e.star.rift) })());
ok('6. the same list every time; fewer when fewer are asked for, and a shorter reach leaves out the farther ones', ids(T.holesNear(mid)) == ids(Lm) && ids(T.holesNear(mid, 60, 3)) == ids(Lm.slice(0, 3)) && T.holesNear(mid, 60, 3).more && T.holesNear(far, 40).every(e => e.d <= 40) && T.holesNear(far, 40).length == Lf.filter(e => e.d <= 40).length && T.holesNear(null).length == 0);
const c0 = G.starsNear(5, 3, 1, 6)[0]; T.holesNear(c0); const t0 = Date.now(); const Lc = T.holesNear(c0), ms = Date.now() - t0;
ok('7. near the galaxy\'s centre, with thousands within reach, the list (its stars once met) is made in under a second: ten, all within a few parsecs', ms < 1000 && Lc.length == 10 && Lc.more && Lc[9].d < 6, [ms, Lc.map(e => +e.d.toFixed(1))]);
/* the words */
const MAP = fs.readFileSync(path.join(DIR, 'map.js'), 'utf8'), PLAY = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8');
const KEYS = ['Holes', 'Black holes within reach', 'Within {n} pc of {name}', 'the nearest {n}', 'No black hole within {n} pc', 'one phase', '1 jump', 'about {n} jumps', 'leads home, to {name}', 'leads into the Rift, to {name}', 'leads to {name}, by the chart', 'leads to somewhere', 'No black hole within reach to pick'];
const holes = k => (k.match(/\{\w+\}/g) || []).sort().join(), bad = KEYS.filter(k => !TW.WORDS[k] || TW.CODES.some(c => !TW.WORDS[k][c] || holes(TW.WORDS[k][c]) != holes(k)));
ok('8. the list\'s words are in the other eight languages, each with the same places for the numbers and names', TW.CODES.length == 8 && !bad.length, bad);
ok('9. every one of them is asked for by the map or the game, and the map asks for no other of the list\'s', KEYS.every(k => MAP.includes("'" + k + "'") || PLAY.includes("'" + k + "'")) && [...MAP.slice(MAP.indexOf('function holesPanel'), MAP.indexOf('function focusSel')).matchAll(/TT\((?:[^'()]*\? )?'([^']+)'(?: : '([^']+)')?/g)].flatMap(m => [m[1], m[2]].filter(Boolean)).every(k => KEYS.includes(k)));
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
