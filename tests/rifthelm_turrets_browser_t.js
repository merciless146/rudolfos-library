/* Rifthelm's turrets in Chromium (Playwright) (0.7.9): flying a Bulwark (turrets on its flanks), the radial menu has
   Turrets, cycling Manual, Auto and Forward (said, and saved); on Auto its turrets fire by themselves at a hostile ship
   off its flank, the nose elsewhere; on Manual they hold their fire with no trigger; a fit saved before the change is
   moved onto the new hardpoints and what had no room refunded; no errors.
     node tests/rifthelm_turrets_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8708), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erturret-'));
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
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game; const before = D.radialItems(); D.useShip('bulwark'); D.s.p = D.s.p.map((v, i) => v + (i == 1 ? 60000 : 0)); g.npcs.length = 0; g.msgs.length = 0;
			const modes = []; for (let i = 0; i < 3; i++) { D.cycleTurrets(); modes.push(g.P.turretMode) }
			return {before: before.includes('turrets'), after: D.radialItems().includes('turrets'), modes, said: g.msgs.map(m => m.text).filter(t => /^Turrets /.test(t)).length, turrets: g.pcs.load.guns.filter(x => x.mount == 'turret').length} });
		ok('1. a ship with turrets has Turrets in the radial menu (a small first ship none); it cycles Auto, Forward, Manual, each said', !A.before && A.after && A.modes.join() == 'auto,forward,manual' && A.said == 3 && A.turrets >= 7, A);
		/* a hostile ship 1.2 km to port, the nose ahead: on Auto the turrets fire at it */
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, S = RiftShips, P = g.P; RiftEncounters.hostile = (pl, n) => n.id == 'foe';
			D.place([{role: 'pirate', faction: RiftFactions.minors().find(m => m.type == 'criminal').id, ship: S.ships().find(h => h.id == 'pike'), where: 'war', range: 0, ai: 'hold', id: 'foe'}]);
			const n = g.npcs.find(x => x.id == 'foe'), left = RiftFlight.toWorld(D.s.q, [-1, 0, 0]); n.s.p = D.s.p.map((v, i) => v + left[i] * 1200); n.s.v = [0, 0, 0]; n.ai.mode = 'hold'; n.ai.base = 'hold'; n.cs.shield = n.cs.shieldMax = 1e6; n.cs.hull = n.cs.hullMax = 1e6;
			P.turretMode = 'manual'; window.HP0 = n.cs.shield; return {mode: P.turretMode} });
		await sleep(2000);
		const C1 = await f.evaluate(() => { const n = RiftDebug.game.npcs.find(x => x.id == 'foe'); return {hit: HP0 - n.cs.shield} });
		await f.evaluate(() => { RiftDebug.game.P.turretMode = 'auto'; window.HP1 = RiftDebug.game.npcs.find(x => x.id == 'foe').cs.shield });
		await sleep(2500);
		const C2 = await f.evaluate(() => { const g = RiftDebug.game, n = g.npcs.find(x => x.id == 'foe'); return {hit: HP1 - n.cs.shield, nose: RiftFlight.forward(RiftDebug.s).map(v => +v.toFixed(2))} });
		ok('2. a hostile ship off the flank: on Manual with no trigger the turrets hold; on Auto they fire at it by themselves', C1.hit == 0 && C2.hit > 5, {C1, C2});
		/* an old Bulwark fit, from before the change: moved onto the new hardpoints as a save loads it, the rest refunded */
		const D1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, O = RiftOutfit, Sv = RiftSave, h = RiftShips.ships().find(x => x.id == 'bulwark'), st = O.stock(h);
			const old = {core: st.core, internal: st.internal, utility: st.utility, external: [{id: 'pulse', size: 1, grade: 'C'}, {id: 'gatlingG', size: 1, grade: 'C'}, {id: 'pulse', size: 1, grade: 'C'}, {id: 'gatling', size: 1, grade: 'C'}, {id: 'driver', size: 2, grade: 'C'}, {id: 'driver', size: 2, grade: 'C'}, {id: 'driver', size: 2, grade: 'C'}, {id: 'missile', size: 2, grade: 'C'}, {id: 'heavy', size: 3, grade: 'C'}, {id: 'heavyG', size: 3, grade: 'C'}]};
			const was = O.valid(h, old), moved = Sv.shipFit({model: 'bulwark', fit: old});
			const left = (moved.left || []).map(m => m.id);
			const code = RiftFactions.byId(g.P.origin).currency.code, w0 = g.P.wallet[code] || 0; g.msgs.length = 0;
			g.P.ship.fit = moved; D.refundLeft();
			return {was, valid: O.valid(h, moved), left, gone: !g.P.ship.fit.left, paid: Math.round((g.P.wallet[code] || 0) - w0), said: g.msgs.map(m => m.text).filter(t => /^Refitted for the new turret hardpoints/.test(t)).length} });
		ok('3. a fit saved before the change is moved onto the new hardpoints as the save loads; a mass driver with no room left is refunded, with a message', !D1.was && D1.valid && D1.left.join() == 'driver' && D1.gone && D1.paid > 0 && D1.said == 1, D1);
		ok('4. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
