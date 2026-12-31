/* Flashpoint's heads-up display in Chromium (Playwright): no two of its texts on each other (docs/plan-flashpoint-stage-d.md Part D10, item 1).
   fp-hud.js itself, drawn over battles of every kind at their fullest (a wave with a seed carried, a Hivewalker and hurt walls; an assault's orbit
   with pilots, a stripped ship and the leader's calls...), in the nine languages, on a computer's screen and on phones held both ways, and there
   with fp-game.js's own touch buttons round it. Every text is measured where it was drawn.
     node tests/flashpoint_hud_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright'), {spawn} = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8896), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null, W = fs.mkdtempSync(path.join(os.tmpdir(), 'fph-')), FP = path.join(TOP, 'apps/rudolf-rifthelm/www/flashpoint');
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 2500) : '')) } };
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true}); fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* the game's page without the game: its styles and its modules */
const src = fs.readFileSync(path.join(FP, 'index.html'), 'utf8');
fs.writeFileSync(path.join(W, 'www/flashpoint/hud.html'), '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">' + src.match(/<style>[\s\S]*?<\/style>/)[0] + '<body style="margin:0"><div id=fpBattle><canvas id=fpHUD></canvas></div>' + src.match(/<script src="[^"]+"><\/script>/g).filter(s => !/"flashpoint\.js"/.test(s)).join('') + `<script>(${page})()</script>`);
function page() {
	const B = RiftFpBattle, Hd = RiftFpHud, Vw = RiftFpView, I = RiftI18n; I.add(RiftFpStrings);
	const cv = document.getElementById('fpHUD'), cx = cv.getContext('2d'); let T = [];
	const f0 = cx.fillText.bind(cx); cx.fillText = (s, x, y) => { const m = cx.measureText(s); T.push({s, l: x - m.actualBoundingBoxLeft, r: x + m.actualBoundingBoxRight, t: y - m.actualBoundingBoxAscent, b: y + m.actualBoundingBoxDescent, a: cx.globalAlpha}); f0(s, x, y) };
	const run = (S, secs) => { for (let i = 0; i < secs * 30 && !S.over; i++) B.step(S) };
	const ORB = {seed: 5, bots: false, orbit: {c: 0.62, level: 0.62}};
	const orbit = S => { S.orbit.air = {A: 3, B: 2}; S.stripped.A = S.stripped.B = true; for (const s of ['A', 'B']) if (S.calls && S.calls[s]) { S.calls[s].strike = S.t + 88; S.calls[s].drop = S.t + 88; S.calls[s].strafe = S.t + 88 } };
	const far = (S, d) => { const m = B.player(S); m.x = 0; m.z = d; m.y = S.F.groundAt(0, d) };
	/* each: the battle, and what the page adds to the moment (g) */
	const SC = {
		'king of the hill': () => { const S = B.make(ORB); run(S, 3); orbit(S); S.ring.held = 'B'; S.ring.lastShot = S.t - B.PULSE + 2; return [S] },
		'king of the hill, in the ring': () => { const S = B.make(ORB); run(S, 3); orbit(S); far(S, 2); const m = B.player(S); m.phase = 2; S.ring.held = 'A'; S.ring.lastShot = S.t - B.PULSE + 2; return [S] },
		'king of the hill, beside a turret': () => post(0), 'king of the hill, taking a turret': () => post(0.6),
		'team deathmatch': () => { const S = B.make({seed: 1, mode: 'tdm', field: 'shafts'}); run(S, 2); return [S] },
		'team deathmatch, a tie': () => { const S = B.make({seed: 1, mode: 'tdm', field: 'galleries'}); run(S, 2); S.extra = true; return [S] },
		'Bulwark, between waves': () => { const S = B.make({seed: 1, mode: 'bulwark', field: 'corewatch', squad: 3}); run(S, 2); return [S, {nearQm: () => false}] },
		'Bulwark, at the quartermaster': () => { const S = B.make({seed: 1, mode: 'bulwark', field: 'corewatch', squad: 3}); run(S, 2); S.bw.lost = 2; return [S, {nearQm: () => true}] },
		'Bulwark, a wave in the haze': () => wave('haze'), 'Bulwark, a wave in a storm': () => wave('storm'), 'Bulwark, a Rift surge': () => wave('surge'),
		'Dreadnought, attacking': () => dread(true, 0), 'Dreadnought, defending': () => dread(false, 0), 'Dreadnought, the shield down': () => { const r = dread(false, 1); r[0].dr.shield = false; r[0].dr.window = r[0].t + 25; return r },
		'Dreadnought, a rocket locking on': () => tube(0.5), 'Dreadnought, a rocket locked on beside the hull': () => { const r = tube(1), S = r[0], m = B.player(S), F = S.F; S.dr.shield = false; S.dr.window = S.t + 25; [m.x, m.z] = F.world(S.dr, 8, 0); m.y = F.groundAt(m.x, m.z); return r },
		'Dreadnought, a strike landing': () => { const r = dread(false, 1); r[0].dr.strike = {land: r[0].t + 3}; return r },
		'a raid on the stockpile': () => { const S = B.make({seed: 1, mode: 'raid', field: 'colonyport', raiders: 2}); run(S, 6); S.ring.held = 'B'; S.raid.load = 0.7; return [S] },
		'a big raid': () => { const S = B.make({seed: 1, mode: 'raid', field: 'colonyport', raiders: 3}); run(S, 2); return [S] }
	};
	/* (one turret beside the soldier, the other the enemy's and hurt) */
	function post(p) { const S = B.make(ORB); run(S, 3); orbit(S); const m = B.player(S), [g, q] = S.guns; m.x = g.x; m.z = g.z + 2.4; m.y = S.F.groundAt(m.x, m.z); if (p) { g.p = p; g.to = m.side } q.held = 'B'; q.hp = q.max * 0.4; S.ring.held = 'B'; S.ring.lastShot = S.t - B.PULSE + 2; return [S] }
	function wave(c) { const S = B.make({seed: 1, mode: 'bulwark', field: 'corewatch', squad: 1}), bw = S.bw; run(S, 1); bw.breakT = 0.05; run(S, 4); bw.lost = 1; bw.cond = c == 'surge' ? null : c; bw.surge = c == 'surge'; const A = S.F.ANCHOR;
		bw.seed = {state: 'carried', x: A.x + 30, y: 1, z: A.z + 40, plant: 2}; const r = S.units.find(u => u.rift); if (r) { bw.hive = r.id; r.hp = r.suit.hp * 0.6 } for (const w of bw.walls) { w.hp = w.max * 0.4; w.hitAt = -9 } bw.walls[0].broken = true; const m = B.player(S); m.sentryTier = 3; m.sentryReady = S.t + 12; return [S, {nearQm: () => false}] }
	function dread(attack, phase) { const S = B.make({seed: 2, mode: 'dread', field: 'hollow', attack, orbit: {c: 0.62, level: 0.62}}); run(S, 2); S.dr.phase = phase; S.dr.charge = 0.4; orbit(S); return [S] }
	function tube(k) { const r = dread(false, 1), m = B.player(r[0]); m.suit = Object.assign({}, m.suit, {w: Object.assign({}, m.suit.w, {rockets: RiftFpArms.base('rockets')})}); m.ammo.rockets = {mag: 4, res: 8}; m.weapon = 'rockets'; m.lock = 'crawler'; m.lockK = k; return r }
	const list = Object.keys(SC), made = {};
	/* the eyes far back down the road or the field, where labels crowd; or where the soldier stands */
	const eyes = (S, back) => { const m = B.player(S), at = S.dr ? [S.dr.x, S.dr.z] : S.F.ANCHOR ? [S.F.ANCHOR.x, S.F.ANCHOR.z] : [0, 0], yaw = m.yaw, C = Vw.camera(S, m, {yaw, pitch: 0, ads: 0, side: 1, fp: true, kick: 0, fov: 62}); if (!back) return C;
		const f = S.dr ? S.F.CANNON : {x: 0, z: 0}, d = Math.hypot(f.x - at[0], f.z - at[1]) || 1, u = S.dr ? [(f.x - at[0]) / d, (f.z - at[1]) / d] : [0, -1], n = Math.hypot(...u) || 1; const fx = u[0] / n, fz = u[1] / n; return Object.assign({}, C, {p: [at[0] - fx * back, (S.dr ? S.dr.y : 0) + 9, at[1] - fz * back], f: [fx, 0, fz], r: [fz, 0, -fx], u: [0, 1, 0]}) };
	window.HT = {list, langs: I.LANGS.map(l => l[0]), draw(name, lang, o) { o = o || {};
		const [S, more] = made[name] || (made[name] = SC[name]()), me = B.player(S); I.setLang(lang); const tr = (t, v) => I.T(t, v), dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; T = []; cx.letterSpacing = (o.wide || 0) + 'em';
		me.state = o.state || 'alive'; me.downT = 14; me.downAt = S.t - 5; me.respawn = 7; me.termHow = 'explosive'; me.termBy = null; const C = eyes(S, o.back), foe = S.units.find(u => u.side != me.side) || me, mate = S.units.find(u => u.side == me.side && u != me) || me; S.kills = [0, 1, 2, 3, 4].map(i => ({t: S.t - 1, by: i % 2 ? foe.id : me.id, of: i % 2 ? mate.id : foe.id, term: true}));
		const H = {ctx: cx, tr, cols: {A: [0.3, 0.8, 1], B: [1, 0.5, 0.2]}, names: {A: 'Commonwealth', B: 'Meridian Compact'}, opt: o.opt || {}};
		const says = ['The cannon is ours', 'The enemy holds the cannon', 'Our carrier is gone.', 'The defenders ran out of reinforcements.'].map(t => tr(t));
		const g = Object.assign({radio: says.map(text => ({t: S.t, text})), spotted: {}, hurtFrom: [], hitAt: -9, bloom: 0, ads: false, moving: false, yaw: me.yaw, scores: false, paused: false, caps: [], fps: 58, slow: 31, resNow: 75, scale: o.scale || 1, sky: {hour: 14.5, wx: 'scattered', lamp: true, nv: true}, net: {rtt: 88, quiet: !!o.quiet, wait: !!o.quiet}, hint: () => 'Hold E to give up', useKey: () => 'E'}, more || {});
		if (window.TOUCH) g.touch = window.TOUCH(S, g.scale, tr);
		Hd.draw(H, S, me, C, g);
		/* (each text is drawn twice, its shadow first) */
		const texts = T.filter((x, i) => !(T[i + 1] && T[i + 1].s == x.s && Math.abs(T[i + 1].l - x.l) < 4 * dpr) && x.r > x.l && x.a > 0.1).map(x => Object.assign(x, {field: / · -?\d+ m$/.test(x.s) || S.units.some(u => u.name == x.s), l: x.l / dpr, r: x.r / dpr, t: x.t / dpr, b: x.b / dpr})), hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1, bad = [];
		texts.forEach((a, i) => { for (const b of texts.slice(i + 1)) if (a.field == b.field && hit(a, b)) bad.push(a.s + ' | ' + b.s) });
		const under = [], off = texts.filter(a => !a.field && (a.l < 0 || a.r > innerWidth || a.t < 0 || a.b > innerHeight)).map(a => a.s); for (const e of document.querySelectorAll('#fpTouch button')) { const q = e.getBoundingClientRect(); if (!q.width) continue; for (const a of texts) if (!a.field && hit(a, {l: q.left, r: q.right, t: q.top, b: q.bottom})) under.push(e.dataset.tb + ' over ' + a.s) }
		return {bad, under, off, n: texts.length} }};
	/* the touch buttons as fp-game.js makes them (all that can be there at once), shown at a size, for a hand */
	const NAMES = {fire: 'Fire', ads: 'Aim', jump: 'Jump', crouch: 'Crouch', reload: 'Reload', nade: 'Grenade', bash: 'Bash', use: 'Inject', swap: 'Weapon', mode: 'Mode', chat: 'Chat', talk: 'TALK'}, UP = {scores: 'Scores', pause: 'Pause', lamp: 'Lamp', nv: 'Night vision'}, CALLS = {strike: 'Strike', drop: 'Drop', strafe: 'Strafe'};
	window.touch = (size, lh) => { const o = document.getElementById('fpTouch'); if (o) o.remove(); window.TOUCH = null; if (!size) return; const el = document.createElement('div'), box = document.createElement('div'); el.id = 'fpTouch'; box.id = 'fpTop'; el.appendChild(box); document.getElementById('fpBattle').appendChild(el); el.style.zoom = size; el.classList.toggle('lh', !!lh);
		const add = (to, k, t) => { const b = document.createElement('button'); b.dataset.tb = k; b.dataset.t = t; to.appendChild(b); return b }; for (const k in NAMES) add(el, k, NAMES[k]); for (const k in UP) add(box, k, UP[k]); const calls = Object.keys(CALLS).map(k => add(box, k, CALLS[k]));
		window.TOUCH = (S, scale, tr) => { for (const b of el.querySelectorAll('button')) b.textContent = tr(b.dataset.t); for (const b of calls) b.hidden = !S.calls; return Hd.touchTop(el, box, {scale, size, lh}) } };
	window.READY = 1;
}
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}); await new Promise(r => setTimeout(r, 900)); const br = await chromium.launch(), errs = [];
	try {
		let num = 0; const PC = {viewport: {width: 1280, height: 720}}, phone = (width, height) => ({viewport: {width, height}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
		const VIEWS = [['computer', PC], ['computer, a HUD at 150%', PC, {scale: 1.5}], ['phone', phone(740, 360), {}, 1], ['small phone', phone(640, 360), {}, 1], ['phone, left-handed', phone(740, 360), {}, 1, true], ['phone, buttons at 150%', phone(844, 390), {}, 1.5], ['phone, a HUD at 150%', phone(844, 390), {scale: 1.5}, 1], ['phone held upright', phone(390, 844), {}, 1], ['tablet', phone(1024, 768), {}, 1]];
		for (const [n, size, o, tb, lh] of VIEWS) {
			const pg = await (await br.newContext(size)).newPage(); pg.on('pageerror', e => errs.push(String(e))); await pg.goto(`http://127.0.0.1:${PORT}/www/flashpoint/hud.html`); await pg.waitForFunction(() => window.READY, null, {timeout: 30000});
			const {list, langs} = await pg.evaluate(([tb, lh]) => { touch(tb, lh); return {list: HT.list, langs: HT.langs} }, [tb, lh]), all = {}; let seen = 0;
			/* (and with letters set wider, as where another font stands in for Inter: GitHub's machine showed it; 0.09 was too little to show here what its font did there) */
			for (const wide of [0, 0.16]) for (const s of list) for (const l of langs) for (const m of [{}, {back: 150}, {state: 'downed', quiet: true}, {state: 'dead', quiet: true}]) { const r = await pg.evaluate(([s, l, o]) => HT.draw(s, l, o), [s, l, Object.assign({wide}, m, o)]); seen += r.n; for (const k of ['bad', 'under', 'off']) for (const x of r[k]) (all[s + ' ' + k] || (all[s + ' ' + k] = [])).push(l + (wide ? ', wide' : '') + (m.back ? ', from afar' : m.state ? ', ' + m.state : '') + ': ' + x);
				if (SHOTS && l == 'en' && !wide) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, (n + '-' + s + (m.back ? '-far' : m.state ? '-' + m.state : '')).replace(/[^\w-]+/g, '_') + '.png')}) } }
			const bad = [], out = await pg.evaluate(() => { const q = [...document.querySelectorAll('#fpTouch button')].map(b => [b.dataset.tb, b.getBoundingClientRect()]).filter(x => x[1].width), R = []; q.forEach(([a, r], i) => { if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight) R.push(a + ' off the screen'); for (const [b, s] of q.slice(i + 1)) if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 0.5 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 0.5) R.push(a + ' on ' + b) }); return R });
			for (const k in all) bad.push(k + ' (' + all[k].length + '): ' + [...new Set(all[k])].slice(0, 3).join('; ')); num++;
			ok(num + '. ' + n + ': ' + list.length + ' moments in ' + langs.length + ' languages, near, from afar, downed and dead: no text on another' + (tb ? ', none under a button; the buttons on the screen, none on another' : '') + ', none off the screen', !bad.length && !out.length && seen > list.length * langs.length * 8 * 12, [out, bad, seen]); await pg.context().close();
		}
		ok(++num + '. no errors', !errs.length, errs.slice(0, 4));
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
