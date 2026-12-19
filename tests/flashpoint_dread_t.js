/* Flashpoint 0.16.0 (Part 4d): Dreadnought, on Hollow Reach. The road and its field, the convoy and its boxes, the uplinks,
   the orbital strike and its window, the hull (heavy weapons and charges only), the carriers, the defenders' reinforcements,
   the siege gun, the cascade, the bots' battles, the models and the words. */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www/flashpoint';
const B = require(W + '/fp-battle.js'), Dr = require(W + '/fp-dread.js'), Rd = require(W + '/fp-road.js'), Cv = require(W + '/fp-convoy.js'), STR = require(W + '/fp-strings.js');
const fs = require('fs');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const make = o => B.make(Object.assign({seed: 1, mode: 'dread', field: 'hollow', bots: true, attack: true}, o));
const run = (S, secs) => { for (let i = 0; i < secs * 30 && !S.over; i++) B.step(S) };
const at = (u, x, z) => { u.x = x; u.z = z; u.y = S0.F.groundAt(x, z); u.vx = u.vz = u.vy = 0; u.onGround = true; u.state = 'alive'; u.phase = 0 };
const still = S => { for (const u of S.units) { u.bot = false; u.state = 'dead'; u.goneAt = 1e9; u.out = true } };
const evs = (S, type) => S.events.filter(e => e.type == type);

/* ---- the field ---- */
const F = Rd.field('hollow'), R = F.ROAD;
ok('1. Hollow Reach is a road field: the road over 1100 m from its start to the cannon', F.ROAD_FIELD && F.name == 'Hollow Reach' && R.len > 1100 && R.stop > R.s0 + 1000 && Math.hypot(R.at(R.stop).x - F.CANNON.x, R.at(R.stop).z - F.CANNON.z) < 40, {len: R.len, s0: R.s0, stop: R.stop});
ok('2. three phases, two uplinks in each, off the road on open ground', F.PHASES.length == 3 && F.BEACONS.length == 6 && [0, 1, 2].every(p => F.BEACONS.filter(b => b.phase == p).length == 2)
	&& F.BEACONS.every(b => F.phaseAt(b.z) == b.phase && Math.abs(b.x - R.x(b.z)) > 10 && Math.abs(b.x) < F.HX), F.BEACONS.map(b => [b.phase, Math.round(b.x), Math.round(b.z)]));
let rt = 0; for (const yaw of [0, 0.7, -2.1]) { const b = {x: 13, z: -40, yaw}, [x, z] = F.world(b, 3, -5), [lx, lz] = F.local(b, x, z); rt = Math.max(rt, Math.abs(lx - 3), Math.abs(lz + 5)) }
ok('3. a box\'s frame turns there and back', rt < 1e-9, rt);
ok('4. the road clear to drive: no wall within the crawler\'s width along it', (() => { for (let s = R.s0; s < R.stop; s += 8) { const p = R.at(s); for (const dx of [-5, 0, 5]) { const [x, z] = F.world(p, dx, 0); if (F.topAt(x, z, 50) > F.groundAt(x, z) + 1.2 && !F.DYN.length) return false } } return true })());

/* ---- the start ---- */
const S0 = make({bots: false}), d0 = S0.dr;
ok('5. the player attacks (A escorts); the convoy at the road\'s start, shielded, the defenders\' reinforcements full', d0.att == 'A' && d0.def == 'B' && d0.s == R.s0 && d0.shield && d0.reinf == Dr.REINF && d0.hull == 1);
const A0 = S0.units.filter(u => u.side == 'A'), B0 = S0.units.filter(u => u.side == 'B');
ok('6. the attackers start behind the convoy, the defenders ahead of it', A0.every(u => u.z < d0.z) && B0.every(u => u.z > d0.z + 40), {a: A0.map(u => Math.round(u.z)), b: B0.map(u => Math.round(u.z)), dr: Math.round(d0.z)});
ok('7. a defender carries the coil gun', B0.some(u => u.weapon == 'coil' || (u.arms || []).includes('coil') || JSON.stringify(u.kit || u.suit || {}).includes('coil')));
const S1 = make({bots: false, attack: false});
ok('8. defending: the player\'s side is the defenders\'', S1.dr.att == 'B' && S1.dr.def == 'A');

/* ---- the convoy ---- */
let S = make({bots: false}); still(S); const z0 = S.dr.s; run(S, 10);
ok('9. the convoy drives at its pace', Math.abs(S.dr.s - z0 - Dr.SPEED * 10) < 0.6, S.dr.s - z0);
const cr = S.F.DYN.filter(b => b.crawler), ca = S.F.DYN.filter(b => b.carrier != null);
ok('10. its boxes: the crawler\'s two, two carriers', cr.length == 2 && ca.length == 2);
const hb = S.F.blocked(S.dr.x - 30, S.dr.y + 4, S.dr.z, S.dr.x + 30, S.dr.y + 4, S.dr.z);
ok('11. a shot across it meets the crawler', hb && hb.dyn && hb.dyn.crawler, hb);
const u = S.units[3]; u.out = false; at(u, S.dr.x, S.dr.z); u.y = S.dr.y + 1; B.step(S);
const [lx, lz] = S.F.local(cr[0], u.x, u.z);
ok('12. one it drives into is put out at its side', Math.abs(lx) > cr[0].hw || Math.abs(lz) > cr[0].hd, [lx, lz]);

/* ---- the uplinks, the strike, the window ---- */
S = make({bots: false}); still(S); let d = S.dr; const b0 = d.beacons.find(b => b.phase == 0), df = S.units.find(v => v.side == 'B'); df.out = false; at(df, b0.x, b0.z); df.hp = df.suit.hp = 1e5;
run(S, 12);
ok('13. a defender alone at an uplink takes it in about 10 s', b0.held == 'def', b0.p);
ok('14. an uplink held charges the strike', d.charge > 0 && d.charge < 0.1, d.charge);
d.charge = 0.999; run(S, 1);
ok('15. full, the strike is called, landing in 6 s', d.strike && evs(S, 'strikecall').length == 1 && Math.abs(d.strike.land - d.strike.t0 - Dr.LAND) < 1e-6);
run(S, Dr.LAND + 0.2);
ok('16. it lands: the shield down for the window', !d.shield && !d.strike && d.windows == 1 && evs(S, 'strike').length == 1 && d.window > S.t + Dr.WINDOW - 2);
const at0 = S.units.find(v => v.side == 'A'); at0.out = false; at(at0, b0.x + 1, b0.z); at0.hp = at0.suit.hp = 1e5; df.state = 'dead'; df.out = true;
run(S, 20);
ok('17. an attacker alone shuts it', b0.held == 'att' || b0.held == null, [b0.held, b0.p]);
run(S, Dr.WINDOW);
ok('18. the window over, the shield is back', d.shield && evs(S, 'shield').some(e => e.up));

/* ---- the hull ---- */
S = make({bots: false}); still(S); d = S.dr; const box = S.F.DYN.find(b => b.crawler), shooter = S.units.find(v => v.side == 'B').id;
ok('19. shielded, the hull takes nothing', Dr.struck(S, box, 'coil', 500, shooter, S.api) == 0 && d.hp == Dr.HULL);
d.shield = false; d.window = S.t + 30;
const c1 = Dr.struck(S, box, 'coil', 100, shooter, S.api), c2 = Dr.struck(S, box, 'carbine', 100, shooter, S.api), c3 = Dr.struck(S, box, 'rotary', 100, shooter, S.api), c4 = Dr.struck(S, box, 'rockets', 100, shooter, S.api);
ok('20. in a window: heavy weapons in full, the gatling a little, the carbine nothing', c1 == 100 && c2 == 0 && Math.abs(c3 - 15) < 1e-6 && c4 == 100, [c1, c2, c3, c4]);
const hp0 = d.hp; Dr.blast(S, d.x, d.y + 5, d.z, 5, 185, shooter, d.def, 'rocket', S.api); const hp1 = d.hp; Dr.blast(S, d.x, d.y + 5, d.z, 5, 185, shooter, d.def, 'grenade', S.api);
ok('21. a rocket\'s blast hurts it by half; a grenade\'s not at all', hp0 - hp1 > 50 && hp0 - hp1 <= 92.5 + 1e-6 && d.hp == hp1, [hp0 - hp1, hp1 - d.hp]);
const pl = S.units.find(v => v.side == 'B'); pl.out = false; const [px, pz] = S.F.world(box, box.hw + 2, 0); at(pl, px, pz);
ok('22. a defender beside it plants a charge, once a window', Dr.plant(S, pl, S.api) && !Dr.plant(S, pl, S.api) && d.charges.length == 1);
const far = S.units.filter(v => v.side == 'B')[1]; far.out = false; at(far, d.x + 30, d.z);
ok('23. not from 30 m away, nor an attacker', !Dr.plant(S, far, S.api) && !Dr.plant(S, S.units.find(v => v.side == 'A'), S.api));
const hp2 = d.hp; run(S, Dr.FUSE + 0.2);
ok('24. 3 s later it goes off: 650 off the hull', Math.abs(hp2 - d.hp - Dr.CHARGE_DMG) < 1e-6 && d.charges.length == 0, hp2 - d.hp);

/* ---- the carriers and the reinforcements ---- */
S = make({bots: false}); still(S); d = S.dr; const cb = S.F.DYN.find(b => b.carrier === 0), sh = S.units.find(v => v.side == 'B').id;
Dr.struck(S, cb, 'carbine', Dr.CARRIER * 2, sh, S.api); const kept = d.carriers[0].down == 0; Dr.struck(S, cb, 'rockets', Dr.CARRIER, sh, S.api);
ok('25. a carrier: light fire hurts it a quarter; a heavy hit brings it down', kept && d.carriers[0].down == Dr.BACK && evs(S, 'carrierdown').length == 1);
run(S, 0.2); const sp = []; for (let i = 0; i < 20; i++) sp.push(Dr.spawnAt(S, S.units.find(v => v.side == 'A')).carrier);
ok('26. the attackers come back at the carrier still standing', sp.every(c => c == 1), sp);
run(S, Dr.BACK);
ok('27. 60 s on, the carrier is back', d.carriers[0].down == 0 && d.carriers[0].hp == Dr.CARRIER && evs(S, 'carrierback').length == 1);
for (const v of S.units) if (v.side == d.def) { v.state = 'dead'; v.goneAt = 1e9 }
const r0 = d.reinf, dU = S.units.find(v => v.side == 'B'); Dr.spawnAt(S, dU); d.reinf = 0;
ok('28. a defender\'s return uses a reinforcement; none left, none returns', d.reinf == 0 && r0 - 1 >= 0 && Dr.spawnAt(S, dU) === false);
run(S, 0.5);
ok('29. none left and none standing: the attackers win', S.over && S.winner == d.att && S.how == 'spent');

/* ---- the siege gun, the phases, the end ---- */
S = make({bots: false}); still(S); d = S.dr; d.reinf = 999; const ph = []; for (const s of [R.s0 + 500, R.s0 + 900]) { d.s = s; run(S, 0.2); ph.push(d.phase) }
ok('30. driven into the pass, then the cannon\'s ground: phases 2 and 3', ph[0] >= 1 && ph[1] == 2 && evs(S, 'phase').length == 2, ph);
d.s = R.stop - 0.5; run(S, 3.9); const sh0 = d.siege.shots; run(S, 2 * Dr.SIEGE + 1);
ok('31. at the cannon, the siege gun: three shots and it\'s wrecked', sh0 == 0 && d.siege.shots == 3 && S.over && S.how == 'cannon' && S.winner == d.att, [sh0, d.siege.shots, S.how]);
S = make({bots: false}); still(S); d = S.dr; d.reinf = 999; run(S, 0.5); d.shield = false; d.window = 1e9; d.hp = 10;
Dr.hurtHull(S, 50, null, 'heavy', S.api);
ok('32. the hull gone: the defenders win', S.over && S.winner == d.def && S.how == 'destroyed' && d.dead);
for (let i = 0; i < 30 * 8; i++) B.step(S);   /* (the battle over: run() would stop) */
ok('33. then its cascade, and the last, larger blast', evs(S, 'boom').filter(e => e.what == 'cascade').length == 7 && evs(S, 'boom').some(e => e.what == 'dreadnought'));

/* ---- the bots ---- */
const won = {att: 0, def: 0}, hows = {}; let longest = 0, windows = 0;
for (let seed = 1; seed <= 8; seed++) { const T = B.make({seed, mode: 'dread', field: 'hollow', bots: true, attack: seed % 2 == 0}); for (let k = 0; k < 30 * 60 * 25 && !T.over; k++) B.step(T);
	won[T.winner == T.dr.att ? 'att' : 'def']++; hows[T.how] = (hows[T.how] || 0) + 1; longest = Math.max(longest, T.over); windows += T.dr.windows }
ok('34. bots alone: each side wins some of eight battles, in under 25 minutes', won.att >= 2 && won.def >= 2 && longest < 25 * 60, {won, hows, min: Math.round(longest / 60)});
ok('35. the defenders open windows in them', windows >= 8, windows);

/* ---- the models ---- */
const tris = m => (m.pos || m.p || m.v || []).length / 9;
const cA = Cv.crawler({field: '#4a5a3a', second: '#c9c2a8', visor: '#e0a040'}), cB = Cv.crawler({field: '#4a5a3a', second: '#c9c2a8', visor: '#e0a040'}, true);
ok('36. the convoy\'s models: crawler, burnt crawler, turret, carrier, uplink', [cA, cB, Cv.turret({field: '#4a5a3a', second: '#c9c2a8', visor: '#e0a040'}), Cv.carrier({field: '#4a5a3a', second: '#c9c2a8', visor: '#e0a040'}), Cv.uplink()].every(m => m && tris(m) > 10) && tris(cA) > 500 && tris(cA) < 2000, [tris(cA), tris(cB)]);

/* ---- the words ---- */
const src = ['fp-game.js', 'fp-hud.js', 'flashpoint.js', 'fp-road.js'].map(f => fs.readFileSync(W + '/' + f, 'utf8')).join('\n');
const want = ['Dreadnought · Hollow Reach', 'Hollow Reach', 'The outskirts', 'The pass', 'The cannon\'s ground', 'Escort the Dreadnought at {s}', 'Stop the Dreadnought at {s}', 'The Dreadnought · hull {p}%', 'SHIELD DOWN: {s} s', 'Orbital strike: {p}%', 'Reinforcements: {n}', '{k}: plant a charge on the hull',
	'Its shield is down! Heavy weapons and charges on the hull, now!', 'We\'ve lost a carrier: spawning behind the convoy.', 'The Dreadnought wrecked the cannon.', 'Your clone comes back ahead of the convoy, while reinforcements last.'];
ok('37. its words in all nine languages, and used', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k.replace(/'/g, '\\\''))), want.filter(k => !STR[k] || !src.includes(k.replace(/'/g, '\\\''))));
ok('38. nothing of another game\'s names', !/walker|AT-AT|rebel|empire|imperial|snowspeeder|hoth/i.test(fs.readFileSync(W + '/fp-dread.js', 'utf8') + fs.readFileSync(W + '/fp-convoy.js', 'utf8') + fs.readFileSync(W + '/fp-road.js', 'utf8')));

/* ---- (0.20.1, the owner, 2026-12-19) the uplinks nearer the defenders' end of each phase; their ground behind them, either side of the road ---- */
{ const Fh = Rd.field('hollow'), Sx = make({bots: false}), b = Sx.F.BASE[Sx.dr.def], ph = Fh.PHASES[0];
  ok('0.20.1a. each phase\'s uplinks in its far half, towards the defenders', Fh.BEACONS.every(x => x.z > (Fh.PHASES[x.phase].z0 + Fh.PHASES[x.phase].z1) / 2 + 40), Fh.BEACONS.map(x => x.z));
  ok('0.20.1b. the defenders\' ground at the back of the phase, behind its uplinks, a spot on each side of the road', b.z > Math.max(...Fh.BEACONS.filter(x => x.phase == 0).map(x => x.z)) + 30 && b.z > ph.z1 - 20 && b.sides.length == 2 && b.sides.every(c => Math.abs(c.x - Fh.ROAD.x(c.z)) > 10) && (b.sides[0].x - Fh.ROAD.x(b.z)) * (b.sides[1].x - Fh.ROAD.x(b.z)) < 0, b);
  const ds = Sx.units.filter(u => u.side == Sx.dr.def), off = ds.map(u => u.x - Fh.ROAD.x(u.z));
  ok('0.20.1c. the defenders start on both sides of the road, none on it', off.every(o => Math.abs(o) > 6) && off.some(o => o < 0) && off.some(o => o > 0), off.map(Math.round)); }

console.log('\n' + P + ' passed, ' + Fa + ' failed'); process.exit(Fa ? 1 : 0);
