/* ===== Rifthelm: Flashpoint: a battle over a network (docs/plan-flashpoint-stage-d.md Part D3; 0.37.0) =====
   One game, the host's, decides the battle (fp-battle.js); everyone else's is a guest's, which sends its controls and shows what
   the host's says. The room itself (the relay, codes, who is in it) is net.js's; this is what is said in it.
   - The host (host()): its own battle S, stepped with everyone's controls. Each guest's come in twos, 15 times a second, numbered;
     one a step is taken, in order. None come: the last go on for a moment, then the soldier stands still. 15 times a second it
     tells each side what that side may know, as changes from what it told it last (the connection keeps the order and loses
     nothing; whoever comes later is given the whole first): everyone's place, look, weapon and state; and of one's own side also
     health, ammunition and gear. An enemy cloaked is not told of till a soldier of the side is near enough to see them (6 m).
   - The guest (guest()): a copy of the battle for the page to draw and the HUD to read, as if it were the battle. The others are
     shown DELAY s in the past, between two tellings, so they move evenly. The guest's own soldier moves at once, by the same code
     (stepPlayer) on a copy that can hurt nobody (S.ghost), and each step is kept: when the host's account of a step differs, the
     soldier is put where the host says and the steps since are taken again; the jump is let out over a tenth of a second (off).
   - Aiming: a guest's controls say what time its view was showing (see), and the host looks at where the others stood then,
     fp-battle.js's BACK at most (asSeen).
   - Nothing from the other end is trusted: controls() makes a guest's controls into numbers within reason, claim() its gear into
     fittings the game knows (never a suit's numbers), and a guest's copy takes only plain values, names without markup.
   Pure (no page, no clock of its own: now is given), so node plays whole matches over a pretended network
   (tests/flashpoint_net_t.js). Times in seconds. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const B = isNode ? require('./fp-battle.js') : root.RiftFpBattle, G = isNode ? require('./fp-gear.js') : root.RiftFpGear, Dr = isNode ? require('./fp-dread.js') : root.RiftFpDread, Bw = isNode ? require('./fp-bulwark.js') : root.RiftFpBulwark;
const DT = B.DT, K = {every: 2 /* steps between tellings: 15 a second */, own: 3 /* tellings between a person's own account */, DELAY: 0.1, queue: 10 /* steps kept waiting at most */, lead: 2 /* ...and before the first is taken */, hold: 8 /* steps the last controls go on with none heard */, reach: 6 /* m: a cloak seen through */, off: 12, hist: 90};
const fin = x => typeof x == 'number' && isFinite(x), num = (x, lo, hi, d) => fin(x) ? Math.max(lo, Math.min(hi, x)) : d, r = (x, n) => Math.round(x * n) / n;
const obj = o => !!o && typeof o == 'object' && !Array.isArray(o), BAD = new Set(['__proto__', 'constructor', 'prototype']);
const text = (s, n) => typeof s == 'string' ? s.replace(/[<>"`\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '';

/* ---------- changes: d such that patch(a, d) is b. Plain values as they are; an object's changed keys; '=' a value anew, '-' keys gone ---------- */
const plain = v => v === null || typeof v != 'object';
function diff(a, b) {
	if (a === b) return undefined;
	if (plain(b)) return b;
	if (plain(a) || Array.isArray(a) != Array.isArray(b) || (Array.isArray(b) && a.length != b.length)) return {'=': b};
	let d; for (const k in b) { const q = b[k] === undefined ? undefined : k in a ? diff(a[k], b[k]) : plain(b[k]) ? b[k] : {'=': b[k]}; if (q !== undefined) (d || (d = {}))[k] = q }
	if (!Array.isArray(b)) { const gone = []; for (const k in a) if (b[k] === undefined && a[k] !== undefined) gone.push(k); if (gone.length) (d || (d = {}))['-'] = gone }
	return d }
/* (from another computer: keys that would reach an object's prototype are not taken, nor text with markup) */
function tidy(v, deep) { if (typeof v == 'string') return text(v, 200); if (plain(v)) return v; if ((deep || 0) > 12) return null; if (Array.isArray(v)) return v.slice(0, 2000).map(x => tidy(x, (deep || 0) + 1)); const o = {}; for (const k in v) if (!BAD.has(k)) o[k] = tidy(v[k], (deep || 0) + 1); return o }
function patch(a, d) {
	if (plain(d) || Array.isArray(d)) return tidy(d);
	if ('=' in d) return tidy(d['=']);
	const o = Array.isArray(a) ? a.slice() : obj(a) ? Object.assign({}, a) : {};
	if (Array.isArray(d['-'])) for (const k of d['-']) delete o[k];
	for (const k in d) if (k != '-' && !BAD.has(k)) { if (Array.isArray(o) && !(+k >= 0 && +k < o.length)) continue; o[k] = patch(o[k], d[k]) }
	return o }

/* ---------- a guest's controls, there and back ---------- */
const BITS = ['fire', 'ads', 'sprint', 'crouch', 'jump', 'reload', 'swap', 'mode', 'nade', 'bash', 'use', 'giveUp', 'lamp'], PRESS = ['jump', 'reload', 'swap', 'mode', 'nade', 'bash'], MOUNT = ['small', 'medium', 'large'], SPAWN = ['relay', 'pod'], CALLS = ['strike', 'drop', 'strafe'], ORDERS = ['buy', 'mend', 'ready', 'place', 'plant'];
function pack(c) { let b = 0; BITS.forEach((k, i) => { if (c[k]) b |= 1 << i }); const o = [r(c.yaw || 0, 1e4), r(c.pitch || 0, 1e4), r(c.mx || 0, 100), r(c.mz || 0, 100), b, c.shotYaw == null ? null : r(c.shotYaw, 1e4), c.shotPitch == null ? null : r(c.shotPitch, 1e4), c.see == null ? null : r(c.see, 1e3)], x = {};
	if (c.pick) x.p = c.pick; if (c.spawn) x.s = c.spawn; if (c.fit != null) x.f = c.fit; if (c.call) x.c = c.call; if (c.orders && c.orders.length) x.o = c.orders; if (Object.keys(x).length) o.push(x); return o }
/* what another computer sent, as controls: numbers within reason, words it knows, nothing else; null: not controls */
function controls(a) {
	if (!Array.isArray(a) || a.length < 5 || a.length > 9 || !fin(a[0])) return null;
	const c = {yaw: Math.atan2(Math.sin(a[0]), Math.cos(a[0])), pitch: num(a[1], -1.4, 1.4, 0), mx: num(a[2], -1, 1, 0), mz: num(a[3], -1, 1, 0)}, b = Number.isInteger(a[4]) ? a[4] : 0; BITS.forEach((k, i) => { c[k] = !!(b & 1 << i) });
	if (fin(a[5]) && fin(a[6])) { c.shotYaw = Math.atan2(Math.sin(a[5]), Math.cos(a[5])); c.shotPitch = num(a[6], -1.5, 1.5, 0) } if (fin(a[7])) c.see = a[7];
	const x = a[8]; if (obj(x)) { if (MOUNT.includes(x.p)) c.pick = x.p; if (SPAWN.includes(x.s)) c.spawn = x.s; if (Number.isInteger(x.f) && x.f >= 0 && x.f < 40) c.fit = x.f;
		if (obj(x.c) && CALLS.includes(x.c.kind) && fin(x.c.x) && fin(x.c.z)) c.call = {kind: x.c.kind, x: x.c.x, z: x.c.z, yaw: fin(x.c.yaw) ? x.c.yaw : undefined};
		if (Array.isArray(x.o)) c.orders = x.o.slice(0, 4).filter(o => obj(o) && ORDERS.includes(o.k)).map(o => ({k: o.k, slot: typeof o.slot == 'string' ? o.slot.slice(0, 24) : undefined, id: typeof o.id == 'string' ? o.id.slice(0, 24) : undefined})) }
	return c }

/* ---------- who a guest says they are ---------- */
/* {name, build, fit, fits: [fittings], stock}: from merc.js's mercenary m */
const claimOf = (m, build) => ({name: m.name, build, fit: m.fit, fits: m.fits, stock: m.stock});
const PEOPLES = /^[a-z]{2,16}$/;
/* the most a tier may be: anything above is worn as that tier (cap 'adv': quick match's), its maker kept */
function capped(f, cap) { if (!cap) return f; const T = G.TIER_IDS, top = T.indexOf(cap), q = JSON.parse(JSON.stringify(f)); for (const [, x] of G.refs(q)) if (x && T.indexOf(x.tier) > top) x.tier = cap; return G.clean(q) || G.stockFit('medium-assault') }
/* (0.39.0) what of a fitting the battle uses up: an item worn as a lesser one (capped) is not */
function spare(f, cap) { if (!cap) return f; const T = G.TIER_IDS, top = T.indexOf(cap), q = JSON.parse(JSON.stringify(f)); for (const [, x] of G.refs(q)) if (x && T.indexOf(x.tier) > top) x.tier = 'std'; return q }
/* the seat a claim makes (fp-battle.js opts.seats, join), its suits worked out here from fittings the game knows. The stock is the
   guest's word (saves are kept on players' own computers: the plan's honest limit, Part D7) */
function claim(raw, o) {
	raw = obj(raw) ? raw : {}; o = o || {}; const fits = (Array.isArray(raw.fits) ? raw.fits : []).slice(0, 12).map(f => { try { return G.clean(f) } catch (e) { return null } }).map(f => f && G.derive(f).ok !== false ? f : null), stock = {};
	if (obj(raw.stock)) for (const k of Object.keys(raw.stock).slice(0, 400)) { const n = raw.stock[k]; if (!BAD.has(k) && Number.isInteger(n) && n > 0 && G.parseKey(k)) stock[k] = Math.min(n, 9999) }
	const std = G.stockFit('medium-assault'); let fit = Number.isInteger(raw.fit) && fits[raw.fit] ? raw.fit : fits.findIndex(Boolean); if (fit < 0) { fits.length = 0; fits.push(std); fit = 0 }
	const suitOf = (i, st) => G.derive(capped(G.effective(fits[i] || fits[fit], st), o.cap));
	const refit = (i, lost) => { if (!fits[i]) i = fit; const st = Object.assign({}, stock); for (const k in lost || {}) if (fits[k]) G.use(spare(fits[k], o.cap), st, lost[k]); return {suit: suitOf(i, st), out: G.clones(spare(fits[i], o.cap), st) < 1} };
	return {name: text(raw.name, 24).trim() || 'Mercenary', build: typeof raw.build == 'string' && PEOPLES.test(raw.build) ? raw.build : null, fit, suit: suitOf(fit, stock), suitStd: G.derive(G.effective(fits[fit], {})), fitting: capped(G.effective(fits[fit], stock), o.cap), refit} }

/* ---------- what is told of a soldier ---------- */
/* everyone's: places; values as they are; times that run down (told as when they end, so they are told once) */
const POS = [['x', 100], ['y', 100], ['z', 100], ['yaw', 500], ['pitch', 500], ['vx', 10], ['vy', 10], ['vz', 10]];
const ALL = ['side', 'i', 'name', 'bot', 'npc', 'out', 'build', 'state', 'weapon', 'crouch', 'onGround', 'lamp', 'cloaked', 'loading', 'reloadEmpty', 'reloadT', 'bashing', 'bashAt', 'firedAt', 'born', 'downAt', 'termAt', 'termBy', 'termHow', 'fireHeld', 'suit', 'grime', 'rinsed',
	'rift', 'kind', 'look', 'h', 'r', 'plates', 'shell', 'seed', 'surged', 'recalled', 'goneAt', 'map', 'loot', 'brace', 'leapAt', 'gone'];
const ENDS = ['phase', 'reload', 'respawn', 'downT', 'podT', 'stunT'], STEPS = [['raise', 10], ['charge', 20], ['spin', 10], ['vent', 5], ['dirt', 10]];
/* one's own side's as well */
const OURS = [['hp', 1], ['sh', 1], ['air', 1], ['heat', 10], ['cloakE', 2], ['reviveT', 5], ['res', 1]], SIDE = ['nades', 'inj', 'lost', 'lostBy', 'hurtAt', 'reviving', 'repairing', 'vac', 'modes', 'modeAt', 'sentryTier', 'sentryReady', 'sentryHp', 'fit', 'medic'];
/* the soldier's own player's: all a step works with, so it can be taken again */
const OWN = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'onGround', 'state', 'born', 'weapon', 'hp', 'sh', 'nades', 'inj', 'cd', 'reload', 'reloadT', 'reloadEmpty', 'racked', 'loading', 'pull', 'burst', 'runN', 'swapT', 'raise', 'sway', 'lock', 'lockK', 'lockOut', 'charge', 'spin', 'heat', 'vent', 'armed', 'hotAt', 'fireHeld', 'nadeHeld', 'bashing', 'bashAt', 'firedAt', 'modeAt',
	'phase', 'crouch', 'cloakE', 'cloaked', 'unbraced', 'respawn', 'downT', 'downs', 'downAt', 'fall', 'air', 'vac', 'reviving', 'reviveT', 'repairing', 'termAt', 'termBy', 'termHow', 'podT', 'stunT', 'hurtAt', 'suit', 'ammo', 'modes', 'mods', 'aimK'];
const TIMES = ['hotAt', 'bashAt', 'firedAt', 'modeAt'], OWNED = new Set(OWN.concat(['yaw', 'pitch', 'walk']));
const SKIP = new Set(['said', 'queue', 'roads', 'known', 'pend', 'target', 'goal', 'node', 'front', 'anchorNode', 'tear', 'seen', 'hit', 'surgeOpt', 'seekAt', 'dmg', 'dmgBy', 'near', 'claim', 'waitTill']);
/* a mode's or a list's state as plain values: numbers to the hundredth (n), a soldier by its id */
function flat(v, n, deep) { if (typeof v == 'number') return isFinite(v) ? r(v, n || 100) : v > 0 ? 1e9 : -1e9; if (typeof v == 'function' || v === undefined) return undefined; if (plain(v)) return v; if ((deep || 0) > 6) return undefined; if (v.suit && v.id) return v.id;
	if (Array.isArray(v)) return v.map(x => { const q = flat(x, n, (deep || 0) + 1); return q === undefined ? null : q }); const o = {}; for (const k in v) if (k == 'aim') o.aim = v.aim ? 1 : 0; else if (!SKIP.has(k) && !(k == 'start' && !plain(v[k]))) { const q = flat(v[k], n, (deep || 0) + 1); if (q !== undefined) o[k] = q } return o }
const TOP = ['ring', 'hull', 'score', 'over', 'winner', 'how', 'limit', 'time', 'lead', 'orbit', 'sinking', 'shots', 'stripped', 'extra', 'bw', 'dr', 'raid', 'seats', 'wave', 'guns'];
/* the same suit is the same object from telling to telling, so it is looked at once */
const copies = new WeakMap(); const still = o => { if (!o || typeof o != 'object') return o === undefined ? null : o; let c = copies.get(o); if (!c) copies.set(o, c = JSON.parse(JSON.stringify(o, (k, v) => v === Infinity ? 1e9 : v))); return c };
/* everything side `side` may know at this moment */
function view(S, side) {
	const u = {}, mine = S.units.filter(m => m.side == side && m.state == 'alive');
	for (const m of S.units) { const o = {}, own = m.side == side, hid = m.cloaked && !own && !mine.some(q => Math.hypot(q.x - m.x, q.z - m.z) < K.reach);
		for (const k of ALL) { const v = m[k]; if (v !== undefined && v !== null && v !== false) o[k] = k == 'suit' ? still(v) : typeof v == 'number' ? r(v, 100) : v }
		if (hid) o.hid = 1; else for (const [k, n] of POS) o[k] = r(m[k] || 0, n);
		for (const k of ENDS) if (m[k] > 0) o[k] = m[k] > 1e8 ? 1e9 : r(m[k] + S.t, 20);
		if (m.rift) { if (m.charge != null) o.charge = r(m.charge, 100); if (m.aim && m.aim.id) o.aim = m.aim.id } else { for (const [k, n] of STEPS) if (m[k]) o[k] = r(m[k], n); if (m.bot && m.aim) o.aim = 1; o.pts = flat(m.pts, 1) }
		if (own && !m.rift) { for (const [k, n] of OURS) if (m[k] != null) o[k] = r(m[k], n); for (const k of SIDE) if (m[k] != null && m[k] !== false) o[k] = flat(m[k]); o.ammo = flat(m.ammo, 1); o.mods = m.mods ? flat(m.mods, 1) : null; if (m.fitting && S.bw) o.fitting = flat(m.fitting) }
		u[m.id] = o }
	const s = {}; for (const k of TOP) if (S[k] !== undefined) s[k] = flat(S[k]);
	if (S.calls) { s.calls = flat(S.calls); s.calls.asks = s.calls.asks.filter(q => q.side == side); s.calls[side == 'A' ? 'B' : 'A'] = {strike: 0, drop: 0, strafe: 0, n: {strike: 0, drop: 0, strafe: 0}} }
	s.pulses = S.pulses.slice(-8).map(q => flat(q)); s.pods = S.pods.filter(q => S.t - q.t0 < q.dur + 2).map(q => flat(q));
	s.slugs = S.slugs.filter(q => !q.done).map(q => flat(q)); s.nades = S.nades.filter(q => !q.done).map(q => flat(q));
	return {u, s} }
const own = m => { const o = {}; for (const k of OWN) { const v = m[k]; o[k] = v === undefined ? null : k == 'suit' ? still(v) : typeof v == 'number' ? (isFinite(v) ? r(v, 1e4) : 1e9) : v && typeof v == 'object' ? flat(v, 1e3) : v } return o };

/* ---------- the host ---------- */
/* o: {S (its battle, made with opts.seats), side(id, side), tell(side, m), to(id, m): how things are said (net.js room())} */
function host(o) {
	const S = o.S, H = {S, people: new Map(), n: 0, bytes: 0}, last = {A: null, B: null}, told = {A: {}, B: {}}, fresh = new Set(); S.keep = true; S.seated = true;
	let evN = S.seq, seenB = new WeakSet(S.bolts), seenT = new WeakSet(S.trails), seenK = S.kills.length ? S.kills[S.kills.length - 1] : null, seenR = S.radio.length ? S.radio[S.radio.length - 1] : null;
	const after = (L, x) => L.slice(x ? L.indexOf(x) + 1 : 0);
	/* a guest and their soldier: sat already, or joining at its next clone (the caller has asked fp-battle.js for the place) */
	H.add = (id, unit) => { const p = {id, unit, q: [], n: 0, last: null, dry: 0, going: false, at: 0, low: null, looked: 0}; H.people.set(id, p); o.side(id, unit[0]); fresh.add(id); return p };
	H.drop = id => { const p = H.people.get(id); H.people.delete(id); fresh.delete(id); return p ? p.unit : null };
	H.hear = (id, m) => { const p = H.people.get(id); if (!p || !m || m.k != 'in' || !Number.isInteger(m.n) || !Array.isArray(m.s) || m.s.length > 6) return;
		m.s.forEach((a, i) => { const n = m.n + i; if (n <= (p.q.length ? p.q[p.q.length - 1].n : p.n) || n > 1e9) return; const c = controls(a); if (c) p.q.push({n, c}) });
		/* more waiting than a hiccup explains: the oldest are let go, their presses kept for the next */
		while (p.q.length > K.queue) { const x = p.q.shift(); carry(x.c, p.q[0].c); p.skipped = (p.skipped || 0) + 1 } };
	const carry = (x, y) => { for (const k of PRESS) if (x[k]) y[k] = true; for (const k of ['pick', 'call']) if (x[k] && !y[k]) y[k] = x[k]; if (x.orders) y.orders = x.orders.concat(y.orders || []).slice(0, 8) };
	const take = p => { if (!p.going && p.q.length < K.lead) { p.at = S.t; return p.last ? still_(p) : null } p.going = true;
		/* always more waiting than need be: one let go, so the guest is not steered late for good */
		p.low = Math.min(p.low == null ? 99 : p.low, p.q.length); if (++p.looked >= 60 || p.looked == null) { if (p.low > K.lead + 1 && p.q.length > 1) { const x = p.q.shift(), y = p.q[0]; carry(x.c, y.c); p.skipped = (p.skipped || 0) + 1 } p.low = null; p.looked = 0 }
		if (p.q.length) { const x = p.q.shift(); p.n = x.n; p.at = S.t; p.last = x.c; p.dry = 0; if (x.c.see != null) x.c.see = Math.min(x.c.see, S.t); return x.c }
		if (++p.dry > K.hold) p.going = false; return still_(p) };
	/* none heard: as before without the presses; then nothing but the way they face */
	const still_ = p => { const c = Object.assign({}, p.last, {pick: null, call: null, orders: null, see: null}); for (const k of PRESS) c[k] = false; if (p.dry > K.hold) { c.mx = c.mz = 0; c.fire = c.sprint = c.use = c.giveUp = false } return c };
	/* a step of the battle: mine, the host's own controls (by its soldier's id), or nothing */
	H.step = (id, mine) => { const I = {}; if (id && mine) I[id] = mine; for (const p of H.people.values()) { const u = B.byId(S, p.unit); if (!u || u.bot) { p.q.length = 0; p.going = false; p.last = null; continue } const c = take(p); if (c) I[p.unit] = c }
		B.step(S, I); if (++H.n % K.every == 0) tell() };
	function tell() {
		const ev = S.events.filter(e => e.n > evN); evN = S.seq; const bo = S.bolts.filter(b => !seenB.has(b)), tr = S.trails.filter(b => !seenT.has(b)); bo.forEach(b => seenB.add(b)); tr.forEach(b => seenT.add(b));
		const ki = after(S.kills, seenK), ra = after(S.radio, seenR); if (S.kills.length) seenK = S.kills[S.kills.length - 1]; if (S.radio.length) seenR = S.radio[S.radio.length - 1];
		const sides = new Set([...H.people.values()].map(p => p.unit[0])), turn = H.n / K.every % K.own; let whole = 1;
		for (const side of ['A', 'B']) { if (!sides.has(side)) { last[side] = null; told[side] = {}; continue }
			/* newcomers first: the whole, as it was last told, so that this telling's changes follow from it (one newcomer a telling: a
			   room that fills all at once would send more than the relay takes) */
			const v = view(S, side), was = last[side]; let base = was;
			if (!base) { base = v; told[side] = {} }
			for (const id of [...fresh]) { const p = H.people.get(id); if (p && p.unit[0] == side && whole-- > 0) { fresh.delete(id); o.to(id, {k: 'full', T: r(S.t - (was ? K.every * DT : 0), 1e3), v: base, o: told[side], you: p.unit}) } }
			const m = {k: 'st', n: H.n, T: r(S.t, 1e3)}, d = was ? diff(was, v) : undefined; if (d) m.d = d; last[side] = v;
			const E = ev.filter(e => (e.type != 'callno' || B.byId(S, e.id).side == side)).map(e => { const q = Object.assign({}, e); delete q.n; if (q.type == 'struck') { delete q.left; if (B.byId(S, q.id) && B.byId(S, q.id).side != side) q.loss = q.loss > 0 ? 1 : 0 } return flat(q) }); if (E.length) m.e = E;
			if (bo.length) m.b = bo.map(b => [b.from, r(b.x0, 10), r(b.y0, 10), r(b.z0, 10), r(b.x1, 10), r(b.y1, 10), r(b.z1, 10), r(b.t0, 1e3), r(b.dur, 1e3), b.w, b.side, b.target ? 1 : 0, r(b.k == null ? 1 : b.k, 100)]);
			if (tr.length) m.r = tr.map(q => flat(q)); if (ki.length) m.x = ki.map(q => flat(q)); const R = ra.filter(q => q.side == side); if (R.length) m.a = R.map(q => flat(q));
			/* each person's own account, every K.own tellings; at once when their life has changed */
			let i = 0; for (const p of H.people.values()) { if (p.unit[0] != side) continue; const u = B.byId(S, p.unit); if (!u || u.bot) continue; const w = told[side][p.unit]; if (i++ % K.own != turn && w && w.state == u.state && w.born == r(u.born, 1e4) && w.weapon == u.weapon && u.hp >= w.hp && u.sh >= w.sh - 1e-3) continue;
				const q = own(u), dd = w ? diff(w, q) : {'=': q}; told[side] = Object.assign({}, told[side], {[p.unit]: q}); (m.o || (m.o = {}))[p.unit] = {n: p.n, at: r(p.at, 1e3), d: dd} }
			H.bytes += JSON.stringify(m).length; o.tell(side, m) } }
	H.now = () => S.t;
	return H }

/* ---------- a guest ---------- */
/* o: {battle (fp-battle.js's options: the mode, the field, the seed, the world's), send(m), now(): this computer's clock} */
function guest(o) {
	const S = B.make(Object.assign({}, o.battle, {bots: true, seats: undefined, squad: o.battle.mode == 'bulwark' ? 1 : undefined, npc: 0})); S.ghost = true; S.seated = true; S.events = []; S.seq = 0;
	const N = {S, me: null, id: null, ready: false, off: [0, 0, 0], lag: null, n: 0, fixes: 0, taken: 0, late: 0, lead: 0}, blank = JSON.parse(JSON.stringify(S.units[0], (k, v) => k == 'aim' || k == 'way' || typeof v == 'function' ? null : v)), mt = {u: {}, s: {}};
	let tree = mt, buf = [], ownT = {}, seen = [], t = 0, acc = 0, hist = [], out = [], press = {}, prev = {}, tt = 0; const t0 = () => tt;
	S.units = []; S.radio = []; S.kills = [];
	/* what the host's clock says here and now: the least late of the tellings of the last seconds is the mark */
	const mark = m => { const at = o.now(), q = at - m.T; seen.push([at, q]); while (seen.length > 1 && at - seen[0][0] > 4) seen.shift(); N.lag = Math.min(...seen.map(x => x[1])) }, hostNow = () => o.now() - N.lag;
	N.hear = m => { if (!m) return;
		if (m.k == 'full') { if (!obj(m.v) || !obj(m.v.u) || !obj(m.v.s) || !fin(m.T) || !/^[AB][0-7]$/.test(m.you)) return; tree = tidy(m.v); buf = []; ownT = {}; if (obj(m.o)) for (const k in m.o) if (!BAD.has(k)) ownT[k] = tidy(m.o[k]); seen = []; mark(m); t = tt = m.T; N.id = m.you; N.ready = true; hist = []; out = []; N.me = null; S.playerId = m.you; write(); place(0); if (ownT[m.you]) settle({n: 0, at: m.T}, ownT[m.you]); return }
		if (m.k != 'st' || !N.ready || !fin(m.T)) return; mark(m);
		if (obj(m.o)) for (const k in m.o) { if (BAD.has(k)) continue; const q = m.o[k]; if (!obj(q) || !fin(q.at)) continue; ownT[k] = patch(ownT[k], q.d); if (k == N.id) settle(q, ownT[k]) }
		buf.push(m); if (buf.length > 120) buf.splice(0, buf.length - 120).forEach(apply) };
	/* the copy made to say what the tree says; the guest's own soldier's moving parts left to the guest */
	function write() {
		const T = S.t = t, have = new Map(S.units.map(u => [u.id, u])), L = [];
		for (const id in tree.u) { const q = tree.u[id]; if (!obj(q)) continue; let u = have.get(id); if (!u) { u = Object.assign(JSON.parse(JSON.stringify(blank)), {id, bot: true, npc: false, walk: 0, fall: 0, stepN: null}); if (q.rift) { u.ammo = {}; u.mods = null; u.charge = null } }
			const me = id == N.id, before = u.state, w = prev[id]; L.push(u);
			if (w !== q) { prev[id] = q; const set = (k, v) => { if (!(me && N.me && OWNED.has(k))) u[k] = v };
				for (const k of ALL) set(k, q[k] === undefined ? (k == 'crouch' || k == 'cloaked' || k == 'bot' || k == 'npc' || k == 'onGround' || k == 'loading' || k == 'bashing' || k == 'fireHeld' || k == 'lamp' || k == 'out' || k == 'rinsed' ? false : k == 'firedAt' || k == 'bashAt' ? -9 : null) : q[k]);
				if (!q.rift) { for (const [k] of STEPS) set(k, q[k] || 0); set('pts', Object.assign({kills: 0, assists: 0, deaths: 0, revives: 0, obj: 0, caps: 0, execs: 0}, q.pts)); for (const [k] of OURS) set(k, q[k] === undefined ? 0 : q[k]); for (const k of SIDE) set(k, q[k] === undefined ? null : q[k]); if (q.ammo) set('ammo', q.ammo); else if (!u.ammo || !u.ammo[u.weapon]) set('ammo', B.fullAmmo(u.suit)); set('mods', q.mods || null); if (q.fitting) set('fitting', q.fitting) }
				else u.charge = q.charge === undefined ? null : q.charge }
			for (const k of ENDS) if (!(me && N.me)) u[k] = q[k] === undefined ? 0 : Math.max(0, q[k] - T);
			if (!(me && N.me)) { if (u.state != before) u.fall = 0 }
			u.aim = q.aim ? (q.aim === 1 ? {x: u.x, y: u.y, z: u.z} : have.get(q.aim) || null) : null }
		S.units = L; const s = tree.s; for (const k in s) { if (k == 'bw' || k == 'dr' || k == 'raid' || k == 'orbit') { if (obj(s[k])) { if (obj(S[k])) Object.assign(S[k], s[k]); else S[k] = Object.assign({}, s[k]) } } else if (TOP.includes(k) || k == 'calls' || k == 'pulses' || k == 'pods') S[k] = s[k] }
		S.slugs = (s.slugs || []).map(q => Object.assign({}, q)); S.nades = (s.nades || []).map(q => Object.assign({}, q));
		if (S.bw && Bw) { if (!Array.isArray(S.bw.walls)) S.bw.walls = []; Bw.syncWalls(S) } if (S.dr && Dr && fin(S.dr.s)) Dr.place(S);
		const me = B.byId(S, N.id); if (me && !me.bot) { if (N.me != me) { N.me = me; hist = []; if (ownT[N.id]) { const w = ownT[N.id]; for (const k of OWN) me[k] = plain(w[k]) ? w[k] : JSON.parse(JSON.stringify(w[k])) } } } else if (N.me) { N.me = null; hist = [] } }
	function apply(m) { if (m.d) tree = patch(tree, m.d); t = Math.max(t, m.T); write();
		const T = t; if (Array.isArray(m.b)) for (const b of m.b) if (Array.isArray(b) && b.length == 13 && b[0] != N.id && b.slice(1, 9).every(fin)) S.bolts.push({from: b[0], x0: b[1], y0: b[2], z0: b[3], x1: b[4], y1: b[5], z1: b[6], t0: T, dur: num(b[8], 0, 5, 0), w: text(b[9], 20), side: b[10] == 'B' ? 'B' : 'A', on: !!b[11], k: b[12]});
		if (Array.isArray(m.r)) for (const q of tidy(m.r)) if (obj(q) && !(q.from == N.id && q.kind == 'neutron') && fin(q.life)) S.trails.push(Object.assign(q, {t0: T}));
		if (Array.isArray(m.x)) { S.kills.push(...tidy(m.x).filter(obj)); if (S.kills.length > 40) S.kills.splice(0, S.kills.length - 40) } if (Array.isArray(m.a)) { S.radio.push(...tidy(m.a).filter(obj)); if (S.radio.length > 60) S.radio.splice(0, S.radio.length - 60) }
		/* the guest's own doings it has shown already, as it did them */
		if (Array.isArray(m.e)) for (const e of tidy(m.e)) if (obj(e) && typeof e.type == 'string' && !(MINE.has(e.type) && e.id == N.id)) { S.events.push(Object.assign(e, {n: ++S.seq, t: T})) } if (S.events.length > 600) S.events.splice(0, S.events.length - 400) }
	/* the others between this telling (tree) and the next (buf[0]): k of the way */
	function place(dt) { const m = buf[0], next = m && m.d && obj(m.d.u) ? m.d.u : null, k = m && m.T > t0() ? Math.max(0, Math.min(1, (t - t0()) / (m.T - t0()))) : 0;
		for (const u of S.units) { if (u == N.me) continue; const q = tree.u[u.id]; if (!obj(q)) continue; if (q.hid) { u.x = 0; u.z = -400; u.y = -40; u.vx = u.vy = u.vz = 0; continue }
			const d = next && obj(next[u.id]) ? next[u.id] : null, at = f => { const a = q[f] || 0; return d && fin(d[f]) ? d[f] : a }, jump = d && (Math.abs(at('x') - (q.x || 0)) > 3 || Math.abs(at('z') - (q.z || 0)) > 3), kk = jump ? 0 : k;
			for (const f of ['x', 'y', 'z']) u[f] = (q[f] || 0) + (at(f) - (q[f] || 0)) * kk; for (const f of ['vx', 'vy', 'vz', 'pitch']) u[f] = at(f) * kk + (q[f] || 0) * (1 - kk);
			const a = q.yaw || 0, e = Math.atan2(Math.sin(at('yaw') - a), Math.cos(at('yaw') - a)); u.yaw = a + e * kk;
			if (dt > 0) { if (u.state == 'alive') u.walk = (u.walk || 0) + Math.hypot(u.vx, u.vz) * dt * 1.55; else u.fall = (u.fall || 0) + dt; for (const f of ENDS) if (u[f] > 0) u[f] = Math.max(0, u[f] - dt) }
			if (u.aim && !u.aim.id) { u.aim.x = u.x + Math.sin(u.yaw) * 10; u.aim.y = u.y + Math.sin(u.pitch) * 10; u.aim.z = u.z + Math.cos(u.yaw) * 10 } }
		if (dt > 0) for (const L of [S.slugs, S.nades]) for (const q of L) { q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt; q.z += (q.vz || 0) * dt } }
	/* the host's account of the guest's soldier after step q.n */
	function settle(q, w) {
		const me = N.me; if (!me || !obj(w) || !w.suit) return; while (hist.length && hist[0].n < q.n) hist.shift(); const h = hist[0] && hist[0].n == q.n ? hist[0] : null;
		const soft = () => { for (const k of ['hp', 'sh', 'air', 'vac', 'inj', 'nades', 'hurtAt', 'downs', 'stunT', 'aimK']) me[k] = w[k]; me.mods = JSON.parse(JSON.stringify(w.mods)); if (JSON.stringify(me.suit) != JSON.stringify(w.suit)) me.suit = JSON.parse(JSON.stringify(w.suit)) };
		const same = h && h.state == 'alive' && w.state == 'alive' && me.state == 'alive' && me.born == w.born;
		if (same && Math.hypot(h.x - w.x, h.y - w.y, h.z - w.z) < 0.03 && Math.hypot(h.vx - w.vx, h.vz - w.vz) < 0.3 && h.weapon == w.weapon && h.gun == gun(w)) { N.taken++; soft(); return }
		/* put right: as the host has it, and every step since taken again (quietly: nothing said or shown twice) */
		const p0 = [me.x, me.y, me.z], life = me.born != w.born || me.state != w.state, shift = h ? h.t - q.at : S.t - q.at; if (h) { N.fixes++; N.why = [Math.hypot(h.x - w.x, h.y - w.y, h.z - w.z), h.weapon == w.weapon, h.gun, gun(w)] }
		for (const k of OWN) me[k] = plain(w[k]) ? w[k] : JSON.parse(JSON.stringify(w[k])); for (const k of TIMES) if (fin(me[k])) me[k] += shift; if (life && w.state == 'alive') { me.yaw = me.yaw || 0; hist = [] }
		if (w.state == 'alive' && !life) { const keep = [S.events, S.bolts, S.trails, S.hits, S.seq, S.t, me.walk]; S.events = []; S.bolts = []; S.trails = []; S.hits = []; const todo = hist.filter(x => x.n > q.n); for (const x of todo) { S.t = x.t; B.stepPlayer(S, me, x.c); note(x) } [S.events, S.bolts, S.trails, S.hits, S.seq, S.t, me.walk] = keep }
		if (!life) { const d = [p0[0] - me.x, p0[1] - me.y, p0[2] - me.z]; N.off = N.off.map((x, i) => x + d[i]); if (Math.hypot(...N.off) > 2) N.off = [0, 0, 0] } else N.off = [0, 0, 0] }
	/* the state of the weapon in hand, coarsely: rounds in it and in reserve, and whether it is being loaded or swapped for */
	const gun = u => { const a = u.ammo && u.ammo[u.weapon]; return (a ? a.mag + '/' + a.res : '-') + (u.reload > 0 ? 'r' : '') + (u.loading ? 'l' : '') };
	const note = x => { const u = N.me; x.x = u.x; x.y = u.y; x.z = u.z; x.vx = u.vx; x.vz = u.vz; x.state = u.state; x.weapon = u.weapon; x.gun = gun(u) };
	/* a frame: dt since the last, c the controls read now (fp-game.js's step, its presses in c until they are taken) */
	N.frame = (dt, c) => {
		if (!N.ready) return; dt = Math.max(0, Math.min(0.25, dt));
		/* the time shown: DELAY behind the host's, let slip or caught up a little at a time (at once when far off) */
		const want = hostNow() - K.DELAY, e = want - (t + dt); t = Math.abs(e) > 0.5 ? Math.max(t, want) : t + Math.max(0, dt + Math.max(-dt * 0.1, Math.min(dt * 0.1, e)));
		const end = buf.length ? buf[buf.length - 1].T : tt; if (t > end + K.DELAY) { N.late++; t = Math.max(tt, Math.min(t, end + K.DELAY)) }
		const at = t; while (buf.length && buf[0].T <= at) { const m = buf.shift(); t = m.T; apply(m); tt = m.T } t = at; S.t = t; place(dt);
		/* what lies on the ground and flies: landed and let go here, hurting nobody */
		for (const b of S.bolts) if (!b.done && t >= b.t0 + b.dur) { b.done = true; if (b.from != N.id || !b.ray) S.hits.push({x: b.x1, y: b.y1, z: b.z1, t0: t, side: b.side, onUnit: !!b.on}); else S.hits.push({x: b.x1, y: b.y1, z: b.z1, t0: t, side: b.side, onUnit: !!b.target}) }
		S.bolts = S.bolts.filter(b => t < b.t0 + b.dur + 0.05); S.hits = S.hits.filter(h => t < h.t0 + 0.8); S.trails = S.trails.filter(q => t < q.t0 + q.life);
		/* the guest's own soldier: steps of its own, on this computer's clock */
		for (const k of PRESS) if (c && c[k]) press[k] = true; for (const k of ['pick', 'call']) if (c && c[k]) press[k] = c[k]; if (c && c.orders && c.orders.length) press.orders = (press.orders || []).concat(c.orders).slice(0, 4); if (c && c.fire) press.fire = true;
		acc = Math.min(acc + dt, 0.25); while (acc >= DT) { acc -= DT; if (!c) continue; const x = Object.assign({}, c, {see: t, orders: null, pick: null, call: null}); for (const k of PRESS) x[k] = false; Object.assign(x, press); press = {}; const q = controls(pack(x)), me = N.me, h = {n: ++N.n, c: q, t: S.t};
			if (me) { me.lamp = !!q.lamp; if (me.state == 'alive') { me.reload = me.reload || 0; if (!(me.stunT > 0)) B.stepPlayer(S, me, q); else me.stunT -= DT } else if (me.state == 'downed') { me.fall += DT; me.downT = Math.max(0, me.downT - DT) } else { me.fall += DT; me.respawn = Math.max(0, me.respawn - DT); if (me.state == 'pod') me.podT -= DT } note(h); hist.push(h); if (hist.length > K.hist) hist.shift() }
			out.push(pack(x)); if (out.length >= K.every) { o.send({k: 'in', n: N.n - out.length + 1, s: out}); out = [] } }
		const f = Math.exp(-K.off * dt); N.off = N.off.map(x => Math.abs(x) < 1e-3 ? 0 : x * f) };
	/* the page draws within this: the guest's soldier where the eye last had it, on its way to where it is */
	N.draw = f => { const u = N.me; if (!u) return f(); const [x, y, z] = [u.x, u.y, u.z]; u.x += N.off[0]; u.y += N.off[1]; u.z += N.off[2]; try { return f() } finally { u.x = x; u.y = y; u.z = z } };
	N.time = () => t; N.waiting = () => buf.length;
	return N }
/* events a guest's own step makes: not taken again from the host */
const MINE = new Set(['shot', 'swap', 'reload', 'round', 'loaded', 'rack', 'mode', 'reset', 'dry', 'jump', 'land', 'mantle', 'bash', 'throw', 'vent', 'beam', 'coiled', 'injstart', 'cloak', 'uncloak', 'surge', 'locking', 'locked']);

const RiftFpNet = {K, diff, patch, tidy, pack, controls, claimOf, claim, spare, view, own, host, guest, MINE, OWN, text};
if (isNode) module.exports = RiftFpNet; else root.RiftFpNet = RiftFpNet;
})(typeof window != 'undefined' ? window : globalThis);
