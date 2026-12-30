/* Rifthelm: collector drones in the game (docs/plan-rifthelm-big-ships.md, Part 6, item 5): the bay, its slot, the filter
   window, cruise, the setting and the hatch. On only with `big` in the address until Part 7.
     node tests/rifthelm_dronesui_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
	const port = +(process.argv[2] || 8911);
	let g = await start(port, {width: 1200, height: 720}, '&big'), f = g.f;
	try {
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game; open0(); g.npcs.length = 0; D.useShip('kestrel'); D.step(2); const O = RiftOutfit, kh = RiftShips.hull('kestrel'), wh = RiftShips.hull('warden'), port = D.station ? D.station.def : null, off = (h, i) => { try { return O.offers(h, {cat: 'internal', i}, g.port, g.star.id).some(m => m.id == 'collector') } catch (e) { return String(e) } };
			const small = {bay: !!D.droneBay(), offered: O.layout(kh).internal.some((c, i) => off(kh, i)), fit: O.install(kh, O.stock(kh), {cat: 'internal', i: 0}, {id: 'collector', size: 2, grade: 'C'}).ok, sw: O.BIGSW.on, bigOffered: off(wh, 0), bigFit: O.install(wh, O.stock(wh), {cat: 'internal', i: 5}, {id: 'collector', size: 2, grade: 'C'}).ok};
			D.useShip('warden'); D.s.p = D.s.p.map((v, i) => v + (i == 2 ? 4e7 : 0)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; g.throttle = 0; D.step(2);
			return {small, before: !!D.droneBay(), slots0: D.helmSlots().map(x => x.id), wheel0: D.helmWheel().includes('Drones: what they take')} });
		ok('1. a small ship has no drone bay, is offered none and cannot fit one', !a.small.bay && !a.small.offered && !a.small.fit && a.small.sw && a.small.bigFit, a.small);
		ok('2. a big ship without the module has no drones\' slot and no entry on the wheel', !a.before && !a.slots0.includes('drones') && !a.wheel0, a);
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game; const wh = RiftShips.hull('warden'), fit = RiftOutfit.stock(wh); fit.internal[5] = {id: 'collector', size: 2, grade: 'B'}; D.useShip('warden', fit); D.s.v = [0, 0, 0]; D.step(2); const B = D.droneBay();
			window.CAN = (z, good, more) => { const fw = RiftFlight.forward(D.s), c = RiftCanisters.make(good, V.add(D.s.p, V.mul(fw, z)), D.s.v, g.t, () => 0.5); Object.assign(c, more || {}); c.v = D.s.v.slice(); g.cans.push(c); return c };
			window.RUN = k => { for (let i = 0; i < k; i++) { D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.step(1, false) } };
			return {bay: B && {grade: B.grade, n: B.list.length}, slots: D.helmSlots().map(x => x.id + ':' + x.n), wheel: D.helmWheel().includes('Drones: what they take'), hud: g.hudData.helm && g.hudData.helm.slots.at(-1)} });
		ok('3. with the bay fitted: five drones at grade B, a slot that says how many are aboard, and the wheel\'s entry', b.bay && b.bay.grade == 'B' && b.bay.n == 5 && b.slots.includes('drones:5') && b.wheel, b);
		const c = await f.evaluate(() => { const D = RiftDebug, g = D.game, P = g.P; g.cans.length = 0; const held0 = Object.values(P.cargo).reduce((a, b) => a + b, 0); CAN(400, 'Iron'); CAN(700, 'Copper'); CAN(5000, 'Iron'); RUN(120); const idle = g.cans.length;
			const i = D.helmSlots().findIndex(x => x.id == 'drones'); D.helmSlot(i); RUN(60 * 14); D.step(1); return {idle, left: g.cans.length, got: Object.values(P.cargo).reduce((a, b) => a + b, 0) - held0, hatch: g.hatch, on: D.droneBay().want, hudOn: g.hudData.helm.slots.find(x => x.name == 'Drones').on, msgs: g.msgs.slice(-4).map(m => m.text || m)} });
		ok('4. the slot sends them out: what is in reach comes aboard with the hatch shut, what is out of reach is left', c.idle == 3 && c.left == 1 && c.got == 2 && !c.hatch && c.on && c.hudOn, c);
		/* the filter window */
		const d = await f.evaluate(() => { const D = RiftDebug; D.droneFilterOpen(); const m = document.getElementById('droneFilter'), boxes = [...m.querySelectorAll('.df-list input')].map(x => x.dataset.key); return {open: !!m, n: boxes.length, first: boxes.slice(0, 2), iron: boxes.includes('Iron'), all: !!m.querySelector('#dfAll'), none: !!m.querySelector('#dfNone'), legal: !!m.querySelector('#dfLegal'), bad: m.querySelectorAll('.df-bad').length} });
		ok('5. the filter window lists escape pods, salvage and every good by name, with all, none and "Leave what is illegal here"', d.open && d.first.join() == 'pod,salvage' && d.iron && d.n > 12 && d.all && d.none && d.legal, d);
		await f.evaluate(() => { document.querySelector('#droneFilter input[data-key="Iron"]').click(); document.querySelector('#dfLegal').click() });
		const e = await f.evaluate(() => { const D = RiftDebug, g = D.game, F = g.P.droneFilter, m = document.getElementById('droneFilter'); const shown = !document.querySelector('#droneFilter input[data-key="Iron"]').checked; D.droneFilterClose(); g.cans.length = 0; const P = g.P, c0 = Object.assign({}, P.cargo); CAN(300, 'Iron'); CAN(450, 'Copper'); RUN(60 * 10); return {F, shown, closed: !document.getElementById('droneFilter'), left: g.cans.map(c => c.good), copper: (P.cargo.Copper || 0) - (c0.Copper || 0), iron: (P.cargo.Iron || 0) - (c0.Iron || 0)} });
		ok('6. a tick taken off is kept with the pilot, and the drones leave that good', e.F.no.includes('Iron') && e.F.legal && e.shown && e.closed && e.left.join() == 'Iron' && e.copper == 1 && e.iron == 0, e);
		/* cruise */
		const h = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.P.droneFilter = null; g.cans.length = 0; CAN(1200, 'Iron'); RUN(60 * 3); const out = RiftDrones.count(D.droneBay()).out, n = D.dronesCruise(), c = RiftDrones.count(D.droneBay()); return {out, n, c, can: g.cans.length, want: D.droneBay().want, msg: g.msgs.slice(-1).map(m => m.text || m)[0]} });
		ok('7. entering cruise with a drone out destroys it, and the pilot is told', h.out == 1 && h.n == 1 && h.c.lost == 1 && h.c.aboard == 4 && h.can == 1 && !h.want && /lost/.test(h.msg), h);
		/* by themselves */
		const k = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.cans.length = 0; g.settings.drones.auto = true; RUN(30); const w0 = D.droneBay().want; const P = g.P, i0 = P.cargo.Iron || 0; CAN(350, 'Iron'); RUN(60 * 8); const r = {w0, got: (P.cargo.Iron || 0) - i0, after: D.droneBay().want, out: RiftDrones.count(D.droneBay()).out}; g.settings.drones.auto = false; return r });
		ok('8. with "Collector drones: automatic" they go out by themselves for what is in reach, and come in when there is nothing', !k.w0 && k.got == 1 && !k.after && k.out == 0, k);
		/* the hatch */
		const l = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.cans.length = 0; D.pirates(1); const n = g.npcs[0]; window.N = n; const put = () => { n.s.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 900)); n.s.v = [0, 0, 0]; n.pos = n.s.p }; put(); n.cargo = ['Iron', 'Iron', 'Copper', 'Gold', 'Iron', 'Copper', 'Iron', 'Gold'];
			n.cs.shield = n.cs.shieldMax; const noLock = D.droneLatch(n) && false; D.helm.latch = null; D.helmLock(n); for (let i = 0; i < 60 * 12; i++) { put(); D.s.v = [0, 0, 0]; D.step(1, false) } const up = D.droneLatch(n);
			n.cs.shield = 0; n.cs.load.guns.length = 0; const ok2 = D.droneLatch(n); for (let i = 0; i < 60 * 22; i++) { put(); n.cs.shield = 0; D.s.v = [0, 0, 0]; D.step(1, false) }
			return {up, ok2, left: n.cargo.length, cans: g.cans.length, hostile: !!n.provoked || RiftEncounters.hostile(g.P, n), latch: D.helm.latch === n.id} });
		ok('9. "Latch on to its hatch": refused while its shields are past a half; with them down the drones fasten on, its cargo spills, and it is an attack', !l.up && l.ok2 && l.left < 8 && l.hostile, l);
		ok('10. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
