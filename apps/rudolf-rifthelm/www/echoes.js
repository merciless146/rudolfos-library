/* ===== Rifthelm: the Core's story, Act I: Echoes (docs/plan-rifthelm-core.md, M6.4) =====
   What story.js's first three missions are made of: who speaks and what is said, the lodestones read, and the Riftborn on
   the near side.
   - "A voice in the dock": the Steward speaks at any Precursor anchorage to a pilot with a lodestone aboard. A pilot with
     none is told of the vaults by the Marshals, at their anchorage on the Rift's side of the Maw.
   - "Three bearings": each lodestone handed to the Steward is read, and points to one of the Core's three vaults. The Marshals
     and the Steward both say where the nearest Precursor vault still shut is (nextVault), so the search never stalls.
   - "On the near side": with the second read, a Riftborn wing has crossed to a border system of the Hearth: the edge nearest
     the Core of a power whose ports take this pilot (edge, place). It holds still away from the port until it is come near.
     Beaten, or its port warned, it is over; the pilot's standing with that power rises, and by the usual spread.
   The act ends with both done; the Steward is then busy with its chart until Act II is built (story.js STORY.built).
   The place is kept as the story's n, a star's id. Nothing here fails or runs out. The words are keys of story.js's TEXT, in
   English first (the owner: the other languages in a following PR).
   Pure functions on plain data: tests/rifthelm_echoes_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), S = req('ships.js', 'RiftShips'), T = req('travel.js', 'RiftTravel'), R = req('reputation.js', 'RiftReputation'), Ca = req('career.js', 'RiftCareer'), St = req('sites.js', 'RiftSites'), X = req('explore.js', 'RiftExplore'), En = req('encounters.js', 'RiftEncounters'), Y = req('story.js', 'RiftStory');
/* *start* values. crew: the wing's ships, by size; off: how far from the port it holds, m; spring: it attacks within this;
   back: how far from its middle each ship is; pay: SU for beating it; rep: how many missions' worth of standing each way gives;
   look: how far out a vault is looked for, pc, a step at a time (the Rift's stars crowd too close to search far at once) */
const ACT = {crew: ['M', 'S', 'S'], off: 150000, spring: 14000, back: [2500, 5000], pay: 15000, rep: {fight: 2, warn: 1}, look: [0.06, 0.12, 0.25, 0.5, 1, 2, 4, 8], havens: [12, 20, 40]};
const at = s => [s.x, s.y, s.z], len = a => Math.hypot(a[0], a[1], a[2]), add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map(v => v * k), norm = a => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const the = id => { const f = F.byId(id); return f ? 'the ' + f.name.replace(/^The /, '') : 'whoever holds it' };
const on = (P, id) => !!(P.story && P.story.m[id] === 1), done = (P, id) => !!(P.story && P.story.m[id] === 2);

/* ---------- the words ---------- */
Object.assign(Y.TEXT, {
	'story.steward.busy': 'The Steward is at work on its chart.',
	'story.steward.read': 'Hand it a lodestone to read ({n} aboard)', 'story.steward.where': 'Ask where another lodestone lies',
	'story.say.voice.1': '“Hull of an unknown yard. Crew of an unknown kind. You carry a key of this house, so this house will speak to you.”',
	'story.say.voice.2': '“I am the Steward. I keep the docks. I was told to keep them until my makers came back, and nobody has told me to stop.”',
	'story.say.voice.3': '“At the great dark in the middle there is a Lock. It decides what may cross between this place and yours. It is failing: its three bearings were taken out long ago and put away. I was not told where. The lodestones were. Bring me three, to any dock, and I will read them.”',
	'story.say.read.1': '“The first is read. It points to one place and no other: {v0}, on your side, among the crowded stars.”',
	'story.say.read.2': '“The second points to {v1}. While I read it, the Lock let something out that it should have held. The keepers have crossed to your side, at {place}. They do not know your side from ours. They will do there what they do here.”',
	'story.say.read.3': '“Three stones, three places: {v0}, {v1} and {v2}. The bearings are there, if they are anywhere.”',
	'story.say.wait': '“I am setting the three against my makers’ chart, to find a way in that the crowd allows. The chart is old and the stars have moved. I will call you when it is done.”',
	'story.steward.earlier': 'What it said before',
	'story.call.near': 'Steward: “This is the place. They hold still. They do that before they begin.”',
	'story.call.fight': 'Steward: “That wing is gone. The keepers will make another. It is what they are for.”',
	'story.call.warn': 'Steward: “The port knows, and its ships are moving. You may leave this to them.”',
	'story.marshals': 'The Marshals’ desk', 'story.marshals.hail': 'The Marshal on the desk looks up. Not many ships come through the Maw whole.',
	'story.marshals.ask': 'Ask what is out there',
	'story.say.marshals.1': '“Riftborn, mostly. But the Precursors left sites on the ground all over the Rift, and every one we have looked into has a guarded vault. There is a lodestone in each: a key of some kind.”',
	'story.say.marshals.2': '“Pilots who carry one into an old anchorage tell us the docking computer starts talking. We keep to this dock ourselves. If you want to know what it says, you will have to go and hear it.”',
	'story.marshals.where': 'Ask where the nearest vault is',
	'story.next': 'The nearest vault still shut: {star}, on {world}, {d} pc from here. It is on your map.', 'story.next.haven': 'The nearest other anchorage: {haven}, {d} pc.', 'story.next.none': 'No vault still shut is known near here.',
	'story.harbour': 'The harbour office', 'story.harbour.before': 'Three ships hold at the edge of the harbour’s scopes and answer no hail. Nobody here knows what they are. You do.',
	'story.harbour.mute': 'You have no word in common. Your ship’s recordings of the Riftborn need none.',
	'story.harbour.warn': 'Tell them: they are Riftborn', 'story.harbour.warned': 'The patrols have gone out, and the log has your name in it. Word has gone to the other powers of the Hearth: the Riftborn have crossed.', 'story.harbour.fought': 'The harbour saw the fight. The log has your name in it, and word has gone to the other powers of the Hearth: the Riftborn have crossed.',
	'story.wing': 'Riftborn wing', 'story.wing.card': 'Three Riftborn ships, holding still', 'story.wing.how': 'Come within {d} and they attack. Or dock, and warn the port (Contacts)',
	'story.wing.wakes': 'The Riftborn turn towards you: {n} ships', 'story.wing.paid': 'The Riftborn wing is destroyed. {power} pays {sum}, and will remember it.', 'story.wing.warned': '{power} sends its patrols out to the Riftborn. It will remember who warned it.'});
const t = Y.text, Cap = s => s.replace(/^./, c => c.toUpperCase());
/* a place's name, from its star's id */
const starOf = id => typeof id == 'string' && id ? X.starById(id) : null;
/* what fills the words: the vaults, and the near side's place */
function fill(P, more) { const v = Y.places().vaults, s = starOf(P.story && P.story.n); return Object.assign({v0: v[0].name, v1: v[1].name, v2: v[2].name, place: s ? s.name : 'the Hearth’s edge'}, more) }
/* what the Steward has said, the last first said as it stands now: {now: [lines], before: [lines]} */
function said(P) {
	const S0 = P.story; if (!S0 || S0.m.voice != 2) return {now: [], before: []};
	const f = fill(P), voice = [1, 2, 3].map(i => t('story.say.voice.' + i, f)), reads = [1, 2, 3].slice(0, S0.r).map(i => t('story.say.read.' + i, f)); if (!reads.length) return {now: voice, before: []};
	const now = [reads.pop()]; if (Y.waiting(P)) now.push(t('story.say.wait', f));
	return {now, before: voice.concat(reads)};
}

/* ---------- vaults and anchorages in the Rift ---------- */
/* the nearest Precursor site whose vault this pilot has not opened: {star, site, world, d} or null */
function nextVault(P, star) {
	if (!star || !star.rift) return null; const p = at(star);
	return G.inRealm('rift', () => {
		const seen = new Set();
		for (const r of ACT.look) for (const s of G.starsNear(p[0], p[1], p[2], r)) {
			if (seen.has(s.id)) continue; seen.add(s.id); if (s.kind != 'star' || s.heart || !G.system(s).planets.some(q => q.precursor)) continue;
			for (const x of St.sitesAt(s, 0, {})) if (x.kind == 'precursor' && !((X.siteRec(P, s.id, x.id) || {b: 0}).b & St.BITS.VAULT)) return {star: s, site: x.id, world: x.world, d: s.d};
		}
		return null;
	});
}
function nextHaven(star) { if (!star || !star.rift) return null; for (const r of ACT.havens) { const h = T.havensNear(at(star), r).find(x => x.star.id != star.id); if (h) return h } return null }
/* asked for: marked on the map, and said. {vault, haven, lines} */
function where(P, star, day) {
	const v = nextVault(P, star), h = nextHaven(star), lines = [];
	if (v) X.find(P, v.star.id, v.site, day);
	lines.push(v ? t('story.next', {star: v.star.name, world: v.world, d: v.d < 0.1 ? v.d.toFixed(2) : v.d.toFixed(1)}) : t('story.next.none')); if (h) lines.push(t('story.next.haven', {haven: h.star.name, d: h.d.toFixed(1)}));
	return {vault: v, haven: h, lines};
}

/* ---------- the Marshals, at the Rift's side of the Maw ---------- */
function marshals(P, port) {
	if (!(port && port.anchorage && port.maw) || !Y.open() || done(P, 'voice')) return {present: false};
	return {present: true, asked: on(P, 'voice')};
}
/* (whoever is docked there has crossed, by whatever way: an older save's pilot too) */
function ask(P, port, day) { const m = marshals(P, port); if (!m.present || m.asked) return []; return Y.event(P, {t: 'cross'}, day).concat(tell(P, {t: 'marshals'}, day)) }

/* ---------- the lodestones ---------- */
/* the Steward's contact, over story.js's: read: a lodestone can be handed over now */
function steward(P, port) { const s = Y.steward(P, port); return s.present ? Object.assign(s, {read: s.state == 'known' && on(P, 'bearings') && s.lodestones > 0, seeks: s.state == 'known' && on(P, 'bearings') && !s.lodestones, busy: Y.waiting(P)}) : s }
/* one handed over and read: it is the Steward's from then on. Returns the story's events */
function read(P, port, day) {
	if (!steward(P, port).read) return [];
	P.artifacts.splice(P.artifacts.findIndex(a => a && a.k == 'lodestone'), 1);
	return tell(P, {t: 'read', what: 'lodestone', n: 1}, day);
}

/* ---------- the near side ---------- */
/* a power's edge nearest the Core: from its capital towards the galaxy's middle as far as its space goes, then the port of
   its own nearest the Core about there. The same every time */
const EDGE = new Map();
function edge(m, day) {
	if (EDGE.has(m.id)) return EDGE.get(m.id);
	const c = at(m.star), L = len(c), out = G.inRealm('normal', () => {
		let k = 1; while (k > 0.02 && F.claimAt(mul(c, k - 0.01)).owner == m.id) k -= 0.01;
		for (const r of [0.08, 0.16, 0.3, 0.6]) {
			const l = G.starsNear(...mul(c, k), r).filter(s => s.kind == 'star' && !s.heart && F.claimAt(at(s)).owner == m.id).sort((a, b) => len(at(a)) - len(at(b)));
			for (const s of l) { const q = T.portFor(s, day); if (q && q.owner == m.id && !q.contested && !q.capital) return {id: s.id, name: s.name, owner: m.id, m: len(at(s))} }
		}
		return {id: m.star.id, name: m.star.name, owner: m.id, m: L};   /* (none: its capital) */
	});
	EDGE.set(m.id, out); return out;
}
/* would its ports take this pilot? */
const welcome = (P, id) => { const f = F.byId(id); return !R.hostile(P, id) && !((P.bounties || {})[f.currency.code] > 0) };
/* where the wing is for this pilot: of the Hearth's powers whose ports take them (any, if none does), the edge nearest the Core */
function place(P, day) {
	const h = G.clusters().find(c => c.name == 'Hearth'), all = F.majors().filter(m => m.cluster == h.id), ok = all.filter(m => welcome(P, m.id));
	return (ok.length ? ok : all).map(m => edge(m, day)).sort((a, b) => a.m - b.m)[0];
}
/* the mission begun has its place, kept from then on (and found again should its port have gone meanwhile) */
function settle(P, day) { if (!on(P, 'nearside')) return; const s = starOf(P.story.n); if (!s || !T.portFor(s, day)) P.story.n = place(P, day).id }
/* what happened, told to the story; the near side's place is settled before anybody reads the journal */
function tell(P, ev, day) { const r = Y.event(P, ev, day); settle(P, day); return r }
const nearHere = (P, starId) => on(P, 'nearside') && P.story.n == starId;
/* where the wing holds: off the port, away from its world and clear of every world's hold. bodies: [{pos, hold: the radius
   to keep out of}] */
function spot(port, bodies, id) {
	const r = G.rng(G.hashStr('nearside:' + id)), w = bodies.slice().sort((a, b) => len(sub(a.pos, port)) - len(sub(b.pos, port)))[0], up = norm(w ? sub(port, w.pos) : [0, 0, 1]), e = norm(cross(up, Math.abs(up[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), n = cross(up, e);
	let best = null, room = -Infinity;
	for (let i = 0; i < 24; i++) {
		const a = r() * 6.283, d = norm(add(up, mul(add(mul(e, Math.cos(a)), mul(n, Math.sin(a))), 0.8 * r()))), b = w ? Math.max(0, w.hold - len(sub(port, w.pos))) : 0, p = add(port, mul(d, ACT.off + b * 1.5)), clear = Math.min(1e12, ...bodies.map(q => len(sub(q.pos, p)) - q.hold));
		if (clear > room) { room = clear; best = p } if (clear > 20000) break;
	}
	return best;
}
/* its ships, for play.js to place */
function crew(rnd) {
	return ACT.crew.map(size => { const pool = S.ships().filter(s => s.size == size && s.who.some(w => w == 'navy' || w == 'pirate') && s.hard.some(Boolean)); return {role: 'riftborn', faction: 'riftborn', ship: En.riftborn(pick(rnd, pool)), where: 'arrival', range: 8000, ai: 'attack', wing: 'r', provoked: true, nearside: true} });
}
/* it is over, by 'fight' or 'warn': {events, power, paid: {amount, code} | null, line} */
function settled(P, how, day) {
	if (!on(P, 'nearside') || !ACT.rep[how]) return {events: [], line: null};
	const star = starOf(P.story.n), owner = (star && (T.ownerOf(star, day).owner || (T.portFor(star, day) || {}).owner)) || P.origin, f = F.byId(owner), events = tell(P, {t: 'choose', of: 'nearside', value: how}, day);
	R.act(P, 'mission', owner, {amount: ACT.rep[how]});
	let paid = null; if (how == 'fight') { const amount = Ca.reward(P, Math.round(ACT.pay * E.rate(f.currency.code, day))); P.wallet[f.currency.code] = (P.wallet[f.currency.code] || 0) + amount; paid = {amount, code: f.currency.code} }
	return {events, power: owner, paid, line: t(how == 'fight' ? 'story.wing.paid' : 'story.wing.warned', {power: Cap(the(owner)), sum: paid ? paid.amount.toLocaleString('en') + ' ' + paid.code : ''})};
}
/* the harbour office's contact, at the ports of that system: {present, warn: can be told, line} */
function harbour(P, starId, port) {
	const S0 = P.story; if (!S0 || !S0.n || S0.n != starId || !port || !port.owner || !S0.m.nearside) return {present: false};
	return on(P, 'nearside') ? {present: true, warn: true, line: 'story.harbour.before'} : {present: true, warn: false, line: 'story.harbour.' + (S0.f.near == 1 ? 'fought' : 'warned')};
}

const RiftEchoes = {ACT, said, fill, nextVault, nextHaven, where, marshals, ask, steward, read, edge, welcome, place, settle, tell, nearHere, spot, crew, settled, harbour};
if (isNode) module.exports = RiftEchoes; else root.RiftEchoes = RiftEchoes;
})(typeof window != 'undefined' ? window : this);
