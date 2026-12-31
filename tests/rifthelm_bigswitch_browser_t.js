/* Rifthelm: big ships are commanded for everyone (docs/plan-rifthelm-big-ships.md, "The switch is on"): no `big` in the
   address, and a pilot's big ships are refitted and paid back once.
     node tests/rifthelm_bigswitch_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const g = await start(+(process.argv[2] || 8961), {width: 1200, height: 720}), f = g.f;
	try {
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game, O = RiftOutfit, P = g.P; open0(); const done0 = P.bigRefit;
			const wh = RiftShips.hull('warden'), kh = RiftShips.hull('kestrel'), L = O.layout(wh); O.BIGSW.on = false; const fit = O.stock(wh), hfit = O.stock(wh), kfit = O.stock(kh); O.BIGSW.on = true;
			const fwd = L.faces.map((x, i) => x == 'fwd' ? i : -1).filter(i => i >= 0), e3 = fwd.find(i => L.external[i] >= 3), e1 = fwd.find(i => i != e3);
			fit.external[e3] = {id: 'heavyG', size: 3, grade: 'C'}; fit.external[e1] = {id: 'tractor', size: O.CAT.tractor.sizes[0], grade: O.CAT.tractor.grades[0]}; const ii = fit.internal.findIndex(m => !m); fit.internal[ii] = {id: 'autopilot', size: 1, grade: 'C'};
			hfit.external[e3] = {id: 'heavyG', size: 3, grade: 'C'}; kfit.internal[kfit.internal.findIndex(m => !m || m.id == 'cargo')] = {id: 'autopilot', size: 1, grade: 'C'};
			const want = O.bigRefit(wh, fit).refund + O.bigRefit(wh, hfit).refund, validIn = [O.valid(wh, fit), O.valid(wh, hfit), O.valid(kh, kfit)];
			P.ship = Object.assign({}, P.ship, {model: 'warden', fit}); P.hangar = [{ship: {model: 'warden', fit: hfit}}, {ship: {model: 'kestrel', fit: kfit}}]; P.bigRefit = 0; g.msgs.length = 0;
			const code = (RiftFactions.byId(P.origin).currency || {code: 'SU'}).code, w0 = P.wallet[code] || 0, rate = RiftEconomy.rate(code, g.day || 200); D.refundBig(); const w1 = P.wallet[code] || 0; D.refundBig(); const w2 = P.wallet[code] || 0;
			const ids = x => ['internal', 'external', 'utility'].flatMap(c => x[c]).filter(Boolean).map(m => m.id);
			return {done0, validIn, want: Math.round(want * rate), got: w1 - w0, again: w2 - w1, mine: ids(P.ship.fit), stored: ids(P.hangar[0].ship.fit), small: ids(P.hangar[1].ship.fit), flag: P.bigRefit, msg: g.msgs.map(m => m.text).filter(t => /commanded now/.test(t)), ok: O.valid(wh, P.ship.fit)} });
		ok('1. a pilot\'s big ships, the one in hand and those in the hangar, lose their gimbals, tractor and Autopilot Computer; a small ship keeps its own', a.validIn.every(Boolean) && !a.mine.some(i => ['heavyG', 'tractor', 'autopilot'].includes(i)) && a.mine.includes('heavy') && !a.stored.includes('heavyG') && a.stored.includes('heavy') && a.small.includes('autopilot') && a.ok, a);
		ok('2. what they cost is paid back, in the home currency, and the pilot is told what was taken out', a.want > 0 && a.got == a.want && a.msg.length == 1 && /Heavy|Tractor|Autopilot/i.test(a.msg[0]), a);
		ok('3. once only: asked again, nothing more is paid', a.flag == 1 && a.again == 0, a);
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.useShip('warden'); D.step(2); const B = RG.bindings(), big = {on: D.bigOn(), helm: !!g.hudData.helm, pitch: B.pitchDown.length, ap: D.apFitted(), offered: RiftOutfit.BIGSW.on}; D.useShip('kestrel'); D.step(2); const B2 = RG.bindings(); return {big, small: {on: D.bigOn(), helm: !!g.hudData.helm, pitch: B2.pitchDown.length}} });
		ok('4. with nothing in the address, a big ship is commanded and a small one is flown', b.big.on && b.big.helm && b.big.pitch == 0 && b.big.ap && b.big.offered && !b.small.on && !b.small.helm && b.small.pitch > 0, b);
		/* the Controls screen of a commanded ship (Part 11) */
		const h = await f.evaluate(() => { const D = RiftDebug; D.useShip('warden'); D.step(2); D.helpOpen(); const b = document.getElementById('ovBody') || document.body, rows = [...b.querySelectorAll('table tr')].map(r => [...r.children].map(c => c.textContent)), big = [...b.querySelectorAll('p.bighelp')].map(p => p.textContent.split(':')[0]), small = [...b.querySelectorAll('p.small')].filter(p => /^Mouse: the left button fires/.test(p.textContent)).map(p => p.hidden);
			const r1 = {n: rows.length, unbound: rows.filter(r => /Unbound/.test(r[0])).length, approach: rows.some(r => /Approach/.test(r[1])), pitch: rows.some(r => /^Pitch/.test(r[1])), big, small}; RG.resume && RG.resume(); return r1 });
		ok('5. its Controls screen lists its own actions, none of a small ship\'s that it has no key for, and its own paragraphs', h.n > 10 && h.unbound == 0 && h.approach && !h.pitch && h.big.join() == 'Commanding,Weapons,Going places,Collector drones,Orbital Strike Suite,Gamepad,Touch' && h.small.every(Boolean), h);
		ok('6. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
