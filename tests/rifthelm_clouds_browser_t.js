/* Rifthelm's clouds in Chromium (Playwright) (docs/plan-rifthelm-ultra-worlds.md, Part 6; Part 8 item 3): at Ultra a world
   with air shows clouds, as much of them as its pressure says and in the colour of what its air is made of; they hold still
   over a game hour and have changed after ten game days; a city's lamps fade under them; none at High or with the switch
   off; no errors.
     node tests/rifthelm_clouds_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const PORT = +(process.argv[2] || 8646);
(async () => {
	const g = await start(PORT, {width: 1000, height: 700}, '&quality=ultra');
	try {
		const f = g.f;
		const worlds = await f.evaluate(() => {
			const D = RiftDebug, S = D.game.settings; for (const k of RiftUltra.FX) S.graphics.fx[k] = false; S.graphics.fx.clouds = true; S.graphics.autoRes = false; D.game.npcs.length = 0; RiftMapWorld.airGlow = () => null;   /* (Ultra with nothing over the frame: the worlds as they are drawn; and the air's glow the same at every pressure, so that only clouds differ) */
			window.shot = () => { D.step(1); const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const x = c.getContext('2d'); x.drawImage(gl, 0, 0); return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data} };
			/* the middle of the picture, well inside the world's disc: how many of its pixels pass a test, as a share; and how many differ between two pictures */
			window.share = (P, fn) => { let n = 0, k = 0; const x0 = Math.round(P.w / 2 - P.h * 0.15), x1 = Math.round(P.w / 2 + P.h * 0.15), y0 = Math.round(P.h * 0.35), y1 = Math.round(P.h * 0.65); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * P.w + x) * 4; n++; if (fn(P.d[i], P.d[i + 1], P.d[i + 2])) k++ } return k / n };
			window.differ = (A, B, lim) => { let n = 0, k = 0; const x0 = Math.round(A.w / 2 - A.h * 0.15), x1 = Math.round(A.w / 2 + A.h * 0.15), y0 = Math.round(A.h * 0.35), y1 = Math.round(A.h * 0.65); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * A.w + x) * 4; n++; if (Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]) > lim) k++ } return k / n };
			D.step(2);
			const list = D.scene.bodies.filter(b => b.kind == 'planet' && b.src).map(b => ({name: b.name, type: b.type, air: b.src.air, bars: b.src.bars, gas: !!b.src.gas, cloud: b.cloudNow ? b.cloudNow.look : null, want: RiftClouds.params(b.src, D.game.day, b.seed) ? RiftClouds.params(b.src, D.game.day, b.seed).look : null}));
			/* the world the checks look at: one with ground and air; its own facts are put aside and set by each check; it is held from turning, so that only its clouds can change the picture */
			const b = D.scene.bodies.find(x => x.kind == 'planet' && x.src && !x.src.gas && x.atmo) || D.scene.bodies.find(x => x.kind == 'planet' && x.src && !x.src.gas); window.CW = b; window.SRC0 = b.src; b.period = 0;
			window.air = o => { b.src = Object.assign({}, window.SRC0, {locked: false, day: 1}, o) };
			window.see = side => { const sun = D.scene.bodies[0], L = V.norm(V.sub(sun.pos, b.pos)), u = V.mul(L, side), up = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]; D.s.p = V.add(b.pos, V.mul(u, b.radius * 3)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(V.mul(u, -1), up); D.game.chase = false };
			window.DAY0 = D.game.day; window.T0 = D.game.t; window.now = d => { D.game.day = window.DAY0 + (d || 0); D.game.t = window.T0 };
			return {list, world: b.name};
		});
		ok('1. at Ultra every world of the system with air and pressure enough has its clouds, of the kind its air makes; gas giants and airless worlds have none', worlds.list.length > 0 && worlds.list.every(w => w.cloud === w.want && (!w.gas || w.cloud === null) && (w.air || w.cloud === null)), worlds.list);
		const white = '(r, g, b) => r > 150 && g > 150 && b > 150 && Math.max(r, g, b) - Math.min(r, g, b) < 40';
		const R = await f.evaluate(wh => { const D = RiftDebug, out = {}, isWhite = new Function('return ' + wh)(), wet = b2 => ({air: 'nitrogen-oxygen', bars: b2, water: true, Ts: 270});
			const day = o => { air(o); now(); see(1); return shot() };
			const none = day(wet(0.02)), thin = day(wet(0.15)), half = day(wet(1)), heavy = day(wet(4)), veil = day(wet(12));
			out.white = [none, thin, half, heavy, veil].map(P => share(P, isWhite)); out.cloudNow = !!window.CW.cloudNow; out.diff = differ(none, half, 60);
			D.game.settings.graphics.fx.clouds = false; const off = day(wet(1)); D.game.settings.graphics.fx.clouds = true; out.off = [share(off, isWhite), differ(off, none, 12)];
			/* colours */
			const sul = day({air: 'sulphur', bars: 12, water: false}), met = day({air: 'methane', bars: 12, water: false}), dust = day({air: 'carbon-dioxide', bars: 12, water: false});
			out.sulphur = share(sul, (r, g, b) => r > 140 && g > 130 && b < g - 40 && Math.abs(r - g) < 40); out.methane = share(met, (r, g, b) => r > 130 && g < r - 35 && b < g - 35); out.dust = share(dust, (r, g, b) => r > 110 && r > g + 10 && g > b + 10 && r - b < 110); out.veilWhiteOnOthers = [share(sul, isWhite), share(met, isWhite)];
			/* slow */
			air(wet(1)); now(0); see(1); const d0 = shot(); now(1 / 24); see(1); const d1 = shot(); now(10); see(1); const d10 = shot(); now(0); see(1); const again = shot();
			out.hour = differ(d0, d1, 60); out.ten = differ(d0, d10, 60); out.again = differ(d0, again, 0);
			/* a city's lamps under cloud: the night side, billions of people, amber */
			const warm = (r, g, b) => r > 150 && r > b + 40, b = window.CW;   /* (a lamp's own bright point) */ const lights = () => { b.cityDay = Math.floor(D.game.day); b.city = [1, (b.seed || 1) % 4096]; b.cityC = {cols: [[1, 0.8, 0.48]], avg: [1, 0.8, 0.48], locked: false} };
			const nightOf = o => { air(o); now(); lights(); see(-1); return shot() };
			const clear = nightOf(wet(0.02)), under = nightOf(wet(12)); b.city = null; b.cityC = null; const dark = (() => { air(wet(12)); now(); b.cityDay = Math.floor(D.game.day); see(-1); return shot() })();
			out.lamps = [share(clear, warm), share(under, warm), share(dark, warm)]; out.glow = differ(under, dark, 8);
			/* High */
			air(wet(1)); D.game.settings.graphics.quality = 'high'; D.ultra.apply(); now(); see(1); const h1 = shot(); out.highCloud = !!window.CW.cloudNow; D.game.settings.graphics.fx.clouds = false; now(); see(1); const h2 = shot(); out.high = [share(h1, isWhite), differ(h1, h2, 0)];
			return out }, white);
		ok('2. the sky fills with the pressure, seen from over the middle of the day side: no cloud at 0.02 bar, wisps at 0.15, about half of it white at 1 bar, most of it at 4, all of it under a veil at 12', R.cloudNow && R.white[0] < 0.02 && R.white[1] > R.white[0] && R.white[1] < 0.4 && R.white[2] > R.white[1] + 0.1 && R.white[2] < 0.8 && R.white[3] > R.white[2] + 0.1 && R.white[4] > 0.9, R.white);
		ok('3. with the Clouds switch off there are none: the world as it is without them', R.off[0] < 0.02 && R.off[1] < 0.01 && R.diff > 0.25, {off: R.off, diff: R.diff});
		ok('4. their colour is the air\'s: sulphur veils pale yellow, methane haze orange, dust tan; none of these white', R.sulphur > 0.8 && R.methane > 0.8 && R.dust > 0.6 && R.veilWhiteOnOthers.every(x => x < 0.05), {sulphur: R.sulphur, methane: R.methane, dust: R.dust, white: R.veilWhiteOnOthers});
		ok('5. slow weather: after one game hour (a minute of play) the clouds\' edges have moved by a few pixels and no more; after ten game days the picture has changed; the same day gives the same picture again', R.hour < 0.12 && R.ten > 0.3 && R.ten > R.hour * 4 && R.again == 0, {hour: R.hour, ten: R.ten, again: R.again});
		ok('6. under cloud a city\'s lamps fade: far fewer bright points show through a veil than in a clear night, and a glow is left where they are', R.lamps[0] > 0.01 && R.lamps[1] < R.lamps[0] * 0.35 && R.lamps[2] == 0 && R.glow > 0.05, {lamps: R.lamps, glow: R.glow});
		ok('7. at High there are no clouds, and the switch changes nothing', !R.highCloud && R.high[0] < 0.02 && R.high[1] == 0, R.high);
		await sleep(300);
		ok('8. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
