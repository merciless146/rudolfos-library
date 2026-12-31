/* ===== Rifthelm: who you meet, who shoots, and what it costs (docs/plan-rifthelm.md, "Combat", "War", M4).
   - Encounters: on arrival in a system, a cast drawn from where it is and when: a port's patrol and its traders;
     pirates (most often in unclaimed space and on the fronts, always where a criminal gang's flagship lies);
     war wings of both sides in contested systems where the fighting is; the small factions' fleet carriers and
     dreadnoughts where they are that season; and the enemies a player's war missions send them to.
   - Hostility: pirates attack anyone who isn't their friend; a power's ships attack its enemies (Unfriendly pilots,
     pilots with a commission against it), patrols attack wanted pilots, and anyone attacks who has been shot at.
   - Consequences: a pirate's death pays a bounty and pleases the space's owner; killing anyone else angers their
     faction and, if they never shot first, puts a bounty on you; in a contested system, killing the enemy's ships
     counts as war effort for the other side.
   - War missions: taken at a port's bulletin (up to 3 at once), done in the mission's system within 10 days, paid
     and played into the war through RiftReputation.warEffort.
   - (0.9.32) Orbital cover: a power's stations offer cover for its assaults under way (assaults.js coverOffers): its
     enemy's ships in that assault fight you, and the time you keep the orbit past the mark counts (cover, coverWon).
   Deterministic from (star, day, visit). GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const Wk = () => isNode ? require('./wastework.js') : root.RiftWork;   /* (the board of a Wasteland system's port: loaded after this) */
const As = () => req('assaults.js', 'RiftAssaults');   /* (0.9.32: asked for when needed: assaults.js is loaded after this) */
const Ca = req('career.js', 'RiftCareer'), F = req('factions.js', 'RiftFactions'), R = req('reputation.js', 'RiftReputation'), S = req('ships.js', 'RiftShips'), T = req('travel.js', 'RiftTravel'), E = req('economy.js', 'RiftEconomy'), G = req('galaxy.js', 'RiftGalaxy');

const ENC = {pirateOdds: {unclaimed: 0.5, contested: 0.45, claimed: 0.18, capital: 0.04}, missionDays: 10, maxMissions: 3, kills: 3, reconTime: 30, supplyTons: 5, bountyShare: 0.01, gangHarm: 40};
const NEEDS = {strike: 'kills', blockade: 'kills', defend: 'kills', escort: 'kills', recon: 'stay', sabotage: 'depot', supply: 'deliver', survey: 'surveyed', ruin: 'surveyed', excavation: 'surveyed',   /* (L4.3: a ruin field surveyed from the ground) */
	
	/* (0.3.10) surface work (contracts.js): a delivery to a surface port, a ground survey */
	delivery: 'deliver', groundsurvey: 'surveyed',
	/* (0.9.32) orbital cover for an assault: the orbit held past the mark for a while */
	cover: 'hold',
	/* (wastework.js: the Ultra worlds plan, Part 9, item 6) a Wasteland system's board */
	hunt: 'kills', warship: 'kills', samples: 'deliver', graveyard: 'surveyed'};
/* how many ships a mission asks for */
const goal = m => m.kind == 'waste' && m.n > 0 ? m.n : ENC.kills;
/* a depot: a target that doesn't fly or shoot */
const DEPOT = {id: 'depot', name: 'Supply depot', size: 'L', role: 'depot', hull: 6000, shield: 1500, speed: 0, agility: 0, cargo: 0, jump: 0, hard: [0, 0, 0, 0], length: 120, value: 0, who: []};

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
function rng(seed) { let a = seed || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const pick = (a, r) => a[Math.floor(r() * a.length)];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'Capital'];
/* ships for a part, at most a size; a power's navy prefers its own yards */
function hulls(role, maxSize, maker) {
	const all = S.ships().filter(s => s.who.includes(role) && SIZES.indexOf(s.size) <= SIZES.indexOf(maxSize));
	const own = maker ? all.filter(s => s.maker == maker) : [];
	return own.length ? own : all;
}
const currencyOf = id => { const f = id && F.byId(id); return f && f.currency && f.currency.code && f.currency.code.length == 3 && f.kind == 'major' ? f.currency.code : null };

/* the Riftborn: whatever crews the Rift's ships, flying copies of the living's hulls made far tougher, quicker and
   harder-hitting (three times the hull and shields, twice and more the damage). They attack everyone */
const RIFTBORN = {hull: 3, shield: 3, speed: 1.15, agility: 1.15, dmgK: 2.2, odds: 0.65, heart: 0.9, maw: 0.5};
function riftborn(ship) { return Object.assign({}, ship, {hull: Math.round(ship.hull * RIFTBORN.hull), shield: Math.round(ship.shield * RIFTBORN.shield), speed: ship.speed * RIFTBORN.speed, agility: ship.agility * RIFTBORN.agility, dmgK: RIFTBORN.dmgK, value: ship.value * 3, rift: true}) }
function riftCast(star, r, add, odds) {
	if (r() >= odds) return;
	const big = star.heart ? 'XL' : 'L', pool = S.ships().filter(s => s.who.some(w => w == 'navy' || w == 'pirate') && SIZES.indexOf(s.size) <= SIZES.indexOf(big) && s.hard.some(Boolean));
	const k = star.heart ? 3 + Math.floor(r() * 3) : 1 + Math.floor(r() * 3);
	for (let i = 0; i < k; i++) { const small = pool.filter(s => SIZES.indexOf(s.size) <= (i == 0 ? SIZES.indexOf(big) : 2)); add({role: 'riftborn', faction: 'riftborn', ship: riftborn(pick(small, r)), where: 'arrival', range: 7000 + r() * 6000, ai: 'attack', wing: 'r'}) }
}
/* (the Ultra worlds plan, Part 9: "The raiders in the Rift as built") k raiders of a colony or its port, for play.js to
   place: in the Rift, where no gang flies, the Riftborn; anywhere else a criminal gang's pirates. Small to medium hulls
   either way. more(i): what else each carries (its range, the raid it belongs to) */
function raiders(k, rift, more, r) {
	r = r || Math.random;
	const small = (who) => S.ships().filter(x => who.some(w => x.who.includes(w)) && SIZES.indexOf(x.size) <= 2 && x.hard.some(Boolean));
	const gang = rift ? null : pick(F.minors().filter(m => m.type == 'criminal'), r), pool = small(rift ? ['navy', 'pirate'] : ['pirate']);
	return Array.from({length: k}, (_, i) => Object.assign(rift ? {role: 'riftborn', faction: 'riftborn', ship: riftborn(pick(pool, r))} : {role: 'pirate', faction: gang.id, ship: pick(pool, r)}, {where: 'arrival', range: 1, ai: 'attack', wing: 'raid'}, more && more(i)));
}
/* ---------- the Interstellar Marshals (0.2.0) ----------
   A galactic police force, neutral (no power's, no faction's), keeping the anchorage at the Rift's side of the Maw
   and a strict no-fire zone around it. They hunt, in the main galaxy only, pilots with an excessive bounty (over
   50,000 SU across every power's currency) or who have destroyed 10 or more police ships (a port's patrols, or the
   Marshals' own) within 10 game days. Arriving in a system while wanted, the Marshals find you more often than not,
   some seconds after you arrive: a wing of two or three, 6-9 km off. Their ships are navy hulls rebuilt to just
   below Precursor strength (90% of a Precursor hull's hull and shields for the size), carrying disruptors that cut
   into the shield generator itself and a tractor beam that, within 3 km, drags a ship to a quarter of its speed and
   holds it out of hyperspace. They can be beaten, but hardly without Precursor work: the best chance is to jump
   out soon after they appear. */
const MARSHALS = {name: 'The Interstellar Marshals', short: 'Marshal', bounty: 50000, police: 10, window: 10, odds: 0.6, delay: [15, 40], appear: [6000, 9000],
	pre: 0.9, dmgK: 1.4, tractor: 3000, slow: 0.25, zone: 10000};
/* a pilot's bounties, all currencies together, in SU */
function bountySU(P, day) { return Object.entries((P && P.bounties) || {}).reduce((t, [c, v]) => t + (v > 0 ? v / (E.rate(c, day) || 1) : 0), 0) }
/* police ships destroyed within the window */
function policeKills(P, day) { return ((P && P.policeKills) || []).filter(d => day - d < MARSHALS.window && day >= d).length }
/* do the Marshals want this pilot? {bounty (SU), kills} or null */
function marshalsWant(P, day) {
	if (!P) return null;
	const d = day == null ? P.day || 0 : day, b = bountySU(P, d), k = policeKills(P, d);
	return b >= MARSHALS.bounty || k >= MARSHALS.police ? {bounty: Math.round(b), kills: k} : null;
}
/* (docs/plan-rifthelm-core.md, "The patrons") a pilot who told the Marshals of the bearings may dock at their anchorage at the Maw
   while wanted by the powers; not when it is for ships of the law destroyed */
const excused = (P, day) => !!(P && P.story && P.story.p == 'marshals') && policeKills(P, day == null ? P.day || 0 : day) < MARSHALS.police;
/* a Marshal ship from a navy hull: 90% of the Precursor hull of its size, disruptors, heavy lasers, a missile rack */
function marshalShip(base) {
	const pre = S.precursors().find(p => p.size == base.size) || S.precursors().find(p => p.size == 'M');
	const guns = base.size == 'L' ? ['disruptor', 'disruptor', 'heavy', 'heavy', 'heavy', 'missile'] : ['disruptor', 'disruptor', 'heavy', 'missile'];
	return Object.assign({}, base, {hull: Math.round(pre.hull * MARSHALS.pre), shield: Math.round(pre.shield * MARSHALS.pre), guns, dmgK: MARSHALS.dmgK, tractor: true, marshal: true, value: base.value * 3});
}
const marshalHulls = size => S.ships().filter(s => s.who.includes('navy') && s.size == size && s.hard.some(Boolean));
/* a hunting wing: a large ship and one or two medium ones */
function marshalWing(r) {
	r = r || Math.random;
	const k = 2 + Math.floor(r() * 2), out = [];
	for (let i = 0; i < k; i++) out.push({role: 'marshal', faction: 'marshals', ship: marshalShip(pick(marshalHulls(i == 0 ? 'L' : 'M'), r)), where: 'arrival', range: MARSHALS.appear[0] + r() * (MARSHALS.appear[1] - MARSHALS.appear[0]), ai: 'attack', wing: 'm'});
	return out;
}
/* the guards at their anchorage */
function marshalGuards(r) { return [0, 1].map(i => ({role: 'marshal', faction: 'marshals', ship: marshalShip(pick(marshalHulls(i == 0 ? 'L' : 'M'), r)), where: 'port', range: 2000 + r() * 2000, ai: 'patrol', guard: true})) }

/* the Riftborn a pilot's missions from a Wasteland system's board send them to (wastework.js foes) */
function hunted(star, P, r, add) {
	const K = P && (P.missions || []).some(m => m.kind == 'waste') ? Wk() : null; if (!K) return;
	for (const f of K.foes(P, star.id)) {
		const h = f.hull ? S.hull(f.hull) : pick(S.ships().filter(s => s.who.some(w => w == 'navy' || w == 'pirate') && SIZES.indexOf(s.size) <= SIZES.indexOf(f.size) && s.hard.some(Boolean)), r); if (!h) continue;
		add(Object.assign({role: 'riftborn', faction: 'riftborn', ship: riftborn(h), where: 'arrival', range: (f.name ? 11000 : 9000) + r() * 4000, ai: 'attack', wing: 'r'}, f.mission ? {mission: f.mission} : null, f.name ? {name: f.name} : null));
	}
}
/* ---------- the tide (docs/plan-rifthelm-core.md, Act III; tide.js) ----------
   While a pilot's story has it risen (P.story.f.tide) the Riftborn cross on every visit to the Maw, are met on a fifth of
   arrivals in the Core's systems, and on one in twenty at the Hearth's edge: a Hearth power's space on the side towards the Core
   (nearer the middle than its capital). It has draws of its own: who else is met stays as it was. */
const TIDE = {maw: 1, core: 0.2, edge: 0.05};
const risen = P => !!(P && P.story && P.story.f && P.story.f.tide);
/* (ending.js: how the pilot had the Lock set) sealed, or given: no Riftborn on this side at all; bound to the pilot: a small tide in one
   season of four, at half the odds, and between them the Maw as it always was */
const SMALL = {every: 4, k: 0.5, maw: 0.75}, setAs = P => (P && P.story && P.story.s) || null;
const smallTide = (P, day) => setAs(P) == 'bind' && day != null && (F.seasonOf(day) + hash('story:tides')) % SMALL.every == 0;
const mawOdds = (P, day) => risen(P) ? TIDE.maw : setAs(P) == 'seal' || setAs(P) == 'give' ? 0 : smallTide(P, day) ? SMALL.maw : RIFTBORN.maw;
function tideOdds(P, star, owner, day) {
	const small = !risen(P) && smallTide(P, day), k = small ? SMALL.k : 1; if ((!risen(P) && !small) || star.rift) return 0; if (star.heart) return mawOdds(P, day);
	if (G.regionAt(star.x, star.y, star.z).name == 'Core') return TIDE.core * k;
	const m = owner && F.majors().find(x => x.id == owner), h = m && G.clusters().find(c => c.name == 'Hearth');
	return h && m.cluster == h.id && Math.hypot(star.x, star.y, star.z) < Math.hypot(m.star.x, m.star.y, m.star.z) ? TIDE.edge * k : 0;
}
/* those met away from the Maw: one to three of up to a medium hull */
function tideCast(star, day, P, visit, owner, add) {
	const odds = tideOdds(P, star, owner, day), r = odds ? rng(hash('tide:' + star.id + ':' + Math.floor(day) + ':' + visit)) : null; if (!r || r() >= odds) return;
	const pool = S.ships().filter(s => s.who.some(w => w == 'navy' || w == 'pirate') && SIZES.indexOf(s.size) <= 2 && s.hard.some(Boolean));
	for (let i = 0, k = 1 + Math.floor(r() * 3); i < k; i++) add({role: 'riftborn', faction: 'riftborn', ship: riftborn(pick(pool, r)), where: 'arrival', range: 8000 + r() * 5000, ai: 'attack', wing: 'r', tide: true});
}
/* (ending.js, "Give" to a syndicate) its privateers, bolder: one or two of them on one arrival in ten in a great power's space, no foes of
   the pilot who gave it the Lock's records. A draw of their own, as the tide's */
const BOLD = 0.1;
function boldCast(star, day, P, visit, owner, add) {
	if (setAs(P) != 'give' || !String(P.story.p).startsWith('syndicate:') || !owner) return;
	const id = String(P.story.p).split(':')[1], r = rng(hash('bold:' + star.id + ':' + Math.floor(day) + ':' + visit)); if (r() >= BOLD) return;
	for (let i = 0, k = 1 + Math.floor(r() * 2); i < k; i++) add({role: 'pirate', faction: id, ship: pick(hulls('pirate', 'M'), r), where: 'arrival', range: 7000 + r() * 5000, ai: 'attack', wing: 'bold', ally: true, bold: true});
}
/* the cast at a star on a day. ctx: {port (portFor result or null), visit (a count, so each arrival differs), missions} */
function cast(star, day, P, ctx) {
	ctx = ctx || {};
	const r = rng(hash('enc:' + star.id + ':' + Math.floor(day) + ':' + (ctx.visit || 0)))   /* (2026-12-26: the day's number: the clock runs, and its minutes must not change the cast) */, out = [];
	let n = 0;
	const add = (o) => { o.id = 'n' + (n++); o.provoked = false; out.push(o); return o };
	/* the Rift has only the Riftborn; some slip through the Maw to this side too */
	if (star.rift) { if (star.heart) marshalGuards(r).forEach(add); riftCast(star, r, add, star.heart ? RIFTBORN.heart : RIFTBORN.odds); hunted(star, P, r, add); return out }
	if (star.heart) { riftCast(star, r, add, mawOdds(P, day)); return out }
	const capital = F.majors().find(m => m.star.id == star.id);
	const own = capital ? {owner: capital.id, contested: false} : T.ownerOf(star, day);
	const port = ctx.port;
	/* a port's patrol and traffic */
	if (port && port.owner && F.byId(port.owner).kind == 'major') {
		const k = 1 + Math.floor(r() * 2) + (capital ? 1 : 0);
		for (let i = 0; i < k; i++) add({role: 'patrol', faction: port.owner, ship: pick(hulls('navy', capital ? 'L' : 'M', port.owner), r), where: 'port', range: 3000 + r() * 4000, ai: 'patrol'});
		for (let i = 0, t = Math.floor(r() * 3); i < t; i++) add({role: 'trader', faction: port.owner, ship: pick(hulls('trader', 'L'), r), where: 'port', range: 6000 + r() * 8000, ai: 'trade'});
	}
	/* small factions where they are this season */
	let gang = null;
	for (const m of F.minors()) {
		const w = F.whereIs(m, day);
		if (w.moving || !w.site || w.site.id != star.id || !m.carrier) continue;
		const hull = m.carrier.class == 'dreadnought' ? 'tyrant' : 'bastion';
		add({role: 'flagship', faction: m.id, ship: S.ships().find(s => s.id == hull), name: m.carrier.name, where: 'arrival', range: 40000, ai: 'hold'});
		if (m.type == 'criminal') gang = m;
	}
	/* pirates */
	const odds = gang ? 0.9 : capital ? ENC.pirateOdds.capital : own.contested ? ENC.pirateOdds.contested : own.owner ? ENC.pirateOdds.claimed : ENC.pirateOdds.unclaimed;
	if (r() < odds) {
		const crew = gang || pick(F.minors().filter(m => m.type == 'criminal'), r), k = 1 + Math.floor(r() * (own.owner && !own.contested ? 2 : 3));
		for (let i = 0; i < k; i++) add({role: 'pirate', faction: crew.id, ship: pick(hulls('pirate', i == 0 && r() < 0.3 ? 'L' : 'M'), r), where: 'arrival', range: 6000 + r() * 6000, ai: 'attack', wing: 'p'});
	}
	/* war wings where the fighting is (0.7.8: an encounter, a skirmish or a battle; warFight) */
	const wf = warFight(star, day, P, ctx.visit || 0);
	if (wf) wf.start.forEach(add);
	/* what the player's war missions bring here */
	for (const m of (P && P.missions) || []) {
		if (m.star.id != star.id || m.done) continue;
		const need = NEEDS[m.type];
		if (need == 'kills') for (let i = 0; i < ENC.kills - (m.kills || 0); i++) add({role: 'navy', faction: m.against, ship: pick(hulls('navy', 'M', m.against), r), where: 'arrival', range: 9000 + r() * 4000, ai: 'attack', wing: m.against, war: m.war, mission: m.id});
		if (need == 'depot') { add({role: 'depot', faction: m.against, ship: DEPOT, where: 'arrival', range: 12000, ai: 'hold', mission: m.id}); add({role: 'navy', faction: m.against, ship: pick(hulls('navy', 'S', m.against), r), where: 'arrival', range: 11000, ai: 'patrol', wing: m.against, war: m.war}) }
	}
	tideCast(star, day, P, ctx.visit || 0, own.contested ? null : own.owner, add);
	if (!capital) boldCast(star, day, P, ctx.visit || 0, own.contested ? null : own.owner, add);
	return out;
}

/* ---------- (0.7.8) the fights in a contested system: an encounter, a skirmish or a battle ----------
   An encounter: a few light ships a side (XS to M), close together, and no more come. A skirmish: half a dozen a side
   up to L, spread over a few km, and a wave or two more dropping out of hyperspace as it goes on. A battle: twenty and
   more a side, up to XL and perhaps a capital ship each, in groups spread over 20 km, kept above 40 ships in all by
   reinforcements jumping in. Where the front is being fought over the bigger fights are likelier; where it is quiet
   (a third of the days it is) mostly encounters, and never a battle. */
const WARFIGHT = {
	odds: {fighting: {encounter: 0.35, skirmish: 0.4, battle: 0.25}, quiet: {encounter: 0.75, skirmish: 0.25, battle: 0}, quietDays: 0.35},
	/* (the owner's notes, 2026-12-30: "Encounters are restricted to XS & S ships", "Skirmishes are restricted to L, M, S, & XS ships",
	   "Battles are open to all ship classes", and "Conflict zone class restrictions only apply to NPCs, not players." The shares are *start*) */
	encounter: {start: [2, 3], mix: {XS: 0.45, S: 0.55}, sep: 3000, spread: 500, centre: 14000, waves: [0, 0]},
	skirmish: {start: [5, 7], mix: {XS: 0.15, S: 0.3, M: 0.35, L: 0.2}, sep: 5000, spread: 2500, centre: 17000, waves: [1, 3], first: 50, every: [45, 75], wave: [2, 3], cap: 9},
	battle: {start: [20, 23], mix: {XS: 0.1, S: 0.2, M: 0.3, L: 0.25, XL: 0.15}, capital: 0.6, sep: 9000, spread: 7000, groups: 5, centre: 24000, waves: [4, 6], first: 40, every: [40, 70], wave: [3, 6], cap: 25, keep: 40}};
/* a navy hull of this size from this power's own yards (or anyone's, if it builds none) */
/* the classes the computer sends to a conflict zone of this size; a player may bring any, and orbital strikes are shown and
   allowed only where they are (the owner: "Conflict zones only show/allow orbital strikes for skirmishes & battles") */
const fightClasses = size => WARFIGHT[size] ? Object.keys(WARFIGHT[size].mix).concat(WARFIGHT[size].capital ? ['Capital'] : []) : [];
const fightStrikes = size => size == 'skirmish' || size == 'battle' || size == 'assault';
function warHull(side, size, r) { const all = S.ships().filter(h => h.who.includes('navy') && h.size == size), own = all.filter(h => h.maker == side); return pick(own.length ? own : all, r) }
function mixPick(mix, r) { let x = r(); for (const k in mix) { x -= mix[k]; if (x < 0) return k } return Object.keys(mix).pop() }
const between = (a, r) => a[0] + Math.floor(r() * (a[1] - a[0] + 1));
/* the fight at a contested star on a day (null: none). Positions (`off`) are metres from the fight's centre, which the
   game puts ahead of where you arrive; side A's ships face side B's. Waves: {at (s after arrival), side, ships} */
function warFight(star, day, P, visit) {
	if (star.rift || star.heart || F.majors().some(m => m.star.id == star.id)) return null;
	const own = T.ownerOf(star, day); if (!own.contested || !own.war) return null;
	const w = F.wars().find(x => x.id == own.war); if (!w) return null;
	const r = rng(hash('war:' + star.id + ':' + Math.floor(day) + ':' + visit)), h = F.contestedHolder(T.at(star), day, P && P.warEvents);
	if (!h.fighting && r() >= WARFIGHT.odds.quietDays) return null;
	const odds = WARFIGHT.odds[h.fighting ? 'fighting' : 'quiet'], size = mixPick(odds, r), K = WARFIGHT[size];
	const axis = norm3([r() * 2 - 1, (r() * 2 - 1) * 0.3, r() * 2 - 1]), sides = [w.a, w.b];
	/* each side's groups: a battle's spread round several points on its half of the field */
	const groups = sides.map((side, si) => Array.from({length: K.groups || 1}, (_, g) => { const sg = si ? 1 : -1, j = K.groups ? (g - (K.groups - 1) / 2) / K.groups : 0;
		return axis.map((a, i) => a * sg * K.sep / 2 * (1 + 0.4 * (r() - 0.5)) + (i == 1 ? j * K.spread * 0.3 : (i == 0 ? -axis[2] : axis[0]) * j * K.spread)) }));
	let n = 0;
	const ship = (si, hull, g) => { const c = groups[si][g % groups[si].length], off = c.map(v => v + (r() * 2 - 1) * K.spread * (K.groups ? 0.35 : 1));
		return {role: 'navy', faction: sides[si], ship: hull, where: 'war', off, face: axis.map(a => a * (si ? -1 : 1)), range: 0, ai: 'attack', wing: sides[si], war: w.id, fight: size, wid: 'w' + (n++)} };
	const start = [];
	sides.forEach((side, si) => {
		const k = between(K.start, r);
		for (let i = 0; i < k; i++) start.push(ship(si, warHull(side, mixPick(K.mix, r), r), i));
		if (K.capital && r() < K.capital) start.push(Object.assign(ship(si, warHull(side, 'Capital', r), 0), {capital: true}));
	});
	const waves = [];
	for (let i = 0, k = between(K.waves, r), at = K.first; i < k; i++, at += between(K.every, r)) {
		const si = Math.floor(r() * 2), list = [];
		for (let j = 0, m = between(K.wave, r); j < m; j++) list.push(Object.assign(ship(si, warHull(sides[si], mixPick(K.mix, r), r), Math.floor(r() * 9)), {jumped: true}));
		waves.push({at, side: sides[si], ships: list});
	}
	return {size, war: w.id, sides, centre: K.centre, cap: K.cap || 0, keep: K.keep || 0, start, waves};
}
/* the ships of a wave that still fit: a side is kept to its cap, and a battle kept above `keep` ships in all */
function warWave(fight, wave, alive) {
	if (!fight.cap) return [];
	const mine = alive[wave.side] || 0, all = fight.sides.reduce((t, x) => t + (alive[x] || 0), 0), other = fight.sides.find(x => x != wave.side);
	if (!(alive[other] > 0)) return [];   /* nobody left to fight */
	const room = Math.max(0, fight.cap - mine, fight.keep - all);
	return wave.ships.slice(0, Math.min(wave.ships.length, room));
}
/* ---------- (0.9.28) an assault over a world (Flashpoint's plan, Part 5, item 8) ----------
   Beside the war wings: the two capital ships facing each other over the world, each with its escorts about it, and wings
   of fighters between them; more drop out of hyperspace as they fall, for as long as both ships stand. Positions (`off`)
   are metres in the fight's own axes: along the line from the attacker's ship to the defender's, up from the world, and
   across; play.js puts them over the world (orbit.js spot). Low-power mode has fewer of each. */
const ASSAULT = {sep: 13000, escorts: 2, fighters: 6, low: {escorts: 1, fighters: 4}, escort: {L: 0.8, XL: 0.2}, mix: {XS: 0.3, S: 0.45, M: 0.25}, spread: 2200, first: 30, every: [35, 60], wave: [2, 3], big: 0.2, cap: 9, lowCap: 6};
function assaultShip(a, side, ship, off, o) {
	const own = side == 'att' ? a.attacker : a.defender, sg = side == 'att' ? 1 : -1;
	return Object.assign({role: 'navy', faction: own, ship, where: 'assault', off, face: [sg, 0, 0], range: 0, ai: 'attack', wing: own, war: a.war, fight: 'assault', asn: {id: a.id, side, ship: false}}, o);
}
/* the ships there as a pilot comes to it. cls: the two capital ships' hulls (a.ships) */
function assaultFleet(a, r, low) {
	const K = low ? ASSAULT.low : ASSAULT, out = [], hull = id => S.ships().find(x => x.id == id);
	for (const side of ['att', 'def']) {
		const sg = side == 'att' ? -1 : 1, x0 = sg * ASSAULT.sep / 2, own = side == 'att' ? a.attacker : a.defender;
		out.push(assaultShip(a, side, hull(a.ships[side].cls), [x0, 0, 0], {ai: 'hold', asn: {id: a.id, side, ship: true}, cargo: []}));
		for (let i = 0; i < K.escorts; i++) out.push(assaultShip(a, side, warHull(own, mixPick(ASSAULT.escort, r), r), [x0 - sg * (1400 + 500 * r()), (r() - 0.5) * 900, (i % 2 ? 1 : -1) * (1500 + 600 * r())]));
		for (let i = 0; i < K.fighters; i++) out.push(assaultShip(a, side, warHull(own, mixPick(ASSAULT.mix, r), r), [sg * (900 + 1400 * r()), (r() - 0.5) * ASSAULT.spread * 0.8, (r() - 0.5) * 2 * ASSAULT.spread]));
	}
	return out;
}
/* reinforcements: for the side with fewer flying (either, if as many), near its own ship, up to its cap. alive: {att, def}
   (the capital ships aside). Returns {side, ships} (none: no room) */
function assaultWave(a, r, alive, low) {
	const side = alive.att == alive.def ? (r() < 0.5 ? 'att' : 'def') : alive.att < alive.def ? 'att' : 'def', sg = side == 'att' ? -1 : 1, own = side == 'att' ? a.attacker : a.defender;
	const n = Math.min(between(ASSAULT.wave, r), (low ? ASSAULT.lowCap : ASSAULT.cap) - alive[side]), ships = [];
	for (let i = 0; i < n; i++) ships.push(assaultShip(a, side, i == 0 && r() < ASSAULT.big ? warHull(own, 'L', r) : warHull(own, mixPick(ASSAULT.mix, r), r), [sg * (ASSAULT.sep / 2 - 2200 - 900 * r()), 500 + 900 * r(), (r() - 0.5) * 3000], {jumped: true}));
	return {side, ships};
}
const norm3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map(x => x / l) };

/* (ending.js, "Bind") the Riftborn keep the peace with this pilot, here: set by the game as it enters a system. Fired on, they fight */
let CALM = false;
function calm(v) { if (v !== undefined) CALM = !!v; return CALM }
/* will this ship attack the player? */
function hostile(P, npc, ctx) {
	if (npc.provoked) return true;
	if (npc.role == 'riftborn') return !CALM;
	if (npc.role == 'sentinel') return true;   /* the old defences around ruins answer to nobody living */
	if (npc.ally) return false;   /* (tide.js: a patron's ships at the Lock) */
	if (npc.role == 'marshal') return !!marshalsWant(P) && !(npc.guard && excused(P));   /* the Marshals: only the wanted */
	if (npc.role == 'trader' || npc.role == 'depot') return false;
	const rep = P.rep[npc.faction] || 0;
	if (npc.role == 'pirate') return rep < 500;
	if (R.hostile(P, npc.faction)) return true;
	/* a port's patrol arrests the wanted */
	if (npc.role == 'patrol' || npc.role == 'turret') { const c = currencyOf(npc.faction); if (c && (P.bounties[c] || 0) > 0) return true }   /* (0.3.11: and a forward base's turrets) */
	/* a war mission against them makes you their enemy in that system */
	if (npc.mission) return true;
	/* (0.9.32) and orbital cover, in the assault it covers */
	if (npc.asn && coverFor(P, npc.asn.id).some(m => m.against == npc.faction)) return true;
	return false;
}
/* is this NPC an enemy of that one? (the player is {player: true}) */
function enemies(a, b, P) {
	if (b.player) return hostile(P, a);
	if (a.player) return hostile(P, b);
	if ((a.role == 'riftborn') != (b.role == 'riftborn')) return a.role != 'depot' && b.role != 'depot';
	if (a.role == 'depot' || b.role == 'depot' || a.role == 'sentinel' || b.role == 'sentinel' || a.role == 'flagship' && b.role == 'flagship') return false;
	if (a.role == 'pirate' || b.role == 'pirate') return (a.role == 'pirate') != (b.role == 'pirate');
	if (a.faction == b.faction) return false;
	const fa = F.byId(a.faction), fb = F.byId(b.faction);
	return !!(fa && fb && fa.kind == 'major' && fb.kind == 'major' && F.relation(a.faction, b.faction) < 0 && (a.war || b.war));
}

/* the player destroyed an NPC: reputation, bounty (theirs, or yours), war effort, mission progress. ctx: {star, day,
   own: ownerOf result} */
function killed(P, npc, ctx) {
	/* police ships (a port's patrol, or the Marshals): counted for the Marshals */
	if (npc.role == 'patrol' || npc.role == 'marshal') { const d = ctx && ctx.day != null ? ctx.day : P.day || 0; P.policeKills = ((P.policeKills || []).filter(x => d - x < MARSHALS.window)).concat([d]) }
	const day = ctx.day, star = ctx.star, own = ctx.own || {}, msg = [], pay = [];
	const f = F.byId(npc.faction), value = npc.ship.value || 0;
	if (npc.wasHostile == null) npc.wasHostile = !npc.provokedByPlayer && hostile(P, npc);
	/* a warrant scan pays the bounties every jurisdiction has on them */
	const warrant = npc.scanned && npc.scanned.warrant && npc.wanted;
	if (npc.role == 'sentinel') msg.push(npc.rift ? 'A Precursor guardian falls silent' : 'An old defence falls silent');
	else if (npc.role == 'riftborn') msg.push('A Riftborn ship breaks apart: what it carried is the Rift\'s');
	else if (npc.role == 'marshal') msg.push('A Marshal ship destroyed. The Marshals count it against you: ' + policeKills(P, day) + ' police ship' + (policeKills(P, day) == 1 ? '' : 's') + ' in ' + MARSHALS.window + ' days');
	else if (npc.role != 'pirate' && npc.wanted && npc.role != 'depot') {
		/* a wanted ship: no crime to kill it; its bounty is paid if you scanned the warrant */
		if (warrant) { const got = Ca.reward(P, npc.wanted.amount); P.wallet[npc.wanted.code] = (P.wallet[npc.wanted.code] || 0) + got; pay.push({code: npc.wanted.code, amount: got}); msg.push('Warrant claimed: ' + got.toLocaleString('en') + ' ' + npc.wanted.code) }
		else msg.push('They were wanted: no crime. (A warrant scan first would have paid their bounty.)');
	}
	else if (npc.role == 'pirate') {
		if (warrant) { const extra = Ca.reward(P, Math.round(npc.wanted.amount * 0.5)); P.wallet[npc.wanted.code] = (P.wallet[npc.wanted.code] || 0) + extra; msg.push('Warrants from other jurisdictions: ' + extra.toLocaleString('en') + ' ' + npc.wanted.code) }
		const owner = own.owner || P.origin, code = currencyOf(owner) || currencyOf(P.origin), amount = Ca.reward(P, Math.round(Math.max(50, value * ENC.bountyShare) * E.rate(code, day)));   /* (0.5.6: the pilot's reward multiplier) */
		P.wallet[code] = (P.wallet[code] || 0) + amount; pay.push({code, amount});
		if (own.owner) R.act(P, 'killPirate', own.owner);
		P.rep[npc.faction] = Math.max(-1000, (P.rep[npc.faction] || 0) - ENC.gangHarm);
		msg.push('Bounty paid: ' + amount.toLocaleString('en') + ' ' + code);
	} else if (npc.war && npc.wasHostile && !npc.provokedByPlayer) {
		const w = F.wars().find(x => x.id == npc.war), forSide = w.a == npc.faction ? w.b : w.a;
		const key = own.contested ? F.contestedHolder(T.at(star), day, P.warEvents).key : (npc.mission && (P.missions.find(m => m.id == npc.mission) || {}).system);
		if (key) { R.warKill(P, w.id, key, forSide, day); msg.push('War effort for the ' + F.byId(forSide).name.replace(/^The /, '')) }
		else R.act(P, 'killShipAtWar', npc.faction);
	} else if (npc.role != 'depot') {
		/* they shot first: no bounty, but their people won't forget */
		if (npc.wasHostile && !npc.provokedByPlayer) R.act(P, 'killShipAtWar', npc.faction);
		else { R.act(P, 'killShip', npc.faction, {where: T.at(star)}); msg.push('Crime: you destroyed a ' + (f ? f.name.replace(/^The /, '') + ' ' : '') + 'ship. A bounty is on you.') }
	}
	/* missions (0.6.3: in a wing, a guest's copies of the host's shared missions are counted by the host's game, ctx.skip) */
	credit(P, npc, star.id, ctx.skip ? m => !ctx.skip.has(m.id) : null);
	return {msg, pay};
}
/* (0.6.3) an NPC destroyed at a star: the missions it counts for (those `pick` allows, if given). Returns them */
function credit(P, npc, starId, pick) {
	const out = [];
	for (const m of P.missions || []) {
		if (m.done || m.star.id != starId || (pick && !pick(m))) continue;
		if (npc.mission == m.id || (NEEDS[m.type] == 'kills' && npc.faction == m.against && npc.role != 'depot' && m.type != 'warship')) { if (NEEDS[m.type] == 'kills') m.kills = (m.kills || 0) + 1; if (NEEDS[m.type] == 'depot' && npc.role == 'depot') m.depot = true; out.push(m) }
	}
	return out;
}
/* the player fired on someone who wasn't hostile: they (and their wing) turn on you */
function provoke(npc, all) {
	for (const o of all) if (o == npc || (o.faction == npc.faction && (o.role == npc.role || o.role == 'patrol'))) { if (!o.provoked) { o.provoked = true; o.provokedByPlayer = true } }
}

/* ---------- war missions ---------- */
/* (0.9.32) assaults: the ones under way (assaults.js active), for orbital cover; here: the port's place, nearest first.
   Cover for an assault you already cover isn't offered again */
function offers(P, port, day, assaults, here) {
	if (!port || !port.owner || F.byId(port.owner).kind != 'major') return [];
	const taken = new Set((P.missions || []).map(m => m.id)), covered = new Set((P.missions || []).filter(m => m.type == 'cover' && !m.done).map(m => m.assault));
	const cover = assaults ? As().coverOffers(port.owner, day, assaults, here).filter(m => !taken.has(m.id) && !covered.has(m.assault)) : [];
	/* the war office quotes in standard units; it pays in its own coin */
	return cover.concat(F.warMissions(port.owner, day, P.warEvents).filter(m => !taken.has(m.id)).slice(0, 5)).map(m => Object.assign({}, m, {reward: Math.round(m.reward * E.rate(m.currency, day))}));
}
function missionStar(m) { const w = F.wars().find(x => x.id == m.war), s = w && w.systems.find(x => x.id == m.system); return s ? {id: s.id, name: s.name, at: s.at} : null }
function accept(P, m, day) {
	P.missions = P.missions || [];
	if (P.missions.filter(x => !x.done).length >= ENC.maxMissions) return {ok: false, why: 'You can hold three war missions at once.'};
	const star = missionStar(m); if (!star) return {ok: false, why: 'That front has moved.'};
	const need = NEEDS[m.type];
	if (need == 'deliver' && (P.cargo.Munitions || 0) < ENC.supplyTons) return {ok: false, why: 'Load ' + ENC.supplyTons + ' t of Munitions first.'};
	/* (port: where it ends; null: any port at the star, as munitions deliveries are) */
	const x = Object.assign({}, m, {star, port: null, accepted: day, due: m.type == 'cover' && Number.isFinite(m.ends) ? Math.min(m.ends, day + ENC.missionDays) : day + ENC.missionDays, kills: 0, stay: 0, depot: false, done: false}, m.type == 'cover' ? {held: 0} : {});
	P.missions.push(x);
	return {ok: true, mission: x};
}
/* what's left to do */
function need(m) {
	if (m.kind == 'prologue') return m.need;
	if (m.kind == 'waste') return Wk().need(m);
	if (m.kind == 'distress') return (isNode ? require('./distress.js') : root.RiftDistress).need(m);
	if (m.kind == 'recovery') return (isNode ? require('./recovery.js') : root.RiftRecovery).need(m);
	if (m.kind == 'surface') return (isNode ? require('./contracts.js') : root.RiftContracts).need(m);
	const k = NEEDS[m.type];
	if (k == 'kills') return Math.max(0, ENC.kills - m.kills) + ' ' + F.byId(m.against).name.replace(/^The /, '') + ' ship' + (ENC.kills - m.kills == 1 ? '' : 's') + ' to destroy at ' + m.star.name;
	if (k == 'stay') return 'Scan at ' + m.star.name + ': ' + Math.max(0, Math.ceil(ENC.reconTime - m.stay)) + ' s in the system';
	if (k == 'depot') return 'Destroy the depot at ' + m.star.name;
	if (k == 'hold') { const C = As().COVER, left = Math.max(0, Math.ceil(C.hold - (m.held || 0))); return 'Hold the orbit over ' + m.world + ' at ' + m.star.name + ' for the ' + F.byId(m.issuer).name.replace(/^The /, '') + ': ' + Math.round(C.mark * 100) + '% of it or more, ' + left + ' s more in the fight' }
	if (m.type == 'excavation') return 'Excavate the ruin field on ' + m.planet + ' at ' + m.star.name + ': survey three of its structures from the ground and open its vault';
	if (k == 'surveyed') return 'Survey ' + m.planet + ' at ' + m.star.name + ': fly within 6 radii with it targeted, for 12 s';
	return 'Deliver ' + ENC.supplyTons + ' t of Munitions to a port at ' + m.star.name;
}
/* progress that isn't a kill: time in a system, docking with munitions */
function tick(P, starId, dt, docked) {
	for (const m of P.missions || []) {
		if (m.done || m.star.id != starId) continue;
		if (NEEDS[m.type] == 'stay') m.stay += dt;
		if (NEEDS[m.type] == 'deliver' && m.kind != 'waste' && m.kind != 'surface' && docked && (P.cargo.Munitions || 0) >= ENC.supplyTons) { P.cargo.Munitions -= ENC.supplyTons; if (!P.cargo.Munitions) delete P.cargo.Munitions; m.delivered = true }
	}
	if (docked && (P.missions || []).some(m => m.kind == 'waste')) Wk().deliver(P, starId);   /* (a surface contract's load is contracts.js's to take: deliverAt) */
}
/* (0.9.32) orbital cover: the cover missions in hand for an assault */
const coverFor = (P, id) => ((P && P.missions) || []).filter(m => m.type == 'cover' && !m.done && m.assault == id);
/* dt seconds in the assault's fight, the orbit's control c (the attacker's way): each cover mission for it counts them while
   its side holds the mark. Returns those held long enough now */
function cover(P, a, c, dt) {
	const C = As().COVER, out = [];
	for (const m of coverFor(P, a.id)) { if (As().coverSeen(a, m.issuer, c) < C.mark - 1e-9 || m.held >= C.hold) continue; m.held = Math.min(C.hold, (m.held || 0) + dt); if (m.held >= C.hold) out.push(m) }
	return out;
}
/* the assault won while you fly in it: the winner's cover is held (its orbit is all theirs). Returns those */
function coverWon(P, a, winner) { const C = As().COVER, out = coverFor(P, a.id).filter(m => m.issuer == winner && (m.held || 0) < C.hold); for (const m of out) m.held = C.hold; return out }
const complete = m => NEEDS[m.type] == 'hold' ? (m.held || 0) >= As().COVER.hold : NEEDS[m.type] == 'surveyed' ? !!m.surveyed : NEEDS[m.type] == 'kills' ? m.kills >= goal(m) : NEEDS[m.type] == 'stay' ? m.stay >= ENC.reconTime : NEEDS[m.type] == 'depot' ? m.depot : !!m.delivered;
/* finished missions pay and play into the war; late ones fail. Returns [{mission, ok, text}] */
function settle(P, day) {
	const out = [];
	for (const m of P.missions || []) {
		if (m.done) continue;
		if (complete(m)) {
			/* war missions play into the front; exploration contracts are paid and please the issuer */
			const paid = Ca.reward(P, m.reward); let got; if (m.war) got = R.warEffort(P, m, day).rep; else { got = m.issuer ? R.act(P, 'mission', m.issuer) : {}; P.wallet[m.currency] = (P.wallet[m.currency] || 0) + paid }
			/* (0.9.62) flying your commission's colours: a tenth more, with its power */
			const pb = R.paintBonus && R.paintBonus(P, (got || {})[m.issuer] || 0), pn = pb && F.byId(pb.power);
			if (m.by && Wk()) Wk().finished(P, m, day);   /* (no power's: nobody's standing moves) */
			m.done = true; out.push({mission: m, ok: true, text: 'Mission complete: ' + m.text + '. Paid ' + paid.toLocaleString('en') + ' ' + m.currency + (pb ? '. +' + pb.rep + ' with the ' + pn.name.replace(/^The /, '') + ' for flying its colours' : ''), paintBonus: pb || undefined});
		}
		else if (day > m.due) { if (m.issuer) R.act(P, 'missionFailed', m.issuer); m.done = true; out.push({mission: m, ok: false, text: 'Mission failed: ' + m.text}) }
	}
	P.missions = (P.missions || []).filter(m => !m.done);
	return out;
}

const RiftEncounters = {fightClasses, fightStrikes, ASSAULT, assaultFleet, assaultWave, WARFIGHT, warFight, warWave, MARSHALS, bountySU, policeKills, marshalsWant, excused, TIDE, risen, tideOdds, smallTide, mawOdds, calm, marshalShip, marshalWing, marshalGuards, RIFTBORN, riftborn, raiders, ENC, NEEDS, DEPOT, cast, hostile, enemies, killed, credit, provoke, offers, missionStar, accept, need, tick, complete, settle, coverFor, cover, coverWon};
if (isNode) module.exports = RiftEncounters; else root.RiftEncounters = RiftEncounters;
})(typeof window != 'undefined' ? window : this);
