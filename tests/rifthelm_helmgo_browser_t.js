/* Rifthelm: a big ship goes places by order (docs/plan-rifthelm-big-ships.md, Part 7): Dock, Cruise to and Jump are carried
   out by the helm, with no Autopilot Computer. On only with `big` in the address until Part 9 is done.
     node tests/rifthelm_helmgo_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const port = +(process.argv[2] || 8921);
	let g = await start(port, {width: 1200, height: 720}, '&big'), f = g.f;
	try {
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game; open0(); g.npcs.length = 0; const wh = RiftShips.hull('warden'), fit = RiftOutfit.stock(wh); fit.internal = fit.internal.map(m => m && m.id == 'autopilot' ? null : m); D.useShip('warden', fit); D.step(2);
			window.MSG = () => g.msgs.slice(-6).map(m => m.text || m); const stn = D.station, L = D.navList();
			return {big: D.bigOn(), ap: fit.internal.some(m => m && m.id == 'autopilot'), port: D.helmPort(stn), places: L.length, d: Math.round(V.len(V.sub(stn.pos || stn.c, D.s.p)))} });
		ok('1. a commanded big ship with no Autopilot Computer aboard', a.big && !a.ap && a.port && a.places > 3, a);
		/* the menu's orders */
		const m = await f.evaluate(() => { const D = RiftDebug, stn = D.station, pl = D.navList().find(x => x.kind == 'planet' || x.radius > 1e5); D.helmMenuOpen ? 0 : 0; const out = {}; RiftDebug.helmMenuFor(stn); out.port = [...document.querySelectorAll('#helmMenu button')].map(b => b.textContent); RiftDebug.helmMenuFor(pl); out.world = [...document.querySelectorAll('#helmMenu button')].map(b => b.textContent); RiftDebug.helmMenuFor(null); out.space = [...document.querySelectorAll('#helmMenu button')].map(b => b.textContent); document.getElementById('helmMenu').remove(); return out });
		ok('2. the orders on a port are Cruise to and Dock; on a world, Cruise to and no Dock; on empty space neither', m.port.includes('Cruise to') && m.port.includes('Dock') && m.world.includes('Cruise to') && !m.world.includes('Dock') && !m.space.includes('Cruise to'), m);
		/* a new order takes the ship back */
		const o = await f.evaluate(() => { const D = RiftDebug, g = D.game, pl = D.navList().find(x => x.radius > 1e5); D.s.p = D.s.p.map((v, i) => v + (i == 1 ? 6e6 : 0)); D.s.v = [0, 0, 0]; D.step(2); D.helmGo('cruise', pl); for (let i = 0; i < 20; i++) D.step(1, false); const had = !!D.helm.go, ch = g.cruise.charge > 0; D.helmOrder({k: 'stop'}); if (g.cruise.charge > 0) D.helmGo('cruise'); D.step(2, false); return {had, ch, go: D.helm.go, charge: g.cruise.charge, ap: !!g.ap} });
		ok('3. Stop ends a going order, and the cruise key cancels the charge', o.had && o.ch && o.go == null && !o.ap && !(o.charge > 0), o);
		/* cruise to a world */
		const c = await f.evaluate(() => { const D = RiftDebug, g = D.game, L = D.navList(), far = L.filter(x => x.radius > 1e5).map(x => ({x, d: V.len(V.sub(x.pos, D.s.p))})).sort((p, q) => p.d - q.d).find(o => o.d > 5e7) ; window.FAR = far.x;
			const r = D.helmGo('cruise', FAR); let charged = false, on = false, ap = false, n = 0;
			for (; n < 60 * 600; n++) { D.step(1, false); const cz = g.cruise; if (cz.charge > 0) charged = true; if (cz.on) { on = true; if (g.ap && g.ap.mode == 'cruise') ap = true } if (on && !cz.on) break }
			D.step(3, false); return {r, name: FAR.name, charged, on, ap, n, off: !g.cruise.on, left: Math.round((V.len(V.sub(FAR.pos, D.s.p)) - FAR.radius) / 1000), go: D.helm.go, nav: g.nav === FAR, msgs: MSG()} });
		ok('4. "Cruise to" a world: cruise charges by itself, the helm steers, and she drops out there', c.r && c.charged && c.on && c.ap && c.off && c.nav && c.left < 3e5, c);
		ok('5. the order ends with "Arrived"', c.go == null && c.msgs.some(t => /Arrived|Dropped out near/.test(t)), c.msgs);
		/* dock */
		const d = await f.evaluate(() => { const D = RiftDebug, g = D.game, stn = D.station; if (g.cruise.charge > 0) D.helmGo('cruise'); const c = stn.pos || stn.c, away = V.norm(V.sub(D.s.p, c)); D.s.p = V.add(c, V.mul(away, 7000)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.step(3, false);
			const r = D.helmGo('dock', stn); let n = 0, cl = null, ap = false; for (; n < 60 * 900 && !g.docked; n++) { D.step(1, false); if (g.clearance && g.clearance.pad) cl = g.clearance.port; if (g.ap && g.ap.mode == 'dock') ap = true }
			return {r, cl, ap, docked: !!g.docked, n, go: D.helm.go, msgs: MSG()} });
		ok('6. "Dock": clearance is asked for by itself and the helm takes her in, with no Autopilot Computer', d.r && d.cl != null && d.ap, d);
		ok('7. she docks, and the order ends', d.docked && d.go == null, d);
		const k = await f.evaluate(() => { const D = RiftDebug; D.useShip('kestrel', (() => { const h = RiftShips.hull('kestrel'), f = RiftOutfit.stock(h); f.internal = f.internal.map(m => m && m.id == 'autopilot' ? null : m); return f })()); D.step(2); return {big: D.bigOn(), ap: D.apFitted()} });
		ok('8. a small ship without the module has no autopilot, as before', !k.big && !k.ap, k);
		ok('9. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
