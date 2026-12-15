/* Rifthelm: Flashpoint 0.3.0's suits, without a browser (docs/plan-flashpoint.md Parts 2 and 2c; Stage B, item 7):
   the nine frames and their modules, a suit's numbers from them, the power cell's watts, tiers and makers and their
   variants, standing opening the tiers, the stock used up as clones are lost, the mercenary's fittings saved and
   loaded, and the suit in the battle (armour and shield, the stock running out, the cloak, the medical kit, the
   nanohive and the repair tool).
     node tests/flashpoint_gear_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Gr = require(W + '/flashpoint/fp-gear.js'), B = require(W + '/flashpoint/fp-battle.js'), M = require(W + '/flashpoint/merc.js'), F = require(W + '/factions.js'), G = require(W + '/galaxy.js');
const I = require(W + '/i18n.js'), FS = require(W + '/flashpoint/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const clone = o => JSON.parse(JSON.stringify(o));

/* ---- frames and modules ---- */
const FR = Gr.FRAMES, ids = Object.keys(FR);
ok('1. nine frames: light, medium and heavy, each for assault, scout and support; a sidearm and a primary mount on each, a heavy weapon\'s on heavy frames only',
	ids.length == 9 && ['light', 'medium', 'heavy'].every(s => ['assault', 'scout', 'support'].every(r => FR[s + '-' + r])) && ids.every(id => FR[id].mounts.includes('small') && FR[id].mounts.includes('medium') && FR[id].mounts.includes('large') == (FR[id].size == 'heavy')), ids);
ok('2. heavier frames carry more armour and run slower; light frames jump higher', FR['heavy-assault'].hp > FR['medium-assault'].hp && FR['medium-assault'].hp > FR['light-assault'].hp && FR['heavy-assault'].speed < FR['medium-assault'].speed && FR['medium-assault'].speed < FR['light-assault'].speed && FR['light-scout'].jump > FR['heavy-scout'].jump);
const cats = {}; for (const [id, m] of Object.entries(Gr.MODS)) (cats[m.cat] = cats[m.cat] || []).push(id);
ok('3. the modules of the plan\'s table: seven cores, four internal, six utility, and the weapons for the mounts; each with a name, a price, a draw and a line of text',
	Gr.CORES.length == 7 && Gr.CORES.every(c => Gr.MODS[c].cat == 'core') && cats.internal.length == 4 && cats.utility.length == 6 && cats.weapon.length >= 2 && Object.values(Gr.MODS).every(m => m.name && m.text && m.price > 0 && m.draw >= 0 && m.vary.length >= 2), cats);
const std = Gr.derive(Gr.stockFit('medium-assault')), same = Object.keys(B.SUIT0).every(k => k == 'w' ? ['carbine', 'pistol'].every(w => JSON.stringify(Object.entries(B.SUIT0.w[w]).sort()) == JSON.stringify(Object.entries(std.w[w]).sort())) : B.SUIT0[k] === std[k]);
ok('4. the medium assault frame\'s stock fit in Standard gear is 0.1.0\'s soldier (100 armour, 60 shield, two grenades, four doses, the carbine and pistol as they were), which the bots wear', same, {std, SUIT0: B.SUIT0});
const stocks = ids.map(id => [id, Gr.derive(Gr.stockFit(id))]);
ok('5. every frame\'s stock fit is within its power cell, and can be worn', stocks.every(([, d]) => d.ok && d.power.draw <= d.power.cap), stocks.map(([id, d]) => [id, d.power, d.errors]));
ok('6. heavy frames carry no nanite injector (light and medium only); a support frame there carries the repair tool instead', stocks.every(([id, d]) => (FR[id].size == 'heavy') == (d.inj == 0)) && Gr.derive(Gr.stockFit('heavy-support')).repair > 0);

/* ---- the suit's numbers ---- */
const base = Gr.stockFit('medium-assault');
const over = Gr.put(Gr.put(Gr.put(base, 'internal.2', Gr.ref('emitter')), 'internal.3', Gr.ref('emitter')), 'utility.0', Gr.ref('nanohive')), dOver = Gr.derive(over);
ok('7. the power cell: modules that draw more than its watts keep the fitting from being worn', !dOver.ok && dOver.errors.includes('power') && dOver.power.draw > dOver.power.cap, dOver.power);
const plated = Gr.put(base, 'internal.2', Gr.ref('plate')), dP = Gr.derive(plated);
ok('8. an armour plate adds armour and 6 kg, and what\'s carried slows the soldier', dP.hp == std.hp + 28 && dP.mass == std.mass + 6 && dP.speed < std.speed, {hp: dP.hp, mass: dP.mass, speed: dP.speed});
const heavyInj = Gr.put(Gr.stockFit('heavy-assault'), 'utility.0', Gr.ref('injector')), medCloak = Gr.put(base, 'utility.0', Gr.ref('cloak'));
ok('9. a nanite injector on a heavy frame, or a cloak on anything but a light one, is refused', Gr.derive(heavyInj).errors.includes('injector') && Gr.derive(medCloak).errors.includes('cloak') && Gr.derive(Gr.stockFit('light-scout')).cloak > 0);

/* ---- tiers and makers ---- */
ok('10. four tiers: Standard ×1, Advanced ×1.15, Prototype ×1.3, Contraband ×1.45', Gr.TIER_IDS.join() == 'std,adv,pro,cb' && Gr.TIERS.std.k == 1 && Gr.TIERS.adv.k == 1.15 && Gr.TIERS.pro.k == 1.3 && Gr.TIERS.cb.k == 1.45);
const MK = Gr.makers(), corps = MK.filter(m => m.kind == 'corp'), K = G.clusters();
ok('11. the makers: every great power, and three corporations a cluster, each based in a great power of its own cluster (whose standing it follows); the same every time',
	MK.filter(m => m.kind == 'power').length == F.majors().length && corps.length == 3 * K.length && corps.every(c => F.byId(c.power).cluster == c.cluster) && new Set(corps.map(c => c.name)).size == corps.length
	&& JSON.stringify(corps.map(c => c.name)) == JSON.stringify(require(W + '/flashpoint/fp-gear.js').makers().filter(m => m.kind == 'corp').map(c => c.name)), corps.map(c => c.name + ' @' + c.power));
let worst = 0, allBetter = 0, n = 0;
for (const mk of MK) for (const id of Object.keys(Gr.MODS).concat(ids)) { if (!Gr.makes(mk, id)) continue; const v = Gr.variant(mk.id, id), xs = Object.values(v).map(x => x - 1); n++;
	worst = Math.max(worst, ...xs.map(Math.abs)); if (xs.every(x => x > 1e-9)) allBetter++ }
ok('12. a maker\'s variant moves each strength within ±8%, traded: no variant is better at everything', n > 300 && worst <= 0.08 + 1e-9 && allBetter == 0 && JSON.stringify(Gr.variant(MK[0].id, 'carbine')) == JSON.stringify(Gr.variant(MK[0].id, 'carbine')), {n, worst, allBetter});
const avg = (tier, id, stat) => { const v = MK.filter(m => Gr.makes(m, id)).map(m => Gr.K(Gr.ref(id, tier, m.id), stat)); return v.reduce((a, x) => a + x, 0) / v.length };
ok('13. a tier above is stronger on the whole: Advanced and Prototype plates, emitters and carbines, over the makers', avg('adv', 'plate', 'hp') > 1.1 && avg('pro', 'plate', 'hp') > avg('adv', 'plate', 'hp') && avg('adv', 'carbine', 'dmg') > 1.08 && avg('pro', 'emitter', 'sh') > 1.2);
const home = F.majors()[0].id;
ok('14. standing opens the tiers with the maker\'s power: Standard unless Hostile, Advanced at Friendly, Prototype at Allied; Contraband is never sold',
	Gr.opens({[home]: 0}, home, 'std') && !Gr.opens({[home]: -600}, home, 'std') && !Gr.opens({[home]: 99}, home, 'adv') && Gr.opens({[home]: 100}, home, 'adv') && !Gr.opens({[home]: 499}, home, 'pro') && Gr.opens({[home]: 500}, home, 'pro') && !Gr.opens({[home]: 1000}, home, 'cb')
	&& (() => { const c = corps[0]; return Gr.opens({[c.power]: 120}, c.id, 'adv') && !Gr.opens({[c.power]: 50}, c.id, 'adv') })());
const pr = id => Gr.price(Gr.ref(id, 'adv', home));
ok('15. prices (SU): a frame 250 to 350, a weapon 40 to 200, a module 30 to 75, as Advanced; Prototype three times', ids.every(id => pr(id) >= 250 && pr(id) <= 350) && cats.weapon.every(id => pr(id) >= 40 && pr(id) <= 200) && cats.internal.concat(cats.utility, Gr.CORES).every(id => pr(id) >= 30 && pr(id) <= 75) && Gr.price(Gr.ref('carbine', 'pro', home)) == 3 * pr('carbine') && Gr.price(Gr.ref('carbine')) == 0);

/* ---- stock ---- */
const st0 = Gr.starting(home), adv = st0.fits[1];
ok('16. a new mercenary\'s gear: a Standard fitting, and five clones\' worth of an Advanced one from a maker at home', st0.fits.length == 2 && Gr.clones(st0.fits[0], st0.stock) == Infinity && Gr.clones(adv, st0.stock) == 5 && Object.keys(st0.stock).every(k => /\|adv\|/.test(k) && k.endsWith('|' + home)) && Gr.derive(adv).hp > std.hp && Gr.derive(adv).ok, st0.stock);
const stock = clone(st0.stock), used = Gr.use(adv, stock, 2);
ok('17. a clone lost uses up one copy of each item above Standard it wore: two lost, three clones\' worth left', Gr.clones(adv, stock) == 3 && Object.values(used).every(x => x == 2) && Object.keys(used).length == 4, {used, stock});
Gr.use(adv, stock, 9); const eff = Gr.effective(adv, stock);
ok('18. once the stock is gone the fitting falls back to the Standard item in each slot, and nothing more is used', Object.keys(stock).length == 0 && Gr.refs(eff).every(([, r]) => r.tier == 'std') && Gr.derive(eff).hp == std.hp && JSON.stringify(Gr.use(adv, stock, 1)) == '{}');
const part = clone(st0.stock); delete part[Gr.key(adv.mounts.medium)]; const e2 = Gr.effective(adv, part);
ok('19. one item run out falls back alone: the carbine Standard, the rest still Advanced', e2.mounts.medium.tier == 'std' && e2.frame.tier == 'adv' && e2.internal[0].tier == 'adv' && Gr.clones(adv, part) == 0);

/* ---- fittings kept ---- */
const toLight = Gr.put(Gr.stockFit('heavy-assault'), 'frame', Gr.ref('light-scout'));
ok('20. a new frame keeps what still fits: the slots sized to it, the heavy weapon\'s mount gone', toLight.frame.id == 'light-scout' && toLight.internal.length == FR['light-scout'].internal && toLight.utility.length == FR['light-scout'].utility && toLight.mounts.large == null);
const junk = {name: '<b>x</b>', frame: {id: 'medium-assault', tier: 'adv', maker: 'nobody'}, cores: {cell: {id: 'servos'}}, internal: [{id: 'carbine'}, {id: 'plate', tier: 'pro', maker: home}, 5], utility: 'no', mounts: {medium: {id: 'pistol'}, large: {id: 'carbine'}}};
const cj = Gr.clean(junk);
ok('21. a fitting from a save is checked: an unknown maker\'s frame refused, a misplaced module dropped, a weapon only in its own mount, the name cleaned', Gr.clean(junk) === null && (() => { junk.frame = {id: 'medium-assault'}; const c = Gr.clean(junk); return c && c.cores.cell.id == 'cell' && c.internal[0] == null && c.internal[1].tier == 'pro' && c.internal[2] == null && c.mounts.medium.id == 'carbine' && c.mounts.large == null && !/[<>]/.test(c.name) })());
const m = M.make('m1', home, {name: 'Kade', diff: 'pilot'}, 200);
const old = clone(m); delete old.fits; delete old.fit; delete old.stock;
const um = M.unpack(old), rt = M.unpack(clone(m));
ok('22. the mercenary keeps their fittings and stock; one saved before 0.3.0 is given the starting gear when they load', m.fits.length == 2 && m.fit == 1 && um && um.fits.length == 2 && Gr.clones(M.fitting(um), um.stock) == 5 && rt && JSON.stringify(rt.fits) == JSON.stringify(m.fits) && JSON.stringify(rt.stock) == JSON.stringify(m.stock));
const bad = clone(m); bad.stock = {'carbine|adv|nobody': 4, 'plate|std|': 3, 'zzz|adv|x': 1, [Gr.key(adv.frame)]: 2.7, [Gr.key(adv.internal[0])]: -1}; bad.fits = bad.fits.concat(bad.fits, bad.fits, bad.fits); bad.fit = 40;
const ub = M.unpack(bad);
ok('23. a save\'s stock keeps only known items above Standard, in whole copies; at most six fittings, the one worn within them', ub && JSON.stringify(ub.stock) == JSON.stringify({[Gr.key(adv.frame)]: 2}) && ub.fits.length == 6 && ub.fit == 0, ub && {stock: ub.stock, n: ub.fits.length, fit: ub.fit});

/* ---- the suit in the battle ---- */
const run = (S, secs, I) => { for (let i = 0; i < secs * 30; i++) B.step(S, typeof I == 'function' ? I(i) : I) };
const heavy = Gr.derive(Gr.stockFit('heavy-assault'));
let S = B.make({seed: 5, suit: heavy}); let me = B.player(S);
ok('24. the player wears their suit in the battle (a heavy frame: its armour, shield and grenades; no injector); the bots wear 0.1.0\'s frame', me.hp == heavy.hp && me.sh == heavy.sh && me.nades == heavy.nades && me.inj == 0 && S.units.filter(u => u.bot).every(u => u.suit.hp == 100 && u.hp == 100 && u.suit.frame == 'medium-assault'));
const advD = Gr.derive(adv), stdD = Gr.derive(Gr.effective(adv, {}));
S = B.make({seed: 7, suit: advD, clones: 1, suitStd: stdD}); me = B.player(S);
const kill = () => { me.hurtAt = -99; me.sh = 0; me.hp = 1; S.bolts.push({side: 'B', x0: me.x, y0: 1, z0: me.z, x1: me.x, y1: 1, z1: me.z, t0: S.t - 1, dur: 0, target: me.id, head: true, from: 'B0', dmg: 50, w: 'carbine'}); B.step(S, {}) };
kill(); const lost1 = me.lost, st1 = me.state; run(S, 12, {spawn: 'relay'});
ok('25. a clone lost is counted; with its stock gone, the next clone wears the Standard gear, and the radio says so', lost1 == 1 && st1 == 'dead' && me.state == 'alive' && me.suit === stdD && me.hp == stdD.hp && S.events.some(e => e.type == 'stockout' && e.id == me.id), {lost1, st1, state: me.state, hp: me.hp});
const ls = Gr.derive(Gr.stockFit('light-scout'));
S = B.make({seed: 9, suit: ls}); me = B.player(S); const foe = S.units.find(u => u.side == 'B');
foe.x = me.x + 12; foe.z = me.z; run(S, 2, {crouch: true, yaw: me.yaw, pitch: 0});
const cl = me.cloaked, seenCl = B.sightOf(S, me); run(S, 0.2, {crouch: false, mz: 1, yaw: me.yaw, pitch: 0});
ok('26. the cloak: crouched and still, a light scout fades (seen only within 6 m) while the battery lasts; moving ends it', cl && seenCl == 6 && !me.cloaked && me.cloakE < ls.cloak, {cl, seenCl, now: me.cloaked, e: me.cloakE});
const mk = Gr.derive(Gr.put(base, 'internal.2', Gr.ref('medkit')));
S = B.make({seed: 11, suit: mk}); me = B.player(S); me.hp = 50; me.hurtAt = S.t; run(S, 5, {}); const h5 = me.hp; run(S, 3, {});
ok('27. the medical kit mends armour 6 s after the last hit, never past the suit\'s', h5 == 50 && me.hp > 50 && me.hp <= mk.hp, {h5, h: me.hp});
const hv = Gr.derive(Gr.stockFit('light-support'));
S = B.make({seed: 13, suit: hv}); me = B.player(S); const mate = S.units.find(u => u.side == 'A' && u != me); mate.x = me.x + 1.5; mate.z = me.z; mate.ammo.carbine.res = 0; me.ammo.carbine.res = 10;
for (let i = 0; i < 8.5 * 30; i++) { mate.x = me.x + 1.5; mate.z = me.z; B.step(S, {}) }
ok('28. the nanohive refills the rounds of its holder and those near them, a magazine at a time', me.ammo.carbine.res > 10 && mate.ammo.carbine.res >= 32, {me: me.ammo.carbine.res, mate: mate.ammo.carbine.res});
const rp = Gr.derive(Gr.stockFit('heavy-support'));
S = B.make({seed: 15, suit: rp}); me = B.player(S); const hurtMate = S.units.find(u => u.side == 'A' && u != me); hurtMate.x = me.x + 1.2; hurtMate.z = me.z; hurtMate.hp = 40; hurtMate.hurtAt = S.t; hurtMate.goal = [hurtMate.x, hurtMate.z]; hurtMate.goalAt = 1e9;
for (let i = 0; i < 30; i++) { hurtMate.x = me.x + 1.2; hurtMate.z = me.z; B.step(S, {use: true, yaw: me.yaw, pitch: 0}) }
ok('29. the repair tool: Use held beside a hurt ally mends their armour', hurtMate.hp > 40 + rp.repair * 0.8 && me.repairing == hurtMate.id, {hp: hurtMate.hp, rep: rp.repair});

/* ---- strings ---- */
const langs = I.LANGS.slice(1).map(l => l[0]), gaps = Object.keys(Gr.NAMES).filter(en => !FS[en] || langs.some(l => !FS[en][l]));
ok('30. every frame\'s, module\'s and tier\'s name and line in Rudolf OS\'s nine languages', !gaps.length, gaps);
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
