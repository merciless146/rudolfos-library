/* Flashpoint 0.19.0 (Part 2d item 1): a retainer kept in a mercenary's save, one not sound dropped, and its words in all nine
   languages. (The board, the slip's 15%, the stipend and its endings: tests/flashpoint_retainer_browser_t.js.) */
'use strict';
const W = __dirname + '/../apps/rudolf-rifthelm/www';
const M = require(W + '/flashpoint/merc.js'), STR = require(W + '/flashpoint/fp-strings.js'), F = require(W + '/factions.js');
const fs = require('fs');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const w = F.wars()[0], m = M.make('m1', w.a, {name: 'Kade', diff: 'pilot', career: 0}, 200);
ok('1. a new mercenary holds no retainer', m.retainer === null);
m.retainer = {p: w.a, code: F.byId(w.a).currency.code, from: 200, paid: 207, n: 3, su: 640};
const back = M.unpack(M.pack(m));
ok('2. a retainer kept through the save, whole', back && back.retainer && JSON.stringify(back.retainer) == JSON.stringify(m.retainer), back && back.retainer);
ok('3. the save read back whole, its fields in their order', JSON.stringify(back) == JSON.stringify(m));
const bad = M.unpack(Object.assign(M.pack(m), {retainer: {p: 'nobody', code: 'X', from: 1, paid: 1}}));
ok('4. a retainer that isn\'t sound is dropped, the mercenary kept', bad && bad.retainer === null);
const src = fs.readFileSync(W + '/flashpoint/flashpoint.js', 'utf8');
const want = ['Your retainer', '{p} paid your stipend: {a} ({s} SU) for the week.', '{p} paid your stipend: {a} ({s} SU) for {n} weeks.', 'Your standing with {p} is below Allied: the retainer has lapsed.', 'A retainer from {p}', '{a} ({s} SU) a week · +15% on every battle for {p}',
	'Retained by {p}: +15% on their battles, {a} a week.', 'End the retainer', 'Retained by {p}.', 'Take the retainer', '{e} is at war with {p}: taking this contract ends your retainer.', 'Retainer: +15%'];
ok('5. its words in all nine languages, and used', want.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k.replace(/'/g, '\\\''))), want.filter(k => !STR[k] || !src.includes(k.replace(/'/g, '\\\''))));
console.log('\n' + P + ' passed, ' + Fa + ' failed'); process.exit(Fa ? 1 : 0);
