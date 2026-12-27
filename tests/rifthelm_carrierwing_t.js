/* Rifthelm: the host's fleet carrier as the wing's guests know it (apps/rudolf-rifthelm/www/wing.js packCarrier;
   docs/plan-rifthelm-carriers.md Part 5, item 3: "Wing guests"), in node.
     node tests/rifthelm_carrierwing_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Wg = require(path.join(DIR, 'wing.js')), Cr = require(path.join(DIR, 'carriers.js')), Hg = require(path.join(DIR, 'hangar.js')), Tr = require(path.join(DIR, 'trade.js')), F = require(path.join(DIR, 'factions.js')),
	G = require(path.join(DIR, 'galaxy.js')), Sc = require(path.join(DIR, 'scene.js')), I = require(path.join(DIR, 'i18n.js')), Np = require(path.join(DIR, 'navpick.js')), Ni = require(path.join(DIR, 'navicons.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const day = 200, home = F.majors()[0], code = home.currency.code, halo = {id: 'orbital', cls: 'halo'}, star = home.star, sys = G.system(star), w1 = sys.planets[0].name;
	const place = Hg.placeOf(star, halo, 'Capital Halo'), p = Tr.newPlayer(home.id); p.wallet[code] = 1e13; Cr.buy(p, {port: halo, owner: home.id, star, place, world: w1}, 'Long Winter', day); p.carrier.hold.Fuel = 500;
	const col = [0.2, 0.55, 0.85];
	ok('1. no carrier, nothing to tell', Wg.packCarrier(null, col, day) === null && Wg.unpackCarrier(null) === null);
	let x = Wg.packCarrier(p.carrier, col, day), u = Wg.unpackCarrier(JSON.parse(JSON.stringify(x)));
	ok('2. what travels: its name, the system and the body it is parked by, its colour, the day of the host\'s scene; nothing of its hold, its services or what was paid', u && u.name == 'Long Winter' && u.star == star.id && u.world == w1 && u.at.join() == p.carrier.at.p.join() && u.col.join() == col.join() && u.sd == day && u.move === null && !/hold|Fuel|services|paid|bought/.test(JSON.stringify(x)), x);
	/* the same place in both games */
	const sc = Sc.build(star, {day, port: null}), mine = Cr.parkedPos(p, sc.bodies, G.hashStr), theirs = Cr.parkedPos({carrier: {name: u.name, at: {star: u.star, world: u.world}}}, sc.bodies, G.hashStr);
	ok('3. from that alone a guest\'s game parks it exactly where the host\'s does: the same place by the same world, the same way round', mine && theirs && mine.pos.every((v, i) => v === theirs.pos[i]) && mine.up.join() == theirs.up.join() && mine.fwd.join() == theirs.fwd.join() && theirs.world == w1);
	/* its orders */
	const far = G.starsNear(star.x, star.y, star.z, 30).filter(s => s.kind == 'star' && s.id != star.id && !s.heart).find(s => { const c = F.claimAt([s.x, s.y, s.z]); return !c.contested && !F.majors().some(m => m.star.id == s.id) });
	const mv = Cr.orderMove(p, far, null, day); x = Wg.packCarrier(p.carrier, col, day); const uj = Wg.unpackCarrier(JSON.parse(JSON.stringify(x)));
	ok('4. ordered to jump, the wing is told where to and when', mv.ok && uj && uj.move && uj.move.star == far.id && uj.move.name == far.name && uj.move.day == mv.at && uj.move.local === false && !Wg.carrierMoved(u, uj), uj && uj.move);
	Cr.moveTick(p, mv.at + 0.01); const ua = Wg.unpackCarrier(Wg.packCarrier(p.carrier, col, null));
	ok('5. jumped: it is at the other star, its orders done, and that counts as having moved; with the host elsewhere no scene day is sent', ua && ua.star == far.id && ua.move === null && ua.sd === null && Wg.carrierMoved(uj, ua) && !Wg.carrierMoved(ua, ua), ua);
	p.carrier.ready = 0; const w2 = (G.system(far).planets[0] || {}).name || null; const sh = Cr.orderShift(p, far.id, {name: w2 || far.name, kind: w2 ? 'planet' : 'star', main: !w2}, day + 2), ul = Wg.unpackCarrier(Wg.packCarrier(p.carrier, col, day));
	Cr.moveTick(p, (sh.at || 0) + 0.01); const um = Wg.unpackCarrier(Wg.packCarrier(p.carrier, col, day));
	ok('6. a move within its system travels as one, and its arrival by another body counts as having moved too', !sh.ok || (ul.move && ul.move.local === true && ul.move.world == w2 && um.world == w2 && Wg.carrierMoved(ua, um) == ((ua.world || null) != w2)), [sh.ok, ul && ul.move]);
	ok('7. nothing moved between two tellings of the same place, or with either missing', !Wg.carrierMoved(null, um) && !Wg.carrierMoved(um, null) && !Wg.carrierMoved(um, Object.assign({}, um, {name: 'Other'})));
	/* what arrives is checked */
	const good = Wg.packCarrier(p.carrier, col, day), bad = [
		Object.assign({}, good, {nm: '<img src=x>'}), Object.assign({}, good, {nm: 'x'}), Object.assign({}, good, {nm: 'a'.repeat(25)}), Object.assign({}, good, {s: 5}), Object.assign({}, good, {s: 'x'.repeat(61)}),
		Object.assign({}, good, {at: [1, 2]}), Object.assign({}, good, {at: [1, 2, 1e9]}), Object.assign({}, good, {at: ['a', 0, 0]}), Object.assign({}, good, {w: 7}), Object.assign({}, good, {mv: 'soon'}), Object.assign({}, good, {mv: {s: far.id, at: [0, 0], nm: 'X', t: 5}}), Object.assign({}, good, {mv: {s: far.id, at: [0, 0, 0], nm: 'X', t: -1}}), Object.assign({}, good, {mv: {s: far.id, at: [0, 0, 0], nm: 7, t: 1}}), 'carrier', 7, []];
	ok('8. a name that is not a carrier\'s, a place that is not one, orders that are not orders: refused whole', bad.every(b => Wg.unpackCarrier(b) === null), bad.map(b => Wg.unpackCarrier(b) === null));
	const soft = Wg.unpackCarrier(Object.assign({}, good, {col: [9, 0, 'x'], sd: -4, w: 'A<b>c', mv: {s: 'S:other', at: [1, 2, 3], nm: 'Far<i>', w: null, t: 300, l: 1}}));
	ok('9. a colour or a day out of bounds is dropped, markup is taken out of names, and a move called "within its system" to another star is a jump', soft && soft.col === null && soft.sd === null && soft.world == 'Abc' && soft.move.name == 'Fari' && soft.move.local === false, soft);
	/* how it is named to a guest */
	ok('10. on a guest\'s navigation list it is "The wing\'s fleet carrier", among the structures, not "yours"; the owner\'s own is as it was', Np.kindOf({kind: 'carrier', guest: true}) == 'The wing\'s fleet carrier' && Np.kindOf({kind: 'carrier'}) == 'Your fleet carrier' && Ni.about({kind: 'carrier', guest: true}).group == 'structure' && Ni.about({kind: 'carrier'}).group == 'yours' && Ni.about({kind: 'carrier', guest: true}).icon == 'carrier', [Ni.about({kind: 'carrier', guest: true})]);
	const langs = I.LANGS.slice(1).map(l => l[0]);
	ok('11. and that is said in all nine languages', langs.every(l => typeof Np.WORDS['The wing\'s fleet carrier'][l] == 'string' && Np.WORDS['The wing\'s fleet carrier'][l].length > 1));
	/* the game's side, by its source: who tells, who hears, and what a guest may not do */
	const play = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8');
	ok('12. the host tells the wing of its carrier when a pilot joins, each second when it has changed, and at once when it moves; a guest hears it only once in the wing', /if \(seat != null\) wingCarrierTell\(seat\)/.test(play) && /wingMissions\(\); wingCarrierTell\(\)/.test(play) && (play.match(/persist\(\); wingCarrierTell\(\)/g) || []).length == 2 && play.indexOf('if (!W.days) return;') < play.indexOf('if (m.k == \'fc\') return wingCarrierIn(m);') && /if \(!wingHost\(\)\) return; const W = game\.wing/.test(play));
	ok('13. a guest\'s own carrier is not in the host\'s galaxy: not drawn there, not ordered about from its map', /const mapCarrier = \(\) => \{ const Cr = window\.RiftCarriers, fc = wingGuest\(\) \? game\.wing\.fc : null, c = wingGuest\(\) \? null :/.test(play) && /if \(map\.sel && !wingGuest\(\)\) carrierOrder\(map\.sel\)/.test(play) && /if \(!c \|\| wingGuest\(\)\) return;/.test(play) && /if \(wingGuest\(\)\) \{ persist\(\); return \}/.test(play));
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
