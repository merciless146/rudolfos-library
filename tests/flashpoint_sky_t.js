/* Rifthelm: Flashpoint 0.2.0's sky and weather, without a browser (docs/plan-flashpoint.md Part 1c; Stage B, item
   6): the battlefield's place and local frame, the sun rising and setting as the world turns (fixed on a locked
   world), the local time and a chosen hour, moons in their phases, the light by day and by night, the sky's colours
   (none without air), the stars turning with the world, the weather from the climate (none without air), its one slow
   change, and what it does to how far soldiers see (fog, the night, lamps).
     node tests/flashpoint_sky_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const K = require(W + '/flashpoint/fp-sky.js'), B = require(W + '/flashpoint/fp-battle.js'), F = require(W + '/factions.js'), G = require(W + '/galaxy.js'), Sc = require(W + '/scene.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const len = a => Math.hypot(...a);
/* worlds from the wars' front systems: one that turns, one locked, one airless, one with moons */
const worlds = []; for (const w of F.wars()) for (const s of w.systems) { for (const p of G.system(s.star).planets) if (!p.gas) worlds.push({star: s.star, p}) ; if (worlds.length > 400) break }
const turning = worlds.find(x => !x.p.locked && x.p.atmo && (x.p.bars || 0) > 0.5 && Math.abs(x.p.day || 1) < 3), locked = worlds.find(x => x.p.locked && x.p.atmo), airless = worlds.find(x => !x.p.atmo), mooned = worlds.find(x => !x.p.locked && x.p.moons && x.p.moons.length);
ok('0. the galaxy has the worlds the checks need', turning && locked && airless && mooned);

/* ---- the place and its frame ---- */
const Pt = K.place(turning.star, turning.p.name, 777, 200), Fr = K.frame(Pt, 200, 0);
ok('1. a place on its world: a latitude within 62°, and a local frame (east, up, north) at right angles', Math.abs(Pt.lat) <= 62 * Math.PI / 180 + 1e-9 && Math.abs(len(Fr.up) - 1) < 1e-9 && Math.abs(Fr.up[0] * Fr.east[0] + Fr.up[1] * Fr.east[1] + Fr.up[2] * Fr.east[2]) < 1e-9 && Math.abs(Fr.north[0] * Fr.east[0] + Fr.north[1] * Fr.east[1] + Fr.north[2] * Fr.east[2]) < 1e-9);
const again = K.place(turning.star, turning.p.name, 777, 200);
ok('2. the same contract gives the same place', again.lat == Pt.lat && again.lon == Pt.lon);
/* ---- the sun over a day ---- */
const D = Math.abs(Pt.body.period) / 86400, samples = []; for (let i = 0; i < 48; i++) samples.push(K.at(Pt, 200 + D * i / 48, 0, null));
const el = samples.map(s => s.elev), up = el.filter(e => e > 0).length;
ok('3. on a turning world the sun rises and sets over one of its days', Math.max(...el) > 0.05 && Math.min(...el) < -0.05 && up > 4 && up < 44, {max: Math.max(...el), min: Math.min(...el), up});
const noonI = el.indexOf(Math.max(...el)), hNoon = samples[noonI].hour, hRise = samples.find((s, i) => i > 0 && samples[i - 1].elev < 0 && s.elev >= 0);
ok('4. the local clock: about noon when the sun is highest, morning when it rises', Math.abs(((hNoon - 12) + 36) % 24 - 12) < 1.2 && hRise && hRise.hour > 2 && hRise.hour < 11.5, {hNoon, rise: hRise && hRise.hour});
const s0 = K.at(Pt, 200, 0, null), s20 = K.at(Pt, 200, 20 * 60, null), turn = Math.acos(Math.min(1, s0.suns[0].dir.reduce((a, x, i) => a + x * s20.suns[0].dir[i], 0)));
ok('5. during a 20-minute battle the sun moves as the world turns (by 360° × 20 min ÷ its day)', Math.abs(turn - 2 * Math.PI * (20 / 1440) / D) < 0.25 * 2 * Math.PI * (20 / 1440) / D + 0.002, {turn, want: 2 * Math.PI * (20 / 1440) / D});
for (const h of [6, 12, 18.5, 0]) { const d = K.when(Pt, 200, h), hh = K.at(Pt, d, 0, null).hour; if (Math.abs(((hh - h) + 36) % 24 - 12) > 0.4) { ok('6. a chosen hour is found on the place\'s clock', false, {h, hh}); break } }
ok('6. a chosen hour (dawn, midday, dusk, midnight) is found on the place\'s clock within a day', K.when(Pt, 200, 12) >= 200 && K.when(Pt, 200, 12) < 200 + D + 1e-9);
const Pl = K.place(locked.star, locked.p.name, 99, 200), l0 = K.at(Pl, 200, 0, null), l1 = K.at(Pl, 200.4, 0, null);
ok('7. a locked world: the place near the terminator (the sun within 15° of the horizon), and it stays put; no local hour', Math.abs(l0.elev) < 15.5 * Math.PI / 180 && Math.abs(l0.elev - l1.elev) < 0.02 && l0.hour == null && K.when(Pl, 200, 12) == 200, {e0: l0.elev, e1: l1.elev});
/* ---- light ---- */
const day = samples[noonI], night = samples[(noonI + 24) % 48];
ok('8. by day the light is the sun\'s, strong, from above; at night it is faint, and the stars show where there\'s air', day.light.day > 0.9 && Math.max(...day.light.col) > 0.4 && day.light.dir[1] > 0 && Math.max(...night.light.col) < Math.max(...day.light.col) * 0.5 && night.sky.stars > 0.5 && day.sky.stars == 0, {d: day.light.col, n: night.light.col, st: [day.sky.stars, night.sky.stars]});
ok('9. a day sky with air is bright and bluish; the night sky dark', day.sky.zen[2] > day.sky.zen[0] && Math.max(...day.sky.zen) > 0.25 && Math.max(...night.sky.zen) < 0.06, {dz: day.sky.zen, nz: night.sky.zen});
const Pa = K.place(airless.star, airless.p.name, 5, 200), a0 = K.at(Pa, 200, 0, null);
ok('10. no air: a black sky by day too, the stars out beside the sun, and no weather', Math.max(...a0.sky.zen) < 0.02 && a0.sky.stars == 1 && K.weather(Pa, 200).kind == 'none', a0.sky);
/* ---- moons ---- */
const Pm = K.place(mooned.star, mooned.p.name, 3, 200), mm = K.at(Pm, 200, 0, null);
ok('11. the world\'s moons are in its sky, each with a size and a phase (0 new to 1 full) and the direction its sun lights it from', mm.moons.length == mooned.p.moons.length && mm.moons.every(m => m.ang > 0 && m.phase >= 0 && m.phase <= 1 && Math.abs(len(m.dir) - 1) < 1e-9 && Math.abs(len(m.sunDir) - 1) < 1e-9));
const ph = []; for (let i = 0; i < 40; i++) ph.push(K.at(Pm, 200 + i * 2, 0, null).moons[0].phase);
ok('12. a moon\'s phase waxes and wanes over its month', Math.max(...ph) > 0.8 && Math.min(...ph) < 0.2, {max: Math.max(...ph), min: Math.min(...ph)});
const moonOf = worlds.find(x => x.p.moons && x.p.moons.length);
if (moonOf) { const Pq = K.place(moonOf.star, moonOf.p.moons[0].name, 4, 200), q = K.at(Pq, 200, 0, null), q2 = K.at(Pq, 200.3, 0, null);
	ok('13. on a moon its planet hangs in the sky, a great disc, and stays put (moons are locked to their planets)', q.planet && q.planet.ang > 0.02 && Math.acos(Math.min(1, q.planet.dir.reduce((a, x, i) => a + x * q2.planet.dir[i], 0))) < 0.05, q.planet) }
/* ---- the stars ---- */
const st = K.stars(Pt);
ok('14. the night\'s stars: the system\'s neighbours by their light, and its other planets as bright points', st.length > 200 && st.filter(x => x.planet).length >= 1 && st.every(x => Math.abs(len(x.dir) - 1) < 1e-9));
const r0 = K.at(Pt, 200, 0, null).rot, r1 = K.at(Pt, 200 + D / 4, 0, null).rot, apply = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
const v0 = apply(r0, st[0].dir), v1 = apply(r1, st[0].dir);
ok('15. the stars turn overhead as the world turns (a quarter of its day apart, a star has moved)', Math.abs(len(v0) - 1) < 1e-9 && Math.acos(Math.min(1, v0.reduce((a, x, i) => a + x * v1[i], 0))) > 0.3);
/* ---- weather ---- */
const kinds = {}; for (const x of worlds.slice(0, 300)) { const Pw = K.place(x.star, x.p.name, 11, 200); for (let d = 0; d < 4; d++) { const w = K.weather(Pw, 200 + d); kinds[w.kind] = (kinds[w.kind] || 0) + 1 } }
ok('16. the weather comes from each world\'s climate: across the front\'s worlds, many kinds (snow, rain, fog, dust, clear and more)', Object.keys(kinds).length >= 8, kinds);
const w1 = K.weather(Pt, 200), w2 = K.weather(Pt, 200);
ok('17. the same place and day: the same weather (everyone in a room has it)', JSON.stringify(w1) == JSON.stringify(w2));
let changes = 0, n = 0; for (const x of worlds.slice(0, 200)) { if (!x.p.atmo) continue; const Pw = K.place(x.star, x.p.name, 17, 200); const w = K.weather(Pw, 200); n++; if (w.kind != w.next) { changes++; if (w.at < 300 || w.at > 840) changes = -999 } }
ok('18. weather changes at most once, in a fifth of battles or fewer, between 5 and 14 minutes in', changes >= 0 && changes / n < 0.25, {changes, n});
const Wc = {kind: 'clear', next: 'fog', at: 400};
ok('19. the change is slow: two minutes from one to the other, how far one sees falling from 1,600 m to 60 m', K.wxAt(Wc, 399).vis > 1500 && K.wxAt(Wc, 460).vis < 1000 && K.wxAt(Wc, 460).vis > 100 && Math.abs(K.wxAt(Wc, 600).vis - 60) < 1e-6);
ok('20. each kind as the plan has it: thick fog 60 m, a blizzard and dust under 110 m, rain and snow falling, lightning in storms', K.WX.fog.vis == 60 && K.WX.blizzard.vis < 110 && K.WX.dust.vis <= 110 && K.WX.rain.fall == 'rain' && K.WX.snow.fall == 'snow' && K.WX.storm.lightning && !K.WX.clear.fall);
/* ---- in the battle ---- */
const Sf = B.make({seed: 2, bots: true, wx: {kind: 'fog', next: 'fog', at: 9999}}); B.step(Sf);
ok('21. fog cuts how far soldiers see to the weather\'s distance (60 m)', Math.abs(Sf.vis - 60) < 1e-6, Sf.vis);
const Sn = B.make({seed: 2, bots: true, dark: 1}); B.step(Sn);
ok('22. a dark night: bots light their lamps, all but every third', Sn.units.filter(q => q.bot && q.lamp).length == Sn.units.filter(q => q.bot && q.i % 3 != 0).length);
const lens = []; for (const [wx, dark] of [[{kind: 'fog', next: 'fog', at: 9999}, 0], [null, 1]]) { const T = B.make({seed: 3, bots: true, wx, dark}); while (!T.over) B.step(T); lens.push(T.over / 60) }
ok('23. battles in fog and at night still end, inside 25 minutes', lens.every(l => l > 5 && l <= 25.01), lens);
const Sp = B.make({seed: 4, dark: 1}); B.step(Sp, {lamp: true}); const me = B.player(Sp); B.step(Sp, {lamp: false});
const Sd = B.make({seed: 5, bots: true, dark: 1}); B.step(Sd); const ob = Sd.units[0], tg = Sd.units[11]; tg.lamp = false; tg.firedAt = -99;
const look = d => { ob.x = 0; ob.z = 60; tg.x = 0; tg.z = 60 - d; ob.y = require(W + '/flashpoint/fp-field.js').groundAt(0, 60); tg.y = require(W + '/flashpoint/fp-field.js').groundAt(0, 60 - d); return B.sees(Sd, ob, tg) };
const near = look(25), far = look(40); tg.lamp = true; const lit = look(40);
ok('23b. a moonless night: an unlit soldier is seen within 30 m, not at 40 m; with a lamp, at 40 m', near && !far && lit, {near, far, lit});
ok('24. the player\'s lamp follows the controls', me.lamp === false);
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
