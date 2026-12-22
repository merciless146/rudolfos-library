/* Rifthelm: Flashpoint's new weapons, without a browser (docs/plan-flashpoint.md Part 3c, item 14), a part at a time:
   (0.27.0) the burst rifle (three rounds a pull, the next pull waiting for the burst and the rate) and the magnum revolver
   (five heavy rounds, a speedloader that loses nothing); how bots fire them; their models, makers, market and words.
   (0.28.0) the lever-action shotgun: a shell's eight pellets and their fall-off, the lever between shots, loading a shell at a
   time (stopped by a pull, a sprint or a swap), the bot that carries it in the halls.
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

/* ================= (0.28.0) the lever-action shotgun: Part 3c items 4, 7 and 8 ================= */
const LV = A.lever;
ok('27. the lever-action shotgun: a primary of the gatling family; six shells, 30 more; 0.75 s between shots (the lever); eight pellets of 11, in a cone of 4.5 degrees (2.5 aimed), reaching 40 m', LV.mount == 'medium' && LV.fam == 'gatling' && !LV.auto && LV.rate == 0.75 && LV.mag == 6 && LV.reserve == 30 && LV.pellets.n == 8 && LV.dmg == 11 && LV.hip == 4.5 && LV.ads == 2.5 && LV.range == 40 && LV.slug && LV.speed == 300);
ok('28. a pellet\'s damage: whole to 12 m, a quarter from 32 m, evenly between', Ar.pelletShare('lever', 5) == 1 && Ar.pelletShare('lever', 12) == 1 && near(Ar.pelletShare('lever', 22), 0.625) && Ar.pelletShare('lever', 32) == 0.25 && Ar.pelletShare('lever', 39) == 0.25 && Ar.pelletShare('carbine', 30) == 1);
ok('29. loaded through the breech: the action opened in 0.3 s, then 0.5 s a shell; iron sights (a ghost ring), and it takes a reflex and no more', LV.load.open == 0.3 && LV.load.each == 0.5 && Ar.own('lever') == 'iron' && LV.ghost && Ar.takes('lever').join() == 'iron,reflex');
{ /* a shell */
	const d = duel('lever'), s0 = d.S.stats.shots; d.run(0.04, {fire: true});
	const one = shots(d).length, pel = d.S.slugs.filter(q => q.w == 'lever').length, sids = new Set(d.S.slugs.map(q => q.sid)).size, dirs = d.S.slugs.map(q => { const l = Math.hypot(q.vx, q.vy, q.vz); return Math.acos(Math.min(1, -q.vz / l)) * 180 / Math.PI });
	ok('30. a pull fires one shell: one shot, eight pellets in the air, each on a line of its own inside the cone, one round gone', one == 1 && pel == 8 && sids == 1 && d.S.stats.shots == s0 + 1 && d.me.ammo.lever.mag == 5 && Math.max(...dirs) <= 4.5 * 1.6 && new Set(dirs.map(x => x.toFixed(3))).size >= 7, {one, pel, sids, mag: d.me.ammo.lever.mag, dirs: dirs.map(x => +x.toFixed(2))});
	d.run(0.5, {fire: true}); d.run(0.1, {}); d.run(0.1, {fire: true}); const early = shots(d).length; d.run(0.1, {}); d.run(0.06, {fire: true});
	ok('31. the lever is worked before the next: held, it fires no more; a new pull 0.6 s on does nothing, one after 0.75 s fires', early == 1 && shots(d).length == 2 && near(shots(d)[1].t - shots(d)[0].t, 0.75, 0.2), {early, n: shots(d).length, gap: shots(d).length > 1 ? shots(d)[1].t - shots(d)[0].t : null});
}
{ /* what a shell does */
	const hitsOn = dz => { const d = duel('lever'), aim = target(d, 5000, 0, dz), n0 = d.S.events.length; d.run(0.04, Object.assign({fire: true}, aim)); d.run(0.6, aim); return {loss: 5000 - d.foe.hp, hit: d.S.events.filter(e => e.type == 'hit' && e.by == d.me.id).length} };
	const c = hitsOn(6), m = hitsOn(22), f = hitsOn(36), x = hitsOn(48);
	ok('32. at 6 m all eight land: 88, and a fifth more on armour (the gatling family); the hit told once for the shell', near(c.loss, 88 * 1.2, 0.01) && c.hit == 1, c);
	ok('33. further off each pellet does less: at 22 m five eighths, at 36 m a quarter; past 40 m they are spent', near(m.loss, 88 * 1.2 * 0.625, 4) && near(f.loss, 88 * 1.2 * 0.25, 2) && x.loss == 0 && x.hit == 0, {m, f, x});
	const d = duel('lever'), aim = target(d, 55, 40, 6); d.run(0.04, Object.assign({fire: true}, aim)); d.run(0.4, aim);
	ok('34. up close one shell takes a light suit\'s shield and most of its armour (40 and 55: 66 on the shield\'s side of the count, then armour)', d.foe.sh == 0 && d.foe.hp < 55 * 0.75 && d.foe.hp > 0, {sh: d.foe.sh, hp: d.foe.hp});
}
{ /* loading, a shell at a time */
	const d = duel('lever'), am = d.me.ammo.lever, ev = t => d.S.events.filter(e => e.type == t && e.id == d.me.id);
	am.mag = 2; const r0 = am.res; d.run(0.04, {reload: true}); const started = d.me.loading; d.run(0.7, {}); const at07 = am.mag; d.run(0.14, {}); const at08 = am.mag; d.run(0.5, {}); const at13 = am.mag; d.run(1.2, {});
	ok('35. loading: the first shell in 0.8 s after the press (the action, then the shell), one more each 0.5 s, until it is full; the reserve down by what went in', started && at07 == 2 && at08 == 3 && at13 == 4 && am.mag == 6 && am.res == r0 - 4 && ev('round').length == 4 && ev('loaded').length == 1 && !d.me.loading, {started, at07, at08, at13, mag: am.mag, res: am.res, rounds: ev('round').length});
	/* a pull of the trigger stops it after the shell in hand, and fires */
	const e = duel('lever'), bm = e.me.ammo.lever; bm.mag = 1; e.run(0.04, {reload: true}); e.run(1.0, {}); const before = bm.mag; e.run(0.04, {fire: true}); e.run(0.36, {}); const mid = bm.mag, firedYet = shots(e).length; e.run(0.5, {});
	ok('36. a pull while loading: the shell in hand still goes in, no more after it, and the shot follows once the action has shut', before == 2 && mid == 3 && firedYet == 0 && shots(e).length == 1 && bm.mag == 2 && !e.me.loading, {before, mid, firedYet, n: shots(e).length, mag: bm.mag});
	/* a sprint or a swap stops it where it is */
	const f = duel('lever'), cm = f.me.ammo.lever; cm.mag = 1; f.run(0.04, {reload: true}); f.run(1.0, {}); f.run(0.1, {sprint: true, mz: 1}); const afterSprint = [cm.mag, f.me.loading]; f.run(1.5, {});
	const h = duel('lever'), dm = h.me.ammo.lever; dm.mag = 1; h.run(0.04, {reload: true}); h.run(1.0, {}); h.run(0.04, {swap: true}); const sw = [dm.mag, h.me.loading, h.me.weapon]; h.run(1.5, {});
	ok('37. a sprint stops the loading, and so does changing weapon: what is in stays in, and no more goes in', afterSprint[0] == 2 && !afterSprint[1] && cm.mag == 2 && sw[0] == 2 && !sw[1] && sw[2] != 'lever' && dm.mag == 2, {afterSprint, end: cm.mag, sw, end2: dm.mag});
	/* empty: a pull starts the loading; a held trigger does not; a reserve of one loads one */
	const j = duel('lever'), em = j.me.ammo.lever; em.mag = 1; j.run(0.04, {fire: true}); j.run(1.2, {fire: true}); const held = j.me.loading; j.run(0.1, {}); j.run(0.04, {fire: true}); const pulled = j.me.loading; em.res = 1; j.run(3, {});
	ok('38. empty: a held trigger loads nothing, a new pull starts the loading; with one shell left in reserve, one goes in and it stops', !held && pulled && em.mag == 1 && em.res == 0 && !j.me.loading, {held, pulled, mag: em.mag, res: em.res});
}
{ /* bots */
	ok('39. in the halls each side\'s fifth carries it, in the carbine\'s place; elsewhere the sides are as they were', B.TDM_ARMS[4] == 'lever' && B.TDM_ARMS.filter(x => x == 'lever').length == 1 && !B.BOT_ARMS.includes('lever') && !B.OLD_ARMS.includes('lever') && B.BOT_SUITS.lever && B.BOT_SUITS.lever.w.lever.mag == 6);
	const bot = (dz, o) => { const S = B.make({seed: 9, bots: true}), u = S.units.find(x => x.side == 'A' && x.i == 4), e = S.units.find(x => x.side == 'B'); u.suit = B.BOT_SUITS.lever; u.weapon = 'lever'; u.ammo = B.fullAmmo(u.suit);
		for (const v of S.units) if (v != u && v != e) { v.state = 'dead'; v.respawn = 1e9 } const log = []; let n = 0; e.suit = Object.assign({}, e.suit, {hp: 1e6, sh: 0}); e.hp = 1e6; e.sh = 0; let loss = 0;
		for (let k = 0; k < 30 * 16; k++) { u.x = 0; u.z = 30; e.x = 0; e.z = 30 - dz; for (const v of [u, e]) v.y = Fd.groundAt(v.x, v.z); e.vx = e.vz = 0; e.phase = 0; e.aim = null; e.aimAt = S.t + 9; e.cd = 9; e.sh = 0; e.hurtAt = S.t; u.goal = [u.x, u.z]; u.goalAt = S.t; u.aim = e; u.aimAt = S.t + 9; const h0 = e.hp; B.step(S); if (e.hp < h0) loss = Math.max(loss, h0 - e.hp); for (const v of S.events) if (v.n > n) { n = v.n; if (v.id == u.id && v.type == 'shot') log.push(S.t) } }
		return {log, loss} };
	const b8 = bot(8), b25 = bot(25), gp = b8.log.slice(1).map((x, i) => x - b8.log[i]);
	ok('40. a bot fires it at 20 m or less, never sooner than the lever allows; a shell that lands at 8 m is seven of its eight pellets (a bot\'s shell is one bolt); at 25 m it holds its fire', b8.log.length >= 3 && gp.every(g => g >= 0.75) && near(b8.loss, 7 * 11 * 1.2, 0.5) && b25.log.length == 0, {n: b8.log.length, gp: gp.map(g => +g.toFixed(2)), loss: b8.loss, far: b25.log.length});
}
ok('41. its model, with each sight it takes, its lever apart, to swing, and a pip for each of its six shells', okM(Mo.GUNS.lever.mesh) && okM(Mo.GUNS.lever.lev) && Mo.GUNS.lever.lvc.length == 3 && Ar.takes('lever').every(o => okM(Mo.gunWith('lever', o).mesh) && Mo.gunWith('lever', o).sy > 0.05) && Mo.GUNS.lever.mz == 0.66 && Mo.GUNS.lever.pips.length == 6);
ok('42. sold as the rest are: Standard issued, Advanced at the market, dearer; some corporations make it; in a fitting it takes a reflex and refuses the 2x optic', Gr.sold('lever') && Gr.price(Gr.ref('lever', 'adv', home)) > Gr.price(Gr.ref('lever')) && corps.some(x => x.makes.lever) && corps.some(x => !x.makes.lever)
	&& Gr.put(Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', Gr.ref('lever')), 'optic.medium', Gr.ref('reflex')).optics.medium.id == 'reflex' && Gr.derive(Gr.put(Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', Gr.ref('lever')), 'optic.medium', Gr.ref('optic'))).w.lever.sight == 'iron');
{ const w = [LV.name, LV.text], gp = w.filter(en => !FS[en] || langs.some(l => !FS[en][l])); ok('43. its name and line in Rudolf OS\'s nine languages', !gp.length, gp) }

/* ================= (0.28.0) weapons with no magazine: better tiers load faster, and hold no more ================= */
{ const fitOf = (id, tier) => Gr.derive(Gr.put(Gr.stockFit('medium-assault'), 'mount.' + A[id].mount, Gr.ref(id, tier, tier ? home : undefined))).w[id];
	const T4 = ['adv', 'pro', 'cb'], lv = T4.map(t => fitOf('lever', t)), mg = T4.map(t => fitOf('magnum', t)), bu = T4.map(t => fitOf('burst', t)), s0 = fitOf('lever'), m0 = fitOf('magnum');
	ok('44. the shotgun (a tube) and the revolver (a cylinder) are not magazine-fed; the rest are; their strengths name reload speed where the others name the magazine', !Ar.fed('lever') && !Ar.fed('magnum') && Ar.fed('burst') && Ar.fed('carbine') && Ar.fed('rockets') && A.lever.vary.join() == 'dmg,reload,spread' && A.magnum.vary.join() == 'dmg,reload,spread' && A.burst.vary.includes('mag'));
	ok('45. Advanced, Prototype and Contraband copies of them hold what a Standard one holds (6 and 30; 5 and 30), and load faster, each tier more than the last', lv.every(w => w.mag == 6 && w.reserve == 30) && mg.every(w => w.mag == 5 && w.reserve == 30) && s0.quick == 1 && m0.quick == 1 && lv[0].quick > 1.03 && lv[1].quick > lv[0].quick && lv[2].quick > lv[1].quick && mg[0].quick > 1.03 && mg[2].quick > mg[1].quick && lv[2].quick < 1.35,
		{lever: lv.map(w => [w.mag, +w.quick.toFixed(3)]), magnum: mg.map(w => [w.mag, +w.quick.toFixed(3)])});
	ok('46. a magazine-fed weapon is as it was: a better burst rifle holds more rounds, and loads no faster', bu[1].mag > 24 && bu[2].mag >= bu[1].mag && bu.every(w => w.quick == null), bu.map(w => [w.mag, w.quick]));
	/* in a battle: a Prototype shotgun's shells go in sooner; a Prototype revolver's speedloader is quicker */
	const timeTo = (id, tier, until) => { const f = Gr.put(Gr.stockFit('medium-assault'), 'mount.' + A[id].mount, Gr.ref(id, tier, tier ? home : undefined)), suit = Gr.derive(f), S = B.make({seed: 5, suit}), me = B.player(S); for (const u of S.units) if (u != me) { u.x = 90; u.z = 100; u.cd = 9 }
		me.weapon = id; me.cd = 0; const am = me.ammo[id]; am.mag = 1; B.step(S, {yaw: Math.PI, pitch: 0, reload: true}); const t0 = S.t; for (let i = 0; i < 300 && !until(me, am, suit); i++) { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goal = [u.x, u.z]; u.goalAt = S.t + 9; u.cd = 9 } B.step(S, {yaw: Math.PI, pitch: 0}) } return {t: S.t - t0, q: suit.w[id].quick} };
	const l0 = timeTo('lever', null, (me, am) => am.mag >= 2), l1 = timeTo('lever', 'pro', (me, am) => am.mag >= 2), f0 = timeTo('lever', null, (me, am) => am.mag >= 6), f1 = timeTo('lever', 'pro', (me, am) => am.mag >= 6), r0 = timeTo('magnum', null, (me, am) => am.mag >= 5), r1 = timeTo('magnum', 'pro', (me, am) => am.mag >= 5);
	ok('47. in a battle a Prototype shotgun\'s first shell goes in sooner (0.8 s by its quickness), and its tube fills sooner; a Prototype revolver\'s speedloader takes 2.2 s by its quickness', near(l0.t, 0.8, 0.04) && near(l1.t, 0.8 / l1.q, 0.05) && l1.t < l0.t && near(f0.t, 2.8, 0.05) && near(f1.t, 2.8 / f1.q, 0.08) && near(r0.t, 2.2, 0.04) && near(r1.t, 2.2 / r1.q, 0.05) && r1.t < r0.t,
		{l0, l1, f0, f1, r0, r1});
}
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
