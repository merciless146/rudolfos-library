/* Rifthelm 0.9.83: what a targeted ship tells you (manifest.js), passengers, and the manifest's two tabs (hud.js).
   The owner, 2026-12-22: wingmates and friendly ships are detailed at once, neutral and hostile ships after a passive
   scan (4 seconds held inside the targeting circle); bounties, cargo and passengers at once only for wingmates, for
   the rest after an active scan; passengers "in a separate tab from cargo, with wanted passengers showing a red
   wanted icon".
     node tests/rifthelm_manifest_t.js */
const path = require('path'), req = f => require(path.join(__dirname, '../apps/rudolf-rifthelm/www', f));
const Mf = req('manifest.js'), S = req('ships.js'), H = req('hud.js'), Wg = req('wing.js'), Fl = req('flight.js'), Cb = req('combat.js'), Of = req('outfit.js');
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const same = (a, b) => JSON.stringify(a) == JSON.stringify(b);

/* ---- how much is known ---- */
const T = (st, n) => Mf.tier(st, n || {}), none = {detail: false, bounty: false, manifest: false};
ok('1. a wingmate is known in full at once; a friendly ship in detail, without its bounty or its manifest', same(T('wing'), {detail: true, bounty: true, manifest: true}) && same(T('friend'), {detail: true, bounty: false, manifest: false}));
ok('2. a neutral ship, a hostile one and a wingmate\'s foe are contacts until scanned', ['neutral', 'hostile', 'wingfoe'].every(s => same(T(s), none)));
ok('3. a passive scan gives the detail and nothing more', ['neutral', 'hostile', 'wingfoe'].every(s => same(T(s, {known: true}), {detail: true, bounty: false, manifest: false})));
ok('4. each scanner gives its own part, for a friendly ship too: the warrant scanner the bounty, the manifest scanner the manifest', same(T('hostile', {scanned: {warrant: true, manifest: false}}), {detail: true, bounty: true, manifest: false}) && same(T('friend', {scanned: {warrant: false, manifest: true}}), {detail: true, bounty: false, manifest: true}) && same(T('neutral', {scanned: {warrant: true, manifest: true}}), {detail: true, bounty: true, manifest: true}));
ok('5. a duel\'s rival is announced: known in detail', T('hostile', {duel: true}).detail && !T('hostile', {duel: true}).bounty);
/* ---- the passive scan ---- */
const n1 = {}; let done = 0, steps = 0;
for (let i = 0; i < 39; i++) { if (Mf.identify(n1, 0.1, true, true)) done++; steps++ }
const before = {known: !!n1.known, t: n1.idT};
const at40 = Mf.identify(n1, 0.11, true, true), after = Mf.identify(n1, 0.1, true, true);
ok('6. held inside the targeting circle for 4 seconds, and not before: identified once, and it stays', Mf.SCAN.passive == 4 && done == 0 && !before.known && Math.abs(before.t - 3.9) < 1e-6 && at40 === true && n1.known === true && after === false);
const n2 = {}; for (let i = 0; i < 30; i++) Mf.identify(n2, 0.1, true, true); const t3 = n2.idT; Mf.identify(n2, 0.1, false, true); const out = n2.idT; for (let i = 0; i < 39; i++) Mf.identify(n2, 0.1, true, true);
ok('7. let out of the circle it starts again from nothing', Math.abs(t3 - 3) < 1e-6 && out === 0 && !n2.known && Math.abs(n2.idT - 3.9) < 1e-6);
const n3 = {}; for (let i = 0; i < 80; i++) Mf.identify(n3, 0.1, true, false);
ok('8. with the sensors down, or in cruise, nothing is identified', !n3.known && n3.idT === 0);
const deg = Mf.cone(70) * 180 / Math.PI;
ok('9. the targeting circle is a fifth of the view\'s height from the reticle: about 15.6° at a 70° view, wider with a wider view', Math.abs(deg - 15.64) < 0.05 && Mf.cone(100) > Mf.cone(70) && Mf.cone(40) < Mf.cone(70), deg);

/* ---- passengers ---- */
const by = id => S.ships().find(x => x.id == id), ferry = by('ferry'), liners = S.ships().filter(x => (x.who || []).includes('passenger'));
const a = Mf.passengers(ferry, 'trader', 'n7:ferry:s1', 'NYA'), b = Mf.passengers(ferry, 'trader', 'n7:ferry:s1', 'NYA'), c = Mf.passengers(ferry, 'trader', 'n8:ferry:s1', 'NYA');
ok('10. a passenger ship carries passengers: the same people for everyone who looks at that ship, others on another', a.length >= 6 && a.length <= 12 && same(a, b) && !same(a, c), [a.length, c.length]);
ok('11. each has a made-up name of two words, and is wanted or not', a.every(p => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(p.name) && (p.wanted === null || (p.wanted.code == 'NYA' && p.wanted.amount >= 200 && p.wanted.amount <= 5000 && p.wanted.amount % 50 == 0))), a.slice(0, 3));
const sizes = {}; for (const h of liners) { const k = []; for (let i = 0; i < 40; i++) k.push(Mf.passengers(h, 'trader', h.id + i, 'X').length); sizes[h.size] = [Math.min(...k, (sizes[h.size] || [99])[0]), Math.max(...k, (sizes[h.size] || [0, 0])[1])] }
ok('12. the bigger the ship the more it carries: half to all of 2, 4, 12, 30 or 60 seats', Object.entries(sizes).every(([sz, [lo, hi]]) => { const s = {XS: 2, S: 4, M: 12, L: 30, XL: 60}[sz]; return lo >= Math.max(1, Math.round(s / 2)) && hi <= s }), sizes);
let tot = 0, wan = 0; for (let i = 0; i < 600; i++) { const q = Mf.passengers(ferry, 'trader', 'k' + i, 'X'); tot += q.length; wan += q.filter(p => p.wanted).length }
ok('13. about one passenger in twenty is wanted', wan / tot > 0.03 && wan / tot < 0.07, wan / tot);
const war = ['navy', 'patrol', 'marshal', 'pirate', 'riftborn', 'sentinel', 'depot', 'flagship', 'duelist', 'wing'];
ok('14. warships, pirates and the Riftborn carry none, whatever the hull', war.every(r => [0, 1, 2, 3].every(i => Mf.passengers(ferry, r, 'w' + i, 'X').length == 0)));
const frt = S.ships().find(x => !(x.who || []).some(w => ['passenger', 'colonist', 'smuggler'].includes(w)) && (x.who || []).includes('trader')); let with1 = 0, most = 0;
for (let i = 0; i < 400; i++) { const q = Mf.passengers(frt, 'trader', 'f' + i, 'X').length; if (q) with1++; most = Math.max(most, q) }
ok('15. a freighter now and then takes one or two (about one in four)', !!frt && most <= 2 && with1 / 400 > 0.17 && with1 / 400 < 0.33, [frt && frt.id, with1 / 400, most]);
const smug = S.ships().find(x => (x.who || []).includes('smuggler') && !(x.who || []).some(w => ['passenger', 'colonist'].includes(w))); let st = 0, sw = 0;
for (let i = 0; i < 2000; i++) { const q = Mf.passengers(smug, 'trader', 's' + i, 'X'); st += q.length; sw += q.filter(p => p.wanted).length }
ok('16. a smuggler\'s passengers are wanted far more often (about one in three)', !!smug && st > 100 && sw / st > 0.27 && sw / st < 0.43, [smug && smug.id, st, sw / st]);
ok('17. a hold\'s goods as rows, the most first, from a list of tonnes or from a record', same(Mf.cargoRows(['Coal', 'Fuel', 'Coal', 'Coal']), [['Coal', 3], ['Fuel', 1]]) && same(Mf.cargoRows({Fuel: 1.5, Coal: 2, Gone: 0}), [['Coal', 2], ['Fuel', 1.5]]) && same(Mf.cargoRows([]), []) && same(Mf.cargoRows(null), []));

/* ---- a wing's pilot tells the wing of their own ship ---- */
const mine = Mf.about({bounties: {NYA: 300, HAL: 0}, cargo: {Coal: 2, Fuel: 1.5}}), got = Mf.aboutOk(JSON.parse(JSON.stringify(mine)));
ok('18. a pilot\'s bounties and cargo travel and come back the same; nothing owed is not sent', same(got, {wanted: [{code: 'NYA', amount: 300}], cargo: [['Coal', 2], ['Fuel', 1.5]], pax: []}) && same(Mf.aboutRaw(got), mine), got);
const bad = [null, 5, [], {}, {w: [], c: []}, {w: 'x', c: [], p: []}, {w: [['NYA', -1]], c: [], p: []}, {w: [['NYA', 1e12]], c: [], p: []}, {w: [['TOOLONGCODE', 5]], c: [], p: []}, {w: [], c: [['Coal', '2']], p: []}, {w: [], c: [['x'.repeat(41), 1]], p: []}, {w: [], c: [], p: [{n: '', w: null}]}, {w: [], c: [], p: [{n: 'A B', w: ['NYA']}]}, {w: Array(9).fill(['A', 1]), c: [], p: []}, {w: [], c: Array(25).fill(['A', 1]), p: []}, {w: [], c: [], p: Array(25).fill({n: 'A B', w: null})}, {w: [], c: [['Coal', NaN]], p: []}];
ok('19. what is not sound is refused whole: wrong shapes, numbers below zero or absurd, names too long, lists too long', bad.every(x => Mf.aboutOk(x) === null), bad.map(x => Mf.aboutOk(x) === null));
const dirty = Mf.aboutOk({w: [['N<A', 5]], c: [['<b>Coal', 1]], p: [{n: 'Ada <i>Vane', w: ['NYA', 250]}], extra: 'x'});
ok('20. names are cleaned, and nothing but what was checked is passed on', dirty && dirty.wanted[0].code == 'NA' && dirty.cargo[0][0] == 'bCoal' && dirty.pax[0].name == 'Ada iVane' && same(Object.keys(Mf.aboutRaw(dirty)), ['w', 'c', 'p']), dirty);
const kes = by('kestrel'), o = [0, 0, 0], s0 = Fl.create(kes, {p: [800, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0]}), cs = Cb.state(Of.derive(kes)), base = {model: 'kestrel', name: 'Ada', cs, cloak: 0, docked: false};
const rt = x => Wg.unpackMember(JSON.parse(JSON.stringify(Wg.packMember(1, s0, o, Object.assign({}, base, x)))), o);
const forged = Wg.packMember(1, s0, o, Object.assign({}, base, {about: mine})); forged.ab = {w: [['NYA', -5]], c: [], p: []};
ok('21. it rides with a member\'s state when given, and is checked on arrival: absent when not sent, refused alone when not sound', same(rt({about: mine}).about, got) && rt({}).about === undefined && Wg.unpackMember(forged, o).about === null && Wg.unpackMember(forged, o).model == 'kestrel');

/* ---- the manifest's two tabs, on a canvas that only records ---- */
function fake() {
	const log = [], c = {log, globalAlpha: 1, strokeStyle: '', fillStyle: '', lineWidth: 1, font: '', textAlign: 'left'};
	for (const k of ['save', 'restore', 'beginPath', 'closePath', 'fill', 'fillRect', 'fillText', 'moveTo', 'lineTo', 'arc', 'stroke', 'strokeRect', 'setLineDash']) c[k] = (...a) => { log.push({k, a, col: k == 'stroke' || k == 'strokeRect' ? c.strokeStyle : c.fillStyle, align: c.textAlign}) };
	c.measureText = s => ({width: String(s).length * 6.6});
	return c;
}
const C = H.COLORS, pax = [{name: 'Saru Quilthan', wanted: null}, {name: 'Bemi Osteko', wanted: {code: 'NYA', amount: 1250}}, {name: 'Vali Rukssa', wanted: null}];
const Mn = tab => ({tab, cargo: [['Coal', 3], ['Fuel', 1.5]], tons: 4.5, pax, key: ','});
const texts = c => c.log.filter(e => e.k == 'fillText').map(e => ({s: e.a[0], x: e.a[1], y: e.a[2], col: e.col}));
/* a wanted icon is a pair of scales: two pans (half rounds, open upward) hung either side of a post, all stroked, none filled */
const pans = c => c.log.map((e, i) => e.k == 'arc' && e.a[2] < 4 ? {x: e.a[0], y: e.a[1], half: e.a[3] == 0 && Math.abs(e.a[4] - Math.PI) < 1e-9, col: (c.log.slice(i).find(x => x.k == 'stroke' || x.k == 'fill') || {}).col, by: (c.log.slice(i).find(x => x.k == 'stroke' || x.k == 'fill') || {}).k} : null).filter(Boolean);
const icons = c => { const P2 = pans(c), out = []; for (let i = 0; i + 1 < P2.length; i += 2) out.push({x: (P2[i].x + P2[i + 1].x) / 2, y: P2[i].y - 1.5, col: P2[i].col, wide: Math.abs(P2[i + 1].x - P2[i].x), ok: P2[i].half && P2[i + 1].half && P2[i].by == 'stroke' && P2[i + 1].by == 'stroke' && P2[i].y == P2[i + 1].y}); return out };
const c1 = fake(), h1 = H.manifest(c1, 1000, 600, 280, Mn('cargo'), 7), t1 = texts(c1);
const under = c => c.log.find(e => e.k == 'fillRect' && e.a[3] == 2);
ok('22. the cargo tab: both tabs named with their totals, cargo bright and underlined, each good with its tonnes', t1.some(t => t.s == 'CARGO · 4.5 t' && t.col == C.text) && t1.some(t => t.s == 'PASSENGERS · 3' && t.col == C.muted) && t1.some(t => t.s == 'Coal') && t1.some(t => t.s == '3 t') && t1.some(t => t.s == '1.5 t') && !t1.some(t => /Saru/.test(t.s)) && under(c1).a[0] == 1012 && h1 == 38 + 2 * 18 + 8, t1.map(t => t.s));
ok('23. a wanted passenger shows on the passengers\' tab even while cargo is open: the red icon beside it', icons(c1).length == 1 && icons(c1)[0].col == C.red && icons(c1)[0].x > 1100);
const c2 = fake(); H.manifest(c2, 1000, 600, 280, Mn('pax'), 7); const t2 = texts(c2), names = t2.filter(t => /^[A-Z][a-z]+ [A-Z]/.test(t.s));
ok('24. the passengers tab: bright and underlined; the wanted listed first, each with a red wanted icon and their bounty in red', t2.some(t => t.s == 'PASSENGERS · 3' && t.col == C.text) && t2.some(t => t.s == 'CARGO · 4.5 t' && t.col == C.muted) && under(c2).a[0] > 1012 && names.length == 3 && names[0].s == 'Bemi Osteko' && icons(c2).length == 2 && icons(c2).every(i => i.col == C.red) && icons(c2).some(i => Math.abs(i.y - (names[0].y - 4)) < 0.01 && i.x < names[0].x) && t2.some(t => t.s == 'WANTED 1,250 NYA' && t.col == C.red) && !t2.some(t => t.s == 'Coal'), t2.map(t => t.s));
const many = {tab: 'pax', cargo: [], tons: 0, pax: Array.from({length: 12}, (_, i) => ({name: 'Pa Ssenger' + i, wanted: i == 11 ? {code: 'X', amount: 500} : null})), key: ','}, c3 = fake(), h3 = H.manifest(c3, 1000, 600, 280, many, 7), tm = texts(c3);
ok('25. a long list is cut to its rows, the wanted kept at the top, with how many more', tm.filter(t => /^Pa Ssenger/.test(t.s)).length == 6 && tm.find(t => /^Pa Ssenger/.test(t.s)).s == 'Pa Ssenger11' && tm.some(t => t.s == '+ 6 more') && h3 == 38 + 7 * 18 + 8, tm.map(t => t.s));
const c4 = fake(); H.manifest(c4, 1000, 600, 280, {tab: 'cargo', cargo: [], tons: 0, pax: [], key: ','}, 7); const c5 = fake(); H.manifest(c5, 1000, 600, 280, {tab: 'pax', cargo: [], tons: 0, pax: [], key: ','}, 7);
ok('26. nothing aboard is said plainly: "Empty hold", "No passengers aboard", and no wanted icon', texts(c4).some(t => t.s == 'Empty hold') && texts(c5).some(t => t.s == 'No passengers aboard') && !icons(c4).length && !icons(c5).length);
const ci = fake(); H.manifest(ci, 1000, 600, 280, Mn('pax'), 7);
const lines = ci.log.filter(e => e.k == 'moveTo' || e.k == 'lineTo').map(e => e.a), I0 = icons(ci)[0], near0 = lines.filter(a => Math.abs(a[0] - I0.x) <= 9 && Math.abs(a[1] - I0.y) <= 7);
ok('27. the wanted icon is a pair of justice scales in red outline: a post, a foot, a beam and two hung pans, nothing filled in, no letter', icons(ci).every(i => i.ok && i.col == C.red && i.wide == 12) && near0.some(a => a[0] == I0.x && a[1] == I0.y - 6) && near0.some(a => a[0] == I0.x && a[1] == I0.y + 5.5) && near0.filter(a => a[1] == I0.y - 4.5).length >= 4 && near0.filter(a => a[1] == I0.y + 6).length == 2 && !texts(ci).some(t => t.s == 'W') && !ci.log.some(e => e.k == 'fill' && e.col == C.red), {I0, n: near0.length});
ok('28. the key\'s name is in the nine languages', Object.keys(Mf.WORDS['Manifest: cargo or passengers']).sort().join() == 'de,es,fr,ja,ko,pt,ru,zh');

console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
