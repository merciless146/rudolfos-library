/* ===== Rifthelm: raids on surface ports (docs/plan-rifthelm-landing-work.md L3.6; 0.6.6) =====
   Pirates raid surface ports, colonies' and others'. Coming within 20 km of a surface port (flying in from farther: not
   launching from it), now and then you find a raid under way: a gang's ships over the port, fighting whatever is there (its traffic, a forward base's turrets,
   you). Whether a port is raided on a day is decided by the day and the port (the same for everyone, and once a day):
   - an independent port (no holder) is raided most, a held one less, a capital system's or a great port's least; a
     forward base, with its turrets, a little more than a held port (it's on a front); a colony's by its security.
   - The raiders: two at a camp or an outpost, three at a settlement, a base or a heavy landing field, four at a
     surface starport.
   - Driven off with your help (a raider destroyed by you or your wing), the port's holder thanks you: a defence reward
     (its currency, by the raiders' number) and standing with it, on top of each raider's bounty. Driven off by the
     port alone (its turrets, its traffic), no reward.
   - Not driven off in three minutes, or left to it (you more than 25 km away), the raiders loot the port: some of its
     stock of two goods taken (its market short of them, prices up) and they leave.
   - While a raid is on, the port gives no landing clearance.
   - (the Ultra worlds plan, Part 1 item 6 and Part 9 item 4) In the Rift a colony draws the Riftborn: on a living world
     it is raided twice as often as another colony there ("due to their high value"), and anywhere in a system with a
     Wasteland world three times as often. Worked out here from the port's star and world (riftRate), so both games roll
     the same day. A colony's port in the Rift always stands in space (colonies.js canClaim), so the raid is round it there
     by the same rules; Flashpoint has no ground under it to fight on, and no other port's days are moved by it. The
     raiders there are Riftborn ships, as many as in any raid (encounters.js raiders): no bounty on them, but what they
     carry is the Rift's.
   The flight screen (play.js) places the raiders and keeps the raid; this file decides.
   (0.9.81, Flashpoint plan Part 5 item 11, "The next items" entry 5) Raids from both sides: a colony's raid is one raid on its
   day, fought from the air here and on the ground in Flashpoint (its security contracts). The galaxy record keeps both: the air
   side in world.raids (each {id, col, day, n, won, got: the loot taken}, written here, read by Flashpoint), the ground side in
   world.defence (written by Flashpoint). Whether the port is raided that day is rolled on the colony's security as it stood
   before the day (a defence that day changes neither game's answer). Each side weighs on the other:
   - beaten in the air (every raider down or gone), half as many raiders come down on the ground (rounded down; none, no
     ground battle);
   - held on the ground, a raid lost in the air takes half the loot: when the air is lost after the ground was held, half is
     taken; when the ground is held after the air was lost, half of what was taken goes back to the port's stock;
   - a port is looted once a raid: lost on both sides, the second loss takes nothing more. */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy');

const RAID = {near: 20000, keep: 25000, last: 180, alt: [1200, 2600], spread: 900,
	odds: {independent: 0.2, held: 0.08, capital: 0.04, base: 0.12, colony: [0.05, 0.3]},
	ships: {camp: 2, outpost: 2, settlement: 3, base: 3, field: 3, starport: 4}, space: {trefoil: 2, lantern: 3, geode: 3, halo: 4},   /* (space: a colony's port in space, in the Rift, by its class) */
	pay: 1500, loot: {share: [0.15, 0.35], min: 5, goods: 2},
	rift: {living: 2, wasteland: 3}};

/* the chance a surface port is raided on a day. ctx: {capital (the system is a great power's capital), security (a
   colony's, 0..1), rift (a colony's in the Rift: how many times as often, riftRate)} */
function odds(q, ctx) {
	ctx = ctx || {};
	if (q.colony) { const sec = Math.max(0, Math.min(1, ctx.security == null ? 0.35 : ctx.security)); return Math.min(1, Math.max(RAID.odds.colony[0], RAID.odds.colony[1] * (1 - sec)) * (ctx.rift > 1 ? ctx.rift : 1)) }
	if (q.kind == 'base') return RAID.odds.base;
	if (ctx.capital || q.kind == 'starport' || q.kind == 'field') return RAID.odds.capital;
	return q.owner ? RAID.odds.held : RAID.odds.independent;
}
/* is a port raided today? (the same answer all day, for everyone) */
const roll = (starId, q, day, salt) => G.rng(G.hashStr('raid:' + starId + ':' + q.id + ':' + Math.floor(day) + (salt || '')))();
/* how many times as often a colony's port is raided for where it stands in the Rift: 3 in a system with a Wasteland
   world, 2 on a living world, else 1 (and 1 anywhere in the normal galaxy). star: the star, or its id; q: the port
   (its world: q.world, or the world its id names, "surface:<world>:colony") */
const RATE = new Map();
function riftRate(star, q) {
	const id = typeof star == 'string' ? star : star && star.id; if (!id || !String(id).startsWith('R:') || !q || !q.colony) return 1;
	const world = q.world || (/^surface:(.+):[a-z]+$/.exec(q.id || '') || [])[1] || '', key = id + '|' + world;
	if (RATE.has(key)) return RATE.get(key);
	const s = typeof star == 'string' ? G.lookup(id, null) : star; let k = 1;
	if (s) { const pl = G.system(s).planets; k = pl.some(p => p.type == 'Wasteland') ? RAID.rift.wasteland : pl.concat(...pl.map(p => p.moons || [])).some(p => p.name == world && p.alive) ? RAID.rift.living : 1 }
	RATE.set(key, k); return k;
}
/* (ctx.rift given: that rate; else worked out from the star and the port) */
function under(starId, q, day, ctx) { return roll(starId, q, day) < odds(q, ctx && ctx.rift != null ? ctx : Object.assign({}, ctx, {rift: riftRate(starId, q)})) }
/* how many raiders */
function size(q) { return RAID.ships[q.kind] || (q.surface ? 0 : RAID.space[q.cls]) || 2 }
/* what they carry off: [{good, tons}], from a market's prices (economy.js market): the goods it has most of */
function loot(mkt, starId, q, day) {
	const have = Object.entries((mkt && mkt.prices) || {}).filter(([, p]) => p.stock >= RAID.loot.min).sort((a, b) => b[1].stock - a[1].stock).slice(0, RAID.loot.goods);
	const r = roll(starId, q, day, ':loot'), sh = RAID.loot.share[0] + (RAID.loot.share[1] - RAID.loot.share[0]) * r;
	return have.map(([good, p]) => ({good, tons: Math.max(1, Math.floor(p.stock * sh))}));
}
/* the defence reward (before the pilot's multiplier), in SU: by the raiders' number */
function reward(n) { return RAID.pay * Math.max(1, n) }

/* ---- (0.9.81) raids from both sides ---- */
const BOTH = {half: 0.5, cut: 0.5, keep: 200};
const num = v => typeof v == 'number' && isFinite(v);
const airId = (col, day) => 'air:' + col + ':' + Math.floor(day);
/* an air record as it may come from a save: {id, col, day, n, won, got: [{good, tons}]} */
const airOk = e => !!e && typeof e == 'object' && !Array.isArray(e) && typeof e.id == 'string' && e.id.length <= 80 && typeof e.col == 'string' && e.col.length <= 64 && num(e.day) && num(e.n) && e.n >= 0 && e.n <= 8
	&& typeof e.won == 'boolean' && (e.got === undefined || (Array.isArray(e.got) && e.got.length <= 4 && e.got.every(g => g && typeof g.good == 'string' && g.good.length <= 40 && num(g.tons) && g.tons >= 0)));
const airsOf = x => Array.isArray(x) ? x.filter(airOk).slice(-BOTH.keep) : [];
/* a record list with e added (the first kept for its id: one air record a colony's raid day), by day, the last 200 */
function keep(list, e) { const out = airsOf(list); if (!airOk(e) || out.some(x => x.id == e.id)) return out; return out.concat([e]).sort((a, b) => a.day - b.day).slice(-BOTH.keep) }
/* two lists merged by id (the first of each id kept) */
function merge(a, b) { const m = new Map(airsOf(a).map(x => [x.id, x])); for (const x of airsOf(b)) if (!m.has(x.id)) m.set(x.id, x); return [...m.values()].sort((x, y) => x.day - y.day).slice(-BOTH.keep) }
/* a colony's raid on a day, both sides: rec {raids (the air), defence (the ground)}; each the first record of that day, or null */
function both(rec, col, day) {
	const d = Math.floor(day), of = l => (Array.isArray(l) ? l : []).find(e => e && e.col == col && Math.floor(e.day) == d) || null;
	return {air: of(rec && rec.raids), ground: of(rec && rec.defence)};
}
/* the defences counted for a day's roll: those of the days before it */
const before = (defence, day) => (Array.isArray(defence) ? defence : []).filter(e => e && num(e.day) && e.day < Math.floor(day));
/* how many raiders' ships come down on the ground: half (rounded down) when the raid was beaten in the air */
const groundSize = (n, air) => air && air.won ? Math.floor(n * BOTH.half) : n;
const halve = got => (Array.isArray(got) ? got : []).map(g => ({good: g.good, tons: Math.floor(g.tons * BOTH.cut)})).filter(g => g.tons > 0);
/* what a raid lost in the air takes, the ground's side known: held, half; lost, nothing more (the port already looted) */
const airLoot = (got, ground) => !ground ? got : ground.won ? halve(got) : [];
/* what a raid lost on the ground takes, the air's side known: lost there too, nothing more */
const groundLoot = (got, air) => air && !air.won ? [] : got;
/* the ground held after the air was lost: what goes back to the port's stock (half of what the air's raiders took) */
const giveBack = air => air && !air.won ? halve(air.got) : [];
/* a colony's raids from both sides, newest first, the days from `from` to `to`: [{day, air, ground}] */
function days(rec, col, from, to) {
	const ds = new Set(); for (const l of [rec && rec.raids, rec && rec.defence]) for (const e of Array.isArray(l) ? l : []) if (e && e.col == col && num(e.day) && e.day >= from && e.day <= to) ds.add(Math.floor(e.day));
	return [...ds].sort((a, b) => b - a).map(d => Object.assign({day: d}, both(rec, col, d)));
}

const RiftRaids = {RAID, riftRate, odds, under, size, loot, reward, BOTH, airId, airOk, airsOf, keep, merge, both, before, groundSize, halve, airLoot, groundLoot, giveBack, days};
if (isNode) module.exports = RiftRaids; else root.RiftRaids = RiftRaids;
})(typeof window != 'undefined' ? window : globalThis);
