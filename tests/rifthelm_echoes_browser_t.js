/* Rifthelm: the Core's story, Act I, as a player meets it, in Chromium (Playwright): echoes.js; docs/plan-rifthelm-core.md,
   M6.4. As shipped (no ?story=1): the Marshals at the Rift's Maw, the Steward heard, lodestones read, the Riftborn wing in
   the Hearth (its target and card, its attack, its end), the port warned instead, the act's end.
     node tests/rifthelm_echoes_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8764), {width: 1280, height: 720});
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(400); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	const dockAt = id => f.evaluate(id => { const D = RiftDebug, g = D.game, p = D.enterStar(RiftExplore.starById(id)); D.step(2, true); g.npcs.length = 0; g.msgs.length = 0; D.dock(); return {maw: !!(p && p.maw), anchorage: !!(p && p.anchorage), said: g.msgs.map(m => m.text)} }, id);
	const contacts = async () => { await sleep(500); await f.click('#port [data-screen="contacts"]'); await sleep(300) };
	const card = id => f.evaluate(id => { const c = document.getElementById(id); return c && {text: c.innerText.replace(/\s+/g, ' '), acts: [...c.querySelectorAll('[data-act]')].map(b => b.dataset.act)} }, id);
	const leave = async () => { await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(400) };
	const press = async (id, act) => { await f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); await f.click('#' + id + ' [data-act="' + act + '"]'); await sleep(500); return f.evaluate(() => RiftDebug.game.msgs.map(m => m.text)) };
	const lode = n => f.evaluate(n => { RiftDebug.game.P.artifacts = [...Array(n)].map((_, i) => ({k: 'lodestone', s: 'x|s' + i, n: 'L', w: '', h: null, v: 4000, r: 1, p: 1})) }, n);
	try {
		/* the Marshals */
		await lode(0); const m0 = await dockAt('R:heart'); await contacts(); const c0 = await card('marshals');
		ok('1. at the Rift\'s Maw, the Marshals\' desk is among the contacts', m0.maw && c0 && c0.acts.join() == 'storymarshals', [m0, c0]);
		const a1 = await press('marshals', 'storymarshals'), c1 = await card('marshals'); await shot('marshals');
		ok('2. asked, they tell of the vaults and the anchorages; the journal begins', /lodestone in each/.test(c1.text) && a1.some(t => /^Journal: A voice in the dock/.test(t)) && c1.acts.join() == 'storywhere', [a1, c1]);
		const a2 = await press('marshals', 'storywhere'), r2 = await f.evaluate(() => { const g = RiftDebug.game; return {to: g.route && g.route.to, found: Object.keys(g.P.explore.found || {}).filter(k => /precursor/.test(k))} });
		ok('3. asked where: the nearest vault is named and marked, a route to it plotted, an anchorage named', a2.some(t => /^The nearest vault still shut: /.test(t)) && a2.some(t => /^The nearest other anchorage: /.test(t)) && r2.found.length == 1 && r2.to && r2.found[0].startsWith(r2.to), [a2, r2]);
		await leave();
		/* the Steward */
		await lode(2); const hav = await f.evaluate(() => RiftEchoes.nextHaven(RiftGalaxy.lookup('R:heart')).star.id); await dockAt(hav); await contacts(); await press('steward', 'steward'); const c4 = await card('steward'); await shot('steward');
		ok('4. at an anchorage with two lodestones, the Steward is heard: who it is, what it wants, and a lodestone can be handed over', /I am the Steward/.test(c4.text) && /\(2 aboard\)/i.test(c4.text) && c4.acts.join() == 'stewardread', c4);
		await press('steward', 'stewardread'); const c5 = await card('steward'), a5 = await press('steward', 'stewardread'), c6 = await card('steward'); await shot('read');
		const S = await f.evaluate(() => { const g = RiftDebug.game; return {n: g.P.story.n, r: g.P.story.r, left: g.P.artifacts.length} });
		ok('5. each read is one fewer aboard, and points into the Core; the second tells of the Riftborn on the near side', /The first is read/.test(c5.text) && /The second points to/.test(c6.text) && S.r == 2 && S.left == 0 && S.n && a5.some(t => /^Journal: On the near side/.test(t)) && c6.acts.join() == 'storywhere', [c5, a5, c6, S]);
		await f.click('#port [data-screen="status"]'); await sleep(300); const j = await card('journal');
		ok('6. the journal names the place, and offers a route to it', /On the near side/.test(j.text) && j.acts.includes('storyplot') && /The lodestones read point into the Core/.test(j.text), j);
		await leave();
		/* the near side: fought */
		const keep = await f.evaluate(() => JSON.stringify(RiftDebug.game.P.story));
		const go = await f.evaluate(id => { const D = RiftDebug, g = D.game, V = RiftScene.v; g.msgs.length = 0; D.enterStar(RiftExplore.starById(id)); D.step(3); g.npcs.length = 0; const N = g.ns; return {ns: !!N, nav: D.navList().filter(t => t.kind == 'riftwing').map(t => t.name), said: g.msgs.map(m => m.text), card: N && D.nsCard(), far: N && V.len(V.sub(N.pos, D.station.c))} }, S.n);
		ok('7. in that system the wing is a navigation target with a card, well off the port; the Steward calls', go.ns && go.nav.join() == 'Riftborn wing' && go.said.some(t => /^Steward: “This is the place/.test(t)) && /they attack/.test(go.card.dock.line2) && go.far > 90000, go);
		const near = await f.evaluate(() => { const D = RiftDebug, g = D.game, V = RiftScene.v, N = g.ns; g.nav = N; g.cruise.on = false; g.msgs.length = 0; D.s.p = V.add(N.pos, [0, 0, 11000]); D.s.q = RiftScene.lookRotation([0, 0, -1], [0, 1, 0]); D.s.v = [0, 0, 0]; D.step(2); return {n: (N.crew || []).length, foe: N.crew && N.crew.every(n => RiftEncounters.hostile(g.P, n)), listed: D.navList().filter(t => t.kind == 'riftwing').length, said: g.msgs.map(m => m.text)} }); await shot('wing');
		ok('8. come within 14 km, three Riftborn attack', near.n == 3 && near.foe && near.listed == 0 && near.said.some(t => /The Riftborn turn towards you: 3 ships/.test(t)), near);
		const back = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; const p = D.s.p.slice(); D.s.p = RiftScene.v.add(g.ns.pos, [0, 0, 60000]); D.step(2); const waits = !g.ns.crew && D.navList().some(t => t.kind == 'riftwing'); D.s.p = p; D.step(2); return {waits, again: (g.ns.crew || []).length} });
		ok('9. left unbeaten, they are back where they were, and nothing is lost', back.waits && back.again == 3, back);
		const beat = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.msgs.length = 0; const w0 = JSON.stringify(g.P.wallet); for (const n of g.ns.crew) n.cs.dead = true; D.step(2); return {near: g.P.story.f.near, m: g.P.story.m.nearside, paid: JSON.stringify(g.P.wallet) != w0, ns: g.ns, said: g.msgs.map(m => m.text)} });
		ok('10. beaten: the power pays and remembers, the Steward calls, the mission is done', beat.near == 1 && beat.m == 2 && beat.paid && !beat.ns && beat.said.some(t => /^The Riftborn wing is destroyed\. The .* pays /.test(t)) && beat.said.some(t => /^Steward: “That wing is gone/.test(t)), beat);
		const calm = await f.evaluate(() => { RiftDebug.step(5); return RiftDebug.game.ns });
		ok('11. and it does not come back', !calm, calm);
		/* or the port warned */
		await f.evaluate(k => { RiftDebug.game.P.story = JSON.parse(k) }, keep); await dockAt(S.n); await contacts(); const h0 = await card('harbour'), lk = await f.evaluate(() => /You can't understand/.test(document.querySelector('#port').innerText)); await shot('harbour');
		const h1 = await press('harbour', 'storywarn'), h2 = await card('harbour');
		ok('12. or docked there, the harbour office can be told instead (a pilot with no word of its language, too): done too', lk && /no word in common/.test(h0.text) && h0 && h0.acts.join() == 'storywarn' && h1.some(t => /sends its patrols out/.test(t)) && !h2.acts.length && /patrols have gone out/.test(h2.text) && await f.evaluate(() => RiftDebug.game.P.story.f.near == 2), [h0, h1, h2]);
		await leave(); const gone = await f.evaluate(() => { RiftDebug.step(5); return !RiftDebug.game.ns }); ok('13. launched again, the wing is gone', gone);
		/* the end of the act */
		await lode(1); await dockAt(hav); await contacts(); await press('steward', 'stewardread'); const c9 = await card('steward'); await shot('end');
		await f.click('#port [data-screen="status"]'); await sleep(300); const j9 = await card('journal'), st = await f.evaluate(() => RiftDebug.game.P.story);
		ok('14. the third read ends the act: the Steward names the three places and gives its chart, and Act II begins (rifthelm_vaults_browser_t.js)', /Three stones, three places/.test(c9.text) && /chart of the crowded stars is in your ship/.test(c9.text) && !c9.acts.length && /Through the crowd/.test(j9.text) && j9.acts.includes('storyplot') && st.a == 2 && st.m.crowd == 1 && st.r == 3, [c9, j9, st]);
		ok('15. no errors', !errs.length, errs.slice(0, 4));
	} finally { await close() }
	done();
})().catch(e => { console.log('FAIL (threw) ' + (e && e.stack || e)); process.exit(1) });
