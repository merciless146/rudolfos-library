/* Rifthelm 0.9.54: comparing more ways in the shipyard (docs/plan-rifthelm-roles.md Part 3), in Chromium (Playwright): a ship
   pinned from the card, drawn in lavender in both tabs, unpinned, and cleared on leaving the shipyard; the ratings against
   all ships (kept in the settings); a stored ship's small triangle and Compare; the pilot's ship as fitted on Status and
   Outfitting, changing with its weapons; no errors.
     node tests/rifthelm_compare_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8608), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ecomp-'));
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
		await f.click('#port [data-screen="shipyard"]'); await sleep(300);
		await f.evaluate(() => { RiftDebug.game.settings.a11y.motion = true });
		const pick = id => f.evaluate(id => document.querySelector('#port [data-ship="' + id + '"]').click(), id);
		const role = () => f.evaluate(() => { const t = document.querySelector('.pt-role-tri'); return t ? {label: t.getAttribute('aria-label'), pin: !!t.querySelector('.pt-role-pin'), leg: document.querySelector('.pt-role-leg').textContent, row: (document.querySelector('.pt-pinrow') || {}).textContent || '', boxes: [...document.querySelectorAll('.pt-role-n > div')].map(d => d.textContent)} : null });
		await pick('packet'); await sleep(200); await f.click('[data-act="pin"]'); await pick('corsair'); await sleep(300); const a = await role();
		ok('1. Compare pins a ship: the Griffin selected, the Quagga pinned in lavender, the Dodo as yours, all three in its text', a.pin && /Pinned: Quagga/.test(a.leg) && /Yours: Dodo/.test(a.leg) && /; pinned, Quagga: combat/.test(a.label) && /Pinned to compare: Quagga/.test(a.row), a);
		await f.click('[data-ytab="size"]'); await sleep(300);
		const rows = await f.evaluate(() => [...document.querySelectorAll('.pt-size-row')].map(r => r.textContent));
		ok('2. the size profile shows the pinned ship too', rows.some(r => /^Quagga \(pinned\)X 7\.8 m/.test(r)) && rows.length == 4, rows);
		await f.click('[data-ytab="role"]'); await f.click('[data-act="unpin"]'); await sleep(200); const b = await role();
		ok('3. Unpin: the pinned ship gone', !b.pin && !/Pinned/.test(b.leg) && /Compare/.test(b.row), b);
		await f.click('[data-act="pin"]'); await f.click('[data-screen="market"]'); await sleep(200); await f.click('[data-screen="shipyard"]'); await sleep(300); const c = await role();
		ok('4. a pin cleared on leaving the shipyard', !c.pin && !/Pinned to compare/.test(c.row), c.row);
		const mini0 = await f.evaluate(() => document.querySelector('[data-ship="wren"] .pt-rmini polygon:last-child').getAttribute('points'));
		await f.click('[data-yscale="all"]'); await sleep(300); const d = await role();
		const mini1 = await f.evaluate(() => document.querySelector('[data-ship="wren"] .pt-rmini polygon:last-child').getAttribute('points'));
		ok('5. against all ships: the Griffin\'s ratings on that scale, the list\'s triangles too, the choice kept in the settings', d.boxes[0].startsWith('Combat0.59') && mini0 != mini1 && await f.evaluate(() => RiftDebug.game.settings.yard.scale) == 'all' && await f.evaluate(() => document.querySelector('[data-yscale="all"]').getAttribute('aria-pressed')) == 'true', {b: d.boxes, mini0, mini1});
		await f.click('[data-yscale="class"]'); await sleep(200);
		/* buying the Quagga and storing the Dodo here: the Dodo among the stored ships, with its triangle and Compare */
		await f.evaluate(() => { RiftDebug.game.P.wallet.NYA = 1e7 }); await pick('packet'); await sleep(200); await f.click('[data-act="buystore"]'); await sleep(500);
		f = await frame(pg, () => !!document.querySelector('#port [data-screen="shipyard"]')); await f.click('#port [data-screen="shipyard"]'); await sleep(300);
		const h = await f.evaluate(() => { const c = [...document.querySelectorAll('.pt-claim')].find(x => /Dodo/.test(x.textContent)); return c ? {mini: !!c.querySelector('.pt-rmini'), cmp: !!c.querySelector('[data-act="pin"][data-pin="wren"]'), mine: RiftDebug.game.P.ship.model} : null });
		ok('6. a stored ship: its small triangle and a Compare button', h && h.mini && h.cmp && h.mine == 'packet', h);
		await f.click('.pt-claim [data-act="pin"][data-pin="wren"]'); await pick('corsair'); await sleep(300); const e = await role();
		ok('7. the stored Dodo pinned against the Griffin, beside the Quagga now flown', e.pin && /Pinned: Dodo/.test(e.leg) && /Yours: Quagga/.test(e.leg), e.leg);
		await f.click('[data-screen="status"]'); await sleep(300);
		const st2 = await f.evaluate(() => { const b = document.querySelector('.pt-fit'); return {label: b.querySelector('svg').getAttribute('aria-label'), text: b.textContent} });
		ok('8. Status: the ship as fitted, over its stock outline, rated against its size class', /^Your Quagga as fitted: combat 0\.\d\d \(stock 0\.\d\d\), trade/.test(st2.label) && /rated against its size class/.test(st2.text), st2);
		const before = st2.label;
		await f.evaluate(() => { const fit = RiftDebug.game.P.ship.fit; fit.external = fit.external.map(() => null) }); await f.click('[data-screen="outfitting"]'); await sleep(200); await f.click('[data-screen="status"]'); await sleep(300);
		const after = await f.evaluate(() => document.querySelector('.pt-fit svg').getAttribute('aria-label'));
		ok('9. its weapons taken off: combat as fitted at the floor', /combat 0\.06 \(stock/.test(after) && after != before, after);
		await f.click('[data-screen="outfitting"]'); await sleep(300);
		const chip = await f.evaluate(() => (document.querySelector('.pt-fit-chip') || {}).textContent);
		ok('10. Outfitting: the role as fitted among its chips', /^Role C 0\.06 · T 0\.\d\d · E 0\.\d\d$/.test(chip || ''), chip);
		/* (play.js's focus at docking logs a permissions-policy notice in a headless Chromium without a person's click; it is
		   not this panel's, and shows in the other Rifthelm browser tests here on main too) */
		const real = errs.filter(e => !/focus-without-user-activation/.test(e));
		ok('11. no errors', real.length == 0, real.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
