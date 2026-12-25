/* Rifthelm's running lights (0.9.4), the model: where a ship's and a port's lights are and what colour, how each kind
   blinks, the Riftborn's own glow, and when it's dark enough for them.
     node tests/rifthelm_strobes_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Sb = require(path.join(W, 'strobes.js')), Sc = require(path.join(W, 'scene.js')), Su = require(path.join(W, 'surface.js')), Me = require(path.join(W, 'meshes.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const eq = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);

const sh = Sb.ship(30), by = w => sh.filter(l => l.what == w);
ok('1. a ship: red on its left wingtip, green on its right, both blinking as one', by('port').length == 1 && by('port')[0].p[0] < 0 && eq(by('port')[0].col, Sb.COL.red) && by('starboard')[0].p[0] > 0 && eq(by('starboard')[0].col, Sb.COL.green) && by('port')[0].kind == 'nav' && by('port')[0].ph == by('starboard')[0].ph);
/* on the model's own corners: each light at (or just off) a vertex of the hull meshes.js makes */
const m = Me.ship(30, 'high'), near = l => { let b = 1e9; for (let i = 0; i < m.p.length; i += 3) b = Math.min(b, Math.hypot(m.p[i] - l.p[0], m.p[i + 1] - l.p[1], m.p[i + 2] - l.p[2])); return b };
ok('2. ...every light on a corner or tip of the hull (the wingtips, the ridge\'s peak, the fin tips), at the rear, clear of the wing\'s markings', sh.every(l => near(l) < 0.4) && sh.every(l => l.p[2] < 0), sh.map(l => [l.what, +near(l).toFixed(2)]));
ok('3. ...a white strobe on the peak, and two comms lights on the fin tips that blink in turn', by('strobe').length == 1 && eq(by('strobe')[0].col, Sb.COL.white) && by('comms').length == 2 && Math.abs(by('comms')[0].ph - by('comms')[1].ph) == 0.5);
ok('4. bigger hulls carry bigger lights, in the same places by proportion', Sb.ship(300)[0].r > sh[0].r * 5 && Math.abs(Sb.ship(300)[0].p[0] / 300 - sh[0].p[0] / 30) < 1e-9);
/* the patterns */
const duty = (k, ph) => { let on = 0, n = 0; for (let t = 0; t < 60; t += 0.005) { n++; if (Sb.level(k, t, ph || 0) > 0.5) on++ } return on / n };
const flashes = (k, T) => { let c = 0, was = false; for (let t = 0; t < T; t += 0.002) { const on = Sb.level(k, t, 0) > 0.5; if (on && !was) c++; was = on } return c };
ok('5. the wingtip lights flash briefly now and then (off most of the time); the strobe flashes twice each time', duty('nav') > 0.08 && duty('nav') < 0.2 && flashes('strobe', Sb.STROBE.strobe.period * 10 - 0.01) == 20, [duty('nav'), flashes('strobe', 18.99)]);
ok('6. the comms lights blink steadily, half on and half off, one while the other is dark', Math.abs(duty('comms') - 0.5) < 0.02 && [0.1, 0.4, 0.7, 1.0].every(t => (Sb.level('comms', t, 0) > 0) != (Sb.level('comms', t, 0.5) > 0)));
ok('7. an entrance light is steady; a beacon swells and fades; a ring\'s strobes run round it one after another', Sb.level('steady', 3.3, 0) == 1 && Sb.level('beacon', 0, 0.25) > 0.99 && Sb.level('beacon', 0, 0.75) < 0.01 && Sb.level('chase', 0.01, 0) == 1 && Sb.level('chase', 0.01, 0.5) == 0 && Sb.level('chase', 0.01 + Sb.STROBE.chase.period * 0.5, 0.5) == 1);
/* ports */
const st = Object.keys(Sc.STATION).map(c => ({c, def: Sc.STATION[c], L: Sb.station(Sc.STATION[c], Sc.partsOf(c))}));
ok('8. every port\'s entrance: green on the right coming in (its -x, the mouth facing you), red on the left, steady, at the mouth', st.every(x => { const i = x.L.filter(l => l.what == 'in'), o = x.L.filter(l => l.what == 'out'); return i.length == 3 && o.length == 3 && i.every(l => l.p[0] < 0 && eq(l.col, Sb.COL.green) && l.kind == 'steady' && Math.abs(l.p[2] - x.def.dock.z) < 2) && o.every(l => l.p[0] > 0 && eq(l.col, Sb.COL.red)) && i.every(l => l.spin == (x.def.dock.spins ? 1 : 0)) }));
/* (the owner, 2026-12-25) the lanes' lights */
ok('8c. out from every port\'s entrance stand two rows of five lights: one down the incoming side (its -x), one down the departing side (its +x), each further from the axis the further out, steady, lit by day, and turning with the entrance where it turns', st.every(x => { const D = x.def.dock, w = D.slot ? D.slot[0] / 2 : D.iris, i = x.L.filter(l => l.what == 'laneIn'), o = x.L.filter(l => l.what == 'laneOut'), far = L => L.every((l, k) => l.p[2] > D.z + w && (!k || (l.p[2] > L[k - 1].p[2] && Math.abs(l.p[0]) > Math.abs(L[k - 1].p[0]))));
	return i.length == 5 && o.length == 5 && i.every(l => l.p[0] < -w && l.p[1] == 0) && o.every(l => l.p[0] > w) && far(i) && far(o) && [...i, ...o].every(l => l.kind == 'steady' && l.day > 0.5 && l.spin == (D.spins ? 1 : 0)) && i.every((l, k) => l.p[0] == -o[k].p[0] && l.p[2] == o[k].p[2]) }));
{ const L = st.find(x => x.c == 'halo').L, i = L.find(l => l.what == 'laneIn'), o = L.find(l => l.what == 'laneOut'), out = [0, 0, 1], beyond = [0, 0, i.p[2] + 500], between = [0, 0, i.p[2] - 50];
	ok('8d. each has two faces. The incoming side: green outwards (to a ship coming in), red towards the port (to one leaving). The departing side: red outwards, green towards the port', eq(i.col, Sb.COL.green) && eq(i.back, Sb.COL.red) && eq(o.col, Sb.COL.red) && eq(o.back, Sb.COL.green)
		&& eq(Sb.faceCol(i, i.p, beyond, out), Sb.COL.green) && eq(Sb.faceCol(o, o.p, beyond, out), Sb.COL.red) && eq(Sb.faceCol(i, i.p, between, out), Sb.COL.red) && eq(Sb.faceCol(o, o.p, between, out), Sb.COL.green));
	ok('8e. ...whichever way the port lies in space (the way out of its entrance decides), and a light with one face is that colour from anywhere', eq(Sb.faceCol(i, [10, 20, 30], [10, 20, -400], [0, 0, -1]), Sb.COL.green) && eq(Sb.faceCol(i, [10, 20, 30], [10, 20, 400], [0, 0, -1]), Sb.COL.red) && eq(Sb.faceCol({col: Sb.COL.white}, [0, 0, 0], [0, 0, -9], out), Sb.COL.white)) }
/* the right-hand side, worked out: coming in along -z with the port's +y up, right = up x forward */
{ const f = [0, 0, -1], u = [0, 1, 0], r = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
	ok('8b. ...and -x is the right-hand side of a ship coming in (as +x is a ship\'s own right: up x forward)', r[0] == -1 && (() => { const f2 = [0, 0, 1]; return u[1] * f2[2] - u[2] * f2[1] == 1 })()) }
const lan = st.find(x => x.c == 'lantern'), halo = st.find(x => x.c == 'halo'), tre = st.find(x => x.c == 'trefoil');
ok('9. a ring has a strobe on its rim at each joint between its panels, turning with it; a pod a beacon on its outer end', lan.L.filter(l => l.what == 'rim').length == 12 && halo.L.filter(l => l.what == 'rim').length == 12 && halo.L.filter(l => l.what == 'rim').every(l => Math.abs(Math.hypot(l.p[0], l.p[1]) - 930 * 1.01) < 1 && l.spin == 1) && tre.L.filter(l => l.what == 'pod').length == 3 && tre.L.filter(l => l.what == 'pod').every(l => Math.abs(Math.hypot(...l.p) - (112 + 15 * 1.03)) < 0.01));
ok('10. the hub\'s strobes are at its far end from the entrance; radiators\' tips carry red beacons', st.every(x => x.L.filter(l => l.what == 'hub').every(l => Math.abs(l.p[2] - x.def.dock.z) > 60)) && lan.L.filter(l => l.what == 'radiator').length == 4 && lan.L.filter(l => l.what == 'radiator').every(l => eq(l.col, Sb.COL.red)));
/* surface ports */
const sf = Object.keys(Su.KIND).map(k => ({k, L: Sb.surface(Su.parts(Su.layout(k, 104729)))}));
ok('11. surface ports: a red beacon on top of each tall building (masts, towers, cranes), none on the low ones', sf.every(x => x.L.length >= 1 && x.L.every(l => eq(l.col, Sb.COL.red) && l.p[2] > 24 && !/hab|solar|tank|dome|greenhouse|hangar|bunker/.test(l.what))), sf.map(x => [x.k, x.L.map(l => l.what)]));
/* the Riftborn */
const rb = Sb.riftborn(30);
ok('12. a Riftborn hull glows of itself: teal and violet, no red, green or white, pulsing without going out, the pulse running nose to tail', rb.length >= 8 && rb.every(l => l.kind == 'bio' && (eq(l.col, Sb.COL.teal) || eq(l.col, Sb.COL.violet))) && [0, 0.7, 1.9, 3.1].every(t => Sb.level('bio', t, 0) >= Sb.STROBE.bio.floor) && rb.filter(l => l.what == 'ridge').every((l, i, a) => !i || (l.p[2] < a[i - 1].p[2] && l.ph > a[i - 1].ph)));
/* (0.9.6) the Riftborn's own hull */
const rm = Me.riftborn(60, 'high'), sm = Me.ship(60, 'high'), box = m => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.p.length; i += 3) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], m.p[i + j]); hi[j] = Math.max(hi[j], m.p[i + j]) } return {lo, hi} }, rb2 = box(rm), sb2 = box(sm);
let fin = true; for (let i = 0; i < rm.p.length; i++) if (!isFinite(rm.p[i]) || !isFinite(rm.n[i])) fin = false;
let dark = true; for (let i = 0; i < rm.c.length; i += 4) if (Math.max(rm.c[i], rm.c[i + 1], rm.c[i + 2]) > 0.15 || rm.c[i + 3] != 0) dark = false;
ok('12b. a Riftborn hull is a shape of its own: about the span and length of the hull it copies, its nose where that one\'s is, dark-skinned, many times the facets', fin && dark && rm.p.length / 9 > 20 * (sm.p.length / 9) / 2 && Math.abs(rb2.hi[2] - sb2.hi[2]) < 0.5 && rb2.hi[0] > sb2.hi[0] * 0.9 && rb2.hi[0] < sb2.hi[0] * 1.3, {tris: rm.p.length / 9, rb2, sb2});
ok('12c. ...uneven (its left reaches further than its right) and horned (its tips trail back past its middle\'s stern)', -rb2.lo[0] > rb2.hi[0] * 1.04 && rb2.lo[2] < Me.riftShape(60)(1, 0.25)[2] - 10, {lo: rb2.lo, hi: rb2.hi, mid: Me.riftShape(60)(1, 0.25)[2]});
const rl = Sb.riftborn(60, Me.riftPoints(60));
ok('12d. ...and its lights sit on that hull: down the spine, along the edges, at both horns\' tips', rl.length == 11 && rl.every(l => l.kind == 'bio') && rl.filter(l => l.what == 'tail').length == 2 && rl.every(l => { let b = 1e9; for (let i = 0; i < rm.p.length; i += 3) b = Math.min(b, Math.hypot(rm.p[i] - l.p[0], rm.p[i + 1] - l.p[1], rm.p[i + 2] - l.p[2])); return b < 3.5 }), rl.map(l => l.what));
/* dark */
const AU = 1000, sun = {kind: 'star', pos: [0, 0, 0], L: 1}, world = {kind: 'planet', pos: [AU, 0, 0], radius: 10};
ok('13. in daylight it is not dark; behind a world (its shadow, its night side) it is', !Sb.dark([AU - 30, 0, 0], [sun, world], AU) && Sb.dark([AU + 30, 0, 0], [sun, world], AU) && Sb.dark([AU + 10.5, 2, 0], [sun, world], AU) && !Sb.dark([AU + 30, 25, 0], [sun, world], AU) && !Sb.dark([AU - 10.5, 0, 0], [sun, world], AU));
ok('14. far out from the star it is dark, sooner by a dim star; by a black hole always', !Sb.dark([4 * AU, 0, 0], [sun], AU) && Sb.dark([6 * AU, 0, 0], [sun], AU) && Sb.dark([0.6 * AU, 0, 0], [{kind: 'star', pos: [0, 0, 0], L: 0.01}], AU) && Sb.dark([AU, 0, 0], [{kind: 'star', pos: [0, 0, 0], L: 1, bh: true}], AU));
console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
