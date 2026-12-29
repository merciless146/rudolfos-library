/* ===== Rifthelm: rival salvagers and relic hunters (L4.7; docs/plan-rifthelm-sites.md, "Rival salvagers") =====
   Others go to crash sites too. The model alone: whether a crew is at a site on a day, whose it is, what it flies, how it takes
   to this pilot, and how fast it works. play.js lands them, lets them work, and turns them on the pilot.
   - At a fresh wreck: one day in five while it is under RV.new days old, three in five until RV.old. After that others have
     stripped it: only its recorder is left (picked()).
   - Whose: a licensed crew (Greyhook's, working for the power that holds the system), nomads, or a gang's. A gang's crew that
     means harm is a pirate like any other; one that does not is a salvager until it is fired on.
   - Relic hunters: a gang's crew on a plaza of a ruin nobody has surveyed, in the Glow or where no power holds, 15 visits in
     a hundred. None in the Rift: only the Riftborn are there.
   - Their manner goes by the pilot's standing with them (the owner, 2026-12-28: "with rival salvager friendliness/hostility
     depending on the pilot's faction/power reputation. Hostile rival salvagers will attack the player on site, where neutral or
     friendly ones will usually remain so unless attacked first"):
       hostile   Hostile with them, wanted by them, or in their enemy's service (for a gang: anything under Neutral): attack
       wary      Unfriendly: they say so, and attack a pilot who touches what they have claimed
       neutral   work beside the pilot; one crew in eight takes it badly when the pilot helps himself to their wreck
       friendly  never turn, and leave the hull to a pilot who has come for it
   - The claim: whoever landed by the wreck first. A pilot down first is left alone with it.
   Pure functions on plain data: tests/rifthelm_rivals_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), S = req('ships.js', 'RiftShips'), R = req('reputation.js', 'RiftReputation'), W = req('wrecksites.js', 'RiftWrecks');
/* *start* values. new, old (days), odds under and over `new`; two: how often there are two ships; late: how often they come after
   the pilot does, and how long after (s); who: by the space, the share of licensed crews and of nomads (the rest a gang's);
   claim: landed this near the hull it is the pilot's (m); warn, wake: how near they speak, how near the hostile rise (m);
   can, strip: a canister every so often, the hull in so long (s); touchy: the share of neutral crews that mind; hunt: relic
   hunters' odds, how long the calm ones stay (s); from: where a late one comes from (m out, m up) */
const RV = {new: 2, old: 10, odds: [0.2, 0.6], two: 0.4, late: 0.5, wait: [20, 90], who: {claimed: [0.7, 0.1], contested: [0.3, 0.3], unclaimed: [0, 0.5]},
	claim: 300, warn: 2000, wake: 8000, can: 30, strip: 180, touchy: 0.125, hunt: {odds: 0.15, stay: 240}, from: [5000, 1300],
	hulls: {licensed: ['scavenger', 'tinker'], nomad: ['scavenger', 'tinker'], gang: ['jackal']}};
const rng = s => G.rng(G.hashStr(s)), pick = (a, r) => a[Math.floor(r() * a.length)];
const minors = type => F.minors().filter(m => m.type == type);

/* a wreck others have finished with: a fresh one, over RV.old days down. (A ship that fell in front of the pilot is not one) */
const picked = (x, day) => x.kind == 'wreck' && !x.fallen && !x.own && day - x.day >= RV.old;
/* what they took goes into the pilot's record of it, once: everything but the recorder. True when that changed something */
function strip(P, starId, x) {
	const r = W.recOf(P, starId, x); if (!r) return false; const all = (1 << W.hold(x).length) - 1, was = r.b + ':' + (r.h || 0);
	r.b |= W.STRIP | W.CORE; if (all) r.h = (r.h || 0) | all; return r.b + ':' + (r.h || 0) != was;
}
/* is anything left there worth a crew's while? r: the pilot's record, or null */
const worth = (x, r) => !W.has(r, W.STRIP) || W.holdLeft(x, r).length > 0;

/* the crew at a wreck on a day, or null: {k: 'licensed' | 'nomad' | 'gang', f, ships: [hull ids], late (s after the pilot; 0:
   already there), touchy}. ctx: {space, holder} (wrecksites.js ctxOf). The same all day */
function crew(x, day, ctx) {
	if (x.kind != 'wreck' || x.fallen || x.own || x.rift || picked(x, day) || day < x.day) return null;
	const r = rng('rivals:' + x.id + ':' + (x.seed >>> 0) + ':' + Math.floor(day)); if (r() >= RV.odds[day - x.day < RV.new ? 0 : 1]) return null;
	const who = RV.who[ctx.space] || RV.who.unclaimed, q = r(); let k = q < who[0] ? 'licensed' : q < who[0] + who[1] ? 'nomad' : 'gang';
	const h = ctx.holder && F.byId(ctx.holder); if (k == 'licensed' && !(h && h.kind == 'major')) k = 'nomad';
	return make(k, k == 'licensed' ? h.id : null, r);
}
function make(k, f, r) {
	const n = r() < RV.two ? 2 : 1, late = r() < RV.late ? RV.wait[0] + (RV.wait[1] - RV.wait[0]) * r() : 0, touchy = r() < RV.touchy;
	f = f || (pick(minors(k == 'nomad' ? 'nomad' : 'criminal'), r) || {}).id; if (!f) return null;
	return {k, f, ships: Array.from({length: n}, () => pick(RV.hulls[k], r)).filter(id => S.hull(id)), late, touchy};
}
/* relic hunters at a ruin on a visit, or null. rec: the pilot's record of the site (explore.js siteRec); star: {x, y, z, rift}. They
   are always there first: it is the plaza they want */
function hunters(site, day, visit, star, ctx, rec) {
	if (!['field', 'outlier'].includes(site.kind) || site.story != null || star.rift || star.heart || (rec && rec.b)) return null;
	if (ctx.space != 'unclaimed' && G.regionAt(star.x, star.y, star.z).name != 'Glow') return null;
	const r = rng('hunters:' + site.id + ':' + Math.floor(day) + ':' + visit); if (r() >= RV.hunt.odds) return null;
	const c = make('gang', null, r); return c && Object.assign(c, {late: 0, hunt: true});
}

/* how a crew takes to this pilot */
function manner(P, c) {
	const v = (P.rep && P.rep[c.f]) || 0, f = F.byId(c.f), code = c.k == 'licensed' && f && f.currency && f.currency.code;
	if (R.hostile(P, c.f) || (code && ((P.bounties || {})[code] || 0) > 0) || (c.k == 'gang' && v < -100)) return 'hostile';
	return v < -100 ? 'wary' : v < 100 ? 'neutral' : 'friendly';
}
/* does helping oneself to what they have claimed turn them? */
const minds = (man, c) => man == 'hostile' || man == 'wary' || (man == 'neutral' && c.touchy);
/* what they have done after t seconds on the ground: canisters taken, and the hull stripped */
const work = t => ({cans: Math.floor(t / RV.can), strip: t >= RV.strip});
/* who they are, for the pilot */
const name = (c, hull) => (c.k == 'licensed' ? 'Greyhook' : ((F.byId(c.f) || {}).name || 'Salvage').replace(/^The /, '')) + ' ' + hull.name;
const LINES = {
	hostile: ['This wreck is ours, and so is what you fly.', 'You picked the wrong wreck. Take them.', 'Nobody shares with you. Open fire.'],
	wary: ['We know who you are. This wreck is claimed: touch it and we shoot.', 'Keep your hands off. We were here first, and we don\'t like you.'],
	neutral: ['Greetings, pilot. We have this one, but there is work for two.', 'Our claim, by the book. Take what we leave and there\'s no quarrel.'],
	friendly: ['Good to see a friend out here. The hull is yours if you want it; we\'ll have what lies loose.', 'You\'re welcome beside us, pilot. Leave us the canisters and the hull is yours.'],
	yours: ['You were down first: your claim. Good hunting.', 'Beaten to it. She\'s yours, pilot.'],
	turned: ['That was ours! Take them!', 'We warned you. Open fire.'],
	done: ['That\'s us done here. Fly safe.', 'Hold\'s full. The rest is yours.'],
	hunt: ['We\'re here for the vault. Give us a few minutes, and it\'s yours.', 'The plaza\'s taken for now. There are stones enough for both of us.'],
	huntDone: ['It won\'t open for us. You try.', 'Nothing here we can carry. It\'s yours.']};
const line = (k, rnd) => pick(LINES[k], rnd || Math.random);

const RiftRivals = {RV, picked, strip, worth, crew, hunters, manner, minds, work, name, LINES, line};
if (isNode) module.exports = RiftRivals; else root.RiftRivals = RiftRivals;
})(typeof window != 'undefined' ? window : globalThis);
