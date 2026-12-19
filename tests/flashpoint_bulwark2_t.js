/* Rifthelm: Flashpoint 0.15.0's Bulwark, its second part, without a browser (docs/plan-flashpoint.md Part 4b; Stage B, item 9):
   the Lancer (charging, then one heavy shot), the Sporecaster (globs lobbed over walls), the Pilferer (weaving, leaping aside,
   stealing a downed mercenary's weapon or a sentry; dropped when it is killed, gone at the tear), the Harrow (only on a surge; its
   scream stuns); the conditions (haze, storm, the Rift surge); sentry turrets (support frames only, bought and made better, set
   down and picked up, firing, wrecked, made for by Swellbacks); materials; whole missions in each condition; the looks; the words.
     node tests/flashpoint_bulwark2_t.js        (FAST=1: fewer whole missions) */
const path = require('path'), fs = require('fs'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const B = require(W + '/fp-battle.js'), Bw = require(W + '/fp-bulwark.js'), Rf = require(W + '/fp-rift.js'), STR = require(W + '/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const make = o => B.make(Object.assign({seed: 1, mode: 'bulwark', field: 'corewatch', bots: true, squad: 1, quick: true, surge: false}, o));
const run = (S, secs, I) => { for (let i = 0; i < secs * 30 && !S.over; i++) B.step(S, I) };
/* a wave going, nothing about but what a check puts there (one Skitter far off, frozen, so the wave isn't won) */
const bare = o => { const S = make(o); run(S, 4); for (const u of S.units) if (u.rift) { u.state = 'dead'; u.goneAt = 0 } S.bw.queue = []; const k = Bw.spawnRift(S, 'skitter', S.api, {x: 26, z: -45, y: 0}); k.thinkAt = 1e9; k.pace = 0;
	S.bw.seed.state = 'dropped'; S.bw.seed.t = 1e9; S.bw.seed.x = 26; S.bw.seed.z = -40; S.bw.seed.claim = k.id; return S };
const at = (u, x, z, y) => { u.x = x; u.z = z; u.y = y || 0; u.vx = u.vz = u.vy = 0; u.onGround = true; u.state = 'alive'; u.phase = 0 };
const freeze = S => { for (const u of S.units) if (!u.rift) { u.bot = false } };

/* ---- the Lancer ---- */
let S = bare({bots: false}), me = S.units[0]; at(me, 0, 10); me.hp = me.suit.hp = 1e4;
let L = Bw.spawnRift(S, 'lancer', S.api, {x: 0, z: -25, y: 0}); let charged = null, shot = null;
for (let i = 0; i < 30 * 8 && !shot; i++) { B.step(S, {yaw: 0}); if (L.charge != null && charged == null) charged = S.t; const e = S.events.find(e => e.type == 'lance'); if (e) shot = e.t }
ok('1. a Lancer stops at range, charges its lance two seconds while its target stays in sight, then fires one heavy shot', charged != null && shot != null && Math.abs(shot - charged - 2) < 0.1 && Math.hypot(L.x - 0, L.z - 10) > 30 && S.bolts.some(b => b.lance && b.dmg == Bw.KINDS.lancer.lance.dmg), {charged, shot, d: Math.hypot(L.x, L.z - 10)});
at(me, 0, 10); L.lanceAt = -99; L.charge = null; for (let i = 0; i < 30 * 1.5; i++) B.step(S, {yaw: 0}); const was = L.charge; at(me, -20, 22); for (let i = 0; i < 30 * 1; i++) B.step(S, {yaw: 0});
ok('2. ...and loses its charge when its target leaves its sight', was != null && L.charge == null);
/* ---- the Sporecaster ---- */
S = bare({bots: false}); me = S.units[0]; at(me, 0, 2); me.hp = me.suit.hp = 1e4; const h0 = me.hp + me.sh;
const sp = Bw.spawnRift(S, 'sporecaster', S.api, {x: 0, z: -24, y: 0}); let lob = null, splash = null, high = -9;
for (let i = 0; i < 30 * 10 && !splash; i++) { B.step(S, {yaw: 0}); for (const q of S.bw.globs) high = Math.max(high, q.y); lob = lob || S.events.find(e => e.type == 'lob'); splash = S.events.find(e => e.type == 'splash') }
ok('3. a Sporecaster stops out of reach and lobs a glob over the wall, in a high arc, landing on the squad (a splash that hurts)', lob && splash && high > 6 && Math.hypot(splash.x - me.x, splash.z - me.z) < 4 && me.hp + me.sh < h0 && Math.hypot(sp.x, sp.z - 2) > 20, {high, splash, hurt: h0 - me.hp - me.sh});
/* ---- the Pilferer ---- */
S = bare({squad: 2}); const [a1, a0] = S.units; freeze(S); at(a1, 0, 20); at(a0, 10, 40); const pf = Bw.spawnRift(S, 'pilferer', S.api, {x: 0, z: -6, y: 0});
let wove = 0, z0 = pf.x; for (let i = 0; i < 30 * 2; i++) { B.step(S, {yaw: 0}); wove = Math.max(wove, Math.abs(pf.x - z0)) }
ok('4. a Pilferer weaves from side to side as it comes', wove > 0.6, wove);
pf.leapAt = -9; let leapt = false; for (let i = 0; i < 6 && !leapt; i++) { const yaw = Math.atan2(pf.x - a1.x, pf.z - a1.z); a1.yaw = yaw; B.step(S, {yaw}); leapt = S.events.some(e => e.type == 'leap' && e.id == pf.id) } ok('5. ...and leaps aside when one of the squad aims at it', leapt);
const wpn = a1.weapon; a1.state = 'downed'; a1.downT = 0; a1.yaw = 3; at(pf, 0, 18.5); pf.thinkAt = -9; let took = false; for (let i = 0; i < 30 * 4 && !took; i++) { B.step(S, {yaw: 0}); a1.state = 'downed'; took = !!pf.loot }
ok('6. ...takes a downed mercenary\'s weapon from their hands (left their sidearm), and runs for the tear', took && pf.loot.kind == 'weapon' && pf.loot.w == wpn && !a1.suit.w[wpn] && Object.keys(a1.suit.w).length >= 1 && pf.goal == S.bw.tear.node, pf.loot);
S.api.hurt(S, pf, 1e4, a0.id, false, false, 'carbine'); a1.state = 'alive'; a1.stunT = 0;
ok('7. killed on the way, it drops what it took', S.bw.loot.length == 1 && S.bw.loot[0].w == wpn);
at(a1, S.bw.loot[0].x, S.bw.loot[0].z, S.bw.loot[0].y); run(S, 0.2, {yaw: 0}); ok('8. ...and its owner walks over it to have it back', !!a1.suit.w[wpn] && !S.bw.loot.length);
const pf2 = Bw.spawnRift(S, 'pilferer', S.api, {x: 0, z: 0, y: 0}); pf2.loot = {kind: 'weapon', owner: a0.id, w: a0.weapon, ws: a0.suit.w[a0.weapon]}; const w0 = a0.weapon; at(pf2, S.bw.tear.x + 1, S.bw.tear.z); run(S, 0.2, {yaw: 0});
ok('9. if it reaches the tear, the weapon is gone for the mission (a new suit between waves doesn\'t bring it back)', (a0.gone || []).includes(w0) && pf2.state == 'dead' && (Bw.whole(S, a0), !a0.suit.w[w0]));
/* ---- the Harrow, a surge ---- */
S = make({surge: 1}); run(S, 4); ok('10. no surge in the first wave; the Harrow never comes but with one', !S.bw.surge && !S.units.some(u => u.kind == 'harrow'));
S.bw.queue = []; for (const u of S.units) if (u.rift) { u.state = 'dead'; u.goneAt = 0 } run(S, 8);
const surge = S.bw.surge, q = S.bw.queue.concat(S.units.filter(u => u.rift).map(u => u.kind)), quick = S.units.filter(u => u.rift && u.kind == 'shardling');
ok('11. a Rift surge (wave 2 here): the keening, a Harrow among them, every one of them quicker (and its veins red)', surge && q.includes('harrow') && S.events.some(e => e.type == 'keen') && quick.every(u => u.surged && u.pace > 1.15), {surge, q: q.length});
S = bare({bots: false}); me = S.units[0]; at(me, 0, 10); me.hp = me.suit.hp = 1e4; const H = Bw.spawnRift(S, 'harrow', S.api, {x: 0, z: -8, y: 0}); let braced = null, screamed = null;
for (let i = 0; i < 30 * 8 && !screamed; i++) { B.step(S, {mz: 1, yaw: 0}); if (H.brace != null && braced == null) braced = S.t; const e = S.events.find(e => e.type == 'scream'); if (e) screamed = e }
ok('12. a Harrow drifts towards the nearest of the squad, braces two seconds and screams: in its cone, stunned three seconds, a little hurt', braced != null && screamed && screamed.hit.includes(me.id) && me.stunT > 2.5 && Math.abs(screamed.t - braced - 2) < 0.1, {braced, screamed: screamed && screamed.hit});
const x0 = me.x, z0s = me.z; for (let i = 0; i < 30 * 2; i++) B.step(S, {mz: 1, yaw: 0, fire: true}); ok('13. ...stunned, nothing moves (but for slowing to a stop) or fires', Math.hypot(me.x - x0, me.z - z0s) < 0.8 && !S.events.some(e => e.type == 'shot' && e.id == me.id && e.t > screamed.t));
for (let i = 0; i < 30 * 1.5; i++) B.step(S, {mz: 1, yaw: 0}); ok('14. ...and then again', me.stunT <= 0 && Math.hypot(me.x - x0, me.z - z0s) > 1.2);
/* ---- the conditions ---- */
const Sh = make({cond: 'haze', bots: false}), hm = Sh.units[0], dark = {x: 0, z: 0, lamp: false, firedAt: -9}; Sh.t = 100;
ok('15. a haze: past 22 m only what is lit or firing is seen', B.sightOf(Sh, dark) == 22 && B.sightOf(Sh, Object.assign({}, dark, {lamp: true})) == 60 && B.sightOf(make({cond: 'clear'}), dark) > 60);
const Ss = make({cond: 'storm', bots: false}), sm = Ss.units[0], Sc = make({cond: 'clear', bots: false}), cm = Sc.units[0];
ok('16. a storm: aim suffers (the spread half as wide again) and nobody runs, the squad or the Riftborn', B.spreadOf(sm, false) == B.spreadOf(cm, false) * Bw.STORM_AIM && (() => { at(sm, 0, 20); for (let i = 0; i < 30; i++) B.step(Ss, {mz: 1, yaw: 0, sprint: true}); at(cm, 0, 20); for (let i = 0; i < 30; i++) B.step(Sc, {mz: 1, yaw: 0, sprint: true}); return Math.hypot(sm.vx, sm.vz) < Math.hypot(cm.vx, cm.vz) * 0.9 })() && (() => { const r = Bw.spawnRift(Ss, 'runner', Ss.api, null); for (let i = 0; i < 60; i++) B.step(Ss, {}); return Math.hypot(r.vx, r.vz) < 4.6 })());
/* ---- sentries ---- */
S = make({squad: 2}); run(S, 1); const [b1, b0] = S.units; S.bw.phase = 'break'; b1.res = b0.res = 2000;
ok('17. sentries for the support frames only: the quartermaster offers one to a support frame (250 residue), not to an assault frame', Bw.support(b0) && !Bw.support(b1) && Bw.offers(b0)[0].slot == 'sentry' && Bw.offers(b0)[0].cost == 250 && !Bw.offers(b1).some(o => o.slot == 'sentry'));
Bw.buy(S, b0, 'sentry', S.api); at(b0, 0, 20); b0.yaw = 0; const placed = Bw.place(S, b0, S.api), st = S.bw.sentries[0];
ok('18. bought and set down a step ahead of its owner; a second can\'t be (one each)', placed && st && Math.abs(st.z - 21.3) < 0.01 && st.hp == Bw.SENTRY.hp[1] && (at(b0, 10, 30), !Bw.place(S, b0, S.api)));
at(b0, 0, 20); Bw.buy(S, b0, 'sentry', S.api); ok('19. made better twice (more strength, harder hits), and no more', st.tier == 2 && st.hp == Bw.SENTRY.hp[2] && Bw.buy(S, b0, 'sentry', S.api) && st.tier == 3 && !Bw.offers(b0).some(o => o.slot == 'sentry'));
ok('20. Use beside it picks it up again (and sets it down after)', Bw.place(S, b0, S.api) && !S.bw.sentries.length && Bw.place(S, b0, S.api) && S.bw.sentries.length == 1);
S.bw.phase = 'wave'; for (const u of S.units) if (u.rift) { u.state = 'dead'; u.goneAt = 0 } S.bw.queue = []; freeze(S); at(b1, 20, 50); at(b0, 22, 50); const st2 = S.bw.sentries[0], sk = Bw.spawnRift(S, 'shardling', S.api, {x: st2.x, z: st2.z - 20, y: 0}); sk.pace = 0; sk.thinkAt = 1e9;
let fired = 0; for (let i = 0; i < 30 * 4 && sk.state == 'alive'; i++) { B.step(S, {yaw: 0}); fired += S.bolts.filter(b => b.from == b0.id && b.w == 'rotary' && b.t0 == S.t - B.DT).length }
ok('21. a sentry turns to the Riftborn in reach and sight and fires its gatling\'s rounds (its owner\'s): one falls to it', fired > 10 && sk.state == 'dead', {fired, state: sk.state});
const sw = Bw.spawnRift(S, 'swellback', S.api, {x: st2.x + 4, z: st2.z - 30, y: 0}); sw.thinkAt = -9; for (let i = 0; i < 30 * 0.5; i++) B.step(S, {yaw: 0}); const goal = sw.goal; S.bw.sentries[0].stunT = 1e9;
ok('22. a Swellback makes for a sentry within 40 m', goal == S.F.nav.nodeAt(st2.x, st2.z, st2.y), goal);
Bw.hurtSentry(S, st2, 1e4, S.api); at(b0, 0, 20); b0.yaw = 0; ok('23. wrecked, it can\'t be set down again for 15 s', !S.bw.sentries.length && !Bw.place(S, b0, S.api) && (S.t += 16, Bw.place(S, b0, S.api)));
const st3 = S.bw.sentries[0]; st3.stunT = 0; at(b0, 20, 50); const pf3 = Bw.spawnRift(S, 'pilferer', S.api, {x: st3.x, z: st3.z - 6, y: 0}); let took3 = false; for (let i = 0; i < 30 * 6 && !took3; i++) { B.step(S, {yaw: 0}); took3 = !!pf3.loot; if (sw.state == 'alive') { sw.state = 'dead'; sw.goneAt = 0 } }
ok('24. a sentry left alone (none of the squad within 6 m) is stolen by a Pilferer; at the tear it\'s gone, and must be bought again', took3 && pf3.loot.kind == 'sentry' && (at(pf3, S.bw.tear.x + 1, S.bw.tear.z), run(S, 0.2, {yaw: 0}), !S.bw.sentries.length && !b0.sentryTier), {took3});
/* ---- materials ---- */
S = bare({}); const m0 = Object.assign({}, S.bw.mats); for (const k of ['carapace', 'harrow', 'hivewalker']) { const u = Bw.spawnRift(S, k, S.api, {x: 0, z: 0, y: 0}); S.api.hurt(S, u, 1e6, S.units[0].id, true, false) }
ok('25. materials: a Rift material from a Carapace, two from a Harrow, three and a Precursor find from the Hivewalker', S.bw.mats.rift - m0.rift == 6 && S.bw.mats.precursor - m0.precursor == 1, S.bw.mats);
/* ---- whole missions ---- */
const fast = !!process.env.FAST, many = (n, cond, seeds) => seeds.map(sd => { const T = make({squad: n, seed: sd, cond, surge: undefined}); let k = 0; while (!T.over && k < 30 * 60 * 45) { B.step(T); k++ } return {w: T.winner, won: T.bw.wavesWon, min: +(T.t / 60).toFixed(1)} });
const M2 = many(2, 'clear', fast ? [10, 11] : [10, 11, 12, 13]), Mh = many(2, 'haze', fast ? [20] : [20, 21]), Mst = many(2, 'storm', fast ? [20] : [20, 21]), M4 = many(4, 'clear', fast ? [10] : [10, 11]);
ok('26. whole missions with all of them, in each condition, end, won or lost, in 6 to 30 minutes; two hold more often than not in the clear, four nearly always', M2.concat(Mh, Mst, M4).every(r => r.w && r.min > 6 && r.min < 30) && M2.filter(r => r.w == 'A').length >= M2.length / 2 && M4.every(r => r.w == 'A'), {M2, Mh, Mst, M4});
/* ---- the looks ---- */
const bad = []; for (const k of ['lancer', 'sporecaster', 'pilferer', 'harrow']) { const K = Bw.KINDS[k], u = {look: k, kind: k, h: K.h, r: K.r, x: 0, y: 0, z: 0, yaw: 1, walk: 2, vx: 1, vz: 0, i: 1}; for (const dead of [null, 1]) for (const q of Rf.pose(u, {t: 1, aimAt: [3, 1, 3], vein: K.vein, dead, charge: 0.5})) if (!q.pos.every(Number.isFinite) || !q.rot.every(Number.isFinite)) bad.push(k + ':' + q.part) }
const sm2 = Rf.sentry();
ok('27. the four new looks posed walking, aiming and dying, all sound (the Lancer with its lance, the Sporecaster with its sac); the sentry made', !bad.length && Rf.made('sporecaster').sac && Rf.pose({look: 'lancer', kind: 'lancer', h: 2.6, r: 0.42, x: 0, y: 0, z: 0, yaw: 0, i: 0}, {t: 0, aimAt: [0, 1, 9], charge: 1}).some(q => q.lanceTip) && sm2.base.p.length > 0 && sm2.top.p.length > 0, bad);
/* ---- the words ---- */
const want = ['Rift surge', 'Sentry turret', 'A Lancer is charging at you', 'Stunned', 'Haze: past 22 m, only what is lit or firing is seen', 'Storm: nobody runs, and aim suffers', 'Materials', '{k}: set your sentry down where you stand'];
const src = ['flashpoint.js', 'fp-game.js', 'fp-hud.js'].map(f => fs.readFileSync(path.join(W, f), 'utf8')).join('\n');
ok('28. its words in all nine languages, and used', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k)), want.filter(k => !STR[k]));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
