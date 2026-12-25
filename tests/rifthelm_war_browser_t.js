/* Rifthelm's war fights, in Chromium (Playwright) (0.7.8): arriving in a contested system on a day of a battle
   puts upwards of 40 ships ahead, in their groups and spread over many km; the game keeps running with them all
   fighting; a wave of reinforcements drops out of hyperspace with its flash and its message; ships die; no errors.
     node tests/rifthelm_war_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8698), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erwar-'));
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

(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const pg = await open(await br.newContext({viewport: {width: 900, height: 600}}), 'debug');
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		/* a war system on a day of a battle (the pilot kept out of it) */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, En = RiftEncounters, F = RiftFactions, G = RiftGalaxy; En.hostile = () => false;
			for (const w of F.wars()) for (const sys of w.systems) for (let d = Math.floor(g.day); d < g.day + 400; d++) {
				const star = G.lookup(sys.star.id, null); if (!star) continue;
				const v = g.visits, f = En.warFight(star, d, g.P, v);
				if (!f || f.size != 'battle') continue;
				g.day = d + 0.5; D.go(star);
				const W = g.fight, war = g.npcs.filter(n => n.fight), sides = {};
				for (const n of war) sides[n.faction] = (sides[n.faction] || 0) + 1;
				const c = W && W.centre, span = c ? Math.max(...war.map(n => Math.hypot(...n.s.p.map((x, i) => x - c[i])))) : 0;
				return {size: W && W.f.size, n: war.length, sides, span: Math.round(span), ahead: c ? Math.round(Math.hypot(...c.map((x, i) => x - D.s.p[i]))) : 0, said: g.msgs.map(m => m.text).filter(t => /^A battle between/.test(t)), cap: war.filter(n => n.ship.size == 'Capital').length, gimbal: war.every(n => n.cs.load.guns.every(x => x.mount != 'fixed' || RiftCombat.WEAPONS[x.kind].charge || RiftCombat.WEAPONS[x.kind].homing)), t: g.t};
			}
			return null;
		});
		ok('1. a battle on arrival: upwards of 40 ships, both sides, spread over many km ahead, and the HUD says so', A && A.size == 'battle' && A.n >= 40 && Object.keys(A.sides).length == 2 && A.span > 6000 && A.ahead > 15000 && A.said.length == 1, A);
		/* (the owner, 2026-12-25) a navigation target by its size, and cruise goes to it */
		const N = await f.evaluate(() => { const D = RiftDebug, g = D.game, t = D.navList().filter(x => x.kind == 'fight'), T = t[0]; g.nav = T; g.tgt = null; return {n: t.length, name: T && T.name, r: T && T.radius, list: g.fight.alive} });
		ok('1b. it is one of the navigation targets, named a battle and whose', N.n == 1 && /^Battle: .+ – .+/.test(N.name), N);
		ok('2. its fleets\' lasers and gatlings are gimballed', A && A.gimbal);
		/* twenty seconds of it, as it runs */
		const t0 = Date.now(), g0 = await f.evaluate(() => RiftDebug.game.t);
		await sleep(20000);
		const B = await f.evaluate(() => { const g = RiftDebug.game; return {t: g.t, shots: g.shots.length, hit: g.npcs.filter(n => n.fight && (n.cs.shield < n.cs.shieldMax || n.cs.hull < n.cs.hullMax)).length, dead: g.npcs.filter(n => n.fight && n.cs.dead).length} });
		console.log('  (20 s of a battle: ' + ((B.t - g0)).toFixed(1) + ' s of game time, ' + B.shots + ' shots in the air, ' + B.hit + ' ships hit, ' + B.dead + ' down)');
		ok('3. the game keeps running with them all fighting: shots in the air and ships hit', B.t - g0 > 5 && B.shots > 10 && B.hit >= 5, Object.assign({wall: (Date.now() - t0) / 1000, game: +(B.t - g0).toFixed(1)}, B));
		/* the first wave, due now */
		const C = await f.evaluate(() => { const g = RiftDebug.game, W = g.fight, before = g.npcs.length, booms = g.booms.length, w = W.f.waves[0]; W.t0 = g.t - w.at - 0.1;
			for (const n of g.npcs.filter(n => n.fight && n.faction == w.side).slice(15)) n.cs.dead = true;   /* thinned, so the wave has room */
			return {before, booms, k: w.ships.length, side: w.side} });
		await sleep(1500);
		const D2 = await f.evaluate(k => { const g = RiftDebug.game; return {after: g.npcs.length, jumped: g.npcs.filter(n => n.jumped).length, flash: g.booms.some(b => b.col[2] == 1), said: g.msgs.map(m => m.text).filter(t => /^Reinforcements: /.test(t)), next: g.fight.next} }, C.k);
		ok('4. reinforcements drop out of hyperspace: the wave\'s ships, a blue-white flash, and the HUD says so', D2.jumped == C.k && D2.after == C.before + C.k && D2.said.length == 1 && D2.next == 1, Object.assign({}, C, D2));
		ok('5. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e)) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
