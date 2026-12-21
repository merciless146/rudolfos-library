/* Rifthelm's paints (0.9.59; docs/plan-rifthelm-paint.md, Part 1), in node: the catalogue (paintlist.js) holds every
   faction's paints and the yards', each sold where the plan says, each with its sheet; the sheet's areas fit and don't
   overlap; and powers at war look apart in both their service and their fleet colours. (0.9.60) Who wears which
   (paints.js), and every hull's insignia.
     node tests/rifthelm_paints_t.js */
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const L = req('paintlist.js'), F = req('factions.js'), J = require(path.join(__dirname, '..', 'tools/rifthelm-skins/paints.json'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
try {
	F.relations(); const by = {}; for (const p of L.paints) by[p.id] = p; const n = k => L.paints.filter(p => p.kind == k).length;
	ok('1. 44 paints: 12 service, 12 fleet, 12 minor factions\', 2 pirates\', 6 yards\'', L.paints.length == 44 && n('service') == 12 && n('fleet') == 12 && n('minor') == 12 && n('pirate') == 2 && n('yard') == 6, L.paints.length);
	ok('2. every great power has its service and fleet colours, every minor faction its own', F.majors().every(m => by['service-' + m.id] && by['fleet-' + m.id] && by['service-' + m.id].faction == m.id) && F.minors().every(f => by['minor-' + f.id] && by['minor-' + f.id].faction == f.id));
	const sold = L.paints.every(p => p.kind == 'service' || p.kind == 'pirate' ? p.sold == 'never' && p.share == 0 : p.kind == 'yard' ? p.sold == 'any' && p.share == 0.02 : p.sold == 'faction' && (p.kind == 'fleet' ? p.share == 0.03 : p.share == (p.type == 'criminal' ? 0.04 : 0.025)));
	ok('3. sold as the plan says: service colours and pirates\' never; fleet colours (3%) and minor factions\' (2.5%, a criminal group\'s 4%) at their own ports; the yards\' (2%) anywhere', sold);
	const files = L.paints.map(p => [p.id, path.join(DIR, 'paints', p.id + '.js')]), bad = files.filter(([id, f]) => !fs.existsSync(f) || !new RegExp("\\['" + id + "'\\] = 'data:image/webp;base64,").test(fs.readFileSync(f, 'utf8')));
	ok('4. every paint has its sheet (paints/<id>.js, a WebP as data)', bad.length == 0, bad.map(b => b[0]));
	const size = files.reduce((a, [, f]) => a + (fs.existsSync(f) ? fs.statSync(f).size : 0), 0);
	ok('5. the sheets come to under 2 MB in all', size < 2 * 1048576, size);
	const A = L.areas, ks = Object.keys(A), m8 = 8 / 512, box = k => [A[k][0] - m8, A[k][1] - m8, A[k][0] + A[k][2] + m8, A[k][1] + A[k][3] + m8];
	const over = []; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = box(ks[i]), b = box(ks[j]); if (a[0] < b[2] - 1e-9 && b[0] < a[2] - 1e-9 && a[1] < b[3] - 1e-9 && b[1] < a[3] - 1e-9) over.push([ks[i], ks[j]]) }
	ok('6. the sheet\'s five areas (light, dark, trim, engine, insignia) fit on it with their margins and don\'t overlap', ks.sort().join() == 'dark,engine,insignia,light,trim' && ks.every(k => box(k)[0] >= -1e-9 && box(k)[1] >= -1e-9 && box(k)[2] <= 1 + 1e-9 && box(k)[3] <= 1 + 1e-9) && over.length == 0, over);
	const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), near = [];
	for (const w of F.wars()) for (const k of ['service', 'fleet']) { const d = dE(by[k + '-' + w.a].look, by[k + '-' + w.b].look); if (d < 20) near.push([k, w.a, w.b, +d.toFixed(1)]) }
	ok('7. powers at war look apart: their service colours, and their fleet colours, at least 20 apart (CIE Lab)', near.length == 0, near);
	ok('8. the catalogue is paints.json\'s, in its order (made by the tool, not by hand)', J.paints.map(p => p.id).join() == L.paints.map(p => p.id).join());
	const fac = new Set([...F.majors(), ...F.minors()].map(f => f.id));
	ok('9. every paint\'s faction is a faction of the galaxy (none for pirates\' and the yards\')', L.paints.every(p => (p.kind == 'pirate' || p.kind == 'yard') ? p.faction == null : fac.has(p.faction)));
	/* 0.9.60 (Part 2): who wears which paint (paints.js), and the insignia on each hull (meshes.js) */
	const Pa = req('paints.js'), S = req('ships.js'), Me = req('meshes.js'), h = S.hull('kestrel'), M0 = F.majors()[0].id, crim = F.minors().find(f => f.type == 'criminal').id, nom = F.minors().find(f => f.type == 'nomad').id;
	const w = (role, faction, extra) => Pa.forShip(Object.assign({role, faction, ship: h, id: 'x' + role}, extra || {}));
	ok('10. a great power\'s marshals, patrols, flagships and navy wear its service colours; its traders its fleet colours', ['marshal', 'patrol', 'flagship', 'navy'].every(r => w(r, M0) == 'service-' + M0) && w('trader', M0) == 'fleet-' + M0 && w('duelist', M0) == 'fleet-' + M0);
	ok('11. a minor faction\'s ships its own paint (a criminal group\'s raiders theirs); a pirate of no gang one of the two pirates\', the same each time', w('trader', nom) == 'minor-' + nom && w('pirate', crim) == 'minor-' + crim && /^pirate-[01]$/.test(w('pirate', null)) && w('pirate', null) == w('pirate', null));
	ok('12. your wing wears your paint (none if you wear none); Precursors, Riftborn, sentinels and hulls of no shape of their own none', w('wing', M0, {member: 1}) == null && Pa.forShip({role: 'wing', member: 1, ship: h}, 'yard-racing') == 'yard-racing' && w('trader', M0, {ship: S.precursors()[0]}) == null && w('riftborn', null) == null && w('sentinel', 'ancients') == null && Pa.forShip({role: 'trader', faction: M0, ship: {length: 20}}) == null);
	ok('13. a paint\'s layer is its place in the catalogue; an unknown paint has none', L.paints.every((p, i) => Pa.index(p.id) == i) && Pa.index('nope') == -1);
	const all = S.ships().concat(S.precursors()), few = [], off = [];
	for (const hh of all) { const m = Me.ship(hh.length, 'high', hh), d = []; for (let i = 0; i < m.t.length / 6; i++) if (m.t[i * 6] >= 1000) d.push(i); if (d.length < 2) few.push(hh.id);
		const pts = d.flatMap(i => [0, 1, 2].map(j => [m.p[i * 9 + j * 3], m.p[i * 9 + j * 3 + 1], m.p[i * 9 + j * 3 + 2]])), back = Me.onHull(hh, hh.length, pts);
		pts.forEach((q, k) => { const dd = Math.hypot(...q.map((v, j) => v - back[k][j])) / hh.length; if (dd > 0.006) off.push([hh.id, +dd.toFixed(4)]) }) }
	ok('14. every hull of its own shape wears its paint\'s insignia (on each side at least; on top where it has a face for it), each on its hull', few.length == 0 && off.length == 0, {few, off: off.slice(0, 6)});
	ok('15. the shader finds the engines\' art where the skins have it (paintlist.js engineFrom: the old wedge\'s engine)', L.engineFrom && L.engineFrom.length == 4 && L.engineFrom.every(v => v >= 0 && v < 0.25));
	/* 0.9.61 (Part 3): the paint shop (paints.js), and the save keeping what you own and what each ship wears */
	const Ec = req('economy.js'), Sv = req('save.js'), crimPort = crim, k2 = S.hull('tyrant');
	const pilot = rep => ({wallet: {SU: 5e8}, rep: rep || {}, paints: [], ship: {model: 'kestrel'}});
	const sale = (o, P) => Pa.forSale(o, P), yards = L.paints.filter(p => p.kind == 'yard').map(p => p.id);
	ok('16. a great power\'s port sells the yards\' paints and its fleet colours (to a pilot Neutral or better with it), never its service colours', sale(M0, pilot()).sort().join() == [...yards, 'fleet-' + M0].sort().join() && sale(M0, pilot({[M0]: -400})).sort().join() == yards.slice().sort().join() && !sale(M0, pilot({[M0]: 900})).includes('service-' + M0));
	ok('17. a criminal group\'s paint only at its own ports; a nomads\' at theirs; no faction\'s elsewhere; pirates\' nowhere', sale(crimPort, pilot()).includes('minor-' + crimPort) && !sale(M0, pilot()).includes('minor-' + crimPort) && sale(nom, pilot()).includes('minor-' + nom) && !sale(nom, pilot()).includes('minor-' + crimPort) && L.paints.filter(p => p.kind == 'pirate').every(p => !Pa.sold(p.id, null, pilot()) && !Pa.sold(p.id, crimPort, pilot())));
	const day = 40, code = F.byId(M0).currency.code, q1 = Pa.price('yard-white', h, 'SU', day), q2 = Pa.price('fleet-' + M0, k2, 'SU', day), q3 = Pa.price('fleet-' + M0, k2, code, day);
	ok('18. a paint\'s price is its share of the hull\'s value, at least 400 SU, in the port\'s coin at its rate', q1.amount == Math.round(Math.max(400, 0.02 * S.value(h))) && q2.amount == Math.round(0.03 * S.value(k2)) && q3.currency == code && Math.abs(q3.amount - q2.amount * Ec.rate(code, day)) <= 1, [q1, q2, q3]);
	const P1 = pilot(); P1.wallet[code] = 1e9; const b1 = Pa.buy(P1, 'fleet-' + M0, k2, M0, code, day);
	ok('19. buying takes the price from the port\'s coin, and you own it and wear it', b1.ok && P1.paints.includes('fleet-' + M0) && P1.ship.paint == 'fleet-' + M0 && Math.abs(1e9 - P1.wallet[code] - q3.amount) < 1, b1);
	const P2 = pilot(); P2.wallet = {[code]: 10};
	ok('20. you can\'t buy what isn\'t sold here, what you can\'t pay for, or what you own', !Pa.buy(P2, 'fleet-' + M0, k2, M0, code, day).ok && !Pa.buy(P1, 'service-' + M0, k2, M0, code, day).ok && !Pa.buy(P1, 'fleet-' + M0, k2, M0, code, day).ok && P2.paints.length == 0);
	ok('21. wearing is free: one you own, or your own colours; never one you don\'t own', Pa.wear(P1, null) && P1.ship.paint == null && Pa.wear(P1, 'fleet-' + M0) && P1.ship.paint == 'fleet-' + M0 && !Pa.wear(P1, 'yard-matte') && P1.ship.paint == 'fleet-' + M0 && P1.wallet[code] == 1e9 - q3.amount);
	const base = Sv.unpackPlayer(Sv.packPlayer(Object.assign(pilot(), {origin: 'x', cargo: {}, ship: {model: 'kestrel', fit: null}})));
	const kept = base && Sv.unpackPlayer(Sv.packPlayer(Object.assign(base, {paints: ['yard-white', 'fleet-' + M0], ship: Object.assign(base.ship, {paint: 'fleet-' + M0})})));
	const odd = base && Sv.unpackPlayer(Object.assign(Sv.packPlayer(base), {paints: ['ok-one', 5, '<x>'], ship: Object.assign({}, Sv.packPlayer(base).ship, {paint: '<b>'})}));
	ok('22. the save keeps the paints you own and the one your ship wears (nothing else in their place)', kept && kept.paints.join() == 'yard-white,fleet-' + M0 && kept.ship.paint == 'fleet-' + M0 && odd && odd.paints.join() == 'ok-one' && odd.ship.paint === undefined, [kept && kept.paints, kept && kept.ship, odd && odd.paints, odd && odd.ship]);
	/* 0.9.62 (Part 4): a commission's colours, and the tenth more standing for flying them (reputation.js, paints.js) */
	const Rep = req('reputation.js'), En = req('encounters.js'), war = F.wars()[0], A0 = war.a, B0 = war.b;
	const mk = () => { const P = Object.assign(pilot(), {lawful: 0, bounties: {}, warEvents: [], day: 10, start: {}}); for (const f of [...F.majors(), ...F.minors()]) P.rep[f.id] = 0; P.rep[A0] = 200; return P };
	const Q1 = mk(), en = Rep.enlist(Q1, A0);
	ok('23. enlisting gives you its fleet colours to keep and its service colours to wear while you hold the commission, both free', en.ok && Q1.paints.includes('fleet-' + A0) && !Q1.paints.includes('service-' + A0) && Pa.owns(Q1, 'service-' + A0) && Pa.wear(Q1, 'service-' + A0) && Q1.ship.paint == 'service-' + A0 && Pa.ownList(Q1).includes('service-' + A0) && !Pa.forSale(A0, Q1).includes('service-' + A0));
	const r0 = Q1.rep[A0], g1 = Rep.act(Q1, 'mission', A0), pb1 = Rep.paintBonus(Q1, g1[A0]);
	ok('24. a mission for the power, in its colours: +30 and a tenth more (+3)', g1[A0] == 30 && pb1 && pb1.power == A0 && pb1.rep == 3 && Math.abs(Q1.rep[A0] - r0 - 33) < 1e-9, [g1[A0], pb1, Q1.rep[A0] - r0]);
	const other = F.minors().find(f => f.type == 'freeport').id, rA = Q1.rep[A0], g2 = Rep.act(Q1, 'mission', other), pb2 = Rep.paintBonus(Q1, g2[other]), spread = g2[A0] || 0;
	ok('25. a mission for someone else (+30 with them) earns your power +3 as well', pb2 && pb2.power == A0 && pb2.rep == 3 && Math.abs(Q1.rep[A0] - rA - spread - 3) < 1e-9, [pb2, spread]);
	ok('26. a war mission (+45) earns it +4.5; a battle won for it counts as one (+4.5)', (Rep.paintBonus(Object.assign(mk(), {commission: A0, ship: {paint: 'fleet-' + A0}}), 45) || {}).rep == 4.5 && Rep.ACTIONS.warMission.rep == 45);
	const Q2 = mk(); Rep.enlist(Q2, A0); Q2.ship.paint = 'yard-white'; Q2.paints.push('yard-white'); const Q3 = mk(); Q3.ship.paint = 'fleet-' + A0; Q3.paints.push('fleet-' + A0);
	ok('27. none in other colours, none without the commission, none on what earns nothing', Rep.paintBonus(Q2, 30) == null && Rep.paintBonus(Q3, 30) == null && Rep.paintBonus(Q1, 0) == null && Rep.paintBonus(Q1, -20) == null);
	const Q4 = mk(); Q4.paints.push('yard-racing'); Q4.ship.paint = 'yard-racing'; Rep.enlist(Q4, A0); Pa.wear(Q4, 'service-' + A0); Q4.hangar = [{ship: {model: 'wren', paint: 'service-' + A0}}];
	const keepS = Pa.settle(Q4); Q4.commission = null; const n4 = Pa.settle(Q4);
	ok('28. when the commission ends, its service colours go at the next dock (each ship back to the paint it wore before, or its own colours); its fleet colours stay yours', keepS == 0 && n4 == 2 && Q4.ship.paint == 'yard-racing' && Q4.hangar[0].ship.paint == null && Pa.owns(Q4, 'fleet-' + A0) && !Pa.owns(Q4, 'service-' + A0), [keepS, n4, Q4.ship, Q4.hangar[0].ship]);
	/* a mission completed (encounters.js settle) says what the colours earned */
	const Q5 = mk(); Rep.enlist(Q5, A0); Pa.wear(Q5, 'service-' + A0); Q5.missions = [{id: 'm1', type: 'survey', surveyed: true, issuer: A0, text: 'Survey a world', reward: 100, currency: 'SU', due: 99, done: false}];
	const r5 = Q5.rep[A0], o5 = En.settle(Q5, 10), t5 = o5[0] && o5[0].text || '';
	ok('29. a mission completed in your commission\'s colours: its message says what they earned (+3 with the power), and the standing has it', /\+3 with the .+ for flying its colours$/.test(t5) && Math.abs(Q5.rep[A0] - r5 - 33) < 1e-9, [t5, Q5.rep[A0] - r5]);
	const Q6 = mk(); Q6.missions = [{id: 'm2', type: 'survey', surveyed: true, issuer: A0, text: 'Survey a world', reward: 100, currency: 'SU', due: 99, done: false}];
	const o6 = En.settle(Q6, 10);
	ok('30. without the commission the message is as before', o6[0] && !/colours/.test(o6[0].text), o6[0] && o6[0].text);
} catch (e) { ok('the test ran', false, String(e.stack || e)) }
console.log(`\n${P} passed, ${N} failed`); process.exit(N ? 1 : 0);
