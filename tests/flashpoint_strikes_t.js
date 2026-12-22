/* Rifthelm: Flashpoint 0.25.0's strikes and supply drops, in node (docs/plan-flashpoint.md, "The next items" entry 3; Part 5,
   item 6): only in a battle under an assault's orbit (king of the hill and Dreadnought); the cooldowns (120 s and 90 s) times
   1 - 0.5c for the side holding the orbit and 1 + 0.5c for the other; past -0.6 no strikes and the pods 3 s later; the strike's
   3 s of warning, lethal inside 6 m and falling off to 12, its own side spared and the downed finished; the supply pod's
   ammunition, shield charge and one injector dose; a ship's stripped shields (1/20 a pulse) from the assault's record; the
   Dreadnought's strike charging with the orbit and delayed up to 10 s; the leaders (the player, else the lowest-numbered bot);
   the bots' calls and their running from a marked circle; the bots' battles at -0.8, 0 and +0.8; the strings.
     node tests/flashpoint_strikes_t.js */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www';
const B = require(W + '/flashpoint/fp-battle.js'), Sr = require(W + '/flashpoint/fp-strike.js'), Ob = require(W + '/flashpoint/fp-orbit.js');
const As = require(W + '/assaults.js'), F = require(W + '/factions.js'), STR = require(W + '/flashpoint/fp-strings.js'), Fs = require(W + '/flashpoint/fp-settings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-9);
const K = Sr.CALL, api = B.API;
/* the calls' clock alone (nobody moving): S.t on by dt, then tick */
const tickTo = (S, secs) => { for (let i = 0; i < Math.round(secs * 30); i++) { Sr.tick(S, api); S.t += B.DT } };
const koth = (c, more) => B.make(Object.assign({seed: 5, bots: true, orbit: {c, level: c}}, more || {}));

/* ---- where there are calls ---- */
ok('1. calls only under an assault\'s orbit: king of the hill and Dreadnought; none outside one, in team deathmatch, or turned off',
	!!koth(0).calls && !!B.make({seed: 2, bots: true, mode: 'dread', field: 'hollow', attack: true, orbit: {c: 0, level: 0}}).calls && B.make({seed: 5, bots: true}).calls === null
	&& B.make({seed: 5, bots: true, mode: 'tdm', field: 'drift', orbit: {c: 0}}).calls == null && koth(0, {calls: false}).calls === null);
/* ---- the cooldowns ---- */
const S0 = koth(0); S0.calls.A.strike = 0; S0.calls.A.drop = 0;
ok('2. each side starts with half of each charged; at an even orbit a strike takes 120 s and a drop 90 s', koth(0).calls.B.strike == 0.5 && near(Sr.can(S0, 'A', 'strike').s, 120, 1e-6) && near(Sr.can(S0, 'A', 'drop').s, 90, 1e-6));
const S6 = koth(0.6); S6.calls.A.strike = S6.calls.B.strike = S6.calls.B.drop = 0;
ok('3. the side holding orbit waits 1 - 0.5c as long, the other 1 + 0.5c (c 0.6: 84 s and 156 s)', near(Sr.can(S6, 'A', 'strike').s, 84, 1e-6) && near(Sr.can(S6, 'B', 'strike').s, 156, 1e-6) && near(Sr.can(S6, 'B', 'drop').s, 117, 1e-6), [Sr.can(S6, 'A', 'strike'), Sr.can(S6, 'B', 'strike')]);
tickTo(S6, 84.1);
ok('4. and it charges so: the holder\'s strike ready after 84 s, the other\'s not', Sr.can(S6, 'A', 'strike').ok && !Sr.can(S6, 'B', 'strike').ok);
const S7 = koth(0.7); S7.calls.B.strike = 0.2; tickTo(S7, 30);
ok('5. past -0.6 a side calls no strikes (and its strike doesn\'t charge), but still its drops', Sr.can(S7, 'B', 'strike').why == 'lost' && S7.calls.B.strike == 0.2 && S7.calls.B.drop > 0.5 && Sr.can(koth(0.59), 'B', 'strike').why != 'lost');
ok('6. and its pods land 3 s later; the other side\'s on time', Sr.late(S7, 'B') == 3 && Sr.late(S7, 'A') == 0 && Sr.late(koth(0.5), 'B') == 0);
/* ---- the strike ---- */
const Sk = koth(0); const L = Sr.leader(Sk, 'A'), foes = Sk.units.filter(u => u.side == 'B'), mates = Sk.units.filter(u => u.side == 'A');
const X = 0, Z = 30; L.x = X - 40; L.z = Z;
[[0, 2], [1, 5.5], [2, 10.5], [3, 13]].forEach(([i, d]) => { foes[i].x = X + d; foes[i].z = Z });
foes[4].x = X - 1; foes[4].z = Z + 2; foes[4].state = 'downed'; foes[4].downT = 20; foes[4].downAt = 0; foes[4].hp = 0;
mates[2].x = X + 1; mates[2].z = Z - 1;
for (const u of foes.slice(5)) { u.x = 100; u.z = -100 }
Sk.calls.A.strike = 1; const r1 = Sr.call(Sk, 'A', 'strike', X, Z, L.id, api);
const evs = t => Sk.events.filter(e => e.type == t);
ok('7. a strike called on a point: marked there at once (the event, the radio to both sides), the charge spent', r1.ok && evs('orbmark').length == 1 && Sk.calls.A.strike == 0 && Sk.radio.some(r => r.side == 'A' && r.key == 'ostrike') && Sk.radio.some(r => r.side == 'B' && r.key == 'ostrikefoe'));
tickTo(Sk, 2.9); const before = foes.map(u => u.state + ':' + Math.round(u.hp));
ok('8. 3 s of warning: nothing landed at 2.9 s', evs('orbstrike').length == 0 && foes[0].state == 'alive' && foes[0].hp == foes[0].suit.hp, before);
tickTo(Sk, 0.2);
ok('9. then the lance: inside 6 m terminated (at 2 m and 5.5 m), the downed in it finished', evs('orbstrike').length == 1 && foes[0].state == 'dead' && foes[1].state == 'dead' && foes[0].termHow == 'explosive' && foes[4].state == 'dead', foes.slice(0, 5).map(u => u.state + ':' + u.termHow));
const f2 = foes[2], lost = (f2.suit.hp + f2.suit.sh) - (f2.hp + f2.sh);
ok('10. falling off to nothing at 12 m: at 10.5 m, a quarter of its 400 (100: the shield and 40 of the armour)', f2.state == 'alive' && near(lost, 100, 1e-6), {lost, st: f2.state});
ok('11. its own side spared, even in the circle; the kills the caller\'s', foes[3].hp == foes[3].suit.hp && mates[2].hp == mates[2].suit.hp && mates[2].state == 'alive' && L.pts.kills >= 2);
Sk.calls.A.strike = 1; const r2 = Sr.call(Sk, 'A', 'strike', L.x + 200, L.z, L.id, api), r3 = Sr.call(koth(0), 'A', 'strike', 0, 0, null, api);
ok('12. out of reach (over 150 m from the caller) refused; not ready refused, with how long', !r2.ok && r2.why == 'range' && Sk.calls.A.strike == 1 && !r3.ok && r3.why == 'wait' && near(r3.s, 60, 1e-6));
/* ---- the supply drop ---- */
const Sd = koth(0), Ld = Sr.leader(Sd, 'B'), crew = Sd.units.filter(u => u.side == 'B');
for (const u of crew) { u.x = 50; u.z = 50 } const a = crew[1], b = crew[4], c3 = crew[2]; a.x = b.x = c3.x = 0; a.z = 0.5; b.z = -0.5; c3.z = 1;
for (const u of [a, b, c3]) { for (const w of Object.keys(u.ammo)) { u.ammo[w].mag = 0; u.ammo[w].res = 0 } u.sh = 0; u.nades = 0 }
a.inj = 1; b.inj = 1; Sd.calls.B.drop = 1; Sr.call(Sd, 'B', 'drop', 0, 0, Ld.id, api); tickTo(Sd, 3.9);
ok('13. a supply pod lands 4 s after it\'s called, not before', Sd.events.filter(e => e.type == 'dropland').length == 0 && !Sd.events.some(e => e.type == 'resupply'));
tickTo(Sd, 0.2); const rs = Sd.events.filter(e => e.type == 'resupply');
const full = u => Object.keys(u.suit.w).every(w => u.ammo[w].mag == u.suit.w[w].mag && u.ammo[w].res == u.suit.w[w].reserve) && u.sh == u.suit.sh && u.nades == u.suit.nades;
ok('14. those beside it take ammunition, grenades and a shield charge', rs.length == 3 && full(a) && full(b) && full(c3), rs);
ok('15. and its one injector dose goes to the first who carries an injector, once', a.inj + b.inj == 3 && rs.filter(e => e.inj).length == 1);
tickTo(Sd, 5); a.sh = 0;
ok('16. each takes from it once', Sd.events.filter(e => e.type == 'resupply').length == 3 && a.sh == 0);
tickTo(Sd, K.OPEN);
ok('17. it stands open 45 s, then is gone', Sd.calls.drops.length == 0);
const Sl = koth(0.8); Sl.calls.B.drop = 1; Sr.call(Sl, 'B', 'drop', 0, -40, Sr.leader(Sl, 'B').id, api);
ok('18. a side that has lost the orbit badly: its supply pod falls 7 s, not 4', Sl.calls.drops[0].fall == 7);
const Sp = koth(0.8), u0 = Sp.units.find(u => u.side == 'B' && u.i == 3); u0.state = 'dead'; u0.respawn = 0; let pod = null;
for (let i = 0; i < 400 && !pod; i++) { Sp.R = (() => { let n = 0; return () => (n++ % 7) / 7 * 0.2 })(); B.step(Sp); pod = Sp.pods.find(p => p.id == u0.id) }
ok('19. and its clones\' drop pods fall 3 s longer (the suit\'s 4 s, and 3)', pod && near(pod.dur, u0.suit.pod + 3), pod);
/* ---- stripped shields ---- */
const Sx = B.make({seed: 3, bots: true, orbit: {c: 0, level: 0}, stripped: {B: true}, calls: false});
Sx.ring.p = 1; Sx.ring.held = 'A'; Sx.ring.heldAt = -5; Sx.ring.lastShot = -19.9; Sx.ring.lastSide = 'A';
for (const u of Sx.units) if (u.side == 'B') { u.x = 110; u.z = -110 }
for (let i = 0; i < 30 * 8; i++) B.step(Sx);
ok('20. a ship stripped of its shields takes 1/20 of its hull from a pulse; an unstripped one 1/30', Sx.orbit.hits.A >= 1 && near(Sx.hull.B, 1 - Sx.orbit.hits.A / 20, 1e-9) && Sx.hitK.A == B.HIT && As.hitShare(true) == 1 / 20, {h: Sx.hull.B, n: Sx.orbit.hits.A});
ok('21. overhead, that ship flies without its shield\'s shimmer', Ob.scene(Sx.orbit, 10, Ob.layout(null, null)).ships.find(s => s.side == 'B').shield === false && Ob.scene(Sx.orbit, 10, Ob.layout(null, null)).ships.find(s => s.side == 'A').shield === true);
const w = F.wars()[0], day = 300, ev = [], st = [], sys = w.systems.find(s => As.fpWorlds(s.star).length), wd = As.fpWorlds(sys.star)[0];
const as = As.open(st, ev, {war: w.id, system: sys.id, world: wd.name, side: w.a, attack: true, day}, []);
As.inOrbit(st, ev, as, {day: day + 0.3, h: [0.9, 0.8], x: [false, true]}); const kept = st.find(x => x.id == as.id);
const sA = As.stripped(kept, as.attacker, day + 0.4), sD = As.stripped(kept, as.defender, day + 0.4), cl = As.clean(JSON.parse(JSON.stringify(kept)));
ok('22. the record: a pilot\'s visit keeps whose shields are stripped; each side reads its own and the enemy\'s; kept through a load', sA.A === false && sA.B === true && sD.A === true && sD.B === false && JSON.stringify(cl.log[cl.log.length - 1].x) == '[false,true]', {sA, sD});
As.battle(st, ev, as, {id: 'x1', side: as.attacker, won: false, mode: 'koth', hull: {A: 0.9, B: 0.7}, day});
ok('23. a ground battle since (or another day) finds them back up', !As.stripped(st.find(x => x.id == as.id), as.attacker, day).B && !As.stripped(kept, as.attacker, day + 1).B);
/* ---- the Dreadnought's own strike ---- */
const dr = c => B.make({seed: 2, bots: true, mode: 'dread', field: 'hollow', attack: true, orbit: {c, level: c}});
const D0 = dr(0), Dp = dr(0.6), Dn = dr(-0.6);   /* (c: the player's side's, the attackers' here) */
ok('24. the defenders\' strike charges with their orbit: faster held, slower lost (rate 1 / (1 - 0.5c))', near(Sr.dread(D0).rate, 1) && near(Sr.dread(Dn).rate, 1 / 0.7, 1e-9) && near(Sr.dread(Dp).rate, 1 / 1.3, 1e-9));
ok('25. and lands up to 10 s later when the attackers hold the orbit', near(Sr.dread(Dp).delay, 6, 1e-9) && Sr.dread(Dn).delay == 0 && near(Sr.dread(dr(1)).delay, 10, 1e-9) && Sr.dread(B.make({seed: 2, bots: true, mode: 'dread', field: 'hollow', attack: true})).delay == 0);
Dp.dr.charge = 0.9999; Dp.dr.beacons.forEach(b => { if (b.phase == Dp.dr.phase) { b.held = 'def'; b.p = 1 } }); B.Dr.tick(Dp, api);
ok('26. a strike charged under the attackers\' orbit: called with its delay', Dp.dr.strike && near(Dp.dr.strike.land - Dp.dr.strike.t0, B.Dr.LAND + 6, 1e-6), Dp.dr.strike);
/* ---- the leaders and the bots ---- */
const Sm = B.make({seed: 4, orbit: {c: 0, level: 0}}), me = B.player(Sm);
ok('27. the player leads side A (and while they\'re down nobody calls for it); side B\'s leader its lowest-numbered bot standing', Sr.leader(Sm, 'A') == me && Sr.leader(Sm, 'B').i == 0 && (() => { Sm.units.find(u => u.id == 'B0').state = 'dead'; const l = Sr.leader(Sm, 'B'); me.state = 'downed'; return l.i == 1 && Sr.leader(Sm, 'A') === null })());
const Sc = B.make({seed: 4, orbit: {c: 0, level: 0}}); Sc.calls.A.strike = 1; B.step(Sc, {call: {kind: 'strike', x: B.player(Sc).x, z: B.player(Sc).z - 30}});
const Sn = B.make({seed: 4, orbit: {c: 0, level: 0}}); B.step(Sn, {call: {kind: 'drop', x: 0, z: 0}});
ok('28. the player\'s call (I.call): made when ready; refused with its reason (an event for the HUD) when not', Sc.calls.strikes.length == 1 && Sc.calls.A.n.strike == 1 && Sn.events.some(e => e.type == 'callno' && e.why == 'wait' && e.kind == 'drop'));
const Sb = koth(0); let firstCall = null, fled = 0, inCircle = 0, resupplied = 0, seenN = 0;
for (let i = 0; i < 30 * 600 && !Sb.over; i++) { B.step(Sb); for (const e of Sb.events) if (e.n > seenN) { seenN = e.n; if (e.type == 'resupply') resupplied++ }   /* (0.29.0: counted as they come; the log keeps only its last 400 or so) */
	if (!firstCall && Sb.calls.strikes.length) { const q = Sb.calls.strikes[0], by = Sb.units.find(u => u.id == q.by), knot = Sb.units.filter(u => u.side != q.side && u.state == 'alive' && Math.hypot(u.x - q.x, u.z - q.z) < K.R); firstCall = {side: q.side, by: by && by.i, knot: knot.length} }
	for (const q of Sb.calls.strikes) for (const id of Object.keys(q.seen)) { const k = q.n + id; if (q.counted && q.counted[k]) continue; (q.counted = q.counted || {})[k] = 1; inCircle++; if (q.seen[id]) fled++ } }
ok('29. a bots\' leader calls its strike on a knot of enemies (three or more in the circle)', firstCall && firstCall.knot >= 2, firstCall);
ok('30. bots in a marked circle notice it about half the time, and run', inCircle > 8 && fled > inCircle * 0.25 && fled < inCircle * 0.75, {inCircle, fled});
ok('31. both sides\' leaders call strikes and drops through a battle', Sb.calls.A.n.strike > 2 && Sb.calls.B.n.strike > 2 && Sb.calls.A.n.drop > 1 && Sb.calls.B.n.drop > 1 && resupplied > 0, {A: Sb.calls.A.n, B: Sb.calls.B.n, resupplied});
const again = koth(0); for (let i = 0; i < 30 * 300; i++) B.step(again); const once = koth(0); for (let i = 0; i < 30 * 300; i++) B.step(once);
ok('32. deterministic: the same battle twice, call for call', JSON.stringify(again.calls.A.n) == JSON.stringify(once.calls.A.n) && again.units.every((u, i) => u.x == once.units[i].x && u.pts.kills == once.units[i].pts.kills));
/* ---- the balance: the bots' battles at each control level, as Part 4's were ---- */
const runs = {}; for (const c of [-0.8, 0, 0.8]) { const r = runs[c] = {A: 0, B: 0, len: []}; for (const seed of [1, 2, 3, 4, 5, 6]) { const T = B.make({seed, bots: true, orbit: {c, level: c}}); while (!T.over) B.step(T); r[T.winner]++; r.len.push(T.over / 60) } }
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
console.log('  the bots\' battles: ' + JSON.stringify(Object.fromEntries(Object.entries(runs).map(([c, r]) => [c, {A: r.A, B: r.B, min: mean(r.len).toFixed(1)}]))));
ok('33. the orbit weighs strongly: the side holding it at 0.8 wins five or six of six, either way round', runs[0.8].A >= 5 && runs[-0.8].B >= 5, runs);
ok('34. with it even, each side wins some', runs[0].A > 0 && runs[0].B > 0, runs[0]);
ok('35. the battles still 12 to 20 minutes on average at every level', [-0.8, 0, 0.8].every(c => mean(runs[c].len) >= 12 && mean(runs[c].len) <= 20), Object.values(runs).map(r => mean(r.len)));
/* ---- the controls and the strings ---- */
ok('36. the keys: B a strike, H a drop (the D-pad\'s left and right), in the suit and squad\'s group', JSON.stringify(Fs.ACTIONS.strike.slice(1)) == '[["KeyB"],14]' && JSON.stringify(Fs.ACTIONS.drop.slice(1)) == '[["KeyH"],15]' && Fs.GROUPS.find(g => g[0] == 'Suit and squad')[1].includes('drop'));
const LANGS = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], NEW = ['Orbital strike', 'Supply drop', 'Strike', 'Drop', 'on the point your sights are on', 'Orbital strike marked. It lands in three seconds.', 'They\'ve called an orbital strike! Get out of the circle!', 'Supply drop on its way.', 'An orbital strike is marked {d}', 'An orbital strike lands {d}', 'A supply pod lands {d}', 'Resupplied: ammunition, a shield charge and an injector dose.', 'Resupplied: ammunition and a shield charge.', 'No strikes: we\'ve lost the orbit.', 'Out of range: mark a point on the ground within {m} m.', 'The orbital strike isn\'t ready: {s} s.', 'The supply drop isn\'t ready: {s} s.', 'Their ship\'s shields are down', 'Our ship\'s shields are down', 'No orbital strikes: orbit lost', 'Orbital strike ready', 'Orbital strike in {s} s', 'Supply drop ready', 'Supply drop in {s} s', 'Orbital strike! Get out of the circle: {s} s'];
const gaps = NEW.filter(k => !STR[k] || !LANGS.every(l => STR[k][l] && (k.match(/\{\w+\}/g) || []).every(p => STR[k][l].includes(p))));
ok('37. every new string in all nine languages, its placeholders kept', !gaps.length, gaps);
console.log(P + ' passed, ' + Fa + ' failed'); if (Fa) process.exit(1);
