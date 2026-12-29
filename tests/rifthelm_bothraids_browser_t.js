/* Rifthelm 0.9.81's raids from both sides (docs/plan-flashpoint.md Part 5 item 11, "The next items" entry 5), in Chromium
   (Playwright): a colony's own port raided; beaten in the air, the air's side in the galaxy's record (world.raids) and the
   pilot's, for Flashpoint to send half as many down; lost in the air after its port was held on the ground, half the loot taken
   and recorded; after it was lost on the ground, nothing more taken; the colony panel showing its raids from both sides; no errors.
     node tests/rifthelm_bothraids_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8965), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'erd-'));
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
	pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/WebSocket connection to .* failed|focus-without-user-activation/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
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
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
	try {
		const ctx = await br.newContext({viewport: {width: 1100, height: 760}});
		const pg = await open(ctx, Q);
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]'));
		await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		/* a colony of the pilot's at a system of their own (its panel), with raids from both sides this season */
		const COL = {id: '-3,0,23/#0', star: {id: '-3,0,23/#0', name: 'Ulu', at: [-8.198891710489988, 2.224881714209914, 94.03285910561681]}, stage: 'done', port: 'soutpost', sponsor: null, site: {world: 'Ulu f', lat: 0.2, lon: 0.3, seed: 7}, world: 'Ulu f', opens: 1, paid: 1, last: 1, builds: [], points: {t2: 0, t3: 0}, pop: 2000, treas: 9000, need: {}, got: {}};
		const pan = await f.evaluate(C => { const g = RiftDebug.game, d = Math.floor(g.day), c = Object.assign({}, C, {sponsor: g.P.origin, opens: d - 5, paid: d - 5, last: d});
			g.P.colonies = (g.P.colonies || []).concat([c]);
			g.P.raids = [{id: 'air:' + c.id + ':' + (d - 2), col: c.id, day: d - 2, n: 3, won: false, got: [{good: 'Iron', tons: 40}]}, {id: 'air:' + c.id + ':' + (d - 1), col: c.id, day: d - 1, n: 2, won: true, got: []}];
			g.P.defence = [{id: 'm1-1-' + (d - 2), col: c.id, day: d - 2, n: 3, won: true, su: 3000}];
			return d }, COL);
		await f.click('#port [data-screen="contacts"]'); await sleep(200); await f.click('#port button[data-screen="colonies"]');
		f = await frame(pg, () => !!document.getElementById('ptRaids'), 60);
		const rows = await f.evaluate(() => ({raids: (document.getElementById('ptRaids') || {}).innerHTML || '', ground: (document.getElementById('ptGround') || {}).textContent || ''}));
		ok('1. the colony panel shows its raids from both sides, newest first, and its ground defence', /day \d+: beaten in the air, half of them left for the ground<br>day \d+: lost in the air \(40 t Iron taken\), held on the ground \(3 ships\)/.test(rows.raids) && /1 raid held, 0 lost/.test(rows.ground), rows);
		if (process.argv[3]) { fs.mkdirSync(process.argv[3], {recursive: true}); await f.evaluate(() => document.getElementById('ptRaids').scrollIntoView({block: 'center'})); await pg.screenshot({path: path.join(process.argv[3], 'colony-panel.jpg'), type: 'jpeg', quality: 85}) }
		await f.evaluate(() => { const g = RiftDebug.game; g.P.colonies = g.P.colonies.filter(c => c.id != '-3,0,23/#0'); g.P.raids = []; g.P.defence = [] });
		/* out over a surface port of the home system, made a colony's own port for the test */
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		const info = await f.evaluate(C => {
			const g = RiftDebug.game; window.__under = RiftRaids.under; RiftRaids.under = () => false;
			g.npcs.filter(n => n.role == 'pirate').forEach(n => { n.gone = true });
			const sp = g.surfacePorts.find(x => !x.q.lone); if (!sp) return null; sp.q.colony = true; delete sp.q.of;
			const c = Object.assign({}, C, {id: g.star.id, star: {id: g.star.id, name: g.star.name, at: C.star.at}, sponsor: g.P.origin, opens: 0, paid: Math.floor(g.day), last: Math.floor(g.day)});
			g.P.colonies = (g.P.colonies || []).concat([c]); g.P.raids = []; g.P.defence = []; if (g.galaxy) g.galaxy.world.raids = [];
			window.__over = (sp, h) => { const at = RiftDebug.surfacePortAt(sp), s = RiftDebug.s; s.p = [at.pos[0] + at.up[0] * h, at.pos[1] + at.up[1] * h, at.pos[2] + at.up[2] * h]; s.v = RiftFlight.frameAt(RiftScene.worldFrame(sp.body), s.p).v; if (g.cruise) g.cruise.on = false };
			window.__over(sp, 6000);
			return {id: sp.q.id, col: c.id, day: Math.floor(g.day), size: RiftRaids.size(sp.q), gal: !!g.galaxy} }, COL);
		ok('2. a surface port to raid, a colony\'s own', !!info && info.gal, info);
		await sleep(500);
		const start = (n) => f.evaluate(([id, n]) => { const g = RiftDebug.game, sp = g.surfacePorts.find(x => x.q.id == id), key = g.star.id + ':' + id + ':' + n; RiftDebug.raidStart(key, sp); return key }, [info.id, n]);
		/* beaten in the air */
		const k1 = await start('both1');
		await f.evaluate(key => { for (const n of RiftDebug.game.npcs.filter(n => n.raid == key && !n.cs.dead)) RiftDebug.destroyed(n, true) }, k1);
		f = await frame(pg, key => !RiftDebug.game.raids[key].on, 60, k1);
		const r1 = await f.evaluate(() => { const g = RiftDebug.game; return {mine: g.P.raids, gal: g.galaxy.world.raids} });
		ok('3. beaten in the air: the air\'s side kept in the galaxy\'s record and the pilot\'s (won, its raiders\' number, today)', r1.gal.length == 1 && r1.gal[0].won === true && r1.gal[0].n == info.size && r1.gal[0].col == info.col && r1.gal[0].day == info.day && r1.gal[0].id == 'air:' + info.col + ':' + info.day && r1.mine.length == 1, r1);
		ok('4. so Flashpoint sends half as many down that day', await f.evaluate(c => RiftRaids.groundSize(RiftRaids.size({kind: 'outpost'}), RiftRaids.both({raids: RiftDebug.game.galaxy.world.raids}, c, Math.floor(RiftDebug.game.day)).air), info.col) == 1);
		/* lost in the air after its port was held on the ground: half the loot */
		const mk = await f.evaluate(([id, col]) => { const g = RiftDebug.game, sp = g.surfacePorts.find(x => x.q.id == id), d = Math.floor(g.day), m = RiftEconomy.market(g.star, g.day, {port: sp.q, P: g.P});
			g.P.raids = []; g.galaxy.world.raids = []; g.P.defence = [{id: 'm1-9-' + d, col, day: d, n: 2, won: true, su: 3000}];
			return {key: m.key, s: Object.assign({}, ((g.P.markets || {})[m.key] || {}).s || {}), want: RiftRaids.halve(RiftRaids.loot(m, g.star.id, sp.q, g.day))} }, [info.id, info.col]);
		const k2 = await start('both2'); await f.evaluate(id => window.__over(RiftDebug.game.surfacePorts.find(x => x.q.id == id), 40000), info.id);
		f = await frame(pg, key => !RiftDebug.game.raids[key].on, 60, k2);
		const r2 = await f.evaluate(mk => { const g = RiftDebug.game; return {s: ((g.P.markets || {})[mk] || {}).s || {}, gal: g.galaxy.world.raids} }, mk.key);
		const took = mk.want.every(w => Math.round((mk.s[w.good] || 0) - (r2.s[w.good] || 0)) == w.tons);
		ok('5. lost in the air after the port was held on the ground: half the loot taken, and recorded as lost with it', mk.want.length > 0 && took && r2.gal.length == 1 && r2.gal[0].won === false && JSON.stringify(r2.gal[0].got) == JSON.stringify(mk.want), {mk, r2});
		/* after it was lost on the ground: nothing more */
		await f.evaluate(() => { const g = RiftDebug.game; g.P.raids = []; g.galaxy.world.raids = []; g.P.defence[0].won = false });
		const s3 = await f.evaluate(mk => Object.assign({}, ((RiftDebug.game.P.markets || {})[mk] || {}).s || {}), mk.key);
		await f.evaluate(id => window.__over(RiftDebug.game.surfacePorts.find(x => x.q.id == id), 6000), info.id); await sleep(300);
		const k3 = await start('both3'); await f.evaluate(id => window.__over(RiftDebug.game.surfacePorts.find(x => x.q.id == id), 40000), info.id);
		f = await frame(pg, key => !RiftDebug.game.raids[key].on, 60, k3);
		const r3 = await f.evaluate(mk => { const g = RiftDebug.game; return {s: ((g.P.markets || {})[mk] || {}).s || {}, gal: g.galaxy.world.raids} }, mk.key);
		ok('6. lost in the air after it was lost on the ground: the port looted once, nothing more taken', JSON.stringify(r3.s) == JSON.stringify(s3) && r3.gal.length == 1 && r3.gal[0].won === false && r3.gal[0].got.length == 0, {r3, s3});
		await f.evaluate(() => { RiftRaids.under = window.__under });
		ok('7. no errors', errs.length == 0, errs);
	} catch (e) { F++; console.log('FAIL (threw) ' + (e.stack || e)) }
	await br.close(); srv.kill();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
