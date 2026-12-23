/* Rifthelm: Flashpoint's new weapons, without a browser (docs/plan-flashpoint.md Part 3c, item 14), a part at a time:
   (0.27.0) the burst rifle (three rounds a pull, the next pull waiting for the burst and the rate) and the magnum revolver
   (five heavy rounds, a speedloader that loses nothing); how bots fire them; their models, makers, market and words.
   (0.28.0) the lever-action shotgun: a shell's eight pellets and their fall-off, the lever between shots, loading a shell at a
   time (stopped by a pull, a sprint or a swap), the bot that carries it in the halls.
   (0.29.0) the rotary grenade launcher: grenades in an arc with the world's gravity, bouncing until they arm at 6 m and bursting on
   their fuse if they never do, then on whatever they strike; the blast and cover; the ladder; loading a round at a time; its bots.
   (0.30.0) the neutron lancer: a beam none of a shield holds, through four bodies at 85% each and stopped by a wall; through Riftborn
   shells and plates; one hit for a heavy suit and not for a swellback; 4 s to load the next; not sprinting or off the ground; its bots.
   (0.32.0, Part 3d item 18) the Retro Carbine: its two ways of firing and their key, the two reloads, the rolling recoil, the riding sight's
   cost and an optic's freedom from it, each tier's rounds (28, 30, 56, 84) and reloads, the bots' choice, its model and its cycle.
   (0.34.0, Part 3d item 14) the armoury's cutaway: the blueprint's section running the mid-stroke cycle, its steps and its words.
     node tests/flashpoint_arms2_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const Bw = require(W + '/fp-bulwark.js'), Ar = require(W + '/fp-arms.js'), B = require(W + '/fp-battle.js'), Gr = require(W + '/fp-gear.js'), Mk = require(W + '/fp-market.js'), Mo = require(W + '/fp-models.js'), Fd = require(W + '/fp-field.js'), F = require(W + '/../factions.js');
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
/* (0.29.0: every shot of the battle counted as it is fired; the log keeps only its last 400 or so) */
const T = B.make({seed: 4, bots: true}), fired = {}; let seen = 0; while (T.t < 300 && !T.over) { B.step(T); for (const e of T.events) if (e.n > seen) { seen = e.n; if (e.type == 'shot') fired[e.w] = (fired[e.w] || 0) + 1 } }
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
/* ================= (0.29.0) the rotary grenade launcher: Part 3c items 2, 7 and 9 ================= */
const GL = A.launcher;
ok('48. the rotary grenade launcher: a primary of the missile family, its six rounds in a drum (no magazine: better tiers load faster); 18 more; a grenade a pull, 0.6 s apart; 85 in a 3.5 m blast; loaded through its gate, 0.55 s a round',
	GL.mount == 'medium' && GL.fam == 'missile' && GL.feed == 'cylinder' && !Ar.fed('launcher') && GL.vary.join() == 'dmg,reload,spread' && !GL.auto && GL.rate == 0.6 && GL.mag == 6 && GL.reserve == 18 && GL.dmg == 85 && GL.blast == 3.5 && GL.load.each == 0.55 && GL.load.open > 0 && GL.slug && GL.speed == 38 && GL.fall == 1 && GL.drag > 0 && GL.drag < 0.2 && GL.arm.d == 6 && GL.arm.fuse == 1.5, GL);
ok('49. its own sight, a ladder, and nothing else fits it', GL.sight == 'ladder' && Ar.own('launcher') == null && Ar.takes('launcher').length == 0 && Ar.base('launcher', 'scope').sight == 'ladder' && Ar.base('launcher').aim > 0);
{ const L = Ar.longest('launcher', 1.6), lad = Ar.ladderOf('launcher', 1.6), lands = lad.map(q => Ar.flight('launcher', q.a - Math.atan2(1.6, q.m), 1.6).d);
	ok('50. its arc: the world\'s whole gravity and a little drag, its longest throw about 120 m; the ladder\'s marks at 25, 50 and 75 m, each lower than the last, each landing where it says', near(L.d, 120, 6) && L.a > 0.6 && L.a < 0.8 && lad.map(q => q.m).join() == '25,50,75' && lad[0].a > 0 && lad[1].a > lad[0].a && lad[2].a > lad[1].a && lands.every((d, i) => near(d, lad[i].m, 0.3)) && Ar.aimFor('launcher', 130, 1.6) == null,
		{L, lad, lands});
	const lo = Ar.longest('launcher', 1.6, {g: 0.4}); ok('51. under a lighter gravity it throws further, and the marks sit higher', lo.d > L.d * 1.8 && Ar.ladderOf('launcher', 1.6, {g: 0.4})[1].a < lad[1].a, {lo}) }
{ /* a pull */
	const d = duel('launcher'); d.run(0.04, {fire: true}); const one = shots(d).length, gr = d.S.slugs.filter(q => q.w == 'launcher').length; d.run(0.4, {}); d.run(0.04, {fire: true}); const early = shots(d).length; d.run(0.2, {}); d.run(0.04, {fire: true});
	ok('52. a pull fires one grenade (one round gone); a pull 0.45 s later does nothing, one after 0.6 s fires', one == 1 && gr == 1 && early == 1 && shots(d).length == 2 && d.me.ammo.launcher.mag == 4, {one, gr, early, n: shots(d).length, mag: d.me.ammo.launcher.mag}) }
/* a grenade fired at foe standing dz m off on level ground (at their chest, or at their feet), held there; what it did */
function lob(dz, o) { o = o || {}; const d = duel('launcher'), f = d.foe; d.me.suit.w.launcher.hip = 0; f.x = d.me.x + (o.dx || 0); f.z = d.me.z - dz; f.y = Fd.groundAt(f.x, f.z); f.phase = 0; f.hp = o.hp || 5000; f.sh = o.sh || 0; f.suit = Object.assign({}, f.suit, {hp: f.hp, sh: f.sh});
	const eye = d.me.y + B.eyeH(d.me), aimZ = o.at != null ? o.at : dz, p = o.pitch != null ? o.pitch : Ar.aimFor('launcher', aimZ, eye - (o.feet ? Fd.groundAt(d.me.x, d.me.z - aimZ) : f.y + 1.0), d.S); const ev0 = d.S.events.length ? d.S.events[d.S.events.length - 1].n : 0, log = [];
	if (o.at3) { f.x = o.at3[0]; f.z = o.at3[1]; f.y = Fd.groundAt(f.x, f.z) }
	const hold = () => { f.x = o.at3 ? o.at3[0] : d.me.x + (o.dx || 0); f.z = o.at3 ? o.at3[1] : d.me.z - dz; f.vx = f.vz = 0; f.aim = null; f.cd = 9 };
	let n = ev0; for (let i = 0; i < (o.shots || 1); i++) { d.run(0.04, {fire: true, shotYaw: Math.PI, shotPitch: p}); for (let j = 0; j < 30 * 0.6; j++) { hold(); d.run(1 / 30, {}) } }
	for (let j = 0; j < 30 * (o.s || 3); j++) { hold(); d.run(1 / 30, {}) } for (const e of d.S.events) if (e.n > n) log.push(e);
	return {d, f, loss: (o.hp || 5000) + (o.sh || 0) - f.hp - f.sh, log, booms: log.filter(e => e.type == 'boom'), bounces: log.filter(e => e.type == 'bounce'), t0: (log.find(e => e.type == 'shot') || {}).t} }
{ const g = lob(3, {pitch: -0.55, dx: 30}), b = g.booms[0];
	ok('53. fired into the ground 3 m off, it hasn\'t armed: it bounces, and bursts 1.5 s after it was fired, not before', g.bounces.length >= 1 && g.booms.length == 1 && b && near(b.t - g.t0, 1.5, 0.05) && g.bounces[0].t - g.t0 < 0.3, {b: g.bounces.map(e => +(e.t - g.t0).toFixed(2)), booms: g.booms.map(e => +(e.t - g.t0).toFixed(2))});
	const h = lob(30); ok('54. armed (past 6 m), it bursts on what it strikes: a foe 30 m off struck takes all 85, no bounce', h.bounces.length == 0 && h.booms.length == 1 && h.booms[0].t - h.t0 < 1.2 && near(h.loss, 85, 0.5), {loss: h.loss, bounces: h.bounces.length, t: h.booms.map(e => e.t - h.t0)});
	/* where one fired at the ground 35 m off lands (the same every time: no spread), then a foe stood 1, 2.5 and 4 m to its side */
	const g0 = lob(35, {feet: true, dx: 40}), L0 = g0.booms[0], side = m => lob(35, {feet: true, at3: [L0.x + m, L0.z]}), a = side(1), b2 = side(2.5), c = side(4);
	ok('55. burst on the ground, it does less the further off: 1 m to the side of it most, 2.5 m less, from 4 m nothing', !!L0 && g0.bounces.length == 0 && a.loss > 50 && a.loss < 85 && b2.loss > 10 && b2.loss < a.loss - 10 && c.loss == 0, {at: L0 && [L0.x, L0.z], near: a.loss, mid: b2.loss, far: c.loss});
	const lt = lob(35, {feet: true, at3: [L0.x + 1, L0.z], hp: 55, sh: 40, shots: 1}), lt2 = lob(35, {feet: true, at3: [L0.x + 1, L0.z], hp: 55, sh: 40, shots: 2}), hv = lob(25, {hp: 125, sh: 40});
	ok('56. a light suit lives through one bursting beside its feet, and not two; a heavy suit lives through one striking it', lt.f.state == 'alive' && lt2.f.state != 'alive' && hv.f.state == 'alive' && hv.f.hp < 125, {one: [lt.f.state, lt.f.hp, lt.f.sh], two: lt2.f.state, heavy: [hv.f.state, hv.f.hp, hv.f.sh]}) }
/* a wall to stand behind: a box obstacle with a foe 1 m behind it and a clear 22 m to its front, as seen from the player's side */
const wallSpot = () => { for (const o of Fd.OBST) { if (o.r != null || o.kind == 'relay' || o.kind == 'plinth') continue; const c = Math.cos(o.ry || 0), s2 = Math.sin(o.ry || 0);
	for (const sg of [1, -1]) { const nx = s2 * sg, nz = c * sg, D = o.hd + 1.0, fx = o.x - nx * D, fz = o.z - nz * D, px = o.x + nx * (o.hd + 22), pz = o.z + nz * (o.hd + 22), fy = Fd.groundAt(fx, fz), py = Fd.groundAt(px, pz), top = Fd.topAt(o.x, o.z);
		if (top - Fd.groundAt(o.x, o.z) < 1.6 || top - Fd.groundAt(o.x, o.z) > 4 || Math.abs(fy - py) > 1.2 || Math.abs(fx) > 80 || Math.abs(fz) > 80) continue;
		if (Fd.blocked(px, py + 1.6, pz, fx, fy + 1.0, fz) && !Fd.blocked(px, py + 1.6, pz, o.x + nx * (o.hd + 0.6), Fd.groundAt(o.x + nx * (o.hd + 0.6), o.z + nz * (o.hd + 0.6)) + 1, o.z + nz * (o.hd + 0.6)) && !Fd.blocked(px, py + 1.6, pz, fx, fy + 5, fz) && !Fd.blocked(fx, fy + 5, fz, fx, fy + 0.4, fz)) return {o, fx, fz, px, pz, nx, nz} } } return null };
const WS = wallSpot();
ok('57. (the field has a wall to stand behind, for what follows)', !!WS, WS && {x: WS.o.x, z: WS.o.z});
if (WS) { const at = (fx, fz) => { const d = duel('launcher'), f = d.foe; d.me.suit.w.launcher.hip = 0; d.me.x = WS.px; d.me.z = WS.pz; d.me.y = Fd.groundAt(WS.px, WS.pz); f.x = fx; f.z = fz; f.y = Fd.groundAt(fx, fz); f.phase = 0; f.hp = 5000; f.sh = 0; f.suit = Object.assign({}, f.suit, {hp: 5000, sh: 0});
		const yaw = Math.atan2(WS.o.x - WS.px, WS.o.z - WS.pz), eye = d.me.y + B.eyeH(d.me), tgt = [WS.o.x + WS.nx * WS.o.hd, Fd.groundAt(WS.o.x + WS.nx * WS.o.hd, WS.o.z + WS.nz * WS.o.hd) + 0.8, WS.o.z + WS.nz * WS.o.hd], pitch = Ar.aimFor('launcher', Math.hypot(tgt[0] - d.me.x, tgt[2] - d.me.z), eye - tgt[1], d.S);
		for (let i = 0; i < 30 * 3; i++) { f.x = fx; f.z = fz; f.vx = f.vz = 0; f.aim = null; f.cd = 9; d.me.x = WS.px; d.me.z = WS.pz; B.step(d.S, Object.assign({yaw, pitch: 0, shotYaw: yaw, shotPitch: pitch}, i == 0 ? {fire: true} : {})) }
		return {loss: 5000 - f.hp, booms: d.S.events.filter(e => e.type == 'boom').map(e => [e.x, e.y, e.z])} };
	const behind = at(WS.fx, WS.fz), front = at(WS.o.x + WS.nx * (WS.o.hd + 1.0) + WS.nz * 1.5, WS.o.z + WS.nz * (WS.o.hd + 1.0) - WS.nx * 1.5), face = q => q.length == 1 && Math.abs((q[0][0] - WS.o.x) * WS.nx + (q[0][2] - WS.o.z) * WS.nz - WS.o.hd) < 0.6;
	ok('58. cover stops the blast: burst on the wall\'s face, it hurts a foe 1 m in front of it (1.5 m aside) and not one 1 m behind it', face(behind.booms) && face(front.booms) && behind.loss == 0 && front.loss > 20 && front.loss < 85, {behind, front}) }
{ /* loading, a round at a time */
	const d = duel('launcher'), am = d.me.ammo.launcher, ev = t => d.S.events.filter(e => e.type == t && e.id == d.me.id); am.mag = 2; const r0 = am.res;
	d.run(0.04, {reload: true}); d.run(0.7, {}); const at07 = am.mag; d.run(0.14, {}); const at085 = am.mag; d.run(0.55, {}); const at14 = am.mag; d.run(2, {});
	ok('59. loading: the gate opened, the first grenade in 0.8 s after the press, one more each 0.55 s (a click of the drum each, a round event) until all six are in; the reserve down by four', at07 == 2 && at085 == 3 && at14 == 4 && am.mag == 6 && am.res == r0 - 4 && ev('round').length == 4 && ev('loaded').length == 1 && !d.me.loading, {at07, at085, at14, mag: am.mag, res: am.res});
	const e = duel('launcher'), bm = e.me.ammo.launcher; bm.mag = 1; e.run(0.04, {reload: true}); e.run(0.9, {}); const before = bm.mag; e.run(0.04, {fire: true}); e.run(0.7, {}); const n1 = shots(e).length;
	const f = duel('launcher'), cm = f.me.ammo.launcher; cm.mag = 1; f.run(0.04, {reload: true}); f.run(0.9, {}); f.run(0.1, {sprint: true, mz: 1}); const sp = [cm.mag, f.me.loading]; f.run(1.5, {});
	ok('60. a pull while loading: the round in hand goes in and it fires; a sprint stops the loading where it is', before == 2 && n1 == 1 && bm.mag == 2 && !e.me.loading && sp[0] == 2 && !sp[1] && cm.mag == 2, {before, n1, mag: bm.mag, sp, after: cm.mag}) }
{ /* the tiers */
	const fitOf = tier => Gr.derive(Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', Gr.ref('launcher', tier, tier ? home : undefined))).w.launcher, T4 = ['adv', 'pro', 'cb'].map(fitOf), s0 = fitOf();
	ok('61. better copies hold six and 18 as a Standard one does, and load faster', T4.every(w => w.mag == 6 && w.reserve == 18) && s0.quick == 1 && T4[0].quick > 1.03 && T4[2].quick > T4[1].quick && T4[1].quick > T4[0].quick, T4.map(w => [w.mag, w.reserve, +w.quick.toFixed(3)])) }
{ /* bots */
	ok('62. in king of the hill each side\'s seventh carries it with a pulse pistol, in the carbine\'s place; the halls, Bulwark, Dreadnought and raids as they were', B.KOTH_ARMS[6] == 'launcher' && B.KOTH_ARMS.filter(x => x == 'launcher').length == 1 && B.KOTH_ARMS.every((x, i) => i == 6 || x == B.BOT_ARMS[i]) && !B.TDM_ARMS.includes('launcher') && !B.BOT_ARMS.includes('launcher') && !B.OLD_ARMS.includes('launcher') && B.BOT_SUITS.launcher.w.launcher.mag == 6 && !!B.BOT_SUITS.launcher.w.pistol
		&& (() => { const S = B.make({seed: 3, bots: true}); return S.units.filter(u => u.weapon == 'launcher').length == 2 && S.units.find(u => u.weapon == 'launcher').i == 6 })() && B.make({seed: 3, bots: true, mode: 'tdm', field: 'galleries'}).units.every(u => u.weapon != 'launcher'));
	/* a grenadier (A6) held at (0, 30) with enemies placed about the point `dz` m off, the rest out of the battle */
	const gren = (spots, o) => { o = o || {}; const S = B.make({seed: 9, bots: true}), u = S.units.find(x => x.side == 'A' && x.i == 6), foes = S.units.filter(x => x.side == 'B').slice(0, spots.length);
		for (const v of S.units) if (v != u && !foes.includes(v)) { v.state = 'dead'; v.respawn = 1e9 } for (const e of foes) { e.suit = Object.assign({}, e.suit, {hp: 1e6, sh: 0}); e.hp = 1e6; e.sh = 0 }
		const log = []; let n = 0, near0 = 1e9; const ux = o.ux != null ? o.ux : 30, uz = o.uz != null ? o.uz : 30;
		for (let k = 0; k < 30 * (o.s || 14); k++) { u.x = ux; u.z = uz; foes.forEach((e, i) => { e.x = spots[i][0]; e.z = spots[i][1]; e.y = Fd.groundAt(e.x, e.z); e.vx = e.vz = 0; e.phase = 0; e.aim = null; e.aimAt = S.t + 9; e.cd = 9; e.goal = [e.x, e.z]; e.goalAt = S.t + 9; e.hurtAt = S.t });
			u.y = Fd.groundAt(u.x, u.z); u.goal = [u.x, u.z]; u.goalAt = S.t; B.step(S); for (const v of S.events) if (v.n > n) { n = v.n; if (v.id == u.id && (v.type == 'shot' || v.type == 'swap')) log.push({t: S.t, type: v.type, w: v.w}) } }
		for (const q of S.slugs) if (q.from == u.id) near0 = Math.min(near0, q.d);
		return {u, log, gr: log.filter(x => x.type == 'shot' && x.w == 'launcher'), pis: log.filter(x => x.type == 'shot' && x.w == 'pistol'), hurt: foes.map(e => 1e6 - e.hp)} };
	const two = gren([[30, -10], [31.5, -11]]), lone = gren([[30, -10]]), close = gren([[30, 20], [31.5, 19]]);
	const gg = two.gr.slice(1).map((x, i) => x.t - two.gr[i].t);
	ok('63. a grenadier lobs at two together 40 m off (and hurts them), a grenade at a time, never sooner than 0.6 s', two.gr.length >= 4 && gg.every(g => g >= 0.6) && two.hurt.some(h => h > 0) && two.u.weapon == 'launcher', {n: two.gr.length, gg: gg.map(g => +g.toFixed(2)), hurt: two.hurt});
	ok('64. at one alone in the open it draws its pistol and fires that; at two within 15 m no grenade either (the pistol); never past 90 m', lone.gr.length == 0 && lone.pis.length >= 3 && lone.log.some(x => x.type == 'swap' && x.w == 'pistol') && close.gr.length == 0 && close.pis.length >= 3 && GL.bot.min == 15 && GL.bot.max == 90, {lone: [lone.gr.length, lone.pis.length], close: [close.gr.length, close.pis.length]});
	if (WS) { const cov = gren([[WS.fx, WS.fz]], {ux: WS.o.x + WS.nx * (WS.o.hd + 30), uz: WS.o.z + WS.nz * (WS.o.hd + 30)});
		ok('65. and at one behind cover (hidden from it, the air over them clear) it lobs grenades over', cov.gr.length >= 3 && cov.u.weapon == 'launcher', {n: cov.gr.length, pis: cov.pis.length}) } }
ok('66. its model: the frame, and apart the drum to turn, the gate to swing out and the ladder to flip up; a grenade in flight', okM(Mo.GUNS.launcher.mesh) && okM(Mo.GUNS.launcher.drum) && okM(Mo.GUNS.launcher.gate) && okM(Mo.GUNS.launcher.ladder) && Mo.GUNS.launcher.dc.length == 3 && Mo.GUNS.launcher.sy > 0.08 && Mo.GUNS.launcher.mz > 0.4 && okM(Mo.lgrenade()) && Mo.gunWith('launcher', 'scope') === Mo.GUNS.launcher);
ok('67. sold as the rest are: Standard issued, Advanced at the market, dearer; some corporations make it; in a fitting it refuses every optic', Gr.sold('launcher') && Gr.price(Gr.ref('launcher', 'adv', home)) > Gr.price(Gr.ref('launcher')) && corps.some(x => x.makes.launcher) && corps.some(x => !x.makes.launcher)
	&& Gr.derive(Gr.put(Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', Gr.ref('launcher')), 'optic.medium', Gr.ref('optic'))).w.launcher.sight == 'ladder');
{ const w = [GL.name, GL.text], gp = w.filter(en => !FS[en] || langs.some(l => !FS[en][l])); ok('68. its name and line in Rudolf OS\'s nine languages', !gp.length, gp) }

/* ================= (0.30.0) the neutron lancer: Part 3c items 5 and 10 ================= */
const NL = A.neutron, hv = {frame: 'heavy-assault'};
ok('69. the neutron lancer: a heavy weapon of a family of its own (none of it held by a shield); one round, five cells more, loaded again in 4 s (no magazine: better tiers load faster); 400 a hit; a beam out to 260 m that hangs 0.4 s; through four bodies at 85% each',
	NL.mount == 'large' && NL.fam == 'neutron' && Ar.FAM.neutron.through == 1 && Ar.FAM.neutron.sh == 1 && Ar.FAM.neutron.hp == 1 && NL.feed == 'single' && !Ar.fed('neutron') && NL.vary.join() == 'dmg,reload,spread' && NL.mag == 1 && NL.reserve == 5 && NL.reload == 4 && NL.dmg == 400 && !NL.slug && NL.range == 260 && NL.beam == 0.4 && NL.pierce.n == 4 && NL.pierce.keep == 0.85
	&& [0, 1, 2, 3, 4].map(i => Math.round(400 * Ar.pierceShare('neutron', i))).join() == '400,340,289,246,0' && Ar.pierceShare('carbine', 1) == 0);
ok('70. braced at the hip (no sight fits it), slowing its carrier to 0.85; a very heavy kick (0.14); never fired sprinting or off the ground; priced as the rocket tube (200)',
	NL.sight == 'brace' && Ar.takes('neutron').length == 0 && NL.carry == 0.85 && NL.kick == 0.14 && NL.still && NL.price == 200 && NL.price == A.rockets.price);
ok('71. heavy frames only: a medium frame has nowhere to put it (its fitting cleaned of it), a heavy frame takes it as its heavy weapon', Gr.clean(Gr.put(Gr.stockFit('medium-assault'), 'mount.large', Gr.ref('neutron'))).mounts.large == null && Gr.put(Gr.stockFit('heavy-assault'), 'mount.large', Gr.ref('neutron')).mounts.large.id == 'neutron');
/* bodies stood in a line in front of the player, `gaps` m apart from 12 m, each with hp and sh; one beam fired straight along it */
function lance(bodies, o) { o = o || {}; const d = duel('neutron', hv), foes = d.S.units.filter(u => u.side == 'B').slice(0, bodies.length); d.me.suit.w.neutron.hip = 0;
	foes.forEach((e, i) => { e.x = d.me.x + (bodies[i].dx || 0); e.z = d.me.z - (bodies[i].dz != null ? bodies[i].dz : 12 + i * 3); e.y = Fd.groundAt(e.x, e.z); e.phase = 0; e.hp = bodies[i].hp; e.sh = bodies[i].sh; e.suit = Object.assign({}, e.suit, {hp: bodies[i].hp, sh: bodies[i].sh}); e.hurtAt = d.S.t });
	const ey = d.me.y + B.eyeH(d.me); d.run(1 / 30, Object.assign({fire: true, shotYaw: Math.PI, shotPitch: Math.atan2(foes[0].y + 1.0 - ey, 12)}, o.I || {})); d.run(o.after || 0.1, {});
	return {d, foes, loss: foes.map((e, i) => Math.round(bodies[i].hp - e.hp)), sh: foes.map(e => e.sh), st: foes.map(e => e.state), hits: d.S.events.filter(e => e.type == 'hit' && e.by == d.me.id).length} }
{ const L5 = lance([0, 1, 2, 3, 4].map(() => ({hp: 2000, sh: 40})));
	ok('72. one beam through five in a line: 400, 340, 289 and 246 to the first four, nothing to the fifth; every shield left as it was; a hit told for each', L5.loss.join() == '400,340,289,246,0' && L5.sh.every(x => x == 40) && L5.hits == 4 && L5.d.S.trails.some(r => r.kind == 'neutron' && r.life == 0.4), L5);
	const H4 = lance([0, 1, 2, 3].map(() => ({hp: 125, sh: 40})));
	ok('73. four heavy suits in its line (125 and 40 each): all four down to the one beam', H4.st.every(x => x != 'alive'), H4.st);
	const N1 = lance([{hp: 1000, sh: 60}]), F1 = (() => { const d = duel('neutron', hv), e = d.foe; e.hp = 1000; e.sh = 60; e.suit = Object.assign({}, e.suit, {hp: 1000, sh: 60}); B.API.hurt(d.S, e, 400, d.me.id, false, false, 'carbine'); return 1000 - e.hp })();
	ok('74. a full shield holds none of it (400 off the armour, the shield at 60), where a pulse of 400 is mostly spent on the shield first', N1.loss[0] == 400 && N1.sh[0] == 60 && F1 < 400, {N1: [N1.loss, N1.sh], pulse: F1});
	const AL = (() => { const d = duel('neutron', hv), mate = d.S.units.find(u => u.side == 'A' && u != d.me), e = d.foe; d.me.suit.w.neutron.hip = 0; mate.x = d.me.x; mate.z = d.me.z - 8; mate.y = Fd.groundAt(mate.x, mate.z); const h0 = mate.hp;
		e.x = d.me.x; e.z = d.me.z - 14; e.y = Fd.groundAt(e.x, e.z); e.phase = 0; e.hp = 2000; e.sh = 0; e.suit = Object.assign({}, e.suit, {hp: 2000, sh: 0}); const ey = d.me.y + B.eyeH(d.me);
		d.run(1 / 30, {fire: true, shotYaw: Math.PI, shotPitch: Math.atan2(e.y + 1.0 - ey, 14)}); d.run(0.1, {}); return {mate: h0 - mate.hp, foe: 2000 - e.hp} })();
	ok('75. an ally in its line is passed through unhurt (friendly fire does nothing), and the enemy past them takes all 400', AL.mate == 0 && AL.foe == 400, AL) }
if (WS) { const d = duel('neutron', hv), f = d.foe, f2 = d.S.units.filter(u => u.side == 'B')[1]; d.me.suit.w.neutron.hip = 0; d.me.x = WS.px; d.me.z = WS.pz; d.me.y = Fd.groundAt(WS.px, WS.pz);
	const fr = [WS.o.x + WS.nx * (WS.o.hd + 3), WS.o.z + WS.nz * (WS.o.hd + 3)];
	for (const [e, p] of [[f, [WS.fx, WS.fz]], [f2, fr]]) { e.x = p[0]; e.z = p[1]; e.y = Fd.groundAt(e.x, e.z); e.phase = 0; e.hp = 2000; e.sh = 0; e.suit = Object.assign({}, e.suit, {hp: 2000, sh: 0}) }
	const eye = d.me.y + B.eyeH(d.me), yaw = Math.atan2(WS.fx - WS.px, WS.fz - WS.pz), pitch = Math.atan2(f.y + 1.0 - eye, Math.hypot(WS.fx - WS.px, WS.fz - WS.pz));
	for (let i = 0; i < 6; i++) { for (const [e, p] of [[f, [WS.fx, WS.fz]], [f2, fr]]) { e.x = p[0]; e.z = p[1]; e.vx = e.vz = 0; e.aim = null; e.cd = 9 } d.me.x = WS.px; d.me.z = WS.pz; B.step(d.S, Object.assign({yaw, pitch: 0, shotYaw: yaw, shotPitch: pitch}, i == 0 ? {fire: true} : {})) }
	const bm = d.S.events.find(e => e.type == 'beam' && e.id == d.me.id);
	ok('76. it stops at the first wall: the foe in front of the wall struck, the one 1 m behind it untouched, the beam ending at the wall\'s face', f2.hp < 2000 && f.hp == 2000 && bm && bm.bodies == 1 && Math.abs(bm.len - Math.hypot(WS.px - (WS.o.x + WS.nx * WS.o.hd), WS.pz - (WS.o.z + WS.nz * WS.o.hd))) < 1.2, {front: 2000 - f2.hp, behind: 2000 - f.hp, bm}) }
{ /* the Riftborn (Bulwark) */
	const S = B.make({seed: 1, mode: 'bulwark', field: 'corewatch', bots: false, squad: 1, quick: true, surge: false}), me = S.units[0]; for (let i = 0; i < 30; i++) B.step(S, {yaw: 0});
	const sp = k => { const u = Bw.spawnRift(S, k, S.api, {x: 4, z: 14, y: 0}); u.thinkAt = 1e9; u.pace = 0; u.yaw = Math.PI; u.phase = 0; return u };
	me.x = 4; me.z = 6; const ph = sp('plateholder'), ca = sp('carapace'), p0 = ca.plates;
	const thru = [Bw.taken(S, ph, 400, me.id, false, 'neutron', S.api), Bw.taken(S, ph, 20, me.id, false, 'carbine', S.api), Bw.taken(S, ca, 400, me.id, false, 'neutron', S.api), Bw.taken(S, ca, 400, me.id, false, 'carbine', S.api)];
	ok('77. through a Plateholder\'s shell from the front and a Carapace\'s plates, whole (a pulse is stopped or glances); the plates left as they were', thru[0] == 400 && thru[1] == 0 && thru[2] == 400 && thru[3] < 400 && ca.plates < p0 && (() => { const c2 = sp('carapace'), q = c2.plates; Bw.taken(S, c2, 400, me.id, false, 'neutron', S.api); return c2.plates == q })(), thru);
	const one = k => { const u = sp(k); S.api.hurt(S, u, 400, me.id, false, false, 'neutron'); return {k, st: u.state, left: Math.round(u.hp)} }, R6 = ['plateholder', 'lancer', 'sporecaster', 'swellback', 'harrow', 'carapace'].map(one);
	ok('78. one hit ends a Plateholder (170), a Lancer (140) and a Sporecaster (150); a Swellback (520), a Harrow and a Carapace take it as a heavy blow and live', R6.slice(0, 3).every(x => x.st != 'alive') && R6.slice(3).every(x => x.st == 'alive' && x.left > 0) && R6[3].left == 120, R6) }
{ const dr = require(W + '/fp-dread.js'); ok('79. against the Dreadnought\'s convoy it is a heavy weapon, as the coil and the rockets are', dr.heavy('neutron') && dr.heavy('rockets') && !dr.heavy('carbine')) }
{ /* firing and loading it */
	const d = duel('neutron', hv), am = d.me.ammo.neutron, r0 = am.res; d.run(0.04, {fire: true}); const one = shots(d).length, rel = d.me.reload, ck0 = B.coilK(d.me); d.run(2, {fire: true}); const mid = [B.coilK(d.me), shots(d).length]; d.run(2.1, {});
	const back = [am.mag, am.res, d.S.events.filter(e => e.type == 'coiled' && e.id == d.me.id).length, B.coilK(d.me)];
	ok('80. a pull fires it and it loads the next at once: 4 s, its coils charging (half way at 2 s), nothing fired meanwhile, then a round in and a cell gone', one == 1 && near(rel, 4, 0.04) && ck0 < 0.02 && near(mid[0], 0.5, 0.03) && mid[1] == 1 && back[0] == 1 && back[1] == r0 - 1 && back[2] == 1 && back[3] == 1, {one, rel, ck0, mid, back});
	const e = duel('neutron', hv); e.run(0.3, {sprint: true, mz: 1}); e.run(0.04, {sprint: true, mz: 1, fire: true}); const sp = [shots(e).length, e.me.unbraced, Math.hypot(e.me.vx, e.me.vz)]; e.run(0.3, {});
	e.run(0.04, {jump: true}); e.run(0.1, {}); const air = !e.me.onGround; e.run(0.04, {fire: true}); const inAir = shots(e).length; e.run(1.5, {}); e.run(0.04, {fire: true});
	ok('81. not while sprinting (the sprint goes on), nor in the air on its jets; feet on the ground, it fires', sp[0] == 0 && sp[1] && sp[2] > 4.2 && air && inAir == 0 && shots(e).length == 1, {sp, air, inAir, n: shots(e).length});
	const g = duel('neutron', hv); g.run(0.04, {fire: true}); g.run(1, {}); g.run(0.04, {pick: 'medium'}); g.run(1, {}); g.run(0.04, {pick: 'large'}); g.run(1.2, {}); const sw = [g.me.ammo.neutron.mag, g.me.reload]; g.run(0.04, {fire: true}); const rl = g.me.reload; g.run(4.1, {});
	ok('82. a swap away loses the charge (a round not yet in), and a pull with none in starts it again', sw[0] == 0 && sw[1] == 0 && near(rl, 4, 0.1) && g.me.ammo.neutron.mag == 1, {sw, rl, mag: g.me.ammo.neutron.mag});
	const fitOf = tier => Gr.derive(Gr.put(Gr.stockFit('heavy-assault'), 'mount.large', Gr.ref('neutron', tier, tier ? home : undefined))).w.neutron, T4 = ['adv', 'pro', 'cb'].map(fitOf), s0 = fitOf();
	ok('83. better copies hold one round as a Standard one does, and charge faster', T4.every(w => w.mag == 1) && s0.quick == 1 && T4[0].quick > 1.03 && T4[2].quick > T4[1].quick && T4[1].quick > T4[0].quick && (() => { const h = duel('neutron', hv); h.me.suit.w.neutron.quick = T4[2].quick; h.run(0.04, {fire: true}); return h.me.reload < 3.4 })(), T4.map(w => [w.mag, +w.quick.toFixed(3)])) }
{ /* bots */
	const K0 = B.make({seed: 3, bots: true, mode: 'tdm', field: 'galleries'}), L0 = K0.units.filter(u => u.i == B.LANCER);
	ok('84. in the halls (team deathmatch) the seventh of each side\'s eight (a carbine there) wears a heavy frame and carries the lancer beside its carbine (one bot in eight, the same on both sides); king of the hill, Bulwark and Dreadnought without it',
		B.LANCER == 6 && B.TDM_ARMS[6] == 'carbine' && L0.length == 2 && L0.every(u => u.suit.size == 'heavy' && u.suit.hp == 125 && u.suit.sh == 40 && u.suit.w.neutron && u.suit.w.carbine && u.weapon == 'carbine' && !u.medic) && K0.units.filter(u => u.suit.w.neutron).length == 2
		&& [B.make({seed: 3, bots: true}), B.make({seed: 2, bots: true, mode: 'dread', field: 'hollow'}), B.make({seed: 1, mode: 'bulwark', field: 'corewatch', bots: true, squad: 4, quick: true})].every(S => S.units.every(u => !u.suit.w.neutron)), L0.map(u => [u.suit.size, Object.keys(u.suit.w)]));
	/* a lancer bot (A6, in the halls' suit) on open ground, held at (30, 30) (clear of the plinth), enemies stood about the points given ([x, z,
	   health (100), size]), the rest out of the battle */
	const lb = (spots, o) => { o = o || {}; const S = B.make({seed: 9, bots: true}), u = S.units.find(x => x.side == 'A' && x.i == B.LANCER), foes = S.units.filter(x => x.side == 'B').slice(0, spots.length);
		u.suit = B.BOT_SUITS.lancer; u.ammo = B.fullAmmo(u.suit); u.hp = u.suit.hp; u.sh = u.suit.sh; u.weapon = 'carbine'; u.nload = 0;
		for (const v of S.units) if (v != u && !foes.includes(v)) { v.state = 'dead'; v.respawn = 1e9 } foes.forEach((e, i) => { const hp = spots[i][2] || 100; e.suit = Object.assign({}, e.suit, {hp, sh: 0}, spots[i][3] ? {size: spots[i][3]} : {}); e.hp = hp; e.sh = 0 });
		const log = []; let n = 0;
		for (let k = 0; k < 30 * (o.s || 12); k++) { u.x = 30; u.z = 30; foes.forEach((e, i) => { e.x = spots[i][0]; e.z = spots[i][1]; e.y = Fd.groundAt(e.x, e.z); e.vx = e.vz = 0; e.phase = 0; e.aim = null; e.aimAt = S.t + 9; e.cd = 9; e.goal = [e.x, e.z]; e.goalAt = S.t + 9; if (e.state == 'alive') e.hp = spots[i][2] || 100 });   /* (kept standing: its health as given, every step) */
			u.y = Fd.groundAt(u.x, u.z); u.goal = [u.x, u.z]; u.goalAt = S.t; if (o.vis) S.vis = o.vis; B.step(S); for (const v of S.events) if (v.n > n) { n = v.n; if (v.id == u.id && (v.type == 'shot' || v.type == 'swap')) log.push({t: S.t, type: v.type, w: v.w}) } }
		return {u, log, ln: log.filter(x => x.type == 'shot' && x.w == 'neutron'), cb: log.filter(x => x.type == 'shot' && x.w == 'carbine'), foes} };
	const two = lb([[30, -10], [30.4, -16]]), gg = two.ln.slice(1).map((x, i) => x.t - two.ln[i].t);
	ok('85. at two in its line 40 m off it draws the lancer and fires, a beam each 4 s or more (its coils), its carbine between', two.ln.length >= 2 && gg.every(g => g >= 4) && two.log.some(x => x.type == 'swap' && x.w == 'neutron') && two.cb.length >= 1, {ln: two.ln.length, gg: gg.map(g => +g.toFixed(2)), cb: two.cb.length});
	const lone = lb([[30, -10]]), big = lb([[30, -10, 600]]), far = lb([[30, -35, 600, 'light']], {vis: 200}), lt50 = lb([[30, -20, 600, 'light']]);
	/* and in a battle in the halls, left to itself */
	{ const S = B.make({seed: 4, bots: true, mode: 'tdm', field: 'galleries'}); let n = 0; const beams = []; for (let k = 0; k < 30 * 120 && !S.over; k++) { B.step(S); for (const v of S.events) if (v.n > n) { n = v.n; if (v.type == 'beam') beams.push(v) } }
		ok('86a. in the halls, left to fight, the lancers (and only they) fire beams (a team deathmatch\'s first 120 s)', beams.length >= 2 && beams.every(v => /^[AB]6$/.test(v.id)), beams.map(v => [v.id, +v.t.toFixed(1), v.bodies])) }
	ok('86. at one suit alone (100 health), only the carbine; at one with 600, the lancer; at a lone light suit, even with 600, never past 60 m (at 65 m the carbine, at 50 m the lancer)', lone.ln.length == 0 && lone.cb.length >= 3 && big.ln.length >= 1 && far.ln.length == 0 && far.cb.length >= 3 && lt50.ln.length >= 1 && NL.bot.lone == 60 && NL.bot.big == 300, {lone: [lone.ln.length, lone.cb.length], big: big.ln.length, far: [far.ln.length, far.cb.length], lt50: lt50.ln.length}) }
{ /* the look, the market, the words */
	const g = Mo.GUNS.neutron;
	ok('87. its model: a long slab ringed by six coils (three glowing points each, rear to front), braced at the hip, its muzzle a metre out', okM(g.mesh) && g.coils.length == 18 && g.coils.every(p => p.length == 3) && g.coils[0][2] < g.coils[17][2] && g.hip && g.mz >= 0.9 && Mo.gunWith('neutron', 'scope') === g);
	ok('88. sold as the rest are: Standard issued, Advanced at the market, dearer; some corporations make it', Gr.sold('neutron') && Gr.price(Gr.ref('neutron', 'adv', home)) > Gr.price(Gr.ref('neutron')) && corps.some(x => x.makes.neutron) && corps.some(x => !x.makes.neutron) && Mk.quote(Gr.ref('neutron', 'adv', home), 1, st, 1).su > 0);
	const w = [NL.name, NL.text, 'Charging', 'Ready', 'Feet on the ground to fire', 'through shields and bodies'], gp = w.filter(en => !FS[en] || langs.some(l => !FS[en][l])); ok('89. its name and line, and its words on the HUD and in the fitting, in Rudolf OS\'s nine languages', !gp.length, gp) }
/* ================= (0.32.0, Part 3d) the Retro Carbine ================= */
const RC = A.retro, Vw = require(W + '/fp-view.js'), Fs = require(W + '/fp-settings.js');
ok('91. the Retro Carbine: a primary of the gatling family, two ways to fire (automatic first), 0.135 s a shot either way, 19 a round, 28 rounds and 140 more; slugs at 520 m/s, falling and slowed as the rotary rifle\'s, to 260 m; 150 at the market',
	RC.mount == 'medium' && RC.fam == 'gatling' && RC.modes.join() == 'auto,semi' && RC.rate == 0.135 && RC.dmg == 19 && RC.mag == 28 && RC.reserve == 140 && RC.slug && RC.speed == 520 && RC.fall == A.rotary.fall && RC.drag == A.rotary.drag && RC.range == 260 && RC.price == 150 && RC.name == 'Retro Carbine');
ok('92. against a shield 14 a round, against armour 23 (three end a light suit once its shield is down); about 141 a second on automatic; a magazine 532 against the carbine\'s 384',
	Math.round(RC.dmg * Ar.FAM.gatling.sh) == 14 && Math.round(RC.dmg * Ar.FAM.gatling.hp) == 23 && Math.round(RC.dmg / RC.rate) == 141 && RC.dmg * RC.mag == 532 && A.carbine.dmg * A.carbine.mag == 384);
ok('93. its own sight the peep on its riding cover (iron), and on the fixed shroud a reflex or the 2× optic, never the 4× scope', Ar.own('retro') == 'iron' && Ar.takes('retro').join() == 'iron,reflex,optic' && Ar.base('retro', 'scope').sight == 'iron');
{ const d = duel('retro'); d.me.cd = 0; d.run(2, {fire: true}); const n = shots(d).length, ts = d.S.events.filter(e => e.type == 'shot' && e.id == d.me.id).map(e => e.t), gaps = ts.slice(1).map((x, i) => x - ts[i]);
	ok('94. automatic: the trigger held, a round each 0.135 s on average (14 or 15 in 2 s), none closer than a step under it', n >= 14 && n <= 16 && gaps.every(g => g > 0.1) && Math.abs((ts[ts.length - 1] - ts[0]) / (ts.length - 1) - 0.135) < 0.004, {n, gaps: gaps.map(g => +g.toFixed(3))});
	const e = duel('retro'); e.run(1 / 30, {mode: true}); const m1 = B.modeOf(e.me), ev1 = e.S.events.filter(v => v.type == 'mode').length; e.me.cd = 0; e.run(1, {fire: true}); const held = shots(e).length;
	for (let i = 0; i < 20; i++) { e.run(1 / 30, {fire: true}); e.run(1 / 30, {}) } const taps = shots(e).length - held, ts2 = e.S.events.filter(v => v.type == 'shot' && v.id == e.me.id).map(v => v.t), g2 = ts2.slice(1).map((x, i) => x - ts2[i]);
	ok('95. its key changes the way it fires (an event, for the click and the HUD): single shots, one a pull however long it is held, no quicker than the cycle; a click as the trigger is let go between them', m1 == 'semi' && ev1 == 1 && held == 1 && taps >= 8 && taps <= 10 && g2.every(g => g >= 0.133) && e.S.events.some(v => v.type == 'reset' && v.id == e.me.id), {m1, held, taps});
	e.run(1 / 30, {pick: 'small'}); e.run(0.6, {}); e.run(1 / 30, {pick: 'medium'}); e.run(0.6, {}); const kept = B.modeOf(e.me); e.run(1 / 30, {mode: true});
	ok('96. each weapon keeps its way of firing through a swap; a press again: automatic', kept == 'semi' && B.modeOf(e.me) == 'auto') }
{ const d = duel('retro'), u = d.me; u.raise = 1; const sp = () => B.spreadOf(u, false); const a0 = sp(); u.modes = {retro: 'semi'}; const s1 = sp(); u.modes = {retro: 'auto'}; u.runN = 3; const a3 = sp();
	const o = duel('retro'); o.me.suit.w.retro = Gr.derive(Gr.put(Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', Gr.ref('retro')), 'optic.medium', Gr.ref('optic'))).w.retro; o.me.raise = 1; const op0 = B.spreadOf(o.me, false); o.me.runN = 3; const op3 = B.spreadOf(o.me, false);
	ok('97. aimed: 0.5 on automatic, 0.3 single; on automatic through its own riding sight a fifth wider after a run\'s first shot; through an optic on the fixed shroud, no such cost', near(a0, 0.5) && near(s1, 0.3) && near(a3, 0.6) && o.me.suit.w.retro.sight == 'optic' && near(op0, op3), {a0, s1, a3, op0, op3});
	const d2 = duel('retro'); d2.me.cd = 0; d2.run(0.5, {fire: true}); ok('98. a run on automatic counts its shots (the riding sight\'s cost from the second); a pause and it starts again', d2.me.runN >= 2 && (d2.run(0.5, {}), d2.run(1 / 30, {fire: true}), d2.me.runN == 0), d2.me.runN) }
ok('99. its recoil rolls: a kick of 0.014 (the carbine\'s 0.012) rising over 20 ms, a faint second push of a quarter of it at 52 ms as the rear assembly stops; single shots kick 70% as hard; other weapons kick at once',
	RC.kick == 0.014 && A.carbine.kick == 0.012 && near(Ar.rollAt('retro', 0.01), 0.5) && near(Ar.rollAt('retro', 0.02), 1) && near(Ar.rollAt('retro', 0.05), 1) && near(Ar.rollAt('retro', 0.07), 1.25) && RC.semi.kick == 0.7 && Ar.rollAt('carbine', 0) == 1 && Ar.rollAt('carbine', -0.01) == 0);
{ const d = duel('retro'), am = d.me.ammo.retro; am.mag = 10; d.run(1 / 30, {reload: true}); const r1 = [d.me.reload, d.me.reloadEmpty]; d.run(2.45, {}); const got = [am.mag, am.res];
	const e = duel('retro'), a2 = e.me.ammo.retro; a2.mag = 0; e.run(1 / 30, {fire: true}); const r2 = [e.me.reload, e.me.reloadEmpty, e.S.events.filter(v => v.type == 'dry' && v.id == e.me.id).length]; e.run(2.43, {}); const rk0 = e.S.events.filter(v => v.type == 'rack').length; e.run(0.1, {}); const rk1 = e.S.events.filter(v => v.type == 'rack').length; e.run(0.5, {});
	ok('100. two reloads: 2.4 s with a round still chambered; from empty 2.9 s, the hammer\'s dry click first, the charging handle pulled 0.45 s before its end', near(r1[0], 2.4, 0.04) && !r1[1] && got[0] == 28 && got[1] == 122 && near(r2[0], 2.9, 0.04) && r2[1] && r2[2] == 1 && rk0 == 0 && rk1 == 1 && a2.mag == 28, {r1, got, r2, rk0, rk1});
	const z = duel('retro'), az = z.me.ammo.retro; az.mag = 0; az.res = 0; z.run(1 / 30, {fire: true}); ok('101. with nothing left, a pull: only the hammer\'s dry click', z.S.events.filter(v => v.type == 'dry').length == 1 && !shots(z).length && z.me.reload <= 0) }
{ const fitOf = tier => Gr.derive(Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', Gr.ref('retro', tier, tier ? home : undefined))).w.retro, T = [fitOf(), fitOf('adv'), fitOf('pro'), fitOf('cb')];
	ok('102. its tiers\' own magazines: 28, 30, 56 (a drum), 84 (a cassette); five, five, three and two of them carried; reloads 2.4/2.9, 2.4/2.9, 3.1/3.6, 3.6/4.1; the drum 10% slower to the eye and the cassette 20%',
		T.map(w => w.mag).join() == '28,30,56,84' && T.map(w => w.reserve).join() == '140,150,168,168' && T.map(w => w.reload + '/' + w.reloadE).join() == '2.4/2.9,2.4/2.9,3.1/3.6,3.6/4.1' && T.map(w => w.feedT).join() == 'magazine,magazine,drum,cassette' && near(T[2].raise / T[0].raise, 1.1) && near(T[3].raise / T[0].raise, 1.2) && !T[0].quick, T.map(w => [w.mag, w.reserve, w.reload, w.reloadE, w.feedT]));
	const sp = w => { const d = duel('retro'); d.me.suit.w.retro = w; d.me.ammo.retro = {mag: w.mag, res: w.reserve}; d.run(1.5, {mz: 1}); return Math.hypot(d.me.vx, d.me.vz) }, v0 = sp(T[0]), v3 = sp(T[3]);
	ok('103. with the cassette in hand a mercenary moves 4% slower', T[3].carry == 0.96 && near(v3 / v0, 0.96, 0.003), {v0, v3});
	const e = duel('retro'); e.me.suit.w.retro = T[2]; e.me.ammo.retro = {mag: 0, res: 100}; e.run(1 / 30, {reload: true}); ok('104. a drum from empty: 3.6 s', near(e.me.reload, 3.6, 0.04), e.me.reload) }
{ const K0 = B.make({seed: 3, bots: true}), T0 = B.make({seed: 3, bots: true, mode: 'tdm', field: 'galleries'});
	ok('105. bots carry it as the carbine is carried, in team deathmatch: each side\'s first (the same on both sides); not in king of the hill, Bulwark, Dreadnought or raids',
		B.TDM_ARMS[0] == 'retro' && T0.units.filter(u => u.suit.w.retro).map(u => u.id).join() == 'A0,B0' && [K0, B.make({seed: 2, bots: true, mode: 'dread', field: 'hollow'}), B.make({seed: 1, mode: 'bulwark', field: 'corewatch', bots: true, squad: 4, quick: true})].every(S => S.units.every(u => !u.suit.w.retro)));
	/* a rifle bot held at (30, 30), one enemy at the distance given, the rest out of the battle */
	const rb = (dz, w) => { const S = B.make({seed: 9, bots: true}), u = S.units.find(x => x.id == 'A4'), e = S.units.find(x => x.side == 'B'); u.suit = B.BOT_SUITS.retro; if (w) u.suit = Object.assign({}, u.suit, {w: Object.assign({}, u.suit.w, {retro: w})}); u.weapon = 'retro'; u.ammo = B.fullAmmo(u.suit);
		for (const v of S.units) if (v != u && v != e) { v.state = 'dead'; v.respawn = 1e9 } const modes = new Set(); let n = 0, n0 = 0;
		for (let k = 0; k < 30 * 8; k++) { u.x = 30; u.z = 30; u.y = Fd.groundAt(30, 30); u.goal = [30, 30]; u.goalAt = S.t; e.x = 30; e.z = 30 - dz; e.y = Fd.groundAt(e.x, e.z); e.vx = e.vz = 0; e.aim = null; e.aimAt = S.t + 9; e.cd = 9; e.goal = [e.x, e.z]; e.goalAt = S.t + 9; e.hp = 5000; e.sh = 0; e.phase = 0; S.vis = 200; B.step(S);
			for (const v of S.events) if (v.n > n0) { n0 = v.n; if (v.id == u.id && v.type == 'shot') { n++; modes.add(B.modeOf(u)) } } }
		return {n, modes: [...modes]} };
	const far = rb(100), close = rb(40), big = rb(100, Ar.base('retro') && Object.assign({}, Gr.derive(Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', Gr.ref('retro', 'pro', home))).w.retro));
	ok('106. a bot fires single shots beyond 80 m and automatic inside it (with a drum or cassette, automatic out to 110 m); slower single shots than automatic', far.modes.join() == 'semi' && close.modes.join() == 'auto' && big.modes.join() == 'auto' && far.n >= 4 && close.n > far.n, {far, close, big}) }
{ const g = Mo.GUNS.retro, bp = [g.port[2] > g.rear[2], g.port[2] < Ar.base && 0.3, g.port[1] > 0];
	ok('107. its model from the blueprint: the frame; apart the cover with its rear sight, the rod, the selector, the trigger and the magazine, drum and cassette; the port on top between the rear sight and the shroud; its muzzle 0.72 m out', ['mesh', 'cover', 'rod', 'sel', 'trg'].every(k => okM(g[k])) && Object.keys(g.mags).join() == 'magazine,drum,cassette' && Object.values(g.mags).every(okM)
		&& g.port[2] > g.rear[2] && g.port[2] < g.rail.z && g.port[1] > 0 && near(g.mz, 0.721, 0.002) && g.travel == 0.04 && near(g.sy, g.rear[1]) && Ar.takes('retro').every(o => okM(Mo.gunWith('retro', o).mesh)) && Mo.gunWith('retro', 'optic').sy > g.sy + 0.03) }
	/* (the owner, 2026-12-22) the drum lies as its rounds do, along the barrel; the cassette is a twin drum */
	{ const ext = m => { const p = m.p, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[i + k]); hi[k] = Math.max(hi[k], p[i + k]) } return {lo, hi, d: hi.map((v, k) => v - lo[k])} };
		const G = Mo.GUNS.retro, dr = ext(G.mags.drum), ca = ext(G.mags.cassette), mg = ext(G.mags.magazine);
		/* the drum's own round part: every point under its neck */
		const under = (m, y) => { const p = m.p, q = []; for (let i = 0; i < p.length; i += 3) if (p[i + 1] < y) q.push([p[i], p[i + 1], p[i + 2]]); return q };
		const body = under(G.mags.drum, -0.1), bx = Math.max(...body.map(v => Math.abs(v[0]))), bz = [Math.min(...body.map(v => v[2])), Math.max(...body.map(v => v[2]))];
		ok('107a. the drum lies along the barrel: round across the rifle (as wide as it is deep, 13 cm), and from the side a slab no longer than the well it feeds', near(dr.d[0], 0.129, 0.004) && bx > 0.06 && Math.abs(dr.lo[0] + dr.hi[0]) < 0.002 && bz[1] - bz[0] < 0.125 && bz[1] - bz[0] > 0.09 && dr.d[0] > 4 * mg.d[0] - 0.01, {dr: dr.d, bx, bz});
		const lobes = under(G.mags.cassette, -0.07), left = lobes.filter(v => v[0] < -0.03), right = lobes.filter(v => v[0] > 0.03), cx = L => (Math.min(...L.map(v => v[0])) + Math.max(...L.map(v => v[0]))) / 2, wd = L => Math.max(...L.map(v => v[0])) - Math.min(...L.map(v => v[0])), ht = L => Math.max(...L.map(v => v[1])) - Math.min(...L.map(v => v[1]));
		ok('107b. the cassette is a twin drum: a tower into the well and a drum each side of it, the two alike, each round across the rifle and lying along the barrel', near(ca.d[0], 0.24, 0.012) && Math.abs(ca.lo[0] + ca.hi[0]) < 0.002 && left.length > 100 && left.length == right.length && near(cx(left), -cx(right), 0.002) && Math.abs(cx(right)) > 0.05 && near(ht(right), 2 * 0.0532, 0.004) && ca.d[2] < 0.125 && ca.lo[1] < -0.17 && ca.d[0] > 1.7 * dr.d[0], {ca: ca.d, cx: cx(right), ht: ht(right)}) }
ok('108. its animation follows the cycle\'s table: the cover back from 6 to 30 ms, held to 82 ms, home at 112 ms; the case out at 42 ms; the magazine rocked forward and out, the new one hooked in and rocked back',
	Vw.retroCycle(0.005) == 0 && Vw.retroCycle(0.03) == 1 && Vw.retroCycle(0.06) == 1 && Vw.retroCycle(0.082) == 1 && Vw.retroCycle(0.112) == 0 && Vw.retroCycle(0.1) > 0 && Vw.RETRO_T.caseAt == 0.042
	&& Vw.retroMag(0.28, 2.4).rock > 0.3 && !Vw.retroMag(0.9, 2.4).shown && Vw.retroMag(1.3, 2.4).drop > 0 && Vw.retroMag(1.6, 2.4).rock > 0 && Vw.retroMag(1.9, 2.4).rock == 0 && Vw.retroMag(1.9, 2.4).drop == 0);
ok('109. sold as the rest are: Standard issued, Advanced at the market, dearer; some corporations make it', Gr.sold('retro') && Gr.price(Gr.ref('retro', 'adv', home)) > Gr.price(Gr.ref('retro')) && corps.some(x => x.makes.retro) && corps.some(x => !x.makes.retro) && Mk.quote(Gr.ref('retro', 'adv', home), 1, st, 1).su > 0);
{ const D = Fs.DEFAULTS(), km = Fs.keyMap(D), codes = Object.keys(km), w = [RC.name, RC.text, 'Automatic', 'Single', 'Fire mode', 'Mode'], gp = w.filter(en => !FS[en] || langs.some(l => !FS[en][l]));
	ok('110. its key: M (B is the orbital strike\'s), bound to nothing else, rebindable, and a gamepad button may be given it; its words in Rudolf OS\'s nine languages', km.KeyM == 'mode' && km.KeyB == 'strike' && Fs.ACTIONS.mode[0] == 'Fire mode' && Fs.padMap(Fs.sanitise(Object.assign(D, {controls: Object.assign(D.controls, {pad: {mode: 16}})}))).mode == 16 && new Set(codes).size == codes.length && !gp.length, gp) }
/* ================= (0.34.0, Part 3d item 14) the armoury's view: the Retro Carbine's cutaway ================= */
{ const Av = require(W + '/fp-armview.js'), at = Av.at, T = n => { const o = []; for (let t = 0; t <= Av.CYC; t += 0.5) o.push(at(t)); return o }, all = T();
	ok('111. the cutaway runs Part 3d\'s cycle: the forward assembly 4 cm back from 6 to 30 ms, held to 82, home at 112; the rear assembly moved only once the free centimetre is taken up, on alone 5 cm to its stop at 52 ms, met again at 82 ms and home first; the forward one stopping at a little over half the rear one\'s travel',
		at(6).fwd == 0 && near(at(30).fwd, Av.FWD) && near(at(82).fwd, Av.FWD) && at(112).fwd == 0 && near(Av.FWD * 0.7, 40, 0.5) && near(Av.REAR * 0.7, 50, 0.5)
		&& all.every(s => s.fwd > Av.GAP || s.t > 82 || s.rear == 0) && near(at(52).rear, Av.REAR) && all.every(s => s.rear <= Av.REAR + 1e-9) && near(at(82).rear, Av.FWD - Av.GAP)
		&& at(106).rear == 0 && at(106).fwd > 0 && (Av.FWD - Av.GAP) / Av.REAR > 0.5 && (Av.FWD - Av.GAP) / Av.REAR < 0.7 && all.every((s, i) => i == 0 || Math.abs(s.fwd - all[i - 1].fwd) < 6 && Math.abs(s.rear - all[i - 1].rear) < 6),
		[at(30), at(52), at(82)].map(s => [s.fwd, s.rear])) }
{ const Av = require(W + '/fp-armview.js'), at = Av.at;
	ok('112. the hammer let go at the shot and cocked again as the rear assembly rides over it, held cocked to the end; the trigger let go between shots (the disconnector)',
		at(0).hammer == 0 && at(3).hammer > 0.8 && at(10).hammer > 0.8 && at(30).hammer == 0 && [40, 60, 90, 120, 135].every(t => at(t).hammer == 0) && at(1).trigger == 1 && at(60).trigger == 0);
	const c40 = at(40).case, c41 = at(41).case, c60 = at(60).case, c90 = at(90).case;
	ok('113. the case drawn back with the rear assembly, then thrown up out of the top at 42 ms, a little forward, turning, gone; the next round risen from 56 to 80 ms and pushed home by 112; the shot\'s round gone from the chamber',
		at(0).case == null && near(c40.x, -at(40).rear) && c40.y == 0 && c41.y == 0 && c60.y < -100 && c60.x > -at(Av.CASE_AT).rear && c60.rot > 0 && c90.a < c60.a && at(Av.CASE_AT).case.y == 0
		&& at(0).rounds.length == 3 && at(1).rounds.length == 2 && at(56).rounds[0].y == 203 && near(at(80).rounds[0].y, 162) && near(at(80).rounds[0].x, 485) && near(at(112).rounds[0].x, 505) && near(at(Av.CYC).rounds[0].y, 162)
		&& JSON.stringify(at(Av.CYC).rounds) == JSON.stringify(at(0).rounds.slice(0, 2)), {c40, c60, r: at(Av.CYC).rounds});
	const r0 = at(0).rodSpring, s0 = at(0).retSpring;
	ok('114. the rod\'s spring in the rear assembly squeezed as the rod drives it (the gas\'s blow spread), stretched as the rear assembly goes on alone; the return spring shortest at the rear assembly\'s stop',
		at(14).rodSpring < r0 && at(30).rodSpring < r0 && at(52).rodSpring > r0 && near(at(Av.CYC).rodSpring, r0) && near(at(52).retSpring, s0 - Av.REAR) && at(52).retSpring > 40 && near(at(Av.CYC).retSpring, s0));
	ok('115. its steps are Part 3d\'s cycle in order (Fire, Gas, Cushion and unlock, Push, Part, Eject, Return and feed, Gather and lock), then Ready; each step shown where motion is reduced falls in its own; 30 times slower than it fires (4.05 s a shot)',
		Av.PHASES.map(p => p[1]).join() == 'Fire,Gas,Cushion and unlock,Push,Part,Eject,Return and feed,Gather and lock,Ready' && Av.STEP_T.every((t, i) => Av.phaseAt(t) == i)
		&& near(Av.CYC * Av.SLOW, 4050) && Av.phaseAt(Av.CASE_AT) == 5 && at(16).fwd >= Av.GAP && at(8).fwd > 0);
	const sv = Av.section(36), num = k => +(sv.match(new RegExp('class="fp-av-' + k + '" transform="translate\\(([-0-9.]+),0\\)"')) || [0, NaN])[1];
	const w = Av.PHASES.map(p => p[1]).concat(['Cutaway', 'Next step', '{w}, turning', 'The Retro Carbine cut away, its action running slowly', 'No view of it on this device.']), gp = w.filter(en => !FS[en] || langs.some(l => !FS[en][l]));
	ok('116. the section drawn from the blueprint\'s pixels with the forward assembly, rod and rear assembly moved by the cycle; the switch only for the Retro Carbine (the one weapon with a cover and rod); its words in Rudolf OS\'s nine languages',
		/^<svg class="fp-av-cut"/.test(sv) && near(num('fwd'), -at(36).fwd, 0.06) && near(num('rod'), -at(36).fwd, 0.06) && near(num('rear'), -at(36).rear, 0.06) && /class="fp-av-case"/.test(sv) && !/fp-av-case/.test(Av.section(0)) && /fp-av-flash/.test(Av.section(1))
		&& Object.keys(Mo.GUNS).filter(id => Mo.GUNS[id].cover && Mo.GUNS[id].rod).join() == 'retro' && !gp.length, gp) }
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
