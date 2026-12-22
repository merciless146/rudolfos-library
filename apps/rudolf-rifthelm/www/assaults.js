/* ===== Rifthelm and Flashpoint: assaults, one battle in space and on the ground (docs/plan-flashpoint.md, Part 5,
   items 1 to 5, and item 6's numbers; track R's first three PRs, Rifthelm 0.9.21, 0.9.25 and 0.9.28). Shared by both
   games: both pages load it.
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
     orbit's control over that day (item 5) tilts.
   - The orbit's control (item 5): from -1 (the defender holds it) to +1 (the attacker does), 0 as the assault begins. With
     nobody flying it drifts a tenth of the way each game hour towards a level set by the war in that system (who holds
     it, how firmly, supplied or cut off) and the two powers' fleet strength. The computer's own pilots fly war missions
     there (blockade, strike, orbital cover), each a step of 0.1 towards their side; none in a truce. All of that follows
     from the seed and the war's record as it stood when each day began, so nothing of it is stored and a later battle
     never changes a day gone by. What a person does in orbit is: pushes ({id, t, by, n}: when, how much, how many), summed
     by the hour and by who made them, so two games open at once merge by putting both games' pushes together.
   - What the orbit does to the ground (item 6; effects, hitShare): the strikes' wait, whether a side can still call them,
     its respawns, and what a cannon's shot takes of a ship, half again as much with its shields stripped.
   - An assault a pilot has come to in Rifthelm (item 8, orbit.js) is kept as one a battle was fought in is: the hulls it
     was left with that day go into its log (k 'o': orbit; inOrbit), with no ground battle's effort.
   - The orbital-cover war mission (item 8; Rifthelm 0.9.32, track R's fourth PR): a power's stations offer, for each of its
     assaults under way, "orbital cover for the assault on" its world (*start*: +12 war effort, pay x1.8), held by keeping
     the orbit's control past a mark on the power's side (COVER.mark) for a while in the fight (COVER.hold s), due when the
     assault ends (coverOffers; encounters.js takes it and counts it, play.js times it).
   - (Flashpoint 0.29.1, Rifthelm 0.9.79; item 7's other half) a king-of-the-hill battle's cannon, kept with the hulls it left: its
     log entry's story b ({h0: the hulls it began with, s: its seconds, e: [[t, k]]: k 0 the attacker takes the cannon, 1 the
     defender, 2 nobody holds it, 3 the attacker's pulse fired, 4 the defender's}), so a pilot coming to the assault that day
     in Rifthelm sees that battle's pulses climb (orbit.js ground). Only the assault's latest battle keeps one, and none once
     it is settled.
   An assault as kept: {id, war, system, sysName, world, body, place, attacker, defender, ships: {att: {power, cls},
   def: {power, cls}}, from, days, orbit: [{id, t, by, n}], src ('season' or 'merc'), log: [{d, h: [att, def], k}], res};
   res, once
   settled: {winner, how ('sunk' or 'hull'), day, sunk (the power whose ship went down, or null), h (the hulls then)}.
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
/* the orbit (item 5): the drift each game hour, a computer's mission's step, what the level is made of (the system's
   holder and the fleets), how often the computer's pilots fly there (chances a day a side, and each one's odds for a
   power of middling strength), and how many pushes an assault keeps */
const ORBIT = {drift: 0.1, step: 0.1, hold: 0.5, fleet: 0.5, sorties: 4, odds: 0.5, pushes: 64};
/* what the orbit does to the ground (item 6, *start*): strikes wait 1 - cool x c for the side holding it, 1 + cool x c for the
   other; past -lost a side calls none, and its pods land farther back (respawn s more); a cannon's shot takes hit of a
   ship's hull, stripped of one whose shields are down */
const EFFECT = {cool: 0.5, lost: 0.6, respawn: 3, hit: 1 / 30, stripped: 1 / 20};
const NO_EFFORT = {tdm: true, bulwark: true};
/* (0.29.1) a battle's story: the most events it keeps, and the longest battle (s) */
const STORY = {most: 240, long: 3600};
/* the orbital-cover mission (item 8): effort and pay (*start*, the plan's); mark: the control the mission's side must hold
   (as it sees it), hold: for how many seconds in the fight (not all at once), most: how many a station offers at a time */
const COVER = {effort: 12, pay: 1.8, mark: 0.3, hold: 120, most: 2, days: 10};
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
		ships: {att: {power: attacker, cls: capitalOf(attacker)}, def: {power: defender, cls: capitalOf(defender)}}, from, days: AS.days, orbit: [], src, log: [], res: null};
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

/* ---------- the orbit's control (item 5) ---------- */
/* the war as it stood when a day began (that day's own events come after), each day worked out once */
function warAt(events) {
	const seen = new Map();
	return (id, d) => {
		const k = id + '@' + d; if (!seen.has(k)) { const w = warById(id); seen.set(k, w ? F.warState(w, d, (events || []).filter(e => e && e.war == id && e.day < d)) : null) }
		return seen.get(k);
	};
}
const military = id => { const p = F.byId(id); return p && num(p.military) ? p.military : 1 };
/* the assault's system on a day: {side: +1 held by the attacker, -1 by the defender, 0 by nobody, firm: how firmly (0 to
   1, a third of it cut off), supplied, truce} */
function ground(a, d, war) {
	const st = war(a.war, d), s = st && st.systems.find(x => x.id == a.system); if (!s) return {side: 0, firm: 0, supplied: true, truce: false};
	return {side: s.holder == a.attacker ? 1 : s.holder == a.defender ? -1 : 0, firm: Math.min(1, Math.abs(s.control)) * (s.supplied ? 1 : F.WAR.cutOff), supplied: s.supplied, truce: st.truce};
}
/* the level the orbit drifts towards on a day */
function levelOn(a, d, war) {
	const g = ground(a, d, war), x = military(a.attacker), y = military(a.defender);
	return clamp(ORBIT.hold * g.side * g.firm + ORBIT.fleet * (x * x - y * y) / (x * x + y * y), -1, 1);
}
/* the war missions the computer's own pilots fly in an assault's orbit on a day: [{t, side, kind, by}]. The side that holds
   the system flies cover; the other blockades, strikes or covers. A cut-off holder's pilots seldom get through */
function sortiesOn(a, d, war) {
	const g = ground(a, d, war), out = []; if (g.truce) return out;
	for (const [side, sg] of [[a.attacker, 1], [a.defender, -1]]) {
		const r = rng(hashStr('assault-sorties:' + a.id + ':' + side + ':' + d)), holds = g.side == sg;
		const odds = clamp(ORBIT.odds * military(side) * (holds && !g.supplied ? F.WAR.cutOff : 1), 0, 0.95), kinds = holds ? ['cover'] : ['blockade', 'strike', 'cover'];
		for (let k = 0; k < ORBIT.sorties; k++) { const u = r(), kind = kinds[Math.floor(r() * kinds.length)], t = d + (k + r()) / ORBIT.sorties; if (u < odds) out.push({t, side, kind, by: sg * ORBIT.step}) }
	}
	return out.sort((x, y) => x.t - y.t);
}
/* the control some game hours on, with nobody flying */
const drift = (c, level, hours) => level + (c - level) * Math.pow(1 - ORBIT.drift, hours);
const pushesOf = a => Array.isArray(a.orbit) ? a.orbit : [];
/* the control from the assault's start to day t: {c, means: each day's mean} */
function orbitTo(a, t, war) {
	const end = Math.min(t, endOf(a)), means = [], k = -Math.log(1 - ORBIT.drift); let c = 0;
	for (let d = a.from; d <= end && d < endOf(a); d++) {
		const level = levelOn(a, d, war), upto = Math.min(d + 1, end); let at = d, area = 0;
		const run = to => { const h = (to - at) * 24; if (h > 0) { const n = drift(c, level, h); area += level * h + (c - n) / k; c = n; at = to } };
		for (const e of sortiesOn(a, d, war).concat(pushesOf(a).filter(x => x.t >= d && x.t < d + 1)).filter(e => e.t <= end).sort((x, y) => x.t - y.t)) { run(e.t); c = clamp(c + e.by, -1, 1) }
		run(upto); means.push(upto > d ? area / ((upto - d) * 24) : c);
	}
	return {c: t < a.from ? 0 : c, means};
}

/* ---------- an assault's state on a day ---------- */
/* the computer's day of fighting on the ground: the attacker holds the cannon for a share of it that the orbit tilts,
   and each ship loses its share of DAY_HIT, with a seeded spread */
function simDay(a, d, h, orbit) {
	const r = rng(hashStr('assault-day:' + a.id + ':' + d)), edge = clamp(0.5 + 0.3 * (num(orbit) ? orbit : 0), 0.15, 0.85);
	return [Math.max(0, h[0] - AS.DAY_HIT * (1 - edge) * (0.6 + 0.8 * r())), Math.max(0, h[1] - AS.DAY_HIT * edge * (0.6 + 0.8 * r()))];
}
const endOf = a => a.from + a.days;
/* the hulls ([attacker's, defender's], 0 to 1), the orbit's control and the result on a day: each whole day from its start
   replayed, a day fought on taking the hulls its last battle left, a day nobody fought on simulated; a ship at 0 ends it
   then. events: the war events the war is played with */
const stateOf = (a, day, events) => stateIn(a, day, warAt(events));
function stateIn(a, day, war) {
	if (!a.res) return replay(a, day, war);
	const st = replay(Object.assign({}, a, {res: null}), a.res.day, war);
	return {h: a.res.h ? a.res.h.slice() : st.h, orbit: st.orbit, res: a.res, open: false};
}
function replay(a, day, war) {
	const log = a.log || [], upto = Math.min(Math.floor(day), endOf(a)), orb = orbitTo(a, day, war), lost = h => h[0] <= 0 || h[1] <= 0;
	const sunk = (h, d) => ({h, orbit: orbitTo(a, d, war).c, res: {winner: h[1] <= 0 ? a.attacker : a.defender, how: 'sunk', day: d, sunk: h[1] <= 0 ? a.defender : a.attacker}, open: false});
	let h = [1, 1];
	for (let d = a.from; d < upto; d++) {
		const fought = log.filter(x => x.d == d);
		h = fought.length ? fought[fought.length - 1].h.slice() : simDay(a, d, h, orb.means[d - a.from]);
		if (lost(h)) return sunk(h, d + 1);
	}
	/* today: a battle fought today already counts */
	const today = log.filter(x => x.d == Math.floor(day) && x.d < endOf(a));
	if (today.length) { h = today[today.length - 1].h.slice(); if (lost(h)) return sunk(h, Math.floor(day)) }
	if (day >= endOf(a)) return {h, orbit: orb.c, res: {winner: h[0] > h[1] ? a.attacker : a.defender, how: 'hull', day: endOf(a), sunk: null}, open: false};
	return {h, orbit: orb.c, res: null, open: day >= a.from};
}

/* ---------- (0.29.1) a battle's story ---------- */
/* a story checked (as the record keeps it, the attacker's way): null if it isn't one */
function taleOk(b) {
	if (!b || typeof b != 'object' || !Array.isArray(b.h0) || b.h0.length != 2 || !b.h0.every(num) || !num(b.s) || b.s <= 0 || b.s > STORY.long || !Array.isArray(b.e)) return null;
	const e = b.e.filter(x => Array.isArray(x) && x.length == 2 && num(x[0]) && x[0] >= 0 && x[0] <= b.s && [0, 1, 2, 3, 4].includes(x[1])).slice(0, STORY.most).map(x => [Math.round(x[0] * 10) / 10, x[1]]);
	for (let i = 1; i < e.length; i++) if (e[i][0] < e[i - 1][0]) return null;
	return {h0: b.h0.map(v => clamp(v, 0, 1)), s: Math.round(b.s * 10) / 10, e};
}
/* Flashpoint's story (fp-battle.js S.story: [[t, 'A' | 'B' | '-' (who holds the cannon now), or 'a' | 'b' (whose pulse)]];
   h0: {A, B}, as the battle's sides) put the attacker's way. att: is side A the attacker */
function tale(o, att) {
	if (!o || !o.h0 || !Array.isArray(o.e)) return null;
	const own = att ? 0 : 1, code = {A: own, B: 1 - own, '-': 2, a: 3 + own, b: 4 - own};
	return taleOk({h0: att ? [o.h0.A, o.h0.B] : [o.h0.B, o.h0.A], s: o.s, e: o.e.filter(x => Array.isArray(x) && x[1] in code).map(x => [x[0], code[x[1]]])});
}
/* the story a pilot coming to an assault on a day sees below: its day's last entry, if that is a battle's with one (a
   visit since has seen it) */
function story(a, day) { const log = Array.isArray(a && a.log) ? a.log : [], e = log[log.length - 1]; return e && e.d == Math.floor(day) && e.k == 'g' && e.b ? taleOk(e.b) : null }

/* ---------- the record: a kept assault checked, the list kept to its last 40 ---------- */
const ID = /^[a-z0-9-]{1,48}$/;
function clean(x) {
	if (!x || typeof x != 'object' || typeof x.id != 'string' || !ID.test(x.id) || typeof x.war != 'string' || typeof x.system != 'string' || !num(x.from) || !num(x.days)) return null;
	const w = warById(x.war); if (!w || (x.attacker != w.a && x.attacker != w.b) || !w.systems.some(s => s.id == x.system)) return null;
	const out = make(w, x.system, x.attacker, x.from, x.src == 'merc' ? 'merc' : 'season', x.id, typeof x.world == 'string' ? {world: x.world, body: typeof x.body == 'string' ? x.body : null, place: ['city', 'colony', 'base', 'camp'].includes(x.place) ? x.place : 'base'} : null);
	if (!out) return null;
	out.days = clamp(Math.round(x.days), 1, 30); 
	out.orbit = pushesOf(x).filter(e => e && typeof e.id == 'string' && ID.test(e.id) && num(e.t) && num(e.by)).map(e => ({id: e.id, t: e.t, by: clamp(e.by, -2, 2), n: num(e.n) ? e.n : 1})).slice(-ORBIT.pushes);
	out.log = Array.isArray(x.log) ? x.log.filter(e => e && num(e.d) && Array.isArray(e.h) && e.h.length == 2 && e.h.every(num)).map(e => Object.assign({d: Math.floor(e.d), h: e.h.map(v => clamp(v, 0, 1)), k: typeof e.k == 'string' ? e.k.slice(0, 8) : 'g'}, Array.isArray(e.x) && e.x.length == 2 ? {x: e.x.map(v => !!v)} : {}, e.b && taleOk(e.b) ? {b: taleOk(e.b)} : {})).slice(-AS.log) : [];
	if (x.res && typeof x.res == 'object' && (x.res.winner == out.attacker || x.res.winner == out.defender) && num(x.res.day)) out.res = {winner: x.res.winner, how: x.res.how == 'sunk' ? 'sunk' : 'hull', day: x.res.day, sunk: x.res.sunk == out.attacker || x.res.sunk == out.defender ? x.res.sunk : null};
	if (out.res && Array.isArray(x.res.h) && x.res.h.length == 2 && x.res.h.every(num)) out.res.h = x.res.h.map(v => clamp(v, 0, 1));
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
	const S = F.seasonOf(day), kept = new Map((stored || []).map(clean).filter(Boolean).map(a => [a.id, a])), out = [], war = warAt(events);
	for (const w of F.wars()) for (const k of [S - 1, S]) for (const a of season(w, k, events, colonies)) if (!kept.has(a.id)) out.push(a);
	for (const a of kept.values()) out.push(a);
	return out.map(a => Object.assign(a, {state: stateIn(a, day, war)}));
}
/* those under way on a day (started, not ended) */
const active = (day, events, stored, colonies) => all(day, events, stored, colonies).filter(a => a.state.open);
/* the one under way on a world (or, without a world, anywhere in a system) */
const at = (sysId, world, day, events, stored, colonies) => active(day, events, stored, colonies).find(a => a.system == sysId && (!world || a.world == world)) || null;
/* the hulls a Flashpoint battle starts with, for the side fought for: {A: its own ship's, B: the enemy's} (fp-battle.js's
   opts.hull) */
function hulls(a, side, day, events) { const h = stateOf(a, day, events).h; return side == a.attacker ? {A: h[0], B: h[1]} : {A: h[1], B: h[0]} }
/* the orbit's control as a side sees it: + held by that side, - by the other */
const orbitFor = (a, side, day, events) => (side == a.attacker ? 1 : -1) * stateOf(a, day, events).orbit + 0;

/* what the orbit does to a side on the ground, the control c as that side sees it (+ held by it): {cool (its strikes' wait,
   times), strikes (can it call any), respawn (s more)} */
const effects = c => ({cool: 1 - EFFECT.cool * clamp(c, -1, 1), strikes: c >= -EFFECT.lost, respawn: c < -EFFECT.lost ? EFFECT.respawn : 0});
const hitShare = stripped => stripped ? EFFECT.stripped : EFFECT.hit;
/* (Flashpoint 0.25.0) whose capital ship has its shields stripped on a day, as a pilot's visit in orbit last left them in the record
   (its log's x: [the attacker's, the defender's]); a ground battle since (or no visit that day) leaves them up. For a side:
   {A: its own ship's, B: the enemy's} (fp-battle.js's opts.stripped) */
function stripped(a, side, day) { const d = Math.floor(day), log = Array.isArray(a && a.log) ? a.log : [], e = log[log.length - 1];
	const x = e && e.d == d && e.k == 'o' && Array.isArray(e.x) ? e.x : [false, false]; return side == a.attacker ? {A: !!x[0], B: !!x[1]} : {A: !!x[1], B: !!x[0]} }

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
	const k = keep(stored, a); return Object.assign({}, k, {state: stateOf(k, day, events)});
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
   sunk. o: {id, side, won, mode, hull, day, story (0.29.1: fp-battle.js's, with h0 and s)}. Returns {event, assault} */
function battle(stored, events, a, o) {
	const k = keep(stored, a), day = Math.floor(o.day);
	if (!k.res && o.hull && num(o.hull.A) && num(o.hull.B) && day >= k.from && day < endOf(k)) {
		const h = o.side == k.attacker ? [o.hull.A, o.hull.B] : [o.hull.B, o.hull.A];
		const b = tale(o.story, o.side == k.attacker); for (const e of k.log) delete e.b;
		k.log.push(Object.assign({d: day, h: h.map(v => clamp(v, 0, 1)), k: 'g'}, b ? {b} : {})); if (k.log.length > AS.log) k.log.splice(0, k.log.length - AS.log);
	}
	const event = groundEvent({id: o.id, war: k.war, system: k.system, side: o.side, world: k.world, won: o.won, mode: o.mode, day, assault: k.id});
	if (event && !events.some(e => e && e.id == event.id)) events.push(event);
	settle(stored, events, day);
	return {event, assault: Object.assign({}, k, {state: stateOf(k, day, events)})};
}
/* what a person's fight in orbit does to its control (item 5: escorts and fighters destroyed, a ship's generators and
   turrets put out; Flashpoint's own battles by item 9): by towards a side, at day o.day, kept in the record. Only what it
   truly moved is kept (nothing past the ends), and what one pilot or mercenary (o.who) does within a game hour as one
   push. o: {side, by, day, who}. Returns the control after it, the attacker's way; null if the assault isn't under way */
function push(stored, events, a, o) {
	const war = warAt(events), was = stored.find(x => x && x.id == a.id) || a, st = stateIn(was, o.day, war); if (!st.open || !num(o.by) || (o.side != was.attacker && o.side != was.defender)) return null;
	const to = clamp(st.orbit + (o.side == was.attacker ? 1 : -1) * o.by, -1, 1), by = to - st.orbit; if (!by) return st.orbit;
	const k = keep(stored, a), list = k.orbit = pushesOf(k), id = String(o.who || 'g').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) + '-' + Math.floor(o.day * 24 + 1e-6), e = list.find(x => x.id == id);
	if (e) { e.by += by; e.n++ } else { list.push({id, t: o.day, by, n: 1}); if (list.length > ORBIT.pushes) list.splice(0, list.length - ORBIT.pushes) }
	return stateIn(k, o.day, war).orbit;
}
/* a pilot's visit to an assault in Rifthelm, recorded: the hulls it has now ([attacker's, defender's]), which that day
   then keeps, as a battle's are, and (o.x, Flashpoint 0.25.0) whose shields are stripped now ([attacker's, defender's]). One entry for a visit, brought up to date as it goes on (a battle fought since starts
   another). Settled at once if a ship was sunk. Returns the kept assault, with its state; null if it isn't under way */
function inOrbit(stored, events, a, o) {
	const day = Math.floor(o.day), was = stored.find(x => x && x.id == a.id) || a; if (was.res || day < was.from || day >= endOf(was) || !o.h.every(num)) return null;
	const k = keep(stored, a), log = k.log, e = log[log.length - 1], h = o.h.map(v => clamp(v, 0, 1)), x = Array.isArray(o.x) && o.x.length == 2 ? o.x.map(v => !!v) : null;
	if (e && e.d == day && e.k == 'o') { e.h = h; if (x) e.x = x; else delete e.x } else { log.push(Object.assign({d: day, h, k: 'o'}, x ? {x} : {})); if (log.length > AS.log) log.splice(0, log.length - AS.log) }
	if (h[0] <= 0 || h[1] <= 0) settle(stored, events, day);
	return Object.assign({}, k, {state: stateOf(k, o.day, events)});
}
/* the kept assaults whose end has come, settled: their result kept, and the winner's war effort (+30 sunk, +10 on hull)
   added to events once (by its id). Returns those settled now */
function settle(stored, events, day) {
	const done = [], war = warAt(events.slice());
	for (const k of stored) {
		if (!k || k.res || !clean(k)) continue;
		const st = replay(clean(k), day, war); if (!st.res) continue;
		k.res = Object.assign(st.res, {h: st.h}); done.push(k); for (const e of k.log || []) if (e) delete e.b;
		const e = {id: 'ae-' + k.id, war: k.war, system: k.system, side: st.res.winner, effort: st.res.how == 'sunk' ? AS.sunk : AS.hull, day: st.res.day, ground: k.world, assault: k.id};
		if (!events.some(x => x && x.id == e.id)) events.push(e);
	}
	if (done.length) events.sort((x, y) => (x.day || 0) - (y.day || 0));
	return done;
}
/* the wrecks in a system's orbit on a day (item 3): each capital ship sunk in an assault this season, there to salvage
   until the season ends. {assault, power, cls, world, day, side ('att' or 'def': whose)} */
function wrecks(sysId, day, events, stored, colonies) {
	const S = F.seasonOf(day);
	return all(day, events, stored, colonies).filter(a => a.system == sysId && a.state.res && a.state.res.sunk && F.seasonOf(a.state.res.day) == S && a.state.res.day <= day)
		.map(a => ({assault: a.id, power: a.state.res.sunk, cls: a.ships[a.state.res.sunk == a.attacker ? 'att' : 'def'].cls, world: a.world, day: a.state.res.day, side: a.state.res.sunk == a.attacker ? 'att' : 'def'}));
}
/* ---------- the orbital-cover mission (item 8) ---------- */
/* what a power's stations offer on a day: one for each of its assaults under way (list: active's), at most COVER.most,
   the nearest to `here` ([x, y, z], if given) first. Each due the day its assault ends, or in 10 days if sooner */
function coverOffers(powerId, day, list, here) {
	const d = Math.floor(day), dist = s => here ? Math.hypot(s.at[0] - here[0], s.at[1] - here[1], s.at[2] - here[2]) : 0, out = [];
	for (const a of list || []) {
		if (!a || !a.state || !a.state.open || (a.attacker != powerId && a.defender != powerId)) continue;
		const w = warById(a.war), s = w && w.systems.find(x => x.id == a.system); if (!s || endOf(a) - 1 < d) continue;
		const p = F.byId(powerId), r = rng(hashStr('cover:' + powerId + ':' + d + ':' + a.id));
		out.push({id: powerId + ':' + d + ':cover:' + a.id, issuer: powerId, against: a.attacker == powerId ? a.defender : a.attacker, war: a.war, system: a.system, systemName: a.sysName,
			type: 'cover', assault: a.id, world: a.world, text: 'Orbital cover for the assault on ' + a.world, effort: COVER.effort, reward: Math.round(COVER.pay * (800 + 400 * r())),
			currency: p && p.currency ? p.currency.code : 'SU', ends: Math.min(endOf(a) - 1, d + COVER.days), dist: dist(s)});
	}
	return out.sort((x, y) => x.dist - y.dist || (x.id < y.id ? -1 : 1)).slice(0, COVER.most).map(m => { delete m.dist; return m });
}
/* the control as a mission's side sees it (c: the attacker's way) */
const coverSeen = (a, power, c) => (power == a.attacker ? 1 : -1) * c;
/* (for both games' pages and the tests) the level and the computer's missions of a day */
const level = (a, day, events) => levelOn(a, Math.floor(day), warAt(events)), sorties = (a, day, events) => sortiesOn(a, Math.floor(day), warAt(events));
const RiftAssaults = {STORY, taleOk, tale, story, AS, ORBIT, EFFECT, COVER, coverOffers, coverSeen, endOf, effects, hitShare, stripped, inOrbit, CAPITALS, capitalOf, groundOnly, fpWorlds, placeOf, season, simDay, stateOf, clean, trim, all, active, at, hulls, level, sorties, drift, orbitFor, push, open, effortOf, groundEvent, battle, settle, wrecks};
if (isNode) module.exports = RiftAssaults; else root.RiftAssaults = RiftAssaults;
})(typeof window != 'undefined' ? window : this);
