/* Rifthelm: the rules from the owner's notes of 2026-12-30 (docs/plan-rifthelm-fights-and-looks.md, Parts 1 to 3): the
   classes the computer sends to a conflict zone, the whole mass lock of fields and rings, and cruise's limit by a body's
   sphere of influence.
     node tests/rifthelm_noterules_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const En = require(W + '/encounters.js'), Sc = require(W + '/scene.js'), ML = require(W + '/masslock.js'), G = require(W + '/galaxy.js'), F = require(W + '/factions.js'), S = require(W + '/ships.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 800) : '')) } };

/* ---------- Part 1: conflict zones by class ---------- */
{ const K = En.WARFIGHT, cls = z => Object.keys(K[z].mix);
	ok('1. an Encounter draws XS and S hulls only; a Skirmish XS to L; a Battle any class, a capital ship among them', cls('encounter').join() == 'XS,S' && cls('skirmish').join() == 'XS,S,M,L' && cls('battle').join() == 'XS,S,M,L,XL' && K.battle.capital > 0 && En.fightClasses('battle').includes('Capital') && !En.fightClasses('skirmish').includes('Capital') && !En.fightClasses('skirmish').includes('XL'));
	ok('2. each zone\'s shares add up to one', ['encounter', 'skirmish', 'battle'].every(z => Math.abs(Object.values(K[z].mix).reduce((a, b) => a + b, 0) - 1) < 1e-9));
	ok('3. every class asked for is one the navies build', ['XS', 'S', 'M', 'L', 'XL', 'Capital'].every(z => S.ships().some(h => h.who.includes('navy') && h.size == z)));
	ok('4. orbital strikes are shown and allowed for skirmishes and battles (an assault is one), never for an encounter', !En.fightStrikes('encounter') && En.fightStrikes('skirmish') && En.fightStrikes('battle') && En.fightStrikes('assault'));
	/* the fights the game makes: every ship's class is its zone's */
	const seen = {encounter: {}, skirmish: {}, battle: {}}; let fights = 0, bad = [];
	{ const stars = [...new Set(F.wars().flatMap(w => w.systems.map(x => x.star.id)))].map(id => G.lookup(id, null)).filter(Boolean); for (const st of stars) for (let day = 200; day < 320; day += 3) for (const visit of [0, 1]) { let f = null; try { f = En.warFight(st, day, {warEvents: []}, visit) } catch (e) { bad.push('threw ' + e.message); break } if (!f) continue; fights++; const all = [...f.start, ...f.waves.flatMap(w => w.ships)]; for (const n of all) { seen[f.size][n.ship.size] = (seen[f.size][n.ship.size] || 0) + 1; if (!En.fightClasses(f.size).includes(n.ship.size)) bad.push(f.size + ':' + n.ship.size) } } }
	console.log('conflict zones made: ' + fights + ' · ' + Object.keys(seen).map(z => z + ' ' + JSON.stringify(seen[z])).join(' · '));
	ok('5. in the fights the galaxy has, no ship of the computer\'s is of a class its zone does not allow', bad.length == 0 && fights > 20 && seen.encounter.XS > 0 && seen.encounter.S > 0 && !seen.encounter.M && !seen.encounter.L && seen.skirmish.XS > 0 && seen.skirmish.L > 0 && !seen.skirmish.XL && !seen.skirmish.Capital && seen.battle.XS > 0 && seen.battle.XL > 0 && seen.battle.Capital > 0, [fights, bad.slice(0, 5)]) }

/* ---------- Part 2: fields and rings lock whole ---------- */
{ const free = ML.level([0, 0, 0], [], [], 'Capital'), b = ML.belt(free, 'Kessa Belt'), sm = ML.belt(ML.level([0, 0, 0], [], [], 'XS'), 'Kessa Belt');
	ok('6. inside a field or a ring nothing charges, for a capital ship as for a fighter: a big drive has no discount there', !free.blocked && b.blocked && sm.blocked && b.level >= ML.LOCK.block && sm.level == b.level);
	ok('7. and the refusal says what holds the ship', /Kessa Belt/.test(ML.why(b)) && /no cruise or jump/.test(ML.why(b)) && !/Kessa/.test(ML.why(free)));
	const crowd = ML.level([0, 0, 0], [{p: [900, 0, 0], size: 'M', radius: 20, name: 'x'}], [], 'L'); ok('8. outside them, ships\' and lone rocks\' weight works as it did, a big drive\'s discount with it', crowd.level > 0 && crowd.level < crowd.raw && !crowd.belt) }

/* ---------- Part 3: cruise by sphere of influence ---------- */
{ const star = F.majors()[0].star, sys = G.system ? G.system(star) : null, scene = sys ? Sc.build(star, sys) : null;
	if (!scene) ok('9. a scene to measure in', false, Object.keys(Sc).filter(k => /build|make/i.test(k)));
	else { const v = Sc.v, sun = scene.bodies[0], worlds = scene.bodies.filter(b => b.kind == 'planet' && !b.parent), moons = scene.bodies.filter(b => b.parent), AU = 1.496e11 * G.WORLD_SCALE;
		console.log('the home system\'s spheres (in the body\'s own radii, and km at full size):'); for (const b of [sun, ...worlds.slice(0, 6), ...moons.slice(0, 3)]) console.log('  ' + String(b.name).padEnd(22) + (b.kind == 'star' ? 'star' : b.parent ? 'moon' : 'world').padEnd(6) + (Sc.sphereOf(scene, b) / b.radius).toFixed(0).padStart(5) + ' radii ' + (Sc.sphereOf(scene, b) / G.WORLD_SCALE / 1000).toExponential(2) + ' km');
		const lone = worlds.filter(b => !b.ring && !moons.some(m => m.parent == b.name)), big = lone.slice().sort((a, b) => Sc.sphereOf(scene, b) - Sc.sphereOf(scene, a))[0], away = b => v.norm(v.sub(b.pos, sun.pos)), at = (b, d) => v.add(b.pos, v.mul(away(b), b.radius + d)), old = p => Math.min(Sc.CRUISE.cap, Math.max(Sc.CRUISE.min, Math.min(Sc.nearest(scene, p).d, Sc.ringsNear(scene, p))));
		ok('9. every body has a sphere: a star\'s 60 of its radii; a world\'s between 8 and 400 of its own, and under half its distance from its star', Sc.sphereOf(scene, sun) == 60 * sun.radius && worlds.every(b => { const R = Sc.sphereOf(scene, b); return R >= 8 * b.radius - 1 && R <= 400 * b.radius + 1 && R <= 0.45 * v.len(v.sub(b.pos, sun.pos)) + 1 }) && moons.every(b => Sc.sphereOf(scene, b) >= 8 * b.radius - 1));
		ok('10. bigger bodies reach farther: at the same distance from its star a heavier world\'s sphere is the larger (the formula\'s own), 300 Earths\' more than three times one Earth\'s', (() => { const a = {kind: 'planet', M: 300, radius: 7e4, pos: [1e9, 0, 0]}, b = {kind: 'planet', M: 1, radius: 7e4, pos: [1e9, 0, 0]}, sc = {bodies: [{kind: 'star', Ms: 1, pos: [0, 0, 0], radius: 1}, a, b]}; return [Sc.sphereOf(sc, a), Sc.sphereOf(sc, b)] })().reduce((x, y) => x > y * 3));
		const R = Sc.sphereOf(scene, big);
		const inS = Sc.sphereAt(scene, at(big, R * 0.25)), out = Sc.sphereAt(scene, v.add(sun.pos, [0, 0, 80 * AU]));
		ok('11. the game can say whose sphere a ship is in and how deep, and that between worlds it is in none', inS && inS.body === big && Math.abs(inS.depth - 0.75) < 0.01 && out == null, [inS && inS.body.name, inS && inS.depth]);
		ok('12. cruise\'s limit itself is still what it was, by the nearest surface: the spheres do not set it yet', [0.3, 2, 6].every(k => { const p = at(big, R * k); return Sc.cruiseLimit(scene, p) == old(p) })) } }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
