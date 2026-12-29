/* Rifthelm's rival salvagers and relic hunters (L4.7, docs/plan-rifthelm-sites.md) in the game, in Chromium: a crew on the ground
   by a fresh wreck, what it says and takes, its leaving, the pilot down first, the wary turned, the hostile rising, one fired on,
   a wreck ten days down, and hunters on a ruin's plaza.
     node tests/rifthelm_rivals_browser_t.js [PORT] [folder for pictures] */
const H = require('./cruise_harness.js'), {ok, done} = H, fs = require('fs'), path = require('path');
const PORT = +(process.argv[2] || 8747), OUT = process.argv[3];
const RR_LINE = /Greetings, pilot|Our claim, by the book/;   /* (a neutral crew's first words) */
(async () => {
	const T = await H.start(PORT), f = T.f, shot = async n => { if (OUT) { fs.mkdirSync(OUT, {recursive: true}); await T.pg.screenshot({path: path.join(OUT, n + '.png')}) } };
	try {
		const where = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, W = RiftWrecks, hull = RiftShips.hull(g.P.ship.model); RiftRaids.under = () => false; RiftSalvage.LAW.look = RiftSalvage.LAW.more = 0; const out = {};
			const fit = (k, x) => { const w = RiftGalaxy.system(k).planets.flatMap(p => [p, ...(p.moons || [])]).find(p => p.name == x.world); return RiftLanding.canLand(hull, w).ok && w.g > 0.1 && w.g < 0.6 };
			for (const k of RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 70).sort((a, b) => a.d - b.d)) {
				if (k.kind != 'star' || k.id == g.star.id) continue; const c = W.ctxOf(k, g.day);
				for (const x of RiftSites.sitesAt(k, RiftFactions.seasonOf(g.day), c)) if (!out.wreck && x.kind == 'wreck' && c.space == 'claimed' && x.day % 30 < 15 && x.faction && x.faction != 'pirate' && W.hold(x).length >= 3 && fit(k, x)) out.wreck = {id: k.id, site: x.id, day: x.day, holder: c.holder, hold: W.hold(x).length};
				if (out.wreck) break;
			}
			return out;
		});
		ok('0. near home, a fresh wreck with a hold in space a power holds', !!where.wreck, where); if (!where.wreck) throw new Error('none');
		await f.evaluate(w => {
			const D = RiftDebug, g = D.game; window.V = RiftScene.v; window.W = RiftWrecks; window.RR = RiftRivals; window.said = []; const push = g.msgs.push.bind(g.msgs); g.msgs.push = m => { said.push(m.text); return push(m) };
			RiftOutfit.understands = () => true; window.gang = RiftFactions.minors().find(m => m.type == 'criminal').id;
			window.over = (G, up, side, look) => { const b = G.body, s = D.s, a = D.gsAt(G, [side || 0, 0]), x = a.rot.slice(0, 3); s.p = V.add(a.pos, V.mul(a.up, up)); s.v = RiftFlight.frameAt(RiftScene.worldFrame(b), s.p).v; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation(look ? V.norm(V.sub(D.gsAt(G, [0, 0]).pos, s.p)) : x, a.up); g.cruise.on = false; g.throttle = 0; g.ap = null; g.landed = null };
			window.low = RiftLanding.lowest(RiftShips.hull(g.P.ship.model), true, 0).d; window.site = () => g.crash.find(q => q.x.id == w.site); window.rec = () => W.recOf(g.P, g.star.id, site().x);
			window.card = G => { D.setTarget(G.tgt); D.step(1); const t = g.hudData.target; return t && {kind: t.kind, dock: t.dock} };
			/* there afresh, with this crew, two days after the wreck fell */
			window.come = (c, rep, age) => { RR.crew = () => c && Object.assign({late: 0, touchy: false}, c); g.rivDone = new Set(); g.P.salvage = undefined; g.P.bounties = {}; if (c) g.P.rep[c.f] = rep; g.day = w.day + (age == null ? 2 : age); D.go(RiftGalaxy.lookup(w.id, null)); for (const n of g.npcs) n.gone = true; g.npcs = []; g.cans = []; said.length = 0; D.game.pcs.hull = D.game.pcs.hullMax; D.game.pcs.dead = false };
			window.hang = (n, up, side) => { for (let i = 0; i < n; i++) { over(site(), up, side, true); D.step(1, false) } };
			window.down = side => { over(site(), low - 0.02, side); D.step(2, false); return !!D.landed };
			window.crews = () => g.npcs.filter(n => n.crew && !n.gone); window.alt = n => RiftScene.groundAt(D.scene, site().body, n.s.p, g.t).alt; window.off = n => V.len(V.sub(n.s.p, D.gsAt(site(), [0, 0]).pos));
			window.lic = {k: 'licensed', f: w.holder, ships: ['scavenger', 'tinker']};
		}, where.wreck);
		const a1 = await f.evaluate(() => { come(lic, 0); hang(80, 700, -900); const R = site().riv, L = crews(), a = L.map(n => ({name: n.name, alt: alt(n), h: n.gearH, off: off(n), st: RiftDebug.stanceOf(n), role: n.role})); return {a, claim: R.claim, len: site().x.length, said: said.slice(), card: card(site()), low: RiftDebug.shownFields && 1} });
		ok('1. a licensed crew is on the ground either side of the wreck, neutral, and speaks once', a1.a.length == 2 && a1.a.every(n => Math.abs(n.alt - n.h) < 6 && n.off < a1.len + 160 && n.st != 'hostile' && n.role == 'salvager' && /^Greyhook /.test(n.name)) && a1.claim == 'them' && a1.said.filter(t => RR_LINE.test(t)).length == 1 && / · claimed$/.test(a1.card.kind), a1);
		await f.evaluate(() => { for (let i = 0; i < 90; i++) { over(site(), 45, -site().x.length - 110, true); RiftDebug.step(1) } }); await shot('1-crew');
		const a2 = await f.evaluate(() => { hang(60 * 32, 700, -900); const L = crews(), left = W.holdLeft(site().x, rec()).length, all = W.hold(site().x).length, o = {all, left, aboard: L.map(n => n.cargo.length), cans: RiftDebug.game.cans.filter(c => c.crash).length, still: L.every(n => n.low == 'down'), hull: RiftDebug.game.pcs.hull == RiftDebug.game.pcs.hullMax}; return o });
		ok('2. half a minute on they have a canister of its hold aboard, and it is gone from the ground', a2.left == a2.all - 1 && a2.aboard.reduce((x, y) => x + y) == 1 && a2.cans == a2.left && a2.still && a2.hull, a2);
		const a3 = await f.evaluate(() => { const R = site().riv; R.t = RR.RV.strip - 0.5; said.length = 0; hang(90, 700, -900); const b = rec().b; for (let i = 0; i < 40 && !R.over; i++) { R.t += RR.RV.can; hang(2, 700, -900) } const o = {b, over: R.over, left: W.holdLeft(site().x, rec()).length, said: said.slice()}; hang(60 * 25, 700, -900); o.up = crews().map(n => ({low: n.low, alt: alt(n)})); o.card = card(site()); o.pods = rec().b & 8; return o });
		ok('3. three minutes on the hull is stripped, and with the hold empty they say so and lift off', (a3.b & 5) == 5 && a3.over && !a3.left && a3.said.some(t => /salvagers have stripped/.test(t)) && a3.up.every(n => n.low == 'out' && n.alt > 150) && !/scrap|t of cargo/.test(a3.card.dock.line1), a3);
		const a4 = await f.evaluate(() => { const D = RiftDebug, g = D.game; for (const n of crews()) { n.s.p = V.add(n.s.p, V.mul(V.norm(V.sub(n.s.p, site().body.pos)), 11500)); } hang(3, 700, -900); const gone = !crews().length; D.go(RiftGalaxy.lookup(g.star.id, null)); g.npcs = []; hang(60, 700, -900); return {gone, again: crews().length} });
		ok('4. gone at 11 km, and not back that day', a4.gone && !a4.again, a4);
		/* late, and the pilot down first */
		const b1 = await f.evaluate(() => { come(Object.assign({}, lic, {late: 2}), 0); const D = RiftDebug; hang(5, 700, -900); const none = !crews().length, on = down(-site().x.length / 2 - 60); D.step(180, false); const L = crews(), o = {none, on, n: L.length, claim: site().riv.claim, over: site().riv.over, said: said.slice()}; D.step(60 * 20, false); o.low = crews().map(n => [n.low, alt(n)]); return o });
		ok('5. a crew that comes after the pilot is down finds the wreck taken, says so and goes', b1.none && b1.on && b1.n == 2 && b1.claim == 'me' && b1.over && b1.said.some(t => /coming down to the wreck/.test(t)) && b1.said.some(t => /your claim|Beaten to it/.test(t)) && b1.low.every(n => n[0] == 'out' && n[1] > 600), b1);
		const b2 = await f.evaluate(() => { come(Object.assign({}, lic, {late: 1, ships: ['tinker']}), 0); hang(100, 900, -1500); let i = 0; const D = RiftDebug, d0 = crews().map(off)[0]; for (; i < 200 && crews()[0].low == 'in'; i++) hang(60, 900, -1500); const n = crews()[0]; return {d0, secs: i, low: n.low, alt: alt(n), h: n.gearH, claim: site().riv.claim, dead: n.cs.dead} });
		ok('6. and with nobody down it flies in, lands, and works', b2.d0 > 3500 && b2.secs > 20 && b2.secs < 180 && b2.low == 'down' && Math.abs(b2.alt - b2.h) < 6 && b2.claim == 'them' && !b2.dead, b2);
		/* the wary, the neutral, the friendly */
		const c1 = await f.evaluate(() => { const go = (rep, bit) => { come(lic, rep); hang(80, 700, -900); const s0 = said.slice(); W.mark(RiftDebug.game.P, RiftDebug.game.star.id, site().x, bit); hang(3, 700, -900); return {s0, war: site().riv.war, foe: crews().map(n => RiftDebug.stanceOf(n)), said: said.slice(s0.length)} }; return {wary: go(-300, 2), pod: go(-300, 8).war, neutral: go(0, 2), friend: go(300, 2)} });
		ok('7. an unfriendly crew warns, and turns when the pilot takes something; not for a pod', /anything from it and they will fight/.test(c1.wary.s0.join()) && c1.wary.war && c1.wary.foe.every(x => x == 'hostile') && !c1.pod, c1.wary);
		ok('8. a neutral crew and a friendly one let it be', !c1.neutral.war && !c1.friend.war && c1.friend.foe.every(x => x != 'hostile'), c1);
		const c2 = await f.evaluate(() => { come(lic, 300); hang(80, 700, -900); site().riv.t = RR.RV.strip; hang(5, 700, -900); const near = rec().b & 1; hang(5, 700, -4000); return {near, far: rec().b & 1} });
		ok('9. a friendly crew leaves the hull to a pilot who is there for it', !c2.near && c2.far == 1, c2);
		/* the hostile */
		const d1 = await f.evaluate(() => { come({k: 'gang', f: gang, ships: ['jackal', 'jackal']}, -200); const D = RiftDebug, g = D.game; hang(60, 9000, -9000); const L = crews(), o = {n: L.length, role: L.map(n => n.role), st: L.map(n => D.stanceOf(n)), wait: L.every(n => n.low == 'down'), war0: site().riv.war}; hang(5, 1500, -3500); o.war = site().riv.war; o.said = said.slice(); let shots = 0; const s0 = g.pcs.shield + g.pcs.hull; for (let i = 0; i < 60 * 60 && !shots; i++) { over(site(), 1500, -3500, true); D.step(1, false); if (g.shots.some(q => L.some(n => n.id == q.owner))) shots = i } o.shots = shots; o.air = L.map(n => [n.low, alt(n)]); return o });
		ok('10. a gang that thinks ill of the pilot is red from the first, waits till he is within 8 km, then climbs and fires', d1.n == 2 && d1.role.every(r => r == 'pirate') && d1.st.every(x => x == 'hostile') && d1.wait && !d1.war0 && d1.war && d1.shots > 60 && d1.air.some(n => !n[0] && n[1] > 200), d1);
		const d2 = await f.evaluate(() => { come({k: 'gang', f: gang, ships: ['jackal']}, 0); hang(80, 700, -900); const D = RiftDebug, n = crews()[0], g = D.game, a = {role: n.role, st: D.stanceOf(n), low: n.low}; g.shots.push(Object.assign({}, {p: n.s.p.slice(), v: [0, 0, 0]})); g.shots.pop(); return a });
		ok('11. the same gang, neutral to the pilot, works and lets him be', d2.role == 'salvager' && d2.st != 'hostile' && d2.low == 'down', d2);
		const d3 = await f.evaluate(() => { const D = RiftDebug, g = D.game, one = (c, rep) => { come(c, rep); hang(80, 700, -900); const n = crews()[0], r0 = g.P.rep[c.f], a = D.gsAt(site(), n.spot); let k = 0; /* (hold the trigger on it until it knows) */
				for (; k < 600 && !n.provokedByPlayer; k++) { const p = V.add(n.s.p, V.add(V.mul(a.up, 260), V.mul(a.rot.slice(0, 3), 200))); D.s.p = p; D.s.v = n.s.v.slice(); D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.norm(V.sub(n.s.p, p)), a.up); D.setTarget(n); g.mode = 'combat'; g.touch.fire = 1; D.step(1, false) } g.touch.fire = null; const t0 = said.length, o = {k, prov: n.provokedByPlayer, war: site().riv.war, role: n.role}; hang(60 * 9, 900, -1500); o.up = alt(n); D.destroyed(n, true); o.said = said.slice(t0).filter(t => /Crime|Bounty paid/.test(t)); o.b = Object.values(g.P.bounties).reduce((x, y) => x + y, 0); o.rep = g.P.rep[c.f] - r0; return o }; return {lic: one(Object.assign({}, lic, {ships: ['scavenger']}), 0), gang: one({k: 'gang', f: gang, ships: ['jackal']}, 0)} });
		ok('12. fired on, a licensed crew rises to fight; destroying it is a crime against their power', d3.lic.prov && d3.lic.war && d3.lic.role == 'salvager' && d3.lic.up > 150 && d3.lic.b > 0 && d3.lic.rep < -50 && /^Crime/.test(d3.lic.said[0]), d3.lic);
		ok('13. a gang\'s crew fired on is a pirate like any other: a bounty paid, no crime', d3.gang.prov && d3.gang.role == 'pirate' && !d3.gang.b && /^Bounty paid/.test(d3.gang.said[0]), d3.gang);
		/* ten days down */
		const e1 = await f.evaluate(() => { come(null, 0, 11); hang(80, 60, -site().x.length - 60); const o = {b: rec() && rec().b, left: W.holdLeft(site().x, rec()).length, cans: RiftDebug.game.cans.length, card: card(site()), said: said.slice()}; return o });
		ok('14. ten days down others have stripped it: only its recorder is left, and the message says so', (e1.b & 7) == 5 && !e1.left && !e1.cans && /^Holds: recorder$/.test(e1.card.dock.line1) && e1.said.some(t => /Others have stripped it since: only its recorder is left/.test(t)), e1);
		/* the hunters */
		const h0 = await f.evaluate(() => { const D = RiftDebug, g = D.game; for (let i = 0; i < 40; i++) { const th = i * 0.7, r = 900 + i * 11, k0 = [Math.cos(th) * r * RiftGalaxy.SCALE, Math.sin(th) * r * RiftGalaxy.SCALE, 0]; for (const k of RiftGalaxy.starsNear(k0[0], k0[1], k0[2], 4 + i % 5)) { if (k.kind != 'star') continue; const sy = RiftGalaxy.system(k); if (![...sy.planets, ...sy.planets.flatMap(p => p.moons || [])].some(p => p.ruins)) continue; const x = RiftSites.sitesAt(k, 0, W.ctxOf(k, g.day)).find(x => ['field', 'outlier'].includes(x.kind)); if (x) return {id: k.id, at: [k.x, k.y, k.z], site: x.id} } } return null });
		ok('15. a ruin to land at, far out', !!h0, h0);
		if (h0) {
			const h1 = await f.evaluate(h => { const D = RiftDebug, g = D.game; RR.hunters = () => ({k: 'gang', f: gang, ships: ['jackal'], late: 0, touchy: false, hunt: true}); const go = rep => { g.rivDone = new Set(); g.P.rep[gang] = rep; D.go(RiftGalaxy.lookup(h.id, h.at)); for (const n of g.npcs) n.gone = true; g.npcs = []; said.length = 0; window.ruin = g.gsites.find(q => q.x.id == h.site); const hg = (n, up, side) => { for (let i = 0; i < n; i++) { over(ruin, up, side, true); D.step(1, false) } }; hg(60, 1700, -900); const n = g.npcs.find(n => n.crew), p = ruin.Lo.plazas.reduce((a, b) => b.r > a.r ? b : a), o = {n: !!n, d: n && V.len(V.sub(n.s.p, D.gsAt(ruin, p.c).pos)), st: n && D.stanceOf(n), role: n && n.role, war: ruin.riv.war, said: said.slice()}; if (rep >= 0) { ruin.riv.t = 1e3; hg(3, 1700, -900); o.over = ruin.riv.over; o.low = n.low } return o }; return {calm: go(0), foe: go(-200)} }, h0);
			ok('16. relic hunters stand on the plaza: neutral, they wait a while and go; ill disposed, they rise and attack', h1.calm.n && h1.calm.d < 20 && h1.calm.st != 'hostile' && !h1.calm.war && h1.calm.over && h1.calm.low == 'out' && h1.foe.n && h1.foe.role == 'pirate' && h1.foe.war, h1);
		}
		ok('17. no errors', T.errs.length == 0, T.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) }
	await T.close(); done();
})();
