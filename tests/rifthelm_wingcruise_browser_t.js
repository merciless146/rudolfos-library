/* Rifthelm 0.9.104: cruise across a wing, in Chromium (Playwright): THREE pages, a host and two guests through the relay
   (docs/plan-rifthelm-cruise.md, Part 7). Pilots in cruise see each other there and not from normal space, and the reverse;
   one who slows down is hidden; the host's ships in cruise on a guest's screen; a low wake followed to a wing mate, and to
   one of the host's ships; high wakes of a ship and of a pilot, for those left behind only; one system, one day.
     node tests/rifthelm_wingcruise_browser_t.js [PORT] [DIR for pictures]   (uses PORT and PORT+1) */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8791), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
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
		const day = await Promise.all([A, B, C].map(x => x.f.evaluate(() => [RiftDebug.game.star.id, RiftDebug.scene.day])));
		ok('1. the wing in one system, its worlds where the host has them for each', day.every(d => d[0] == day[0][0] && d[1] == day[0][1]), day);
		/* A and B in cruise, B four seconds behind; C at rest */
		await Promise.all([A.f.evaluate(() => put(0, 0.3)), B.f.evaluate(() => put(4, 0.3)), C.f.evaluate(() => put(1, 0))]);
		const see = k => { const D = RiftDebug, g = D.game, c = seat(k); return {ok: !!c && c.see == 'seen', see: c && c.see, d: c && V.len(V.sub(c.p, D.s.p)) / g.cruise.v, v: c && c.v / g.cruise.v, normal: !!mate(k), marks: (g.hudData.cruisers || []).map(m => m.name + ':' + m.stance), names: [...g.wing.names]} };
		/* (C waits until its game has looked for both, null being not seen and undefined not looked for yet, and for none in sight, as for the rest: a ship the host told of just before its system was emptied stays a second and a half more, wing.js gone) */
		const a1 = await till(A, see, 1), b1 = await till(B, see, 0), c1 = await till(C, () => { const o = {far: RiftDebug.cru.list().map(c => c.see), a: !!mate(0), b: !!mate(1), inst: RiftDebug.instList().filter(x => x.kind == 'ship').length, who: RiftDebug.game.npcs.map(n => [n.id, n.name, !!n.wingNpc, n.member])}; o.ok = o.far.length == 2 && o.far.every(x => x === null) && !o.inst; return o }), aC = await A.f.evaluate(() => ({seen: RiftDebug.instList().filter(x => x.kind == 'ship').map(x => x.member), there: !!mate(2)}));
		await shot(B, 'mate');
		ok('2. two of the wing in cruise see each other, each in their own game: about four seconds of flight apart, named, in the wing\'s colour; neither is in normal space', a1.ok && b1.ok && b1.d > 2 && b1.d < 6 && Math.abs(b1.v - 1) < 0.3 && !a1.normal && !b1.normal && b1.marks.some(m => /:wing$/.test(m) && m.startsWith(b1.names.find(n => n[0] === 0)[1])), {a1, b1});
		ok('3. the third, at rest, sees neither of them, and is not seen or targeted from cruise', c1.far.length == 2 && c1.far.every(x => x === null) && !c1.a && !c1.b && c1.inst == 0 && aC.seen.join() == '1' && aC.there, {c1, aC});
		const slow = await (async () => { await B.f.evaluate(() => { put(-2, 0.3); RiftDebug.game.throttle = 0.02; RiftDebug.game.cruise.v *= 0.05 }); await A.f.evaluate(() => put(0, 0.3)); const [a, b] = await Promise.all([till(A, () => { const c = seat(1); return {ok: !!c && c.see === null, see: c && c.see} }), till(B, () => { const c = seat(0); return {ok: !!c && c.see == 'streak', see: c && c.see} })]); return {a, b} })();
		ok('4. slowed right down, one is hidden from the other, and sees them as a streak', slow.a.ok && slow.b.ok, slow);
		/* one of the host's ships */
		await Promise.all([A.f.evaluate(() => put(0, 0.3)), B.f.evaluate(() => put(4, 0.3))]);
		const npc = await A.f.evaluate(() => { const D = RiftDebug, f = RiftFlight.forward(D.s), v = D.game.cruise.v, p = V.add(D.s.p, V.mul(f, v * 2)), far = {name: 'far', p: V.add(p, V.mul(f, 1e13)), stop: 1}; const c = window.c = D.cru.spawn({role: 'trader', p, f: f.slice(), v, thr: 0.3, from: far, to: far, breaker: null, carry: false, leaves: null}, 'mule'); c.low = -1e9; c.n.wanted = null; return {id: c.n.id, name: c.n.name} });
		const b5 = await till(B, id => { const c = RiftDebug.cru.list().find(x => x.id == id); return {ok: !!c && c.see == 'seen', see: c && c.see, name: c && c.n.name, hull: c && c.n.ship.id, own: RiftDebug.cru.K.C.list.length} }, npc.id);
		ok('5. a trader of the host\'s in cruise is on the guest\'s screen, the same ship; the guest\'s game makes none of its own', b5.ok && b5.name == npc.name && b5.hull == 'mule' && b5.own == 0, {npc, b5});
		const b6 = await B.f.evaluate(id => { const D = RiftDebug, g = D.game, c = D.cru.list().find(x => x.id == id); g.tgt = c.n; D.useShip('corsair', (() => { const h = RiftShips.ships().find(x => x.id == 'corsair'), o = RiftOutfit.stock(h), i = RiftOutfit.layout(h).internal.findIndex(z => z >= 1); o.internal[i] = {id: 'breaker', size: 1, grade: 'C'}; return o })()); g.msgs.length = 0; const q0 = D.s.q; D.s.q = RiftScene.lookRotation(V.mul(RiftFlight.forward(D.s), -1), [0, 0, 1]); D.cru.go(); D.s.q = q0; return {said: said(/cruisebreaker|nose|range|hold/i), X: !!D.cru.X(), on: g.cruise.on} }, npc.id);
		ok('6. (0.9.118) a guest\'s cruisebreaker may be used on it: with it off their nose, its own rule says so (the contests: rifthelm_wingcontest_browser_t.js)', b6.said.join() == 'Bring it within 30° of your nose' && !b6.X && b6.on, b6);
		/* it drops out: B had it targeted */
		await A.f.evaluate(() => { const p = V.add(c.p, V.mul(c.f, c.v * 1.5)); c.to = {name: 'here', p, stop: c.v * 1.6} });   /* (at once: it would slow for its stop, and out of the guest's sight) */
		const b7 = await till(B, () => { const g = RiftDebug.game, L = g.wakes.filter(x => x.kind == 'wake'), w = L[0]; return {ok: !!w, ship: w && w.ship, p: w && w.p, said: said(/low wake|dropped out/), n: L.length, all: g.msgs.slice(-6).map(m => m.text), tgt: g.tgt && g.tgt.name, on: g.cruise.on, far: RiftDebug.cru.list().map(c => c.id + c.see)} }), at7 = await A.f.evaluate(id => { const L = RiftDebug.cru.K.left.find(x => x.id == id); return L && {p: L.p, npcs: RiftDebug.game.npcs.length, wakes: RiftDebug.game.wakes.filter(x => x.kind == 'wake').length} }, npc.id);
		ok('7. it drops out: a low wake for the guest who had it targeted, just where it dropped, and none for the host, who had not', b7.ok && at7 && dist(b7.p, at7.p) < 2 && at7.wakes == 0 && b7.n == 1, {b7, at7});
		const fly = x => x.f.evaluate(() => { const D = RiftDebug, g = D.game, w = g.wakes.find(q => q.kind == 'wake'), f = RiftFlight.forward(D.s); D.cru.wakeNav(w); D.s.p = V.sub(w.p, V.mul(f, 3e7)); nose(w.p); g.cruise = {on: true, v: 2e6, charge: 0}; g.throttle = 0.6; g.tgt = null });
		await fly(B); const b8 = await till(B, id => { const D = RiftDebug, g = D.game, n = g.npcs.find(x => x.id == id); return {ok: !g.cruise.on && !!n && g.tgt === n, on: g.cruise.on, there: !!n, tgt: !!n && g.tgt === n, d: n && V.len(V.sub(n.s.p, D.s.p)), said: said(/Dropped out/), nav: g.nav && g.nav.kind, name: n && n.name} }, npc.id, 25), a8 = await A.f.evaluate(id => { const n = RiftDebug.game.npcs.find(x => x.id == id); return {here: !!n, far: n && V.len(V.sub(n.s.p, RiftDebug.s.p))} }, npc.id);
		await shot(B, 'followed');
		ok('8. followed: the guest drops out there, the ship is there in the host\'s game and on the guest\'s screen, far from the host, and is their target again', b8.ok && b8.d < 25000 && b8.name == npc.name && a8.here && a8.far > 2e5, {b8, a8});
		/* a wing mate's low wake */
		await A.f.evaluate(() => { RiftDebug.game.npcs = RiftDebug.game.npcs.filter(n => n.member != null) }); await Promise.all([A.f.evaluate(() => put(0, 0.3)), B.f.evaluate(() => { RiftDebug.game.wakes = []; put(4, 0.3) })]); await till(B, see, 0); await B.f.evaluate(() => { RiftDebug.game.tgt = seat(0).n }); await sleep(500);
		const orr = await B.f.evaluate(() => ({mark: RiftDebug.cru.mark(), note: JSON.stringify(RiftDebug.game.hudData.target).includes('Shown in the orrery')}));
		await A.f.evaluate(() => RiftDebug.toggleCruise()); const b9 = await till(B, () => { const w = RiftDebug.game.wakes.find(x => x.kind == 'wake'); return {ok: !!w, ship: w && w.ship, p: w && w.p, left: w && w.until - RiftDebug.game.t} }), a9 = await A.f.evaluate(() => ({on: RiftDebug.game.cruise.on, p: RiftDebug.s.p.slice()}));
		await fly(B); const b10 = await till(B, () => { const D = RiftDebug, n = mate(0); return {ok: !D.game.cruise.on && !!n && D.game.tgt === n && V.len(V.sub(n.s.p, D.s.p)) < 25000, on: D.game.cruise.on, d: n && V.len(V.sub(n.s.p, D.s.p)), tgt: D.game.tgt === n} }, null, 25), a10 = await till(A, () => { const n = mate(1); return {ok: !!n, d: n && V.len(V.sub(n.s.p, RiftDebug.s.p))} });
		ok('9. a wing mate targeted in cruise is on the orrery; dropping out, they leave a low wake where they dropped', orr.mark && orr.note && b9.ok && !a9.on && dist(b9.p, a9.p) < 30000 && b9.left > 110, {orr, b9, a9});
		ok('10. followed, the two are together in normal space, in both games', b10.ok && a10.ok && a10.d < 30000, {b10, a10});
		/* C, across the system from the host, sees the ship near it (a message with a centre of its own) */
		await C.f.evaluate(() => put(1, 0)); await sleep(600); await A.f.evaluate(() => { put(0, 0.3); RiftDebug.pirates(12); const g = RiftDebug.game, m = mate(2), n = g.npcs.find(x => x.role == 'pirate' && x.ship.jump > 0); g.npcs = g.npcs.filter(x => x == n || x.member != null); n.s.p = V.add(m.s.p, [4000, 0, 0]); n.pos = n.s.p; n.s.v = [0, 0, 0]; n.ai.mode = n.ai.base = 'hold'; window.pir = n });
		const c11 = await till(C, () => { const n = RiftDebug.game.npcs.find(x => x.wingNpc); return {ok: !!n, d: n && V.len(V.sub(n.s.p, RiftDebug.s.p))} });
		ok('11. a pilot across the system from the host still sees the ship by them', c11.ok && c11.d < 30000, c11);
		/* it runs, and jumps: the high wake */
		for (const x of [A, C]) { await x.f.evaluate(() => { RiftDebug.game.wakes = []; RiftDebug.game.msgs.length = 0 }); await sleep(500) }
		await A.f.evaluate(() => { pir.ai.mode = 'flee'; pir.ai.base = 'trade'; pir.ai.fleeAt = 2; pir.jc = 0.05; });   /* (its own flight, in the host's game, which is in cruise: normal space goes on there) */
		const c12 = await till(C, () => { const w = RiftDebug.game.wakes.find(x => x.kind == 'highwake'); return {ok: !!w, to: w && w.star.name, id: w && w.star.id, said: said(/hyperspace|high wake/), left: w && w.until - RiftDebug.game.t, gone: !RiftDebug.game.npcs.some(x => x.wingNpc)} }), a12 = await A.f.evaluate(() => { const w = RiftDebug.game.wakes.find(x => x.kind == 'highwake'); return w && {on: RiftDebug.game.cruise.on, id: w.star.id, to: w.star.name} });
		ok('12. the host in cruise, normal space goes on: its ship there flees and jumps, and the guest beside it has its high wake too, to the same system', c12.ok && a12 && a12.on && c12.id == a12.id && c12.left > 110 && c12.said.length >= 2 && c12.gone, {c12, a12});
		/* C jumps away */
		await Promise.all([A, B].map(x => x.f.evaluate(() => { RiftDebug.game.wakes = []; RiftDebug.game.msgs.length = 0 }))); await A.f.evaluate(() => put(0, 0)); await B.f.evaluate(() => put(0, 0, 2000));
		const hop = (x, far) => x.f.evaluate(far => { const D = RiftDebug, g = D.game, to = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 8).filter(k => k.kind == 'star' && k.id != g.star.id && !k.rift && !k.heart)[far]; g.wakes = []; D.arriveBy(to); return {id: g.star.id, name: g.star.name, wakes: g.wakes.length, day: D.scene.day} }, far);
		const c13 = await hop(C, 0), high = () => { const L = RiftDebug.game.wakes.filter(x => x.kind == 'highwake' && x.by == 'w2'); return {ok: L.length > 0, n: L.length, to: L[0] && L[0].star.id, name: L[0] && L[0].ship, said: said(/hyperspace/)} }, a13 = await till(A, high), b13 = await till(B, high);
		ok('13. a wing mate jumps to another system: a high wake for each of the two left, bound for where they went, and none of their own', a13.ok && b13.ok && a13.to == c13.id && b13.to == c13.id && a13.n == 1 && b13.n == 1 && a13.said.length == 1 && c13.wakes == 0, {a13, b13, c13});
		await B.f.evaluate(() => { const w = RiftDebug.game.wakes.find(x => x.by == 'w2'); RiftDebug.cru.wakeNav(w) }); const b14 = await B.f.evaluate(() => ({said: said(/^High wake: bound for/), mark: RiftDebug.cru.highMark() && RiftDebug.cru.highMark().star.id})); await shot(B, 'highwake');
		ok('14. read, it says where, and the galaxy map marks it', b14.said.length == 1 && b14.mark == c13.id, b14);
		await sleep(5500); const c15 = await hop(C, 1); await sleep(1500); const n15 = [await A.f.evaluate(high), await B.f.evaluate(high)];
		ok('15. roaming alone, their next jump leaves none anywhere: no pilot was there to see it', n15.every(x => x.n == 1) && c15.wakes == 0, {n15, c15});
		/* B goes after them: one system, one day */
		const b16 = await B.f.evaluate(id => { const D = RiftDebug, g = D.game, C0 = g.star; g.day += 9; const to = RiftGalaxy.starsNear(C0.x, C0.y, C0.z, 20).find(k => k.id == id); D.arriveBy(to); return {id: g.star.id, day: D.scene.day, own: g.day} }, c15.id), c16 = await C.f.evaluate(() => RiftDebug.scene.day), a16 = await till(A, () => { const L = RiftDebug.game.wakes.filter(x => x.by == 'w1'); return {ok: L.length > 0, n: L.length} });
		ok('16. one who comes to a system another of the wing is in finds its worlds where the other has them, whatever their own day; and leaves the host a high wake', b16.id == c15.id && b16.day == c16 && b16.own != c16 && a16.ok, {b16, c16, a16});
		ok('17. no errors on any page', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill(); relay.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
