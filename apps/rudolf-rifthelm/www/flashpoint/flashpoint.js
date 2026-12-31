/* ===== Rifthelm: Flashpoint, the ground game in Rifthelm's app (docs/plan-flashpoint.md) =====
   Stage A (0.0.1, Part 0): the app's second game, on its own page, sharing Rifthelm's game id, saves and galaxy
   record: the choice of the two games (chooser.js), the mercenaries' six slots (merc.js; the galaxy's mercs), a new
   mercenary (a home power, a name, a difficulty), and the mercenary's own screen with their home power's wars as the
   shared galaxy has them. The galaxy's records are read and written through galstore.js, so Rifthelm open in another
   window and this page never undo each other.
   (0.1.0, Stage A items 2 to 5) The first battle: the contract board (Part 2d, at its least: offers from the home
   power's wars, on worlds of their front systems, the pay in its currency and in SU), the fitting (the one medium
   frame in Standard gear), the queue against bots, the battle itself (fp-game.js: king of the hill at Frostgate Crag)
   and the pay slip, paid into the wallet, with standing moved with the side fought for (and the victims' side for
   executions). What the battle does to the war is left to the war effort's own step (Stage C).
   (0.2.0, Stage B item 6) The sky (fp-sky.js): each contract shows the battle's local time and weather; the fitting
   lets the battle be fought at another hour; the battle has its place's sun, moons, stars and weather.
   (0.3.0, Stage B item 7, Parts 2 and 2c) Suits (fp-gear.js): nine frames and their modules in four tiers by their
   makers; the fitting screen, a plan of the suit with every slot; up to six fittings kept; the stock of gear above
   Standard, used up as clones are lost and shown on the pay slip.
   (0.4.0, Stage B item 7's second part, Parts 2c and 2d) The market (fp-market.js, its screens in fp-shop.js): the port a
   mercenary is at, buying Advanced and Prototype gear there, the exchange, and the black market's menu.
   (0.5.0, Stage B item 8's first part, Parts 3 and 3b) Every weapon (fp-arms.js), the capacitor rifle among them, with
   their sights.
   (0.7.0, Stage B item 8's third part, Part 3 item 2 and Part 3b item 2) Sights as modules for each weapon's mount, and
   the suit's modules damaged in a battle (fp-damage.js).
   (0.8.0, Stage B item 8's last part, Part 2b) The mercenaries' voices (fp-voice.js), first-person arms and the bash.
   (0.10.0, Stage B item 9's first part, Part 4c) Team deathmatch (fp-tdm.js) in a confined place (fp-halls.js: Drift Shafts):
   skirmishes on the contract board, half a battle's base pay and standing, nothing for the war; and the next clone's fitting
   chosen on the respawn screen in any battle, the stock counted by the fitting each lost clone wore.
   (0.11.0, Stage B item 9's second part, Part 4c item 2) Team deathmatch's second place, the Night Market: a city's covered market
   at night. Each war's skirmish is at one of the places by the day (with two wars, both are offered), each on a world that suits it:
   Drift Shafts on the coldest, the Night Market on a living world with air (else one with air), fought at its night.
   (0.12.0, Stage B item 9's third part, Part 4c item 2) Its third place, the Galleries: a Precursor ruin's halls, lit by their own
   circuits, with collapsed floors to drop through, on a world of the war's with ruins (else an airless one). (0.13.0) Habitat Ring:
   a colony's sealed ring, breached on both sides, on an airless world near a standard gravity. The four by the day.
   (0.22.0, "The next items" entry 1, Part 2d's security) Independent colonies hire their own defence: the offer under the
   colony's name, paid in its scrip from its treasury, no power's standing asked; held +20 standing with the colony, lost −10
   (fp-colony.js, kept in the mercenary's record and shown on the board); the scrip changed at a free port's 8%.
   (0.31.0, "The next items" entry 5, Part 5 item 11) Raids from both sides: a colony's raid is fought from the air in Rifthelm and
   on its ground here, the same day, one raid in the galaxy's record (raids.js both: world.raids, the air's; world.defence, the
   ground's). Beaten in the air, half as many raiders' ships come down (rounded down; none, no offer), the board saying so;
   lost in the air, the board says the port was looted, a defence lost here takes nothing more, and one held gives half the
   air's loot back to the port's stock.
   (0.34.0, Part 3d item 14) The fitting shows the weapon in the slot looked at, turning (fp-armview.js); the Retro Carbine's
   view has a cutaway switch: the owner's blueprint's section with its mid-stroke cycle running slowly, each step named.
   (0.35.0, "The next items" entry 7, Part 4b item 6's last) Bulwark's gates and walls: Corewatch Beacon's two gates stand closed
   and, with the wall's two weakest stretches, take damage (fp-bulwark.js WALL): a giant batters the gate on its road, a
   Swellback's burst cracks what is near it, the Hivewalker smashes through; three steps of wear, then broken and open (the
   grid changes in the battle: fp-halls.js setBroken); the quartermaster mends them between waves, a residue a 50 points.
   (0.39.0, docs/plan-flashpoint-stage-d.md Part D4) Playing together: the lobby (fp-lobby.js), and what each takes home from a
   battle in a room (payout's r): paid here, by this game's own rates, for the side fought on; the war's mark in the host's galaxy only.
   (Stage D, Parts D7 and D9) A Contraband item now and then after a battle with people (fp-drop.js, in payout); trades with the people
   of a room (fp-trade.js; its screen is fp-lobby.js's).
   GPL-2.0-or-later. ===== */
(function () {
'use strict';
const BUILD = {name: 'Rifthelm: Flashpoint', version: '0.39.0'};
const Gr = window.RiftFpGear, Lk = window.RiftFpLook, Ar = window.RiftFpArms, Sk = window.RiftFpSky, HUD = window.RiftFpHud, I18 = window.RiftI18n, F = window.RiftFactions, Sv = window.RiftSave, M = window.RiftMerc, Ca = window.RiftCareer, Ch = window.RiftChoice, Fl = window.RiftFlags, E = window.RiftEconomy, G = window.RiftGalaxy, Bt = window.RiftFpBattle;
const Q = new URLSearchParams(location.search);
/* (0.9.0) Flashpoint's own settings (fp-settings.js), kept in their own save: Rifthelm's are Rifthelm's */
const Fs = window.RiftFpSettings, LANGS = () => I18.LANGS.map(l => l[0]);
const Mk = window.RiftFpMarket;   /* (0.23.0) travel: who hires at a port */
let fsTimer = 0;
const saveSettings = () => { clearTimeout(fsTimer); fsTimer = setTimeout(() => { RG.save(JSON.parse(JSON.stringify(game.fs)), 'fp-settings').catch(() => {}) }, 300) };
const setLang = () => { I18.setLang(I18.resolve(game.fs ? game.fs.lang : 'os', RG.lang, navigator.language)); document.documentElement.lang = I18.lang() };
const osLangName = () => I18.nameOf(I18.resolve('os', RG.lang, navigator.language));
const setEnv = (apply, tab) => ({T: (t, v) => tr(t, v), tab, langs: I18.LANGS.map(l => [l[0], l[1]]), osName: osLangName, unblock: n => Cht.unblock(n), apply});
/* the settings from the mercenary's screen; changed, kept at once (a new language: the page again in it) */
function settings(tab) {
	clearCard();
	card('<h1 id="ovT">' + esc(tr('Settings')) + '</h1><div id="fpSet"></div>', [[tr('Back'), () => { ui.close(); home() }, true, 'fpSetBack']]);
	const ui = Fs.open($('fpSet'), game.fs, setEnv(a => { saveSettings(); if (a == 'lang') { setLang(); ui.close(); settings(ui.tab) } }, tab || 0));
}
const $ = id => document.getElementById(id);
const tr = (t, v) => I18.T(t, v);
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const STR = window.RiftFpStrings;   /* (fp-strings.js) */
I18.add(STR); Ch.strings();
/* (Stage D, Part D11) typed chat, while a room is open (fp-chat.js) */
const Cht = window.RiftFpChat.make({el: $('chat'), card: $('ov'), tr, RG, settings: () => game.fs, save: () => saveSettings(), keys: a => game.fs ? Fs.keysOf(game.fs, a) : [], pad: a => game.fs ? Fs.padOf(game.fs, a) : null, keyName: c => Fs.keyName(c, tr, true)});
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
const hideCard = () => { $('ov').hidden = true };
/* (0.9.0) the last screen's handlers taken off the card (the deploy screen's stayed on through the battle, and a click in the
   pause menu's settings reached it) */
const clearCard = () => { const b = $('ovBody'); b.onclick = b.oninput = b.onchange = null };
/* (0.4.0) the market's screens (fp-shop.js) */
const Shop = window.RiftFpShop.make({game, tr, esc, card: (h, b) => card(h, b), money: (c, n) => money(c, n), persist: () => persist(), M, refText: r => refText(r), travel: back => travel(back)});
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
	{ const ended = tourCheck(); if (ended) { tourEnd(ended, home); return } }
	{ const got = owedCheck(); if (got) { owedPaid(got, home); return } }
	{ const x = retainerCheck(); if (x) { retainerNote(x, home); return } }
	const m = game.m, o = F.byId(m.origin), code = o.currency.code, day = Math.floor(game.gal.day);
	const wars = F.wars().filter(w => w.a == o.id || w.b == o.id), ev = game.gal.world.warEvents;
	const warRows = wars.map(w => { const st = F.warState(w, day, ev), foe = F.byId(w.a == o.id ? w.b : w.a), n = w.systems.length;
		return '<div class="fp-war"><b>' + (Fl ? Fl.img(foe, 16) : '') + esc(foe.name.replace(/^The /, '')) + '</b><span>' + esc(tr('{a} hold {n} of the front\'s {t} systems', {a: o.name.replace(/^The /, ''), n: st.held[o.id] || 0, t: n})) + '</span></div>' }).join('');
	card('<h1 id="ovT">' + esc(m.name || tr('Mercenary')) + '</h1><p class="small">' + esc([o.name.replace(/^The /, ''), m.species, diffLabel(m.diff), tr('Day {d}', {d: day})].join(' · ')) + '</p>' + (arrived ? '<p class="fp-news" id="fpArrived" role="status">' + esc(arrived) + '</p>' : '') + Shop.news() + Tx.heldBy(m).map(x => '<p class="small fp-held">' + esc(tr('Held aside, from a trade with {n} that was cut off: {w}. It is settled when the two of you next meet in a room, or comes back to you after {d} days.', {n: Cht.shown(x.name), w: Lb.goods(x.give), d: Tx.K.HOLD})) + '</p>').join('')
		+ '<dl class="fp-dl"><dt>' + esc(tr('Money')) + '</dt><dd id="fpMoney">' + esc(Object.entries(m.wallet).filter(([, n]) => n > 0).map(([c, n]) => money(c, n)).join(', ') || money(code, 0)) + '</dd>'
		+ '<dt>' + esc(tr('Standing at home')) + '</dt><dd>' + Math.round(m.rep[o.id] || 0) + '</dd>'
		+ '<dt>' + esc(tr('At')) + '</dt><dd id="fpWhere">' + esc(Shop.where()) + '</dd></dl>'
		+ '<h2 class="org-h">' + esc(tr('Wars of {p}', {p: o.name.replace(/^The /, '')})) + '</h2><div class="fp-wars" id="fpWars">' + (warRows || '<p class="small">' + esc(tr('At peace.')) + '</p>') + '</div>'
		+ (m.retainer ? '<p class="small" id="fpRetHome">' + esc(tr('Retained by {p}.', {p: tr(F.byId(m.retainer.p).name).replace(/^The /, '')})) + '</p>' : '')
		+ (m.tour ? '<p class="small" id="fpTourHome">' + esc(tr('On tour for {p}: the assault on {w}.', {p: tr(F.byId(m.tour.side).name).replace(/^The /, ''), w: m.tour.world})) + '</p>' : '')
		+ m.owed.map(x => '<p class="small fp-tourline fp-owed">' + esc(tr('Waiting for you at any port of {p}: {a}, the completion bonus for the assault on {w}.', {p: shortOf(x.p), a: money(x.code, x.n), w: x.world})) + '</p>').join('')
		+ '<dl class="fp-dl"><dt>' + esc(tr('Battles')) + '</dt><dd id="fpRec">' + esc(tr('{b} fought, {w} won · {k} kills · {r} revives', {b: m.rec.battles, w: m.rec.wins, k: m.rec.kills, r: m.rec.revives})) + '</dd></dl>'
		+ '<p class="small">' + esc(tr('The war record is the galaxy\'s: what pilots do in Rifthelm moves these fronts.')) + '</p>',
		[[tr('Contracts'), contracts, true, 'fpContracts'], [tr('Play together'), () => Lb.together(), false, 'fpTogether'], [tr('Travel'), () => travel(home), false, 'fpTravelHome'], [tr('Fitting'), () => fitting(null), false, 'fpFitting'], [tr('Market'), () => Shop.open(null, home), false, 'fpMarket'], [tr('Settings'), () => settings(0), false, 'fpSettingsHome'], [tr('Mercenaries'), () => { location.search = new URLSearchParams(Object.assign(Object.fromEntries(new URLSearchParams(location.search)), {mercs: '1'})).toString() }, false, 'fpMercs'],
			[tr('Play Rifthelm'), () => Ch.go(RG, 'rifthelm', 'flashpoint'), false, 'playRifthelm']]);
	arrived = ''; $('fpContracts').focus(); portLook();
}
/* ---------- (0.23.0) travel (the owner, 2026-12-20: the market's go-to "expanded on as its own travel function") ----------
   The ports a mercenary can go to (fp-market.js places: every capital whose power will let them in, and the free ports),
   each with who hires there (fp-market.js hosts): its holder's contracts, and a few of its allies' and neighbours'. Going
   takes a game day (fp-shop.js go); there the board (offers), the market and the background (portLook) are the port's */
let arrived = '';
/* the port's look (the owner, 2026-12-20: "The background screen for Flashpoint changes to reflect the colors and
   patterns of the owning group of the port traveled to"): its holder's paint (Rifthelm's, paintlist.js and paints/*.js:
   a great power's fleet colours, a free port's own) as the walls and the floor, its trim along the horizon, its emblem or
   mark large and faint above it, and the light in its flag's colour. Each port's look made once; the plain amber room
   where there is no paint */
const LOOKS = {}; let lookKey = '';
function portLook() {
	const m = game.m, L = window.RiftPaintList; if (!m || !m.port || !L) return;
	const st = Mk.station(m.port), id = st.holder ? 'fleet-' + st.holder : 'minor-' + m.port.id, key = id; if (key == lookKey) return; lookKey = key;
	const back = document.getElementById('fpPortBg') || (() => { const d = document.createElement('div'); d.id = 'fpPortBg'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<div class="w"></div><div class="f"></div><div class="b"></div><div class="e"></div>'; document.body.insertBefore(d, document.body.firstChild); return d })();
	const show = k => { if (k.id != lookKey) return; const q = c => back.querySelector(c); q('.w').style.backgroundImage = 'url(' + k.light + ')'; q('.f').style.backgroundImage = 'url(' + k.dark + ')'; q('.b').style.backgroundImage = 'url(' + k.trim + ')'; q('.e').style.backgroundImage = 'url(' + k.mark + '), url(' + k.mark + ')';   /* (either side of the card, as banners) */
		document.body.style.setProperty('--fp-glow', k.glow); back.dataset.paint = k.id; back.classList.add('on') };
	if (LOOKS[id]) return show(LOOKS[id]);
	if (!L.paints.some(p => p.id == id)) { back.classList.remove('on'); document.body.style.removeProperty('--fp-glow'); return }
	const load = () => new Promise((ok, no) => { if ((window.RiftPaintData || {})[id]) return ok(); const el = document.createElement('script'); el.src = '../paints/' + id + '.js'; el.onload = ok; el.onerror = no; document.head.appendChild(el) });
	load().then(() => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = window.RiftPaintData[id] })).then(im => {
		const S = im.width, A = L.areas, cut = k => { const a = A[k], c = document.createElement('canvas'); c.width = Math.round(a[2] * S); c.height = Math.round(a[3] * S); c.getContext('2d').drawImage(im, a[0] * S, a[1] * S, a[2] * S, a[3] * S, 0, 0, c.width, c.height); return c };
		const tc = cut('trim'), d = tc.getContext('2d').getImageData(0, Math.floor(tc.height / 2), tc.width, 1).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2] } const n = d.length / 4;
		const pal = st.holder && Fl && Fl.palettes ? Fl.palettes()[st.holder] : null, hex = pal && pal.second, rgb = hex ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) : [r / n, g / n, b / n];
		const k = {id, light: cut('light').toDataURL(), dark: cut('dark').toDataURL(), trim: tc.toDataURL(), mark: cut('insignia').toDataURL(), glow: 'rgba(' + rgb.map(v => Math.round(Math.min(255, v * 1.4))).join(',') + ',.16)'};
		LOOKS[id] = k; delete window.RiftPaintData[id]; show(k) }).catch(() => { if (lookKey == id) { back.classList.remove('on'); lookKey = '' } });
}
function travel(back) {
	const m = game.m, day = Math.floor(game.gal.day), places = Mk.places(m), nm = id => tr(F.byId(id).name).replace(/^The /, '');
	const who = p => { const H = Mk.hosts(p, m, day), own = H.find(h => h.role == 'owner'), rest = H.filter(h => h.role != 'owner');
		return (own ? tr('{p} hires here', {p: nm(own.id)}) : tr('No power holds it')) + (rest.length ? ' · ' + tr('a few contracts from {l}', {l: rest.map(h => nm(h.id)).join(', ')}) : '') };
	/* (Stage D, Part D10) the bonus that waits there */
	const owedAt = p => { const h = Mk.station(p).holder; return m.owed.filter(x => x.p == h).map(x => '<span class="fp-as fp-owed">' + esc(tr('Your completion bonus waits here: {a}', {a: money(x.code, x.n)})) + '</span>').join('') };
	const pic = p => { const st = Mk.station(p), o = F.byId(st.holder || p.id); return o && o.kind == 'major' ? imgOf(o, 16) : '' };
	card('<h1 id="ovT">' + esc(tr('Travel')) + '</h1><p class="small">' + esc(tr('Going to another port takes two hours. Its holder offers its contracts there, and its allies and the powers near it a few of theirs; its market is there too.')) + '</p>'
		+ '<p id="fpHere"><b>' + pic(m.port) + esc(tr('You are at {p}', {p: Shop.where()})) + '</b><br><span class="small">' + esc(who(m.port)) + '</span></p>'
		+ '<div class="fp-offers" id="fpPlaces">' + places.map((p, i) => '<button class="fp-offer fp-place" data-p="' + i + '"><b>' + pic(p) + esc(Shop.where(p)) + '</b><span>' + esc(who(p)) + '</span>' + owedAt(p) + '<span class="pay">' + esc(tr('Go: two hours')) + '</span></button>').join('') + '</div>',
		[[tr('Back'), back || home, false, 'fpBack']]);
	$('ovBody').onclick = async e => { const b = e.target.closest('button[data-p]'); if (!b) return; $('ovBody').onclick = null; arrived = await Shop.go(places[+b.dataset.p]); home() };
	const f = $('ovBody').querySelector('button[data-p]'); (f || $('fpBack')).focus();
}
/* ---------- the contract board (Part 2d, item 1, at its least) ----------
   Offers from the wars of the mercenary's home power (or, at peace, of the powers that think best of them): each a
   front system, its fight the closest (a system changing hands first), a world there to fight on, the side, and the
   pay: the base fee in SU, shown in the employer's currency at the day's rate. Stage A has one battle: king of the hill
   at Frostgate Crag, wherever the world. */
const BASE_SU = 600;
/* (0.18.0) the assaults (assaults.js), kept in the galaxy record both games share (world.assaults) */
const As = window.RiftAssaults || null, TOUR_SU = 1500;
/* (0.19.0, Part 2d item 1) a retainer: offered at Allied standing (500), a stipend each game week and 15% more on every battle
   for that power; a contract for a power at war with it ends it, as does the standing falling below Allied */
const RET_SU = 300, RET_UP = 0.15, ALLIED = 500;
const foesOf = p => F.wars().filter(w => w.a == p || w.b == p).map(w => w.a == p ? w.b : w.a);
/* the stipend owed for the weeks gone since it was last paid, and a retainer's lapse; returns what happened, or null */
function retainerCheck() {
	const m = game.m, r = m.retainer; if (!r) return null; const day = Math.floor(game.gal.day), ev = game.gal.world.warEvents, rate = E.rate(r.code, day, {events: ev});
	const weeks = Math.max(0, Math.floor((day - r.paid) / 7)), su = weeks * RET_SU, paid = Math.round(su * rate);
	if (weeks) { r.paid += weeks * 7; m.wallet[r.code] = (m.wallet[r.code] || 0) + paid; m.rec.paidSU += su; r.su += su }
	const lapsed = (m.rep[r.p] || 0) < ALLIED; if (lapsed) m.retainer = null;
	return weeks || lapsed ? {r, weeks, su, paid, lapsed} : null }
async function retainerNote(x, next) { await persist(); const p = tr(F.byId(x.r.p).name).replace(/^The /, '');
	card('<h1 id="ovT">' + esc(tr('Your retainer')) + '</h1>' + (x.weeks ? '<p class="small" id="fpStipend">' + esc(tr(x.weeks == 1 ? '{p} paid your stipend: {a} ({s} SU) for the week.' : '{p} paid your stipend: {a} ({s} SU) for {n} weeks.', {p, a: money(x.r.code, x.paid), s: x.su.toLocaleString(I18.locale()), n: x.weeks})) + '</p>' : '')
		+ (x.lapsed ? '<p class="small" id="fpLapsed">' + esc(tr('Your standing with {p} is below Allied: the retainer has lapsed.', {p})) + '</p>' : ''), [[tr('Done'), next, true, 'fpDone']]); $('fpDone').focus() }
/* the board's retainer offer: from the power the mercenary stands best with, at Allied and over, while none is held */
function retainerOffer(day, ev) { const m = game.m; if (m.retainer) return [];
	const best = F.majors().concat(F.minors()).filter(o => o.kind != 'core' && (m.rep[o.id] || 0) >= ALLIED).sort((a, b) => (m.rep[b.id] || 0) - (m.rep[a.id] || 0))[0]; if (!best) return [];
	const code = best.currency.code; return [{id: best.id + '|retainer', mode: 'retainer', side: best.id, foe: (foesOf(best.id)[0] || best.id), code, rate: E.rate(code, day, {events: ev}), base: RET_SU, world: '', sysName: ''}] }
const asStore = () => game.gal.world.assaults || (game.gal.world.assaults = []), asCol = () => game.gal.world.colonies || [];
const asAll = day => As ? As.all(day, game.gal.world.warEvents, asStore(), asCol()) : [];
/* (0.18.0, Part 2d items 1 and 5) a tour's end: when its assault is over, the completion bonus (TOUR_SU) if it ended in the
   employer's favour, in their currency at the day's rate; nothing if not. (Stage D, Part D10; Part 2d item 5) Paid at once at a
   port of the employer's; if the mercenary has moved on, it waits for them at any of its ports (merc.js owe). Returns what happened, or null while it runs */
function tourCheck() {
	const m = game.m, t = m.tour; if (!t || !As) return null; const day = Math.floor(game.gal.day), ev = game.gal.world.warEvents;
	As.settle(asStore(), ev, day); const a = asAll(day).find(x => x.id == t.a);
	if (a && (a.state.open || (!a.state.res && day < a.from))) return null;
	const res = a && a.state.res, won = !!(res && res.winner == t.side), paid = won ? Math.round(TOUR_SU * E.rate(t.code, day, {events: ev})) : 0;
	const holder = Mk.station(m.port).holder, waits = paid > 0 && holder != t.side;
	if (paid) { M.owe(m, {p: t.side, code: t.code, n: paid, su: TOUR_SU, world: t.world}); M.collect(m, holder) }
	m.tour = null; return {t, won, paid, waits, how: res ? res.how : null} }
/* the card for it, then on to next() */
async function tourEnd(r, next) { await persist(); const emp = F.byId(r.t.side), short = tr(emp.name).replace(/^The /, '');
	card('<h1 id="ovT">' + esc(tr('Your tour is over')) + '</h1><p class="small">' + esc(tr(r.won ? (r.how == 'sunk' ? 'The assault on {w} is won: the enemy\'s capital ship went down.' : 'The assault on {w} is won: our ship came through it in better shape.') : 'The assault on {w} is lost.', {w: r.t.world})) + '</p>'
		+ '<dl class="fp-dl" id="fpTourEnd"><dt>' + esc(tr('Battles on the tour')) + '</dt><dd>' + r.t.n + ' · ' + r.t.su.toLocaleString(I18.locale()) + ' SU</dd><dt>' + esc(tr('Completion bonus')) + '</dt><dd>' + esc(r.waits ? tr('{a} ({s} SU), waiting for you at any port of {p}', {a: money(r.t.code, r.paid), s: TOUR_SU.toLocaleString(I18.locale()), p: short}) : r.won ? money(r.t.code, r.paid) + ' (' + TOUR_SU.toLocaleString(I18.locale()) + ' SU)' : tr('none: {p} lost the assault', {p: short})) + '</dd></dl>',
		[[tr('Done'), next, true, 'fpDone']]); $('fpDone').focus() }
/* (Stage D, Part D10) what waited at this port, paid on arriving; and the card that says so */
function owedCheck() { const got = M.collect(game.m, Mk.station(game.m.port).holder); return got.length ? got : null }
async function owedPaid(got, next) { await persist();
	card('<h1 id="ovT">' + esc(tr('Your completion bonus')) + '</h1>' + got.map(x => '<p class="small fp-owedpaid">' + esc(tr('{p} paid your completion bonus for the assault on {w}: {a} ({s} SU).', {p: shortOf(x.p), w: x.world, a: money(x.code, x.n), s: x.su.toLocaleString(I18.locale())})) + '</p>').join(''), [[tr('Done'), next, true, 'fpDone']]); $('fpDone').focus() }
/* (0.23.0) one war's contracts for a side: a battle in each assault under way, and the front's systems nearest to changing
   hands with no assault there */
function warOffers(w, side, day, ev, live) {
	const out = [];
		const st = F.warState(w, day, ev), foe = side == w.a ? w.b : w.a, sign = side == w.a ? 1 : -1, emp = F.byId(side), code = emp.currency.code, rate = E.rate(code, day, {events: ev});
		const ctl = id => { const x = st.systems.find(y => y.id == id); return x ? x.control * sign : 0 };
		/* (0.18.0, Part 5 items 2 and 4) the assaults under way in this war: a battle in each, at its world, its ships' hulls where
		   the assault has left them */
		const here = live.filter(a => a.war == w.id);
		for (const a of here) { const sx = w.systems.find(y => y.id == a.system); if (!sx) continue; const wd = As.fpWorlds(sx.star).find(x => x.name == a.world), p = wd ? wd.p : null;
			out.push(skyOf({id: w.id + '|' + a.system, war: w.id, system: a.system, sysName: a.sysName, world: a.world, wtype: p ? p.type : '', g: p && p.g ? Math.max(0.4, Math.min(1.6, p.g)) : 1, side, foe, attack: a.attacker == side,
				control: ctl(a.system), code, rate, base: BASE_SU, seed: seedOf(w.id + a.id, day), star: sx.star, assault: a.id, asDay: day - a.from + 1, asDays: a.days, hull: As.hulls(a, side, day, ev), where: a.place}, game.gal.day + 1)) }
		/* the front's systems nearest to changing hands with no assault there: taking one opens one (Part 5 item 2), on a world a
		   ship can't land on (assaults.js fpWorlds); where a system has none, the battle is fought there all the same, outside any
		   assault */
		const front = st.systems.map((x, i) => ({x, i, near: Math.abs(x.control)})).filter(({x}) => !here.some(a => a.system == x.id)).sort((a, b) => a.near - b.near).slice(0, 2);
		for (const {x, i} of front) {
			const star = w.systems[i].star; let world = null, free = false;
			const ws = As ? As.fpWorlds(star).map(y => y.p) : []; world = ws.find(p => p.type == 'Tundra') || ws.find(p => p.type == 'Barren') || ws[0] || null;
			if (!world) { free = true; try { const sys = G.system(star); const rocky = sys.planets.filter(p => !/Gas|Ice giant|Giant/i.test(p.type)); world = rocky.find(p => p.type == 'Tundra') || rocky.find(p => p.type == 'Barren') || rocky[0] || null } catch (e) { world = null } }
			out.push({id: w.id + '|' + x.id, war: w.id, system: x.id, sysName: x.name, world: world ? world.name : x.name, wtype: world ? world.type : '', g: world && world.g ? Math.max(0.4, Math.min(1.6, world.g)) : 1,
				side, foe, attack: x.control * sign < 0, control: x.control * sign, code, rate, base: BASE_SU, seed: seedOf(w.id + x.id, day), star, free});
			const c = out[out.length - 1]; if (world) skyOf(c, game.gal.day + 1);
		}
		return out;
}
/* what a contract's battle is drawn from: who is in it, where on its world, its weather. (Part D10, item 3) By the battles this mercenary has
   fought as well as the day, which was enough while a contract took one: at two hours each, the next that day was the same battle again */
const seedOf = (what, day) => (hashStr(what) + day + (game.m.rec.battles || 0) * 7919) >>> 0;
function offers() {
	const m = game.m, day = Math.floor(game.gal.day), ev = game.gal.world.warEvents;
	/* (0.23.0) a port's contracts (fp-market.js hosts): its holder's in full; its allies' and its neighbours' a few each,
	   none against it. A tour or a retainer the mercenary holds is theirs wherever they are */
	const H = Mk.hosts(m.port, m, day), own = H.find(h => h.role == 'owner'), warsOf = id => F.wars().filter(w => w.a == id || w.b == id).map(w => ({w, side: id}));
	const wars = own ? warsOf(own.id) : [], live = As ? asAll(day).filter(a => a.state.open) : [], out = [];
	for (const {w, side} of wars) out.push(...warOffers(w, side, day, ev, live));
	const others = []; for (const h of H.filter(x => x.role != 'owner')) { const got = []; for (const {w, side} of warsOf(h.id)) if (!own || (w.a != own.id && w.b != own.id)) got.push(...warOffers(w, side, day, ev, live));
		others.push(...got.slice(0, h.n).map(c => Object.assign(c, {via: h.role, host: own ? own.id : null}))) }
	/* (0.18.0, Part 2d item 1) the mercenary's tour: its assault's battle first, wherever they are; else a tour offered for each assault */
	const t = game.m.tour; if (t) { let k = out.findIndex(c => c.assault == t.a && c.side == t.side); if (k < 0) { const w = F.wars().find(x => x.id == t.war || x.a == t.side || x.b == t.side), got = w ? warOffers(w, t.side, day, ev, live).filter(c => c.assault == t.a) : []; if (got.length) { out.unshift(got[0]); k = 0 } }
		if (k >= 0) { const [c] = out.splice(k, 1); c.tour = true; out.unshift(c) } }
	const tours = t ? [] : out.filter(c => c.assault).slice(0, 2).map(c => Object.assign({}, c, {mode: 'tour', id: c.id + '|tour', base: TOUR_SU}));
	return retainerOffer(day, ev).concat(security(day, ev), out.slice(0, 6), tours, others.slice(0, Mk.OTHER_ALL), dreadnought(wars, day, ev), skirmishes(wars, day, ev), bulwark(day, ev));
}
/* (0.10.0, Part 4c) team deathmatch: one for each of up to two of those wars, on a world of one of its systems (another each day).
   (0.11.0) In one of the confined places by the day, the second war's in the next, so that with two wars both are offered; each on
   the world that suits it best: Drift Shafts, a mining camp, on the coldest; the Night Market, a city's, on a living world with air
   (else the one with air nearest a mild 15 °C, else the coldest), fought at its local night unless it's a locked world */
const SKIRMISH = [{field: 'shafts', name: 'Team deathmatch · Drift Shafts', worth: p => -p.Ts, good: p => p.Ts < 230},
	{field: 'market', name: 'Team deathmatch · Night Market', night: true, worth: p => (p.alive ? 2000 : p.atmo ? 1000 : 0) - Math.abs(p.Ts - 288), good: p => p.alive},
	/* (0.12.0) the Galleries: on a world with ruins, else an airless one (the ruin Rifthelm's charts don't show), nearest -50 °C */
	{field: 'galleries', name: 'Team deathmatch · The Galleries', worth: p => (p.ruins ? 4000 : 0) + (p.atmo ? 0 : 1000) - Math.abs(p.Ts - 223), good: p => p.ruins},
	/* (0.13.0) Habitat Ring, a colony's sealed ring: on a world whose air can't be breathed (none at all best), nearest a standard gravity */
	{field: 'habitat', name: 'Team deathmatch · Habitat Ring', worth: p => (p.alive ? -4000 : 0) + (p.atmo ? 0 : 2000) - Math.abs((p.g || 1) - 1) * 1000, good: p => !p.atmo && Math.abs((p.g || 1) - 1) < 0.3}];
function skirmishes(wars, day, ev) {
	const out = [];
	wars.slice(0, 2).forEach(({w, side}, n) => { const foe = side == w.a ? w.b : w.a, pl = SKIRMISH[(day + n) % SKIRMISH.length]; let best = null;
		for (let k = 0; k < w.systems.length && !(best && pl.good(best.p)); k++) { const x = w.systems[(hashStr(w.id) + day + k) % w.systems.length]; let sys = null; try { sys = G.system(x.star) } catch (e) { continue } for (const p of sys.planets) if (!/Gas|Giant/i.test(p.type) && (!best || pl.worth(p) > best.v)) best = {p, x, v: pl.worth(p)} }
		if (!best) return; const p = best.p, emp = F.byId(side), code = emp.currency.code;
		const c = {id: w.id + '|tdm', mode: 'tdm', field: pl.field, war: w.id, system: best.x.id, sysName: best.x.name, world: p.name, wtype: p.type, g: p.g ? Math.max(0.4, Math.min(1.6, p.g)) : 1, side, foe, attack: true, control: 0, code, rate: E.rate(code, day, {events: ev}), base: BASE_SU / 2, seed: seedOf(w.id + 'tdm', day), star: best.x.star};
		skyOf(c, game.gal.day + 1); if (c.P && pl.night && !c.locked) skyOf(c, Sk.when(c.P, c.day, 22.5)); if (c.P) out.push(c) });
	return out }
/* (0.14.0, Part 4b) Bulwark: Core Security's contract, one a day, whatever the wars: the squad holds the Core's beacon on a world of a
   system near the Maw (another each day; the one nearest 1 g) against the Riftborn. (0.15.0) Its weather is the mission's condition:
   fog or haze a haze, a storm, blizzard or dust a storm (condOf). Paid in the
   mercenary's home power's currency, its standing Core Security's own (m.rep.core) */
const CORE = {id: 'core', name: 'Core Security', cols: {field: '#46515c', second: '#e6e6df', visor: '#f2a33a'}}, RIFT = {id: 'rift', name: 'The Riftborn', cols: {field: '#2c2140', second: '#120f18', visor: '#a77cff'}};
/* (0.20.0) a raid's pirates: a criminal faction's gang (no flag of their own: a patched black and rust) */
const RAIDERS = {id: 'raiders', name: 'The raiders', cols: {field: '#3a2a24', second: '#14110f', visor: '#d0472c'}};
const coreImg = px => '<svg class="fp-emb" width="' + px + '" height="' + px + '" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="5" width="14" height="10" fill="#46515c"/><path d="M1 5V2h3v3m2 0V2h4v3m2 0V2h3v3" fill="#e6e6df"/><rect x="1" y="10" width="14" height="1.5" fill="#f2a33a"/><rect x="6.5" y="11.5" width="3" height="3.5" fill="#1a1f24"/></svg>';
const raidImg = px => '<svg class="fp-emb" width="' + px + '" height="' + px + '" viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" fill="#14110f"/><path d="M3 13L13 3M3 3l10 10" stroke="#d0472c" stroke-width="2"/><circle cx="8" cy="8" r="2.4" fill="#3a2a24" stroke="#d0472c"/></svg>';
const riftImg = px => '<svg class="fp-emb" width="' + px + '" height="' + px + '" viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" fill="#120f18"/><path d="M8 1l1.6 4.5L8 8l1.7 3L8 15 6.4 11 8 8 6.2 5.4z" fill="#a77cff"/></svg>';
/* (0.22.0) an independent colony's militia: its own name and work colours; its emblem a settlement's dome on its ground */
const milImg = (o, px) => '<svg class="fp-emb" width="' + px + '" height="' + px + '" viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" fill="' + o.cols.second + '"/><path d="M2 12a6 6 0 0 1 12 0z" fill="' + o.cols.field + '"/><rect x="1" y="12" width="14" height="3" fill="' + o.cols.field + '"/><rect x="7" y="7.5" width="2" height="4.5" fill="' + o.cols.visor + '"/></svg>';
const empOf = c => c.side == 'core' ? CORE : c.indep ? c.mil : F.byId(c.side), foeOf = c => c.foe == 'rift' ? RIFT : c.foe == 'raiders' ? RAIDERS : F.byId(c.foe);
const imgOf = (o, px) => o == CORE ? coreImg(px) : o && o.indep ? milImg(o, px) : o == RIFT ? riftImg(px) : o == RAIDERS ? raidImg(px) : Fl ? Fl.img(o, px) : '';
const colsOf = o => o.cols ? o.cols : (s => ({field: s.field, second: s.second, visor: s.sun}))(Fl.spec(o));
function bulwark(day, ev) {
	const m = game.m; let stars = []; try { stars = G.nearestStars([0, 0, 0], 16).filter(s => !s.heart) } catch (e) { stars = [] } if (!stars.length) return [];
	let best = null; for (let k = 0; k < stars.length && !best; k++) { const st = stars[(hashStr('core') + day + k) % stars.length]; let sys = null; try { sys = G.system(st) } catch (e) { continue }
		const rocky = sys.planets.filter(p => !/Gas|Giant/i.test(p.type)).sort((a, b) => Math.abs((a.g || 1) - 1) - Math.abs((b.g || 1) - 1));   /* (0.15.0: the nearest 1 g, air or none: its weather is the mission's condition) */ if (rocky.length) best = {st, p: rocky[0]} }
	if (!best) return []; const p = best.p, code = F.byId(m.origin).currency.code;
	const c = {id: 'core|bulwark', mode: 'bulwark', field: 'corewatch', side: 'core', foe: 'rift', system: best.st.id, sysName: best.st.name || G.starName(best.st), world: p.name, wtype: p.type, g: p.g ? Math.max(0.4, Math.min(1.6, p.g)) : 1, attack: false, control: 0, code, rate: E.rate(code, day, {events: ev}), base: BASE_SU * 1.5, seed: seedOf('bulwark', day), star: best.st};
	skyOf(c, game.gal.day + 1); return c.P ? [c] : [] }
/* (0.16.0, Part 4d) Dreadnought: one a day, from the first of those wars, in the system nearest to changing hands: the side
   behind there escorts its Dreadnought down Hollow Reach to the other's cannon (the mercenary attacks); else the mercenary
   defends. On a cold world, Hollow Reach being a frozen valley: the one of the system's rocky worlds nearest -30 °C.
   (0.17.0) Its two fields by the day: Hollow Reach, then Harbourgate, a city's, on the system's world with life (else air)
   nearest a mild 15 °C */
const DREAD = [{field: 'hollow', name: 'Dreadnought · Hollow Reach', worth: p => -Math.abs((p.Ts || 243) - 243)},
	{field: 'harbour', name: 'Dreadnought · Harbourgate', worth: p => (p.alive ? 2000 : p.atmo ? 1000 : 0) - Math.abs((p.Ts || 288) - 288)}];
function dreadnought(wars, day, ev) {
	if (!wars.length) return []; const {w, side} = wars[0], foe = side == w.a ? w.b : w.a, sign = side == w.a ? 1 : -1, st = F.warState(w, day, ev);
	const x = st.systems.slice().sort((a, b) => Math.abs(a.control) - Math.abs(b.control))[0]; if (!x) return [];
	const star = w.systems[st.systems.indexOf(x)].star, pl = DREAD[day % DREAD.length]; let p = null; try { p = G.system(star).planets.filter(q => !/Gas|Giant/i.test(q.type)).sort((a, b) => pl.worth(b) - pl.worth(a))[0] || null } catch (e) { p = null }
	if (!p) return []; const code = F.byId(side).currency.code;
	const c = {id: w.id + '|dread', mode: 'dread', field: pl.field, war: w.id, system: x.id, sysName: x.name, world: p.name, wtype: p.type, g: p.g ? Math.max(0.4, Math.min(1.6, p.g)) : 1, side, foe,
		attack: x.control * sign < 0 || (x.control == 0 && (hashStr(w.id) + day) % 2 == 0), control: x.control * sign, code, rate: E.rate(code, day, {events: ev}), base: BASE_SU, seed: seedOf(w.id + 'dread', day), star};   /* (0.18.0: ×1, as king of the hill, Part 2d item 2; and its objective share) */
	skyOf(c, game.gal.day + 1); return c.P ? [c] : [] }
/* (0.20.0, Part 2d item 1's security, the owner's choices of 2026-12-19) a colony's defence: each finished colony with a port on
   its ground, raided that day (raids.js, the same day Rifthelm's pilots find it raided: its port and its security, its ground
   defences counted), hires defenders through its sponsor, paid from its treasury (colonies.js) in the sponsor's coin: the
   raid's defence reward (1,500 SU a raider) as the base, at most what the treasury holds; a colony defended today, or one
   whose treasury can't pay 600 SU, hires no one. Raids of two raiders are fought in waves (fp-raid.js); (0.21.0) of three and
   four, a team battle over the port's three points. (0.22.0) An independent colony hires its own defence, under its own
   name, paid in its scrip (fp-colony.js payer; its scrip registered with the economy, colonies.js registerScrips) */
const Co = window.RiftColonies, Rr = window.RiftRaids, Fc = window.RiftFpColony;
const scripsOn = () => { try { if (Co) Co.registerScrips({colonies: game.gal.world.colonies || []}) } catch (e) { /* (a colony the galaxy doesn't know any more) */ } };
const colPort = c => ({id: 'surface:' + c.site.world + ':colony', colony: true, kind: Co.PORTS[c.port].surface});
function security(day, ev) {
	if (!Co || !Rr) return []; const W = game.gal.world, out = []; scripsOn();
	for (const c of W.colonies || []) { try {
		const who = Fc.payer(c, F); if (c.stage != 'done' || !who || !Co.isGround(c.port) || !c.site || day < c.opens) continue;
		if ((W.defence || []).some(e => e.col == c.id && e.day == day)) continue;
		const star = Co.starOf(c); if (!star) continue; const q = colPort(c), sec = Co.stats(c, star, Rr.before ? Rr.before(W.defence, day) : W.defence, day).security;
		if (!Rr.under(c.id, q, day, {security: sec})) continue; const full = Rr.size(q); if (full < 2 || full > 4) continue;
		/* (0.31.0, Part 5 item 11) the raid's air side that day, from Rifthelm's pilots: beaten there, half as many come down */
		const air = Rr.both ? Rr.both({raids: W.raids}, c.id, day).air : null, n = Rr.groundSize ? Rr.groundSize(full, air) : full; if (n < 1) continue;
		const till = Co.treasury(c, W.defence), base = Math.min(Rr.reward(n), till); if (base < BASE_SU) continue;
		const code = who.code, wd = Co.worldOf(star, c.site.world);
		const o = {id: 'sec|' + c.id + '|' + day, mode: 'raid', field: 'colonyport', col: c.id, colName: c.star.name, world: c.site.world, wtype: wd ? wd.type : '', g: wd && wd.g ? Math.max(0.4, Math.min(1.6, wd.g)) : 1,
			side: who.side, indep: who.indep, mil: who.indep ? Fc.militia(c) : null, foe: 'raiders', raiders: n, full, air: air ? {won: air.won, n: air.n} : null, till, code, rate: E.rate(code, day, {events: ev}), base, seed: seedOf(c.id + ':raid', day), star, sysName: c.star.name};
		skyOf(o, game.gal.day + 1); out.push(o) } catch (e) { /* (a colony the galaxy doesn't know any more) */ } }
	return out.slice(0, 2) }
/* what a contract asks for, in a line */
const taskOf = c => tr(c.mode == 'raid' ? (c.raiders >= 3 ? 'Hold {s}\'s port against a big raid ({n} ships)' : 'Hold {s}\'s port against a raid') : c.mode == 'bulwark' ? 'Hold the beacon at {s}' : c.mode == 'dread' ? (c.attack ? 'Escort the Dreadnought at {s}' : 'Stop the Dreadnought at {s}') : c.mode == 'tdm' ? 'Skirmish at {s}' : c.attack ? 'Attack at {s}' : 'Defend {s}', {s: c.sysName, n: c.raiders});
const condOf = c => { const k = c.W && c.W.kind; return k == 'fog' || k == 'haze' ? 'haze' : k == 'storm' || k == 'blizzard' || k == 'dust' ? 'storm' : 'clear' };
/* (0.20.2) Core Security's soldiers filling a Bulwark squad's empty slots: at least three (the owner, 2026-12-19) */
const NPCS = 3;
const placeOf = c => c.mode == 'raid' ? tr('Security · {c}', {c: c.colName}) : c.mode == 'bulwark' ? 'Bulwark · Corewatch Beacon' : c.mode == 'dread' ? (DREAD.find(q => q.field == c.field) || DREAD[0]).name : c.mode == 'tdm' ? (SKIRMISH.find(q => q.field == c.field) || SKIRMISH[0]).name : 'King of the hill · Frostgate Crag';
/* (0.2.0, Part 1c item 8) the battle's place, local time and weather, shown before the contract is taken; the battle is
   fought a day on (the contract's day: Part 0, item 5) */
function skyOf(c, day) { try { c.P = Sk.place(c.star, c.world, c.seed, day); c.day = day; c.W = Sk.weather(c.P, day); const st = Sk.at(c.P, day, 0, Sk.wxAt(c.W, 0)); c.hour = st.hour; c.locked = st.hour == null; c.dayLight = st.light.day } catch (e) { c.P = null } return c }
const hhmm = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0');
const whenText = c => !c.P ? '' : c.locked ? tr(c.dayLight > 0.5 ? 'Locked world: endless day' : c.dayLight > 0.02 ? 'Locked world: endless dusk' : 'Locked world: endless night') : tr('{h} local', {h: hhmm(c.hour)});
const wxText = c => c.W ? tr(HUD.WXN[c.W.kind]) + (c.W.next != c.W.kind ? ' → ' + tr(HUD.WXN[c.W.next]) : '') : '';
const buildOf = id => { const p = F.byId(id); return p && p.species && p.species.build || 'balanced' };
function hashStr(t) { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
function contracts() {
	const ended = tourCheck(); if (ended) { tourEnd(ended, contracts); return }
	{ const got = owedCheck(); if (got) { owedPaid(got, contracts); return } }
	{ const x = retainerCheck(); if (x) { retainerNote(x, contracts); return } }
	const list = offers(), m = game.m, t = m.tour;
	/* (0.18.0) an assault's battle: its day and the two ships' hulls; a tour: what it is and its bonus */
	const asLine = c => c.assault ? '<span class="fp-as">' + esc(tr('Assault on {w}: day {d} of {n} · our ship {a}%, theirs {b}%', {w: c.world, d: c.asDay, n: c.asDays, a: Math.round(c.hull.A * 100), b: Math.round(c.hull.B * 100)})) + '</span>' : '';
	const row = (c, i) => { const emp = empOf(c), foe = foeOf(c);
		if (c.mode == 'retainer') return '<button class="fp-offer fp-ret" data-i="' + i + '"><b>' + imgOf(emp, 16) + esc(tr('A retainer from {p}', {p: tr(emp.name).replace(/^The /, '')})) + '</b>'
			+ '<span>' + esc(tr('For your standing with them (Allied): a stipend each week, and more on every battle you fight for them. A contract for one of their enemies ends it.')) + '</span>'
			+ '<span class="pay">' + esc(tr('{a} ({s} SU) a week · +15% on every battle for {p}', {a: money(c.code, RET_SU * c.rate), s: RET_SU, p: tr(emp.name).replace(/^The /, '')})) + '</span></button>';
		if (c.mode == 'tour') return '<button class="fp-offer fp-tour" data-i="' + i + '"><b>' + imgOf(emp, 16) + esc(tr('A tour for {p}', {p: tr(emp.name).replace(/^The /, '')})) + ' <span class="vs">' + esc(tr('against')) + '</span> ' + imgOf(foe, 16) + esc(tr(foe.name).replace(/^The /, '')) + '</b>'
			+ '<span>' + esc(tr(c.attack ? 'Every battle of the assault on {w}, on the attack, until it ends' : 'Every battle of the defence of {w}, until the assault ends', {w: c.world})) + '</span>' + asLine(c)
			+ '<span class="pay">' + esc(tr('Each battle paid as a contract · +{a} ({s} SU) if {p} wins the assault', {a: money(c.code, TOUR_SU * c.rate), s: TOUR_SU.toLocaleString(I18.locale()), p: tr(emp.name).replace(/^The /, '')})) + '</span></button>';
		return '<button class="fp-offer' + (c.tour ? ' fp-mine' : '') + '" data-i="' + i + '"><b>' + (c.tour ? '<em>' + esc(tr('Your tour')) + '</em> ' : '') + imgOf(emp, 16) + esc(tr(emp.name).replace(/^The /, '')) + ' <span class="vs">' + esc(tr('against')) + '</span> ' + imgOf(foe, 16) + esc(tr(foe.name).replace(/^The /, '')) + '</b>'
			+ '<span>' + esc(taskOf(c)) + ' · ' + esc(c.world + (c.wtype ? ' (' + tr(c.wtype) + ', ' + c.g.toFixed(2) + ' g)' : '')) + '</span>'
			+ '<span>' + esc(tr(placeOf(c))) + (c.P ? ' · ' + esc(whenText(c)) + ' · ' + esc(wxText(c)) : '') + '</span>' + asLine(c)
			+ (c.via ? '<span class="fp-as fp-via">' + esc(tr(c.via == 'ally' ? 'Offered here as an ally of {h}' : 'Offered here: {p} is near this port', {h: c.host ? tr(F.byId(c.host).name).replace(/^The /, '') : '', p: tr(emp.name).replace(/^The /, '')})) + '</span>' : '')
			+ (c.mode == 'raid' && c.air ? '<span class="fp-as fp-air">' + esc(tr(c.air.won ? 'Beaten in the air by pilots today: {n} of the raid\'s {m} ships come down' : 'Lost in the air today: the port was looted from above. Hold it, and half the loot comes back', {n: c.raiders, m: c.full})) + '</span>' : '')
			+ (c.indep ? '<span class="fp-as fp-colstand">' + esc(tr('An independent colony, paying in its own scrip · your standing with {c}: {n} (held +20, lost −10)', {c: c.colName, n: Fc.standing(m, c.col)})) + '</span>' : '')
			+ '<span class="pay">' + esc(tr('Base pay {a} ({s} SU)', {a: money(c.code, c.base * c.rate), s: c.base})) + ' · ' + esc(tr(c.mode == 'bulwark' ? 'each wave held: +⅙; held to the end: +100%' : 'won: +100%')) + '</span></button>' };
	/* (0.23.0) whose board it is: the port's */
	const at = '<p class="small fp-tourline" id="fpBoardAt">' + esc(Mk.station(m.port).holder ? tr('At {p}: its holder\'s contracts, and a few from its allies and the powers near it.', {p: Shop.where()}) : tr('At {p}, which no power holds: a few contracts from the powers near it.', {p: Shop.where()})) + '</p>';
	card('<h1 id="ovT">' + esc(tr('Contracts')) + '</h1>' + at + '<p class="small">' + esc(tr('Each pays its base for fighting to the end, double if your side wins, and more by your points. Leaving early pays nothing.') + ' ' + tr('A skirmish is shorter, in a confined place: half the base and half the standing, and it doesn\'t move the war.') + ' ' + tr('Bulwark is Core Security\'s: six waves of the Riftborn against your squad, at the beacon they make for.') + ' ' + tr('A tour takes every battle of an assault, with a bonus if it\'s won.') + ' ' + tr('A colony raided on its ground hires defenders for its port, paid from its treasury.')) + '</p>'
		+ (m.retainer ? '<p class="small fp-tourline" id="fpRet">' + esc(tr('Retained by {p}: +15% on their battles, {a} a week.', {p: tr(F.byId(m.retainer.p).name).replace(/^The /, ''), a: money(m.retainer.code, RET_SU * E.rate(m.retainer.code, Math.floor(game.gal.day), {events: game.gal.world.warEvents}))})) + '</p>' : '')
		+ (t ? '<p class="small fp-tourline" id="fpTour">' + esc(tr('On tour for {p}: the assault on {w} ({b} battles so far). Taking another contract ends the tour, and its bonus with it.', {p: tr(F.byId(t.side).name).replace(/^The /, ''), w: t.world, b: t.n})) + '</p>' : '')
		+ (list.length ? '<div class="fp-offers" id="fpOffers">' + list.map(row).join('') + '</div>' : '<p class="small">' + esc(tr('No one is hiring today.')) + '</p>'),
		[[tr('Back'), home, false, 'fpBack'], [tr('Play together'), () => Lb.together(), false, 'fpTogether']].concat(m.retainer ? [[tr('End the retainer'), () => sure(tr('End your retainer with {p}? Its stipend and its 15% end with it.', {p: tr(F.byId(m.retainer.p).name).replace(/^The /, '')}), () => { m.retainer = null; persist().then(contracts) }, tr('End the retainer')), false, 'fpEndRet']] : [], t ? [[tr('Leave the tour'), () => sure(tr('Leave the tour? The battles fought are paid; the completion bonus is lost.'), () => { m.tour = null; persist().then(contracts) }), false, 'fpLeaveTour']] : []));
	$('ovBody').onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; $('ovBody').onclick = null; take(list[+b.dataset.i]) };
	const f = $('ovBody').querySelector('button[data-i]'); (f || $('fpBack')).focus();
}
/* (0.18.0) taking an offer: a tour asks first, then fits for its first battle; another contract while on a tour asks
   whether to end it */
function take(c) { const m = game.m, t = m.tour, r = m.retainer;
	if (c.mode == 'retainer') { const p = tr(empOf(c).name).replace(/^The /, ''); sure(tr('Take a retainer from {p}? {a} a week, and 15% more on every battle for them, until you take a contract for one of their enemies or your standing falls below Allied.', {p, a: money(c.code, RET_SU * c.rate)}),
		() => { m.retainer = {p: c.side, code: c.code, from: Math.floor(game.gal.day), paid: Math.floor(game.gal.day), n: 0, su: 0}; persist().then(contracts) }, tr('Take the retainer')); return }
	if (r && c.side != r.p && foesOf(r.p).includes(c.side) && !c.retOk) { sure(tr('{e} is at war with {p}: taking this contract ends your retainer.', {e: tr(empOf(c).name).replace(/^The /, ''), p: tr(F.byId(r.p).name).replace(/^The /, '')}), () => { m.retainer = null; persist().then(() => take(Object.assign(c, {retOk: true}))) }, tr('End the retainer')); return }
	if (c.mode == 'tour') { sure(tr('Take the tour? You fight every battle of the assault on {w} for {p} until it ends, each paid as a contract; if {p} wins the assault, {a} more.', {w: c.world, p: tr(empOf(c).name).replace(/^The /, ''), a: money(c.code, TOUR_SU * c.rate)}),
		() => { m.tour = {a: c.assault, war: c.war, system: c.system, world: c.world, side: c.side, code: c.code, from: Math.floor(game.gal.day), n: 0, su: 0}; persist().then(() => fitting(Object.assign({}, c, {mode: undefined, id: c.id.replace(/\|tour$/, ''), base: BASE_SU, tour: true}))) }, tr('Take the tour')); return }
	if (t && !c.tour) { sure(tr('Taking this contract ends your tour for {p}: its completion bonus is lost.', {p: tr(F.byId(t.side).name).replace(/^The /, '')}), () => { m.tour = null; persist().then(() => fitting(c)) }, tr('End the tour')); return }
	fitting(c) }
/* a question: yes runs go (its button's label yes), no goes back to the board */
function sure(q, go, yes) { card('<h1 id="ovT">' + esc(tr('Are you sure?')) + '</h1><p class="small" id="fpSure">' + esc(q) + '</p>', [[yes || tr('Yes'), go, true, 'fpYes'], [tr('Back'), contracts, false, 'fpBack']]); $('fpYes').focus() }
/* ---------- the fitting (0.3.0, Part 2, items 1 to 3 and 5; Part 2c) ----------
   The mercenary's fittings (up to six): one is worn. A plan of the suit, front and back, with every slot where it sits
   (as shipplan.js draws a ship); picking a slot lists what can go there: the Standard item, always, and every copy in
   stock of the other tiers, each by its maker. The suit's numbers below, from its frame and modules (fp-gear.js
   derive), as they will be worn: an item whose stock has run out shows as Standard. How many clones' worth of stock
   the fitting has. Then the battle's hour (0.2.0). */
const TIER_COL = {std: '#a3a78f', adv: '#7fd88f', pro: '#7fb8ff', cb: '#efc45a'};
/* where each slot sits on the plan: front (x 90) and back (x 270), in a 360 × 290 box */
const PLAN_AT = {'core.visor': [90, 34], 'core.seal': [90, 58], 'core.cell': [90, 96], 'core.servos': [90, 166], 'core.jets': [258, 92], 'core.battery': [282, 118], 'core.beacon': [270, 60],
	'mount.small': [44, 156], 'mount.medium': [146, 128], 'mount.large': [234, 54], 'optic.small': [44, 130], 'optic.medium': [146, 102]};
const PLAN_INT = [[72, 88], [108, 88], [76, 206], [104, 206], [90, 126]], PLAN_UTIL = [[256, 156], [284, 156], [270, 180]];
const planAt = sl => PLAN_AT[sl] || (/^internal/.test(sl) ? PLAN_INT[+sl.split('.')[1]] : /^utility/.test(sl) ? PLAN_UTIL[+sl.split('.')[1]] : sl == 'frame' ? [180, 262] : [180, 140]);
const itemName = r => r ? tr(Gr.byId(r.id).name) : tr('Empty');
const makerOf = r => r && r.tier && r.tier != 'std' ? Gr.maker(r.maker) : null;
const refText = r => !r ? tr('Empty') : itemName(r) + ' · ' + tr(Gr.TIERS[r.tier || 'std'].name) + (makerOf(r) ? ' · ' + makerOf(r).name : '');
/* (0.33.0, "The next items" entry 6) an item's look as a small plate: its maker's band and tag, its tier's finish (fp-look.js) */
const lookBadge = r => r && Lk ? '<span class="fp-lookw" title="' + esc(tr(Lk.FINISH[r.tier || 'std'])) + '">' + Lk.badge(r, 24) + '</span>' : '';   /* (its finish in the title, out of the row's text) */
/* the looks on the plan: the frame's maker on the left pauldron and the chest, the jump jets' on the pack; Contraband scratched */
function planLook(f, cx, w, back) {
	if (!Lk) return ''; const it = Lk.item(back ? f.cores.jets : f.frame); if (!it || it.tier == 'std') return '';
	const tagAt = (x, y, s) => '<rect x="' + (x - s / 2) + '" y="' + (y - s / 2) + '" width="' + s + '" height="' + s + '" fill="' + it.band + '"' + (it.tier != 'std' ? ' stroke="#c8cbc4" stroke-width="1"' : '') + '/>'
		+ Lk.GLYPHS[it.glyph].map(([x0, y0, x1, y1]) => '<rect x="' + (x - s * 0.4 + x0 * s * 0.8).toFixed(1) + '" y="' + (y - s * 0.4 + y0 * s * 0.8).toFixed(1) + '" width="' + ((x1 - x0) * s * 0.8).toFixed(1) + '" height="' + ((y1 - y0) * s * 0.8).toFixed(1) + '" fill="' + it.mark + '"/>').join('');
	const scratches = (x, y) => '<path d="M' + (x - 14) + ' ' + y + 'l10 6M' + (x + 2) + ' ' + (y + 14) + 'l12 -9M' + (x - 8) + ' ' + (y + 24) + 'l7 -2" stroke="#8a877e" stroke-width="1.2" fill="none"/>';
	if (!back) { if (it.tier == 'cb') return '<g class="fp-planlook">' + scratches(cx, 70) + '</g>';
		const ax = cx + w * 30;   /* (the soldier's left, seen from the front) */
		return '<g class="fp-planlook"><rect x="' + ax + '" y="70" width="' + w * 14 + '" height="7" fill="' + it.band + '"/>' + tagAt(cx + w * 12, 76, 12) + (it.tier == 'pro' ? '<rect x="' + (cx - w * 20) + '" y="132" width="' + w * 40 + '" height="2" fill="#' + Lk.seamOf(it.band).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('') + '"/>' : '') + '</g>' }
	if (it.tier == 'cb') return '<g class="fp-planlook">' + scratches(cx, 78) + '</g>';
	return '<g class="fp-planlook"><rect x="' + (cx - w * 20) + '" y="104" width="' + w * 40 + '" height="6" fill="' + it.band + '"/>' + tagAt(cx - w * 9, 122, 11) + '</g>';
}
function plan(f, size, sel) {
	const w = size == 'heavy' ? 1.25 : size == 'light' ? 0.86 : 1, body = cx => { const W = n => n * w;
		return '<g fill="#1c2119" stroke="#4b5340" stroke-width="1.5"><circle cx="' + cx + '" cy="36" r="' + W(15) + '"/><rect x="' + (cx - W(26)) + '" y="56" width="' + W(52) + '" height="86" rx="10"/>'
			+ '<rect x="' + (cx - W(44)) + '" y="62" width="' + W(14) + '" height="80" rx="6"/><rect x="' + (cx + W(30)) + '" y="62" width="' + W(14) + '" height="80" rx="6"/>'
			+ '<rect x="' + (cx - W(22)) + '" y="146" width="' + W(19) + '" height="108" rx="6"/><rect x="' + (cx + W(3)) + '" y="146" width="' + W(19) + '" height="108" rx="6"/></g>' };
	const dots = Gr.slots(f).filter(x => x.slot != 'frame').map(x => { const r = Gr.get(f, x.slot), [px, py] = planAt(x.slot), col = r ? TIER_COL[r.tier || 'std'] : '#5f6450';
		return '<g class="fp-pdot' + (sel == x.slot ? ' on' : '') + '" data-slot="' + x.slot + '" tabindex="-1"><title>' + esc(slotName(x.slot) + ': ' + refText(r)) + '</title><circle cx="' + px + '" cy="' + py + '" r="' + (sel == x.slot ? 10 : 8) + '" fill="' + (r ? col : 'none') + '" stroke="' + col + '" stroke-width="2"/></g>' }).join('');
	const pack = '<rect x="' + (270 - 20 * w) + '" y="66" width="' + 40 * w + '" height="58" rx="5" fill="#262b22" stroke="#4b5340" stroke-width="1.5"/>';   /* (0.33.0: the pack, on the back) */
	return '<svg class="fp-plan" viewBox="0 0 360 290" role="img" aria-label="' + esc(tr('The suit, front and back')) + '">' + body(90) + body(270) + pack + planLook(f, 90, w, false) + planLook(f, 270, w, true)
		+ '<text x="90" y="284" text-anchor="middle">' + esc(tr('Front')) + '</text><text x="270" y="284" text-anchor="middle">' + esc(tr('Back')) + '</text>' + dots + '</svg>';
}
const SLOT_NAMES = {frame: 'Frame', internal: 'Internal slot {n}', utility: 'Utility slot {n}', small: 'Sidearm', medium: 'Primary weapon', large: 'Heavy weapon', sSmall: 'Sidearm\'s sight', sMedium: 'Primary\'s sight'};
function slotName(sl) { const [a, b] = sl.split('.'); if (a == 'core') return tr(Gr.MODS[b].name); if (a == 'mount') return tr(SLOT_NAMES[b]); if (a == 'optic') return tr(SLOT_NAMES[b == 'small' ? 'sSmall' : 'sMedium']); if (a == 'frame') return tr('Frame'); return tr(SLOT_NAMES[a], {n: +b + 1}) }
/* what can go in a slot: empty (internal and utility slots), then each item in Standard and the stock's copies of it */
function options(f, sl) {
	const m = game.m, out = [], [a] = sl.split('.');
	if (a == 'internal' || a == 'utility') out.push({r: null, n: Infinity});
	for (const id of Gr.choices(f, sl)) { if (Gr.sold(id)) out.push({r: Gr.ref(id), n: Infinity});   /* (a weapon only found has no Standard copy) */
		for (const [k, n] of Object.entries(m.stock).sort()) { const r = Gr.parseKey(k); if (r && r.id == id && n > 0) out.push({r, n}) } }
	return out;
}
function fitting(c, sel) {
	const m = game.m, f = M.fitting(m), eff = Gr.effective(f, m.stock), d = Gr.derive(eff), raw = Gr.derive(f), n = Gr.clones(f, m.stock), fr = Gr.FRAMES[f.frame.id];
	sel = sel || 'frame';
	const tabs = m.fits.map((x, i) => '<button data-fit="' + i + '" class="' + (i == m.fit ? 'on' : '') + '">' + esc(x.name || tr('Fitting {n}', {n: i + 1})) + '</button>').join('')
		+ (m.fits.length < M.MAX_FITS ? '<button data-copy="1" id="fpCopy">' + esc(tr('Copy this fitting')) + '</button>' : '') + (m.fits.length > 1 ? '<button data-delfit="1" id="fpDelFit">' + esc(tr('Delete this fitting')) + '</button>' : '');
	const slotRows = Gr.slots(f).map(x => { const r = Gr.get(f, x.slot), e = Gr.get(eff, x.slot), out = r && e && Gr.key(r) != Gr.key(e);
		return '<button class="fp-srow' + (sel == x.slot ? ' on' : '') + '" data-slot="' + x.slot + '"><i style="background:' + (r ? TIER_COL[r.tier || 'std'] : 'transparent') + '"></i><span>' + esc(slotName(x.slot)) + '</span><b>' + lookBadge(r) + esc(refText(r)) + (out ? ' <em>' + esc(tr('(none left: Standard)')) + '</em>' : '') + '</b></button>' }).join('');
	const opts = options(f, sel), cur = Gr.get(f, sel);
	/* (0.34.0, Part 3d item 14) the weapon in the slot looked at, turning (fp-armview.js); the Retro Carbine's cutaway */
	const avId = /^mount\./.test(sel) && cur && Ar.ARMS[cur.id] && window.RiftFpArmView ? cur.id : null;
	const optRows = opts.map((o, i) => { const it = o.r && Gr.byId(o.r.id), mk = makerOf(o.r), on = (!o.r && !cur) || (o.r && cur && Gr.key(o.r) == Gr.key(cur));
		return '<button class="fp-opt' + (on ? ' on' : '') + '" data-opt="' + i + '"><b>' + lookBadge(o.r) + esc(o.r ? refText(o.r) : tr('Empty')) + '</b><span>' + esc(it ? tr(it.text) : tr('Leave the slot empty')) + (o.r && o.r.tier != 'std' ? ' · ' + esc(tr('{n} in stock', {n: o.n})) : o.r ? ' · ' + esc(tr('issued: never runs out')) : '') + (it && it.draw ? ' · ' + Math.round(it.draw * (o.r.tier == 'std' ? 1 : 1 + 0.5 * (Gr.TIERS[o.r.tier].k - 1)) * 10) / 10 + ' W' : '') + '</span>' + (mk ? '<span class="fp-mk" style="border-color:' + (mk.kind == 'power' && Fl ? Fl.spec(F.byId(mk.power)).field : 'hsl(' + mk.hue + ',35%,45%)') + '">' + esc(mk.kind == 'power' ? tr('Made by {p}', {p: mk.name}) : tr('{c}, of {p}', {c: mk.name, p: F.byId(mk.power).name.replace(/^The /, '')})) + '</span>' : '') + '</button>' }).join('');
	const pw = d.power, n1 = x => (Math.round(x * 10) / 10).toLocaleString(I18.locale()), wpn = id => { const w = d.w[id], A = Ar.ARMS[id]; return (A.charge ? n1(w.dmg * A.charge.low) + '–' : '') + n1(w.dmg) + (A.burst ? ' ×' + A.burst.n : '') + ' · ' + (A.heat ? esc(tr('no rounds: it heats')) : w.mag + ' + ' + w.reserve) + ' · ' + esc(tr({pulse: 'better against shields', gatling: 'better against armour', needle: 'part goes through shields', missile: 'explosive', neutron: 'through shields and bodies'}[A.fam] || 'the same against both')) };
	/* (0.7.0) the sight on it: how close, how long to the eye, the aimed spread */
	const n2 = x => (Math.round(x * 100) / 100).toLocaleString(I18.locale()), sightText = w => { const O = Ar.OPTICS[w.sight == 'amber' ? 'reflex' : w.sight]; return O ? '<br><span class="small">' + esc(tr(O.name) + ' · ' + tr('{z}×, {s} s to the eye, {d}° aimed', {z: n1(O.zoom), s: n2(w.raise), d: n2(w.ads)})) + '</span>' : '' };
	const why = raw.errors.map(e => tr({power: 'The modules draw more than the power cell gives.', injector: 'A nanite injector fits light and medium frames only.', cloak: 'A cloak fits light frames only.'}[e])).join(' ');
	card('<h1 id="ovT">' + esc(tr('Fitting')) + '</h1><p class="small" id="fpFrameLine">' + esc(tr(fr.name) + ' · ' + tr(fr.text)) + '</p>'
		+ '<div class="fp-tabs" id="fpFits">' + tabs + '</div>'
		+ '<div class="fp-fit"><div>' + plan(f, fr.size, sel) + '</div><div class="fp-srows" id="fpSlotList">' + slotRows + '</div></div>'
		+ '<h2 class="org-h">' + esc(slotName(sel)) + '</h2>' + (avId ? '<div id="fpArmView"></div>' : '') + '<div class="fp-opts" id="fpOpts">' + optRows + '</div>'
		+ '<h2 class="org-h">' + esc(tr('The suit')) + '</h2><dl class="fp-dl" id="fpStats">'
		+ '<dt>' + esc(tr('Shield')) + '</dt><dd>' + d.sh + ' · ' + esc(tr('back after {s} s without a hit', {s: d.regen})) + '</dd>'
		+ '<dt>' + esc(tr('Armour')) + '</dt><dd>' + d.hp + (d.heal ? ' · ' + esc(tr('mends {n} a second', {n: Math.round(d.heal * 10) / 10})) : '') + '</dd>'
		+ '<dt>' + esc(tr('Speed · jumps')) + '</dt><dd>×' + d.speed.toFixed(2) + ' · ×' + d.jump.toFixed(2) + ' · ' + d.mass + ' kg</dd>'
		+ '<dt>' + esc(tr('Power')) + '</dt><dd class="' + (pw.draw > pw.cap ? 'bad' : '') + '"><span class="fp-pbar"><i style="width:' + Math.min(100, pw.draw / pw.cap * 100).toFixed(0) + '%"></i></span> ' + pw.draw + ' / ' + pw.cap + ' W</dd>'
		+ Ar.carried(d.w).map(id => '<dt>' + esc(tr(Ar.ARMS[id].name)) + '</dt><dd>' + wpn(id) + sightText(d.w[id]) + '</dd>').join('')
		+ '<dt>' + esc(tr('Grenades')) + '</dt><dd>' + d.nades + '</dd>'
		+ '<dt>' + esc(tr('Nanite injector')) + '</dt><dd>' + (d.inj ? esc(tr('{n} doses · {s} s beside a downed ally', {n: d.inj, s: Bt.REVIVE})) : '—') + '</dd>'
		+ (d.scan || d.repair || d.hive || d.cloak ? '<dt>' + esc(tr('Utility')) + '</dt><dd>' + esc([d.scan ? tr('scanner {n} m', {n: Math.round(d.scan)}) : '', d.repair ? tr('repairs {n} a second', {n: Math.round(d.repair)}) : '', d.hive ? tr('nanohive every {s} s', {s: Math.round(8 / d.hive * 10) / 10}) : '', d.cloak ? tr('cloak {s} s', {s: Math.round(d.cloak * 10) / 10}) : ''].filter(Boolean).join(' · ')) + '</dd>' : '')
		+ '<dt>' + esc(tr('Clone comes back in')) + '</dt><dd>' + Math.round(d.respawn * 10) / 10 + ' s</dd>'
		+ '<dt>' + esc(tr('Stock')) + '</dt><dd id="fpClones">' + esc(n == Infinity ? tr('Standard gear: never runs out') : tr('{n} clones\' worth, then Standard', {n})) + '</dd></dl>'
		+ (why ? '<p class="small bad" id="fpWhy">' + esc(why) + '</p>' : '')
		+ '<p class="small">' + esc(tr('Each clone lost uses up one copy of every item above Standard it wore; a revive loses nothing.')) + '</p>'
		+ (c && c.P && !c.locked ? '<h2 class="org-h">' + esc(tr('When')) + '</h2><div class="cr-diff" id="fpWhen">' + [['now', tr('The contract\'s hour ({h} local)', {h: hhmm(c.hour)})], ['6', tr('Dawn')], ['12', tr('Midday')], ['18.5', tr('Dusk')], ['0', tr('Midnight')]]
			.map(([v, l]) => '<label><input type="radio" name="fpWhen" value="' + v + '"' + ((c.when || 'now') == v ? ' checked' : '') + '> <b>' + esc(l) + '</b></label>').join('') + '</div><p class="small">' + esc(tr('The weather is the place\'s that day, whatever the hour.')) + '</p>' : ''),
		c ? [[tr('Deploy'), () => { if (!raw.ok) return; const r = [...document.querySelectorAll('input[name=fpWhen]')].find(x => x.checked); if (r && r.value != 'now') { c.battleDay = Sk.when(c.P, c.day, +r.value) } else c.battleDay = c.day; queue(c) }, true, 'fpDeploy'], [tr('Market'), () => { keepWhen(); Shop.open(c, () => fitting(c, sel)) }, false, 'fpMarket'], [tr('Back'), contracts, false, 'fpBack']]
			: [[tr('Done'), () => PLAY.room ? Lb.lobby() : home(), true, 'fpDone'], [tr('Market'), () => Shop.open(null, () => fitting(null, sel)), false, 'fpMarket']]);
	const dep = $('fpDeploy'); if (dep) { dep.disabled = !raw.ok; if (!raw.ok) dep.title = why }
	if (window.RiftFpArmView) { RiftFpArmView.stopAll(); const host = $('fpArmView'), W0 = avId && d.w[avId], phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
		if (host && W0) RiftFpArmView.open(host, {id: avId, sight: W0.sight == 'amber' ? 'reflex' : W0.sight, feed: W0.feedT || 'magazine', name: tr(Ar.ARMS[avId].name), tr: (t, v) => tr(t, v), still: !!(game.fs && (game.fs.a11y.motion || Fs.lowPower(game.fs, phone)))}) }
	const keepWhen = () => { const r = [...document.querySelectorAll('input[name=fpWhen]')].find(x => x.checked); if (c && r) c.when = r.value };
	const again = s2 => { keepWhen(); fitting(c, s2) };
	$('ovBody').onclick = e => {
		const t = e.target.closest('[data-slot],[data-opt],[data-fit],[data-copy],[data-delfit]'); if (!t) return;
		if (t.dataset.slot) { again(t.dataset.slot); return }
		if (t.dataset.opt != null) { const o = opts[+t.dataset.opt]; m.fits[m.fit] = Gr.put(f, sel, o.r); persist(); again(sel); return }
		if (t.dataset.fit != null) { m.fit = +t.dataset.fit; persist(); again('frame'); return }
		if (t.dataset.copy) { if (m.fits.length < M.MAX_FITS) { const g = JSON.parse(JSON.stringify(f)); g.name = ''; m.fits.push(g); m.fit = m.fits.length - 1; persist() } again(sel); return }
		if (t.dataset.delfit) { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = tr('Delete this fitting: sure?'); return } m.fits.splice(m.fit, 1); m.fit = Math.max(0, m.fit - 1); persist(); again('frame') }
	};
	const on = $('ovBody').querySelector('.fp-srow.on'); if (on) on.focus({preventScroll: sel == 'frame'}); else (dep || $('fpDone')).focus();
	if (sel == 'frame') $('ovBody').closest('.card') && ($('ovBody').closest('.card').scrollTop = 0);
}
/* ---------- the queue: against bots, the battle filled at once ---------- */
function queue(c) {
	const emp = empOf(c), foe = foeOf(c), names = rosters(c);
	/* (0.14.0) Bulwark: a squad of one until people can join it (Part 6); (0.20.2, the owner, 2026-12-19) Core Security's own
	   soldiers fill three of its empty slots, to make playing alone feasible */
	if (c.mode == 'bulwark') { card('<h1 id="ovT">' + esc(tr('Deploying')) + '</h1><p class="small">' + esc(tr('Core Security\'s squad: you and three of its soldiers. The waves are sized to the squad.')) + '</p>'
		+ '<div class="fp-roster"><div><b>' + coreImg(16) + esc(tr(CORE.name)) + '</b><span class="me">' + esc(names.A[1]) + '</span>' + [0, 2, 3].map(i => '<span class="fp-npc">' + esc(tr('{n} (CoreSec)', {n: names.A[i]})) + '</span>').join('') + '</div><div><b>' + riftImg(16) + esc(tr(RIFT.name)) + '</b><span>' + esc(tr('Six waves; the last brings a Hivewalker')) + '</span></div></div>'
		+ '<p class="fp-count" id="fpCount">3</p>', [[tr('Back'), () => { clearInterval(tk2); contracts() }, false, 'fpBack']]);
		let n2 = 3; const tk2 = setInterval(() => { n2--; const el = $('fpCount'); if (el) el.textContent = String(n2); if (n2 <= 0) { clearInterval(tk2); battle(c, names) } }, Q.has('fast') ? 60 : 800); return }
	card('<h1 id="ovT">' + esc(tr('Deploying')) + '</h1><p class="small">' + esc(tr('Against bots: fifteen soldiers fill the battle with you.')) + '</p>'
		+ '<div class="fp-roster"><div><b>' + esc(tr(emp.name).replace(/^The /, '')) + '</b>' + names.A.map((n, i) => '<span' + (i == 1 ? ' class="me"' : '') + '>' + esc(n) + '</span>').join('') + '</div><div><b>' + esc(tr(foe.name).replace(/^The /, '')) + '</b>' + names.B.map(n => '<span>' + esc(n) + '</span>').join('') + '</div></div>'
		+ '<p class="fp-count" id="fpCount">3</p>', [[tr('Back'), () => { clearInterval(tk); contracts() }, false, 'fpBack']]);
	let n = 3; const tk = setInterval(() => { n--; const el = $('fpCount'); if (el) el.textContent = String(n); if (n <= 0) { clearInterval(tk); battle(c, names) } }, Q.has('fast') ? 60 : 800);
}
const NAMES = ['Vesk', 'Halloran', 'Ruuth', 'Ostrander', 'Kaile', 'Merrow', 'Dunmore', 'Tasker', 'Ilith', 'Saarvo', 'Quenn', 'Brask', 'Tollis', 'Yvane', 'Corrow', 'Hesk', 'Amsel', 'Orrin', 'Talvy', 'Bexa', 'Corvin', 'Dray', 'Essa', 'Fenwick'];
function rosters(c) { const r = (() => { let a = c.seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } })();
	const pool = NAMES.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
	const A = pool.slice(0, 8), B = pool.slice(8, 16); A[1] = game.m.name || tr('You'); return {A, B} }
/* ---------- the battle ---------- */
/* what a battle of the war starts from: the assault it is part of, its ships' hulls, the orbit overhead */
function standing(c) {
	/* (0.18.0, Part 5 items 2 and 4) a battle of the war in its assault: the one under way at that world, or (king of the hill on a
	   contested world) one opened by taking it; the ships start with the hulls it has left them */
	c.fday = Math.floor(game.gal.day); c.bday = game.gal.day; c.asId = null; let hull = null, orbit = null, stripped = null;
	if (As && c.war && !c.free && (!c.mode || c.mode == 'koth' || c.mode == 'dread')) { const ev = game.gal.world.warEvents;
		let a = c.assault ? asAll(c.fday).find(x => x.id == c.assault && x.state.open) : As.at(c.system, c.world, c.fday, ev, asStore(), asCol());
		if (!a && c.mode != 'dread') a = As.open(asStore(), ev, {war: c.war, system: c.system, world: c.world, side: c.side, attack: c.attack, day: c.fday}, asCol());
		if (a && a.world == c.world && a.state && a.state.open) { c.asId = a.id; if (c.mode != 'dread') hull = As.hulls(a, c.side, c.fday, ev);
			/* (0.24.0, "The next items" entry 2) the orbit overhead: its control on the battle's day and the level it drifts towards,
			   as the side fought for sees them (fp-orbit.js) */
			orbit = {c: As.orbitFor(a, c.side, c.bday, ev), level: (c.side == a.attacker ? 1 : -1) * As.level(a, c.bday, ev)};
			/* (0.25.0, entry 3) whose shields pilots in orbit have stripped that day, as the record has it: a pulse takes 1/20 of that ship */
			if (c.mode != 'dread' && As.stripped) stripped = As.stripped(asStore().find(x => x.id == a.id) || a, c.side, c.fday) } }
	return {hull, orbit, stripped} }
/* the battle itself, however it is fought: who fights it (their colours, their peoples' bodies), where */
const fieldOf = (c, bwk) => ({mode: c.mode || 'koth', field: c.field || null, attack: !!c.attack, raiders: c.raiders || 0, seed: c.seed, diff: game.m.diff, g: c.g, npc: bwk ? NPCS : 0, cond: bwk ? condOf(c) : null,
	/* (0.7.0) the air breathed only where there's life to have made it: elsewhere a broken seal runs the reserve down */
	breath: !c.P || c.field == 'habitat' || !!(c.P.body.atmo && c.P.body.src && c.P.body.src.alive),   /* (0.13.0: the habitat is pressurised, but for its breaches) */
	/* (0.6.0, Part 2b) the peoples' bodies: each side its power's species, the player their own; dirt by the place and its weather */
	peoples: {A: bwk ? buildOf(game.m.origin) : buildOf(c.side), B: bwk ? 'balanced' : buildOf(c.foe), me: buildOf(game.m.origin)}, dirt: dirtOf(c)});
/* the page given over to a battle (fp-game.js run), and back: o, what differs */
async function fight(emp, foe, o) {
	hideCard(); clearCard();
	const host = $('fpBattle'); host.hidden = false; document.body.classList.add('in-battle');
	try { return await window.RiftFpGame.run(Object.assign({host, tr: (t, v) => tr(t, v), cols: {A: colsOf(emp), B: colsOf(foe)}, names: {A: tr(emp.name).replace(/^The /, ''), B: tr(foe.name).replace(/^The /, '')},
		settings: game.fs, onSettings: a => { saveSettings(); if (a == 'lang') setLang() }, osFlash: () => !!RG.reduceFlash, langs: () => I18.LANGS.map(l => [l[0], l[1]]), osLangName, card, hideCard, chat: Cht, debug: Q.has('debug') ? d => { window.FpBattle = d } : null}, o)) }
	finally { host.hidden = true; host.textContent = ''; document.body.classList.remove('in-battle') }
}
async function battle(c, names) {
	const bwk = c.mode == 'bulwark', m = game.m, st = standing(c);
	const res = await fight(empOf(c), foeOf(c), {battle: Object.assign(fieldOf(c, bwk), st, {fit: m.fit, refit: bwk ? null : (i, lost) => refit(m, i, lost), names,
			/* (0.14.0) Bulwark: the squad, and the fitting the mission's upgrades are made on (as it can be worn now) */
			squad: 1, fitting: bwk ? Gr.effective(M.fitting(m), m.stock) : null}, suitOf(m)),
		fits: bwk ? [] : fitsOf(m), sky: c.P ? {P: c.P, day: c.battleDay || c.day, W: c.W} : null});
	payout(c, res);
}
/* ---------- (0.38.0, docs/plan-flashpoint-stage-d.md Part D4) a battle with other people ----------
   The room (fp-room.js) over a relay: the online one (net.js RELAY, or ?relay=), or one on the local network. Its clock runs from the
   room's opening to its close, so that a page not in view keeps its place in it. (0.39.0) The lobby
   (fp-lobby.js) opens it. o: {url (the relay's; none: the online one), code (joining, or this network's own), mode, cap, ff, size, lan, back, quick,
   on(what, a), tick() (with the room's clock)}; null: no relay to go through. PLAY.cut: a battle dropped out of, to come back to or be paid for */
const Rm = window.RiftFpRoom, Nt = window.RiftNet, PLAY = {room: null, clock: null, beat: null, lan: false, at: null, cut: null, last: Promise.resolve()};
const Drp = window.RiftFpDrop, Tx = window.RiftFpTrade, dice = () => PLAY.rnd ? PLAY.rnd() : crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;   /* (PLAY.rnd: the tests') */
const claimOf = () => window.RiftFpNet.claimOf(game.m, buildOf(game.m.origin));
/* (Part D8) may pilots of Rifthelm join a room's orbit (Rifthelm's ?orbit, airfight.js) */
PLAY.pilots = true;
function openRoom(want, o) {
	const url = o.url || Nt.relayUrl(location.search); if (!url) return null; closeRoom();
	const on = (w, a) => { if (PLAY.room !== room) return; if (w == 'found') { room = PLAY.room = a; PLAY.at.code = a.room.code; Cht.room(a) }   /* (a quick match: the relay has said which part is ours) */
		if (o.on) o.on(w, a); if (w == 'battle') PLAY.last = PLAY.last.then(() => joinBattle(room, a)).catch(e => { console.error(e); closeRoom(); home() }) };   /* (one after the other: the next may be told while this one's end is still shown) */
	const dial = want => Nt.ws(Nt.helloUrl(url, {want, ver: BUILD.version, code: o.code, proto: 3, mode: o.mode})), wired = tr => { const hear = tr.onmessage; tr.onmessage = m => { hear(m); if (PLAY.clock) PLAY.clock.poke() } };
	const quick = want == 'quick', tr0 = quick ? null : dial(want), p = {tr: tr0, ver: BUILD.version, me: claimOf(), on};
	let room = quick ? Rm.quick(Object.assign(p, {mode: o.mode, dial, wired})) : want == 'host' ? Rm.host(Object.assign(p, {mode: o.mode || 'koth', size: o.size, cap: o.cap, ff: o.ff, pilots: PLAY.pilots})) : Rm.guest(Object.assign(p, {code: o.code, back: o.back, quick: !!o.quick}));
	PLAY.room = room; PLAY.lan = want == 'host' && !!o.lan; PLAY.at = {url: o.url || null, code: o.code || null, lan: !!o.lan, quick: quick || !!o.quick}; PLAY.beat = null; PLAY.clock = Rm.clock(() => { room.tick(); if (o.tick) o.tick(); if (PLAY.beat) PLAY.beat() });
	if (!quick) { wired(tr0); Cht.room(room) } return room }
/* (a battle still on the page ends with it) */
function closeRoom() { Cht.room(null); if (PLAY.lan) { PLAY.lan = false; RG.lan.stop() } if (PLAY.room) { const r = PLAY.room; PLAY.room = null; r.leave(); if (PLAY.beat) PLAY.beat() } if (PLAY.clock) PLAY.clock.stop(); PLAY.clock = PLAY.beat = null }
/* the contract's battle as every game in the room makes it: plain values (fp-room.js brief), the bots by their own names */
function briefOf(c) { const names = rosters(c), used = names.A.concat(names.B); names.A[1] = NAMES.find(n => !used.includes(n)) || 'Halloran';
	return Object.assign(planOf(c), standing(c), {names, at: c.battleDay || c.day}) }
/* (Part D6) what of it is known before it starts: whose battle, where and when; a colony's defence with its colony's name, its militia and
   what its treasury pays */
const planOf = c => Object.assign(fieldOf(c, c.mode == 'bulwark'), {side: c.side, foe: c.foe, star: c.star && c.star.id || null, world: c.world, system: c.sysName, wtype: c.wtype, day: c.day, at: c.day}, c.mode == 'raid' ? {mil: c.indep ? c.mil : null, colName: c.colName, pay: c.base} : {});
/* a brief as a contract of this game's own: null, one this game's galaxy does not know the sides of */
function contractOf(b) { const c = Object.assign({}, b, {sysName: b.system, indep: !!b.mil}), power = id => { const p = F.byId(id); return !!(p && p.currency) };
	if (b.mode == 'bulwark' ? c.side != 'core' || c.foe != 'rift' : b.mode == 'raid' ? c.foe != 'raiders' || !(c.indep || power(c.side)) : !power(c.side) || !power(c.foe) || c.side == c.foe) return null; return c }
/* where a brief's battle is, as this game's galaxy has it (the same as the host's) */
function skyFrom(b) { try { const star = b.star && G.byId(b.star); if (!star) return null; const P = Sk.place(star, b.world, b.seed, b.day); return {P, day: b.at, W: Sk.weather(P, b.day)} } catch (e) { return null } }
const netOf = room => ({room, tick: f => { PLAY.beat = f }, rtt: () => room.room.rtt});
/* the host's: everyone in the room now taken into the contract's battle. Resolves to run()'s answer, or null (not a battle for a room) */
async function hostBattle(room, c, diff) { const b = briefOf(c); if (diff) b.diff = diff; room.setClaim(claimOf()); const battle = room.start(b); if (!battle) return null; battle.fit = game.m.fit;
	const res = await fight(empOf(c), foeOf(c), {battle, fits: c.mode == 'bulwark' ? [] : fitsOf(game.m), sky: skyFrom(room.brief), net: netOf(room)});
	if (res.left) closeRoom(); else room.done(); return res }
/* a guest's, when the host has said what battle it is: the copy made, the host told, and shown once the whole of it has come */
async function joinBattle(room, b) { if (PLAY.room !== room || room.brief !== b) return; const c0 = contractOf(b); if (!c0) { closeRoom(); home(); return } const emp = empOf(c0), foe = foeOf(c0);
	const sky = skyFrom(b), battle = Object.assign(Rm.options(b), {fit: game.m.fit}); clearCard(); card('<h1 id="ovT">' + esc(tr('Deploying')) + '</h1><p class="small" id="fpJoining">' + esc(tr('Joining the battle…')) + '</p>', [[tr('Leave'), () => { closeRoom(); home() }, false, 'fpBack']]);
	const N = room.play(window.RiftFpGame.battleOf(battle, sky)); while (!N.ready && !room.gone() && PLAY.room === room) await new Promise(r => { const t = setTimeout(r, 200); PLAY.beat = () => { if (N.ready || room.gone()) { clearTimeout(t); r() } } });
	PLAY.beat = null; if (PLAY.room !== room || room.brief !== b) return; let res = {S: N.S, left: false, gone: room.gone()};
	if (N.ready && !res.gone) res = await fight(emp, foe, {battle, fits: b.mode == 'bulwark' ? [] : fitsOf(game.m), sky, net: netOf(room)});
	const at = PLAY.at, key = room.key, lan = PLAY.at && PLAY.at.lan; if (res.left || res.gone) closeRoom(); else room.done(b); PLAY.res = res; if (PLAY.after) PLAY.after(res); else await took(b, res, {url: at && at.url, code: at && at.code, lan, back: key, quick: !!room.quick}) }
/* ---------- (0.39.0) after a battle in a room ---------- */
/* a guest's: the slip; or, the line lost, a way back in while the place is kept, and the time fought paid if it is not taken */
const sameBattle = (a, b) => a.seed == b.seed && a.day == b.day && a.world == b.world && a.mode == b.mode;
async function took(b, res, at) { const cut = PLAY.cut; PLAY.cut = null; if (cut && !sameBattle(cut.b, b)) await cutPay(cut, null, true); const same = cut && sameBattle(cut.b, b), secs = (res.secs || 0) + (same ? cut.secs : 0), crowd = (res.crowd || 0) + (same ? cut.crowd : 0), over = res.S.over > 0;
	if (res.gone && !over) { if (res.gone.why == 'blost') { PLAY.cut = {b, S: res.S, secs, crowd, at, until: performance.now() + Rm.BACK * 1000}; cutCard(); return } await cutPay({b, S: res.S, secs, at}, res.gone); return }
	if (secs < 1) { if (PLAY.room) { Lb.lobby(); Lb.say(tr('The battle ended before a place came free for you: nothing won or lost.')) } else home(); return }
	await payout(b, res, {host: false, diff: b.diff, cap: b.cap, secs, crowd, share: shareOf(secs, res.S.over), quick: at.quick}) }
/* the part of a battle fought, for its base pay: whoever was there for nine tenths of it was there for all */
const shareOf = (secs, over) => !(over > 0) || secs >= over * 0.9 ? 1 : Math.max(0, secs / over);
function cutCard() { const c = PLAY.cut; card('<h1 id="ovT">' + esc(tr('The connection was lost')) + '</h1><p class="small" id="fpCut">' + esc(tr('A bot has your place. It is kept for you for two minutes: go back in and you have your score again. Otherwise you are paid for the time you fought.')) + '</p>',
	[[tr('Go back in'), () => { if (performance.now() < c.until) Lb.go('join', c.at); else cutEnd(null) }, true, 'fpBackIn'], [tr('Take the pay'), () => cutEnd(null), false, 'fpCutPay']]); $('fpBackIn').focus() }
/* it is not gone back to (e: why): paid for the time. true: it has the screen */
function cutEnd(e) { const c = PLAY.cut; if (!c) return false; PLAY.cut = null; cutPay(c, e).catch(x => { console.error(x); home() }); return true }
const cutPay = (c, e, quiet) => c.secs < 1 ? Promise.resolve(quiet ? null : Lb.together(whyCut(e))) : payout(c.b, {S: c.S, left: false}, {host: false, diff: c.b.diff, cap: c.b.cap, secs: c.secs, cut: whyCut(e), quiet, quick: c.at && c.at.quick}), whyCut = e => typeof e == 'string' ? e : e ? Lb.why(e) : tr('You did not go back to the battle.');
/* the host's: the contract taken as on the board (what it ends said in the lobby), the battle, and the slip */
async function roomStart(room, c, diff) { const m = game.m; c.battleDay = c.day; const cap = room.cap, res = await hostBattle(room, c, diff); if (!res) { Lb.lobby(); return } if (m.tour && !c.tour && !room.quick) m.tour = null;
	if (room.lost) closeRoom();   /* (the relay went meanwhile: nobody can come to this room any more) */
	await payout(c, res, {host: true, diff, cap, secs: res.secs, crowd: res.crowd, share: 1, quick: room.quick, cut: res.left ? tr('You left, and the battle ended for everyone.') : null}) }
/* (Part D6) a quick match's battle, when this game is to host it: one of the war's fronts, whatever this port's board has today; the
   player's own power's first, if it is at war. Outside any assault, so that both ships start whole and none is opened; null: no war has one */
function quickOf(mode) { const m = game.m, day = Math.floor(game.gal.day), ev = game.gal.world.warEvents, own = w => w.a == m.origin || w.b == m.origin, live = As ? asAll(day).filter(a => a.state.open) : [];
	for (const w of F.wars().slice().sort((a, b) => own(b) - own(a) || hashStr(a.id + day) - hashStr(b.id + day))) { const side = own(w) ? m.origin : hashStr(w.id + ':' + day) % 2 ? w.a : w.b, at = [{w, side}];
		const c = (mode == 'tdm' ? skirmishes(at, day, ev) : mode == 'dread' ? dreadnought(at, day, ev) : warOffers(w, side, day, ev, live).filter(c => !c.assault)).find(c => c.P); if (c) return Object.assign(c, {free: true}) }
	return null }
/* a contract as side `mine` of its battle sees it: side B fights for the other power, in its currency, at this game's own rate. (Part D6) A
   guest's: Core Security pays in the currency of their home power, as it does its host; a colony the raid's reward as this game reckons it,
   and no more than its treasury has for the host, in its sponsor's currency (an independent one's scrip is known in the host's galaxy
   only: the guest's home power's instead) */
function seenBy(c, mine) { if (mine == 'A' && c.code) return c; const side = mine == 'A' ? c.side : c.foe, foe = mine == 'A' ? c.foe : c.side, code = F.byId(c.mode == 'bulwark' || c.indep ? game.m.origin : side).currency.code;
	return Object.assign({}, c, {side, foe, attack: mine == 'A' ? c.attack : !c.attack, code, rate: E.rate(code, Math.floor(game.gal.day), {events: game.gal.world.warEvents}), base: baseOf(c), tour: false}) }
const baseOf = c => c.mode == 'raid' ? Math.min(Rr ? Rr.reward(c.raiders) : BASE_SU, c.pay || 0) : c.mode == 'bulwark' ? BASE_SU * 1.5 : c.mode == 'tdm' ? BASE_SU / 2 : BASE_SU;
/* how long a battle of its kind may take, for the base fee of the time fought */
const lengthOf = c => c.mode == 'tdm' ? window.RiftFpTdm.TIME : Bt.LIMIT;
const clash = side => { const r = game.m.retainer; return r && r.p != side && foesOf(r.p).includes(side) ? r : null }, shortOf = id => tr(F.byId(id).name).replace(/^The /, '');
const Lb = window.RiftFpLobby.make({game, tr, esc, card, $, RG, Nt, Rm, F, version: BUILD.version, PLAY, openRoom, closeRoom, home, fitting, imgOf, sideOf: (b, s) => { const c = contractOf(b); return c && (s == 'A' ? empOf(c) : foeOf(c)) }, claim: claimOf, fine: Bt.FINE, shown: n => Cht.shown(n),
	/* (Part D9) a trade: the mercenary written to its save (that record alone, so that a step is written whole or not at all; the slot's summary follows) */
	Tx, refText, money, tellHome: t => Shop.tell(t), keep: async () => { await RG.save(M.pack(game.m), 'merc-' + (game.slot + 1)); persist().catch(() => {}) }, blocked: n => { const k = window.RiftChat.nameKey(n); return !!k && (game.fs.chat.blocked || []).some(b => window.RiftChat.nameKey(b) == k) },
	
	contracts: () => { const L = offers().filter(c => c.mode != 'tour' && c.mode != 'retainer' && c.P), k = c => c.tour ? 0 : !c.mode || c.mode == 'koth' ? 1 : 2; return L.sort((a, b) => k(a) - k(b)) }, diffs: Ca.DIFFS, diffLabel, save: saveSettings, start: roomStart, cut: cutEnd, quick: quickOf,
	line: c => (c.tour ? tr('Your tour') + ' · ' : '') + (!c.mode || c.mode == 'koth' ? taskOf(c) : tr(placeOf(c))) + ' · ' + tr(empOf(c).name).replace(/^The /, '') + ' ' + tr('against') + ' ' + tr(foeOf(c).name).replace(/^The /, ''),
	plan: planOf,
	about: b => { const sky = skyFrom(b), c = contractOf(b); if (!c) return []; if (sky) { const st = Sk.at(sky.P, b.at, 0, Sk.wxAt(sky.W, 0)); Object.assign(c, {P: sky.P, W: sky.W, hour: st.hour, locked: st.hour == null, dayLight: st.light.day}) }
		return [taskOf(c) + ' · ' + b.world + (b.wtype ? ' (' + tr(b.wtype) + ', ' + b.g.toFixed(2) + ' g)' : ''), tr(placeOf(c)) + (sky ? ' · ' + whenText(c) + ' · ' + wxText(c) : '')] },
	/* what this battle ends for the player: the host's tour, by taking another contract; either's retainer, by fighting for its enemy */
	warn: (c, mine) => { const out = [], host = !!(PLAY.room && PLAY.room.role == 'host'), t = game.m.tour, side = c && (mine == 'A' ? c.side : c.foe), r = side && clash(side); if (host && t && c && !c.tour) out.push(tr('Taking this contract ends your tour for {p}: its completion bonus is lost.', {p: shortOf(t.side)}));
		if (r) out.push(tr('{e} is at war with {p}: fighting for it ends your retainer.', {e: shortOf(side), p: shortOf(r.p)})); return out }});
/* (0.20.0) a colony's defence, settled: the pay held to what its treasury holds (a line of the slip if it couldn't pay it all), the
   defence in the galaxy's record (world.defence, which Rifthelm reads: the treasury less it, the colony's security), and lost,
   the raiders' loot taken from the port's stock in the shared markets (raids.js, as Rifthelm takes it) */
function defence(c, slip, won) {
	const W = game.gal.world, col = (W.colonies || []).find(x => x.id == c.col); if (!col || !Co) return null; const till = Co.treasury(col, W.defence);
	if (slip.su > till) { slip.lines.push(['treasury', till - slip.su]); slip.su = till; slip.paid = Math.round(till * c.rate) }
	const e = {id: game.m.id + '-' + game.m.rec.battles + '-' + c.fday, col: c.col, day: c.fday, n: c.raiders, won, su: Math.max(0, Math.round(slip.su))};
	W.defence = (W.defence || []).concat([e]).slice(-200);
	/* (0.31.0, Part 5 item 11) the raid's air side that day: lost there too, the port was already looted; held here after it was
	   lost there, half its loot goes back to the port's stock (raids.js) */
	const air = Rr.both ? Rr.both({raids: W.raids}, c.col, c.fday).air : null;
	let got = [], back = []; if (!won || (air && !air.won)) try { const star = Co.starOf(col), q = colPort(col), Pm = {markets: W.markets, colonies: [], others: W.colonies, warEvents: W.warEvents}, mkt = E.market(star, c.fday, {port: Object.assign({owner: col.sponsor, colony: true}, q), P: Pm, holder: col.sponsor, econ: Co.economy(col, star), people: col.pop || 0, feed: Co.feeds(col, star, c.fday)});   /* (the colony's own market, as Rifthelm's port screen makes it) */
		if (!won) { got = Rr.loot(mkt, star.id, q, c.fday); if (Rr.groundLoot) got = Rr.groundLoot(got, air); for (const g of got) E.record(Pm, mkt, g.good, g.tons, false, c.fday) }
		else { back = Rr.giveBack(air); for (const g of back) E.record(Pm, mkt, g.good, -g.tons, false, c.fday); if (back.length) e.back = back } } catch (err) { got = []; back = [] }
	return {e, got, till, air, back} }
/* (0.18.0) a battle of the war, recorded (assaults.js): in its assault, its war event and the hulls it ended with (king of the
   hill's; a Dreadnought's ships aren't in it); outside one, its war event alone. Team deathmatch and Bulwark count nothing.
   Returns {effort, a (the assault after it), h (its hulls, the side's way)} or null */
function warRecord(c, S, won, flip) {   /* (0.39.0) flip: the player was on the battle's side B, c as that side sees it */
	if (!As || !c.war || (c.mode && c.mode != 'koth' && c.mode != 'dread')) return null; const ev = game.gal.world.warEvents, m = game.m, id = m.id + '-' + m.rec.battles + '-' + c.fday, mode = c.mode || 'koth';
	if (c.asId) { const a = asAll(c.fday).find(x => x.id == c.asId); if (a) {
		/* (0.24.0) what the battle's pulses moved of the orbit, back into the assault's record (assaults.js push), as of the battle's end */
		const bk = S.orbit && window.RiftFpOrbit ? (x => window.RiftFpOrbit.back(S.orbit, x, x == a.attacker ? a.defender : a.attacker))(flip ? c.foe : c.side) : null; if (bk) As.push(asStore(), ev, a, {side: bk.side, by: bk.by, day: Math.min(c.fday + 0.999, c.bday + S.t / 86400), who: m.id});
		const r = As.battle(asStore(), ev, a, {id, side: c.side, won, mode, hull: mode == 'koth' ? flip ? {A: S.hull.B, B: S.hull.A} : {A: S.hull.A, B: S.hull.B} : null, day: c.fday,
			story: mode == 'koth' && S.h0 && !flip ? {h0: S.h0, s: S.over || S.t, e: S.story} : null});   /* (0.29.1: its cannon's story, for Rifthelm to show) */
		return {effort: r.event ? r.event.effort : 0, a: r.assault, h: As.hulls(r.assault, c.side, c.fday, ev)} } }
	const e = As.groundEvent({id, war: c.war, system: c.system, side: c.side, world: c.world, won, mode, day: c.fday}); if (e && !ev.some(x => x && x.id == e.id)) ev.push(e);
	return {effort: e ? e.effort : 0, a: null} }
/* (0.6.0) dirt by the place and its weather; (0.11.0) less of it in a confined place that is mostly indoors and paved (its DIRT); what the weather does to it: fp-soil.js */
function dirtOf(c) { const F = c.field && window.RiftFpHalls ? window.RiftFpHalls.field(c.field) || (window.RiftFpRoad && window.RiftFpRoad.field(c.field)) : null; return window.RiftFpSoil.place(c.P ? {type: c.wtype, Ts: c.P.body.src && c.P.body.src.Ts, air: c.P.body.atmo ? 1 : 0} : null, c.W ? Sk.wxAt(c.W, 0) : null, F && F.DIRT) }
/* (0.3.0) the suit the player wears: the fitting as its stock allows, how many clones' worth there is, and the
   Standard gear once it runs out (fp-battle.js) */
function suitOf(m) { const f = M.fitting(m), n = Gr.clones(f, m.stock); return {suit: Gr.derive(Gr.effective(f, m.stock)), clones: n == Infinity ? null : n, suitStd: Gr.derive(Gr.effective(f, {}))} }
/* (0.10.0, Part 1b item 11) the fittings a clone can come back in: those that can be worn */
const fitName = (m, i) => m.fits[i].name || tr('Fitting {n}', {n: i + 1}) + ' · ' + tr(Gr.FRAMES[m.fits[i].frame.id].name);
const fitsOf = m => m.fits.map((f, i) => ({i, name: fitName(m, i), ok: Gr.derive(Gr.effective(f, m.stock)).ok !== false})).filter(x => x.ok);
/* the player's fitting i as the stock allows once the clones lost in each have used theirs: out says it has begun to run short */
function refit(m, i, lost) { if (!m.fits[i]) i = m.fit; const st = Object.assign({}, m.stock); for (const k in lost || {}) if (m.fits[k]) Gr.use(m.fits[k], st, lost[k]); return {suit: Gr.derive(Gr.effective(m.fits[i], st)), out: Gr.clones(m.fits[i], st) < 1} }
/* (0.3.0, Part 2c item 5) the clones lost use up the stock they wore: shown on the slip (0.10.0: each in the fitting it wore; by: {fitting:
   clones}) */
function useStock(m, lost, by, cap) {   /* (0.39.0) cap: a room's, what is over it not used up (fp-net.js spare) */ const used = {}; for (const k in by || {[m.fit]: lost || 0}) if (m.fits[k]) for (const [q, x] of Object.entries(Gr.use(window.RiftFpNet.spare(m.fits[k], cap), m.stock, (by || {[k]: lost})[k]))) used[q] = (used[q] || 0) + x; const n = Object.values(used).reduce((a, x) => a + x, 0);
	return n ? '<dt>' + esc(tr('Stock used ({n} clones lost)', {n: lost})) + '</dt><dd id="fpUsed">' + esc(Object.entries(used).map(([k, x]) => { const r = Gr.parseKey(k); return x + ' × ' + itemName(r) + ' (' + tr(Gr.TIERS[r.tier].name) + ')' }).join(', ')) + '</dd>' : '' }
/* ---------- the pay slip (Part 2d, item 2) ---------- */
/* r (0.39.0): a battle in a room: {host, diff (its bots'), cap (its gear's), secs (fought), crowd (of them, with enough people in it: fp-drop.js), share (of the battle), quick (a quick match's), cut (why it was broken off: paid
   for the time, no win or loss, no standing moved), quiet (no card)}; c is then the host's contract, or a guest's brief of it */
async function payout(c, res, r) {
	const m = game.m, S = r && !r.host ? Rm.tally(res.S, res.S.playerId, r.secs) : res.S, me = Bt.player(S), mine = r ? me.side : 'A', diff = r ? r.diff : m.diff, guest = !!r && !r.host; if (r) c = seenBy(guest ? contractOf(c) : c, mine);
	const emp = empOf(c), foe = foeOf(c), bwk = c.mode == 'bulwark';
	/* (Part 0, item 5) a contract takes the mercenary time, reaching the battle and fighting it: the galaxy's clock moves on with
	   it, as a jump's time does for a pilot. (2026-12-26, the owner: hours, not days) two hours, a jump's time, where it was a day */
	game.gal.day += window.RiftTravel && RiftTravel.CLOCK ? RiftTravel.CLOCK.jumpHours / 24 : 2 / 24; m.day = Math.floor(game.gal.day);
	/* (0.4.0) the transports leave the mercenary at their side's port behind that front */
	if (!bwk && !c.indep && (!r || (r.host && !r.quick && mine == 'A'))) m.port = window.RiftFpMarket.frontPort(c);   /* (0.22.0: no power's transports from an independent colony: back where they were) */ Shop.settle();   /* (0.14.0: from the Core, back to the port they left from) */
	m.rec.battles++;
	m.rec.kills += me.pts.kills; m.rec.revives += me.pts.revives; m.rec.downed += me.pts.deaths;
	const usedRow = useStock(m, me.lost, me.lostBy, r && r.cap), tdm = c.mode == 'tdm', minus = tdm ? 5 : 10;
	const short = o => tr(o.name).replace(/^The /, '');
	const done = PLAY.room ? [[tr('Back to the room'), () => Lb.lobby(), true, 'fpDone']] : null;
	if (r && r.cut) {
		const k = Ca.DIFF[diff] ? {rookie: 0.75, pilot: 1, admiral: 1.25}[diff] : 1, base = c.base * Math.min(1, r.secs / lengthOf(c)), pts = Bt.score(me), all = Math.round((base + pts * 4) * k), fine = Math.min(all, Bt.FINE * (me.pts.ff || 0)), su = Math.min(all - fine, c.till != null ? c.till : Infinity),   /* (a colony's: what its treasury holds) */ paid = Math.round(su * c.rate), n = x => Math.round(x).toLocaleString(I18.locale()) + ' SU';
		m.wallet[c.code] = (m.wallet[c.code] || 0) + paid; m.rec.paidSU += su; await persist(); if (r.quiet) return;
		card('<h1 id="ovT">' + esc(tr('The battle was cut short')) + '</h1><p class="small">' + esc(r.cut + ' ' + tr('You are paid for the time you fought: no win or loss, and no standing moved.')) + '</p><h2 class="org-h">' + esc(tr('Pay slip')) + '</h2><dl class="fp-dl" id="fpSlip"><dt>' + esc(tr('Base fee, for {m} min', {m: Math.round(r.secs / 60)})) + '</dt><dd>' + n(base) + '</dd><dt>' + esc(tr('Performance: {p} points × 4 SU', {p: pts})) + '</dt><dd>' + n(pts * 4) + '</dd><dt>' + esc(tr('Difficulty: {d}', {d: diffLabel(diff)})) + '</dt><dd>× ' + k + '</dd>'
			+ (fine ? '<dt>' + esc(tr('Friendly fire: {f} brought down', {f: me.pts.ff})) + '</dt><dd>' + n(-fine) + '</dd>' : '') + '<dt><b>' + esc(tr('Paid')) + '</b></dt><dd><b>' + esc(money(c.code, paid)) + '</b> (' + n(su) + ')</dd></dl><dl class="fp-dl">' + usedRow + '</dl>', done || [[tr('Done'), home, true, 'fpDone']]);
		$('fpDone').focus(); return }
	if (res.left) {
		if (c.indep) { if (!guest) Fc.stand(m, c.col, false) } else m.rep[c.side] = Math.max(-1000, (m.rep[c.side] || 0) - minus); if (me.pts.execs) m.rep[c.foe] = Math.max(-1000, (m.rep[c.foe] || 0) - 5 * me.pts.execs);
		await persist();
		card('<h1 id="ovT">' + esc(tr('You left the battle')) + '</h1><p class="small">' + esc(tr('No pay, and the battle counts as a loss with {p}.', {p: short(emp)})) + '</p>'
			+ '<dl class="fp-dl">' + (guest && c.indep ? '' : '<dt>' + esc(tr('Standing')) + '</dt><dd>' + esc(short(emp)) + ' −' + minus + '</dd>') + usedRow + '</dl>', [[tr('Done'), home, true, 'fpDone']]);
		$('fpDone').focus(); return }
	const slip = Bt.paySlip(S, mine, me.id, {base: r ? Math.round(c.base * r.share) : c.base, rate: c.rate, code: c.code}, diff), won = slip.won;
	/* (0.20.0) a colony's defence: paid from its treasury, at most what it holds; recorded, for its security; lost, the raiders
	   away with some of the port's stock */
	const dfn = c.mode == 'raid' && !guest ? defence(c, slip, won) : null;
	/* (0.19.0) a retainer's 15% on a battle for its power */
	if (m.retainer && m.retainer.p == c.side && slip.su > 0) { const up = Math.round(slip.su * RET_UP); slip.lines.push(['retainer', up]); slip.su += up; slip.paid += Math.round(up * c.rate); m.retainer.n++; m.retainer.su += up }
	m.wallet[c.code] = (m.wallet[c.code] || 0) + slip.paid; m.rec.paidSU += slip.su; if (won) m.rec.wins++;
	/* (0.15.0) Bulwark's materials, the mercenary's to keep */
	const mats = bwk ? S.bw.mats : null; if (mats) { m.mats = m.mats || {}; for (const k of ['rift', 'precursor']) if (mats[k]) m.mats[k] = (m.mats[k] || 0) + mats[k] }
	/* (0.18.0, Part 5 item 1) the battle in the war's record: its effort, and in an assault the hulls it ended with; on a tour,
	   counted towards it */
	const war = r && !r.host ? null : warRecord(c, S, won, mine == 'B'), onTour = !!(c.tour && m.tour && m.tour.a == c.assault); if (onTour) { m.tour.n++; m.tour.su += slip.su }
	/* (0.22.0) an independent colony's defence: standing with the colony itself (fp-colony.js), no power's */
	const dRep = c.indep ? guest ? 0 : Fc.stand(m, c.col, won) : bwk ? (won ? 25 : 2 * S.bw.wavesWon - 5) : slip.draw ? 0 : won ? (tdm ? 10 : 20) : -minus; if (!c.indep) m.rep[c.side] = Math.max(-1000, Math.min(1000, (m.rep[c.side] || 0) + dRep));
	if (slip.execs) m.rep[c.foe] = Math.max(-1000, (m.rep[c.foe] || 0) - 5 * slip.execs);
	/* (0.39.0) fought for an enemy of the power that retains them (in a room one may be on either side) */
	const ends = r && !r.quick ? clash(c.side) : null;   /* (a quick match's sides are given, not chosen) */ if (ends) m.retainer = null;
	/* (Part D7) a Contraband item, now and then: rolled by this game for its own mercenary, by the scoreboard as tally() holds it */
	const drop = r ? Drp.roll(S, me.id, r.crowd, dice) : null; if (drop && drop.r) { const k = Gr.key(drop.r); m.stock[k] = Math.min(9999, (m.stock[k] || 0) + 1) }
	const dropRow = !drop ? '' : '<dt>' + esc(tr('Contraband')) + '</dt><dd id="fpDrop">' + (drop.r ? '<b class="good">' + esc(tr('Found: {i}. It is in your stock.', {i: refText(drop.r)})) + '</b>' : esc(drop.p ? tr('none this time (the chance was {p}%)', {p: (drop.p * 100).toFixed(1)}) : (r.crowd || 0) < Drp.K.secs ? tr(Rm.one(c.mode || 'koth') ? 'none: it takes four people in the squad, for five minutes of your battle' : 'none: it takes four people, on both sides, for five minutes of your battle') : tr('none: you scored nothing'))) + '</dd>';
	await persist();
	const L = {fine: 'Friendly fire: {f} brought down', treasury: 'All the colony\'s treasury holds', retainer: 'Retainer: +15%', base: r && r.share < 1 ? 'Base fee, for the {s}% of the battle you fought' : 'Base fee', result: slip.draw ? 'A draw: nothing more' : won ? (c.mode == 'raid' ? (S.how == 'time' ? 'The raiders gave up: +50%' : 'The raid driven off: +100%') : c.mode == 'dread' ? (c.attack ? 'The Dreadnought got through: +100%' : 'The Dreadnought was stopped: +100%') : bwk ? 'The beacon held: +100%' : S.how == 'time' ? 'Held to time: +50%' : 'Won: +100%') : 'Lost', perf: 'Performance: {p} points × 4 SU', share: S.how == 'destroyed' ? 'Objective share: the Dreadnought destroyed' : S.how == 'cannon' ? 'Objective share: the cannon wrecked' : 'Objective share: the carrier sunk', waves: 'Waves held: {w} of {n}'};
	const line = (k, v) => '<dt>' + esc(tr(L[k], {f: me.pts.ff, s: r ? Math.round(r.share * 100) : 100, p: slip.pts, w: S.bw ? S.bw.wavesWon : 0, n: S.bw ? Bt.Bw.WAVES.length : 0})) + '</dt><dd>' + esc(Math.round(v).toLocaleString(I18.locale()) + ' SU') + '</dd>';
	const said = c.mode == 'raid' ? tr(S.how == 'looted' ? (S.raid && S.raid.kind == 'points' ? 'The raiders stripped the port.' : 'The raiders got away with the stockpile.') : S.how == 'time' ? 'The raiders gave up on the stockpile.' : 'The raid is driven off.') : c.mode == 'dread' ? tr(S.how == 'destroyed' ? 'The Dreadnought was destroyed on the road.' : S.how == 'cannon' ? 'The Dreadnought wrecked the cannon.' : 'The defenders ran out of reinforcements.') : bwk ? tr(won ? 'The beacon held against all six waves.' : S.how == 'walker' ? 'The Hivewalker reached the beacon.' : 'The seed was planted three times: the beacon is lost.') : tdm ? tr('{a} kills to {b}.', {a: S.score[mine], b: S.score[mine == 'A' ? 'B' : 'A']}) : tr(S.how == 'sunk' ? (won ? 'Their carrier is gone.' : 'Our carrier is gone.') : 'Time: decided on the carriers\' hulls.');
	card('<h1 id="ovT">' + esc(won ? tr('Victory') : slip.draw ? tr('A draw') : tr('Defeat')) + '</h1><p class="small">' + esc(said) + ' ' + esc(bwk ? tr('{m} min', {m: Math.round(S.over / 60)}) : tr('{m} min · {r} of 16 on points', {m: Math.round(S.over / 60), r: slip.rank})) + '</p>'
		+ '<h2 class="org-h">' + esc(tr('Pay slip')) + '</h2><dl class="fp-dl" id="fpSlip">' + slip.lines.filter(l => l[0] != 'fine' && !(l[0] == 'share' && c.mode == 'raid'))   /* (a colony's defence has no ship to share in) */.map(([k, v]) => line(k, v)).join('')
		+ '<dt>' + esc(tr('Difficulty: {d}', {d: diffLabel(diff)})) + '</dt><dd>× ' + slip.k + '</dd>' + slip.lines.filter(l => l[0] == 'fine').map(([k, v]) => line(k, v)).join('')   /* (0.39.0: a fine is whole, whatever the difficulty) */
		+ '<dt><b>' + esc(tr('Paid')) + '</b></dt><dd><b>' + esc(money(c.code, slip.paid)) + '</b> (' + slip.su.toLocaleString(I18.locale()) + ' SU)</dd></dl>'
		+ '<dl class="fp-dl"><dt>' + esc(tr('Kills · assists · revives')) + '</dt><dd>' + me.pts.kills + ' · ' + me.pts.assists + ' · ' + me.pts.revives + '</dd>'
		+ (mats && (mats.rift || mats.precursor) ? '<dt>' + esc(tr('Materials')) + '</dt><dd>' + esc(tr('Rift {r} · Precursor {p} (kept: {R} · {P})', {r: mats.rift, p: mats.precursor, R: m.mats.rift || 0, P: m.mats.precursor || 0})) + '</dd>' : '')
		+ (dfn ? '<dt>' + esc(tr('{c}\'s port', {c: c.colName})) + '</dt><dd id="fpDefence">' + esc(won ? (dfn.back.length ? tr('held: half the air raid\'s loot back ({g})', {g: dfn.back.map(x => x.tons.toLocaleString(I18.locale()) + ' t ' + tr(x.good)).join(', ')}) : tr('held: its security up for the season')) : dfn.air && !dfn.air.won ? tr('looted already from the air: nothing more taken') : dfn.got.length ? tr('looted: {g} taken', {g: dfn.got.map(x => x.tons.toLocaleString(I18.locale()) + ' t ' + tr(x.good)).join(', ')}) : tr('looted')) + '</dd>' : '')
		+ (war && war.effort ? '<dt>' + esc(tr('War effort')) + '</dt><dd id="fpEffort">' + esc(tr('+{n} for {p}', {n: war.effort, p: short(emp)})) + '</dd>' : '')
		+ (war && war.a ? '<dt>' + esc(tr('The assault on {w}', {w: war.a.world})) + '</dt><dd id="fpAssault">' + esc(war.a.state.res ? tr(war.a.state.res.winner == c.side ? 'over: won' : 'over: lost') : tr('our ship {a}%, theirs {b}%', {a: Math.round(war.h.A * 100), b: Math.round(war.h.B * 100)})) + (onTour ? ' · ' + tr('your tour: {n} battles', {n: m.tour.n}) : '') + '</dd>' : '')
		+ (guest && c.indep ? '' : '<dt>' + esc(tr('Standing')) + '</dt><dd>' + esc(short(emp) + ' ' + (dRep < 0 ? '−' : '+') + Math.abs(dRep) + (slip.execs && !bwk ? ' · ' + short(foe) + ' −' + 5 * slip.execs + ' (' + tr('executions') + ')' : '')) + '</dd>') + (ends ? '<dt>' + esc(tr('Your retainer')) + '</dt><dd id="fpRetEnds">' + esc(tr('ended: you fought for an enemy of {p}', {p: shortOf(ends.p)})) + '</dd>' : '') + dropRow + usedRow + '</dl>',
		done || [[tr('Done'), home, true, 'fpDone'], [tr('Another contract'), contracts, false, 'fpAgain']]);
	$('fpDone').focus();
}
async function start() {
	await RG.init('rifthelm', {formerly: ['ember-reach']});   /* (Rifthelm's own id: one app, one set of saves) */
	Sv.setMax(RG.maxSave);
	/* (0.9.0) Flashpoint's own settings; the first time, made from the last mercenary's (below) and Rifthelm's language */
	let fs = null; try { fs = await RG.load('fp-settings') } catch (e) { fs = null }
	let fresh0 = !fs; if (fs) game.fs = Fs.sanitise(fs, LANGS());
	else { let base = null; try { base = await RG.load() } catch (e) { base = null } game.fs = Fs.migrate(null, base && base.settings && base.settings.lang, LANGS()) }
	setLang(); RG.on('settings', () => { if (game.fs.lang == 'os') setLang() });
	const which = await Ch.pick({RG, Q, here: 'flashpoint'});
	if (which != 'flashpoint') { location.replace(Ch.url(which, 'flashpoint')); return }
	let gal = null; try { gal = Sv.unpackGalaxy(await GAL.load()) } catch (e) { gal = null }
	game.gal = gal || Sv.newGalaxy(+(Q.get('day') || 200)); scripsOn();   /* (0.22.0: the independent colonies' scrips, for the wallet and the exchange) */
	if (Q.has('debug')) window.FpDebug = {game, GAL, persist, M, Sv, Gr, offers, contracts, battle, scripsOn, payout, fitting, suitOf, home, Shop, Mk: window.RiftFpMarket, settings, Fs, openRoom, closeRoom, hostBattle, PLAY, Lb, Cht, F};   /* (the tests' hooks) */
	/* which mercenary: the one played last; the mercenaries' screen when asked for (?mercs) or when none was */
	let slot = game.gal.mcur, m = null, fresh = false;
	if (slot == null || Q.has('mercs')) { const c = await chooseMerc(); slot = c.slot; fresh = c.fresh }
	if (!fresh && game.gal.mercs[slot]) { try { m = M.unpack(await RG.load('merc-' + (slot + 1))) } catch (e) { m = null } if (m && m.id != game.gal.mercs[slot].id) m = null }
	if (!m) {
		const origin = await chooseHome(), c = await chooseCareer(origin);
		m = M.make(M.nextId(game.gal), origin, c, game.gal.day);
	} else { const dd = Math.floor(game.gal.day - m.day); if (dd > 0) M.shiftDays(m, dd) }
	game.slot = slot; game.m = m;
	if (fresh0) { const lang = game.fs.lang; game.fs = Fs.migrate(m.opts, lang, LANGS()); saveSettings() }
	if (Q.has('mercs')) try { history.replaceState(null, '', location.pathname + (() => { const u = new URLSearchParams(location.search); u.delete('mercs'); const s = u.toString(); return s ? '?' + s : '' })()) } catch (e) {}
	Shop.settle();
	await persist();
	home();
}
start().catch(e => { console.error(e); $('load').textContent = '> ' + (e && e.message || e) });
})();
