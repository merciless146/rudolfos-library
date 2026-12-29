/* Rifthelm's Ultra quality in Chromium (Playwright) (docs/plan-rifthelm-ultra-worlds.md, Part 7 items 1 to 3 and 6): the
   game opened at Ultra draws its frame through the effects, each of which its switch takes out of the picture; Reduce
   motion and Reduce flashing still the grain and the flare's flicker; the sky has its nebula and far stars, the same each
   time; the offer to go back to High comes when the frame rate stays low, and does what its buttons say; Settings lists
   it all; High, Low and low-power mode draw as before, with no pass over the frame; no errors.
     node tests/rifthelm_ultra_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const PORT = +(process.argv[2] || 8640);
(async () => {
	const g = await start(PORT, {width: 1100, height: 700}, '&quality=ultra');
	try {
		const f = g.f;
		await f.evaluate(() => {
			const D = RiftDebug, GS = () => D.game.settings;
			/* a frame drawn, then read while it is still the canvas's: [mean light, pixels] of a box given in shares of the picture */
			window.shot = () => { D.step(1); const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const x = c.getContext('2d'); x.drawImage(gl, 0, 0); return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data} };
			window.box = (S, x0, y0, x1, y1) => { let sum = 0, n = 0; const a = Math.round(x0 * S.w), b = Math.round(x1 * S.w), c = Math.round(y0 * S.h), e = Math.round(y1 * S.h); for (let y = c; y < e; y++) for (let x = a; x < b; x++) { const i = (y * S.w + x) * 4; sum += 0.3 * S.d[i] + 0.59 * S.d[i + 1] + 0.11 * S.d[i + 2]; n++ } return sum / Math.max(1, n) };
			window.differ = (A, B, x0, y0, x1, y1) => { let k = 0, n = 0; const a = Math.round(x0 * A.w), b = Math.round(x1 * A.w), c = Math.round(y0 * A.h), e = Math.round(y1 * A.h); for (let y = c; y < e; y++) for (let x = a; x < b; x++) { const i = (y * A.w + x) * 4; n++; if (A.d[i] != B.d[i] || A.d[i + 1] != B.d[i + 1] || A.d[i + 2] != B.d[i + 2]) k++ } return k / Math.max(1, n) };
			window.fx = (k, v) => { GS().graphics.fx[k] = v };
			window.allOn = () => { for (const k of RiftUltra.FX) GS().graphics.fx[k] = true; GS().a11y.motion = false; GS().a11y.flash = 'off' };
			/* the star a quarter of the picture right of its middle, from open space, at rest */
			window.atSun = () => { const sun = D.scene.bodies[0]; window.open0(); const d = V.norm(V.sub(sun.pos, D.s.p)), up = [0, 0, 1]; D.s.q = RiftScene.lookRotation(V.norm(V.add(d, V.mul(V.norm(V.cross(d, up)), 0.3))), up); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0] };
			/* away from the star, along the galaxy's plane */
			window.atSky = () => { const sun = D.scene.bodies[0]; window.open0(); const d = V.norm(V.sub(D.s.p, sun.pos)), flat = V.norm([d[0], d[1], 0]); D.s.q = RiftScene.lookRotation(flat, [0, 0, 1]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0] };
			GS().graphics.autoRes = false;   /* (it goes by the real clock: on a busy machine it made the second of two pictures smaller, and no pixel matched) */
			allOn(); D.game.npcs.length = 0;
		});
		const A = await f.evaluate(() => { atSun(); shot(); const p = RiftDebug.ultra.stats.post; return {on: RiftDebug.ultra.on(), q: RiftDebug.game.settings.graphics.quality, post: p, float: RiftDebug.ultra.float()} });
		ok('1. opened at Ultra, the frame is drawn through its effects: bloom, flare, shafts, grading, vignette and grain, the star found ahead' + (A.float ? ', the wide range of light kept in half floats' : ' (this browser draws into no half-float frame: no wide range)'),
			A.on && A.q == 'ultra' && A.post && A.post.bloom && A.post.flare && A.post.shafts && A.post.grade && A.post.vignette && A.post.grain && A.post.flicker && A.post.hdr == A.float && A.post.sun[3] == 1 && A.post.sun[0] > 0.55 && A.post.sun[0] < 0.85, A);
		/* each switch: the same view with it on and off (grain off for the rest, so that two pictures of one view are one picture) */
		const pair = (k, more) => f.evaluate(([k, more]) => { allOn(); fx('grain', false); for (const m of more || []) fx(m, false); atSun(); const on = shot(), sx = RiftDebug.ultra.stats.post.sun; fx(k, false); const off = shot(), st = RiftDebug.ultra.stats.post; allOn();
			return {sx, st, same: differ(on, on, 0, 0, 1, 1), ring: [box(on, sx[0] - 0.2, 0.2, sx[0] + 0.2, 0.8), box(off, sx[0] - 0.2, 0.2, sx[0] + 0.2, 0.8)], streak: [box(on, 0.05, 0.495, 0.35, 0.505), box(off, 0.05, 0.495, 0.35, 0.505)], corner: [box(on, 0, 0, 0.08, 0.1), box(off, 0, 0, 0.08, 0.1)], mid: [box(on, 0.4, 0.4, 0.6, 0.6), box(off, 0.4, 0.4, 0.6, 0.6)], all: differ(on, off, 0, 0, 1, 1)} }, [k, more]);
		const bl = await pair('bloom');
		ok('2. Bloom: with it the light round the star spreads further (off, the same view is darker there)', bl.ring[0] > bl.ring[1] + 0.5 && bl.st.bloom === false, bl);
		const fl = await pair('flare');
		ok('3. Lens flare: with it a streak of light runs from the star across the picture (off, none)', fl.streak[0] > fl.streak[1] + 1 && fl.st.flare === false, fl);
		const vg = await pair('vignette');
		ok('4. Vignette: with it the corners are a little darker and the middle is as it was', vg.corner[0] < vg.corner[1] && Math.abs(vg.mid[0] - vg.mid[1]) < 0.5 && vg.st.vignette === false, vg);
		const gr = await pair('grade');
		ok('5. Colour grading changes the picture all over, and is gone when off', gr.all > 0.2 && gr.st.grade === false, gr);
		const hd = await pair('hdr');
		ok('6. Wide range of light: with it the star and what glows are drawn brighter than white and brought down at the end (off: an ordinary frame, and a different picture)', hd.st.hdr === false && (A.float ? hd.all > 0.01 : hd.all == 0), hd);
		/* the shafts: the star half behind a world's limb, with the shafts on and off */
		const sh = await f.evaluate(() => { allOn(); fx('grain', false); const D = RiftDebug, sun = D.scene.bodies[0], b = D.scene.bodies.find(x => x.kind == 'planet'), out = V.norm(V.sub(b.pos, sun.pos)), side = V.norm(V.cross(out, [0, 0, 1]));
			D.s.p = V.add(V.add(b.pos, V.mul(out, b.radius * 4)), V.mul(side, b.radius * 1.02)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.norm(V.sub(sun.pos, D.s.p)), [0, 0, 1]);
			const on = shot(), p = D.ultra.stats.post; fx('shafts', false); const off = shot(), p2 = D.ultra.stats.post; allOn(); return {on: p.shafts, off: p2.shafts, light: [box(on, 0.2, 0.2, 0.8, 0.8), box(off, 0.2, 0.2, 0.8, 0.8)], all: differ(on, off, 0, 0, 1, 1)} });
		ok('7. Light shafts: the star at a world\'s limb sends light past it (off, the same view is darker)', sh.on && !sh.off && sh.light[0] > sh.light[1] && sh.all > 0.02, sh);
		/* grain and flicker */
		const gn = await f.evaluate(() => { allOn(); atSky(); const a = shot(), b = shot(), p = RiftDebug.ultra.stats.post; RiftDebug.game.settings.a11y.motion = true; const at = () => [...RiftDebug.s.q, ...RiftDebug.s.w].map(x => +x.toFixed(5)), c = shot(), qc = at(), d = shot(), qd = at(), pm = RiftDebug.ultra.stats.post;
			RiftDebug.game.settings.a11y.motion = false; RiftDebug.game.settings.a11y.flash = 'on'; shot(); const pf = RiftDebug.ultra.stats.post; allOn(); fx('grain', false); shot(); const pg = RiftDebug.ultra.stats.post; allOn();
			return {grain: differ(a, b, 0.3, 0.1, 0.7, 0.4), still: differ(c, d, 0.3, 0.1, 0.7, 0.4), /* (red once on GitHub, 2026-12-28, not explained: what the two pictures were) */ two: [c, d].map(x => [x.w, x.h, +box(x, 0.3, 0.1, 0.7, 0.4).toFixed(3)]), way: [qc, qd], post: pm, p: [p.grain, p.flicker], pm: [pm.grain, pm.flicker, pm.bloom, pm.grade], pf: [pf.grain, pf.flicker, pf.bloom, pf.grade], pg: [pg.grain, pg.flicker]} });
		ok('8. Film grain moves from frame to frame; with Reduce motion the sky holds still, and the flare stops flickering', gn.grain > 0.3 && gn.still < 0.02 && gn.p.join() == 'true,true' && gn.pm.join() == 'false,false,true,true', gn);
		ok('9. Reduce flashing does the same; the grain\'s own switch leaves the flicker alone', gn.pf.join() == 'false,false,true,true' && gn.pg.join() == 'false,true', gn);
		/* the sky */
		const sky = await f.evaluate(() => { allOn(); fx('grain', false); fx('vignette', false); fx('grade', false); atSky(); const D = RiftDebug, u1 = shot(), n1 = D.game.skyUltra;
			D.game.settings.graphics.quality = 'high'; D.ultra.apply(); const hi = shot(), pHi = D.ultra.stats.post, nHi = D.game.skyUltra;
			D.game.settings.graphics.quality = 'ultra'; D.ultra.apply(); const u2 = shot();
			const lit = S => { let n = 0; for (let i = 0; i < S.d.length; i += 4) if (S.d[i] + S.d[i + 1] + S.d[i + 2] > 60) n++; return n };
			return {light: [box(u1, 0, 0.3, 1, 0.7), box(hi, 0, 0.3, 1, 0.7)], stars: [lit(u1), lit(hi)], again: differ(u1, u2, 0, 0, 1, 1), pHi, n1, nHi} });
		ok('10. the sky at Ultra: a nebula along the galaxy\'s plane (the sky there is lighter than at High) and more stars', sky.light[0] > sky.light[1] * 1.3 + 0.3 && sky.stars[0] > sky.stars[1] * 1.2 && sky.n1 === true && sky.nHi === false, sky);
		ok('11. back at High nothing is drawn over the frame; at Ultra again the sky is the same sky, pixel for pixel', sky.pHi === null && sky.again < 0.002, sky);
		/* the offer */
		const of = await f.evaluate(async () => { const D = RiftDebug, has = () => !!document.getElementById('ultraOffer'), out = {}; allOn(); D.game.ultraSt = {};
			D.ultra.measure(20, 2, true); D.ultra.measure(20, 2, false); out.room = has(); D.ultra.measure(20, 2, true); D.ultra.measure(20, 2, true); out.early = has(); D.ultra.measure(20, 2, true); out.shown = has();
			out.text = has() ? document.getElementById('ultraOffer').textContent : ''; out.buttons = [...document.querySelectorAll('#ultraOffer button')].map(b => b.id).join();
			document.getElementById('ultraKeep').click(); out.kept = !has() && D.game.settings.graphics.quality == 'ultra'; for (let i = 0; i < 6; i++) D.ultra.measure(10, 2, true); out.again = has();
			D.game.ultraSt = {}; for (let i = 0; i < 3; i++) D.ultra.measure(10, 2, true); out.second = has(); document.getElementById('ultraBack').click(); shot();
			out.back = !has() && D.game.settings.graphics.quality == 'high' && D.ultra.stats.post === null && !D.ultra.on(); for (let i = 0; i < 6; i++) D.ultra.measure(10, 2, true); out.atHigh = has(); return out });
		ok('12. under 30 frames a second for six seconds with nothing lower for the resolution to go to, the game offers to go back to High (not sooner, and not while the resolution can still fall)', !of.room && !of.early && of.shown && /30/.test(of.text) && of.buttons == 'ultraBack,ultraKeep', of);
		ok('13. Keep Ultra keeps it and the offer is not made again; Go back to High sets High, and at High there is no offer', of.kept && !of.again && of.second && of.back && !of.atHigh, of);
		/* Settings */
		const st = await f.evaluate(() => { const D = RiftDebug, S = D.game.settings, el = document.createElement('div'); document.body.appendChild(el); let applied = [];
			S.graphics.quality = 'high'; const ui = RiftSettings.open(el, S, {defaults: {}, apply: w => applied.push(w)});
			const q = el.querySelector('select[data-set="graphics.quality"]'), opts = [...q.options].map(o => o.value + ':' + o.textContent).join(), hidden = !el.querySelector('#stUltraFx'), note = !!el.querySelector('#stUltraNote');
			q.value = 'ultra'; q.dispatchEvent(new Event('change', {bubbles: true}));
			const rows = [...el.querySelectorAll('select[data-set^="graphics.fx."]')].map(x => x.dataset.set.slice(12) + '=' + x.value).join(), labels = [...el.querySelectorAll('#stUltraFx ~ .st-row label')].slice(0, 9).map(l => l.textContent).join('|');
			const b = el.querySelector('select[data-set="graphics.fx.bloom"]'); b.value = '0'; b.dispatchEvent(new Event('change', {bubbles: true}));
			const out = {opts, hidden, note, rows, labels, quality: S.graphics.quality, bloom: S.graphics.fx.bloom, applied: applied.join(), shownOff: el.querySelector('select[data-set="graphics.fx.bloom"]').value};
			RiftI18n.setLang('fr'); ui.redraw(); out.fr = [...el.querySelector('select[data-set="graphics.quality"]').options].map(o => o.textContent).join() + '|' + el.querySelector('#stUltraFx').textContent; RiftI18n.setLang('en');
			el.remove(); S.graphics.fx.bloom = true; D.ultra.apply(); return out });
		ok('14. Settings, Graphics, Quality: Low, High, Ultra; choosing Ultra lists its seven effects, the particles and the clouds, each with a switch that works', st.opts == 'low:Low,high:High,ultra:Ultra' && st.hidden && st.note && st.quality == 'ultra' && st.rows == 'hdr=1,bloom=1,flare=1,shafts=1,grade=1,vignette=1,grain=1,particles=1,clouds=1'
			&& st.labels == 'Wide range of light|Bloom|Lens flare|Light shafts|Colour grading|Vignette|Film grain|Particles|Clouds' && st.bloom === false && st.shownOff == '0' && /graphics/.test(st.applied), st);
		ok('15. in the chosen language too (French)', st.fr == 'Basse,Haute,Ultra|Effets Ultra', st.fr);
		/* High, Low and low-power mode */
		const low = await f.evaluate(() => { const D = RiftDebug, S = D.game.settings, out = {}; atSun();
			S.graphics.quality = 'ultra'; S.graphics.power = 'on'; D.ultra.apply(); shot(); out.power = [D.ultra.on(), D.ultra.stats.post === null, D.game.skyUltra];
			S.graphics.power = 'off'; S.graphics.quality = 'low'; D.ultra.apply(); shot(); out.low = [D.ultra.on(), D.ultra.stats.post === null, D.game.skyUltra];
			S.graphics.quality = 'high'; D.ultra.apply(); const a = shot(), b = shot(); out.high = [D.ultra.on(), D.ultra.stats.post === null, D.game.skyUltra]; out.steady = differ(a, b, 0.3, 0.05, 0.7, 0.3); return out });
		ok('16. low-power mode turns Ultra off; Low and High draw with nothing over the frame, and without the nebula and far stars', low.power.join() == 'false,true,false' && low.low.join() == 'false,true,false' && low.high.join() == 'false,true,false', low);
		await sleep(300);
		ok('17. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
