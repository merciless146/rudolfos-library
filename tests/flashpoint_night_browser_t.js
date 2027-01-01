/* Flashpoint, Stage D Part D10 item 2, in Chromium (Playwright): the galaxy's glow at night and eclipses (docs/plan-flashpoint.md
   Part 1c, items 4 and 5; fp-sky.js glow, cover). A battle whose place and moment are the test's own: a clear night, towards the
   galaxy's centre and away from it, at high and at low quality; a moon before the sun in part and whole; a planet before it, from
   its moon; and the moon in its world's shadow. What is measured is the picture itself.
     node tests/flashpoint_night_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8879), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpni-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" allow="gamepad" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const ctx = await br.newContext({viewport: {width: 1100, height: 680}});
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade Morrow'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy'));
		/* the test's own sky: a world with air and a moon that turns (T), and a moon of a great planet's (M); one moon is moved to
		   stand where the test wants it, by changing where scene.js puts it */
		await f.evaluate(() => {
			const K = RiftFpSky, real = {at: K.at, stars: K.stars, glow: K.glow, wxAt: K.wxAt}, build = RiftScene.build, all = []; for (const w of RiftFactions.wars()) for (const s of w.systems) for (const p of RiftGalaxy.system(s.star).planets) all.push({star: s.star, p});
			const a = all.find(x => !x.p.gas && !x.p.locked && x.p.atmo && x.p.bars > 0.6 && x.p.bars < 1.6 && (x.p.moons || []).length == 1), b = all.find(x => x.p.gas && (x.p.moons || []).length), c = all.find(x => !x.p.gas && x.p.atmo && !x.p.locked && (x.p.moons || []).length);
			const SKY = window.TSKY = {P: K.place(a.star, a.p.name, 7, 200), day: 200, wx: 'clear', move: null, T: a, M: {P: K.place((b || c).star, (b || c).p.moons[0].name, 7, 200)}};
			RiftScene.build = (star, o) => { const s = build(star, o); if (SKY.move) SKY.move(s, o.day); return s };
			K.at = (P, day, t, wx) => real.at(SKY.P, SKY.day, 0, real.wxAt({kind: SKY.wx, next: SKY.wx, at: 1e9}, 0)); K.stars = (P, l) => real.stars(SKY.P, l); K.glow = P => real.glow(SKY.P); K.wxAt = () => real.wxAt({kind: SKY.wx, next: SKY.wx, at: 1e9}, 0);
			/* the camera on a bearing, in the field's own directions; what is seen of a part of the picture, without the HUD */
			window.look = d => { const c = FpBattle.cam, l = Math.hypot(...d); c.pitch = Math.asin(d[1] / l); c.yaw = Math.atan2(d[0], d[2]) };
			/* in the sky of the moment, the galaxy's centre, and the darkest way, at least 35 degrees up */
			window.seek = far => { const st = K.at(), g = K.glow(), R = st.rot; let best = null; for (let e = 0.62; e < 0.95; e += 0.08) for (let a = 0; a < 6.28; a += 0.1) { const d = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)], k = g([0, 1, 2].map(i => R[i * 3] * d[0] + R[i * 3 + 1] * d[1] + R[i * 3 + 2] * d[2])).reduce((x, y) => x + y); if (!best || (far ? k < best.k : k > best.k)) best = {k, d} } return best };
			SKY.noon = K.when(SKY.P, 200, 12.3); SKY.midnight = K.when(SKY.P, 200, 0);
			/* a day whose midnight has the brightest of the band well up */
			SKY.day = SKY.midnight;
		});
		await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden);
		await f.evaluate(() => { const {S, me, cam} = FpBattle; cam.fp = true; window.keep = setInterval(() => { for (const u of S.units) { u.hp = 100; u.phase = 0; if (u != me) { u.x = u.side == 'A' ? 120 + u.i : -120 - u.i; u.z = 120; u.cd = 9; u.aim = null } } me.x = 0; me.z = 80; me.lamp = false }, 20) });
		/* the mean and the spread of the sky in the middle of the picture, drawn without the HUD or what is nearer than the sky */
		const pic = async (name, want) => {
			await f.evaluate(w => { clearInterval(window.aim); window.aim = setInterval(() => look(w), 10) }, want); await sleep(2700);
			await f.evaluate(() => { FpBattle.V.discAt = FpBattle.V.skyAt = null }); await sleep(250); const d = await f.evaluate(async () => { const R = FpBattle.R, was = R.frame, cv = document.getElementById('gl') || document.querySelector('canvas'); let out = null;
				await new Promise(res => { R.frame = q => { const r = was.call(R, q); if (!out) { const c = document.createElement('canvas'); c.width = 80; c.height = 50; const x = c.getContext('2d'); const src = [...document.querySelectorAll('canvas')].find(k => k.getContext('webgl2')) || cv; x.drawImage(src, src.width * 0.2, src.height * 0.1, src.width * 0.6, src.height * 0.45, 0, 0, 80, 50); const a = x.getImageData(0, 0, 80, 50).data, v = []; for (let i = 0; i < a.length; i += 4) v.push((a[i] + a[i + 1] + a[i + 2]) / 3); const box = (x0, x1) => { const c2 = document.createElement('canvas'), n = c2.width = c2.height = 200, z = c2.getContext('2d'), w = src.height * 0.2; z.drawImage(src, src.width / 2 - w / 2, src.height / 2 - w / 2, w, w, 0, 0, n, n); const b = z.getImageData(0, 0, n, n).data; let s = 0, k = 0, top = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.hypot(i - 100, j - 100) / 100; if (d < x0 || d > x1) continue; const q = (b[(j * n + i) * 4] + b[(j * n + i) * 4 + 1] + b[(j * n + i) * 4 + 2]) / 3; s += q; k++; top = Math.max(top, q) } return [s / k, top] }; const mid = box(0, 0.025), rim = box(0.03, 0.16); v.sort((p, q) => p - q); out = {centre: mid[0], rim: rim[1], mid: v[v.length >> 1], low: v[v.length >> 3], mean: v.reduce((p, q) => p + q) / v.length, ids: [...new Set(q.items.filter(i => /^(sun|moon|planetDisc|stars)/.test(i.id)).map(i => i.id))]}; res() } return r } }); R.frame = was; return out });
			if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, name + '.png')}) } return d };
		const go = async (o) => { await f.evaluate(o => { const S = TSKY; if (o.place) S.P = o.place == 'M' ? S.M.P : S.P0; S.wx = o.wx || 'clear'; S.day = S[o.day] || o.day || S.day; S.move = o.move ? new Function('s', 'day', o.move) : null; S.P.scene.day = null }, o); await sleep(700) };
		await f.evaluate(() => { TSKY.P0 = TSKY.P });
		/* (a software renderer is given the low quality's sky: here the high one's first) */
		await f.evaluate(() => { FpBattle.V.lite = false });
		const bright = await f.evaluate(() => seek(false)), dark = await f.evaluate(() => seek(true)), g1 = await pic('1-glow-centre', bright.d), g2 = await pic('2-glow-away', dark.d);
		ok('1. a clear night: the galaxy\'s glow over the sky towards its brightest, none to speak of where it is darkest; the stars over both', g1.mid > g2.mid * 2 && g1.mid > 9 && g1.mid < 60 && g2.mid < 9 && g1.ids.includes('starsAll') && g2.ids.includes('starsAll'), {g1, g2});
		await f.evaluate(() => { FpBattle.V.lite = true }); const l1 = await pic('3-low-centre', bright.d), l2 = await pic('3-low-away', dark.d); await f.evaluate(() => { FpBattle.V.lite = false });
		ok('2. at low quality too, on a coarser dome', l1.mid > l2.mid * 2 && Math.abs(l1.mid - g1.mid) < 6, {l1, l2});
		await go({wx: 'overcast'}); const c1 = await pic('3-overcast', bright.d); await go({wx: 'clear'});
		ok('3. and none through a whole cover of cloud', Math.abs(c1.mid - c1.low) < 8 && !c1.ids.some(i => /stars/.test(i)), c1);
		/* the moon put on the line to the sun, off it by OFF of the sun's half-width, as large as SIZE of it */
		const before = (off, size) => `const b = s.bodies.find(x => x.name == TSKY.P.world), m = s.bodies.find(x => x.parent == b.name), sun = s.bodies[0], k = TSKY.K || (TSKY.K = RiftFpSky); if (!m) return; const was = TSKY.move; TSKY.move = null; const P2 = Object.assign({}, TSKY.P, {scene: s, body: b}), Fr = k.frame(P2, day, 0); TSKY.move = was; const d = sun.pos.map((v, i) => v - Fr.at[i]), l = Math.hypot(...d), u = d.map(v => v / l), sa = Math.max(sun.radius / l, 0.0035), D = Math.hypot(...m.pos.map((v, i) => v - Fr.at[i])); m.radius = sa * ${size} * D; m.pos = Fr.at.map((v, i) => v + (u[i] + Fr.north[i] * sa * ${off}) * D);`;
		const sunAt = () => f.evaluate(() => RiftFpSky.at().suns[0]);
		await go({day: 'noon'}); const s = await sunAt(), aim = s.dir, n0 = await pic('4-noon', aim), e = {}, dk = () => f.evaluate(() => RiftFpGame.battleOf({}, {P: TSKY.P, day: TSKY.day, W: {kind: 'clear', next: 'clear', at: 1e9}}).dark), dark0 = await dk(); n0.ecl = s.ecl;
		for (const [k, off, size] of [['5-part', 1.3, 1.05], ['6-most', 0.5, 1.05], ['7-total', 0, 1.05], ['8-ring', 0, 0.85]]) { await go({day: 'noon', move: before(off, size)}); e[k[0]] = Object.assign({ecl: (await sunAt()).ecl, dark: await dk()}, await pic(k, aim)) }
		ok('4. a moon before the sun: the day darkens with what it hides, little at first, and by a ring\'s eclipse less than by a whole one', n0.ecl === 0 && e[5].ecl > 0.2 && e[5].ecl < e[6].ecl && e[6].ecl < 1 && e[7].ecl === 1 && e[8].ecl < 0.9 && n0.mid > e[5].mid && e[5].mid > n0.mid * 0.35 && e[5].mid > e[6].mid && e[6].mid > e[7].mid * 0.9 && e[8].mid > e[7].mid * 1.5, {n0, e});
		ok('5. whole: the stars by day, the moon\'s black disc, and the corona round it', !n0.ids.some(i => /stars/.test(i)) && e[7].ids.some(i => /stars/.test(i)) && e[7].centre < e[7].rim * 0.45 && e[7].rim > 100 && n0.centre > 200, {n0, e7: e[7]});
		ok('6. a battle begun in it is begun in the dark, as at night: how far soldiers see; not one begun at noon', dark0 < 0.05 && e[7].dark > 0.85, {dark0, d: e[7].dark});
		/* on a moon: its planet before the sun, big and ringed by its air */
		const planet = (k, deg) => `const b = s.bodies.find(x => x.name == TSKY.P.world), q = s.bodies.find(x => x.name == b.parent), sun = s.bodies[0]; const was = TSKY.move; TSKY.move = null; const Fr = RiftFpSky.frame(Object.assign({}, TSKY.P, {scene: s, body: b}), day, 0); TSKY.move = was; const D = Math.hypot(...q.pos.map((v, i) => v - Fr.at[i])), L = Math.hypot(...sun.pos.map((v, i) => v - Fr.at[i])), at = a => Fr.up.map((v, i) => v * Math.sin(a) + Fr.north[i] * Math.cos(a)); q.pos = at(0.7).map((v, i) => Fr.at[i] + v * D); sun.pos = at(0.7 + ${deg} * Math.PI / 180).map((v, i) => Fr.at[i] + v * L);`;
		const pl = {}; for (const [k, deg] of [['9-planet-clear', 30], ['a-planet-before', 0]]) { await go({place: 'M', move: planet(k, deg)}); const st = await f.evaluate(() => { const o = RiftFpSky.at(); return {dir: o.planet.dir, ecl: o.suns[0].ecl, big: o.suns[0].big, by: o.suns[0].by, name: o.planet.name, col: o.light.col, amb: o.light.amb} }); pl[k[0]] = Object.assign({st}, await pic(k, st.dir)) }
		ok('7. from a moon, its planet before the sun: no sunlight on the ground, and the red light of the planet\'s air in the shade', pl[9].st.ecl === 0 && Math.max(...pl[9].st.col) > 0.1 && pl.a.st.ecl === 1 && pl.a.st.by == pl.a.st.name && pl.a.st.big && Math.max(...pl.a.st.col) === 0 && Math.max(...pl.a.st.amb) < Math.max(...pl[9].st.amb) * 0.6 && pl.a.ids.includes('planetDisc'), pl);
		/* the moon in the world's shadow, at midnight */
		const moon = (off) => `const b = s.bodies.find(x => x.name == TSKY.P.world), m = s.bodies.find(x => x.parent == b.name), sun = s.bodies[0]; const D = Math.hypot(...m.pos.map((v, i) => v - b.pos[i])), d = b.pos.map((v, i) => v - sun.pos[i]), l = Math.hypot(...d), u = d.map(v => v / l), ax = b.axis, c = [u[1] * ax[2] - u[2] * ax[1], u[2] * ax[0] - u[0] * ax[2], u[0] * ax[1] - u[1] * ax[0]]; m.pos = b.pos.map((v, i) => v + (u[i] * Math.cos(${off}) + c[i] * Math.sin(${off})) * D); m.radius *= 3;`;
		const mo = {}; for (const [k, off] of [['b-moon', 0.3], ['c-moon-shade', 0]]) { await go({place: 'T', day: 'midnight', move: moon(off)}); const m = await f.evaluate(() => { const o = RiftFpSky.at(); return Object.assign({ml: o.light.moonlight}, o.moons[0]) }); mo[k[0]] = Object.assign({m}, await pic(k, m.dir)) }
		ok('8. a full moon bright, and giving light; in the world\'s shadow it is a dark copper disc, and gives next to none', mo.b.m.shade === 0 && mo.b.m.ml > 0.5 && mo.b.centre > 100 && mo.c.m.shade === 1 && mo.c.m.ml < 0.1 && mo.c.centre < mo.b.centre * 0.45 && mo.c.centre > 12, mo);
		ok('9. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
