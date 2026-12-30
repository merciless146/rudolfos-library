/* ===== Rifthelm: Flashpoint: the weapons (docs/plan-flashpoint.md Part 3, items 1 to 3; Part 3b; 0.5.0) =====
   Every infantry weapon in one table, in the families Rifthelm's ships carry (combat.js), read by the fitting
   (fp-gear.js), the battle (fp-battle.js), the view, the HUD and the sound:
     sidearm   pulse pistol, magnum revolver (0.27.0)
     primary   pulse carbine, burst rifle (0.27.0), lever-action shotgun (0.28.0), rotary grenade launcher (0.29.0), rotary rifle (gatling), coil marksman (mass driver), capacitor rifle, needle lance (Precursor)
     (0.32.0) primary   the Retro Carbine (Part 3d, the owner's blueprint): select-fire, mid-stroke
     heavy     rotary cannon (gatling), rocket tube (missiles), neutron lancer (0.30.0, a family of its own): heavy frames only
   - Families (FAM): pulse is better against shields, gatlings against armour, as ships' are (milder: a soldier has both
     on at once, and against a shield and armour together the two come out even); the coil, the capacitor and rockets
     the same against either; a share of a needle's damage goes through a shield.
   - How each is fired: automatic, a shot a press, spun up first (spin: seconds), or charged (charge: held, and fired when
     let go, from `low` of its damage at a tap to all of it at `full` seconds). The capacitor rifle alone makes heat and
     needs no rounds (heat): Part 3b, item 4's numbers.
   - What flies: light goes straight (pulses, the needle, the capacitor's bolt); slugs and rockets (slug) fall with the
     world's gravity and are slowed by its air (fall, drag).
   - Recoil: the view's kick a shot (kick, radians; 40% less aimed), how much the weapon itself jumps (gun), how quickly
     both settle (settle).
   - Sights: what aiming looks through (sight) and the first-person view's width through it (aimFov, degrees, from 70; 56
     where none is given; the optic's 2x, the scope's 4x); the heavy weapons have none and are braced at the hip.
   - (0.7.0, Part 3b, item 2) OPTICS: what can sit on a weapon's sight mount. Every weapon comes with its own (its sight);
     a sidearm takes iron sights or a reflex, a primary those or the 2x optic or the 4x scope (takes). The closer a sight
     brings things, the steadier the aim and the longer it takes to come up to the eye (ads: the aimed spread, against the
     others'; raise: seconds). A long one sways at close range (sway: degrees each way at the most; fp-battle.js SWAY). The needle lance's ring is part of it, and the heavy weapons are braced, not aimed.
   - (0.27.0, Part 3c) Bursts (burst: {n, gap}: a pull fires n rounds gap seconds apart, the next pull waits for the burst and
     the rate), and a cylinder emptied into the reserve when it is reloaded (dump): the burst rifle and the magnum revolver.
     A bot's weapon may say how far it fires at most (bot.max, m). arms2: one of Part 3c's (fp-gear.js draws who makes them apart).
   Damage, rounds and spread are a Standard copy's; fp-gear.js moves them by tier and maker. All are starting numbers.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const FAM = {pulse: {sh: 1.15, hp: 0.9}, gatling: {sh: 0.75, hp: 1.2}, driver: {sh: 1, hp: 1}, capacitor: {sh: 1, hp: 1}, needle: {sh: 1, hp: 1, through: 0.3}, missile: {sh: 1, hp: 1}, neutron: {sh: 1, hp: 1, through: 1}};   /* (0.30.0: none of a neutron beam is held by a shield) */
/* bot: how a bot fires it: a to a + b seconds between shots, and how its aim falls off with distance (reach, m) */
const ARMS = {
	pistol: {mount: 'small', fam: 'pulse', name: 'Pulse pistol', text: 'A sidearm: hard hits, a short magazine', price: 40, vary: ['dmg', 'mag', 'spread'], sight: 'iron', bot: {a: 0.3, b: 0.35, reach: 90},   /* (0.15.0: a bot left with its sidearm, its primary stolen) */
		auto: false, rate: 0.26, dmg: 24, mag: 12, reserve: 60, reload: 1.6, hip: 1.8, ads: 0.5, range: 120, speed: 160, kick: 0.03, kickAds: 0.018, drift: 0.006, settle: 10, gun: 0.05, bloom: 0.25},
	carbine: {mount: 'medium', fam: 'pulse', name: 'Pulse carbine', text: 'Automatic, steady, the soldier\'s primary', price: 120, vary: ['dmg', 'mag', 'spread'], sight: 'reflex',
		auto: true, rate: 0.11, dmg: 12, mag: 32, reserve: 192, reload: 2.1, hip: 2.2, ads: 0.45, range: 200, speed: 170, kick: 0.012, kickAds: 0.0072, drift: 0.004, settle: 7, gun: 0.025, bloom: 0.12, bot: {a: 0.154, b: 0.088, reach: 180}},
	rotary: {mount: 'medium', fam: 'gatling', name: 'Rotary rifle', text: 'Spins up, then pours rounds: better against armour', price: 140, vary: ['dmg', 'mag', 'spread'], sight: 'amber',
		auto: true, rate: 0.065, spin: 0.6, slow: 0.8, dmg: 8, mag: 120, reserve: 360, reload: 3.4, hip: 3, ads: 1, range: 220, slug: true, speed: 320, fall: 1, drag: 0.35, kick: 0.007, kickAds: 0.0042, drift: 0.005, settle: 6, gun: 0.018, bloom: 0.05, bot: {a: 0.085, b: 0.05, reach: 140}},
	coil: {mount: 'medium', fam: 'driver', name: 'Coil marksman', text: 'Hold to charge, let go to throw a slug: the longest reach', price: 180, vary: ['dmg', 'mag', 'spread'], sight: 'scope', aimFov: 19.9,
		auto: false, rate: 0.55, charge: {full: 0.8, low: 0.3}, dmg: 90, mag: 5, reserve: 25, reload: 2.8, hip: 4, ads: 0.04, range: 300, slug: true, speed: 620, fall: 1, drag: 0.12, kick: 0.07, kickAds: 0.042, drift: 0.01, settle: 3, gun: 0.13, bloom: 0.5, trail: 'coil', bot: {a: 1.7, b: 0.9, reach: 420}},
	capacitor: {mount: 'medium', fam: 'capacitor', name: 'Capacitor rifle', text: 'Hold to charge, let go to fire: needs no rounds, but overheats', price: 170, vary: ['dmg', 'cool', 'spread'], sight: 'optic', aimFov: 38.6,
		auto: false, rate: 0.25, charge: {full: 1.5, low: 15 / 70, warn: 1.8, over: 3, burn: 8}, heat: {tap: 0.1, full: 0.25, hold: 0.06, rest: 0.6, cool: 0.15, vent: 2.5}, dmg: 70, mag: 0, reserve: 0, reload: 0, hip: 2, ads: 0.25, range: 200, speed: 240, kick: 0.04, kickAds: 0.024, drift: 0.006, settle: 6, gun: 0.07, bloom: 0.3, bot: {a: 1.15, b: 0.6, reach: 220}},
	needle: {mount: 'medium', fam: 'needle', found: true, name: 'Needle lance', text: 'Precursor work, never sold: part of each needle goes through a shield', price: 200, vary: ['dmg', 'mag', 'spread'], sight: 'ring', aimFov: 50,
		auto: true, rate: 0.16, dmg: 18, mag: 24, reserve: 120, reload: 1.8, hip: 1.4, ads: 0.2, range: 220, speed: 400, kick: 0.0015, kickAds: 0.0009, drift: 0.0005, settle: 12, gun: 0.004, bloom: 0.04, trail: 'needle'},
	rotarycannon: {mount: 'large', fam: 'gatling', name: 'Rotary cannon', text: 'Six barrels and a long spin-up: slows its carrier further', price: 200, vary: ['dmg', 'mag', 'spread'], sight: 'brace', aimFov: 64,
		auto: true, rate: 0.065, spin: 1.1, slow: 0.6, carry: 0.88, dmg: 14, mag: 200, reserve: 400, reload: 5, hip: 3.4, ads: 1.7, range: 220, slug: true, speed: 320, fall: 1, drag: 0.3, kick: 0.009, kickAds: 0.0054, drift: 0.007, settle: 6, gun: 0.02, bloom: 0.04},
	rockets: {mount: 'large', fam: 'missile', name: 'Rocket tube', text: 'Four rockets, and a blast that leaves no one to revive; aimed at a machine or a giant, they lock on', price: 200, vary: ['dmg', 'mag'], sight: 'brace', aimFov: 64,
		auto: false, rate: 0.9, carry: 0.92, dmg: 185, blast: 5, mag: 4, reserve: 8, reload: 4, hip: 2.4, ads: 0.8, range: 300, slug: true, speed: 48, fall: 0.2, drag: 0, kick: 0.08, kickAds: 0.048, drift: 0.012, settle: 4, gun: 0.12, bloom: 0.6, trail: 'smoke',
		lock: {time: 1.2, cone: 5, keep: 12, reach: 180, turn: 50}},   /* (Stage D, Part D10: fp-lock.js: s, degrees, degrees, m, degrees a second) */
	/* (0.28.1, the owner, 2026-12-21: "for weapons with cylinder/tubular/single-shot ammo feeding (non-magazine), the magazine size
	   enhancements on advanced/prototype/contraband versions should be replaced with reload speed instead") feed: what holds a
	   weapon's rounds when it isn't a magazine ('cylinder', 'tube', 'single'). Such a weapon's better tiers hold no more rounds:
	   they load faster (vary: 'reload' where the others have 'mag'; fp-gear.js derive's `quick`) */
	/* (0.27.0, Part 3c, items 1, 3 and 6) the burst rifle: three rounds a pull, 0.07 s apart, then 0.42 s (rate) before the next
	   burst; a bot fires it in bursts too, never past 160 m (bot.max). The magnum revolver: one heavy round a pull; its
	   speedloader empties the cylinder into the reserve and fills it whole (dump), so nothing is lost */
	burst: {arms2: true, mount: 'medium', fam: 'driver', name: 'Burst rifle', text: 'Three rounds a pull of the trigger: steadier than the carbine', price: 150, vary: ['dmg', 'mag', 'spread'], sight: 'reflex',
		auto: false, rate: 0.42, burst: {n: 3, gap: 0.07}, dmg: 17, mag: 24, reserve: 144, reload: 2.3, hip: 1.9, ads: 0.35, range: 230, slug: true, speed: 400, fall: 1, drag: 0.35, kick: 0.016, kickAds: 0.0096, drift: 0.004, settle: 8, gun: 0.03, bloom: 0.1, bot: {a: 0.5, b: 0.35, reach: 220, max: 160}},
	magnum: {arms2: true, mount: 'small', fam: 'driver', name: 'Magnum revolver', text: 'Five heavy rounds: two to the body or one to the head end a light suit', price: 70, feed: 'cylinder', vary: ['dmg', 'reload', 'spread'], sight: 'iron',
		auto: false, rate: 0.42, dump: true, dmg: 48, mag: 5, reserve: 30, reload: 2.2, hip: 2.4, ads: 0.4, range: 140, slug: true, speed: 380, fall: 1, drag: 0.3, kick: 0.06, kickAds: 0.036, drift: 0.012, settle: 5, gun: 0.14, bloom: 0.45, bot: {a: 0.5, b: 0.4, reach: 140, max: 70}},
	/* (0.28.0, Part 3c, items 4, 7 and 8) the lever-action shotgun: six shells in a tube, the lever worked between shots (rate). A shell
	   is eight pellets (pellets.n), each a slug of its own inside the weapon's spread (hip, ads: the cone), its damage whole to
	   `near` m and falling to `min` of it at `far`. Loaded a shell at a time through the breech (load: the action opened, then
	   `each` seconds a shell); a pull of the trigger stops that after the shell in hand, and fires. Takes a reflex, no more (optics) */
	lever: {arms2: true, mount: 'medium', fam: 'gatling', name: 'Lever-action shotgun', text: 'Six shells, eight pellets each, loaded one at a time: the weapon for the halls', price: 130, feed: 'tube', vary: ['dmg', 'reload', 'spread'], sight: 'iron', ghost: true, optics: ['iron', 'reflex'],
		auto: false, rate: 0.75, pellets: {n: 8, near: 12, far: 32, min: 0.25}, load: {open: 0.3, each: 0.5, close: 0.2}, dmg: 11, mag: 6, reserve: 30, reload: 3.3, hip: 4.5, ads: 2.5, range: 40, slug: true, speed: 300, fall: 1, drag: 1.6, kick: 0.062, kickAds: 0.0372, drift: 0.014, settle: 4.5, gun: 0.16, bloom: 0, bot: {a: 0.8, b: 0.3, reach: 60, max: 20, close: 8}},
	/* (0.29.0, Part 3c items 2, 7 and 9) the rotary grenade launcher: six grenades in a drum turned a click by its spring at each shot,
	   loaded a round at a time through its gate (load, as the shotgun's). A grenade is a slug with the world's whole gravity and a
	   little drag; it arms `arm.d` m from the muzzle (armed, it bursts on whatever it strikes), and before that bounces as a hand
	   grenade does, bursting `arm.fuse` s after it was fired. Its blast is the rocket's kind (blast m, dmg at the middle), and cover
	   stops it. Its sight is a flip-up ladder marked at `ladder` m (ladderOf below); no other sight fits it. A bot fires it from
	   bot.min to bot.max m, at two or more together or at one behind cover */
	launcher: {arms2: true, mount: 'medium', fam: 'missile', name: 'Rotary grenade launcher', text: 'Six grenades in a turning drum, lobbed in an arc: they arm after 6 m', price: 160, feed: 'cylinder', vary: ['dmg', 'reload', 'spread'], sight: 'ladder', aimFov: 50,
		auto: false, rate: 0.6, dmg: 85, blast: 3.5, arm: {d: 6, fuse: 1.5}, load: {open: 0.25, each: 0.55, close: 0.15}, mag: 6, reserve: 18, reload: 3.6, hip: 2.4, ads: 0.9, range: 120, slug: true, speed: 38, fall: 1, drag: 0.06, ladder: [25, 50, 75], kick: 0.05, kickAds: 0.03, drift: 0.01, settle: 4.5, gun: 0.12, bloom: 0.4, bot: {a: 0.9, b: 0.6, reach: 120, min: 15, max: 90}},
	/* (0.30.0, Part 3c items 5 and 10) the neutron lancer: one round in the chamber and five cells besides (feed 'single': a better tier
	   loads faster, never holds more), loaded again at once after each shot, 4 s (reload) while its coils rise. The shot is a straight
	   beam, out to `range` m, that none of a shield holds (FAM.neutron) and Riftborn shells and plates don't stop (fp-bulwark.js taken);
	   it goes through up to pierce.n bodies, each taking `keep` of what reached the one before, and stops at the first wall. It hangs in
	   the air `beam` s. Braced at the hip, it slows its carrier (carry), and can't be fired sprinting or off the ground (still).
	   A bot fires it at two or more in its line, or at one with `big` or more health; never at a lone light suit past `lone` m */
	neutron: {arms2: true, mount: 'large', fam: 'neutron', name: 'Neutron lancer', text: 'One beam, then four seconds to load the next: it goes through shields and four bodies', price: 200, feed: 'single', vary: ['dmg', 'reload', 'spread'], sight: 'brace', aimFov: 64,
		auto: false, rate: 0.5, dmg: 400, pierce: {n: 4, keep: 0.85}, beam: 0.4, still: true, carry: 0.85, mag: 1, reserve: 5, reload: 4, hip: 1.6, ads: 0.5, range: 260, speed: 3000, kick: 0.14, kickAds: 0.084, drift: 0.02, settle: 2.5, gun: 0.16, bloom: 0.7, bot: {a: 0.8, b: 0.5, reach: 300, max: 260, big: 300, lone: 60}},
	/* (0.32.0, Part 3d) the Retro Carbine, from the owner's own blueprint: a mid-stroke action (two bolt assemblies, the forward one
	   carrying the rear sight and the ejector, pushing the rear one with the firing pin). Two ways to fire (modes: the first is how it
	   comes; semi: the single shot's aimed spread and its share of the kick); 0.135 s a shot either way. Its recoil rolls (roll: the kick
	   rising over `rise` s, then a faint second push of `k2` of it at `second` s, as the rear assembly stops). Its rear sight rides with the
	   forward assembly: aimed through its own irons on automatic, each shot after the first of a run is `peep` times wider aimed; an optic on
	   the fixed shroud has no such cost. Two reloads (reload with a round chambered, reloadEmpty from empty: the charging handle pulled at
	   the end), the hammer's dry click on an empty chamber (dry). Its tiers' magazines are its own (tiers: holds, magazines carried, the two
	   reloads, what feeds it, how much slower it comes to the eye, how a mercenary moves with it in hand). A bot fires single shots past
	   bot.auto m (bot.autoBig with a drum or cassette), automatic inside; it looks for a target out to bot.see m (the others to 70) */
	retro: {arms2: true, mount: 'medium', fam: 'gatling', name: 'Retro Carbine', text: 'Mid-stroke action, automatic or single shots: steady on target, its rear sight rides with each shot', price: 150, vary: ['dmg', 'spread'], sight: 'iron', optics: ['iron', 'reflex', 'optic'],
		auto: true, modes: ['auto', 'semi'], semi: {ads: 0.3, kick: 0.7}, roll: {rise: 0.02, second: 0.052, k2: 0.25}, peep: 1.2, dry: true, rate: 0.135, dmg: 19, mag: 28, reserve: 140, reload: 2.4, reloadEmpty: 2.9, hip: 2.2, ads: 0.5, range: 260, slug: true, speed: 520, fall: 1, drag: 0.35,
		kick: 0.014, kickAds: 0.0084, drift: 0.004, settle: 7, gun: 0.026, bloom: 0.1,
		tiers: {std: {mag: 28, mags: 5, reload: 2.4, empty: 2.9, feed: 'magazine'}, adv: {mag: 30, mags: 5, reload: 2.4, empty: 2.9, feed: 'magazine'}, pro: {mag: 56, mags: 3, reload: 3.1, empty: 3.6, feed: 'drum', raise: 1.1}, cb: {mag: 84, mags: 2, reload: 3.6, empty: 4.1, feed: 'cassette', raise: 1.2, carry: 0.96}},
		bot: {a: 0.19, b: 0.1, reach: 200, see: 120, auto: 80, autoBig: 110, semiA: 0.36, semiB: 0.28}}};
/* (0.32.0, Part 3d item 4) how much of a shot's kick has reached the view `dt` s after it (1 + k2 once it's all in); a weapon without a
   rolling recoil kicks all at once */
function rollAt(id, dt) { const r = ARMS[id].roll; if (!r) return dt >= 0 ? 1 : 0; if (dt < 0) return 0;
	return Math.min(1, dt / r.rise) + (dt >= r.second ? r.k2 * Math.min(1, (dt - r.second) / 0.01) : 0) }
/* (0.32.0) a tier's own magazine where a weapon has one (ARMS.tiers), else null */
const tierOf = (id, tier) => { const T = ARMS[id].tiers; return T ? T[tier || 'std'] || T.std : null };
const MOUNTS = ['medium', 'small', 'large'];   /* (the order the weapon key goes through: primary, sidearm, heavy) */
const OPTICS = {
	iron: {name: 'Iron sights', text: 'A notch and a post: the quickest to the eye', price: 30, zoom: 1.3, ads: 1.2, raise: 0.14, fov: 56},
	reflex: {name: 'Reflex sight', text: 'A lit dot on clear glass', price: 35, zoom: 1.3, ads: 1, raise: 0.18, fov: 56},
	optic: {name: '2× optic', text: 'Twice as close and steadier, slower to the eye; sways a little at close range', price: 55, zoom: 2, ads: 0.8, raise: 0.26, fov: 38.6, sway: 0.45},
	scope: {name: '4× scope', text: 'Four times as close: the steadiest far off, the slowest to the eye, and it sways at close range', price: 75, zoom: 4, ads: 0.6, raise: 0.36, fov: 19.9, sway: 1.2}};
/* the sight a weapon comes with, as one of OPTICS (null: part of the weapon); and the ones its mount takes */
const own = id => { const t = ARMS[id].sight; return t == 'amber' ? 'reflex' : OPTICS[t] ? t : null };
const takes = id => !own(id) ? [] : ARMS[id].optics || (ARMS[id].mount == 'small' ? ['iron', 'reflex'] : Object.keys(OPTICS));   /* (0.28.0: a weapon's own list, the shotgun's) */
/* a Standard copy's numbers, the form a suit carries them in (fp-gear.js derive), with a sight (its own if none is named):
   sight, what it looks like (a rotary rifle's reflex dot is amber); aim, the view's width through it; raise */
function base(id, optic) {
	const a = ARMS[id], o0 = own(id), o = optic && takes(id).includes(optic) ? optic : o0, O = OPTICS[o];
	const T = tierOf(id); if (T) return {dmg: a.dmg, mag: T.mag, reserve: T.mag * T.mags, reload: T.reload, reloadE: T.empty, feedT: T.feed, hip: a.hip, ads: O ? a.ads * O.ads / OPTICS[o0].ads : a.ads, sight: O ? o : a.sight, aim: O ? O.fov : a.aimFov, raise: O ? O.raise : 0.16};   /* (0.32.0) */
	return {dmg: a.dmg, mag: a.mag, reserve: a.reserve, hip: a.hip, ads: O ? a.ads * O.ads / OPTICS[o0].ads : a.ads, sight: O ? (o == 'reflex' && a.sight == 'amber' ? 'amber' : o) : a.sight, aim: O ? O.fov : a.aimFov, raise: O ? O.raise : a.mount == 'large' ? 0.25 : 0.16};
}
/* the weapons a suit carries ({id: numbers}), primary first */
const carried = w => MOUNTS.map(m => Object.keys(w).find(id => ARMS[id] && ARMS[id].mount == m)).filter(Boolean);
/* (0.28.0) whether a weapon's rounds are in a magazine (so a better tier holds more of them), or it is loaded some other way */
const fed = id => !ARMS[id].feed;
/* (0.28.0) a pellet's share of its damage after d metres: whole to `near`, down to `min` at `far` and beyond */
/* (0.30.0, Part 3c item 10) what a piercing shot does to the i-th body in its line (0 the first): its whole damage, then `keep` of
   what reached the one before (400, 340, 289, 246); nothing past its pierce.n-th */
const pierceShare = (id, i) => { const p = ARMS[id].pierce; return !p ? (i ? 0 : 1) : i >= p.n ? 0 : Math.pow(p.keep, i) };
const pelletShare = (id, d) => { const p = ARMS[id].pellets; return !p ? 1 : d <= p.near ? 1 : d >= p.far ? p.min : 1 - (1 - p.min) * (d - p.near) / (p.far - p.near) };
/* (0.29.0, Part 3c item 9) a launched grenade's flight, stepped as fp-battle.js steps every slug (DT): fired at `pitch` from `drop` m
   above the ground it comes down on, how far off it lands and when ({d, t}; null if it doesn't within 12 s). o: {g, air}, the world's */
const STEP = 1 / 30;
function flight(id, pitch, drop, o) {
	const W = ARMS[id], g = 9.81 * ((o && o.g) || 1), air = o && o.air != null ? o.air : 1; let x = 0, y = 0, vx = Math.cos(pitch) * W.speed, vy = Math.sin(pitch) * W.speed;
	for (let t = 0; t < 12; t += STEP) { const f = Math.max(0.5, 1 - W.drag * air * STEP); vy -= g * (W.fall == null ? 1 : W.fall) * STEP; vx *= f; vy *= f;
		const nx = x + vx * STEP, ny = y + vy * STEP; if (vy < 0 && ny <= -drop) { const k = (y + drop) / (y - ny); return {d: x + (nx - x) * k, t: t + STEP * k} } x = nx; y = ny }
	return null }
/* the pitch that lands it `d` m off and `drop` m lower (the flatter of the two arcs); null past its longest throw. And that longest
   throw, with its pitch */
const far = {};   /* (kept: the world's few gravities and airs, and drops to a tenth of a metre) */
function longest(id, drop, o) { const key = id + '|' + drop.toFixed(1) + '|' + ((o && o.g) || 1) + '|' + (o && o.air != null ? o.air : 1); if (far[key]) return far[key];
	let best = {d: 0, a: 0}; for (let a = 0; a <= 1.2; a += 0.01) { const f = flight(id, a, drop, o); if (f && f.d > best.d) best = {d: f.d, a} } return (far[key] = best) }
function aimFor(id, d, drop, o) {
	const L = longest(id, drop, o); if (d > L.d) return null; let lo = -0.7, hi = L.a; const at = a => { const f = flight(id, a, drop, o); return f ? f.d : 0 };
	if (at(lo) > d) return lo; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (at(m) < d) lo = m; else hi = m } return (lo + hi) / 2 }
/* the ladder sight's marks: for each of its distances, how far below the line of sight the mark sits (radians), so that a mark laid on
   a foe standing on level ground that far off lands the grenade at their feet, fired from an eye `eye` m above the ground */
function ladderOf(id, eye, o) { const W = ARMS[id]; return (W.ladder || []).map(m => { const a = aimFor(id, m, eye, o); return {m, a: a == null ? null : a + Math.atan2(eye, m)} }) }
/* a charged shot's share of its damage, after `held` seconds */
const share = (id, held) => { const c = ARMS[id].charge; return c ? c.low + (1 - c.low) * Math.min(1, Math.max(0, held) / c.full) : 1 };
/* the charge's colour (Part 3b, item 4): white, yellow at once at full; where it can be held too long, slowly from
   yellow through orange to red until it surges. Used by the reticle and by the weapon's own lights */
function chargeCol(id, held) {
	const c = ARMS[id].charge; if (!c || held < c.full) return [1, 1, 1];
	if (!c.over || held <= c.warn) return [1, 0.86, 0.25];
	const k = Math.min(1, (held - c.warn) / (c.over - c.warn));
	return k < 0.5 ? [1, 0.86 - 0.36 * k * 2, 0.25 - 0.1 * k * 2] : [1, 0.5 - 0.38 * (k * 2 - 1), 0.15 - 0.05 * (k * 2 - 1)];
}
const RiftFpArms = {rollAt, tierOf, pierceShare, flight, longest, aimFor, ladderOf, OPTICS, own, takes, fed, FAM, ARMS, MOUNTS, base, carried, share, pelletShare, chargeCol};
if (typeof module != 'undefined') module.exports = RiftFpArms; else root.RiftFpArms = RiftFpArms;
})(typeof window != 'undefined' ? window : globalThis);
