/* Rifthelm: the cruisebreaker contest flown by a big ship's helm (docs/plan-rifthelm-big-ships.md, Part 7, item 4): both
   sides worked out with the computer's own hand (cruisers.js chase and slip), the helm's at 1. How it comes out, by hulls.
     node tests/rifthelm_helmbreak_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www'), K = require(W + '/cruisers.js'), S = require(W + '/ships.js'), Fl = require(W + '/flight.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 700) : '')) } };
const hull = id => S.ships().find(h => h.id == id), turn = id => Fl.create(hull(id)).spec.rates[0] / 2, HELM = 1;
/* one contest: att and def as {hull, skill, grade}; gives how it ended */
function fight(a, d, seed) {
	const att = {id: 'a' + seed, p: [0, 0, 0], f: [0, 0, 1], v: 3e5, size: hull(a.hull).size, turn: turn(a.hull), breaker: {grade: a.grade || 'C', size: 3}}, def = {id: 'd', p: [0, 0, 4e5], f: [0, 0, 1], v: 3e5, size: hull(d.hull).size, turn: turn(d.hull)};
	const X = K.contest(att, def, seed); X.att = att; X.def = def; X.v = 3e5; let how = null;
	for (let i = 0; i < 60 * 40 && !how; i++) { att.f = K.chase(X, att, a.skill, 1 / 60); def.f = K.slip(X, def, d.skill, 1 / 60); K.together(X, 1 / 60, null); how = K.contestStep(X, att.f, def.f, 1 / 60, false) }
	return how;
}
const share = (a, d, n) => { let w = 0; for (let i = 0; i < n; i++) if (fight(a, d, 'S' + i) == 'forced') w++; return w / n };
const N = 60, T = {
	'a Warden\'s helm breaking a trader\'s Atlas': share({hull: 'warden', skill: HELM}, {hull: 'atlas', skill: K.SKILL.trader}, N),
	'a Warden\'s helm breaking a pirate\'s Kestrel': share({hull: 'warden', skill: HELM}, {hull: 'kestrel', skill: K.SKILL.pirate}, N),
	'a Warden\'s helm breaking a Warden\'s helm': share({hull: 'warden', skill: HELM}, {hull: 'warden', skill: HELM}, N),
	'a Bastion\'s helm breaking a Warden\'s helm': share({hull: 'bastion', skill: HELM}, {hull: 'warden', skill: HELM}, N),
	'a pirate\'s Kestrel breaking a Warden\'s helm (if its breaker could hold one)': share({hull: 'kestrel', skill: K.SKILL.pirate}, {hull: 'warden', skill: HELM}, N),
	'a marshal\'s Warden breaking a Warden\'s helm': share({hull: 'warden', skill: K.SKILL.marshal}, {hull: 'warden', skill: HELM}, N),
	'a Warden\'s helm with a grade A breaker on a pirate\'s Kestrel': share({hull: 'warden', skill: HELM, grade: 'A'}, {hull: 'kestrel', skill: K.SKILL.pirate}, N)};
console.log('how often the attacker pulls the other out (of ' + N + ' contests each; the rest slip away):'); for (const k in T) console.log('  ' + (T[k] * 100).toFixed(0).padStart(3) + '%  ' + k);
const v = Object.values(T);
ok('1. every contest ends, as today, pulled out or slipped', ['forced', 'escape'].includes(fight({hull: 'warden', skill: 1}, {hull: 'warden', skill: 1}, 'x')));
ok('2. between helms, and a helm against a fighter, none is settled before it begins; a trader\'s slow freighter cannot slip a warship, as it cannot today', [v[1], v[2], v[3], v[4], v[6]].every(q => q > 0.05 && q < 0.95) && v[0] > 0.9, v);
ok('3. a slow freighter is easier for a big ship to hold than a nimble fighter', v[0] > v[1], [v[0], v[1]]);
ok('4. a better pilot against the helm does better than the helm against itself, and a better breaker helps', v[5] >= v[2] && v[6] >= v[1], [v[5], v[2], v[6], v[1]]);
ok('5. the same contest comes out the same each time (it is worked out, not luck in the telling)', fight({hull: 'warden', skill: 1}, {hull: 'kestrel', skill: 0.95}, 'S3') == fight({hull: 'warden', skill: 1}, {hull: 'kestrel', skill: 0.95}, 'S3'));
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
