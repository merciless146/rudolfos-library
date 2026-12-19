/* Flashpoint 0.18.0 (Part 2d items 1 and 2; Part 5 items 1, 2 and 4): a tour kept in a mercenary's save, the board's words in
   all nine languages, a Dreadnought's objective share on the pay slip, and the assaults' functions the board leans on. */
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
console.log('\n' + P + ' passed, ' + Fa + ' failed'); process.exit(Fa ? 1 : 0);
