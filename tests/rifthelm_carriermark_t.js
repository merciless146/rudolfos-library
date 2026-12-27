/* Rifthelm: the fleet carrier's mark on the star map, and the host's carrier on a wing guest's star map and orrery
   (apps/rudolf-rifthelm/www/map.js, orrery.js, carrierwords.js, play.js mapCarrier; docs/plan-rifthelm-carriers.md Part 4's
   "the map shows where it is" and Part 5, item 3), in node: the words and the rules. The pictures are in the browser test.
     node tests/rifthelm_carriermark_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const W = require(path.join(DIR, 'carrierwords.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const src = f => fs.readFileSync(path.join(DIR, f), 'utf8'), map = src('map.js'), orr = src('orrery.js'), play = src('play.js');
	const asked = [...(map + '\n' + orr).matchAll(/'((?:The wing\\'s carrier|Your carrier)[^']*(?:\\'[^']*)*)'/g)].map(m => m[1].replace(/\\'/g, '\''));
	const wing = asked.filter(x => x.startsWith('The wing')), langs = W.CODES;
	ok('1. the star map and the orrery ask for the carrier\'s lines in two voices, the pilot\'s own and the wing\'s, and every one is in the table', asked.length >= 10 && wing.length >= 5 && asked.every(x => W.WORDS[x]), asked.filter(x => !W.WORDS[x]));
	ok('2. each is in the eight other languages, keeping its {n} and {w}', langs.length == 8 && asked.every(en => langs.every(l => { const t = W.WORDS[en][l]; return typeof t == 'string' && t && t != en && (en.match(/\{\w\}/g) || []).every(v => t.includes(v)) })));
	ok('3. the wing\'s lines are the pilot\'s own with the owner changed: one for each place the pilot\'s own carrier is spoken of', ['The wing\'s carrier {n} is parked here', 'The wing\'s carrier {n} is parked here, under orders', 'The wing\'s carrier {n} is under orders to move here', 'The wing\'s carrier {n} is under orders to jump here', 'The wing\'s carrier: {n}, by {w}'].every(x => wing.includes(x)), wing);
	ok('4. the game tells the map where the carrier is and where it is bound, in parsecs, and a guest\'s map of the host\'s, marked as a guest\'s', /map\.carrier = c \? \{name: c\.name, at: c\.at\.star, p: c\.at\.p\.slice\(\)/.test(play) && /moveP: c\.move \? c\.move\.p\.slice\(\) : null/.test(play) && /: fc \? \{name: fc\.name, at: fc\.star, p: fc\.at\.slice\(\)[\s\S]{0,400}guest: true, owner:/.test(play) && /W\.fc = fc; mapCarrier\(\);/.test(play));
	ok('5. a guest is shown the host\'s carrier and is given no button to order it: not in the orrery, not on the star map, not by the game', /if \(!K \|\| K\.guest \|\| !o \|\| o\.kind == 'belt'\) return null/.test(orr) && /else if \(K\.guest\) \{ text\(/.test(map) && /if \(map\.sel && !wingGuest\(\)\) carrierOrder\(map\.sel\)/.test(play));
	ok('6. the mark is drawn only in the galaxy the carrier is in (the map shows one: the galaxy or the Rift), and its diamonds pick their stars', /String\(M\.carrier\.at\)\.startsWith\('R:'\) == rift/.test(map) && /M\.hits\.push\(\{x, y, kind: 'star', s: by\[id\]\}\)/.test(map));
} catch (e) { N++; console.log('FAIL (threw) ' + (e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
