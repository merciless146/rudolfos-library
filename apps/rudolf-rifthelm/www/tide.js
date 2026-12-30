/* ===== Rifthelm: the Core's story, Act III: The tide (docs/plan-rifthelm-core.md, M6.6) =====
   What story.js's missions of Act III are made of, to the Echo's end; how the Lock is set, and what follows, is ending.js's.
   - "The tide rises", from the second bearing until the Lock is set: the Riftborn cross on every visit to the Maw, are met on a
     fifth of arrivals in the Core's systems and one in twenty at the Hearth's edge (encounters.js TIDE), and the money of the
     Hearth's powers falls, a fall that fades (shocks; economy.js shocked). No system changes hands.
   - "Holding the anchorages": the Riftborn gather off one woken anchorage at a time (dockAt; the story's f.at: its place in w,
     from 1), a navigation target that attacks who comes near. Seen off: one of three. The ship lost to them: the anchorage sleeps for
     a season (story.js awake; never so many that fewer than ACT.keep are awake), and they gather off another. f.wv: how
     many times they have been met.
   - "The Lock": once three bearings are found it stands on this side of the Maw, a ring 3 km across just outside where the safety holds
     a ship (at), for good. A bearing is fitted by holding still at one of its three docks (f.lk: a bit for each). More Riftborn
     come through it as each goes in.
   - "The Echo": with the third, a copy of the ship the pilot is flying, hull and fit, at one and a half times its strength, with
     one small ship beside it for each other pilot of the wing. It waits in the ring until it is beaten.
   - The patron's help (help, guards): a power's three warships and a carrier that mends and rearms; the Marshals' guards at the woken
     anchorages, and their own anchorage open to a pilot wanted by the powers (encounters.js excused); a free port's buyers at the woken
     anchorages (economy.js); a syndicate's dreadnought, as the carrier.
   Nothing here fails or runs out. The words are keys of story.js's TEXT, in English here (the other languages: storywords/).
   Pure functions on plain data (mesh aside): tests/rifthelm_tide_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), S = req('ships.js', 'RiftShips'), X = req('explore.js', 'RiftExplore'), En = req('encounters.js', 'RiftEncounters'), Y = req('story.js', 'RiftStory'), A = req('echoes.js', 'RiftEchoes'), V = req('vaults.js', 'RiftVaults');
/* *start* values. waves: the ships off an anchorage, by how many have been seen off; keep: how many anchorages never fall quiet
   at once; shock: how far the Hearth's money falls, and the days until half of it is gone; lock: the ships at the Lock when it is come to,
   and through it as the first and the second bearing go in; echo: the Echo's strength against the pilot's ship; wing: a
   power's warships; stand: how far outside the safety the ring is, m; tube, dock: the ring's thickness and a dock's radius, m; reach, still,
   hold: a bearing goes in within this of a dock (m), under this (m/s), after this long (s); mend: the same for a ship of
   the patron's that repairs; near: the Lock's ships come within this, m */
const ACT = {waves: [['M', 'S', 'S'], ['M', 'M', 'S'], ['L', 'S', 'S']], keep: 3, shock: {size: 0.15, halfLife: 30}, lock: [['M', 'S'], ['M', 'S'], ['M', 'S']], echo: 1.5, wing: ['M', 'M', 'M'],
	stand: 2600, tube: 60, dock: 130, reach: 300, still: 15, hold: 4, mend: {reach: 1500, still: 25, hold: 4, again: 60}, near: 14000};
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'Capital'];
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map(v => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const tell = A.tell, on = (P, id) => !!(P.story && P.story.m[id] === 1), done = (P, id) => !!(P.story && P.story.m[id] === 2);
const t = Y.text, Cap = s => s.replace(/^./, c => c.toUpperCase()), starOf = id => typeof id == 'string' && id ? X.starById(id) : null;
const risen = En.risen, kindOf = P => P.story && P.story.p ? String(P.story.p).split(':')[0] : null;

/* ---------- the words ---------- */
Object.assign(Y.TEXT, {
	'story.call.tide.began': 'Steward: “Two bearings are out of their vaults, and the Lock has lost its count. The keepers are crossing, and nothing holds them. The nearest word you have for it is tide.”',
	'story.call.holding.began': 'Steward: “They have found the docks that woke. They are gathering off {dock}. A dock cannot leave.”',
	'story.call.holding.done': 'Steward: “They have stopped coming to the docks. I do not think they have forgotten them.”',
	'story.call.lock.began': 'Steward: “The Lock has answered. It has shown itself at the great dark, on your side. It has three docks, and each of them wants a bearing.”',
	'story.call.lock': 'Steward: “That is the Lock. It does not orbit. My makers were proud of that.”',
	'story.call.fit.1': 'Steward: “One. It knows the shape.”', 'story.call.fit.2': 'Steward: “Two. The keepers can feel it closing.”',
	'story.call.echo.began': 'Steward: “Three. Now it asks its keepers for one more copy. It is making it of you.”',
	'story.call.echo': 'Steward: “It is still there, in the ring. It will be whatever you are flying.”',
	'story.call.echo.done': 'Steward: “That was the last of them that had your shape. The Lock is open. Come to a dock when you can.”',
	'story.call.wave': 'Steward: “They hold still off {dock}. They do that before they begin.”',
	'story.call.wave.held': 'Steward: “{dock} is still answering.”',
	'story.call.wave.lost': 'Steward: “{dock} has closed its doors, as it was built to. It is asleep, not broken. It will wake again in {days} days.”',
	'story.call.wave.kept': 'Steward: “{dock} kept its doors shut and they have gone from it. I have few docks left to lose.”',
	'story.say.tide': '“The Lock has lost its count. The keepers cross whenever anybody comes to the great dark now, and they wander from it: among the crowded stars, and out to the edge of the Hearth. It will last until the Lock is set. The Hearth’s money has noticed it before its people have.”',
	'story.say.holding': '“They are gathering off {dock}. If you are beaten there it will close its doors and sleep, {days} days, and wake by itself. I would rather it did not have to.”',
	'story.say.holding.done': '“They have stopped coming to the docks. You have my thanks. I was not built to give them, but there is room in the log.”',
	'story.say.asleep': '“Asleep for now: {asleep}.”',
	'story.say.lock': '“The Lock has shown itself, at the great dark on your side. It stands still at three times the dark’s own radius, where your ship will go no closer, and it has three docks. Come up to each one slowly, and hold still. The bearing knows the rest.”',
	'story.say.fitted': '“Bearings in the Lock: {fitted} of three.”',
	'story.fitted.0': 'none', 'story.fitted.1': 'one', 'story.fitted.2': 'two', 'story.fitted.3': 'three',
	'story.say.help.power': '“{Who} has sent three warships there, and a carrier that will mend and rearm you.”', 'story.say.help.marshals': '“The Marshals have put guards at the docks that woke. They will let you into their own, whatever the powers want you for.”', 'story.say.help.freeport': '“{Who} has buyers at the docks that woke. They pay a fifth more there for what comes out of the other place.”', 'story.say.help.syndicate': '“{Who} has brought its dreadnought there. It will mend and rearm you, and ask nothing, which I would remember.”', 'story.say.help.nobody': '“Nobody is coming to help you. That was the arrangement.”',
	'story.say.echo': '“The Lock has made a copy of your ship, half as strong again. It waits in the ring, and it will be whatever you come in. My makers wanted to be sure of whoever closed it.”',
	'story.say.after': '“The Echo is beaten and the Lock is open. It has to be told how to stand, and it is asking you, not me.”',
	'story.m.holding.at': 'Riftborn are gathering off the woken anchorage at {dock}. Go there and see them off: {n} of 3 times.',
	'story.m.echo.at': 'The Lock’s keepers have made a copy of the ship you fly. It waits in the Lock’s ring, at the Maw. Beat it.',
	'story.tide.here': 'Riftborn have crossed to this system', 'story.tide.guards': 'The Interstellar Marshals keep a guard here',
	'story.wave': 'Riftborn at the anchorage', 'story.wave.card': '{n} Riftborn ships, off {dock}', 'story.wave.how': 'Come within {d} and they attack', 'story.wave.wakes': 'The Riftborn turn towards you: {n} ships', 'story.wave.off': 'The Riftborn are gone from {dock}',
	'story.lock': 'The Lock', 'story.lock.card': 'Bearings fitted: {n} of 3', 'story.lock.how': 'Hold within {d} of a dark dock, under {v} m/s', 'story.lock.away': 'The nearest dark dock: {d}', 'story.lock.holding': 'Hold still: the bearing is going in', 'story.lock.echo': 'The Echo waits in the ring', 'story.lock.open': 'It has its three bearings, and waits',
	'story.lock.fit': 'A bearing is fitted to the Lock: {n} of 3', 'story.lock.wakes': 'Riftborn come through the Lock: {n} ships', 'story.lock.hit': 'the Lock', 'story.lock.bump': 'Collision with the Lock at {v} m/s',
	'story.echo': 'The Echo', 'story.echo.escort': 'Echo’s shard', 'story.echo.wakes': 'The Echo comes out of the ring: your own ship', 'story.echo.wakes.n': 'The Echo comes out of the ring: your own ship, and {n} with it',
	'story.help.power': '{Who} has three warships here, and a carrier: hold within {d} of it, and it mends and rearms you', 'story.help.syndicate': '{Who} has its dreadnought here: hold within {d} of it, and it mends and rearms you',
	'story.help.power.name': 'Depot carrier', 'story.help.syndicate.name': 'Dreadnought', 'story.help.mended': '{Who}: repaired and rearmed, at no charge'});

/* ---------- the tide ---------- */
/* what it does to the Hearth's money, from the day Act III began: [{currency, day, size, halfLife}] */
function shocks(P) {
	const d = P && P.story && P.story.ad ? P.story.ad[2] : null; if (d == null) return [];
	const h = G.clusters().find(c => c.name == 'Hearth'); return F.majors().filter(m => m.cluster == h.id).map(m => ({currency: m.currency.code, day: d, size: ACT.shock.size, halfLife: ACT.shock.halfLife}));
}

/* ---------- holding the anchorages ---------- */
/* which one they gather off: its place in the story's w, from 1, is kept as f.at until they have been met there */
function settle(P, day) {
	const S0 = P.story; if (!S0 || !on(P, 'holding')) { if (S0) delete S0.f.at; return }
	if (S0.f.at && S0.w[S0.f.at - 1] && !Y.asleep(S0, S0.f.at - 1, day)) return;
	const n = S0.w.length, k = G.hashStr('story:tide') + (S0.f.wv || 0) * 4; delete S0.f.at;
	for (let i = 0; i < n; i++) { const j = (k + i) % n; if (!Y.asleep(S0, j, day)) { S0.f.at = j + 1; return } }
}
/* (settled whenever the story is told something, before anybody reads the journal) */
Y.AFTER.push(settle);
const dockAt = P => { const s = P.story && P.story.f.at ? starOf(P.story.w[P.story.f.at - 1]) : null; return s ? {star: s.id, name: s.name} : null };
const waveHere = (P, starId) => { const d = on(P, 'holding') ? dockAt(P) : null; return !!d && d.star == starId };
const armed = (who, size) => S.ships().filter(s => s.size == size && who.some(w => s.who.includes(w)) && s.hard.some(Boolean));
const born = (sizes, r, more) => sizes.map(size => Object.assign({role: 'riftborn', faction: 'riftborn', ship: En.riftborn(pick(r, armed(['navy', 'pirate'], size))), where: 'arrival', range: 8000, ai: 'attack', wing: 'r', provoked: true}, more));
const waveCrew = (P, r) => born(ACT.waves[Math.min(ACT.waves.length - 1, P.story.o.holding || 0)], r, {wave: true});
/* they are gone from it: {events, lines} */
function held(P, starId, day) {
	if (!waveHere(P, starId)) return {events: [], lines: []}; const f = fill(P), S0 = P.story; S0.f.wv = (S0.f.wv || 0) + 1; delete S0.f.at;
	const events = tell(P, {t: 'wave', won: true}, day); return {events, lines: [t('story.wave.off', f)].concat(done(P, 'holding') ? [] : [t('story.call.wave.held', f)])};
}
/* the ship lost to them: it sleeps for a season, unless too few would be left */
function fell(P, starId, day) {
	if (!waveHere(P, starId)) return {events: [], lines: []}; const f = fill(P), S0 = P.story, i = S0.f.at - 1, sleeps = Y.awake(P, day).length > ACT.keep;
	S0.f.wv = (S0.f.wv || 0) + 1; delete S0.f.at; if (sleeps) S0.f['q' + i] = Math.max(0, Math.floor(day));
	return {events: tell(P, {t: 'wave', won: false}, day), lines: [t(sleeps ? 'story.call.wave.lost' : 'story.call.wave.kept', f)]};
}

/* ---------- the Lock ---------- */
/* does it stand there for this pilot */
const shown = P => !!(P && P.story && P.story.m.lock);
/* where, by the Maw (its horizon's radius, m; its safety's, m; its disc's axis): {pos, n (outwards), x, y, R, docks: [{i, dir, pos}]}. On the
   side ships arrive from, well clear of the disc's plane, its face to the Maw: the same every time */
function at(rs, safe, axis) {
	const ax = axis || [0, 0, 1], n = norm(add([1, 0, 0], mul(ax, ax[0] < 0 ? -0.8 : 0.8))), x = norm(cross(Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0], n)), y = cross(n, x), L = Y.places().lock, R = L.across / 2, pos = mul(n, safe + ACT.stand);
	return {pos, n, x, y, R, docks: L.docks.map((d, i) => ({i, dir: d, pos: add(pos, add(mul(x, d[0] * R), mul(y, d[1] * R)))}))};
}
const fittedAt = (P, i) => !!((P.story && P.story.f.lk || 0) & 1 << i), fitted = P => [0, 1, 2].filter(i => fittedAt(P, i)).length;
/* the nearest dock still dark: {i, pos, d (from its middle, m)} or null */
function dark(P, L, p) { return on(P, 'lock') ? L.docks.filter(k => !fittedAt(P, k.i)).map(k => ({i: k.i, pos: k.pos, d: len(sub(p, k.pos))})).sort((a, b) => a.d - b.d)[0] || null : null }
/* a bearing goes in at dock i: {events, lines} */
function fit(P, i, day) {
	if (!on(P, 'lock') || !(i >= 0 && i < 3) || fittedAt(P, i)) return {events: [], lines: []};
	P.story.f.lk = (P.story.f.lk || 0) | 1 << i; const n = fitted(P), events = tell(P, {t: 'fit', what: 'bearingFitted', n: 1}, day);
	return {events, lines: [t('story.lock.fit', {n})].concat(n < 3 ? [t('story.call.fit.' + n)] : [])};
}
/* the ring and its docks are solid: {normal, depth} for a ball at p, or null */
function hit(L, p, r) {
	const u = sub(p, L.pos), h = dot(u, L.n), flat = sub(u, mul(L.n, h)), f = len(flat); let best = null;
	const ball = (c, R) => { const d = sub(p, c), D = len(d), depth = R + r - D; if (depth > 0 && (!best || depth > best.depth)) best = {normal: D > 1e-6 ? mul(d, 1 / D) : L.n, depth} };
	if (Math.abs(h) > ACT.dock + r || Math.abs(f - L.R) > ACT.dock + r) return null;
	ball(add(L.pos, mul(f > 1e-6 ? mul(flat, 1 / f) : L.x, L.R)), ACT.tube); for (const k of L.docks) ball(k.pos, ACT.dock);
	return best;
}
const lockCrew = (P, r) => born(ACT.lock[Math.min(2, fitted(P))], r, {tide: true});
/* the Echo: the ship flown (outfit.js derive: its hull and fit), and a small one for each other pilot of the wing */
function echo(ship, others, r) {
	const k = ACT.echo, one = Object.assign({}, ship, {hull: Math.round(ship.hull * k), shield: Math.round((ship.shield || 0) * k), dmgK: (ship.dmgK || 1) * k, built: true}), size = SIZES[Math.max(0, SIZES.indexOf(ship.size) - 1)], pool = armed(['navy', 'pirate'], size).concat(armed(['navy', 'pirate'], 'S'));
	const as = {role: 'riftborn', faction: 'riftborn', where: 'arrival', range: 4000, ai: 'attack', wing: 'r', provoked: true};
	return [Object.assign({ship: one, echo: true, name: t('story.echo')}, as)].concat(Array.from({length: Math.max(0, others | 0)}, () => Object.assign({ship: pick(r, pool.filter(s => s.size == pool[0].size)), shard: true, name: t('story.echo.escort')}, as)));
}
const echoDown = (P, day) => ({events: on(P, 'echo') ? tell(P, {t: 'destroyed', what: 'echo'}, day) : [], lines: []});

/* ---------- the patron's help ---------- */
/* at the Lock, until the Echo is beaten (the Marshals', once it is given to them): [ships for play.js to place]; the one with `mends` repairs and rearms */
function help(P, r) {
	const k = kindOf(P), id = P.story && String(P.story.p).split(':')[1]; if (shown(P) && P.story.s == 'give' && k == 'marshals') return En.marshalGuards(r).map(n => Object.assign(n, {where: 'arrival', range: 6000}));   /* (ending.js: they keep the Lock) */
	if (!shown(P) || done(P, 'echo') || (k != 'power' && k != 'syndicate')) return [];
	const hull = h => S.ships().find(s => s.id == h), big = {role: 'flagship', faction: id, where: 'arrival', range: 9000, ai: 'hold', ally: true, mends: true, name: Cap(V.nameOf(P.story.p)).replace(/^The /, '') + ' · ' + t('story.help.' + k + '.name')};
	if (k == 'syndicate') return [Object.assign(big, {ship: hull('tyrant')})];
	const navy = size => { const all = armed(['navy'], size), own = all.filter(s => s.maker == id); return own.length ? own : all };
	return ACT.wing.map(size => ({role: 'navy', faction: id, ship: pick(r, navy(size)), where: 'arrival', range: 6000, ai: 'patrol', wing: 'help', ally: true})).concat(Object.assign(big, {ship: hull('bastion')}));
}
const helpLine = (P, d) => t('story.help.' + kindOf(P), Object.assign(fill(P), {d}));
/* the Marshals' guards at a woken anchorage, while the tide lasts */
const guards = (P, port, r) => risen(P) && kindOf(P) == 'marshals' && port && port.woken ? En.marshalGuards(r) : [];

/* ---------- what is said, and the journal ---------- */
function fill(P, more) {
	const S0 = P.story, d = dockAt(P), who = V.nameOf(S0 && S0.p); return V.fill(P, Object.assign({dock: d ? d.name : '', days: Y.QUIET, Who: Cap(who), fitted: t('story.fitted.' + fitted(P))}, more));
}
const call = (P, id, what) => { const k = 'story.call.' + id + '.' + what; return Y.TEXT[k] && what != 'step' ? t(k, fill(P)) : null };
/* the Steward's words, over Act II's (vaults.js said): {now, before}. The vaults still shut and the anchorages are both under way: it
   speaks of all that is */
function said(P, day) {
	const o = V.said(P), S0 = P.story; if (!S0 || !S0.m.tide) return o;
	const f = fill(P), before = o.before.slice(), now = [], put = (id, l) => (on(P, id) ? now : before).push(l), first = t('story.say.tide', f);
	(done(P, 'vaults') ? before : now).push(...o.now); (S0.o.holding || done(P, 'holding') || done(P, 'lock') ? before : now).push(first);
	if (on(P, 'holding') && f.dock) { now.push(t('story.say.holding', f)); const z = S0.w.filter((id, i) => Y.asleep(S0, i, day == null ? 0 : day)).map(id => starOf(id).name); if (z.length) now.push(t('story.say.asleep', {asleep: z.join(', ')})) }
	if (done(P, 'holding')) before.push(t('story.say.holding.done', f));
	const h = S0.p ? t('story.say.help.' + kindOf(P), f) : null;
	if (S0.m.lock) { put('lock', t('story.say.lock', f)); if (h) put('lock', h); if (on(P, 'lock') && fitted(P)) now.push(t('story.say.fitted', f)) }
	if (S0.m.echo) put('echo', t('story.say.echo', f));
	if (done(P, 'echo')) now.push(t('story.say.after', f));
	return {now, before};
}
Y.WHERE.holding = P => { const d = dockAt(P); return d && {star: d.star, name: d.name, text: t('story.m.holding.at', {dock: d.name, n: P.story.o.holding || 0})} };
/* the target cards: {kind, line1, line2} */
const waveCard = (P, dist) => ({kind: t('story.wave'), line1: t('story.wave.card', Object.assign(fill(P), {n: ACT.waves[Math.min(2, P.story.o.holding || 0)].length})), line2: t('story.wave.how', {d: dist})});
function lockCard(P, o) {
	return {kind: t('story.lock'), line1: t('story.lock.card', {n: fitted(P)}), line2: on(P, 'echo') ? t('story.lock.echo') : !on(P, 'lock') ? t('story.lock.open') : o.holding ? t('story.lock.holding') : o.near ? t('story.lock.how', {d: o.reach, v: ACT.still}) : t('story.lock.away', {d: o.dark})};
}

/* ---------- the Lock's model ---------- */
/* in its own frame (x, y in the ring, z outwards), metres: a dark ring in plates, seams of violet light round it, three docks with an
   open socket each. The sockets' lights are lamps (play.js) */
function mesh(Me, quality) {
	const hi = quality != 'low', m = new Me.Mesh(), L = Y.places().lock, R = L.across / 2, k = ACT.tube, stone = [0.2, 0.19, 0.25, 0], plate = [0.3, 0.28, 0.36, 0], seam = [0.6, 0.34, 1, 1];
	m.add(Me.torus(R, k * 0.85, k * 0.85, 0, hi ? 72 : 36, hi ? 8 : 5, stone, false));
	for (const z of [-1, 1]) m.add(Me.torus(R, k * 0.9, k * 0.14, z * k * 0.42, hi ? 36 : 24, 4, plate, false));
	m.add(Me.torus(R + k * 0.76, k * 0.15, k * 0.16, 0, hi ? 72 : 36, 4, seam, false)); for (const z of [-1, 1]) m.add(Me.torus(R - k * 0.3, k * 0.15, k * 0.15, z * k * 0.76, hi ? 72 : 36, 4, seam, false));
	const n = hi ? 18 : 9; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * Math.PI, b = Me.box([0, 0, 0], [k * 1.15, k * 0.3, k * 1.05], plate); b.place(a, [Math.cos(a) * R, Math.sin(a) * R, 0]); m.add(b) }
	for (const d of L.docks) {
		const at = [d[0] * R, d[1] * R, 0], q = ACT.dock, seg = hi ? 16 : 8, parts = [Me.frustum(q * 0.62, q * 0.95, -q * 0.9, -q * 0.25, seg, stone, plate), Me.cylinder(q * 0.95, -q * 0.25, q * 0.45, seg, plate, stone), Me.torus(q * 0.72, q * 0.2, q * 0.16, q * 0.5, seg, 4, stone, false), Me.torus(q * 0.96, q * 0.025, q * 0.03, q * 0.1, seg, 4, seam, false), Me.torus(q * 0.5, q * 0.03, q * 0.03, q * 0.49, seg, 4, seam, false)];
		for (const p of parts) { p.place(0, at); m.add(p) }
	}
	return m;
}

const RiftTide = {ACT, risen, shocks, settle, tell, dockAt, waveHere, waveCrew, held, fell, shown, at, fitted, fittedAt, dark, fit, hit, lockCrew, echo, echoDown, help, helpLine, guards, fill, call, said, waveCard, lockCard, mesh, kindOf};
if (isNode) module.exports = RiftTide; else root.RiftTide = RiftTide;
})(typeof window != 'undefined' ? window : this);
