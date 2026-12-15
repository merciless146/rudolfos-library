/* Rifthelm: Flashpoint 0.4.0's market, without a browser (docs/plan-flashpoint.md Part 2c, items 2, 7 and 8; Part 2d,
   items 4 and 6; Stage B, item 7's second part): the ports and the way between them, prices by the port, the bulk
   discounts, standing opening the tiers, restocking a fitting, the exchange, and the black market's listings (their
   fee, their days, the sale, the seller paid once) in the mercenary's save and the galaxy record, merged between two
   games open at once.
     node tests/flashpoint_market_t.js */
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Mk = require(W + '/flashpoint/fp-market.js'), Gr = require(W + '/flashpoint/fp-gear.js'), M = require(W + '/flashpoint/merc.js'), Sv = require(W + '/save.js'), F = require(W + '/factions.js'), E = require(W + '/economy.js');
const I = require(W + '/i18n.js'), FS = require(W + '/flashpoint/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const clone = x => JSON.parse(JSON.stringify(x)), near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);
const DAY = 200, home = F.majors()[0], code = home.currency.code, rate = E.rate(code, DAY, {});
const friend = F.majors().find(m => F.relation(home.id, m.id) > 0 && m.id != home.id), foe = F.majors().find(m => F.relation(home.id, m.id) < 0), other = F.majors().find(m => m.id != home.id && F.relation(home.id, m.id) === 0) || null;
const merc = (id, n) => M.make(id || 'm1', home.id, {name: n || 'Vale Orsk'}, DAY);

/* ---- ports ---- */
const m = merc();
ok('1. a new mercenary is at their home power\'s capital, which deals in its currency', m.port.k == 'cap' && m.port.id == home.id && Mk.station(m.port).code == code && Mk.station(m.port).holder == home.id && Mk.station(m.port).name == home.home.name, m.port);
const old = clone(M.pack(m)); delete old.port; delete old.lists; delete old.lseq;
const uo = M.unpack(old);
ok('2. a mercenary saved before 0.4.0 loads, at their home capital, with no listings, everything else as it was', uo && uo.port.k == 'cap' && uo.port.id == home.id && uo.lists.length == 0 && uo.lseq == 0 && JSON.stringify(uo.stock) == JSON.stringify(m.stock) && JSON.stringify(uo.wallet) == JSON.stringify(m.wallet));
const pls = Mk.places(m), mh = merc(); mh.rep[foe.id] = -700;
ok('3. from there: the eleven other capitals and the four free ports; never a power they are Hostile with', pls.length == 15 && pls.filter(p => p.k == 'free').length == 4 && Mk.places(mh).length == 14 && !Mk.places(mh).some(p => p.id == foe.id), pls.length);
const fp = Mk.frontPort({side: home.id, sysName: 'Orsk'}), atFront = merc(); atFront.port = fp;
ok('4. a battle leaves them at their side\'s port behind that front; it is kept in the save, and home is a place to go back to', M.unpack(clone(M.pack(atFront))).port.name == 'Orsk' && Mk.places(atFront)[0].id == home.id && M.unpack(Object.assign(clone(M.pack(m)), {port: {k: 'cap', id: 'freeport0'}})).port.id == home.id && M.unpack(Object.assign(clone(M.pack(m)), {port: 'x'})).port.k == 'cap');

/* ---- prices ---- */
const cap = Mk.station(m.port), front = Mk.station(fp), free = Mk.station({k: 'free', id: Mk.freeports()[0].id}), plate = (t, mk) => Gr.ref('plate', t, mk);
const q = Mk.quote(plate('adv', home.id), 1, cap, rate);
ok('5. at home, the home maker sells at the list, in the home currency at the day\'s rate', q.su == 70 && near(q.each, 70 * rate) && q.total == Math.round(70 * rate) && q.code == code, q);
ok('6. an ally\'s maker 10% over, a neutral\'s 25%, an enemy\'s not at all; near a front 40% over; at a free port 25% over for everyone, in SU',
	Mk.factor(friend.id, cap) == 1.1 && (!other || Mk.factor(other.id, cap) == 1.25) && Mk.factor(foe.id, cap) === null && Mk.factor(home.id, front) == 1.4 && Mk.factor(friend.id, front) == 1.4 && Mk.factor(foe.id, front) === null && Mk.factor(foe.id, free) == 1.25 && Mk.factor(home.id, free) == 1.25 && free.code == 'SU');
ok('7. in bulk: 10% off ten or more of one item, 15% off fifty', Mk.bulk(9) == 1 && Mk.bulk(10) == 0.9 && Mk.bulk(49) == 0.9 && Mk.bulk(50) == 0.85 && Mk.quote(plate('adv', home.id), 50, cap, rate).total == Math.round(70 * rate * 50 * 0.85));
ok('8. Prototype at three times the list; Standard and Contraband are never sold', Mk.quote(plate('pro', home.id), 1, cap, rate).su == 210 && Mk.quote(Gr.ref('plate'), 1, cap, rate) === null && Mk.quote(plate('cb', home.id), 1, cap, rate) === null);

/* ---- buying ---- */
const b = merc(), k = Gr.key(plate('adv', home.id)), had = b.stock[k] || 0, cash = b.wallet[code], r1 = Mk.buy(b, plate('adv', home.id), 10, cap, DAY, {});
ok('9. ten plates bought: ten more in stock, the money gone from that currency', r1.ok && b.stock[k] == had + 10 && near(b.wallet[code], cash - r1.paid) && r1.paid == Math.round(70 * rate * 10 * 0.9), r1);
const r2 = Mk.buy(b, plate('pro', home.id), 1, cap, DAY, {}); b.rep[home.id] = 500; const r3 = Mk.buy(b, plate('pro', home.id), 1, cap, DAY, {});
ok('10. Prototype asks for Allied standing (a new mercenary\'s 350 at home isn\'t enough), and sells at 500', !r2.ok && r2.why == 'standing' && r3.ok);
const poor = merc(); poor.wallet = {[code]: 5}; const before = clone(poor), r4 = Mk.buy(poor, plate('adv', home.id), 1, cap, DAY, {}), r5 = Mk.buy(poor, plate('adv', foe.id), 1, cap, DAY, {});
ok('11. without the money, or from an enemy\'s maker: refused, and nothing changes', r4.why == 'money' && r5.why == 'sold' && JSON.stringify(poor) == JSON.stringify(before), {r4, r5});
const f1 = merc(); const w0 = f1.wallet[code], r6 = Mk.buy(f1, plate('adv', home.id), 1, free, DAY, {});
ok('12. at a free port the price is in SU, paid from the coin held most at the free traders\' 8% cut', r6.ok && r6.code == code && near(w0 - f1.wallet[code], Math.round(70 * 1.25) * rate / 0.92, 1e-6), {paid: w0 - f1.wallet[code]});
ok('13. never more than 9,999 copies, nor part of one', Mk.buy(Object.assign(merc(), {stock: {[k]: 9995}}), plate('adv', home.id), 10, cap, DAY, {}).why == 'full' && Mk.buy(merc(), plate('adv', home.id), 0.5, cap, DAY, {}).ok === false);
const sh = Mk.shelf(m, 'carbine', 'adv', cap, rate), shut = sh.findIndex(x => !x.open);
ok('14. the shelf: every maker of the item but the enemies\', those open to the mercenary first and cheapest first, then those whose standing is still to be earned', sh.length >= 10 && sh.every(x => F.relation(x.mk.power, home.id) >= 0 || x.mk.power == home.id) && sh[0].q.su == 120 && shut > 0 && sh.slice(shut).every(x => !x.open) && sh.slice(0, shut).every((x, i, a) => !i || a[i - 1].q.su <= x.q.su), sh.map(x => [x.mk.id, x.q.su, x.open]));

/* ---- restocking ---- */
const rs = merc(), fit = M.fitting(rs); Gr.use(fit, rs.stock, 3);
const nd = Mk.needs(rs, fit, 10, cap, rate), rr = Mk.restock(rs, fit, 10, cap, DAY, {});
ok('15. a fitting brought back up to ten clones\' worth at once: eight of each item it was short, for the sum of their prices', nd.items.length == 4 && nd.items.every(x => x.n == 8) && rr.ok && rr.n == 32 && rr.paid == nd.total && Gr.clones(fit, rs.stock) == 10 && Mk.needs(rs, fit, 10, cap, rate).items.length == 0, {n: nd.items.map(x => x.n), rr});
const twice = merc(); twice.stock = {}; const tf = Gr.put(Gr.put(Gr.stockFit('medium-assault'), 'internal.0', plate('adv', home.id)), 'internal.1', plate('adv', home.id));
ok('16. an item worn twice needs two copies a clone; an item that can\'t be had here is named', Mk.needs(twice, tf, 5, cap, rate).items[0].n == 10 && Mk.needs(twice, Gr.put(tf, 'internal.2', plate('cb', home.id)), 5, cap, rate).cant.length == 1);
const broke = merc(); broke.stock = {}; broke.wallet = {[code]: 100}; const bs = clone(broke);
ok('17. all of it or nothing: short of money, nothing is bought', Mk.restock(broke, M.fitting(broke), 10, cap, DAY, {}).why == 'money' && JSON.stringify(broke) == JSON.stringify(bs));
const advSU = Gr.refs(Object.assign(Gr.stockFit('medium-assault'), {})).reduce((a, [, r]) => a + Gr.price(Gr.ref(r.id, 'adv', home.id)), 0);
console.log('     (a medium assault stock fit all in Advanced: ' + advSU + ' SU a clone at the list)');

/* ---- the exchange ---- */
const fc = friend.currency.code, ec = foe.currency.code, xr = (a, c) => E.crossRate(a, c, DAY, {});
ok('18. at a power\'s port: its own coin at 1.5%, an ally\'s at 3%, an enemy\'s refused', near(Mk.change(1000, code, fc, cap, DAY, {}).amount, 1000 * xr(code, fc) * 0.985 * 0.97, 1e-6) && Mk.change(1000, ec, code, cap, DAY, {}).why == 'enemy');
ok('19. at a free port any coin at 8%, and on the black market anywhere at 15%', near(Mk.change(1000, ec, code, free, DAY, {}).amount, 1000 * xr(ec, code) * 0.92, 1e-6) && near(Mk.change(1000, ec, code, cap, DAY, {}, true).amount, 1000 * xr(ec, code) * 0.85, 1e-6));
const ex = merc(), e0 = ex.wallet[code], xo = Mk.exchange(ex, 1000, code, fc, cap, DAY, {}), back = Mk.exchange(ex, ex.wallet[fc], fc, code, cap, DAY, {});
ok('20. changing money there and back loses the spread, never gains; more than is held, or a coin for itself, is refused', xo.ok && back.ok && ex.wallet[code] < e0 && ex.wallet[fc] == 0 && Mk.exchange(ex, 1e9, code, fc, cap, DAY, {}).why == 'money' && !Mk.change(5, code, code, cap, DAY, {}).ok && !Mk.change(-5, code, fc, cap, DAY, {}).ok && !Mk.change(NaN, code, fc, cap, DAY, {}).ok);

/* ---- the black market ---- */
const cbk = Gr.key(Gr.ref('carbine', 'cb', home.id)), A = merc('m1', 'Ria'), B = merc('m2', 'Tov'); A.stock[cbk] = 2;
let L = []; const a0 = A.wallet[code];
ok('21. only Contraband is listed, at a price in whole coins', Mk.list(A, L, k, 100, code, DAY).why == 'item' && Mk.list(A, L, cbk, 0, code, DAY).why == 'price' && Mk.list(A, L, cbk, 100, 'XXX', DAY).why == 'price' && Mk.list(B, L, cbk, 100, code, DAY).why == 'item' && L.length == 0 && A.stock[cbk] == 2);
const l1 = Mk.list(A, L, cbk, 5000, code, DAY);
ok('22. listing costs 2% of the asking price and takes the item out of the stock, for 30 days', l1.ok && l1.fee == 100 && near(A.wallet[code], a0 - 100) && A.stock[cbk] == 1 && L.length == 1 && L[0].until == DAY + 30 && A.lists[0] == L[0].id, l1);
ok('23. a mercenary can\'t buy their own; another sees it until its days are up', Mk.take(A, L, L[0].id, DAY).why == 'gone' && Mk.forSale(L, DAY + 29).length == 1 && Mk.forSale(L, DAY + 30).length == 0);
const b0 = B.wallet[code], t1 = Mk.take(B, L, L[0].id, DAY + 3), t2 = Mk.take(B, L, L[0].id, DAY + 3);
ok('24. bought: the buyer pays the price and has the item at once, and can\'t buy it again', t1.ok && B.stock[cbk] == 1 && near(B.wallet[code], b0 - 5000) && t2.why == 'gone' && L[0].st == 'sold');
const copy = clone(L), w1 = A.wallet[code], s1 = Mk.settle(A, L, DAY + 4), s2 = Mk.settle(A, L, DAY + 4);
ok('25. the seller is paid when they are next played, once', s1.length == 1 && s1[0].sold && near(A.wallet[code], w1 + 5000) && s2.length == 0 && A.lists.length == 0 && L[0].st == 'done');
const s3 = Mk.settle(A, copy, DAY + 5);
ok('26. … not even from an older copy of the list, brought back by another window', s3.length == 0 && near(A.wallet[code], w1 + 5000) && copy[0].st == 'done');
Mk.list(A, L, cbk, 900, code, DAY + 5); const wf = A.wallet[code], s4 = Mk.settle(A, L, DAY + 34), s5 = Mk.settle(A, L, DAY + 35);
ok('27. unsold after its 30 days: the item comes back, the fee doesn\'t', s4.length == 0 && s5.length == 1 && !s5[0].sold && A.stock[cbk] == 1 && A.wallet[code] == wf);
const many = merc('m3'); many.stock[cbk] = 12; const ML = []; for (let i = 0; i < 11; i++) Mk.list(many, ML, cbk, 10, code, DAY);
ok('28. ten listings at a time', ML.length == 10 && many.stock[cbk] == 2);
const T = [{id: 'm1:1', by: 'm1', st: 'sold', until: 10}, {id: 'm1:2', by: 'm1', st: 'done', until: 10}, {id: 'm9:1', by: 'm9', st: 'sold', until: 900}, {id: 'm9:2', by: 'm9', st: 'open', until: 900}, {id: 'm9:3', by: 'm9', st: 'open', until: 20}];
ok('29. the list tidied: a sale waits for its seller however long; the settled and a gone seller\'s go in time', Mk.tidy(T, ['m1'], 500).map(x => x.id).join() == 'm1:1,m9:2', Mk.tidy(T, ['m1'], 500));

/* ---- the galaxy record ---- */
const g = Sv.newGalaxy(DAY); g.world.listings = clone(ML).slice(0, 2); g.mercs[0] = M.summary(many);
const rt = Sv.unpackGalaxy((() => { const sp = Sv.split(Sv.packGalaxy(g, null, null, DAY)); return Sv.merge(clone(sp.head), clone(sp.parts)) })());
ok('30. listings are kept in the galaxy record, and a galaxy saved before them has none', rt.world.listings.length == 2 && rt.world.listings[0].id == ML[0].id && (() => { const o = clone(g); delete o.world.listings; return Sv.unpackGalaxy(o).world.listings.length == 0 })());
const bad = clone(g); bad.world.listings.push(null, {id: 'x'}, Object.assign({}, bad.world.listings[0], {price: -5}), Object.assign({}, bad.world.listings[0], {by: 'm9'}), Object.assign({}, bad.world.listings[0], {st: 'free'}));
ok('31. anything that isn\'t a sound listing is dropped', Sv.unpackGalaxy(bad).world.listings.length == 2);
const Pl = {markets: {}, mined: {}, warEvents: [], colonies: [], others: []};
ok('32. a pilot\'s save in Rifthelm keeps them', Sv.packGalaxy(g, Pl, 'p1', DAY).world.listings.length == 2);
const mine = clone(g), theirs = clone(g); theirs.world.listings[0].st = 'sold'; theirs.world.listings[0].buyer = 'm2'; mine.world.listings[1].st = 'done'; mine.world.listings.push(Object.assign(clone(ML[2])));
const mg = Sv.mergeGalaxy(mine, theirs, {pilot: 'p1'}).world.listings;
ok('33. two games open at once: each listing where it got furthest (open, sold, done), none lost', mg.length == 3 && mg.find(x => x.id == ML[0].id).st == 'sold' && mg.find(x => x.id == ML[1].id).st == 'done' && mg.find(x => x.id == ML[2].id).st == 'open', mg.map(x => [x.id, x.st]));
const sv = M.unpack(clone(M.pack(many)));
ok('34. the seller\'s save keeps the ids of their listings and their count, only their own', sv.lists.length == 10 && sv.lseq == 10 && M.unpack(Object.assign(clone(M.pack(many)), {lists: ['m1:4', 7, 'm3:2']})).lists.join() == 'm3:2');

/* ---- strings ---- */
const src = fs.readFileSync(W + '/flashpoint/fp-shop.js', 'utf8'), langs = I.LANGS.slice(1).map(l => l[0]), un = x => x.replace(/\\'/g, "'");
const asked = [...src.matchAll(/\btr\('((?:[^'\\]|\\.)+)'/g)].map(x => un(x[1])).concat([...src.matchAll(/'((?:[^'\\\n]|\\.)+)'/g)].map(x => un(x[1])).filter(x => /^[A-Z][a-z]+( |$|')/.test(x) && !/^Rift/.test(x)),
	[.../const STAT = \{([\s\S]*?)\};/.exec(src)[1].matchAll(/\['((?:[^'\\]|\\.)+)'/g)].map(x => un(x[1])));
const gaps = [...new Set(asked)].filter(x => !(FS[x] && langs.every(l => FS[x][l])) && !I.EN.includes(x));
const holes = t => (t.match(/\{[a-z]+\}/g) || []).sort().join(), wrong = Object.entries(FS).filter(([en, by]) => langs.some(l => holes(by[l]) != holes(en))).map(([en]) => en);
ok('35. every string the market shows in Rudolf OS\'s nine languages, with the same blanks to fill', asked.length > 80 && !gaps.length && !wrong.length, {n: asked.length, gaps, wrong});
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
