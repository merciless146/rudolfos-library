/* Rifthelm 0.9.52: the shipyard's role profile (docs/plan-rifthelm-roles.md Part 1), in Chromium (Playwright): the panel
   on the selected ship's card and a small triangle before each ship's name; selecting a ship changes the triangle (easing)
   and its three boxes, with what each gains or loses against the pilot's ship; the pilot's own ship alone; reduced motion
   draws the end shape at once; the narrow layout; no errors.
     node tests/rifthelm_roles_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8604), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'eroles-'));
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
	pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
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
		const pg = await open(await br.newContext({viewport: {width: 1280, height: 880}}), 'debug');
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="shipyard"]'));
		await f.click('#port [data-screen="shipyard"]'); await sleep(500);
		const s0 = await f.evaluate(() => ({rows: document.querySelectorAll('#port [data-ship]').length, minis: document.querySelectorAll('#port [data-ship] .pt-rmini').length, panel: !!document.querySelector('.pt-role .pt-role-tri polygon'), mine: RiftDebug.game.P.ship.model}));
		ok('1. the shipyard: the role profile on the selected ship\'s card, a small triangle before every ship\'s name', s0.rows > 10 && s0.minis == s0.rows && s0.panel && s0.mine == 'wren', s0);
		const read = () => f.evaluate(() => { const t = document.querySelector('.pt-role-tri'); return {label: t.getAttribute('aria-label'), pts: t.querySelector('.pt-role-it').getAttribute('points'), dashed: !!t.querySelector('polygon[stroke-dasharray]'), boxes: [...document.querySelectorAll('.pt-role-n > div')].map(d => d.textContent), leg: document.querySelector('.pt-role-leg').textContent, to: t.dataset.to} });
		const final = to => f.evaluate(to => { const a = [-90, 150, 30].map(x => x * Math.PI / 180), v = to.split(',').map(Number); return v.map((x, k) => (88 + Math.cos(a[k]) * 62 * x).toFixed(1) + ',' + (88 + Math.sin(a[k]) * 62 * x).toFixed(1)).join(' ') }, to);
		await f.click('#port [data-ship="corsair"]'); await sleep(700); const g = await read();
		ok('2. the Griffin: its ratings and the Dodo\'s in the triangle\'s text, the Dodo dashed behind it, the boxes with what each gains or loses', /^Griffin: combat 0\.77, trade 0\.22, exploration 0\.42; yours, Dodo: combat 0\.38/.test(g.label) && g.dashed && g.boxes.join('|') == 'Combat0.77 +0.39|Trade0.22 -0.12|Exploration0.42 -0.05' && /Yours: Dodo/.test(g.leg) && g.pts == await final(g.to), g);
		const sign = await f.evaluate(() => [...document.querySelectorAll('.pt-role-n span.good, .pt-role-n span.bad')].map(x => x.className));
		ok('3. a gain in green, a loss in red', sign.join() == 'good,bad,bad', sign);
		await f.click('#port [data-ship="kestrel"]'); const mid = await read(); await sleep(700); const end = await read();
		ok('4. another ship: the triangle eases from the last shape to the next', mid.pts != await final(mid.to) && end.pts == await final(end.to) && /^Thylacine/.test(end.label), {mid: mid.pts, end: end.pts});
		await f.click('#port [data-ship="wren"]'); await sleep(700); const own = await read();
		ok('5. the pilot\'s own ship: only its triangle, marked as theirs, no differences', !own.dashed && /Your ship/.test(own.leg) && / \(your ship\)$/.test(own.label) && own.boxes.every(b => !/[+-]\d/.test(b)), own);
		await f.evaluate(() => { RiftDebug.game.settings.a11y.motion = true }); await f.click('#port [data-ship="packet"]'); const rm = await read();
		ok('6. reduced motion: the end shape at once', rm.pts == await final(rm.to), rm.pts);
		await f.evaluate(() => { RiftDebug.game.settings.a11y.motion = false });
		await pg.setViewportSize({width: 560, height: 900}); await sleep(400);
		const nar = await f.evaluate(() => { const b = document.querySelector('.pt-role-b'), t = document.querySelector('.pt-role-tri').getBoundingClientRect(), c = b.closest('.pt-card').getBoundingClientRect(); return {dir: getComputedStyle(b).flexDirection, inside: t.left >= c.left - 1 && t.right <= c.right + 1} });
		ok('7. the narrow layout: the triangle above its legend, inside the card', nar.dir == 'column' && nar.inside, nar);
		/* (play.js's focus at docking logs a permissions-policy notice in a headless Chromium without a person's click; it is
		   not this panel's, and shows in the other Rifthelm browser tests here on main too) */
		const real = errs.filter(e => !/focus-without-user-activation/.test(e));
		ok('8. no errors', real.length == 0, real.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
