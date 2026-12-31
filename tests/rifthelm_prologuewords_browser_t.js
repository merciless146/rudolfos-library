/* Rifthelm's tutorial and prologue in Rudolf OS's other eight languages (apps/rudolf-rifthelm/www/prologuewords/; docs/plan-rifthelm-prologue.md,
   Part 7), as a player meets it, in Chromium: every lesson's lines, on a desktop, on a phone both ways up and on one with a large HUD: her panel within the screen,
   clear of the crosshair, of the touch controls and of what the port shows; the port's board and desk; the license; the choice of a language kept.
     node tests/rifthelm_prologuewords_browser_t.js [PORT] [SHOTDIR] */
const {desk, sleep} = require('./prologue_harness.js');
const PORT = +(process.argv[2] || 8743), SHOTS = process.argv[3] || null, all = require('../apps/rudolf-rifthelm/www/prologue.js').CHAPTERS.flatMap((c, i) => c.lessons.map(l => i + 1 + ':' + l.id)), L8 = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'];
/* what she says in between, and the recorder: no lesson's own */
const ASIDE = Object.keys(require('../apps/rudolf-rifthelm/www/prologuewords.js').EN).filter(k => /^(later|last)\.|^lost$|^flee\.(hatch|guard)|^spool\.|^pulse\.[12]$|^mend\.led$|^scooped$|\.done$/.test(k) && !/\.(task|other|pad|touch)$/.test(k));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 2400) : '')) } };
(async () => {
	const D = await desk(PORT);
	const ready = async x => { await x.open('prologue&debug'); await x.until(() => window.RiftDebug && RiftDebug.game.pro && RiftDebug.game.pro.V && RiftDebug.game.pro.S && !document.getElementById('load')); await x.ev(() => { RiftDebug.step(1) }) };
	/* one lesson, as it stands: each line it may say in each language; what is wrong with the panel then */
	const lines = (x, more) => x.ev(async ([langs, more]) => {
		const g = RiftDebug.game, S = g.pro.S, L = RiftPrologue.lesson(S); if (!L) return null; const R = e => e.getBoundingClientRect(), was = S.lines, bad = [], ids = more || [...L.say, L.other, ...(L.after ? [].concat(L.after(5)) : [])].filter(Boolean), W = innerWidth, H = innerHeight, U = g.touchAuto ? g.touchU : null;
		for (const l of langs) { RiftI18n.setLang(l); for (const id of ids) {
			S.lines = [{id, t: 0}]; const goal = RiftDebug.pro.text(id); for (let i = 0; i < 60; i++) { RiftDebug.step(1, true); if (document.getElementById('proSay').textContent == goal) break; await new Promise(requestAnimationFrame) } /* (a phone's low-power mode draws fewer frames) */ const p = document.getElementById('pro'), b = R(p), say = document.getElementById('proSay').textContent, port = !!document.querySelector('#port .pt-bar') && g.docked, why = [];
			if (p.hidden) why.push('hidden'); if (say != goal) why.push('not said'); if (/\{\w+\}|undefined/.test(p.textContent)) why.push('unfilled'); if (l != 'en' && say == RiftPrologueWords.text(id, {lang: 'en'})) why.push('English');
			if (b.left < -0.5 || b.right > W + 0.5 || b.top < -0.5 || b.bottom > H + 0.5) why.push('off'); if (p.scrollWidth > p.clientWidth + 1) why.push('wide');
			if (port) { const m = R(document.querySelector('.pt-main')), n = R(document.querySelector('.pt-bar')); if (b.top < m.bottom - 1.5 || b.bottom > n.top + 1.5) why.push('over the port'); if (m.height < 90) why.push('port ' + Math.round(m.height)) }
			else if (!g.mapOpen && !g.scope) { if (b.left < W / 2 + 20 && b.right > W / 2 - 20 && b.top < H / 2 + 20 && b.bottom > H / 2 - 20) why.push('crosshair'); const hit = r => r && r.x < b.right && r.x + r.w > b.left && r.y < b.bottom && r.y + r.h > b.top; if (U && U.buttons.concat(U.thr, U.vert, U.yaw).some(hit)) why.push('controls') }
			if (why.length) bad.push([l, S.ch + ':' + L.id, id, why.join(), Math.round(b.width) + 'x' + Math.round(b.height)]) } }
		S.lines = was; RiftI18n.setLang('en'); return {at: S.ch + ':' + L.id, n: langs.length * ids.length, bad};
	}, [['en'].concat(L8), more || null]);
	try {
		for (const [name, o, size] of [['a desktop', {view: {width: 1280, height: 720}}, 100], ['the HUD at its largest', {view: {width: 1280, height: 720}}, 150], ['a phone upright', {view: {width: 390, height: 844}, touch: true}, 100], ['a phone on its side', {view: {width: 844, height: 390}, touch: true}, 100]]) {
			const x = await D.page(o); await ready(x); await x.ev(([size, touch]) => { const g = RiftDebug.game; g.settings.hud.size = size; g.settings.controls.scheme = 'full'; RiftHUD.setOptions({size: size / 100}); if (touch) g.settings.touch.show = 'on'; window.dispatchEvent(new Event('resize')) }, [size, !!o.touch]);
			let n = 0; const bad = [], seen = new Set();
			for (let c = 1; c < 12; c++) { await x.ev(c => { RiftDebug.pro.begin(c); RiftDebug.step(2) }, c); for (let i = 0; i < 9; i++) { const r = await lines(x); if (!r || !r.at.startsWith(c + ':') || r.at == '11:sign') { if (r && c == 11) { n += r.n; bad.push(...r.bad); seen.add(r.at) } break } if (seen.has(r.at)) break; n += r.n; bad.push(...r.bad); seen.add(r.at); if (r.at == '2:gates') { const q = await lines(x, ASIDE); n += q.n; bad.push(...q.bad) } await x.ev(c => { if (c == 10) RiftPrologue.skip(RiftDebug.game.pro.S); else RiftDebug.pro.skip(); RiftDebug.step(2) }, c) } }
			ok('1. ' + name + ': ' + seen.size + ' lessons, ' + n + ' lines in nine languages, her panel whole and in nobody\'s way', all.every(l => seen.has(l)) && !bad.length, [all.filter(l => !seen.has(l)), bad.length, bad.slice(0, 14)]);
			if (SHOTS) for (const [c, k, l] of [[2, 0, 'de'], [3, 0, 'fr'], [4, 2, 'ru'], [5, 1, 'ja'], [8, 5, 'zh'], [10, 0, 'ko']]) { await x.ev(([c, k, l]) => { RiftI18n.setLang(l); RiftDebug.pro.begin(c); RiftDebug.step(2); for (let i = 0; i < k; i++) RiftDebug.pro.skip(); RiftDebug.step(60) }, [c, k, l]); await x.shot(SHOTS, name.replace(/\W+/g, '-') + '-' + c + '-' + l) }
			await x.pg.close();
		}
		/* the school's port, its board, its desk; the license; in each language */
		const x = await D.page(); await ready(x); const bad = []; for (const l of L8) {
			await x.ev(l => { RiftI18n.setLang(l); RiftDebug.pro.begin(7); for (let i = 0; i < 1; i++) RiftDebug.pro.skip(); RiftDebug.step(5) }, l); const T = (id, f) => x.ev(([id, f]) => RiftDebug.pro.text(id, f), [id, f]);
			for (const [s, sel, want] of [['bulletin', '#proBoard', ['run.tag', 'box.text', 'box.danger', 'boardNote']], ['contacts', '#proDesk', ['desk.head']]]) { await x.fr().click('#port [data-screen="' + s + '"]'); const q = await x.ev(s => { const e = document.querySelector(s); return e && {t: e.textContent, wide: e.scrollWidth > e.clientWidth + 1 || [...e.querySelectorAll('.tag')].some(t => t.scrollWidth > t.clientWidth)} }, sel), w = []; for (const k of want) w.push(await T(k)); if (!q || q.wide || w.some(k => !q.t.includes(k)) || /\{\w+\}|Core Security keeps|Accept\b|Yours|Paid/.test(q.t)) bad.push([l, s, q, w]); await x.shot(SHOTS, 'port-' + s + '-' + l) }
			await x.ev(() => { RiftDebug.pro.begin(11); RiftDebug.step(2); RiftDebug.pro.skip(); RiftDebug.step(2); RiftDebug.pro.skip(); RiftDebug.step(2) }); await x.fr().click('#port [data-screen="contacts"]'); await x.fr().click('[data-act="prolicense"]'); await x.until(() => !document.getElementById('ov').hidden && !!document.getElementById('crStart')); const c = await x.ev(() => ({t: document.getElementById('ovBody').textContent + document.getElementById('ovBtns').textContent, go: document.getElementById('crStart').textContent, off: [...document.querySelectorAll('#ov button, #ov input')].filter(b => b.getBoundingClientRect().right > innerWidth).length})), w = [await T('license'), await T('card.text'), await T('card.later')]; if (w.some(k => !c.t.includes(k)) || c.go != await T('card.go') || c.off) bad.push([l, 'card', c, w]); await x.shot(SHOTS, 'card-' + l);
			await x.ev(() => document.getElementById('crStart').click()); await x.until(() => !!document.getElementById('proFrom')); const fr = await x.ev(() => document.getElementById('ovBody').textContent); if (!fr.includes(await T('from'))) bad.push([l, 'from', fr.slice(0, 300)]);
			await x.ev(l => { document.querySelector('#ovBtns button').click() }, l); await x.until(() => !!document.getElementById('crStart')); await x.ev(() => { const later = [...document.querySelectorAll('#ovBtns button')].find(b => b.id != 'crStart'); later.click() }); await x.until(() => document.getElementById('ov').hidden);
		}
		ok('2. the board, the licensing desk, the license and the last question, in each of the eight', !bad.length, bad.slice(0, 3)); await x.pg.close();
		/* chosen in Settings, it is the prologue's from the first word */
		const y = await D.page(); await y.pg.evaluate(() => { SAVES.rifthelm = {settingsOnly: true, settings: {lang: 'de'}} }); await ready(y); const de = await y.ev(() => document.getElementById('pro').textContent); ok('3. the language chosen in the game is hers from the first word', /Voria-Kontrolle/.test(de) && /zweieinhalb Kilometern/.test(de) && !/holding/.test(de), de); await y.pg.close();
		ok('4. no errors', !D.errs.length, D.errs.slice(0, 5));
	} catch (e) { F++; console.log('FAIL stopped: ' + (e.stack || e), D.errs.slice(0, 5)) }
	await D.close(); console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
