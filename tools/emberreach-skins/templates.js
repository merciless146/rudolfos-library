/* Ember Reach's templates and skin coordinates (0.7.7): node tools/emberreach-skins/templates.js [FILTER]
   writes out/GROUP/NAME.{svg,png,obj,mtl,charts.json}, out/index.json and out/uvkeys.json (each model key's
   triangles on its template). GPL-2.0-or-later. */
'use strict';
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const U = require('./unfold.js'), Me = U.req('meshes.js'), Sc = U.req('scene.js'), Sf = U.req('surface.js'), St = U.req('sites.js');
const OUT = process.env.OUT || path.join(__dirname, 'out'), PX = 2048, FOLD = +(process.env.FOLD || 95), PAD = 0.012;
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const sheets = []; let shipMesh = null;
const UVK = {};
function sheet(group, name, title, parts, note, keys) {
	if (only && !only.test(group + '/' + name)) return;
	const T = U.trisOf(parts); if (!T.length) return;
	const C = U.charts(T, FOLD), k = U.pack(T, C, PAD), dir = path.join(OUT, group); fs.mkdirSync(dir, {recursive: true});
	fs.writeFileSync(path.join(dir, name + '.svg'), U.svg(T, C, PX, title, k));
	execFileSync('rsvg-convert', ['-w', String(PX), '-h', String(PX), '-o', path.join(dir, name + '.png'), path.join(dir, name + '.svg')]);
	for (const p of parts) if (p.key) { const n = p.total || p.mesh.p.length / 9, E = UVK[p.key] || (UVK[p.key] = {sheet: group + '/' + name, uv: new Array(n).fill(null)}); for (const t of T) if (t.part == p.name) E.uv[p.map ? p.map[t.src] : t.src] = t.uv.flat().map(v => +v.toFixed(5)) }
	fs.writeFileSync(path.join(dir, name + '.charts.json'), JSON.stringify(C.map(ch => ({part: ch.part, col: T[ch.tris[0]].col, tris: ch.tris.map(i => T[i].uv.map(p => [+p[0].toFixed(5), +p[1].toFixed(5)])), src: ch.tris.map(i => { const pp = parts.find(q => q.name == T[i].part); return pp && pp.map ? pp.map[T[i].src] : T[i].src })}))));
	const o = U.obj(T, name, name + '.png'); fs.writeFileSync(path.join(dir, name + '.obj'), o.obj); fs.writeFileSync(path.join(dir, name + '.mtl'), o.mtl);
	const ppm = k * PX;   /* pixels a metre */
	sheets.push({group, name, title, tris: T.length, charts: C.length, parts: [...new Set(parts.map(p => p.name))], ppm: +ppm.toFixed(2), note: note || ''});
	console.log(group + '/' + name, T.length, 'tris', C.length, 'charts', ppm.toFixed(1), 'px/m');
}
/* ships: one shape for every hull, scaled to its length (meshes.js ship): unfolded at 20 m, split by colour */
{
	const m = Me.ship(20, 'high'), names = {'0.78,0.8,0.84': 'hull', '0.3,0.32,0.36': 'underside and stern', '0.3,0.55,0.75': 'canopy'};
	const by = {}, map = {};
	for (let i = 0; i < m.p.length / 9; i++) { const c = [m.c[i * 12], m.c[i * 12 + 1], m.c[i * 12 + 2]].map(v => +v.toFixed(2)).join(','), n = names[c] || 'engines'; (by[n] = by[n] || new Me.Mesh()).p.push(...m.p.slice(i * 9, i * 9 + 9)); by[n].c.push(...m.c.slice(i * 12, i * 12 + 12)); by[n].n.push(...m.n.slice(i * 9, i * 9 + 9)); (map[n] = map[n] || []).push(i) }
	shipMesh = m;
	sheet('ships', 'ship-hull', 'Every ship hull (one shape, scaled to each hull\'s length; drawn here at 20 m)', Object.entries(by).map(([name, mesh]) => ({name, mesh, key: 'ship', map: map[name], total: m.p.length / 9})), 'All hulls share this wedge; a texture would be stretched with the hull\'s length.');
}
/* stations in space: each class, each kind of part once (the copies share it), and the dock mouth */
const PNAME = {cyl: 'cylinder', torus: 'ring', box: 'beam', ell: 'pod'};
for (const [cls, def] of Object.entries(Sc.STATION)) {
	const parts = def.parts.map((p, i) => {
		const col = Me.COL[p.col] || Me.COL.hull; let m;
		if (p.shape == 'cyl') m = Me.cylinder(p.r, p.z0, p.z1, p.r > 60 ? 24 : 12, col);
		else if (p.shape == 'torus') m = Me.torus(p.R, p.a, p.b, p.z, p.seg || 24, 8, col, true);
		else if (p.shape == 'box') m = Me.box(p.c, p.h, col);
		else if (p.shape == 'ell') m = Me.sphere(1, () => col, p.r).place(0, p.c);
		return {name: (i + 1) + ' ' + (PNAME[p.shape] || p.shape) + ' · ' + p.col + (p.n > 1 ? ' ×' + p.n : ''), mesh: m, key: 'station:' + cls + ':' + i};
	}).filter(p => p.mesh);
	const dock = Me.station(def, [], 'hi').find(g => g.mesh.p.length); if (dock) parts.push({name: 'dock mouth', mesh: dock.mesh, key: 'station:' + cls + ':dock'});
	/* each part its own sheet: the parts differ in size a hundredfold (a 900 m ring, a 12 m dock mouth) */
	parts.forEach((p, i) => sheet('stations', cls + '-' + String(i + 1).padStart(2, '0') + '-' + p.name.replace(/^\d+ /, '').replace(/[^a-z0-9]+/gi, '-').replace(/-+$/, '').toLowerCase(), def.name + ': ' + p.name, [p]));
}
/* surface ports: each building type once, at its usual size; and the landing pads */
const seen = {};
for (const kind of Object.keys(Sf.KIND)) for (let seed = 1; seed < 30; seed++) {
	const L = Sf.layout(kind, seed * 7919);
	for (const b of L.blds) if (!seen[b.type]) seen[b.type] = Object.assign({}, b, {c: [0, 0], rot: 0});
}
for (const [type, b] of Object.entries(seen)) {
	const whole = Sf.meshes({pads: [], blds: [b]}, 'hi');
	sheet('surface-ports', 'bld-' + type, 'Surface building: ' + type + ' (' + Math.round(b.r) + ' m across, ' + Math.round(b.h) + ' m tall)', [{name: type, mesh: whole, key: 'bld:' + type}]);
}
for (const size of Object.keys(Sf.PAD)) sheet('surface-ports', 'pad-' + size, 'Landing pad ' + size + ' (' + Sf.PAD[size].r * 2 + ' m across)', [{name: 'pad ' + size, mesh: Sf.meshes({pads: [{c: [0, 0], r: Sf.PAD[size].r, n: 1, size}], blds: []}, 'hi'), key: 'pad:' + size}]);
/* ground sites: each structure type once (from seeded layouts), the vault and a plaza */
const sseen = {};
const kinds = [...Object.keys(St.STYLES).map(style => ({kind: 'field', style})), {kind: 'outlier', style: 'relay'}, {kind: 'precursor', style: 'precursor'}];
for (const k of kinds) for (let i = 0; i < 40; i++) {
	const site = {kind: k.kind, id: 't:' + k.kind + i, radius: St.SITES[k.kind].r[0], seed: (i * 2654435761 + 11) >>> 0, age: k.kind == 'precursor' ? 0 : 2, style: k.style, stone: [0.6, 0.55, 0.45], Ts: [1000, 2000], world: 'W'};
	let Lo; try { Lo = St.layout(site) } catch (e) { continue }
	for (const pc of St.pieces(Lo)) {
		const type = pc.vault ? (k.kind == 'precursor' ? 'precursor-vault' : 'vault') : pc.struct ? (k.kind == 'precursor' && pc.struct.type != 'pylon' ? 'precursor-' : '') + pc.struct.type + (pc.struct.fallen ? '-fallen' : '') : null;
		if (!type || sseen[type]) continue; sseen[type] = {pc, site: k.kind + '/' + k.style};
	}
}
for (const [type, {pc, site}] of Object.entries(sseen)) sheet('ground-sites', type, 'Ground site: ' + type.replace(/-/g, ' ') + ' (from a ' + site + ' site)', [{name: type, mesh: St.pieceMesh(pc, 'hi')}]);
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(sheets, null, 1));
fs.writeFileSync(path.join(OUT, 'uvkeys.json'), JSON.stringify(UVK));
