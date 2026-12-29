/* Rifthelm's paint shop, in Chromium (Playwright) (0.9.61; docs/plan-rifthelm-paint.md, Part 3): the shipyard's
   third tab, Paint: your own colours and what this port sells, each with its swatch and price; Up and Down move
   through them as a list box; the chosen one drawn on your ship in the panel; Buy and wear takes the port's coin;
   Wear puts back your own colours, free; the tab is remembered; (0.9.62) a commission's colours yours, free, its
   service colours gone at the next dock when it ends; nothing errs.
     node tests/rifthelm_paintshop_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8616), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erps-'));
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
		const pg = await (await br.newContext({viewport: {width: 1200, height: 860}})).newPage();
		pg.on('console', m => { if (m.type() == 'error' && !noise(m.text()) && !require('./notices.js').notice(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html#debug`);
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && RiftDebug.game.paintsLoaded === true && !!document.querySelector('[data-screen="shipyard"]'), 400);
		await f.evaluate(() => { const P = RiftDebug.game.P; for (const m of RiftFactions.majors()) P.wallet[m.currency.code] = 1e7; P.wallet.SU = 1e7 });
		await f.click('[data-screen="shipyard"]'); await sleep(300);
		const tab = await f.$('[data-ytab="paint"]');
		ok('1. the shipyard has a Paint tab', !!tab);
		await f.click('[data-ytab="paint"]'); await sleep(900);
		const L = await f.evaluate(() => ({rows: [...document.querySelectorAll('.pt-prow')].map(b => [b.dataset.paint, b.querySelector('.pt-pst').textContent, !!b.querySelector('img.pt-psw') && b.querySelector('img.pt-psw').src.startsWith('data:image/png')]), sel: document.querySelector('.pt-prow.on') && document.querySelector('.pt-prow.on').dataset.paint, holder: RiftDebug.game.port && RiftDebug.game.own && RiftDebug.game.own.owner}));
		ok('2. it lists your own colours (wearing them) and the paints this port sells, each with its swatch and price', L.rows.length >= 7 && L.rows[0][0] == '' && L.rows[0][1] == 'Wearing' && L.rows.slice(1).every(r => r[2] && /^[A-Z]{2,4} [\d,]+/.test(r[1])) && L.rows.filter(r => /^yard-/.test(r[0])).length == 6 && !L.rows.some(r => /^(service|pirate)-/.test(r[0])), L);
		await f.focus('.pt-prow.on'); await pg.keyboard.press('ArrowDown'); await sleep(250); await pg.keyboard.press('ArrowDown'); await sleep(900);
		const K = await f.evaluate(() => ({sel: document.querySelector('.pt-prow.on').dataset.paint, focus: document.activeElement && document.activeElement.dataset.paint, label: document.getElementById('ptPaintView').getAttribute('aria-label')}));
		ok('3. Down moves through the list as a list box does, and the panel shows that paint', K.sel == L.rows[2][0] && K.focus == K.sel && K.label.includes(await f.evaluate(id => RiftPaints.byId(id).name, K.sel)), K);
		const shot = (await (await f.$('#ptPaintView')).screenshot()).toString('base64');
		const lit = await pg.evaluate(async b => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(bm.width, bm.height), g = c.getContext('2d'); g.drawImage(bm, 0, 0); const d = g.getImageData(0, 0, bm.width, bm.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) n++; return n / (d.length / 4) }, shot);
		ok('4. the preview draws your ship in it', lit > 0.02, lit);
		const before = await f.evaluate(() => { const P = RiftDebug.game.P; return Object.assign({}, P.wallet) });
		await f.click('[data-act="paintbuy"]'); await sleep(500);
		const B = await f.evaluate(id => { const P = RiftDebug.game.P; return {paint: P.ship.paint, owns: (P.paints || []).slice(), wallet: Object.assign({}, P.wallet), st: document.querySelector('.pt-prow[data-paint="' + id + '"] .pt-pst').textContent} }, K.sel);
		const spent = Object.keys(before).filter(c => before[c] - (B.wallet[c] || 0) > 0.5);
		ok('5. Buy and wear takes the price in the port\'s coin, and you own it and wear it', B.paint == K.sel && B.owns.includes(K.sel) && spent.length == 1 && B.st == 'Wearing', {B, spent});
		await f.click('.pt-prow[data-paint=""]'); await sleep(300); await f.click('[data-act="paintwear"]'); await sleep(300);
		const C = await f.evaluate(() => ({paint: RiftDebug.game.P.ship.paint, wallet: Object.assign({}, RiftDebug.game.P.wallet), tab: RiftDebug.game.settings.yard.tab}));
		ok('6. Wear puts your own colours back, free', C.paint == null && Object.keys(C.wallet).every(c => Math.abs((C.wallet[c] || 0) - (B.wallet[c] || 0)) < 0.01), C);
		ok('7. the tab is remembered', C.tab == 'paint', C.tab);
		/* (0.9.62, Part 4) a commission: its colours yours, free; its service colours gone at the next dock when it ends */
		const D = await f.evaluate(async () => { const g = RiftDebug.game, P = g.P, h = g.own && g.own.owner || (g.port && g.port.owner); P.rep[h] = 300; const r = RiftReputation.enlist(P, h);
			document.querySelector('[data-screen="station"]').click(); await new Promise(r => setTimeout(r, 150)); document.querySelector('[data-screen="shipyard"]').click(); await new Promise(r => setTimeout(r, 400));
			const row = document.querySelector('.pt-prow[data-paint="service-' + h + '"]'); return {h, ok: r.ok, row: row && row.querySelector('.pt-pst').textContent, wallet: Object.assign({}, P.wallet)} });
		await f.click('.pt-prow[data-paint="service-' + D.h + '"]'); await sleep(300); await f.click('[data-act="paintwear"]'); await sleep(300);
		const E = await f.evaluate(() => ({paint: RiftDebug.game.P.ship.paint, wallet: Object.assign({}, RiftDebug.game.P.wallet), kind: document.querySelector('.pt-pside .muted').textContent}));
		ok('9. enlisted, its service colours are yours: listed as owned, worn free, the panel saying what they earn', D.ok && D.row == 'Owned' && E.paint == 'service-' + D.h && JSON.stringify(E.wallet) == JSON.stringify(D.wallet) && /a tenth more standing/.test(E.kind), {D, E});
		const G = await f.evaluate(() => { const g = RiftDebug.game; g.P.commission = null; const n = RiftPaints.settle(g.P); return {n, paint: g.P.ship.paint, fleet: RiftPaints.owns(g.P, 'fleet-' + RiftDebug.game.own.owner)} });
		ok('10. its commission ended, the next dock puts back the paint worn before (its fleet colours still yours)', G.n == 1 && G.paint == null && G.fleet, G);
		ok('8. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await br.close(); srv.kill();
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
