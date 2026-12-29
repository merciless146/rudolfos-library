/* Rifthelm 0.9.53: the shipyard card's tabs and size profile (docs/plan-rifthelm-roles.md Part 2), in Chromium (Playwright):
   Role profile and Size profile as tabs (a click, the arrow keys; the one chosen kept on leaving and in the settings); the
   size profile's wireframes drawn (gold for the ship for sale, blue for the pilot's, green for the reference); dragging
   turns it, the wheel zooms, Reset view restores it; another ship redraws it and its sizes; the pilot's own ship alone;
   the size reference's drop-down and Automatic; the narrow layout; no errors.
     node tests/rifthelm_sizeview_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8606), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'esizes-'));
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
		await f.click('#port [data-screen="shipyard"]'); await sleep(400);
		await f.evaluate(() => { RiftDebug.game.settings.a11y.motion = true });   /* (the view jumps, so the pictures can be compared) */
		const pick = id => f.evaluate(id => document.querySelector('#port [data-ship="' + id + '"]').click(), id);
		await pick('corsair'); await sleep(300);
		const t0 = await f.evaluate(() => ({tabs: [...document.querySelectorAll('[role="tab"]')].map(t => t.textContent + ':' + t.getAttribute('aria-selected')), tri: !!document.querySelector('.pt-role-tri'), cv: !!document.querySelector('.pt-size-cv')}));
		ok('1. the card\'s tabs (0.9.61: Paint the third), Role profile chosen at first (the triangle shown)', t0.tabs.join() == 'Role profile:true,Size profile:false,Paint:false' && t0.tri && !t0.cv, t0);
		await f.focus('[data-ytab="role"]'); await pg.keyboard.press('ArrowRight'); await sleep(300);
		const t1 = await f.evaluate(() => ({sel: document.querySelector('[role="tab"][aria-selected="true"]').dataset.ytab, focus: document.activeElement.dataset.ytab, cv: !!document.querySelector('.pt-size-cv'), saved: RiftDebug.game.settings.yard.tab}));
		ok('2. the arrow key moves to Size profile: its view shown, the tab focused, the choice in the settings', t1.sel == 'size' && t1.focus == 'size' && t1.cv && t1.saved == 'size', t1);
		const px = () => f.evaluate(() => { const c = document.querySelector('.pt-size-cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = {gold: 0, blue: 0, green: 0};
			const near = (i, r, g, b) => Math.abs(d[i] - r) < 40 && Math.abs(d[i + 1] - g) < 40 && Math.abs(d[i + 2] - b) < 40;
			for (let i = 0; i < d.length; i += 4) { if (near(i, 246, 194, 122)) n.gold++; else if (near(i, 111, 195, 232)) n.blue++; else if (near(i, 127, 209, 168)) n.green++ }
			return Object.assign(n, {url: c.toDataURL(), label: c.getAttribute('aria-label'), rows: [...document.querySelectorAll('.pt-size-row')].map(r => r.textContent), ref: document.querySelector('[data-yref]').selectedOptions[0].textContent}) });
		const a = await px();
		ok('3. the Griffin in gold, the Dodo in blue, a city bus in green for scale, with their sizes', a.gold > 200 && a.blue > 5 && a.green > 5 && a.rows.join('|') == 'GriffinX 47.7 m · Y 22.6 m · Z 55.1 m|Dodo (yours)X 3.6 m · Y 3.5 m · Z 9.0 m|City bus12.0 m long' && a.ref == 'Automatic: a city bus' && /^Wireframes: Griffin \(X 47\.7 m/.test(a.label), {g: a.gold, b: a.blue, gr: a.green, rows: a.rows, ref: a.ref});
		const box = await (await f.$('.pt-size-cv')).boundingBox();
		await pg.mouse.move(box.x + 150, box.y + 80); await pg.mouse.down(); await pg.mouse.move(box.x + 230, box.y + 60, {steps: 5}); await pg.mouse.up(); await sleep(200); const b = await px();
		await pg.mouse.move(box.x + 150, box.y + 80); await pg.mouse.wheel(0, -400); await sleep(200); const c = await px();
		ok('4. dragging turns the view; the wheel zooms it', b.url != a.url && c.url != b.url && c.gold > b.gold);
		await f.click('[data-act="sizereset"]'); await sleep(300); const d = await px();
		ok('5. Reset view puts it back as it opened', d.url == a.url);
		await f.focus('.pt-size-cv'); await pg.keyboard.press('ArrowLeft'); await sleep(200); const k = await px(); await pg.keyboard.press('0'); await sleep(200); const k0 = await px();
		const scr = await f.evaluate(() => document.querySelector('[data-screen].on, [data-screen][aria-current="page"]').dataset.screen);
		ok('6. the keys: an arrow turns it, 0 resets it, and they stay in the view (still the shipyard)', k.url != a.url && k0.url == a.url && scr == 'shipyard', scr);
		await pick('tyrant'); await sleep(400); const e = await px();
		ok('7. another ship: its wireframe and sizes, a skyscraper and a car for scale (244 times the Dodo\'s length)', /^KrakenX 1\.43 km/.test(e.rows[0]) && e.rows.some(r => /^Supertall skyscraper830 m tall/.test(r)) && e.rows.some(r => /^Car/.test(r)) && /244 times/.test(await f.evaluate(() => document.querySelector('.pt-size-rows p').textContent)), e.rows);
		await f.selectOption('[data-yref]', 'whale'); await sleep(400); const w = await px();
		ok('8. a reference chosen from the drop-down: a blue whale, kept in the settings', w.rows.some(r => /^Blue whale30\.0 m long/.test(r)) && await f.evaluate(() => RiftDebug.game.settings.yard.ref) == 'whale', w.rows);
		await f.selectOption('[data-yref]', 'auto'); await pick('wren'); await sleep(400); const o = await px();
		ok('9. the pilot\'s own ship: alone, in blue, marked as theirs', o.gold == 0 && o.blue > 100 && o.rows[0].startsWith('Dodo (yours)') && o.rows.length == 2, o.rows);
		await f.click('[data-screen="market"]'); await sleep(200); await f.click('[data-screen="shipyard"]'); await sleep(400);
		ok('10. leaving and coming back: still on Size profile', await f.evaluate(() => !!document.querySelector('.pt-size-cv') && document.querySelector('[aria-selected="true"]').dataset.ytab == 'size'));
		await pg.setViewportSize({width: 560, height: 900}); await pick('corsair'); await sleep(400);
		const nar = await f.evaluate(() => { const c = document.querySelector('.pt-size-cv').getBoundingClientRect(), k = document.querySelector('.pt-size-cv').closest('.pt-card').getBoundingClientRect(); return {w: c.width, inside: c.left >= k.left - 1 && c.right <= k.right + 1, taps: [...document.querySelectorAll('.pt-ytab, .pt-size-ctl .pt-ghost, .pt-size-ctl select')].map(e => Math.round(e.getBoundingClientRect().height))} });
		ok('11. the narrow layout: the view the card\'s width, the tabs (three, 0.9.61) and controls 44 px or more to tap', nar.inside && nar.w > 200 && nar.taps.length == 5 && nar.taps.every(h => h >= 44), nar);
		/* (play.js's focus at docking logs a permissions-policy notice in a headless Chromium without a person's click; it is
		   not this panel's, and shows in the other Rifthelm browser tests here on main too) */
		const real = errs.filter(e => !/focus-without-user-activation/.test(e));
		ok('12. no errors', real.length == 0, real.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
