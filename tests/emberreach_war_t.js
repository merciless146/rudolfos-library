/* Ember Reach's war fights between ships neither of them the player's (0.7.8: combat.js think's `war`), in node: two
   wings of two navy ships each, from 5 km apart, flown by the game's own AI and guns for 90 s. Before, they passed
   once and then chased each other's tails a few hundred metres apart, all but never firing. Now: a light pilot who
   can't bring its nose round breaks away and comes back for another pass, the other firing at it as it goes; a heavy
   one closes, slows and turns its guns on the target; each fires once its target fills its sights; and a wing piles
   onto a ship whose shields are down. And the three sizes of fight (encounters.js warFight) and their waves.
     node tests/emberreach_war_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-emberreach/www'), req = n => require(path.join(DIR, n));
const C = req('combat.js'), Fl = req('flight.js'), S = req('ships.js'), O = req('outfit.js'), En = req('encounters.js'), F = req('factions.js'), Tr = req('trade.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647 };
const sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a);
function fight(war, seed) {
	const rnd = seeded(seed), hulls = S.ships().filter(h => h.who.includes('navy') && h.size == 'L'), DT = 1 / 30, ships = [];
	for (let side = 0; side < 2; side++) for (let i = 0; i < 2; i++) {
		const h = hulls[(i * 3 + side) % hulls.length], sg = side ? 1 : -1, p = [sg * 2500, (i - 0.5) * 200, 0];
		const s = Fl.create(h, {p, q: [Math.cos(sg * Math.PI / 4), 0, Math.sin(sg * Math.PI / 4), 0], v: [0, 0, 0]}); s.radius = Math.max(2, h.length / 2);
		const cs = C.state(O.derive(h)); cs.id = 's' + side + i;
		ships.push({id: cs.id, side, s, cs, ai: {mode: 'attack', base: 'attack', fleeAt: 0.15}, foe: null, next: 0});
	}
	const shots = []; let dealt = 0, close = 0, n = 0, fires = 0;
	const realRandom = Math.random; Math.random = rnd;
	try {
		for (let t = 0; t < 90; t += DT) {
			for (const x of ships) { if (x.cs.dead) continue; C.track(x.s, DT); C.tick(x.cs, t, DT) }
			for (const x of ships) {
				if (x.cs.dead) continue;
				if (t >= x.next) { x.next = t + 0.7 + rnd() * 0.6; let best = null, bd = 25000; for (const o of ships) if (o.side != x.side && !o.cs.dead) { const d = len(sub(o.s.p, x.s.p)) * (war ? 0.35 + 0.65 * o.cs.shield / o.cs.shieldMax : 1); if (d < bd) { bd = d; best = o } } x.foe = best }
				const f = x.foe && !x.foe.cs.dead ? x.foe : null, tgt = f && {p: f.s.p, v: f.s.v, a: f.s.acc, heat: f.cs.heat, id: f.id, r: f.s.radius, ext: !!f.ai.ext};
				const c = C.think(x, tgt, null, t, rnd, 1, war && !!tgt);
				Fl.step(x.s, {pitch: c.pitch, yaw: c.yaw, roll: c.roll, throttle: c.throttle, strafe: [0, 0], thrust: 0}, DT, null);
				if (tgt) { const d = len(sub(tgt.p, x.s.p)); n++; if (d < 400) close++; if (c.fire) fires++; if (c.fire && d < 3500) C.fire(x.cs, x.s, t, tgt, shots) }
			}
			const hits = C.stepProjectiles(shots, ships.filter(x => !x.cs.dead).map(x => ({id: x.id, s: x.s, cs: x.cs})), DT, []);
			for (const h of hits) { const x = ships.find(y => y.id == h.ship.id), out = C.damage(x.cs, h.proj.dmg, h.proj.kind, t, rnd); dealt += out.shield + out.hull }
		}
	} finally { Math.random = realRandom }
	return {dealt: Math.round(dealt), close: +(close / Math.max(1, n)).toFixed(2), fire: +(fires / Math.max(1, n)).toFixed(2), left: ships.map(x => x.cs.dead ? 'x' : Math.round(100 * (x.cs.hull + x.cs.shield) / (x.cs.hullMax + x.cs.shieldMax))).join(',')};
}
try {
	const before = [1, 2, 3].map(s => fight(false, s * 7919)), after = [1, 2, 3].map(s => fight(true, s * 7919)), sum = a => a.reduce((t, x) => t + x.dealt, 0);
	ok('1. a war fight deals several times the damage it used to (three seeds, 90 s each)', sum(after) > 2.5 * sum(before), {before: before.map(x => x.dealt), after: after.map(x => x.dealt)});
	const mean = a => a.reduce((t, x) => t + x.fire, 0) / a.length;
	ok('2. and has its guns on its target far more of the time', mean(after) > mean(before) * 1.5, {before: before.map(x => x.fire), after: after.map(x => x.fire)});
	const again = fight(true, 7919);
	ok('3. the same seed gives the same fight', JSON.stringify(again) == JSON.stringify(after[0]), {again, first: after[0]});
	ok('4. the war tactics are only for two ships neither the player\'s nor the wing\'s; a duel\'s pilot gets no sense and an even skill', require('fs').readFileSync(path.join(DIR, 'play.js'), 'utf8').includes('game.duel ? 1 : Cr.skill(game.P), !!tgt && f != ME && !n.duel && f.member == null, n.duel ? null : senseOf(n, f));') && !/C\.think\([^)]*war/.test(require('fs').readFileSync(path.join(DIR, 'duel.js'), 'utf8')));
	/* the three sizes of fight */
	const home = F.majors()[0], pl = Tr.newPlayer(home.id), w = F.wars().find(w => w.a == home.id || w.b == home.id) || F.wars()[0], seen = {encounter: [], skirmish: [], battle: []};
	for (let d = 200; d < 700; d++) for (const sys of w.systems) { const f = En.warFight(sys.star, d, pl, 0); if (f && seen[f.size].length < 30) seen[f.size].push(f) }
	const SZ = ['XS', 'S', 'M', 'L', 'XL', 'Capital'], top = f => Math.max(...f.start.concat(...f.waves.map(x => x.ships)).map(x => SZ.indexOf(x.ship.size)));
	ok('5. all three sizes happen at a war\'s systems', seen.encounter.length && seen.skirmish.length && seen.battle.length, Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, v.length])));
	ok('6. an encounter: two or three light ships a side (XS to M), and nobody else comes', seen.encounter.every(f => f.start.length >= 4 && f.start.length <= 6 && top(f) <= 2 && !f.waves.length));
	ok('7. a skirmish: five to seven a side up to L, never a capital ship, and a wave or more of reinforcements', seen.skirmish.every(f => f.start.length >= 10 && f.start.length <= 14 && top(f) <= 3 && f.waves.length >= 1));
	ok('8. a battle: upwards of 40 ships from the start, up to XL, sometimes capital ships, and several waves', seen.battle.every(f => f.start.length >= 40 && f.waves.length >= 4) && seen.battle.some(f => f.start.some(x => x.ship.size == 'Capital')) && seen.battle.every(f => f.start.filter(x => x.ship.size == 'Capital').length <= 2));
	const B = seen.battle[0], span = Math.max(...B.start.map(x => Math.hypot(...x.off))), E0 = seen.encounter[0], espan = Math.max(...E0.start.map(x => Math.hypot(...x.off)));
	ok('9. a battle is spread over many km; an encounter is close together', span > 8000 && espan < 3500, {span: Math.round(span), espan: Math.round(espan)});
	const wv = B.waves[0], other = B.sides.find(x => x != wv.side);
	ok('10. reinforcements: a battle kept above 40 ships, a side kept to its cap, and none once the other side is gone', En.warWave(B, wv, {[wv.side]: 15, [other]: 15}).length == wv.ships.length && En.warWave(B, wv, {[wv.side]: 25, [other]: 25}).length == 0 && En.warWave(B, wv, {[wv.side]: 3, [other]: 0}).length == 0 && En.warWave(seen.encounter[0], wv, {[wv.side]: 1, [other]: 1}).length == 0);
	ok('11. the same star, day and visit give the same fight', JSON.stringify(En.warFight(w.systems[0].star, 300, pl, 2)) == JSON.stringify(En.warFight(w.systems[0].star, 300, pl, 2)));
	/* heavy ships hold off; pilots mind their heat; war fleets' guns gimballed */
	const bul = S.ships().find(h => h.id == 'bulwark'), bs = Fl.create(bul, {p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0]}); bs.radius = bul.length / 2;
	const me = {s: bs, cs: C.state(O.derive(bul)), ai: {mode: 'attack', base: 'attack'}}, far = C.think(me, {p: [0, 0, -9000], v: [0, 0, 0], r: 10}, null, 0, seeded(5), 1, true).throttle, near = C.think(me, {p: [0, 0, -1450], v: [0, 0, 0], r: 10}, null, 1, seeded(5), 1, true).throttle;
	ok('12. a heavy ship closes at speed, then slows near 1.4 km to turn its guns on the target', far == 1 && near < 0.1, {far, near});
	const hc = C.state(O.derive(bul)); hc.heat = 0.9; const only = C.heatWise(hc); hc.heat = 0.6; const still = C.heatWise(hc); hc.heat = 0.3; const cooled = C.heatWise(hc);
	ok('13. a war pilot hot past 80% fires only its gatlings until it\'s down to 45%', only && still && !cooled && hc.load.guns.filter(g => only(g)).every(g => /gatling/.test(g.kind)) && hc.load.guns.some(g => !only(g)));
	const wc = C.warFit(C.state(O.derive(bul)));
	ok('14. a war fleet\'s fixed lasers and gatlings are gimballed (turrets stay turrets, 0.7.9); its mass drivers and torpedoes stay fixed', wc.load.guns.every(g => (C.WEAPONS[g.kind].charge || C.WEAPONS[g.kind].homing) ? g.mount == 'fixed' : g.mount == 'gimbal' || g.mount == 'turret') && wc.load.guns.some(g => g.mount == 'gimbal'));
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
