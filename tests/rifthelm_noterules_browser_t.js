/* Rifthelm: the notes' rules in the game (docs/plan-rifthelm-fights-and-looks.md, Part 2): no cruise or jump charges
   inside a field or a ring, for any class; cruise drops a ship that enters one.
     node tests/rifthelm_noterules_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const g = await start(+(process.argv[2] || 8991), {width: 1200, height: 720}, '&big=0'), f = g.f;
	try {
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game; open0(); g.npcs.length = 0; const site = g.fields.find(x => !x.ring), ring = g.fields.find(x => x.ring && !x.hotspot);
			window.SAID = re => g.msgs.map(m => m.text).filter(t => re.test(t)).length; window.TRY = (hull, p) => { D.useShip(hull); D.s.p = p.slice(); D.s.v = [0, 0, 0]; g.cruise.charge = 0; g.cruise.on = false; g.jump = null; g.driveRest = 0; g.msgs.length = 0; D.step(2, false); D.toggleCruise(); const ch = g.cruise.charge > 0; if (ch) D.toggleCruise(); return {belt: D.beltAt(D.s.p) && D.beltAt(D.s.p).name, charging: ch, said: SAID(/Mass locked by .*no cruise or jump charges among its asteroids/)} };
			if (!site && !ring) return {none: true};
			const out = {site: site && site.name, ring: ring && ring.name};
			if (site) { out.inS = TRY('kestrel', site.pos); out.inL = TRY('warden', site.pos); out.inC = TRY('bastion', site.pos); out.edge = TRY('kestrel', V.add(site.pos, [0, D.BELT.site + 30000, 0])) }
			return out });
		ok('1. inside an asteroid field cruise will not charge, for a fighter, a Large ship and a Capital ship alike, and it says why', a.site && [a.inS, a.inL, a.inC].every(x => x.belt == a.site && !x.charging && x.said == 1), a);
		ok('2. clear of it, cruise charges as it did', a.edge && !a.edge.belt && a.edge.charging, a.edge);
		const b = await f.evaluate(() => { const D = RiftDebug, g = D.game, site = g.fields.find(x => !x.ring); D.useShip('kestrel'); D.s.p = V.add(site.pos, [0, 9e6, 0]); D.s.v = [0, 0, 0]; g.msgs.length = 0; D.step(2, false); cruise(0.5); D.step(2, false); const on0 = g.cruise.on; D.s.p = V.add(site.pos, [0, D.BELT.site * 0.5, 0]); D.step(3, false); return {on0, on: g.cruise.on, said: SAID(/^Dropped out of cruise: mass locked by /)} });
		ok('3. a ship in cruise that enters a field is dropped out of it, and told why', b.on0 && !b.on && b.said == 1, b);
		ok('4. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
