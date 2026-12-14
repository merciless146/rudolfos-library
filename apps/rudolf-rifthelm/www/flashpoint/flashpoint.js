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
   GPL-2.0-or-later. ===== */
(function () {
'use strict';
const BUILD = {name: 'Rifthelm: Flashpoint', version: '0.2.0'};
const Sk = window.RiftFpSky, HUD = window.RiftFpHud, I18 = window.RiftI18n, F = window.RiftFactions, Sv = window.RiftSave, M = window.RiftMerc, Ca = window.RiftCareer, Ch = window.RiftChoice, Fl = window.RiftFlags, E = window.RiftEconomy, G = window.RiftGalaxy, Bt = window.RiftFpBattle;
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
const hideCard = () => { $('ov').hidden = true };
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
		+ '<dl class="fp-dl"><dt>' + esc(tr('Battles')) + '</dt><dd id="fpRec">' + esc(tr('{b} fought, {w} won · {k} kills · {r} revives', {b: m.rec.battles, w: m.rec.wins, k: m.rec.kills, r: m.rec.revives})) + '</dd></dl>'
		+ '<p class="small">' + esc(tr('The war record is the galaxy\'s: what pilots do in Rifthelm moves these fronts.')) + '</p>',
		[[tr('Contracts'), contracts, true, 'fpContracts'], [tr('Mercenaries'), () => { location.search = new URLSearchParams(Object.assign(Object.fromEntries(new URLSearchParams(location.search)), {mercs: '1'})).toString() }, false, 'fpMercs'],
			[tr('Play Rifthelm'), () => Ch.go(RG, 'rifthelm', 'flashpoint'), false, 'playRifthelm']]);
	$('fpContracts').focus();
}
/* ---------- the contract board (Part 2d, item 1, at its least) ----------
   Offers from the wars of the mercenary's home power (or, at peace, of the powers that think best of them): each a
   front system, its fight the closest (a system changing hands first), a world there to fight on, the side, and the
   pay: the base fee in SU, shown in the employer's currency at the day's rate. Stage A has one battle: king of the hill
   at Frostgate Crag, wherever the world. */
const BASE_SU = 600;
function offers() {
	const m = game.m, day = Math.floor(game.gal.day), ev = game.gal.world.warEvents, out = [];
	let wars = F.wars().filter(w => w.a == m.origin || w.b == m.origin).map(w => ({w, side: m.origin}));
	if (!wars.length) wars = F.wars().map(w => ({w, side: (m.rep[w.a] || 0) >= (m.rep[w.b] || 0) ? w.a : w.b})).sort((x, y) => (m.rep[y.side] || 0) - (m.rep[x.side] || 0)).slice(0, 3);
	for (const {w, side} of wars) {
		const st = F.warState(w, day, ev), foe = side == w.a ? w.b : w.a, sign = side == w.a ? 1 : -1;
		const front = st.systems.map((x, i) => ({x, i, near: Math.abs(x.control)})).sort((a, b) => a.near - b.near).slice(0, 2);
		for (const {x, i} of front) {
			const star = w.systems[i].star; let world = null;
			try { const sys = G.system(star); const rocky = sys.planets.filter(p => !/Gas|Ice giant|Giant/i.test(p.type)); world = rocky.find(p => p.type == 'Tundra') || rocky.find(p => p.type == 'Barren') || rocky[0] || null } catch (e) { world = null }
			const emp = F.byId(side), code = emp.currency.code, rate = E.rate(code, day, {events: ev});
			out.push({id: w.id + '|' + x.id, war: w.id, system: x.id, sysName: x.name, world: world ? world.name : x.name, wtype: world ? world.type : '', g: world && world.g ? Math.max(0.4, Math.min(1.6, world.g)) : 1,
				side, foe, attack: x.control * sign < 0, control: x.control * sign, code, rate, base: BASE_SU, seed: (hashStr(w.id + x.id) + day) >>> 0, star});
			const c = out[out.length - 1]; if (world) skyOf(c, game.gal.day + 1);
		}
	}
	return out.slice(0, 6);
}
/* (0.2.0, Part 1c item 8) the battle's place, local time and weather, shown before the contract is taken; the battle is
   fought a day on (the contract's day: Part 0, item 5) */
function skyOf(c, day) { try { c.P = Sk.place(c.star, c.world, c.seed, day); c.day = day; c.W = Sk.weather(c.P, day); const st = Sk.at(c.P, day, 0, Sk.wxAt(c.W, 0)); c.hour = st.hour; c.locked = st.hour == null; c.dayLight = st.light.day } catch (e) { c.P = null } return c }
const hhmm = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0');
const whenText = c => !c.P ? '' : c.locked ? tr(c.dayLight > 0.5 ? 'Locked world: endless day' : c.dayLight > 0.02 ? 'Locked world: endless dusk' : 'Locked world: endless night') : tr('{h} local', {h: hhmm(c.hour)});
const wxText = c => c.W ? tr(HUD.WXN[c.W.kind]) + (c.W.next != c.W.kind ? ' → ' + tr(HUD.WXN[c.W.next]) : '') : '';
function hashStr(t) { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
function contracts() {
	const list = offers(), m = game.m;
	const row = (c, i) => { const emp = F.byId(c.side), foe = F.byId(c.foe);
		return '<button class="fp-offer" data-i="' + i + '"><b>' + (Fl ? Fl.img(emp, 16) : '') + esc(emp.name.replace(/^The /, '')) + ' <span class="vs">' + esc(tr('against')) + '</span> ' + (Fl ? Fl.img(foe, 16) : '') + esc(foe.name.replace(/^The /, '')) + '</b>'
			+ '<span>' + esc(tr(c.attack ? 'Attack at {s}' : 'Defend {s}', {s: c.sysName})) + ' · ' + esc(c.world + (c.wtype ? ' (' + tr(c.wtype) + ', ' + c.g.toFixed(2) + ' g)' : '')) + '</span>'
			+ '<span>' + esc(tr('King of the hill · Frostgate Crag')) + (c.P ? ' · ' + esc(whenText(c)) + ' · ' + esc(wxText(c)) : '') + '</span>'
			+ '<span class="pay">' + esc(tr('Base pay {a} ({s} SU)', {a: money(c.code, c.base * c.rate), s: c.base})) + ' · ' + esc(tr('won: +100%')) + '</span></button>' };
	card('<h1 id="ovT">' + esc(tr('Contracts')) + '</h1><p class="small">' + esc(tr('Each pays its base for fighting to the end, double if your side wins, and more by your points. Leaving early pays nothing.')) + '</p>'
		+ (list.length ? '<div class="fp-offers" id="fpOffers">' + list.map(row).join('') + '</div>' : '<p class="small">' + esc(tr('No one is hiring today.')) + '</p>'),
		[[tr('Back'), home, false, 'fpBack']]);
	$('ovBody').onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; $('ovBody').onclick = null; fitting(list[+b.dataset.i]) };
	const f = $('ovBody').querySelector('button[data-i]'); (f || $('fpBack')).focus();
}
/* ---------- the fitting: Stage A's one frame, in Standard gear ---------- */
function fitting(c) {
	const W = Bt.WEAPONS, Fr = Bt.FRAME;
	card('<h1 id="ovT">' + esc(tr('Fitting')) + '</h1><p class="small">' + esc(tr('Medium frame · Standard gear')) + '</p>'
		+ '<dl class="fp-dl">'
		+ '<dt>' + esc(tr('Shield')) + '</dt><dd>' + Fr.sh + ' · ' + esc(tr('back after {s} s without a hit', {s: Fr.regen})) + '</dd>'
		+ '<dt>' + esc(tr('Armour')) + '</dt><dd>' + Fr.hp + '</dd>'
		+ '<dt>' + esc(tr('Pulse carbine')) + '</dt><dd>' + W.carbine.dmg + ' × ' + Math.round(60 / W.carbine.rate) + '/min · ' + W.carbine.mag + ' + ' + W.carbine.reserve + '</dd>'
		+ '<dt>' + esc(tr('Pulse pistol')) + '</dt><dd>' + W.pistol.dmg + ' · ' + W.pistol.mag + ' + ' + W.pistol.reserve + '</dd>'
		+ '<dt>' + esc(tr('Grenades')) + '</dt><dd>2</dd>'
		+ '<dt>' + esc(tr('Nanite injector')) + '</dt><dd>' + esc(tr('{n} doses · {s} s beside a downed ally', {n: 4, s: Bt.REVIVE})) + '</dd></dl>'
		+ '<p class="small">' + esc(tr('Makers, tiers and the black market come later; every mercenary starts in Standard gear.')) + '</p>'
		+ (c.P && !c.locked ? '<h2 class="org-h">' + esc(tr('When')) + '</h2><div class="cr-diff" id="fpWhen">' + [['now', tr('The contract\'s hour ({h} local)', {h: hhmm(c.hour)})], ['6', tr('Dawn')], ['12', tr('Midday')], ['18.5', tr('Dusk')], ['0', tr('Midnight')]]
			.map(([v, l], i) => '<label><input type="radio" name="fpWhen" value="' + v + '"' + (i ? '' : ' checked') + '> <b>' + esc(l) + '</b></label>').join('') + '</div><p class="small">' + esc(tr('The weather is the place\'s that day, whatever the hour.')) + '</p>' : ''),
		[[tr('Deploy'), () => { const r = [...document.querySelectorAll('input[name=fpWhen]')].find(x => x.checked); if (r && r.value != 'now') { c.battleDay = Sk.when(c.P, c.day, +r.value) } else c.battleDay = c.day; queue(c) }, true, 'fpDeploy'], [tr('Back'), contracts, false, 'fpBack']]);
	$('fpDeploy').focus();
}
/* ---------- the queue: against bots, the battle filled at once ---------- */
function queue(c) {
	const emp = F.byId(c.side), foe = F.byId(c.foe), names = rosters(c);
	card('<h1 id="ovT">' + esc(tr('Deploying')) + '</h1><p class="small">' + esc(tr('Against bots: fifteen soldiers fill the battle with you.')) + '</p>'
		+ '<div class="fp-roster"><div><b>' + esc(emp.name.replace(/^The /, '')) + '</b>' + names.A.map((n, i) => '<span' + (i == 1 ? ' class="me"' : '') + '>' + esc(n) + '</span>').join('') + '</div><div><b>' + esc(foe.name.replace(/^The /, '')) + '</b>' + names.B.map(n => '<span>' + esc(n) + '</span>').join('') + '</div></div>'
		+ '<p class="fp-count" id="fpCount">3</p>', [[tr('Back'), () => { clearInterval(tk); contracts() }, false, 'fpBack']]);
	let n = 3; const tk = setInterval(() => { n--; const el = $('fpCount'); if (el) el.textContent = String(n); if (n <= 0) { clearInterval(tk); battle(c, names) } }, Q.has('fast') ? 60 : 800);
}
const NAMES = ['Vesk', 'Halloran', 'Ruuth', 'Ostrander', 'Kaile', 'Merrow', 'Dunmore', 'Tasker', 'Ilith', 'Saarvo', 'Quenn', 'Brask', 'Tollis', 'Yvane', 'Corrow', 'Hesk', 'Amsel', 'Orrin', 'Talvy', 'Bexa', 'Corvin', 'Dray', 'Essa', 'Fenwick'];
function rosters(c) { const r = (() => { let a = c.seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } })();
	const pool = NAMES.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
	const A = pool.slice(0, 8), B = pool.slice(8, 16); A[1] = game.m.name || tr('You'); return {A, B} }
/* ---------- the battle ---------- */
async function battle(c, names) {
	hideCard();
	const host = $('fpBattle'); host.hidden = false; document.body.classList.add('in-battle');
	const emp = F.byId(c.side), foe = F.byId(c.foe), se = Fl.spec(emp), sf = Fl.spec(foe);
	const m = game.m, set = m.opts;
	const res = await window.RiftFpGame.run({host, tr: (t, v) => tr(t, v), cols: {A: {field: se.field, second: se.second, visor: se.sun}, B: {field: sf.field, second: sf.second, visor: sf.sun}},
		names: {A: emp.name.replace(/^The /, ''), B: foe.name.replace(/^The /, '')}, battle: {seed: c.seed, diff: m.diff, g: c.g, names},
		sky: c.P ? {P: c.P, day: c.battleDay || c.day, W: c.W} : null, settings: set, onSettings: () => { RG.save(M.pack(m), 'merc-' + (game.slot + 1)) }, card, hideCard, debug: Q.has('debug') ? d => { window.FpBattle = d } : null});
	host.hidden = true; host.textContent = ''; document.body.classList.remove('in-battle');
	payout(c, res);
}
/* ---------- the pay slip (Part 2d, item 2) ---------- */
async function payout(c, res) {
	const m = game.m, S = res.S, me = Bt.player(S), emp = F.byId(c.side), foe = F.byId(c.foe);
	/* (Part 0, item 5) a contract takes the mercenary a game day, reaching the battle and fighting it: the galaxy's day
	   moves on with it, as a jump's time does for a pilot */
	game.gal.day += 1; m.day = Math.floor(game.gal.day);
	m.rec.battles++;
	m.rec.kills += me.pts.kills; m.rec.revives += me.pts.revives; m.rec.downed += me.pts.deaths;
	if (res.left) {
		m.rep[c.side] = Math.max(-1000, (m.rep[c.side] || 0) - 10); if (me.pts.execs) m.rep[c.foe] = Math.max(-1000, (m.rep[c.foe] || 0) - 5 * me.pts.execs);
		await persist();
		card('<h1 id="ovT">' + esc(tr('You left the battle')) + '</h1><p class="small">' + esc(tr('No pay, and the battle counts as a loss with {p}.', {p: emp.name.replace(/^The /, '')})) + '</p>'
			+ '<dl class="fp-dl"><dt>' + esc(tr('Standing')) + '</dt><dd>' + esc(emp.name.replace(/^The /, '')) + ' −10</dd></dl>', [[tr('Done'), home, true, 'fpDone']]);
		$('fpDone').focus(); return }
	const slip = Bt.paySlip(S, 'A', me.id, {base: c.base, rate: c.rate, code: c.code}, m.diff), won = slip.won;
	m.wallet[c.code] = (m.wallet[c.code] || 0) + slip.paid; m.rec.paidSU += slip.su; if (won) m.rec.wins++;
	const dRep = won ? 20 : -10; m.rep[c.side] = Math.max(-1000, Math.min(1000, (m.rep[c.side] || 0) + dRep));
	if (slip.execs) m.rep[c.foe] = Math.max(-1000, (m.rep[c.foe] || 0) - 5 * slip.execs);
	await persist();
	const L = {base: 'Base fee', result: won ? (S.how == 'time' ? 'Held to time: +50%' : 'Won: +100%') : 'Lost', perf: 'Performance: {p} points × 4 SU', share: 'Objective share: the carrier sunk'};
	const line = (k, v) => '<dt>' + esc(tr(L[k], {p: slip.pts})) + '</dt><dd>' + esc(Math.round(v).toLocaleString(I18.locale()) + ' SU') + '</dd>';
	card('<h1 id="ovT">' + esc(won ? tr('Victory') : tr('Defeat')) + '</h1><p class="small">' + esc(tr(S.how == 'sunk' ? (won ? 'Their carrier is gone.' : 'Our carrier is gone.') : 'Time: decided on the carriers\' hulls.')) + ' ' + esc(tr('{m} min · {r} of 16 on points', {m: Math.round(S.over / 60), r: slip.rank})) + '</p>'
		+ '<h2 class="org-h">' + esc(tr('Pay slip')) + '</h2><dl class="fp-dl" id="fpSlip">' + slip.lines.map(([k, v]) => line(k, v)).join('')
		+ '<dt>' + esc(tr('Difficulty: {d}', {d: diffLabel(m.diff)})) + '</dt><dd>× ' + slip.k + '</dd>'
		+ '<dt><b>' + esc(tr('Paid')) + '</b></dt><dd><b>' + esc(money(c.code, slip.paid)) + '</b> (' + slip.su.toLocaleString(I18.locale()) + ' SU)</dd></dl>'
		+ '<dl class="fp-dl"><dt>' + esc(tr('Kills · assists · revives')) + '</dt><dd>' + me.pts.kills + ' · ' + me.pts.assists + ' · ' + me.pts.revives + '</dd>'
		+ '<dt>' + esc(tr('Standing')) + '</dt><dd>' + esc(emp.name.replace(/^The /, '') + ' ' + (dRep > 0 ? '+' : '−') + Math.abs(dRep) + (slip.execs ? ' · ' + foe.name.replace(/^The /, '') + ' −' + 5 * slip.execs + ' (' + tr('executions') + ')' : '')) + '</dd></dl>',
		[[tr('Done'), home, true, 'fpDone'], [tr('Another contract'), contracts, false, 'fpAgain']]);
	$('fpDone').focus();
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
	if (Q.has('debug')) window.FpDebug = {game, GAL, persist, M, Sv, offers, contracts, battle, payout};   /* (the tests' hooks) */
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
