/* Rifthelm: the Core's story in Rudolf OS's other eight languages, as a player meets it, in Chromium (Playwright): storywords/;
   docs/plan-rifthelm-core.md, question 7. In each: the Steward's screen with the three ways of setting the Lock, the journal in the
   starport and on the pause screen, what is said when it is set, and a target card whose lines stay inside it.
     node tests/rifthelm_storywords_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8771), {width: 1280, height: 720});
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(400); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	const card = id => f.evaluate(id => { const c = document.getElementById(id); return c && {text: c.innerText.replace(/\s+/g, ' '), wide: c.scrollWidth <= c.clientWidth + 1} }, id);
	const screen = async n => { await f.click('#port [data-screen="' + n + '"]'); await sleep(250) };
	/* the whole story behind the pilot, to the Echo's end */
	const played = who => f.evaluate(who => { const g = RiftDebug.game, P = g.P, a = {cls: 'trefoil', anchorage: true}, A = RiftEchoes, W = RiftVaults, v = RiftStory.places().vaults; delete P.story; P.artifacts = [0, 1, 2].map(i => ({k: 'lodestone', s: 'x|s' + i, n: 'L', w: '', h: null, v: 4000, r: 1, p: 1})); RiftStory.docked(P, a, g.day); RiftStory.hear(P, a, g.day); for (let i = 0; i < 3; i++) A.read(P, a, g.day); A.settled(P, 'warn', g.day); W.arrived(P, v[0].star, g.day); W.opened(P, v[0].star, W.site(0).id, g.day); W.choose(P, who == 'power' ? 'power:' + P.origin : who, g.day); for (const k of [1, 2]) { W.beaten(P, v[k].star, g.day); W.opened(P, v[k].star, W.site(k).id, g.day) } for (let i = 0; i < 3; i++) RiftTide.fit(P, i, g.day); RiftTide.echoDown(P, g.day); return {w: P.story.w, m: P.story.m.setting} }, who);
	const lang = l => f.evaluate(l => { RiftI18n.setLang(l) }, l);
	try {
		const p1 = await played('power'); await f.evaluate(id => { const D = RiftDebug, g = D.game; g.P.name = 'Ada'; D.enterStar(RiftExplore.starById(id)); g.npcs.length = 0; D.step(3); D.step(2, true); D.dock() }, p1.w[0]); await sleep(600);
		const LANGS = await f.evaluate(() => RiftI18n.LANGS.map(l => l[0]).filter(l => l != 'en')), kept = await f.evaluate(() => JSON.stringify(RiftStory.pack(RiftDebug.game.P.story)));
		const bad = [], jb = [], en = {};
		await screen('contacts'); en.s = (await card('steward')).text; await screen('status'); en.j = (await card('journal')).text;
		for (const l of LANGS) {
			await lang(l); await screen('contacts'); const c = await card('steward'), want = await f.evaluate(() => ['story.steward', 'story.set.head', 'story.set.bind', 'story.set.leave.do'].map(k => RiftStory.text(k)));
			if (!c || !c.wide || want.some(w => !c.text.includes(w.replace(/\s+/g, ' '))) || /…|undefined|story\.|Riftborn no longer|Lock/.test(c.text)) bad.push([l, c]); await shot('steward-' + l);
			await screen('status'); const j = await card('journal'), jw = await f.evaluate(() => ['story.journal', 'story.title', 'story.act.3', 'story.learned'].map(k => RiftStory.text(k)).concat(RiftStory.text('story.plot', {place: '|'}).split('|').map(x => x.trim()).filter(Boolean)));
			if (!j || !j.wide || jw.some(w => !j.text.toLowerCase().includes(w.toLowerCase())) /* (its headings are in capitals) */ || /…|undefined|story\.|Plot a route|begun day/.test(j.text)) jb.push([l, j, jw]); await shot('journal-' + l);
		}
		ok('1. in each of the eight the Steward asks in that language, every way said, nothing in English and nothing cut off', LANGS.length == 8 && !bad.length && /How should the Lock be set/.test(en.s), bad.slice(0, 2));
		ok('2. and the journal on the Status screen', !jb.length && /Plot a route to/.test(en.j) && /begun day/.test(en.j), jb.slice(0, 2));
		await lang('de'); await screen('contacts'); await f.click('#steward [data-who="seal"]'); await sleep(200); const q = await card('steward'); await f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); await f.click('#steward [data-act="storyset"]'); await sleep(400);
		const r = await f.evaluate(() => RiftDebug.game.msgs.map(m => [m.text, m.col])), voice = r.find(m => /^Verwalter: „/.test(m[0]));
		ok('3. set in German: asked once more, said in German, the Steward\'s words in its own colour', /nur einmal/.test(q.text) && r.some(m => m[0] == 'Das Schloss ist versiegelt. Kein Riftborn kommt je wieder auf diese Seite') && voice && voice[1] == '#c9a0ff' && r.some(m => /^Logbuch: Die Einstellung · erledigt$/.test(m[0])), r);
		await screen('launch'); await f.click('#port [data-act="launch"]'); await sleep(400);
		/* the target cards: every row inside the card, the card inside the screen */
		await f.evaluate(() => { const T = CanvasRenderingContext2D.prototype, was = T.fillText; window.DREW = []; T.fillText = function (t, x, y) { if (this.canvas.isConnected !== false) { const m = this.getTransform(); window.DREW.push({t: String(t), x: m.a * x + m.e, y: m.d * y + m.f, r: m.a * (x + this.measureText(t).width) + m.e, W: this.canvas.width, H: this.canvas.height}) } return was.apply(this, arguments) } });
		const rows = (l, make) => f.evaluate(async ([l, make]) => { RiftI18n.setLang(l); const D = RiftDebug, g = D.game, P = g.P, V = RiftScene.v; g.npcs.length = 0; g.tgt = null;
			const was = RiftVaults.card, k = make; const N = {kind: 'rivalwing', name: RiftStory.text('story.rival'), pos: V.add(D.s.p, [9000, 0, 0]), radius: 60, crew: null}; const Y = RiftStory, C = {rival: {kind: Y.text('story.rival'), line1: Y.text('story.rival.name', {who: 'Kaumvorumos Cartel', n: 3}), line2: Y.text('story.rival.how', {d: '14 km'})}, near: {kind: Y.text('story.wing'), line1: Y.text('story.wing.card'), line2: Y.text('story.wing.how', {d: '14 km'})}, lock: {kind: Y.text('story.lock'), line1: Y.text('story.lock.card', {n: 1}), line2: Y.text('story.lock.how', {d: '300 m', v: 15})}}[k];
			RiftVaults.card = () => C; g.nav = N; g.rv = N; window.DREW.length = 0; D.step(1); await new Promise(r => setTimeout(r, 200)); RiftVaults.card = was; g.nav = null; g.rv = null; const all = window.DREW.slice(), i = all.findIndex(d => d.t && C.line1.startsWith(d.t.slice(0, 6))); const W = all.length ? all[0].W : 0, flat = s => s.replace(/\s+/g, ''), got = flat(all.map(d => d.t).join(''));
			return {l, k, n: all.length, one: got.includes(flat(C.line1)), two: got.includes(flat(C.line2)), out: all.filter(d => d.t.length > 3 && (flat(C.line1).includes(flat(d.t)) || flat(C.line2).includes(flat(d.t))) && (d.r > d.W - 16 || d.y > d.H - 8)).map(d => d.t)} }, [l, make]);
		const cards = []; for (const l of ['en'].concat(LANGS)) for (const k of ['rival', 'near', 'lock']) { cards.push(await rows(l, k)); if (k == 'rival' && (l == 'en' || l == 'fr' || l == 'ja')) await shot('card-' + l) }
		ok('4. the target cards\' lines are whole and stay on the screen, in all nine', cards.length == 27 && cards.every(c => c.one && c.two && !c.out.length), cards.filter(c => !c.one || !c.two || c.out.length).slice(0, 6));
		/* and on a phone */
		await pg.setViewportSize({width: 844, height: 390}); await sleep(300); await f.evaluate(() => { RiftDebug.game.settings.touch.show = 'on'; window.dispatchEvent(new Event('resize')) }); const small = []; for (const l of ['en'].concat(LANGS)) { small.push(await rows(l, 'rival')); if (l == 'ru') await shot('small-' + l) } await pg.setViewportSize({width: 1280, height: 720});
		ok('4b. ...and on a phone, with the touch controls', await f.evaluate(() => !!RiftDebug.game.hudData.touchUI) && small.length == 9 && small.every(c => c.one && c.two && !c.out.length), small.filter(c => !c.one || !c.two || c.out.length).slice(0, 6));
		ok('5. the language changes nothing the save keeps but what was done', await f.evaluate(k => { const a = JSON.parse(k), b = RiftStory.pack(RiftDebug.game.P.story); return a.n == b.n && a.p == b.p && JSON.stringify(a.w) == JSON.stringify(b.w) && b.s == 'seal' }, kept));
		ok('6. no errors', !errs.length, errs.slice(0, 4));
	} finally { await close() }
	done();
})().catch(e => { console.log('FAIL (threw) ' + (e && e.stack || e)); process.exit(1) });
