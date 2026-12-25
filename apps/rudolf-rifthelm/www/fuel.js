/* ===== Rifthelm: fuel (0.9.1; the owner, 2026-12-06).
   - A ship's fuel is kept in cells, one cell a unit of the Fuel commodity. The core fuel tank holds the hull's own
     (by its length and the tank's grade, as before 0.9.1), and Fuel tank modules in internal slots hold more, the
     bigger the slot. Tanks hold only fuel; the hold holds Fuel as cargo. Fuel goes from the hold into the tanks (a
     unit a cell), never back.
   - Jumps and lanes cost cells: a leg's cost in stock tanks (travel.js) times the hull's stock tank.
   - Weight: what a ship carries (the hold's tonnes, ore in its refinery, its tanks' cells at a quarter of a tonne
     each) against its dry weight shortens its jump range and slows its handling (acceleration and turning, not its
     top speed). Fuel in tanks weighs a quarter of fuel in the hold.
   - Refineries make Fuel (fuel mode): Water ice and Coal, two tonnes to a unit, mined or from the hold.
   - Hydrogen scoops fill the tanks near a star, and only in cruise (the owner, 2026-12-25: play.js fuelStep) (not a white dwarf, a neutron star or a black hole): within six of its
     radii, faster the closer, down to three, where cruise ends (scene.js); within four, the star heats the ship, more
     with a scoop open and more from a hotter star (in normal space a ship can go closer, and hotter, but gathers nothing); past the ship's heat limit its modules cook (combat.js).
   Pure functions on plain data. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const FUEL = {perMetre: 0.35, tankK: 0.8, cellW: 0.25, hullPerM2: 0.15, rangeExp: 0.5, handleExp: 0.5,
	ratio: 0.5, ores: ['Water', 'Coal'], holdRate: 0.25,
	zone: 6, hotZone: 4, at: 3, scoopBase: 0.25, scoopGrow: 1.8, heat: 0.6, heatScoop: 1.5, noScoop: ['D', 'NS', 'BH']};
const sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
const r2 = x => Math.round(x * 100) / 100;

/* one stock tank of the hull, in cells: what travel.js's costs are counted in */
const stockUnits = ship => Math.max(1, (ship.length || 10) * FUEL.perMetre);
/* the core tank's cells (gradeK: its grade's figure, 1 for C) and an internal Fuel tank's, by its size */
const coreCells = (ship, gradeK) => Math.max(2, Math.round(stockUnits(ship) * (1 + ((gradeK || 1) - 1) * 3)));
const tankCells = size => Math.max(1, Math.round(2.5 * Math.pow(4, size - 1) * FUEL.tankK));   /* (a cargo rack's tonnes, outfit.js rack, times 0.8) */
/* a leg's cost (in stock tanks, travel.js) in cells */
const legUnits = (tanks, ship) => tanks * stockUnits(ship);
/* weight */
const hullT = ship => FUEL.hullPerM2 * Math.pow(ship.length || 10, 2);
const laden = (P, fuelU) => sum(P && P.cargo) + sum(P && P.refinery) + (fuelU || 0) * FUEL.cellW;
const loadK = (ship, P, fuelU) => { const h = hullT(ship); return h / (h + laden(P, fuelU)) };
/* the jump range laden (ship.jump: empty), to the hundredth of a parsec */
const range = (ship, P, fuelU) => ship.jump ? Math.floor(ship.jump * Math.pow(loadK(ship, P, fuelU), FUEL.rangeExp) * 100) / 100 : 0;
const handling = (ship, P, fuelU) => Math.pow(loadK(ship, P, fuelU), FUEL.handleExp);

/* fuel from the hold into the tanks: whole units, as many as there are cells free (the last may be part-filled: what
   doesn't fit is lost). Returns {moved, fuelU} */
function transfer(P, fuelU, cap) {
	const have = Math.floor((P.cargo && P.cargo.Fuel) || 0), free = cap - fuelU;
	const n = Math.min(have, free > 0.05 ? Math.ceil(free - 0.05) : 0);
	if (n <= 0) return {moved: 0, fuelU};
	P.cargo.Fuel -= n; if (P.cargo.Fuel <= 0) { delete P.cargo.Fuel; if (P.cost) delete P.cost.Fuel }
	return {moved: n, fuelU: Math.min(cap, fuelU + n)};
}
/* a refinery in fuel mode: what an ore makes. Water ice and Coal make Fuel, two tonnes to a unit; others as they are */
const fuelOre = (good, t, on) => on && FUEL.ores.includes(good) ? {good: 'Fuel', t: t * FUEL.ratio} : {good, t};
/* a refinery in fuel mode works on the hold's Water and Coal too: how much it takes this step (t), for refine() to
   turn into Fuel. bins: the refinery's size (outfit.js) */
function holdOre(P, dt, bins) {
	if (!bins || !P.cargo) return null;
	const good = FUEL.ores.find(g => (P.cargo[g] || 0) > 0); if (!good) { P.refineAcc = 0; return null }
	/* in tenths of a tonne (a twentieth of a unit of Fuel: exact in the bins' hundredths) */
	P.refineAcc = (P.refineAcc || 0) + FUEL.holdRate * bins * dt; if (P.refineAcc < 0.1) return null;
	const q = Math.floor(P.refineAcc * 10 + 1e-9) / 10; P.refineAcc -= q;
	const t = Math.min(P.cargo[good], q);
	P.cargo[good] = r2(P.cargo[good] - t); if (P.cargo[good] <= 0) { delete P.cargo[good]; if (P.cost) delete P.cost[good] }
	return {good, t};
}

/* a hydrogen scoop's figure (cells a second at three of a star's radii, as close as cruise goes; two before cruise was needed): by its size and grade */
const scoopRate = (size, gradeK) => FUEL.scoopBase * Math.pow(FUEL.scoopGrow, (size || 1) - 1) * (gradeK || 1);
/* near a star (a scene body: cls, radius, T), at distance d from its centre: the scoop's fill (cells/s, rate: its
   figure, 0 with none) and the star's heat on the ship (of its capacity a second) */
function star(body, d, rate) {
	if (!body || body.kind != 'star' || body.bh || FUEL.noScoop.includes(body.cls) || !(body.radius > 0)) return {fill: 0, heat: 0, x: 0, can: false};
	const x = Math.min(1, body.radius / Math.max(d, body.radius)), near = x >= 1 / FUEL.zone;
	const fill = near && rate ? rate * Math.pow(FUEL.at * x, 2) : 0;
	const hot = Math.min(2, Math.max(0.6, Math.sqrt((body.T || 5800) / 5800)));
	const heat = x >= 1 / FUEL.hotZone ? FUEL.heat * x * x * hot * (fill > 0 ? FUEL.heatScoop : 1) : 0;
	return {fill, heat, x, can: near};
}

const RiftFuel = {FUEL, stockUnits, coreCells, tankCells, legUnits, hullT, laden, loadK, range, handling, transfer, fuelOre, holdOre, scoopRate, star};
if (typeof module != 'undefined') module.exports = RiftFuel; else root.RiftFuel = RiftFuel;
})(this);
