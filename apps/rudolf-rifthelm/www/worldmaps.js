/* ===== Rifthelm: the world maps, read (docs/plan-rifthelm-ultra-worlds.md, Part 3; docs/rifthelm-worldmaps.md).
   The game carries 3,072 height maps of whole worlds in maps/, a file each (about 18 KB) and one list of what they are
   like (maps/list.json). In the repository they stand beside www (apps/rudolf-rifthelm/maps); tools/publish.sh puts them
   into the package's www/maps.
   - Nothing is read until it is asked for: not the list when the game opens, and never a map but the one asked for.
   - list(): what every map is like, for choosing one (Part 4). load(id): one map's heights, a byte each, row by row from
     the north, 0 the lowest and 255 the highest.
   - Neither ever fails with an error: a map that cannot be read, or a page that has no maps beside it, gives null, and
     the world is drawn as it is without maps. One that failed twice is not asked for again.
   - The last KEEP maps read are kept (half a megabyte each), so that going back to a world does not read it again.
   Read with fetch and not as a picture by its address: the game's page has no origin of its own (the desktop's sandboxed
   frame), and such a picture's points could not be read. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const DIR = 'maps/', W = 1024, H = 512, KEEP = 6;
const SETS = ['earthlike', 'living', 'traces', 'habitable'], FORMS = ['continents', 'islands'], LOCKED = [null, 'basin', 'highland'];
/* the list's fields, in the order tools/worldmaps.py (`ship`) writes them; then the nine levels */
const FIELDS = ['form', 'locked', 'volcanic', 'craters', 'rough', 'high', 'lands', 'largest', 'shore'];

const idOf = (set, n) => set + '-' + String(n).padStart(4, '0');
const fileOf = id => { const m = /^([a-z]+)-(\d{4})$/.exec(id); return m && SETS.includes(m[1]) ? DIR + m[1] + '/' + m[2] + '.webp' : null };
/* the list as it is stored, made into {earthlike: [{id, set, n, form, locked, volcanic, ... levels}], ...}; null if it is
   not a list this knows */
function unpack(d) {
	if (!d || d.format !== 1 || d.width !== W || d.height !== H || !d.sets || !Array.isArray(d.fields) || d.fields.join() !== FIELDS.concat('levels').join()) return null;
	const out = {};
	for (const s of SETS) {
		if (!Array.isArray(d.sets[s])) return null;
		out[s] = d.sets[s].map((a, n) => { const o = {id: idOf(s, n), set: s, n}; FIELDS.forEach((k, i) => { o[k] = a[i] }); o.form = FORMS[o.form]; o.locked = LOCKED[o.locked]; o.levels = a.slice(FIELDS.length); return o });
	}
	return out;
}

const get = async url => { for (let i = 0; i < 2; i++) { try { const r = await fetch(url); if (r.ok) return r; if (r.status == 404) return null } catch (e) { } } return null };
let LIST = null;
const list = () => LIST || (LIST = get(DIR + 'list.json').then(r => r && r.json()).then(unpack).catch(() => null));

/* a WebP's bytes to its heights: decoded by the browser, one of its three equal colours taken */
async function decode(blob) {
	let im, url = null;
	if (typeof createImageBitmap == 'function') im = await createImageBitmap(blob, {colorSpaceConversion: 'none', premultiplyAlpha: 'none'}).catch(() => null);
	try {
		if (!im) { url = URL.createObjectURL(blob); im = new Image(); im.src = url; await im.decode() }
		if (im.width != W || im.height != H) return null;
		const c = document.createElement('canvas'); c.width = W; c.height = H;
		const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0);
		const d = x.getImageData(0, 0, W, H).data, px = new Uint8Array(W * H);
		for (let i = 0, k = 0; i < px.length; i++, k += 4) px[i] = d[k];
		c.width = c.height = 0;
		return px;
	} finally { if (im && im.close) im.close(); if (url) URL.revokeObjectURL(url) }
}
const failed = new Set(), kept = new Map();   /* id -> the promise of its map, the one asked for longest ago first */
function load(id) {
	let p = kept.get(id);
	if (p) { kept.delete(id); kept.set(id, p); return p }
	const f = fileOf(id);
	if (!f) return Promise.resolve(null);
	p = get(f).then(r => r && r.blob()).then(b => b && decode(b)).then(px => px ? {id, w: W, h: H, px} : null).catch(() => null);
	kept.set(id, p);
	p.then(m => {
		if (!m) { failed.add(id); return }   /* (a failure is a few bytes: it stays, and pushes no map out) */
		let n = 0; for (const k of [...kept.keys()].reverse()) if (!failed.has(k) && ++n > KEEP) kept.delete(k);
	});
	return p;
}

const RiftMaps = {DIR, W, H, KEEP, SETS, FIELDS, FORMS, LOCKED, idOf, fileOf, unpack, list, load, held: () => [...kept.keys()].filter(k => !failed.has(k))};
if (typeof module != 'undefined') module.exports = RiftMaps; else root.RiftMaps = RiftMaps;
})(typeof window != 'undefined' ? window : globalThis);
