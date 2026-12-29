/* Rifthelm's world maps, a package of their own that comes with the game (docs/plan-rifthelm-ultra-worlds.md, Part 3), in node: every map is there and is
   what the list says, the list is one the game can choose from, and worldmaps.js reads only the map it is asked for. (That each
   file is the tool's, byte for byte: tests/worldmaps_t.py. That a browser reads them: rifthelm_worldmaps_browser_t.js.) */
'use strict';
const fs = require('fs'), path = require('path');
const TOP = path.join(__dirname, '..'), APP = path.join(TOP, 'apps/rudolf-rifthelm'), MAPS = path.join(TOP, 'apps/rudolf-rifthelm-maps/www'), M = require(path.join(APP, 'www/worldmaps.js'));
let n = 0, bad = 0; const ok = (what, c, x) => { n++; if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + what + (c ? '' : ' - ' + JSON.stringify(x === undefined ? null : x).slice(0, 600))) };
const raw = JSON.parse(fs.readFileSync(path.join(MAPS, 'list.json'), 'utf8')), L = M.unpack(raw), all = L ? M.SETS.flatMap(s => L[s]) : [];
(async () => {
	ok('1. the list holds the four sets, 1,024 / 512 / 512 / 1,024 maps', L && M.SETS.map(s => L[s].length).join() == '1024,512,512,1024', L && M.SETS.map(s => L[s].length));
	const wrong = [], sizes = [];
	for (const m of all) {
		let b; try { b = fs.readFileSync(path.join(MAPS, M.fileOf(m.id))) } catch (e) { wrong.push(m.id + ' missing'); continue }
		/* a lossy WebP: RIFF, its length, WEBP, VP8, and in the frame's first bytes its width and height */
		const v = b.indexOf('VP8 ', 12, 'latin1'), w = b.readUInt16LE(v + 14) & 0x3fff, h = b.readUInt16LE(v + 16) & 0x3fff;
		if (b.toString('latin1', 0, 4) != 'RIFF' || b.toString('latin1', 8, 12) != 'WEBP' || v < 0 || w != 1024 || h != 512 || b.readUInt32LE(4) + 8 != b.length) wrong.push(m.id);
		sizes.push(b.length);
	}
	ok('2. each has its file, a whole WebP picture of 1024 by 512', !wrong.length && sizes.length == 3072, wrong);
	const mb = sizes.reduce((a, b) => a + b, 0) / 1e6;
	ok(`3. together about 56 MB (${mb.toFixed(1)} MB), none over 45 KB (${(Math.max(...sizes) / 1000).toFixed(1)} KB)`, mb > 45 && mb < 70 && Math.max(...sizes) < 45000);
	const files = fs.readdirSync(MAPS, {recursive: true}).map(String).filter(f => /\./.test(f)).length;
	ok('4. and nothing else lies among them', files == 3073, files);
	ok('5. every map\'s tags are in their ranges, its nine levels rising', all.every(m => ['continents', 'islands'].includes(m.form) && [null, 'basin', 'highland'].includes(m.locked) && ['volcanic', 'rough', 'high', 'largest'].every(k => m[k] >= 0 && m[k] <= 1) && m.craters >= 0 && m.lands >= 1 && m.shore > 0 && m.shore < 255 && m.levels.length == 9 && m.levels.every((v, i) => v >= 0 && v <= 255 && (!i || v >= m.levels[i - 1]))), all.find(m => m.levels.length != 9));
	ok('6. a quarter of each set is made for a tidally locked world, every fourth map', M.SETS.every(s => L[s].every((m, i) => !!m.locked == (i % 4 == 3))));
	ok('7. each set has continents and islands, volcanic and quiet, and high ground from little to much', M.SETS.every(s => new Set(L[s].map(m => m.form)).size == 2 && L[s].some(m => m.volcanic >= 0.5) && L[s].some(m => !m.volcanic) && Math.min(...L[s].map(m => m.high)) < 0.25 && Math.max(...L[s].map(m => m.high)) > 0.4), M.SETS.map(s => [Math.min(...L[s].map(m => m.high)), Math.max(...L[s].map(m => m.high))]));
	ok('8. a list of another form is refused, not misread', [null, {}, {...raw, format: 2}, {...raw, width: 2048}, {...raw, fields: raw.fields.slice(1)}, {...raw, sets: {earthlike: []}}].every(d => M.unpack(d) === null));
	ok('9. a map\'s file comes only from a name of a set', M.fileOf('living-0007') == 'living/0007.webp' && ['living-7', '../x-0001', 'moon-0001', 'living-0001/../..', ''].every(x => M.fileOf(x) === null));

	/* what is asked for of the game's files: a stand-in for fetch, and for the browser's picture */
	const P = M.PLACES[0]; let asked = [], down = new Set(), flaky = new Set(), pics = 0;
	globalThis.fetch = async u => { asked.push(u); if (flaky.delete(u) || down.has(u)) throw new Error('no'); if (/list/.test(u)) return {ok: true, json: async () => raw}; return u.startsWith(P) && fs.existsSync(path.join(MAPS, u.slice(P.length))) ? {ok: true, blob: async () => ({u})} : {ok: false, status: 404} };
	globalThis.createImageBitmap = async () => ({width: 1024, height: 512, close() { pics-- }}); 
	globalThis.document = {createElement: () => ({getContext: () => ({drawImage() { pics++ }, getImageData: () => ({data: new Uint8ClampedArray(1024 * 512 * 4).fill(77)})})})};
	const [l1, l2] = await Promise.all([M.list(), M.list()]);
	ok('10. the list is read once, however often it is asked for, and no map with it', l1 === l2 && l1.living.length == 512 && asked.join() == P + 'list.json', asked);
	asked = []; const [a, b] = await Promise.all([M.load('living-0007'), M.load('living-0007')]);
	ok('11. a map asked for twice at once is read once, and only it', a === b && a.id == 'living-0007' && a.px.length == 1024 * 512 && a.px[5] == 77 && asked.join() == P + 'living/0007.webp' && pics == 0, asked);
	for (let i = 0; i < M.KEEP; i++) { await M.load('traces-000' + i); if (i == 2) await M.load('living-0007') }
	asked = []; await M.load('living-0007'); await M.load('traces-0000');
	ok('12. the last six are kept, the one used longest ago let go first', asked.join() == P + 'traces/0000.webp' && M.held().length == M.KEEP, [asked, M.held()]);
	asked = []; flaky.add(P + 'habitable/0001.webp');
	ok('13. a map that could not be read the first time is tried once more', (await M.load('habitable-0001')) && asked.length == 2, asked);
	asked = []; down.add(P + 'habitable/0002.webp'); const h0 = M.held().join(); const no = [await M.load('habitable-0002'), await M.load('habitable-0002'), await M.load('nowhere-0001')];
	ok('14. one that cannot be read gives null, is not asked for again and pushes no other out', no.every(x => x === null) && asked.length == 2 && M.held().join() == h0, [asked, M.held()]);

	const html = fs.readFileSync(path.join(APP, 'www/index.html'), 'utf8'), info = p => Object.fromEntries(fs.readFileSync(path.join(TOP, 'apps', p, 'PKGINFO'), 'utf8').split('\n').filter(l => /=/.test(l)).map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
	const g = info('rudolf-rifthelm'), a1 = info('rudolf-rifthelm-maps');
	ok('15. the two packages name each other, as rpk asks before it brings one along: the game with the maps, the maps, an add-on, for the game', g.with == 'rudolf-rifthelm-maps' && a1.for == 'rudolf-rifthelm' && a1.kind == 'addon' && a1.name == g.with && M.PLACES[0] == '../../' + a1.name + '/www/', [g.with, a1.for, a1.kind]);
	ok('16. no map is in the game\'s own package, and the page has the reader before the drawing', !fs.existsSync(path.join(APP, 'maps')) && !fs.existsSync(path.join(APP, 'www/maps')) && html.indexOf('"worldmaps.js"') > 0 && html.indexOf('"worldmaps.js"') < html.indexOf('"render.js"'));
	const I = require(path.join(APP, 'www/i18n.js'));
	ok('17. what Settings says when there are none names the package by its title, in all nine languages', M.NONE.includes(a1.title) && I.LANGS.slice(1).every(l => (M.WORDS[M.NONE][l[0]] || '').includes(a1.title)), a1.title);
	/* the second place, and none: the reader started anew */
	const again = async has => { delete require.cache[require.resolve(path.join(APP, 'www/worldmaps.js'))]; const N = require(path.join(APP, 'www/worldmaps.js')); asked = []; globalThis.fetch = async u => { asked.push(u); return has && u.startsWith('maps/') ? {ok: true, json: async () => raw, blob: async () => ({u})} : {ok: false, status: 404} }; return [await N.list(), await N.load('living-0001')] };
	const beside = await again(true), a2 = asked.join(), none = await again(false);
	ok('18. without that package the maps beside the page are read, where there are any; with neither there is nothing, and no map is asked for', beside[0] && beside[1] && a2 == [P + 'list.json', 'maps/list.json', 'maps/living/0001.webp'].join() && none[0] === null && none[1] === null && asked.join() == P + 'list.json,maps/list.json', [a2, asked]);
	console.log((n - bad) + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); process.exit(1) });
