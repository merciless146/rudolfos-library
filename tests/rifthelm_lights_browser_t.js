/* Rifthelm's city lights in Chromium (Playwright) (0.9.2): the home system's habitable worlds are lit; over a world's
   night side its cities show, sparse with few people and plentiful with billions; over its day side none; in low-power mode a glow alone (0.9.12); no errors.
     node tests/rifthelm_lights_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8718), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erlights-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* the desktop's side, one account per page: saves kept, and each record's writes counted */
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.WRITES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){WRITES[m.game]=(WRITES[m.game]||0)+1;SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [];
async function open(ctx, q) {
	const pg = await ctx.newPage();
	pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries, arg) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) }
	return fr();
}




(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	/* (pixels counted in the browser itself: the GitHub runner has no Python imaging library) */
	const pxCount = async (files, crop, fn) => { const p = await (await br.newContext()).newPage(); try { return await p.evaluate(async ({srcs, crop, fn}) => { const f = new Function('return (' + fn + ')')(), data = [];
		for (const s of srcs) { const im = new Image(); im.src = s; await im.decode(); const c = document.createElement('canvas'); c.width = crop[2] - crop[0]; c.height = crop[3] - crop[1]; const x = c.getContext('2d'); x.drawImage(im, -crop[0], -crop[1]); data.push(x.getImageData(0, 0, c.width, c.height).data) }
		let n = 0; const A = data[0], B = data[1]; for (let i = 0; i < A.length; i += 4) if (f([A[i], A[i + 1], A[i + 2]], B ? [B[i], B[i + 1], B[i + 2]] : null)) n++; return n }, {srcs: files.map(q => 'data:image/png;base64,' + fs.readFileSync(q).toString('base64')), crop, fn: fn.toString()}) } finally { await p.context().close() } };
	try {
		const pg = await open(await br.newContext({viewport: {width: 1100, height: 700}}), 'debug');
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		await sleep(600);
		/* the home system: a capital's billions, and a world to live on */
		const A = await f.evaluate(() => RiftDebug.scene.bodies.filter(b => b.kind == 'planet').map(b => ({name: b.name, type: b.type, city: b.city || null, gas: !!(b.src && b.src.gas)})));
		const lit = A.filter(b => b.city);
		ok('1. the home system\'s habitable worlds have city lights, its gas giants none', lit.length > 0 && lit.every(b => !b.gas && b.city[0] > 0.3) && A.filter(b => b.gas).every(b => !b.city), A);
		/* look at a lit world from three radii out: over its night side, or its day side; its lights as they are, off, or sparse */
		const view = async (side, city, file) => {
			await f.evaluate(([name, side, city]) => { const D = RiftDebug, b = D.scene.bodies.find(x => x.name == name), sun = D.scene.bodies[0];
				D.game.npcs.length = 0;
				if (city !== undefined) { b.cityDay = Math.floor(D.game.day); b.city = city }
				const L = b.pos.map((v, i) => sun.pos[i] - v), l = Math.hypot(...L), u = L.map(v => v / l * side), d = u.map(v => -v);
				D.s.p = b.pos.map((v, i) => v + u[i] * b.radius * 3); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0];
				const q = [1 + d[2], -d[1], d[0], 0], n = Math.hypot(...q) || 1; D.s.q = n > 1e-6 ? q.map(v => v / n) : [0, 1, 0, 0];
			}, [lit[0].name, side, city]);
			await sleep(700);
			const file2 = path.join(W, file); await pg.screenshot({path: file2});
			return pxCount([file2], [250, 60, 850, 560], ([r, g, b]) => r > 70 && r > b + 25 && g > b + 8);
		};
		const seed = lit[0].city[1];
		const nOn = await view(-1, [lit[0].city[0], seed], 'night.png'), nOff = await view(-1, null, 'night-off.png');
		ok('2. over the night side the cities show (warm lights that are not there without them)', nOn > nOff + 150, {nOn, nOff});
		const nFew = await view(-1, [0.12, seed], 'night-few.png'), nMany = await view(-1, [1, seed], 'night-many.png');
		ok('3. few people: sparse lights; billions: plentiful', nFew > nOff && nFew * 2.5 < nMany, {nOff, nFew, nMany});
		const dOn = await view(1, [1, seed], 'day.png'), dOff = await view(1, null, 'day-off.png');
		/* (lights can only add warm pixels: fewer with them on is the scene moving between the two pictures, not lights) */
		ok('4. over the day side none show (no more warm pixels with them on than off)', dOn - dOff < Math.max(40, dOff * 0.02), {dOn, dOff});
		/* (0.9.12) low-power mode: each region's faint glow alone, its share worked out at the planet's vertices (no lamps:
		   under a twentieth of a billion people's, allowing for a frame of the last view caught by a busy machine) */
		await view(-1, [1, seed, 1], 'night-glow.png');
		const glow = await pxCount([path.join(W, 'night-glow.png'), path.join(W, 'night-off.png')], [250, 60, 850, 560], ([r, g, b], [r0, g0, b0]) => r > r0 + 6 && r - r0 > b - b0 + 3), lamps = await pxCount([path.join(W, 'night-glow.png')], [250, 60, 850, 560], ([r, g, b]) => r > 70 && r > b + 25 && g > b + 8);
		ok('5. low-power mode: over the night side its regions glow, warmer than without cities, and no lamps show', glow > 2000 && lamps <= nOff + Math.max(40, (nMany - nOff) * 0.05), {glow, lamps, nOff, nMany});
		if (process.env.KEEP_SHOTS) for (const n of ['night', 'night-off', 'night-few', 'night-many', 'night-glow', 'day']) fs.copyFileSync(path.join(W, n + '.png'), path.join(process.env.KEEP_SHOTS, 'lights-' + n + '.png'));
		ok('6. no errors', !errs.length, errs);
	} finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
