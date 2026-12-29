/* Rifthelm's ruin fields on the ground, in Chromium (Playwright) (0.7.2, docs/plan-rifthelm-sites.md L4.2): a
   ruin field near home, flown to; not a target until found, then found by coming near; drawn, its plazas level; a
   structure surveyed by hovering over it for 8 s, another at once with K; the vault opened by landing on its plaza
   for 20 s, its cache of Artefacts set out; the site data worth what sites.js says, and the record saved and back.
   (0.7.4, L4.3) The vault's find. (0.7.3, L4.2b) Its wardens: waking as you come low and near, firing; shot down, down for the season (not back when
   you return), their remains surveyed; the vault's second wave of sentinels.
     node tests/rifthelm_ruins_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8678), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'eru-'));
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
	pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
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
	await f.evaluate(() => { RiftRivals.RV.hunt.odds = 0 });   /* (no relic hunters on its plaza: rifthelm_rivals_browser_t.js) */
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
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const A = await pilot(await br.newContext({viewport: {width: 1000, height: 650}}), false, 0);
		/* a ruin field near home, on a world this ship can land on */
		const where = await A.f.evaluate(() => {
			const g = RiftDebug.game, hull = RiftShips.hull(g.P.ship.model);
			for (const k of RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 40).sort((a, b) => a.d - b.d)) {
				if (k.kind != 'star' || !RiftGalaxy.system(k).planets.some(p => p.ruins)) continue;
				const f = RiftSites.sitesAt(k, 0, {}).find(x => x.kind == 'field'); if (!f) continue;
				const w = RiftGalaxy.system(k).planets.find(p => p.name == f.world);
				if (RiftLanding.canLand(hull, w).ok && w.g < 1) return {id: k.id, site: f.id, world: f.world};
			}
			return null;
		});
		ok('0. a ruin field near home, on a world this ship can land on', !!where, where);
		await A.f.evaluate(id => { const k = RiftGalaxy.lookup(id, null); RiftRaids.under = () => false; RiftDebug.go(k) }, where.id);
		A.f = await frame(A.pg, id => RiftDebug.game.star.id == id && (RiftDebug.gsites || []).length > 0, 80, where.id);
		const s0 = await A.f.evaluate(id => ({sites: RiftDebug.gsites.map(g => g.x.id), nav: RiftDebug.navList().some(t => t.kind == 'groundsite')}), where.site);
		ok('1. the system\'s ruin field is there, and not yet a target (not found)', s0.sites.includes(where.site) && !s0.nav, s0);
		/* coming within 1.5 km: sighted, found */
		const over = (gi, c, h, pk) => A.f.evaluate(([gi, c, h, pk]) => { const G0 = RiftDebug.gsites[gi], pc = pk ? G0.pieces.find(p => p.key == pk) : null, a = RiftDebug.gsAt(G0, c, pc), s = RiftDebug.s;
			s.p = a.pos.map((v, i) => v + a.up[i] * h); s.v = RiftFlight.frameAt(RiftScene.worldFrame(G0.body), s.p).v; s.q = RiftScene.lookRotation(a.rot.slice(0, 3), a.up); if (RiftDebug.game.cruise) RiftDebug.game.cruise.on = false }, [gi, c, h, pk]);
		const gi = s0.sites.indexOf(where.site);
		await over(gi, [0, 0], 900);
		A.f = await frame(A.pg, () => RiftDebug.navList().some(t => t.kind == 'groundsite'), 40);
		const found = await A.f.evaluate(() => { const g = RiftDebug.game, x = RiftDebug.gsites[0].x; return {rec: g.P.explore.site && Object.values(g.P.explore.site)[0], drawn: [...RiftDebug.meshIds()].filter(k => k.startsWith('gsite:')).length} });
		ok('2. coming near, it\'s sighted: found (a navigation target, its record begun) and drawn, piece by piece', found.rec && found.rec.b == 0 && found.drawn >= 5, found);
		/* (L4.2b) the wardens: at 900 m and near, they wake and fire */
		A.f = await frame(A.pg, gi => { const g = RiftDebug.game, G0 = RiftDebug.gsites[gi]; return g.npcs.filter(n => n.warden && n.warden.g == G0 && n.warden.awake).length == G0.Lo.wardens.length }, 80, gi);
		const wd = await A.f.evaluate(gi => { const g = RiftDebug.game, G0 = RiftDebug.gsites[gi], ws = g.npcs.filter(n => n.warden && n.warden.g == G0); return {n: ws.length, want: G0.Lo.wardens.length, awake: ws.every(n => n.warden.awake), foe: ws.every(n => n.foe === RiftDebug.ME), role: ws.every(n => n.role == 'sentinel')} }, gi);
		ok('2b. its wardens (2 or 3) stand on their towers, and wake as you come within 3 km and below 1.5 km, turning their lasers on you', wd.n == wd.want && wd.n >= 2 && wd.awake && wd.foe && wd.role, wd);
		await A.f.evaluate(gi => { const g = RiftDebug.game, G0 = RiftDebug.gsites[gi]; for (const n of g.npcs.filter(n => n.warden && n.warden.g == G0 && !n.cs.dead)) RiftDebug.destroyed(n, true); g.pcs.hull = g.pcs.hullMax }, gi);
		const down = await A.f.evaluate(gi => { const G0 = RiftDebug.gsites[gi], r = Object.values(RiftDebug.game.P.explore.site)[0]; return {w: r.w, ws: r.ws, season: RiftFactions.seasonOf(RiftDebug.game.day), want: (1 << G0.Lo.wardens.length) - 1} }, gi);
		ok('2c. shot down, the wardens are kept down for the season in the site\'s record', down.w == down.want && down.ws == down.season, down);
		/* away and back: they stay down */
		await over(gi, [0, 0], 9000); await sleep(800); await over(gi, [0, 0], 900); await sleep(800);
		const back = await A.f.evaluate(gi => RiftDebug.game.npcs.filter(n => n.warden && n.warden.g == RiftDebug.gsites[gi] && !n.cs.dead).length, gi);
		ok('2d. coming back the same season, the wardens are still down', back == 0, back);
		/* the plazas are level */
		const level = await A.f.evaluate(gi => { const G0 = RiftDebug.gsites[gi], b = G0.body, Lo = G0.Lo; return Lo.plazas.map(p => { const h = c => RiftTerrain.height(b, RiftDebug.gsAt(G0, c).up && (() => { const d = G0.dir, e = G0.e, n = G0.n, v = d.map((x, i) => x + e[i] * c[0] / b.radius + n[i] * c[1] / b.radius), l = Math.hypot(...v); return v.map(x => x / l) })()); return Math.abs(h(p.c) - h([p.c[0] + p.r * 0.8, p.c[1]])) }) }, gi);
		ok('3. its plazas are levelled into the ground (the height across each the same)', level.every(d => d < 0.01), level);
		/* hovering over a structure for 8 s */
		const pk = await A.f.evaluate(gi => RiftDebug.gsites[gi].pieces.find(p => p.struct && p.struct.type != 'warden').key, gi);
		const cans0 = await A.f.evaluate(() => RiftDebug.game.cans.length);
		for (let i = 0; i < 120; i++) {
			const pc = await A.f.evaluate(([gi, pk]) => { const G0 = RiftDebug.gsites[gi], pc = G0.pieces.find(p => p.key == pk); return Math.min(40, pc.struct.h) / 2 + 30 }, [gi, pk]);
			await over(gi, null, pc, pk);
			if (await A.f.evaluate(() => { const r = Object.values(RiftDebug.game.P.explore.site)[0]; return r.b != 0 })) break;
			await sleep(100);
		}
		const sv = await A.f.evaluate(([gi, pk]) => { const G0 = RiftDebug.gsites[gi], pc = G0.pieces.find(p => p.key == pk), r = Object.values(RiftDebug.game.P.explore.site)[0]; return {b: r.b, bit: RiftSites.BITS.struct(pc.struct.n), ton: RiftSites.structYield(G0.x, pc.struct.n).ton, cans: RiftDebug.game.cans.length} }, [gi, pk]);
		ok('4. hovering within 80 m of a structure for 8 s surveys it (its bit in the record; a tonne of Artefacts by it, if it held one)', sv.b == sv.bit && sv.cans - cans0 == (sv.ton ? 1 : 0), {sv, cans0});
		/* another, at once with K */
		const k = await A.f.evaluate(([gi, pk]) => { const G0 = RiftDebug.gsites[gi], pc = G0.pieces.find(p => p.struct && p.struct.type != 'warden' && p.key != pk); return pc && pc.key }, [gi, pk]);
		if (k) {
			await A.f.evaluate(([gi, k]) => { const G0 = RiftDebug.gsites[gi], pc = G0.pieces.find(p => p.key == k); return pc }, [gi, k]);
			const pc2 = await A.f.evaluate(([gi, k]) => { const G0 = RiftDebug.gsites[gi], pc = G0.pieces.find(p => p.key == k); return Math.min(40, pc.struct.h) / 2 + 30 }, [gi, k]);
			await over(gi, null, pc2, k); await sleep(100);
			const kk = await A.f.evaluate(([gi, k]) => { const G0 = RiftDebug.gsites[gi], pc = G0.pieces.find(p => p.key == k), t = RiftDebug.gsParts().find(x => x.pc == pc); RiftDebug.setTarget(t); RiftDebug.scanNow(); return {b: Object.values(RiftDebug.game.P.explore.site)[0].b, bit: RiftSites.BITS.struct(pc.struct.n)} }, [gi, k]);
			ok('5. K on a targeted structure in range surveys it at once', (kk.b & kk.bit) != 0, kk);
		} else ok('5. (one structure only)', true);
		/* (L4.2b) a warden's remains, surveyed with K */
		const wr = await A.f.evaluate(gi => { const G0 = RiftDebug.gsites[gi], pc = G0.pieces.find(p => p.struct && p.struct.type == 'warden'); return {key: pc.key, h: Math.min(40, pc.struct.h) / 2 + 30} }, gi);
		await over(gi, null, wr.h, wr.key); await sleep(100);
		const wrs = await A.f.evaluate(([gi, key]) => { const G0 = RiftDebug.gsites[gi], pc = G0.pieces.find(p => p.key == key), t = RiftDebug.gsParts().find(x => x.pc == pc); if (!t) return {t: false}; RiftDebug.setTarget(t); RiftDebug.scanNow(); return {t: true, name: t.name, b: Object.values(RiftDebug.game.P.explore.site)[0].b, bit: RiftSites.BITS.warden(pc.struct.n)} }, [gi, wr.key]);
		ok('5b. a warden\'s remains are a structure to survey (a target, K in range)', wrs.t && /remains/.test(wrs.name) && (wrs.b & wrs.bit) != 0, wrs);
		/* the vault: landed on its plaza for 20 s */
		const pl = await A.f.evaluate(gi => { const G0 = RiftDebug.gsites[gi], V = G0.Lo.vault, pz = G0.Lo.plazas.find(p => p.n == V.plaza); return {c: [pz.c[0] + pz.r * 0.3, pz.c[1]], r: pz.r} }, gi);
		const low = await A.f.evaluate(() => RiftLanding.lowest(RiftShips.hull(RiftDebug.game.P.ship.model), true, 0).d);
		await A.f.evaluate(() => { RiftDebug.gear = true });
		await over(gi, pl.c, low - 0.05);
		A.f = await frame(A.pg, () => !!RiftDebug.landed, 40);
		const cans1 = await A.f.evaluate(() => RiftDebug.game.cans.length), bps0 = await A.f.evaluate(() => (RiftDebug.game.P.blueprints || []).length);
		A.f = await frame(A.pg, () => (Object.values(RiftDebug.game.P.explore.site)[0].b & 128) != 0, 300);
		const vt = await A.f.evaluate(gi => { const G0 = RiftDebug.gsites[gi], c = RiftSites.vaultCache(G0.x); return {tons: c.tons, bp: !!c.bp, cans: RiftDebug.game.cans.length, bps: (RiftDebug.game.P.blueprints || []).length, landed: !!RiftDebug.landed} }, gi);
		ok('6. landed on its plaza for 20 s, the vault opens: its Artefacts set out as canisters (and a blueprint, if it held one)', vt.landed && vt.cans - cans1 == vt.tons && vt.bps - bps0 == (vt.bp ? 1 : 0), {vt, cans1, bps0});
		/* (L4.3) the vault's find */
		const art = await A.f.evaluate(gi => { const G0 = RiftDebug.gsites[gi], P = RiftDebug.game.P, f = RiftArtifacts.findAt(G0.x, 'v'), a = (P.artifacts || []).find(x => x.s.endsWith('|' + G0.x.id) && x.n == 'v'); return {want: f && f.k, got: a && a.k, name: a && RiftArtifacts.nameOf(a), m: a && a.m} }, gi);
		ok('6a. the vault always holds a find: into your records, named from its site' + (art.want == 'chart' ? ' (a star chart, read: its ruins marked)' : ''), art.got && art.got == art.want && /^the /.test(art.name) && (art.want != 'chart' || Array.isArray(art.m)), art);
		/* (L4.2b) the vault's second wave: half the time, 30-50 s after */
		const wave = await A.f.evaluate(gi => { const G0 = RiftDebug.gsites[gi], w = RiftSites.vaultWave(G0.x), g = RiftDebug.game; return {w, set: !!g.vaultWave, after: g.vaultWave ? g.vaultWave.t - g.t : 0} }, gi);
		if (wave.w) {
			const n0 = await A.f.evaluate(() => { const g = RiftDebug.game; g.vaultWave.t = g.t; return g.npcs.filter(n => n.role == 'sentinel' && !n.warden && !n.cs.dead).length });
			A.f = await frame(A.pg, n0 => RiftDebug.game.npcs.filter(n => n.role == 'sentinel' && !n.warden && !n.cs.dead).length > n0, 40, n0);
			const n1 = await A.f.evaluate(() => RiftDebug.game.npcs.filter(n => n.role == 'sentinel' && !n.warden && !n.cs.dead).length);
			ok('6b. this vault calls a second wave: due 30-50 s after it opened, sentinels come', wave.set && wave.after > 0 && wave.after <= 50 && n1 >= n0 + 2, {wave, n0, n1});
		} else ok('6b. this vault calls no second wave (half of them don\'t)', !wave.set, wave);
		/* the data */
		const data = await A.f.evaluate(gi => { const G0 = RiftDebug.gsites[gi], P = RiftDebug.game.P, r = Object.values(P.explore.site)[0], u = RiftExplore.unsold(P).find(x => x.kind == 'site'); return {su: u && u.su, want: RiftSites.dataWorth(G0.x, r.b) * (r.f ? 2.5 : 1), first: r.f} }, gi);
		ok('7. the site data is for sale to cartographers at what it\'s worth (4,000 SU, 800 a structure, 2,000 for the vault; ×2.5 a first)', data.su > 0 && Math.abs(data.su - data.want) < 1, data);
		const mapLine = await A.f.evaluate(id => { const M = RiftMap.create(); M.player = RiftDebug.game.P; M.day = RiftDebug.game.day; return M.describe(RiftGalaxy.lookup(id, null)).surface }, where.id);
		ok('7b. the star map\'s card lists the site you know: "On the ground: … a ruin field (its world)"', /On the ground: .*a ruin field \(/.test(mapLine || '') && mapLine.includes(where.world), mapLine);
		const round = await A.f.evaluate(() => { const P = RiftDebug.game.P, back = RiftSave.unpackPlayer(JSON.parse(JSON.stringify(RiftSave.packPlayer(P)))); return JSON.stringify(back.explore.site) == JSON.stringify(P.explore.site) });
		ok('8. the site\'s record is saved and comes back', round);
		ok('9. no errors', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
