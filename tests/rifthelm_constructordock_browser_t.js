/* Rifthelm: docking at a colony's constructor ship, and its build screen (play.js siteAsk, siteStep, openBuild; port.js openBuild;
   docs/plan-rifthelm-drydock-sectors.md Part 9, item 5), in Chromium (Playwright): N within 10 km gives a pad by the ship's size
   (the mooring for a Large or X-Large hull, an auxiliary pad for a smaller one, none for a capital ship); set down by hand, the
   ship is moored and the build's screen opens; the goods go over from the hold there; Cast off; N within 3 km still hands over
   without setting down; the autopilot moors with N again; the port built, the ship is cast off; a save; no errors.
     node tests/rifthelm_constructordock_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8648)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day);
			const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => s.id != g.star.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 2);
			const c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'station', world: Co.portWorld(star), stage: 'building', due: d + 60, beaconBy: d + 20, need: {Iron: 300, Machinery: 100}, got: {}, fee: 0};
			g.P.colonies = (g.P.colonies || []).concat([c]); window.COL = c; D.useShip('seeker'); g.P.cargo = {Iron: 20, Food: 5}; g.P.cost = {Iron: 1, Food: 1};
			D.go(star); g.npcs = []; g.frozen = true; g.cruise.on = false; D.step(2, true);
			const S0 = g.site, F = D.siteFrame(); window.put = (dx, dy, dz, v) => { const F = D.siteFrame(); D.s.p = V.add(F.pos, V.add(V.add(V.mul(F.right, dx), V.mul(F.up, dy)), V.mul(F.fwd, dz))); D.s.v = v || [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(F.fwd, F.up) };
			window.last = n => g.msgs.slice(-(n || 1)).map(m => m.text);
			put(0, 13000, 0); g.tgt = S0; D.step(2, true); g.msgs.length = 0; D.requestDock(); const far = last()[0], T0 = g.hudData.target && g.hudData.target.dock && g.hudData.target.dock.line2;
			return {site: !!S0, name: S0 && S0.name, kind: S0 && S0.kind, far, T0, cl: g.clearance, pads: RiftCarriers.deckOf('constructor').pads.map(p => p.kind).join()} });
		ok('1. a colony being built has its constructor on station, with one main pad (a mooring) and two auxiliary pads; from 13 km N is refused, saying how near to come for a pad or to hand over', A.site && /^Constructor · /.test(A.name) && A.pads == 'main,aux,aux' && !A.cl && /^Ask the constructor for a pad within 10 km, or hand over within 3,000 m of it, under 60 m\/s \(13 km now\)$/.test(A.far) && /A pad within 10/.test(A.T0), A);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; put(0, 6000, 0); D.step(1, true); g.msgs.length = 0; const iron0 = g.P.cargo.Iron; D.requestDock(); const said = last()[0], cl = g.clearance && Object.assign({}, g.clearance), pad = D.sitePad(cl.pad);
			D.step(1, true); const cue = g.hudData.target && g.hudData.target.dock && Object.assign({}, g.hudData.target.dock);
			D.requestDock(); const again = last()[0];
			return {said, again, cl, kind: pad.kind, nav: g.tgt === g.site, iron: g.P.cargo.Iron == iron0, got: COL.got.Iron || 0, cue, docked: g.docked} });
		ok('2. from 6 km N asks its controller: a Small ship is given an auxiliary pad and told how to set down, or to hand over from within 3 km; nothing is handed over from there; N again says which pad it has', /^Constructor: clearance granted, auxiliary pad [23]\. Set down inside the ring, under 20 m\/s\. Or hand over from within 3,000 m, under 60 m\/s\.$/.test(B.said) && B.cl.port == 'site-deck' && B.kind == 'aux' && B.nav && B.iron && !B.got && !B.docked && /^Constructor: you have auxiliary pad [23]\./.test(B.again) && /^Auxiliary pad [23]/.test(B.cue.line1), B);
		const C = await f.evaluate(() => { const D = RiftDebug, g = D.game, F = D.siteFrame(), pad = D.sitePad(g.clearance.pad), at = (h, v) => { D.s.p = V.add(pad.pos, V.mul(pad.up, h)); D.s.v = v; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(F.fwd, pad.up) };
			at(30, V.mul(pad.up, -45)); D.siteStep(); const fast = {docked: g.docked, why: g.site.touch && g.site.touch.why};
			D.s.p = V.add(pad.pos, V.add(V.mul(pad.up, 30), V.mul(pad.right, pad.r + 30))); D.s.v = [0, 0, 0]; D.siteStep(); const out = {docked: g.docked, why: g.site.touch && g.site.touch.why};
			at(30, [0, 0, 0]); D.s.q = RiftScene.lookRotation(F.fwd, F.right); D.siteStep(); const tilt = {docked: g.docked, why: g.site.touch && g.site.touch.why};
			at(30, V.mul(pad.up, -6)); g.msgs.length = 0; D.siteStep();
			const scr = document.getElementById('cbBuild'), rows = [...document.querySelectorAll('#cbGoods [data-cbgood]')].map(r => r.textContent);
			return {fast, out, tilt, docked: g.docked, moored: g.moored, aboard: !!g.aboard, said: last()[0], open: !document.getElementById('port').hidden, scr: !!scr, head: (document.querySelector('#port .pt-name') || {}).textContent, rows, can: (document.getElementById('cbCan') || {}).textContent, give: !!document.querySelector('[data-act="cbgive"]:not([disabled])'), tabs: document.querySelectorAll('#port .pt-bar button').length,
				held: D.siteAtc().pads.filter(p => p.who == 'me' && p.docked).length, v: V.len(D.s.v), save: (() => { const sv = D.snapshot ? D.snapshot() : null; return sv ? {docked: sv.docked, at: sv.at} : null })()} });
		ok('3. over the pad too fast, beside it, or on her side: not yet, and the reason is known for the pilot\'s display', !C.fast.docked && C.fast.why == 'fast' && !C.out.docked && C.out.why == 'out' && !C.tilt.docked && C.tilt.why == 'level', [C.fast, C.out, C.tilt]);
		ok('4. slow, level and inside the ring: the clamps lock, the ship is moored (not docked at a port, not aboard a carrier), its pad held, and the build\'s own screen opens', C.docked && C.moored && !C.aboard && /^Down on auxiliary pad [23]: the clamps lock\. Moored to the constructor\./.test(C.said) && C.open && C.scr && C.held == 1 && C.v < 0.01, C);
		ok('5. the screen: whose build it is, each good with how much is in and how much is to come, what the hold has of them, and Hand over; no market, no services', /Constructor · /.test(C.head) && /Building your /.test(C.head) && C.rows.length == 2 && C.rows.some(r => /^Iron · 20 t in your hold0 \/ 300 t300 t to come$/.test(r)) && C.rows.some(r => /^Machinery0 \/ 100 t100 t to come$/.test(r)) && /^20 t in your hold are wanted\./.test(C.can) && C.give && C.tabs == 0, C);
		await shot('constructor-build');
		await f.click('#port [data-act="cbgive"]'); await sleep(200);
		const E = await f.evaluate(() => { const g = RiftDebug.game; return {got: COL.got.Iron, cargo: g.P.cargo, said: last()[0], row: document.querySelector('#cbGoods [data-cbgood="Iron"]').textContent, give: !!document.querySelector('[data-act="cbgive"]:not([disabled])'), can: document.getElementById('cbCan').textContent, built: document.querySelector('#port .pt-stats').textContent, docked: g.docked} });
		ok('6. Hand over: the wanted goods go from the hold to the build (the food stays), the ship says so, and the screen counts them; with nothing more wanted aboard the button is off', E.got == 20 && !E.cargo.Iron && E.cargo.Food == 5 && /^Delivered 20 t Iron · 5% built$/.test(E.said) && /^Iron20 \/ 300 t280 t to come$/.test(E.row) && !E.give && /^Nothing in your hold is wanted here\./.test(E.can) && /Built5%/.test(E.built) && E.docked, E);
		await f.click('#port [data-act="launch"]'); await sleep(200);
		const L = await f.evaluate(() => { const D = RiftDebug, g = D.game, pad = D.sitePad(2), pad3 = D.sitePad(3), d = Math.min(V.len(V.sub(D.s.p, pad.pos)), V.len(V.sub(D.s.p, pad3.pos))); return {docked: g.docked, moored: !!g.moored, open: !document.getElementById('port').hidden, cl: g.clearance, d, said: last()[0], held: D.siteAtc().pads.filter(p => p.who).length, speed: V.len(D.s.v)} });
		ok('7. Cast off: the screen shuts, the ship is lifted clear of its pad, moving off slowly, and the pad is free again', !L.docked && !L.moored && !L.open && !L.cl && L.d >= 119 && L.d < 200 && /^Cast off from the constructor/.test(L.said) && L.held == 0 && L.speed > 5 && L.speed < 20, L);
		/* the old way stays: within 3 km and slow, N hands over without setting down */
		const O = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.P.cargo.Iron = 30; put(0, 1500, 0); D.step(1, true); g.msgs.length = 0; D.requestDock(); const said = last(2), cl = g.clearance && g.clearance.pad;
			g.P.cargo.Iron = 10; D.ship.autopilot = true; g.msgs.length = 0; D.requestDock(); const again = last()[0], ap = g.ap && g.ap.mode; D.ship.autopilot = false;
			g.msgs.length = 0; D.requestDock(); const empty = last()[0];
			return {said, again, ap, empty, got: COL.got.Iron, cl, docked: g.docked} });
		ok('8. within 3 km and slow, N still hands the goods over without setting down, and a pad is given with it; N again there hands over again (never the autopilot), and with nothing wanted aboard says what the build needs', /^Delivered 30 t Iron · 13% built$/.test(O.said[0]) && /^Constructor: clearance granted, auxiliary pad/.test(O.said[1]) && O.cl && /^Delivered 10 t Iron/.test(O.again) && !O.ap && /^Nothing in your hold the build needs: Iron, Machinery$/.test(O.empty) && O.got == 60 && !O.docked, O);
		/* by size */
		const Z = await f.evaluate(() => { const D = RiftDebug, g = D.game, K = RiftCarriers, F = D.siteFrame(), out = {};
			const ask = id => { D.useShip(id); g.clearance = null; g.ap = null; for (const p of D.siteAtc().pads) { p.who = null; p.docked = false } put(0, 6000, 0); D.step(1, true); g.msgs.length = 0; D.requestDock(); return {said: last()[0], pad: g.clearance && g.clearance.pad, kind: g.clearance && g.clearance.pad ? D.sitePad(g.clearance.pad).kind : null} };
			out.xl = ask('leviathan'); const pad = D.sitePad(1), len0 = D.ship.length;
			/* at the mooring: across the berth is refused, along it (either way round, from either side of its plane) she is moored */
			D.s.p = V.add(pad.pos, V.mul(F.up, 20)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(F.right, F.up); D.siteStep(); out.across = {docked: g.docked, why: g.site.touch && g.site.touch.why};
			D.s.p = V.add(pad.pos, V.mul(F.up, -20)); D.s.q = RiftScene.lookRotation(V.mul(F.fwd, -1), F.up); g.msgs.length = 0; D.siteStep(); out.moored = {docked: g.docked, moored: g.moored, said: last()[0], pad: g.site.pad, word: (document.querySelector('#cbBuild p') || {}).textContent, open: pad.open, hw: pad.hw, hl: pad.hl};
			document.querySelector('#port [data-act="launch"]').click(); out.off = {docked: g.docked, x: V.dot(V.sub(D.s.p, F.pos), F.right), padx: V.dot(V.sub(pad.pos, F.pos), F.right), len: len0};
			out.l = ask('caravel'); out.m = ask('seeker'); D.useShip('bastion'); g.clearance = null; for (const p of D.siteAtc().pads) { p.who = null; p.docked = false } put(0, 6000, 0); D.step(1, true); g.msgs.length = 0; D.requestDock(); out.cap = {said: last()[0], cl: g.clearance};
			return out });
		ok('9. by size: an X-Large and a Large ship are given the main pad, the mooring alongside; a smaller ship an auxiliary pad; a capital ship none, and is told so', Z.xl.pad == 1 && Z.xl.kind == 'main' && /clearance granted, main pad 1\. Lay her alongside the mooring/.test(Z.xl.said) && Z.l.pad == 1 && Z.l.kind == 'main' && Z.m.kind == 'aux' && !Z.cap.cl && /^Constructor: no pad for a capital ship\./.test(Z.cap.said), Z);
		ok('10. at the mooring an X-Large hull lying across it is not taken; lying along it, from either side of its plane and either way round, she is moored; cast off, she is put out to the mooring\'s side, clear of the constructor', !Z.across.docked && Z.across.why == 'along' && Z.moored.docked && Z.moored.moored && /^Alongside the mooring: the clamps lock/.test(Z.moored.said) && Z.moored.pad == 1 && /Moored at the mooring/.test(Z.moored.word) && Z.moored.open && !Z.off.docked && Z.off.x < Z.off.padx - 100, Z);
		/* the autopilot */
		const P = await f.evaluate(() => { const D = RiftDebug, g = D.game, F = D.siteFrame(), out = {};
			const land = (id, at) => { D.useShip(id); D.ship.autopilot = true; g.clearance = null; g.ap = null; for (const p of D.siteAtc().pads) { p.who = null; p.docked = false } put(at[0], at[1], at[2]); g.frozen = false; g.nav = g.site; D.step(1, true); g.msgs.length = 0;
				D.requestDock(); const pad = g.clearance && g.clearance.pad; D.requestDock(); const ap = g.ap && g.ap.mode, said = last(3).filter(m => /^Autopilot/.test(m))[0]; let n = 0; const stages = new Set(); while (!g.docked && n < 60 * 300) { D.step(30, false); n += 30; if (g.ap) stages.add(g.ap.stage) }
				const r = {pad, ap, said, docked: g.docked, moored: !!g.moored, secs: n / 60, hull: g.pcs.hull / g.pcs.hullMax, stages: [...stages].join(','), last: last()[0]}; if (g.docked) document.querySelector('#port [data-act="launch"]').click(); return r };
			out.small = land('seeker', [900, 3500, -800]); out.xl = land('leviathan', [-2500, 3500, 600]); g.frozen = true; return out });
		ok('11. with an Autopilot Computer, N again after the pad is given hands her to it: a Small ship is flown down onto its auxiliary pad, an X-Large one laid alongside the mooring, each moored undamaged', ['small', 'xl'].every(k => P[k].ap == 'dock' && P[k].docked && P[k].moored && P[k].hull > 0.999) && P.small.pad >= 2 && P.xl.pad == 1 && /^Autopilot: taking her in to auxiliary pad \d of the constructor/.test(P.small.said) && /^Autopilot: taking her in to the constructor's mooring/.test(P.xl.said), P);
		/* a save while moored; the port built while moored */
		const Fz = await f.evaluate(async () => { const D = RiftDebug, g = D.game, F = D.siteFrame(); D.useShip('seeker'); g.clearance = null; g.ap = null; for (const p of D.siteAtc().pads) { p.who = null; p.docked = false } g.P.cargo = {Iron: 240, Machinery: 100}; g.P.cost = {Iron: 1, Machinery: 1};
			put(0, 6000, 0); D.step(1, true); D.requestDock(); const pad = D.sitePad(g.clearance.pad); D.s.p = V.add(pad.pos, V.mul(pad.up, 25)); D.s.v = V.mul(pad.up, -5); D.s.q = RiftScene.lookRotation(F.fwd, pad.up); D.siteStep();
			const moored = g.docked && g.moored, sv = D.saveNow ? D.saveNow() : null; g.msgs.length = 0;
			document.querySelector('#port [data-act="cbgive"]').click();
			return {moored, stage: COL.stage, docked: g.docked, m: !!g.moored, open: !document.getElementById('port').hidden, site: !!g.site, cl: g.clearance, said: last(4), cargo: g.P.cargo, opens: COL.opens} });
		ok('12. the last goods handed over while moored: the port is built, the ship says so, the constructor casts her off and is gone, and the screen is shut', Fz.moored && Fz.stage == 'done' && !Fz.docked && !Fz.m && !Fz.open && !Fz.site && !Fz.cl && Fz.said.some(m => /^Delivered 240 t Iron, 100 t Machinery · 100% built$/.test(m)) && Fz.said.some(m => /is built\. It opens tomorrow/.test(m)) && Fz.said.some(m => /^The constructor casts you off/.test(m)) && !Object.keys(Fz.cargo).length, Fz);
		/* a constructor holding over a site on a world: it turns with the ground */
		const Gr = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day);
			/* (a world a ship can come down to: airless, and fit to land on) */
			let star = null, W = null; for (const st of RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 24)) { if (st.id == g.star.id || RiftTravel.portsAt(st, g.day).length || Co.colonyAt(g.P, st.id)) continue; const p = RiftGalaxy.system(st).planets.find(p => RiftLanding.landable(p).ok && !(p.atm > 0.001) && !(p.P > 0.001)); if (p) { star = st; W = p.name; break } }
			const c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'soutpost', world: W, stage: 'building', due: d + 60, beaconBy: d + 20, need: {Iron: 300}, got: {}, fee: 0, site: {world: W, lat: 0.2, lon: 0.3, seed: 7}};
			g.P.colonies.push(c); window.COL2 = c; D.useShip('seeker'); D.ship.autopilot = false; g.P.cargo = {Iron: 50}; g.P.cost = {Iron: 1};
			D.go(star); g.npcs = []; g.frozen = true; g.cruise.on = false; D.step(2, true);
			if (g.site && g.site.world.atmo) return {ground: false, atmo: true, W};
			const S0 = g.site; if (!S0 || !S0.ground) return {ground: false, site: !!S0};
			const F = D.siteFrame(), vg = D.siteVel(F.pos), alt = V.len(V.sub(F.pos, S0.world.pos)) - S0.world.radius;
			put(0, 4000, 0); D.s.v = D.siteVel(D.s.p); D.step(1, true); g.msgs.length = 0; D.requestDock(); const said = last()[0]; if (!g.clearance) return {ground: true, said, all: last(4), d: V.len(V.sub(D.s.p, S0.pos)), speed: V.len(V.sub(D.s.v, D.siteVel(D.s.p)))}; const pad = D.sitePad(g.clearance.pad);
			/* over the pad, moving with the ground: slow against the constructor, though fast in space */
			D.s.p = V.add(pad.pos, V.mul(pad.up, 25)); D.s.q = RiftScene.lookRotation(F.fwd, pad.up); D.s.w = [0, 0, 0]; D.s.v = V.add(D.siteVel(D.s.p), V.mul(pad.up, -5)); g.msgs.length = 0; D.siteStep();
			const moored = {docked: g.docked, moored: !!g.moored, said: last()[0], text: (document.querySelector('#cbBuild p') || {}).textContent, head: (document.querySelector('#port .pt-name') || {}).textContent, rel: V.len(V.sub(D.s.v, D.siteVel(D.s.p)))};
			if (g.docked) document.querySelector('#port [data-act="cbgive"]').click(); const got = c.got.Iron;
			if (g.docked) document.querySelector('#port [data-act="launch"]').click(); const off = {docked: g.docked, rel: V.len(V.sub(D.s.v, D.siteVel(D.s.p)))};
			return {ground: true, alt, vg: V.len(vg), said, moored, got, off} });
		ok('12a. a constructor holding over a site on the ground has its pads too: moving with the turning ground the ship is slow against it and is moored; the screen says nothing need be flown down to the site; the goods go over; cast off, she leaves at the ground\'s own speed and a little more', Gr.ground && Gr.alt > 300 && Gr.alt < 2500 && /^Constructor: clearance granted, auxiliary pad/.test(Gr.said) && Gr.moored.docked && Gr.moored.moored && Gr.moored.rel < 0.01 && /nothing has to be flown down to the site/.test(Gr.moored.text) && / on /.test(Gr.moored.head) && Gr.got == 50 && !Gr.off.docked && Gr.off.rel > 5 && Gr.off.rel < 20, Gr);
		const Ga = await f.evaluate(() => { const D = RiftDebug, g = D.game, out = {};
			const land = (id, at) => { D.useShip(id); D.ship.autopilot = true; g.clearance = null; g.ap = null; for (const p of D.siteAtc().pads) { p.who = null; p.docked = false } put(at[0], at[1], at[2]); D.s.v = D.siteVel(D.s.p); g.frozen = false; D.step(1, true); g.msgs.length = 0;
				D.requestDock(); const pad = g.clearance && g.clearance.pad; D.requestDock(); const ap = g.ap && g.ap.mode; let n = 0; const stages = new Set(); while (!g.docked && n < 60 * 300) { D.step(30, false); n += 30; if (g.ap) stages.add(g.ap.stage) }
				const r = {pad, ap, docked: g.docked, moored: !!g.moored, secs: n / 60, hull: g.pcs.hull / g.pcs.hullMax, stages: [...stages].join(','), last: last(2), alt: V.len(V.sub(D.s.p, g.site.world.pos)) - g.site.world.radius}; if (g.docked) document.querySelector('#port [data-act="launch"]').click(); return r };
			out.small = land('seeker', [900, 3600, -800]); out.xl = land('leviathan', [-2200, 3600, 500]); g.frozen = true; return out });
		ok('12b. over the ground too the autopilot moors her: a Small ship onto an auxiliary pad, an X-Large one alongside the mooring, undamaged', ['small', 'xl'].every(k => Ga[k].ap == 'dock' && Ga[k].docked && Ga[k].moored && Ga[k].hull > 0.999), Ga);
		ok('13. no errors', errs.length == 0, errs.slice(0, 3));
	} catch (e) { ok('ran', false, String(e.stack || e).slice(0, 900)) }
	await G.close(); done();
})();
