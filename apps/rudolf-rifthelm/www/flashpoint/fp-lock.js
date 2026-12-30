/* ===== Rifthelm: Flashpoint: rockets that lock on (docs/plan-flashpoint.md Part 3; Stage D, Part D10) =====
   The rocket tube, braced (aimed) at an enemy machine or giant, locks on to it, and a rocket fired then steers to it. Without a lock it
   flies as it always has, falling a little.
   - What can be locked (all()): a machine of the other side's (the convoy's, or a turret not one's own: fp-turret.js), or one of the Riftborn's giants (the Carapace, the Harrow, the
     Hivewalker). Never a soldier: against people a rocket is aimed. Each is {id, x, y, z (its middle), r (its half width, m)}.
     Whatever else is to be locked later goes into all().
   - The lock (fp-arms.js lock: {time, cone, keep, reach, turn}): the target inside `cone` degrees of the sight (its own width let off),
     nearer than `reach` m and than the weather lets one see, with nothing between, for `time` s. Once locked it holds inside `keep`
     degrees, and HOLD s through what comes between. It ends with the aim, the weapon put away, a broken visor.
   - Kept on the soldier: u.lock (the target's id, or null), u.lockK (0 to 1: locked), u.lockOut (s without sight of it). The same for
     whoever holds the tube, worked out by a guest for their own soldier too (fp-net.js OWN); the host's is what a rocket goes by.
   - A rocket with a lock (q.seek, the target's id) turns towards it, `turn` degrees a second at most, and holds itself up; it goes
     straight on once the target is gone or behind it.
   The bots carry no rocket tube. All are starting numbers: the plan gives none. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Bw = () => isNode ? require('./fp-bulwark.js') : root.RiftFpBulwark, Sk = () => isNode ? require('./fp-sky.js') : root.RiftFpSky;
const DT = 1 / 30, HOLD = 0.4, RAD = Math.PI / 180;
/* everything a soldier of `side` can lock on to now */
function all(S, side) { const L = [];
	if (S.dr && side == S.dr.def && !S.dr.dead) { const d = S.dr; if (d.x != null) L.push({id: 'crawler', x: d.x, y: d.y + 5.5, z: d.z, r: 6});
		for (const c of d.carriers) if (!(c.down > 0)) L.push({id: 'carrier' + c.i, x: c.x, y: c.y + 2.7, z: c.z, r: 2.6}) }
	for (const g of S.guns || []) if (g.state == 'alive' && g.held != side) L.push({id: g.id, x: g.x, y: g.y, z: g.z, r: 0.7});
	if (S.bw) { const K = Bw().KINDS; for (const u of S.units) if (u.rift && u.side != side && u.state == 'alive' && !(u.phase > 0) && K[u.kind] && K[u.kind].giant) L.push({id: u.id, x: u.x, y: u.y + u.h * 0.6, z: u.z, r: u.r}) }
	return L }
const find = (S, side, id) => id == null ? null : all(S, side).find(q => q.id === id) || null;
/* how far one can lock in this weather */
function reachOf(S, W) { const wx = S.wx && Sk() ? Sk().wxAt(S.wx, S.t) : null; return wx ? Math.min(W.lock.reach, wx.vis) : W.lock.reach }
/* the angle (degrees) between the sight and a target's edge, or null: too far, or something between */
function off(S, o, d, q, reach) { const v = [q.x - o[0], q.y - o[1], q.z - o[2]], L = Math.hypot(v[0], v[1], v[2]); if (L > reach || L < 0.5) return null;
	return Math.max(0, (Math.acos(Math.max(-1, Math.min(1, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / L))) - Math.atan2(q.r, L)) / RAD) }
/* nothing between but the target itself (one of the convoy's boxes says whose it is) */
function clear(S, o, q) { const b = S.F.blocked(o[0], o[1], o[2], q.x, q.y, q.z); if (!b) return true; const y = b.dyn; return !!y && (y.crawler ? q.id == 'crawler' : y.carrier != null && q.id == 'carrier' + y.carrier) }
const drop = u => { u.lock = null; u.lockK = 0; u.lockOut = 0 };
/* a step for a soldier in a person's hands. yaw, pitch: where the sight is; can: whether they could lock at all now (the weapon braced, the
   visor whole); eye: their eyes' height */
function step(S, u, W, yaw, pitch, can, eye, ev) {
	const K = W.lock; if (!K || !can) { if (u.lock != null || u.lockK) drop(u); return }
	const o = [u.x, u.y + eye, u.z], c = Math.cos(pitch), d = [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c], reach = reachOf(S, W), L = all(S, u.side);
	const done = u.lockK >= 1; let q = u.lock != null ? L.find(x => x.id === u.lock) : null; if (!q) drop(u);
	const at = q ? off(S, o, d, q, reach) : null; let good = q && at != null && at <= (done ? K.keep : K.cone) && clear(S, o, q);
	/* until it is locked, whatever is nearer the sight takes its place (by a degree, so that two side by side don't take turns) */
	if (!done || !q) { let best = null, ba = good ? at - 1 : K.cone; for (const x of L) { if (x === q) continue; const a = off(S, o, d, x, reach); if (a != null && a <= ba && clear(S, o, x)) { ba = a; best = x } }
		if (best) { q = best; good = true; u.lock = best.id; u.lockK = 0; u.lockOut = 0; ev(S, 'locking', {id: u.id}) } }
	if (!q) return;
	if (!good) { if ((u.lockOut = (u.lockOut || 0) + DT) > HOLD) drop(u); return }
	u.lockOut = 0; if (u.lockK < 1) { u.lockK = Math.min(1, u.lockK + DT / K.time); if (u.lockK > 1 - 1e-6) { u.lockK = 1; ev(S, 'locked', {id: u.id}) } } }
/* what a rocket fired now steers to: the lock's id, or null */
const seek = (u, W) => W.lock && u.lockK >= 1 && u.lock != null ? u.lock : null;
/* a rocket's step: its velocity turned towards its target. true: steering (nothing pulls it down meanwhile) */
function steer(S, q, W) { if (q.seek == null) return false; const t = find(S, q.side, q.seek); if (!t) { q.seek = null; return false }
	const sp = Math.hypot(q.vx, q.vy, q.vz) || 1, a = [q.vx / sp, q.vy / sp, q.vz / sp], v = [t.x - q.x, t.y - q.y, t.z - q.z], L = Math.hypot(v[0], v[1], v[2]) || 1, b = v.map(x => x / L), dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	if (dot < 0) { q.seek = null; return false }
	const ang = Math.acos(Math.min(1, dot)), most = W.lock.turn * RAD * DT; let n = b; if (ang > most) { const s = Math.sin(ang), i = Math.sin(ang - most) / s, j = Math.sin(most) / s; n = a.map((x, k) => x * i + b[k] * j) }
	q.vx = n[0] * sp; q.vy = n[1] * sp; q.vz = n[2] * sp; return true }
const RiftFpLock = {HOLD, all, find, step, seek, steer, drop, reachOf};
if (isNode) module.exports = RiftFpLock; else root.RiftFpLock = RiftFpLock;
})(typeof window != 'undefined' ? window : globalThis);
