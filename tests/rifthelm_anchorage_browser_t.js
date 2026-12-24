/* Rifthelm's Precursor anchorage in Chromium (Playwright) (0.9.8): its own shape with the small outpost's dock; dark
   jade stone with circuits and panels of light; the light moves; no running lights; no errors.
     node tests/rifthelm_anchorage_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8728), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'eranch-'));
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
		/* into the Rift, to a Precursor anchorage */
		const A = await f.evaluate(() => { const D = RiftDebug, T = RiftTravel, G = RiftGalaxy; let pick = null;
			for (const id of [...T.havens()].slice(0, 40)) { const st = G.inRealm('rift', () => G.lookup(id, null)); if (st && !st.heart) { pick = st; break } }
			const port = D.enterStar(pick), st = D.station; D.game.npcs.length = 0; D.game.chase = false;
			for (const id of ['hud', 'safe']) document.getElementById(id).style.opacity = '0';
			return {port: port.cls, anchorage: !!port.anchorage, cls: st && st.cls, name: st && st.def.name, dock: st && JSON.stringify(st.def.dock), tre: JSON.stringify(RiftScene.STATION.trefoil.dock), lamps: 0} });
		ok('1. a Precursor anchorage is its own shape in the scene, with the small outpost\'s own dock; the port is a small outpost still', A.anchorage && A.port == 'trefoil' && A.cls == 'anchorage' && A.name == 'Anchorage' && A.dock == A.tre, A);
		const look = () => f.evaluate(() => { const D = RiftDebug, st = D.station, W = q => st.c.map((v, k) => v + st.x[k] * q[0] + st.y[k] * q[1] + st.axis[k] * q[2]);
			const P = W([40, 30, 260]), L = W([0, 0, 30]), d = L.map((v, k) => v - P[k]), l = Math.hypot(...d); D.s.p = P; D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(d.map(v => v / l), st.y); D.game.npcs.length = 0 });
		const count = async name => { for (let i = 0; i < 8; i++) { await look(); await sleep(80) } const p = path.join(W, name); await pg.screenshot({path: p});
			return [await pxCount([p], [250, 60, 850, 640], ([r, g, b]) => g > 150 && g > r * 1.3 && g > b * 1.05), await pxCount([p], [250, 60, 850, 640], ([r, g, b]) => 18 < g && g < 110 && g > r * 1.6 && g > b * 1.15)] };
		const [lit, stone] = await count('a.png');
		ok('2. it is dark jade stone (much of what is seen is dark green), with circuits and panels of pale green light on it', stone > 4000 && lit > 300, {stone, lit});
		/* the light moves: the lit pixels are not where they were a little later */
		const p1 = path.join(W, 'a.png'), p2 = path.join(W, 'b.png'); await sleep(900); for (let i = 0; i < 4; i++) { await look(); await sleep(80) } await pg.screenshot({path: p2});
		const moved = await pxCount([p1, p2], [250, 60, 850, 640], (a, b) => Math.abs(a[1] - b[1]) > 50);
		ok('3. its light streams and pulses (the picture changes with time)', moved > 150, moved);
		if (process.env.KEEP_SHOTS) fs.copyFileSync(p1, path.join(process.env.KEEP_SHOTS, 'anchorage.png'));
		ok('4. no running lights on it (nobody aboard), and no errors', await f.evaluate(() => !(RiftDebug.game.lampsShown || []).some(l => ['in', 'out', 'rim', 'hub', 'pod'].includes(l.what))) && !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
