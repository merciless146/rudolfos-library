/* Rifthelm: Flashpoint 0.24.0's orbit overhead, in node (docs/plan-flashpoint.md, "The next items" entry 2; Part 5, item 9's
   first half): the control from the assault's record, its drift by item 5's rules, each landed pulse's +0.02 for its side, what
   goes back into the record, the escorts and fighters (more on the side holding orbit), the sky's scene (deterministic, above the
   field; lite without fighters), the Dreadnought's ships over the road's ends, no effect on the ground of its own (0.25.0's strikes
   and supply drops are flashpoint_strikes_t.js's), and the strings.
     node tests/flashpoint_orbit_t.js */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www';
const Ob = require(W + '/flashpoint/fp-orbit.js'), B = require(W + '/flashpoint/fp-battle.js'), As = require(W + '/assaults.js'), F = require(W + '/factions.js'), STR = require(W + '/flashpoint/fp-strings.js');
const Rd = require(W + '/flashpoint/fp-road.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-9);

/* ---- the control ---- */
const O = Ob.begin({c: 0.4, level: -0.2, seed: 7});
ok('1. begun from the record: the control and its level, nothing moved yet', O.c == 0.4 && O.c0 == 0.4 && O.level == -0.2 && O.moved == 0 && Ob.holder(O) == 'A');
ok('2. out of range is held to -1..+1; no level drifts towards itself', Ob.begin({c: 3}).c == 1 && Ob.begin({c: -0.5}).level == -0.5);
const O2 = Ob.begin({c: 0.4, level: -0.2}); for (let i = 0; i < 3600 * 30; i++) Ob.step(O2, 1 / 30);
ok('3. with nobody\'s pulses landing it drifts a tenth of the way to its level each game hour (assaults.js drift)', near(O2.c, -0.2 + 0.6 * 0.9, 1e-6) && near(O2.c, As.drift(0.4, -0.2, 1), 1e-6), O2.c);
const O3 = Ob.begin({c: 0}); Ob.hit(O3, 'A'); Ob.hit(O3, 'A'); Ob.hit(O3, 'B');
ok('4. each landed pulse moves it 0.02 towards the side that fired', near(O3.c, 0.02) && near(O3.moved, 0.02) && O3.hits.A == 2 && O3.hits.B == 1, O3);
const O4 = Ob.begin({c: 0.99}); Ob.hit(O4, 'A');
ok('5. never past +1, and only what truly moved is counted', O4.c == 1 && near(O4.moved, 0.01), O4);
ok('6. what goes back to the record: towards the side whose pulses moved it, nothing when none did', JSON.stringify(Ob.back(O3, 'x', 'y')) == JSON.stringify({side: 'x', by: O3.moved}) && Ob.back(Ob.begin({c: 0}), 'x', 'y') === null
	&& (() => { const q = Ob.begin({c: 0}); Ob.hit(q, 'B'); const b = Ob.back(q, 'x', 'y'); return b.side == 'y' && near(b.by, 0.02) })());
/* ---- the escorts and fighters ---- */
const cHeld = Ob.counts(Ob.begin({c: 0.8})), cEven = Ob.counts(Ob.begin({c: 0})), cLost = Ob.counts(Ob.begin({c: -1}));
ok('7. more escorts and fighters on the side holding orbit; even when nobody does', cHeld.A.escorts > cHeld.B.escorts && cHeld.A.fighters > cHeld.B.fighters && cEven.A.escorts == cEven.B.escorts && cEven.A.fighters == cEven.B.fighters, {cHeld, cEven});
ok('8. from one escort and two fighters (no orbit at all) to four and ten (all of it)', cLost.A.escorts == 1 && cLost.A.fighters == 2 && cLost.B.escorts == 4 && cLost.B.fighters == 10, cLost);
/* ---- the scene ---- */
const lay = Ob.layout(null, null), Oh = Ob.begin({c: 0.7, seed: 11});
const s1 = Ob.scene(Oh, 42.5, lay), s2 = Ob.scene(Oh, 42.5, lay);
ok('9. the scene is the same for the same moment (everyone in a room sees one sky)', JSON.stringify(s1) == JSON.stringify(s2));
ok('10. the two capital ships where king of the hill has its carriers, each facing the other, shields up', s1.ships.length == 2 && s1.ships[0].pos[1] == 2600 && s1.ships[0].pos[2] == 1400 && s1.ships[1].pos[2] == -1400 && s1.ships.every(x => x.shield) && Math.abs(Math.abs(s1.ships[0].yaw) - Math.PI) < 0.3);
const all = [].concat(s1.escorts.map(e => e.pos), s1.fighters.map(f => f.pos), s1.tracers.map(q => q.a));
ok('11. everything overhead stays far above the field (over 1.8 km up)', all.length > 10 && all.every(p => p[1] > 1800), Math.min(...all.map(p => p[1])));
ok('12. the escorts and fighters drawn are the counts\'', s1.escorts.length == Ob.counts(Oh).A.escorts + Ob.counts(Oh).B.escorts && s1.fighters.length == Ob.counts(Oh).A.fighters + Ob.counts(Oh).B.fighters && s1.fighters.every(f => f.trail.length == 5));
let tA = 0, tB = 0; for (let t = 0; t < 120; t += 0.5) for (const q of Ob.scene(Oh, t, lay).tracers) { if (q.small) continue; if (q.side == 'A') tA++; else tB++ }
ok('13. more tracer fire from the side holding orbit', tA > tB * 1.5 && tB > 0, {tA, tB});
const sl = Ob.scene(Oh, 42.5, lay, true); let nl = 0, nf = 0; for (let t = 0; t < 60; t += 0.5) { nl += Ob.scene(Oh, t, lay, true).tracers.length; nf += Ob.scene(Oh, t, lay).tracers.filter(q => !q.small).length }
ok('14. lite (low-power, software): no fighters and fewer tracers, the ships and escorts still there', sl.fighters.length == 0 && sl.ships.length == 2 && sl.escorts.length == s1.escorts.length && nl < nf * 0.7, {nl, nf});
const fl = []; for (let t = 0; t < 60; t += 0.1) fl.push(...Ob.scene(Oh, t, lay).flashes);
ok('15. fire lands on the ships\' shields: flashes at their places', fl.some(f => f.ship) && fl.every(f => f.pos[1] > 1800));
const Fr = Rd.field('hollow'), Sd = B.make({seed: 2, mode: 'dread', field: 'hollow', bots: true, attack: true}), ld = Ob.layout(Sd.F, Sd.dr);
ok('16. a Dreadnought road: the defenders\' ship over the cannon\'s end, the attackers\' over the road\'s start', ld[Sd.dr.def][2] > Fr.CANNON.z && ld[Sd.dr.att][2] < Fr.ROAD.pts[0].z && ld.A[1] == 2600);
/* ---- in a battle ---- */
const run = (S, secs) => { for (let i = 0; i < secs * 30 && !S.over; i++) B.step(S) };
const S0 = B.make({seed: 9, bots: true}), S1 = B.make({seed: 9, bots: true, orbit: {c: -0.3, level: 0.5}, calls: false});   /* (0.25.0: the calls off, to see the orbit alone) */
ok('17. a battle outside any assault has no orbit; one joined to an assault starts from the record\'s control', S0.orbit === null && S1.orbit && S1.orbit.c == -0.3);
run(S0, 420); run(S1, 420);
const hits = S1.orbit.hits.A + S1.orbit.hits.B;
ok('18. the battle\'s landed pulses moved the orbit, 0.02 each for its side', hits > 0 && near(S1.orbit.moved, 0.02 * (S1.orbit.hits.A - S1.orbit.hits.B), 1e-9) && near(S1.hull.B, 1 - S1.orbit.hits.A * B.HIT, 1e-9) && near(S1.hull.A, 1 - S1.orbit.hits.B * B.HIT, 1e-9), S1.orbit);
ok('19. and it drifted towards the level over the battle\'s minutes besides', S1.orbit.c > -0.3 + S1.orbit.moved + 1e-4, {c: S1.orbit.c, moved: S1.orbit.moved});
ok('20. the orbit alone (the strikes and drops turned off: flashpoint_strikes_t.js has them) changes nothing on the ground: the same battle, shot for shot', S0.t == S1.t && S0.hull.A == S1.hull.A && S0.hull.B == S1.hull.B && S0.units.every((u, i) => u.x == S1.units[i].x && u.pts.kills == S1.units[i].pts.kills));
/* ---- back into the record ---- */
const w = F.wars()[0], day = 300, ev = [], st = [], sys = w.systems.find(s => As.fpWorlds(s.star).length), wd = As.fpWorlds(sys.star)[0];
const a = As.open(st, ev, {war: w.id, system: sys.id, world: wd.name, side: w.a, attack: true, day}, []);
const c0 = As.orbitFor(a, w.a, day + 0.2, ev), lv = (w.a == a.attacker ? 1 : -1) * As.level(a, day + 0.2, ev);
const Ok = Ob.begin({c: c0, level: lv}); for (let i = 0; i < 5; i++) Ob.hit(Ok, 'A'); const bk = Ob.back(Ok, w.a, a.defender);
const before = As.orbitFor(a, w.a, day + 0.21, ev); As.push(st, ev, a, {side: bk.side, by: bk.by, day: day + 0.21, who: 'm1'});
const kept = st.find(x => x.id == a.id), now = As.orbitFor(kept, w.a, day + 0.21, ev);
ok('21. what the battle moved goes into the assault\'s record: its control there moves by it (assaults.js push)', near(bk.by, 0.1, 1e-9) && near(now, Math.min(1, before + 0.1), 1e-9) && (kept.orbit || []).length == 1, {before, now, c0});
/* ---- the strings ---- */
const LANGS = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'];
ok('22. the HUD\'s orbit words in all nine languages', ['Orbit: ours ({p}%)', 'Orbit: theirs ({p}%)', 'Orbit: contested'].every(k => STR[k] && LANGS.every(l => STR[k][l] && (!/\{p\}/.test(k) || STR[k][l].includes('{p}')))));
console.log(P + ' passed, ' + Fa + ' failed'); if (Fa) process.exit(1);
