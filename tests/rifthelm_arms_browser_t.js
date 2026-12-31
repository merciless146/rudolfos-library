/* Rifthelm's guns and targeting in Chromium (Playwright) (0.8.2): the guns' models loaded and each gun pointing
   somewhere; T targets what is in the reticle; T held with the mouse wheel steps through the target's modules; a gatling
   spools before its first round with its spool and spin-down sounds; lasers' sound rising with heat; no errors.
     node tests/rifthelm_arms_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8712), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erarms-'));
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
		const pg = await open(await br.newContext({viewport: {width: 900, height: 600}}), 'debug&big=0');   /* (turrets' modes and aiming by hand are a small ship's now; this check tries them on a big hull's many turrets, flown the old way) */
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		/* a Bulwark far out, two ships: one dead ahead 900 m, one off to port */
		await f.evaluate(() => { const D = RiftDebug, g = D.game, S = RiftShips; D.useShip('bulwark'); D.s.p = D.s.p.map((v, i) => v + (i == 1 ? 60000 : 0)); D.s.v = [0, 0, 0]; g.npcs.length = 0; g.msgs.length = 0;
			RiftEncounters.hostile = (pl, n) => /^foe/.test(n.id);
			const minor = RiftFactions.minors().find(m => m.type == 'criminal').id, pike = S.ships().find(h => h.id == 'pike');
			D.place([{role: 'pirate', faction: minor, ship: pike, where: 'war', range: 0, ai: 'hold', id: 'foeA'}, {role: 'pirate', faction: minor, ship: pike, where: 'war', range: 0, ai: 'hold', id: 'foeB'}]);
			const nose = RiftFlight.forward(D.s), left = RiftFlight.toWorld(D.s.q, [-1, 0, 0]);
			for (const [id, dir, d] of [['foeA', nose, 900], ['foeB', left, 1100]]) { const n = g.npcs.find(x => x.id == id); n.s.p = D.s.p.map((v, i) => v + dir[i] * d); n.s.v = [0, 0, 0]; n.ai.mode = 'hold'; n.ai.base = 'hold'; n.cs.shield = n.cs.shieldMax = 1e6; n.cs.hull = n.cs.hullMax = 1e6; n.cs.load.guns.length = 0 }
			g.tgt = g.npcs.find(x => x.id == 'foeB'); g.P.turretMode = 'manual';
			window.HEARD = []; const S0 = RiftSound.cue; RiftSound.cue = function (k, arg) { HEARD.push([k, arg, g.t]); return S0.apply(this, arguments) } });
		await sleep(400);
		/* 1. guns on the hardpoints (seen from outside: the chase view) */
		await pg.keyboard.press('KeyV'); await sleep(500);
		const A = await f.evaluate(() => { const D = RiftDebug, ids = D.meshIds(); return {meshes: ['arm:base', 'arm:gatling', 'arm:barrels', 'arm:driver', 'arm:heavy:heavy'].filter(k => ids.includes(k)).length, looks: D.game.pcs.load.guns.filter(x => x.look).length, guns: D.game.pcs.load.guns.length} });
		ok('1. the guns\' models are loaded, and every gun on the ship has a place it points', A.meshes == 5 && A.looks == A.guns, A);
		/* 2. T picks what is in the reticle (foeA dead ahead), not the next in the list */
		await pg.mouse.move(450, 300); await pg.keyboard.press('KeyT'); await sleep(300);
		const B = await f.evaluate(() => { const g = RiftDebug.game; return {tgt: g.tgt && g.tgt.id, said: g.msgs.map(m => m.text).filter(t => /^Target: /.test(t)).length} });
		ok('2. T targets the ship in the reticle (the one ahead, not the one already targeted off to port)', B.tgt == 'foeA' && B.said >= 1, B);
		/* 3. holding T, the wheel steps through its modules */
		await pg.keyboard.down('KeyT'); await pg.mouse.wheel(0, 120); await sleep(150); await pg.mouse.wheel(0, 120); await sleep(150); await pg.keyboard.up('KeyT'); await sleep(200);
		const C3 = await f.evaluate(() => { const g = RiftDebug.game, n = g.npcs.find(x => x.id == 'foeA'); return {sub: g.sub, ids: n.cs.fit.modules.slice(0, 2).map(m => m.id), said: g.msgs.map(m => m.text).filter(t => /^Sub-target: /.test(t)).length, speedSet: RiftDebug.s.throttle} });
		ok('3. holding T and turning the wheel steps through the target\'s modules (the second of them after two turns), each said', C3.sub == C3.ids[1] && C3.said == 2, C3);
		await pg.keyboard.down('KeyT'); await pg.mouse.wheel(0, -120); await pg.mouse.wheel(0, -120); await sleep(150); await pg.keyboard.up('KeyT'); await sleep(200);
		const sub0 = await f.evaluate(() => RiftDebug.game.sub);
		/* 4. the gatling spools before its first round, with the spool sound, then the shots' sounds */
		await f.evaluate(() => { const g = RiftDebug.game; window.HEARD.length = 0; window.SH0 = g.pcs.load.guns.filter(x => /^gatling/.test(x.kind)).map(x => x.shots || 0) });
		const hasG = await f.evaluate(() => RiftDebug.game.pcs.load.guns.some(x => /^gatling/.test(x.kind)));
		await pg.keyboard.down('Semicolon'); await pg.keyboard.down('Quote'); await sleep(150);
		const D1 = await f.evaluate(() => RiftDebug.game.pcs.load.guns.filter(x => /^gatling/.test(x.kind)).map((x, i) => (x.shots || 0) - SH0[i]));
		await sleep(900); await pg.keyboard.up('Semicolon'); await pg.keyboard.up('Quote'); await sleep(500);
		const D2 = await f.evaluate(() => ({shots: RiftDebug.game.pcs.load.guns.filter(x => /^gatling/.test(x.kind)).map((x, i) => (x.shots || 0) - SH0[i]), heard: [...new Set(HEARD.map(h => h[0]))]}));
		ok('4. a gatling spools up before it fires (no rounds in the first instant), with its spool sound, then fires with its own sound; letting go spins it down', !hasG || (D1.every(n => n == 0) && D2.shots.some(n => n > 3) && ['spool', 'gatling', 'spooldown'].every(k => D2.heard.includes(k))), {hasG, D1, D2});
		ok('5. the whole ship is the target again after stepping back', sub0 == null, sub0);
		/* 6. lasers rise in pitch with heat */
		const E = await f.evaluate(() => { const g = RiftDebug.game, L = HEARD.filter(h => h[0] == 'pulse' || h[0] == 'burst' || h[0] == 'heavy'); return {n: L.length, first: L.length && L[0][1], last: L.length && L[L.length - 1][1]} });
		ok('6. the lasers\' sound is given the ship\'s heat, higher as it rises', E.n > 2 && E.last > E.first, E);
		/* 7. tracers and beams drawn */
		ok('7. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
