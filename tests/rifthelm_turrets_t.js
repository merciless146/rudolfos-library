/* Rifthelm's turrets (0.7.9), in node: turreted lasers, gatlings, mining lasers and tractor beams, the third kind of
   mount after fixed and gimballed; the L and XL hulls' many small hardpoints facing every way (outfit.js POINTS), only
   turrets (and missile racks) off the nose; turrets' modes (manual, auto, forward); big ships feeling less mass lock;
   and fits saved before the change moved onto the new hardpoints.
     node tests/rifthelm_turrets_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const C = req('combat.js'), Fl = req('flight.js'), S = req('ships.js'), O = req('outfit.js'), ML = req('masslock.js'), Mi = req('mining.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const hull = id => S.ships().find(h => h.id == id);
const mk = (id, fit) => { const h = hull(id), d = O.derive(h, fit), s = Fl.create(h, {p: [0, 0, 0], q: [1, 0, 0, 0], v: [0, 0, 0]}); s.radius = h.length / 2; const cs = C.state(d); cs.id = 'me'; return {h, d, s, cs} };
const tgtAt = p => ({p, v: [0, 0, 0], id: 't', r: 10});
try {
	/* the catalogue */
	ok('1. turrets are a third kind of mount: small and medium lasers and gatlings, a mining laser and a tractor', ['pulseT', 'gatlingT', 'burstT', 'gatlingMT', 'miningT', 'tractorT'].every(id => O.CAT[id] && O.CAT[id].turret) && C.TURRETED.pulseT == 'pulse' && C.TURRETED.gatlingMT == 'gatlingM' && O.CAT.burst && O.CAT.burstG && C.WEAPONS.burst);
	/* the big hulls' hardpoints */
	const bul = O.layout(hull('bulwark')), cit = O.layout(hull('citadel')), atl = O.layout(hull('atlas')), kes = O.layout(hull('kestrel'));
	ok('2. L and XL hulls have many small hardpoints round the flanks, top and back; warships keep their large ones on the spine, facing ahead', bul.external.filter(x => x == 1).length == 8 && ['port', 'stbd', 'dorsal', 'aft'].every(f => bul.faces.includes(f)) && bul.external.every((z, i) => z < 3 || bul.faces[i] == 'fwd') && cit.external.includes(4) && kes.faces.every(f => f == 'fwd'));
	ok('3. a utility hull (the Atlas miner) gives its large hardpoint up for medium ones, and has a belly for mining', !atl.external.includes(3) && atl.faces.filter(f => f == 'ventral').length == 2);
	/* the rules off the nose */
	const bh = hull('bulwark'), stock = O.stock(bh), side = bul.faces.indexOf('port');
	const fixedSide = O.install(bh, stock, {cat: 'external', i: side}, {id: 'pulse', size: 1, grade: 'C'}), turSide = O.install(bh, stock, {cat: 'external', i: side}, {id: 'gatlingT', size: 1, grade: 'C'});
	ok('4. a hardpoint facing off the nose takes only a turret or a missile rack: a fixed gun is refused (saying why), a turret fits', !fixedSide.ok && /only a turret/.test(fixedSide.why) && turSide.ok, fixedSide.why);
	const offs = O.offers(bh, {cat: 'external', i: side}, {kind: 'station', cls: 'high', id: 'x', outfit: {maxSize: 4, grades: 'CBA'}}, 'x');
	ok('5. the stock fits are valid: every big hull\'s flank hardpoints turreted, its miners\' mining lasers turreted; a big miner has a collector drone bay where it had a turreted tractor (the old fit still has it, for a check that asks)', S.ships().every(h => O.valid(h, O.stock(h))) && O.stock(hull('atlas')).external.filter(m => m && m.id == 'miningT').length == 3 && !O.stock(hull('atlas')).external.some(m => m && m.id == 'tractorT') && O.stock(hull('atlas')).internal.some(m => m && m.id == 'collector') && (() => { O.BIGSW.on = false; const old = O.stock(hull('atlas')).external.some(m => m && m.id == 'tractorT'); O.BIGSW.on = true; return old })());
	/* aiming */
	const B = mk('bulwark'), portGun = B.cs.load.guns.find(g => g.mount == 'turret' && g.face == 'port'), aftGun = B.cs.load.guns.find(g => g.mount == 'turret' && g.face == 'aft');
	const left = tgtAt([-1500, 0, 0]), right = tgtAt([1500, 0, 0]), behind = tgtAt([0, 0, -1500]);
	ok('6. a port turret bears on a ship to port, not on one to starboard; the aft turret covers behind', !!C.turretAim(B.cs, B.s, portGun, left) && !C.turretAim(B.cs, B.s, portGun, right) && !!C.turretAim(B.cs, B.s, aftGun, behind) && !C.turretAim(B.cs, B.s, aftGun, tgtAt([0, 0, 1500])));
	ok('7. each turret sits on its side of the hull', portGun.at[0] < 0 && aftGun.at[2] < -B.h.length * 0.4, {port: portGun.at, aft: aftGun.at});
	/* auto: by themselves, at what each can bear on */
	const shots = [], k = C.fireTurrets(B.cs, B.s, 0, [left, behind], shots);
	const dirs = shots.map(x => x.dir || x.v);
	ok('8. on auto, each turret fires by itself at the nearest ship it can bear on: the flanks to port, the back behind', k > 0 && dirs.some(d => d[0] < -0.9) && dirs.some(d => d[2] < -0.9) && !dirs.some(d => d[0] > 0.9), {k, n: shots.length});
	ok('9. turrets hit 30% softer than fixed guns', Math.abs(shots.find(x => x.kind == 'pulse').dmg - C.WEAPONS.pulse.dmg * 0.7) < 1e-9);
	/* manual: with the trigger, at the target; forward: along the nose */
	const B2 = mk('bulwark'); B2.cs.turretMode = 'manual'; const sm = []; C.fire(B2.cs, B2.s, 0, left, sm);
	const turM = sm.filter(x => x.kind == 'pulse' || x.kind == 'gatling' || x.kind == 'burst' || x.kind == 'gatlingM');
	ok('10. on manual, the trigger fires the turrets that bear on your target, at it', turM.some(x => (x.dir || norm(x.v))[0] < -0.9));
	const B3 = mk('bulwark'); B3.cs.turretMode = 'forward'; const sf = []; C.fire(B3.cs, B3.s, 0, left, sf);
	ok('11. on forward, they fire along the nose like fixed guns (those whose arc reaches it)', sf.filter(x => x.kind != 'driver' && x.kind != 'heavy').every(x => (x.dir || norm(x.v))[2] > 0.95) && sf.length > 0);
	const B4 = mk('bulwark'); B4.cs.turretMode = 'auto'; const sa = []; C.fire(B4.cs, B4.s, 0, left, sa);
	ok('12. on auto, the trigger leaves the turrets alone (they fire by themselves)', sa.every(x => !['burst', 'gatlingM'].includes(x.kind)) && sa.length > 0);
	/* mining */
	const A = mk('atlas'), rock = {p: [0, -400, 0], v: [0, 0, 0], r: 60}, ms = [];
	C.fireTurrets(A.cs, A.s, 0, [rock], ms, g => g.kind == 'mining');
	ok('13. a big miner\'s belly mining turrets mine an asteroid below it by themselves', ms.length >= 2 && ms.every(x => x.kind == 'mining' && x.dir[1] < -0.9));
	const cans = [{p: [0, 0, -1000], v: [0, 0, 0]}]; Mi.tractor(cans, A.s, [0, 0, -40], 1, 1 / 30, Mi.MINE.tractor * 2); const cans2 = [{p: [0, 0, -1000], v: [0, 0, 0]}]; Mi.tractor(cans2, A.s, [0, 0, -40], 1, 1 / 30);
	ok('14. a turreted tractor reaches twice as far (1.2 km), a fixed one 600 m', cans[0].v[2] > 0 && cans2[0].v[2] == 0);
	/* mass lock */
	const crowd = [1, 2, 3, 4].map(i => ({p: [1500, 0, i * 50], size: 'M', radius: 30})), few = [{p: [1500, 0, 0], size: 'M', radius: 30}];
	const sS = ML.level([0, 0, 0], few, [], 'S'), sL = ML.level([0, 0, 0], few, [], 'L'), cS = ML.level([0, 0, 0], crowd.concat(crowd), [], 'S'), cL = ML.level([0, 0, 0], crowd.concat(crowd), [], 'L');
	ok('15. a big ship feels less mass lock (an L a lone escort\'s less than an S does) but a crowd still slows or stops it', sL.level < sS.level && cL.factor > 1.5 && ML.resistOf('Capital') > ML.resistOf('L') && ML.resistOf('S') == 1, {sS: sS.level, sL: sL.level, cL: cL.level});
	/* old fits onto the new hardpoints */
	const old = {core: stock.core, internal: stock.internal, utility: stock.utility, external: [{id: 'pulse', size: 1, grade: 'C'}, {id: 'gatlingG', size: 1, grade: 'C'}, {id: 'pulse', size: 1, grade: 'C'}, {id: 'gatling', size: 1, grade: 'C'}, {id: 'driver', size: 2, grade: 'C'}, {id: 'driver', size: 2, grade: 'C'}, {id: 'driver', size: 2, grade: 'C'}, {id: 'missile', size: 2, grade: 'C'}, {id: 'heavy', size: 3, grade: 'C'}, {id: 'heavyG', size: 3, grade: 'C'}]};
	const r = O.reslot(bh, old);
	ok('16. a Bulwark fit from before the change moves onto the new hardpoints: guns kept, those sent to a flank turreted, what finds no place handed back', r && O.valid(bh, r.fit) && r.fit.external.filter(m => m && m.id == 'heavyG').length == 1 && r.fit.external.some(m => m && m.id == 'missile') && r.left.map(m => m.id).join() == 'driver' && r.fit.external.filter(Boolean).length == 9, r && {fit: r.fit.external.map(m => m && m.id), left: r.left.map(m => m.id)});
	ok('17. an outfitter offers a flank hardpoint only turrets and missile racks', offs.length > 0 && offs.every(o => O.CAT[o.id].turret || o.id == 'missile'), offs.map(o => o.id));
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
function norm(v) { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
