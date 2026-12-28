/* Rifthelm: ship graveyards (apps/rudolf-rifthelm/www/canisters.js; docs/plan-rifthelm-materials.md, Part 2, item 5): in a
   system the fighting has just left, in both galaxies, for up to 14 game days, thinning as they are picked over; what
   the fleets carried, the Rift's own goods in the Rift, and plutonium: the rarest find in normal space, a little
   commoner in the Rift; in node.
     node tests/rifthelm_graveyards_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const C = require(path.join(DIR, 'canisters.js')), F = require(path.join(DIR, 'factions.js')), G = require(path.join(DIR, 'galaxy.js')), E = require(path.join(DIR, 'economy.js')), T = require(path.join(DIR, 'travel.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const GR = C.GRAVE, SD = F.SEASON_DAYS;
	/* the war's own record: every key system of every front whose fighting stopped as a season began, seasons 1 to 20 */
	const ends = [], still = [], quiet = [];
	for (const w of F.wars()) for (let S = 1; S <= 20; S++) {
		const a = F.warState(w, S * SD - 1).systems, b = F.warState(w, S * SD).systems;
		for (let i = 0; i < a.length; i++) { const x = {w, S, day: S * SD, i, star: w.systems[i].star}; if (a[i].fighting && !b[i].fighting) ends.push(x); else if (b[i].fighting) still.push(x); else if (!a[i].fighting && S > 1 && !F.warState(w, (S - 1) * SD - 1).systems[i].fighting) quiet.push(x) }
	}
	const own = x => { const h = F.contestedHolder([x.star.x, x.star.y, x.star.z], x.day); return h.contested && h.key == x.w.systems[x.i].id };
	const E0 = ends.filter(own), X = E0[0];
	ok('1. the wars\' record has systems whose fighting stops, season by season, and far more that are fought over or quiet', E0.length >= 20 && still.length > E0.length && quiet.length > 0, {ends: ends.length, own: E0.length, still: still.length, quiet: quiet.length});

	/* when */
	const e0 = C.warEnded(X.star, X.day + 0.5);
	ok('2. a graveyard appears when a system\'s war ends: none the day before, there from the first day without fighting', C.warEnded(X.star, X.day - 0.5) === null && C.graveyards(X.star, X.day - 0.5).length == 0 && e0 && e0.day == X.day && e0.war == X.w.id && e0.sides.includes(X.w.a) && e0.sides.includes(X.w.b) && C.graveyards(X.star, X.day).length >= 1, e0);
	ok('3. and is gone 14 days later: there on every day up to the fourteenth, gone from then on', GR.days == 14 && [0, 1, 5, 9, 13, 13.99].every(d => C.graveyards(X.star, X.day + d).length >= 1) && [14, 14.5, 20, 29].every(d => C.graveyards(X.star, X.day + d).length == 0) && C.warEnded(X.star, X.day + 14) === null);
	ok('4. every system whose fighting stopped has them, for the same 14 days', E0.every(x => C.graveyards(x.star, x.day + 0.2).length >= 1 && C.graveyards(x.star, x.day + 13.9).length >= 1 && !C.graveyards(x.star, x.day + 14).length && !C.graveyards(x.star, x.day - 1).length));
	ok('5. none where the fighting goes on, none where it has long been quiet, none in a power\'s own space or in unclaimed space', still.filter(own).slice(0, 60).every(x => !C.graveyards(x.star, x.day + 3).length) && quiet.filter(own).slice(0, 60).every(x => !C.graveyards(x.star, x.day + 3).length)
		&& F.majors().every(m => !C.graveyards(m.star, 123).length && C.warEnded(m.star, 123) === null) && G.sampleGalaxy(300, 3).filter(s => s.kind == 'star' && !F.claimAt([s.x, s.y, s.z]).contested).every(s => !C.graveyards(s, 123).length));
	/* the systems round a front's key system are fought over with it: one of them has graveyards on the same days */
	{ const near = G.starsNear(X.star.x, X.star.y, X.star.z, 1.5).filter(s => s.kind == 'star' && s.id != X.star.id).filter(s => { const h = F.contestedHolder([s.x, s.y, s.z], X.day); return h.contested && h.key == X.w.systems[X.i].id });
		ok('6. the systems of the same part of the front come out of the war with it', near.length == 0 || near.slice(0, 10).every(s => { const e = C.warEnded(s, X.day + 2); return e && e.day == X.day && (G.system(s).planets.length == 0) == (C.graveyards(s, X.day + 2).length == 0) }), {near: near.length}) }

	/* what */
	const all = E0.map(x => ({x, g: C.graveyards(x.star, x.day)})), fields = all.flatMap(a => a.g), wrecks = fields.flatMap(f => f.wrecks);
	ok('7. one to three graveyards, each a field of three to five wrecks of the two sides that fought, over one of the system\'s worlds', all.every(a => a.g.length >= 1 && a.g.length <= 3 && a.g.every(f => f.wrecks.length >= 3 && f.wrecks.length <= 5 && G.system(a.x.star).planets.some(p => p.name == f.world) && f.wrecks.every(w => w.power == a.x.w.a || w.power == a.x.w.b)))
		&& [1, 2, 3].every(n => all.some(a => a.g.length == n)) && new Set(wrecks.map(w => w.id)).size == wrecks.length && wrecks.some(w => w.power == X.w.a) , {fields: fields.length, wrecks: wrecks.length});
	ok('8. the same for every pilot: asked twice, the same graveyards, wrecks and cargo', JSON.stringify(C.graveyards(X.star, X.day + 3.3)) == JSON.stringify(C.graveyards(X.star, X.day + 3.3)) && [0, 1, 2, 3].every(k => C.graveGood(wrecks[0], k, false) == C.graveGood(wrecks[0], k, false)));
	ok('9. a wreck holds 6 to 20 tonnes as the fighting ends, the first of a field (a larger ship) more', wrecks.every(w => w.tons >= 6 && w.tons <= 32 && (w.big || w.tons <= 20)) && fields.every(f => f.wrecks[0].big && f.wrecks.slice(1).every(w => !w.big)));
	/* thinning */
	{ const g = d => C.graveyards(X.star, X.day + d), tons = d => g(d).flatMap(f => f.wrecks).reduce((t, w) => t + C.graveLeft(w, d, 0), 0), n = d => g(d).flatMap(f => f.wrecks).length, days = [0, 2, 4, 6, 8, 10, 12, 13.9];
		ok('10. thinning as they are picked over: what the wrecks hold falls day by day, wrecks picked clean are gone, and one lasts to the fourteenth day', days.every((d, i) => !i || tons(d) < tons(days[i - 1])) && n(13.9) >= 1 && n(13.9) < n(0) && tons(0) == g(0).flatMap(f => f.wrecks).reduce((t, w) => t + w.tons, 0) && tons(13.9) <= 2, days.map(d => n(d) + ':' + tons(d)));
		const w = wrecks.find(w => w.tons >= 12);
		ok('11. what a pilot takes is gone from the wreck too, and never below nothing', C.graveLeft(w, 0, 0) == w.tons && C.graveLeft(w, 0, 5) == w.tons - 5 && C.graveLeft(w, w.life / 2, 0) == w.tons - Math.floor(w.tons / 2) && C.graveLeft(w, w.life / 2, w.tons) == 0 && C.graveLeft(w, w.life, 0) == 0) }

	/* the cargo, in normal space */
	const count = (rift, n) => { const c = {}; let k = 0; for (const w of wrecks) for (let i = 0; i < n; i++) { const g = C.graveGood(w, i, rift); c[g] = (c[g] || 0) + 1; k++ } return {c, k} };
	const nn = count(false, 400), share = (o, g) => (o.c[g] || 0) / o.k;
	ok('12. normal space: the canisters hold what the fleets carried: munitions, fuel, machinery, electronics and metals, and plutonium', Object.keys(nn.c).sort().join() == ['Aluminum', 'Electronics', 'Fuel', 'Iron', 'Machinery', 'Munitions', 'Plutonium', 'Titanium'].join() && Object.keys(nn.c).every(g => E.GOODS[g]), nn.c);
	ok('13. plutonium is the rarest thing found there: about one canister in forty', nn.k > 50000 && Math.abs(share(nn, 'Plutonium') - 1 / 40) < 0.004 && Object.keys(nn.c).every(g => g == 'Plutonium' || nn.c[g] > 2 * nn.c.Plutonium), {pu: share(nn, 'Plutonium'), c: nn.c});
	/* the Rift */
	const rr = count(true, 400);
	ok('14. the Rift: the same, with some canisters of the Rift\'s own goods (Nullite, Voidglass, Aetherium), never the Precursors\' relics', ['Nullite', 'Voidglass', 'Aetherium'].every(g => rr.c[g] > 0) && !rr.c['Precursor Relics'] && ['Munitions', 'Fuel', 'Machinery', 'Electronics'].every(g => rr.c[g] > 0) && !['Nullite', 'Voidglass', 'Aetherium'].some(g => nn.c[g])
		&& Math.abs(share(rr, 'Nullite') + share(rr, 'Voidglass') + share(rr, 'Aetherium') - GR.rift * (1 - GR.puRift)) < 0.01, rr.c);
	ok('15. and plutonium a little oftener: about one canister in thirty', Math.abs(share(rr, 'Plutonium') - 1 / 30) < 0.004 && share(rr, 'Plutonium') > share(nn, 'Plutonium') * 1.15 && share(rr, 'Plutonium') < share(nn, 'Plutonium') * 1.6, {rift: share(rr, 'Plutonium'), normal: share(nn, 'Plutonium')});
	/* the Rift's stars: by their other selves */
	{ const kept = E0.filter(x => G.inRift(x.star)), x = kept[0], rs = x && G.riftOf(x.star), g = rs ? C.graveyards(rs, x.day + 1) : [], back = rs && C.warPoint(rs);
		ok('16. in both galaxies: the Rift\'s self of a system whose war ended has graveyards on the same days, over its own worlds', kept.length >= 3 && rs.rift && Math.hypot(back[0] - x.star.x, back[1] - x.star.y, back[2] - x.star.z) < 1e-6 && g.length >= 1 && g.every(f => f.rift && f.ended == x.day && G.system(rs).planets.some(p => p.name == f.world))
			&& !C.graveyards(rs, x.day - 1).length && !C.graveyards(rs, x.day + 14).length && kept.every(y => C.graveyards(G.riftOf(y.star), y.day + 1).length >= 1 || !G.system(G.riftOf(y.star)).planets.length), {kept: kept.length, g: g.length});
		ok('17. none at the Maw or the Rift\'s heart, and none in a Rift star whose other self is at peace', C.warPoint(G.HEART) === null && !C.graveyards(G.HEART, 123).length && !C.graveyards(G.RIFT_HEART, 123).length && F.majors().slice(0, 6).every(m => !C.graveyards(G.riftOf(m.star), 123).some(f => !f.standing))) }

	/* the players' own war effort ends a system's fighting too, the day it is made */
	{ const s = still.filter(own).find(x => { const st = F.warState(x.w, x.day + 10).systems[x.i]; return st.fighting && F.warState(x.w, x.day + 20).systems[x.i].fighting }), st = s && F.warState(s.w, s.day + 10).systems[s.i];
		let ev = null, got = null;
		if (s) for (const side of [s.w.a, s.w.b]) for (const effort of [40, 80, 160, 320]) { if (got) break; ev = [{war: s.w.id, system: s.w.systems[s.i].id, side, effort, day: s.day + 10}]; if (!F.warState(s.w, s.day + 10.5, ev).systems[s.i].fighting) got = C.warEnded(s.star, s.day + 11, ev) }
		ok('18. from the war\'s own record, the pilots\' effort included: a system that pilots win outright has its graveyards from that day', s && got && got.day == s.day + 10 && C.graveyards(s.star, s.day + 11, ev).length >= 1 && !C.graveyards(s.star, s.day + 11).length && !C.graveyards(s.star, s.day + 9.5, ev).length, {s: !!s, got}) }
	ok('19. a graveyard\'s wreck never spills plutonium as an ordinary wreck: only the graveyards give it', (() => { let a = 5; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2000; i++) if (C.wreck('trader', {cargo: 80}, r).includes('Plutonium') || C.wreck('navy', {cargo: 8}, r).includes('Plutonium')) return false; return true })());
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
