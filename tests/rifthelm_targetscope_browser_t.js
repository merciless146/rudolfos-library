/* Rifthelm 0.9.82's target display, in Chromium (Playwright): the targeted port and a targeted ship drawn as
   wireframes at the bottom left, beside the flight panel and clear of the scanner; a ship's shields and armour as the
   two half rings, following its state; the wireframe turning as the ship does; in a narrow window, above the panels.
     node tests/rifthelm_targetscope_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8764), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erts-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [];
async function open(ctx, q) {
	const pg = await ctx.newPage();
	pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed|focus-without-user-activation/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries, arg) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) }
	return fr();
}
async function launch(pg) {
	let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
	f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
	f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
	return frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
}
/* what the HUD drew for the target, and the display's own pixels: how many are cyan and how many red, in the disc and
   in each half ring */
const read = () => {
	const g = RiftDebug.game, T = g.hudData && g.hudData.target; if (!T || !T.scopeAt) return {none: true, has: !!T, wire: !!(T && T.wire)};
	const cv = document.getElementById('hud'), k = cv.width / cv.clientWidth, S = T.scopeAt, R = S.r + 14;
	const im = cv.getContext('2d').getImageData(Math.round((S.x - R) * k), Math.round((S.y - R) * k), Math.round(2 * R * k), Math.round(2 * R * k)), d = im.data, w = im.width;
	/* each lit pixel named by its hue: cyan 195°, green 150°, amber 34°, red 358°, purple 263° */
	const n = {discCyan: 0, discRed: 0, discGreen: 0, discAmber: 0, discPurple: 0, leftCyan: 0, rightRed: 0, leftRed: 0, rightCyan: 0};
	const name = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 110 || mx - mn < 60) return null; let h = mx == r ? ((g - b) / (mx - mn)) % 6 : mx == g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h = (h * 60 + 360) % 360; return h < 15 || h > 335 ? 'Red' : h < 60 ? 'Amber' : h < 172 ? 'Green' : h < 225 ? 'Cyan' : h < 300 ? 'Purple' : 'Red' };
	for (let y = 0; y < im.height; y++) for (let x = 0; x < w; x++) {
		const i = (y * w + x) * 4, c = name(d[i], d[i + 1], d[i + 2]); if (!c) continue;
		const dx = x / k - R, dy = y / k - R, rr = Math.hypot(dx, dy);
		if (rr < S.r - 2) n['disc' + c]++; else if (rr > S.r + 4 && rr < S.r + 12 && (c == 'Cyan' || c == 'Red')) n[(dx < 0 ? 'left' : 'right') + c]++;
	}
	const l = T.wire.l, m = T.wire.n; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let j = 0; j < m; j++) for (const o of [0, 2]) { x0 = Math.min(x0, l[j * 5 + o]); x1 = Math.max(x1, l[j * 5 + o]); y0 = Math.min(y0, l[j * 5 + o + 1]); y1 = Math.max(y1, l[j * 5 + o + 1]) }
	return Object.assign(n, {at: S, lines: m, wide: x1 - x0, tall: y1 - y0, pool: T.pool || null, name: T.name, W: cv.clientWidth, H: cv.clientHeight, scanner: !!g.hudData.scanner, nav: !!g.hudData.navMark, hostile: !!T.hostile, stance: T.stance || null});
};

(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const pg = await open(await br.newContext({viewport: {width: 1360, height: 760}}), 'debug');
		let f = await launch(pg);
		/* the port, targeted */
		await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.length = 0; RiftEncounters.hostile = () => false; g.tgt = D.station });
		await sleep(700);
		const A = await f.evaluate(read);
		const flightRight = 16 + 290, scanLeft = A.W / 2 - 150;
		ok('1. the targeted port is drawn as a wireframe at the bottom left: beside the flight panel, clear of the scanner, on the bottom row', !A.none && A.lines > 60 && A.at.x - A.at.r > flightRight && A.at.x + A.at.r < scanLeft && A.at.y > A.H - 140 && A.at.y + A.at.r < A.H && A.discCyan > 150 && A.discCyan > 20 * (A.discRed + A.discGreen + A.discAmber + A.discPurple) && A.stance == null, A);
		ok('2. a port has no health pool: no half rings', !A.pool && A.leftCyan + A.rightRed < 12, A);
		if (process.env.SHOT) await pg.screenshot({path: process.env.SHOT + '-port.png'});
		/* a ship ahead, heading to the right across the view, whole */
		const mk = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, S = RiftShips, B = RiftRender.basis ? RiftRender.basis(D.s.q) : null;
			D.s.v = [0, 0, 0]; g.throttle = 0;
			D.place([{role: 'trader', faction: g.P.origin, ship: S.ships().find(h => h.id == 'caravel'), where: 'war', off: null, range: 0, ai: 'hold', id: 'tg1'}]);
			const n = g.npcs.find(x => x.id == 'tg1'); window.__n = n; window.__B = B;
			return {has: !!n, basis: !!B, shieldMax: n && n.cs.shieldMax, q: n && n.s.q.length};
		});
		const face = (dir) => f.evaluate(dir => {
			const D = RiftDebug, g = D.game, n = window.__n, Rb = window.RiftRender, B = (Rb.basis || Rb.create && null) ? Rb.basis(D.s.q) : window.__B;
			const add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map(v => v * k);
			n.s.p = add(D.s.p, mul(B.f, 1500)); n.s.v = [0, 0, 0]; n.s.w = [0, 0, 0]; n.home = n.s.p.slice();
			n.s.q = RiftScene.lookRotation(dir == 'right' ? B.r : dir == 'away' ? B.f : mul(B.f, -1), B.u); g.tgt = n;
		}, dir);
		await face('right'); await sleep(500);
		const B1 = await f.evaluate(read);
		ok('3. a targeted ship is drawn from its own model, and whole: both half rings full, cyan on the left and red on the right', mk.has && B1.lines > 100 && B1.pool && B1.pool.shield > 0.99 && B1.pool.armor > 0.99 && B1.leftCyan > 150 && B1.rightRed > 150 && B1.leftRed < 8 && B1.rightCyan < 8, {mk, B1});
		ok('4. heading across the view it lies long across the display', B1.wide > 1.5 && B1.wide > B1.tall * 1.6, {wide: B1.wide, tall: B1.tall});
		if (process.env.SHOT) await pg.screenshot({path: process.env.SHOT + '-ship.png'});
		await face('away'); await sleep(400);
		const B2 = await f.evaluate(read);
		ok('5. turned to fly straight away from the pilot, it is seen end on: the wireframe follows its heading', B2.wide < B1.wide * 0.75 && B2.lines == B1.lines, {wide1: B1.wide, wide2: B2.wide, tall2: B2.tall});
		/* shields half gone, the hull a quarter left */
		await f.evaluate(() => { const n = window.__n; n.cs.shield = n.cs.shieldMax * 0.5; n.cs.hull = n.cs.hullMax * 0.25; n.cs.regenAt = 1e12; n.cs.shieldAt = 1e12 });
		await sleep(300);
		const B3 = await f.evaluate(read);
		ok('6. shields at half and armour at a quarter: each ring shows its share', B3.pool && Math.abs(B3.pool.shield - 0.5) < 0.08 && Math.abs(B3.pool.armor - 0.25) < 0.02 && B3.leftCyan > B1.leftCyan * 0.3 && B3.leftCyan < B1.leftCyan * 0.72 && B3.rightRed > B1.rightRed * 0.12 && B3.rightRed < B1.rightRed * 0.42, {B1: [B1.leftCyan, B1.rightRed], B3: [B3.leftCyan, B3.rightRed], pool: B3.pool});
		if (process.env.SHOT) await pg.screenshot({path: process.env.SHOT + '-hurt.png'});
		/* its colour is what it is to you: one of your own power's green, a stranger amber, a hostile one red, and one
		   after a wingmate and not you purple; a wingmate cyan */
		const only = (o, c) => o['disc' + c] > 60 && ['Cyan', 'Green', 'Amber', 'Red', 'Purple'].every(x => x == c || o['disc' + x] * 12 < o['disc' + c]);
		ok('7. a ship of your own power is green', B2.stance == 'friend' && only(B2, 'Green'), B2);
		await f.evaluate(() => { window.__n.faction = RiftFactions.minors().find(m => m.type != 'criminal').id; window.__rel = RiftFactions.relation(RiftDebug.game.P.origin, window.__n.faction) }); await sleep(300);
		const C1 = await f.evaluate(read), rel = await f.evaluate(() => window.__rel);
		ok('8. a ship that is neither friend nor foe is amber; not yet identified, it has no rings (0.9.83)', rel <= 0 && C1.stance == 'neutral' && only(C1, 'Amber') && !C1.pool && C1.name == 'Unidentified ship' && C1.leftCyan + C1.rightRed < 12, {rel, C1});
		await f.evaluate(() => { RiftEncounters.hostile = () => true }); await sleep(300);
		const C2 = await f.evaluate(read);
		ok('9. a hostile ship is red', C2.stance == 'hostile' && only(C2, 'Red'), C2);
		await f.evaluate(() => { RiftEncounters.hostile = () => false; window.__n.foe = {member: 2, cs: {dead: false}, s: window.__n.s}; window.__n.next = 1e12; window.__n.known = true }); await sleep(300);
		const C3 = await f.evaluate(read), lbl = await f.evaluate(() => RiftDebug.game.hudData.target.bars.what);
		ok('10. a ship after a wingmate and not after you is purple, and the target panel says so', C3.stance == 'wingfoe' && only(C3, 'Purple') && /^HOSTILE TO THE WING/.test(lbl), {C3, lbl});
		const st = await f.evaluate(() => { const D = RiftDebug, n = window.__n; n.foe = null; const P = D.game.P; return {wing: D.stanceOf({member: 1, cs: {}}), dead: D.stanceOf({cs: {dead: true}}), friend: D.stanceOf({cs: {}, faction: P.origin}), none: D.stanceOf({cs: {}, faction: null})} });
		ok('11. a wingmate is cyan; a ship of no power is neutral', st.wing == 'wing' && st.friend == 'friend' && st.none == 'neutral' && st.dead == 'neutral', st);
		await f.evaluate(() => { RiftEncounters.hostile = () => false; RiftDebug.game.tgt = null }); await sleep(300);
		const B5 = await f.evaluate(() => { const T = RiftDebug.game.hudData.target; return {target: !!T, nav: !!(T && T.nav), pool: !!(T && T.pool), wire: !!(T && T.wire && T.wire.n), name: T && T.name} });
		ok('12. with no ship targeted it shows the navigation target, without rings', B5.target && B5.nav && B5.wire && !B5.pool, B5);
		/* the cost of turning a wireframe to the view */
		const cost = await f.evaluate(() => { const E = RiftWire.edges(RiftMeshes.ship(1600, 'low', RiftShips.ships().find(h => h.id == 'leviathan')).p), out = new Float32Array(E.n * 5), t0 = performance.now(); for (let i = 0; i < 2000; i++) RiftWire.view(E, RiftWire.ID, RiftWire.ID, out); return {ms: (performance.now() - t0) / 2000, n: E.n} });
		ok('13. turning the largest wireframe to the view costs well under a tenth of a millisecond a frame', cost.ms < 0.1, cost);
		await pg.close();
		/* a narrow window: no room beside the panel, so it stands above the panels */
		const pg2 = await open(await br.newContext({viewport: {width: 900, height: 600}}), 'debug');
		f = await launch(pg2);
		await f.evaluate(() => { const D = RiftDebug; D.game.npcs.length = 0; RiftEncounters.hostile = () => false; D.game.tgt = D.station });
		await sleep(700);
		const N = await f.evaluate(read);
		ok('14. in a narrow window it stands above the flight panel, at the left, clear of the scanner', !N.none && N.at.x < 120 && N.at.y + N.at.r < N.H - 16 - 118 && N.discCyan > 100, N);
		if (process.env.SHOT) await pg2.screenshot({path: process.env.SHOT + '-narrow.png'});
		await pg2.close();
		/* a phone held sideways: inside the target's own box */
		const pg3 = await open(await br.newContext({viewport: {width: 800, height: 380}, hasTouch: true, isMobile: true}), 'debug');
		f = await launch(pg3);
		await f.evaluate(() => { const D = RiftDebug; D.game.npcs.length = 0; RiftEncounters.hostile = () => false; D.game.tgt = D.station });
		await sleep(900);
		const Ph = await f.evaluate(read), touch = await f.evaluate(() => !!RiftDebug.game.hudData.touch);
		ok('15. on a phone it is inside the target\'s box, smaller', touch && !Ph.none && Ph.at.r == 30 && Ph.discCyan > 60, {touch, Ph});
		if (process.env.SHOT) await pg3.screenshot({path: process.env.SHOT + '-phone.png'});
		await pg3.close();
		ok('16. no errors in the console', errs.length == 0, errs.slice(0, 4));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e).slice(0, 900)) }
	await br.close(); srv.kill();
	fs.rmSync(W, {recursive: true, force: true});
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
