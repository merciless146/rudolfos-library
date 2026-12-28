/* Rifthelm: lithium and sodium in asteroid belts, in hotspots and in the ground (docs/plan-rifthelm-materials.md, Part 3,
   "The rest as built"): where they are found, that they are the same every visit, that a colony's surface mine works them,
   and that no other good's place or amount has moved for them.
     node tests/rifthelm_lodes_t.js
   (WWW=an older www folder: prints that game's figures instead.) */
const path = require('path'), crypto = require('crypto');
const load = DIR => { const req = n => require(path.join(DIR, n)); return {G: req('galaxy.js'), X: req('explore.js'), Mi: req('mining.js'), Rg: req('rings.js'), Sc: req('scene.js'), Co: req('colonies.js'), E: req('economy.js'), F: req('factions.js'), Tr: req('trade.js'), Ld: req('landing.js')} };
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const NEW = ['Lithium', 'Sodium'], len = a => Math.hypot(...a), sub = (a, b) => a.map((v, i) => v - b[i]), nrm = v => v.map(x => x / len(v));
const digest = l => { const h = crypto.createHash('sha256'); for (const x of l) h.update(x + '\n'); return l.length + ' ' + h.digest('hex').slice(0, 24) };
/* the systems looked at: some of the galaxy, and the same in the Rift */
const stars = M => { const S = M.G.sampleGalaxy(1500, 41).filter(s => s.kind == 'star'); return S.concat(S.slice(0, 400).map(s => M.G.riftOf(s))) };
const DIRS = [[1, 0, 0], [0.3, -0.5, 0.8], [-0.7, 0.2, 0.1]].map(nrm);
/* every deposit near three places on each rocky world, as text; the two new goods left out */
function ground(M, S) { const out = [], all = []; for (const s of S.slice(0, 120).concat(S.slice(-40))) for (const p of M.G.system(s).planets) for (const w of [p].concat(p.moons || [])) { if (w.gas || w.titan) continue; const b = {name: w.name, radius: w.R * 6.371e6 * M.G.WORLD_SCALE};
	for (const d of DIRS) for (const x of M.X.deposits(b, w, d, 5000)) { all.push({w, x, b}); if (!NEW.includes(x.res)) out.push([x.id, x.res, x.tons, x.dir.map(v => v.toFixed(9))].join('|')) } } return {out, all} }
/* belts and hotspots: each system's fields but the new hotspots, and each belt's asteroids by the tonnes of their goods */
function space(M, S) { const f = [], tons = []; for (const s of S.slice(0, 260).concat(S.slice(-80))) { const sc = M.Sc.build(s, {day: 200, port: null}); for (const x of M.Mi.fields(sc, s)) { if (x.hotspot && x.hotspot.lode) continue; f.push([x.id, x.name, x.kind, x.pos.map(v => v.toFixed(3)), x.rich || 1, x.hotspot ? x.hotspot.good : ''].join('|')); if (x.belt) tons.push({x, l: M.Mi.rocks(x, {})}) } } return {f, tons} }
if (process.env.WWW) { const M = load(path.resolve(process.env.WWW)), S = stars(M); console.log('ground ' + digest(ground(M, S).out)); const sp = space(M, S); console.log('fields ' + digest(sp.f)); console.log('rocks ' + digest(sp.tons.flatMap(({l}) => l.map(k => [k.id, k.pos.map(v => v.toFixed(3)), k.radius, k.yield, JSON.stringify(k.comp)].join('|'))))); process.exit(0) }
const M = load(path.join(__dirname, '..', 'apps/rudolf-rifthelm/www')), {G, X, Mi, Rg, Sc, Co, E} = M, S = stars(M);

/* ---------- the ground ---------- */
{
	const g = ground(M, S), li = g.all.filter(x => NEW.includes(x.x.res));
	ok('1. every deposit of another good is where it was, of what it was, with the tonnes it had, as before the two were added to the worlds', digest(g.out) == '20346 82c181392a299720073a4c28', digest(g.out));
	ok('2. lithium and sodium have deposits on worlds that hold them, and on no other', li.length > 60 && NEW.every(n => li.some(x => x.x.res == n)) && li.every(x => x.w.res.includes(x.x.res)), li.length);
	const per = n => { const w = new Set(), c = {}; for (const s of S.slice(0, 160)) for (const p of G.system(s).planets) if (!p.gas && p.res.includes(n)) w.add(p); let k = 0, t = 0; for (const p of w) for (const d of DIRS) { t++; k += X.deposits({name: p.name, radius: p.R * 6.371e6 * G.WORLD_SCALE}, p, d, 5000).filter(x => x.res == n).length } return k / t }, rate = [per('Lithium'), per('Sodium'), per('Iron'), per('Titanium')];
	ok('3. about as many of each within a scan\'s 5 km as of another resource the world has', rate[0] > 0.5 * rate[3] && rate[0] < 2 * rate[3] && rate[1] > 0.5 * rate[3] && rate[1] < 2 * rate[3], rate);
	ok('4. 200 to 5,000 t each, on the ground near the place scanned, nearest first, each with an id of its own, the same every time', li.every(({x}) => x.tons >= 200 && x.tons <= 5000 && x.dist <= 5000 && Math.abs(len(x.dir) - 1) < 1e-9) && (() => { const {w, b} = li[0], a = X.deposits(b, w, DIRS[0], 5000), z = X.deposits(b, w, DIRS[0], 5000); return JSON.stringify(a) == JSON.stringify(z) && a.every((d, i) => !i || d.dist >= a[i - 1].dist) })() && li.every(({w, b, x}) => DIRS.every(d => { const l = X.deposits(b, w, d, 5000).map(q => q.id); return new Set(l).size == l.length })));
	/* a colony's surface mine at one */
	const {x, w} = li.find(q => q.x.res == 'Lithium'), P0 = M.Tr.newPlayer(M.F.majors()[0].id), s = S.find(s => G.system(s).planets.some(p => p.name == w.name || (p.moons || []).some(m => m.name == w.name)));
	Co.noteDeposit(P0, s.id, w.name, x); const c = {id: s.id, star: {id: s.id, name: s.name, at: [s.x, s.y, s.z]}, port: 'station', world: G.system(s).planets[0].name, stage: 'done', opens: 1, builds: [], points: {t2: 0, t3: 0}, pop: 5000}; P0.colonies = [c];
	const od = Co.openDeposits(P0, c), b = Co.startBuild(c, s, 'mine', w.name, 'surface', 10, od[0], P0); if (b.ok) { b.build.done = true; b.build.finished = 10 }
	const feed = Co.feeds(c, s, 12), mk = E.market(s, 12, {port: {id: 'orbital', cls: 'lantern', world: c.world, colony: true}, econ: Co.economy(c, s), people: 5000, feed}), no = E.market(s, 12, {port: {id: 'orbital', cls: 'lantern', world: c.world, colony: true}, econ: Co.economy(c, s), people: 5000, feed: {}});
	ok('5. a colony\'s surface mine works a lithium deposit and feeds it to the port\'s market', od.length == 1 && od[0].res == 'Lithium' && b.ok && feed.Lithium == Co.mineRate(s) && mk.prices.Lithium.supplyCap == no.prices.Lithium.supplyCap + Math.round(feed.Lithium * E.MKT.feedDays), {od, why: b.why, feed});
	/* a deposit put in the record under the wrong name is put right by the next scan; a mine on it keeps what it works */
	const P1 = M.Tr.newPlayer(M.F.majors()[0].id), other = g.all.find(q => !NEW.includes(q.x.res)); Co.noteDeposit(P1, 's', 'w', Object.assign({}, other.x, {res: 'Lithium'})); Co.noteDeposit(P1, 's', 'w', other.x);
	ok('6. the record of a deposit follows what the ground scan finds there', P1.deposits[other.x.id].res == other.x.res && P1.deposits[other.x.id].tons == other.x.tons);
}
/* ---------- belts ---------- */
const sp = space(M, S);
{
	const belts = new Map(); for (const {x} of sp.tons) belts.set(x.belt, x); const L = [...belts.values()], of = k => L.filter(x => x.kind == k), share = (l, g) => l.filter(x => x.res.includes(g)).length / l.length;
	ok('7. every mining site and hotspot of before is where it was (belts, their other sites, rings)', digest(sp.f) == '1522 7c7485d456e1e05523bc182d', digest(sp.f));
	/* the shares on many belts, by the rule itself */
	const many = k => Array.from({length: 6000}, (_, i) => ({res: Rg.beltRes('belt:t' + i + ':0', k)})), R = many('rocky'), Me = many('metallic');
	ok('8. a belt holds lithium or sodium as often as a ring of its make: a rocky one each in 20%, a metallic one lithium in 15% and sodium in 5%; all its sites the same', Math.abs(share(R, 'Lithium') - 0.2) < 0.02 && Math.abs(share(R, 'Sodium') - 0.2) < 0.02 && Math.abs(share(Me, 'Lithium') - 0.15) < 0.02 && Math.abs(share(Me, 'Sodium') - 0.05) < 0.015 && sp.tons.every(({x}) => x.res.join() == belts.get(x.belt).res.join()) && L.some(x => x.res.length), [L.length, of('rocky').length, share(R, 'Lithium'), share(Me, 'Sodium')]);
	const with_ = sp.tons.filter(({x}) => x.res.length), rocks = with_.flatMap(({x, l}) => l.map(k => ({x, k}))), lode = rocks.filter(({k}) => NEW.some(g => k.comp[g])), n = with_.reduce((t, {x, l}) => t + x.res.length * l.length, 0);
	ok('9. in such a belt about one asteroid in twelve carries a lode, 15 to 35% of what it holds; in every other belt none', n > 2000 && Math.abs(lode.length / n - 1 / 12) < 0.025 && lode.every(({x, k}) => NEW.filter(g => k.comp[g]).every(g => x.res.includes(g) && k.comp[g] > 0.09 && k.comp[g] < 0.4)) && sp.tons.filter(({x}) => !x.res.length).every(({l}) => l.every(k => !NEW.some(g => k.comp[g]))), [lode.length, n]);
	/* the same belt without: every asteroid the same but for the lode on top */
	let bad = [], same = 0; for (const {x, l} of with_) { const z = Mi.rocks(Object.assign({}, x, {res: []}), {}); l.forEach((k, i) => { const o = z[i], t = (r, g) => (r.comp[g] || 0) * r.yield; if (k.id != o.id || k.pos.join() != o.pos.join() || k.radius != o.radius) bad.push(k.id); const li = NEW.some(g => k.comp[g]); if (!li) { same++; if (JSON.stringify([k.comp, k.yield]) != JSON.stringify([o.comp, o.yield])) bad.push(k.id) } else for (const g in o.comp) if (Math.abs(t(k, g) - t(o, g)) > 0.5) bad.push([k.id, g, t(k, g), t(o, g)]) }) }
	ok('10. nothing else in it has moved: the same asteroids in the same places, and in one with a lode every other good keeps its tonnes (the asteroid holds more)', !bad.length && same > 1000 && lode.every(({k}) => k.left == k.yield), bad.slice(0, 3));
	const old = sp.tons.flatMap(({x, l}) => (x.res.length ? Mi.rocks(Object.assign({}, x, {res: []}), {}) : l).map(k => [k.id, k.pos.map(v => v.toFixed(3)), k.radius, k.yield, JSON.stringify(k.comp)].join('|')));
	ok('11. and that is every belt as it was in main before', digest(old) == '56768 b47d785e258fd24a8fea7c56', digest(old));
	const one = lode[0].k, x0 = lode[0].x, mined = {[one.id]: 2}; ok('12. what a pilot has taken from one is remembered as for any asteroid', Mi.rocks(x0, mined).find(k => k.id == one.id).left == one.yield - 2);
	let got = new Set(), a = 3; const rnd = () => (a = a * 16807 % 2147483647) / 2147483647, k = Mi.rocks(x0, {}).find(k => k.id == one.id); for (let i = 0; i < 3000 && k.left > 0; i++) { const c = Mi.chip(k, [0, 0, 0], rnd); if (c) got.add(c.good) }
	ok('13. a mining laser breaks the new good off it with the others', NEW.some(g => got.has(g)) && got.size >= 2, [...got]);
}
/* ---------- hotspots ---------- */
{
	const rings = []; for (const s of S) { const ps = G.system(s).planets.filter(p => p.ring); if (!ps.length || rings.length > 900) continue; const sc = Sc.build(s, {day: 200, port: null}); for (const p of ps) { const b = sc.bodies.find(x => x.name == p.name); if (b) rings.push({s, p, b, ring: Rg.ringOf(b, s), bare: Rg.ringOf(Object.assign({}, b, {ringRes: null}), s)}) } }
	const hold = rings.filter(x => x.ring.res.length), hot = rings.flatMap(x => x.ring.hotspots.filter(h => h.lode).map(h => ({x, h}))), n = hold.reduce((t, x) => t + x.ring.res.length, 0);
	ok('14. a ring that holds one of them has a hotspot of it about one time in three; a ring that does not has none', hot.length > 25 && Math.abs(hot.length / n - 0.35) < 0.1 && hot.every(({x, h}) => x.ring.res.includes(h.good)), [rings.length, hold.length, n, hot.length]);
	ok('15. no hotspot of before has moved, gone or changed its mineral: the new ones come after them, in a band, 10 km and more from any other', rings.every(x => JSON.stringify(x.ring.hotspots.filter(h => !h.lode)) == JSON.stringify(x.bare.hotspots)) && rings.every(x => { const i = x.ring.hotspots.findIndex(h => h.lode); return i < 0 || x.ring.hotspots.slice(i).every(h => h.lode) }) && hot.every(({x, h}) => !x.ring.bands[h.band].gap && Math.abs(Rg.locate(x.ring, h.pos).z) < 1 && x.ring.hotspots.every(o => o == h || len(sub(o.pos, h.pos)) >= 2 * Rg.RING.hotR)));
	let inN = 0, tot = 0, li = 0, bad = []; for (const {x, h} of hot.slice(0, 30)) { const a = Rg.rocksAround(x.ring, h.pos, 7000, {}), z = Rg.rocksAround(Object.assign({}, x.ring, {hotspots: x.bare.hotspots}), h.pos, 7000, {});
		a.forEach((k, i) => { const o = z[i], within = len(sub(k.pos, h.pos)) < h.radius; if (k.id != o.id || k.pos.join() != o.pos.join()) return bad.push(k.id); if (!within) { if (JSON.stringify(k.comp) != JSON.stringify(o.comp) || k.yield != o.yield || k.hot == h.id) bad.push(k.id); return }
			inN++; tot += k.yield; li += k.comp[h.good] * k.yield; if (k.hot != h.id) bad.push(k.id); for (const g in o.comp) if (g != h.good && Math.abs(k.comp[g] * k.yield - o.comp[g] * o.yield) > 0.5) bad.push([k.id, g]) }) }
	ok('16. within 5 km of it every asteroid carries it, about half of what is mined there, on top of what it held (every other good keeps its tonnes); past 5 km nothing is changed', inN > 100 && !bad.length && li / tot > 0.42 && li / tot < 0.6, [inN, li / tot, bad.slice(0, 3)]);
	const {x, h} = hot[0], fs = Mi.fields(Sc.build(x.s, {day: 200, port: null}), x.s), f = fs.find(y => y.id == h.id);
	ok('17. it is a field of the system like any hotspot, named by its mineral (play.js shows it to a ship with a prospecting array)', !!f && f.hotspot.good == h.good && f.name == h.good + ' hotspot · ' + x.b.name + ' rings' && new Set(fs.map(y => y.id)).size == fs.length, f && f.name);
}
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
