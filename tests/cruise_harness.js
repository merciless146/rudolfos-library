/* What the cruise tests share (rifthelm_cruise*_browser_t.js): the game on a desk page of its own, launched into space
   with its clock stopped, so that a test steps it (RiftDebug.step) and the same seed gives the same flight. */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const TOP = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
/* opts.maps: the world maps' package is installed (served as rudolfd serves it); without it there is none, and that the page asked for
   the maps' list and did not get it is no error */
async function start(port, view, more, opts) {
	const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ecru-'));
	fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
	fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
	fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
	const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}); await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errs = [];
	const pg = await (await br.newContext({viewport: view || {width: 1360, height: 760}})).newPage();
	pg.on('console', m => { if (m.type() == 'error' && !/\/list\.json$/.test((m.location() || {}).url || '') && !/fetch at '[^']*\/list\.json'/.test(m.text()) && !/WebSocket connection to .* failed|focus-without-user-activation/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
	if (opts && opts.maps) await pg.route('**/rudolf-rifthelm-maps/www/**', r => r.fulfill({path: path.join(TOP, 'apps/rudolf-rifthelm-maps/www', new URL(r.request().url()).pathname.split('/rudolf-rifthelm-maps/www/')[1]), headers: {'Access-Control-Allow-Origin': '*'}}));
	await pg.goto(`http://127.0.0.1:${port}/desk.html#debug${more || ''}`);
	const frame = async test => { for (let i = 0; i < 400; i++) { const f = pg.frames().find(x => x.url().includes('/www/index.html')); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } throw new Error('never: ' + test) };
	let f = await frame(() => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
	f = await frame(() => !!document.getElementById('crStart')); await f.click('#crStart');
	f = await frame(() => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
	f = await frame(() => window.RiftDebug && !RiftDebug.game.docked);
	/* a stopped clock, seeded chance, and out in open space on the way from the first world to the star, in cruise or not */
	await f.evaluate(() => {
		let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
		const D = RiftDebug, g = D.game; D.step(1); D.cru.CRU.count = 0; g.cru = null;   /* (no traffic but what a test puts there) */
		 g.ap = null; g.npcs.length = 0; g.touchAuto = false;
		if (window.RiftRivals) { RiftRivals.RV.odds = [0, 0]; RiftRivals.RV.hunt.odds = 0 }   /* (nobody else at a wreck or a ruin but in their own test) */
		const V = RiftScene.v; window.V = V;
		window.open0 = () => { const B = D.cru.K.world.bodies, P0 = D.cru.K.world.places.map(p => p.p), sun = B[0], w = P0[P0.length > 3 ? 2 : 0]; const out = V.norm(V.sub(w, sun.p)), side = V.norm(V.cross(out, [0, 0, 1])); D.s.p = V.add(V.add(sun.p, V.mul(out, V.len(V.sub(w, sun.p)) * 0.55)), V.mul([0, 0, 1], V.len(V.sub(w, sun.p)) * 0.12)); D.s.q = RiftScene.lookRotation(side, [0, 0, 1]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; return side };
		window.cruise = (thr) => { g.ap = null; g.cruise = {on: true, v: D.cru.K.world.limit(D.s.p) * thr, charge: 0}; g.throttle = thr };
		/* one put in cruise, `secs` of your own flight ahead (deg off the nose), at k of your speed, flying as you do */
		window.ahead = (role, hull, secs, k, deg, o) => { const f = RiftFlight.forward(D.s), B = RiftRender.basis(D.s.q), an = (deg || 0) * Math.PI / 180, dir = V.add(V.mul(f, Math.cos(an)), V.mul(B.r, Math.sin(an))), v = g.cruise.v, p = V.add(D.s.p, V.mul(dir, v * secs)); const far = {name: 'far', p: V.add(p, V.mul(f, 1e13)), stop: 1}; return D.cru.spawn(Object.assign({role, p, f: f.slice(), v: v * k, thr: v * k / D.cru.K.world.limit(p), from: far, to: far, breaker: null, carry: false}, o), hull) };
	});
	return {pg, f, errs, close: async () => { await br.close(); srv.kill() }};
}
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 1200) : '')) } };
const done = () => { console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0) };
module.exports = {start, ok, done, sleep, TOP};
