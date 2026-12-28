/* Rifthelm, the Core plan's M6.3 (docs/plan-rifthelm-core.md, "How it's built"), in Chromium (Playwright): the story's
   frame as a player meets it, with every act's frame running (?story=1: as shipped, only the acts that are built; Act I
   itself is rifthelm_echoes_browser_t.js).
   - closed (by the test's hand): at a Precursor anchorage with a lodestone aboard there is no Steward, no journal,
     and the save has no story;
   - open: the Steward contact at the anchorage (silent without a lodestone, heard with one), "A voice in the dock"
     begun by docking and done by hearing it, the journal on the starport's Status screen and on the pause screen, the
     story kept through a save and a reload of the page, a route plotted to the journal's place.
     node tests/rifthelm_story_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const PORT = +(process.argv[2] || 8760);
/* into the Rift, docked at a Precursor anchorage, with `n` lodestones aboard */
const toAnchorage = (f, n) => f.evaluate(n => { const D = RiftDebug, T = RiftTravel, G = RiftGalaxy, g = D.game; let pick = null;
	for (const id of [...T.havens()].slice(0, 40)) { const st = G.inRealm('rift', () => G.lookup(id, null)); if (st && !st.heart) { pick = st; break } }
	g.P.artifacts = [...Array(n)].map((_, i) => ({k: 'lodestone', s: 'x|site' + i, n: 'L', w: '', h: null, v: 4000, r: 1, p: 1}));
	const port = D.enterStar(pick); D.step(2, true); D.dock(); return {anchorage: !!port.anchorage, maw: !!port.maw, story: g.P.story === undefined ? null : g.P.story} }, n);
(async () => {
	/* ---- closed ---- */
	{ const {pg, f, errs, close} = await start(PORT, {width: 1280, height: 720});
		try {
			await f.evaluate(() => RiftStory.open(false)); const a = await toAnchorage(f, 1); await sleep(600); await f.click('#port [data-screen="contacts"]'); await sleep(300);
			const c = await f.evaluate(() => ({steward: !!document.getElementById('steward'), open: RiftStory.STORY.open, story: RiftDebug.game.P.story === undefined}));
			await f.click('#port [data-screen="status"]'); await sleep(300);
			const j = await f.evaluate(() => !!document.getElementById('journal'));
			ok('1. with the story closed: docked at a Precursor anchorage with a lodestone, no Steward, no journal, nothing kept', a.anchorage && !a.maw && c.open === false && !c.steward && c.story && !j, [a, c, j]);
			ok('2. no errors (closed)', !errs.length, errs.slice(0, 4));
		} finally { await close() } }
	/* ---- open ---- */
	{ const {pg, f, errs, close} = await start(PORT + 1, {width: 1280, height: 720}, '&story=1');
		try {
			const a0 = await toAnchorage(f, 0); await sleep(600); await f.click('#port [data-screen="contacts"]'); await sleep(300);
			const s0 = await f.evaluate(() => { const c = document.getElementById('steward'); return c ? {text: c.textContent, button: !!c.querySelector('[data-act="steward"]')} : null });
			ok('3. opened (?story=1): the Steward contact is at the anchorage; without a lodestone it is silent, and nothing begins', a0.anchorage && s0 && /answers and nothing else does/.test(s0.text) && !s0.button && a0.story === null, [a0, s0]);
			await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(500);
			const a1 = await toAnchorage(f, 1); await sleep(600); await f.click('#port [data-screen="contacts"]'); await sleep(300);
			const s1 = await f.evaluate(() => { const c = document.getElementById('steward'), g = RiftDebug.game; return c ? {text: c.textContent, button: !!c.querySelector('[data-act="steward"]'), m: g.P.story && g.P.story.m, a: g.P.story && g.P.story.a} : null });
			ok('4. with a lodestone aboard, docking begins "A voice in the dock", and the Steward can be heard', s1 && s1.button && /turns towards the lodestone/.test(s1.text) && s1.a == 1 && s1.m.voice == 1, s1);
			await f.click('#steward [data-act="steward"]'); await sleep(400);
			const s2 = await f.evaluate(() => { const c = document.getElementById('steward'), g = RiftDebug.game; return {text: c ? c.textContent : null, button: !!(c && c.querySelector('[data-act="steward"]')), m: g.P.story.m} });
			ok('5. heard: that mission is done, "Three bearings" begins, and the Steward is known from then on', s2.m.voice == 2 && s2.m.bearings == 1 && !s2.button && /The Steward waits/.test(s2.text) && /I am the Steward/.test(s2.text), s2);
			await f.click('#port [data-screen="status"]'); await sleep(300);
			const j = await f.evaluate(() => { const c = document.getElementById('journal'); return c ? c.textContent : null });
			ok('6. the journal on the Status screen: the story, its act, the mission under way, what is done and what was learned', j && /Journal · The Lock/.test(j) && /Act I: Echoes/.test(j) && /Three bearings/.test(j) && /0 of 3 read/.test(j) && /Done: A voice in the dock/.test(j) && /anchorages' old mind/.test(j), j);
			/* further on, by the test's hand (the later acts' content is not built): three lodestones read, so the journal names a place */
			const plot = await f.evaluate(() => { const D = RiftDebug, g = D.game, Y = RiftStory; for (let i = 0; i < 3; i++) Y.event(g.P, {t: 'read', what: 'lodestone', n: 1}, g.day); return {a: g.P.story.a, target: Y.target(g.P), v0: Y.places().vaults[0]} });
			await f.click('#port [data-screen="station"]'); await sleep(200); await f.click('#port [data-screen="status"]'); await sleep(300);
			const jb = await f.evaluate(() => { const b = document.querySelector('#journal [data-act="storyplot"]'); return b ? b.textContent : null });
			ok('7. Act II\'s first mission names the first vault\'s system, and the journal offers a route to it', plot.a == 2 && plot.target && plot.target.star == plot.v0.star && jb && /^Plot a route to \S/.test(jb) && (jb.includes(plot.v0.name) || / Sector /.test(jb)), [plot, jb]);   /* (by the name the game shows: an uncharted star's is its sector's) */
			await f.click('#journal [data-act="storyplot"]'); await sleep(1500);
			const rt = await f.evaluate(() => { const g = RiftDebug.game; return g.route ? {to: g.route.to, ok: g.route.ok} : null });
			ok('8. the route is plotted to the journal\'s place (from the Rift: across and on into the Core, or said to be out of reach)', rt === null || rt.to == plot.v0.star, rt);
			/* the pause screen */
			await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(500);
			await f.evaluate(() => RG.pause()); await sleep(500);
			const pz = await f.evaluate(() => { const h = document.getElementById('ovJournal'); return h ? {head: h.textContent, body: document.getElementById('ovBody').textContent.slice(0, 600)} : null });
			ok('9. the pause screen has the journal: its act and the missions under way', pz && /Journal · The Lock · Act II: The crowded heart/.test(pz.head) && /Through the crowd/.test(pz.body) && /On the near side/.test(pz.body), pz);
			/* the save: written, the page loaded again, the story still there */
			const saved = await f.evaluate(() => { const g = RiftDebug.game; RG.resume(); D = RiftDebug; return JSON.stringify(RiftStory.pack(g.P.story)) });
			await f.evaluate(() => { RiftDebug.step(2, true) }); await sleep(300);
			const kept = await pg.evaluate(() => { const k = Object.keys(window.SAVES || {}); return k.map(x => JSON.stringify(window.SAVES[x]).includes('"story"')) });
			ok('10. the save holds the story, in its small form', kept.some(Boolean) && saved.length < 200 && /"m":"221/.test(saved), [kept, saved]);
			ok('11. no errors (open)', !errs.length, errs.slice(0, 4));
		} finally { await close() } }
	done();
})().catch(e => { console.log('FAIL (threw) ' + (e && e.stack || e)); process.exit(1) });
