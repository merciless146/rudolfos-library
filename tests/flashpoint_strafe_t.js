/* Rifthelm: Flashpoint 0.26.0's strafing runs and the ship going down, in node (docs/plan-flashpoint.md, "The next items" entry 4's
   first part; Part 5, items 6 and 7): the strafing run only for a side holding the orbit past +0.4, every 180 s and charging only
   while it is held so; a 40 m line along the caller's way, the fighter coming in 2 s, its fire walking the line in 2 s, each enemy
   within 3 m hit once as it passes (120 on the line, half at 3 m; rounds, not an explosive), its own side spared; the bots' leaders'
   runs and the bots stepping off a marked line; the fighter's dive for the view; a carrier sunk from the ground going down as in
   Rifthelm (its cascade, then the ringed blast; its escorts scattering, its side's guns silent), the slip after; the keys and strings.
     node tests/flashpoint_strafe_t.js */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www';
const B = require(W + '/flashpoint/fp-battle.js'), Sr = require(W + '/flashpoint/fp-strike.js'), Ob = require(W + '/flashpoint/fp-orbit.js'), Ro = require(W + '/orbit.js');
const STR = require(W + '/flashpoint/fp-strings.js'), Fs = require(W + '/flashpoint/fp-settings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-9);
const K = Sr.CALL, api = B.API;
const tickTo = (S, secs) => { for (let i = 0; i < Math.round(secs * 30); i++) { Sr.tick(S, api); S.t += B.DT } };
const koth = (c, more) => B.make(Object.assign({seed: 5, bots: true, orbit: {c, level: c}}, more || {}));

/* ---- who may call one, and the charge ---- */
ok('1. the start values: every 180 s, past +0.4, a 40 m line, 2 s coming in and 2 s of fire, 3 m either side, 120 on the line', K.STRAFE == 180 && K.PAST == 0.4 && K.LEN == 40 && K.IN == 2 && K.PASS == 2 && K.WIDE == 3 && K.SDMG == 120);
const S3 = koth(0.3), S5 = koth(0.5);
ok('2. only the side holding the orbit past +0.4: at 0.3 neither side, at 0.5 side A (half charged: 90 s to wait), never the other', Sr.can(S3, 'A', 'strafe').why == 'orbit' && Sr.can(S3, 'B', 'strafe').why == 'orbit'
	&& Sr.can(S5, 'A', 'strafe').why == 'wait' && near(Sr.can(S5, 'A', 'strafe').s, 90, 1e-6) && Sr.can(S5, 'B', 'strafe').why == 'orbit' && Sr.can(koth(-0.5), 'B', 'strafe').why == 'wait', [Sr.can(S5, 'A', 'strafe')]);
tickTo(S3, 60);
ok('3. it charges only while the orbit is held so', S3.calls.A.strafe == K.FIRST);
const S9 = koth(0.9); tickTo(S5, 89.9); tickTo(S9, 89.9); const notYet = !Sr.can(S5, 'A', 'strafe').ok && !Sr.can(S9, 'A', 'strafe').ok; tickTo(S5, 0.2); tickTo(S9, 0.2);
ok('4. and takes its 180 s however much of the orbit is held (not hastened as the strikes are)', notYet && Sr.can(S5, 'A', 'strafe').ok && Sr.can(S9, 'A', 'strafe').ok);
ok('5. outside an assault\'s orbit, or in team deathmatch, no strafing runs', B.make({seed: 5, bots: true}).calls === null && Sr.can(B.make({seed: 5, bots: true}), 'A', 'strafe').why == 'none');
/* ---- the run ---- */
const Sk = koth(0.6), L = Sr.leader(Sk, 'A'), foes = Sk.units.filter(u => u.side == 'B'), mates = Sk.units.filter(u => u.side == 'A');
const X = 0, Z = 40; L.x = X; L.z = Z - 60;
for (const u of foes.concat(mates.filter(m => m != L))) { u.x = 120; u.z = -120 }
/* the line runs along +z (yaw 0): from z 20 to z 60 */
const at = [[0, -15, 0], [1, 15, 0], [2, 0, 2], [3, 0, 3.5], [4, 22, 0], [5, -22, 0]];   /* [foe, along, off] */
for (const [i, a, o] of at) { foes[i].x = X + o; foes[i].z = Z + a }
mates[1].x = X; mates[1].z = Z;
const fr = foes[6]; fr.x = X - 1; fr.z = Z + 5; fr.hp = 20; fr.sh = 0;   /* (one low on health, on the line: downed by it, not terminated) */
Sk.calls.A.strafe = 1; const r1 = Sr.call(Sk, 'A', 'strafe', X, Z, L.id, api, 0);
const evs = t => Sk.events.filter(e => e.type == t), q = Sk.calls.runs[0];
ok('6. a run called: marked at once along the caller\'s way (the event, the radio to both sides), the charge spent', r1.ok && q && near(q.dx, 0) && near(q.dz, 1) && evs('strafemark').length == 1 && Sk.calls.A.strafe == 0
	&& Sk.radio.some(r => r.side == 'A' && r.key == 'ostrafe') && Sk.radio.some(r => r.side == 'B' && r.key == 'ostrafefoe'), q);
tickTo(Sk, 1.95);
ok('7. the fighter comes in: nothing hit for its first 2 s', foes.every(u => u.hp == u.suit.hp || u == fr) && evs('strafe').length == 0);
tickTo(Sk, 0.6); const early = {a: foes[0].hp < foes[0].suit.hp || foes[0].sh < foes[0].suit.sh, b: foes[1].hp == foes[1].suit.hp && foes[1].sh == foes[1].suit.sh};
ok('8. then its fire walks the line from its near end: the near enemy hit half a second in, the far one not yet', evs('strafe').length == 1 && early.a && early.b, early);
tickTo(Sk, 2);
const lost = u => (u.suit.hp + u.suit.sh) - (u.hp + u.sh);
ok('9. on the line, 120; 2 m off it, 80; 3.5 m off it, nothing', near(lost(foes[0]), 120, 1e-6) && near(lost(foes[1]), 120, 1e-6) && near(lost(foes[2]), 80, 1e-6) && lost(foes[3]) == 0, at.map(([i]) => lost(foes[i])));
ok('10. nothing past either end of the line; its own side spared', lost(foes[4]) == 0 && lost(foes[5]) == 0 && mates[1].hp == mates[1].suit.hp && mates[1].sh == mates[1].suit.sh);
ok('11. rounds, not an explosive: the one it fells is downed, not terminated', fr.state == 'downed', fr.state);
const hits = Sk.events.filter(e => e.type == 'hit' && e.by == L.id).length;
ok('12. each hit once, the hits the caller\'s; the run over after its pass', hits == 4 && q.done && Sk.hits.length > 5, {hits, done: q.done});
Sk.calls.A.strafe = 1; const r2 = Sr.call(Sk, 'A', 'strafe', L.x + 200, L.z, L.id, api, 0), r3 = Sr.call(koth(0.6), 'A', 'strafe', 0, 0, null, api, 0);
ok('13. out of reach refused; not ready refused, with how long', !r2.ok && r2.why == 'range' && !r3.ok && r3.why == 'wait' && near(r3.s, 90, 1e-6));
/* ---- the fighter, for the view ---- */
const f0 = Sr.fighter(q, q.t0 + 0.2, 0), f1 = Sr.fighter(q, q.start - 1, 0), f2 = Sr.fighter(q, q.start + 0.5, 0), f3 = Sr.fighter(q, q.start + 1.5, 0), f4 = Sr.fighter(q, q.end + 1, 0), f5 = Sr.fighter(q, q.end + 3.5, 0);
ok('14. the fighter: not yet there as it\'s marked; diving along the line, lower as its fire walks it; firing only in its pass; pulled up after, then gone', !f0 && f1 && !f1.fire && f2.fire && f3.fire && f2.pos[1] > f3.pos[1] && f3.pos[1] > 15
	&& f1.pos[1] > f2.pos[1] && f2.pos[2] < f2.fire[2] && f4 && !f4.fire && f4.pos[1] > f3.pos[1] && !f5, [f1 && f1.pos, f2 && f2.pos, f3 && f3.pos, f4 && f4.pos]);
/* ---- the player's call ---- */
const Sp = B.make({seed: 4, orbit: {c: 0.7, level: 0.7}}), me = B.player(Sp); Sp.calls.A.strafe = 1;
B.step(Sp, {call: {kind: 'strafe', x: me.x, z: me.z - 30, yaw: Math.PI / 2}});
const Sq = B.make({seed: 4, orbit: {c: 0.2, level: 0.2}}); B.step(Sq, {call: {kind: 'strafe', x: B.player(Sq).x, z: B.player(Sq).z - 30, yaw: 0}});
ok('15. the player\'s call (I.call with its yaw): the line the way they face; refused while the orbit isn\'t held enough', Sp.calls.runs.length == 1 && near(Sp.calls.runs[0].dx, 1, 1e-9) && near(Sp.calls.runs[0].dz, 0, 1e-9)
	&& Sq.events.some(e => e.type == 'callno' && e.kind == 'strafe' && e.why == 'orbit'));
/* ---- the bots ---- */
const Sb = koth(0.8); let firstRun = null, onLine = 0, stepped = 0;
for (let i = 0; i < 30 * 600 && !Sb.over; i++) { B.step(Sb);
	for (const r of Sb.calls.runs) { if (!firstRun) { const on = Sb.units.filter(u => u.side != r.side && u.state == 'alive' && (p => p.off < K.WIDE && Math.abs(p.along) < K.LEN / 2)(Sr.against(r, u.x, u.z))); firstRun = {side: r.side, on: on.length} }
		for (const id of Object.keys(r.seen)) { const k = r.n + id; if (r.counted && r.counted[k]) continue; (r.counted = r.counted || {})[k] = 1; onLine++; if (r.seen[id]) stepped++ } } }
ok('16. a bots\' leader holding the orbit strafes a line of enemies (two or more on it); the other side never', firstRun && firstRun.side == 'A' && firstRun.on >= 2 && Sb.calls.A.n.strafe >= 2 && Sb.calls.B.n.strafe == 0, {firstRun, n: Sb.calls.A.n});
ok('17. bots on a marked line notice it about half the time, and step off it', onLine > 4 && stepped > onLine * 0.2 && stepped < onLine * 0.8, {onLine, stepped});
const again = koth(0.8), once = koth(0.8); for (let i = 0; i < 30 * 400; i++) { B.step(again); B.step(once) }
ok('18. deterministic: the same battle twice, run for run', JSON.stringify(again.calls.A.n) == JSON.stringify(once.calls.A.n) && again.units.every((u, i) => u.x == once.units[i].x && u.hp == once.units[i].hp));
/* ---- the ship going down ---- */
const Sd = B.make({seed: 3, bots: true, orbit: {c: 0, level: 0}, calls: false});
Sd.hull.B = 0.01; Sd.ring.p = 1; Sd.ring.held = 'A'; Sd.ring.heldAt = -5; Sd.ring.lastShot = -19.9; Sd.ring.lastSide = 'A';
for (const u of Sd.units) if (u.side == 'B') { u.x = 110; u.z = -110 }
let n = 0; while (!Sd.over && n++ < 30 * 10) B.step(Sd);
const t0 = Sd.over, sk = Sd.sinking;
ok('19. a carrier sunk from the ground: the battle over, the ship going down (S.sinking, and in the orbit overhead)', Sd.how == 'sunk' && sk && sk.side == 'B' && sk.t == t0 && Sd.orbit.sunk && Sd.orbit.sunk.side == 'B' && !sk.blast);
for (let i = 0; i < Math.round(2.5 * 30); i++) B.step(Sd); const before = Sd.events.filter(e => e.type == 'shipblast').length;
for (let i = 0; i < 10; i++) B.step(Sd); for (let i = 0; i < 60; i++) B.step(Sd);
ok('20. its cascade for 2.6 s (Rifthelm\'s), then the larger blast, once', before == 0 && Sd.events.filter(e => e.type == 'shipblast').length == 1 && B.SINK.CASCADE == Ro.ORB.sink && B.SINK.BLAST == Ro.ORB.blast);
const lay = Ob.layout(null, null), sc = t => Ob.scene(Sd.orbit, t, lay);
const sh = t => sc(t).ships.find(s => s.side == 'B'), esc = t => sc(t).escorts.filter(e => e.side == 'B').map(e => Math.hypot(e.pos[0] - lay.B[0], e.pos[1] - lay.B[1], e.pos[2] - lay.B[2]));
ok('21. overhead: before it, the ship whole; in its cascade, going down without its shield; past it, gone', sh(t0 - 1).sinking == -1 && !sh(t0 - 1).gone && sh(t0 + 1).sinking > 0 && !sh(t0 + 1).gone && !sh(t0 + 1).shield && sh(t0 + 3).gone && sc(t0 + 3).ships.find(s => s.side == 'A').sinking == -1);
const e0 = esc(t0), e4 = esc(t0 + 4);
ok('22. its escorts scatter from it, further each second; the other side\'s keep their places', e0.length && e4.every((d, i) => d > e0[i] + 150) && sc(t0 + 4).escorts.filter(e => e.side == 'A').every(e => !e.scatter), {e0, e4});
let fire = 0, atIt = 0; for (let t = t0 + 0.1; t < t0 + 8; t += 0.25) { const o = sc(t); fire += o.tracers.filter(x => x.side == 'B' && !x.small).length; if (t > t0 + 2.7) atIt += o.flashes.filter(f => f.side == 'B' && f.ship).length }
ok('23. its and its escorts\' guns fall silent (the fighters fight on), and nothing fires on it once it\'s gone', fire == 0 && atIt == 0, {fire, atIt});
const fx = Ro.sinkFx(1, 640, 'x', false, false), fy = Ro.sinkFx(4, 640, 'x', false, false), fl = Ro.sinkFx(4, 640, 'x', true, false);
ok('24. the blasts drawn as Rifthelm draws them (orbit.js sinkFx): small ones over the hull, then the ring (fewer points in low power)', fx.length > 3 && fx.length < 30 && fy.length > 100 && fl.length < fy.length);
/* ---- the controls and the strings ---- */
ok('25. the key: J a strafing run, in the suit and squad\'s group; no gamepad button of its own (the strike\'s while aiming)', JSON.stringify(Fs.ACTIONS.strafe.slice(1)) == '[["KeyJ"]]' && Fs.GROUPS.find(g => g[0] == 'Suit and squad')[1].includes('strafe') && !Fs.PADDABLE.includes('strafe'));
const LANGS = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], NEW = ['Strafing run', 'Strafe', 'Strafing run on the marked line. Fighter inbound.', 'Fighter on a strafing run! Get off the line!', 'A strafing run is marked {d}', 'A fighter strafes {d}',
	'Our carrier is breaking up overhead', 'Their carrier is breaking up overhead', 'The carrier explodes overhead', 'No strafing run: we need more of the orbit.', 'The strafing run isn\'t ready: {s} s.', 'Strafing run: hold more of the orbit',
	'Strafing run ready', 'Strafing run in {s} s', 'Strafing run! Get off the line'];
const gaps = NEW.filter(k => !STR[k] || !LANGS.every(l => STR[k][l] && (k.match(/\{\w+\}/g) || []).every(p => STR[k][l].includes(p))));
ok('26. every new string in all nine languages, its placeholders kept', !gaps.length, gaps);
console.log(P + ' passed, ' + Fa + ' failed'); if (Fa) process.exit(1);
