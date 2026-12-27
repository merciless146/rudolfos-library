/* Rifthelm: plutonium (apps/rudolf-rifthelm/www/economy.js; docs/plan-rifthelm-materials.md, Part 2, items 1 to 4): a
   good no world, ring or asteroid holds; a high-tech economy uses uranium; the uranium a high-tech market receives in one
   week of the clock puts 1 tonne of plutonium on its shelf the week after for every 128, pilots' uranium in full and the
   market's own trade at a quarter; 1,800 SU a tonne; the save and the wing keep it; in node.
     node tests/rifthelm_plutonium_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const E = require(path.join(DIR, 'economy.js')), T = require(path.join(DIR, 'travel.js')), G = require(path.join(DIR, 'galaxy.js')), F = require(path.join(DIR, 'factions.js'));
const Tr = require(path.join(DIR, 'trade.js')), S = require(path.join(DIR, 'ships.js')), Sv = require(path.join(DIR, 'save.js')), Cn = require(path.join(DIR, 'canisters.js')), Mi = require(path.join(DIR, 'mining.js')), Rg = require(path.join(DIR, 'rings.js'));
const Wg = require(path.join(DIR, 'wing.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const U = E.PU, day = 203.5, wk = E.puWeek(day);   /* (week 29: days 203 to 210) */
	const stars = F.majors().slice(0, 4).flatMap(m => [m.star, ...G.starsNear(m.star.x, m.star.y, m.star.z, 12).filter(x => x.kind == 'star' && !T.wildAt(x, day)).slice(0, 25)]);
	const ports = stars.flatMap(s => T.portsAt(s, day).map(q => ({s, q, kind: q.surface ? q.kind : q.cls, m: E.market(s, day, {port: q})})));
	const high = ports.filter(x => x.m.pu), low = ports.filter(x => !x.m.pu);

	/* item 1: never mined */
	const sample = G.sampleGalaxy(3000, 5).filter(s => s.kind == 'star'), rift = sample.slice(0, 800).map(G.riftOf);
	const holds = l => l.some(s => G.system(s).planets.some(p => (p.res || []).includes('Plutonium') || (p.ringRes || []).includes('Plutonium')));
	ok('1. a good of the game, at 1,800 SU a tonne (uranium is 30), and no world or ring of either galaxy holds it', E.GOODS.Plutonium == 1800 && E.GOODS.Uranium == 30 && U.per == 128 && U.price == 1800 && sample.length > 1500 && !holds(sample) && rift.every(s => s.rift) && rift.some(s => G.system(s).planets.some(p => (p.res || []).some(g => E.RIFT_GOODS.includes(g)))) && !holds(rift), {n: sample.length, rift: rift.length});
	const txt = JSON.stringify([Mi.FIELDS || Mi, Rg.GOODS, Rg.RARE, Rg.RARE_RIFT]);
	ok('2. no belt, ring or asteroid field gives it, and no ordinary wreck spills it', !/Plutonium/.test(txt) && (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 3000; i++) for (const role of ['trader', 'pirate', 'navy', 'riftborn', 'depot']) if (Cn.wreck(role, {cargo: 60}, r).includes('Plutonium')) return false; return true })());

	/* item 2: high tech uses uranium */
	ok('3. high-tech markets buy uranium: every port with a high-tech economy wants it unless it mines it itself, and some do', high.length >= 5 && high.every(x => x.m.economy.hightech > 0 && x.m.prices.Uranium.buy && x.m.prices.Uranium.demandCap >= 1)
		&& ports.filter(x => x.m.economy.hightech > 0 && !x.m.pu).every(x => x.m.prices.Uranium.supplyCap > 0 || x.m.prices.Uranium.demandCap < 1), {high: high.length, of: ports.length});
	ok('4. at a good price: over its base where it is wanted, and more than a port that does not use it quotes', high.every(x => x.m.prices.Uranium.su > 30 * 1.0) && high.some(x => x.m.prices.Uranium.su > 30 * 1.15), high.slice(0, 6).map(x => +x.m.prices.Uranium.su.toFixed(1)));
	ok('5. a port without a high-tech economy does not take uranium for it, and its demand for the goods it used before is what it was', low.length > 10 && low.every(x => !(x.m.economy.hightech > 0) || x.m.prices.Uranium.demandCap < 1 || x.m.prices.Uranium.supplyCap > 0)
		&& (() => { const st = {id: 'x', FeH: 0, x: 0, y: 0, z: 0}, a = E.capacities(st, null, {hightech: 1}, 1e6), b = E.capacities(st, null, {industrial: 1}, 1e6); return a.demand.Uranium > 50 && a.demand.Beryllium == a.demand.Gold && a.demand.Uranium == a.demand.Gold && !b.demand.Uranium })());

	/* items 3 and 4: the shelf. A market to work at: the high-tech one with the largest demand for uranium, and its own rate */
	const X = high.slice().sort((a, b) => b.m.prices.Uranium.demandCap - a.m.prices.Uranium.demandCap)[0], key = X.m.key, rate = U.bg * X.m.prices.Uranium.demandCap;
	const mk = (P, d) => E.market(X.s, d, {port: X.q, P}), none = {s: {}, d: {}};
	ok('6. plutonium costs 1,800 SU a tonne at every port, whatever its stock, people or war', ports.every(x => Math.abs(x.m.prices.Plutonium.su - 1800) < 1e-9));
	ok('7. only the high-tech markets that take uranium ever stock it or buy it; everywhere else it is quoted and not traded', low.every(x => x.m.prices.Plutonium.none && !x.m.prices.Plutonium.buy && x.m.prices.Plutonium.stock == 0 && x.m.plutonium == null) && high.every(x => x.m.prices.Plutonium.buy && x.m.plutonium && x.m.plutonium.per == 128));
	/* background trade alone: a quarter of the market's usual weekly demand counts */
	{ let made = 0, weeks = 0, most = 0; for (let w = 1; w <= 400; w++) { const n = E.puMade(none, key, rate, w); made += n; most = Math.max(most, n); if (n) weeks++ }
		const want = rate * 400 / 128;
		ok('8. background trade counts a quarter: with no pilot selling, a market makes 1 tonne for every 128 its own trade counts (a quarter of its weekly demand), now and then', Math.abs(rate - 0.25 * X.m.prices.Uranium.demandCap) < 1e-9 && Math.abs(made - want) <= 1 && most <= Math.ceil(rate / 128) && weeks > 0, {rate, made, want, weeks, most});
		const small = high.slice().sort((a, b) => a.m.prices.Uranium.demandCap - b.m.prices.Uranium.demandCap)[0], r2 = U.bg * small.m.prices.Uranium.demandCap; let m2 = 0, w2 = 0; for (let w = 1; w <= 400; w++) { const n = E.puMade(none, small.m.key, r2, w); m2 += n; if (n) w2++ }
		ok('9. a small high-tech market shows a little now and then: most weeks none, some weeks one', m2 >= 1 && w2 < 400 * 0.6 && Math.abs(m2 - r2 * 400 / 128) <= 1, {r2, m2, w2}) }
	ok('10. the same for every pilot: the market with no pilot\'s record gives the same shelf twice, and as a new pilot sees it', (() => { const a = mk(null, day).prices.Plutonium.stock, b = mk(Tr.newPlayer(F.majors()[0].id), day).prices.Plutonium.stock, c = E.puShelf(none, key, rate, day).stock; return a == b && b == c })());

	/* a pilot sells uranium there: a ship with a great hold and the money for it */
	const ship = Object.assign({}, S.ships().slice().sort((a, b) => b.cargo - a.cargo)[0]), me = Tr.newPlayer(F.majors()[0].id);
	const fund = (p, m) => { for (const mj of F.majors()) p.wallet[mj.currency.code] = 1e12 };
	fund(me);
	const m0 = mk(me, day), before = E.puShelf(none, key, rate, day).stock, next0 = E.puMade(none, key, rate, wk + 1), want = m0.prices.Uranium.demand;
	me.cargo.Uranium = want; me.cost.Uranium = 30;
	const sold = Tr.sell(me, m0, 'Uranium', want, day), rec = E.puRec(me, key);
	ok('11. selling uranium to a high-tech market is recorded for that week, in full', sold.ok && want >= 64 && rec.d['w' + wk] == want && m0.plutonium.pilots == want && me.markets[E.puKey(key)].day == day, {want, rec});
	ok('12. and not before: the shelf this week is what it was', m0.prices.Plutonium.stock == before && mk(me, wk * 7 + 6.9).prices.Plutonium.stock == E.puShelf(none, key, rate, wk * 7 + 6.9).stock);
	const expect = w => Math.floor(E.puCounted(rec, key, rate, w) / 128) - Math.floor(E.puCounted(rec, key, rate, w - 1) / 128);
	const after = mk(me, (wk + 1) * 7 + 0.1), plain = E.puShelf(none, key, rate, (wk + 1) * 7 + 0.1).stock;
	ok('13. the week after, its share is on the shelf: 1 tonne for every 128 received (what the market\'s own trade counted with it)', E.puMade(rec, key, rate, wk + 1) == expect(wk) && m0.plutonium.next == expect(wk) && expect(wk) >= next0 && after.prices.Plutonium.stock - plain == expect(wk) - next0, {made: expect(wk), next0, shelf: after.prices.Plutonium.stock, plain});
	/* exactly 128 more than the background: always exactly one more tonne over the following weeks, never lost */
	{ const p2 = Tr.newPlayer(F.majors()[0].id); E.record(p2, {key}, 'Uranium', 128, true, day); const r2 = E.puRec(p2, key); let a = 0, b = 0; for (let w = 1; w <= wk + 40; w++) { a += E.puMade(r2, key, rate, w); b += E.puMade(none, key, rate, w) }
		const p3 = Tr.newPlayer(F.majors()[0].id); E.record(p3, {key}, 'Uranium', 100, true, day); E.record(p3, {key}, 'Uranium', 28, true, day + 7); const r3 = E.puRec(p3, key); let c = 0; for (let w = 1; w <= wk + 40; w++) c += E.puMade(r3, key, rate, w);
		ok('14. 128 tonnes of a pilot\'s uranium make exactly 1 tonne more, the week after; what is left under 128 counts towards the next week (100 one week and 28 the next make it too)', a == b + 1 && E.puMade(r2, key, rate, wk + 1) == E.puMade(none, key, rate, wk + 1) + 1 && c == b + 1 && E.puMade(r3, key, rate, wk + 1) + E.puMade(r3, key, rate, wk + 2) == E.puMade(none, key, rate, wk + 1) + E.puMade(none, key, rate, wk + 2) + 1, {a, b, c}) }
	ok('15. none where no uranium was sold: another high-tech market\'s shelf does not move for it', (() => { const o = high.find(x => x.m.key != key); return E.market(o.s, (wk + 1) * 7 + 0.1, {port: o.q, P: me}).prices.Plutonium.stock == E.market(o.s, (wk + 1) * 7 + 0.1, {port: o.q}).prices.Plutonium.stock })());
	/* a market without a high-tech economy makes none, whatever is sold there */
	{ const o = low.find(x => x.m.people > 1000), p2 = Tr.newPlayer(F.majors()[0].id), m = E.market(o.s, day, {port: o.q, P: p2}); E.record(p2, m, 'Uranium', 5000, true, day); E.record(p2, {key: m.key}, 'Uranium', 5000, true, day);
		const m2 = E.market(o.s, day + 7, {port: o.q, P: p2}), m3 = E.market(o.s, day + 14, {port: o.q, P: p2});
		ok('16. a market without a high-tech economy makes none, even of 5,000 tonnes', !m.pu && m2.prices.Plutonium.none && m2.prices.Plutonium.stock == 0 && m3.prices.Plutonium.stock == 0 && !m2.plutonium) }

	/* buying it: the price, the shelf going down, four weeks on the shelf */
	const d1 = (wk + 1) * 7 + 0.1, m1 = mk(me, d1), have = m1.prices.Plutonium.stock;
	ok('17. it can be bought there the week after, by the tonne, at 1,800 SU in the port\'s coin', have >= 1 && !m1.prices.Plutonium.none && Tr.canBuy(me, ship, m1, 'Plutonium', d1) == Math.min(have, ship.cargo - Tr.held(me)) && Math.abs(m1.prices.Plutonium.price - 1800 * (m1.currency == 'SU' ? 1 : E.rate(m1.currency, d1))) < 1e-6 * m1.prices.Plutonium.price, {have});
	const w0 = me.wallet[m1.currency], b1 = Tr.buy(me, ship, m1, 'Plutonium', 1, d1);
	ok('18. buying a tonne takes it off the shelf and into the hold, paid for; the market\'s other stock is not touched', b1.ok && me.cargo.Plutonium == 1 && m1.prices.Plutonium.stock == have - 1 && Math.abs(me.cost.Plutonium - 1800) < 1e-9 && (m1.currency == 'SU' || Math.abs(w0 - me.wallet[m1.currency] - m1.prices.Plutonium.price) < 1e-3) && !(me.markets[key] && me.markets[key].s && me.markets[key].s.Plutonium), {b1, stock: m1.prices.Plutonium.stock});
	const over = Tr.buy(me, ship, m1, 'Plutonium', have + 5, d1);
	ok('19. no more than the shelf holds can be bought', !over.ok && over.why == 'stock' && me.cargo.Plutonium == 1, over);
	/* until bought or until four weeks have passed: a pilot's own tonnes, followed week by week against the market alone */
	{ const p2 = Tr.newPlayer(F.majors()[0].id); E.record(p2, {key}, 'Uranium', 128 * 3, true, day); const r2 = E.puRec(p2, key), extra = w => E.puShelf(r2, key, rate, w * 7 + 1).stock - E.puShelf(none, key, rate, w * 7 + 1).stock;
		ok('20. a tonne stays on the shelf until bought, or four weeks: there in the four weeks after it was made, gone in the fifth', extra(wk) == 0 && [1, 2, 3, 4].every(k => extra(wk + k) == 3) && extra(wk + 5) == 0 && extra(wk + 9) == 0, [0, 1, 2, 3, 4, 5].map(k => extra(wk + k)));
		E.record(p2, {key}, 'Plutonium', 2, false, (wk + 2) * 7 + 1); const r3 = E.puRec(p2, key), ex3 = w => E.puShelf(r3, key, rate, w * 7 + 1).stock - E.puShelf(none, key, rate, w * 7 + 1).stock;
		ok('21. what is bought stays bought: two tonnes taken in the second week are not back in the third or fourth', ex3(wk + 2) == 1 && ex3(wk + 3) == 1 && ex3(wk + 4) == 1 && ex3(wk + 5) <= 0, [2, 3, 4, 5].map(k => ex3(wk + k))) }
	/* the port buys it back */
	{ const m = mk(me, d1), q = m.prices.Plutonium, w1 = me.wallet[m.currency], s1 = Tr.sell(me, m, 'Plutonium', 1, d1);
		ok('22. the ports that make it buy it back, a few tonnes at a time, at the same price; selling it does not put it on the shelf', q.buy && q.demand >= 1 && q.demand <= U.wants && s1.ok && !me.cargo.Plutonium && m.prices.Plutonium.stock == have - 1 && m.prices.Plutonium.demand == q.demand - 1, {q, s1}) }

	/* the save */
	me.ship = me.ship || {}; me.cargo.Plutonium = 2; me.cost.Plutonium = 1800;
	{ const pk = E.puKey(key), okRec = E.recordOk(me.markets[pk]);
		ok('23. the record is a market\'s record in shape (what the save and the wing already carry): the uranium owed and the tonnes bought, by week', okRec && me.markets[pk].d['w' + wk] == want && me.markets[pk].s['b' + (wk + 1)] == 1 && Wg.marketsOk({[pk]: me.markets[pk], [key]: me.markets[key] || null}, E.recordOk), me.markets[pk]);
		me.ship.model = me.ship.model || S.ships()[0].id; const p2 = Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(me))));
		ok('24. through the save the shelf, what is owed and the plutonium in the hold are the same', p2 && p2.cargo.Plutonium == 2 && mk(p2, d1).prices.Plutonium.stock == mk(me, d1).prices.Plutonium.stock && mk(p2, d1 + 7).prices.Plutonium.stock == mk(me, d1 + 7).prices.Plutonium.stock && JSON.stringify(E.puRec(p2, key)) == JSON.stringify(E.puRec(me, key))) }
	/* old weeks are folded away without changing what is made */
	{ const p2 = Tr.newPlayer(F.majors()[0].id); let t = 0; for (let k = 0; k < 40; k++) E.record(p2, {key}, 'Uranium', 50 + (k * 37) % 90, true, day + 7 * k);
		const r = E.puRec(p2, key), n = Object.keys(r.d).length, lastW = wk + 39;
		/* the same sales kept whole, for comparison */
		const whole = {s: {}, d: {}}; for (let k = 0; k < 40; k++) whole.d['w' + (wk + k)] = 50 + (k * 37) % 90;
		ok('25. a long record stays short (old weeks folded into what is carried), and the weeks still on the shelf come out the same', n <= U.back + 4 && r.d.old < 128 && [0, 1, 2, 3, 4].every(k => E.puMade(r, key, rate, lastW + 1 - k) == E.puMade(whole, key, rate, lastW + 1 - k)) && E.puShelf(r, key, rate, (lastW + 1) * 7).stock == E.puShelf(whole, key, rate, (lastW + 1) * 7).stock, {n, old: r.d.old}) }

	/* the wing: the host records a guest's trade by the market's key; the change is passed on under the record's own key */
	{ const host = Tr.newPlayer(F.majors()[0].id), sent = []; E.onRecord = (P, k, good, qty, sold, d) => sent.push({k, e: P.markets[k] || null, good});
		E.record(host, {key}, 'Uranium', 200, true, day); E.record(host, {key: E.puKey(key)}, 'Uranium', 999, true, day); E.onRecord = null;
		const pk = E.puKey(key), guest = Tr.newPlayer(F.majors()[1].id); guest.markets = {}; for (const m of sent) if (m.k.length <= 80 && E.recordOk(m.e)) { if (m.e) guest.markets[m.k] = m.e; else delete guest.markets[m.k] }
		ok('26. in a wing a guest\'s uranium counts at the host\'s market, and every pilot of the wing sees the same shelf the week after', sent.some(m => m.k == pk) && sent.some(m => m.k == key) && host.markets[pk].d['w' + wk] == 200 && mk(guest, d1).prices.Plutonium.stock == mk(host, d1).prices.Plutonium.stock && mk(host, d1).prices.Plutonium.stock > E.puShelf(none, key, rate, d1).stock - 1 && E.puMade(E.puRec(host, key), key, rate, wk + 1) >= 1, sent.map(m => m.k)) }
	ok('27. worth and the hold count it like any good', Tr.worth(me, day) > 3600 && Tr.held(me) >= 2);
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
