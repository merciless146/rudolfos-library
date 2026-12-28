/* Rifthelm: a distress signal from the board to the pay, in Chromium (Playwright): distress.js; docs/plan-rifthelm-materials.md,
   Part 2, "Finding graveyards". A call taken at a port; at the graveyard nothing shows where it is; the telescope's static
   clears into Morse, on the screen as well; identified it is a target; those who wait attack; the cargo comes aboard, cannot
   be sold, and is handed over; lost with the ship.
     node tests/rifthelm_distress_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8993));
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(400); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	try {
		await f.evaluate(() => { const D = RiftDebug, g = D.game; g.day = 212.4; if (g.galaxy) g.galaxy.day = 212.4; D.step(1, true); D.dock() }); await sleep(500);
		await f.click('#port [data-screen="bulletin"]'); await sleep(300);
		/* (a day whose board here has three pods or a black box to take with a hold of 3 t) */
		const bd = await f.evaluate(() => { const c = document.querySelector('#distress'); c.scrollIntoView({block: 'center'}); return {n: c.querySelectorAll('.pt-distress').length, text: c.innerText.replace(/\s+/g, ' '), buttons: [...c.querySelectorAll('button')].map(b => [b.innerText, b.disabled])} }); await shot('board');
		ok('1. the bulletin has the day\'s distress calls: what, where, how much of the hold, how dangerous, until when', bd.n >= 1 && /(black box|escape pods)/.test(bd.text) && /Danger [123] of 3: armed scavengers, \d ships up to size [ML]/.test(bd.text) && /back here within 12 days/.test(bd.text) && /until day 22\d/.test(bd.text), bd);
		const tk = await f.evaluate(() => { const g = RiftDebug.game; let m = null, d = 212.4; for (; d < 220 && !m; d += 1) m = RiftDistress.offers(g.P, g.star, g.dockPort, d, {events: [], portName: 'x'}).find(x => x.type == 'pods' && x.n == 3 && x.danger == 3 && x.star.id != g.star.id); g.day = d - 1; if (g.galaxy) g.galaxy.day = g.day; window.WANT = m; return m && {id: m.id, day: g.day, star: m.star.id} });
		await f.evaluate(() => RiftDebug.dock()); await sleep(400); await f.click('#port [data-screen="bulletin"]'); await sleep(300); await f.click('#distress [data-m="' + tk.id + '"]'); await sleep(300);
		const T0 = await f.evaluate(() => { const g = RiftDebug.game, m = g.P.missions.find(x => x.kind == 'distress'); window.MI = m; return {m: m && {n: m.n, aboard: m.aboard, found: m.found, due: m.due, port: m.back.portName}, said: g.msgs.map(x => x.text).pop()} });
		ok('2. taken: to be returned to this port within 12 days', T0.m && T0.m.n == 3 && !T0.m.found && T0.m.aboard == 0 && T0.m.due == Math.floor(tk.day) + 12 && /^Mission accepted: Rescue 3 escape pods/.test(T0.said), {tk, T0});
		/* there */
		const leave = async () => { await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(200) }; await leave();
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, X = RiftExplore; window.HOME = g.star; const star = RiftTravel.starAt(MI.site.id, MI.site.at);  g.msgs.length = 0; D.enterStar(star); g.npcs.length = 0; g.cruise.on = true; g.throttle = 0; D.step(3); g.npcs.length = 0;
			return {ds: g.ds.length, nav: D.navList().filter(t => t.kind == 'distress').length, wrecks: g.wrecks.filter(w => w.gy && w.gy.id == MI.yard).length, cans: g.cans.length} });
		ok('3. in its system the signal calls, but nothing shows where: no target, nothing adrift', A.ds == 1 && A.nav == 0 && A.wrecks >= 3 && A.cans == 0, A);
		/* the search */
		await f.evaluate(() => { const S = RiftSound; window.HEARD = []; const s0 = S.signal; S.signal = x => { HEARD.push(x && Object.assign({}, x)); s0(x) } });
		const aim = (off, mag, n) => f.evaluate(([off, mag, n]) => { const D = RiftDebug, g = D.game, V = RiftScene.v; if (!g.scope) D.toggleScope(); g.ptr = {x: innerWidth / 2, y: innerHeight / 2}; g.scope.mag = mag; const d = V.norm(V.sub(g.ds[0].pos, D.s.p)), B = RiftScope.basis(d, g.scope.up); D.scopeAim(V.norm(V.add(V.mul(d, Math.cos(off)), V.mul(B.r, Math.sin(off))))); const p0 = g.scope.pinged || 0; HEARD.length = 0; D.step(n || 6); const H = D.scopeHud(), l = HEARD.filter(Boolean), last = l[l.length - 1]; return {clear: H.signal && H.signal.clear, word: H.signal && H.signal.word, way: H.signal && H.signal.way, title: H.signal && H.signal.title, trace: H.signal && H.signal.trace.length, last, keys: new Set(l.map(x => !!x.key)).size, pings: (g.scope.pinged || 0) - p0, state: H.state, prompt: H.prompt, marks: H.marks.filter(m => /Distress/.test(m.name || '')).length, said: g.msgs.map(m => m.text)} }, [off, mag, n]);
		const s1 = await aim(2.6, 1, 60); await shot('static');
		ok('4. the telescope up, across the sky from it: radio static in place of the ping, and the pilot is told what it is', s1.pings == 0 && s1.last && s1.last.static > 0.99 && s1.last.morse == 0 && s1.clear < 0.05 && s1.said.some(t => /^A distress signal is calling here/.test(t)) && s1.marks == 0 && !s1.said.some(t => /Follow the ping/.test(t)), s1);
		ok('5. the same on the screen: its line, "Radio static", and how clear it is', s1.title == 'DISTRESS SIGNAL' && s1.word == 'Radio static' && s1.trace == 160, s1);
		const s2 = await aim(0.6, 1, 10), s3 = await aim(0.12, 1, 300); await shot('morse');
		ok('6. nearer, the static clears and Morse comes through it, warmer', s2.clear > s1.clear && s3.clear > s2.clear && s2.way == 1 && s3.last.static < s2.last.static && s3.last.morse > 0.5 && s3.keys == 2 && /Morse/.test(s3.word), {s2: s2.clear, s3});
		const s4 = await aim(0.9, 1, 10); ok('7. further off again, it worsens: colder', s4.clear < s3.clear && s4.way == -1 && s4.last.static > s3.last.static, s4);
		const heard = async (off, mag) => { await aim(off, mag, 6); await f.evaluate(() => { const S = RiftSound; for (let i = 0; i < 3; i++) RiftDebug.step(1) }); await sleep(250); return f.evaluate(() => RiftSound.signalNow()) };
		const la = await heard(2.6, 1), lb = await heard(0, 200);
		ok('8. the sound itself: on the signal the static falls away and the Morse tone rises (where the browser lets sound run)', !la || !lb || (la.static > lb.static * 2 && la.morse < 0.005 && lb.morse > 0.02), {la, lb}); if (!la || !lb) console.log('     (no sound here)');
		const near = await aim(0, 60, 6); await f.evaluate(() => RiftDebug.scopeClick()); const no = await f.evaluate(() => ({found: MI.found, said: RiftDebug.game.msgs.map(m => m.text).pop()}));
		ok('9. on it but not magnified enough, it is not identified: the prompt says to magnify', near.state != 'glint' && !no.found && (near.prompt ? /Magnify/.test(near.prompt) : true) && /closer in/.test(no.said), {near, no});
		const gl = await aim(0, 300, 6); await shot('glint');
		ok('10. magnified until the inner circle lies on it, it is a glint to click, all Morse', gl.state == 'glint' && gl.prompt == 'Click to identify' && gl.clear == 1 && gl.last.morse == 1 && gl.marks == 1, gl);
		await pg.mouse.move(700, 300); await f.evaluate(() => { const g = RiftDebug.game; g.ptr = {x: innerWidth / 2, y: innerHeight / 2} }); /* (the key and the step in one go: the page's own frames, which run between two calls, would take the key first) */ await f.evaluate(() => { const g = RiftDebug.game; for (const t of ['keydown', 'keyup']) { (document.getElementById('hud') || window).dispatchEvent(new KeyboardEvent(t, {code: 'Semicolon', key: ';', bubbles: true})); if (t == 'keydown') { g.ptr = {x: innerWidth / 2, y: innerHeight / 2}; RiftDebug.step(1) } } }); const byKey = await f.evaluate(() => MI.found);
		const id = await f.evaluate(() => { const D = RiftDebug, g = D.game; if (!MI.found) D.scopeClick(); const said = g.msgs.map(m => m.text).slice(-3); D.step(3); const H = D.scopeHud(); return {found: MI.found, nav: g.nav && g.nav.kind, list: D.navList().filter(t => t.kind == 'distress').map(t => t.name), said, H: {state: H.state, name: H.name, rows: H.rows, signal: !!H.signal, sub: H.sub}, quiet: HEARD[HEARD.length - 1] === null} }); await shot('identified');
		ok('11. a click, or the fire key, identifies it: "Distress signal", a navigation target now, its readout with what and how dangerous, and silent', id.found && id.nav == 'distress' && id.list.join() == 'Distress signal' && id.said.some(t => /^Distress signal identified: Escape pods: 3 over /.test(t)) && id.said.some(t => /^Danger there: armed scavengers, 4 ships up to size L/.test(t)) && id.H.name == 'Distress signal' && id.H.rows.length == 4 && !id.H.signal && id.quiet && byKey, {byKey, id});
		const ping = await f.evaluate(() => { const D = RiftDebug, g = D.game, p0 = g.scope.pinged || 0; D.scopeZoomTo(1); D.step(120); const n = (g.scope.pinged || 0) - p0; D.toggleScope(); return n });
		ok('12. with it identified, the worlds are pinged again', ping > 0, ping);
		/* those who wait */
		const go = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, d = g.ds[0]; g.cruise.on = false; g.msgs.length = 0; const card = D.dsCard(d); g.npcs.length = 0; D.s.p = V.add(d.pos, [0, 0, 11000]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.step(3);
			const L = d.crew || []; return {n: L.length, sizes: L.map(n => n.ship.size).join(), far: L.map(n => Math.round(V.len(V.sub(n.s.p, d.pos)))), hostile: L.every(n => RiftEncounters.hostile(g.P, n)), said: g.msgs.map(m => m.text), cans: g.cans.filter(c => c.take).length, card: card.dock, kind: card.kind} });
		ok('13. come within 14 km, scavengers are there, as many as were told of, and they attack; the pods are adrift by their lamps', go.n == 4 && go.sizes == 'L,L,M,M' && go.far.every(x => x < 5600) && go.hostile && go.said.some(t => /^Scavengers were waiting at the signal: 4 ships/.test(t)) && go.cans == 3 && /^Danger: armed scavengers/.test(go.card.line1) && /3 escape pods/.test(go.kind), go);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, d = g.ds[0], c = g.cans.find(x => x.take); for (const n of g.npcs) n.s.p = V.add(d.pos, [0, 9000, 0]); D.s.p = V.add(c.p, [14, 6, -40]); D.s.q = RiftScene.lookRotation(V.norm(V.sub(c.p, D.s.p)), [0, 0, 1]); D.s.v = [0, 0, 0]; D.step(1) }); await shot('pods');
		/* they are dealt with; the pods come aboard */
		const beat = await f.evaluate(() => { const D = RiftDebug, g = D.game; for (const n of g.ds[0].crew) n.cs.dead = true; D.step(2); return {beat: MI.beat, said: g.msgs.map(m => m.text).pop()} });
		ok('14. beaten, nobody else waits', beat.beat === true, beat);
		const sc = await f.evaluate(() => { const D = RiftDebug, g = D.game, out = []; g.npcs.length = 0; g.P.cargo = {}; g.P.cost = {}; g.hatch = true; g.msgs.length = 0;
			for (let k = 0; k < 3; k++) { const c = g.cans.find(x => x.take); for (let i = 0; i < 40 && g.cans.includes(c); i++) { c.p = D.s.p.slice(); c.pos = c.p; c.v = D.s.v.slice(); D.step(1) } out.push([MI.aboard, RiftTrade.held(g.P)]) }
			D.step(2); g.hatch = false; return {out, cargo: g.P.cargo, said: g.msgs.map(m => m.text), wave: g.npcs.filter(n => n.ds).length, nav: D.navList().filter(t => t.kind == 'distress').length, star: MI.star.id == HOME.id} });
		ok('15. scooped with the hatch, each a tonne of the hold and none of them among its goods; with the last aboard two more ships come, and what is left is to go back', sc.out.join(';') == '1,1;2,2;3,3' && !Object.keys(sc.cargo).length && sc.wave == 2 && sc.nav == 0 && sc.star && sc.said.some(t => /^All aboard\. Return the escape pods to /.test(t)) && sc.said.some(t => /More of them drop out/.test(t)), sc);
		/* back */
		const saved = await f.evaluate(() => { const g = RiftDebug.game, s = JSON.parse(JSON.stringify(g.P.missions.find(m => m.kind == 'distress'))); return RiftDistress.sound(s) && s.aboard == 3 });
		await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; D.enterStar(HOME); g.npcs.length = 0; D.step(1); g.wal = Object.assign({}, g.P.wallet) });
		const st = await f.evaluate(async () => { const D = RiftDebug, g = D.game; g.msgs.length = 0; const m0 = g.P.missions.length; g.portId = 'orbital'; D.dsDeliver('orbital'); const d = MI.delivered; D.dock(); return {d, left: g.P.missions.filter(m => m.kind == 'distress').length, m0, said: g.msgs.map(m => m.text), up: Object.keys(g.P.wallet).some(c => g.P.wallet[c] > (g.wal[c] || 0)), held: RiftTrade.held(g.P)} });
		ok('16. docked at the port that posted it, they are handed over and it pays; the hold is free again', saved && st.d && st.up && st.left == 0 && st.held == 0 && st.said.some(t => /^Handed over: 3 escape pods/.test(t)) && st.said.some(t => /^Mission complete: Rescue 3 escape pods/.test(t)), st);
		/* the hold's list, the market and the ship lost */
		await f.evaluate(() => { const g = RiftDebug.game, m = Object.assign(JSON.parse(JSON.stringify(MI)), {id: 'ds:t', done: false, delivered: false, aboard: 2, n: 3, found: true, due: g.day + 9}); m.star = m.site; g.P.missions.push(m); window.M2 = m }); await f.click('#port [data-screen="status"]'); await sleep(200); const chips = await f.evaluate(() => document.querySelector('#port').textContent); await f.click('#port [data-screen="market"]'); await sleep(200); const mk = await f.evaluate(() => document.querySelector('#port .pt-main, #port main, #port').textContent);
		ok('17. aboard, they are in the hold\'s list as the mission\'s, and nowhere on the market', /2 t escape pods \(mission\)/.test(chips) && !/escape pod/i.test(mk));
		await leave(); const lo = await f.evaluate(() => { const D = RiftDebug, g = D.game;  g.msgs.length = 0; D.lost('a test'); D.step(2); return {said: g.msgs.map(m => m.text), held: RiftTrade.held(g.P)} }); await f.evaluate(() => { RiftDebug.dock() }); const lf = await f.evaluate(() => RiftDebug.game.P.missions.filter(m => m.kind == 'distress').length);
		ok('18. the ship lost, they went down with it, and the mission has failed', lo.said.some(t => /^The escape pods went down with the ship/.test(t)) && lo.held == 0 && lf == 0, {lo, lf});
		ok('19. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
