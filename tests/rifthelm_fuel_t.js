/* Rifthelm's fuel (0.9.1, fuel.js; the owner, 2026-12-06): cells (a unit of Fuel each) in the core tank and Fuel tank
   modules, more the bigger; jumps cost cells; weight (the hold's tonnes, tank cells at a quarter) shortens the jump range
   and slows handling; Fuel from the hold into the tanks, never back; refineries make Fuel from Water ice and Coal;
   hydrogen scoops near a star, faster and hotter the closer, never at a white dwarf, neutron star or black hole; saves
   from before keep their fuel.
     node tests/rifthelm_fuel_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const Fu = req('fuel.js'), O = req('outfit.js'), S = req('ships.js'), T = req('travel.js'), Mi = req('mining.js'), Sv = req('save.js'), Tr = req('trade.js'), Fl = req('flight.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const hull = id => S.ships().find(h => h.id == id);
try {
	const sh = hull('shrike'), d0 = O.derive(sh);
	ok('1. the core tank holds the hull\'s own cells (as many as its stock tank of before)', d0.cellsCore == Math.round(sh.length * 0.35) && d0.cells == d0.cellsCore, d0.cells);
	const L = O.layout(sh), fit = O.stock(sh), i = fit.internal.findIndex(m => !m || m.id == 'cargo'); fit.internal[i] = {id: 'tank', size: L.internal[i], grade: 'C'};
	const d1 = O.derive(sh, fit);
	ok('2. a Fuel tank module adds cells, more the bigger (and it is not hold space)', d1.cells == d0.cells + Fu.tankCells(L.internal[i]) && Fu.tankCells(3) > Fu.tankCells(2) && Fu.tankCells(2) > Fu.tankCells(1) && d1.cargo <= d0.cargo, {cells: d1.cells, cargo: d1.cargo});
	const fitB = O.stock(sh); fitB.core.fuel.grade = 'A';
	ok('3. a better core tank holds more cells', O.derive(sh, fitB).cells > d0.cells);
	ok('4. both are sold: the Fuel tank (C, sizes 1-7) and the hydrogen scoop (C to A, sizes 1-6)', O.CAT.tank.cat == 'internal' && O.CAT.tank.sizes[1] == 7 && O.CAT.scoop.grades == 'CBA' && O.offers(sh, {cat: 'internal', i: 0}, {kind: 'station', cls: 'lantern'}).some(o => o.id == 'tank'));
	/* jumps in cells */
	const r = T.route ? null : null, leg = {kind: 'jump', d: 3}, can = T.canMake(leg, 5, d0.cells / Fu.stockUnits(sh));
	ok('5. a jump costs cells: its cost in stock tanks times the hull\'s stock tank', can.ok && Math.abs(Fu.legUnits(can.cost, sh) - can.cost * sh.length * 0.35) < 1e-9 && Fu.legUnits(T.TRAVEL.fullJump, sh) < d0.cells);
	/* weight */
	const hauler = hull('drover'), dh = O.derive(hauler), empty = {cargo: {}}, full = {cargo: {Iron: dh.cargo}};
	ok('6. a full hold shortens the jump range (about a third for a hauler) and slows handling; empty, the hull\'s own', Fu.range(dh, empty, 0) == dh.jump && Fu.range(dh, full, 0) < dh.jump * 0.75 && Fu.range(dh, full, 0) > dh.jump * 0.55 && Fu.handling(dh, full, 0) < 0.8 && Fu.handling(dh, empty, 0) == 1, {r: Fu.range(dh, full, 0), h: Fu.handling(dh, full, 0)});
	const inHold = Fu.laden({cargo: {Fuel: 20}}, 0), inTank = Fu.laden({cargo: {}}, 20);
	ok('7. fuel in the tanks weighs a quarter of fuel in the hold', inTank * 4 == inHold, {inHold, inTank});
	const s = Fl.create(sh), s2 = Fl.create(sh); s2.load = 0.5; Fl.step(s, {throttle: 1}, 0.5); Fl.step(s2, {throttle: 1}, 0.5);
	ok('8. in flight a laden ship accelerates more slowly', Math.hypot(...s2.v) < Math.hypot(...s.v) * 0.7 && Math.hypot(...s2.v) > 0, [Math.hypot(...s.v), Math.hypot(...s2.v)]);
	/* the hold to the tanks */
	const Pl = {cargo: {Fuel: 5, Iron: 2}, cost: {Fuel: 10}}; let t = Fu.transfer(Pl, 6.5, 8);
	ok('9. Fuel moves from the hold into the tanks, whole units, as many as fit (the last cell part-filled)', t.moved == 2 && t.fuelU == 8 && Pl.cargo.Fuel == 3, {t, c: Pl.cargo});
	t = Fu.transfer(Pl, 8, 8);
	ok('10. ...never more than fits, and never back', t.moved == 0 && Pl.cargo.Fuel == 3 && typeof Fu.untransfer == 'undefined');
	/* refineries */
	ok('11. a refinery in fuel mode makes Fuel from Water ice and Coal (two tonnes a unit), other ore as itself', JSON.stringify(Fu.fuelOre('Water', 0.6, true)) == '{"good":"Fuel","t":0.3}' && Fu.fuelOre('Coal', 1, true).good == 'Fuel' && Fu.fuelOre('Iron', 1, true).good == 'Iron' && Fu.fuelOre('Water', 1, false).good == 'Water');
	const Pr = {cargo: {Water: 3}, cost: {}}; let made = 0;
	for (let k = 0; k < 200 && Pr.cargo.Water; k++) { const o = Fu.holdOre(Pr, 0.1, 3); if (!o) continue; const rr = Mi.refine(Pr, 'Fuel', o.t * Fu.FUEL.ratio, 3, 50); made += rr.made.length }
	ok('12. ...working the hold\'s Water into Fuel units in the hold', !Pr.cargo.Water && Pr.cargo.Fuel == 1 && made == 1 && Math.abs((Pr.refinery.Fuel || 0) - 0.5) < 0.02, Pr);
	/* hydrogen scoops */
	const sun = {kind: 'star', cls: 'G', radius: 1000, T: 5800}, rate = Fu.scoopRate(2, 1);
const at3 = Fu.star(sun, 3000, rate), at5 = Fu.star(sun, 5000, rate), at7 = Fu.star(sun, 7000, rate), at17 = Fu.star(sun, 1700, rate), at35 = Fu.star(sun, 3500, rate);
	ok('13. a scoop fills faster the closer: its figure at three radii (as close as cruise goes), nothing past six', Math.abs(at3.fill - rate) < 1e-9 && at5.fill < at3.fill && at5.fill > 0 && at7.fill == 0 && at35.fill < at3.fill && at35.fill > at5.fill);
	ok('14. within four radii the star heats the ship, more the closer and more with the scoop open; out past four, none', at17.heat > 0.12 && Fu.star(sun, 1700, 0).heat < at17.heat && at35.heat > 0 && at35.heat < at17.heat && Fu.star(sun, 3500, 0).heat < at35.heat && at5.heat == 0, {h17: at17.heat, h35: at35.heat});
	const blue = Fu.star({kind: 'star', cls: 'B', radius: 1000, T: 20000}, 2000, rate);
	ok('15. a hotter star heats more', blue.heat > Fu.star(sun, 2000, rate).heat);
	ok('16. no scooping at a white dwarf, a neutron star or a black hole', ['D', 'NS', 'BH'].every(c => Fu.star({kind: 'star', cls: c, radius: 1000, T: 9000}, 2000, rate).fill == 0) && Fu.star({kind: 'star', cls: 'G', radius: 1000, bh: true}, 2000, rate).fill == 0);
	ok('17. a bigger, better scoop fills faster; explorers come with one', Fu.scoopRate(3, 1.3) > Fu.scoopRate(1, 1) && S.ships().filter(h => /explor/.test(h.role)).every(h => O.derive(h).scoop > 0));
	/* refuelling at a port prices the cells */
	const mkt = {prices: {Fuel: {price: 10}}};
	ok('18. refuelling prices the empty cells (Fuel tanks\' too)', Math.abs(Tr.refuelCost(d1, 0.5, mkt) - d1.cells * 0.5 * 10) < 1e-6);
	/* saves */
	const g = {power: 0, port: null, ship: 'shrike', day: 1, t: 0, docked: false, star: {id: 'x', x: 0, y: 0, z: 0}, fuel: 0.5, fuelU: 3.25, s: {p: [0, 0, 0], v: [0, 0, 0], q: [1, 0, 0, 0], w: [0, 0, 0], fa: true}, fit: {modules: []}, settings: {}};
	const packed = Sv.pack(g);
	ok('19. the save keeps the cells (and the fraction, for older versions)', packed.fuelU == 3.25 && packed.fuel == 0.5);
	const old = JSON.parse(JSON.stringify(packed)); delete old.fuelU;
	const un = Sv.unpack ? Sv.unpack(old) : null;
	ok('20. a save from before 0.9.1 has no cells: its fraction stands (play.js fills the tanks to that share)', !un || un.fuelU == null);
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
