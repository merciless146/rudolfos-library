/* Rifthelm: what holds in a system of the Rift with a Wasteland world (docs/plan-rifthelm-ultra-worlds.md, Part 9 items 3,
   4, 7 and 8, and Part 1 item 6's raids): twice the Precursor sites; the Riftborn's raids on a colony three times as
   often there, and twice as often on a colony on a living world of the Rift; exploration data at 150%; a colony's people
   at half pace. Nothing changes in a system without one.
     node tests/rifthelm_wasteland_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const G = req('galaxy.js'), St = req('sites.js'), Rd = req('raids.js'), X = req('explore.js'), Co = req('colonies.js'), F = req('factions.js'), Ld = req('landing.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + d : '')) } };
/* the same with the Wasteland rule off (the galaxy asked says no): what a system had before */
const wasteland = G.wasteland, plain = f => { G.wasteland = () => false; try { return f() } finally { G.wasteland = wasteland } };
const strip = l => JSON.stringify(l.map(x => Object.assign({}, x, {waste: false})));

/* ---- Precursor sites (item 3) ---- */
{
	const S = G.sampleGalaxy(60000, 311).map(G.riftOf), waste = S.filter(s => G.wasteland(s)), rest = S.filter(s => !G.wasteland(s)).slice(0, 6000);
	const pre = l => l.filter(x => x.kind == 'precursor'), withPre = waste.map(s => ({s, now: St.sitesAt(s, 3, {}), was: plain(() => St.sitesAt(s, 3, {}))})).filter(x => pre(x.was).length);
	const firsts = withPre.reduce((t, x) => t + pre(x.was).length, 0), nows = withPre.reduce((t, x) => t + pre(x.now).length, 0);
	ok('1. a system with a Wasteland world has twice the Precursor sites: a second beside each', withPre.length >= 20 && withPre.every(x => pre(x.was).length == 1) && nows >= firsts * 2 - 1 && withPre.filter(x => pre(x.now).length == 2).length >= withPre.length - 1 && St.SITES.wasteland == 2, withPre.length + ' systems, ' + firsts + ' sites before, ' + nows + ' now');
	ok('2. no other site there has moved: every site it had is where it was, the second added after them', withPre.every(x => strip(x.now.slice(0, x.was.length)) == strip(x.was) && x.now.slice(x.was.length).every(y => y.second == 2)) && waste.slice(0, 800).every(s => { const a = St.sitesAt(s, 3, {}), b = plain(() => St.sitesAt(s, 3, {})); return pre(b).length || strip(a) == strip(b) }));
	const two = withPre.filter(x => pre(x.now).length == 2).map(x => ({s: x.s, a: pre(x.now)[0], b: pre(x.now)[1]}));
	const lands = s => G.system(s).planets.flatMap(p => [p, ...(p.moons || [])]).filter(p => Ld.landable(p).ok);
	ok('3. the second stands on another body that can be landed on where the system has one, else elsewhere on the same world; with an id and a seed of its own', two.every(t => t.b.id != t.a.id && t.b.seed != t.a.seed && lands(t.s).some(p => p.name == t.b.world) && ((t.b.world != t.a.world) == (lands(t.s).length > 1)) && (t.b.world != t.a.world || Math.acos(Math.max(-1, Math.min(1, t.a.dir[0] * t.b.dir[0] + t.a.dir[1] * t.b.dir[1] + t.a.dir[2] * t.b.dir[2]))) > 0.001))
		&& two.some(t => t.b.world != t.a.world), two.filter(t => t.b.world != t.a.world).length + ' of ' + two.length + ' on another body');
	const lay = two.slice(0, 12).map(t => ({t, Lo: St.layout(t.b)}));
	ok('4. it is a Precursor site like the first: laid out by the same rules, guarded, its vault sealed with a cache of its own', lay.every(({t, Lo}) => Lo.kind == 'precursor' && St.check(Lo).length == 0 && Lo.structs.length >= 4 && St.guardians(t.b).length >= 1 && St.sealed(t.b, Lo, 0).sealed && St.vaultCache(t.b).good == 'Precursor Relics' && St.vaultCache(t.b).lodestone) && lay.some(({t}) => St.vaultCache(t.b).preBp != St.vaultCache(t.a).preBp), lay.map(({Lo}) => St.check(Lo).length).join());
	ok('5. the same sites each time', withPre.slice(0, 10).every(x => JSON.stringify(St.sitesAt(x.s, 3, {})) == JSON.stringify(x.now)));
	ok('6. a system of the Rift without a Wasteland world has what it had (one Precursor site at most), and so has the normal galaxy', rest.every(s => { const a = St.sitesAt(s, 3, {}); return pre(a).length <= 1 && !a.some(y => y.second || y.waste) }) && rest.filter(s => pre(St.sitesAt(s, 3, {})).length).length > 30
		&& G.sampleGalaxy(3000, 311).every(s => !St.sitesAt(s, 3, {}).some(y => y.second || y.waste || y.kind == 'precursor')));
	/* its data pays half again (item 7) */
	const t = two[0], full = 0x7f | St.BITS.VAULT;
	ok('7. a site\'s data in a Wasteland system is worth half again as much', t.a.waste === true && Math.abs(St.dataWorth(t.a, full) / St.dataWorth(Object.assign({}, t.a, {waste: false}), full) - 1.5) < 1e-9 && St.SURVEY.waste == 1.5);
}
/* ---- real stars of the Rift near the great powers' other selves: with a Wasteland world, with a living world only, with neither ---- */
const near = []; for (const m of F.majors().slice(0, 6)) { const at = G.toRift([m.star.x, m.star.y, m.star.z]); near.push(...G.inRealm('rift', () => G.starsNear(at[0], at[1], at[2], 9)).filter(s => !s.heart && s.kind == 'star')) }
const sysOf = s => G.system(s).planets, wst = near.find(s => G.wasteland(s) && sysOf(s).some(p => !p.gas && p.type != 'Wasteland')), liv = near.find(s => !G.wasteland(s) && sysOf(s).some(p => p.alive) && sysOf(s).some(p => !p.gas && !p.alive)), non = near.find(s => !G.wasteland(s) && !sysOf(s).some(p => p.alive) && sysOf(s).some(p => !p.gas));
/* ---- raids (Part 1 item 6, Part 9 item 4) ---- */
{
	const port = (w, o) => Object.assign({id: 'surface:' + w.name + ':colony', colony: true, kind: 'settlement', world: w.name}, o);
	const lw = sysOf(liv).find(p => p.alive), lo = sysOf(liv).find(p => !p.gas && !p.alive), ww = sysOf(wst).find(p => p.type == 'Wasteland'), wo = sysOf(wst).find(p => !p.gas && p.type != 'Wasteland'), nw = sysOf(non).find(p => !p.gas);
	const home = F.majors()[0].star, hw = G.system(home).planets.find(p => p.alive) || G.system(home).planets[0];
	ok('8. how much oftener: a colony on a living world of the Rift twice, any colony in a Wasteland system three times, another colony of the Rift and any colony of the normal galaxy as before', !!(wst && liv && non) && Rd.riftRate(liv, port(lw)) == 2 && Rd.riftRate(liv, port(lo)) == 1 && Rd.riftRate(wst, port(ww)) == 3 && Rd.riftRate(wst, port(wo)) == 3 && Rd.riftRate(non, port(nw)) == 1
		&& Rd.riftRate(home, port(hw)) == 1 && Rd.RAID.rift.living == 2 && Rd.RAID.rift.wasteland == 3, [wst && wst.id, liv && liv.id, non && non.id].join(' '));
	ok('9. only a colony\'s port: another surface port there is raided as before; and the rate is the same asked by the star, by its id, or by a port that names its world only in its id (as Flashpoint\'s does)', Rd.riftRate(wst, Object.assign(port(ww), {colony: false})) == 1 && Rd.riftRate(wst.id, port(ww)) == 3 && Rd.riftRate(liv.id, {id: 'surface:' + lw.name + ':colony', colony: true, kind: 'settlement'}) == 2 && Rd.riftRate(liv.id, {id: 'surface:' + lo.name + ':colony', colony: true, kind: 'settlement'}) == 1);
	const o = sec => Rd.odds({colony: true}, {security: sec});
	ok('10. the odds: a colony\'s by its security, times the rate, never over 1', [0, 0.35, 0.8, 1].every(sec => Math.abs(Rd.odds({colony: true}, {security: sec, rift: 2}) - 2 * o(sec)) < 1e-12 && Math.abs(Rd.odds({colony: true}, {security: sec, rift: 3}) - 3 * o(sec)) < 1e-12 && Rd.odds({colony: true}, {security: sec, rift: 1}) == o(sec)) && Rd.odds({colony: true}, {security: 0, rift: 3}) <= 1 && Rd.odds({kind: 'base'}, {rift: 3}) == Rd.RAID.odds.base);
	const days = (s, q, ctx) => { let n = 0; for (let d = 0; d < 6000; d++) if (Rd.under(s.id, q, d, ctx)) n++; return n };
	const base = days(non, port(nw), {security: 0.5}), l2 = days(liv, port(lw), {security: 0.5}), l1 = days(liv, port(lo), {security: 0.5}), w3 = days(wst, port(ww), {security: 0.5}), w3o = days(wst, port(wo), {security: 0.5});
	ok('11. over 6,000 days at the same security: twice the raid days on a living world, three times in a Wasteland system', Math.abs(base / 6000 - 0.15) < 0.02 && Math.abs(l1 / 6000 - 0.15) < 0.02 && Math.abs(l2 / 6000 - 0.3) < 0.025 && Math.abs(w3 / 6000 - 0.45) < 0.03 && Math.abs(w3o / 6000 - 0.45) < 0.03, [base, l1, l2, w3, w3o].join(' '));
	const same = [...Array(400).keys()].every(d => Rd.under(wst.id, port(ww), d, {security: 0.5}) == Rd.under(wst.id, {id: 'surface:' + ww.name + ':colony', colony: true, kind: 'settlement'}, d, {security: 0.5}) && Rd.under(wst.id, port(ww), d, {security: 0.5}) == (G.rng(G.hashStr('raid:' + wst.id + ':' + port(ww).id + ':' + d))() < 0.45));
	ok('12. both games roll the same day: Rifthelm\'s port and Flashpoint\'s give the same answer, the day\'s roll against three times the odds', same);
	ok('13. a day that was a raid day before is one still (the same roll, against greater odds)', [...Array(2000).keys()].every(d => !Rd.under(wst.id, port(ww), d, {security: 0.5, rift: 1}) || Rd.under(wst.id, port(ww), d, {security: 0.5})));
}
/* ---- exploration data (item 7) ---- */
{
	const pw = sysOf(wst), pn = sysOf(non).concat(sysOf(liv)), all = l => l.flatMap(p => [p, ...(p.moons || [])]);
	ok('14. every world and moon of a Wasteland system knows it, and none of another system', all(pw).every(p => p.wastes === true) && all(pn).every(p => !p.wastes) && G.sampleGalaxy(2000, 5).every(s => all(G.system(s).planets).every(p => !p.wastes)));
	ok('15. its worlds\' survey data pays 150%, and their landing data', all(pw).every(p => Math.abs(X.worth(p) / X.worth(Object.assign({}, p, {wastes: false})) - 1.5) < 1e-9 && Math.abs(X.landWorth(p) / X.landWorth(Object.assign({}, p, {wastes: false})) - 1.5) < 1e-9) && all(pn).every(p => X.worth(p) == X.worth(Object.assign({}, p, {wastes: true})) / 1.5 || Math.abs(X.worth(p) * 1.5 - X.worth(Object.assign({}, p, {wastes: true}))) < 1e-6) && X.EXPLORE.wasteland == 1.5);
	const Pl = {explore: {sys: {[wst.id]: 1, [non.id]: 1, [F.majors()[0].star.id]: 1}, pl: {[wst.id + '|' + pw[0].name]: {}, [non.id + '|' + sysOf(non)[0].name]: {}}, sold: {}, names: {}, land: {[wst.id + '|' + pw[0].name]: {}}, site: {[wst.id + '|site:' + pw[0].name + ':precursor']: {b: 3, k: 'precursor'}, [non.id + '|site:' + sysOf(non)[0].name + ':precursor']: {b: 3, k: 'precursor'}}}};
	const U = X.unsold(Pl), su = (kind, id) => (U.find(x => x.kind == kind && x.key.startsWith(id)) || {}).su;
	ok('16. at the cartographers: its chart 60 SU for another\'s 40, its world\'s survey and landing and its site\'s data half again as much', su('system', wst.id) == 60 && su('system', non.id) == 40 && su('system', F.majors()[0].star.id) == 40 && Math.abs(su('planet', wst.id) - X.worth(pw[0])) < 1e-9 && Math.abs(su('landing', wst.id) - X.worth(pw[0]) / 2) < 1e-9
		&& Math.abs(su('site', wst.id) / su('site', non.id) - 1.5) < 1e-9 && X.wasteK(wst.id) == 1.5 && X.wasteK(non.id) == 1 && X.wasteK('0,0,20/#1') == 1
		&& /, Precursor site · site data$/.test(X.unsold({explore: {sys: {}, pl: {}, sold: {}, names: {}, land: {}, site: {[wst.id + '|site:' + pw[0].name + ':precursor2']: {b: 3, k: 'precursor'}}}})[0].label), JSON.stringify(U.map(x => [x.kind, Math.round(x.su)])));
}
/* ---- a colony's people (item 8) ---- */
{
	const col = s => ({id: s.id, star: {id: s.id, name: s.name, at: [s.x, s.y, s.z]}, port: 'station', stage: 'building', builds: [], pop: 0, opens: 100, last: 100, paid: 1e9});
	const after = (s, d) => { const c = col(s); Co.grow({}, c, 100 + d); return c.pop }, cap = s => Co.popCap ? Co.popCap(col(s), s) : null;
	const w30 = after(wst, 30), w60 = after(wst, 60), n30 = after(non, 30), p30 = plain(() => after(wst, 30));
	ok('17. a colony in a Wasteland system gains people at half pace: in 60 days what another gains in 30 (the same cap)', w30 > 0 && Math.abs(w60 - p30) <= 1 && w30 < p30 * 0.6 && Co.COL.wastelandPace == 0.5, [w30, w60, p30].join(' '));
	const stepped = (() => { const c = col(wst); for (let d = 1; d <= 60; d++) Co.grow({}, c, 100 + d); return c.pop })();
	ok('18. day by day or all at once, the same; a colony elsewhere in the Rift grows as before', Math.abs(stepped - w60) <= 60 && n30 == plain(() => after(non, 30)) && n30 > 0, stepped + ' ' + w60 + ' ' + n30);
}
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
