/* Rifthelm's ship liveries in Chromium (Playwright) (0.9.6): a great power's ships wear its colours over their skin;
   two powers at war that share a skin are far apart in colour; the colours show on the hulls; no errors.
     node tests/rifthelm_livery_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8722), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erlivery-'));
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
		await sleep(800);
		/* two powers at war: one ship of each, side by side ahead of the camera, in daylight */
		const A = await f.evaluate(() => { const D = RiftDebug, F = RiftFactions, Fl = RiftFlags; F.relations(); const M = F.majors(), a = M.find(m => m.enemies.some(e => /Directorate/.test(F.byId(e).name)) && /Directorate/.test(m.name)) || M[0], b = F.byId(a.enemies.find(e => /Directorate/.test(F.byId(e).name)) || a.enemies[0]);
			const proto = D.game.npcs.find(n => n.ship && n.s && n.faction); if (!proto) return {err: 'no ship to copy'};
			window.PAIR = [a, b].map((m, i) => Object.assign({}, proto, {id: 'liv' + i, faction: m.id, role: 'patrol', member: null, cloak: 0, s: Object.assign({}, proto.s), cs: proto.cs ? JSON.parse(JSON.stringify(proto.cs)) : proto.cs}));
			D.game.npcs.length = 0; D.game.npcs.push(...PAIR); D.game.chase = false;
			const S = [a, b].map(m => Fl.spec(m)), L = PAIR.map(n => D.liveryOf(n)), hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
			return {a: a.name, b: b.name, sameSkin: true, fields: S.map(s => s.field), liv: L.map(l => l && [hex(l.a), hex(l.b), l.L]), len: proto.ship.length, pirate: D.liveryOf(Object.assign({}, PAIR[0], {role: 'pirate'})), none: D.liveryOf(Object.assign({}, PAIR[0], {faction: null})), dE: Fl.dE(S[0].field, S[1].field)} });
		ok('1. a great power\'s ship wears its colours (its flag\'s field and second colour); a pirate or a ship of no power wears none', !A.err && A.liv.every((l, i) => l && l[0] == A.fields[i] && l[2] == A.len / 2) && A.pirate === null && A.none === null, A);
		ok('2. two powers at war that share a skin (two Directorates) wear colours far apart', A.dE >= 42, A);
		const place = on => f.evaluate(on => { const D = RiftDebug, s = D.s, L = PAIR[0].ship.length, sun = D.scene.bodies[0].pos, away = s.p.map((v, k) => v - sun[k]), al = Math.hypot(...away); s.q = RiftScene.lookRotation(away.map(v => v / al), [0, 0, 1]); const B = RiftRender.basis(s.q); s.v = [0, 0, 0]; s.w = [0, 0, 0];   /* (the sun behind the camera: the hulls lit) */
			PAIR.forEach((n, i) => { n.faction0 = n.faction0 || n.faction; n.faction = on ? n.faction0 : null;
				const side = (i ? 1 : -1) * L * 0.8; n.s.p = s.p.map((v, k) => v + B.f[k] * L * 2.6 + B.r[k] * side - B.u[k] * L * 0.2); n.s.v = [0, 0, 0]; n.s.w = [0, 0, 0];
				/* nose up the screen, its top to the camera */
				n.s.q = RiftScene.lookRotation(B.u, B.f.map(v => -v)) });
			if (!D.game.npcs.includes(PAIR[0])) { D.game.npcs.length = 0; D.game.npcs.push(...PAIR) } }, on);
		const shot = async (on, name) => { for (let i = 0; i < 6; i++) { await place(on); await sleep(60) } const p = path.join(W, name); await pg.screenshot({path: p}); return p };
		const pOn = await shot(true, 'on.png'), pOff = await shot(false, 'off.png');
		const diff = await pxCount([pOn, pOff], [150, 80, 950, 600], (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])) > 40);
		ok('3. the colours show on the hulls (the picture changes where the ships are)', diff > 1500, diff);
		if (process.env.KEEP_SHOTS) { fs.copyFileSync(pOn, path.join(process.env.KEEP_SHOTS, 'livery-on.png')); fs.copyFileSync(pOff, path.join(process.env.KEEP_SHOTS, 'livery-off.png')) }
		ok('4. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
