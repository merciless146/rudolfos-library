/* Rifthelm: who may dock on the host's fleet carrier, and what a guest may use aboard, in Chromium (Playwright): TWO pages, a host
   and a guest through the relay (docs/plan-rifthelm-carriers.md, Part 5, item 3's rest). The owner's list (wing only, friends,
   everyone) decides who is given a pad; aboard, a guest refuels and rearms from the owner's hold, repairs at their own cost and
   sells their own data, and never touches the hold, the market or the hangar.
     node tests/rifthelm_carrierguest_browser_t.js [PORT]   (uses PORT and PORT+1) */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 9001), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ecg-'));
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
		const ctxs = await Promise.all([0, 1].map(() => br.newContext({viewport: {width: 1100, height: 760}})));
		/* the host, with a carrier by its port's world: refuel, repair and cartographics fitted, Fuel and Munitions in its hold */
		const A = await pilot(ctxs[0], false, 0);
		await A.f.evaluate(() => { const D = RiftDebug, g = D.game; window.V = RiftScene.v; g.npcs.length = 0; D.cru.CRU.count = 0;
			g.P.carrier = {name: 'Long Winter', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: g.port ? g.port.world : null}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {refuel: 1, repair: 1, carto: 1}, hold: {Fuel: 400, Munitions: 20, Iron: 70}, cost: {}, fuel: 0};
			D.carrierHere() });
		A.f = await wing(A, 'host'); A.f = await frame(A.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.code);
		const code = await A.f.evaluate(() => RiftDebug.game.wing.code);
		const B = await pilot(ctxs[1], false, 0);
		B.f = await wing(B, 'join', code); B.f = await frame(B.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.days);
		await pause(A.f); await pause(B.f);
		await until(B.f, () => !!RiftDebug.game.cs && !!RiftDebug.game.wing.fc && !!RiftDebug.game.wing.fc.dock);
		const seat = await B.f.evaluate(() => RiftDebug.game.wing.N.id), gname = await A.f.evaluate(s0 => RiftDebug.game.wing.names.get(s0), seat);
		const G1 = await B.f.evaluate(() => { const g = RiftDebug.game, fc = g.wing.fc; window.V = RiftScene.v; g.npcs = g.npcs.filter(n => n.remote); RiftDebug.cru.CRU.count = 0; return {dock: fc.dock, svc: fc.svc, stores: fc.stores, seat: g.wing.N.id, raw: JSON.stringify(fc)} });
		ok('1. the host tells the guest that its seat may dock, which services are open to a guest, and that the stores are; nothing of the hold travels', G1.dock.includes(G1.seat) && G1.svc.join() == 'refuel,repair,carto' && G1.stores === true && !/Iron|Munitions|400/.test(G1.raw), G1);
		/* the host comes aboard its own carrier: its screen has the list of who may dock, with the guest offered for it */
		const down = f => f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up; g.npcs = g.npcs.filter(n => n.remote); g.clearance = null; g.ap = null; D.s.p = V.add(cs.pos, V.add(V.mul(up, 1500), V.mul(cs.at.fwd, -1500))); D.s.v = [0, 0, 0]; g.throttle = 0; g.cruise.on = false; g.nav = cs; g.msgs.length = 0; D.requestDock(); if (!g.clearance || !g.clearance.pad) return {why: g.msgs.slice(-1)[0].text};
			const pad = D.carrierPad(g.clearance.pad); D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 30)); D.s.v = V.mul(pad.up, -5); D.s.w = [0, 0, 0]; D.carrierStep(); return {docked: g.docked, aboard: g.aboard, pad: pad.n} });
		const H1 = await down(A.f); await sleep(400);
		const H1s = await A.f.evaluate(() => { const r = document.getElementById('port'), d = r.querySelector('#crDock'); return {card: !!d, on: d && [...d.querySelectorAll('[data-act="crallow"]')].map(b => b.dataset.who + ':' + b.getAttribute('aria-pressed')).join(), allow: (r.querySelector('#crAllow') || {}).textContent, add: d && [...d.querySelectorAll('[data-act="crfriend"]')].map(b => b.dataset.n), stores: (r.querySelector('#crStores') || {}).textContent, wide: document.documentElement.scrollWidth <= innerWidth} });
		ok('2. aboard, the owner\'s screen has "Who may dock": wing only (as it was), friends, everyone; the pilot flying with them is offered for the friends list; the stores are open to guests', H1.docked && H1s.card && H1s.on == 'wing:true,friends:false,everyone:false' && /Every pilot flying in your wing may dock/.test(H1s.allow) && H1s.add.length == 1 && H1s.add[0] == gname && /Guests aboard may refuel and rearm/.test(H1s.stores) && H1s.wide, {H1, H1s, gname});
		/* (2026-12-31: how check 3 went red on GitHub now and then) one joins, is told alone, and the owner closes the deck within the same second: what the
		   wing was last told, before they joined, is then the same as what is so now, and they were never told of it. Here the same three, one after the other */
		await A.f.evaluate(s0 => { const D = RiftDebug, c = D.game.P.carrier; c.allow = 'friends'; D.wingCarrierTell(); c.allow = 'wing'; D.wingCarrierTell(s0); c.allow = 'friends' }, seat);
		/* (closed, and still closed twenty looks later: the first word sent, before they "joined", closes it for a moment too) */
		const shut = await until(B.f, s0 => !RiftDebug.game.wing.fc.dock.includes(s0), seat, 30000) && await until(B.f, s0 => (window.shut0 = (window.shut0 || 0) + 1) > 20 && !RiftDebug.game.wing.fc.dock.includes(s0), seat, 30000);
		await A.f.evaluate(() => { RiftDebug.game.P.carrier.allow = 'wing' });
		const open2 = await until(B.f, s0 => RiftDebug.game.wing.fc.dock.includes(s0), seat, 30000);
		ok('2a. the owner closes the deck in the very second a guest was told it is open to them: the guest is told of that too, and of its being opened again', shut && open2, {shut, open2, told: await A.f.evaluate(() => RiftDebug.game.wing.fcSig)});
		/* friends only, the guest not on the list: no pad */
		await A.f.click('#crDock [data-act="crallow"][data-who="friends"]');
		/* (red now and then on GitHub from 2026-12-29: 2a's fault in the game. The wing is told once a second of the host's own time, and a busy machine's
		   can take several of ours, so it is waited for longer; `why` says what the host told, should it be red again) */
		const host = () => A.f.evaluate(() => { const g = RiftDebug.game; return {t: g.t, mAcc: g.wing.mAcc, told: g.wing.fcSig, paused: RG.paused, net: g.wing.N.state} }), ho0 = await host(), heard = await until(B.f, s0 => !RiftDebug.game.wing.fc.dock.includes(s0), seat, 30000), why = heard ? null : [ho0, await host()];
		const G3 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs; D.s.p = V.add(cs.pos, V.add(V.mul(cs.at.up, 1500), V.mul(cs.at.fwd, -1500))); D.s.v = [0, 0, 0]; g.throttle = 0; g.cruise.on = false; g.nav = cs; g.clearance = null; g.msgs.length = 0; D.requestDock(); return {cl: g.clearance, said: g.msgs.slice(-1)[0].text} });
		const H3 = await A.f.evaluate(() => ({allow: RiftDebug.game.P.carrier.allow, text: document.getElementById('crAllow').textContent, said: RiftDebug.game.msgs.slice(-1)[0].text}));
		ok('3. the owner opens it to friends only: the guest, not on the list, asks for a pad and is given none, and told why', H3.allow == 'friends' && /Only the pilots on your list may dock/.test(H3.text) && G3.cl == null && /^Long Winter: its deck is not open to you\. .+ decides who may dock\.$/.test(G3.said), {why, G3, H3});
		/* named a friend: a pad, and aboard */
		await A.f.click('#crDock [data-act="crfriend"]');
		await until(B.f, s0 => RiftDebug.game.wing.fc.dock.includes(s0), seat, 30000);
		const H4 = await A.f.evaluate(() => ({friends: RiftDebug.game.P.carrier.friends, list: [...document.querySelectorAll('#crDock [data-act="crunfriend"]')].map(b => b.dataset.n), add: document.querySelectorAll('#crDock [data-act="crfriend"]').length}));
		const G4 = await down(B.f); await sleep(500);
		const G4s = await B.f.evaluate(() => { const r = document.getElementById('port'), b = k => { const x = r.querySelector('[data-act="' + k + '"]'); return x ? {off: x.disabled, text: x.textContent} : null }; return {guest: !!r.querySelector('#crGuest'), hold: !!r.querySelector('#crHold'), dock: !!r.querySelector('#crDock'), load: r.querySelectorAll('[data-act^="crload"], [data-act="crunload"], [data-act="crorder"]').length, refuel: b('gsrefuel'), repair: b('gsrepair'), rearm: b('gsrearm'), bar: [...r.querySelectorAll('.pt-bar [data-cscr]')].map(x => x.dataset.cscr).join(), open: (r.querySelector('#crOpen') || {}).textContent, text: (r.querySelector('#crGuest') || {}).textContent} });
		ok('4. named on the list (one press on the owner\'s screen), the guest is given a pad and comes aboard', H4.friends && H4.friends.length == 1 && H4.friends[0] == gname && H4.list[0] == gname && H4.add == 0 && G4.docked && G4.aboard, {H4, G4});
		ok('5. the guest\'s screen aboard has the services open to a guest (Refuel, Repair, Rearm, and Cartographics as a screen), says which, and has nothing of the hold, the market or the list', G4s.guest && !G4s.hold && !G4s.dock && G4s.load == 0 && G4s.refuel && G4s.repair && G4s.rearm && G4s.bar == 'deck,carto' && /Open to you aboard: Refuel \(from its hold, no charge\); Repair \(you pay, in SU\); Rearm \(from its hold, no charge\); Cartographics \(your own data\)\./.test(G4s.open) && /Its hold, its market, its hangar and its refinery are its owner's/.test(G4s.text), G4s);
		/* refuel: the tanks three cells short */
		const cells = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; g.fuelU = Math.max(0, (D.ship.cells || 1) - 3); g.msgs.length = 0; RiftPort.refresh(); return {cells: D.ship.cells || 1, fuelU: g.fuelU, btn: document.querySelector('[data-act="gsrefuel"]').textContent, off: document.querySelector('[data-act="gsrefuel"]').disabled} });
		await A.f.evaluate(() => { RiftDebug.game.msgs.length = 0 });
		await B.f.click('[data-act="gsrefuel"]');
		const fuelled = await until(B.f, c0 => RiftDebug.game.fuelU >= c0 - 0.01, cells.cells);
		const [G6, H6] = [await B.f.evaluate(() => { const g = RiftDebug.game, b = document.querySelector('[data-act="gsrefuel"]'); return {fuelU: g.fuelU, said: g.msgs.map(m => m.text), btn: b.textContent, off: b.disabled, own: g.P.carrier || null} }), await A.f.evaluate(() => { const g = RiftDebug.game; return {fuel: g.P.carrier.hold.Fuel, said: g.msgs.map(m => m.text), hold: (document.querySelector('#crHold') || {}).textContent || ''} })];
		ok('6. Refuel: the guest\'s tanks are filled from the owner\'s hold (three cells, three tonnes), the guest is told, the owner is told who took it, and the owner\'s screen shows what is left', !cells.off && /From the carrier's hold/.test(cells.btn) && fuelled && G6.said.includes('Refuelled from Long Winter\'s hold: 3 t of Fuel.') && /Tanks full/.test(G6.btn) && G6.off && H6.fuel == 397 && H6.said.some(t => / refuelled from Long Winter's hold: 3 t of Fuel\.$/.test(t)) && /397 t/.test(H6.hold) && G6.own == null, {cells, G6, H6});
		/* rearm: two tonnes asked for */
		await B.f.evaluate(() => { RiftDebug.game.msgs.length = 0; return RiftDebug.wingCarrierAsk('arm', 2) });
		const armed = await until(A.f, () => RiftDebug.game.P.carrier.hold.Munitions == 18);
		await until(B.f, () => RiftDebug.game.msgs.some(m => /^Rearmed from/.test(m.text)));
		const G7 = await B.f.evaluate(() => RiftDebug.game.msgs.map(m => m.text));
		const big = await B.f.evaluate(() => { RiftDebug.game.msgs.length = 0; return RiftDebug.wingCarrierAsk('arm', 500) }); await until(B.f, () => RiftDebug.game.msgs.length > 0);
		const G7b = await B.f.evaluate(() => RiftDebug.game.msgs.map(m => m.text)), H7 = await A.f.evaluate(() => RiftDebug.game.P.carrier.hold.Munitions);
		ok('7. Rearm: the Munitions come out of the owner\'s hold in whole tonnes and the guest is told; more than it holds is refused whole, and nothing is taken', armed && G7.includes('Rearmed from Long Winter\'s hold: 2 t of Munitions.') && big && G7b.includes('Long Winter has too little Munitions aboard to fill your magazines.') && H7 == 18, {G7, G7b, H7});
		/* repair: the guest pays */
		const G8a = await B.f.evaluate(() => { const g = RiftDebug.game; g.P.combat = Object.assign(g.P.combat || {}, {hull: 0.5}); g.msgs.length = 0; RiftPort.refresh(); const b = document.querySelector('[data-act="gsrepair"]'); return {btn: b.textContent, off: b.disabled, money: Object.values(g.P.wallet).reduce((a, b) => a + b, 0)} });
		await B.f.click('[data-act="gsrepair"]'); await sleep(300);
		const [G8, H8] = [await B.f.evaluate(() => { const g = RiftDebug.game, b = document.querySelector('[data-act="gsrepair"]'); return {hull: g.P.combat.hull, money: Object.values(g.P.wallet).reduce((a, b) => a + b, 0), said: g.msgs.map(m => m.text), btn: b.textContent, off: b.disabled} }), await A.f.evaluate(() => Object.values(RiftDebug.game.P.wallet).reduce((a, b) => a + b, 0))];
		ok('8. Repair: the hull is mended aboard and the guest pays for it out of their own money, as at a port no power holds', !G8a.off && /SU .* hull 50%/.test(G8a.btn) && G8.hull == 1 && G8.money < G8a.money && G8.said.some(t => /^Repaired aboard Long Winter: /.test(t)) && G8.off && /Hull and modules whole/.test(G8.btn), {G8a, G8});
		/* cartographics: the guest's own data */
		await B.f.evaluate(() => { const g = RiftDebug.game, far = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 30).find(x => x.id != g.star.id && x.kind == 'star' && !RiftExplore.isCharted(g.P, x)); if (far) RiftExplore.chartSystem(g.P, far, g.day) });   /* (a chart of the guest's own to sell) */
		await B.f.click('.pt-bar [data-cscr="carto"]'); await sleep(300);
		const G9 = await B.f.evaluate(() => { const r = document.getElementById('port'), g = RiftDebug.game; return {h1: (r.querySelector('.pt-h h1') || {}).textContent, sell: !!r.querySelector('[data-act="selldata"]'), svc: !!r.querySelector('#crSvc'), items: RiftExplore.unsold(g.P).length, money: Object.values(g.P.wallet).reduce((a, b) => a + b, 0), off: r.querySelector('[data-act="selldata"]').disabled} });
		if (G9.items && !G9.off) { await B.f.click('[data-act="selldata"]'); await sleep(300) }
		const G9b = await B.f.evaluate(() => { const g = RiftDebug.game; return {items: RiftExplore.unsold(g.P).length, money: Object.values(g.P.wallet).reduce((a, b) => a + b, 0)} });
		await B.f.click('.pt-bar [data-cscr="deck"]'); await sleep(200);
		const G9c = await B.f.evaluate(() => !!document.querySelector('#crGuest'));
		ok('9. Cartographics is a screen of its own for the guest: their own charts and surveys are sold aboard (' + G9.items + ' here), and Deck leads back', /Cartographics/.test(G9.h1) && G9.sell && G9.svc && G9.items > 0 && !G9.off && G9b.items == 0 && G9b.money > G9.money && G9c, {G9, G9b});
		/* the stores kept for the owner */
		await A.f.click('#crDock [data-act="crstores"]');
		await until(B.f, () => RiftDebug.game.wing.fc.stores === false);
		const G10 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; g.fuelU = Math.max(0, (D.ship.cells || 1) - 2); RiftPort.refresh(); const r = document.getElementById('port'), b = k => { const x = r.querySelector('[data-act="' + k + '"]'); return {off: x.disabled, text: x.textContent} }; g.msgs.length = 0; return {refuel: b('gsrefuel'), repair: !!r.querySelector('[data-act="gsrepair"]'), open: r.querySelector('#crOpen').textContent, asked: D.wingCarrierAsk('fuel', 2)} });
		await until(B.f, () => RiftDebug.game.msgs.length > 0);
		const [G10b, H10] = [await B.f.evaluate(() => RiftDebug.game.msgs.map(m => m.text)), await A.f.evaluate(() => ({fuel: RiftDebug.game.P.carrier.hold.Fuel, text: document.getElementById('crStores').textContent}))];
		ok('10. the owner keeps the stores: the guest\'s Refuel is closed and says so, a question put anyway is refused in the owner\'s game, the hold is untouched, and Repair stays', /Its Fuel and Munitions are kept for you/.test(H10.text) && G10.refuel.off && /Kept for its owner/.test(G10.refuel.text) && G10.repair && /Refuel \(not now: its Fuel is kept for its owner\)/.test(G10.open) && G10.asked && G10b.includes('Long Winter\'s Fuel and Munitions are kept for its owner.') && H10.fuel == 397, {G10, G10b, H10});
		/* taken off the list while aboard: the guest stays, but the hold answers no more */
		await A.f.click('#crDock [data-act="crstores"]'); await A.f.click('#crDock [data-act="crunfriend"]');
		await until(B.f, s0 => RiftDebug.game.wing.fc.stores === true && !RiftDebug.game.wing.fc.dock.includes(s0), seat);
		await sleep(5300);   /* (the last question's five seconds) */
		const G11 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; g.msgs.length = 0; return {docked: g.docked, aboard: g.aboard, asked: D.wingCarrierAsk('fuel', 2)} });
		await until(B.f, () => RiftDebug.game.msgs.length > 0);
		const [G11b, H11] = [await B.f.evaluate(() => RiftDebug.game.msgs.map(m => m.text)), await A.f.evaluate(() => ({fuel: RiftDebug.game.P.carrier.hold.Fuel, friends: RiftDebug.game.P.carrier.friends || null}))];
		ok('11. taken off the list while aboard, the guest is not thrown off, but the hold gives them nothing more', H11.friends == null && G11.docked && G11.aboard && G11.asked && G11b.includes('Long Winter: its owner has not opened that to you.') && H11.fuel == 397, {G11, G11b, H11});
		/* everyone: open again; the save keeps the owner's choices */
		await A.f.click('#crDock [data-act="crallow"][data-who="everyone"]');
		const open = await until(B.f, s0 => RiftDebug.game.wing.fc.dock.includes(s0), seat, 30000);
		const H12 = await A.f.evaluate(() => { const c = RiftCarriers.clean(JSON.parse(JSON.stringify(RiftDebug.game.P.carrier))); return {allow: c.allow, text: document.getElementById('crAllow').textContent} });
		ok('12. opened to everyone, the guest may dock again; the choice is in the carrier\'s record as the save keeps it', open && H12.allow == 'everyone' && /Any pilot who can reach it may dock/.test(H12.text), H12);
		ok('13. no errors on either page', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
