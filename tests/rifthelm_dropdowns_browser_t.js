/* Rifthelm's dropdowns where WebKit draws the page (Rudolf OS's Lite desktop, Safari): the engine is told apart from
   Chromium; there a dropdown is drawn by the page, in the game's colours, with dark text in its list; in Chromium nothing
   changes; no errors.
     node tests/rifthelm_dropdowns_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
const E = require('../apps/rudolf-rifthelm/www/engine.js');
const PORT = +(process.argv[2] || 8652);
const look = async f => { await f.evaluate(() => RG.pause()); await f.waitForSelector('#ovBtns button'); await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => /Settings/.test(b.textContent)).click()); await f.waitForSelector('.st-row select');
	return f.evaluate(() => { const e = document.querySelector('.st-row select'), c = getComputedStyle(e), o = getComputedStyle(e.querySelector('option')); return {cls: document.documentElement.classList.contains('webkit'), app: c.appearance || c.webkitAppearance, bg: c.backgroundColor, fg: c.color, arrow: /svg/.test(c.backgroundImage), pad: parseFloat(c.paddingRight), obg: o.backgroundColor, ofg: o.color, n: document.querySelectorAll('.st-row select').length} }) };
(async () => {
	ok('1. the engine: WebKitGTK and Safari are WebKit, Chromium and Edge are not, and ?webkit= says so by hand',
		E.isWebKit('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', '') && E.isWebKit('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148', '')
		&& !E.isWebKit('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36', '') && !E.isWebKit('Mozilla/5.0 AppleWebKit/537.36 Chrome/130 Safari/537.36 Edg/130', '') && !E.isWebKit('Mozilla/5.0 Gecko/20100101 Firefox/130', '')
		&& E.isWebKit('Chrome', '?debug&webkit=1') && !E.isWebKit('AppleWebKit', '?webkit=0'));
	let g = await start(PORT, {width: 1100, height: 700}, '&webkit=1'), errs = [];
	try { const s = await look(g.f); errs = g.errs.slice();
		ok('2. where WebKit draws: a dropdown is the page\'s own (no native look), dark with light text, an arrow and room for it', s.cls && s.app == 'none' && s.bg == 'rgb(14, 24, 48)' && s.fg == 'rgb(232, 237, 246)' && s.arrow && s.pad >= 24 && s.n > 5, s);
		ok('3. its list, which the system draws light, has dark text on white', s.obg == 'rgb(255, 255, 255)' && s.ofg == 'rgb(17, 17, 17)', s);
	} finally { await g.close() }
	g = await start(PORT + 1, {width: 1100, height: 700});
	try { const s = await look(g.f);
		ok('4. Chromium is as it was: its own dropdown, the same dark colours, no arrow of ours', !s.cls && s.app != 'none' && s.bg == 'rgb(14, 24, 48)' && !s.arrow && s.obg != 'rgb(255, 255, 255)', s);
		ok('5. no errors', !errs.length && !g.errs.length, errs.concat(g.errs).slice(0, 3));
	} finally { await g.close() }
	done();
})();
