/* ===== Rifthelm: Flashpoint: suits, their modules, tiers and makers (docs/plan-flashpoint.md Parts 2 and 2c) =====
   The suit is a mercenary's ship, fitted as outfit.js fits one:
   - Frames (Part 2, item 1): light, medium and heavy, each for three roles (assault, scout, support): nine, each with
     its armour and shield, its speed and jumps, its power cell's watts, its internal and utility slots and its weapon
     mounts (a sidearm and a primary; a heavy weapon on heavy frames), and a stock fit.
   - Modules (item 2), in outfit.js's catalogue form (a category, a name, a price in SU, a draw in watts, a line of
     text): the core modules, one each (power cell, servos, jump jets, drop beacon, seal and rebreather, battery,
     visor); internal ones (shield emitter, armour plate, ammo rack, medical kit); utility ones (motion scanner, grenade
     belt, repair tool, nanohive, nanite injector (light and medium frames), cloak (light frames)); the weapons for the
     mounts, from fp-arms.js (0.5.0: every one of Part 3's). A weapon only found (the Precursor needle lance, from ruins)
     has no Standard copy and is never sold: only Contraband copies of it are known, and a fitting that runs out of them
     falls back to the pulse carbine.
     (0.7.0, Part 3b, item 2) Sights: a module for each weapon's sight mount (fp-arms.js OPTICS), tiered and made like the
     rest; a weapon comes with its own in Standard, and one it can't take goes back to that (fitted).
     A suit's numbers are derived from its frame and modules (derive), as a ship's are; the modules' draw must stay
     within the cell's watts.
   - Tiers (Part 2c, item 1): Standard ×1, Advanced ×1.15, Prototype ×1.3, Contraband ×1.45 on an item's strengths.
     Standard is the employer's issue: free, never runs out, no maker's name on it.
   - Makers (item 4): every great power makes its own line, and three corporations a cluster (from the galaxy, which is
     the same for everyone) make theirs, each based in a great power of its cluster, whose standing it follows. A
     maker's variant keeps the item's role and use and moves its strengths within ±8% each, traded so that the
     variant is better at one thing only by being worse at another.
   - Standing opens the tiers (item 2): Standard for anyone not Hostile, Advanced at Friendly, Prototype at Allied, with
     the maker's power; Contraband is never sold (opens).
   - Stock (item 5): items above Standard are kept as counted copies; a clone lost (VITALS TERMINATED) uses up one copy
     of each it wore; a fitting whose stock has run out falls back to the Standard item in that slot (effective,
     clones, use).
   Pure and deterministic, for node and the page. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const F = isNode ? require('../factions.js') : root.RiftFactions, G = isNode ? require('../galaxy.js') : root.RiftGalaxy, Ar = isNode ? require('./fp-arms.js') : root.RiftFpArms;
const num = v => typeof v == 'number' && isFinite(v);
const obj = v => v && typeof v == 'object' && !Array.isArray(v);
function hashStr(t) { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
function rng(a) { a >>>= 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

/* ---------- tiers (Part 2c, item 1) ---------- */
const TIERS = {std: {k: 1, name: 'Standard', price: 0}, adv: {k: 1.15, name: 'Advanced', price: 1}, pro: {k: 1.3, name: 'Prototype', price: 3}, cb: {k: 1.45, name: 'Contraband', price: 0}};
const TIER_IDS = ['std', 'adv', 'pro', 'cb'];
/* (standing, Rifthelm's −1000 to 1000: Hostile below −500, Friendly from 100, Allied from 500) */
const OPENS = {std: -500, adv: 100, pro: 500};

/* ---------- frames (Part 2, item 1) ----------
   by size: armour, shield, speed and jumps (×), the cell's watts, slots, mounts, mass (kg), the injector allowed;
   by role: what it adds. The medium assault frame's stock fit in Standard gear is 0.1.0's soldier: 100 armour, 60
   shield, two grenades and four injector doses. */
const SIZES = {
	light: {hp: 55, sh: 40, speed: 1.13, jump: 1.15, power: 32, internal: 2, utility: 2, mounts: ['small', 'medium'], mass: 70, injector: true, price: 250},
	medium: {hp: 72, sh: 38, speed: 1.031, jump: 1, power: 40, internal: 3, utility: 2, mounts: ['small', 'medium'], mass: 95, injector: true, price: 300},
	heavy: {hp: 125, sh: 40, speed: 0.84, jump: 0.7, power: 54, internal: 4, utility: 1, mounts: ['small', 'medium', 'large'], mass: 160, injector: false, price: 350}};
const ROLES = {
	assault: {internal: 1, utility: 0, speed: 1, power: 0, regen: 4, text: 'Built to take the fight: an extra internal slot.'},
	scout: {internal: 0, utility: 1, speed: 1.05, power: 0, regen: 4, text: 'Quick and quiet: faster, an extra utility slot.'},
	support: {internal: 0, utility: 1, speed: 1, power: 6, regen: 3.5, text: 'Keeps a squad going: an extra utility slot, more power, shields back sooner.'}};
const SIZE_NAMES = {light: 'Light', medium: 'Medium', heavy: 'Heavy'}, ROLE_NAMES = {assault: 'assault', scout: 'scout', support: 'support'};
const FRAMES = {};
for (const sz of Object.keys(SIZES)) for (const ro of Object.keys(ROLES)) {
	const S = SIZES[sz], Ro = ROLES[ro];
	FRAMES[sz + '-' + ro] = {cat: 'frame', size: sz, role: ro, name: SIZE_NAMES[sz] + ' ' + ROLE_NAMES[ro] + ' frame', hp: S.hp, sh: S.sh, speed: S.speed * Ro.speed, jump: S.jump, power: S.power + Ro.power, regen: Ro.regen,
		internal: S.internal + Ro.internal, utility: S.utility + Ro.utility, mounts: S.mounts.slice(), mass: S.mass, injector: S.injector, price: S.price, vary: ['hp', 'sh', 'speed'], text: Ro.text};
}
/* ---------- modules (Part 2, item 2): cat, name, price (SU, Advanced), draw (W, Standard), what a maker's variant moves,
   and a line of text ---------- */
const CORES = ['cell', 'servos', 'jets', 'beacon', 'seal', 'battery', 'visor'];
const MODS = {
	cell: {cat: 'core', name: 'Power cell', price: 60, draw: 0, vary: ['power', 'mass'], text: 'The watts every module draws on'},
	servos: {cat: 'core', name: 'Servos', price: 55, draw: 4, vary: ['speed', 'draw'], text: 'Run and sprint speed'},
	jets: {cat: 'core', name: 'Jump jets', price: 50, draw: 5, vary: ['jump', 'draw'], text: 'Jump height; weak on heavy worlds'},
	beacon: {cat: 'core', name: 'Drop beacon', price: 45, draw: 1, vary: ['respawn', 'draw'], text: 'How soon a clone comes back'},
	seal: {cat: 'core', name: 'Seal and rebreather', price: 30, draw: 1, vary: ['reserve', 'draw'], text: 'The reserve on toxic or thin air'},
	battery: {cat: 'core', name: 'Battery', price: 45, draw: 0, vary: ['rate', 'cloak'], text: 'How fast shields come back; how long a cloak runs'},
	visor: {cat: 'core', name: 'Visor', price: 40, draw: 2, vary: ['ads', 'draw'], text: 'Steadier aim down the sights'},
	emitter: {cat: 'internal', name: 'Shield emitter', price: 75, draw: 8, vary: ['sh', 'draw'], text: 'More shield'},
	plate: {cat: 'internal', name: 'Armour plate', price: 70, draw: 0, vary: ['hp', 'mass'], text: 'More armour, and 6 kg more to carry'},
	rack: {cat: 'internal', name: 'Ammo rack', price: 35, draw: 1, vary: ['ammo', 'draw'], text: 'More rounds carried'},
	medkit: {cat: 'internal', name: 'Medical kit', price: 60, draw: 4, vary: ['heal', 'draw'], text: 'Armour mends itself out of the fight'},
	scanner: {cat: 'utility', name: 'Motion scanner', price: 55, draw: 4, vary: ['scan', 'draw'], text: 'Marks moving enemies near you, through cover'},
	belt: {cat: 'utility', name: 'Grenade belt', price: 40, draw: 1, vary: ['nades', 'draw'], text: 'Grenades'},
	repair: {cat: 'utility', name: 'Repair tool', price: 50, draw: 5, vary: ['repair', 'draw'], text: 'Mends an ally\'s armour: hold Use beside them'},
	nanohive: {cat: 'utility', name: 'Nanohive', price: 65, draw: 6, vary: ['hive', 'draw'], text: 'Refills the rounds of everyone near you'},
	injector: {cat: 'utility', name: 'Nanite injector', price: 45, draw: 2, vary: ['inj', 'draw'], text: 'Revives the downed (light and medium frames)'},
	cloak: {cat: 'utility', name: 'Cloak', price: 75, draw: 9, vary: ['cloak', 'draw'], text: 'Crouched and still, you fade (light frames)'}};
for (const [id, a] of Object.entries(Ar.ARMS)) MODS[id] = {cat: 'weapon', mount: a.mount, name: a.name, price: a.price, draw: 0, vary: a.vary, text: a.text, found: !!a.found};
/* (0.7.0) the sights: what a maker varies is how steady the aim is and how quickly they come up to the eye */
for (const [id, o] of Object.entries(Ar.OPTICS)) MODS[id] = {cat: 'optic', name: o.name, price: o.price, draw: 0, vary: ['ads', 'raise'], text: o.text};
const AIMED = ['medium', 'small'];   /* (the mounts whose weapons take a sight; the heavy ones are braced) */
const ISSUE = {small: 'pistol', medium: 'carbine', large: 'rotarycannon'};   /* (what a mount carries when nothing else is chosen) */
const byId = id => FRAMES[id] || MODS[id] || null;

/* ---------- makers (Part 2c, item 4): the great powers, and three corporations a cluster ---------- */
const CORP_A = ['Hal', 'Ves', 'Kor', 'Tam', 'Oru', 'Bel', 'Dra', 'Ist', 'Mar', 'Quo', 'Sen', 'Var', 'Tel', 'Rhu'], CORP_B = ['vek', 'dane', 'ris', 'tor', 'mont', 'lan', 'sk', 'ber', 'ith', 'ow'],
	CORP_C = ['Arms', 'Foundry', 'Armaments', 'Works', 'Defence Systems', 'Ordnance', 'Field Equipment', 'Ironworks'];
let MAKERS = null;
function makers() {
	if (MAKERS) return MAKERS;
	const M = F.majors(), out = M.map(m => ({id: m.id, kind: 'power', name: m.name.replace(/^The /, ''), power: m.id, cluster: m.cluster}));
	let K = []; try { K = G.clusters() } catch (e) { K = [] }
	const used = new Set();
	for (const cl of K) { const home = M.filter(m => m.cluster == cl.id); if (!home.length) continue;
		for (let i = 0; i < 3; i++) { const r = rng(hashStr('corp:' + cl.id + ':' + i)); let name;
			do { name = CORP_A[Math.floor(r() * CORP_A.length)] + CORP_B[Math.floor(r() * CORP_B.length)] + ' ' + CORP_C[Math.floor(r() * CORP_C.length)] } while (used.has(name)); used.add(name);
			const base = home[Math.floor(r() * home.length)], makes = {};
			/* (a corporation makes about two items in three; every one makes the carbine, its name's thing) */
			const NEW = Object.keys(Ar.ARMS).filter(id => Ar.ARMS[id].arms2), later = Object.keys(Ar.ARMS).filter(id => id != 'pistol' && id != 'carbine' && !NEW.includes(id));
			for (const id of Object.keys(FRAMES).concat(Object.keys(MODS))) if (!later.includes(id) && !NEW.includes(id) && !Ar.OPTICS[id]) makes[id] = id == 'carbine' || r() < 0.66;
			const hue = Math.floor(r() * 360);
			/* (0.5.0's weapons drawn apart, so that what a corporation made before, and any stock of it, stays as it was) */
			const r2 = rng(hashStr('corp-arms:' + cl.id + ':' + i)); for (const id of later) makes[id] = r2() < 0.66;
			const r3 = rng(hashStr('corp-optics:' + cl.id + ':' + i)); for (const id of Object.keys(Ar.OPTICS)) makes[id] = r3() < 0.66;   /* (0.7.0's sights, likewise) */
			const r4 = rng(hashStr('corp-arms2:' + cl.id + ':' + i)); for (const id of NEW) makes[id] = r4() < 0.66;   /* (0.27.0, Part 3c's weapons, likewise) */
			out.push({id: 'c' + cl.id + '-' + i, kind: 'corp', name, power: base.id, cluster: cl.id, hue, makes}) } }
	return (MAKERS = out);
}
const maker = id => makers().find(m => m.id == id) || null;
const makes = (mk, id) => !!mk && !!byId(id) && (mk.kind == 'power' || !!mk.makes[id]);
/* a maker's variant of an item: a factor on each of its strengths, within ±8%, adding to nothing (the same every time) */
const VAR = new Map();
function variant(makerId, id) {
	const it = byId(id); if (!it || !makerId) return {};
	const key = makerId + '|' + id; if (VAR.has(key)) return VAR.get(key);
	const r = rng(hashStr('variant:' + key)), xs = it.vary.map(() => r() * 2 - 1), mean = xs.reduce((a, x) => a + x, 0) / xs.length, d = xs.map(x => x - mean), big = Math.max(1e-9, ...d.map(Math.abs)), s = 0.08 * (0.45 + 0.55 * r()) / big;
	const out = {}; it.vary.forEach((k, i) => out[k] = 1 + d[i] * s); VAR.set(key, out); return out;
}
/* ---------- references to items: {id, tier, maker} (Standard has no maker) ---------- */
const ref = (id, tier, mk) => tier && tier != 'std' ? {id, tier, maker: mk} : {id, tier: 'std'};
const key = r => r.id + '|' + (r.tier || 'std') + '|' + (r.tier && r.tier != 'std' ? r.maker || '' : '');
const parseKey = k => { const [id, tier, mk] = String(k).split('|'); return refOk({id, tier, maker: mk}) };
function refOk(r) { if (!obj(r) || !byId(r.id) || !TIERS[r.tier || 'std'] || (byId(r.id).found && r.tier != 'cb')) return null; if (!r.tier || r.tier == 'std') return {id: r.id, tier: 'std'}; const mk = maker(r.maker); return makes(mk, r.id) ? {id: r.id, tier: r.tier, maker: mk.id} : null }
/* an item's strength k (its tier's) times its maker's factor on one stat */
const K = (r, stat) => r ? TIERS[r.tier || 'std'].k * ((r.tier && r.tier != 'std' && variant(r.maker, r.id)[stat]) || 1) : 1;
const up = (k, a) => 1 + a * (k - 1);   /* (a core's gain: a share of its strength above Standard's) */
/* the price of one copy, in SU at the maker's list (Part 2d, item 6); Standard and Contraband aren't sold */
/* (a weapon only found has a value, but no port sells it: sold) */
const sold = id => !!byId(id) && !byId(id).found;
const price = r => { const it = byId(r.id); return it ? Math.round(it.price * TIERS[r.tier || 'std'].price) : 0 };
/* whether a mercenary's standing lets them buy this tier from this maker (Part 2c, item 2) */
function opens(rep, makerId, tier) { const mk = maker(makerId); if (!mk || !(tier in OPENS)) return false; return ((rep || {})[mk.power] || 0) >= OPENS[tier] }

/* ---------- fittings ---------- */
const STOCK = {   /* (the stock fits in Standard gear, by role; slots past the list stay empty) */
	assault: {internal: ['plate', 'emitter', 'rack', 'plate', 'emitter'], utility: ['belt', 'injector']},
	scout: {internal: ['emitter', 'plate', 'emitter', 'plate'], utility: ['scanner', 'injector', 'cloak']},
	support: {internal: ['plate', 'emitter', 'plate', 'rack'], utility: ['injector', 'nanohive', 'belt']}};
function stockFit(frameId, name) {
	const fr = FRAMES[frameId] || FRAMES['medium-assault'], st = STOCK[fr.role];
	const util = st.utility.filter(id => (id != 'injector' || fr.injector) && (id != 'cloak' || fr.size == 'light'));
	if (!fr.injector && fr.role == 'support') util.unshift('repair');
	const f = {name: name || '', frame: ref(fr === FRAMES[frameId] ? frameId : 'medium-assault'), cores: Object.fromEntries(CORES.map(c => [c, ref(c)])),
		internal: Array.from({length: fr.internal}, (_, i) => st.internal[i] && i < (fr.size == 'medium' && fr.role == 'assault' ? 2 : fr.internal) ? ref(st.internal[i]) : null),
		utility: Array.from({length: fr.utility}, (_, i) => util[i] ? ref(util[i]) : null),
		mounts: Object.fromEntries(['small', 'medium', 'large'].map(m => [m, fr.mounts.includes(m) ? ref(ISSUE[m]) : null]))}; f.optics = fitted(f.mounts, null);
	/* (kept within the cell: the last modules dropped if the stock list would draw too much) */
	for (let n = 0; n < 8 && derive(f).power.draw > derive(f).power.cap; n++) { const i = f.internal.map((x, j) => x ? j : -1).filter(j => j >= 0).pop(); if (i == null) break; f.internal[i] = null }
	return f;
}
/* the sights for the weapons mounted: each as asked for (want) where its weapon takes it, else the weapon's own; null for a weapon that takes none */
function fitted(mounts, want) { const out = {}; for (const m of AIMED) { const w = mounts[m], t = w ? Ar.takes(w.id) : [], r = want && want[m]; out[m] = !t.length ? null : r && t.includes(r.id) ? r : ref(Ar.own(w.id)) } return out }
/* every reference a fitting holds, with where it sits */
function refs(f) {
	const out = [['frame', f.frame]];
	for (const c of CORES) if (f.cores[c]) out.push(['core.' + c, f.cores[c]]);
	f.internal.forEach((r, i) => r && out.push(['internal.' + i, r])); f.utility.forEach((r, i) => r && out.push(['utility.' + i, r]));
	for (const m of ['small', 'medium', 'large']) if (f.mounts[m]) out.push(['mount.' + m, f.mounts[m]]);
	for (const m of AIMED) if (f.optics && f.optics[m]) out.push(['optic.' + m, f.optics[m]]);
	return out;
}
/* a fitting checked from saved data: anything unknown or misplaced dropped, the slots sized to the frame */
function clean(raw) {
	if (!obj(raw)) return null;
	const fr = refOk(raw.frame); if (!fr || !FRAMES[fr.id]) return null;
	const FR = FRAMES[fr.id], f = stockFit(fr.id); f.frame = fr; f.name = typeof raw.name == 'string' ? raw.name.replace(/[<>]/g, '').slice(0, 24) : '';
	const cores = obj(raw.cores) ? raw.cores : {};
	for (const c of CORES) { const r = refOk(cores[c]); f.cores[c] = r && r.id == c ? r : ref(c) }
	const list = (a, n, cat) => Array.from({length: n}, (_, i) => { const r = Array.isArray(a) ? refOk(a[i]) : null; return r && MODS[r.id] && MODS[r.id].cat == cat ? r : null });
	f.internal = list(raw.internal, FR.internal, 'internal'); f.utility = list(raw.utility, FR.utility, 'utility');
	const mo = obj(raw.mounts) ? raw.mounts : {};
	for (const m of ['small', 'medium', 'large']) { const r = refOk(mo[m]); f.mounts[m] = FR.mounts.includes(m) && r && MODS[r.id].mount == m ? r : FR.mounts.includes(m) ? ref(ISSUE[m]) : null }
	const op = obj(raw.optics) ? raw.optics : {}; f.optics = fitted(f.mounts, Object.fromEntries(AIMED.map(m => [m, refOk(op[m])])));   /* (a fitting saved before 0.7.0: the weapons' own) */
	return f;
}
/* ---------- a suit's numbers (Part 2, item 2), from its frame and modules ----------
   For the battle (fp-battle.js's suit): armour, shield (its delay after a hit and its rate back), speed and jumps (×),
   grenades and injector doses, each weapon's damage, rounds and spread, the clone's wait, and what its utility items
   do; with the cell's watts and their draw, the mass, and anything that keeps the fitting from being used. */
function derive(f) {
	const fr = f.frame, FR = FRAMES[fr.id], errors = [];
	const c = f.cores, kc = (n, s) => K(c[n], s), drawOf = r => { const it = MODS[r.id]; return it.draw * up(TIERS[r.tier || 'std'].k, 0.5) / (variant(r.tier != 'std' && r.maker, r.id).draw || 1) };
	let hp = FR.hp * K(fr, 'hp'), sh = FR.sh * K(fr, 'sh'), speed = FR.speed * up(K(fr, 'speed'), 0.3) * up(kc('servos', 'speed'), 0.25), mass = FR.mass, draw = 0;
	const cap = FR.power * up(kc('cell', 'power'), 0.6);
	for (const n of CORES) draw += drawOf(c[n]);
	let ammo = 1, heal = 0, nades = 0, inj = 0, scan = 0, repair = 0, hive = 0, cloak = 0;
	for (const r of f.internal) { if (!r) continue; draw += drawOf(r);
		if (r.id == 'emitter') sh += 22 * K(r, 'sh'); else if (r.id == 'plate') { hp += 28 * K(r, 'hp'); mass += 6 / K(r, 'mass') } else if (r.id == 'rack') ammo += 0.35 * K(r, 'ammo'); else if (r.id == 'medkit') heal += 3 * K(r, 'heal') }
	for (const r of f.utility) { if (!r) continue; draw += drawOf(r);
		if (r.id == 'belt') nades += Math.round(2 * K(r, 'nades')); else if (r.id == 'injector') { if (FR.injector) inj += Math.round(4 * K(r, 'inj')); else errors.push('injector') }
		else if (r.id == 'scanner') scan = Math.max(scan, 25 * K(r, 'scan')); else if (r.id == 'repair') repair = Math.max(repair, 12 * K(r, 'repair')); else if (r.id == 'nanohive') hive = Math.max(hive, K(r, 'hive'));
		else if (r.id == 'cloak') { if (FR.size == 'light') cloak = Math.max(cloak, 8 * K(r, 'cloak')); else errors.push('cloak') } }
	if (cloak) cloak *= kc('battery', 'cloak');
	mass += 4 / K(c.cell, 'mass') - 4; speed = Math.round(speed * Math.sqrt(FR.mass / mass) * 1000) / 1000;   /* (what's carried slows: a plate's 6 kg about 3% on a medium frame) */
	const w = {};
	for (const m of ['small', 'medium', 'large']) { const r = f.mounts[m]; if (!r) continue;
		const o = f.optics && f.optics[m], base = Ar.base(r.id, o && o.id), vis = up(kc('visor', 'ads'), 0.35) * up(K(o, 'ads'), 0.5);
		/* (0.28.0) a weapon with no magazine (a cylinder, a tube, a single round: fp-arms.js feed) holds what it holds in every tier, and
		   loads faster in the better ones (quick: how many times faster, the share of the tier that a magazine's size has) */
		const fed = Ar.fed(r.id), mk = fed ? up(K(r, 'mag'), 0.6) : 1;
		w[r.id] = {dmg: base.dmg * K(r, 'dmg'), mag: Math.round(base.mag * mk), reserve: Math.round(base.reserve * mk * ammo), hip: base.hip / up(K(r, 'spread'), 0.5), ads: base.ads / up(K(r, 'spread'), 0.5) / vis, sight: base.sight, aim: base.aim, raise: base.raise / up(K(o, 'raise'), 0.5)};
		if (!fed) w[r.id].quick = up(K(r, 'reload'), 0.6);
		/* (0.32.0, Part 3d item 8) a weapon whose tiers have magazines of their own (the Retro Carbine's 28, 30, 56 and 84): those rounds,
		   so many magazines' worth carried (more with an ammo rack), its two reloads as its table has them, slower to the eye and (a
		   cassette) slower to carry */
		const T = Ar.tierOf(r.id, r.tier); if (T) Object.assign(w[r.id], {mag: T.mag, reserve: Math.round(T.mag * T.mags * ammo), reload: T.reload, reloadE: T.empty, feedT: T.feed, raise: w[r.id].raise * (T.raise || 1)}, T.carry ? {carry: T.carry} : {});
		if (Ar.ARMS[r.id].heat) w[r.id].cool = up(K(r, 'cool'), 0.6) }   /* (how much faster it sheds its heat) */
	if (draw > cap + 1e-9) errors.push('power');
	/* (0.7.0, Part 3 item 2) how much more than a Standard one each module takes to break (fp-damage.js): its tier's strength */
	const tough = {}; for (const r of CORES.map(n => c[n]).concat(f.utility)) if (r) tough[r.id] = TIERS[r.tier || 'std'].k;
	const bq = up(kc('beacon', 'respawn'), 0.35);
	return {frame: fr.id, size: FR.size, role: FR.role, hp: Math.round(hp), sh: Math.round(sh), regen: FR.regen, rate: 30 * up(kc('battery', 'rate'), 0.6), speed, jump: FR.jump * up(kc('jets', 'jump'), 0.5),
		nades, inj, heal, scan, repair, hive, cloak, reserve: Math.round(60 * kc('seal', 'reserve')), respawn: 10 / bq, pod: 4 / bq, w, tough, mass: Math.round(mass), medic: inj > 0,
		power: {cap: Math.round(cap * 10) / 10, draw: Math.round(draw * 10) / 10}, errors, ok: !errors.length,
		/* (0.33.0, "The next items" entry 6) what its looks come from (fp-look.js): the frame's plates, the jump jets' pack, each weapon */
		look: {plate: lookRef(fr), pack: lookRef(c.jets), w: Object.fromEntries(['small', 'medium', 'large'].filter(m => f.mounts[m]).map(m => [f.mounts[m].id, lookRef(f.mounts[m])]))}};
}
const lookRef = r => r ? (r.tier && r.tier != 'std' ? {id: r.id, tier: r.tier, maker: r.maker} : {id: r.id, tier: 'std'}) : null;
/* ---------- stock (Part 2c, item 5): {key: copies} ---------- */
/* the fitting as it can be worn now: each item above Standard with no copy left falls back to Standard */
function effective(f, stock) {
	const S = stock || {}, has = r => !r || (r.tier || 'std') == 'std' || (S[key(r)] || 0) >= 1, std = r => r && ref(MODS[r.id] && MODS[r.id].found ? ISSUE[MODS[r.id].mount] : r.id);
	const mounts = Object.fromEntries(['small', 'medium', 'large'].map(m => [m, has(f.mounts[m]) ? f.mounts[m] : std(f.mounts[m])])), op = f.optics || {};
	return {name: f.name, frame: has(f.frame) ? f.frame : std(f.frame), cores: Object.fromEntries(CORES.map(c => [c, has(f.cores[c]) ? f.cores[c] : std(f.cores[c])])),
		internal: f.internal.map(r => has(r) ? r : std(r)), utility: f.utility.map(r => has(r) ? r : std(r)), mounts,
		optics: fitted(mounts, Object.fromEntries(AIMED.map(m => [m, has(op[m]) ? op[m] : std(op[m])])))};
}
/* how many clones' worth the stock holds for a fitting: the fewest copies of any item above Standard it wears (each
   copy worn twice in one fitting counts twice); Infinity for Standard gear alone */
function clones(f, stock) {
	const need = {}; for (const [, r] of refs(f)) if ((r.tier || 'std') != 'std') need[key(r)] = (need[key(r)] || 0) + 1;
	let n = Infinity; for (const [k, per] of Object.entries(need)) n = Math.min(n, Math.floor(((stock || {})[k] || 0) / per)); return n;
}
/* n clones lost in a fitting: each takes one copy of every item above Standard it wore, while there are copies
   (returns what was used, {key: copies}) */
function use(f, stock, n) {
	const used = {};
	for (let i = 0; i < n; i++) { const e = effective(f, stock); let any = false;
		for (const [, r] of refs(e)) if ((r.tier || 'std') != 'std') { const k = key(r); if ((stock[k] || 0) > 0) { stock[k]--; used[k] = (used[k] || 0) + 1; any = true; if (!stock[k]) delete stock[k] } }
		if (!any) break }
	return used;
}
/* a new mercenary's gear (Part 2d, item 8): a Standard fitting, and five clones' worth of one Advanced fitting from a
   maker of the home power (the frame, the carbine, a plate and a shield emitter) */
function starting(origin) {
	const std = stockFit('medium-assault', 'Standard'), adv = stockFit('medium-assault', 'Advanced');
	adv.frame = ref('medium-assault', 'adv', origin); adv.mounts.medium = ref('carbine', 'adv', origin); adv.internal[0] = ref('plate', 'adv', origin); adv.internal[1] = ref('emitter', 'adv', origin);
	const stock = {}; for (const [, r] of refs(adv)) if (r.tier != 'std') stock[key(r)] = (stock[key(r)] || 0) + 5;
	return {fits: [std, adv], fit: 1, stock};
}
/* the slots a fitting has, for the plan and the menus: [{slot, cat, mount}] */
function slots(f) {
	const FR = FRAMES[f.frame.id], out = [{slot: 'frame', cat: 'frame'}];
	for (const c of CORES) out.push({slot: 'core.' + c, cat: 'core', core: c});
	for (let i = 0; i < FR.internal; i++) out.push({slot: 'internal.' + i, cat: 'internal'});
	for (let i = 0; i < FR.utility; i++) out.push({slot: 'utility.' + i, cat: 'utility'});
	for (const m of FR.mounts) { out.push({slot: 'mount.' + m, cat: 'weapon', mount: m}); if (f.optics && f.optics[m]) out.push({slot: 'optic.' + m, cat: 'optic', mount: m}) }
	return out;
}
const get = (f, slot) => { const [a, b] = slot.split('.'); return a == 'frame' ? f.frame : a == 'core' ? f.cores[b] : a == 'internal' ? f.internal[+b] : a == 'utility' ? f.utility[+b] : a == 'mount' ? f.mounts[b] : a == 'optic' ? (f.optics || {})[b] || null : null };
/* put an item (a reference, or null to empty an internal or utility slot) in a slot; a new frame keeps what still fits */
function put(f, slot, r) {
	const [a, b] = slot.split('.');
	if (a == 'frame') { if (!r || !FRAMES[r.id]) return f; const g = clean(Object.assign({}, f, {frame: r})); return g || f }
	const n = Object.assign({}, f, {cores: Object.assign({}, f.cores), internal: f.internal.slice(), utility: f.utility.slice(), mounts: Object.assign({}, f.mounts), optics: Object.assign({}, f.optics)});
	if (a == 'core') { if (r && r.id == b) n.cores[b] = r }
	else if (a == 'internal' || a == 'utility') { if (!r || (MODS[r.id] && MODS[r.id].cat == a)) n[a][+b] = r || null }
	else if (a == 'mount') { if (r && MODS[r.id] && MODS[r.id].mount == b) { n.mounts[b] = r;
		/* (another weapon: a Standard sight gives way to its own; one out of the stock moves over if it fits) */
		const o = n.optics[b], same = f.mounts[b] && f.mounts[b].id == r.id; n.optics = fitted(n.mounts, same || (o && o.tier != 'std') ? n.optics : Object.assign({}, n.optics, {[b]: null})) } }
	else if (a == 'optic') { if (r && f.mounts[b] && Ar.takes(f.mounts[b].id).includes(r.id)) n.optics[b] = r }
	return n;
}
/* what can go in a slot: the item ids */
function choices(f, slot) {
	const [a, b] = slot.split('.');
	if (a == 'frame') return Object.keys(FRAMES);
	if (a == 'core') return [b];
	if (a == 'optic') return f.mounts[b] ? Ar.takes(f.mounts[b].id) : [];
	if (a == 'mount') return Object.keys(MODS).filter(id => MODS[id].mount == b);
	return Object.keys(MODS).filter(id => MODS[id].cat == a);
}
/* the names a fitting's screens show (translated by the page) */
const NAMES = Object.assign({}, ...Object.values(FRAMES).map(x => ({[x.name]: 1})), ...Object.values(MODS).map(x => ({[x.name]: 1, [x.text]: 1})), ...Object.values(ROLES).map(x => ({[x.text]: 1})), ...Object.values(TIERS).map(x => ({[x.name]: 1})));
const RiftFpGear = {sold, ISSUE, TIERS, TIER_IDS, OPENS, SIZES, ROLES, FRAMES, MODS, CORES, NAMES, byId, makers, maker, makes, variant, ref, key, parseKey, refOk, K, price, opens, stockFit, refs, clean, derive, effective, clones, use, starting, slots, get, put, choices};
if (isNode) module.exports = RiftFpGear; else root.RiftFpGear = RiftFpGear;
})(typeof window != 'undefined' ? window : globalThis);
