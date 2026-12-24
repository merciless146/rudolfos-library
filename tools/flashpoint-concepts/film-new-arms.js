/* Concept film flashpoint-new-arms (docs/plan-flashpoint.md Parts 3c and 3d): the six new weapons filmed in the game itself,
   each fired, loaded and seen in first person and over the shoulder, then the Retro Carbine's cutaway in the armoury.
   Frames from Chromium's screencast (the game's own pictures, a caption band beneath), sound recorded from the game's own audio
   context, both on the wall clock; film-join.py lines them up into an MP4. A concept tool: nothing here is in a game.
     node tools/flashpoint-concepts/film-new-arms.js . OUTDIR [PORT]   (Playwright's Chromium; port 8958 by default)
     python3 tools/flashpoint-concepts/film-join.py OUTDIR flashpoint-new-arms.mp4   (ffmpeg)
   GPL-2.0-or-later. */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const TOP = process.argv[2], OUT = process.argv[3], PORT = +(process.argv[4] || 8958);
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpfilm-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.join(OUT, 'frames'), {recursive: true});
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden;background:#000">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" allow="gamepad;autoplay" style="border:0;width:1280px;height:720px;display:block"></iframe>
<div style="height:80px;background:#0d0f13;border-top:1px solid #2a2f38;padding:12px 28px 0;box-sizing:border-box;font-family:'DejaVu Sans',sans-serif"><div id=cap style="font-weight:600;font-size:22px;color:#f2efe6"></div><div id=sub style="font-size:14px;color:#9aa3b2;margin-top:6px"></div></div>
<div id=card style="position:fixed;inset:0;display:none;pointer-events:none;background:#0d0f13;color:#f2efe6;font-family:'DejaVu Sans',sans-serif;align-items:center;justify-content:center;flex-direction:column;text-align:center">
<div id=ct style="font-size:44px;font-weight:700;letter-spacing:.02em"></div><div id=cs style="font-size:19px;color:#a9b0bc;margin-top:14px;max-width:70vw;line-height:1.45"></div></div><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};
window.cap=(a,b)=>{document.getElementById('cap').textContent=a||'';document.getElementById('sub').textContent=b||''};
window.card=(t,s)=>{const c=document.getElementById('card');if(!t){c.style.display='none';return}document.getElementById('ct').textContent=t;document.getElementById('cs').textContent=s||'';c.style.display='flex'};</script>`);
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
	const frames = [];
	try {
		const ctx = await br.newContext({viewport: {width: 1280, height: 800}});
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the film'));
			/* the game's sound, also into a recorder (the wall clock of its start kept, to line it up with the frames) */
			const c0 = AudioNode.prototype.connect;
			AudioNode.prototype.connect = function (t, ...r) { if (t instanceof AudioDestinationNode) { const c = t.context; if (!c.__sd) { c.__sd = c.createMediaStreamDestination(); const rec = new MediaRecorder(c.__sd.stream, {mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000}); window.__chunks = []; rec.ondataavailable = e => window.__chunks.push(e.data); rec.start(1000); window.__rec = rec; window.__recAt = Date.now() } c0.call(this, c.__sd) } return c0.call(this, t, ...r) } });
		const pg = await ctx.newPage();
		pg.on('pageerror', e => console.log('pageerror', String(e)));
		const cdp = await ctx.newCDPSession(pg);
		cdp.on('Page.screencastFrame', async ev => { const n = frames.length; fs.writeFileSync(path.join(OUT, 'frames', String(n).padStart(6, '0') + '.jpg'), Buffer.from(ev.data, 'base64')); frames.push(ev.metadata.timestamp); cdp.send('Page.screencastFrameAck', {sessionId: ev.sessionId}).catch(() => {}) });
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries, arg) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } throw new Error('waited too long: ' + test) };
		const cap = (a, b) => pg.evaluate(([a, b]) => cap(a, b), [a, b]);
		const card = (t, s) => pg.evaluate(([t, s]) => card(t, s), [t, s]);
		const key = (code, ms) => fr().evaluate(async ([code, ms]) => { dispatchEvent(new KeyboardEvent('keydown', {code})); await new Promise(r => setTimeout(r, ms || 80)); dispatchEvent(new KeyboardEvent('keyup', {code})) }, [code, ms]);
		const click = async hold => { await pg.mouse.down(); await sleep(hold || 60); await pg.mouse.up() };
		const aim = async (on) => { if (on) await pg.mouse.down({button: 'right'}); else await pg.mouse.up({button: 'right'}) };
		const ev = (fn, a) => fr().evaluate(fn, a);
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await card('Flashpoint: six new weapons', 'The burst rifle, the magnum revolver, the lever-action shotgun, the rotary grenade launcher, the neutron lancer and the Retro Carbine. Filmed in the game.');
		await cdp.send('Page.startScreencast', {format: 'jpeg', quality: 88, maxWidth: 1280, maxHeight: 800, everyNthFrame: 1});
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade Morrow'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await sleep(2500);
		/* ---- the fitting with every new weapon carried (the six on one suit, for the film) ---- */
		await f.evaluate(() => { const m = FpDebug.game.m, G = FpDebug.Gr; m.fits = [G.stockFit('medium-assault', 'One')]; m.fit = 0 });
		await f.click('#fpFitting'); f = await until(() => !!document.querySelector('.fp-srow[data-slot="mount.medium"]')); await f.click('.fp-srow[data-slot="mount.medium"]');
		f = await until(() => /Retro Carbine/.test(document.getElementById('fpOpts').textContent));
		const pick = name => fr().evaluate(n => { const o = [...document.querySelectorAll('#fpOpts .fp-opt')].find(b => b.querySelector('b').textContent.startsWith(n)); if (o) o.click(); return !!o }, name);
		await card(null);
		await cap('The armoury: the new weapons among the primaries', 'Fitting, medium mount');
		await pick('Burst rifle'); await sleep(2200); await pick('Retro Carbine'); await sleep(900);
		await f.waitForSelector('#fpCutaway');
		await cap('The Retro Carbine, turning in its slot', 'Fitting: the armoury\'s view');
		await sleep(4000);
		await f.click('#fpCutaway');
		await cap('Cutaway: the blueprint\'s section, its cycle run 30 times slower', 'Each step named beneath it');
		await sleep(12500);
		await f.click('#fpCutaway').catch(() => {});
		await pick('Burst rifle'); await sleep(400);
		await f.click('#fpDone');
		/* ---- a battle at midday, the others kept where the film wants them ---- */
		f = await until(() => !!document.getElementById('fpContracts'));
		await cap('', '');
		await f.evaluate(() => { const o = FpDebug.offers(), c = o.find(x => !x.mode && x.P) || o.find(x => x.P); c.W = {kind: 'clear', next: 'clear', at: 9999}; c.battleDay = RiftFpSky.when(c.P, c.day, 12); window.FpBattle = null; FpDebug.battle(c, null) });
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden);
		await f.evaluate(() => { const B = FpBattle, {S, me, cam} = B; window.POS = {};
			const foes = S.units.filter(u => u.side != me.side); window.FOES = foes.map(u => u.id);
			window.keep = setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.cd = 9; const p = POS[u.id]; if (p) { u.x = p[0]; u.z = p[1] } else { u.x = u.side == 'A' ? 90 + u.i : -90 - u.i; u.z = 100 } u.goal = [u.x, u.z] }
				me.x = 0; me.z = 80; me.sh = me.suit.sh; me.hp = me.suit.hp }, 10);
			/* (a foe stood d metres ahead, or off to one side) */
			window.place = (k, d, side) => { const id = FOES[k]; POS[id] = [side || 0, 80 - d]; const u = S.units.find(u => u.id == id); if (u && u.state != 'alive') { u.state = 'alive'; u.hp = u.suit.hp; u.sh = u.suit.sh } };
			window.clear = () => { for (const k in POS) delete POS[k] };
			window.arm = (id, w) => { if (w) me.suit.w = Object.assign({}, me.suit.w, {[id]: w}); const ws = me.suit.w; me.weapon = id; me.cd = 0; me.reload = 0; me.ammo[id] = {mag: ws[id].mag, res: ws[id].reserve} };
			cam.pitch = 0; cam.yaw = Math.PI });
		await pg.mouse.move(640, 360);
		const fp = on => ev(on => { FpBattle.cam.fp = on }, on);
		const waitReload = () => until(() => FpBattle.me.reload <= 0 && !FpBattle.me.loading, 120);
		/* the burst rifle */
		await cap('Burst rifle: three rounds a pull, 24 in the magazine', 'First person: the HUD counts it in bursts of three');
		await ev(() => { arm('burst', RiftFpArms.base('burst')); place(0, 30, -2); place(1, 34, 3) }); await fp(true); await sleep(900);
		for (let i = 0; i < 3; i++) { await click(); await sleep(1000) }
		await aim(true); await sleep(700); await cap('Burst rifle, aimed through its reflex sight', 'First person'); for (let i = 0; i < 2; i++) { await click(); await sleep(900) } await aim(false); await sleep(400);
		await cap('Burst rifle: the reload', 'First person'); await key('KeyR'); await waitReload(); await sleep(500);
		await cap('Burst rifle, over the shoulder', 'Third person'); await fp(false);  await sleep(900);
		for (let i = 0; i < 3; i++) { await click(); await sleep(1000) }
		await key('KeyR'); await waitReload(); await sleep(600);
		/* the magnum */
		await cap('Magnum revolver: a five-shot cylinder', 'First person: the HUD shows its five chambers');
		await ev(() => { clear(); arm('magnum', RiftFpArms.base('magnum')); place(2, 18, 0) }); await fp(true); await sleep(900);
		for (let i = 0; i < 3; i++) { await click(); await sleep(1100) }
		await cap('The speedloader: the unfired rounds go back to the reserve', 'First person'); await key('KeyR'); await waitReload(); await sleep(600);
		await cap('Magnum revolver, over the shoulder', 'Third person'); await fp(false);  await sleep(900);
		for (let i = 0; i < 2; i++) { await click(); await sleep(1100) } await key('KeyR'); await waitReload(); await sleep(600);
		/* the lever-action shotgun */
		await cap('Lever-action shotgun: six shells, the lever worked after each shot', 'First person');
		await ev(() => { clear(); arm('lever', RiftFpArms.base('lever')); place(3, 9, 0) }); await fp(true); await sleep(900);
		for (let i = 0; i < 3; i++) { await click(); await sleep(1300) }
		await cap('Loaded a shell at a time through the breech', 'First person: a click stops the loading after the shell in hand'); await key('KeyR'); await until(() => FpBattle.me.ammo.lever.mag >= 5, 120); await sleep(300); await click(); await sleep(1400);
		await key('KeyR'); await waitReload(); await sleep(500);
		await cap('Lever-action shotgun, over the shoulder', 'Third person'); await fp(false); await ev(() => place(4, 9, 1.5)); await sleep(900);
		for (let i = 0; i < 2; i++) { await click(); await sleep(1300) } await key('KeyR'); await waitReload(); await sleep(600);
		/* the rotary grenade launcher */
		await cap('Rotary grenade launcher: six grenades, the drum turned a click a shot', 'First person: grenades arm at 6 m, bounce until they do, burst on impact');
		await ev(() => { clear(); arm('launcher', RiftFpArms.base('launcher')); place(5, 30, -3); place(6, 31, 2); FpBattle.cam.pitch = 0.1 }); await fp(true); await sleep(900);
		for (let i = 0; i < 3; i++) { await click(); await sleep(1500) }
		await cap('Aimed: the ladder sight flips up, its marks at 25, 50 and 75 m', 'First person'); await aim(true); await sleep(1800); await click(); await sleep(1200); await aim(false); await sleep(400);
		await cap('Loaded a grenade at a time through its gate', 'First person'); await key('KeyR'); await waitReload(); await sleep(500);
		await cap('Rotary grenade launcher, over the shoulder', 'Third person'); await fp(false); await ev(() => { place(5, 30, -3); place(6, 31, 2) });  await sleep(900);
		for (let i = 0; i < 2; i++) { await click(); await sleep(1500) } await key('KeyR'); await waitReload(); await sleep(600);
		/* the neutron lancer */
		await cap('Neutron lancer: one shot through shields and up to four bodies', 'First person: three foes in a line');
		await ev(() => { clear(); arm('neutron', RiftFpArms.base('neutron')); FpBattle.cam.pitch = 0; place(7, 16, 0); place(8, 22, 0); place(9, 28, 0) }); await fp(true); await sleep(1400);
		await click(); await sleep(1800);
		await cap('Then the next cell: 4 seconds, the coils glowing and whining as they charge', 'First person: the HUD\'s charge fills'); await until(() => FpBattle.g.rounds && FpBattle.g.rounds.ready, 80); await sleep(1200);
		await cap('No shot while sprinting', 'First person'); await ev(() => { dispatchEvent(new KeyboardEvent('keydown', {code: 'ShiftLeft'})); dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyW'})) }); await sleep(400); await click(); await sleep(1400);
		await ev(() => { dispatchEvent(new KeyboardEvent('keyup', {code: 'ShiftLeft'})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyW'})) }); await sleep(500);
		await cap('Neutron lancer, braced at the hip over the shoulder', 'Third person'); await fp(false); await ev(() => { clear(); place(10, 16, 0); place(11, 22, 0); place(12, 28, 0) });  await sleep(1200);
		await click(); await sleep(1500); await until(() => FpBattle.g.rounds && FpBattle.g.rounds.ready, 80); await sleep(800);
		/* the Retro Carbine */
		await cap('Retro Carbine: 28 rounds, automatic', 'First person: the cover and rear sight slide back, the spent case thrown clear');
		await ev(() => { clear(); arm('retro', RiftFpArms.base('retro')); place(13, 25, -2); place(14, 28, 2) }); await fp(true); await sleep(1000);
		await click(); await sleep(900); await click(650); await sleep(1100);
		await cap('M: the selector to single shots', 'First person'); await key('KeyM'); await sleep(1000);
		for (let i = 0; i < 4; i++) { await click(); await sleep(500) } await sleep(400);
		await aim(true); await sleep(700); await cap('Aimed through its own peep and post', 'First person'); await click(); await sleep(700); await click(); await sleep(900); await aim(false);
		await key('KeyM'); await sleep(500);
		await cap('Reload with a round chambered: 2.4 s, the magazine rocked out and in', 'First person'); await key('KeyR'); await waitReload(); await sleep(600);
		await ev(() => { FpBattle.me.ammo.retro.mag = 2 }); await click(900); await sleep(500);
		await cap('From empty: the hammer clicks, 2.9 s, ending with the charging handle', 'First person'); await click(); await sleep(200); await waitReload(); await sleep(700);
		await cap('Retro Carbine, over the shoulder', 'Third person'); await fp(false);  await sleep(1000);
		await click(800); await sleep(900); await key('KeyR'); await waitReload(); await sleep(900);
		await cap('', '');
		await card('Flashpoint: six new weapons', 'Plan Parts 3c and 3d. The Retro Carbine is drawn from the owner\'s own blueprint.'); await sleep(3000);
		await cdp.send('Page.stopScreencast');
		/* the sound */
		const au = await f.evaluate(async () => { if (!window.__rec) return null; await new Promise(r => { __rec.onstop = r; __rec.stop() }); const b = new Blob(__chunks, {type: 'audio/webm'}), buf = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); return {at: __recAt, b64: btoa(s)} });
		if (au) { fs.writeFileSync(path.join(OUT, 'audio.webm'), Buffer.from(au.b64, 'base64')) }
		fs.writeFileSync(path.join(OUT, 'times.json'), JSON.stringify({frames, audioAt: au && au.at / 1000}));
		console.log('frames', frames.length, 'span', (frames[frames.length - 1] - frames[0]).toFixed(1), 's', 'audio', !!au);
	} catch (e) { console.log('FAILED', e && e.stack || e) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
})();
