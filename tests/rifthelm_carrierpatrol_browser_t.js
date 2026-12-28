/* Rifthelm: the security patrols about a pilot's fleet carrier in the game, in Chromium (Playwright): patrols.js, play.js
   carrierGuard, guardStep (docs/plan-rifthelm-carriers.md Part 5, item 1).
     node tests/rifthelm_carrierpatrol_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8651)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel;
			window.guards = () => g.npcs.filter(n => n.watch && !n.cs.dead); window.dist = (a, b) => V.len(V.sub(a, b)); window.last = n => g.msgs.slice(-(n || 1)).map(m => m.text);
			window.park = (star, world) => { g.P.carrier = {name: 'Long Winter', at: {star: star.id, p: [star.x, star.y, star.z], port: 'orbital', name: star.name, world: world || null}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {}, hold: {Fuel: 3000}, cost: {}, fuel: 0} };
			g.frozen = true; g.cruise.on = false; g.P.bounties = {}; });
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, home = g.star; window.HOME = home; const none = guards().length; g.day = Math.floor(g.day) + 0.2; park(home, g.port.world); if (!g.P.carrier) return {no: true}; D.go(home); D.step(2, true); const L = guards(), cs = g.cs;
			return {none, cs: !!cs, n: L.length, own: L.every(n => n.faction == g.port.owner), names: L.map(n => n.name), far: L.map(n => dist(n.s.p, cs.pos)), port: g.npcs.filter(n => n.role == 'patrol' && !n.watch).length, stance: L.map(n => D.stanceOf(n))} });
		ok('1. the carrier parked in the pilot\'s capital\'s system, two or three of that power\'s ships fly about it, 4 to 6.5 km off, besides the port\'s own patrol; without a carrier there were none', A.cs && A.none == 0 && A.n >= 2 && A.n <= 3 && A.own && A.far.every(d => d > 4000 && d < 6600) && A.port >= 1, A);
		ok('2. to an honest pilot they are friends', A.stance && A.stance.every(x => x == 'friend'), A.stance);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs; g.npcs = guards(); D.s.p = V.add(cs.pos, V.mul(cs.at.up, 2500)); D.s.v = [0, 0, 0]; const a0 = guards().map(n => n.watch.a); let lo = 1e9, hi = 0; for (let i = 0; i < 90; i++) { D.step(60, false); for (const n of guards()) { const d = dist(n.s.p, cs.pos); lo = Math.min(lo, d); hi = Math.max(hi, d) } } D.step(1, true);
			return {n: guards().length, moved: guards().map((n, i) => Math.abs(n.watch.a - a0[i])), lo, hi, hull: g.pcs.hull / g.pcs.hullMax} });
		ok('3. they go round it: in a minute and a half of flight each is on to another point of its round, between 2 and 9 km off it', B.n == A.n && B.moved.every(m => m > 1) && B.lo > 2000 && B.hi < 9000 && B.hull == 1, B);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, n = guards()[0], back = V.norm(V.sub(n.s.p, g.cs.pos)); D.s.p = V.add(n.s.p, V.add(V.mul(back, 260), V.mul(g.cs.at.up, 60))); D.s.q = RiftScene.lookRotation(V.norm(V.sub(g.cs.pos, D.s.p)), g.cs.at.up); D.s.v = [0, 0, 0]; g.tgt = n; D.step(1, true) }); await shot('patrol');
		/* pirates come: the patrol goes for them, and is back on its round after */
		const E = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs; D.s.p = V.add(cs.pos, V.mul(cs.at.up, 9000)); D.s.v = [0, 0, 0]; const w = guards()[0], gang = RiftFactions.minors().find(m => m.type == 'criminal');
			D.place([{role: 'pirate', faction: gang.id, ship: RiftShips.hull('seeker'), where: 'arrival', range: 1, ai: 'attack'}]); const p = g.npcs[g.npcs.length - 1]; p.s.p = V.add(w.s.p, V.mul(cs.at.fwd, 3000)); p.pos = p.s.p; D.step(150, false); const on = guards().filter(n => n.foe == p).length; p.cs.dead = true; g.npcs = g.npcs.filter(n => n != p); D.step(120, false);
			return {on, after: guards().every(n => !n.foe && n.ai.mode == 'patrol'), n: guards().length} });
		ok('4. a pirate near it is gone for; with it down they take up their round again', E.on >= 1 && E.after && E.n == A.n, E);
		/* aboard: the deck says so */
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs; D.s.p = V.add(cs.pos, V.mul(cs.at.up, 2500)); D.requestDock(); const pad = D.carrierPad(g.clearance.pad); D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 25)); D.s.v = V.mul(pad.up, -4); D.carrierStep(); return {docked: g.docked, text: (document.getElementById('crPatrol') || {}).textContent} });
		ok('5. aboard, its deck says whose security patrols here', C.docked && /^Patrolled by the security of .+, as its stations are\./.test(C.text) && /never attacked/.test(C.text), C);
		await sleep(200); await shot('patrol-deck'); await f.click('#port [data-act="launch"]'); await sleep(200);
		/* it moves within the system while the pilot is there: the watch goes with it */
		const M = await f.evaluate(() => { const D = RiftDebug, g = D.game, old = guards(), was = g.cs.pos.slice(), w2 = D.scene.bodies.find(b => b.kind == 'planet' && b.name != g.P.carrier.at.world); g.frozen = true; D.s.p = V.add(was, V.mul(g.cs.at.up, 3000));
			g.P.carrier.move = {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], name: g.star.name, world: w2.name, at: g.day - 0.001, fuel: 1, local: true}; D.carrierMoveStep(); const now = guards();
			const r = {moved: dist(g.cs.pos, was) > 1e4, n: now.length, by: now.map(n => dist(n.s.p, g.cs.pos)), leaving: old.filter(n => n.leaving && !n.watch).length, old: old.length};
			D.s.p = V.add(g.cs.pos, V.mul(g.cs.at.up, 3000)); D.step(3, true); r.left = g.npcs.filter(n => n.leaving).length; return r });
		ok('6. moved to another world, it has a watch there, and those of the old place stand down and are gone once the pilot is', M.moved && M.n >= 2 && M.by.every(d => d < 6600) && M.leaving == M.old && M.left == 0, M);
		/* wanted */
		const W = await f.evaluate(() => { const D = RiftDebug, g = D.game, n = guards()[0], code = RiftFactions.byId(n.faction).currency.code; g.npcs = guards(); g.P.bounties = {[code]: 5000}; const st = D.stanceOf(n); D.step(120, false); const on = guards().some(n => n.foe == D.ME); g.P.bounties = {}; return {st, on} });
		ok('7. to a pilot that power wants they are hostile, and come for them', W.st == 'hostile' && W.on, W);
		/* lawless */
		const L = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel; let wild = null; for (const m of RiftFactions.majors()) { wild = RiftGalaxy.starsNear(m.star.x, m.star.y, m.star.z, 30).slice(-300).find(s => { const o = T.ownerOf(s, g.day); return !o.owner && !o.contested && !s.heart && !T.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length }); if (wild) break }
			park(wild, RiftGalaxy.system(wild).planets[0].name); D.go(wild); D.step(2, true); const n = guards().length, cs = !!g.cs; g.npcs = []; const c = g.cs; D.s.p = V.add(c.pos, V.mul(c.at.up, 2500)); D.s.v = [0, 0, 0]; D.requestDock(); const pad = D.carrierPad(g.clearance.pad); D.s.q = RiftScene.lookRotation(c.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 25)); D.s.v = V.mul(pad.up, -4); D.carrierStep();
			return {n, cs, text: (document.getElementById('crPatrol') || {}).textContent} });
		ok('8. parked in space no power holds it has none, and its deck says so', L.cs && L.n == 0 && /^None: no power keeps the peace in this space/.test(L.text), L);
		ok('9. no errors', !errs.length, errs);
	} catch (e) { ok('ran to its end', false, String(e.stack || e)) }
	await close(); done();
})();
