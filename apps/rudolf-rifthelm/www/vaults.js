/* ===== Rifthelm: the Core's story, Act II: The crowded heart (docs/plan-rifthelm-core.md, M6.5) =====
   What story.js's four missions of Act II are made of: the vaults' sites, whom the pilot tells, the rival, and what is said.
   - "Through the crowd": the Steward's chart halves misjumps everywhere in the Core (core.js misjumpK reads the story's
     f.chart); the pilot flies to the first vault's system.
   - The vaults (site): in each of the story's three systems a Precursor site of its own, the only ones this side of the Maw,
     on the world where the system's ruin stands and clear of it. It is there for a pilot whose story has come to it, and for
     nobody else; no site, port or world of the galaxy moves. The same in every save.
   - Each vault opened wakes the anchorages by it (story.js wake; travel.js wakened has them as ports: Precursor docks with fuel,
     repairs and trade in standard units).
   - "Patrons": at any Precursor anchorage the Steward asks whom to tell (options, choose): the pilot's own power or one it is
     Friendly with, the Marshals, a free port, a syndicate, or nobody. Standing moves at once, by the usual spread; what each
     brings to the Lock is Act III's.
   - The rival (rival): an enemy of the patron's, the same one every time. Its ships wait over the second and third vaults.
     The state of each is the story's f.v1 and f.v2: absent, the rival waits and the vault is shut; 1, the rival is beaten; 2, the bearing
     is aboard and the rival after it; 3, the bearing is the pilot's; 4, the rival has it, on its command ship in the Glow (base).
     Beaten by the rival over a vault, or while it is after you: 4. Beating the command ship gives back every bearing it has.
     Getting away with a bearing (another system reached) keeps it. A ship lost in any other way loses no bearing.
   The act ends with three bearings; Act III (tide.js) begins with the second.
   The words are keys of story.js's TEXT, in English here (the other languages: storywords/). Pure functions on plain data: tests/rifthelm_vaults_t.js.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), S = req('ships.js', 'RiftShips'), T = req('travel.js', 'RiftTravel'), R = req('reputation.js', 'RiftReputation'), Ca = req('career.js', 'RiftCareer'), St = req('sites.js', 'RiftSites'), X = req('explore.js', 'RiftExplore'), En = req('encounters.js', 'RiftEncounters'), Y = req('story.js', 'RiftStory'), A = req('echoes.js', 'RiftEchoes');
/* *start* values. crew: the rival's ships over the second vault opened, over the third, and with the command ship (its first);
   standing: how many missions' worth a patron gives; cool: what each great power thinks of a syndicate's friend; gang: what each
   gang thinks of the Marshals'; records: SU a free port pays for each bearing's records; fee: SU a syndicate pays; near: how near
   the rival's ships come down when the vault opens, m */
const ACT = {crew: [['M', 'M', 'S'], ['L', 'M', 'S'], ['L', 'M', 'M']], marshals: [['M', 'M'], ['L', 'M'], ['L', 'M']], standing: 4, cool: -40, gang: -60, law: 10, records: 20000, fee: 60000, near: [4500, 7000]};
const VAULTS = [1, 2];   /* (those the rival wants: the first is opened before anybody knows) */
const at = s => [s.x, s.y, s.z], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const the = id => { const f = F.byId(id); return f ? (f.type == 'freeport' ? f.name : Y.the(f.name)) : Y.text('story.patron.nobody') };
const Cap = s => s.replace(/^./, c => c.toUpperCase());
const on = (P, id) => !!(P.story && P.story.m[id] === 1), done = (P, id) => !!(P.story && P.story.m[id] === 2);
const t = Y.text, starOf = id => typeof id == 'string' && id ? X.starById(id) : null;

/* ---------- the words ---------- */
Object.assign(Y.TEXT, {
	'story.call.crowd.began': 'Steward: “The three stones agree. I have put my makers’ chart of the crowded stars into your ship. It is old, but it is wrong less often than your drive is.”',
	'story.say.chart': '“The first place is {v0}. My makers’ chart of the crowded stars is in your ship now. It is old, and the stars have moved, but it is wrong less often than your drive is. In the crowd you will go astray half as often.”',
	'story.call.vault1.began': 'Steward: “This is the place. The vault is on {w0}. My makers closed it and it does not know you. Read the stones that stand round it, all but one, and it will open.”',
	'story.call.vault1.done': 'Steward: “That is a bearing. And there are docks near you that have begun to answer me. I had thought them gone. Go to one: there is something you must decide.”',
	'story.say.patrons.1': '“One bearing is found, and two are not. When the Lock is opened to take them, the keepers will come, all of them that can. You may want somebody with you.”',
	'story.say.patrons.2': '“I can send word from any dock. Whom shall I tell? Whoever you choose, somebody else will hear of it, and will want the other two. If you tell nobody, you will be alone, and somebody will still hear of it.”',
	'story.patron.head': 'Whom to tell', 'story.patron.tell': 'Tell {who}', 'story.patron.tell.nobody': 'Tell nobody',
	'story.patron.power.do': 'Its standing with you rises, and its allies’; its enemies’ falls. It will send warships to the Lock when the time comes. Its enemies will want the bearings.',
	'story.patron.marshals.do': 'The law thinks better of you, and the gangs worse. The Marshals will guard the woken docks when the time comes. A gang will want the bearings.',
	'story.patron.freeport.do': 'It pays {records} SU in your own coin for the records of each bearing you bring out. A gang will want the bearings.',
	'story.patron.syndicate.do': 'It pays {fee} SU in your own coin now, and every great power thinks less of you. It will bring a dreadnought to the Lock when the time comes. The Marshals will want the bearings.',
	'story.patron.nobody.do': 'Nothing is gained and nobody is offended. A gang will still want the bearings.',
	'story.say.told': '“It is sent, to {who}.”', 'story.say.told.nobody': '“Then nobody is told. I have kept docks alone for a long time. It can be done.”',
	'story.say.rival': '“Word of it has reached {rival} too, as I said it would reach somebody. The other two places are {v1} and {v2}. You will not be alone at either. If you are beaten there, what is in the vault goes to them, and will have to be taken back.”',
	'story.say.rival.have': '“Taken by {rival}: {n}. I can hear where from here: aboard a ship that lies at {base}. A bearing is hard to break. Go and take back what is this house’s.”',
	'story.say.vaults.left': '“{left} is still shut.”', 'story.n.1': 'one bearing', 'story.n.2': 'two bearings',
	'story.say.end': '“Three bearings, and all three are whole. I have told the Lock. It has not answered yet, but it has stopped doing something it was doing before, and I am listening to find out what.”',
	'story.call.rival': 'Steward: “There are ships over {world}. They have come for the same thing as you.”',
	'story.call.rival.base': 'Steward: “This is where they took it. The ship that has it holds still.”',
	'story.call.taken': 'Steward: “You have it, and they saw the vault open: they are coming down. I have asked the guardians to hold. I cannot ask them.”',
	'story.call.quiet': 'Steward: “You have it. I have asked the guardians to let you go.”',
	'story.call.beaten': 'Steward: “They are gone. The vault on {world} is yours to open.”',
	'story.call.kept': 'Steward: “It is out of their reach now. That is a bearing.”',
	'story.call.lost': 'Steward: “They have the bearing from {v}. I can hear it: it is going to {base}. It is not lost. It is only somewhere else.”',
	'story.call.back': 'Steward: “That is what they took. It is not even scratched.”',
	'story.call.vaults.done': 'Steward: “That is the third, and it is whole. I have told the Lock.”',
	'story.rival': 'Rival ships', 'story.rival.name': '{who}: {n} ships', 'story.rival.how': 'Come within {d} and they attack. They come down too when the vault opens',
	'story.rival.base': 'Command ship', 'story.rival.base.how': 'It has {n}. Come within {d} and they attack',
	'story.rival.wakes': 'Under attack by {who}: {n} ships', 'story.rival.navy': 'the navy of {who}',
	'story.records': 'Paid by {who} for the records of the bearing: {sum}.', 'story.fee': 'Paid by {who}: {sum}, with nothing said of what it is for.',
	'story.m.vaults.lost': 'Taken by {rival}: {n}, aboard a command ship at {base}. Beat it to take back what it has. {got} of 2 bearings more.',
	'story.m.vaults.flee': 'You have the bearing from {place}, with {rival} after it: beat them, or jump to another system.',
	'story.m.patrons.where': 'At any Precursor anchorage, tell the Steward whom to tell of the bearing, or nobody. Some have woken near {place}.'});
/* what is said when a mission of this act begins or is done, in flight or docked (play.js storySay) */
const call = (P, id, what) => { const k = 'story.call.' + id + '.' + what; return Y.TEXT[k] ? t(k, fill(P)) : null };

/* ---------- the vaults' sites ---------- */
/* vault k's site, as sites.js has them: a Precursor site, on the world of the system's ruin, clear of that and of every port
   the system could have */
const SITE = new Map();
function site(k) {
	if (SITE.has(k)) return SITE.get(k);
	const v = Y.places().vaults[k]; if (!v) return null;
	const out = G.inRealm('normal', () => {
		const star = starOf(v.star), p = G.system(star).planets.flatMap(q => [q, ...(q.moons || [])]).find(q => q.name == v.world), K = St.SITES, r = G.rng(G.hashStr('story:vault:' + k)), wr = St.worldR(p);
		const radius = Math.min(K.share * wr, K.precursor.r[0] + (K.precursor.r[1] - K.precursor.r[0]) * 0.6 * r());
		const dir = (la, lo) => { const a = la * Math.PI / 180, b = lo * Math.PI / 180; return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)] };
		const taken = St.allPorts(star).filter(q => q.world == p.name).map(q => dir(q.lat, q.lon)).concat(St.sitesAt(star, 0, {}).filter(x => x.world == p.name).map(x => x.dir));
		let lat = 0, lon = 0, d = null;
		for (let i = 0; i < 200; i++) { lat = (r() * 2 - 1) * K.polar; lon = r() * 360 - 180; d = dir(lat, lon); if (taken.every(o => Math.acos(Math.max(-1, Math.min(1, dot(o, d)))) * wr > 12000)) break }
		return {id: 'site:' + p.name + ':precursor', kind: 'precursor', world: p.name, rift: false, waste: false, moon: !!p.moon, parent: p.parent || null, giantMoon: false, g: p.g, Ts: p.Ts, lat, lon, dir: d,
			radius, seed: G.hashStr('story:vault:' + k + ':site'), age: 0, people: null, peopleName: null, style: 'precursor', stone: null, story: k};
	});
	SITE.set(k, out); return out;
}
/* which vault a system has, by its star's id: 0, 1, 2 or -1 */
const vaultAt = starId => Y.places().vaults.findIndex(v => v && v.star == starId);
/* the story's sites in a system, for this pilot: the first vault's once the pilot is sent to it, the others' once the
   patron is chosen */
function sites(P, starId) {
	const k = P && P.story ? vaultAt(starId) : -1; if (k < 0) return [];
	return (k == 0 ? P.story.m.crowd : P.story.m.vaults) ? [site(k)] : [];
}
/* the pilot is in the system: its vault's site is marked. Returns the story's events (the first vault reached) */
function arrived(P, starId, day) {
	const L = sites(P, starId); if (!L.length) return [];
	for (const x of L) X.find(P, starId, x.id, day);
	return on(P, 'crowd') && L[0].story == 0 ? A.tell(P, {t: 'arrive', star: starId}, day) : [];
}

/* ---------- the patrons ---------- */
/* whom this pilot may tell: [{id: 'power:major3' | 'marshals' | 'freeport' | 'syndicate' | 'nobody', kind, name, text}] */
function options(P, day) {
	if (!on(P, 'patrons')) return [];
	const who = {origin: P.origin, friendly: F.majors().filter(m => (P.rep[m.id] || 0) >= 100).map(m => m.id), lawful: R.alignment(P).axis, wanted: !!En.marshalsWant(P, day)};
	return Y.patrons(who).map(id => { const kind = id.split(':')[0], full = whole(P, id); return {id, kind, name: nameOf(full), text: t('story.patron.' + kind + '.do', {records: ACT.records.toLocaleString('en'), fee: ACT.fee.toLocaleString('en')})} });
}
/* a free port or a syndicate is one of them: the one that thinks best of the pilot (the first of equals) */
function whole(P, id) {
	const type = id == 'freeport' ? 'freeport' : id == 'syndicate' ? 'criminal' : null; if (!type) return id;
	return id + ':' + F.minors().filter(m => m.type == type).sort((a, b) => (P.rep[b.id] || 0) - (P.rep[a.id] || 0))[0].id;
}
const nameOf = p => p == 'marshals' ? t('story.patron.marshals') : !p || p == 'nobody' ? t('story.patron.nobody') : the(String(p).split(':')[1]);
/* the pilot is paid, SU in its own power's coin: {sum: '1,234 ABC'} */
function paid(P, su, day) { const code = F.byId(P.origin).currency.code, n = Ca.reward(P, Math.round(su * E.rate(code, day))); P.wallet[code] = (P.wallet[code] || 0) + n; return n.toLocaleString('en') + ' ' + code }
const bump = (P, id, v) => { P.rep[id] = Math.max(-1000, Math.min(1000, (P.rep[id] || 0) + v)) };
/* the choice made: {events, lines: [what is said]} (nothing if it is not one of the pilot's) */
function choose(P, id, day) {
	const o = options(P, day).find(x => x.id == id); if (!o) return {events: [], lines: []};
	const full = whole(P, id), lines = [], events = A.tell(P, {t: 'choose', of: 'patron', value: full}, day);
	if (!events.length) return {events, lines};
	if (o.kind == 'power') R.act(P, 'mission', full.split(':')[1], {amount: ACT.standing});
	if (o.kind == 'marshals') { P.lawful = Math.min(100, P.lawful + ACT.law); for (const m of F.minors()) if (m.type == 'criminal') bump(P, m.id, ACT.gang) }
	if (o.kind == 'freeport') { bump(P, full.split(':')[1], 120); lines.push(t('story.records', {who: nameOf(full), sum: paid(P, ACT.records, day)})) }
	if (o.kind == 'syndicate') { bump(P, full.split(':')[1], 120); P.lawful = Math.max(-100, P.lawful - ACT.law); for (const m of F.majors()) bump(P, m.id, ACT.cool); lines.push(t('story.fee', {who: nameOf(full), sum: paid(P, ACT.fee, day)})) }
	for (const k of VAULTS) X.find(P, Y.places().vaults[k].star, site(k).id, day);
	return {events, lines};
}

/* ---------- the rival ---------- */
/* whose ships want the bearings: {id: a power's or a gang's, or 'marshals', kind: 'navy' | 'gang' | 'marshals', name}; null before
   the choice. A power's: one of its enemies, not the pilot's own people where there is another */
function rival(P) {
	const p = P.story && P.story.p; if (!p) return null; const [kind, id] = String(p).split(':'), r = G.rng(G.hashStr('story:rival:' + p));
	if (kind == 'syndicate') return {id: 'marshals', kind: 'marshals', name: t('story.patron.marshals')};
	if (kind == 'power') { const foes = F.majors().filter(m => F.relation(id, m.id) < 0), far = foes.filter(m => m.id != P.origin), L = far.length ? far : foes; if (L.length) { const m = L[Math.floor(r() * L.length)]; return {id: m.id, kind: 'navy', name: t('story.rival.navy', {who: the(m.id)})} } }
	const L = F.minors().filter(m => m.type == 'criminal'), m = L[Math.floor(r() * L.length)]; return {id: m.id, kind: 'gang', name: the(m.id)};
}
/* where its command ship lies: a star with worlds in the Glow, just outside the Core, with no port. The same every time for a rival */
const BASE = new Map();
function base(P) {
	const q = rival(P); if (!q) return null; if (BASE.has(q.id)) return BASE.get(q.id);
	const r = G.rng(G.hashStr('story:base:' + q.id)), core = G.REGIONS[0][2];
	const out = G.inRealm('normal', () => { for (let i = 0; i < 40; i++) {
		const u = r() * 2 - 1, a = r() * 2 * Math.PI, c = Math.sqrt(1 - u * u), d = [c * Math.cos(a), c * Math.sin(a), u], m = G.regionAt(d[0], d[1], d[2]).m || 1, p = d.map(v => v * core * (1.12 + 0.3 * r()) / m);
		const s = G.starsNear(p[0], p[1], p[2], 0.12).filter(x => x.kind == 'star' && !x.heart && G.regionAt(x.x, x.y, x.z).name == 'Glow').sort((x, y) => x.d - y.d).slice(0, 12).find(x => G.system(x).planets.length && !T.ownerOf(x, 0).owner && !T.portsAt(x, 0).length);
		if (s) return {star: s.id, name: s.name};
	} return null });
	BASE.set(q.id, out); return out;
}
const stateOf = (P, k) => (P.story && P.story.f['v' + k]) || 0;
const held = P => VAULTS.filter(k => stateOf(P, k) == 4), got = P => VAULTS.filter(k => stateOf(P, k) == 3);
const nOf = n => t('story.n.' + Math.max(1, Math.min(2, n)));
/* the rival's ships in a system: {k: the vault they wait over, or null; base: true at the command ship, after: they are after a
   bearing aboard} or null */
function waits(P, starId) {
	if (!on(P, 'vaults')) return null;
	const k = vaultAt(starId); if (k > 0) { const v = stateOf(P, k); return v == 0 || v == 2 ? {k, base: false, after: v == 2} : null }
	const b = held(P).length ? base(P) : null; return b && b.star == starId ? {k: null, base: true, after: false} : null;
}
/* its ships, for play.js to place */
const SIZES = ['S', 'M', 'L'];
function crew(P, starId, rnd) {
	const w = waits(P, starId), q = w && rival(P); if (!q) return [];
	const n = w.base ? 2 : Math.min(1, got(P).length + held(P).length), sizes = (q.kind == 'marshals' ? ACT.marshals : ACT.crew)[n], role = {navy: 'navy', gang: 'pirate', marshals: 'marshal'}[q.kind], flies = q.kind == 'gang' ? 'pirate' : 'navy';
	return sizes.map((size, i) => {
		const armed = S.ships().filter(s => s.who.includes(flies) && s.hard.some(Boolean)), own = armed.filter(s => s.size == size && s.maker == q.id), any = armed.filter(s => s.size == size), all = own.length ? own : any.length ? any : armed.filter(s => SIZES.includes(s.size));
		const hull = all[Math.floor(rnd() * all.length) % all.length];
		return {role, faction: q.id, ship: q.kind == 'marshals' ? En.marshalShip(hull) : hull, where: 'arrival', range: 8000, ai: 'attack', wing: 'rival', provoked: true, rivalry: true, command: w.base && i == 0};
	});
}
/* a bearing is the pilot's: told to the story; a free port pays for its records */
function keep(P, k, day) {
	const back = stateOf(P, k) == 4, lines = []; P.story.f['v' + k] = 3;
	const events = A.tell(P, Object.assign({t: 'bring', what: 'bearing', n: 1}, back ? {back: true} : null), day);
	if (String(P.story.p).startsWith('freeport')) lines.push(t('story.records', {who: nameOf(P.story.p), sum: paid(P, ACT.records, day)}));
	return {events, lines};
}
const join = L => ({events: L.flatMap(x => x.events), lines: L.flatMap(x => x.lines)});
/* the vault's opened (sites.js: its site's record has the bit). Returns
   {events, lines, come: the rival's ships come down} or null where the story has no part in it */
function opened(P, starId, siteId, day) {
	const k = P.story ? vaultAt(starId) : -1; if (k < 0 || site(k).id != siteId) return null;
	const events = A.tell(P, {t: 'open', vault: k}, day); T.wakened(Y.awake(P, day));
	if (k == 0 || !on(P, 'vaults')) return {events, lines: [], come: false};
	if (stateOf(P, k) == 0) { P.story.f['v' + k] = 2; return {events, lines: [t('story.call.taken')], come: true} }
	if (stateOf(P, k) != 1) return {events, lines: [], come: false};   /* (the rival had it first) */
	const r = keep(P, k, day); return {events: events.concat(r.events), lines: [t('story.call.quiet')].concat(r.lines), come: false};
}
/* the rival's ships here are beaten */
function beaten(P, starId, day) {
	const w = waits(P, starId); if (!w) return {events: [], lines: []};
	if (w.base) { const r = join(held(P).map(k => keep(P, k, day))); return {events: r.events, lines: [t('story.call.back')].concat(r.lines)} }
	if (w.after) { const r = keep(P, w.k, day); return {events: r.events, lines: [t('story.call.kept')].concat(r.lines)} }
	P.story.f['v' + w.k] = 1; return {events: [], lines: [t('story.call.beaten', {world: site(w.k).world})]};
}
/* another system reached with a bearing aboard: it is out of their reach */
function away(P, starId, day) {
	const L = on(P, 'vaults') ? VAULTS.filter(k => stateOf(P, k) == 2 && Y.places().vaults[k].star != starId) : []; if (!L.length) return {events: [], lines: []};
	const r = join(L.map(k => keep(P, k, day))); return {events: r.events, lines: [t('story.call.kept')].concat(r.lines)};
}
/* the ship lost to the rival, in the fight here: it has the bearing (out of the vault first, if that was shut: the anchorages by it
   wake all the same). At its command ship nothing more is lost */
function lost(P, starId, day) {
	const w = waits(P, starId); if (!w || w.base) return {events: [], lines: []};
	const events = w.after ? [] : A.tell(P, {t: 'open', vault: w.k}, day); P.story.f['v' + w.k] = 4; T.wakened(Y.awake(P, day));
	return {events: events.concat(A.tell(P, {t: 'lose', what: 'bearing'}, day)), lines: [t('story.call.lost', {v: Y.places().vaults[w.k].name, base: base(P).name})]};
}

/* ---------- what is said, and the journal ---------- */
function fill(P, more) { const q = rival(P), b = q && base(P), v = Y.places().vaults; return A.fill(P, Object.assign({w0: site(0).world, rival: q ? q.name : '', base: b ? b.name : '', who: nameOf(P.story && P.story.p), n: nOf(held(P).length), left: VAULTS.filter(k => stateOf(P, k) < 3).map(k => v[k].name).join(t('story.and'))}, more)) }
/* the Steward's words, over Act I's (echoes.js said): {now, before} */
function said(P) {
	const o = A.said(P), S0 = P.story; if (!S0 || !S0.m.crowd) return o;
	const f = fill(P), before = o.before, L = [o.now.concat(t('story.say.chart', f))];   /* (the third stone's words, and the chart: said together) */
	if (S0.m.patrons) L.push([t('story.say.patrons.1', f), t('story.say.patrons.2', f)]);
	if (S0.p) L.push([S0.p == 'nobody' ? t('story.say.told.nobody') : t('story.say.told', f), t('story.say.rival', f)]);
	if (on(P, 'vaults')) { const x = []; if (held(P).length) x.push(t('story.say.rival.have', f)); if (x.length || got(P).length) { if (f.left) x.push(t('story.say.vaults.left', f)); L.push(x) } }
	if (done(P, 'vaults')) L.push([t('story.say.end', f)]);
	const now = L.pop(); return {now, before: before.concat(...L)};
}
/* an anchorage that has woken nearest a star (the first vault's, where none is given): {star, name, d} or null */
function dock(P, star) {
	const from = star && !star.rift ? at(star) : Y.places().vaults[0].at;
	return ((P.story && P.story.w) || []).map(id => starOf(id)).filter(Boolean).map(s => ({star: s.id, name: s.name, d: Math.hypot(s.x - from[0], s.y - from[1], s.z - from[2])})).sort((a, b) => a.d - b.d)[0] || null;
}
/* the journal's places and lines for this act (story.js WHERE): {star, name, text} */
Y.WHERE.patrons = P => { const d = dock(P); return d && {star: d.star, name: d.name, text: t('story.m.patrons.where', {place: Y.places().vaults[0].name})} };
Y.WHERE.vaults = P => {
	const v = Y.places().vaults, q = rival(P), flee = VAULTS.find(k => stateOf(P, k) == 2); if (!q) return null;
	if (flee) return {star: v[flee].star, name: v[flee].name, text: t('story.m.vaults.flee', {place: v[flee].name, rival: q.name})};
	const shut = VAULTS.find(k => stateOf(P, k) < 2), n = held(P).length;
	if (n) { const b = base(P); return {star: b.star, name: b.name, text: t('story.m.vaults.lost', {rival: q.name, n: nOf(n), base: b.name, got: got(P).length})} }
	return shut ? {star: v[shut].star, name: v[shut].name, text: t('story.m.vaults.do', {place: v[1].name, place2: v[2].name, n: got(P).length})} : null;
};
Y.WHERE.patron = P => nameOf(P.story.p);
/* the rival's target card: {kind, line1, line2} */
function card(P, starId, dist) {
	const w = waits(P, starId), q = rival(P); if (!w || !q) return null; const n = crew(P, starId, () => 0).length;
	return {kind: t(w.base ? 'story.rival.base' : 'story.rival'), line1: t('story.rival.name', {who: Cap(q.name), n}), line2: t(w.base ? 'story.rival.base.how' : 'story.rival.how', {d: dist, n: nOf(held(P).length)})};
}
/* the Steward's call on reaching a system where they wait */
const seen = (P, starId) => { const w = waits(P, starId); return !w ? null : w.base ? t('story.call.rival.base') : t('story.call.rival', {world: site(w.k).world}) };

const RiftVaults = {ACT, site, vaultAt, sites, arrived, options, choose, nameOf, rival, base, stateOf, waits, crew, opened, beaten, away, lost, said, call, dock, card, seen, fill};
if (isNode) module.exports = RiftVaults; else root.RiftVaults = RiftVaults;
})(typeof window != 'undefined' ? window : this);
