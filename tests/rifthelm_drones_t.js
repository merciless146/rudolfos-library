/* Rifthelm: collector drones (drones.js; docs/plan-rifthelm-big-ships.md, Part 6, item 5): which drone fetches what, how
   long it takes, the filter, cruise, rebuilding and the hatch.
     node tests/rifthelm_drones_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www'), D = require(W + '/drones.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x, (k, v) => k == 'can' || k == 'hold' ? (v && v.id) : v).slice(0, 700) : '')) } };
const K = D.DRONE, can = (id, z, good, more) => Object.assign({id, p: [0, 0, z], pos: [0, 0, z], v: [0, 0, 0], good: good || 'Iron'}, more || {});
const ship = v => ({p: [0, 0, 0], v: v || [0, 0, 0], hatch: [0, 0, 0]});
const run = (B, S, cans, secs, o, on) => { const ev = []; for (let t = 0; t < secs; t += 0.1) { for (const e of D.step(B, S, cans, 0.1, Object.assign({now: t}, o))) { e.at = +t.toFixed(1); ev.push(e); if (on) on(e, cans) } for (let i = 0; i < 3; i++) S.p[i] += S.v[i] * 0.1; S.hatch = S.p.slice() } return ev };
const take = (e, cans) => { if (e.type == 'deliver') cans.splice(cans.indexOf(e.can), 1) };

ok('1. better grades have more drones and a longer reach: 2 and 1.5 km, 5 and 3.75 km, 8 and 6 km', ['C', 'B', 'A'].map(g => [D.most(g), D.reach(g)]).join() == '2,1500,5,3750,8,6000' && D.create('A').list.length == 8 && D.create('?').grade == 'C');
{ const B = D.create('C'), cans = [can('a', 600), can('b', 300), can('c', 900)], idle = run(B, ship(), cans, 5, {}, take);
	ok('2. not deployed, they stay aboard', idle.length == 0 && D.count(B).aboard == 2);
	D.deploy(B, true); const ev = run(B, ship(), cans, 30, {}, take), L = ev.filter(e => e.type == 'launch'), del = ev.filter(e => e.type == 'deliver');
	ok('3. deployed, each drone goes for the nearest thing no other has, one each', L.slice(0, 2).map(e => e.can.id).join() == 'b,a' && L[0].at == 0, L.map(e => [e.i, e.can.id, e.at]));
	ok('4. a fetch takes there and back at 150 m/s: 300 m in about 4 s, 600 m in about 8 s', Math.abs(del[0].at - D.trip(300)) < 0.6 && Math.abs(del[1].at - D.trip(600)) < 0.6 && D.trip(1500) == 20, del.map(e => [e.can.id, e.at]));
	ok('5. the drone that is home first goes out again for what is left, and all of it comes aboard', del.length == 3 && del[2].can.id == 'c' && cans.length == 0 && D.count(B).aboard == 2, [del.length, cans.length]) }
{ const B = D.create('C'); D.deploy(B, true); const cans = [can('far', 1600), can('in', 1400)], ev = run(B, ship(), cans, 40, {}, take);
	ok('6. nothing past the reach is fetched', ev.filter(e => e.type == 'deliver').map(e => e.can.id).join() == 'in' && cans.length == 1) }
{ const B = D.create('B'); D.deploy(B, true); const S = ship([0, 120, 0]), cans = [can('m', 500)]; cans[0].v = [0, 120, 0]; const ev = run(B, S, cans, 20, {}, (e, c) => { take(e, c) }); for (const c of cans) c.p[1] += 0;
	const B2 = D.create('B'); D.deploy(B2, true); const S2 = ship([0, 120, 0]), c2 = [can('m', 500)], ev2 = []; for (let t = 0; t < 20; t += 0.1) { c2.forEach(c => { if (!c.byDrone) c.p[1] += 12 }); for (const e of D.step(B2, S2, c2, 0.1, {now: t})) { ev2.push(e); take(e, c2) } S2.p[1] += 12; S2.hatch = S2.p.slice() }
	ok('7. a drone keeps up with a ship that is under way', ev2.some(e => e.type == 'deliver') && c2.length == 0, ev2.map(e => e.type)) }

/* ---------- the filter ---------- */
{ let F = D.filter(null); const things = [can('i', 200, 'Iron'), can('n', 300, 'Narcotics'), can('p', 400, 'x', {pod: true, good: 'Escape pod'}), can('s', 500, 'Black box', {mesh: 'blackbox'}), can('o', 600, 'Copper', {ore: 0.4})], bad = g => g == 'Narcotics';
	ok('8. each good goes by its name, ore by its good; a pod and salvage are lines of their own', things.map(D.keyOf).join() == 'Iron,Narcotics,pod,salvage,Copper');
	ok('9. with every line ticked, everything is wanted, legal or not', things.every(c => D.wants(F, c, bad)));
	F = D.tick(F, 'Iron', false); F = D.tick(F, 'pod', false);
	ok('10. what is unticked is left', things.map(c => D.wants(F, c, bad)).join() == 'false,true,false,true,true' && D.wants(D.tick(F, 'Iron', true), things[0], bad));
	const Lg = {no: [], legal: true}; ok('11. "Leave what is illegal here" leaves illegal goods, and never a pod or salvage', things.map(c => D.wants(Lg, c, bad)).join() == 'true,false,true,true,true');
	const none = D.all(F, ['Iron', 'Narcotics', 'Copper', 'pod', 'salvage'], false); ok('12. "none" and "all"', things.every(c => !D.wants(none, c, bad)) && things.every(c => D.wants(D.all(none, [], true), c, bad)) && D.filter({no: [1, 'Iron'], legal: 1}).no.join() == 'Iron');
	const B = D.create('A'); D.deploy(B, true); const cans = things.map(c => Object.assign({}, c)), ev = run(B, ship(), cans, 20, {filter: F, illegal: bad}, take);
	ok('13. the drones take only what is ticked', ev.filter(e => e.type == 'deliver').map(e => e.can.id).sort().join() == 'n,o,s' && cans.map(c => c.id).sort().join() == 'i,p', cans.map(c => c.id)) }

/* ---------- room, recall, cruise, rebuilding ---------- */
{ const B = D.create('C'); D.deploy(B, true); const cans = [can('a', 300)], ev = run(B, ship(), cans, 10, {room: false}, take);
	ok('14. with no room aboard they stay in', ev.length == 0);
	const ev2 = run(B, ship(), cans, 1.5, {}, take); D.deploy(B, false); const ev3 = run(B, ship(), cans, 10, {}, take);
	ok('15. recalled before it has anything, a drone comes home empty', ev2[0].type == 'launch' && ev3.some(e => e.type == 'home') && !ev3.some(e => e.type == 'deliver') && cans.length == 1 && D.count(B).aboard == 2, ev3.map(e => e.type));
	D.deploy(B, true); run(B, ship(), cans, 2.5, {}, take); const held = B.list.find(d => d.hold); D.deploy(B, false); const ev4 = run(B, ship(), cans, 10, {}, take);
	ok('16. recalled with something in hand, it brings it home', !!held && ev4.some(e => e.type == 'deliver') && cans.length == 0, ev4.map(e => e.type)) }
{ const B = D.create('B'); D.deploy(B, true); const cans = [can('a', 900), can('b', 250), can('c', 2000)]; run(B, ship(), cans, 2.6, {}, take); const before = D.count(B), holding = B.list.filter(d => d.hold).length, drop = [], n = D.cruise(B, drop);
	ok('17. a drone not back aboard when the ship enters cruise is destroyed; what it held is left where it was', before.out == 3 && holding == 1 && n == 3 && D.count(B).lost == 3 && D.count(B).aboard == 2 && drop.length == 1 && drop[0].type == 'drop' && cans.length == 3 && cans.every(c => !c.byDrone), [before, holding, n, drop.length]);
	D.deploy(B, false); const ev = run(B, ship(), [], 560, {}), re = ev.filter(e => e.type == 'rebuilt');
	ok('18. lost drones are rebuilt aboard one at a time, three minutes each', re.length == 3 && Math.abs(re[0].at - 180) < 1 && Math.abs(re[1].at - 360) < 1 && Math.abs(re[2].at - 540) < 1 && D.count(B).aboard == 5, re.map(e => e.at));
	const B2 = D.create('C'); D.deploy(B2, true); const c2 = [can('a', 600)]; run(B2, ship(), c2, 1, {}, take); ok('19. a drone that is shot is lost, and its bay says so', D.hit(B2, 0) && !D.hit(B2, 0) && D.say(B2).lost == 1 && D.say(B2).all == 2) }
{ const B = D.create('C'); D.deploy(B, true); const c = can('a', 300), cans = [c], ev = run(B, ship(), cans, 6, {}, e => { if (e.type == 'deliver') D.refused(e.can, 5) });
	const again = run(B, ship(), cans, 20, {now: 6}).length;
	ok('20. what the ship cannot take is let go and left alone a while', ev.filter(e => e.type == 'deliver').length == 1 && !c.byDrone && c.skip > 60) }

/* ---------- the hatch ---------- */
{ const B = D.create('B'); D.deploy(B, true); const tgt = sh => ({id: 'T', p: [0, 0, 600], v: [0, 0, 0], r: 40, shield: sh, armed: false});
	const up = run(B, ship(), [can('a', 200)], 10, {latch: tgt(0.8)}, take);
	ok('21. no drone goes for a hatch while the ship\'s shields are past a half (and, ordered to it, none wanders off for cargo)', up.length == 0, up.map(e => e.type));
	const ev = run(B, ship(), [], 30, {latch: tgt(0.3)}), fast = ev.filter(e => e.type == 'fast'), sp = ev.filter(e => e.type == 'spill');
	ok('22. with its shields down they fly to it and fasten on, all five', fast.length == 5 && Math.abs(fast[0].at - 4) < 0.6, fast.map(e => e.at));
	ok('23. each drone fastened for 8 s forces a spill, and again every 8 s', sp.length == 15 && Math.abs(sp[0].at - fast[0].at - 8) < 0.3 && Math.abs(sp[5].at - sp[0].at - 8) < 0.3, sp.map(e => e.at).slice(0, 7));
	const back = run(B, ship(), [], 12, {latch: tgt(0.7)});
	ok('24. its shields back past a half, they let go and come home', back[0].type == 'shields' && back.filter(e => e.type == 'home').length == 5 && D.count(B).aboard == 5, back.map(e => e.type));
	let q = 0; const armed = Object.assign(tgt(0.2), {armed: true}), ev2 = run(B, ship(), [], 60, {latch: armed, rnd: () => (q = (q * 9301 + 49297) % 233280) / 233280});
	ok('25. a ship whose guns work shoots some of them down', ev2.some(e => e.type == 'lost') && D.count(B).lost > 0, D.count(B));
	const B3 = D.create('C'); D.deploy(B3, true); ok('26. a ship past the bay\'s reach is not gone for', run(B3, ship(), [], 5, {latch: Object.assign(tgt(0), {p: [0, 0, 1700]})}).length == 0) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
