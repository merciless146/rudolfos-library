/* ===== Rifthelm: exploration (docs/plan-rifthelm.md, "Exploration", M5).
   - Scanning: arriving in a system, the sensors sweep it (8 s): its star and every planet's type and orbit are
     charted. Flying within 6 radii of a planet with it targeted surveys it (12 s): gravity, temperature, atmosphere,
     resources, Earth similarity, life and ruins.
   - Discovery: the great powers have charted their own space. Elsewhere (unclaimed space, and ruins anywhere but in a
     port's system), the first survey is yours: credited to you, and a living world or a ruin you first surveyed is
     yours to name.
   - Data sells to Universal Cartographics at any port, once: a system chart, and each planet's survey by what it is
     (ruins and living worlds pay the most), 2.5 times for a first discovery. Selling to a power's cartographers
     pleases it a little.
   - Ruins: old defences guard them (sentinels: encounters.js, play.js); surveying a ruin turns up a cache of
     Artefacts that drift up as canisters.
   - Exploration contracts from cartographers: survey a world in a nearby uncharted system, or a ruin rumoured within
     20 pc; due in 20 days.
   - Landings (L1.4): the first landing on each world is recorded, and its data sells for half a survey (2.5 times
     that if nobody had landed there: outside the powers' charted space). A ground scan, landed or within 2 km of the
     ground, marks the deposits of the world's resources within 5 km (deposits()).
   - (0.9.13, docs/plan-rifthelm-carriers.md Part 1) Bodies found, one by one: what the orrery shows. A system with a
     nav beacon (any port at all) is found whole when it is charted, by the beacon's data or the sweep. A wild system
     (no port, so no beacon) is found body by body: the arrival sweep finds the planets, moons and belts within the
     cartographic sensor's reach (C 40 AU, B 80 AU, A the whole system: AU of the system's own model, so 1/12 of that
     in flight), flying within that reach of a body finds it, and a long sweep (30 s, holding still) reaches twice as
     far. A moon is found with its planet, rings with their world. A wild system that gets a port later is found whole
     on the next arrival. Data bought or sold finds nothing.
   The record (P.explore) is plain data, kept in the save: {sys: {starId: day}, pl: {key: {d: day, f: first, s: sold,
   lvl}}, sold: {starId: 1}, names: {key: name}, land: {key: {d, f, s}}, seen: {starId: 1 (all of it) or [names]}}.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const Ca = req('career.js', 'RiftCareer'), G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), R = req('reputation.js', 'RiftReputation');

const EXPLORE = {reach: {C: 40, B: 80, A: Infinity}, longSweep: 30, longK: 2, still: 5, sweep: 8, survey: 12, surveyRadii: 6, first: 2.5, chart: 40, days: 20, ruinSearch: 20, worldSearch: 8, excavation: {base: 3500, pc: 250},
	value: {Gas: 120, Barren: 90, Exotic: 160, Desert: 140, Tundra: 160, Ocean: 450, EarthLike: 700, Forest: 900, Terra: 900, Wasteland: 500}, life: 1500, ruin: 6000,
	/* (the Ultra worlds plan, Part 9 item 7) exploration data from a system with a Wasteland world "will also pay 150%": its
	   chart, its worlds' surveys and landings, and its sites' data */
	wasteland: 1.5};
const keyOf = (starId, planetName) => starId + '|' + planetName;
const at = s => s.at || [s.x, s.y, s.z];
const record = P => { P.explore = P.explore || {sys: {}, pl: {}, sold: {}, names: {}}; P.explore.land = P.explore.land || {}; return P.explore };

/* has a great power already charted this? its own claimed space, and every system with a port; ruins only where a
   port is (out in the quiet systems nobody has looked closely) */
function charted(star, planet, port) {
	if (port) return true;
	if (planet && planet.ruins) return false;
	const c = F.claimAt(at(star));
	return !!(c.owner || c.contested);
}
/* what a planet's survey is worth, in SU (before the first-discovery bonus) */
/* (the Rift's worlds: twice as much; a Precursor ruin three times a ruin's) */
/* (and every world of a system with a Wasteland world half again as much: galaxy.js marks them, wastes) */
function worth(p) { return ((EXPLORE.value[p.type] || 100) * (1 + p.esi) + (p.alive ? EXPLORE.life : 0) + (p.ruins ? EXPLORE.ruin * (p.precursor ? 3 : 1) : 0)) * (p.rift ? 2 : 1) * (p.wastes ? EXPLORE.wasteland : 1) }
/* the same for what is sold by the system and not by a world (its chart, its sites' data): 1.5 in a system with a Wasteland world */
const WASTE = new Map();
function wasteK(id) { if (!String(id).startsWith('R:')) return 1; if (!WASTE.has(id)) { const s = starById(id); WASTE.set(id, s && G.wasteland(s) ? EXPLORE.wasteland : 1) } return WASTE.get(id) }

/* lone surface ports (landing L2.2: surface.js), which no beacon shows: found by a ground scan on their world, or
   from a cartographer's charts. Kept by star and port id, with the day found */
function found(P, starId, portId) { const X = record(P); return !!(X.found && X.found[starId + '|' + portId] != null) }
function find(P, starId, portId, day) { const X = record(P); X.found = X.found || {}; const k = starId + '|' + portId; if (X.found[k] != null) return false; X.found[k] = Math.floor(day); return true }
/* (L4.2) sites on the ground (sites.js): X.site, {star id|site id: {d: day first seen, b: bits (each structure
   surveyed, the vault opened), s: SU of its data already sold, f: a first discovery, k: its kind;
   (L4.4) c: the pits open, u: their undercrofts surveyed}}. A ruin with no
   port in its system is always yours to find first, unless another pilot of this galaxy found it (X.taken.site) */
const siteKey = (starId, siteId) => starId + '|' + siteId;
function siteRec(P, starId, siteId) { const X = record(P); return (X.site && X.site[siteKey(starId, siteId)]) || null }
function siteSeen(P, star, site, port, day) {
	const X = record(P); X.site = X.site || {}; const k = siteKey(star.id, site.id);
	if (X.site[k]) return {new: false, rec: X.site[k]};
	const first = !port && !(X.taken && X.taken.site && X.taken.site[k]);
	X.site[k] = {d: Math.floor(day), b: 0, s: 0, f: first ? 1 : 0, k: site.kind};
	return {new: true, rec: X.site[k], first};
}
/* a bit set on a site's record (a structure surveyed, the vault opened); returns true if it's new */
function siteMark(P, star, site, bit, port, day) {
	const r = siteSeen(P, star, site, port, day).rec;
	if (r.b & bit) return false;
	r.b |= bit; return true;
}
/* the sweep: a system charted. Returns true if it's new to you. (0.9.13) A system with a nav beacon (opts.wild false;
   left out, travel.js says) is found whole; a wild one's bodies are found by reach (see, inReach) */
function chartSystem(P, star, day, opts) {
	const X = record(P), wild = opts && opts.wild != null ? !!opts.wild : wildOf(star, day);
	if (!wild) seeAll(P, star);
	else { X.seen = X.seen || {}; if (!X.seen[star.id]) X.seen[star.id] = [] }
	if (X.sys[star.id] != null) return false;
	X.sys[star.id] = Math.floor(day); return true;
}
const wildOf = (star, day) => { const T = isNode ? require('./travel.js') : root.RiftTravel; return T ? T.wildAt(star, day) : false };

/* ---------- (0.9.13) bodies found: the orrery's data (docs/plan-rifthelm-carriers.md, Part 1) ---------- */
const AU_S = 1.495978707e11 * G.WORLD_SCALE;   /* (an AU of the model, in flight metres: scene.js AU_S) */
const miningMod = () => isNode ? require('./mining.js') : root.RiftMining;
/* everything in a system a pilot can find: [{name, kind: 'planet'|'moon'|'belt', parent (a moon's planet), host
   ('B': a companion's world)}]; the stars themselves are always known */
function bodies(star) {
	const out = [];
	for (const p of G.system(star).planets) {
		out.push({name: p.name, kind: 'planet', host: p.host || null});
		for (const m of p.moons || []) out.push({name: m.name, kind: 'moon', parent: p.name, host: p.host || null});
	}
	const Mi = miningMod(); if (Mi && Mi.beltNames) for (const n of Mi.beltNames(star)) out.push({name: n, kind: 'belt', host: null});
	return out;
}
/* what a pilot has found in a system: 'all', a list of names, or null (never charted, nothing found) */
function seenOf(P, starId) {
	const v = P && P.explore && P.explore.seen && P.explore.seen[starId];
	return v === 1 ? 'all' : Array.isArray(v) ? v : null;
}
const hasSeen = (P, starId, name) => { const v = seenOf(P, starId); return v == 'all' || (!!v && v.includes(name)) };
/* the bodies found, as bodies() gives them (a system never visited: none) */
function found_(P, star) { const v = seenOf(P, star.id); if (!v) return []; const all = bodies(star); return v == 'all' ? all : all.filter(b => v.includes(b.name)) }
function seeAll(P, star) { const X = record(P); X.seen = X.seen || {}; X.seen[star.id] = 1 }
/* bodies found: names (a planet's moons come with it); returns the names new to you. All of them found, the list
   becomes 1 (a small save) */
function see(P, star, names) {
	const X = record(P); X.seen = X.seen || {};
	const cur = X.seen[star.id]; if (cur === 1) return [];
	const all = bodies(star), byName = new Map(all.map(b => [b.name, b])), have = new Set(Array.isArray(cur) ? cur : []), out = [];
	const add = n => { if (byName.has(n) && !have.has(n)) { have.add(n); out.push(n) } };
	for (const n of names || []) { add(n); const b = byName.get(n); if (b && b.kind == 'planet') for (const m of all) if (m.parent == n) add(m.name) }
	X.seen[star.id] = have.size >= all.length ? 1 : [...have];
	return out;
}
/* a sensor's reach in flight metres, by its grade (k: times as far, a long sweep's) */
const reachOf = (grade, k) => (EXPLORE.reach[grade] || EXPLORE.reach.C) * (k || 1) * AU_S;
/* the bodies within reach of a place in a scene (scene.js bodies: planets and moons by position; mining.js fields: a
   belt by its charted site), for a sensor grade: names */
function inReach(scene, fields, at, grade, k) {
	const R = reachOf(grade, k), d = p => Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]), out = [];
	for (const b of scene.bodies) if (b.kind == 'planet' && (R == Infinity || d(b.pos) <= R)) out.push(b.name);
	for (const f of fields || []) if (f.belt && !f.hidden && f.id == f.belt && (R == Infinity || d(f.pos) <= R)) out.push(f.name);
	return out;
}
/* an old save's record (before 0.9.13): every system charted counts as all its bodies found */
function migrateSeen(X) {
	if (!X || X.seen) return X;
	X.seen = {}; for (const id in X.sys || {}) X.seen[id] = 1;
	return X;
}
/* a planet surveyed: returns {new, first, ruins, alive, value} (value in SU, as it will sell) */
function survey(P, star, planet, port, day) {
	const X = record(P), k = keyOf(star.id, planet.name);
	if (X.pl[k]) return {new: false, first: !!X.pl[k].f};
	/* (0.5.5) another pilot in this galaxy surveyed it first (X.taken, from save.js joinGalaxy) */
	const first = !charted(star, planet, port) && !(X.taken && X.taken.pl[k]);
	X.pl[k] = {d: Math.floor(day), f: first ? 1 : 0};
	if (X.sys[star.id] == null) X.sys[star.id] = Math.floor(day);
	see(P, star, [planet.name]);   /* (0.9.13: a world surveyed is a world found) */
	return {new: true, first, ruins: !!planet.ruins, alive: !!planet.alive, value: worth(planet) * (first ? EXPLORE.first : 1)};
}
/* a landing on a world: recorded the first time; returns {new, first, value} */
function landed(P, star, planet, port, day) {
	const X = record(P), k = keyOf(star.id, planet.name);
	if (X.land[k]) return {new: false, first: !!X.land[k].f};
	const first = !charted(star, planet, port) && !(X.taken && X.taken.land[k]);
	X.land[k] = {d: Math.floor(day), f: first ? 1 : 0};
	see(P, star, [planet.name]);
	return {new: true, first, value: landWorth(planet) * (first ? EXPLORE.first : 1)};
}
/* landing data: half a survey */
const landWorth = p => worth(p) / 2;
const landedOn = (P, starId, name) => !!(P.explore && P.explore.land && P.explore.land[keyOf(starId, name)]);
/* the deposits of a world's resources near a place on it (dir: in the world's own axes): seeded on a grid over the
   world (cells about 1.5 km), most with none and a few with one or two, each one of the world's resources. Within r metres of dir.
   (the materials plan, Part 3) lithium and sodium, where the world holds them, have deposits of their own, by draws of
   their own: `lode` of the cells hold one of each, about as many as another resource of the world has. The deposits
   there were are what they were before the two were added to the worlds' lists */
const LODES = ['Lithium', 'Sodium'], LODE_CELLS = 0.04;
function deposits(world, planet, dir, r) {
	const all = (planet && planet.res) || [], res = all.filter(g => !LODES.includes(g)), own = LODES.filter(g => all.includes(g)); if (!all.length) return [];
	const R = world.radius, cell = 1500 / R, out = [], nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l) };
	const span = Math.ceil(r / R / cell) + 1, base = dir.map(v => Math.round(v / cell));
	for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) for (let k = -span; k <= span; k++) {
		const c = [base[0] + i, base[1] + j, base[2] + k], cc = nrm(c.map(v => v * cell));
		/* only the cells along the surface: the one each cube cell's centre is nearest the sphere through */
		if (Math.abs(Math.hypot(...c.map(v => v * cell)) - 1) > cell * 0.5) continue;
		const g = G.rng(hash('dep:' + world.name + ':' + c.join(','))), n = !res.length || g() < 0.91 ? 0 : g() < 0.85 ? 2 : 1;   /* (a handful within 5 km: most cells hold none) */
		for (let q = 0; q < n; q++) {
			const d = nrm(cc.map(v => v + (g() - 0.5) * cell)), dist = Math.acos(Math.max(-1, Math.min(1, d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2]))) * R;
			const kind = res[Math.floor(g() * res.length)], tons = Math.round(200 + g() * 4800);
			if (dist <= r) out.push({id: 'dep:' + world.name + ':' + c.join(',') + ':' + q, res: kind, dir: d, dist, tons});
		}
		for (const kind of own) {
			const o = G.rng(hash('dep:' + kind + ':' + world.name + ':' + c.join(','))); if (o() >= LODE_CELLS) continue;
			const d = nrm(cc.map(v => v + (o() - 0.5) * cell)), dist = Math.acos(Math.max(-1, Math.min(1, d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2]))) * R, tons = Math.round(200 + o() * 4800);
			if (dist <= r) out.push({id: 'dep:' + world.name + ':' + c.join(',') + ':' + (2 + LODES.indexOf(kind)), res: kind, dir: d, dist, tons});
		}
	}
	return out.sort((a, b) => a.dist - b.dist);
}
const surveyed = (P, starId, name) => !!(P.explore && P.explore.pl[keyOf(starId, name)]);
/* (the owner, 2026-12-25) a world observed through the telescope (scope.js): seen clearly, its readout known. tele: {key: 1} in
   the record. A world surveyed counts as observed */
const observed = (P, starId, name) => !!(P.explore && ((P.explore.tele && P.explore.tele[keyOf(starId, name)]) || (P.explore.pl && P.explore.pl[keyOf(starId, name)])));
function observe(P, star, name) { const X = record(P); X.tele = X.tele || {}; const k = keyOf(star.id, name); if (X.tele[k]) return false; X.tele[k] = 1; see(P, star, [name]); return true }
const charted_ = (P, starId) => !!(P.explore && P.explore.sys[starId] != null);

/* the data not yet sold: [{key, kind: 'system'|'planet', label, su}] */
function unsold(P) {
	const X = record(P), out = [];
	for (const id in X.sys) if (!X.sold[id]) out.push({key: id, kind: 'system', label: 'System chart', su: EXPLORE.chart * wasteK(id)});
	for (const k in X.land) {
		const e = X.land[k]; if (e.s) continue;
		const [id, name] = k.split('|'), p = planetByKey(id, name);
		out.push({key: k, kind: 'landing', label: (X.names[k] || name) + ' · landing data' + (e.f ? ' · first' : ''), su: (p ? landWorth(p) : 50) * (e.f ? EXPLORE.first : 1), first: !!e.f});
	}
	for (const k in X.pl) {
		const e = X.pl[k]; if (e.s) continue;
		const [id, name] = k.split('|'), p = planetByKey(id, name);
		out.push({key: k, kind: 'planet', label: (X.names[k] || name) + (p ? ' · ' + p.type + (p.alive ? ', life' : '') + (p.ruins ? ', ruins' : '') : '') + (e.f ? ' · first' : ''), su: (p ? worth(p) : 100) * (e.f ? EXPLORE.first : 1), first: !!e.f});
	}
	/* (L4.2) site data: what the structures and vault surveyed are worth, less what's sold */
	const St = siteWorth();
	for (const k in X.site || {}) {
		const e = X.site[k]; if (!e.b || !St) continue;
		const [id, sid] = k.split('|'), worth = St.dataWorth({kind: e.k, rift: id.startsWith('R:'), waste: wasteK(id) > 1}, e.b) * (e.f ? EXPLORE.first : 1), su = Math.max(0, worth - (e.s || 0));
		if (su < 1) continue;
		out.push({key: k, kind: 'site', label: siteLabel(sid, e) + (e.f ? ' · first' : ''), su, first: !!e.f, worth});
	}
	/* (L4.3) inscriptions found in ruins: cartographers buy them with your data */
	const Ar = artifactsMod();
	(P.artifacts || []).forEach((a, i) => { if (a.k == 'inscription' && Ar) out.push({key: a.s + '#' + a.n, kind: 'inscription', label: Ar.nameOf(a) + ' · an inscription', su: a.v, i}) });
	return out;
}
const siteWorth = () => isNode ? require('./sites.js') : root.RiftSites;
const artifactsMod = () => isNode ? require('./artifacts.js') : root.RiftArtifacts;
/* a site's name in the data list: "Vela b, ruin field" */
function siteLabel(sid, e) { const m = /^site:(.+):(field|outlier|precursor)\d*$/.exec(sid);   /* (precursor2: a Wasteland system's second, sites.js) */ return m ? m[1] + ', ' + ({field: 'ruin field', outlier: 'outlying ruin', precursor: 'Precursor site'})[m[2]] + ' · site data' : sid }
/* a planet from its key (the star's id holds its sector and index) */
function planetByKey(id, name) { const s = starById(id); if (!s) return null; const pl = G.system(s).planets; return pl.find(p => p.name == name) || pl.flatMap(p => p.moons || []).find(m => m.name == name) || null }
const STARS = new Map();
function starById(id) {
	if (STARS.has(id)) return STARS.get(id);
	/* ids are "sx,sy,sz/#n": the sector of 4 pc cubes (galaxy.js) */
	/* (the id names the star's cell; a Rift star's is its normal self's, after "R:") */
	const s = G.lookup(id, null);
	STARS.set(id, s); return s;
}
/* sell everything to a port's cartographers: pays in its currency (SU at free traders); pleases its holder */
function sell(P, holder, currency, day) {
	const X = record(P), items = unsold(P), su = items.reduce((t, x) => t + x.su, 0);
	if (!items.length) return {ok: false, why: 'Nothing to sell: scan systems and survey planets first.'};
	for (const x of items) if (x.kind == 'system') X.sold[x.key] = 1; else if (x.kind == 'landing') X.land[x.key].s = 1; else if (x.kind == 'site') X.site[x.key].s = x.worth; else if (x.kind == 'inscription') {} else X.pl[x.key].s = 1;   /* (a site's data sells as far as it's surveyed: more of it, later, sells again) */
	if (items.some(x => x.kind == 'inscription')) P.artifacts = P.artifacts.filter(a => a.k != 'inscription');   /* (L4.3: the inscriptions sold go) */
	const k = Ca.rewardK(P), code = currency || 'SU', amount = (code == 'SU' ? su : su * E.rate(code, day)) * k;   /* (0.5.6: the pilot's reward multiplier) */
	if (code == 'SU') { const o = F.byId(P.origin).currency.code; P.wallet[o] = (P.wallet[o] || 0) + su * E.rate(o, day) * 0.92 * k } else P.wallet[code] = (P.wallet[code] || 0) + amount;
	if (holder) R.act(P, 'scanRuins', holder, {amount: Math.min(5, su / 2000)});
	return {ok: true, items: items.length, su, amount: code == 'SU' ? su * 0.92 * k : amount, code: code == 'SU' ? F.byId(P.origin).currency.code + ' (via free traders)' : code};
}
/* naming: a living world or a ruin you discovered first. 2 to 24 letters, digits, spaces, apostrophes, hyphens */
function nameable(P) {
	const X = record(P);
	return Object.keys(X.pl).filter(k => X.pl[k].f).map(k => { const [id, name] = k.split('|'), p = planetByKey(id, name); return {key: k, name, p, named: X.names[k] || null} }).filter(x => x.p && (x.p.alive || x.p.ruins));
}
function rename(P, key, text) {
	const X = record(P), t = String(text || '').replace(/\s+/g, ' ').trim();
	if (!X.pl[key] || !X.pl[key].f) return {ok: false, why: 'Only your own first discoveries can be named.'};
	const [id, name] = key.split('|'), p = planetByKey(id, name);
	if (!p || !(p.alive || p.ruins)) return {ok: false, why: 'Only living worlds and ruins can be named.'};
	if (!/^[\p{L}\p{N}][\p{L}\p{N} '\-]{1,23}$/u.test(t)) return {ok: false, why: 'A name is 2 to 24 letters or digits (spaces, apostrophes and hyphens allowed).'};
	X.names[key] = t;
	return {ok: true, name: t};
}
/* what to call a planet: your name for it, or the catalogue's */
const nameOf = (P, starId, name) => (P.explore && P.explore.names[keyOf(starId, name)]) || name;

/* ---------- exploration contracts ---------- */
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
/* a port's cartographers' contracts for a day: survey a world in a nearby system you haven't charted; and, now and
   then, a ruin rumoured within 20 pc (the nearest few you haven't surveyed) */
function offers(P, star, port, day) {
	if (!port || !port.owner) return [];
	const o = F.byId(port.owner); if (!o || o.kind != 'major') return [];
	const r = G.rng(hash('carto:' + star.id + ':' + Math.floor(day))), p0 = at(star), out = [], code = o.currency.code;
	const near = G.starsNear(p0[0], p0[1], p0[2], EXPLORE.worldSearch).filter(s => s.id != star.id && s.kind == 'star' && !charted_(P, s.id));
	for (let k = 0; k < 2 && near.length; k++) {
		const s = near.splice(Math.floor(r() * near.length), 1)[0], pl = G.system(s).planets; if (!pl.length) { k--; continue }
		const p = pl[Math.floor(r() * pl.length)], d = Math.hypot(...at(s).map((v, i) => v - p0[i]));
		out.push({id: 'x:' + star.id + ':' + Math.floor(day) + ':' + k, kind: 'explore', type: 'survey', issuer: o.id, star: {id: s.id, name: s.name, at: at(s)}, planet: p.name, systemName: s.name,
			text: 'Survey ' + p.name + ' (' + p.type + ')', reward: Math.round((300 + 120 * d) * E.rate(code, day)), currency: code, dist: d});
	}
	if (r() < 0.5) {
		const ruins = ruinsNear(p0, EXPLORE.ruinSearch).filter(x => !surveyed(P, x.star.id, x.planet.name));
		if (ruins.length) {
			const x = ruins[Math.floor(r() * Math.min(3, ruins.length))];
			out.push({id: 'x:' + star.id + ':' + Math.floor(day) + ':r', kind: 'explore', type: 'ruin', issuer: o.id, star: {id: x.star.id, name: x.star.name, at: at(x.star)}, planet: x.planet.name, systemName: x.star.name,
				text: 'Survey the ruin rumoured at ' + x.star.name, reward: Math.round((2500 + 200 * x.d) * E.rate(code, day)), currency: code, dist: x.d});
		}
	}
	/* (L4.3) an excavation: a ruin field to survey from the ground (three of its structures and the vault) */
	const St = siteWorth();
	if (St && r() < 0.35) {
		const fields = ruinsNear(p0, EXPLORE.ruinSearch).filter(x => x.d > 0.01 && fieldOf(x.star) && !excavated(P, x.star.id, fieldOf(x.star))).slice(0, 4);
		if (fields.length) {
			const x = fields[Math.floor(r() * fields.length)], f = fieldOf(x.star);
			out.push({id: 'x:' + star.id + ':' + Math.floor(day) + ':e', kind: 'explore', type: 'excavation', issuer: o.id, star: {id: x.star.id, name: x.star.name, at: at(x.star)}, planet: f.world, site: f.id, systemName: x.star.name,
				text: 'Excavate the ruin field on ' + f.world, reward: Math.round((EXPLORE.excavation.base + EXPLORE.excavation.pc * x.d) * E.rate(code, day)), currency: code, dist: x.d});
		}
	}
	return out.filter(m => !(P.missions || []).some(x => x.id == m.id));
}
/* (L4.3) a system's ruin field (sites.js), if its ruin world can be landed on */
const fieldOf = star => { const St = siteWorth(); return St ? St.sitesAt(star, 0, {}).find(x => x.kind == 'field') || null : null };
/* excavated: three of its structures surveyed (all, if it has fewer) and its vault open */
function excavated(P, starId, site) {
	const e = siteRec(P, starId, site.id), St = siteWorth(); if (!e || !St) return false;
	let n = 0; for (let i = 0; i < 7; i++) if (e.b & (1 << i)) n++;
	const need = Math.min(3, St.layout(site).structs.length);
	return n >= need && !!(e.b & St.BITS.VAULT);
}
/* (L4.3) the ground work done at a site: an excavation contract there completed */
function groundDone(P, star, site) { for (const m of P.missions || []) if (m.kind == 'explore' && m.type == 'excavation' && !m.done && m.star.id == star.id && m.site == site.id && excavated(P, star.id, site)) m.surveyed = true }
/* ruins within r pc, nearest first (cached per place) */
const RUINS = new Map();
function ruinsNear(p, r) {
	const k = p.map(v => Math.round(v * 2)).join() + ':' + r;
	if (RUINS.has(k)) return RUINS.get(k);
	const out = [];
	for (const s of G.starsNear(p[0], p[1], p[2], r)) { if (s.kind != 'star') continue; const pl = G.system(s).planets.find(x => x.ruins); if (pl) out.push({star: s, planet: pl, d: s.d}) }
	out.sort((a, b) => a.d - b.d);
	RUINS.set(k, out); return out;
}
/* take one (up to three war or exploration missions at once) */
function accept(P, m, day) {
	P.missions = P.missions || [];
	if (P.missions.filter(x => !x.done).length >= 3) return {ok: false, why: 'You can hold three missions at once.'};
	const x = Object.assign({}, m, {accepted: Math.floor(day), due: Math.floor(day) + EXPLORE.days, done: false});
	P.missions.push(x);
	return {ok: true, mission: x};
}
/* a survey done: mark the contracts it completes */
function surveyDone(P, starId, planetName) { for (const m of P.missions || []) if (m.kind == 'explore' && m.type != 'excavation' && !m.done && m.star.id == starId && m.planet == planetName) m.surveyed = true }   /* (an excavation is the ground's: L4.3) */

const RiftExplore = {wasteK, observed, observe, AU_S, bodies, seenOf, hasSeen, found: found, foundBodies: found_, seeAll, see, reachOf, inReach, migrateSeen, excavated, groundDone, ruinsNear, siteKey, siteRec, siteSeen, siteMark, find, landed, landWorth, landedOn, deposits, EXPLORE, keyOf, charted, worth, chartSystem, survey, surveyed, isCharted: charted_, unsold, sell, nameable, rename, nameOf, offers, ruinsNear, accept, surveyDone, starById, planetByKey};
if (isNode) module.exports = RiftExplore; else root.RiftExplore = RiftExplore;
})(typeof window != 'undefined' ? window : this);
