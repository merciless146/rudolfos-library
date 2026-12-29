/* ===== Rifthelm: the pilot's own wreck, escape pods and the salvage law (L4.6b; docs/plan-rifthelm-sites.md) =====
   Three things about wrecks that wrecksites.js (which wrecks there are, and what they hold) leaves out. The model alone:
   play.js lays them on the ground and asks who is looking, port.js shows what can be handed over.
   - The pilot's own wreck (the owner, 2026-12-28: "its cargo waits at the crash site for 7 days"). A ship lost low over a
     world that can be landed on comes down there, and its cargo lies round it for OWN.days of the clock. P.salvage.own:
     [{id, star, sn (the star's name), at, world, dir, ship, day, c: {good: tonnes}, p: [the escape pods that were aboard]}].
     The hull is the insurer's: it gives no scrap, no module and no recorder. A ship lost in space takes its cargo with it.
   - Escape pods: a fresh wreck has one three times in ten (sites.js), for the days its beacon calls. A tonne of the hold,
     never a good (nothing can sell, trade or spill it). P.salvage.pods: [{f (its people: a faction, or null), n (who is in
     it), at (the world), d (the day taken), w: {f, su} the power that wants them and its warrant, or null}]. Handed over at
     any port within POD.days: SU and its people's thanks; at a port of the power that wants them, the warrant instead.
   - The salvage law (the owner: a crime "Only if the cargo is illegal or if the passenger (escape pods) being recovered is
     wanted and the faction/power's patrol sees you recover it"). Illegal: LAW.goods, those the game's smugglers carry with no
     papers. Seen: by a patrol of the power that holds the system, near enough and with no ground between. It covers what is
     taken from a wreck: a crash site, a ship graveyard, a sunk capital ship, a pod. Not the pilot's own cargo, nor a pod taken
     for the very power whose space it is.
   Pure functions on plain data: tests/rifthelm_salvage_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), S = req('ships.js', 'RiftShips'), E = req('economy.js', 'RiftEconomy'), R = req('reputation.js', 'RiftReputation'), Mf = req('manifest.js', 'RiftManifest'), W = req('wrecksites.js', 'RiftWrecks');
/* *start* values. own: how many wrecks of one's own are kept, how many of its canisters lie out at once, how fast a landed
   ship loads (s a tonne), from how near (m); pod: SU, days, the share wanted (of a gang's people, of anyone else's), of a
   distress mission's pods; the warrant, SU; law: the goods, how far a patrol sees (m), the bounty (SU); look: how often a
   patrol comes to a wreck whose beacon calls, how often where there is something to look for, from how far off they are put
   there, how long they stay (s) */
const OWN = {days: 7, most: 3, out: 12, load: 0.5, near: 100};
const POD = {bit: 8, days: 10, su: 2000, gang: 0.6, wanted: 0.12, warrant: [1500, 6000]};
const LAW = {goods: ['Munitions', 'Uranium', 'Plutonium', 'Artefacts'], sees: 10000, bounty: 500, look: 0.3, more: 0.6, from: 20000, stay: 240};
const rng = s => G.rng(G.hashStr(s)), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const record = P => (P.salvage = P.salvage || {});
const major = id => { const f = id && F.byId(id); return f && f.kind == 'major' ? f : null };
const nm = id => ((F.byId(id) || {}).name || 'its people').replace(/^The /, '');

/* ---------- the pilot's own wreck ---------- */
const owns = P => (P && P.salvage && P.salvage.own) || [];
const tons = o => Object.values(o.c).reduce((t, n) => t + n, 0) + o.p.length;
const left = (o, day) => OWN.days - (day - o.day);
/* the ship lost over a world it can lie on. o: {star, world, dir, ship (hull id), day}. What was aboard moves to it; null if
   nothing was */
function lost(P, o) {
	const c = {}; for (const [g, t] of Object.entries(P.cargo || {})) if (Math.floor(t) > 0) c[g] = Math.floor(t);
	const p = pods(P).slice(); if (!Object.keys(c).length && !p.length) return null;
	const s = record(P), list = s.own = owns(P).slice(); let n = 0; const id = k => 'own:' + o.world + ':' + Math.floor(o.day) + ':' + k; while (list.some(x => x.id == id(n))) n++;
	const w = {id: id(n), star: o.star.id, sn: o.star.name || '', at: [o.star.x, o.star.y, o.star.z], world: o.world, dir: o.dir.map(v => +v.toFixed(7)), ship: o.ship, day: o.day, c, p};
	list.push(w); while (list.length > OWN.most) list.shift(); if (p.length) delete s.pods; return w;
}
/* those whose days are over, or that are empty, go. Returns the ones that still held something */
function expire(P, day) { const l = owns(P); if (!l.length) return []; const gone = l.filter(o => left(o, day) <= 0), keep = l.filter(o => left(o, day) > 0 && tons(o) > 0); if (keep.length) P.salvage.own = keep; else delete P.salvage.own; return gone.filter(o => tons(o) > 0) }
/* as a site for play.js: a fallen ship's (wrecksites.js), with nothing in it but what is the pilot's */
function sites(P, starId, day) {
	return owns(P).filter(o => o.star == starId && left(o, day) > 0 && tons(o) > 0).map(o => { const x = W.fallenSite(Object.assign({season: F.seasonOf(o.day), f: null}, o)); return x && Object.assign(x, {own: o, recorder: false}) }).filter(Boolean);
}
/* what is to lie out now, given what does (goods, and 'pod' for a pod): the next ones, OWN.out in all */
function next(o, out) {
	const have = {}; for (const g of out) have[g] = (have[g] || 0) + 1; const add = []; let n = out.length;
	for (let i = have.pod || 0; i < o.p.length && n < OWN.out; i++, n++) add.push('pod');
	const goods = Object.entries(o.c).map(([g, t]) => ({g, t: t - (have[g] || 0)}));
	for (let any = true; any && n < OWN.out;) { any = false; for (const q of goods) if (q.t > 0 && n < OWN.out) { q.t--; add.push(q.g); n++; any = true } }
	return add;
}
/* a tonne of it taken by the hatch (canisters.js has put it in the hold), or a pod */
function took(o, good) { if (!(o.c[good] > 0)) return false; if (!--o.c[good]) delete o.c[good]; return true }
function tookPod(P, o) { const p = o.p.shift(); if (!p) return null; const s = record(P); (s.pods = s.pods || []).push(p); return p }
/* a landed ship loads a tonne itself: the good, 'pod', or null when there is no room or nothing left. held: the hold as it is */
function load(P, o, held, cap) {
	if (held + 1 > cap) return null; if (o.p.length) { tookPod(P, o); return 'pod' }
	const g = Object.keys(o.c).sort((a, b) => o.c[b] - o.c[a])[0]; if (!g) return null;
	const have = P.cargo[g] || 0; P.cost[g] = have ? (P.cost[g] || 0) * have / (have + 1) : 0; P.cargo[g] = have + 1; took(o, g); return g;
}
const days = n => { const d = Math.max(1, Math.ceil(n)); return d + (d == 1 ? ' day' : ' days') };
const list = o => [...Object.entries(o.c).sort((a, b) => b[1] - a[1]).map(([g, t]) => t + ' t ' + g), ...(o.p.length ? [o.p.length + (o.p.length == 1 ? ' escape pod' : ' escape pods')] : [])];
/* for the star map's card */
const known = (P, starId, day) => owns(P).filter(o => o.star == starId && left(o, day) > 0 && tons(o) > 0).map(o => 'your own wreck (' + o.world + '): ' + tons(o) + ' t, ' + days(left(o, day)) + ' left');

/* ---------- escape pods ---------- */
const pods = P => (P && P.salvage && P.salvage.pods) || [];
/* has this wreck one to take still? r: its entry in the record (wrecksites.js recOf) */
const hasPod = (x, r, day) => !!x.pod && W.calling(x, day) && !W.has(r, POD.bit);
/* who is in it. holder: the power that holds the system */
function podOf(x, holder) {
	const r = rng('pod:' + x.id + ':' + (x.seed >>> 0)), n = Mf.personName(r), gang = !x.faction || x.faction == 'pirate';
	return {f: gang ? null : x.faction, n, at: x.world, w: warrant(r, x.faction == 'pirate' ? POD.gang : POD.wanted, holder)};
}
function warrant(r, share, holder) { const hit = r() < share, k = r(); return hit && major(holder) ? {f: holder, su: Math.round((POD.warrant[0] + (POD.warrant[1] - POD.warrant[0]) * k * k) / 50) * 50} : null }
/* is the one in a distress mission's pod i (distress.js) wanted here: {n, w}, or null. Not by the power that sent for them */
function missionPod(m, i, holder) { const r = rng('pod:' + m.id + ':' + i), n = Mf.personName(r), w = holder == m.issuer ? null : warrant(r, POD.wanted, holder); return w ? {n, w} : null }
function takePod(P, starId, x, holder, day) { if (!W.mark(P, starId, x, POD.bit)) return null; const p = Object.assign(podOf(x, holder), {d: Math.floor(day)}), s = record(P); (s.pods = s.pods || []).push(p); return p }
const podName = p => 'Pod · ' + p.n + (p.w ? ', WANTED' : '');
/* what can be done with one here */
function podDeals(p, port, holder, day) {
	if (!port) return [];
	if (p.w && p.w.f == holder) return [{act: 'warrant', su: p.w.su, text: 'Hand over to the law'}];
	return day - p.d > POD.days ? [{act: 'late', su: 0, text: 'Hand over, late'}] : [{act: 'rescue', su: POD.su, text: 'Hand over'}];
}
function podHint(p, day) {
	const l = POD.days - (day - p.d), out = 'from ' + p.at + (p.f ? '; of the ' + nm(p.f) : '');
	return out + '; ' + (l < 0 ? 'overdue: nobody pays now, and their people mind' : 'any port takes them in, ' + days(l) + ' left') + (p.w ? '. Wanted by the ' + nm(p.w.f) + ': its own ports pay the warrant instead' : '');
}
/* handed over: pay(SU) gives the money. Returns {ok, act, su, p} */
function podDeal(P, i, act, port, holder, day, pay) {
	const p = pods(P)[i], q = p && podDeals(p, port, holder, day).find(x => x.act == act); if (!q) return {ok: false, why: 'Nobody here can take them.'};
	P.salvage.pods.splice(i, 1); if (!P.salvage.pods.length) delete P.salvage.pods; if (q.su) pay(q.su);
	if (act == 'warrant') R.act(P, 'warrant', holder); else if (p.f && F.byId(p.f)) R.act(P, act == 'rescue' ? 'rescue' : 'rescueLate', p.f);
	return {ok: true, act, su: q.su, p};
}

/* ---------- the law ---------- */
/* whose law it is here: the great power that holds the system; none in the Rift or at the Maw, or where nobody does */
const lawOf = (star, own) => !star || star.rift || star.heart || !own || !major(own.owner) ? null : own.owner;
const illegal = good => LAW.goods.includes(good);
/* does a patrol of that power see the pilot? ships: the ships about ([{role, faction, p}]), me: where, worlds: [{p, r}], what
   can stand between. Returns the ship, the nearest, or null */
function sees(law, ships, me, worlds) {
	if (!law) return null; let best = null, bd = LAW.sees;
	for (const n of ships) {
		if (n.role != 'patrol' || n.faction != law) continue; const v = sub(n.p, me), d = len(v); if (d >= bd) continue;
		if ((worlds || []).some(w => { const k = Math.max(0, Math.min(1, dot(sub(w.p, me), v) / (d * d || 1))); return len(sub([me[0] + v[0] * k, me[1] + v[1] * k, me[2] + v[2] * k], w.p)) < w.r })) continue;
		best = n; bd = d;
	}
	return best;
}
/* a crime: the power thinks worse of the pilot, and there is a bounty in its coin */
function crime(P, law, day) { R.act(P, 'smuggle', law); const c = major(law).currency.code; P.bounties = P.bounties || {}; P.bounties[c] = (P.bounties[c] || 0) + Math.round(LAW.bounty * E.rate(c, day)); return {code: c, amount: P.bounties[c]} }
/* the unlawful among goods, as words: "munitions, uranium" */
const unlawful = goods => LAW.goods.filter(g => goods.includes(g)).map(g => g.toLowerCase()).join(', ');
/* does a patrol of the law come to look at a wreck today: how many ships (0: none). The same all day */
function looks(x, law, day, goods) {
	if (!law || !W.calling(x, day)) return 0; const r = rng('look:' + x.id + ':' + Math.floor(day)), p = x.pod ? podOf(x, law) : null, more = (p && p.w) || goods.some(illegal);
	return r() < (more ? LAW.more : LAW.look) ? 1 + Math.floor(r() * 2) : 0;
}
/* the ships it sends, for play.js to place: the power's own navy hulls, up to M */
function patrol(law, n, rnd) { const all = S.ships().filter(s => s.who.includes('navy') && ['S', 'M'].includes(s.size) && s.hard.some(Boolean)), own = all.filter(s => s.maker == law), L = own.length ? own : all; return Array.from({length: n}, () => ({role: 'patrol', faction: law, ship: L[Math.floor(rnd() * L.length)], where: 'arrival', range: 3000, ai: 'patrol'})) }

/* ---------- the save ---------- */
const obj = o => !!o && typeof o == 'object' && !Array.isArray(o), num = v => typeof v == 'number' && Number.isFinite(v), str = (v, n) => typeof v == 'string' && v.length <= n, vec = v => Array.isArray(v) && v.length == 3 && v.every(num);
const podOk = p => obj(p) && (p.f === null || (str(p.f, 40) && !!F.byId(p.f))) && str(p.n, 60) && str(p.at, 80) && num(p.d) && (p.w === null || (obj(p.w) && !!major(p.w.f) && num(p.w.su) && p.w.su >= 0 && p.w.su <= POD.warrant[1]));
const podOut = p => ({f: p.f, n: p.n, at: p.at, w: p.w && {f: p.w.f, su: p.w.su}, d: p.d});
/* this file's part of P.salvage; anything unsound is dropped, and only that */
function clean(o) {
	const out = {}; if (!obj(o)) return out;
	const p = Array.isArray(o.pods) ? o.pods.filter(podOk).slice(0, 200).map(podOut) : []; if (p.length) out.pods = p;
	const w = Array.isArray(o.own) ? o.own.filter(x => obj(x) && str(x.id, 120) && str(x.star, 60) && str(x.sn, 80) && vec(x.at) && str(x.world, 80) && vec(x.dir) && len(x.dir) > 0.5 && str(x.ship, 60) && S.hull(x.ship) && num(x.day) && obj(x.c) && Array.isArray(x.p)).slice(-OWN.most)
		.map(x => ({id: x.id, star: x.star, sn: x.sn, at: x.at, world: x.world, dir: x.dir, ship: x.ship, day: x.day, c: Object.fromEntries(Object.entries(x.c).filter(([g, t]) => Object.prototype.hasOwnProperty.call(E.GOODS, g) && Number.isInteger(t) && t > 0 && t <= 1e5)), p: x.p.filter(podOk).slice(0, 200).map(podOut)})).filter(x => tons(x) > 0) : [];
	if (w.length) out.own = w; return out;
}

const RiftSalvage = {OWN, POD, LAW, owns, tons, left, lost, expire, sites, next, took, tookPod, load, list, days, known, pods, hasPod, podOf, missionPod, takePod, podName, podDeals, podHint, podDeal, lawOf, illegal, sees, crime, unlawful, looks, patrol, clean};
if (isNode) module.exports = RiftSalvage; else root.RiftSalvage = RiftSalvage;
})(typeof window != 'undefined' ? window : globalThis);
