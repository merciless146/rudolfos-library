/* ===== Rifthelm: the world maps, read (docs/plan-rifthelm-ultra-worlds.md, Part 3; docs/rifthelm-worldmaps.md).
   3,072 height maps of whole worlds, a file each (about 18 KB) and one list of what they are like (list.json), in a package
   of their own that comes with the game (rudolf-rifthelm-maps), so that the game's updates do not send them again. Rudolf OS
   serves each package's files at /pkg/NAME/www/: they are read from there, or from maps/ beside the page where one is.
   - Nothing is read until it is asked for: not the list when the game opens, and never a map but the one asked for.
   - list(): what every map is like, for choosing one (Part 4). load(id): one map's heights, a byte each, row by row from
     the north, 0 the lowest and 255 the highest.
   - Neither ever fails with an error: a map that cannot be read, or a computer that has no maps, gives null, and
     the world is drawn as it is without maps. One that failed twice is not asked for again.
   - The last KEEP maps read are kept (half a megabyte each), so that going back to a world does not read it again.
   Read with fetch and not as a picture by its address: the game's page has no origin of its own (the desktop's sandboxed
   frame), and such a picture's points could not be read. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const PLACES = ['../../rudolf-rifthelm-maps/www/', 'maps/'], W = 1024, H = 512, KEEP = 6;
const SETS = ['earthlike', 'living', 'traces', 'habitable'], FORMS = ['continents', 'islands'], LOCKED = [null, 'basin', 'highland'];
/* the list's fields, in the order tools/worldmaps.py (`ship`) writes them; then the nine levels */
const FIELDS = ['form', 'locked', 'volcanic', 'craters', 'rough', 'high', 'lands', 'largest', 'shore'];

/* whether the game draws worlds from the maps yet. Until it does (Part 5), Settings does not tell a player without them to
   get them: they would change nothing */
const USED = false;

const idOf = (set, n) => set + '-' + String(n).padStart(4, '0');
const fileOf = id => { const m = /^([a-z]+)-(\d{4})$/.exec(id); return m && SETS.includes(m[1]) ? m[1] + '/' + m[2] + '.webp' : null };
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
/* the list, from the first place that has one this knows; the maps are read from the same place */
let LIST = null, from = null;
const list = () => LIST || (LIST = (async () => { for (const d of PLACES) { const L = await get(d + 'list.json').then(r => r && r.json()).then(unpack).catch(() => null); if (L) { from = d; return L } } return null })());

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
	p = list().then(L => L && get(from + f)).then(r => r && r.blob()).then(b => b && decode(b)).then(px => px ? {id, w: W, h: H, px} : null).catch(() => null);
	kept.set(id, p);
	p.then(m => {
		if (!m) { failed.add(id); return }   /* (a failure is a few bytes: it stays, and pushes no map out) */
		let n = 0; for (const k of [...kept.keys()].reverse()) if (!failed.has(k) && ++n > KEEP) kept.delete(k);
	});
	return p;
}

/* ---------- the words (the nine languages): said in Settings under Ultra when there are no maps ---------- */
const CODES = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'];
const NONE = 'The world maps are not installed, so worlds are drawn without them. Get “Rifthelm: world maps” in the App Store, under Rudolf OS Library.';
const WORDS = {[NONE]: Object.fromEntries([
	'Los mapas de mundos no están instalados, así que los mundos se dibujan sin ellos. Consigue «Rifthelm: world maps» en la App Store, en Rudolf OS Library.',
	'Os mapas dos mundos não estão instalados, por isso os mundos são desenhados sem eles. Obtenha “Rifthelm: world maps” na App Store, em Rudolf OS Library.',
	'Les cartes des mondes ne sont pas installées : les mondes sont dessinés sans elles. Installez « Rifthelm: world maps » depuis l’App Store, sous Rudolf OS Library.',
	'Die Weltkarten sind nicht installiert, daher werden die Welten ohne sie gezeichnet. „Rifthelm: world maps“ gibt es im App Store unter Rudolf OS Library.',
	'Карты миров не установлены, поэтому миры рисуются без них. Установите «Rifthelm: world maps» в App Store, раздел Rudolf OS Library.',
	'未安装世界地图，因此星球在绘制时不使用地图。请在 App Store 的 Rudolf OS Library 中获取“Rifthelm: world maps”。',
	'惑星の地図がインストールされていないため、惑星は地図なしで描かれます。App Store の Rudolf OS Library で「Rifthelm: world maps」を入手してください。',
	'행성 지도가 설치되어 있지 않아 행성을 지도 없이 그립니다. App Store의 Rudolf OS Library에서 ‘Rifthelm: world maps’를 받으세요.'].map((t, i) => [CODES[i], t]))};
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);

const RiftMaps = {USED, NONE, WORDS, PLACES, W, H, KEEP, SETS, FIELDS, FORMS, LOCKED, idOf, fileOf, unpack, list, load, held: () => [...kept.keys()].filter(k => !failed.has(k))};
if (typeof module != 'undefined') module.exports = RiftMaps; else root.RiftMaps = RiftMaps;
})(typeof window != 'undefined' ? window : globalThis);
