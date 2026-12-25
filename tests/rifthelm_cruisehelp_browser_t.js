/* Rifthelm's first-time hints, help and sounds of cruise, and its controls by gamepad and by touch, in Chromium
   (Playwright): docs/plan-rifthelm-cruise.md, Part 8.
     node tests/rifthelm_cruisehelp_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const PORT = +(process.argv[2] || 8792); let G = await start(PORT), {pg, f, errs} = G; const shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	const setup = fr => fr.evaluate(() => {
		const D = RiftDebug, g = D.game, h = RiftShips.ships().find(x => x.id == 'corsair'); window.K1 = RiftCruisers;
		window.fit0 = b => { const o = RiftOutfit.stock(h); if (b) { const i = RiftOutfit.layout(h).internal.findIndex(z => z >= 1); o.internal[i] = {id: 'breaker', size: 1, grade: 'C'} } D.useShip('corsair', o); D.s.spec = RiftFlight.create(h, {p: D.s.p, q: D.s.q, v: [0, 0, 0]}).spec };
		window.said = re => g.msgs.map(m => m.text).filter(t => re.test(t)).length; window.cues = []; RiftSound.onCue = k => cues.push(k);
		window.clear = () => { g.cruise.on = false; D.cru.K.C.list.length = 0; D.cru.K.C.contests = []; if (D.cru.K.me) D.cru.K.me.X = null; g.npcs.length = 0; g.wakes = []; g.nav = null; g.tgt = null; g.driveRest = g.breakerRest = 0; g.thrown = null; g.vision = null; D.s.fa = true; g.msgs.length = 0; g.P.cargo = {}; open0() };
		window.meet = (role, hull, secs, k, deg, o) => { clear(); cruise(0.4); const c = ahead(role, hull, secs, k, deg, o); D.step(2); g.tgt = c.n; D.step(1); return c };
		window.aim = dir => { D.s.q = RiftScene.lookRotation(dir, [0, 0, 1]); D.s.w = [0, 0, 0] };
		window.fresh = () => { g.settings.hints = {on: true, seen: []}; g.hint = null; g.hintAt = 0 };
		window.hint = () => g.hint && g.hint.id; window.run = secs => D.step(Math.round(secs * 60), false);
		window.pads = Array.from({length: 17}, () => ({pressed: false, value: 0})); window.padOn = false; navigator.getGamepads = () => padOn ? [{id: 'test', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: pads}] : [];
		window.press = i => { padOn = true; pads[i] = {pressed: true, value: 1}; RG.pollPads(); D.step(2); pads[i] = {pressed: false, value: 0}; RG.pollPads(); D.step(2) };
	});
	try {
		await setup(f);
		/* ---- the hints ---- */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; fit0(); fresh(); clear(); run(1); o.none = hint(); cruise(0.4); D.step(2); run(1); D.step(1); o.cruise = hint(); o.hud = g.hudData.hint; o.at = RiftHUD.hintAt; return o;
		});
		await shot('hint-cruise');
		ok('1. nothing before you are in cruise; then the hint on cruise, under the messages, whole in its box', A.none === null && A.cruise == 'cruise' && /^Cruise is a space of its own/.test(A.hud.text) && A.hud.more == 'More: H' && A.at.lines.length > 2 && A.at.y >= 90 && A.at.x + A.at.w < 400, A);
		const B = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; run(4); o.kept = g.settings.hints.seen.slice(); run(18); o.gone = hint(); cruise(0.4); run(5); o.again = hint();
			g.P.cargo = {Iron: 3}; run(1); o.hunted = hint(); D.step(1); o.text = g.hudData.hint.text; const t = g.hint.t; D.map && (g.mapOpen = true); run(3); o.held = g.hint.t == t || g.hint.t - t < 0.1; g.mapOpen = false; run(20); return o;
		});
		ok('2. shown once and kept as seen; with cargo aboard, the one on being hunted, with the cruise key; its time stands still on the maps', B.kept.join() == 'cruise' && B.gone === null && B.again === null && B.hunted == 'hunted' && /hold C early/.test(B.text) && B.held, B);
		const C = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; fit0(true); g.hint = null; g.hintAt = 0; const c = meet('smuggler', 'jackal', 3, 1, 5); D.step(3); o.breaker = hint(); o.text = g.hudData.hint.text; c.n.wanted = {code: 'X', amount: 1}; D.cru.go(); D.step(2); o.X = !!D.cru.X(); o.hidden = g.hudData.hint; const t = g.hint.t; D.step(60); o.waits = g.hint.t == t; o.drawn = RiftHUD.hintAt; return o;
		});
		ok('3. with a cruisebreaker of your own and a ship in sight, the one on it; out of the way while a contest runs', C.breaker == 'breaker' && /lit, 4 starts it/.test(C.text) && C.X && C.hidden === null && C.waits && C.drawn === null, C);
		const E = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; clear(); run(20); g.hint = null; g.hintAt = 0; g.settings.hints.seen.push('breaker'); cruise(0.4); const c = ahead('trader', 'mule', 3, 1, 5); D.step(2); g.tgt = c.n; D.step(1); const w = D.cru.wakeLeft(c, c.p.slice()); g.tgt = null; D.step(2); o.wake = hint(); o.text = g.hudData.hint.text; run(25); o.seen = [...new Set(g.settings.hints.seen)].sort().join();
			g.settings.hints.on = false; g.settings.hints.seen = []; clear(); cruise(0.4); run(2); o.off = hint(); g.settings.hints.on = true; return o;
		});
		ok('4. the first wake brings the one on wakes; all four seen, none comes again; off in Settings, none at all', E.wake == 'wake' && /\[\.\] picks one/.test(E.text) && E.seen == 'breaker,cruise,hunted,wake' && E.off === null, E);
		/* ---- the help ---- */
		const H = await f.evaluate(() => { const D = RiftDebug, g = D.game; window.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyH', key: 'h', bubbles: true})); D.step(1); window.dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyH', key: 'h', bubbles: true})); const b = document.getElementById('ovBody'); return {t: [...b.querySelectorAll('p.small b')].map(x => x.textContent), k: /navigation target \(\[\.\]\)/.test(b.textContent) && /4 starts a contest/.test(b.textContent) && /hold C before/.test(b.textContent), row: /Cruisebreaker/.test(b.querySelector('table').textContent)} });
		await f.evaluate(() => { const p = [...document.querySelectorAll('#ovBody p.small')].pop(); p.scrollIntoView({block: 'end'}) }); await shot('help');
		ok('5. the Controls screen tells of cruise, wakes and the cruisebreaker, with the keys bound now', H.t.join() == 'Cruise.,Wakes.,Cruisebreaker.' && H.k && H.row, H);
		await f.evaluate(() => { [...document.querySelectorAll('#ovBtns button')].find(b => /Settings/.test(b.textContent)).click() }); await f.waitForSelector('[data-set="hints.on"]');
		const S = await f.evaluate(() => { const g = RiftDebug.game; g.settings.hints.seen = ['cruise', 'wake']; const q = v => { const e = document.querySelector('[data-set="hints.on"]'); e.value = v; e.dispatchEvent(new Event('change', {bubbles: true})) }; q('0'); const off = g.settings.hints.on; q('1'); return {off, on: g.settings.hints.on, seen: g.settings.hints.seen.length} });
		ok('6. Settings turns them off, and on again they all come once more', !S.off && S.on && S.seen === 0, S);
		await f.evaluate(() => { [...document.querySelectorAll('#ovBtns button')].pop().click(); [...document.querySelectorAll('#ovBtns button')].find(b => /Resume/.test(b.textContent)).click(); RiftDebug.game.frozen = true; RiftDebug.game.settings.hints.on = false; RiftSound.onCue = k => cues.push(k) });
		/* ---- the sounds ---- */
		const V = await f.evaluate(async () => {
			const D = RiftDebug, g = D.game, S = RiftSound, o = {}, wait = ms => new Promise(r => setTimeout(r, ms)); S.unlock(); S.setOn(true);
			clear(); cruise(0.4); cues.length = 0; const c = ahead('trader', 'mule', 20, 1, 5); D.step(2); g.tgt = c.n; D.step(1); const w = D.cru.wakeLeft(c, c.p.slice()); D.step(2); await wait(300); D.step(2); o.before = S.layersNow().wake; D.cru.wakeNav(w); D.step(2); await wait(1200); D.step(2); o.hum = S.layersNow().wake; o.f = S.layersNow().hum; o.cap = cues.filter(k => k == 'wakehum').length;
			g.nav = null; D.step(2); await wait(2500); D.step(2); o.after = S.layersNow().wake; o.state = S.layersNow() && true; return o;
		});
		ok('7. a wake targeted hums, low, with a caption as it begins; and is silent once it is not', V.before < 0.002 && V.hum > 0.01 && V.f > 60 && V.f < 90 && V.cap == 1 && V.after < 0.004, V);
		const T = await f.evaluate(async () => {
			const D = RiftDebug, g = D.game, S = RiftSound, o = {}, wait = ms => new Promise(r => setTimeout(r, ms)); fit0(true); const c = meet('smuggler', 'jackal', 3, 1, 5); c.n.wanted = {code: 'X', amount: 1}; cues.length = 0; D.cru.go(); const X = D.cru.X(); X.gives = null; const at = async m => { X.m = m; aim(X.b); D.step(1); await wait(600); X.m = m; aim(X.b); D.step(1); return S.layersNow() };
			o.mid = await at(0); o.up = await at(0.7); o.down = await at(-0.7); o.cap = cues.filter(k => k == 'tug').length; X.m = 0.999; let i = 0; while (g.cruise.on && i++ < 120) { aim(X.b); D.step(1, false) } o.end = cues.filter(k => ['thrown', 'castout', 'yielded', 'slip', 'emergency', 'drop'].includes(k)).join(); D.step(2); await wait(700); D.step(1); o.after = S.layersNow().tug; o.fs = [-1, 0, 1].map(S.tugFreq); return o;
		});
		ok('8. a contest\'s tone rises as the mark goes to the attacker\'s end and falls as it goes to the other, and stops with it', T.mid.tug > 0.01 && T.up.tone > T.mid.tone * 1.3 && T.down.tone < T.mid.tone * 0.8 && T.cap == 1 && T.after < 0.002 && T.end == 'thrown', T);
		const N = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}, heard = () => cues.filter(k => ['thrown', 'castout', 'yielded', 'slip', 'emergency', 'drop', 'chart'].includes(k)).join();
			const att = how => { const c = meet('smuggler', 'jackal', 3, 1, 5); c.n.wanted = {code: 'X', amount: 1}; cues.length = 0; D.cru.go(); D.cru.end(D.cru.X(), how); return heard() }, def = how => { const c = meet('pirate', 'corsair', -4, 1, 0, {breaker: {size: 1, grade: 'C'}, carry: true}), X = K1.begin(D.cru.K.C, c, D.cru.K.me, {skill: 1}); D.cru.begun(X); cues.length = 0; D.cru.end(X, how); return heard() };
			for (const h of ['forced', 'escape', 'yield']) { o['a-' + h] = att(h); o['d-' + h] = def(h) } return o;
		});
		ok('9. each ending has its own sound, from both seats, and only that one', N['a-forced'] == 'thrown' && N['d-forced'] == 'thrown' && N['a-escape'] == 'castout' && N['d-escape'] == 'slip' && N['a-yield'] == 'yielded' && N['d-yield'] == 'yielded', N);
		/* ---- a gamepad ---- */
		const Q = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; let c = meet('smuggler', 'jackal', 3, 1, 3); c.n.wanted = {code: 'X', amount: 1}; press(2); o.pad = RG.lastInput; o.note = g.hudData.target && g.hudData.target.cb && g.hudData.target.cb.note; const n = g.shots.length; press(6); o.X = !!D.cru.X(); o.key = g.hudData.contest && g.hudData.contest.key; o.shots = g.shots.length - n;
			clear(); fit0(false); cruise(0.4); c = ahead('trader', 'mule', 20, 1, 1); D.step(2); g.tgt = c.n; D.step(1); const w = D.cru.wakeLeft(c, c.p.slice()); o.said = g.msgs[g.msgs.length - 1].text; D.cru.K.C.list.length = 0; g.tgt = null; D.step(1); aim(V.norm(V.sub(w.p, D.s.p))); D.step(1); press(2); o.nav = g.nav == w; g.msgs.length = 0; press(6); o.quiet = g.msgs.length; padOn = false; RG.lastInput = 'keyboard'; return o;
		});
		ok('10. by gamepad: LT starts the cruisebreaker in cruise and X takes a wake in the reticle, as the prompts say; LT says nothing to a ship without one', Q.pad == 'pad' && /LT: Cruisebreaker/.test(Q.note) && Q.X && /Y$/.test(Q.key) && !Q.shots && /🎮 X to follow it/.test(Q.said) && Q.nav && !Q.quiet, Q);
		/* the missile key itself starts nothing */
		const M = await f.evaluate(() => { const D = RiftDebug, g = D.game; fit0(true); const c = meet('smuggler', 'jackal', 3, 1, 3); c.n.wanted = {code: 'X', amount: 1}; const key = k => window.dispatchEvent(new KeyboardEvent(k, {code: 'KeyK', key: 'k', bubbles: true})); key('keydown'); const heard = RG.pressed('missile'); D.step(1); key('keyup'); D.step(1); return {heard, X: !!D.cru.X()} });
		ok('11. on the keyboard the missile key still starts nothing in cruise', M.heard && !M.X, M);
		/* ---- in another language ---- */
		const L = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; g.settings.hints.on = true; for (const l of RiftI18n.LANGS.map(x => x[0]).slice(1)) { RiftI18n.setLang(l); g.settings.hints.seen = []; g.hint = null; g.hintAt = 0; const c = meet('smuggler', 'jackal', 3, 1, 5); g.settings.hints.seen = ['cruise', 'wake', 'hunted']; g.hint = null; run(1); D.step(1); const H = g.hudData.hint, A = RiftHUD.hintAt; D.cru.go(); const s = g.msgs[g.msgs.length - 1].text; o[l] = {en: H.text == RiftCruiseWords.HINTS.breaker[1].replace('{k}', '4') || /keep it in the ring|a crime here/.test(s), w: A.lines.length, h: A.y + A.h, k: H.text.includes('4')} } return o;
		});
		ok('12. the hint and the messages in each of the other eight languages, the hint clear of the panels below', Object.keys(L).length == 8 && Object.values(L).every(x => !x.en && x.k && x.w > 2 && x.h < 520), L);
		await f.evaluate(() => { const D = RiftDebug, g = D.game; RiftI18n.setLang('ja'); g.settings.hints.seen = ['cruise', 'breaker', 'hunted']; g.hint = null; clear(); cruise(0.4); const c = ahead('trader', 'mule', 20, 1, 5); D.step(2); g.tgt = c.n; D.step(1); D.cru.wakeLeft(c, c.p.slice()); run(1); D.step(1) }); await shot('hint-ja');
		ok('13. no errors in the console', !errs.length, errs);
		await G.close();
		/* ---- a phone, by touch ---- */
		G = await start(PORT + 1, {width: 844, height: 390}); ({pg, f, errs} = G); await setup(f);
		const Z = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, o = {}; g.settings.touch.show = 'on'; fit0(true); fresh(); g.settings.hints.seen = ['cruise']; const lab = () => g.hudData.touchUI.buttons.find(b => b.act == 'missile').label; clear(); D.step(2); o.out = lab(); const c = meet('smuggler', 'jackal', 3, 1, 2); c.n.wanted = {code: 'X', amount: 1}; D.step(30); o.in = lab(); o.note = g.hudData.target.cb.note; o.text = g.hudData.hint && g.hudData.hint.text; o.at = RiftHUD.hintAt; o.more = g.hudData.hint.more; const b = g.hudData.touchUI.buttons.find(q => q.act == 'missile'); o.b = {x: b.x + b.w / 2, y: b.y + b.h / 2}; return o;
		});
		await shot('phone');
		await pg.mouse.click(Z.at.x + 60, Z.at.y + 60); const gone = await f.evaluate(() => { const g = RiftDebug.game; RiftDebug.step(1); return {hint: g.hint, seen: g.settings.hints.seen.includes('breaker'), look: !!g.touch.look} });
		ok('14. on a phone a tap on the hint puts it away', gone.hint === null && gone.seen && !gone.look, gone);
		await pg.mouse.click(Z.b.x, Z.b.y);
		const Z2 = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(2); return {X: !!D.cru.X(), key: g.hudData.contest && g.hudData.contest.key, msl: g.touch.msl, said: g.msgs.map(m => m.text)} });
		await shot('phone-contest');
		ok('15. by touch: the missile button reads BREAK in cruise and starts it; the prompts and hints name the buttons', Z.out == 'MSL' && Z.in == 'BREAK' && Z.note == 'BREAK: Cruisebreaker' && /lit, BREAK starts it/.test(Z.text) && Z.more == 'More: II' && Z2.X && Z2.key == 'CRUISE' && !Z2.msl, {Z, Z2});
		ok('16. no errors there either', !errs.length, errs);
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await G.close(); done();
})();
