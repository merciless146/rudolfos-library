/* Rifthelm: Flashpoint 0.6.0's weapons, without a browser (docs/plan-flashpoint.md Parts 3 and 3b; Stage B, item 8):
   the families against shields and armour, what each mount takes, spinning up, charging, the capacitor rifle's charge,
   colours, heat, surge and vent, slugs and rockets falling and slowed by the air, the weapons the bots carry, the needle
   lance that is only found, the models and the sights.
     node tests/flashpoint_weapons_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const Ar = require(W + '/fp-arms.js'), B = require(W + '/fp-battle.js'), Gr = require(W + '/fp-gear.js'), Mk = require(W + '/fp-market.js'), Mo = require(W + '/fp-models.js'), Vw = require(W + '/fp-view.js'), Fd = require(W + '/fp-field.js'), F = require(W + '/../factions.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const A = Ar.ARMS, near = (a, b, e) => Math.abs(a - b) <= (e == null ? 1e-6 : e);
/* a battle with everyone out of the way but the player, armed with `id`, and one foe */
function duel(id, o) {
	o = o || {}; const frame = A[id].mount == 'large' ? 'heavy-assault' : 'medium-assault', f = Gr.put(Gr.stockFit(frame), 'mount.' + A[id].mount, id == 'needle' ? Gr.ref('needle', 'cb', F.majors()[0].id) : Gr.ref(id));
	const suit = Gr.derive(f), S = B.make({seed: 5, g: o.g || 1, air: o.air, suit}), me = B.player(S), foe = S.units.find(u => u.side == 'B');
	for (const u of S.units) if (u != me) { u.bot = false; u.x = u.side == 'A' ? 90 : -90; u.z = u.side == 'A' ? 100 : -100; u.y = Fd.groundAt(u.x, u.z) }
	for (const u of S.units) u.bot = u != me; const hold = () => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; u.vx = u.vz = 0 } };
	me.weapon = id; me.pitch = 0; me.cd = 0;
	const run = (s, I) => { for (let i = 0, n = Math.round(s * 30); i < n; i++) { hold(); B.step(S, Object.assign({yaw: Math.PI, pitch: o.pitch || 0}, I)) } };
	run(0.1, {}); return {S, me, foe, run, suit} }

/* ---- the table and the fitting ---- */
const by = m => Object.keys(A).filter(id => A[id].mount == m);
ok('1. every weapon of Part 3: a sidearm, five primaries (pulse, gatling, coil, capacitor, needle), two heavy weapons; and Part 3c\'s so far (0.27.0: the magnum revolver, the burst rifle; 0.28.0: the lever-action shotgun; 0.29.0: the rotary grenade launcher; 0.30.0: the neutron lancer, a third heavy weapon); and Part 3d\'s Retro Carbine (0.32.0)', by('small').join() == 'pistol,magnum' && by('medium').join() == 'carbine,rotary,coil,capacitor,needle,burst,lever,launcher,retro' && by('large').join() == 'rotarycannon,rockets,neutron' && Object.values(A).every(a => Ar.FAM[a.fam] && a.name && a.text), Object.keys(A));
ok('2. each goes in its own mount only, the heavy ones on heavy frames (which are issued a rotary cannon)', (() => { const h = Gr.stockFit('heavy-assault'), m = Gr.stockFit('medium-assault'); return h.mounts.large.id == 'rotarycannon' && m.mounts.large == null && Gr.choices(m, 'mount.medium').length == 9 && Gr.put(m, 'mount.medium', Gr.ref('rockets')).mounts.medium.id == 'carbine' && Gr.put(h, 'mount.large', Gr.ref('rockets')).mounts.large.id == 'rockets' && Object.keys(A).every(id => Gr.MODS[id]) })());
const home = F.majors()[0].id, nd = Gr.ref('needle', 'cb', home), fN = Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', nd), st = Mk.station(Mk.capital(home));
ok('3. the needle lance is only found: no Standard or Advanced copy, never on the market; out of copies, the fitting falls back to the carbine', !Gr.refOk({id: 'needle'}) && !Gr.refOk({id: 'needle', tier: 'adv', maker: home}) && !!Gr.refOk(nd) && Mk.quote(Gr.ref('needle', 'adv', home), 1, st, 1) == null && Mk.quote(Gr.ref('coil', 'adv', home), 1, st, 1) != null && Gr.effective(fN, {[Gr.key(nd)]: 1}).mounts.medium.id == 'needle' && Gr.effective(fN, {}).mounts.medium.id == 'carbine');
ok('4. tiers and makers move them as the rest: an Advanced coil hits harder, an Advanced capacitor hits harder or cools faster', (() => { const d = (id, r) => Gr.derive(Gr.put(Gr.stockFit('medium-assault'), 'mount.medium', r)).w[id]; const c = d('capacitor', Gr.ref('capacitor', 'adv', home)), k = d('coil', Gr.ref('coil', 'adv', home)); return k.dmg > 90 && c.dmg > 70 && c.cool > 1 && d('capacitor', Gr.ref('capacitor')).cool == 1 })());

/* ---- families ---- */
const hitBy = (w, dmg, sh, hp) => { const S = B.make({seed: 3, bots: true}), u = S.units[0]; u.sh = sh; u.hp = hp; u.hurtAt = S.t; S.bolts.push({side: 'B', x0: u.x, y0: 1, z0: u.z, x1: u.x, y1: 1, z1: u.z, t0: S.t - 1, dur: 0, target: u.id, head: false, from: 'B0', dmg, w}); B.step(S); return {sh: u.sh, hp: u.hp} };
const pS = hitBy('carbine', 20, 60, 100), gS = hitBy('rotary', 20, 60, 100), pA = hitBy('carbine', 20, 0, 100), gA = hitBy('rotary', 20, 0, 100), nS = hitBy('needle', 20, 60, 100), cA = hitBy('capacitor', 70, 0, 100), through = hitBy('rotary', 100, 60, 100);
ok('5. pulse is better against shields, gatlings against armour', pS.sh < gS.sh && pS.hp == 100 && gA.hp < pA.hp, {pS, gS, pA, gA});
ok('6. part of a needle goes through a shield to the armour', near(nS.sh, 46) && near(nS.hp, 94), nS);
ok('7. a full capacitor shot leaves an unarmoured, unshielded soldier at 30 of 100', near(cA.hp, 30), cA);
ok('8. what a shield can\'t stop goes on to the armour, each at its own rate (100 of gatling: 80 spent on a shield of 60, 20 left at ×1.2)', near(through.sh, 0) && near(through.hp, 76), through);

/* ---- the capacitor rifle (Part 3b, item 4) ---- */
let d = duel('capacitor'); const last = S => S.bolts[S.bolts.length - 1];
d.run(1 / 30, {fire: true}); d.run(1 / 30, {}); const tap = last(d.S), heatTap = d.me.heat;
ok('9. a tap fires when let go, for about 15, and heats it 10%', tap && near(tap.dmg, 15, 2) && near(heatTap, 0.1, 0.01), {dmg: tap && tap.dmg, heatTap});
d = duel('capacitor'); d.run(1.45, {fire: true}); const before = d.S.stats.shots, blip0 = d.S.events.some(e => e.type == 'charged'); d.run(0.1, {fire: true}); const blip = d.S.events.some(e => e.type == 'charged'); d.run(1 / 30, {});
ok('10. held, it doesn\'t fire; at 1.5 s the blip; let go, 70, and 25% heat (a little more for the moment past full)', before == 0 && !blip0 && blip && near(last(d.S).dmg, 70, 1e-6) && d.me.heat >= 0.25 && d.me.heat < 0.26, {before, blip0, blip, heat: d.me.heat});
const c = t => Ar.chargeCol('capacitor', t).join();
ok('11. the reticle: white while charging, yellow at once at 1.5 s and until 1.8, then through orange to red by 3 s', c(1.49) == '1,1,1' && c(1.5) == c(1.8) && c(1.5) != '1,1,1' && Ar.chargeCol('capacitor', 2.4)[1] < Ar.chargeCol('capacitor', 1.8)[1] && Ar.chargeCol('capacitor', 3)[1] < 0.15);
d = duel('capacitor'); d.me.hurtAt = d.S.t; const hp0 = d.me.hp; d.run(3.05, {fire: true}); const sv = {vent: d.me.vent, hp: d.me.hp, shots: d.S.stats.shots}; d.run(2.3, {fire: true}); const mid = {vent: d.me.vent, shots: d.S.stats.shots}; d.run(0.4, {fire: true}); const still = d.me.charge; d.run(0.1, {}); d.run(0.5, {fire: true}); d.run(0.1, {});
ok('12. held to 3 s it surges: 8 off its holder, no shot, 2.5 s of venting; it charges again only once the trigger has been let go', near(sv.vent, 2.5, 0.1) && near(hp0 - sv.hp, 8) && sv.shots == 0 && mid.shots == 0 && mid.vent > 0 && still == 0 && d.S.stats.shots == 1, {sv, mid, still, shots: d.S.stats.shots});
d = duel('capacitor'); d.me.hp = 3; d.me.sh = 0; d.run(3.1, {fire: true});
ok('13. a surge never kills its holder', d.me.state == 'alive' && d.me.hp == 1, d.me.hp);
d = duel('capacitor'); let n = 0, vented = false; for (; n < 12 && !vented; n++) { d.run(1.5, {fire: true}); d.run(0.1, {}); vented = d.me.vent > 0 }
ok('14. full shots one after another overheat it: vented after four or five', vented && n >= 4 && n <= 5, n);
d = duel('capacitor'); d.me.heat = 0.6; d.me.hotAt = d.S.t; d.run(0.55, {}); const h1 = d.me.heat; d.run(1, {});
ok('15. its heat stays 0.6 s, then bleeds away 15% a second', near(h1, 0.6) && near(d.me.heat, 0.6 - 0.15 * 0.95, 0.012), {h1, h2: d.me.heat});
d = duel('capacitor'); d.run(1, {fire: true}); d.run(1 / 30, {fire: true, swap: true}); d.run(0.6, {});
ok('16. changing weapon lets the charge go without a shot', d.me.weapon == 'pistol' && d.me.charge == 0 && d.S.stats.shots == 0);

/* ---- the gatlings, the coil, the weapon keys ---- */
d = duel('rotary'); d.run(0.55, {fire: true}); const spun = d.S.stats.shots; d.run(1, {fire: true});
ok('17. the rotary rifle fires only once it has spun up (0.6 s), then about fifteen a second', spun == 0 && d.S.stats.shots >= 12 && d.S.stats.shots <= 16, {spun, n: d.S.stats.shots});
d = duel('coil'); d.run(0.5, {fire: true}); const c0 = d.S.slugs.length; d.run(0.5, {fire: true}); d.run(1 / 30, {});
ok('18. the coil marksman charges for 0.8 s and throws its slug when let go, with a trail that shows where from', c0 == 0 && d.S.stats.shots == 1 && d.me.ammo.coil.mag == 4 && d.S.trails.length > 0 && d.S.trails[0].kind == 'coil', {mag: d.me.ammo.coil.mag, tr: d.S.trails.length});
d = duel('rockets'); const seq = []; for (let i = 0; i < 3; i++) { d.run(1 / 30, {swap: true}); seq.push(d.me.weapon); d.run(1, {}) } d.run(1 / 30, {pick: 'large'}); seq.push(d.me.weapon); d.run(1, {}); d.run(1 / 30, {pick: 'small'}); seq.push(d.me.weapon);
ok('19. the weapon key goes round the weapons carried; 1, 2 and 3 pick the primary, the sidearm and the heavy weapon', seq.join() == 'carbine,pistol,rockets,rockets,pistol', seq);

/* ---- slugs and rockets in the world ---- */
const drop = o => { const x = duel('rotary', Object.assign({pitch: 0.5}, o)); x.me.suit = Object.assign({}, x.me.suit, {w: Object.assign({}, x.me.suit.w, {rotary: Object.assign({}, x.me.suit.w.rotary, {hip: 0})})}); x.me.spin = 1; x.run(1 / 30, {fire: true}); const q = x.S.slugs[0]; let t = 1 / 30; while (!q.done && q.d < 120) { x.run(1 / 30, {}); t += 1 / 30 } return {y: q.y, v: Math.hypot(q.vx, q.vy, q.vz), d: q.d} };
const g1 = drop({g: 1, air: 0}), g2 = drop({g: 1.6, air: 0}), thick = drop({g: 1, air: 5}), none = drop({g: 1, air: 0});
ok('20. a slug falls further on a heavy world', g2.y < g1.y - 0.2, {g1, g2});
ok('21. and is slowed by thick air, not at all by none', thick.v < none.v * 0.75 && none.v > 300, {thick: thick.v, none: none.v});
const shootAt = (id, dz, hold) => { const x = duel(id); x.foe.x = x.me.x; x.foe.z = x.me.z - dz; x.foe.y = Fd.groundAt(x.foe.x, x.foe.z); x.foe.phase = 0; x.me.suit.w[id].hip = 0; const ey = x.me.y + 1.6, p = Math.atan2(x.foe.y + 1.1 - ey, dz); const I = {shotYaw: Math.PI, shotPitch: p}; x.run(hold, Object.assign({fire: true}, I)); x.run(1 / 30, I); x.run(1, {}); return x };
const cl = shootAt('coil', 20, 0.85);
ok('22. a coil slug hits what it meets: a full shot takes 60 of shield and 30 of armour', near(cl.foe.hp, 70, 1) && cl.S.events.some(e => e.type == 'hit' && e.id == cl.foe.id), {hp: cl.foe.hp, sh: cl.foe.sh});
const rk = shootAt('rockets', 20, 1 / 30);
ok('23. a rocket flies, trails smoke and blows up on them: terminated, no one to revive', rk.foe.state == 'dead' && rk.foe.termHow == 'explosive' && rk.S.events.some(e => e.type == 'boom' && e.what == 'rocket'), {st: rk.foe.state, how: rk.foe.termHow});
const wall = Fd.OBST.find(o => o.kind == 'bunker' && o.side == 'A'), wx = duel('rockets'); wx.me.x = wall.x; wx.me.z = wall.z + 14; wx.me.y = Fd.groundAt(wx.me.x, wx.me.z); wx.foe.x = wall.x; wx.foe.z = wall.z - 2.6; wx.foe.y = Fd.groundAt(wx.foe.x, wx.foe.z); wx.foe.phase = 0;
wx.run(1 / 30, {fire: true, shotYaw: Math.PI, shotPitch: -0.02}); wx.run(1.5, {});
ok('24. a bunker stops it, and shelters who is behind it from the blast', wx.S.events.some(e => e.type == 'boom') && wx.foe.state == 'alive' && wx.foe.hp == 100, {st: wx.foe.state, hp: wx.foe.hp, ev: wx.S.events.filter(e => e.type == 'boom')});
let passed = 0, flown = 0, fired = 0; for (let i = 0; i < 60; i++) { const x = duel('coil'); x.me.x = -40 + i * 1.3; x.me.z = 70; x.me.y = Fd.groundAt(x.me.x, 70); x.me.suit.w.coil.hip = 0; x.run(0.9, {fire: true, shotYaw: Math.PI + (i % 7 - 3) * 0.05, shotPitch: -0.03}); x.run(1 / 30, {shotYaw: Math.PI + (i % 7 - 3) * 0.05, shotPitch: -0.03}); fired += x.S.stats.shots; const q = x.S.slugs[0]; if (!q) continue;   /* (landed at once on what stood in front) */ flown++; for (let k = 0; k < 60 && !q.done; k++) { x.run(1 / 30, {}); if (!q.done && q.y < Fd.topAt(q.x, q.z) - 0.45) passed++ } }
ok('25. no slug passes through the ground or cover', fired == 60 && flown > 25 && passed == 0, {fired, flown, passed});

/* ---- the bots ---- */
const T = B.make({seed: 2, bots: true}), arm = s => T.units.filter(u => u.side == s).map(u => u.weapon).join();
ok('26. the bots carry the rotary rifle, the coil marksman and the capacitor rifle beside the carbine, the same on both sides, in the same suit', arm('A') == arm('B') && ['carbine', 'rotary', 'coil', 'capacitor'].every(w => arm('A').includes(w)) && T.units.every(u => u.suit.hp == 100 && u.suit.sh == 60), arm('A'));
while (T.t < 240 && !T.over) B.step(T); const kills = {}; for (const u of T.units) kills[B.primary(u.suit)] = (kills[B.primary(u.suit)] || 0) + u.pts.kills;
ok('27. and all of them tell in a battle', ['carbine', 'rotary', 'coil', 'capacitor'].every(w => kills[w] > 0), kills);

/* ---- models, sights ---- */
const okM = m => m && m.p.length && m.p.length % 9 == 0 && m.n.length == m.p.length && m.c.length == m.p.length / 3 * 4 && m.p.concat(m.n, m.c).every(Number.isFinite);
ok('28. a model for each, the gatlings\' barrels apart, the charged ones with their lights', Object.keys(A).every(id => Mo.GUNS[id] && okM(Mo.GUNS[id].mesh) && !!Mo.GUNS[id].barrels == !!A[id].spin && !!Mo.GUNS[id].lights == !!A[id].charge && !!Mo.GUNS[id].hip == (A[id].mount == 'large')) && okM(Mo.rocket()) && okM(Mo.puff([1, 1, 1])));
const cam = (id, o) => { const x = duel(id); return Vw.camera(x.S, x.me, Object.assign({yaw: 0, pitch: 0, side: 1}, o)) };
const mag = f => Math.tan(35 * Math.PI / 180) / Math.tan(f * Math.PI / 360);
ok('29. the scope at 4× as a scope view from either camera, the capacitor\'s optic at 2× in first person, the heavy weapons braced with hardly any zoom', cam('coil', {ads: 1}).scope && cam('coil', {ads: 1, fp: true}).scope && near(mag(cam('coil', {ads: 1}).fov), 4, 0.05) && near(mag(cam('capacitor', {ads: 1, fp: true}).fov), 2, 0.05) && !cam('coil', {}).scope && cam('rockets', {ads: 1}).fov == 58 && cam('carbine', {ads: 1}).fov == 52);
ok('30. recoil: 40% less aimed for every weapon; the coil\'s the largest of the primaries and the slowest to settle, the needle\'s almost none', Object.values(A).every(a => near(a.kickAds / a.kick, 0.6, 1e-6)) && by('medium').every(id => id == 'coil' || (A[id].kick < A.coil.kick && A[id].settle > A.coil.settle)) && A.needle.kick < A.carbine.kick / 5);
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
