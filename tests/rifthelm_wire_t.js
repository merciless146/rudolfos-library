/* Rifthelm 0.9.82: the target display's wireframes (wire.js), its half rings and its LCD digits (hud.js). The owner,
   2026-12-22: targeted ships, ports and other assets show "their wireframe models in the orientation that they are
   facing relative to the player's own view", with "two semi-circular bars" (cyan on the left for shields, red on the
   right for armor) and their percentages "in an LCD-style font".
     node tests/rifthelm_wire_t.js */
const path = require('path'), req = f => require(path.join(__dirname, '../apps/rudolf-rifthelm/www', f));
const Wi = req('wire.js'), Me = req('meshes.js'), S = req('ships.js'), H = req('hud.js');
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-6);

/* ---- the lines of a model ---- */
const box = Wi.edges(Me.box([0, 0, 0], [1, 1, 1], [0, 0, 0, 0]).p);
const lens = []; for (let i = 0; i < box.n; i++) lens.push(Math.hypot(box.l[i * 6 + 3] - box.l[i * 6], box.l[i * 6 + 4] - box.l[i * 6 + 1], box.l[i * 6 + 5] - box.l[i * 6 + 2]));
ok('1. a box is its twelve edges: no diagonals across its faces, each the same length, its corners at 1', box.n == 12 && lens.every(l => near(l, 2 / Math.sqrt(3), 1e-4)) && near(Math.hypot(box.l[0], box.l[1], box.l[2]), 1, 1e-4), {n: box.n, lens});
const hulls = S.ships(), bad = [];
let most = 0, least = 1e9;
for (const h0 of hulls) { const h = S.hull(h0.id), E = Wi.edges(Me.ship(h.length, 'low', h).p); most = Math.max(most, E.n); least = Math.min(least, E.n); let far = 0; for (let i = 0; i < E.n * 6; i += 3) far = Math.max(far, Math.hypot(E.l[i], E.l[i + 1], E.l[i + 2])); if (E.n < 24 || E.n > Wi.WIRE.max || far > 1.0001 || far < 0.6) bad.push([h.id, E.n, far]) }
ok('2. every ship\'s own model makes a wireframe: 24 lines or more, never over the most kept, filling its circle', hulls.length >= 30 && !bad.length, {bad, most, least});
const rock = Wi.edges(Me.rock(60, 28, 'rocky').p, {angle: 16}), wreck = Wi.edges(Me.wreck(1600, 'low', 7).p), rift = Wi.edges(Me.riftborn(120, 'low').p);
ok('3. an asteroid, a wreck and a Riftborn hull make theirs; a world, a ring and a marker have their own', rock.n >= 30 && wreck.n >= 40 && rift.n >= 24 && Wi.sphere().n == 7 * 32 && Wi.rings().n == 120 && Wi.marker().n == 12, {rock: rock.n, wreck: wreck.n, rift: rift.n});
/* a model made of several meshes keeps one scale */
const big = Me.box([0, 0, 0], [4, 4, 4], [0, 0, 0, 0]).p, small = Me.box([0, 0, 0], [1, 1, 1], [0, 0, 0, 0]).p, r = Math.max(Wi.radius(big), Wi.radius(small)), eb = Wi.edges(big, {r}), es = Wi.edges(small, {r});
ok('4. two meshes of one model share its scale', near(Math.hypot(eb.l[0], eb.l[1], eb.l[2]), 1, 1e-4) && near(Math.hypot(es.l[0], es.l[1], es.l[2]), 0.25, 1e-4));

/* ---- turned to the view ---- */
const one = (x, y, z) => ({l: new Float32Array([0, 0, 0, x, y, z]), n: 1}), cam = Wi.ID;
const vx = Wi.view(one(1, 0, 0), Wi.ID, cam), vy = Wi.view(one(0, 1, 0), Wi.ID, cam), vz = Wi.view(one(0, 0, 1), Wi.ID, cam);
ok('5. facing as the pilot does: its right is right, its top is up, its nose points away (deeper)', near(vx[2], 1) && near(vx[3], 0) && near(vy[3], -1) && near(vy[2], 0) && near(vz[2], 0) && near(vz[3], 0) && vz[4] > 0.4, {vx: [...vx], vy: [...vy], vz: [...vz]});
const right = {r: [0, 0, -1], u: [0, 1, 0], f: [1, 0, 0]}, toward = {r: [-1, 0, 0], u: [0, 1, 0], f: [0, 0, -1]};
const nr = Wi.view(one(0, 0, 1), right, cam), nt = Wi.view(one(0, 0, 1), toward, cam);
ok('6. a ship heading to the pilot\'s right shows its nose to the right; one coming at the pilot, its nose nearest', near(nr[2], 1) && near(nr[3], 0) && nt[4] < -0.4 && near(nt[2], 0));
/* the pilot rolls a quarter turn to the right: what was level stands on end */
const rolled = {r: [0, -1, 0], u: [1, 0, 0], f: [0, 0, 1]}, rv = Wi.view(one(1, 0, 0), Wi.ID, rolled);
ok('7. it follows the pilot\'s own view: after a quarter roll a level wing stands upright in the display', near(rv[2], 0) && near(Math.abs(rv[3]), 1));
const buf = new Float32Array(50), same = Wi.view(box, Wi.ID, cam, new Float32Array(box.n * 5));
ok('8. the lines are written into the buffer given, and a longer one is made when it is too short', same.length == 60 && Wi.view(one(1, 0, 0), Wi.ID, cam, buf) === buf && Wi.view(box, Wi.ID, cam, new Float32Array(5)).length == 60);

/* ---- the LCD digits and the half rings, on a canvas that only records ---- */
function fake() {
	const log = [], c = {log, globalAlpha: 1, strokeStyle: '', fillStyle: '', lineWidth: 1, font: ''};
	for (const k of ['save', 'restore', 'beginPath', 'closePath', 'transform', 'fill', 'fillRect', 'fillText', 'moveTo', 'lineTo', 'arc', 'stroke', 'strokeRect', 'ellipse']) c[k] = (...a) => { log.push({k, a, alpha: c.globalAlpha, col: k == 'stroke' ? c.strokeStyle : c.fillStyle, lw: c.lineWidth}) };
	c.measureText = () => ({width: 10});
	return c;
}
/* the segments stroked at full strength: the moveTo calls between the last beginPath of the lit pass and its stroke */
const litOf = s => { const c = fake(); H.lcd(c, s, 100, 50, 10, '#6cc9e8'); let n = 0, cur = 0; for (const e of c.log) { if (e.k == 'beginPath') cur = 0; else if (e.k == 'moveTo') cur++; else if (e.k == 'stroke' && e.alpha == 1 && e.lw > 1.3) n = Math.max(n, cur) } return n };
ok('9. each digit lights its own segments (1: two, 7: three, 4: four, 8: all seven; 100: fourteen)', litOf('1') == 2 && litOf('7') == 3 && litOf('4') == 4 && litOf('8') == 7 && litOf('100') == 14 && Object.keys(H.SEG7).length == 10 && Object.values(H.SEG7).every(v => /^[a-g]+$/.test(v)), [litOf('1'), litOf('7'), litOf('4'), litOf('8'), litOf('100')]);
const cA = fake(), cB = fake(), wl = H.lcd(cA, '42', 100, 50, 10, '#fff'), wr = H.lcd(cB, '42', 100, 50, 10, '#fff', 'right');
const minX = c => Math.min(...c.log.filter(e => e.k == 'moveTo' || e.k == 'lineTo').map(e => e.a[0]));
ok('10. aligned right, a number ends where it was asked to; the unlit segments are drawn faintly behind', wl == wr && near(minX(cA), 100, 1.5) && near(minX(cB), 100 - wl, 1.5) && cA.log.some(e => e.k == 'stroke' && e.alpha < 0.2));
const arcs = c => c.log.map((e, i) => e.k == 'arc' ? {a: e.a, col: (c.log.slice(i).find(x => x.k == 'stroke') || {}).col} : null).filter(Boolean);
const C = H.COLORS, T1 = {wire: {l: Wi.view(box, Wi.ID, cam), n: box.n}, pool: {shield: 0.5, armor: 1}, hostile: false}, c1 = fake();
H.scope(c1, 200, 200, 50, T1, null);
const a1 = arcs(c1), sh = a1.find(x => x.col == C.cyan && x.a[2] > 50), ar = a1.find(x => x.col == C.red);
const deg = v => v * 180 / Math.PI;
ok('11. shields at half: a cyan arc on the left, from the bottom half way up; armour whole: a red arc all the way up the right', !!sh && !!ar && near(deg(sh.a[3]), 100, 0.01) && near(deg(sh.a[4]), 180, 0.01) && !sh.a[5] && near(deg(ar.a[3]), 80, 0.01) && near(deg(ar.a[4]), -80, 0.01) && ar.a[5] === true && sh.a[2] == ar.a[2] && sh.a[2] > 50, {sh, ar});
const leftX = 200 + sh.a[2] * Math.cos((sh.a[3] + sh.a[4]) / 2), rightX = 200 + ar.a[2] * Math.cos((ar.a[3] + ar.a[4]) / 2);
ok('12. the shields\' arc is left of the display and the armour\'s right of it', leftX < 200 - 40 && rightX > 200 + 40, {leftX, rightX});
const digits = c => { const xs = c.log.filter(e => e.k == 'moveTo').map(e => e.a); return {n: c.log.filter(e => e.k == 'transform').length, top: Math.min(...xs.filter(a => a[1] < 160).map(a => a[1]))} };
const d1 = digits(c1);
ok('13. two numbers, above the rings (their tops above the arcs\' tops)', d1.n == 2 && d1.top < 200 - sh.a[2] + 6, d1);
const c2 = fake(); H.scope(c2, 200, 200, 50, {wire: T1.wire, pool: {shield: null, armor: 0.3}, hostile: true}, null);
const a2 = arcs(c2), wires = c => c.log.filter(e => e.k == 'stroke' && e.lw == 1 && (e.col == C.cyan || e.col == C.red)).map(e => e.col);
ok('14. a ship without shields has no cyan arc and one number; a hostile one is drawn in red, another in cyan', !a2.some(x => x.col == C.cyan && x.a[2] > 50) && a2.some(x => x.col == C.red) && digits(c2).n == 1 && wires(c2).every(x => x == C.red) && wires(c2).length == 3 && wires(c1).every(x => x == C.cyan));
const c3 = fake(); H.scope(c3, 200, 200, 50, {wire: T1.wire}, {name: 'Tessaly Station', dist: 48200});
ok('15. no health pool: no rings and no numbers; the navigation target is named above the display', !arcs(c3).some(x => x.a[2] > 50) && digits(c3).n == 0 && c3.log.some(e => e.k == 'fillText' && /Tessaly Station · 48/.test(e.a[0]) && e.a[2] < 150));
const c4 = fake(); H.scope(c4, 200, 200, 50, {wire: T1.wire, pool: {shield: 1.4, armor: -0.2}}, null);
ok('16. the numbers stay within 0 to 100, and an empty pool draws no arc', !arcs(c4).some(x => x.col == C.red) && near(deg(arcs(c4).find(x => x.col == C.cyan && x.a[2] > 50).a[4]), 260, 0.01));

/* ---- its colour by what the ship is to you ---- */
const colOf = st => { const c = fake(); H.scope(c, 200, 200, 50, {wire: T1.wire, stance: st, hostile: st == 'hostile'}, null); return [...new Set(wires(c).concat(c.log.filter(e => e.k == 'stroke' && e.lw == 1 && e.col == C[H.STANCE[st]]).map(e => e.col)))] };
ok('17. a wingmate cyan, a friend green, a neutral amber, a hostile red, a wingmate\'s foe purple: five different colours', ['wing', 'friend', 'neutral', 'hostile', 'wingfoe'].every(st => { const c = colOf(st); return c.length == 1 && c[0] == C[H.STANCE[st]] }) && new Set(['cyan', 'green', 'amber', 'red', 'purple'].map(k => C[k])).size == 5 && H.STANCE.wing == 'cyan' && H.STANCE.friend == 'green' && H.STANCE.neutral == 'amber' && H.STANCE.hostile == 'red' && H.STANCE.wingfoe == 'purple');
for (const pal of ['rg', 'by']) { H.setOptions({palette: pal}); ok('18' + (pal == 'rg' ? 'a' : 'b') + '. the five stay apart in the ' + pal + ' colour-blind palette', new Set(['cyan', 'green', 'amber', 'red', 'purple'].map(k => C[k])).size == 5) }
H.setOptions({palette: 'off'});
/* ---- the wing: whom a ship is after travels with it, and is checked ---- */
const Wg = req('wing.js'), Fl = req('flight.js'), Cb = req('combat.js'), Of = req('outfit.js'), kes = S.ships().find(x => x.id == 'kestrel'), o = [0, 0, 0];
const npc = {id: 'p1', s: Fl.create(kes, {p: [2000, 0, 0], q: [0, 0, 0, 1], v: [10, 0, -5]}), cs: Cb.state(Of.derive(kes)), ship: kes, role: 'patrol', faction: 'reavers', name: 'Patrol'};
const rt = on => { const x = Wg.packNpc(npc, o, true, true, on); return {sent: x.o, got: (Wg.unpackNpc(JSON.parse(JSON.stringify(x)), o) || {}).on} };
const forged = v => { const x = JSON.parse(JSON.stringify(Wg.packNpc(npc, o, true, true, 1))); x.o = v; const u = Wg.unpackNpc(x, o); return u && u.on };
ok('19. the host tells the wing which seat a ship is after (0 to 3); nothing is sent when it is after no one', npc.cs && rt(0).got === 0 && rt(3).got === 3 && rt(null).sent === undefined && rt(null).got === null && rt(7).sent === undefined, [rt(0), rt(3), rt(null), rt(7)]);
ok('20. a seat that is not sound is read as no one', forged(9) === null && forged(-1) === null && forged('1') === null && forged(1.5) === null && forged({}) === null, [forged(9), forged(-1), forged('1'), forged(1.5)]);

/* ---- (0.9.83) the three arrows round an identified ship ---- */
const A1 = Wi.arrows(100), A2 = Wi.arrows(400), tip = q => q[0], mid = q => [1, 2, 3].reduce((m, i) => m.map((v, k) => v + q[i][k] / 3), [0, 0, 0]);
ok('21. one arrow straight ahead of the nose, two behind the stern, one off each side: three in all', A1.length == 3 && tip(A1[0])[0] == 0 && tip(A1[0])[1] == 0 && mid(A1[0])[2] > 50 && tip(A1[1])[2] < -50 && tip(A1[2])[2] < -50 && tip(A1[1])[0] < -34 && tip(A1[2])[0] > 34 && tip(A1[1])[0] == -tip(A1[2])[0] && tip(A1[1])[2] == tip(A1[2])[2], A1.map(tip));
ok('22. all three point the way the ship does: each tip is ahead of its own base', A1.every(q => tip(q)[2] > mid(q)[2] + 10 && near(mid(q)[0], tip(q)[0], 1e-9) && near(mid(q)[1], 0, 1e-9)));
const gapF = A => mid(A[0])[2], gapOf = (A, L) => gapF(A) - L / 2;
ok('23. the gaps and the arrows are in proportion to the ship: four times the ship, four times each', near(gapOf(A2, 400), 4 * gapOf(A1, 100), 1e-9) && near(tip(A2[0])[2] - mid(A2[0])[2], 4 * (tip(A1[0])[2] - mid(A1[0])[2]), 1e-9) && near(gapOf(A1, 100), 16, 1e-9) && gapOf(A1, 100) < 0.25 * 100);
const A3 = Wi.arrows(10, 30, 20);
ok('24. a far ship\'s arrows and gaps may be given larger, so that they can be seen', near(gapOf(A3, 10), 20, 1e-9) && near(tip(A3[0])[2] - mid(A3[0])[2], 30, 1e-9) && near(tip(A3[2])[0], 0.34 * 10 + 20, 1e-9));
const fake2 = () => { const c = fake(), base = c.log; for (const k of ['fill', 'stroke']) { const f0 = c[k]; c[k] = (...a) => { f0(...a); base[base.length - 1].alpha = c.globalAlpha; base[base.length - 1].k2 = k; base[base.length - 1].fillCol = c.fillStyle } } return c };
const cm = fake2(), scr = A1.map(q => q.map(v => [500 + v[0], 300 - v[2]]));
H.marks(cm, {arrows: scr, stance: 'friend'});
const iF = cm.log.findIndex(e => e.k == 'fill'), fl = cm.log[iF], frontPts = cm.log.slice(0, iF).filter(e => e.k == 'moveTo' || e.k == 'lineTo').map(e => e.a), sk = cm.log.filter(e => e.k == 'stroke'), rearSegs = cm.log.slice(cm.log.indexOf(sk[0]) + 1).filter(e => e.k == 'moveTo');
const inFront = frontPts.every(a => scr[0].some(v => v[0] == a[0] && v[1] == a[1]));
ok('25. the forward arrow is solid: its four faces filled in the ship\'s colour, at full strength', !!fl && fl.fillCol == C.green && fl.alpha == 1 && frontPts.length == 12 && inFront && cm.log.filter(e => e.k == 'fill').length == 1, {n: frontPts.length, inFront});
ok('26. the two behind are outlines, six edges each, fainter than the forward one and in the same colour', sk.length == 2 && rearSegs.length == 12 && sk[1].col == C.green && sk[1].alpha == H.MARK_REAR && H.MARK_REAR > 0.4 && H.MARK_REAR < 0.75 && rearSegs.every(e => scr[1].concat(scr[2]).some(v => v[0] == e.a[0] && v[1] == e.a[1])), {rear: rearSegs.length, a: sk.map(x => x.alpha)});
ok('27. in each ship\'s own colour', (() => { const c2 = fake2(); H.marks(c2, {arrows: scr, stance: 'wingfoe'}); return c2.log.find(e => e.k == 'fill').fillCol == C.purple && c2.log.filter(e => e.k == 'stroke').every(e => e.col == C.purple) })());

console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
