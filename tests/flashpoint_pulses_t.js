/* Rifthelm: Flashpoint 0.29.1 (Rifthelm 0.9.79): a ground battle's pulses in Rifthelm, from the record it leaves, in node
   (docs/plan-flashpoint.md, "The next items" entry 4's second part; Part 5, item 7's other half): the battle's cannon kept as
   its story (fp-battle.js S.story), put in the galaxy's record the attacker's way with the hulls it left (assaults.js tale,
   battle), only the latest battle's kept and none once settled, checked when read (taleOk, clean), and played in Rifthelm's
   orbit (orbit.js ground): the cannon taken and its pulses fired when they were, each landing pulse taking its share so the
   hulls go from where the battle began to where it left them, what is still owed, and the computer's battle after it.
     node tests/flashpoint_pulses_t.js */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www';
const B = require(W + '/flashpoint/fp-battle.js'), As = require(W + '/assaults.js'), Ob = require(W + '/orbit.js'), F = require(W + '/factions.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-9);

/* ---- the battle's story ---- */
const S = B.make({seed: 5, bots: true, hull: {A: 0.62, B: 0.48}, calls: false});
for (let i = 0; i < 480 * 30 && !S.over; i++) B.step(S);   /* (8 minutes: neither ship sunk) */
const st = S.story, shots = st.filter(x => x[1] == 'a' || x[1] == 'b'), rings = st.filter(x => /^[AB-]$/.test(x[1]));
ok('1. a king-of-the-hill battle keeps its cannon\'s story: the hulls it began with, each pulse and each change of who holds the cannon, in time order',
	S.h0.A == 0.62 && S.h0.B == 0.48 && shots.length == S.shots.A + S.shots.B && shots.filter(x => x[1] == 'a').length == S.shots.A && rings.length > 0 && st.every((x, i) => !i || x[0] >= st[i - 1][0]), {h0: S.h0, n: st.length, shots: S.shots});
ok('2. a pulse is fired only by the side holding the cannon then', shots.every(x => { const r = rings.filter(y => y[0] <= x[0]).pop(); return r && r[1] == x[1].toUpperCase() }));
const Std = B.make({seed: 5, bots: true, mode: 'tdm', field: 'shafts'}); for (let i = 0; i < 60 * 30; i++) B.step(Std);
ok('3. team deathmatch keeps none', Std.story.length == 0);

/* ---- into the record ---- */
const w = F.wars()[0], day = 300, sys = w.systems.find(s => As.fpWorlds(s.star).length), wd = As.fpWorlds(sys.star)[0];
const mk = side => { const ev = [], stored = []; const a = As.open(stored, ev, {war: w.id, system: sys.id, world: wd.name, side, attack: true, day}, []); return {ev, stored, a} };
const tellOf = S => ({h0: S.h0, s: S.over || S.t, e: S.story});
const R1 = mk(w.a), a1 = R1.a, side1 = w.a;   /* the mercenary attacks: side A is the attacker */
const r1 = As.battle(R1.stored, R1.ev, a1, {id: 'm1-1-300', side: side1, won: S.winner == 'A', mode: 'koth', hull: {A: S.hull.A, B: S.hull.B}, day, story: tellOf(S)});
const k1 = R1.stored.find(x => x.id == a1.id), e1 = k1.log[k1.log.length - 1];
ok('4. the record\'s battle entry keeps the story the attacker\'s way: the hulls it began with, its seconds, its events as numbers',
	e1.k == 'g' && e1.b && e1.b.h0[0] == 0.62 && e1.b.h0[1] == 0.48 && near(e1.b.s, Math.round((S.over || S.t) * 10) / 10) && e1.b.e.length == st.length && e1.b.e.filter(x => x[1] == 3).length == S.shots.A && e1.b.e.filter(x => x[1] == 4).length == S.shots.B, e1.b && {h0: e1.b.h0, s: e1.b.s});
const R2 = mk(w.b), a2 = R2.a;   /* the mercenary's side is now the war's other power, attacking: still side A the attacker... */
const t2 = As.tale(tellOf(S), false);
ok('5. fought for the defender, side A is put as the defender: its hull second, its pulses 4, its takes 1', t2.h0[0] == 0.48 && t2.h0[1] == 0.62 && t2.e.filter(x => x[1] == 4).length == S.shots.A && t2.e.filter(x => x[1] == 1).length == rings.filter(x => x[1] == 'A').length);
const sg = As.story(k1, day);
ok('6. a pilot coming that day finds it (story); the next day, nothing', sg && sg.e.length == e1.b.e.length && As.story(k1, day + 1) === null);
const ok7 = As.all(day, R1.ev, R1.stored, []).find(x => x.id == a1.id);
ok('7. checked as the record is read (clean): kept whole', ok7 && As.story(ok7, day) && JSON.stringify(As.story(ok7, day)) == JSON.stringify(sg));
ok('8. a story out of order, with a code not known, or impossibly long is refused; events past its end dropped', As.taleOk({h0: [1, 1], s: 100, e: [[5, 0], [2, 3]]}) === null && As.taleOk({h0: [1, 1], s: 9999, e: []}) === null
	&& As.taleOk({h0: [1, 1], s: 100, e: [[5, 7]]}).e.length == 0 && As.taleOk({h0: [1, 1], s: 100, e: [[5, 0], [150, 3]]}).e.length == 1 && As.taleOk({h0: [1], s: 100, e: []}) === null);
ok('9. at most 240 events kept', As.taleOk({h0: [1, 1], s: 3000, e: Array.from({length: 400}, (_, i) => [i, 3])}).e.length == As.STORY.most);
ok('10. small in the record: under 3 KB', JSON.stringify(e1.b).length < 3000, JSON.stringify(e1.b).length);
/* a visit since has seen it */
As.inOrbit(R1.stored, R1.ev, k1, {day, h: k1.log[k1.log.length - 1].h});
ok('11. once a pilot\'s visit is recorded that day, no story is shown again', As.story(R1.stored.find(x => x.id == a1.id), day) === null);
/* a second battle: only its story kept */
const S2 = B.make({seed: 6, bots: true, hull: {A: 0.9, B: 0.9}, calls: false}); for (let i = 0; i < 300 * 30 && !S2.over; i++) B.step(S2);
As.battle(R1.stored, R1.ev, k1, {id: 'm1-2-300', side: side1, won: false, mode: 'koth', hull: {A: S2.hull.A, B: S2.hull.B}, day, story: tellOf(S2)});
const k1b = R1.stored.find(x => x.id == a1.id);
ok('12. a later battle\'s story replaces the earlier\'s: only the latest kept', k1b.log.filter(e => e.b).length == 1 && k1b.log[k1b.log.length - 1].b && As.story(k1b, day).s == Math.round((S2.over || S2.t) * 10) / 10, {over: S2.over, hull: S2.hull, log: k1b.log});
/* an old save's entries: none */
ok('13. an entry with no story (an old save\'s) shows none, and the assault reads as before', As.story({log: [{d: day, h: [0.5, 0.5], k: 'g'}]}, day) === null && As.stateOf(k1b, day, R1.ev).h[1] == k1b.log[k1b.log.length - 1].h[1]);
/* sunk: settled, no story */
const R3 = mk(w.a); As.battle(R3.stored, R3.ev, R3.a, {id: 'm1-3-300', side: w.a, won: true, mode: 'koth', hull: {A: 0.3, B: 0}, day, story: {h0: {A: 0.4, B: 0.03}, s: 60, e: [[2, 'A'], [3.8, 'a']]}});
const k3 = R3.stored.find(x => x.id == R3.a.id);
ok('14. a battle that sank a ship settles the assault, and its story is dropped', k3.res && k3.res.how == 'sunk' && k3.log.every(e => !e.b));

/* ---- in Rifthelm's orbit ---- */
const b = As.story(ok7, day), h1 = ok7.state.h;
const G = Ob.ground('x:1', 0.3, b, h1), seen = [], hits = [0, 0];
ok('15. the ground below starts at the battle\'s start: nobody holding the cannon, owing what the battle took of each ship', G.rec && G.held === null && near(Ob.owed(G)[0], b.h0[0] - h1[0]) && near(Ob.owed(G)[1], b.h0[1] - h1[1]), {owed: Ob.owed(G), h0: b.h0, h1});
const hull = b.h0.slice(); let told = -1;
for (let i = 0; i < (b.s + 60) * 30; i++) for (const e of Ob.groundStep(G, 1 / 30, 0.3, false)) {
	seen.push([G.t, e.e, e.side]); if (e.e == 'told' && told < 0) told = G.t;
	if (e.e == 'hit') { const k = e.side == 'att' ? 1 : 0; if (told < 0 || e.take != null) { hits[k]++; hull[k] -= e.take } }
}
const sh = seen.filter(x => x[1] == 'shot' && (told < 0 || x[0] <= told)), tk = seen.filter(x => x[1] == 'taken' && (told < 0 || x[0] <= told));
ok('16. its pulses fired when the battle fired them, by the side that did', sh.length == b.e.filter(x => x[1] >= 3).length && sh.every((x, i) => { const r = b.e.filter(y => y[1] >= 3)[i]; return Math.abs(x[0] - r[0]) < 0.05 && x[2] == (r[1] == 3 ? 'att' : 'def') }), {n: sh.length});
ok('17. and the cannon taken when it was', tk.length == b.e.filter(x => x[1] <= 1).length && tk.every((x, i) => Math.abs(x[0] - b.e.filter(y => y[1] <= 1)[i][0]) < 0.05));
ok('18. its landing pulses take the ships from where the battle began to where it left them, and nothing is owed after', near(hull[0], h1[0], 1e-9) && near(hull[1], h1[1], 1e-9) && near(Ob.owed(G)[0], 0, 1e-9) && near(Ob.owed(G)[1], 0, 1e-9), {hull, h1});
ok('19. once it is told, the computer\'s battle goes on: said, and more pulses after', told > 0 && Math.abs(told - b.s) < 0.1 && G.rec === null && seen.some(x => x[1] == 'shot' && x[0] > told + 1), {told, s: b.s});
const Gn = Ob.ground('x:1', 0.3), Go = Ob.ground('x:1', 0.3, null, h1);
ok('20. with no story, the ground is the computer\'s battle as before, already under way', !Gn.rec && Gn.held && JSON.stringify(Gn.next) == JSON.stringify(Go.next) && Ob.owed(Gn).every(v => v == 0));
/* what the record gets mid-way: the battle's ends, never more */
const Gm = Ob.ground('x:2', 0, b, h1), hm = b.h0.slice(); for (let i = 0; i < b.s * 15; i++) for (const e of Ob.groundStep(Gm, 1 / 30, 0, false)) if (e.e == 'hit' && e.take != null) hm[e.side == 'att' ? 1 : 0] -= e.take;
ok('21. half-way, the hulls less what is still owed are the battle\'s ends (what Rifthelm records of a visit)', [0, 1].every(i => near(hm[i] - Ob.owed(Gm)[i], h1[i], 1e-9)));
const Gs = Ob.ground('x:3', 0, b, h1); let n = 0; for (let i = 0; i < 200 * 30; i++) n += Ob.groundStep(Gs, 1 / 30, 0, true).length;
ok('22. a ship gone (over): the story stops with the rest', n == 0 && Gs.rec);

console.log(P + '/' + (P + Fa) + ' passed'); process.exit(Fa ? 1 : 0);
