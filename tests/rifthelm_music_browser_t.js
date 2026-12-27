/* Rifthelm's music in the game (music.js), in Chromium (Playwright): it sounds; a quiet piece while flying, none docked, a fighting one
   with hostile ships about, rising with the danger, the quiet again after; Settings' checkbox and three sliders; nine languages; no errors.
     node tests/rifthelm_music_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8798)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	const st = () => f.evaluate(() => RiftMusic.state()), until = async (test, ms) => { for (let t = 0; t < ms; t += 200) { const s = await st(); if (test(s)) return s; await sleep(200) } return st() };
	try {
		/* only the music is to be heard: the engines, effects and alerts at nothing; what leaves the game is listened to */
		await f.evaluate(() => { const g = RiftDebug.game; Object.assign(g.settings.audio, {engines: 0, effects: 0, alerts: 0}); RiftSound.setVolumes(g.settings.audio); RiftSound.unlock(); const B = RiftSound.bus(); window.AN = B.C.createAnalyser(); AN.fftSize = 2048; B.out.connect(AN);
			window.loud = () => { const d = new Float32Array(AN.fftSize); let m = 0; for (let k = 0; k < 12; k++) { AN.getFloatTimeDomainData(d); let q = 0; for (const v of d) q += v * v; m = Math.max(m, Math.sqrt(q / d.length)) } return m };
			window.heard = async ms => { let m = 0; for (let t = 0; t < ms; t += 100) { m = Math.max(m, loud()); await new Promise(r => setTimeout(r, 100)) } return m }; RiftDebug.step(2) });
		const a = await until(s => s.kind == 'ambient', 4000), la = await f.evaluate(() => heard(5000));
		ok('1. flying, with nothing about: one of the quiet pieces, and it is heard', a.kind == 'ambient' && ['home', 'orbit', 'night', 'ascend', 'above'].includes(a.track) && la > 0.004, {a, la});
		/* (2026-12-26) "Now Playing:" with the piece's own name and artist, as it begins */
		const np = await f.evaluate(() => { const D = RiftDebug; D.step(1); const h = D.game.hudData.nowPlaying, m = RiftMusic.state(); return {h, name: m.name, artist: m.artist, at: !!RiftHUD.nowAt} });
		ok('1a. as it begins, "Now Playing:" with its name and who it is by', np.h && np.h.name == np.name && np.h.artist == np.artist && np.artist && np.at, np);
		await f.evaluate(() => { const D = RiftDebug; D.pirates(2); D.step(3) }); const c = await until(s => s.kind == 'combat', 4000), lc = await f.evaluate(() => heard(3000));
		ok('2. pirates ahead: within moments one of the fighting pieces, heard, and louder than the quiet one', c.kind == 'combat' && ['burn', 'dock', 'red', 'reckon'].includes(c.track) && lc > la, {c, lc, la});
		/* how much danger: the enemies within 10 km, their equipment against yours, the mass lock felt */
		const j2 = await f.evaluate(() => RiftDebug.musicJeopardy()), i2 = (await st()).intensity;
		const j8 = await f.evaluate(() => { const D = RiftDebug; D.pirates(6); D.step(3); return D.musicJeopardy() }), up = await until(s => s.intensity > 0 && s.jeopardy > 0.3, 6000);
		const far = await f.evaluate(() => { const D = RiftDebug, g = D.game, keep = g.npcs.map(n => n.s.p.slice()); g.npcs.forEach(n => { if (n.s) n.s.p = [D.s.p[0] + 10500, D.s.p[1], D.s.p[2]] }); const o = D.musicJeopardy(); g.npcs.forEach((n, i) => { n.s.p = keep[i] });
			const w = g.npcs.map(n => n.cs.load.guns.map(x => x.k)); g.npcs.forEach(n => n.cs.load.guns.forEach(x => { x.k = (x.k || 1) * 3 })); const armed = D.musicJeopardy(); g.npcs.forEach((n, i) => n.cs.load.guns.forEach((x, k) => { x.k = w[i][k] })); return {o, armed} });
		/* one weak pirate left: the piece comes down a level at a time */
		const weak = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 1; const c = g.npcs[0].cs; c.load.guns.forEach(x => { x.k = 0.01 }); c.hullMax = c.shieldMax = 1; D.step(1); return D.musicJeopardy() }), down = await until(s => s.intensity === 0, 20000);
		ok('2a. the danger in the game: two pirates count as two, their equipment measured against your ship, with the mass lock you feel; eight are more; the piece plays at the level the danger asks; the same ships 10.5 km off count for nothing; better armed, for more; one weak one left, and the piece comes down to low',
			j2.n == 2 && j2.gear >= 0.2 && j2.gear <= 3 && j2.lock >= 0 && j2.j > 0 && j2.j <= 1 && j8.n == 8 && j8.gear > 0 && j8.j >= j2.j && up.intensity == await f.evaluate(j => RiftMusic.levelOfJeopardy(j), j8.j) && i2 == await f.evaluate(j => RiftMusic.levelOfJeopardy(j), j2.j) && Math.abs(up.jeopardy - j8.j) < 0.25
			&& far.o.n == 0 && far.o.j == 0 && far.armed.gear > j8.gear && weak.n == 1 && weak.gear == 0.2 && weak.j < 0.34 && down.intensity === 0, {j2, i2, j8, up, far, weak, down});
		await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; g.hitAt = null; D.step(5 * 60) }); const c2 = await st(); await f.evaluate(() => RiftDebug.step(6 * 60)); const gap = await until(s => s.kind === null, 3000), a2 = await until(s => s.kind == 'ambient', 9000);
		/* (the owner, 2026-12-26) docked: no music; leaving: a quiet piece from its beginning */
		{ const before = await st(); await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; g.hitAt = null; g.musicHot = null; D.dock() }); const dk = await until(s => s.kind === null, 6000), still = (await sleep(2500), await st());
		  await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); const out = await until(s => s.kind == 'ambient', 4000);
		  ok('2b. docking stops the music and none plays in port; launching, a quiet piece begins at once from its first bars', dk.kind === null && still.kind === null && out.kind == 'ambient' && out.bar <= 2 && ['home', 'orbit', 'night', 'ascend', 'above'].includes(out.track), {before, dk, still, out}) }
		ok('3. they are gone: the fighting piece for ten seconds more, then a pause, then a quiet piece again', c2.kind == 'combat' && gap.kind === null && a2.kind == 'ambient', {c2, gap, a2});
		/* Settings */
		await f.evaluate(() => RG.pause()); await f.waitForSelector('#ovBtns button'); await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => /Settings/.test(b.textContent)).click()); await f.waitForSelector('#stMusic');
		const ui = await f.evaluate(() => { const q = s => document.querySelector(s), row = e => e.closest('.st-row').querySelector('label').textContent; return {box: q('#stMusic').type + ':' + q('#stMusic').checked + ':' + row(q('#stMusic')), sliders: ['musicVol', 'ambient', 'combat'].map(k => { const e = q('[data-set="audio.' + k + '"]'); return e.type + ':' + e.value + ':' + row(e) }), after: !!(q('#stMusic').closest('.st-row').previousElementSibling.textContent.match(/Alerts/))} });
		await f.evaluate(() => document.getElementById('stMusic').scrollIntoView({block: 'center'})); await shot('settings');
		ok('4. Settings, Audio: a Music checkbox, ticked, and sliders for the music\'s volume, the ambient and the combat music, under the other volumes', ui.box == 'checkbox:true:Music' && ui.sliders.join() == 'range:60:Music volume,range:100:Ambient music,range:100:Combat music' && ui.after, ui);
		const set = (k, v) => f.evaluate(([k, v]) => { const e = document.querySelector(k); if (e.type == 'checkbox') { e.checked = v; e.dispatchEvent(new Event('change', {bubbles: true})) } else { e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})) } return RiftDebug.game.settings.audio }, [k, v]);
		const off = await set('#stMusic', false); await f.evaluate(() => RG.resume && RG.resume()); const o1 = await until(s => s.kind === null, 3000), l0 = await f.evaluate(() => new Promise(r => setTimeout(() => heard(1500).then(r), 2500)));
		ok('5. the checkbox off: kept in the settings, the music stops, and nothing is heard', off.music === false && o1.kind === null && l0 < 0.0015, {m: off.music, o1, l0});
		await set('#stMusic', true); const on = await until(s => s.kind == 'ambient', 9000); await set('[data-set="audio.ambient"]', 0); const noAmb = await until(s => s.kind === null, 3000);
		await f.evaluate(() => { RiftDebug.pirates(2); RiftDebug.step(3) }); const cmb = await until(s => s.kind == 'combat', 4000); await set('[data-set="audio.musicVol"]', 0); const mute = await until(s => s.kind === null, 3000);
		ok('6. on again: music again; the ambient slider at nothing: none while it is quiet, but a fight still has its music; the volume at nothing: none', on.kind == 'ambient' && noAmb.kind === null && cmb.kind == 'combat' && mute.kind === null, {on, noAmb, cmb, mute});
		const kept = await f.evaluate(() => { const S = RiftSettings.sanitise({audio: {music: false, musicVol: 35, ambient: 250, combat: 'x'}}, [], ['en']).audio, D = RiftSettings.sanitise({}, [], ['en']).audio; return [S.music, S.musicVol, S.ambient, S.combat, D.music, D.musicVol, D.ambient, D.combat].join() });
		ok('7. kept with the settings, and made sound when read: an old save has music on at 60%', kept == 'false,35,100,100,true,60,100,100', kept);
		const ja = await f.evaluate(() => { RiftI18n.setLang('ja'); const o = ['Music', 'Music volume', 'Ambient music', 'Combat music'].map(x => RiftI18n.T(x)).join('|'); RiftI18n.setLang('en'); return o });
		ok('8. its four words in the other languages (Japanese here)', ja == '音楽|音楽の音量|環境音楽|戦闘音楽', ja);
		ok('9. no errors', !errs.length, errs);
	} catch (x) { ok('no exception', false, String(x.stack || x)) }
	await G.close(); done();
})();
