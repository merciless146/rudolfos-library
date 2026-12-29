/* Rifthelm's orbital cover, the map's assaults and their news, in Chromium (Playwright) (0.9.32; docs/plan-flashpoint.md,
   Part 5, item 8): a power's bulletin board offers "orbital cover for the assault on <world>" and it is taken; the star map
   marks the assault (ringed: your cover) and its star's panel tells of it; in the fight, the enemy's ships turn on you, the
   HUD's panel shows the cover's mark and time, the orbit held past the mark for 2 minutes finishes it (+12 war effort, paid);
   the news of the assault's end on arriving; the war office lists it; low-power mode and German; no errors.
     node tests/rifthelm_cover_browser_t.js [PORT] [a folder for pictures] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8886), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhcv-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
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
async function frame(pg, test, tries) {
	const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) }
	return fr();
}
const SHOTS = process.argv[3] || null;
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const pg = await (await br.newContext({viewport: {width: 1000, height: 640}})).newPage();
		pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html#debug`);
		const shot = async n => { if (SHOTS) await pg.screenshot({path: path.join(SHOTS, n + '.png')}) };
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		const until = async (test, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(150)) { const v = await f.evaluate(test); if (v) return v } return null };
		/* an assault on its first day with the pilot's own power on one side (its people's language understood), and that
		   power's capital: docked there that day */
		const a = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, A = RiftAssaults; g.settings.graphics.autoRes = false; g.settings.graphics.power = 'off';
			for (let d = Math.floor(g.day) + 1; d < g.day + 300; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) {
				if (x.from != d || !RiftGalaxy.lookup(x.system, null) || (x.attacker != g.P.origin && x.defender != g.P.origin)) continue;
				const side = g.P.origin, foe = side == x.attacker ? x.defender : x.attacker, cap = RiftFactions.byId(side).star; g.day = d; g.P.rep[foe] = 0; D.go(cap); D.dock();
				return {id: x.id, day: d, world: x.world, system: x.system, side, foe, sg: side == x.attacker ? 1 : -1, end: A.endOf(x), docked: g.docked} }
			return null });
		ok('0. an assault, and the capital of the pilot\'s power, one of its sides, docked at that day', a && a.docked, a);
		await f.click('#port [data-screen="bulletin"]'); await sleep(300);
		const ad = await f.evaluate(() => { const e = document.querySelector('#port .pt-ad.pt-cover'); return e ? {text: e.textContent, first: document.querySelector('#port .pt-ad') == e} : null });
		ok('1. the bulletin board offers orbital cover for the assault, first', ad && ad.first && ad.text.includes('Orbital cover for the assault on ' + a.world) && /Hold 30% of the orbit or more for 2 min in the fight/.test(ad.text), ad);
		await shot('1-bulletin');
		await f.click('#port .pt-ad.pt-cover [data-act="accept"]'); await sleep(300);
		const m = await f.evaluate(() => { const g = RiftDebug.game, m = g.P.missions.find(x => x.type == 'cover'); return m ? {assault: m.assault, due: m.due, held: m.held, again: !!document.querySelector('#port .pt-ad.pt-cover [data-m="' + m.id + '"]')} : null });
		ok('2. taken: due the assault\'s last day, and not offered again', m && m.assault == a.id && m.due == a.end - 1 && m.held === 0 && !m.again, m);
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => !RiftDebug.game.docked);
		/* the map: the assault marked, ringed for your cover, its star's panel */
		await f.evaluate(() => { document.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyG', key: 'g', bubbles: true})); document.dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyG', key: 'g', bubbles: true})) });
		await until(() => RiftDebug.game.mapOpen && RiftDebug.map.ready, 20000);
		const mp = await f.evaluate(id => { const M = RiftDebug.map, x = (M.assaults || []).find(q => q.id == id); if (!x) return {n: (M.assaults || []).length}; M.focus = x.at.slice(); M.D = 30; M.sel = x.star; M.info = null; const i = M.describe(x.star); return {n: M.assaults.length, cover: x.cover, open: x.open, lines: i.assault} }, a.id);
		await sleep(600);
		const hit = await f.evaluate(id => { const M = RiftDebug.map; return M.hits.some(h => h.kind == 'star' && M.assaults.some(q => q.id == id && q.star == h.s)) }, a.id);
		ok('3. the map marks it (under way, your cover), and its star\'s panel tells of it', mp.open && mp.cover && mp.lines && /^Assault on .+: the .+ attacks? · your cover$/.test(mp.lines[0]) && /^Day 1 of 3 · hulls 100% \/ 100% · orbit /.test(mp.lines[1]) && hit, mp);
		await shot('2-map');
		await f.evaluate(() => { RiftDebug.map.lowPower = true }); await sleep(300); await shot('3-map-low');
		await f.evaluate(() => { RiftDebug.map.lowPower = false; RiftDebug.game.mapOpen = false });
		/* to it, and in the fight */
		const there = await f.evaluate(d => { const D = RiftDebug, g = D.game, star = RiftGalaxy.lookup(d.system, null); g.day = d.day; D.go(star); return !!g.as && g.as.a.id == d.id }, a);
		await f.evaluate(() => { const D = RiftDebug, g = D.game, S = g.as.S, p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]), d = S.c.map((v, i) => v - p[i]), l = Math.hypot(...d); D.s.p = p; D.s.v = [0, 0, 0]; D.s.q = RiftScene.lookRotation(d.map(v => v / l), S.up); g.throttle = 0; g.nav = g.as.tgt });
		const fl = await until(() => { const g = RiftDebug.game, n = g.npcs.filter(x => x.asn); if (!n.length) return null; const En = RiftEncounters, side = g.P.missions.find(x => x.type == 'cover').issuer; return {foes: n.filter(x => x.faction != side).every(x => En.hostile(g.P, x)), friends: n.filter(x => x.faction == side).every(x => !En.hostile(g.P, x)), c: g.as.c, hud: RiftDebug.asHud().cover} }, 15000);
		ok('4. in the fight: the enemy\'s ships there turn on you, your side\'s don\'t; the HUD\'s panel has the cover\'s mark and its 2 minutes', there && fl && fl.foes && fl.friends && fl.hud && fl.hud.at == 0.3 * a.sg && fl.hud.left == 120 && fl.hud.on == (fl.c * a.sg >= 0.3), {there, fl});
		/* the orbit past the mark, then 2 minutes of it (stepped), the pilot kept out of the shooting */
		await f.evaluate(sg => { RiftEncounters.hostile = () => false; const g = RiftDebug.game; g.as.c = 0.45 * sg }, a.sg);
		await sleep(1500); await shot('4-hud');
				const held = await f.evaluate(sg => { const D = RiftDebug, g = D.game, m = g.P.missions.find(x => x.type == 'cover'); let half = null; for (let i = 0; i < 130 && g.P.missions.includes(m); i++) { g.as.c = 0.45 * sg; D.asStep(1); if (i == 59) half = D.asHud().cover } return {left: g.P.missions.some(x => x.type == 'cover'), half, said: g.msgs.map(x => x.text).filter(t => /^Orbital cover held over |^Mission complete: Orbital cover/.test(t)), ev: g.P.warEvents.slice(-3)} }, a.sg);
		ok('5. held past the mark for 2 minutes: done, told, paid, and +12 war effort for its side', !held.left && held.half && held.half.on && held.half.left > 55 && held.half.left < 65 && held.said.length == 2 && held.ev.some(e => e.effort == 12 && e.side == a.side && e.system == a.system), held);
		/* the news of its end on arriving (the assault is kept: you were there), and the war office */
		const news = await f.evaluate(d => { const D = RiftDebug, g = D.game; g.day = d.end; D.go(RiftFactions.byId(d.side).star); g.msgs.length = 0; D.asReport(d.end - 1); return g.msgs.map(m => m.text) }, a);
		ok('6. arriving after it ended, the news tells how', news.length >= 1 && news.some(t => t.startsWith('News: the ') && t.includes(' won the assault on ') && t.includes(a.world)), news);
		const none = await f.evaluate(d => { const D = RiftDebug, g = D.game; g.msgs.length = 0; D.asReport(d.end); return g.msgs.length }, a);
		ok('7. and only once (nothing new since)', none == 0, none);
		await f.evaluate(() => RiftDebug.dock()); await sleep(300);
		await f.click('#port [data-screen="contacts"]'); await sleep(300);
		const wo = await f.evaluate(w => { const h = [...document.querySelectorAll('#port h2')].find(x => x.textContent == 'Assaults'); if (!h) return null; const rows = [...document.querySelectorAll('#port .pt-front')].map(x => x.textContent); return rows.filter(t => t.includes(w)) }, a.world);
		ok('8. the war office lists the assault and how it ended', wo && wo.length == 1 && /(won|lost)$/.test(wo[0]) && /Won|Lost/.test(wo[0]), wo);
		await shot('5-war-office');
		/* the map's line of an ended one; German */
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => !RiftDebug.game.docked);
		await f.evaluate(() => { RiftI18n.setLang('de'); document.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyG', key: 'g', bubbles: true})); document.dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyG', key: 'g', bubbles: true})) });
		await until(() => RiftDebug.game.mapOpen, 5000);
		const ended = await f.evaluate(id => { const M = RiftDebug.map, x = (M.assaults || []).find(q => q.id == id); if (!x) return null; M.focus = x.at.slice(); M.D = 30; M.sel = x.star; M.info = null; return {open: x.open, lines: M.describe(x.star).assault} }, a.id);
		await sleep(500); await shot('6-map-ended-de');
		ok('9. on the map, once it has ended: a grey cross, and its star\'s panel says who won', ended && !ended.open && /ended day/.test(ended.lines[0]) && /^Won by the /.test(ended.lines[1]), ended);
		ok('10. the panel\'s COVER in every language', await f.evaluate(() => RiftI18n.LANGS.filter(l => l[0] != 'en').every(([c]) => { RiftI18n.setLang(c); return RiftI18n.T('COVER') != 'COVER' })));
		await f.evaluate(() => RiftI18n.setLang('en'));
		const real = errs.filter(e => !/focus-without-user-activation/.test(e));
		ok('11. no errors', !real.length, real);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e)) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
