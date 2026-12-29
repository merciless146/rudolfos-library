/* ===== Rifthelm: where a player stands (docs/plan-rifthelm.md, "Reputation and alignment").
   - Origin: a new player picks a great power to come from. They start at its home world, with its currency, a ship
     of its species' build, and standing that follows their people's friendships and feuds.
   - Reputation: one number per faction, -1000 to 1000, in five steps (Hostile, Unfriendly, Neutral, Friendly,
     Allied). What a player does to a faction changes it; the news spreads: that faction's allies feel it the same
     way, its enemies the other way, and small factions by their own stance.
   - Alignment: where reputation says a player's loyalties lie: the great power they lean to most, how far, and a
     second axis from lawful to outlaw (bounties earned against crimes committed).
   - War: what a player does in a war (missions, kills in contested systems) is kept as dated war effort, which the
     front plays through season by season. A player Friendly with a great power may take a commission with it; their
     war effort then counts double for that side, and its enemies treat them as a combatant.
   - Standing drifts slowly back towards where the player started (5% of the gap a season), so old deeds fade.
   - Crimes in a power's space earn a bounty in its currency.
   The state is plain data, kept in the save. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const F = isNode ? require('./factions.js') : root.RiftFactions, E = isNode ? require('./economy.js') : root.RiftEconomy, Ca = isNode ? require('./career.js') : root.RiftCareer;
const TIERS = [[-1000, 'Hostile'], [-500, 'Unfriendly'], [-100, 'Neutral'], [100, 'Friendly'], [500, 'Allied']];
const tier = v => TIERS.filter(([lo]) => v >= lo).pop()[1];
const clamp = v => Math.max(-1000, Math.min(1000, v));

/* what actions do, to the faction they are aimed at (+ helps it, - harms it) */
const ACTIONS = {
	trade: {rep: 2, lawful: 0},              /* buying or selling at its stations (per 1,000 SU) */
	mission: {rep: 30, lawful: 1},           /* a mission done for it */
	missionFailed: {rep: -20, lawful: 0},
	warMission: {rep: 45, lawful: 1},        /* a war mission for it (the other side feels it as harm) */
	killPirate: {rep: 8, lawful: 2},         /* destroying a criminal ship in its space */
	killShip: {rep: -60, lawful: -3},        /* destroying one of its ships */
	killShipAtWar: {rep: -25, lawful: 0},    /* the same, in a contested system, for a side at war with it */
	smuggle: {rep: -15, lawful: -2},
	raidConvoy: {rep: -40, lawful: -4},
	scanRuins: {rep: 10, lawful: 0},         /* surveys sold to it */
	rescue: {rep: 25, lawful: 1},
	defendPort: {rep: 20, lawful: 1},
	recorder: {rep: 15, lawful: 1},          /* (L4.6) a lost ship's flight recorder returned to its people */
	recorderSold: {rep: -25, lawful: -3},    /* and one sold where nobody asks */
	rescueLate: {rep: -10, lawful: 0},       /* (salvage.js) someone from an escape pod handed over long overdue */
	warrant: {rep: 8, lawful: 2},            /* and one it wanted, handed to its law */
	returnFind: {rep: 20, lawful: 1}};      /* (L4.3) an inscription from a ruin in its space, returned */      /* (0.6.6) a raid on one of its surface ports driven off with your help */

/* the cheapest jump-capable ship from home yards that sells for under 100,000 SU; else the independent Wren */
function starter(o) {
	const S = typeof module != 'undefined' ? require('./ships.js') : root.RiftShips;
	if (!S) return 'wren';
	const own = S.ships().filter(s => s.maker == o.id && s.jump > 0 && s.priceSU[1] <= 100000).sort((a, b) => a.value - b.value)[0];
	return own ? own.id : 'wren';
}
/* a new player, from the great power they choose */
function newPlayer(originId, opts) {
	const o = F.byId(originId);
	if (!o || o.kind != 'major') throw new Error('choose one of the great powers');
	const rep = {};
	for (const m of F.majors()) rep[m.id] = m.id == o.id ? 350 : F.relation(o.id, m.id) > 0 ? 150 : F.relation(o.id, m.id) < 0 ? -150 : 0;
	for (const m of F.minors()) rep[m.id] = m.type == 'criminal' ? (m.sponsor == o.id ? 0 : -200) : (m.parent == o.id ? 100 : 0);
	return {v: 1, origin: o.id, species: o.species.name, start: Object.assign({}, rep), rep, lawful: 0, bounties: {}, commission: null, warEvents: [], day: 0,
		/* money worth 20,000 SU in the home currency, and a starter ship from home yards (an independent shuttle if
		   they build none small enough) */
		wallet: {[o.currency.code]: Math.round(((opts && opts.credits) || 20000) * E.rate(o.currency.code, 0))}, at: {star: o.star.id, home: o.home.name},
		ship: {build: o.species.build, sensors: o.species.sight, model: starter(o)}};
}
/* the news spreads: allies of the target feel it the same way (40%), enemies the other way (40%), small factions
   by their stance towards the target (25%); a commission makes harm to its enemies count for it (and against you) */
function act(P, kind, targetId, opt) {
	const A = ACTIONS[kind]; if (!A) throw new Error('no such action: ' + kind);
	const mult = (opt && opt.amount) || 1, d = A.rep * mult, out = {};
	const bump = (id, v) => { if (!v) return; P.rep[id] = clamp((P.rep[id] || 0) + v); out[id] = (out[id] || 0) + v };
	bump(targetId, d);
	const t = F.byId(targetId);
	for (const m of F.majors()) if (m.id != targetId) { const r = F.relation(targetId, m.id); if (r) bump(m.id, d * 0.4 * r) }
	for (const m of F.minors()) if (m.id != targetId) { const r = t && t.kind == 'major' ? (m.stance[targetId] || 0) : F.relation(m.id, targetId); if (r) bump(m.id, d * 0.25 * r) }
	/* criminals like crimes; the law does not */
	P.lawful = Math.max(-100, Math.min(100, P.lawful + A.lawful * mult));
	if (A.lawful < 0) for (const m of F.minors()) if (m.type == 'criminal') bump(m.id, -A.lawful * 3 * mult);
	/* a bounty, in the currency of whoever's space it happened in */
	if (A.lawful < 0 && opt && opt.where) {
		const holder = F.claimAt(opt.where).owner, h = holder && F.byId(holder);
		if (h) P.bounties[h.currency.code] = (P.bounties[h.currency.code] || 0) + Math.round(-A.lawful * 250 * mult * E.rate(h.currency.code, P.day));
	}
	return out;
}
/* a war mission done (or a kill in a contested system): reputation, and war effort on that front, on that day
   (doubled with a commission). It counts only where the front lets it: a side can't take what it can't reach */
function warEffort(P, mission, day) {
	const double = P.commission == mission.issuer ? 2 : 1, d = day == null ? P.day : day;
	P.warEvents.push({war: mission.war, system: mission.system, side: mission.issuer, effort: mission.effort * double, day: d});
	const out = act(P, 'warMission', mission.issuer);
	/* the other side takes it as harm, on top of the spread */
	P.rep[mission.against] = clamp(P.rep[mission.against] - ACTIONS.warMission.rep * (double > 1 ? 1.5 : 1));
	if (P.wallet) P.wallet[mission.currency] = (P.wallet[mission.currency] || 0) + (Ca ? Ca.reward(P, mission.reward) : mission.reward);   /* (0.5.6: the pilot's reward multiplier) */
	return {rep: out, war: mission.war, events: P.warEvents.length};
}
/* destroying an enemy's ship in a contested system, for a side: war effort, like a small strike */
function warKill(P, war, system, forSide, day) {
	const w = F.wars().find(x => x.id == war), enemy = w.a == forSide ? w.b : w.a;
	P.warEvents.push({war, system, side: forSide, effort: 3 * (P.commission == forSide ? 2 : 1), day: day == null ? P.day : day});
	return act(P, 'killShipAtWar', enemy);
}
/* a commission: Friendly or better, and not already enlisted with one of its enemies */
function enlist(P, powerId) {
	const p = F.byId(powerId);
	if (!p || p.kind != 'major') return {ok: false, why: 'Only the great powers commission pilots.'};
	if (P.commission && F.relation(P.commission, powerId) < 0) return {ok: false, why: 'You already hold a commission with its enemy.'};
	if (P.rep[powerId] < 100) return {ok: false, why: 'The ' + p.name.replace(/^The /, '') + ' will commission only pilots it counts as Friendly.'};
	P.commission = powerId;
	/* (0.9.62, docs/plan-rifthelm-paint.md Part 4) its colours: its fleet colours yours to keep, and its service colours
	   yours to wear while you hold its commission (paints.js owns) */
	P.paints = P.paints || []; if (!P.paints.includes('fleet-' + powerId)) P.paints.push('fleet-' + powerId);
	return {ok: true};
}
/* (0.9.62) flying your commission's colours (its service or its fleet colours, while you hold it): every mission you
   complete and every battle you win earns its power a further tenth of the reputation it earned (with the mission's
   issuer, or a war mission's worth for a battle won for it, which earns none of its own). Returns {power, rep}, or null */
const PAINT_BONUS = 0.1;
function wearsColours(P) { const c = P && P.commission, p = P && P.ship && P.ship.paint; return !!c && (p == 'service-' + c || p == 'fleet-' + c) }
function paintBonus(P, earned) {
	if (!wearsColours(P) || !(earned > 0)) return null;
	const c = P.commission, v = Math.round(earned * PAINT_BONUS * 10) / 10; P.rep[c] = clamp((P.rep[c] || 0) + v);
	return {power: c, rep: v};
}
/* standing drifts back towards the start: 5% of the gap per season */
function age(P, days) {
	const k = 1 - Math.pow(0.95, days / F.SEASON_DAYS);
	for (const id in P.rep) P.rep[id] = clamp(P.rep[id] + (P.start[id] - P.rep[id]) * k);
	P.day += days;
}
/* where a player's loyalties lie */
function alignment(P) {
	const M = F.majors().map(m => ({id: m.id, name: m.name, rep: P.rep[m.id], tier: tier(P.rep[m.id])})).sort((a, b) => b.rep - a.rep);
	const pos = M.filter(m => m.rep > 0), total = pos.reduce((t, m) => t + m.rep, 0);
	const lean = pos.length ? {id: pos[0].id, name: pos[0].name, share: pos[0].rep / total} : null;
	return {lean, majors: M, lawful: P.lawful, axis: P.lawful > 40 ? 'lawful' : P.lawful < -40 ? 'outlaw' : 'grey', commission: P.commission,
		minors: F.minors().map(m => ({id: m.id, name: m.name, rep: P.rep[m.id], tier: tier(P.rep[m.id])}))};
}
/* will a faction's ships shoot? */
function hostile(P, factionId) { return P.rep[factionId] <= -500 || (P.commission && F.relation(P.commission, factionId) < 0) }

const RiftReputation = {TIERS, tier, ACTIONS, newPlayer, act, warEffort, warKill, enlist, age, alignment, hostile, PAINT_BONUS, wearsColours, paintBonus};
if (isNode) module.exports = RiftReputation; else root.RiftReputation = RiftReputation;
})(typeof window != 'undefined' ? window : this);
