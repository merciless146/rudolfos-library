/* ===== Rifthelm: the traffic controller (landing L2.4) =====
   One controller for every port, space or surface, and every ship, the player's and NPCs' alike
   (docs/plan-rifthelm-landing.md, "The traffic controller's rules"):
   - Pads by size: a ship gets a pad of its own class first (XS ships use S pads); if none of its class is free, a
     larger one; never a smaller one. Capital ships use capital berths only (at heavy landing fields).
   - The queue: with every pad it could use occupied, a ship joins a first-come, first-served queue shared by
     players and NPCs; the controller says its place, and gives it a pad when one frees.
   - Five minutes: once a pad is given, the ship has 5 minutes to dock (or land on it). Miss that and the
     clearance is revoked: the pad goes to the next in the queue, and the ship must ask again.
   - NPC traffic is simulated here (ships arriving, sitting on a pad a while, leaving), so the pads and the queue
     are shared with them. Each arrival and departure is told ('npcIn', 'npcOut'), and near the pilot it is flown. Pure functions and plain data; the game's own clock (t, seconds).
   Refusals for who the pilot is (wanted, at war) stay with the caller (play.js), as before. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const SIZES = ['S', 'M', 'L', 'XL', 'C'];
/* how long a cleared ship has to dock (s); how long an NPC sits on a pad (s, a range) */
const ATC = {window: 300, dwell: [90, 420], range: 10000};
/* a space port's pads: by size (the larger stations have more large pads); no capital berths in space. (2026-12-25) The Large and
   X-Large ones are berths in the port's drydock (scene.js), the asteroid port's too, which had no X-Large pad before it */
/* (2026-12-25, the owner: "the drydock has separate air-traffic control since the ships docking there are in different
   weight-classes"; and of small ships there when the port is full: "No, it may be in proximity to the starport but it's a separate
   structure") A space port's own controller has its Small and Medium pads; its drydock's controller (a port {drydock: true, cls})
   has the Large and X-Large berths. Neither gives the other's: a Small ship may take a Medium pad, a Large ship an X-Large berth,
   and that is all. (A surface port keeps one controller for every size, a small ship taking a larger pad when its own are full.) */
const STATION_PADS = {trefoil: {S: 10, M: 8}, bloom: {S: 10, M: 8}, lantern: {S: 9, M: 8}, geode: {S: 10, M: 8}, halo: {S: 8, M: 8}};
const DRYDOCK_PADS = {anchorage: {L: 2, XL: 1}, trefoil: {L: 4, XL: 2}, bloom: {L: 4, XL: 2}, lantern: {L: 5, XL: 2}, geode: {L: 6, XL: 2}, halo: {L: 5, XL: 3}};
const DRY_ID = 'drydock', dryClass = cls => cls == 'L' || cls == 'XL';
/* (the owner, 2026-12-25; plan-rifthelm-drydock-sectors.md Part 9) "Player-owned carriers and construction ships will be able to dock
   large or XL ships on their main pads, with auxiliary pad access for Medium ships and below." A deck's pads (a port {deck:
   'carrier' | 'constructor'}): its main pads are X-Large berths, which a Large ship takes too; its auxiliary pads are Medium, which
   a Small ship takes too; never the other's, and none for a capital ship (the split rule, as a space port's). The mains are numbered
   first (meshes.js DECK has their places). A deck has no traffic of its own; opts.keep (a pad class: the owner's ship's) keeps the
   last free pad of that class for the owner: nobody else is given it */
const DECK_PADS = {carrier: {XL: 2, M: 4}, constructor: {XL: 1, M: 2}}, DECK_ORDER = ['XL', 'M'];
const padKind = size => size == 'XL' || size == 'L' ? 'main' : 'aux';
/* a hull's pad class */
function classOf(hull) {
	const z = hull && hull.size;
	return z == 'XS' || z == 'S' ? 'S' : z == 'M' ? 'M' : z == 'L' ? 'L' : z == 'XL' ? 'XL' : z == 'Capital' ? 'C' : 'S';
}
/* the pads a ship of a class may be given, in the order they're tried: its own, then larger; capital: berths only */
const allowed = (cls, split) => cls == 'C' ? ['C'] : split ? (cls == 'S' ? ['S', 'M'] : cls == 'M' ? ['M'] : cls == 'L' ? ['L', 'XL'] : ['XL']) : SIZES.slice(SIZES.indexOf(cls), 4);   /* (split: a space port's or a drydock's) */
/* the pads of a port: a surface port's from its layout (surface.js), a space port's by class; each {n, size} */
function padsOf(port, layout) {
	if (port && port.surface && layout) return layout.pads.map(p => ({n: p.n, size: p.size, c: p.c, r: p.r}));
	if (port && port.deck) { const c = DECK_PADS[port.deck] || DECK_PADS.carrier, out = []; let n = 0; for (const z of DECK_ORDER) for (let i = 0; i < c[z]; i++) out.push({n: ++n, size: z, kind: padKind(z)}); return out }
	const counts = port && port.drydock ? DRYDOCK_PADS[port.cls] || DRYDOCK_PADS.lantern : STATION_PADS[port && port.cls] || STATION_PADS.lantern, out = []; let n = 0;
	for (const z of SIZES) for (let i = 0; i < (counts[z] || 0); i++) out.push({n: ++n, size: z});
	return out;
}
/* a small seeded random */
function rng(seed) { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let x = h; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296 } }
/* a controller for a port: its pads (each free, or held by a ship: {who, until, docked}), the queue, and its NPC
   traffic (busy: how full it starts, 0..1; npcRate: NPC arrivals a minute, by default from the pads) */
function make(port, layout, opts) {
	const o = opts || {}, pads = padsOf(port, layout).map(p => Object.assign(p, {who: null, until: 0, docked: false}));
	const r = rng((port && (port.id || '') + '|' + (port.world || port.cls)) + '|' + (o.seed || ''));
	const deck = !!(port && port.deck);
	const C = {id: port && port.id || 'orbital', name: port && port.name || '', split: !(port && port.surface && layout), deck, keep: deck && o.keep || null, pads, queue: [], r, t: o.t || 0, npc: 0,
		npcRate: o.npcRate != null ? o.npcRate : deck ? 0 : pads.filter(p => p.size != 'C').length / 8, events: []};
	/* NPCs already on some of the pads when the pilot arrives (none on a deck) */
	const busy = o.busy != null ? o.busy : deck ? 0 : 0.4;
	for (const p of pads) if (p.size != 'C' && r() < busy) hold(C, p, 'npc' + (++C.npc), C.t + dwell(C), true);
	return C;
}
const dwell = C => ATC.dwell[0] + C.r() * (ATC.dwell[1] - ATC.dwell[0]);
function hold(C, p, who, until, docked) { p.who = who; p.until = until; p.docked = !!docked }
/* (a deck's kept pad) the free pads the owner's ship could take: with one left, and the owner not down on any, it is the owner's */
const keptFor = C => { if (!C.keep || C.pads.some(p => p.who == 'me')) return null; const mine = C.pads.filter(p => !p.who && allowed(C.keep, C.split).includes(p.size)); return mine.length == 1 ? mine[0] : null };
const freePad = (C, cls, who) => { const kept = who == 'me' ? null : keptFor(C); for (const z of allowed(cls, C.split)) { const p = C.pads.find(x => x.size == z && !x.who && x != kept); if (p) return p } return null };
const canEverLand = (C, cls) => allowed(cls, C.split).some(z => C.pads.some(p => p.size == z));
/* where a ship stands: {pad} (cleared), {queued: place (1 first)}, or null */
function status(C, who) {
	const p = C.pads.find(x => x.who == who); if (p) return {pad: p.n, size: p.size, until: p.until, docked: p.docked};
	const i = C.queue.findIndex(q => q.who == who); return i >= 0 ? {queued: i + 1, of: C.queue.length} : null;
}
/* a request: a pad now ({ok, pad, size, until}), a place in the queue ({queued, of}), or refused ({why: 'size'}:
   no pad here could ever take it) */
function request(C, who, cls, t) {
	const now = status(C, who); if (now) return Object.assign({again: true}, now.pad ? {ok: true} : {}, now);
	if (!canEverLand(C, cls)) return {why: 'size'};
	/* first come, first served: the queue gets the free pads it can use first; what's left can go to the newcomer */
	C.events.push(...serve(C, t));
	const p = freePad(C, cls, who);
	if (p) { hold(C, p, who, t + ATC.window, false); return {ok: true, pad: p.n, size: p.size, until: p.until} }
	C.queue.push({who, cls, t}); return {queued: C.queue.length, of: C.queue.length};
}
/* the ship is down on its pad (docked or landed): it holds it, with no clock, until it leaves */
function docked(C, who) { const p = C.pads.find(x => x.who == who); if (p) { p.docked = true; p.until = Infinity } return !!p }
/* (0.6.2) a pad another wing pilot holds (their own game gave it them): taken here too, from an NPC if one had it;
   never from you. False if it's yours, or the pad doesn't exist */
function claim(C, who, n) {
	const p = C.pads.find(x => x.n == n); if (!p || p.who == 'me' || (!p.who && p == keptFor(C))) return false;   /* (nor a deck's pad kept for its owner) */
	for (const q of C.pads) if (q.who == who && q != p) { q.who = null; q.docked = false }
	p.who = who; p.docked = true; p.until = Infinity; C.queue = C.queue.filter(q => q.who != who);
	return true;
}
/* it leaves (launches, lifts off, gives up its place) */
function release(C, who) { const p = C.pads.find(x => x.who == who); if (p) { p.who = null; p.docked = false } C.queue = C.queue.filter(q => q.who != who) }
/* time passes: clearances unused for 5 minutes are revoked; NPCs leave and arrive; pads go to the queue in turn.
   Returns what happened, for the caller to tell: [{k: 'revoked'|'cleared'|'moved', who, pad, size, until, place}] */
function tick(C, t) {
	const ev = [], dt = Math.max(0, t - C.t); C.t = t;
	for (const p of C.pads) if (p.who && !p.docked && t > p.until) { ev.push({k: 'revoked', who: p.who, pad: p.n}); p.who = null }
	for (const p of C.pads) if (p.who && p.docked && String(p.who).startsWith('npc') && t > p.until) { ev.push({k: 'npcOut', who: p.who, pad: p.n, size: p.size}); p.who = null }
	/* NPC arrivals: each asks like anyone (and waits its turn); a cleared NPC is down on its pad a little later */
	let k = dt / 60 * C.npcRate; while (k > 0) { if (C.r() < Math.min(1, k)) { const cls = ['S', 'S', 'M', 'M', 'L', 'XL'][Math.floor(C.r() * 6)], who = 'npc' + (++C.npc); if (canEverLand(C, cls)) { const r = request(C, who, cls, t); if (r.ok) settleNpc(C, who, t) } } k -= 1 }
	const sv = serve(C, t); ev.push(...C.events.splice(0), ...sv);
	return ev;
}
/* the queue, in order: the first whose pad is free gets it; the rest move up */
function serve(C, t) {
	const ev = [];
	for (let i = 0; i < C.queue.length;) {
		const q = C.queue[i], p = freePad(C, q.cls, q.who);
		if (!p) { i++; continue }
		C.queue.splice(i, 1); hold(C, p, q.who, t + ATC.window, false);
		if (String(q.who).startsWith('npc')) settleNpc(C, q.who, t); else ev.push({k: 'cleared', who: q.who, pad: p.n, size: p.size, until: p.until});
	}
	C.queue.forEach((q, i) => { if (q.place != i + 1) { if (q.place && !String(q.who).startsWith('npc')) ev.push({k: 'moved', who: q.who, place: i + 1, of: C.queue.length}); q.place = i + 1 } });
	return ev;
}
/* an NPC cleared for a pad: down on it within a minute, then sits a while (0.3.11: the controller says so, and
   when it leaves, so that play.js can fly the ones near the pilot in and out: 'npcIn' and 'npcOut' events) */
function settleNpc(C, who, t) { const p = C.pads.find(x => x.who == who); if (p) { p.docked = true; p.until = t + 30 + dwell(C); C.events.push({k: 'npcIn', who, pad: p.n, size: p.size}) } }

const RiftTraffic = {DECK_PADS, padKind, keptFor, DRYDOCK_PADS, DRY_ID, dryClass, ATC, SIZES, STATION_PADS, classOf, allowed, padsOf, make, request, status, docked, release, claim, tick};
if (typeof module != 'undefined' && module.exports) module.exports = RiftTraffic; else root.RiftTraffic = RiftTraffic;
})(typeof window != 'undefined' ? window : globalThis);
