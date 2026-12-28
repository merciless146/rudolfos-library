/* Rifthelm: a wing and the host's constructor ship, in Chromium (Playwright): TWO pages, a host and a guest through the relay
   (docs/plan-rifthelm-drydock-sectors.md, Part 9, item 4: its pads shared among a wing's pilots). The guest sees the host's
   constructor where it is, asks for a pad and is moored; no two of the wing are given the same pad; the guest hands nothing over, sees
   the build go on, and is cast off when it is done.
     node tests/rifthelm_constructorwing_browser_t.js [PORT]   (uses PORT and PORT+1) */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 9021), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ecsw-'));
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
/* wait until a test of the page holds (the pages run on their own clocks) */
async function until(f, test, arg, ms) { for (let i = 0; i < (ms || 8000) / 100; i++) { if (await f.evaluate(test, arg).catch(() => false)) return true; await sleep(100) } return false }
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	const relay = spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--port', String(RELAY), '--host', '127.0.0.1'], {stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const ctxs = await Promise.all([0, 1].map(() => br.newContext({viewport: {width: 1100, height: 700}})));
		/* the host, building at a star with no port; no pirates to trouble the test */
		const A = await pilot(ctxs[0], false, 0);
		const quiet = f => f.evaluate(() => { const D = RiftDebug, g = D.game; window.V = RiftScene.v; g.npcs = g.npcs.filter(n => n.remote); D.cru.CRU.count = 0;
			window.put = (x, y, z) => { const F = D.siteFrame(); D.s.p = V.add(F.pos, V.add(V.add(V.mul(F.right, x), V.mul(F.up, y)), V.mul(F.fwd, z))); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.s.q = RiftScene.lookRotation(F.fwd, F.up); g.throttle = 0; g.cruise.on = false; g.ap = null };
			window.land = () => { const F = D.siteFrame(), pad = D.sitePad(g.clearance.pad); D.s.q = RiftScene.lookRotation(F.fwd, F.up); D.s.p = V.add(pad.pos, V.mul(pad.up, pad.open ? 0 : 30)); D.s.v = V.mul(pad.up, -4); D.s.w = [0, 0, 0]; D.siteStep() };
			window.last = n => g.msgs.slice(-(n || 1)).map(m => m.text) });
		await quiet(A.f);
		const H0 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day); const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => s.id != g.star.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 2);
			window.COL = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'station', world: Co.portWorld(star), stage: 'building', due: d + 60, beaconBy: d + 20, need: {Iron: 300, Machinery: 100}, got: {Iron: 30}, fee: 0};
			g.P.colonies = [COL]; D.useShip('caravel'); D.go(star); g.npcs = []; put(0, 5000, 0); return {site: !!g.site, pos: g.site.pos.slice(), star: star.id} });
		A.f = await wing(A, 'host'); A.f = await frame(A.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.code);
		const code = await A.f.evaluate(() => RiftDebug.game.wing.code);
		const B = await pilot(ctxs[1], false, 0);
		B.f = await wing(B, 'join', code); B.f = await frame(B.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.days);
		await pause(A.f); await pause(B.f); await quiet(B.f);
		await until(B.f, () => !!RiftDebug.game.site);
		const G1 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; if (!g.site) return {none: true, others: g.P.others}; put(0, 6000, 900); g.tgt = g.site; return {pos: g.site.pos.slice(), name: g.site.name, nav: D.instList().includes(g.site), own: g.P.colonies.length, seat: g.wing.N.id} });
		await sleep(400); const card = await B.f.evaluate(() => { const T = RiftDebug.game.hudData.target; return T && T.dock && [T.dock.line1, T.dock.line2] });
		ok('1. the guest sees the host\'s constructor where the host has it, as a target whose card says whose build it is and how far on', H0.site && G1.pos && dist(G1.pos, H0.pos) < 1 && /^Constructor · /.test(G1.name) && G1.nav && G1.own == 0 && card && /'s · 8% built/.test(card[0]) && card[1] == 'Press N for a pad', {H0, G1, card});
		/* the one mooring: the guest, in a Large ship, asks first; the host, in a Large ship too, waits for it */
		const G2 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; D.useShip('caravel'); put(-900, 3000, 0); g.msgs.length = 0; D.requestDock(); return {cl: g.clearance && Object.assign({}, g.clearance), said: last()[0]} });
		await until(A.f, seat => RiftDebug.siteAtc().pads.some(p => p.who == 'w' + seat), G1.seat);
		const H2 = await A.f.evaluate(seat => { const D = RiftDebug, g = D.game; put(900, 4000, 0); g.msgs.length = 0; D.requestDock(); return {theirs: (D.siteAtc().pads.find(p => p.who == 'w' + seat) || {}).n, cl: g.clearance && Object.assign({}, g.clearance), said: last()[0]} }, G1.seat);
		ok('2. the guest asks for a pad and has the mooring; the host\'s game holds it for them, and the host, whose ship wants it too, waits in the queue', G2.cl && G2.cl.port == 'site-deck' && G2.cl.pad == 1 && /^Constructor: clearance granted, main pad 1/.test(G2.said) && H2.theirs == 1 && H2.cl && H2.cl.queued == 1 && /every pad that takes your ship is taken/.test(H2.said), {G2, H2});
		const G3 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; g.P.cargo = {Iron: 40}; g.P.cost = {Iron: 1}; land(); const r = document.getElementById('port'); return {docked: g.docked, moored: g.moored, open: !r.hidden, sub: (r.querySelector('.pt-name span') || {}).textContent, text: (r.querySelector('#cbBuild p') || {}).textContent, give: !!r.querySelector('[data-act="cbgive"]'), iron: (r.querySelector('[data-cbgood="Iron"]') || {}).textContent, off: !!r.querySelector('[data-act="launch"]')} });
		await until(A.f, seat => RiftDebug.game.npcs.some(n => n.member == seat && n.docked), G1.seat);
		ok('3. laid alongside, the guest is moored: the build\'s screen says whose it is and how it stands, with nothing to hand over and a way to cast off', G3.docked && G3.moored && G3.open && /^Building .+'s /.test(G3.sub) && /goods are its architect's to hand over/.test(G3.text) && !G3.give && G3.off && /30 \/ 300 t/.test(G3.iron), G3);
		/* the host, in a Small ship now, takes an auxiliary pad and hands goods over: the guest's screen counts them */
		const H4 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game; RiftTraffic.release(D.siteAtc(), 'me'); g.clearance = null; D.useShip('seeker'); g.P.cargo = {Iron: 20}; g.P.cost = {Iron: 1}; put(0, 5000, 0); D.requestDock(); const pad = g.clearance && g.clearance.pad; land(); const ok = g.docked && g.moored; document.querySelector('#port [data-act="cbgive"]').click(); return {pad, ok, got: COL.got.Iron} });
		const saw = await until(B.f, () => /50 \/ 300 t/.test((document.querySelector('#port [data-cbgood="Iron"]') || {}).textContent || ''), null, 6000);
		const both = await B.f.evaluate(() => { const C = RiftDebug.siteAtc(); return {held: C.pads.filter(p => p.who).map(p => p.n + ':' + p.who), docked: RiftDebug.game.docked, cargo: RiftDebug.game.P.cargo} });
		ok('4. both are moored at once, each on a pad of their own, known in both games; what the host hands over is counted on the guest\'s screen, and the guest\'s own hold is untouched', H4.ok && H4.pad >= 2 && H4.got == 50 && saw && both.docked && both.held.length == 2 && both.held.includes('1:me') && both.held.includes(H4.pad + ':w0') && both.cargo.Iron == 40, {H4, saw, both});
		/* the guest casts off: the mooring is free in the host's game */
		await B.f.click('#port [data-act="launch"]'); const freed = await until(A.f, seat => !RiftDebug.siteAtc().pads.some(p => p.who == 'w' + seat), G1.seat, 6000);
		ok('5. the guest casts off, and the mooring is free again for the host too', freed && !(await B.f.evaluate(() => RiftDebug.game.docked)));
		/* moored again as the port is finished: cast off */
		await B.f.evaluate(() => { const D = RiftDebug; put(-900, 3000, 0); D.requestDock(); land(); D.game.msgs.length = 0 });
		const re = await B.f.evaluate(() => RiftDebug.game.moored);
		const H6 = await A.f.evaluate(() => { const g = RiftDebug.game; g.P.cargo = {Iron: 250, Machinery: 100}; g.P.cost = {Iron: 1, Machinery: 1}; const b = document.querySelector('#port [data-act="cbgive"]'), _ = b.disabled = false; b.click(); return {stage: COL.stage, got: COL.got, docked: g.docked, same: g.P.colonies[0] === COL, sig: g.wing.siteSig, said: last(3)} });
		const off = await until(B.f, () => !RiftDebug.game.docked && !RiftDebug.game.site, null, 6000), G6 = await B.f.evaluate(() => { const g = RiftDebug.game; return {moored: !!g.moored, site: !!g.site, cl: g.clearance, port: document.getElementById('port').hidden, said: g.msgs.map(m => m.text)} });
		ok('6. the port is built: the constructor is gone in both games, and the guest moored to it is cast off and told', re && off && !G6.moored && !G6.site && !G6.cl && G6.port && G6.said.some(t => /^The constructor casts you off/.test(t)), {re, H6, G6});
		ok('7. no errors', !errs.length, errs);
	} catch (e) { ok('ran to its end', false, String(e.stack || e)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
