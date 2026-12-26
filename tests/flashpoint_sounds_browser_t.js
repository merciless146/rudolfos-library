/* Rifthelm: Flashpoint's sounds and captions in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint-stage-d.md Part D10, item 1): the new sounds each make a sound of a fitting level and length (worked out by
   the browser's own audio, offline); heard in a battle by what is done (a weapon changed, a grenade thrown and landing) and by what
   it tells (the shield, the seed, a ledge, the end, once); every sound that says where something is has its caption; no errors.
     node tests/flashpoint_sounds_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const {notice} = require('./notices.js');
const PORT = +(process.argv[2] || 8931), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fps-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" allow="gamepad" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}else reply({})});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const ctx = await br.newContext({viewport: {width: 1000, height: 620}});
		/* (headless Chromium holding the pointer floods itself with mouse moves: refused here) */
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries, arg) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]'));
		/* each sound rendered by itself: its loudest, and how long it can be heard (over a two-hundredth). Measured beside sounds the game had already: a click, a ring taken, the Riftborn's horn, the loudest */
		const R = await f.evaluate(async () => { const real = window.AudioContext, rnd = Math.random, out = {}; Math.random = () => 0.37;   /* (where in the noise each begins: the same every time) */
			const one = async (name, play) => { let c; window.AudioContext = function () { c = new OfflineAudioContext(1, 44100 * 3, 44100); return c }; const S = RiftFpSound.create({volume: () => 0.8}); S.start(); play(S); const d = (await c.startRendering()).getChannelData(0); let pk = 0, end = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; if (v > 0.005) end = i } out[name] = {peak: +pk.toFixed(3), secs: +(end / 44100).toFixed(2)} };
			try { for (const [n, p] of Object.entries({click: S => S.click(), ring: S => S.ring(true), horn: S => S.rift('horn', 0, 0), small: S => S.swap('small'), medium: S => S.swap('medium'), large: S => S.swap('large'), toss: S => S.toss(0, 0, true), land: S => S.land(4, 0, 1), landfar: S => S.land(60, 0, 1), climb: S => S.climb(0, 0), ward: S => S.ward(30, 0), wards: S => { for (let i = 0; i < 40; i++) S.ward(30, 0) }, seed: S => S.rift('seed', 25, 0), won: S => S.end('won'), lost: S => S.end('lost'), draw: S => S.end('draw')})) await one(n, p) } finally { window.AudioContext = real; Math.random = rnd }
			return out });
		if (SHOTS) console.log(JSON.stringify(R));
		const top = R.horn.peak, fits = (n, a, s0, s1) => R[n].peak >= a && R[n].peak <= top && R[n].secs >= s0 && R[n].secs <= s1;
		ok('1. the new sounds are heard, none louder than the horn: a weapon changed (a large one takes longer), a throw, a landing (far off, fainter), a ledge', ['small', 'medium', 'large'].every(n => fits(n, 0.012, 0.15, 1)) && R.large.secs > R.medium.secs && fits('toss', 0.012, 0.03, 0.5) && fits('land', 0.008, 0.005, 0.3) && R.landfar.peak < R.land.peak / 2 && fits('climb', 0.012, 0.1, 0.6), R);
		ok('2. ...the shield\'s ring, no louder for forty shots at once; the seed\'s swell; the end\'s notes, over in two and a half seconds', fits('ward', 0.008, 0.03, 0.6) && R.wards.peak < R.ward.peak * 1.8 && fits('seed', 0.03, 0.3, 1.6) && ['won', 'lost', 'draw'].every(n => fits(n, 0.04, 0.6, 2.5)), R);
		await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { const m = FpDebug.game.m, G = FpDebug.Gr; m.fits = [G.stockFit('medium-assault', 'One')]; m.fit = 0; FpDebug.game.fs.a11y.captions = true });
		await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden);
		/* everyone else gone; every sound asked for and every caption noted */
		await f.evaluate(() => { const {S, me, SND, g} = FpBattle; window.HEARD = []; window.CAPS = []; for (const u of S.units) if (u != me) { u.bot = false; u.state = 'dead'; u.respawn = 1e9 } me.hp = me.suit.hp = 1e6; me.phase = 0;
			for (const k of Object.keys(SND)) if (typeof SND[k] == 'function') { const fn = SND[k]; SND[k] = function (...a) { HEARD.push([k, ...a]); return fn.apply(this, a) } }
			const push = g.caps.push; g.caps.push = function (c) { CAPS.push(c.text); return push.call(this, c) };
			window.tell = (type, o) => S.events.push(Object.assign({t: S.t, type, n: ++S.seq}, o)); window.heard = k => HEARD.filter(h => h[0] == k) });
		await pg.mouse.click(500, 310); await f.evaluate(() => window.focus()); await sleep(300);
		/* by the keys */
		for (let i = 0; i < 40 && !await f.evaluate(() => heard('swap').length); i++) { await pg.keyboard.press('q'); await sleep(250) }
		ok('3. Q: the weapon changed is heard, as large as it is', await f.evaluate(() => { const h = heard('swap'); return h.length >= 1 && h.every(x => ['small', 'medium', 'large'].includes(x[1])) }), await f.evaluate(() => heard('swap')));
		/* (thrown down, in Earth's gravity: on a lighter world one thrown high goes off in the air) */
		await f.evaluate(() => { FpBattle.S.g = 1; FpBattle.cam.pitch = -0.5 });
		for (let i = 0; i < 40 && !await f.evaluate(() => heard('toss').length); i++) { await pg.keyboard.press('g'); await sleep(250) }
		await until(() => CAPS.some(c => /^A grenade lands /.test(c)) && CAPS.some(c => /^Explosion /.test(c)), 120); await shot('1-grenade');
		const G = await f.evaluate(() => ({toss: heard('toss'), land: heard('land'), caps: CAPS})), at = x => G.caps.findIndex(c => x.test(c));
		ok('4. G: the throw is heard, then where it lands, captioned, before it goes off', G.toss.length >= 1 && G.toss[0][1] === 0 && G.toss[0][3] === true && G.land.length >= 1 && at(/^A grenade lands (ahead|behind|to the (left|right))$/) >= 0 && at(/^A grenade lands/) < at(/^Explosion/), G);
		/* by what the battle tells */
		const T = await f.evaluate(async () => { const {S, me, cam} = FpBattle, x = me.x + 10 * Math.sin(cam.yaw), z = me.z + 10 * Math.cos(cam.yaw), o = S.units.find(u => u != me); o.x = x; o.z = z; o.y = me.y; const out = {};
			for (const [type, p, want] of [['mantle', {id: o.id}, 'climb'], ['throw', {id: o.id}, 'toss'], ['bounce', {x, z, v: 0.6}, 'land'], ['shieldhit', {x, z}, 'ward'], ['seedtaken', {id: o.id}, 'rift'], ['turret', {x, z}, 'shot'], ['sentryshot', {x, z}, 'shot'], ['lance', {id: o.id, x, z}, 'rift'], ['scream', {id: o.id, x, z}, 'rift'], ['splash', {x, y: 0, z}, 'rift'], ['claw', {id: o.id, x, z, kind: 'ravager'}, 'rift'], ['coiled', {id: o.id, w: 'neutron', x, z}, 'coiled'], ['bounce', {x, z, w: 'launcher'}, 'clink']]) {
				const k = type + (p.w && type == 'bounce' ? 'L' : ''); if (type == 'bounce') { const t = S.t; while (S.t < t + 1.7) await new Promise(r => setTimeout(r, 50)) }
				const h0 = heard(want).length, c0 = CAPS.length; tell(type, p); for (let i = 0; i < 100 && heard(want).length == h0; i++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 30)); out[k] = {heard: heard(want).length - h0, cap: CAPS.slice(c0)} }
			return out });
		await shot('2-captions');
		const said = {bounce: 'A grenade lands', bounceL: 'A grenade lands', shieldhit: 'The Dreadnought\'s shield stops the shots', seedtaken: 'The Riftborn take up the seed', turret: 'The Dreadnought\'s turrets fire', sentryshot: 'A sentry turret fires', lance: 'A lance is loosed', scream: 'A Harrow screams', splash: 'A spore glob bursts', claw: 'Claws strike', coiled: 'A neutron lancer is charged'};
		ok('5. what the battle tells is heard: a ledge climbed and a throw near by, a landing, the shield, the seed, and the rest', Object.values(T).every(x => x.heard >= 1), T);
		ok('6. ...and captioned with where it is: ' + Object.keys(said).length + ' kinds', Object.entries(said).every(([k, t]) => T[k].cap.includes(t + ' ahead')), T);
		const often = await f.evaluate(async () => { const {S, me} = FpBattle, c0 = CAPS.length, t = S.t; while (S.t < t + 5.2) { tell('turret', {x: me.x, z: me.z + 20}); await new Promise(r => setTimeout(r, 40)) } return {n: CAPS.slice(c0).filter(c => /turrets/.test(c)).length, secs: S.t - t} });
		ok('7. turrets that go on firing are captioned once in five seconds, so other captions stay to be read', often.n >= 1 && often.n <= 2, often);
		/* the end */
		const E = await f.evaluate(async () => { const {S, me} = FpBattle; S.over = S.t; S.winner = me.side; for (let i = 0; i < 100 && !heard('end').length; i++) await new Promise(r => setTimeout(r, 50)); const t = S.t; for (let i = 0; i < 60 && S.t < t + 1; i++) await new Promise(r => setTimeout(r, 50)); return heard('end') });
		ok('8. the battle won: its end is heard, once', E.length == 1 && E[0][1] == 'won', E);
		ok('9. no errors', !errs.length, errs.slice(0, 4));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
