/* Rifthelm, the Core plan's M6.1 (docs/plan-rifthelm-core.md, "Polish for the Core and the Maw"), in node:
   the Maw's numbers and the bent rays (maw.js), and the Core as a place (core.js): chart packs and misjumps, rich veins,
   crowded light, heat, the sky.
     node tests/rifthelm_core_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const G = require(path.join(DIR, 'galaxy.js')), F = require(path.join(DIR, 'factions.js')), Mw = require(path.join(DIR, 'maw.js')), Kc = require(path.join(DIR, 'core.js'));
const T = require(path.join(DIR, 'travel.js')), Rg = require(path.join(DIR, 'rings.js')), Mi = require(path.join(DIR, 'mining.js')), Sc = require(path.join(DIR, 'scene.js')), Sv = require(path.join(DIR, 'save.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const near = (a, b, e) => Math.abs(a - b) <= e;
try {
	/* ---- the Maw's numbers ---- */
	const M = Mw.MAW;
	ok('1. the shadow from afar is 2.6 radii wide (sqrt(27) / 2); from the safety\'s three radii it fills 45 degrees each way', near(M.shadow, 2.598, 0.001) && near(Mw.shadowSin(1e6) * 1e6, 2.598, 0.001) && near(Math.asin(Mw.shadowSin(3)) * 180 / Math.PI, 45, 0.01), [M.shadow, Mw.shadowSin(3)]);
	ok('2. the disc begins at three radii, where gas goes round at half the speed of light; a clock held there runs at 0.82', M.isco == 3 && near(Mw.orbitSpeed(3), 0.5, 1e-9) && near(Mw.clockRate(3), 0.816, 0.001));
	ok('3. the side of the disc turning towards the viewer is brighter, the side turning away dimmer', Mw.doppler(0.5, 1) > 1.7 && Mw.doppler(0.5, -1) < 0.6 && near(Mw.doppler(0.5, 0), Math.sqrt(0.75), 1e-9));
	/* a ray from far off, passing b radii from the hole */
	const ray = (b, ro) => { const th = Math.asin(b / ro); return Mw.trace([-ro, 0, 0], [Math.cos(th), Math.sin(th), 0], [0, 0, 1]) }, bend = (b, ro) => { const t = ray(b, ro), th = Math.asin(b / ro); return Math.acos(Math.min(1, t.dir[0] * Math.cos(th) + t.dir[1] * Math.sin(th))) };
	ok('4. a ray aimed inside 2.6 radii is swallowed, one outside it comes round: the shadow\'s edge within 2%', ray(2.54, 1000).captured && ray(2.4, 1e5).captured && !ray(2.66, 1000).captured && !ray(2.66, 1e5).captured);
	ok('5. the bend of a passing ray: 2 / b far out, more close in (within 3% of the true 0.590, 0.236, 0.108 at 5, 10 and 20 radii)', near(bend(5, 1000), 0.5904, 0.018) && near(bend(10, 1000), 0.2361, 0.007) && near(bend(20, 1000), 0.1081, 0.003) && near(bend(400, 1e5), 2 / 400, 1e-4), [bend(5, 1000), bend(10, 1000), bend(20, 1000), bend(400, 1e5)]);
	{ let worst = 0; for (let b = 150; b < 260; b += 2) worst = Math.max(worst, Math.abs(bend(b + 2, 5000) - bend(b, 5000))); ok('6. no seam where the stepped rays meet the summed ones (200 radii): the bend changes smoothly across it', worst < 4e-4, worst) }
	{ const edge = r => { for (let deg = 0.1; deg < 90; deg += 0.1) { const a = deg * Math.PI / 180; if (!Mw.trace([-r, 0, 0], [Math.cos(a), Math.sin(a), 0], null).captured) return deg } return 90 };
		ok('7. a viewer close in sees the shadow the right size: 45 degrees at three radii, 27.7 at five, 14.3 at ten (within a degree)', near(edge(3), 45, 1) && near(edge(5), 27.69, 1) && near(edge(10), 14.27, 1), [edge(3), edge(5), edge(10)]) }
	{ const t = Mw.trace([-40, 0, 6], Mw.trace ? (() => { const d = [40, 0.0, -6 + 4.2], l = Math.hypot(...d); return d.map(v => v / l) })() : null, [0, 0, 1]);
		ok('8. a ray passing over the hole meets the far side of the disc, bent down onto it (the disc seen arched over the top)', !t.captured && t.crossings.length >= 1 && t.crossings.some(c => Math.hypot(...c.p) >= 3 && c.p[0] > 0), t.crossings.map(c => c.p.map(v => +v.toFixed(1)))) }
	{ const s = Mw.seen({pos: [0, 0, 0], rs: 1e6}, [4e7, 0, 0], 70, 720), far = Mw.seen({pos: [0, 0, 0], rs: 1e6}, [4e9, 0, 0], 70, 720);
		ok('9. what a frame shows: its size in pixels; under a pixel and a half it is left to its far-off glow, which fades as it grows', s.draw && near(s.px, 33, 1) && s.far == 0 && !far.draw && far.far == 1 && near(Mw.seen({pos: [0, 0, 0], rs: 1e6}, [3e8, 0, 0], 70, 720).px, 4.45, 0.2), [s.px, far.px]) }

	/* ---- the Core ---- */
	const heart = G.HEART, coreStars = G.starsNear(0.8, 0.3, 0.2, 0.3).filter(s => !s.heart), out = F.majors()[0].star, glow = G.starsNear(6, 2, 1, 0.5)[0];
	ok('10. the Core: inside 2.4 pc of the centre, this side of the Maw; the Glow round it', coreStars.length > 100 && coreStars.every(Kc.inCore) && Kc.inCore(heart) && !Kc.inCore(G.RIFT_HEART) && !Kc.inCore(out) && !Kc.inCore(glow) && Kc.inGlow(glow) && !Kc.inGlow(coreStars[0]));
	/* chart packs */
	const packs = Kc.packs(), s0 = coreStars[5], me = {};
	ok('11. chart packs: a lattice of points over the Core, every Core star within half a parsec of one', packs.length > 100 && packs.length < 600 && coreStars.every(s => { const c = Kc.packAt(Kc.packNear([s.x, s.y, s.z])); return packs.includes(Kc.packNear([s.x, s.y, s.z])) && Math.hypot(s.x - c[0], s.y - c[1], s.z - c[2]) <= 0.5 + 1e-9 }), packs.length);
	const id0 = Kc.packNear([s0.x, s0.y, s0.z]), mj0 = T.misjumpChance(s0);
	ok('12. uncharted, a Core jump misjumps often', !Kc.charted(me, s0) && Kc.misjumpK(me, s0) == 1 && mj0 > 0.15, mj0);
	const b0 = Kc.buy(me, id0, 212.7);
	ok('13. a pack bought is kept in the explorer\'s record with its day; it can\'t be bought twice, nor one that isn\'t there', b0.ok && me.explore.charts[id0] === 212 && !Kc.buy(me, id0, 213).ok && !Kc.buy(me, 'cp:99:0:0', 213).ok && !Kc.buy(me, 'x', 213).ok && typeof b0.name == 'string' && b0.name.length > 3, b0);
	ok('14. a charted system misjumps a quarter as often (travel.js), and the same jump lands where it would have or on the target', Kc.charted(me, s0) && near(T.misjumpChance(s0, Kc.misjumpK(me, s0)), mj0 * 0.25, 1e-12)
		&& T.arrival(s0, mj0 * 0.5).misjump && !T.arrival(s0, mj0 * 0.5, Kc.misjumpK(me, s0)).misjump && T.arrival(s0, mj0 * 0.2, 0.25).misjump);
	{ const c = Kc.packAt(id0), inR = coreStars.filter(s => Math.hypot(s.x - c[0], s.y - c[1], s.z - c[2]) <= 0.5), farS = G.starsNear(-1.2, -0.6, 0.4, 0.2).filter(s => !s.heart);
		ok('15. it charts the Core\'s systems within half a parsec of its point and no others; never the Maw, never the Rift', inR.length > 20 && inR.every(s => Kc.charted(me, s)) && farS.length > 5 && farS.every(s => !Kc.charted(me, s)) && !Kc.charted(me, heart) && !Kc.charted(me, out) && !Kc.charted(me, G.inRealm('rift', () => G.starsNear(0.5, 0.2, 0.1, 0.4))[0]), [inR.length, farS.length]) }
	/* who sells */
	const port = {cls: 'trefoil'}, of1 = Kc.offers({}, glow, port, 200), of2 = Kc.offers({}, glow, port, 205), of3 = Kc.offers({}, glow, port, 200 + (F.SEASON_DAYS || 30));
	ok('16. sold by ports in the Glow only: six packs a season, the same all season, others the next', Kc.sells(glow, port) && !Kc.sells(glow, null) && !Kc.sells(out, port) && !Kc.sells(s0, port) && of1.length == 6 && new Set(of1.map(o => o.id)).size == 6 && JSON.stringify(of1) == JSON.stringify(of2) && JSON.stringify(of1) != JSON.stringify(of3) && of1.every(o => packs.includes(o.id) && !o.owned) && !Kc.offers({}, out, port, 200).length);
	{ const o = Kc.offers(me, glow, port, 200, s0); ok('17. with a route plotted into the Core, the pack round its end is offered first (here held already)', o.length == 7 && o[0].id == id0 && o[0].target && o[0].owned && o.slice(1).every(x => !x.target)) }
	ok('18. 5,000 SU a pack; a chart leaves a quarter of the chance', Kc.CORE.pack.price == 5000 && Kc.CORE.pack.cut == 0.25 && Kc.CORE.pack.pc == 0.5);
	/* the save */
	{ const e = Sv.cleanExplore({sys: {}, pl: {}, sold: {}, names: {}, charts: {[id0]: 212, 'cp:1:2': 3, bad: 1, 'cp:1:2:3': 'x'}});
		ok('19. the save keeps the packs held, and drops what is not one', e && JSON.stringify(e.charts) == JSON.stringify({[id0]: 212}), e && e.charts) }
	/* rich veins (the hotspots of lithium and sodium a ring may have besides are rifthelm_lodes_t.js's: left out here) */
	const ringsOf = stars => { const o = []; for (const s of stars) { const sc = Sc.build(s, {day: 200}); for (const b of sc.bodies) if (b.ring) o.push({s, b, ring: Rg.ringOf(Object.assign({}, b, {ringRes: null}), s)}) } return o };
	const cr = ringsOf(coreStars.slice(0, 260)), outS = G.starsNear(out.x, out.y, out.z, 6).filter(s => s.kind == 'star').slice(0, 200), or = ringsOf(outS);
	const share = L => L.filter(x => x.ring.hotspots.length).length / L.length, veins = cr.filter(x => x.ring.hotspots.some(h => h.vein));
	ok('20. rich veins: about half the Core\'s rings have a hotspot (a third elsewhere)', cr.length > 60 && or.length > 40 && share(cr) > 0.4 && share(cr) < 0.62 && share(or) > 0.22 && share(or) < 0.48 && veins.length > 5, [cr.length, share(cr), or.length, share(or), veins.length]);
	ok('21. no hotspot of before moves: a ring that had one keeps exactly it; the new ones are single, in a band, on their own seed, the same every visit', cr.every(x => { const old = Rg.hotspots(x.ring); return old.length ? JSON.stringify(old) == JSON.stringify(x.ring.hotspots) : x.ring.hotspots.length <= 1 })
		&& veins.every(x => { const h = x.ring.hotspots[0], B = x.ring.bands[h.band]; return !B.gap && h.id == x.ring.id + ':vein0' && h.radius == Rg.RING.hotR && JSON.stringify(Rg.ringOf(x.b, x.s).hotspots.filter(h => !h.lode)) == JSON.stringify(x.ring.hotspots) })
		&& or.every(x => !x.ring.hotspots.some(h => h.vein)));
	{ const fieldsOf = stars => stars.map(s => Mi.fields(Sc.build(s, {day: 200}), s)), cf = fieldsOf(coreStars.slice(0, 200)), of = fieldsOf(outS.slice(0, 120));
		const belts = L => L.flatMap(fs => fs.filter(f => f.belt && f.id == f.belt)), vein = L => L.flatMap(fs => fs.filter(f => f.vein && f.belt)), cb = belts(cf), cv = vein(cf);
		ok('22. about half the Core\'s belts have one more site, hidden, dense and richer than any other; none elsewhere; the belts\' other sites as before', cb.length > 40 && cv.length / cb.length > 0.35 && cv.length / cb.length < 0.65 && cv.every(f => f.hidden && f.density == 'dense' && f.rich == Kc.CORE.vein.rich && f.rich > 1.35 && f.id == f.belt + ':vein') && !vein(of).length
			&& cf.every(fs => fs.filter(f => f.belt && !f.vein).every(f => !f.vein)) && JSON.stringify(Mi.fields(Sc.build(coreStars[3], {day: 200}), coreStars[3])) == JSON.stringify(Mi.fields(Sc.build(coreStars[3], {day: 200}), coreStars[3])), [cb.length, cv.length]) }
	/* crowded light */
	const withNear = coreStars.filter(s => Kc.near(s).length);
	ok('23. crowded light: neighbours under 0.02 pc, the brightest first, each with its direction; none outside the Core', withNear.length > 20 && withNear.every(s => Kc.near(s).every((x, i, L) => x.d < 0.02 && x.id != s.id && near(Math.hypot(...x.dir), 1, 1e-6) && (!i || L[i - 1].flux >= x.flux))) && !Kc.near(out).length && !Kc.near(heart).length, withNear.length);
	{ const day = 200, ps = coreStars.filter(s => Kc.pass(s, day)), sh = ps.length / coreStars.length, p = ps[0], S = F.seasonOf(day), len = F.SEASON_DAYS || 30;
		ok('24. mid-pass: a tenth of Core systems in a season, the same all season, others the next; its light swells to the season\'s middle', sh > 0.05 && sh < 0.16 && Kc.pass(p, day + 1).id == Kc.pass(p, day).id && coreStars.filter(s => Kc.pass(s, day + len)).map(s => s.id).join() != ps.map(s => s.id).join()
			&& Kc.pass(p, (S + 0.5) * len).k > Kc.pass(p, S * len + 0.5).k && Kc.pass(p, (S + 0.5) * len).k <= 1 && !Kc.pass(out, day) && !Kc.pass(heart, day), sh) }
	/* heat */
	{ const st = {warm: 0}; let h = 0; for (let i = 0; i < 600; i++) h = Kc.heat(Math.max(0, h - 0.12 / 60), 1 / 60, st); const idle = h; let hot = 0.9, cool = 0.9; for (let i = 0; i < 60; i++) { hot = Kc.heat(Math.max(0, hot - 0.12 / 60), 1 / 60, st); cool = Math.max(0, cool - 0.12 / 60) }
		ok('25. heat: the gauge creeps up to a twentieth and stays there; a hot ship cools a little slower; nothing cooks', near(idle, 0.05, 1e-9) && hot > cool && near(hot - cool, 0.0066, 1e-4) && hot < 0.9 && Kc.CORE.heat.rate < 0.12 / 10, [idle, hot, cool]) }
	/* the sky */
	ok('26. the sky: more points and brighter in the Core; on low quality fewer points and a brighter backdrop; none of it outside', Kc.sky(s0, 'high').stars > 7000 && Kc.sky(s0, 'low').stars < 7000 && Kc.sky(s0, 'low').haze > Kc.sky(s0, 'high').haze && Kc.sky(out, 'high') === null && Kc.HAZE.length == 14 && Kc.HAZE.every(d => near(Math.hypot(...d), 1, 1e-9)));
	/* nothing else moves */
	ok('27. outside the Core nothing changes: misjumps as before, no vein, no pass, no heat\'s floor', near(T.misjumpChance(out, Kc.misjumpK(me, out)), T.misjumpChance(out), 0) && Kc.misjumpK(me, glow) == 1 && Kc.beltVein('belt:' + out.id + ':0', out) === null);
} catch (e) { N++; console.log('FAIL (threw) ' + (e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
