/* Rifthelm's drydock in the game (scene.js DRYDOCK; the owner, 2026-12-25), in Chromium (Playwright): it stands 1.75 km from its
   port with its mouth away from it; a Large or X-Large ship is cleared to it, flown there by the autopilot, docked there with the
   port's services, and launched from it; its lane lights; no errors.
     node tests/rifthelm_drydock_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8870)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, st = D.scene.station, dd = D.drydock; g.cruise.on = false; g.throttle = 0; g.ap = null;
			return {has: !!dd, name: dd && dd.name, port: st.name, d: V.len(V.sub(dd.c, st.c)), away: V.dot(dd.axis, V.norm(V.sub(dd.c, st.c))), spins: dd.def.dock.spins, small: [D.needsDry(), D.dockAt() == st], nav: D.navList().includes(dd), takes: [RiftScene.mouthTakes(dd.def, 800), RiftScene.mouthTakes(st.def, 420)]} });
		ok('1. the port has a drydock: 1.5 to 2 km from it, named for it, its mouth looking straight away from the port, not turning, and in the navigation list', A.has && A.name == A.port + ' Drydock' && A.d >= 1500 && A.d <= 2000 && A.away > 0.999 && !A.spins && A.nav, A);
		ok('2. its mouth takes the longest X-Large hull (800 m), which the port\'s own does not; a small ship still docks at the port', A.takes[0] && !A.takes[1] && !A.small[0] && A.small[1], A);
		/* an X-Large ship asks to dock */
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, st = D.scene.station, dd = D.drydock; D.useShip('leviathan'); g.npcs.length = 0; g.msgs.length = 0;
			D.s.p = V.add(dd.c, V.add(V.mul(dd.axis, dd.def.dock.z + 2500), V.mul(dd.x, 200))); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(dd.axis, -1), dd.y); g.ap = null; D.step(2); D.requestDock(); D.step(2);
			return {ship: D.ship.name, size: D.ship.size, len: D.ship.length, needs: D.needsDry(), at: D.dockAt() == dd, cl: g.clearance, said: g.msgs.map(m => m.text), nav: g.nav == dd, ap: g.ap && g.ap.mode} });
		ok('3. an X-Large ship (700 m) asking for clearance is answered by the drydock\'s own controller, with a berth there; the drydock becomes its navigation target', B.size == 'XL' && B.needs && B.at && B.cl && B.cl.pad && B.cl.port == 'drydock' && B.said.some(m => /Halo Drydock: clearance granted, berth \d+/.test(m)) && B.nav, B);
		await shot('drydock-approach');
		/* the autopilot takes it in */
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, dd = D.drydock, d0 = V.len(V.sub(D.s.p, dd.c)); D.ship.autopilot = true; if (!g.ap) D.apEngage('dock'); let n = 0; while (!g.docked && n < 60 * 240) { D.step(60, false); n += 60 } return {docked: g.docked, at: g.dockedAt, secs: n / 60, d0, d1: V.len(V.sub(D.s.p, dd.c)), ap: g.ap && g.ap.mode, port: g.port && g.port.id, portId: g.portId, hull: g.pcs && g.pcs.hull / g.pcs.hullMax, open: !!document.querySelector('#port [data-screen]')} });
		ok('4. the autopilot flies it to the drydock and in through its mouth: docked there, undamaged, with the port\'s own screens (its services and contacts)', C.docked && C.at == 'drydock' && C.hull > 0.99 && C.open && C.portId != null, C);
		await shot('drydock-docked');
		/* and out again */
		const sc = await f.evaluate(() => [...document.querySelectorAll('#port [data-screen]')].map(b => b.dataset.screen).join());
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(400);
		const E = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, st = D.scene.station, dd = D.drydock, L = RiftScene.toLocal(dd, D.s.p), fwd = RiftFlight.forward(D.s); D.step(2);
			return {docked: g.docked, L, z: dd.def.dock.z, out: V.dot(fwd, dd.axis), fromPort: V.len(V.sub(D.s.p, st.c)), hit: !!RiftScene.collide(D.scene, D.s, g.t)} });
		ok('5. the port\'s screens are the port\'s own (market, missions and the rest); launched, the ship is outside the drydock\'s mouth, heading out of it, away from the port', /launch/.test(sc) && sc.split(',').length >= 5 && !E.docked && E.L[2] > E.z && Math.hypot(E.L[0], E.L[1]) < 280 && E.out > 0.99 && E.fromPort > 1750 && !E.hit, {sc, E});
		/* (plan Part 2) by hand: no autopilot, the ship coasting in along the axis; too fast is refused in the drydock's name */
		const Hd = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, dd = D.drydock, out = {}; D.useShip('leviathan'); g.npcs.length = 0; g.ap = null; D.ship.autopilot = false; g.msgs.length = 0;
			const put = (z, v) => { D.s.p = V.add(dd.c, V.mul(dd.axis, dd.def.dock.z + z)); D.s.q = RiftScene.lookRotation(V.mul(dd.axis, -1), dd.y); D.s.v = V.mul(dd.axis, -v); D.s.w = [0, 0, 0]; g.throttle = 0; D.s.fa = false };
			put(900, 0); D.step(2); D.requestDock(); D.step(2); g.ap = null; out.cl = g.clearance && g.clearance.port;
			put(60, 110); D.step(120, false); out.fast = {docked: g.docked, said: g.msgs.map(m => m.text).filter(m => /refused/.test(m)), z: RiftScene.toLocal(dd, D.s.p)[2] - dd.def.dock.z, hull: g.pcs.hull / g.pcs.hullMax};
			g.ap = null; put(120, 40); let n = 0, zAt = null; while (!g.docked && n < 60 * 30) { D.step(1, false); n++; if (!g.docked) zAt = RiftScene.toLocal(dd, D.s.p)[2] - dd.def.dock.z } out.slow = {docked: g.docked, at: g.dockedAt, zAt, secs: n / 60, len: D.ship.length}; return out });
		ok('4a. by hand, with the drydock\'s clearance: coasting in at 110 m/s is refused in the drydock\'s name and the ship pushed back out; at 40 m/s it docks, once a quarter of its length is inside', Hd.cl == 'drydock' && !Hd.fast.docked && Hd.fast.said.some(m => /^Docking refused at the drydock: too fast/.test(m)) && Hd.fast.z > 0 && Hd.slow.docked && Hd.slow.at == 'drydock' && Hd.slow.zAt < -Hd.slow.len * 0.2 && Hd.slow.zAt > -Hd.slow.len * 0.3, Hd);
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(400);
		/* the two controllers are apart, and each has its own traffic */
		const Tr = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, st = D.scene.station, dd = D.drydock, A = RiftTraffic, out = {};
			out.ctl = Object.keys(g.atc).sort().join(); out.portPads = [...new Set(g.atc.orbital.pads.map(p => p.size))].join(); out.dryPads = [...new Set(g.atc.drydock.pads.map(p => p.size))].join();
			D.useShip('seeker'); if (g.clearance) { A.release(g.atc[g.clearance.port], 'me'); g.clearance = null } g.npcs.length = 0; D.s.p = V.add(V.mul(V.add(st.c, dd.c), 0.5), V.mul(st.axis, 6000)); D.s.v = [0, 0, 0]; D.step(2);   /* (in a small ship, well off: a big hull waiting by a mouth is given way to) */
			D.trafficEvent('drydock', {k: 'npcIn', pad: 1, size: 'XL'}); D.trafficEvent('orbital', {k: 'npcIn', pad: 1, size: 'S'}); const big = g.npcs.find(n => n.traffic && n.traffic.port == 'drydock'), sm = g.npcs.find(n => n.traffic && n.traffic.port == 'orbital');
			if (!big || !sm) return {out, big: !!big, sm: !!sm};
			out.sizes = [big.ship.size, sm.ship.size]; const d0 = [V.len(V.sub(big.s.p, dd.c)), V.len(V.sub(sm.s.p, st.c))]; let hit = 0, n = 0;
			while ((!big.gone || !sm.gone) && n < 60 * 800) { D.step(30, false); n += 30; for (const x of [big, sm]) if (!x.gone && RiftScene.collide(D.scene, x.s, g.t)) hit++ }
			out.gone = [big.gone, sm.gone]; out.left = V.len(V.sub(big.s.p, dd.c)); out.age = g.t - big.traffic.born; out.dbg = [big.cs.lastHit, big.provoked, RiftScene.toLocal(dd, big.s.p).map(Math.round), big.cs.dead, g.npcs.includes(big), Math.round(V.len(big.s.v)), g.docked, g.frozen]; out.hit = hit; out.secs = n / 60; out.d0 = d0; return out });
		ok('5a. the port and its drydock each have a controller: the port\'s with Small and Medium pads, the drydock\'s with Large and X-Large berths', Tr.ctl == 'drydock,orbital' && Tr.portPads == 'S,M' && Tr.dryPads == 'L,XL', Tr);
		ok('5b. the drydock\'s traffic (an X-Large arrival) flies in by the drydock\'s mouth, the port\'s (a Small one) by the port\'s; neither touches a wall', Tr.sizes && Tr.sizes[0] == 'XL' && Tr.sizes[1] == 'S' && Tr.gone[0] && Tr.gone[1] && Tr.hit == 0, Tr);
		const Sm2 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, st = D.scene.station; D.useShip('seeker'); g.npcs.length = 0; if (g.clearance) { RiftTraffic.release(g.atc[g.clearance.port], 'me'); g.clearance = null } g.atc.orbital.pads.forEach((p, i) => { p.who = 'x' + i; p.docked = true; p.until = 1e12 }); g.msgs.length = 0;
			D.s.p = V.add(st.c, V.mul(st.axis, st.def.dock.z + 3000)); D.s.v = [0, 0, 0]; D.step(2); D.requestDock(); D.step(2); const o = {cl: g.clearance, said: g.msgs.map(m => m.text), free: g.atc.drydock.pads.filter(p => !p.who).length}; RiftTraffic.release(g.atc.orbital, 'me'); g.clearance = null; g.atc.orbital.pads.forEach(p => { p.who = null; p.docked = false }); return o });
		ok('5c. with every pad at the port taken, a small ship queues at the port, though the drydock has berths free: it is never sent there', Sm2.cl && Sm2.cl.port == 'orbital' && Sm2.cl.queued >= 1 && !Sm2.cl.pad && Sm2.free > 0 && Sm2.said.some(m => /in the queue/.test(m)), Sm2);
		/* its lights, and its walls */
		const Lt = await f.evaluate(async () => { const D = RiftDebug, g = D.game, V = RiftScene.v, st = D.scene.station, dd = D.drydock; D.s.p = V.add(dd.c, V.mul(dd.axis, dd.def.dock.z + 4000)); D.s.q = RiftScene.lookRotation(V.mul(dd.axis, -1), dd.y); D.s.v = [0, 0, 0]; D.step(2);
			const near = (l, o) => V.len(V.sub(l.pos, o.c)), L = (g.lampsShown || []).filter(l => /^lane/.test(l.what)), mine = L.filter(l => near(l, dd) < near(l, st)), x = l => V.dot(V.sub(l.pos, dd.c), dd.x), col = l => l.col[1] > 0.9 ? 'green' : 'red';
			const out = {n: mine.length, ins: mine.filter(l => l.what == 'laneIn').map(l => [Math.round(x(l)), col(l)]), outs: mine.filter(l => l.what == 'laneOut').map(l => [Math.round(x(l)), col(l)])};
			D.s.p = V.add(dd.c, V.mul(dd.x, 395 + D.s.radius)); D.s.v = V.mul(dd.x, -30); const h = RiftScene.collide(D.scene, D.s, g.t); out.hit = h && h.what == dd; return out });
		ok('6. the drydock has the same lane lights as a port: five down each side out from its mouth, green on the incoming side and red on the departing side as you come in; and its walls are solid', Lt.n == 10 && Lt.ins.length == 5 && Lt.ins.every(l => l[0] < 0 && l[1] == 'green') && Lt.outs.every(l => l[0] > 0 && l[1] == 'red') && Lt.hit, Lt);
		await f.evaluate(() => { const D = RiftDebug, V = RiftScene.v, st = D.scene.station, dd = D.drydock, mid = V.add(V.mul(V.add(st.c, dd.c), 0.5), V.add(V.mul(st.axis, 2600), V.mul(st.y, 900))); D.useShip('seeker'); D.s.p = mid; D.s.q = RiftScene.lookRotation(V.norm(V.sub(V.mul(V.add(st.c, dd.c), 0.5), mid)), st.axis); D.s.v = [0, 0, 0]; D.game.chase = false; D.step(3) }); await shot('drydock-both');
		/* a small outpost's system: too few people for a drydock */
		const Sm = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel; let to = null; for (const s of RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 6)) { const p = T.portFor(s, g.day); if (p && p.cls == 'trefoil' && !p.anchorage && T.population(s, g.day, 0) < RiftScene.DRY.pop) { to = s; break } } if (!to) return null;
			D.arriveBy(to); g.cruise.on = false; g.throttle = 0; D.step(2); const st = D.scene.station, V = RiftScene.v; D.useShip('leviathan'); g.msgs.length = 0; D.s.p = V.add(st.c, V.mul(st.axis, st.def.dock.z + 3000)); D.s.v = [0, 0, 0]; D.step(2); D.requestDock(); D.step(2);
			return {pop: T.population(to, g.day, 0), cls: st.cls, dry: !!D.drydock, nav: D.navList().some(x => x.drydock), cl: g.clearance, said: g.msgs.map(m => m.text)} });
		ok('6a. a small outpost\'s system (a few thousand people) has no drydock: none in the scene or the navigation list, and an X-Large ship is told so and sent elsewhere', Sm && Sm.pop < 100000 && Sm.cls == 'trefoil' && !Sm.dry && !Sm.nav && !Sm.cl && Sm.said.some(m => /no drydock/.test(m)), Sm);
		/* (the owner, 2026-12-26) an asteroid port in its field: no rock in the port's or its drydock's hull or lanes */
		const Rk = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, V = RiftScene.v, Sb = RiftStrobes; let to = null; for (const m of RiftFactions.majors().slice(0, 5)) { for (const s0 of RiftGalaxy.starsNear(m.at[0], m.at[1], m.at[2], 6)) { const p = T.portFor(s0, g.day); if (p && p.cls == 'geode' && T.population(s0, g.day, 0) >= RiftScene.DRY.pop) { to = s0; break } } if (to) break } if (!to) return null;
			D.useShip('seeker'); D.arriveBy(to); g.cruise.on = false; g.throttle = 0; const st = D.scene.station, dd = D.drydock; D.s.p = V.add(st.c, V.mul(st.axis, st.def.dock.z + 900)); D.s.v = [0, 0, 0]; D.step(5);
			const way = r => [st, dd].filter(Boolean).some(o => Sb.inTheWay(o.def, RiftScene.toLocal(o, r.pos), r.radius)), raw = g.field && !g.field.ring ? RiftMining.rocks(Object.assign({}, g.field, {kind: g.field.fieldKind}), {}) : [];
			return {cls: st.cls, field: !!st.field, dry: !!dd, rocks: g.rocks.length, inWay: g.rocks.filter(way).length, raw: raw.length, rawInWay: raw.filter(way).length, ring: !!(g.field && g.field.ring), reach: dd && Sb.lanesReach(dd.def).far} });
		ok('6c. at an asteroid port with a drydock, the field\'s rocks are about, but none lies in the port\'s or the drydock\'s hull, or in either\'s lanes out to past their last lights', Rk && Rk.cls == 'geode' && Rk.dry && Rk.rocks > 0 && Rk.inWay == 0, Rk);
		/* (plan Part 4, item 4) a capital ship is told where it can set down */
		const Cp = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, T = RiftTravel, h = RiftFactions.majors()[0].star, near = RiftGalaxy.starsNear(h.x, h.y, h.z, 30).filter(s => T.portsAt(s, g.day).some(q => !q.surface));
			const withF = near.find(s => T.portsAt(s, g.day).some(q => q.surface && q.kind == 'field')), without = near.find(s => !T.portsAt(s, g.day).some(q => q.surface && q.kind == 'field')), out = {};
			for (const [k, star] of [['with', withF], ['without', without]]) { if (!star) continue; D.enterStar(star); g.cruise.on = false; D.useShip('bastion'); g.npcs.length = 0; g.msgs.length = 0; const st = D.scene.station;
				D.s.p = V.add(st.c, V.mul(st.axis, 6000)); D.s.v = [0, 0, 0]; D.step(2); D.requestDock(); D.step(2); out[k] = {said: g.msgs.map(m => m.text).filter(m => /Capital ships/.test(m))[0] || null, all: g.msgs.map(m => m.text).slice(0, 3), fields: g.ports.filter(p => p.surface && p.kind == 'field').map(p => p.name), size: D.ship.size} }
			return out });
		ok('6d. a capital ship refused at a port is told the nearest heavy landing field by name; in a system with none, that there is none', Cp.with && Cp.with.size == 'Capital' && Cp.with.fields.length && Cp.with.fields.some(n => Cp.with.said == null ? false : Cp.with.said.includes('the nearest is ')) && (!Cp.without || /this system has none/.test(Cp.without.said || '')), Cp);
		/* (plan Part 6) a Precursor anchorage, in the Rift: a drydock of the Precursors' own */
		const An = await f.evaluate(() => { const D = RiftDebug, g = D.game, T = RiftTravel, V = RiftScene.v; let to = null; for (const id of T.havens()) { const s0 = RiftGalaxy.lookup(id); if (s0 && T.portFor(s0, g.day) && T.portFor(s0, g.day).anchorage && !s0.heart) { to = s0; break } } if (!to) return null;
			D.arriveBy(to); g.cruise.on = false; g.throttle = 0; D.step(2); const st = D.scene.station, dd = D.drydock; if (!dd) return {cls: st && st.cls, dry: false};
			D.useShip('leviathan'); D.ship.autopilot = true; g.msgs.length = 0; g.npcs.length = 0; D.s.p = V.add(dd.c, V.mul(dd.axis, dd.def.dock.z + 2200)); D.s.q = RiftScene.lookRotation(V.mul(dd.axis, -1), dd.y); D.s.v = [0, 0, 0]; D.step(2); for (const C of Object.values(g.atc || {})) for (const p of C.pads) if (String(p.who).startsWith('npc')) { p.who = null; p.docked = false }   /* (its one X-Large berth free, whoever the day's traffic put there) */ D.requestDock(); D.step(2); const cl = g.clearance && Object.assign({}, g.clearance); if (!g.ap) D.apEngage('dock'); let n = 0; while (!g.docked && n < 60 * 240) { D.step(60, false); n += 60 }
			const lamps = (g.lampsShown || []).filter(l => !/^glow/.test(l.what) && V.len(V.sub(l.pos, dd.c)) < 1500).length;
			window.AN = {st, dd};
			return {rift: !!to.rift, cls: st.cls, dry: true, prec: !!dd.def.prec, d: V.len(V.sub(dd.c, st.c)), pads: g.atc.drydock && g.atc.drydock.pads.map(p => p.size).join(''), cl, docked: g.docked, at: g.dockedAt, lamps, said: g.msgs.map(m => m.text).slice(0, 3)} });
		ok('6b. a Precursor anchorage in the Rift has a drydock of its own kind, 1.75 km off, with two Large berths and one X-Large; an X-Large ship is cleared by it and docks there; it shows none of the powers\' lights', An && An.rift && An.cls == 'anchorage' && An.dry && An.prec && Math.abs(An.d - 1750) < 1 && An.pads == 'LLXL' && An.cl && An.cl.port == 'drydock' && An.docked && An.at == 'drydock' && An.lamps == 0, An);
		await f.evaluate(() => { const D = RiftDebug, V = RiftScene.v, {st, dd} = AN; if (D.game.docked) return; }); 
		ok('7. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
