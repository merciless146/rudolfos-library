/* Rifthelm: the starports re-made (docs/plan-rifthelm-fights-and-looks.md, Part 4; the owner, 2026-12-30: "Starport designs will
   be completely overhauled, with skins/models being refined", and 2026-12-31: "Much finer", "Ports first"). A port re-made keeps
   what a pilot relies on: the mouth, the lane in to it, its old parts where they were, its lamps, its size.
     node tests/rifthelm_portsremade_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Sc = require(path.join(W, 'scene.js')), Sb = require(path.join(W, 'strobes.js')), Me = require(path.join(W, 'meshes.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
/* the ports re-made so far, and how many of each one's parts (as the class lists them) are the port as it was */
const DONE = {trefoil: 3, bloom: 4}, WAS = {trefoil: [140, 40], bloom: [180, 104]};
const OLD = {bloom: [{shape: 'cyl', r: 14, z0: -90, z1: 104, spin: 1, col: 'hull'}, {shape: 'cyl', r: 2, z0: -130, z1: -90, spin: 1, col: 'truss'}, {shape: 'box', c: [0, 75, 31], h: [3, 43, 3], n: 4, spin: 1, col: 'truss'}, {shape: 'ell', c: [0, 138, 31], r: [15, 26, 15], n: 4, spin: 1, col: 'hab'}],
	trefoil: [{shape: 'cyl', r: 22, z0: -40, z1: 40, spin: 1, col: 'hull'}, {shape: 'box', c: [0, 66, 0], h: [3, 44, 3], n: 3, spin: 1, col: 'truss'}, {shape: 'ell', c: [0, 112, 0], r: [30, 15, 15], n: 3, spin: 1, col: 'hab'}]};
const sd = (parts, q) => Math.min(...parts.filter(p => !p.fine).map(p => Sc.sdPart(p, q)));
for (const cls of Object.keys(DONE)) {
	const def = Sc.STATION[cls], all = Sc.partsOf(cls), old = all.filter(p => p.pi < DONE[cls]), added = all.filter(p => p.pi >= DONE[cls]), solid = added.filter(p => !p.fine), fine = all.filter(p => p.fine);
	ok(cls + ' 1. its old parts are where they were, and much is added: solid parts and fine detail', JSON.stringify(def.parts.slice(0, DONE[cls])) == JSON.stringify(OLD[cls]) && solid.length >= 15 && fine.length >= 40, [solid.length, fine.length]);
	const reach = ps => Math.max(...ps.map(Sc.partReach));
	ok(cls + ' 2. it is no larger than it was: nothing added reaches past the old port', reach(added) <= reach(old) + 1e-9 && def.radius == WAS[cls][0] && def.dock.z == WAS[cls][1], [reach(added), reach(old)]);
	/* the lane and the mouth: along the axis from the mouth out, and across it, the nearest solid thing is as far as it was */
	let lane = true, worst = null; for (let z = def.dock.z; z <= def.dock.z + 1500; z += z < 200 ? 2 : 50) for (const r of (z < def.dock.z + 100 ? [0, def.dock.iris * 0.5, def.dock.iris] : [0, 10, 20, 40, 80, 160])) for (let a = 0; a < 6; a++) { const q = [r * Math.cos(a), r * Math.sin(a), z], d0 = sd(old, q), d1 = sd(all, q); if (d1 < d0 - (z < def.dock.z + 100 ? 1e-9 : 2)) { lane = false; worst = worst || [q, d0, d1] } }
	ok(cls + ' 3. nothing new stands in the mouth or the lane: ahead of the mouth (its own width near it, widening beyond 100 m), the nearest solid part is as far as before (to two metres, far out to the sides)', lane, worst);
	ok(cls + ' 4. fine detail is not a thing to hit, and it sits against something solid (within 12 m)', fine.every(p => { const c = p.shape == 'cyl' ? [0, 0, (p.z0 + p.z1) / 2] : (() => { const k = Math.cos(p.rot), s = Math.sin(p.rot); return [p.c[0] * k - p.c[1] * s, p.c[0] * s + p.c[1] * k, p.c[2]] })(); return sd(all, c) < 12 }) && Sc.nearestPart({c: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], axis: [0, 0, 1], parts: all.filter(p => p.fine), spinRate: 0, phase: 0}, [0, 66, 6], 0).part == null);
	const tris = det => Me.station(def, all, det).reduce((n, g) => n + g.mesh.p.length / 9, 0), trisOld = det => Me.station(def, old, det).reduce((n, g) => n + g.mesh.p.length / 9, 0);
	ok(cls + ' 5. much finer near (three times the faces and more), plainer far off and at Low quality (no fine detail drawn)', tris('hi') > trisOld('hi') * 3 && tris('lo') < tris('hi') * 0.5 && Me.station(def, all.filter(p => !p.fine), 'lo').reduce((n, g) => n + g.mesh.p.length, 0) == Me.station(def, all, 'lo').reduce((n, g) => n + g.mesh.p.length, 0), [trisOld('hi'), tris('hi'), tris('lo')]);
	const L0 = Sb.station(def, old), L1 = Sb.station(def, all), same = w => JSON.stringify(L0.filter(l => l.what == w)) == JSON.stringify(L1.filter(l => l.what == w));
	ok(cls + ' 6. its lamps are as they were (entrance, lanes, hub, pods); the new panels add their red tips and the mast its own', ['in', 'out', 'laneIn', 'laneOut', 'hub', 'pod', 'rim'].every(same) && L1.filter(l => !['radiator', 'mast'].includes(l.what)).length == L0.filter(l => !['radiator', 'mast'].includes(l.what)).length, [L0.length, L1.length]);
}
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
