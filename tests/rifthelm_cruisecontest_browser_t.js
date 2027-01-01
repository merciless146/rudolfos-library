/* Rifthelm 0.9.90's cruisebreaker contest, in Chromium (Playwright), from both seats: docs/plan-rifthelm-cruise.md, Part 6.
     node tests/rifthelm_cruisecontest_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8784)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	const hold = async (key, frames) => { await f.evaluate(() => { RiftDebug.game.frozen = true }); await pg.keyboard.down(key); const r = await f.evaluate(n => { RiftDebug.step(n); return 0 }, frames); await pg.keyboard.up(key); return r };
	try {
		/* (these scenes were laid out for a limit that is the plain distance to the nearest surface, and what they check is how ships in
		   cruise see, scan and catch one another, not the limit: so they are flown with the spheres' freeing switched off. The limit
		   itself, and such meetings under it, are checked in rifthelm_noterules_t.js and rifthelm_cruisespheres_browser_t.js) */
		await f.evaluate(() => { RiftScene.SOI.free = 1 });
		await f.evaluate(() => {
			const D = RiftDebug, g = D.game; const h = RiftShips.ships().find(x => x.id == 'corsair'), o = RiftOutfit.stock(h), i = RiftOutfit.layout(h).internal.findIndex(z => z >= 1); o.internal[i] = {id: 'breaker', size: 1, grade: 'C'}; D.useShip('corsair', o);
			D.s.spec = RiftFlight.create(h, {p: D.s.p, q: D.s.q, v: [0, 0, 0]}).spec; window.said = re => g.msgs.map(m => m.text).filter(t => re.test(t)).length;
			window.meet = (role, hull, secs, k, deg, o2) => { g.cruise.on = false; D.cru.K.C.list.length = 0; D.cru.K.C.contests = []; if (D.cru.K.me) D.cru.K.me.X = null; g.npcs.length = 0; g.driveRest = g.breakerRest = 0; g.thrown = null; g.vision = null; D.s.fa = true; g.msgs.length = 0; open0(); cruise(0.4); const c = ahead(role, hull, secs, k, deg, o2); D.step(2); g.tgt = c.n; D.step(1); return c };
			window.aim = dir => { D.s.q = RiftScene.lookRotation(dir, [0, 0, 1]); D.s.w = [0, 0, 0] };
			window.K1 = RiftCruisers;
		});
		/* the attacker, holding it in the ring */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, c = meet('smuggler', 'jackal', 3, 1, 5); c.n.wanted = {code: 'X', amount: 1}; window.c = c; window.n1 = c.n; D.cru.go(); const X = D.cru.X(), v0 = g.cruise.v; X.gives = null; let n = 0; const vs = [];
			for (; n < 200 && g.cruise.on; n++) { aim(X.b); D.step(1, false); vs.push(g.cruise.v / c.v) } D.step(1);
			const H = g.hudData.contest; return {on: !!X, H, held: X.held, m: X.m, same: vs.every(q => Math.abs(q - 1) < 1e-6), v0, W: innerWidth, h: innerHeight, cb: g.hudData.target.cb === undefined, see: c.see};
		});
		await shot('attacker');
		const J = await f.evaluate(() => { const D = RiftDebug, g = D.game, key = k => window.dispatchEvent(new KeyboardEvent(k, {code: 'KeyJ', key: 'j', bubbles: true})); key('keydown'); const heard = RG.pressed('jump'); D.step(1); key('keyup'); D.step(1); return {heard, jump: g.jump, said: said(/^Held by a cruisebreaker: no jump/)} });
		ok('1a. (0.9.118) no jump from within it', J.heard && !J.jump && J.said == 1, J);
		ok('1. the attacker sees the meter, the ring and the marker; both ships go at one speed; held, the meter is theirs', A.on && A.H && A.H.att && A.held && A.m > 0.3 && A.H.ring > 30 && A.H.mark.on && Math.hypot(A.H.mark.x - A.W / 2, A.H.mark.y - A.h / 2) < A.H.ring && A.same && A.cb, A);
		const B = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, X = D.cru.X(), n = n1; let i = 0; while (g.cruise.on && i++ < 900) { aim(X.b); D.step(1, false) } D.step(6);
			const me = D.s, o = {how: X.over, t: X.t, d: V.len(V.sub(n.s.p, me.p)), thrown: !!g.thrown, theirs: n.thrownTill > g.t, fa: me.fa, w: V.len(me.w) * 57.3, wn: V.len(n.s.w) * 57.3, v: g.vision, hull: g.pcs.hull == g.pcs.hullMax, secs: g.thrown && g.thrown.until - g.t, sh: g.pcs.shield, rival: n.rival == D.ME}; return o;
		});
		await shot('thrown');
		ok('2. it wins: both drop together 3 to 5 km apart, both thrown: tumbling at 40 to 90 degrees a second, the view blurred and dark, no harm done', B.how == 'forced' && B.d > 2900 && B.d < 5200 && B.thrown && B.theirs && !B.fa && B.w > 39 && B.w < 91 && B.wn > 39 && B.wn < 91 && B.v.blur > 0.8 && B.v.dark > 0.6 && B.v.conscious && B.hull && B.secs > 3.5 && B.secs < 4.1 && B.rival, B);
		/* keys pressed meanwhile do nothing */
		const w0 = await f.evaluate(() => RiftDebug.s.w.slice()); await pg.keyboard.down('w'); await pg.keyboard.down(';'); const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, k = g.shots.length; D.step(60); return {w: D.s.w.slice(), shots: g.shots.filter(x => x.owner == 'me').length, thrown: !!g.thrown} }); await pg.keyboard.up('w'); await pg.keyboard.up(';');
		const C2 = await f.evaluate(() => { const D = RiftDebug, g = D.game, key = k => window.dispatchEvent(new KeyboardEvent(k, {code: 'KeyC', key: 'c', bubbles: true})); key('keydown'); const heard = RG.pressed('cruise'); D.step(1); key('keyup'); const ch = heard ? g.cruise.charge : 'unheard'; D.step(60 * 4); return {ch, thrown: g.thrown, fa: D.s.fa, w: V.len(D.s.w), v: g.vision, said: said(/^Control regained/), n: n1.thrownTill} });
		ok('3. meanwhile nothing answers: stick, guns or drive; then control comes back, flight assist steadies the ship, and the other comes round too', C.thrown && V0(C.w, w0) < 0.02 && !C.shots && !C2.ch && !C2.thrown && C2.fa && C2.w < 0.1 && C2.v.blur < 0.05 && C2.said == 1 && C2.n === null, {C, C2, w0});
		/* the attacker outflown */
		const E = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, c = meet('smuggler', 'jackal', 3, 1, 5); D.cru.go(); const X = D.cru.X(); X.gives = null; let i = 0; while (g.cruise.on && i++ < 900) { aim(K1.spin(X.b, [0, 0, 1], 0.4)); D.step(1, false) } D.step(1);
			const o = {how: X.over, t: X.t, npcs: g.npcs.length, thrown: !!g.thrown, still: D.cru.K.C.list.includes(c), wait: g.breakerRest - g.t}; g.thrown = null; D.s.fa = true; cruise(0.4); D.step(1); const c2 = ahead('trader', 'mule', 3, 1, 3); D.step(2); g.tgt = c2.n; D.cru.go(); o.no = said(/^Cruisebreaker resting/); return o;
		});
		ok('4. it loses: thrown out of cruise alone, the other goes on; its cruisebreaker rests a minute', E.how == 'escape' && Math.abs(E.t - 8) < 0.1 && !E.npcs && E.thrown && E.still && E.wait > 58 && E.no == 1, E);
		/* the defender: hunted, warned, then the red crosshair */
		const F0 = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; D.cru.CRU.hunts = true; g.P.cargo = {Iron: 3}; const c = window.c = meet('pirate', 'corsair', -4, 1, 0, {breaker: {size: 1, grade: 'C'}, carry: true}); g.tgt = null; D.cru.K.C.meFor = 100; D.cru.K.C.meRest = 0; const t0 = g.t; let warn = null, i = 0;
			while (!D.cru.X() && i++ < 60 * 60) { D.step(1, false); if (warn == null && said(/^Cruisebreaker forming on you/)) warn = g.t } const X = D.cru.X(); if (!X) return {no: true, st: c.state, ready: c.ready, m: g.msgs.map(q => q.text)}; const at = g.t; D.step(50); const H = g.hudData.contest;
			return {warn: at - warn, H, m: X.m, mine: X.mine, dist: V.len(V.sub(c.p, D.s.p)) / g.cruise.v, said: said(/^Cruisebreaker on you/)};
		});
		await shot('defender');
		ok('5. a pirate after your cargo warns you for three seconds as it forms; then you are told, and see its aim as a crosshair', F0.warn > 2.8 && F0.warn < 3.3 && F0.mine == 'def' && F0.said == 1 && F0.H && !F0.H.att && F0.H.cross && F0.H.yields && F0.H.key == 'C', F0);
		/* steering moves it: turned hard one way, the crosshair slides off */
		const S0 = await f.evaluate(() => { const D = RiftDebug, g = D.game, X = D.cru.X(); c.puppet = (Y, o) => { o.f = o.f }; const cr = () => { const q = g.hudData.contest.cross; return Math.hypot(q.x - innerWidth / 2, q.y - innerHeight / 2) }, a = cr(); for (let i = 0; i < 160; i++) { const B = RiftRender.basis(D.s.q); aim(K1.turnTo(RiftFlight.forward(D.s), B.r, 0.006)); D.step(1, false) } D.step(1); return {a, b: cr(), ring: g.hudData.contest.ring, held: X.held} });
		ok('6. steering away slides the crosshair out of the ring, and the meter turns', S0.b > S0.a && S0.b > S0.ring && !S0.held, S0);
		await hold('c', 40);
		const Y = await f.evaluate(() => { const D = RiftDebug, g = D.game, n = c.n || g.npcs[0], m = g.npcs[0]; return {on: g.cruise.on, thrown: g.thrown, there: g.npcs.length, d: m && V.len(V.sub(m.s.p, D.s.p)), behind: m && V.dot(V.norm(V.sub(m.s.p, D.s.p)), RiftFlight.forward(D.s)), theirs: m && m.thrownTill, rest: g.driveRest - g.t, fa: D.s.fa, said: said(/^You gave in/)} });
		ok('7. holding the cruise key half a second yields: both out together, clean, it behind you, and your drive rests', !Y.on && !Y.thrown && Y.there == 1 && Y.d > 2500 && Y.d < 5600 && !(Y.theirs > 0) && Y.rest > 8 && Y.fa && Y.said == 1, Y);
		/* past the notch */
		const N0 = await f.evaluate(() => { const D = RiftDebug, g = D.game; const c = window.c = meet('pirate', 'corsair', -4, 1, 0, {breaker: {size: 1, grade: 'C'}, carry: true}); const X = K1.begin(D.cru.K.C, c, D.cru.K.me, {skill: 1}); D.cru.begun(X); X.m = 0.8; c.puppet = (Y, o) => { o.f = K1.turnTo(o.f, Y.b, 1) }; D.step(1); return {y: g.hudData.contest.yields} });
		await hold('c', 40);
		const N1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, on = g.cruise.on, late = said(/^Too late to yield/); let i = 0; while (g.cruise.on && i++ < 200) D.step(1, false); D.step(1); return {on, late, thrown: !!g.thrown, forced: said(/^Forced out of cruise/), rest: g.driveRest - g.t} });
		ok('8. past the notch it is too late: the key does nothing, and losing throws both', !N0.y && N1.on && N1.late == 1 && N1.thrown && N1.forced == 1 && N1.rest > 8, {N0, N1});
		/* and slipping it */
		const Z = await f.evaluate(() => { const D = RiftDebug, g = D.game; const c = meet('pirate', 'corsair', -4, 1, 0, {breaker: {size: 1, grade: 'C'}, carry: true}); const X = K1.begin(D.cru.K.C, c, D.cru.K.me, {skill: 1}); D.cru.begun(X); c.puppet = (Y, o) => { o.f = K1.spin(Y.b, [0, 0, 1], 0.3) }; let i = 0; while (!X.over && i++ < 900) D.step(1, false); D.step(2); return {how: X.over, on: g.cruise.on, thrown: g.thrown, list: D.cru.K.C.list.includes(c), npcs: g.npcs.length, rest: D.cru.K.C.meRest - D.cru.K.C.t, said: said(/^You slipped it/), contest: g.hudData.contest} });
		ok('9. slipped, you stay in cruise, it is gone, and nothing hunts you for two minutes', Z.how == 'escape' && Z.on && !Z.thrown && !Z.list && !Z.npcs && Z.rest > 110 && Z.said == 1 && Z.contest === null, Z);
		/* the marks are where things are, whatever the HUD's size (Settings) */
		const Q = await f.evaluate(() => {
			const D = RiftDebug, H = RiftHUD, size = H.OPT.size, seen = [], h = {att: true, m: 0.2, left: 20, notch: 0.75, held: false, ring: 60, them: 'x', stance: 'hostile', key: 'C', yields: false, hold: 0, mark: {x: 900, y: 500, on: true}};
			const cv = document.createElement('canvas'); cv.width = 1360; cv.height = 760; const c = cv.getContext('2d'), arc = c.arc.bind(c), mt = c.moveTo.bind(c); c.arc = (x, y, r, ...a) => { const m = c.getTransform(); if (Math.abs(r - 60) < 1e-6) seen.push(['ring', m.a * x + m.e, m.d * y + m.f, m.a * r]); arc(x, y, r, ...a) }; c.moveTo = (x, y) => { const m = c.getTransform(); if (x == 884 && y == 491) seen.push(['mark', m.a * x + m.e, m.d * y + m.f]); mt(x, y) };
			for (const k of [1, 1.5]) { H.setOptions(Object.assign({}, H.OPT, {size: k})); H.draw(c, 1360, 760, Object.assign({}, D.game.hudData, {contest: h}), 1) } H.setOptions(Object.assign({}, H.OPT, {size})); return seen;
		});
		ok('10. the ring and the marker are where the ship is at any HUD size', Q.length == 4 && JSON.stringify(Q.slice(0, 2)) == JSON.stringify(Q.slice(2)) && Q[0][1] == 680 && Q[0][2] == 380, Q);
		/* two of the computer's ships, dropped near you: they fight each other, and it ends */
		const W2 = await f.evaluate(() => {
			const D = RiftDebug, g = D.game; g.cruise.on = false; g.cruise.charge = 0; meet('trader', 'caravel', 3, 1, 5); g.cruise.on = false; D.cru.K.C.list.length = 0; D.s.v = [0, 0, 0]; g.throttle = 0; g.tgt = null; if (D.cru.K.me) D.cru.K.me.X = null;
			const p = V.add(D.s.p, [0, 9000, 0]), far = {name: 'far', p: V.add(p, [1e13, 0, 0]), stop: 1}, mk = (role, hull, dx, b) => D.cru.spawn({role, p: V.add(p, [dx, 0, 0]), f: [1, 0, 0], v: 5e5, thr: 0.1, from: far, to: far, breaker: b || null, carry: false}, hull);
			const m = mk('trader', 'caravel', 0), a = mk('pirate', 'corsair', -6e5, {size: 2, grade: 'B'}), mn = m.n, an = a.n, X = K1.begin(D.cru.K.C, a, m, {skill: 1}); D.cru.end(X, 'forced'); const near = g.npcs.includes(mn) && g.npcs.includes(an), stand = mn.stand, thrown = mn.thrownTill > g.t && an.thrownTill > g.t; let i = 0;
			while (!mn.cs.dead && !an.cs.dead && i++ < 60 * 360) D.step(1, false); return {near, stand, thrown, secs: i / 60, m: [mn.cs.dead, mn.cs.hull], a: [an.cs.dead, !!an.escaped, an.cs.hull]};
		});
		ok('11. two of the computer\'s ships pulled out near you are thrown, then fight each other, the armed merchant too, until one is gone', W2.near && W2.stand && W2.thrown && (W2.m[0] || W2.a[0]) && W2.secs > 20 && W2.secs < 360, W2);
		ok('12. no errors in the console', !errs.length, errs);
	} catch (e) { ok('the test ran', false, String(e.stack || e)) }
	await close(); done();
})();
const V0 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
