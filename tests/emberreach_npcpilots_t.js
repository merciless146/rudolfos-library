/* Ember Reach's NPC pilots' self-preservation and the mass lock from ships and asteroids (0.7.8), in node:
   combat.js senseOf / think's sense (dodging the guns on them, flying round other ships, their time on target,
   fleeing when nearly dead or disarmed), by the player's difficulty; masslock.js. And the Rookie pilots' aim no longer
   moves their target.
     node tests/emberreach_npcpilots_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-emberreach/www'), req = n => require(path.join(DIR, n));
const C = req('combat.js'), Fl = req('flight.js'), S = req('ships.js'), O = req('outfit.js'), ML = req('masslock.js'), M = req('modules.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647 };
const hull = id => S.ships().find(h => h.id == id);
/* a ship at p facing along +z (or turned to face `at`) */
function ship(id, p, at) { const h = hull(id), s = Fl.create(h, {p, q: [0, 0, 0, 1], v: [0, 0, 0]}); s.radius = Math.max(2, h.length / 2); if (at) { const d = at.map((v, i) => v - p[i]), l = Math.hypot(...d); s.q = require(path.join(DIR, 'scene.js')).lookRotation(d.map(v => v / l), [0, 1, 0]) } return {s, cs: C.state(O.derive(h)), ship: h, ai: {mode: 'attack', base: 'attack', fleeAt: 0.15}} }
try {
	const me = ship('shrike', [0, 0, 0]), gunner = ship('pike', [0, 0, -1000], [0, 0, 0]), away = ship('pike', [0, 0, -1000], [0, 0, -5000]), far = ship('pike', [0, 0, -4000], [0, 0, 0]);
	const a = C.senseOf(me.s, [gunner.s], [], 1), b = C.senseOf(me.s, [away.s], [], 1), c = C.senseOf(me.s, [far.s], [], 1);
	ok('1. a pilot sees an enemy\'s nose held on it within 3 km, not one looking away or farther off; and where its enemies are', a.threat && a.threat.n == 1 && !b.threat && !c.threat && a.from && a.from[2] == -1000);
	/* a ship ahead, closing at 200 m/s, 300 m off: everyone sees it; 600 m off: only a better pilot, who looks further ahead */
	const block = d => { const o = ship('pike', [0, 0, d]); o.s.v = [0, 0, -200]; return o.s };
	const r5 = C.senseOf(me.s, [], [block(300)], 0.75), r9 = C.senseOf(me.s, [], [block(600)], 0.75), a9 = C.senseOf(me.s, [], [block(600)], 1.25), op = (() => { const o = block(300); o.v = [0, 0, 200]; return C.senseOf(me.s, [], [o], 1.25) })();
	ok('2. a ship it\'s closing on is one to fly round; a better pilot sees it sooner; one drawing away isn\'t', r5.avoid && !r9.avoid && a9.avoid && !op.avoid);
	ok('3. by difficulty: an Admiral\'s pilots notice guns on them sooner and dodge likelier than a Pilot\'s, a Rookie\'s less', C.dodgeOdds(0.75) < C.dodgeOdds(1) && C.dodgeOdds(1) < C.dodgeOdds(1.25) && C.reactOf(0.75) > C.reactOf(1) && C.reactOf(1) > C.reactOf(1.25));
	/* dodging: a target off to the side (not its shot), guns on it: over many pilots, about dodgeOdds of them break */
	const dodged = k => { let n = 0; for (let i = 1; i <= 200; i++) { const x = ship('shrike', [0, 0, 0]), tgt = {p: [800, 0, 600], v: [0, 0, 0], r: 12}, sense = {threat: {n: 1, p: [0, 0, -1000]}, from: null, avoid: null}, rnd = seeded(i * 7919);
		for (let t = 0; t <= 1; t += 1 / 30) C.think(x, tgt, null, t, rnd, k, true, sense); if (x.ai.jinkUntil > 0) n++ } return n / 200 };
	const d75 = dodged(0.75), d1 = dodged(1), d125 = dodged(1.25);
	ok('4. under the guns, pilots break hard, Admirals\' most and Rookies\' least', d75 < d1 && d1 < d125 && Math.abs(d1 - C.dodgeOdds(1)) < 0.15, {d75, d1, d125});
	/* pressing: its own shot lined up, shields up, one gun on it: a Pilot's holds its fire line; a Rookie's still dodges */
	const press = k => { let n = 0; for (let i = 1; i <= 100; i++) { const x = ship('shrike', [0, 0, 0]), tgt = {p: [0, 0, 900], v: [0, 0, 0], r: 12}, sense = {threat: {n: 1, p: [0, 0, 1000]}, from: null, avoid: null}, rnd = seeded(i * 104729);
		for (let t = 0; t <= 1; t += 1 / 30) C.think(x, tgt, null, t, rnd, k, true, sense); if (x.ai.jinkUntil > 0) n++ } return n };
	const p1 = press(1), p75 = press(0.75);
	ok('5. with its own shot lined up a good pilot holds it rather than dodge; a Rookie breaks off anyway', p1 == 0 && p75 > 0, {p1, p75});
	const big = ship('bulwark', [0, 0, 0]); for (let t = 0; t <= 1; t += 1 / 30) C.think(big, {p: [800, 0, 600], v: [0, 0, 0], r: 12}, null, t, seeded(3), 1.25, true, {threat: {n: 3, p: [0, 0, -1000]}});
	ok('6. a heavy ship doesn\'t try to dodge (it can\'t)', !(big.ai.jinkUntil > 0));
	/* flying round: a ship dead ahead and its target beyond: it turns off its line */
	const fr = ship('shrike', [0, 0, 0]), clear = C.think(fr, {p: [0, 0, 3000], v: [0, 0, 0], r: 12}, null, 0, seeded(5), 1, true, {threat: null, from: null, avoid: {p: [0, 0, 300], r: 15}}), straight = C.think(ship('shrike', [0, 0, 0]), {p: [0, 0, 3000], v: [0, 0, 0], r: 12}, null, 0, seeded(5), 1, true, {threat: null, from: null, avoid: null});
	ok('7. a ship in its way: it steers round it (and holds fire while it does)', Math.abs(clear.pitch) + Math.abs(clear.yaw) > 0.2 && Math.abs(straight.pitch) + Math.abs(straight.yaw) < 0.05 && !clear.fire, {clear, straight});
	/* time on target: a good pilot, target well off its nose and close, eases the throttle to turn tighter */
	const cn = k => C.think(ship('shrike', [0, 0, 0]), {p: [600, 0, -200], v: [0, 0, 0], r: 12}, null, 0, seeded(9), k, true, {threat: null, from: null, avoid: null}).throttle;
	ok('8. in a close turning fight a good pilot comes off the throttle to turn inside; a Rookie doesn\'t', cn(1) <= C.PILOT.corner && cn(0.75) > C.PILOT.corner, {pilot: cn(1), rookie: cn(0.75)});
	/* fleeing: nearly dead, or with no working gun */
	const hurt = ship('pike', [0, 0, 0]); hurt.cs.hull = hurt.cs.hullMax * 0.1;
	const run = C.think(hurt, {p: [0, 0, 1000], v: [0, 0, 0], r: 12}, null, 0, seeded(4), 1, true, {threat: null, from: [0, 0, 1000], avoid: null});
	const dis = ship('pike', [0, 0, 0]); dis.cs.fit.modules.filter(m => m.id == 'weapons' || (m.kind || m.type) == 'weapons').forEach(m => m.hp = 0);
	const disOk = C.disarmed(dis.cs); C.think(dis, {p: [0, 0, 1000], v: [0, 0, 0], r: 12}, null, 0, seeded(4), 1, true, {threat: null, from: null, avoid: null});
	const dry = ship('spur', [0, 0, 0]); dry.cs.load.guns.forEach(g => { if (g.ammo != null) g.ammo = 0 });
	const brave = ship('pike', [0, 0, 0]); brave.ai.fleeAt = 0; brave.cs.load.guns.forEach(g => g.ammo = 0); C.think(brave, {p: [0, 0, 1000], v: [0, 0, 0], r: 12}, null, 0, seeded(4), 1, true, {threat: null, from: null, avoid: null});
	ok('9. nearly dead it flees, away from its enemies, full throttle, not firing', hurt.ai.mode == 'flee' && run.throttle == 1 && !run.fire && (Math.abs(run.pitch) + Math.abs(run.yaw) > 0.5));
	ok('10. with no gun it can fire (the weapons out, or the ammunition gone) it flees; a ship that never runs (a sentinel) stays', disOk && dis.ai.mode == 'flee' && C.disarmed(dry.cs) && brave.ai.mode == 'attack');
	/* the Rookie's wander no longer moves its target */
	const tp = [0, 0, 900], rk = ship('shrike', [0, 0, 0]); for (let t = 0; t < 3; t += 1 / 30) C.think(rk, {p: tp, v: [0, 0, 0], r: 12}, null, t, seeded(11), 0.75, false);
	ok('11. a Rookie pilot\'s wandering aim leaves its target where it is (it used to move it, the player\'s ship included)', tp[0] == 0 && tp[1] == 0 && tp[2] == 900, tp);
	/* mass lock */
	const at = (size, d, r) => ({p: [d, 0, 0], size, radius: r || 10, name: size});
	const lone = ML.level([0, 0, 0], [at('S', 2000)]), heavy = ML.level([0, 0, 0], [1, 2, 3].map(() => at('L', 1500, 70))), one = ML.level([0, 0, 0], [at('L', 1000, 70)]), cap = ML.level([0, 0, 0], [at('Capital', 4000, 1000)]);
	ok('12. mass lock grows with the size and number of ships: a lone fighter 2 km off doesn\'t slow a jump; one L ship 1 km off does; three, or a capital ship, block it', lone.factor == 1 && one.factor > 2 && !one.blocked && heavy.blocked && cap.blocked, {lone: lone.level, one: one.level, heavy: heavy.level, cap: cap.level});
	const rocks = Array.from({length: 12}, (_, i) => ({pos: [Math.cos(i) * 1500, Math.sin(i) * 1500, 0], radius: 120})), field = ML.level([0, 0, 0], [], rocks), small = ML.level([0, 0, 0], [], [{pos: [800, 0, 0], radius: 30}]);
	ok('13. asteroids lock the same way: a dense field\'s big rocks slow or stop a jump; one small rock barely', field.level > 4 && small.factor < 1.1 && field.rocks == 12, {field: field.level, small: small.level});
	ok('14. the lock\'s refusal names what holds the ship', /Mass locked by 3 ships nearby \(the heaviest: L\)/.test(ML.why(heavy)), ML.why(heavy));
	ok('15. a lock slows a charge half again for each point over 1, and stops it at 10', ML.factor(0.5) == 1 && ML.factor(3) == 2 && ML.level([0, 0, 0], [at('Capital', 0, 0)]).blocked);
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
