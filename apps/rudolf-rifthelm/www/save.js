/* ===== Rifthelm: the save (gamekit keeps one JSON value per game: RG.save / RG.load).
   Version 2 holds where the player is (the star, by id and place; the day), the ship (its design, where it is and
   how it's moving, flight assist, the throttle, its fuel, each module's health), whether it's docked, the last port
   (where a lost ship is replaced), the route's destination, and the settings. Version 1 saves (from M1, always in
   the home system) still load.
   Version 3 adds the player (M3): origin, money in each currency, cargo and what it cost, reputation with every
   faction, lawfulness, bounties and any commission. Older saves load with a fresh player from the same origin.
   The player also carries (M4) the hull's health and ammunition, and the war missions in hand; saves without them
   load with a whole hull, full magazines and no missions. And (M5) the exploration record: systems charted,
   planets surveyed (first discoveries marked), what's been sold, and the names given. And (M5b) colonies and the
   haulage contracts on their way. And the Rift: a star there is saved like any other (its id starts "R:"), the
   blueprints may be Precursor ones, and P.rift remembers the first crossing.
   unpack() checks everything, and gives null for anything it can't trust (another version, a damaged file), so a
   bad save starts a new game instead of breaking one.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
/* 4: port ids (landing L2.1): the port docked at (at), and the last port's (lastPort.port); a version 3 save's are
   all the space port's, 'orbital' */
const VERSION = 4;
/* the galaxy a save was made in: 2 is 0.2.0's (4 million stars, twelve powers). A save from an older galaxy names
   stars and powers that are no longer there, so it keeps only its settings and a new game starts */
const GALAXY = 2;
const star = x => x && typeof x == 'object' && typeof x.id == 'string' && vec(x.p, 3) ? {id: x.id, p: x.p} : null;
/* a port's id: 'orbital' or 'surface:<world>:<kind>' (travel.js); anything else is the space port's */
const portId = x => typeof x == 'string' && /^(orbital|surface:[^:]+:[a-z]+)$/.test(x) ? x : 'orbital';
const withPort = (st, port) => st ? Object.assign(st, {port: portId(port)}) : null;
const num = x => typeof x == 'number' && isFinite(x);
const vec = (x, n) => Array.isArray(x) && x.length == n && x.every(num);

/* g: {power, port, ship (id), day, t, docked, pad, s (flight state), fa, throttle, fit (modules.js), settings} */
function pack(g) {
	const r = v => v.map(x => +x.toPrecision(15));
	const ref = (x, port) => x ? Object.assign({id: x.id, p: [x.x, x.y, x.z]}, port ? {port} : {}) : null;
	const out = {v: VERSION, galaxy: GALAXY, power: g.power, port: g.port || null, ship: g.ship, day: g.day, t: +g.t.toFixed(3), docked: !!g.docked, pad: g.pad || null, dry: g.docked ? !!g.dry : undefined,   /* (dry: docked at the port's drydock, its berth's number there: plan-rifthelm-drydock-sectors.md Part 1) */
		star: ref(g.star), at: g.docked ? g.at || 'orbital' : null, fuel: +(g.fuel == null ? 1 : g.fuel).toFixed(4), fuelU: num(g.fuelU) ? +Math.max(0, g.fuelU).toFixed(3) : undefined, lastPort: ref(g.lastPort, g.lastPortId || 'orbital'), routeTo: ref(g.routeTo),
		player: g.player ? packPlayer(g.player) : null,
		p: r(g.s.p), scale: 12, vel: r(g.s.v), q: r(g.s.q), w: r(g.s.w), fa: !!g.s.fa, throttle: +(+g.throttle || 0).toFixed(3),
		modules: Object.fromEntries(g.fit.modules.map(m => [m.id, +m.hp.toFixed(2)])),
		/* (0.3.6) the air in the life support's reserve (s), and a reboot under way (s left) */
		o2: g.fit.o2 != null && g.fit.o2 < g.fit.o2Max ? +g.fit.o2.toFixed(1) : undefined, reboot: g.fit.reboot > 0 ? +g.fit.reboot.toFixed(2) : undefined,
		/* landed (L1.2): the world, and the ship's place and heading in its turning axes */
		landed: g.landed ? {world: g.landed.world, dir: r(g.landed.dir), h: +g.landed.h.toFixed(3), f: r(g.landed.f), u: r(g.landed.u)} : undefined, gear: g.gear ? true : undefined,
		/* the settings (settings.js), kept clean */
		settings: St ? St.slim(St.sanitise(g.settings, null, I18 && I18.LANGS.map(l => l[0]))) : g.settings};
	/* (0.5.5) a pilot's save leaves out the galaxy's part (packGalaxy keeps it), before trimming to the budget */
	if (g.pilotOnly && out.player) for (const k of WORLD) delete out.player[k];
	return trim(out);
}
/* gamekit keeps a record up to RG.maxSave (256 KB on Rudolf OS 1.6.1, 6 MB from 1.6.2). A long game's records grow past that (every system charted, every asteroid
   chipped), so a save over the budget is trimmed, the least needed first: the asteroids mined longest ago (they
   only matter where you are), old war events, then systems and planets charted long ago whose data is already
   sold (they may be charted again). First discoveries and names are always kept. */
let BUDGET = 230 * 1024;
/* (0.5.8) a record's limit, as the desktop says (RG.maxSave: 256 KB on Rudolf OS 1.6.1, 6 MB from 1.6.2): each
   record is trimmed to nine tenths of it */
let MAXREC = 256 * 1024;
function setMax(n) { if (num(n) && n >= 64 * 1024) { MAXREC = Math.floor(n); BUDGET = Math.floor(n * 0.9) } return MAXREC }
function trim(out) {
	const size = () => JSON.stringify(out).length, P = out.player;
	if (!P || size() <= BUDGET) return out;
	P.mined = Object.fromEntries(Object.entries(P.mined || {}).slice(-1000)); P.warEvents = (P.warEvents || []).slice(-50);
	const X = P.explore = P.explore && Object.assign({}, P.explore);   /* (a copy: the game's own record stays whole) */
	if (X && size() > BUDGET) {
		X.sys = Object.assign({}, X.sys); X.sold = Object.assign({}, X.sold); X.pl = Object.assign({}, X.pl); if (X.seen) X.seen = Object.assign({}, X.seen);
		/* sold planets that weren't firsts, then sold systems, oldest first, in batches */
		const pls = Object.keys(X.pl).filter(k => X.pl[k].s && !X.pl[k].f), syss = Object.keys(X.sys).filter(k => X.sold[k]).sort((a, b) => X.sys[a] - X.sys[b]);
		while (size() > BUDGET && (pls.length || syss.length)) {
			if (pls.length) for (const k of pls.splice(0, 200)) delete X.pl[k];
			else for (const k of syss.splice(0, 200)) { delete X.sys[k]; delete X.sold[k]; if (X.seen) delete X.seen[k] }   /* (0.9.13: its bodies found go with it: charted again, they are found again) */
		}
	}
	if (size() > BUDGET && P.markets) P.markets = Object.fromEntries(Object.entries(P.markets).sort((a, b) => b[1].day - a[1].day).slice(0, 40));   /* (the latest ports traded at; the rest come back to their level by themselves) */
	if (size() > BUDGET) P.mined = {};
	return out;
}
/* the save checked against what this game knows: ships (ids), ports (class names), powers (how many) */
function unpack(raw, known) {
	/* a new game keeps the settings: the save is just them until the first real one */
	if (raw && typeof raw == 'object' && raw.settingsOnly) return {settings: St ? St.sanitise(raw.settings, null, I18 && I18.LANGS.map(l => l[0])) : raw.settings};
	if (!raw || typeof raw != 'object' || [1, 2, 3, 4].indexOf(raw.v) < 0) return null;
	if (raw.galaxy !== GALAXY) return {settings: St ? St.sanitise(raw.settings, null, I18 && I18.LANGS.map(l => l[0])) : raw.settings, oldGalaxy: true};
	const k = known || {};
	if (!Number.isInteger(raw.power) || raw.power < 0 || (k.powers && raw.power >= k.powers)) return null;
	if (raw.v == 1 ? typeof raw.port != 'string' : raw.port !== null && typeof raw.port != 'string') return null;
	if (raw.port !== null && k.ports && k.ports.indexOf(raw.port) < 0) return null;
	if (raw.v >= 2 && (!star(raw.star) || !(typeof raw.fuel == 'number' && raw.fuel >= 0 && raw.fuel <= 1))) return null;
	const player = raw.v >= 3 ? unpackPlayer(raw.player) : null;
	if (raw.v >= 3 && raw.player != null && !player) return null;   /* a player that is there must be sound */
	if (typeof raw.ship != 'string' || (k.ships && k.ships.indexOf(raw.ship) < 0)) return null;
	if (!num(raw.day) || !num(raw.t) || raw.t < 0) return null;
	if (!vec(raw.p, 3) || !vec(raw.vel, 3) || !vec(raw.q, 4) || !vec(raw.w, 3)) return null;
	const qn = Math.hypot(...raw.q); if (qn < 0.5 || qn > 1.5) return null;
	if (!raw.modules || typeof raw.modules != 'object' || Object.values(raw.modules).some(h => !num(h) || h < 0)) return null;
	const set = raw.settings || {};
	return {power: raw.power, port: raw.port, ship: raw.ship, day: raw.day, t: raw.t, docked: !!raw.docked, pad: Number.isInteger(raw.pad) ? raw.pad : null, dry: raw.docked && typeof raw.dry == 'boolean' ? raw.dry : null,   /* (null: a save from before it was kept) */
		star: raw.v >= 2 ? star(raw.star) : null, fuel: raw.v >= 2 ? raw.fuel : 1, fuelU: num(raw.fuelU) && raw.fuelU >= 0 ? raw.fuelU : null,   /* (0.9.1: cells; none before) */
		 at: raw.docked ? (raw.v >= 4 ? portId(raw.at) : 'orbital') : null, lastPort: raw.v >= 2 ? withPort(star(raw.lastPort), raw.v >= 4 && raw.lastPort ? raw.lastPort.port : null) : null, routeTo: raw.v >= 2 ? star(raw.routeTo) : null, version: raw.v, player,
		p: raw.scale == 12 ? raw.p : raw.p.map(x => x / 12), v: raw.vel, q: raw.q.map(c => c / qn), w: raw.w, fa: raw.fa !== false, throttle: num(raw.throttle) ? Math.max(-1, Math.min(1, raw.throttle)) : 0,
		modules: raw.modules, settings: St ? St.sanitise(set, null, I18 && I18.LANGS.map(l => l[0])) : set,
		landed: landed(raw.landed), gear: raw.gear === true,
		o2: num(raw.o2) && raw.o2 >= 0 ? raw.o2 : null, reboot: num(raw.reboot) && raw.reboot > 0 ? raw.reboot : null};
}
/* a landed ship's place, if it's sound (older saves have none) */
function landed(x) { return x && typeof x == 'object' && typeof x.world == 'string' && vec(x.dir, 3) && num(x.h) && x.h >= 0 && vec(x.f, 3) && vec(x.u, 3) ? {world: x.world, dir: x.dir, h: x.h, f: x.f, u: x.u} : null }
/* the player, compact: numbers rounded, empty entries dropped */
function packPlayer(P) {
	const r = (o, d) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v).map(([k, v]) => [k, +v.toFixed(d)]));
	return {origin: P.origin, species: P.species, wallet: r(P.wallet, 2), cargo: r(P.cargo, 0), cost: r(P.cost, 3), rep: r(P.rep, 2), start: r(P.start, 0), lawful: P.lawful || 0,
		bounties: r(P.bounties, 0), commission: P.commission || null, warEvents: (P.warEvents || []).slice(-200), ship: P.ship, stored: P.stored || [], contraband: P.contraband || undefined, cloak: P.cloak || undefined, artifacts: P.artifacts && P.artifacts.length ? P.artifacts : undefined, study: P.study || undefined, salvage: wreckRec(P.salvage), blueprints: P.blueprints || [], recycled: P.recycled || {}, day: P.day || 0,
		mined: P.mined || {}, charted: P.charted && Object.keys(P.charted).length ? P.charted : undefined, refinery: P.refinery || {}, refineFuel: P.refineFuel ? true : undefined, combat: P.combat || null, missions: (P.missions || []).filter(m => !m.done), workDone: P.workDone && P.workDone.length ? P.workDone.slice(-20) : undefined, explore: P.explore || null, story: story.pack(P.story),
		colonies: P.colonies || [], hauls: P.hauls || [], deposits: P.deposits && Object.keys(P.deposits).length ? P.deposits : undefined, rift: P.rift || null, insurance: P.insurance === undefined ? undefined : P.insurance, policeKills: (P.policeKills || []).slice(-60),
		/* (0.3.7) the ports' markets as your trades left them: {key: {day, s: {good: t}, d: {good: t}}} */
		markets: P.markets && Object.keys(P.markets).length ? P.markets : undefined,
		/* (0.3.8) ships kept in storage, where and in what state (hangar.js) */
		hangar: P.hangar && P.hangar.length ? P.hangar : undefined, hangarSeq: P.hangarSeq || undefined,
		/* (0.9.96) the pilot's own fleet carrier (carriers.js) */
		carrier: P.carrier || undefined,
		/* (0.5.6) the pilot's name, difficulty and Hardcore (career.js) */
		name: P.name || undefined, diff: P.diff || undefined, hc: P.hc || undefined,
		/* (docs/plan-rifthelm-prologue.md) the pilot's license, for one who came through the prologue: {day, harrow} */
		license: P.license || undefined,
		/* (0.9.61) the paints you own (paints.js; each ship's own paint is on it: ship.paint) */
		paints: P.paints && P.paints.length ? P.paints : undefined};
}
/* a place things are kept (hangar.js placeOf) */
const place = a => obj(a) && typeof a.star == 'string' && Array.isArray(a.p) && a.p.length == 3 && a.p.every(num) && typeof a.port == 'string' && typeof a.name == 'string';
const numMap = o => o && typeof o == 'object' && !Array.isArray(o) && Object.values(o).every(num);
function unpackPlayer0(x) {
	if (!x || typeof x != 'object' || typeof x.origin != 'string' || !numMap(x.wallet) || !numMap(x.cargo) || !numMap(x.rep) || !x.ship || typeof x.ship.model != 'string') return null;
	if (Object.values(x.wallet).some(v => v < 0) || Object.values(x.cargo).some(v => v < 0 || !Number.isInteger(v))) return null;
	return {v: 1, origin: x.origin, species: x.species || '', wallet: Object.assign({}, x.wallet), cargo: Object.assign({}, x.cargo), cost: numMap(x.cost) ? Object.assign({}, x.cost) : {}, rep: Object.assign({}, x.rep),
		start: numMap(x.start) ? Object.assign({}, x.start) : {}, lawful: num(x.lawful) ? x.lawful : 0, bounties: numMap(x.bounties) ? Object.assign({}, x.bounties) : {}, commission: typeof x.commission == 'string' ? x.commission : null,
		warEvents: Array.isArray(x.warEvents) ? x.warEvents : [], ship: {model: x.ship.model, build: x.ship.build, sensors: x.ship.sensors, fit: shipFit(x.ship), paint: typeof x.ship.paint == 'string' && /^[a-z0-9-]{1,40}$/.test(x.ship.paint) ? x.ship.paint : undefined, paintPrev: typeof x.ship.paintPrev == 'string' && /^[a-z0-9-]{1,40}$/.test(x.ship.paintPrev) ? x.ship.paintPrev : undefined},
		paints: Array.isArray(x.paints) ? x.paints.filter(s => typeof s == 'string' && /^[a-z0-9-]{1,40}$/.test(s)).slice(0, 100) : [], day: num(x.day) ? x.day : 0, at: {},
		/* mining: tonnes taken from each asteroid, and the refinery's bins */
		mined: obj(x.mined) ? Object.fromEntries(Object.entries(x.mined).filter(([k, v]) => num(v) && v >= 0).slice(-3000)) : {},
		refinery: obj(x.refinery) ? Object.fromEntries(Object.entries(x.refinery).filter(([k, v]) => num(v) && v > 0 && v < 1)) : {},
		refineFuel: x.refineFuel === true ? true : undefined,   /* (0.9.1: the refinery's fuel mode) */
		/* (0.4.8) the belt sites charted with a resource scanner: {field id: 1} */
		charted: obj(x.charted) ? Object.fromEntries(Object.entries(x.charted).filter(([k, v]) => typeof k == 'string' && k.startsWith('belt:') && v === 1).slice(-500)) : {},
		/* recycling: the days of the latest modules each station took */
		recycled: obj(x.recycled) ? Object.fromEntries(Object.entries(x.recycled).filter(([k, v]) => Array.isArray(v) && v.every(num)).slice(-200)) : {},
		/* (L4.3) the ruins' finds (artifacts.js) and the devices studied */
		artifacts: Array.isArray(x.artifacts) ? x.artifacts.filter(a => obj(a) && ['chart', 'inscription', 'device', 'relic', 'lodestone'].includes(a.k) && typeof a.s == 'string' && a.s.length <= 160 && typeof a.n == 'string' && a.n.length <= 4 && typeof a.w == 'string' && a.w.length <= 80
			&& (a.h === null || typeof a.h == 'string') && num(a.v) && a.v >= 0 && a.v <= 1e6 && (a.r === 0 || a.r === 1) && (a.m === undefined || (Array.isArray(a.m) && a.m.length <= 3 && a.m.every(v => typeof v == 'string' && v.length <= 60)))
			&& (a.p === undefined || a.p === 1) && (a.a === undefined || (typeof a.a == 'string' && a.a.length <= 60))).slice(0, 64) : [],   /* (L4.5: p a Precursor find, a the anchorage its chart names) */
		study: Number.isInteger(x.study) && x.study >= 0 && x.study <= 64 ? x.study : 0,
		/* (L4.6) crash sites found, ships seen to fall, recorders and data cores in hand (wrecksites.js) */
		salvage: wreckRec(x.salvage),
		/* alien blueprints found in ruins */
		blueprints: Array.isArray(x.blueprints) ? x.blueprints.filter(b => obj(b) && num(b.size) && (b.id == 'alien' || b.id == 'phaser' || (b.id == 'precursor' && O && O.PRECURSOR_MODS.includes(b.mod)) || (b.id == 'hull' && typeof b.hull == 'string' && S0 && S0.hull(b.hull) && S0.hull(b.hull).precursor))).slice(0, 30) : [],
		/* the Rift: whether you've been (and the Maw's side you're on comes back with the star) */
		/* the days police ships were destroyed (the Interstellar Marshals count them) */
		policeKills: Array.isArray(x.policeKills) ? x.policeKills.filter(num).slice(-60) : [],
		markets: obj(x.markets) ? Object.fromEntries(Object.entries(x.markets).filter(([k, v]) => obj(v) && num(v.day) && numMap(v.s || {}) && numMap(v.d || {})).slice(-300).map(([k, v]) => [k, {day: v.day, s: Object.assign({}, v.s), d: Object.assign({}, v.d)}])) : {},
		rift: obj(x.rift) ? {first: num(x.rift.first) ? x.rift.first : null, crossings: num(x.rift.crossings) ? x.rift.crossings : 0} : null,
		/* modules in storage (bought, taken out, or found) */
		/* (0.3.8: each kept where it was left, or on its way: a place and a day; older saves' have none, and the next
		   port docked at takes them in) */
		/* (0.5.9) the Precursor cloaking device is theirs (cloak.js): when it was given */
		cloak: obj(x.cloak) && num(x.cloak.day) ? {day: x.cloak.day} : undefined,
		/* (0.5.7) what was bought from the Contraband Merchant this week (contraband.js) */
		contraband: obj(x.contraband) && num(x.contraband.w) && Array.isArray(x.contraband.got) ? {w: x.contraband.w, got: x.contraband.got.filter(k => typeof k == 'string' && k.length <= 80).slice(0, 60)} : undefined,
		stored: Array.isArray(x.stored) ? x.stored.filter(m => obj(m) && O && O.CAT[m.id] && O.GRADE[m.grade] && (m.at === undefined || place(m.at))).slice(0, 120).map(O.trim) : [],
		hangar: Array.isArray(x.hangar) ? x.hangar.filter(h => obj(h) && obj(h.ship) && typeof h.ship.model == 'string' && place(h.at) && numMap(h.modules || {}) && numMap(h.cargo || {}) && numMap(h.cost || {}) && (h.fuel == null || num(h.fuel))).slice(0, 20)
			.map(h => Object.assign({}, h, {ship: Object.assign({}, h.ship, {fit: shipFit(h.ship)})})) : [],
		hangarSeq: num(x.hangarSeq) ? x.hangarSeq : 0,
		carrier: Cr && x.carrier ? Cr.clean(x.carrier) : null,   /* (0.9.96; absent in older saves: none) */
		turretMode: ['manual', 'auto', 'forward'].includes(x.turretMode) ? x.turretMode : 'manual',   /* (0.7.9: turrets' mode, set from the radial menu) */
		/* M4: the hull's health and ammunition carried over; war missions in hand */
		combat: x.combat && typeof x.combat == 'object' && num(x.combat.hull) ? x.combat : null,
		/* M5: what you've charted, surveyed, sold and named */
		explore: cleanExplore(x.explore),
		story: story.unpack(x.story),   /* (M6.3, docs/plan-rifthelm-core.md: the Core's story; an older save has none) */
		/* (0.4.9) the deposits the ground scan found: {id: {star, body, res, tons}} */
		deposits: obj(x.deposits) ? Object.fromEntries(Object.entries(x.deposits).filter(([k, v]) => /^dep:/.test(k) && obj(v) && typeof v.star == 'string' && typeof v.body == 'string' && typeof v.res == 'string' && num(v.tons) && v.tons > 0).map(([k, v]) => [k, {star: v.star, body: v.body, res: v.res, tons: v.tons, dir: Array.isArray(v.dir) && v.dir.length == 3 && v.dir.every(num) ? v.dir : undefined}]).slice(-600)) : {},
		/* M5b: colonies and haulage contracts */
		colonies: Array.isArray(x.colonies) ? x.colonies.filter(c => obj(c) && typeof c.id == 'string' && obj(c.star) && Array.isArray(c.star.at) && obj(c.need) && obj(c.got) && typeof c.stage == 'string') : [],
		/* the ship's insurance (insurance.js): a policy, or none (null: cancelled); absent in older saves, which get
		   the starter's cover when the game next looks */
		license: obj(x.license) && num(x.license.day) ? {day: x.license.day, harrow: x.license.harrow === true} : undefined,
		insurance: x.insurance === null ? null : obj(x.insurance) && typeof x.insurance.provider == 'string' && typeof x.insurance.code == 'string' && num(x.insurance.paidTo) && num(x.insurance.owed) && x.insurance.owed >= 0 ? {provider: x.insurance.provider, code: x.insurance.code, since: num(x.insurance.since) ? x.insurance.since : 0, paidTo: x.insurance.paidTo, owed: x.insurance.owed} : undefined,
		hauls: Array.isArray(x.hauls) ? x.hauls.filter(h => obj(h) && typeof h.colony == 'string' && num(h.tons) && num(h.eta)) : [],
		missions: Array.isArray(x.missions) ? x.missions.filter(m => m && typeof m.id == 'string' && m.star && typeof m.star.id == 'string' && Array.isArray(m.star.at) && num(m.due)) : [],
		...(Array.isArray(x.workDone) && x.workDone.length ? {workDone: x.workDone.filter(i => typeof i == 'string' && i.length < 140).slice(-20)} : null)};   /* (wastework.js: what was paid for today) */
}
/* (0.5.6) unpackPlayer's pilot with their name, difficulty and Hardcore checked (career.js); older saves: Pilot, no Hardcore */
const unpackPlayer = x => { const P = unpackPlayer0(x); return P && Ca ? Ca.unpack(x, P) : P };
const obj = o => o && typeof o == 'object' && !Array.isArray(o);
/* (M6.3) the story's state as the save keeps it (story.js pack and clean); kept as it is where story.js isn't loaded */
/* (L4.6) the crash sites' record, checked by its own model; Flashpoint's page, which has no such model, keeps it as it is */
const wreckRec = o => {
	const N = typeof module != 'undefined', W = N ? require('./wrecksites.js') : (typeof window != 'undefined' ? window.RiftWrecks : null), Sa = N ? require('./salvage.js') : (typeof window != 'undefined' ? window.RiftSalvage : null);
	if (o == null) return undefined; if (!W || !Sa) return o; const x = Object.assign({}, W.clean(o), Sa.clean(o)); return Object.keys(x).length ? x : undefined;   /* (and the pilot's own wrecks and escape pods: salvage.js) */
};
const Sy = () => typeof module != 'undefined' ? require('./story.js') : (typeof window != 'undefined' ? window.RiftStory : null);
const story = {pack: s => { const Y = Sy(); return s == null ? undefined : Y ? Y.pack(s) : s }, unpack: s => { const Y = Sy(); return s == null ? undefined : Y ? Y.clean(s) || undefined : s }};
const O = typeof module != 'undefined' ? require('./outfit.js') : (typeof window != 'undefined' ? window.RiftOutfit : null);
const S0 = typeof module != 'undefined' ? require('./ships.js') : (typeof window != 'undefined' ? window.RiftShips : null);
const St = typeof module != 'undefined' ? require('./settings.js') : (typeof window != 'undefined' ? window.RiftSettings : null);
const I18 = typeof module != 'undefined' ? require('./i18n.js') : (typeof window != 'undefined' ? window.RiftI18n : null);
const Ca = typeof module != 'undefined' ? require('./career.js') : (typeof window != 'undefined' ? window.RiftCareer : null);
const Cr = typeof module != 'undefined' ? require('./carriers.js') : (typeof window != 'undefined' ? window.RiftCarriers : null);   /* (0.9.96) */
/* the ship's fit, if it's a valid fit for that hull (else the stock fit is used on load) */
/* (0.7.9) a fit from before its hull's hardpoints changed is moved onto the new ones (outfit.js reslot); what found no
   place rides along as fit.left, refunded when the game loads */
function shipFit(sh) {
	const hull = S0 && (S0.hull ? S0.hull(sh.model) : S0.ships().find(s => s.id == sh.model)); if (!hull || !O) return null;
	if (O.valid(hull, sh.fit)) return O.trimFit(sh.fit);   /* (an artificer's steps beyond what a module takes are brought down) */
	const r = O.reslot && O.reslot(hull, sh.fit); if (!r) return null;
	const f = O.trimFit(r.fit); if (r.left.length) f.left = r.left;
	return f;
}
function exploreOk(e) {
	return obj(e) && obj(e.sys) && obj(e.pl) && obj(e.sold) && obj(e.names) && Object.values(e.sys).every(num) && Object.values(e.pl).every(obj)
		&& Object.values(e.names).every(n => typeof n == 'string' && n.length <= 24) && (e.land === undefined || (obj(e.land) && Object.values(e.land).every(obj)))   /* (landings: L1.4; older saves have none) */
		&& (e.found === undefined || (obj(e.found) && Object.values(e.found).every(num)))   /* (lone surface ports found: L2.2) */
		&& (e.seen === undefined || (obj(e.seen) && Object.values(e.seen).every(v => v === 1 || (Array.isArray(v) && v.length <= 256 && v.every(n => typeof n == 'string' && n.length <= 80)))));   /* (0.9.13: bodies found) */
}
/* (L4.2) the sites' records: any entry that isn't sound is dropped (the rest of the record kept) */
const siteOk = v => obj(v) && num(v.d) && Number.isInteger(v.b) && v.b >= 0 && v.b < 1 << 20 && num(v.s) && v.s >= 0 && (v.f === 0 || v.f === 1) && ['field', 'outlier', 'precursor', 'hulk', 'wreck'].includes(v.k)
	&& (v.w === undefined || (Number.isInteger(v.w) && v.w >= 0 && v.w < 16 && Number.isInteger(v.ws)))   /* (L4.2b: the wardens down, w, in season ws) */
	&& [v.c, v.u].every(x => x === undefined || (Number.isInteger(x) && x >= 0 && x < 128));   /* (L4.4: the pits open, c, and their undercrofts surveyed, u) */
function cleanExplore(e) {
	if (!exploreOk(e)) return null;
	/* (0.9.13) an older save has no bodies found: every system it charted counts as found whole (explore.js) */
	if (e.seen === undefined) { e.seen = {}; for (const id in e.sys) e.seen[id] = 1 }
	if (e.site !== undefined) e.site = obj(e.site) ? Object.fromEntries(Object.entries(e.site).filter(([k, v]) => typeof k == 'string' && k.length <= 160 && siteOk(v))) : {};
	/* (M6.1) the Core's chart packs held: {pack id: day bought}; anything else there is dropped */
	if (e.charts !== undefined) e.charts = obj(e.charts) ? Object.fromEntries(Object.entries(e.charts).filter(([k, v]) => /^cp:-?\d{1,3}:-?\d{1,3}:-?\d{1,3}$/.test(k) && num(v)).slice(0, 2000)) : {};
	/* (yards.js) the ship graveyards visited and the rumours of others bought */
	const Y = typeof module != 'undefined' ? require('./yards.js') : window.RiftYards; for (const k of ['yards', 'rumours']) if (e[k] !== undefined) e[k] = Y ? Y.clean(e[k]) : obj(e[k]) ? e[k] : {};
	return e;
}
/* put saved module health back on a fresh fit (unknown modules are ignored; health never above the pool) */
function restoreModules(fit, saved) {
	for (const m of fit.modules) if (saved && typeof saved[m.id] == 'number') m.hp = Math.max(0, Math.min(m.max, saved[m.id]));
	return fit;
}

/* ================= (0.5.5) one galaxy, up to six pilots (docs/plan-rifthelm-pilots.md, P1) =================
   The game kit keeps three kinds of value for a Rudolf OS account: the game's own (RG.load()), now just the
   settings; 'galaxy', the galaxy every pilot shares; and 'pilot-1' to 'pilot-6', a pilot each, packed as a save was
   before (pack()) but without the galaxy's part. What is the galaxy's:
     markets   the ports' markets as trades left them        mined      tonnes taken from each asteroid
     warEvents what pilots did in the wars                     colonies   every pilot's colonies, each with its owner
     firsts    first surveys and landings, by whom            names      the names given to worlds
   and the galaxy's day. Everything else is the pilot's. A pilot is known by an id (p1, p2...), never by its slot, so
   a new pilot in an old one's slot doesn't inherit what the old one left in the galaxy. */
const SLOTS = 6, GV = 1;
const WORLD = ['markets', 'mined', 'warEvents', 'colonies', 'defence', 'raids'];
/* a new galaxy */
/* (Flashpoint, plan Part 0) the galaxy also holds the mercenaries' six slots (mercs: their summaries, as slots holds the
   pilots'; known by ids m1, m2..., counted by mseq as seq counts the pilots'; mcur the one played last), a revision
   (rev, one more at each save, so a game open beside another can tell that the record moved), and the assaults
   (world.assaults, plan Part 5; the last 40), and (Flashpoint 0.4.0) the mercenaries' black-market listings
   (world.listings, flashpoint/fp-market.js). A galaxy saved before them loads with none */
const newGalaxy = day => ({gv: GV, galaxy: GALAXY, day: num(day) ? day : 0, seq: 0, cur: null, slots: Array(SLOTS).fill(null), mseq: 0, mcur: null, mercs: Array(SLOTS).fill(null), rev: 0,
	world: {markets: {}, mined: {}, warEvents: [], colonies: [], firsts: {pl: {}, land: {}, site: {}}, names: {}, assaults: [], listings: [], defence: [], raids: []}});
/* a slot's summary, shown on the pilots' screen: from the game's state (g as pack() takes it, with the origin's
   names given by the caller) */
function summary(id, g, names) {
	const P = g.player || {}, w = P.wallet || {};
	return {id, name: P.name || '', diff: P.diff || 'pilot', hc: P.hc || 'none', origin: P.origin, power: g.power, ship: P.ship && P.ship.model, star: g.star ? g.star.name || g.star.id : null, starId: g.star ? g.star.id : null, docked: !!g.docked,
		cash: names && names.code ? {code: names.code, n: Math.round(w[names.code] || 0)} : null, day: Math.floor(g.day || 0), origName: names && names.origin || null, shipName: names && names.ship || null};
}
const slotOk = x => x === null || (obj(x) && typeof x.id == 'string' && /^p[0-9]{1,6}$/.test(x.id) && typeof x.origin == 'string');
const mercOk = x => x === null || (obj(x) && typeof x.id == 'string' && /^m[0-9]{1,6}$/.test(x.id) && typeof x.origin == 'string');
const assaultOk = x => obj(x) && typeof x.id == 'string' && x.id.length <= 64;
/* (Flashpoint 0.4.0) a black-market listing: whose, what, its price, its days and how it stands */
const LISTED = ['open', 'sold', 'done'];
const listingOk = x => obj(x) && typeof x.id == 'string' && /^m[0-9]{1,6}:[0-9]{1,6}$/.test(x.id) && x.by === x.id.split(':')[0] && typeof x.name == 'string' && x.name.length <= 24 && typeof x.key == 'string' && x.key.length <= 64
	&& num(x.price) && x.price >= 1 && x.price <= 1e9 && typeof x.code == 'string' && x.code.length <= 8 && num(x.day) && num(x.until) && LISTED.includes(x.st);
const listingsOf = a => Array.isArray(a) ? a.filter(listingOk).slice(-400) : [];
const cnt = v => Number.isInteger(v) && v >= 0 ? v : 0;
/* (0.9.46) the colonies' ground defences (Flashpoint's security contracts, colonies.js treasury): each {id, col (the colony),
   day, n (raiders), won, su (paid from its treasury)}, appended by Flashpoint, merged by id; the last 200 */
const defenceOk = e => obj(e) && typeof e.id == 'string' && e.id.length <= 64 && typeof e.col == 'string' && e.col.length <= 64 && num(e.day) && num(e.n) && typeof e.won == 'boolean' && num(e.su) && e.su >= 0;
const defenceOf = x => Array.isArray(x) ? x.filter(defenceOk).slice(-200) : [];
/* (0.9.81, Flashpoint plan Part 5 item 11) the colonies' raids fought from the air (raids.js airOk's shape: {id, col, day, n, won,
   got}), appended by Rifthelm, read by Flashpoint, merged by id; the last 200 */
const raidOk = e => obj(e) && typeof e.id == 'string' && e.id.length <= 80 && typeof e.col == 'string' && e.col.length <= 64 && num(e.day) && num(e.n) && e.n >= 0 && e.n <= 8 && typeof e.won == 'boolean'
	&& (e.got === undefined || (Array.isArray(e.got) && e.got.length <= 4 && e.got.every(g => obj(g) && typeof g.good == 'string' && g.good.length <= 40 && num(g.tons) && g.tons >= 0)));
const raidsOf = x => Array.isArray(x) ? x.filter(raidOk).slice(-200) : [];
const byId = (a, b) => { const m = new Map(a.map(x => [x.id, x])); for (const x of b) if (!m.has(x.id)) m.set(x.id, x); return [...m.values()].sort((x, y) => x.day - y.day).slice(-200) };
function unpackGalaxy(raw) {
	if (!obj(raw) || raw.gv !== GV || raw.galaxy !== GALAXY || !num(raw.day) || !Number.isInteger(raw.seq) || raw.seq < 0 || !Array.isArray(raw.slots) || !obj(raw.world)) return null;
	const W = raw.world, slots = Array(SLOTS).fill(null).map((_, i) => slotOk(raw.slots[i]) ? raw.slots[i] : null);
	const fm = o => obj(o) ? Object.fromEntries(Object.entries(o).filter(([k, v]) => typeof v == 'string' && /^p[0-9]{1,6}$/.test(v))) : {};
	const mercs = Array(SLOTS).fill(null).map((_, i) => Array.isArray(raw.mercs) && mercOk(raw.mercs[i]) ? raw.mercs[i] : null);
	return {gv: GV, galaxy: GALAXY, day: raw.day, seq: raw.seq, cur: Number.isInteger(raw.cur) && raw.cur >= 0 && raw.cur < SLOTS && slots[raw.cur] ? raw.cur : null, slots,
		mseq: cnt(raw.mseq), mcur: Number.isInteger(raw.mcur) && raw.mcur >= 0 && raw.mcur < SLOTS && mercs[raw.mcur] ? raw.mcur : null, mercs, rev: cnt(raw.rev),
		world: {markets: obj(W.markets) ? W.markets : {}, mined: obj(W.mined) ? W.mined : {}, warEvents: Array.isArray(W.warEvents) ? W.warEvents.slice(-200) : [],
			colonies: Array.isArray(W.colonies) ? W.colonies.filter(c => obj(c) && typeof c.id == 'string' && typeof c.owner == 'string' && obj(c.star) && typeof c.stage == 'string') : [],
			firsts: {pl: fm(W.firsts && W.firsts.pl), land: fm(W.firsts && W.firsts.land), site: fm(W.firsts && W.firsts.site)}, names: obj(W.names) ? Object.fromEntries(Object.entries(W.names).filter(([k, v]) => typeof v == 'string' && v.length <= 24)) : {},
				assaults: Array.isArray(W.assaults) ? W.assaults.filter(assaultOk).slice(-40) : [], listings: listingsOf(W.listings), defence: defenceOf(W.defence), raids: raidsOf(W.raids)}};
}
/* the galaxy as saved: the world's part of the pilot playing now (id) put into it; trimmed to the budget */
function packGalaxy(gal, P, id, day) {
	const W = gal.world, out = {gv: GV, galaxy: GALAXY, day: Math.max(gal.day || 0, Math.floor(day || 0)), seq: gal.seq, cur: gal.cur, slots: gal.slots,
		mseq: gal.mseq || 0, mcur: gal.mcur == null ? null : gal.mcur, mercs: gal.mercs || Array(SLOTS).fill(null), rev: gal.rev || 0, world: Object.assign({assaults: [], listings: [], defence: [], raids: []}, W)};
	const w = out.world;
	if (P) {
		w.markets = P.markets || {}; w.mined = P.mined || {}; w.warEvents = (P.warEvents || []).slice(-200);
		w.colonies = (P.others || []).map(c => Object.assign({}, c, {foreign: undefined})).concat((P.colonies || []).map(c => Object.assign({}, c, {owner: id})));
		const X = P.explore, f = {pl: Object.assign({}, W.firsts.pl), land: Object.assign({}, W.firsts.land), site: Object.assign({}, W.firsts.site || {})};
		if (X) { for (const t of ['pl', 'land', 'site']) for (const k in X[t] || {}) if (X[t][k].f && !f[t][k]) f[t][k] = id }   /* (site: L4.2) */
		w.firsts = f; w.names = Object.assign({}, W.names, X && X.names || {});
	}
	/* the budget: mined asteroids, then markets, then war events (first discoveries, names and colonies are kept, in
	   their own records: split). (0.5.8) Measured on the head's part */
	const size = () => JSON.stringify({gv: out.gv, slots: out.slots, mercs: out.mercs, world: {markets: w.markets, mined: w.mined, warEvents: w.warEvents, assaults: w.assaults, listings: w.listings}}).length;
	if (size() > BUDGET) w.mined = Object.fromEntries(Object.entries(w.mined).slice(-1000));
	if (size() > BUDGET) w.markets = Object.fromEntries(Object.entries(w.markets).sort((a, b) => b[1].day - a[1].day).slice(0, 40));
	if (size() > BUDGET) w.warEvents = w.warEvents.slice(-50);
	if (size() > BUDGET) w.mined = {};
	return out;
}
/* a pilot's save (pack()'s value) without the galaxy's part */
function pilotOnly(packed) {
	const out = Object.assign({}, packed); if (!out.player) return out;
	const P = out.player = Object.assign({}, out.player); for (const k of WORLD) delete P[k];
	return out;
}
/* the galaxy's part put into a pilot just unpacked (unpackPlayer's P), for the pilot id: their colonies, the others'
   (P.others, not saved with the pilot), the shared records, the firsts others made (X.taken: their first surveys
   and landings aren't this pilot's to have), and every name given */
function joinGalaxy(P, gal, id) {
	const W = gal.world;
	P.markets = W.markets; P.mined = W.mined; P.warEvents = W.warEvents.slice(); P.defence = (W.defence || []).slice();   /* (0.9.46: read only: Flashpoint writes them) */
	P.raids = (W.raids || []).slice();   /* (0.9.81: written by the flight screen into the galaxy's record and here) */
	P.colonies = W.colonies.filter(c => c.owner == id).map(c => { const x = Object.assign({}, c); delete x.owner; return x });
	P.others = W.colonies.filter(c => c.owner != id).map(c => Object.assign({}, c, {foreign: true}));
	const X = P.explore = P.explore || {sys: {}, pl: {}, sold: {}, names: {}};   /* (explore.js record()'s shape) */
	{
		X.names = Object.assign({}, W.names, X.names || {});
		Object.defineProperty(X, 'taken', {value: Object.fromEntries(['pl', 'land', 'site'].map(t => [t, Object.fromEntries(Object.entries(W.firsts[t] || {}).filter(([k, v]) => v != id))])), enumerable: false, writable: true, configurable: true});   /* (site: L4.2) */
	}
	return P;
}
/* the days that passed in the galaxy while this pilot wasn't playing: their own deadlines move on by as much, so a
   pilot's missions, deliveries, insurance, things on their way and colonies' seasons count only the pilot's own time */
function shiftDays(P, d) {
	if (!num(d) || d === 0) return P;   /* (0.6.1: either way: a wing's guest moves onto the host's day and back) */
	const add = (o, k) => { if (o && num(o[k])) o[k] += d };
	for (const m of P.missions || []) add(m, 'due');
	for (const h of P.hauls || []) add(h, 'eta');
	if (P.insurance) add(P.insurance, 'paidTo');
	for (const x of P.stored || []) add(x, 'ready');
	for (const x of P.hangar || []) add(x, 'ready');
	if (P.carrier) { add(P.carrier, 'bought'); for (const k of Object.keys(P.carrier.services || {})) add(P.carrier.services, k); add(P.carrier, 'ready'); if (P.carrier.move) add(P.carrier.move, 'at') }   /* (0.9.96; its orders and its drive's rest too: a crossing's five days are the pilot's own) */
	for (const c of P.colonies || []) { for (const k of ['claimed', 'beaconBy', 'beacon', 'due', 'opens', 'paid', 'last', 'grown']) add(c, k); if (c.carrier) add(c.carrier, 'until'); for (const b of c.builds || []) { add(b, 'started'); add(b, 'finished') } }
	P.policeKills = (P.policeKills || []).map(x => x + d);
	P.day = (P.day || 0) + d;
	return P;
}
/* an old save (one value, before 0.5.5): its pilot becomes p1 in slot 1 of a new galaxy holding its world */
function migrate(raw, names) {
	if (!obj(raw) || !raw.player || raw.settingsOnly) return null;
	const gal = newGalaxy(raw.day); gal.seq = 1; gal.cur = 0;
	const P = raw.player;
	gal.world.markets = obj(P.markets) ? P.markets : {}; gal.world.mined = obj(P.mined) ? P.mined : {}; gal.world.warEvents = Array.isArray(P.warEvents) ? P.warEvents.slice(-200) : [];
	gal.world.colonies = (Array.isArray(P.colonies) ? P.colonies : []).map(c => Object.assign({}, c, {owner: 'p1'}));
	const X = P.explore; if (obj(X)) { for (const t of ['pl', 'land', 'site']) for (const k in X[t] || {}) if (X[t][k] && X[t][k].f) gal.world.firsts[t][k] = 'p1'; gal.world.names = Object.assign({}, X.names || {}) }
	const st = raw.star ? {id: raw.star.id, name: names && names.star || raw.star.id} : null;
	gal.slots[0] = summary('p1', {player: P, power: raw.power, star: st, docked: raw.docked, day: raw.day}, names);
	return {galaxy: gal, pilot: pilotOnly(raw), settings: raw.settings};
}

/* ================= (0.5.8) the galaxy over several records (docs/plan-rifthelm-pilots.md, P2b) =================
   What can be trimmed (markets, mined asteroids, war events) stays in the head, 'galaxy'. What's kept for good
   (colonies, first discoveries, names) goes into nine parts, 'galaxy-1' to 'galaxy-9', by region: a star's coarse
   sector picks its part, so a stretch of play mostly changes one part, and only the parts that changed are written.
   Ten records in all: at 6 MB a record, 60 MB, the owner's limit; a warning from 80% (48 MB). Colonies are kept
   short (KEYS), losslessly but for star positions (to 0.0001 pc). */
const PARTS = 9;
const fnv = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 };
/* the part a star (or a key "star|world") belongs to: its sector's block of 4 x 4 x 4 sectors */
function regionOf(key) {
	const id = String(key).split('|')[0], m = /^(-?\d+),(-?\d+),(-?\d+)/.exec(id);
	return fnv(m ? [+m[1], +m[2], +m[3]].map(v => Math.floor(v / 4)).join(',') : id) % PARTS;
}
const KEYS = {id: 'i', star: 's', sponsor: 'S', independent: 'I', war: 'w', key: 'k', port: 'p', world: 'W', stage: 't', claimed: 'c', beaconBy: 'b', due: 'd', need: 'n', got: 'g',
	fee: 'f', currency: 'C', owner: 'o', opens: 'O', paid: 'P', last: 'l', pop: 'q', builds: 'B', points: 'x', carrier: 'r', site: 'z', scrip: 'h', low: 'L', grown: 'G', beacon: 'e',
	coming: 'm', contested: 'T', orphan: 'N', why: 'y'};
const UNKEYS = Object.fromEntries(Object.entries(KEYS).map(([a, b]) => [b, a]));
const r4 = v => Math.round(v * 1e4) / 1e4;
/* a finished colony's build records (what it needed and got, its deadlines and fee) are done with: not kept */
const DONE_DROP = new Set(['need', 'got', 'coming', 'beaconBy', 'due', 'claimed', 'fee', 'currency']);
function encColony(c) {
	const o = {}, done = c.stage == 'done';
	for (const [k, v] of Object.entries(c)) {
		if (v === undefined || k == 'foreign' || (done && DONE_DROP.has(k))) continue;
		let x = v;
		if (k == 'star' && obj(v)) { const at = Array.isArray(v.at) && v.at.length == 3 && v.at.every(num) ? v.at.map(r4) : v.at; x = v.id === c.id && Object.keys(v).every(q => q == 'id' || q == 'name' || q == 'at') ? [v.name, at] : Object.assign({}, v, {at}) }
		o[KEYS[k] || '+' + k] = x;
	}
	return o;
}
function decColony(o) {
	const c = {};
	for (const [k, v] of Object.entries(o)) { const key = k[0] == '+' ? k.slice(1) : UNKEYS[k]; if (key) c[key] = v }
	if (Array.isArray(c.star)) c.star = {id: c.id, name: c.star[0], at: c.star[1]};
	if (c.stage == 'done') { if (!c.need) c.need = {}; if (!c.got) c.got = {} }
	return c;
}
/* a packed galaxy (packGalaxy's) as the head and its parts */
function split(packed) {
	const W = packed.world || {}, head = Object.assign({}, packed, {parts: PARTS, world: {markets: W.markets || {}, mined: W.mined || {}, warEvents: W.warEvents || [], assaults: W.assaults || [], listings: W.listings || []}});
	const parts = Array.from({length: PARTS}, () => ({gp: 1, colonies: [], firsts: {pl: {}, land: {}, site: {}}, names: {}}));
	for (const c of W.colonies || []) parts[regionOf((c.star && c.star.id) || c.id)].colonies.push(encColony(c));
	for (const t of ['pl', 'land', 'site']) for (const [k, v] of Object.entries((W.firsts || {})[t] || {})) parts[regionOf(k)].firsts[t][k] = v;
	for (const [k, v] of Object.entries(W.names || {})) parts[regionOf(k)].names[k] = v;
	return {head, parts};
}
/* the head and its parts (as loaded; a missing part is empty) as one packed galaxy, for unpackGalaxy */
function merge(head, parts) {
	if (!obj(head) || !num(head.parts)) return head;
	const w = Object.assign({}, head.world || {}, {colonies: [], firsts: {pl: {}, land: {}, site: {}}, names: {}});
	for (const p of parts || []) {
		if (!obj(p) || p.gp !== 1) continue;
		if (Array.isArray(p.colonies)) for (const o of p.colonies) if (obj(o)) w.colonies.push(decColony(o));
		for (const t of ['pl', 'land', 'site']) Object.assign(w.firsts[t], obj(p.firsts) && obj(p.firsts[t]) ? p.firsts[t] : {});
		Object.assign(w.names, obj(p.names) ? p.names : {});
	}
	const out = Object.assign({}, head, {world: w}); delete out.parts;
	return out;
}
/* how full the galaxy's records are: bytes, the limit (ten records), the largest record against one record's limit */
function fullness(sp) {
	const sizes = [sp.head, ...sp.parts].map(x => JSON.stringify(x).length), total = sizes.reduce((a, b) => a + b, 0), cap = MAXREC * (PARTS + 1);
	return {total, cap, share: total / cap, biggest: Math.max(...sizes) / MAXREC, warn: total >= 0.8 * cap || Math.max(...sizes) >= 0.9 * MAXREC};
}

/* (0.5.6) a pilot gone (lost on Hardcore, or deleted): their colonies stay in the galaxy, independent, nobody's */
function orphan(gal, id) { for (const c of gal.world.colonies) if (c.owner == id) { c.owner = ''; c.orphan = true } return gal }

/* ================= (Flashpoint, plan Part 0, item 4) both games open at once =================
   Rifthelm and Flashpoint may be open in two windows, each with the galaxy as it loaded it. A game that finds the
   record's revision moved since it loaded reads it again and merges before saving, so neither undoes the other.
   mine and theirs are packed galaxies (packGalaxy's, or merge()'s); me says whose save this is: {pilot: id} from
   Rifthelm, {merc: id} from Flashpoint. Theirs is the newer record, so it wins wherever this game didn't make the
   thing itself:
     day        the later of the two                       seq, mseq  the larger (ids are never handed out twice)
     slots      ours (the pilot saving) from mine, the rest from theirs; mercs the same for the mercenary saving
     cur, mcur  the saving game's own from mine, the other game's from theirs
     warEvents  every event of both: by id where one has an id (a ground battle's), otherwise as many of each as the
                side with more of them holds (events without ids are only ever added), in the order of their days
     assaults   by id; where both have one (Rifthelm 0.9.21, Part 5's assaults): a settled one over one still open, else
                the one with more of the fighting in its log (0.9.28: as long, the one worn further), theirs on a tie; and while it is open, what both games'
                people did in its orbit (0.9.25: pushes by id, the one summed from more of them)
     listings   by id (Flashpoint 0.4.0's black market): the one further on (open, sold, done), theirs on a tie
     colonies   by id: the saving pilot's own from mine, everyone else's from theirs (kept from mine if theirs lacks it)
     markets    by port, the one traded later; mined: by asteroid, the more taken
     firsts     the first recorded stands (theirs where both have one); names: both, ours where both named a thing */
const eventKey = e => e && e.id != null ? 'id:' + e.id : JSON.stringify([e.war, e.system, e.side, e.effort, e.day, e.ground || null]);
function mergeEvents(a, b) {
	const seen = new Map(), out = [];
	const take = list => { const n = new Map(); for (const e of list || []) { if (!obj(e)) continue; const k = eventKey(e); n.set(k, (n.get(k) || 0) + 1); if (n.get(k) > (seen.get(k) || 0)) { seen.set(k, n.get(k)); out.push(e) } } };
	take(b); take(a);
	return out.map((e, i) => [e, i]).sort((x, y) => ((x[0].day || 0) - (y[0].day || 0)) || x[1] - y[1]).map(x => x[0]).slice(-200);
}
const logLen = x => Array.isArray(x.log) ? x.log.length : 0;
/* (0.9.28) the hull an assault's log ends with, both ships': a visit's entry is brought up to date in place, and a hull
   only ever falls, so of two logs as long the one ending lower went on longer */
const logHull = x => { const e = logLen(x) ? x.log[x.log.length - 1] : null; return e && Array.isArray(e.h) ? e.h.reduce((t, v) => t + (num(v) ? v : 0), 0) : 2 };
const assaultNewer = (mine, theirs) => !mine ? theirs : !!mine.res != !!theirs.res ? (mine.res ? mine : theirs) : logLen(mine) != logLen(theirs) ? (logLen(mine) > logLen(theirs) ? mine : theirs) : logHull(mine) < logHull(theirs) ? mine : theirs;
const pushes = x => Array.isArray(x.orbit) ? x.orbit.filter(obj) : [];
function mergeAssault(mine, theirs) {
	const x = assaultNewer(mine, theirs); if (!mine || x.res || (x === theirs && !pushes(mine).length)) return x;
	const m = new Map(pushes(theirs).map(e => [e.id, e])); let more = x !== theirs;
	for (const e of pushes(mine)) { const y = m.get(e.id); if (!y || (e.n || 1) > (y.n || 1)) { m.set(e.id, e); more = true } }
	return more ? Object.assign({}, x, {orbit: [...m.values()].sort((a, b) => (a.t || 0) - (b.t || 0)).slice(-64)}) : x;
}
function mergeGalaxy(mine, theirs, me) {
	if (!obj(theirs) || !obj(theirs.world)) return mine;
	if (!obj(mine) || !obj(mine.world)) return theirs;
	me = me || {};
	const A = mine.world, B = theirs.world, out = Object.assign({}, theirs);
	out.day = Math.max(mine.day || 0, theirs.day || 0); out.seq = Math.max(mine.seq || 0, theirs.seq || 0); out.mseq = Math.max(mine.mseq || 0, theirs.mseq || 0);
	const pick = (ma, tb, id) => Array(SLOTS).fill(null).map((_, i) => { const x = (ma || [])[i], y = (tb || [])[i]; return id && x && x.id == id ? x : y === undefined ? null : y });
	out.slots = pick(mine.slots, theirs.slots, me.pilot);
	out.mercs = pick(mine.mercs, theirs.mercs, me.merc);
	/* (a pilot or mercenary the saving game holds in a slot that theirs gave to another keeps nothing: theirs is newer) */
	out.cur = me.pilot ? mine.cur : theirs.cur; out.mcur = me.merc ? mine.mcur : theirs.mcur;
	if (me.pilot && out.cur != null && !(out.slots[out.cur] && out.slots[out.cur].id == me.pilot)) out.cur = theirs.cur;
	if (me.merc && out.mcur != null && !(out.mercs[out.mcur] && out.mercs[out.mcur].id == me.merc)) out.mcur = theirs.mcur;
	const w = out.world = Object.assign({}, B);
	w.warEvents = mergeEvents(A.warEvents, B.warEvents);
	{ const m = new Map(); for (const x of A.assaults || []) if (assaultOk(x)) m.set(x.id, x); for (const x of B.assaults || []) if (assaultOk(x)) m.set(x.id, mergeAssault(m.get(x.id), x)); w.assaults = [...m.values()].slice(-40) }
	{ const m = new Map(defenceOf(A.defence).map(x => [x.id, x])); for (const x of defenceOf(B.defence)) if (!m.has(x.id)) m.set(x.id, x); w.defence = [...m.values()].sort((a, b) => a.day - b.day).slice(-200) }
	w.raids = byId(raidsOf(A.raids), raidsOf(B.raids));
	{ const m = new Map(listingsOf(A.listings).map(x => [x.id, x])); for (const x of listingsOf(B.listings)) { const y = m.get(x.id); if (!y || LISTED.indexOf(x.st) >= LISTED.indexOf(y.st)) m.set(x.id, x) } w.listings = [...m.values()].slice(-400) }
	{ const own = c => me.pilot && c.owner == me.pilot, mineCols = (A.colonies || []).filter(obj), theirCols = (B.colonies || []).filter(obj), ids = new Set(theirCols.map(c => c.id));
	  w.colonies = theirCols.filter(c => !own(c)).concat(mineCols.filter(c => !own(c) && !ids.has(c.id)), mineCols.filter(own)) }
	w.markets = Object.assign({}, A.markets || {}); for (const [k, v] of Object.entries(B.markets || {})) { const x = w.markets[k]; if (!x || !num(x.day) || (num(v && v.day) && v.day >= x.day)) w.markets[k] = v }
	w.mined = Object.assign({}, A.mined || {}); for (const [k, v] of Object.entries(B.mined || {})) if (!num(w.mined[k]) || (num(v) && v > w.mined[k])) w.mined[k] = v;
	const fa = A.firsts || {}, fb = B.firsts || {}; w.firsts = {}; for (const t of ['pl', 'land', 'site']) w.firsts[t] = Object.assign({}, fa[t] || {}, fb[t] || {});
	w.names = Object.assign({}, B.names || {}, A.names || {});
	return out;
}
/* what a merge brought in, taken into the pilot playing now (unpackGalaxy's galaxy, the pilot id) without undoing
   anything the pilot did since: others' war events and colonies, markets traded later, the names and firsts */
function absorb(P, gal, id) {
	const W = gal.world;
	P.warEvents = mergeEvents(P.warEvents, W.warEvents);
	P.defence = byId(defenceOf(P.defence), defenceOf(W.defence)); P.raids = byId(raidsOf(P.raids), raidsOf(W.raids));   /* (0.9.81: the other game's raids, either side) */
	P.others = W.colonies.filter(c => c.owner != id).map(c => Object.assign({}, c, {foreign: true}));
	P.markets = P.markets || {}; for (const [k, v] of Object.entries(W.markets)) { const x = P.markets[k]; if (!x || (num(v && v.day) && num(x.day) && v.day > x.day)) P.markets[k] = v }
	P.mined = P.mined || {}; for (const [k, v] of Object.entries(W.mined)) if (!num(P.mined[k]) || (num(v) && v > P.mined[k])) P.mined[k] = v;
	const X = P.explore; if (X) { X.names = Object.assign({}, W.names, X.names || {}); if (X.taken) for (const t of ['pl', 'land', 'site']) for (const [k, v] of Object.entries(W.firsts[t] || {})) if (v != id && !(X[t] && X[t][k] && X[t][k].f)) X.taken[t][k] = v }
	return P;
}

const RiftSave = {cleanExplore, get BUDGET() { return BUDGET }, get MAXREC() { return MAXREC }, setMax, PARTS, regionOf, encColony, decColony, split, merge, fullness, orphan, trim, VERSION, GALAXY, pack, unpack, restoreModules, packPlayer, unpackPlayer,
	shipFit, SLOTS, WORLD, newGalaxy, summary, unpackGalaxy, packGalaxy, pilotOnly, joinGalaxy, shiftDays, migrate, mergeGalaxy, absorb, eventKey};
if (typeof module != 'undefined') module.exports = RiftSave; else root.RiftSave = RiftSave;
RiftSave.story = story;   /* (M6.3: the story's saved form, for the tests) */
})(typeof window != 'undefined' ? window : this);
