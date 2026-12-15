/* ===== Rifthelm and Flashpoint: assaults, one battle in space and on the ground (docs/plan-flashpoint.md, Part 5,
   items 1 to 4; track R's first PR, Rifthelm 0.9.21). Shared by both games: Rifthelm's page and Flashpoint's load it.
   - The war is one record (item 1): a ground battle adds war effort for its side, an event in the galaxy's war events
     as a pilot's missions and kills are, tagged `ground` with the world and carrying an id (so a merge of two games
     open at once counts it once): won +18, lost +4; team deathmatch and Bulwark count nothing.
   - Assaults (item 2): each season the side on the offensive in a war opens an assault on each enemy system its
     offensive goes for (1 to 3: factions.js's stepSeason chooses them), on a world there Flashpoint can be fought on
     (one no ship can land on, and not a gas giant or molten), at its city, colony, forward base or mining camp. An
     assault runs 3 game days (*start*). They follow from the seed and the war's record, so both games see the same ones
     without storing them; the galaxy record (world.assaults, the last 40) keeps an assault once someone has taken part
     in it (a battle fought in it, or one a mercenary opened on a contested world that had none), with what they did.
   - How one ends (item 3): a side's capital ship sunk ends it for the other, worth +30 war effort to the winner; days
     run out with neither sunk, the side with more hull left wins it, +10. Those events are made for the assaults the
     record keeps (someone took part): the war's own offensive already moved the front for the rest. A sunk ship's wreck
     stays in that system's orbit for the rest of the season.
   - The capital ships' hull carries over (item 4): each assault has one ship a side, of its power's class; a battle
     starts with their hull where the assault left it, and leaves it where the battle ended. A day nobody fights on is
     fought by the computer: a simulated day of the ground battle, worn by whoever holds the cannon more, which the
     orbit's control (item 5, 0 for now) tilts.
   An assault as kept: {id, war, system, sysName, world, body, place, attacker, defender, ships: {att: {power, cls},
   def: {power, cls}}, from, days, orbit, src ('season' or 'merc'), log: [{d, h: [att, def], k}], res}; res, once
   settled: {winner, how ('sunk' or 'hull'), day, sunk (the power whose ship went down, or null)}.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const G = isNode ? require('./galaxy.js') : root.RiftGalaxy, F = isNode ? require('./factions.js') : root.RiftFactions, L = isNode ? require('./landing.js') : root.RiftLanding;
const {rng, hashStr} = G;
/* *start* values (the plan's): effort for a ground battle won or lost, for an assault ended by a ship sunk or by hull;
   its days; how many the record keeps; and the simulated day's wear (DAY_HIT: the share of a ship's hull a day of
   fighting takes from the side holding the cannon for all of it) */
const AS = {won: 18, lost: 4, sunk: 30, hull: 10, days: 3, keep: 40, DAY_HIT: 0.4, log: 16};
const NO_EFFORT = {tdm: true, bulwark: true};
const SD = F.SEASON_DAYS;
const num = v => typeof v == 'number' && isFinite(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const short = s => (hashStr(s) >>> 0).toString(36);

/* ---------- the capital ships: each great power's, of one class (ships.js's navy capitals) ---------- */
const CAPITALS = ['bastion', 'tyrant', 'monolith'];
const capitalOf = power => CAPITALS[Math.floor(rng(hashStr('capital:' + power))() * CAPITALS.length)];

/* ---------- the worlds Flashpoint is fought on, and the place on each ---------- */
/* a world a ship can't land on that still has ground to stand on (the plan's "What Rifthelm has already") */
const groundOnly = p => !!p && !p.gas && !(p.Ts > L.LAND.tsMax) && !L.landable(p).ok;
/* every such world of a system, planets and moons: {p, body ('p2', 'p2m1'), name} */
function fpWorlds(star) {
	let sys; try { sys = G.system(star) } catch (e) { return [] }
	const out = [];
	sys.planets.forEach((p, i) => { if (groundOnly(p)) out.push({p, body: 'p' + i, name: p.name}); (p.moons || []).forEach((m, j) => { if (groundOnly(m)) out.push({p: m, body: 'p' + i + 'm' + j, name: m.name}) }) });
	return out;
}
/* where on a world: a city on a living world, a colony where a pilot has one there, a mining camp on one too cold for a
   ship's gear, a forward base anywhere else (a contested system's) */
function placeOf(w, colonies, starId) {
	if (w.p.alive || w.p.life > 0.3) return 'city';
	if ((colonies || []).some(c => c && c.star && c.star.id == starId && c.world == w.name)) return 'colony';
	if (w.p.Ts < L.LAND.tsMin) return 'camp';
	return 'base';
}
/* the world an assault is fought on: a living world's city first, then a colony, then by a seeded draw */
function pickWorld(star, r, colonies) {
	const ws = fpWorlds(star); if (!ws.length) return null;
	const rank = w => ({city: 0, colony: 1, camp: 2, base: 2})[placeOf(w, colonies, star.id)];
	const best = Math.min(...ws.map(rank)), pool = ws.filter(w => rank(w) == best), w = pool[Math.floor(r() * pool.length)];
	return {world: w.name, body: w.body, place: placeOf(w, colonies, star.id)};
}

/* ---------- a season's assaults, from the war's record ---------- */
const warById = id => F.wars().find(w => w.id == id) || null;
function make(w, sysId, attacker, from, src, id, at, colonies) {
	const i = w.systems.findIndex(s => s.id == sysId); if (i < 0) return null;
	const s = w.systems[i], r = rng(hashStr('assault-world:' + id)), wd = at && at.world ? at : pickWorld(s.star, r, colonies); if (!wd) return null;
	const defender = attacker == w.a ? w.b : w.a;
	return {id, war: w.id, system: s.id, sysName: s.name, world: wd.world, body: wd.body || null, place: wd.place || 'base', attacker, defender,
		ships: {att: {power: attacker, cls: capitalOf(attacker)}, def: {power: defender, cls: capitalOf(defender)}}, from, days: AS.days, orbit: 0, src, log: [], res: null};
}
/* the assaults a war's offensive opens in season S (events: the war events the war is played with) */
function season(w, S, events, colonies) {
	if (S < 1) return [];
	const st = F.warState(w, S * SD, events), off = st.offensive; if (!off) return [];
	return off.systems.map(sysId => {
		const id = 's' + S + '-' + short(w.id + '|' + sysId), r = rng(hashStr('assault:' + id));
		return make(w, sysId, off.side, S * SD + Math.floor(r() * (SD - AS.days)), 'season', id, null, colonies);
	}).filter(Boolean);
}

/* ---------- an assault's state on a day ---------- */
/* the computer's day of fighting on the ground: the attacker holds the cannon for a share of it that the orbit tilts,
   and each ship loses its share of DAY_HIT, with a seeded spread */
function simDay(a, d, h) {
	const r = rng(hashStr('assault-day:' + a.id + ':' + d)), edge = clamp(0.5 + 0.3 * (num(a.orbit) ? a.orbit : 0), 0.15, 0.85);
	return [Math.max(0, h[0] - AS.DAY_HIT * (1 - edge) * (0.6 + 0.8 * r())), Math.max(0, h[1] - AS.DAY_HIT * edge * (0.6 + 0.8 * r()))];
}
const endOf = a => a.from + a.days;
/* the hulls ([attacker's, defender's], 0 to 1) and the result on a day: each whole day from its start replayed, a day
   fought on taking the hulls its last battle left, a day nobody fought on simulated; a ship at 0 ends it then */
function stateOf(a, day) {
	if (a.res) return {h: hullAt(a, a.res.day + 0.5), res: a.res, open: false};
	return replay(a, day);
}
function replay(a, day) {
	let h = [1, 1]; const log = a.log || [], upto = Math.min(Math.floor(day), endOf(a));
	for (let d = a.from; d < upto; d++) {
		const fought = log.filter(x => x.d == d);
		h = fought.length ? fought[fought.length - 1].h.slice() : simDay(a, d, h);
		if (h[0] <= 0 || h[1] <= 0) return {h, res: {winner: h[1] <= 0 ? a.attacker : a.defender, how: 'sunk', day: d + 1, sunk: h[1] <= 0 ? a.defender : a.attacker}, open: false};
	}
	/* today: a battle fought today already counts */
	const today = log.filter(x => x.d == Math.floor(day) && x.d < endOf(a));
	if (today.length) { h = today[today.length - 1].h.slice(); if (h[0] <= 0 || h[1] <= 0) return {h, res: {winner: h[1] <= 0 ? a.attacker : a.defender, how: 'sunk', day: Math.floor(day), sunk: h[1] <= 0 ? a.defender : a.attacker}, open: false} }
	if (day >= endOf(a)) return {h, res: {winner: h[0] > h[1] ? a.attacker : a.defender, how: 'hull', day: endOf(a), sunk: null}, open: false};
	return {h, res: null, open: day >= a.from};
}
function hullAt(a, day) { return replay(Object.assign({}, a, {res: null}), day).h }

/* ---------- the record: a kept assault checked, the list kept to its last 40 ---------- */
const ID = /^[a-z0-9-]{1,48}$/;
function clean(x) {
	if (!x || typeof x != 'object' || typeof x.id != 'string' || !ID.test(x.id) || typeof x.war != 'string' || typeof x.system != 'string' || !num(x.from) || !num(x.days)) return null;
	const w = warById(x.war); if (!w || (x.attacker != w.a && x.attacker != w.b) || !w.systems.some(s => s.id == x.system)) return null;
	const out = make(w, x.system, x.attacker, x.from, x.src == 'merc' ? 'merc' : 'season', x.id, typeof x.world == 'string' ? {world: x.world, body: typeof x.body == 'string' ? x.body : null, place: ['city', 'colony', 'base', 'camp'].includes(x.place) ? x.place : 'base'} : null);
	if (!out) return null;
	out.days = clamp(Math.round(x.days), 1, 30); out.orbit = num(x.orbit) ? clamp(x.orbit, -1, 1) : 0;
	out.log = Array.isArray(x.log) ? x.log.filter(e => e && num(e.d) && Array.isArray(e.h) && e.h.length == 2 && e.h.every(num)).map(e => ({d: Math.floor(e.d), h: e.h.map(v => clamp(v, 0, 1)), k: typeof e.k == 'string' ? e.k.slice(0, 8) : 'g'})).slice(-AS.log) : [];
	if (x.res && typeof x.res == 'object' && (x.res.winner == out.attacker || x.res.winner == out.defender) && num(x.res.day)) out.res = {winner: x.res.winner, how: x.res.how == 'sunk' ? 'sunk' : 'hull', day: x.res.day, sunk: x.res.sunk == out.attacker || x.res.sunk == out.defender ? x.res.sunk : null};
	return out;
}
/* keep: the list as the record holds it, the ended dropped first once over 40 */
function trim(list) {
	if (list.length <= AS.keep) return list;
	const ended = list.filter(a => a.res), drop = new Set(ended.slice(0, list.length - AS.keep).map(a => a.id));
	return list.filter(a => !drop.has(a.id)).slice(-AS.keep);
}

/* ---------- what both games ask ---------- */
/* every assault on a day: this season's and the last (so the news can tell of their ends), each as the record keeps it
   where it does, with its state. events: the war events the war is played with; stored: world.assaults */
function all(day, events, stored, colonies) {
	const S = F.seasonOf(day), kept = new Map((stored || []).map(clean).filter(Boolean).map(a => [a.id, a])), out = [];
	for (const w of F.wars()) for (const k of [S - 1, S]) for (const a of season(w, k, events, colonies)) if (!kept.has(a.id)) out.push(a);
	for (const a of kept.values()) out.push(a);
	return out.map(a => Object.assign(a, {state: stateOf(a, day)}));
}
/* those under way on a day (started, not ended) */
const active = (day, events, stored, colonies) => all(day, events, stored, colonies).filter(a => a.state.open);
/* the one under way on a world (or, without a world, anywhere in a system) */
const at = (sysId, world, day, events, stored, colonies) => active(day, events, stored, colonies).find(a => a.system == sysId && (!world || a.world == world)) || null;
/* the hulls a Flashpoint battle starts with, for the side fought for: {A: its own ship's, B: the enemy's} (fp-battle.js's
   opts.hull) */
function hulls(a, side, day) { const h = stateOf(a, day).h; return side == a.attacker ? {A: h[0], B: h[1]} : {A: h[1], B: h[0]} }

/* a kept copy of an assault put in the record (stored: world.assaults, changed in place); returns the kept one */
function keep(stored, a) {
	let k = stored.find(x => x && x.id == a.id);
	if (!k) { k = JSON.parse(JSON.stringify(Object.assign({}, a, {state: undefined}))); stored.push(k); if (stored.length > AS.keep) { const t = trim(stored); stored.length = 0; stored.push(...t) } }
	return k;
}
/* a mercenary takes a contract on a contested world with no assault under way there: one opens, the contract's side
   attacking if it attacks, the other side if it defends. o: {war, system, world, side, attack, day}. Returns the
   assault (the one already there, if there is one) */
function open(stored, events, o, colonies) {
	const day = Math.floor(o.day), there = at(o.system, o.world, day, events, stored, colonies); if (there) return there;
	const w = warById(o.war); if (!w) return null;
	const foe = o.side == w.a ? w.b : w.a, attacker = o.attack === false ? foe : o.side;
	const fw = w.systems.find(s => s.id == o.system), ws = fw ? fpWorlds(fw.star) : [], wd = ws.find(x => x.name == o.world);
	const a = make(w, o.system, attacker, day, 'merc', 'm' + day + '-' + short(w.id + '|' + o.system + '|' + (o.world || '')), wd ? {world: wd.name, body: wd.body, place: placeOf(wd, colonies, fw.star.id)} : null, colonies);
	if (!a) return null;
	const k = keep(stored, a); return Object.assign({}, k, {state: stateOf(k, day)});
}
/* the war effort a ground battle earns (item 1): {won, mode}; 0 for team deathmatch and Bulwark */
const effortOf = o => NO_EFFORT[o.mode] ? 0 : o.won ? AS.won : AS.lost;
/* a ground battle's war event, tagged with its world; null where it counts nothing. o: {id, war, system, side, world,
   won, mode, day, assault} */
function groundEvent(o) {
	const effort = effortOf(o); if (!effort) return null;
	const e = {id: 'g-' + String(o.id).slice(0, 40), war: o.war, system: o.system, side: o.side, effort, day: Math.floor(o.day), ground: o.world};
	if (o.assault) e.assault = o.assault;
	return e;
}
/* a Flashpoint battle fought in an assault, recorded: its war event (in events), the hulls it ended with (o.hull: {A: the
   side's own, B: the enemy's}, as fp-battle.js keeps them) carried over, and the assault settled at once if a ship was
   sunk. o: {id, side, won, mode, hull, day}. Returns {event, assault} */
function battle(stored, events, a, o) {
	const k = keep(stored, a), day = Math.floor(o.day);
	if (!k.res && o.hull && num(o.hull.A) && num(o.hull.B) && day >= k.from && day < endOf(k)) {
		const h = o.side == k.attacker ? [o.hull.A, o.hull.B] : [o.hull.B, o.hull.A];
		k.log.push({d: day, h: h.map(v => clamp(v, 0, 1)), k: 'g'}); if (k.log.length > AS.log) k.log.splice(0, k.log.length - AS.log);
	}
	const event = groundEvent({id: o.id, war: k.war, system: k.system, side: o.side, world: k.world, won: o.won, mode: o.mode, day, assault: k.id});
	if (event && !events.some(e => e && e.id == event.id)) events.push(event);
	settle(stored, events, day);
	return {event, assault: Object.assign({}, k, {state: stateOf(k, day)})};
}
/* the kept assaults whose end has come, settled: their result kept, and the winner's war effort (+30 sunk, +10 on hull)
   added to events once (by its id). Returns those settled now */
function settle(stored, events, day) {
	const done = [];
	for (const k of stored) {
		if (!k || k.res || !clean(k)) continue;
		const st = replay(clean(k), day); if (!st.res) continue;
		k.res = st.res; done.push(k);
		const e = {id: 'ae-' + k.id, war: k.war, system: k.system, side: st.res.winner, effort: st.res.how == 'sunk' ? AS.sunk : AS.hull, day: st.res.day, ground: k.world, assault: k.id};
		if (!events.some(x => x && x.id == e.id)) events.push(e);
	}
	if (done.length) events.sort((x, y) => (x.day || 0) - (y.day || 0));
	return done;
}
/* the wrecks in a system's orbit on a day (item 3): each capital ship sunk in an assault this season, there to salvage
   until the season ends. {assault, power, cls, world, day} */
function wrecks(sysId, day, events, stored, colonies) {
	const S = F.seasonOf(day);
	return all(day, events, stored, colonies).filter(a => a.system == sysId && a.state.res && a.state.res.sunk && F.seasonOf(a.state.res.day) == S && a.state.res.day <= day)
		.map(a => ({assault: a.id, power: a.state.res.sunk, cls: a.ships[a.state.res.sunk == a.attacker ? 'att' : 'def'].cls, world: a.world, day: a.state.res.day}));
}
const RiftAssaults = {AS, CAPITALS, capitalOf, groundOnly, fpWorlds, placeOf, season, simDay, stateOf, clean, trim, all, active, at, hulls, open, effortOf, groundEvent, battle, settle, wrecks};
if (isNode) module.exports = RiftAssaults; else root.RiftAssaults = RiftAssaults;
})(typeof window != 'undefined' ? window : this);
