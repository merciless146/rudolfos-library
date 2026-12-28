/* Rifthelm: finding ship graveyards (apps/rudolf-rifthelm/www/yards.js; docs/plan-rifthelm-materials.md, Part 2, item 5): the
   star map's marks of those visited, gone when the graveyards are; the rumours sold at ports; what the save keeps; in node.
     node tests/rifthelm_yards_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = f => require(path.join(DIR, f));
const Y = req('yards.js'), C = req('canisters.js'), F = req('factions.js'), G = req('galaxy.js'), Sv = req('save.js'), Tr = req('trade.js'), TW = req('travelwords.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
try {
	const DAY = 212.4, M = F.majors(), all = Y.ended(DAY, []), pilot = () => Tr.newPlayer(M[0].id);
	/* where they are */
	ok('1. the systems whose war ended within 14 days, from the wars\' record: each has graveyards today, none twice', all.length >= 5 && all.every(x => C.graveyards(x.star, DAY, []).length > 0) && new Set(all.map(x => x.star.id)).size == all.length, all.length);
	ok('2. none on a day when no fighting stopped in the two weeks before', Y.ended(200, []).length == 0 && F.wars().every(w => { const a = F.warState(w, 200).systems; return Array.from({length: 15}, (_, i) => F.warState(w, 200 - i).systems).every(b => b.every((s, i) => !s.fighting || a[i].fighting)) }));
	const home = M[0].star, near = Y.near(home, DAY, []), riftToo = Y.near(home, DAY, [], {phaser: true});
	ok('3. round a port: the nearest first, within 100 pc, in its own galaxy; the Rift\'s only for a ship with a phaser', near.length >= 1 && near.every((x, i) => x.d <= 100 && !x.rift && (!i || x.d >= near[i - 1].d)) && riftToo.length > near.length && riftToo.filter(x => x.rift).every(x => x.star.rift && x.list.length), {near: near.length, rift: riftToo.length});
	const rs = G.riftOf(all.find(x => G.inRift(x.star)).star), inR = Y.near(rs, DAY, [], {not: rs.id});
	ok('4. from a port of the Rift, the Rift\'s own, with no phaser asked for', inR.length >= 1 && inR.every(x => x.rift && x.star.id != rs.id), inR.length);

	/* the marks */
	const me = pilot(), X = near[0], list = Y.yardsAt(X.star, DAY, []);
	ok('5. nothing is marked before a graveyard is visited', Y.marks(me, DAY, []).length == 0);
	ok('6. coming into its system marks it, once; a system without graveyards marks nothing', Y.visit(me, X.star, list, DAY) === true && Y.visit(me, X.star, list, DAY + 1) === false && Y.visit(me, home, [], DAY) === false);
	const mk = Y.marks(me, DAY, []);
	ok('7. the mark has the star, its place, the worlds the wrecks lie over and the days left', mk.length == 1 && mk[0].id == X.star.id && mk[0].at.join() == [X.star.x, X.star.y, X.star.z].join() && mk[0].worlds.length >= 1 && mk[0].worlds.every(w => list.some(f => f.world == w)) && Math.abs(mk[0].left - Math.max(...list.map(f => f.left))) < 1e-9 && mk[0].day == 212, mk);
	const end = list[0].ended + 14;
	ok('8. it stays while the graveyard is there and goes with it, fourteen days after the fighting ended', Y.marks(me, end - 0.05, []).length == 1 && Y.marks(me, end + 0.05, []).length == 0);
	/* another war ending in the same system: not found again until it is visited again */
	{ const p = pilot(); Y.visit(p, X.star, [Object.assign({}, list[0], {ended: list[0].ended - 30})], DAY - 30); ok('9. a mark of an earlier war\'s graveyard is not one of today\'s: visited again, it is', Y.marks(p, DAY, []).length == 0 && Y.visit(p, X.star, list, DAY) && Y.marks(p, DAY, []).length == 1) }
	{ const p = pilot(), st = [Object.assign({}, list[0], {standing: true, ended: null, left: null})]; ok('10. a graveyard that stands for good is known as one: no end, no days left', Y.endOf(st) == -1 && Y.leftOf(st) == Infinity && Y.daysWord(Infinity) == 'there for good' && Y.visit(p, X.star, st, DAY) && p.explore.yards[X.star.id].e == -1) }
	{ const p = pilot(), r = riftToo.find(x => x.rift); Y.visit(p, r.star, r.list, DAY); const m = Y.marks(p, DAY, []); ok('11. the Rift\'s graveyards are marked in the Rift', m.length == 1 && m[0].star.rift && m[0].id == r.star.id) }

	/* rumours */
	const port = {id: 'orbital', owner: M[0].id}, of = (p, o) => Y.offers(p, home, port, DAY, [], o), a = of(pilot());
	ok('12. a port tells of the nearest two, no more, with how far, how long ago and the price', a.length == 2 && a[0].id == near[0].star.id && a.every(o => o.price == Y.YARDS.price.war && o.age == 212 - Y.endOf(near.find(x => x.star.id == o.id).list) && o.d > 0) && !Y.offers(pilot(), home, null, DAY, []).length, a.map(o => [o.d, o.age, o.price]));
	ok('13. not of one the pilot has visited, not of the system the port is in, and not of one about to go', of(me).every(o => o.id != X.star.id) && Y.offers(pilot(), X.star, port, DAY, []).every(o => o.id != X.star.id) && Y.offers(pilot(), home, port, 223.9, []).every(o => o.left >= Y.YARDS.left));
	ok('14. the Rift\'s cost more and are told only to a ship that can cross', !a.some(o => o.rift) && Y.YARDS.price.rift > Y.YARDS.price.war && Y.offers(pilot(), rs, port, DAY, []).every(o => o.rift && o.price == Y.YARDS.price[o.left == Infinity ? 'standing' : 'rift']) && (l => l.filter(o => !o.rift).length == 2 && l.filter(o => o.rift).length == 1)(of(pilot(), {phaser: true})));
	{ const p = pilot(), paid = []; const no = Y.buy(p, a[0], DAY, () => ({ok: false, why: 'Not enough'})), r = Y.buy(p, a[0], DAY, su => (paid.push(su), {ok: true}));
		ok('15. bought: the price is taken once, the name given; not when it cannot be paid', !no.ok && no.why == 'Not enough' && r.ok && r.star.name == near[0].star.name && paid.join() == '300' && Y.buy(p, undefined, DAY, () => ({ok: true})).ok === false);
		ok('16. it is listed until the graveyard is gone, is not sold twice, and puts no mark on the map', Y.rumours(p, DAY, []).map(x => x.id).join() == a[0].id && !of(p).some(o => o.id == a[0].id) && Y.marks(p, DAY, []).length == 0 && Y.rumours(p, a[0].e + 14.1, []).length == 0);
		ok('17. what is gone is left out, not thrown away: back on the pilot\'s own day it is there', Y.rumours(p, DAY, []).length == 1);
		/* the save */
		p.explore.yards = JSON.parse(JSON.stringify(me.explore.yards));
		const g = {power: 1, ship: 'wren', day: DAY, t: 5, docked: false, s: {p: [0, 0, 0], v: [0, 0, 0], q: [1, 0, 0, 0], w: [0, 0, 0], fa: true}, throttle: 0, fit: {modules: [{id: 'power', hp: 1}]}, settings: {}, star: {id: 'abc', x: 1, y: 2, z: 3}, fuel: 1, player: p};
		const back = Sv.unpack(JSON.parse(JSON.stringify(Sv.pack(g))), {});
		ok('18. the save keeps both', back && back.player && Y.marks(back.player, DAY, []).length == 1 && Y.rumours(back.player, DAY, []).length == 1);
		g.player.explore.yards.bad = {d: 'x'}; g.player.explore.yards[X.star.id].at = [1, 2]; g.player.explore.rumours = 7;
		const b2 = Sv.unpack(JSON.parse(JSON.stringify(Sv.pack(g))), {});
		ok('19. anything unsound in it is dropped, and the rest of the record kept; an older save has none', b2.player.explore && !Object.keys(b2.player.explore.yards).length && !Object.keys(b2.player.explore.rumours).length && Y.marks(pilot(), DAY, []).length == 0) }
	{ const o = Object.fromEntries(Array.from({length: 260}, (_, i) => ['s' + i, {d: i, at: [0, 0, 0], n: 'x', e: 1}])), p = pilot(); p.explore = {sys: {}, pl: {}, sold: {}, names: {}, yards: o}; Y.visit(p, X.star, list, 999); ok('20. at most 200 are kept, the newest', Object.keys(p.explore.yards).length == 200 && p.explore.yards[X.star.id] && !p.explore.yards.s0) }
	const t0 = Date.now(); Y.ended(DAY + 1, []); Y.near(home, DAY + 1, [], {phaser: true}); ok('21. looking for them does not hold the game up (a day\'s search under half a second)', Date.now() - t0 < 500, Date.now() - t0);
	ok('22. the map\'s words are in every language', ['Ship graveyard, there for good: {w}', 'Ship graveyard, 1 day left: {w}', 'Ship graveyard, {n} days left: {w}', 'The star map marks this system while the wrecks are here'].every(w => TW.WORDS[w] && TW.CODES.every(c => TW.WORDS[w][c] && (!/\{w\}/.test(w) || /\{w\}/.test(TW.WORDS[w][c])))));
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
