/* Rifthelm: the fleet carrier's mark on the star map, and the host's carrier on a wing guest's star map and orrery, in Chromium
   (Playwright): TWO pages, a host and a guest through the relay (docs/plan-rifthelm-carriers.md, Part 4's "the map shows where
   it is", and Part 5, item 3's "the host's carrier on a guest's orrery and star map").
     node tests/rifthelm_carriermark_browser_t.js [PORT]   (uses PORT and PORT+1; pictures in $SHOTS if set) */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 9011), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ecm-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 1200) : '')) } };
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
async function pilot(ctx) {
	const pg = await open(ctx, Q);
	let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]'));
	await f.click('#ovBody button[data-i="0"]');
	f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
	f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
	f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
	return {pg, f};
}
const pause = f => f.evaluate(() => send({op: 'pause'})).catch(() => null);
async function wing(x, how, code) {
	await x.pg.evaluate(() => { const fr = document.getElementById('f'); fr.contentWindow.postMessage({rudolfGame: 1, op: 'pause'}, '*') }); await sleep(300);
	let f = await frame(x.pg, () => !!document.getElementById('ovBtns'));
	await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == 'Wing').click()); await sleep(250);
	await f.click('#ovBody input[name=wingHow][value=' + how + ']');
	if (code) await f.fill('#wingCodeIn', code);
	await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == 'Start').click());
	return f;
}
async function until(f, test, arg, ms) { for (let i = 0; i < (ms || 8000) / 100; i++) { if (await f.evaluate(test, arg).catch(() => false)) return true; await sleep(100) } return false }
/* everything the map writes in one frame, with the map as it stands (the words are drawn on a canvas) */
const SPY = `window.drawn = () => { const D = RiftDebug, out = [], P0 = CanvasRenderingContext2D.prototype, f0 = P0.fillText; P0.fillText = function (t) { out.push(String(t)); return f0.apply(this, arguments) }; try { D.step(1) } finally { P0.fillText = f0; D.game.frozen = false } return out }; window.tick = n => { RiftDebug.step(n || 1); RiftDebug.game.frozen = false }`;
/* (RiftDebug.step stops the game's own clock: a wing needs it running, so each step here lets it go again) */
const shot = async (pg, name) => { if (process.env.SHOTS) await pg.screenshot({path: path.join(process.env.SHOTS, name + '.png')}) };
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	const relay = spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--port', String(RELAY), '--host', '127.0.0.1'], {stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const ctxs = await Promise.all([0, 1].map(() => br.newContext({viewport: {width: 1100, height: 760}})));
		/* ---- the pilot's own carrier on their own star map ---- */
		const A = await pilot(ctxs[0]);
		await A.f.evaluate(SPY);
		await A.f.evaluate(() => { RiftDebug.openMap() }); await until(A.f, () => RiftDebug.map.ready);
		const H0 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game, Gx = RiftGalaxy; g.npcs.length = 0; D.cru.CRU.count = 0;
			tick(2); const none = D.map.carrierAt;
			g.P.carrier = {name: 'Long Winter', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: g.port ? g.port.world : null}, bought: Math.floor(g.day), paid: {amount: 1, code: 'SU'}, services: {}, hold: {Fuel: 400}, cost: {}, fuel: 0};
			D.carrierHere(); D.closeMap(); tick(1);
			const near = Gx.starsNear(g.star.x, g.star.y, g.star.z, 39).filter(s => s.id != g.star.id && s.kind == 'star' && Gx.system(s).planets.length && !RiftFactions.claimAt([s.x, s.y, s.z]).contested && !RiftFactions.majors().some(m => m.star.id == s.id));
			window.TO = near.find(s => Math.hypot(s.x - g.star.x, s.y - g.star.y, s.z - g.star.z) > 8); window.HOME = g.star;
			const w0 = g.P.carrier.at.world, w1 = D.scene.bodies.find(b => b.kind == 'planet' && !b.parent && b.name != w0).name; window.W0 = w0; window.W1 = w1;
			D.openMap(); D.map.D = 60; D.map.focus = [g.star.x, g.star.y, g.star.z]; const words = drawn(), at = D.map.carrierAt && Object.assign({}, D.map.carrierAt);
			const hit = at && (D.map.hits || []).find(h => h.kind == 'star' && Math.hypot(h.x - at.x, h.y - at.y) < 1);
			return {none, at, words: words.filter(t => /Long Winter/.test(t)), hit: hit && hit.s.id == g.star.id, w: innerWidth, h: innerHeight, w0, w1, to: TO && {id: TO.id, name: TO.name}} });
		await shot(A.pg, 'mark-own');
		ok('1. with no carrier the star map marks none; with one, it is marked under the star it is parked at, by its name, on the screen, and the mark picks that star', H0.none == null && H0.at && H0.at.name == 'Long Winter' && !H0.at.guest && H0.at.to == null && H0.at.x > 0 && H0.at.x < H0.w && H0.at.y > 0 && H0.at.y < H0.h && H0.words.includes('Long Winter') && H0.hit, H0);
		const H1 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game; D.map.sel = g.star; D.map.info = null; const here = drawn(), b0 = (D.map.buttons || []).some(b => b.act == 'carrier');
			D.map.sel = TO; D.map.info = null; tick(1); const b1 = (D.map.buttons || []).find(b => b.act == 'carrier'); D.carrierOrder(TO); tick(1); const at = D.map.carrierAt && JSON.parse(JSON.stringify(D.map.carrierAt)), b2 = (D.map.buttons || []).find(b => b.act == 'carrier');
			const hit = at && at.to && (D.map.hits || []).find(h => h.kind == 'star' && Math.hypot(h.x - at.to.x, h.y - at.to.y) < 1);
			D.map.sel = g.star; D.map.info = null; const here2 = drawn();
			return {here: here.filter(t => /carrier/i.test(t)), b0, b1: b1 && b1.label, b2: b2 && b2.label, at, hit: hit && hit.s.id == TO.id, here2: here2.filter(t => /carrier/i.test(t)), mv: !!g.P.carrier.move} });
		await shot(A.pg, 'mark-own-bound');
		ok('2. its own star\'s card says it is parked there; ordered to jump, the star it is bound for gets a hollow mark joined to it, which picks that star, and its own card says it is under orders', H1.here.includes('Your carrier Long Winter is parked here') && !H1.b0 && H1.b1 == 'Move carrier here' && H1.mv && H1.b2 == 'Withdraw the carrier\'s order' && H1.at && H1.at.to && Math.hypot(H1.at.to.x - H1.at.x, H1.at.to.y - H1.at.y) > 4 && H1.hit && H1.here2.includes('Your carrier Long Winter is parked here, under orders'), H1);
		const H2 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game; RiftI18n.setLang('de'); D.map.sel = g.star; D.map.info = null; const de = drawn().filter(t => /Long Winter/.test(t)); RiftI18n.setLang('en'); D.carrierOrder(TO); tick(1); const at = D.map.carrierAt && Object.assign({}, D.map.carrierAt); D.closeMap(); tick(1); return {de, at, mv: !!g.P.carrier.move, lang: true} });
		ok('3. the card\'s line is in the game\'s language (German here); the order withdrawn, the hollow mark is gone', (!H2.lang || H2.de.some(t => /Dein Flottenträger Long Winter liegt hier, unter Befehl/.test(t))) && !H2.mv && H2.at && H2.at.to == null, H2);
		/* ---- a wing: the guest's maps show the host's carrier ---- */
		A.f = await wing(A, 'host'); A.f = await frame(A.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.code);
		const code = await A.f.evaluate(() => RiftDebug.game.wing.code);
		const B = await pilot(ctxs[1]);
		B.f = await wing(B, 'join', code); B.f = await frame(B.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.days);
		await pause(A.f); await pause(B.f); await B.f.evaluate(SPY);
		await until(B.f, () => !!RiftDebug.game.cs);
		await B.f.evaluate(() => { RiftDebug.openMap() }); await until(B.f, () => RiftDebug.map.ready); await B.f.evaluate(() => { RiftDebug.closeMap() });
		const G4 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs = g.npcs.filter(n => n.remote); D.cru.CRU.count = 0;
			/* the guest has a carrier of their own, in their own galaxy: it is not the one on the map */
			g.P.carrier = {name: 'Own Ship', at: {star: g.star.id, p: [g.star.x, g.star.y, g.star.z], port: 'orbital', name: g.star.name, world: null}, bought: 1, paid: {amount: 1, code: 'SU'}, services: {}, hold: {Fuel: 400}, cost: {}, fuel: 0};
			D.openMap(); D.map.D = 60; D.map.focus = [g.star.x, g.star.y, g.star.z]; D.map.sel = g.star; D.map.info = null; const words = drawn(), at = D.map.carrierAt && Object.assign({}, D.map.carrierAt), K = D.map.carrier && Object.assign({}, D.map.carrier);
			const btn = (D.map.buttons || []).some(b => b.act == 'carrier'); D.map.sel = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 30).find(s => s.id != g.star.id); D.map.info = null; const other = drawn(), btn2 = (D.map.buttons || []).some(b => b.act == 'carrier');
			return {at, K, words: words.filter(t => /carrier|Long Winter|Own Ship/i.test(t)), btn, other: other.filter(t => /carrier/i.test(t)), btn2, w: innerWidth, h: innerHeight} });
		await shot(B.pg, 'mark-guest');
		ok('4. the guest\'s star map marks the host\'s carrier where it is, by its name, as the wing\'s: its star\'s card says "The wing\'s carrier Long Winter is parked here"; the guest\'s own carrier is not on it', G4.at && G4.at.name == 'Long Winter' && G4.at.guest && G4.at.x > 0 && G4.at.x < G4.w && G4.K && G4.K.guest && G4.words.includes('Long Winter') && G4.words.includes('The wing\'s carrier Long Winter is parked here') && !G4.words.some(t => /Own Ship|Your carrier/.test(t)), G4);
		ok('5. the guest is given no button to move it: not on its own star, and for another star the card says where the wing\'s carrier is', !G4.btn && !G4.btn2 && G4.other.some(t => /^The wing's carrier: Long Winter, by /.test(t)), G4);
		/* the guest's orrery */
		const G6 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; D.map.sel = g.star; D.map.setTab('orrery'); tick(1); const O = D.map.orrery, list = O.order(), fc = g.wing.fc, here = fc.world ? list.find(o => o.name == fc.world) : list.find(o => o.main), other = list.find(o => o.kind == 'planet' && o.name != fc.world);
			const sys = O.describe(null).map(l => l.t), own = O.own && Object.assign({}, O.own); O.sel = here; tick(1); const dHere = O.describe().map(l => l.t), bHere = (D.map.buttons || []).some(b => b.act == 'shift'), aHere = O.carrierAct();
			O.sel = other; tick(1); const bOther = (D.map.buttons || []).some(b => b.act == 'shift'), aOther = O.carrierAct(); g.msgs.length = 0; D.carrierShift && D.carrierShift();
			return {sys, own, dHere, bHere, aHere, bOther, aOther, world: fc.world, other: other && other.name, said: g.msgs.map(m => m.text), mine: g.P.carrier.move || null} });
		await shot(B.pg, 'mark-guest-orrery');
		ok('6. the guest\'s orrery of that system says "The wing\'s carrier: Long Winter, by …", marks it at its world as a guest\'s, and the body it is by says it is parked there', G6.sys.includes('The wing\'s carrier: Long Winter, by ' + G6.world) && G6.own && G6.own.world == G6.world && G6.own.guest && G6.dHere.includes('The wing\'s carrier Long Winter is parked here') && !G6.sys.some(t => /Your carrier/.test(t)), G6);
		ok('7. no "Move carrier here" for a guest in the orrery, on any body; and the guest\'s own carrier gets no order from the host\'s galaxy', !G6.bHere && !G6.bOther && G6.aHere == null && G6.aOther == null && G6.mine == null, G6);
		/* the host orders a move within the system: the guest's orrery shows where it is bound */
		const H8 = await A.f.evaluate(() => { const g = RiftDebug.game, r = RiftCarriers.orderShift(g.P, g.star.id, {name: W1, kind: 'planet'}, g.day); return {ok: r.ok, why: r.why} });
		const saw8 = await until(B.f, w1 => { const D = RiftDebug; tick(1); return D.map.orrery.own && D.map.orrery.own.to == w1 }, H0.w1);
		const G8 = await B.f.evaluate(w1 => { const D = RiftDebug, O = D.map.orrery; O.sel = O.order().find(o => o.name == w1); tick(1); return O.describe().map(l => l.t) }, H0.w1);
		ok('8. the host orders it to another world of the system: the guest\'s orrery marks where it is bound, and that world says the wing\'s carrier is under orders to move there', H8.ok && saw8 && G8.includes('The wing\'s carrier Long Winter is under orders to move here'), {H8, saw8, G8, fc: await B.f.evaluate(() => RiftDebug.game.wing.fc), mc: await B.f.evaluate(() => RiftDebug.map.carrier), host: await A.f.evaluate(() => ({mv: RiftDebug.game.P.carrier.move, ready: RiftDebug.game.P.carrier.ready, day: RiftDebug.game.day, w1: W1}))});
		/* the host withdraws that and orders a jump: the guest's star map shows it bound for the other star */
		const H9 = await A.f.evaluate(() => { const D = RiftDebug, g = D.game; RiftCarriers.cancelMove(g.P); D.carrierOrder(TO); return {mv: g.P.carrier.move && g.P.carrier.move.star == TO.id} });
		const saw9 = await until(B.f, () => { const D = RiftDebug; D.map.setTab('galaxy'); tick(1); return D.map.carrierAt && !!D.map.carrierAt.to });
		const G9 = await B.f.evaluate(id => { const D = RiftDebug, g = D.game, K = D.map.carrier; D.map.sel = RiftTravel.starAt(K.move, K.moveP); D.map.info = null; const words = drawn(), btn = (D.map.buttons || []).some(b => b.act == 'carrier'), at = Object.assign({}, D.map.carrierAt);
			D.map.sel = g.star; D.map.info = null; const here = drawn(); return {to: K.move == id, words: words.filter(t => /carrier/i.test(t)), btn, at, here: here.filter(t => /carrier/i.test(t))} }, H0.to.id);
		await shot(B.pg, 'mark-guest-bound');
		ok('9. the host orders a jump: the guest\'s star map joins the carrier to the star it is bound for, whose card says the wing\'s carrier is under orders to jump there (and still no button); its own star says "parked here, under orders"', H9.mv && saw9 && G9.to && G9.words.includes('The wing\'s carrier Long Winter is under orders to jump here') && !G9.btn && G9.here.includes('The wing\'s carrier Long Winter is parked here, under orders'), G9);
		/* it jumps: the mark moves on the guest's map; the wing over, the guest's own carrier is on their map again */
		await A.f.evaluate(() => { const g = RiftDebug.game; g.P.carrier.move.at = g.day - 0.0001 });
		const went = await until(B.f, id => { const D = RiftDebug; tick(1); return D.map.carrier && D.map.carrier.at == id && D.map.carrierAt && !D.map.carrierAt.to }, H0.to.id, 12000);
		const G10 = await B.f.evaluate(() => { const D = RiftDebug; D.map.sel = RiftTravel.starAt(D.map.carrier.at, D.map.carrier.p); D.map.info = null; return drawn().filter(t => /carrier/i.test(t)) });
		ok('10. when it has jumped, the guest\'s map marks it at the star it went to', went && G10.includes('The wing\'s carrier Long Winter is parked here'), G10);
		await B.f.evaluate(() => { RiftDebug.closeMap(); RiftDebug.game.wing.N.leave() }); await sleep(1500);
		const G11 = await B.f.evaluate(() => { const D = RiftDebug, g = D.game; D.openMap(); D.map.sel = g.star; D.map.info = null; const words = drawn(), K = D.map.carrier && Object.assign({}, D.map.carrier), at = D.map.carrierAt && Object.assign({}, D.map.carrierAt); D.closeMap(); return {K, at, words: words.filter(t => /carrier|Own Ship/i.test(t)), end: !!(g.wing && g.wing.end)} });
		ok('11. the wing over, the guest\'s map has their own carrier again, marked as theirs, and nothing of the host\'s', G11.end && G11.K && G11.K.name == 'Own Ship' && !G11.K.guest && G11.at && !G11.at.guest && G11.words.includes('Your carrier Own Ship is parked here') && !G11.words.some(t => /Long Winter|wing's/.test(t)), G11);
		ok('12. no errors on either page', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
