/* Rifthelm: Flashpoint's new weapons, without a browser (docs/plan-flashpoint.md Part 3c, item 14), a part at a time:
   (0.27.0) the burst rifle (three rounds a pull, the next pull waiting for the burst and the rate) and the magnum revolver
   (five heavy rounds, a speedloader that loses nothing); how bots fire them; their models, makers, market and words.
     node tests/flashpoint_arms2_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const Ar = require(W + '/fp-arms.js'), B = require(W + '/fp-battle.js'), Gr = require(W + '/fp-gear.js'), Mk = require(W + '/fp-market.js'), Mo = require(W + '/fp-models.js'), Fd = require(W + '/fp-field.js'), F = require(W + '/../factions.js');
const I = require(W + '/../i18n.js'), FS = require(W + '/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const A = Ar.ARMS, near = (a, b, e) => Math.abs(a - b) <= (e == null ? 1e-6 : e);
/* the player armed with `id` and everyone else held far off (as flashpoint_weapons_t.js does) */
function duel(id, o) {
	o = o || {}; const f = Gr.put(Gr.stockFit(o.frame || 'medium-assault'), 'mount.' + A[id].mount, Gr.ref(id));
	const suit = Gr.derive(f), S = B.make({seed: 5, suit}), me = B.player(S), foe = S.units.find(u => u.side == 'B');
	for (const u of S.units) if (u != me) { u.x = u.side == 'A' ? 90 : -90; u.z = u.side == 'A' ? 100 : -100; u.y = Fd.groundAt(u.x, u.z) }
	const hold = () => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; u.vx = u.vz = 0 } };
	me.weapon = id; me.cd = 0;
	const run = (s, I) => { for (let i = 0, n = Math.round(s * 30); i < n; i++) { hold(); B.step(S, Object.assign({yaw: Math.PI, pitch: 0}, I)) } };
	run(0.1, {}); return {S, me, foe, run} }
const shots = d => d.S.events.filter(e => e.type == 'shot' && e.id == d.me.id);
/* a foe 15 m in front, standing, with a suit's numbers; fired at with nothing spread */
function target(d, hp, sh, dz) { const f = d.foe; f.x = d.me.x; f.z = d.me.z - (dz || 15); f.y = Fd.groundAt(f.x, f.z); f.phase = 0; f.hp = hp; f.sh = sh; f.suit = Object.assign({}, f.suit, {hp, sh}); f.hurtAt = d.S.t; d.me.suit.w[d.me.weapon].hip = 0;
	const ey = d.me.y + 1.6; return {shotYaw: Math.PI, shotPitch: Math.atan2(f.y + 1.0 - ey, dz || 15)} }

/* ---- the table ---- */
ok('1. the burst rifle: a primary of the driver family, three rounds a pull 0.07 s apart and 0.42 s after; 24 a magazine, 144 more, 2.3 s to reload; 17 a round', A.burst.mount == 'medium' && A.burst.fam == 'driver' && A.burst.burst.n == 3 && A.burst.burst.gap == 0.07 && A.burst.rate == 0.42 && A.burst.mag == 24 && A.burst.reserve == 144 && A.burst.reload == 2.3 && A.burst.dmg == 17 && A.burst.slug && A.burst.speed == 400 && A.burst.range == 230 && A.burst.sight == 'reflex', A.burst);
ok('2. the magnum revolver: a sidearm of the driver family, one round a pull 0.42 s apart, 48 a shot, five in the cylinder, 30 more, 2.2 s with the speedloader', A.magnum.mount == 'small' && A.magnum.fam == 'driver' && !A.magnum.auto && A.magnum.rate == 0.42 && A.magnum.dmg == 48 && A.magnum.mag == 5 && A.magnum.reserve == 30 && A.magnum.reload == 2.2 && A.magnum.dump && A.magnum.speed == 380 && A.magnum.range == 140 && A.magnum.sight == 'iron', A.magnum);
ok('3. their recoil: the burst rifle\'s 0.016 a round settling at 8, the magnum\'s 0.06 settling at 5; spread 1.9 from the hip and 0.35 aimed for the rifle', A.burst.kick == 0.016 && A.burst.settle == 8 && A.magnum.kick == 0.06 && A.magnum.settle == 5 && A.burst.hip == 1.9 && A.burst.ads == 0.35);
ok('4. sights: the rifle takes any optic; the magnum iron sights or a reflex', Ar.takes('burst').join() == 'iron,reflex,optic,scope' && Ar.takes('magnum').join() == 'iron,reflex' && Ar.own('magnum') == 'iron');

/* ---- the burst (Part 3c, item 6) ---- */
let d = duel('burst'); d.run(1 / 30, {fire: true}); d.run(1.5, {fire: true});
ok('5. one pull, three rounds: the trigger held doesn\'t fire again', shots(d).length == 3 && d.me.ammo.burst.mag == 21, {n: shots(d).length, mag: d.me.ammo.burst.mag});
d = duel('burst'); d.run(1 / 30, {fire: true}); d.run(1 / 30, {}); d.run(1 / 30, {fire: true}); d.run(1 / 30, {}); const mid = shots(d).length; d.run(1, {});
ok('6. a pull during the burst waits for the burst and the rate, then fires its own three', mid < 3 && shots(d).length == 6, {mid, n: shots(d).length});
d = duel('burst'); const ts = []; let n0 = 0; for (let i = 0; i < 300; i++) { d.run(1 / 30, {fire: i % 2 == 0}); if (shots(d).length > n0) { n0 = shots(d).length; ts.push(d.S.t) } }
const cyc = (ts[21] - ts[0]) / 7, dps = 51 / cyc;   /* (a magazine's eight bursts, before the reload) */
ok('7. pulled as fast as it will go: a burst every 0.56 s or so, about 91 a second against the carbine\'s 109', near(cyc, 0.56, 0.02) && dps < 12 / A.carbine.rate && near(dps, 91, 4), {cyc, dps, n: ts.length});
ok('8. within a burst the rounds 0.07 s apart (on the battle\'s 1/30 s steps: 0.067 or 0.1)', ts.slice(0, 3).every((t, i) => !i || (t - ts[i - 1] > 0.06 && t - ts[i - 1] < 0.11)) && ts[3] - ts[2] > 0.42 - 1 / 30 - 1e-9, ts.slice(0, 4));   /* (a step's remainder carried over) */
d = duel('burst'); d.run(1 / 30, {fire: true}); d.run(1 / 30, {swap: true}); d.run(1, {});
ok('9. a swap cuts a burst short', shots(d).length < 3 && d.me.weapon == 'pistol' && d.me.burst == 0, {n: shots(d).length, w: d.me.weapon});
d = duel('burst'); d.me.ammo.burst.mag = 2; d.run(1 / 30, {fire: true}); d.run(0.5, {}); const two = shots(d).length; d.run(1 / 30, {fire: true}); const rel = d.me.reload; d.run(2.4, {});
ok('10. two rounds left: the burst ends with the magazine; the next pull reloads, 2.3 s, to 24 (and fires nothing after)', two == 2 && near(rel, 2.3, 0.04) && d.me.ammo.burst.mag == 24 && d.me.ammo.burst.res == 120, {two, rel, am: d.me.ammo.burst});
const bursts = (hp, sh) => { const x = duel('burst'), I = target(x, hp, sh); let n = 0; for (; n < 8 && x.foe.state == 'alive'; n++) { x.run(1 / 30, Object.assign({fire: true}, I)); x.run(0.7, I) } return {n, st: x.foe.state, hit: x.S.events.filter(e => e.type == 'hit' && e.by == x.me.id).length} };
const L = bursts(55, 40), M = bursts(72, 38), H = bursts(125, 40);
ok('11. 51 a burst: two end a light suit, three a medium, four a heavy (15 m, every round on the body)', L.n == 2 && M.n == 3 && H.n == 4 && L.st != 'alive' && H.st != 'alive', {L, M, H});

/* ---- the magnum revolver ---- */
d = duel('magnum'); d.run(1 / 30, {fire: true}); d.run(1 / 30, {}); d.run(1 / 30, {fire: true}); d.run(1 / 30, {}); const m1 = shots(d).length; d.run(0.5, {}); d.run(1 / 30, {fire: true}); d.run(0.1, {});
ok('12. one round a pull, and none sooner than 0.42 s after the last', m1 == 1 && shots(d).length == 2 && d.me.ammo.magnum.mag == 3, {m1, n: shots(d).length});
const tot = d.me.ammo.magnum.mag + d.me.ammo.magnum.res; d.run(1 / 30, {reload: true}); const open = Object.assign({}, d.me.ammo.magnum); d.run(2.3, {});
ok('13. the speedloader: the cylinder emptied into the reserve, then filled whole; not a round lost', open.mag == 0 && open.res == tot && d.me.ammo.magnum.mag == 5 && d.me.ammo.magnum.mag + d.me.ammo.magnum.res == tot, {open, after: d.me.ammo.magnum, tot});
d = duel('magnum'); d.me.ammo.magnum.mag = 2; d.run(1 / 30, {reload: true}); d.run(0.5, {}); d.run(1 / 30, {pick: 'medium'}); d.run(1, {});
ok('14. a reload cut short by a swap keeps every round (in the reserve)', d.me.ammo.magnum.mag + d.me.ammo.magnum.res == 32 && d.me.weapon == 'carbine', d.me.ammo.magnum);
const mag = (hp, sh) => { const x = duel('magnum'), I = target(x, hp, sh); let n = 0; for (; n < 5 && x.foe.state == 'alive'; n++) { x.run(1 / 30, Object.assign({fire: true}, I)); x.run(0.6, I) } return {n, st: x.foe.state, how: x.foe.termHow} };
const body = mag(55, 40), hd = duel('magnum'); target(hd, 55, 40); B.API.hurt(hd.S, hd.foe, A.magnum.dmg * 2, hd.me.id, false, true, 'magnum');   /* (a head shot as a landing slug deals it: twice) */
ok('15. two body shots end a light suit; so does one to the head (96 against its 40 and 55)', body.n == 2 && body.st != 'alive' && hd.foe.state == 'dead' && hd.foe.termHow == 'head', {body, head: hd.foe.state});

/* ---- the bots ---- */
const K = B.make({seed: 2, bots: true}), b7 = K.units.filter(u => u.i == 7), b3 = K.units.filter(u => u.i == 3);
ok('16. king of the hill: the last of each side\'s eight carries the burst rifle; the marksman a magnum revolver as its sidearm', b7.every(u => u.weapon == 'burst' && u.suit.w.pistol) && b3.every(u => u.weapon == 'coil' && u.suit.w.magnum && !u.suit.w.pistol), b7.concat(b3).map(u => Object.keys(u.suit.w)));
const Dk = B.make({seed: 2, bots: true, mode: 'dread', field: 'hollow'});
ok('17. Dreadnought keeps 0.26\'s bots (its sides were weighed with them): no burst rifle, the marksman with a pistol', Dk.units.every(u => u.weapon != 'burst' && !u.suit.w.magnum), Dk.units.map(u => u.weapon));
/* one bot, one target in the open, everything else out of the way */
function botOn(id, dz, o) { const S = B.make({seed: 9, bots: true}), u = S.units.find(x => x.side == 'A' && x.i == (id == 'burst' ? 7 : 3)), e = S.units.find(x => x.side == 'B');
	for (const v of S.units) if (v != u && v != e) { v.state = 'dead'; v.respawn = 1e9 } u.x = 0; u.z = 30; e.x = 0; e.z = 30 - dz; for (const v of [u, e]) v.y = Fd.groundAt(v.x, v.z);
	const log = []; let n = 0; e.hp = e.sh = 1e6; e.suit = Object.assign({}, e.suit, {hp: 1e6, sh: 1e6});
	for (let k = 0; k < 30 * (o && o.s || 8); k++) { e.x = 0; e.z = 30 - dz; e.vx = e.vz = 0; e.aim = null; e.aimAt = S.t + 9; e.cd = 9; u.goal = [u.x, u.z]; u.goalAt = S.t; u.x = 0; u.z = 30; if (o && o.vis) S.vis = o.vis; u.aim = e; u.aimAt = S.t + 9; B.step(S); for (const v of S.events) if (v.n > n) { n = v.n; if (v.id == u.id && (v.type == 'shot' || v.type == 'swap')) log.push({t: S.t, type: v.type, w: v.w}) } }
	return {u, log, shots: log.filter(x => x.type == 'shot')} }
const bb = botOn('burst', 40), gaps = bb.shots.slice(1).map((x, i) => x.t - bb.shots[i].t);
ok('18. a bot fires the burst rifle in bursts: three rounds, then a wait of at least the rate', bb.shots.length >= 9 && bb.shots.every(x => x.w == 'burst') && gaps.every((g, i) => (i % 3 == 2) ? g > 0.42 : g < 0.12), gaps.map(g => g.toFixed(2)));
const bf = botOn('burst', 165, {vis: 400});
ok('19. and never past 160 m', bf.shots.length == 0, bf.shots.length);
const bc = botOn('magnum', 14), drawn = bc.log.find(x => x.type == 'swap'), ms = bc.shots.filter(x => x.w == 'magnum'), mg = ms.slice(1).map((x, i) => x.t - ms[i].t);
ok('20. the marksman draws the magnum for an enemy within 20 m and fires it a shot at a time (never sooner than its rate)', drawn && drawn.w == 'magnum' && ms.length >= 4 && mg.every(g => g >= 0.42) && bc.u.weapon == 'magnum', {drawn, n: ms.length, mg: mg.map(g => g.toFixed(2))});
const bm = botOn('magnum', 45);
ok('21. at 45 m it keeps to its coil marksman', bm.u.weapon == 'coil' && !bm.log.some(x => x.type == 'swap'), bm.log.slice(0, 3));
const T = B.make({seed: 4, bots: true}); while (T.t < 300 && !T.over) B.step(T); const fired = {}; for (const e of T.events) if (e.type == 'shot') fired[e.w] = (fired[e.w] || 0) + 1;
const kb = T.units.filter(u => u.i == 7).reduce((a, u) => a + u.pts.kills, 0);
ok('22. in a battle of bots both are fired, and the burst rifles take their share', fired.burst > 30 && fired.magnum > 0 && kb > 0, {fired, kb});

/* ---- what they look like, who makes them, what they cost, their words ---- */
const okM = m => m && m.p.length && m.p.length % 9 == 0 && m.n.length == m.p.length && m.c.length == m.p.length / 3 * 4 && m.p.concat(m.n, m.c).every(Number.isFinite);
ok('23. a model for each, with every sight it takes; the revolver\'s cylinder apart, to turn and swing out', ['burst', 'magnum'].every(id => okM(Mo.GUNS[id].mesh) && Ar.takes(id).every(o => okM(Mo.gunWith(id, o).mesh) && Mo.gunWith(id, o).sy > 0.05)) && okM(Mo.GUNS.magnum.cyl) && Mo.GUNS.magnum.cyc.length == 3 && Mo.GUNS.magnum.mz < 0.3 && !Mo.GUNS.burst.barrels);
const home = F.majors()[0].id, st = Mk.station(Mk.capital(home)), corps = Gr.makers().filter(x => x.kind == 'corp');
ok('24. sold as the rest are: Standard issued, Advanced at the market (the rifle dearer than the carbine, the magnum than the pistol); some corporations make each', Gr.sold('burst') && Gr.sold('magnum') && Gr.price(Gr.ref('burst', 'adv', home)) > Gr.price(Gr.ref('carbine', 'adv', home)) && Gr.price(Gr.ref('magnum', 'adv', home)) > Gr.price(Gr.ref('pistol', 'adv', home)) && Mk.quote(Gr.ref('burst', 'adv', home), 1, st, 1).su > 0 && corps.some(x => x.makes.burst) && corps.some(x => !x.makes.burst) && corps.some(x => x.makes.magnum), {b: Mk.quote(Gr.ref('burst', 'adv', home), 1, st, 1)});
const fit = Gr.put(Gr.put(Gr.stockFit('light-scout'), 'mount.medium', Gr.ref('burst', 'adv', home)), 'mount.small', Gr.ref('magnum')), dv = Gr.derive(fit);
ok('25. in a fitting: an Advanced burst rifle hits harder than a Standard one, and the magnum takes a reflex', dv.w.burst.dmg > 17 && dv.w.magnum.dmg == 48 && Gr.put(fit, 'optic.small', Gr.ref('reflex')).optics.small.id == 'reflex', dv.w);
const langs = I.LANGS.slice(1).map(l => l[0]), words = ['burst', 'magnum'].flatMap(id => [A[id].name, A[id].text]), gaps2 = words.filter(en => !FS[en] || langs.some(l => !FS[en][l]));
ok('26. their names and lines in Rudolf OS\'s nine languages', !gaps2.length, gaps2);
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
