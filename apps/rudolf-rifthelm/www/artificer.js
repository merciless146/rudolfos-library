/* ===== Rifthelm: the artificer (docs/plan-rifthelm-crafting.md, Parts 1 to 3) =====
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
   - For which ship: a core module is made to the size of the ship flown or of any stored at that port (fitters), so a
     freighter can bring the goods for a scout. A Precursor ship takes the ship flown in part-exchange, or the old one is
     stored there (ctx.keep).
   - Upgrades (outfit.js UP): a module fitted to the ship flown or stored at that port made a little stronger, a step at a
     time, for goods and a fee; no blueprint. How many steps by the level here (UPS) and the module's grade.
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
/* the steps an artificer of each level can take a module to, and Precursor work */
const UPS = {3: [2, 0], 4: [4, 2], 5: [5, 3]};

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
   in words, or null, keep: for a ship, why the old one cannot be stored here, or null}. ctx: {level, hull (the hull flown),
   size (a core module's, for another ship than the one flown), held (t in the hold)} */
function quote(P, bp, ctx) {
	const size = isCore(bp) ? ctx.size || O.layout(ctx.hull).coreSize : bp.size, rc = O.recipe(bp, size), k = studied(P);
	const goods = Object.entries(rc.goods).map(([good, need]) => ({good, need, have: Math.floor((P.cargo || {})[good] || 0)})), short = goods.filter(g => g.have < g.need);
	let why = null, level = true;
	if (ctx.level < needs(bp)) level = false, why = WORK[needs(bp)] + ' are made at technology level ' + needs(bp) + (needs(bp) < TECH.most ? ' and over.' : '.');
	else if (short.length) why = 'Still needed: ' + short.map(g => (g.need - g.have) + ' t ' + g.good).join(', ') + '.';
	else { const f = O.hullFits(bp, ctx.held); if (!f.ok) why = f.why }
	return {goods, fee: rc.fee * k, studied: k < 1, size, short: short.map(g => g.good), level, why, keep: bp.id == 'hull' && (P.hangar || []).length >= Hg.HANGAR.maxShips ? 'Storage is full (' + Hg.HANGAR.maxShips + ' ships in all): your own ship can only be traded in.' : null};
}
const isCore = bp => bp.id == 'precursor' && O.CAT[bp.mod].cat == 'core';
/* the sizes a core module can be made in here: the ship flown first, then those of the ships stored at this port, smallest
   first: [{size, flown (the hull's name, or null), stored: {name: how many}}] */
function fitters(P, hull, place, day) {
	const out = [{size: O.layout(hull).coreSize, flown: hull.name, stored: {}}];
	for (const x of place ? Hg.ships(P, place, day) : []) {
		const h = S.hull(x.ship.model); if (!h) continue;
		const size = O.layout(h).coreSize; let f = out.find(q => q.size == size); if (!f) out.push(f = {size, flown: null, stored: {}});
		f.stored[h.name] = (f.stored[h.name] || 0) + 1;
	}
	return [out[0], ...out.slice(1).sort((a, b) => a.size - b.size)];
}
/* whose size it is, in words: "the Wren you are flying and the Corsair stored here" */
function whose(f) {
	const st = Object.entries(f.stored).map(([n, k]) => k > 1 ? n + ' (' + k + ')' : n);
	return [f.flown ? 'the ' + f.flown + ' you are flying' : '', st.length ? 'the ' + st.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' stored here' : ''].filter(Boolean).join(' and ');
}
/* what it is better than, in words. f: the ships a core module is for (fitters) */
function better(bp, hull, f) {
	if (bp.id == 'hull') { const h = S.hull(bp.hull), d = h && O.derive(h); return d ? d.size + ' ' + d.role + ': hull ' + Math.round(d.hull) + ', shields ' + Math.round(d.shield) + ', hold ' + d.cargo + ' t, jump ' + d.jump.toFixed(1) + ' pc' : '' }
	if (bp.id == 'alien') return 'Adds ' + (1.5 * bp.size).toFixed(1) + ' pc to a jump; the best on sale of its size adds ' + (0.35 * bp.size * O.GRADE.A.k).toFixed(1) + ' pc';
	if (bp.id == 'phaser') return 'Lets the ship pass through a black hole\'s wormhole';
	const c = O.CAT[bp.mod]; if (c.weapon) return c.text.replace(/: Precursor work$/, '');
	return (isCore(bp) ? 'For ' + whose(f || fitters({}, hull)[0]) + ', size ' + (f ? f.size : O.layout(hull).coreSize) + ' · ' : '') + Math.round((O.GRADE.P.k / O.GRADE.A.k - 1) * 100) + '% stronger than grade A';
}
/* make blueprint j of the pilot's. at: system()'s answer; ctx: {port (where the pilot is docked), hull, held, place
   (hangar.js placeOf), day, pay (feeSU => trade.js pay's answer), size (a core module's: one of fitters', else the flown
   ship's), keep (a Precursor ship: store the old one here, {stored: its record}, the cargo coming along; else the caller
   trades it in), state (the flown ship's, for storing it)}. Nothing is taken unless all of it can be */
function make(P, j, at, ctx) {
	const bp = (P.blueprints || [])[j]; if (!bp) return {ok: false, why: 'No such blueprint.'};
	if (!here(at, ctx.port)) return {ok: false, why: 'No artificer works at this port.'};
	if (isCore(bp) && ctx.size && !fitters(P, ctx.hull, ctx.place, ctx.day).some(f => f.size == ctx.size)) return {ok: false, why: 'You have no ship of size ' + ctx.size + ' here.'};
	const q = quote(P, bp, {level: at.level, hull: ctx.hull, size: ctx.size, held: ctx.held}), keep = bp.id == 'hull' && ctx.keep;
	if (q.why || (keep && q.keep)) return {ok: false, why: q.why || q.keep};
	const r = O.build(P, bp, fee => ctx.pay(fee * studied(P)), {coreSize: ctx.size || O.layout(ctx.hull).coreSize, held: ctx.held});
	if (!r.ok) return r;
	if (q.studied) P.study--;
	if (r.module && ctx.place) { r.module.at = Object.assign({}, ctx.place); r.module.ready = 0 }
	if (keep) {
		const st = Hg.storeShip(P, ctx.state || {}, ctx.place, ctx.day).item; st.cargo = {}; st.cost = {};   /* (the cargo comes along) */
		P.ship = {model: r.hull, build: P.ship.build, sensors: P.ship.sensors}; r.stored = st;
	}
	return Object.assign(r, {name: O.bpName(bp)});
}

/* ---- upgrades (the plan's Part D) ---- */
/* the level step n of a module needs */
const upLevel = (m, n) => [3, 4, 5].find(l => UPS[l][m.grade == 'P' ? 1 : 0] >= n) || TECH.most;
/* what can be upgraded here, like ones together: [{key (the first one's place: 'core:power', 'internal:2', 'external:0',
   'stored:5'), m, n (how many), fitted}], those fitted first, in the order of their slots */
function upgradable(P, place, day) {
	const out = [], fit = P.ship.fit || {}, add = (key, m, fitted) => {
		if (!O.canUp(m) || (m.sv > 0 && m.sv < 1)) return;   /* (one salvaged from a wreck is made whole first) */
		const q = out.find(x => x.fitted == fitted && x.m.id == m.id && x.m.size == m.size && x.m.grade == m.grade && O.upOf(x.m) == O.upOf(m)); if (q) q.n++; else out.push({key, m, n: 1, fitted});
	};
	for (const k in fit.core || {}) add('core:' + k, fit.core[k], true);
	for (const c of ['internal', 'external']) (fit[c] || []).forEach((m, i) => add(c + ':' + i, m, true));
	for (const x of place ? Hg.modulesAt(P, place, day) : []) add('stored:' + x.j, x.m, false);
	return out;
}
/* a module's next step: {n, next (the module with it), done (it has all it can take), goods, fee (SU), short, level (high
   enough here), why: what is missing, in words, or null}. ctx: {level, hull (for the power of one that is fitted), fit} */
function upQuote(P, x, ctx) {
	const m = x.m, n = O.upOf(m) + 1, next = Object.assign({}, m, {up: n});
	if (n > O.mostUp(m)) return {n: n - 1, next: null, done: true, goods: [], fee: 0, short: [], level: true, why: 'It has all the steps it can take.'};
	const goods = Object.entries(O.upGoods(m, n)).map(([good, need]) => ({good, need, have: Math.floor((P.cargo || {})[good] || 0)})), short = goods.filter(g => g.have < g.need), at = upLevel(m, n);
	let why = null; const level = ctx.level >= at;
	if (!level) why = 'Step ' + n + ' is made at technology level ' + at + (at < TECH.most ? ' and over.' : '.');
	else if (x.fitted && m.id != 'power') { const w = O.power(ctx.hull, put(ctx.fit, x.key, next)); if (!w.ok) why = 'Not enough power: it would draw ' + w.draw.toFixed(1) + ' of ' + w.out.toFixed(1) + ' MW. Upgrade the power plant, or fit a better one, first.' }
	const power = !!why && level;
	if (!why && short.length) why = 'Still needed: ' + short.map(g => (g.need - g.have) + ' t ' + g.good).join(', ') + '.';
	return {n, next, done: false, goods, fee: O.upFee(m, n), short: short.map(g => g.good), level, power, why};
}
/* a fit with the module at key changed */
function put(fit, key, m) { const [c, k] = key.split(':'), f = Object.assign({}, fit); f[c] = c == 'core' ? Object.assign({}, fit.core, {[k]: m}) : fit[c].map((q, i) => i == +k ? m : q); return f }
/* take the module at key a step further. ctx: as make's: {port, hull, place, day, pay}. Nothing is taken unless all of it
   can be. Returns {ok, module, fitted, paid} */
function upgrade(P, key, at, ctx) {
	if (!here(at, ctx.port)) return {ok: false, why: 'No artificer works at this port.'};
	const x = find(P, key, ctx.place, ctx.day); if (!x) return {ok: false, why: 'That module can\'t be upgraded here.'};
	const q = upQuote(P, x, {level: at.level, hull: ctx.hull, fit: P.ship.fit}); if (q.why) return {ok: false, why: q.why};
	const p = ctx.pay(q.fee); if (!p.ok) return {ok: false, why: 'Not enough ' + p.code + ' for the artificer\'s fee.'};
	for (const g of q.goods) { P.cargo[g.good] -= g.need; if (!P.cargo[g.good]) { delete P.cargo[g.good]; if (P.cost) delete P.cost[g.good] } }
	if (x.fitted) P.ship.fit = put(P.ship.fit, key, q.next); else P.stored[+key.split(':')[1]] = q.next;
	return {ok: true, module: q.next, fitted: x.fitted, paid: p};
}
/* the module at a key, if it is here and can be upgraded */
function find(P, key, place, day) {
	const [c, k] = String(key).split(':'), fit = P.ship.fit || {}, st = c == 'stored', m = st ? (place ? Hg.modulesAt(P, place, day) : []).filter(x => x.j == +k).map(x => x.m)[0] : c == 'core' ? (fit.core || {})[k] : c == 'internal' || c == 'external' ? (fit[c] || [])[+k] : null;
	return m && O.canUp(m) && !(m.sv > 0 && m.sv < 1) ? {key, m, n: 1, fitted: !st} : null;
}

/* is the pilot, docked at this port, where the artificer is? */
const here = (at, port) => !!at && at.artificer && !!port && (port.id || 'orbital') == (at.main.id || 'orbital');

const RiftArtificer = {WORK, UPS, upLevel, upgradable, upQuote, upgrade, TECH, FROM, mainPort, levelOf, system, here, needs, makes, isCore, fitters, whose, studied, quote, better, make};
if (isNode) module.exports = RiftArtificer; else root.RiftArtificer = RiftArtificer;
})(typeof window != 'undefined' ? window : globalThis);
