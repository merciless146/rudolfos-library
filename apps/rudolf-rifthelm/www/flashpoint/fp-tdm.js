/* ===== Rifthelm: Flashpoint: team deathmatch (docs/plan-flashpoint.md Part 4c) =====
   The mode's rules and its bots, called by fp-battle.js when a battle's mode is 'tdm', on one of fp-halls.js's places.
   - A kill (a down counts as one, Part 1b item 9) scores a point for the killer's side. The first side to 75 wins, or
     whoever leads at ten minutes; a tie plays one more minute, then stands (no winner). Nothing to hold, no cannon, no ship.
   - Clones come back in half the suit's own time (5 s in Standard gear) at one of the three relays at their end, the one
     farthest from any enemy and from where they last fell; an end the enemy has pushed into is left for the other one.
   - The radio: the lead changing, ten kills to go, the last minute, the extra one.
   - The bots go by the place's ways (fp-halls.js nav). Each has a part of the place it favours; they go where an enemy was
     last seen or heard by any of their side, break off to get their shield back, revive their own, slow down at corners and
     doorways with an enemy about, and see only what's in front of them (or within 6 m, or whoever just hit them).
   - (0.13.0) Where there's no air (Habitat Ring's breaches), a bot whose seal is broken keeps out, and leaves when its reserve is
     half gone.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const LIMIT = 75, TIME = 600, EXTRA = 60, BACK = 0.5, BLEED = 7, REACT = 1.5, AIM = 0.62;
const FOV = 1.75, HEAR = 20, STALE = 6;   /* (how far to either side a bot sees, in radians; how far off it hears a shot; how long what it knows lasts) */
/* where each of a side's eight likes to be */
const LIKES = ['in', 'up', 'yardR', 'under', 'yardL', 'in', 'up', 'yardR'];
const foeOf = s => s == 'A' ? 'B' : 'A';
function begin(S) { S.score = {A: 0, B: 0}; S.limit = LIMIT; S.time = TIME; S.lead = null; S.known = {A: {}, B: {}}; S.deaths = []; S.heard = 0 }
/* a post's part of the place, from a side's own point of view (its right, facing the enemy) */
const partOf = (p, side) => p.level != 'yard' ? p.level : (side == 'A' ? p.x : -p.x) > 0 ? 'yardR' : 'yardL';
/* a kill: api the battle's own calls {say, ev, end} */
function kill(S, k, u, api) {
	S.deaths.push({t: S.t, x: u.x, z: u.z, y: u.y, side: u.side}); if (S.deaths.length > 30) S.deaths.shift();
	u.fellAt = [u.x, u.z]; if (!k || k.side == u.side || S.over) return;
	const a = k.side, b = foeOf(a); S.score[a]++;
	const lead = S.score.A == S.score.B ? null : S.score.A > S.score.B ? 'A' : 'B';
	if (lead && lead != S.lead) { if (S.lead || S.score[lead] >= 3) { api.say(S, lead, 'lead'); api.say(S, foeOf(lead), 'behind') } S.lead = lead; api.ev(S, 'lead', {side: lead}) }
	if (S.score[a] == S.limit - 10) { api.say(S, a, 'ten'); api.say(S, b, 'tenfoe') }
	if (S.score[a] >= S.limit) end(S, a, 'score', api);
}
function end(S, who, how, api) { S.over = S.t; S.winner = who; S.how = how; if (who) { api.say(S, who, 'wonkills'); api.say(S, foeOf(who), 'lostkills') } else for (const s of ['A', 'B']) api.say(S, s, 'draw'); api.ev(S, 'ended', {winner: who, how}) }
/* each step: the clock */
function clock(S, api) {
	const t = S.t; if (!S.said.minute && t >= S.time - 60) { S.said.minute = 1; for (const s of ['A', 'B']) api.say(S, s, 'minute') }
	if (t < S.time) return;
	if (S.score.A == S.score.B && !S.extra) { S.extra = true; S.time += EXTRA; for (const s of ['A', 'B']) api.say(S, s, 'tie'); return }
	end(S, S.score.A == S.score.B ? null : S.score.A > S.score.B ? 'A' : 'B', S.score.A == S.score.B ? 'draw' : 'time', api);
}
/* where a clone comes back: {x, z, y, relay}. Each relay by how far the nearest enemy is (40 m is as good as it gets); less
   for where this soldier, or another of the side, has just fallen. The other end's only when no relay at one's own is clear */
function spawn(S, u, api) {
	const F = S.F, N = F.nav, foes = S.units.filter(e => e.side != u.side && e.state == 'alive');
	const far = (x, z) => foes.reduce((m, e) => Math.min(m, Math.hypot(e.x - x, e.z - z)), 60);
	const rate = r => { let s = Math.min(40, far(r.x, r.z)); if (u.fellAt && Math.hypot(u.fellAt[0] - r.x, u.fellAt[1] - r.z) < 14) s -= 10; for (const d of S.deaths) if (d.side == u.side && S.t - d.t < 8 && Math.hypot(d.x - r.x, d.z - r.z) < 12) s -= 4; return s + S.R() * 6 };
	const list = F.RELAYS.map(r => ({r, own: r.side == u.side, d: far(r.x, r.z), s: rate(r)})), own = list.filter(q => q.own), deep = foes.filter(e => Math.hypot(e.x - F.BASE[u.side].x, (e.z - F.BASE[u.side].z) * 1.6) < 22).length;
	let from = own.filter(q => q.d > 13); if (!from.length || deep >= 4) { const other = list.filter(q => !q.own && q.d > 16); if (other.length) from = from.concat(other) } if (!from.length) from = list;
	from.sort((a, b) => b.s - a.s); const r = from[0].r; let best = r.near[0], bs = -1e9;
	for (let k = 0; k < 14; k++) { const q = r.near[Math.floor(S.R() * r.near.length)], x = N.x[q], z = N.z[q], y = N.y[q]; let m = 60, seen = false; for (const e of foes) { const d = Math.hypot(e.x - x, e.z - z); m = Math.min(m, d); if (!seen && d < 60 && !F.blocked(e.x, e.y + 1.6, e.z, x, y + 1.2, z)) seen = true }
		if (S.units.some(f => f != u && f.state == 'alive' && Math.hypot(f.x - x, f.z - z) < 1)) m -= 20; const s = m + (seen ? 0 : 60); if (s > bs) { bs = s; best = q } }
	return {x: N.x[best], z: N.z[best], y: N.y[best], relay: r} }
/* ---------- the bots ---------- */
/* what a bot can see: in front of it, or near, or whoever has just hit it */
const aware = (S, u, e, d) => { if (d < 6 || (u.hitBy == e.id && S.t - u.hurtAt < 2.5)) return true; let a = Math.atan2(e.x - u.x, e.z - u.z) - u.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < FOV };
const tell = (S, side, e) => { S.known[side][e.id] = {x: e.x, y: e.y, z: e.z, t: S.t} };
/* shots heard: each side learns about where the other's last ones came from */
function hear(S) { for (const e of S.events) { if (e.n <= S.heard) continue; S.heard = e.n; if (e.type != 'shot' && e.type != 'bash') continue; const s = S.units.find(u => u.id == e.id); if (!s) continue;
	if (S.units.some(u => u.side != s.side && u.state == 'alive' && Math.hypot(u.x - s.x, u.z - s.z) < HEAR)) tell(S, foeOf(s.side), s) } }
/* a place near by where the one who is shooting can't see: {node} or null */
function hide(S, u, from) { const F = S.F, N = F.nav, D = N.wayTo(u.at); let best = null, bs = 1e9;
	for (let k = 0; k < 26; k++) { const a = S.R() * 6.283, d = 2 + S.R() * 9, q = N.nodeAt(u.x + Math.cos(a) * d, u.z + Math.sin(a) * d, u.y); if (q < 0 || D[q] > 14) continue; if (!F.blocked(from.x, from.y + 1.6, from.z, N.x[q], N.y[q] + 1.1, N.z[q])) continue; const s = D[q] - Math.hypot(N.x[q] - from.x, N.z[q] - from.z) * 0.3; if (s < bs) { bs = s; best = q } }
	return best }
/* what to do next, every half second (fp-battle.js stepBot): sets u.node, the place to go to, and u.alert */
function think(S, u, api) {
	const F = S.F, N = F.nav, t = S.t, R = S.R, K = S.known[u.side]; u.at = N.nodeAt(u.x, u.z, u.y); u.reviving = null; if (u.at < 0) return;
	/* hurt, with the shield gone: out of sight until it's back */
	const foe = u.aim || (u.hitBy && t - u.hurtAt < 2 ? api.byId(S, u.hitBy) : null);
	if (!u.hideT && u.sh <= 0 && u.hp < u.suit.hp * 0.6 && foe && t - u.hurtAt < 1.5 && R() < 0.5) { const q = hide(S, u, foe); if (q != null) { u.node = q; u.hideT = t + 6.5 } }
	if (u.hideT) { if (t > u.hideT || u.sh >= u.suit.sh * 0.8) u.hideT = 0; else return }
	/* a medic, and one of their own down near by */
	if (u.medic && u.inj > 0 && api.works(u, 'injector') && !u.aim) { let best = null, bd = 26; for (const f of S.units) if (f.side == u.side && f.state == 'downed' && f.downT > 5 && !S.units.some(m => m != u && m.reviving == f.id)) { const d = Math.hypot(f.x - u.x, f.z - u.z) + Math.abs(f.y - u.y) * 4; if (d < bd) { bd = d; best = f } } if (best) { const q = N.nodeAt(best.x, best.z, best.y); if (q >= 0 && N.wayTo(q)[u.at] < 34) { u.reviving = best.id; u.node = q; return } } }
	/* where an enemy was last seen or heard: the nearest, by the way there */
	let hot = null, hd = 34; for (const id in K) { const k = K[id]; if (t - k.t > STALE) { delete K[id]; continue } const e = api.byId(S, id); if (!e || e.state != 'alive') { delete K[id]; continue } const d = Math.hypot(k.x - u.x, k.z - u.z) + Math.abs(k.y - u.y) * 3 + (t - k.t); if (d < hd) { hd = d; hot = k } }
	u.alert = !!hot;
	/* (0.28.0) one whose weapon reaches no further than a room (the lever-action shotgun: bot.close) always goes to them */
	if (hot && (u.hunts || (api.WEAPONS[u.weapon].bot || {}).close)) { const q = N.nodeAt(hot.x, hot.z, hot.y); if (q >= 0 && N.wayTo(q)[u.at] < 24) { u.node = q; u.post = null; return } }
	/* (0.13.0) its seal broken where there's no air, its reserve half gone: out to the nearest post with air */
	const sealed = !F.vacuum || api.works(u, 'seal'), airless = p => F.vacuum && F.vacuum(p.x, p.y + 1, p.z);
	if (!sealed && u.vac && u.air < 30) { let best = null, bd = 1e9; for (const p of F.POSTS) { if (airless(p)) continue; const d = N.wayTo(p.node)[u.at]; if (d < bd) { bd = d; best = p } } if (best && u.post != best) { u.post = best; u.node = best.node; u.postT = t + 20; u.hunts = false } return }
	/* otherwise from post to post: those of the part it likes, and towards the enemy's end more than its own (and none without air, its seal broken) */
	const there = u.node != null && N.wayTo(u.node)[u.at] < 2;
	if (u.post == null || there || t > u.postT) { const dir = u.side == 'A' ? -1 : 1, like = LIKES[u.i]; let best = null, bs = -1e9; for (const p of F.POSTS) { if (p.node == u.node || (!sealed && airless(p))) continue; const s = R() * 10 + (partOf(p, u.side) == like ? 11 : 0) - Math.abs(p.z * dir - 5) / 5; if (s > bs) { bs = s; best = p } }
		u.post = best; u.node = best.node; u.postT = t + 20; u.hunts = R() < 0.6 } }
/* how it moves there (fp-battle.js stepBot): the velocity wanted, as {x, z, sp} */
function steer(S, u, sp) {
	const F = S.F, N = F.nav, t = S.t; if (u.node == null || u.node < 0) return {x: 0, z: 0, sp: 0};
	if (u.way == null || t - u.wayAt > 0.2 || Math.hypot(u.way.x - u.x, u.way.z - u.z) < 0.25) { u.way = N.steer(u.x, u.z, u.y, u.node); u.wayAt = t;
		/* stood still for a second with somewhere to go: another way */
		if (u.way && u.way.left > 1.5 && !u.aim) { if (u.lastAt && Math.hypot(u.lastAt[0] - u.x, u.lastAt[1] - u.z) < 0.5) { if (t - u.lastAt[2] > 1.5) { u.post = null; u.node = null; u.lastAt = null; const q = N.nodeAt(u.x + (S.R() - 0.5) * 3, u.z + (S.R() - 0.5) * 3, u.y); if (q >= 0) { const x = u.x + (N.x[q] - u.x) * 0.2, z = u.z + (N.z[q] - u.z) * 0.2; if (F.fits(x, z, u.y, 1.8) && F.fits(x, z, Math.max(u.y, F.floorAt(x, z, u.y)), 1.8)) { u.x = x; u.z = z } } return {x: 0, z: 0, sp: 0} }   /* (0.30.0: only to where it fits, on the floor it would stand on: it could put a body in a wall) */ } else u.lastAt = [u.x, u.z, t] } else u.lastAt = null }
	const w = u.way; if (!w || (w.left < 0.8 && !w.drop)) return {x: 0, z: 0, sp: 0};
	const dx = w.x - u.x, dz = w.z - u.z, d = Math.hypot(dx, dz) || 1;
	/* a corner or a doorway with an enemy about: taken slowly */
	if (u.alert && !u.hideT && w.left > 3 && d < 1.6 && !w.drop) sp *= 0.6; else if (!u.alert && !u.aim && t - u.born > 6) sp *= 0.8;
	return {x: dx / d, z: dz / d, sp} }
const RiftFpTdm = {LIMIT, TIME, EXTRA, BACK, BLEED, REACT, AIM, HEAR, begin, kill, end, clock, spawn, aware, tell, hear, think, steer, partOf};
if (typeof module != 'undefined') module.exports = RiftFpTdm; else root.RiftFpTdm = RiftFpTdm;
})(typeof window != 'undefined' ? window : globalThis);
