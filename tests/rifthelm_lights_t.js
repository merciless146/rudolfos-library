/* Rifthelm's city lights (0.9.2), the model: which worlds show them, how thick by the system's people, and where
   on a world they can stand (land, never sea or ice).
     node tests/rifthelm_lights_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Li = require(path.join(W, 'lights.js')), Me = require(path.join(W, 'meshes.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const alive = {name: 'A', alive: true}, life = {name: 'B', life: true}, hz = {name: 'C', inHZ: true}, esi = {name: 'D', esi: 0.7}, barren = {name: 'E', esi: 0.2}, gas = {name: 'G', gas: true, inHZ: true};

ok('1. the level runs from nothing under about 3,000 people to all of it at 3 billion, by the logarithm', Li.level(0) == 0 && Li.level(3000) == 0 && Li.level(3.2e9) == 1 && Li.level(1e12) == 1 && Math.abs(Li.level(3.16e6) - 0.5) < 0.01, [Li.level(3000), Li.level(3.16e6), Li.level(3.2e9)]);
ok('2. more people, more lights', [1e4, 1e5, 1e6, 1e7, 1e8, 1e9].every((p, i, a) => !i || Li.density(alive, p) > Li.density(alive, a[i - 1])));
ok('3. nobody in the system: no lights, even on a living world', Li.density(alive, 0) == 0 && Li.density(alive, 500) == 0);
ok('4. the kinds as the population formula sorts them: living, traces of life, otherwise habitable (the zone, or a good ESI)', Li.kindOf(alive) == 'alive' && Li.kindOf(life) == 'life' && Li.kindOf(hz) == 'habitable' && Li.kindOf(esi) == 'habitable' && Li.kindOf(barren) == null && Li.kindOf(gas) == null);
ok('5. a living world shows the most, traces of life less, another habitable one less still', Li.density(alive, 1e9) > Li.density(life, 1e9) && Li.density(life, 1e9) > Li.density(hz, 1e9) && Li.density(hz, 1e9) > 0, [Li.density(alive, 1e9), Li.density(life, 1e9), Li.density(hz, 1e9)]);
ok('6. barren worlds and gas giants show none, however many people', Li.density(barren, 3e9) == 0 && Li.density(gas, 3e9) == 0);
ok('7. a colony\'s own world is settled whatever its kind (never a gas giant); the other barren worlds stay dark', Li.density(barren, 1e7, 'E') > 0 && Li.density(barren, 1e7, 'A') == 0 && Li.density(gas, 1e7, 'G') == 0 && Li.density(alive, 1e7, 'A') == Li.density(alive, 1e7));
/* where: the mesh's land marks */
const land = Me.planetLand('EarthLike', 5), col = Me.planetColour('EarthLike', 5), r = (() => { let s = 9; return () => (s = (s * 16807) % 2147483647) / 2147483647 })();
let sea = 0, dry = 0, bad = 0, ice = 0;
for (let k = 0; k < 4000; k++) { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z), v = [q * Math.cos(a), q * Math.sin(a), z], l = land(v), c = col(v);
	if (Math.abs(z) > 0.86) { ice++; if (l) bad++; continue }
	if (l) { dry++; if (c[2] > c[1] * 1.15) bad++ } else { sea++; if (c[1] > c[2]) bad++ } }
ok('8. a living world: land where the colour is land, none on the seas or the ice caps', sea > 400 && dry > 400 && ice > 100 && bad == 0, {sea, dry, ice, bad});
ok('9. a desert world is land all over; a gas giant has none', Me.planetLand('Desert', 3)([0, 0, 1]) == 1 && Me.planetLand('Desert', 3)([1, 0, 0]) == 1 && Me.planetLand('Gas', 3)([1, 0, 0]) == 0);
const oc = Me.planetLand('Ocean', 11);
ok('9b. an ocean world has no land: its cities stand on the ice caps, nowhere else', oc([0, 0, 1]) == 1 && oc([0, 0.3, -0.954]) == 1 && [[1, 0, 0], [0, 1, 0], [0.6, 0.6, 0.53], [0.7, -0.5, -0.5]].every(v => oc(v) == 0));
const m = Me.planet({type: 'Ocean', seed: 11}, 'low'), n = m.p.length / 3;
let marks = 0, noSkin = true; for (let i = 0; i < n; i++) { if (m.t[i * 2] != -1) noSkin = false; if (m.t[i * 2 + 1] == 1) marks++ }
ok('10. a planet\'s mesh carries the marks (and still no skin)', m.t.length == n * 2 && noSkin && marks > 0 && marks < n, {n, marks});
console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
