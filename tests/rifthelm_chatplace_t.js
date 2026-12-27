/* Chat's place line and the word Sector (docs/plan-rifthelm-drydock-sectors.md, Part 3, items 3 and 5), without a browser: the
   line that names the system is in all nine languages with the name's place in each; the word Sector has its eight translations;
   a name is put into the line as it stands (a name with $ in it too); the game's own wording asks for the line.
     node tests/rifthelm_chatplace_t.js */
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const I = require(path.join(DIR, 'i18n.js')), CU = require(path.join(DIR, 'chatui.js')), TW = require(path.join(DIR, 'travelwords.js')), Se = require(path.join(DIR, 'sectors.js')), G = require(path.join(DIR, 'galaxy.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 800) : '')) } };
const LINE = 'Read by the pilots of your wing in this star system: {name}.', OLD = 'Read by the pilots of your wing in this star system.', codes = I.LANGS.slice(1).map(l => l[0]);
const W = CU.WORDS[LINE] || {};
ok('1. the line that names the system is in the other eight languages, each with the name\'s place once, and none left in English', codes.every(c => W[c] && W[c].split('{name}').length == 2 && !/Read by/.test(W[c])) && codes.length == 8, W);
ok('2. each says what the line without a name says, with the name added (the same words before it, or round it)', codes.every(c => { const o = CU.WORDS[OLD][c].replace(/[.。]$/, ''), n = W[c]; return n.startsWith(o.slice(0, 3)) && n.length > o.length }), codes.map(c => [CU.WORDS[OLD][c], W[c]]));
const S = TW.WORDS.Sector || {};
ok('3. the word Sector has its eight translations: its own in each language that has one (Spanish writes it as English does)', codes.every(c => S[c]) && S.es == 'Sector' && codes.filter(c => c != 'es').every(c => S[c] != 'Sector') && new Set(codes.map(c => S[c])).size == 8, S);
I.add(CU.WORDS); I.add(TW.WORDS);
const got = codes.map(c => { I.setLang(c); return I.T(LINE, {name: 'Canis ' + I.T('Sector') + ' 4512-0731-9980'}) }); I.setLang('en');
ok('4. in each language the line holds the sector\'s name with the word in that language, and no empty place', got.every((t, i) => t.includes('Canis ' + S[codes[i]] + ' 4512-0731-9980') && !t.includes('{')), got);
ok('5. in English it reads as written; a name with a dollar sign in it stands as it is', I.T(LINE, {name: 'Vesh'}) == 'Read by the pilots of your wing in this star system: Vesh.' && I.T(LINE, {name: "A$&B$'C"}).includes(": A$&B$'C.") && I.T('{a} and {b}', {a: 1, b: 0}) == '1 and 0', I.T(LINE, {name: "A$&B$'C"}));
/* the name shown: an unclaimed star's generated name reads as its sector's, a claimed one's as itself */
const wild = G.starsNear(150, 20, 10, 8).find(s => Se.unclaimed(s)), gen = wild.name;
ok('6. an unclaimed system\'s generated name, shown, is its sector\'s name; a word that is no system\'s name is left alone', Se.show(gen) == Se.label(wild) && /^[A-Z][a-z]+ Sector \d{4}-\d{4}-\d{4}$/.test(Se.show(gen)) && Se.show('Brea') == 'Brea', [gen, Se.show(gen)]);
const PLAY = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8'), CHUI = fs.readFileSync(path.join(DIR, 'chatui.js'), 'utf8');
ok('7. the game gives chat that line with the system\'s shown name for a wing\'s System channel, and only a system\'s name passes through the sector names (never a pilot\'s name or a line)', PLAY.includes("['" + LINE + "', {name: placeShown(game.star.name, game.star.id)}]") && /Array\.isArray\(reads\) \? T\(reads\[0\], reads\[1\]\)/.test(CHUI) && !/placeShown\((W\.myName|shownName|nm)\b/.test(PLAY) && !/RiftSectors\.show(In)?\(/.test(CHUI));
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
