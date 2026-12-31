/* ===== Rifthelm: Flashpoint: a battle (docs/plan-flashpoint.md Parts 1, 1b, 3, 3b and 4; Stage A) =====
   King of the hill over a particle cannon, sixteen soldiers in two sides of eight: the player and fifteen bots (or
   sixteen bots, for the tests). Pure and deterministic for bots alone (a seed), so node can run whole battles.
   - Soldiers: one medium frame in Standard gear for 0.1.0: a shield (60, back 4 s after a hit) over armour (100), the
     pulse carbine and the pulse pistol, two grenades, and a nanite injector (four doses).
   - Clones (Part 1b): a killing blow from an explosive, to the head, or to a soldier downed once already in this life
     ends that body (VITALS TERMINATED); any other leaves them downed (VITAL SIGNS FAILING, 20 s) for a medic's
     injector (2 s held beside them; back with 40% armour and no shield). A downed soldier shot in the head by an
     enemy is finished. The fallen come back after 10 s as a clone: phased in beside a phase relay their side holds
     (the base's, or the forward relay that goes with the cannon) within 25 m, out of enemy sight where it can, or
     dropped in a pod at the base (4 s); 2 s phase-shifted, unhurt and unable to take the ring, ended by firing.
   - The ring (10 m) turns to the side alone in it: 10 s from unheld for one soldier, faster with more (5 s for four),
     twice as long from the enemy's; a contested ring stops. The cannon fires while held, a pulse every 20 s (the first 1.8 s after it is taken), climbing 5.5 s to the
     enemy carrier in orbit and taking 1/30 of its hull when it lands; a pulse in flight lands whoever holds the ring.
     The battle is won when a carrier is gone, or at 25 minutes by the side whose carrier has more hull left.
   - Bots see along a clear line from the eyes to the body (fp-field.js blocked), go for the nearest enemy they can
     see, attack the ring in waves, hold it from cover, revive their own (two medics a side) and finish the downed.
     Their aim by the difficulty (Rookie, Pilot, Admiral), as career.js scales a pilot's foes.
   - The player's shots are rays: spread by stance and aim, stopped by the first thing they meet (ground, cover or a
     body), a head 0.16 m round on top of a body 0.38 m round. Bots' shots at anyone are rolls against their aim,
     along a clear line only, and every miss lands on what it hits.
   - (0.5.0, Part 3, items 1 to 3; Part 3b) Every weapon of fp-arms.js: automatic, spun up, or charged and fired when let
     go; a hit counts by its family against a shield and against armour. Pulses and needles are rays; slugs and rockets
     fly (stepSlugs): they fall with the world's gravity, slow in its air (opts.air, in bars) and land on the first thing
     they meet. The capacitor rifle heats, and vents when it overheats or surges. A medium frame's bots carry the rotary
     rifle, the coil marksman and the capacitor rifle beside the carbine, the same places on both sides.
   - (0.7.0, Part 3, item 2) What gets through to the armour also lands on one of the suit's modules (fp-damage.js), which
     stops working when it's broken: servos, jets, battery, visor, seal, the utility items, the power cell they run on.
     Where the air can't be breathed (opts.breath false), a broken seal runs the rebreather's reserve down.
   - (0.7.0, Part 3b, item 2) The sight on each weapon (fp-arms.js OPTICS): the aimed spread is reached as the weapon comes
     up to the eye (u.raise, 0 to 1, in the sight's own time).
   - (Stage D, Part D10) A long sight sways at close range (SWAY): how much is worked out here, for whoever holds it, from how
     far off what they aim at is; the view moves by it, and the shot goes where the sight is.
   - (Stage D, Part D10) The rocket tube, braced on an enemy machine or giant, locks on (fp-lock.js), and its rocket steers there.
   - (0.8.0, Part 2b, item 3) The bash: the weapon's butt, for an enemy at arm's length (BASH): it lands 0.15 s after it
     starts on the nearest enemy standing in front, with nothing between, pushes them back, and can be done while
     reloading; what it kills falls downed, as by any hit that isn't to the head. Bots bash whoever comes that close.
   - (0.8.0) `struck` events say what each hit did (nothing past the shield, or the armour lost and the share left), for
     the voices (fp-voice.js).
   - (0.10.0, Part 4c) The battle's mode (opts.mode): 'koth', above, or 'tdm', team deathmatch, whose rules and bots are
     fp-tdm.js's; and its field (opts.field): the open ground of fp-field.js, or one of fp-halls.js's confined places, where
     feet, heads, shots and grenades meet walls, floors, stairs and ceilings (S.F.CLOSE). (Part 1b, item 11) opts.refit lets the
     player come back in another of their fittings (I.fit).
   - (0.14.0, Part 4b) 'bulwark': a squad of Core Security (side A, opts.squad, one to six) against the Riftborn (side B), whose
     waves, kinds, seed and residue are fp-bulwark.js's. The Riftborn are units too (u.rift: their own size, body and steps); they
     fall dead at once (no clone, no revive) and are taken off the field soon after. The squad's suits come from their fittings
     (opts.fitting: the player's as worn at the start; the bots', the medium assault frame's stock fit), made better between waves
     for the mission only; a clone lost still uses the stock (flashpoint.js), but the suit doesn't change in the mission for it.
   - (0.25.0, "The next items" entry 3) Under an assault's orbit (king of the hill and Dreadnought), the squad leaders' orbital
     strikes and supply drops (fp-strike.js: S.calls, the player's I.call), their pods 3 s later for a side that has lost the orbit
     badly, and a capital ship stripped of its shields in the record taking 1/20 of its hull a pulse (S.hitK).
   - (0.26.0, "The next items" entry 4) The side holding the orbit past +0.4 calls strafing runs too (fp-strike.js; I.call's yaw
     the line's way). A carrier sunk from the ground goes down overhead as it does in Rifthelm (S.sinking: its cascade of small
     blasts for SINK.CASCADE s, then the larger ringed one; the escorts of its side scattering, fp-orbit.js), before the pay slip.
   - (0.36.0, docs/plan-flashpoint-stage-d.md Part D1) Many players: any soldier can be a person's (opts.seats), each with a name,
     fitting, stock and controls of their own (step's second argument, by soldier). A bot stands in every other place; join() gives
     one to a person at its next clone, leave() gives it back. Each side's leader is a person if it has one, the first to have
     joined. With no opts.seats it is as before: the player at A1, one set of controls.
   - (0.37.0, Part D3) For a match over a network (fp-net.js): S.ghost marks a guest's own copy of a battle the host's game decides,
     where the guest's soldier is stepped at once (stepPlayer) but nothing it does hurts, mends or launches anything; and in the
     host's, a guest's step is taken against the others where the guest saw them (controls' `see`, a time; S.past).
   - (Stage D, Part D10) Turrets on two of the open field's bunkers, to take (Use held beside one) or destroy (fp-turret.js, S.guns).
   Times in seconds, distances in metres, y up.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Fd = isNode ? require('./fp-field.js') : root.RiftFpField, Ar = isNode ? require('./fp-arms.js') : root.RiftFpArms, Dm = isNode ? require('./fp-damage.js') : root.RiftFpDamage;
const Hl = isNode ? require('./fp-halls.js') : root.RiftFpHalls, Td = isNode ? require('./fp-tdm.js') : root.RiftFpTdm, Bw = isNode ? require('./fp-bulwark.js') : root.RiftFpBulwark;
const Gr = () => isNode ? require('./fp-gear.js') : root.RiftFpGear;
const Rd = isNode ? require('./fp-road.js') : root.RiftFpRoad, Dr = isNode ? require('./fp-dread.js') : root.RiftFpDread;   /* (0.16.0: Dreadnought's fields and rules) */
const Ra = isNode ? require('./fp-raid.js') : root.RiftFpRaid;   /* (0.20.0: a colony's defence against a raid) */
const Or = isNode ? require('./fp-orbit.js') : root.RiftFpOrbit;   /* (0.24.0: the war overhead, in a battle joined to an assault) */
const Sr = isNode ? require('./fp-strike.js') : root.RiftFpStrike;   /* (0.25.0: what orbit does to the ground: strikes and supply drops) */
const So = isNode ? require('./fp-soil.js') : root.RiftFpSoil;   /* (Stage D, Part D10: dirt, and what the weather does to it) */
const Lk = isNode ? require('./fp-lock.js') : root.RiftFpLock;   /* (Stage D, Part D10: a rocket's lock on a machine or a giant) */
const Gn = isNode ? require('./fp-turret.js') : root.RiftFpTurret;   /* (Stage D, Part D10: turrets to take or destroy) */
const Sk = () => isNode ? require('./fp-sky.js') : root.RiftFpSky;   /* (the weather's numbers, 0.2.0) */
const {RING, FWD, COVER, rng} = Fd;
const EXT0 = [-120, -120, 120, 120];
const DT = 1 / 30, LIMIT = 1500, PULSE = 20, CLIMB = 5.5, HIT = 1 / 30, RESPAWN = 10, DOWN = 20, PHASE = 2, POD = 4, REVIVE = 2;
const FRAME = {hp: 100, sh: 60, regen: 4, rate: 30};
/* (0.3.0, Part 2) a soldier's suit: its numbers from fp-gear.js's derive; SUIT0 is the medium assault frame's stock fit in
   Standard gear (0.1.0's soldier), which the bots wear and the tests check against fp-gear.js */
const SUIT0 = {frame: 'medium-assault', size: 'medium', hp: 100, sh: 60, regen: 4, rate: 30, speed: 1, jump: 1, nades: 2, inj: 4, heal: 0, scan: 0, repair: 0, hive: 0, cloak: 0, respawn: 10, pod: 4,
	w: {carbine: Ar.base('carbine'), pistol: Ar.base('pistol')}};
/* (0.5.0) what each of a side's eight carries when a bot: the same soldier, another primary */
/* (0.27.0, Part 3c) in king of the hill and team deathmatch, the last of each side's eight with the burst rifle, and the marksman's
   sidearm the magnum revolver, drawn when an enemy comes close (BOT_SIDE). Dreadnought and a colony's defence keep 0.26's (OLD_ARMS,
   OLD_SUITS): their sides were weighed against each other with those, and are weighed again before they change */
const BOT_ARMS = ['carbine', 'carbine', 'rotary', 'coil', 'carbine', 'capacitor', 'carbine', 'burst'], OLD_ARMS = ['carbine', 'carbine', 'rotary', 'coil', 'carbine', 'capacitor', 'carbine', 'carbine'];
const BOT_SIDE = {coil: 'magnum', launcher: 'pistol'};
/* (0.28.0, Part 3c item 4) in the halls (team deathmatch), each side's fifth carries the lever-action shotgun in the carbine's place:
   the same on both sides. A colony's defence keeps 0.26's until its sides are weighed again (as 0.27.0 left it) */
const TDM_ARMS = BOT_ARMS.map((id, i) => i == 4 ? 'lever' : i == 0 ? 'retro' : id);
/* (0.29.0, Part 3c item 2) in king of the hill, each side's seventh carries the rotary grenade launcher in the carbine's place, with a
   pulse pistol for what it won't fire at (the same on both sides). The halls are too close for it; Bulwark keeps BOT_ARMS */
const KOTH_ARMS0 = BOT_ARMS.map((id, i) => i == 6 ? 'launcher' : id);
/* (0.32.0, Part 3d item 7) in team deathmatch the first of each side's eight (a carbine before) carries the Retro Carbine as the carbine
   is carried (the same on both sides). King of the hill keeps its bots: with it, its battles of bots came out shorter than the 12
   minutes their checks hold them to (flashpoint_strikes_t.js 35), whichever carbine it took; Bulwark, Dreadnought and raids keep theirs */
const RETRO = {tdm: 0}, KOTH_ARMS = KOTH_ARMS0;
const suitFor = (id, side) => id == 'carbine' ? SUIT0 : Object.assign({}, SUIT0, {w: {[id]: Ar.base(id), [side || 'pistol']: Ar.base(side || 'pistol')}});
const BOT_SUITS = Object.fromEntries([...new Set(BOT_ARMS.concat(TDM_ARMS, KOTH_ARMS))].map(id => [id, suitFor(id, BOT_SIDE[id])])), OLD_SUITS = Object.fromEntries([...new Set(OLD_ARMS)].map(id => [id, suitFor(id)]));
/* (0.30.0, Part 3c item 5) in the halls (team deathmatch), the seventh of each side's eight (a carbine there) wears a heavy frame (the heavy assault's
   numbers) and carries the neutron lancer as its heavy weapon, beside its carbine: one bot in eight, and the same on both sides. It
   draws the lancer only for a shot the lancer is for (lanceAt) and once its coils are charged; the carbine for the rest. King of the
   hill, Bulwark, Dreadnought and raids keep their bots as they were (their battles were weighed with medium frames) */
const LANCER = 6;
BOT_SUITS.lancer = Object.assign({}, SUIT0, {frame: 'heavy-assault', size: 'heavy', hp: 125, sh: 40, speed: 0.84, jump: 0.7, inj: 0, w: {carbine: Ar.base('carbine'), neutron: Ar.base('neutron')}});
/* (0.27.0) a bot with a sidearm of its own draws it when its target is nearer than CLOSE[0] m, and goes back to its primary past CLOSE[1] */
const CLOSE = [20, 30];
const fullAmmo = s => Object.fromEntries(Object.entries(s.w).map(([id, w]) => [id, {mag: w.mag, res: w.reserve}]));
const primary = s => Ar.carried(s.w)[0];
/* the weapon in hand made ready: nothing charged or spinning (its heat stays with it) */
const atRest = u => { u.charge = 0; u.spin = 0; u.armed = false; u.burst = 0; u.pull = false; u.loading = false; u.runN = 0; u.racked = false; Lk.drop(u) };   /* (0.27.0: a burst cut short, a pull forgotten) */
const ended = u => { u.lost = (u.lost || 0) + 1; if (u.lostBy) u.lostBy[u.fit] = (u.lostBy[u.fit] || 0) + 1 };   /* (a clone lost: VITALS TERMINATED, Part 2c item 5) */
const WEAPONS = Ar.ARMS;
/* (0.32.0, Part 3d item 1) the way a weapon with two (W.modes) is set to fire: each soldier's own, per weapon, its first at the start */
const modeOf = (u, id) => { const W = WEAPONS[id || u.weapon]; return W.modes ? (u.modes && u.modes[id || u.weapon]) || W.modes[0] : null };
/* (0.32.0) how long a reload takes: a tier's own (Ws.reload with a round chambered, Ws.reloadE from empty) where it has one, else the
   weapon's, faster by a tier's `quick` */
const reloadOf = (W, Ws, empty) => (empty && (Ws.reloadE || W.reloadEmpty) || Ws.reload || W.reload) / (Ws.quick || 1);
/* (0.8.0) the bash: dmg, how far from body to body (m) and to either side (radians), when it lands, how long until the next,
   how long the weapon can't fire, and the push (m/s). *start* */
/* (0.26.0) a carrier going down overhead (Rifthelm's orbit.js ORB: sink, blast): its cascade, then the ringed blast (s) */
const SINK = {CASCADE: 2.6, BLAST: 3};
/* (0.32.0) how long before an empty reload's end the charging handle is pulled and let go */
const RACK = 0.45;
const BASH = {dmg: 55, reach: 1.9, arc: 0.75, land: 0.15, every: 0.9, hold: 0.5, push: 3, bot: 2.2};
const GRENADE = {fuse: 2.5, radius: 4.5, dmg: 140, speed: 16};
const DIFF = {rookie: {aim: 0.7, react: 0.55}, pilot: {aim: 1, react: 0.35}, admiral: {aim: 1.25, react: 0.22}};
const SPEED = {walk: 4.6, sprint: 7.0, crouch: 2.2, bot: 5.1};
const NAMES = {A: ['Vesk', 'Halloran', 'Ruuth', 'Ostrander', 'Kaile', 'Merrow', 'Dunmore', 'Tasker'], B: ['Ilith', 'Saarvo', 'Quenn', 'Brask', 'Tollis', 'Yvane', 'Corrow', 'Hesk']};
const PLAYER = 'A1';
/* opts: {seed, diff, g (the world's gravity in g), hull {A, B}, bots (true: the player's place taken by a bot too), names,
   wx (fp-sky.js weather: how far one sees, moment by moment), dark (0 day to 1 a moonless night);
   (0.3.0) suit (the player's, fp-gear.js derive), clones (how many clones' worth of its stock there is), suitStd (what
   the player wears once that runs out); (0.5.0) air (the world's, in bars: 0 none, 1 the usual); (0.7.0) breath (false where
   the air can't be breathed without a seal);
   (0.10.0) mode ('koth' or 'tdm'), field (fp-halls.js's id, for a confined place), refit(i, lost) (the player's fitting i as its
   stock allows after the clones lost in each, lost[i]: {suit, out (its stock has run out)}), fit (the one worn at first);
   (0.14.0) squad (Bulwark's: one to six), fitting (the player's fitting as worn, fp-gear.js effective), quick (Bulwark's breaks
   cut to 3 s: the tests)};
   (0.24.0) orbit (in a battle joined to an assault: {c, level}, the control on its day and what it drifts towards, side A's way;
   fp-orbit.js); (0.25.0) stripped ({A, B}: whose capital ship has its shields stripped by pilots in orbit, as the assault's record
   has it: a cannon pulse takes 1/20 of that ship's hull, not 1/30), calls (false: no strikes or supply drops, for the tests);
   (0.36.0) seats ({A1: seat, B4: seat...}: the people, seat {name, suit, suitStd, clones, fitting, fit, refit, build, kept}, as the
   options of the same names above are for the one player; build the people whose body it is; kept what leave() gave back), me
   (which of them is this game's own, or none); (0.39.0) ff (friendly fire: spares()) */
function make(opts) {
	opts = opts || {};
	const R = rng(opts.seed == null ? 1 : opts.seed), diff = DIFF[opts.diff] ? opts.diff : 'pilot';
	const F = opts.field ? (Hl && Hl.field(opts.field)) || (Rd && Rd.field(opts.field)) || Fd : Fd, {BASE, groundAt} = F, tdm = opts.mode == 'tdm', bwk = opts.mode == 'bulwark' && !!F.ANCHOR, drd = opts.mode == 'dread' && !!F.ROAD_FIELD, rdd = opts.mode == 'raid' && !!F.RAID;
	const S = {F, mode: tdm ? 'tdm' : bwk ? 'bulwark' : drd ? 'dread' : rdd ? 'raid' : 'koth', refit: opts.refit || null, t: 0, seq: 0, R, Rm: rng((opts.seed == null ? 1 : opts.seed) ^ 0x5eed17), Rb: rng((opts.seed == null ? 1 : opts.seed) ^ 0xba5b), breath: opts.breath !== false, diff, g: opts.g || 1, air: opts.air == null ? 1 : opts.air, slugs: [], shells: 0, shellHit: new Set(), trails: [], wx: opts.wx || null, dark: opts.dark || 0, vis: 130, dirt: opts.dirt || {kind: 'mud', rate: 0.45}, units: [], bolts: [], hits: [], events: [], radio: [], kills: [], pods: [], nades: [], pulses: [],
		ring: {p: 0, held: null, heldAt: 0, contested: false, lastShot: 0, lastSide: null}, hull: {A: opts.hull ? opts.hull.A : 1, B: opts.hull ? opts.hull.B : 1}, said: {}, wave: {A: 0, B: 0}, over: 0, winner: null, how: null, shots: {A: 0, B: 0},
		playerId: opts.seats ? (opts.me && opts.seats[opts.me] ? opts.me : null) : opts.bots ? null : PLAYER, seated: !!opts.seats, seats: [], joins: {}, executions: 0, stats: {shots: 0, through: 0, broke: {}}, story: []};
	if (opts.ff) S.ff = true;   /* (0.39.0) */
	S.h0 = {A: S.hull.A, B: S.hull.B};   /* (0.29.1) the hulls it began with, for its story */
	const names = opts.names || NAMES, seats = opts.seats || (opts.bots ? {} : {[PLAYER]: {suit: opts.suit, suitStd: opts.suitStd, clones: opts.clones, fitting: opts.fitting, fit: opts.fit, refit: opts.refit, build: opts.peoples && opts.peoples.me}}), manned = Object.keys(seats);
	/* (0.14.0) Bulwark: the squad alone, the player first (A1), then A0, A2...; each with a fitting the suit comes from */
	/* (0.20.2, the owner, 2026-12-19) and Core Security's own soldiers (opts.npc) in the empty slots after them */
	const sq = Math.max(1, Math.min(6, opts.seats ? manned.length : opts.squad || 1)), npcs = bwk ? Math.max(0, Math.min(6 - sq, opts.npc || 0)) : 0;
	const who = bwk ? (opts.seats ? [1, 0, 2, 3, 4, 5].sort((a, b) => !!seats['A' + b] - !!seats['A' + a]) : [1, 0, 2, 3, 4, 5]).slice(0, sq + npcs).map(i => ['A', i]) : ['A', 'B'].flatMap(side => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [side, i]));
	/* one soldier: a person's (seat), or a bot's */
	const unit = (side, i, seat) => { const b = BASE[side], dir = side == 'A' ? -1 : 1;
		const m = side == 'A' ? 1 : -1;   /* side B mirrors side A through the centre, as the field does */
		const mine = !!seat; const old = drd || rdd, arms = old ? OLD_ARMS : tdm ? TDM_ARMS : bwk ? BOT_ARMS : KOTH_ARMS; let place = (old ? OLD_SUITS : BOT_SUITS)[drd && side == (opts.attack ? 'B' : 'A') && i == 6 ? 'coil' : arms[i]], suit, fitting = null, placeFit = null;   /* (0.16.0: Dreadnought's defenders, two with the coil gun) */
		if (tdm && i == LANCER) place = BOT_SUITS.lancer;   /* (0.30.0) */
		if (bwk && Gr()) { const G = Gr(); const fr = i == 0 ? 'medium-support' : 'medium-assault'; placeFit = BOT_ARMS[i] == 'carbine' ? G.stockFit(fr) : G.put(G.stockFit(fr), 'mount.medium', G.ref(BOT_ARMS[i]));   /* (0.15.0: A0 a support frame, for sentries) */ fitting = mine && seat.fitting ? JSON.parse(JSON.stringify(seat.fitting)) : placeFit; place = G.derive(placeFit) }
		suit = !mine ? place : seat.suit || (fitting ? Gr().derive(fitting) : SUIT0);
		const u = {id: side + i, suit, clones: mine && seat.clones != null ? seat.clones : null, suitStd: mine ? seat.suitStd || null : null, refit: mine && seat.refit || null, lost: 0, cloakE: suit.cloak, cloaked: false, side, i, name: (mine && seat.name) || names[side][i] || side + i, bot: !mine, x: b.x + m * (i - 3.5) * 4, z: b.z + dir * (6 + (i % 3) * 3), y: 0, vx: 0, vz: 0, vy: 0, yaw: side == 'A' ? Math.PI : 0, pitch: 0,
			hp: suit.hp, sh: suit.sh, hurtAt: -99, state: 'alive', downT: 0, downs: 0, respawn: 0, phase: 0, crouch: false, onGround: true, weapon: primary(suit), charge: 0, heat: 0, vent: 0, spin: 0, armed: false, hotAt: -9, swapT: 0, cd: R() * 0.8, reload: 0,
			ammo: fullAmmo(suit), nades: suit.nades, medic: i == 1 || i == 4, inj: suit.inj, reviving: null, reviveT: 0, aim: null, aimAt: -9, goal: null, goalAt: -9, walk: R() * 6, born: 0, fall: 0,
			pts: {kills: 0, assists: 0, deaths: 0, revives: 0, obj: 0, caps: 0, execs: 0}, dmgBy: {}, pace: 0.9 + R() * 0.2, lane: m * [-36, 0, 36, -18, 18, -48, 48, 0][i], spawnPick: null};
		/* (0.6.0, Part 2b) the people whose body it is (the side's power's; the player's own); dirt, looks only (item 8) */
		const folk = opts.peoples && opts.peoples[side] || 'balanced'; u.build = mine && seat.build || folk; So.clean(u);
		u.mods = Dm.fit(suit); u.air = airOf(suit); u.raise = u.sway = 0; Lk.drop(u); u.bashAt = -9; u.bashing = false;
		u.place = {name: names[side][i] || side + i, build: folk, suit: place, fitting: placeFit, pace: u.pace};   /* (0.36.0: what a bot has here) */
		if (suit === BOT_SUITS.lancer) { u.pace *= suit.speed; u.nload = 0 }   /* (0.30.0: a heavy frame's pace; its lancer's coils) */
		u.fit = (mine ? seat.fit : opts.fit) || 0; u.lostBy = {}; u.y = groundAt(u.x, u.z); if (bwk) { u.fitting = fitting; u.res = 0; u.spent = 0; if (!mine && S.units.length >= sq) { u.npc = true; u.bot = true; u.name = (opts.npcNames || [])[S.units.length - sq] || u.name; u.place.name = u.name } }
		if (mine) kept(u, seat.kept);
		S.units.push(u); return u };
	S.unit = unit;
	for (const [side, i] of who) unit(side, i, seats[side + i]);
	S.seats = manned.filter(id => S.units.some(u => u.id == id));
	S.orbit = opts.orbit && Or ? Or.begin(Object.assign({seed: opts.seed}, opts.orbit)) : null;   /* (0.24.0) */
	/* (0.25.0, "The next items" entry 3) a ship stripped of its shields takes half again from each pulse (assaults.js hitShare);
	   the squad leaders' strikes and supply drops (fp-strike.js), with their own draws */
	const st0 = opts.stripped || {};
	S.stripped = {A: !!st0.A, B: !!st0.B}; S.hitK = {A: st0.A && Sr ? Sr.hitShare(true) : HIT, B: st0.B && Sr ? Sr.hitShare(true) : HIT};
	if (S.orbit) S.orbit.stripped = S.stripped;
	S.Rc = rng((opts.seed == null ? 1 : opts.seed) ^ 0xca115); S.calls = null;
	if (tdm) Td.begin(S);
	S.seed0 = opts.seed == null ? 1 : opts.seed; Gn.begin(S);
	if (bwk) { S.api = API; Bw.begin(S, opts) }
	/* (0.16.0) Dreadnought: the convoy on its road; each side starting at its ground (the attackers behind the convoy) */
	if (rdd) { S.api = API; Ra.begin(S, opts) }   /* (0.20.0) */
	if (Sr && (S.mode == 'koth' || drd)) Sr.begin(S, opts);
	if (drd) { S.api = API; Dr.begin(S, opts); for (const u of S.units) { const b = S.F.BASE[u.side]; if (u.side == S.dr.def) { const p = Dr.defAt(S, u); u.x = p.x; u.z = p.z; S.F.clearOf(u) } else { u.x = b.x + (u.i - 3.5) * 3; u.z = b.z + (u.i % 2 ? 3 : -3) } u.y = S.F.groundAt(u.x, u.z); u.yaw = u.side == S.dr.att ? 0 : Math.PI } }
	/* (in a confined place each side starts round its relays) */
	if (F.CLOSE) for (const u of S.units) { const rs = F.RELAYS.filter(r => r.side == u.side), r = rs[u.i % rs.length], q = r.near[Math.floor(S.R() * r.near.length)]; u.x = F.nav.x[q]; u.z = F.nav.z[q]; u.y = F.nav.y[q] }
	return S;
}
const alive = u => u.state == 'alive';
const reach0 = u => u.aim ? Math.hypot(u.aim.x - u.x, u.aim.z - u.z) : 1e9;   /* (how far a bot's target is) */
/* (0.7.0) the rebreather's reserve, in seconds: the suit's (60 in Standard gear) */
const airOf = suit => suit.reserve || 60;
const works = Dm.works;
const live = u => u.state == 'alive' && u.phase <= 0;
const byId = (S, id) => S.units.find(u => u.id == id);
const player = S => S.playerId ? byId(S, S.playerId) : null;
/* ---------- (0.36.0, Stage D Part D1) people coming and going ---------- */
const people = S => S.seats.map(id => byId(S, id)).filter(u => u && !u.bot);
/* the controls of one of them this step (I: by soldier in a battle with seats, else the one player's); none heard: standing still */
const ctl = (S, I, u) => S.seated ? I[u.id] || {yaw: u.yaw, pitch: u.pitch} : I;
/* (0.37.0) a step taken against the others where its player saw them: at time `see`, BACK s ago at most (S.past: the last steps'
   places, kept by step() while S.keep). Whatever the step does to them (a push) stays done */
const BACK = 0.3;
function remember(S) { const P = S.past || (S.past = []); P.push({t: S.t, at: S.units.map(u => [u, u.x, u.y, u.z, u.born])}); while (P.length && S.t - P[0].t > BACK + 0.1) P.shift() }
function asSeen(S, u, see, f) {
	const P = S.past; if (!P || P.length < 2 || !(see < S.t)) return f(); see = Math.max(see, S.t - BACK);
	let i = P.length - 1; while (i > 0 && P[i].t > see) i--; const a = P[i], b = P[Math.min(P.length - 1, i + 1)], k = b.t > a.t ? Math.max(0, Math.min(1, (see - a.t) / (b.t - a.t))) : 0, was = new Map(b.at.map(q => [q[0], q])), moved = [];
	for (const [e, x, y, z, born] of a.at) { const q = was.get(e); if (e == u || !q || born != e.born || q[4] != e.born || Math.hypot(q[1] - x, q[3] - z) > 3) continue; const n = [x + (q[1] - x) * k, y + (q[2] - y) * k, z + (q[3] - z) * k]; moved.push([e, e.x, e.y, e.z, n]); [e.x, e.y, e.z] = n }
	try { return f() } finally { for (const [e, x, y, z, n] of moved) { e.x = x + (e.x - n[0]); e.y = y + (e.y - n[1]); e.z = z + (e.z - n[2]) } } }
const act = (S, u, I) => { const c = ctl(S, I, u); return S.keep && c.see != null ? asSeen(S, u, c.see, () => stepPlayer(S, u, c)) : stepPlayer(S, u, c) };
const JOIN = 20;   /* seconds a bot whose place is asked for fights on, at most, before it is called back */
function kept(u, k) { if (!k) return; Object.assign(u.pts, k.pts); u.lost = k.lost || 0; u.lostBy = Object.assign({}, k.lostBy) }
/* whether someone may take this place: a bot's, on a side people fight on, with clones left */
function free(S, id) { if (S.over || S.joins[id] || !/^[AB][0-7]$/.test(id) || (id[0] == 'B' && (S.bw || S.raid))) return false;
	const u = byId(S, id); return u ? u.bot && !(u.out && u.state == 'dead') : !!S.bw && +id[1] < 6 }
/* the place on a side to give a newcomer: one whose bot is down for good now, else the first; null: none */
function vacant(S, side) { const n = S.bw ? 6 : 8, ids = []; for (let i = 0; i < n; i++) ids.push(side + i); const open = ids.filter(id => free(S, id)), at = id => { const u = byId(S, id); return !u || u.state == 'dead' ? 0 : u.state == 'downed' ? 1 : 2 };
	return open.sort((a, b) => at(a) - at(b) || a.localeCompare(b))[0] || null }
/* a person takes a bot's place, at its next clone (JOIN s at most). false: not this place */
function join(S, id, seat) { if (!free(S, id)) return false; S.seated = true; S.joins[id] = {seat: seat || {}, at: S.t};
	/* (Bulwark's squad grows: a place nobody stood in) */
	if (!byId(S, id)) { const u = S.unit(id[0], +id[1], null); u.npc = true; u.state = 'dead'; u.respawn = 0; u.fall = 9 }
	return true }
function joining(S) { for (const id in S.joins) { const u = byId(S, id); if (!u) { delete S.joins[id]; continue }
	if (u.state == 'dead') { if (u.respawn > 3) u.respawn = 3; continue }
	if (S.t - S.joins[id].at < JOIN) continue;
	atRest(u); u.state = 'dead'; u.respawn = 1; u.termAt = S.t; u.termBy = null; u.termHow = 'recalled'; u.aim = null; u.reviving = null; u.fall = 0; if (S.dr && u.side == S.dr.def) S.dr.reinf++; ev(S, 'recalled', {id, x: u.x, z: u.z}) } }
/* the new clone is the newcomer's */
function sit(S, u) { const q = S.joins[u.id].seat; delete S.joins[u.id]; S.seats.push(u.id); u.bot = false; u.npc = false; u.restock = false;
	u.name = q.name || u.name; u.build = q.build || u.build; u.clones = q.clones != null ? q.clones : null; u.suitStd = q.suitStd || null; u.refit = q.refit || null; u.fit = q.fit || 0; u.fitPick = null; u.spawnPick = null; u.outSaid = false;
	u.pts = {kills: 0, assists: 0, deaths: 0, revives: 0, obj: 0, caps: 0, execs: 0}; u.lost = 0; u.lostBy = {}; kept(u, q.kept);
	if (S.bw) { S.bw.recount = true; const own = q.kept && q.kept.fitting || q.fitting; if (own) u.fitting = JSON.parse(JSON.stringify(own)); u.suit = !(q.kept && q.kept.fitting) && q.suit || Gr().derive(u.fitting) }   /* (kept.fitting: what the mission's residue had bought them) */ else u.suit = q.suit || SUIT0;
	u.fireHeld = u.nadeHeld = u.pull = false; u.yaw = u.yaw || 0; u.pitch = 0; ev(S, 'joined', {id: u.id, name: u.name}) }
/* a person goes: a bot carries on where they stood, in what they wore till its next clone (at once, if a bot can't use their
   weapon). What was theirs is given back: their score, and the clones lost in each fitting; join()'s seat.kept takes it again */
function leave(S, id) { if (S.joins[id]) { delete S.joins[id]; return null } const u = byId(S, id); if (!u || u.bot || !S.seats.includes(id)) return null;
	const was = {name: u.name, pts: u.pts, lost: u.lost, lostBy: u.lostBy, fit: u.fit, fitting: S.bw ? u.fitting : null}, p = u.place; S.seats = S.seats.filter(x => x != id); if (S.playerId == id) S.playerId = null; S.seated = true;
	u.bot = true; u.name = p.name; u.pts = {kills: 0, assists: 0, deaths: 0, revives: 0, obj: 0, caps: 0, execs: 0}; u.lost = 0; u.lostBy = {}; u.clones = null; u.suitStd = null; u.refit = null; u.restock = true;
	atRest(u); u.reload = 0; u.fireHeld = u.nadeHeld = u.unbraced = false; u.aim = null; u.goal = null; u.goalAt = -9; u.node = null; u.post = null; u.way = null; u.reviving = null; u.repairing = null; u.reviveT = 0; u.crouch = false; u.cloaked = false; u.lob = false;
	if (S.bw) { u.npc = true; S.bw.recount = true; delete S.bw.ready[id] }
	if (Ar.carried(u.suit.w).some(w => !WEAPONS[w].bot)) { const hp = u.hp / u.suit.hp, sh = u.sh / Math.max(1, u.suit.sh); restock(u); u.hp = u.suit.hp * hp; u.sh = Math.min(u.suit.sh, u.suit.sh * sh); u.mods = Dm.fit(u.suit); u.ammo = fullAmmo(u.suit); u.nades = u.suit.nades; u.inj = u.suit.inj; u.cloakE = u.suit.cloak }
	if (!u.suit.w[u.weapon] || u.state == 'alive') { u.weapon = primary(u.suit); const a = u.ammo[u.weapon]; if (a && a.mag <= 0) a.mag = u.suit.w[u.weapon].mag; u.swapT = 0; u.cd = 0.5 }
	ev(S, 'leftseat', {id, name: was.name}); return was }
/* a bot's own things again */
function restock(u) { const p = u.place; u.restock = false; u.suit = p.suit; u.build = p.build; u.pace = p.pace * (p.suit === BOT_SUITS.lancer ? p.suit.speed : 1); if (p.fitting) u.fitting = JSON.parse(JSON.stringify(p.fitting)) }
/* what a person asks of a mode besides their controls (I.orders: [{k, ...}]; the page of a battle played alone asks the mode itself):
   buy {slot} and mend {id} at Bulwark's quartermaster, ready {}, place {} (a sentry), plant {} (a charge on the Dreadnought). Each is
   looked at here, since in a room it comes from another computer */
function order(S, u, o) { if (!o || S.over || u.state != 'alive') return false; const Q = S.F.QM, at = S.bw && S.bw.phase == 'break' && Q && Math.hypot(u.x - Q.x, u.z - (Q.z - 1.5)) < 3.5;
	if (o.k == 'buy') return !!at && Bw.offers(u).some(x => x.slot === o.slot) && Bw.buy(S, u, o.slot, API);
	if (o.k == 'mend') return !!at && Bw.repair(S, u, o.id, API);
	if (o.k == 'ready') { if (!S.bw || S.bw.phase != 'break') return false; S.bw.ready[u.id] = true; return true }
	if (o.k == 'place') return !!S.bw && Bw.place(S, u, API);
	if (o.k == 'plant') return !!S.dr && Dr.plant(S, u, API);
	return false }
function say(S, side, key, v) { S.radio.push({t: S.t, side, key, v: v || {}}); if (S.radio.length > 60) S.radio.splice(0, S.radio.length - 60) }
function ev(S, type, o) { S.events.push(Object.assign({t: S.t, type, n: ++S.seq}, o)) }   /* (n: a count that trimming doesn't move, for the sounds and the HUD) */
const eyeH = u => u.rift ? u.h * 0.85 : u.state == 'downed' ? 0.35 : u.crouch ? 1.05 : 1.6;
const chestH = u => u.rift ? u.h * (u.kind == 'hivewalker' ? 0.6 : 0.55) : u.state == 'downed' ? 0.3 : u.crouch ? 0.8 : 1.25;
/* (0.2.0, Part 1c items 6 and 7) how far a soldier sees another: 130 m, less in fog, snow, dust and storms (the
   weather's own distance); at night only 30 m (more by moonlight; the owner, 2026-12-14) unless the other shows a lamp or has just fired */
function sightOf(S, e) { let v = Math.min(130, S.vis || 130); if (e.cloaked) return Math.min(v, 6);
	if (S.bw && S.bw.cond == 'haze') v = Math.min(v, e.lamp || S.t - (e.firedAt || -9) < 1.5 ? 60 : 22);   /* (0.15.0) Bulwark's haze: past 22 m, only what is lit or firing */ if (!S.dark) return v; const lit = e.lamp || S.t - (e.firedAt || -9) < 1.5; return lit ? v : Math.min(v, 30 + (130 - 30) * (1 - S.dark)) }
function sees(S, u, e) { return Math.hypot(e.x - u.x, e.z - u.z) < sightOf(S, e) && !S.F.blocked(u.x, u.y + eyeH(u), u.z, e.x, e.y + chestH(e), e.z) }
function relayFor(S, side) { return S.ring.held == side && !S.raid ? FWD : S.F.BASE[side] }   /* (0.20.0: a raid's stockpile is no relay) */
/* how long a clone takes to come back: the suit's own time, half of it in team deathmatch */
const backIn = (S, u) => u.suit.respawn * (S.mode == 'tdm' ? Td.BACK : 1);
const API = {WEAPONS, LIMIT, say: (...a) => say(...a), ev: (...a) => ev(...a), byId: (...a) => byId(...a), works: (...a) => works(...a),   /* (what fp-tdm.js calls) */
	/* (0.14.0: and fp-bulwark.js) */ hurt: (...a) => hurt(...a), finish: (...a) => terminateDowned(...a), sees: (...a) => sees(...a), aimK: S => DIFF[S.diff].aim, sight: (...a) => sightOf(...a), chest: e => chestH(e), guns: Gn, respawn: (...a) => respawn(...a), fit: s => Dm.fit(s)};
/* where a clone comes back: within 25 m of the relay, the point farthest from the enemy and out of sight if there is one */
function spawnPoint(S, u, at) { const R = S.R, {topAt, groundAt, blocked} = S.F; let best = null, bs = -1;
	for (let k = 0; k < 14; k++) { const a = R() * 6.283, d = 4 + R() * 21, x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d; if (topAt(x, z) > groundAt(x, z) + 0.1 || Math.abs(x) > 118 || Math.abs(z) > 118) continue;
		let m = 1e9, seen = false; for (const e of S.units) if (e.side != u.side && alive(e)) { const dd = Math.hypot(e.x - x, e.z - z); m = Math.min(m, dd); if (dd < 70 && !blocked(e.x, e.y + 1.6, e.z, x, groundAt(x, z) + 1.2, z)) seen = true }
		const sc = m + (seen ? 0 : 60); if (sc > bs) { bs = sc; best = [x, z] } }
	return best || [at.x + 3, at.z + 3] }
/* (0.39.0, docs/plan-flashpoint-stage-d.md Part D4 item 6) whom a shot or a blast passes by: one's own side, but with friendly fire
   (opts.ff, a room's choice) a person's own fire hurts whoever stands in it, themselves and the downed excepted. A bot's never does */
const spares = (S, side, from, e) => e.side == side && !(S.ff && e.id != from && e.state == 'alive' && S.seats.includes(from));
/* a killing blow: downed, or terminated (an explosive, the head, or downed once already in this life) */
function down(S, u, by, explosive, head) {
	const term = explosive || head || u.downs >= 1;
	atRest(u); u.pts.deaths++; u.hp = 0; u.sh = 0; u.aim = null; u.reviving = null; u.reviveT = 0;
	const k = byId(S, by); if (k && S.ff && k.side == u.side) { k.pts.ff = (k.pts.ff || 0) + 1; ev(S, 'friendly', {id: u.id, by}) }   /* (0.39.0: one's own brought down: no kill, and a fine on the slip) */
	else if (k) { k.pts.kills++; for (const id of Object.keys(u.dmgBy)) if (id != by && S.t - u.dmgBy[id] < 10) { const a = byId(S, id); if (a && a.side == k.side) a.pts.assists++ } }
	if (S.mode == 'tdm') Td.kill(S, k, u, API);
	u.dmgBy = {}; S.kills.push({t: S.t, by, of: u.id, term: term || !!u.rift}); if (S.kills.length > 40) S.kills.shift();
	ev(S, 'down', {id: u.id, by, term: term || !!u.rift, explosive: !!explosive, head: !!head, x: u.x, z: u.z, rift: u.rift ? u.kind : null});
	/* (0.14.0) one of the Riftborn: dead at once (fp-bulwark.js: its residue, the seed dropped, a burst) */
	if (u.rift) { if (S.bw) Bw.die(S, u, k, API); return }
	u.bashing = false;
	if (term) { u.state = 'dead'; ended(u); u.respawn = backIn(S, u); u.fall = 0; u.termAt = S.t; u.termBy = by; u.termHow = explosive ? 'explosive' : head ? 'head' : 'twice' }
	else { u.state = 'downed'; u.downs++; u.downT = DOWN; u.fall = 0; u.downAt = S.t }
}
/* w: the weapon, whose family says what the hit does to a shield and to armour (fp-arms.js FAM); a share of a needle's
   goes through a shield */
function hurt(S, e, dmg, by, explosive, head, w) {
	if (S.ghost || !alive(e) || e.phase > 0 || S.over) return false;
	if (e.rift && S.bw) { dmg = Bw.taken(S, e, dmg, by, explosive, w, API); if (!(dmg > 0)) return false }   /* (0.14.0: shells and plates) */
	const K = w && WEAPONS[w] && Ar.FAM[WEAPONS[w].fam] || {sh: 1, hp: 1}, hp0 = e.hp; let d = dmg, past = 0;
	if (e.sh > 0) { if (K.through) { past = d * K.through; d -= past } const s = Math.min(e.sh, d * K.sh); e.sh -= s; d -= s / K.sh; if (d < 1e-9) d = 0 } e.hp -= (d + past) * K.hp; e.dmgBy[by] = S.t; e.hurtAt = S.t; e.hitBy = by;
	if (e.hp > 0) ev(S, 'struck', {id: e.id, by, loss: Math.max(0, hp0 - e.hp), left: e.hp / e.suit.hp});
	if (e.hp <= 0) { down(S, e, by, explosive, head); return true }
	if (e.hp < hp0 && !e.rift) for (const id of Dm.hit(e, hp0 - e.hp, S.Rm, head, explosive)) { S.stats.broke[id] = (S.stats.broke[id] || 0) + 1; ev(S, 'broke', {id: e.id, mod: id, x: e.x, z: e.z}) }
	return false }
/* (0.8.0) a bash begun, and landing: on the nearest enemy standing in reach and in front, nothing between */
const canBash = (S, u, every) => S.t - u.bashAt >= every && !u.bashing && !(u.swapT > 0) && !u.reviving;
function bash(S, u) { u.bashAt = S.t; u.bashing = true; u.charge = 0; u.phase = 0; ev(S, 'bash', {id: u.id}) }
function inReach(S, u) { let hit = null, bd = BASH.reach;
	for (const e of S.units) { if (e.side == u.side || !live(e)) continue; const dx = e.x - u.x, dz = e.z - u.z, d = Math.hypot(dx, dz); if (d >= bd || Math.abs(e.y - u.y) > 1.2) continue;
		const off = Math.atan2(dx, dz) - u.yaw; if (d > 0.5 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > BASH.arc) continue; if (S.F.blocked(u.x, u.y + chestH(u), u.z, e.x, e.y + chestH(e), e.z)) continue; bd = d; hit = e }
	return hit }
function stepBash(S, u) { if (!u.bashing || S.t - u.bashAt < BASH.land) return; u.bashing = false; if (S.ghost) return; const e = inReach(S, u); if (!e) return;
	const n = Math.hypot(e.x - u.x, e.z - u.z) || 1, push = e.rift ? BASH.push / Math.max(1, e.r * 2.5) : BASH.push; e.vx += (e.x - u.x) / n * push; e.vz += (e.z - u.z) / n * push; if (e.rift && S.bw) Bw.bashed(S, e, API);
	ev(S, 'bashed', {id: e.id, by: u.id, x: e.x, z: e.z}); hurt(S, e, BASH.dmg, u.id, false, false); ev(S, 'hit', {id: e.id, by: u.id, head: false}) }
function terminateDowned(S, e, by) { e.state = 'dead'; ended(e); e.respawn = Math.max(0, backIn(S, e) - (S.t - e.downAt)); e.termAt = S.t; e.termBy = by; e.termHow = 'executed'; e.fall = Math.max(e.fall, 1); ev(S, 'execute', {id: e.id, by}); const k = byId(S, by); if (k) k.pts.execs++ }
/* ---------- the player's shot: a ray, with spread, against bodies, heads and the field ---------- */
function rayHits(o, d, a, b, r) {   /* the nearest t along o + d t (d unit) within r of the segment a-b, or null */
	const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ao = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], ee = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2], de = d[0] * ab[0] + d[1] * ab[1] + d[2] * ab[2];
	const da = d[0] * ao[0] + d[1] * ao[1] + d[2] * ao[2], ea = ab[0] * ao[0] + ab[1] * ao[1] + ab[2] * ao[2], den = dd * ee - de * de;
	let t = den > 1e-9 ? (de * ea - ee * da) / den : 0, s = ee > 1e-9 ? (ea + t * de) / ee : 0; s = Math.max(0, Math.min(1, s)); t = Math.max(0, (s * de - da) / dd);
	const p = [o[0] + d[0] * t - a[0] - ab[0] * s, o[1] + d[1] * t - a[1] - ab[1] * s, o[2] + d[2] * t - a[2] - ab[2] * s], dist = Math.hypot(p[0], p[1], p[2]);
	if (dist > r) return null; return Math.max(0, t - Math.sqrt(r * r - dist * dist)) }
function bodyOf(u) {   /* the body's segment and the head's centre */
	/* (0.14.0) one of the Riftborn: by its own size (a Skitter long and low; the Hivewalker's body high on its legs) */
	if (u.rift) { const h = u.h; if (u.look == 'skitter') { const fx = Math.sin(u.yaw) * 0.45, fz = Math.cos(u.yaw) * 0.45, y = u.y + 0.35; return {a: [u.x - fx, y, u.z - fz], b: [u.x + fx * 0.6, y, u.z + fz * 0.6], r: u.r * 0.7, head: [u.x + fx * 1.05, y + 0.08, u.z + fz * 1.05], hr: 0.16} }
		if (u.kind == 'hivewalker') return {a: [u.x, u.y + h * 0.42, u.z], b: [u.x, u.y + h * 0.78, u.z], r: u.r, head: [u.x + Math.sin(u.yaw) * u.r * 1.4, u.y + h * 0.66, u.z + Math.cos(u.yaw) * u.r * 1.4], hr: 1.4};
		return {a: [u.x, u.y + h * 0.08, u.z], b: [u.x, u.y + h * 0.8, u.z], r: u.r, head: [u.x + Math.sin(u.yaw) * u.r * 0.4, u.y + h * 0.9, u.z + Math.cos(u.yaw) * u.r * 0.4], hr: Math.max(0.16, u.r * 0.45)} }
	if (u.state == 'downed') { const fx = Math.sin(u.yaw), fz = Math.cos(u.yaw), y = u.y + 0.25; return {a: [u.x - fx * 0.7, y, u.z - fz * 0.7], b: [u.x + fx * 0.5, y, u.z + fz * 0.5], r: 0.32, head: [u.x + fx * 0.85, y, u.z + fz * 0.85]} }
	const top = u.crouch ? 1.0 : 1.45; return {a: [u.x, u.y + 0.15, u.z], b: [u.x, u.y + top, u.z], r: 0.38, head: [u.x, u.y + top + 0.23, u.z]} }
/* the spread, in degrees: from the hip (wider moving, narrower crouched) to aimed, as the weapon comes up to the eye;
   aimed, wider with the visor broken (0.7.0) */
function spreadOf(u, moving) { const Ws = u.suit.w[u.weapon], W = WEAPONS[u.weapon], hip = Ws.hip * (moving ? 1.5 : 1) * (u.crouch ? 0.7 : 1), r = u.raise;
	/* (0.32.0, Part 3d items 1 and 5) single shots aimed tighter; on automatic through its own riding rear sight, wider after a run's first shot */
	const mk = W.modes ? (modeOf(u) == 'semi' ? W.semi.ads / W.ads : Ws.sight == 'iron' && u.runN > 0 ? W.peep : 1) : 1;
	return (hip + (Ws.ads * mk * (works(u, 'visor') ? 1 : Dm.K.aim) - hip) * r) * (u.aimK || 1) }   /* (0.15.0: aimK, a storm's) */
/* (Stage D, Part D10; Part 4c item 4) a long sight (OPTICS sway, degrees) held to the eye wanders: all of it at SWAY.near m or
   nearer to what it is on, none from SWAY.far on, so a marksman's aim over open ground is as it was, and in the halls it is work.
   No weapon has a rule of its own: the place does it. u.sway: how much now, coming and going over SWAY.ease s, so that a sight
   drawn over an edge doesn't jump. Anyone cloaked is no measure (it would give them away). The bots' aim is a roll (above) and is as it was */
const SWAY = {near: 8, far: 40, ease: 0.35};
function rangeOf(S, u, yaw, pitch) { const o = [u.x, u.y + eyeH(u), u.z], c = Math.cos(pitch), d = [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c], L = SWAY.far, w = S.F.blocked(o[0], o[1], o[2], o[0] + d[0] * L, o[1] + d[1] * L, o[2] + d[2] * L);
	let best = w ? Math.hypot(w.x - o[0], w.y - o[1], w.z - o[2]) : L; for (const e of S.units) { if (e.side == u.side || e.cloaked || !(e.state == 'alive' || e.state == 'downed') || Math.hypot(e.x - u.x, e.z - u.z) > best + 2) continue; const b = bodyOf(e), t = rayHits(o, d, b.a, b.b, b.r); if (t != null && t < best) best = t }
	return best }
function stepSway(S, u, I) { const O = Ar.OPTICS[u.suit.w[u.weapon].sight], full = O && O.sway || 0; if (!full || !(u.raise > 0)) { u.sway = 0; return }
	const d = rangeOf(S, u, I.shotYaw != null ? I.shotYaw : u.yaw, I.shotPitch != null ? I.shotPitch : u.pitch), want = full * Math.max(0, Math.min(1, (SWAY.far - d) / (SWAY.far - SWAY.near)));
	const was = u.sway || 0; u.sway = Math.abs(want - was) < 0.005 ? want : was + (want - was) * Math.min(1, DT / SWAY.ease) }
/* where it has the sight at time t: [across, up], radians, a slow uneven figure, never further than u.sway; each soldier's own */
function swayOf(u, t) { const a = (u.sway || 0) * (u.raise || 0) * Math.PI / 180; if (!(a > 0)) return [0, 0]; const f = (u.i || 0) * 1.9 + (u.side == 'B' ? 0.8 : 0), w = p => t * 6.2832 / p;
	return [a * (0.7 * Math.sin(w(3.7) + f) + 0.3 * Math.sin(w(1.7) + f * 2)), a * 0.7 * (0.7 * Math.sin(w(2.9) + f + 1) + 0.3 * Math.sin(w(1.3) + f))] }
/* k: a charged shot's share of its damage (1 for the rest) */
function playerShot(S, u, yaw, pitch, moving, k) {
	const W = WEAPONS[u.weapon], Ws = u.suit.w[u.weapon], R = S.R, spr = spreadOf(u, moving) * Math.PI / 180;
	const a = R() * 6.283, s = Math.sqrt(R()) * spr, y2 = yaw + Math.cos(a) * s, p2 = pitch + Math.sin(a) * s;
	const d = [Math.sin(y2) * Math.cos(p2), Math.sin(p2), Math.cos(y2) * Math.cos(p2)], o = [u.x, u.y + eyeH(u), u.z];
	/* (0.28.0, Part 3c item 8) a shell: its pellets each a slug of its own, spread evenly inside the weapon's cone (the one shot's
	   own direction is the first's); one shot counted, and one "hit" told for the shell however many land (sid) */
	if (W.pellets) { const sid = ++S.shells; for (let i = 0; i < W.pellets.n; i++) { const a2 = R() * 6.283, s2 = Math.sqrt(R()) * spr, y3 = yaw + Math.cos(a2) * s2, p3 = pitch + Math.sin(a2) * s2;
			launch(S, u, o, i ? [Math.sin(y3) * Math.cos(p3), Math.sin(p3), Math.cos(y3) * Math.cos(p3)] : d, yaw, k, sid, i > 0) }
		return null }
	if (W.slug) { launch(S, u, o, d, yaw, k); return null }
	if (W.pierce) return beam(S, u, o, d, yaw, Ws.dmg * k);   /* (0.30.0) */
	const far = [o[0] + d[0] * W.range, o[1] + d[1] * W.range, o[2] + d[2] * W.range], wb = S.F.blocked(o[0], o[1], o[2], far[0], far[1], far[2]);
	let best = wb ? Math.hypot(wb.x - o[0], wb.y - o[1], wb.z - o[2]) : W.range, hit = null, head = false;
	for (const e of S.units) { if (spares(S, u.side, u.id, e) || !(e.state == 'alive' || e.state == 'downed')) continue; if (Math.hypot(e.x - u.x, e.z - u.z) > W.range + 2) continue;
		const B = bodyOf(e), th = rayHits(o, d, B.head, B.head, B.hr || 0.16), tb = rayHits(o, d, B.a, B.b, B.r);
		if (th != null && th < best) { best = th; hit = e; head = true } if (tb != null && tb < best - 0.001) { best = tb; hit = e; head = false } }
	const gn = Gn.onLine(S, u.side, u.id, o, d, best, rayHits); if (gn) { best = gn.t; hit = null; head = false; Gn.shot(S, gn.g, u.side, u.id, Ws.dmg * k, u.weapon, API) }   /* (Stage D, Part D10: a turret in its way) */
	const end = [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best], mz = [u.x + Math.sin(yaw) * 0.6, u.y + eyeH(u) - 0.12, u.z + Math.cos(yaw) * 0.6];
	S.bolts.push({side: u.side, x0: mz[0], y0: mz[1], z0: mz[2], x1: end[0], y1: end[1], z1: end[2], t0: S.t, dur: best / W.speed, target: hit ? hit.id : null, head, from: u.id, dmg: Ws.dmg * k, w: u.weapon, k, ray: true});
	if (!hit && !gn && wb && wb.dyn && S.dr && !S.ghost) Dr.struck(S, wb.dyn, u.weapon, Ws.dmg * k, u.id, API);   /* (0.16.0: the convoy hit) */
	S.stats.shots++;
	return hit }
/* (0.30.0, Part 3c item 10) a piercing beam: traced at once from the eye `o` along `d` (unit) to the first wall, floor, rock or hull,
   or its reach. Every enemy body (or head) on that line, nearest first, takes its share (fp-arms.js pierceShare: dmg, then 85% of
   the last), up to pierce.n of them; a downed one in its line is finished, and counts. Allies are passed through unhurt, as other
   friendly fire is. It hangs in the air as a trail (W.beam s), and a hull it stops at is struck (Dreadnought's). The first body it
   hit, or null */
function beam(S, u, o, d, yaw, dmg) {
	const W = WEAPONS[u.weapon], far = [o[0] + d[0] * W.range, o[1] + d[1] * W.range, o[2] + d[2] * W.range], wb = S.F.blocked(o[0], o[1], o[2], far[0], far[1], far[2]);
	let wall = wb ? Math.hypot(wb.x - o[0], wb.y - o[1], wb.z - o[2]) : W.range; const line = [], gn = Gn.onLine(S, u.side, u.id, o, d, wall, rayHits); if (gn) wall = gn.t;   /* (Stage D, Part D10: a turret stops it, as a hull does) */
	for (const e of S.units) { if (spares(S, u.side, u.id, e) || !(e.state == 'alive' || e.state == 'downed')) continue; if (Math.hypot(e.x - u.x, e.z - u.z) > W.range + 4) continue;
		const B = bodyOf(e), th = rayHits(o, d, B.head, B.head, B.hr || 0.16), tb = rayHits(o, d, B.a, B.b, B.r);
		if (th == null && tb == null) continue; const head = th != null && (tb == null || th < tb - 0.001), at = head ? th : tb; if (at < wall) line.push({e, at, head}) }
	line.sort((a, b) => a.at - b.at); const n = Math.min(line.length, W.pierce.n); let end = wall, first = null;
	for (let i = 0; i < n; i++) { const {e, at, head} = line[i], p = [o[0] + d[0] * at, o[1] + d[1] * at, o[2] + d[2] * at]; S.hits.push({x: p[0], y: p[1], z: p[2], t0: S.t, side: u.side, onUnit: true});
		if (S.ghost) { if (!first) first = e; if (i == W.pierce.n - 1) end = at; continue }
		if (e.state == 'downed') terminateDowned(S, e, u.id); else hurt(S, e, dmg * Ar.pierceShare(u.weapon, i) * (head ? 2 : 1), u.id, false, head, u.weapon);
		ev(S, 'hit', {id: e.id, by: u.id, head}); if (!first) first = e; if (i == W.pierce.n - 1) end = at }
	const p1 = [o[0] + d[0] * end, o[1] + d[1] * end, o[2] + d[2] * end], mz = [u.x + Math.sin(yaw) * 0.95 + Math.cos(yaw) * 0.25, u.y + eyeH(u) - 0.45, u.z + Math.cos(yaw) * 0.95 - Math.sin(yaw) * 0.25];   /* (the muzzle at the hip, to the right) */
	if (end == wall) { S.hits.push({x: p1[0], y: p1[1], z: p1[2], t0: S.t, side: u.side, onUnit: false}); if (gn) Gn.shot(S, gn.g, u.side, u.id, dmg * Ar.pierceShare(u.weapon, n), u.weapon, API); else if (wb && wb.dyn && S.dr && !S.ghost) Dr.struck(S, wb.dyn, u.weapon, dmg * Ar.pierceShare(u.weapon, n), u.id, API) }
	S.trails.push({kind: 'neutron', a: mz, b: p1, side: u.side, from: u.id, t0: S.t, life: W.beam}); if (S.trails.length > 240) S.trails.shift();
	S.stats.shots++; ev(S, 'beam', {id: u.id, bodies: n, x: p1[0], z: p1[2], len: end});
	return first }
/* (0.30.0) how charged a neutron lancer's coils are, 0 to 1 (1: a round in the chamber), for the view, the HUD and the sound */
function coilK(u) { const id = 'neutron', Ws = u.suit.w[id], am = u.ammo && u.ammo[id]; if (!Ws || !am) return 0; if (am.mag > 0) return 1;
	const full = WEAPONS[id].reload / (Ws.quick || 1); return u.bot ? Math.min(1, (u.nload || 0) / full) : u.weapon == id && u.reload > 0 ? Math.max(0, 1 - u.reload / full) : 0 }
/* (0.30.0, Part 3c item 5) whether a bot would fire its lancer at e: two or more enemies in the beam's line, up to the first wall (the
   one it marks among them), or one with W.bot.big or more health; never past its reach, nor at a lone light suit past W.bot.lone m */
function lanceAt(S, u, e) {
	const W = WEAPONS.neutron, B = W.bot, dd = Math.hypot(e.x - u.x, e.z - u.z); if (dd > B.max) return false;
	const o = [u.x, u.y + eyeH(u), u.z], c = [e.x, e.y + chestH(e), e.z], L = Math.hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]) || 1, d = [(c[0] - o[0]) / L, (c[1] - o[1]) / L, (c[2] - o[2]) / L];
	const far = [o[0] + d[0] * W.range, o[1] + d[1] * W.range, o[2] + d[2] * W.range], wb = S.F.blocked(o[0], o[1], o[2], far[0], far[1], far[2]), wall = wb ? Math.hypot(wb.x - o[0], wb.y - o[1], wb.z - o[2]) : W.range;
	let n = 0; for (const v of S.units) { if (v.side == u.side || !live(v)) continue; const Bv = bodyOf(v), t = rayHits(o, d, Bv.a, Bv.b, Bv.r + 0.25); if (t != null && t < wall) n++ }
	if (n >= 2) return true; if (e.suit && e.suit.size == 'light' && dd > B.lone) return false;
	return e.hp >= B.big }
/* ---------- slugs and rockets (0.5.0, Part 3, item 3): they leave the eye towards what the sights are on, and are drawn
   from the muzzle (off: how far apart the two are, closing as they fly) ---------- */
function launch(S, u, o, d, yaw, k, sid, more) {
	if (S.ghost) return;
	const W = WEAPONS[u.weapon], Ws = u.suit.w[u.weapon], sp = W.speed;
	const off = [Math.sin(yaw) * 0.6 + Math.cos(yaw) * 0.14, -0.18, Math.cos(yaw) * 0.6 - Math.sin(yaw) * 0.14];
	S.slugs.push({mz: [o[0] + off[0], o[1] + off[1], o[2] + off[2]], w: u.weapon, side: u.side, from: u.id, x: o[0], y: o[1], z: o[2], vx: d[0] * sp, vy: d[1] * sp, vz: d[2] * sp, off, d: 0, t0: S.t, dmg: Ws.dmg * k, k, sid, seek: Lk.seek(u, W)});
	if (!more) S.stats.shots++;   /* (a shell's pellets after the first are the same shot) */
}
function stepSlugs(S) {
	for (const q of S.slugs) {
		const W = WEAPONS[q.w], x0 = q.x, y0 = q.y, z0 = q.z, f = Math.max(0.5, 1 - W.drag * S.air * DT);
		/* (0.29.0) a launched grenade that never armed bursts on its fuse (it bounces when it strikes something first: below) */
		if (W.arm && q.d < W.arm.d && S.t - q.t0 >= W.arm.fuse) { q.done = true; blast(S, q.x, q.y, q.z, W.blast, q.dmg, q.from, q.side, 'launcher'); continue }
		if (!Lk.steer(S, q, W)) q.vy -= 9.81 * S.g * W.fall * DT; q.vx *= f; q.vy *= f; q.vz *= f;
		const L = Math.hypot(q.vx, q.vy, q.vz) * DT, n = [q.vx * DT / L, q.vy * DT / L, q.vz * DT / L], far = L + 0.6;
		/* the first thing on this step's line (looked for a little past it, so that nothing thin falls between two steps) */
		const wb = S.F.blocked(x0, y0, z0, x0 + n[0] * far, y0 + n[1] * far, z0 + n[2] * far); let best = wb ? wb.k * far : Infinity, hit = null, head = false; if (best > L + 0.5) best = Infinity;
		for (const e of S.units) { if (spares(S, q.side, q.from, e) || !(e.state == 'alive' || e.state == 'downed') || e.phase > 0) continue; if (Math.hypot(e.x - x0, e.z - z0) > L + 2) continue;
			const b = bodyOf(e), th = rayHits([x0, y0, z0], n, b.head, b.head, b.hr || 0.16), tb = rayHits([x0, y0, z0], n, b.a, b.b, b.r);
			if (th != null && th <= L && th < best) { best = th; hit = e; head = true } if (tb != null && tb <= L && tb < best - 0.001) { best = tb; hit = e; head = false } }
		const gn = Gn.onLine(S, q.side, q.from, [x0, y0, z0], n, Math.min(best, L), rayHits); if (gn) { best = gn.t; hit = null; head = false }   /* (Stage D, Part D10) */
		const go = best < Infinity ? best : L; q.x = x0 + n[0] * go; q.y = y0 + n[1] * go; q.z = z0 + n[2] * go;
		const near = k => Math.max(0, 1 - k / 18), a = near(q.d), b = near(q.d + go);
		if (W.trail) trail(S, W.trail, [x0 + q.off[0] * a, y0 + q.off[1] * a, z0 + q.off[2] * a], [q.x + q.off[0] * b, q.y + q.off[1] * b, q.z + q.off[2] * b], q.side);
		q.d += go;
		if (best < Infinity && W.arm && q.d < W.arm.d) { q.done = true; bounce(S, q, W, n, hit) }
		else if (best < Infinity) { q.done = true;
			if (W.arm) { if (hit) blast(S, hit.x, hit.y + 0.9, hit.z, W.blast, q.dmg, q.from, q.side, 'launcher'); else blast(S, q.x - n[0] * 0.3, q.y - n[1] * 0.3, q.z - n[2] * 0.3, W.blast, q.dmg, q.from, q.side, 'launcher') }   /* (0.29.0: armed, it bursts on what it strikes: on a body, all of it) */
			else if (W.blast) { blast(S, q.x - n[0] * 0.5, q.y - n[1] * 0.5, q.z - n[2] * 0.5, W.blast, q.dmg, q.from, q.side, 'rocket') }
			else { S.hits.push({x: q.x, y: q.y, z: q.z, t0: S.t, side: q.side, onUnit: !!hit}); if (gn) Gn.shot(S, gn.g, q.side, q.from, q.dmg * Ar.pelletShare(q.w, q.d), q.w, API); else if (!hit && wb && wb.dyn && S.dr) Dr.struck(S, wb.dyn, q.w, q.dmg, q.from, API);
				if (hit) { if (hit.state == 'downed') { if (head) terminateDowned(S, hit, q.from) } else hurt(S, hit, q.dmg * (head ? 2 : 1) * Ar.pelletShare(q.w, q.d), q.from, false, head, q.w);
					if (!q.sid || !S.shellHit.has(q.sid)) { ev(S, 'hit', {id: hit.id, by: q.from, head}); if (q.sid) { S.shellHit.add(q.sid); if (S.shellHit.size > 64) S.shellHit.delete(S.shellHit.values().next().value) } } } } }
		else if ((q.d > W.range && !W.arm) || S.t - q.t0 > 8) { q.done = true; if (W.blast) blast(S, q.x, q.y, q.z, W.blast, q.dmg, q.from, q.side, W.arm ? 'launcher' : 'rocket') }   /* (a grenade flies on until it comes down) */
	}
	S.slugs = S.slugs.filter(q => !q.done); S.trails = S.trails.filter(r => S.t - r.t0 < r.life);
}
/* what a shot leaves in the air behind it: a coil's slug a line of light, a rocket its smoke (for the view alone) */
function trail(S, kind, a, b, side) { S.trails.push({kind, a, b, side, t0: S.t, life: kind == 'smoke' ? 1.6 : 0.9}); if (S.trails.length > 240) S.trails.shift() }
/* an explosion: less with distance, nothing through what stands between; what it kills it terminates */
function blast(S, x, y, z, radius, dmg, from, side, what) {
	ev(S, 'boom', {x, y, z, small: true, what}); for (const v of S.units) if (v.state != 'dead' && Math.hypot(v.x - x, v.z - z) < 6 && !v.rift) So.add(S, v, 0.06);   /* (a blast's spray, 0.6.0) */ S.hits.push({x, y: y + (what == 'rocket' ? 0.2 : 0.5), z, t0: S.t, big: true});
	if (S.dr) Dr.blast(S, x, y, z, radius, dmg, from, side, what, API);   /* (0.16.0: the convoy in its reach) */
	if (S.guns) Gn.blast(S, x, y, z, radius, dmg, from, side, API);
	for (const v of S.units) { if (spares(S, side, from, v)) continue; const d = Math.hypot(v.x - x, v.y + 0.9 - y, v.z - z); if (d > radius) continue;
		if (S.F.blocked(x, y + 0.3, z, v.x, v.y + chestH(v), v.z)) continue;
		if (v.state == 'downed') { terminateDowned(S, v, from); continue }
		const was = v.state == 'alive' && v.phase <= 0; hurt(S, v, dmg * (1 - d / radius * 0.7), from, true, false); if (was) ev(S, 'hit', {id: v.id, by: from, head: false}) }
}
/* (0.29.0, Part 3c item 9) a launched grenade that struck something before it armed: it goes on as a hand grenade does, bouncing
   (up off a floor, back off a wall or a body, a little slower each time), and bursts on its own fuse, counted from when it was
   fired, with the launcher's blast. Once it has bounced it no longer arms */
function bounce(S, q, W, n, hit) {
	const p = [q.x - n[0] * 0.12, q.y - n[1] * 0.12, q.z - n[2] * 0.12]; let vx = q.vx, vy = q.vy, vz = q.vz;
	const floor = !hit && n[1] < -0.25 && (S.F.CLOSE ? S.F.solid(q.x, q.y - 0.08, q.z) : q.y - S.F.topAt(q.x, q.z) < 0.4);
	if (hit) { vx *= -0.3; vz *= -0.3; vy = Math.min(vy, 0) * 0.3 } else if (floor) { vy = Math.abs(vy) * 0.3; vx *= 0.35; vz *= 0.35 } else { vx *= -0.4; vz *= -0.4; vy *= 0.6 }
	S.nades.push({side: q.side, from: q.from, x: p[0], y: p[1], z: p[2], vx, vy, vz, t0: q.t0, fuse: W.arm.fuse, radius: W.blast, dmg: q.dmg, what: 'launcher', w: q.w});
	ev(S, 'bounce', {x: q.x, y: q.y, z: q.z, w: q.w, by: q.from}) }
/* ---------- a grenade: thrown, bouncing, then 4.5 m of blast that cover between stops ---------- */
function throwNade(S, u) { if (S.ghost) { u.nades--; ev(S, 'throw', {id: u.id}); return } const sp = GRENADE.speed, p = Math.max(-0.2, u.pitch) + 0.35; S.nades.push({side: u.side, from: u.id, x: u.x + Math.sin(u.yaw) * 0.5, y: u.y + eyeH(u) - 0.2, z: u.z + Math.cos(u.yaw) * 0.5, vx: Math.sin(u.yaw) * Math.cos(p) * sp + u.vx, vy: Math.sin(p) * sp, vz: Math.cos(u.yaw) * Math.cos(p) * sp + u.vz, t0: S.t}); u.nades--; ev(S, 'throw', {id: u.id}) }
const LANDS = 1.5;   /* (m/s: a thrown grenade coming down slower rolls, unheard) */
function stepNades(S) { const g = 9.81 * S.g, {topAt, solid, CLOSE} = S.F;
	for (const n of S.nades) { if (n.done) continue; n.vy -= g * DT; const fell = -n.vy;
		/* (indoors: off walls, floors and ceilings, whichever it meets) */
		if (CLOSE) { if (solid(n.x + n.vx * DT, n.y, n.z)) n.vx *= -0.45; else n.x += n.vx * DT; if (solid(n.x, n.y, n.z + n.vz * DT)) n.vz *= -0.45; else n.z += n.vz * DT; if (solid(n.x, n.y + n.vy * DT - 0.05, n.z)) { if (n.vy < 0) { n.vx *= 0.6; n.vz *= 0.6 } n.vy *= -0.35 } else n.y += n.vy * DT }
		else { const nx = n.x + n.vx * DT, ny = n.y + n.vy * DT, nz = n.z + n.vz * DT, top = topAt(nx, nz);
		if (ny < top) { if (topAt(nx, n.z) > n.y) n.vx *= -0.4; if (topAt(n.x, nz) > n.y) n.vz *= -0.4; if (n.y >= top - 0.05) { n.vy = Math.abs(n.vy) * 0.35; n.vx *= 0.6; n.vz *= 0.6 } n.y = Math.max(n.y, top + 0.05) }
		else { n.x = nx; n.y = ny; n.z = nz } }
		/* (Stage D, Part D10) one thrown, striking what is under it hard enough to be heard (a launcher's says so once, as it bounces) */
		if (!n.w && fell > LANDS && n.vy > 0) ev(S, 'bounce', {x: n.x, y: n.y, z: n.z, by: n.from, v: Math.round(Math.min(1, fell / 9) * 100) / 100});
		if (S.t - n.t0 >= (n.fuse || GRENADE.fuse)) { n.done = true; blast(S, n.x, n.y, n.z, n.radius || GRENADE.radius, n.dmg || GRENADE.dmg, n.from, n.side, n.what || 'grenade') } }   /* (0.29.0: or a launcher's, bounced) */
	S.nades = S.nades.filter(n => !n.done || S.t - n.t0 < (n.fuse || GRENADE.fuse) + 0.2) }
/* (0.10.0, Part 4c item 4) a heavy frame in a doorway, a narrow passage or on a stair is slower (looked at four times a second) */
function tightK(S, u) { if (!S.F.CLOSE || u.suit.size != 'heavy') return 1; if (S.t - (u.tightAt == null ? -9 : u.tightAt) > 0.25) { u.tightAt = S.t; u.tight = S.F.tight(u.x, u.z, u.y) } return u.tight ? 0.75 : 1 }
/* two bodies kept 0.7 m apart, without pushing either into a wall; one above the other is no matter */
function apart(S, u) { for (const e of S.units) { if (e == u || !alive(e) || Math.abs(e.y - u.y) > 1.6 || e.kind == 'hivewalker') continue; const need = e.rift ? e.r + 0.3 : 0.7, dx = u.x - e.x, dz = u.z - e.z, d = Math.hypot(dx, dz); if (d < need && d > 0.001) S.F.nudge(u, e.x + dx / d * need, e.z + dz / d * need) } }
/* ---------- the player, moved by the controls ----------
   input: {mx, mz (-1..1, to the right and ahead), yaw, pitch, shotYaw, shotPitch (the eye to what the sights are on), fire, ads, sprint, crouch, jump, reload, bash, swap (the next weapon), pick (a mount's: 'medium', 'small', 'large'), nade, use, giveUp, spawn ('relay', 'pod')} */
function stepPlayer(S, u, I) {
	const t = S.t, g = 9.81 * S.g, slow = Math.pow(1 / Math.max(0.4, S.g), 0.25);
	if (u.state == 'downed') { if (I.giveUp && !S.ghost && t - u.downAt >= 3) { u.state = 'dead'; ended(u); u.respawn = Math.max(0, backIn(S, u) - (t - u.downAt)); u.termAt = t; u.termHow = 'gaveup'; ev(S, 'giveup', {id: u.id}) } return }
	if (u.state != 'alive') return;
	u.yaw = I.yaw; u.pitch = Math.max(-1.4, Math.min(1.4, I.pitch));
	u.crouch = !!I.crouch && u.onGround;
	const srv = works(u, 'servos'), sprint = I.sprint && srv && !(S.bw && S.bw.cond == 'storm') && !I.ads && !u.crouch && I.mz > 0.3 && (!I.fire || !!WEAPONS[u.weapon].still), sp = (srv ? 1 : Dm.K.slow) * (u.crouch ? SPEED.crouch : sprint ? SPEED.sprint : SPEED.walk) * u.suit.speed * (I.ads ? 0.6 : 1) * slow * (u.reviving ? 0 : 1) * (WEAPONS[u.weapon].carry || 1) * (u.suit.w[u.weapon].carry || 1) * (WEAPONS[u.weapon].slow && u.spin > 0.2 ? WEAPONS[u.weapon].slow : 1) * tightK(S, u);
	const fx = Math.sin(u.yaw), fz = Math.cos(u.yaw), rx = Math.cos(u.yaw), rz = -Math.sin(u.yaw);
	let wx = fx * (I.mz || 0) + rx * (I.mx || 0), wz = fz * (I.mz || 0) + rz * (I.mx || 0);   /* (right: (cos yaw, 0, -sin yaw)) */ const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l }
	const acc = u.onGround ? 12 : 2.5; u.vx += (wx * sp - u.vx) * Math.min(1, acc * DT); u.vz += (wz * sp - u.vz) * Math.min(1, acc * DT);
	const jets = works(u, 'jets'), {groundAt, topAt} = S.F;
	if (S.F.CLOSE) {
		if (u.onGround && I.jump && !u.crouch) { u.vy = 4.2 * u.suit.jump * slow * (jets ? 1 : Dm.K.jump); u.onGround = false; ev(S, 'jump', {id: u.id}) }
		const was = S.F.move(u, u.vx * DT, u.vz * DT, DT, g, true); if (was) ev(S, was, {id: u.id, hard: was == 'land'}); apart(S, u) }
	else {
	/* the grids: a step up of 0.4 m; in the air, a mantle onto anything within a metre of the feet (chest-high cover) */
	const tryMove = (nx, nz) => { const top = topAt(nx, nz); if (top <= u.y + 0.4) return true; if (!u.onGround && top <= u.y + 1.0) { u.y = top; u.vy = 0; u.onGround = true; ev(S, 'mantle', {id: u.id}); return true } return false };
	const nx = u.x + u.vx * DT, nz = u.z + u.vz * DT;
	if (tryMove(nx, u.z)) u.x = nx; else u.vx = 0;
	if (tryMove(u.x, nz)) u.z = nz; else u.vz = 0;
	for (const e of S.units) { if (e == u || !alive(e)) continue; const dx = u.x - e.x, dz = u.z - e.z, d = Math.hypot(dx, dz); if (d < 0.7 && d > 0.001) { u.x = e.x + dx / d * 0.7; u.z = e.z + dz / d * 0.7 } }
	const E = S.F.EXT || EXT0; u.x = Math.max(E[0], Math.min(E[2], u.x)); u.z = Math.max(E[1], Math.min(E[3], u.z));   /* (0.16.0: a road field's own reach) */
	const top = topAt(u.x, u.z), floor = top <= u.y + 0.45 ? top : groundAt(u.x, u.z);
	if (u.onGround && I.jump && !u.crouch) { u.vy = 4.2 * u.suit.jump * slow * (jets ? 1 : Dm.K.jump); u.onGround = false; ev(S, 'jump', {id: u.id}) }
	u.vy -= g * DT; u.y += u.vy * DT;
	if (u.y <= floor) { if (!u.onGround && u.vy < -6) ev(S, 'land', {id: u.id, hard: true}); u.y = floor; u.vy = 0; u.onGround = true } else if (u.y > floor + 0.05) u.onGround = false;
	}
	u.walk += Math.hypot(u.vx, u.vz) * DT * 1.55;
	u.phase = Math.max(0, u.phase - DT);
	/* (0.7.0) the weapon coming up to the eye, or down again, in its sight's own time */
	u.raise = I.ads && u.swapT <= 0 ? Math.min(1, u.raise + DT / (u.suit.w[u.weapon].raise || 0.2)) : Math.max(0, u.raise - DT / 0.15); stepSway(S, u, I);
	Lk.step(S, u, WEAPONS[u.weapon], I.shotYaw != null ? I.shotYaw : u.yaw, I.shotPitch != null ? I.shotPitch : u.pitch, u.raise >= 1 && !u.reviving && works(u, 'visor'), eyeH(u), ev);
	/* (0.8.0) the bash: a press; the weapon can't fire until it's back in both hands */
	if (I.bash && canBash(S, u, BASH.every)) bash(S, u); stepBash(S, u);
	/* the weapon: swap, reload, fire */
	if ((I.swap || I.pick) && u.swapT <= 0) { const has = Ar.carried(u.suit.w), to = I.pick ? has.find(id => WEAPONS[id].mount == I.pick) : has[(has.indexOf(u.weapon) + 1) % has.length];
		if (to && to != u.weapon) { u.weapon = to; atRest(u); u.raise = 0; u.swapT = WEAPONS[to].mount == 'large' ? 0.9 : 0.45; u.reload = 0; ev(S, 'swap', {id: u.id, w: u.weapon}) } }
	const W = WEAPONS[u.weapon], Ws = u.suit.w[u.weapon], am = u.ammo[u.weapon], qk = Ws.quick || 1;   /* (0.28.0: how many times faster its tier loads it) */
	if (u.swapT > 0) u.swapT -= DT;
	/* (0.28.0, Part 3c item 7) a weapon loaded a round at a time (W.load): the action opened, then a round every `each` seconds until
	   it's full or the reserve is spent. A new pull of the trigger stops it after the round in hand and fires (u.pull, once the
	   action has closed); a sprint stops it where it is; a swap too (atRest). What's in stays in */
	if (u.loading) { if (I.fire && !u.fireHeld) u.pull = true;
		if (sprint) { u.loading = false; u.reload = 0; ev(S, 'loaded', {id: u.id, w: u.weapon, mag: am.mag, cut: true}) }
		else if ((u.reload -= DT) <= 0) { am.mag++; am.res--; ev(S, 'round', {id: u.id, w: u.weapon, mag: am.mag});
			if (am.mag < Ws.mag && am.res > 0 && !u.pull) u.reload += W.load.each / qk; else { u.loading = false; u.reload = 0; u.cd = Math.max(u.cd, W.load.close); ev(S, 'loaded', {id: u.id, w: u.weapon, mag: am.mag}) } } }
	else if (W.load && u.reload <= 0 && ((I.reload && am.mag < Ws.mag && am.res > 0) || (I.fire && !u.fireHeld && am.mag <= 0 && am.res > 0))) { u.loading = true; u.pull = false; u.reload = (W.load.open + W.load.each) / qk; ev(S, 'reload', {id: u.id, w: u.weapon}) }
	else if (u.reload > 0) { u.reload -= DT; if (u.reloadEmpty && !u.racked && W.reloadEmpty && u.reload <= RACK) { u.racked = true; ev(S, 'rack', {id: u.id, w: u.weapon}) }   /* (0.32.0: the charging handle, at an empty reload's end) */
		if (u.reload <= 0) { const want = Ws.mag - am.mag, n = Math.min(want, am.res); am.mag += n; am.res -= n; if (W.feed == 'single') ev(S, 'coiled', {id: u.id, w: u.weapon, x: u.x, z: u.z}) } }   /* (0.30.0: a lancer's coils charged) */
	else if (!W.load && ((I.reload && am.mag < Ws.mag && am.res > 0) || (I.fire && am.mag <= 0 && am.res > 0))) { const empty = am.mag <= 0;
		if (W.dry && empty && I.fire && !u.fireHeld) ev(S, 'dry', {id: u.id, w: u.weapon});   /* (0.32.0, Part 3d item 12: the hammer falls on an empty chamber, then the reload) */
		u.reload = u.reloadT = reloadOf(W, Ws, empty); u.reloadEmpty = empty; u.racked = false; u.burst = 0; u.pull = false; if (W.dump) { am.res += am.mag; am.mag = 0 } ev(S, 'reload', {id: u.id, w: u.weapon, dur: u.reload, empty, feed: Ws.feedT || null}) }   /* (0.27.0: a revolver's cylinder emptied into the reserve, then filled whole) */
	u.cd -= DT;
	cool(S, u);
	/* (0.32.0, Part 3d items 1, 10, 11) the selector: a press changes the way it fires (with a click), not while the bash is in hand; single
	   shots' trigger let go: the disconnector's click; the hammer's dry click on an empty chamber with nothing to load */
	if (I.mode && W.modes && u.swapT <= 0) { const m = W.modes[(W.modes.indexOf(modeOf(u)) + 1) % W.modes.length]; (u.modes || (u.modes = {}))[u.weapon] = m; u.modeAt = S.t; ev(S, 'mode', {id: u.id, w: u.weapon, mode: m}) }
	if (W.modes && modeOf(u) == 'semi' && u.fireHeld && !I.fire && S.t - (u.firedAt == null ? -9 : u.firedAt) < 1.5) ev(S, 'reset', {id: u.id, w: u.weapon});
	if (W.dry && I.fire && !u.fireHeld && am.mag <= 0 && am.res <= 0 && u.reload <= 0) ev(S, 'dry', {id: u.id, w: u.weapon});
	/* (0.30.0, Part 3c item 5) a weapon braced to fire (W.still, the neutron lancer): not while sprinting, nor off the ground on jump jets */
	u.unbraced = !!W.still && (sprint || !u.onGround);
	const ready = u.cd <= 0 && u.reload <= 0 && u.swapT <= 0 && (am.mag > 0 || !Ws.mag) && !u.reviving && t - u.bashAt >= BASH.hold && !(W.heat && u.vent > 0) && !u.unbraced;
	/* (0.30.0: a single round's weapon loads the next at once, while there are cells to load) */
	const loose = k => { if (W.modes) u.runN = modeOf(u) == 'auto' && S.t - (u.firedAt == null ? -9 : u.firedAt) < W.rate * 1.6 + DT ? (u.runN || 0) + 1 : 0; u.cd = W.modes ? W.rate + Math.max(-DT, Math.min(0, u.cd)) : W.rate;   /* (0.32.0: the cycle's own length kept, step by step) */ if (Ws.mag) am.mag--; u.phase = 0; u.firedAt = S.t; const hit = playerShot(S, u, I.shotYaw != null ? I.shotYaw : u.yaw, I.shotPitch != null ? I.shotPitch : u.pitch, l > 0.2, k); ev(S, 'shot', {id: u.id, w: u.weapon, x: u.x, z: u.z, k}); if (hit) u.lastHit = S.t;
		if (W.feed == 'single' && Ws.mag && am.mag <= 0 && am.res > 0) { u.reload = W.reload / qk; ev(S, 'reload', {id: u.id, w: u.weapon}) } };
	if (W.charge) holdCharge(S, u, W, I.fire, ready, loose);
	else {
		/* (a gatling's barrels: spun up while the trigger is held, and only then firing) */
		if (W.spin) u.spin = I.fire && u.reload <= 0 && u.swapT <= 0 && am.mag > 0 && !u.reviving ? Math.min(1, u.spin + DT / W.spin) : Math.max(0, u.spin - DT / 0.7);
		/* (0.27.0, Part 3c item 6) a burst: a pull (remembered until the weapon is ready) fires n rounds, gap seconds apart, whatever the
		   trigger does meanwhile; the rate is then the wait after the burst's last round */
		if (W.burst) { if (I.fire && !u.fireHeld && u.reload <= 0) u.pull = true;   /* (not one that started a reload) */
			if (ready && (u.burst > 0 || u.pull)) { if (!(u.burst > 0)) { u.burst = W.burst.n; u.pull = false } const c0 = Math.max(-DT, u.cd); loose(1); u.burst--; if (u.burst > 0 && am.mag > 0) u.cd = c0 + W.burst.gap; else { u.burst = 0; u.cd = c0 + W.rate } } }   /* (what's left of a step carried over, so the gaps keep their length) */
		else if (((I.fire && ((W.modes ? modeOf(u) == 'auto' : W.auto) || !u.fireHeld)) || (W.load && u.pull)) && ready && (!W.spin || u.spin >= 1)) { u.pull = false; loose(1) } }   /* (0.28.0: or the pull that stopped its loading) */
	u.fireHeld = !!I.fire;
	if (I.nade && u.nades > 0 && !u.nadeHeld) throwNade(S, u); u.nadeHeld = !!I.nade;
	/* the injector: held beside a downed ally */
	if (I.use && u.inj > 0 && works(u, 'injector')) { let f = null, bd = 2.2; for (const e of S.units) if (e.side == u.side && e.state == 'downed') { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < bd) { bd = d; f = e } }
		if (f) { if (u.reviving != f.id) { u.reviving = f.id; u.reviveT = 0; ev(S, 'injstart', {id: u.id}) } u.reviveT += DT; if (u.reviveT >= REVIVE) revive(S, u, f) } else { u.reviving = null; u.reviveT = 0 } }
	else { u.reviving = null; u.reviveT = 0 }
	u.using = !!I.use && !u.reviving;   /* (Stage D, Part D10: what fp-turret.js asks of whoever stands beside one) */
	/* (0.3.0) the repair tool: Use held beside a hurt ally (not downed) mends their armour; (0.7.0) then their modules; with
	   no one beside who needs it, one's own modules */
	u.repairing = null;
	if (I.use && !u.reviving && u.suit.repair && works(u, 'repair')) { let f = null, bd = 2.2; for (const e of S.units) if (e != u && e.side == u.side && alive(e) && (e.hp < e.suit.hp || Dm.damaged(e))) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < bd) { bd = d; f = e } }
		if (!f && Dm.damaged(u)) f = u;
		if (f) { let n = u.suit.repair * DT; u.repairing = f.id; if (f != u && !S.ghost) { const a = Math.min(n, f.suit.hp - f.hp); f.hp += a; n -= a; u.pts.repair = (u.pts.repair || 0) + u.suit.repair * DT } mendMods(S, f, n) } }
	/* (0.3.0) the cloak: crouched, still and not firing, while the battery lasts; it comes back at a third of the pace */
	if (u.suit.cloak) { const still = works(u, 'cloak') && works(u, 'battery') && u.crouch && Math.hypot(u.vx, u.vz) < 0.6 && t - (u.firedAt || -9) > 1.5 && t - u.bashAt > 1.5 && !u.reviving && !u.repairing;
		const was = u.cloaked; u.cloaked = still && u.cloakE > 0.05; if (u.cloaked) u.cloakE = Math.max(0, u.cloakE - DT); else u.cloakE = Math.min(u.suit.cloak, u.cloakE + DT / 3);
		if (u.cloaked != was) ev(S, u.cloaked ? 'cloak' : 'uncloak', {id: u.id}) }
}
/* (0.5.0, Part 3b, item 4) a charged weapon: the trigger held charges it, letting go fires it, at the charge's share of
   its damage. The capacitor rifle: each shot heats it (10% a tap to 25% at full), and so does holding past full (6% a
   second); held to 3 s it surges: its holder burned for 8 (never killed by it) and the rifle venting, unable to fire, for
   2.5 s; at 100% heat it vents as well */
function holdCharge(S, u, W, held, ready, loose) {
	const C = W.charge, H = W.heat;
	if (!held) { if (u.charge > 0) { const k = Ar.share(u.weapon, u.charge), full = Math.min(1, u.charge / C.full); u.charge = 0; if (ready) { loose(k); if (H) { u.hotAt = S.t; u.heat += H.tap + (H.full - H.tap) * full; if (u.heat >= 1 - 1e-9) vent(S, u, H) } } } u.armed = true; return }
	if (u.charge > 0 && !ready) { u.charge = 0; return }   /* (a swap, a reload or an injector in hand: the charge is lost) */
	if (!(u.charge > 0) && !(u.armed && ready)) return;
	u.armed = false; const was = u.charge; u.charge += DT;
	if (was < C.full && u.charge >= C.full) ev(S, 'charged', {id: u.id, w: u.weapon});
	if (!C.over) { u.charge = Math.min(u.charge, C.full); return }
	if (H) { u.hotAt = S.t; if (u.charge > C.full) u.heat += H.hold * DT }
	if (u.charge >= C.over - 1e-9) { u.charge = 0; u.hp = Math.max(1, u.hp - C.burn); u.hurtAt = S.t; ev(S, 'surge', {id: u.id}); vent(S, u, H) }
	else if (H && u.heat >= 1 - 1e-9) { u.charge = 0; vent(S, u, H) }
}
function vent(S, u, H) { u.heat = 1; u.vent = H.vent; ev(S, 'vent', {id: u.id}) }
/* the capacitor rifle's heat: gone by the end of a vent, else bled away once it has rested, in hand or not */
function cool(S, u) {
	const id = Ar.carried(u.suit.w).find(w => WEAPONS[w].heat); if (!id) return; const H = WEAPONS[id].heat;
	if (u.vent > 0) { u.vent = Math.max(0, u.vent - DT); u.heat = u.vent / H.vent; return }
	if (S.t - u.hotAt > H.rest) u.heat = Math.max(0, u.heat - H.cool * (u.suit.w[id].cool || 1) * DT);
}
/* (0.7.0) a soldier's modules mended by n points; what works again is told */
function mendMods(S, f, n) { if (S.ghost) return; for (const id of Dm.mend(f, n)) ev(S, 'mended', {id: f.id, mod: id}) }
function revive(S, m, f) { if (S.ghost) { m.reviveT = REVIVE; return } for (const id of Dm.patch(f)) ev(S, 'mended', {id: f.id, mod: id}); f.air = airOf(f.suit); f.state = 'alive'; f.hp = f.suit.hp * 0.4; f.sh = 0; f.hurtAt = S.t; f.phase = 0; m.inj--; m.pts.revives++; m.reviving = null; m.reviveT = 0; ev(S, 'revive', {id: f.id, by: m.id}) }
/* ---------- a bot ---------- */
function stepBot(S, u) {
	/* (0.30.0, Part 3c item 5) a lancer: its coils charged again in the background (4 s from the shot), in hand or not; the lancer drawn
	   for a shot it is for (lanceAt) once they are, and put away 0.5 s after it fires; kept 1.5 s at least before the carbine again */
	if (u.suit.w.neutron) { const NW = WEAPONS.neutron, am = u.ammo.neutron, p = primary(u.suit);
		if (am.mag <= 0 && am.res > 0 && (u.nload = (u.nload || 0) + DT) >= NW.reload / (u.suit.w.neutron.quick || 1)) { u.nload = 0; am.mag = 1; am.res--; ev(S, 'coiled', {id: u.id, w: 'neutron', x: u.x, z: u.z}) }
		const want = am.mag > 0 && u.aim && live(u.aim) && lanceAt(S, u, u.aim) ? 'neutron' : p, held = u.weapon == 'neutron' ? (am.mag > 0 ? S.t - (u.swapAt || -9) < 1.5 : S.t - (u.firedAt == null ? -9 : u.firedAt) < 0.5) : false;
		if (want != u.weapon && !held) { u.weapon = want; atRest(u); u.reload = 0; u.cd = Math.max(u.cd, want == 'neutron' ? 0.9 : 0.45); const a = u.ammo[want]; if (want != 'neutron' && a.mag <= 0) a.mag = u.suit.w[want].mag; u.swapAt = S.t; ev(S, 'swap', {id: u.id, w: want}) } }
	/* (0.27.0) its own sidearm drawn for an enemy close by, its primary again once they're further off
	   (looked at before anything else in its step, so that all of the step is done with the one weapon) */
	/* (0.29.0) a grenadier's pistol: for a target it won't lob a grenade at (alone in the open, or nearer than its least reach: u.lob, set
	   with the target), and the launcher again once there is one it will, or none; kept 1.5 s at least either way */
	{ const p = primary(u.suit), sa = BOT_SIDE[p], PW = WEAPONS[p]; if (sa && u.suit.w[sa]) { const to = PW.arm ? (S.t - (u.swapAt || -9) < 1.5 ? u.weapon : u.aim && !(u.lob && reach0(u) >= PW.bot.min) ? sa : p) : u.aim && reach0(u) < CLOSE[0] ? sa : !u.aim || reach0(u) > CLOSE[1] ? p : u.weapon;
		if (to != u.weapon) { u.weapon = to; atRest(u); u.reload = 0; u.cd = Math.max(u.cd, 0.45); const a = u.ammo[to]; if (a.mag <= 0) a.mag = u.suit.w[to].mag; u.swapAt = S.t; ev(S, 'swap', {id: u.id, w: to}) } } }
	const R = S.R, t = S.t, D = DIFF[S.diff], react = D.react * (S.mode == 'tdm' ? Td.REACT : 1), W = WEAPONS[u.weapon], Ws = u.suit.w[u.weapon];
	u.phase = Math.max(0, u.phase - DT);
	/* what to do, every half second: revive, hold the ring from cover, or attack it in waves */
	if (S.mode == 'tdm') { if (t - u.goalAt > 0.5) { u.goalAt = t; Td.think(S, u, API) } }
	else if (S.mode == 'bulwark') { if (t - u.goalAt > 0.5) { u.goalAt = t; Bw.thinkDef(S, u, API) } }
	else if (S.mode == 'raid' && S.raid.kind == 'points') { if (t - u.goalAt > 0.5) { u.goalAt = t; Ra.thinkPts(S, u) } }   /* (0.21.0: a big raid's three points) */
	else if (S.mode == 'raid' && u.side == 'B') { if (t - u.goalAt > 0.5) { u.goalAt = t; Ra.think(S, u) } }   /* (0.20.0: raiders make straight for the stockpile) */
	else if (S.mode == 'dread') { if (t - u.goalAt > 0.5) { u.goalAt = t; Dr.think(S, u, API) } if (u.hullAim && Dr.botHull(S, u, API)) u.cd = Math.max(u.cd, 0.4) }
	else if (t - u.goalAt > 0.5) { u.goalAt = t;
		const own = S.ring.held == u.side || (S.raid && u.side == 'A'), d0 = Math.hypot(u.x, u.z); u.reviving = null;   /* (0.20.0: a raid's militia always hold the stockpile) */
		if (u.medic && u.inj > 0 && works(u, 'injector')) { let best = null, bd = 38; for (const f of S.units) if (f.side == u.side && f.state == 'downed' && f.downT > 3) { const d = Math.hypot(f.x - u.x, f.z - u.z); if (d < bd && !S.units.some(m => m != u && m.reviving == f.id)) { bd = d; best = f } } if (best) { u.reviving = best.id; u.goal = [best.x, best.z] } }
		if (!u.reviving) {
			if (own) { const a = (u.i / 8) * 6.283 + (u.side == 'A' ? 0.3 : 0.3 + Math.PI) + Math.sin(t * 0.02 + u.i) * 0.3, rr = u.i % 4 == 0 ? 6 : 17 + (u.i % 2) * 8;
				let gx = Math.cos(a) * rr, gz = Math.sin(a) * rr + (u.side == 'A' ? -1 : 1) * 4;
				let bc = null, bd = 9; for (const c of COVER) { const d = Math.hypot(c.x - gx, c.z - gz); if (d < bd) { bd = d; bc = c } } if (bc && rr > 8) { gx = bc.x; gz = bc.z }
				u.goal = [gx, gz] }
			else { const dir = u.side == 'A' ? 1 : -1;
				const mates = S.units.filter(f => f.side == u.side && live(f) && Math.hypot(f.x, f.z) < 62 && Math.hypot(f.x, f.z) > 30).length;
				if (S.wave[u.side] < t && mates >= 5) S.wave[u.side] = t + 40;
				if (d0 > 36 && S.wave[u.side] < t && d0 < 70) u.goal = [u.lane * 0.8, dir * 48];
				else if (d0 > 36) { const mid = Math.max(24, Math.min(70, d0 - 18)); u.goal = [u.lane * Math.min(1, mid / 60), dir * mid] }
				else u.goal = [Math.cos(u.i * 0.8 + (u.side == 'A' ? 0 : Math.PI)) * 5, Math.sin(u.i * 0.8 + (u.side == 'A' ? 0 : Math.PI)) * 5] }
			/* a contested ring: round the plinth to the nearest enemy in it */
			if (S.ring.contested && d0 < RING + 4) { let ne = null, nd = 1e9; for (const e of S.units) if (e.side != u.side && live(e) && Math.hypot(e.x, e.z) < RING) { const dd = Math.hypot(e.x - u.x, e.z - u.z); if (dd < nd) { nd = dd; ne = e } } if (ne) u.goal = [ne.x, ne.z] } } }
	/* (0.25.0) out of an enemy's marked strike, or to its side's supply pod */
	if (S.calls && u.goalAt == t) Sr.botGoal(S, u);
	/* targets: the nearest enemy it can see, looked for again after its reaction time */
	if (t - u.aimAt > react || (u.aim && !live(u.aim))) { u.aimAt = t; let best = null;
		const cand = []; for (const e of S.units) if (e.side != u.side && live(e)) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < (W.bot && W.bot.see || 70) && (!S.F.CLOSE || Td.aware(S, u, e, d))) cand.push([d - (e.seed ? 30 : e.kind == 'hivewalker' ? 24 : 0), e]) }   /* (0.14.0: the seed's carrier first, then the Hivewalker) */
		cand.sort((a, b) => a[0] - b[0]); for (const [, e] of cand.slice(0, 4)) if (sees(S, u, e)) { best = e; break }
		/* (0.29.0, Part 3c item 2) a grenadier lobs at two or more together (within its blast of the one it marks), or at one behind cover: seen,
		   but low behind something; or unseen within its reach, with the air clear over them. Anyone else is the pistol's (above) */
		const LW = WEAPONS[primary(u.suit)]; if (LW.arm && LW.bot) { u.lob = false; const eye = u.y + eyeH(u);
			if (best) u.lob = S.units.filter(e => e.side != u.side && live(e) && Math.hypot(e.x - best.x, e.z - best.z) < LW.blast).length >= 2 || !!S.F.blocked(u.x, eye, u.z, best.x, best.y + 0.45, best.z);
			else for (const [, e] of cand) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d >= LW.bot.min && d <= LW.bot.max && !S.F.blocked(u.x, eye, u.z, e.x, e.y + 3.5, e.z) && !S.F.blocked(e.x, e.y + 3.5, e.z, e.x, e.y + 0.5, e.z)) { best = e; u.lob = true; break } } }
		if (!best && S.guns) best = Gn.forBot(S, u, W.bot && W.bot.see || 70, sees);   /* (Stage D, Part D10: no soldier in sight: the enemy's turret) */
		if (best && !u.aim) u.cd = Math.max(u.cd, react * 0.8 + (W.spin || 0) + (W.charge ? W.charge.full : 0));
		u.aim = best; if (best && S.mode == 'tdm') Td.tell(S, u.side, best);
		if (!best && R() < 0.12) for (const e of S.units) if (e.side != u.side && e.state == 'downed' && Math.hypot(e.x - u.x, e.z - u.z) < 26 && sees(S, u, e)) { terminateDowned(S, e, u.id); S.bolts.push({side: u.side, x0: u.x, y0: u.y + 1.45, z0: u.z, x1: e.x, y1: e.y + 0.3, z1: e.z, t0: t, dur: 0.06, from: u.id, w: u.weapon}); u.firedAt = t; ev(S, 'shot', {id: u.id, w: u.weapon, x: u.x, z: u.z, k: 1}); break } }
	/* moving */
	if (S.raid) Ra.unstick(S, u);   /* (0.20.0: round what's in the way, in the port's crowded yard) */
	const gx = u.goal ? u.goal[0] : u.x, gz = u.goal ? u.goal[1] : u.z, firing = !!u.aim;
	const dx = gx - u.x, dz = gz - u.z, d = Math.hypot(dx, dz), sp = SPEED.bot * (works(u, 'servos') ? 1 : Dm.K.slow) * u.pace * Math.pow(1 / Math.max(0.4, S.g), 0.25) * (firing && !u.rush ? 0.45 : 1) * (u.reviving && d < 3 ? 0.4 : 1);   /* (0.16.0: rushing the Dreadnought's hull, nothing slows it) */
	const way = S.F.CLOSE ? Td.steer(S, u, SPEED.bot * (works(u, 'servos') ? 1 : Dm.K.slow) * u.pace * Math.pow(1 / Math.max(0.4, S.g), 0.25) * (firing && !u.hideT ? 0.4 : 1) * tightK(S, u)) : null;
	if (way) { u.vx += (way.x * way.sp - u.vx) * 0.2; u.vz += (way.z * way.sp - u.vz) * 0.2 }
	else if (d > 1.2) { u.vx += (dx / d * sp - u.vx) * 0.12; u.vz += (dz / d * sp - u.vz) * 0.12 } else { u.vx *= 0.85; u.vz *= 0.85 }
	if (firing) { const sx = -(u.aim.z - u.z), sz = u.aim.x - u.x, n = Math.hypot(sx, sz) || 1, st = Math.sin(t * 1.3 + u.i * 2.1); u.vx += sx / n * st * 0.06; u.vz += sz / n * st * 0.06 }
	if (S.F.CLOSE) { S.F.move(u, u.vx * DT, u.vz * DT, DT, 9.81 * S.g); apart(S, u) }
	else {
	u.x += u.vx * DT; u.z += u.vz * DT; S.F.clearOf(u);
	for (const e of S.units) { if (e == u || !alive(e)) continue; const ex = u.x - e.x, ez = u.z - e.z, dd = Math.hypot(ex, ez); if (dd < 0.7 && dd > 0.001) { u.x = e.x + ex / dd * 0.7; u.z = e.z + ez / dd * 0.7 } }
	u.y = S.F.groundAt(u.x, u.z) }
	u.walk += Math.hypot(u.vx, u.vz) * DT * 1.55;
	u.crouch = firing && !u.reviving && (u.i % 3 == 0);
	const face = firing ? Math.atan2(u.aim.x - u.x, u.aim.z - u.z) : Math.hypot(u.vx, u.vz) > 0.7 ? Math.atan2(u.vx, u.vz) : u.yaw;
	let dy = face - u.yaw; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283; u.yaw += dy * Math.min(1, DT * (firing ? 9 : 5));
	u.pitch = firing ? Math.atan2((u.aim.y + chestH(u.aim)) - (u.y + eyeH(u)), Math.hypot(u.aim.x - u.x, u.aim.z - u.z)) : 0;
	/* reviving: two seconds beside the downed */
	if (u.reviving) { const f = byId(S, u.reviving); if (!f || f.state != 'downed') { u.reviving = null; u.reviveT = 0 }
		else if (Math.hypot(f.x - u.x, f.z - u.z) < 1.8 && Math.abs(f.y - u.y) < 1.5 && !(t - u.hurtAt < 0.5)) { u.reviveT += DT; if (u.reviveT >= REVIVE) revive(S, u, f) } else u.reviveT = 0 }
	/* (0.8.0) an enemy at arm's length: a bash, about one time in three that one is due (a draw of its own) */
	if (firing && u.aim.gun == null && canBash(S, u, BASH.bot) && Math.hypot(u.aim.x - u.x, u.aim.z - u.z) < BASH.reach - 0.2 && Math.abs(dy) < 0.6) { if (S.Rb() < 0.35) bash(S, u); else u.bashAt = t - BASH.bot + 0.7 }
	stepBash(S, u);
	/* firing: a roll against its aim, along a clear line; a miss lands on what it meets */
	const am = u.ammo[u.weapon];
	if (u.reload > 0) { u.reload -= DT; if (u.reloadEmpty && !u.racked && W.reloadEmpty && u.reload <= RACK) { u.racked = true; ev(S, 'rack', {id: u.id, w: u.weapon}) } if (u.reload <= 0) am.mag = Ws.mag }
	const reach = reach0(u);
	if (firing && u.aim && u.state == 'alive' && u.reload <= 0 && (u.cd -= DT) <= 0 && !u.bashing && Math.abs(dy) < 0.35 && !(W.bot.max && reach > W.bot.max) && !(W.arm && (!u.lob || reach < W.bot.min)) && !(W.pierce && (am.mag <= 0 || !lanceAt(S, u, u.aim)))) {   /* (0.30.0: a lancer only as lanceAt says) */   /* (0.29.0: a grenade only as above, never nearer than its least reach) */   /* (0.14.0: a burst may have dropped it in this step; 0.27.0: never past its weapon's reach) */
		/* (0.27.0) a burst rifle's three rounds a gap apart, then the bot's own wait after the rate */
		if (W.burst) { u.burst = (u.burst > 0 ? u.burst : W.burst.n) - 1; u.cd = u.burst > 0 ? W.burst.gap : W.rate + W.bot.a + R() * W.bot.b }
		/* (0.32.0, Part 3d item 7) the Retro Carbine: single shots past its reach for automatic (further with a drum or cassette), automatic inside */
		/* (its sights let it look for a target out to bot.see m, where the rest look to 70 m: its single shots are for past 80 m) */
		else if (W.modes) { const m = reach > (Ws.mag > 40 ? W.bot.autoBig : W.bot.auto) ? 'semi' : 'auto'; if (modeOf(u) != m) { (u.modes || (u.modes = {}))[u.weapon] = m; u.modeAt = t; ev(S, 'mode', {id: u.id, w: u.weapon, mode: m}) }
			u.cd = m == 'semi' ? W.bot.semiA + R() * W.bot.semiB : W.bot.a + R() * W.bot.b }
		else u.cd = W.bot.a + R() * W.bot.b;
		u.firedAt = t; if (W.pierce) am.mag--; else if (Ws.mag && --am.mag <= 0) { u.reload = u.reloadT = reloadOf(W, Ws, true); u.reloadEmpty = true; u.racked = false; u.burst = 0; ev(S, 'reload', {id: u.id, w: u.weapon, dur: u.reload, empty: true, feed: Ws.feedT || null}) }
		const e = u.aim, dd = reach, moving = Math.hypot(e.vx, e.vz) > 2;
		/* (0.14.0) Bulwark's squad bots stand in for people (the tests'): they hit surer and harder than a war's bots, about as a player does */
		const PX = S.bw ? (u.npc ? Bw.NPC : Bw.PROXY) : null, pHit = Math.min(0.85, (0.5 - dd / W.bot.reach) * (moving ? 0.75 : 1) * (e.crouch ? 0.75 : 1) * D.aim * (S.mode == 'tdm' ? Td.AIM : 1) * (works(u, 'visor') ? 1 : Dm.K.botAim) * (PX ? PX.aim : 1) * (W.modes && modeOf(u) == 'semi' ? 1.15 : 1) / (u.aimK || 1));
		/* (0.29.0) a grenade, lobbed for where the target stands (an arc found as the ladder's are), off by a little more the further it is
		   and when the roll misses; it flies, arms and bursts as a player's does */
		/* (0.30.0) a lancer's beam: laid on the target's chest when the roll hits, off to a side by up to 1.6 m when it misses; then traced
		   as a player's is, through whoever stands in its line */
		if (W.pierce) { const o = [u.x, u.y + eyeH(u), u.z], ok = R() < pHit + 0.15, a0 = R() * 6.283, r0 = ok ? 0 : 0.7 + R() * 0.9, c = [e.x + Math.cos(a0) * r0, e.y + chestH(e) + Math.sin(a0) * r0 * 0.6, e.z + Math.sin(a0) * r0 * 0.4];
			const L = Math.hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]) || 1; beam(S, u, o, [(c[0] - o[0]) / L, (c[1] - o[1]) / L, (c[2] - o[2]) / L], u.yaw, Ws.dmg * (PX ? PX.dmg : 1)); ev(S, 'shot', {id: u.id, w: u.weapon, x: o[0], z: o[2], k: 1}) }
		else if (W.arm) { const o = [u.x, u.y + eyeH(u), u.z], miss = R() < pHit + 0.25 ? 0.6 + dd * 0.015 : 2 + dd * 0.06, a0 = R() * 6.283, r0 = Math.sqrt(R()) * miss, tx = e.x + Math.cos(a0) * r0, tz = e.z + Math.sin(a0) * r0, dh = Math.hypot(tx - o[0], tz - o[2]);
			const pitch = Ar.aimFor(u.weapon, dh, o[1] - e.y, S), yaw = Math.atan2(tx - o[0], tz - o[2]);
			if (pitch != null) { launch(S, u, o, [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], yaw, 1); ev(S, 'shot', {id: u.id, w: u.weapon, x: o[0], z: o[2], k: 1}) }
		} else {
		const hit = R() < pHit, head = hit && R() < 0.05, x0 = u.x + Math.sin(u.yaw) * 0.6, y0 = u.y + eyeH(u) - 0.15, z0 = u.z + Math.cos(u.yaw) * 0.6;
		const tx = e.x + (hit ? 0 : (R() - 0.5) * 2.4), tz = e.z + (hit ? 0 : (R() - 0.5) * 2.4), ty = e.y + (hit ? (head ? chestH(e) + 0.45 : chestH(e)) : 0.2 + R() * 1.7);
		let ok = hit, ex = tx, ey = ty, ez = tz; const bk = S.F.blocked(x0, y0, z0, tx, ty, tz);
		if (bk) { ok = false; ex = bk.x; ey = bk.y; ez = bk.z }
		else if (!hit) { const fx = x0 + (tx - x0) * 1.4, fy = y0 + (ty - y0) * 1.4, fz = z0 + (tz - z0) * 1.4, b2 = S.F.blocked(x0, y0, z0, fx, fy, fz); if (b2) { ex = b2.x; ey = b2.y; ez = b2.z } else { ex = fx; ey = fy; ez = fz } }
		S.bolts.push({side: u.side, x0, y0, z0, x1: ex, y1: ey, z1: ez, t0: t, dur: Math.hypot(ex - x0, ez - z0) / W.speed, target: ok ? e.id : null, head, from: u.id, dmg: Ws.dmg * (PX ? PX.dmg : 1) * (W.pellets ? Math.max(2, Math.round(W.pellets.n * Math.min(1, 1.15 - dd / 30))) * Ar.pelletShare(u.weapon, dd) : 1), w: u.weapon, k: 1});   /* (0.28.0: a bot's shell is one bolt: the pellets that would land at that reach, each with its fall-off) */
		if (W.trail) trail(S, W.trail, [x0, y0, z0], [ex, ey, ez], u.side);
		S.stats.shots++; ev(S, 'shot', {id: u.id, w: u.weapon, x: x0, z: z0, k: 1}) }
	}
	/* (0.14.0) a Bulwark squad bot, as a player would: a grenade over a Plateholder's shell (one every 5 s, within a throw's reach) */
	if (S.bw && u.aim && u.aim.shell && u.nades > 0 && t - (u.nadeAt == null ? -9 : u.nadeAt) > 5 && u.state == 'alive') { const e = u.aim, d = Math.hypot(e.x - u.x, e.z - u.z), v = GRENADE.speed, k = 9.81 * S.g * d / (v * v);
		if (k < 1 && d > 6) { u.nadeAt = t; const was = u.pitch; u.yaw = Math.atan2(e.x - u.x, e.z - u.z); u.pitch = 0.5 * Math.asin(k) - 0.35; throwNade(S, u); u.pitch = was } }
	/* what shows of it: the barrels turning, the charge building before each shot */
	if (W.spin) u.spin = firing && u.reload <= 0 ? Math.min(1, u.spin + DT / W.spin) : Math.max(0, u.spin - DT / 0.7);
	if (W.charge) u.charge = firing && u.reload <= 0 ? Math.max(0, Math.min(W.charge.full, W.charge.full - u.cd)) : 0;
}
/* ---------- one step of the battle ---------- */
function step(S, I) {
	const t = S.t; I = I || {};
	const wx = S.wx && Sk() ? Sk().wxAt(S.wx, t) : null; if (wx) S.vis = wx.vis;
	/* lamps: bots light theirs on a dark night (all but every third, who fight dark); the player's by the controls */
	if (S.dark > 0.6) for (const u of S.units) if (u.bot) u.lamp = u.state == 'alive' && u.i % 3 != 0;
	const folk = people(S); for (const p of folk) { const c = ctl(S, I, p); if (c.lamp != null) p.lamp = !!c.lamp }
	/* (0.10.0) where, and in what, the next clone comes back: taken in any state (while terminated it was not, so the choice on that
	   screen was lost) */
	for (const p of folk) { const c = ctl(S, I, p); if (c.spawn) p.spawnPick = c.spawn; if (c.fit != null) p.fitPick = c.fit; if (Array.isArray(c.orders)) for (const o of c.orders.slice(0, 8)) order(S, p, o) }
	joining(S);
	/* (0.25.0) the player, leading side A, calls a strike or a supply drop on the point they mark (call: {kind, x, z}); (0.36.0) each
	   side's leader, if a person, and nobody else */
	if (S.calls && !S.over) for (const p of folk) { const c = ctl(S, I, p).call; if (c && p.state == 'alive' && Sr.leader(S, p.side) == p) { const r = Sr.call(S, p.side, c.kind, c.x, c.z, p.id, API, c.yaw); if (!r.ok) ev(S, 'callno', {id: p.id, kind: c.kind, why: r.why, s: r.s}) } }
	/* (0.6.0, Part 2b item 8) dirt builds with time alive, and rain washes it (fp-soil.js); looks only, never seen by bots or in any stat */
	if (!S.over) So.step(S, wx, DT);
	if (S.over) { for (const u of S.units) { u.vx *= 0.9; u.vz *= 0.9; if (u.state != 'alive') u.fall += DT } if (S.dr) Dr.tick(S, API);
		/* (0.26.0) the sunk carrier's cascade, then its last blast */ const sk = S.sinking; if (sk && !sk.blast && t >= sk.t + SINK.CASCADE) { sk.blast = true; ev(S, 'shipblast', {side: sk.side}) }
		S.t += DT;   /* (0.16.0: the Dreadnought's cascade, after) */ S.bolts = S.bolts.filter(b => t < b.t0 + b.dur + 0.05); S.hits = S.hits.filter(h => t < h.t0 + 0.8); trim(S); return }
	/* (0.10.0) in a close fight neither side moves first every time: the sixteen take their turns from one end, then the other */
	for (const u of S.F.CLOSE && Math.round(t / DT) % 2 ? S.units.slice().reverse() : S.units) {
		/* (0.14.0) the Riftborn: their own steps (fp-bulwark.js), and falling where they die */
		if (u.rift) { if (u.state == 'alive') Bw.stepRift(S, u, API); else u.fall += DT; continue }
		/* (0.15.0) stunned by a Harrow's scream: nothing done, only slowing to a stop */
		if (u.stunT > 0 && u.state == 'alive') { u.stunT -= DT; u.vx *= 0.75; u.vz *= 0.75; S.F.move(u, u.vx * DT, u.vz * DT, DT, 9.81 * S.g); continue }
		/* whoever falls in the air comes to the floor */
		if (S.F.CLOSE && (u.state == 'downed' || u.state == 'dead') && u.y > S.F.floorAt(u.x, u.z, u.y) + 0.01) { u.vy = Math.min(0, u.vy) - 9.81 * S.g * DT; u.y = Math.max(S.F.floorAt(u.x, u.z, u.y), u.y + u.vy * DT) }
		/* shields come back 4 s after the last hit */
		if (alive(u) && t - u.hurtAt > u.suit.regen && works(u, 'battery')) u.sh = Math.min(u.suit.sh, u.sh + u.suit.rate * DT);
		/* (0.3.0) a medical kit mends armour 6 s after the last hit; a nanohive refills its holder's and those near them a
		   magazine's worth every 8 s (less at higher tiers) */
		if (u.suit.heal && alive(u) && t - u.hurtAt > 6 && u.mods.cell.hp > 0) { if (u.hp < u.suit.hp) u.hp = Math.min(u.suit.hp, u.hp + u.suit.heal * DT); else mendMods(S, u, u.suit.heal * DT) }
		if (alive(u)) breathe(S, u);
		if (u.suit.hive && alive(u) && works(u, 'nanohive') && (u.hiveT = (u.hiveT || 0) + DT) >= 8 / u.suit.hive) { u.hiveT = 0;
			for (const f of S.units) if (f.side == u.side && alive(f) && Math.hypot(f.x - u.x, f.z - u.z) < 6) for (const w of Object.keys(f.suit.w)) { const a = f.ammo[w], top = f.suit.w[w].reserve; if (a.res < top) { a.res = Math.min(top, a.res + f.suit.w[w].mag); ev(S, 'hive', {id: f.id, by: u.id}) } } }
		if (u.state == 'pod') { u.podT -= DT; if (u.podT <= 0) { u.state = 'alive'; u.phase = PHASE; u.y = S.F.groundAt(u.x, u.z); u.onGround = true; ev(S, 'land', {id: u.id, pod: true, x: u.x, z: u.z}) } continue }
		if (u.state == 'dead') { u.fall += DT; if ((u.respawn -= DT) <= 0) respawn(S, u); continue }
		if (u.state == 'downed') { u.fall += DT; u.downT -= DT;
			const medic = S.units.find(m => m.reviving == u.id);
			if (u.downT <= 0 || (u.bot && !medic && t - u.downAt > (S.mode == 'tdm' ? Td.BLEED : 12))) { u.state = 'dead'; ended(u); u.respawn = Math.max(0, backIn(S, u) - (t - u.downAt)); u.termAt = t; u.termHow = 'bled'; ev(S, 'bleedout', {id: u.id}) }
			if (!u.bot) act(S, u, I);
			continue }
		if (u.bot) stepBot(S, u); else act(S, u, I);
	}
	/* bolts land: a bot's on its target if it hit; the player's ray on its body or head (a downed enemy's head finishes them) */
	for (const b of S.bolts) if (!b.done && t >= b.t0 + b.dur) { b.done = true; const e = b.target && byId(S, b.target);
		S.hits.push({x: b.x1, y: b.y1, z: b.z1, t0: t, side: b.side, onUnit: !!e});
		if (b.target && !e) Gn.landed(S, b.target, b, API);   /* (Stage D, Part D10: a bot's, on a turret) */
		if (e) { if (e.state == 'downed') { if (b.ray && b.head) terminateDowned(S, e, b.from) } else hurt(S, e, b.dmg * (b.head ? 2 : 1), b.by || b.from, false, b.head, b.w); ev(S, 'hit', Object.assign({id: e.id, by: b.from, head: b.head}, b.gun != null ? {fx: b.x0, fz: b.z0} : null)) } }   /* (by, fx, fz: a turret's, whose it is and where it stands) */
	S.bolts = S.bolts.filter(b => t < b.t0 + b.dur + 0.05); S.hits = S.hits.filter(h => t < h.t0 + 0.8);
	stepSlugs(S); stepNades(S);
	if (S.orbit) Or.step(S.orbit, DT);   /* (0.24.0: the orbit drifts as the battle goes on) */
	if (S.calls) Sr.tick(S, API);   /* (0.25.0: the strikes and supply drops) */
	if (S.mode == 'tdm') { Td.hear(S); if (!S.over) Td.clock(S, API) } else if (S.mode == 'bulwark') Bw.tick(S, API); else if (S.mode == 'dread') Dr.tick(S, API); else if (S.mode == 'raid') Ra.tick(S, API); else stepRing(S, t);
	if (S.guns) Gn.tick(S, API);
	S.t += DT; if (S.keep) remember(S); trim(S);
}
/* (0.29.1) the cannon's story, for the galaxy's record (assaults.js tale): [t, 'A' | 'B' | '-' (who holds it now), or 'a' |
   'b' (whose pulse)], the first 240 */
function tell(S, t, k) { if (S.story && S.story.length < 240) S.story.push([Math.round(t * 10) / 10, k]) }
function stepRing(S, t) {
	/* the ring turns to the side alone in it (phased clones don't count) */
	const inA = S.units.filter(u => u.side == 'A' && live(u) && Math.hypot(u.x, u.z) < RING), inB = S.units.filter(u => u.side == 'B' && live(u) && Math.hypot(u.x, u.z) < RING), rg = S.ring, was = rg.held;
	for (const u of inA.concat(inB)) u.pts.obj += DT;
	const rate = n => 0.1 + 0.04 * (n - 1);   /* (10 s from unheld for one soldier alone; 5 s for four) */
	if (inA.length && !inB.length) rg.p = Math.min(1, rg.p + DT * rate(inA.length)); else if (inB.length && !inA.length) rg.p = Math.max(-1, rg.p - DT * rate(inB.length));
	rg.contested = inA.length > 0 && inB.length > 0;
	if (rg.p >= 1) rg.held = 'A'; else if (rg.p <= -1) rg.held = 'B'; else if ((rg.held == 'A' && rg.p <= 0) || (rg.held == 'B' && rg.p >= 0)) rg.held = null;
	if (rg.held != was) { rg.heldAt = t; if (rg.held) { for (const u of (rg.held == 'A' ? inA : inB)) u.pts.caps++; say(S, rg.held, 'taken'); say(S, rg.held == 'A' ? 'B' : 'A', 'lost') } else if (was) { say(S, was, 'lost'); }
		ev(S, 'ring', {held: rg.held, was}); tell(S, t, rg.held || '-') }
	/* the cannon: a pulse every 20 s while held; it lands 5.5 s later on the enemy's carrier */
	if (rg.held && t - rg.heldAt > 1.8 && (!rg.lastShot || t - rg.lastShot >= PULSE || rg.lastSide != rg.held)) { rg.lastShot = t; rg.lastSide = rg.held; S.pulses.push({side: rg.held, t0: t}); tell(S, t, rg.held.toLowerCase()); S.shots[rg.held]++; ev(S, 'cannon', {side: rg.held}) }
	for (const q of S.pulses) if (!q.landed && t >= q.t0 + CLIMB) { q.landed = true; const foe = q.side == 'A' ? 'B' : 'A'; S.hull[foe] = Math.max(0, S.hull[foe] - (S.hitK ? S.hitK[foe] : HIT)); ev(S, 'pulsehit', {side: q.side}); if (S.orbit) Or.hit(S.orbit, q.side);
		const p = Math.round(S.hull[foe] * 100); say(S, q.side, 'hit', {p}); say(S, foe, 'struck', {p});
		for (const m of [75, 50, 25, 10]) if (p <= m && !S.said[foe + m]) { S.said[foe + m] = 1; say(S, q.side, 'theirs', {p: m}); say(S, foe, 'ours', {p: m}) }
		if (S.hull[foe] <= 1e-6) { S.hull[foe] = 0; S.over = t; S.winner = q.side; S.how = 'sunk'; say(S, q.side, 'sunk'); say(S, foe, 'gone'); ev(S, 'sunk', {side: foe});
			S.sinking = {side: foe, t, blast: false}; if (S.orbit) S.orbit.sunk = {side: foe, t} } }   /* (0.26.0: it goes down overhead) */
	S.pulses = S.pulses.filter(q => t - q.t0 < 30);
	if (t >= LIMIT && !S.over) { S.over = t; S.winner = S.hull.A >= S.hull.B ? 'A' : 'B'; S.how = 'time'; say(S, S.winner, 'time') }
}
/* (0.7.0) the seal broken where the air can't be breathed: the reserve runs down, then its wearer does (downed, as by any
   blow that isn't to the head); with the seal whole it fills again in ten seconds */
function breathe(S, u) {
	const full = airOf(u.suit);
	/* (0.13.0) and where a place has lost its air (Habitat Ring's breaches: fp-halls.js vacuum), whatever the world's */
	const here = S.breath && !(S.F && S.F.vacuum && S.F.vacuum(u.x, u.y, u.z)); u.vac = !here;
	if (here || works(u, 'seal')) { if (u.air < full) u.air = Math.min(full, u.air + full / Dm.K.refill * DT); return }
	const was = u.air; u.air = Math.max(0, u.air - DT);
	for (const m of [30, 10]) if (was > m && u.air <= m) ev(S, 'air', {id: u.id, left: m});
	if (u.air <= 0 && u.phase <= 0) { if (was > 0) ev(S, 'air', {id: u.id, left: 0}); u.hurtAt = S.t; u.hp -= Dm.K.choke * DT; if (u.hp <= 0) { down(S, u, null, false, false); if (u.state == 'dead') u.termHow = 'air' } }
}
function respawn(S, u) {
	/* (0.20.0) a raid: a raider down stays down (fp-raid.js brings each wave in, out of the dead it keeps); the militia come
	   back by pod at their buildings, or at their relay there */
	if (S.raid && u.side == 'B' && u.out) { u.respawn = 1e9; return }
	if (S.joins[u.id]) sit(S, u); else if (u.restock) restock(u);   /* (0.36.0) */
	const R = S.R, t = S.t, tdm = S.mode == 'tdm', pick = tdm ? 'relay' : S.raid && u.side == 'B' ? 'pod' : u.bot ? (R() < 0.25 ? 'pod' : 'relay') : (u.spawnPick || 'relay');
	/* (0.3.0, Part 2c item 5) the stock runs out: the next clone wears the Standard gear */
	if (!S.bw && !u.refit && u.clones != null && u.suitStd && u.suit != u.suitStd && u.lost >= u.clones) { u.suit = u.suitStd; ev(S, 'stockout', {id: u.id}) }
	/* (0.10.0, Part 1b item 11) another of the player's fittings, as its stock allows after the clones lost in each */
	if (u.refit && !u.bot && !S.bw) { if (u.fitPick != null) { if (u.fitPick != u.fit) u.outSaid = false; u.fit = u.fitPick } const q = u.refit(u.fit, u.lostBy); if (q) { u.suit = q.suit; if (q.out && !u.outSaid) { u.outSaid = true; ev(S, 'stockout', {id: u.id}) } } }
	const su = u.suit; u.mods = Dm.fit(su); u.air = airOf(su); u.raise = u.sway = 0; u.cloakE = su.cloak; u.cloaked = false; So.clean(u);   /* (a new clone comes in clean: item 8) */
	u.hp = su.hp; u.sh = su.sh; u.downs = 0; u.ammo = fullAmmo(su); u.nades = su.nades; u.inj = su.inj; u.reload = 0; u.born = t; u.aim = null; u.crouch = false; u.vx = u.vz = u.vy = 0; u.weapon = primary(su); atRest(u); u.bashAt = -9; u.bashing = false; u.heat = u.vent = 0; u.hotAt = -9;
	u.node = null; u.post = null; u.way = null; u.hideT = 0; u.hitBy = null;
	if (S.bw) { const p = Bw.spawn(S, u); u.x = p.x; u.z = p.z; u.y = p.y; u.state = 'alive'; u.phase = PHASE; u.onGround = true; ev(S, 'phasein', {id: u.id, x: p.x, z: p.z, relay: p.relay.i}); u.yaw = Math.PI; u.pitch = 0; return }
	if (S.dr) { const p = Dr.spawnAt(S, u); if (!p) { u.state = 'dead'; u.respawn = 1e9; u.out = true; return } u.x = p.x; u.z = p.z; S.F.clearOf(u); u.y = S.F.groundAt(u.x, u.z); u.state = 'alive'; u.phase = PHASE; u.onGround = true; ev(S, 'phasein', {id: u.id, x: u.x, z: u.z, relay: p.carrier != null ? 'C' : u.side}); u.yaw = u.side == S.dr.att ? 0 : Math.PI; u.pitch = 0; return }   /* (0.16.0: no more respawns left: out) */
	if (tdm) { const p = Td.spawn(S, u, API); u.x = p.x; u.z = p.z; u.y = p.y; u.state = 'alive'; u.phase = PHASE; u.onGround = true; ev(S, 'phasein', {id: u.id, x: p.x, z: p.z, relay: p.relay.i}); u.yaw = Math.atan2(-p.x, -p.z); u.pitch = 0; return }
	if (pick == 'pod') { const [x, z] = spawnPoint(S, u, S.F.BASE[u.side]); u.x = x; u.z = z; u.state = 'pod'; u.podT = su.pod + (S.calls ? Sr.late(S, u.side) : 0); S.pods.push({id: u.id, x, z, t0: t, dur: u.podT});   /* (0.25.0: 3 s later, orbit lost past -0.6) */ if (S.pods.length > 40) S.pods.shift(); ev(S, 'pod', {id: u.id, x, z}) }
	else { const at = relayFor(S, u.side), [x, z] = spawnPoint(S, u, at); u.x = x; u.z = z; u.y = S.F.groundAt(x, z); u.state = 'alive'; u.phase = PHASE; u.onGround = true; ev(S, 'phasein', {id: u.id, x, z, relay: at == FWD ? 'F' : u.side}) }
	u.yaw = u.side == 'A' ? Math.PI : 0; u.pitch = 0;
}
function trim(S) { if (S.events.length > 600) S.events.splice(0, S.events.length - 400) }
/* ---------- the scores, and the pay slip (Part 2d) ---------- */
const score = u => u.pts.kills * 10 + u.pts.assists * 5 + u.pts.revives * 8 + Math.round(u.pts.obj / 60 * 20) + u.pts.caps * 25;
/* (0.10.0, Part 4c item 8) team deathmatch: no bonus shared (nothing to sink); won on the clock pays half, a draw nothing more */
/* c: the contract {base (SU), rate (the currency's per SU), code}; diff: the mercenary's difficulty */
const FINE = 100;   /* SU for each of one's own side brought down (0.39.0; Part 2d item 2), as far as the slip goes */
function paySlip(S, side, id, c, diff) {
	const u = byId(S, id), won = S.winner == side, k = {rookie: 0.75, pilot: 1, admiral: 1.25}[diff] || 1, pts = score(u);
	const mates = S.units.filter(v => v.side == side), tot = mates.reduce((a, v) => a + score(v), 0) || 1;
	const lines = S.bw ? Bw.slip(S, c, pts) : [['base', c.base], ['result', won ? (S.how == 'time' ? c.base * 0.5 : c.base) : 0], ['perf', pts * 4], ['share', won && (S.how == 'sunk' || S.how == 'destroyed' || S.how == 'cannon') ? Math.round(3000 * pts / tot) : 0]].slice(0, S.mode == 'tdm' ? 3 : 4);   /* (0.18.0, Part 2d item 2: a Dreadnought destroyed, or the cannon wrecked, shares the pool too) */
	const sub = lines.reduce((a, l) => a + l[1], 0), all = Math.round(sub * k), fine = Math.min(all, FINE * (u.pts.ff || 0)), sum = all - fine; if (fine) lines.push(['fine', -fine]);
	return {won, draw: S.over > 0 && !S.winner, pts, lines, k, su: sum, paid: Math.round(sum * c.rate), code: c.code, rank: (S.bw ? mates : S.units).slice().sort((a, b) => score(b) - score(a)).indexOf(u) + 1, execs: u.pts.execs} }
const RiftFpBattle = {stepSlugs, RETRO, RACK, modeOf, reloadOf, LANCER, beam, coilK, lanceAt, KOTH_ARMS, TDM_ARMS, BOT_SIDE, CLOSE, OLD_ARMS, API, Bw, Dr, Rd, works, spreadOf, SWAY, swayOf, airOf, sees, sightOf, BASH, SINK, DT, LIMIT, PULSE, CLIMB, HIT, RESPAWN, DOWN, PHASE, REVIVE, FRAME, SUIT0, BOT_ARMS, BOT_SUITS, fullAmmo, primary, WEAPONS, GRENADE, DIFF, NAMES, PLAYER, make, step, player, people, join, leave, free, vacant, order, JOIN, BACK, stepPlayer, asSeen, ev, byId, score, paySlip, FINE, eyeH, chestH, bodyOf, rayHits, alive, live};
if (isNode) module.exports = RiftFpBattle; else root.RiftFpBattle = RiftFpBattle;
})(typeof window != 'undefined' ? window : globalThis);
