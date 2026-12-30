/* Rifthelm: finding an artificer (artfind.js; docs/plan-rifthelm-crafting.md, Part 4), in node: whose technology level the map
   gives; the nearest artificer known, checked against looking at every star; the powers whose ports are closed left out; far
   from every power; the Rift; the pilot's own colony; the blueprints with what they need, who makes them and who has the goods.
     node tests/rifthelm_artfind_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const G = req('galaxy.js'), T = req('travel.js'), At = req('artificer.js'), A = req('artfind.js'), O = req('outfit.js'), S = req('ships.js'), Tr = req('trade.js'), Co = req('colonies.js'), F = req('factions.js'), E = req('economy.js');
let N = 0, B = 0;
const ok = (n, c, d) => { if (c) { N++; console.log('PASS ' + n) } else { B++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const at = s => [s.x, s.y, s.z], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
try {
	const day = 200, home = F.majors()[0], cor = S.hull('corsair'), pilot = ids => { const p = Tr.newPlayer(home.id); p.explore = {sys: Object.fromEntries((ids || []).map(i => [i, 1])), pl: {}, sold: {}, names: {}}; p.blueprints = []; p.colonies = []; p.cargo = {}; return p };
	const P = pilot(), near = G.nearestStars(at(home.star), 600), own = near.filter(s => T.ownerOf(s, day).owner), sys = s => At.system(P, s, T.portsAt(s, day).filter(q => !q.lone), day);
	/* ---- the star map ---- */
	const k = own.map(s => ({s, a: sys(s), k: A.known(P, s, day)}));
	ok('1. of a system a power holds, the map gives its port\'s level and whether an artificer works there; nothing where there is no port', k.some(x => x.k && x.k.artificer) && k.some(x => x.k && !x.k.artificer) && k.some(x => !x.k) && k.every(x => x.a ? x.k && x.k.level == x.a.level && x.k.artificer == x.a.artificer : x.k === null));
	const anch = T.havensNear(G.toRift(at(home.star)), 90).map(x => x.star), W = anch.find(s => G.wasteland(s));
	ok('2. of one nobody holds, only once the pilot has been there', A.known(P, W, day) === null && A.known(pilot([W.id]), W, day).level == 5 && A.known(P, null, day) === null);
	/* ---- the nearest ---- */
	const brute = (p, o) => { let best = null; for (const s of G.nearestStars(p, 1500)) { if (!T.ownerOf(s, day).owner) continue; const a = sys(s); if (!a || !a.artificer || a.level < (o.level || 3) || !A.welcome(a.main, o)) continue; const d = dist(p, at(s)); if (!best || d < best.d) best = {id: s.id, d} } return best };
	const from = own.filter(s => { const a = sys(s); return a && !a.artificer }).slice(0, 12), wrong = [];
	for (const s of from) for (const level of [3, 4, 5]) { const o = {level, origin: home.id}, x = A.nearest(P, s, day, o), b = brute(at(s), o); if (!x || x.star.id != b.id || x.level < level || x.other || Math.abs(x.d - b.d) > 1e-6) wrong.push([s.name, level, x && x.star.name, b]) }
	ok('3. the nearest of each level is the nearest there is, from 12 ports without one', from.length == 12 && !wrong.length, wrong);
	const foe = F.majors().find(m => F.relation(home.id, m.id) < 0), fx = A.nearest(P, foe.star, day, {origin: home.id}), any = A.nearest(P, foe.star, day, {});
	ok('4. never one of a power at war with the pilot\'s own, nor one where nobody would understand them', any.main.owner == foe.id && fx && F.relation(home.id, fx.main.owner) >= 0 && A.nearest(P, home.star, day, {origin: home.id, speaks: o => o != home.id}).main.owner != home.id, {fx: fx && fx.main.owner});
	const far = G.nearestStars([150, 150, 20], 5)[0], f0 = A.nearest(P, far, day, {origin: home.id}), cap = Math.min(...F.majors().filter(m => F.relation(home.id, m.id) >= 0 || m.id == home.id).map(m => dist(at(far), at(m.star))));
	ok('5. far from every power one is found too, no farther than the nearest capital', !T.ownerOf(far, day).owner && f0 && f0.d <= cap + 1e-6, {d: f0 && f0.d, cap});
	const R0 = anch.find(s => !G.wasteland(s)), r1 = A.nearest(P, R0, day, {origin: home.id}), r2 = A.nearest(pilot([W.id]), R0, day, {origin: home.id});
	ok('6. in the Rift: one the pilot has been to there; with none, the nearest outside it, and it is said', r1.other && !r1.star.rift && !r2.other && r2.star.id == W.id && r2.level == 5, {r1: [r1.other, r1.d], r2: r2.star.name});
	/* a colony of the pilot's own, in a system nobody holds */
	const wild = G.nearestStars([0, 0, 60], 200).find(s => s.kind == 'star' && G.system(s).planets.length && !T.ownerOf(s, day).owner && !T.portsAt(s, day).length), w = G.system(wild).planets[0].name;
	const cp = pilot([wild.id]); cp.colonies = [{id: 'c1', star: {id: wild.id, name: wild.name, x: wild.x, y: wild.y, z: wild.z}, port: 'great', world: w, stage: 'done', opens: 0, pop: 1000, sponsor: home.id, builds: [1, 2].map(() => ({fac: 'research', body: w, done: true}))}];
	const nb = G.nearestStars(at(wild), 5).find(s => s.id != wild.id), c1 = A.nearest(cp, nb, day, {origin: home.id, level: 5});
	ok('7. what a pilot\'s own colony has built counts', c1 && c1.star.id == wild.id && c1.level == 5 && A.known(cp, wild, day).artificer, c1 && [c1.star.name, c1.level]);
	/* ---- the blueprints ---- */
	const been = own.filter(s => T.portsAt(s, day).length).slice(0, 60).map(s => s.id), p = pilot(been), hull = {id: 'hull', hull: S.precursors()[0].id, size: 0}, pw = {id: 'precursor', mod: 'power', size: 0}, al = {id: 'alien', size: 2};
	p.blueprints = [hull, pw, Object.assign({}, pw), al]; p.cargo = Object.assign({}, O.recipe(al).goods); const was = JSON.stringify(p), pl = A.plan(p, home.star, cor, day, {origin: home.id});
	const row = i => pl.rows[i], z = O.layout(cor).coreSize;
	ok('8. each blueprint once, how many alike, what it still needs by the ship flown, and an artificer of its level', pl.rows.length == 3 && row(1).n == 2 && row(1).size == z && JSON.stringify(Object.fromEntries(row(1).goods.map(g => [g.good, g.need]))) == JSON.stringify(O.recipe(pw, z).goods) && row(0).at.level == 5 && row(1).at.level >= 4 && row(2).at.level >= 3 && !row(2).short.length && row(0).short.length > 5, pl.rows.map(r => [r.name, r.n, r.level, r.short.length]));
	const g = n => pl.goods.find(x => x.good == n), sold = pl.goods.filter(x => x.at);
	const true_ = sold.every(x => been.includes(x.at.star.id) && (m => !m.none && Math.floor(m.stock) == x.at.stock && x.at.stock >= 1)(E.market(x.at.star, day, {port: x.at.port, P: p}).prices[x.good]));
	ok('9. each of the goods missing has a port the pilot has been to that has it today, by its market', sold.length >= 5 && true_ && !g('Artefacts') && g('Titanium').at && g('Nullite').rift && !g('Nullite').at, pl.goods.map(x => [x.good, x.want, x.at && x.at.star.name, x.at && x.at.stock]));
	const closer = sold.filter(x => been.some(id => { const s = A.star(id), d = dist(at(home.star), at(s)); return d < x.at.d - 1e-9 && T.portsAt(s, day).filter(q => !q.lone).some(q => { const m = E.market(s, day, {port: q, P: p}).prices[x.good]; return !m.none && Math.floor(m.stock) >= x.want }) }));
	ok('10. none nearer has as much as is wanted', !closer.length, closer.map(x => x.good));
	ok('11. a pilot who has been nowhere is told of no port\'s goods, but of the artificers all the same; nothing is changed by asking', (q => { q.blueprints = [pw]; const x = A.plan(q, home.star, cor, day, {origin: home.id}); return x.goods.length > 3 && x.goods.every(y => !y.at) && !!x.rows[0].at })(pilot()) && JSON.stringify(p) == was && !A.plan(pilot(), home.star, cor, day, {}).rows.length);
	const ro = A.plan(p, R0, cor, day, {origin: home.id}).goods.find(x => x.good == 'Titanium');
	ok('12. from the Rift, a port outside it is marked as in the other galaxy', ro.at && ro.at.other && !ro.at.star.rift, ro.at && ro.at.star.name);
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(N + ' passed, ' + B + ' failed'); process.exit(B ? 1 : 0);
