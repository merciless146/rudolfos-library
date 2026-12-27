/* Rifthelm: who may dock on a pilot's fleet carrier, and what a wing's guest may use aboard (apps/rudolf-rifthelm/www/carriers.js
   setAllow / mayDock / guestFuel / guestArm, wing.js packCarrier's dock, svc and stores, askOk / ansOk;
   docs/plan-rifthelm-carriers.md Part 5, item 3's rest), in node.
     node tests/rifthelm_carrierguest_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Wg = require(path.join(DIR, 'wing.js')), Cr = require(path.join(DIR, 'carriers.js')), Hg = require(path.join(DIR, 'hangar.js')), Tr = require(path.join(DIR, 'trade.js')), F = require(path.join(DIR, 'factions.js')), G = require(path.join(DIR, 'galaxy.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const day = 200, home = F.majors()[0], code = home.currency.code, halo = {id: 'orbital', cls: 'halo'}, star = home.star, w1 = G.system(star).planets[0].name;
	const place = Hg.placeOf(star, halo, 'Capital Halo'), p = Tr.newPlayer(home.id); p.wallet[code] = 1e13; Cr.buy(p, {port: halo, owner: home.id, star, place, world: w1}, 'Long Winter', day);
	const c = p.carrier, col = [0.2, 0.55, 0.85], wing = n => ({name: n, wing: true}), out = n => ({name: n, wing: false});
	/* ---- the list ---- */
	ok('1. a carrier is open to the wing unless its owner says otherwise: a wing pilot may dock, another may not', Cr.allowOf(c) == 'wing' && Cr.mayDock(c, wing('Ada')) && !Cr.mayDock(c, out('Ada')) && !Cr.mayDock(null, wing('Ada')));
	const a1 = Cr.addFriend(p, '  Ada   Vale '), a2 = Cr.addFriend(p, 'ada vale'), a3 = Cr.addFriend(p, ''), a4 = Cr.addFriend(p, 'B<b>o');
	ok('2. friends are named, once each whatever the case, cleaned of markup, and an empty name is refused', a1.ok && a1.name == 'Ada Vale' && !a2.ok && /already/.test(a2.why) && !a3.ok && a4.ok && a4.name == 'Bbo' && Cr.friendsOf(c).join('|') == 'Ada Vale|Bbo', {a1, a2, a3, a4});
	const s1 = Cr.setAllow(p, 'friends');
	ok('3. open to friends: only the pilots named may dock, in the wing or not; a wing pilot not named is left out', s1.ok && Cr.allowOf(c) == 'friends' && Cr.mayDock(c, wing('ADA VALE')) && Cr.mayDock(c, out('Ada Vale')) && !Cr.mayDock(c, wing('Cy')) && !Cr.mayDock(c, null));
	const s2 = Cr.setAllow(p, 'everyone');
	ok('4. open to everyone: anyone may dock', s2.ok && Cr.mayDock(c, wing('Cy')) && Cr.mayDock(c, out('Dee')) && Cr.mayDock(c, null));
	const s3 = Cr.setAllow(p, 'nobody'), d1 = Cr.dropFriend(p, 'BBO'), d2 = Cr.dropFriend(p, 'Nobody');
	ok('5. no other setting is taken; a friend is taken off the list, and one who is not on it is not', !s3.ok && Cr.allowOf(c) == 'everyone' && d1.ok && !d2.ok && Cr.friendsOf(c).join('|') == 'Ada Vale');
	for (let i = 0; i < 20; i++) Cr.addFriend(p, 'Pilot ' + i);
	ok('6. the list holds sixteen pilots and no more', Cr.friendsOf(c).length == Cr.FRIENDS && Cr.FRIENDS == 16 && !Cr.addFriend(p, 'One More').ok);
	/* ---- the save ---- */
	const sv = Cr.clean(JSON.parse(JSON.stringify(c))), bad = Cr.clean(Object.assign(JSON.parse(JSON.stringify(c)), {allow: 'all', friends: ['x', 7, 'X', '<i>', 'y'.repeat(90)], stores: 'no'}));
	Cr.setStores(p, false); const sv2 = Cr.clean(JSON.parse(JSON.stringify(c))); Cr.setStores(p, true); Cr.setAllow(p, 'wing'); const sv3 = Cr.clean(JSON.parse(JSON.stringify(c)));
	ok('7. the list, the setting and the stores are kept in the save; a save with other things in them is made safe; the first setting leaves nothing behind', sv.allow == 'everyone' && sv.friends.length == 16 && sv.stores === undefined && bad.allow === undefined && JSON.stringify(bad.friends) == JSON.stringify(['x', 'i', 'y'.repeat(40)]) && bad.stores === undefined && sv2.stores === false && sv3.allow === undefined && sv3.stores === undefined, {bad, sv3});
	/* ---- what a guest may use ---- */
	ok('8. nothing fitted, nothing for a guest; the market, though standard, the hangar and the refinery are never a guest\'s', Cr.guestServices(c).length == 0 && (() => { const q = JSON.parse(JSON.stringify(c)); q.services = {hangar: 1, refinery: 1, market: 1}; return Cr.guestServices(q).length == 0 })());
	const nf = Cr.guestFuel(p, 5), na = Cr.guestArm(p, 2);
	ok('9. no Fuel or Munitions for a guest from a carrier with no such service', !nf.ok && nf.code == 'nofit' && !na.ok && na.code == 'nofit');
	c.services = {refuel: day, repair: day, carto: day}; c.hold = {Fuel: 10, Munitions: 3, Iron: 50};
	ok('10. fitted, a guest may use refuel, repair and rearm, and cartographics', Cr.guestServices(c).join() == 'refuel,repair,carto');
	const f1 = Cr.guestFuel(p, 4), f2 = Cr.guestFuel(p, 40), f3 = Cr.guestFuel(p, 1), f4 = Cr.guestFuel(p, 0);
	ok('11. a guest\'s tanks are filled from the owner\'s hold, a tonne a cell: what is asked while there is some, the rest of it, then none', f1.ok && f1.moved == 4 && f2.ok && f2.moved == 6 && !f3.ok && f3.code == 'none' && !f4.ok && f4.code == 'full' && c.hold.Fuel === undefined, {f1, f2, f3, f4, hold: c.hold});
	const r1 = Cr.guestArm(p, 4.2), m1 = c.hold.Munitions, r2 = Cr.guestArm(p, 1.5), r3 = Cr.guestArm(p, 0);
	ok('12. a guest\'s magazines from the hold: all that is missing in whole tonnes, or none of it', !r1.ok && r1.code == 'short' && r1.need == 5 && m1 == 3 && r2.ok && r2.tons == 2 && c.hold.Munitions == 1 && !r3.ok && r3.code == 'full', {r1, r2, r3});
	c.hold.Fuel = 8; Cr.setStores(p, false); const k1 = Cr.guestFuel(p, 2), k2 = Cr.guestArm(p, 1), own = Cr.refuel(p, 0, 2);
	ok('13. the stores kept for the owner: a guest draws nothing, the owner as before, and the guest\'s services are still those fitted', !Cr.storesOpen(c) && !k1.ok && k1.code == 'closed' && !k2.ok && k2.code == 'closed' && own.ok && own.moved == 2 && c.hold.Fuel == 6 && Cr.guestServices(c).length == 3, {k1, k2});
	Cr.setStores(p, true);
	/* ---- what travels ---- */
	const x0 = Wg.packCarrier(c, col, day), u0 = Wg.unpackCarrier(JSON.parse(JSON.stringify(x0)));
	ok('14. a host that says nothing of its list (an older game) is taken as before: the whole wing may dock, no services', u0 && u0.dock === null && u0.svc.length == 0 && u0.stores === false && Wg.carrierLets(u0, 1) && Wg.carrierLets(u0, 3) && !Wg.carrierLets(null, 1));
	const x1 = Wg.packCarrier(c, col, day, {dock: [2, 0, 9, 2.5, 3], svc: Cr.guestServices(c).concat('hangar'), stores: true}), u1 = Wg.unpackCarrier(JSON.parse(JSON.stringify(x1)));
	ok('15. the host tells the wing which seats may dock, the services open to a guest and whether the stores are: nothing else of it travels (no hold, no friends\' names, no price)', u1 && u1.dock.join() == '2,3' && u1.svc.join() == 'refuel,repair,carto' && u1.stores === true && Wg.carrierLets(u1, 2) && !Wg.carrierLets(u1, 1) && !/Ada|Iron|Fuel|paid|friends/.test(JSON.stringify(x1)), {x1, u1});
	const u2 = Wg.unpackCarrier(Object.assign({}, x1, {dk: ['1', 1, 1, 7, -1], sv: ['market', 'carto', 5], st: 'yes'}));
	ok('16. what arrives is made safe: seats that are seats, once each; services a guest may have; the stores open only when said so', u2 && u2.dock.join() == '1' && u2.svc.join() == 'carto' && u2.stores === false, u2);
	const asks = [{k: 'fcq', q: 'fuel', n: 3, i: 1}, {k: 'fcq', q: 'arm', n: 0.5, i: 7}], noAsks = [{k: 'fcq', q: 'iron', n: 3, i: 1}, {k: 'fcq', q: 'fuel', n: 0, i: 1}, {k: 'fcq', q: 'fuel', n: 1e9, i: 1}, {k: 'fcq', q: 'fuel', n: 3, i: 1.5}, {k: 'fcq', q: 'fuel', n: '3', i: 1}, null];
	const anss = [{k: 'fcr', q: 'fuel', i: 1, ok: 1, n: 3}, {k: 'fcr', q: 'arm', i: 2, ok: 0, n: 0, w: 'short'}], noAnss = [{k: 'fcr', q: 'fuel', i: 1, ok: true, n: 3}, {k: 'fcr', q: 'fuel', i: 1, ok: 1, n: -1}, {k: 'fcr', q: 'fuel', i: 1, ok: 0, n: 0, w: 'because'}, {k: 'fcr', q: 'x', i: 1, ok: 1, n: 1}];
	ok('17. a guest\'s question and the host\'s answer are checked whole: Fuel or Munitions, a number of tonnes, a number of its own; anything else is dropped', asks.every(Wg.askOk) && !noAsks.some(Wg.askOk) && anss.every(Wg.ansOk) && !noAnss.some(Wg.ansOk));
	/* ---- the game's own use of them ---- */
	const play = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8'), port = fs.readFileSync(path.join(DIR, 'port.js'), 'utf8');
	ok('18. the host works the seats out from its list and tells them with its carrier; a guest the list leaves out is given no pad, in the guest\'s game and in the host\'s', /Cr\.mayDock\(c, \{name: W\.names\.get\(k\), wing: true\}\)/.test(play) && /Wg\.packCarrier\(c, ownColour\(\), [^;]+, more\)/.test(play) && /cs\.guest && game\.wing && !Wg\.carrierLets\(game\.wing\.fc, game\.wing\.N\.id\)/.test(play) && /!Cr\.mayDock\(c, \{name: game\.wing\.names\.get\(seat\), wing: true\}\)/.test(play));
	ok('19. the hold is touched only in the host\'s game, on a question that is whole, from a pilot aboard whom the list lets dock', /function wingCarrierServe\(m, f\) \{[^}]*!Wg\.askOk\(m\)/.test(play) && /if \(!aboard \|\| !Cr\.mayDock\(c, \{name: who, wing: true\}\)\) return ans\(false, 0, 'no'\)/.test(play) && /if \(m\.k == 'fcq'\) return wingCarrierServe\(m, f\)/.test(play) && /if \(m\.k == 'fcr'\) return wingCarrierAns\(m\)/.test(play));
	ok('20. a guest\'s screen does only what is open to a guest: the hold\'s buttons, the market\'s and the hangar\'s never reach it', /if \(env\.guest\) \{[\s\S]{0,1800}else return \}/.test(port) && !/gs(load|unload|order|refine)/.test(port));
} catch (e) { N++; console.log('FAIL (threw) ' + (e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
