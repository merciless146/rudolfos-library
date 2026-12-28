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
		/* (the automatic resolution goes by the real clock: on a slow machine it fell to half between two of the pictures compared, and most of
		   the towns' small lamps were gone from the second) */
		await f.evaluate(() => { RiftDebug.game.settings.graphics.autoRes = false });
		await sleep(600);
		/* the home system: a capital's billions, and a world to live on */
		const A = await f.evaluate(() => RiftDebug.scene.bodies.filter(b => b.kind == 'planet').map(b => ({name: b.name, type: b.type, city: b.city || null, gas: !!(b.src && b.src.gas)})));
		const lit = A.filter(b => b.city);
		ok('1. the home system\'s habitable worlds have city lights, its gas giants none', lit.length > 0 && lit.every(b => !b.gas && b.city[0] > 0.3) && A.filter(b => b.gas).every(b => !b.city), A);
		/* look at a lit world from three radii out: over its night side, or its day side; its lights as they are, off, or sparse */
		/* (Part 8) look: the lights' colours and whether the world is locked (amber and turning unless a check says otherwise);
		   across: seen from the side, the star to the left, so that day, dusk and night are all in the picture */
		const AMBER = {cols: [[1, 0.8, 0.48]], avg: [1, 0.8, 0.48], locked: false};
		const view = async (side, city, file, look, across) => {
			await f.evaluate(([name, side, city, look, across]) => { const D = RiftDebug, b = D.scene.bodies.find(x => x.name == name), sun = D.scene.bodies[0];
				D.game.npcs.length = 0;
				if (city !== undefined) { b.cityDay = Math.floor(D.game.day); b.city = city; b.cityC = city ? look : null }
				if (across) { const V = RiftScene.v, L = b.pos.map((v, i) => sun.pos[i] - v), l = Math.hypot(...L), u = L.map(v => v / l), up = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], sd = V.norm(V.cross(u, up));
					D.s.p = b.pos.map((v, i) => v + sd[i] * b.radius * 3); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(sd.map(v => -v), V.cross(sd, u)); return }
				const L = b.pos.map((v, i) => sun.pos[i] - v), l = Math.hypot(...L), u = L.map(v => v / l * side), d = u.map(v => -v);
				D.s.p = b.pos.map((v, i) => v + u[i] * b.radius * 3); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0];
				const q = [1 + d[2], -d[1], d[0], 0], n = Math.hypot(...q) || 1; D.s.q = n > 1e-6 ? q.map(v => v / n) : [0, 1, 0, 0];
			}, [lit[0].name, side, city, look || AMBER, !!across]);
			await sleep(700);
			/* (the scene alone: the music's Now Playing card, with its amber line, comes and goes over the world and was counted as lights) */
			await f.evaluate(() => { const e = document.createElement('style'); e.id = 'onlyScene'; e.textContent = 'body > :not(#gl) { visibility: hidden !important }'; document.head.appendChild(e) });
			const file2 = path.join(W, file); await pg.screenshot({path: file2}); await f.evaluate(() => document.getElementById('onlyScene').remove());
			return pxCount([file2], [250, 60, 850, 560], ([r, g, b]) => r > 70 && r > b + 25 && g > b + 8);
		};
		const count = (file, crop, fn) => pxCount([path.join(W, file)], crop || [250, 60, 850, 560], fn);
		const cyan = ([r, g, b]) => g > 70 && b > 70 && g > r + 25 && b > r + 25, red = ([r, g, b]) => r > 80 && r > g * 2 && r > b * 2;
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
		/* ---------- docs/plan-rifthelm-ultra-worlds.md, Part 8: colours, and a locked world ---------- */
		const look = cols => ({cols, avg: [0, 1, 2].map(i => cols.reduce((a, c) => a + c[i], 0) / cols.length), locked: false}), LC = await f.evaluate(() => RiftLights.COLOURS);
		await f.evaluate(name => { RiftDebug.scene.bodies.find(x => x.name == name).cityDay = null }, lit[0].name); await sleep(500);   /* (counted again at the next frame) */
		const real = await f.evaluate(name => { const b = RiftDebug.scene.bodies.find(x => x.name == name); return {res: b.src.res, look: b.cityC, want: RiftLights.look(b.src)} }, lit[0].name);
		ok('7. the world\'s lights take their colours from its own materials (copper: cyan; coal, or none of them: amber)', real.look && JSON.stringify(real.look) == JSON.stringify(real.want) && real.look.cols.length >= 1 && real.look.cols.length == Math.max(1, ['Copper', 'Lithium', 'Sodium', 'Coal'].filter(k => real.res.includes(k)).length), real);
		await view(-1, [1, seed], 'night-cyan.png', look([LC.Copper]));
		const cy = await count('night-cyan.png', null, cyan), cyWarm = await count('night-cyan.png', null, ([r, g, b]) => r > 70 && r > b + 25 && g > b + 8), cyOff = await count('night-off.png', null, cyan);
		ok('8. a copper world\'s lights are cyan: none of them amber', cy > cyOff + 300 && cyWarm <= nOff + Math.max(40, (nMany - nOff) * 0.05), {cy, cyOff, cyWarm, nOff});
		await view(-1, [1, seed], 'night-red.png', look([LC.Lithium]));
		const rd = await count('night-red.png', null, red), rdOff = await count('night-off.png', null, red), rdCy = await count('night-red.png', null, cyan);
		ok('9. a lithium world\'s lights are bright red', rd > rdOff + 300 && rdCy <= cyOff + 20, {rd, rdOff, rdCy});
		await view(-1, [1, seed], 'night-two.png', look([LC.Copper, LC.Coal]));
		const twoC = await count('night-two.png', null, cyan), twoA = await count('night-two.png', null, ([r, g, b]) => r > 70 && r > b + 25 && g > b + 8);
		ok('10. a world with copper and coal shows both: cyan towns and amber towns, neither a small share', twoC > cy * 0.25 && twoC < cy * 0.8 && twoA > nMany * 0.25 && twoA < nMany * 0.8, {twoC, cy, twoA, nMany});
		/* a locked world, seen from the side: the star to the left, the edge of day down the middle of the disc */
		/* (the disc is 177 pixels in radius about the middle of the picture, x 550: three strips of it, the middle one over the edge of day) */
		const warm = ([r, g, b]) => r > 70 && r > b + 25 && g > b + 8, LEFT = [385, 250, 445, 450], MID = [510, 250, 590, 450], RIGHT = [655, 250, 715, 450];
		await view(-1, [1, seed], 'side-turn.png', AMBER, true); await view(-1, [1, seed], 'side-lock.png', {cols: [[1, 0.8, 0.48]], avg: [1, 0.8, 0.48], locked: true}, true); await view(-1, null, 'side-off.png', AMBER, true);
		const three = async file => ({left: await count(file, LEFT, warm), mid: await count(file, MID, warm), right: await count(file, RIGHT, warm)});
		const T = await three('side-turn.png'), Lk = await three('side-lock.png'), Of = await three('side-off.png'), nightSide = T.left > T.right ? 'left' : 'right', daySide = nightSide == 'left' ? 'right' : 'left';
		ok('11. a turning world, from the side: its lights over its night side, deep into it, and none by day', T[nightSide] > Of[nightSide] + 60 && T[daySide] <= Of[daySide] + 6, {T, Of, nightSide});
		ok('12. a tidally locked world: its lights in the band at the edge of day, and none on the night side beyond (nor in the full day)', Lk.mid > Of.mid + 60 && Lk[nightSide] <= Of[nightSide] + 12 && Lk[daySide] <= Of[daySide] + 6, {Lk, Of, nightSide});
		if (process.env.KEEP_SHOTS) for (const n of ['night-cyan', 'night-red', 'night-two', 'side-turn', 'side-lock']) fs.copyFileSync(path.join(W, n + '.png'), path.join(process.env.KEEP_SHOTS, 'lights-' + n + '.png'));
		/* (Part 9, item 8) a Wasteland world: half the lights of another for the same head count (six tenths of a full world's, all a habitable one shows) */
		const W0 = await f.evaluate(() => [0.6, RiftLights.half(0.6)]), wAll = await view(-1, [W0[0], seed], 'night-other.png'), wHalf = await view(-1, [W0[1], seed], 'night-waste.png');
		ok('12b. a Wasteland world shows about half the lights another would for the same head count', (wHalf - nOff) / (wAll - nOff) > 0.35 && (wHalf - nOff) / (wAll - nOff) < 0.65, {W0, wAll, wHalf, nOff});
		if (process.env.KEEP_SHOTS) for (const n of ['night-other', 'night-waste']) fs.copyFileSync(path.join(W, n + '.png'), path.join(process.env.KEEP_SHOTS, 'lights-' + n + '.png'));
		ok('13. no errors', !errs.length, errs);
	} finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
