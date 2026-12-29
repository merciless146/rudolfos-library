/* ===== Rifthelm: sectors, and the names of unclaimed systems (the owner, 2026-12-25) =====
   "'Sectors' will be defined 100x100x100 parsec 3D regions of the galaxy based on a cubic grid over the galaxy map. This grid
   can be toggled on and off in the galaxy map for measurement purposes and each sector will be given taxonomically-based name.
   (i.e. Canis Sector, Felis Sector, Homo Sector, Pongo Sector, etc.) Star systems that are wild/unclaimed will be given a default
   name following the sector they are within, adding their defined x/y/z coordinates based on where they are within a 3D sector."
   - A sector is a cube 100 pc on a side, on a grid through the galaxy's centre: the cube with indices (i, j, k) runs from 100 i
     to 100 (i + 1) along x, and so for y and z. The galaxy (239 pc out, flatter in z) lies within 6 by 6 by 4 of them; each has
     a genus for its name (GENERA, in a fixed order, so a sector's name never changes).
   - An unclaimed system (in no power's space and on no front; not in the Rift, whose stars keep their own names) is called by
     its sector and its place in it: "Canis Sector 4512-0731-9980", the three numbers its x, y and z from the sector's low corner in
     hundredths of a parsec.
   - How the names are shown, and why this way: a star's generated name seeds its worlds' orbits, spins and rings, and keys every
     record in a save (surveys, landings, colonies), so the generated name stays what the game works with. The sector name is put
     on at the moment text is shown: reading a star's name tells this module of the star (galaxy.js onName), and show(text), which
     the HUD's, the map's and the messages' text all pass through, writes the sector name wherever the generated one stands
     (so "Vesh c" reads "Canis Sector 4512-0731-9980 c"). Nothing in a save changes.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const G = isNode ? require('./galaxy.js') : root.RiftGalaxy, F = isNode ? require('./factions.js') : root.RiftFactions;
const SECTOR = {size: 100, nx: 6, ny: 6, nz: 4, i0: -3, j0: -3, k0: -2, digits: 4};
/* genera of animals, well known ones first: 144, one for each of the galaxy's own cubes */
const GENERA = ('Canis Felis Homo Pongo Panthera Ursus Equus Bos Ovis Capra Sus Lepus Mus Rattus Vulpes Lynx Puma Acinonyx Gorilla Pan Macaca Papio Lemur Loxodonta Elephas Giraffa Hippopotamus Rhinoceros Camelus Lama ' +
	'Cervus Alces Rangifer Bison Antilope Gazella Oryx Okapia Tapirus Delphinus Orcinus Balaena Physeter Phoca Odobenus Lutra Meles Mustela Procyon Ailurus Hyaena Crocuta Castor Sciurus Erinaceus Talpa Pteropus Myotis Manis Bradypus ' +
	'Aquila Falco Buteo Strix Bubo Tyto Corvus Pica Passer Turdus Hirundo Columba Cygnus Anser Anas Ardea Ciconia Grus Larus Sterna Pelecanus Struthio Rhea Casuarius Apteryx Pavo Gallus Phasianus Psittacus Ara Picus Alcedo Aptenodytes Spheniscus Vultur Gyps ' +
	'Crocodylus Alligator Varanus Iguana Chamaeleo Gekko Python Boa Naja Vipera Crotalus Testudo Chelonia Rana Bufo Hyla Salamandra Triturus ' +
	'Salmo Esox Cyprinus Gadus Thunnus Xiphias Hippocampus Carcharodon Squalus Raja Acipenser Anguilla Octopus Sepia Loligo Nautilus Homarus Cancer Apis Bombus Vespa Formica Papilio Morpho Lucanus Scarabaeus Mantis Gryllus Libellula Aranea').split(' ');
const fl = v => Math.floor(v / SECTOR.size);
/* the sector a place is in: {i, j, k, name, lo (its low corner), at (the place within it, pc)} */
function sectorAt(p) {
	const i = fl(p[0]), j = fl(p[1]), k = fl(p[2]);
	return {i, j, k, name: nameOf(i, j, k), lo: [i * SECTOR.size, j * SECTOR.size, k * SECTOR.size], at: [p[0] - i * SECTOR.size, p[1] - j * SECTOR.size, p[2] - k * SECTOR.size]};
}
/* a sector's genus: the block's cubes take the genera in order from the galaxy's centre outwards (the best known names where the
   most stars and people are), ties by k, j, i; beyond the block the list goes round again by place */
const inBlock = (i, j, k) => i >= SECTOR.i0 && i < SECTOR.i0 + SECTOR.nx && j >= SECTOR.j0 && j < SECTOR.j0 + SECTOR.ny && k >= SECTOR.k0 && k < SECTOR.k0 + SECTOR.nz;
const ORDER = (() => { const S = SECTOR, L = []; for (let k = S.k0; k < S.k0 + S.nz; k++) for (let j = S.j0; j < S.j0 + S.ny; j++) for (let i = S.i0; i < S.i0 + S.nx; i++) L.push([i, j, k, (i + 0.5) ** 2 + (j + 0.5) ** 2 + (k + 0.5) ** 2]);
	L.sort((a, b) => a[3] - b[3] || a[2] - b[2] || a[1] - b[1] || a[0] - b[0]); const M = new Map(); L.forEach((c, n) => M.set(c[0] + ',' + c[1] + ',' + c[2], n)); return M })();
function nameOf(i, j, k) {
	const S = SECTOR, mod = (a, n) => ((a % n) + n) % n, n = inBlock(i, j, k) ? ORDER.get(i + ',' + j + ',' + k) : mod(i - S.i0, S.nx) + S.nx * mod(j - S.j0, S.ny) + S.nx * S.ny * mod(k - S.k0, S.nz);
	return GENERA[n % GENERA.length];
}
/* every sector of the block: [{i, j, k, name, lo}] */
function all() { const S = SECTOR, out = []; for (let k = S.k0; k < S.k0 + S.nz; k++) for (let j = S.j0; j < S.j0 + S.ny; j++) for (let i = S.i0; i < S.i0 + S.nx; i++) out.push({i, j, k, name: nameOf(i, j, k), lo: [i * S.size, j * S.size, k * S.size]}); return out }
const pad = v => String(Math.min(Math.pow(10, SECTOR.digits) - 1, Math.max(0, Math.floor(v * 100)))).padStart(SECTOR.digits, '0');
/* a place's name within its sector: "Canis Sector 4512-0731-9980" (the owner, 2026-12-25: "[Name] Sector [Designation]") */
/* the word, in the language the game is in (plan Part 3, item 5: the genus is the same in all of them) */
const word = () => { const I = !isNode && root.RiftI18n; return I && I.T ? I.T('Sector') : 'Sector' };
function placeName(p) { const s = sectorAt(p); return s.name + ' ' + word() + ' ' + s.at.map(pad).join('-') }
/* is a star unclaimed: in no power's space and on no front, and of the galaxy itself (not the Rift, not the Maw)? */
/* systems that somebody keeps in this game though no power claims them (the prologue's: Core Security's school): called by their own names */
const HELD = new Set();
function hold(stars) { HELD.clear(); for (const s of stars || []) if (s) { HELD.add(s.id); ALIAS.delete(base(s)) } }
function unclaimed(star) {
	if (!star || HELD.has(star.id) || star.rift || star.heart || String(star.id).startsWith('R:')) return false;
	const c = F.claimAt([star.x, star.y, star.z]); return !c.owner && !c.contested;
}
/* the name a star is shown by: its sector's for an unclaimed one, else its own */
const base = star => star.base || star.name;
function label(star) { return star && unclaimed(star) ? placeName([star.x, star.y, star.z]) : star ? base(star) : '' }
/* ---------- showing ---------- */
const ALIAS = new Map(); let busy = false, on = true;
/* told of a star whose name was read (galaxy.js onName): an unclaimed one's generated name is noted with its sector name.
   false: not now (the powers' claims are being worked out, which reads stars' names itself): ask again */
function know(star) {
	if (busy || !F.ready || !F.ready()) return false; busy = true;   /* (the powers not yet worked out: their working out reads names itself) */
	try { if (unclaimed(star)) { if (ALIAS.size > 40000) ALIAS.clear(); ALIAS.set(base(star), [star.x, star.y, star.z])   /* (its place: the name is made as it is shown, in the language of the moment) */ } } catch (e) { busy = false; return false }
	busy = false; return true;
}
/* a power's or a small faction's name begins with a name made as the stars' are, and a star of the same name may be noted: "the
   Othis Syndicate" stays that (first word: the names that begin with it) */
let PEOPLE = null;
function people(text, w, i) {
	if (!PEOPLE) { if (!F.ready || !F.ready() || busy) return false; const was = busy; busy = true; try { PEOPLE = new Map(); for (const m of F.majors().concat(F.minors())) { const n = m.name.replace(/^The /, ''), k = n.split(' ')[0]; PEOPLE.set(k, (PEOPLE.get(k) || []).concat(n)) } } finally { busy = was } }
	const L = PEOPLE.get(w); return !!L && L.some(n => text.startsWith(n, i));
}
/* text as it is shown: every noted generated name, standing as a word, written as its sector name */
function show(text) {
	if (typeof text != 'string' || text.length < 3 || (!OWN.size && (!on || !ALIAS.size))) return text;
	if (!OWN.size) return text.replace(/[A-Z][a-z]{2,}/g, (w, i) => { const p = ALIAS.get(w); return p && !people(text, w, i) ? placeName(p) : w });
	/* (plan Part 7) a pilot's own names come first: the longest of them that stands here ("Vesh b Lantern" before "Vesh b" before
	   "Vesh"), then the sector's */
	const re = /[A-Z][a-z]{2,}/g; let out = '', last = 0, m;
	while ((m = re.exec(text))) { const w = m[0], i = m.index, L = FIRST.get(w); let rep = null, len = w.length;
		if (L) for (const ph of L) if (text.startsWith(ph, i) && !/[\p{L}\p{N}]/u.test(text[i + ph.length] || '')) { rep = OWN.get(ph); len = ph.length; break }
		if (rep == null && on) { const p = ALIAS.get(w); if (p && !people(text, w, i)) rep = placeName(p) }
		if (rep != null) { out += text.slice(last, i) + rep; last = i + len; re.lastIndex = last } }
	return out + text.slice(last);
}
/* a pilot's own names (naming.js): [[what the game writes, the name]] */
const OWN = new Map(), FIRST = new Map();
function own(list) {
	OWN.clear(); FIRST.clear();
	for (const [ph, name] of list || []) { if (!ph || !name || !/^[A-Z][a-z]{2,}/.test(ph)) continue; OWN.set(ph, name); const w = ph.match(/^[A-Z][a-z]{2,}/)[0]; if (!FIRST.has(w)) FIRST.set(w, []); FIRST.get(w).push(ph) }
	for (const L of FIRST.values()) L.sort((a, b) => b.length - a.length);
}
const owns = w => FIRST.has(w);
const setOn = v => { on = !!v };
if (G && 'onName' in G) G.onName = know; else if (G) G.onName = know;
/* (plan Part 3, item 1) a page's text, as it is shown: every text node under el rewritten where a noted name stands in it. Only
   text: attributes (which the port screens use as keys) keep the generated names. Returns how many nodes changed */
function showIn(el) {
	if ((!OWN.size && (!on || !ALIAS.size)) || !el || typeof document == 'undefined') return 0;
	const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n = 0, node;
	while ((node = w.nextNode())) { const t = node.nodeValue, u = t && t.length > 2 ? show(t) : t; if (u !== t) { node.nodeValue = u; n++ } }
	return n;
}
const RiftSectors = {hold, own, owns, word, showIn, SECTOR, GENERA, sectorAt, nameOf, inBlock, all, placeName, unclaimed, label, base, know, show, setOn, ALIAS};
if (isNode) module.exports = RiftSectors; else root.RiftSectors = RiftSectors;
})(this);
