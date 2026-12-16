/* Rifthelm and Flashpoint: assaults (docs/plan-flashpoint.md, Part 5, items 1 to 5; Rifthelm 0.9.21 and 0.9.25,
   track R's first two PRs): the seasons' offensives recorded (factions.js), the assaults they open on worlds Flashpoint can be fought on,
   ground battles' war effort tagged with their world, the capital ships' hull carried from battle to battle and worn on
   the days nobody fights, how an assault ends (sunk +30, on hull +10) and the wreck left for the season, the record's
   last 40, its merge, and old saves; the orbit's control (item 5): its level, its drift, the computer's pilots' missions,
   what people do there, and two games' pushes merged.
     node tests/rifthelm_assaults_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const A = require(W + '/assaults.js'), F = require(W + '/factions.js'), Sv = require(W + '/save.js'), L = require(W + '/landing.js'), G = require(W + '/galaxy.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const clone = x => JSON.parse(JSON.stringify(x));
const SD = F.SEASON_DAYS, DAY = 400, S = F.seasonOf(DAY);

/* 1. the offensive */
const wars = F.wars(), offs = wars.map(w => ({w, st: F.warState(w, DAY, [])}));
const withOff = offs.filter(x => x.st.offensive);
ok('1. each war not in a truce has this season\'s offensive: its side one of the two, 1 to 3 of the front\'s systems', withOff.length > wars.length / 2 && withOff.every(({w, st}) => [w.a, w.b].includes(st.offensive.side) && st.offensive.systems.length >= 1 && st.offensive.systems.length <= 3 && st.offensive.systems.every(id => w.systems.some(s => s.id == id))) && offs.filter(x => !x.st.offensive).every(x => x.st.truce), withOff.length);
{ const {w, st} = withOff[0], prev = F.warState(w, S * SD - 1, []), sign = st.offensive.side == w.a ? 1 : -1;
  ok('2. … aimed at systems the other side held as the season began', st.offensive.systems.every(id => prev.systems.find(s => s.id == id).control * sign <= 0), st.offensive);
  const ev = [{war: w.id, system: w.systems[0].id, side: w.a, effort: 40, day: S * SD + 5}], st2 = F.warState(w, DAY, ev);
  ok('3. … the same when this season\'s war effort is replayed (it comes after the offensive), and the war still moves by it', JSON.stringify(st2.offensive) == JSON.stringify(st.offensive) && st2.systems[0].control != st.systems[0].control) }

/* 2. this season's assaults */
const all = A.all(DAY, [], []), mine = all.filter(a => F.seasonOf(a.from) == S);
ok('4. each offensive opens an assault on each of its systems that has a world to fight on (and the last season\'s are there too)', mine.length >= withOff.length && all.length > mine.length && mine.every(a => withOff.some(({w, st}) => w.id == a.war && st.offensive.side == a.attacker && st.offensive.systems.includes(a.system))), {n: mine.length, offs: withOff.length});
const sysOf = a => wars.find(w => w.id == a.war).systems.find(s => s.id == a.system).star;
const bodyOf = a => { const m = /^p(\d+)(?:m(\d+))?$/.exec(a.body), p = G.system(sysOf(a)).planets[+m[1]]; return m[2] != null ? p.moons[+m[2]] : p };
ok('5. on a world Flashpoint can be fought on (no ship lands there, not a gas giant, not molten), at a city, colony, forward base or mining camp', all.every(a => { const p = bodyOf(a); return p.name == a.world && !p.gas && p.Ts <= L.LAND.tsMax && !L.landable(p).ok && ['city', 'colony', 'base', 'camp'].includes(a.place) }) && all.some(a => a.place == 'city'));
ok('6. a city on a living world, a mining camp on one too cold for the gear', all.every(a => a.place != 'city' || bodyOf(a).alive || bodyOf(a).life > 0.3) && all.every(a => a.place != 'camp' || bodyOf(a).Ts < L.LAND.tsMin));
ok('7. 3 days each, inside its season; the attacker the offensive\'s side, the two ships of their powers\' capital classes', all.every(a => a.days == 3 && F.seasonOf(a.from) == F.seasonOf(a.from + a.days - 1) && a.defender != a.attacker && a.ships.att.power == a.attacker && a.ships.def.power == a.defender && A.CAPITALS.includes(a.ships.att.cls) && a.ships.att.cls == A.capitalOf(a.attacker)));
ok('8. the same assaults (ids, worlds, days) every time they are asked for: both games see the same ones without storing them', JSON.stringify(A.all(DAY, [], []).map(a => [a.id, a.world, a.from])) == JSON.stringify(all.map(a => [a.id, a.world, a.from])));
const ended = all.filter(a => a.state.res);
ok('9. nobody fighting: the computer\'s days wear both ships; at its end the side with more hull left wins it', ended.length > 5 && ended.every(a => a.state.h[0] < 1 && a.state.h[1] < 1 && (a.state.res.how == 'sunk' || (a.state.res.winner == a.attacker) == (a.state.h[0] > a.state.h[1]))), ended.slice(0, 2).map(a => a.state));
{ const o = Object.assign(clone(ended[0]), {log: [], res: null}), by = v => [0, 1, 2].flatMap(d => [0, 6, 12, 18].map(h => ({id: 'p1-' + d + '-' + h, t: o.from + d + h / 24, by: v, n: 1}))), hold = Object.assign(clone(o), {orbit: by(2)}), lose = Object.assign(clone(o), {orbit: by(-2)});
  const d = a => A.stateOf(a, a.from + a.days).h;
  ok('10. the orbit tilts the simulated days: held by the attacker, the defender\'s ship wears faster', d(hold)[1] < d(lose)[1] && d(hold)[0] > d(lose)[0], [d(hold), d(lose)]) }

/* 3. ground battles' war effort */
const g = A.groundEvent({id: 'b1', war: 'w', system: 's', side: 'x', world: 'Veiss e', won: true, mode: 'koth', day: 401.6});
ok('11. a ground battle won counts +18, lost +4, tagged ground with its world, with an id; team deathmatch and Bulwark nothing', g.effort == 18 && g.ground == 'Veiss e' && g.id == 'g-b1' && g.day == 401 && A.groundEvent({id: 'b2', won: false, mode: 'koth', day: 1}).effort == 4 && A.groundEvent({id: 'b3', won: true, mode: 'tdm', day: 1}) === null && A.groundEvent({id: 'b4', won: true, mode: 'bulwark', day: 1}) === null);

/* 4. a battle in an assault: the hull carried over */
const open = all.find(a => a.state.open) || mine[0], day0 = open.from, stored = [], events = [];
const side = open.attacker, h0 = A.hulls(open, side, day0);
ok('12. a battle on its first day starts with both ships whole', h0.A == 1 && h0.B == 1, h0);
const r1 = A.battle(stored, events, open, {id: 'x1', side, won: false, mode: 'koth', hull: {A: 0.62, B: 0.71}, day: day0 + 0.4});
ok('13. after it: the record keeps the assault, its war event (+4, lost, tagged with its world and the assault)', stored.length == 1 && stored[0].id == open.id && events.length == 1 && events[0].effort == 4 && events[0].ground == open.world && events[0].assault == open.id && events[0].side == side && !('state' in stored[0]));
const h1 = A.hulls(stored[0], open.defender, day0 + 0.9, events);
ok('14. the next battle that day (from the other side) starts where it left them', Math.abs(h1.A - 0.71) < 1e-9 && Math.abs(h1.B - 0.62) < 1e-9, h1);
const h2 = A.hulls(stored[0], side, day0 + 2.2, events);
ok('15. the next day over, nobody having fought since: worn on from there, not from whole (the day just begun not yet)', h2.A < 0.62 && h2.B < 0.71 && h2.A > 0.2, h2);
ok('16. still open: nothing settled, no ending\'s effort', A.settle(stored, events, day0 + 1.2).length == 0 && !stored[0].res && events.length == 1);
/* sunk from the ground */
const s2 = clone(stored), e2 = clone(events), r2 = A.battle(s2, e2, s2[0], {id: 'x2', side, won: true, mode: 'koth', hull: {A: 0.3, B: 0}, day: day0 + 1.5});
ok('17. the enemy ship sunk from the ground: the assault ends that day for the side that sank it, +18 for the battle and +30 more', s2[0].res && s2[0].res.how == 'sunk' && s2[0].res.winner == side && s2[0].res.sunk == open.defender && e2.filter(e => e.side == side && e.id != 'g-x1').map(e => e.effort).sort().join() == '18,30' && JSON.stringify(A.hulls(stored[0], side, day0 + 1.2)) == JSON.stringify({A: 0.62, B: 0.71}) && r2.assault.state.res.how == 'sunk', {res: s2[0].res, ev: e2});
const wr = A.wrecks(open.system, day0 + 2, e2, s2);
ok('18. its wreck stays in that system\'s orbit for the rest of the season, then is gone', wr.length == 1 && wr[0].power == open.defender && wr[0].cls == A.capitalOf(open.defender) && wr[0].world == open.world && A.wrecks(open.system, (F.seasonOf(day0) + 1) * SD + 1, e2, s2).length == 0, wr);
ok('19. settling again adds nothing; a battle after the end leaves the hull alone', A.settle(s2, e2, day0 + 9).length == 0 && e2.filter(e => e.id == 'ae-' + open.id).length == 1 && (A.battle(s2, e2, s2[0], {id: 'x3', side, won: true, mode: 'koth', hull: {A: 1, B: 1}, day: day0 + 2}), s2[0].log.length == 2));
/* days run out */
const endDay = open.from + open.days, done = A.settle(stored, events, endDay);
const st = A.stateOf(stored[0], endDay, events), hw = st.res && st.res.winner;
ok('20. days run out with neither sunk: the side with more hull left wins it, +10 to it, once', done.length == 1 && st.res.how == 'hull' && (hw == open.attacker) == (st.h[0] > st.h[1]) && events.filter(e => e.id == 'ae-' + open.id && e.effort == 10 && e.side == hw).length == 1 && A.settle(stored, events, endDay + 3).length == 0, {st, events});
ok('21. the assaults nobody took part in end without war effort of their own (the offensive moved the front for them)', A.settle([], events, DAY + 60).length == 0);
ok('22. a kept assault is shown as the record keeps it: its state from its log, not the season\'s untouched copy', A.all(open.from + 1, events, stored).find(a => a.id == open.id).log.length == 1);

/* 5. a mercenary's contract on a contested world with no assault opens one */
{ const w = withOff[0].w, quiet = w.systems.find(s => !A.all(DAY, [], []).some(a => a.system == s.id && a.state.open) && A.fpWorlds(s.star).length);
  const world = A.fpWorlds(quiet.star)[0].name, st0 = [], ev0 = [];
  const o = A.open(st0, ev0, {war: w.id, system: quiet.id, world, side: w.a, attack: false, day: DAY + 0.3});
  ok('23. a contract on a contested world with none under way opens one there: kept, the other side attacking when the contract defends', o && o.src == 'merc' && o.world == world && o.attacker == w.b && o.from == DAY && st0.length == 1 && o.state.open, o);
  const o2 = A.open(st0, ev0, {war: w.id, system: quiet.id, world, side: w.b, attack: true, day: DAY + 1});
  ok('24. a second contract there joins the same assault', o2.id == o.id && st0.length == 1);
  const front0 = F.warState(w, DAY + 2, ev0).systems.find(s => s.id == quiet.id).control;
  A.battle(st0, ev0, o, {id: 'q1', side: w.a, won: true, mode: 'koth', hull: {A: 0.9, B: 0.5}, day: DAY + 1});
  const front1 = F.warState(w, DAY + 2, ev0).systems.find(s => s.id == quiet.id).control;
  ok('25. the ground battle\'s war effort moves the front, as a pilot\'s missions do (both games read the same record)', front1 > front0, [front0, front1]) }

/* 6. the record */
{ const many = []; for (let k = 0; k < 45; k++) many.push(Object.assign(clone(stored[0]), {id: 'm' + k + '-x', res: k < 30 ? {winner: open.attacker, how: 'hull', day: 1, sunk: null} : null}));
  const t = A.trim(many);
  ok('26. the record keeps the last 40, the ended dropped first', t.length == 40 && t.filter(a => !a.res).length == 15 && t[0].id == 'm5-x');
  ok('27. a kept assault that isn\'t one (bad id, unknown war, attacker not in it) is left out', A.clean({id: 'BAD ID!', war: open.war}) === null && A.clean(Object.assign(clone(stored[0]), {war: 'nowar'})) === null && A.clean(Object.assign(clone(stored[0]), {attacker: 'zz'})) === null && A.clean(stored[0]).id == open.id);
  const gal = Sv.newGalaxy(DAY); gal.world.assaults = clone(stored); gal.world.warEvents = clone(events);
  const back = Sv.unpackGalaxy(JSON.parse(JSON.stringify(Sv.packGalaxy(gal, null, null, DAY))));
  ok('28. saved and loaded with the galaxy: the assault, its log and result, its events', back.world.assaults[0].id == open.id && back.world.assaults[0].log.length == 1 && back.world.assaults[0].res && back.world.warEvents.some(e => e.id == 'ae-' + open.id));
  const a1 = clone(gal), b1 = clone(gal); a1.world.assaults[0].log.push({d: open.from + 1, h: [0.5, 0.5], k: 'g'}); a1.world.assaults[0].res = null;
  const m1 = Sv.mergeGalaxy(a1, b1, {pilot: 'p1'}), m2 = Sv.mergeGalaxy(b1, a1, {merc: 'm1'});
  ok('29. two games\' copies merged: a settled one over one still open, whichever saves', !!m1.world.assaults[0].res && !!m2.world.assaults[0].res);
  const a2 = clone(gal), b2 = clone(gal); a2.world.assaults[0].res = b2.world.assaults[0].res = null; a2.world.assaults[0].log.push({d: open.from + 1, h: [0.5, 0.4], k: 'g'});
  ok('30. both open: the one with more of the fighting in its log, theirs on a tie', Sv.mergeGalaxy(a2, b2, {pilot: 'p1'}).world.assaults[0].log.length == 2 && Sv.mergeGalaxy(b2, a2, {merc: 'm1'}).world.assaults[0].log.length == 2 && Sv.mergeGalaxy(clone(b2), b2, {}).world.assaults[0] === b2.world.assaults[0]);
  const both = Sv.mergeGalaxy(a1, b1, {pilot: 'p1'});
  ok('31. the battle\'s and the ending\'s events, in both games\' records, counted once', both.world.warEvents.filter(e => e.id == 'g-x1').length == 1 && both.world.warEvents.filter(e => e.id == 'ae-' + open.id).length == 1);
  const old = clone(Sv.newGalaxy(DAY)); delete old.world.assaults; delete old.rev; delete old.mercs;
  const u = Sv.unpackGalaxy(old);
  ok('32. a galaxy saved before assaults (0.9.14) loads with none, and the season\'s are there from the war alone', u && u.world.assaults.length == 0 && A.all(DAY, u.world.warEvents, u.world.assaults).length == all.length && A.all(DAY, [], undefined).length == all.length) }

/* 7. the orbit's control (item 5) */
{ const near = (a, b, e) => Math.abs(a - b) < (e || 1e-9);
  ok('33. with nobody flying, a tenth of the way to the level each game hour', near(A.drift(0, 0.5, 1), 0.05) && near(A.drift(1, -1, 1), 0.8) && near(A.drift(A.drift(0.3, -0.4, 2), -0.4, 3), A.drift(0.3, -0.4, 5)));
  const ours = all.filter(a => !a.state.res || a.state.res.how != 'sunk'), war = a => wars.find(w => w.id == a.war), sysAt = (a, d, ev) => F.warState(war(a), d, ev || []).systems.find(x => x.id == a.system);
  ok('34. it begins at 0, stays between -1 and +1, and is the same whenever it is asked for', all.every(a => A.stateOf(a, a.from, []).orbit == 0 && [0.3, 1, 2.5].every(t => { const c = A.stateOf(a, a.from + t, []).orbit; return Math.abs(c) <= 1 && c === A.stateOf(clone(a), a.from + t, []).orbit })));
  /* the level and the computer's pilots by hand, a day in */
  const byHand = a => { let c = 0, t = a.from; const L = A.level(a, a.from, []); for (const e of A.sorties(a, a.from, [])) { c = Math.max(-1, Math.min(1, A.drift(c, L, (e.t - t) * 24) + e.by)); t = e.t } return A.drift(c, L, (a.from + 1 - t) * 24) };
  ok('35. a day in, it is where the drift and the missions flown that day leave it', ours.every(a => near(A.stateOf(a, a.from + 1, []).orbit, byHand(a), 1e-6)));
  /* the level: who holds the system, and the fleets */
  const a0 = ours.find(a => sysAt(a, a.from).supplied && sysAt(a, a.from).holder == a.defender), w0 = war(a0);
  const help = [{war: a0.war, system: a0.system, side: a0.attacker, effort: 150, day: a0.from - 1}], L0 = A.level(a0, a0.from, []), L1 = A.level(a0, a0.from, help);
  ok('36. the level follows who holds the system: taken by the attacker, it rises', sysAt(a0, a0.from, help).control * (a0.attacker == w0.a ? 1 : -1) > sysAt(a0, a0.from).control * (a0.attacker == w0.a ? 1 : -1) && L1 > L0, [L0, L1]);
  const mil = id => F.byId(id).military, f = (x, y) => 0.5 * (x * x - y * y) / (x * x + y * y), s0 = sysAt(a0, a0.from);
  ok('37. … half of it how firmly, half the two fleets\' strength', near(L0, -0.5 * Math.abs(s0.control) + f(mil(a0.attacker), mil(a0.defender))), L0);
  let cut = null; for (let S2 = 3; S2 < 400 && !cut; S2++) for (const a of wars.flatMap(w => A.season(w, S2, [], []))) { const x = sysAt(a, a.from); if (!x.supplied && x.holder == a.defender) { cut = a; break } }
  ok('38. … a cut-off holder\'s hold counting a third', !!cut && near(A.level(cut, cut.from, []), -0.5 * F.WAR.cutOff * Math.abs(sysAt(cut, cut.from).control) + f(mil(cut.attacker), mil(cut.defender))));
  const later = [{war: a0.war, system: a0.system, side: a0.attacker, effort: 150, day: a0.from}];
  ok('39. a battle\'s war effort counts in the orbit from the next day: a day gone by stays as it was', A.level(a0, a0.from, later) == L0 && A.level(a0, a0.from + 1, later) > A.level(a0, a0.from + 1, []) && A.stateOf(a0, a0.from + 0.9, later).orbit == A.stateOf(a0, a0.from + 0.9, []).orbit);
  /* the computer's pilots */
  const so = ours.flatMap(a => [0, 1, 2].flatMap(d => A.sorties(a, a.from + d, []).map(e => Object.assign({a, d: a.from + d}, e))));
  ok('40. the computer\'s pilots fly blockades, strikes and cover there, each a step of 0.1 towards their side', so.length > 20 && so.every(e => near(e.by, e.side == e.a.attacker ? 0.1 : -0.1) && e.t >= e.d && e.t < e.d + 1) && ['blockade', 'strike', 'cover'].every(k => so.some(e => e.kind == k)), so.length);
  ok('41. … the side that holds the system only cover', so.every(e => e.kind == 'cover' || sysAt(e.a, e.d).holder != e.side));
  let truce = null; for (let k = 1; k < 400 && !truce; k++) { const w = wars.find(w => F.warState(w, k * SD, []).truce); if (w) truce = {w, day: k * SD} }
  const ts = truce.w.systems.find(x => A.fpWorlds(x.star).length), ta = A.open([], [], {war: truce.w.id, system: ts.id, side: truce.w.a, day: truce.day});
  ok('42. … and none in a truce', ta && [0, 1, 2].every(d => A.sorties(ta, truce.day + d, []).length == 0));
  /* what people do in orbit */
  const st0 = [], ev0 = [], at = a0.from + 1, c0 = A.stateOf(a0, at, ev0).orbit, c1 = A.push(st0, ev0, a0, {side: a0.attacker, by: 0.3, day: at, who: 'p1'});
  ok('43. a pilot\'s fight there moves it towards their side at once, and the record keeps the assault for it', near(c1, c0 + 0.3) && st0.length == 1 && st0[0].orbit.length == 1 && near(A.stateOf(st0[0], at, ev0).orbit, c1) && near(A.orbitFor(st0[0], a0.defender, at, ev0), -c1), [c0, c1]);
  const c2 = A.push(st0, ev0, a0, {side: a0.attacker, by: 5, day: at, who: 'p1'}), c3 = A.push(st0, ev0, a0, {side: a0.defender, by: 0.25, day: at, who: 'p1'});
  ok('44. never past +1, and what went past it isn\'t owed: the enemy\'s next push counts in full; one hour\'s pushes are kept as one', near(c2, 1) && near(c3, 0.75) && st0[0].orbit.length == 1 && st0[0].orbit[0].n == 3, [c2, c3]);
  ok('45. then it drifts back towards the level', A.stateOf(st0[0], at + 0.5, ev0).orbit < 0.75 && A.stateOf(st0[0], at + 0.5, ev0).orbit > A.stateOf(a0, at + 0.5, ev0).orbit);
  ok('46. an assault not begun, or over, can\'t be pushed', A.push([], [], a0, {side: a0.attacker, by: 0.3, day: a0.from - 1}) === null && A.push([], [], a0, {side: a0.attacker, by: 0.3, day: a0.from + 3}) === null && A.push(st0, ev0, a0, {side: 'zz', by: 0.3, day: at}) === null);
  /* saved, merged, old */
  const gal = Sv.newGalaxy(at); gal.world.assaults = clone(st0);
  const back = Sv.unpackGalaxy(JSON.parse(JSON.stringify(Sv.packGalaxy(gal, null, null, at)))).world.assaults[0];
  ok('47. saved and loaded with the galaxy', near(A.stateOf(A.clean(back), at, []).orbit, c3));
  const ga = clone(gal), gb = clone(gal); A.push(ga.world.assaults, [], a0, {side: a0.defender, by: 0.2, day: at, who: 'p1'}); A.battle(gb.world.assaults, gb.world.warEvents, gb.world.assaults[0], {id: 'z1', side: a0.attacker, won: false, mode: 'koth', hull: {A: 0.8, B: 0.6}, day: at}); A.push(gb.world.assaults, [], a0, {side: a0.defender, by: 0.1, day: at, who: 'm1'});
  const x1 = Sv.mergeGalaxy(clone(ga), clone(gb), {pilot: 'p1'}).world.assaults[0], x2 = Sv.mergeGalaxy(clone(gb), clone(ga), {merc: 'm1'}).world.assaults[0];
  ok('48. a pilot in orbit and a mercenary on the ground, both games open: both the fighting in orbit and the battle are kept, whichever saves first', [x1, x2].every(x => x.log.length == 1 && x.orbit.length == 2 && near(A.stateOf(A.clean(x), at, []).orbit, 0.45)), [x1, x2]);
  const bare = clone(gb), keepO = clone(ga); bare.world.assaults[0].orbit = [];
  ok('48b. … also where only one of them has pushes and the other the longer log', [[bare, keepO, {merc: 'm1'}], [keepO, bare, {pilot: 'p1'}]].every(([m, t, me]) => { const x = Sv.mergeGalaxy(clone(m), clone(t), me).world.assaults[0]; return x.log.length == 1 && x.orbit.length == 1 }));
  const o1 = clone(st0[0]); o1.orbit = 0; const o2 = clone(st0[0]); o2.orbit = [{id: 'BAD ID', t: at, by: 1}, {id: 'p1-1', t: 'x', by: 1}, null];
  ok('49. an assault kept by 0.9.21 to 0.9.24 (its orbit a plain 0), or with pushes that aren\'t, loads with none', A.clean(o1).orbit.length == 0 && A.clean(o2).orbit.length == 0 && near(A.stateOf(A.clean(o1), at, []).orbit, c0) && A.push([o1], [], a0, {side: a0.attacker, by: 0.1, day: at}) > c0);
  const s3 = clone(st0), e3 = []; A.settle(s3, e3, a0.from + 9);
  ok('50. fought over only from orbit, it ends as any kept assault does, its last hulls kept with the result', s3[0].res && e3.length == 1 && e3[0].effort == (s3[0].res.how == 'sunk' ? 30 : 10) && JSON.stringify(A.stateOf(A.clean(s3[0]), a0.from + 20, help).h) == JSON.stringify(s3[0].res.h)) }

console.log(P + ' passed, ' + Fa + ' failed');
process.exit(Fa ? 1 : 0);
