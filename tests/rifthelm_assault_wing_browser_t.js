/* Rifthelm's assault encounter in a wing, in Chromium (Playwright) (0.9.28; docs/plan-flashpoint.md, Part 5, item 8): the
   host at an assault, a guest joining beside it: the guest sees the host's ships there, the panel, the cannon's pulses, and
   the ship going down, keeps none of it in its own galaxy, and a ship the guest destroys moves the host's orbit.
     node tests/rifthelm_assault_wing_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8878), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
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
	pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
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
		const ctxs = await Promise.all([0, 1].map(() => br.newContext({viewport: {width: 900, height: 600}})));
		const A = await pilot(ctxs[0], false, 0), B = await pilot(ctxs[1], false, 1);
		const at = await A.f.evaluate(() => { const D = RiftDebug, g = D.game, As = RiftAssaults; RiftEncounters.hostile = () => false;
			for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of As.active(d, g.P.warEvents, g.galaxy.world.assaults)) { const star = RiftGalaxy.lookup(x.system, null); if (!star || x.from != d) continue; g.day = d; D.go(star); if (!g.as) continue;
				const S = g.as.S, s = D.s, p = RiftOrbit.placeAt(S, [-3000, 3000, -9000]), v = p.map((q, i) => S.c[i] - q), l = Math.hypot(...v); s.p = p; s.v = [0, 0, 0]; s.w = [0, 0, 0]; s.q = RiftScene.lookRotation(v.map(q => q / l), S.up); return {id: x.id, star: g.star.id} } return null });
		await sleep(2500);
		A.f = await wing(A, 'host'); A.f = await frame(A.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.code);
		const code = (await view(A.f)).code;
		await sleep(1500);
		B.f = await wing(B, 'join', code); B.f = await frame(B.pg, () => RiftDebug.game.wing && RiftDebug.game.wing.days && RiftDebug.game.star);
		const until = async (f, test, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(150)) { const v = await f.evaluate(test).catch(() => null); if (v) return v } return null };
		const b = await until(B.f, () => { const D = RiftDebug, g = D.game, h = D.asHud(); return h && g.npcs.filter(n => n.wingNpc).length > 8 ? {star: g.star.id, own: !!g.as, caps: g.npcs.filter(n => n.wingNpc && n.ship.size == 'Capital').length, h} : null }, 20000), a = await A.f.evaluate(() => RiftDebug.asHud());
		ok('1. a guest beside the host at an assault: the host\'s ships there, the two capital ships among them, and the same panel', at && b && b.star == at.star && !b.own && b.caps == 2 && a && b.h.world == a.world && b.h.sides.map(x => x.name).join() == a.sides.map(x => x.name).join(), {at, b, a});
		await A.f.evaluate(() => { const G = RiftDebug.game.as.G; G.pulses.push({side: 'att', t0: G.t - 1}) });
		const q = await until(B.f, () => { const V = RiftDebug.asView(); return V && V.q.length && RiftDebug.game.lampsShown.some(l => l.radius == 26) ? V.q[0] : null }, 6000);
		ok('2. … and the cannon\'s pulses climbing', !!q, q);
		const c0 = await A.f.evaluate(() => RiftDebug.game.as.c), id = await A.f.evaluate(() => { const g = RiftDebug.game; return g.npcs.find(n => n.asn && !n.asn.ship && !n.cs.dead && n.asn.side == 'att' && n.ship.size != 'L' && n.ship.size != 'XL').id });
		await B.f.evaluate(i => RiftDebug.game.wing.ev.push({e: 'hitN', i, dmg: 4900, kind: 'pulse'}), id);
		const c1 = await until(A.f, () => RiftDebug.game.npcs.every(n => !n.asn || !n.byWing || n.cs.dead) && RiftDebug.game.npcs.some(n => n.byWing) ? {c: RiftDebug.game.as.c} : null, 6000);
		ok('3. a ship a guest destroys moves the host\'s orbit', c1 && c1.c < c0 + 0.021, {c0, c1});
		await A.f.evaluate(() => { const D = RiftDebug, V = D.game.as, n = D.asShip('def'); n.cs.hull = n.cs.hullMax * 0.01; V.G.pulses = [{side: 'att', t0: V.G.t - RiftOrbit.GND.climb + 0.01}] });
		const k = await until(B.f, () => { const V = RiftDebug.asView(); return V && V.k ? {side: V.k.side, age: V.k.age, h: V.h} : null }, 6000);
		ok('4. the ship sunk from the ground goes down on the guest\'s screen too', k && k.side == 'def' && k.h[1] == 0, k);
		const kept = await A.f.evaluate(() => RiftDebug.game.galaxy.world.assaults.map(x => [x.id, !!x.res])), none = await B.f.evaluate(() => RiftDebug.GAL.load().then(g => g ? g.world.assaults.length : 0));
		ok('5. settled in the host\'s galaxy; nothing of it in the guest\'s', kept.length == 1 && kept[0][0] == at.id && kept[0][1] && none == 0, {kept, none});
		const real = errs.filter(e => !/focus-without-user-activation/.test(e));
		ok('6. no errors on either page', !real.length, real);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e)) }
	finally { await br.close(); srv.kill(); relay.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
