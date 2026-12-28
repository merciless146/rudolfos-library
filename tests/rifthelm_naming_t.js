/* Rifthelm: names of one's own (naming.js; plan-rifthelm-drydock-sectors.md Part 7; the owner, 2026-12-25).
     node tests/rifthelm_naming_t.js */
const D0 = '../apps/rudolf-rifthelm/www/', N = require(D0 + 'naming.js'), G = require(D0 + 'galaxy.js'), Se = require(D0 + 'sectors.js'), Co = require(D0 + 'colonies.js'), F = require(D0 + 'factions.js'), Sv = require(D0 + 'save.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' - ' + JSON.stringify(x))) };
const star = G.starsNear(150, 20, 10, 8).find(s => G.system(s).planets.some(p => (p.moons || []).length)), sys0 = JSON.stringify(G.system(star)), W = Co.portWorld(star), nm = star.name;
const moon = G.system(star).planets.find(p => (p.moons || []).length).moons[0].name, other = G.system(star).planets.find(p => p.name != W).name;
const col = (stage, port) => ({id: star.id, star: {id: star.id, name: nm}, port: port || 'station', world: W, stage});
const P = {colonies: [col('done')]}, K = k => star.id + '|' + k;
const T = N.targets(P), lab = Se.label(star), DEF = lab + ' / ' + lab + other.slice(nm.length);   /* (the default shown: the generated name, or its sector's for an unclaimed star) */
ok('1. a pilot whose colony\'s port stands may name the star, each world and moon, and the port', T.some(t => t.kind == 'star' && t.gen == nm) && T.some(t => t.kind == 'port' && t.gen == W + ' Lantern') && T.filter(t => t.kind == 'world').length == G.system(star).planets.length && T.some(t => t.kind == 'moon' && t.gen == moon), T.map(t => t.kind + ':' + t.gen));
ok('2. not before the port is finished, nor another pilot\'s colony, nor a system without one', !N.targets({colonies: [col('building')]}).length && !N.targets({colonies: [Object.assign(col('done'), {foreign: true})]}).length && !N.set({colonies: []}, K('*'), 'Mine').ok && /Only what is yours/.test(N.set({colonies: [col('claimed')]}, K('*'), 'Mine').why));
/* named */
const r1 = N.set(P, K('*'), '  Haven  ');
ok('3. the star named: its name is kept in the pilot\'s record, and wherever text is shown the system and its worlds and moons go by it', r1.ok && r1.name == 'Haven' && P.explore.names[K('*')] == 'Haven' && Se.show('Arrived at ' + nm + '. ' + other + ' and ' + moon + '; ' + W + ' Lantern: clearance granted') == 'Arrived at Haven. ' + other.replace(nm, 'Haven') + ' and ' + moon.replace(nm, 'Haven') + '; ' + W.replace(nm, 'Haven') + ' Lantern: clearance granted', Se.show(nm + ' / ' + other));
const r2 = N.set(P, K(other), 'Eden'), r3 = N.set(P, K('@'), 'Free Harbour');
ok('4. a world with a name of its own goes by that, the rest still follow the star; the port by its own name, and its drydock after it', r2.ok && r3.ok && Se.show(other + ', ' + moon + ', ' + W + ' Lantern Drydock, ' + W + ' Lantern, ' + W) == 'Eden, ' + moon.replace(nm, 'Haven') + ', Free Harbour Drydock, Free Harbour, ' + (W == other ? 'Eden' : W.replace(nm, 'Haven')), Se.show(other + ', ' + moon + ', ' + W + ' Lantern Drydock, ' + W + ' Lantern, ' + W));
ok('5. a longer word that only begins with the name is left alone', Se.show(nm + 'x and ' + other + 'x') == nm + 'x and ' + other.replace(nm, 'Haven') + 'x' || Se.show(nm + 'x') == nm + 'x', Se.show(nm + 'x and ' + other + 'x'));
/* taken */
const near = G.starsNear(star.x, star.y, star.z, 40).find(s => s.id != star.id), maj = F.majors()[0], tk = t => N.check(P, t, K(moon));
ok('6. taken: a nearby star\'s name, a power\'s, a capital\'s, a cluster\'s, a sector\'s genus, the Maw', [near.base || near.name, maj.name, maj.name.replace(/^The /, ''), maj.home.name, G.clusters()[0].name, 'Canis', 'Felis Sector', 'The Maw', 'maw'].every(t => { const r = tk(t); return !r.ok && /taken/.test(r.why) }), [near.name, maj.name, maj.home.name, G.clusters()[0].name].map(t => tk(t)));
ok('7. taken: the pilot\'s other names, whatever the case, accents or spacing; a thing\'s own present name is not in its own way', ['Haven', 'haven', 'HÁVEN', 'Ha ven', 'free-harbour', 'Éden'].every(t => !tk(t).ok && /another name/.test(tk(t).why)) && N.check(P, 'Haven', K('*')).ok && N.set(P, K('*'), 'Haven').ok);
{ const P2 = {colonies: [col('done')], explore: {sys: {}, pl: {}, sold: {}, names: {'zz9|Foo b': 'Brightwater'}}};
	ok('8. ...and, in a shared galaxy, a name another pilot gave (the shared record of names)', !N.check(P2, 'Brightwater', K('*')).ok && N.check(P2, 'Brightwaters', K('*')).ok) }
/* profane */
const bad = ['Fuck Town', 'sh1t', 'Mierda', 'Sсhеiße', 'f u c k', 'Port Fuck'], fine = ['Scunthorpe', 'Haven Two', "O'Neill-7", 'Нева', '長崎', 'Essex'];
ok('9. profane: refused in English, Spanish and German, with digits for letters, look-alike letters and spelled out; ordinary names pass (Scunthorpe, other scripts)', bad.every(t => { const r = tk(t); return !r.ok && /not allowed/.test(r.why) }) && fine.every(t => tk(t).ok), [bad.map(t => tk(t).ok), fine.map(t => tk(t))]);
ok('10. its form: 2 to 24 letters or digits, spaces, apostrophes and hyphens', !tk('x').ok && !tk('A'.repeat(25)).ok && !tk('<b>').ok && !tk('-ab').ok && tk('A'.repeat(24)).ok && tk('Ab').ok);
/* random */
{ let badN = 0; const seen = new Set(); for (let i = 0; i < 500; i++) { const n = N.random(P, K(moon), i * 7919); seen.add(n); if (!n || !N.check(P, n, K(moon)).ok || n.length > 24) badN++ }
	ok('11. Random: 500 names, every one allowed, nearly all different', badN == 0 && seen.size > 450, [badN, seen.size]) }
/* the default back; a save; the world itself */
{ const X1 = JSON.parse(JSON.stringify(P.explore)), P3 = {colonies: [col('done')], explore: X1}; N.apply({colonies: [], explore: {names: {}}}); const blank = Se.show(nm + ' / ' + other); N.apply(P3);
	ok('12. a save keeps the names (each 24 characters at most, under the star\'s and worlds\' own keys); loaded, they are shown again', blank == DEF && Se.show(nm + ' / ' + other + ' / ' + W + ' Lantern') == 'Haven / Eden / Free Harbour' && Object.values(X1.names).every(v => typeof v == 'string' && v.length <= 24) && Sv.regionOf(K('*')) == Sv.regionOf(K(other)), [blank, Se.show(nm + ' / ' + other)]) }
{ const r = N.set(P, K('*'), ''), r0 = N.set(P, K(other), '   ');
	ok('13. an empty box gives the default back: the generated name (or its sector\'s) is shown again', r.ok && r.name === null && r.cleared && r0.ok && !(K('*') in P.explore.names) && Se.show(nm + ' / ' + other) == DEF && Se.show(W + ' Lantern') == 'Free Harbour', [Se.show(nm + ' / ' + other), DEF]) }
ok('14. naming changes nothing of the system itself: its worlds, orbits and seeds are as they were, and the star keeps its generated name', JSON.stringify(G.system(star)) == sys0 && star.name == nm && G.system(star).planets[0].name.startsWith(nm));
{ const g = {colonies: [col('done', 'soutpost')]}, t = N.targets(g).find(x => x.kind == 'port'), a = {colonies: [col('done', 'asteroid')]}, ta = N.targets(a).find(x => x.kind == 'port'), Sc = require(D0 + 'scene.js');
	const seen = Sc.build(star, {day: 200, port: 'geode', portWorld: W, portField: 'ring'}).station.name; N.atPort(a, star.id, seen); const tb = N.targets(a).find(x => x.kind == 'port');
	ok('15. a port on the ground is named too; an asteroid port before the game has been there, by the same name as the scene gives it on arrival', t && t.gen == W + ' ' + require(D0 + 'surface.js').KIND.outpost.name && ta && ta.gen == seen && tb && tb.gen == seen, [t, ta, tb, seen]) }
N.apply({colonies: [], explore: {names: {}}});
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
