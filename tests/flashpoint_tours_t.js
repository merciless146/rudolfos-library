/* Flashpoint 0.18.0 (Part 2d items 1 and 2; Part 5 items 1, 2 and 4): a tour kept in a mercenary's save, the board's words in
   all nine languages, a Dreadnought's objective share on the pay slip, and the assaults' functions the board leans on;
   (Stage D, Part D10) a completion bonus that waits at the employer's port. */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www';
const M = require(W + '/flashpoint/merc.js'), B = require(W + '/flashpoint/fp-battle.js'), STR = require(W + '/flashpoint/fp-strings.js'), As = require(W + '/assaults.js'), F = require(W + '/factions.js');
const fs = require('fs');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };

/* the save */
const w = F.wars()[0], m = M.make('m1', w.a, {name: 'Kade', diff: 'pilot', career: 0}, 200);
ok('1. a new mercenary is on no tour', m.tour === null);
m.tour = {a: 'm200-abc', war: w.id, system: w.systems[0].id, world: 'Veiss b', side: w.a, code: F.byId(w.a).currency.code, from: 200, n: 2, su: 3300};
const back = M.unpack(M.pack(m));
ok('2. a tour kept through the save', back && back.tour && back.tour.a == 'm200-abc' && back.tour.n == 2 && back.tour.su == 3300 && back.tour.side == w.a, back && back.tour);
const bad = M.unpack(Object.assign(M.pack(m), {tour: {a: 'x', side: 'nobody'}}));
ok('3. a tour that isn\'t sound is dropped, the mercenary kept', bad && bad.tour === null);
/* the slip: a Dreadnought destroyed or the cannon wrecked shares the 3,000 SU pool by points, as a carrier sunk does */
const S = B.make({seed: 1, mode: 'dread', field: 'hollow', bots: false, attack: false}); S.over = 600; S.winner = S.dr.def; S.how = 'destroyed'; const me = B.player(S); me.pts.kills = 5;
const slip = B.paySlip(S, 'A', me.id, {base: 600, rate: 1, code: 'X'}, 'pilot'), share = slip.lines.find(l => l[0] == 'share');
ok('4. a Dreadnought destroyed: the defenders\' slip has its objective share', slip.won && share && share[1] > 0 && slip.lines.length == 4, slip.lines);
/* the assaults: one opened by a contract, its battle recorded, its hulls carried */
const day = 300, ev = [], st = [], sys = w.systems.find(s => As.fpWorlds(s.star).length), wd = As.fpWorlds(sys.star)[0];
const a = As.open(st, ev, {war: w.id, system: sys.id, world: wd.name, side: w.a, attack: true, day}, []);
ok('5. a contract on a contested world opens an assault there, the side attacking', a && a.world == wd.name && a.attacker == w.a && a.state.open, a && {world: a.world, att: a.attacker});
const r = As.battle(st, ev, a, {id: 't1', side: w.a, won: true, mode: 'koth', hull: {A: 0.7, B: 0.4}, day});
const h = As.hulls(r.assault, w.a, day, ev), h2 = As.hulls(r.assault, w.b, day, ev);
ok('6. its battle recorded: +18 war effort, the hulls carried over (each side its own first)', r.event && r.event.effort == 18 && h.A == 0.7 && h.B == 0.4 && h2.A == 0.4 && h2.B == 0.7, {e: r.event, h, h2});
const r2 = As.battle(st, ev, a, {id: 't2', side: w.a, won: true, mode: 'koth', hull: {A: 0.6, B: 0}, day: day + 1});
ok('7. their ship sunk: the assault over, won by the side, +30 more', r2.assault.state.res && r2.assault.state.res.winner == w.a && r2.assault.state.res.how == 'sunk' && ev.some(e => e.id == 'ae-' + a.id && e.effort == 30));
/* the words */
const src = fs.readFileSync(W + '/flashpoint/flashpoint.js', 'utf8');
const want = ['Assault on {w}: day {d} of {n} · our ship {a}%, theirs {b}%', 'A tour for {p}', 'Every battle of the assault on {w}, on the attack, until it ends', 'Every battle of the defence of {w}, until the assault ends', 'Each battle paid as a contract · +{a} ({s} SU) if {p} wins the assault',
	'Your tour', 'Leave the tour', 'Take the tour', 'End the tour', 'Are you sure?', 'Yes', 'Your tour is over', 'The assault on {w} is lost.', 'Battles on the tour', 'Completion bonus', 'War effort', '+{n} for {p}', 'The assault on {w}', 'over: won', 'over: lost',
	'our ship {a}%, theirs {b}%', 'your tour: {n} battles', 'Objective share: the Dreadnought destroyed', 'Objective share: the cannon wrecked', 'A tour takes every battle of an assault, with a bonus if it\'s won.'];
ok('8. the board\'s, the tour\'s and the slip\'s words in all nine languages, and used', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k.replace(/'/g, '\\\''))), want.filter(k => !STR[k] || !src.includes(k.replace(/'/g, '\\\''))));
/* (Stage D, Part D10; Part 2d item 5) the bonus that waits */
const Mk = require(W + '/flashpoint/fp-market.js'), k = M.make('m2', w.a, {name: 'Ona'}, 200), code = F.byId(w.a).currency.code, had = k.wallet[code] || 0;
ok('9. a new mercenary is owed nothing, and one saved before this neither', Array.isArray(k.owed) && !k.owed.length && (() => { const o = M.pack(k); delete o.owed; const u = M.unpack(o); return u && Array.isArray(u.owed) && !u.owed.length })());
M.owe(k, {p: w.a, code, n: 1234, su: 1500, world: 'Veiss b'}); M.owe(k, {p: w.b, code: F.byId(w.b).currency.code, n: 77, su: 1500, world: 'Orra c'});
ok('10. owed, it is not in the wallet, and is kept through the save', (k.wallet[code] || 0) == had && k.rec.paidSU == 0 && JSON.stringify(M.unpack(M.pack(k)).owed) == JSON.stringify(k.owed) && k.owed.length == 2, k.owed);
const free = Mk.station({k: 'free', id: F.minors().find(x => x.type == 'freeport').id}).holder, other = F.majors().find(x => x.id != w.a && x.id != w.b).id;
ok('11. nothing is paid at a free port or another power\'s', !M.collect(k, free).length && !M.collect(k, other).length && k.owed.length == 2);
const front = Mk.station(Mk.frontPort({side: w.a, sysName: 'Somewhere'})).holder, g1 = M.collect(k, front), after = k.wallet[code] - had, g2 = M.collect(k, front);
ok('12. at any port of the power that owes it, one behind a front too, it is paid once; what another power owes stays', g1.length == 1 && g1[0].n == 1234 && after == 1234 && !g2.length && k.wallet[code] - had == 1234 && k.rec.paidSU == 1500 && k.owed.length == 1 && k.owed[0].p == w.b, {g1, after, g2, owed: k.owed});
const bads = M.unpack(Object.assign(M.pack(k), {owed: [null, {p: 'nobody', code: 'X', n: 5, su: 5, world: 'x'}, {p: w.a, code, n: -5, su: 5, world: 'x'}, {p: w.a, code, n: 'lots', su: 5, world: 'x'}, {p: w.a, code, n: 5, su: 5, world: 'x', more: 1}]}));
ok('13. what isn\'t sound in a save is dropped, the rest kept', bads && bads.owed.length == 1 && bads.owed[0].n == 5 && !('more' in bads.owed[0]) && M.unpack(Object.assign(M.pack(k), {owed: 'x'})).owed.length == 0, bads && bads.owed);
const words = ['{a} ({s} SU), waiting for you at any port of {p}', 'Waiting for you at any port of {p}: {a}, the completion bonus for the assault on {w}.', 'Your completion bonus waits here: {a}', 'Your completion bonus', '{p} paid your completion bonus for the assault on {w}: {a} ({s} SU).'], holes = t => (t.match(/\{\w\}/g) || []).sort().join();
ok('14. its words in all nine languages, with the same blanks, and used', words.every(x => STR[x] && src.includes("tr('" + x + "'") && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[x][l] && holes(STR[x][l]) == holes(x))));
console.log('\n' + P + ' passed, ' + Fa + ' failed'); process.exit(Fa ? 1 : 0);
