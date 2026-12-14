/* ===== Rifthelm: Flashpoint, the ground game in Rifthelm's app (docs/plan-flashpoint.md) =====
   Stage A, item 1 (Part 0): the app's second game, on its own page, sharing Rifthelm's game id, saves and galaxy
   record. What it does so far: the choice of the two games (chooser.js), the mercenaries' six slots (merc.js; the
   galaxy's mercs), a new mercenary (a home power, a name, a difficulty), and the mercenary's own screen with the wars
   of their home power as the shared galaxy has them. The galaxy's records are read and written through galstore.js,
   so Rifthelm open in another window and this page never undo each other. The battles come in the next steps.
   GPL-2.0-or-later. ===== */
(function () {
'use strict';
const BUILD = {name: 'Rifthelm: Flashpoint', version: '0.0.1'};
const I18 = window.RiftI18n, F = window.RiftFactions, Sv = window.RiftSave, M = window.RiftMerc, Ca = window.RiftCareer, Ch = window.RiftChoice, Fl = window.RiftFlags;
const Q = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const tr = (t, v) => I18.T(t, v);
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const STR = window.RiftFpStrings;   /* (fp-strings.js) */
I18.add(STR); Ch.strings();
const game = {gal: null, slot: null, m: null};
const DIFF_TEXT = {rookie: 'Bots fight weaker, and pay is ×0.75.', pilot: 'Bots fight as they are.', admiral: 'Bots fight sharper, and pay is ×1.25.'};
/* the galaxy's records, shared with Rifthelm (galstore.js): what Rifthelm saved meanwhile is taken in; this page's
   own mercenary and its slot stay as they are here */
const GAL = window.RiftGalStore.make({RG, Sv, me: () => ({merc: game.m ? game.m.id : null}),
	onMerged: gv => { const g = Sv.unpackGalaxy(JSON.parse(JSON.stringify(gv))); if (g && game.gal) Object.assign(game.gal, g) }});
const saveGalaxy = () => GAL.save(Sv.packGalaxy(game.gal, null, null, game.gal.day));
/* the mercenary and the galaxy saved */
async function persist() {
	if (game.m && game.slot != null) { game.gal.mercs[game.slot] = M.summary(game.m); game.gal.mcur = game.slot; await RG.save(M.pack(game.m), 'merc-' + (game.slot + 1)) }
	await saveGalaxy();
}
const card = (html, buttons) => {
	$('ovBody').innerHTML = '<p class="build">' + esc(BUILD.name + ' ' + BUILD.version) + '</p>' + html;
	const b = $('ovBtns'); b.textContent = '';
	for (const [label, fn, primary, id] of buttons || []) { const x = document.createElement('button'); x.textContent = label; if (primary) x.className = 'primary'; if (id) x.id = id; x.onclick = fn; b.appendChild(x) }
	$('ov').hidden = false; $('load').style.display = 'none';
};
const diffLabel = d => tr(Ca.DIFF[d] ? Ca.DIFF[d].name : 'Pilot');
const money = (code, n) => Math.round(n || 0).toLocaleString(I18.locale()) + ' ' + code;
/* the mercenaries' screen: resolves to {slot, fresh} */
function chooseMerc() {
	return new Promise(res => {
		const gal = game.gal;
		const draw = () => {
			const row = (x, i) => x
				? '<div class="fp-slot"><b>' + esc(x.name || tr('Mercenary {n}', {n: i + 1})) + '</b><span>' + esc(x.origName || x.origin) + '<br>' + esc(diffLabel(x.diff)) + '</span><span class="small">' + esc((x.cash ? money(x.cash.code, x.cash.n) + ' · ' : '') + tr('Day {d}', {d: x.day})) + '</span><button class="primary" data-play="' + i + '">' + esc(tr('Play')) + '</button><button data-del="' + i + '">' + esc(tr('Delete')) + '</button></div>'
				: '<div class="fp-slot"><b>' + esc(tr('Mercenary {n}', {n: i + 1})) + '</b><span class="small">' + esc(tr('Empty slot')) + '</span><button data-new="' + i + '">' + esc(tr('New mercenary')) + '</button></div>';
			card('<h1 id="ovT">' + esc(tr('Your mercenaries')) + '</h1><p class="small">' + esc(tr('One galaxy, up to six mercenaries beside its six pilots: the battles they fight move the same wars.')) + '</p><div class="fp-slots" id="fpSlots">' + gal.mercs.map(row).join('') + '</div>',
				[[tr('Play Rifthelm'), () => Ch.go(RG, 'rifthelm', 'flashpoint'), false, 'playRifthelm']]);
			const first = $('ovBody').querySelector('button[data-play], button[data-new]'); if (first) first.focus();
		};
		$('ovBody').onclick = async e => {
			const b = e.target.closest('button'); if (!b) return;
			if (b.dataset.play != null) { $('ovBody').onclick = null; res({slot: +b.dataset.play, fresh: false}); return }
			if (b.dataset.new != null) { $('ovBody').onclick = null; res({slot: +b.dataset.new, fresh: true}); return }
			if (b.dataset.del != null) {
				if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = tr('Delete this mercenary: sure?'); return }
				const i = +b.dataset.del; gal.mercs[i] = null; if (gal.mcur == i) gal.mcur = null;
				await RG.save(null, 'merc-' + (i + 1)); await saveGalaxy(); draw();
			}
		};
		draw();
	});
}
/* a new mercenary's home power, then their name and difficulty */
function chooseHome() {
	return new Promise(res => {
		const majors = F.majors(), K = window.RiftGalaxy.clusters();
		card('<h1 id="ovT">' + esc(tr('Your home power')) + '</h1><p class="small">' + esc(tr('Mercenaries are hired by every great power. You start with standing at home, and money in its currency.')) + '</p>'
			+ K.map(cl => '<h2 class="org-h">' + esc(cl.name) + '</h2><div class="org">' + majors.filter(m => m.cluster == cl.id).map(m => '<button data-id="' + esc(m.id) + '"><b>' + (Fl ? Fl.img(m, 20) : '') + esc(m.name.replace(/^The /, '')) + '</b><span>' + esc(m.species.name) + ' · ' + esc(m.currency.code) + '</span></button>').join('') + '</div>').join(''), []);
		$('ovBody').onclick = e => { const b = e.target.closest('button[data-id]'); if (!b) return; $('ovBody').onclick = null; res(b.dataset.id) };
		const first = $('ovBody').querySelector('button[data-id]'); if (first) first.focus();
	});
}
function chooseCareer(home) {
	return new Promise(res => {
		card('<h1 id="ovT">' + esc(tr('New mercenary')) + '</h1><p class="small">' + esc(F.byId(home).name.replace(/^The /, '')) + '</p>'
			+ '<label class="cr-row">' + esc(tr('Name (optional)')) + ' <input id="fpName" maxlength="24" autocomplete="off"></label>'
			+ '<h2 class="org-h">' + esc(tr('Difficulty')) + '</h2><div class="cr-diff">' + Ca.DIFFS.map(d => '<label><input type="radio" name="fpDiff" value="' + d + '"' + (d == 'pilot' ? ' checked' : '') + '> <b>' + esc(diffLabel(d)) + '</b> <span>' + esc(tr(DIFF_TEXT[d])) + '</span></label>').join('') + '</div>'
			+ '<p class="small">' + esc(tr('No Hardcore: a mercenary is a clone, and comes back.')) + '</p>',
			[[tr('Start'), () => res({name: $('fpName').value, diff: ([...document.querySelectorAll('input[name=fpDiff]')].find(r => r.checked) || {}).value}), true, 'fpStart']]);
		$('fpName').focus();
	});
}
/* the mercenary's own screen: who they are, their money and standing, their home power's wars as the galaxy has them */
function home() {
	const m = game.m, o = F.byId(m.origin), code = o.currency.code, day = Math.floor(game.gal.day);
	const wars = F.wars().filter(w => w.a == o.id || w.b == o.id), ev = game.gal.world.warEvents;
	const warRows = wars.map(w => { const st = F.warState(w, day, ev), foe = F.byId(w.a == o.id ? w.b : w.a), n = w.systems.length;
		return '<div class="fp-war"><b>' + (Fl ? Fl.img(foe, 16) : '') + esc(foe.name.replace(/^The /, '')) + '</b><span>' + esc(tr('{a} hold {n} of the front\'s {t} systems', {a: o.name.replace(/^The /, ''), n: st.held[o.id] || 0, t: n})) + '</span></div>' }).join('');
	card('<h1 id="ovT">' + esc(m.name || tr('Mercenary')) + '</h1><p class="small">' + esc([o.name.replace(/^The /, ''), m.species, diffLabel(m.diff), tr('Day {d}', {d: day})].join(' · ')) + '</p>'
		+ '<dl class="fp-dl"><dt>' + esc(tr('Money')) + '</dt><dd id="fpMoney">' + esc(Object.entries(m.wallet).filter(([, n]) => n > 0).map(([c, n]) => money(c, n)).join(', ') || money(code, 0)) + '</dd>'
		+ '<dt>' + esc(tr('Standing at home')) + '</dt><dd>' + Math.round(m.rep[o.id] || 0) + '</dd></dl>'
		+ '<h2 class="org-h">' + esc(tr('Wars of {p}', {p: o.name.replace(/^The /, '')})) + '</h2><div class="fp-wars" id="fpWars">' + (warRows || '<p class="small">' + esc(tr('At peace.')) + '</p>') + '</div>'
		+ '<p class="small">' + esc(tr('The war record is the galaxy\'s: what pilots do in Rifthelm moves these fronts, and so will your battles.')) + '</p>'
		+ '<p class="fp-next">' + esc(tr('Battles are being built: the first, king of the hill over a particle cannon, comes with Flashpoint 0.1.0.')) + '</p>',
		[[tr('Mercenaries'), () => { location.search = new URLSearchParams(Object.assign(Object.fromEntries(new URLSearchParams(location.search)), {mercs: '1'})).toString() }, true, 'fpMercs'],
			[tr('Play Rifthelm'), () => Ch.go(RG, 'rifthelm', 'flashpoint'), false, 'playRifthelm']]);
}
async function start() {
	await RG.init('rifthelm', {formerly: ['ember-reach']});   /* (Rifthelm's own id: one app, one set of saves) */
	Sv.setMax(RG.maxSave);
	/* the language: Rifthelm's setting (the game's own record), or Rudolf OS's, or the browser's */
	let base = null; try { base = await RG.load() } catch (e) { base = null }
	const lang = base && base.settings && typeof base.settings.lang == 'string' ? base.settings.lang : 'os';
	const setLang = () => { I18.setLang(I18.resolve(lang, RG.lang, navigator.language)); document.documentElement.lang = I18.lang() };
	setLang(); RG.on('settings', () => { if (lang == 'os') setLang() });
	const which = await Ch.pick({RG, Q, here: 'flashpoint'});
	if (which != 'flashpoint') { location.replace(Ch.url(which, 'flashpoint')); return }
	let gal = null; try { gal = Sv.unpackGalaxy(await GAL.load()) } catch (e) { gal = null }
	game.gal = gal || Sv.newGalaxy(+(Q.get('day') || 200));
	if (Q.has('debug')) window.FpDebug = {game, GAL, persist, M, Sv};   /* (the tests' hooks) */
	/* which mercenary: the one played last; the mercenaries' screen when asked for (?mercs) or when none was */
	let slot = game.gal.mcur, m = null, fresh = false;
	if (slot == null || Q.has('mercs')) { const c = await chooseMerc(); slot = c.slot; fresh = c.fresh }
	if (!fresh && game.gal.mercs[slot]) { try { m = M.unpack(await RG.load('merc-' + (slot + 1))) } catch (e) { m = null } if (m && m.id != game.gal.mercs[slot].id) m = null }
	if (!m) {
		const origin = await chooseHome(), c = await chooseCareer(origin);
		m = M.make(M.nextId(game.gal), origin, c, game.gal.day);
	} else { const dd = Math.floor(game.gal.day - m.day); if (dd > 0) M.shiftDays(m, dd) }
	game.slot = slot; game.m = m;
	if (Q.has('mercs')) try { history.replaceState(null, '', location.pathname + (() => { const u = new URLSearchParams(location.search); u.delete('mercs'); const s = u.toString(); return s ? '?' + s : '' })()) } catch (e) {}
	await persist();
	home();
}
start().catch(e => { console.error(e); $('load').textContent = '> ' + (e && e.message || e) });
})();
