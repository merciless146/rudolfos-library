/* Rifthelm: the Rift as a way across the galaxy (travel.js WORM, across, phaseLane, rangeIn; plan Part 10; the owner, 2026-12-26).
     node tests/rifthelm_wormways_t.js */
const D0 = '../apps/rudolf-rifthelm/www/', G = require(D0 + 'galaxy.js'), F = require(D0 + 'factions.js'), T = require(D0 + 'travel.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' - ' + JSON.stringify(x))) };
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), P = s => [s.x, s.y, s.z];
/* black holes of the galaxy, a few from the middle out */
const holes = []; for (const c of [[20, 5, 0], [-40, 30, 5], [80, -20, -10], [10, -90, 8]]) for (const R of [6, 12, 25]) { const L = G.starsNear(c[0], c[1], c[2], R).filter(s => s.kind == 'black hole'); if (L.length) { holes.push(...L.slice(0, 3)); break } }
ok('0. black holes are to be found (a few near each of four places)', holes.length >= 4, holes.length);
const over = holes.map(h => ({h, to: T.across(h)}));
ok('1. a black hole of the galaxy leads into the Rift: to a star there (not a black hole), the same one every time', over.every(o => o.to && o.to.rift && o.to.kind == 'star' && String(o.to.id).startsWith('R:') && T.across(o.h).id == o.to.id), over.map(o => o.to && o.to.id));
ok('2. ...at the matching place: the Rift is the galaxy turned over at three quarters of its width, and the star is the nearest to that place (within a few parsecs)', over.every(o => d3(P(o.to), G.toRift(P(o.h))) < 4 && Math.abs(Math.hypot(...P(o.to)) / Math.hypot(...P(o.h)) - 0.75) < 0.2), over.map(o => d3(P(o.to), G.toRift(P(o.h)))));
/* black holes of the Rift */
const rholes = holes.filter(h => G.inRift(h)).map(h => G.riftOf(h));
ok('3. a black hole of the Rift leads home: to a star of the galaxy at the matching place, the same every time', rholes.length >= 2 && rholes.every(r => { const o = T.across(r); return o && !o.rift && o.kind == 'star' && d3(P(o), G.fromRift(P(r))) < 4 && T.across(r).id == o.id }), rholes.length);
ok('4. the Maw leads to the Rift\'s Maw, and that home again', T.across(G.lookup('heart')).id == 'R:heart' && T.across(G.lookup('R:heart')).id == 'heart');
ok('5. a trip in and out again ends near where it began: across from a black hole, and back from the Rift by a place at the same spot, within a few parsecs', over.every(o => d3(G.fromRift(P(o.to)), P(o.h)) < 6));
/* phase lanes */
const [r1, r2] = rholes, far = Object.assign({}, r1, {id: 'R:far', x: r1.x + 61, y: r1.y, z: r1.z}), near = Object.assign({}, r1, {id: 'R:near', x: r1.x + 59, y: r1.y, z: r1.z}), star = T.across(holes[0]);
ok('6. in the Rift a ship phases from one black hole to another within 60 pc; not beyond it', T.WORM.reach == 60 && T.phaseLane(r1, near).ok && Math.abs(T.phaseLane(r1, near).d - 59) < 1e-9 && !T.phaseLane(r1, far).ok && T.phaseLane(r1, far).why == 'far');
ok('7. only between black holes, only in the Rift, never to itself: a star at either end, or a black hole of the galaxy, is refused; the Rift\'s Maw is one of them', T.phaseLane(r1, star).why == 'hole' && T.phaseLane(star, r1).why == 'hole' && T.phaseLane(holes[0], holes[1] || holes[0]).why != null && T.phaseLane(holes[0], Object.assign({}, holes[0], {id: 'x', x: holes[0].x + 5})).why == 'rift' && T.phaseLane(r1, r1).why == 'same' && T.phaseLane(Object.assign({}, r1, {x: 30, y: 0, z: 0}), G.lookup('R:heart')).ok);
ok('8. the phaser carries a jump three times as far in the Rift, and only there, and only with it', T.WORM.jump == 3 && T.rangeIn(6, r1, true) == 18 && T.rangeIn(6, r1, false) == 6 && T.rangeIn(6, holes[0], true) == 6 && T.rangeIn(6, null, true) == 6);
ok('9. so a jump of the old full length costs a ninth of the fuel there, and one of the new full length what a full jump costs', Math.abs(T.jumpCost(6, T.rangeIn(6, r1, true)) - T.TRAVEL.fullJump / 9) < 1e-12 && Math.abs(T.jumpCost(18, T.rangeIn(6, r1, true)) - T.TRAVEL.fullJump) < 1e-12);
/* how much it shortens: 400 pc across the galaxy */
{ const D = 400, range = 6, days = {jumps: Math.ceil(D / range) * T.TRAVEL.jumpDays, riftJumps: 2 * T.WORM.days + Math.ceil(D * G.RIFT_SCALE / (range * T.WORM.jump)), lanes: 2 * T.WORM.days + Math.ceil(D * G.RIFT_SCALE / T.WORM.reach) * T.WORM.days};
	ok('10. 400 pc across: 67 days by jumps of 6 pc; through the Rift by its longer jumps 19; from black hole to black hole 7 (where they stand a full reach apart)', days.jumps == 67 && days.riftJumps == 19 && days.lanes == 7, days) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
