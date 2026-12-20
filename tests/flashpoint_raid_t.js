/* Flashpoint 0.20.0 (docs/plan-flashpoint.md Part 2d item 1): security, a colony's port held against a raid. The port's field
   (the landing field, the stockpile, the two pads), the raiders in waves, the stockpile's loading, the battle's endings, the bots'
   battles at two raiders, and the words. */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www/flashpoint';
const B = require(W + '/fp-battle.js'), Ra = require(W + '/fp-raid.js'), Rd = require(W + '/fp-road.js'), STR = require(W + '/fp-strings.js');
const fs = require('fs');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const make = o => B.make(Object.assign({seed: 1, mode: 'raid', field: 'colonyport', raiders: 2}, o));
const run = (S, secs) => { for (let i = 0; i < secs * 30 && !S.over; i++) B.step(S) };
const evs = (S, type) => S.events.filter(e => e.type == type);
const live = S => S.units.filter(u => u.side == 'B' && !u.out && u.state == 'alive');

/* ---- the field ---- */
const F = Rd.field('colonyport');
ok('1. the colony\'s port is a raid field: no cannon, the stockpile\'s ring at its centre, the militia\'s and the raiders\' pads', F.RAID && !F.CANNON && F.RING == 12 && F.BASE.A.z > 80 && F.BASE.B.z < -80);
let clear = true; for (let a = 0; a < 6.28; a += 0.3) for (const r of [3, 6, 10]) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (r > 2 && F.topAt(x, z, 50) > F.groundAt(x, z) + 1.6) clear = false }
ok('2. the stockpile\'s ground open to fight on (only the crate and its containers on it)', clear);
ok('3. the pads clear', ['A', 'B'].every(k => { const b = F.BASE[k]; for (let dx = -8; dx <= 8; dx += 4) for (let dz = -4; dz <= 4; dz += 4) if (F.topAt(b.x + dx, b.z + dz, 50) > F.groundAt(b.x + dx, b.z + dz) + 1) return false; return true }));
ok('4. Harbourgate unchanged by it: its cannon, no raid', !Rd.field('harbour').RAID && !!Rd.field('harbour').CANNON);

/* ---- the start ---- */
const S0 = make({bots: false});
ok('5. a raid battle: three waves for two raiders (3, 5 and 8 of them), none landed yet, the stockpile the militia\'s', S0.mode == 'raid' && S0.raid.waves.join() == Ra.WAVES[2].join() && S0.raid.wave == 0 && S0.units.filter(u => u.side == 'B').every(u => u.out) && S0.ring.held == 'A');
ok('6. bigger raids have more waves', Ra.WAVES[3].length == 4 && Ra.WAVES[4].length == 5);
run(S0, 9);
ok('7. the first wave lands at the raiders\' pad, with its horn\'s event', S0.raid.wave == 1 && live(S0).length == 3 && live(S0).every(u => u.z < -60) && evs(S0, 'wave').length == 1 && evs(S0, 'wave')[0].wave == 1, {wave: S0.raid.wave, z: live(S0).map(u => Math.round(u.z))});
for (const u of live(S0)) { u.hp = 0; u.state = 'dead'; u.respawn = S0.t + 10 }
run(S0, 3);
ok('8. a fallen raider stays down; the next wave only after a pause', S0.raid.wave == 1 && live(S0).length == 0 && S0.raid.down == 3, {wave: S0.raid.wave, down: S0.raid.down});
run(S0, Ra.GAP + 4);
ok('9. the next wave lands: five', S0.raid.wave == 2 && live(S0).length == 5);

/* ---- the stockpile ---- */
const S1 = make({bots: false}); run(S1, 9); for (const u of S1.units) if (u.side == 'A') { u.state = 'dead'; u.respawn = 1e9; u.out = true }
const r1 = live(S1); for (const [i, u] of r1.entries()) { u.x = 3 + i; u.z = 3; u.y = S1.F.groundAt(u.x, u.z) }
const l0 = S1.raid.load; run(S1, 10);
const rate = (S1.raid.load - l0) / 10;
ok('10. raiders at the stockpile with no militia there take it and load it, faster with more of them', S1.ring.held == 'B' && Math.abs(rate - Ra.LOAD * (1 + Ra.MORE * (r1.length - 1))) < Ra.LOAD * 0.2, {held: S1.ring.held, rate, want: Ra.LOAD * (1 + Ra.MORE * 2)});
run(S1, 200);
ok('11. fully loaded, the raiders win: looted', S1.over && S1.winner == 'B' && S1.how == 'looted', {over: S1.over, how: S1.how});

/* ---- every raider down ---- */
const S2 = make({bots: false}); run(S2, 9); S2.raid.wave = S2.raid.waves.length; for (const u of live(S2)) { u.state = 'dead'; u.respawn = S2.t + 10 } run(S2, 1);
ok('12. the last wave down, the militia win: driven off', S2.over && S2.winner == 'A' && S2.how == 'driven');
const S3 = make({bots: false}); run(S3, 5); S3.t = S3.api.LIMIT; run(S3, 1);
ok('13. at the battle\'s limit the raiders give up', S3.over && S3.winner == 'A', {how: S3.how});

/* ---- the bots' battles ---- */
const res = [3, 2].map(seed => { const S = make({seed, bots: true, diff: 'pilot'}); run(S, 25 * 60); return {seed, over: Math.round(S.over), how: S.how, wave: S.raid.wave, down: S.raid.down} });
ok('14. two bots\' raids end within the limit, every wave landed, one each way (seeds 3 and 2: driven off, looted)', res[0].how == 'driven' && res[1].how == 'looted' && res.every(r => r.over > 120 && r.over < 600 && r.wave == 3), res);

/* ---- (0.21.0) a big raid: the team battle over the port's three points ---- */
const P0 = make({raiders: 3, bots: false}), rp = P0.raid;
ok('16. three or four raiders\' ships: a battle over three points, the landing control the raiders\', the stockpile and the warehouse the militia\'s; everyone on the field', rp.kind == 'points' && rp.pts.map(p => p.held).join() == 'B,A,A' && P0.units.every(u => !u.out) && rp.goal.A == Ra.GOAL[3].A && Ra.GOAL[4].B < Ra.GOAL[4].A);
ok('17. the field keeps the two other points clear', F.POINTS.length == 3 && F.POINTS.every(q => { for (let a = 0; a < 6.28; a += 0.5) for (const r of [2.5, 6, 9]) { const x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (F.topAt(x, z, 50) > F.groundAt(x, z) + 1.6) return false } return true }));
for (const u of P0.units) { u.state = 'dead'; u.respawn = 1e9; u.out = true }
const wh = rp.pts[2], rB = P0.units.filter(u => u.side == 'B').slice(0, 2); for (const u of rB) { u.bot = false; u.out = false; u.state = 'alive'; u.phase = 0; u.x = wh.x + 1; u.z = wh.z; u.y = P0.F.groundAt(u.x, u.z) }
run(P0, 5.5); const mid = wh.held; run(P0, 10);
ok('18. raiders alone at a point turn it theirs (neutral half way), and each point held scores for its side', mid == null && wh.held == 'B' && rp.score.B > 14 && rp.score.A > 10, {mid, held: wh.held, sc: rp.score});
const mA = P0.units.find(u => u.side == 'A'); mA.bot = false; mA.out = false; mA.state = 'alive'; mA.phase = 0; mA.x = wh.x - 1; mA.z = wh.z; mA.y = P0.F.groundAt(mA.x, mA.z); const p1 = wh.p; run(P0, 3);
ok('19. both sides at a point: contested, nobody turns it', wh.contested && wh.p == p1);
rp.score.B = rp.goal.B - 0.01; run(P0, 1);
ok('20. the raiders at their goal: the port stripped', P0.over && P0.winner == 'B' && P0.how == 'looted');
const P1 = make({raiders: 4, bots: false}); P1.raid.score.A = P1.raid.goal.A; run(P1, 0.2);
ok('21. the militia at theirs: driven off', P1.over && P1.winner == 'A' && P1.how == 'driven');
const pr = [1, 2].map(seed => { const S = make({seed, raiders: 3, bots: true}); run(S, 25 * 60); return {how: S.how, t: Math.round(S.over), A: Math.round(S.raid.score.A), B: Math.round(S.raid.score.B)} });
ok('22. bots\' big raids: close, about six minutes, one each way (seeds 1 and 2: stripped, driven off)', pr[0].how == 'looted' && pr[1].how == 'driven' && pr.every(r => r.t > 240 && r.t < 600 && Math.min(r.A, r.B) > 300), pr);

/* ---- the words ---- */
const src = ['fp-raid.js', 'fp-road.js', 'fp-hud.js', 'fp-game.js', 'flashpoint.js'].map(f => fs.readFileSync(W + '/' + f, 'utf8')).join('\n');
const need = ['The landing control', 'The warehouse', 'The port\'s three points', 'The raiders stripped the port.', 'Hold {s}\'s port against a big raid ({n} ships)', 'The colony\'s port', 'Wave {n} of {m}', 'Raiders left: {n}', 'Stockpile loaded: {p}%', 'The stockpile', 'Security · {c}', 'Hold {s}\'s port against a raid', 'The raid is driven off.', 'They\'ve got away with the stockpile.', 'A colony raided on its ground hires defenders for its port, paid from its treasury.'];
const L = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'];
ok('15. its words in all nine languages', need.every(k => STR[k] && L.every(l => STR[k][l])) && need.every(k => src.includes(k.replace(/'/g, '\\\'')) || src.includes(k)), need.filter(k => !STR[k] || !(src.includes(k.replace(/'/g, '\\\'')) || src.includes(k))));

console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
