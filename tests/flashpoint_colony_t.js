/* Rifthelm: Flashpoint 0.22.0's security for independent colonies (docs/plan-flashpoint.md "The next items" entry 1, Part 2d):
   who pays (the colony itself in its scrip, or a sponsor in its coin), the mercenary's standing with a colony (+20 held, −10
   lost, kept through the save, a save without it loading), the treasury (25% of an independent colony's trade, a defence's pay
   taken from it), the scrip at the exchange (8% wherever it is changed, 15% on the black market), and the words in all nine
   languages. (The board, the battle and the slip: tests/flashpoint_indep_browser_t.js.) */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www';
const Fc = require(W + '/flashpoint/fp-colony.js'), M = require(W + '/flashpoint/merc.js'), Mk = require(W + '/flashpoint/fp-market.js'), STR = require(W + '/flashpoint/fp-strings.js');
const F = require(W + '/factions.js'), E = require(W + '/economy.js'), Co = require(W + '/colonies.js');
const fs = require('fs');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const star = {id: '-3,0,23/#0', name: 'Ulu'}, code = Co.scripCode(star);
const indep = {id: star.id, star: {id: star.id, name: 'Ulu', at: [0, 0, 0]}, independent: true, sponsor: null, scrip: code, stage: 'done'};
const spons = Object.assign({}, indep, {independent: false, sponsor: 'major3', scrip: undefined});
const p1 = Fc.payer(indep, F), p2 = Fc.payer(spons, F);
ok('1. an independent colony pays its own defence in its scrip, under its own name; a sponsored one through its sponsor in its coin', Fc.isScrip(code) && p1.indep && p1.side == 'colony' && p1.code == code && !p2.indep && p2.side == 'major3' && p2.code == F.byId('major3').currency.code, {code, p1, p2});
ok('2. an independent colony with no scrip hires no one; no great power\'s coin reads as a scrip', Fc.payer(Object.assign({}, indep, {scrip: null}), F) === null && F.majors().every(o => !Fc.isScrip(o.currency.code)));
const mil = Fc.militia(indep);
ok('3. its militia under its name, in colours of its own (the same each time)', mil.indep && mil.name == 'Ulu' && /^#[0-9a-f]{6}$/.test(mil.cols.field) && JSON.stringify(Fc.militia(indep)) == JSON.stringify(mil));
const w = F.wars()[0], m = M.make('m1', w.a, {name: 'Kade', diff: 'pilot'}, 200), rep0 = JSON.stringify(m.rep);
ok('4. a new mercenary has no standing with any colony', JSON.stringify(m.cols) == '{}' && Fc.standing(m, star.id) == 0);
const d1 = Fc.stand(m, star.id, true), d2 = Fc.stand(m, star.id, true), d3 = Fc.stand(m, star.id, false);
ok('5. a defence held +20, lost −10, with the colony alone: no power\'s standing moved', d1 == 20 && d2 == 20 && d3 == -10 && Fc.standing(m, star.id) == 30 && JSON.stringify(m.rep) == rep0, m.cols);
for (let i = 0; i < 80; i++) Fc.stand(m, 'x', true);
ok('6. standing held within ±1000', Fc.standing(m, 'x') == 1000);
const back = M.unpack(M.pack(m));
ok('7. kept through the save, and the save read back whole, its fields in their order', back && back.cols[star.id] == 30 && JSON.stringify(back) == JSON.stringify(m));
const raw = M.pack(m); delete raw.cols; const old = M.unpack(raw), bad = M.unpack(Object.assign(M.pack(m), {cols: {a: 'x', b: 5.4, ['k'.repeat(90)]: 3}}));
ok('8. a save from before it loads with none; a bad entry dropped, the mercenary kept', old && JSON.stringify(old.cols) == '{}' && bad && JSON.stringify(bad.cols) == '{"b":5}', bad && bad.cols);
const many = {cols: {}}; for (let i = 0; i < Fc.KEEP + 30; i++) Fc.stand(many, 'c' + i, true);
ok('9. at most ' + Fc.KEEP + ' colonies kept, the oldest dropped first', Object.keys(many.cols).length == Fc.KEEP && !('c0' in many.cols) && ('c' + (Fc.KEEP + 29)) in many.cols);
/* the treasury */
const t0 = Co.treasury({id: 'q', treas: 9000}, [{col: 'q', su: 2500}, {col: 'other', su: 400}, {col: 'q', su: 0}]);
ok('10. an independent colony\'s treasury takes 25% of its trade (a sponsored one\'s 15%), and a defence\'s pay comes out of it', Co.COL.treasury.indep == 0.25 && Co.COL.treasury.share == 0.15 && t0 == 6500, {t0, t: Co.COL.treasury});
/* the exchange: the scrip registered as colonies.js registers a pilot's colonies' */
E.registerScrip(code, () => 2.5);
const maj = F.byId(w.a), home = Mk.station(Mk.capital(w.a)), day = 200, c1 = maj.currency.code, ctx = {};
const a = Mk.change(1000, code, c1, home, day, ctx), b = Mk.change(1000, code, c1, home, day, ctx, true), c = Mk.change(1000, c1, code, home, day, ctx), x = Mk.change(1000, c1, F.majors().find(o => o.id != w.a && F.relation(o.id, w.a) >= 0).currency.code, home, day, ctx);
const want = 1000 * E.rate(c1, day, ctx) / 2.5;
ok('11. the scrip changed at a power\'s port at a free port\'s 8%, either way; on the black market at 15%; the powers\' own coins at the port\'s spreads as ever', a.ok && a.cut == 0.08 && Math.abs(a.amount - want * 0.92) < 1e-6 && b.ok && b.cut == 0.15 && c.ok && c.cut == 0.08 && x.ok && x.cut < 0.08, {a, b, c, x});
const mm = {wallet: {[code]: 500}}, r = Mk.exchange(mm, 200, code, c1, home, day, ctx);
ok('12. scrip in the wallet like any coin: changed out of it, into the coin', r.ok && mm.wallet[code] == 300 && mm.wallet[c1] > 0 && Mk.exchange(mm, 400, code, c1, home, day, ctx).why == 'money');
ok('13. the scrips the galaxy knows, by colony, for the exchange\'s lists', JSON.stringify(Fc.scrips([indep, spons, {independent: true, scrip: 'bad'}])) == JSON.stringify({[code]: 'Ulu'}));
const src = fs.readFileSync(W + '/flashpoint/flashpoint.js', 'utf8') + fs.readFileSync(W + '/flashpoint/fp-shop.js', 'utf8');
const words = ['An independent colony, paying in its own scrip · your standing with {c}: {n} (held +20, lost −10)', '{c} scrip', 'A colony\'s scrip is changed at 8% anywhere.'];
ok('14. its words in all nine languages, and used', words.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k.replace(/'/g, '\\\''))), words.filter(k => !STR[k] || !src.includes(k.replace(/'/g, '\\\''))));
console.log('\n' + P + ' passed, ' + Fa + ' failed'); process.exit(Fa ? 1 : 0);
