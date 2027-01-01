/* Rifthelm 0.9.118: the cruisebreaker across a wing, in Chromium (Playwright): THREE pages, a host and two guests through the
   relay (docs/plan-rifthelm-cruise.md, Part 7, items 28a, 37 and 39). The breaker safety on each screen; no contest while
   either's is on; a guest's on the host, the host's on a guest, one guest's on the other with the host deciding, each ending;
   and a guest's on one of the host's ships.
     node tests/rifthelm_wingcontest_browser_t.js [PORT] [DIR for pictures]   (uses PORT and PORT+1) */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8793), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ert-'));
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
	pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed|focus-without-user-activation/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
	await pg.goto(`http://127.0.0.1:${PORT}/desk.html#${q}`);
	return pg;
}
async function frame(pg, test, tries, arg) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) }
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
const DIR = process.argv[3], shot = (x, n) => DIR ? x.pg.screenshot({path: path.join(DIR, n + '.png')}) : null;
/* until it is so (seconds), and what was seen last */
async function till(x, fn, arg, secs) { let v = null; for (const t = Date.now(); Date.now() - t < (secs || 12) * 1000;) { v = await x.f.evaluate(fn, arg); if (v && v.ok) return v; await sleep(120) } return v || {} }
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	const relay = spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--port', String(RELAY), '--host', '127.0.0.1'], {stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const ctxs = await Promise.all([0, 1, 2].map(() => br.newContext({viewport: {width: 900, height: 600}})));
		const A = await pilot(ctxs[0], false, 0); A.f = await wing(A, 'host'); A.f = await frame(A.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.code);
		const code = await A.f.evaluate(() => RiftDebug.game.wing.code), B = await pilot(ctxs[1], false, 0); B.f = await wing(B, 'join', code); B.f = await frame(B.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.days);
		const C = await pilot(ctxs[2], false, 0); C.f = await wing(C, 'join', code); C.f = await frame(C.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.days);
		/* a quiet system: no ships but the ones a test puts there; open space between the first world and the star */
		for (const x of [A, B, C]) await x.f.evaluate(() => {
			const D = RiftDebug, g = D.game, V = RiftScene.v; window.V = V; D.cru.CRU.count = 0; D.cru.CRU.hunts = false; g.cru = null; g.npcs = g.npcs.filter(n => n.member != null); g.ap = null; g.marshalsAt = null; g.fight = null;
			window.said = re => g.msgs.map(m => m.text).filter(t => re.test(t)); window.seat = k => D.cru.list().find(c => c.member === k); window.mate = k => g.npcs.find(n => n.member === k);
			/* in cruise there, `back` seconds of flight behind the place, at thr of what is allowed; or, thr 0, at rest */
			window.put = (back, thr, off) => { const K = D.cru.K, sun = K.world.bodies[0], P0 = K.world.places[K.world.places.length > 3 ? 2 : 0].p, out = V.norm(V.sub(P0, sun.p)), L = V.len(V.sub(P0, sun.p)), side = V.norm(V.cross(out, [0, 0, 1])), p = V.add(V.add(sun.p, V.mul(out, L * 0.55)), V.mul([0, 0, 1], L * 0.12)), v = K.world.limit(p) * (thr || 0.3);
				g.ap = null; g.jump = null; g.driveRest = 0; D.s.p = V.add(V.sub(p, V.mul(side, v * back)), V.mul([0, 0, 1], off || 0)); D.s.q = RiftScene.lookRotation(side, [0, 0, 1]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; g.throttle = thr; g.cruise = thr ? {on: true, v, charge: 0} : {on: false, v: 0, charge: 0}; g.npcs = g.npcs.filter(n => n.remote); return v };
			window.nose = p => { D.s.q = RiftScene.lookRotation(V.norm(V.sub(p, D.s.p)), [0, 0, 1]); D.s.w = [0, 0, 0] };
		});
		/* each with a cruisebreaker, on the same hull */
		for (const x of [A, B, C]) await x.f.evaluate(() => { const D = RiftDebug, g = D.game, h = RiftShips.ships().find(q => q.id == 'corsair'), o = RiftOutfit.stock(h), i = RiftOutfit.layout(h).internal.findIndex(z => z >= 1); o.internal[i] = {id: 'breaker', size: 1, grade: 'C'}; D.useShip('corsair', o); D.s.spec = RiftFlight.create(h, {p: D.s.p, q: D.s.q, v: [0, 0, 0]}).spec;
			/* flying it: the nose held on the line (att), swung off it, or left alone */
			window.fly = null; window.K1 = RiftCruisers; setInterval(() => { const X = D.cru.X(); if (X && fly == 'hold') { D.s.q = RiftScene.lookRotation(X.b, [0, 0, 1]); D.s.w = [0, 0, 0] } }, 8);
			/* and its throttle: on a ship ahead, a little faster than it goes, as far as the limit where you are allows (a ship ahead has more room, so it goes faster by the moment) */
			window.pace = null; setInterval(() => { const c = pace && D.cru.list().find(x => x.id == pace); if (c && g.cruise.on && !D.cru.X()) g.throttle = Math.min(1, c.v * 1.08 / D.cru.K.world.limit(D.s.p)) }, 8);
			window.look = () => { const X = D.cru.X(); return X && {id: X.id, mine: X.mine, m: X.m, t: X.t, held: X.held, net: !!X.net, H: g.hudData.contest} };
			window.fresh = () => { g.msgs.length = 0; g.wakes = []; g.tgt = null; g.thrown = null; g.vision = Object.assign({}, g.vision, {blur: 0, dark: 0}); D.s.fa = true; g.breakerRest = 0; g.driveRest = 0; window.fly = window.pace = null } });
		const all = [A, B, C], fresh = () => Promise.all(all.map(x => x.f.evaluate(() => fresh()))), seats = {A: 0, B: 1, C: 2};
		const see = k => { const c = seat(k); return {ok: !!c && c.see == 'seen'} };
		/* x behind y by three seconds of flight, both in cruise at one speed, x with y targeted */
		const line = async (x, y, xs, ys) => { await fresh(); await Promise.all([x.f.evaluate(() => put(3, 0.3)), y.f.evaluate(() => put(0, 0.3))]); const r = await till(x, see, ys); await till(y, see, xs); await sleep(400); await x.f.evaluate(k => { RiftDebug.game.tgt = seat(k).n }, ys); await sleep(300); return r.ok };
		const safety = (x, on) => x.f.evaluate(on => { if (RiftDebug.game.settings.wing.safety != on) RiftDebug.radialDo('breakerSafety') }, on);
		const go = x => x.f.evaluate(() => { RiftDebug.cru.go(); return said(/safety|cruisebreaker/i) }), X = x => x.f.evaluate(() => look());
		const lights = x => x.f.evaluate(() => { const cb = RiftDebug.game.hudData.target && RiftDebug.game.hudData.target.cb; return cb && {all: cb.all, note: cb.note, range: cb.range, speed: cb.speed} });
		const out = (x, secs) => till(x, () => { const g = RiftDebug.game; return {ok: !g.cruise.on, on: g.cruise.on, thrown: !!g.thrown, p: RiftDebug.s.p.slice(), rest: (g.driveRest || 0) - g.t, brk: (g.breakerRest || 0) - g.t, X: !!RiftDebug.cru.X(), msgs: g.msgs.slice(-6).map(m => m.text)} }, null, secs || 25);

		await sleep(600); const hulls = await Promise.all(all.map(x => x.f.evaluate(() => RiftDebug.game.npcs.filter(n => n.member != null).map(n => n.ship.id).join())));
		ok('0. each has changed ships since joining: the others see the new hull', hulls.every(h => h == 'corsair,corsair'), hulls);
		/* ---- the safety ---- */
		const s1 = await A.f.evaluate(() => ({on: RiftDebug.game.settings.wing.safety, radial: RiftDebug.radialItems().includes('breakerSafety')}));
		await line(B, A, 1, 0); const l1 = await lights(B); await shot(B, 'safety-on'); const g1 = await go(B); await sleep(600);
		ok('1. the breaker safety starts on, on the radial menu; with it on, a wing mate\'s lights do not all light and say so, and the module does not start', s1.on && s1.radial && l1 && !l1.all && l1.range && l1.speed && l1.note == 'Safety on' && g1.join() == 'Safety on' && !(await X(A)) && !(await X(B)), {s1, l1, g1});
		await safety(B, false); const told = await till(C, () => ({ok: said(/turned the breaker safety off/).length == 1, m: RiftDebug.game.msgs.map(m => m.text)})), toldA = await A.f.evaluate(() => said(/turned the breaker safety off/).length); await sleep(300); const l2 = await lights(B), g2 = await go(B); await sleep(600);
		ok('2. one turns theirs off: the others are told; the other\'s still on, it is "Their safety is on", and nothing starts', told.ok && toldA == 1 && l2.note == 'Their safety is on' && !l2.all && g2.includes('Their safety is on') && !(await X(A)) && !(await X(B)), {told, toldA, l2, g2});
		const desk = op => C.pg.evaluate(op => document.getElementById('f').contentWindow.postMessage({rudolfGame: 1, op}, '*'), op); await desk('resume'); await sleep(200); await desk('pause'); await till(C, () => ({ok: !document.getElementById('ov').hidden && [...document.querySelectorAll('#ovBtns button')].some(b => b.textContent == 'Wing')})); await C.f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == 'Wing').click()); await sleep(200); const who = await C.f.evaluate(() => [...document.querySelectorAll('#wingWho li')].map(l => l.textContent.replace(/(Mute|Block)+$/, ''))); await shot(C, 'wingscreen');
		await C.f.evaluate(() => { document.getElementById('ov').hidden = true }); await desk('resume'); await sleep(250);
		ok('3. the Wing screen shows each pilot\'s beside their name', who.length == 3 && who.filter(t => /breaker safety off$/.test(t)).length == 1 && who.filter(t => /breaker safety on$/.test(t)).length == 2, who);

		/* ---- a guest on the host: forced ---- */
		await safety(A, false); await line(B, A, 1, 0); await sleep(1200); const l4 = await lights(B); await B.f.evaluate(() => { fly = 'hold' }); await go(B); const a4 = await till(A, () => { const q = look(); return {ok: !!q && q.t > 1.5, q, said: said(/^Cruisebreaker on you/).length} }), b4 = await X(B); await Promise.all([shot(A, 'host-defends'), shot(B, 'guest-attacks')]);
		ok('4. both off: a guest\'s cruisebreaker takes the host, who is told at once and sees the red crosshair; the guest sees the marker and the ring; one meter', l4 && l4.all && a4.ok && a4.q.mine == 'def' && !a4.q.net && a4.q.H.cross && a4.said == 1 && b4 && b4.mine == 'att' && b4.net && b4.H.mark && b4.id == a4.q.id && Math.abs(b4.m - a4.q.m) < 0.12, {l4, a4, b4});
		const [oa, ob] = await Promise.all([out(A), out(B)]), pair = await till(B, () => { const n = mate(0), g = RiftDebug.game; return {ok: !!n && g.tgt === n, d: n && V.len(V.sub(n.s.p, RiftDebug.s.p)), tgt: g.tgt && g.tgt.name} }); await shot(B, 'guest-thrown');
		ok('5. held, it wins: both out of cruise together, both thrown, kilometres apart, the host\'s drive resting, and each is the other\'s target', oa.ok && ob.ok && oa.thrown && ob.thrown && oa.rest > 5 && !(ob.rest > 0) && pair.ok && pair.d < 9000 && dist(oa.p, ob.p) < 9000 && (await till(A, () => ({ok: RiftDebug.game.tgt === mate(1) && !!mate(1)}))).ok, {oa, ob, pair});
		await sleep(5500); const back = await Promise.all([A, B].map(x => x.f.evaluate(() => ({thrown: !!RiftDebug.game.thrown, fa: RiftDebug.s.fa, said: said(/^Control regained/).length})))); ok('6. control comes back to both', back.every(b => !b.thrown && b.fa && b.said == 1), back);

		/* ---- the host on a guest: the guest yields ---- */
		await line(A, B, 0, 1); await A.f.evaluate(() => { fly = 'hold' }); await go(A); const b7 = await till(B, () => { const q = look(); return {ok: !!q && q.t > 0.8, q} }); await shot(B, 'guest-defends');
		await B.f.evaluate(() => { RiftDebug.toggleCruise() }); const [ya, yb] = await Promise.all([out(A), out(B)]);
		ok('7. the host\'s on a guest, who sees the crosshair, and gives in in time: both out together, clean', b7.ok && b7.q.mine == 'def' && b7.q.net && b7.q.H.cross && b7.q.H.yields && ya.ok && yb.ok && !ya.thrown && !yb.thrown && yb.rest > 5 && dist(ya.p, yb.p) < 9000 && yb.msgs.some(t => /^You gave in/.test(t)) && ya.msgs.some(t => /gave in/.test(t)), {b7, ya, yb});

		/* ---- one guest on the other, the host looking on: slipped ---- */
		await safety(C, false); await sleep(1300); await line(B, C, 1, 2); await A.f.evaluate(() => put(5, 0.3, 3e6)); await till(A, see, 1); await sleep(300); await go(B); const c8 = await till(C, () => { const q = look(); return {ok: !!q && q.t > 0.5, q} }), a8 = await A.f.evaluate(() => ({mine: !!look(), at: said(/^A cruisebreaker at work/).length, n: RiftDebug.cru.K.C.contests.length})); await shot(A, 'host-looks-on');
		await C.f.evaluate(() => { fly = null; const D = RiftDebug; let was = D.game.t; setInterval(() => { const X = D.cru.X(), dt = D.game.t - was; was = D.game.t; if (X && X.mine == 'def' && window.slipping) { D.s.q = RiftScene.lookRotation(K1.turnTo(RiftFlight.forward(D.s), K1.spin(X.b, [0, 0, 1], 0.7), 0.35 * dt), [0, 0, 1]);   /* (a third of a radian a second of the game's own time) */ D.s.w = [0, 0, 0] } }, 16); window.slipping = true });
		const o8 = await out(B, 30), c9 = await till(C, () => { const g = RiftDebug.game, w = g.wakes.find(q => q.kind == 'wake'); return {ok: !!w, on: g.cruise.on, X: !!RiftDebug.cru.X(), said: said(/^You slipped it/).length, wake: !!w, thrown: !!g.thrown} });
		ok('8. between two guests: the host\'s game runs it, seen from outside there, and each guest has a part of it', c8.ok && c8.q.mine == 'def' && !a8.mine && a8.at == 1 && a8.n == 1, {c8, a8});
		ok('9. slipped: the attacker alone is out, thrown, their module resting a minute; the other goes on in cruise, and has the low wake of the one it lost', o8.ok && o8.thrown && o8.brk > 40 && c9.ok && c9.on && !c9.X && !c9.thrown && c9.said == 1, {o8, c9});
		await C.f.evaluate(() => { window.slipping = false });

		/* ---- one gone in the middle of it ---- */
		await line(C, B, 2, 1); await go(C); await till(B, () => ({ok: !!look()})); await B.f.evaluate(() => { const D = RiftDebug, g = D.game; g.cruise = {on: false, v: 0, charge: 0}; D.s.v = [0, 0, 0] }); const c10 = await till(C, () => ({ok: !look() && RiftDebug.game.cruise.on, on: RiftDebug.game.cruise.on, said: said(/lost its hold/).length}));
		ok('10. one of the two gone from cruise some other way: the other is let go, and flies on', c10.ok && c10.said == 1, c10);

		/* ---- a guest on one of the host's ships ---- */
		await safety(B, true); await fresh(); await Promise.all([A.f.evaluate(() => put(0, 0)), C.f.evaluate(() => put(1, 0))]); await B.f.evaluate(() => put(0, 0.3)); await till(A, () => ({ok: !!seat(1)}));
		const line2 = async () => { await B.f.evaluate(() => { const c = RiftDebug.game.tgt && RiftDebug.game.tgt.cz; put(0, 0.3); const f = RiftFlight.forward(RiftDebug.s), g = RiftDebug.game; g.msgs.length = 0; if (c) { RiftDebug.s.p = V.sub(c.p, V.mul(c.f, c.v * 3)); RiftDebug.s.q = RiftScene.lookRotation(c.f, [0, 0, 1]); g.cruise.v = c.v * 1.08 /* (and it keeps pace: pace) */ } }); await sleep(300) };
		const npc = await A.f.evaluate(() => { const D = RiftDebug, z = seat(1), p = V.add(z.p, V.mul(z.f, z.v * 3)), far = {name: 'far', p: V.add(p, V.mul(z.f, 1e13)), stop: 1}, c = window.c = D.cru.spawn({role: 'trader', p, f: z.f.slice(), v: z.v, thr: 0.3, from: far, to: far, breaker: null, carry: false, leaves: null}, 'mule'); c.low = -1e9; c.n.wanted = null; return c.n.id });
		await till(B, id => { const c = RiftDebug.cru.list().find(x => x.id == id); if (c) { RiftDebug.game.tgt = c.n; window.pace = id } return {ok: !!c && c.see == 'seen'} }, npc); await sleep(400); await B.f.evaluate(() => { fly = 'hold' }); const l11 = await lights(B); await go(B); const r11 = await till(B, () => ({ok: said(/did not take hold/).length == 1, X: !!look()}));
		ok('11. a guest whose own game forgets that its module rests: the host has not, and nothing starts', l11 && l11.all && r11.ok && !r11.X && await A.f.evaluate(() => !RiftDebug.cru.K.C.contests.length && RiftDebug.game.wing.rest.get(1) > RiftDebug.game.t), {l11, r11});
		await A.f.evaluate(() => RiftDebug.game.wing.rest.clear()); await line2(); const l12 = await lights(B); await go(B); const b11 = await till(B, () => { const q = look(); return {ok: !!q && q.t > 0.4, q} }); await A.f.evaluate(() => { const X = RiftDebug.cru.K.C.contests[0]; if (X) X.gives = null });
		const o11 = await out(B), n11 = await till(B, id => { const g = RiftDebug.game, n = g.npcs.find(x => x.id == id); return {ok: !!n && g.tgt === n, there: !!n, d: n && V.len(V.sub(n.s.p, RiftDebug.s.p))} }, npc), a11 = await A.f.evaluate(id => { const n = RiftDebug.game.npcs.find(x => x.id == id); return n && {after: n.rival && n.rival.member, rest: n.restTill > RiftDebug.game.t} }, npc);
		ok('12. a guest\'s on a trader of the host\'s, their safety on: it starts, and held, both come out together; the ship is in the host\'s game too, after that guest, and is the guest\'s target', l12 && l12.all && b11.ok && b11.q.mine == 'att' && o11.ok && o11.thrown && n11.ok && n11.d < 9000 && a11 && a11.after === 1 && a11.rest, {n11, a11, l12, b11, o11});

		/* ---- away from the host: the first of them there keeps the system, and decides ---- */
		await sleep(5500); const hop = x => x.f.evaluate(() => { const D = RiftDebug, g = D.game, to = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 30).filter(k => k.kind == 'star' && k.id != g.star.id && !k.rift && !k.heart && RiftGalaxy.system(k).planets.length > 1)[0]; g.wakes = []; g.thrown = null; g.cruise = {on: false, v: 0, charge: 0}; D.arriveBy(to); g.fight = null; return g.star.id });
		const hB = await hop(B); await sleep(1800); const hC = await hop(C); await sleep(1800); await safety(B, false); await safety(C, false); await sleep(1500);
		const on13 = await line(C, B, 2, 1); await C.f.evaluate(() => { fly = 'hold' }); await go(C); const b13 = await till(B, () => { const q = look(); return {ok: !!q && q.t > 0.8, q, keeps: RiftDebug.keeps()} }), c13 = await C.f.evaluate(() => ({q: look(), keeps: RiftDebug.keeps()})), a13 = await A.f.evaluate(() => [RiftDebug.game.star.id, RiftDebug.cru.K.C.contests.length]);
		const [xb, xc] = await Promise.all([out(B), out(C)]), p13 = await till(C, () => { const n = mate(1); return {ok: !!n && RiftDebug.game.tgt === n, d: n && V.len(V.sub(n.s.p, RiftDebug.s.p))} });
		ok('13. two guests in a system without the host: the one who keeps it decides, and both drop together there', hB == hC && a13[0] != hB && !a13[1] && on13 && b13.ok && b13.keeps && !c13.keeps && b13.q.mine == 'def' && !b13.q.net && c13.q && c13.q.net && xb.ok && xc.ok && xb.thrown && xc.thrown && p13.ok && p13.d < 9000, {hB, hC, a13, on13, b13, c13, p13, xb, xc});
		ok('14. no errors on any page', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
