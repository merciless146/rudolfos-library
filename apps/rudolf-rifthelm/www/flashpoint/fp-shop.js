/* ===== Rifthelm: Flashpoint: the market's screens (docs/plan-flashpoint.md Part 2c, items 2 and 7; Part 2d, item 6) =====
   Over fp-market.js's rules, three tabs at the port the mercenary is at (and the way to another, a day away):
   - Gear: the fitting worn brought back up to 5, 10 or 20 clones' worth at once; or an item, its tier, and its makers,
     each with its own strengths, its price here, the copies in stock, and one, ten or fifty to buy; a maker whose
     standing isn't there yet says what it asks for.
   - Exchange: one coin for another, at the port's spread or the black market's cut.
   - Black market: Contraband other mercenaries of this galaxy have listed, one's own listings, and one's own Contraband to
     list, with the fee.
   make(env) -> {open(contract, back), news(), settle()}; env: {game, tr, esc, card, money, persist, M, refText}.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const Mk = root.RiftFpMarket, Gr = root.RiftFpGear, F = root.RiftFactions, Fl = root.RiftFlags, I18 = root.RiftI18n;
const CATS = [['frame', 'Frames'], ['weapon', 'Weapons'], ['core', 'Core'], ['internal', 'Internal'], ['utility', 'Utility'], ['optic', 'Sights']];
/* a variant's strengths as a buyer reads them: [its name, whether less of it is better] */
const STAT = {hp: ['armour'], sh: ['shield'], speed: ['speed'], power: ['power'], mass: ['weight', 1], draw: ['power drawn', 1], jump: ['jump height'], respawn: ['clone\'s wait', 1], reserve: ['reserve'], rate: ['shield recharge'], cloak: ['cloak time'],
	ads: ['aimed steadiness'], ammo: ['rounds carried'], heal: ['mending'], scan: ['range'], nades: ['grenade count'], repair: ['repair rate'], hive: ['refill rate'], inj: ['doses'], dmg: ['damage'], mag: ['magazine'], reload: ['reload speed'], spread: ['shot spread', 1], cool: ['cooling'], raise: ['quickness to the eye']};
function make(env) {
	const {game, tr, esc, card, money, persist, M, refText} = env, $ = id => document.getElementById(id);
	const ui = {tab: 'gear', cat: 'weapon', id: 'carbine', tier: 'adv', from: null, to: null, amount: ''};
	const day = () => Math.floor(game.gal.day), ctx = () => ({events: game.gal.world.warEvents}), L = () => game.gal.world.listings;
	const nm = id => F.byId(id).name.replace(/^The /, ''), majors = F.majors().map(m => m.currency.code);
	/* (0.22.0) the coins the exchange deals in: the powers', then the independent colonies' scrips the galaxy knows and any held */
	const scripNames = () => root.RiftFpColony ? root.RiftFpColony.scrips(game.gal.world.colonies) : {};
	const coins = () => { const sn = scripNames(), held = Object.keys((game.m && game.m.wallet) || {}).filter(c => Mk.isScrip(c) && !sn[c]); return majors.concat(Object.keys(sn), held) };
	const coinName = c => { const o = F.majors().find(x => x.currency.code == c); return o ? o.currency.name : tr('{c} scrip', {c: scripNames()[c] || c}) };
	const flag = (id, n) => Fl && F.byId(id).kind == 'major' ? Fl.img(F.byId(id), n || 16) : '';
	const price = (code, n) => code == 'SU' ? Math.round(n).toLocaleString(I18.locale()) + ' SU' : money(code, n);
	/* the port in a line; and in the list of places to go */
	const where = p => { const s = Mk.station(p); return s.k == 'free' ? s.name : s.name + ', ' + s.power };
	const about = s => s.k == 'free' ? tr('A free port: prices in SU, 25% over the list, paid in the coin you hold most of at an 8% cut.') : s.k == 'front' ? tr('A port behind the front, held by the {p}: prices in {c}, 40% over the list.', {p: s.power, c: s.code}) : tr('The capital of the {p}: prices in {c}. Its own makers sell at the list, its allies\' 10% over, others\' 25% over.', {p: s.power, c: s.code});
	const why = r => r.why == 'money' ? tr('Not enough money: {a} needed, {b} held.', {a: price(r.code, r.need), b: price(r.code, r.have)}) : tr({sold: 'That isn\'t sold here.', standing: 'Your standing with its maker isn\'t enough.', full: 'You can\'t keep more copies of that.', enemy: 'This port refuses an enemy\'s coin. The black market takes it.', amount: 'Choose two currencies and an amount.',
		gone: 'That listing is gone.', price: 'Name a price, in whole coins.', many: 'You have ten listings already.', item: 'You have none left to list.'}[r.why] || 'That isn\'t sold here.');
	/* (the black market's returns, told on the mercenary's own screen) */
	const told = [];
	function settle() {
		for (const x of Mk.settle(game.m, L(), day())) { const r = Gr.parseKey(x.listing.key), name = r ? refText(r) : '';
			told.push(x.sold ? tr('Sold on the black market: {i}, for {a}.', {i: name, a: money(x.listing.code, x.listing.price)}) : tr('Unsold after 30 days, and back in your stock: {i}.', {i: name})) }
		/* (Stage D, Part D9) what was held aside from a trade cut off, too long ago */
		for (const x of root.RiftFpTrade.expire(game.m, day())) told.push(tr('Your trade with {n} was never finished: what you gave is yours again.', {n: x.name || tr('Mercenary')}));
		game.gal.world.listings = Mk.tidy(L(), game.gal.mercs.filter(Boolean).map(x => x.id), day());
	}
	const news = () => told.splice(0).map(t => '<p class="fp-news">' + esc(t) + '</p>').join('');

	function open(contract, back) {
		const m = game.m, S = {say: '', bad: false};
		const st = () => Mk.station(m.port);
		const own = Object.keys(m.wallet).filter(c => m.wallet[c] > 0.5 && coins().includes(c));
		if (!own.includes(ui.from)) ui.from = own[0] || coins()[0];
		if (!ui.to || ui.to == ui.from) ui.to = st().code != 'SU' && st().code != ui.from ? st().code : coins().find(c => c != ui.from);
		const say = (t, bad) => { S.say = t; S.bad = !!bad };
		/* ---- gear ---- */
		function gear(s, rate) {
			const f = M.fitting(m), n = Gr.clones(f, m.stock), fname = f.name || tr('Fitting {n}', {n: m.fit + 1});
			let top = '<h2 class="org-h">' + esc(tr('The fitting worn: {f}', {f: fname})) + '</h2>';
			if (n == Infinity) top += '<p class="small">' + esc(tr('Standard gear: never runs out')) + '</p>';
			else {
				const all = [5, 10, 20].map(k => [k, Mk.needs(m, f, k, s, rate)]), cant = all[all.length - 1][1].cant;
				top += '<p class="small" id="fpWorth">' + esc(tr('{n} clones\' worth, then Standard', {n})) + '</p><div class="fp-tabs" id="fpRestock">' + all.map(([k, w]) => '<button data-restock="' + k + '"' + (w.items.length ? '' : ' disabled') + '>' + esc(tr('Up to {n} clones', {n: k})) + (w.items.length ? ' · <b>' + esc(price(w.code, w.total)) + '</b>' : ' ✓') + '</button>').join('') + '</div>'
					+ (cant.length ? '<p class="small">' + esc(tr('Not to be had here: {l}', {l: cant.map(refText).join(', ')})) + '</p>' : '');
			}
			const ids = Object.keys(ui.cat == 'frame' ? Gr.FRAMES : Gr.MODS).filter(id => ui.cat == 'frame' || (Gr.MODS[id].cat == ui.cat && Gr.sold(id))); if (!ids.includes(ui.id)) ui.id = ids[0];
			const it = Gr.byId(ui.id), rows = Mk.shelf(m, ui.id, ui.tier, s, rate);
			const vary = r => Object.entries(Gr.variant(r.maker, r.id)).map(([k, v]) => { const [l, less] = STAT[k], d = Math.round((v - 1) * 1000) / 10 * (less ? -1 : 1); return d ? '<i class="' + (v > 1 ? 'up' : 'dn') + '">' + esc(tr(l)) + ' ' + (d > 0 ? '+' : '−') + Math.abs(d).toLocaleString(I18.locale()) + '%</i>' : '' }).filter(Boolean).join(' ');
			const buys = x => [1, 10, 50].map(k => { const q = Mk.quote(x.r, k, s, rate); return '<button data-buy="' + k + '" data-mk="' + esc(x.mk.id) + '" aria-label="' + esc(tr('Buy {n}: {a}', {n: k, a: price(q.code, q.total)})) + '"><span>× ' + k + (q.off ? ' (−' + Math.round(q.off * 100) + '%)' : '') + '</span><b>' + esc(price(q.code, q.total)) + '</b></button>' }).join('');
			return top + '<h2 class="org-h">' + esc(tr('For sale')) + '</h2><div class="fp-tabs" id="fpCats">' + CATS.map(([k, l]) => '<button data-cat="' + k + '" class="' + (ui.cat == k ? 'on' : '') + '">' + esc(tr(l)) + '</button>').join('') + '</div>'
				+ '<div class="fp-tabs" id="fpItems">' + ids.map(id => '<button data-item="' + id + '" class="' + (ui.id == id ? 'on' : '') + '">' + esc(tr(Gr.byId(id).name)) + '</button>').join('') + '</div>'
				+ '<div class="fp-tabs" id="fpTiers">' + ['adv', 'pro'].map(t => '<button data-tier="' + t + '" class="' + (ui.tier == t ? 'on' : '') + '">' + esc(tr(Gr.TIERS[t].name)) + '</button>').join('') + '</div>'
				+ '<p class="small">' + esc(tr(it.text)) + ' · ' + esc(tr('each maker\'s strengths against the tier\'s usual')) + '</p>'
				+ '<div class="fp-shelf" id="fpShelf">' + rows.map(x => '<div class="fp-ware' + (x.open ? '' : ' shut') + '" data-ware="' + esc(x.mk.id) + '"><div class="fp-who"><b>' + flag(x.mk.power) + esc(x.mk.name) + '</b><span>' + (x.mk.kind == 'corp' ? esc(tr('of the {p}', {p: nm(x.mk.power)})) + ' · ' : '') + esc(tr('{n} in stock', {n: x.have})) + '</span></div><div class="fp-var">' + vary(x.r) + '</div>'
					+ (x.open ? '<div class="fp-buy">' + buys(x) + '</div>' : '<div class="fp-shutwhy">' + esc(price(x.q.code, x.q.each)) + ' · ' + esc(tr(ui.tier == 'pro' ? 'Opens at Allied with the {p} (500; yours {n})' : 'Opens at Friendly with the {p} (100; yours {n})', {p: nm(x.mk.power), n: Math.round(m.rep[x.mk.power] || 0)})) + '</div>') + '</div>').join('') + '</div>'
				+ (s.holder ? '<p class="small">' + esc(tr('Makers of powers at war with this port\'s don\'t sell here.')) + '</p>' : '');
		}
		/* ---- the exchange ---- */
		const opt = (c, on) => '<option value="' + c + '"' + (c == on ? ' selected' : '') + '>' + esc(c + ' · ' + coinName(c)) + '</option>';
		const held = () => Object.keys(m.wallet).filter(c => m.wallet[c] > 0.5 && coins().includes(c));
		function exch(s) {
			return '<p class="small">' + esc(s.holder ? tr('This port changes its own coin at 1.5%, an ally\'s at 3%, others\' at 5%, and refuses an enemy\'s.') : tr('A free port changes any coin for any other at 8%.')) + ' ' + esc(tr('The black market takes any coin, at 15%.')) + ' ' + esc(tr('A colony\'s scrip is changed at 8% anywhere.')) + '</p>'
				+ '<div class="fp-ex"><label>' + esc(tr('Amount')) + ' <input id="fpExN" type="number" min="1" step="1" inputmode="numeric" value="' + esc(ui.amount) + '"></label><label>' + esc(tr('From')) + ' <select id="fpExFrom">' + (held().length ? held() : [ui.from]).map(c => opt(c, ui.from)).join('') + '</select></label><label>' + esc(tr('To')) + ' <select id="fpExTo">' + coins().filter(c => c != ui.from).map(c => opt(c, ui.to)).join('') + '</select></label></div>'
				+ '<div class="fp-tabs" id="fpExGo"><button data-exall="1">' + esc(tr('All of it')) + '</button><button data-ex="port" id="fpExPort"></button><button data-ex="black" id="fpExBlack"></button></div>';
		}
		function exLabels() {
			const s = st(), a = +ui.amount || 0;
			for (const [id, black] of [['fpExPort', false], ['fpExBlack', true]]) { const b = $(id); if (!b) return; const r = Mk.change(a || 1, ui.from, ui.to, s, day(), ctx(), black), lbl = black ? tr('On the black market') : tr('At this port');
				b.disabled = !r.ok || !(a > 0) || a > (m.wallet[ui.from] || 0); b.textContent = lbl + ': ' + (!r.ok ? tr('refused') : a > 0 ? money(ui.to, r.amount) : '—'); b.title = r.ok ? '' : why(r) }
		}
		/* ---- the black market ---- */
		function black() {
			const list = Mk.forSale(L(), day()), others = list.filter(x => x.by != m.id), my = Mk.mine(m, L()), cb = Object.entries(m.stock).filter(([k]) => /\|cb\|/.test(k)), code = F.byId(m.origin).currency.code;
			const left = x => tr('{n} days left', {n: Math.max(1, Math.ceil(x.until - day()))}), ware = x => '<b>' + esc(refText(Gr.parseKey(x.key))) + '</b>';
			return '<p class="small">' + esc(tr('Contraband, the top tier, is never sold on the market. The mercenaries of one galaxy on this computer can trade it with each other here. It is won now and then in battles with other people, and can be traded with them in a room (Play together).')) + '</p>'
				+ '<h2 class="org-h">' + esc(tr('For sale')) + '</h2><div class="fp-shelf" id="fpBlack">' + (others.map(x => '<div class="fp-ware"><div class="fp-who">' + ware(x) + '<span>' + esc(tr('Listed by {n}', {n: x.name || tr('Mercenary')})) + ' · ' + esc(left(x)) + '</span></div><div class="fp-buy"><button data-take="' + esc(x.id) + '"' + ((m.wallet[x.code] || 0) >= x.price ? '' : ' disabled title="' + esc(why({why: 'money', code: x.code, need: x.price, have: m.wallet[x.code] || 0})) + '"') + '><span>' + esc(tr('Buy')) + '</span><b>' + esc(money(x.code, x.price)) + '</b></button></div></div>').join('') || '<p class="small">' + esc(tr('Nobody is selling anything.')) + '</p>') + '</div>'
				+ '<h2 class="org-h">' + esc(tr('Your listings')) + '</h2><div class="fp-shelf" id="fpMine">' + (my.map(x => '<div class="fp-ware"><div class="fp-who">' + ware(x) + '<span>' + esc(money(x.code, x.price)) + ' · ' + esc(left(x)) + '</span></div></div>').join('') || '<p class="small">' + esc(tr('None.')) + '</p>') + '</div>'
				+ '<h2 class="org-h">' + esc(tr('Your Contraband')) + '</h2>' + (cb.length ? '<div class="fp-ex" id="fpSell"><label>' + esc(tr('Item')) + ' <select id="fpSellKey">' + cb.map(([k, n]) => '<option value="' + esc(k) + '">' + esc(refText(Gr.parseKey(k)) + ' × ' + n) + '</option>').join('') + '</select></label><label>' + esc(tr('Asking price')) + ' <input id="fpSellN" type="number" min="1" step="1" inputmode="numeric"></label><label>' + esc(tr('Currency')) + ' <select id="fpSellCode">' + majors.map(c => opt(c, code)).join('') + '</select></label></div>'
					+ '<p class="small" id="fpFee"></p><div class="fp-tabs"><button data-list="1" id="fpList">' + esc(tr('List it')) + '</button></div>' : '<p class="small">' + esc(tr('You have none.')) + '</p>')
				+ '<p class="small">' + esc(tr('Listing costs 2% of the asking price, kept whatever happens. After 30 days unsold, the item comes back to you.')) + '</p>';
		}
		const feeLine = () => { const n = Math.round(+($('fpSellN') || {}).value || 0); if ($('fpFee')) $('fpFee').textContent = tr('Fee: {a}', {a: n >= 1 ? money($('fpSellCode').value, Mk.fee(n)) : '—'}) };
		/* ---- the screen ---- */
		function draw(focus) {
			const s = st(), rate = Mk.rateOf(s.code, day(), ctx()), from = $('ovBody').closest('.card'), y = from ? from.scrollTop : 0, was = focus && $('ovBody').querySelector(focus), top = was && was.getBoundingClientRect().top;
			/* (0.23.0, the owner, 2026-12-20) going elsewhere is its own screen now: Travel (flashpoint.js travel) */
			const go = contract || !env.travel ? '' : '<div class="fp-go"><button data-travel="1" id="fpToTravel">' + esc(tr('Travel')) + '</button></div>';
			card('<h1 id="ovT">' + esc(tr('Market')) + '</h1><p id="fpAt"><b>' + (s.holder ? flag(s.holder) : '') + esc(where(m.port)) + '</b><br><span class="small">' + esc(about(s)) + '</span></p>' + go
				+ '<dl class="fp-dl"><dt>' + esc(tr('Money')) + '</dt><dd id="fpPurse">' + esc(Object.entries(m.wallet).filter(([, n]) => n > 0.5).map(([c, n]) => money(c, n)).join(', ') || '0') + '</dd></dl>'
				+ '<div class="fp-tabs" id="fpTab">' + [['gear', 'Gear'], ['exch', 'Exchange'], ['black', 'Black market']].map(([k, l]) => '<button data-tab="' + k + '" class="' + (ui.tab == k ? 'on' : '') + '">' + esc(tr(l)) + '</button>').join('') + '</div>'
				+ '<p id="fpMsg" role="status" class="small' + (S.bad ? ' bad' : ' good') + '">' + esc(S.say) + '</p>'
				+ (ui.tab == 'gear' ? gear(s, rate) : ui.tab == 'exch' ? exch(s) : black()),
				[[tr('Back'), () => { $('ovBody').onclick = $('ovBody').oninput = null; back() }, true, 'fpBack']]);
			if (ui.tab == 'exch') exLabels(); if (ui.tab == 'black') feeLine();
			const el = focus && $('ovBody').querySelector(focus);
			/* (what was pressed stays under the pointer, whatever appeared above it) */
			if (from && focus) { from.scrollTop = y; if (el && top != null) from.scrollTop += el.getBoundingClientRect().top - top }
			(el && !el.disabled ? el : $('ovBody').querySelector('#fpTab .on')).focus({preventScroll: true});
			wire(s);
		}
		function wire(s) {
			const B = $('ovBody');
			B.oninput = e => {
				const t = e.target;
				if (t.id == 'fpExN') { ui.amount = t.value; exLabels() } else if (t.id == 'fpExTo') { ui.to = t.value; exLabels() }
				else if (t.id == 'fpExFrom') { ui.from = t.value; if (ui.to == ui.from) ui.to = coins().find(c => c != ui.from); draw('#fpExFrom') }
				else if (t.id == 'fpSellN' || t.id == 'fpSellCode') feeLine();
			};
			B.onclick = async e => {
				const b = e.target.closest('button'); if (!b || b.disabled || S.busy) return; const d = b.dataset;
				const done = async (r, t, focus) => { if (r.ok) { say(t(r)); S.busy = true; try { await persist() } finally { S.busy = false } } else say(why(r), true); draw(focus) };
				if (d.tab) { ui.tab = d.tab; say(''); draw('#fpTab [data-tab="' + d.tab + '"]') }
				else if (d.cat) { ui.cat = d.cat; say(''); draw('#fpCats .on') }
				else if (d.item) { ui.id = d.item; say(''); draw('#fpItems .on') }
				else if (d.tier) { ui.tier = d.tier; say(''); draw('#fpTiers .on') }
				else if (d.restock) await done(Mk.restock(m, M.fitting(m), +d.restock, s, day(), ctx()), r => tr('Restocked: {n} items for {a}.', {n: r.n, a: price(r.code, r.paid)}), '#fpRestock [data-restock="' + d.restock + '"]');
				else if (d.buy) { const r0 = Gr.ref(ui.id, ui.tier, d.mk); await done(Mk.buy(m, r0, +d.buy, s, day(), ctx()), r => tr('Bought {n} × {i} for {a}.', {n: r.n, i: refText(r0), a: price(r.code, r.paid)}), '[data-ware="' + d.mk + '"] [data-buy="' + d.buy + '"]') }
				else if (d.exall) { ui.amount = String(Math.floor(m.wallet[ui.from] || 0)); draw('#fpExPort') }
				else if (d.ex) { const a = Math.floor(+ui.amount || 0), from = ui.from, to = ui.to; await done(Mk.exchange(m, a, from, to, s, day(), ctx(), d.ex == 'black'), r => { ui.amount = ''; return tr('Changed {a} into {b}.', {a: money(from, a), b: money(to, r.amount)}) }, '#fpExN') }
				/* (the black market is the galaxy's: what another window did is taken in before anything is bought) */
				else if (d.take) { S.busy = true; try { await persist() } finally { S.busy = false } await done(Mk.take(m, L(), d.take, day()), r => tr('Bought {n} × {i} for {a}.', {n: 1, i: refText(Gr.parseKey(r.listing.key)), a: money(r.listing.code, r.listing.price)}), '#fpTab .on') }
				else if (d.list) { const k = $('fpSellKey').value, n = +$('fpSellN').value || 0, c = $('fpSellCode').value; await done(Mk.list(m, L(), k, n, c, day()), r => tr('Listed: {i}, for {a}. Fee paid: {f}.', {i: refText(Gr.parseKey(k)), a: money(c, r.listing.price), f: money(c, r.fee)}), '#fpTab .on') }
				else if (d.travel) { env.travel(() => open(contract, back)); return }
			};
		}
		draw();
	}
	/* (0.23.0) going to a port (no fare: the mercenary rides with the transports); the black market's returns settled there, and
	   saved. (The owner, 2026-12-26: "make the same time adjustments for travel within Flashpoint as well so that it's on a scale of
	   hours, not days") the way takes two hours of the galaxy's clock, as a pilot's jump does (travel.js CLOCK), where it took a day;
	   the arrival is told with the day and the time */
	async function go(p) { const m = game.m, T0 = root.RiftTravel; m.port = p; game.gal.day += T0 && T0.CLOCK ? T0.CLOCK.jumpHours / 24 : 2 / 24; m.day = day(); settle(); await persist(); const c = T0 && T0.clock ? T0.clock(game.gal.day) : null; return tr('Arrived at {p}. Day {d}.', {p: where(p), d: c ? c.day + ' · ' + c.time : day()}) }
	return {open, settle, news, tell: t => told.push(t), where: p => where(p || game.m.port), go, ui};
}
const RiftFpShop = {make, STAT, CATS};
root.RiftFpShop = RiftFpShop;
if (typeof module != 'undefined') module.exports = RiftFpShop;
})(typeof window != 'undefined' ? window : globalThis);
