/* Rifthelm's great powers' flags and emblems (0.9.6): each made from its people's own facts (sun, world, sight,
   build, years, coin, government), every one different, well-formed, and with no borrowed sign.
     node tests/rifthelm_flags_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const F = require(path.join(W, 'factions.js')), Fl = require(path.join(W, 'flags.js')), T = require(path.join(W, 'travel.js'));
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const M = F.majors(), S = M.map(m => Fl.spec(m)), flags = M.map(m => Fl.flag(m)), ems = M.map(m => Fl.emblem(m));
const wellFormed = s => /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]*viewBox="[\d. ]+">/.test(s) && s.endsWith('</svg>') && !/NaN|undefined|null|<script|href|url\(/.test(s) && (s.match(/<g /g) || []).length == (s.match(/<\/g>/g) || []).length;
ok('1. every great power has a flag (3 by 2) and an emblem (square), well-formed drawings with nothing loaded from outside', flags.length >= 6 && flags.every(wellFormed) && ems.every(wellFormed) && flags.every(s => /viewBox="0 0 300 200"/.test(s)) && ems.every(s => /viewBox="0 0 100 100"/.test(s)));
ok('2. no two powers share a flag, nor an emblem', new Set(flags).size == M.length && new Set(ems).size == M.length);
/* ...and not by a hair: no two powers share layout, field and second colour together */
ok('2b. ...and no two share their layout and both colours', new Set(S.map(s => [s.gov, s.arms && s.gov == 'Directorate', s.field, s.second].join())).size == M.length, S.map(s => [s.gov, s.field, s.second].join()));
ok('3. the sun is their star\'s colour and its size in their sky: a cooler star redder and larger', M.every((m, i) => S[i].sun == Fl.sunCol(m.star.T) && S[i].sunR == Fl.sunSize(m.star.T)) && Fl.sunSize(3600) > Fl.sunSize(4500) && Fl.sunSize(4500) > Fl.sunSize(5800) && Fl.sunCol(3600) != Fl.sunCol(5800) && M.every((m, i) => flags[i].includes('fill="' + S[i].sun + '"')));
ok('4. their shape is their world\'s making: wings for a light world\'s people, a mountain for a heavy one\'s, an orbit between', M.every((m, i) => S[i].device == {light: 'wings', heavy: 'mountain', balanced: 'orbit'}[m.species.build]) && M.every((m, i) => (S[i].device == 'mountain') == flags[i].includes('<polygon points="10,84')));
ok('5. their marks count their years, one for each ten thousand, and are shaped as their coin', M.every((m, i) => S[i].years == Math.max(3, Math.min(9, Math.round(m.age / 10000))) && S[i].coin == m.currency.name.split(' ').pop()), S.map(s => [s.years, s.coin]));
ok('6. the field is a shade of their world (sea, land, forest, hot, haze), the second colour one of their sight\'s', M.every((m, i) => { const h = m.home, w = h.bars >= 5 ? 'haze' : h.Ts >= 310 ? 'hot' : h.type == 'Forest' ? 'forest' : h.type == 'Terra' ? 'land' : 'sea'; return S[i].world == w && Fl.FIELDS[w].some(f => f[0] == S[i].field && f[1] == S[i].shade) && Fl.SIGHTS[m.species.sight].includes(S[i].second) }));
/* (0.9.6) told apart in a fight */
F.relations();
const pairs = []; for (const m of M) for (const e of m.enemies || []) if (m.id < e) pairs.push([Fl.spec(m), Fl.spec(F.byId(e))]);
ok('6b. no two powers at war fly colours that could be mistaken: every pair of enemies\' fields are far apart (CIE Lab ' + Fl.APART.field + ' and more) and differ in lightness (' + Fl.APART.light + ' and more: it holds for eyes that confuse red and green)', pairs.length >= 12 && pairs.every(([a, b]) => Fl.dE(a.field, b.field) >= Fl.APART.field && Fl.dL(a.field, b.field) >= Fl.APART.light && Fl.clear(a, b)), pairs.filter(([a, b]) => !Fl.clear(a, b)).map(([a, b]) => [a.name, b.name, Math.round(Fl.dE(a.field, b.field)), Math.round(Fl.dL(a.field, b.field))]));
ok('6c. ...and where enemies\' fields are only fairly far apart, their second colours differ as well', pairs.every(([a, b]) => Fl.dE(a.field, b.field) >= Fl.APART.near || Fl.dE(a.second, b.second) >= Fl.APART.second));
ok('6d. every second colour shows on its own field (or is parted from it by a line), and some powers keep the plain shades', S.every(s => Fl.contrast(s.field, s.second) >= 1.25) && S.some(s => s.plain) && Fl.FIELDS.sea[0][0] == Fl.FIELD.sea && Fl.SIGHTS.infrared[0] == Fl.SIGHT.infrared);
ok('7. where the air is thin the marks are joined into a constellation, and only there', M.every((m, i) => S[i].stars == (m.home.bars < 0.4) && flags[i].includes('<polyline') == S[i].stars));
ok('8. the layout is their government: the same government, the same layout; different governments, different ones', (() => { const lay = s => s.replace(/<g transform[\s\S]*<\/g>/, '').replace(/#[0-9a-f]{6}/g, '#').replace(/ stroke="#" stroke-width="5"/g, ''); const by = {}; M.forEach((m, i) => { const k = S[i].gov + (S[i].gov == 'Directorate' ? S[i].arms : ''); (by[k] = by[k] || new Set()).add(lay(flags[i])) }); const all = Object.values(by); return all.every(x => x.size == 1) && new Set(all.map(x => [...x][0])).size == all.length })());
ok('9. two colours too alike side by side are parted by a line', S.every(s => (Fl.contrast(s.field, s.second) < 1.6) == !!s.fim));
ok('10. a system\'s government says whose flag flies there', (() => { const m = M[0], g = T.government(m.star, 0); return g.power == m.id && g.superpower == m.name.replace(/^The /, '') })());
ok('11. the page\'s helper: an <img> for a great power, nothing for anyone else', /^<img class="rift-flag" alt="" width="21" height="14" src="data:image\/svg\+xml/.test(Fl.img(M[0], 14)) && Fl.img(F.minors()[0], 14) === '' && Fl.img(null, 14) === '');
console.log(P + '/' + (P + Fa) + ' passed'); process.exit(Fa ? 1 : 0);
