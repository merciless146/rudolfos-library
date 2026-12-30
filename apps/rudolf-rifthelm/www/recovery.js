/* ===== Rifthelm: recovery contracts (L4.8; docs/plan-rifthelm-sites.md, "How it fits the rest of the game", Factions) =====
   "A navy posts them for its own fresh wrecks within 8 pc (the recorder, and 500 SU a parsec more). Syndicates post the
   opposite: bring them a power's recorder." Each is about one wreck of this season, one of those the port's salvage notices
   know (wrecksites.js notices), whose flight recorder the pilot has not taken.
   - 'recover', at a great power's ports, for its own lost ship: pays what the recorder is worth to it and 500 SU a parsec,
     in its coin. Handed over on docking at any of its ports, as a recorder is returned: its standing and, lost on a front,
     its war effort come with it (wrecksites.js deal).
   - 'leak', at a port nobody holds, for a gang that wants what a power's ship recorded: twice the recorder's worth and 500 SU
     a parsec, in the pilot's own coin less the free traders' cut. Handed over at any port nobody holds, as one is sold there:
     its power minds. Not for a gang whose quiet backer that power is.
   - The missions: {kind: 'recovery', type, issuer (whose standing the work moves: encounters.js settle), of (whose ship), site,
     world, ship, until (the season's last day), have (its recorder is in hand), back: {star, portName}}. The recorder taken
     from that wreck carries the mission's id (c), so it is that one and no other that counts.
   - Taken on, its wreck is known: a navigation target on arriving, beacon or no beacon.
   - The season turned with the recorder not taken, the wreck is gone and the contract with it: nobody holds it against the
     pilot. The recorder parted with elsewhere, it has failed.
   Not for a wing's guest: the wrecks' days are the host's, and only the host takes recorders. Numbers are *start*.
   Pure functions on plain data: tests/rifthelm_ties_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), S = req('ships.js', 'RiftShips'), W = req('wrecksites.js', 'RiftWrecks');
/* perPc: SU a parsec; days: to do it in; left: a wreck with fewer days of its season than this is not posted; most: at a
   port at once; cut: the free traders' */
const RC = {perPc: 500, days: 20, left: 4, most: 2, max: 3, cut: 0.08};
const at = s => [s.x, s.y, s.z], nm = id => ((F.byId(id) || {}).name || '').replace(/^The /, ''), aAn = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
const sound = m => !!m && m.kind == 'recovery' && (m.type == 'recover' || m.type == 'leak') && typeof m.site == 'string' && typeof m.wreckStar == 'string' && typeof m.world == 'string' && Number.isFinite(m.until) && !!m.back && !!m.back.star && typeof m.back.star.id == 'string';
const mine = P => ((P && P.missions) || []).filter(m => !m.done && sound(m));
const seasonEnd = day => (F.seasonOf(day) + 1) * F.SEASON_DAYS;

/* today's at a port. holder: the power it trades under (null: nobody); portName: the port's */
function offers(P, star, port, holder, day, portName) {
	if (!port || !star || star.rift || star.heart) return []; const by = holder && F.byId(holder), free = W.freePort(port, holder); if (holder ? !by || by.kind != 'major' : !free) return [];
	const d0 = Math.floor(day), until = seasonEnd(d0); if (until - d0 < RC.left) return [];
	const r = G.rng(G.hashStr('recovery:' + star.id + ':' + d0)), gangs = F.minors().filter(x => x.type == 'criminal'), busy = new Set(mine(P).map(m => m.wreckStar + '|' + m.site)), out = [];
	for (const x of W.notices(star, d0)) {
		const w = x.site, draw = r(), gang = holder ? null : gangs[Math.floor(draw * gangs.length) % gangs.length], of = F.byId(w.faction);
		if (out.length >= RC.most || W.recorder(w) != 'rec' || !of || of.kind != 'major' || (holder ? of.id != holder : !gang || gang.sponsor == of.id)) continue;
		if (busy.has(x.star.id + '|' + w.id) || W.has(W.recOf(P, x.star.id, w), W.REC)) continue;
		const n = W.stepOf(w), su = W.CS.rec.su * n * (holder ? 1 : W.CS.rec.black) + RC.perPc * x.d, code = holder ? by.currency.code : F.byId(P.origin).currency.code, h = S.hull(w.ship) || {name: 'ship'};
		out.push({id: 'rc:' + star.id + ':' + (port.id || 'orbital') + ':' + d0 + ':' + out.length, kind: 'recovery', type: holder ? 'recover' : 'leak', issuer: holder || gang.id, of: of.id, star: {id: x.star.id, name: x.star.name, at: at(x.star)}, wreckStar: x.star.id, systemName: x.star.name, site: w.id, world: w.world, ship: w.ship, until,
			back: {star: {id: star.id, name: star.name, at: at(star)}, portName: portName || star.name + '\'s port'}, text: (holder ? 'Recover the flight recorder of our ' + h.name : 'Bring the flight recorder of ' + aAn(nm(of.id)) + ' ' + h.name) + ', down on ' + w.world,
			reward: Math.round(su * E.rate(code, d0) * (holder ? 1 : 1 - RC.cut)), currency: code, dist: x.d, age: x.age, posted: d0});
	}
	return out;
}
/* take one: its wreck is known from now on */
function accept(P, m, day) {
	P.missions = P.missions || [];
	if (P.missions.filter(x => !x.done).length >= RC.max) return {ok: false, why: 'You can hold three missions at once.'};
	const x = Object.assign({}, m, {accepted: Math.floor(day), due: Math.floor(day) + RC.days, have: false, done: false});
	P.missions.push(x); W.find(P, m.wreckStar, m.site, day); return {ok: true, mission: x};
}
/* the contract a wreck is wanted for, while its recorder is not in hand */
const wanted = (P, starId, site) => mine(P).find(m => !m.have && m.wreckStar == starId && m.site == (site.id || site)) || null;
/* its recorder (it) taken: what is left is to bring it back. Returns the mission, or null */
function took(P, starId, site, it) { const m = wanted(P, starId, site); if (!m || !it || it.k != 'rec') return null; it.c = m.id; m.have = true; m.star = m.back.star; return m }
const held = (P, m) => ((P.salvage && P.salvage.rec) || []).findIndex(q => q.c == m.id);
/* docked: handed over where it is due. The money is the mission's; the rest is as for any recorder returned, or sold.
   Returns the missions done */
function deliver(P, port, holder, day) {
	const out = [];
	for (const m of mine(P)) {
		if (!m.have || m.delivered) continue; const i = held(P, m); if (i < 0) continue;
		if (W.deal(P, i, m.type == 'recover' ? (holder == m.issuer ? 'return' : '') : 'black', port, holder, day, () => 0).ok) { m.delivered = true; out.push(m) }
	}
	return out;
}
/* what time and the pilot have done to them: a wreck gone with its season takes its contract with it; a recorder parted
   with elsewhere fails one (encounters.js settle, by the day due). Returns [{m, text}] */
function check(P, day) {
	const out = [];
	for (const m of mine(P)) {
		if (m.delivered) continue;
		if (!m.have) { if (day >= m.until) { m.done = true; out.push({m, text: 'The wreck on ' + m.world + ' has been cleared away, and the contract for its recorder with it.'}) } }
		else if (held(P, m) < 0 && m.due >= 0) { m.due = -1; out.push({m, text: 'The recorder from ' + m.world + ' is no longer yours to bring: that contract is lost.'}) }
	}
	if (out.some(x => x.m.done)) P.missions = P.missions.filter(m => !m.done);
	return out;
}
/* what is left to do */
function need(m) {
	if (!sound(m)) return (m && m.text) || '';
	if (m.delivered) return 'Handed over';
	if (m.have) return m.type == 'recover' ? 'Return the recorder to any port of the ' + nm(m.issuer) : 'Bring the recorder to ' + m.back.portName + ' at ' + m.back.star.name + ', or any port nobody holds';
	return 'Take the recorder from the wreck on ' + m.world + ' at ' + m.systemName + ': land within ' + W.CS.rec.near + ' m of it for ' + W.CS.rec.time + ' s, before day ' + m.until;
}

const RiftRecovery = {RC, sound, mine, offers, accept, wanted, took, deliver, check, need};
if (isNode) module.exports = RiftRecovery; else root.RiftRecovery = RiftRecovery;
})(typeof window != 'undefined' ? window : globalThis);
