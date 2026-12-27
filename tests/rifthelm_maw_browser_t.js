/* Rifthelm, the Core plan's M6.1 (docs/plan-rifthelm-core.md, "Polish for the Core and the Maw"), in Chromium (Playwright):
   - the Maw drawn right, three ways: plain (WebGL on a software renderer: the shadow at its true size, the photon ring,
     the disc turning, one side brighter), with the light bent round it (?lens=1: the far side of the disc arched over
     the shadow, the stars round it moved), and on the Canvas fallback; from far off, the glow of before;
   - the Core as a place: its sky, the neighbours as discs, a system mid-pass, the heat gauge's creep, and chart packs
     bought at a port in the Glow, after which the star map's misjump chance for a charted star is a quarter.
     node tests/rifthelm_maw_browser_t.js [PORT] [a folder for the pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const PORT = +(process.argv[2] || 8650), SHOTS = process.argv[3];
/* the game put `radii` from the Maw, looking past it so that it stands up and to the right of the middle (clear of the
   HUD); what the frame says of it, and where on the picture its middle is */
const place = (f, radii) => f.evaluate(radii => { const D = RiftDebug, g = D.game, V = RiftScene.v; if (!g.star.heart) D.enterStar(RiftGalaxy.HEART); g.npcs.length = 0; g.chase = false; g.tgt = null; g.nav = null;
	const b = D.scene.bodies[0], out = V.norm([1, 0.2, 0.22]), toH = V.mul(out, -1), side = V.norm(V.cross(toH, [0, 0, 1])), up = V.cross(side, toH);
	D.s.p = V.add(b.pos, V.mul(out, b.radius * radii)); D.s.q = RiftScene.lookRotation(V.norm(V.add(V.add(toH, V.mul(side, 0.3)), V.mul(up, -0.2))), [0, 0, 1]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.step(2);
	const B = RiftRender.basis(D.s.q), h = g.hole, cam = g.camP, th = V.norm(V.sub(b.pos, cam)), ro = V.len(V.sub(b.pos, cam)) / b.radius, kpx = h ? h.px / Math.tan(Math.asin(RiftMaw.shadowSin(ro))) : 0, z = V.dot(th, B.f);
	const ax = b.axis || [0, 0, 1], cv = document.querySelector('canvas'), r = cv.getBoundingClientRect();
	return {hole: h, x: r.width / 2 + V.dot(th, B.r) / z * kpx, y: r.height / 2 - V.dot(th, B.u) / z * kpx, kpx, ro, axis: [V.dot(ax, B.r), -V.dot(ax, B.u)], kind: D.R ? D.R.kind : null} }, radii);
/* the picture's brightness (0 to 255) at points, read from a screenshot */
const lum = async (pg, f, pts, name) => { const png = await pg.screenshot(SHOTS && name ? {path: SHOTS + '/' + name + '.png'} : {});
	return pg.evaluate(async ([b64, pts]) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
		return pts.map(([px, py]) => { const d = x.getImageData(Math.round(px), Math.round(py), 1, 1).data; return 0.3 * d[0] + 0.59 * d[1] + 0.11 * d[2] }) }, [png.toString('base64'), pts]) };
const ringPts = (c, r, n) => [...Array(n)].map((_, i) => [c.x + r * Math.cos(i / n * 6.2832), c.y + r * Math.sin(i / n * 6.2832)]);
const mean = a => a.reduce((t, v) => t + v, 0) / a.length;
/* what one look measures: the shadow's dark share, the ring's brightness, the disc's two sides, the sky a little way over the shadow's top and under its bottom (where only bent light puts the disc) */
async function measure(pg, f, radii, name) {
	const c = await place(f, radii); await sleep(500); const R = c.hole ? c.hole.px : 0, al = Math.hypot(...c.axis) || 1, ax = [c.axis[0] / al, c.axis[1] / al], mj = [-ax[1], ax[0]];
	const rs = R / 2.6 * (c.ro > 20 ? 1 : 2.6 / (Math.tan(Math.asin(RiftMaw_shadowSin(c.ro))) * c.ro));   /* (pixels a radius, at the hole's distance) */
	const inner = ringPts(c, R * 0.55, 40).concat(ringPts(c, R * 0.3, 20)), ring = [1.02, 1.07, 1.12, 1.17, 1.22].flatMap(k => ringPts(c, R * k, 54));   /* (off the picture's middle the shadow's circle is drawn out a little: a band of radii) */
	const sideA = [], sideB = []; for (let k = 3.4; k <= 6; k += 0.2) { sideA.push([c.x + mj[0] * rs * k, c.y + mj[1] * rs * k]); sideB.push([c.x - mj[0] * rs * k, c.y - mj[1] * rs * k]) }
	const over = []; for (let k = 1.38; k <= 1.62; k += 0.03) for (const s of [-0.25, 0, 0.25]) { over.push([c.x + ax[0] * R * k + mj[0] * R * s, c.y + ax[1] * R * k + mj[1] * R * s]); over.push([c.x - ax[0] * R * k + mj[0] * R * s, c.y - ax[1] * R * k + mj[1] * R * s]) }
	const L = await lum(pg, f, inner.concat(ring, sideA, sideB, over), name), cut = (a, b) => L.slice(a, b);
	const i0 = inner.length, i1 = i0 + ring.length, i2 = i1 + sideA.length, i3 = i2 + sideB.length;
	return {c, R, dark: cut(0, i0).filter(v => v < 14).length / i0, ring: mean(cut(i0, i1).sort((a, b) => b - a).slice(0, 40)), a: mean(cut(i1, i2)), b: mean(cut(i2, i3)), over: mean(cut(i3)), overTop: mean(cut(i3).sort((a, b) => b - a).slice(0, 20))};
}
const RiftMaw_shadowSin = r => r <= 1.5 ? 1 : Math.min(1, Math.sqrt(27) / 2 / r * Math.sqrt(1 - 1 / r));
(async () => {
	let all = [];
	/* ---- plain: WebGL on a software renderer ---- */
	{ const {pg, f, errs, close} = await start(PORT, {width: 1280, height: 720});
		try {
			const m = await measure(pg, f, 12, 'plain12');
			ok('1. at the Maw, 12 radii off, on a software renderer: the hole is drawn (not bent), its shadow 2.6 radii wide', m.c.hole && m.c.hole.lens === false && m.c.kind == 'webgl' && Math.abs(m.R / m.c.kpx - Math.tan(Math.asin(RiftMaw_shadowSin(12)))) < 1e-6 && m.R > 80 && m.R < 140, m.c);
			ok('2. the shadow is dark, with a bright photon ring at its edge', m.dark > 0.55 && m.ring > 70, m);
			ok('3. the disc: one side much brighter than the other (the side turning towards the viewer)', Math.max(m.a, m.b) > 45 && Math.max(m.a, m.b) > 2 * Math.min(m.a, m.b), [m.a, m.b]);
			const pts = ringPts(m.c, m.R / 2.6 * 4.2, 120), l1 = await lum(pg, f, pts); await f.evaluate(() => RiftDebug.step(25)); await sleep(300); const l2 = await lum(pg, f, pts);
			ok('4. the disc turns: the picture along it changes from one moment to the next', mean(l1.map((v, i) => Math.abs(v - l2[i]))) > 3, mean(l1.map((v, i) => Math.abs(v - l2[i]))));
			const near = await measure(pg, f, 3.05, 'plain3');
			ok('5. from the safety\'s three radii the shadow fills 45 degrees each way', near.c.hole && Math.abs(Math.atan(near.R / near.c.kpx) * 180 / Math.PI - 45) < 1.5, near.c.hole);
			const far = await place(f, 6000);
			ok('6. from far off it is the dark point in its glow, as before', far.hole === null, far.hole);
			all.push({plain: m});
			/* ---- the Core as a place ---- */
			const core = await f.evaluate(async () => { const D = RiftDebug, g = D.game, Kc = RiftCore, G = RiftGalaxy, V = RiftScene.v;
				const stars = G.starsNear(0.8, 0.3, 0.2, 0.3).filter(s => !s.heart && s.kind == 'star'), pa = stars.find(s => Kc.pass(s, g.day) && G.system(s).planets.length), nr = stars.find(s => Kc.near(s).length && !Kc.pass(s, g.day));
				D.enterStar(nr); D.step(3); const a = {sky: g.coreSky, near: (g.nearStars || []).length, pass: g.pass};
				const pc = g.pcs || (g.P && g.P.combat); D.s.v = [0, 0, 0]; const h0 = g.pcs.heat; D.step(60 * 10); const h1 = g.pcs.heat;
				D.enterStar(pa); D.step(3); const b = {pass: g.pass && g.pass.id, k: g.pass && g.pass.k, near: (g.nearStars || []).length};
				const home = RiftFactions.byId(g.P.origin).star; D.enterStar(home); D.step(60 * 3); const c = {sky: g.coreSky, heat: g.pcs.heat, pass: g.pass};
				return {a, h0, h1, b, c, want: Kc.pass(pa, g.day).id} });
			ok('7. in a Core system: the Core\'s sky, and the neighbours under 0.02 pc as discs', core.a.sky && core.a.sky.stars > 7000 && core.a.near >= 1 && core.a.pass === null, core.a);
			ok('8. heat: in the Core\'s open space the gauge creeps up to a twentieth and rests there', core.h0 < 0.02 && Math.abs(core.h1 - 0.05) < 0.004, [core.h0, core.h1]);
			ok('9. a system mid-pass has its passing star', core.b.pass && core.b.pass == core.want && core.b.k > 0.2 && core.b.k <= 1, core.b);
			ok('10. at home, outside the Core: none of it, and the gauge rests at nothing', core.c.sky === null && core.c.pass === null && core.c.heat < 0.004, core.c);
			/* chart packs at a port in the Glow */
			const st = await f.evaluate(() => { const D = RiftDebug, g = D.game, Kc = RiftCore, F = RiftFactions, G = RiftGalaxy; const m = F.majors().find(x => Kc.inGlow(x.star)); if (!m) return null;
				const tgt = G.starsNear(0.8, 0.3, 0.2, 0.3).filter(s => !s.heart && s.kind == 'star')[5]; g.route = {ok: true, legs: [], toStar: tgt, to: tgt.id}; g.P.wallet = {[F.byId(g.P.origin).currency.code]: 1e9, [m.currency.code]: 1e9}; window.TGT = tgt;
				D.ship.langs = F.majors().map(x => x.id); D.enterStar(m.star); D.step(2, true); D.dock();   /* (a decoder for every tongue: the port's screens open) */ return {star: m.star.name, before: RiftTravel.misjumpChance(tgt, Kc.misjumpK(g.P, tgt))} });
			await sleep(600); await f.click('#port [data-screen="carto"]'); await sleep(300);
			const card = await f.evaluate(() => { const c = document.getElementById('corepacks'); return c ? {rows: c.querySelectorAll('.pt-claim').length, buys: c.querySelectorAll('[data-act="corepack"]').length, text: c.textContent.slice(0, 400)} : null });
			ok('11. a port in the Glow sells charts of the Core: the pack round the plotted route\'s end first, then six of the season', st && card && card.rows == 7 && card.buys == 7 && /Round the end of your plotted route/.test(card.text) && /0 held/.test(card.text), card);
			await f.click('#corepacks [data-act="corepack"]'); await sleep(300);
			const bought = await f.evaluate(() => { const g = RiftDebug.game, Kc = RiftCore, c = document.getElementById('corepacks'); return {held: Object.keys(g.P.explore.charts || {}), text: c.textContent.slice(0, 60), buys: c.querySelectorAll('[data-act="corepack"]').length, heldTags: c.querySelectorAll('.good').length,
				after: RiftTravel.misjumpChance(TGT, Kc.misjumpK(g.P, TGT)), charted: Kc.charted(g.P, TGT)} });
			ok('12. one bought: held, paid for, and a jump to a star it charts misjumps a quarter as often', bought.held.length == 1 && bought.buys == 6 && bought.heldTags >= 1 && /1 held/.test(bought.text) && bought.charted && Math.abs(bought.after - st.before * 0.25) < 1e-9, [bought, st]);
			if (SHOTS) await pg.screenshot({path: SHOTS + '/packs.png'});
			ok('13. no errors (plain, the Core, the port)', !errs.length, errs.slice(0, 4));
		} finally { await close() } }
	/* ---- the light bent round it ---- */
	{ const {pg, f, errs, close} = await start(PORT + 1, {width: 1280, height: 720}, '&lens=1');
		try {
			const m = await measure(pg, f, 12, 'lens12'), p = all[0].plain;
			ok('14. with the lens (?lens=1): the hole is drawn bent, its shadow dark, its ring bright', m.c.hole && m.c.hole.lens === true && m.dark > 0.5 && m.ring > 70, m);
			ok('15. the far side of the disc shows arched over the shadow, where the plain look has only sky', m.over > 8 && m.over > 1.8 * Math.max(p.over, 2), [m.over, p.over, m.overTop, p.overTop]);
			const near = await measure(pg, f, 3.05, 'lens3');
			ok('16. from three radii: the shadow fills the view\'s middle', near.c.hole && near.c.hole.lens && near.dark > 0.9 && Math.abs(Math.atan(near.R / near.c.kpx) * 180 / Math.PI - 45) < 1.5, near);
			ok('17. no errors (the lens)', !errs.length, errs.slice(0, 4));
		} finally { await close() } }
	/* ---- the lens at Ultra (Ultra worlds Part 7), whose frame is kept in half floats: the sky is copied in its own kind ---- */
	{ const {pg, f, errs, close} = await start(PORT + 3, {width: 1280, height: 720}, '&lens=1&quality=ultra');
		try {
			await place(f, 12);
			const g = await f.evaluate(() => { const D = RiftDebug, gl = document.getElementById('gl').getContext('webgl2'); while (gl.getError()) ; D.step(1); const e = gl.getError(), post = D.R.stats.post; return {e, float: post && post.float, lens: D.game.hole && D.game.hole.lens, ms: gl.getContextAttributes().antialias} });
			ok('20. at Ultra, with the lens: the sky is copied into it without a WebGL error, the frame in half floats where the browser can', g.e === 0 && g.lens === true && g.float !== null, g);
			ok('21. no errors (the lens at Ultra)', !errs.length, errs.slice(0, 4));
		} finally { all = all.concat(errs); await close() } }
	/* ---- the Canvas fallback ---- */
	{ const {pg, f, errs, close} = await start(PORT + 2, {width: 1280, height: 720}, '&canvas');
		try {
			const m = await measure(pg, f, 12, 'canvas12');
			ok('18. on the Canvas fallback: the shadow, the ring and the disc, one side brighter', m.c.kind == 'canvas' && m.c.hole && m.c.hole.lens === false && m.dark > 0.5 && m.ring > 60 && Math.max(m.a, m.b) > 1.5 * Math.min(m.a, m.b) && Math.max(m.a, m.b) > 25, m);
			ok('19. no errors (Canvas)', !errs.length, errs.slice(0, 4));
		} finally { await close() } }
	done();
})().catch(e => { console.log('FAIL (threw) ' + (e && e.stack || e)); process.exit(1) });
