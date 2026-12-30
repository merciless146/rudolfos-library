/* Rifthelm: the Core's story, Act III, as a player meets it, in Chromium (Playwright): tide.js; docs/plan-rifthelm-core.md, M6.6.
   As shipped, a power told: the Riftborn off a woken anchorage seen off, another lost to them and asleep, the Lock at the Maw
   (come to, drawn, solid, its three docks, the patron's ships, the carrier that mends), the Echo of the ship flown, and the act's end kept
   through the page loaded again.
     node tests/rifthelm_tide_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8768), {width: 1280, height: 720});
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(500); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	const card = id => f.evaluate(id => { const c = document.getElementById(id); return c && {text: c.innerText.replace(/\s+/g, ' '), acts: [...c.querySelectorAll('[data-act]')].map(b => b.dataset.act)} }, id);
	const screen = async n => { await f.click('#port [data-screen="' + n + '"]'); await sleep(300) };
	const leave = async () => { await screen('launch'); await f.click('#port [data-act="launch"]'); await sleep(400) };
	const story = () => f.evaluate(() => JSON.parse(JSON.stringify(RiftDebug.game.P.story)));
	const go = id => f.evaluate(id => { const D = RiftDebug, g = D.game; g.msgs.length = 0; D.enterStar(id == 'heart' ? RiftGalaxy.HEART : RiftExplore.starById(id)); const tide = g.npcs.filter(n => n.role == 'riftborn').length; g.npcs.length = 0; D.step(3); return {said: g.msgs.map(m => m.text), nav: D.navList().map(t => t.kind + '|' + t.name), port: g.port, tide, tw: g.tw && D.twCard(), lk: g.lk && D.lkCard()} }, id);
	const near = () => f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v; g.msgs.length = 0; g.cruise.on = false; D.s.p = V.add(g.tw.pos, [9000, 0, 0]); D.s.v = [0, 0, 0]; D.step(2); return {n: g.tw.crew ? g.tw.crew.length : 0, roles: (g.tw.crew || []).map(n => n.role), d: (g.tw.crew || []).map(n => Math.round(V.len(V.sub(n.s.p, D.s.p)))), listed: D.navList().some(t => t.kind == 'tidewing'), said: g.msgs.map(m => m.text)} });
	try {
		/* two bearings, the pilot's own power told */
		const pl = await f.evaluate(() => { const g = RiftDebug.game, P = g.P, a = {cls: 'trefoil', anchorage: true}, A = RiftEchoes, W = RiftVaults, v = RiftStory.places().vaults; P.artifacts = [0, 1, 2].map(i => ({k: 'lodestone', s: 'x|s' + i, n: 'L', w: '', h: null, v: 4000, r: 1, p: 1})); RiftStory.docked(P, a, g.day); RiftStory.hear(P, a, g.day); for (let i = 0; i < 3; i++) A.read(P, a, g.day); A.settled(P, 'warn', g.day); W.arrived(P, v[0].star, g.day); W.opened(P, v[0].star, W.site(0).id, g.day); W.choose(P, 'power:' + P.origin, g.day); W.beaten(P, v[1].star, g.day); W.opened(P, v[1].star, W.site(1).id, g.day); return RiftStory.places() });
		const at1 = await f.evaluate(() => RiftTide.dockAt(RiftDebug.game.P)), g1 = await go(at1.star);
		ok('1. the anchorage they gather off: the Steward calls, and they are a navigation target with a card', g1.port && g1.port.woken && g1.said.some(t => /^Steward: “They hold still off \S/.test(t)) && g1.nav.includes('tidewing|Riftborn at the anchorage') && /^3 Riftborn ships/.test(g1.tw.dock.line1), g1);
		const n1 = await near(); await shot('wave');
		ok('2. come near, they attack: three, round where they held', n1.n == 3 && n1.roles.every(r => r == 'riftborn') && !n1.listed && n1.said.some(t => /^The Riftborn turn towards you/.test(t)) && n1.d.every(d => d > 2000 && d < 15000), n1);
		const h1 = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.msgs.length = 0; for (const n of g.tw.crew) n.cs.dead = true; D.step(2); return {tw: g.tw, said: g.msgs.map(m => m.text)} }), s1 = await story();
		ok('3. beaten: it is held, one of three, and they gather off another', !h1.tw && s1.o.holding == 1 && h1.said.some(t => /is still answering/.test(t)) && (await f.evaluate(() => RiftTide.dockAt(RiftDebug.game.P).star)) != at1.star, [h1, s1]);
		const at2 = await f.evaluate(() => RiftTide.dockAt(RiftDebug.game.P)); await go(at2.star); await near();
		const l2 = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.msgs.length = 0; D.lose('a test'); const said = g.msgs.map(m => m.text); D.step(3); return said }), g2 = await go(at2.star);
		ok('4. the ship lost to them: that anchorage closes its doors, and is no port until it wakes', l2.some(t => /has closed its doors/.test(t)) && !g2.port && !g2.tw, [l2, g2]);
		const r2 = await f.evaluate(id => { const g = RiftDebug.game, day = g.day; const w = RiftStory.awake(g.P, day + 31); return w.includes(id) && !RiftStory.awake(g.P, day).includes(id) }, at2.star); ok('5. a season on it wakes', r2);
		/* the third bearing: the Lock */
		await f.evaluate(() => { const g = RiftDebug.game, P = g.P, W = RiftVaults, v = RiftStory.places().vaults; W.beaten(P, v[2].star, g.day); W.opened(P, v[2].star, W.site(2).id, g.day) });
		const g3 = await go('heart');
		ok('6. at the Maw: Riftborn met on arriving, the Steward names the Lock, a navigation target', g3.tide >= 3 && g3.said.some(t => /^Steward: “That is the Lock/.test(t)) && g3.nav.includes('lock|The Lock') && /0 of 3/.test(g3.lk.dock.line1), g3);
		/* flown there in cruise, from where the jump came out */
		const c3 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v; g.npcs.length = 0; g.nav = g.lk; g.tgt = null; D.s.q = RiftScene.lookRotation(V.norm(V.sub(g.lk.pos, D.s.p)), [0, 0, 1]); D.s.v = [0, 0, 0]; g.cruise = {on: true, v: 1000, charge: 0}; g.throttle = 1; let n = 0; for (; n < 18000 && g.cruise.on; n += 30) { g.npcs.length = 0; D.step(30) } return {t: n / 60, d: V.len(V.sub(D.s.p, g.lk.L.pos)), on: g.cruise.on} });
		ok('7. cruise goes there and drops out beside it', !c3.on && c3.d < 9000 && c3.d > 1500, c3);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, L = g.lk.L; D.s.p = V.add(L.pos, V.add(V.mul(L.n, 3800), V.mul(L.x, 700))); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.norm(V.sub(L.pos, D.s.p)), L.y); g.throttle = 0; D.step(3) }); await shot('lock');
		const h3 = await f.evaluate(() => { const g = RiftDebug.game, k = g.lk; return {help: k.help.map(n => [n.role, n.faction, RiftEncounters.hostile(g.P, n)]), came: g.npcs.filter(n => n.role == 'riftborn').length, said: g.msgs.map(m => m.text).slice(-12), origin: g.P.origin} });
		ok('8. the power\'s three warships and its carrier are there, no foes; Riftborn come through the ring', h3.help.length == 4 && h3.help.every(x => x[1] == h3.origin && !x[2]) && h3.came == 2 && h3.said.some(t => /come through the Lock/.test(t)) && h3.said.some(t => /three warships here/.test(t)), h3);
		/* solid */
		const c4 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, L = g.lk.L, k = L.docks[0]; for (const n of g.npcs) if (n.role == 'riftborn') n.cs.dead = true; const off = RiftTide.ACT.dock + D.s.radius; D.s.p = V.add(k.pos, V.mul(L.n, off + 20)); D.s.v = V.mul(L.n, -40); D.s.fa = false; g.throttle = 0; g.msgs.length = 0; D.step(90); return {h: V.dot(V.sub(D.s.p, k.pos), L.n), said: g.msgs.map(m => m.text)} });
		ok('9. a dock flown into stops the ship', c4.h > 120 && c4.said.some(t => /^Collision with the Lock/.test(t)), c4);
		/* the bearings */
		const put = i => f.evaluate(i => { const D = RiftDebug, g = D.game, V = RiftScene.v, L = g.lk.L, k = L.docks[i]; for (const n of g.npcs) if (n.role == 'riftborn') n.cs.dead = true; D.s.fa = true; g.shots.length = 0; g.pcs.hull = g.pcs.hullMax; g.pcs.shield = 1e7; D.s.p = V.add(k.pos, V.mul(L.n, 200 + D.s.radius)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(L.n, -1), L.y); g.throttle = 0; g.msgs.length = 0; const tgt = V.len(V.sub(g.lk.pos, k.pos)); D.step(120); const mid = {n: RiftTide.fitted(g.P), card: g.lk ? D.lkCard() : g.msgs.map(m => m.text)}; D.step(150); return {mid, tgt, n: RiftTide.fitted(g.P), said: g.msgs.map(m => m.text), came: g.npcs.filter(n => n.role == 'riftborn' && !n.cs.dead).length} }, i);
		const p0 = await put(0); await shot('dock');
		ok('10. held still at a dark dock, which is the target, for four seconds: the bearing goes in, and more Riftborn come', p0.tgt < 1 && p0.mid.n == 0 && /going in/.test(p0.mid.card.dock.line2) && p0.n == 1 && p0.said.some(t => /1 of 3/.test(t)) && p0.said.some(t => /It knows the shape/.test(t)) && p0.came == 2, p0);
		const p0b = await put(0), p1 = await put(1); ok('11. a filled dock takes no other; the second takes the next', p0b.n == 1 && p1.n == 2, [p0b, p1]);
		/* the carrier mends */
		const m1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, big = g.lk.help.find(n => n.mends); for (const n of g.npcs) if (n.role == 'riftborn') n.cs.dead = true; D.s.p = V.add(big.s.p, V.mul(g.lk.L.n, big.s.radius + 400)); D.s.v = [0, 0, 0]; g.shots.length = 0; g.pcs.shield = 1e7; g.pcs.hull = g.pcs.hullMax * 0.4; g.pcs.load.missiles = 0; g.msgs.length = 0; D.step(300); return {hull: g.pcs.hull / g.pcs.hullMax, said: g.msgs.map(m => m.text)} }); await shot('carrier');
		ok('12. beside the carrier the ship is mended and rearmed', m1.hull == 1 && m1.said.some(t => /repaired and rearmed/.test(t)), m1);
		/* the Echo */
		const p2 = await put(2), e1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, e = g.lk.echo && g.lk.echo[0]; if (!e) return null; D.s.p = V.add(g.lk.L.pos, V.mul(g.lk.L.n, 1500)); e.s.p = V.add(D.s.p, V.add(V.mul(RiftFlight.forward(D.s), 45), V.mul(g.lk.L.y, -6))); e.s.v = [0, 0, 0]; e.pos = e.s.p; return {n: g.lk.echo.length, id: e.ship.id, mine: g.P.ship.model, hull: e.cs.hullMax / g.pcs.hullMax, name: e.name, guns: e.cs.load.guns.map(x => x.kind).join(), my: g.pcs.load.guns.map(x => x.kind).join(), tgt: g.tgt == e, story: g.P.story.m.echo} }); await f.evaluate(() => RiftDebug.step(1)); await shot('echo');
		ok('13. the third in, the Echo comes out of the ring: the ship flown, half as strong again', p2.n == 3 && e1 && e1.n == 1 && e1.id == e1.mine && Math.abs(e1.hull - 1.5) < 0.01 && e1.guns == e1.my && e1.name == 'The Echo' && e1.tgt && e1.story == 1 && p2.said.some(t => /^The Echo comes out of the ring/.test(t)), [p2, e1]);
		const fight = await f.evaluate(() => { const D = RiftDebug, g = D.game, e = g.lk.echo[0], V = RiftScene.v; e.s.p = V.add(D.s.p, V.mul(g.lk.L.n, 1500)); D.step(120); return {foe: !!(e.foe && e.foe.player), mode: e.ai.mode, alive: !e.cs.dead} });
		ok('14. and it fights the pilot', fight.foe && fight.mode == 'attack' && fight.alive, fight);
		const back = await go('heart'); const again = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v; D.s.p = V.add(g.lk.L.pos, V.mul(g.lk.L.n, 9000)); D.s.v = [0, 0, 0]; D.step(3); return {n: g.lk.echo ? g.lk.echo.length : 0, tide: g.npcs.filter(n => n.tide).length} });
		ok('15. left and come back to: it waits in the ring, and the bearings are where they were put', back.said.some(t => /still there, in the ring/.test(t)) && again.n == 1 && !again.tide && (await story()).f.lk == 7, [back, again]);
		const b1 = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.msgs.length = 0; g.lk.echo[0].cs.dead = true; D.step(3); return {said: g.msgs.map(m => m.text), echo: g.lk.echo, card: D.lkCard()} }), s5 = await story();
		ok('16. beaten: the Lock is open; "The setting" begins, and the tide stays until it is made', s5.m.echo == 2 && s5.m.setting == 1 && s5.f.tide == 1 && !b1.echo && b1.said.some(t => /The Lock is open/.test(t)) && /waits/.test(b1.card.dock.line2), [b1, s5]);
		/* at a dock */
		const free = await f.evaluate(() => { const g = RiftDebug.game, a = RiftTide.dockAt(g.P).star; return RiftStory.awake(g.P, g.day).find(x => x != a) }); await go(free); await f.evaluate(() => { RiftDebug.step(2, true); RiftDebug.dock() }); await sleep(600); await screen('contacts'); const c6 = await card('steward'); await shot('steward'); await screen('status'); const j6 = await card('journal'); await shot('journal');
		ok('17. at a dock the Steward says what is left, and asks how the Lock should be set; the journal has it, and the anchorages still to hold', /has to be told how to stand/.test(c6.text) && /gathering off/.test(c6.text) && c6.acts.includes('storysetask') && /how the Lock should be set/.test(j6.text) && !/still being made/.test(j6.text) && /1 of 3 times/.test(j6.text) && j6.acts.includes('storyplot'), [c6, j6]);
		await leave(); await sleep(300); await go(free); await f.evaluate(() => { RiftDebug.dock() }); await sleep(800);
		const kept = await pg.evaluate(() => Object.values(window.SAVES).map(x => JSON.stringify(x)).filter(x => /story/.test(x) && /lk/.test(x)).length); ok('18. the save has it', kept >= 1, kept);
		ok('19. no errors', !errs.length, errs.slice(0, 4));
	} finally { await close() }
	done();
})().catch(e => { console.log('FAIL (threw) ' + (e && e.stack || e)); process.exit(1) });
