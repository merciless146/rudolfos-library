/* Rifthelm: a fleet carrier's route of several jumps given at once, and the power's notice on arrival
   (apps/rudolf-rifthelm/www/carriers.js planRoute / orderRoute / routeTick / notice; docs/plan-rifthelm-carriers.md Part 4,
   items 2 and 5), in node.     node tests/rifthelm_carrierroute_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Cr = require(path.join(DIR, 'carriers.js')), Hg = require(path.join(DIR, 'hangar.js')), Tr = require(path.join(DIR, 'trade.js')), F = require(path.join(DIR, 'factions.js')), G = require(path.join(DIR, 'galaxy.js')), T = require(path.join(DIR, 'travel.js')), E = require(path.join(DIR, 'economy.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
try {
	const day = 200, home = F.majors()[0], code = home.currency.code, halo = {id: 'orbital', cls: 'halo'}, h = home.star, P3 = s => [s.x, s.y, s.z], d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), M = Cr.MOVE;
	const mk = hold => { const p = Tr.newPlayer(home.id); p.wallet[code] = 1e13; Cr.buy(p, {port: halo, owner: home.id, star: h, place: Hg.placeOf(h, halo, 'Capital Halo'), world: 'A world'}, 'Long Winter', day); Object.assign(p.carrier.hold, hold || {}); return p };
	const lookup = (id, p) => T.starAt(id, p);
	const near = G.starsNear(h.x, h.y, h.z, 30).find(s => s.kind == 'star' && s.id != h.id && !Cr.stopWhy(mk(), s));
	/* a star some four jumps off, where a carrier may park */
	const far = [150, 120, 100, 170].map(dx => G.starsNear(h.x + dx, h.y, h.z, 8).find(s => s.kind == 'star' && !Cr.stopWhy(mk(), s))).find(Boolean);
	ok('0. the test has its places: a star within a jump, and one several jumps off', !!near && !!far && d3(far, h) > 2 * M.range, {near: !!near, far: far && d3(far, h)});
	/* ---- the plan ---- */
	{ const p = mk({Fuel: 500}), r1 = Cr.planRoute(p, near, day), o1 = Cr.orderRoute(p, near, 'W', day);
		ok('1. a star within one jump is one jump, ordered as it always was: no route is kept', r1.ok && r1.legs.length == 1 && o1.ok && !o1.route && p.carrier.move && p.carrier.move.star == near.id && p.carrier.move.world == 'W' && !p.carrier.route, {r1, o1}); }
	const p = mk({Fuel: 2000}), r = Cr.planRoute(p, far, day), c = p.carrier;
	{ let prev = P3(h), left = d3(far, h), good = r.ok; const ds = [];
		if (r.ok) for (const l of r.legs) { const q = P3(l.star), d = Math.hypot(...q.map((v, i) => v - prev[i])), to = Math.hypot(...q.map((v, i) => v - P3(far)[i])); ds.push(+d.toFixed(1)); if (d > M.range + 1e-9 || Math.abs(d - l.d) > 1e-6 || to >= left || Cr.stopWhy(p, l.star)) good = false; prev = q; left = to }
		ok('2. a star farther off is reached by stops: every jump within 40 pc, each nearer the end than the last, none at a place it may not park, the last one the star asked for', good && r.legs.length >= 3 && r.legs[r.legs.length - 1].star.id == far.id && r.legs.slice(0, -1).every(l => l.star.kind == 'star'), {ok: r.ok, why: r.why, ds});
		const fuel = r.legs.reduce((t, l) => t + Cr.fuelFor(c, l.d), 0), n = r.legs.length;
		ok('3. it is told the whole way, the Fuel for all of it, the hour of the first jump and the hour it is there: ten hours making ready for each jump, five resting between', Math.abs(r.d - ds.reduce((a, b) => a + b, 0)) < 0.5 && r.fuel == fuel && Math.abs(r.at - (day + M.prep)) < 1e-9 && Math.abs(r.arrive - (day + n * M.prep + (n - 1) * M.cool)) < 1e-9, {d: r.d, fuel: r.fuel, n}); }
	{ const q = mk({Fuel: r.fuel - 1, Iron: 2000 - (r.fuel - 1)}), s0   /* (the same load, so the same Fuel a parsec) */ = Cr.planRoute(q, far, day), o0 = Cr.orderRoute(q, far, null, day);
		ok('4. without the Fuel for the whole route aboard it is refused, saying how much the route burns; nothing is ordered and no Fuel set aside', !s0.ok && new RegExp('^The route of ' + r.legs.length + ' jumps burns ' + r.fuel.toLocaleString('en') + ' t of Fuel from its hold \\(' + (r.fuel - 1).toLocaleString('en') + ' t aboard\\)\\.$').test(s0.why) && !o0.ok && !q.carrier.move && !q.carrier.route && q.carrier.hold.Fuel == r.fuel - 1, s0.why); }
	/* ---- the order ---- */
	const o = Cr.orderRoute(p, far, 'Far World', day), leg1 = Cr.fuelFor({hold: {Fuel: 2000}}, r.legs[0].d);
	ok('5. ordered: the first jump is made ready now, its Fuel alone set aside; the stops still to come are kept, the end last, with the world it parks by there', o.ok && o.route && o.jumps == r.legs.length && o.to == far.name && c.move && c.move.star == r.legs[0].star.id && c.move.world == null && c.hold.Fuel == 2000 - c.move.fuel && c.move.fuel == leg1 && c.route.stops.length == r.legs.length - 1 && c.route.stops[c.route.stops.length - 1].star == far.id && c.route.world == 'Far World' && Cr.routeEnd(c).name == far.name, {o, route: c.route});
	{ const a1 = Cr.canMove(p, near, day), a2 = Cr.canShift(p, h.id, {name: 'B', kind: 'planet'}, day), a3 = Cr.planRoute(p, near, day);
		ok('6. on a route it takes no other order: not a jump, not a move within the system, not another route; it says where it is bound', !a1.ok && !a2.ok && !a3.ok && [a1, a2, a3].every(x => x.why == 'Long Winter is under orders already: it jumps to ' + r.legs[0].star.name + ', on its way to ' + far.name + '.'), [a1.why, a2.why, a3.why]); }
	/* ---- flown, one jump at a time ---- */
	{ const sv = Cr.clean(JSON.parse(JSON.stringify(c)));
		ok('7. the route is in the save, and a save with a broken one loads without it', sv.route && sv.route.stops.length == c.route.stops.length && sv.route.world == 'Far World' && sv.move && Cr.clean(Object.assign(JSON.parse(JSON.stringify(c)), {route: {stops: [{star: 5, p: [1, 2, 3], name: 'x'}]}})).route === undefined && Cr.clean(Object.assign(JSON.parse(JSON.stringify(c)), {route: {stops: []}})).route === undefined);
		p.carrier = sv; }
	{ const c2 = p.carrier; let t = day, steps = [], burnt = 0, fine = true; const n = r.legs.length;
		for (let i = 0; i < n; i++) {
			const early = Cr.moveTick(p, c2.move.at - 0.001), at = c2.move.at; burnt += c2.move.fuel; const mv = Cr.moveTick(p, at + 0.0001); t = at + 0.0001;
			if (early || !mv || !mv.jumped || c2.at.star != r.legs[i].star.id) fine = false;
			steps.push({at: c2.at.star == r.legs[i].star.id, world: c2.at.world, left: c2.route ? c2.route.stops.length : 0});
			if (i < n - 1) { const wait = Cr.routeTick(p, c2.ready - 0.001, lookup), blocked = Cr.canMove(p, near, c2.ready + 0.01), nx = Cr.routeTick(p, c2.ready + 0.0001, lookup);
				if (wait || blocked.ok || !/is on its way to /.test(blocked.why) || !nx || !nx.ordered || nx.to != r.legs[i + 1].star.name || nx.left != n - i - 2 || nx.end != far.name) fine = false }
		}
		ok('8. each jump goes at its hour; at a stop it parks by the star and takes no other order while its drive rests; rested, the next jump is ordered by itself, until the last', fine && steps.slice(0, -1).every(x => x.at && x.world == null), steps);
		ok('9. at the end it is at the star asked for, by the world named, its route done, there at the hour it was told, and it burnt no more Fuel than it was told', c2.at.star == far.id && c2.at.world == 'Far World' && !c2.route && !c2.move && Math.abs(t - r.arrive) < 0.01 && burnt <= r.fuel && c2.hold.Fuel == 2000 - burnt && Cr.routeTick(p, t + 1, lookup) === null, {t, arrive: r.arrive, burnt, fuel: r.fuel}); }
	/* ---- withdrawn ---- */
	{ const q = mk({Fuel: 2000}); Cr.orderRoute(q, far, null, day); const x = Cr.cancelMove(q);
		ok('10. withdrawn while a jump is in hand: that jump\'s Fuel is back, the route is given up, and it is free for another order', x.ok && x.route && x.to == far.name && q.carrier.hold.Fuel == 2000 && !q.carrier.move && !q.carrier.route && Cr.canMove(q, near, day).ok, x);
		Cr.orderRoute(q, far, null, day); Cr.moveTick(q, q.carrier.move.at + 0.001); const mid = !!q.carrier.route && !q.carrier.move, y = Cr.cancelMove(q), z = Cr.cancelMove(q);
		ok('11. withdrawn at a stop, between two jumps: the route is given up and it stays where it is; with no orders there is nothing to withdraw', mid && y.ok && y.route && y.to == far.name && !q.carrier.route && q.carrier.at.star == r.legs[0].star.id && !z.ok, {y, z}); }
	/* ---- a jump that cannot be ordered when its turn comes ---- */
	{ const q = mk({Fuel: 2000}); Cr.orderRoute(q, far, null, day); Cr.moveTick(q, q.carrier.move.at + 0.001); delete q.carrier.hold.Fuel; const x = Cr.routeTick(q, q.carrier.ready + 0.01, lookup);
		ok('12. the Fuel gone when the next jump\'s turn comes: the route ends where it is, saying why', x && x.stopped && x.end == far.name && /burns \d+ t of Fuel from its hold \(0 t aboard\)/.test(x.why) && !q.carrier.route && !q.carrier.move && q.carrier.at.star == r.legs[0].star.id, x); }
	{ const q = mk({Fuel: 9000}), was = Cr.ROUTE.max; Cr.ROUTE.max = 2; const x = Cr.planRoute(q, far, day); Cr.ROUTE.max = was;
		const enemy = F.majors().find(m => m.id != home.id && !F.claimAt(P3(m.star)).contested), pe = mk({Fuel: 9000}); pe.rep[enemy.id] = -10; const y = Cr.planRoute(pe, enemy.star, day), rs = T.across(T.nearestHole(P3(h), 'normal')), z = Cr.planRoute(q, rs, day);
		ok('13. refused whole: an end more than sixteen jumps off (two here), the home system of a power the pilot is at odds with, a star in the other galaxy', !x.ok && /is more than 2 jumps from Long Winter/.test(x.why) && Cr.ROUTE.max == 16 && !y.ok && /will not have your carrier/.test(y.why) && !z.ok && /no phaser/.test(z.why), [x.why, y.why, z.why]); }
	/* ---- the power's notice ---- */
	const other = F.majors().find(m => m.id != home.id), inSpace = m => G.starsNear(m.star.x, m.star.y, m.star.z, 12).find(s => s.kind == 'star' && s.id != m.star.id && (() => { const cl = F.claimAt(P3(s)); return cl.owner == m.id && !cl.contested })());
	const sHome = inSpace(home), sOther = inSpace(other), place = s => ({star: s.id, p: P3(s), port: 'orbital', name: s.name, world: null});
	{ const q = mk(), n1 = Cr.notice(q, place(sHome), day); q.rep[other.id] = 0; const n2 = Cr.notice(q, place(sOther), day); q.rep[other.id] = -200; const n3 = Cr.notice(q, place(sOther), day);
		ok('14. arrived in a power\'s space: its own people\'s power welcomes it; one it is neutral to notes it; one it is unfriendly to watches it; none of them fines it', !!sHome && !!sOther && n1 && n1.owner == home.id && !n1.fine && n1.text == home.name + ' welcomes Long Winter to its space.' && n2 && !n2.fine && n2.tier == 'Neutral' && n2.text == other.name + ' notes Long Winter\'s arrival in its space.' && n3 && !n3.fine && n3.tier == 'Unfriendly' && /It is watched: no fine while you are not hostile to it\.$/.test(n3.text) && Object.keys(q.bounties || {}).length == 0, [n1, n2, n3]);
		q.rep[other.id] = -600; const oc = other.currency.code, want = Math.round(Cr.NOTICE.fine * E.rate(oc, day)), n4 = Cr.notice(q, place(sOther), day), b1 = q.bounties[oc], n5 = Cr.notice(q, place(sOther), day);
		ok('15. a power the pilot is Hostile to fines the carrier 50,000 SU in its own coin, owed as a bounty there is, once for each arrival', Cr.NOTICE.fine == 50000 && n4 && n4.fine && n4.fine.code == oc && n4.fine.amount == want && b1 == want && q.bounties[oc] == 2 * want && n5.fine.amount == want && n4.text == other.name + ' has marked Long Winter in its space: the carrier of a pilot it holds hostile is fined ' + want.toLocaleString('en') + ' ' + oc + ', owed at its ports.', n4);
		const q2 = mk(); q2.rep[other.id] = 0; const foe = F.majors().find(m => m.id != other.id && F.relation(m.id, other.id) < 0); if (foe) q2.commission = foe.id; const n6 = Cr.notice(q2, place(sOther), day);
		ok('16. a pilot commissioned by its enemy is hostile to it whatever their standing, and is fined too', !foe || (n6 && n6.fine && n6.fine.amount == want), {foe: foe && foe.id, n6}); }
	{ const q = mk(), wild = [400, 330, 260].map(dx => G.starsNear(h.x + dx, h.y + 200, h.z, 20).find(s => s.kind == 'star' && !F.claimAt(P3(s)).owner)).find(Boolean), front = G.starsNear(h.x, h.y, h.z, 60).find(s => F.claimAt(P3(s)).contested), rs = T.across(T.nearestHole(P3(h), 'normal'));
		ok('17. no notice where no power holds the space, on a front, in the Rift, or for a pilot with no carrier', (!wild || Cr.notice(q, place(wild), day) === null) && (!front || Cr.notice(q, place(front), day) === null) && Cr.notice(q, {star: 'R:x', p: P3(rs), name: 'r'}, day) === null && Cr.notice({rep: {}}, place(sHome), day) === null && Cr.notice(q, null, day) === null, {wild: !!wild, front: !!front}); }
	/* ---- the game's use of them ---- */
	const play = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8'), map = fs.readFileSync(path.join(DIR, 'map.js'), 'utf8');
	ok('18. the star map\'s "Move carrier here" orders a route; the clock orders each next jump; the notice is given on arrival by a jump only; the same button at a route\'s end withdraws it', /const r = Cr\.orderRoute\(game\.P, star, world, game\.day\)/.test(play) && /if \(!c\.move && c\.route\) \{ const q = Cr\.routeTick\(game\.P, game\.day,/.test(play) && /if \(r\.jumped\) \{ const nt = Cr\.notice\(game\.P, r\.to, game\.day\)/.test(play) && /\(end && end\.star == star\.id\)\) \{ const r = Cr\.cancelMove\(game\.P\)/.test(play) && /\|\| K\.routeTo == s\.id/.test(map));
} catch (e) { N++; console.log('FAIL (threw) ' + (e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
