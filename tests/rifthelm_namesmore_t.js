/* Rifthelm: names for belts and facilities, and the naming screen's words (naming.js; docs/plan-rifthelm-drydock-sectors.md
   Part 7, what was left), without a browser.     node tests/rifthelm_namesmore_t.js */
const fs = require('fs'), path = require('path');
const D0 = '../apps/rudolf-rifthelm/www/', N = require(D0 + 'naming.js'), G = require(D0 + 'galaxy.js'), Se = require(D0 + 'sectors.js'), Co = require(D0 + 'colonies.js'), Mi = require(D0 + 'mining.js'), I = require(D0 + 'i18n.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' - ' + JSON.stringify(x).slice(0, 900))) };
const star = G.starsNear(150, 20, 10, 14).find(s => Mi.beltNames(s).length == 2 && G.system(s).planets.length >= 2) || G.starsNear(60, 20, 5, 14).find(s => Mi.beltNames(s).length == 2 && G.system(s).planets.length >= 2);
const nm = star.name, W = Co.portWorld(star), belts = Mi.beltNames(star), K = k => star.id + '|' + k;
const builds = [{fac: 'industrial', body: W, where: 'orbit', done: true}, {fac: 'mining', body: W, where: 'surface', done: false}, {fac: 'drydock', body: W, where: 'orbit', done: true}, {fac: 'research', body: W, where: 'orbit', done: true}];
const col = (port, bs) => ({id: star.id, star: {id: star.id, name: nm}, port: port || 'station', world: W, stage: 'done', builds: bs || builds});
const P = {colonies: [col()]}, T = N.targets(P);
ok('1. a colony\'s pilot may name the system\'s belts too: each belt is listed, by its generated name', belts.length == 2 && belts[0] == nm + ' belt A' && T.filter(t => t.kind == 'belt').map(t => t.gen).join('|') == belts.join('|') && T.filter(t => t.kind == 'belt').every(t => t.key == K(t.gen) && t.named === null), T.filter(t => t.kind == 'belt'));
const r1 = N.set(P, K(belts[0]), 'The Shoals');
ok('2. a belt named goes by its name wherever text is shown, its sites too; the other belt keeps its own', r1.ok && Se.show('Target: ' + belts[0] + ' · site 2, then ' + belts[1]) == 'Target: The Shoals · site 2, then ' + Se.show(belts[1]) && !Se.show(belts[1]).includes('Shoals'), Se.show('Target: ' + belts[0] + ' · site 2, then ' + belts[1]));
const r2 = N.set(P, K('*'), 'Haven');
ok('3. with the star named, a belt without a name of its own follows the star\'s, the named belt keeps its own', r2.ok && Se.show(belts[1]) == 'Haven belt B' && Se.show(belts[0]) == 'The Shoals', [Se.show(belts[1]), Se.show(belts[0])]);
/* facilities */
const Fs = T.filter(t => t.kind == 'facility');
ok('4. each finished facility of the colony may be named: listed by its kind and world; not one still being built, nor the drydock (it goes by the port\'s name)', Fs.length == 2 && Fs[0].gen == 'Industrial yard at ' + W && Fs[0].key == K('#0') && Fs[1].gen == 'Research station at ' + W && Fs[1].key == K('#3') && !N.mayName(P, K('#1')) && !N.mayName(P, K('#2')) && !N.mayName(P, K('#9')), Fs);
const r3 = N.set(P, K('#0'), 'Anvil Yard'), before = Se.show('Industrial yard · ' + W + ' orbit');
ok('5. a facility named: the colony\'s books have it (facName), and no other text the game writes is changed by it', r3.ok && N.facName(P, P.colonies[0], 0) == 'Anvil Yard' && N.facName(P, P.colonies[0], 3) === null && P.explore.names[K('#0')] == 'Anvil Yard' && before == 'Industrial yard · ' + Se.show(W) + ' orbit' && !N.phrases(P).some(p => /#/.test(p[0]) || p[1] == 'Anvil Yard'), [r3, before, N.phrases(P)]);
ok('6. the same checks as any name: one already used (the belt\'s, the star\'s, the other facility\'s) is taken, a profane one is not allowed, a sector\'s is taken', ['The Shoals', 'haven', 'ANVIL YARD', 'Canis'].every(t => { const r = N.set(P, K('#3'), t); return !r.ok && /taken/.test(r.why) }) && /not allowed/.test(N.set(P, K('#3'), 'Sh1t Works').why) && /not allowed/.test(N.set(P, K(belts[1]), 'Fuck Belt').why) && N.set(P, K('#0'), 'Anvil Yard').ok);
{ const X1 = JSON.parse(JSON.stringify(P.explore)), P2 = {colonies: [col()], explore: X1}; N.apply({colonies: [], explore: {names: {}}}); const blank = Se.show(belts[0]); N.apply(P2);
	ok('7. a save keeps them: loaded, the belt is shown by its name again and the facility has its own', blank == Se.label(star) + ' belt A' && Se.show(belts[0]) == 'The Shoals' && N.facName(P2, P2.colonies[0], 0) == 'Anvil Yard', [blank, Se.show(belts[0])]) }
{ const a = N.set(P, K(belts[0]), ''), b = N.set(P, K('#0'), '  ');
	ok('8. an empty box gives the default back: the belt follows the star again, the facility has no name', a.ok && a.cleared && b.ok && b.cleared && Se.show(belts[0]) == 'Haven belt A' && N.facName(P, P.colonies[0], 0) === null && !(K('#0') in P.explore.names)) }
{ const g = {colonies: [col('soutpost', [{fac: 'aport', body: W, where: 'orbit', done: true}, {fac: 'usettle', body: W, where: 'surface', done: true}, {fac: 'farm', body: W, where: 'surface', done: true}])]}, t = N.targets(g).filter(x => x.kind == 'facility');
	ok('9. a colony on the ground: its asteroid port is its port in space (named as the port), a port grown where it stood is the port; neither is listed as a facility, a farm is', t.length == 1 && /^.+ at /.test(t[0].gen) && t[0].key == K('#2') && Co.FAC.aport.geode && Co.FAC.usettle.upgrade, t) }
ok('10. not before the port is finished, nor in another pilot\'s colony', !N.targets({colonies: [Object.assign(col(), {stage: 'building'})]}).length && !N.targets({colonies: [Object.assign(col(), {foreign: true})]}).length && /Only what is yours/.test(N.set({colonies: []}, K(belts[0]), 'Mine').why));
/* the words */
const codes = I.LANGS.slice(1).map(l => l[0]), holes = k => (k.match(/\{\w+\}/g) || []).sort().join(), bad = Object.keys(N.WORDS).filter(k => codes.some(c => !N.WORDS[k][c] || holes(N.WORDS[k][c]) != holes(k) || (k.length > 12 && N.WORDS[k][c] == k)));
ok('11. the naming screen\'s words are in the other eight languages, each with the same places for names', codes.length == 8 && Object.keys(N.WORDS).length >= 20 && !bad.length, bad);
const PORT = fs.readFileSync(path.join(__dirname, D0, 'port.js'), 'utf8'), asked = [...PORT.matchAll(/\bNT\((?:[^'()]*\? )?'((?:[^'\\]|\\.)+)'(?: : '((?:[^'\\]|\\.)+)')?/g)].flatMap(m => [m[1], m[2]].filter(Boolean)).map(x => x.replace(/\\'/g, "'"));
ok('12. every word the naming screen asks for has its translations (the kinds of thing named among them)', asked.length >= 9 && asked.every(k => N.WORDS[k]) && ['The star and its system', 'World', 'Moon', 'Belt', 'Your port', 'Facility'].every(k => N.WORDS[k] && PORT.includes("'" + k + "'")), asked.filter(k => !N.WORDS[k]));
{ const P3 = {colonies: [col()], explore: {sys: {}, pl: {}, sold: {}, names: {[K('*')]: 'Haven'}}}; N.apply(P3);
	const whys = [N.check(P3, 'x', K(belts[0])), N.check(P3, 'Sh1t', K(belts[0])), N.check(P3, 'Canis', K(belts[0])), N.check(P3, 'Haven', K(belts[0])), N.check(P3, (G.starsNear(star.x, star.y, star.z, 40).find(s => s.id != star.id) || {}).name, K(belts[0])), N.set({colonies: []}, K('*'), 'Mine')];
	I.add(N.WORDS); I.setLang('de'); const de = whys.map(r => { const q = N.sayOf(r); return [q[0], q[1] && q[1].who, I.T(q[0], q[1] ? {who: I.T(q[1].who)} : null)] }); I.setLang('en');
	ok('13. every refusal has its words: what is wrong with the form, not allowed, taken (and who has it: the galaxy, another name, a star), not yours; in German none is left in English', whys.every(r => !r.ok) && de.every(d => N.WORDS[d[0]] && (!d[1] || N.WORDS[d[1]]) && !/That name|A name is|Only what/.test(d[2]) && !d[2].includes('{')) && new Set(de.map(d => d[1]).filter(Boolean)).size == 3, de) }
N.apply({colonies: [], explore: {names: {}}});
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
