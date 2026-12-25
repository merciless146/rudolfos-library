/* Flashpoint 0.38.0 (docs/plan-flashpoint-stage-d.md Part D4): a battle with other people, in Chromium (Playwright): two pages, each
   the game as the Rudolf OS desktop opens it and each its own account, through the Node relay (tools/duel-relay/relay.mjs on
   loopback). The host's battle and a guest's picture of it on the other side; "ours" on side B; the menu pausing nothing; the battle
   going on while the host's page is not drawn; a dropped guest back in their place; leaving; the host going. No screen opens a room
   yet (the lobby does, next): the test uses the page's own functions.
     node tests/flashpoint_room_browser_t.js [PORT] [SHOTDIR]   (uses PORT and PORT+1) */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8740), RELAY = PORT + 1, TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpr-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" allow="gamepad" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.WRITES=0;
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){WRITES++;if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}});
document.getElementById('A').src='www/flashpoint/index.html?game=flashpoint&debug&fast&relay=ws://127.0.0.1:${RELAY}/';</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}), rel = spawn('node', [path.join(TOP, 'tools/duel-relay/relay.mjs'), '--host', '127.0.0.1', '--port', String(RELAY)], {stdio: 'ignore'});
	await sleep(900);
	const br = await chromium.launch();
	try {
		const open = async (name, power) => { const ctx = await br.newContext({viewport: {width: 960, height: 600}}), pg = await ctx.newPage();
			pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(name + ': ' + m.text()) }); pg.on('pageerror', e => errs.push(name + ': ' + String(e)));
			await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); const x = {pg, name, fr: () => pg.frames().find(f => f.name() == 'A')};
			x.until = async (test, arg, tries) => { for (let i = 0; i < (tries || 400); i++) { const f = x.fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } return null };
			x.ev = (f, a) => x.fr().evaluate(f, a); x.shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 88}) } };
			let f = await x.until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
			f = await x.until(() => document.querySelectorAll('#ovBody button[data-id]').length > 3); await f.evaluate(i => document.querySelectorAll('#ovBody button[data-id]')[i].click(), power);
			f = await x.until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', name); await f.click('#fpStart'); await x.until(() => !!document.getElementById('fpContracts')); return x };
		const H = await open('Hana Vey', 0), Gu = await open('Bo Rask', 4);
		await H.ev(() => { window.R = FpDebug.openRoom('host', {mode: 'koth', on: (w, a) => { (window.LOG = window.LOG || []).push(w); if (w == 'room') window.CODE = a }}) });
		await H.until(() => window.CODE); const code = await H.ev(() => CODE);
		await Gu.ev(c => { FpDebug.PLAY.after = r => { window.RES = {left: r.left, gone: r.gone || null, t: r.S.t}; FpDebug.home() }; window.R = FpDebug.openRoom('join', {code: c}) }, code);
		await Gu.until(() => R.list().length == 2); const list = [await H.ev(() => R.list()), await Gu.ev(() => R.list())];
		ok('1. a room opened through the relay and joined by its code: both pages have the same two names, one a side', /^[A-Z2-9]{6}$/.test(code) && JSON.stringify(list[0]) == JSON.stringify(list[1]) && list[0].map(p => p.name + p.side).join() == 'Hana VeyA,Bo RaskB', list);
		const clock = [await H.ev(() => FpDebug.PLAY.clock.kind), await Gu.ev(() => FpDebug.PLAY.clock.kind)]; ok('2. the room\'s clock is a worker\'s, in the desktop\'s closed-off frame', clock.join() == 'worker,worker', clock);
		const tm = await Gu.ev(async () => { const w = window.Worker; window.Worker = function () { throw new Error('no worker') }; let n = 0; const c = RiftFpRoom.clock(() => { n++ }); window.Worker = w; await new Promise(r => setTimeout(r, 700)); const a = n; c.poke(); const b = n; c.stop(); await new Promise(r => setTimeout(r, 200)); return {kind: c.kind, a, poked: b - a, after: n - b} });
		ok('2b. ...where no worker can be had, a timer\'s, moved on by what is heard as well; stopped, it stops', tm.kind == 'timer' && tm.a > 8 && tm.poked == 1 && tm.after == 0, tm);
		/* the battle: the board's first king of the hill */
		await H.ev(() => { const c = FpDebug.offers().find(x => (!x.mode || x.mode == 'koth') && x.P); window.C0 = {side: c.side, foe: c.foe}; FpDebug.hostBattle(R, c).then(r => { window.HRES = r && {left: r.left} }).catch(e => { window.HERR = String(e && e.stack || e) }) });
		await H.until(() => window.FpBattle && FpBattle.S.t > 1); const g0 = await Gu.until(() => window.FpBattle && FpBattle.S.t > 1 && !FpBattle.me.bot);
		await sleep(2500);
		const see = x => x.ev(() => { const d = FpBattle; return {id: d.me.id, side: d.me.side, name: d.me.name, t: d.S.t, wall: Date.now() / 1000, n: d.S.units.length, u: Object.fromEntries(d.S.units.map(u => [u.id, u.name + ':' + u.bot])), names: [document.querySelectorAll('#fpBattle canvas').length], wx: d.sky().wx && d.sky().wx.kind, dark: d.sky().dark, net: d.g.net, ghost: !!d.S.ghost, peoples: d.S.units.map(u => u.build).join()} });
		let a = await see(H), b = g0 && await see(Gu);
		ok('3. the battle on both pages: the same sixteen by name, the guest\'s soldier on side B, the same sky and weather; the guest\'s a copy, a fraction of a second behind', b && a.id == 'A1' && b.id == 'B1' && b.name == 'Bo Rask' && JSON.stringify(a.u) == JSON.stringify(b.u) && a.wx == b.wx && Math.abs(a.dark - b.dark) < 1e-6 && a.peoples == b.peoples && b.ghost && !a.ghost && Math.abs(a.t - a.wall - (b.t - b.wall)) < 1.5, {a, b});
		await H.shot('1-host'); await Gu.shot('2-guest-side-b');
		/* the guest's controls: ahead, and firing */
		/* (held until the host's battle has them moved and firing, not for a set time: a busy computer is slower to pass it on; then let go, and
		   the two pages compared once the soldier stands, since each is read at a moment of its own) */
		await Gu.pg.mouse.move(480, 300); const at = x => x.ev(id => { const u = FpBattle.S.units.find(q => q.id == id), am = u.ammo && u.ammo[u.weapon]; return {x: u.x, z: u.z, v: Math.hypot(u.vx || 0, u.vz || 0), mag: am && am.mag, shots: FpBattle.S.events.filter(e => e.type == 'shot' && e.id == id).length, st: u.state} }, 'B1');
		const p0 = await at(H); await Gu.pg.keyboard.down('KeyW'); await Gu.pg.mouse.down(); let p1 = p0, q1 = null, moved = false, fired = false;
		for (let i = 0; i < 100 && !(moved && fired); i++) { await sleep(100); p1 = await at(H); if (p1.st == 'alive' && Math.hypot(p1.x - p0.x, p1.z - p0.z) > 2) moved = true; if (p1.shots > p0.shots) fired = true }
		await Gu.pg.mouse.up(); await Gu.pg.keyboard.up('KeyW');
		for (let i = 0; i < 50; i++) { await sleep(100); p1 = await at(H); q1 = await at(Gu); if (p1.v < 0.1 && q1.v < 0.1 && Math.hypot(p1.x - q1.x, p1.z - q1.z) < 2.5) break }
		ok('4. the guest\'s W and mouse button move and fire their soldier in the host\'s battle; both pages have it in about the same place', moved && fired && p1.v < 0.1 && q1.v < 0.1 && Math.hypot(p1.x - q1.x, p1.z - q1.z) < 2.5, {moved, fired, p0, p1, q1});
		/* "ours" on side B: the hull of one's own on the left; what the HUD writes */
		const words = x => x.ev(() => new Promise(r => { const c = document.getElementById('fpHUD').getContext('2d'), f = c.fillText.bind(c), L = []; c.fillText = (s, x, y) => { L.push([String(s), Math.round(x), Math.round(y)]); f(s, x, y) }; setTimeout(() => { delete c.fillText; r(L) }, 600) }));
		await H.ev(() => { const S = FpBattle.S; S.hull.A = 0.9; S.hull.B = 0.4; S.ring.p = 1; S.ring.held = 'A'; S.ring.heldAt = S.t; S.ring.lastShot = S.t + 15 }); await sleep(900);
		const wh = await words(H), wg = await words(Gu), left = (L, t) => L.some(q => q[0].endsWith(t) && q[1] < 480) , has = (L, t) => L.some(q => q[0].includes(t));
		ok('5. "ours" is one\'s own side\'s: the host\'s HUD has 90% on the left and holds the cannon, the guest\'s 40% on the left and an enemy that holds it; a round trip in ms', left(wh, '90%') && left(wg, '40%') && (has(wh, 'The cannon is ours') || has(wh, 'CONTESTED')) && (has(wg, 'The enemy holds the cannon') || has(wg, 'CONTESTED')) && wg.some(q => /^\d+ ms$/.test(q[0])), {h: [...new Set(wh.map(q => q[0]))].slice(0, 40), g: [...new Set(wg.map(q => q[0]))].slice(0, 40)});
		await Gu.shot('3-guest-ring-theirs');
		/* the scores: one's own side first */
		await Gu.pg.keyboard.down('Tab'); await sleep(300); await Gu.shot('4-guest-scores'); await Gu.pg.keyboard.up('Tab');
		/* the menu pauses nothing, the host's nor the guest's */
		const t = x => x.ev(() => FpBattle.S.t); await H.ev(() => FpBattle.pause()); await Gu.ev(() => FpBattle.pause()); await sleep(300); const m0 = [await t(H), await t(Gu)]; await sleep(2000); const m1 = [await t(H), await t(Gu)], text = await H.ev(() => document.getElementById('ovBody').textContent); await H.shot('5-host-menu');
		ok('6. the menu open on both pages: the battle goes on, and says so', m1[0] - m0[0] > 1.5 && m1[1] - m0[1] > 1.5 && /The battle goes on/.test(text), {m0, m1, text});
		await H.ev(() => FpBattle.resume()); await Gu.ev(() => FpBattle.resume());
		/* the host's page not drawn (as when another window is over it: no frames come) */
		await H.ev(() => { window.RAF = window.requestAnimationFrame; window.HELD = []; window.requestAnimationFrame = f => { HELD.push(f); return 0 } }); await sleep(400); const pace = x => x.ev(() => [FpBattle.S.t, performance.now() / 1000]), h0 = [await pace(H), await pace(Gu)]; await Gu.pg.keyboard.down('KeyS'); await sleep(4000); await Gu.pg.keyboard.up('KeyS'); const h1 = [await pace(H), await pace(Gu)];
		/* (each battle's time against the time that passed on its own page: how long the test itself took between two looks is not the game's) */
		const late = h0.map((a, i) => h1[i][1] - a[1] - (h1[i][0] - a[0]));
		const v = await H.ev(() => { const u = FpBattle.me; return {v: Math.hypot(u.vx, u.vz), n: HELD.length, st: u.state} });
		ok('7. the host\'s page not drawn for four seconds: the battle goes on at its own pace, for the guest too, the host\'s soldier standing', v.n > 0 && h1[0][1] - h0[0][1] >= 3.9 && Math.abs(late[0]) < 0.6 && Math.abs(late[1]) < 1.2 && (v.v < 0.5 || v.st != 'alive'), {h0, h1, late, v});
		await H.ev(() => { window.requestAnimationFrame = RAF; for (const f of HELD) RAF(f) }); await sleep(500); const again = await t(H); await sleep(1000); ok('8. ...and drawn again', (await t(H)) - again > 0.6);
		/* a guest whose line drops, and comes back */
		await H.ev(() => { const u = FpBattle.S.units.find(q => q.id == 'B1'); u.pts.kills = 5; u.lost = 1; u.lostBy = {0: 1} }); await sleep(500);
		const key = await Gu.ev(() => { const k = R.key; FpDebug.closeRoom(); return k }); await H.until(() => FpBattle.S.units.find(q => q.id == 'B1').bot, null, 100);
		/* (the bot is there at once; the page writes its line in the next frame it draws) */
		await H.until(() => FpBattle.g.radio.some(r => /Bo Rask has left/.test(r.text)), null, 100);
		const gone = await H.ev(() => ({u: FpBattle.S.units.find(q => q.id == 'B1').name, l: R.list().length, radio: FpBattle.g.radio.map(r => r.text).join('|')}));
		ok('9. the guest gone: a bot in their place, the host told by name', gone.l == 1 && gone.u != 'Bo Rask' && /Bo Rask has left/.test(gone.radio), gone);
		await Gu.until(() => !!document.getElementById('fpContracts') && window.RES && RES.gone); await Gu.ev(a => { window.FpBattle = window.RES = null; window.R = FpDebug.openRoom('join', {code: a[0], back: a[1]}) }, [code, key]);
		const w = await Gu.until(() => window.FpBattle && FpBattle.me.id == 'B1'), waiting = w && await words(Gu).then(L => has(L, 'You take this soldier')); await Gu.shot('6-guest-waiting'); await Gu.until(() => window.FpBattle && !FpBattle.me.bot, null, 400); await H.until(() => FpBattle.g.radio.some(r => /Bo Rask has joined the enemy/.test(r.text)), null, 100);
		const bk = await H.ev(() => { const u = FpBattle.S.units.find(q => q.id == 'B1'); return {name: u.name, bot: u.bot, k: u.pts.kills, lost: u.lost, radio: FpBattle.g.radio.map(r => r.text).join('|')} });
		ok('10. back with their key: told they wait for the soldier\'s next clone, then in their own place with their score and lost clones', waiting && bk.name == 'Bo Rask' && !bk.bot && bk.k >= 5 && bk.lost >= 1 && /Bo Rask has joined the enemy/.test(bk.radio), {waiting, bk});
		/* the end, on both */
		const wr = await Gu.pg.evaluate(() => WRITES); await H.ev(() => { const S = FpBattle.S; S.hull.B = 0; S.over = S.t; S.winner = 'A'; S.how = 'time' }); await sleep(1200); const eh = await words(H), eg = await words(Gu); await Gu.shot('7-guest-end');
		ok('11. the battle won by side A: a victory on the host\'s page, a defeat on the guest\'s', has(eh, 'VICTORY') && has(eg, 'DEFEAT'), [...new Set(eg.map(q => q[0]))].slice(0, 30));
		await H.until(() => window.HRES); await Gu.until(() => window.RES); const r = await Gu.ev(() => RES);
		ok('12. both pages come back from it, still in the room, the guest\'s save not touched by anything the host said', r && !r.left && !r.gone && (await H.ev(() => R.phase)) == 'lobby' && (await Gu.ev(() => R.phase)) == 'lobby' && (await Gu.pg.evaluate(() => WRITES)) == wr, r);
		/* another; the host leaves from the menu */
		await Gu.ev(() => { window.RES = null; window.FpBattle = null }); await H.ev(() => { window.FpBattle = null; const c = FpDebug.offers().find(x => (!x.mode || x.mode == 'koth') && x.P); FpDebug.hostBattle(R, c).then(r => { window.HRES2 = {left: r.left} }) });
		await H.until(() => window.FpBattle && FpBattle.S.t > 1); await Gu.until(() => window.FpBattle && FpBattle.S.t > 1); await H.ev(() => FpBattle.pause()); const f = await H.until(() => document.getElementById('fpLeave')); await f.click('#fpLeave'); const sure = await f.evaluate(() => document.getElementById('fpLeave').textContent); await f.click('#fpLeave');
		await H.until(() => window.HRES2); await Gu.until(() => window.RES); const r2 = await Gu.ev(() => RES);
		ok('13. the host leaves, warned that it ends for everyone: the guest\'s battle ends, and says why', /ends for everyone/.test(sure) && r2.gone && r2.gone.why == 'bleft' && !r2.left && (await H.ev(() => HRES2.left && !FpDebug.PLAY.room && !FpDebug.PLAY.clock)), {sure, r2});
		ok('14. no errors on either page', !errs.length && !(await H.ev(() => window.HERR)), errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL the test itself - ' + (e && e.stack || e)); console.log(errs.slice(0, 5)) } finally { await br.close(); srv.kill(); rel.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
