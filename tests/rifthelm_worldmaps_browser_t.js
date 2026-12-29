/* Rifthelm's world maps read by the game's page as Rudolf OS opens it (docs/plan-rifthelm-ultra-worlds.md, Part 3): the game
   and its maps as the two packages they are, served as rudolfd serves /pkg/ (its type, open to a page without an origin), in the desktop's
   sandboxed frame. None is read at the start; the one asked for comes out as the tool made it.  node tests/... [PORT] */
'use strict';
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const TOP = path.join(__dirname, '..'), APP = path.join(TOP, 'apps/rudolf-rifthelm'), MAPS = path.join(TOP, 'apps/rudolf-rifthelm-maps/www'), PORT = +process.argv[2] || 8651;
let n = 0, bad = 0; const ok = (what, c, x) => { n++; if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + what + (c ? '' : ' - ' + JSON.stringify(x === undefined ? null : x).slice(0, 900))) };
const T = {html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', webp: 'image/webp'}, asked = [];
const DESK = `<!doctype html><body style="margin:0"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},m.op=='hello'?{dark:true,reduceFlash:false,maxSave:6*1048576}:m.op=='load'?{data:null}:{}),'*')});
document.getElementById('f').src=location.hash.slice(1)+'/www/index.html?debug&quality=ultra'</script>`;
/* `have`: whether the maps' package is installed */
let have = true;
const srv = http.createServer((q, r) => {
	const u = decodeURIComponent(q.url.split('?')[0]), m = /^\/pkg\/(rudolf-rifthelm|rudolf-rifthelm-maps)\/www\/(.+)$/.exec(u), maps = m && m[1] == 'rudolf-rifthelm-maps';
	if (u == '/desk.html') { r.writeHead(200, {'Content-Type': T.html}); return r.end(DESK) }
	if (maps || m && /^maps\//.test(m[2])) asked.push((maps ? '' : 'beside:') + m[2]);
	const f = !m || u.includes('..') ? null : m[2] == 'gamekit.js' ? path.join(TOP, 'lib/gamekit/gamekit.js') : maps ? have ? path.join(MAPS, m[2]) : null : path.join(APP, 'www', m[2]);
	if (!f || !fs.existsSync(f)) { r.writeHead(404, {'Access-Control-Allow-Origin': '*'}); return r.end('not found') }
	const e = path.extname(f).slice(1); r.writeHead(200, Object.assign({'Content-Type': T[e] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache'}, e == 'html' ? {'Content-Security-Policy': 'sandbox allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock', 'X-Content-Type-Options': 'nosniff'} : {}));
	fs.createReadStream(f).pipe(r);
});
(async () => {
	await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errs = [];
	const open = async () => {
		const pg = await (await br.newContext({viewport: {width: 1100, height: 700}})).newPage(); pg.on('pageerror', e => errs.push(String(e)));
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html#/pkg/rudolf-rifthelm`);
		for (let i = 0; i < 400; i++) { const f = pg.frames().find(x => x.url().includes('/www/index.html')); if (f && await f.evaluate(() => !!document.querySelector('#ovBody button[data-i]') && !!window.RiftMaps).catch(() => false)) return {pg, f}; await new Promise(r => setTimeout(r, 100)) }
		throw new Error('the game did not open');
	};
	const {pg, f} = await open();
	ok('1. the game opens with no origin of its own, and reads neither a map nor their list', await f.evaluate(() => origin == 'null') && !asked.length, asked);
	const l = await f.evaluate(async () => { const L = await RiftMaps.list(); return L && RiftMaps.SETS.map(s => L[s].length) });
	ok('2. the list comes when it is asked for, and no map with it', String(l) == '1024,512,512,1024' && asked.join() == 'list.json', [l, asked]);
	asked.length = 0;
	/* maps of every set, the first and the last, and one of each made for a locked world: the heights against the list's own measures */
	const ids = ['earthlike-0000', 'earthlike-1023', 'living-0000', 'living-0511', 'traces-0003', 'habitable-0007', 'habitable-1023'];
	const got = await f.evaluate(async ids => {
		const L = await RiftMaps.list(), out = [];
		for (const id of ids) {
			const t0 = performance.now(), m = await RiftMaps.load(id), ms = performance.now() - t0, e = L[id.split('-')[0]][+id.slice(-4)];
			if (!m) { out.push({id, none: true}); continue }
			let tot = 0, high = 0, lo = 255, hi = 0, seam = 0, near = 0; const cum = new Float64Array(256);
			for (let y = 0; y < m.h; y++) {
				const c = Math.cos((0.5 - (y + 0.5) / m.h) * Math.PI); seam += Math.abs(m.px[y * m.w] - m.px[y * m.w + m.w - 1]);
				for (let x = 0; x < m.w; x++) { const v = m.px[y * m.w + x]; tot += c; cum[v] += c; if (v > e.shore) high += c; if (x) near += Math.abs(v - m.px[y * m.w + x - 1]); if (v < lo) lo = v; if (v > hi) hi = v }
			}
			const lv = []; let s = 0, k = 1; for (let v = 0; v < 256 && k < 10; v++) { s += cum[v]; while (k < 10 && s / tot >= k / 10 - 1e-12) { lv.push(v); k++ } }
			out.push({id, w: m.w, h: m.h, n: m.px.length, high: Math.abs(high / tot - e.high), lv: Math.max(...lv.map((v, i) => Math.abs(v - e.levels[i]))), lo, hi, seam: seam / m.h, near: near / m.h / (m.w - 1), ms: Math.round(ms)});
		}
		return out;
	}, ids);
	console.log('  ' + JSON.stringify(got.map(g => [g.id, g.ms + ' ms', +(g.high || 0).toFixed(4), g.lv])));
	ok('3. each map comes as 1024 by 512 heights that use nearly all of 0 to 255', got.every(g => !g.none && g.w == 1024 && g.h == 512 && g.n == 524288 && g.lo <= 12 && g.hi >= 243), got);
	ok('4. and they are the heights the tool measured: the share of high ground and the nine levels are the list\'s', got.every(g => g.high <= 0.03 && g.lv <= 4), got);
	ok('5. east joins west in what the game reads: that step is no greater than others, but for what WebP loses', got.every(g => g.seam <= g.near * 3 + 2), got.map(g => [g.seam, g.near]));
	ok('6. only the maps asked for were read, each once', asked.join() == ids.map(i => i.replace('-', '/') + '.webp').join(), asked);
	/* Settings, under Ultra: the line about missing maps, said only once worlds are drawn from them (USED) and only where there are none */
	const line = (f, used, q) => f.evaluate(async ([used, q]) => { RiftMaps.USED = used; const el = document.createElement('div'), S = RiftSettings.DEFAULTS(); S.graphics.quality = q; document.body.appendChild(el); RiftSettings.open(el, S, {defaults: {}, apply() { }, close() { }, langs: [], osLang: () => null, nav: 'en'}); await RiftMaps.list(); await new Promise(r => setTimeout(r, 60)); const n = el.querySelector('#stMaps'), r = n ? n.hidden ? 'hidden' : n.textContent : 'none'; el.remove(); return r }, [used, q]);
	const l1 = [await line(f, false, 'ultra'), await line(f, true, 'ultra'), await line(f, true, 'high')];
	ok('7. with the maps there, Settings says nothing of them', l1.join() == 'hidden,hidden,none', l1);
	await pg.close(); have = false; asked.length = 0;
	const w = await open(), used = await w.f.evaluate(() => RiftMaps.USED);
	const l2 = [await line(w.f, false, 'ultra'), asked.length, await line(w.f, true, 'ultra'), await line(w.f, true, 'high')];
	ok('8. without the maps\' package the game opens as ever and gets nothing; the line is said under Ultra once worlds are drawn from the maps, and not before', await w.f.evaluate(async () => await RiftMaps.list() === null && await RiftMaps.load('living-0001') === null) && !used && l2[0] == 'hidden' && /Rifthelm: world maps/.test(l2[2]) && l2[3] == 'none', [used, l2, asked]);
	ok('9. and it looked in both places, once each, for the list alone', asked.join() == 'list.json,beside:maps/list.json', asked);
	ok('10. no error in the page', !errs.length, errs);
	await br.close(); srv.close();
	console.log((n - bad) + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); process.exit(1) });
