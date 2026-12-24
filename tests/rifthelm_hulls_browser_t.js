/* Rifthelm's big hulls in Chromium (Playwright) (0.7.8): a capital ship collides by its hull, not a ball 2 km
   across: flying past 700 m off its side is clear; flying into its side stops you with a collision; a fighter flying
   at it bounces off instead of passing through; no errors.
     node tests/rifthelm_hulls_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8704), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erhull-'));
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
		/* a capital ship, holding station 60 km out; you 700 m off its side, drifting along it */
		const A = await f.evaluate(() => {
			const D = RiftDebug, g = D.game, S = RiftShips; RiftEncounters.hostile = () => false;
			D.s.p = D.s.p.map((v, i) => v + (i == 1 ? 60000 : 0)); g.npcs.length = 0; g.throttle = 0;
			D.place([{role: 'patrol', faction: g.P.origin, ship: S.ships().find(h => h.id == 'tyrant'), where: 'war', range: 0, ai: 'hold', id: 'cap'}]);
			const c = g.npcs[0]; c.s.p = D.s.p.map((v, i) => v + (i == 0 ? -700 : 0)); c.s.q = [1, 0, 0, 0]; c.s.v = [0, 0, 0]; c.home = c.s.p.slice();
			D.s.v = [0, 0, 20]; window.HT = {hull0: g.pcs.hull + g.pcs.shield}; g.msgs.length = 0;
			return {radius: c.s.radius, d: 700};
		});
		await sleep(2500);
		const B = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.npcs[0]; return {said: g.msgs.map(m => m.text).filter(t => /^Collision/.test(t)), v: D.s.v.slice(), hp: g.pcs.hull + g.pcs.shield} });
		ok('1. 700 m off a capital ship\'s side (inside its old ' + Math.round(A.radius) + ' m ball): clear, no collision', !B.said.length && Math.abs(B.v[0]) < 1 && B.hp == (await f.evaluate(() => HT.hull0)), B);
		/* now straight into its side at 60 m/s */
		await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.npcs[0]; D.s.p = c.s.p.map((v, i) => v + (i == 0 ? 650 : 0)); D.s.v = [-60, 0, 0]; g.msgs.length = 0; HT.x0 = D.s.p[0] - c.s.p[0] });
		await sleep(2500);
		const C1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.npcs[0]; return {said: g.msgs.map(m => m.text).filter(t => /^Collision with/.test(t)), x: D.s.p[0] - c.s.p[0], v: D.s.v.slice(), hp: g.pcs.hull + g.pcs.shield} });
		ok('2. into its side at 60 m/s: a collision, and you stop at its hull (the dreadnought\'s own outline, 617 m out at its middle: not 1 km out, nor inside)', C1.said.length >= 1 && C1.x > 617 && C1.x < 680 && C1.v[0] >= -1, C1);
		/* a fighter flying at it */
		await f.evaluate(() => { const D = RiftDebug, g = D.game, S = RiftShips, c = g.npcs[0];
			D.s.p = c.s.p.map((v, i) => v + (i == 1 ? 3000 : 0));
			D.place([{role: 'patrol', faction: g.P.origin, ship: S.ships().find(h => h.id == 'shrike'), where: 'war', range: 0, ai: 'hold', id: 'ft'}]);
			const n = g.npcs.find(x => x.id == 'ft'); n.s.p = c.s.p.map((v, i) => v + (i == 0 ? -520 : 0)); n.s.v = [80, 0, 0]; n.s.fa = false;   /* coasting, flight assist off */ n.s.q = [Math.cos(Math.PI / 4), 0, Math.sin(Math.PI / 4), 0] });
		await sleep(3000);
		const D1 = await f.evaluate(() => { const g = RiftDebug.game, c = g.npcs[0], n = g.npcs.find(x => x.id == 'ft'); return {x: n.s.p[0] - c.s.p[0], v: n.s.v.slice(), hit: n.cs.hull + n.cs.shield < n.cs.hullMax + n.cs.shieldMax, dead: n.cs.dead} });
		ok('3. a fighter flying at it bounces off its hull instead of passing through, and takes the knock', D1.x < -300 && D1.hit, D1);
		ok('4. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
