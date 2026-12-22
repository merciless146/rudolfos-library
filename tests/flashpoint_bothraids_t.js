/* Rifthelm 0.9.81 / Flashpoint 0.31.0 (docs/plan-flashpoint.md Part 5 item 11, "The next items" entry 5): raids from both
   sides. raids.js's record of a colony's raid on its day (the air's side in world.raids, the ground's in world.defence), the
   raiders left for the ground after the air, the loot cut by the ground and taken once, the half given back; save.js keeping,
   merging and absorbing the air's records (an older galaxy loading with none); fp-raid.js's raid of one ship.
     node tests/flashpoint_bothraids_t.js */
'use strict';
const path = require('path');
const WWW = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Rr = require(WWW + '/raids.js'), Sv = require(WWW + '/save.js'), B = require(WWW + '/flashpoint/fp-battle.js'), Ra = require(WWW + '/flashpoint/fp-raid.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
try {
	const col = '-3,0,23/#0';
	const air = (day, won, got) => ({id: Rr.airId(col, day), col, day, n: 2, won, got: got || []});
	const gnd = (day, won) => ({id: 'm1-' + day, col, day, n: 2, won, su: 1000});
	/* ---- the record ---- */
	ok('1. an air record is known by its colony and day (one a raid)', Rr.airId(col, 112.7) == 'air:' + col + ':112' && Rr.airOk(air(112, true)) && !Rr.airOk({id: 'x', col, day: 1, n: 2}) && !Rr.airOk(Object.assign(air(1, true), {got: [{good: 'Iron', tons: -1}]})));
	let list = Rr.keep([], air(112, false, [{good: 'Water', tons: 40}])); list = Rr.keep(list, air(112, true)); list = Rr.keep(list, air(99, true));
	ok('2. kept: the first record of a day stands, by day', list.length == 2 && list[0].day == 99 && list[1].won === false, list);
	let big = []; for (let d = 0; d < 230; d++) big = Rr.keep(big, Object.assign(air(d, true), {col: 'c' + d}));
	ok('3. the last 200 kept', big.length == 200 && big[0].day == 30);
	const rec = {raids: [air(112, true), air(113, false, [{good: 'Food', tons: 30}])], defence: [gnd(112, true), gnd(114, false)]};
	const b112 = Rr.both(rec, col, 112.4), b114 = Rr.both(rec, col, 114), b120 = Rr.both(rec, col, 120);
	ok('4. both sides of a raid day read from the one record', b112.air.won && b112.ground.won && !b114.air && b114.ground.won === false && !b120.air && !b120.ground && !Rr.both(rec, 'other', 112).air);
	ok('5. the day\'s roll counts the defences of the days before it only', Rr.before(rec.defence, 114.5).length == 1 && Rr.before(rec.defence, 115).length == 2 && Rr.before(null, 3).length == 0);
	/* ---- the air on the ground ---- */
	ok('6. beaten in the air: half as many raiders\' ships come down (rounded down; none from one)', Rr.groundSize(4, air(1, true)) == 2 && Rr.groundSize(3, air(1, true)) == 1 && Rr.groundSize(2, air(1, true)) == 1 && Rr.groundSize(1, air(1, true)) == 0);
	ok('7. lost in the air, or not fought there: the whole raid comes down', Rr.groundSize(3, air(1, false)) == 3 && Rr.groundSize(4, null) == 4);
	/* ---- the loot ---- */
	const got = [{good: 'Water', tons: 300}, {good: 'Food', tons: 41}, {good: 'Ore', tons: 1}];
	ok('8. lost in the air after the ground was held: half the loot (rounded down, nothing of a tonne)', JSON.stringify(Rr.airLoot(got, gnd(1, true))) == JSON.stringify([{good: 'Water', tons: 150}, {good: 'Food', tons: 20}]));
	ok('9. lost in the air after it was lost on the ground: nothing more (looted once)', Rr.airLoot(got, gnd(1, false)).length == 0);
	ok('10. lost in the air with no ground battle: the whole loot', Rr.airLoot(got, null) === got);
	ok('11. lost on the ground after it was lost in the air: nothing more; after the air was held, or with none, the whole loot', Rr.groundLoot(got, air(1, false)).length == 0 && Rr.groundLoot(got, air(1, true)) === got && Rr.groundLoot(got, null) === got);
	ok('12. held on the ground after the air was lost: half the air\'s loot back; nothing after an air win', JSON.stringify(Rr.giveBack(air(1, false, got))) == JSON.stringify([{good: 'Water', tons: 150}, {good: 'Food', tons: 20}]) && Rr.giveBack(air(1, true)).length == 0 && Rr.giveBack(null).length == 0);
	const ds = Rr.days(rec, col, 100, 114);
	ok('13. a colony\'s raid days from both sides, newest first', ds.map(x => x.day).join() == '114,113,112' && ds[1].air && !ds[1].ground && ds[2].air.won && ds[2].ground.won, ds);
	/* ---- save.js ---- */
	const gal = Sv.newGalaxy(10);
	ok('14. a new galaxy has the air\'s record, and raids is one of the world\'s keys', Array.isArray(gal.world.raids) && Sv.WORLD.includes('raids'));
	gal.world.raids = [air(112, true), {id: 'bad'}];
	const un = Sv.unpackGalaxy(JSON.parse(JSON.stringify(gal)));
	ok('15. unpacked: good records kept, bad ones dropped', un.world.raids.length == 1 && un.world.raids[0].id == Rr.airId(col, 112));
	const old = JSON.parse(JSON.stringify(Sv.newGalaxy(5))); delete old.world.raids; delete old.world.defence;
	const uo = Sv.unpackGalaxy(old);
	ok('16. a galaxy saved before it loads with none', uo && Array.isArray(uo.world.raids) && uo.world.raids.length == 0);
	const g2 = JSON.parse(JSON.stringify(un)); g2.world.raids = [air(112, false), air(120, true)];
	const mg = Sv.mergeGalaxy(un, g2, {});
	ok('17. merged by id: both games\' records kept, a day\'s first not overwritten', mg.world.raids.length == 2 && mg.world.raids.find(x => x.day == 112).won === true, mg.world.raids);
	const pk = Sv.packGalaxy(un, null, null, 10);
	ok('18. packed with the galaxy', pk.world.raids.length == 1);
	const Pl = {wallet: {}, markets: {}, mined: {}, warEvents: [], colonies: [], explore: {sys: {}, pl: {}, sold: {}, names: {}}};
	Sv.joinGalaxy(Pl, mg, 'p1');
	ok('19. a pilot joined to the galaxy reads its raids', Pl.raids.length == 2 && Array.isArray(Pl.defence));
	Pl.raids = Rr.keep(Pl.raids, air(130, true)); const g3 = JSON.parse(JSON.stringify(mg)); g3.world.defence = [gnd(131, true)]; g3.world.raids = g3.world.raids.concat([air(131, false)]);
	Sv.absorb(Pl, Sv.unpackGalaxy(g3), 'p1');
	ok('20. a merge absorbed: the other game\'s raids and ground defences in, the pilot\'s own kept', Pl.raids.map(x => x.day).join() == '112,120,130,131' && Pl.defence.length == 1 && Pl.defence[0].day == 131, {r: Pl.raids.map(x => x.day), d: Pl.defence});
	const po = Sv.pilotOnly({player: Object.assign({}, Pl)});
	ok('21. a pilot\'s own save holds no copy of them', po.player.raids === undefined && po.player.defence === undefined);
	/* ---- fp-raid.js: what's left of a raid beaten in the air ---- */
	const S = B.make({seed: 4, mode: 'raid', field: 'colonyport', raiders: 1, bots: false});
	ok('22. a raid of one ship: two waves (3 and 5), the raiders held back for them', S.raid.n == 1 && S.raid.waves.join() == Ra.WAVES[1].join() && Ra.WAVES[1].join() == '3,5' && S.raid.kind != 'points' && S.units.filter(u => u.side == 'B').every(u => u.out));
	const S2 = B.make({seed: 3, mode: 'raid', field: 'colonyport', raiders: 1, bots: true, diff: 'pilot'}); for (let i = 0; i < 25 * 60 * 30 && !S2.over; i++) B.step(S2);
	ok('23. the bots\' battle of one ship ends within the limit, both waves landed', S2.over && S2.over < 25 * 60 + 1 && S2.raid.wave == 2, {over: S2.over, how: S2.how, wave: S2.raid.wave, down: S2.raid.down});
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
