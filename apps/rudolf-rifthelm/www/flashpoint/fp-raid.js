/* ===== Flashpoint: a colony's defence against a raid (docs/plan-flashpoint.md Part 2d's security, the owner's choices of
   2026-12-19). The mercenary is hired by a colony whose surface port pirates raid that day (raids.js decides the day, as it
   does for Rifthelm's pilots), and fights with the colony's militia (side A) at the port (fp-road.js colonyport):
   - the raiders (side B, a criminal faction's) come down on the landing field in waves, as many as the raid's size says
     (raids.js size: two raiders' ships, three waves; three, four waves; four, five; (0.31.0) one, what is left of a raid beaten in the air, two), each wave a few more soldiers than
     the last; a raider killed stays dead; the next wave lands when the last is down, or after 75 s, whichever is first;
   - what they're after is the stockpile in the middle of the yard (F.RING across): while raiders stand there with no
     militia, they load it (faster the more of them), and loaded in full, they're off with it: the raid is lost;
   - the militia come back by pod from the colony's buildings, as often as they fall;
   - every wave down: the raid is driven off. Not loaded by 25 minutes (the battle's limit): driven off too.
   - (0.21.0) a raid of three or four ships is a team battle over the port's three points instead (PT_R, CAP, GOAL below).
   The bots go about it as king of the hill's do: the raiders at the stockpile in waves, the militia holding it from cover
   (fp-battle.js's own goals, with S.ring kept as the stockpile's); only the cannon and its capital ships are not here.
   Pure, for node and the page. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const DT = 1 / 30;
/* the waves by the raid's size; the soldiers in each wave; how long a wave is given before the next lands */
const WAVES = {1: [3, 5], 2: [3, 5, 8], 3: [3, 5, 6, 8], 4: [3, 4, 6, 7, 8]}, NEXT = 75, GAP = 6;
/* loading: one raider alone takes about 110 s to load it all, each more 15% faster */
const LOAD = 1 / 110, MORE = 0.15;
/* (0.21.0) a big raid (three or four raiders' ships): a team battle over the port's three points (F.POINTS). A side alone at a
   point (within PT_R) turns it its way, from the other's to its own in CAP s (faster with more of them); each point held adds
   a point a second to its side's score. The militia drive the raid off at GOAL; the raiders at theirs have stripped the port
   (a four-ship raid needs less). Both sides come back as often as they fall: the militia at their buildings, the raiders by
   pod on the landing field. At the battle's limit the higher score wins; level, the raiders give up. */
const PT_R = 12, CAP = 10, GOAL = {3: {A: 600, B: 600}, 4: {A: 600, B: 540}};

function begin(S, opts) {
	const n = Math.max(1, Math.min(4, Math.round(opts.raiders || 2))), waves = WAVES[n];
	S.raid = {n, waves, wave: 0, landAt: 4, waveAt: 0, load: 0, said: {}, down: 0, total: waves.reduce((a, b) => a + b, 0)};
	S.ring = {p: 1, held: 'A', heldAt: 0, contested: false, lastShot: 1e9, lastSide: 'A'};
	/* (0.21.0) a big raid: the three points, the landing control the raiders', the other two the militia's; everyone on the field */
	if (n >= 3 && S.F.POINTS) { const rd = S.raid; rd.kind = 'points'; rd.waves = []; rd.total = 0; rd.goal = GOAL[n]; rd.score = {A: 0, B: 0};
		rd.pts = S.F.POINTS.map((q, i) => ({i, id: q.id, name: q.name, x: q.x, z: q.z, p: q.id == 'control' ? -1 : 1, held: q.id == 'control' ? 'B' : 'A', contested: false, at: {A: 0, B: 0}}));
		return }
	/* the raiders all start out of the battle: each wave brings some of them in */
	for (const u of S.units) if (u.side == 'B') { u.state = 'dead'; u.out = true; u.respawn = 1e9; u.hp = 0; u.x = 0; u.z = -200 }
}
/* a soldier's return: the militia by pod from their buildings; a raider never */
function spawnAt(S, u) { if (u.side == 'B') return S.raid.kind == 'points' ? {x: S.F.BASE.B.x + (S.R() - 0.5) * 20, z: S.F.BASE.B.z + (S.R() - 0.5) * 8} : false; const b = S.F.BASE.A; return {x: b.x + (S.R() - 0.5) * 20, z: b.z + (S.R() - 0.5) * 8} }
function tick(S, api) {
	const rd = S.raid, F = S.F, t = S.t, RING = F.RING || 12; if (S.over) return;
	if (rd.kind == 'points') return tickPts(S, api);
	/* a wave lands */
	const alive = S.units.filter(u => u.side == 'B' && !u.out);
	if (rd.wave < rd.waves.length && t >= rd.landAt && (rd.wave == 0 || !alive.length || t - rd.waveAt >= NEXT)) {
		const k = rd.waves[rd.wave], free = S.units.filter(u => u.side == 'B' && u.out).slice(0, k);
		for (const u of free) { u.out = false; u.state = 'dead'; u.respawn = 0 }   /* (fp-battle.js's respawn brings each down by pod on the landing field) */
		rd.wave++; rd.waveAt = t; rd.landAt = 1e9; api.ev(S, 'wave', {wave: rd.wave, of: rd.waves.length, k: free.length});
		api.say(S, 'A', rd.wave == 1 ? 'raidin' : rd.wave == rd.waves.length ? 'lastwave' : 'raidwave', {n: rd.wave, of: rd.waves.length}); api.say(S, 'B', 'landed', {n: rd.wave}) }
	/* a raider down stays down; the wave's end gives the next a few seconds' pause */
	for (const u of S.units) if (u.side == 'B' && !u.out) { if (u.state == 'alive' || u.state == 'pod') u.landed = true; else if (u.state == 'dead' && u.landed) { u.out = true; u.landed = false; u.respawn = 1e9; rd.down++ } }
	const up = S.units.filter(u => u.side == 'B' && !u.out);
	if (rd.wave > 0 && !up.length && rd.landAt == 1e9) {
		if (rd.wave >= rd.waves.length) { end(S, 'A', 'driven', api); return }
		rd.landAt = t + GAP; api.say(S, 'A', 'wavedown', {n: rd.wave}) }
	if (up.length && rd.landAt == 1e9 && t - rd.waveAt >= NEXT && rd.wave < rd.waves.length) rd.landAt = t;
	/* the stockpile: raiders there with no militia load it; the ring's state kept for the bots */
	const live = u => u.state == 'alive' && !(u.phase > 0), inA = S.units.filter(u => u.side == 'A' && live(u) && Math.hypot(u.x, u.z) < RING), inB = up.filter(u => live(u) && Math.hypot(u.x, u.z) < RING);
	for (const u of inA.concat(inB)) u.pts.obj += DT;
	const rg = S.ring, was = rg.held; rg.contested = inA.length > 0 && inB.length > 0; rg.held = inB.length && !inA.length ? 'B' : 'A'; rg.p = rg.held == 'A' ? 1 : -1;
	if (rg.held != was) { rg.heldAt = t; api.ev(S, 'ring', {held: rg.held, was}); if (rg.held == 'B') { api.say(S, 'A', 'loading'); api.say(S, 'B', 'atstock') } }
	if (rg.held == 'B') { rd.load = Math.min(1, rd.load + DT * LOAD * (1 + MORE * (inB.length - 1)));
		for (const m of [25, 50, 75]) if (rd.load * 100 >= m && !rd.said[m]) { rd.said[m] = 1; api.say(S, 'A', 'loaded', {p: m}); api.say(S, 'B', 'loadedus', {p: m}) }
		if (rd.load >= 1) { end(S, 'B', 'looted', api); return } }
	if (t >= api.LIMIT) end(S, 'A', 'time', api);
}
/* (0.21.0) a big raid's points and scores */
function tickPts(S, api) {
	const rd = S.raid, t = S.t, live = u => u.state == 'alive' && !(u.phase > 0);
	for (const p of rd.pts) { const near = s => S.units.filter(u => u.side == s && live(u) && Math.hypot(u.x - p.x, u.z - p.z) < PT_R), a = near('A'), b = near('B');
		for (const u of a.concat(b)) u.pts.obj += DT; p.at = {A: a.length, B: b.length}; p.contested = a.length > 0 && b.length > 0;
		if (!p.contested && (a.length || b.length)) { const s = a.length ? 1 : -1, k = Math.max(a.length, b.length); p.p = Math.max(-1, Math.min(1, p.p + s * DT * 2 / CAP * (1 + 0.25 * (k - 1)))) }
		const was = p.held; if (p.p >= 1) p.held = 'A'; else if (p.p <= -1) p.held = 'B'; else if ((p.held == 'A' && p.p <= 0) || (p.held == 'B' && p.p >= 0)) p.held = null;
		if (p.held != was) { api.ev(S, 'point', {pt: p.i, held: p.held, was});
			if (p.held) { const o = p.held == 'A' ? 'B' : 'A'; api.say(S, p.held, 'ptours', {pt: p.name}); api.say(S, o, 'ptlost', {pt: p.name}); for (const u of S.units) if (u.side == p.held && live(u) && Math.hypot(u.x - p.x, u.z - p.z) < PT_R) u.pts.caps++ }
			else api.say(S, was, 'ptgoing', {pt: p.name}) }
		if (p.held) rd.score[p.held] += DT }
	for (const s of ['A', 'B']) for (const m of [0.5, 0.8]) if (rd.score[s] >= rd.goal[s] * m && !rd.said[s + m]) { rd.said[s + m] = 1; api.say(S, 'A', s == 'A' ? 'ptnear' : 'ptthem', {p: Math.round(m * 100)}) }
	if (rd.score.A >= rd.goal.A) { end(S, 'A', 'driven', api); return } if (rd.score.B >= rd.goal.B) { end(S, 'B', 'looted', api); return }
	if (t >= api.LIMIT) { const fa = rd.score.A / rd.goal.A, fb = rd.score.B / rd.goal.B; end(S, fb > fa ? 'B' : 'A', fb > fa ? 'looted' : 'time', api) } }
/* (0.21.0) a bot in a big raid, every half second: spread over the points by its number, the ones its side doesn't hold first;
   at its point, round it, closing on an enemy in it */
function thinkPts(S, u) { const rd = S.raid, me = u.side, mine = rd.pts.filter(p => p.held == me && !p.contested), want = rd.pts.filter(p => p.held != me || p.contested);
	u.reviving = null; const order = me == 'A' ? [2, 1, 0] : [0, 1, 2];   /* (each side's own end first) */
	let p; if (want.length) { const w = want.slice().sort((x, y) => order.indexOf(x.i) - order.indexOf(y.i)); p = u.i % 4 == 3 && mine.length ? mine[u.i % mine.length] : w[u.i % Math.min(2, w.length)] } else p = rd.pts[u.i % 3];
	const a = u.i * 1.9 + S.t * 0.04, r = p.held == me && !p.contested ? 6 + (u.i % 3) * 2 : 3; u.goal = [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r];
	if (p.contested && Math.hypot(u.x - p.x, u.z - p.z) < PT_R + 4) { let ne = null, nd = 1e9; for (const e of S.units) if (e.side != me && e.state == 'alive' && Math.hypot(e.x - p.x, e.z - p.z) < PT_R) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < nd) { nd = d; ne = e } } if (ne) u.goal = [ne.x, ne.z] } }
function end(S, who, how, api) { if (S.over) return; S.over = S.t; S.winner = who; S.how = how;
	if (who == 'A') { api.say(S, 'A', how == 'time' ? 'heldout' : 'driven'); api.say(S, 'B', 'beaten') } else { api.say(S, 'A', 'looted'); api.say(S, 'B', 'away') }
	api.ev(S, 'ended', {winner: who, how}) }
/* a raider, every half second: straight for the stockpile (no waiting for numbers, as king of the hill's attackers do), each
   from its own side of it; at it, round to the nearest militia there. Raiders don't stop to revive one another */
function think(S, u) { const d0 = Math.hypot(u.x, u.z), RING = S.F.RING || 12, a = (u.i / 8) * Math.PI + Math.PI * 1.25; u.reviving = null;
	if (d0 > RING + 6) { const k = Math.min(1, (d0 - RING) / 50); u.goal = [Math.cos(a) * 9 * (1 - k) + (u.lane || 0) * 0.5 * k, Math.sin(a) * 5 * (1 - k) - (d0 - 6) * k * 0.6] }
	else u.goal = [Math.cos(a + S.t * 0.05) * 5, Math.sin(a + S.t * 0.05) * 5];
	if (S.ring.contested && d0 < RING + 4) { let ne = null, nd = 1e9; for (const e of S.units) if (e.side == 'A' && e.state == 'alive' && Math.hypot(e.x, e.z) < RING) { const dd = Math.hypot(e.x - u.x, e.z - u.z); if (dd < nd) { nd = dd; ne = e } } if (ne) u.goal = [ne.x, ne.z] } }
/* a bot that wants to go somewhere and hasn't, for a second and a half (a container, a car, a building's corner across its
   straight line): two seconds' detour to one side of it, the side by turns, then on again */
function unstick(S, u) { const t = S.t, g = u.goal; if (!g || u.state != 'alive') return;
	if (u.detour && t < u.detour.until) { u.goal = [u.detour.x, u.detour.z]; return } if (u.detour) { u.goal = u.detour.back; u.detour = null }
	const far = Math.hypot(g[0] - u.x, g[1] - u.z) > 2.5; if (!u.chk || t - u.chk.t >= 1.5) { const moved = u.chk ? Math.hypot(u.x - u.chk.x, u.z - u.chk.z) : 9; u.chk = {t, x: u.x, z: u.z};
		if (far && moved < 0.8 && !u.aim) { u.turn = -(u.turn || 1); const dx = g[0] - u.x, dz = g[1] - u.z, n = Math.hypot(dx, dz) || 1; u.detour = {until: t + 2, x: u.x - dz / n * 7 * u.turn - dx / n * 2, z: u.z + dx / n * 7 * u.turn - dz / n * 2, back: g}; u.goal = [u.detour.x, u.detour.z] } } }
/* how many raiders are left to come or still up */
const left = S => { const rd = S.raid; if (rd.kind == 'points') return 0; return S.units.filter(u => u.side == 'B' && !u.out).length + rd.waves.slice(rd.wave).reduce((a, b) => a + b, 0) };
const RiftFpRaid = {WAVES, NEXT, GAP, LOAD, MORE, PT_R, CAP, GOAL, begin, spawnAt, tick, end, left, think, thinkPts, unstick};
if (isNode) module.exports = RiftFpRaid; else root.RiftFpRaid = RiftFpRaid;
})(typeof window != 'undefined' ? window : globalThis);
