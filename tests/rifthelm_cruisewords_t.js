/* Rifthelm's cruise words, hints and help (docs/plan-rifthelm-cruise.md, Part 8), in Node:
     node tests/rifthelm_cruisewords_t.js */
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const I = require(path.join(DIR, 'i18n.js')), Cw = require(path.join(DIR, 'cruisewords.js')), Kz = require(path.join(DIR, 'cruisers.js')), Wz = require(path.join(DIR, 'wingcruise.js')), St = require(path.join(DIR, 'settings.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 1500) : '')) } };
const langs = I.LANGS.slice(1).map(l => l[0]), W = Cw.WORDS, holes = s => (s.match(/\{\w+\}/g) || []).sort().join();
{
	const bad = Object.keys(W).filter(k => langs.some(l => !W[k][l] || holes(W[k][l]) != holes(k)));
	ok('1. every line in all nine languages, with the same things put into it', langs.length == 8 && Object.keys(W).length > 50 && !bad.length, bad);
	const script = {ru: /[а-яё]/i, zh: /[\u4e00-\u9fff]/, ja: /[\u3040-\u30ff\u4e00-\u9fff]/, ko: /[\uac00-\ud7af]/}, off = []; for (const k in W) for (const l in script) if (!script[l].test(W[k][l])) off.push(l + ': ' + k);
	for (const k in W) for (const l of ['es', 'pt', 'fr', 'de']) if (/[\u0400-\u04ff\u3040-\u9fff\uac00-\ud7af]/.test(W[k][l])) off.push(l + ': ' + k);
	ok('2. each in its own language\'s writing, none in another\'s place', !off.length, off);
	const twice = Object.keys(W).filter(k => Kz.WORDS[k] || Wz.WORDS[k] || I.EN.includes(k)); ok('3. none said twice, in this list and another', !twice.length, twice);
}
{
	/* what the cruise's own code says to the player goes through the languages: no say(...) or no(...) there in English alone */
	const src = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a); return src.slice(i, j) };
	const parts = [cut('/* ---------------- ships in cruise (0.9.87', '\nif (DEBUG)'), cut('/* ---------- (0.9.118) the cruisebreaker across the wing', '/* what your state carries of cruise, every third time')], plain = [];
	/* (up to the end of the contest's own functions: what follows there is normal space's) */
	parts[0] = parts[0].slice(0, parts[0].indexOf('function cruDropped('));
	for (const s of parts) for (const m of s.matchAll(/\b(?:say|no)\((?!tr\(|t,|safe|wakeText)([^\n]{0,60})/g)) if (/^'[A-Za-z]|^[^()]*\+ '/.test(m[1])) plain.push(m[1]);
	ok('4. the cruise code says nothing in English alone', parts.every(s => s.length > 4000) && !plain.length, plain);
	const all = Object.assign({}, W, Kz.WORDS, Wz.WORDS), asked = new Set(); for (const s of parts) for (const m of s.matchAll(/tr\(((?:[^()]|\([^()]*\))*)\)/g)) for (const q of m[1].replace(/\{[^}]*\}\)?$/, '').matchAll(/'([A-Z{](?:[^'\\]|\\.)+)'/g)) asked.add(q[1]);
	const none = [...asked].filter(k => !all[k] && !I.EN.includes(k)); ok('5. and every line it asks for is there (' + asked.size + ')', asked.size > 40 && !none.length, none);
	for (const [n, f] of [['hud.js', /TT\('([^']+)'\)/g]]) { const s = fs.readFileSync(path.join(DIR, n), 'utf8'), c = s.slice(s.indexOf('function contest('), s.indexOf('function manifest(')), miss = [...c.matchAll(f)].map(m => m[1]).filter(k => !all[k] && !I.EN.includes(k)); ok('6. the contest\'s panel too', !miss.length, miss) }
}
{
	const H = Cw.HINTS, bad = Object.entries(H).filter(([id, [t, x, k]]) => !/^[a-z]{2,12}$/.test(id) || !W[x] || !(W[t] || Kz.WORDS[t] || I.EN.includes(t)) || !!k != /\{k\}/.test(x) || k && !St.ACTION[k]);
	ok('7. a hint each for cruise, wakes, the cruisebreaker and being hunted, each with its title, its text and its key', Object.keys(H).join() == 'cruise,wake,breaker,hunted' && !bad.length, bad);
	ok('8. the help: cruise, wakes and the cruisebreaker', Cw.HELP.map(h => h[0]).join() == 'Cruise,Wakes,Cruisebreaker' && Cw.HELP.every(h => W[h[1]]));
	const S = Object.values(H).flatMap(h => [h[1], ...langs.map(l => W[h[1]][l])]).map(Cw.secs); ok('9. shown for 10 to 20 seconds, by their length', S.every(x => x >= 10 && x <= 20) && Cw.secs('x') == 10 && Cw.secs(H.wake[1]) > Cw.secs(H.cruise[1]), S);
}
{
	const wide = q => { let n = 0; for (const c of q) n += /[\u3000-\u9fff\uff00-\uffef]/.test(c) ? 13 : 7; return n }, bad = []; let n = 0;
	for (const k in W) for (const t of [k, ...Object.values(W[k])]) for (const room of [180, 316]) { const L = Cw.wrap(t, room, wide); n++; if (L.some(l => wide(l) > room + 13 * 2 || !l) || L.join('').replace(/\s/g, '') != t.replace(/\s/g, '') || L.some(l => /^[、。，．：；！？）」]/.test(l))) bad.push([room, L]) }
	ok('10. in lines no wider than the room, nothing lost, no line begun with a closing mark (' + n + ')', !bad.length, bad.slice(0, 2));
	ok('11. a word longer than the room keeps a line of its own', Cw.wrap('a bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb c', 100, wide).join('|') == 'a|bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb|c' && !Cw.wrap('', 100, wide).length);
}
{
	const acts = Object.keys(St.ACTION), D = St.DEFAULTS(), s = St.sanitise({hints: {on: 'x', seen: ['cruise', 'cruise', 4, '<b>', 'wake']}}, acts, ['en']), old = St.sanitise({graphics: {}}, acts, ['en']);
	ok('12. the hints are on, and what was shown is kept with the settings; a save from before has them all to come', D.hints.on && !D.hints.seen.length && s.hints.on && s.hints.seen.join() == 'cruise,wake' && old.hints.on && !old.hints.seen.length && St.sanitise({hints: {on: false}}, acts, ['en']).hints.on === false, [s.hints, old.hints]);
	const S = St.DEFAULTS(), keys = {breaker: ['Digit4'], flare: ['KeyB']}; S.controls.keys = {flare: ['Digit4']}; const B = St.bindings(keys, S), S2 = St.DEFAULTS();
	ok('13. the cruisebreaker\'s key does not take one you had given to something else; it is among the Simple scheme\'s keys', !B.breaker.length && B.flare.join() == 'Digit4' && St.bindings(keys, S2).breaker.join() == 'Digit4' && St.SIMPLE.includes('breaker'), B);
}
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
