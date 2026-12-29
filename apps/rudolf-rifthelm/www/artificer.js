/* ===== Rifthelm: the artificer (docs/plan-rifthelm-crafting.md, Part 1) =====
   A contact at a system's main port, where its technology allows, who makes the Precursors' modules, weapons and ships
   and the ruins' alien modules from the pilot's blueprints (outfit.js has the recipes; the artifact broker, who made them
   before, keeps the finds).
   - The main port: the port in space where there is one, else the port with the most people.
   - The technology level, 1 to 5, is the main port's: by the high tech in its economy and its people; a colony's by its
     own technology, so what the pilot builds counts; 5 in a Wasteland system whose port has the Precursors' own gear; 1
     at an anchorage and at the Maw. Worked out, never saved, and the same for every pilot.
   - From level 3 there is an artificer, for the alien modules; from 4 for Precursor modules and weapons too; at 5 for
     Precursor ships.
   Making takes the blueprint, the goods in the hold and the fee, at once. A module goes to storage at that port, so there
   is no artificer at a port that keeps nothing in storage.
   No drawing here: tests/rifthelm_artificer_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const E = req('economy.js', 'RiftEconomy'), T = req('travel.js', 'RiftTravel'), O = req('outfit.js', 'RiftOutfit'), Hg = req('hangar.js', 'RiftHangar'), Co = req('colonies.js', 'RiftColonies'), Ar = req('artifacts.js', 'RiftArtifacts'), S = req('ships.js', 'RiftShips');

/* *start* values. share: the high-tech share of an economy that counts in full; people: the powers of ten between which
   people count, from nothing to in full; colony: the technology (0 to 1) from which a colony's port is level 3, 4 and 5;
   alien, module, hull: the level each kind of work needs */
const TECH = {most: 5, share: 0.3, people: [3, 9], colony: [0.4, 0.5, 0.7], alien: 3, module: 4, hull: 5};
const FROM = TECH.alien;

/* the main port of a list (travel.js portsAt's shape), or null */
function mainPort(star, ports) {
	const list = ports || []; if (!list.length) return null;
	return list.find(q => !q.surface) || list.find(q => q.colony && !q.of) || list.slice().sort((a, b) => T.portPop(star, b) - T.portPop(star, a))[0];
}
/* a port's technology level, 1 to 5. tech: its colony's technology, for a colony's port */
function levelOf(star, q, tech) {
	if (!q || q.maw) return 1;
	if (Hg.services(q).precursor) return TECH.most;
	if (q.colony) return 2 + TECH.colony.filter(x => (tech || 0) >= x - 1e-9).length;
	if (q.anchorage) return 1;
	const [a, b] = TECH.people, hi = E.portEconomy(star, q).hightech || 0, n = Math.max(1, T.portPop(star, q));
	return Math.max(1, Math.min(TECH.most, 1 + Math.round(2 * Math.min(1, hi / TECH.share) + 2 * Math.min(1, (Math.log10(n) - a) / (b - a)))));
}
/* a system's: {main (its port), level, artificer (whether one works there)}; null where there is no port. P: the pilot,
   whose galaxy's colonies count */
function system(P, star, ports, day) {
	const main = mainPort(star, ports); if (!main) return null;
	const c = main.colony ? Co.worldColonyAt(P, star.id) : null, level = levelOf(star, main, c ? Co.stats(c, star, P.defence, day).tech : 0);
	return {main, level, artificer: level >= FROM && !!Hg.services(main).storage};
}
/* the level a blueprint's work needs, and what that work is called */
const needs = bp => bp.id == 'hull' ? TECH.hull : bp.id == 'precursor' ? TECH.module : TECH.alien;
const WORK = {[TECH.alien]: 'Alien modules', [TECH.module]: 'Precursor modules and weapons', [TECH.hull]: 'Precursor ships'};
/* what an artificer of a level makes, in words */
const makes = level => [TECH.alien, TECH.module, TECH.hull].filter(l => l <= level).map((l, i) => i ? WORK[l] : WORK[l].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ', and $1');

/* a studied device takes a quarter off the next making's fee (artifacts.js) */
const studied = P => (P.study || 0) > 0 ? 1 - Ar.ART.study : 1;
/* a blueprint on the artificer's list: {goods: [{good, need, have}], fee (SU, with a studied device's share off), studied,
   size (a core module's: the hull's), short: [goods missing], level (whether it is high enough here), why: what is missing,
   in words, or null}. ctx: {level, hull (the hull flown), held (t in the hold)} */
function quote(P, bp, ctx) {
	const size = isCore(bp) ? O.layout(ctx.hull).coreSize : bp.size, rc = O.recipe(bp, size), k = studied(P);
	const goods = Object.entries(rc.goods).map(([good, need]) => ({good, need, have: Math.floor((P.cargo || {})[good] || 0)})), short = goods.filter(g => g.have < g.need);
	let why = null, level = true;
	if (ctx.level < needs(bp)) level = false, why = WORK[needs(bp)] + ' are made at technology level ' + needs(bp) + (needs(bp) < TECH.most ? ' and over.' : '.');
	else if (short.length) why = 'Still needed: ' + short.map(g => (g.need - g.have) + ' t ' + g.good).join(', ') + '.';
	else { const f = O.hullFits(bp, ctx.held); if (!f.ok) why = f.why }
	return {goods, fee: rc.fee * k, studied: k < 1, size, short: short.map(g => g.good), level, why};
}
const isCore = bp => bp.id == 'precursor' && O.CAT[bp.mod].cat == 'core';
/* what it is better than, in words */
function better(bp, hull) {
	if (bp.id == 'hull') { const h = S.hull(bp.hull), d = h && O.derive(h); return d ? d.size + ' ' + d.role + ': hull ' + Math.round(d.hull) + ', shields ' + Math.round(d.shield) + ', hold ' + d.cargo + ' t, jump ' + d.jump.toFixed(1) + ' pc' : '' }
	if (bp.id == 'alien') return 'Adds ' + (1.5 * bp.size).toFixed(1) + ' pc to a jump; the best on sale of its size adds ' + (0.35 * bp.size * O.GRADE.A.k).toFixed(1) + ' pc';
	if (bp.id == 'phaser') return 'Lets the ship pass through a black hole\'s wormhole';
	const c = O.CAT[bp.mod]; if (c.weapon) return c.text.replace(/: Precursor work$/, '');
	return (isCore(bp) ? 'Made for the ship you are flying, size ' + O.layout(hull).coreSize + ' · ' : '') + Math.round((O.GRADE.P.k / O.GRADE.A.k - 1) * 100) + '% stronger than grade A';
}
/* make blueprint j of the pilot's. at: system()'s answer; ctx: {port (where the pilot is docked), hull, held, place
   (hangar.js placeOf), pay (feeSU => trade.js pay's answer)}. Nothing is taken unless all of it can be */
function make(P, j, at, ctx) {
	const bp = (P.blueprints || [])[j]; if (!bp) return {ok: false, why: 'No such blueprint.'};
	if (!here(at, ctx.port)) return {ok: false, why: 'No artificer works at this port.'};
	const q = quote(P, bp, {level: at.level, hull: ctx.hull, held: ctx.held}); if (q.why) return {ok: false, why: q.why};
	const r = O.build(P, bp, fee => ctx.pay(fee * studied(P)), {coreSize: O.layout(ctx.hull).coreSize, held: ctx.held});
	if (!r.ok) return r;
	if (q.studied) P.study--;
	if (r.module && ctx.place) { r.module.at = Object.assign({}, ctx.place); r.module.ready = 0 }
	return Object.assign(r, {name: O.bpName(bp)});
}

/* is the pilot, docked at this port, where the artificer is? */
const here = (at, port) => !!at && at.artificer && !!port && (port.id || 'orbital') == (at.main.id || 'orbital');

const RiftArtificer = {TECH, FROM, mainPort, levelOf, system, here, needs, makes, studied, quote, better, make};
if (isNode) module.exports = RiftArtificer; else root.RiftArtificer = RiftArtificer;
})(typeof window != 'undefined' ? window : globalThis);
