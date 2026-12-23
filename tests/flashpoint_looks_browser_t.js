/* Rifthelm: Flashpoint 0.33.0's makers' looks in Chromium (Playwright), as the Rudolf OS desktop opens it
   (docs/plan-flashpoint.md Part 2c item 4, Part 2b item 4; "The next items", entry 6): the fitting screen shows each item's
   look (its maker's band and tag, its tier's finish) in its row and its choices, and on the plan of the suit; in the
   battle the player's own Prototype plates, Contraband pack and Advanced weapon are worn with them (their meshes built
   under the look's name), the bots' Standard issue plain, without a fault.
     node tests/flashpoint_looks_browser_t.js [PORT] [SHOTDIR] */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8967), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fplk-'));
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
		await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test')) });
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const fr = () => pg.frames().find(f => f.name() == 'A');
		const until = async (test, tries) => { for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);
		await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast'));
		let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
		f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
		f = await until(() => !!document.getElementById('fpStart')); await f.fill('#fpName', 'Tova Renn'); await f.click('#fpStart');
		f = await until(() => !!document.getElementById('fpFitting')); await f.click('#fpFitting');
		f = await until(() => !!document.querySelector('.fp-plan'));
		/* 1. the starting Advanced fitting: the frame and the carbine Advanced, by a home maker; the rest Standard */
		const s1 = await f.evaluate(() => { const rows = [...document.querySelectorAll('.fp-srow')], row = sl => rows.find(r => r.dataset.slot == sl), cls = r => { const s = r && r.querySelector('svg.fp-look'); return s ? s.getAttribute('class') : '' };
			const fr = row('frame'), m = FpDebug.game.m, f = m.fits[m.fit], band = RiftFpLook.item(f.frame).band;
			return {frame: cls(fr), carbine: cls(row('mount.medium')), servos: cls(row('core.servos')), title: fr.querySelector('.fp-lookw').title, band, hasBand: !!fr.querySelector('svg.fp-look rect[fill="' + band + '"]'), text: fr.textContent, plan: document.querySelectorAll('.fp-plan .fp-planlook').length, planBand: !!document.querySelector('.fp-plan .fp-planlook rect[fill="' + band + '"]') } });
		ok('1. the fitting screen: each slot\'s row shows its item\'s look (the Advanced frame and carbine trimmed, in their maker\'s colour; the Standard servos plain), its finish named, the row\'s text unchanged', /fp-look-adv/.test(s1.frame) && /fp-look-adv/.test(s1.carbine) && /fp-look-std/.test(s1.servos) && s1.title == 'Trimmed in bright metal' && s1.hasBand && /^FrameMedium assault frame · Advanced · /.test(s1.text), s1);
		ok('2. the plan of the suit: the frame\'s maker on the front (band and tag in its colour); a Standard pack plain on the back', s1.plan == 1 && s1.planBand, s1);
		await shot('1-fitting');
		/* 3. the frame's choices: Standard plain, the Advanced in stock trimmed */
		const s3 = await f.evaluate(() => [...document.querySelectorAll('#fpOpts .fp-opt')].map(b => (b.querySelector('svg.fp-look') || {getAttribute: () => ''}).getAttribute('class') + '|' + b.textContent.slice(0, 40)));
		ok('3. the frame\'s choices each with its look: nine Standard plain, the Advanced trimmed', s3.filter(x => /fp-look-std/.test(x)).length == 9 && s3.filter(x => /fp-look-adv/.test(x)).length == 1, s3);
		/* 4. a Prototype frame from a corporation, a Contraband pack, a Prototype carbine */
		await f.evaluate(() => { const G = FpDebug.Gr, m = FpDebug.game.m, corp = G.makers().find(k => k.kind == 'corp' && G.makes(k, 'medium-assault') && G.makes(k, 'carbine'));
			let x = G.stockFit('medium-assault', 'Looks'); x.frame = G.ref('medium-assault', 'pro', corp.id); x.cores.jets = G.ref('jets', 'cb', G.makers()[1].id);   /* (Contraband from a power, which makes everything: unmarked all the same) */ x.mounts.medium = G.ref('carbine', 'pro', corp.id);
			x = G.clean(x); for (const [, r] of G.refs(x)) if (r.tier != 'std') m.stock[G.key(r)] = 5; m.fits.push(x); m.fit = m.fits.length - 1; window.CORP = corp.id; FpDebug.fitting(null, 'core.jets') });
		f = await until(() => /Looks/.test((document.querySelector('#fpFits button.on') || {}).textContent || ''));
		const s4 = await f.evaluate(() => { const row = sl => document.querySelector('.fp-srow[data-slot="' + sl + '"] svg.fp-look'); return {frame: row('frame').getAttribute('class'), jets: row('core.jets').getAttribute('class'), jetsRects: row('core.jets').querySelectorAll('rect').length, gun: row('mount.medium').getAttribute('class'), plan: document.querySelectorAll('.fp-plan .fp-planlook').length, scratch: !!document.querySelector('.fp-plan .fp-planlook path')} });
		ok('4. Prototype and Contraband: the frame and carbine with lit seams, the pack scuffed and unmarked (no band, no tag), scratched on the plan', /fp-look-pro/.test(s4.frame) && /fp-look-pro/.test(s4.gun) && /fp-look-cb/.test(s4.jets) && s4.jetsRects == 1 && s4.plan == 2 && s4.scratch, s4);
		await shot('2-fitting-pro');
		/* 5. to battle in it: the player's body, arms and weapon built with their looks, the bots' plain */
		await f.evaluate(() => FpDebug.contracts()); f = await until(() => !!document.querySelector('.fp-offer')); await f.click('.fp-offer');
		f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
		f = await until(() => window.FpBattle && FpBattle.S && FpBattle.S.t > 0.3 && FpBattle.S.t < 60 && !document.getElementById('fpBattle').hidden);
		await f.evaluate(() => { const {S, me, cam} = FpBattle; window.keep = setInterval(() => { for (const u of S.units) if (u != me) { u.aim = null; u.aimAt = S.t + 9; u.goalAt = S.t + 9; u.cd = 9; const p = window.AT && AT[u.id] || (u.side == 'A' ? [90 + u.i * 3, 100] : [-90 - u.i * 3, 100]); u.goal = p; u.x = p[0]; u.z = p[1]; u.y = RiftFpField.groundAt(u.x, u.z); if (window.FACE && AT[u.id]) { u.yaw = FACE; u.vx = 0; u.vz = 0 } } me.x = 0; me.z = 80; me.y = RiftFpField.groundAt(0, 80) }, 30);
			cam.yaw = Math.PI; cam.pitch = 0; cam.fp = true });
		await pg.mouse.click(550, 340); await sleep(1200);
		const s5 = await f.evaluate(() => { const {me, V} = FpBattle, L = me.suit.look; return {look: L, bodies: Object.keys(V.bodies), guns: Object.keys(V.guns)} });
		const corp = await f.evaluate(() => window.CORP);
		ok('5. in the battle the suit carries its looks: the Prototype plates and carbine by their maker, the Contraband pack', s5.look && s5.look.plate.tier == 'pro' && s5.look.plate.maker == corp && s5.look.pack.tier == 'cb' && s5.look.w.carbine.tier == 'pro', s5.look);
		ok('6. first person: the arms built with the frame\'s look, the carbine with its own (a mesh under the look\'s name)', s5.bodies.some(k => /^a:.*:pro:/.test(k) && /\/cb$/.test(k)) && s5.guns.some(k => k.startsWith('gun:carbine') && k.includes(':pro:' + corp)), s5);
		await shot('3-first-person');
		await f.evaluate(() => { FpBattle.cam.fp = false }); await sleep(900);
		const s7 = await f.evaluate(() => { const {V} = FpBattle; return {bodies: Object.keys(V.bodies)} });
		ok('7. over the shoulder: the player\'s body built with its looks; the bots\' bodies plain (Standard issue)', s7.bodies.some(k => /^b:A:.*:pro:.*\/cb$/.test(k)) && s7.bodies.filter(k => /^b:/.test(k) && !/:(pro|adv|s):|\/(cb|s)$/.test(k)).length >= 1, s7.bodies);
		await shot('4-shoulder');
		/* pictures: two soldiers of the player's side wearing looks, face on and from behind */
		if (SHOTS) { await f.evaluate(() => { const {S, me} = FpBattle, G = FpDebug.Gr, mk = G.makers(), a = S.units.find(u => u.id == 'A2'), b = S.units.find(u => u.id == 'A3'), c = S.units.find(u => u.id == 'A4');
				a.suit = Object.assign({}, a.suit, {look: {plate: {id: 'medium-assault', tier: 'pro', maker: mk[3].id}, pack: {id: 'jets', tier: 'adv', maker: mk[3].id}, w: {[a.weapon]: {id: a.weapon, tier: 'pro', maker: mk[3].id}}}});
				b.suit = Object.assign({}, b.suit, {look: {plate: {id: 'medium-assault', tier: 'adv', maker: mk[15].id}, pack: {id: 'jets', tier: 'pro', maker: mk[15].id}, w: {[b.weapon]: {id: b.weapon, tier: 'adv', maker: mk[15].id}}}});
				c.suit = Object.assign({}, c.suit, {look: {plate: {id: 'medium-assault', tier: 'cb'}, pack: {id: 'jets', tier: 'cb'}, w: {[c.weapon]: {id: c.weapon, tier: 'cb'}}}});
				for (const u of [a, b, c]) u.build = 'balanced'; window.AT = {A2: [-0.9, 78.2], A3: [0, 78.1], A4: [0.9, 78.2]}; window.FACE = 0; FpBattle.cam.fp = true; FpBattle.cam.yaw = Math.PI; FpBattle.cam.pitch = -0.12 });
			await sleep(1500); await f.evaluate(() => { FpBattle.me.weapon = 'pistol' }); await sleep(600); await shot('5-three-looks-front');
			await f.evaluate(() => { window.FACE = Math.PI }); await sleep(1200); await shot('6-three-looks-back');
			await f.evaluate(() => { window.AT = {A2: [0.25, 78.9], A3: [-0.9, 77], A4: [0.9, 77]}; window.FACE = -Math.PI / 2; FpBattle.cam.pitch = -0.3 }); await sleep(1200); await shot('7-weapon-side') }
		ok('8. no faults on the page', errs.length == 0, errs.slice(0, 4));
	} catch (e) { F++; console.log('FAIL thrown - ' + (e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
