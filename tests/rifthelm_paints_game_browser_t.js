/* Rifthelm's paints in the game, in Chromium (Playwright) (0.9.60; docs/plan-rifthelm-paint.md, Part 2): the 44
   sheets load from their data scripts into the renderer (0.9.61: their data kept for the shop's preview); and a ship drawn before you wears
   its paint: two powers' navies are told apart, a power's navy from its traders, a painted ship from an unpainted one;
   with ?noskins none load and nothing errs.
     node tests/rifthelm_paints_game_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8614), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erpt-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
/* (the notice Chromium gives when a sandboxed frame takes focus is no error of the game's) */
const errs = [], noise = t => /WebSocket connection to .* failed|focus-without-user-activation/.test(t);
async function frame(pg, test, tries, arg) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) }
	return fr();
}
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const start = async q => {
			const pg = await (await br.newContext({viewport: {width: 900, height: 600}})).newPage();
			pg.on('console', m => { if (m.type() == 'error' && !noise(m.text()) && !require('./notices.js').notice(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
			await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
			let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
			f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
			f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
			await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
			f = await frame(pg, n => window.RiftDebug && !RiftDebug.game.docked && (n || RiftDebug.game.paintsLoaded != null), 400, q.includes('noskins'));
			return {pg, f};
		};
		const A = await start('debug');
		const st = await A.f.evaluate(() => ({loaded: RiftDebug.game.paintsLoaded, err: RiftDebug.game.paintsErr || null, left: Object.keys(window.RiftPaintData || {}).length, thumbs: Object.keys(RiftDebug.game.paintThumbs || {}).length}));
		ok('1. the 44 paints load from their data scripts into the renderer (their data kept, 0.9.61, for the shop\'s preview, and a swatch of each made)', st.loaded === true && !st.err && st.left == 44 && st.thumbs == 44, st);
		/* a ship of this system put before you (its own hull, so its model is already the renderer's), dressed as each side */
		await A.f.evaluate(() => { document.querySelectorAll('body > *').forEach(e => { if (e.id != 'gl' && e.tagName != 'SCRIPT') e.style.visibility = 'hidden' });
			const D = RiftDebug, n = D.game.npcs.find(x => x.ship && x.ship.role && x.s && !x.rift && !(x.ship.precursor)); window.SHOWN = n; D.game.npcs.length = 0; D.game.npcs.push(n); D.game.chase = false });
		const dress = async (faction, role) => {
			/* (the clock stopped: the ship flies and turns between two frames, and its light with it, and the pictures compared would be of
			   different sides of it) */
			await A.f.evaluate(([faction, role]) => { const D = RiftDebug, s = D.s, n = SHOWN, L = n.ship.length;
				const sun = D.scene.bodies[0].pos; if (!window.P0) { const a = s.p.map((v, k) => v - sun[k]), l = Math.hypot(...a); window.P0 = s.p.map((v, k) => v + a[k] / l * 80000) }
				s.p = P0.slice(); s.v = [0, 0, 0]; s.w = [0, 0, 0]; const aw = s.p.map((v, k) => v - sun[k]), al = Math.hypot(...aw); s.q = RiftScene.lookRotation(aw.map(v => v / al), [0, 0, 1]);
				const B = RiftRender.basis(s.q); n.faction = faction; n.role = role; n.cloak = 0; n.s.p = s.p.map((v, k) => v + B.f[k] * L * 1.2); n.s.v = [0, 0, 0]; n.s.w = [0, 0, 0]; n.s.q = RiftScene.lookRotation(B.u, B.f.map(v => -v)); D.step(0) }, [faction, role]); await sleep(300);
			const png = (await A.pg.screenshot({clip: {x: 250, y: 150, width: 400, height: 300}})).toString('base64');
			return A.pg.evaluate(async b => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(bm.width, bm.height), g = c.getContext('2d'); g.drawImage(bm, 0, 0);
				const d = g.getImageData(0, 0, bm.width, bm.height).data; let r = 0, gg = 0, bb = 0, k = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] + d[i + 1] + d[i + 2] < 30) continue; r += d[i]; gg += d[i + 1]; bb += d[i + 2]; k++ } return [r / k, gg / k, bb / k, k] }, png);
		};
		const majors = await A.f.evaluate(() => RiftFactions.majors().map(m => m.id)), pair = await A.f.evaluate(() => { const w = RiftFactions.wars()[0]; return [w.a, w.b] });
		const sA = await dress(pair[0], 'navy'), sB = await dress(pair[1], 'navy'), fA = await dress(pair[0], 'trader'), none = await dress(null, 'trader');
		const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
		ok('2. the ship is in view', sA[3] > 3000 && none[3] > 3000, [sA[3], none[3]]);
		ok('3. two powers at war: their navies are told apart', d(sA, sB) > 6, [sA, sB]);
		ok('4. a power\'s navy (service colours) from its traders (fleet colours)', d(sA, fA) > 4, [sA, fA]);
		ok('5. a painted ship from an unpainted one (no faction: its skin alone)', d(fA, none) > 4, [fA, none]);
		const who = await A.f.evaluate(([a]) => [RiftPaints.forShip(Object.assign({}, SHOWN, {faction: a, role: 'navy'})), RiftPaints.forShip(Object.assign({}, SHOWN, {faction: a, role: 'trader'}))], pair);
		ok('6. and they wear what paints.js says (service, then fleet colours)', who[0] == 'service-' + pair[0] && who[1] == 'fleet-' + pair[0], who);
		const Bq = await start('debug&noskins'); await sleep(800);
		const st2 = await Bq.f.evaluate(() => ({loaded: RiftDebug.game.paintsLoaded, data: Object.keys(window.RiftPaintData || {}).length}));
		ok('7. with ?noskins no paints load', st2.loaded == null && st2.data == 0, st2);
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await br.close(); srv.kill();
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
