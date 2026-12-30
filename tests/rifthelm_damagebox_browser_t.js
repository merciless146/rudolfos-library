/* Rifthelm: the damage box on the HUD (the owner, 2026-12-29; docs/plan-rifthelm-big-ships.md, Part 2): your hits and misses, the
   hits on you, at the upper right, in their colours; the setting.
     node tests/rifthelm_damagebox_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
	const g = await start(+(process.argv[2] || 8893), {width: 1100, height: 700}), f = g.f;
	try {
		await f.evaluate(() => { const D = RiftDebug, W = window.T = {}; open0(); D.game.npcs.length = 0; D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0];
			W.box = () => { D.step(1); return D.game.hudData.damage };
			/* the colours in the upper right of what is drawn: how many pixels are the HUD's cyan, its red, and grey */
			W.seen = () => { D.step(1); const c = document.getElementById('hud'), k = c.width / c.clientWidth, x0 = Math.round(c.width * 0.6), d = c.getContext('2d').getImageData(x0, Math.round(30 * k), c.width - x0, Math.round(150 * k)).data; let cy = 0, re = 0, gr = 0;
				for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; const r = d[i], gg = d[i + 1], b = d[i + 2]; if (b > 200 && gg > 170 && r < 150) cy++; else if (r > 200 && gg < 110 && b < 110) re++; else if (Math.abs(r - 0x8a) < 12 && Math.abs(gg - 0x93) < 12 && Math.abs(b - 0xa6) < 12) gr++ } return {cy, re, gr} } });
		const hudId = await f.evaluate(() => !!document.getElementById('hud'));
		const a = await f.evaluate(() => { const D = RiftDebug, none = T.box(); D.hitMe({dmg: 20, kind: 'pulse', owner: 'x', dir: [0, 0, 1]}); const L = T.box(), px = T.seen(); return {none, L, px, sh: D.game.pcs.shield} });
		ok('1. nothing to say, no box; a hit on you is a line: incoming, how much your shields took, from whom, with what', a.none === null && a.L && a.L.length == 1 && !a.L[0].out && !a.L[0].miss && +a.L[0].shield > 5 && a.L[0].hull == '' && a.L[0].who == 'Another pilot' && a.L[0].with == 'Pulse laser', a);
		if (hudId) ok('2. it is drawn at the upper right: a red arrow, the shields\' amount in cyan', a.px.re > 3 && a.px.cy > 3, a.px); else ok('2. (the HUD\'s canvas has another name here: not looked at)', true);
		/* your own: a pirate held still in front of the nose, targeted; then the nose turned off it */
		const fire = async (off, ms) => { await f.evaluate(off => { const D = RiftDebug, gm = D.game; if (!gm.npcs.length) D.pirates(1); const n = gm.npcs[0], fw = RiftFlight.forward(D.s), B = RiftRender.basis(D.s.q); n.provoked = true;
				const dir = V.norm(V.add(fw, V.mul(B.r, Math.tan(off * Math.PI / 180)))); n.s.p = V.add(D.s.p, V.mul(dir, 400)); n.s.v = [0, 0, 0]; n.pos = n.s.p; D.setTarget(n); gm.mode = 'combat'; gm.frozen = false; gm.touch.fire = gm.touch.fire2 = 0; window.KEEP = setInterval(() => { n.s.p = V.add(D.s.p, V.mul(V.norm(V.add(RiftFlight.forward(D.s), V.mul(RiftRender.basis(D.s.q).r, Math.tan(off * Math.PI / 180)))), 400)); n.s.v = [0, 0, 0]; D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0] }, 10) }, off);
			await sleep(ms); return f.evaluate(() => { const gm = RiftDebug.game; clearInterval(window.KEEP); gm.touch.fire = gm.touch.fire2 = null; gm.frozen = true; return {L: T.box(), px: T.seen(), name: gm.npcs[0] && gm.npcs[0].name, guns: gm.pcs.load.guns.map(x => x.kind + ':' + x.mount)} }) };
		const b = await fire(0, 1200), mine = (b.L || []).filter(l => l.out && !l.miss);
		ok('3. your hits on your target: outgoing, its name, the weapon, the damage, a burst as one line with its count', mine.length >= 1 && mine.some(l => l.who == b.name && l.n > 1 && (+l.shield > 0 || +l.hull > 0) && l.with), b);
		await f.evaluate(() => { RiftDebug.game.t += 10; T.box() });
		const c = await fire(40, 1200), miss = (c.L || []).filter(l => l.out && l.miss);
		ok('4. shots at your target that end without hitting it are misses, said in grey', miss.length >= 1 && miss[0].who == c.name && miss[0].missed == 'miss' && miss[0].shield == '' && (!hudId || c.px.gr > 3), c);
		const d = await f.evaluate(() => { const D = RiftDebug; D.game.settings.hud.damage = false; const off = T.box(); D.game.settings.hud.damage = true; const on = T.box(); return {off, on: on && on.length, html: document.documentElement.innerHTML.includes('damagelog.js')} });
		ok('5. Settings\' "Damage box" turns it off and on', d.off === null && d.on >= 1, d);
		ok('6. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) } finally { await g.close() }
	done();
})();
