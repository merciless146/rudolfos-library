/* Rifthelm's running lights in Chromium (Playwright) (0.9.4): none in daylight; in the dark the ship's come on (red
   left, green right, strobe, comms) and the port's (its entrance green and red, its strobes); back in daylight they
   go out; no errors.
     node tests/rifthelm_strobes_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8720), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erstrobes-'));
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
	try {
		const pg = await open(await br.newContext({viewport: {width: 1100, height: 700}}), 'debug');
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		await f.evaluate(() => { const D = RiftDebug; D.game.chase = true; D.game.npcs.length = 0; window.L0 = D.scene.bodies[0].L });
		await sleep(1500);
		/* by the home port, on the day side, in daylight: no lights */
		const A = await f.evaluate(() => (RiftDebug.game.lampsShown || []).length);
		ok('1. in daylight no running lights show', A == 0, A);
		/* the star gone dim (as far out, or in a world's shadow): they come on, within a second or so */
		const seen = async ms => await f.evaluate(async ms => { const D = RiftDebug, got = {}, t0 = performance.now(); while (performance.now() - t0 < ms) { for (const L of D.game.lampsShown || []) { const k = L.what + ':' + L.col.map(v => v.toFixed(2)).join(','); (got[k] = got[k] || []).push(L.pos.map((v, i) => v - D.s.p[i])) } await new Promise(r => requestAnimationFrame(r)) } return got }, ms);
		await f.evaluate(() => { RiftDebug.scene.bodies[0].L = 1e-9 });
		await sleep(1300);
		const B = await seen(3200), keys = Object.keys(B);
		ok('2. in the dark the ship\'s lights come on: wingtips, strobe and comms', ['port:', 'starboard:', 'strobe:', 'comms:'].every(k => keys.some(x => x.startsWith(k))), keys);
		const side = await f.evaluate(got => { const D = RiftDebug, q = D.s.q, r = [1 - 2 * (q[2] * q[2] + q[3] * q[3]), 2 * (q[1] * q[2] + q[0] * q[3]), 2 * (q[1] * q[3] - q[0] * q[2])]; const dot = p => p[0] * r[0] + p[1] * r[1] + p[2] * r[2]; const k = n => Object.keys(got).find(x => x.startsWith(n)); return {port: dot(got[k('port:')][0]), star: dot(got[k('starboard:')][0]), portCol: k('port:'), starCol: k('starboard:')} }, B);
		ok('3. ...red on the ship\'s left, green on its right', side.port < -1 && side.star > 1 && /:1\.00,0\.12/.test(side.portCol) && /:0\.10,1\.00/.test(side.starCol), side);
		ok('4. ...and the port\'s: its entrance green and red, and its own strobes or beacons', keys.some(x => x.startsWith('in:0.10,1.00')) && keys.some(x => x.startsWith('out:1.00,0.12')) && keys.some(x => /^(rim|hub|pod):/.test(x)), keys);
		const st = await f.evaluate(() => { const D = RiftDebug, s = D.scene.station, L = (D.game.lampsShown || []); const x = p => (p[0] - s.c[0]) * s.x[0] + (p[1] - s.c[1]) * s.x[1] + (p[2] - s.c[2]) * s.x[2]; return {spins: !!s.def.dock.spins, ins: L.filter(l => l.what == 'in').map(l => x(l.pos)), outs: L.filter(l => l.what == 'out').map(l => x(l.pos))} });
		ok('5. ...the entrance\'s green on the port\'s own -x (the right, coming in), red on its +x (where the mouth does not turn)', st.spins || (st.ins.length == 3 && st.ins.every(v => v < 0) && st.outs.every(v => v > 0)), st);
		/* a look */
		await f.evaluate(() => { const D = RiftDebug, s = D.scene.station, q = D.s.q; D.s.v = [0, 0, 0] });
		if (process.env.KEEP_SHOTS) { for (let i = 0; i < 4; i++) { await pg.screenshot({path: path.join(process.env.KEEP_SHOTS, 'strobes-' + i + '.png')}); await sleep(330) } }
		/* daylight back: they go out */
		await f.evaluate(() => { RiftDebug.scene.bodies[0].L = L0 });
		await sleep(1600);
		const C = await f.evaluate(() => (RiftDebug.game.lampsShown || []).length);
		ok('6. back in daylight they go out', C == 0, C);
		ok('7. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
