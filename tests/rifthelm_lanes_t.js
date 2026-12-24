/* Rifthelm 0.9.101: traffic through a port's mouth (autopilot.js laneOf, giveWay, mouthFree; dockStation and
   departStation with their `opt`), and the flight panel's row of states fitted to its box (hud.js fitChips), in node.
     node tests/rifthelm_lanes_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Sc = require(path.join(DIR, 'scene.js')), Fl = require(path.join(DIR, 'flight.js')), F = require(path.join(DIR, 'factions.js')), S = require(path.join(DIR, 'ships.js')), Ap = require(path.join(DIR, 'autopilot.js')), H = require(path.join(DIR, 'hud.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + JSON.stringify(d) : '')) } };
const {add, sub, mul, len, dot, norm} = Sc.v, DT = 1 / 30;
try {
	const home = F.majors()[0], wren = S.ships().find(s => s.id == 'wren'), big = S.ships().find(s => s.size == 'L');
	const port = cls => Sc.build(home.star, {day: 200, port: cls, portWorld: home.home.name});
	const mk = (st, ship, local, fwd) => { const s = Fl.create(ship, {p: Sc.toWorldPt(st, local)}); s.radius = Math.max(2, ship.length / 2); s.q = Sc.lookRotation(fwd, st.y); return s };
	/* one coming in from `zIn` in front of the mouth and one going out from just inside it, both flown `lanes` or not.
	   {sep: the least gap between their hulls (m; below 0 they met), docked, out, held: seconds the one coming in waited, hit} */
	const meet = (cls, shipIn, shipOut, zIn, lanes, maxT, startOut) => {
		const sc = port(cls), st = sc.station, D = st.def.dock, a = mk(st, shipIn, [0, 0, D.z + zIn], mul(st.axis, -1)), kB = lanes ? Ap.laneOf(st, Math.max(2, shipOut.length / 2), -1) : 0;
		const b = mk(st, shipOut, [kB, 0, D.z - 30], st.axis); let sep = 1e9, docked = false, out = false, held = 0, hit = null, bOn = false, tDock = null;
		for (let t = 0; t < maxT; t += DT) {
			if (!bOn && t >= (startOut || 0)) bOn = true;
			if (!docked) { const r = Ap.dockStation(a, st, null, Sc, lanes ? {t, others: bOn && !out ? [{p: b.p, v: b.v, r: b.radius}] : []} : undefined); Fl.step(a, r.input, DT, r.frame); if (r.stage == 'hold') held += DT;
				const h = Sc.collide(sc, a, t); if (h && h.kind == 'station') hit = hit || 'in: ' + h.part; const dk = Sc.dockCheck(st, a, t, true); if (dk && dk.ok === true) { docked = true; tDock = t } }
			if (bOn && !out) { const r = Ap.departStation(b, st, Sc, lanes ? {t, others: docked ? [] : [{p: a.p, v: a.v, r: a.radius}]} : undefined); Fl.step(b, r.input, DT, r.frame); if (r.out > 3000) out = true }
			if (bOn && !docked && !out) sep = Math.min(sep, len(sub(a.p, b.p)) - a.radius - b.radius);
			if (docked && out) break;
		}
		return {cls, sep: Math.round(sep), docked, out, held: Math.round(held), hit, tDock: tDock && Math.round(tDock)};
	};
	/* ---- lanes ---- */
	const halo = port('halo').station, half = halo.def.dock.slot[0] / 2;
	ok('1. a small ship keeps a quarter of the mouth\'s width off its middle: in to one side, out to the other; a hull too wide for a side takes the middle', Ap.laneOf(halo, 8, 1) == half / 2 && Ap.laneOf(halo, 8, -1) == -half / 2 && Ap.laneOf(halo, half, 1) == 0 && Ap.laneOf(halo, half - 20, 1) == 12 && Ap.LANE.share == 0.5);
	ok('2. a spinning mouth\'s lanes turn with it; a still one\'s stay', (() => { const sp = port(Object.keys(Sc.STATION).find(c => Sc.STATION[c].dock.spins)).station, a = Ap.lanePoint(sp, 20, 0, Sc), b = Ap.lanePoint(sp, 20, Math.PI / 2 / sp.spin, Sc), c = Ap.lanePoint(halo, 20, 999, Sc); return sp.def.dock.spins && Math.abs(a[0] - 20) < 1e-6 && Math.abs(b[1] - 20) < 1e-6 && Math.abs(b[0]) < 1e-6 && c[0] == 20 && c[1] == 0 })());
	/* ---- the fault, as it was: both down the middle ---- */
	const old = meet('halo', wren, wren, 1500, false, 240);
	ok('3. as it was (no lanes): one coming in and one going out fly down the same line and meet', old.sep < 0, old);
	/* ---- now ---- */
	const small = ['trefoil', 'bloom', 'lantern', 'geode', 'halo'].map(cls => meet(cls, wren, wren, 1500, true, 300));
	ok('4. two small ships at every class of port keep their hulls apart, one docks and the other is out: through a wide slot they pass in their lanes without waiting; where the mouth is a narrow iris the one coming in waits to one side', small.every(r => r.sep > 5 && r.docked && r.out && !r.hit && (Sc.STATION[r.cls].dock.slot ? r.held == 0 : r.held > 3 && r.sep > 100)), small);
	const wide = meet('halo', big, big, 1500, true, 600);
	ok('5. two large ships cannot pass in the mouth: the one coming in waits outside for the one going out, then docks', wide.sep > 30 && wide.held > 3 && wide.docked && wide.out && !wide.hit, wide);
	const wideOld = meet('halo', big, big, 1500, false, 600);
	ok('6. ...where before they met head on', wideOld.sep < 0, wideOld);
	/* the one coming in already in the last of its run: the one about to leave waits for it */
	const late = (() => { const sc = port('halo'), st = sc.station, D = st.def.dock, a = mk(st, big, [0, 0, D.z + 180], mul(st.axis, -1)); a.v = mul(st.axis, -30);
		const others = [{p: a.p, v: a.v, r: a.radius}], free0 = Ap.mouthFree(st, Sc, others, big.length / 2), b = mk(st, big, [0, 0, D.z - 30], st.axis);
		const r = Ap.departStation(b, st, Sc, {t: 0, others}), far = mk(st, big, [0, 0, D.z + 2000], mul(st.axis, -1)); far.v = mul(st.axis, -60);
		return {free0, thr: r.input.throttle, freeFar: Ap.mouthFree(st, Sc, [{p: far.p, v: far.v, r: far.radius}], big.length / 2), freeSmall: Ap.mouthFree(st, Sc, [{p: a.p, v: a.v, r: 8}], 8), freeEmpty: Ap.mouthFree(st, Sc, [], big.length / 2)} })();
	ok('7. the port holds a large ship that is about to leave while a large one is in the last 250 m of its run in (and one already at the mouth stays put); not for one still far out, nor when both are small', !late.free0 && late.thr <= 0.01 && late.freeFar && late.freeSmall && late.freeEmpty, late);
	/* following: a slow ship ahead in the same lane */
	const follow = (() => { const sc = port('halo'), st = sc.station, D = st.def.dock, k = Ap.laneOf(st, wren.length / 2, 1), a = mk(st, wren, [k, 0, D.z + 900], mul(st.axis, -1)), b = mk(st, wren, [k, 0, D.z + 700], mul(st.axis, -1)); let sep = 1e9;
		for (let t = 0; t < 120; t += DT) { b.p = add(b.p, mul(st.axis, -5 * DT)); b.v = mul(st.axis, -5); const r = Ap.dockStation(a, st, null, Sc, {t, others: [{p: b.p, v: b.v, r: b.radius}]}); Fl.step(a, r.input, DT, r.frame); sep = Math.min(sep, len(sub(a.p, b.p)) - a.radius - b.radius) }
		return {sep: Math.round(sep), v: Math.round(len(a.v))} })();
	ok('8. it does not run into a slower ship ahead in its own lane: it slows to its speed and keeps off it', follow.sep > 20 && follow.v <= 8, follow);
	ok('9. alone, it flies as it did: docked in the same time, give or take the slide to its lane', (() => { const a = meet('halo', wren, wren, 1500, true, 300, 1e9), b = meet('halo', wren, wren, 1500, false, 300, 1e9); return a.docked && b.docked && Math.abs(a.tDock - b.tDock) <= 6 })());

	/* ---- the flight panel's row of states ---- */
	const m = (t, size) => t.length * size * 0.62, row = [['COMBAT', 'a', null, 'CBT'], ['FA ON', 'c'], ['MASS LOCKED', 'm', null, 'M-LOCK', 2], ['AUTOPILOT', 'c', null, 'AP'], ['FUEL 3/3', 'm', {u: 3, cap: 3}, '3/3'], ['1.0 g', 'm', null, null, 3]];
	const w11 = Math.ceil(H.fitChips(row, 1e4, m).width), fits = [600, w11 - 6, 330, 280, 240, 190, 150, 90, 40].map(room => [room, H.fitChips(row, room, m)]);
	ok('10. the row never runs past its room, at any width', fits.every(([room, L]) => L.width <= room && L.items.reduce((a, i) => a + i.w, 0) + L.gap * (L.items.length - 1) <= room + 1e-6), fits.map(([r, L]) => [r, Math.round(L.width)]));
	const at = r => fits.find(x => x[0] == r)[1], txt = L => L.items.map(i => i.s).join('|');
	ok('11. with room it is whole at 11 px; a little short of it, smaller type before any short name', at(600).size == 11 && at(600).short == 0 && at(600).items.length == 6 && at(w11 - 6).size == 10 && at(w11 - 6).short == 0, [txt(at(600)), at(w11 - 6).size, w11]);
	ok('12. then short names, as few as will do, the longest savings first: the owner\'s row (combat, FA, mass locked, autopilot, fuel) in the panel\'s 240 px keeps all five', (() => { const L = H.fitChips(row.slice(0, 5), 240, m); return L.items.length == 5 && L.width <= 240 && L.size >= 10 && L.items[1].s == 'FA ON' && L.items.some(i => i.s == 'AP') })(), txt(H.fitChips(row.slice(0, 5), 240, m)));
	ok('13. then the least needed are left out first (the g felt, then MASS LOCKED), never the mode, the flight assist, the autopilot or the fuel', (() => { const L = at(150), s = txt(L); return !/g$/.test(s) && !/LOCK/.test(s) && /CBT/.test(s) && /FA ON/.test(s) && /AP/.test(s) && /3\/3/.test(s) })(), txt(at(150)));
	ok('14. the fuel\'s cells keep their marks at any size', fits.slice(0, 7).every(([room, L]) => L.items.find(i => i.cells).segs == 3));
	const src = require('fs').readFileSync(path.join(DIR, 'hud.js'), 'utf8');
	ok('15. the panel draws that row, to the left of its throttle bar', /fitChips\(chips, tx - 8 - \(bx \+ 12\)/.test(src) && !/for \(const \[s, col, cells\] of chips\)/.test(src));
} catch (e) { N++; console.log('FAIL (threw) ' + e.stack) }
console.log(P + ' passed, ' + N + ' failed');
process.exit(N ? 1 : 0);
