/* Rifthelm: the Rift's living worlds and its Wasteland worlds, as data (docs/plan-rifthelm-ultra-worlds.md, Part 1 item 6
   and Part 9 item 1): of the Rift's habitable worlds (water and an ESI of 0.7 or more) 70% have vegetation and count as
   living worlds for exploration pay, markets and the population formula; the other 30% are a new type, Wasteland, with
   its name, scan text and list icon in the nine languages. The normal galaxy is unchanged (rifthelm_worldfacts_t.js 1).
     node tests/rifthelm_riftlife_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const G = req('galaxy.js'), T = req('travel.js'), E = req('economy.js'), X = req('explore.js'), L = req('lights.js'), N = req('navicons.js'), Tl = req('scope.js'), Sc = req('scene.js');
const fs = require('fs');
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d ? ' - ' + d : '')) } };
const pct = x => (100 * x).toFixed(1) + '%';

const S = G.sampleGalaxy(20000, 77), R = [], Nn = [];
for (const s0 of S) { const s = G.riftOf(s0); for (const p of G.system(s).planets) R.push({s, p}); for (const p of G.system(s0).planets) Nn.push({s: s0, p}) }
const hab = R.filter(w => G.riftHabitable(w.p)), live = hab.filter(w => w.p.alive), waste = hab.filter(w => w.p.type == 'Wasteland'), other = R.filter(w => !G.riftHabitable(w.p));
const LIVING = ['EarthLike', 'Forest', 'Terra', 'Ocean'];
ok('1. of the Rift\'s habitable worlds (water and an ESI of 0.7 or more), 70% are living worlds and the other 30% Wasteland worlds: every one is one or the other', hab.length > 2500 && live.length + waste.length == hab.length && Math.abs(live.length / hab.length - 0.7) < 0.03 && Math.abs(waste.length / hab.length - 0.3) < 0.03, pct(live.length / hab.length) + ' and ' + pct(waste.length / hab.length) + ' of ' + hab.length);
ok('2. a living world of the Rift is the one with vegetation: alive, breathing nitrogen-oxygen, of a living world\'s type (Earth-like from an ESI of 0.9, else Forest, Terran or Ocean)', live.every(w => w.p.flora && !w.p.floraThin && w.p.air == 'nitrogen-oxygen' && LIVING.includes(w.p.type) && (w.p.type == 'EarthLike') == (w.p.esi >= 0.9) && w.p.water && w.p.rift)
	&& LIVING.every(t => live.some(w => w.p.type == t)) && ['Forest', 'Terra', 'Ocean'].every(t => { const l = live.filter(w => w.p.esi < 0.9); return Math.abs(l.filter(w => w.p.type == t).length / l.length - 1 / 3) < 0.04 }), LIVING.map(t => t + ' ' + live.filter(w => w.p.type == t).length).join(', '));
ok('3. a Wasteland world has its water still, no vegetation and nothing alive', waste.every(w => w.p.water && w.p.sea > 0 && !w.p.alive && !w.p.life && w.p.flora === null && w.p.rift && !w.p.gas) && waste.length > 700);
ok('4. no other world of the Rift lives or is a Wasteland; no moon is either', other.length > 100000 && other.every(w => !w.p.alive && w.p.type != 'Wasteland' && (w.p.moons || []).every(m => !m.alive && m.type != 'Wasteland')) && hab.every(w => (w.p.moons || []).every(m => !m.alive && m.type != 'Wasteland')));
ok('5. the normal galaxy has no Wasteland world (and nothing of it has changed: rifthelm_worldfacts_t.js 1)', Nn.length > 100000 && Nn.every(w => w.p.type != 'Wasteland' && (w.p.moons || []).every(m => m.type != 'Wasteland')) && Nn.filter(w => w.p.alive).length > 1000);
{
	const again = []; for (const s0 of S.slice(0, 3000)) for (const p of G.system(G.riftOf(s0)).planets) again.push(p);
	ok('6. the same world is the same each time, and which it is goes by the world\'s own id (the draw its vegetation is made from)', again.every((p, i) => p.type == R[i].p.type && p.alive == R[i].p.alive) && hab.every(w => { const st = w.p.host ? {id: w.s.id + ':B'} : w.s; return G.riftGrown(st, w.p) == !!w.p.alive }));
	const ws = S.map(G.riftOf).filter(s => G.wasteland(s));
	ok('7. a system with a Wasteland world is known as one (the Rift only)', ws.length == new Set(waste.map(w => w.s.id)).size && ws.length > 600 && !S.slice(0, 3000).some(s => G.wasteland(s)) && !G.wasteland(G.RIFT_HEART), ws.length + ' systems');
}
/* what counts a living world */
{
	const lw = live.find(w => w.p.type == 'Forest'), ww = waste[0], dead = Object.assign({}, lw.p, {alive: false});
	const wk = p => p.wastes ? X.EXPLORE.wasteland || 1 : 1;   /* (a Wasteland system's data pays half again as much: Part 9 item 7, rifthelm_wasteland_t.js) */
	ok('8. exploration pay: a living world of the Rift pays as a living world (its type\'s worth and the worth of life, twice over as all the Rift\'s data)', Math.abs(X.worth(lw.p) - ((X.EXPLORE.value.Forest) * (1 + lw.p.esi) + X.EXPLORE.life + (lw.p.ruins ? X.EXPLORE.ruin * 3 : 0)) * 2 * wk(lw.p)) < 1e-6 && Math.abs(X.worth(lw.p) - X.worth(dead) - 2 * X.EXPLORE.life * wk(lw.p)) < 1e-6, Math.round(X.worth(lw.p)));
	ok('9. a Wasteland world\'s data has a worth of its own (500 SU by its type, as an ocean world\'s 450)', X.EXPLORE.value.Wasteland == 500 && Math.abs(X.worth(ww.p) - (500 * (1 + ww.p.esi) * 2 + (ww.p.ruins ? X.EXPLORE.ruin * 3 * 2 : 0)) * wk(ww.p)) < 1e-6);
	const n = T.worldsOf(lw.s), nw = T.worldsOf(ww.s), count = (s, f) => G.system(s).planets.filter(f).length;
	ok('10. the population formula counts it as a living world, and a Wasteland as another habitable one', n.n.alive == count(lw.s, p => p.alive) && n.n.alive >= 1 && n.k >= 1 + T.POP.worlds.alive && nw.n.habitable >= 1 && nw.n.alive == count(ww.s, p => p.alive));
	ok('11. city lights: a living world of the Rift is lit as a living world is, a Wasteland as another habitable one', L.kindOf(lw.p) == 'alive' && L.kindOf(ww.p) == 'habitable' && L.density(lw.p, 1e8) > L.density(ww.p, 1e8));
	/* markets: a haven's economy takes its world's kind (economy.js WORLD_ECON): farming on a living world */
	const q = {anchorage: true, world: lw.p.name}, eco = E.portEconomy(lw.s, q), qw = {anchorage: true, world: ww.p.name}, ecw = E.portEconomy(ww.s, qw);
	ok('12. markets: a port over a living world of the Rift farms as over any living world; over a Wasteland it mines', eco.agriculture > 0.3 && !ecw.agriculture && ecw.extraction > 0.3 && E.WORLD_ECON.Wasteland.extraction == 1, JSON.stringify(eco) + ' ' + JSON.stringify(ecw));
}
/* the Wasteland's name, scan text and icon */
{
	const ww = waste[0], sc = Sc.build(ww.s, {day: 200, port: null}), b = sc.bodies.find(x => x.name == ww.p.name);
	const a = N.about(b, {seen: () => true}), hid = N.about(b, {seen: () => false});
	ok('13. the navigation list: a Wasteland world has an icon and a name of its own; not yet charted, it gives nothing away', b.type == 'Wasteland' && a.icon == 'Wasteland' && Array.isArray(N.ICONS.Wasteland) && N.ICONS.Wasteland.length >= 4 && a.words.join() == 'Wasteland world' && hid.icon == 'unknown' && !hid.words.includes('Wasteland world'));
	const CODES = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], w = N.WORDS['Wasteland world'];
	ok('14. its name in the nine languages', w && CODES.every(c => typeof w[c] == 'string' && w[c].length > 1 && w[c] != 'Wasteland world') && new Set(CODES.map(c => w[c])).size >= 7);
	const rows = Tl.readout(ww.p, {type: ww.p.type}), row = k => (rows.find(r => r[0] == k) || [])[1], lrows = Tl.readout(live[0].p, {});
	ok('15. the telescope reads it: type Wasteland, water yes, life "Laid waste"; a living world of the Rift reads "Living world"', row('Type') == 'Wasteland' && row('Water') == 'Yes' && row('Life') == 'Laid waste' && (lrows.find(r => r[0] == 'Life') || [])[1] == 'Living world');
	/* the words of the scan, in the game's tables (travelwords.js registers them in the page; read here as the page would) */
	const added = req('travelwords.js').WORDS;
	const SCAN = 'A wasteland: the Riftborn are said to have held this world and ruined it.';
	ok('16. the scan\'s words in the nine languages: "Laid waste", and the survey\'s line', ['Laid waste', SCAN].every(k => added[k] && CODES.every(c => typeof added[k][c] == 'string' && added[k][c].length > 1 && added[k][c] != k)) && fs.readFileSync(path.join(DIR, 'play.js'), 'utf8').includes("tr('" + SCAN + "')"), Object.keys(added).length + ' phrases');
}
console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
