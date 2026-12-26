/* ===== Rifthelm: names of one's own (plan-rifthelm-drydock-sectors.md, Part 7; the owner, 2026-12-25) =====
   "Yes, colonizing pilots may name/rename their owned ports, stars, planets, etc so long as the name is not already taken or
   profane in nature. A random name generator function will be added to the name-changing interface."
   - What may be named: in a system where the pilot has a colony whose port is finished: the star (so the system), each of its
     worlds and moons, and the colony's port. First discoveries (explore.js) and the carrier keep their own naming.
   - Where a name is kept: the pilot's record of names (P.explore.names, which a save keeps and a shared galaxy shares): a world
     under 'star|World name' as before, the star under 'star|*', the port under 'star|@'. The generated names stay what the game
     works with (they seed orbits and key every record): a name is put on as text is shown (sectors.js show).
   - Not taken: not a star's name within 50 pc, a power's, a capital's, a cluster's, a sector's genus, the Maw's, nor another
     name in the record (the pilot's own, and in a shared galaxy other pilots'); compared without case, accents or spacing.
   - Not profane: what the chat's filter would hide (chat.js, in every language it knows, with its disguises) is refused.
   - Random: a name from the galaxy's own name maker, already checked.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), Se = req('sectors.js', 'RiftSectors'), Ch = req('chat.js', 'RiftChat'), Sc = req('scene.js', 'RiftScene');
const Su = () => req('surface.js', 'RiftSurface'), Co = () => req('colonies.js', 'RiftColonies');
const NAMING = {min: 2, max: 24, near: 50, langs: ['en', 'es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], tries: 60};
const FORM = /^[\p{L}\p{N}][\p{L}\p{N} '\-]{1,23}$/u;
const STAR = '*', PORT = '@';
/* a name as it is compared: no case, accents, spaces or signs */
const norm = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const record = P => { const X = P.explore = P.explore || {sys: {}, pl: {}, sold: {}, names: {}}; X.names = X.names || {}; return X };
const baseOf = star => star.base || star.name;
const starOf = id => G.byId ? G.byId(id) : null;
/* the pilot's own colonies with a finished port: [{c, star}] */
function colonies(P) {
	return (P.colonies || []).filter(c => c && c.stage == 'done' && !c.foreign && !c.orphan).map(c => ({c, star: starOf(c.id) || (c.star && starOf(c.star.id))})).filter(x => x.star);
}
/* the port's generated name, as the scene and the ground make it (an asteroid port's is its field's: told by the game on arrival) */
const SEEN = new Map();
function portPhrase(c) {
	if (SEEN.has(c.id)) return SEEN.get(c.id);
	const K = Co().PORTS[c.port]; if (!K) return null;
	if (K.surface) { const S = Su(); return S && S.KIND[K.surface] ? c.world + ' ' + S.KIND[K.surface].name : null }
	if (K.field) return null;
	return Sc.STATION[K.cls] ? c.world + ' ' + Sc.STATION[K.cls].name : null;
}
/* what the pilot may name: [{key, kind: 'star' | 'world' | 'moon' | 'port', gen (the generated name), named (the pilot's, or null), col}] */
function targets(P) {
	const X = record(P), out = [];
	for (const {c, star} of colonies(P)) {
		const id = star.id, add = (k, kind, gen) => out.push({key: id + '|' + k, kind, gen, named: X.names[id + '|' + k] || null, col: c.id});
		add(STAR, 'star', baseOf(star));
		const pp = portPhrase(c); if (pp) add(PORT, 'port', pp);
		for (const p of G.system(star).planets) { add(p.name, 'world', p.name); for (const m of p.moons || []) add(m.name, 'moon', m.name) }
	}
	return out;
}
const mayName = (P, key) => targets(P).some(t => t.key == key);
/* ---------- taken, profane ---------- */
let FIXED = null;
function fixed() {
	if (FIXED) return FIXED; const S = new Set(), put = n => { if (n) { S.add(norm(n)); S.add(norm(String(n).replace(/^The /, ''))) } };
	for (const f of [...F.majors(), ...F.minors()]) { put(f.name); put(f.home && f.home.name); put(f.star && f.star.name); put(f.species) }
	for (const c of G.clusters()) put(c.name);
	for (const g of Se.GENERA) { put(g); put(g + ' Sector') }
	for (const w of ['The Maw', 'The Rift', 'Rifthelm', 'Sector', 'Precursor', 'Precursors', 'The Marshals', 'Interstellar Marshals', 'Anchorage', 'Drydock']) put(w);
	S.delete(''); return FIXED = S;
}
/* the names of the stars within reach of one, as compared (kept for the last star asked about) */
let NEAR = null;
function nearNames(star) {
	if (NEAR && NEAR.id == star.id) return NEAR.set;
	const set = new Set(); for (const s of G.starsNear(star.x, star.y, star.z, NAMING.near)) if (s.id != star.id) set.add(norm(baseOf(s)));
	NEAR = {id: star.id, set}; return set;
}
/* is it taken? key: what is being named (its own present name is not in its way) */
function taken(P, text, key) {
	const n = norm(text), X = record(P); if (!n) return false;
	if (fixed().has(n)) return 'the galaxy';
	for (const k in X.names) if (k != key && norm(X.names[k]) == n) return 'another name';
	const C = P.carrier && P.carrier.name; if (C && norm(C) == n) return 'another name';
	const id = String(key || '').split('|')[0], star = starOf(id);
	if (star && nearNames(star).has(n)) return 'a star';
	/* a word of it that the game already writes as something else (a star's name it has met): it would not be shown as given */
	for (const w of String(text).match(/[A-Z][a-z]{2,}/g) || []) if (Se.ALIAS.has(w) || Se.owns(w)) return 'a star';
	return false;
}
const profane = text => { const t = String(text); return NAMING.langs.some(l => Ch.filter(t, l) !== t) || Ch.filter(t) !== t };
/* may text be a name (for key)? {ok, name} or {ok: false, why} */
function check(P, text, key) {
	const t = String(text || '').replace(/\s+/g, ' ').trim();
	if (!FORM.test(t)) return {ok: false, why: 'A name is 2 to 24 letters or digits (spaces, apostrophes and hyphens allowed).'};
	if (profane(t)) return {ok: false, why: 'That name is not allowed.'};
	const tk = taken(P, t, key); if (tk) return {ok: false, why: 'That name is taken (' + tk + ' has it).'};
	return {ok: true, name: t};
}
/* ---------- naming ---------- */
/* name it; an empty text gives the default back */
function set(P, key, text) {
	const X = record(P);
	if (!mayName(P, key)) return {ok: false, why: 'Only what is yours can be named: a system where your colony\'s port stands, its worlds and its port.'};
	if (!String(text || '').trim()) { const had = !!X.names[key]; delete X.names[key]; apply(P); return {ok: true, name: null, cleared: had} }
	const ck = check(P, text, key); if (!ck.ok) return ck;
	X.names[key] = ck.name; apply(P); return ck;
}
/* a name from the galaxy's name maker, allowed for key; seed: any number (the clock's) */
function random(P, key, seed) {
	for (let i = 0; i < NAMING.tries; i++) { const n = G.starName(G.hashStr('own:' + key + ':' + seed + ':' + i)); if (n.length <= NAMING.max && check(P, n, key).ok) return n }
	return null;
}
/* the name shown for a key now: the pilot's, or the default as the game shows it */
function shownOf(P, t) { return t.named || (t.kind == 'star' ? Se.label(starOf(t.key.split('|')[0])) : Se.show(t.gen)) }
/* ---------- showing ---------- */
/* every name in the record as [what the game writes, the name]: a star's generated name, a world's, a port's */
function phrases(P) {
	const X = record(P), out = [], ports = new Map((P.colonies || []).map(c => [c.id, c]));
	for (const k in X.names) { const v = X.names[k], i = k.lastIndexOf('|'), id = k.slice(0, i), what = k.slice(i + 1); if (typeof v != 'string' || !v || i < 0) continue;
		if (what == STAR) { const s = starOf(id); if (s) out.push([baseOf(s), v]) }
		else if (what == PORT) { const c = ports.get(id), ph = c ? portPhrase(c) : SEEN.get(id); if (ph) out.push([ph, v]) }
		else out.push([what, v]) }
	return out;
}
function apply(P) { if (P && Se.own) Se.own(phrases(P)); return true }
/* the game, arrived at a pilot's colony port: its generated name as the scene made it (an asteroid port is named for its field) */
function atPort(P, id, name) { if (name && SEEN.get(id) !== name) SEEN.set(id, name); return apply(P) }
const RiftNaming = {NAMING, norm, colonies, targets, mayName, taken, profane, check, set, random, shownOf, phrases, apply, atPort, portPhrase};
if (isNode) module.exports = RiftNaming; else root.RiftNaming = RiftNaming;
})(this);
