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
			D.step(2, true); g.nav = cs; D.s.p = V.add(cs.pos, V.mul(cs.at.up, 9000)); D.s.v = [0, 0, 0]; D.step(3, true); D.requestDock(); const far = g.msgs.slice(-1)[0].text;
			g.tgt = null; const T = g.hudData.target;
			return {cs: true, name: cs.name, radii: d, nav: D.instList ? true : true, far, docked: g.docked, T: T && {name: T.name, kind: T.kind, dock: T.dock && T.dock.line1, wire: T.wire}} });
		ok('3. launched, it is there: parked 5 radii from the port\'s world, by its name', B.cs && B.name == 'Long Winter' && Math.abs(B.radii - 5) < 0.01, B);
		ok('4. it is a navigation target, with its picture and what to do: "Go aboard within 3,000 m"', B.T && B.T.name == 'Long Winter' && B.T.kind == 'your fleet carrier' && /Go aboard within 3,000 m/.test(B.T.dock) && !!B.T.wire, B.T && {name: B.T.name, kind: B.T.kind, dock: B.T.dock, wire: !!B.T.wire});
		ok('5. N from 8 km away is refused, saying how near and how slow', !B.docked && /Go aboard within 3,000 m of Long Winter, under 60 m\/s/.test(B.far), B.far);
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs; D.s.p = V.add(cs.pos, V.add(V.mul(cs.at.up, 1500), V.mul(cs.at.fwd, -1500))); D.s.v = V.mul(cs.at.fwd, 200); D.step(1, true); D.requestDock(); const fast = g.msgs.slice(-1)[0].text, d1 = g.docked;
			D.s.v = [0, 0, 0]; D.step(1, true); const cue = g.hudData.target && g.hudData.target.dock && g.hudData.target.dock.line1; g.frozen = false; D.requestDock(); return {fast, d1, cue, docked: g.docked, aboard: g.aboard, said: g.msgs.slice(-1)[0].text} });
		await sleep(500); await shot('deck');
		const Dk = await f.evaluate(() => { const r = document.getElementById('port'); return {open: !r.hidden, name: (r.querySelector('.pt-name b') || {}).textContent, rows: [...r.querySelectorAll('#crHold tbody tr')].map(t => t.textContent.replace(/\s+/g, ' ').trim()), bar: !!r.querySelector('.pt-bar'), launch: !!r.querySelector('[data-act="launch"]')} });
		ok('6. within 3 km but at 200 m/s it is refused; slowed, the target panel says "Press N to go aboard", and N takes you aboard', !C.d1 && /under 60 m\/s/.test(C.fast) && C.cue == 'Press N to go aboard' && C.docked && C.aboard && C.said == 'Aboard Long Winter.', C);
		ok('7. aboard: its own screen, not a port\'s: its name, its hold\'s rows, a way out; no market, no yard', Dk.open && Dk.name == 'Long Winter' && Dk.rows.length == 3 && /Iron0 t1,200 t/.test(Dk.rows.join('|')) && !Dk.bar && Dk.launch, Dk);
		await f.click('#crHold [data-act="crload"][data-g="Machinery"]'); await sleep(150); await f.click('#crHold [data-act="crunload"][data-g="Iron"]'); await sleep(150);
		const E1 = await f.evaluate(() => { const g = RiftDebug.game; return {hold: g.P.carrier.hold, cargo: g.P.cargo, cost: g.P.cost, stat: document.querySelector('#port .pt-stats').textContent.replace(/\s+/g, ' ')} });
		ok('8. goods move both ways aboard, what was paid for them kept: machinery to the carrier, iron back to the ship', E1.hold.Machinery == 900 && !E1.hold.Iron && E1.cargo.Iron == 1200 && !E1.cargo.Machinery && E1.cost.Iron == 1 && /900 \/ 25,000 t/.test(E1.stat), E1);
		const sv = await pg.evaluate(() => { const o = {}; for (const [k, v] of Object.entries(window.SAVES)) o[k] = typeof v == 'string' ? v : JSON.stringify(v); return o });
		ok('9. saved while aboard, the save has the pilot flying beside it (not docked at a port that is not there) and the carrier with its hold', Object.values(sv).some(s => /"Long Winter"/.test(s) && /"Machinery":900/.test(s)) && !Object.values(sv).some(s => /"docked":true/.test(s)), Object.values(sv).map(s => s.length));
		await f.click('#port [data-act="launch"]'); await sleep(400);
		const L = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(2, true); return {docked: g.docked, aboard: g.aboard, d: V.len(V.sub(D.s.p, g.cs.pos)), port: document.getElementById('port').hidden, said: g.msgs.slice(-1)[0].text} });
		ok('10. launched from it: flying again, under a kilometre off its deck', !L.docked && !L.aboard && L.d < 1000 && L.d > 300 && L.port && /Launched from Long Winter/.test(L.said), L);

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
