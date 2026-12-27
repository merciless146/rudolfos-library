/* Rifthelm: what a world knows about itself (docs/plan-rifthelm-ultra-worlds.md, Part 1, items 1 to 5 and 7): sea level,
   air, vegetation, sand and ice, each from a draw of the world's own, so that nothing a world had before changes.
     node tests/rifthelm_worldfacts_t.js
   "Before" is the galaxy as it stood in main before these facts: a digest of every field the worlds of 5,000 sampled
   systems had then (numbers to nine figures), taken from that code, in the normal galaxy and in the Rift. */
const path = require('path'), crypto = require('crypto');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const G = require(path.join(DIR, 'galaxy.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + d : '')) } };
const pct = x => (100 * x).toFixed(1) + '%';

/* ---- before and after ---- */
const OLD = ['i', 'a', 'M', 'R', 'rho', 've', 'g', 'Teq', 'Ts', 'atmo', 'bars', 'gas', 'inHZ', 'locked', 'esi', 'water', 'life', 'alive', 'type', 'ring', 'res', 'name', 'year', 'day', 'ringDensity', 'dried', 'host', 'ruins', 'rift', 'precursor', 'moon', 'parent', 'dist', 'titan'];
/* (rift: with the type and the life of its habitable worlds left out, water and an ESI of 0.7 or more: those became
   living worlds and Wastelands, Part 1 item 6 and Part 9, tests/rifthelm_riftlife_t.js; riftAll, with them in, is what
   the Rift was before that) */
const BEFORE = {normal: 'f17af11f81ebfd3ba8f1486b6e3e38f32acbd512d5408bbc43a90a77831593d7', rift: '6f619162589f7a524bf0c12ba31bdbe61342c15f13693900f26224bf3194798b', riftAll: '50fe480e803a8270c3958b34eea1a59b9f65ae9a085aeb15c1eaa3a3626d6d77'};
const val = v => typeof v == 'number' ? v.toPrecision(9) : Array.isArray(v) ? '[' + v.join(',') + ']' : String(v);
/* (materials added after these facts, from draws of their own, are left out of a world's list: the rest must be as it was) */
const LATER = ['Lithium', 'Sodium'];
function digest(stars, mask) {
	const h = crypto.createHash('sha256');
	const one = p => { const skip = mask ? mask(p) : []; let s = ''; for (const k of OLD) if (k in p && !skip.includes(k)) s += k + '=' + val(k == 'res' ? p.res.filter(g => !LATER.includes(g)) : p[k]) + ';'; return s };
	for (const s of stars) { const sy = G.system(s); h.update(s.id + '|' + sy.planets.length + '\n'); for (const p of sy.planets) { h.update(one(p) + '\n'); for (const m of p.moons || []) h.update(' ' + one(m) + '\n') } }
	return h.digest('hex');
}
const S5 = G.sampleGalaxy(5000, 4242);
ok('1. no field a world had before has changed: 5,000 sampled systems of the normal galaxy, compared with before', digest(S5) == BEFORE.normal);
ok('2. nor in the Rift, but the type and the life of its habitable worlds (now living worlds or Wastelands): the same 5,000 systems\' other selves', digest(S5.map(G.riftOf), p => p.water && p.esi >= 0.7 ? ['type', 'alive'] : []) == BEFORE.rift && digest(S5.map(G.riftOf)) != BEFORE.riftAll);

/* ---- the facts ---- */
const FACT = ['sea', 'air', 'flora', 'floraCol', 'floraThin', 'sand', 'ice'];
const worlds = (stars, rift) => { const out = []; for (const s0 of stars) { const s = rift ? G.riftOf(s0) : s0; for (const p of G.system(s).planets) { out.push({s, p}); for (const m of p.moons || []) out.push({s, p: m, moon: true}) } } return out };
const S = G.sampleGalaxy(20000, 77), W = worlds(S), R = worlds(S, true), ALL = W.concat(R);
{
	const again = worlds(S.slice(0, 3000)), first = W.slice(0, again.length);
	ok('3. every world has every fact, and the same when asked again', ALL.every(w => FACT.every(k => k in w.p)) && again.length > 5000 && again.every((w, i) => FACT.every(k => w.p[k] === first[i].p[k])));
	const ids = new Set(); let n = 0, dup = 0;
	for (const s of S.slice(0, 4000)) { const sy = G.system(s); for (const p of sy.planets) { const st = p.host ? {id: s.id + ':B'} : s; for (const id of [G.worldId(st, p), ...(p.moons || []).map(m => G.worldId(st, p, m))]) { n++; if (ids.has(id)) dup++; ids.add(id) } } }
	ok('4. every world and moon has an id of its own (a companion star\'s worlds too)', n > 10000 && !dup, n + ' ids, ' + dup + ' twice');
}
/* the sea */
{
	const F = G.FACTS.sea, wet = W.concat(R).filter(w => w.p.water), dry = ALL.filter(w => !w.p.water);
	const inR = w => { const [lo, hi] = F[w.p.type] || F.other; return w.p.sea >= lo * (1 - F.hot[2] - F.thinAir[2]) - 1e-9 && w.p.sea <= hi + 1e-9 };
	const of = t => wet.filter(w => w.p.type == t).map(w => w.p.sea), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
	ok('5. the sea: only a world with liquid water has one, and it lies in its type\'s range', wet.length > 1500 && dry.length > 100000 && dry.every(w => w.p.sea === 0) && wet.every(w => w.p.sea > 0 && w.p.sea <= 1 && inR(w)), wet.length + ' wet');
	const oc = of('Ocean'), el = of('EarthLike').concat(of('Terra')), fo = of('Forest');
	ok('6. Ocean worlds stand highest (0.85 to 1), Earth-like and Terran in the middle (0.45 to 0.8), Forest lower; a hot or thin-aired world lower in its range', oc.length > 300 && Math.min(...oc) >= 0.85 && el.length > 150 && Math.min(...el) >= 0.45 && Math.max(...el) <= 0.8 && fo.length > 80 && Math.max(...fo) <= 0.6 && mean(fo) < mean(el) && mean(el) < mean(oc)
		&& mean(wet.filter(w => w.p.type == 'Desert').map(w => w.p.sea)) < mean(wet.filter(w => w.p.type == 'Tundra').map(w => w.p.sea)), [mean(oc), mean(el), mean(fo)].map(x => x.toFixed(2)).join(' '));
}
/* the air */
{
	const LIST = ['nitrogen-oxygen', 'nitrogen', 'carbon-dioxide', 'methane', 'sulphur', 'water-vapour', 'thin'];
	const gas = ALL.filter(w => w.p.gas), bare = ALL.filter(w => !w.p.gas && !w.p.atmo), air = ALL.filter(w => !w.p.gas && w.p.atmo), live = W.filter(w => w.p.alive);
	ok('7. the air: a gas giant\'s is hydrogen, an airless world has none, every other world one of the seven', gas.length > 5000 && gas.every(w => w.p.air == 'hydrogen') && bare.every(w => w.p.air === null) && air.length > 20000 && air.every(w => LIST.includes(w.p.air)) && LIST.every(a => air.some(w => w.p.air == a)));
	ok('8. a living world breathes nitrogen-oxygen; any other air under 0.15 bar is thin, and no thicker air is', live.length > 500 && live.every(w => w.p.air == 'nitrogen-oxygen') && air.every(w => (w.p.air == 'thin') == (w.p.bars < G.FACTS.thin && !w.p.alive)), live.length + ' living');
	const share = (l, a) => l.filter(w => w.p.air == a).length / l.length, hot = air.filter(w => w.p.Ts > 500 && w.p.bars >= 0.15), cold = air.filter(w => w.p.Ts < 120 && w.p.bars >= 0.15), mid = air.filter(w => w.p.Ts > 200 && w.p.Ts < 400 && w.p.bars >= 0.15);
	ok('9. by temperature: sulphur only on scorching or crushing worlds, methane mostly on frozen ones', share(hot, 'sulphur') > 0.35 && share(cold, 'methane') > 0.35 && share(mid, 'methane') < 0.1 && air.filter(w => w.p.air == 'sulphur').every(w => w.p.Ts > 330 || w.p.bars > 30), pct(share(hot, 'sulphur')) + ' ' + pct(share(cold, 'methane')));
}
/* vegetation */
{
	const F = G.FACTS.flora, COLS = ['violet', 'crimson', 'rust', 'teal', 'black'];
	const live = W.filter(w => w.p.alive), trace = W.filter(w => !w.p.alive && w.p.life && !w.p.gas && !w.moon), rest = W.filter(w => !(w.p.alive || w.p.life) || w.p.gas || w.moon), grown = live.concat(trace);
	ok('10. vegetation in the normal galaxy: on every living world, sparse on every world with traces of life, nowhere else', live.every(w => w.p.flora && !w.p.floraThin) && trace.length > 500 && trace.every(w => w.p.flora && w.p.floraThin) && rest.every(w => w.p.flora === null && w.p.floraCol === null && w.p.floraThin === false));
	const green = grown.filter(w => w.p.flora == 'green').length / grown.length;
	ok('11. there, 85% of it green and 15% alien', Math.abs(green - F.green) < 0.03 && F.green == 0.85, pct(green) + ' of ' + grown.length);
	const hab = R.filter(w => G.riftHabitable(w.p)), veg = hab.filter(w => w.p.flora), share = veg.length / hab.length, rg = veg.filter(w => w.p.flora == 'green').length / veg.length;
	ok('12. in the Rift: 70% of the habitable worlds (water and an ESI of 0.7 or more) have vegetation, and no other world', hab.length > 2000 && Math.abs(share - F.riftShare) < 0.03 && F.riftShare == 0.7 && F.riftEsi == 0.7 && R.filter(w => !G.riftHabitable(w.p)).every(w => w.p.flora === null) && hab.every(w => !!w.p.flora == G.riftGrown(w.s.companion && w.p.host ? {id: w.s.id + ':B'} : w.s, w.p)), pct(share) + ' of ' + hab.length);
	ok('13. there, 90% of it alien and 10% green', Math.abs(rg - F.riftGreen) < 0.03 && F.riftGreen == 0.1, pct(rg) + ' of ' + veg.length);
	const alien = grown.concat(veg).filter(w => w.p.flora == 'alien'), starT = w => w.p.host ? w.s.companion.T : w.s.T, dim = alien.filter(w => starT(w) < 3300), hotS = alien.filter(w => starT(w) >= 6000);
	ok('14. green vegetation is green; alien vegetation has a colour by its star\'s light: near-black or rust under a dim red star, teal or violet under a hot one', grown.concat(veg).filter(w => w.p.flora == 'green').every(w => w.p.floraCol == 'green') && alien.length > 1500 && alien.every(w => COLS.includes(w.p.floraCol)) && COLS.every(c => alien.some(w => w.p.floraCol == c))
		&& dim.every(w => /black|rust/.test(w.p.floraCol)) && hotS.length > 20 && hotS.every(w => /teal|violet/.test(w.p.floraCol)), alien.length + ' alien, ' + dim.length + ' dim, ' + hotS.length + ' hot');
}
/* sand */
{
	const S0 = G.FACTS.sand, land = W.filter(w => !w.p.gas && !w.moon), black = l => l.filter(w => w.p.sand == 'black').length / l.length;
	const age = w => w.s.age, plain = land.filter(w => age(w) >= S0.youngAge && w.p.g <= S0.heavyG && w.p.Ts <= 500 && !(w.p.locked && w.p.a < 0.1));
	ok('15. sand: tan or black on every world with ground (none on a gas giant), black on about 30% of worlds', ALL.every(w => w.p.gas ? w.p.sand === null : /^(tan|black)$/.test(w.p.sand)) && Math.abs(black(land) - 0.3) < 0.04, pct(black(land)) + ' of ' + land.length);
	ok('16. black sand is likelier on a young, a heavy or a volcanic world', black(land.filter(w => age(w) < S0.youngAge)) > black(plain) + 0.1 && black(land.filter(w => w.p.g > S0.heavyG)) > black(plain) + 0.08 && black(land.filter(w => w.p.Ts > 500)) > black(plain) + 0.15, pct(black(plain)) + ' plain');
}
/* ice */
{
	const air = ALL.filter(w => !w.p.gas && w.p.atmo), none = ALL.filter(w => w.p.gas || !w.p.atmo), lock = air.filter(w => w.p.locked && !w.moon), turn = air.filter(w => !(w.p.locked && !w.moon));
	const I = G.FACTS.ice, mean = a => a.reduce((x, y) => x + y.p.ice, 0) / a.length;
	ok('17. ice: a world with air has an ice line (a latitude of 0 to 90 where it turns, 0 to 180 from the point under the star where it is locked); a gas giant or an airless world none', none.every(w => w.p.ice === null) && turn.length > 5000 && turn.every(w => w.p.ice >= 0 && w.p.ice <= 90) && lock.length > 5000 && lock.every(w => w.p.ice >= 0 && w.p.ice <= 180) && lock.some(w => w.p.ice > 90));
	ok('18. by temperature: a frozen world is ice all over, a hot one has none, and between the two a warmer world\'s ice begins farther off', turn.filter(w => w.p.Ts <= I.turning[0]).every(w => w.p.ice === 0) && turn.filter(w => w.p.Ts >= I.turning[1]).every(w => w.p.ice === 90) && lock.filter(w => w.p.Ts <= I.locked[0]).every(w => w.p.ice === 0) && lock.filter(w => w.p.Ts >= I.locked[1]).every(w => w.p.ice === 180)
		&& mean(turn.filter(w => w.p.Ts > 240 && w.p.Ts < 260)) < mean(turn.filter(w => w.p.Ts > 270 && w.p.Ts < 290)) - 20 && mean(lock.filter(w => w.p.Ts > 220 && w.p.Ts < 250)) < mean(lock.filter(w => w.p.Ts > 280 && w.p.Ts < 310)) - 50);
	const earth = turn.filter(w => w.p.Ts > 285 && w.p.Ts < 291);
	ok('19. a world as warm as Earth has its ice from about 70 to 80 degrees of latitude', earth.length > 20 && earth.every(w => w.p.ice >= 65 && w.p.ice <= 84), earth.length + ' worlds, mean ' + (earth.length ? mean(earth).toFixed(0) : '-'));
}
/* the galaxy the great powers were laid out in (measured without these facts) is as it was */
{
	const before = G.legacy(() => G.system(S5[0]).planets.concat(...S5.slice(1, 400).map(s => G.system(s).planets)));
	ok('20. the galaxy as the great powers rose in it is measured as before (no facts there, nothing moved)', before.length > 1000 && before.every(p => !('sea' in p)));
}
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
