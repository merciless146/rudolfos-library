/* Rifthelm: a wing's guests and the host's fleet carrier, in Chromium (Playwright): TWO pages, a host and a guest through the
   relay (docs/plan-rifthelm-carriers.md, Part 5, item 3: "Wing guests"). The guest sees the host's carrier where it is,
   asks its deck for a pad and docks; aboard when it moves or jumps, the guest is carried with it, on the host's clock.
     node tests/rifthelm_carrierwing_browser_t.js [PORT]   (uses PORT and PORT+1) */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 9001), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ecw-'));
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
		/* the host, with a carrier parked by its port's world, Fuel in its hold; no pirates to trouble the test */
		const A = await pilot(ctxs[0], false, 0);
		const H0 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game, Gx = RiftGalaxy; window.V = RiftScene.v; g.npcs.length = 0; D.cru.CRU.count = 0;
			g.P.carrier = {name: 'Long Winter', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: g.port ? g.port.world : null}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {}, hold: {Fuel: 400, Iron: 70}, cost: {}, fuel: 0};
			D.carrierHere();
			const near = Gx.starsNear(g.star.x, g.star.y, g.star.z, 39).filter(s => s.id != g.star.id && s.kind == 'star' && Gx.system(s).planets.length && !RiftFactions.claimAt([s.x, s.y, s.z]).contested && !RiftFactions.majors().some(m => m.star.id == s.id));
			window.TO = near.find(s => Math.hypot(s.x - g.star.x, s.y - g.star.y, s.z - g.star.z) > 8); window.HOME = g.star;
			const w0 = g.P.carrier.at.world, w1 = D.scene.bodies.find(b => b.kind == 'planet' && !b.parent && b.name != w0).name; window.W0 = w0; window.W1 = w1;
			return {cs: !!g.cs, w0, w1, to: TO && {id: TO.id, name: TO.name}, pos: g.cs && g.cs.pos.slice()} });
		A.f = await wing(A, 'host'); A.f = await frame(A.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.code);
		const code = await A.f.evaluate(() => RiftDebug.game.wing.code);
		const B = await pilot(ctxs[1], false, 0);
		B.f = await wing(B, 'join', code); B.f = await frame(B.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.days);
		await pause(A.f); await pause(B.f);
		await until(B.f, () => !!RiftDebug.game.cs);
		const hostPos = await A.f.evaluate(() => RiftDebug.game.cs.pos.slice());
		const G1 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs; window.V = RiftScene.v; g.npcs = g.npcs.filter(n => n.remote); D.cru.CRU.count = 0; if (!cs) return {cs: false};
			g.tgt = cs; D.step && 0; return {cs: true, guest: !!cs.guest, name: cs.name, owner: cs.owner, world: cs.at.world, pos: cs.pos.slice(), own: g.P.carrier || null, nav: D.navList().includes(cs), said: g.msgs.map(m => m.text).filter(t => /fleet carrier/.test(t)), kind: RiftNavPick.kindOf(cs), fc: g.wing.fc && {name: g.wing.fc.name, star: g.wing.fc.star == g.star.id}} });
		ok('1. the guest sees the host\'s carrier where it is: the same place by the same world, by its name, and is told whose it is', H0.cs && G1.cs && G1.guest && G1.name == 'Long Winter' && G1.world == H0.w0 && dist(G1.pos, hostPos) < 1 && G1.said.some(t => / fleet carrier Long Winter is here, by /.test(t)), {G1, hostPos});
		ok('2. it is a navigation target for the guest, named as the wing\'s, and nothing of it is written to the guest\'s own pilot', G1.nav && G1.kind == 'The wing\'s fleet carrier' && G1.own == null && G1.fc && G1.fc.star, G1);
		/* the guest asks its deck for a pad; the host's controller holds it for them, and gives the host another */
		const G2 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up; D.s.p = V.add(cs.pos, V.add(V.mul(up, 1500), V.mul(cs.at.fwd, -1500))); D.s.v = [0, 0, 0]; g.throttle = 0; g.cruise.on = false; g.nav = cs; g.msgs.length = 0; D.requestDock();
			return {cl: g.clearance && Object.assign({}, g.clearance), said: g.msgs.slice(-1)[0].text, seat: g.wing.N.id} });
		await until(A.f, seat => (RiftDebug.carrierAtc().pads || []).some(p => p.who == 'w' + seat), G2.seat);
		const H2 = await A.f.evaluate(seat => { const D = RiftDebug, g = D.game, cs = g.cs, C = D.carrierAtc(), theirs = C.pads.find(p => p.who == 'w' + seat); D.s.p = V.add(cs.pos, V.add(V.mul(cs.at.up, 1800), V.mul(cs.at.fwd, 1200))); D.s.v = [0, 0, 0]; g.throttle = 0; g.cruise.on = false; g.nav = cs; D.requestDock();
			const mine = g.clearance && g.clearance.pad; g.clearance = null; RiftTraffic.release(C, 'me'); return {theirs: theirs && theirs.n, mine} }, G2.seat);
		ok('3. the guest asks the deck for a pad and is given one ("clearance granted"); the host\'s own controller holds that pad for the guest, and gives the host a different one', G2.cl && G2.cl.port == 'carrier' && G2.cl.pad >= 1 && /^Long Winter: clearance granted, /.test(G2.said) && H2.theirs == G2.cl.pad && H2.mine && H2.mine != G2.cl.pad, {G2, H2});
		/* down on the pad: aboard, as a guest */
		const G3 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, pad = D.carrierPad(g.clearance.pad); D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 30)); D.s.v = V.mul(pad.up, -5); D.s.w = [0, 0, 0]; D.carrierStep(); return {docked: g.docked, aboard: g.aboard, said: g.msgs.slice(-1)[0].text} });
		await sleep(500);
		const G3s = await B.f.evaluate(() => { const r = document.getElementById('port'); return {open: !r.hidden, guest: !!r.querySelector('#crGuest'), hold: !!r.querySelector('#crHold'), bar: !!r.querySelector('.pt-bar'), svc: !!r.querySelector('#crSvc'), sub: (r.querySelector('.pt-name span') || {}).textContent, text: (r.querySelector('#crGuest') || {}).textContent, move: (r.querySelector('#crMove') || {}).textContent, launch: !!r.querySelector('[data-act="launch"]')} });
		await until(A.f, seat => RiftDebug.game.npcs.some(n => n.member == seat && n.docked), G2.seat);
		const H3 = await A.f.evaluate(seat => { const n = RiftDebug.game.npcs.find(x => x.member == seat); return {docked: !!(n && n.docked), pad: n && n.pad} }, G2.seat);
		ok('4. set down on it, the guest is aboard: a guest\'s screen (whose carrier it is, its orders, the way out), with no hold, no services and no screens of the owner\'s', G3.docked && G3.aboard && /Aboard Long Winter\.$/.test(G3.said) && G3s.open && G3s.guest && !G3s.hold && !G3s.bar && !G3s.svc && /'s fleet carrier · parked by /.test(G3s.sub) && /Its hold and its services are its owner's/.test(G3s.text) && G3s.move == 'No orders.' && G3s.launch, {G3, G3s});
		ok('5. the host sees the guest docked, on the carrier\'s pad', H3.docked && H3.pad && H3.pad[0] == 'carrier' && H3.pad[1] == G2.cl.pad, H3);
		/* the host orders a move within the system: the guest's screen shows it; at its hour the guest is carried, the host (flying) is not */
		const H4 = await A.f.evaluate(() => { const g = RiftDebug.game, r = RiftCarriers.orderShift(g.P, g.star.id, {name: W1, kind: 'planet'}, g.day); return {ok: r.ok, at: r.at} });
		const saw = await until(B.f, w1 => new RegExp('Under orders: it moves to ' + w1.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ', in this system, at day ').test((document.getElementById('crMove') || {}).textContent || ''), H0.w1);
		ok('6. the host orders a move within the system, and the guest\'s screen aboard shows where it is bound and when', H4.ok && saw, await B.f.evaluate(() => (document.getElementById('crMove') || {}).textContent));
		await B.f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); await A.f.evaluate(() => { const g = RiftDebug.game; g.msgs.length = 0; g.P.carrier.move.at = g.day - 0.0001 });
		const moved = await until(B.f, w1 => RiftDebug.game.cs && RiftDebug.game.cs.at.world == w1, H0.w1);
		const [H5, G5] = [await A.f.evaluate(() => { const g = RiftDebug.game; return {world: g.P.carrier.at.world, cs: g.cs && g.cs.pos.slice(), docked: g.docked, said: g.msgs.map(m => m.text).filter(t => /Long Winter/.test(t)), day: g.day} }),
			await B.f.evaluate(() => { const D = RiftDebug, g = D.game, r = document.getElementById('port'); return {world: g.cs && g.cs.at.world, cs: g.cs && g.cs.pos.slice(), docked: g.docked, aboard: g.aboard, near: g.cs && V.len(V.sub(D.s.p, g.cs.pos)), said: g.msgs.map(m => m.text).filter(t => /Long Winter/.test(t)), open: !r.hidden, sub: (r.querySelector('.pt-name span') || {}).textContent, move: (r.querySelector('#crMove') || {}).textContent, day: g.day, pad: g.cs && g.cs.pad} })];
		ok('7. at its hour it is by the other world in both games, in the same place; the guest aboard went with it, still docked on its pad, its screen saying where it is now; the host, flying beside it, was left', moved && H5.world == H0.w1 && G5.world == H0.w1 && dist(H5.cs, G5.cs) < 1 && G5.docked && G5.aboard && G5.near < 1000 && !!G5.pad && G5.said.includes('Long Winter has moved to ' + H0.w1 + ', and you with it.') && G5.open && G5.sub.endsWith('parked by ' + H0.w1) && G5.move == 'No orders.' && !H5.docked && H5.said.some(t => /^Long Winter has moved to /.test(t)), {H5, G5});
		/* the host orders a jump, and stays behind: the guest aboard is carried to the other system, on the host's clock */
		const H6 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; c.ready = 0; g.msgs.length = 0; D.carrierOrder(TO); const ok = !!c.move, said = g.msgs.slice(-1)[0].text; return {ok, said} });
		const sawJ = await until(B.f, nm => ((document.getElementById('crMove') || {}).textContent || '').startsWith('Under orders: it jumps to ' + nm + ' at day '), H0.to.name);
		const d0 = await B.f.evaluate(() => RiftDebug.game.day);
		await B.f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); await A.f.evaluate(() => { const g = RiftDebug.game; g.msgs.length = 0; g.P.carrier.move.at = g.day - 0.0001 });
		const jumped = await until(B.f, id => RiftDebug.game.star.id == id && !!RiftDebug.game.cs, H0.to.id, 15000);
		await sleep(1500);
		const [H7, G7] = [await A.f.evaluate(() => { const g = RiftDebug.game; return {star: g.star.id == HOME.id, cs: !!g.cs, at: g.P.carrier.at.star, said: g.msgs.map(m => m.text).filter(t => /Long Winter/.test(t)), day: g.day} }),
			await B.f.evaluate(() => { const D = RiftDebug, g = D.game, r = document.getElementById('port'); return {star: g.star.id, name: g.star.name, cs: !!g.cs, world: g.cs && g.cs.at.world, docked: g.docked, aboard: g.aboard, near: g.cs && V.len(V.sub(D.s.p, g.cs.pos)), said: g.msgs.map(m => m.text).filter(t => /Long Winter/.test(t)), open: !r.hidden, guest: !!r.querySelector('#crGuest'), day: g.day, own: g.P.carrier || null, away: g.wing.star != g.star.id} })];
		ok('8. the host orders a jump and the guest\'s screen shows it; at its hour the guest aboard is carried to the other system, still docked aboard, and told; the host, left behind, is told it went without them', H6.ok && sawJ && jumped && G7.star == H0.to.id && G7.cs && G7.docked && G7.aboard && G7.near < 1000 && G7.open && G7.guest && G7.said.some(t => t.startsWith('Long Winter has jumped to ' + G7.name + ', and you with it')) && H7.star && !H7.cs && H7.at == H0.to.id && H7.said.some(t => /has jumped to .+, without you\./.test(t)), {H6, H7, G7});
		ok('9. the wing\'s clock is the host\'s: being carried added no time of the guest\'s own (the two games\' days agree, and the guest\'s moved on only as the host\'s did)', Math.abs(G7.day - H7.day) < 0.02 && G7.day - d0 < 0.05 && G7.own == null, {host: H7.day, guest: G7.day, d0});
		/* the guest launches there, and comes back aboard; the host comes too, docks on its own carrier, and both are carried home */
		await B.f.click('#port [data-act="launch"]'); await sleep(500);
		const G8 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; return {docked: g.docked, d: V.len(V.sub(D.s.p, g.cs.pos)), said: g.msgs.slice(-1)[0].text, star: g.star.id} });
		ok('10. the guest launches from it there', !G8.docked && G8.d < 1000 && /Launched from Long Winter/.test(G8.said) && G8.star == H0.to.id, G8);
		const down = f => f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up; g.npcs = g.npcs.filter(n => n.remote); g.clearance = null; g.ap = null; D.s.p = V.add(cs.pos, V.add(V.mul(up, 1500), V.mul(cs.at.fwd, -1500))); D.s.v = [0, 0, 0]; g.throttle = 0; g.cruise.on = false; g.nav = cs; D.requestDock(); if (!g.clearance || !g.clearance.pad) return {why: g.msgs.slice(-1)[0].text};
			const pad = D.carrierPad(g.clearance.pad); D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 30)); D.s.v = V.mul(pad.up, -5); D.s.w = [0, 0, 0]; D.carrierStep(); return {docked: g.docked, aboard: g.aboard, pad: pad.n} });
		await A.f.evaluate(() => { const D = RiftDebug, g = D.game; D.go(TO); g.npcs.length = 0; g.cruise.on = false; g.throttle = 0 });
		await until(A.f, () => !!RiftDebug.game.cs); await until(B.f, () => RiftDebug.game.wing.star == RiftDebug.game.star.id);
		const G9 = await down(B.f); await until(A.f, seat => (RiftDebug.carrierAtc().pads || []).some(p => p.who == 'w' + seat), G2.seat); const H9 = await down(A.f); await sleep(600);
		const H9s = await A.f.evaluate(() => { const r = document.getElementById('port'); return {hold: !!r.querySelector('#crHold'), guest: !!r.querySelector('#crGuest')} });
		ok('11. in the other system both come aboard, each on a pad of their own: the host on its owner\'s screen, the guest on a guest\'s', G9.docked && G9.aboard && H9.docked && H9.aboard && G9.pad != H9.pad && H9s.hold && !H9s.guest, {G9, H9, H9s});
		await B.f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); await A.f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; c.ready = 0; g.msgs.length = 0; D.carrierOrder(HOME); if (c.move) c.move.at = g.day - 0.0001 });
		const home = await until(B.f, id => RiftDebug.game.star.id == id && !!RiftDebug.game.cs, await A.f.evaluate(() => HOME.id), 15000);
		await sleep(1500);
		const [H10, G10] = [await A.f.evaluate(() => { const D = RiftDebug, g = D.game; return {star: g.star.id == HOME.id, cs: g.cs && g.cs.pos.slice(), docked: g.docked, aboard: g.aboard, said: g.msgs.map(m => m.text).filter(t => /Long Winter|wing/i.test(t)), day: g.day} }),
			await B.f.evaluate(() => { const D = RiftDebug, g = D.game; return {cs: g.cs && g.cs.pos.slice(), docked: g.docked, aboard: g.aboard, said: g.msgs.map(m => m.text), day: g.day, with: g.wing.star == g.star.id} })];
		ok('12. the host aboard its own carrier goes with it too, and the guest aboard with them: both in the system it jumped to, both still docked, the carrier in the same place in both games, and the guest is not told to rejoin a wing it never left', home && H10.star && H10.docked && H10.aboard && G10.docked && G10.aboard && G10.with && H10.cs && G10.cs && dist(H10.cs, G10.cs) < 1 && H10.said.some(t => /has jumped to .+, and you with it/.test(t)) && G10.said.some(t => /has jumped to .+, and you with it/.test(t)) && !G10.said.some(t => /Rejoin the wing/.test(t)) && Math.abs(H10.day - G10.day) < 0.02, {H10, G10});
		/* (Part 8: the Lorentzian Drive) the host orders a crossing, both aboard: the guest's screen says so, and at its hour both are in the Rift, with no phaser in either ship */
		await B.f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); const X0 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier; c.ready = 0; c.services.lorentz = 1; c.hold.Fuel = 700; g.msgs.length = 0; const r = RiftCarriers.orderCross(g.P, g.day); return {ok: r.ok, why: r.why, to: r.star && r.star.id, name: r.star && r.star.name, phaser: !!D.ship.phaser} });
		const sawX = await until(B.f, nm => ((document.getElementById('crMove') || {}).textContent || '').startsWith('Under orders: it crosses into the Rift, to ' + nm + ' at day '), X0.name);
		await A.f.evaluate(() => { const g = RiftDebug.game; g.P.carrier.move.at = g.day - 0.0001 });
		const crossed = await until(B.f, id => RiftDebug.game.star.id == id && !!RiftDebug.game.cs, X0.to, 15000); await sleep(1500);
		const [XH, XG] = await Promise.all([A.f, B.f].map(f => f.evaluate(() => { const D = RiftDebug, g = D.game; return {star: g.star.id, realm: RiftGalaxy.realm(), cs: g.cs && g.cs.pos.slice(), docked: g.docked, aboard: g.aboard, phaser: !!D.ship.phaser, said: g.msgs.map(m => m.text), rift: g.P.rift, day: g.day} })));
		ok('12x. the host\'s carrier crosses into the Rift by its Lorentzian Drive: the guest\'s screen shows the order; at its hour the host and the guest aboard are both there, still docked, with no phaser in either ship, the carrier in the same place in both games; both are told', X0.ok && /^R:/.test(X0.to) && sawX && crossed && [XH, XG].every(x => x.star == X0.to && x.realm == 'rift' && x.docked && x.aboard && !x.phaser && x.rift && x.rift.crossings == 1 && x.said.some(t => /has crossed into the Rift, to .+, and you with it/.test(t))) && dist(XH.cs, XG.cs) < 1 && !XG.said.some(t => /Rejoin the wing/.test(t)) && Math.abs(XH.day - XG.day) < 0.02, {X0, sawX, XH, XG});
		/* the host's carrier is no more (sold: here its record is taken away for a moment): the guest aboard is put off, flying free; it is back, and the guest sees it again and comes aboard */
		await B.f.evaluate(() => { RiftDebug.game.msgs.length = 0 }); await A.f.evaluate(() => { const g = RiftDebug.game; window.KEPT = g.P.carrier; g.P.carrier = null });
		const off = await until(B.f, () => !RiftDebug.game.docked && !RiftDebug.game.cs);
		const G12 = await B.f.evaluate(() => { const g = RiftDebug.game; return {docked: g.docked, aboard: g.aboard, cs: !!g.cs, port: document.getElementById('port').hidden, said: g.msgs.map(m => m.text), cl: g.clearance} });
		await A.f.evaluate(() => { RiftDebug.game.P.carrier = KEPT }); const back = await until(B.f, () => !!RiftDebug.game.cs); const G12b = await down(B.f); await sleep(400);
		ok('12a. the carrier sold while a guest is aboard: the guest is put off where they were, flying free, and told; when the host has a carrier there again the guest sees it and can come aboard', off && !G12.docked && !G12.aboard && !G12.cs && G12.port && G12.cl == null && G12.said.includes('Long Winter is no longer here: you are flying free.') && back && G12b.docked && G12b.aboard, {G12, G12b});
		/* the guest leaves the wing while aboard */
		await B.f.evaluate(() => RiftDebug.game.wing.N.leave()); await sleep(1500);
		const G11 = await B.f.evaluate(() => { const g = RiftDebug.game; return {docked: g.docked, aboard: g.aboard, cs: !!g.cs, port: document.getElementById('port').hidden, said: g.msgs.map(m => m.text), own: g.P.carrier || null, end: !!(g.wing && g.wing.end)} });
		ok('13. leaving the wing while aboard, the guest is put off where they were, flying free; the host\'s carrier is gone from their game, and nothing of it is in their pilot', G11.end && !G11.docked && !G11.aboard && !G11.cs && G11.port && G11.said.includes('The wing is over: you are flying free.') && G11.own == null, G11);
		const H11 = await A.f.evaluate(() => { const g = RiftDebug.game; return {docked: g.docked, aboard: g.aboard, cs: !!g.cs, name: g.P.carrier.name} });
		ok('14. the host is as it was: aboard its own carrier', H11.docked && H11.aboard && H11.cs && H11.name == 'Long Winter', H11);
		ok('15. no errors on either page', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
