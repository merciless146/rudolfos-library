/* ===== Rifthelm: distress signals (docs/plan-rifthelm-materials.md, Part 2, "Finding graveyards"; the owner, 2026-12-28) =====
   "High risk/reward missions to salvage/rescue and return mission-specific, non-tradeable cargo (black box or escape pods)
   from wreckages/graveyards. These missions take place at existing graveyards and can be found with the telescope, showing
   as a "distress signal" when identified. Instead of the doppler sound given from scanning for planets, a distress signal
   gives radio static that gradually clears or worsens, depending on how much hotter or colder the pilot's telescope search
   gets. As the radio static clears, it transitions to morse code beeping."
   - The missions: posted at a great power's ports (port.js), each at a ship graveyard that is there today (yards.js): the
     black box of a ship lost there, or two to four escape pods. {kind: 'distress', type: 'blackbox' | 'pods', site: the
     graveyard's star, yard: its id, world, n (tonnes: a black box is one, a pod is one), aboard (how many are), danger 1
     to 3, found (identified), until (the graveyard's last day; null: it stands), back (the port to return to)}.
   - The cargo is the mission's own (m.aboard): never in P.cargo, so nothing can sell, trade, store or spill it; it takes
     its room in the hold all the same (trade.js held, canisters.js scoop). It goes down with the ship.
   - The search: until it is identified, nothing but the telescope finds it. clear() is how well it is heard, from how
     far the reticle is from it against what the telescope shows (scope.js ping's own measure: so magnifying makes it finer);
     levels() the static and the Morse of that; keyed() the Morse itself, SOS; trace() the same for the eye.
   - The danger: armed ships lie in wait there (crew): scavengers, or the Riftborn in the Rift; the worst are joined by more
     as the cargo comes aboard.
   Pure functions on plain data: tests/rifthelm_distress_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), S = req('ships.js', 'RiftShips'), T = req('travel.js', 'RiftTravel'), Tl = req('scope.js', 'RiftScope'), Y = req('yards.js', 'RiftYards'), En = req('encounters.js', 'RiftEncounters');
/* *start* values. pc: how far from the port; days: to return in; left: a graveyard with fewer days than this is not posted;
   of, ofRift: among how many of the nearest systems it is drawn; reward: SU by danger, perPc more for each parsec, rift
   times as much in the Rift; crew, crewRift: the sizes of the ships that wait, by danger; wave: those that come after;
   alpha: how wide the signal is to the telescope, radians (the magnification that fits it is about 260 times, from
   anywhere); off: how far from the field's middle it lies, m; near: its canisters are put out within this; spring: those
   who wait come out within this; back: how far from the signal they are; dot: a Morse dot, s */
const DS = {pc: 60, days: 12, left: 4, max: 3, of: 6, ofRift: 4, pods: [2, 4], reward: [9000, 15000, 24000], perPc: 150, rift: 1.8,
	crew: [['M', 'S', 'S'], ['L', 'M', 'M', 'S'], ['L', 'L', 'M', 'M']], crewRift: [['M', 'S'], ['L', 'M', 'S'], ['L', 'M', 'M']], wave: ['M', 'M'],
	alpha: 6e-4, off: [7500, 10500], near: 40000, spring: 14000, back: [2500, 5000], dot: 0.13};
const at = s => [s.x, s.y, s.z], hash = s => G.hashStr(s), pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nm = id => (F.byId(id) || {name: id || ''}).name.replace(/^The /, '');
/* a mission of this kind that is sound (a save edited by hand may hold anything) */
const place = p => !!p && typeof p.id == 'string' && typeof p.name == 'string' && Array.isArray(p.at) && p.at.length == 3 && p.at.every(Number.isFinite);
const sound = m => !!m && m.kind == 'distress' && (m.type == 'blackbox' || m.type == 'pods') && place(m.site) && !!m.back && place(m.back.star) && typeof m.back.port == 'string' && typeof m.yard == 'string' && Number.isInteger(m.n) && m.n >= 1 && m.n <= 9 && Number.isInteger(m.aboard) && m.aboard >= 0 && m.aboard <= m.n && [1, 2, 3].includes(m.danger);
const mine = P => ((P && P.missions) || []).filter(m => !m.done && sound(m));
const whole = m => m.aboard >= m.n;

/* ---------- the board ---------- */
/* today's calls at a port: one or two at the graveyards nearest it, and for a ship that can cross, more often than not one in
   the Rift. o: {events (the wars' record), phaser, portName (the port's, where it has none of its own here)} */
function offers(P, star, port, day, o) {
	if (!port || !port.owner || star.rift) return []; const by = F.byId(port.owner); if (!by || by.kind != 'major') return [];
	o = o || {}; const d0 = Math.floor(day), pid = port.id || 'orbital', r = G.rng(hash('distress:' + star.id + ':' + pid + ':' + d0)), code = by.currency.code, rate = E.rate(code, d0), out = [], busy = new Set(((P && P.missions) || []).map(m => m.yard).filter(Boolean));
	const all = Y.near(star, d0, o.events || [], {pc: DS.pc, phaser: !!o.phaser}).filter(x => x.left >= DS.left), here = all.filter(x => !x.rift).slice(0, DS.of), there = all.filter(x => x.rift).slice(0, DS.ofRift);
	const post = (x, k) => {
		const f = pick(r, x.list.filter(q => q.standing || q.left >= DS.left)), pods = r() < 0.5, danger = 1 + Math.floor(r() * 3), n = pods ? DS.pods[0] + Math.floor(r() * (DS.pods[1] - DS.pods[0] + 1)) : 1, sides = f.sides.filter(s => s != 'riftborn'), who = pick(r, sides.length ? sides : [by.id]), left = f.standing ? null : d0 + f.left;
		const su = (DS.reward[danger - 1] * (0.9 + 0.2 * r()) + DS.perPc * x.d) * (x.rift ? DS.rift : 1), st = {id: x.star.id, name: x.star.name, at: at(x.star)}; if (busy.has(f.id)) return; busy.add(f.id);
		out.push({id: 'ds:' + star.id + ':' + pid + ':' + d0 + ':' + k, kind: 'distress', type: pods ? 'pods' : 'blackbox', issuer: by.id, of: who, star: st, site: st, systemName: x.star.name, yard: f.id, world: f.world, n, danger, rift: !!x.rift, until: left,
			back: {star: {id: star.id, name: star.name, at: at(star)}, port: pid, portName: port.name || o.portName || (star.name + '\'s port')},
			text: pods ? 'Rescue ' + n + ' escape pods adrift in the ship graveyard over ' + f.world : 'Recover the black box of a ' + nm(who) + ' ship from the ship graveyard over ' + f.world, reward: Math.round(su * rate), currency: code, dist: x.d, posted: d0});
	};
	for (let k = 0, n = 1 + (r() < 0.5 ? 1 : 0); k < n && here.length; k++) post(here.splice(Math.floor(r() * here.length), 1)[0], k);
	if (there.length && r() < 0.7) post(pick(r, there), 'r');
	return out.filter(m => !((P && P.missions) || []).some(x => x.id == m.id));
}
/* take one. hold: the ship's, in tonnes: what is brought back must fit it */
function accept(P, m, day, hold) {
	P.missions = P.missions || [];
	if (P.missions.filter(x => !x.done).length >= DS.max) return {ok: false, why: 'You can hold three missions at once.'};
	if (hold != null && hold < m.n) return {ok: false, why: 'It takes ' + m.n + ' t of room, and your hold has ' + hold + ' t in all.'};
	const x = Object.assign({}, m, {accepted: Math.floor(day), due: Math.floor(day) + DS.days, aboard: 0, found: false, done: false});
	P.missions.push(x); return {ok: true, mission: x};
}
/* who waits there, in words: "3 ships, up to size M" */
const crewOf = m => (m.rift ? DS.crewRift : DS.crew)[m.danger - 1];
const crewWord = m => (m.rift ? 'Riftborn' : 'armed scavengers') + ', ' + crewOf(m).length + ' ships up to size ' + crewOf(m)[0] + (m.danger == 3 ? ', and more to come' : '');
const thing = (m, k) => m.type == 'blackbox' ? 'black box' : (k == null ? m.n : k) == 1 ? 'escape pod' : 'escape pods';
/* what is left to do */
function need(m) {
	if (!sound(m)) return m && m.text || '';
	if (m.delivered) return 'Delivered: dock anywhere to be paid';
	if (whole(m)) return 'Return the ' + thing(m) + ' to ' + m.back.portName + ' at ' + m.back.star.name;
	if (!m.found) return 'Find the distress signal at ' + m.site.name + ' with the telescope, in cruise at its lowest speed';
	return m.type == 'blackbox' ? 'Take the black box aboard over ' + m.world + ' at ' + m.site.name + ': hatch open' : 'Take the escape pods aboard over ' + m.world + ' at ' + m.site.name + ': ' + m.aboard + ' of ' + m.n + ', hatch open';
}

/* ---------- under way ---------- */
const here = (P, starId) => mine(P).filter(m => m.site.id == starId && !whole(m));
/* the tonnes of mission cargo aboard */
const aboard = P => mine(P).reduce((t, m) => t + (m.delivered ? 0 : m.aboard), 0);
/* one taken aboard. With the last, the mission's star is the port's: what is left is to go back */
function take(m) { if (whole(m)) return false; m.aboard++; if (whole(m)) m.star = m.back.star; return true }
/* docked: what is due here is handed over. Returns the missions done */
function deliver(P, starId, portId) { const out = []; for (const m of mine(P)) if (!m.delivered && whole(m) && m.back.star.id == starId && m.back.port == (portId || 'orbital')) { m.delivered = true; out.push(m) } return out }
/* the ship lost with some of it aboard: it is gone, and those missions have failed (encounters.js settle, by the day due).
   [{m, n: how many}] */
function lose(P) { const out = []; for (const m of mine(P)) if (m.aboard > 0 && !m.delivered) { out.push({m, n: m.aboard}); m.due = -1; m.aboard = 0 } return out }
/* a graveyard that has gone (picked over, or the fighting come back) takes its call with it: what was not found is called off, and
   nobody holds it against the pilot; with some of the pods aboard, those are what is to be returned, for their share. Not
   for a system the pilot is in (not), whose wrecks are still about. Returns [{m, text}] */
function check(P, day, events, not) {
	const out = [];
	for (const m of mine(P)) {
		if (whole(m) || m.delivered || m.site.id == not) continue;
		const star = G.inRealm(m.site.id.startsWith('R:') ? 'rift' : 'normal', () => T.starAt(m.site.id, m.site.at)); if (star && Y.yardsAt(star, day, events || []).some(f => f.id == m.yard)) continue;
		if (m.aboard) { m.reward = Math.round(m.reward * m.aboard / m.n); m.n = m.aboard; m.star = m.back.star; out.push({m, text: 'The other escape pods at ' + m.site.name + ' have fallen silent. Return the ' + m.n + ' you have to ' + m.back.portName + '.'}) }
		else { m.done = true; out.push({m, text: 'The distress signal at ' + m.site.name + ' has fallen silent: its ship graveyard is gone, and the mission with it.'}) }
	}
	if (out.some(x => x.m.done)) P.missions = P.missions.filter(m => !m.done);
	return out;
}

/* ---------- where it is ---------- */
/* the signal's place: beside its field of wrecks ([{p, r}]), clear of them and of its world ({pos, radius}); the same each time */
function spot(m, wrecks, world) {
	const r = G.rng(hash('signal:' + m.id)), c = mul(wrecks.reduce((t, w) => add(t, w.p), [0, 0, 0]), 1 / wrecks.length), up = norm(sub(c, world.pos)), e = norm(cross(up, Math.abs(up[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), n = cross(up, e);
	let best = null, room = -1;
	for (let i = 0; i < 12; i++) {
		const a = r() * 6.283, d = DS.off[0] + r() * (DS.off[1] - DS.off[0]), p = add(c, add(mul(add(mul(e, Math.cos(a)), mul(n, Math.sin(a))), d), mul(up, 600 + 900 * r()))), clear = Math.min(...wrecks.map(w => len(sub(w.p, p)) - w.r));
		if (clear > room) { room = clear; best = p } if (clear > 2500) break;
	}
	const h = len(sub(best, world.pos)), low = world.radius * 1.12 + 3000; return h < low ? add(world.pos, mul(norm(sub(best, world.pos)), low)) : best;
}
/* where each of its canisters drifts about it */
const canAt = (m, pos, i) => { const r = G.rng(hash('signal:' + m.id + ':' + i)), a = r() * 6.283; return m.n == 1 ? pos : add(pos, [Math.cos(a) * (120 + 260 * r()), Math.sin(a) * (120 + 260 * r()), (r() - 0.5) * 300]) };
/* the ships that wait (or, wave, that come after), for play.js to place: they attack on sight, whatever the pilot's name with
   the gangs */
function crew(m, wave, rnd) {
	const gang = pick(G.rng(hash('gang:' + m.id)), F.minors().filter(x => x.type == 'criminal')), SZ = ['S', 'M', 'L'], sizes = wave ? DS.wave.slice(0, m.rift ? 1 : 2) : crewOf(m);
	return sizes.map(size => {
		const pool = S.ships().filter(s => (s.who.includes('pirate') || (m.rift && s.who.includes('navy'))) && s.size == size && s.hard.some(Boolean)), hull = pick(rnd, pool.length ? pool : S.ships().filter(s => s.who.includes('pirate') && SZ.includes(s.size)));
		return m.rift ? {role: 'riftborn', faction: 'riftborn', ship: En.riftborn(hull), where: 'arrival', range: 8000, ai: 'attack', wing: 'r', ds: m.id, provoked: true} : {role: 'pirate', faction: gang.id, ship: hull, where: 'arrival', range: 8000, ai: 'attack', wing: 'p', ds: m.id, provoked: true};
	});
}

/* ---------- the telescope ---------- */
/* a signal against the reticle, as scope.js sight has a world: it is as wide from anywhere */
const sight = (pos, from, look, view) => Tl.sight(pos, len(sub(pos, from)) * Math.sin(DS.alpha), from, look, view);
/* how clear it is, 0 to 1: across the sky from it nothing but static; at the edge of what the ping calls near a third; on it, all */
function clear(sep, view) {
	const near = Tl.SCOPE.hear * view.fov; if (sep <= near) return 0.35 + 0.65 * Math.pow(1 - sep / near, 1.3);
	const c = 1 - Math.min(1, (sep - near) / Math.max(1e-9, Math.PI - near)); return 0.35 * c * c;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
/* what is heard of it: the static fades as the Morse comes through, and a breath of it is left at the last */
const levels = c => ({static: 1 - 0.94 * smooth(0.15, 0.97, c), morse: smooth(0.4, 0.92, c)});
/* SOS in dots: three short, three long, three short, and a rest: [[from, to] in dots], and how long it all is */
const SOS = (() => { const on = []; let t = 0; for (const L of ['...', '---', '...']) { for (const x of L) { const d = x == '.' ? 1 : 3; on.push([t, t + d]); t += d + 1 } t += 2 } return {on, len: t + 4} })();
const keyed = t => { const x = ((t / DS.dot) % SOS.len + SOS.len) % SOS.len; return SOS.on.some(([a, b]) => x >= a && x < b) };
/* the same for the eye: n heights (-1 to 1) of the last whole call, the newest at the right. t: now (still: not moving, with
   Reduce motion or flashing: the call from its first dot) */
function trace(c, t, n, still) {
	const L = levels(c), span = SOS.len * DS.dot, t0 = still ? 0 : t - span, f = still ? 0 : Math.floor(t * 12), out = [];
	for (let i = 0; i < n; i++) { const h = Math.sin((i * 127.1 + f * 311.7) * 0.7) * 43758.5453, noise = (h - Math.floor(h)) * 2 - 1, on = keyed(t0 + i / n * span); out.push(Math.max(-1, Math.min(1, L.static * 0.75 * noise + (on ? L.morse * 0.85 * (i % 2 ? 1 : -1) : 0)))) }
	return out;
}
/* in a word */
const word = c => c < 0.4 ? 'Radio static' : c < 0.85 ? 'Clearing: Morse' : 'Morse: SOS';

const RiftDistress = {DS, SOS, sound, mine, whole, offers, accept, crewOf, crewWord, thing, need, here, aboard, take, deliver, lose, check, spot, canAt, crew, sight, clear, levels, keyed, trace, word};
if (isNode) module.exports = RiftDistress; else root.RiftDistress = RiftDistress;
})(typeof window != 'undefined' ? window : this);
