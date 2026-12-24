/* Rifthelm's sound in space, in Chromium (Playwright) (0.8.0): a cue given a place is heard from there (a panner at
   its place from the camera, in the camera's frame), all round on Headphones (HRTF), left and right on Speakers, from
   the middle when 3D sound is off; farther off, duller; coming, higher, going, lower; a hostile ship firing off your
   left is heard on your left; a shot from behind hits from behind; the nearest ships' engines follow them; the setting
   is kept; (0.8.1) your hits on another ship tick (a hit marker), high on shields and lower on the hull; no errors.
     node tests/rifthelm_sound_browser_t.js [PORT] */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8710), RELAY = PORT + 1, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ersnd-'));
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
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']});
	try {
		const pg = await open(await br.newContext({viewport: {width: 900, height: 600}}), 'debug');
		let f = await frame(pg, () => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, () => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
		await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
		f = await frame(pg, () => window.RiftDebug && !RiftDebug.game.docked);
		/* every panner and every oscillator's first pitch, recorded */
		await f.evaluate(() => {
			window.PAN = []; window.OSC = [];
			const AC = window.AudioContext || window.webkitAudioContext, cp = AC.prototype.createPanner, co = AC.prototype.createOscillator;
			AC.prototype.createPanner = function () { const p = cp.call(this); PAN.push(p); return p };
			AC.prototype.createOscillator = function () { const o = co.call(this), sv = o.frequency.setValueAtTime.bind(o.frequency); o.frequency.setValueAtTime = (v, t) => { OSC.push(v); return sv(v, t) }; return o };
			RiftSound.unlock(); RiftDebug.game.npcs.length = 0; RiftEncounters.hostile = () => false;
		});
		const pos = p => p.positionX ? [p.positionX.value, p.positionY.value, p.positionZ.value] : null;
		/* the setting: Speakers by default; Headphones; Off */
		const A = await f.evaluate(() => { const S = RiftSound, out = {def: S.space()}; const n0 = PAN.length;
			S.cue('pulse', null, {rel: [-400, 0, 0], vel: [0, 0, 0]}); out.spk = PAN.slice(n0).map(p => p.panningModel);
			S.setSpace('headphones'); const n1 = PAN.length; S.cue('heavy', null, {rel: [0, 0, -400], vel: [0, 0, 0]}); out.hp = PAN.slice(n1).map(p => p.panningModel);
			S.setSpace('off'); const n2 = PAN.length; S.cue('driver', null, {rel: [0, 0, -400], vel: [0, 0, 0]}); out.off = PAN.length - n2;
			S.setSpace('speakers'); return out });
		ok('1. 3D sound: Speakers by default (left and right), Headphones all round (HRTF), Off from the middle', A.def == 'speakers' && A.spk.join() == 'equalpower' && A.hp.join() == 'HRTF' && A.off == 0, A);
		/* Doppler: the same shot coming and going */
		const B = await f.evaluate(() => { const S = RiftSound, f0 = () => OSC.length;
			await0(); let i = f0(); S.cue('heavy', null, {rel: [0, 0, 800], vel: [0, 0, 0]}); const still = OSC[i];
			await0(); i = f0(); S.cue('heavy', null, {rel: [0, 0, 800], vel: [0, 0, -600]}); const coming = OSC[i];
			await0(); i = f0(); S.cue('heavy', null, {rel: [0, 0, 800], vel: [0, 0, 600]}); const going = OSC[i];
			function await0() { const t = performance.now(); while (performance.now() - t < 220); }
			return {still, coming, going} });
		ok('2. a shot from something closing on you is higher, from something going away lower (Doppler)', B.coming > B.still * 1.15 && B.going < B.still * 0.9, B);
		/* in the game: a ship off your left, firing: heard from your left (in the camera's frame) */
		const C1 = await f.evaluate(() => { const D = RiftDebug, g = D.game, S = RiftShips; RiftEncounters.hostile = (pl, n) => n.id == 'gun';
			D.s.p = D.s.p.map((v, i) => v + (i == 1 ? 60000 : 0)); D.s.v = [0, 0, 0];
			D.place([{role: 'pirate', faction: RiftFactions.minors().find(m => m.type == 'criminal').id, ship: S.ships().find(h => h.id == 'pike'), where: 'war', range: 0, ai: 'attack', id: 'gun'}]);
			const n = g.npcs.find(x => x.id == 'gun'), left = RiftFlight.toWorld(D.s.q, [-1, 0, 0]); n.s.p = D.s.p.map((v, i) => v + left[i] * 600); n.s.v = [0, 0, 0];
			g.pcs.shield = g.pcs.shieldMax = 1e6; g.pcs.hull = g.pcs.hullMax = 1e6; window.P0 = PAN.length; return {left} });
		await sleep(5000);
		const C2 = await f.evaluate(() => { const D = RiftDebug, B = RiftRender.basis(D.s.q); return {pans: PAN.slice(P0).map(p => [p.positionX.value, p.positionY.value, p.positionZ.value]), r: B.r, f: B.f} });
		const side = C2.pans.map(p => p[0] * C2.r[0] + p[1] * C2.r[1] + p[2] * C2.r[2]);
		ok('3. a hostile ship off your left, firing at you: heard from your left', side.length > 2 && side.filter(x => x < -100).length >= side.length * 0.5, {n: side.length, side: side.slice(0, 8).map(Math.round)});
		/* its engine, one of the nearest: a panner kept at it */
		const E1 = await f.evaluate(() => { const D = RiftDebug, n = D.game.npcs.find(x => x.id == 'gun'), cam = D.game.camP, rel = n.s.p.map((v, i) => v - cam[i]), V = RiftSound.engineVoices().find(v => v.id == 'gun');
			return {rel, at: V && V.at, d: V && V.at ? Math.hypot(V.at[0] - rel[0], V.at[1] - rel[1], V.at[2] - rel[2]) : null} });
		ok('4. the nearest ship\'s engine is heard from where it is', E1.d != null && E1.d < 60, E1);
		/* a shot from behind hits from behind */
		const H = await f.evaluate(() => { const D = RiftDebug, g = D.game, back = RiftFlight.forward(D.s), n0 = PAN.length; RiftSound.setSpace('headphones');
			g.npcs.length = 0; window.HIT = true; const pr = {dmg: 1, kind: 'pulse', dir: back.slice(), owner: 'x'}; D.hitMe ? D.hitMe(pr) : null;
			const p = PAN.slice(n0).filter(x => x.refDistance == 25).map(x => [x.positionX.value, x.positionY.value, x.positionZ.value]), B = RiftRender.basis(D.s.q);
			return {fwd: p.map(v => v[0] * B.f[0] + v[1] * B.f[1] + v[2] * B.f[2]), has: !!D.hitMe} });
		ok('5. a shot coming from behind hits from behind', H.has && H.fwd.length == 1 && H.fwd[0] < -5, H);
		/* (0.8.1) the hit marker: your shot landing on another ship; on its shields a high tick, on its hull a lower one;
		   another ship's shot, none */
		const M = await f.evaluate(async () => {
			const D = RiftDebug, g = D.game, S = RiftShips, SND = RiftSound, heard = [], cue0 = SND.cue; SND.cue = function (k, arg, at) { heard.push([k, arg]); return cue0.apply(this, arguments) };
			g.npcs.length = 0; RiftEncounters.hostile = () => false;
			D.place([{role: 'patrol', faction: g.P.origin, ship: S.ships().find(h => h.id == 'pike'), where: 'war', range: 0, ai: 'hold', id: 'tgt'}, {role: 'patrol', faction: g.P.origin, ship: S.ships().find(h => h.id == 'pike'), where: 'war', range: 0, ai: 'hold', id: 'other'}]);
			const n = g.npcs.find(x => x.id == 'tgt'), o = g.npcs.find(x => x.id == 'other'), fw = RiftFlight.forward(D.s);
			n.s.p = D.s.p.map((v, i) => v + fw[i] * 300); n.s.v = [0, 0, 0]; o.s.p = D.s.p.map((v, i) => v + fw[i] * 300 + (i == 1 ? 200 : 0)); o.s.v = [0, 0, 0];
			n.cs.hull = n.cs.hullMax = 1e5; n.cs.shield = n.cs.shieldMax = 1e5;
			const shoot = (owner, from) => g.shots.push({ray: true, p: from.slice(), dir: n.s.p.map((v, i) => v - from[i]).map((v, _, a) => v / Math.hypot(...a)), range: 3000, owner, kind: 'pulse', dmg: 1, col: [1, 0, 0]});
			const wait = ms => new Promise(r => setTimeout(r, ms));
			shoot('me', D.s.p); await wait(400); const onShield = heard.filter(h => h[0] == 'hitmark').map(h => h[1]);
			heard.length = 0; n.cs.shield = 0; n.cs.shieldMax = 1; shoot('me', D.s.p); await wait(400); const onHull = heard.filter(h => h[0] == 'hitmark').map(h => h[1]);
			heard.length = 0; shoot('other', o.s.p); await wait(400); const theirs = heard.filter(h => h[0] == 'hitmark').length;
			SND.cue = cue0; return {onShield, onHull, theirs} });
		ok('6. your shot landing on another ship\'s shields: a hit marker, the high one', M.onShield.join() == 'shield', M);
		ok('7. on its hull: the lower one; another ship\'s hit makes none', M.onHull.join() == 'hull' && M.theirs == 0, M);
		ok('8. no errors', !errs.length, errs);
	} catch (e) { F++; console.log('FAIL (error) ' + (e.stack || e) + ' errs: ' + JSON.stringify(errs.slice(0, 3))) }
	finally { await br.close(); srv.kill() }
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
