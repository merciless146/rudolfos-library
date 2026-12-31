/* Rifthelm 0.9.100: a pilot's own fleet carrier in the game, in Chromium (Playwright): docs/plan-rifthelm-carriers.md,
   Part 3, items 2, 3 (as built: taken aboard with N) and 7.
     node tests/rifthelm_carrierdeck_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8783)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		/* back in port, rich, with goods aboard: the shipyard's card */
		await f.evaluate(() => { const D = RiftDebug, g = D.game, m = RiftFactions.byId(g.P.origin); g.frozen = false; D.useShip('caravel'); g.P.wallet[m.currency.code] = 1e12; g.P.cargo = {Iron: 1200, Machinery: 900, Food: 300}; g.P.cost = {Iron: 1, Machinery: 2, Food: 3}; D.dock() });
		await sleep(600); await f.click('#port [data-screen="shipyard"]'); await sleep(300);
		const none = await f.evaluate(() => ({cs: !!RiftDebug.game.cs, hold: !!document.querySelector('#crCard [data-act="crloadall"]')}));
		await f.fill('#port [data-name="~carrier"]', 'Long Winter'); await f.click('#crCard [data-act="crbuy"]'); await sleep(300);
		await f.click('#crCard [data-act="crload"][data-g="Iron"]'); await sleep(200);
		const A = await f.evaluate(() => { const g = RiftDebug.game, c = g.P.carrier; return {name: c && c.name, hold: c && c.hold, cargo: g.P.cargo, rows: document.querySelectorAll('#crCard .pt-table tbody tr').length, world: c && c.at.world} });
		ok('1. before one is owned there is none in the system and no hold to load', !none.cs && !none.hold, none);
		ok('2. bought at the yard, its hold is loaded there from the ship: 1,200 t of iron go aboard', A.name == 'Long Winter' && A.hold.Iron == 1200 && !A.cargo.Iron && A.cargo.Machinery == 900 && A.rows == 3 && !!A.world, A);
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(500);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs; if (!cs) return {cs: false}; const w = D.scene.bodies.find(b => b.name == cs.at.world), d = V.len(V.sub(cs.pos, w.pos)) / w.radius;
			D.step(2, true); g.nav = cs; D.s.p = V.add(cs.pos, V.mul(cs.at.up, 13000)); D.s.v = [0, 0, 0]; D.step(3, true); D.requestDock(); const far = g.msgs.slice(-1)[0].text;
			g.tgt = null; const T = g.hudData.target;
			return {cs: true, name: cs.name, radii: d, nav: D.instList ? true : true, far, docked: g.docked, T: T && {name: T.name, kind: T.kind, dock: T.dock && T.dock.line1, wire: T.wire}} });
		ok('3. launched, it is there: parked 5 radii from the port\'s world, by its name', B.cs && B.name == 'Long Winter' && Math.abs(B.radii - 5) < 0.01, B);
		ok('4. it is a navigation target, with its picture and what to do: "Ask for a pad within 10.0 km"', B.T && B.T.name == 'Long Winter' && B.T.kind == 'your fleet carrier' && /Ask for a pad within 10/.test(B.T.dock) && !!B.T.wire, B.T && {name: B.T.name, kind: B.T.kind, dock: B.T.dock, wire: !!B.T.wire});
		ok('5. N from 12 km away is refused, saying how near to come', !B.docked && /Ask Long Winter for a pad within 10/.test(B.far), B.far);
		/* (2026-12-26, plan-rifthelm-drydock-sectors Part 9) by pad: N within 10 km gives a Large ship a main pad; it is flown down onto it */
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up; D.s.p = V.add(cs.pos, V.add(V.mul(up, 1500), V.mul(cs.at.fwd, -1500))); D.s.v = [0, 0, 0]; D.step(1, true); g.msgs.length = 0; D.requestDock(); const said = g.msgs.slice(-1)[0].text, cl = g.clearance && Object.assign({}, g.clearance), pad = D.carrierPad(cl.pad);
			D.step(1, true); const cue0 = g.hudData.target && g.hudData.target.dock && Object.assign({}, g.hudData.target.dock);
			/* over the pad, level, nose along the berth, but fast: not yet */
			D.s.q = RiftScene.lookRotation(cs.at.fwd, up); D.s.p = V.add(pad.pos, V.mul(up, 50)); D.s.v = V.mul(up, -45); D.s.w = [0, 0, 0]; D.carrierStep(); const fast = {docked: g.docked, why: cs.touch && cs.touch.why};
			/* across the berth: not yet */
			D.s.v = V.mul(up, -5); D.s.q = RiftScene.lookRotation(cs.at.right, up); D.carrierStep(); const across = {docked: g.docked, why: cs.touch && cs.touch.why};
			D.s.q = RiftScene.lookRotation(cs.at.fwd, up); g.frozen = false; D.carrierStep();
			return {said, cl, kind: pad.kind, cue0, fast, across, docked: g.docked, aboard: g.aboard, last: g.msgs.slice(-1)[0].text, lamps: (g.lampsShown || []).filter(l => l.what == 'pad').length} });
		await sleep(500); await shot('deck');
		const Dk = await f.evaluate(() => { const r = document.getElementById('port'); return {open: !r.hidden, name: (r.querySelector('.pt-name b') || {}).textContent, rows: [...r.querySelectorAll('#crHold tbody tr')].map(t => t.textContent.replace(/\s+/g, ' ').trim()), bar: [...r.querySelectorAll('.pt-bar [data-cscr]')].map(x => x.textContent.trim()).join(), launch: !!r.querySelector('[data-act="launch"]')} });
		ok('6. within 10 km N gives the Large ship a main pad ("clearance granted, main pad 1"); over it too fast, or lying across the berth, it is not down; slow, level and along the berth, the clamps lock and you are aboard', /Long Winter: clearance granted, main pad 1\. Set her down along the berth, under 20 m\/s/.test(C.said) && C.cl.port == 'carrier' && C.cl.pad == 1 && C.kind == 'main' && /^Main pad 1/.test(C.cue0.line1) && !C.fast.docked && C.fast.why == 'fast' && !C.across.docked && C.across.why == 'along' && C.docked && C.aboard && C.last == 'Down on main pad 1: the clamps lock. Aboard Long Winter.', C);
		ok('7. aboard: its own screen, not a port\'s: its name, its hold\'s rows, a way out; its own Market screen (standard on every carrier), no yard', Dk.open && Dk.name == 'Long Winter' && Dk.rows.length == 3 && /Iron0 t1,200 t/.test(Dk.rows.join('|')) && Dk.bar == 'Deck,Market' && Dk.launch, Dk);
		await f.click('#crHold [data-act="crload"][data-g="Machinery"]'); await sleep(150); await f.click('#crHold [data-act="crunload"][data-g="Iron"]'); await sleep(150);
		const E1 = await f.evaluate(() => { const g = RiftDebug.game; return {hold: g.P.carrier.hold, cargo: g.P.cargo, cost: g.P.cost, stat: document.querySelector('#port .pt-stats').textContent.replace(/\s+/g, ' ')} });
		ok('8. goods move both ways aboard, what was paid for them kept: machinery to the carrier, iron back to the ship', E1.hold.Machinery == 900 && !E1.hold.Iron && E1.cargo.Iron == 1200 && !E1.cargo.Machinery && E1.cost.Iron == 1 && /900 \/ 25,000 t/.test(E1.stat), E1);
		/* (2026-12-31, red on GitHub twice: a save asked for while another is under way follows it, up to a second later, and the machinery's was read
		   before it was written: the game says when it has none left to write) */
		let idle = false; for (let i = 0; i < 150 && !idle; i++) { idle = await f.evaluate(() => !RiftDebug.game.saving && !RiftDebug.game.savePending); if (!idle) await sleep(100) }
		const sv = await pg.evaluate(() => { const o = {}; for (const [k, v] of Object.entries(window.SAVES)) o[k] = typeof v == 'string' ? v : JSON.stringify(v); return o });
		ok('9. saved while aboard, the save has the pilot flying beside it (not docked at a port that is not there) and the carrier with its hold', Object.values(sv).some(s => /"Long Winter"/.test(s) && /"Machinery":900/.test(s)) && !Object.values(sv).some(s => /"docked":true/.test(s)), {idle, sizes: Object.values(sv).map(s => s.length), carrier: (/"carrier":.{0,500}/.exec(sv['rifthelm-pilot-1'] || '') || [])[0]});
		await f.click('#port [data-act="launch"]'); await sleep(400);
		const L = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(2, true); return {docked: g.docked, aboard: g.aboard, d: V.len(V.sub(D.s.p, g.cs.pos)), port: document.getElementById('port').hidden, said: g.msgs.slice(-1)[0].text, cl: g.clearance, free: D.carrierAtc().pads.every(p => !p.who)} });
		ok('10. launched from it: flying again, lifted off its pad, under a kilometre off its deck, the pad given up', !L.docked && !L.aboard && L.d < 1000 && L.d > 150 && L.port && /Launched from Long Winter/.test(L.said) && L.cl == null && L.free, L);
		/* (plan Part 9) who is given which pad, in the game: an X-Large ship a main pad, a Small one an auxiliary pad, a capital ship none; the pads' lamps */
		if (process.argv[3]) { await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up; D.useShip('seeker'); D.s.p = V.add(cs.pos, V.add(V.mul(up, 1150), V.mul(cs.at.fwd, -150))); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(up, -1), cs.at.fwd); g.nav = cs; D.requestDock(); D.step(3, true) }); await shot('deck-pads') }
		const Pd = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up, out = {}, ask = id => { D.useShip(id); g.clearance = null; for (const p of D.carrierAtc().pads) { p.who = null; p.docked = false } D.s.p = V.add(cs.pos, V.mul(up, 2500)); D.s.v = [0, 0, 0]; g.msgs.length = 0; D.requestDock(); return {size: D.ship.size, cl: g.clearance && Object.assign({}, g.clearance), said: g.msgs.slice(-1)[0].text} };
			out.xl = ask('leviathan'); out.cap = ask('bastion'); out.small = ask('seeker');
			const pad = D.carrierPad(out.small.cl.pad); out.kind = pad.kind; D.step(2, true); const L = (g.lampsShown || []).filter(l => l.what == 'pad'); out.lamps = {n: L.length, mine: L.filter(l => l.pad == pad.n && l.col[1] > 0.9).length, green: L.filter(l => l.col[1] > 0.9).length, red: L.filter(l => l.col[0] > 0.9).length};
			D.carrierAtc().pads[0].who = 'w1'; D.carrierAtc().pads[0].docked = true; D.step(2, true); out.red = (g.lampsShown || []).filter(l => l.what == 'pad' && l.col[0] > 0.9).length;
			/* down on the auxiliary pad, any way round */
			D.s.q = RiftScene.lookRotation(cs.at.right, up); D.s.p = V.add(pad.pos, V.mul(up, 25)); D.s.v = V.mul(up, -4); g.frozen = false; D.carrierStep(); out.docked = g.docked; out.last = g.msgs.slice(-1)[0].text; return out });
		await sleep(400); await shot('deck-aux');
		ok('10a. an X-Large ship is given a main pad, a capital ship none ("no pad for a capital ship"), a Small ship an auxiliary pad', Pd.xl.size == 'XL' && Pd.xl.cl && Pd.xl.cl.pad <= 2 && /main pad/.test(Pd.xl.said) && Pd.cap.size == 'Capital' && !Pd.cap.cl && /no pad for a capital ship/.test(Pd.cap.said) && Pd.small.cl && Pd.small.cl.pad >= 3 && Pd.kind == 'aux' && /auxiliary pad \d\. Set down inside the ring/.test(Pd.small.said), Pd);
		ok('10b. each pad has a lamp at its four corners: green for a free pad and for yours, red for one another ship holds', Pd.lamps.n == 40 && Pd.lamps.mine == 4 && Pd.lamps.green == 40 && Pd.lamps.red == 0 && Pd.red == 4, [Pd.lamps, Pd.red]);
		ok('10c. the Small ship is set down inside its ring and is aboard', Pd.docked && /^Down on auxiliary pad \d: the clamps lock\. Aboard Long Winter\.$/.test(Pd.last), Pd.last);
		await f.click('#port [data-act="launch"]'); await sleep(400);
		await f.evaluate(() => { const D = RiftDebug; D.useShip('caravel'); D.step(2, true) });
		/* (plan Part 9, item 3, and the deck as a solid) the autopilot's deck landing, and what a hull does that flies into the carrier */
		const Ap9 = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up, out = {};
			const land = (id, from, q, taken) => { D.useShip(id); D.ship.autopilot = true; g.clearance = null; g.ap = null; for (const p of D.carrierAtc().pads) { p.who = null; p.docked = false } if (taken) { const p = D.carrierAtc().pads[taken - 1]; p.who = 'w1'; p.docked = true; p.until = Infinity } D.s.p = from; D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; if (q) D.s.q = q; g.frozen = false; g.nav = cs; g.msgs.length = 0;
				D.requestDock(); const pad = g.clearance && g.clearance.pad; D.requestDock(); const ap = g.ap && g.ap.mode, said = g.msgs.map(m => m.text).filter(m => /^Autopilot/.test(m))[0]; let n = 0, vmax = 0, stages = new Set(); while (!g.docked && n < 60 * 300) { D.step(30, false); n += 30; if (g.ap) stages.add(g.ap.stage); vmax = Math.max(vmax, V.len(D.s.v)) }
				const r = {pad, side: pad ? D.carrierPad(pad).side : 0, upDot: V.dot(RiftFlight.toWorld(D.s.q, [0, 1, 0]), up), ap, said, docked: g.docked, secs: n / 60, hull: g.pcs.hull / g.pcs.hullMax, stages: [...stages].join(','), last: g.msgs.slice(-1)[0].text};
				if (g.docked) { document.querySelector('#port [data-act="launch"]').click() } return r };
			out.xl = land('leviathan', V.add(cs.pos, V.add(V.mul(up, 1800), V.mul(cs.at.right, 2500))), RiftScene.lookRotation(cs.at.right, up));
			out.small = land('seeker', V.add(cs.pos, V.add(V.mul(up, 200), V.mul(cs.at.fwd, -2600))));   /* (from astern, level with the tower) */
			out.under = land('caravel', V.add(cs.pos, V.mul(up, -700)));   /* (from under the carrier, to the upper face) */
			out.lower = land('leviathan', V.add(cs.pos, V.add(V.mul(up, 900), V.mul(cs.at.fwd, 300))), null, 1);   /* (the upper main pad taken: from above the carrier, round to the lower face's) */
			return out });
		ok('10d. the autopilot lands on the deck: an X-Large ship from abeam onto a main pad, along its berth; a Small ship from astern onto an auxiliary pad, over the tower; a Large ship from under the carrier, out from beneath it and round; and, the upper main pad taken, an X-Large ship from above the carrier round to the lower face\'s main pad, set down the other way up; each undamaged', ['xl', 'small', 'under', 'lower'].every(k => Ap9[k].ap == 'dock' && Ap9[k].docked && Ap9[k].hull > 0.999) && Ap9.xl.pad == 1 && Ap9.small.pad >= 3 && Ap9.lower.pad == 2 && Ap9.lower.side == -1 && Ap9.lower.upDot < -0.95 && Ap9.xl.upDot > 0.95 && /climb/.test(Ap9.lower.stages) && /^Autopilot: taking her in to main pad \d of Long Winter/.test(Ap9.xl.said) && /climb/.test(Ap9.under.stages) && /descend/.test(Ap9.xl.stages), Ap9);
		const So = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up, K = RiftCarriers, out = {}; D.useShip('seeker'); g.clearance = null; g.ap = null; for (const p of D.carrierAtc().pads) { p.who = null; p.docked = false }
			const pad = D.carrierPad(1), fly = (from, v, secs) => { D.s.p = from; D.s.v = v; D.s.w = [0, 0, 0]; D.s.fa = false; g.throttle = 0; g.msgs.length = 0; const h0 = g.pcs.hull; let minH = 1e9, maxH = -1e9; for (let i = 0; i < secs * 60; i += 6) { D.step(6, false); const h = V.dot(V.sub(D.s.p, pad.pos), up); minH = Math.min(minH, h); maxH = Math.max(maxH, h) } return {minH, maxH, hurt: h0 - g.pcs.hull + (g.pcs.shield != null ? 0 : 0), said: g.msgs.map(m => m.text).filter(m => /Collision/.test(m))[0] || null, docked: g.docked} };
			out.above = fly(V.add(pad.pos, V.mul(up, 400)), V.mul(up, -90), 8);   /* (down onto the deck at 90 m/s, with no pad given) */
			D.useShip('seeker'); out.below = fly(V.add(pad.pos, V.mul(up, -500)), V.mul(up, 90), 9);   /* (up at it from underneath, between the hulls) */
			out.ball = K.hullBall(D.ship.length); D.s.fa = true; return out });
		ok('10e. the carrier is solid: a ship flown down onto its deck at 90 m/s is stopped at it (a collision, never through it), and one flown up at it from underneath never comes out above the deck', So.above.minH > 0 && /Collision with Long Winter at \d+ m\/s/.test(So.above.said || '') && !So.above.docked && So.below.maxH < 0 && /Collision with Long Winter/.test(So.below.said || ''), So);
		await f.evaluate(() => { const D = RiftDebug, g = D.game; D.useShip('caravel'); g.clearance = null; g.ap = null; for (const p of D.carrierAtc().pads) { p.who = null; p.docked = false } D.s.p = V.add(g.cs.pos, V.mul(g.cs.at.up, 2000)); D.s.v = [0, 0, 0]; D.step(2, true) });


		/* the depot: a station claimed in a system in reach, the carrier put there (moving it is the plan's Part 4), its hold full of what the build needs */
		const G1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, T = RiftTravel, Gx = RiftGalaxy, Tr = RiftTrade, m = RiftFactions.byId(g.P.origin); let office = null, target = null;
			for (const s of Gx.starsNear(m.star.x, m.star.y, m.star.z, 30).filter(x => x.kind == 'star')) { const p = T.portFor(s, g.day); if (!p || p.owner != m.id) continue; const c = Co.candidates(Tr.newPlayer(m.id), {star: s, owner: m.id}, g.day, 6, 12)[0]; if (c) { office = {star: s, owner: m.id}; target = c; break } }
			g.P.rep[m.id] = 300; const r = Co.claim(g.P, office, target, 'station', g.day, 6); if (!r.ok) return {why: r.why}; const c = g.P.colonies[0];
			const k = g.P.carrier; k.at = Object.assign({}, k.at, {star: target.id, world: c.world}); k.hold = Object.assign({}, Co.left(c)); k.hold.Gold = 5; g.P.cargo = {}; g.P.cost = {};
			D.go(target); g.npcs = []; const w = D.scene.bodies.find(b => b.name == c.world); D.near(w, 4); D.step(2, true); D.requestDock(); const beacon = g.msgs.slice(-1)[0].text;
			D.s.p = V.add(g.site.pos, [0, 900, 0]); D.s.v = [0, 0, 0]; D.step(2, true); D.requestDock();
			return {cs: !!g.cs, at: g.cs && g.cs.at.world == c.world, beacon, said: g.msgs.slice(-2).map(x => x.text), stage: c.stage, hold: k.hold, need: Object.values(Co.PORTS.station.goods).reduce((a, b) => a + b, 0)} });
		ok('11. parked in the system where you build, N at the constructor hands over from the carrier\'s hold: a station\'s whole 8,000 t in one go, your own hold empty', G1.cs && G1.at && /Beacon down/.test(G1.beacon) && G1.said.some(t => /from Long Winter's hold/.test(t) && /100% built/.test(t)) && G1.stage == 'done' && G1.need == 8000, G1);
		ok('12. what the build did not need stays aboard', JSON.stringify(G1.hold) == '{"Gold":5}', G1.hold);
		ok('13. no errors in the page', errs.length == 0, errs);
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
