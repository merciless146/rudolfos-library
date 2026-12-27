/* Rifthelm's clouds and slow weather (docs/plan-rifthelm-ultra-worlds.md, Part 6; Part 8 item 3), in node: clouds.js (how
   much cloud from the air's pressure, what it looks like from its composition, its pattern from the world, its slow change
   by the game's clock), the renderer's copy of its numbers, and the switch.
     node tests/rifthelm_clouds_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Cl = require(path.join(DIR, 'clouds.js')), Ux = require(path.join(DIR, 'ultra.js')), G = require(path.join(DIR, 'galaxy.js')), I = require(path.join(DIR, 'i18n.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const pts = (k, seed) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, o = []; for (let i = 0; i < k; i++) { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); o.push([q * Math.cos(a), q * Math.sin(a), z]) } return o };
const S = pts(4000, 5), mean = (Pm, hi, L) => S.reduce((a, v) => a + Cl.density(v, Pm, hi, L), 0) / S.length;
const earth = b => ({air: 'nitrogen-oxygen', bars: b, water: true, Ts: 270, day: 1}), dryCO2 = b => ({air: 'carbon-dioxide', bars: b, water: false, Ts: 400, day: 1});
try {
	/* how much, from the pressure */
	const c = b => Cl.cover(earth(b));
	ok('1. no cloud under 0.05 bar, wisps to 0.3 bar, about half the sky at 1 bar, heavy over 3, a whole veil from 10', c(0.02) == 0 && c(0.05) == 0 && c(0.1) > 0 && c(0.3) == 0.15 && c(1) == 0.5 && c(3) == 0.75 && c(5) > 0.75 && c(10) == 1 && c(60) == 1, [0.02, 0.1, 0.3, 1, 3, 5, 10].map(c));
	const steps = [0.03, 0.06, 0.1, 0.2, 0.3, 0.6, 1, 2, 3, 6, 10, 30];
	ok('2. more pressure never means less cloud, for wet air and for dry', steps.every((b, i) => !i || c(b) >= c(steps[i - 1])) && steps.every((b, i) => !i || Cl.cover(dryCO2(b)) >= Cl.cover(dryCO2(steps[i - 1]))));
	const warm = Cl.cover(Object.assign(earth(1), {Ts: 300})), dry = Cl.cover({air: 'nitrogen', bars: 1, water: false, Ts: 270});
	ok('3. a warm world with water has more (still an Earth-like cover about 1 bar: 40 to 60%), a dry one fewer; air thick enough veils even a dry world', warm > 0.5 && warm <= 0.6 && c(1) >= 0.4 && dry < 0.5 * 0.7 && dry > 0 && Cl.cover(dryCO2(10)) == 1 && Cl.cover(dryCO2(3)) < 0.5, {warm, dry});
	/* what, from the composition */
	const lk = p => Cl.lookOf(p), L = Cl.LOOKS;
	ok('4. white water clouds, pale yellow sulphur veils, orange methane haze, thin white carbon-dioxide ice clouds, dust on a dry world with air to blow it', lk(earth(1)) == 'water' && lk({air: 'water-vapour', bars: 2, water: true}) == 'water' && lk({air: 'sulphur', bars: 5}) == 'sulphur' && lk({air: 'methane', bars: 1.5}) == 'methane'
		&& lk({air: 'carbon-dioxide', bars: 0.4, water: false}) == 'ice' && lk({air: 'carbon-dioxide', bars: 0.4, water: true}) == 'ice' && lk(dryCO2(4)) == 'dust' && lk({air: 'nitrogen', bars: 1, water: false}) == 'dust' && lk({air: 'thin', bars: 0.1}) == 'wisps'
		&& L.water.col.join() == '1,1,1' && L.sulphur.col[0] > 0.9 && L.sulphur.col[1] > 0.85 && L.sulphur.col[2] < 0.7 && L.methane.col[0] > 0.85 && L.methane.col[1] < 0.7 && L.methane.col[2] < 0.4 && L.ice.alpha < L.water.alpha && L.ice.col[2] == 1 && L.dust.col[0] > L.dust.col[2]);
	ok('5. a gas giant has none (its bands are its own), nor has a world without air', lk({gas: true, air: 'hydrogen', bars: 100}) === null && Cl.cover({gas: true, air: 'hydrogen', bars: 100}) == 0 && lk({air: null, bars: 0}) === null && Cl.params({air: null}, 200, 5) === null && Cl.params(earth(0.03), 200, 5) === null && lk(null) === null);
	/* the same for everyone */
	const A = Cl.params(earth(1), 200.37, 77), A2 = Cl.params(earth(1), 200.37, 77), B = Cl.params(earth(1), 200.37, 78);
	const dA = S.slice(0, 600).map(v => Cl.density(v, A)), dA2 = S.slice(0, 600).map(v => Cl.density(v, A2)), dB = S.slice(0, 600).map(v => Cl.density(v, B));
	ok('6. the same world on the same day has the same clouds, number for number; another world has others', JSON.stringify(A) == JSON.stringify(A2) && JSON.stringify(dA) == JSON.stringify(dA2) && JSON.stringify(dA) != JSON.stringify(dB));
	/* cover follows pressure, measured on the clouds themselves */
	const meas = [0.1, 0.3, 1, 3, 8].map(b => { const Pm = Cl.params(earth(b), 200.3, 77); return [b, Pm.cover, mean(Pm)] });
	ok('7. as much of the sky is cloud as the pressure says: measured over the whole world, within 0.06 at every pressure, and more with more', meas.every(([b, cv, m]) => Math.abs(cv - m) < 0.06) && meas.every((x, i) => !i || x[2] > meas[i - 1][2]), meas);
	const veil = Cl.params(earth(12), 200, 77);
	ok('8. a whole veil covers everything', veil.cover == 1 && S.slice(0, 800).every(v => Cl.density(v, veil) == 1));
	/* slow, by the game's clock */
	const day = 200.3, at = d => Cl.params(earth(1), d, 77), turn = (a, b) => { let x = (b.drift - a.drift) / (2 * Math.PI); return x - Math.floor(x) };
	const hour = turn(at(day), at(day + 1 / 24));
	ok('9. an hour of the game\'s time moves a cloud by less than a hundredth of the way round (one part in 288)', hour < 0.01 && Math.abs(hour - 1 / 288) < 1e-9 && Cl.CLOUD.drift == 12, hour);
	ok('10. the pattern drifts once round the world in 12 game days: a quarter of the way in three, all the way in twelve', Math.abs(turn(at(day), at(day + 3)) - 0.25) < 1e-9 && (turn(at(day), at(day + 12)) < 1e-9 || turn(at(day), at(day + 12)) > 1 - 1e-9));
	const changed = (a, b, lim) => S.filter(v => Math.abs(Cl.density(v, a) - Cl.density(v, b)) > lim).length / S.length;
	const inHour = changed(at(day), at(day + 1 / 24), 0.3), inPlayHour = changed(at(day), at(day + 2.5), 0.3), inTen = changed(at(day), at(day + 10), 0.3), inMinute = changed(at(day), at(day + 1 / 24), 0.5);
	ok('11. in a minute of play (one game hour) nothing much has moved; in an hour of play (two and a half game days) the pattern has changed; ten game days change it measurably', inHour < 0.04 && inMinute < 0.015 && inPlayHour > 0.12 && inTen > 0.2, {inHour, inMinute, inPlayHour, inTen});
	/* storms form and fade over three game days, one set fading out as the next fades in, with no jump between sets */
	const e0 = at(201 - 1e-7), e1 = at(201 + 1e-7), ph = (77 % 97) / 97, k0 = 3 * (Math.floor(201 / 3 + ph * 7) + 1 - ph * 7);   /* (the day the next set begins, for the world's own seed) */
	const before = at(k0 - 1e-6), after = at(k0 + 1e-6);
	ok('12. a set of storms lasts three game days and fades into the next without a jump', Cl.CLOUD.storm == 3 && Math.abs(turn(e0, e1)) < 1e-6 && k0 > 201 && k0 <= 204.001 && after.epoch == (before.epoch + 1) % 1000 && before.blend > 0.999 && after.blend < 0.001 && changed(before, after, 0.02) < 0.01 && [0.1, 0.5, 0.9].every(f => { const b = at(k0 + 3 * f).blend; return b > 0 && b < 1 }), {k0, be: before.epoch, af: after.epoch});
	/* the pattern from the world */
	ok('13. a fast spinner has more bands than a slow one; a locked world has one', Cl.bandsOf({day: 0.25}) > Cl.bandsOf({day: 1}) && Cl.bandsOf({day: 1}) == 3 && Cl.bandsOf({day: 1}) > Cl.bandsOf({day: 30}) && Cl.bandsOf({day: 30}) == 1 && Cl.bandsOf({day: 0.02}) == 7 && Cl.bandsOf({day: 0.5, locked: true}) == 1);
	/* banded: the clouds change faster from south to north than from west to east, the more so the more bands */
	const along = Pm => { let ew = 0, ns = 0, n = 0; for (const v of S.slice(0, 1500)) { if (Math.abs(v[2]) > 0.7) continue; const lon = Math.atan2(v[1], v[0]), lat = Math.asin(v[2]), d = 0.08, at2 = (lo, la) => Cl.density([Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)], Pm); const c0 = at2(lon, lat); ew += Math.abs(at2(lon + d / Math.cos(lat), lat) - c0); ns += Math.abs(at2(lon, lat + d) - c0); n++ } return ns / ew };
	const slow = Cl.params(Object.assign(earth(1), {day: 30}), day, 77), fast = Cl.params(Object.assign(earth(1), {day: 0.1}), day, 77);
	ok('14. the clouds lie in bands by latitude: on a fast spinner they change far quicker northwards than eastwards, on a slow one about the same', along(fast) > 1.6 && along(fast) > along(slow) * 1.4 && along(slow) < 1.6, {fast: along(fast), slow: along(slow), bands: [fast.bands, slow.bands]});
	const lockP = Cl.params(Object.assign(earth(1), {locked: true}), day, 77), Ls = [0.6, -0.48, 0.64], under = S.filter(v => v[0] * Ls[0] + v[1] * Ls[1] + v[2] * Ls[2] > 0.9), far = S.filter(v => v[0] * Ls[0] + v[1] * Ls[1] + v[2] * Ls[2] < 0.3);
	const mU = under.reduce((a, v) => a + Cl.density(v, lockP, 0, Ls), 0) / under.length, mF = far.reduce((a, v) => a + Cl.density(v, lockP, 0, Ls), 0) / far.length, mU0 = under.reduce((a, v) => a + Cl.density(v, Object.assign({}, lockP, {locked: false}), 0, Ls), 0) / under.length;
	ok('15. a locked world has one great storm under the star: far more cloud there than elsewhere, and than a turning world would have there', lockP.locked && under.length > 100 && mU > mF + 0.25 && mU > mU0 + 0.25, {mU, mF, mU0});
	const flat = mean(A, 0), high = mean(A, 1), never = S.slice(0, 800).every(v => Cl.density(v, A, 1) >= Cl.density(v, A, 0));
	ok('16. cloud heaps over high ground: more there, never less', high > flat + 0.03 && never, {flat, high});
	ok('17. from afar a clouded world takes its clouds\' colour as far as they cover it; a clear one keeps its own', (() => { const t = Cl.tinted([0.2, 0.3, 0.5], veil), same = Cl.tinted([0.2, 0.3, 0.5], null), wisp = Cl.tinted([0.2, 0.3, 0.5], Cl.params(earth(0.1), 200, 77)); return t[0] > 0.7 && t[1] > 0.7 && same.join() == '0.2,0.3,0.5' && wisp[0] > 0.2 && wisp[0] < 0.3 })());
	ok('18. the level for a share of sky falls as the share grows, and half the sky is about the field\'s middle', [0.1, 0.3, 0.5, 0.7, 0.9].every((x, i, a) => !i || Cl.levelFor(x) < Cl.levelFor(a[i - 1])) && Math.abs(Cl.levelFor(0.5) - 0.5) < 0.05);
	/* the worlds as they are */
	const count = {}; let withAir = 0, clouded = 0;
	for (const s of G.starsNear(40, 10, 5, 7).slice(0, 80)) for (const p of G.system(s).planets || []) { if (p.gas || !p.air) continue; withAir++; const Pm = Cl.params(p, 200, 7); if (Pm) { clouded++; count[Pm.look] = (count[Pm.look] || 0) + 1 } }
	ok('19. the galaxy\'s own worlds: every kind of air has its clouds where the pressure allows (' + JSON.stringify(count) + ' of ' + withAir + ' worlds with air)', withAir > 60 && clouded > withAir * 0.3 && Object.keys(count).length >= 3, {withAir, clouded, count});
	/* the renderer, the game, the switch */
	const REN = fs.readFileSync(path.join(DIR, 'render.js'), 'utf8'), PLAY = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8'), lit = v => JSON.stringify(v), m = /const CL = CLI && CLI\.CLOUD \|\| (\{[^;]*?\});/.exec(REN), own = m && new Function('return ' + m[1])();
	ok('20. render.js writes its shader from clouds.js\'s numbers; its own copy for a page without clouds.js is the same', !!own && Object.keys(own).every(k => lit(own[k]) == lit(Cl.CLOUD[k])) && ['warp', 'oct', 'band', 'high', 'eye', 'shadow', 'under'].every(k => k in own) && /\$\{\(CL\.oct\[0\]\[0\]\)\.toFixed\(4\)\}/.test(REN) && /s \+ 70u \+ e\), cNoise\(p2, s \+ 71u \+ e\), uCloudS\.z\)/.test(REN));
	ok('21. the clouds have a shader version of their own (nothing else is drawn with it), their shadow falls on the ground, and under them a city\'s lamps fade to a glow', /cloud: 2048/.test(REN) && /\[2048, 'F_CLOUD'\]/.test(REN) && /if \(it\.cloud\) k \|= FX\.cloud/.test(REN) && /else gl\.uniform4f\(u\.uCloudC, 0, 0, 0, 0\)/.test(REN)
		&& /o\.rgb \*= 1\.0 - \$\{\(CL\.shadow\[1\]\)\.toFixed\(4\)\} \* cloudAt\(normalize\(cdn \+ uCloudL \* \$\{\(CL\.shadow\[0\]\)\.toFixed\(4\)\}\), cfine, chigh\) \* \(1\.0 - cloud\);/.test(REN) && /lamps = mix\(lamps, 1\.2 \* cityLights\(dn, cityW, uCity\.x, uCity\.y, 1\.0, [^;]*\), cloud \* \$\{\(CL\.under\)\.toFixed\(4\)\}\);/.test(REN));
	ok('22. the game gives a world its clouds only at Ultra with the Clouds switch on, from the game\'s day; the page loads clouds.js after lights.js', /const cloudsOn = ultraOn\(\) && game\.settings\.graphics\.fx\.clouds !== false, cloudOf = b => cloudsOn && b\.src \? Cd\.params\(b\.src, game\.day, b\.seed\) : null;/.test(PLAY) && /cloud: far \? null : cp/.test(PLAY)
		&& /<script src="lights\.js"><\/script>\n<script src="clouds\.js"><\/script>/.test(fs.readFileSync(path.join(DIR, 'index.html'), 'utf8')));
	const codes = I.LANGS.slice(1).map(l => l[0]);
	ok('23. Clouds is one of Ultra\'s switches, on to begin with, with its word in nine languages', Ux.FX.includes('clouds') && Ux.DEFAULTS().clouds === true && Ux.LABEL.clouds == 'Clouds' && codes.every(k => Ux.WORDS.Clouds[k] && Ux.WORDS.Clouds[k].trim()) && Ux.post({quality: 'ultra', fx: Object.assign(Ux.DEFAULTS(), {clouds: false})}, {}, {}).clouds === false);
} catch (e) { N++; console.log('FAIL threw: ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
