/* Rifthelm's fuel in Chromium (Playwright) (0.9.1): the port's services in cells, and the hold's Fuel into the tanks;
   an explorer's hydrogen scoop filling the cells near a star (and the star's heat), nothing far out; the radial menu's
   Fuel to the tanks; a full hold shortening the jump range and slowing the ship; no errors.
     node tests/rifthelm_fuel_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8716), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erfuel-'));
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
		const pg = await open(await br.newContext({viewport: {width: 1100, height: 700}}), 'debug');
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		/* 1. docked: the services show the tanks in cells; Fuel in the hold can go into them */
		await f.evaluate(() => { const g = RiftDebug.game; g.fuelU = 1; g.P.cargo.Fuel = 2 });
		await f.click('#port [data-screen="market"]'); await sleep(200); await f.click('#port [data-screen="station"]'); await sleep(300);
		const A = await f.evaluate(() => ({svc: document.querySelector('#port .pt-svc') ? document.querySelector('#port .pt-svc').innerText : '', btn: !!document.querySelector('#port [data-act="tankfuel"]'), cells: RiftDebug.ship.cells}));
		ok('1. at a port the services show the tanks in cells, with a button for the hold\'s Fuel', /1\/\d+ cells/.test(A.svc) && A.btn, A);
		await f.click('#port [data-act="tankfuel"]'); await sleep(300);
		const B = await f.evaluate(() => ({u: RiftDebug.game.fuelU, hold: RiftDebug.game.P.cargo.Fuel || 0}));
		ok('2. ...pressing it moves the Fuel into the tanks', B.u == 3 && B.hold == 0, B);
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		/* an explorer (with a hydrogen scoop), far out */
		await f.evaluate(() => { const D = RiftDebug; D.useShip('seeker'); D.game.npcs.length = 0; D.game.msgs.length = 0; D.game.fuelU = 1; D.s.v = [0, 0, 0] });
		await sleep(300);
		const C0 = await f.evaluate(() => ({scoop: RiftDebug.ship.scoop, cells: RiftDebug.ship.cells, u: RiftDebug.game.fuelU}));
		ok('3. an explorer comes with a hydrogen scoop', C0.scoop > 0 && C0.cells > 1, C0);
		/* to four and a half radii from the star, flying across it */
		await f.evaluate(() => { const D = RiftDebug, b = D.scene.bodies.find(x => x.kind == 'star'); D.s.p = b.pos.map((v, i) => v + (i == 0 ? b.radius * 4.5 : 0)); D.s.q = RiftScene.lookRotation([0, 1, 0], [0, 0, 1]); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; D.game.ap = null; D.game.pcs.heat = 0; window.U0 = D.game.fuelU });
		/* (the owner, 2026-12-25) in normal space a scoop gathers nothing, and says why; in cruise it fills */
		await sleep(1200);
		const Cn = await f.evaluate(() => { const D = RiftDebug, g = D.game, o = {u: g.fuelU, u0: U0, sc: g.scooping, said: g.msgs.some(m => /only in cruise/.test(m.text))}; g.cruise.on = true; g.cruise.v = 0; g.throttle = 0; g.ap = null; return o });
		ok('3a. in normal space the scoop gathers nothing, and the ship is told it works only in cruise', Cn.u == Cn.u0 && !Cn.sc && Cn.said, Cn);
		await sleep(2500);
		const C = await f.evaluate(() => { const D = RiftDebug; return {u: D.game.fuelU, u0: U0, heat: D.game.pcs.heat, said: D.game.msgs.some(m => /Hydrogen scoop/.test(m.text)), sc: D.game.scooping} });
		ok('4. near a star, in cruise, the scoop fills the cells, and says so', C.u > C.u0 + 0.2 && C.said && C.sc > 0, C);
		await f.evaluate(() => { const D = RiftDebug, b = D.scene.bodies.find(x => x.kind == 'star'); D.game.cruise.on = false; D.game.throttle = 0; D.s.p = b.pos.map((v, i) => v + (i == 0 ? b.radius * 1.8 : 0)); D.s.v = [0, 0, 0]; D.game.pcs.heat = 0 });
		await sleep(1500);
		const Hh = await f.evaluate(() => RiftDebug.game.pcs.heat);
		ok('5. ...closer in, the star heats the ship faster than it cools (at 4.5 radii it does not warm)', Hh > 0.04 && C.heat < 0.02, {close: Hh, at45: C.heat});
		await f.evaluate(() => { const D = RiftDebug, b = D.scene.bodies.find(x => x.kind == 'star'); D.s.p = b.pos.map((v, i) => v + (i == 0 ? b.radius * 12 : 0)); D.s.v = [0, 0, 0]; window.U1 = D.game.fuelU });
		await sleep(1200);
		const E = await f.evaluate(() => ({u: RiftDebug.game.fuelU, u1: U1}));
		ok('6. far from the star nothing fills', Math.abs(E.u - E.u1) < 1e-9, E);
		/* the radial menu: Fuel to the tanks, when there is Fuel in the hold */
		await f.evaluate(() => { const g = RiftDebug.game; g.P.cargo.Fuel = 1 });
		const R = await f.evaluate(() => { const D = RiftDebug, has = D.radialItems().includes('fuel'), u = D.game.fuelU; D.radialDo('fuel'); return {has, before: u, after: D.game.fuelU, left: D.game.P.cargo.Fuel || 0} });
		ok('7. with Fuel in the hold, the radial menu moves it into the tanks', R.has && R.after > R.before && R.left == 0, R);
		/* weight */
		const Wt = await f.evaluate(async () => { const D = RiftDebug, g = D.game; const r0 = D.jumpRange(); g.P.cargo.Iron = D.ship.cargo; await new Promise(r => setTimeout(r, 300)); const out = {r0, r1: D.jumpRange(), load: D.s.load, jump: D.ship.jump}; delete g.P.cargo.Iron; return out });
		ok('8. a full hold shortens the jump range and slows the ship', Wt.r1 < Wt.r0 && Wt.load < 1 && Wt.r0 <= Wt.jump, Wt);
		const save = await f.evaluate(() => { RiftDebug.persist && RiftDebug.persist(); return null });
		ok('9. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
