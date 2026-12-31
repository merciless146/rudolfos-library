/* Rifthelm: Flashpoint's new weapons in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md
   Part 3c, item 14), a part at a time: (0.27.0) the burst rifle and the magnum revolver offered in the fitting; in a battle,
   each fired with the mouse, in first person and over the shoulder: its model drawn (the revolver's cylinder apart), its
   sounds played, its rounds on the HUD (bursts in threes, five chambers), the revolver's speedloader with its own sound.
   (0.28.0) the lever-action shotgun; (0.29.0) the rotary grenade launcher: its drum turned a click a shot, its ladder flipped up
   when aimed and its marks on the HUD, its grenades in a row, loaded one at a time through its gate, each with its sound.
   (0.30.0) the neutron lancer: its beam drawn hanging in the air, its crack, its charge on the HUD filling over 4 s with the coils'
   whine and a chime when ready; not fired while sprinting.
   (0.32.0, Part 3d item 18) the Retro Carbine: its cover and rear sight seen to slide back, the case leaving upwards, the selector moved
   with M and the HUD's mark, single shots and automatic, the two reloads (the magazine rocked out and in; from empty the charging handle),
   over the shoulder, the drum and the cassette on their tiers, the 2× optic on the shroud.
   (0.34.0, Part 3d item 14) the fitting's view of the weapon, turning; the Retro Carbine's cutaway running its cycle, and stepped.
     node tests/flashpoint_arms2_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8957), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fpa2-'));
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
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}});
window.go=s=>{const f=document.getElementById('A');f.src='about:blank';setTimeout(()=>{f.src=s},50)};</script>`);
const errs = [];
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const ctx = await br.newContext({viewport: {width: 1100, height: 680}});
		/* (the pointer lock refused, as flashpoint_weapons_browser_t.js does: the buttons work without it) */
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries, arg) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Kade Morrow'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpContracts'));
		/* ---- the fitting: the burst rifle among the primaries, the magnum among the sidearms ---- */
		await f.evaluate(() => { const m = FpDebug.game.m, G = FpDebug.Gr; m.fits = [G.stockFit('medium-assault', 'One')]; m.fit = 0 });
		await f.click('#fpFitting'); f = await until(() => !!document.querySelector('.fp-srow[data-slot="mount.medium"]')); await f.click('.fp-srow[data-slot="mount.medium"]');
		f = await until(() => /Burst rifle/.test(document.getElementById('fpOpts').textContent));
		const pick = name => f.evaluate(n => { const o = [...document.querySelectorAll('#fpOpts .fp-opt')].find(b => b.querySelector('b').textContent.startsWith(n)); if (o) o.click(); return !!o }, name);
		const p1 = await pick('Burst rifle'); f = await until(() => /Burst rifle/.test(document.getElementById('fpStats').textContent), 40);
		const st1 = await f.evaluate(() => document.getElementById('fpStats').textContent);
		await f.click('.fp-srow[data-slot="mount.small"]'); f = await until(() => /Magnum revolver/.test(document.getElementById('fpOpts').textContent), 40);
		const p2 = await pick('Magnum revolver'); await sleep(300); await shot('1-fitting');
		const sv = await pg.evaluate(() => JSON.parse(JSON.stringify(SAVES['rifthelm-merc-1'])));
		ok('1. the fitting offers both: the burst rifle shown as 17 ×3, 24 + 144; and saved on the suit', p1 && p2 && /17 ×3 · 24 \+ 144/.test(st1) && sv.fits[0].mounts.medium.id == 'burst' && sv.fits[0].mounts.small.id == 'magnum', {p1, p2, st: st1.slice(0, 300), m: sv.fits[0].mounts});
		/* ---- (0.34.0, Part 3d item 14) the armoury's view: the Retro Carbine turning, then its cutaway ---- */
		await f.click('.fp-srow[data-slot="mount.medium"]'); f = await until(() => /Retro Carbine/.test(document.getElementById('fpOpts').textContent), 40);
		await pick('Retro Carbine'); f = await until(() => !!document.querySelector('#fpArmView canvas.fp-av-3d') && /Retro Carbine/.test(document.getElementById('fpStats').textContent), 40);
		/* (what the canvas holds, read in the same frame as it is drawn) */
		const lit = () => f.evaluate(() => new Promise(res => requestAnimationFrame(() => { const cv = document.querySelector('#fpArmView canvas'), im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 160; c.height = 80; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 160, 80); const d = g.getImageData(0, 0, 160, 80).data, bg = [d[0], d[1], d[2]]; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 30) n++; res(n) }; im.src = cv.toDataURL() })));
		const av0 = await f.evaluate(() => ({cut: !!document.getElementById('fpCutaway'), label: document.querySelector('#fpArmView canvas').getAttribute('aria-label')}));
		const y0 = await f.evaluate(() => window.RiftFpArmView.current().yaw), px = await lit(); let y1 = y0; for (let i = 0; i < 100 && !(y1 > y0 + 0.1); i++) { await sleep(100); y1 = await f.evaluate(() => window.RiftFpArmView.current().yaw) }   /* (a slow machine turns it by less in a set time: looked at until it has turned, for 10 s at most) */
		const parts = await f.evaluate(() => window.RiftFpArmView.current().items());
		await shot('1b-armview');
		ok('39. the fitting shows the Retro Carbine in its slot, turning, drawn with its cover, rod, selector, trigger and magazine; a Cutaway switch beside it', av0.cut && /Retro Carbine, turning/.test(av0.label) && y1 > y0 + 0.1 && px > 300 && ['av', 'av:v', 'av:r', 'av:e', 'av:t', 'av:m'].every(i => parts.includes(i)), {av0, y0, y1, px, parts});
		await f.click('#fpCutaway'); const seen = {ph: new Set(), fwd: 0, rear: 0, up: false}; let cap = '';
		/* (looked at until all of it has been seen, for at most 40 s: the cycle comes round again, and a slow machine misses a part of any one) */
		const whole = () => seen.ph.size == 9 && Math.abs(seen.fwd - 57) < 1.5 && Math.abs(seen.rear - 71) < 1.5 && seen.up && cap;
		for (const t0 = Date.now(); !whole() && Date.now() - t0 < 40000;) { const r = await f.evaluate(() => { const sv = document.querySelector('#fpArmView svg.fp-av-cut'), cs = sv && sv.querySelector('.fp-av-case'); return sv ? {ph: +sv.dataset.phase, fwd: +sv.dataset.fwd, rear: +sv.dataset.rear, up: !!cs && /translate\([-0-9.]+,-[1-9]/.test(cs.getAttribute('transform')), cap: document.querySelector('.fp-av-cap').textContent, hid: document.querySelector('#fpArmView canvas').hidden, pr: document.getElementById('fpCutaway').getAttribute('aria-pressed')} : null });
			if (!r) { await sleep(90); continue } seen.ph.add(r.ph); seen.fwd = Math.max(seen.fwd, r.fwd); seen.rear = Math.max(seen.rear, r.rear); seen.up = seen.up || r.up; seen.hid = r.hid; seen.pr = r.pr; if (r.ph == 5 && !cap) { cap = r.cap; await shot('1c-cutaway-eject') } if (r.ph == 3 && !seen.push) { seen.push = 1; await shot('1d-cutaway-push') } await sleep(90) }
		ok('40. Cutaway: the blueprint\'s section in the canvas\'s place, the cycle running slowly through its steps (the forward assembly 4 cm back, the rear one 5 cm, the case thrown up out of the top), each step named under it', seen.pr == 'true' && seen.hid && seen.ph.size >= 7 && Math.abs(seen.fwd - 57) < 1.5 && Math.abs(seen.rear - 71) < 1.5 && seen.up && cap == '6. Eject', {ph: [...seen.ph], fwd: seen.fwd, rear: seen.rear, up: seen.up, cap, hid: seen.hid, pr: seen.pr});
		/* where motion is reduced: still, a step at a time */
		await f.evaluate(() => { FpDebug.game.fs.a11y.motion = true }); await f.click('.fp-srow[data-slot="mount.medium"]'); f = await until(() => !!document.getElementById('fpCutaway'), 40);
		await f.click('#fpCutaway'); const st = async () => f.evaluate(() => { const sv = document.querySelector('#fpArmView svg.fp-av-cut'); return sv ? {ph: +sv.dataset.phase, t: sv.dataset.t, step: !document.getElementById('fpCutStep').hidden} : null });
		const a1 = await st(); await sleep(500); const a2 = await st(); await f.click('#fpCutStep'); const a3 = await st(); await f.click('#fpCutStep'); const a4 = await st();
		ok('41. where motion is reduced the cutaway stands still and Next step goes through the cycle a step at a time', a1 && a1.step && a1.ph == 0 && a2.t == a1.t && a3.ph == 1 && a4.ph == 2, {a1, a2, a3, a4});
		await f.evaluate(() => { FpDebug.game.fs.a11y.motion = false }); await f.click('.fp-srow[data-slot="mount.medium"]'); f = await until(() => /Burst rifle/.test(document.getElementById('fpOpts').textContent), 40);
		await pick('Burst rifle'); f = await until(() => /17 ×3/.test(document.getElementById('fpStats').textContent), 40);
		await f.click('#fpDone');
		/* ---- a battle on open ground at midday, the others held far off; what is drawn, played and shown kept ---- */
		f = await until(() => !!document.getElementById('fpContracts'));
		await f.evaluate(() => { const o = FpDebug.offers(), c = o.find(x => !x.mode && x.P) || o.find(x => x.P); c.W = {kind: 'clear', next: 'clear', at: 9999}; c.battleDay = RiftFpSky.when(c.P, c.day, 12); window.FpBattle = null; FpDebug.battle(c, null) });
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && !document.getElementById('fpBattle').hidden);
		await f.evaluate(() => { const B = FpBattle, {S, me, cam, SND, R} = B; window.EV = []; window.SNDS = []; let n = 0;
			window.keep = setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.goal = [u.x, u.z]; u.cd = 9; u.x = u.side == 'A' ? 90 + u.i : -90 - u.i; u.z = 100 } me.x = 0; me.z = 80; me.sh = me.suit.sh; me.hp = me.suit.hp;
				for (const e of S.events) if (e.n > n) { n = e.n; if (e.id == me.id) EV.push({type: e.type, w: e.w}) } }, 10);
			for (const k of ['shot', 'reload']) { const f0 = SND[k]; SND[k] = function (...a) { SNDS.push({k, w: a[0]}); return f0.apply(this, a) } }
			const fr0 = R.frame; R.frame = Fr => { window.IDS = Fr.items.map(i => i.id); return fr0(Fr) };
			window.arm = id => { const w = Object.fromEntries(Object.entries(me.suit.w)); me.weapon = id; me.cd = 0; me.reload = 0; me.ammo[id] = {mag: w[id].mag, res: w[id].reserve}; EV.length = 0; SNDS.length = 0 };
			cam.pitch = 0; cam.yaw = Math.PI });
		const w0 = await f.evaluate(() => RiftFpArms.carried(FpBattle.me.suit.w));
		ok('2. in the battle with the burst rifle and the magnum', w0.join() == 'burst,magnum', w0);
		await pg.mouse.move(550, 340);
		const state = () => f.evaluate(() => ({ev: EV.slice(), snd: SNDS.slice(), rounds: FpBattle.g.rounds, ids: (window.IDS || []).filter(i => /^gun:/.test(i)), am: Object.assign({}, FpBattle.me.ammo[FpBattle.me.weapon]), reload: FpBattle.me.reload}));
		const click = async () => { await pg.mouse.down(); await sleep(60); await pg.mouse.up() };
		/* the burst rifle, in first person */
		await f.evaluate(() => { arm('burst'); FpBattle.cam.fp = true }); await sleep(500);
		await click(); await until(() => EV.filter(e => e.type == 'shot').length >= 3, 40); await sleep(200);
		let s = await state(); await shot('2-burst-fp');
		ok('3. a click of the burst rifle: three rounds, three cracks, and no more', s.ev.filter(e => e.type == 'shot' && e.w == 'burst').length == 3 && s.snd.filter(x => x.k == 'shot' && x.w == 'burst').length == 3 && s.am.mag == 21, s);
		ok('4. its rounds on the HUD in bursts of three (eight of them), and the rifle drawn in first person', s.rounds && s.rounds.kind == 'bursts' && s.rounds.groups == 8 && s.rounds.left == 21 && s.ids.some(i => i.startsWith('gun:burst')), {r: s.rounds, ids: s.ids});
		await f.evaluate(() => { FpBattle.cam.fp = false; EV.length = 0; SNDS.length = 0 }); await sleep(500);
		await click(); await until(() => EV.filter(e => e.type == 'shot').length >= 3, 40); await sleep(300);
		s = await state(); await shot('3-burst-tp');
		ok('5. over the shoulder: the rifle in the soldier\'s hands, a burst of three again', s.ids.some(i => i.startsWith('gun:burst')) && s.ev.filter(e => e.type == 'shot').length == 3 && s.am.mag == 18, {ids: s.ids, am: s.am});
		/* the magnum revolver, in first person */
		await f.evaluate(() => { arm('magnum'); FpBattle.cam.fp = true }); await sleep(600);
		await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(250);
		s = await state(); await shot('4-magnum-fp');
		ok('6. a click of the magnum: one round, its boom; four chambers left on the HUD\'s cylinder of five', s.ev.filter(e => e.type == 'shot' && e.w == 'magnum').length == 1 && s.snd.some(x => x.k == 'shot' && x.w == 'magnum') && s.rounds && s.rounds.kind == 'cylinder' && s.rounds.chambers == 5 && s.rounds.left == 4, s);
		ok('7. the revolver drawn in first person with its cylinder apart', s.ids.some(i => i.startsWith('gun:magnum')) && s.ids.includes('gun:magnum:c'), s.ids);
		await f.evaluate(async () => { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyR'})); await new Promise(r => setTimeout(r, 80)); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyR'})) });
		await until(() => FpBattle.me.reload > 0.6 && FpBattle.me.reload < 1.6, 40); s = await state(); await shot('5-magnum-load');
		ok('8. R: the speedloader (its own sound), the cylinder emptied into the reserve while it loads', s.ev.some(e => e.type == 'reload' && e.w == 'magnum') && s.snd.some(x => x.k == 'reload' && x.w == 'magnum') && s.am.mag == 0 && s.am.res == 34 && s.rounds.left == 0, s);
		await until(() => FpBattle.me.reload <= 0, 40); s = await state();
		ok('9. loaded whole: five in the cylinder, not a round lost', s.am.mag == 5 && s.am.res == 29 && s.rounds.left == 5, s.am);
		await f.evaluate(() => { FpBattle.cam.fp = false; EV.length = 0 }); await sleep(500); await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(250);
		s = await state(); await shot('6-magnum-tp');
		ok('10. over the shoulder: the revolver and its cylinder in the soldier\'s hand', s.ids.some(i => i.startsWith('gun:magnum')) && s.ids.includes('gun:magnum:c') && s.ev.some(e => e.type == 'shot' && e.w == 'magnum'), s.ids);
		/* ================= (0.28.0) the lever-action shotgun ================= */
		await f.evaluate(() => { const {me, SND, R} = FpBattle; me.suit.w = Object.assign({}, me.suit.w, {lever: RiftFpArms.base('lever')});
			for (const k of ['round', 'shut']) { const f0 = SND[k]; SND[k] = function (...a) { SNDS.push({k, w: a[0]}); return f0.apply(this, a) } }
			const fr1 = R.frame; R.frame = Fr => { const l = Fr.items.find(i => i.id == 'gun:lever:l'); window.LEV = l ? Array.from(l.rot) : null; return fr1(Fr) };
			arm('lever'); FpBattle.cam.fp = true }); await sleep(900);
		const rest = await f.evaluate(() => window.LEV);
		await click(); await until(() => EV.some(e => e.type == 'shot'), 40); const pel = await f.evaluate(() => FpBattle.S.slugs.filter(q => q.w == 'lever').length + 0);
		await until(() => FpBattle.S.t - FpBattle.me.firedAt > 0.3, 40); const swung = await f.evaluate(() => window.LEV); await shot('7-lever-fp'); await sleep(600);
		s = await state(); const back = await f.evaluate(() => window.LEV);
		/* (the angle between two of the lever's rotations; the first-person weapon is drawn scaled, so by its own size) */
		const near6 = a => Math.abs(a - Math.PI / 3) < 0.12;   /* (a sixth of a turn) */
		const dot9 = (a, b) => a.reduce((x, v, i) => x + v * b[i], 0), turn = (a, b) => a && b ? Math.acos(Math.max(-1, Math.min(1, (dot9(a, b) / Math.sqrt(dot9(a, a) * dot9(b, b)) * 3 - 1) / 2))) : -1;
		ok('11. a click of the shotgun: one shell, its blast, five left of the six shells on the HUD', s.ev.filter(e => e.type == 'shot' && e.w == 'lever').length == 1 && s.snd.some(x => x.k == 'shot' && x.w == 'lever') && s.rounds && s.rounds.kind == 'shells' && s.rounds.n == 6 && s.rounds.left == 5, {ev: s.ev, r: s.rounds, pel});
		ok('12. drawn in first person with its lever apart; the lever swings down after the shot and comes back', s.ids.some(i => i.startsWith('gun:lever')) && s.ids.includes('gun:lever:l') && turn(rest, swung) > 0.4 && turn(rest, back) < 0.05, {ids: s.ids, swung: turn(rest, swung), back: turn(rest, back)});
		/* R: a shell at a time */
		await f.evaluate(() => { FpBattle.me.ammo.lever.mag = 2; EV.length = 0; SNDS.length = 0 });
		await f.evaluate(async () => { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyR'})); await new Promise(r => setTimeout(r, 80)); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyR'})) });
		await until(() => FpBattle.me.ammo.lever.mag == 4, 60); s = await state(); const open = await f.evaluate(() => window.LEV); await shot('8-lever-load');
		ok('13. R: the action opened (the lever held down), and shells go in one at a time, each with its sound, the HUD\'s row filling', s.ev.some(e => e.type == 'reload' && e.w == 'lever') && s.ev.filter(e => e.type == 'round').length == 2 && s.snd.filter(x => x.k == 'round').length == 2 && s.rounds.left == 4 && s.rounds.loading && turn(rest, open) > 0.6, {ev: s.ev, snd: s.snd, r: s.rounds, open: turn(rest, open)});
		/* a click stops it after the shell in hand, and fires */
		await click(); await until(() => EV.some(e => e.type == 'shot'), 60); s = await state();
		ok('14. a click while loading: the shell in hand goes in, the action shuts, and it fires (five in, then four)', s.ev.filter(e => e.type == 'round').length == 3 && s.ev.some(e => e.type == 'loaded') && s.snd.some(x => x.k == 'shut') && s.ev.filter(e => e.type == 'shot').length == 1 && s.am.mag == 4 && !s.rounds.loading, {ev: s.ev, am: s.am});
		await f.evaluate(() => { FpBattle.cam.fp = false; EV.length = 0 }); await sleep(900); await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(300);
		s = await state(); await shot('9-lever-tp');
		ok('15. over the shoulder: the shotgun and its lever in the soldier\'s hands', s.ids.some(i => i.startsWith('gun:lever')) && s.ids.includes('gun:lever:l') && s.ev.some(e => e.type == 'shot' && e.w == 'lever'), s.ids);
		/* ================= (0.29.0) the rotary grenade launcher ================= */
		await f.evaluate(() => { const {me, SND, R} = FpBattle; me.suit.w = Object.assign({}, me.suit.w, {launcher: RiftFpArms.base('launcher')});
			for (const k of ['clink']) { const f0 = SND[k]; SND[k] = function (...a) { SNDS.push({k, w: a[0]}); return f0.apply(this, a) } }
			const fr2 = R.frame; R.frame = Fr => { const it = id => { const l = Fr.items.findLast(i => i.id == id);   /* (the player's: drawn after the soldiers, whose grenadiers carry one too) */ return l ? Array.from(l.rot) : null }; window.DRUM = it('gun:launcher:d'); window.LAD = it('gun:launcher:s'); window.GATE = it('gun:launcher:g'); window.LG = Fr.items.some(i => i.id == 'lgren'); return fr2(Fr) };
			arm('launcher'); FpBattle.cam.fp = true; FpBattle.cam.pitch = 0.12 }); await sleep(900);
		const d0 = await f.evaluate(() => ({drum: window.DRUM, lad: window.LAD, gate: window.GATE}));
		await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(120); const inAir = await f.evaluate(() => window.LG); await sleep(400);
		s = await state(); const d1 = await f.evaluate(() => ({drum: window.DRUM})); await shot('10-launcher-fp');
		ok('17. a click of the grenade launcher: one grenade (drawn in flight), its thump; five of its six grenades left in the HUD\'s row', s.ev.filter(e => e.type == 'shot' && e.w == 'launcher').length == 1 && s.snd.some(x => x.k == 'shot' && x.w == 'launcher') && inAir && s.rounds && s.rounds.kind == 'grenades' && s.rounds.n == 6 && s.rounds.left == 5, {ev: s.ev, r: s.rounds, inAir});
		ok('18. drawn in first person with its drum, gate and ladder apart; the drum turned a sixth (a click) by the shot', s.ids.includes('gun:launcher') && ['d', 'g', 's'].every(k => s.ids.includes('gun:launcher:' + k)) && near6(turn(d0.drum, d1.drum)), {ids: s.ids, turned: turn(d0.drum, d1.drum)});
		/* aimed: the ladder flips up, and its marks show on the HUD */
		await pg.mouse.down({button: 'right'}); await until(() => FpBattle.me.raise >= 1, 40); await sleep(300);
		const lad = await f.evaluate(() => ({g: FpBattle.g.ladder, rot: window.LAD})); await shot('11-launcher-ladder'); await pg.mouse.up({button: 'right'});
		ok('19. aimed: the ladder flips up from flat, and the HUD shows its marks at 25, 50 and 75 m, each further below the post', lad.g && lad.g.map(q => q.m).join() == '25,50,75' && lad.g[0].dy > 0 && lad.g[1].dy > lad.g[0].dy && lad.g[2].dy > lad.g[1].dy && turn(d0.lad, lad.rot) > 1.3, {g: lad.g, flip: turn(d0.lad, lad.rot)});
		await sleep(400);
		/* R: a grenade at a time through the gate */
		await f.evaluate(() => { FpBattle.me.ammo.launcher.mag = 2; EV.length = 0; SNDS.length = 0 });
		await f.evaluate(async () => { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyR'})); await new Promise(r => setTimeout(r, 80)); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyR'})) });
		await until(() => FpBattle.me.ammo.launcher.mag == 4, 60); s = await state(); const g1 = await f.evaluate(() => window.GATE); await shot('12-launcher-load');
		ok('20. R: the gate swung open, and grenades go in one at a time, each with its push and click, the HUD\'s row filling', s.ev.some(e => e.type == 'reload' && e.w == 'launcher') && s.snd.some(x => x.k == 'reload' && x.w == 'launcher') && s.ev.filter(e => e.type == 'round').length == 2 && s.snd.filter(x => x.k == 'round' && x.w == 'launcher').length == 2 && s.rounds.left == 4 && s.rounds.loading && turn(d0.gate, g1) > 0.6, {ev: s.ev, snd: s.snd, r: s.rounds, gate: turn(d0.gate, g1)});
		await until(() => !FpBattle.me.loading, 60);
		await f.evaluate(() => { FpBattle.cam.fp = false; EV.length = 0; SNDS.length = 0 }); await sleep(900); await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(300);
		s = await state(); await shot('13-launcher-tp');
		ok('21. over the shoulder: the launcher, its drum and ladder in the soldier\'s hands, its thump', s.ids.includes('gun:launcher') && s.ids.includes('gun:launcher:d') && s.ids.includes('gun:launcher:s') && s.ev.some(e => e.type == 'shot' && e.w == 'launcher') && s.snd.some(x => x.k == 'shot' && x.w == 'launcher'), s.ids);
		/* ================= (0.30.0) the neutron lancer ================= */
		await f.evaluate(() => { const {me, SND, R, S} = FpBattle; me.suit.w = Object.assign({}, me.suit.w, {neutron: RiftFpArms.base('neutron')}); window.WH = [];
			for (const k of ['coiled']) { const f0 = SND[k]; SND[k] = function (...a) { SNDS.push({k, w: a[0]}); return f0.apply(this, a) } }
			{ const f0 = SND.whine; SND.whine = function (k, ready) { WH.push([+k.toFixed(3), !!ready]); if (WH.length > 400) WH.shift(); return f0.apply(this, arguments) } }
			const fr3 = R.frame; R.frame = Fr => { window.BEAM = Fr.items.some(i => i.id == 'beamN'); return fr3(Fr) };
			arm('neutron'); FpBattle.cam.fp = true; FpBattle.cam.pitch = 0 }); await sleep(1200);
		const r0 = await f.evaluate(() => FpBattle.g.rounds);
		await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(80); const bm = await f.evaluate(() => ({beam: window.BEAM, tr: FpBattle.S.trails.filter(r => r.kind == 'neutron').length})); await shot('14-neutron-fp');
		await sleep(400); const gone = await f.evaluate(() => window.BEAM);
		s = await state();
		ok('23. the neutron lancer ready (its charge full and white on the HUD); a click: one beam, its crack, drawn hanging in the air and gone after 0.4 s', r0 && r0.kind == 'charge' && r0.ready && r0.k == 1 && s.ev.filter(e => e.type == 'shot' && e.w == 'neutron').length == 1 && s.snd.some(x => x.k == 'shot' && x.w == 'neutron') && bm.beam && bm.tr == 1 && !gone, {r0, ev: s.ev, bm, gone});
		ok('24. drawn in first person; at once the next cell going in: its sound, the charge empty and filling', s.ids.includes('gun:neutron') && s.ev.some(e => e.type == 'reload' && e.w == 'neutron') && s.snd.some(x => x.k == 'reload' && x.w == 'neutron') && s.rounds.kind == 'charge' && !s.rounds.ready && s.rounds.k > 0 && s.rounds.k < 0.5, {ids: s.ids, r: s.rounds});
		await until(() => FpBattle.g.rounds && FpBattle.g.rounds.k > 0.45, 40); const half = await f.evaluate(() => ({r: FpBattle.g.rounds, wh: WH.slice(-3)})); await shot('15-neutron-charging');
		await until(() => FpBattle.g.rounds && FpBattle.g.rounds.ready, 60); await sleep(200); s = await state(); const wh = await f.evaluate(() => WH.slice());
		const rising = wh.filter(x => !x[1]).map(x => x[0]), up = rising.length > 10 && rising.slice(1).every((x, i) => x >= rising[i] - 1e-9);
		ok('25. the coils charge over 4 s (half way at 2 s), their whine rising with them; then a chime, a round in, the charge white', half.r.k > 0.45 && half.r.k < 0.75 && up && wh[wh.length - 1][1] && s.ev.some(e => e.type == 'coiled') && s.snd.some(x => x.k == 'coiled') && s.am.mag == 1 && s.rounds.ready, {half, n: rising.length, up, last: wh.slice(-2), am: s.am});
		/* sprinting: no shot */
		await f.evaluate(() => { EV.length = 0; SNDS.length = 0; dispatchEvent(new KeyboardEvent('keydown', {code: 'ShiftLeft'})); dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyW'})) }); await sleep(300);
		await click(); await sleep(400); const spr = await f.evaluate(() => ({ev: EV.slice(), r: FpBattle.g.rounds}));
		await f.evaluate(() => { dispatchEvent(new KeyboardEvent('keyup', {code: 'ShiftLeft'})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyW'})) }); await sleep(300);
		ok('26. sprinting, a click fires nothing, and the HUD says why', !spr.ev.some(e => e.type == 'shot') && spr.r && spr.r.unbraced && spr.r.ready, spr);
		await f.evaluate(() => { FpBattle.cam.fp = false; EV.length = 0; SNDS.length = 0 }); await sleep(900); await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(60);
		s = await state(); const bt = await f.evaluate(() => window.BEAM); await shot('16-neutron-tp');
		ok('27. over the shoulder: the lancer braced at the soldier\'s hip, its beam and its crack', s.ids.includes('gun:neutron') && bt && s.ev.some(e => e.type == 'shot' && e.w == 'neutron') && s.snd.some(x => x.k == 'shot' && x.w == 'neutron'), {ids: s.ids, bt});
		/* ================= (0.32.0, Part 3d) the Retro Carbine ================= */
		await f.evaluate(() => { const {me, SND, R, V} = FpBattle; me.suit.w = Object.assign({}, me.suit.w, {retro: RiftFpArms.base('retro')});
			for (const k of ['selector', 'rack', 'dry', 'reset']) { const f0 = SND[k]; SND[k] = function (...a) { SNDS.push({k, w: a[0]}); return f0.apply(this, a) } }
			{ const f0 = SND.reload; SND.reload = function (w, o) { SNDS.push({k: 'reload', w, dur: o && o.dur, empty: o && o.empty, feed: o && o.feed}); return f0.apply(this, arguments) } }
			window.RT = {back: 0, up: -1, cases: 0};
			const fr4 = R.frame; R.frame = Fr => { const near = i => Math.hypot(i.pos[0] - me.x, i.pos[2] - me.z) < 4, own = Fr.items.filter(i => i.id.startsWith('gun:retro') && near(i)), gun = own.findLast(i => /^gun:retro(:|$)/.test(i.id) && !/:[vrmet](:|$)/.test(i.id));
				RT.back = Math.max(RT.back, V.retroBack || 0); RT.cases = Math.max(RT.cases, V.retroCases || 0);
				if (gun) { const u = gun.rot.slice(3, 6), L = Math.hypot(...u); for (const c of Fr.items.filter(i => i.id == 'rcase')) RT.up = Math.max(RT.up, ((c.pos[0] - gun.pos[0]) * u[0] + (c.pos[1] - gun.pos[1]) * u[1] + (c.pos[2] - gun.pos[2]) * u[2]) / L / L) }
				const sel = own.findLast(i => i.id == 'gun:retro:e'), mg = own.findLast(i => i.id.startsWith('gun:retro:m:')); RT.sel = sel ? Array.from(sel.rot) : null; RT.mag = mg ? {id: mg.id, rot: Array.from(mg.rot)} : null; RT.feeds = own.filter(i => i.id.startsWith('gun:retro:m:')).map(i => i.id); return fr4(Fr) };
			arm('retro'); FpBattle.cam.fp = true; FpBattle.cam.pitch = 0 }); await sleep(900);
		const sel0 = await f.evaluate(() => RT.sel), mag0 = await f.evaluate(() => RT.mag);
		await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(30); await shot('17-retro-fp-cycle'); await sleep(400);
		s = await state(); const rt = await f.evaluate(() => Object.assign({}, RT));
		ok('29. a click of the Retro Carbine: one round, its crack; 27 of its 28 on the HUD, AUTO marked over them', s.ev.filter(e => e.type == 'shot' && e.w == 'retro').length == 1 && s.snd.some(x => x.k == 'shot' && x.w == 'retro') && s.rounds && s.rounds.kind == 'magazine' && s.rounds.n == 28 && s.rounds.left == 27 && s.rounds.mode == 'auto', {ev: s.ev, r: s.rounds});
		ok('30. drawn in first person with its cover, rod, selector, trigger and magazine apart; the cover and rear sight slid back 4 cm by the shot, and the spent case thrown up out of the top', ['gun:retro', 'gun:retro:v', 'gun:retro:r', 'gun:retro:e', 'gun:retro:t', 'gun:retro:m:magazine'].every(i => s.ids.includes(i)) && rt.back > 0.035 && rt.back <= 0.0401 && rt.cases >= 1 && rt.up > 0.12, {ids: s.ids, rt});
		/* the selector: M */
		await f.evaluate(async () => { EV.length = 0; SNDS.length = 0; dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyM'})); await new Promise(r => setTimeout(r, 80)); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyM'})) }); await sleep(400);
		s = await state(); const sel1 = await f.evaluate(() => RT.sel); await shot('18-retro-single');
		ok('31. M: the selector moved with its click, and SINGLE marked on the HUD', s.ev.some(e => e.type == 'mode') && s.snd.some(x => x.k == 'selector') && s.rounds.mode == 'semi' && turn(sel0, sel1) > 0.4, {ev: s.ev, r: s.rounds, sel: turn(sel0, sel1)});
		await f.evaluate(() => { EV.length = 0; SNDS.length = 0 }); await pg.mouse.down(); await sleep(700); await pg.mouse.up(); await sleep(200); s = await state();
		ok('32. single: the trigger held 0.7 s fires once, and letting go clicks the disconnector', s.ev.filter(e => e.type == 'shot').length == 1 && s.snd.some(x => x.k == 'reset'), s.ev);
		await f.evaluate(async () => { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyM'})); await new Promise(r => setTimeout(r, 80)); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyM'})); EV.length = 0 }); await sleep(300);
		await pg.mouse.down(); await sleep(700); await pg.mouse.up(); await sleep(200); s = await state(); await f.evaluate(() => { RT.cases = 0 });
		ok('33. automatic again: the trigger held 0.7 s, four or more rounds', s.ev.filter(e => e.type == 'shot').length >= 4 && s.rounds.mode == 'auto', s.ev.filter(e => e.type == 'shot').length);
		/* aimed through its own peep */
		await pg.mouse.down({button: 'right'}); await until(() => FpBattle.me.raise >= 1, 40); await sleep(400); await shot('19-retro-peep'); await pg.mouse.up({button: 'right'}); await sleep(300);
		/* R with a round chambered */
		await f.evaluate(() => { EV.length = 0; SNDS.length = 0 }); await f.evaluate(async () => { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyR'})); await new Promise(r => setTimeout(r, 80)); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyR'})) });
		await until(() => FpBattle.me.reloadT - FpBattle.me.reload > 0.25, 40); const rock = await f.evaluate(() => RT.mag); await shot('20-retro-reload');
		await until(() => FpBattle.me.reloadT - FpBattle.me.reload > 0.85, 40); const mgone = await f.evaluate(() => RT.mag);
		await until(() => FpBattle.me.reload <= 0, 60); s = await state();
		ok('34. R with a round chambered: 2.4 s, its sound timed to it; the magazine rocked forward about its hook, then out of sight, then back home full', s.snd.some(x => x.k == 'reload' && x.w == 'retro' && Math.abs(x.dur - 2.4) < 0.05 && !x.empty) && rock && turn(mag0.rot, rock.rot) > 0.2 && !mgone && s.am.mag == 28 && !s.snd.some(x => x.k == 'rack'), {snd: s.snd, rock: rock && turn(mag0.rot, rock.rot), mgone, am: s.am});
		/* from empty: the hammer on nothing, the reload and the charging handle */
		await f.evaluate(() => { FpBattle.me.ammo.retro.mag = 0; EV.length = 0; SNDS.length = 0; RT.back = 0 }); await click();
		await until(() => FpBattle.me.reload > 0 && FpBattle.me.reload < 0.3, 60); await shot('21-retro-charging-handle'); await until(() => FpBattle.me.reload <= 0, 40); s = await state(); const rb = await f.evaluate(() => RT.back);
		ok('35. from empty: the hammer\'s dry click, 2.9 s, and the rear sight pulled back past a shot\'s travel and let fly, with its sound', s.snd.some(x => x.k == 'dry') && s.snd.some(x => x.k == 'reload' && Math.abs(x.dur - 2.9) < 0.05 && x.empty) && s.snd.some(x => x.k == 'rack') && rb > 0.045 && s.am.mag == 28, {snd: s.snd, rb});
		/* over the shoulder */
		await f.evaluate(() => { FpBattle.cam.fp = false; EV.length = 0; SNDS.length = 0 }); await sleep(900); await click(); await until(() => EV.some(e => e.type == 'shot'), 40); await sleep(40); await shot('22-retro-tp'); await sleep(250);
		s = await state();
		ok('36. over the shoulder: the carbine with its cover, rod and magazine in the soldier\'s hands, its crack', ['gun:retro', 'gun:retro:v', 'gun:retro:r', 'gun:retro:m:magazine'].every(i => s.ids.includes(i)) && s.snd.some(x => x.k == 'shot' && x.w == 'retro'), s.ids);
		/* its tiers: a drum, a cassette; an optic on the shroud */
		const tier = async (t, optic) => { await f.evaluate(([t, optic]) => { const G = RiftFpGear; const home = Object.values(G.makers()).find(x => x.makes && x.makes.retro && x.kind == 'corp'); let fit = G.put(G.stockFit('medium-assault'), 'mount.medium', G.ref('retro', t, t == 'std' ? undefined : home.id)); if (optic) fit = G.put(fit, 'optic.medium', G.ref(optic));
			const w = G.derive(fit).w.retro; FpBattle.me.suit.w = Object.assign({}, FpBattle.me.suit.w, {retro: w}); arm('retro') }, [t, optic]); await sleep(700); return f.evaluate(() => ({feeds: RT.feeds, ids: (window.IDS || []).filter(i => /^gun:retro/.test(i)), r: FpBattle.g.rounds})) };   /* (feeds: the player's own, near them; the soldiers' fifths carry it too) */
		const dr = await tier('pro'); await shot('23-retro-drum'); await f.evaluate(() => { FpBattle.cam.fp = true }); await sleep(600); await shot('24-retro-drum-fp');
		const cs = await tier('cb'); await shot('25-retro-cassette-fp'); await f.evaluate(() => { FpBattle.cam.fp = false }); await sleep(600); await shot('26-retro-cassette-tp');
		ok('37. a Prototype copy fed by a drum (56 on the HUD), a Contraband by a cassette (84), each drawn in the magazine\'s place', dr.feeds.includes('gun:retro:m:drum') && !dr.feeds.includes('gun:retro:m:magazine') && dr.r.n == 56 && cs.feeds.includes('gun:retro:m:cassette') && cs.r.n == 84, {dr, cs});
		const op = await tier('std', 'optic'); await f.evaluate(() => { FpBattle.cam.fp = true }); await pg.mouse.down({button: 'right'}); await until(() => FpBattle.me.raise >= 1, 40); await sleep(400); await shot('27-retro-optic'); await pg.mouse.up({button: 'right'});
		ok('38. the 2× optic on its mount over the fixed shroud', op.ids.includes('gun:retro:optic'), op.ids);
		ok('28. no errors', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
