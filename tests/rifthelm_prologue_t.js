/* Rifthelm's tutorial and prologue (docs/plan-rifthelm-prologue.md, Part 1), without the game: its chapters and lessons
   (prologue.js), her lines (prologuewords.js), where the ring stands (prologueview.js), the place in the galaxy, the record,
   and that play.js keeps it apart from pilots and galaxy.   node tests/rifthelm_prologue_t.js */
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../apps/rudolf-rifthelm/www'), R = n => require(path.join(DIR, n)), SRC = n => fs.readFileSync(path.join(DIR, n), 'utf8');
const P = R('prologue.js'), W = R('prologuewords.js'), V = R('prologueview.js'), G = R('galaxy.js'), T = R('travel.js'), Sc = R('scene.js'), S = R('ships.js'), O = R('outfit.js'), F = R('factions.js'), Se = R('sectors.js'), At = R('traffic.js');
let p = 0, f = 0;
const ok = (n, c, d) => { if (c) { p++; console.log('PASS ' + n) } else { f++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const len = a => Math.hypot(...a), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0), norm = a => a.map(v => v / len(a));
const EVS = ['named', 'pitch', 'yaw', 'roll', 'quick', 'still', 'slid', 'fa:off', 'fa:on', 'gate', 'cleared', 'docked'];

/* ---- the place ---- */
const v = G.byId(P.PLACE.star), x = G.byId(P.PLACE.next), sys = G.system(v).planets;
ok('1. Voria: a real star of the galaxy, seven worlds, 2.5 pc from the Maw, and nobody\'s', v && v.name == 'Voria' && sys.filter(q => !q.moon).length == 7 && Math.abs(Math.hypot(v.x, v.y, v.z) - 2.5) < 0.05 && !T.ownerOf(v, 200).owner && !T.portFor(v, 200), [v && v.name, sys.length]);
ok('2. Ixarmos, two worlds, within the Dodo\'s reach', x && x.name == 'Ixarmos' && G.system(x).planets.length == 2 && Math.hypot(v.x - x.x, v.y - x.y, v.z - x.z) < O.derive(S.hull('wren'), O.starter(S.hull('wren'))).jump, x && x.name);
{ const sc = Sc.build(v, {day: P.PLACE.day, port: P.PLACE.port.cls, portWorld: P.PLACE.port.world}), at = T.portsAt(v, 200, P.PLACE.port)[0]; ok('3. its port there is one the scene builds over Voria f, held by no power, with pads the Dodo takes', sc.station && sc.station.name == 'Voria f Bloom' && at.id == T.ORBITAL && !at.owner && At.padsOf(at).some(q => q.size == 'S'), sc.station && sc.station.name) }
F.majors(); const wild = Se.label(v); Se.hold([v, x]); const mine = [Se.label(v), Se.label(x), Se.show('Voria f Bloom')]; Se.hold([]); const after = Se.label(v);
ok('4. in the prologue both systems go by their own names; anywhere else by their sector\'s, as before', /Sector/.test(wild) && mine.join() == 'Voria,Ixarmos,Voria f Bloom' && after == wild, [wild, mine, after]);

/* ---- the lessons ---- */
const run = (S0, evs) => evs.map(e => P.tell(S0, e, 'Ada')), all = P.CHAPTERS.flatMap((c, i) => c.lessons.map((l, k) => ({c: i + 1, k, l})));
ok('5. three chapters are built, in the plan\'s order, and no button leads there yet', P.BUILT == 3 && P.CHAPTERS.map(c => c.id).join() == 'hold,handling,coming' && P.open === false);
{ const S1 = P.begin(1), said = P.shown(S1), r = P.tell(S1, 'named', 'Ada'); ok('6. she calls, asks the name, and has it on the form', said == 'hold.1' && r.over && P.shown(S1) == 'hold.named', [said, r]); const S2 = P.begin(1); P.tell(S2, 'named', ''); ok('7. no name is an answer too', P.shown(S2) == 'hold.nameless') }
{ const S0 = P.begin(2), seen = []; for (const e of ['roll', 'pitch', 'pitch', 'yaw', 'quick', 'still', 'slid', 'fa:off', 'fa:on', 'gate', 'gate', 'gate', 'gate']) { seen.push((P.lesson(S0) || {}).id + ':' + P.count(S0)[0]); P.tell(S0, e) }
	ok('8. handling, lesson by lesson, in any order where order does not matter', S0.over && seen.join(' ') == 'look:0 look:1 look:2 look:2 speed:0 speed:1 slide:0 assist:0 assist:1 gates:0 gates:1 gates:2 gates:3', seen) }
{ const bad = []; for (const {c, k, l} of all) { const need = l.need.n ? [l.need.ev] : l.need.all || l.need.seq; for (const e of EVS) { const S0 = P.begin(c); while (S0.i < k) P.skip(S0); const r = P.tell(S0, e, ''); const first = l.need.seq ? e == need[0] : need.includes(e); if (!!r != first) bad.push([l.id, e, r]) } } ok('9. each lesson moves on by its own events and by no other', !bad.length, bad) }
{ const S0 = P.begin(2, {simple: true}); run(S0, ['pitch', 'yaw', 'roll', 'quick', 'still', 'slid']); ok('10. with Simple controls, where flight assist stays on, its lesson is passed over', P.lesson(S0).id == 'gates') }
{ const bad = []; for (const {c, k, l} of all) { const S0 = P.begin(c); while (S0.i < k) P.skip(S0); const r = P.skip(S0); if (!r || !r.done || r.id != l.id) bad.push(l.id) } ok('11. every lesson can be skipped', !bad.length, bad) }
{ const S0 = P.begin(3); P.tell(S0, 'cleared'); const a = [P.lesson(S0).id, P.shown(S0)]; P.tell(S0, 'revoked'); const b = [P.lesson(S0).id, P.shown(S0)]; P.tell(S0, 'cleared'); const r = P.tell(S0, 'docked'); ok('12. a clearance that runs out: she says so, and it is asked for again', a.join() == 'dock,ask.done' && b.join() == 'ask,dock.revoked' && r.over, [a, b]) }
{ const S0 = P.begin(1), tx = id => W.text(id); let t = 0; const log = [P.shown(S0)]; let last = log[0]; while (t < 90) { P.step(S0, 0.1, tx); t += 0.1; if (last != P.shown(S0)) log.push(last = P.shown(S0), Math.round(t)) }
	ok('13. a line gives way once it has had time to be read; after 25 s she says it another way, once', log[0] == 'hold.1' && log[1] == 'hold.2' && log[2] >= 7 && log[2] <= 11 && log[3] == 'hold.other' && log[4] - log[2] >= 24 && log.length == 5, log) }
{ const S0 = P.begin(2); P.aside(S0, 'later.jump'); const a = P.shown(S0), again = P.aside(S0, 'later.jump'); for (let i = 0; i < 80; i++) P.step(S0, 0.1, id => W.text(id)); ok('14. a word in between, and then the lesson\'s line is back', a == 'later.jump' && !again && P.shown(S0) == 'look' && P.lesson(S0).id == 'look') }
ok('15. docking waits for chapter 3, the map, cruise and jump for chapter 5', P.holds({ch: 2}, 'dock') && !P.holds({ch: 3}, 'dock') && ['map', 'cruise', 'jump'].every(k => P.holds({ch: 4}, k) && !P.holds({ch: 5}, k)) && !P.holds(null, 'dock') && !P.holds({ch: 1}, 'lights'));

/* ---- what flight shows ---- */
const at = (k, o) => { const S0 = P.begin(2); while (P.lesson(S0).id != k) P.skip(S0); return S0 }, o0 = {w: [0, 0, 0], v: 0, vmax: 220, strafe: [0, 0], fa: true, p: [0, 0, 0], auto: false}, fly = (S0, o, secs) => { const out = []; for (let i = 0; i < secs * 60; i++) for (const e of P.fly(S0, Object.assign({}, o0, o), 1 / 60)) { out.push(e); P.tell(S0, e) } return out };
ok('16. a turn counts once it is a turn, and not while the autopilot turns the ship', fly(at('look'), {w: [0.05, 0, 0]}, 5).length == 0 && fly(at('look'), {w: [1, 0, 0]}, 1)[0] == 'pitch' && fly(at('look'), {w: [0, -1, 0]}, 1)[0] == 'yaw' && fly(at('look'), {w: [1, 1, 1], auto: true}, 3).length == 0);
{ const S0 = at('speed'), a = fly(S0, {v: 0}, 2), b = fly(S0, {v: 60}, 1), c = fly(S0, {v: 1}, 0.1); ok('17. standing still is no stop until the ship has flown', !a.length && b.join() == 'quick' && c[0] == 'still' && P.lesson(S0).id == 'slide', [a, b, c]) }
ok('18. the small jets, any of them, for half a second', !fly(at('slide'), {}, 3).length && fly(at('slide'), {strafe: [0, -1]}, 1)[0] == 'slid');
{ const c = [0, 0, 0], bad = []; let seen = 0; for (let i = 0; i < 400; i++) { const r = () => Math.sin(i * 12.9898 + (r.n = (r.n || 0) + 1) * 78.233) * 43758.5453 % 1, D = 700 + Math.abs(r()) * 6000, q = norm([r(), r(), r() + 1e-3]).map(k => k * D), fw = i % 4 ? norm([r(), r(), r() + 1e-3]) : norm(q.map(k => -k)), h = norm([fw[1] * 1 - fw[2] * 0.3, fw[2] * 0.2 - fw[0], fw[0] * 0.3 - fw[1] * 0.2]), L = P.lay(q, fw, h, c);
	let near = 1e9, a = q; for (const g of L) { for (let k = 0; k <= 20; k++) near = Math.min(near, len(a.map((z, j) => z + (g.p[j] - z) * k / 20))); a = g.p } const S0 = at('gates'); S0.gates = L; let n = 0, was = q; const path2 = [...L.map(g => g.p), L[3].p.map((z, j) => z + L[3].f[j] * 200)]; for (const g of path2) { for (let k = 1; k <= 60; k++) for (const e of P.fly(S0, Object.assign({}, o0, {p: was.map((z, j) => z + (g[j] - z) * k / 60)}), 1 / 60)) { n++; P.tell(S0, e) } was = g }
	if (near < Math.min(D * 0.95, 850) || n != 4 || !S0.over || L.some(g => !g.p.every(isFinite) || Math.abs(len(g.f) - 1) > 1e-6 || Math.abs(dot(g.f, g.u)) > 1e-6)) bad.push([i, near, D, n]) }
	ok('19. the four gates keep clear of the port wherever the ship points, and flying from one to the next goes through all four', !bad.length, bad.slice(0, 4)) }
{ const sp = [0, 0, 2604], L = P.lay(sp, [0, 0, -1], [0, 1, 0], [0, 0, 0]), a = Math.acos(dot(norm(sub(L[0].p, sp)), [0, 0, -1])) * 180 / Math.PI; ok('20. from where the ship waits, nose on the port, the first gate is in view', a > 5 && a < 32, a);
	const g = L[0], b = k => g.p.map((z, i) => z + g.f[i] * k), off = g.p.map((z, i) => z + g.u[i] * 90); ok('21. through it from either side, not past it, and never twice', P.passed(g, b(-5), b(5)) && P.passed(g, b(5), b(-5)) && !P.passed(g, off.map((z, i) => z - g.f[i] * 5), off.map((z, i) => z + g.f[i] * 5)) && !P.passed(g, b(5), b(9))) }

/* ---- the record ---- */
const D0 = JSON.stringify(P.fresh());
ok('22. the record: a sound one is kept, anything else is a fresh prologue', [null, undefined, 7, 'x', [], {}, {v: 2, ch: 1, top: 1}, {v: 1, ch: 0, top: 1}, {v: 1, ch: 3, top: 2}, {v: 1, ch: 1.5, top: 2}, {v: 1, ch: 1, top: 12}].every(q => JSON.stringify(P.sound(q)) == D0) && JSON.stringify(P.sound({v: 1, ch: 4, top: 6, name: 'Ada', tries: 2, ended: true, pend: {power: 1}, more: 1})) == JSON.stringify({v: 1, ch: 4, top: 6, name: 'Ada', tries: 2, ended: true, pend: {power: 1}}));
ok('23. a chapter done moves it on, and playing an old one again takes nothing back', (() => { const r = P.fresh(); P.reached(r, 3); r.ch = 1; P.reached(r, 1); return r.ch == 2 && r.top == 4 })());
ok('24. a name: no control or direction marks, one line, 24 letters', P.nameOf('  A\u202eda\n\tR ') == 'A da R' && P.nameOf('x'.repeat(60)).length == 24 && P.nameOf(null) == '' && JSON.stringify(P.sound({v: 1, ch: 11, top: 11, name: 'x'.repeat(5000), tries: 1})).length < 1024);

/* ---- her words ---- */
const PLAY = SRC('play.js'), ids = new Set(['who', 'chapter', 'task', 'again', 'skip', 'leave', 'send', 'nameless', 'nameLabel', 'nokey', 'of', 'gate', 'port', 'restart', 'leaveAll', 'left', 'end', 'end1', 'from1', 'lost', ...P.CHAPTERS.map(c => 'ch.' + c.id), ...Object.keys(P.HOLDS).map(k => 'later.' + k)]);
for (const {l} of all) { for (const k of [...l.say, l.task, l.other, ...(l.after ? [...l.after('x'), ...l.after('')] : []), ...Object.values(l.back || {}).map(b => b[1])]) ids.add(k) }
const base = k => k.replace(/\.(pad|touch)$/, ''), missing = [...ids].filter(k => W.EN[k] == null), unused = Object.keys(W.EN).filter(k => !ids.has(base(k)));
ok('25. every line asked for is in the English table, and none there is never said', !missing.length && !unused.length, {missing, unused});
ok('26. each is asked for in the game by its id, and none is a bare English text in play.js', [...PLAY.matchAll(/proText\('([\w.]+)'/g)].every(m => W.EN[m[1]] != null || m[1] == 'later.' || m[1] == 'ch.'), [...PLAY.matchAll(/proText\('([\w.]+)'/g)].map(m => m[1]).filter(k => W.EN[k] == null));
const KEYS = Object.fromEntries([...PLAY.slice(PLAY.indexOf('const KEYS = {'), PLAY.indexOf('/* the controls help')).matchAll(/(\w+): \[/g)].map(m => [m[1], 1])), asks = Object.values(W.EN).flatMap(t => [...t.matchAll(/\{key([A-Z]\w*)\}/g)].map(m => m[1][0].toLowerCase() + m[1].slice(1)));
ok('27. the keys her lines name are actions of the game', asks.length > 12 && asks.every(a => KEYS[a]), asks.filter(a => !KEYS[a]));
ok('28. a controller and a touch screen are told of sticks and sliders, not of keys', /left stick/.test(W.text('look', {by: 'pad'})) && /YAW slider/.test(W.text('look', {by: 'touch'})) && W.text('look', {by: 'keys', key: a => '<' + a + '>'}).includes('<pitchUp>') && W.text('gates', {by: 'pad'}) == W.EN.gates && !['look', 'look.other', 'speed', 'speed.other'].some(k => ['pad', 'touch'].some(by => /\{key/.test(W.text(k, {by})))));
ok('29. a pilot\'s name is put in as it stands', W.text('hold.named', {fill: {name: '$& {keyFire} <b>'}}) == '$& {keyFire} <b>. Good, that\'s going on the form.');

/* ---- the ring ---- */
{ const q = (x1, y1, z) => ({x: x1, y: y1, z, dx: (x1 - 640) * Math.sign(z), dy: (y1 - 360) * Math.sign(z), k: 514}), a = V.place(q(700, 300, 800), 70, 1280, 720, 200), b = V.place(q(3000, 360, 100), 70, 1280, 720, 200), c = V.place(q(640, 360, -500), 70, 1280, 720, 200), all4 = [[-900, 100], [2000, 2000], [640, -900], [100, 5000]].map(([m, n]) => V.place(q(m, n, 50), 70, 390, 844, 300));
	ok('30. in view, round the thing at its size; out of view, an arrow at the edge the way it is, on the screen and clear of the panel', a.off == null && a.x == 700 && Math.abs(a.r - 45) < 0.1 && Math.abs(b.off - Math.PI / 2) < 1e-6 && b.x > 1190 && b.x < 1280 && c.off != null && all4.every(m => m.off != null && m.x > 0 && m.x < 390 && m.y >= 300 && m.y < 844), [a, b, c, all4]) }

/* ---- the game ---- */
ok('31. the page loads its three files before the game', /<script src="prologue\.js"><\/script>\n<script src="prologuewords\.js"><\/script>\n<script src="prologueview\.js"><\/script>\n<script src="play\.js">/.test(SRC('index.html')));
ok('32. persist() saves nothing of a pilot or the galaxy there, and raids, assaults, graveyards, calls, wakes and the day\'s turn ask apart()', /function persist\(\) \{\n\tif \(game\.pro\) \{ proSave\(\); return \}/.test(PLAY) && /apart = \(\) => !!\(game\.duel \|\| game\.air \|\| game\.pro\)/.test(PLAY) && (PLAY.match(/apart\(\)/g) || []).length >= 14);
ok('33. a save to a file has the record with it', /'galaxy-rev', 'prologue'/.test(PLAY));
console.log(p + ' passed, ' + f + ' failed'); process.exit(f ? 1 : 0);
