/* Ember Reach's Precursor sites on the ground, in Chromium (Playwright) (0.7.6, docs/plan-ember-reach-sites.md L4.5):
   a Precursor site in the Rift, flown to and found; its guardian pylons waking with the lance, Riftborn-strong, and
   shot down, each leaving a tonne of Nullite or Voidglass; its vault sealed until all but one structure is surveyed;
   then opened: Precursor Relics set out, its find, always a lodestone (and its own Precursor blueprint, if it rolls
   one); the guardian pair it calls; the data at three times a ruin field's; the map's card; the record saved and back.
     node tests/emberreach_precursor_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8688), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-emberreach/www'), path.join(W, 'www'), {recursive: true});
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
	pg.on('console', m => { if (m.type() == 'error' && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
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
	f = await frame(pg, () => window.EmberDebug && EmberDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
	await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
	f = await frame(pg, () => window.EmberDebug && !EmberDebug.game.docked);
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
const view = f => f.evaluate(() => { const g = EmberDebug.game, W = g.wing, N = W && W.N;
	return {state: N && N.state, role: N && N.role, id: N && N.id, code: W && W.code, star: g.star.id, day: g.day, me: EmberDebug.s.p.slice(), hull: g.pcs.hull + g.pcs.shield, members: g.npcs.filter(n => n.member != null).map(n => ({seat: n.member, name: n.name, p: n.s.p.slice()})), wnpcs: g.npcs.filter(n => n.wingNpc).map(n => ({id: n.id, dead: n.cs.dead, role: n.role})), end: W && W.end && W.end.why} });
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const A = await pilot(await br.newContext({viewport: {width: 1000, height: 650}}), false, 0);
		/* a Precursor site in the Rift, on a world this ship can land on */
		const where = await A.f.evaluate(() => {
			const G = EmberGalaxy, hull = EmberShips.hull(EmberDebug.game.P.ship.model); G.realm('rift');
			try {
				for (const k of G.starsNear(20, 10, 0, 8).sort((a, b) => a.d - b.d)) {
					if (k.kind != 'star') continue;
					const f = EmberSites.sitesAt(k, 0, {}).find(x => x.kind == 'precursor'); if (!f) continue;
					const w = G.system(k).planets.find(p => p.name == f.world);
					if (EmberLanding.canLand(hull, w).ok && w.g < 1) return {id: k.id, site: f.id, world: f.world};
				}
			} finally { G.realm('normal') }
			return null;
		});
		ok('0. a Precursor site in the Rift, on a world this ship can land on', !!where, where);
		await A.f.evaluate(id => { EmberGalaxy.realm('rift'); const k = EmberGalaxy.lookup(id, null); EmberRaids.under = () => false; EmberDebug.go(k) }, where.id);
		A.f = await frame(A.pg, id => EmberDebug.game.star.id == id && (EmberDebug.gsites || []).length > 0, 80, where.id);
		const s0 = await A.f.evaluate(() => ({sites: EmberDebug.gsites.map(g => g.x.id), names: EmberDebug.gsites.map(g => g.name)}));
		const gi = s0.sites.indexOf(where.site);
		ok('1. the system\'s Precursor site is there in flight', gi >= 0 && s0.names[gi] == 'Precursor site', s0);
		const over = (c, h, pk) => A.f.evaluate(([gi, c, h, pk]) => { const G0 = EmberDebug.gsites[gi], pc = pk ? G0.pieces.find(p => p.key == pk) : null, a = EmberDebug.gsAt(G0, c, pc), s = EmberDebug.s;
			s.p = a.pos.map((v, i) => v + a.up[i] * h); s.v = EmberFlight.frameAt(EmberScene.worldFrame(G0.body), s.p).v; s.q = EmberScene.lookRotation(a.rot.slice(0, 3), a.up); if (EmberDebug.game.cruise) EmberDebug.game.cruise.on = false }, [gi, c, h, pk]);
		const rec = () => A.f.evaluate(id => EmberExplore.siteRec(EmberDebug.game.P, EmberDebug.game.star.id, id), where.site);
		await A.f.evaluate(() => { const c = EmberDebug.game.pcs; c.hullMax = c.hull = 1e8; c.shieldMax = c.shield = 1e8 });   /* (the lances would end the test before it began) */
		await over([0, 0], 900);
		A.f = await frame(A.pg, gi => EmberDebug.navList().some(t => t.kind == 'groundsite') && EmberDebug.game.npcs.filter(n => n.warden && n.warden.g == EmberDebug.gsites[gi] && n.warden.awake).length == EmberDebug.gsites[gi].Lo.wardens.length, 80, gi);
		const py = await A.f.evaluate(gi => { const g = EmberDebug.game, G0 = EmberDebug.gsites[gi], ps = g.npcs.filter(n => n.warden && n.warden.g == G0);
			return {n: ps.length, want: G0.Lo.wardens.length, pylon: ps.every(n => n.warden.pylon && /^Guardian pylon/.test(n.name)), lance: ps.every(n => n.cs.load.guns.length && n.cs.load.guns.every(x => x.kind == 'lance')), hull: ps.map(n => n.cs.hullMax), dmgK: ps.map(n => n.cs.dmgK), foe: ps.every(n => n.foe === EmberDebug.ME)} }, gi);
		ok('2. found by coming near; its guardian pylons (2 to 4) wake: lances, Riftborn-strong, turned on you', py.n == py.want && py.n >= 2 && py.n <= 4 && py.pylon && py.lance && py.hull.every(h => h == 2100) && py.dmgK.every(k => k == 2.2) && py.foe, py);
		/* shot down: a tonne of Nullite or Voidglass each */
		const c0 = await A.f.evaluate(() => EmberDebug.game.cans.length);
		await A.f.evaluate(gi => { const g = EmberDebug.game, G0 = EmberDebug.gsites[gi]; for (const n of g.npcs.filter(n => n.warden && n.warden.g == G0 && !n.cs.dead)) EmberDebug.destroyed(n, true); }, gi);
		const dropped = await A.f.evaluate(([gi, c0]) => { const g = EmberDebug.game, G0 = EmberDebug.gsites[gi]; return {goods: g.cans.slice(c0).map(c => c.good || c.name || (c.cargo && c.cargo[0] && c.cargo[0].good)), n: G0.Lo.wardens.length} }, [gi, c0]);
		const rd = await rec();
		ok('3. shot down, each pylon leaves a tonne of Nullite or Voidglass, and stays down for the season', dropped.goods.filter(x => x == 'Nullite' || x == 'Voidglass').length >= dropped.n && rd.w == (1 << dropped.n) - 1, {dropped, rd});
		/* landing on the vault's plaza before the site is read: sealed */
		const pl = await A.f.evaluate(gi => { const G0 = EmberDebug.gsites[gi], V = G0.Lo.vault, pz = G0.Lo.plazas.find(p => p.n == V.plaza); return {c: [pz.c[0] + pz.r * 0.3, pz.c[1]], r: pz.r} }, gi);
		const low = await A.f.evaluate(() => EmberLanding.lowest(EmberShips.hull(EmberDebug.game.P.ship.model), true, 0).d);
		await A.f.evaluate(() => { EmberDebug.gear = true });
		await over(pl.c, low - 0.05);
		A.f = await frame(A.pg, () => !!EmberDebug.landed, 40); await sleep(2500);
		const sealed = await A.f.evaluate(gi => { const g = EmberDebug.game, G0 = EmberDebug.gsites[gi], r = EmberExplore.siteRec(g.P, g.star.id, G0.x.id); return {landed: !!EmberDebug.landed, vaultT: g.vaultT, b: r.b, said: g.sealSaid == G0.x.id, seal: EmberSites.sealed(G0.x, G0.Lo, r.b)} }, gi);
		ok('4. landed on its plaza while the site is unread, the vault stays sealed (and says how many structures are left)', sealed.landed && sealed.vaultT == 0 && !(sealed.b & 128) && sealed.said && sealed.seal.sealed && sealed.seal.left >= 1, sealed);
		/* survey all but one structure (with K, in range) */
		await A.f.evaluate(() => { EmberDebug.game.landed = null; EmberDebug.gear = false }); await over(pl.c, 120); await sleep(600);
		const keys = await A.f.evaluate(gi => { const G0 = EmberDebug.gsites[gi]; return G0.Lo.structs.slice(0, G0.Lo.structs.length - 1).map(st => G0.pieces.find(p => p.struct === st).key) }, gi);
		for (const k of keys) for (let tries = 0; tries < 4; tries++) {
			const h = await A.f.evaluate(([gi, k]) => Math.min(40, EmberDebug.gsites[gi].pieces.find(p => p.key == k).struct.h) / 2 + 30, [gi, k]);
			await over(null, h, k); await sleep(120);
			const sc = await A.f.evaluate(([gi, k]) => { const g = EmberDebug.game, G0 = EmberDebug.gsites[gi], pc = G0.pieces.find(p => p.key == k), t = EmberDebug.gsParts().find(x => x.pc == pc); if (t) { EmberDebug.setTarget(t); EmberDebug.scanNow() } return {k, t: !!t, type: pc.struct.type, h: pc.struct.h, r: pc.r, landed: !!EmberDebug.landed, b: EmberExplore.siteRec(g.P, g.star.id, G0.x.id).b, msg: (g.msgs || []).slice(-1).map(m => m.text || m)} }, [gi, k]);
			if (process.env.DBG) console.log(JSON.stringify(sc));
			if (await A.f.evaluate(([gi, k]) => { const g = EmberDebug.game, G0 = EmberDebug.gsites[gi], pc = G0.pieces.find(p => p.key == k); return (EmberExplore.siteRec(g.P, g.star.id, G0.x.id).b & EmberSites.BITS.struct(pc.struct.n)) != 0 }, [gi, k])) break;
		}
		const read = await A.f.evaluate(gi => { const g = EmberDebug.game, G0 = EmberDebug.gsites[gi], r = EmberExplore.siteRec(g.P, g.star.id, G0.x.id); return EmberSites.sealed(G0.x, G0.Lo, r.b) }, gi);
		ok('5. with all but one of its structures surveyed, the seal lifts', !read.sealed, read);
		/* now landed on the plaza for 20 s: it opens */
		await over(pl.c, low - 0.05);
		A.f = await frame(A.pg, () => !!EmberDebug.landed, 40);
		const before = await A.f.evaluate(() => ({cans: EmberDebug.game.cans.length, bps: (EmberDebug.game.P.blueprints || []).length, arts: (EmberDebug.game.P.artifacts || []).length}));
		A.f = await frame(A.pg, id => (EmberExplore.siteRec(EmberDebug.game.P, EmberDebug.game.star.id, id).b & 128) != 0, 300, where.site);
		const vt = await A.f.evaluate(([gi, b]) => { const g = EmberDebug.game, G0 = EmberDebug.gsites[gi], c = EmberSites.vaultCache(G0.x), bp = EmberOutfit.precursorFrom(EmberGalaxy.rng(c.preBp), EmberSites.SURVEY.pre.bp), P = g.P, mine = (P.artifacts || []).filter(a => a.s.endsWith('|' + G0.x.id));
			return {tons: c.tons, cans: g.cans.length - b.cans, goods: [...new Set(g.cans.slice(b.cans).map(c => c.good || c.name || (c.cargo && c.cargo[0] && c.cargo[0].good)))], bp: !!bp, bps: (P.blueprints || []).length - b.bps, lode: mine.find(a => a.k == 'lodestone'), find: mine.find(a => a.n == 'v'), name: (() => { const l = mine.find(a => a.k == 'lodestone'); return l && EmberArtifacts.nameOf(l) })(), wave: g.vaultWave && {after: g.vaultWave.t - g.t, site: !!g.vaultWave.site}} }, [gi, before]);
		ok('6. landed on its plaza for 20 s, the vault opens: its Precursor Relics set out (3-6 t)', vt.cans == vt.tons && vt.tons >= 3 && vt.tons <= 6 && vt.goods.length == 1 && vt.goods[0] == 'Precursor Relics', vt);
		ok('7. always a lodestone, besides its find; and a Precursor blueprint if it rolls one', vt.lode && vt.lode.v == 4000 && vt.lode.p == 1 && vt.find && vt.find.p == 1 && vt.bps <= 1 && (vt.bp ? vt.bps <= 1 : vt.bps == 0), vt);
		/* the guardian pair */
		ok('8a. opening it calls a guardian pair, 40-60 s later', vt.wave && vt.wave.site && vt.wave.after > 30 && vt.wave.after <= 60, vt.wave);
		await A.f.evaluate(() => { const g = EmberDebug.game; g.vaultWave.t = g.t });
		A.f = await frame(A.pg, () => EmberDebug.game.npcs.filter(n => /^Vault guardian/.test(n.name || '') && !n.cs.dead).length >= 2, 40);
		const pair = await A.f.evaluate(gi => { const ns = EmberDebug.game.npcs.filter(n => /^Vault guardian/.test(n.name || '')), want = EmberSites.guardians(EmberDebug.gsites[gi].x); return {n: ns.length, ships: ns.map(n => n.ship.id), want, rift: ns.every(n => n.ship.dmgK == 2.2)} }, gi);
		ok('8b. the pair comes: Precursor craft, Riftborn-strong', pair.n == 2 && pair.ships.join() == pair.want.join() && pair.rift, pair);
		/* the data: three times */
		const data = await A.f.evaluate(id => { const g = EmberDebug.game, G0 = EmberDebug.gsites.find(x => x.x.id == id), r = EmberExplore.siteRec(g.P, g.star.id, id), u = EmberExplore.unsold(g.P).find(x => x.kind == 'site'); return {su: u && u.su, want: EmberSites.dataWorth(G0.x, r.b) * (r.f ? 2.5 : 1), plain: EmberSites.dataWorth(Object.assign({}, G0.x, {kind: 'field'}), r.b) * (r.f ? 2.5 : 1)} }, where.site);
		ok('9. its data sells at three times a ruin field\'s', data.su > 0 && Math.abs(data.su - data.want) < 1 && Math.abs(data.want - 3 * data.plain) < 1, data);
		const mapLine = await A.f.evaluate(id => { const M = EmberMap.create(); M.player = EmberDebug.game.P; M.day = EmberDebug.game.day; return M.describe(EmberGalaxy.lookup(id, null)).surface }, where.id);
		ok('10. the star map\'s card lists it: "a Precursor site (its world)"', /a Precursor site \(/.test(mapLine || '') && mapLine.includes(where.world), mapLine);
		const round = await A.f.evaluate(() => { const P = EmberDebug.game.P, back = EmberSave.unpackPlayer(JSON.parse(JSON.stringify(EmberSave.packPlayer(P)))); return JSON.stringify(back.explore.site) == JSON.stringify(P.explore.site) && JSON.stringify(back.artifacts) == JSON.stringify(P.artifacts) });
		ok('11. the site\'s record, the lodestone and the find are saved and come back', round);
		ok('12. no errors', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
