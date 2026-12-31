/* Rifthelm: worked-out turrets (combat.js fireWorked; docs/plan-rifthelm-big-ships.md, Part 6): a big ship's guns hit by a
   chance from range, tracking and the target's size, and its table of *start* values.
     node tests/rifthelm_worked_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const C = require(W + '/combat.js'), Fl = require(W + '/flight.js'), S = require(W + '/ships.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 700) : '')) } };
const G = C.WEAPONS, ch = C.hitChance, K = C.WORKED;
const bySize = z => Object.keys(G).filter(k => !G[k].homing && G[k].size == z && k != 'mining' && k != 'ram');
ok('1. there are guns of the three sizes, and each has a range and a size the chance can use', [0, 1, 2].every(z => bySize(z).length > 0) && Object.entries(G).every(([k, w]) => w.homing || k == 'ram' || (w.range > 0 && w.size >= 0 && w.size <= 3)), [0, 1, 2, 3].map(bySize));

/* ---------- the range ---------- */
{ const w = G.pulse, R = w.range, at = f => ch(w, R * f, 0, 200);
	ok('2. full chance out to 60% of the weapon\'s range, falling in a straight line to nothing at 130%', at(0.1) == K.most && at(0.6) == K.most && Math.abs(at(0.95) - 0.5) < 0.01 && at(1.3) == 0 && at(2) == 0 && at(1.0) > at(1.2) && at(1.2) > 0, [at(0.6), at(0.95), at(1.2)]);
	ok('3. never more than 97 in a hundred, however near and still', ch(G.pulse, 50, 0, 1000) == 0.97) }

/* ---------- tracking against size ---------- */
{ const fighter = 12, frigate = 60, cruiser = 160, capital = 900, small = G[bySize(0)[0]], huge = G[bySize(2)[0]], large = G[bySize(1)[0]];
	const T = (w, d, v, L) => +ch(w, d, v, L).toFixed(3);
	const table = {'large turret, fighter crossing at 250 m/s, 600 m': T(huge, 600, 250, fighter), 'large turret, a frigate crossing at 120 m/s, 3 km': T(huge, 3000, 120, frigate), 'large turret, fighter flying straight at it': T(huge, 600, 0, fighter),
		'small turret, fighter crossing at 250 m/s, 600 m': T(small, 600, 250, fighter), 'small turret, the same fighter at 1.2 km': T(small, 1200, 250, fighter), 'large turret, frigate crossing at 120 m/s, 1.5 km': T(huge, 1500, 120, frigate), 'medium turret, frigate crossing at 120 m/s, 1.5 km': T(large, 1500, 120, frigate),
		'large turret, cruiser crossing at 80 m/s, 2 km': T(huge, 2000, 80, cruiser), 'large turret, capital ship crossing at 40 m/s, 2 km': T(huge, 2000, 40, capital), 'small turret, cruiser crossing at 80 m/s, 1.5 km': T(small, 1500, 80, cruiser)};
	console.log('the table of *start* values (the chance of each shot):'); for (const k in table) console.log('  ' + (table[k] * 100).toFixed(0).padStart(3) + '%  ' + k);
	const v = Object.values(table);
	ok('4. a large turret cannot follow a fighter passing close, but hits one that flies straight in', v[0] < 0.02 && v[2] > 0.9, v);
	ok('5. a small turret can follow a fighter that stands off, and hardly one that comes in close and keeps moving', v[4] > 0.4 && v[3] < 0.25 && v[3] > 0.02 && v[4] > v[3], v);
	ok('6. a big ship is easy to hit for every turret', v[7] > 0.85 && v[8] > 0.9 && v[9] > 0.9, v);
	ok('7. between the two it is a fair fight: a large turret on a frigate is neither sure nor hopeless and does better as it stands off; a medium turret has the frigate', v[5] > 0.15 && v[5] < 0.6 && v[1] > v[5] && v[1] < 0.8 && v[6] > 0.85, [v[5], v[1], v[6]]);
	ok('8. crossing faster, or being smaller, never helps the turret', [0, 50, 100, 200, 400].every((c, i, a) => !i || ch(large, 1500, c, frigate) <= ch(large, 1500, a[i - 1], frigate)) && [300, 150, 60, 20, 8].every((L, i, a) => !i || ch(large, 1500, 150, L) <= ch(large, 1500, 150, a[i - 1]))) }

/* ---------- firing ---------- */
{ const hull = Object.assign({}, S.ships().find(h => h.id == 'warden'), {guns: ['heavy', 'heavy', 'burst', 'burst', 'pulse', 'gatling']}), mk = () => { const c = C.state(hull); c.id = 'me'; return c }, cs = mk(), s = Fl.create(hull); s.radius = 80;
	const kinds = [...new Set(cs.load.guns.map(g => g.kind))].filter(k => !G[k].homing), far = {p: [0, 0, 1500], v: [0, 0, 0], r: 80, length: 160, id: 'x'};
	let seq = 0; const rnd = () => (seq = (seq * 9301 + 49297) % 233280) / 233280, out = [], n = C.fireWorked(cs, s, 1, far, out, null, rnd);
	ok('9. every gun that can bear fires once, as a shot that lands at once, with its weapon\'s own damage (no mount\'s share taken off)', n > 0 && out.length == n && out.every(p => p.ray && p.worked && p.owner == 'me' && p.dmg > 0 && typeof p.hit == 'boolean') && out.every(p => Math.abs(p.dmg - G[p.kind].dmg * (cs.dmgK || 1) * (cs.load.guns.find(g => g.kind == p.kind).k || 1)) < 1e-9), [n, kinds]);
	const hits = out.filter(p => p.hit), miss = out.filter(p => !p.hit), ship = {id: 'x', s: {p: far.p, v: [0, 0, 0], radius: 80, q: [0, 0, 0, 1]}, cs: {dead: false}};
	const landed = C.stepProjectiles(out.map(p => Object.assign({}, p)), [ship], 0.016, [], []);
	ok('10. the shots aimed to land do land on the target, and those sent past it meet nothing', landed.length == hits.length && landed.every(h => h.ship.id == 'x'), [hits.length, miss.length, landed.length]);
	const again = C.fireWorked(cs, s, 1.001, far, [], null, rnd); ok('11. a gun that has just fired waits its time between shots', again == 0);
	const heat0 = cs.heat; ok('12. firing heats the ship as it does today', heat0 > 0);
	/* over many shots the share that lands is the chance (dice of its own, the same every run: 1,144 shots of Math.random's fall outside the three points now and then: once in 150 runs, and on GitHub on 2026-12-31) */
	{ let q = 20261231; const dice = () => { q = q + 0x6D2B79F5 | 0; let x = Math.imul(q ^ q >>> 15, 1 | q); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296 };
		const cs2 = mk(), tgt = {p: [0, 0, 1500], v: [120, 0, 0], r: 30, length: 60, id: 'y'}; let fired = 0, hit = 0, want = 0; for (let t = 0; t < 400; t += 0.05) { cs2.heat = 0; for (const g of cs2.load.guns) { g.cool = Math.max(0, g.cool - 0.05); if (g.ammo != null) g.ammo = 99 } const o = []; C.fireWorked(cs2, s, t, tgt, o, null, dice); for (const p of o) { fired++; if (p.hit) hit++; want += p.chance } }
		ok('13. over many shots, the share that lands is the chance worked out (within three points of a hundred)', fired > 1000 && Math.abs(hit / fired - want / fired) < 0.03 && want / fired > 0.2 && want / fired < 0.95, [fired, hit / fired, want / fired]) }
	const beyond = C.fireWorked(mk(), s, 1, {p: [0, 0, 60000], v: [0, 0, 0], r: 80, length: 160}, [], null, rnd), rock = []; C.fireWorked(mk(), s, 1, {p: [0, 0, 400], v: [300, 0, 0], r: 20, length: 4, always: true}, rock, null, () => 0.999);
	ok('14. nothing is fired at what is out of every gun\'s reach; a rock is always hit', beyond == 0 && rock.length > 0 && rock.every(p => p.hit));
	const only = []; C.fireWorked(mk(), s, 1, far, only, g => g.kind == kinds[0], rnd); ok('15. only the groups that are on fire', only.length > 0 && only.every(p => p.kind == kinds[0]));
	const hot = mk(); hot.hot = true; ok('16. an overheated ship fires nothing', C.fireWorked(hot, s, 1, far, [], null, rnd) == 0);
	/* where a gun sits is the side it bears on */
	{ const g1 = {kind: kinds[0], at: [20, 0, 0], cool: 0}, g2 = {kind: kinds[0], cool: 0}; ok('17. a gun bears on the side of the hull it sits on, not across the ship; one with no place, anywhere', C.bears(s, g1, [1, 0, 0]) && C.bears(s, g1, [0, 0, 1]) && !C.bears(s, g1, [-1, 0, 0]) && C.bears(s, g2, [-1, 0, 0])) } }

/* ---------- the balance (Part 6, item 4): none of the three settled before it begins ---------- */
{ const all = S.ships(), mk = id => { const c = C.state(all.find(x => x.id == id)); c.id = id; return c }, hp = c => (c.hullMax || c.hull) + (c.shieldMax || c.shield), len = id => all.find(x => x.id == id).length;
	const dps = (cs, d, cross, L) => cs.load.guns.reduce((a, g) => { const w = G[g.kind]; return w.homing || g.kind == 'mining' ? a : a + w.dmg / (1 / w.rate + (w.charge || 0)) * ch(w, d, cross, L) }, 0);
	const like = id => hp(mk(id)) / dps(mk(id), 2000, 40, len(id)), wing = (big, d, v) => ({downs: 4 * hp(mk('kestrel')) / dps(mk(big), d, v, len('kestrel')), downed: hp(mk(big)) / (4 * dps(mk('kestrel'), d, v, len(big)))});
	const L1 = like('warden'), L2 = like('bastion'), close = wing('warden', 500, 250), off = wing('warden', 1500, 250), still = wing('warden', 1500, 60), cap = wing('bastion', 500, 250);
	console.log('the balance: a Warden against its like, ' + L1.toFixed(0) + ' s; a Bastion against its like, ' + L2.toFixed(0) + ' s; a Warden and four Kestrels in close: it downs them in ' + close.downs.toFixed(0) + ' s, they it in ' + close.downed.toFixed(0) + ' s; standing off: ' + off.downs.toFixed(0) + ' s and ' + off.downed.toFixed(0) + ' s');
	ok('18. a big ship against its like is a fight of minutes, not of seconds nor of an hour', L1 > 60 && L1 < 600 && L2 > 120 && L2 < 1800, [L1, L2]);
	ok('19. a wing of four small ships that comes in close and keeps moving can down a Large ship before it downs them; one that stands off, or holds still, is shot down long before', close.downed < close.downs && close.downs < close.downed * 4 && off.downs < off.downed / 4 && still.downs < off.downs, [close, off, still]);
	ok('20. a big ship can still hit them when it holds its range (so its orders matter), and four small ships\' guns do not down a Capital ship', off.downs < 60 && cap.downed > 1200, [off, cap]) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
