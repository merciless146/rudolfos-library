/* Rifthelm: a colony of the pilot's in the Rift raided by the Riftborn, in Chromium (Playwright):
   docs/plan-rifthelm-ultra-worlds.md, Part 9, "The raiders in the Rift as built". Its port stands in space: flown to on a
   day it is raided, Riftborn ships are round it, it gives no clearance, and driven off they are thanked for; left to
   them, the port is looted; a port being built there is circled by them; in the normal galaxy the raiders are pirates.
     node tests/rifthelm_riftraiders_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js'), path = require('path');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8994), null, '');
	try {
		const c0 = await f.evaluate(() => { const G = RiftGalaxy, D = RiftDebug, g = D.game, Co = RiftColonies, at = G.toRift([g.star.x, g.star.y, g.star.z]);
			window.__under = RiftRaids.under; RiftRaids.under = () => false; g.frozen = true;
			G.realm('rift'); let s = null; for (const x of G.starsNear(at[0], at[1], at[2], 14)) if (!x.heart && x.kind == 'star' && !RiftTravel.portsAt(x, g.day).length && G.wasteland(x)) { s = x; break }
			if (!s) return null; const pl = G.system(s).planets, w = pl.find(p => p.type == 'Wasteland');
			const c = {id: s.id, star: {id: s.id, name: s.name, at: [s.x, s.y, s.z]}, sponsor: null, independent: true, scrip: Co.scripCode(s), war: null, key: null, port: 'station', world: w.name, stage: 'done', claimed: 1, opens: 1, paid: Math.floor(g.day), last: Math.floor(g.day), need: {}, got: {}, builds: [{id: 'b1', fac: 'mining', body: w.name, where: 'orbit', done: true, finished: 1, need: {}, got: {}}], points: {t2: 0, t3: 0}, pop: 60000, treas: 9000, fee: 0, currency: 'SU'};
			g.P.colonies = (g.P.colonies || []).concat([c]); g.P.raids = []; if (g.galaxy) g.galaxy.world.raids = [];
			window.__c = c; window.__s = s; D.go(s); g.npcs = []; D.step(3);
			const st = D.station, q = g.port; return {here: g.star.id == s.id, rift: !!g.star.rift, port: q && {id: q.id, colony: q.colony, cls: q.cls, world: q.world}, st: st && st.name, surface: g.surfacePorts.length, d: st && Math.hypot(...D.s.p.map((v, i) => v - st.c[i])), rate: RiftRaids.riftRate(s, q)} });
		ok('1. a colony in a Wasteland system of the Rift: its port is in space, with none on the ground, and is raided three times as often', c0 && c0.here && c0.rift && c0.port && c0.port.colony && c0.port.id == 'orbital' && c0.surface == 0 && c0.st && c0.rate == 3, c0);
		await f.evaluate(() => { window.__fly = km => { const D = RiftDebug, st = D.station, s = D.s; s.p = [st.c[0] + km * 1000, st.c[1] + 300, st.c[2] + 500]; s.v = [0, 0, 0]; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation([-1, 0, 0], [0, 0, 1]); D.game.cruise = {on: false, v: 0, charge: 0} } });
		const r1 = await f.evaluate(() => { const D = RiftDebug, g = D.game; RiftRaids.under = () => true; __fly(60); D.step(3); const far = g.npcs.filter(n => n.raid).length; __fly(9); D.step(2);
			const l = g.npcs.filter(n => n.raid), st = D.station, d = l.map(n => Math.hypot(...n.s.p.map((v, i) => v - st.c[i]))); g.clearance = null; D.requestDock();
			return {far, n: l.length, roles: [...new Set(l.map(n => n.role + ' ' + n.faction))], names: l.map(n => n.name), tough: l.every(n => n.ship.rift), min: Math.min(...d) - st.def.radius, max: Math.max(...d), cl: g.clearance, said: g.msgs.slice(-4).map(m => m.text)} });
		ok('2. coming within 20 km of it on such a day: three Riftborn ships round the port, clear of it', r1.far == 0 && r1.n == 3 && r1.roles.join() == 'riftborn riftborn' && r1.tough && r1.names.every(n => /^Riftborn /.test(n)) && r1.min > 500 && r1.max < 6000, r1);
		ok('3. the port says who is over it, and gives no clearance', !r1.cl && r1.said.some(t => /3 Riftborn ships over the port/.test(t)) && r1.said.some(t => /under attack\. No clearance/.test(t)), r1.said);
		await f.evaluate(() => { const D = RiftDebug, st = D.station, g = D.game, l = g.npcs.filter(n => n.raid); __fly(2); l.forEach((n, i) => { n.s.p = [st.c[0] + 1600, st.c[1] + 300 + (i - 1) * 90, st.c[2] + 520]; n.pos = n.s.p; n.s.v = [0, 0, 0] }); g.msgs.length = 0; g.tgt = l[1]; D.step(4, true) });
		await pg.screenshot({path: process.env.SHOT || path.join(require('os').tmpdir(), 'riftraiders.png')});
		const r2 = await f.evaluate(() => { const D = RiftDebug, g = D.game, w0 = Object.assign({}, g.P.wallet), k = Object.keys(g.raids).find(k => g.raids[k].on); for (const n of g.npcs.filter(n => n.raid && !n.cs.dead)) D.destroyed(n, true), n.cs.dead = true; D.step(3);
			const w = g.P.wallet, up = Object.keys(w).filter(c => w[c] > (w0[c] || 0)); g.clearance = null; __fly(5); D.requestDock();
			return {on: g.raids[k].on, helped: g.raids[k].helped, up, rec: g.P.raids, said: g.msgs.map(m => m.text), cans: [...new Set(g.cans.map(c => c.good))], cl: !!g.clearance} });
		ok('4. driven off: the defence reward once, no bounty on any of them, the raid in the colony\'s record as won, the port clearing ships again, and what they carried is the Rift\'s', !r2.on && r2.helped == 3 && r2.up.length == 1 && r2.rec.length == 1 && r2.rec[0].won && r2.rec[0].n == 3 && r2.cl && r2.said.some(t => /the Riftborn are driven off/.test(t)) && !r2.said.some(t => /Bounty paid|soldiers|ground/.test(t)) && r2.cans.length > 0 && r2.cans.every(g => ['Nullite', 'Voidglass', 'Aetherium', 'Precursor Relics'].includes(g)), r2);
		const r3 = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.P.raids = []; if (g.galaxy) g.galaxy.world.raids = []; g.raids = {}; g.npcs = []; g.cans = []; __fly(60); D.step(3); __fly(9); D.step(2); const n = g.npcs.filter(n => n.raid).length; g.msgs.length = 0; __fly(40); D.step(3);
			const rec = g.P.raids[0] || {}, mk = RiftEconomy.market(g.star, g.day, {port: g.port, P: g.P}); return {n, left: g.npcs.filter(n => n.raid && !n.gone).length, rec, said: g.msgs.map(m => m.text), off: (g.P.markets[mk.key] || {}).s} });
		ok('5. left to them: the port looted of two goods it sells, by the Riftborn, and the raid recorded as lost', r3.n == 3 && r3.left == 0 && r3.rec.won === false && r3.rec.got.length > 0 && r3.rec.got.every(x => r3.off[x.good] <= -x.tons + 1) && r3.said.some(t => /^The Riftborn looted/.test(t)), r3);
		await f.evaluate(() => RiftDebug.dock()); await sleep(500); await f.click('#port [data-screen="contacts"]'); await sleep(250); await f.click('#port button[data-screen="colonies"]'); await sleep(300);
		const txt = await f.evaluate(() => (document.getElementById('ptRaids') || {}).innerText || '');
		ok('6. the colony\'s panel tells of the raid lost in the air and what it took, without a word of a ground battle it cannot have', /^day \d+: lost in the air \(.* taken\)$/.test(txt.trim()), txt);
		/* being built: circled by the Riftborn (a coin's toss on arrival: tossed until it falls so) */
		const r5 = await f.evaluate(() => { const D = RiftDebug, g = D.game; RiftRaids.under = () => false; const c = g.P.colonies.find(c => c.id == __c.id); c.stage = 'building'; c.need = {Iron: 100}; c.due = 99999; for (let i = 0; i < 12; i++) { g.msgs.length = 0; D.go(__s); const l = g.npcs.filter(n => n.wing == 'raid'); if (l.length) return {n: l.length, roles: l.map(n => n.role), said: g.msgs.map(m => m.text)} } return null });
		ok('7. a port being built in the Rift is circled by Riftborn ships', r5 && r5.n == 2 && r5.roles.every(x => x == 'riftborn') && r5.said.some(t => /^Riftborn ships are circling/.test(t)), r5);
		/* the way to such a colony: the colonial office at an anchorage of the Rift (its button was shut there: no power, no sponsor) */
		const anc = await f.evaluate(() => { const D = RiftDebug, g = D.game, s0 = __s; g.P.colonies = g.P.colonies.filter(c => c.id != __c.id); RiftGalaxy.realm('rift'); let a = null; for (const x of RiftGalaxy.starsNear(s0.x, s0.y, s0.z, 60)) if (!x.heart && RiftTravel.portsAt(x, g.day).some(q => q.anchorage)) { a = x; break }
			if (!a) return null; for (const m of RiftFactions.majors()) g.P.wallet[m.currency.code] = 1e8; D.go(a); g.npcs = []; D.step(2); D.ship.jump = 12; D.dock(); return a.id });
		await sleep(400); await f.click('#port [data-screen="contacts"]'); await sleep(250); await f.click('#port button[data-screen="colonies"]'); await sleep(400);
		const can = await f.evaluate(() => ({text: document.querySelector('#port').innerText, b: [...document.querySelectorAll('#port [data-act="claimi"]')].map(b => !b.disabled)}));
		if (can.b[0]) { await f.click('#port [data-act="claimi"][data-k="outpost"]'); await sleep(200) }
		const made = await f.evaluate(() => RiftDebug.game.P.colonies.filter(c => c.stage == 'claimed').map(c => ({id: c.id, port: c.port, ind: c.independent, sponsor: c.sponsor})));
		ok('8. an anchorage\'s colonial office opens, and files an independent claim on a system of the Rift within a jump', !!anc && /no power files claims here/.test(can.text) && can.b[0] && made.length == 1 && /^R:/.test(made[0].id) && made[0].ind && !made[0].sponsor, {anc, b: can.b, made, t: can.text.slice(0, 500)});
		const r6 = await f.evaluate(() => { const D = RiftDebug, g = D.game; RiftGalaxy.realm('normal'); D.go(g.home.star); g.npcs = []; const sp = g.surfacePorts.find(x => !x.q.lone); if (!sp) return null; g.raids = g.raids || {}; const k = g.star.id + ':' + sp.q.id + ':t'; g.raids[k] = {port: sp.q.id, star: g.star.id, on: false}; g.msgs.length = 0; D.raidStart(k, sp); return {roles: [...new Set(g.npcs.filter(n => n.raid == k).map(n => n.role))], said: g.msgs.map(m => m.text)} });
		ok('9. a surface port of the normal galaxy is raided by pirates, as before', r6 && r6.roles.join() == 'pirate' && r6.said.some(t => /raiders over the port|untranslated/.test(t)), r6);
		await f.evaluate(() => RiftDebug.step(10));
		ok('10. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e)) }
	await close(); done();
})();
