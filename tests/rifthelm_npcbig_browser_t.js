/* Rifthelm: the computer's big ships (docs/plan-rifthelm-big-ships.md, Part 8): flown by their helm in a fight, firing
   worked-out turrets. On only with `big` in the address until Part 9 is done.
     node tests/rifthelm_npcbig_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const g = await start(+(process.argv[2] || 8941), {width: 1200, height: 720}, '&big'), f = g.f;
	try {
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game; open0(); g.npcs.length = 0; D.useShip('kestrel'); D.s.p = D.s.p.map((v, i) => v + (i == 2 ? 4e7 : 0)); D.s.v = [0, 0, 0]; D.step(2);
			/* (a worked-out shot lands in the step it is fired, so it is counted on its gun; any other kind of shot flies, and is seen in space) */
			window.TALLY = id => { const n = g.npcs.find(x => x.id == id), sum = k => n.cs.load.guns.reduce((a, x) => a + (x[k] || 0), 0), s0 = sum('worked'), h0 = sum('hits'), t = {worked: 0, hit: 0, other: 0}; return {t, see: () => { t.worked = sum('worked') - s0; t.hit = sum('hits') - h0; for (const p of g.shots) if (p.owner == id && !p.seen) { p.seen = true; if (!p.worked && !p.homing && !p.target) t.other++ } }} };
			window.FLY = (secs, each) => { for (let i = 0; i < secs * 60; i++) { if (each) each(i); D.step(1, false) } };
			D.placeShips([{ship: 'reaver', range: 6000}]); const n = g.npcs[0]; window.N = n; const reach = Math.max(...n.cs.load.guns.map(x => RiftCombat.WEAPONS[x.kind]).filter(w => !w.homing).map(w => w.range));
			g.pcs.shield = g.pcs.shieldMax = 1e7; let T = TALLY(n.id), far = 0; const dist = []; FLY(45, i => { D.s.v = [0, 0, 0]; g.pcs.shield = 1e7; T.see(); if (i == 30 * 60) { far = T.t.worked; T = TALLY(n.id) } if (i % 60 == 0) dist.push(Math.round(V.len(V.sub(n.s.p, D.s.p)))) }); D.step(1);
			return {size: n.ship.size, big: D.npcBig(n), reach, want: Math.round(reach * D.NPCBIG.at), dist, t: T.t, box: (g.hudData.damage || []).filter(l => !l.out).map(l => l.who), name: n.name, foe: n.foe === 'me' || !!n.foe} });
		ok('1. a Large pirate that attacks closes to the range its guns hit at and holds there (not a fighter\'s passes)', a.big && a.dist[0] > 5000 && Math.abs(a.dist.at(-1) - a.want) < a.want * 0.35 && Math.abs(a.dist.at(-8) - a.want) < a.want * 0.5, a);
		ok('2. its guns are worked-out turrets: every shot of them, and once it holds its range about half land on a ship that holds still (its shorter guns are near the end of their reach there; the chance is the game\'s own, so the limit is set well under it)', a.t.worked > 20 && a.t.other == 0 && a.t.hit / a.t.worked > 0.35, a.t);
		ok('3. what it does to the pilot is in the damage box under its name', a.box.includes(a.name), a.box);
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game, n = N, T = TALLY(n.id); let ang = 0; FLY(40, i => { ang += 250 / 450 / 60; const fw = RiftFlight.forward(n.s), up = RiftRender.basis(n.s.q).u, rt = RiftRender.basis(n.s.q).r; D.s.p = V.add(n.s.p, V.add(V.mul(rt, 450 * Math.cos(ang)), V.mul(up, 450 * Math.sin(ang)))); D.s.v = V.add(n.s.v, V.add(V.mul(rt, -250 * Math.sin(ang)), V.mul(up, 250 * Math.cos(ang)))); g.pcs.shield = 1e7; T.see() }); return T.t });
		ok('4. a small ship that comes in close and keeps moving is seldom hit', b.worked > 10 && b.hit / b.worked < 0.3 && b.hit / b.worked < a.t.hit / a.t.worked / 2, b);
		const c = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; D.s.p = D.s.p.map((v, i) => v + (i == 0 ? 60000 : 0)); D.step(2); D.placeShips([{ship: 'reaver', range: 9000}, {ship: 'warden', range: 14000}]); const [x, y] = g.npcs; y.s.p = V.add(x.s.p, V.mul(RiftFlight.forward(x.s), 7000)); y.pos = y.s.p; x.s.v = [0, 0, 0]; y.s.v = [0, 0, 0]; x.rival = y; y.rival = x;   /* (7 km apart, whatever way each was put down) */
			const Tx = TALLY(x.id), Ty = TALLY(y.id), h0 = [x.cs.shield + x.cs.hull, y.cs.shield + y.cs.hull], d0 = V.len(V.sub(x.s.p, y.s.p)); const worst = [0, 0]; FLY(60, () => { Tx.see(); Ty.see(); worst[0] = Math.max(worst[0], h0[0] - (x.cs.shield + x.cs.hull)); worst[1] = Math.max(worst[1], h0[1] - (y.cs.shield + y.cs.hull)) });
			return {big: [D.npcBig(x), D.npcBig(y)], d0: Math.round(d0), d1: Math.round(V.len(V.sub(x.s.p, y.s.p))), x: Tx.t, y: Ty.t, lost: worst.map(Math.round), dead: [x.cs.dead, y.cs.dead]} });
		ok('5. two big ships of the computer\'s close on each other and fight with worked-out turrets, each hurting the other', c.big.every(Boolean) && c.d1 < c.d0 && c.x.worked > 10 && c.y.worked > 10 && c.x.other + c.y.other == 0 && c.x.hit > 10 && c.y.hit > 10 && c.lost[0] > 0 && c.lost[1] > 0, c);
		const d = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; D.pirates(1); const n = g.npcs[0]; const T = TALLY(n.id); FLY(30, () => { D.s.v = [0, 0, 0]; g.pcs.shield = 1e7; T.see() }); return {size: n.ship.size, big: D.npcBig(n), t: T.t} });
		ok('6. a small pirate flies and fires as it always has', !d.big && d.t.worked == 0 && d.t.other > 0, d);
		ok('7. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
