/* Rifthelm: the Core's story, Act II, as a player meets it, in Chromium (Playwright): vaults.js; docs/plan-rifthelm-core.md,
   M6.5. As shipped: the first vault's system reached and its site on the ground, the vault opened, a woken anchorage docked at, the Steward's
   question and the patron told, the rival over the second vault (fought first), coming down at the third (the ship lost to it),
   its command ship, the act's end, and the state kept through the page loaded again.
     node tests/rifthelm_vaults_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8766), {width: 1280, height: 720});
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(500); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	const card = id => f.evaluate(id => { const c = document.getElementById(id); return c && {text: c.innerText.replace(/\s+/g, ' '), acts: [...c.querySelectorAll('[data-act]')].map(b => b.dataset.who || b.dataset.act)} }, id);
	const screen = async n => { await f.click('#port [data-screen="' + n + '"]'); await sleep(300) };
	const leave = async () => { await screen('launch'); await f.click('#port [data-act="launch"]'); await sleep(400) };
	/* to a system: what was said, and what there is to steer for */
	const go = id => f.evaluate(id => { const D = RiftDebug, g = D.game; g.msgs.length = 0; D.enterStar(RiftExplore.starById(id)); D.step(3); g.npcs.length = 0; return {said: g.msgs.map(m => m.text), nav: D.navList().map(t => t.kind + '|' + t.name), sites: g.gsites.map(x => x.x.id), rv: !!g.rv, card: g.rv && D.vtCard(), port: g.port} }, id);
	/* landed by a site's vault and it opened (the survey is the sites' own test's) */
	const open = () => f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, x = g.gsites.find(q => q.x.story != null), a = D.gsAt(x, x.Lo.vault.c); g.msgs.length = 0; D.s.p = V.add(a.pos, V.mul(a.up, 60)); D.s.v = RiftFlight.frameAt(RiftScene.worldFrame(x.body), D.s.p).v; g.cruise.on = false; D.gsVault(x); const crew = g.rv && g.rv.crew || [], up = a.up, h = crew.map(n => V.dot(V.sub(n.s.p, a.pos), up)); return {said: g.msgs.map(m => m.text), n: crew.length, h, wave: !!(g.vaultWave && g.vaultWave.star == g.star.id), foe: crew.every(n => RiftEncounters.hostile(g.P, n))} });
	const story = () => f.evaluate(() => JSON.parse(JSON.stringify(RiftDebug.game.P.story)));
	const near = () => f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, N = g.rv; g.nav = N; g.cruise.on = false; g.msgs.length = 0; D.s.p = V.add(N.pos, [0, 0, 11000]); D.s.q = RiftScene.lookRotation([0, 0, -1], [0, 1, 0]); D.s.v = [0, 0, 0]; D.step(2); return {n: (N.crew || []).length, foe: (N.crew || []).every(n => RiftEncounters.hostile(g.P, n)), listed: D.navList().some(t => t.kind == 'rivalwing'), names: (N.crew || []).map(n => n.name), said: g.msgs.map(m => m.text)} });
	const beat = () => f.evaluate(() => { const D = RiftDebug, g = D.game; g.msgs.length = 0; for (const n of g.rv.crew) n.cs.dead = true; D.step(2); return {rv: g.rv, said: g.msgs.map(m => m.text)} });
	try {
		const pl = await f.evaluate(() => { const g = RiftDebug.game, P = g.P, a = {cls: 'trefoil', anchorage: true}, A = RiftEchoes; P.artifacts = [0, 1, 2].map(i => ({k: 'lodestone', s: 'x|s' + i, n: 'L', w: '', h: null, v: 4000, r: 1, p: 1})); RiftStory.docked(P, a, g.day); RiftStory.hear(P, a, g.day); for (let i = 0; i < 3; i++) A.read(P, a, g.day); A.settled(P, 'warn', g.day); return RiftStory.places() });
		const v = pl.vaults.map(x => x.star), g0 = await go(pl.anchorages[0][0]); ok('1. before the first vault is opened its anchorages sleep: no port there', !g0.port, g0);
		const g1 = await go(v[0]), s1 = await story();
		ok('2. the first vault\'s system reached: the Steward calls, and a Precursor site is a navigation target on its world', g1.said.some(t => /^Steward: “This is the place/.test(t)) && g1.nav.some(t => /^groundsite\|Precursor site/.test(t)) && s1.m.vault1 == 1 && !g1.rv, g1);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, x = g.gsites.find(q => q.x.story != null), a = D.gsAt(x, [0, 0]), side = V.norm(V.cross(a.up, [0, 0, 1])); D.s.p = V.add(a.pos, V.add(V.mul(a.up, 260), V.mul(side, 700))); D.s.q = RiftScene.lookRotation(V.norm(V.sub(V.add(a.pos, V.mul(a.up, 30)), D.s.p)), a.up); D.s.v = RiftFlight.frameAt(RiftScene.worldFrame(x.body), D.s.p).v; g.cruise.on = false; D.step(3) }); await shot('site');
		const up = await f.evaluate(() => RiftDebug.game.npcs.filter(n => n.warden && n.warden.pylon).length); ok('3. come down to it: its guardian pylons stand', up >= 2, up);
		const o1 = await open(), s2 = await story();
		ok('4. its vault opened: the first bearing, the guardians called, and the anchorages near it answer', o1.wave && !o1.n && s2.b == 1 && s2.m.patrons == 1 && s2.w.length == pl.anchorages[0].length && o1.said.some(t => /^Steward: “That is a bearing/.test(t)), [o1, s2]);
		/* the woken anchorage */
		const g2 = await go(pl.anchorages[0][0]); await shot('anchorage'); await f.evaluate(() => { RiftDebug.step(2, true); RiftDebug.dock() }); await sleep(600);
		for (const n of ['market', 'station', 'bulletin', 'outfitting', 'shipyard']) if (await f.$('#port [data-screen="' + n + '"]')) { await screen(n); if (n == 'market') await shot('market') }
		await screen('contacts'); const c1 = await card('steward'); await shot('patrons');
		ok('5. a woken anchorage in the Core is docked at, its screens open, and the Steward asks whom to tell', g2.port && g2.port.woken && /Whom shall I tell/.test(c1.text) && c1.acts.length >= 5 && c1.acts.includes('nobody') && c1.acts[0].startsWith('power:'), [g2.port, c1]);
		await screen('status'); const j1 = await card('journal'); await screen('contacts');
		ok('6. the journal says where that can be done, with a route', /tell the Steward whom to tell/.test(j1.text) && j1.acts.includes('storyplot'), j1);
		await f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); await f.click('#steward [data-who="marshals"]'); await sleep(500); const c2 = await card('steward'), s3 = await story(); await shot('told');
		ok('7. the Marshals told: the question is gone, the Steward warns of a rival, the other two vaults are to be opened', s3.p == 'marshals' && s3.m.vaults == 1 && c2.acts.every(a => a == 'storyplot') && /sent, to the Interstellar Marshals/.test(c2.text) && !/Sector \S+ (Syndicate|Cartel|Reavers|Knives)/.test(c2.text) && /You will not be alone at either/.test(c2.text), [c2, s3]);
		await leave();
		/* the second vault: the rival fought first */
		const g3 = await go(v[1]); ok('8. over the second vault the rival waits: a navigation target with a card; the Steward calls', g3.rv && g3.nav.includes('rivalwing|Rival ships') && /ships$/.test(g3.card.dock.line1) && /they attack/.test(g3.card.dock.line2) && g3.said.some(t => /^Steward: “There are ships over/.test(t)) && g3.nav.some(t => /Precursor site/.test(t)), g3);
		const n3 = await near(); await shot('rival'); const b3 = await beat(), s4 = await story();
		ok('9. come near, they attack; beaten, the vault is the pilot\'s to open', n3.n >= 2 && n3.foe && !n3.listed && n3.said.some(t => /^Under attack by/.test(t)) && !b3.rv && s4.f.v1 == 1 && b3.said.some(t => /is yours to open/.test(t)), [n3, b3, s4.f]);
		const o2 = await open(), s5 = await story(); ok('10. opened in peace: no guardians, no rival, a second bearing', !o2.n && !o2.wave && s5.b == 2 && s5.f.v1 == 3, [o2, s5]);
		/* the third: opened under their eyes, and the ship lost */
		await go(v[2]); const o3 = await open(), s6 = await story(); await shot('down');
		ok('11. the third opened with the rival there: they come down on the site from above, and the bearing is not safe yet', o3.n >= 2 && o3.foe && o3.h.every(h => h > 1000) && !o3.wave && s6.b == 2 && s6.f.v2 == 2 && o3.said.some(t => /they are coming down/.test(t)), [o3, s6]);
		const l = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(5); g.msgs.length = 0; D.lose('a test'); const said = g.msgs.map(m => m.text); D.step(3); return {said, at: g.star.id, v2: g.P.story.f.v2, b: g.P.story.b} });
		ok('12. the ship lost in that fight: they have it, and the Steward says where it went', l.v2 == 4 && l.b == 2 && l.at != v[2] && l.said.some(t => /^Steward: “They have the bearing/.test(t)), l);
		const base = await f.evaluate(() => RiftVaults.base(RiftDebug.game.P).star), g4 = await go(base), n4 = await near(), b4 = await beat(), s7 = await story();
		ok('13. their command ship is where it said; beaten, the bearing is back and the act over', g4.rv && g4.nav.includes('rivalwing|Command ship') && n4.names.some(x => /^Command ship/.test(x)) && s7.b == 3 && s7.m.vaults == 2 && b4.said.some(t => /not even scratched/.test(t)), [g4, n4, b4, s7]);
		await go(pl.anchorages[2][0]); await f.evaluate(() => { RiftDebug.step(2, true); RiftDebug.dock() }); await sleep(600); await screen('contacts'); const c5 = await card('steward'); await screen('status'); const j5 = await card('journal'); await shot('end');
		ok('14. at a dock by the third vault the Steward goes on to the next act: the Lock has shown itself, and the journal has a route to it', /The Lock has shown itself/.test(c5.text) && /Act III: The tide/.test(j5.text) && /Plot a route to The Maw/i.test(j5.text), [c5, j5]);
		/* kept: the page loaded again */
		await leave(); await sleep(300); await go(pl.anchorages[1][0]); await f.evaluate(() => { RiftDebug.dock() }); await sleep(800);
		const kept = await pg.evaluate(() => Object.values(window.SAVES).map(x => JSON.stringify(x)).filter(x => /story/.test(x) && /v2/.test(x)).length);
		await pg.evaluate(() => { const i = document.getElementById('f'); i.src = i.src }); let g = null; for (let i = 0; i < 150 && !g; i++) { await sleep(200); g = pg.frames().find(x => x.url().includes('/www/index.html')); if (g && !await g.evaluate(() => !!(window.RiftDebug && RiftDebug.game.docked) || !!document.querySelector('#ovBody button[data-i], [data-slot]')).catch(() => false)) g = null }
		if (g && await g.evaluate(() => !(window.RiftDebug && RiftDebug.game.docked))) { await g.click('#ovBody [data-slot], #ovBody button[data-i]').catch(() => {}); await sleep(5000) }
		const r = g && await g.evaluate(() => { const g = window.RiftDebug && RiftDebug.game; return g && {docked: g.docked, port: g.port, story: g.P.story && g.P.story.b, txt: document.body.innerText.slice(0, 300)} }).catch(e => String(e));
		ok('15. saved docked at a woken anchorage and loaded again: docked there still, with the story as it was', kept >= 1 && r && r.docked && r.port && r.port.woken && r.story == 3, [kept, r]);
		ok('16. no errors', !errs.length, errs.slice(0, 4));
	} finally { await close() }
	done();
})().catch(e => { console.log('FAIL (threw) ' + (e && e.stack || e)); process.exit(1) });
