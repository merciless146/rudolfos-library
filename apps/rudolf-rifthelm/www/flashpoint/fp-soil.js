/* ===== Rifthelm: Flashpoint: the dirt a soldier gathers, and what the weather does to it (docs/plan-flashpoint.md Part 2b,
   item 8; Stage D, Part D10) =====
   A level (0..1) of each kind a soldier has on them (mud, snow, dust, ash), kept by the battle for every soldier alike (u.soil),
   and changed with the weather of that moment, which can turn once during a battle:
   - it builds from the ground and what falls: the place's own kind in dry weather, mud in rain, snow in snowfall, dust in a dust
     storm (fp-body.js dirtFor); once it has rained a while the ground stays wet, and it is mud after the rain too;
   - rain on a soldier under open sky washes dust, ash and snow off, and rinses mud above the knees (u.soil.rinse), which mud
     gathered later covers again. Under a roof nothing is washed;
   - snow melts off under a roof.
   What everyone sees of it is the kind there is most of: its level (u.dirt), its kind (u.grime), and whether it is mud rinsed
   above the knees (u.rinsed). Those three are told over a network (fp-net.js); a guest's copy works none of it out.
   Looks only: never seen by bots or in any stat. All are starting numbers.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Bd = () => isNode ? require('./fp-body.js') : root.RiftFpBody;
/* seconds: FULL, a coat in the worst of it; WASH, a coat of dust or ash gone in rain; THAW, one of snow in rain; MELT, one under a
   roof; RINSE, mud above the knees thinned; WET, rain before the ground stays wet. STORM: how much quicker a storm washes */
const K = {FULL: 480, WASH: 120, THAW: 90, MELT: 150, RINSE: 120, WET: 60, STORM: 1.4};
const KINDS = ['mud', 'snow', 'dust', 'ash'], cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
/* the place's dirt for a battle: {kind, rate} as it begins, ground (the place's own in dry weather), k (how much of the outdoors'
   a confined place has: its DIRT). world: {type, Ts, air}, wx: the weather's numbers then (fp-sky.js wxAt) */
function place(world, wx, k) { const f = w => { const d = Bd().dirtFor(world, w); d.rate *= k || 1; return d }; return Object.assign(f(wx), {ground: f(null), k: k || 1}) }
/* what there is to gather now, {kind, rate}: D: S.dirt; w: the weather's numbers now, or null; wet: the ground is */
function now(D, w, wet) {
	if (!w || !D.ground) return D;
	if (w.fall) { const d = Bd().dirtFor({air: 1}, w); return {kind: d.kind, rate: d.rate * (D.k || 1)} }
	return wet && D.ground.kind == 'dust' ? {kind: 'mud', rate: 0.45 * (D.k || 1)} : D.ground }
const fresh = () => ({mud: 0, snow: 0, dust: 0, ash: 0, rinse: 0});
/* a new clone's: clean */
function clean(u) { u.soil = fresh(); show(u) }
/* what is seen of it. A kind already shown stays until another is clearly more, so nobody flickers between two */
function show(u) { const q = u.soil; let k = u.grime && q[u.grime] > 0 ? u.grime : null; for (const x of KINDS) if (q[x] > (k ? q[k] + (k == u.grime ? 0.02 : 0) : 0)) k = x; u.dirt = k ? q[k] : 0; u.grime = k; u.rinsed = k == 'mud' && q.rinse >= 0.5 }
/* more of a kind (none named: what the ground there gives), or less of all with v under 0 */
function add(S, u, v, kind) { const q = u.soil || (u.soil = fresh()); if (v < 0) for (const x of KINDS) q[x] = cl(q[x] + v); else { const k = kind || (S.gather || S.dirt).kind; if (q[k] == null) return; q[k] = cl(q[k] + v); if (k == 'mud') q.rinse = cl(q.rinse - v / 0.4) } show(u) }
/* one step of it for every soldier. w: the weather's numbers now, or null. Without them, or told only a
   kind and a rate, the dirt goes on as it began and nothing is washed */
function step(S, w, dt) {
	const rain = w && S.dirt.ground && w.fall == 'rain' ? (w.fallK == null ? 1 : w.fallK) * (w.lightning ? K.STORM : 1) : 0; if (rain) S.wetT = Math.min(K.WET, (S.wetT || 0) + dt * rain);
	const g = S.gather = now(S.dirt, w, S.wetT >= K.WET), r0 = g.rate / K.FULL * dt;
	for (const u of S.units) { if (u.rift || (u.state != 'alive' && u.state != 'downed')) continue; const q = u.soil || (u.soil = fresh()), roof = !!S.F.open && !S.F.open(u.x, u.y, u.z);
		/* half as much again sprinting, more for going to ground and lying downed */
		const n = r0 * (u.state == 'downed' ? 2 : (Math.hypot(u.vx, u.vz) > 5.5 ? 1.5 : 1) * (u.crouch ? 1.3 : 1)), melts = roof && q.snow > 0;
		if (q[g.kind] != null && !(roof && g.kind == 'snow')) q[g.kind] = cl(q[g.kind] + n);
		if (melts) q.snow = cl(q.snow - dt / K.MELT);
		if (rain && !roof) { q.dust = cl(q.dust - rain * dt / K.WASH); q.ash = cl(q.ash - rain * dt / K.WASH); q.snow = cl(q.snow - rain * dt / K.THAW); q.rinse = cl(q.rinse + rain * dt / K.RINSE) }
		else if (g.kind == 'mud' && q.rinse > 0) q.rinse = cl(q.rinse - n / 0.4);
		show(u) } }
const RiftFpSoil = {K, KINDS, place, now, clean, add, step, show, fresh};
if (isNode) module.exports = RiftFpSoil; else root.RiftFpSoil = RiftFpSoil;
})(typeof window != 'undefined' ? window : globalThis);
