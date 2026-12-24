/* Rifthelm's paints, in Chromium (Playwright) (0.9.59; docs/plan-rifthelm-paint.md, Part 1): every paint's sheet
   (paints/<id>.js) decodes to 512 x 512; its plating and trim are solid and repeat without a seam (the column after
   each one's last is its first again, and the step across the seam no bigger than the steps within it); its insignia
   stands clear on its own transparency (none on the yards' paints); its engine art shines.
     node tests/rifthelm_paints_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8612), WWW = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const L = require(path.join(WWW, 'paintlist.js'));
const page = '<!doctype html><body><script src="paintlist.js"></script>' + L.paints.map(p => '<script src="paints/' + p.id + '.js"></script>').join('') + '</body>';
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u == '/') { r.writeHead(200, {'content-type': 'text/html'}); return r.end(page) }
	const f = path.join(WWW, u); if (!f.startsWith(WWW) || !fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, {'content-type': f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'}); fs.createReadStream(f).pipe(r) });
(async () => {
	await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
	const br = await chromium.launch(); const pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() == 'error' && !notice(m.text())) errs.push(m.text()) });
	await pg.goto('http://127.0.0.1:' + PORT + '/');
	const R = await pg.evaluate(async () => {
		const A = RiftPaintList.areas, out = {};
		for (const p of RiftPaintList.paints) {
			const im = new Image(); im.src = RiftPaintData[p.id]; await im.decode();
			const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
			const D = g.getImageData(0, 0, c.width, c.height).data, px = (x, y) => { const i = (y * c.width + x) * 4; return [D[i], D[i + 1], D[i + 2], D[i + 3]] };
			const box = k => A[k].map(v => Math.round(v * 512)), r = {w: im.width, h: im.height};
			for (const k of ['light', 'dark', 'trim']) { const [x, y, w, h] = box(k); let minA = 255, seam = 0, inner = 0, wrap = 0, n = 0;
				const d = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
				for (let j = 0; j < h; j += 3) { const a = px(x + w - 1, y + j), b = px(x, y + j); seam += d(a, b); inner += (d(px(x + w / 2 - 1 | 0, y + j), px(x + w / 2 | 0, y + j)) + d(px(x + w / 4 - 1 | 0, y + j), px(x + w / 4 | 0, y + j))) / 2; wrap += d(px(x + w, y + j), b); n++ }
				for (let j = 0; j < h; j += 7) for (let i = 0; i < w; i += 7) minA = Math.min(minA, px(x + i, y + j)[3]);
				r[k] = {minA, seam: seam / n, inner: inner / n, wrap: wrap / n} }
			{ const [x, y, w, h] = box('insignia'); r.corner = Math.max(px(x + 1, y + 1)[3], px(x + w - 2, y + h - 2)[3]); r.middle = px(x + (w >> 1), y + (h >> 1))[3]; let mx = 0; for (let j = 0; j < h; j += 4) for (let i = 0; i < w; i += 4) mx = Math.max(mx, px(x + i, y + j)[3]); r.most = mx }
			{ const [x, y, w, h] = box('engine'); let mx = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = px(x + i, y + j); mx = Math.max(mx, 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]) } r.engine = mx }
			out[p.id] = r }
		return out });
	const ids = L.paints.map(p => p.id), bad = f => ids.filter(id => !f(R[id], L.paints.find(p => p.id == id)));
	ok('1. every paint\'s sheet decodes, 512 x 512', bad(r => r && r.w == 512 && r.h == 512).length == 0, bad(r => r && r.w == 512 && r.h == 512));
	ok('2. its plating and trim are solid', bad(r => ['light', 'dark', 'trim'].every(k => r[k].minA == 255)).length == 0, bad(r => ['light', 'dark', 'trim'].every(k => r[k].minA == 255)));
	const seamOk = r => ['light', 'dark', 'trim'].every(k => r[k].seam <= Math.max(18, r[k].inner * 1.6));
	ok('3. they repeat without a seam (the step from a plate\'s last column to its first no bigger than the steps within it)', bad(seamOk).length == 0, bad(seamOk).map(id => [id, R[id].light, R[id].dark, R[id].trim]));
	ok('4. their margins carry on the plating (the column past each one\'s last is its first again)', bad(r => ['light', 'dark', 'trim'].every(k => r[k].wrap < 12)).length == 0, bad(r => ['light', 'dark', 'trim'].every(k => r[k].wrap < 12)));
	ok('5. a faction\'s or a pirate\'s insignia stands clear on its own transparency (clear corners, solid middle); the yards\' have none', bad((r, p) => p.kind == 'yard' ? r.most == 0 : r.corner == 0 && r.middle == 255).length == 0, bad((r, p) => p.kind == 'yard' ? r.most == 0 : r.corner == 0 && r.middle == 255));
	ok('6. its engine art shines', bad(r => r.engine > 170).length == 0, bad(r => r.engine > 170).map(id => [id, R[id].engine]));
	ok('7. no errors', errs.length == 0, errs);
	await br.close(); srv.close();
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})().catch(e => { console.log('FAIL the test ran - ' + (e.stack || e)); srv.close(); process.exit(1) });
