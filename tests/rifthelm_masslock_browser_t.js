/* Rifthelm's mass lock from ships, and NPCs jumping out, in Chromium (Playwright) (0.7.8): three heavy ships close by
   refuse cruise and the HUD shows the lock; one slows the charge (and the HUD says by how much); a fleeing ship clear
   of everything charges its drive and jumps out with a flash and a message; one hemmed in by heavy ships can't.
     node tests/rifthelm_masslock_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8702), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erml-'));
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
		/* out in open space, far from the port and its world; three heavy ships close by, not hostile */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, S = RiftShips; RiftEncounters.hostile = () => false;
			const out = [0, 0, 0].map((_, i) => i == 1 ? 60000 : 0); D.s.p = D.s.p.map((v, i) => v + out[i]); D.s.v = [0, 0, 0]; g.throttle = 0;
			g.npcs.length = 0;
			const bul = S.ships().find(h => h.id == 'bulwark'), rec = (i, d) => ({role: 'patrol', faction: g.P.origin, ship: bul, where: 'war', off: null, range: 0, ai: 'hold', id: 'h' + i});
			D.place([0, 1, 2].map(i => rec(i)));
			g.npcs.forEach((n, i) => { n.s.p = D.s.p.map((v, j) => v + (j == 0 ? 1200 : j == 2 ? (i - 1) * 300 : 0)); n.s.v = [0, 0, 0]; n.home = n.s.p.slice() });
			const lk = D.lockAt(); g.msgs.length = 0; D.toggleCruise();
			return {locked: RiftScene.massLocked(D.scene, D.s.p), lk, said: g.msgs.map(m => m.text), charging: g.cruise.charge};
		});
		ok('1. three heavy ships 1.2 km off: too much mass, cruise refused, naming them', !A.locked && A.lk.blocked && A.charging == 0 && A.said.some(t => /^Mass locked by 3 ships nearby .*too much mass for cruise/.test(t)), A);
		/* one left: the charge goes, slowly; the HUD shows by how much */
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.npcs.slice(1).forEach(n => { n.cs.dead = true }); g.msgs.length = 0; D.toggleCruise(); return {lk: D.lockAt(), charge0: g.cruise.charge, t0: g.t, said: g.msgs.map(m => m.text)} });
		await sleep(2000);
		const B2 = await f.evaluate(() => { const g = RiftDebug.game; return {charge: g.cruise.charge, t: g.t, on: g.cruise.on, chip: g.lockK} });
		const rate = (B.charge0 - B2.charge) / (B2.t - B.t0);
		ok('2. one heavy ship 1.2 km off: cruise charges, but slower by the lock\'s factor', !B.lk.blocked && B.lk.factor > 1.5 && B2.charge > 0 && Math.abs(rate * B.lk.factor - 1) < 0.15 && Math.abs(B2.chip - B.lk.factor) < 0.01, {B, B2, rate});
		await f.evaluate(() => { const g = RiftDebug.game; g.cruise.charge = 0; g.cruise.on = false });
		/* a fleeing ship, alone 8 km off: its drive charges, and it's gone */
		const C1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, S = RiftShips;
			D.place([{role: 'pirate', faction: RiftFactions.minors().find(m => m.type == 'criminal').id, ship: S.ships().find(h => h.id == 'pike'), where: 'war', range: 0, ai: 'flee', id: 'runner'}]);
			const n = g.npcs.find(x => x.id == 'runner'); n.s.p = D.s.p.map((v, j) => v + (j == 2 ? 8000 : 0)); n.ai.mode = 'flee'; n.ai.base = 'attack';
			g.msgs.length = 0; return {lk: D.lockAt(n.s.p, n)} });
		await sleep(11000);
		const C2 = await f.evaluate(() => { const g = RiftDebug.game, n = g.npcs.find(x => x.id == 'runner'); return {escaped: !!n.escaped, dead: n.cs.dead, said: g.msgs.map(m => m.text).filter(t => /jumped out/.test(t)), jc: n.jc, mode: n.ai.mode, cz: g.cruise, moved: n.s.v.map(Math.round), t: g.t, docked: g.docked, lastMsgs: g.msgs.slice(-3).map(m => m.text)} });
		ok('3. a fleeing ship clear of everything charges its drive and jumps out, with a flash and a message', C1.lk.factor == 1 && C2.escaped && C2.dead && C2.said.length == 1, {C1, C2});
		/* one hemmed in by three heavy ships: no jump */
		const D1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, S = RiftShips;
			g.npcs.forEach(n => { if (n.id && n.id.startsWith('h')) { n.cs.dead = false } });
			D.place([{role: 'pirate', faction: RiftFactions.minors().find(m => m.type == 'criminal').id, ship: S.ships().find(h => h.id == 'pike'), where: 'war', range: 0, ai: 'flee', id: 'trapped'}]);
			const n = g.npcs.find(x => x.id == 'trapped'), h = g.npcs.find(x => x.id == 'h1'); n.s.p = h.s.p.map((v, j) => v + (j == 1 ? 250 : 0)); n.ai.mode = 'flee'; n.ai.base = 'attack';
			return {lk: D.lockAt(n.s.p, n)} });
		await sleep(4000);
		const D2 = await f.evaluate(() => { const n = RiftDebug.game.npcs.find(x => x.id == 'trapped'); return {escaped: !!n.escaped, jc: n.jc, lock: n.lock && n.lock.level} });
		ok('4. a fleeing ship among heavy ships can\'t charge its drive', D1.lk.blocked && !D2.escaped && D2.jc == 8, {D1: D1.lk.level, D2});
		ok('5. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
