/* The navigation list's icons and colours without a browser (navicons.js): every kind the game can put in the list has an icon, a
   group and its words, read from the game's own data; a world not charted gives nothing away.  node tests/rifthelm_navicons_t.js */
'use strict';
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www'), src = n => fs.readFileSync(path.join(W, n), 'utf8'), req = n => require(path.join(W, n));
const N = req('navicons.js'), Np = req('navpick.js'), Sc = req('scene.js'), Sf = req('surface.js'), G = req('galaxy.js'), X = req('explore.js'), En = req('encounters.js'), T = req('travel.js'); let P = 0, F = 0;
const ok = (n, c, d) => { c ? P++ : F++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c || d === undefined ? '' : ' - ' + JSON.stringify(d).slice(0, 900))) };
/* what a drawing does to the canvas, as text */
function rec(f) { const L = []; let st = {}; const c = new Proxy({}, {get: (o, k) => k in st ? st[k] : k == 'globalAlpha' ? 1 : k == 'measureText' ? t => ({width: 6 * t.length}) : (...a) => { L.push(k + ':' + a.map(v => typeof v == 'number' ? v.toFixed(2) : v).join()) }, set: (o, k, v) => { st[k] = v; L.push(k + '=' + v); return true }}); f(c); return L.join('\n') }
const drawn = (b, o) => rec(c => N.draw(c, b.icon, 50, 50, '#fff', Object.assign({mine: b.mine}, o))), good = b => b && N.ICONS[b.icon] && N.GROUPS[b.group], all = (o, g) => Object.values(o).every(b => good(b) && b.group == g);
const map = (L, f) => Object.fromEntries(L.map(k => [k, f(k)])), seen = {seen: () => true}, kindsIn = (n, re) => [...new Set([...src(n).matchAll(re)].map(m => m[1]))];

/* the ports in space: scene.js's classes, and those travel.js gives a system */
const drawn0 = b => drawn(b), st = map(Object.keys(Sc.STATION), cls => N.about({cls, def: Sc.STATION[cls]}, {port: {cls}}));
ok('1. every class of station (scene.js), by its own icon', Object.keys(st).length >= 6 && all(st, 'structure') && Object.keys(st).every(k => st[k].icon == k), st);
const maw = N.about({cls: 'trefoil'}, {port: T.portsAt({id: 'R:heart', heart: true, rift: true, x: 0, y: 0, z: 0}, 200)[0]}); ok('2. the Marshals’ anchorage at the Maw is not a small outpost', maw.icon == 'marshals' && maw.group == 'structure', maw);
/* its drydock, as scene.js places it: never the port's own icon or words */
const dk = (cls, port) => N.about(Sc.drydockOf({cls, name: 'P', c: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], axis: [0, 0, 1]}), {port, mine: q => q.colony}), dks = map(Object.keys(Sc.STATION), cls => dk(cls, {cls})), dkm = dk('bloom', {cls: 'bloom', colony: true}), dkw = dk('trefoil', {cls: 'trefoil', maw: true});
ok('2a. a port\'s drydock, beside every class of station: its own icon and words, an anchorage\'s the Precursors\'; your colony\'s is yours', all(dks, 'structure') && [...Object.values(dks), dkm, dkw].every(b => b.icon == 'drydock') && Object.entries(dks).every(([k, b]) => b.words.join() == (k == 'anchorage' ? 'Precursor drydock' : 'Drydock')) && dkm.group == 'yours' && dkm.words.join() == 'Your colony,Drydock', [dks, dkm, dkw]);
const sf = map(Object.keys(Sf.KIND), kind => N.about({kind: 'port', sp: {q: {kind}}}, {}));
ok('3. every kind of surface port (surface.js)', Object.keys(sf).length >= 6 && all(sf, 'structure') && Object.keys(sf).every(k => sf[k].icon == k), sf);
const own = {mine: q => q.colony}, c1 = N.about({kind: 'port', sp: {q: {kind: 'settlement', colony: true}}}, own), c2 = N.about({cls: 'geode'}, {port: {cls: 'geode', colony: true}, mine: q => q.colony}), c3 = N.about({kind: 'port', sp: {q: {kind: 'settlement', colony: true}}}, {mine: () => false});
ok('4. your colony: the same icon with a pennant, in your colour, and said; another pilot\'s is not yours', c1.icon == 'settlement' && c1.group == 'yours' && c1.words[0] == 'Your colony' && c2.icon == 'geode' && c2.group == 'yours' && c3.group == 'structure' && drawn(c1) != drawn(c3) && drawn(c1).startsWith(drawn(c3).replace(/\nrestore:$/, '')), [c1, c2, c3]);
const sites = map([...new Set([...Object.entries(req('sites.js').SITES).filter(([, v]) => v && v.structs).map(([k]) => k), ...kindsIn('sites.js', /\bkind: '(\w+)'/g)])], kind => N.about({kind: 'groundsite', g: {x: {kind}}}, {}));
ok('5. every kind of site on the ground (sites.js)', ['field', 'outlier', 'precursor', 'hulk', 'wreck'].every(k => sites[k]) && all(sites, 'site') && new Set(Object.values(sites).map(b => b.icon)).size == Object.keys(sites).length, sites);
/* the fights */
const sizes = Object.keys(En.WARFIGHT).filter(k => En.WARFIGHT[k].sep), fights = map(sizes, size => N.about({kind: 'fight', W: {f: {size}}}, {})); fights.assault = N.about({kind: 'assault'}, {});
const darts = k => N.ICONS[k].filter(s => s[0] == 'p' && s.length == 9).length;
ok('6. every size of fight (encounters.js) and an assault; the ships in it grow from each size to the next', sizes.length >= 3 && all(fights, 'event') && sizes.every(k => fights[k].icon == k) && darts('encounter') == 2 && darts('skirmish') == 4 && darts('battle') == 6 && darts('assault') >= 4, [fights, sizes.map(darts)]);
/* the worlds: the types explore.js pays for, and those the galaxy really makes, moons too */
const made = new Set(), stars = new Set(), pl = [], near = [];
for (const [x, y, z, r] of [[0, 0, 0, 12], [8000, 0, 0, 14], [3000, 2000, 50, 12]]) for (const s of G.starsNear(x, y, z, r)) { near.push(s); stars.add(s.kind); if (s.companion) stars.add(s.companion.kind); for (const p of G.system(s).planets) for (const b of [p, ...p.moons || []]) { made.add(b.type); if (pl.length < 400) pl.push(b) } }
const types = [...new Set([...Object.keys(X.EXPLORE.value), ...made, ...kindsIn('galaxy.js', /return (?:[^\n']*\? )?'([A-Z]\w+)'/g).filter(k => X.EXPLORE.value[k])])], wd = map(types, type => N.about({kind: 'planet', type, name: 'w'}, seen));
ok('7. every type of world (explore.js, and ' + made.size + ' met among ' + pl.length + '+ worlds)', types.length >= 9 && made.size >= 6 && all(wd, 'body') && types.every(k => wd[k].icon == k && N.WORLD[k]), [types, [...made]]);
/* not charted: nothing of it is told */
const un = types.flatMap(type => [{}, {parent: 'q', ring: null}, {ring: 'Ice', src: {gas: true}}].map(o => N.about(Object.assign({kind: 'planet', type, name: 'w'}, o), {seen: () => false}))), tab = b => rec(c => Np.draw(c, {C: {cyan: 'c', text: 't', muted: 'm', panel: 'p', line: 'l'}, text: (c, s, x, y, o) => c.fillText(s, x, y, JSON.stringify(o)), font: 'f', H: 800, x: 16, w: 330, top: 100, bottom: 700, title: 'N', pos: 0, sel: 0, items: [{name: 'w', kind: b.words.join(' · '), dist: '1 km', icon: b.icon, group: b.group, mine: b.mine}]}));
globalThis.RiftNavIcons = N;   /* (as the page has it: navpick.js draws with it) */
ok('8. a world not charted: the very same strokes, words and colour whatever it is, a plain circle; and with nothing to ask, not charted', new Set(un.map(b => JSON.stringify(b))).size == 1 && new Set(un.map(drawn0)).size == 1 && new Set(un.map(tab)).size == 1 && tab(un[0]).includes('not charted') && tab(un[0]).length > drawn0(un[0]).length && un[0].icon == 'unknown' && N.ICONS.unknown.length == 1 && N.ICONS.unknown[0][0] == 'C' && N.about({kind: 'planet', type: 'Gas', name: 'w'}, {}).icon == 'unknown', un[0]);
/* by explore.js's own record */
const star = near.find(s => G.system(s).planets.length > 2), Pl = {}, w0 = G.system(star).planets[0], w1 = G.system(star).planets[1], ask = p => N.about({kind: 'planet', name: p.name, type: p.type}, {seen: n => X.hasSeen(Pl, star.id, n)}).icon, before = [ask(w0), ask(w1)]; X.see(Pl, star, [w0.name]); const one = [ask(w0), ask(w1)]; X.seeAll(Pl, star);
ok('9. by explore.js\'s record, a world at a time, the moment it is found', before.join() == 'unknown,unknown' && one.join() == w0.type + ',unknown' && ask(w1) == w1.type, {before, one});
/* the order says nothing: it is by distance alone */
const lst = types.map((type, k) => ({kind: 'planet', type, name: 'w' + k, d: 7 * k % 11})); ok('10. the list\'s order is by distance, whatever the type', Np.open(lst, lst[0], x => x.d).list.every((x, i, a) => !i || a[i - 1].d <= x.d));
/* the stars */
const kinds = [...new Set([...stars, ...kindsIn('galaxy.js', /\{kind: '([\w -]+)', cls/g)])], sr = map(kinds, kind => N.about({kind: 'star', bh: kind == 'black hole'}, {star: {kind}})), cp = map(kinds, kind => N.about({kind: 'star', companion: true}, {star: {kind: 'star', companion: {kind}}})), mw = N.about({kind: 'star', bh: true}, {star: {kind: 'black hole', heart: true}});
ok('11. every kind of star (galaxy.js), a companion by its own kind, and the Maw', kinds.length >= 6 && all(sr, 'body') && new Set(kinds.map(k => sr[k].icon)).size == kinds.length && kinds.every(k => N.STAR[k] && cp[k].icon == sr[k].icon) && mw.icon == 'maw', [kinds, sr]);
const rest = {ring: N.about({kind: 'ring'}, {}), wake: N.about({kind: 'wake'}, {}), highwake: N.about({kind: 'highwake'}, {}), carrier: N.about({kind: 'carrier'}, {}), wreck: N.about({kind: 'wreck'}, {}), distress: N.about({kind: 'distress'}, {})};
ok('12. rings, both wakes, your carrier, a wreck in space and a distress signal', rest.distress.group == 'event' && Object.values(rest).every(good) && rest.ring.group == 'body' && rest.wake.group == 'trace' && rest.highwake.group == 'trace' && rest.carrier.group == 'yours' && rest.wreck.group == 'site', rest);
/* everything play.js can list */
const nl = src('play.js').match(/const navList = \(\) =>.*/)[0], parts = {'st ?': 1, 'dd ?': 1, 'game.cs': 1, 'game.wakes': 1, 'game.surfacePorts': 1, 'game.gsites': 1, "b.kind == 'planet'": 1, 'game.ringNav': 1, 'asTargets()': 1, 'dsTargets()': 1, 'fightTargets()': 1, "b.kind == 'star'": 1}, spread = nl.split('...').length - 1;
ok('13. the list holds what this test knows of (a new sort of target wants an icon: navicons.js about)', Object.keys(parts).every(k => nl.includes(k)) && spread == Object.keys(parts).length, spread);
/* no two alike */
const sig = map(Object.keys(N.ICONS), k => rec(c => N.draw(c, k, 0, 0, '#fff'))); ok('14. no two icons are alike', new Set(Object.values(sig)).size == Object.keys(sig).length);
let far = 0; for (const L of Object.values(N.ICONS)) for (const [t, ...v] of L) if (t == 'l' || t == 'p') far = Math.max(far, ...v.map(Math.abs)); ok('15. all within their 24 px', far <= 12, far);
/* colours: the HUD's, in every palette */
const hud = src('hud.js'), H0 = new Function('return ' + hud.match(/const C = (\{.*?\});/)[1])(), pals = new Function('return ' + hud.match(/const PAL = (\{.*\});/)[1])(), hi = new Function('return ' + hud.match(/const HICON = (\{.*\});/)[1])(), sets = [H0, ...Object.values(pals).map(p => Object.assign({}, H0, p)), Object.assign({}, H0, hi)];
ok('16. six groups, each a colour of the HUD\'s own, all different in every palette and in high contrast; none is red', Object.keys(N.GROUPS).length == 6 && sets.every(C => new Set(Object.keys(N.GROUPS).map(g => N.color(C, g))).size == 6) && !Object.values(N.GROUPS).includes('red'), sets.map(C => Object.keys(N.GROUPS).map(g => N.color(C, g))));
/* words */
const said = new Set([...Object.values(st), maw, ...Object.values(dks), dkm, ...Object.values(sf), c1, ...Object.values(sites), ...Object.values(wd), N.about({kind: 'planet', parent: 'q', type: 'Barren', name: 'w'}, seen), un[0], ...Object.values(sr), mw, ...Object.values(rest), fights.assault].flatMap(b => b.words)), cru = src('cruisers.js'), has = w => { const t = N.WORDS[w] || Np.WORDS[w]; return t ? Object.values(t).filter(Boolean).length == 8 : cru.includes("'" + w + "': {es") };
ok('17. every word in all eight other languages, and none unused', [...said].every(has) && Object.values(N.WORDS).every(t => Object.values(t).filter(Boolean).length == 8) && Object.keys(N.WORDS).every(w => said.has(w)), [[...said].filter(w => !has(w)), Object.keys(N.WORDS).filter(w => !said.has(w))]);
ok('18. drawn in code alone: no image, no font, no text', !/drawImage|new Image|fillText|font|Path2D|document/.test(src('navicons.js').replace(/\/\*[\s\S]*?\*\//g, '')) && !Object.values(sig).join().includes('Text'));
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
