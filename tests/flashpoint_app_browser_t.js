/* Rifthelm's app with its two games, in Chromium (Playwright), as the Rudolf OS desktop opens it (docs/plan-flashpoint.md
   Part 0; Stage A, item 1): the choice of games on a first launch, remembered; Flashpoint's mercenaries' screen and a
   new mercenary saved beside the pilots; switching between the games; and both games open at once in two windows,
   saving the one galaxy without undoing each other.
     node tests/flashpoint_app_browser_t.js [PORT] [SHOTDIR] */
const FPV = /const BUILD = \{name: 'Rifthelm: Flashpoint', version: '([^']+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint/flashpoint.js'), 'utf8'))[1];   /* Flashpoint's own version */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8860), TOP = path.join(__dirname, '..'), SHOTS = process.argv[3] || null;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'fp-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
/* a desktop with two windows of the same app (A and B), keeping one set of saves for both, as Rudolf OS keeps a
   package's saves */
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden;display:flex">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><iframe name=B id=B sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:0;height:100vh"></iframe><script>
window.SAVES={};
addEventListener('message',e=>{const f=[...document.querySelectorAll('iframe')].find(x=>x.contentWindow===e.source);if(!f)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=JSON.parse(JSON.stringify(m.data));reply({})}});
window.send=(n,o)=>document.getElementById(n).contentWindow.postMessage(Object.assign({rudolfGame:1},o),'*');
window.show=n=>{for(const f of document.querySelectorAll('iframe'))f.style.width=f.id==n?'100vw':'0'};</script>`);
const errs = [];
async function frame(pg, name, test, tries) {
	const fr = () => pg.frames().find(f => f.name() == name);
	for (let i = 0; i < (tries || 300); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) }
	return null;
}
(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
	await sleep(800);
	const br = await chromium.launch();
	try {
		const ctx = await br.newContext({viewport: {width: 1100, height: 720}});
		const pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !/focus-without-user-activation/.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
		const S = () => pg.evaluate(() => JSON.parse(JSON.stringify(SAVES)));
		const load = async (name, src) => { await pg.evaluate(([n, s]) => { show(n); document.getElementById(n).src = 'about:blank'; setTimeout(() => { document.getElementById(n).src = s }, 50) }, [name, src]); await sleep(300) };
		const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html`);

		/* 1. a first launch: the choice */
		await load('A', 'www/index.html');
		let f = await frame(pg, 'A', () => !!document.getElementById('gameChoice'));
		const ch = f && await f.evaluate(() => ({games: [...document.querySelectorAll('#gameChoice button[data-g]')].map(b => b.dataset.g), h: document.getElementById('gcT').textContent}));
		ok('1. a first launch opens on the choice of the two games', ch && ch.games.join() == 'rifthelm,flashpoint' && ch.h == 'Choose a game', ch);
		await shot('1-choice');
		await f.click('#gameChoice button[data-g=flashpoint]');
		f = await frame(pg, 'A', () => location.pathname.endsWith('/flashpoint/index.html') && !!document.getElementById('fpSlots'));
		let sv = await S();
		const slots = f && await f.evaluate(() => ({rows: document.querySelectorAll('.fp-slot').length, nw: document.querySelectorAll('[data-new]').length, h: document.getElementById('ovT').textContent, build: document.querySelector('.build').textContent}));
		ok('2. Flashpoint chosen: remembered, and its page opens on the mercenaries\' six slots, with its own version', slots && sv['rifthelm-app'] && sv['rifthelm-app'].game == 'flashpoint' && slots.rows == 6 && slots.nw == 6 && slots.h == 'Your mercenaries' && slots.build == 'Rifthelm: Flashpoint ' + FPV, {slots, app: sv['rifthelm-app']});
		await shot('2-mercs');
		await f.click('#ovBody button[data-new="0"]');
		f = await frame(pg, 'A', () => !!document.querySelector('#ovBody button[data-id]'));
		const powers = await f.evaluate(() => document.querySelectorAll('#ovBody button[data-id]').length);
		await shot('3-home-power');
		const pick = await f.evaluate(() => document.querySelectorAll('#ovBody button[data-id]')[2].dataset.id);
		await f.click(`#ovBody button[data-id="${pick}"]`);
		f = await frame(pg, 'A', () => !!document.getElementById('fpStart'));
		await f.fill('#fpName', 'Vale Orsk'); await f.check('input[name=fpDiff][value=admiral]');
		await shot('4-new-merc');
		await f.click('#fpStart');
		f = await frame(pg, 'A', () => !!document.getElementById('fpWars'));
		await sleep(400); sv = await S();
		const hm = f && await f.evaluate(() => ({h: document.getElementById('ovT').textContent, wars: document.querySelectorAll('.fp-war').length, money: document.getElementById('fpMoney').textContent}));
		ok('3. a new mercenary: twelve great powers to come from; their screen (name, money, their home power\'s wars)', powers == 12 && hm && hm.h == 'Vale Orsk' && /\d/.test(hm.money), {powers, hm});
		const m1 = sv['rifthelm-merc-1'], g = sv['rifthelm-galaxy'];
		ok('4. saved: the mercenary as m1 in merc-1, their summary in the galaxy\'s first mercenary slot, the galaxy\'s revision', m1 && m1.id == 'm1' && m1.origin == pick && m1.diff == 'admiral' && g && g.mercs[0] && g.mercs[0].id == 'm1' && g.mcur == 0 && g.mseq == 1 && g.rev >= 1 && sv['rifthelm-galaxy-rev'].rev == g.rev && g.slots.every(x => x === null), {m1, mercs: g && g.mercs});
		await shot('5-merc-screen');

		/* 2. launched again: straight to the game remembered */
		await load('A', 'www/index.html');
		f = await frame(pg, 'A', () => !!document.getElementById('fpWars') || !!document.getElementById('gameChoice'));
		const again = f && await f.evaluate(() => ({fp: location.pathname.endsWith('/flashpoint/index.html'), h: document.getElementById('ovT') && document.getElementById('ovT').textContent, choice: !!document.getElementById('gameChoice')}));
		ok('5. launched again, the app goes straight to Flashpoint and the mercenary played last', again && again.fp && !again.choice && again.h == 'Vale Orsk', again);
		/* 3. switching to Rifthelm */
		await f.click('#playRifthelm');
		f = await frame(pg, 'A', () => !location.pathname.endsWith('/flashpoint/index.html') && !!document.querySelector('#ovBody button[data-i]'));
		sv = await S();
		ok('6. Play Rifthelm: remembered, and Rifthelm opens on a new pilot\'s origins (no pilots yet)', f && sv['rifthelm-app'].game == 'rifthelm', sv['rifthelm-app']);
		/* a pilot, with the test's hooks (?debug: the address keeps the page's own game) */
		await load('A', 'www/index.html?debug');
		f = await frame(pg, 'A', () => !!document.querySelector('#ovBody button[data-i]'));
		await f.click('#ovBody button[data-i="0"]');
		f = await frame(pg, 'A', () => !!document.getElementById('crStart')); await f.click('#crStart');
		f = await frame(pg, 'A', () => window.RiftDebug && RiftDebug.game.docked);
		await f.evaluate(() => RiftDebug.persist()); await sleep(1600); sv = await S();
		ok('7. Rifthelm\'s first pilot (p1) is saved into the same galaxy: the mercenary\'s slot stays', sv['rifthelm-galaxy'].slots[0] && sv['rifthelm-galaxy'].slots[0].id == 'p1' && sv['rifthelm-galaxy'].mercs[0] && sv['rifthelm-galaxy'].mercs[0].id == 'm1' && sv['rifthelm-pilot-1'], sv['rifthelm-galaxy'].mercs);
		await pg.evaluate(() => send('A', {op: 'pause'})); await sleep(600);
		const menu = await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].map(b => b.textContent));
		ok('8. Rifthelm\'s pause menu offers the other game (Play Flashpoint) beside Pilots', menu.includes('Play Flashpoint') && menu.includes('Pilots'), menu);
		await shot('6-rifthelm-pause');
		await f.evaluate(() => [...document.querySelectorAll('#ovBtns button')].find(b => b.textContent == 'Resume').click());

		/* 4. both open at once: Flashpoint in window B makes a second mercenary while Rifthelm plays on in A */
		await load('B', 'www/flashpoint/index.html?mercs&debug');
		let fb = await frame(pg, 'B', () => !!document.getElementById('fpSlots'));
		await fb.click('#ovBody button[data-new="1"]');
		fb = await frame(pg, 'B', () => !!document.querySelector('#ovBody button[data-id]')); await fb.click('#ovBody button[data-id]');
		fb = await frame(pg, 'B', () => !!document.getElementById('fpStart')); await fb.fill('#fpName', 'Tamsin Rook'); await fb.click('#fpStart');
		fb = await frame(pg, 'B', () => !!document.getElementById('fpWars')); await sleep(400);
		sv = await S(); const revB = sv['rifthelm-galaxy'].rev;
		ok('9. a second window, Flashpoint, adds mercenary m2 in slot 2 (the first stays)', sv['rifthelm-galaxy'].mercs[1] && sv['rifthelm-galaxy'].mercs[1].id == 'm2' && sv['rifthelm-galaxy'].mercs[0].id == 'm1' && sv['rifthelm-merc-2'] && sv['rifthelm-merc-2'].id == 'm2', sv['rifthelm-galaxy'].mercs);
		/* Rifthelm, still holding the galaxy as it loaded it, fights for its side and saves */
		const ev = await f.evaluate(() => { const g = RiftDebug.game, e = {war: 'fp-test', system: 'fp-test-sys', side: g.P.origin, effort: 3, day: Math.floor(g.day)}; g.P.warEvents.push(e); return e });
		await f.evaluate(() => RiftDebug.persist());
		for (let i = 0; i < 80; i++) { sv = await S(); if (sv['rifthelm-galaxy'].rev > revB) break; await sleep(100) }
		await sleep(300); sv = await S();
		const inA = await f.evaluate(() => RiftDebug.game.galaxy.mercs.map(x => x && x.id));
		ok('10. Rifthelm, finding that the galaxy moved, merges before saving: both mercenaries, its pilot and its war event are in the record', sv['rifthelm-galaxy'].rev == revB + 1 && sv['rifthelm-galaxy'].mercs[1] && sv['rifthelm-galaxy'].mercs[1].id == 'm2' && sv['rifthelm-galaxy'].slots[0].id == 'p1' && sv['rifthelm-galaxy'].world.warEvents.some(e => e.war == 'fp-test'), {rev: sv['rifthelm-galaxy'].rev, revB});
		ok('11. … and takes in what came: Rifthelm\'s own galaxy now shows the second mercenary', inA[1] == 'm2', inA);
		/* Flashpoint saves again: Rifthelm's pilot and war event stay */
		await fb.evaluate(() => FpDebug.persist()); await sleep(400); sv = await S();
		const fpSees = await fb.evaluate(() => FpDebug.game.gal.world.warEvents.some(e => e.war == 'fp-test'));
		ok('12. Flashpoint saving after that keeps Rifthelm\'s pilot and its war event, and sees the event itself', sv['rifthelm-galaxy'].slots[0].id == 'p1' && sv['rifthelm-galaxy'].world.warEvents.some(e => e.war == 'fp-test') && sv['rifthelm-galaxy'].mercs.filter(Boolean).length == 2 && fpSees, {fpSees});
		await pg.evaluate(() => show('B')); await sleep(300); await shot('7-flashpoint-second-window');
		/* 5. the mercenaries' screen lists both; delete asks first */
		await load('B', 'www/flashpoint/index.html?mercs');
		fb = await frame(pg, 'B', () => !!document.getElementById('fpSlots'));
		const two = await fb.evaluate(() => [...document.querySelectorAll('.fp-slot b')].slice(0, 2).map(b => b.textContent));
		await fb.click('#ovBody button[data-del="1"]'); const sure = await fb.evaluate(() => document.querySelector('#ovBody button[data-del="1"]').textContent);
		await fb.click('#ovBody button[data-del="1"]'); await sleep(500); sv = await S();
		ok('13. the mercenaries\' screen lists both; Delete asks first, then frees the slot and its record (the pilot stays)', two.join() == 'Vale Orsk,Tamsin Rook' && /sure/.test(sure) && sv['rifthelm-galaxy'].mercs[1] === null && !sv['rifthelm-merc-2'] && sv['rifthelm-galaxy'].slots[0].id == 'p1', {two, sure});
		/* 6. ?game= from the address */
		await load('B', 'www/index.html?game=flashpoint');
		fb = await frame(pg, 'B', () => location.pathname.endsWith('/flashpoint/index.html') && !!document.getElementById('ovT'));
		sv = await S();
		ok('14. ?game=flashpoint on Rifthelm\'s page opens Flashpoint and remembers it', fb && sv['rifthelm-app'].game == 'flashpoint');
		await load('B', 'about:blank');
		/* 7. in another language: the choice and Flashpoint's screens */
		/* (0.9.0: each game has its own language setting: Rifthelm's for the choice, Flashpoint's own for its screens) */
		await pg.evaluate(() => { SAVES['rifthelm'] = {settingsOnly: true, settings: Object.assign({}, (SAVES['rifthelm'] || {}).settings || {}, {lang: 'de'})}; SAVES['rifthelm-fp-settings'] = Object.assign({}, SAVES['rifthelm-fp-settings'] || {}, {lang: 'de'}); delete SAVES['rifthelm-app'] });
		await load('A', 'www/index.html');
		f = await frame(pg, 'A', () => !!document.getElementById('gameChoice'));
		const de = f && await f.evaluate(() => document.getElementById('gcT').textContent);
		await f.click('#gameChoice button[data-g=flashpoint]');
		f = await frame(pg, 'A', () => !!document.getElementById('fpSlots'));   /* (the mercenary played last was deleted: the screen of all of them) */
		const deS = f && await f.evaluate(() => document.getElementById('ovT').textContent);
		await f.click('#ovBody button[data-play="0"]');
		f = await frame(pg, 'A', () => !!document.getElementById('fpWars'));
		const deH = f && await f.evaluate(() => document.querySelector('.org-h').textContent);
		ok('15. in German (Rifthelm\'s language setting, and Flashpoint\'s own): the choice and Flashpoint\'s screens', de == 'Wähle ein Spiel' && deS == 'Deine Söldner' && /^Kriege von/.test(deH), {de, deS, deH});
		await shot('8-german');
		ok('16. no errors in either game', errs.length == 0, errs.slice(0, 5));
	} catch (e) { ok('the test ran', false, String(e && e.stack || e)) }
	finally { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }
	console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
