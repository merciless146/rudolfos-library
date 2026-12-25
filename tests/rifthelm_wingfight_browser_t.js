/* A war's fight as a navigation target for a wing's guests (the owner, 2026-12-25): told by the host's game, named and counted as the host's,
   gone when it is over. Two pilots through the Node relay, in Chromium (Playwright).   node tests/rifthelm_wingfight_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8620), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erw-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* the desktop's side, one account per page: saves kept, and each record's writes counted */
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.WRITES={};
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){WRITES[m.game]=(WRITES[m.game]||0)+1;SAVES[m.game]=m.data;reply({})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
const errs = [];
async function open(ctx, q) {
	const pg = await ctx.newPage();
	pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) }
	return fr();
}
const Q = `debug&relay=ws://127.0.0.1:${RELAY}/`;
/* a new pilot (Hardcore or not) out in space */
async function pilot(ctx, hc, origin) {
	const pg = await open(ctx, Q);
	let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]'));
	await f.click('#ovBody button[data-i="' + (origin || 0) + '"]');
	f = await frame(pg, () => !!document.getElementById('crStart')); if (hc) await f.check('#crHc'); await f.click('#crStart');
	f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
	f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
	return {pg, f};
}
const pause = f => f.evaluate(() => send({op: 'pause'})).catch(() => null);
/* the Wing screen: host online, or join with a code */
async function wing(x, how, code) {
	await x.pg.evaluate(() => { const fr = document.getElementById('f'); fr.contentWindow.postMessage({rudolfGame: 1, op: 'pause'}, '*') }); await sleep(300);
	let f = await frame(x.pg, () => !!document.getElementById('ovBtns'));
	await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == 'Wing').click()); await sleep(250);
	await f.click('#ovBody input[name=wingHow][value=' + how + ']');
	if (code) await f.fill('#wingCodeIn', code);
	await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == 'Start').click());
	return f;
}
const view = f => f.evaluate(() => { const g = RiftDebug.game, W = g.wing, N = W && W.N;
	return {state: N && N.state, role: N && N.role, id: N && N.id, code: W && W.code, star: g.star.id, day: g.day, me: RiftDebug.s.p.slice(), hull: g.pcs.hull + g.pcs.shield, members: g.npcs.filter(n => n.member != null).map(n => ({seat: n.member, name: n.name, p: n.s.p.slice()})), wnpcs: g.npcs.filter(n => n.wingNpc).map(n => ({id: n.id, dead: n.cs.dead, role: n.role})), end: W && W.end && W.end.why} });
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	const relay = spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--port', String(RELAY), '--host', '127.0.0.1'], {stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const ctxs = await Promise.all([0, 1].map(() => br.newContext({viewport: {width: 1100, height: 700}})));
		const A = await pilot(ctxs[0], false, 0); A.f = await wing(A, 'host'); A.f = await frame(A.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.code);
		const code = (await view(A.f)).code, B = await pilot(ctxs[1], false, 1); await sleep(2500);
		B.f = await wing(B, 'join', code); B.f = await frame(B.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.days && RiftDebug.game.star); await sleep(1500);
		const seen = f => f.evaluate(() => { const D = RiftDebug, g = D.game, T = D.navList().filter(x => x.kind == 'fight' || x.kind == 'assault'); return {n: T.length, kinds: T.map(x => x.kind), name: T[0] && T[0].name, left: T[0] && T[0].W && T[0].W.alive, at: T[0] && T[0].pos.map(Math.round), msgs: g.msgs.map(m => m.text).filter(t => /over$/.test(t))} });
		const b0 = await seen(B.f);
		/* a skirmish in the host's system, as its arrival would have put there */
		const made = await A.f.evaluate(() => { const D = RiftDebug, g = D.game, En = RiftEncounters, F = RiftFactions, V = RiftScene.v; En.hostile = () => false;
			for (const w of F.wars()) for (const sys of w.systems) for (let d = Math.floor(g.day); d < g.day + 400; d++) { const star = RiftGalaxy.lookup(sys.star.id, null); if (!star) continue; const f = En.warFight(star, d, g.P, 0); if (!f || f.size != 'skirmish') continue;
				g.fight = {f, star: g.star.id, t0: g.t, centre: V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 60000)), next: 0}; D.place(f.start); return {sides: f.sides, n: f.start.length} } return null });
		await sleep(3000); const a1 = await seen(A.f), b1 = await seen(B.f);
		ok('1. none before; then the host\'s skirmish is a navigation target on the guest\'s screen too, by the same name, in the same place', made && b0.n == 0 && a1.n == 1 && b1.n == 1 && /^Skirmish: .+ – .+/.test(b1.name) && b1.name == a1.name && dist(a1.at, b1.at) < 5, {b0, a1, b1});
		ok('2. with the ships left of each side, as the host counts them', b1.left && a1.left && b1.left.join() == a1.left.join() && b1.left[0] + b1.left[1] == made.n, {a: a1.left, b: b1.left, made});
		const card = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; g.nav = D.navList().find(x => x.kind == 'fight'); g.tgt = null; return new Promise(r => setTimeout(() => { const h = g.hudData.target; r({kind: h.kind, line: h.dock && h.dock.line1, nav: g.nav.kind}) }, 500)) });
		ok('3. the guest takes it as their navigation target: its card says what it is and who is left', card.nav == 'fight' && /^Skirmish · \d+ ships$/.test(card.kind) && / – /.test(card.line), card);
		await A.f.evaluate(() => { const g = RiftDebug.game, k = g.fight.f.sides[1]; for (const n of g.npcs) if (n.fight && n.faction == k) n.cs.dead = true }); await sleep(4000);
		const a2 = await seen(A.f), b2 = await seen(B.f), nav2 = await B.f.evaluate(() => RiftDebug.navTarget().kind);
		ok('4. one side gone in the host\'s game: over on both screens, said so to the guest who had it targeted, and their target is something else', a2.n == 0 && b2.n == 0 && b2.msgs.length == 1 && /^Skirmish: /.test(b2.msgs[0]) && nav2 != 'fight', {a2, b2, nav2});
		ok('5. no errors on either page', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
