/* ===== Rifthelm: Flashpoint: Bulwark, Core Security against the Riftborn (docs/plan-flashpoint.md Part 4b) =====
   The co-op mode's rules, the Riftborn on foot and the squad's bots, called by fp-battle.js when a battle's mode is 'bulwark', on
   fp-halls.js's Corewatch Beacon. Close to Mann vs. Machine (the owner, 2026-12-09).
   - The squad (side A): one to six mercenaries of Core Security (opts.squad; the player alone until Part 6's lobbies, and bots
     only in the tests: "bots filling nothing"). The waves grow with the squad instead.
   - Six waves; the last brings the Hivewalker. Each comes out of the tear in the Rift (the field's side-B relay), a few at a time,
     and makes for the anchor (the beacon) along the field's roads, the giants by the gates'. A wave is won when all of it has
     fallen; it is lost when a Seedbearer plants its Rift seed at the anchor (5 s beside it), and then comes again. When the
     seed's carrier falls, the seed drops and the nearest Riftborn goes to take it up; left alone for 25 s, it goes back to the
     tear and a new Seedbearer brings it. Taking it up takes 1.5 s beside it; whoever carries it goes no faster than 1.6 m/s, and the giants never take it up. The mission is lost after three lost waves, or when the Hivewalker reaches the anchor.
   - The Riftborn of this first part (0.14.0): Skitters (swarms, some red-veined and running), Shardlings (bolts of light from
     open palms), Plateholders (a grown shell that stops shots from the front, not blasts or a bash, which knock it loose: it
     walks back for it), Swellbacks (slow and tough; they burst when they fall, hurting everyone near, Riftborn too), the
     Carapace (pulse fire mostly glances off until its plates crack: gatling fire, a slug or a blast cracks them three times as
     fast; one leads the second and fourth
     waves), the Seedbearer and the Hivewalker (walks one gate's road and can't be slowed, only killed; Skitters drop from its
     belly). The Lancer, Sporecaster, Pilferer and Harrow, the conditions and sentries come in the next part.
   - Rift residue: each Riftborn that falls leaves some, drifting to the nearest of the squad within 8 m; what is left at a
     wave's end is gathered anyway. Every member gets the whole of each (Mann vs. Machine's shared money). Between waves, at
     the quartermaster's console, it buys a module's tier for this mission only, Standard to Advanced to Prototype: the
     fitting worn, made better for the mission and never kept (the stock is not touched). A lost wave takes back what was
     gathered in it.
   - The break: 45 s before the first wave, 30 between the others; the squad can call itself ready sooner. Everyone is mended,
     refilled and brought back at the end of a wave.
   - (0.15.0, the second part) The Lancer (a lance glowing two seconds as it charges, then one heavy shot from far off), the
     Sporecaster (stops out of reach and lobs globs in a high arc over walls, onto the squad and its sentries), the Pilferer
     (weaves, leaps aside when aimed at, steals a sentry or a downed mercenary's weapon and runs for the tear: killed on the way,
     what it took is dropped, and its owner walks over it to have it back; at the tear, it's gone for the mission) and the Harrow
     (only on a Rift surge: drifts towards the nearest of the squad, braces two seconds and screams a cone that stuns the squad
     and its sentries three seconds). The conditions, from the world's weather (opts.cond): haze (only what is lit or firing is
     seen past 22 m), storm (nobody runs; aim suffers) and, now and then in waves 2 to 5 (one in eight), a Rift surge (every one
     of them running, their veins red, a Harrow among them; a keening from the tear warns of it). Sentry turrets, for the
     support frames only: bought from the quartermaster and made better twice, set down (Use) where the mercenary stands and
     picked up again; they fire at the Riftborn in reach and sight, and Swellbacks make for them. Materials: Rift materials from
     the Carapace, the Harrow and the Hivewalker, a Precursor find from the Hivewalker (S.bw.mats, the mercenary's to keep).
   - (0.35.0, item 6's last) The gates and the wall's two weakest stretches (fp-halls.js BREAKS) take damage: a giant on a gate's road
     batters that gate while it stands (its blow WALL.giant times as hard on plate as on flesh); a Swellback's burst hurts what is
     within its reach (WALL.burst times its blast); the Hivewalker smashes through a gate at once. Each shows three steps of wear
     (S.bw.walls[i].step) and, broken, opens: the grid changes, and the ways go through. While a gate stands the side roads' Riftborn
     go round by the sally port (or a breach). Between waves the quartermaster repairs them for residue, a residue for each 50 points.
   Pure and deterministic for bots alone, as fp-battle.js is. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const So = isNode ? require('./fp-soil.js') : root.RiftFpSoil;
const Gr = () => isNode ? require('./fp-gear.js') : root.RiftFpGear, Ar = isNode ? require('./fp-arms.js') : root.RiftFpArms;
const COND = ['clear', 'haze', 'storm'], STORM_AIM = 1.5, SURGE = 0.125, SENTRY = {hp: [0, 250, 350, 480], dmg: [0, 5, 7, 9], every: 0.12, reach: 32, cost: [250, 300, 400]};
/* (0.35.0) the gates and the wall: a giant's blow on them WALL.giant times its melee, a burst WALL.burst times its blast; repair
   WALL.repair points a residue */
const WALL = {gate: 4000, stretch: 6000, giant: 4, burst: 10, repair: 50};
const DT = 1 / 30, PLANT = 5, CARRY = 1.6, TAKE = 1.5, HOME = 25, BREAK0 = 45, BREAK = 30, MOTE = 8, LOSE = 3, RELEASE = 2.5;
/* ---------- the Riftborn (Part 4b, item 4) ----------
   h: height (m); r: the body's girth; hp; speed (m/s); melee {dmg, every (s), reach (m past the girth)}; ranged {dmg, a, b (the wait
   between shots: a + up to b), reach (m), speed (the bolt's, m/s)}; residue; vein: its tell, the veins' colour (null: the
   ordinary teal and violet); giant: keeps to the gates' roads */
const KINDS = {
	skitter: {h: 0.7, r: 0.42, hp: 30, speed: 5.8, melee: {dmg: 5, every: 0.8, reach: 0.9}, residue: 4, vein: null},
	runner: {h: 0.7, r: 0.42, hp: 30, speed: 8.2, melee: {dmg: 5, every: 0.8, reach: 0.9}, residue: 5, vein: [1, 0.22, 0.16], look: 'skitter'},
	shardling: {h: 1.9, r: 0.4, hp: 110, speed: 4.2, ranged: {dmg: 9, a: 1.1, b: 1.0, reach: 55, speed: 60}, melee: {dmg: 14, every: 1, reach: 0.8}, residue: 8, vein: null},
	plateholder: {h: 2.1, r: 0.5, hp: 170, speed: 3.6, shell: 1.0, ranged: {dmg: 7, a: 1.6, b: 1.2, reach: 40, speed: 50}, melee: {dmg: 22, every: 1.1, reach: 1}, residue: 14, vein: [0.78, 0.96, 1]},
	swellback: {h: 2.4, r: 0.8, hp: 520, speed: 2.5, melee: {dmg: 30, every: 1.3, reach: 1.1}, burst: {r: 6, dmg: 95}, residue: 22, vein: [1, 0.62, 0.16]},
	carapace: {h: 3.6, r: 1.0, hp: 1600, plates: 600, speed: 2.3, ranged: {dmg: 16, a: 0.7, b: 0.7, reach: 50, speed: 55}, melee: {dmg: 45, every: 1.5, reach: 1.4}, residue: 90, vein: null, giant: true},
	seedbearer: {h: 1.6, r: 0.38, hp: 170, speed: 1.6, residue: 20, vein: [0.7, 0.42, 1]},
	hivewalker: {h: 22, r: 3.4, hp: 1600, speed: 1.0, residue: 400, vein: null, giant: true, boss: true},
	/* (0.15.0) lance: {charge (s), dmg, reach, every (s), speed}; glob: {dmg, r (its splash), every, reach, flight (s)}; scream: {brace, reach, cone (rad each side), stun (s), dmg, every} */
	lancer: {h: 2.6, r: 0.42, hp: 140, speed: 3.0, lance: {charge: 2, dmg: 40, reach: 75, every: 4.5, speed: 160}, melee: {dmg: 16, every: 1.1, reach: 0.9}, residue: 16, vein: null},
	sporecaster: {h: 1.8, r: 0.5, hp: 150, speed: 3.2, glob: {dmg: 16, r: 2.4, every: 4.5, reach: 38, flight: 3}, residue: 14, vein: [0.66, 0.4, 1]},
	pilferer: {h: 1.7, r: 0.4, hp: 90, speed: 5.0, melee: {dmg: 9, every: 0.8, reach: 0.8}, residue: 18, vein: [0.35, 1, 0.42], thief: true},
	harrow: {h: 4.5, r: 0.9, hp: 900, speed: 2.0, scream: {brace: 2, reach: 40, cone: 0.45, stun: 3, dmg: 15, every: 8}, melee: {dmg: 40, every: 1.4, reach: 1.3}, residue: 120, vein: [1, 0.22, 0.16], giant: true}};
/* ---------- the waves (Part 4b, item 3) ----------
   as written for no one: a squad of one meets 70% of each count, and each more of the squad 55% more (Hivewalker: its armour, below) */
const WAVES = [
	{skitter: 12, shardling: 10},
	{carapace: 1, shardling: 10, skitter: 10, plateholder: 3, lancer: 1},
	{skitter: 12, runner: 3, shardling: 8, swellback: 2, plateholder: 3, sporecaster: 2, pilferer: 1},
	{carapace: 1, shardling: 8, plateholder: 4, swellback: 2, skitter: 10, lancer: 1, sporecaster: 1, pilferer: 2},
	{shardling: 10, plateholder: 4, swellback: 2, skitter: 10, runner: 4, carapace: 1, lancer: 1, sporecaster: 2, pilferer: 1},
	{hivewalker: 1, skitter: 12, shardling: 8, plateholder: 3}];
const scaleN = (S, n) => Math.max(1, Math.round(n * (0.7 + 0.55 * (S.bw.squad - 1))));
const hpK = (S, kind) => kind == 'hivewalker' ? 0.4 + 0.6 * S.bw.squad : kind == 'harrow' ? 0.6 + 0.4 * S.bw.squad : 1;   /* (the Hivewalker's and the Harrow's strength by the squad) */
/* the order they come in: a wave's leaders first (its Carapace or Hivewalker), then the rest dealt out kind by kind */
function queueOf(S, w) {
	const W = WAVES[w], lead = [], rest = {}; for (const [k, n] of Object.entries(W)) { const m = scaleN(S, n); if (k == 'carapace' && (w == 1 || w == 3)) { lead.push(k); if (m > 1) rest[k] = m - 1 } else if (k == 'hivewalker') lead.push(k); else rest[k] = m }
	const out = lead.slice(), ks = Object.keys(rest); let left = ks.reduce((a, k) => a + rest[k], 0);
	while (left > 0) for (const k of ks) { const n = Math.min(rest[k], k == 'skitter' || k == 'runner' ? 3 : 1); for (let i = 0; i < n; i++) out.push(k); rest[k] -= n; left -= n }
	return out }
/* ---------- the upgrades (Part 4b, item 5) ---------- */
/* the squad's bots, standing in for people (they're only the tests' and the balance's): a war bot's 14 or so damage a second with
   the carbine is a quarter of a player's; these hit 1.6 times as often and 2.5 times as hard */
const PROXY = {aim: 1.6, dmg: 2.5};
/* (0.20.2, the owner, 2026-12-19: solo play made feasible) Core Security's own soldiers, filling empty slots of the squad
   (opts.npc): standard issue, never upgraded at the quartermaster, a little less sure than a player; the waves grow by NPC_K of
   a member for each */
const NPC = {aim: 1.0, dmg: 1.2}, NPC_K = 0.5;
const NEXT = {std: 'adv', adv: 'pro'};
const COST = {frame: 300, core: 110, internal: 150, utility: 120, mount: 200};
const costOf = (slot, to) => Math.round(COST[slot.split('.')[0]] * (to == 'pro' ? 2 : 1));
/* what the quartermaster offers one of the squad: every module worn below Prototype (no sights: those come with the weapon), its
   next tier and its price in residue. [{slot, id, tier, to, cost}] */
const support = u => !!(u.fitting && /-support$/.test(u.fitting.frame.id));
function offers(u) { const G = Gr(); if (!G || !u.fitting) return []; const st = support(u) && (u.sentryTier || 0) < 3 ? [{slot: 'sentry', id: 'sentry', tier: u.sentryTier || 0, to: (u.sentryTier || 0) + 1, cost: SENTRY.cost[u.sentryTier || 0]}] : [];
	return st.concat(offers0(u)) }
function offers0(u) { const G = Gr(); return G.refs(u.fitting).filter(([slot, r]) => !/^optic/.test(slot) && NEXT[r.tier || 'std']).map(([slot, r]) => { const to = NEXT[r.tier || 'std']; return {slot, id: r.id, tier: r.tier || 'std', to, cost: costOf(slot, to)} }) }
const getRef = (f, slot) => { const [a, b] = slot.split('.'); return a == 'frame' ? f.frame : a == 'core' ? f.cores[b] : a == 'internal' ? f.internal[+b] : a == 'utility' ? f.utility[+b] : a == 'mount' ? f.mounts[b] : null };
const setRef = (f, slot, r) => { const [a, b] = slot.split('.'); if (a == 'frame') f.frame = r; else if (a == 'core') f.cores[b] = r; else if (a == 'internal') f.internal[+b] = r; else if (a == 'utility') f.utility[+b] = r; else if (a == 'mount') f.mounts[b] = r };
/* buy one: the module one tier up, made by Core Security for this mission (its maker 'core'); the suit made again from the
   fitting, and its wearer mended and refilled. true if bought */
function buy(S, u, slot, api) {
	if (slot == 'sentry') { const n = u.sentryTier || 0, cost = SENTRY.cost[n]; if (!support(u) || n >= 3 || u.res < cost || S.bw.phase != 'break') return false; u.res -= cost; u.spent = (u.spent || 0) + cost; u.sentryTier = n + 1; (u.bought = u.bought || []).push({slot, to: n + 1, cost, wave: S.bw.wave});
		const st = S.bw.sentries.find(x => x.owner == u.id); if (st) { st.tier = u.sentryTier; st.max = SENTRY.hp[st.tier]; st.hp = st.max } api.ev(S, 'upgrade', {id: u.id, slot, to: n + 1}); return true }
	const G = Gr(), r = u.fitting && getRef(u.fitting, slot); if (!G || !r) return false; const to = NEXT[r.tier || 'std'], cost = to && costOf(slot, to);
	if (!to || u.res < cost || S.bw.phase != 'break') return false;
	u.res -= cost; u.spent = (u.spent || 0) + cost; setRef(u.fitting, slot, {id: r.id, tier: to, maker: 'core'}); (u.bought = u.bought || []).push({slot, to, cost, wave: S.bw.wave});
	refit(S, u); api.ev(S, 'upgrade', {id: u.id, slot, to}); return true }
/* the suit from the fitting as it is now; whoever wears it is made whole (a new suit, between waves) */
function refit(S, u) { const G = Gr(); if (!G || !u.fitting) return; const s = G.derive(u.fitting); u.suit = s; whole(S, u); const st = S.bw.sentries.find(x => x.owner == u.id); if (st && st.state == 'alive') st.hp = Math.max(st.hp, 1) }
/* mended, refilled, rid of what broke */
function whole(S, u) { const s = u.suit; u.hp = s.hp; u.sh = s.sh; u.ammo = Object.fromEntries(Object.entries(s.w).map(([id, w]) => [id, {mag: w.mag, res: w.reserve}])); u.nades = s.nades; u.inj = s.inj; u.air = s.reserve || 60;
	if (u.gone && u.gone.length) { s.w = Object.fromEntries(Object.entries(s.w).filter(([id]) => !u.gone.includes(id))); for (const id of u.gone) delete u.ammo[id] }   /* (0.15.0: taken to the tear) */
	if (S.api && S.api.fit) u.mods = S.api.fit(s); if (!s.w[u.weapon]) { u.weapon = Object.keys(s.w)[0]; u.charge = 0; u.spin = 0 } }
/* bots buy what they can, at the break's start: their weapon first, then the frame, their shield and armour, the rest */
function botsBuy(S, api) {
	const rank = slot => /^mount\.(medium|large)/.test(slot) ? 0 : slot == 'frame' ? 1 : /internal/.test(slot) ? 2 : /core\.(battery|cell)/.test(slot) ? 3 : 4;
	/* (0.35.0) the gates and the wall mended first, broken ones before worn, by whoever has the most residue */
	for (const w of (S.bw.walls || []).slice().sort((a, b) => b.broken - a.broken || a.hp / a.max - b.hp / b.max)) { if (w.hp >= w.max) continue; const u = S.units.filter(v => !v.rift && v.bot && !v.npc).sort((a, b) => b.res - a.res)[0]; if (u) repair(S, u, w.id, api) }
	for (const u of S.units) { if (u.rift || !u.bot || u.npc) continue; if (support(u) && (u.sentryTier || 0) < 3 && u.res >= SENTRY.cost[u.sentryTier || 0]) buy(S, u, 'sentry', api); for (let k = 0; k < 12; k++) { const o = offers(u).filter(x => x.cost <= u.res).sort((a, b) => rank(a.slot) - rank(b.slot) || a.cost - b.cost)[0]; if (!o || !buy(S, u, o.slot, api)) break } } }
/* ---------- the mission ---------- */
/* opts: {squad (1 to 6)}; the field's ROADS, ANCHOR and QM */
function begin(S, opts) {
	const players = S.units.filter(u => !u.npc).length, npc = S.units.filter(u => u.npc).length;
	S.bw = {squad: players + NPC_K * npc, players, npc, wave: 0, phase: 'break', breakT: BREAK0, lost: 0, queue: [], total: 0, fell: 0, releaseT: 0, rid: 0, motes: [], shells: [], seed: null, hive: null, waveAt: 0, ready: {}, said: {}, gathered: 0, wavesWon: 0, quick: !!opts.quick,
		/* (0.15.0) the condition (from the world's weather), the surge (opts.surge: true for every wave it may come in, a wave's index for that one, false never), sentries, globs in flight, what was stolen and dropped, sentries' hits to come, the materials */
		cond: COND.includes(opts.cond) ? opts.cond : 'clear', surgeOpt: opts.surge, surge: false, sentries: [], globs: [], loot: [], pend: [], mats: {rift: 0, precursor: 0}, sid: 0};
	if (S.bw.cond == 'storm') for (const u of S.units) if (!u.rift) u.aimK = STORM_AIM;
	S.time = 0; S.score = {A: 0, B: 0};
	const F = S.F, N = F.nav; S.bw.roads = {}; for (const [k, pts] of Object.entries(F.ROADS || {})) S.bw.roads[k] = pts.map(p => ({x: p[0], z: p[1], node: N.nodeAt(p[0], p[1], 0)}));
	S.bw.anchorNode = N.nodeAt(F.ANCHOR.x, F.ANCHOR.z - F.ANCHOR.r, 0); S.bw.tear = F.RELAYS.find(r => r.side == 'B');
	/* (0.35.0) the gates and the wall, whole: each its strength, its wear and the place a giant stands to batter it */
	S.bw.walls = (F.BREAKS || []).map(b => { const cx = (b.x0 + b.x1) / 2, fz = b.z0 - 2.2; return {id: b.id, kind: b.kind, name: b.name, road: b.road || null, max: b.hp || WALL[b.kind], hp: b.hp || WALL[b.kind], step: 0, broken: false, x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1, y1: b.y1, front: N.nodeAt(cx, fz, 0), hitAt: -99} });
	syncWalls(S) }
/* ---------- (0.35.0) the gates and the wall ---------- */
/* the field's grid as this battle has it (one place is shared by every battle made on it) */
function syncWalls(S) { const F = S.F; if (!F.setBroken) return; for (const w of S.bw.walls || []) F.setBroken(w.id, w.broken) }
/* how far a point is from a wall's box, across the ground */
const wallD = (w, x, z) => Math.hypot(Math.max(w.x0 - x, 0, x - w.x1), Math.max(w.z0 - z, 0, z - w.z1));
const wearOf = w => w.broken ? 3 : w.hp > w.max * 2 / 3 ? 0 : w.hp > w.max / 3 ? 1 : 2;
/* a blow on it: worn a step at a third and two thirds; broken at nothing, opened */
function hurtWall(S, w, dmg, api, how) { if (w.broken || !(dmg > 0)) return; const was = w.step; w.hp = Math.max(0, w.hp - dmg); w.hitAt = S.t;
	if (w.hp <= 0) breakWall(S, w, api, how);
	else { w.step = wearOf(w); if (w.step != was) api.ev(S, 'wallworn', {id: w.id, step: w.step, x: (w.x0 + w.x1) / 2, z: (w.z0 + w.z1) / 2}) } }
function breakWall(S, w, api, how) { w.hp = 0; w.broken = true; w.step = 3; if (S.F.setBroken) S.F.setBroken(w.id, true); (S.bw.broke = S.bw.broke || []).push({id: w.id, how: how || null, wave: S.bw.wave});
	const x = (w.x0 + w.x1) / 2, z = (w.z0 + w.z1) / 2; api.ev(S, 'wallbroken', {id: w.id, kind: w.kind, x, z, how: how || null});
	api.say(S, 'A', how == 'walker' ? 'crash' : w.kind == 'gate' ? 'gatedown' : 'breach');
	for (const u of S.units) if (u.rift && u.bash == w.id) u.bash = null }
/* what the quartermaster can mend: [{id, name, kind, hp, max, broken, cost (residue for all of it)}] */
function repairs(S) { return (S.bw.walls || []).filter(w => w.hp < w.max).map(w => ({id: w.id, name: w.name, kind: w.kind, hp: w.hp, max: w.max, broken: w.broken, cost: Math.ceil((w.max - w.hp) / WALL.repair)})) }
/* mended by one of the squad, between waves, as far as their residue goes (a residue for each 50 points); a broken one stands again,
   whoever stands where it closes put out on the beacon's side. true if anything was mended */
function repair(S, u, id, api) { const bw = S.bw, w = (bw.walls || []).find(x => x.id == id); if (!w || bw.phase != 'break' || w.hp >= w.max || !(u.res >= 1)) return false;
	const n = Math.min(Math.ceil((w.max - w.hp) / WALL.repair), Math.floor(u.res)); u.res -= n; u.spent = (u.spent || 0) + n; w.hp = Math.min(w.max, w.hp + n * WALL.repair);
	if (w.broken) { w.broken = false; if (S.F.setBroken) S.F.setBroken(w.id, false);
		for (const e of S.units.concat(bw.sentries, bw.loot)) if (e.x > w.x0 - 0.6 && e.x < w.x1 + 0.6 && e.z > w.z0 - 0.6 && e.z < w.z1 + 0.6 && (e.y || 0) < w.y1) { e.z = w.z1 + 0.9; if (S.F.floorAt) e.y = S.F.floorAt(e.x, e.z, (e.y || 0) + 0.3) } }
	w.step = wearOf(w); (u.bought = u.bought || []).push({slot: 'repair', to: w.id, cost: n, wave: bw.wave}); api.ev(S, 'repaired', {id: u.id, wall: w.id, step: w.step}); return true }
/* each step, after everyone has moved: the break's clock, the wave's releases and its end, the seed, the residue */
function tick(S, api) {
	const bw = S.bw, t = S.t; if (S.over) return; syncWalls(S);
	if (bw.phase == 'break') { sentries(S, api); loot(S, api); const all = S.units.filter(u => !u.rift), ready = all.length && all.every(u => bw.ready[u.id] || u.bot);
		bw.breakT -= DT; bw.breakFor = (bw.breakFor || 0) + DT; if (bw.quick && bw.breakT > 3) bw.breakT = 3; if (bw.breakT <= 0 || (ready && bw.breakFor > 2)) startWave(S, api); return }
	/* releasing: a few at a time from the tear, while there aren't too many about */
	const up = S.units.filter(u => u.rift && u.state == 'alive').length, cap = 9 + 3 * bw.squad;
	if (bw.queue.length && (bw.releaseT -= DT) <= 0 && up < cap) { bw.releaseT = RELEASE; for (let i = 0; i < Math.min(3, 1 + Math.floor((S.t - bw.waveAt) / 8)) && bw.queue.length && up + i < cap; i++) { const k = bw.queue.shift(); spawnRift(S, k, api, null) } }
	seed(S, api); if (bw.phase != 'wave') return; motes(S, api); shells(S); globs(S, api); sentries(S, api); loot(S, api);
	/* the Hivewalker's brood: two Skitters from its belly every 12 s, more for a bigger squad */
	const hw = bw.hive && api.byId(S, bw.hive); if (hw && hw.state == 'alive' && t - (hw.broodAt || hw.born) > 12 && up < cap + 6) { hw.broodAt = t; for (let i = 0; i < 1 + Math.ceil(bw.squad / 2); i++) spawnRift(S, 'skitter', api, {x: hw.x + (S.R() - 0.5) * 4, z: hw.z + (S.R() - 0.5) * 4, y: hw.y}) ; api.ev(S, 'brood', {x: hw.x, z: hw.z}) }
	/* the wave won: everything released, everything fallen */
	if (!bw.queue.length && !S.units.some(u => u.rift && u.state == 'alive')) endWave(S, true, api);
	S.units = S.units.filter(u => !(u.rift && u.state == 'dead' && t > u.goneAt)) }
function startWave(S, api) {
	const bw = S.bw; if (bw.recount) { bw.recount = false; const sq = S.units.filter(u => !u.rift); bw.npc = sq.filter(u => u.npc).length; bw.players = sq.length - bw.npc; bw.squad = bw.players + NPC_K * bw.npc }   /* (0.36.0: people have come or gone; the wave is the size of who is here) */
	bw.phase = 'wave'; bw.queue = queueOf(S, bw.wave); bw.total = bw.queue.length; bw.fell = 0; bw.releaseT = 0.5; bw.waveAt = S.t; bw.ready = {}; bw.hive = null; bw.motes = []; bw.shells = [];
	bw.start = Object.fromEntries(S.units.filter(u => !u.rift).map(u => [u.id, u.res]));
	bw.seed = {state: 'home', x: bw.tear.x, y: 0, z: bw.tear.z, by: null, t: S.t, plant: 0, claim: null};
	/* (0.15.0) a Rift surge: in waves 2 to 5, one in eight (or as the battle was told); a Harrow among them */
	const may = bw.wave >= 1 && bw.wave <= 4, so = bw.surgeOpt; bw.surge = so === true ? may : typeof so == 'number' ? so == bw.wave : so === false ? false : may && S.R() < SURGE;
	if (bw.surge) { bw.queue.splice(Math.floor(bw.queue.length / 3), 0, 'harrow'); bw.total++; api.say(S, 'A', 'surge'); api.ev(S, 'keen', {x: bw.tear.x, z: bw.tear.z}) }
	api.say(S, 'A', bw.wave == WAVES.length - 1 ? 'boss' : 'wave', {n: bw.wave + 1, of: WAVES.length}); if (bw.queue[0] == 'carapace') api.say(S, 'A', 'carapace');
	api.ev(S, 'wave', {n: bw.wave + 1}) }
/* a wave's end: won (the next, or the mission), or lost (the seed planted: the Riftborn recalled, the same wave again) */
function endWave(S, won, api) {
	const bw = S.bw;
	for (const u of S.units) if (u.rift && u.state == 'alive') { u.state = 'dead'; u.goneAt = S.t + 0.6; u.recalled = true; u.fall = 0 }
	if (won) { for (const m of bw.motes) gather(S, m.v); bw.motes = []; const bonus = 100 + 25 * bw.wave; gather(S, bonus); bw.wave++; bw.wavesWon++;
		if (bw.wave >= WAVES.length) { end(S, 'A', 'held', api); return } api.say(S, 'A', 'held', {n: bw.wave}); api.ev(S, 'waveend', {won: true, n: bw.wave}) }
	else { bw.lost++; for (const u of S.units) if (!u.rift && bw.start && bw.start[u.id] != null) u.res = Math.min(u.res, bw.start[u.id]); bw.motes = [];
		if (bw.lost >= LOSE) { end(S, 'B', 'planted', api); return } api.say(S, 'A', 'again', {n: bw.wave + 1, left: LOSE - bw.lost}); api.ev(S, 'waveend', {won: false, n: bw.wave + 1}) }
	bw.phase = 'break'; bw.breakT = BREAK; bw.breakFor = 0; bw.seed = null; bw.hive = null; bw.queue = [];
	/* everyone back and whole for the next */
	for (const u of S.units) { if (u.rift) continue; if (u.state != 'alive') { u.respawn = 0; if (u.state == 'downed') { u.state = 'alive'; u.downs = 0 } else api.respawn(S, u) } whole(S, u); So.add(S, u, -0.3) }
	if ((bw.walls || []).some(w => w.hp < w.max)) api.say(S, 'A', 'mend');   /* (0.35.0) */
	botsBuy(S, api) }
function end(S, who, how, api) { const bw = S.bw; S.over = S.t; S.winner = who; S.how = how; bw.phase = 'over'; api.say(S, 'A', who == 'A' ? 'won' : how == 'walker' ? 'walker' : 'beaconlost'); api.ev(S, 'ended', {winner: who, how}) }
/* ---------- the seed ---------- */
function seed(S, api) {
	const bw = S.bw, sd = bw.seed, F = S.F, A = F.ANCHOR; if (!sd) return;
	if (sd.state == 'home') { /* a new Seedbearer brings it out of the tear */ const u = spawnRift(S, 'seedbearer', api, null); sd.state = 'carried'; sd.by = u.id; u.seed = true; bw.total++; return }
	if (sd.state == 'carried' || sd.state == 'planting') { const u = api.byId(S, sd.by); if (!u || u.state != 'alive') { drop(S, u, api); return } sd.x = u.x; sd.y = u.y + u.h * 0.75; sd.z = u.z;
		const d = Math.hypot(u.x - A.x, u.z - A.z); if (d < A.r) { if (sd.state != 'planting') { sd.state = 'planting'; sd.plant = 0; api.say(S, 'A', 'planting'); api.ev(S, 'planting', {}) } sd.plant += DT; if (sd.plant >= PLANT) { sd.state = 'planted'; api.say(S, 'A', 'planted'); api.ev(S, 'planted', {}); endWave(S, false, api) } }
		else { if (sd.state == 'planting') sd.state = 'carried'; sd.plant = 0; if (d < 28 && !bw.said['near' + bw.wave + ':' + S.bw.lost]) { bw.said['near' + bw.wave + ':' + S.bw.lost] = 1; api.say(S, 'A', 'near') } } return }
	if (sd.state == 'dropped') {
		/* the nearest of them goes for it (claimed again if the claimant falls); left 25 s, it goes home */
		let c = sd.claim && api.byId(S, sd.claim); if (!c || c.state != 'alive') { let best = null, bd = 1e9; for (const u of S.units) if (u.rift && u.state == 'alive' && !KINDS[u.kind].giant) { const d = Math.hypot(u.x - sd.x, u.z - sd.z); if (d < bd) { bd = d; best = u } } sd.claim = best ? best.id : null; c = best }
		/* (taken up in 1.5 s beside it) */
		if (c && Math.hypot(c.x - sd.x, c.z - sd.z) < 1.4 + c.r && Math.abs(c.y - sd.y) < 2.5) { sd.take = (sd.take || 0) + DT; if (sd.take >= TAKE) { sd.state = 'carried'; sd.by = c.id; sd.take = 0; c.seed = true; c.goal = null; api.ev(S, 'seedtaken', {id: c.id}) } } else sd.take = 0;
		if (sd.state != 'carried' && S.t - sd.t > HOME) { sd.state = 'home'; sd.claim = null; api.ev(S, 'seedhome', {}) } } }
function drop(S, u, api) { const sd = S.bw.seed; sd.state = 'dropped'; sd.by = null; sd.t = S.t; sd.plant = 0; sd.claim = null; sd.take = 0; sd.y = u ? S.F.floorAt(u.x, u.z, u.y + 0.3) : sd.y; if (u) { sd.x = u.x; sd.z = u.z; u.seed = false }
	if (!S.bw.said['drop' + Math.floor(S.t / 10)]) { S.bw.said['drop' + Math.floor(S.t / 10)] = 1; api.say(S, 'A', 'dropped') } api.ev(S, 'seeddrop', {x: sd.x, z: sd.z}) }
/* ---------- residue ---------- */
const gather = (S, v) => { for (const u of S.units) if (!u.rift) u.res = (u.res || 0) + v; S.bw.gathered += v };
function motes(S, api) { const bw = S.bw;
	for (const m of bw.motes) { let best = null, bd = MOTE; for (const u of S.units) if (!u.rift && u.state == 'alive') { const d = Math.hypot(u.x - m.x, u.z - m.z, (u.y + 1 - m.y) * 0.5); if (d < bd) { bd = d; best = u } }
		if (best) { const k = Math.min(1, DT * (3 + 9 / Math.max(0.5, bd))); m.x += (best.x - m.x) * k; m.y += (best.y + 1 - m.y) * k; m.z += (best.z - m.z) * k; if (bd < 1.1) { m.got = true; gather(S, m.v); api.ev(S, 'residue', {id: best.id, v: m.v}) } } }
	bw.motes = bw.motes.filter(m => !m.got) }
/* ---------- the Riftborn ---------- */
/* one of them out of the tear (or at p) */
function spawnRift(S, kind, api, p) {
	const bw = S.bw, K = KINDS[kind], F = S.F, N = F.nav, R = S.R, tear = bw.tear; let x, z, y;
	if (p) { x = p.x; z = p.z; y = p.y } else { const q = tear.near[Math.floor(R() * tear.near.length)]; x = N.x[q]; z = N.z[q]; y = N.y[q] }
	const roads = Object.keys(bw.roads), road = K.giant ? (R() < 0.5 ? 'left' : 'right') : roads[Math.floor(R() * roads.length)];
	const hp = K.hp * hpK(S, kind), id = 'R' + (++bw.rid);
	const u = {id, rift: true, kind, look: K.look || kind, side: 'B', i: bw.rid, name: kind, bot: true, x, z, y, vx: 0, vz: 0, vy: 0, yaw: 0, pitch: 0, hp, sh: 0, h: K.h, r: K.r,
		suit: {hp, sh: 0, regen: 1e9, rate: 0, size: 'rift', w: {}, respawn: 0, heal: 0, hive: 0, speed: 1}, mods: null, state: 'alive', phase: 0, onGround: true, crouch: false, walk: R() * 6, fall: 0, downs: 0,
		pts: {kills: 0, assists: 0, deaths: 0, revives: 0, obj: 0, caps: 0, execs: 0}, dmgBy: {}, hurtAt: -99, born: S.t, road, wp: 0, cd: 0.5 + R() * 1.5, meleeAt: -9, thinkAt: -9, pace: 0.92 + R() * 0.16,
		plates: K.plates ? K.plates * hpK(S, kind) : 0, shell: !!K.shell, seed: false, goal: null, aim: null, weapon: null, ammo: {}, lamp: false};
	u.yaw = Math.atan2(F.ANCHOR.x - x, F.ANCHOR.z - z); if (bw.surge) { u.pace *= 1.3; u.surged = true }
	if (kind == 'hivewalker') { bw.hive = id; u.y = 0; api.say(S, 'A', 'walker') }
	S.units.push(u); api.ev(S, 'riftin', {id, kind, x, z}); return u }
/* a hit on one of them (fp-battle.js hurt): what gets through. by: the attacker; w: its weapon's id */
function taken(S, e, dmg, by, explosive, w, api) {
	const a = by && api.byId(S, by), fam = w && Ar.ARMS[w] ? Ar.ARMS[w].fam : null;
	/* (0.30.0, Part 3c item 5) a neutron beam goes through a shell and plates whole, and leaves them as they were */
	if (fam == 'neutron') return dmg;
	/* a Plateholder's shell: shots from in front of it stop there; a blast knocks it loose */
	if (e.shell) { if (explosive) { loose(S, e, api); return dmg * 0.5 } if (a) { let off = Math.atan2(a.x - e.x, a.z - e.z) - e.yaw; off = Math.atan2(Math.sin(off), Math.cos(off)); if (Math.abs(off) < KINDS.plateholder.shell) { if (S.R() < 0.3) api.ev(S, 'deflect', {id: e.id, x: e.x, y: e.y + 1.2, z: e.z}); return 0 } } }
	/* the Carapace's plates: cracked by gatlings, slugs and blasts; pulses, needles and charges mostly glance off while they hold,
	   wearing them down a third as fast */
	if (e.plates > 0) { const cracks = explosive || fam == 'gatling' || fam == 'driver' || fam == 'missile';
		e.plates -= dmg * (cracks ? 1.6 : 0.5); if (e.plates <= 0) { e.plates = 0; api.ev(S, 'cracked', {id: e.id, x: e.x, z: e.z}); api.say(S, 'A', 'cracked') }
		if (cracks) return dmg * 0.4; if (S.R() < 0.15) api.ev(S, 'glance', {id: e.id, x: e.x, y: e.y + 2, z: e.z}); return dmg * 0.25 }
	return dmg }
/* a bash on one of them: a Plateholder's shell knocked loose */
function bashed(S, e, api) { if (e.shell) loose(S, e, api) }
function loose(S, e, api) { e.shell = false; S.bw.shells.push({x: e.x + Math.sin(e.yaw) * 0.8, y: e.y, z: e.z + Math.cos(e.yaw) * 0.8, of: e.id, t: S.t}); api.ev(S, 'shell', {id: e.id, x: e.x, z: e.z}) }
function shells(S) { S.bw.shells = S.bw.shells.filter(s => { const u = S.units.find(v => v.id == s.of); return u && u.state == 'alive' && !u.shell && S.t - s.t < 40 }) }
/* one of them fallen (fp-battle.js down): residue left, the seed dropped, a Swellback bursting */
function die(S, u, k, api) {
	const bw = S.bw, K = KINDS[u.kind]; u.state = 'dead'; u.fall = 0; u.goneAt = S.t + (u.kind == 'hivewalker' ? 9 : 4); bw.fell++;
	if (u.seed) drop(S, u, api);
	if (u.loot) { bw.loot.push(Object.assign({x: u.x, y: u.y, z: u.z, t: S.t}, u.loot)); u.loot = null; api.ev(S, 'lootdrop', {x: u.x, z: u.z}) }
	if (!u.recalled) { if (u.kind == 'carapace') bw.mats.rift++; else if (u.kind == 'harrow') bw.mats.rift += 2; else if (u.kind == 'hivewalker') { bw.mats.rift += 3; bw.mats.precursor++ } }
	const n = Math.max(1, Math.round(K.residue / 6)); for (let i = 0; i < n; i++) bw.motes.push({x: u.x + (S.R() - 0.5) * u.r * 2, y: u.y + 0.6 + S.R() * 0.6, z: u.z + (S.R() - 0.5) * u.r * 2, v: K.residue / n});
	if (K.burst) { api.ev(S, 'burst', {id: u.id, x: u.x, y: u.y + 1.2, z: u.z}); const by = k ? k.id : u.id;
		for (const v of S.units) { if (v == u || v.state != 'alive' || v.phase > 0) continue; const d = Math.hypot(v.x - u.x, v.y - u.y, v.z - u.z); if (d > K.burst.r || S.F.blocked(u.x, u.y + 1.2, u.z, v.x, v.y + 1, v.z)) continue;
			api.hurt(S, v, K.burst.dmg * (1 - d / K.burst.r * 0.6), v.rift ? by : u.id, true, false) }
		for (const st of bw.sentries) { const d = Math.hypot(st.x - u.x, st.z - u.z); if (st.state == 'alive' && d < K.burst.r) hurtSentry(S, st, K.burst.dmg * 3 * (1 - d / K.burst.r * 0.5), api) }
		/* (0.35.0) and the gates and the wall within its reach */
		for (const w of bw.walls || []) { const d = wallD(w, u.x, u.z); if (!w.broken && d < K.burst.r && u.y < w.y1 + 1) hurtWall(S, w, K.burst.dmg * WALL.burst * (1 - d / K.burst.r * 0.5), api, 'burst') } }
	if (u.kind == 'hivewalker') { api.say(S, 'A', 'walkerdown'); api.ev(S, 'walkerdown', {x: u.x, z: u.z}) }
	if (u.kind == 'carapace') api.ev(S, 'giantdown', {x: u.x, z: u.z}) }
/* how they move and fight, each step (fp-battle.js) */
function stepRift(S, u, api) {
	const K = KINDS[u.kind], F = S.F, N = F.nav, t = S.t, bw = S.bw, A = F.ANCHOR, R = S.R;
	/* what to do, three times a second */
	if (t - u.thinkAt > 0.33) { u.thinkAt = t; think(S, u, K, api) }
	/* where to: the goal's place, by the place's ways (straight at a target close by and in the open) */
	let gx = u.x, gz = u.z, go = false, sp = K.speed * u.pace * Math.pow(1 / Math.max(0.4, S.g), 0.25);
	if (u.chase) { const e = u.chase; gx = e.x; gz = e.z; go = Math.hypot(e.x - u.x, e.z - u.z) > u.r + K.melee.reach * 0.7 }
	else if (u.goal != null) {
		/* the next point on the way, kept a quarter of a second (or until reached), so as not to flip between two */
		if (!u.way || u.wayG != u.goal || t - u.wayAt > 0.25 || Math.hypot(u.way.x - u.x, u.way.z - u.z) < 0.3) { u.way = N.steer(u.x, u.z, u.y, u.goal); u.wayAt = t; u.wayG = u.goal }
		const w = u.way; if (w && (w.left > 0.6 || w.drop)) { gx = w.x; gz = w.z; go = true }
		/* stuck two seconds with somewhere to go: put onto the nearest place to stand */
		if (go) { if (!u.lastAt || Math.hypot(u.lastAt[0] - u.x, u.lastAt[1] - u.z) > 0.6) u.lastAt = [u.x, u.z, t]; else if (t - u.lastAt[2] > 2) { const q = N.nodeAt(u.x, u.z, u.y); if (q >= 0) { u.x += (N.x[q] - u.x) * 0.5; u.z += (N.z[q] - u.z) * 0.5; u.y = Math.max(u.y, N.y[q]) } u.lastAt = null; u.way = null } } }
	if (u.aim && K.ranged && !u.seed && u.kind != 'carapace') sp *= 0.3;
	if (u.seed) sp = Math.min(sp, CARRY);   /* (the seed slows whoever carries it) */
	if (bw.cond == 'storm') sp = Math.min(sp, 4.4);   /* (0.15.0: in a storm nothing runs) */
	if (u.brace != null || (u.charge != null && u.kind == 'lancer')) go = false;   /* (a Harrow bracing, a Lancer charging: still) */
	/* a Pilferer weaves from side to side, and leaps aside when one of the squad aims at it */
	if (u.kind == 'pilferer' && go) { const px = -(gz - u.z), pz = gx - u.x, pl = Math.hypot(px, pz) || 1, w = Math.sin(t * 2.4 + u.i) * 3.2; u.vx += px / pl * w * 0.2; u.vz += pz / pl * w * 0.2 }
	if (u.kind == 'pilferer' && t - (u.leapAt || -9) > 2.2) for (const e of S.units) { if (e.rift || e.state != 'alive') continue; const dx = u.x - e.x, dz = u.z - e.z, d = Math.hypot(dx, dz); if (d > 35 || d < 2) continue;
		let off = Math.atan2(dx, dz) - e.yaw; off = Math.atan2(Math.sin(off), Math.cos(off)); if (Math.abs(off) < 0.1 && (e.bot ? e.aim == u : true)) { const side = R() < 0.5 ? -1 : 1; u.vx += -dz / d * side * 7; u.vz += dx / d * side * 7; u.leapAt = t; api.ev(S, 'leap', {id: u.id, x: u.x, z: u.z}); break } }   /* (firing, they slow; the Carapace walks on) */
	if (u.state == 'alive' && bw.seed && bw.seed.state == 'planting' && bw.seed.by == u.id) go = false;
	const dx = gx - u.x, dz = gz - u.z, d = Math.hypot(dx, dz) || 1;
	if (go) { u.vx += (dx / d * sp - u.vx) * 0.2; u.vz += (dz / d * sp - u.vz) * 0.2 } else { u.vx *= 0.8; u.vz *= 0.8 }
	/* kept apart from each other and from the squad, the big ones pushing the small aside (the small walk between the Hivewalker's legs) */
	for (const e of S.units) { if (e == u || e.state != 'alive' || Math.abs(e.y - u.y) > 1.6 || e.kind == 'hivewalker') continue; const er = e.rift ? e.r : 0.35, need = (u.r + er) * (e.rift ? 0.75 : 0.95), ex = u.x - e.x, ez = u.z - e.z, dd = Math.hypot(ex, ez);
		if (dd < need && dd > 1e-3 && !u.seed && (!e.rift || e.r >= u.r || e.seed)) { const p = Math.min(0.12, need - dd); u.vx += ex / dd * p * 8; u.vz += ez / dd * p * 8 } }
	if (u.kind == 'hivewalker') { const pts = bw.roads[u.road], w = u.wp < pts.length - 1 ? pts[u.wp] : F.ANCHOR, ex = w.x - u.x, ez = w.z - u.z, l = Math.hypot(ex, ez) || 1; u.vx = ex / l * sp; u.vz = ez / l * sp; u.x += u.vx * DT; u.z += u.vz * DT; u.y = 0;   /* (striding over whatever is in the way, straight along its road: no ways needed) */
		for (const g of bw.walls || []) if (!g.broken && wallD(g, u.x, u.z) < u.r) breakWall(S, g, api, 'walker') }   /* (0.35.0: through a gate at once) */
	else F.move(u, u.vx * DT, u.vz * DT, DT, 9.81 * S.g);
	u.walk += Math.hypot(u.vx, u.vz) * DT * (1.55 / Math.max(0.5, u.h * 0.6));
	const face = u.aim ? Math.atan2(u.aim.x - u.x, u.aim.z - u.z) : u.chase ? Math.atan2(u.chase.x - u.x, u.chase.z - u.z) : Math.hypot(u.vx, u.vz) > 0.4 ? Math.atan2(u.vx, u.vz) : u.yaw;
	let dy = face - u.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); u.yaw += dy * Math.min(1, DT * (u.r > 2 ? 1.2 : u.r > 0.9 ? 3 : 7));
	/* the Hivewalker at the anchor: the mission lost */
	if (u.kind == 'hivewalker' && Math.hypot(u.x - A.x, u.z - A.z) < A.r + 4) { end(S, 'B', 'walker', api); return }
	/* biting, slamming, stomping: whoever is in reach */
	if (K.melee) { const e = u.chase || u.aim; if (e && (e.state == 'alive' || e.state == 'downed') && t - u.meleeAt > K.melee.every && Math.hypot(e.x - u.x, e.z - u.z) < u.r + 0.35 + K.melee.reach && Math.abs(e.y - u.y) < 1.4 + u.h * 0.3) {
		u.meleeAt = t; api.ev(S, 'claw', {id: u.id, x: u.x, z: u.z, kind: u.kind});
		if (e.sentry) hurtSentry(S, e, K.melee.dmg * 1.5, api); else if (e.state == 'downed') api.finish(S, e, u.id); else { api.hurt(S, e, K.melee.dmg, u.id, false, false); api.ev(S, 'hit', {id: e.id, by: u.id, head: false}) } }
		/* (0.35.0) a giant at a gate it was sent to: battering it, while nobody is in reach */
		else if (u.bash && t - u.meleeAt > K.melee.every) { const w = bw.walls.find(x => x.id == u.bash); if (w && !w.broken && wallD(w, u.x, u.z) < u.r + 0.35 + K.melee.reach + 0.6) { u.meleeAt = t; const fresh = t - w.hitAt > 20; hurtWall(S, w, K.melee.dmg * WALL.giant, api, 'giant'); api.ev(S, 'batter', {id: u.id, wall: w.id, x: u.x, z: u.z}); if (fresh && !w.broken) api.say(S, 'A', 'gatehit') } } }
	/* (0.15.0) the Lancer, the Sporecaster, the Harrow, the Pilferer's thefts */
	if (K.lance) lance(S, u, K.lance, api); if (K.glob) glob(S, u, K.glob, api); if (K.scream) scream(S, u, K.scream, api); if (K.thief) thieve(S, u, api);
	/* bolts of light: a roll against its aim, along a clear line, as a bot's (fp-battle.js) */
	if (K.ranged && u.aim && !u.seed && (u.cd -= DT) <= 0) { const W = K.ranged, e = u.aim; u.cd = W.a + R() * W.b; const dd = Math.hypot(e.x - u.x, e.z - u.z); if (dd < W.reach) {
		const moving = Math.hypot(e.vx, e.vz) > 2, pHit = Math.min(0.8, (0.55 - dd / W.reach * 0.5) * (moving ? 0.75 : 1) * (e.crouch ? 0.75 : 1) * api.aimK(S) * (bw.cond == 'storm' ? 0.75 : 1)), hit = R() < pHit;
		const x0 = u.x + Math.sin(u.yaw) * u.r, y0 = u.y + u.h * 0.72, z0 = u.z + Math.cos(u.yaw) * u.r, ty = e.y + (hit ? 1.2 : 0.3 + R() * 1.6), tx = e.x + (hit ? 0 : (R() - 0.5) * 2.4), tz = e.z + (hit ? 0 : (R() - 0.5) * 2.4);
		let ok = hit, ex = tx, ey = ty, ez = tz; const bk = F.blocked(x0, y0, z0, tx, ty, tz); if (bk) { ok = false; ex = bk.x; ey = bk.y; ez = bk.z } else if (!hit) { const fx = x0 + (tx - x0) * 1.4, fy = y0 + (ty - y0) * 1.4, fz = z0 + (tz - z0) * 1.4, b2 = F.blocked(x0, y0, z0, fx, fy, fz); if (b2) { ex = b2.x; ey = b2.y; ez = b2.z } else { ex = fx; ey = fy; ez = fz } }
		const dur = Math.hypot(ex - x0, ey - y0, ez - z0) / W.speed; if (ok && e.sentry) bw.pend.push({t: t + dur, sid: e.id, dmg: W.dmg});
		S.bolts.push({side: 'B', rift: true, x0, y0, z0, x1: ex, y1: ey, z1: ez, t0: t, dur, target: ok && !e.sentry ? e.id : null, head: false, from: u.id, dmg: W.dmg, w: null, k: 1});
		u.firedAt = t; S.stats.shots++; api.ev(S, 'riftshot', {id: u.id, kind: u.kind, x: x0, z: z0}) } } }
/* their choices: the seed first, then a shell, then whoever of the squad is near enough to go for or shoot, then the road */
function think(S, u, K, api) {
	const F = S.F, N = F.nav, bw = S.bw, sd = bw.seed;
	u.aim = null; u.chase = null;
	/* the squad: the nearest of them it can sense (within 60 m, a clear line), alive or (for the small and quick) downed */
	let near = null, nd = 1e9; for (const e of S.units) { if (e.rift || !(e.state == 'alive' || (e.state == 'downed' && K.melee && !K.ranged)) || e.phase > 0) continue; const d = Math.hypot(e.x - u.x, e.z - u.z) + Math.abs(e.y - u.y) * 2; if (d < nd && d < 60 && api.sees(S, u, e)) { nd = d; near = e } }
	/* (0.15.0) a sentry up and nearer than any of the squad is a target too; a Swellback makes for any within 40 m */
	for (const st of bw.sentries) { if (st.state != 'alive') continue; const d = Math.hypot(st.x - u.x, st.z - u.z); if (u.kind == 'swellback' && d < 40) { u.goal = N.nodeAt(st.x, st.z, st.y); if (d < 3) { u.aim = st; u.chase = st } return } if (d < nd && d < 50 && !F.blocked(u.x, u.y + u.h * 0.8, u.z, st.x, st.y + 0.8, st.z)) { nd = d; near = st } }
	if (u.kind == 'hivewalker') { roadGoal(S, u); return }
	/* (0.35.0) a giant on a gate's road, still outside the wall: to that gate while it stands, battering it (shooting whoever it sees) */
	if (K.giant && !K.scream && u.road && !u.seed) { const g = (bw.walls || []).find(w => w.road == u.road && w.kind == 'gate'); if (g && !g.broken && u.z < g.z0 && g.front >= 0) { u.bash = g.id; u.goal = g.front; if (near && K.ranged) u.aim = near; if (near && nd < 4 && K.melee) { u.aim = near; u.chase = near } return } u.bash = null }
	if (u.loot) { u.goal = bw.tear.node; return }
	if (K.thief && !u.seed && thiefGoal(S, u, api)) return;
	if (K.scream) { let prey = null, pd = 1e9; for (const e of S.units) if (!e.rift && e.state == 'alive' && e.phase <= 0) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < pd) { pd = d; prey = e } } if (prey) { u.prey = prey; u.goal = N.nodeAt(prey.x, prey.z, prey.y); if (pd < 4) { u.aim = prey; u.chase = prey } return } }
	if (K.lance && near && !u.seed && nd < K.lance.reach) { u.aim = near; if (nd < 60) { u.goal = null; return } }
	if (K.glob && !u.seed) { let tgt = null, td = 1e9; for (const e of S.units.concat(bw.sentries)) if (!e.rift && e.state == 'alive' && !(e.phase > 0)) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < td) { td = d; tgt = e } } if (tgt && td < K.glob.reach + 6) { u.lob = tgt; if (td < K.glob.reach) { u.goal = null; return } } else u.lob = null }
	if (u.seed) { u.goal = bw.anchorNode; if (near && nd < 3 && K.melee) u.aim = near; return }
	if (sd && sd.state == 'dropped' && sd.claim == u.id) { u.goal = N.nodeAt(sd.x, sd.z, sd.y); return }
	if (u.kind == 'plateholder' && !u.shell) { const s = bw.shells.find(x => x.of == u.id); if (s) { if (Math.hypot(s.x - u.x, s.z - u.z) < 1.3) { u.shell = true; s.t = -1e9; api.ev(S, 'reshell', {id: u.id}) } else { u.goal = N.nodeAt(s.x, s.z, s.y); return } } }
	if (near) { if (K.ranged) u.aim = near;
		/* the melee kinds (and the ranged, close in) go for it: straight at it when it's in the open and close, else on along the road */
		if (K.melee && (!K.ranged || nd < 6) && nd < (K.ranged ? 8 : u.kind == 'swellback' ? 22 : 30)) { if (nd < 10 && N.walkable(u.x, u.z, u.y, near.x, near.z) != null) { u.chase = near; u.aim = u.aim || near; return } u.goal = N.nodeAt(near.x, near.z, near.y); return } }
	/* at the anchor without the seed, or a wave dragging on (four minutes): after the squad, wherever it is */
	if (Math.hypot(u.x - F.ANCHOR.x, u.z - F.ANCHOR.z) < 12 || S.t - bw.waveAt > 240) { let prey = null, pd = 1e9; for (const e of S.units) if (!e.rift && e.state == 'alive') { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < pd) { pd = d; prey = e } }
		if (prey) { u.goal = N.nodeAt(prey.x, prey.z, prey.y); return } }
	roadGoal(S, u) }
/* along its road: from point to point, the anchor at the end */
function roadGoal(S, u) { const pts = S.bw.roads[u.road]; if (!pts) { u.goal = S.bw.anchorNode; return }
	while (u.wp < pts.length - 1 && (Math.hypot(pts[u.wp].x - u.x, pts[u.wp].z - u.z) < 5 || pts[u.wp].z < u.z - 2)) u.wp++;
	u.goal = u.wp >= pts.length - 1 ? S.bw.anchorNode : pts[u.wp].node }
/* ---------- the squad's bots (the tests', and later Part 6's empty places: none fill a lobby) ---------- */
/* what a bot of the squad does next, every half second: revive a downed friend near by; else hold a post at the right distance
   from the threat (the seed, and whoever carries it, first; else the Riftborn nearest the anchor; between waves, the wall) */
function thinkDef(S, u, api) {
	const F = S.F, N = F.nav, bw = S.bw, t = S.t; u.at = N.nodeAt(u.x, u.z, u.y); u.reviving = null; if (u.at < 0) return;
	if (u.medic && u.inj > 0 && api.works(u, 'injector')) { let best = null, bd = 30; for (const f of S.units) if (!f.rift && f.state == 'downed' && f.downT > 4 && !S.units.some(m => m != u && m.reviving == f.id)) { const d = Math.hypot(f.x - u.x, f.z - u.z); if (d < bd) { bd = d; best = f } } if (best) { const q = N.nodeAt(best.x, best.z, best.y); if (q >= 0) { u.reviving = best.id; u.node = q; return } } }
	/* the threat */
	let th = null; const sd = bw.seed; if (bw.phase == 'wave' && sd && sd.state != 'home') th = {x: sd.x, z: sd.z, k: 1};
	if (!th && bw.phase == 'wave') { let bd = 1e9; for (const e of S.units) if (e.rift && e.state == 'alive') { const d = Math.hypot(e.x - F.ANCHOR.x, e.z - F.ANCHOR.z); if (d < bd) { bd = d; th = {x: e.x, z: e.z, k: 0} } } }
	const want = (u.weapon == 'coil' ? 24 : u.weapon == 'rotary' ? 13 : 16) * (th && th.k ? 0.8 : 1);
	if (u.post && u.postT > t && !(th && Math.abs(Math.hypot(u.post.x - th.x, u.post.z - th.z) - want) > 14)) return;
	let best = null, bs = -1e9; for (const p of F.POSTS) { let s = -S.R() * 4;
		if (th) { const d = Math.hypot(p.x - th.x, p.z - th.z); s -= Math.abs(d - want) + (p.z < th.z - 6 ? 8 : 0); if (p.z < -6) s -= th.z > -6 ? 30 : 12; if (th.z < -6 && p.level == 'up' && p.z < 0) s += 6 }
		else s -= Math.abs(p.z + 1) * 0.4 + (p.level == 'up' ? -4 : 0) + Math.abs(p.x - [-20, 20, -8, 8, 0, -12][u.i % 6]) * 0.5;
		if (S.units.some(f => f != u && !f.rift && f.post == p)) s -= 6; if (s > bs) { bs = s; best = p } }
	if (best) { u.post = best; u.node = best.node; u.postT = t + 5 + S.R() * 4 }
	/* (0.15.0) a bot with a sentry not set down sets it where it stands, at its post */
	if (u.sentryTier && !bw.sentries.some(x => x.owner == u.id) && u.post && Math.hypot(u.post.x - u.x, u.post.z - u.z) < 2) place(S, u, api) }
/* where one of the squad comes back: round their relays, the one farthest from the Riftborn */
function spawn(S, u) { const F = S.F, N = F.nav, rs = F.RELAYS.filter(r => r.side == 'A'), foes = S.units.filter(e => e.rift && e.state == 'alive');
	const far = r => foes.reduce((m, e) => Math.min(m, Math.hypot(e.x - r.x, e.z - r.z)), 99) + S.R() * 4, r = rs.slice().sort((a, b) => far(b) - far(a))[0], q = r.near[Math.floor(S.R() * r.near.length)];
	return {x: N.x[q], z: N.z[q], y: N.y[q], relay: r} }
/* ---------- (0.15.0) the Lancer ---------- */
/* charging two seconds, its lance glowing (u.charge, the time it began), while its target stays in sight; then one shot, sure at
   any range but the longest (a roll), heavy */
function lance(S, u, L, api) { const t = S.t, e = u.aim; if (u.charge == null) { if (e && t - (u.lanceAt || -9) > L.every && Math.hypot(e.x - u.x, e.z - u.z) < L.reach) { u.charge = t; api.ev(S, 'charge', {id: u.id, x: u.x, z: u.z}) } return }
	if (!e || (e.state != 'alive') || S.F.blocked(u.x, u.y + u.h * 0.8, u.z, e.x, e.y + 1.2, e.z)) { u.charge = null; u.lanceAt = t - L.every + 1; return }
	if (t - u.charge < L.charge) return; u.charge = null; u.lanceAt = t; const d = Math.hypot(e.x - u.x, e.z - u.z), hit = S.R() < Math.min(0.85, (0.95 - d / L.reach * 0.45) * (e.crouch ? 0.85 : 1) * (S.bw.cond == 'storm' ? 0.75 : 1));
	const x0 = u.x + Math.sin(u.yaw) * 0.6, y0 = u.y + u.h * 0.78, z0 = u.z + Math.cos(u.yaw) * 0.6, tx = e.x + (hit ? 0 : (S.R() - 0.5) * 3), ty = e.y + (hit ? 1.25 : 2.2), tz = e.z + (hit ? 0 : (S.R() - 0.5) * 3), dur = Math.hypot(tx - x0, ty - y0, tz - z0) / L.speed;
	if (hit && e.sentry) S.bw.pend.push({t: t + dur, sid: e.id, dmg: L.dmg * 1.5});
	S.bolts.push({side: 'B', rift: true, lance: true, x0, y0, z0, x1: tx, y1: ty, z1: tz, t0: t, dur, target: hit && !e.sentry ? e.id : null, head: false, from: u.id, dmg: L.dmg, w: null, k: 1}); u.firedAt = t; api.ev(S, 'lance', {id: u.id, x: x0, z: z0}) }
/* ---------- the Sporecaster's globs ---------- */
/* lobbed at its target's place (where it will be), high over whatever is between, landing in flight seconds; a splash */
function glob(S, u, G, api) { const e = u.lob, t = S.t; if (!e || t - (u.lobAt || -9) < G.every) return; const d = Math.hypot(e.x - u.x, e.z - u.z); if (d > G.reach) return; u.lobAt = t;
	const T = G.flight, g = 9.81 * S.g, tx = e.x + (e.vx || 0) * T * 0.6 + (S.R() - 0.5) * 2.4, tz = e.z + (e.vz || 0) * T * 0.6 + (S.R() - 0.5) * 2.4, ty = e.y + 0.3, x0 = u.x, y0 = u.y + u.h * 0.85, z0 = u.z;
	S.bw.globs.push({x: x0, y: y0, z: z0, vx: (tx - x0) / T, vz: (tz - z0) / T, vy: (ty - y0 + 0.5 * g * T * T) / T, t0: t, by: u.id, dmg: G.dmg, r: G.r}); u.firedAt = t; api.ev(S, 'lob', {id: u.id, x: x0, z: z0}) }
function globs(S, api) { const F = S.F, g = 9.81 * S.g; S.bw.globs = S.bw.globs.filter(q => { q.vy -= g * DT; q.x += q.vx * DT; q.y += q.vy * DT; q.z += q.vz * DT;
	const f = F.floorAt(q.x, q.z, q.y + 0.2); if (q.vy > 0 || q.y > f + 0.05) return S.t - q.t0 < 8;
	api.ev(S, 'splash', {x: q.x, y: f, z: q.z}); for (const v of S.units) if (!v.rift && v.state == 'alive' && v.phase <= 0) { const d = Math.hypot(v.x - q.x, v.y - f, v.z - q.z); if (d < q.r) { api.hurt(S, v, q.dmg * (1 - d / q.r * 0.6), q.by, false, false); api.ev(S, 'hit', {id: v.id, by: q.by, head: false}) } }
	for (const st of S.bw.sentries) if (st.state == 'alive' && Math.hypot(st.x - q.x, st.z - q.z) < q.r) hurtSentry(S, st, q.dmg * 1.5, api); return false }) }
/* ---------- the Harrow's scream ---------- */
function scream(S, u, H, api) { const t = S.t, e = u.prey; if (u.brace == null) { if (e && e.state == 'alive' && t - (u.screamAt || -99) > H.every && Math.hypot(e.x - u.x, e.z - u.z) < H.reach * 0.7 && !S.F.blocked(u.x, u.y + u.h * 0.8, u.z, e.x, e.y + 1.2, e.z)) { u.brace = t; u.aim = e; api.ev(S, 'brace', {id: u.id, x: u.x, z: u.z}) } return }
	if (t - u.brace < H.brace) return; u.brace = null; u.screamAt = t; const fx = Math.sin(u.yaw), fz = Math.cos(u.yaw), hit = [];
	const inCone = (x, y, z) => { const dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz); if (d > H.reach || d < 0.1) return false; return Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))) < H.cone && !S.F.blocked(u.x, u.y + u.h * 0.8, u.z, x, y, z) };
	for (const v of S.units) if (!v.rift && v.state == 'alive' && v.phase <= 0 && inCone(v.x, v.y + 1.2, v.z)) { v.stunT = H.stun; api.hurt(S, v, H.dmg, u.id, false, false); hit.push(v.id) }
	for (const st of S.bw.sentries) if (st.state == 'alive' && inCone(st.x, st.y + 0.8, st.z)) st.stunT = H.stun + 1;
	api.ev(S, 'scream', {id: u.id, x: u.x, z: u.z, yaw: u.yaw, hit}) }
/* ---------- the Pilferer ---------- */
/* what it goes for: a downed one of the squad (their weapon in hand), or a sentry with none of the squad within 6 m of it */
function thiefGoal(S, u, api) { const N = S.F.nav; let best = null, bd = 32;
	for (const e of S.units) if (!e.rift && e.state == 'downed' && !(e.gone || []).includes(e.weapon) && Object.keys(e.suit.w).length > 1) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < bd) { bd = d; best = e } }
	for (const st of S.bw.sentries) if (st.state == 'alive' && !S.units.some(e => !e.rift && e.state == 'alive' && Math.hypot(e.x - st.x, e.z - st.z) < 6)) { const d = Math.hypot(st.x - u.x, st.z - u.z); if (d < bd) { bd = d; best = st } }
	if (!best) return false; u.prize = best; u.goal = N.nodeAt(best.x, best.z, best.y); return true }
function thieve(S, u, api) { const bw = S.bw, p = u.prize, t = S.t;
	/* at the tear with it: gone for the mission */
	if (u.loot) { if (Math.hypot(u.x - bw.tear.x, u.z - bw.tear.z) < 3.5) { const L = u.loot; if (L.kind == 'weapon') { const o = api.byId(S, L.owner); if (o) (o.gone = o.gone || []).push(L.w) } else { bw.sentries = bw.sentries.filter(x => x.id != L.sid); const o = api.byId(S, L.owner); if (o) { o.sentryTier = 0; o.sentryHp = null } }   /* (a sentry taken: bought again) */
		u.loot = null; u.state = 'dead'; u.goneAt = t + 0.6; u.recalled = true; u.fall = 0; bw.fell++; api.ev(S, 'stolen', {kind: L.kind, owner: L.owner, w: L.w}); api.say(S, 'A', 'stolen') } return }
	if (!p || Math.hypot(p.x - u.x, p.z - u.z) > 1.3 + u.r) return;
	if (p.sentry) { if (p.state != 'alive') return; p.state = 'carried'; u.loot = {kind: 'sentry', sid: p.id, owner: p.owner} }
	else { if (p.state != 'downed' || Object.keys(p.suit.w).length < 2) return; const w = p.weapon, ws = p.suit.w[w], am = p.ammo[w]; p.suit = Object.assign({}, p.suit, {w: Object.fromEntries(Object.entries(p.suit.w).filter(([id]) => id != w))}); delete p.ammo[w]; p.weapon = Object.keys(p.suit.w)[0]; p.charge = 0; p.spin = 0;
		u.loot = {kind: 'weapon', owner: p.id, w, ws, am} }
	u.prize = null; u.goal = bw.tear.node; api.ev(S, 'pilfer', {id: u.id, kind: u.loot.kind, owner: u.loot.owner}); api.say(S, 'A', 'pilfer') }
/* what was dropped, back to its owner when they walk over it */
function loot(S, api) { const bw = S.bw; bw.loot = bw.loot.filter(L => { const o = api.byId(S, L.owner); if (!o || o.state != 'alive' || Math.hypot(o.x - L.x, o.z - L.z) > 1.6 || Math.abs(o.y - L.y) > 1.5) return true;
	if (L.kind == 'weapon') { o.suit = Object.assign({}, o.suit, {w: Object.assign({}, o.suit.w, {[L.w]: L.ws})}); o.ammo[L.w] = L.am || {mag: L.ws.mag, res: L.ws.reserve} }
	else { const st = bw.sentries.find(x => x.id == L.sid); if (st) { st.x = L.x; st.y = L.y; st.z = L.z; st.state = 'alive' } }
	api.ev(S, 'recovered', {id: o.id, kind: L.kind}); return false }) }
/* ---------- sentries ---------- */
/* set down a step ahead of its owner, where there's room (one each); or picked up again (Use by it) */
function place(S, u, api) { const bw = S.bw, F = S.F; if (!u.sentryTier) return false; const had = bw.sentries.find(x => x.owner == u.id);
	if (had && had.state == 'alive' && Math.hypot(had.x - u.x, had.z - u.z) < 2.2) { bw.sentries = bw.sentries.filter(x => x != had); u.sentryHp = had.hp; api.ev(S, 'sentryup', {id: u.id}); return true }
	if (had || S.t < (u.sentryReady || 0)) return false; const x = u.x + Math.sin(u.yaw) * 1.3, z = u.z + Math.cos(u.yaw) * 1.3, y = F.floorAt(x, z, u.y + 0.4); if (Math.abs(y - u.y) > 0.5 || !F.fits(x, z, y, 1.1)) return false;
	const max = SENTRY.hp[u.sentryTier]; bw.sentries.push({id: 'S' + (++bw.sid), sentry: true, owner: u.id, tier: u.sentryTier, max, hp: Math.min(max, u.sentryHp || max), x, y, z, yaw: u.yaw, vx: 0, vz: 0, crouch: false, state: 'alive', cd: 0, stunT: 0, target: null, seekAt: -9, firedAt: -9, h: 1.1});
	u.sentryHp = null; api.ev(S, 'sentrydown', {id: u.id, x, z}); return true }
function hurtSentry(S, st, dmg, api) { if (st.state != 'alive') return; st.hp -= dmg; st.hurtAt = S.t; if (st.hp <= 0) { st.hp = 0; st.state = 'wrecked'; api.ev(S, 'sentrydown', {wrecked: true, x: st.x, z: st.z}); const o = api.byId(S, st.owner); if (o) { o.sentryHp = null; o.sentryReady = S.t + 15 }   /* (wrecked: set down again in 15 s) */ S.bw.sentries = S.bw.sentries.filter(x => x != st); api.say(S, 'A', 'sentry') } }
/* each step: sentries' hits landing; each up and not stunned picks the nearest of them in reach and sight and fires (a gatling's
   rounds, its owner's) */
function sentries(S, api) { const bw = S.bw, t = S.t, R = S.R;
	bw.pend = bw.pend.filter(h => { if (t < h.t) return true; const st = bw.sentries.find(x => x.id == h.sid); if (st) hurtSentry(S, st, h.dmg, api); return false });
	for (const st of bw.sentries) { if (st.state != 'alive') continue; if (st.stunT > 0) { st.stunT -= DT; continue }
		if (t - st.seekAt > 0.3) { st.seekAt = t; let best = null, bd = SENTRY.reach; for (const e of S.units) if (e.rift && e.state == 'alive') { const d = Math.hypot(e.x - st.x, e.z - st.z); if (d < bd && !S.F.blocked(st.x, st.y + 0.9, st.z, e.x, e.y + e.h * 0.5, e.z)) { bd = d; best = e } } st.target = best }
		const e = st.target; if (!e || e.state != 'alive') continue; const want = Math.atan2(e.x - st.x, e.z - st.z); let dy = want - st.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); st.yaw += dy * Math.min(1, DT * 8);
		if (Math.abs(dy) > 0.3 || (st.cd -= DT) > 0) continue; st.cd = SENTRY.every; st.firedAt = t; const d = Math.hypot(e.x - st.x, e.z - st.z), hit = R() < Math.min(0.8, (0.75 - d / SENTRY.reach * 0.35) * (e.r > 0.9 ? 1.3 : 1));
		const x0 = st.x + Math.sin(st.yaw) * 0.5, y0 = st.y + 0.9, z0 = st.z + Math.cos(st.yaw) * 0.5, ty = e.y + (hit ? e.h * 0.5 : e.h + 0.5), tx = e.x + (hit ? 0 : (R() - 0.5) * 2), tz = e.z + (hit ? 0 : (R() - 0.5) * 2);
		S.bolts.push({side: 'A', x0, y0, z0, x1: tx, y1: ty, z1: tz, t0: t, dur: Math.hypot(tx - x0, tz - z0) / 400, target: hit ? e.id : null, head: false, from: st.owner, dmg: SENTRY.dmg[st.tier], w: 'rotary', k: 1});
		if (Math.floor(t * 8) != Math.floor((t - DT) * 8)) api.ev(S, 'sentryshot', {x: x0, z: z0}) } }
/* the pay slip's lines (Part 4b, item 7): the base fee; a sixth of it more for each wave held; the mission's result; the points */
function slip(S, c, pts) { const bw = S.bw, won = S.winner == 'A'; return [['base', c.base], ['waves', Math.round(c.base * bw.wavesWon / WAVES.length)], ['result', won ? c.base : 0], ['perf', pts * 4]] }
const RiftFpBulwark = {WALL, hurtWall, breakWall, repairs, repair, wallD, wearOf, syncWalls, NPC, NPC_K, COND, SENTRY, SURGE, STORM_AIM, support, place, hurtSentry, PROXY, KINDS, WAVES, NEXT, COST, PLANT, CARRY, TAKE, HOME, BREAK0, BREAK, LOSE, MOTE, scaleN, queueOf, offers, costOf, buy, refit, whole, botsBuy, begin, tick, startWave, endWave, spawnRift, taken, bashed, die, stepRift, thinkDef, spawn, slip};
if (isNode) module.exports = RiftFpBulwark; else root.RiftFpBulwark = RiftFpBulwark;
})(typeof window != 'undefined' ? window : globalThis);
