/* Rifthelm: the tutorial and prologue in Rudolf OS's other eight languages (apps/rudolf-rifthelm/www/prologuewords/;
   docs/plan-rifthelm-prologue.md, Part 7), in node: every line in each, with the same things filled in, in its own letters; the menus called what the
   game calls them there; and the ambush's words as long as the ambush needs them.
     node tests/rifthelm_prologuewords_t.js */
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), R = n => require(path.join(DIR, n)), vm = require('vm');
const W = R('prologuewords.js'), P = R('prologue.js'), I = R('i18n.js'), L8 = I.LANGS.map(l => l[0]).filter(l => l != 'en'), KEYS = Object.keys(W.EN);
let p = 0, f = 0;
const ok = (n, c, d) => { if (c) { p++; console.log('PASS ' + n) } else { f++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 1500) : '')) } };
const alone = Object.keys(W.LINES).join(); for (const l of L8) R('prologuewords/' + l + '.js');
const each = g => L8.flatMap(l => KEYS.filter(k => !g(W.LINES[l][k], W.EN[k], l, k)).map(k => [l, k, W.LINES[l][k]]));
const holes = s => [...new Set(String(s).match(/\{\w+\}/g))].sort().join();
{ const b = each(s => typeof s == 'string' && s.trim()), more = L8.flatMap(l => Object.keys(W.LINES[l]).filter(k => W.EN[k] == null).map(k => l + ' ' + k)); ok('1. each of the ' + KEYS.length + ' lines is in all eight, and none that English has not', alone == 'en' && L8.length == 8 && KEYS.length > 300 && !b.length && !more.length, [alone, b.slice(0, 8), more.slice(0, 8)]) }
{ const b = each((s, e) => holes(s) == holes(e)); ok('2. with the same things filled in: names, numbers, and the player\'s own keys', !b.length, b.slice(0, 8)) }
{ const SAME = ['ch.ixarmos', 'school', 'trade', 'boardSub'], b = each((s, e, l, k) => s != e || SAME.includes(k) || (k == 'drone' && ['pt', 'fr'].includes(l)) || (k == 'depot' && l == 'de') || (k == 'door.menu' && l == 'fr')); ok('3. none left in English', !b.length, b.slice(0, 8)) }
/* (what is written on the starport's buttons and the touch controls is in English there, and the names are names) */
{ const NAMES = /Core Security|Riftborn|Voria|Ixarmos|Dodo|Harrow|Maw|Marr|Market|Machinery|Refuel|Repair|Bulletin|Contacts|Status|Shipyard|Outfitting|Carto|Launch|Sell all|Held|wants|Buy|Route|You|MENU|YAW|THR|VERT|\{\w+\}/g, Q = {zh: /[ぁ-ヿ가-힣а-я]/, ja: /[가-힣а-я]/, ko: /[ぁ-ヿ一-鿿а-я]/, ru: /[ぁ-ヿ一-鿿가-힣]/};
	const b = each((s, e, l) => { const t = s.replace(NAMES, 'X'); return !(Q[l] && Q[l].test(s)) && (!Q[l] || !/[A-Za-z]{3,}/.test(t)) && (Q[l] || !/[Ѐ-ӿ぀-鿿가-힣]/.test(s)) && !/'|"|  /.test(s) && !/\b(the|and|your|you)\b/.test(t) }); ok('4. each in its own letters, and no English words but what is written on the buttons', !b.length, b.slice(0, 8));
	const fr = KEYS.map(k => W.LINES.fr[k]).filter(s => /[^ ][:;!?»]|«[^ ]/.test(s.replace(/\{\w+\}/g, 'x'))), es = KEYS.map(k => W.LINES.es[k]).filter(s => (s.match(/\?/g) || []).length != (s.match(/¿/g) || []).length || (s.match(/!/g) || []).length != (s.match(/¡/g) || []).length); ok('5. French with its spaces, Spanish with its marks at both ends', !fr.length && !es.length, [fr.slice(0, 5), es.slice(0, 5)]) }
/* the menus by the names they have in that language */
{ const ctx = {window: null, console}; ctx.window = ctx; ctx.addEventListener = () => {}; vm.createContext(ctx); for (const n of ['i18n.js', 'travelwords.js', 'navicons.js']) vm.runInContext(fs.readFileSync(path.join(DIR, n), 'utf8'), ctx);
	const M = {'scope.2.touch': ['Telescope'], 'jump.touch': ['Jump'], 'drill.2.touch': ['Internal systems'], 'drill.other': ['INOP'], 'reboot.touch': ['Reboot'], 'pulse.touch': ['Flare'], 'pulse.other.pad': ['Combat / analysis mode', 'Flare'], 'pulse.other': [], 'scoop.pad': ['Cargo hatch'], 'flee.hatch.touch': ['Cargo hatch'], 'signal.other': ['warmer', 'colder'], blackbox: ['Black box'], signal: ['Distress signal']}, b = [];
	for (const l of L8) { ctx.RiftI18n.setLang(l); for (const k in M) for (const w of M[k]) { const t = ctx.RiftI18n.T(w); if (t == w && w != 'INOP') b.push([l, w, 'not translated']); if (!W.LINES[l][k].toLowerCase().includes(t.toLowerCase())) b.push([l, k, t, W.LINES[l][k]]) } }
	ok('6. what she tells a pilot to choose is called what the menu calls it there', !b.length, b.slice(0, 6));
	const c = L8.filter(l => !W.LINES[l]['handin.other'].includes(W.LINES[l].hand) || !W.LINES[l].sortie.includes(W.LINES[l]['box.danger'].split(' ')[0])); ok('7. and so are the board\'s own button and its danger', !c.length, c) }
{ const x = (l, k) => P.secs(W.text(k, {lang: l, fill: {name: 'Ada'}})), A = P.AMBUSH, all = ['en'].concat(L8).map(l => { const a = x(l, 'last.1'), b = a + x(l, 'last.2'), c = b + x(l, 'last.3'), h = A.entry + A.lamps + A.turn; return [l, a, b, c, A.entry > a && A.entry < b && c > h && c < h + 4] });
	ok('8. in each the recorder\'s words last as long as the two take to wake: the lamps come on at the same line', all.every(q => q[4]), all) }
{ const r = L8.map(l => { const s = KEYS.filter(k => W.EN[k].length > 60).map(k => P.secs(W.LINES[l][k]) / P.secs(W.EN[k])); return [l, s.reduce((a, b) => a + b) / s.length] }); ok('9. a line stays about as long as the English one, in Chinese, Japanese and Korean too', r.every(q => q[1] > 0.75 && q[1] < 1.4), r) }
{ const s = W.LINES.de.look; delete W.LINES.de.look; const t = W.text('look', {lang: 'de'}); W.LINES.de.look = s; ok('10. a line missing from a language is said in English', t == W.EN.look) }
console.log(p + ' passed, ' + f + ' failed'); process.exit(f ? 1 : 0);
