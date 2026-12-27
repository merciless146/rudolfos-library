/* Rifthelm: a pilot's own fleet carrier moved within a system (apps/rudolf-rifthelm/www/carriers.js SHIFT;
   docs/plan-rifthelm-carriers.md Part 4, item 1: "Moves within a system"), in node.
     node tests/rifthelm_carriershift_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Cr = require(path.join(DIR, 'carriers.js')), Hg = require(path.join(DIR, 'hangar.js')), Tr = require(path.join(DIR, 'trade.js')), F = require(path.join(DIR, 'factions.js')),
	G = require(path.join(DIR, 'galaxy.js')), Sc = require(path.join(DIR, 'scene.js')), I = require(path.join(DIR, 'i18n.js')), W = require(path.join(DIR, 'carrierwords.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const day = 200, home = F.majors()[0], code = home.currency.code, halo = {id: 'orbital', cls: 'halo'}, star = home.star;
	const place = Hg.placeOf(star, halo, 'Capital Halo'), sys = G.system(star), w1 = sys.planets[0].name, w2 = (sys.planets[1] || {}).name || star.name + ' x';
	const fresh = fuel => { const p = Tr.newPlayer(home.id); p.wallet[code] = 1e13; Cr.buy(p, {port: halo, owner: home.id, star, place, world: w1}, 'Long Winter', day); if (fuel) p.carrier.hold.Fuel = fuel; return p };
	const B = (name, kind, main) => ({name, kind, main: !!main});

	ok('1. shorter than a jump in every way: two hours of the clock to make ready where a jump takes ten, one to rest where a jump takes five, five tonnes of Fuel empty', Cr.SHIFT.prep == 2 / 24 && Cr.SHIFT.cool == 1 / 24 && Cr.SHIFT.fuel == 5 && Cr.SHIFT.prep < Cr.MOVE.prep && Cr.SHIFT.cool < Cr.MOVE.cool, Cr.SHIFT);
	let p = fresh(0), r = Cr.canShift(p, star.id, B(w2, 'planet'), day);
	ok('2. without Fuel in its hold the move is refused, saying how much it burns', !r.ok && r.fuel == 5 && /The move burns 5 t of Fuel from its hold \(0 t aboard\)/.test(r.why), r);
	p = fresh(40);
	ok('3. only within the system it is parked in; only to a star, a world or a moon (not a belt); not to where it is already', /not in this system/.test(Cr.canShift(p, 'S:elsewhere', B(w2, 'planet'), day).why) && /parks by a star, a world or a moon/.test(Cr.canShift(p, star.id, B(star.name + ' belt', 'belt'), day).why) && !Cr.canShift(p, star.id, null, day).ok && /is parked there/.test(Cr.canShift(p, star.id, B(w1, 'planet'), day).why) && !Cr.canShift(Tr.newPlayer(home.id), star.id, B(w2, 'planet'), day).ok);
	r = Cr.orderShift(p, star.id, B(w2, 'planet'), day);
	ok('4. ordered: the Fuel is set aside from its hold, and its record says where, when and that the move is within its system', r.ok && r.fuel == 5 && r.at == day + 2 / 24 && p.carrier.hold.Fuel == 35 && p.carrier.move.local === true && p.carrier.move.star == star.id && p.carrier.move.world == w2 && p.carrier.move.at == r.at && p.carrier.move.fuel == 5, p.carrier.move);
	ok('5. one order at a time, of either kind: a second move and a jump are both refused while it is under orders', /under orders already: it moves to /.test(Cr.canShift(p, star.id, B(star.name, 'star', true), day).why) && /under orders already: it moves to /.test(Cr.canMove(p, {id: 'S:x', name: 'X', x: star.x + 5, y: star.y, z: star.z}, day).why));
	ok('6. before its hour nothing happens', Cr.moveTick(p, r.at - 0.001) == null && p.carrier.at.world == w1);
	let c0 = Cr.cancelMove(p);
	ok('7. withdrawn like a jump: the order is gone and its Fuel is back in the hold', c0.ok && c0.to == w2 && !p.carrier.move && p.carrier.hold.Fuel == 40, c0);
	/* it moves, and what is stowed stays aboard */
	Cr.fit(p, 'hangar', place, home.id, day); p.stored = [{id: 'cargo', size: 1, grade: 'C', at: Cr.berth(p), ready: 0}];
	r = Cr.orderShift(p, star.id, B(w2, 'planet'), day); const t = Cr.moveTick(p, r.at + 0.0001);
	ok('8. at its hour it is by the body it was sent to, in the same system, by the same port; not a jump; its drive rests an hour', t && t.local && !t.jumped && t.to.world == w2 && t.from.world == w1 && p.carrier.at.star == star.id && Hg.samePlace(p.carrier.at, place) && Cr.parkedAt(p, place) && !p.carrier.move && Math.abs(p.carrier.ready - (r.at + 1 / 24)) < 1e-12 && p.stored[0].at.port == Cr.BERTH && p.stored[0].at.star == star.id, [t, p.carrier.at]);
	ok('9. while its drive rests neither a move nor a jump is taken; after, a move is', /resting/.test(Cr.canShift(p, star.id, B(w1, 'planet'), r.at + 0.01).why) && /resting/.test(Cr.canMove(p, {id: 'S:x', name: 'X', x: star.x + 5, y: star.y, z: star.z}, r.at + 0.01).why) && Cr.canShift(p, star.id, B(w1, 'planet'), r.at + 0.05).ok);
	/* to the star, and to a companion */
	r = Cr.orderShift(p, star.id, B(star.name, 'star', true), day + 1); Cr.moveTick(p, r.at + 0.001);
	ok('10. sent to the main star it parks by no world (the star itself); the order named the star', r.ok && r.world == null && p.carrier.at.world == null, p.carrier.at);
	const sc = Sc.build(star, {day, port: null}), b1 = sc.bodies.find(b => b.name == w1), sun = sc.bodies[0];
	const atStar = Cr.parkedPos(p, sc.bodies, G.hashStr); p.carrier.at.world = w1; const atW = Cr.parkedPos(p, sc.bodies, G.hashStr);
	const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
	ok('11. in the scene: by a world it parks 5 radii from it, by the star 20 of the star\'s radii', Math.abs(dist(atW.pos, b1.pos) / b1.radius - 5) < 1e-6 && atW.world == w1 && Math.abs(dist(atStar.pos, sun.pos) / sun.radius - 20) < 1e-6 && atStar.world == null, [atW.world, atStar.world]);
	const fake = [{kind: 'star', name: 'Sol', pos: [0, 0, 0], radius: 10}, {kind: 'star', name: 'Sol B', pos: [5000, 0, 0], radius: 4, companion: true}, {kind: 'planet', name: 'Sol b', pos: [900, 0, 0], radius: 2}];
	p.carrier.at.world = 'Sol B'; const atB = Cr.parkedPos(p, fake, G.hashStr);
	ok('12. by a companion star too it keeps a star\'s distance: 20 of its radii, not a world\'s 5', Math.abs(dist(atB.pos, fake[1].pos) / 4 - 20) < 1e-6 && atB.world == 'Sol B', atB);
	p.carrier.at.world = w1;
	/* its load */
	p = fresh(100); p.carrier.hold.Iron = Cr.CARRIER.hold - 100;
	ok('13. a full hold doubles the Fuel, as with a jump: ten tonnes', Cr.shiftFuel(p.carrier) == 10 && Cr.canShift(p, star.id, B(w2, 'planet'), day).fuel == 10 && Cr.shiftFuel(fresh(9).carrier) == 5);
	/* a moon */
	p = fresh(40); r = Cr.orderShift(p, star.id, B(w1 + ' a', 'moon'), day); Cr.moveTick(p, r.at + 0.001);
	ok('14. a moon is a place to park as a world is', r.ok && p.carrier.at.world == w1 + ' a');
	/* the save */
	p = fresh(40); Cr.orderShift(p, star.id, B(w2, 'planet'), day); const back = Cr.clean(JSON.parse(JSON.stringify(p.carrier)));
	ok('15. the save keeps a move under way, with its Fuel and that it is within the system; loaded, it still goes at its hour', back && back.move && back.move.local === true && back.move.world == w2 && back.move.fuel == 5 && (() => { const q = {carrier: back}; const t2 = Cr.moveTick(q, back.move.at + 0.01); return t2 && t2.local && q.carrier.at.world == w2 && q.carrier.at.star == star.id })(), back && back.move);
	const forged = JSON.parse(JSON.stringify(p.carrier)); forged.move.star = 'S:far'; forged.move.p = [star.x + 900, star.y, star.z]; const cf = Cr.clean(forged), q = {carrier: cf}, mv0 = Object.assign({}, cf.move), tf = Cr.moveTick(q, mv0.at + 1);
	ok('16. a save that calls a move to another star "local" is not believed: it is a jump, with a jump\'s rest', !mv0.local && tf && tf.jumped && !tf.local && q.carrier.at.star == 'S:far' && Math.abs(q.carrier.ready - (mv0.at + Cr.MOVE.cool)) < 1e-12, mv0);
	/* a jump still works as it did */
	p = fresh(500); const far = G.starsNear(star.x, star.y, star.z, 30).filter(s => s.kind == 'star' && s.id != star.id && !s.heart).find(s => { const c = F.claimAt([s.x, s.y, s.z]); return !c.contested && !F.majors().some(m => m.star.id == s.id) });
	const j = Cr.orderMove(p, far, null, day), tj = Cr.moveTick(p, j.at + 0.001);
	ok('17. a jump is as it was: to the other star, ten hours to make ready, five to rest', j.ok && tj && tj.jumped && !tj.local && p.carrier.at.star == far.id && Math.abs(p.carrier.ready - (j.at + 5 / 24)) < 1e-12 && Cr.cancelMove(fresh(1)).ok === false);
	/* the words */
	const langs = I.LANGS.slice(1).map(l => l[0]), words = Object.keys(W.WORDS);
	ok('18. the map\'s carrier words are in all nine languages, each keeping its {n} and {w}', words.length >= 11 && words.every(en => langs.every(l => { const t = W.WORDS[en][l]; return typeof t == 'string' && t && (en.match(/\{\w\}/g) || []).every(v => t.includes(v)) })), words);
	const src = ['orrery.js', 'map.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n'), asked = [...src.matchAll(/'((?:Move carrier here|Withdraw the carrier\\'s order|Your carrier[^']*))'/g)].map(m => m[1].replace(/\\'/g, '\''));
	ok('19. every carrier string the orrery and the star map ask for is among them, and index.html loads them', asked.length >= 5 && asked.every(x => W.WORDS[x]) && /<script src="carrierwords\.js"><\/script>/.test(fs.readFileSync(path.join(DIR, 'index.html'), 'utf8')), asked);
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
