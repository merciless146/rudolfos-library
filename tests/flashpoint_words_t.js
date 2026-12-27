/* Rifthelm: Flashpoint 0.38.1's words, without a browser (docs/plan-flashpoint-stage-d.md Part D10, item 1): every line of the radio
   its own (until 0.38.1 two were written twice, and a cannon lost was told as "The beacon is lost. Fall back."); battles say the
   lines of their own kind; every English text in Flashpoint's code that could be shown is in Rudolf OS's other eight languages, but
   for the names listed here.
     node tests/flashpoint_words_t.js */
const path = require('path'), fs = require('fs'), A = path.join(__dirname, '../apps/rudolf-rifthelm/www'), W = A + '/flashpoint';
const I = require(A + '/i18n.js'), STR = require(W + '/fp-strings.js'), CH = require(A + '/chooser.js').STR, CU = Object.assign({}, require(A + '/chatui.js').WORDS, require(A + '/voiceui.js').WORDS) /* (chat's and voice's, shared with Rifthelm) */, B = require(W + '/fp-battle.js');
global.window = {}; require(W + '/fp-game.js'); const G = window.RiftFpGame; delete global.window;   /* (the page's own: it needs a window to load into) */
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const LANGS = I.LANGS.map(l => l[0]).filter(l => l != 'en'), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const gaps = s => { const i = I.EN.indexOf(s); return LANGS.filter(l => !(STR[s] && STR[s][l]) && !(CH[s] && CH[s][l]) && !(CU[s] && CU[s][l]) && !(i >= 0 && I.TR[l] && I.TR[l][i])) };

/* ---- the radio ---- */
const src = bare(fs.readFileSync(W + '/fp-game.js', 'utf8')), at = src.indexOf('const RADIO = {'), block = src.slice(at, src.indexOf('};', at));
const keys = [...block.matchAll(/[{,]\s*(\w+): '(?:[^'\\]|\\.)*'/g)].map(m => m[1]), twice = keys.filter((k, i) => keys.indexOf(k) != i);
ok('1. the radio\'s ' + keys.length + ' lines, each key written once', keys.length > 80 && keys.length == Object.keys(G.RADIO).length && !twice.length, twice.length ? twice : [keys.length, Object.keys(G.RADIO).length]);
const mute = Object.keys(G.RADIO).filter(k => gaps(G.RADIO[k]).length);
ok('2. ...each in all nine languages', LANGS.length == 8 && !mute.length, mute);
const told = (S, side) => S.radio.filter(r => !side || r.side == side).map(r => G.RADIO[r.key]), run = (S, s, I2) => { for (let i = 0; i < s * 30 && !S.over; i++) B.step(S, I2 || {}) };
const Fd = require(W + '/fp-field.js');
{ const S = B.make({seed: 1, bots: false}), put = (u, x, z) => { u.x = x; u.z = z; u.y = Fd.groundAt(x, z) + 2.3 }, a = S.units.find(u => u.side == 'A'), b = S.units.find(u => u.side == 'B');
	for (const u of S.units) { u.phase = 0; put(u, u.side == 'A' ? 90 + u.i : -90 - u.i, 100) } put(a, -3, -3); run(S, 12); const got = S.ring.held; put(a, 90, 90); put(b, -3, -3); b.phase = 0; run(S, 22);
	ok('3. the cannon taken, then lost: its side is told to take it back, and nothing of a beacon', got == 'A' && S.ring.held != 'A' && told(S, 'A').includes('The cannon is ours. Hold the ring.') && told(S, 'A').includes('We\'ve lost the cannon. Take it back.') && !told(S).some(t => /beacon/.test(t)), {got, held: S.ring.held, told: told(S, 'A')}) }
{ const S = B.make({seed: 1, mode: 'bulwark', field: 'corewatch', bots: false, squad: 1, quick: true}), me = S.units[0], R = S.F.ANCHOR; run(S, 4); me.x = 20; me.z = 50; const w1 = told(S)[0];
	for (let k = 0; k < 6 && !S.over; k++) { if (S.bw.phase != 'wave') S.bw.ready[me.id] = true; run(S, 3.5); const c = S.bw.seed && B.byId(S, S.bw.seed.by); if (c) { c.x = R.x; c.z = R.z - 3 } run(S, 6) }
	ok('4. Bulwark: its wave is the Riftborn\'s, and the mission lost is the beacon\'s', w1 == 'Wave {n} of {of}: the Riftborn are coming.' && S.how == 'planted' && told(S).pop() == 'The beacon is lost. Fall back.', {w1, how: S.how, lost: S.bw.lost, last: told(S).pop()}) }
{ const S = B.make({seed: 1, mode: 'raid', field: 'colonyport', raiders: 2, bots: false}); run(S, 9); for (const u of S.units) if (u.side == 'B' && !u.out) { u.hp = 0; u.state = 'dead'; u.respawn = S.t + 10 } run(S, 30);
	ok('5. a raid: its second wave comes down, no Riftborn in it', S.raid.wave == 2 && told(S, 'A').includes('Wave {n} of {of} coming down!') && !told(S).some(t => /Riftborn/.test(t)), {wave: S.raid.wave, told: told(S, 'A')}) }

/* ---- every text ---- what looks like English to be read: a capital then a small letter, or a line that begins with what is filled in.
   What is left in English on purpose: names (people, makers, the game's own), keys as keyboards have them, and what no player sees */
const NAMES = new Set(('Rifthelm: Flashpoint|English|Escape|Esc|Space|Tab|Home|End|Backspace|Enter|Caps|Ins|Insert|Del|Num |View|Slash|Backslash|Inter,system-ui,sans-serif'
	+ '|Vesk|Halloran|Ruuth|Ostrander|Kaile|Merrow|Dunmore|Tasker|Ilith|Saarvo|Quenn|Brask|Tollis|Yvane|Corrow|Hesk|Amsel|Orrin|Talvy|Bexa|Corvin|Dray|Essa|Fenwick'   /* soldiers */
	+ '|Hal|Ves|Kor|Tam|Oru|Bel|Dra|Ist|Mar|Quo|Sen|Var|Tel|Rhu|Arms|Foundry|Armaments|Works|Defence Systems|Ordnance|Field Equipment|Ironworks'   /* makers' names, put together */
	+ '|Light|Medium|Heavy|Colony|The port|Drift Shafts|Night Market|The Galleries|Habitat Ring').split('|'));   /* parts of longer names, translated whole */
const left = []; let n = 0;
for (const f of fs.readdirSync(W).filter(f => /\.js$/.test(f) && f != 'fp-strings.js')) for (const m of bare(fs.readFileSync(path.join(W, f), 'utf8')).matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) { const t = m[1].replace(/\\(.)/g, '$1');
	if (!/^[A-Z][a-z']+([ ,.:].*)?$|^\{\w\} /.test(t) || /[<>=;]/.test(t) || NAMES.has(t)) continue; n++; if (gaps(t).length) left.push(f + ': ' + t) }
ok('6. every text Flashpoint shows is in all nine languages (' + n + ' looked at)', n > 700 && !left.length, left.slice(0, 12));
const kept = l => [...l].sort().join(), holes = Object.entries(STR).filter(([k, v]) => LANGS.some(l => !v[l] || kept(new Set(v[l].match(/\{\w+\}/g))) != kept(new Set(k.match(/\{\w+\}/g))))).map(x => x[0]);
ok('7. each of the ' + Object.keys(STR).length + ' strings has its eight, with the same things filled in', !holes.length, holes.slice(0, 8));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
