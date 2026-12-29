/* ===== Rifthelm: artifacts, the finds of the ruins (L4.3; docs/plan-rifthelm-sites.md) =====
   A ruin's vault always holds a find, and one structure in six does. A find is an item, not tonnes: kept with the
   ship's records as blueprints are (P.artifacts, at most 64), named from its site by the game's name generator ("the
   Htevak tablet"), the same in every save.
   - Star chart (35 in 95): read where it's found, it marks the one to three nearest ruins within 30 pc you haven't
     surveyed (their sites found: navigation targets once you're there, on the map's card).
   - Inscription (30): sells to cartographers with your data (3,000-9,000 SU), or is returned to the power whose
     space holds its ruin (at one of its ports' artifact brokers) for standing with it (+20).
   - Device (20): an artifact broker studies it (the artificer's next fee 25% less), or recycles it into 2 t of
     Artefacts and 1 t of Electronics.
   - Relic of note (10): the broker buys it (15,000-40,000 SU).
   Twice as much in the Rift.
   - (L4.5) A Precursor site's star chart marks Precursor sites (and names the nearest anchorage) within 40 pc.
   - (L4.5) Lodestone: every Precursor vault holds one, besides its find; a Precursor navigation key for the Core's
     story (plan-rifthelm-core.md). The broker buys one for 4,000 SU.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy');

const ART = {max: 64, structure: 1 / 6, croft: 1 / 3, kinds: {chart: 35, inscription: 30, device: 20, relic: 10},
	inscription: [3000, 9000], relic: [15000, 40000], rift: 2, chart: {r: 30, n: [1, 3], pre: 40}, returned: 20, study: 0.25, recycle: {Artefacts: 2, Electronics: 1},
	lodestone: 4000};
const NOUN = {chart: ['star chart', 'sky disc', 'route stone'], inscription: ['tablet', 'inscription', 'stele', 'codex'], device: ['device', 'mechanism', 'engine'], relic: ['relic', 'idol', 'crown', 'reliquary'], lodestone: ['lodestone', 'keystone', 'bearing stone']};
const KIND_NAME = {chart: 'Star chart', inscription: 'Inscription', device: 'Device', relic: 'Relic of note', lodestone: 'Lodestone'};

/* the find at a place in a site (slot: 'v' the vault, a structure's number, or 'u' and a number, the undercroft beside that
   structure: L4.4, one in three): null if none there */
function findAt(site, slot) {
	const r = G.rng(G.hashStr('find:' + site.id + ':' + slot + ':' + (site.seed >>> 0)));
	if (slot != 'v' && r() >= (/^u/.test(slot) ? ART.croft : ART.structure)) return null;
	const tot = Object.values(ART.kinds).reduce((a, b) => a + b, 0); let x = r() * tot, k = 'chart';
	for (const [kk, w] of Object.entries(ART.kinds)) if ((x -= w) < 0) { k = kk; break }
	const span = ([a, b]) => Math.round((a + (b - a) * r()) / 100) * 100, rift = site.rift ? ART.rift : 1;
	return {k, v: k == 'inscription' ? span(ART.inscription) * rift : k == 'relic' ? span(ART.relic) * rift : 0};
}
/* its name, from the site and slot ("the Htevak tablet") */
function nameOf(a) {
	const h = G.hashStr('art:' + a.s + ':' + a.n), nouns = NOUN[a.k] || ['find'];
	return 'the ' + G.starName(h) + ' ' + nouns[(h >>> 8) % nouns.length];
}
/* an artifact for the record: {k: kind, s: star id|site id, n: slot, w: world, h: the holder of its space then, v: worth
   (SU; inscriptions and relics), r: from the Rift} */
function make(starId, site, slot, holder) {
	const f = findAt(site, slot); if (!f) return null;
	return Object.assign({k: f.k, s: starId + '|' + site.id, n: String(slot), w: site.world || '', h: holder || null, v: f.v, r: site.rift ? 1 : 0}, site.kind == 'precursor' ? {p: 1} : {});
}
/* (L4.5) a Precursor vault's lodestone (slot 'L'): null at any other site */
function lodestone(starId, site) {
	if (site.kind != 'precursor') return null;
	return {k: 'lodestone', s: starId + '|' + site.id, n: 'L', w: site.world || '', h: null, v: ART.lodestone, r: 1, p: 1};
}
/* into the record (at most 64; one find of a place once) */
function add(P, a) {
	P.artifacts = P.artifacts || [];
	if (P.artifacts.some(x => x.s == a.s && x.n == a.n)) return false;
	if (P.artifacts.length >= ART.max) return false;
	P.artifacts.push(a); return true;
}
/* a star chart read: the 1-3 nearest ruins within 30 pc not yet surveyed (by `surveyed(starId, planet)`), from a
   place; returns [{star, planet}] */
function chartMarks(a, at, ruinsNear, surveyed) {
	const r = G.rng(G.hashStr('chart:' + a.s + ':' + a.n)), n = ART.chart.n[0] + Math.floor(r() * (ART.chart.n[1] - ART.chart.n[0] + 1));
	/* (L4.5) a Precursor chart: their own sites, within 40 pc */
	/* (L4.5) outward a step at a time, stopping once there are enough: the Rift's stars crowd too close to search 30 pc
	   of them at once (over a million within 40 pc) */
	const max = a.p ? ART.chart.pre : ART.chart.r, pick = list => list.filter(x => x.d > 0.01 && (!a.p || x.planet.precursor) && !surveyed(x.star.id, x.planet.name));
	let got = [];
	for (let R = 2; ; R = Math.min(max, R * 2)) { got = pick(ruinsNear(at, R)); if (got.length >= n || R >= max) break }
	return got.slice(0, n);
}
/* a device recycled: what it gives (t) */
const recycled = () => Object.assign({}, ART.recycle);

const RiftArtifacts = {ART, KIND_NAME, findAt, nameOf, make, lodestone, add, chartMarks, recycled};
if (isNode) module.exports = RiftArtifacts; else root.RiftArtifacts = RiftArtifacts;
})(typeof window != 'undefined' ? window : globalThis);
