/* ===== Rifthelm: crash sites (L4.6; docs/plan-rifthelm-sites.md, "Crash sites" and "Salvage") =====
   What sites.js has laid out since L4.1 and the game did not use yet: old hulks (permanent, from before day 0) and fresh
   wrecks (one season's losses, each from its own day), and with them the ships that fall in front of the pilot. The model
   alone: which are there on a day, what each still holds, the record of what the pilot did, the flight recorders and
   data cores and what they are worth where, the notices ports post, and the wreck's mesh laid on its ground. play.js
   finds, draws and works them; port.js shows the notices and the salvage in hand.
   - The record, P.salvage: {sites: {star|site: {d: day found, b: bits (STRIP, REC, CORE, and 8 the escape pod: salvage.js), h: the hold's canisters taken}},
     fallen: [ships seen to fall], rec: [recorders and data cores in hand]}. A site is known once it has an entry. A fresh
     wreck and a fallen ship go when the season turns, and their entries with them.
   - A recorder: {k: 'rec', f: whose, w: ship, n: size step, d: day taken, me: 1 if the pilot shot it down, war, key: the
     front it was lost on}. Its power pays for it within 20 days; a port nobody holds pays twice that, and its power minds.
     Older than that, or an old hulk's ('old'), it is history: a cartographer's price. A core ('core') is charts.
   - The pilot's own kills: their recorder says who fired, so their power never takes it back; nobody's port still buys it.
   Nothing here moves a site: sitesAt's draws are as they were. Pure functions on plain data. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), S = req('ships.js', 'RiftShips'), Me = req('meshes.js', 'RiftMeshes'), St = req('sites.js', 'RiftSites'), T = req('travel.js', 'RiftTravel'), O = req('outfit.js', 'RiftOutfit'), R = req('reputation.js', 'RiftReputation'), Ca = req('canisters.js', 'RiftCanisters'), L = req('landing.js', 'RiftLanding');
/* *start* values. beacon: days a fresh wreck's beacon calls; strip, rec: how near (m, from the hull's side), how long (s);
   tons: what a hull strips to, by size; hp: a salvaged module's health; step: a recorder's worth by size; core: charts, SU */
const CS = {beacon: 6, lane: 10, see: 1500, scan: 5000, near: 6000, notice: 8, noticeMax: 4, crowd: 3000, chart: {pc: 5, chance: 0.3},
	strip: {near: 100, time: 30}, rec: {near: 60, time: 10, days: 20, su: 1500, black: 2, old: 800}, core: [1000, 8000],
	tons: {XS: [3, 4], S: [4, 6], M: [6, 9], L: [9, 12], XL: [12, 16]}, hp: [0.3, 0.7], bp: 0.3, step: {XS: 1, S: 2, M: 4, L: 8, XL: 16}, war: 4,
	munitions: [2, 6], fallen: 16, keep: 600, hold: 12};
const METALS = ['Iron', 'Iron', 'Iron', 'Aluminum', 'Aluminum', 'Aluminum', 'Titanium', 'Titanium', 'Copper', 'Copper'];
/* (L4.8) a capital ship's wreck: worth what an extra large one is (it had counted as the smallest) */
const sizeOf = x => CS.step[x.size] ? x.size : x.size == 'Capital' ? 'XL' : 'S', stepOf = x => x.size == 'Capital' ? CS.step.XL : CS.step[x.size] || 1;
const STRIP = 1, REC = 2, CORE = 4;
const hash = s => G.hashStr(s), rng = s => G.rng(hash(s)), at = s => [s.x, s.y, s.z], int = (r, a) => a[0] + Math.floor(r() * (a[1] - a[0] + 1));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---------- which there are ---------- */
/* the long lanes run straight between the facing capitals of two clusters (travel.js lanes0): near one, without working
   out every beacon, which takes a second */
let LONG = null;
function longLanes() {
	if (LONG) return LONG; LONG = []; const K = G.clusters(), M = F.majors();
	for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { let b = null; for (const a of M) if (a.cluster == K[i].id) for (const c of M) if (c.cluster == K[j].id) { const d = len(sub(a.at, c.at)); if (!b || d < b.d) b = {a: a.at, b: c.at, d} } if (b) LONG.push(b) }
	return LONG;
}
function nearLane(star) {
	if (star.rift) return false; const p = at(star);
	return longLanes().some(l => { const v = sub(l.b, l.a), k = Math.max(0, Math.min(1, dot(sub(p, l.a), v) / dot(v, v))); return len(sub(p, add(l.a, mul(v, k)))) <= CS.lane });
}
const spaceOf = own => own && own.contested ? 'contested' : own && own.owner ? 'claimed' : 'unclaimed';
/* what sitesAt is to know of a system. ports: the game's own list where it has one (a colony's port among them) */
function ctxOf(star, day, own, ports) { own = own || T.ownerOf(star, day); return {space: spaceOf(own), port: (ports || T.portsAt(star, day)).length > 0, holder: own.owner || null, lane: nearLane(star)} }
/* a system's crash sites on a day: its old hulks, this season's wreck once its day has come, the ships the pilot saw fall */
function here(P, star, day, ctx) {
	const list = St.sitesAt(star, F.seasonOf(day), ctx || ctxOf(star, day)).filter(x => x.kind == 'hulk' || (x.kind == 'wreck' && x.day <= day));
	for (const x of list) if (x.kind == 'wreck' && (!x.faction || x.faction == 'pirate')) x.independent = true;
	return list.concat(((P && P.salvage && P.salvage.fallen) || []).filter(f => f.star == star.id && f.season == F.seasonOf(day)).map(f => fallenSite(f)).filter(Boolean));
}
/* a ship that fell, as a site: a wreck like the others, its hold already spilled round it as it broke up */
function fallenSite(f) {
	const h = S.hull(f.ship); if (!h) return null;
	return {id: f.id, kind: 'wreck', fallen: true, world: f.world, rift: f.star.startsWith('R:'), dir: f.dir, radius: h.length * 7.2 + 60, seed: hash(f.id), ship: h.id, length: h.length, size: h.size, day: f.day, season: f.season, faction: f.f, independent: !f.f, riftborn: !!f.r, precursor: !!h.precursor, me: !!f.me, recorder: !!f.f};
}
/* does its beacon still call? */
const calling = (x, day) => x.kind == 'wreck' && !x.fallen && day - x.day < CS.beacon;

/* ---------- the record ---------- */
const record = P => { const s = P.salvage = P.salvage || {}; s.sites = s.sites || {}; s.fallen = s.fallen || []; s.rec = s.rec || []; return s };
const keyOf = (starId, x) => starId + '|' + (x.id || x);
const recOf = (P, starId, x) => (P && P.salvage && P.salvage.sites && P.salvage.sites[keyOf(starId, x)]) || null;
/* found: true the first time */
function find(P, starId, x, day) { const s = record(P), k = keyOf(starId, x); if (s.sites[k]) return false; s.sites[k] = {d: Math.floor(day), b: 0}; const all = Object.keys(s.sites); if (all.length > CS.keep) for (const q of all.slice(0, all.length - CS.keep)) delete s.sites[q]; return true }
function mark(P, starId, x, bit) { const r = recOf(P, starId, x); if (!r || r.b & bit) return false; r.b |= bit; return true }
const has = (r, bit) => !!(r && r.b & bit);
/* the season has turned: the last one's wrecks are gone, and the ships that fell in it */
function prune(P, day) {
	const s = P.salvage; if (!s) return; const q = F.seasonOf(day);
	if (s.sites) for (const k of Object.keys(s.sites)) { const m = /\|(?:wreck:.+|fallen:.+:\d+):(\d+)$/.exec(k); if (m && +m[1] != q) delete s.sites[k] }
	if (s.fallen) s.fallen = s.fallen.filter(f => f.season == q);
}
/* a ship down: {ship (hull id), world, dir, star, day, f (its power, null: none), me, r (Riftborn)}. Returns its site */
function fell(P, o) {
	const s = record(P), q = F.seasonOf(o.day); let n = 0; while (s.fallen.some(f => f.id == 'fallen:' + o.world + ':' + n + ':' + q)) n++;
	const f = {id: 'fallen:' + o.world + ':' + n + ':' + q, star: o.star, world: o.world, dir: o.dir.map(v => +v.toFixed(7)), ship: o.ship, day: Math.floor(o.day), season: q, f: o.f || null, me: o.me ? 1 : 0, r: o.r ? 1 : 0};
	s.fallen.push(f); while (s.fallen.length > CS.fallen) { const x = s.fallen.shift(); delete s.sites[keyOf(x.star, x.id)] }
	find(P, o.star, f, o.day); return fallenSite(f);
}
/* what the star map's card says of the ones known at a star */
function known(P, starId, day) {
	const out = [], q = F.seasonOf(day);
	for (const k of Object.keys((P && P.salvage && P.salvage.sites) || {})) {
		const i = k.lastIndexOf('|'); if (k.slice(0, i) != starId) continue; const m = /^(hulk|wreck|fallen):(.+?)(?::(\d+))?:(\d+)$/.exec(k.slice(i + 1)); if (!m || (m[1] != 'hulk' && +m[4] != q)) continue;
		out.push((m[1] == 'hulk' ? 'an old hulk' : m[1] == 'wreck' ? 'a fresh wreck' : 'a fallen ship') + ' (' + m[2] + ')');
	}
	return out;
}

/* ---------- what is in one ---------- */
const hullOf = x => S.hull(x.ship);
const who = x => (hullOf(x) || {who: []}).who || [];
const warship = x => who(x).includes('navy') && !x.riftborn, surveyor = x => who(x).some(w => w == 'explorer' || w == 'prospector');
/* the canisters of a fresh wreck's hold, by what it was: a warship's munitions, a carrier's cargo. An old hulk's are long
   gone; a fallen ship's came down with it */
function hold(x) {
	if (x.kind != 'wreck' || x.fallen) return [];
	const r = rng('hold:' + x.id + ':' + (x.seed >>> 0)), h = hullOf(x), out = [];
	if (warship(x)) for (let i = int(r, CS.munitions); i > 0; i--) out.push('Munitions');
	else { const trade = who(x).some(w => ['trader', 'courier', 'miner', 'prospector'].includes(w)); out.push(...Ca.wreck(trade ? 'trader' : 'pirate', h, r)) }
	return out.slice(0, CS.hold);
}
const holdLeft = (x, r) => hold(x).map((good, i) => ({good, i})).filter(q => !(r && r.h & (1 << q.i)));
function tookHold(P, starId, x, i) { const r = recOf(P, starId, x); if (r) r.h = (r.h || 0) | (1 << i) }
/* stripped: metals and electronics by its size, and one or two of the modules it was built with, damaged (sv: the health
   left); a Precursor craft gives no module, and three times in ten a blueprint for one */
function strip(x) {
	const r = rng('strip:' + x.id + ':' + (x.seed >>> 0)), h = hullOf(x), n = int(r, CS.tons[sizeOf(x)]), goods = [], modules = [];
	for (let i = 0; i < n; i++) goods.push(r() < 0.28 ? 'Electronics' : METALS[Math.floor(r() * METALS.length)]);
	if (x.precursor) return {goods, modules, bp: O.precursorFrom(r, {hull: 0, weapon: 0, module: CS.bp})};
	const f = O.stock(h), all = [...f.internal, ...f.external, ...f.utility].filter(Boolean), good = all.filter(m => m.id != 'cargo'), pool = good.length ? good : all, k = Math.min(pool.length, r() < 0.5 ? 2 : 1);
	for (let i = 0; i < k; i++) modules.push(Object.assign({}, pool.splice(Math.floor(r() * pool.length), 1)[0], {sv: +(CS.hp[0] + (CS.hp[1] - CS.hp[0]) * r()).toFixed(2)}));
	return {goods, modules, bp: null};
}
/* has it a recorder to take: a power's or a faction's ship; a pirate's pulls its own out. An old hulk always */
const recorder = x => x.kind == 'hulk' ? (x.riftborn || x.precursor ? null : 'old') : x.riftborn || x.precursor || x.faction == 'pirate' ? null : x.faction ? 'rec' : x.fallen ? null : 'old';
const core = x => x.kind == 'wreck' && !x.riftborn && !x.precursor && surveyor(x);
/* taken: into the pilot's records. star, day; events: the wars' */
function takeRecorder(P, star, x, day, events) {
	const k = recorder(x); if (!k || !mark(P, star.id, x, REC)) return null;
	const it = {k, f: k == 'rec' ? x.faction : null, w: x.ship, n: stepOf(x), d: Math.floor(day), at: x.world}; if (x.me) it.me = 1;
	if (k == 'rec' && !star.rift) { const c = F.contestedHolder(at(star), day, events || []), w = c.war && F.wars().find(q => q.id == c.war); if (w && c.key && (w.a == x.faction || w.b == x.faction)) { it.war = w.id; it.key = c.key } }
	record(P).rec.push(it); return it;
}
function takeCore(P, star, x, day) {
	if (!core(x) || !mark(P, star.id, x, CORE)) return null;
	const r = rng('core:' + x.id + ':' + (x.seed >>> 0)), it = {k: 'core', f: null, w: x.ship, n: 1, d: Math.floor(day), at: x.world, su: Math.round((CS.core[0] + (CS.core[1] - CS.core[0]) * r()) / 100) * 100};
	record(P).rec.push(it); return it;
}
/* all that can be done at it is done */
const spent = (x, r) => has(r, STRIP) && (!recorder(x) || has(r, REC)) && (!core(x) || has(r, CORE)) && !holdLeft(x, r).length;

/* ---------- what it is worth, and where ---------- */
const nm = id => ((F.byId(id) || {}).name || 'its people').replace(/^The /, '');
/* a port nobody holds: it asks no questions. Not the pilot's own colony, nor a carrier's deck */
const freePort = (port, holder) => !!port && !holder && !port.colony && !port.maw;
/* what can be done with one here: [{act: 'return' | 'black' | 'old' | 'core', su, text}] */
function deals(it, port, holder, day) {
	if (!port) return []; const age = day - it.d, su = CS.rec.su * it.n;
	if (it.k == 'core') return [{act: 'core', su: it.su, text: 'Sell the charts'}];
	const out = [];
	if (it.k == 'rec' && age <= CS.rec.days) {
		if (holder == it.f && !it.me) out.push({act: 'return', su, text: 'Return it'});
		if (freePort(port, holder)) out.push({act: 'black', su: su * CS.rec.black, text: 'Sell it, no questions'});
	} else out.push({act: 'old', su: CS.rec.old, text: 'Sell it as history'});
	return out;
}
/* what an item is, and what may be done with it elsewhere */
function label(it) { const h = S.hull(it.w), s = h ? h.name : 'ship'; return it.k == 'core' ? 'Data core of ' + aAn(s) : it.k == 'old' ? 'Old flight recorder of ' + aAn(s) : 'Flight recorder of ' + aAn(nm(it.f) + ' ' + s) }
const aAn = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
function hint(it, day) {
	if (it.k == 'core') return 'unsold charts, from ' + it.at + '; any port\'s cartographer buys them'; const left = CS.rec.days - (day - it.d);
	if (it.k == 'old' || left < 0) return 'from ' + it.at + '; history now: any port\'s cartographer buys it';
	return 'from ' + it.at + '; ' + (it.me ? 'it shows your guns, so the ' + nm(it.f) + ' won\'t pay for it' : 'any port of the ' + nm(it.f) + ' pays for it') + ', for ' + Math.max(1, Math.ceil(left)) + (Math.ceil(left) <= 1 ? ' more day' : ' more days') + (it.war ? ' (lost on the front: it counts there)' : '') + '; a port nobody holds pays twice that, and its people mind';
}
/* one of the pilot's things handed over: pay(SU) gives the money. Returns {ok, act, su, it} */
function deal(P, i, act, port, holder, day, pay) {
	const list = record(P).rec, it = list[i], q = it && deals(it, port, holder, day).find(x => x.act == act); if (!q) return {ok: false, why: 'Nobody here wants that.'};
	list.splice(i, 1); pay(q.su);
	if (act == 'return') { R.act(P, 'recorder', it.f); if (it.war) (P.warEvents = P.warEvents || []).push({war: it.war, system: it.key, side: it.f, effort: CS.war * (P.commission == it.f ? 2 : 1), day}) }
	if (act == 'black') R.act(P, 'recorderSold', it.f);
	return {ok: true, act, su: q.su, it};
}

/* ---------- the notices, and the charts ---------- */
/* the stars within r pc, or nearer where they crowd (toward the Core half a million lie within 8 pc): about CS.crowd at most */
function round(star, r) { const p = at(star), n = G.numberDensity(...p) + 1e-9; return G.inRealm('normal', () => G.starsNear(p[0], p[1], p[2], Math.min(r, Math.cbrt(CS.crowd / (4.19 * n))))).filter(x => x.kind == 'star' && !x.rift && !x.heart) }
/* the fresh wrecks within 8 pc that a port posts, while they last, nearest first: [{star, site, d, age}]. The first draw
   of each is looked at alone, which passes over nine stars in ten at no cost. Kept for the day */
const NOTED = new Map();
function notices(star, day) {
	if (!star || star.rift || star.heart) return []; const k = star.id + ':' + Math.floor(day); if (NOTED.has(k)) return NOTED.get(k);
	const season = F.seasonOf(day), most = Math.max(...['claimed', 'contested', 'unclaimed'].map(q => St.SITES.wreck[q])), out = [];
	for (const x of round(star, CS.notice)) {
		if (G.rng(hash('crash:' + x.id + ':' + season))() >= most) continue;
		const w = here(null, x, day).find(q => q.kind == 'wreck'); if (w) out.push({star: x, site: w, d: len(sub(at(x), at(star))), age: Math.floor(day) - w.day});
	}
	out.sort((a, b) => a.d - b.d); if (NOTED.size > 20) NOTED.clear(); NOTED.set(k, out.slice(0, CS.noticeMax)); return NOTED.get(k);
}
/* the cartographer's charts at a port: each old hulk within 5 pc, three in ten of them (the same three every time) */
function charted(star, day) {
	if (!star || star.rift || star.heart) return []; const H = St.SITES.hulk, most = Math.max(H.claimed, H.contested, H.unclaimed, H.lane), out = [];
	for (const x of round(star, CS.chart.pc)) {
		if (G.rng(hash('hulk:' + x.id))() >= most) continue;
		for (const h of here(null, x, day)) if (h.kind == 'hulk' && rng('chart:' + star.id + ':' + h.id)() < CS.chart.chance) out.push({star: x, site: h});
	}
	return out;
}

/* ---------- on its ground ----------
   one mesh in the site's own frame (x east, y north, z up at its centre), every point of it at the height of the ground
   under it: ground(x, y) gives that point. The hull itself, burnt dark, tilted to the slope and sunk by a third of its
   height (an old one by half); the scar it ploughed; debris along the scar */
function groundOf(dir, e, n, R0, height) {
	const h0 = height(norm(dir)), c = mul(norm(dir), R0 + h0);
	return (x, y) => { const d = norm(add(dir, add(mul(e, x / R0), mul(n, y / R0)))), v = sub(mul(d, R0 + height(d)), c); return [dot(v, e), dot(v, n), dot(v, dir)] };
}
function mesh(x, Lo, ground, detail) {
	const lo = detail == 'lo', m = new Me.Mesh(), H = Lo.hull, h = hullOf(x), Lh = H.length, r = rng('dirt:' + x.id), old = x.kind == 'hulk';
	const src = x.riftborn ? Me.riftborn(Lh, lo ? 'low' : 'high') : Me.ship(Lh, lo ? 'low' : 'high', h);
	/* the slope under it, from four points round it */
	const c = Math.cos(H.heading), s = Math.sin(H.heading), k = Lh * 0.4, w = Lh * 0.25, P4 = [ground(c * k, s * k), ground(-c * k, -s * k), ground(-s * w, c * w), ground(s * w, -c * w)];
	let f = norm(sub(P4[0], P4[1])), up = norm(cross(f, norm(sub(P4[2], P4[3])))); if (up[2] < 0) up = mul(up, -1);
	const tip = (v, a, by) => norm(add(mul(v, Math.cos(a)), mul(by, Math.sin(a)))); let rt = norm(cross(up, f)); f = tip(f, H.pitch, up); up = norm(cross(f, rt)); up = tip(up, H.roll, rt); rt = norm(cross(up, f));
	let y0 = Infinity, y1 = -Infinity; for (let i = 1; i < src.p.length; i += 3) { y0 = Math.min(y0, src.p[i]); y1 = Math.max(y1, src.p[i]) }
	const g0 = P4.reduce((a, p) => a + p[2], 0) / 4, base = [0, 0, g0 - (y0 + (y1 - y0) * (old ? 0.5 : 1 / 3)) * up[2]], put = i => add(base, add(mul(rt, src.p[i]), add(mul(up, src.p[i + 1]), mul(f, src.p[i + 2]))));
	const tri = src.p.length / 9, burn = Array.from({length: 24}, () => (old ? 0.3 : 0.4) + 0.22 * r()), tint = old ? [1, 0.9, 0.78] : [1, 0.96, 0.93];
	for (let t = 0; t < tri; t++) { const q = burn[(t * 7) % 24], cl = [0, 1, 2].map(j => src.c[t * 12 + j] * q * tint[j] * (x.riftborn ? 5 : 1)); m.tri(put(t * 9), put(t * 9 + 3), put(t * 9 + 6), [cl[0], cl[1], cl[2], 0]) }
	const hullTris = m.p.length / 9;
	/* the scar: a trough of dark earth between two low banks, dying out behind */
	const sc = Lo.scar, n = lo ? 10 : 22, sd = [-sc.back[1], sc.back[0]], bank = Math.max(0.5, Math.min(2.2, Lh * 0.03)), rows = [];
	const old2 = old ? 0.55 : 1, dark = [0.2, 0.18, 0.155, 0], mid = [0.3, 0.27, 0.235, 0], X = [[-0.62, -0.5], [-0.42, 1], [0, 0.2], [0.42, 1], [0.62, -0.5]];
	for (let i = 0; i <= n; i++) { const t = i / n, a = t * sc.len, fade = Math.min(1, (1 - t) * 3), wob = 1 + 0.35 * (r() - 0.5); rows.push(X.map(([o, z], j) => { const q = o * sc.w * wob * (0.45 + 0.55 * fade), p = ground(sc.back[0] * a + sd[0] * q, sc.back[1] * a + sd[1] * q); return [p[0], p[1], p[2] + z * bank * old2 * (j == 1 || j == 3 ? fade * (0.6 + 0.8 * r()) : 1)] })) }
	for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) m.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1], j == 0 || j == 3 ? mid : dark);
	Lo.debris.forEach((d, i) => { if (lo && i % 2) return; const b = Me.box([0, 0, 0], d.h, [0.34 * tint[0], 0.34 * tint[1], 0.35 * tint[2], 0]).tilt(d.pitch, d.roll), p = ground(d.c[0], d.c[1]); m.add(b.place(d.rot, [p[0], p[1], p[2] + d.h[2] * (old ? 0.2 : 0.7)])) });
	m.hull = hullTris; m.top = base[2] + y1 * up[2]; return m;
}
/* where the canisters lie round it, in the site's metres: a wreck's hold beside it, what is stripped nearer its sides */
function spot(x, Lo, kind, i, n) { const r = rng(kind + ':' + x.id + ':' + i), a = Lo.hull.heading + (i + 0.3 + 0.4 * r()) / n * Math.PI * 2, d = Lo.hull.length * (kind == 'hold' ? 0.8 : 0.62) + 14 + (kind == 'hold' ? 30 : 10) * r(); return [Math.cos(a) * d, Math.sin(a) * d] }

/* ---------- the save ---------- */
const obj = o => !!o && typeof o == 'object' && !Array.isArray(o), num = v => typeof v == 'number' && Number.isFinite(v), str = (v, n) => typeof v == 'string' && v.length <= n, nat = (v, top) => Number.isInteger(v) && v >= 0 && v <= top;
/* anything unsound is dropped, and only that */
function clean(o) {
	if (!obj(o)) return undefined; const out = {}, sites = obj(o.sites) ? Object.entries(o.sites).filter(([k, v]) => k.length <= 160 && obj(v) && num(v.d) && nat(v.b, 15) && (v.h === undefined || nat(v.h, (1 << CS.hold) - 1))) : [];
	if (sites.length) out.sites = Object.fromEntries(sites.slice(-CS.keep).map(([k, v]) => [k, v.h ? {d: v.d, b: v.b, h: v.h} : {d: v.d, b: v.b}]));
	const fa = Array.isArray(o.fallen) ? o.fallen.filter(f => obj(f) && str(f.id, 120) && str(f.star, 60) && str(f.world, 80) && Array.isArray(f.dir) && f.dir.length == 3 && f.dir.every(num) && len(f.dir) > 0.5 && str(f.ship, 60) && S.hull(f.ship) && num(f.day) && num(f.season) && (f.f === null || str(f.f, 40))).slice(-CS.fallen) : [];
	if (fa.length) out.fallen = fa;
	const rec = Array.isArray(o.rec) ? o.rec.filter(q => obj(q) && ['rec', 'old', 'core'].includes(q.k) && (q.k == 'rec' ? str(q.f, 40) && !!F.byId(q.f) : q.f === null) && str(q.w, 60) && nat(q.n, 16) && num(q.d) && str(q.at, 80) && (q.k != 'core' || (num(q.su) && q.su >= 0 && q.su <= CS.core[1])) && [q.war, q.key, q.c].every(v => v === undefined || str(v, 140))).slice(-64) : [];
	if (rec.length) out.rec = rec;
	return Object.keys(out).length ? out : undefined;
}

const RiftWrecks = {CS, stepOf, STRIP, REC, CORE, nearLane, ctxOf, here, calling, recOf, find, mark, has, prune, fell, fallenSite, known, hold, holdLeft, tookHold, strip, recorder, core, takeRecorder, takeCore, spent, deals, deal, label, hint, freePort, notices, charted, groundOf, mesh, spot, clean};
if (isNode) module.exports = RiftWrecks; else root.RiftWrecks = RiftWrecks;
})(typeof window != 'undefined' ? window : globalThis);
