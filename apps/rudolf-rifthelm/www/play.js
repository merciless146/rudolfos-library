/* ===== Rifthelm: the flight screen (M1: fly a ship in a system and dock; M2: the star map and jumping).
   Ties the models together: the system (scene.js), the ship (flight.js, with flight assist), its modules and the
   pilot under g (modules.js, pilot.js), travel between stars (travel.js), the renderer (render.js), the HUD (hud.js)
   and the star map (map.js), on gamekit's fixed 60 Hz loop. Controls: keyboard, mouse, gamepad and touch.
   - Jumping: pick a star on the map (G) and plot a route (Enter); J charges the hyperspace drive for 5 s (out of a
     port's mass lock, with fuel for the leg), then the ship jumps and arrives near the new star, facing its port.
     Lane legs (a power's beacons, the long lanes between clusters) start from a beacon. Jumps take two hours, lanes
     one (2026-12-26: a day and half a day before; travel.js CLOCK). Where stars crowd, a jump can misjump onto a neighbour; the route is then plotted again.
   - Ports: capitals have a Halo; most claimed systems a Lantern or Trefoil; unclaimed space has none. Docked, the
     starport (port.js): market, exchange, shipyard, paid refuelling and repairs (M3). A lost ship is replaced at
     the last port you docked at, for 5% of its value.
   - A new game starts by choosing your origin among the great powers (M3); you start in its capital with 20,000 SU
     in its currency and a ship from its yards.
   URL options: ?power=N (whose home system), ?port=trefoil|bloom|lantern|halo (the home port's class), ?ship=…,
   ?day=N, ?canvas (the Canvas 2D fallback), ?quality=low|high, ?debug (9 breaks a module, 0 breaks the canopy,
   7 picks a star in range, 8 routes to an ally's capital, spawn=N starts N metres off the mouth).
   Saves (gamekit): see save.js; every 15 s, on docking, launching, jumping and pausing; a URL naming a power, port,
   ship or day starts fresh.
   Level of detail: planets and stars are lit sprites until 48 pixels across; stations are a detailed mesh within
   20 km, a simple one to 500 km, and a sprite beyond; ships are always drawn in full at the graphics setting.
   - Combat (M4): the system's cast (encounters.js) flies the same flight model under AI pilots (combat.js): port
     patrols and traders, pirates, war wings on the fronts, small factions' flagships, and what your war missions bring.
     ; or the left mouse button fires the primary guns (lasers), ' or the right the secondary (gatlings, mass drivers;
     0.3.4: mouse buttons and the wheel are bindings, gamekit 1.2.0), K launches a missile at a locked target,
     B drops a flare, U targets the nearest hostile. Shields soak hits and come back; the hull's damage reaches the
     modules; at no hull the ship is lost. Kills pay bounties, anger factions or count as war effort; war missions
     taken at a bulletin board are settled as you go.
   - The cargo hatch (I): open, the ship drops into its scooping trim (slow, fine turning) and scoops cargo canisters
     (canisters.js) that drift into it slowly enough; wrecks leave canisters. A broken hatch jams open and the hold
     spills a tonne every 8 s.
   - Exploration (M5, explore.js): arriving, the sensors sweep the system (8 s) and chart it; flying within 6 radii
     of a targeted planet surveys it (12 s). First discoveries out of the powers' charted space are yours, and
     living worlds and ruins you found first can be named at a port's cartographers, who buy the data. Ruins are
     guarded by old sentinels, and surveying one turns up a cache of Artefacts.
   - Colonies (M5b, colonies.js): claimed at a colonial office (Contacts); in the system, N near the chosen world
     drops the beacon, and a constructor arrives; N within 3 km of it hands over the goods in your hold. Haulers on
     contract bring the rest. Finished, the colony's port opens the next day.
   - Outfitting (outfit.js): the ship is its hull plus its modules (core, internal, external, utility); its hold,
     shields, hull, range, fuel and guns come from them. Utility mounts decide what the ship can do: the nav beacon
     receiver brings you out at a populated system's nav beacon (and takes its system data); without one (or in a
     wild system) you come out near the star. The cartographic sensor charts wild systems and surveys planets.
     Warrant and manifest scanners read a targeted ship within 3 km in 3 s. Linguistic decoders let you understand
     other species: untranslated, their comms are garbled and their ports' services closed (fuel excepted).
   - Mining (mining.js): rings and belts have mining sites (targets); at one, a mining laser (fired with the guns)
     chips ore from asteroids; ore scooped through the hatch (or pulled in by a tractor beam) goes to the refinery,
     which turns each full tonne into cargo. A resource scanner reads an asteroid's contents.
   - Proximity safety: the ship won't go dangerously close to a star, a black hole or a world with air, and stops at
     an airless world's surface (no landing yet).
   - Black holes are wormholes: with an alien dimensional phaser fitted, J within 2,000 km of one phases through to
     a random star anywhere in the galaxy. Phasers and alien relay boosters are built from blueprints found in
     ruins, by an artificer (a contact at some systems' main ports: artificer.js).
   - The Maw, the black hole at the centre, leads into the Rift (galaxy.js): the galaxy upside down (its habitable worlds living worlds or Wastelands: galaxy.js riftLife), with
     no powers, only about 1,600 Precursor anchorages (one at the Maw) and the Riftborn (encounters.js), its own ores and the Precursors' ruins,
     whose blueprints an artificer makes into Precursor modules and hulls (outfit.js, ships.js). The Maw there leads home.
   GPL-2.0-or-later. ===== */
(function () {
'use strict';
const Ct = window.RiftContracts, Ap = window.RiftAutopilot, Atc = window.RiftTraffic, Te = window.RiftTerrain, Ld = window.RiftLanding, E = window.RiftEconomy, G = window.RiftGalaxy, F = window.RiftFactions, S = window.RiftShips, Fl = window.RiftFlight, M = window.RiftModules,
	Pi = window.RiftPilot, Cr = window.RiftCareer, Cl = window.RiftCloak, Wg = window.RiftWing, Rd = window.RiftRaids, Sc = window.RiftScene, Me = window.RiftMeshes, Wi = window.RiftWire, Mf = window.RiftManifest, Re = window.RiftRender, H = window.RiftHUD, RG = window.RG,
	Snd = window.RiftSound, St = window.RiftSettings, Cw = window.RiftCruiseWords, I18 = window.RiftI18n, Sv = window.RiftSave, T = window.RiftTravel, Map = window.RiftMap, Tr = window.RiftTrade, Port = window.RiftPort,
	C = window.RiftCombat, Hm = window.RiftHelm, Dr = window.RiftDrones, Dl = window.RiftDamageLog, Fu = window.RiftFuel, Li = window.RiftLights, Ux = window.RiftUltra, Pa = window.RiftParticles, Cd = window.RiftClouds, Mw5 = window.RiftMapWorld, Sb = window.RiftStrobes, Ar = window.RiftArms, ML = window.RiftMassLock, En = window.RiftEncounters, Ca = window.RiftCanisters, X = window.RiftExplore, Co = window.RiftColonies, O = window.RiftOutfit, Mi = window.RiftMining, Ins = window.RiftInsurance, Rg = window.RiftRings, Du = window.RiftDuel, Tc = window.RiftTouch, Ne = window.RiftNet, ChU = window.RiftChatUI, ChB = window.RiftChat, VoU = window.RiftVoiceUI, As = window.RiftAssaults, Af = window.RiftAirFight, Ob = window.RiftOrbit, Kz = window.RiftCruisers, Wz = window.RiftWingCruise, Np = window.RiftNavPick, Ni = window.RiftNavIcons, Mu = window.RiftMusic, Tl = window.RiftScope, Tv = window.RiftScopeView;
const {add, sub, mul, dot, len, norm, cross} = Sc.v;
const Core = window.RiftCore, Mw = window.RiftMaw, Wo = window.RiftWork;   /* (M6.1, docs/plan-rifthelm-core.md: the Core as a place; the Maw drawn right) */
const Q = new URLSearchParams(location.search), DEBUG = Q.has('debug');
/* (M6.3, docs/plan-rifthelm-core.md) the Core's story: its frame (story.js), Act I (echoes.js), Act II (vaults.js), Act III (tide.js) and the endings (ending.js). ?story=1 lets the frame
   of the acts not built yet run too, for the tests and a try-out */
const Story = window.RiftStory, Echo = window.RiftEchoes, Vt = window.RiftVaults, Td = window.RiftTide, Ed = window.RiftEnding, Pro = window.RiftPrologue, Pw = window.RiftPrologueWords, Pv = window.RiftPrologueView; if (Story && Q.get('story') == '1') { Story.STORY.built = 3; Story.STORY.endings = true }
/* the release in the Rudolf OS Library: Rifthelm (named the Single-Player Alpha Build, SPAB, from 0.1.0 to 0.6.6) */
const BUILD = {name: 'Rifthelm', version: '0.9.119'};
const $ = id => document.getElementById(id);
const LOD = {spritePx: 48, stationHi: 20000, stationLo: 500000};
const JUMP = {charge: 5, tunnel: 2.6, align: 5, hold: 12};   /* (0.3.6: a jump needs the nose within 5° of the system's star, and held within 12° while it charges) */
let quality = Q.get('quality') == 'low' ? 'low' : 'high';
const gl = $('gl'), hud = $('hud');

const KEYS = {
	pitchDown: ['ArrowUp', 'KeyW'], pitchUp: ['ArrowDown', 'KeyS'], rollLeft: ['ArrowLeft'], rollRight: ['ArrowRight'],
	yawLeft: ['KeyA', 'pad:4'], yawRight: ['KeyD', 'pad:5'], faster: ['KeyR', 'Equal', 'NumpadAdd'], slower: ['KeyF', 'Minus', 'NumpadSubtract'], stop: ['KeyX', 'Backspace'],
	strafeL: ['KeyQ', 'pad:14'], strafeR: ['KeyE', 'pad:15'], strafeU: ['Space', 'pad:12'], strafeD: ['ShiftLeft', 'pad:13'],
	bigApproach: ['KeyQ', 'pad:14'], bigOrbit: ['KeyW'], bigRange: ['KeyE'], bigAlign: ['KeyA'], bigStop: ['KeyX', 'Backspace', 'pad:1'], bigFaster: ['KeyR', 'Equal', 'NumpadAdd', 'pad:7'], bigSlower: ['KeyF', 'Minus', 'NumpadSubtract', 'pad:6'], bigLock: ['KeyT', 'pad:2'], bigUnlock: ['KeyU'], bigNext: ['Tab', 'pad:13'], bigOverview: ['KeyB', 'pad:15'],
	bigSlot1: ['Digit1'], bigSlot2: ['Digit2'], bigSlot3: ['Digit3'], bigSlot4: ['Digit4'], bigSlot5: ['Digit5'], bigSlot6: ['Digit6'], bigSlot7: ['Digit7'], bigSlot8: ['Digit8'], bigSlot9: ['Digit9'], bigSlot0: ['Digit0'],
	fa: ['KeyZ', 'pad:1'], cruise: ['KeyC', 'pad:3'], target: ['KeyT', 'Tab', 'pad:2'], navTarget: ['Period'], navList: ['Digit5'], scope: ['BracketLeft'], orbits: ['F2'], dock: ['KeyN'], view: ['KeyV', 'pad:11'],
	map: ['KeyG', 'pad:8'], jump: ['KeyJ', 'pad:10'], route: ['Enter', 'NumpadEnter', 'pad:0'], home: ['Home', 'KeyY'], showOrrery: ['KeyO'],
	hatch: ['KeyI'], fire: ['Semicolon', 'pad:7', 'mouse:0'], fire2: ['Quote', 'mouse:2'], gear: ['KeyL'], missile: ['KeyK', 'pad:6'], flare: ['KeyB'], hostile: ['KeyU'], manifest: ['Comma'],
	systems: ['KeyO'], lights: ['Digit1'], nightVision: ['Digit2'], cloak: ['Digit3'], breaker: ['Digit4'], chat: ['Slash'], chatChannel: ['Backslash'], talk: ['BracketRight', 'mouse:3'], talkRoom: ['Insert', 'mouse:4'], mode: ['KeyM'], radial: ['Backquote'], mouse: [], help: ['KeyH', 'F1'], pause: ['KeyP', 'Escape', 'pad:9'],
	dbgPirates: ['Digit6'], dbgBreak: ['Digit9'], dbgCanopy: ['Digit0'], dbgNear: ['Digit7'], dbgRoute: ['Digit8']};
/* the controls help: every action with its keys as bound now (Settings rebinds them), in the chosen language */
const tr = (t, v) => I18.T(t, v);
/* (a commanded big ship's help: its own actions first, then what it shares with a small ship; none of a small ship's that it has no key for. Part 11) */
const BIGHELP = ["Commanding: click a ship or a place to select it; click it again to approach, or click empty space twice to fly that way. The right button gives every order. Drag to look around; the wheel moves the view nearer and farther. The bar under the view sets the speed.", "Weapons: lock a target, then switch weapon groups on with their slots. They fire by themselves at the active target and pace themselves so the guns never overheat. Each shot is a chance: it falls with range, with how fast the target crosses, and for small targets.", "Going places: the orders Dock, Cruise to and Jump are carried out by the ship. In cruise, Cruisebreaker on the wheel breaks a ship out; if one takes hold of you the ship evades, and holding the cruise key yields.", "Collector drones: the drone bay’s slot sends them out and calls them in, and the right button on it chooses what they take. A drone still out when the ship enters cruise is lost; the bay rebuilds it.", "Orbital Strike Suite: over a world under assault, strikes asked for on the ground show as markers. Select one and order Strike from under 300 km: the ship aligns, aims and fires the weapons that bear.", "Gamepad: the left stick moves a pointer and A clicks; held, it opens the orders. The right stick turns the view, the triggers set the speed, the bumpers choose a slot and D-pad up works it.", "Touch: tap to select, tap twice to order, drag to turn the view, pinch to move it nearer and farther, and press long for the orders. The row of buttons at the top has the rest."];
const helpRows = () => (bigOn() ? [...St.BIG_GROUPS, ...St.GROUPS] : St.GROUPS).flatMap(([g, acts]) => acts.filter(a => KEYS[a] && (bigOn() ? (RG.bindings()[a] || []).length > 0 : !game.settings || game.settings.controls.scheme != 'simple' || St.SIMPLE.includes(a))).map(a => [(RG.bindings()[a] || []).map(St.keyName).concat(a == 'navList' && padOf('target') >= 0 && padOf(a) < 0 ? [tr('hold {k}, D-pad ↑ ↓', {k: St.keyName('pad:' + padOf('target'))})] : a == 'radial' && padOf('view') >= 0 && padOf(a) < 0 ? [tr('hold {k}', {k: St.keyName('pad:' + padOf('view'))})] : []).join(' / ') || tr('Unbound'), tr(St.ACTION[a])]));

let baseShip = null, W = 1, Hh = 1, view = null, R = null, scene = null, st = null, dd = null, ship = null, s = null, fit = null, pilot = null, map = null;
const game = {t: 0, day: 200, star: null, port: null, fuel: 1, route: null, jump: null, lastPort: null, mapOpen: false,
	cruise: {on: false, v: 0, charge: 0}, throttle: 0, target: 0, clearance: null, docked: false, chase: false, systems: false, mouseFly: false, msgs: [], vision: null, gFelt: null, lastStep: null,
	axes: {pitch: 0, roll: 0, yaw: 0}, ptr: null, touch: Tc.create(), touchAuto: false,
	tgt: null, npcs: [], shots: [], beams: [], booms: [], cans: [], hatch: false, spill: {}, fields: [], field: null, rocks: [], sweep: 0, surveyT: 0, surveyKey: null, guarded: {}, pcs: null, cloak: null, visits: 0, own: null};
const say = (text, col) => { if (window.RiftSectors) text = RiftSectors.show(text);   /* (an unclaimed system by its sector's name: sectors.js) */ game.msgs.push({text, col, t: game.t}); if (game.msgs.length > 12) game.msgs.shift() };
/* (plan-rifthelm-drydock-sectors.md, Part 3, items 3 and 4) a system's name as it is shown: its sector's when it is unclaimed, the
   pilot's own when they named it. id: the star's own, where the name came from another pilot's game: a star this game has not met
   is met here, so that its sector is known. Only a system's name is given to this: never what a pilot typed */
const starMet = id => { const st = id != null && G.byId ? G.byId(id) : null; if (st) void st.name; return st };
/* (the star itself names its sector where it is known: two stars far apart can have one generated name, and by its letters alone
   the one met last would be shown) */
const placeShown = (name, id) => { const Se = window.RiftSectors, st = id != null ? starMet(id) : null; return !Se || !name ? name || '' : st && st.name == name && !Se.owns(String(name)) ? Se.label(st) : Se.show(String(name)) };
/* a game apart from the galaxy's own life (docs/plan-rifthelm-prologue.md): a duel, a Flashpoint battle's sky, the prologue. No raids, assaults,
   graveyards, wakes, day's turn or ships met by chance there */
const apart = () => !!(game.duel || game.air || game.pro);
const at = x => [x.x, x.y, x.z];
const owner = () => game.port ? F.byId(game.port.owner) : null;

/* ---------------- music (music.js) ----------------
   Which the moment asks for: the fast pieces while there is fighting where you are (a hostile ship within 9 km or one after you,
   a hit in the last 8 s, a war's fight or an assault's ships about you, a duel, a cruisebreaker's contest), and for 10 s after;
   the quiet ones otherwise: docked, flying, in cruise */
const MUSIC = {near: 9000, fight: 12000, hit: 8, linger: 10};
/* (the owner, 2026-12-26) "Now Playing:": the piece of music that has just begun, with who it is by, and how long ago (real
   seconds: it shows the same paused or flying). music.js counts each piece's start (state().n) */
function nowPlaying() {
	const m = Mu.state(), N = game.nowPlay || (game.nowPlay = {n: 0}), now = performance.now() / 1000;
	if (m.n && m.n != N.n) { N.n = m.n; N.name = m.name; N.artist = m.artist; N.at = now }
	return N.name && (N.age == null ? now - N.at : N.age) < H.NOW.show + H.NOW.wipe * 2 ? {name: N.name, artist: N.artist, age: N.age == null ? now - N.at : N.age} : null;
}
function musicMood() {
	if (!s || !scene || !game.pcs) return 'ambient';
	if (game.docked) return null;   /* (the owner, 2026-12-26: no music docked; a quiet piece from its beginning on leaving) */
	const now = game.t, near = (n, r) => len(sub(n.s.p, s.p)) < r; let hot = !!game.duel || !!cruX();
	if (!hot && !game.cruise.on) hot = (game.hitAt != null && now - game.hitAt < MUSIC.hit) || !!(game.as && game.as.on && !game.as.over)
		|| game.npcs.some(n => n.cs && !n.cs.dead && n.s && n.member == null && (((isHostile(n) || n.foe == ME) && n.role != 'depot' && near(n, MUSIC.near)) || (n.fight && near(n, MUSIC.fight))));
	if (hot) game.musicHot = now;
	return game.musicHot != null && now >= game.musicHot && now - game.musicHot < MUSIC.linger ? 'combat' : 'ambient';
}
/* how much danger you are in, for a fighting piece's level (music.js jeopardy; the owner, 2026-12-25): the enemies within 10 km,
   how well equipped they are on average against your own ship (their guns' damage a second and their hull and shields, each
   as a share of yours, halved together), and the mass lock you feel (a port's or a world's counts as held) */
function musicJeopardy() {
	if (!s || !scene || !game.pcs || game.docked) return {n: 0, gear: 0, lock: 0, j: 0};
	const guns = cs => cs.load.guns.reduce((a, g) => { const w = C.WEAPONS[g.kind]; return a + (w ? w.dmg * w.rate * (g.k || 1) : 0) }, 0), tough = cs => cs.hullMax + cs.shieldMax, share = (a, b) => b > 0 ? Math.max(0.2, Math.min(3, a / b)) : a > 0 ? 3 : 1;
	const foes = game.npcs.filter(n => n.cs && !n.cs.dead && n.s && n.member == null && n.role != 'depot' && (isHostile(n) || n.foe == ME) && len(sub(n.s.p, s.p)) < Mu.JEOPARDY.radius), me = game.pcs;
	const gear = foes.length ? foes.reduce((a, n) => a + (share(guns(n.cs), guns(me)) + share(tough(n.cs), tough(me))) / 2, 0) / foes.length : 0;
	const lock = game.cruise.on ? 0 : Sc.massLocked(scene, s.p) ? Mu.JEOPARDY.held : lockAt(s.p, ME).level, o = {n: foes.length, gear, lock};
	o.j = Mu.jeopardy(o); return o;
}
/* ---------------- settings (settings.js) ---------------- */
const fovBase = () => game.settings ? game.settings.graphics.fov : 70;
const fovNow = () => game.scope ? Tl.fovOf(fovBase(), game.scope.mag) : fovBase();   /* (the telescope narrows the view: scope.js) */
const reduceFlash = () => { const f = game.settings.a11y.flash; return f == 'os' ? !!RG.reduceFlash : f == 'on' };
game.captions = []; game.fps = null; game.fpsSlow = null; game.slowN = 0;
/* what a sound sounds like, for the captions */
const CAPTION = {warning: 'Warning', critical: 'Critical alarm', clearance: 'Clearance granted', refused: 'Refused', docked: 'Docked', launch: 'Launched', collide: 'Collision', rumble: 'The ground rumbles', cavein: 'The ground gives way', charge: 'Drive charging', cruise: 'Cruise', drop: 'Dropped out of cruise',
	emergency: 'Emergency drop', faOn: 'Flight assist on', faOff: 'Flight assist off', blackout: 'Blackout', wake: 'Waking', jump: 'Jump', arrive: 'Arrived', destroyed: 'Ship destroyed', pulse: 'Weapons fire', driver: 'Weapons fire', heavy: 'Weapons fire',
	missile: 'Missile launched', flare: 'Flare', shieldHit: 'Shield hit', hullHit: 'Hull hit', boom: 'Explosion', lock: 'Missile lock', chart: 'System charted', scope: 'Telescope: a ping', scopeLock: 'Telescope: on a world', static: 'Telescope: radio static', morse: 'Telescope: Morse beeps', hatch: 'Cargo hatch', scoop: 'Canister scooped', incoming: 'Missile incoming',
	wakehum: 'A wake hums', tug: 'Cruisebreaker tone', thrown: 'Forced out of cruise', castout: 'Thrown out of cruise alone', yielded: 'Out of cruise together', slip: 'The hold breaks'};
/* (0.5.3) low-power mode (Settings › Graphics: Auto, on a phone; On; Off): the 3D view at the screen's CSS pixels (not
   its device pixels) times 0.8, at most 30 frames a second, the low-detail models, no glow, asteroids drawn within 15 km
   (not 40; the small ones, under 40 m, within 5 km), and the terrain's detail split sooner and on half the budget.
   (The 30 frames by the clock, no glow and the small asteroids are from #101, the other draft of this step.) */
const LOWPOWER = {res: 0.8, fps: 30, rocks: 15000, rocksFar: 40000, small: 40, smallRock: 5000, terBudget: 0.5, split: 1.6};
const lowPower = () => { const p = game.settings ? game.settings.graphics.power : 'off'; return p == 'on' || (p == 'auto' && !!game.phone) };
/* (Ultra worlds Part 7, ultra.js) the Ultra quality in force: chosen in Settings (never by the game), not in low-power mode, on WebGL */
const ultraOn = () => !!game.settings && Ux.on(game.settings.graphics, {lowPower: lowPower(), webgl: !R || R.kind == 'webgl'});
/* the sky for where the pilot is: the neighbours' light; at Ultra the far stars and the nebula as well */
function skySet() {
	if (!R || !game.star) return; const u = ultraOn(), P = u ? Ux.place(game.star, G.GAL.rMax) : null;
	R.setSky(u ? sky(game.star).concat(Ux.moreStars(P)) : sky(game.star)); if (R.setNebula) R.setNebula(u ? Ux.nebula(P) : null); game.skyUltra = u;
}
/* the offer to go back to High (Part 7 item 1): a small card over the view, which stops nothing; it is made once, and not again
   after Keep Ultra until the game is next started */
function ultraOffer() {
	if ($('ultraOffer')) return;
	const d = document.createElement('div'); d.id = 'ultraOffer'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', tr('Ultra'));
	d.style.cssText = 'position:fixed;z-index:30;left:50%;top:14px;transform:translateX(-50%);max-width:min(520px,92vw);padding:12px 14px;border-radius:10px;background:rgba(10,17,31,.94);border:1px solid #33507a;color:#e8edf6;font:14px/1.4 Inter,system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center';
	const p = document.createElement('span'); p.textContent = tr('Ultra is drawing fewer than 30 frames a second on this computer.'); d.appendChild(p);
	const btn = (id, text, fn) => { const b = document.createElement('button'); b.id = id; b.textContent = tr(text); b.style.cssText = 'font:inherit;padding:6px 12px;border-radius:8px;border:1px solid #4b6ea3;background:#16243d;color:#e8edf6;cursor:pointer'; b.onclick = () => { d.remove(); fn() }; d.appendChild(b) };
	btn('ultraBack', 'Go back to High', () => { game.settings.graphics.quality = 'high'; game.ultraSt = {}; applySettings('graphics'); persist() });
	btn('ultraKeep', 'Keep Ultra', () => { game.ultraSt.declined = true });
	document.body.appendChild(d);
}
/* apply what changed (or everything) */
function applySettings(what) {
	const S = game.settings, all = !what;
	if (all || what == 'lang') I18.setLang(I18.resolve(S.lang, RG.lang, navigator.language));
	if (all || what == 'controls') RG.bind(St.effective(KEYS, S, bigOn()));
	if (all || what == 'audio') { Snd.setOn(S.audio.on); Snd.setVolumes && Snd.setVolumes(S.audio); Snd.setSpace && Snd.setSpace(S.audio.space); Mu.set({on: S.audio.on && S.audio.music, vol: S.audio.musicVol, ambient: S.audio.ambient, combat: S.audio.combat}) }
	if (all || what == 'graphics') { const q = lowPower() || S.graphics.quality == 'low' ? 'low' : 'high'; if (q != quality) { quality = q; if (R && scene) meshes() }
		if (R && scene && !!game.skyUltra != ultraOn()) skySet();   /* (Ultra chosen or left: the sky with or without its nebula and far stars) */
		if (!ultraOn()) { const o = $('ultraOffer'); if (o) o.remove() }
		 if (game.lastView) RG.emit ? RG.emit('resize', game.lastView) : view && view.refit() }
	if (all || what == 'hud' || what == 'a11y') { H.setOptions && H.setOptions({size: S.hud.size / 100, messages: S.hud.messages, msgTime: S.hud.msgTime, palette: S.a11y.palette, contrast: S.a11y.contrast}); hud.style.opacity = S.hud.opacity / 100 }
	if (what == 'hints') { S.hints.seen = []; game.hint = null; game.hintAt = 0 }   /* (turned off or on: all of them again) */
	Snd.onCue = S.a11y.captions ? k => { if (CAPTION[k]) { const t = tr(CAPTION[k]), last = game.captions[game.captions.length - 1]; if (last && last.text == t && game.t - last.t < 1) last.t = game.t; else game.captions.push({text: t, t: game.t}); if (game.captions.length > 4) game.captions.shift() } } : null;
}
/* the settings, on the pause screen's card */
function openSettings(back) {
	const body = $('ovBody'), btns = $('ovBtns'); btns.textContent = '';
	St.open(body, game.settings, {defaults: KEYS, big: BIGFLAG, osLang: () => RG.lang, nav: navigator.language, unblock: n => chat.ui && chat.ui.unblock(n), apply: w => { applySettings(w); persist(); if (w == 'lang') { done.textContent = tr('Done') } }});
	const done = document.createElement('button'); done.className = 'primary'; done.textContent = tr('Done'); done.dataset.back = 1; done.onclick = () => { body.onclick = body.oninput = body.onchange = null; back() }; btns.appendChild(done); done.focus();
}
/* ---------------- start ---------------- */
async function start() {
	await RG.init('rifthelm', {formerly: ['ember-reach']});   /* (0.9.0: the game was Ember Reach until 2026-12-05; its saves and save files under the old id are found and moved) */
	Sv.setMax(RG.maxSave);   /* (0.5.8: a record's limit, as the desktop says) */
	RG.bind(KEYS);
	const majors = F.majors();
	/* (0.5.5) the saves: the game's own value holds the settings; 'galaxy' the galaxy the pilots share; 'pilot-1' to
	   'pilot-6' a pilot each (save.js). The save, unless the URL asks for a particular system, port or ship */
	const known = {powers: majors.length, ports: Object.keys(Sc.STATION), ships: [...S.ships(), ...S.precursors()].map(x => x.id)};
	const fresh = ['power', 'port', 'ship', 'day'].some(k => Q.has(k)), duel = Q.has('duel'), air = !duel && Q.has('orbit'), pro = !duel && !air && Q.has('prologue'), own = duel || air || pro;   /* (own: a game of its own, nothing of it saved) */
	let base = null, gal = null, oldGalaxy = false;
	try { base = await RG.load() } catch (e) { base = null }
	const setsKept = !base || !!base.settingsOnly;   /* (else an old save, its pilot in it: the ordinary game moves it, and nothing else writes there) */
	try { gal = Sv.unpackGalaxy(await loadGalaxy()) } catch (e) { gal = null }
	{ const b = Sv.unpack(base, known); if (b && b.oldGalaxy) oldGalaxy = true;
	  /* a save from before 0.5.5 (one value, its pilot in it), or one loaded from such a file: the galaxy and pilot 1 */
	  if (!own && b && b.ship && b.player) { const m = Sv.migrate(base, migrateNames(base)); if (m) { gal = m.galaxy; await savesReset(); await RG.save(m.pilot, 'pilot-1'); await saveGalaxy(gal) } }
	  if (base && !base.settingsOnly) { base = {settingsOnly: true, settings: b && b.settings || base.settings}; if (!own) await RG.save(base) } }
	/* the settings: the account's (a first game follows Rudolf OS's language, or the browser's) */
	const set0 = Sv.unpack(base, known);
	game.settings = St.sanitise(set0 && set0.settings, Object.keys(KEYS), I18.LANGS.map(l => l[0]));
	if (!gal) gal = Sv.newGalaxy(+(Q.get('day') || 200));
	game.galaxy = gal;
	/* (0.5.3) a phone: a touch screen as the main pointer, its short side under 600 px (low-power mode's Auto) */
	try { game.phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600 } catch (e) { game.phone = false }
	if (Q.get('quality')) game.settings.graphics.quality = Q.get('quality') == 'low' ? 'low' : Q.get('quality') == 'ultra' ? 'ultra' : 'high';
	applySettings();
	/* Rudolf OS's language changed, or stopped being shared: follow it if that's the choice */
	RG.on('settings', () => { if (game.settings.lang == 'os') applySettings('lang') });
	/* (0.9.15) the app's two games (chooser.js): the choice when none is remembered; Flashpoint's page if it's the one */
	if (!own) { const which = await RiftChoice.pick({RG, Q, here: 'rifthelm'}); if (which != 'rifthelm') { location.replace(RiftChoice.url(which, 'rifthelm')); return } }
	/* (0.5.5) which pilot: the one played last; the pilots' screen when asked for (?pilots) or when none was; a new
	   pilot in the first free slot when there's none at all, or when the URL asks for a particular start */
	let slot = null, sv = null, lic = null;   /* (lic: the prologue's license, waiting to be made a pilot of) */
	if (!own) {
		await doorLoad(gal); lic = fresh ? null : game.door.rec.pend;
		const any = gal.slots.some(Boolean), free = gal.slots.findIndex(x => !x);
		if (fresh) slot = free >= 0 ? free : 0;
		else if (lic && free >= 0 && !Q.has('pilots')) slot = free;
		else if (Q.has('pilots') || (gal.cur == null && any)) { $('load').style.display = 'none'; slot = await choosePilot(); $('load').style.display = ''; try { history.replaceState(null, '', location.pathname + (pilotsUrl(false) ? '?' + pilotsUrl(false) : '')) } catch (e) {} }
		else slot = gal.cur != null ? gal.cur : free;
		if (gal.slots[slot]) lic = null;
		if (!fresh && gal.slots[slot]) try { sv = Sv.unpack(await RG.load('pilot-' + (slot + 1)), known) } catch (e) { sv = null }
		if (sv && !(sv.ship && sv.player)) sv = null;
		game.slot = slot; game.pilotId = sv && gal.slots[slot] ? gal.slots[slot].id : 'p' + (++gal.seq); gal.cur = slot;
		if (sv) { Sv.joinGalaxy(sv.player, gal, game.pilotId); const dd = Math.floor(gal.day - sv.day); if (dd > 0) { Sv.shiftDays(sv.player, dd); sv.day += dd } }
	}
	const ok = sv && sv.ship;
	/* the player: from the save; or, for a new pilot, the origin from the URL or chosen here */
	/* (0.5.0) duels: their own game, nothing saved but the settings */
	if (duel) game.duel = {m: null, pick: Du.ROSTER[0].id, opp: null, seed: 1 + Math.floor(Math.random() * 1e6)};
	/* (the Stage D plan, Part D8) over a Flashpoint battle: a galaxy of its own too, so that nothing said by another's game reaches this one's */
	if (air) { const me = gal.slots[gal.cur]; game.air = {name: me && me.name || '', pick: Du.ROSTER[0].id, P: null, on: false, end: null}; game.galaxy = gal = Sv.newGalaxy(200); Wg.WING.seats = Af.AF.seats }
	/* (docs/plan-rifthelm-prologue.md) the tutorial and prologue: a galaxy of its own, its own record, and no pilot or galaxy read or written */
	if (pro) { await proLoad(setsKept, gal.slots.every(Boolean)); game.galaxy = gal = Sv.newGalaxy(Pro.PLACE.day) }
	if (lic) await doorMaking(lic);
	const licIdx = lic ? majors.findIndex(m => m.id == lic.power) : -1;
	let originIdx = own ? 0 : ok ? sv.power : licIdx >= 0 ? licIdx : Q.has('power') ? Math.max(0, Math.min(majors.length - 1, +Q.get('power'))) : null;
	if (originIdx == null) { $('load').style.display = 'none'; originIdx = await chooseOrigin(oldGalaxy); $('load').style.display = '' }
	game.power = originIdx;
	game.home = majors[game.power];
	game.P = !own && ok && sv.player ? sv.player : Tr.newPlayer(game.home.id);
	if (!own && !ok) Sv.joinGalaxy(game.P, gal, game.pilotId);   /* (a new pilot arrives in the galaxy as it is) */
	/* (0.5.6) a new pilot's name, difficulty and Hardcore (career.js): asked for here, or from the URL for a set start */
	if (!own && !ok) Cr.make(game.P, fresh ? {name: Q.get('name'), diff: Q.get('diff'), hardcore: Q.has('hardcore')} : lic || await chooseCareer(game.home));
	if (lic) game.P.license = {day: Math.floor(gal.day || 200), harrow: lic.harrow};
	if (Q.has('ship') && !ok) game.P.ship.model = Q.get('ship');
	Co.registerScrips(game.P);
	game.homePort = !ok && Sc.STATION[Q.get('port')] ? Q.get('port') : ok && sv.version == 1 ? sv.port : 'halo';
	if (pro) game.P.ship.model = Pro.PLACE.hull;
	baseShip = S.hull(game.P.ship.model) || S.hull('wren');
	/* (0.4.3) a new pilot's first ship has its guns gimballed, and (0.4.4) an Autopilot Computer */
	if (!ok && !game.P.ship.fit) game.P.ship.fit = O.starter(baseShip);
	if (!O.valid(baseShip, game.P.ship.fit)) game.P.ship.fit = O.stock(baseShip);
	refundLeft();   /* (0.7.9) */
	refundBig();
	ship = O.derive(baseShip, game.P.ship.fit);
	game.day = ok ? sv.day : Q.has('day') ? +Q.get('day') : (gal.day || 200);
	game.fuelU = ok ? Math.min(ship.cells, sv.fuelU != null ? sv.fuelU : sv.fuel * ship.cells) : ship.cells;   /* (0.9.1: cells, fuel.js; a save from before, its fraction of the tank) */
	const here = !own && ok && sv.star ? T.starAt(sv.star.id, sv.star.p) : null;
	game.lastPort = ok && sv.lastPort ? T.starAt(sv.lastPort.id, sv.lastPort.p) : null; game.lastPortId = ok && sv.lastPort && sv.lastPort.port || T.ORBITAL;
	/* renderer, then the system */
	R = Re.create(gl, {canvas2d: Q.has('canvas'), antialias: game.settings.graphics.aa});
	loadSkins();   /* (0.7.7) */
	loadPaints();   /* (0.9.60) */
	enterSystem(pro ? G.byId(Pro.PLACE.star) : own ? duelStar() : here || game.home.star);
	view = RG.fit(hud, (w, h) => ({w, h}));
	/* (the 3D view's resolution: the screen's, times the Resolution setting) */
	RG.on('resize', v => { game.lastView = v; W = v.w; Hh = v.h; sizeCanvas() });
	view.refit();
	map = Map.create();
	pointers();
	if (duel) duelArena();
	else if (air) { airShip(); game.sweep = 0 }
	else if (pro) launch(true);
	else if (ok) resume(sv);
	else {
		/* a new game starts docked at the capital, in the starport */
		launch(true); game.lastPort = game.star; game.lastPortId = T.ORBITAL;
		if (st && !Q.has('spawn')) { game.docked = true; portSeen(); game.dockPort = game.port; { const C = atcOf(game.port), r = Atc.request(C, 'me', Atc.classOf(baseShip), game.t); Atc.docked(C, 'me'); game.clearance = {port: T.ORBITAL, pad: r.pad || 1, until: Infinity} } say('Welcome to ' + st.name + '. Your ' + ship.name + ' is ready.') }
	}
	if (ok && sv.routeTo && !own) game.pendingRoute = sv.routeTo;
	$('load').remove();
	/* sound starts on the first touch, click or key (browsers insist) */
	const unlock = () => Snd.unlock();
	Mu.init({bus: () => Snd.bus(), mood: musicMood, jeopardy: () => musicJeopardy().j});
	addEventListener('keydown', unlock); addEventListener('pointerdown', unlock);
	if (Pn) { Pn.press = unlock; Pn.back = () => { if (game.ovKind == 'wing' && !$('ov').hidden) overlay('pause') } }   /* (the wing's screen has no way back of its own) */
	/* the mouse wheel zooms the open map; in flight it's bindable (0.3.4: 'wheel:up', 'wheel:down') */
	hud.addEventListener('wheel', e => { e.preventDefault(); if (game.mapOpen) { map.zoom(Math.exp(e.deltaY * 0.0015)); return } if (helmLive() && !game.navPick && !game.radial) { helmZoom(e.deltaY); return } if (game.navPick) { if (Np.turn(game.navPick, e.deltaY, e.deltaMode)) Snd.cue('tick'); return } if (game.scope && !game.radial) { scopeWheel(e.deltaY, e.deltaMode); return } if (!game.docked && RG.down('target') && Math.abs(e.deltaY) > 0) { subTarget(e.deltaY > 0 ? 1 : -1); return } if (!game.docked) RG.wheel(e.deltaY) }, {passive: false});   /* (0.8.2: T held, the wheel picks a sub-target) */
	/* mouse buttons in flight, bindable (0.3.4: left fires the primary guns, right the secondary): from the HUD only,
	   not on the map or while docked; each button on its own (pointer events miss a second button held with a first) */
	hud.addEventListener('mousedown', e => { if (performance.now() - (chat.click || -1e9) < 400) return; if (game.ptrTouchAt && performance.now() - game.ptrTouchAt < 800) return; if (mouseLock.reclaim(e)) return; if (game.scope && !game.mapOpen && !game.radial && e.button === 0) { scopeClick(); return } if (!game.mapOpen && !game.docked) RG.mouse(e.button, true) });
	addEventListener('mouseup', e => RG.mouse(e.button, false));
	hud.addEventListener('contextmenu', e => { if (!game.mapOpen) e.preventDefault() });
	RG.on('pause', () => { game.navPick = null; Snd.hold(true); persist() }); RG.on('resume', () => Snd.hold(false));
	say('Rendering with ' + (R.kind == 'webgl' ? 'WebGL 2' : 'Canvas 2D (fallback)'), '#9fb0cc');
	say('Press H for the controls, G for the star map', '#9fb0cc');
	RG.onPause(() => { if (!$('ov').hidden) return; overlay('pause') });
	mouseLock.init();   /* (0.7.8) */
	if (game.docked) openPort();
	/* (0.9.87: a debug session's clock can be stopped and stepped, for the tests and the film: RiftDebug.step) */
	RG.loop(DEBUG ? dt => { if (!game.frozen) update(dt) } : update, DEBUG ? () => { if (!game.frozen) draw() } : draw, DUEL_LOOP);
	if (duel) overlay('duel'); else if (air) overlay('air'); else if (pro) proStart();
	if (!pro || !$('ov').hidden) hud.focus(); else proFocus();
	if (lic) doorMade();
}
/* a star system: its bodies, its port (if any), meshes and sky */
function enterSystem(star) {
	asLeave();   /* (0.9.28: the assault you were at, recorded) */
	game.star = star; storyWorld();   /* (the anchorages this pilot's story has woken, and what the tide does to money) */
	G.realm(star.rift ? 'rift' : 'normal');   /* the map, routes and everything near you: in the Rift, or this side */
	const capHome = star.id == game.home.star.id;
	/* the ports here (L2.1: a list, by id); game.port is the space port, the one the scene builds */
	game.ports = T.portsAt(star, game.day, game.pro ? proPort(star) : capHome ? {cls: game.homePort, world: game.home.home.name, owner: game.home.id, capital: true} : Co.portOf(game.P, star, game.day)).concat(Co.groundPorts(game.P, star, game.day));   /* (0.5.1: and your colony's port on the ground) */
	game.port = T.portById(game.ports, T.ORBITAL);
	/* (0.9.8) a Precursor anchorage has a shape of its own in the scene (the port stays a small outpost otherwise); not the Marshals' at the Maw */
	const precursorPort = p => !!(p && p.anchorage && !p.maw);
	game.leapt = null;
	scene = Sc.build(star, {day: wingSceneDay(star.id), drydock: !!game.port && Sc.drydockBy(T.population(star, wingSceneDay(star.id), 0), !!(game.port.colony || game.port.player), !!game.port.drydock, !!game.port.anchorage), port: game.port ? (precursorPort(game.port) ? 'anchorage' : game.port.cls) : null, portWorld: game.port ? game.port.world : undefined, portField: game.port ? game.port.field : undefined,
		econ: null   /* (the first draft's works are not fitted: the ports are re-made first, the owner, 2026-12-31) */});   /* (0.9.98: portField, an asteroid port's field; econ: the works its economy builds on to it) */
	if (window.RiftNaming) RiftNaming.atPort(game.P, star.id, game.port && game.port.colony && !game.port.foreign && scene.station ? scene.station.name : null);   /* (the pilot's own names, shown from here on: naming.js) */
	/* the surface ports' sites, levelled into their worlds' ground (L2.2), and their models (L2.3: uploaded when first
	   near, dropped on leaving) */
	if (window.RiftSurface) window.RiftSurface.level(scene.bodies, game.ports);
	for (const k of game.portMeshes || []) R.drop(k);
	game.portMeshes = new Set();
	game.surfacePorts = window.RiftSurface ? game.ports.filter(q => q.surface).map(q => ({q, body: scene.bodies.find(b => b.name == q.world), dir: window.RiftSurface.siteDir(q)})).filter(x => x.body) : [];
	/* their 10 km mass locks (scene.js), where they stand now on their turning worlds */
	scene.lockPoints = () => (game.surfacePorts || []).map(sp => ({p: surfacePortAt(sp).pos, name: sp.q.name}));
	st = scene.station; dd = scene.drydock || null;   /* (the port, and its drydock: scene.js) */
	carrierHere();   /* (0.9.100) */
	game.wakes = []; game.tgt = null; game.nav = null; game.ap = null; game.clearance = null; game.moored = false; game.atc = {}; game.dockPort = null; game.npcs = []; game.shots = []; game.beams = []; game.booms = []; game.cans = []; game.marshalsAt = null; game.fight = null; game.held = null; game.landed = null; game.lastAlt = null; game.autoJumpAt = null; game.deposits = []; game.gscan = null;
	game.sweep = game.P && X.isCharted(game.P, star.id) ? 0 : X.EXPLORE.sweep; game.surveyT = 0; game.surveyKey = null; game.guarded = {};
	/* (0.9.13) bodies found: a system charted while wild that has a port now (your colony) is found whole; the reach's
	   checks and the long sweep start afresh */
	if (game.P && X.isCharted(game.P, star.id) && game.ports.length) X.seeAll(game.P, star);
	game.reachT = -1; game.longT = 0; game.longAt = null;
	if (game.thrown) { s && (s.fa = game.thrown.fa); game.thrown = null }
	fallOver(); game.loose = null; game.looseT = 0; game.overLoose = false; game.plumes = [];   /* (L4.4) */
	game.own = game.port && game.port.capital ? {owner: game.port.owner, contested: false} : T.ownerOf(star, game.day);
	game.crash = crashSites(star); crashArrive();   /* (L4.6) */
	game.gsites = groundSites(star); game.gsurvey = null; game.vaultT = 0;   /* (L4.2) the ruins on its worlds' ground */
	site(); beaconAt();
	game.fields = Mi.fields(scene, star).map(f => Object.assign(f, {kind: 'field', radius: 500, fieldKind: f.kind})); game.field = null; game.rocks = []; game.rocksAt = null; game.hotHere = null;
	game.ringNav = game.fields.filter(f => f.ring && !f.hotspot).map(ringNav); game.mines = minesHere();
	asHere();   /* (0.9.28) */
	gyHere();   /* (the materials plan, Part 2, item 5) */
	yardVisit(); dsHere(); game.ns = null; game.rv = null; game.vtAt = null; game.tw = null; game.lk = null;
	meshes();
}
/* every mesh, at the graphics setting */
function meshes() {
	R.clear();   /* (the last system's meshes, from the GPU too) */
	TILES.world = null; TILES.built.clear(); TILES.used.clear();
	for (const b of scene.bodies) { R.upload(b.name, b.kind == 'star' ? Me.star(b.T, quality) : Me.planet(b, quality, b.src && b.src.locked ? Sc.localDir(scene, b, norm(sub(scene.bodies[0].pos, b.pos)), game.t) : null)); if (b.ring) R.upload(b.name + ':rings', Me.rings(b.ring, b.seed, quality)) }
	if (st) for (const det of ['hi', 'lo']) Me.station(st.def, st.parts, det).forEach(g => R.upload('station:' + det + ':' + g.spin, g.mesh));
	if (dd) for (const det of ['hi', 'lo']) Me.station(dd.def, dd.parts, det).forEach(g => R.upload('drydock:' + det + ':' + g.spin, g.mesh));
	R.upload('ship', Me.ship(ship.length, quality, baseShip));   /* (0.9.55: its own shape) */
	R.upload('constructor', Me.constructorShip(600, quality));   /* (0.9.97: its own model) */
	R.upload('owncarrier', Me.ownCarrier(1800, quality, carrierColour()));   /* (0.9.100: a pilot's own fleet carrier, in their power's colour) */
	R.upload('ore', Me.rock(1.6, 5, 'rocky')); if (game.pro) { R.upload('progate', proGateMesh()); R.upload('probuoy', proBuoyMesh()); R.upload('prodrone', proDroneMesh()) } if (Td && game.star.heart && !game.star.rift) R.upload('lock', Td.mesh(Me, quality));   /* (tide.js) */
	R.upload('can', Me.box([0, 0, 0], [0.8, 0.8, 1.3], [0.86, 0.52, 0.18, 0]));
	R.upload('drone', Me.box([0, 0, 0], [0.9, 0.5, 1.3], [0.95, 0.75, 0.2, 0.25])); R.upload('blackbox', Me.box([0, 0, 0], [1.1, 0.8, 1.6], [1, 0.3, 0.05, 0.15])); { const pd = Me.box([0, 0, 0], [1.5, 1.5, 1.9], [0.84, 0.86, 0.88, 0]); for (const [c, h, col] of [[[0, 0, 2.2], [1, 1, 0.5], [0.7, 0.72, 0.75, 0]], [[0, 0, 0.9], [1.6, 1.6, 0.22], [0.95, 0.4, 0.08, 0.1]], [[0, 0, -2.1], [0.9, 0.9, 0.35], [0.2, 0.21, 0.23, 0]], [[0, 1.5, -0.3], [0.5, 0.12, 0.6], [1, 0.85, 0.55, 0.9]]]) pd.add(Me.box(c, h, col)); R.upload('pod', pd) }   /* (distress.js) */
	{ const am = Ar.meshes(); for (const k in am) R.upload(k, am[k]) }   /* (0.8.2: the guns' models) */
	game.npcMeshes = new Set(); for (const n of game.npcs) npcMesh(n); if (game.field) for (const r of game.rocks) rockMesh(r);
	skySet();
}
/* the sky: real neighbours by their light, out to 30 pc (closer where stars crowd: at most a few thousand); and
   the glow of the galaxy's core */
function sky(home) {
	/* (M6.1, "The Core's sky": a wall of light) in the Core more of the nearest stars and each brighter (on low quality
	   fewer, and a brighter backdrop instead: frame()); its nearest neighbours are discs, not points, and now and then one
	   is passing close (core.js near, pass) */
	const sk = Core ? Core.sky(home, quality) : null; game.coreSky = sk; game.nearStars = Core ? Core.near(home) : []; game.pass = Core ? Core.pass(home, game.day) : null;
	const discs = new Set(game.nearStars.map(x => x.id)); if (game.pass) discs.add(game.pass.id);
	const out = [], n = G.densityHere(home.x, home.y, home.z) + 1e-9, Rr = Math.min(30, Math.cbrt((sk ? sk.stars : 7000) / (n * 4.19)));
	for (const x of G.starsNear(home.x, home.y, home.z, Rr)) {
		if (x.id == home.id || x.d < 1e-6 || discs.has(x.id)) continue;
		const flux = Math.max(1e-9, (x.L || 0.001) / (x.d * x.d)), lg = Math.log10(flux);
		if (lg < (quality == 'low' ? -5.6 : -6.3)) continue;
		const c = Me.starColour(x.T), b = Math.min(1, Math.max(0.12, Math.min(1, (lg + 6.3) / 5)) * (sk ? sk.boost : 1)), dir = norm([x.x - home.x, x.y - home.y, x.z - home.z]);
		out.push(dir[0], dir[1], dir[2], c[0] * b, c[1] * b, c[2] * b, Math.max(1, Math.min(4, 1 + (lg + 4) * 0.8)));
	}
	game.coreDir = norm([-home.x, -home.y, -home.z]);
	return out;
}

/* a fresh ship outside the port (or just launched from it); with no port, where a jump arrives */
function launch(first) {
	carrierHere();   /* (0.9.100: a carrier bought, or sold, while docked here) */
	if (!st) { const a = arrivalPoint(); s = Fl.create(ship, a) }
	else {
		/* (a hull the port's mouth does not take leaves by the drydock) */
		const from = dd && needsDry(ship) ? dd : st, sp = Sc.spawn(scene, first ? (DEBUG && +Q.get('spawn') || 2500) : 30 + (from == dd ? ship.length / 2 : 0), from);
		/* (0.9.101) launched into the lane of those going out */
		if (!first) { const lp = Ap.lanePoint(from, Ap.laneOf(from, ship.length / 2, -1), game.t, Sc); sp.p = add(sp.p, Sc.toWorldDir(from, lp)) }
		s = Fl.create(ship, first ? sp : {p: sp.p, q: Sc.lookRotation(from.axis, from.y), v: mul(from.axis, 40)});
		if (!first) { s.q = Sc.lookRotation(from.axis, from.y); launchClear(from) }
	}
	s.radius = Math.max(2, ship.length / 2);
	fit = fit || M.fit(ship); pilot = Pi.create(); M.apply(fit, s); arm();
	if (game.clearance && game.atc && game.atc[game.clearance.port]) Atc.release(game.atc[game.clearance.port], 'me');
	game.cruise = {on: false, v: 0, charge: 0}; game.throttle = first ? 0 : 0.2; game.docked = false; game.dockPort = null; game.tgt = null; game.hatch = false; game.gear = false; game.clearance = null; game.jump = null;
	if (game.wingKept) game.wingKept = false; else populate();   /* (0.6.2: a host's system, kept for the wing while docked) */
	if (!first) { say('Launched from ' + st.name + '. Fly safe.'); Snd.cue('launch') }
	else if (st) say('Holding 2.5 km off ' + st.name + '. Press N for docking clearance.');
	persist();
}
/* (plan-rifthelm-drydock-sectors.md, Part 2, item 3) never launched into a ship that waits outside (another of the wing: the rest of
   the system's ships come after): put further out along the axis until there is room */
function launchClear(from) {
	const r = ship.length / 2; for (let i = 0; i < 40; i++) { const o = game.npcs.find(n => !n.cs.dead && !n.docked && len(sub(n.s.p, s.p)) < r + n.s.radius + 30); if (!o) return; s.p = add(s.p, mul(from.axis, Math.max(40, (r + o.s.radius) / 4))) }
}
/* back where the save left off */
function resume(sv) {
	s = Fl.create(ship, {p: sv.p, v: sv.v, q: sv.q, w: sv.w, fa: sv.fa}); s.radius = Math.max(2, ship.length / 2);
	fit = Sv.restoreModules(M.fit(ship), sv.modules); if (sv.o2 != null) fit.o2 = Math.min(fit.o2Max, sv.o2); if (sv.reboot) fit.reboot = Math.min(M.REBOOT.time, sv.reboot); pilot = Pi.create(); M.apply(fit, s); arm();
	if (!sv.docked) populate();
	/* docked at the space port, or (L2.4) on a surface port's pad, landed there */
	const dp = sv.docked ? T.portById(game.ports, sv.at) : null, onGround = !!(dp && dp.surface && sv.landed);
	game.t = sv.t; game.throttle = sv.throttle; game.docked = !!(dp && (onGround || (st && !dp.surface))); game.portId = game.docked ? sv.at : null; game.dockPort = game.docked ? dp : null;
	/* landed where it was (L1.2): back on the ground at its place on the turning world */
	if (sv.landed && (!game.docked || onGround) && scene.bodies.some(b => b.name == sv.landed.world)) { game.landed = sv.landed; game.gear = true; landedStep(null) } else game.gear = !!sv.gear;
	/* (0.9.103) a save made low over a world by an earlier version: the world has turned less since (scene.js PACE), and a hill may
	   stand where the ship was: it is put 300 m over the ground, moving with it */
	const low = !game.docked && !game.landed && Sc.gravityWell(scene, s.p);
	if (low) { const gr = Sc.groundAt(scene, low.body, s.p, game.t); if (gr.alt < s.radius + 5) { s.p = add(low.body.pos, mul(gr.up, low.body.radius + gr.h + 300)); s.v = Fl.frameAt(Sc.worldFrame(low.body), s.p).v } }
	/* (plan-rifthelm-drydock-sectors.md, Part 1) docked at the drydock: there again, its berth held at the drydock's own controller (an
	   earlier version's save did not say: a ship only the drydock takes was there) */
	const dry = game.docked && !onGround && !!dryPort() && (sv.dry == null ? needsDry() : sv.dry), hp = dry ? dryPort() : dp; if (game.docked) game.dockedAt = dry ? 'drydock' : 'port';
	game.clearance = game.docked && sv.pad ? {port: hp.id, pad: sv.pad, until: Infinity} : null;
	if (game.docked) { const C = atcOf(hp); if (sv.pad) { const p = C.pads.find(x => x.n == sv.pad); if (p) { p.who = 'me'; p.docked = true; p.until = Infinity } } }
	if (!game.lastPort) game.lastPort = st ? game.star : game.home.star;
	say(game.docked ? 'Welcome back: docked at ' + (onGround ? dp.name : dry ? dd.name : st.name) : st ? 'Welcome back, ' + H.fmtDist(len(sub(s.p, st.c))) + ' from ' + st.name : 'Welcome back, in the ' + game.star.name + ' system');
}
/* save now (gamekit keeps it); quietly, at most once a second */
function persist() {
	if (game.pro) { proSave(); return }   /* (its own record and the settings, nothing else) */
	if (!s || !fit || game.duel || game.air || game.lostForGood) return;   /* (0.5.6: nothing of a lost Hardcore pilot is saved again) */
	if (game.saving) { game.savePending = true; return }   /* (a save asked for meanwhile follows the one under way, so the last word is kept) */
	game.savePending = false;
	game.saving = true; game.savedAt = game.t;
	const routeTo = game.route && game.route.toStar ? game.route.toStar : null;
	game.P.day = game.day;
	if (game.pcs && !game.docked) game.P.combat = C.keep(game.pcs);
	/* (0.5.5) three values: the pilot (without the galaxy's part), the galaxy (with this pilot's part in it, and the
	   slot's summary), and the account's settings */
	const g = {player: game.P, power: game.power, port: st ? st.cls : null, ship: ship.id, day: game.day, t: game.t, docked: game.docked && !game.aboard && !game.moored /* (0.9.100: aboard your carrier is saved as flying beside it; moored to a constructor too) */, pad: game.clearance && game.clearance.pad, dry: game.dockedAt == 'drydock' && game.portId == T.ORBITAL, s, throttle: game.throttle, fit,
		star: game.star, at: game.docked && !game.aboard && !game.moored ? game.portId || T.ORBITAL : null, fuel: fuelFrac(), fuelU: game.fuelU, lastPort: game.lastPort, lastPortId: game.lastPortId, routeTo, settings: game.settings, landed: game.landed, gear: game.gear, pilotOnly: true};
	/* (0.6.1) in a wing, a guest saves the pilot only: nothing of the host's galaxy reaches theirs */
	asRecord();   /* (0.9.28) */
	if (wingGuest()) { Promise.all([RG.save(Sv.pack(g), 'pilot-' + (game.slot + 1)), RG.save({settingsOnly: true, settings: game.settings})]).catch(e => { if (!game.saveWarned) { game.saveWarned = true; say('Could not save: ' + e.message, '#f2a33a') } }).then(() => { setTimeout(() => { game.saving = false; if (game.savePending) persist() }, 1000) }); return }
	const gal = game.galaxy; gal.slots[game.slot] = Sv.summary(game.pilotId, g, slotNames(game.P, game.star)); gal.cur = game.slot;
	const gv = Sv.packGalaxy(gal, game.P, game.pilotId, game.day); gal.day = gv.day;
	Promise.all([RG.save(Sv.pack(g), 'pilot-' + (game.slot + 1)), saveGalaxy(gv), RG.save({settingsOnly: true, settings: game.settings})])
		.then(() => { const f = game.onSaved; game.onSaved = null; if (f) f() })   /* (the prologue's license: used once its pilot is kept) */
		.catch(e => { if (!game.saveWarned) { game.saveWarned = true; say('Could not save: ' + e.message, '#f2a33a') } })
		.then(() => { setTimeout(() => { game.saving = false; if (game.savePending) persist() }, 1000) });
}
const nearRocks = () => game.rocks.filter(r => len(sub(r.pos, s.p)) < 5000).sort((a, b) => len(sub(a.pos, s.p)) - len(sub(b.pos, s.p))).slice(0, 5);
/* two kinds of target (0.3.6): navigation targets (the port, the surface ports, the worlds and the stars; another
   system is the star map's pick, or the route's next leg) for cruise, surveys and jumps, picked with . (Period); and
   instance targets (the ships, canisters, asteroids, mining sites, deposits, the beacon, a colony's site) for guns,
   scans and the rest, picked with T. The HUD's card shows the instance target, or the navigation target with none */
const isWake = x => !!x && (x.kind == 'wake' || x.kind == 'highwake');   /* (0.9.99: a high wake only while sensors reach it, or while you read it) */
const navList = () => [...(st ? [st] : []), ...(dd ? [dd] : []), ...(game.cs ? [game.cs] : []), ...(game.wakes || []).filter(wakeIn), ...(game.surfacePorts || []).filter(sp => !sp.q.lone || X.found(game.P, game.star.id, sp.q.id)).map(sp => sp.tgt || (sp.tgt = surfaceTarget(sp))), ...(game.gsites || []).filter(gsFound).map(g => g.tgt), ...(game.crash || []).filter(csKnown).map(g => g.tgt), ...scene.bodies.filter(b => b.kind == 'planet').flatMap(b => [b, ...(game.ringNav || []).filter(r => r.body == b.name)]), ...asTargets(), ...dsTargets(), ...nsTargets(), ...fightTargets(), ...proTargets(), ...scene.bodies.filter(b => b.kind == 'star')];
/* (L3.2) a world's rings as a navigation target: the point of them nearest you (in their plane, in a band), which
   moves as you do; cruise drops out 4 km from it (scene.js) */
const ringNav = f => ({kind: 'ring', name: f.ring.name, ring: f.ring, field: f, body: f.body, radius: 1, get pos() { return Rg.nearestPoint(f.ring, s.p) }});
const STREWN = {dense: 'densely strewn', moderate: 'moderately strewn', sparse: 'sparsely strewn'};
/* (L3.2) a ring's asteroids are loaded this far round the ship, again each time it has come `step` from where they were */
const RINGROCKS = {radius: 7500, step: 2500, reach: 8000}, RING_FADE = [6000, 50000];
/* (0.4.1) a ring's mineral hotspots show only to a ship with a working prospecting array */
const seesHot = () => !!(ship && ship.utility.array && M.works(fit, 'sensors') && M.works(fit, 'power'));
/* (0.4.8) a belt's other sites show to a ship with a working resource scanner, and once visited with one, always */
const seesSites = () => !!(ship && ship.utility.prospector && M.works(fit, 'sensors') && M.works(fit, 'power'));
const charted = f => !!(game.P.charted && game.P.charted[f.id]);
const shownFields = () => game.fields.filter(f => (!f.hotspot || seesHot()) && (!f.hidden || charted(f) || seesSites()));
/* (0.9.87) cruise is a space of its own: in it, the places as ever, but of the ships only those in cruise too, and no
   rock or canister; out of it, only the ships of normal space */
const instList = () => [...(game.beacon ? [game.beacon] : []), ...gsParts(), ...(game.mines || []), ...(game.deposits || []), ...(game.cruise.on ? [] : nearRocks()), ...shownFields(), ...(game.site ? [game.site] : []), ...shipsHere(), ...(game.cruise.on ? [] : game.cans)];
const shipsHere = () => game.cruise.on ? cruSeen() : game.npcs.filter(n => !n.cs.dead);
const targets = () => [...navList(), ...instList()];
/* the targets are kept by reference (ships come and go); a lost navigation target falls back to the port, or the
   first body; a lost instance target to none */
/* (0.9.92: a low wake, gone or reached, gives way to what was the navigation target before it, and is never taken by itself) */
function navTarget() {
	const L = navList(); if (!L.includes(game.nav)) game.nav = L.includes(game.navWas) ? game.navWas : L.find(x => !isWake(x));
	if (game.nav && !isWake(game.nav)) game.navWas = game.nav;
	return game.nav;
}
/* (0.9.99) where cruise goes: the navigation target; but a high wake is read, not flown to (nobody is there): on to what it was */
function cruiseTo() { const n = navTarget(); if (n.kind != 'highwake') return n; const L = navList(); return L.includes(game.navWas) ? game.navWas : L.find(x => !isWake(x)) }
function instTarget() { if (game.tgt && !instList().includes(game.tgt)) game.tgt = null; return game.tgt }
function curTarget() { return instTarget() || navTarget() }
/* set a target of either kind */
function setTarget(x) { if (navList().includes(x)) game.nav = x; else game.tgt = x }
const posOf = x => x.pos || x.c;
/* (the owner, 2026-12-25) the drydock: a hull that does not pass the port's own mouth (the Large and the X-Large) docks there, with
   the port's clearance, and has the port's services and contacts as if docked at the port; it launches from there too */
const isPort = x => !!x && (x == st || x == dd);
const needsDry = hull => { const h = hull || baseShip || ship; return !!st && (Atc.dryClass(Atc.classOf(h)) || !Sc.mouthTakes(st.def, h.length)) };   /* (the Large and the X-Large, by their class; and any hull the mouth does not take) */
const dockAt = () => dd && needsDry() ? dd : st;
/* (plan-rifthelm-drydock-sectors.md, Part 1) the drydock has a controller of its own: asked as a port of its own (id 'drydock'),
   with the port's holder and name; a clearance from it is for the drydock's mouth, one from the port's for the port's */
const DRY_ID = Atc.DRY_ID, orbClear = c => !!c && (c.port == T.ORBITAL || c.port == DRY_ID);
const dryPort = () => dd && game.port ? (dd.port && dd.port.of == game.port ? dd.port : (dd.port = {id: DRY_ID, cls: game.port.anchorage ? 'anchorage' : game.port.cls, drydock: true, name: dd.name, owner: game.port.owner, world: game.port.world, of: game.port})) : null;
const clearFor = at => at == dd ? DRY_ID : T.ORBITAL;
const radiusOf = x => x.radius || x.def.radius;
/* the frame flight runs in: a station's near it, a world's below its Kármán line (so a hover holds its spot over the
   turning ground), space's otherwise */
const frameNear = () => st && len(sub(s.p, st.c)) < 8000 ? Sc.nearFrame(st, s.p) : game.well ? Sc.worldFrame(game.well.body) : null;

/* ---------------- input ---------------- */
function readPad() {
	let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) } catch (e) {}
	if (!g) return null;
	const z = game.settings.controls.deadzone / 100, ax = i => { const v = g.axes[i] || 0; return Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z) };
	const bt = i => g.buttons[i] ? g.buttons[i].value || (g.buttons[i].pressed ? 1 : 0) : 0;
	/* left stick pitch and roll; right stick yaw and throttle (the triggers fire guns and missiles) */
	return {stick: [ax(0), ax(1)], roll: -ax(0), pitch: ax(1) * (game.settings.controls.invertPad ? -1 : 1), yaw: ax(2), thr: -ax(3), zoom: -ax(3)};
}
function controls(dt) {
	if (game.thrown) { game.axes = {pitch: 0, roll: 0, yaw: 0}; game.thrIn = 0; return {pitch: 0, roll: 0, yaw: 0, strafe: [0, 0], throttle: 0, thrust: 0} }   /* (0.9.90) */
	if (game.mapOpen || game.radial) return {pitch: 0, roll: 0, yaw: 0, strafe: [0, 0], throttle: game.throttle, thrust: s.fa ? 0 : 0};
	if (game.scope) { game.axes = {pitch: 0, roll: 0, yaw: 0}; game.thrIn = 0; return {pitch: 0, roll: 0, yaw: 0, strafe: [0, 0], throttle: game.throttle, thrust: 0} }   /* (the telescope has the mouse and the keys: scopeStep) */
	const ease = (cur, want, k) => cur + (want - cur) * Math.min(1, k * dt);
	const d = a => RG.down(a) ? 1 : 0;
	const A = game.axes;
	A.pitch = ease(A.pitch, d('pitchDown') - d('pitchUp'), 6); A.roll = ease(A.roll, d('rollLeft') - d('rollRight'), 6); A.yaw = ease(A.yaw, d('yawRight') - d('yawLeft'), 6);
	let pitch = A.pitch, roll = A.roll, yaw = A.yaw, sx = d('strafeR') - d('strafeL'), sy = game.navPick && RG.lastInput == 'pad' ? 0 : d('strafeU') - d('strafeD'), thr = 0;
	const pad = readPad();
	if (pad) { pitch += pad.pitch; roll += pad.roll; yaw += pad.yaw; thr += pad.thr; if (Math.abs(pad.pitch) + Math.abs(pad.roll) + Math.abs(pad.yaw) + Math.abs(pad.thr) > 0.3) game.touchAuto = false }
	if (game.mouseFly && game.ptr && !game.ptr.touch && !chatOpen()) { const mx = (game.ptr.x - W / 2) / (W / 2), my = (game.ptr.y - Hh / 2) / (Hh / 2), dz = v => Math.abs(v) < 0.06 ? 0 : v; const k = 1.4 * game.settings.controls.mouseSens / 100; if (game.settings.controls.mouseRoll) roll -= dz(mx) * k; else yaw += dz(mx) * k; pitch += dz(my) * k * (game.settings.controls.invertMouse ? -1 : 1) }   /* (0.7.5: left and right yaw, or roll if the pilot chooses; up and down pitch) */
	const Tt = game.touch, ta = Tc.axes(Tt, game.settings.touch.sens);
	pitch += ta.pitch; roll += ta.roll; yaw += ta.yaw; sy += ta.vert;
	thr += d('faster') - d('slower');
	const halt = RG.pressed('stop');
	game.thrIn = halt || (Tt.thrId != null && Tt.thr < 0.02) ? -1 : thr;   /* (the autopilot hands over when the pilot works the throttle: also by the key for none of it, and by touch all the way down) */
	if (s.fa || game.cruise.on) {
		game.throttle = Math.max(game.cruise.on ? 0 : -0.3, Math.min(1, game.throttle + thr * 0.6 * dt));
		if (Tt.thrId != null) game.throttle = Tt.thr;   /* (the slider while it's held: the keys and the autopilot move it otherwise) */
		/* the hatch's trim: the set speed can't pass 12% of top speed */
		if (s.hatch && !game.cruise.on) { const k = Fl.TUNE.hatch.speed; game.throttle = Math.max(-k, Math.min(k, game.throttle)) }
		if (halt) game.throttle = 0;
		/* the landing gear down: no faster than 100 m/s */
		if (game.gear && !game.cruise.on) game.throttle = Math.min(game.throttle, GEAR.vmax / s.spec.vmax);
	} else game.throttle = Math.max(-1, Math.min(1, Tt.thrId != null ? Tt.thr * 2 - 1 : thr));
	const c = v => Math.max(-1, Math.min(1, v));
	return {pitch: c(pitch), roll: c(roll), yaw: c(yaw), strafe: [c(sx), c(sy)], throttle: game.throttle, thrust: s.fa ? 0 : game.throttle};
}
/* the gamepad's A (landing L1.5): a short press asks for docking, held half a second it moves the landing gear */
function padA(dt) {
	let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) } catch (e) {}
	const on = !!(g && g.buttons[0] && (g.buttons[0].pressed || g.buttons[0].value > 0.5)) && !(Pn && Pn.held(0));   /* (pressed in a menu, it is over with the menu) */
	if (game.scope || game.padAS) { game.padAS = on; game.padA = 0; return }   /* (the telescope's: scopePad) */
	if (on) { game.padA = (game.padA || 0) + dt; if (game.padA >= 0.5 && !game.padAGear) { game.padAGear = true; toggleGear() } return }
	if (game.padA && !game.padAGear) requestDock();
	game.padA = 0; game.padAGear = false;
}
/* the gamepad's target button: a short press targets, held it is the navigation list, turned with the D-pad's up and down (a list
   on a button of its own, bound in Settings, is turned so too). The buttons read themselves: the binding's edge comes at the press */
const Pn = window.RiftPadNav;   /* (padnav.js) the menus by controller */
const PADNAV = {hold: 0.3, again: 0.38, every: 0.11};
function padButton(i) { let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) } catch (e) {} const b = g && g.buttons[i]; return !!b && (b.pressed || b.value > 0.5) }
const padOf = a => { const c = (RG.bindings()[a] || []).find(x => /^pad:\d+$/.test(x)); return c ? +c.slice(4) : -1 };
function padNav(dt) {
	const i = padOf('target'), on = i >= 0 && padButton(i), was = game.padX || 0;
	if (on) { game.padX = was + dt; game.padNav = game.padX >= PADNAV.hold } else { game.padX = 0; game.padNav = false }
	const dir = game.navPick ? (padButton(13) ? 1 : 0) - (padButton(12) ? 1 : 0) : 0, D = game.padDir || (game.padDir = {d: 0, t: 0});
	if (dir != D.d) { D.d = dir; D.t = PADNAV.again; if (dir) Np.move(game.navPick, dir) && Snd.cue('tick') } else if (dir && (D.t -= dt) <= 0) { D.t = PADNAV.every; if (Np.move(game.navPick, dir)) Snd.cue('tick') }
	return {on, tap: was > 0 && was < PADNAV.hold && !on};
}
/* the radial menu by a controller (the prologue's plan, Part 2): the camera button held (R-stick), the left stick points, let go to choose.
   A short press is the camera's still. Whoever gives the radial menu a button of its own has it on that */
function padView(dt) {
	const i = padOf('view'), on = i >= 0 && padButton(i) && !(Pn && Pn.held(i)), was = game.padV || 0;
	game.padV = on ? was + dt : 0; if (was < PADNAV.hold && game.padV >= PADNAV.hold && !game.radial) { game.radial = {sel: -1, at: game.t, pad: true}; Snd.cue('tick') }
	return {on, tap: was > 0 && was < PADNAV.hold && !on, held: on && game.padV >= PADNAV.hold};
}
function actions(dt) {
	if (game.navPick && (chatOpen() || Port.isOpen() || game.mapOpen || game.radial || !navPickCan())) game.navPick = null;   /* (put away, nothing taken) */
	if (chatKeys()) return;   /* (0.9.112) */
	/* the starport takes the keys while docked, but for the escape menu (0.9.23, the owner, 2026-12-15: in port as in flight) */
	if (Port.isOpen()) { if (RG.pressed('pause')) RG.pause(); return }
	if (RG.pressed('help')) overlay('help');
	if (game.mapOpen) { mapKeys(dt); return }
	if (RG.pressed('pause')) { RG.pause(); return }
	if (RG.pressed('map')) { openMap(); return }
	const pv = padView(dt); if (pv.tap && !(game.radial) || RG.pressed('view') && !pv.on) toggleView();
	if (RG.pressed('systems')) game.systems = !game.systems;
	if (RG.pressed('mouse')) toggleMouse();
	if (radialStep(pv)) return;   /* (the radial menu, held on ~, takes the other keys while it's open) */
	if (game.docked || game.jump && game.jump.tunnel != null) return;
	if (!pilot.conscious || game.thrown) return;   /* (0.9.90: nor while thrown out of cruise) */
	if (game.scope && scopePad(dt)) return;
	if (RG.pressed('fa')) toggleFA();
	if (RG.pressed('mode')) toggleMode();
	const px = padNav(dt); if (px.tap || RG.pressed('target') && !px.on) game.mode == 'analysis' ? reticleTarget(true) : reticleTarget();   /* (0.8.2: what's in the reticle, not the next in a list) */
	if (RG.pressed('navTarget')) nextNav();
	navPickStep(dt);
	if (RG.pressed('scope')) toggleScope(); scopeStep(dt); dsTune(dt);
	if (RG.pressed('hostile')) game.mode == 'analysis' ? nearestInterest() : nearestHostile();
	if (RG.pressed('manifest')) manifestTab();   /* (0.9.83) */
	if (RG.pressed('hatch')) toggleHatch();
	if (RG.pressed('gear')) toggleGear();
	padA(dt);
	if (RG.pressed('lights')) toggleLights();
	if (RG.pressed('nightVision')) toggleNightVision();
	if (RG.pressed('orbits')) toggleOrbits();
	if (RG.pressed('cloak')) toggleCloak();
	if (RG.pressed('dock')) requestDock();
	if (RG.pressed('breaker') || breakerPad()) breakerGo();   /* (0.9.89) */
	if (RG.pressed('cruise') && !cruX()) toggleCruise();   /* (in a contest it yields, or lets go: cruContest) */
	if (RG.pressed('jump')) requestJump();
	if (DEBUG && RG.pressed('dbgPirates')) debugPirates(3);
	if (DEBUG && RG.pressed('dbgBreak')) { const h = M.hit(fit, 1e6, Math.random()); if (h.alert) moduleAlert(h.alert) }
	if (DEBUG && RG.pressed('dbgCanopy')) { const a = M.damage(fit, 'canopy', 1e6); if (a) moduleAlert(a) }
	/* debug: pick a star in range, or route to a neighbouring power's capital (the lanes are charted first) */
	if (DEBUG && RG.pressed('dbgNear')) { const c = G.starsNear(game.star.x, game.star.y, game.star.z, ship.jump).filter(x => x.id != game.star.id && G.system(x).planets.length); if (c.length) { map.sel = c[c.length - 1]; map.info = null; game.route = null; say('Picked ' + map.sel.name + ' (' + map.sel.d.toFixed(1) + ' pc)') } }
	if (DEBUG && RG.pressed('dbgRoute')) { T.lanes(); map.ready = true; const m = F.majors().find(x => x.cluster == game.home.cluster && x.id != game.home.id && F.relation(game.home.id, x.id) > 0) || F.majors()[1]; map.sel = m.star; plot(m.star) }
}
/* the landing gear (L): down or up. Down, top speed is held to 100 m/s; it only goes down below that. (Landing
   itself comes in L1: docs/plan-rifthelm-landing-work.md) */
const GEAR = Ld.GEAR;   /* (landing.js: 100 m/s with the gear down; down by itself under 300 m, up above 500 m) */
function toggleGear() {
	if (game.cruise.on) return;
	if (game.landed) { say('Landed: the gear stays down until you lift off', '#f2a33a'); Snd.cue('refused'); return }
	if (!game.gear && len(Fl.relative(s, frameNear()).v) > GEAR.vmax + 1) { say(tr('Landing gear: down only below 100 m/s'), '#f2a33a'); Snd.cue('refused'); return }
	game.gear = !game.gear; say(tr(game.gear ? 'Landing gear down' : 'Landing gear up'), '#9fb0cc'); Snd.cue('hatch');
}
/* ---------------- landing (L1.2) ---------------- */
const gearWorks = () => M.works(fit, 'gear');
/* the gear by itself: down when you come under 300 m over ground you could land on, up again above 500 m */
function surfaceGear() {
	if (!game.settings.controls.autoGear) { game.lastAlt = null; return }
	const sf = Sc.surfaceState(scene, s, game.t, ship); if (!sf || !Ld.landable(sf.body.src).ok) { game.lastAlt = null; return }
	const was = game.lastAlt; game.lastAlt = sf.alt;
	if (was == null) return;
	if (!game.gear && was >= GEAR.auto.down && sf.alt < GEAR.auto.down) { game.gear = true; say(tr('Landing gear down') + (gearWorks() ? '' : ': it won\'t lock. A belly landing'), gearWorks() ? '#9fb0cc' : '#e5484d'); Snd.cue('hatch') }
	if (game.gear && was <= GEAR.auto.up && sf.alt > GEAR.auto.up) { game.gear = false; say(tr('Landing gear up'), '#9fb0cc'); Snd.cue('hatch') }
}
/* first contact with the ground: a landing, a hard landing (hull damage), or a crash (0.9.9: shields and hull, as any crash) */
function touch() {
	const sf = Sc.surfaceState(scene, s, game.t, ship); if (!sf || !Ld.landable(sf.body.src).ok) return false;
	const onGear = game.gear && gearWorks(), low = Ld.lowest(ship, onGear, sf.pitch);
	if (sf.alt - low.d > 0) return false;
	fallOver();   /* (L4.4) */
	const out = Ld.contact(ship, sf, onGear), what = low.part == 'gear' ? '' : low.part == 'nose' ? ' nose first' : ' on the belly';
	/* (0.9.9) a crash is no longer the end in itself: a crash on the ground costs what the hardest crash costs
	   (combat.js crash at its 350 m/s: 40% of the shields, rolling over to 15% of the hull), whatever the speed (the
	   gear's limits are a few m/s: past three times them is the worst a landing can go); the gear is wrecked, and
	   the ship comes to rest where it struck, if the hull holds. A hard landing costs at most that 15% too */
	if (out.crash) {
		const v = Math.hypot(sf.vz, sf.vh || 0), o = bumped(C.CRASH.ref, 1, 'a crash on ' + sf.world + what); Snd.cue('collide', 1);
		const g = M.get(fit, 'gear'); if (g) { const a = M.damage(fit, 'gear', g.max); if (a) moduleAlert(a) }
		if (game.pcs.dead) return true;
		say('Crash' + what + ' on ' + sf.world + ' at ' + Math.round(v) + ' m/s: ' + (o.shield > 0 ? 'shields −' + Math.round(o.shield / game.pcs.shieldMax * 100) + '%' : '') + (o.shield > 0 && o.hull > 0 ? ', ' : '') + (o.hull > 0 ? 'hull −' + Math.round(o.hull / game.pcs.hullMax * 100) + '%' : ''), '#e5484d');
	} else if (out.hard) {
		out.damage = Math.min(out.damage, C.CRASH.hull * takenK() / C.CRASH.admiral);   /* (0.9.9) */
		const hull = game.pcs.hullMax * out.damage; game.pcs.hull = Math.max(1, game.pcs.hull - hull); damage(hull * 0.5);
		const g = M.get(fit, 'gear'); if (g) { const a = M.damage(fit, 'gear', g.max * Math.min(1, out.damage * 2)); if (a) moduleAlert(a) }
		game.hitAt = game.t; Snd.cue('collide', Math.min(1, out.x / 3));
		say('Hard landing' + what + ' on ' + sf.world + ': ' + Math.abs(sf.vz).toFixed(1) + ' m/s down, hull −' + Math.round(out.damage * 100) + '%', '#f2a33a');
	} else { Snd.cue('docked'); say('Landed on ' + sf.world + ' · ' + Math.abs(sf.vz).toFixed(1) + ' m/s down · ' + sf.lat.toFixed(2) + '°, ' + sf.lon.toFixed(2) + '°', '#7fd1a8') }
	game.landed = Sc.landAt(scene, s, sf.body, game.t, low.d);
	/* a first landing on this world: recorded, and its data sells to cartographers (L1.4) */
	const L0 = X.landed(game.P, game.star, sf.body.src, game.port, game.day);
	if (L0.new) say((L0.first ? 'First landing on ' : 'Landing recorded: ') + pname(sf.body) + ' · landing data worth ' + Math.round(L0.value).toLocaleString('en-US') + ' SU to cartographers', L0.first ? '#7fd1a8' : '#6cc9e8');
	game.cruise = {on: false, v: 0, charge: 0}; game.jump = null; game.throttle = 0;
	landedStep(null);
	/* on a surface port's pad (L2.4): with that pad's clearance the clamps lock and it is docking (a hard landing
	   too); on someone else's pad, or without clearance, they stay open and the port asks you to leave */
	const on = padUnder(sf.body);
	if (on) {
		const cl = game.clearance;
		if (cl && cl.port == on.sp.q.id && cl.pad == on.pad.n) { dockGround(on.sp); return true }
		talk(on.sp.q.owner, on.sp.q.name + ': ' + (cl && cl.port == on.sp.q.id && cl.pad ? 'that is not your pad (yours is ' + cl.pad + ')' : 'you have no clearance for pad ' + on.pad.n) + '. The clamps stay open: lift off, and request clearance (N).', '#e5484d'); Snd.cue('refused');
	}
	persist();
	return true;
}
/* the pad under the ship on a world, if any: {sp, pad} (the pad's circle, in the port's own east-north metres) */
function padUnder(b) {
	const ld = Sc.localDir(scene, b, norm(sub(s.p, b.pos)), game.t);
	for (const sp of game.surfacePorts || []) {
		if (sp.body !== b) continue;
		const d = sp.dir, e0 = Math.hypot(d[0], d[1]) > 1e-6 ? [-d[1], d[0], 0] : [1, 0, 0], el = Math.hypot(...e0), e = e0.map(x => x / el), n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
		if (dot(ld, d) < Math.cos(10000 / b.radius)) continue;
		const x = dot(ld, e) * b.radius, y = dot(ld, n) * b.radius, Ly = sp.layout || (sp.layout = window.RiftSurface.layout(sp.q.kind, sp.q.seed));
		const pad = Ly.pads.find(p => Math.hypot(x - p.c[0], y - p.c[1]) <= p.r);
		if (pad) return {sp, pad};
	}
	return null;
}
/* docked on the ground: the port's screens open, as in space; the ship stays landed on its pad */
function dockGround(sp) {
	game.ap = null; fit.o2 = fit.o2Max;
	Atc.docked(atcOf(sp.q), 'me');
	game.docked = true; portSeen(); game.dockPort = sp.q; game.lastPort = game.star; game.portId = game.lastPortId = sp.q.id;
	game.P.combat = C.keep(game.pcs); dockedWorld();   /* (0.6.2) */
	dsDeliver(sp.q.id); rcDeliver(sp.q);
	/* (0.3.10) surface deliveries due here are handed over, before the missions settle */
	for (const m of Ct.deliverAt(game.P, game.star.id, sp.q.id)) say('Delivered ' + m.tons + ' t of ' + m.good + ' to ' + sp.q.name, '#7fd1a8');
	En.tick(game.P, game.star.id, 0, true); settle(); chartsNear();
	talk(sp.q.owner, sp.q.name + ': clamps locked on pad ' + game.clearance.pad + '. Welcome down.', '#7fd1a8'); Snd.cue('docked');
	persist(); openPort();
}
/* leaving a surface port: the clamps let go and the pad is freed; the ship is still on the ground, to lift off */
function undockGround() {
	const dp = game.dockPort; if (dp) Atc.release(atcOf(dp), 'me');
	game.docked = false; game.dockPort = null; game.clearance = null; game.tgt = null;
	if (!game.pcs) arm(); if (game.wingKept) game.wingKept = false; else populate();   /* (0.6.2) */
	say('Clamps released at ' + (dp ? dp.name : 'the port') + ': lift off with vertical thrust or the throttle. Fly safe.', '#7fd1a8'); Snd.cue('launch'); persist();
}
/* landed: fixed to the ground, turning with the world; vertical thrust (or the throttle past 10%) lifts off */
function landedStep(input) {
	const pin = Sc.pinLanded(scene, game.landed, game.t);
	if (!pin) { game.landed = null; return }
	if (input && (input.strafe[1] > 0.5 || game.throttle > 0.1)) { liftOff(pin); return }
	s.p = pin.p; s.q = pin.q; s.v = pin.v; s.w = [0, 0, 0];
	s.grav = Sc.gravityAt(scene, s.p); game.well = Sc.gravityWell(scene, s.p); game.gFelt = null;
}
function liftOff(pin) {
	const up = norm(sub(pin.p, pin.body.pos));
	game.landed = null; s.p = add(pin.p, mul(up, 0.5)); s.q = pin.q; s.v = add(pin.v, mul(up, 3)); s.w = [0, 0, 0];
	game.lastAlt = 0; say('Lifting off from ' + pin.body.name, '#6cc9e8'); Snd.cue('launch');
}
/* ---------------- the ground scan (L1.4) ----------------
   Landed or within 2 km of the ground, the sensors scan it (6 s): the deposits of the world's resources within 5 km
   are marked, and can be targeted (T). Again once you've moved 2.5 km on */
const GSCAN = {alt: 2000, time: 6, range: 5000, again: 2500};
/* a deposit on a world, as a target (on the ground, turning with the world) */
const depositTarget = (b, d, mine) => ({kind: 'deposit', dep: d, world: b, radius: 30, mine: mine || null, name: mine ? 'Surface mine · ' + d.res : d.res + ' deposit', get pos() { const bf = Sc.bodyFrame(b, Sc.turnOf(b, spinDay(), game.t)), w = add(add(mul(bf.x, d.dir[0]), mul(bf.y, d.dir[1])), mul(bf.z, d.dir[2])); return add(b.pos, mul(w, b.radius + Sc.heightAt(b, d.dir) + 2)) }});
/* (0.4.9) your colony's surface mines in this system, as targets */
/* (0.4.9) a deposit's card: your mine's work, or what a colony could do with it */
function depCard(Tg) {
	const m = Tg.mine || (Co.minedBy(game.P, Tg.dep.id) || {}).b, c = Co.colonyAt(game.P, game.star.id);
	if (m && m.done) { const left = Co.mineLeft(m, game.star, game.day); return {line1: 'Your surface mine', line2: left > 0 ? Co.mineRate(game.star).toLocaleString('en-US') + ' t a day to your port\'s market · ' + Math.round(left).toLocaleString('en-US') + ' t left' : 'Worked out', col: '#7fd1a8'} }
	if (m) return {line1: 'Your surface mine, being built', line2: Math.round(Co.progress(m) * 100) + '% of its goods in (colonial office)', col: '#c9a46a'};
	if (c && c.stage == 'done') return {line1: 'Marked by the ground scan', line2: 'Plan a surface mine here at your colonial office', col: '#c9a46a'};
	return {line1: 'Marked by the ground scan', line2: 'Mined by a colony on this world (colonization)', col: '#c9a46a'};
}
function minesHere() {
	const c = Co.colonyAt(game.P, game.star.id); if (!c) return [];
	return (c.builds || []).filter(x => x.dep && x.dep.dir && x.dep.dir.length == 3).map(x => { const b = scene.bodies.find(y => y.name == x.body); return b ? depositTarget(b, x.dep, x) : null }).filter(Boolean);
}
function groundScan(dt, cruising) {
	if (cruising || !game.well) { game.gscan = null; return }
	const sf = Sc.surfaceState(scene, s, game.t, ship); if (!sf || !Ld.landable(sf.body.src).ok) { game.gscan = null; return }
	if (!game.landed && sf.alt > GSCAN.alt) { game.gscan = null; return }
	if (!M.works(fit, 'sensors')) return;
	const here = Sc.localDir(scene, sf.body, sf.up, game.t), last = game.gscanAt;
	if (last && last.world == sf.world && Math.acos(Math.max(-1, Math.min(1, here[0] * last.dir[0] + here[1] * last.dir[1] + here[2] * last.dir[2]))) * sf.body.radius < GSCAN.again) return;
	const g = game.gscan = game.gscan || {t: 0};
	g.t += dt;
	if (g.t < GSCAN.time) return;
	game.gscan = null; game.gscanAt = {world: sf.world, dir: here};
	const b = sf.body, list = X.deposits(b, b.src, here, GSCAN.range);
	for (const d of list) Co.noteDeposit(game.P, game.star.id, b.name, d);   /* (0.4.9: for a colony's surface mines) */
	game.deposits = list.filter(d => !(game.mines || []).some(m => m.dep.id == d.id)).map(d => depositTarget(b, d));
	for (const m of Ct.scanned(game.P, game.star.id, b.name)) say('Ground survey done for the contract: ' + pname(b) + ' · dock anywhere to be paid', '#7fd1a8');   /* (0.3.10) */
	if (!list.length) say('Ground scan of ' + pname(b) + ': no deposits within 5 km', '#9fb0cc');
	else { const by = {}; for (const d of list) by[d.res] = (by[d.res] || 0) + 1; say('Ground scan: ' + list.length + (list.length == 1 ? ' deposit' : ' deposits') + ' within 5 km (' + Object.entries(by).map(([r, n]) => r + (n > 1 ? ' ×' + n : '')).join(', ') + '). T to target them', '#c9a46a') }
	gsScanned(b, here);   /* (L4.2) a ruin within 5 km */
	for (const g of game.crash || []) if (g.body === b && Math.acos(Math.max(-1, Math.min(1, dot(g.dir, here)))) * b.radius < Wk.CS.scan) csFind(g, 'Ground scan');   /* (L4.6) */
	/* a lone surface port on this world, found (L2.2) */
	const Su = window.RiftSurface;
	for (const q of game.ports || []) if (q.lone && q.world == b.name && Su && X.find(game.P, game.star.id, q.id, game.day)) {
		const d = Su.siteDir(q), km = Math.acos(Math.max(-1, Math.min(1, d[0] * here[0] + d[1] * here[1] + d[2] * here[2]))) * b.radius / 1000;
		say('Ground scan: ' + q.name + ' stands on this world, ' + (km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en-US')) + ' km from here (the star map shows it)', '#f2a33a');
	}
	Snd.cue('chart');
}
/* ---------------- assists (Settings › Controls; on with the Simple scheme) ---------------- */
/* spotlights by themselves: on over the night side of a world you could land on, under 5 km; off again after, unless
   you switched them yourself */
function autoLights() {
	if (!game.settings.controls.autoLights) return;
	const sf = game.well && Sc.surfaceState(scene, s, game.t, ship), sun = scene.bodies[0];
	const night = sf && Ld.landable(sf.body.src).ok && sf.alt < 5000 && dot(sf.up, norm(sub(sun.pos, s.p))) < 0.05;
	if (night && !game.lights && game.lightsAuto == null && M.works(fit, 'power')) { game.lights = true; game.lightsAuto = true; say('Spotlights on by themselves: the night side', '#9fb0cc') }
	if (!night && game.lightsAuto) { game.lights = false; say('Spotlights off by themselves', '#9fb0cc') }
	if (!night) game.lightsAuto = null;
}
/* the landing assist: with the gear down and flight assist on, under 300 m the descent is held to a safe rate (three
   quarters of this ship's touchdown limit near the ground, a tenth of the height above it) */
function landAssist() {
	if (!game.settings.controls.landAssist || !game.gear || !s.fa || game.landed) return;
	const sf = Sc.surfaceState(scene, s, game.t, ship); if (!sf || sf.alt > GEAR.auto.down || !Ld.landable(sf.body.src).ok) return;
	const lim = Ld.TOUCH[Ld.padFor(ship.size)].vz, vmax = Math.max(lim * 0.75, sf.alt * 0.1);
	if (sf.vz < -vmax) s.v = add(s.v, mul(sf.up, -vmax - sf.vz));
}
/* ---------------- modes, the radial menu, analysis ---------------- */
/* M: Combat mode (weapons, missiles, flares, hostiles) or Analysis mode (weapons safe but the mining lasers; scans,
   the pulse scanner, points of interest). Steering, thrust and navigation don't change */
function toggleMode() {
	game.mode = game.mode == 'analysis' ? 'combat' : 'analysis';
	say(game.mode == 'analysis' ? 'Analysis mode: ; mining lasers only · K scan the target · B pulse scanner · T next non-ship target · U nearest point of interest' : 'Combat mode: ; weapons · K missile · B flare · T next target · U nearest hostile', game.mode == 'analysis' ? '#6cc9e8' : '#f2a33a');
	Snd.cue(game.mode == 'analysis' ? 'faOn' : 'faOff');
}
/* (0.7.8) mouse flight with the mouse locked: the pointer held at the centre and hidden (Pointer Lock), so nothing sits
   over the crosshair, and the mouse's movement moves a virtual pointer (a small mark on the HUD) that steers as the
   real one did: off the centre, the ship turns. Whatever needs the pointer frees it, visible again: the radial menu,
   the escape menu and every other screen over the flight (the map, the starport, the settings), and touch controls on
   screen. When it's gone, the lock comes back. The browser lets a page lock the mouse only just after a click or a
   key, so if that's past, the next click in flight takes it back (and doesn't fire). Esc frees the mouse (the
   browser's own rule) and opens the escape menu. A host that refuses the lock (a frame without allow-pointer-lock)
   leaves mouse flight as it was: the pointer seen, steering from where it is */
const MOUSELOCK = {retry: 900, edge: 1};
const mouseLock = {
	/* (0.9.91) the asking is the game kit's (1.8.0, RG.holdMouse): before, one refused click (within a second of Esc) ended mouse
	   flight's hold on the mouse until the game was opened again. ok: false only for a host that has never given it */
	can: true, ours: false, tried: 0, said: false, v: null, get ok() { return this.can && !RG.mouseHold.never },
	el: () => $('hud'),
	locked() { return !!document.pointerLockElement && document.pointerLockElement === this.el() },
	pre: 0,
	wanted() { const pre = performance.now() - this.pre < 500 || (!!this.preR && game.radial === this.preR);   /* (0.9.14: the radial menu's release, just before it closes; 0.9.31: however late the frame that closes it) */
		return !!(this.ok && (game.mouseFly || pre) && s && (!game.radial || pre) && !chatOpen() && !game.mapOpen && !game.docked && $('ov') && $('ov').hidden && !touchShown() && !document.hidden && this.focused()) },
	/* (0.9.102; the owner, 2026-12-23: "Rifthelm on Chromium is now not capturing the mouse when mouse flight is toggled on") in a
	   browser the mouse is let go when the page loses the keyboard, as the browser's own capture ends. On Rudolf OS's Chromium
	   desktop the desktop holds the mouse for the game (the kit's byDesktop), and the keyboard is often off the game's frame while
	   it plays (the shell or the desktop has it, and relays the keys): letting go there ended mouse flight's hold for good, with no
	   key reaching the game to ask again. There the desktop itself ends the capture when the game's window is hidden or not the
	   active one */
	focused() { return RG.mouseHold.byDesktop || !document.hasFocus || document.hasFocus() },
	init() {
		const el = this.el(); if (!el || !el.requestPointerLock) { this.can = false; return }
		document.addEventListener('pointerlockchange', () => {
			if (this.locked()) { this.v = [0, 0]; game.ptr = {x: W / 2, y: Hh / 2, touch: false}; this.said = false; return }
			/* freed by the browser (Esc) while we still wanted it: the escape menu (0.9.31: only if it was held: Chromium can also say
			   'not locked' of a lock asked for and not yet given, which opened the menu by itself) */
			if (this.v && !this.ours && game.mouseFly && this.wanted()) RG.pause();
			this.ours = false; this.v = null; game.ptr = null;   /* (the real pointer, once it moves: not the virtual one, which could pick a radial item) */
		});
		/* (0.9.14, the owner's report on Rudolf OS's Native desktop, 2026-12-13: mouse flight chosen in the radial menu held the mouse
		   only after a click) the radial menu closes in the next frame, outside the key's release, and an engine allows the lock only
		   in a click or a key, or a moment after one (WebKit about a second; the menu is often held longer): so it is asked for in
		   the release itself, whenever the ship flies by the mouse once the menu has closed */
		document.addEventListener('keyup', e => {
			const R = game.radial; if (!R || R.touch || !s || !(RG.bindings().radial || []).includes(e.code)) return;
			const RL = radialMain(), id = R.sel >= 0 && RL[R.sel] ? RL[R.sel][0] : null;
			const fly = id == 'mouse' ? !game.mouseFly : game.mouseFly;
			if (fly && this.ok && !this.locked()) { this.pre = performance.now(); this.preR = R; this.request() }
		});
		setInterval(() => this.sync(), 100);
	},
	request() { this.tried = performance.now(); RG.holdMouse(this.el(), true) },
	/* each tenth of a second: free it when something needs the pointer, take it back when nothing does */
	sync() {
		const want = this.wanted(), have = this.locked();
		if (!want && have) this.ours = true;
		RG.holdMouse(this.el(), want);
		if (want && !have && RG.mouseHold.waiting && performance.now() - this.tried > MOUSELOCK.retry && !this.said) { this.said = true; say('Click to fly with the mouse again' + (RG.mouseHold.why ? ' (the desktop: ' + RG.mouseHold.why + ')' : ''), '#9fb0cc') }
	},
	/* a click in flight that takes the lock back: not a shot */
	reclaim(e) { if (!this.wanted() || this.locked() || e.button !== 0) return false; this.request(); return true },
	/* the mouse moved, locked: the virtual pointer, kept on the screen */
	move(e) {
		if (!this.locked() || !this.v) return false;
		const a = view.toGame(0, 0), b = view.toGame(1000, 1000), kx = (b.x - a.x) / 1000, ky = (b.y - a.y) / 1000;
		/* (a jump of a third of the screen in one event is the browser's, not the hand's: some give one just after locking) */
		if (Math.abs(e.movementX || 0) * kx > W / 3 || Math.abs(e.movementY || 0) * ky > Hh / 3) return true;
		this.v[0] = Math.max(-W / 2, Math.min(W / 2, this.v[0] + (e.movementX || 0) * kx)); this.v[1] = Math.max(-Hh / 2, Math.min(Hh / 2, this.v[1] + (e.movementY || 0) * ky));
		game.ptr = {x: W / 2 + this.v[0], y: Hh / 2 + this.v[1], touch: false};
		return true;
	}
};
/* big ships are commanded (the big ships' plan, Parts 6 and 7): once for each pilot, every L, XL and Capital ship they own, the
   one in hand and those in the hangar, has its gimballed guns made plain (they train by themselves now) with the price between
   paid back, and its tractor and Autopilot Computer taken out at their full price (outfit.js bigRefit), in the home currency */
function refundBig() {
	const P = game.P; if (!BIGFLAG || P.bigRefit) return; P.bigRefit = 1;
	const f = F.byId(P.origin), code = f && f.currency ? f.currency.code : 'SU', names = []; let total = 0;
	for (const x of [P.ship, ...(P.hangar || []).map(h => h.ship)]) { if (!x || !x.fit || !x.model) continue; let hull = null; try { hull = S.hull(x.model) } catch (e) {} if (!hull) continue;
		const r = O.bigRefit(hull, x.fit); if (!r.what.length) continue; x.fit = r.fit; total += r.refund * E.rate(code, game.day || 200); for (const w of r.what) names.push(w.name) }
	if (!names.length) return; total = Math.round(total); P.wallet[code] = (P.wallet[code] || 0) + total; game.bigRefund = {total, code, names};
	say(tr('Your big ships are commanded now, not flown by hand. Taken out and paid back') + ': ' + [...new Set(names)].join(', ') + '. ' + tr('Refunded') + ' ' + total.toLocaleString('en-US') + ' ' + code, '#f2d36a');
}
/* (0.7.9) modules a hull's new hardpoints had no room for (save.js shipFit): their full price, in the home currency */
function refundLeft() {
	const P = game.P, ships = [P.ship, ...(P.hangar || []).map(h => h.ship)].filter(x => x && x.fit && Array.isArray(x.fit.left));
	if (!ships.length) return;
	const f = F.byId(P.origin), code = f && f.currency ? f.currency.code : 'SU'; let total = 0, names = [];
	for (const x of ships) { for (const m of x.fit.left) { total += O.price(m) * E.rate(code, game.day || 200); names.push(O.CAT[m.id] ? O.CAT[m.id].name : m.id) } delete x.fit.left }
	total = Math.round(total); P.wallet[code] = (P.wallet[code] || 0) + total;
	say('Refitted for the new turret hardpoints. No room left for: ' + names.join(', ') + '. Refunded ' + total.toLocaleString('en-US') + ' ' + code, '#f2d36a');
}
/* (0.7.9) turrets' mode, from the radial menu: Manual (at your target, with the trigger), Auto (each at the nearest
   hostile it can bear on, by itself; in Analysis mode the turreted mining lasers at the nearest asteroid) or Forward
   (along the nose, with the trigger, as fixed guns) */
const TURRET_SHORT = {manual: 'Manual', auto: 'Auto', forward: 'Forward'};
const TURRET_WORD = {manual: 'Manual: at your target, with the trigger', auto: 'Auto: each at the nearest hostile in its arc, by itself (in Analysis mode, mining turrets at the nearest asteroid)', forward: 'Forward: along the nose, with the trigger'};
function cycleTurrets() { const L = C.TURRET.modes, m = game.P.turretMode || 'manual'; game.P.turretMode = L[(L.indexOf(m) + 1) % L.length]; say('Turrets ' + TURRET_WORD[game.P.turretMode], '#6cc9e8'); Snd.cue('tick') }
function toggleMouse() { game.mouseFly = !game.mouseFly; if (game.mouseFly && !mouseLock.locked() && performance.now() - mouseLock.tried > 500) mouseLock.request();   /* (0.9.31: not again while the radial menu's release has just asked) */
	say('Mouse flight ' + (game.mouseFly ? 'on: ' + (mouseLock.ok ? 'the mouse is held and hidden; move it' : 'point') + ' away from the centre to steer (left and right ' + (game.settings.controls.mouseRoll ? 'roll' : 'yaw') + ', up and down pitch)' : 'off')) }
/* the radial menu: hold ~, point at a function (or step round with ← → or A D), let go. Steering waits meanwhile */
/* the view: the cockpit, or third person (V, or the radial menu), a ship's length and a bit behind and a little above */
const VIEW = {back: 2.2, up: 0.55};
/* (0.5.9) the Precursor cloaking device (cloak.js): a cloaking field around the ship */
function toggleCloak() {
	if (!Cl.owned(game.P)) { say('No cloaking device', '#f2a33a'); Snd.cue('refused'); return }
	if (game.docked || game.landed) { say('The cloaking field can\'t be raised here', '#f2a33a'); Snd.cue('refused'); return }
	const r = Cl.toggle(game.cloak, game.pcs, game.P.ship.fit, game.t);
	if (!r.ok) { say(r.why, '#f2a33a'); Snd.cue('refused'); return }
	say(r.on ? 'Cloaking field up: hidden from other ships. It builds heat; firing or a hit shows you for 3 s' : 'Cloaking field down', r.on ? '#b9a4ff' : '#9fb0cc'); Snd.cue('tick');
}
function cloakDown(why) { if (game.cloak && game.cloak.on) { game.cloak.on = false; if (why) say(why, '#f2a33a') } }
/* hidden from other ships now (raised, and not shown by firing or a hit) */
const cloaked = () => !game.duel && Cl.hidden(game.cloak, game.t);
function toggleView() { if (bigOn()) { helmView(); return } game.chase = !game.chase; say(game.chase ? 'Third-person view' : 'Cockpit view', '#9fb0cc') }
const RADIAL = [['drones', 'Drones: what they take', () => droneFilterOpen()], ['gear', 'Landing gear', () => toggleGear()], ['hatch', 'Cargo hatch', () => toggleHatch()], ['lights', 'Spotlights', () => toggleLights()], ['nightVision', 'Night vision', () => toggleNightVision()],
	['systems', 'Internal systems', () => { game.systems = !game.systems }], ['flare', 'Flare', () => { if (game.mode == 'analysis') { pulse(); return } /* (as the key does: a controller has no other way to the pulse) */ const pc = game.pcs; if (pc.load.flares > 0) { const k = C.flare(pc, game.shots); say('Flare' + (k ? ': ' + k + ' decoyed' : '') + ' · ' + pc.load.flares + ' left'); Snd.cue('flare') } else say('No flares left', '#f2a33a') }],
	['cloak', 'Cloaking device', () => toggleCloak()], ['mouse', 'Mouse flight', () => toggleMouse()], ['turrets', 'Turrets', () => cycleTurrets()], ['fa', 'Flight assist', () => toggleFA()], ['autopilot', 'Autopilot', () => toggleAutopilot()], ['wake', 'Follow the low wake', () => wakeFollow()], ['highwake', 'Read the high wake', () => wakeFollow(true)], ['breaker', 'Cruisebreaker', () => bigOn() ? helmBreak() : breakerGo()], ['breakerSafety', 'Breaker safety', () => toggleSafety()], ['reboot', 'Reboot', () => reboot()], ['view', 'Third person', () => toggleView()],
	['manifest', 'Manifest: cargo or passengers', () => manifestTab()], ['scope', 'Telescope', () => toggleScope()], ['fuel', 'Fuel to the tanks', () => tankFromHold()], ['refine', 'Refinery fuel mode', () => toggleRefineFuel()]];   /* (0.9.1) */
function radialStep(pv) {
	const RL = radialRing();   /* (0.5.9) */
	const R0 = game.radial;
	if (R0 && R0.touch) return true;   /* (0.5.3: opened by touch, it stays open until an item or the outside is tapped) */
	if (RG.down('radial') || pv && pv.held) {
		if (!R0) { game.radial = {sel: -1, at: game.t, pad: RG.lastInput == 'pad'}; Snd.cue('tick') }
		const g = game.radial;
		/* pointing: the item in the pointer's direction from the centre */
		if (game.ptr && !game.ptr.touch) { const dx = game.ptr.x - W / 2, dy = game.ptr.y - Hh / 2; if (Math.hypot(dx, dy) > 40) g.sel = Math.round((Math.atan2(dx, -dy) / (2 * Math.PI)) * RL.length + RL.length) % RL.length }
		/* or a controller's left stick, well over; it may come back to the middle before the button is let go */
		{ const p = readPad(); if (p && Math.hypot(p.stick[0], p.stick[1]) > 0.5) g.sel = Math.round((Math.atan2(p.stick[0], -p.stick[1]) / (2 * Math.PI)) * RL.length + RL.length) % RL.length }
		/* or stepping round with ← → (or A D): the keyboard alone */
		if (RG.pressed('rollLeft') || RG.pressed('yawLeft')) g.sel = (Math.max(0, g.sel) - 1 + RL.length) % RL.length;
		if (RG.pressed('rollRight') || RG.pressed('yawRight')) g.sel = (g.sel + 1) % RL.length;
		return true;
	}
	if (R0) { game.radial = null; if (R0.sel >= 0 && !R0.done) RL[R0.sel][2](); return false }
	return false;
}
/* Analysis K: scan the target now. Ships with a warrant or manifest scanner (within 3 km); asteroids with a prospector
   (within its range); a world's survey goes on by itself near it */
function scanNow() {
	const Tg = curTarget();
	if (!Tg) { say('No target to scan (T)', '#f2a33a'); Snd.cue('refused'); return }
	if (!M.works(fit, 'sensors')) { say('Sensors down: no scans', '#e5484d'); Snd.cue('refused'); return }
	if (Tg.kind == 'ship') {
		if (!ship.utility.warrant && !ship.utility.manifest) { say('No warrant or manifest scanner fitted', '#f2a33a'); Snd.cue('refused'); return }
		const d = len(sub(Tg.s.p, s.p)); if (d > 3000) { say('Scan: within 3 km (' + H.fmtDist(d) + ' now)', '#f2a33a'); Snd.cue('refused'); return }
		scanned(Tg); say('Scanned ' + Tg.name + (Tg.wanted ? ': WANTED, ' + Tg.wanted.amount.toLocaleString('en') + ' ' + Tg.wanted.code : ': clean'), '#6cc9e8'); Snd.cue('chart'); return;
	}
	if (Tg.kind == 'asteroid') {
		if (!ship.utility.prospector) { say('No resource scanner fitted: it reads an asteroid\'s minerals (a prospecting array only shows hotspots)', '#f2a33a'); Snd.cue('refused'); return }
		const d = len(sub(Tg.pos, s.p)); if (d > Mi.MINE.scanRange) { say('Prospect: within ' + H.fmtDist(Mi.MINE.scanRange), '#f2a33a'); Snd.cue('refused'); return }
		Tg.prospected = true; say('Prospected ' + Tg.name + ': ' + comp(Tg), '#c9a46a'); Snd.cue('chart'); return;
	}
	if (Tg.kind == 'structure') { gsScanNow(Tg); return }   /* (L4.2) */
	if (Tg.kind == 'planet') { say(X.surveyed(game.P, game.star.id, Tg.name) ? Tg.name + ': already surveyed' : 'A survey runs by itself within ' + H.fmtDist(Tg.radius * X.EXPLORE.surveyRadii) + ' of ' + Tg.name + ' (with a cartographic sensor)', '#6cc9e8'); return }
	say('Nothing to scan on ' + (Tg.name || 'that'), '#9fb0cc');
}
/* Analysis B: the pulse scanner. The scanner reaches 25 km for 10 s, and says what's out there (every 15 s at most) */
const PULSE = {range: 25000, time: 10, every: 15};
function pulse() {
	if (!M.works(fit, 'sensors')) { say('Sensors down: no pulse', '#e5484d'); Snd.cue('refused'); return }
	if (game.t < (game.pulseAt || -1e9) + PULSE.every) { say('Pulse scanner recharging: ' + Math.ceil(game.pulseAt + PULSE.every - game.t) + ' s', '#9fb0cc'); return }
	game.pulseAt = game.t; game.pulseUntil = game.t + PULSE.time;
	const within = x => len(sub(x, s.p)) < PULSE.range, ships = game.npcs.filter(n => !n.cs.dead && within(n.s.p)), hostile = ships.filter(isHostile).length;
	const cans = game.cans.filter(c => within(c.p)).length, rocks = game.rocks.filter(r => within(r.pos)).length, hulls = (game.wrecks || []).filter(w => within(w.pos)).length;
	say('Pulse: ' + ships.length + (ships.length == 1 ? ' ship' : ' ships') + (hostile ? ' (' + hostile + ' hostile)' : '') + ', ' + cans + (cans == 1 ? ' canister' : ' canisters') + (hulls ? ', ' + hulls + (hulls == 1 ? ' wreck' : ' wrecks') : '') + (rocks ? ', ' + rocks + ' asteroids' : '') + ' within 25 km', '#6cc9e8'); Snd.cue('chart'); if (game.pro && proAtYard()) proTell('pulsed');
	crashPulse();   /* (L4.6) metal on the ground */
}
/* Analysis U: the nearest point of interest (not a ship): the port, a canister, an asteroid, a mining site, the beacon,
   a world */
function nearestInterest() {
	const L = targets().filter(x => x.kind != 'ship').map(x => ({x, d: len(sub(posOf(x), s.p)) - (isPort(x) ? 0 : radiusOf(x) || 0)})).sort((a, b) => a.d - b.d);
	if (!L.length) { say('Nothing of interest nearby'); Snd.cue('tick'); return }
	setTarget(L[0].x); say('Target: ' + tname(L[0].x) + ' · ' + H.fmtDist(Math.max(0, L[0].d)), '#6cc9e8'); Snd.cue('tick');
}
/* ---------------- lights ---------------- */
/* forward spotlights: a cone of light ahead of the ship (the night side of a world is otherwise dark); they need power */
const SPOT = {strength: 0.85, angle: 20, range: 300};
function toggleLights() {
	if (!game.lights && !M.works(fit, 'power')) { say('Spotlights: no power', '#e5484d'); Snd.cue('refused'); return }
	game.lights = !game.lights; game.lightsAuto = false; say('Spotlights ' + (game.lights ? 'on' : 'off'), '#9fb0cc'); Snd.cue('hatch');
}
/* night vision, a separate function: the view through the sensors, amplified and shown green; it needs working sensors */
/* (the owner, 2026-12-29: "Orbital lines for planets, stars, moons, and starports should be visible outside of telescope view when
   charted/discovered. This visibility should be able to be toggled by a keybind. Undiscovered/uncharted celestial bodies still hide
   their orbital lines.") The paths of what is known here, drawn thin on the sky in cruise (in flight too at first; in cruise only since 2026-12-31, below): a world or a moon that is
   found (the sweep, a chart bought) or observed (the telescope); the companion star and the starport once the system is charted or
   anything in it is found.
   Shown or hidden by a key (F2 at first) and by Settings' "Orbital lines"; the telescope keeps its own, as it was. A moon's or a
   port's is left out while it would be smaller than a few pixels, and the work is bounded: ORBITS. */
const ORBITS = {px: 26, most: 420, small: 5, n: 40};
function toggleOrbits() { const h = game.settings.hud; h.orbits = !h.orbits; say(tr(h.orbits ? 'Orbital lines shown' : 'Orbital lines hidden'), '#9fb0cc'); Snd.cue(h.orbits ? 'faOn' : 'faOff'); persist() }
const orbitKnown = b => !!game.P && (X.hasSeen(game.P, game.star.id, b.name) || X.observed(game.P, game.star.id, b.name));
function orbitsNow(cam) {
	if (!game.settings.hud.orbits || !scene || !game.P || game.docked || game.scope || game.landed) return null;
	if (!(game.cruise && game.cruise.on)) return null;   /* (the owner, 2026-12-31: "Orbital lines are invisible when flying in normal space, but are visible in cruise.") */
	const B = R.basis(cam.q), k = Hh / 2 / Math.tan(fovNow() / 2 * Math.PI / 180), out = [], charted = X.isCharted(game.P, game.star.id) || X.seenOf(game.P, game.star.id) != null;   /* (the system is charted, or something in it is found) */
	const put = (ob, kind) => { if (!ob) return; if (kind != 'world' && kind != 'star' && ob.a / (len(sub(ob.c, cam.p)) || 1) * k < ORBITS.small) return;
		const lines = Tl.orbitLines(ob, cam.p, B, k, W, Hh, ORBITS); if (lines.length) out.push({lines, kind}) };
	for (const b of scene.bodies) { if (b.kind == 'planet') { if (orbitKnown(b)) put(Tl.orbitOf(b, scene.bodies), b.parent ? 'moon' : 'world') } else if (b.companion && charted) put(Tl.starOrbit(b), 'star') }
	if (st && charted) put(Tl.portOrbit(st, scene.bodies), 'port');
	return out.length ? out : null;
}
/* ===== a big ship is commanded (docs/plan-rifthelm-big-ships.md, Part 4; helm.js flies it) =====
   The owner, 2026-12-29: "Camera mode for L/XL ships will be exclusively third-person, able to toggle between Chase & Free-Look";
   "Left and right click, MMB, click-dragging, etc. will be used to navigate/fly/operate L/XL ships"; and, asked how one is moved:
   clicking in space, orders on a target, and a speed bar.
   UNTIL PART 7 IS IN, this is only on with `?big` in the address: the plan turns it on for everyone with going places by order
   (docking, cruise, jumps), so that no update leaves a big ship half flown by hand.
   - The view: the camera stands off the ship, HELMV.dist ship lengths out. Chase: its place is kept against the ship's own axes,
     so it turns with the ship. Free-look: against the sky. A drag turns it, the wheel moves it in and out, the view key or the
     middle button changes the two.
   - The pointer: a click selects what is under it (a ship: your target; a world, a port: your navigation target), a second click
     soon after approaches it; on empty space the second click flies that way. The right button opens the orders.
   - The speed bar: the throttle, as a bar to click and drag; the order in hand is written over it.
   game.helm: {order, sel (what is selected), cam: {free, az, el, dist}, drag, menu}. */
/* (big ships are commanded, for everyone: the owner, 2026-12-30, "No, orders only", and the switch "After Part 9". No setting
   brings hand flight back. A check that is about something else and happens to use a big hull may ask for the old way with
   big=0 beside debug: it is not a way to play) */
const BIGFLAG = !(DEBUG && Q.get('big') === '0'); O.BIGSW.on = BIGFLAG;
/* the first time in a ship that is commanded: a short lesson, shown as the game's other first-time hints are */
const BIGHINT = ['Commanding a big ship', 'This ship is commanded, not flown. Click a thing to select it; click it again to approach, or click empty space twice to fly that way. The right button gives the orders. Drag to look around, and set your speed on the bar.'];
const HELMV = {heat: 0.78, long: 0.45, dead: 0.18, padPx: 620, padTurn: 1.6, cruiseMin: 30000, hand: 1, breakWait: 25, dist: 3.2, near: 1.4, far: 40, el: 0.32, twice: 0.4, slop: 6, pick: 16, turn: 0.006, speed: 0.6};
const bigOn = () => BIGFLAG && !!ship && !!s && Hm.flies(baseShip || ship);
const helmLive = () => bigOn() && !game.docked && !game.mapOpen && !game.scope && !game.landed && !outOfIt();
function helmState() { if (game.helm && game.helm.go && (game.docked || game.landed)) game.helm.go = null; return game.helm || (game.helm = {order: null, sel: null, cam: {free: false, az: 0, el: HELMV.el, dist: HELMV.dist}, drag: null, menu: null, last: null, locks: Hm.locks(), on: new Set(), list: true, tab: 'all'}) }
/* the ship changed hands between the two ways of flying: the keys of the one in hand, the view, the pointer let go */
function helmSwitch() {
	const on = bigOn(); if (on === game.bigWas) return; game.bigWas = on; RG.bind(St.effective(KEYS, game.settings, on));
	if (on) { const Hs = helmState(); Hs.wasChase = game.chase; game.chase = true; Hs.order = {k: 'way', dir: Fl.forward(s)}; Hs.sel = null; game.mouseFly = false; try { if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock() } catch (e) {} }
	else if (game.helm) { game.chase = !!game.helm.wasChase; helmMenuClose(); helmListGone(); game.helm = null }
}
function helmView() { const C = helmState().cam; C.free = !C.free; if (!C.free) { C.az = 0; C.el = HELMV.el } else { const B = R.basis(s.q), d = helmDir(B, false, C); C.az = Math.atan2(d[1], d[0]); C.el = Math.asin(Math.max(-1, Math.min(1, d[2]))) } say(tr(C.free ? 'Free-look view' : 'Chase view'), '#9fb0cc') }
/* the way from the ship to the camera: in Chase from behind it, turned by az about its up and raised by el; in Free-look az about the sky's up from +x */
function helmDir(B, free, C) { const ce = Math.cos(C.el), se = Math.sin(C.el); return free ? [ce * Math.cos(C.az), ce * Math.sin(C.az), se] : norm(add(add(mul(B.f, -ce * Math.cos(C.az)), mul(B.r, ce * Math.sin(C.az))), mul(B.u, se))) }
function helmCam(B) {
	const C = helmState().cam, d = helmDir(B, C.free, C), fw = mul(d, -1), up0 = C.free ? [0, 0, 1] : B.u, u1 = Math.abs(dot(fw, up0)) > 0.985 ? (C.free ? [1, 0, 0] : B.f) : up0;
	const up = norm(sub(u1, mul(fw, dot(u1, fw))));   /* (the up that is square to the way it looks: the ship in the middle of the view) */
	return {p: add(s.p, mul(d, ship.length * C.dist)), q: Sc.lookRotation(fw, up)};
}
function helmZoom(dy) { const C = helmState().cam; C.dist = Math.max(HELMV.near, Math.min(HELMV.far, C.dist * Math.exp(dy * 0.0012))) }
/* what the pointer is on: the smallest thing whose disc (or HELMV.pick pixels about it) holds the point */
/* (in Analysis mode the rocks near by are things too: a mining laser's slot works on the one selected) */
const helmThings = () => [...ossList(), ...game.npcs.filter(n => !n.cs.dead && !n.gone && n.s), ...navList(), ...(game.mode == 'analysis' ? (game.rocks || []).filter(r => !r.gone && len(sub(r.pos, s.p)) < 8000) : [])];
const thingPos = x => x.s ? x.s.p : posOf(x), thingR = x => x.s ? x.s.radius : x.radius || 0;
function helmPick(p) {
	const cam = game.cam; if (!cam) return null; let best = null;
	for (const x of helmThings()) { const at = thingPos(x); if (!at) continue; const P = project(cam, at); if (!(P.z > 1)) continue; const r = Math.max(HELMV.pick, thingR(x) * P.k / P.z), d = Math.hypot(P.x - p.x, P.y - p.y); if (d <= r && (!best || thingR(x) < thingR(best.x))) best = {x, d} }
	return best && best.x;
}
/* the direction in space the pointer points along */
function helmRay(p) { const cam = game.cam, B = R.basis(cam.q), k = Hh / 2 / Math.tan(fovNow() / 2 * Math.PI / 180); return norm(add(add(B.f, mul(B.r, (p.x - W / 2) / k)), mul(B.u, -(p.y - Hh / 2) / k))) }
function helmSelect(x) { const Hs = helmState(); Hs.sel = x || null; if (x) { if (x.s) { if (!Hm.lockActive(Hs.locks, x.id) && Hs.locks.active == null) game.tgt = x } else setTarget(x); Snd.cue('tick') } }
/* ---- targets (Part 5): several locked at once, one of them active; the weapons' target is the active one ---- */
const helmShip = id => game.npcs.find(n => n.id === id && !n.cs.dead && !n.gone) || null;
const helmActive = () => { const Hs = game.helm; return Hs && Hs.locks.active != null ? helmShip(Hs.locks.active) : null };
function helmLock(x) {
	const Hs = helmState(); x = x || Hs.sel; if (!x || !x.s || !x.cs) { say(tr('Only a ship can be locked: select one'), '#f2a33a'); Snd.cue('refused'); return false }
	const d = len(sub(x.s.p, s.p)), r = Hm.lockAsk(Hs.locks, x.id, game.t, Hm.lockMost(baseShip || ship), Hm.lockTime(ship.length, x.ship ? x.ship.length : 2 * x.s.radius, d), d);
	if (r == 'locking') { Snd.cue('tick'); return true }
	say(tr(r == 'full' ? 'No more targets can be locked: unlock one first' : r == 'far' ? 'Too far to lock' : 'Already locked'), '#f2a33a'); if (r != 'has') Snd.cue('refused'); return false;
}
function helmUnlock(x) { const Hs = helmState(), id = x ? x.id : Hs.locks.active; if (id == null || !Hm.lockDrop(Hs.locks, id)) return false; Snd.cue('tick'); return true }
function helmLocksStep() {
	const Hs = helmState(), L = Hs.locks;
	for (const e of Hm.lockStep(L, game.t, id => !helmShip(id), id => { const n = helmShip(id); return n ? len(sub(n.s.p, s.p)) : Infinity })) { const n = helmShip(e.id); if (e.what == 'locked' && n) { say(tr('Locked') + ': ' + tr(tname(n)), '#7fd1a8'); Snd.cue('lock') } else if (e.what == 'lost') { say(tr('Lock lost'), '#9fb0cc') } }
	const a = helmActive(); if (a) game.tgt = a; else if (game.tgt && game.tgt.kind == 'ship' && Hs.sel !== game.tgt) game.tgt = Hs.sel && Hs.sel.s ? Hs.sel : null;
}
/* ---------------- collector drones (drones.js; the big ships' plan, Part 6, item 5) ----------------
   game.drones: the bay of the ship in hand (made when a big ship with the module is commanded; its drones are all aboard
   after a load). The filter is the pilot's (game.P.droneFilter); the hatch order is the helm's (game.helm.latch, a ship's id). */
function droneBay() {
	const g = bigOn() && ship.collector ? ship.collector : null; if (!g) { game.drones = null; return null }
	if (!game.drones || game.drones.grade != g || game.drones.of !== ship) { game.drones = Dr.create(g); game.drones.of = ship }
	return game.drones;
}
const droneFilter = () => Dr.filter(game.P.droneFilter);
const droneIllegal = g => !!(Sa && Sa.illegal && Sa.illegal(g));
const droneRoom = () => Tr.held(game.P) < ship.cargo || ship.refinery > 0;
const droneHatch = () => { const B = R.basis(s.q); return Ca.hatchAt(s, mul(B.u, -1), mul(B.f, -1)) };
const droneWord = n => n + (n == 1 ? ' drone' : ' drones');
function dronesToggle() {
	const B = droneBay(); if (!B) return false; if (!M.works(fit, 'power')) { say(tr('No power for the drone bay'), '#f2a33a'); Snd.cue('refused'); return false }
	if (game.cruise.on) { say(tr('Drones cannot go out in cruise'), '#f2a33a'); Snd.cue('refused'); return false }
	B.auto = false; const on = Dr.deploy(B), n = Dr.count(B); Snd.cue(on ? 'faOn' : 'faOff');
	say(on ? tr('Collector drones out') + ' · ' + droneWord(n.aboard) + ' ' + tr('aboard') + (n.lost ? ' · ' + n.lost + ' ' + tr('being rebuilt') : '') : tr('Collector drones recalled') + (n.out ? ' · ' + droneWord(n.out) + ' ' + tr('coming home') : ''), '#9fb0cc'); return true;
}
function droneLatch(x) {
	const Hs = helmState(), B = droneBay(); if (!B) return false;
	if (!x) { Hs.latch = null; say(tr('Drones called off the hatch'), '#9fb0cc'); return true }
	if (inZone(s.p)) { say(tr('No-fire zone: weapons are locked here'), '#f2a33a'); Snd.cue('refused'); return false }
	if (x.cs.shieldMax > 0 && x.cs.shield / x.cs.shieldMax > Dr.DRONE.shields) { say(tr('Its shields are up: bring them under a half first'), '#f2a33a'); Snd.cue('refused'); return false }
	if (len(sub(x.s.p, s.p)) > Dr.reach(B.grade)) { say(tr('Out of reach of the drones') + ' (' + H.fmtDist(Dr.reach(B.grade)) + ')', '#f2a33a'); Snd.cue('refused'); return false }
	Hs.latch = x.id; B.want = true; B.auto = false; say(tr('Drones away to the cargo hatch of {ship}', {ship: tname(x)}), '#f2a33a'); Snd.cue('faOn'); return true;
}
function dronesCruise() { const B = game.drones; if (!B) return 0; const n = Dr.cruise(B, []); B.want = false; if (game.helm) game.helm.latch = null; if (n) { say(droneWord(n) + ' ' + tr('left behind and lost: the bay rebuilds them, 3 minutes each'), '#e5484d'); Snd.cue('refused') } return n }
function dronesStep(dt, cruising) {
	const B = droneBay(); if (!B) return; const Hs = helmState();
	if (game.docked || game.landed) { for (const d of B.list) if (d.st != 'lost') { if (d.hold) d.hold.byDrone = false; d.hold = null; d.job = null; d.p = null; d.st = 'aboard' } B.want = false; Hs.latch = null; return }
	if (cruising) return;
	const F = droneFilter(), at = droneHatch(), room = droneRoom(), n0 = Dr.count(B);
	/* about to cruise with drones out: said once */
	if (game.cruise.charge > 0 && n0.out) { if (!B.warned) { B.warned = true; say(droneWord(n0.out) + ' ' + tr('out: they are lost if the ship enters cruise'), '#f2a33a'); Snd.cue('refused') } } else B.warned = false;
	/* by themselves (Settings): out when something on the list is in reach and there is room, in when there is nothing */
	if (game.settings.drones.auto && !Hs.latch && M.works(fit, 'power')) {
		const any = room && game.cans.some(c => !c.byDrone && !(c.skip > game.t) && Dr.wants(F, c, droneIllegal) && len(sub(c.p, at)) <= Dr.reach(B.grade));
		if (!B.want && any && n0.aboard) { B.want = true; B.auto = true } else if (B.want && B.auto && !any && !n0.out) { B.want = false; B.auto = false }
	}
	let L = null;
	if (Hs.latch != null) { const n = helmShip(Hs.latch); if (!n || n.cs.dead) Hs.latch = null; else { const Bn = R.basis(n.s.q); L = {id: n.id, p: Ca.hatchAt(n.s, mul(Bn.u, -1), mul(Bn.f, -1)), v: n.s.v, r: n.s.radius, shield: n.cs.shieldMax > 0 ? n.cs.shield / n.cs.shieldMax : 0, armed: !n.cs.hot && M.works(n.cs.fit, 'weapons') && n.cs.load.guns.length > 0, n} } }
	if (!M.works(fit, 'power')) B.want = false;
	for (const e of Dr.step(B, {p: s.p, v: s.v, hatch: at}, game.cans, dt, {filter: F, illegal: droneIllegal, room, now: game.t, latch: L})) {
		if (e.type == 'deliver') e.can.handed = true;
		else if (e.type == 'lost') { say(tr('A collector drone was shot down'), '#e5484d') }
		else if (e.type == 'rebuilt') say(tr('A collector drone is rebuilt') + ' · ' + Dr.count(B).lost + ' ' + tr('to go'), '#9fb0cc');
		else if (e.type == 'shields') { say(tr('Its shields are back up: the drones let go'), '#f2a33a'); Hs.latch = null }
		else if (e.type == 'launch' && e.id != null && L) { if (!L.n.duel && !En.hostile(game.P, L.n)) provoke(L.n) }   /* (it is an attack: the ship and the law take it as one) */
		else if (e.type == 'fast' && L) { if (!B.fastSaid || game.t - B.fastSaid > 6) { B.fastSaid = game.t; say(tr('Drones fastened on the hatch of {ship}', {ship: tname(L.n)}), '#f2a33a') } }
		else if (e.type == 'spill' && L) droneSpill(L.n);
	}
}
/* a hatch forced by a fastened drone: a share of the ship's cargo spills behind it, as a hatch broken by fire spills it */
function droneSpill(n) {
	n.cargo = n.cargo || Ca.wreck(n.role, n.ship); if (!n.cargo.length) { if (game.helm) game.helm.latch = null; say(tr('The hold of {ship} is empty: the drones come home', {ship: tname(n)}), '#9fb0cc'); return 0 }
	const k = Math.max(1, Math.round(n.cargo.length * 0.15)), Bn = R.basis(n.s.q), at = Ca.hatchAt(n.s, mul(Bn.u, -1), mul(Bn.f, -1)); let m = 0;
	for (let i = 0; i < k && n.cargo.length; i++) { const good = n.cargo.pop(), c = Ca.make(good, add(at, mul(Bn.f, -(n.s.radius * 0.4 + 4 * i))), add(n.s.v, mul(Bn.f, -Ca.CAN.spill)), game.t); game.cans.push(c); m++ }
	if (!game.spillSaid || game.t - game.spillSaid > 5) { game.spillSaid = game.t; say(tr('The hatch of {ship} fails: cargo spilling', {ship: tname(n)}), '#7fd1a8'); Snd.cue('scoop') }
	return m;
}
/* the filter window: every good by name with a tick, escape pods and salvage as lines of their own, all and none, and
   "Leave what is illegal here". Kept with the pilot */
function droneFilterClose() { const m = document.getElementById('droneFilter'); if (m) m.remove(); hud.focus() }
function droneFilterOpen() {
	if (!droneBay()) return false; const old = document.getElementById('droneFilter'); if (old) old.remove();
	const m = document.createElement('div'); m.id = 'droneFilter'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', tr('Collector drones: what they take'));
	const goods = Object.keys(E.GOODS).sort(), keys = [...goods, ...Dr.SPECIAL], save = F => { game.P.droneFilter = F; draw() };
	const draw = () => { const F = droneFilter(); m.textContent = '';
		const h = document.createElement('h2'); h.textContent = tr('Collector drones: what they take'); m.appendChild(h);
		const top = document.createElement('div'); top.className = 'df-row'; const btn = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; top.appendChild(b); return b };
		btn(tr('All'), () => save(Dr.all(F, keys, true))).id = 'dfAll'; btn(tr('None'), () => save(Dr.all(F, keys, false))).id = 'dfNone'; m.appendChild(top);
		const list = document.createElement('div'); list.className = 'df-list';
		const line = (key, label, bad) => { const l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.checked = !F.no.includes(key); c.dataset.key = key; c.onchange = () => save(Dr.tick(droneFilter(), key, c.checked)); const sp = document.createElement('span'); sp.textContent = label + (bad ? ' · ' + tr('illegal') : ''); if (bad) sp.className = 'df-bad'; l.appendChild(c); l.appendChild(sp); list.appendChild(l) };
		line('pod', tr('Escape pods')); line('salvage', tr('Salvage')); for (const g of goods) line(g, tr(g), droneIllegal(g)); m.appendChild(list);
		const bot = document.createElement('div'); bot.className = 'df-row'; const l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.id = 'dfLegal'; c.checked = F.legal; c.onchange = () => save({no: droneFilter().no, legal: c.checked}); const sp = document.createElement('span'); sp.textContent = tr('Leave what is illegal here'); l.appendChild(c); l.appendChild(sp); bot.appendChild(l);
		const cl = document.createElement('button'); cl.type = 'button'; cl.id = 'dfClose'; cl.textContent = tr('Close'); cl.onclick = droneFilterClose; bot.appendChild(cl); m.appendChild(bot) };
	draw(); m.addEventListener('keydown', e => { if (e.key == 'Escape') droneFilterClose(); e.stopPropagation() }); m.addEventListener('pointerdown', e => e.stopPropagation());
	(hud.parentElement || document.body).appendChild(m); const f = m.querySelector('#dfClose'); if (f) f.focus(); return true;
}
/* the weapon groups that are on fire at the active target, each shot's hit worked out (combat.js fireWorked); in Analysis mode
   the mining lasers at the rock that is selected, where they always land */
function helmFire(can, pc) {
	const Hs = game.helm; if (!Hs || !can || !Hs.on.size || outOfIt()) return 0; const analysis = game.mode == 'analysis'; let T = null, name = '';
	if (analysis) { const x = Hs.sel; if (x && x.kind == 'asteroid' && x.pos) T = {p: x.pos, v: [0, 0, 0], r: x.radius, length: 2 * x.radius, id: null, always: true} }
	else { const a = helmActive(); if (a) { T = {p: a.s.p, v: a.s.v, r: a.s.radius, length: a.ship ? a.ship.length : 2 * a.s.radius, id: a.id}; name = a.name } }
	if (!T) return 0;
	/* (the guns mind their heat, as the computer's pilots do: a gun that would take the heat past 78% waits, so groups left on fire as
	   fast as the ship can cool and never lock the guns up hot; past 80% all the same, the lasers hold until 45%. Found by the demonstration of 2026-12-31) */
	const was = !!pc.saving, wise = C.heatWise(pc); if (!was && pc.saving) say(tr('Guns holding fire to cool'), '#f2a33a'); else if (was && !pc.saving) say(tr('Guns firing again'), '#9fb0cc');
	const n0 = game.shots.length, k = C.fireWorked(pc, s, game.t, T, game.shots, g => Hs.on.has('g:' + g.kind) && (g.kind == 'mining') == analysis && (!wise || wise(g)) && pc.heat + C.shotHeat(C.WEAPONS[g.kind]) < HELMV.heat, Math.random);   /* (and no shot is let take the heat past HELMV.heat: the guns pace themselves to what the ship can cool) */
	if (k) { if (!analysis) { aimed(n0, T.id, name); Cl.reveal(game.cloak, game.t) } gunSounds(pc, null) }
	return k;
}
/* missiles home on the active target: it is locked, so they have their lock (combat.js launch asks for one) */
function helmMissileLock(pc) { const a = helmActive(); if (!a) { pc.lock = {id: null, t: 0}; return false } pc.lock = {id: a.id, t: C.COMBAT.lockTime}; return true }
/* ---- slots (Part 5): weapon groups and what else can be used, on 1 to 0. A group turned on stays on (helm.on); what it then
   does to the active target is Part 6's. Missiles, flares and the scans are used once each press. ---- */
function helmSlots() { const pc = game.pcs; if (!pc) return []; const torp = pc.load.guns.filter(g => g.kind == 'torpedo').reduce((a, g) => a + (g.ammo || 0), 0);
	return Hm.slots(pc.load.guns, C.WEAPONS, {missiles: (pc.load.missiles || 0) + torp, flares: pc.load.flares || 0, analysis: game.mode == 'analysis', scan: M.works(fit, 'sensors'), drones: droneBay() ? Dr.say(droneBay()) : null, strike: ossOn() ? ossList().length : null}) }
function helmSlot(i) {
	const Hs = helmState(), L = helmSlots(), S0 = L[i]; if (!S0) return false; const pc = game.pcs;
	if (S0.safe) { say(tr(game.mode == 'analysis' ? 'Analysis mode: weapons safe' : 'Combat mode: the mining lasers are for Analysis mode'), '#9fb0cc'); Snd.cue('refused'); return false }
	if (S0.held) { if (Hs.on.has(S0.id)) Hs.on.delete(S0.id); else Hs.on.add(S0.id); Snd.cue(Hs.on.has(S0.id) ? 'faOn' : 'faOff'); return true }
	if (S0.kind == 'drones') { dronesToggle(); return true }
	if (S0.kind == 'strike') { ossOrder(); return true }
	if (S0.kind == 'scan') { scanNow(); return true } if (S0.kind == 'pulse') { pulse(); return true }
	if (S0.kind == 'flare') { if (pc.load.flares > 0) { const k = C.flare(pc, game.shots); say('Flare' + (k ? ': ' + k + (k == 1 ? ' missile' : ' missiles') + ' decoyed' : '') + ' · ' + pc.load.flares + ' left'); Snd.cue('flare') } return true }
	if (S0.kind == 'missile') { const a = helmActive();
		if (!a) { say(tr('Lock a target first'), '#f2a33a'); Snd.cue('refused'); return false }
		if (inZone(s.p)) { say(tr('No-fire zone: weapons are locked here'), '#f2a33a'); Snd.cue('refused'); return false }
		helmMissileLock(pc); if (C.launch(pc, s, {p: a.s.p, v: a.s.v, id: a.id}, game.shots)) { Cl.reveal(game.cloak, game.t); say('Missile away · ' + pc.load.missiles + ' left'); Snd.cue('missile'); if (!a.duel && !En.hostile(game.P, a)) provoke(a); return true } return false }
	return false;
}
const helmTgt = x => x ? {p: thingPos(x), v: x.s ? x.s.v : x.vel || [0, 0, 0], r: thingR(x), f: x.s ? Fl.forward(x.s) : null} : null;
function helmOrder(o, x) {
	const Hs = helmState(); if ((o.k == 'approach' || o.k == 'orbit' || o.k == 'range' || o.k == 'align' && !o.dir) && !(x || Hs.sel)) { say(tr('Select something first: click it'), '#f2a33a'); Snd.cue('refused'); return false }
	if (x) helmSelect(x); Hs.order = Object.assign({about: o.k == 'way' || o.k == 'stop' ? null : Hs.sel}, o); if (o.k != 'stop' && game.throttle < 0.05) game.throttle = HELMV.speed; if (o.k == 'stop') game.throttle = 0;
	if (game.ap) apOff(); Hs.go = null; helmMenuClose(); Snd.cue('clearance'); return true;
}
/* ---------------- the computer's big ships (the big ships' plan, Part 8) ----------------
   An L, XL or Capital ship of the computer's is commanded as the player's is, once big ships are: in a fight its helm keeps
   it at the range its guns hit at (helm.js `range`, NPCBIG.at of its longest gun's reach, nose on its target), and its guns
   are worked-out turrets (combat.js fireWorked) on the target its pilot chose; guns that cannot bear on that one take the
   nearest other enemy. What it chooses (whom to fight, when to flee, its missiles) stays combat.js's `think`. */
const NPCBIG = {at: 0.55, least: 600};
const npcBig = n => BIGFLAG && !!n.ship && Hm.BIG.includes(n.ship.size);
function npcReach(n) { if (n.reachW != null) return n.reachW; let r = 0; for (const g of n.cs.load.guns) { const W = C.WEAPONS[g.kind]; if (W && !W.homing && g.kind != 'mining') r = Math.max(r, W.range) } return (n.reachW = r) }
function npcHelm(n, tgt) {
	const R = npcReach(n); if (!R) return null;
	const r = Hm.step(n.s, {k: 'range', r: Math.max(NPCBIG.least, R * NPCBIG.at)}, {p: tgt.p, v: tgt.v, r: tgt.id == 'me' ? s.radius : tgt.r || 0}, n.s.spec.vmax, [0, 0, 0]);
	return r.input;
}
/* its guns at f (ME or another ship); rest: only those that have not just fired (the guns its target left idle) */
function npcWorked(n, f, tgt, rest) {
	const me = f == ME, fs = me ? s : f.s; if (!fs || (me && (cloaked() || outOfIt()))) return 0;
	const T = {p: fs.p, v: fs.v, r: fs.radius, length: me ? ship.length : f.ship ? f.ship.length : 2 * fs.radius, id: me ? 'me' : f.id}, wise = n.fight && !me ? C.heatWise(n.cs) : null;
	return C.fireWorked(n.cs, n.s, game.t, T, game.shots, g => g.kind != 'mining' && (!wise || wise(g)), Math.random);
}
/* ---------------- the Orbital Strike Suite (the big ships' plan, Part 10; orbit.js OSS) ----------------
   Over a world with a ground battle that an assault is joined to (game.as), a ship with the suite sees the strikes the
   pressed side asks for as markers on the world and lines in the overview. The Strike order (a marker's orders, or the
   suite's slot) turns the ship on to it; once it is aligned, in reach and its weapons have trained, the weapons that bear
   fire by themselves: the request is answered (pay, standing, the ground and the orbit moved that side's way), and those
   weapons are hot for OSS.cool. */
const ossOn = () => bigOn() && !!ship.oss && M.works(fit, 'power');
const ossWorld = () => { const V = game.as; return V && V.on && !V.over && V.G && !V.G.rec && V.b && En.fightStrikes('assault') ? V : null };   /* (strikes are for skirmishes and battles: an assault, with its capital ships, is a battle) */
const ossSite = V => norm(sub(V.S.c, V.b.pos));
function ossList() {
	const V = ossOn() ? ossWorld() : null; if (!V || !V.G.req) return [];
	return V.G.req.list.map(r => r.thing || (r.thing = {kind: 'strike', req: r, id: 'strike:' + r.id, radius: 0, get pos() { return add(V.b.pos, mul(r.dir, V.b.radius)) }, get name() { return 'Strike request · ' + asName(r.side) + ' · ' + Math.ceil(Ob.requestLeft(V.G, r)) + ' s' }}));
}
function ossGuns(dir) { return pc0().load.guns.filter(g => { const W = C.WEAPONS[g.kind]; return W && !W.homing && g.kind != 'mining' && !(g.cool > 0) && C.bears(s, g, dir) }) }
const pc0 = () => game.pcs;
function ossOrder(x) {
	const Hs = helmState(), no = t => { say(t, '#f2a33a'); Snd.cue('refused'); return false }; helmMenuClose();
	if (!ossOn()) return no(tr('No Orbital Strike Suite working aboard'));
	if (Hs.strike && !x) { Hs.strike = null; Hs.order = {k: 'stop'}; say(tr('Strike called off'), '#9fb0cc'); return false }
	const L = ossList(); x = x || (Hs.sel && Hs.sel.kind == 'strike' ? Hs.sel : null) || L.slice().sort((a, b) => len(sub(a.pos, s.p)) - len(sub(b.pos, s.p)))[0];
	if (!x || !L.includes(x)) return no(tr('No strike is asked for here'));
	const V = ossWorld(), R = Ob.strikeReach(s.p, V.b.pos, V.b.radius, x.req.dir);
	if (!R.ok) return no(R.why == 'far' ? tr('Too high for a strike: come under {km} km of the surface', {km: Math.round(Ob.OSS.alt / 1000)}) : tr('The point is over the horizon: come round the world to it'));
	if (inZone(s.p)) return no(tr('No-fire zone: weapons are locked here'));
	if (game.ap) apOff(); Hs.go = null; Hs.brk = null; Hs.sel = x; Hs.strike = {x, at: game.t, aimed: null}; Hs.order = {k: 'align', about: x, said: true}; game.throttle = 0;
	say(tr('Helm: aligning for a strike') + ' · ' + asName(x.req.side), '#f2a33a'); Snd.cue('clearance'); return true;
}
function ossStep(dt) {
	const Hs = helmState(), V = ossOn() ? ossWorld() : null;
	if (V) for (const e of Ob.requests(V.G, dt, ossSite(V))) { if (e.e == 'asked') { say(tr('Strike asked for on the ground') + ' · ' + asName(e.r.side) + ' · ' + Ob.OSS.open + ' s', '#f2d36a'); Snd.cue('lock') } }
	if (Hs.strikeFx) { if (game.t > Hs.strikeFx.until) Hs.strikeFx = null; else for (const g of Hs.strikeFx.guns) game.beams.push({a: g.at ? add(s.p, Fl.toWorld(s.q, g.at)) : s.p, b: Hs.strikeFx.to, kind: C.WEAPONS[g.kind].beam ? g.kind : 'heavy', t: game.t}) }   /* (the weapons' fire down to the ground, for most of a second) */
	const K = Hs.strike; if (!K) return; const x = K.x, r = x.req;
	if (!V || r.gone || !ossList().includes(x)) { Hs.strike = null; if (Hs.order && Hs.order.about === x) Hs.order = {k: 'stop'}; if (Hs.sel === x) Hs.sel = null; say(tr('The strike request has lapsed'), '#9fb0cc'); return }
	const to = sub(x.pos, s.p), dir = norm(to), R = Ob.strikeReach(s.p, V.b.pos, V.b.radius, r.dir), guns = R.ok ? ossGuns(dir) : [], aligned = dot(Fl.forward(s), dir) > Math.cos(Hm.HELM.aligned * 4) && len(s.w) < 0.05;
	if (!(R.ok && aligned && guns.length)) { K.aimed = null; return }
	if (K.aimed == null) { K.aimed = game.t; say(tr('Aimed: weapons training'), '#f2a33a'); return }
	if (game.t - K.aimed < Ob.OSS.aim) return;
	/* the strike: every gun that bears fires down the line and is hot after; what it is worth is theirs */
	let dps = 0; for (const g of guns) { const W = C.WEAPONS[g.kind]; dps += W.dmg * (g.k || 1) / (1 / W.rate + (W.charge || 0)); g.cool = Ob.OSS.cool; g.shotAt = game.t }
	Hs.strikeFx = {until: game.t + 0.9, to: x.pos, guns};
	const S0 = Ob.strikeOf(dps), turned = Ob.answer(V.G, r), power = Ob.powerOf(V.a, r.side), f = F.byId(game.P.origin), code = f && f.currency ? f.currency.code : 'SU', pay = Math.round(Ob.OSS.pay * E.rate(code, game.day || 200));
	game.P.wallet[code] = (game.P.wallet[code] || 0) + pay; game.P.rep[power] = Math.min(1000, (game.P.rep[power] || 0) + Ob.OSS.standing);
	asPush(r.side, Ob.OSS.push); V.dirty = true; game.pcs.heat = Math.min(0.95, game.pcs.heat + 0.25); Cl.reveal(game.cloak, game.t);
	Hs.strike = null; Hs.order = {k: 'stop'}; if (Hs.sel === x) Hs.sel = null; game.lastStrike = {dps: Math.round(dps), guns: guns.length, lethal: S0.lethal, none: S0.none, side: r.side, turned, pay, code};
	asNews(tr('Orbital strike landed for {side}', {side: asName(r.side)}) + ' · ' + guns.length + ' ' + tr('weapons') + ' · ' + tr('lethal inside') + ' ' + S0.lethal.toFixed(0) + ' m' + (turned ? ' · ' + tr('their push follows') : ''), '#7fd1a8', 'boom');
	say(tr('Paid for the strike') + ': ' + pay.toLocaleString('en-US') + ' ' + code + ' · ' + tr('weapons cooling') + ' ' + Ob.OSS.cool + ' s', '#f2d36a');
}
/* ---------------- the cruisebreaker by order (the big ships' plan, Part 7, item 4) ----------------
   Break: the helm turns the ship on to a ship in cruise and fires the cruisebreaker when it can take hold (the same lights
   as a pilot's: size, range, line of sight, speed, nose). The one targeted, or else the nearest that can be held. The
   contest itself is flown by the helm (cruContest); the cruise key yields, or lets go, as for any pilot. */
function helmBreakPick() {
	const K = game.cru, me = K && cruMe(K); if (!me) return null; if (game.tgt && game.tgt.cz && game.tgt.cz.see == 'seen' && !game.tgt.cz.X) return game.tgt.cz;
	const ok = cruList().filter(c => c.see == 'seen' && !c.X && !c.me).map(c => ({c, L: Kz.lights(me, c, K.world), d: len(sub(c.p, s.p))})).filter(o => o.L.size && o.L.range && o.L.speed).sort((a, b) => a.d - b.d)[0];
	return ok ? ok.c : null;
}
function helmBreak() {
	const Hs = helmState(), no = t => { say(t, '#f2a33a'); Snd.cue('refused'); return false };
	if (cruX()) return false; if (Hs.brk) { Hs.brk = null; Hs.order = {k: 'stop'}; say(tr('Break called off'), '#9fb0cc'); return false }
	if (!ship.breaker) return no(tr('No cruisebreaker fitted: outfitters sell them'));
	if (!game.cruise.on) return no(tr('A cruisebreaker works only in cruise, on a ship in cruise'));
	const c = helmBreakPick(); if (!c) return no(tr('No ship in cruise that the cruisebreaker can hold'));
	game.tgt = c.n; Hs.go = null; if (game.ap) apOff(); Hs.brk = {c, at: game.t};
	say(tr('Helm: coming about to break {ship} out of cruise', {ship: cruName(c.n)}), '#f2a33a'); Snd.cue('clearance'); return true;
}
function helmBreakStep() {
	const Hs = helmState(), B = Hs.brk; if (!B) return; const K = game.cru, c = B.c;
	if (!game.cruise.on || cruX() || !K || !cruList().includes(c) || c.X || c.see != 'seen') { Hs.brk = null; if (!cruX()) Hs.order = {k: 'stop'}; return }
	const L = Kz.lights(cruMe(K), c, K.world);
	if (!L.size || game.t - B.at > HELMV.breakWait) { Hs.brk = null; Hs.order = {k: 'stop'}; if (game.t - B.at > HELMV.breakWait) { say(tr('Helm: could not bring the cruisebreaker to bear'), '#f2a33a'); Snd.cue('refused') } else { game.tgt = c.n; breakerGo() } return }
	Hs.order = {k: 'way', dir: norm(sub(c.p, s.p))};
	game.throttle = Math.min(1, Math.max(game.throttle, c.v / Math.max(1, K.world.limit(s.p))));   /* (and keeps pace with it: a ship much faster cannot be held) */
	if (L.range && L.los && L.nose && L.speed) { Hs.brk = null; game.tgt = c.n; breakerGo() }
}
/* ---------------- going places by order (the big ships' plan, Part 7) ----------------
   Dock (or land), Cruise to and Jump are orders the helm carries out with the flying the Autopilot Computer does for a small
   ship: clearance asked when in reach, then taken in; cruise charged, steered and dropped at the place; a jump aligned and
   made. game.helm.go: {k: 'dock' | 'cruise', about, was, asked, then}. Any other order, or Stop, ends it. */
const helmPlace = x => !!x && !x.cs && !x.s;
const helmPort = x => !!x && (x === st || x === dd || x === game.cs || x.kind == 'port' || x.kind == 'station' || x.kind == 'surface' || !!x.surface || x.kind == 'carrier' || x.kind == 'drydock');
function helmGo(k, x) {
	const Hs = helmState(); x = x || (helmPlace(Hs.sel) ? Hs.sel : null); helmMenuClose();
	if (k == 'jump') { Hs.go = null; requestJump(); return true }
	if (k == 'cruise' && game.cruise.on && !x) { Hs.go = null; if (game.ap) apOff(); toggleCruise(); return true }   /* (the key, in cruise with nowhere chosen: drop out) */
	if (k == 'cruise' && game.cruise.charge > 0) { Hs.go = null; toggleCruise(); return true }
	if (k == 'dock' && !x) x = navList().includes(game.nav) && helmPort(game.nav) ? game.nav : (portsNear()[0] && (portsNear()[0].port == game.port ? st : null)) || null;
	if (!x) { if (k == 'dock') { requestDock(); return true } say(tr('Select a place first: click it, or pick it in the overview'), '#f2a33a'); Snd.cue('refused'); return false }
	if (game.ap) apOff(); game.nav = x; if (navList().includes(x)) game.target = navList().indexOf(x);
	Hs.order = {k: 'stop'}; Hs.go = {k, about: x, at: game.t}; game.throttle = 0;
	say((k == 'dock' ? tr('Helm: taking her in to') : tr('Helm: cruise to')) + ' ' + pname(x), '#6cc9e8'); Snd.cue('clearance'); return true;
}
function helmGoStep() {
	const Hs = helmState(), G = Hs.go; if (!G) return; const cz = game.cruise, x = G.about;
	if (game.docked || game.landed) { Hs.go = null; return }
	if (x.gone || !navList().includes(x) && x !== st && x !== dd && x !== game.cs) { Hs.go = null; say(tr('Order ended: it is gone'), '#9fb0cc'); return }
	const d = len(sub(posOf(x), s.p)) - (x.radius || 0), c0 = game.clearance, far = d > (G.k == 'dock' ? Atc.ATC.range * 0.9 : HELMV.cruiseMin);
	if (cz.on) { G.was = true; if (!game.ap && apWorks()) apEngage('cruise', true, {silent: true});
		if (game.saidSafe != null && game.t - game.saidSafe < 0.5 && game.t - G.at > 2) toggleCruise();   /* (held off a world or a star by the proximity safety: as near as she goes, so she drops out there) */
		return }
	if (G.was && G.k == 'cruise') { Hs.go = null; say(tr('Arrived'), '#7fd1a8'); return }
	if (G.k == 'dock' && c0 && c0.pad && !c0.queued) { if (!game.ap && cz.charge <= 0) { if (!apEngage('dock', true)) Hs.go = null } return }
	if (G.k == 'dock' && c0 && c0.queued) return;   /* (in the queue: she holds where she is) */
	if (far) {
		if (cz.charge > 0) return;
		if (G.tried) { Hs.go = null; return }   /* (cruise was refused and said why: the order ends) */
		if (G.k == 'dock' && d < HELMV.cruiseMin) { if (!Hs.order || Hs.order.k != 'approach') Hs.order = {k: 'approach', about: x, dist: Atc.ATC.range * 0.5, said: true}; if (game.throttle < 0.05) game.throttle = 1; G.near = true; return }
		G.tried = true; toggleCruise(); if (cz.charge > 0) G.tried = false, G.charging = true; return;
	}
	if (G.k == 'cruise') { Hs.go = null; say(tr('Already there'), '#9fb0cc'); return }
	if (G.near) { G.near = false; Hs.order = {k: 'stop'}; game.throttle = 0 }
	if (G.asked == null || game.t - G.asked > 8) { if (G.asked != null) { Hs.go = null; return } G.asked = game.t; requestDock(); const c1 = game.clearance; if (!c1 && !game.ap) Hs.go = null }
}
/* ---------------- a controller, and touch (the big ships' plan, Part 9) ----------------
   Touch: a tap selects, two taps order (as clicks do), a drag turns the view, two fingers pinch it nearer and farther, and a
   long press (HELMV.long) opens the orders where the finger is, or on the drones' slot what they take. The slots and the
   speed bar are pressed and dragged where they are; a row of buttons (#helmTouch) has what a keyboard has keys for.
   A controller: the left stick moves a pointer over the view, A is its click (held: the orders there), the right stick turns
   the view, the triggers are the speed, LB and RB walk the slots and D-pad up works the one chosen. With the orders or the
   overview open, the D-pad walks their buttons, A presses and B closes. The rest are the keys' own bindings (B stop, X lock,
   D-pad down the next locked target, left approach, right the overview; Y cruise, Back the map, as on a small ship). */
const helmSlotAt = (p, pad) => H.helmSlotRects(W, Hh, helmSlots().length).findIndex(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y - (pad || 0) && p.y <= r.y + r.h + (pad || 0));
function helmHold() {
	const Hs = helmState(), D = Hs.drag; if (!D || !D.touch || D.moved || D.bar || performance.now() - D.t < HELMV.long * 1000) return false;
	Hs.drag = null; const p = {x: D.x, y: D.y}; if (D.slot != null) { if (helmSlots()[D.slot] && helmSlots()[D.slot].kind == 'drones') droneFilterOpen(); else helmSlot(D.slot); return true }
	helmMenu(p, helmPick(p)); Snd.cue('tick'); return true;
}
const padNow = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) || null } catch (e) { return null } };
function helmPad(dt) {
	const Hs = helmState(), g = RG.lastInput == 'pad' ? padNow() : null; if (!g) { if (Hs.pad && RG.lastInput != 'pad') Hs.pad = null; return }
	const P = Hs.pad || (Hs.pad = {x: W / 2, y: Hh * 0.45, b: {}, slot: -1, at: 0}), dz = v => Math.abs(v || 0) < HELMV.dead ? 0 : (v - Math.sign(v) * HELMV.dead) / (1 - HELMV.dead);
	const down = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5)) && !(Pn && Pn.held && Pn.held(i)), edge = i => { const d = down(i), was = !!P.b[i]; P.b[i] = d; return d && !was }, rel = i => { const d = down(i), was = !!P.b['r' + i]; P.b['r' + i] = d; return !d && was };
	/* the orders' menu, the overview or the drones' list open: the D-pad walks their buttons */
	const box = document.getElementById('droneFilter') || document.getElementById('helmMenu') || (Hs.list ? document.getElementById('helmList') : null);
	if (box && (box.id != 'helmList' || P.inList)) {
		const L = [...box.querySelectorAll('button, input')].filter(x => !x.disabled && x.offsetParent !== null), i = L.indexOf(document.activeElement), go = k => { if (L.length) { L[(Math.max(0, i) + k + L.length) % L.length].focus(); Snd.cue('tick') } };
		if (i < 0 && L.length) L[0].focus(); if (edge(12)) go(-1); if (edge(13)) go(1); if (edge(14)) go(-1); if (edge(15)) go(1);
		if (edge(0) && document.activeElement && L.includes(document.activeElement)) document.activeElement.click();
		if (edge(1)) { if (box.id == 'droneFilter') droneFilterClose(); else if (box.id == 'helmMenu') helmMenuClose(); else { P.inList = false; Hs.list = false } hud.focus() }
		P.a = null; return;
	}
	if (Hs.list && !P.inList && edge(15)) P.inList = true; if (!Hs.list) P.inList = false;
	P.x = Math.max(4, Math.min(W - 4, P.x + dz(g.axes[0]) * HELMV.padPx * dt)); P.y = Math.max(4, Math.min(Hh - 4, P.y + dz(g.axes[1]) * HELMV.padPx * dt));
	Hs.cam.az += dz(g.axes[2]) * HELMV.padTurn * dt * (Hs.cam.free ? -1 : 1); Hs.cam.el = Math.max(-1.45, Math.min(1.45, Hs.cam.el - dz(g.axes[3]) * HELMV.padTurn * dt));
	const n = helmSlots().length; if (edge(4)) { P.slot = n ? (Math.max(0, P.slot) - 1 + n) % n : -1; Snd.cue('tick') } if (edge(5)) { P.slot = n ? (P.slot + 1) % n : -1; Snd.cue('tick') } if (P.slot >= n) P.slot = n - 1;
	if (edge(12) && P.slot >= 0) helmSlot(P.slot);
	/* A: let go quickly, the click; held, the orders at the pointer */
	const p = {x: P.x, y: P.y};
	if (edge(0)) P.a = performance.now();
	if (P.a != null && down(0) && performance.now() - P.a > HELMV.long * 1000) { P.a = null; P.b.r0 = false; const j = helmSlotAt(p, 0); if (j >= 0 && helmSlots()[j].kind == 'drones') droneFilterOpen(); else helmMenu(p, helmPick(p)); return }
	if (rel(0) && P.a != null) { P.a = null; const j = helmSlotAt(p, 0), b = helmBar(); if (j >= 0) helmSlot(j); else if (p.x >= b.x - 8 && p.x <= b.x + b.w + 8 && p.y >= b.y - 10 && p.y <= b.y + b.h + 10) game.throttle = Math.max(0, Math.min(1, (p.x - b.x) / b.w)); else helmClick(p, false) }
}
/* the touch row: what a keyboard has keys for, as buttons of 44 px. There while a big ship is commanded by touch */
const HELM_TOUCH = [['Orders', () => helmMenu({x: W / 2, y: Hh * 0.4}, helmState().sel)], ['Lock', () => helmLock()], ['Stop', () => helmOrder({k: 'stop'})], ['List', () => { const Hs = helmState(); Hs.list = !Hs.list }], ['Cruise', () => helmGo('cruise')], ['Dock', () => helmGo('dock')], ['Menu', () => touchRadial()], ['Map', () => openMap()], ['II', () => RG.pause()]];
function helmTouchBar() {
	const want = bigOn() && touchShown() && helmLive() && !game.radial, m = document.getElementById('helmTouch'); if (!want) { if (m) m.remove(); return }
	if (m) return; const d = document.createElement('div'); d.id = 'helmTouch'; d.setAttribute('role', 'toolbar'); d.setAttribute('aria-label', tr('Ship orders'));
	for (const [label, fn] of HELM_TOUCH) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label == 'II' ? 'II' : tr(label); if (label == 'II') b.setAttribute('aria-label', tr('Pause')); b.dataset.act = label; b.addEventListener('pointerdown', e => e.stopPropagation()); b.onclick = () => { RG.lastInput = 'touch'; fn(); Snd.cue('tick') }; d.appendChild(b) }
	(hud.parentElement || document.body).appendChild(d);
}
/* the keys, and the order in hand as inputs for flight */
function helmControls(dt) {
	const Hs = helmState(), d = a => RG.down(a) ? 1 : 0, idle = {pitch: 0, roll: 0, yaw: 0, strafe: [0, 0], throttle: game.throttle, thrust: 0};
	game.axes = {pitch: 0, roll: 0, yaw: 0}; game.thrIn = 0; if (game.thrown) return Object.assign(idle, {throttle: 0});
	if (!game.mapOpen && !game.radial && !chatOpen()) {
		const z = d('bigFaster') - d('bigSlower'); if (z) game.throttle = Math.max(0, Math.min(1, game.throttle + z * dt * 0.5));
		if (RG.pressed('bigStop')) helmOrder({k: 'stop'}); if (RG.pressed('bigApproach')) helmOrder({k: 'approach'}); if (RG.pressed('bigAlign')) helmOrder({k: 'align'});
		if (RG.pressed('bigOrbit')) helmOrder({k: 'orbit', r: Hs.orbitR || Hm.HELM.orbits[2]}); if (RG.pressed('bigRange')) helmOrder({k: 'range', r: Hs.rangeR || Hm.HELM.ranges[2]});
		if (RG.pressed('bigLock')) helmLock(); if (RG.pressed('bigUnlock')) helmUnlock(); if (RG.pressed('bigNext')) { if (Hm.lockNext(Hs.locks) != null) Snd.cue('tick') } if (RG.pressed('bigOverview')) { Hs.list = !Hs.list; Snd.cue('tick') }
		for (let i = 0; i < 10; i++) if (RG.pressed('bigSlot' + (i + 1) % 10)) helmSlot(i);
		if (RG.pressed('breaker') || breakerPad()) helmBreak();
		helmHold(); helmPad(dt);
		if (RG.pressed('dock')) helmGo('dock'); if (RG.pressed('cruise') && !cruX()) helmGo('cruise'); if (RG.pressed('jump')) helmGo('jump');
		if (RG.pressed('map')) { openMap(); return idle }
	}
	helmLocksStep(); helmList(); helmGoStep(); helmBreakStep(); helmTouchBar(); ossStep(dt);
	if (game.ap || game.jump || game.cruise.charge > 0 && Hs.go) { Hs.last = null; if (!game.ap && Hs.go && Hs.go.about) { const r0 = Hm.step(s, {k: 'align', about: Hs.go.about}, helmTgt(Hs.go.about), 0, helmBase()); return Object.assign(idle, r0.input, {throttle: 0}) } return idle }   /* (the helm's own flying has her: docking, cruise to, a jump's alignment) */
	const o = Hs.order || {k: 'stop'}, about = o.about;
	if (about && (about.cs && about.cs.dead || about.gone)) { Hs.order = {k: 'stop'}; if (Hs.sel == about) Hs.sel = null; say(tr('Order ended: it is gone'), '#9fb0cc'); return idle }
	const r = Hm.step(s, o, helmTgt(about), game.throttle * s.spec.vmax, helmBase()); Hs.last = r;
	if (o.k == 'approach' && r.done && !o.said) { o.said = true; say(tr('Arrived'), '#7fd1a8') }
	if (o.k == 'stop' && r.done) { /* (it rests: the order stays, the speed bar is empty) */ }
	return {pitch: r.input.pitch, roll: r.input.roll, yaw: r.input.yaw, strafe: r.input.strafe, throttle: game.cruise.on ? game.throttle : r.input.throttle, thrust: 0};   /* (in cruise the speed bar is the cruise's own: an order steers, and does not slow her) */
}
/* the pointer: a press on the speed bar sets it; elsewhere a drag turns the view, a click selects, a second orders */
const helmBar = () => H.helmBar(W, Hh);
const helmKm = v => v >= 1000 ? v / 1000 + ' km' : v + ' m';   /* (an order's distance, as it is offered) */
const helmPt = e => { const p = view.toGame(e.clientX, e.clientY); return {x: p.x, y: p.y} };
/* what the ship's speed is against: the port it is at, the world whose well it is in (as flight assist has it) */
const helmBase = () => { const fr = frameNear(); return fr ? Fl.frameAt(fr, s.p).v : [0, 0, 0] };
function helmDown(e) {
	const p = helmPt(e), Hs = helmState(), b = helmBar(); helmMenuClose(); hud.focus(); RG.lastInput = e.pointerType == 'touch' ? 'touch' : 'mouse';
	if (game.radial || chatOpen() || game.navPick) return false;
	const byTouch = e.pointerType == 'touch' || (game.settings.touch.show == 'on' && e.button === 0); if (e.pointerType == 'touch') { game.touchAuto = true; e.preventDefault() }
	try { hud.setPointerCapture(e.pointerId) } catch (x) {}
	/* (touch, Part 9) a second finger down: the two pinch the view nearer and farther, and whatever the first was doing is dropped */
	Hs.pts = Hs.pts || {}; if (byTouch) { Hs.pts[e.pointerId] = p; const F = Object.values(Hs.pts); if (F.length == 2) { Hs.pinch = {d: Math.max(1, Math.hypot(F[0].x - F[1].x, F[0].y - F[1].y)), dist: Hs.cam.dist}; Hs.drag = null; return true } if (F.length > 2) return true }
	if (byTouch) { const j = helmSlotAt(p, 5); if (j >= 0) { Hs.drag = {id: e.pointerId, x: p.x, y: p.y, moved: false, az: Hs.cam.az, el: Hs.cam.el, slot: j, touch: true, t: performance.now()}; return true }
		if (p.x >= b.x - 8 && p.x <= b.x + b.w + 8 && p.y >= b.y - 22 && p.y <= b.y + b.h + 22) { Hs.drag = {bar: true, id: e.pointerId}; game.throttle = Math.max(0, Math.min(1, (p.x - b.x) / b.w)); return true }
		Hs.drag = {id: e.pointerId, x: p.x, y: p.y, moved: false, az: Hs.cam.az, el: Hs.cam.el, touch: true, t: performance.now()}; return true }
	if (e.button === 1) { helmView(); e.preventDefault(); return true }
	if (e.button === 2) { const R1 = H.helmSlotRects(W, Hh, helmSlots().length), j = R1.findIndex(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h); if (j >= 0 && helmSlots()[j].kind == 'drones') { droneFilterOpen(); e.preventDefault(); return true } }   /* (the right button on the drones' slot: what they take) */
	if (e.button === 2) { helmMenu(p, helmPick(p)); e.preventDefault(); return true }
	{ const R0 = H.helmSlotRects(W, Hh, helmSlots().length), i = R0.findIndex(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h); if (i >= 0 && e.button === 0) { helmSlot(i); return true } }
	if (p.x >= b.x - 8 && p.x <= b.x + b.w + 8 && p.y >= b.y - 10 && p.y <= b.y + b.h + 10) { Hs.drag = {bar: true, id: e.pointerId}; game.throttle = Math.max(0, Math.min(1, (p.x - b.x) / b.w)); return true }
	Hs.drag = {id: e.pointerId, x: p.x, y: p.y, moved: false, az: Hs.cam.az, el: Hs.cam.el, lock: e.ctrlKey || e.metaKey}; return true;
}
function helmMove(e) {
	const Hs = game.helm; if (Hs && Hs.pinch && Hs.pts && Hs.pts[e.pointerId]) { Hs.pts[e.pointerId] = helmPt(e); const [a, c] = Object.values(Hs.pts); if (a && c) Hs.cam.dist = Math.max(HELMV.near, Math.min(HELMV.far, Hs.pinch.dist * Hs.pinch.d / Math.max(1, Math.hypot(a.x - c.x, a.y - c.y)))); return true }
	const D = Hs && Hs.drag; if (!D || D.id !== e.pointerId) return false; const p = helmPt(e);
	if (D.bar) { const b = helmBar(); game.throttle = Math.max(0, Math.min(1, (p.x - b.x) / b.w)); return true }
	if (!D.moved && Math.hypot(p.x - D.x, p.y - D.y) > HELMV.slop) D.moved = true;
	if (D.moved) { Hs.cam.az = D.az - (p.x - D.x) * HELMV.turn * (Hs.cam.free ? 1 : -1); Hs.cam.el = Math.max(-1.45, Math.min(1.45, D.el + (p.y - D.y) * HELMV.turn)) }
	return true;
}
function helmUp(e) {
	const Hs = game.helm; if (Hs && Hs.pts) { delete Hs.pts[e.pointerId]; if (Hs.pinch) { if (Object.keys(Hs.pts).length < 2) Hs.pinch = null; return } }
	const D = Hs && Hs.drag; if (!D || D.id !== e.pointerId) return; Hs.drag = null; if (D.bar || D.moved || e.type != 'pointerup') return;
	if (D.slot != null) { helmSlot(D.slot); return }
	helmClick(helmPt(e), D.lock);
}
/* a click, a tap, or the controller's A at a point of the view: once selects what is there (or nothing); twice orders an
   approach to it, or a course that way through empty space */
function helmClick(p, lock) {
	const Hs = helmState(), x = helmPick(p), now = performance.now(), twice = Hs.click && now - Hs.click.t < HELMV.twice * 1000 && Math.hypot(p.x - Hs.click.x, p.y - Hs.click.y) < HELMV.slop * 2;
	Hs.click = twice ? null : {t: now, x: p.x, y: p.y};
	if (lock) { if (x) { helmSelect(x); helmLock(x) } return }   /* (Ctrl and a click: lock it) */
	if (twice) { if (x) helmOrder({k: 'approach'}, x); else helmOrder({k: 'way', dir: helmRay(p)}) }
	else helmSelect(x);
}
/* the orders, as a small menu where the right button was pressed: buttons, so a keyboard and a screen reader have them too */
function helmMenuClose() { const m = document.getElementById('helmMenu'); if (m) m.remove(); if (game.helm) game.helm.menu = null }
function helmMenu(p, x) {
	helmMenuClose(); const Hs = helmState(), m = document.createElement('div'); m.id = 'helmMenu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', tr('Orders'));
	const item = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = label; b.onclick = () => { fn(); helmMenuClose(); hud.focus() }; m.appendChild(b); return b };
	const row = (label, list, fn) => { const d = document.createElement('div'); d.className = 'hm-row'; const sp = document.createElement('span'); sp.textContent = label; d.appendChild(sp); for (const v of list) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.setAttribute('aria-label', label + ' ' + helmKm(v)); b.textContent = helmKm(v); b.onclick = () => { fn(v); helmMenuClose(); hud.focus() }; d.appendChild(b) } m.appendChild(d) };
	if (x) { const h = document.createElement('div'); h.className = 'hm-head'; h.textContent = tr(tname(x)); m.appendChild(h);
		item(tr('Approach'), () => helmOrder({k: 'approach'}, x)); row(tr('Orbit'), Hm.HELM.orbits, v => { Hs.orbitR = v; helmOrder({k: 'orbit', r: v}, x) }); row(tr('Keep at range'), Hm.HELM.ranges, v => { Hs.rangeR = v; helmOrder({k: 'range', r: v}, x) }); item(tr('Align'), () => helmOrder({k: 'align'}, x));
		if (x.s && x.cs && droneBay() && Hm.lockOf(Hs.locks, x.id)) { if (Hs.latch == x.id) item(tr('Call the drones off its hatch'), () => droneLatch(null)); else item(tr('Latch on to its hatch'), () => droneLatch(x)) }
		if (x.s && x.cs) { if (Hm.lockOf(Hs.locks, x.id)) item(tr('Unlock target'), () => helmUnlock(x)); else item(tr('Lock target'), () => { helmSelect(x); helmLock(x) }) } }
	else item(tr('Fly this way'), () => helmOrder({k: 'way', dir: helmRay(p)}));
	if (x && helmPlace(x)) { item(tr('Cruise to'), () => helmGo('cruise', x)); if (helmPort(x)) item(x.surface || x.kind == 'surface' ? tr('Land') : tr('Dock'), () => helmGo('dock', x)) }
	if (x && x.kind == 'strike') item(tr('Strike'), () => ossOrder(x));
	if (nextLeg()) item(tr('Jump'), () => helmGo('jump'));
	if (droneBay()) item(tr('Drones: what they take…'), () => droneFilterOpen());
	item(tr('Stop'), () => helmOrder({k: 'stop'}));
	const host = hud.parentElement || document.body, hr = hud.getBoundingClientRect(), pr = host.getBoundingClientRect(), k = hr.width / W; host.appendChild(m);
	m.style.left = Math.max(4, Math.min(hr.width - m.offsetWidth - 4, p.x * k)) + (hr.left - pr.left) + 'px'; m.style.top = Math.max(4, Math.min(hr.height - m.offsetHeight - 4, p.y * k)) + (hr.top - pr.top) + 'px';
	m.addEventListener('keydown', e => { if (e.key == 'Escape') { helmMenuClose(); hud.focus() } e.stopPropagation() }); m.addEventListener('contextmenu', e => e.preventDefault());
	Hs.menu = {x: x || null}; const first = m.querySelector('button'); if (first && RG.lastInput != 'mouse') first.focus();
}
/* for the HUD: the speed bar, the order in hand in words, the selected thing's mark */
function helmDomOff() { for (const id of ['helmList', 'helmTouch', 'helmMenu', 'droneFilter']) { const m = document.getElementById(id); if (m) m.remove() } }
function helmHud(cam) {
	if (!helmLive()) helmDomOff();   /* (docked, landed, the map or the telescope up: the helm's own page parts are put away, so they are not in the way of what is) */
	if (!bigOn() || game.docked || game.scope || game.landed) return null; const Hs = helmState(), o = Hs.order || {k: 'stop'}, x = Hs.sel, out = {speed: game.throttle, v: len(sub(s.v, helmBase())), vmax: s.spec.vmax, free: Hs.cam.free};
	const w = Hm.say(o, o.about ? tr(tname(o.about)) : '', helmKm); out.order = Hs.strike ? tr('Strike') + ' · ' + tr(Hs.strike.aimed != null ? 'Aimed' : 'Aligning') : [tr(w[0]), w[1], w[2]].filter(Boolean).join(' · '); out.view = tr(Hs.cam.free ? 'Free-look' : 'Chase');
	if (x && (x.cs && x.cs.dead || x.gone)) Hs.sel = null;
	else if (x) { const at = thingPos(x), P = at && project(cam, at); if (P && P.z > 1) out.sel = {x: P.x, y: P.y, r: Math.max(14, Math.min(Hh * 0.45, thingR(x) * P.k / P.z)), ship: !!x.s, name: tr(tname(x)), dist: H.fmtDist(Math.max(0, len(sub(at, s.p)) - thingR(x)))} }
	out.slots = helmSlots().map((S0, i) => ({key: String((i + 1) % 10), name: S0.kind == 'guns' ? tr(S0.name) : tr(S0.name), n: S0.n, on: S0.kind == 'drones' ? S0.on : S0.held && Hs.on.has(S0.id), safe: S0.safe, held: S0.held}));
	if (Hs.pad && RG.lastInput == 'pad') { out.cursor = {x: Hs.pad.x, y: Hs.pad.y}; out.slotSel = Hs.pad.slot }
	out.locks = Hs.locks.list.map(l => { const n = helmShip(l.id), P = n && project(cam, n.s.p); return P && P.z > 1 ? {x: P.x, y: P.y, r: Math.max(18, Math.min(Hh * 0.4, n.s.radius * P.k / P.z + 8)), k: Hm.lockShare(l, game.t), active: Hs.locks.active === l.id} : null }).filter(Boolean);
	out.most = Hm.lockMost(baseShip || ship); out.locked = Hs.locks.list.length;
	return out;
}
if (DEBUG) setTimeout(() => { Object.defineProperty(window.RiftDebug, 'helm', {get: () => helmState(), configurable: true}); Object.assign(window.RiftDebug, {bigOn, portLook: (cls, econ, upto) => { st.cls = cls; st.def = Sc.STATION[cls]; st.parts = Sc.partsOf(cls).filter(p => upto == null || p.pi < upto).concat(Sc.econParts(cls, econ)); st.econ = econ; st.lamps = null; for (const det of ['hi', 'lo']) { const G = Me.station(st.def, st.parts, det); for (const sp of [0, 1, -1]) if (!G.some(g => g.spin == sp)) try { R.upload('station:' + det + ':' + sp, {p: [0, 0, 0, 0, 0, 0, 0, 0, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1], c: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], t: null}) } catch (e) {} G.forEach(g => R.upload('station:' + det + ':' + g.spin, g.mesh)) } return st.parts.length }, beltAt, BELT, helpOpen: () => overlay('help'), ossOn, ossList, ossOrder, ossStep, ossWorld, refundBig, npcBig, placeShips: l => { const gang = F.minors().find(m => m.type == 'criminal'); return place(l.map(o => Object.assign({role: 'pirate', faction: gang.id, where: 'arrival', range: 2500, ai: 'attack', wing: 'p', provoked: false}, o, {ship: S.ships().find(h => h.id == o.ship)}))) }, npcHelm, npcWorked, NPCBIG, helmBreak, helmBreakStep, helmBreakPick, helmGo, helmGoStep, helmPort, apFitted: () => apFitted(), helmMenuFor: x => helmMenu({x: 300, y: 300}, x), droneBay, dronesToggle, droneLatch, droneFilterOpen, droneFilterClose, dronesCruise, droneSpill, helmSlots, helmActive, helmFire, helmOrder, helmPick, helmLock, helmUnlock, helmSlot, helmWheel: () => radialMain().map(x => x[1]),
	/* (for the tests) where on the page a thing, a direction or the speed bar is */
	helmAt: x => { const hr = hud.getBoundingClientRect(), k = hr.width / W, P = x == 'bar' ? (b => ({x: b.x, y: b.y + b.h / 2, w: b.w}))(helmBar()) : Array.isArray(x) ? project(game.cam, add(game.cam.p, mul(x, 1e6))) : project(game.cam, thingPos(x)); return {x: hr.left + P.x * k, y: hr.top + P.y * k, w: (P.w || 0) * k, z: P.z, on: x == 'bar' ? null : helmPick({x: P.x, y: P.y})} }}) }, 0);
/* ---- the overview (Part 5): what is in space near by, as a list at the right: each thing's kind, name, distance and standing.
   A click selects, a second approaches, the right button gives the orders, Ctrl and a click locks. Real buttons, so the
   keyboard and a screen reader have it. Redrawn twice a second, and only its distances when nothing else changed. ---- */
const HELML = {every: 0.5, most: 40, min: 760};
function helmListGone() { const el = document.getElementById('helmList'); if (el) el.remove() }
function helmRows() {
	const Hs = helmState(), out = [];
	for (const x of helmThings()) { const at = thingPos(x); if (!at) continue; const ship1 = !!x.s; if (Hs.tab == 'ships' && !ship1 || Hs.tab == 'places' && ship1) continue;
		out.push({x, d: Math.max(0, len(sub(at, s.p)) - thingR(x)), ship: ship1, kind: ship1 ? 'ship' : x.kind || 'place', stance: ship1 ? (Hc_stance(x)) : '', name: tr(tname(x))}) }
	return out.sort((a, b) => a.d - b.d).slice(0, HELML.most);
}
const Hc_stance = n => { const st0 = stanceOf(n); return H.STANCE && H.STANCE[st0] || (isHostile(n) ? 'red' : 'amber') };
function helmList() {
	const Hs = helmState(), show = helmLive() && Hs.list && W >= HELML.min && !game.radial; let el = document.getElementById('helmList');
	if (!show) { if (el) el.hidden = true; return } if (el && game.t - (Hs.listAt || -9) < HELML.every && !Hs.listNow) return; Hs.listAt = game.t; Hs.listNow = false;
	if (!el) { el = document.createElement('div'); el.id = 'helmList'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', tr('Overview')); (hud.parentElement || document.body).appendChild(el);
		el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('keydown', e => { if (e.key != 'Tab' && e.key != 'Enter' && e.key != ' ') return; e.stopPropagation() });
		el.addEventListener('pointerdown', e => { const b = e.target.closest('[data-i], [data-tab], [data-do]'); if (!b) return; const R0 = Hs.rows || [];
			if (b.dataset.tab) { helmState().tab = b.dataset.tab; helmState().listNow = true; return }
			if (b.dataset.do) { const Hn = helmState(), d = b.dataset.do; if (d == 'approach') helmOrder({k: 'approach'}); else if (d == 'orbit') helmOrder({k: 'orbit', r: Hn.orbitR || Hm.HELM.orbits[2]}); else if (d == 'range') helmOrder({k: 'range', r: Hn.rangeR || Hm.HELM.ranges[2]}); else if (d == 'align') helmOrder({k: 'align'}); else if (d == 'lock') { const x = Hn.sel; if (x && Hm.lockOf(Hn.locks, x.id)) helmUnlock(x); else helmLock() } Hn.listNow = true; return }
			const r = (helmState().rows || [])[+b.dataset.i]; if (!r) return; const Hn = helmState(), now = performance.now(), twice = Hn.rowClick && Hn.rowClick.x === r.x && now - Hn.rowClick.t < HELMV.twice * 1000; Hn.rowClick = twice ? null : {x: r.x, t: now};
			if (e.button === 2) { const hr = hud.getBoundingClientRect(); helmSelect(r.x); helmMenu({x: (e.clientX - hr.left) * W / hr.width - 200, y: (e.clientY - hr.top) * W / hr.width}, r.x) }
			else if (e.ctrlKey || e.metaKey) { helmSelect(r.x); helmLock(r.x) } else if (twice) helmOrder({k: 'approach'}, r.x); else helmSelect(r.x);
			Hn.listNow = true; e.preventDefault() }) }
	el.hidden = false; const rows = helmRows(), key = Hs.tab + '|' + rows.map(r => (r.x.id || r.name) + ':' + r.stance + (Hs.sel === r.x ? '*' : '') + (r.ship && Hm.lockOf(Hs.locks, r.x.id) ? (Hs.locks.active === r.x.id ? 'A' : 'L') : '')).join(',') + '|' + (Hs.sel ? 1 : 0); Hs.rows = rows;
	const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
	if (el.dataset.key !== key) { el.dataset.key = key; const tabs = [['all', 'All'], ['ships', 'Ships'], ['places', 'Places']], sel = Hs.sel, lk = sel && sel.s && Hm.lockOf(Hs.locks, sel.id);
		el.innerHTML = '<div class="hl-tabs" role="tablist">' + tabs.map(([id, n]) => '<button type="button" role="tab" aria-selected="' + (Hs.tab == id) + '" data-tab="' + id + '">' + esc(tr(n)) + '</button>').join('') + '<span class="hl-n">' + Hs.locks.list.length + '/' + Hm.lockMost(baseShip || ship) + '</span></div>'
			+ '<div class="hl-rows">' + (rows.length ? rows.map((r, i) => { const l = r.ship && Hm.lockOf(Hs.locks, r.x.id); return '<button type="button" class="hl-row' + (Hs.sel === r.x ? ' sel' : '') + (r.stance ? ' st-' + r.stance : '') + '" data-i="' + i + '"><span class="hl-k">' + (l ? (Hs.locks.active === r.x.id ? '◆' : '◇') : r.ship ? '▸' : r.kind == 'star' ? '✶' : '○') + '</span><span class="hl-nm">' + esc(r.name) + '</span><span class="hl-d" data-d="' + i + '">' + esc(H.fmtDist(r.d)) + '</span></button>' }).join('') : '<p class="hl-none">' + esc(tr('Nothing near')) + '</p>') + '</div>'
			+ (sel ? '<div class="hl-do">' + [['approach', 'Approach'], ['orbit', 'Orbit'], ['range', 'Keep at range'], ['align', 'Align']].concat(sel.s && sel.cs ? [['lock', lk ? 'Unlock target' : 'Lock target']] : []).map(([d, n]) => '<button type="button" data-do="' + d + '">' + esc(tr(n)) + '</button>').join('') + '</div>' : '') }
	else for (const sp of el.querySelectorAll('[data-d]')) { const r = rows[+sp.dataset.d]; if (r) sp.textContent = H.fmtDist(r.d) }
}
function toggleNightVision() {
	if (!game.nv && !M.works(fit, 'sensors')) { say('Night vision: the sensors are down', '#e5484d'); Snd.cue('refused'); return }
	game.nv = !game.nv; say('Night vision ' + (game.nv ? 'on' : 'off'), '#9fb0cc'); Snd.cue(game.nv ? 'faOn' : 'faOff');
}
function toggleFA() {
	if (game.settings.controls.scheme == 'simple' && s.fa) { say('Flight assist stays on with Simple controls (Settings › Controls › Full to switch it off)', '#9fb0cc'); return } Fl.setAssist(s, !s.fa); game.throttle = s.fa ? Math.min(1, len(s.v) / s.spec.vmax) : 0; say('Flight assist ' + (s.fa ? 'on' : 'off'), s.fa ? '#6cc9e8' : '#f2a33a'); Snd.cue(s.fa ? 'faOn' : 'faOff') }
/* (0.8.2) T: whatever is in the reticle (the nearest to its centre of what's within it: within 5°, or the thing's own
   size seen from here if bigger); nothing there, the target stays. Holding T and turning the mouse wheel steps through
   a ship target's modules (subTarget): your guns, and turrets on Manual, aim at that module and hit it hardest */
const RETICLE = {deg: 5, sizeK: 1.2};
function reticleTarget(noShips) {
	const f = game.camF || Fl.forward(s), from = game.camP || s.p;
	let best = null, ba = Infinity;
	for (const x of instList()) {
		if (noShips && x.kind == 'ship') continue;
		const p = x.s ? x.s.p : posOf(x); if (!p) continue;
		const d = sub(p, from), L = len(d); if (L < 1) continue;
		const a = Math.acos(Math.max(-1, Math.min(1, dot(d, f) / L))), lim = Math.max(RETICLE.deg * Math.PI / 180, Math.atan2((x.s ? x.s.radius : x.radius || (x.def && x.def.radius) || 0) * RETICLE.sizeK, L));
		if (a <= lim && a < ba) { ba = a; best = x }
	}
	if (!best) {   /* (cruise plan, Part 8: nothing else there, a wake in it is read; a gamepad has no key of its own for them) */
		for (const w of (game.wakes || []).filter(wakeIn)) { const d = sub(w.p, from), L = len(d), a = L > 1 ? Math.acos(Math.max(-1, Math.min(1, dot(d, f) / L))) : 9; if (a <= RETICLE.deg * Math.PI / 180 && a < ba) { ba = a; best = w } }
		if (best) { wakeNav(best); return }
	}
	if (!best) { say('Nothing in your reticle' + (instTarget() ? ': still targeting ' + pname(instTarget()) : ''), '#9fb0cc'); Snd.cue('tick'); return }
	if (best != game.tgt) game.sub = null;
	game.tgt = best; say('Target: ' + tname(best)); Snd.cue('tick');
}
/* hold T and turn the wheel: the target ship's modules, one by one, then the whole ship again */
function subTarget(step) {
	const T = instTarget(); if (!T || T.kind != 'ship' || !T.cs) { say('Sub-targets: target a ship first', '#9fb0cc'); Snd.cue('tick'); return }
	const L = [null, ...T.cs.fit.modules.map(m => m.id)], i = Math.max(0, L.indexOf(game.sub || null));
	game.sub = L[(i + step + L.length) % L.length];
	const m = game.sub && M.get(T.cs.fit, game.sub);
	say(m ? 'Sub-target: ' + m.name + ' · ' + Math.round(100 * m.hp / m.max) + '%' : 'Sub-target: the whole ship', '#6cc9e8'); Snd.cue('tick');
}
function nextTarget(noShips) {
	const L = instList().filter(x => !noShips || x.kind != 'ship');
	if (!L.length) { game.tgt = null; say('Nothing to target here: ' + keyOf('navTarget') + ' picks a navigation target', '#9fb0cc'); Snd.cue('tick'); return }
	const i = L.indexOf(instTarget()); game.tgt = L[(i + 1) % L.length]; say('Target: ' + tname(game.tgt)); Snd.cue('tick');
}
/* the next navigation target: the port, the surface ports, the worlds, the stars (Period) */
function nextNav() {
	/* (0.9.92) a wake not looked at yet comes first: it does not last */
	const w = (game.wakes || []).filter(x => !x.seen && wakeIn(x)).pop(); if (w) { wakeNav(w); return }
	const L = navList(), i = L.indexOf(navTarget()), to = L[(i + 1) % L.length]; if (isWake(to)) { wakeNav(to); return }
	game.nav = to; say('Navigation: ' + pname(game.nav) + ' · ' + H.fmtDist(Math.max(0, len(sub(posOf(game.nav), s.p)) - (isPort(game.nav) ? 0 : radiusOf(game.nav) || 0))), '#6cc9e8'); Snd.cue('tick');
}
/* the navigation list (navpick.js; the owner, 2026-12-25): held, the system's navigation targets at the left of the screen,
   moved by the mouse wheel; let go, the one at its middle is the navigation target. The ship flies on meanwhile */
const navPickCan = () => !game.docked && !(game.jump && game.jump.tunnel != null) && pilot.conscious && !game.thrown;
const navDist = x => Math.max(0, len(sub(posOf(x), s.p)) - (isPort(x) ? 0 : radiusOf(x) || 0));
function navPickStep(dt) {
	const P = game.navPick, held = RG.down('navList') || !!game.padNav, fresh = held && !game.navHeld; game.navHeld = held;   /* (put away while held, it opens again only at the next press) */
	if (!P) { if (fresh) { const now = navTarget(); if (now) { game.navPick = Np.open(navList(), now, navDist); Snd.cue('tick') } } return }
	Np.refresh(P, navList());
	if (held && P.list.length) { Np.glide(P, dt, game.settings.a11y.motion); return }
	game.navPick = null; const to = P.list[P.i]; if (!to || to == navTarget()) return;
	if (isWake(to)) { wakeNav(to); return }
	game.nav = to; say(tr('Navigation') + ': ' + pname(to) + ' · ' + H.fmtDist(navDist(to)), '#6cc9e8'); Snd.cue('tick');
}
/* each tab's icon, colour and words (navicons.js). A world's type is told once you have found it: explore.js's record, as the
   orrery shows it (the arrival sweep in your sensor's reach, a nav beacon's data, flying near, a survey or a landing) */
const navAbout = x => Ni.about(x, {star: game.star, port: game.port, seen: n => X.hasSeen(game.P, game.star.id, n), mine: q => q.colony && !((Co.worldColonyAt(game.P, game.star.id) || {}).foreign)});
function navPickHud() {
	const P = game.navPick; if (!P || !P.list.length) return null; const now = navTarget();
	return {pos: P.pos, sel: P.i, title: tr('Navigation').toUpperCase(), items: P.list.map(x => { const b = navAbout(x); return {icon: b.icon, group: b.group, mine: b.mine, name: isWake(x) ? x.ship || x.name : pname(x), kind: x.kind == 'fight' ? fightCount(x.W) : b.words.map(w => tr(w)).join(' · ') + (isWake(x) ? ' · ' + fmtClock(Kz.wakeLeft(x, game.t)) : ''), dist: H.fmtDist(navDist(x)), now: x == now} })};
}
const keyOf = a => (RG.bindings()[a] || []).map(St.keyName)[0] || tr('Unbound');
/* (cruise plan, Part 8) what the player has in hand, 'touch', 'pad' or 'keys'; and what does an action there: the button's
   name on touch, the gamepad's button, else the key. By touch, TARGET and by gamepad the target button also take a wake
   in the reticle; the missile button starts the cruisebreaker in cruise, where there is nothing to fire (breakerPad) */
const inHand = () => touchShown() ? 'touch' : RG.lastInput == 'pad' ? 'pad' : 'keys';
const ON_TOUCH = {navTarget: 'TARGET', navList: 'TARGET', cruise: 'CRUISE', map: 'MAP', help: 'II'}, ON_PAD = {navTarget: 'target', navList: 'target', breaker: 'missile', help: 'pause'};
function inKey(a) {
	const by = inHand(), pad = x => (RG.bindings()[x] || []).find(c => c.startsWith('pad:'));
	if (by == 'touch') return a == 'breaker' ? tr('BREAK') : ON_TOUCH[a] || tr('Radial menu');
	const c = by == 'pad' && (pad(a) || ON_PAD[a] && pad(ON_PAD[a])), k = c ? St.keyName(c) : keyOf(a); return /^[!-/:-@[-`{-~]$/.test(k) ? '[' + k + ']' : k;   /* (a full stop by itself would be lost in a sentence) */
}
/* the cargo hatch: shut, open, or (broken) jammed open */
const hasHatch = () => !!M.get(fit, 'hatch');
const hatchOpen = () => hasHatch() && (game.hatch || !M.works(fit, 'hatch'));
function toggleHatch() {
	if (!hasHatch()) { say('The ' + ship.name + ' has no hold, so no cargo hatch', '#f2a33a'); Snd.cue('refused'); return }
	if (!M.works(fit, 'hatch')) { say('Cargo hatch jammed open: repair it at a port', '#e5484d'); Snd.cue('refused'); return }
	if (game.cruise.on) { say('Drop out of cruise to open the hatch', '#f2a33a'); Snd.cue('refused'); return }
	game.hatch = !game.hatch;
	say(game.hatch ? 'Cargo hatch open: scooping trim. Drift onto a canister under 20 m/s.' : 'Cargo hatch shut', '#6cc9e8'); Snd.cue('hatch');
}
/* the hatch shuts itself for cruise and jumps (it can't if it's jammed) */
function shutHatch(why) { if (game.hatch && M.works(fit, 'hatch')) { game.hatch = false; say('Cargo hatch shut for ' + why); Snd.cue('hatch') } }
function nearestHostile() {
	const h = shipsHere().filter(n => !n.cs.dead && isHostile(n)).sort((a, b) => len(sub(a.s.p, s.p)) - len(sub(b.s.p, s.p)))[0];
	if (!h) { say('No hostiles on the scanner'); Snd.cue('tick'); return }
	game.tgt = h; say('Target: ' + tname(h) + ' · ' + H.fmtDist(len(sub(h.s.p, s.p))), '#e5484d'); Snd.cue('tick');
}
/* ---------------- the traffic controllers (L2.4: traffic.js) ----------------
   one for each port of the system, space or surface, made when first asked (its NPC traffic already under way) */
/* ---------------- traffic (L2.6, 0.3.11) ----------------
   The controllers' NPC arrivals and departures, at ports within 15 km of you, are flown: an arrival from 5 to 7 km
   out on its Autopilot Computer to its pad (into the mouth of a space port, down onto a pad on the ground), gone
   once it's down; a departure out of the mouth or up off its pad and away, gone at 11 km. Four at most in sight at
   once (the rest come and go unseen, as before). Fired on, one flies as any trader would */
const TRAFFIC = {near: 15000, max: 4, spawn: [5000, 7000], gone: 11000, life: 420, who: ['trader', 'courier', 'passenger', 'miner', 'colonist', 'prospector']};
function trafficHull(size) {
	const ok = S.ships().filter(x => !x.precursor && x.who.some(w => TRAFFIC.who.includes(w)) && Atc.classOf(x) == size);
	return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
}
/* (0.9.101) the other ships about the port's mouth, for the lanes and the giving way (autopilot.js): everyone but `me`
   (an NPC, or null for the pilot) */
function mouthOthers(me, at) {
	const out = [], st = at || scene.station; if (!st) return out;   /* (the ships about that mouth: the port's, or its drydock's) */
	if (me && s && !game.docked) out.push({p: s.p, v: s.v, r: s.radius || ship.length / 2});
	for (const n of game.npcs) { if (n === me || n.gone || n.cz || !n.s || len(sub(n.s.p, st.c)) > 6000 || (dd && n.traffic && !n.traffic.surface && (n.traffic.port == DRY_ID) != (st == dd))) continue; out.push({p: n.s.p, v: n.s.v, r: n.s.radius || n.ship.length / 2}) }
	return out;
}
function trafficEvent(portId, e) {
	if (!wingKeeps()) return;   /* (0.6.3: a guest's traffic, like its other ships, comes from the host's game; 0.6.4: unless it's away) */
	if (!s || game.docked || game.jump || game.npcs.filter(n => n.traffic).length >= TRAFFIC.max) return;
	const dry = portId == DRY_ID, at = dry ? (dd && dryPort() ? {port: dryPort(), name: dd.name, d: len(sub(s.p, dd.c))} : null) : portsNear().find(x => x.port.id == portId); if (!at || at.d > TRAFFIC.near) return;
	const hull = trafficHull(e.size); if (!hull) return;
	const surface = !!at.port.surface, owner = surface ? at.port.owner : game.port && game.port.owner, rnd = Math.random;
	let p, q, away = null;
	if (!surface) {
		const st = dry ? dd : scene.station; if (!st) return;   /* (the drydock's traffic by the drydock's mouth) */
		/* (hulls this long do not pass each other in the mouth: the drydock's controller moves one at a time; another due meanwhile
		   comes or goes unseen) */
		if (dry && game.npcs.some(n => n.traffic && n.traffic.port == DRY_ID && !n.gone)) return;
		const D = st.def.dock;
		if (e.k == 'npcIn') { const a = rnd() * 2 * Math.PI, r = 800 + rnd() * 2500, L = [Math.cos(a) * r, Math.sin(a) * r, D.z + TRAFFIC.spawn[0] + rnd() * (TRAFFIC.spawn[1] - TRAFFIC.spawn[0])]; p = Sc.toWorldPt(st, L); q = Sc.lookRotation(norm(sub(st.c, p)), st.y) }
		else {
			/* (0.9.101) out in its own lane, and only when nothing coming in would meet it in the mouth (it leaves unseen otherwise) */
			const mine = mouthOthers(null, st); if (s && !game.docked) mine.push({p: s.p, v: s.v, r: s.radius || ship.length / 2});
			if (!Ap.mouthFree(st, Sc, mine, hull.length / 2)) return;
			const lp = Ap.lanePoint(st, Ap.laneOf(st, hull.length / 2, -1), game.t, Sc); p = Sc.toWorldPt(st, [lp[0], lp[1], D.z - 30]); q = Sc.lookRotation(st.axis, st.y);
			if (game.clearance && game.clearance.port == clearFor(st) && !game.docked && len(sub(s.p, st.c)) < 5000) say(st.name + ': traffic leaving the mouth', '#9fb0cc');
		}
	} else {
		const P = padWorld(at.sp, e.pad), e0 = Math.abs(P.up[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], h0 = norm(sub(e0, mul(P.up, dot(e0, P.up)))), h1 = cross(P.up, h0), a = rnd() * 2 * Math.PI;
		away = add(mul(h0, Math.cos(a)), mul(h1, Math.sin(a)));
		if (e.k == 'npcIn') { const d = TRAFFIC.spawn[0] + rnd() * (TRAFFIC.spawn[1] - TRAFFIC.spawn[0]); p = add(P.p, add(mul(away, d), mul(P.up, 1500))); q = Sc.lookRotation(norm(mul(away, -1)), P.up) }
		else { p = add(P.p, mul(P.up, Ld.lowest(hull, true, 0).d + 0.5)); q = Sc.lookRotation(away, P.up) }
	}
	const n = {role: 'trader', faction: owner || null, ship: hull, where: 'arrival', range: 1, ai: 'hold', traffic: {port: portId, pad: e.pad, size: e.size, way: e.k == 'npcIn' ? 'in' : 'out', surface, sp: at.sp, away, born: game.t}};
	place([n]);
	n.s.p = p; n.s.q = q; n.s.v = [0, 0, 0]; n.home = p; n.pos = n.s.p;
}
function trafficFly(n, dt) {
	const T = n.traffic;
	if (game.t - T.born > TRAFFIC.life) { n.gone = true; return }
	n.s.grav = Sc.gravityAt(scene, n.s.p);
	if (!T.surface) {
		const st = T.port == DRY_ID ? dd : scene.station; if (!st) { n.gone = true; return }
		if (T.way == 'in') {
			const r = Ap.dockStation(n.s, st, null, Sc, {t: game.t, others: mouthOthers(n, st)}); Fl.step(n.s, r.input, dt, r.frame);   /* (0.9.101: its lane, and giving way) */
			const dk = Sc.dockCheck(st, n.s, game.t, true); if (dk && dk.ok === true) n.gone = true;
		} else { const r = Ap.departStation(n.s, st, Sc, {t: game.t, others: mouthOthers(n, st)}); Fl.step(n.s, r.input, dt, r.frame); if (r.out > TRAFFIC.gone && !cruDepart(n)) n.gone = true }   /* (0.9.88: into cruise) */
	} else {
		const sp = T.sp, P = padWorld(sp, T.pad), wf = Sc.worldFrame(sp.body), gv = Fl.frameAt(wf, n.s.p).v, frame = Sc.gravityWell(scene, n.s.p) ? wf : null;
		if (T.way == 'in') {
			const r = Ap.dockGround(n.s, P.p, P.up, gv, frame, Ld.TOUCH[Ld.padFor(n.ship.size)].vz, Ld.lowest(n.ship, true, 0).d);
			Fl.step(n.s, r.input, dt, frame); if (r.h <= 0.3) n.gone = true;
		} else { const r = Ap.departGround(n.s, P.p, P.up, gv, frame, T.away); Fl.step(n.s, r.input, dt, frame); if (len(sub(n.s.p, P.p)) > TRAFFIC.gone && !cruDepart(n)) n.gone = true }
	}
	n.pos = n.s.p;
}

/* ---------------- a forward base's turrets (L2.6, 0.3.11) ----------------
   Two on each forward base within 20 km of you, on its site: they turn (90° a second) and fire their fixed guns (a
   pulse laser and a light gatling each) at the holder's enemies within 4 km: pirates, the other side of its war,
   and you if you're its enemy or wanted in its coin. They can be shot down */
const TURRET = {per: 2, near: 20000, keep: 25000, range: 4000, turn: Math.PI / 2, aim: 3 * Math.PI / 180, up: 14, spread: 60,
	hull: {id: 'turret', name: 'Defence turret', size: 'S', role: 'turret', hull: 900, shield: 400, speed: 0, agility: 0, cargo: 0, jump: 0, hard: [2, 0, 0, 0], length: 8, value: 0, who: [], maker: 'turret', makerName: 'Base defences'}};
function turretSite(n) { const at = surfacePortAt(n.base), E0 = at.rot.slice(0, 3); return add(at.pos, add(mul(at.up, TURRET.up), mul(E0, n.slot * TURRET.spread - TURRET.spread / 2))) }
function turretsNear() {
	if (!s || game.docked) return;
	for (const sp of game.surfacePorts || []) {
		if (sp.q.kind != 'base') continue;
		const d = len(sub(s.p, surfacePortAt(sp).pos)), have = game.npcs.filter(n => n.role == 'turret' && n.base == sp);
		if (d > TURRET.keep) { for (const n of have) n.gone = true; continue }
		if (d > TURRET.near || have.length) continue;
		for (let k = 0; k < TURRET.per; k++) {
			const n = {role: 'turret', faction: sp.q.owner || null, war: true, ship: TURRET.hull, where: 'arrival', range: 1, ai: 'hold', base: sp, slot: k, cargo: []};
			place([n]); n.s.p = turretSite(n); n.s.q = Sc.lookRotation(norm(sub(s.p, n.s.p)), surfacePortAt(sp).up); n.pos = n.s.p; n.home = n.s.p;
			n.name = sp.q.name + ' turret ' + 'AB'[k];
		}
	}
}
function turretStep(n, dt) {
	const P = game.P, at = surfacePortAt(n.base);
	n.s.p = turretSite(n); n.s.v = Fl.frameAt(Sc.worldFrame(n.base.body), n.s.p).v; n.s.w = [0, 0, 0]; n.pos = n.s.p;
	if (game.t >= n.next) {
		n.next = game.t + 0.5;
		let best = null, bd = TURRET.range;
		if (En.hostile(P, n)) { const d = len(sub(s.p, n.s.p)); if (d < bd) { bd = d; best = ME } }
		for (const o of game.npcs) if (o != n && !o.cs.dead && o.role != 'turret' && En.enemies(n, o, P)) { const d = len(sub(o.s.p, n.s.p)); if (d < bd) { bd = d; best = o } }
		n.foe = best;
	}
	const f = n.foe, tgt = f == ME ? (cloaked() ? null : {p: s.p, v: s.v, a: s.acc, id: 'me'}) : f && !f.cs.dead ? {p: f.s.p, v: f.s.v, a: f.s.acc, id: f.id} : null;
	if (!tgt) return;
	/* turn towards it, at most 90° a second, and fire when it's in line */
	const want = norm(sub(tgt.p, n.s.p)), fw = Fl.forward(n.s), ang = Math.acos(Math.max(-1, Math.min(1, dot(fw, want)))), k = ang > 1e-6 ? Math.min(1, TURRET.turn * dt / ang) : 1;
	const nf = norm(add(mul(fw, 1 - k), mul(want, k)));
	n.s.q = Sc.lookRotation(nf, Math.abs(dot(nf, at.up)) > 0.98 ? norm(cross(nf, [0.3, 0.2, 0.9])) : at.up);
	if (ang < TURRET.aim + TURRET.turn * dt && len(sub(tgt.p, n.s.p)) < TURRET.range && !inZone(n.s.p)) { const shot = C.fire(n.cs, n.s, game.t, tgt, game.shots); if (shot && len(sub(s.p, n.s.p)) < 3000) gunSounds(n.cs, atOf(n.s.p)) }
}
/* ---------------- sites on the ground (L4.2: sites.js; docs/plan-rifthelm-sites.md) ----------------
   A ruin world's ruin field, or its builders' outlying waystation on another body: drawn within 30 km (in full within
   6 km), their plazas and vault levelled into the ground (terrain.js flats), the structures standing on the ground as
   it lies. Found by the ruin world's survey from orbit, a ground scan within 5 km, or coming within 1.5 km. Surveyed
   from the ground a structure at a time (hover within 80 m or land within 150 m, 8 s, a working cartographic
   sensor), and the vault opened by landing on its plaza for 20 s: its cache set out as canisters on the plaza.
   (Crash sites come with L4.6, the wardens and the vault's sentinels with L4.2b. L4.5: Precursor sites in the Rift:
   guardian pylons, a vault sealed until all but one structure is surveyed, Precursor relics, a lodestone.) */
/* (L4.4) unstable.js: hollows beside some structures, that a landing brings down: pits in the ground, kept in the site's
   record, with an undercroft each on their floor */
const Ug = window.RiftUnstable;
const GSITE = {far: 30000, hi: 6000, near: 6000, see: 1500, scan: 5000};
const gsLevelled = new Set();
function groundSites(star) {
	const St = window.RiftSites; if (!St || !window.RiftTerrain) return [];
	const own = game.own || {}, list = St.sitesAt(star, F.seasonOf(game.day), {space: own.contested ? 'contested' : own.owner ? 'claimed' : 'unclaimed', port: !!(game.ports || []).length, holder: own.owner || null}).concat(vtHere() ? Vt.sites(game.P, star.id) : []);   /* (and the story's vault, for the pilot it has come to: vaults.js) */
	const out = [];
	for (const x of list) {
		if (x.kind != 'field' && x.kind != 'outlier' && x.kind != 'precursor') continue;
		const body = scene.bodies.find(b => b.name == x.world); if (!body) continue;
		const g = {x, body, star: star.id, dir: x.dir, Lo: St.layout(x), name: x.kind == 'field' ? 'Ruin field' : x.kind == 'precursor' ? 'Precursor site' : 'Outlying ruin'};
		g.pieces = St.pieces(g.Lo);
		/* the site's own east and north on its world (as a port's), and each piece's direction from the centre */
		const d = g.dir, e0 = Math.hypot(d[0], d[1]) > 1e-6 ? [-d[1], d[0], 0] : [1, 0, 0], el = Math.hypot(...e0), e = e0.map(v => v / el), n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
		g.e = e; g.n = n;
		const at = c => norm(add(d, add(mul(e, c[0] / body.radius), mul(n, c[1] / body.radius))));
		for (const pc of g.pieces) {
			pc.dir = at(pc.c);
			/* plazas and the vault are levelled (once a world); a structure stands at the lowest of its foot, so none floats */
			if (pc.flat && !gsLevelled.has(body.name + '|' + x.id + '|' + pc.key)) { Te.addFlat(body, pc.dir, pc.r + 3, pc.r * 0.5 + 6); gsLevelled.add(body.name + '|' + x.id + '|' + pc.key) }
		}
		for (const pc of g.pieces) {
			if (pc.flat) { pc.h = Te.height(body, pc.dir); continue }
			const k = pc.r * 0.8; pc.h = Math.min(...[[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]].map(o => Te.height(body, at([pc.c[0] + o[0], pc.c[1] + o[1]]))));
		}
		g.hollows = Ug ? Ug.hollows(x, g.Lo) : []; for (const h of g.hollows) h.dir = at(h.c);
		g.tgt = {kind: 'groundsite', surface: true, g, body, name: g.name + ' · ' + x.world, radius: 30, get pos() { return gsAt(g, [0, 0]).pos }};
		out.push(g);
	}
	/* (L4.4) the pits this pilot has opened here, in the ground again (and none of another pilot's) */
	for (const b of new Set(out.map(g => g.body))) pitsOf(b, out);
	for (const g of out) for (const h of g.hollows) if (hollowOpen(g, h, star.id)) croftPiece(g, h);
	return out;
}
const hollowOpen = (g, h, sid) => !!game.P && Ug.isOpen(X.siteRec(game.P, sid || game.star.id, g.x.id), h.n);
/* a world's pits put into its ground (terrain.js), from the records; its tiles made anew where that changed them */
function pitsOf(b, gs, sid) {
	const list = (gs || game.gsites).filter(g => g.body === b).flatMap(g => g.hollows.filter(h => hollowOpen(g, h, sid || g.star)));
	if (!Te.setPits(b, list) || TILES.world != b.name) return;
	for (const id of [...TILES.built.keys()]) { const [, res, f, L, i, j] = id.split(':').map(Number), t = {f, L, i, j}; if (!list.some(q => Te.showsPit(b, t, res, q))) continue; const m = Te.build(b, t, res); R.upload(id, m.mesh); TILES.built.set(id, {centre: m.centre, tris: m.tris}) }
}
/* the undercroft on a pit's floor: a piece of the site, a target and a structure to survey, as the others are */
function croftPiece(g, h) {
	const pc = {key: 'u' + h.n, c: h.c, r: h.floor, flat: false, dir: h.dir, h: Te.height(g.body, h.dir), croft: h, struct: {type: 'undercroft', n: h.n, h: 6, r: h.floor}, parts: Ug.parts(g.x, g.Lo, h)};
	g.pieces.push(pc); return pc;
}
/* where a place on a site is now, its world turning: {pos, up, rot} (pc: a piece, at its own ground) */
function gsAt(g, c, pc) {
	const b = g.body, bf = Sc.bodyFrame(b, Sc.turnOf(b, spinDay(), game.t)), W = v => add(add(mul(bf.x, v[0]), mul(bf.y, v[1])), mul(bf.z, v[2]));
	const dir = pc ? pc.dir : norm(add(g.dir, add(mul(g.e, c[0] / b.radius), mul(g.n, c[1] / b.radius)))), h = pc ? pc.h : Te.height(b, dir);
	const up = W(dir), e1 = norm(sub(W(g.e), mul(up, dot(W(g.e), up)))), n1 = cross(up, e1);
	return {pos: add(b.pos, mul(up, b.radius + h)), up, rot: mat3(e1, n1, up)};
}
const gsFound = g => X.found(game.P, game.star.id, g.x.id);
function gsFind(g, how) {
	if (!X.find(game.P, game.star.id, g.x.id, game.day)) return false;
	X.siteSeen(game.P, game.star, g.x, (game.ports || []).length > 0, game.day);
	say(how + ': ' + (g.x.kind == 'precursor' ? 'a Precursor site on ' + g.x.world + ', whole and unweathered: guardian pylons stand round a sealed vault' : (g.x.kind == 'field' ? 'a ruin field' : 'an outlying ruin of its builders, a waystation') + ' on ' + g.x.world + ' (' + (g.x.peopleName ? 'the ' + g.x.peopleName + ' people\'s' : 'an old people\'s') + ')') + '. A navigation target now', g.x.kind == 'precursor' ? '#c9a0ff' : '#f2d36a'); Snd.cue('chart');
	persist(); return true;
}
/* the ruin world's survey from orbit: a field on it marked; a waystation's body named */
function gsSurveyed(p) {
	for (const g of game.gsites || []) {
		if (g.x.world == p.name) gsFind(g, 'The survey marks it');
		else if (g.x.of == p.name && !gsFound(g)) say('The ruin\'s records name ' + g.x.world + ': its builders kept a waystation there. Survey it, or scan its ground', '#f2d36a');
	}
}
/* a ground scan: a site within 5 km of here */
function gsScanned(b, here) {
	for (const g of game.gsites || []) if (g.body === b && Math.acos(Math.max(-1, Math.min(1, dot(g.dir, here)))) * b.radius < GSITE.scan) gsFind(g, 'Ground scan');
}
/* what a structure is called */
const gsName = pc => (pc.struct.fallen ? 'fallen ' : '') + pc.struct.type.replace('ringwall', 'ring wall').replace('mound', 'stepped mound').replace('shell', 'shell dome').replace('pillars', 'pillar field').replace('walls', 'grid of walls').replace('warden', 'a warden\'s remains').replace('pylon', 'a fallen pylon').replace('lattice', 'lattice arch').replace('anchor', 'anchor ring').replace('well', 'stepped well');
/* the structures and vault of the site you're near, as targets (U steps through them) */
function gsParts() {
	const out = [];
	for (const g of game.gsites || []) {
		if (!gsFound(g) || len(sub(gsAt(g, [0, 0]).pos, s.p)) > GSITE.near) continue;
		for (const pc of g.pieces) if (pc.struct && (!isGuard(pc.struct.type) || wardenDown(g, pc.struct.n)) || pc.vault) out.push(pc.tgt || (pc.tgt = {kind: 'structure', g, pc, name: pc.vault ? 'the vault' : gsName(pc), radius: Math.max(3, pc.r), get pos() { return add(gsAt(g, null, pc).pos, mul(gsAt(g, null, pc).up, pc.vault ? 2 : Math.min(30, (pc.struct.h || 4) / 2))) }}));
	}
	return out;
}
/* each frame: found by coming near; a structure surveyed; the vault opened */
function gsStep(dt, cruising) {
	if (!game.gsites || !game.gsites.length || cruising) return;
	wardensNear();   /* (L4.2b) */
	for (const g of game.gsites) if (len(sub(gsAt(g, [0, 0]).pos, s.p)) < Sa.LAW.from) rivalsLook(g);   /* (L4.7) */
	if (Ug) looseGround(dt);   /* (L4.4) */
	if (game.vaultWave && game.t >= game.vaultWave.t) { const w = game.vaultWave; game.vaultWave = null; if (w.star == game.star.id) { if (w.site) guardianPair(w.site); else { sentinels(w.body); say('The vault\'s opening has woken more of the old defences: sentinels coming down from orbit', '#e5484d') } } }
	const P = game.P, sens = M.works(fit, 'sensors') && ship.utility.carto;
	for (const g of game.gsites) {
		const c = gsAt(g, [0, 0]), d = len(sub(c.pos, s.p)); if (d > GSITE.near) continue;
		if (d < GSITE.see + g.x.radius) gsFind(g, 'Sighted');
		if (!gsFound(g)) continue;
		const rec = X.siteRec(P, game.star.id, g.x.id) || {b: 0}, St = window.RiftSites;
		/* a structure: the targeted one if it's in range, else the nearest in range */
		if (sens) {
			let best = null;
			for (const pc of g.pieces) {
				if (!pc.struct || gsBitDone(pc, rec)) continue;
				if (isGuard(pc.struct.type) && !wardenDown(g, pc.struct.n)) continue;   /* (a warden: its remains, once shot down) */
				const a = gsAt(g, null, pc), top = add(a.pos, mul(a.up, Math.min(pc.struct.h, 40) / 2)), dd = len(sub(top, s.p)) - pc.r;
				const ok = game.landed ? dd < St.SURVEY.land : dd < St.SURVEY.hover;
				if (ok && (!best || (game.tgt && game.tgt.pc == pc) || dd < best.dd) && !(best && game.tgt && game.tgt.pc == best.pc)) best = {pc, dd};
			}
			const key = best && g.x.id + ':' + best.pc.key;
			if (!best) game.gsurvey = game.gsurvey && game.gsurvey.g == g ? null : game.gsurvey;
			else { if (!game.gsurvey || game.gsurvey.key != key) game.gsurvey = {key, g, pc: best.pc, t: 0}; game.gsurvey.t += dt; if (game.gsurvey.t >= St.SURVEY.time) { gsDone(g, best.pc); game.gsurvey = null } }
		}
		/* the vault: landed on its plaza */
		const V = g.Lo.vault, pz = g.Lo.plazas.find(p => p.n == V.plaza);
		if (game.landed && pz && !(rec.b & St.BITS.VAULT)) {
			const pp = gsAt(g, pz.c), seal = St.sealed(g.x, g.Lo, rec.b);
			if (seal.sealed && len(sub(pp.pos, s.p)) < pz.r + 10) { game.vaultT = 0; if (game.sealSaid != g.x.id) { game.sealSaid = g.x.id; say('The vault is sealed: its seams wake as the site is read. Survey ' + seal.left + ' more of its structures', '#c9a0ff'); Snd.cue('refused') } }
			else if (len(sub(pp.pos, s.p)) < pz.r + 10) { game.vaultT += dt; if (game.vaultT >= St.SURVEY.vault) { game.vaultT = 0; gsVault(g, pz) } }
			else game.vaultT = 0;
		} else if (!game.landed) game.vaultT = 0;
	}
}
function gsDone(g, pc) {
	const St = window.RiftSites, P = game.P;
	if (pc.croft) { croftDone(g, pc); return }   /* (L4.4) */
	const ward = isGuard(pc.struct.type);
	if (!X.siteMark(P, game.star, g.x, gsBit(pc), (game.ports || []).length > 0, game.day)) return;
	const y = ward ? {find: pc.struct.type == 'pylon' ? 'a fallen pylon: its shard dark, its seams cold' : 'the remains of a warden: its old laser, cold', ton: false} : St.structYield(g.x, pc.struct.n), a = gsAt(g, null, pc);
	say('Surveyed: ' + (pc.tgt ? pc.tgt.name : pc.struct.type) + ' · ' + y.find + (y.ton ? '. A tonne of Artefacts lies by it: scoop it with the hatch (I)' : '. Nothing more'), y.ton ? '#f2d36a' : '#9fb0cc');
	if (y.ton) game.cans.push(Ca.make('Artefacts', add(a.pos, add(mul(a.up, pc.r * 0.5 + 4), mul(a.rot.slice(0, 3), pc.r + 6))), Fl.frameAt(Sc.worldFrame(g.body), a.pos).v, game.t));
	if (!ward) gsFindArt(g, pc.struct.n);   /* (L4.3) one structure in six holds a find */
	X.groundDone(P, game.star, g.x); settle();
	Snd.cue('chart'); gsAllDone(g); persist();
}
function gsVault(g, pz) {
	const St = window.RiftSites, P = game.P;
	if (!X.siteMark(P, game.star, g.x, St.BITS.VAULT, (game.ports || []).length > 0, game.day)) return;
	const c = St.vaultCache(g.x), a = gsAt(g, pz.c), v = Fl.frameAt(Sc.worldFrame(g.body), a.pos).v, toShip = norm(sub(s.p, a.pos)), side = norm(sub(toShip, mul(a.up, dot(toShip, a.up))));
	for (let i = 0; i < c.tons; i++) { const ang = i / c.tons * Math.PI * 2; game.cans.push(Ca.make(c.good, add(a.pos, add(mul(a.up, 2), add(mul(a.rot.slice(0, 3), Math.cos(ang) * pz.r * 0.55), mul(a.rot.slice(3, 6), Math.sin(ang) * pz.r * 0.55)))), v, game.t)) }
	say('The vault opens: ' + c.tons + ' t of ' + c.good + ' set out on the plaza. Lift off and scoop them with the hatch (I)', '#f2d36a');
	/* (L4.5) a Precursor vault: its own Precursor blueprint (a hull 15%, a weapon 20%, a module 50%) and always a lodestone */
	if (c.preBp != null) { const bp = O.precursorFrom(G.rng(c.preBp), St.SURVEY.pre.bp); if (bp && O.learn(P, bp)) say('In the vault: a blueprint for ' + O.bpName(bp) + '. An artificer can make it, with goods from both sides of the Maw.', '#c9a0ff') }
	if (c.lodestone && window.RiftArtifacts) { const Ar = window.RiftArtifacts, ld = Ar.lodestone(game.star.id, g.x);
		if (ld && Ar.add(P, ld)) say('At the vault\'s heart: ' + Ar.nameOf(ld) + ', a lodestone. A Precursor navigation key: it hums toward the Core. Artifact brokers buy one for ' + Ar.ART.lodestone.toLocaleString('en') + ' SU', '#c9a0ff');
		else if (ld && (P.artifacts || []).length >= Ar.ART.max) say('A lodestone, but your records hold ' + Ar.ART.max + ' finds already: sell or hand some on at an artifact broker', '#f2a33a') }
	if (c.bp && O.learn(P, c.bp)) say('In the vault: a blueprint for ' + (c.bp.id == 'alien' ? 'an alien relay booster (size ' + c.bp.size + ')' : 'an alien dimensional phaser') + '. An artificer can make it.', '#c9a46a');
	gsFindArt(g, 'v');   /* (L4.3) the vault's find */
	X.groundDone(P, game.star, g.x); settle();
	const told = vtOpened(g), wv = told && g.x.story > 0 ? 0 : St.vaultWave(g.x); if (wv) game.vaultWave = {t: game.t + wv, body: g.body, star: game.star.id, site: g.x.kind == 'precursor' ? g.x : null};   /* (L4.2b) half the time, a second wave */
	Snd.cue('docked'); gsAllDone(g); persist();
}
/* ---------------- (L4.4) unstable ground (unstable.js) ----------------
   The ground scan marks a hollow within 1 km (landed, or under 2 km up, for 6 s with working sensors): a red ring on the
   ground, a word on the target card and the HUD's LOOSE GROUND while you're low over it. Landed on one, it goes 3 to 8 s
   after touchdown, with a rumble and dust 1.5 s before; once it rumbles it goes, with you or without. In the fall flight
   assist lets go until you thrust up or throttle up, so a quick hand still breaks it; touch() says how it ends. */
function looseGround(dt) {
	const L = game.loose;
	if (L && (game.landed || L.warned)) {
		L.t += dt;
		if (!L.warned && L.t >= L.h.after - Ug.UG.warn) { L.warned = true; say('The ground rumbles, and dust goes up round the ship: it is giving way. Lift off!', '#e5484d'); Snd.cue('rumble'); game.plumes.push({g: L.g, h: L.h, t0: game.t}); L.g.known = L.g.known || {}; L.g.known[L.h.n] = true }
		if (L.t >= L.h.after) { game.loose = null; pitOpens(L.g, L.h) }
	} else if (L) game.loose = null;   /* (off again before it stirred: it holds) */
	game.overLoose = false;
	const sf = Sc.surfaceState(scene, s, game.t, ship); if (!sf) return;
	const here = Sc.localDir(scene, sf.body, sf.up, game.t), sens = M.works(fit, 'sensors') && (game.landed || sf.alt < Ug.UG.below);
	let looking = false;
	for (const g of game.gsites) {
		if (g.body !== sf.body || !g.hollows.length) continue;
		for (const h of g.hollows) {
			if (hollowOpen(g, h)) continue;
			const d = Ug.from(h.dir, here, g.body.radius), known = g.known && g.known[h.n];
			if (d < h.r) { if (known && sf.alt < 300) game.overLoose = true; if (game.landed && !game.docked && !game.loose) game.loose = {g, h, t: 0, warned: false} }
			if (known || d > Ug.UG.mark || !sens) continue;
			looking = true;
			if ((game.looseT || 0) + dt >= Ug.UG.scan) { (g.known = g.known || {})[h.n] = true; const st = g.Lo.structs.find(x => x.n == h.n), pc = g.pieces.find(p => p.struct === st);
				say('Ground scan: loose ground beside ' + (pc ? (/^[aeiou]/.test(gsName(pc)) ? 'an ' : 'a ') + gsName(pc) : 'a structure') + ', a hollow ' + Math.round(h.r * 2) + ' m across (the red ring). A ship\'s weight will bring it down', '#ff6b5e'); Snd.cue('warning') }
		}
	}
	game.looseT = looking ? (game.looseT || 0) + dt : 0; if (game.looseT > Ug.UG.scan) game.looseT = 0;
}
/* the hollow falls in: into the record and the ground, its undercroft laid open; the ship on it falls */
function pitOpens(g, h) {
	const rec = X.siteSeen(game.P, game.star, g.x, (game.ports || []).length > 0, game.day).rec; if (!Ug.open(rec, h.n)) return;
	const on = game.landed && game.landed.world == g.body.name && Ug.from(h.dir, game.landed.dir, g.body.radius) < h.r, pin = on ? Sc.pinLanded(scene, game.landed, game.t) : null;
	pitsOf(g.body); croftPiece(g, h); Snd.cue('cavein'); game.overLoose = false;
	if (!game.plumes.some(p => p.h === h)) game.plumes.push({g, h, t0: game.t});
	if (pin) { game.landed = null; game.lastAlt = null; game.vaultT = 0; s.p = pin.p; s.q = pin.q; s.v = pin.v.slice(); s.w = [0, 0, 0] }
	say('The ground gives way: a pit ' + Math.round(h.r * 2) + ' m across and ' + Math.round(h.depth) + ' m deep' + (pin ? '. You are falling: thrust up!' : ' opens below you. An undercroft lies bare in its floor'), pin ? '#e5484d' : '#f2a33a');
	persist();
	if (pin) { game.falling = {fa: s.fa}; s.fa = false }
}
/* flight assist takes hold again: at a thrust up or the throttle, on the ground, or wherever the fall is over */
function fallOver() { if (game.falling) { if (s && game.falling.fa) s.fa = true; game.falling = null } }
/* an undercroft surveyed: its cache set out on the pit's floor, and one time in three a find */
function croftDone(g, pc) {
	const rec = X.siteRec(game.P, game.star.id, g.x.id); if (!Ug.done(rec, pc.croft.n)) return;
	const c = Ug.croft(g.x, pc.croft.n), a = gsAt(g, null, pc), v = Fl.frameAt(Sc.worldFrame(g.body), a.pos).v;
	for (let i = 0; i < c.tons; i++) { const an = (i + 0.5) / c.tons * Math.PI * 2; game.cans.push(Ca.make(c.good, add(a.pos, add(mul(a.up, 3), add(mul(a.rot.slice(0, 3), Math.cos(an) * pc.r * 0.5), mul(a.rot.slice(3, 6), Math.sin(an) * pc.r * 0.5)))), v, game.t)) }
	say('Surveyed: the undercroft · a chamber nobody has seen since it was sealed. ' + c.tons + ' t of ' + c.good + ' lie on the pit\'s floor: scoop them with the hatch (I)', '#f2d36a');
	gsFindArt(g, 'u' + pc.croft.n); Snd.cue('chart'); persist();
}
/* drawn: a red ring round each hollow known and not yet open; the dust of one going */
function looseDraw(cam, sun) {
	const out = LAMPS.list;   /* (with the lamps: glows are drawn behind the ground) */
	for (const g of Ug ? game.gsites || [] : []) for (const h of g.hollows) {
		if (!g.known || !g.known[h.n] || hollowOpen(g, h)) continue;
		if (!h.ring) h.ring = [...Array(28)].map((_, i) => { const a = i / 28 * Math.PI * 2, c = [h.c[0] + Math.cos(a) * h.r, h.c[1] + Math.sin(a) * h.r], dir = norm(add(g.dir, add(mul(g.e, c[0] / g.body.radius), mul(g.n, c[1] / g.body.radius)))); return {dir, h: Te.height(g.body, dir)} });
		if (len(sub(gsAt(g, null, h.ring[0]).pos, cam.p)) > 4000) continue;
		for (const q of h.ring) { const a = gsAt(g, null, q); out.push({pos: add(a.pos, mul(a.up, 1.5)), radius: 1.5, col: [1, 0.22, 0.16], alpha: 0.9, min: 0.004, what: 'loose'}) }
	}
	game.plumes = (game.plumes || []).filter(p => game.t - p.t0 < 7);
	for (const p of game.plumes) {
		const t = game.t - p.t0, a = gsAt(p.g, null, {dir: p.h.dir, h: Te.height(p.g.body, p.h.dir) + (hollowOpen(p.g, p.h) ? p.h.depth : 0)}), lit = 0.25 + 0.75 * Math.max(0, dot(a.up, norm(sub(sun.pos, a.pos)))), x = a.rot.slice(0, 3), y = a.rot.slice(3, 6);
		for (let i = 0; i < 30; i++) { const k = (t - (i % 6) * 0.25) / 5; if (k <= 0 || k >= 1) continue; const an = i * 2.399, r = p.h.r * (0.75 + 0.5 * k + 0.1 * (i % 3)); out.push({pos: add(a.pos, add(mul(a.up, 2 + (14 + (i % 5) * 7) * k), add(mul(x, Math.cos(an) * r), mul(y, Math.sin(an) * r)))), radius: 5 + 14 * k, col: [0.62 * lit, 0.55 * lit, 0.45 * lit], alpha: 0.17 * (1 - k) * Math.min(1, k * 8), min: 0.001, what: 'plume'}) }
	}
}
function gsAllDone(g) {
	const St = window.RiftSites, rec = X.siteRec(game.P, game.star.id, g.x.id), n = g.Lo.structs.length;
	let k = 0; for (const st of g.Lo.structs) if (rec.b & St.BITS.struct(st.n)) k++;
	for (const w of g.Lo.wardens) if (rec.b & St.BITS.warden(w.n)) k++;
	const n2 = n + g.Lo.wardens.filter(w => wardenDown(g, w.n)).length, su = St.dataWorth(g.x, rec.b) * (rec.f ? X.EXPLORE.first : 1);
	say('Site data: ' + k + ' of ' + n2 + ' structures' + (rec.b & St.BITS.VAULT ? ', the vault' : '') + ' · worth ' + Math.round(su).toLocaleString('en') + ' SU to cartographers' + (rec.f ? ' (a first discovery)' : ''), '#6cc9e8');
}
/* (L4.3) a find (artifacts.js): into the record; a star chart read at once, marking the nearest ruins it shows */
function gsFindArt(g, slot) {
	const Ar = window.RiftArtifacts, P = game.P; if (!Ar) return;
	const a = Ar.make(game.star.id, g.x, slot, (game.own || {}).owner || null); if (!a) return;
	if (!Ar.add(P, a)) { if ((P.artifacts || []).length >= Ar.ART.max) say('A find, but your records hold ' + Ar.ART.max + ' already: sell or hand some on at an artifact broker', '#f2a33a'); return }
	const nm = Ar.nameOf(a), what = {chart: 'a star chart', inscription: 'an inscription', device: 'a device', relic: 'a relic of note'}[a.k];
	say('A find: ' + nm + ', ' + what + (a.k == 'inscription' ? ' (cartographers buy it; or return it to ' + (a.h ? shortName(a.h) : 'whoever holds this space') + ')' : a.k == 'device' ? ' (an artifact broker can study it, or recycle it)' : a.k == 'relic' ? ' (an artifact broker buys it)' : ''), '#c9a46a');
	if (a.k == 'chart') {
		const here = [game.star.x, game.star.y, game.star.z], marks = Ar.chartMarks(a, here, X.ruinsNear, (sid, pn) => X.surveyed(P, sid, pn)), names = [];
		for (const x of marks) {
			for (const site of window.RiftSites.sitesAt(x.star, 0, {})) if (site.kind == 'field' || site.kind == 'outlier' || site.kind == 'precursor') X.find(P, x.star.id, site.id, game.day);
			names.push(x.star.name + ' (' + x.d.toFixed(1) + ' pc)');
		}
		a.m = marks.map(x => x.star.id);
		/* (L4.5) a Precursor chart also names the nearest anchorage within 40 pc */
		let anc = null;
		if (a.p) for (const R of [20, window.RiftArtifacts.ART.chart.pre]) { const h = T.havensNear(here, R).find(x => x.star.id != game.star.id); if (h) { anc = Object.assign({}, h.star, {d: h.d}); break } }
		if (anc) a.a = anc.id;
		say((names.length ? 'The chart shows ' + names.length + ' more of ' + (a.p ? 'the Precursors\' sites' : 'their ruins') + ': ' + names.join(', ') + '. Marked on your map' : 'The chart shows no ' + (a.p ? 'Precursor site' : 'ruin') + ' you haven\'t surveyed') + (anc ? '. It names an anchorage at ' + anc.name + ' (' + anc.d.toFixed(1) + ' pc)' : ''), a.p ? '#c9a0ff' : '#c9a46a');
	}
}
/* Analysis K on a structure in range: surveyed at once */
function gsScanNow(Tg) {
	const St = window.RiftSites, pc = Tg.pc;
	if (pc.vault) { say('The vault: land on its plaza and hold ' + St.SURVEY.vault + ' s', '#6cc9e8'); return }
	if (!ship.utility.carto) { say('No cartographic sensor: no survey', '#f2a33a'); Snd.cue('refused'); return }
	const a = gsAt(Tg.g, null, pc), dd = len(sub(add(a.pos, mul(a.up, Math.min(pc.struct.h, 40) / 2)), s.p)) - pc.r;
	if (dd > (game.landed ? St.SURVEY.land : St.SURVEY.hover)) { say('Survey: hover within ' + St.SURVEY.hover + ' m of it, or land within ' + St.SURVEY.land + ' m (' + H.fmtDist(Math.max(0, dd)) + ' now)', '#f2a33a'); Snd.cue('refused'); return }
	gsDone(Tg.g, pc); game.gsurvey = null;
}
/* (L4.8, colonies.js) the pilot's own colony's excavation at a ruin: what the card says of it, and its camp at the site's edge */
const digHere = g => { const c = Co.colonyAt(game.P, g.star); return c ? {c, b: Co.digOf(c, g.x.id)} : null };
function digLine(g) {
	const q = digHere(g); if (!q || q.c.stage != 'done') return '';
	return !q.b ? X.excavated(game.P, g.star, g.x) ? 'Your colony can dig here (colonial office)' : '' : q.b.done ? 'Your excavation: ' + Co.COL.dig.rate + ' t of ' + Co.COL.dig.good + ' a day' : 'Your excavation, being built: ' + Math.round(Co.progress(q.b) * 100) + '% of its goods in';
}
function digCamp(g) {
	if (g.camp || !g.star) return; const q = digHere(g); if (!q || !q.b || !q.b.done) return; g.camp = true;
	const b = g.body, k = window.RiftSites.camp(g.x), dir = norm(add(g.dir, add(mul(g.e, k.c[0] / b.radius), mul(g.n, k.c[1] / b.radius)))), at = o => Te.height(b, norm(add(dir, add(mul(g.e, o[0] / b.radius), mul(g.n, o[1] / b.radius)))));
	g.pieces.push({key: 'camp', c: k.c, r: k.r, flat: false, dir, h: Math.min(...[[0, 0], [k.r, 0], [-k.r, 0], [0, k.r], [0, -k.r]].map(at)), parts: k.parts});
}
/* the target card: a site, or one of its structures */
function gsCard(Tg, target) {
	if (Tg.g.crash) return crashCard(Tg, target);   /* (L4.6) */
	const St = window.RiftSites, g = Tg.g, rec = X.siteRec(game.P, game.star.id, g.x.id) || {b: 0};
	let k = 0; for (const st of g.Lo.structs) if (rec.b & St.BITS.struct(st.n)) k++;
	const open = !!(rec.b & St.BITS.VAULT);
	if (Tg.kind == 'groundsite') {
		target.kind = (g.x.kind == 'field' ? 'ruin field' : g.x.kind == 'precursor' ? 'Precursor site' : 'outlying ruin · a waystation') + ' · ' + (g.x.radius * 2 / 1000).toFixed(1) + ' km across' + (g.x.peopleName ? ' · the ' + g.x.peopleName + ' people' : '');
		const seal = St.sealed(g.x, g.Lo, rec.b);
		target.dock = {line1: k + ' of ' + g.Lo.structs.length + ' structures surveyed · the vault ' + (open ? 'open' : seal.sealed ? 'sealed (survey ' + seal.left + ' more)' : g.x.kind == 'precursor' ? 'unsealed' : 'sealed'), line2: digLine(g) || 'Hover within ' + St.SURVEY.hover + ' m of a structure, or land on a plaza (U steps through them)', col: '#f2d36a'};
		return;
	}
	const pc = Tg.pc;
	const sl = St.sealed(g.x, g.Lo, rec.b);
	if (pc.vault) { target.kind = 'the vault · beside plaza ' + g.Lo.vault.plaza; target.dock = open ? {line1: 'Open: its cache is taken', col: '#9fb0cc'} : sl.sealed ? {line1: 'Sealed: survey ' + sl.left + ' more of the site\'s structures', line2: 'Its seams wake as the site is read', col: '#c9a0ff'} : {line1: game.landed && game.vaultT > 0 ? 'Opening… ' + Math.round(100 * game.vaultT / St.SURVEY.vault) + '%' : 'Land on plaza ' + g.Lo.vault.plaza + ' beside it and hold ' + St.SURVEY.vault + ' s', col: '#f2d36a'}; return }
	const done = gsBitDone(pc, rec), gs = game.gsurvey && game.gsurvey.pc == pc;
	target.kind = Tg.name + ' · ' + Math.round(pc.struct.h) + ' m';
	target.dock = done ? {line1: 'Surveyed · ' + (isGuard(pc.struct.type) ? (pc.struct.type == 'pylon' ? 'a fallen pylon' : 'a warden\'s remains') : pc.croft ? 'its cache is out' : St.structYield(g.x, pc.struct.n).find), col: '#9fb0cc'} : !ship.utility.carto ? {line1: 'No cartographic sensor: no survey', col: '#f2a33a'}
		: gs ? {line1: 'Surveying… ' + Math.round(100 * game.gsurvey.t / St.SURVEY.time) + '%', col: '#6cc9e8'} : {line1: 'Survey: hover within ' + St.SURVEY.hover + ' m, or land within ' + St.SURVEY.land + ' m, for ' + St.SURVEY.time + ' s', col: '#9fb0cc'};
	const ho = !pc.croft && !isGuard(pc.struct.type) && g.hollows.find(h => h.n == pc.struct.n);   /* (L4.4) */
	if (ho && g.known && g.known[ho.n] && !hollowOpen(g, ho)) target.dock.line2 = 'Loose ground beside it: the red ring';
}
/* drawn: each piece at its own ground, within 30 km (in full within 6 km) */
function gsDraw(items, cam, sun) {
	const St = window.RiftSites; game.lod.sites = 0;
	for (const g of game.gsites || []) {
		const c = gsAt(g, [0, 0]), d = len(sub(c.pos, cam.p)); if (d > GSITE.far + g.x.radius) continue;
		const det = d < GSITE.hi + g.x.radius ? 'hi' : 'lo'; digCamp(g);
		for (const pc of g.pieces) {
			const id = 'gsite:' + game.star.id + ':' + g.x.id + ':' + pc.key + ':' + det;
			if (!game.portMeshes.has(id)) { game.portMeshes.add(id); R.upload(id, St.pieceMesh(pc, det)) }
			const a = gsAt(g, null, pc); items.push({id, pos: a.pos, rot: a.rot, light: norm(sub(sun.pos, a.pos)), amb: 0.12});
		}
		game.lod.sites++;
	}
}
/* ---------------- crash sites (L4.6: wrecksites.js) ----------------
   Old hulks, this season's fresh wrecks, and the ships that fall in front of you, on the ground of worlds that can be
   landed on. game.crash: [{x (the site), crash: true, body, dir, e, n, Lo, mesh ground, tgt}]. Found by a fresh wreck's
   beacon on arriving, the pulse scanner below a Kármán line (25 km), a ground scan within 5 km, or coming within 1.5 km.
   Landed beside one, its recorder and its data core are taken in 10 s and it is stripped in 30; its hold lies round it.
   In a wing, a guest finds the host's galaxy's wrecks and may strip and scoop them; the recorders and cores are the host's
   (their days are the host's), and only the game that keeps the system marks where a ship fell */
const Wk = window.RiftWrecks, Sa = window.RiftSalvage, Rc = window.RiftRecovery;
const csKnown = g => !!g.x.own || !!Wk.recOf(game.P, game.star.id, g.x);
const csRec = g => Wk.recOf(game.P, game.star.id, g.x);
function crashSites(star) {
	game.falls = []; game.crashT = null; game.lawDone = new Set(); if (!Wk || !game.P || !window.RiftSites || apart()) return [];
	if (!wingGuest()) { Wk.prune(game.P, game.day); ownExpire() }
	return Wk.here(wingGuest() ? null : game.P, star, game.day, Wk.ctxOf(star, game.day, game.own, game.ports)).concat(wingGuest() ? [] : Sa.sites(game.P, star.id, game.day)).map(crashAt).filter(Boolean);
}
function crashAt(x) {
	const body = scene.bodies.find(b => b.name == x.world); if (!body) return null;
	const d = norm(x.dir), e0 = Math.hypot(d[0], d[1]) > 1e-6 ? norm([-d[1], d[0], 0]) : [1, 0, 0];
	const g = {x, crash: true, body, dir: d, e: e0, n: cross(d, e0), Lo: window.RiftSites.layout(x)}, h = S.hull(x.ship) || {name: 'ship', role: 'ship'};
	g.name = x.own ? 'Your own wreck' : x.fallen ? 'Fallen ship' : x.kind == 'hulk' ? 'Old hulk' : 'Fresh wreck'; g.hull = h;
	g.tgt = {kind: 'groundsite', surface: true, g, body, name: g.name + ' · ' + x.world, radius: Math.max(4, x.length / 2), get pos() { const a = gsAt(g, [0, 0]); return add(a.pos, mul(a.up, x.length * 0.06)) }};
	return g;
}
/* on arriving: a fresh wreck whose beacon still calls is a target at once */
function crashArrive() {
	for (const g of game.crash) if (Rv.picked(g.x, game.day)) Rv.strip(game.P, game.star.id, g.x);   /* (L4.7: a wreck you knew, ten days down) */
	for (const g of game.crash) if (g.x.own) say('Your own wreck lies on ' + X.nameOf(game.P, game.star.id, g.x.world) + ' with ' + Sa.tons(g.x.own) + ' t aboard, for ' + Sa.days(Sa.left(g.x.own, game.day)) + ' more. A navigation target', '#f2d36a'); else if (Wk.calling(g.x, game.day)) csFind(g, 'A distress beacon calls');
	if (Rc && !wingGuest()) for (const g of game.crash) if (Rc.wanted(game.P, game.star.id, g.x)) say('The wreck your contract asks after lies on ' + X.nameOf(game.P, game.star.id, g.x.world) + ', ' + crashIs(g) + '. A navigation target', '#f2d36a');   /* (L4.8) */
}
/* (L4.8, recovery.js) recovery contracts: what is due at this port handed over; those a season or a sale has ended */
function rcDeliver(port) { if (!Rc || !game.P || wingGuest() || !port) return; for (const m of Rc.deliver(game.P, port, E.market(game.star, game.day, {port, P: game.P, holder: port.colony ? port.owner : undefined}).holder, game.day)) say('Handed over: the flight recorder from ' + m.world, '#7fd1a8') }
function rcCheck() { if (!Rc || !game.P || wingGuest() || game.pro) return; for (const x of Rc.check(game.P, game.day)) say(x.text, '#f2a33a') }
const crashIs = g => { const h = g.hull, s = (g.x.riftborn ? 'Riftborn ' : '') + h.name + ' (' + h.role + ')'; return (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s };
function csFind(g, how) {
	if (g.x.own || !Wk.find(game.P, game.star.id, g.x, game.day)) return false;
	const x = g.x, age = Math.floor(game.day) - x.day, late = Rv.picked(x, game.day); if (late) Rv.strip(game.P, game.star.id, x);   /* (L4.7) */
	say(how + ': ' + (x.kind == 'hulk' ? 'an old hulk' : 'a fresh wreck') + ' on ' + X.nameOf(game.P, game.star.id, x.world) + ', ' + crashIs(g) + (x.kind == 'hulk' ? ', down since before anyone\'s records' : age < 1 ? ', down today' : ', down ' + age + (age == 1 ? ' day' : ' days')) + (late ? '. Others have stripped it since' + (Wk.recorder(x) ? ': only its recorder is left' : '') : '') + '. A navigation target now', '#f2d36a'); Snd.cue('chart');
	persist(); return true;
}
/* the pulse scanner, below a world's Kármán line: metal on its ground within 25 km */
function crashPulse() {
	const W = Sc.gravityWell(scene, s.p); if (!W) return;
	for (const g of game.crash || []) {
		if (g.body !== W.body) continue; const v = sub(gsAt(g, [0, 0]).pos, s.p), d = len(v); if (d > PULSE.range) continue;
		const up = norm(sub(s.p, g.body.pos)), z = Sc.bodyFrame(g.body, Sc.turnOf(g.body, spinDay(), game.t)).z, no = norm(sub(z, mul(up, dot(z, up)))), ea = cross(no, up), b = (Math.round(Math.atan2(dot(v, ea), dot(v, no)) * 180 / Math.PI) + 360) % 360;
		say('Metal on the ground, ' + H.fmtDist(d) + ', bearing ' + String(b).padStart(3, '0'), '#c9a46a'); csFind(g, 'Pulse');
	}
}
/* docking: the cartographer's charts mark some of the old hulks near */
function crashCharts() { if (!Wk || wingGuest()) return; let n = 0; for (const c of Wk.charted(game.star, game.day)) if (Wk.find(game.P, c.star.id, c.site, game.day)) n++; if (n) say('The cartographer\'s charts mark ' + n + (n == 1 ? ' old hulk' : ' old hulks') + ' within ' + Wk.CS.chart.pc + ' pc (the star map shows ' + (n == 1 ? 'it)' : 'them)'), '#9fb0cc') }
/* how far the ship is from the hull's side (m) */
const crashFrom = g => Math.max(0, len(sub(gsAt(g, [0, 0]).pos, s.p)) - g.x.length / 2);
const canStrip = () => (hasHatch() && M.works(fit, 'hatch')) || (!!ship.tractor && M.works(fit, 'weapons'));
function crashStep(dt, cruising) {
	fallStep(dt); rivalsStep(dt);
	if (cruising || !(game.crash || []).length) return;
	let at = null;
	for (const g of game.crash) {
		const d = len(sub(gsAt(g, [0, 0]).pos, s.p)); if (d < Sa.LAW.from) { patrolLook(g); rivalsLook(g) } if (d > Wk.CS.near + g.x.radius) continue;
		if (d < Wk.CS.see + g.x.length) csFind(g, 'Sighted');
		if (!csKnown(g)) continue;
		/* its hold, on the ground round it: what the pilot has not taken */
		if (g.x.own) ownCans(g); else if (!(game.t < g.canAt)) { g.canAt = game.t + 1; podCan(g); for (const q of Wk.holdLeft(g.x, csRec(g))) if (!game.cans.some(c => c.crash && c.crash.x.id == g.x.id && c.crash.i == q.i)) crashCan(g, q.good, 'hold', q.i, Wk.CS.hold).crash = {x: g.x, i: q.i} }
		if (game.landed && !game.docked && crashFrom(g) < Wk.CS.strip.near && (!at || crashFrom(g) < crashFrom(at))) at = g;
	}
	if (!at) { game.crashT = null; return }
	if (at.x.own) return ownLoad(at, dt);
	const x = at.x, r = csRec(at), T0 = game.crashT && game.crashT.g == at ? game.crashT : (game.crashT = {g: at, rec: 0, core: 0, strip: 0}), near = crashFrom(at) < Wk.CS.rec.near, mine = !wingGuest();
	if (near && mine && Wk.recorder(x) && !Wk.has(r, Wk.REC)) { T0.rec += dt; if (T0.rec >= Wk.CS.rec.time) crashRecorder(at) }
	else if (near && mine && Wk.core(x) && !Wk.has(r, Wk.CORE)) { T0.core += dt; if (T0.core >= Wk.CS.rec.time) crashCore(at) }
	if (!Wk.has(r, Wk.STRIP) && canStrip()) { T0.strip += dt; if (T0.strip >= Wk.CS.strip.time) crashStrip(at) }
}
/* a canister at rest on the ground round a wreck; it stays while you do */
function crashCan(g, good, kind, i, n) {
	const a = gsAt(g, Wk.spot(g.x, g.Lo, kind, i, n)), v = Fl.frameAt(Sc.worldFrame(g.body), a.pos).v, c = Ca.make(good, add(a.pos, mul(a.up, 2)), v, game.t);
	c.v = v.slice(); c.keep = true; game.cans.push(c); return c;
}
function crashRecorder(g) {
	const it = Wk.takeRecorder(game.P, game.star, g.x, game.day, game.P.warEvents || []); if (!it) return;
	const m = Rc && Rc.took(game.P, game.star.id, g.x, it);   /* (L4.8: a contract asked for it) */
	say('Taken: ' + Wk.label(it) + '. It is ' + Wk.hint(it, game.day), '#f2d36a'); if (m) say('Your contract\'s recorder is aboard: ' + Rc.need(m).replace(/^./, c => c.toLowerCase()), '#7fd1a8'); Snd.cue('docked'); persist();
}
function crashCore(g) { const it = Wk.takeCore(game.P, game.star, g.x, game.day); if (!it) return; say('Taken: ' + Wk.label(it) + ', ' + it.su.toLocaleString('en') + ' SU of ' + Wk.hint(it, game.day), '#f2d36a'); Snd.cue('docked'); persist() }
function crashStrip(g) {
	if (!Wk.mark(game.P, game.star.id, g.x, Wk.STRIP)) return;
	const y = Wk.strip(g.x), by = {}; y.goods.forEach((q, i) => { by[q] = (by[q] || 0) + 1; crashCan(g, q, 'scrap', i, y.goods.length) });
	const st0 = game.P.stored = game.P.stored || [], got = []; for (const m of y.modules) if (st0.length < 120) { st0.push(m); got.push(O.CAT[m.id].name + (m.size ? ' ' + m.size : '') + ' (' + Math.round(m.sv * 100) + '% whole)') }
	say('Stripped: ' + y.goods.length + ' t lie round it (' + Object.entries(by).map(([k, v]) => v + ' t ' + k).join(', ') + '). Lift off and scoop them with the hatch', '#f2d36a');
	if (got.length) say('Recovered from it: ' + got.join(' and ') + '. The next port with storage takes ' + (got.length == 1 ? 'it' : 'them') + ' in; the outfitter makes one whole before fitting it', '#c9a46a');
	if (y.bp && O.learn(game.P, y.bp)) say('In its frame: a blueprint for ' + O.bpName(y.bp), '#c9a0ff');
	Snd.cue('docked'); persist();
}
/* ---- a ship that falls: one destroyed below a landable world's Kármán line comes down as a body does, and stays where it hits ---- */
const FALL = {most: 240};
function shipFalls(n, byMe) {
	if (!Wk || !game.P || apart() || !wingKeeps() || wingGuest() || n.member != null || n.warden || n.cruiseShip || ['turret', 'depot', 'sentinel', 'flagship'].includes(n.role) || !n.ship || !S.hull(n.ship.id) || !Wk.CS.step[n.ship.size]) return;
	const W = Sc.gravityWell(scene, n.s.p); if (!W || !Ld.landable(W.body.src).ok) return;
	const f = F.byId(n.faction), gang = n.role == 'pirate' || !f || f.type == 'criminal';
	game.falls.push({b: W.body, p: n.s.p.slice(), v: n.s.v.slice(), q: n.s.q.slice(), t0: game.t, puff: 0, n, o: {ship: n.ship.id, f: gang || n.role == 'riftborn' ? null : f.id, me: !!byMe, r: n.role == 'riftborn'}});
}
function fallStep(dt) {
	for (const x of game.falls || []) {
		const b = x.b; x.v = add(x.v, mul(Sc.gravityAt(scene, x.p), dt)); x.p = add(x.p, mul(x.v, dt));
		const up = sub(x.p, b.pos), alt = len(up) - b.radius, low = alt < Te.bound(b) + 50 && Sc.groundAt(scene, b, x.p, game.t).alt < x.n.ship.length * 0.1;
		if (alt > b.karman * 1.1) x.gone = true; else if (low || game.t - x.t0 > FALL.most) { x.gone = true; fellAt(x, len(sub(x.p, s.p)) < 40000) }
	}
	if (game.falls) game.falls = game.falls.filter(x => !x.gone);
}
function fellAt(x, seen) {
	const dir = Sc.localDir(scene, x.b, norm(sub(x.p, x.b.pos)), game.t), Su = window.RiftSurface;
	/* (a port clears its own site) */
	for (const sp of game.surfacePorts || []) if (sp.body === x.b && Math.acos(Math.max(-1, Math.min(1, dot(sp.dir, dir)))) * x.b.radius < ((Su.KIND[sp.q.kind] || {}).radius || 300) + x.n.ship.length) return;
	const g = crashAt(Wk.fell(game.P, Object.assign({star: game.star.id, world: x.b.name, dir, day: game.day}, x.o))); if (!g) return;
	const live = new Set((game.P.salvage.fallen || []).map(f => f.id)); game.crash = game.crash.filter(q => !q.x.fallen || q.x.own || live.has(q.x.id)); game.crash.push(g); g.t0 = game.t;
	if (seen) { say(x.n.name + ' came down on ' + X.nameOf(game.P, game.star.id, x.b.name) + ': a crash site, and a navigation target now', '#f2d36a'); Snd.cue('boom', Math.max(0.1, Math.min(0.8, 2500 / (len(sub(x.p, s.p)) + 1))), atOf(x.p)) }
	persist();
}
/* drawn: each on its own ground within 30 km, in full within 6; a fresh wreck's beacon; a ship on its way down, and its dust */
function crashDraw(items, cam, sun) {
	game.lod.crash = 0;
	for (const g of game.crash || []) {
		const a = gsAt(g, [0, 0]), d = len(sub(a.pos, cam.p)); if (d > GSITE.far) continue;
		const det = d < GSITE.hi ? 'hi' : 'lo', id = 'crash:' + game.star.id + ':' + g.x.id + ':' + det;
		if (!game.portMeshes.has(id)) { game.portMeshes.add(id); R.upload(id, Wk.mesh(g.x, g.Lo, g.ground || (g.ground = Wk.groundOf(g.dir, g.e, g.n, g.body.radius, q => Te.height(g.body, q))), det)) }
		items.push({id, pos: a.pos, rot: a.rot, light: norm(sub(sun.pos, a.pos)), amb: 0.12}); game.lod.crash++;
		if (Wk.calling(g.x, game.day) && !Wk.has(csRec(g), Wk.REC) && (reduceFlash() || game.t % 1.6 < 0.5)) LAMPS.list.push({pos: add(a.pos, mul(a.up, g.x.length * 0.2 + 3)), radius: 2.5, col: [1, 0.35, 0.15], alpha: 0.95, min: 0.003, what: 'beacon'});
		const t = g.t0 == null ? 99 : game.t - g.t0; if (t < 9) crashDust(a, g.x.length, t, sun);
	}
	for (const x of game.falls || []) {
		const B = R.basis(x.q), k = (game.t - x.t0) * 0.6, c = Math.cos(k), sn = Math.sin(k), u = add(mul(B.u, c), mul(B.f, sn)), f = add(mul(B.f, c), mul(B.u, -sn)), rb = x.o.r && game.npcMeshes.has('rift:' + x.n.ship.length);
		items.push({id: rb ? 'rift:' + x.n.ship.length : npcKey(x.n), pos: x.p, rot: mat3(B.r, u, f), light: norm(sub(sun.pos, x.p)), amb: 0.08});
		LAMPS.list.push({pos: x.p, radius: x.n.ship.length * 0.35, col: [1, 0.5, 0.18], alpha: 0.5, min: 0.002, what: 'fall'});
	}
}
function crashDust(a, L0, t, sun) {
	const lit = 0.25 + 0.75 * Math.max(0, dot(a.up, norm(sub(sun.pos, a.pos)))), x = a.rot.slice(0, 3), y = a.rot.slice(3, 6), R0 = L0 * 0.5 + 8;
	for (let i = 0; i < 26; i++) { const k = t / (6 + (i % 4)); if (k >= 1) continue; const an = i * 2.399, r = R0 * (0.9 + 1.5 * k + 0.12 * (i % 3)); LAMPS.list.push({pos: add(a.pos, add(mul(a.up, 3 + (R0 * 0.5 + (i % 5) * 6) * k), add(mul(x, Math.cos(an) * r), mul(y, Math.sin(an) * r)))), radius: R0 * (0.12 + 0.3 * k), col: [0.62 * lit, 0.55 * lit, 0.45 * lit], alpha: 0.12 * (1 - k) * Math.min(1, k * 8), min: 0.001, what: 'plume'}) }
}
/* ---- (L4.6b, salvage.js) the pilot's own wreck, a wreck's escape pod, and the salvage law ----
   Not for a wing's guest: the days are the host's, so a guest's cargo is lost as before, and pods are the host's to take. The law
   holds for a guest too, in their own name */
/* the ship is lost: where she comes down, if it is a world she can lie on, and what was aboard stays with her for a week */
function ownLost() {
	const P = game.P, n = Tr.held(P); if (!Sa || wingGuest() || !n) return;
	const w = ownFall(), o = w && Sa.lost(P, {star: game.star, world: w.b.name, dir: w.dir, ship: baseShip.id, day: game.day});
	if (o) say('Her cargo, ' + Sa.tons(o) + ' t, lies where she came down, on ' + X.nameOf(P, game.star.id, o.world) + ' at ' + game.star.name + '. It waits there for ' + Sa.OWN.days + ' days', '#f2d36a');
	else { if (P.salvage) delete P.salvage.pods; say('Her cargo is lost with her', '#e5484d') }
}
/* her fall, run through at once: {b, dir (on the turning world)}, or null: above no world she can lie on, or thrown clear of it */
function ownFall() {
	const W = Sc.gravityWell(scene, s.p), b = W && W.body; if (!b || !Ld.landable(b.src).ok) return null;
	let p = s.p.slice(), v = s.v.slice(); const dt = 0.25;
	for (let i = 0; i < 3600; i++) {
		if (len(sub(p, b.pos)) - b.radius < Te.bound(b) + 50 && Sc.groundAt(scene, b, p, game.t).alt < 3) break;
		v = add(v, mul(Sc.gravityAt(scene, p), dt)); p = add(p, mul(v, dt)); if (len(sub(p, b.pos)) - b.radius > b.karman * 1.1) return null;
	}
	let dir = Sc.localDir(scene, b, norm(sub(p, b.pos)), game.t);
	/* (a port clears its own site: she is hauled to its edge) */
	for (const sp of game.surfacePorts || []) {
		if (sp.body !== b) continue; const c = Math.max(-1, Math.min(1, dot(sp.dir, dir))), room = (((window.RiftSurface.KIND[sp.q.kind] || {}).radius || 300) + baseShip.length * 2 + 150) / b.radius; if (Math.acos(c) >= room) continue;
		let e = sub(dir, mul(sp.dir, c)); if (len(e) < 1e-9) e = cross(sp.dir, Math.abs(sp.dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); dir = add(mul(sp.dir, Math.cos(room)), mul(norm(e), Math.sin(room)));
	}
	return {b, dir};
}
/* a week on, what was not fetched is gone */
function ownExpire() {
	if (!Sa || !game.P) return; for (const o of Sa.expire(game.P, game.day)) say('Your wreck on ' + o.world + ' at ' + o.sn + ' has been picked clean by others: ' + Sa.tons(o) + ' t', '#9fb0cc');
	if (game.crash) game.crash = game.crash.filter(g => !g.x.own || Sa.owns(game.P).includes(g.x.own));
}
/* what lies out round it: a dozen canisters, and the next as they are taken */
function ownCans(g) {
	if (game.t < g.canAt) return; g.canAt = game.t + 1; const o = g.x.own; if (Sa.left(o, game.day) <= 0) { game.cans = game.cans.filter(c => c.own !== o); return ownExpire() }
	const out = game.cans.filter(c => c.own === o), used = new Set(out.map(c => c.slot));
	for (const good of Sa.next(o, out.map(c => c.pod ? 'pod' : c.good))) { let i = 0; while (used.has(i)) i++; used.add(i); const c = crashCan(g, good == 'pod' ? 'Escape pod' : good, 'hold', i, Sa.OWN.out); c.own = o; c.slot = i; if (good == 'pod') podLook(c, o.p[0], () => { Sa.tookPod(game.P, o); ownDone(o) }) }
}
function podLook(c, p, take) { c.pod = true; c.mesh = 'pod'; c.radius = 3; c.name = Sa.podName(p); c.what = 'escape pod · 1 t'; c.take = take }
/* its lamp: small, just over it (the one of a distress signal is made to be seen across space, and would hide it here) */
function podLamp(c) { if (!(reduceFlash() || (game.t + c.angle * 0.01) % 1.4 < 0.7)) return; const W = Sc.gravityWell(scene, c.p); LAMPS.list.push({pos: W ? add(c.p, mul(norm(sub(c.p, W.body.pos)), 3)) : c.p, radius: 0.6, col: [1, 1, 1], alpha: 0.9, min: 0.002, what: 'pod'}) }
function ownTook(c) { if (!c.pod) { Sa.took(c.own, c.good); ownDone(c.own) } }
function ownDone(o) { if (Sa.tons(o)) return; say('That was the last of what your wreck held', '#7fd1a8'); Snd.cue('docked'); game.crashT = null; ownExpire(); if (game.tgt && game.tgt.g && game.tgt.g.x.own === o) game.tgt = null; if (game.nav && game.nav.g && game.nav.g.x && game.nav.g.x.own === o) game.nav = null; persist() }
/* landed beside it with a hatch that works: she loads herself, two tonnes a second */
function ownLoad(g, dt) {
	const o = g.x.own, T0 = game.crashT && game.crashT.g == g ? game.crashT : (game.crashT = {g, own: 0, n: 0}); if (!hasHatch() || !M.works(fit, 'hatch')) return;
	for (T0.own += dt; T0.own >= Sa.OWN.load; T0.own -= Sa.OWN.load) {
		const y = Sa.load(game.P, o, Tr.held(game.P), ship.cargo); if (!y) { if (!T0.full) { T0.full = true; if (T0.n) say('Loaded ' + T0.n + ' t from your wreck: the hold is full', '#7fd1a8'); T0.n = 0; persist() } return }
		T0.n++; const i = game.cans.findIndex(c => c.own === o && (y == 'pod' ? c.pod : !c.pod && c.good == y)); if (i >= 0) game.cans.splice(i, 1); Snd.cue('scoop');
		if (!Sa.tons(o)) { say('Loaded ' + T0.n + ' t from your wreck', '#7fd1a8'); ownDone(o); return }
	}
}
function ownCard(Tg, target) {
	const g = Tg.g, o = g.x.own, T0 = game.crashT && game.crashT.g == g ? game.crashT : null, L = Sa.list(o), age = Math.floor(game.day - o.day), hatch = hasHatch() && M.works(fit, 'hatch');
	target.kind = g.hull.name + ' · ' + Math.round(g.x.length) + ' m · ' + (age < 1 ? 'today' : age + (age == 1 ? ' day' : ' days'));
	target.dock = {line1: T0 && T0.own != null && hatch ? (T0.full ? 'Hold full · ' : 'Loading… ') + Sa.tons(o) + ' t left' : 'Your cargo: ' + L.slice(0, 3).join(', ') + (L.length > 3 ? ' and more' : ''), line2: (hatch ? 'Land within ' + Sa.OWN.near + ' m to load' : 'Needs a working hatch') + ' · ' + Sa.days(Sa.left(o, game.day)) + ' left', col: '#f2d36a'};
}
/* a fresh wreck's escape pod, beside it with its lamp lit, while the beacon calls */
function podCan(g) {
	if (wingGuest() || !Sa.hasPod(g.x, csRec(g), game.day) || game.cans.some(c => c.pod && c.of === g)) return;
	const law = lawHere(), poi = g.Lo.pois.find(q => q.type == 'pod'), p = Sa.podOf(g.x, law), c = crashCan(g, 'Escape pod', 'hold', 0, 1), a = gsAt(g, poi ? poi.c : [g.x.length, 0]); c.p = add(a.pos, mul(a.up, 2)); c.pos = c.p; c.of = g;
	podLook(c, p, () => {
		const q = Sa.takePod(game.P, game.star.id, g.x, law, game.day); if (!q) return; say(q.n + ' is aboard, ' + Sa.podHint(q, game.day), '#f2d36a'); if (q.w) lawBreak(q.n + ' aboard, who is wanted', g.x.id + ':pod'); persist();
	});
	if (!g.podSaid) { g.podSaid = true; say('An escape pod lies by the wreck. It answers with a name: ' + p.n + (p.w ? ', wanted by the ' + shortName(law) + '. It is a crime if their patrol sees you take it aboard' : '. Scoop it with the hatch'), p.w ? '#f2a33a' : '#f2d36a') }
}
/* the law here, and the patrol that sees the pilot. A cloaked ship is not seen; a world's ground hides what is behind it */
const lawHere = () => Sa && !apart() ? Sa.lawOf(game.star, game.own) : null;
function lawSeen() {
	const law = lawHere(); if (!law || cloaked()) return null; const W = Sc.gravityWell(scene, s.p), h = W ? Math.min(0, Sc.groundAt(scene, W.body, s.p, game.t).h) : 0;
	return Sa.sees(law, game.npcs.filter(n => !n.cs.dead && !n.gone && n.s).map(n => ({role: n.role, faction: n.faction, p: n.s.p, n})), s.p, scene.bodies.filter(b => b.kind == 'planet').map(b => ({p: b.pos, r: b.radius - 40 + (W && b === W.body ? h : 0)})));
}
/* something unlawful was taken: a crime if it was seen, once for each wreck (key) a visit, however many tonnes */
function lawBreak(what, key) {
	const law = lawHere(), by = law && !game.lawDone.has(key) && lawSeen(); if (!by) return false; game.lawDone.add(key);
	const b = Sa.crime(game.P, law, game.day); say('Crime: a ' + shortName(law) + ' patrol saw you take ' + what + '. A bounty of ' + b.amount.toLocaleString('en-US') + ' ' + b.code + ' is on you.', '#e5484d'); Snd.cue('warning'); persist(); return true;
}
function lawTaken(cans) { for (const c of cans) if (c.good && !c.ore && !c.pod && Sa && Sa.illegal(c.good)) lawBreak(c.good.toLowerCase() + ' from a wreck', c.crash ? c.crash.x.id : String(c.wreck)) }
/* the holder's patrol comes to look at a wreck that calls, some days; it stays a few minutes, then goes */
function patrolLook(g) {
	const L = g.look; if (L) { if (!L.gone && L.ships.length && game.t - L.t > Sa.LAW.stay && !L.ships.some(n => n.foe)) { L.gone = true; const up = gsAt(g, [0, 0]).up, go = L.ships.filter(n => game.npcs.includes(n) && !n.cs.dead); for (const n of go) { n.leaving = true; n.home = add(n.s.p, mul(up, 1e6)) } if (go.length) say('The patrol has seen enough of the wreck, and leaves', '#9fb0cc') } return }
	if (g.x.own || !wingKeeps()) return; g.look = {t: game.t, ships: [], gone: false};
	const law = lawHere(), k = Sa.looks(g.x, law, game.day, Wk.holdLeft(g.x, csRec(g)).map(q => q.good)); if (!k) return;
	const a = gsAt(g, [0, 0]), list = Sa.patrol(law, k, Math.random); place(list); g.look.ships = list.filter(n => n.cs);
	g.look.ships.forEach((n, i) => { const x = a.rot.slice(0, 3), y = a.rot.slice(3, 6), an = i * 2.6 + 0.7, p = add(a.pos, add(mul(a.up, 1300 + 250 * i), add(mul(x, Math.cos(an) * 1800), mul(y, Math.sin(an) * 1800)))); n.s.p = p; n.pos = n.s.p; n.s.v = Fl.frameAt(Sc.worldFrame(g.body), p).v; n.s.q = Sc.lookRotation(norm(cross(a.up, norm(sub(p, a.pos)))), a.up); n.home = add(a.pos, mul(a.up, 1500)) });
	say('A ' + shortName(law) + ' patrol is looking over the wreck: ' + g.look.ships.length + (g.look.ships.length == 1 ? ' ship' : ' ships'), '#9fb0cc');
}
/* its card */
function crashCard(Tg, target) {
	if (Tg.g.x.own) return ownCard(Tg, target);
	const g = Tg.g, x = g.x, r = csRec(g), C0 = Wk.CS, T0 = game.crashT && game.crashT.g == g ? game.crashT : null, left = Wk.holdLeft(x, r).length, has = [], guest = wingGuest(), rk = !guest && Wk.recorder(x), ck = !guest && Wk.core(x), age = Math.floor(game.day) - x.day;
	target.kind = (x.riftborn ? 'Riftborn ' : '') + g.hull.name + ' · ' + Math.round(x.length) + ' m' + (x.kind == 'hulk' ? '' : age < 1 ? ' · today' : ' · ' + age + (age == 1 ? ' day' : ' days')) + rivalsAt(g);
	if (rk && !Wk.has(r, Wk.REC)) has.push(rk == 'old' ? 'old recorder' : 'recorder'); if (ck && !Wk.has(r, Wk.CORE)) has.push('data core'); if (left) has.push(left + ' t of cargo'); if (!guest && Sa.hasPod(x, r, game.day)) has.push('an escape pod'); if (!Wk.has(r, Wk.STRIP)) has.push('scrap');
	if (!has.length) { target.dock = {line1: Rv.picked(x, game.day) ? 'Picked clean by others' : 'Picked clean', col: '#9fb0cc'}; return }
	const pct = (t, of) => Math.min(99, Math.round(100 * t / of)) + '%', now = T0 && (T0.rec > 0 && !Wk.has(r, Wk.REC) ? 'Taking its recorder… ' + pct(T0.rec, C0.rec.time) : T0.core > 0 && !Wk.has(r, Wk.CORE) ? 'Taking its data core… ' + pct(T0.core, C0.rec.time) : !Wk.has(r, Wk.STRIP) && T0.strip > 0 ? 'Stripping it… ' + pct(T0.strip, C0.strip.time) : null);
	const deep = (rk && !Wk.has(r, Wk.REC)) || (ck && !Wk.has(r, Wk.CORE)), hatch = Wk.has(r, Wk.STRIP) || canStrip();
	target.dock = {line1: now || 'Holds: ' + has.join(', '), line2: !deep && Wk.has(r, Wk.STRIP) ? 'Scoop them with the hatch (' + keyOf('hatch') + ')' : !hatch && !deep ? 'Stripping needs a hatch or a tractor beam' : 'Land within ' + (deep ? C0.rec.near : C0.strip.near) + ' m and hold' + (game.landed && T0 ? ' · ' + Math.round(crashFrom(g)) + ' m now' : ''), col: '#f2d36a'};
	/* the salvage law: what here is unlawful to take, and whether someone is looking */
	const law = lawHere(), bad = law && [Sa.unlawful(Wk.holdLeft(x, r).map(q => q.good)), !guest && Sa.hasPod(x, r, game.day) && Sa.podOf(x, law).w ? 'the pod' : ''].filter(Boolean).join(', ');
	if (bad && !now) { const seen = lawSeen(); if (seen || game.t % 8 < 4) target.dock.line2 = (seen ? 'Patrol watching! A crime: ' : 'Unlawful if seen: ') + bad; if (seen) target.dock.col = '#e5484d' }   /* (in turn with how it is worked) */
}
/* ---------------- (L4.7, rivals.js) rival salvagers at fresh wrecks, relic hunters on a ruin's plaza ----------------
   g.riv, on a crash site or a ruin: {c (the crew), man (how it takes to the pilot), wait (s until it comes), ships, claim ('me' |
   'them'), t (s at work), seen (the record as they last left it), war, over}. Each ship (n.crew, n.low while it is under the
   height the fighting pilots keep) comes down as traffic does, stands on the ground while it works, and goes. Fired on, or turned,
   it climbs and is a fighting ship like any other. A crew that has gone, or was driven off, does not come back that day.
   In a wing they are the ships of the game that keeps the system, like the rest: they answer to its pilot's standing */
const Rv = window.RiftRivals;
const rivKey = g => game.star.id + '|' + g.x.id + '|' + Math.floor(game.day);
/* who is there, looked at once, when the pilot comes within 20 km */
function rivalsLook(g) {
	if (g.riv !== undefined || !Rv || !wingKeeps()) return; g.riv = null; if ((game.rivDone = game.rivDone || new Set()).has(rivKey(g))) return;
	const ctx = Wk.ctxOf(game.star, game.day, game.own, game.ports), c = g.crash ? Rv.worth(g.x, csRec(g)) && Rv.crew(g.x, game.day, ctx) : Rv.hunters(g.x, game.day, game.visits, game.star, ctx, X.siteRec(game.P, game.star.id, g.x.id));
	if (!c) return; g.riv = {g, c, man: Rv.manner(game.P, c), wait: c.late, ships: [], claim: null, t: 0, cans: 0, seen: null, war: false, over: false};
	if (!c.late) rivalsCome(g.riv, true);
}
/* where each stands (the site's metres): either side of the hull, clear of its hold; on a plaza, or beside the first */
function rivalSpot(R, i, hull) {
	const g = R.g, side = i ? -1 : 1;
	if (g.crash) { const a = g.Lo.hull.heading + side * Math.PI / 2, d = g.x.length * 0.5 + hull.length * 0.5 + 45; return [Math.cos(a) * d, Math.sin(a) * d] }
	const p = g.Lo.plazas.reduce((a, b) => b.r > a.r ? b : a); return i ? (g.Lo.plazas.find(q => q !== p) || {c: [p.c[0] + p.r + hull.length, p.c[1]]}).c : p.c;
}
function rivalsCome(R, there) {
	const g = R.g, gang = R.c.k == 'gang', foe = R.man == 'hostile', list = R.c.ships.map(id => ({role: gang && foe ? 'pirate' : 'salvager', faction: R.c.f, ship: S.hull(id), where: 'arrival', range: 1, ai: 'patrol', cargo: []}));
	place(list); R.ships = list.filter(n => n.cs);
	R.ships.forEach((n, i) => {
		n.crew = R; n.low = there ? 'down' : 'in'; n.spot = rivalSpot(R, i, n.ship); n.name = Rv.name(R.c, n.ship); n.ai.base = n.ai.mode = 'patrol'; if (foe) { n.provoked = n.wasHostile = true }
		const a = gsAt(g, n.spot), out = 0.8 + i * 0.5; n.home = add(a.pos, mul(a.up, 1500)); n.gearH = Ld.lowest(n.ship, true, 0).d;
		if (there) rivalStand(n); else { const x = a.rot.slice(0, 3), y = a.rot.slice(3, 6), h = add(mul(x, Math.cos(out)), mul(y, Math.sin(out))); n.s.p = add(a.pos, add(mul(h, Rv.RV.from[0] + i * 400), mul(a.up, Rv.RV.from[1] + i * 150))); n.s.v = Fl.frameAt(Sc.worldFrame(g.body), n.s.p).v; n.s.q = Sc.lookRotation(mul(h, -1), a.up) }
		n.pos = n.s.p;
	});
	if (!there && R.ships.length) say((R.ships.length == 1 ? 'A ship is' : 'Two ships are') + ' coming down to the wreck: ' + R.ships.map(n => n.name).join(', '), foe ? '#e5484d' : '#f2d36a');
}
/* on the ground, turning with it */
function rivalStand(n) { const g = n.crew.g, a = gsAt(g, n.spot), y = a.rot.slice(3, 6); n.s.p = add(a.pos, mul(a.up, n.gearH)); n.s.v = Fl.frameAt(Sc.worldFrame(g.body), n.s.p).v; n.s.q = Sc.lookRotation(y, a.up); n.s.w = [0, 0, 0]; n.thr = 0; n.pos = n.s.p }
/* one of them flown, while it is not fighting: true when it was */
const rivalRoused = n => n.crew.war || n.cs.lastHit >= 0 || (n.provoked && n.crew.man != 'hostile');
function rivalFly(n, dt) {
	const g = n.crew.g, a = gsAt(g, n.spot), wf = Sc.worldFrame(g.body), gv = Fl.frameAt(wf, n.s.p).v, up = a.up; n.s.grav = Sc.gravityAt(scene, n.s.p); const frame = Sc.gravityWell(scene, n.s.p) ? wf : null;
	if (rivalRoused(n)) {
		if (!n.low) return false; if (Sc.groundAt(scene, g.body, n.s.p, game.t).alt > Sc.SAFE.ground + 20) { n.low = null; return false }
		const to = sub(s.p, n.s.p), flat = sub(to, mul(up, dot(to, up))), A = Ap.attitude(n.s, len(flat) > 1 ? flat : a.rot.slice(3, 6), up), V = Ap.velocityInput(n.s, add(gv, mul(up, 70)), frame);
		n.low = 'up'; n.thr = 1; Fl.step(n.s, {pitch: A.pitch, yaw: A.yaw, roll: A.roll, throttle: V.throttle, strafe: V.strafe}, dt, frame); n.pos = n.s.p; return true;
	}
	if (n.low == 'down') { rivalStand(n); return true }
	const r = n.low == 'in' ? Ap.dockGround(n.s, a.pos, up, gv, frame, Ld.TOUCH[Ld.padFor(n.ship.size)].vz, n.gearH) : Ap.departGround(n.s, a.pos, up, gv, frame, sub(a.pos, gsAt(g, [0, 0]).pos).some(v => Math.abs(v) > 1) ? sub(a.pos, gsAt(g, [0, 0]).pos) : a.rot.slice(0, 3));
	Fl.step(n.s, r.input, dt, frame); n.thr = Math.abs(r.input.throttle) * 0.6; n.pos = n.s.p;
	if (n.low == 'in' && r.h <= 0.3) { n.low = 'down'; rivalStand(n) } else if (n.low == 'out' && len(sub(n.s.p, a.pos)) > TRAFFIC.gone && !cruDepart(n)) { n.gone = true; if (game.tgt == n) game.tgt = null }
	return true;
}
const rivalSay = (R, k) => { const n = R.ships.find(q => !q.cs.dead && !q.gone); if (n) talk(R.c.f, n.name + ': ' + Rv.line(k), k == 'hostile' || k == 'turned' ? '#e5484d' : k == 'wary' ? '#f2a33a' : '#9fb0cc') };
function rivalsWar(R, k) {
	if (R.war) return; R.war = true; if (k) { rivalSay(R, k); Snd.cue('warning') }
	for (const n of R.ships) { n.provoked = true; if (k) n.wasHostile = true; if (R.c.k == 'gang') n.role = 'pirate'; n.next = 0 }
}
function rivalsGo(R, k) { if (k) rivalSay(R, k); R.over = true; game.rivDone.add(rivKey(R.g)); for (const n of R.ships) if (n.low) n.low = 'out' }
/* taken aboard by one of them, while there is room: it spills again if the ship is lost */
function rivalLoad(R, good) { const n = R.ships.filter(q => !q.cs.dead && !q.gone).sort((a, b) => a.cargo.length - b.cargo.length)[0]; if (n && n.cargo.length < Math.min(12, n.ship.cargo)) n.cargo.push(good) }
function rivalsStep(dt) {
	if (!Rv || !s || game.docked) return;
	for (const g of [...(game.crash || []), ...(game.gsites || [])]) {
		const R = g.riv; if (!R || R.over) continue; const at = gsAt(g, [0, 0]).pos, d = len(sub(at, s.p)) - (g.crash ? g.x.length / 2 : 0), out = outOfIt() || cloaked();
		if (!R.ships.length) { if (R.wait > 0 && (R.wait < R.c.late || d < Wk.CS.near) && (R.wait -= dt) <= 0) { if (Rv.worth(g.x, csRec(g))) rivalsCome(R, false); if (!R.ships.length) R.over = true } continue }
		const live = R.ships.filter(n => !n.cs.dead && !n.gone && game.npcs.includes(n));
		if (!live.length) { R.over = true; game.rivDone.add(rivKey(g)); continue }
		if (R.war) continue;
		if (live.some(n => n.provokedByPlayer)) { rivalsWar(R, null); continue }
		if (R.man == 'hostile') { if ((d < Rv.RV.wake && !out) || live.some(n => n.cs.lastHit >= 0)) rivalsWar(R, 'hostile'); continue }
		/* someone else's fight: they are off */
		if (live.some(n => n.cs.lastHit >= 0)) { const up = gsAt(g, [0, 0]).up; R.over = true; game.rivDone.add(rivKey(g)); for (const n of live) { if (n.cs.lastHit < 0) n.cs.lastHit = game.t; n.leaving = true; n.home = add(n.s.p, mul(up, 1e6)) } continue }
		const plaza = !g.crash && g.Lo.plazas.reduce((a, b) => b.r > a.r ? b : a), mine = !!game.landed && !game.docked && (g.crash ? d < Rv.RV.claim : len(sub(gsAt(g, plaza.c).pos, s.p)) < plaza.r + 20);
		if (!R.claim) { if (live.some(n => n.low == 'down')) R.claim = 'them'; else if (mine) { R.claim = 'me'; rivalsGo(R, 'yours'); continue } else continue }
		if (!R.told && d < Rv.RV.warn && !cloaked()) { R.told = true; rivalSay(R, R.c.hunt ? 'hunt' : R.man); if (R.man == 'wary' && !R.c.hunt) say('They have claimed this wreck, and think little of you: take anything from it and they will fight', '#f2a33a') }
		R.t += dt; if (R.c.hunt) { if (R.t > Rv.RV.hunt.stay) rivalsGo(R, 'huntDone'); continue }
		if (!csKnown(g)) { R.t = 0; continue }
		/* did the pilot help himself since they last looked? (a pod is a rescue, and nobody minds) */
		const rec = csRec(g), sig = () => (rec.b & ~Sa.POD.bit) + ':' + (rec.h || 0); if (R.seen != null && R.seen != sig() && Rv.minds(R.man, R.c)) { rivalsWar(R, 'turned'); continue }
		const w = Rv.work(R.t), left = Wk.holdLeft(g.x, rec), kind = R.man == 'friendly' && d < Rv.RV.warn;
		if (w.cans > R.cans) { R.cans = w.cans; const q = left[0]; if (q) { Wk.tookHold(game.P, game.star.id, g.x, q.i); game.cans = game.cans.filter(c => !(c.crash && c.crash.x.id == g.x.id && c.crash.i == q.i)); rivalLoad(R, q.good) } }
		if (w.strip && !kind && !Wk.has(rec, Wk.STRIP)) { Wk.mark(game.P, game.star.id, g.x, Wk.STRIP); Wk.mark(game.P, game.star.id, g.x, Wk.CORE); for (const q of Wk.strip(g.x).goods) rivalLoad(R, q); if (d < Wk.CS.near) say('The salvagers have stripped the wreck', '#9fb0cc'); persist() }
		R.seen = sig(); if (!Wk.holdLeft(g.x, rec).length && (Wk.has(rec, Wk.STRIP) || (kind && w.strip))) { rivalsGo(R, 'done'); persist() }
	}
}
/* for a wreck's card: others have landed there first */
const rivalsAt = g => { const R = g.riv; return !R || R.over || R.war || R.claim != 'them' ? '' : ' · claimed' };
/* ---------------- (L4.2b) the wardens: a ruin field's old towers (sites.js WARDEN) ----------------
   Within 6 km of a known site, its wardens stand ready on their towers: sentinels that don't move. Each wakes when
   you're within 3 km of it and below 1.5 km above the ground, turns 60° a second and fires its old laser within
   3 km. Shot down, a warden stays down for the season (the site's record: w, ws), and its remains are surveyed as a
   structure. */
const isGuard = t => t == 'warden' || t == 'pylon';   /* (L4.5: a Precursor site's pylons are its wardens) */
const gsBit = pc => isGuard(pc.struct.type) ? window.RiftSites.BITS.warden(pc.struct.n) : window.RiftSites.BITS.struct(pc.struct.n);
const gsBitDone = (pc, rec) => pc.croft ? Ug.isDone(rec, pc.croft.n) : !!(rec.b & gsBit(pc));
function wardenDown(g, n) { const r = X.siteRec(game.P, game.star.id, g.x.id); return !!(r && r.w != null && r.ws == F.seasonOf(game.day) && (r.w & (1 << (n - 1)))) }
function wardensNear() {
	if (!s || game.docked || apart() || !wingKeeps()) return;
	const Wd = window.RiftSites.WARDEN;
	for (const g of game.gsites || []) {
		const have = game.npcs.filter(n => n.warden && n.warden.g == g), d = len(sub(s.p, gsAt(g, [0, 0]).pos));
		if (d > Wd.keep + g.x.radius) { for (const n of have) n.gone = true; g.wardensUp = false; continue }   /* (back again: those not down stand ready again) */
		if (have.length || g.wardensUp) continue;
		g.wardensUp = true;
		for (const pc of g.pieces) {
			if (!pc.struct || !isGuard(pc.struct.type) || wardenDown(g, pc.struct.n)) continue;
			const py = pc.struct.type == 'pylon', Py = window.RiftSites.PYLON;
			const n = {role: 'sentinel', faction: 'ancients', ship: py ? Py.hull : Wd.hull, where: 'arrival', range: 1, ai: 'hold', warden: {g, pc, awake: false, pylon: py}, cargo: [], rift: py};
			place([n]); if (py) { n.cs = C.state(Py.hull); n.cs.id = n.id }   /* (L4.5: a pylon is fitted as it comes: the lance, Riftborn-strong) */
			n.s.p = wardenSite(n); n.s.q = Sc.lookRotation(norm(sub(s.p, n.s.p)), gsAt(g, null, pc).up); n.pos = n.s.p; n.home = n.s.p;
			n.name = py ? 'Guardian pylon ' + 'αβγδ'[pc.struct.n - 1] : (g.x.peopleName ? g.x.peopleName + ' ' : '') + 'warden ' + 'αβγδ'[pc.struct.n - 1];
		}
	}
}
/* (L4.5) a Precursor vault opened: a guardian pair (Precursor craft, Riftborn-strong) comes down from orbit */
function guardianPair(site) {
	const ids = window.RiftSites.guardians(site), b = scene.bodies.find(x => x.name == site.world), toward = b ? norm(sub(b.pos, s.p)) : Fl.forward(s);
	if (!ids.length) return;
	place(ids.map((id, i) => ({role: 'sentinel', faction: 'ancients', ship: En.riftborn(S.hull(id)), rift: true, name: 'Vault guardian ' + 'αβ'[i], where: 'arrival', range: 3500 + i * 500, ai: 'attack'})));
	for (const n of game.npcs.filter(n => n.role == 'sentinel' && /^Vault guardian/.test(n.name || ''))) n.home = add(s.p, mul(toward, 3000));
	say('The vault\'s opening has called its guardians: a pair of Precursor craft coming down from orbit', '#e5484d'); Snd.cue('incoming');
}
/* a warden's eye: the top of its tower */
function wardenSite(n) { const W = n.warden, a = gsAt(W.g, null, W.pc); return add(a.pos, mul(a.up, W.pc.struct.h * 0.9)) }
function wardenStep(n, dt) {
	const Wd = window.RiftSites.WARDEN, W = n.warden, a = gsAt(W.g, null, W.pc);
	n.s.p = wardenSite(n); n.s.v = Fl.frameAt(Sc.worldFrame(W.g.body), n.s.p).v; n.s.w = [0, 0, 0]; n.pos = n.s.p;
	if (!W.awake) {
		const sf = Sc.surfaceState(scene, s, game.t, ship), d = len(sub(s.p, n.s.p));
		if (!(d < Wd.wake && sf && sf.world == W.g.x.world && sf.alt < Wd.below) && !n.provoked) return;
		W.awake = true; say(W.pylon ? 'A guardian pylon wakes at the Precursor site: its seams flare violet, and its lance turns your way' : 'A warden wakes on its tower at ' + W.g.name.toLowerCase() + ': an old laser turns your way', '#e5484d'); Snd.cue('incoming');
	}
	const tgt = cloaked() ? null : {p: s.p, v: s.v, a: s.acc, id: 'me'};
	n.foe = tgt ? ME : null; if (!tgt) return;
	const want = norm(sub(tgt.p, n.s.p)), fw = Fl.forward(n.s), ang = Math.acos(Math.max(-1, Math.min(1, dot(fw, want)))), k = ang > 1e-6 ? Math.min(1, Wd.turn * dt / ang) : 1;
	const nf = norm(add(mul(fw, 1 - k), mul(want, k)));
	n.s.q = Sc.lookRotation(nf, Math.abs(dot(nf, a.up)) > 0.98 ? norm(cross(nf, [0.3, 0.2, 0.9])) : a.up);
	if (ang < Wd.aim + Wd.turn * dt && len(sub(tgt.p, n.s.p)) < Wd.range) { const shot = C.fire(n.cs, n.s, game.t, tgt, game.shots); if (shot && len(sub(s.p, n.s.p)) < 3000) gunSounds(n.cs, atOf(n.s.p)) }
}
/* a warden down: kept for the season; its remains a structure to survey */
function wardenFell(n) {
	const W = n.warden, rec = X.siteSeen(game.P, game.star, W.g.x, (game.ports || []).length > 0, game.day).rec, season = F.seasonOf(game.day);
	if (rec.ws != season) { rec.w = 0; rec.ws = season }
	rec.w |= 1 << (W.pc.struct.n - 1);
	if (W.pylon) {   /* (L4.5) a downed pylon leaves a tonne of Nullite or Voidglass at its foot */
		const a = gsAt(W.g, null, W.pc), good = window.RiftSites.pylonDrop(W.g.x, W.pc.struct.n);
		game.cans.push(Ca.make(good, add(a.pos, add(mul(a.up, 4), mul(a.rot.slice(0, 3), W.pc.r + 8))), Fl.frameAt(Sc.worldFrame(W.g.body), a.pos).v, game.t));
		say('The pylon goes dark. A tonne of ' + good + ' lies at its foot; its remains can be surveyed', '#9fb0cc');
	} else say('The warden falls silent. Its remains can be surveyed', '#9fb0cc');
	persist();
}
/* ---------------- raids on surface ports (L3.6, 0.6.6; raids.js) ----------------
   Coming within 20 km of a surface port (from farther off), now and then a raid under way: a gang's ships (in the Rift, the Riftborn's) over the port, fighting its traffic,
   its turrets and you. Driven off with your help, a defence reward and standing with its holder; not driven off in
   three minutes, or left to it, the port is looted. No landing clearance while it's on */
function raidCtx(q) {
	if (q.colony) { const c = Co.worldColonyAt(game.P, game.star.id); return {security: c ? Co.stats(c, game.star, Rd.before(game.P.defence, game.day), game.day).security : null} }   /* (0.9.46: its ground defences counted; 0.9.81: those of the days before, as Flashpoint rolls it; anyone's colony, as Flashpoint's are) */
	return {capital: !!(game.port && game.port.capital)};
}
/* the ports raiders come to: the surface ports; and in the Rift, where a colony's port always stands in space, that port */
const raidPorts = () => (game.surfacePorts || []).concat(st && game.port && game.port.colony && game.star.rift ? [{q: Object.assign({}, game.port, {name: st.name}), space: true}] : []);
const raidAt = sp => sp.space ? {pos: st.c, up: [0, 0, 1], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], r: st.def.radius} : surfacePortAt(sp);
const raidOn = portId => Object.values(game.raids || {}).some(r => r.on && r.port == portId && r.star == game.star.id);
function raidsStep() {
	if (!s || game.docked || apart() || !wingKeeps() || !window.RiftSurface) return;
	game.raids = game.raids || {};
	const day = Math.floor(game.day);
	for (const sp of raidPorts()) {
		if (sp.q.lone && !X.found(game.P, game.star.id, sp.q.id)) continue;
		const key = game.star.id + ':' + sp.q.id + ':' + day; if (game.raids[key]) continue;
		/* (found flying in from farther: not on launching from the port, or loading the game there) */
		if (!game.raidFar || game.raidFar.star != game.star.id) game.raidFar = {star: game.star.id, ids: new Set()};
		const at = raidAt(sp); if (len(sub(s.p, at.pos)) > Rd.RAID.near) { game.raidFar.ids.add(sp.q.id); continue }
		if (!game.raidFar.ids.has(sp.q.id)) continue;
		game.raids[key] = {port: sp.q.id, star: game.star.id, on: false};
		if (Rd.under(game.star.id, sp.q, day, raidCtx(sp.q))) raidStart(key, sp);
	}
	for (const [key, r] of Object.entries(game.raids)) {
		if (!r.on) continue;
		if (r.star != game.star.id) { r.on = false; continue }   /* (you left the system: it went on without you) */
		const sp = raidPorts().find(x => x.q.id == r.port), alive = game.npcs.filter(n => n.raid == key && !n.cs.dead && !n.gone);
		if (!alive.length) { raidOver(r, sp); continue }
		if (game.t - r.t0 > Rd.RAID.last || (sp && len(sub(s.p, raidAt(sp).pos)) > Rd.RAID.keep)) raidLooted(r, sp, alive);
	}
}
function raidStart(key, sp) {
	const r = game.raids[key], at = raidAt(sp), q = sp.q, k = Rd.size(q), out = Rd.RAID.spread + (at.r || 0);   /* (round a port in space, clear of it) */
	const E0 = at.rot.slice(0, 3), E1 = cross(at.up, E0), rift = !!game.star.rift, list = En.raiders(k, rift, () => ({raid: key}));   /* (in the Rift, the Riftborn) */
	place(list);
	list.forEach((n, i) => {
		const a = i / k * Math.PI * 2, alt = Rd.RAID.alt[0] + (Rd.RAID.alt[1] - Rd.RAID.alt[0]) * Math.random();
		n.s.p = add(at.pos, add(mul(at.up, alt), add(mul(E0, Math.cos(a) * out), mul(E1, Math.sin(a) * out)))); n.pos = n.s.p;
		if (!sp.space) n.s.v = Fl.frameAt(Sc.worldFrame(sp.body), n.s.p).v; n.home = add(at.pos, mul(at.up, 800));
	});
	Object.assign(r, {on: true, t0: game.t, n: k, rift, helped: 0, name: q.name, owner: q.owner || null});
	talk(q.owner, q.name + ': we are under attack! ' + k + (rift ? ' Riftborn ships' : ' raiders') + ' over the port. No clearance until they are driven off', '#e5484d'); Snd.cue('incoming');
	/* a clearance there already given is held back */
	const cl = game.clearance; if (cl && cl.port == q.id) { const C0 = game.atc && game.atc[cl.port]; if (C0) Atc.release(C0, 'me'); game.clearance = null }
}
/* (0.9.81, Flashpoint plan Part 5 item 11) a colony's own port: its raid is one raid with the one Flashpoint's mercenaries fight on
   its ground that day. The air side kept in the galaxy's record (world.raids, raids.js keep), and the ground side read from it */
const raidCol = (r, sp) => sp && sp.q.colony && !sp.q.of ? Co.worldColonyAt(game.P, r.star) : null;
const raidGround = (c, day) => c ? Rd.both({defence: game.P.defence}, c.id, day).ground : null;
function raidRecord(c, r, won, got) {
	const day = Math.floor(game.day), e = {id: Rd.airId(c.id, day), col: c.id, day, n: r.n || 0, won, got: (got || []).map(g => ({good: g.good, tons: g.tons}))};
	game.P.raids = Rd.keep(game.P.raids, e);
	const W = game.galaxy && game.galaxy.world; if (W) W.raids = Rd.keep(W.raids, e);
	return e;
}
function raidOver(r, sp) {
	r.on = false;
	const col = raidCol(r, sp); if (col) { raidRecord(col, r, true, []); const n = Rd.groundSize(r.n, {won: true}), g = raidGround(col, game.day);
		if (!g && !sp.space) say(n ? 'Beaten in the air: only ' + n + ' of the raiders\' ships can put soldiers down on ' + r.name + '\'s ground' : 'Beaten in the air: none of the raiders will reach ' + r.name + '\'s ground', '#9fb0cc') }
	if (!r.helped) { say('The raid on ' + r.name + ' was beaten off by its defences', '#9fb0cc'); if (col) persist(); return }
	const P = game.P, cur = id => { const f = id && F.byId(id); return f && f.kind == 'major' && f.currency ? f.currency.code : null }, code = cur(r.owner) || cur(P.origin) || 'SU';   /* (its holder's coin; a minor's or an independent port's thanks, in yours) */
	const amount = Cr.reward(P, Math.round(Rd.reward(r.n) * E.rate(code, game.day)));
	P.wallet[code] = (P.wallet[code] || 0) + amount;
	if (r.owner) window.RiftReputation.act(P, 'defendPort', r.owner);
	talk(r.owner, r.name + ': the ' + (r.rift ? 'Riftborn' : 'raiders') + ' are driven off. Our thanks: a defence reward of ' + amount.toLocaleString('en') + ' ' + code, '#7fd1a8'); Snd.cue('clearance'); persist();
}
function raidLooted(r, sp, alive) {
	r.on = false;
	for (const n of alive) { n.gone = true; if (game.tgt == n) game.tgt = null }
	if (!sp) return;
	const col = raidCol(r, sp), mkt = E.market(game.star, game.day, Object.assign({port: sp.q, P: game.P}, sp.space && col ? {holder: sp.q.owner, econ: Co.economy(col, game.star), people: col.pop || 0, feed: Co.feeds(col, game.star, game.day)} : {})), ground = raidGround(col, game.day), all = Rd.loot(mkt, game.star.id, sp.q, game.day), got = Rd.airLoot(all, ground);
	for (const g of got) E.record(game.P, mkt, g.good, g.tons, false, game.day);   /* (taken from its stock, as if bought) */
	if (col) { raidRecord(col, r, false, got); persist() }
	/* (0.9.81) its ground's side that day: held, half the loot; lost, the port already stripped */
	if (ground && !ground.won) { say((r.rift ? 'The Riftborn' : 'Raiders') + ' left ' + r.name + ': its stock was already taken on the ground', '#e5484d'); return }
	say((r.rift ? 'The Riftborn' : 'Raiders') + ' looted ' + r.name + (got.length ? ': ' + got.map(g => g.tons.toLocaleString('en') + ' t of ' + g.good).join(' and ') + ' taken' : '') + (ground ? ' (half: its port was held on the ground)' : '') + ', and left', '#e5484d');
}
function atcOf(port) {
	game.atc = game.atc || {};
	if (!game.atc[port.id]) { const sp = (game.surfacePorts || []).find(x => x.q.id == port.id); game.atc[port.id] = Atc.make(port, sp ? (sp.layout || (sp.layout = window.RiftSurface.layout(port.kind, port.seed))) : null, Object.assign({t: game.t, seed: game.star.id + ':' + Math.floor(game.day)}, game.pro ? {busy: 0, npcRate: 0} : null))   /* (the day's number: with the clock running, its minutes changed who was on the pads from one moment to the next) */ }
	return game.atc[port.id];
}
/* the ports within reach and how far: the space port (its centre) and the surface ports (their sites) */
function portsNear() {
	const out = [];
	if (st && game.port) out.push({port: game.port, name: st.name, d: len(sub(s.p, st.c))});
	for (const sp of game.surfacePorts || []) { if (sp.q.lone && !X.found(game.P, game.star.id, sp.q.id)) continue; const at = surfacePortAt(sp); out.push({port: sp.q, name: sp.q.name, d: len(sub(s.p, at.pos)), sp}) }
	return out.sort((a, b) => a.d - b.d);
}
const padWord = z => ({S: 'small', M: 'medium', L: 'large', XL: 'extra-large', C: 'capital'})[z] || z;
function requestDock() {
	if (game.air) return airStay();
	if (proHolds('dock')) return;
	/* with an Autopilot Computer, N hands the ship back to it: cruise assist in cruise, docking with a clearance */
	if (apFitted() && !game.ap) {
		if (game.cruise.on) { apEngage('cruise'); return }
		const c0 = game.clearance; if (c0 && c0.pad && !c0.queued && !game.docked && !game.landed && !(c0.port == SITE_ID && siteNear() && !siteGuest())) { apEngage('dock'); return }   /* (by a constructor, near and slow, N hands the goods over: colonyAct) */
	}
	/* (0.9.100) your own carrier: N goes aboard in its reach when no port is nearer; with it as the navigation target, within 10 km
	   (or anywhere, where there is nothing else to ask) N says how near to come */
	if (game.cs && !game.docked) { const dC = len(sub(s.p, game.cs.pos)) - game.cs.radius, pn = portsNear()[0];
		if ((dC < window.RiftCarriers.DOCK.range && (!pn || pn.d > dC + game.cs.radius)) || (game.nav == game.cs && (dC < window.RiftCarriers.DOCK.range || !game.site))) { carrierAct(); return } }   /* (with it as the navigation target it answers from anywhere, but by a build site, where N is the site's) */
	if (!st && game.site) { colonyAct(); return }   /* (0.5.1: a claim or build here; a built colony's surface port is docked at like any) */
	const near = portsNear();
	if (!near.length) { say('There is no port in this system', '#f2a33a'); Snd.cue('refused'); return }
	let at = near[0];
	/* (a Large or X-Large ship at a space port asks the drydock's controller: never the port's) */
	if (!at.port.surface && at.port == game.port && needsDry() && dd) at = {port: dryPort(), name: dd.name, d: Math.min(at.d, len(sub(s.p, dd.c)))};
	const d = at.d;
	if (d > Atc.ATC.range) { say('Docking clearance is given within 10 km of a port (' + at.name + ': ' + H.fmtDist(d) + ' now)', '#f2a33a'); Snd.cue('refused'); return }
	const cl = game.clearance;
	if (cl && cl.port == at.port.id) { say(cl.queued ? at.name + ': you are ' + ord(cl.queued) + ' in the queue for a pad' : 'Clearance already granted: pad ' + cl.pad + ' at ' + at.name); return }
	if (cl) { const C0 = game.atc && game.atc[cl.port]; if (C0) Atc.release(C0, 'me'); game.clearance = null }
	const o = at.port.surface ? (at.port.owner ? F.byId(at.port.owner) : null) : owner(), stn = at.name, stName = stn;
	if (raidOn(at.port.surface ? at.port.id : T.ORBITAL)) { talk(o && o.id, stn + ': we are under attack. No clearance until the raiders are driven off.', '#e5484d'); Snd.cue('refused'); return }   /* (0.6.6) */
	if (!at.port.surface && game.port && game.port.maw && En.marshalsWant(game.P, game.day) && !En.excused(game.P, game.day)) { say(stName + ': Interstellar Marshals. Docking denied: you are wanted. Surrender is the only clearance we give you.', '#e5484d'); Snd.cue('refused'); return }
	if (o && game.P.bounties[o.currency.code] > 0 && game.npcs.some(n => n.role == 'patrol' && !n.watch && !n.cs.dead && n.faction == o.id)) { talk(o.id, stName + ': docking denied. You are wanted here: ' + Math.round(game.P.bounties[o.currency.code]).toLocaleString('en-US') + ' ' + o.currency.code + '.', '#e5484d'); Snd.cue('refused'); return }
	if (o && o.id != game.home.id && F.relation(game.home.id, o.id) < 0) { talk(o.id, stName + ': docking denied. ' + o.name.replace(/^The /, '') + ' is at war with you.', '#e5484d'); Snd.cue('refused'); return }
	/* the controller: a pad of the ship's class (or larger), a place in the queue, or no pad here for it at all;
	   five minutes to dock once a pad is given, or the clearance is revoked (ask again) */
	if (!at.port.surface && needsDry() && !dd) { talk(o && o.id, stn + ': our entrance does not take a ship your size, and a port this small has no drydock. Try a port in a system of more people, or a surface starport\'s field.', '#f2a33a'); Snd.cue('refused'); return }
	const C = atcOf(at.port), cls = Atc.classOf(baseShip), r = Atc.request(C, 'me', cls, game.t), oid = o && o.id;
	if (r.why == 'size') { talk(oid, stn + ': we have no pad for a ship your size (' + padWord(cls) + '). ' + (cls == 'C' ? capitalField() : 'Try a larger port.'), '#f2a33a'); Snd.cue('refused'); return }
	if (r.queued) { game.clearance = {port: at.port.id, queued: r.queued, of: r.of}; talk(oid, stn + ': every pad that takes your ship is taken. You are ' + ord(r.queued) + ' in the queue; hold within 10 km and we will call you.', '#6cc9e8'); Snd.cue('clearance'); return }
	cleared(at, r, oid);
}
/* a pad given: told, and the five-minute clock started */
function cleared(at, r, oid) {
	game.clearance = {port: at.port.id, pad: r.pad, size: r.size, until: r.until};
	if (apFitted() && !game.cruise.on && !game.docked) apEngage('dock', true);
	if (at.port.surface) { game.nav = at.sp.tgt || (at.sp.tgt = surfaceTarget(at.sp)); talk(oid, at.name + ': cleared to land, pad ' + r.pad + ' (' + padWord(r.size) + '). Set down inside its ring; five minutes.', '#7fd1a8') }
	else if (at.port.drydock) { game.nav = dd; talk(oid, at.name + ': clearance granted, berth ' + r.pad + ', ' + H.fmtDist(len(sub(s.p, dd.c))) + ' from you. Our mouth faces away from the port: approach along the axis.', '#7fd1a8') }
	else { game.nav = st; const D = st.def.dock; talk(oid, at.name + ': clearance granted, pad ' + r.pad + '. Approach along the axis' + (D.spins ? ', and match our spin.' : '.'), '#7fd1a8') }
	Snd.cue('clearance'); proTell('cleared');
	if (oid && !O.understands(game.P, ship, oid)) say('(Untranslated, but the docking computer has the pad: ' + r.pad + ')', '#9fb0cc');
}
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
/* the controllers' news for you each step: a pad from the queue, a place moved up, a clearance revoked */
function atcStep() {
	/* (0.3.11) the ports near you keep their controllers running, so their traffic comes and goes in sight */
	for (const x of portsNear()) if (x.d < TRAFFIC.near) atcOf(x.port);
	if (dd && dryPort() && len(sub(s.p, dd.c)) < TRAFFIC.near) atcOf(dryPort());   /* (the drydock's own) */
	for (const id in game.atc || {}) for (const e of Atc.tick(game.atc[id], game.t)) {
		if (e.k == 'npcIn' || e.k == 'npcOut') { trafficEvent(id, e); continue }
		if (e.who != 'me') continue;
		const at = (id == SITE_ID ? {port: {id}, name: 'Constructor'} : id == DRY_ID && dd && dryPort() ? {port: dryPort(), name: dd.name} : portsNear().find(x => x.port.id == id)) || {port: {id}, name: 'The port'}, oid = at.port.surface ? at.port.owner : owner() && owner().id;
		if (e.k == 'cleared') cleared(at, e, oid);
		else if (e.k == 'moved' && game.clearance && game.clearance.port == id) { game.clearance.queued = e.place; game.clearance.of = e.of; talk(oid, at.name + ': you are now ' + ord(e.place) + ' in the queue.', '#6cc9e8') }
		else if (e.k == 'revoked' && game.clearance && game.clearance.port == id && !game.docked) { game.clearance = null; proTell('revoked'); say('Docking clearance revoked: not down on the pad within 5 minutes. Request again (N).', '#f2a33a'); Snd.cue('refused') }
	}
}
/* a surface port as a target (its site, turning with its world) */
function surfaceTarget(sp) { return {kind: 'port', surface: true, sp, name: sp.q.name, radius: 50, body: sp.body, get pos() { return surfacePortAt(sp).pos }} }
/* why the ship is mass locked, for a refusal: below a world's Kármán line, or within 10 km of a port */
function lockWhy(what) { const L = Sc.lockedBy(scene, s.p); return !L ? '' : L.alt != null ? 'Mass locked by ' + L.name + ': ' + what + ' needs ' + H.fmtDist(L.alt) + ' of height (its Kármán line)' : 'Mass locked by ' + L.name + ': ' + what + ' needs ' + H.fmtDist(Sc.CRUISE.lock) + ' clear' }
/* (the owner, 2026-12-29: "Making an emergency drop from cruise should only cause as much internal damage as a successful pull
   from a cruisebreaker, if not less.", then: "Non-cruisebreaker Emergency drops should do a maximum of 10% spread module damage
   (off of total module health, not module health at time of drop) with the minimum being 1% spread module damage. The damage
   taken is relative to the pilot's cruising speed at the time of emergency drop.") It had done 25 points in three random hits,
   which could break three modules. Now every module loses the same share of its own health when whole (scene.js dropHarm:
   1% to 10%, by the speed), so the whole is that share of all of it. A cruisebreaker's pull harms nothing, as before. */
function emergencyDrop(r) {
	for (const m of fit.modules) { const a = M.damage(fit, m.id, m.max * r.harm); if (a) moduleAlert(a) }
	return Math.max(1, Math.round(r.harm * 100));
}
function toggleCruise() {
	if (game.air) return airStay();
	if (proHolds('cruise') || proCold()) return;
	if (game.duel) { say('No cruise in a duel', '#f2a33a'); Snd.cue('refused'); return }
	const cz = game.cruise; if (cruX()) { cruX().tap = true; return }   /* (0.9.90: from a touch button, a tap yields, or lets go) */
	if (cz.on) { const r = Sc.dropOut(s, cz); cz.on = false; game.throttle = Math.min(1, len(s.v) / s.spec.vmax); say(r.emergency ? 'Emergency drop out: ' + emergencyDrop(r) + '% damage to every module' : 'Dropped out of cruise', r.emergency ? '#f2a33a' : undefined); Snd.cue(r.emergency ? 'emergency' : 'drop'); return }
	if (cz.charge > 0) { cz.charge = 0; say('Cruise cancelled'); return }
	if (game.landed) { say('Landed: lift off first', '#f2a33a'); Snd.cue('refused'); return }
	if (driveRest('cruise')) return;
	if (Sc.massLocked(scene, s.p)) { say(lockWhy('cruise'), '#f2a33a'); Snd.cue('refused'); return }
	if (shipLock()) { say('Mass locked by ' + shipLock().name + ': ships within 5 km hold you', '#f2a33a'); Snd.cue('refused'); return }
	{ const lk = lockAt(s.p, ME); if (lk.blocked) { say(ML.why(lk) + ': too much mass for cruise. Get clear of it', '#f2a33a'); Snd.cue('refused'); return } }   /* (0.7.8) */
	if (!M.status(fit).output.main) { say('Cruise needs working engines', '#e5484d'); Snd.cue('refused'); return }
	shutHatch('cruise');
	cz.charge = Sc.CRUISE.charge; say('Cruise charging…', '#6cc9e8'); Snd.cue('charge');
}

/* (plan-rifthelm-drydock-sectors Part 4, item 4) where a capital ship sets down: the system's heavy landing field nearest the
   ship, by name; or that this system has none */
function capitalField() {
	const fs = (game.ports || []).filter(p => p.surface && p.kind == 'field').map(p => { const b = scene.bodies.find(x => x.kind == 'planet' && x.name == p.world); return {p, d: b ? len(sub(b.pos, s.p)) : Infinity} }).sort((a, b) => a.d - b.d);
	return fs.length ? 'Capital ships set down at a heavy landing field: the nearest is ' + fs[0].p.name + '.' : 'Capital ships set down at a heavy landing field, and this system has none.';
}
/* ---------------- the telescope (scope.js; the owner, 2026-12-25) ----------------
   game.scope: {f (the way it looks), up, mag, pingAt, S: what it sees this frame}. Only in cruise at its lowest speed; it looks
   where the ship did when it was switched on; the pointer carries the reticle; the wheel or the throttle keys magnify about the
   pointer; the pointer at an edge, or the steering keys, pan. A world not yet observed pings, nearer the higher; with the
   reticle's inner circle mostly on its disc it is a glint, and a click observes it: seen sharp from then on, with its readout,
   and (a world without ruins) surveyed, as from close by */
const SCOPE_WHY = {cruise: 'Telescope: only in cruise', speed: 'Telescope: only at cruise\'s lowest speed (throttle to zero)', held: 'Telescope: not while a cruisebreaker holds you', sensors: 'Telescope: the sensors are down'};
const scopeCan = () => Tl.usable({cruise: game.cruise.on && !game.docked && !game.jump, throttle: game.throttle, held: !!cruX() || !!game.duel, sensors: M.works(fit, 'sensors')});
const scopeView = () => ({fov: fovNow() * Math.PI / 180, H: Hh});
const scopePtr = () => { const q = game.scope && game.scope.at; if (q) return {x: Math.max(-W / 2, Math.min(W / 2, q.x)), y: Math.max(-Hh / 2, Math.min(Hh / 2, q.y))};   /* (by controller or by touch: a reticle of its own) */
	const p = game.ptr && !game.ptr.touch ? game.ptr : null; return p ? {x: Math.max(-W / 2, Math.min(W / 2, p.x - W / 2)), y: Math.max(-Hh / 2, Math.min(Hh / 2, p.y - Hh / 2))} : {x: 0, y: 0} };
const scopeKnown = b => X.observed(game.P, game.star.id, b.name);
function scopeOff(why) { if (!game.scope) return; game.scope = null; scopeTouch.F.clear(); if (why) say(why, '#9fb0cc'); Snd.cue('tick') }
function toggleScope() {
	if (game.scope) { scopeOff(tr('Telescope stowed')); return }
	const u = scopeCan(); if (!u.ok) { say(tr(SCOPE_WHY[u.why]), '#f2a33a'); Snd.cue('refused'); return }
	const B = R.basis(s.q); game.scope = {f: B.f.slice(), up: B.u.slice(), mag: 1, pingAt: 0, S: null, at: inHand() == 'keys' ? null : {x: 0, y: 0}, by: inHand()}; game.ap = null; game.navPick = null;
	const left = scene.bodies.filter(b => b.kind == 'planet' && !scopeKnown(b)).length;
	if (!dsSeek()) say(tr('Telescope') + ': ' + (left ? tr('{n} worlds here not yet observed. Follow the ping', {n: left}) : tr('every world here is observed')), '#6cc9e8'); Snd.cue('tick');
}
/* the magnification changed to m: what is under the pointer stays under it */
function scopeZoomTo(m) {
	const sc = game.scope; if (!sc || m == sc.mag) return; const p = scopePtr(), d = Tl.dirAt(Tl.basis(sc.f, sc.up), p.x, p.y, scopeView());
	sc.mag = m; sc.f = Tl.aimKeeping(d, sc.up, p.x, p.y, scopeView());
}
function scopeWheel(dy, mode) { const sc = game.scope; if (!sc || !dy) return; const n = -Math.sign(dy) * Math.max(1, Math.min(3, Math.round(Math.abs(dy) / (mode == 1 ? 3 : 100)))); scopeZoomTo(Tl.zoom(sc.mag, n)) }
/* the telescope by controller (the prologue's plan, Part 2, item 2): the left stick moves the reticle, finely while it is only a little over,
   and at an edge it pans; the right stick magnifies; A observes; B stows it. True: a button was the telescope's, and nothing else's */
function scopePad(dt) {
	const sc = game.scope, p = readPad(), b = sc.btn || (sc.btn = {}), hit = i => { const on = padButton(i) && !(Pn && Pn.held(i)), was = b[i]; b[i] = on; return on && was === false };
	if (!p) return false;
	const [x, y] = p.stick, l = Math.hypot(x, y); if (l || p.zoom) { if (!sc.at) sc.at = scopePtr(); sc.by = 'pad' }
	if (l) { const v = SCOPE_PAD.speed * Hh * Math.min(1, l) * dt; sc.at = {x: sc.at.x + x * v, y: sc.at.y + y * v}; sc.at = scopePtr() }
	if (p.zoom) scopeZoomTo(Tl.zoomHeld(sc.mag, p.zoom * SCOPE_PAD.zoom, dt));
	const a = hit(0), z = hit(1); if (a || z) sc.by = 'pad';
	if (a) scopeClick(); if (z && game.scope) toggleScope();
	return a || z;
}
const SCOPE_PAD = {speed: 0.75, zoom: 1.6};
/* and by touch (item 3): one finger moves the reticle as it moves (the finger beside it, not over it), two magnify, a tap observes: what
   the reticle is on, or else what was tapped. STOW puts it away */
const SCOPE_TAP = {move: 10, time: 350};
const stowAt = () => { const i = safeInset(), w = 96; return {x: Math.round((W - w) / 2), y: 8 + (i.t || 0), w, h: 44} };
const scopeTouch = {F: new globalThis.Map(), tap: null, d: 0,
	on: e => !!game.scope && !game.mapOpen && !game.radial && !game.docked && (e.pointerType == 'touch' || game.settings.touch.show == 'on'),
	down(p, id) {
		const sc = game.scope, B = stowAt(); if (!sc.at) sc.at = scopePtr(); sc.by = 'touch';
		if (p.x >= B.x - 4 && p.x <= B.x + B.w + 4 && p.y <= B.y + B.h + 4 && p.y >= B.y - 4) { this.F.clear(); toggleScope(); return }
		this.F.set(id, {x: p.x, y: p.y}); this.tap = this.F.size == 1 ? {id, x: p.x, y: p.y, t: performance.now()} : null; this.d = this.apart();
	},
	apart() { const [a, b] = [...this.F.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 },
	move(p, id) {
		const f = this.F.get(id), sc = game.scope; if (!f || !sc) return; const dx = p.x - f.x, dy = p.y - f.y; f.x = p.x; f.y = p.y;
		if (this.F.size > 1) { const d = this.apart(); if (this.d > 20 && d > 20) scopeZoomTo(Math.max(1, Math.min(Tl.SCOPE.magMax, sc.mag * d / this.d))); this.d = d; return }
		if (this.tap) { if (Math.hypot(p.x - this.tap.x, p.y - this.tap.y) < SCOPE_TAP.move) return; this.tap = null }
		sc.at = {x: sc.at.x + dx, y: sc.at.y + dy}; sc.at = scopePtr();
	},
	up(p, id, off) {
		const t = this.tap; if (!this.F.delete(id)) return; this.d = this.apart(); this.tap = null;
		const sc = game.scope; if (off || !sc || !t || t.id != id || performance.now() - t.t > SCOPE_TAP.time) return;
		if (sc.S && (sc.S.glint || sc.S.ds && sc.S.ds.glint)) { scopeClick(); return }
		sc.at = {x: t.x - W / 2, y: t.y - Hh / 2}; scopeStep(0); dsTune(0); scopeClick();
	}};
function scopeStep(dt) {
	const sc = game.scope; if (!sc) return;
	const u = scopeCan(); if (!u.ok) { scopeOff(tr(u.why == 'speed' ? 'Telescope stowed: the ship is under way' : 'Telescope stowed')); return }
	if (game.mapOpen || game.radial || chatOpen()) return;
	const d = a => RG.down(a) ? 1 : 0, zk = d('faster') - d('slower'); if (zk) scopeZoomTo(Tl.zoomHeld(sc.mag, zk, dt));
	const p = scopePtr(), V = scopeView(); sc.f = Tl.pan(Tl.basis(sc.f, sc.up), p.x, p.y, W, V, d('yawRight') - d('yawLeft'), d('pitchUp') - d('pitchDown'), dt);
	const B = Tl.basis(sc.f, sc.up), look = Tl.dirAt(B, p.x, p.y, V), from = s.p, k = 1 / Tl.tanPerPx(V);
	const all = scene.bodies.filter(b => b.kind == 'planet').map(b => Object.assign({b, known: scopeKnown(b)}, Tl.sight(b.pos, b.radius, from, look, V)));
	const fresh = all.filter(x => !x.known), near = Tl.nearest(fresh), glint = Tl.nearest(fresh.filter(x => x.glint)), on = Tl.nearest(all.filter(x => x.known && (x.sep <= x.alpha || x.cover > 0.3)));
	sc.S = {all, near, glint, on, look, ptr: p, k};
	/* the ping: for the unobserved world nearest the reticle */
	if (near && !dsSeek() && game.t >= sc.pingAt) { const pg = Tl.ping(near.sep, V); if (glint) Snd.cue('scopeLock'); else Snd.cue('scope', {hz: pg.hz, vol: pg.vol}); sc.pingAt = game.t + (glint ? 0.45 : pg.every); sc.pinged = (sc.pinged || 0) + 1; sc.lastPing = pg }
}
function scopeClick() {
	const sc = game.scope, S = sc && sc.S; if (!S || dsClick(S)) return;
	if (!S.glint) { if (S.near && S.near.cover > 0.02) say(tr('Telescope: closer in. The inner circle must lie mostly on the world'), '#9fb0cc'); return }
	scopeObserve(S.glint.b);
}
function scopeObserve(b) {
	const P = game.P, p = b.src; if (!X.observe(P, game.star, b.name)) return;
	Snd.cue('chart'); say(tr('Observed: {name}', {name: pname(b)}) + ' · ' + (TYPE[p.type] || p.type), '#7fd1a8');
	/* a world with ruins keeps its survey (and its cache, and its sentinels) for a visit; any other is surveyed from here */
	if (p.ruins) say(tr('Ruins of an earlier people, seen from here: survey it from close by'), '#f2d36a'); else if (!X.surveyed(P, game.star.id, b.name)) surveyed(b);
	persist();
}
/* what the screen shows of it (scopeview.js) */
function scopeHud() {
	const sc = game.scope, S = sc.S || {all: [], ptr: scopePtr(), k: 1 / Tl.tanPerPx(scopeView())}, B = Tl.basis(sc.f, sc.up), cx = W / 2 + S.ptr.x, cy = Hh / 2 + S.ptr.y;
	const marks = []; for (const x of S.all) { const d = sub(x.b.pos, s.p), z = dot(d, B.f); if (z <= 0) continue; const mx = W / 2 + dot(d, B.r) / z * S.k, my = Hh / 2 - dot(d, B.u) / z * S.k, r = Math.tan(x.alpha) * S.k; if (mx < -r || mx > W + r || my < -r || my > Hh + r) continue; marks.push({x: mx, y: my, r, glint: !x.known && x.glint, seen: x.known, name: pname(x.b)}) }
	const on = S.on, state = S.glint ? 'glint' : on ? 'seen' : S.near && Tl.ping(S.near.sep, scopeView()).near > 0 ? 'near' : 'search', focus = S.glint || (S.near && S.near.cover > 0.005 ? S.near : null);
	let rows = null, name = null, sub2 = null;
	if (on) { const b = on.b, p = b.src, sv = X.surveyed(game.P, game.star.id, b.name), rec = game.P.explore && game.P.explore.pl[X.keyOf(game.star.id, b.name)];
		rows = Tl.readout(p, {type: TYPE[p.type] || p.type, moon: b.parent ? X.nameOf(game.P, game.star.id, b.parent) : null, dist: H.fmtDist(on.dist), value: sv && rec && !rec.s ? X.worth(p) * (rec.f ? X.EXPLORE.first : 1) : null, first: !!(rec && rec.f)}).map(([k, v]) => [tr(k), tr(v)]);
		name = pname(b); sub2 = tr(sv ? 'OBSERVED · SURVEYED' : 'OBSERVED') }
	/* the paths of the worlds observed, as far as they are in view; and how much of the system is discovered */
	const orbits = []; for (const x of S.all) if (x.known) { const ob = Tl.orbitOf(x.b, scene.bodies), lines = ob ? Tl.orbitLines(ob, s.p, B, S.k, W, Hh) : []; if (lines.length) orbits.push({lines, moon: ob.moon}) }
	const worlds = scene.bodies.filter(b => b.kind == 'planet'), seen = worlds.filter(scopeKnown).length;
	const found = {pct: Tl.discovered(seen, worlds.length), seen, all: worlds.length, label: tr('System discovered').toUpperCase(), sub: worlds.length ? tr('{n} of {m} worlds', {n: seen, m: worlds.length}) : tr('No worlds here')};
	const zk = keyOf('faster') + ' / ' + keyOf('slower'), by = sc.at ? sc.by : 'keys';
	return dsHud(S, B, {orbits, found, x: cx, y: cy, mag: sc.mag, state, cover: focus ? focus.cover : 0, fit: Tl.SCOPE.fit, marks, name, sub: sub2, rows, t: performance.now() / 1000, title: tr('Telescope').toUpperCase(),
		hints: by == 'pad' ? [tr('Left stick: move; to an edge: pan'), tr('Right stick: magnify'), tr('{k}: stow', {k: St.keyName('pad:1')})] : by == 'touch' ? [tr('One finger: move; to an edge: pan'), tr('Two fingers: magnify')]
			: [tr('Wheel or {k}: magnify', {k: zk}), tr('Pointer to an edge: pan'), tr('{k}: stow', {k: keyOf('scope')})],
		stow: by == 'touch' ? Object.assign({label: tr('STOW')}, stowAt()) : null,
		prompt: S.glint ? tr(by == 'pad' ? 'A: observe' : by == 'touch' ? 'Tap to observe' : 'Click to observe') : on ? null : focus ? tr('Magnify until the inner circle lies on the world') : null,
		msgs: game.msgs.filter(m => game.t - m.t < 8).slice(-3).map(m => ({text: m.text, col: m.col}))});
}
/* ---------------- the Autopilot Computer (autopilot.js) ---------------- */
const apFitted = () => !!ship.autopilot || bigOn();   /* (a commanded big ship needs no Autopilot Computer: its helm has it. Part 7) */
const apWorks = () => apFitted() && M.works(fit, 'power') && M.works(fit, 'sensors') && !(fit.reboot > 0);
const AP_SAY = {cruise: 'Cruise assist: flying to ', dock: 'Autopilot: taking her in to ', align: 'Autopilot: aligning with '};
function apEngage(mode, quiet, extra) {
	if (!apWorks()) { if (!quiet) { say('Autopilot offline: ' + (!M.works(fit, 'power') ? 'no power' : fit.reboot > 0 ? 'rebooting' : 'the sensors are down'), '#e5484d'); Snd.cue('refused') } return false }
	game.ap = Object.assign({mode, at: game.t}, extra || {});
	const to = mode == 'cruise' ? pname(cruiseTo()) : mode == 'dock' ? (game.clearance.port == SITE_ID ? (Atc.padKind(game.clearance.size) == 'main' ? 'the constructor\'s mooring' : 'auxiliary pad ' + game.clearance.pad + ' of the constructor') : game.clearance.port == CARRIER_ID && game.cs ? window.RiftCarriers.PAD_WORD[Atc.padKind(game.clearance.size)] + ' ' + game.clearance.pad + ' of ' + game.cs.name : orbClear(game.clearance) ? (game.clearance.port == DRY_ID && dd ? dd.name : st && st.name) : 'pad ' + game.clearance.pad) : extra.leg.star.name;
	if (!(extra && extra.silent)) { say(AP_SAY[mode] + to + (mode == 'align' ? '' : ' · touch the stick to take over'), '#6cc9e8'); Snd.cue('tick') }
	return true;
}
function apOff(why, col) { if (!game.ap) return; game.ap = null; if (why) say(why, col || '#9fb0cc') }
function toggleAutopilot() {
	if (!apFitted()) { say('No Autopilot Computer fitted (outfitting: an internal slot, size 1)', '#f2a33a'); Snd.cue('refused'); return }
	if (game.ap) { apOff('Autopilot off: you have the stick'); return }
	if (game.cruise.on) { apEngage('cruise'); return }
	const c0 = game.clearance; if (c0 && c0.pad && !c0.queued && !game.docked && !game.landed) { apEngage('dock'); return }
	say('Autopilot: it flies cruise to the navigation target, and docks once you have a clearance (N)', '#9fb0cc');
}
/* a surface port's pad: its centre in the world now, and up there */
function padWorld(sp, n) {
	const at = surfacePortAt(sp), Ly = sp.layout || (sp.layout = window.RiftSurface.layout(sp.q.kind, sp.q.seed)), p = Ly.pads.find(x => x.n == n) || Ly.pads[0], E0 = at.rot.slice(0, 3), N0 = at.rot.slice(3, 6);
	return {p: add(at.pos, add(mul(E0, p.c[0]), mul(N0, p.c[1]))), up: at.up, r: p.r};
}
/* the distance (m) cruise assist plans to: to the drop point at the target, or sooner to the Kármán line of any
   world it is closing on (cruise can't go below one), whichever is nearer */
function apCruiseLeft(tgt) {
	let rem = Sc.dropLeft(tgt, s.p, true);
	const f = Fl.forward(s), tb = tgt.surface ? tgt.body : tgt;
	for (const b of scene.bodies) {
		if (b.kind != 'planet' || !b.karman || b == tb) continue;
		const d = sub(b.pos, s.p), r = len(d); if (dot(f, d) <= 0) continue;
		/* (only a world near the line ahead: its shell within a few radii of the path) */
		const miss = len(sub(d, mul(f, dot(f, d)))); if (miss > (b.radius + b.karman) * 3) continue;
		rem = Math.min(rem, r - b.radius - b.karman * 1.05);
	}
	return rem;
}
/* each step: the autopilot's inputs in place of the pilot's, or the pilot's own (and touching them hands over) */
function apStep(ctl) {
	const A = game.ap; if (!A) return ctl;
	if (!apWorks()) { apOff('Autopilot offline: you have the stick', '#e5484d'); return ctl }
	if (game.t - A.at > 0.6 && Ap.touched(ctl, game.thrIn)) { apOff('Autopilot off: you have the stick (N hands it back)'); return ctl }
	const cz = game.cruise;
	if (A.mode == 'cruise') {
		if (!cz.on) { const c0 = game.clearance; if (c0 && c0.pad && !c0.queued && apEngage('dock', true)) return ctl; game.ap = null; return ctl }
		const tgt = cruiseTo(), c = Ap.cruise(s, posOf(tgt), apCruiseLeft(tgt), Sc.cruiseLimitTo(scene, s, tgt));
		game.throttle = c.throttle; A.off = c.off;
		return Object.assign({}, ctl, {pitch: c.pitch / 0.5, yaw: c.yaw / 0.5, roll: 0, throttle: c.throttle});
	}
	if (A.mode == 'dock') {
		const c0 = game.clearance;
		if (!c0 || !c0.pad || game.docked) { game.ap = null; return ctl }
		if (cz.on || cz.charge > 0) return ctl;
		let r;
		if (c0.port == SITE_ID) {   /* (a pad of a constructor ship: the same deck landing; over a site on a world, in the turning ground's frame) */
			const pad = siteMine(); if (!pad) { game.ap = null; return ctl }
			r = Ap.dockDeck(s, pad, game.site.ground ? Sc.worldFrame(game.site.world) : frameNear(), {length: ship.length, centre: game.site.pos, half: window.RiftCarriers.deckOf('constructor').half * 600});
		} else if (c0.port == CARRIER_ID) {   /* (a pad on your carrier's deck: autopilot.js dockDeck) */
			const pad = carrierMine(); if (!pad) { game.ap = null; return ctl }
			r = Ap.dockDeck(s, pad, frameNear(), {length: ship.length, centre: game.cs.pos, half: window.RiftCarriers.deckOf('carrier').half * 1800});
		} else if (orbClear(c0)) { if (!st) { game.ap = null; return ctl } const to = c0.port == DRY_ID && dd ? dd : st; r = Ap.dockStation(s, to, to == st ? frameNear() : Sc.frame(to), Sc, {t: game.t, others: mouthOthers(null, to)}); A.frame = r.frame;   /* (a Large or X-Large ship: to the drydock) */
			if (r.stage == 'hold' && A.stage != 'hold') say('Autopilot: holding for traffic leaving ' + to.name, '#9fb0cc') }   /* (0.9.101) */
		else {
			const sp = (game.surfacePorts || []).find(x => x.q.id == c0.port); if (!sp) { game.ap = null; return ctl }
			const P = padWorld(sp, c0.pad), gv = Fl.frameAt(Sc.worldFrame(sp.body), s.p).v, touchVz = Ld.TOUCH[Ld.padFor(ship.size)].vz;
			r = Ap.dockGround(s, P.p, P.up, gv, frameNear(), touchVz, Ld.lowest(ship, true, 0).d);
			if (r.h < 400 && !game.gear) toggleGear();
		}
		A.stage = r.stage;
		game.throttle = r.input.throttle;
		return Object.assign({}, ctl, r.input);
	}
	if (A.mode == 'align') {
		const dir = sysDir(A.leg.star), a = Ap.attitude(s, dir); A.off = a.off;
		/* lined up: the jump charges (and the autopilot holds the line while it does) */
		if (!A.jumping && a.off < JUMP.align * 0.5 * Math.PI / 180) { A.jumping = true; requestJump(true) }
		if (A.jumping && !game.jump) { game.ap = null; return ctl }
		return Object.assign({}, ctl, {pitch: a.pitch, yaw: a.yaw, roll: 0});
	}
	return ctl;
}
/* the direction (world) of another system's star in the sky (the sky's own convention: play.js sky) */
function sysDir(star) { const h = game.star; return norm([star.x - h.x, star.y - h.y, star.z - h.z]) }
/* how far the nose is off a system's star, in degrees */
const sysOff = star => Math.acos(Math.max(-1, Math.min(1, dot(Fl.forward(s), sysDir(star))))) * 180 / Math.PI;

/* ---------------- reboot and oxygen (modules.js) ---------------- */
function reboot() {
	if (fit.reboot > 0) { say('Rebooting: ' + Math.ceil(fit.reboot) + ' s left', '#9fb0cc'); return }
	if (game.docked) { say('Docked: the port\'s technicians do repairs', '#f2a33a'); Snd.cue('refused'); return }
	if (game.cruise.on || game.cruise.charge > 0 || game.jump) { say('Drop out of cruise (and stop any jump) before a reboot', '#f2a33a'); Snd.cue('refused'); return }
	const broke = M.inoperable(fit).length;
	M.startReboot(fit); apOff(); game.mouseFire = null;
	say('Rebooting the ship: ' + M.REBOOT.time + ' s. Weapons, thrusters and life support are off; breathing the reserve' + (broke ? ' · ' + broke + (broke == 1 ? ' module' : ' modules') + ' to bring back' : ''), '#f2a33a'); Snd.cue('charge');
}
function rebootStep(dt) {
	const plan = M.stepReboot(fit, dt);
	if (plan) {
		const back = plan.restored.map(r => r.name).join(', '), cost = Object.values(plan.taken).reduce((t, n) => t + n, 0), from = Object.keys(plan.taken).length;
		say('Reboot complete' + (back ? ': ' + back + ' back in working order (' + cost + ' points from ' + from + (from == 1 ? ' module' : ' modules') + ')' : ': every system up') + (plan.short.length ? ' · nothing left to spare for ' + plan.short.length + ' more' : ''), plan.short.length ? '#f2a33a' : '#7fd1a8');
		Snd.cue('arrive');
	}
	const b = M.breathe(fit, dt);
	if (b.warn) { say('Oxygen reserve: ' + (b.warn >= 60 ? Math.round(b.warn / 60) + (b.warn >= 120 ? ' minutes' : ' minute') : b.warn + ' s') + ' left' + (M.works(fit, 'canopy') ? '' : ' (the canopy is broken: dock for repairs)'), '#e5484d'); Snd.cue('critical') }
	if (b.draining && !game.o2Said) { game.o2Said = true; say('Life support off: breathing the reserve (' + fmtClock(fit.o2) + ')', '#f2a33a') }
	if (!b.draining) game.o2Said = false;
	if (b.out) { lost('the air ran out'); return true }
	return false;
}
const fmtClock = sec => Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');

/* ---------------- jumps ---------------- */
/* the leg to fly now: the route's next, or a hop to the star picked on the map */
function nextLeg() {
	/* (0.6.1) following the wing's host: where they jumped */
	const wf = game.wing && game.wing.follow; if (wingGuest() && wf && wf.id != game.star.id) { const x = T.starAt(wf.id, wf.at); if (x) return {kind: 'jump', star: x, d: T.dist(at(game.star), at(x))} }
	if (game.route && game.route.legs.length) return game.route.legs[0];
	if (map && map.sel && map.sel.id != game.star.id) return {kind: 'jump', star: map.sel, d: T.dist(at(game.star), at(map.sel))};
	return null;
}
function requestJump(fromAp) {
	if ((game.driveRest || 0) > game.t && !game.jump) { driveRest('a jump'); return }   /* (0.9.89) */
	if (game.air) return airStay();
	if (proHolds('jump') || proAstray()) return;
	if (game.duel) { say('No jumping out of a duel', '#f2a33a'); Snd.cue('refused'); return }
	if (!fromAp && game.ap && game.ap.mode == 'align') { apOff('Jump cancelled'); if (game.jump) game.jump = null; return }
	if (game.jump) { const ph = game.jump.phase; game.jump = null; say(ph ? 'Phase cancelled' : 'Jump cancelled'); return }
	if (game.autoJumpAt != null) { game.autoJumpAt = null; say('Automatic jump stopped: J to jump on when you\'re ready', '#9fb0cc'); return }
	if (game.landed) { say('Landed: lift off first (vertical thrust, or throttle up)', '#f2a33a'); Snd.cue('refused'); return }
	if (cruX()) { say(tr('Held by a cruisebreaker: no jump'), '#f2a33a'); Snd.cue('refused'); return }   /* (0.9.118) */
	const Tb = navTarget(); if (Tb && Tb.bh) { requestPhase(Tb); return }
	const leg = nextLeg();
	if (!leg) { say('No destination: open the map (G), pick a star, and plot a route (Enter)', '#f2a33a'); Snd.cue('refused'); return }
	if (leg.kind == 'phase' || leg.kind == 'cross') { const b = scene.bodies.find(x => x.bh); if (b) { game.nav = b; requestPhase(b) } else { say(leg.kind == 'cross' ? 'The route crosses at a black hole, and this system has none: plot it again' : 'The phase lane starts at this system\'s black hole', '#f2a33a'); Snd.cue('refused') } return }   /* (a phase lane plotted: the black hole here is the way) */
	const st0 = M.status(fit);
	if (!st0.jump) { say('Hyperspace drive inoperable', '#e5484d'); Snd.cue('refused'); return }
	if (Sc.massLocked(scene, s.p)) { say(lockWhy('a jump'), '#f2a33a'); Snd.cue('refused'); return }
	{ const lk = lockAt(s.p, ME); if (lk.blocked) { say(ML.why(lk) + ': too much mass for a jump. Get clear of it', '#f2a33a'); Snd.cue('refused'); return } }   /* (0.7.8) */
	if (held()) { say('Held by ' + held().by.name + '\'s tractor beam: no hyperspace until you break 3 km', '#e5484d'); Snd.cue('refused'); return }
	const jr = jumpRange(), can = T.canMake(leg, jr, game.fuelU / Fu.stockUnits(ship));   /* (0.9.1: laden range, fuel in cells) */
	if (!can.ok) { say(can.why == 'range' ? leg.star.name + ' is ' + leg.d.toFixed(1) + ' pc away; the ' + ship.name + ' jumps ' + jr + ' pc' + (jr < ship.jump ? ' laden (' + ship.jump + ' empty)' : '') + '. Plot a route (Enter on the map).' : 'Not enough fuel: the jump needs ' + cellsWord(Fu.legUnits(can.cost, ship)) + ', the tanks hold ' + cellsWord(game.fuelU) + '. Refuel at a port, move Fuel from the hold (the radial menu), or scoop at a star.', '#f2a33a'); Snd.cue('refused'); return }
	/* (0.3.6) lined up with the system's star in the sky: the open reticle on the HUD marks it. With an Autopilot
	   Computer the ship turns itself onto it and jumps */
	const off = sysOff(leg.star);
	if (off > JUMP.align) {
		if (!fromAp && apFitted() && apEngage('align', true, {leg, silent: true})) { say('Autopilot: aligning with ' + leg.star.name + ' (' + Math.round(off) + '° off) to jump', '#6cc9e8'); return }
		say('Align with ' + leg.star.name + ' to jump: the nose is ' + Math.round(off) + '° off its star (the open reticle), within ' + JUMP.align + '° needed', '#f2a33a'); Snd.cue('refused'); return;
	}
	shutHatch('the jump');
	game.jump = {leg, charge: JUMP.charge, tunnel: null, cost: can.cost}; wingJumped(leg);   /* (0.6.1: the wing's guests are told, to follow) */
	say((leg.kind == 'jump' ? 'Hyperspace: charging for ' : leg.kind == 'long' ? 'Long lane relay: charging for ' : 'Lane beacon: charging for ') + leg.star.name + ' (' + leg.d.toFixed(1) + ' pc)', '#6cc9e8'); Snd.cue('charge');
}
function arrive() {
	const d0 = game.day, J = game.jump, leg = J.leg, a = leg.kind == 'jump' && !game.pro /* (a jump always arrives in the prologue) */ ? T.arrival(leg.star, Math.random(), Core ? Core.misjumpK(game.P, leg.star) : 1) : {star: leg.star, misjump: false};
	game.fuelU = Math.max(0, game.fuelU - Fu.legUnits(J.cost, ship)); travelTime(leg.kind == 'jump' ? T.TRAVEL.jumpDays : T.TRAVEL.laneDays);
	game.jump = null;
	enterSystem(a.star); game.leapt = game.t;   /* (0.9.104: by a jump: a wing's pilots left behind see where to) */
	storyTell({t: 'arrive', star: a.star.id});
	const p = arrivalPoint(); s.p = p.p; s.q = p.q; s.v = [0, 0, 0]; s.w = [0, 0, 0];
	/* (the owner, 2026-12-25) a jump ends in cruise, at its lowest speed, not in normal space: where a port's or a world's
	   lock, other ships' mass or dead engines leave no cruise, in normal space as before */
	const inCruise = arriveInCruise();
	game.cruise = {on: inCruise, v: inCruise ? Sc.CRUISE.min * ARRIVE.k : 0, charge: 0}; game.throttle = 0; if (inCruise) { s.v = mul(Fl.forward(s), game.cruise.v); cruEnter() }
	settle(); colonyTurn(); populate(); wakeMeet(); asReport(d0);   /* (0.9.32: the news of assaults ended on the way) */
	const o = owner(), who = o ? (game.port && game.port.contested ? 'contested, held by ' : '') + o.name.replace(/^The /, '') : game.pro ? proText('school') : 'unclaimed space';
	if (a.misjump) say('Misjump! The drive locked onto ' + a.star.name + ', near ' + leg.star.name, '#f2a33a');
	say('Arrived: ' + a.star.name + ' · ' + who + (st ? ' · ' + st.def.name + (st.field && !st.world ? ' in its belt' : st.field ? ' in the rings of ' + game.port.world : ' at ' + game.port.world) : ' · no port'), '#7fd1a8');
	Snd.cue('arrive');
	if (inCruise) { say(tr('In cruise at its lowest speed: throttle up to travel, {k} to drop out', {k: keyOf('cruise')}), '#9fb0cc'); const left = scene.bodies.filter(b => b.kind == 'planet' && !scopeKnown(b)).length; if (left && M.works(fit, 'sensors')) say(tr('{k}: the telescope. {n} worlds here not yet observed', {k: keyOf('scope'), n: left}), '#9fb0cc') }
	/* the route: on to the next leg, or plotted again after a misjump */
	if (game.route) {
		if (!a.misjump && game.route.legs[0] && game.route.legs[0].star.id == a.star.id) game.route.legs.shift();
		else if (game.route.toStar) plot(game.route.toStar, true);
		if (game.route && !game.route.legs.length) { say('Route complete'); game.route = null }
		else if (game.route) { const l9 = game.route.legs[0], hole = l9.kind == 'cross' || l9.kind == 'phase', auto = game.settings.controls.autoRoute && !hole;   /* (a crossing or a phase is flown by hand, at the black hole: no automatic jump) */
			say('Next: ' + l9.star.name + (l9.kind == 'cross' ? ' (across: fly to the black hole here, then J)' : l9.kind == 'phase' ? ' (a phase: fly to the black hole here, then J)' : '') + ' (' + game.route.legs.length + ' to go)' + (auto ? ' · jumping on in 4 s (J to stop)' : ''), '#6cc9e8'); if (auto) game.autoJumpAt = game.t + 4 }
	}
	if (map) { map.here = game.star; map.sel = null; map.info = null }
	/* (0.9.20) the orrery's course: arrived in its system, the body becomes the navigation target */
	if (game.course && game.course.star == a.star.id) { const c = game.course; game.course = null; courseHere(c) }
	const foes = game.npcs.filter(n => isHostile(n)).length, mis = (game.P.missions || []).filter(m => m.star.id == game.star.id);
	if (foes) say(foes + (foes == 1 ? ' hostile ship' : ' hostile ships') + ' on the scanner', '#e5484d');
	for (const m of mis) say('Mission here: ' + En.need(m), '#6cc9e8');
	persist();
}
const ARRIVE = {k: 0.02};   /* (cruise's least throttle: scene.js cruiseStep) */
function arriveInCruise() { if (game.duel || !M.status(fit).output.main || Sc.massLocked(scene, s.p)) return false; try { return !lockAt(s.p, ME).blocked } catch (e) { return true } }
const routeBy = () => game.settings && game.settings.controls.routeBy == 'fuel' ? 'fuel' : 'jumps';
const ROUTE_RIFT = 8, riftRoutes = () => !!ship.phaser && M.works(fit, 'power') && game.settings.controls.routeRift !== false;
/* plot a route to a star (needs the lanes, charted with the map): by the fewest jumps, or the least fuel (Settings, and the map's card) */
function plot(toStar, quiet) {
	/* (the Rift's black holes are its lanes: from one, with the phaser, a route to another within reach is one phase) */
	const lane = ship.phaser && (game.star.rift || T.charted(game.star)) ? T.phaseLane(game.star, toStar) : null;   /* (or the Core's, by the Steward's chart: where it leads) */
	if (lane && lane.ok) { game.route = {ok: true, legs: [{kind: 'phase', star: toStar, d: lane.d}], jumps: 1, fuel: 0, by: 'phase', to: toStar.id, toStar}; say('Phase lane to ' + toStar.name + ': ' + lane.d.toFixed(1) + ' pc, ' + T.span(T.WORM.days) + ', no fuel. Phase at the black hole here (target it, then J).', '#c9a0ff'); Snd.cue('tick'); return }
	if (lane && lane.why == 'far' && !quiet) say(toStar.name + ' is ' + lane.d.toFixed(0) + ' pc off: a phase from black hole to black hole reaches ' + T.WORM.reach + ' pc. Plotting by jumps.', '#9fb0cc');
	/* (plan Part 10, item 4) with the phaser, and unless the settings forbid it: by way of the Rift where that is fewer jumps (or
	   less fuel), and between the two galaxies, where it is the only way. Tried for a route of ROUTE_RIFT jumps or more */
	const jr = jumpRange(), mixed = !!game.star.rift != !!toStar.rift, own = Fu.range(ship, game.P, game.fuelU);
	let r = mixed ? {ok: false, legs: []} : T.route(game.star, toStar, jr, game.home.id, routeBy());
	if (riftRoutes() && (mixed || (!game.star.rift && (!r.ok || r.jumps >= ROUTE_RIFT)))) r = T.betterRoute(r, T.riftRoute(game.star, toStar, own, routeBy()), routeBy());
	if (mixed && !r.ok && !quiet) say(ship.phaser ? (game.settings.controls.routeRift === false ? 'Routes through the Rift are switched off (Settings, Controls)' : 'No way found between here and ' + toStar.name) : toStar.name + ' is in the other galaxy: only a dimensional phaser crosses', '#f2a33a');
	r.toStar = toStar; r.to = toStar.id;
	if (!quiet) game.course = null;   /* (0.9.20) a new route forgets the orrery's course (a misjump's new one keeps it) */
	game.route = r.ok ? r : null;
	if (map) map.route = r;
	const dry = r.ok ? T.dry(r.legs, jr, game.fuelU / Fu.stockUnits(ship)).at : -1;
	if (!quiet || !r.ok) say(r.ok ? 'Route to ' + toStar.name + (r.via == 'rift' ? ' ' + tr('through the Rift') : '') + ' (' + tr(r.by == 'fuel' ? 'Least fuel' : 'Fewest jumps').toLowerCase() + '): ' + (r.via == 'rift' ? r.jumps + ' legs (' + (r.jumps - r.crossings - r.phases) + ' jumps, ' + r.crossings + (r.crossings == 1 ? ' crossing' : ' crossings') + (r.phases ? ', ' + r.phases + (r.phases == 1 ? ' phase' : ' phases') : '') + ')' : r.jumps + (r.jumps == 1 ? ' jump' : ' jumps')) + ', ' + cellsWord(Fu.legUnits(r.fuel, ship)) + ' of fuel' + (dry >= 0 ? ' (the tanks make ' + dry + (dry == 1 ? ' jump' : ' jumps') + ' of it: refuel or scoop on the way)' : '') + '. J to jump.' : 'No route to ' + toStar.name + ' within ' + jr + ' pc jumps', r.ok ? '#6cc9e8' : '#f2a33a');
}

/* (0.9.16) docked at a port (a new pilot's first port too), its system is known whole, as its nav beacon's data
   (the orrery shows it; charting it, for the cartographers, is still the sweep's or the beacon's on arrival) */
function portSeen() { if (game.P && game.star && game.ports && game.ports.length && X.seenOf(game.P, game.star.id) != 'all') X.seeAll(game.P, game.star);
	if (game.P && window.RiftPaints && RiftPaints.settle(game.P)) say('Back in your own paint: the service colours went with your commission', '#9fb0cc') }   /* (0.9.62) */

/* ---------------- the map ---------------- */
function openMap() {
	if (game.air) return airStay();
	if (proHolds('map')) return;
	if (game.duel) { say('No star map in a duel', '#f2a33a'); return }
	game.mapOpen = true;
	map.explore = game.P.explore; map.player = game.P; map.info = null;
	map.lowPower = lowPower(); map.reduceMotion = !!game.settings.a11y.motion; map.setTab('galaxy'); if (map.orrery) map.orrery.star = null;   /* (0.9.16) G opens the Galaxy tab; the orrery opens on this system */
	map.assaults = asMarks();   /* (0.9.32) */
	map.yards = yardList();
	mapCarrier(); map.here = game.star; map.range = jumpRange(); map.origin = game.home.id; map.day = game.day; map.fuel = game.fuelU / Fu.stockUnits(ship); map.stock = Fu.stockUnits(ship); map.route = game.route; map.routeBy = routeBy(); map.phaser = !!ship.phaser; map.grid = !!game.settings.mapGrid;
	if (!map.opened) { map.opened = true; map.home() }
	map.byPad = RG.lastInput == 'pad'; map.stars = false; if (game.pro) proMap();
	map.high = highMark(); if (map.high) map.showHigh();   /* (0.9.99) a high wake read: the star it leads to, picked, with you in the view */
	if (!map.ready) { map.charting = 1; setTimeout(() => { T.lanes(); map.ready = true; map.charting = 0; if (game.pendingRoute) { const t = T.starAt(game.pendingRoute.id, game.pendingRoute.p); game.pendingRoute = null; if (t) plot(t, true) } }, 60) }
}
function closeMap() { game.mapOpen = false; hud.focus() }
function mapAct(act) {
	if (act == 'close') closeMap();
	else if (act == 'home') map.home();
	else if (act == 'in') map.zoom(1 / 1.6);
	else if (act == 'carrier') { if (map.sel && !wingGuest()) carrierOrder(map.sel); mapCarrier() }   /* (your carrier, sent to the star picked: carriers.js MOVE) */
	else if (act == 'grid') { map.grid = !map.grid; game.settings.mapGrid = map.grid; persist(); Snd.cue('tick') }   /* (the sectors' grid: sectors.js) */
	else if (act == 'out') map.zoom(1.6);
	else if (act == 'route') { if (map.sel && map.ready) plot(map.sel); else if (!map.sel) say('Pick a star first', '#f2a33a') }
	else if (act == 'routeBy') { game.settings.controls.routeBy = routeBy() == 'fuel' ? 'jumps' : 'fuel'; map.routeBy = routeBy(); persist(); Snd.cue('tick'); if (game.route && game.route.toStar && map.ready) plot(game.route.toStar); else say(tr('Routes plotted by') + ': ' + tr(routeBy() == 'fuel' ? 'Least fuel' : 'Fewest jumps').toLowerCase(), '#6cc9e8') }
	else if (act == 'course') orreryCourse();
	else if (act == 'shift') carrierShift();   /* (your carrier, moved to the body picked in the orrery: carriers.js SHIFT) */
}
/* (0.9.20) the orrery's course (carriers plan Part 2, item 4): to a body in this system, it becomes the navigation
   target (cruise flies there, and the Autopilot Computer flies cruise for you if it is on); in another system, a
   route there, and the body the navigation target once you arrive */
function orreryCourse() {
	const c = map.orrery && map.orrery.target();
	if (!c) { say('Pick a body in the orrery first', '#f2a33a'); Snd.cue('refused'); return }
	if (c.here) { courseHere(c.o); return }
	if (!map.ready) { say('Charting the lanes: a moment', '#9fb0cc'); return }
	plot(c.star);
	if (game.route && game.route.to == c.star.id) { game.course = {star: c.star.id, name: c.o.name, kind: c.o.kind, sun: !!(c.o.main || c.o.companion)}; say('Course: ' + c.o.name + ', once you arrive in ' + c.star.name, '#6cc9e8') }
}
/* the body of this system named in the orrery, as a target here (a belt is its field) */
function courseTarget(o) {
	const sun = !!(o.sun || o.main || o.companion);
	if (o.kind == 'belt') return (game.fields || []).find(f => f.name == o.name && f.id == f.belt) || null;
	return scene.bodies.find(b => b.name == o.name && (sun ? b.kind == 'star' : b.kind == 'planet')) || null;
}
function courseHere(o) {
	const x = courseTarget(o);
	if (!x) { say(o.name + ': not a place to fly to', '#f2a33a'); Snd.cue('refused'); return false }
	setTarget(x); game.course = null;
	const ap = apFitted(), on = game.ap && game.ap.mode == 'cruise';
	say('Course: ' + pname(x) + (game.cruise.on ? (ap && !on ? ' · the Autopilot (radial menu) flies cruise there' : '') : ' · C for cruise' + (ap ? ', and the Autopilot flies it' : '')), '#6cc9e8'); Snd.cue('tick');
	return true;
}
function mapKeys(dt) {
	map.byPad = RG.lastInput == 'pad';
	const d = a => RG.down(a) ? 1 : 0;
	map.turn((d('rollLeft') - d('rollRight')) * 1.6 * dt, (d('pitchDown') - d('pitchUp')) * 1.2 * dt);
	const z = d('slower') - d('faster'); if (z) map.zoom(Math.exp(z * 1.6 * dt));
	const pad = readPad(); if (pad) { map.turn(-pad.roll * 1.6 * dt, pad.pitch * 1.2 * dt); if (pad.thr) map.zoom(Math.exp(-pad.thr * 1.6 * dt)) }
	if (RG.pressed('map') || RG.pressed('pause')) closeMap();
	if (RG.pressed('home')) map.home();
	if (RG.pressed('target')) map.nextTab();   /* (0.9.16) Tab (the target key): Galaxy | Orrery */
	if (RG.pressed('route')) { if (map.tab == 'orrery') orreryCourse(); else mapAct('route') }
	/* (0.9.20) the controller's shoulder buttons (the yaw keys) switch the tabs too; O shows the star picked in the
	   orrery; in the orrery the d-pad's left and right (Q and E) step through the bodies */
	if (RG.pressed('yawLeft') || RG.pressed('yawRight')) map.nextTab();
	if (RG.pressed('showOrrery') && map.tab == 'galaxy') { if (!map.showInOrrery()) say('Pick a star first', '#f2a33a') }
	if (map.tab == 'orrery' && (RG.pressed('strafeL') || RG.pressed('strafeR'))) map.orrery.step(RG.pressed('strafeR') ? 1 : -1);
	/* (plan-rifthelm-drydock-sectors.md, Part 10) with the phaser, on the galaxy's tab the same keys open the list of the black holes
	   within reach and step through it */
	/* (the prologue's plan, Part 4) the D-pad (Q, E and the vertical thrusters' keys) goes from star to star. With the phaser left and right
	   are the black holes' until up or down is used: from then on all four are the stars', until the map is opened again */
	else if (map.tab != 'orrery' && (RG.pressed('strafeU') || RG.pressed('strafeD') || (!map.phaser || map.stars) && (RG.pressed('strafeL') || RG.pressed('strafeR')))) { map.stars = true; map.holes = false; Snd.cue(map.stepStar(RG.pressed('strafeU') ? 'up' : RG.pressed('strafeD') ? 'down' : RG.pressed('strafeL') ? 'left' : 'right') ? 'tick' : 'refused') }
	else if (map.tab != 'orrery' && map.phaser && (RG.pressed('strafeL') || RG.pressed('strafeR'))) { if (map.stepHole(RG.pressed('strafeR') ? 1 : -1)) Snd.cue('tick'); else say(tr('No black hole within reach to pick'), '#f2a33a') }
	if (RG.pressed('jump')) { closeMap(); requestJump() }
}

/* ---------------- the step ---------------- */
/* (0.5.0) a collision's damage to you: shields, then the hull and its modules */
/* (0.9.9) v: the speed met at (m/s); share: the weight's share (combat.js crash) */
function bumped(v, share, how, by) {
	if (!by && duelGuest()) duelNetRock(v);
	const out = C.crash(game.pcs, v, share, takenK(), game.t); game.hitAt = game.t; dmgSay(false, by && by.name || '', 'ram', out);
	for (const a of out.alerts) moduleAlert(a);
	if (game.duel) { if (by && by.duel) duelHit(1, out.shield + out.hull); if (game.pcs.dead) duelDown(0); return out }
	if (game.pcs.dead) lost(how);
	return out;
}
/* (0.5.0) bumping into other ships: both take it, from the speed they met at (duel.js bump) */
function shipBumps() {
	if (duelGuest()) return;   /* (0.5.2: in a duel over a network, the host's game decides) */
	s.mass = s.mass || ship.mass || Math.pow((ship.length || 10) / 10, 3);
	for (const n of game.npcs) {
		if (n.cs.dead || n.role == 'turret' || n.warden) continue;
		n.s.mass = n.s.mass || n.ship.mass || Math.pow((n.ship.length || 10) / 10, 3);
		const b = Du.contact(s, ship.length, n.s, n.ship.length); if (!b || !b.impact) continue; n.pos = n.s.p;   /* (0.7.8: big hulls by their shape) */
		if (b.a + b.b <= 0) continue;
		say('Collision with ' + n.name + ' at ' + Math.round(b.impact) + ' m/s', '#f2a33a'); Snd.cue('collide', b.impact, atOf(add(s.p, mul(norm(sub(n.s.p, s.p)), s.radius)), [0, 0, 0]));
		/* (in sudden death the one who came off better takes the round: their hit counts first) */
		const ma = s.mass, mb = n.s.mass, mine = 2 * mb / (ma + mb), their = 2 * ma / (ma + mb);   /* (0.9.9: shared by weight) */
		const theirs = () => { const o = C.crash(n.cs, b.impact, their, 1, game.t); if (n.duel) duelHit(0, o.shield + o.hull); else if (!n.provoked && !En.hostile(game.P, n) && b.impact > 20) provoke(n); if (n.cs.dead) destroyed(n, false) };
		if (b.b >= b.a) { theirs(); if (!game.duel || game.duel.m.phase == 'fight') bumped(b.impact, mine, 'a collision with ' + n.name, n) }
		else { bumped(b.impact, mine, 'a collision with ' + n.name, n); if (game.pcs.dead && !game.duel) return; if (!game.duel || game.duel.m.phase == 'fight') theirs() }
	}
}
/* (0.7.8) other ships against the big ones (L, XL and capital ships, by their hulls): fighters can't fly through a
   capital ship. (Smaller ships still pass each other, as before.) Both take the knock */
function bigBumps() {
	if (duelGuest()) return;
	const L = game.npcs.filter(n => !n.cs.dead && !n.remote && n.role != 'turret' && !n.warden && n.ship.length >= Du.HULL.min);
	if (!L.length) return;
	for (const B of L) {
		B.s.mass = B.s.mass || B.ship.mass || Math.pow(B.ship.length / 10, 3);
		for (const o of game.npcs) {
			if (o == B || o.cs.dead || o.remote || o.role == 'turret' || o.warden) continue;
			if (o.ship.length >= Du.HULL.min && (o.ship.length > B.ship.length || (o.ship.length == B.ship.length && o.id < B.id))) continue;   /* each big pair once */
			if (len(sub(o.s.p, B.s.p)) > B.s.radius + o.s.radius) continue;
			o.s.mass = o.s.mass || o.ship.mass || Math.pow((o.ship.length || 10) / 10, 3);
			const b = Du.contact(B.s, B.ship.length, o.s, o.ship.length); if (!b || !b.impact) continue;
			B.pos = B.s.p; o.pos = o.s.p;
			const mB = B.s.mass || 1, mO = o.s.mass || 1;
			for (const [x, k] of [[B, 2 * mO / (mB + mO)], [o, 2 * mB / (mB + mO)]]) if (!x.cs.dead) { C.crash(x.cs, b.impact, k, 1, game.t); if (x.cs.dead) destroyed(x, false) }   /* (0.9.9) */
		}
	}
}
function damage(amount) {
	let left = amount;
	while (left > 0) { const h = M.hit(fit, Math.min(left, 12), Math.random()); left -= 12; if (h.alert) moduleAlert(h.alert) }
}
/* a module just broke: the console line and its alert tone */
function moduleAlert(a) { say(a.text, a.color); Snd.cue(a.level == 'critical' ? 'critical' : 'warning') }
function update(dt) {
	if (game.helm && !helmLive()) helmDomOff();   /* (docked, landed, the map or the telescope up: the helm's page parts are put away, so they are not in the way of what is there) */
	if (!s) return;
	clockStep(dt);   /* (the owner, 2026-12-26: the clock runs all the time, docked or flying) */
	actions(dt);
	Tc.step(game.touch, dt);
	if (game.air) airStep(dt);   /* (the pilots over a Flashpoint battle: before the wing they are) */
	if (game.wing && game.wing.N) wingStep(dt);   /* (0.6.1: the wing, docked or not) */
	if (game.docked) { if (game.pro) proDock(dt); if (wingKeeper() && game.wingKept) { game.t += dt; const pc = game.pcs; cruStep(dt); combat(dt); if (game.pcs !== pc) return } return }   /* (0.6.2: docked, a host's system goes on for the wing out in it) */
	game.t += dt;
	game.nvK = Math.max(0, Math.min(1, (game.nvK || 0) + (game.nv ? 1 : -1) * dt * 4));
	/* the route's next jump, by itself (an assist) */
	if (game.autoJumpAt != null && game.t >= game.autoJumpAt) { game.autoJumpAt = null; if (!game.jump && !game.landed && game.route && game.route.legs.length) requestJump() }   /* (night vision fades in and out over a quarter of a second) */
	atcStep(); carrierStep(); siteStep();
	M.apply(fit, s);
	s.hatch = hatchOpen();
	/* a jump: charging (flying on), then the tunnel (the ship out of normal space) */
	const J = game.jump;
	if (J) {
		if (J.tunnel != null) { J.tunnel -= dt; if (J.tunnel <= 0) { if (J.phase) phaseOut(); else arrive() } return }
		const lk = lockAt(s.p, ME); game.lockK = lk.factor;   /* (0.7.8: nearby mass slows the charge, or stops it) */
		J.charge -= dt / lk.factor;
		if (lk.blocked) { game.jump = null; say('Jump interrupted: ' + ML.why(lk), '#f2a33a'); Snd.cue('refused') }
		else if (held() && !J.phase) { game.jump = null; say('Jump interrupted: a Marshal tractor beam holds you out of hyperspace', '#e5484d'); Snd.cue('refused') }
		else if (Sc.massLocked(scene, s.p)) { game.jump = null; say('Jump interrupted: mass locked', '#f2a33a'); Snd.cue('refused') }
		else if (!M.status(fit).jump) { game.jump = null; say('Jump failed: hyperspace drive inoperable', '#e5484d') }
		else if (!J.phase && sysOff(J.leg.star) > JUMP.hold) { game.jump = null; say('Jump interrupted: the nose came off ' + J.leg.star.name + ' (keep within ' + JUMP.hold + '°)', '#f2a33a'); Snd.cue('refused') }
		else if (J.charge <= 0) { J.tunnel = JUMP.tunnel; game.cruise = {on: false, v: 0, charge: 0}; Snd.cue('jump'); return }
	}
	if (rebootStep(dt)) return;
	helmSwitch();
	const input = Pi.controls(pilot, apStep(bigOn() ? helmControls(dt) : controls(dt))), cz = game.cruise;
	let r = null;
	if (cz.on && !cruX()) { const b = beltAt(s.p); if (b) { Sc.dropOut(s, cz, true); cz.on = false; if (game.ap) game.ap = null; game.throttle = Math.min(1, len(s.v) / s.spec.vmax); say('Dropped out of cruise: mass locked by ' + b.name, '#f2a33a'); Snd.cue('drop') } }   /* (cruise does not carry a ship into a field or a ring) */
	if (cz.charge > 0) {
		const lk = lockAt(s.p, ME); game.lockK = lk.factor;
		cz.charge -= dt / lk.factor;
		if (Sc.massLocked(scene, s.p)) { cz.charge = 0; say('Cruise interrupted: mass locked', '#f2a33a') }
		else if (lk.blocked) { cz.charge = 0; say('Cruise interrupted: ' + ML.why(lk), '#f2a33a') }
		else if (cz.charge <= 0) { dronesCruise(); cz.on = true; cz.v = len(s.v); game.throttle = Math.max(game.throttle, 0.5); say('Cruise engaged'); cruEnter(); Snd.cue('cruise'); if (apFitted() && !game.ap) apEngage('cruise', true) }
	}
	if (!game.docked && !game.duel && !game.air) fuelStep(dt);   /* (0.9.1) */
	if (game.falling && (input.strafe[1] > 0.5 || game.throttle > 0.1 || s.fa)) { fallOver(); game.throttle = input.throttle = 0 }   /* (L4.4) falling into a pit: caught, and held there */
	if (game.landed) landedStep(input);
	else if (cz.on) {
		const tgt = cruiseTo(), scoopAt = tgt && tgt.kind == 'star' && ship.scoop > 0 && M.works(fit, 'power') && game.fuelU < fuelCap() - 1e-6 && Fu.star(tgt, tgt.radius * 3, 1).can;   /* (2026-12-25: with a scoop and room in the tanks, cruise goes on past a star's drop point, to gather: it ends at three radii as anywhere) */
		/* (the telescope up: the drive holds the ship where it is, a steady place to look from; it gathers way again when it is stowed) */
		const res = game.scope ? (cz.v = 0, s.v = [0, 0, 0], s.w = [0, 0, 0], null) : cruX() ? cruContest(input, dt) : Sc.cruiseStep(scene, s, cz, input, dt, scoopAt ? null : tgt, !!(game.ap && game.ap.mode == 'cruise'));
		if (res == 'drop' && tgt.kind == 'wake' && len(sub(tgt.p, s.p)) <= Kz.WAKE.near * 1.05) wakeReached(tgt);   /* (0.9.92) */
		else if (res == 'drop' || res == 'lock') { const d = Sc.dropOut(s, cz, res == 'lock'); cz.on = false; game.throttle = Math.min(1, len(s.v) / s.spec.vmax); say('Dropped out near ' + ((tgt.kind == 'fight' || tgt.kind == 'lock') && Sc.dropRange(tgt) * 1.5 > navDist(tgt) ? tgt.name : Sc.nearest(scene, s.p).what.name) + (d.emergency ? ' (emergency: ' + emergencyDrop(d) + '% damage to every module)' : ''), d.emergency ? '#f2a33a' : undefined); Snd.cue(d.emergency ? 'emergency' : 'drop') }
		game.gFelt = null; s.grav = null; game.well = null;
	} else {
		s.grav = Sc.gravityAt(scene, s.p); game.well = Sc.gravityWell(scene, s.p);
		r = Fl.step(s, input, dt, game.ap && game.ap.frame !== undefined ? game.ap.frame : frameNear());   /* (the autopilot picks its own frame for a port's approach) */
		/* a tractor beam: dragged to a quarter of top speed */
		if (held()) { const v = len(s.v), cap = s.spec.vmax * En.MARSHALS.slow; if (v > cap) s.v = mul(s.v, cap / v) }
		/* the ground: the gear by itself, and first contact */
		if (game.well) { surfaceGear(); autoLights(); landAssist(); if (touch()) return } else autoLights();
		const g = M.gForce(fit, r);
		game.gFelt = M.works(fit, 'canopy') ? null : g.felt;
		game.vision = Pi.step(pilot, g.felt, dt); thrownStep();
		if (!pilot.conscious && !game.wasOut) { say('Pilot blacked out', '#e5484d'); Snd.cue('blackout') }
		if (pilot.conscious && game.wasOut) { say('Pilot conscious again', '#7fd1a8'); Snd.cue('wake') }
		game.wasOut = !pilot.conscious;
		/* docking */
		for (const st of [scene.station, dd]) if (st) {   /* (the port's mouth, or its drydock's: either gives the port) */
			const dk = Sc.dockCheck(st, s, game.t, !!(game.clearance && game.clearance.port == clearFor(st) && game.clearance.pad));
			if (dk && dk.ok === true) { game.dockedAt = st == dd ? 'drydock' : 'port'; docked(); return }
			if (dk && dk.ok === false) {
				const why = {clearance: 'no docking clearance (press N)', speed: 'too fast (' + Math.round(dk.speed) + ' m/s, under ' + Sc.DOCK.speed + ')', align: 'nose not along the axis', spin: 'not turning with the port: match its spin'}[dk.why];
				const L = Sc.toLocal(st, s.p);
				if (L[2] < st.def.dock.z + s.radius) {
					const imp = Math.max(0, -dot(sub(s.v, Sc.frame(st).w.every(v => !v) ? [0, 0, 0] : cross(Sc.frame(st).w, sub(s.p, st.c))), st.axis));
					s.p = add(s.p, mul(st.axis, st.def.dock.z + s.radius + 1 - L[2])); s.v = add(s.v, mul(st.axis, imp * 1.3));
					if (!game.lastRefuse || game.t - game.lastRefuse > 2) { say((st == dd ? 'Docking refused at the drydock: ' : 'Docking refused: ') + why, '#f2a33a'); Snd.cue('refused') } game.lastRefuse = game.t;
					if (imp > 5) damage((imp - 5) * 0.6);
				}
			}
		}
	}
	crashStep(dt, cz.on);   /* (L4.6) crash sites found, stripped, their recorders taken */
	gsStep(dt, cz.on);   /* (L4.2) a site's structures and vault, surveyed from the ground (before the ground's collision check: landed too) */
	/* proximity safety: held off stars, black holes and worlds with air; stopped at an airless world's surface */
	safety();
	/* collisions */
	const hit = Sc.collide(scene, s, game.t);
	if (hit) {
		/* (an airless world's low ground lies under the radius collide goes by, two thirds of it: there the ground itself, by
		   safety and touch, is what stops a ship, and the rest of the step goes on: the ground scan, cargo, the fighting) */
		const low = hit.kind == 'planet' && !hit.what.atmo;
		if (hit.kind == 'planet' || hit.kind == 'star') { safety(); if (!low) return }
		const dmg = low ? 0 : Sc.resolve(s, hit);
		/* (0.9.9) a station's wall: a crash by the speed, through the shields to the hull, as any other (before, the modules alone) */
		if (dmg > 0) { say('Collision with ' + st.name + ' at ' + Math.round(hit.impact) + ' m/s', '#f2a33a'); Snd.cue('collide', hit.impact); bumped(hit.impact, 1, 'a collision with ' + st.name) }
	}
	/* (plan Part 9) your carrier is solid: its deck, hulls and tower stop a hull that flies into them, and a hard meeting is a crash */
	if (game.cs && !cz.on && !game.docked) { const Cr9 = window.RiftCarriers, h9 = len(sub(s.p, game.cs.pos)) < 1400 + s.radius ? Cr9.hit('carrier', carrierFrame(), s.p, Cr9.hullBall(ship.length)) : null;
		if (h9) { const impact = Math.max(0, -dot(s.v, h9.normal)), dmg = Sc.resolve(s, {normal: h9.normal, depth: h9.depth, impact});
			if (dmg > 0) { say('Collision with ' + game.cs.name + ' at ' + Math.round(impact) + ' m/s', '#f2a33a'); Snd.cue('collide', impact); bumped(impact, 1, 'a collision with ' + game.cs.name) } } }
	/* (track rl) and a constructor ship is, its speed against the ship's taken (over a site on the ground it turns with the world) */
	if (siteBuilding() && !cz.on && !game.docked && len(sub(s.p, game.site.pos)) < 500 + s.radius) { const h9 = window.RiftCarriers.hit('constructor', siteFrame(), s.p, window.RiftCarriers.hullBall(ship.length));
		if (h9) { const v9 = siteVel(s.p), impact = Math.max(0, -dot(sub(s.v, v9), h9.normal)), dmg = Sc.resolve(s, {normal: h9.normal, depth: h9.depth, impact, partV: v9});
			if (dmg > 0) { say('Collision with the constructor at ' + Math.round(impact) + ' m/s', '#f2a33a'); Snd.cue('collide', impact); bumped(impact, 1, 'a collision with a constructor ship') } } }
	game.lastStep = r;
	dronesStep(dt, cz.on); cargo(dt, cz.on); dsStep(cz.on); nsStep(cz.on); vtStep(cz.on); twStep(cz.on); lkStep(dt, cz.on);
	if (!cz.on) mine(dt);
	cruStep(dt);   /* (0.9.87) */
	hintStep(dt); proStep(dt, input, r);
	if (!game.air) explore(dt, cz.on);
	groundScan(dt, cz.on);
	if (!cz.on) { const pc = game.pcs; combat(dt); if (game.pcs !== pc) return; shipBumps(); if (game.pcs !== pc) return; bigBumps() }
	else if (wingKeeper() && game.npcs.some(n => n.member != null && !n.cs.dead && !n.docked)) { combat(dt); bigBumps() }   /* (0.9.104: you in cruise, normal space goes on for those of the wing in it) */
	if (game.duel) duelStep(dt);
	/* the sound follows the thrusters */
	const Sp = s.spec, aB = r ? r.aBody : [0, 0, 0], al = r ? r.alpha : [0, 0, 0];
	Snd.update({main: Math.max(0, aB[2]) / Sp.aMain, rcs: Math.min(1, (Math.abs(aB[0]) + Math.abs(aB[1])) / Sp.aRcs + Math.max(0, -aB[2]) / Sp.aRetro + al.reduce((t, a, i) => t + Math.abs(a) / Sp.alpha[i], 0) * 0.3),
		speed: Math.min(1, len(s.v) / Sp.vmax), cruise: cz.on ? Math.max(0, Math.log10(Math.max(1, cz.v)) - 3) / (Math.log10(Sc.CRUISE.cap) - 3) : 0,
		strain: pilot.strain, conscious: pilot.conscious, docked: false, wake: wakeHum(), tug: tugTone(), engines: M.works(fit, 'engines') && M.works(fit, 'power')});
	if (game.t - (game.savedAt || 0) > 15) persist();
}
/* ---------------- combat ---------------- */
/* the player's guns, shields and hull: a fresh fighting state on the fit, with the hull and magazines carried over */
function arm() { game.pcs = C.restore(C.state(ship, fit), game.P.combat); game.pcs.id = 'me'; if (!game.cloak) game.cloak = Cl.state() }   /* (0.5.9: the cloaking field's state; kept over a refit) */
const shortName = id => { if (id == 'riftborn') return 'Riftborn'; if (id == 'marshals') return 'Marshal'; const f = F.byId(id); return f ? f.name.replace(/^The /, '') : 'Independent' };
/* ---------------- (0.7.7) skins: the owner's art on hulls, stations, surface buildings and pads ----------------
   Four atlases (skins/*.webp, their layout skinuv.js's), one a layer of the renderer's skin texture; the models without
   one (Riftborn and Precursor craft, the Rift's anchorages, ruins) keep their colours. Who wears which:
   - own: the pilot's ship, the wing's other pilots, nomads;
   - military: the Marshals, and the powers that rule as a Hegemony, a Throne or a Directorate (their navies too);
   - trade: Compacts and Collectives, free ports, prospectors, and pirates;
   - civic: the Republics, Assemblies and Theocracies, and anyone else. */
const SKINS = ['civic', 'trade', 'own', 'military'], SKIN = Object.fromEntries(SKINS.map((k, i) => [k, i]));
function loadSkins() {
	if (!R || !R.setSkins || Q.has('noskins')) return;
	/* each skin a script holding its image as data (skins/*.js): an image fetched by URL is another origin's to the
	   game's sandboxed frame, and WebGL refuses it; one made from data is the page's own */
	const script = k => new Promise((ok, no) => { if ((window.RiftSkinData || {})[k]) return ok(); const el = document.createElement('script'); el.src = 'skins/' + k + '.js'; el.onload = ok; el.onerror = no; document.head.appendChild(el) });
	const image = k => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = window.RiftSkinData[k] });
	Promise.all(SKINS.map(k => script(k).then(() => image(k))))
		.then(ims => { R.setSkins(ims); game.skinsLoaded = true; for (const k of SKINS) if (k != 'own') delete window.RiftSkinData[k] }).catch(e => { game.skinsLoaded = false; game.skinsErr = String(e && (e.message || e.type) || e) });
}
/* (0.9.60) the paints (docs/plan-rifthelm-paint.md): every paint's sheet a script holding it as data (paints/*.js, as
   the skins are), a layer of the renderer's paints in the catalogue's order; on low power each drawn at half its size
   (256 px: about 15 MB on the graphics card rather than 58) */
function loadPaints() {
	const L = window.RiftPaintList; if (!R || !R.setPaints || Q.has('noskins') || !L) return;
	const script = k => new Promise((ok, no) => { if ((window.RiftPaintData || {})[k]) return ok(); const el = document.createElement('script'); el.src = 'paints/' + k + '.js'; el.onload = ok; el.onerror = no; document.head.appendChild(el) });
	const image = k => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = window.RiftPaintData[k] });
	const half = im => { if (!lowPower()) return im; const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(im, 0, 0, 256, 256); return c };
	Promise.all(L.paints.map(p => script(p.id).then(() => image(p.id))))
		.then(ims => { R.setPaints(ims.map(half)); game.paintsLoaded = true; game.paintThumbs = Object.fromEntries(L.paints.map((p, i) => [p.id, thumb(ims[i], L.areas)])) }).catch(e => { game.paintsLoaded = false; game.paintsErr = String(e && (e.message || e.type) || e) });
}
/* (0.9.61) a paint's swatch for the shop: its light plating, its trim and its insignia, side by side (its sheet's data
   is kept, as the shop's preview draws your ship in the paint you look at) */
function thumb(im, A) {
	const c = document.createElement('canvas'); c.width = 120; c.height = 40; const g = c.getContext('2d'), S = im.width, cut = (k, x, w) => { const a = A[k]; g.drawImage(im, a[0] * S, a[1] * S, a[2] * S * 0.5, a[3] * S, x, 0, w, 40) };
	cut('light', 0, 56); cut('trim', 56, 24); const a = A.insignia; g.drawImage(im, a[0] * S, a[1] * S, a[2] * S, a[3] * S, 82, 1, 38, 38);
	try { return c.toDataURL() } catch (e) { return '' }
}
/* (0.9.61) the shop's preview: your ship turning slowly in a paint (or your own colours), drawn by a renderer of its
   own on a canvas the port's panel holds (one kept for the visit and moved into each new panel); the ship's model,
   your own skin and that one paint its only textures. Still where motion is reduced or power is low; it stops when
   the panel goes. */
const PV = {cv: null, R: null, key: '', paint: undefined, raf: 0, yaw: 0.7, t: 0, skin: false};
function paintPreview(host, id) {
	if (PV.raf) { cancelAnimationFrame(PV.raf); PV.raf = 0 }
	if (!host || !window.RiftRender || !baseShip) return;
	if (!PV.cv) { PV.cv = document.createElement('canvas'); PV.cv.className = 'pt-pcanvas'; PV.cv.setAttribute('aria-hidden', 'true');
		try { PV.R = RiftRender.create(PV.cv, {}) } catch (e) { PV.R = null }
		if (!PV.R || PV.R.kind != 'webgl') { PV.cv = PV.R = null; host.textContent = 'No preview on this device.'; return } }   /* (the starport's words aren't translated) */
	host.appendChild(PV.cv); const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(160, host.clientWidth || 320), h = Math.max(120, host.clientHeight || 200);
	PV.cv.width = Math.round(w * dpr); PV.cv.height = Math.round(h * dpr); PV.cv.style.width = w + 'px'; PV.cv.style.height = h + 'px';
	const L = baseShip.length, key = baseShip.id + ':' + L;
	if (PV.key != key) { PV.R.upload('me', Me.ship(L, 'high', baseShip)); PV.key = key }
	const pic = d => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = d });
	if (!PV.skin && (window.RiftSkinData || {}).own) { PV.skin = true; pic(window.RiftSkinData.own).then(im => PV.R.setSkins([im])).catch(() => {}) }
	const want = id && window.RiftPaintData && window.RiftPaintData[id] ? id : null;
	if (want != PV.paint) { PV.paint = want; if (want) pic(window.RiftPaintData[want]).then(im => { if (PV.paint == want) PV.R.setPaints([im]) }).catch(() => {}) }
	const still = !!game.settings.a11y.motion || lowPower(), g = liveryShape(baseShip);
	const draw = ts => { if (!PV.cv.isConnected) { PV.raf = 0; return } if (!still && PV.t) PV.yaw += Math.min(0.1, (ts - PV.t) / 1000) * 0.35; PV.t = ts;
		const c = Math.cos(PV.yaw), sn = Math.sin(PV.yaw), dir = [0.62, -0.42, -0.66], dl = Math.hypot(...dir), d = dir.map(v => v / dl), cam = {p: d.map(v => -v * L * 1.45), q: RiftScene.lookRotation(d, [0, 1, 0])};
		PV.R.frame({cam, fov: 38, items: [{id: 'me', pos: [0, 0, 0], rot: [c, 0, -sn, 0, 1, 0, sn, 0, c], light: norm([0.4, 0.75, -0.5]), amb: 0.42, skin: 0, paint: PV.paint ? 0 : -1, paintB: g ? [g[2], g[3], L / 2] : null}], glows: [], lamps: []});
		if (!still) PV.raf = requestAnimationFrame(draw) };
	PV.raf = requestAnimationFrame(draw);
}
/* a ship's paint for the renderer: its layer, and the band across its stern its trim is drawn in (its hull's own,
   meshes.js liveryFit); none for a ship that wears none (paints.js) */
function paintItem(h, id) {
	const k = id && window.RiftPaints ? RiftPaints.index(id) : -1; if (k < 0) return null;
	const g = liveryShape(h); return {paint: k, paintB: g ? [g[2], g[3], h.length / 2] : null};
}
const paintOf = n => window.RiftPaints ? RiftPaints.forShip(n, game.P && game.P.ship && game.P.ship.paint) : null;   /* (your wing in yours) */
function skinOfFaction(id) {
	const f = id && F.byId(id); if (!f) return SKIN.civic;
	if (f.kind == 'minor') return f.type == 'nomad' ? SKIN.own : f.type == 'criminal' || f.type == 'freeport' || f.type == 'prospector' ? SKIN.trade : SKIN.civic;
	return /Hegemony|Throne|Directorate/.test(f.name) ? SKIN.military : /Compact|Collective/.test(f.name) ? SKIN.trade : SKIN.civic;
}
/* (0.9.6) a great power's ship wears its colours over its skin (flags.js: no two powers at war are alike), so the
   sides are told apart in a fight: its traders, patrols and navy. Not pirates, small factions, wingmates, the Rift's
   or the Precursors' */
const LIVERY = {};
function liveryOf(n) {
	if (!n.faction || n.member != null || n.role == 'pirate' || skinOfShip(n) == -1) return null;
	const m = F.byId(n.faction); if (!m || m.kind != 'major' || !window.RiftFlags) return null;
	const c = LIVERY[m.id] || (LIVERY[m.id] = (() => { const S = window.RiftFlags.spec(m), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return {a: rgb(S.field), b: rgb(S.second)} })());
	return {a: c.a, b: c.b, L: n.ship.length / 2, g: liveryShape(n.ship)};
}
/* (0.9.57) where a hull of its own shape wears its colours (meshes.js liveryFit; render.js uLivG); the wedge, its own */
const liveryShapes = {};
const liveryShape = h => { if (!h || !h.role) return null; const k = (h.id || h.name) + ':' + h.length; return liveryShapes[k] || (liveryShapes[k] = Me.ship(h.length, 'high', h).livery || null) };
function skinOfShip(n) {
	if (n.ship && (n.ship.precursor || n.ship.maker == 'precursor') || n.role == 'riftborn' || n.role == 'sentinel' || n.rift) return -1;
	if (n.member != null) return SKIN.own;
	if (n.role == 'marshal' || (n.ship && n.ship.marshal)) return SKIN.military;   /* (a power's navy wears its power's livery, so two sides at war look apart) */
	if (n.role == 'pirate') return SKIN.trade;
	return skinOfFaction(n.faction);
}
function skinOfPort(p) { if (!p) return SKIN.civic; if (p.maw) return SKIN.military; if (p.anchorage || (game.star && game.star.rift)) return -1; if (p.colony || p.player) return SKIN.own; return skinOfFaction(p.owner) }
/* (0.9.55) a ship's mesh by its hull (each its own shape) */
const npcKey = n => 'npc:' + (n.ship.id || '') + ':' + n.ship.length;
function npcMesh(n) { const k = npcKey(n); if (!game.npcMeshes.has(k)) { game.npcMeshes.add(k); R.upload(k, Me.ship(n.ship.length, quality, n.ship)) }
	/* (0.9.6) a Riftborn hull has a shape of its own */
	if (n.role == 'riftborn') { const r = 'rift:' + n.ship.length; if (!game.npcMeshes.has(r)) { game.npcMeshes.add(r); R.upload(r, Me.riftborn(n.ship.length, quality)) } } }
/* the system's cast, placed: around the port, or ahead of where you are */
function populate() {
	game.npcs = []; game.shots = []; game.booms = []; if (game.as) { asRecord(); game.as.on = false }
	if (!s || game.pro) return;   /* (in the prologue who is there is written, not drawn by lot) */
	const visit = game.visits++, day = Math.floor(game.day);
	/* (0.7.8) a contested system's fight: an encounter, a skirmish or a battle, ahead of where you arrive; its waves of
	   reinforcements come in combat() */
	const wf = En.warFight(game.star, day, game.P, visit);
	game.fight = wf && {f: wf, star: game.star.id, t0: game.t, centre: add(s.p, mul(Fl.forward(s), wf.centre)), next: 0};
	{ const L = En.cast(game.star, day, game.P, {port: game.port, visit}); place(L); if (wingKeeps() && L.some(n => n.tide)) say(Story.text('story.tide.here'), '#e5484d'); { const b = Ed && wingKeeps() && L.find(n => n.bold); if (b) talk(b.faction, Ed.hail(game.P), '#7fd1a8') } }
	if (vtHere() && Td) { const L = Td.guards(game.P, game.port, Math.random); if (L.length && wingKeeps()) { place(L); say(Story.text('story.tide.guards'), '#7fd1a8') } }   /* (the Marshals', at a woken anchorage) */
	if (wf && wingKeeps()) say(fightWord(wf) + ' between ' + shortName(wf.sides[0]) + ' and ' + shortName(wf.sides[1]) + ' ships, ' + H.fmtDist(wf.centre) + ' ahead: ' + wf.start.length + ' ships (' + (inHand() == 'keys' ? keyOf('navTarget') + ' or ' + keyOf('navList') : inHand() == 'pad' ? 'hold ' + inKey('navList') : inKey('navTarget')) + ' to target it)', '#f2d36a');
	asSay();   /* (0.9.28) */
	/* the Interstellar Marshals: in the main galaxy they find a wanted pilot more often than not, some seconds on */
	if (!game.star.rift && En.marshalsWant(game.P, game.day) && Math.random() < En.MARSHALS.odds) game.marshalsAt = game.t + En.MARSHALS.delay[0] + Math.random() * (En.MARSHALS.delay[1] - En.MARSHALS.delay[0]);
	/* a colony here: construction draws raiders; a rented carrier waits at the site */
	const c = Co.colonyAt(game.P, game.star.id);
	if (c) {
		const building = c.stage == 'building' || (c.builds || []).some(b => !b.done), guarded = (c.builds || []).some(b => b.done && b.fac == 'military') || Co.PORTS[c.port].base;
		if (building && !guarded && Math.random() < (!/^R:/.test(c.id) && F.claimAt(c.star.at).owner ? 0.25 : 0.5)) {
			place(En.raiders(2, !!game.star.rift, i => ({range: 5000 + i * 600})));
			say((game.star.rift ? 'Riftborn ships' : 'Raiders') + ' are circling your construction at ' + c.star.name, '#e5484d');
		}
		const r = Co.rented(c, game.day);
		if (r && building) place([{role: 'flagship', faction: r.id, ship: S.ships().find(x => x.id == 'bastion'), name: r.name, where: 'arrival', range: 30000, ai: 'hold'}]);
	}
	carrierGuard();
}
/* ---------------- (the carriers plan, Part 5, item 1) the holder's security patrols about a carrier parked here: patrols.js ----------------
   Put there with the rest of the system's ships, and again when the carrier comes, goes or moves while the pilot is here: those
   that watched it where it was stand down (off to the port, or away; gone once nobody is near), and others take station about it
   where it is now. In a wing the game that keeps the system has them, about the host's carrier. */
function carrierGuard() {
	if (!s || apart() || !wingKeeps()) return; const Pt = window.RiftPatrols, cs = game.cs, had = game.npcs.filter(n => n.watch && !n.cs.dead);
	if (cs && had.length && had.every(n => len(sub(n.watchAt, cs.pos)) < 1)) return;
	for (const n of had) { n.watch = null; n.leaving = true; n.home = st ? st.c : add(n.s.p, mul(norm(sub(n.s.p, n.watchAt)), 1e6)) }
	if (!cs) return;
	const L = Pt.muster(game.star, game.day, game.port, game.visits++); place(L);
	for (const n of L) { const p = Pt.point(n.watch, cs), on = Pt.point(Object.assign({}, n.watch, {a: n.watch.a + n.watch.way * 0.1}), cs); n.s.p = p; n.s.q = Sc.lookRotation(norm(sub(on, p)), cs.at.up); n.pos = n.s.p; n.home = on; n.watchAt = cs.pos.slice() }
}
/* each step of one of them: the next point of its round; or, standing down, gone once nobody is near to see it go */
function guardStep(n) {
	if (n.watch && game.cs) n.home = window.RiftPatrols.next(n.watch, game.cs, n.s.p, !!n.foe);
	else if (n.leaving && !n.foe && [s.p, ...game.npcs.filter(m => m.member != null).map(m => m.s.p)].every(p => len(sub(p, n.s.p)) > window.RiftPatrols.BEAT.gone)) { n.gone = true; if (game.tgt == n) game.tgt = null }
}
/* (0.9.87: in two parts, so that a ship in cruise is made as any other) its hull and its fighting state */
function npcHull(n, p, q) {
	n.s = Fl.create(n.ship, {p, q, v: [0, 0, 0]});
	n.s.radius = Math.max(2, n.ship.length / 2);
	n.cs = C.state(n.ship.marshal || n.ship.built ? n.ship : O.derive(n.ship)); n.cs.id = n.id;
}
function npcWho(n) {
	/* who's wanted, and what's aboard (warrant and manifest scanners read these) */
	n.cargo = n.cargo || Ca.wreck(n.role, n.ship);
	if (n.wanted == null) n.wanted = n.role == 'pirate' ? wantedFor(n, 1) : ['trader', 'navy'].includes(n.role) && Math.random() < 0.08 ? wantedFor(n, 0.3) : null;
	n.scanned = null; n.scanT = 0; n.known = false; n.idT = 0; n.pax = null;   /* (0.9.83: not yet identified; who is aboard, made when first asked) */
	n.ai = {mode: n.ai, base: n.ai, fleeAt: n.role == 'pirate' ? 0.3 : n.role == 'trader' ? 2 : n.role == 'flagship' || n.role == 'riftborn' || n.role == 'sentinel' ? 0 : 0.15};
}
function place(list) {
	if (!wingKeeps()) return;   /* (0.6.1: a guest's ships come from the host's game; 0.6.4: away from it, its own) */
	if (wingGuest()) game.wing.kept = game.star.id;
	const fwd = Fl.forward(s), rnd = Math.random;
	for (const n of list) {
		if (n.id == null) n.id = 'd' + game.visits++ + '_' + Math.floor(rnd() * 1e6);
		const centre = n.where == 'port' && st ? st.c : s.p;
		let dir = norm([rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]);
		if (n.where != 'port') dir = norm(add(mul(fwd, 1.3), dir));
		/* (0.7.8) a war fight's ships: where the fight put them, facing the other side */
		const atWar = n.where == 'war' && n.off && game.fight;
		const over = n.where == 'assault' && n.off && game.as;   /* (0.9.28: an assault's, over its world) */
		const p = over ? Ob.placeAt(over.S, n.off) : atWar ? add(game.fight.centre, n.off) : add(centre, mul(dir, n.range)), face = over ? norm(Ob.dirAt(over.S, n.face)) : atWar ? norm(n.face) : norm(sub(n.ai == 'attack' ? s.p : add(p, mul(dir, 1)), p));
		npcHull(n, p, Sc.lookRotation(Math.abs(face[1]) > 0.99 ? norm(add(face, [0.1, 0, 0])) : face, over ? over.S.up : [0, 1, 0]));
		if (over) { if (n.asn.ship) Ob.ready(n.cs, over.h[n.asn.side == 'att' ? 0 : 1]); if (over.angry[n.asn.side]) n.provoked = n.provokedByPlayer = true }   /* (0.9.28) */
		if (n.fight) C.warFit(n.cs);   /* (0.7.8) */   /* (Marshal ships are fitted as they come: their own guns, hull and shields) */
		npcWho(n);
		n.home = over ? over.S.c : n.where == 'port' && st ? st.c : p;
		n.pos = n.s.p; n.radius = n.s.radius; n.kind = 'ship'; n.next = 0; n.foe = null;
		n.name = n.asn && n.asn.ship ? shortName(n.faction) + ' capital ship ' + n.ship.name : (n.role == 'flagship' || n.role == 'sentinel' || n.role == 'riftborn') && n.name ? n.name : n.role == 'depot' ? shortName(n.faction) + ' supply depot' : shortName(n.faction) + ' ' + n.ship.name;
		npcMesh(n);
		game.npcs.push(n);
	}
}
/* (0.9.82) what a ship is to you, for the target display's colour (the owner, 2026-12-22: "targeted wingmates show as
   cyan, friendly/allied ships show as green, neutral ships show as amber, and hostile ships show as red. Ships that
   are hostile towards a wingmates but not towards you (such as if a wingmate has a bounty and system police scan and
   attack them) show as purple"): 'wing', 'hostile', 'wingfoe', 'friend' or 'neutral'.
   Hostile to you: by your own record, in a duel, or after you. A wing's guest is told by the host whom each ship is
   after (wing.js packNpc's seat), so one after the host or another guest, or hostile by the host's record alone, is
   the wing's foe and not yours. */
function stanceOf(n) {
	if (game.air && n.kind == 'ship') return airFoe(n) ? 'hostile' : n.member != null ? 'wing' : 'friend';   /* (over a Flashpoint battle: by the side) */
	if (n.member != null) return 'wing';
	if (n.cs && n.cs.dead) return 'neutral';
	const guest = !!n.wingNpc && wingGuest(), seat = guest ? game.wing.N.id : 0;
	const mine = !!n.duel || En.hostile(game.P, n) || n.foe == ME || (guest && n.wingOn != null && n.wingOn === seat);
	if (mine) return 'hostile';
	if ((n.foe && n.foe != ME && n.foe.member != null) || (guest && (n.wingHostile || n.wingOn != null))) return 'wingfoe';
	return n.faction != null && (n.faction == game.P.origin || F.relation(game.P.origin, n.faction) > 0) ? 'friend' : 'neutral';
}
const isHostile = n => game.air ? !n.cs.dead && airFoe(n) : !n.cs.dead && n.member == null && (n.duel || n.wingHostile || En.hostile(game.P, n));   /* (0.6.1: the wing's pilots never; the host's NPCs as the host says, or by your own record) */
/* hostile ships within 5 km hold you out of cruise */
const shipLock = () => game.npcs.find(n => !n.cs.dead && isHostile(n) && n.role != 'depot' && len(sub(n.s.p, s.p)) < 5000);
const ME = {player: true, id: 'me'};
/* the Marshals' anchorage (the Rift's side of the Maw): nobody fires within its zone but the Marshals */
const inZone = p => !!(game.port && game.port.maw && st && len(sub(p, st.c)) < En.MARSHALS.zone);
/* held by a Marshal's tractor beam (speed cut, hyperspace blocked) */
const held = () => game.held && game.t < game.held.until ? game.held : null;
/* (0.7.8) mass lock from the ships and asteroids round a point (masslock.js); `self` and, for you, your wing left out */
function lockAt(p, self) {
	const ships = [];
	for (const n of game.npcs) if (n != self && !n.cs.dead && !(self == ME && n.member != null) && n.ship) ships.push({p: n.s.p, size: n.ship.size, radius: n.s.radius, name: n.name});
	if (self != ME && s && !game.docked) ships.push({p: s.p, size: ship.size, radius: s.radius, name: 'your ' + ship.name});
	const lk = ML.level(p, ships, game.rocks, self == ME ? ship.size : self && self.ship ? self.ship.size : null);   /* (0.7.9: a big ship feels less) */
	/* (inside a field or a ring: locked whole, for every class. The pilot's own ship for now: the computer's pilots do not yet
	   know to fly clear of a field before they leave, and would sit in it for good: Part 2, item 4) */
	const b = self == ME ? beltAt(p) : null; return b ? ML.belt(lk, b.name) : lk;
}
/* the asteroid field or the ring a point is inside (the owner's notes, 2026-12-30): a ring's sheet within BELT.ring of it, a
   field's site within BELT.site of its middle. *start* values */
const BELT = {ring: 2000, site: 6000};
function beltAt(p) { if (game.duel || !game.fields) return null; return game.fields.find(x => x.ring && !x.hotspot && Rg.sheetDist(x.ring, p) < BELT.ring) || game.fields.find(x => !x.ring && len(sub(x.pos, p)) < BELT.site) || null }
/* (0.7.8) what an NPC pilot sees round it (combat.js think's sense): the enemies with their guns on it (the nearest of
   them, and how many), where its enemies are (to run from), and the ship it's about to fly into */
function senseOf(n, f) {
	const foes = [], near = [];
	for (const o of n.foes || []) if (!o.cs.dead) foes.push(o.s);
	if (s && !game.docked && !cloaked() && (n.provokedByPlayer || n.wasHostile || f == ME)) foes.push(s);
	for (const o of game.npcs) if (o != n && o != f && !o.cs.dead && o.s && len(sub(o.s.p, n.s.p)) < 3000) near.push(o.s);
	if (s && !game.docked && f != ME) near.push(s);
	return C.senseOf(n.s, foes, near, Cr.skill(game.P));
}
/* (0.7.8) a fleeing ship's hyperspace drive: it charges as it runs (slower the more mass is near, not at all under a
   heavy lock or a port's or world's), and the ship is gone with a flash. Returns true once it has jumped */
const NPCJUMP = {charge: 8};
function npcJump(n, dt) {
	if (!n.ship.jump || n.role == 'flagship') return false;
	if (n.jc == null) n.jc = NPCJUMP.charge;
	const lk = lockAt(n.s.p, n); n.lock = lk;
	if (n.restTill > game.t) return false;   /* (0.9.89: its drive rests, pulled out of cruise) */
	if (!Sc.massLocked(scene, n.s.p) && !lk.blocked) n.jc -= dt / lk.factor;
	if (n.jc > 0) return false;
	n.cs.dead = true; n.escaped = true;
	game.booms.push({pos: n.s.p.slice(), t: game.t, r: n.s.radius * 3, col: [0.6, 0.75, 1], life: 1.2});
	const was = game.tgt == n; if (was) game.tgt = null;
	if (was || len(sub(n.s.p, s.p)) < Kz.HIGH.near) say(tr('{ship} jumped out to hyperspace', {ship: cruName(n)}), '#9fb0cc');
	highLeft(n, n.s.p, Fl.forward(n.s), n.role, was);   /* (0.9.99) */
	return true;
}
/* (0.7.8) a skirmish's or a battle's reinforcements, out of hyperspace near their side's groups: a side kept to its cap,
   a battle kept above 40 ships, and none once the other side is gone */
/* (the owner, 2026-12-25) it is a navigation target from your arrival to its end, by its size: an encounter, a skirmish or a
   battle, and whose. A wing's guest has them from who keeps the system (netFights): its ships are theirs */
const FIGHT = {encounter: 'Encounter', skirmish: 'Skirmish', battle: 'Battle'}, FIGHT_REACH = 60000;
function fightTargets() {
	if (!wingKeeps()) return netFights('war');
	const W = game.fight; if (!W || W.over || W.star != game.star.id) return [];
	if (!W.tgt) { const K = En.WARFIGHT[W.f.size]; W.tgt = {kind: 'fight', W, pos: W.centre, radius: K.sep / 2 + K.spread, get name() { return fightName(W) }} }
	return [W.tgt];
}
/* what the keeper tells, once a second while there is any, and once more when there is none (wing.js packFight) */
function fightsTell() {
	const W = game.wing; if (game.t - (W.fgAt == null ? -9 : W.fgAt) < 1) return null; W.fgAt = game.t; const out = [], F0 = game.fight, V = game.as;
	if (F0 && !F0.over && F0.star == game.star.id) out.push(Wg.packFight({size: F0.f.size, sides: F0.f.sides, c: F0.centre, n: F0.alive || F0.f.sides.map(k => F0.f.start.filter(n => n.faction == k).length), more: F0.next < F0.f.waves.length}));
	if (V && !V.over) out.push(Wg.packFight({size: 'assault', sides: [V.a.attacker, V.a.defender], c: V.S.c, world: V.a.world}));
	const had = W.fgHad; W.fgHad = out.length > 0; return out.length || had ? out : null;
}
/* and what a guest makes of it: the same targets, kept while they are told of */
function fightsHeard(L) {
	const was = game.netFight && game.netFight.star == game.star.id ? game.netFight.list : [], list = [];
	for (const x of L.slice(0, 2)) {
		const q = Wg.unpackFight(x); if (!q) continue; const key = q.size + '|' + q.sides.join('|') + '|' + (q.world || ''); let w = was.find(o => o.key == key);
		if (!w) { const K = En.WARFIGHT[q.size]; w = {key, over: false}; w.tgt = q.size == 'assault' ? {kind: 'assault', name: 'Assault on ' + X.nameOf(game.P, game.star.id, q.world), pos: q.c, radius: Ob.ORB.radius} : {kind: 'fight', W: w, pos: q.c, radius: K.sep / 2 + K.spread, get name() { return fightName(w) }} }
		w.f = {size: q.size, sides: q.sides, start: [], waves: q.more ? [1] : []}; w.next = 0; w.alive = q.n; w.centre = w.tgt.pos = q.c; list.push(w);
	}
	for (const w of was) if (!list.includes(w) && w.f.size != 'assault') fightOver(w);
	game.netFight = {star: game.star.id, list, at: game.t};
}
const netFights = what => { const N = game.netFight; return N && !wingKeeps() && N.star == game.star.id && game.t - N.at < 5 ? N.list.filter(w => (w.f.size == 'assault') == (what == 'assault')).map(w => w.tgt) : [] };
const fightName = W => tr(FIGHT[W.f.size]) + ': ' + W.f.sides.map(powerWord).join(' – ');
function fightOver(W) {
	const near = game.nav == W.tgt || len(sub(s.p, W.centre)) < FIGHT_REACH; W.over = true; if (near) say(fightName(W) + ' · ' + tr('over'), '#f2d36a');
	if (game.nav == W.tgt && game.ap && game.ap.mode == 'cruise') apOff();   /* (cruise assist does not fly on to somewhere else) */
}
/* who is left of each side near it; with none of one, it is over */
function fightStep() {
	const W = game.fight; if (!W || W.over || !wingKeeps() || game.t < (W.look || 0)) return; W.look = game.t + 1;
	W.alive = W.f.sides.map(k => game.npcs.filter(n => n.fight == W.f.size && n.faction == k && !n.cs.dead && !n.gone && len(sub(n.s.p, W.centre)) < FIGHT_REACH).length);
	if (W.alive.every(k => k > 0)) return;
	fightOver(W);
}
/* a power's own word, without its kind of state: "Nyarmos" of the Nyarmos Hegemony (both sides fit on a line) */
const powerWord = k => { const w = shortName(k).split(' '); return w.length > 1 ? w.slice(0, -1).join(' ') : w[0] };
const fightCount = W => tr('{n} ships', {n: (W.alive || [W.f.start.length]).reduce((a, b) => a + b, 0)});
const fightWord = f => f.size == 'battle' ? 'A battle' : f.size == 'skirmish' ? 'A skirmish' : 'An encounter';
function warWaves() {
	const W = game.fight;
	if (!W || W.star != game.star.id || W.next >= W.f.waves.length || game.t - W.t0 < W.f.waves[W.next].at) return;
	const wave = W.f.waves[W.next++], alive = {};
	for (const n of game.npcs) if (!n.cs.dead && n.fight) alive[n.faction] = (alive[n.faction] || 0) + 1;
	const list = En.warWave(W.f, wave, alive).map(x => Object.assign({}, x));
	if (!list.length) return;
	place(list);
	for (const n of list) game.booms.push({pos: n.s.p.slice(), t: game.t, r: n.s.radius * 3, col: [0.6, 0.75, 1], life: 1.2});
	const d = Math.min(...list.map(n => len(sub(n.s.p, s.p))));
	say('Reinforcements: ' + list.length + ' ' + shortName(wave.side) + ' ship' + (list.length > 1 ? 's' : '') + ' out of hyperspace, ' + H.fmtDist(d) + ' off', '#9fb0cc');
}
/* ---------------- ships in cruise (0.9.87, cruisers.js; docs/plan-rifthelm-cruise.md) ----------------
   Cruise is a space of its own. The computer's ships in it are kept apart from those of normal space (game.npcs), each a
   point with a course (cruisers.js) and the ship it is (c.n, made as any other: n.cz is its point). They are drawn far
   nearer than they are, in their own direction, or no hull would ever be seen across millions of kilometres.
   (0.9.104) Those another game of the wing flies (its pilots, and for a guest the keeper's ships) are in K.far (wingcruise.js). */
const CRU = {count: undefined, most: 10, land: 25000, drop: 30000, driveRest: 10, guns: 2, price: 2000, rival: 3, hunts: !DEBUG, near: 4, far: 17};
function cruOf() {
	if (game.cru && game.cru.scene === scene) return game.cru;
	const bodies = scene.bodies.map(b => ({p: b.pos, r: b.radius, ring: !!b.ring, axis: b.axis || null, star: b.kind == 'star' || !!b.bh}));
	const places = scene.bodies.filter(b => b.kind == 'planet').slice(0, 9).map(b => ({name: b.name, p: b.pos, stop: Math.max(b.radius * 1.35, b.radius + Sc.dropRange(b, true) * 1.05), body: b}));
	if (st) places.unshift({name: st.name, p: st.c, stop: Sc.CRUISE.drop.station * 1.02, port: true});
	if (game.cs) places.push({name: game.cs.name, p: game.cs.pos, stop: Sc.CRUISE.drop.station * 1.02});   /* (0.9.100: cruise drops at your carrier as at a port) */
	const g = game.star, ports = game.ports || [];
	const sys = {ports: ports.length, owned: !!(game.own && game.own.owner), contested: !!(game.own && game.own.contested), rift: !!g.rift, heart: !!g.heart};
	return game.cru = {scene, C: Kz.make(sys, g.id + ':' + Math.floor(game.day) + ':' + game.visits), world: {bodies, places, limit: p => Sc.cruiseLimit(scene, p)}, me: null, tg: null, count: CRU.count, far: new globalThis.Map(), out: new globalThis.Map(), left: []};
}
/* you, as the others in cruise see you */
function cruMe(K) {
	const me = K.me || (K.me = {id: 'me', me: true, role: 'me'});
	me.p = s.p; me.f = Fl.forward(s); me.v = game.cruise.v; me.size = ship.size; me.turn = s.spec.rates[0] / 2;   /* (cruise turns at half the stick; 0.9.118: the rates are radians a second already, and were taken for degrees) */
	me.breaker = ship.breaker && M.works(fit, 'power') ? ship.breaker : null;
	{ const c = game.tgt && game.tgt.cz; me.prey = me.breaker && c && c.see == 'seen' && len(sub(c.p, s.p)) < Kz.BREAK.range[me.breaker.grade] * me.v ? c : null }   /* (0.9.99: one you are close behind with a cruisebreaker knows it is hunted) */
	/* what makes you prey: cargo for a pirate, a bounty here for the police, a price worth a bounty hunter's while */
	const P = game.P, own = game.own && game.own.owner;
	me.cargo = Object.values(P.cargo || {}).reduce((a, b) => a + (+b || 0), 0); me.wanted = !!own && En.hostile(P, {role: 'patrol', faction: own}); me.price = En.bountySU(P, game.day) >= CRU.price; me.bound = En.calm();
	return me;
}
const cruList = () => game.cru && game.cru.scene === scene ? [...game.cru.C.list, ...game.cru.far.values()].filter(c => c.n) : [];
/* those you can see, and target: the one you have targeted is held a few seconds after it goes out of sight */
const cruSeen = () => cruList().filter(c => c.see == 'seen' || c.n == game.tgt && game.t - (c.seenAt == null ? -99 : c.seenAt) < Kz.SIGHT.hold).map(c => c.n);
/* a ship made for one of them (role: cruisers.js). Its hull is one of those that kind of pilot flies */
function cruDress(c) {
	const r = game.cru.C.r, own = game.own && game.own.owner, pick = a => a[Math.floor(r() * a.length)];
	const WHO = {trader: 'trader', smuggler: 'smuggler', target: 'explorer', pirate: 'pirate', patrol: 'navy', navy: 'navy', marshal: 'navy', assassin: 'bounty', riftborn: 'navy'};
	const max = {smuggler: 2, target: 3, pirate: 3, patrol: 2, marshal: 3, navy: 3, assassin: 2, riftborn: 3, trader: 3}[c.role];
	let hull = c.ship || pick(S.ships().filter(h => !h.precursor && h.who.includes(WHO[c.role]) && Kz.rank(h.size) <= max && (!Kz.HUNTERS.includes(c.role) || h.hard.some(Boolean))));
	if (c.role == 'marshal') hull = En.marshalShip(hull); else if (c.role == 'riftborn') hull = En.riftborn(hull);
	const gangs = F.minors().filter(m => m.type == 'criminal');
	/* the game's own words for who they are: a smuggler and a hunted ship pass for traders, until their hold or their warrant is read */
	const role = c.role == 'smuggler' || c.role == 'target' ? 'trader' : c.role == 'assassin' ? 'hunter' : c.role;
	const n = {id: 'cz' + (game.visits++) + c.id, role, faction: c.role == 'riftborn' ? 'riftborn' : c.role == 'marshal' ? 'marshals' : c.role == 'pirate' ? pick(gangs).id : c.role == 'assassin' ? null : own || game.P.origin, ship: hull, where: 'cruise', range: 0, ai: 'trade'};
	if (c.role == 'smuggler') { n.cargo = Array(2 + Math.floor(r() * 6)).fill(pick(['Munitions', 'Uranium', 'Artefacts'])) }   /* (no papers for any of it) */
	npcHull(n, c.p, Sc.lookRotation(c.f, [0, 0, 1])); npcWho(n);
	if (c.role == 'target') n.wanted = wantedFor(n, 4);
	n.pos = n.s.p; n.radius = n.s.radius; n.kind = 'ship'; n.next = 0; n.foe = null; n.home = c.p;
	n.name = (c.role == 'assassin' ? 'Bounty hunter' : shortName(n.faction)) + ' ' + n.ship.name;
	npcMesh(n); cruTake(c, n); return n;
}
/* a ship of normal space, and its point in cruise */
function cruTake(c, n) {
	c.n = n; n.cz = c; c.stays = !n.ship.jump; c.size = n.ship.size; c.turn = Math.max(0.05, (n.s.spec.rates ? n.s.spec.rates[0] : 0.5) / 2);
	c.cargo = (n.cargo || []).length; c.up = [0, 0, 1]; c.f0 = c.f;
	/* (Part 6) those who hunt with one: their module, by who they are */
	if (c.hunter && c.carry && !c.breaker) { const r = game.cru.C.r, big = c.role == 'riftborn' || c.role == 'marshal', q = r(); c.breaker = {size: big ? 3 : q < 0.55 ? 1 : q < 0.9 ? 2 : 3, grade: big ? 'A' : r() < 0.5 ? 'C' : r() < 0.7 ? 'B' : 'A'} }
}
/* (Part 2) out of cruise into normal space, at p and v m/s along its nose */
function cruLand(c, p, v, traffic) {
	const n = c.n; n.cz = null; c.n = null; n.show = null; n.s.p = p.slice(); n.pos = n.s.p; n.s.v = mul(c.f, v); n.home = c.to && c.to.port && st ? st.c : p.slice(); n.next = 0;
	if (traffic) { n.traffic = traffic; n.ai.mode = n.ai.base = 'hold' }
	game.npcs.push(n); game.booms.push({pos: n.s.p.slice(), t: game.t, r: n.s.radius * 3, col: [0.6, 0.75, 1], life: 1});
	return n;
}
/* one that dropped out at the end of its way: at a space port it goes in to dock */
const cruArrive = c => cruLand(c, c.p, Math.min(c.n.s.spec.vmax, 200), c.to.port && c.n.role == 'trader' ? {port: T.ORBITAL, pad: 0, size: Atc.classOf(c.n.ship), way: 'in', surface: false, sp: null, away: null, born: game.t} : null);
/* ---- low wakes (0.9.92; the plan's Part 3) ----
   A ship you have targeted that drops out of cruise leaves one where it dropped, for two minutes: a navigation target.
   Come to it in cruise, and you drop out there too, just short of it. The ship is kept with it as it was when it dropped,
   and comes into normal space when you do (cruisers.js's drops do the same for a contest's two). */
function wakeLeft(c, p) {
	const w = Kz.wake({p: p.slice(), pos: p.slice(), f: c.f.slice(), radius: 1, c, n: c.n, ship: cruName(c.n)}, game.t); w.name = tr('Low wake: {ship}', {ship: w.ship});
	game.wakes.push(w); say(tr('It left a low wake: {k} to follow it, for {t}', {k: inKey('navTarget'), t: fmtClock(Kz.WAKE.life)}), '#6cc9e8'); return w;
}
/* a contest's end: the one of the two that you had targeted, if it is out of cruise */
function wakeOf(D) { const k = D && D.ships.find(q => !Kz.pilot(q.c) && q.c.n && q.c.n == game.tgt);   /* (0.9.118: another of the wing leaves theirs when their own game drops them: farDrop) */ return k ? wakeLeft(k.c, k.p) : null }
/* its name with its time left, for the HUD */
const wakeText = w => w.name + ' · ' + fmtClock(Kz.wakeLeft(w, game.t));
/* (0.9.99) is it here for you: a low wake always; a high one while your sensors reach it, in cruise or out, or while you read it */
function wakeIn(w) { return w.kind != 'highwake' || w == game.nav || Kz.inReach(w, s.p, game.cruise.on ? game.cruise.v : 0) }
const mapHint = () => tr('Shown in the orrery') + ' (' + inKey('map') + (inHand() == 'keys' ? ', Tab)' : ')');
const galHint = () => tr('Shown in the galaxy map') + ' (' + inKey('map') + ')';
function wakeNav(w) {
	w.seen = true; navTarget(); game.nav = w;
	if (w.kind == 'highwake') { say(tr('High wake: bound for {system}', {system: w.star.name}) + '. ' + galHint(), '#6cc9e8'); Snd.cue('tick'); return }
	say(wakeText(w) + ' · ' + H.fmtDist(len(sub(w.p, s.p))) + '. ' + mapHint(), '#6cc9e8'); Snd.cue('tick');
}
/* (the radial menu's way to it, for a gamepad and for touch) the newest first, then the others in turn */
function wakeFollow(high) { const L = wakesOf(high).reverse(); if (!L.length) { say(tr(high ? 'No high wake in reach' : 'No low wake to follow'), '#f2a33a'); Snd.cue('refused'); return } wakeNav(L[(L.indexOf(game.nav) + 1) % L.length]) }
const wakesOf = high => (game.wakes || []).filter(w => (w.kind == 'highwake') == !!high && wakeIn(w));
function wakeStep() {
	for (const w of game.wakes) if (game.t >= w.until) {
		w.gone = true; if (game.nav != w) continue;
		if (w.kind == 'highwake') { say(tr('The high wake has faded'), '#9fb0cc'); Snd.cue('tick'); continue }
		say(tr('The low wake has faded'), '#9fb0cc'); Snd.cue('tick'); if (game.ap && game.ap.mode == 'cruise') apOff();   /* (cruise assist does not fly on to somewhere else) */
	}
	if (game.wakes.some(w => w.gone)) game.wakes = game.wakes.filter(w => !w.gone);
	/* out of cruise near one, however you came there: its ship is there (a contest's comes with its drop, below) */
	if (!game.cruise.on) for (const w of game.wakes) if (w.kind == 'wake' && !w.landed && len(sub(w.p, s.p)) < CRU.land) wakeLand(w);
}
function wakeLand(w) {
	w.landed = true; if (w.c.far) return farLand(w);
	const D = game.cru && game.cru.scene === scene && game.cru.C.drops.find(d => d.ships.some(k => k.c == w.c));
	if (D) { if (!D.landed) cruDropped(D) } else if (w.c.n) cruArrive(w.c);
	return game.npcs.includes(w.n) && !w.n.cs.dead ? w.n : null;
}
/* there: out of cruise a little short of the point, facing it, with whatever is there; the ship is your target again */
function wakeReached(w) {
	const cz = game.cruise, o = Kz.wakeOut(w, s.p, Fl.forward(s)), u = R.basis(s.q).u; s.p = o.p; s.q = Sc.lookRotation(o.f, Math.abs(dot(u, o.f)) > 0.98 ? R.basis(s.q).r : u);
	Sc.dropOut(s, cz); cz.on = false; game.throttle = Math.min(1, len(s.v) / s.spec.vmax); w.gone = true;
	const n = wakeLand(w); say(tr('Dropped out where {ship} did', {ship: w.ship}), '#6cc9e8'); Snd.cue('drop'); if (n) game.tgt = n;
}
/* (Part 8) what the sound has of them: the hum of the one you have targeted, fading as it does, a low one's louder as you
   come to it; and in a contest where its mark is, -1 to 1, and whether it is held */
function wakeHum() {
	const w = game.nav; if (!isWake(w) || !game.wakes.includes(w) || w.gone) return null; const high = w.kind == 'highwake';
	return {high, k: Kz.wakeFade(w, game.t) * (high || !game.cruise.on ? 0.7 : 1 - 0.5 * Math.min(1, len(sub(w.p, s.p)) / Math.max(1, 30 * game.cruise.v)))};
}
function tugTone() { const X = cruX(); return X ? {m: X.m, held: X.held} : null }
/* (Part 8) the first-time hints (cruisewords.js), one at a time, each once: when you are first in cruise, first have a wake
   to follow or read, first see a ship with a cruisebreaker of your own, and first are what others' hunt. Its time runs only
   while it shows: not on the maps, nor during a contest. Kept with the settings (Settings, First-time hints) */
const HINT = {gap: 3, kept: 4};
function hintDue() {
	const S = game.settings.hints, fresh = id => !S.seen.includes(id), K = game.cru, me = K && game.cruise.on ? K.me : null;
	if (bigOn() && !game.docked && fresh('bigship')) return 'bigship';
	if (fresh('wake') && (game.wakes || []).some(w => wakeIn(w) && !w.gone && (w.kind == 'wake' || !w.seen || w == game.nav))) return 'wake';
	if (!me) return null;
	if (fresh('cruise')) return 'cruise';
	if (fresh('breaker') && me.breaker && cruList().some(c => c.see == 'seen')) return 'breaker';
	if (fresh('hunted') && (me.cargo > 0 || me.wanted || me.price)) return 'hunted';
	return null;
}
function hintStep(dt) {
	const S = game.settings.hints; if (!S.on || apart() || !scene) { game.hint = null; return }
	const h = game.hint; if (cruX() || game.thrown || game.navPick || game.mapOpen || game.jump && game.jump.tunnel != null) return;
	if (!h) { const id = game.t >= (game.hintAt || 0) && hintDue(); if (id) { const [title, text] = id == 'bigship' ? BIGHINT : Cw.HINTS[id]; game.hint = {id, title, text, t: 0, secs: Cw.secs(tr(text))} } return }
	h.t += dt; if (h.t > HINT.kept && !S.seen.includes(h.id)) S.seen.push(h.id);
	if (h.t >= h.secs) hintDone();
}
function hintDone() { const S = game.settings.hints, h = game.hint; if (!S.seen.includes(h.id)) S.seen.push(h.id); game.hint = null; game.hintAt = game.t + HINT.gap }
/* what the HUD draws of it */
function hintHud() {
	const h = game.hint; if (!h || cruX() || game.thrown || game.navPick) return null; const k = (Cw.HINTS[h.id] || BIGHINT)[2];
	return {title: tr(h.title), text: tr(h.text, {k: k ? inKey(k) : ''}), more: tr('More: {k}', {k: inKey('help')}), fade: Math.min(1, h.t / 0.4, (h.secs - h.t) / 0.8)};
}
/* the HUD's marks for them, in cruise (the one you follow has the navigation target's, with its name) */
function wakeMarks(cam) {
	const L = game.wakes.filter(w => (w.kind == 'highwake' || game.cruise.on) && wakeIn(w)); if (!L.length) return null;
	return L.map(w => { const p = project(cam, w.p); return {x: p.x, y: p.y, on: p.z > 0 && p.x > 0 && p.x < W && p.y > 0 && p.y < Hh, name: w == game.nav ? null : wakeText(w), fade: Kz.wakeFade(w, game.t), high: w.kind == 'highwake'} });
}
/* and what is seen of one: rings of light opening from where the ship went, a little way off in its direction */
function wakeDraw(glows, cam) {
	/* a high wake: a shaft of light the way the ship went, running out along it, and its flash as it goes */
	for (const w of wakesOf(true).slice(-3)) {
		const d = sub(w.p, cam.p), D = len(d); if (D < 1) continue; const near = game.cruise.on ? 300 : 3000, at = add(cam.p, mul(d, Math.min(D, near) / D)), k0 = Math.max(1, Math.min(D, near) / 300), al = Kz.wakeFade(w, game.t), age = game.t - w.born;
		for (let i = 0; i < 26; i++) { const k = (i / 26 + game.t * 0.12) % 1; glows.push({pos: add(at, mul(w.f, 80 * k0 * k)), radius: (0.7 + 1.6 * (1 - k)) * k0, col: [0.55, 0.75, 1], alpha: al * 0.75 * (1 - k), scale: 3, min: 0.001}) }
		glows.push({pos: at, radius: (3 + (age < 1.5 ? 16 * (1 - age / 1.5) : 0)) * k0, col: [0.75, 0.88, 1], alpha: al * 0.8, scale: 3, min: 0.002});
	}
	if (game.cruise.on) for (const w of wakesOf(false).slice(-3)) {
		const d = sub(w.p, cam.p), D = len(d); if (D < 1) continue; const g = mul(d, 1 / D), at = add(cam.p, mul(g, Math.min(D, 300))), u = norm(cross(g, Math.abs(g[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(g, u), al = Kz.wakeFade(w, game.t);
		for (const o of [0, 0.5]) { const k = (game.t * 0.3 + o) % 1, r = 5 + 26 * k; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI; glows.push({pos: add(at, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))), radius: 1.5, col: [0.45, 0.8, 1], alpha: al * 0.8 * (1 - k), scale: 3, min: 0.0012}) } }
	}
}
/* the orrery's, while it is your navigation target */
/* ---- high wakes (0.9.99; the plan's Part 4) ----
   A ship that jumps to another system, from normal space or from cruise, leaves one where it jumped from, for two minutes,
   seen from either. Read (targeted), it tells the system, and the galaxy map highlights it. Entering a system there are none,
   and those of the one you leave go with you (the owner: none where no player is): your own are never seen by anyone. */
/* the stars a ship with this jump range may go to from here (the nearest few hundred, looked up once a system) */
function starsRound(range) {
	const g = game.star; if (!game.roundOf || game.roundOf.id != g.id) game.roundOf = {id: g.id, list: G.nearestStars(at(g), 200).filter(x => x.kind == 'star' && x.id != g.id && !x.heart)};
	return game.roundOf.list.filter(x => x.d <= range);
}
function highLeft(n, p, f, role, was) {
	if (!game.wakes || !scene || !wingKeeps()) return null;
	const star = Kz.bound(starsRound(n.ship.jump), role, {ok: x => G.system(x).planets.length > 1, owned: x => !!T.ownerOf(x, game.day).owner, port: x => T.portsAt(x, game.day).length > 0}, Math.random); if (!star) return null;
	return highMade({n, role, ship: cruName(n), star, p, f, wid: n.id + ':' + Math.round(game.t * 10)}, was);
}
/* (0.9.104: in two parts, for those another game of the wing tells of) o: {n (the ship, if you know it), role, ship (what you call it), star, p, f, wid} */
function highMade(o, was, left) {
	const {n, role, star, p, f} = o, w = Kz.wake({kind: 'highwake', p: p.slice(), pos: p.slice(), f: f.slice(), radius: 1, n, role, ship: o.ship, star, wid: o.wid}, game.t); w.name = tr('High wake: {ship}', {ship: w.ship}); if (left != null) w.until = game.t + left;
	const told = was || len(sub(p, s.p)) < Kz.HIGH.near; w.seen = !told;   /* (one far off is there to be read, but does not come first) */
	if (told) say(tr('It left a high wake: {k} to read it, for {t}', {k: inKey('navTarget'), t: fmtClock(Kz.WAKE.life)}), '#6cc9e8');
	game.wakes.push(w); game.wakes = Kz.trim(game.wakes, game.nav); if (n && n.member == null) game.bound = [...(game.bound || []).filter(b => b.n != n).slice(1 - Kz.HIGH.most), {n, role, star: star.id, t: game.t}];
	return w;
}
/* followed: those that jumped here a little before you are in cruise across the system, somewhere (item 21: nothing says where) */
function wakeMeet() {
	const L = (game.bound || []).filter(b => b.star == game.star.id && game.t - b.t < Kz.HIGH.meet); game.bound = []; if (!L.length || apart() || !wingKeeps() || !scene) return [];
	const K = cruOf(), off = q => len(sub(q.p, s.p)), P = K.world.places.slice().sort((a, b) => off(b) - off(a)), far = P.filter((q, i) => !i || off(q) > 1e9); if (P.length < 2) return [];
	return L.map(b => {
		const n = b.n, r = Math.random, to = far[Math.floor(r() * far.length)], line = sub(to.p, s.p), p = add(s.p, mul(line, 0.05 + 0.4 * r()));
		const role = b.role == 'hunter' ? 'assassin' : b.role == 'trader' || b.role == 'smuggler' || b.role == 'target' || Kz.HUNTERS.includes(b.role) ? b.role : 'trader';
		const c = Kz.spawn(K.C, K.world, {role, from: {name: '', p: s.p.slice(), stop: 0}, to, p, f: norm(line), stays: true}); c.v = Math.max(Kz.CRUISE.min, K.world.limit(p) * c.thr * 0.8);
		/* the same ship, as damaged as it left; what it was doing there is behind it */
		farOwn(n); n.cs.dead = false; n.escaped = n.gone = false; n.jc = n.restTill = n.thrownTill = null; n.foe = n.rival = null; n.foes = []; for (const k of ['fight', 'raid', 'asn', 'traffic', 'show']) delete n[k];
		n.s.w = [0, 0, 0]; npcMesh(n); cruTake(c, n); c.stays = true; cruSync(c, 0); return c;
	});
}
/* the galaxy map's, while you read it */
function highMark() { const w = game.nav; return w && w.kind == 'highwake' && game.wakes.includes(w) ? {star: w.star, name: wakeText(w), keys: {jump: keyOf('jump'), route: keyOf('route')}} : null }
function wakeMark() { const w = game.nav; return w && w.kind == 'wake' && game.wakes.includes(w) ? {p: w.p.slice(), name: wakeText(w), star: game.star.id} : null }
/* (Part 2) and into it: a trader that has flown out from a port of this system goes on in cruise, the same ship */
function cruDepart(n) {
	if (apart() || !wingKeeps() || !scene || n.cs.dead || n.provoked) return null;
	const K = cruOf(); if (K.count === 0 || K.C.list.length >= CRU.most) return null;
	const sp = n.traffic && n.traffic.sp, from = K.world.places.find(q => sp ? q.body == sp.body : q.port); if (!from || K.world.places.length < 2) return null;
	const out = norm(sub(n.s.p, from.p)), d = Math.max(len(sub(n.s.p, from.p)), from.stop * 1.03), f = Fl.forward(n.s);
	const c = Kz.spawn(K.C, K.world, {role: 'trader', from, p: add(from.p, mul(out, d)), f}); if (!c) return null;
	n.traffic = null; n.gone = true; if (game.tgt == n) { game.tgt = null; say(tr('{ship} went into cruise', {ship: pname(n)}), '#9fb0cc') }
	cruTake(c, n); n.gone = false; game.npcs = game.npcs.filter(x => x != n); c.turn = Math.max(c.turn, 0.2); return c;
}
/* its ship follows the point: where it is, its speed, and its nose, leaning into its turns */
function cruSync(c, dt) {
	const n = c.n; if (!n) return;
	const a = dt > 0 ? mul(sub(c.f, c.f0 || c.f), 1 / dt) : [0, 0, 0], ref = Math.abs(c.f[2]) < 0.95 ? [0, 0, 1] : [1, 0, 0], want = norm(add(ref, mul(a, 2.2)));
	c.up = norm(add(c.up, mul(sub(want, c.up), Math.min(1, 2 * dt)))); c.f0 = c.f;
	n.s.p = c.p; n.pos = c.p; n.s.v = mul(c.f, c.v); n.s.q = Sc.lookRotation(c.f, Math.abs(dot(c.up, c.f)) > 0.98 ? ref : c.up); n.s.w = [0, 0, 0];
}
/* your ship just went into cruise: a ship, rock or canister held as the target is left behind */
function cruEnter() {
	const T0 = game.tgt; if (!T0 || T0.cz || !['ship', 'canister', 'asteroid'].includes(T0.kind)) return;
	game.tgt = null; game.sub = null; say(T0.kind == 'ship' && !T0.known && !['friend', 'wing'].includes(stanceOf(T0)) ? tr('In cruise: your target left behind in normal space') : tr('In cruise: {ship} left behind in normal space', {ship: pname(T0)}), '#9fb0cc');
}
function cruStep(dt) {
	if (apart() || !scene) { game.cru = null; game.wakes = []; return }
	wakeStep();
	const K = cruOf(), me = game.cruise.on ? cruMe(K) : null, keeps = wingKeeps();
	if (K.far.size || wingOn()) farAll(K, dt, keeps);   /* (0.9.104) */
	if (!me && K.me && K.me.X) farOver(K, K.me.X, 'gone');   /* (0.9.118: out of cruise by some other way) */
	const ev = !keeps ? [] : Kz.step(K.C, dt, K.world, me, {count: K.count, skill: Cr.skill(game.P), hunts: CRU.hunts && !game.jump, make: cruDress, ends: p => Sc.cruiseEnds(scene, p)});
	for (const e of ev) if (e.k == 'jump' && e.c.n) {   /* (0.9.99) */
		const n = e.c.n, was = game.tgt == n; n.cz = null; e.c.n = null; if (was) game.tgt = K.tg = null;
		if (was || len(sub(e.c.p, s.p)) < Kz.HIGH.near) say(tr('{ship} jumped out to hyperspace', {ship: cruName(n)}), '#9fb0cc'); highLeft(n, e.c.p, e.c.f, e.c.role, was);
	}
	for (const e of ev) if (e.k == 'arrive' && e.c.n) {
		farLeft(K, e.c, e.c.p, null);   /* (0.9.104: for a wing's guests, to follow) */
		if (e.c.n == game.tgt) { say(tr('{ship} dropped out of cruise at {place}', {ship: pname(e.c.n), place: e.c.to.name}), '#9fb0cc'); if (me) wakeLeft(e.c, e.c.p); game.tgt = K.tg = null }
		/* (Part 2) one that drops out near you comes into normal space there: at a space port it goes in to dock */
		if (!me && len(sub(e.c.p, s.p)) < CRU.land || mateNear(e.c.p, CRU.land)) cruArrive(e.c);
	}
	for (const e of ev) {
		if (e.k == 'end') { farTold(K, e.X, e.how, e.X.drop); farDrops(K, e.X.drop) }
		if (e.k == 'warn' && e.q.me && e.on) { say(tr('Cruisebreaker forming on you: {ship} behind. Break its line, or outrun it', {ship: cruName(e.c.n)}), '#e5484d'); Snd.cue('incoming') }
		else if (e.k == 'contest' && e.X.mine) contestBegun(e.X);
		else if (e.k == 'contest' && (e.att.see == 'seen' || e.def.see == 'seen')) say(tr('A cruisebreaker at work: {a} on {b}', {a: cruName(e.att.n), b: cruName(e.def.n)}), '#f2a33a');
		else if (e.k == 'end' && [e.X.att.n, e.X.def.n].includes(game.tgt)) { say(e.how == 'escape' ? tr('{a} slipped the cruisebreaker; {b} dropped out', {a: cruName(e.X.def.n), b: cruName(e.X.att.n)}) : tr('Both dropped out of cruise'), '#9fb0cc'); if (me) wakeOf(e.X.drop); if ((game.tgt != e.X.def.n || e.how != 'escape') && game.tgt.member == null) game.tgt = K.tg = null }
	}
	for (const c of [...K.C.list, ...K.far.values()]) {
		cruSync(c, dt);
		c.see = me && c.n && !(c.far && c.n.cloak == 2) ? Kz.sight(me, c, K.world) : null; if (c.see == 'seen') c.seenAt = game.t;
	}
	for (const d of K.C.drops) if (!d.landed && (!me && len(sub(d.p, s.p)) < CRU.drop || mateNear(d.p, CRU.drop))) cruDropped(d);   /* (one that came out of cruise near here in the last two minutes) */
	/* (item 4a) the target slowed out of sight, or got away: held three seconds, then lost */
	if (K.tg && me && !cruSeen().includes(K.tg)) { say(tr('Contact lost'), '#f2a33a'); Snd.cue('tick'); if (game.tgt == K.tg) game.tgt = null }
	K.tg = me && game.tgt && game.tgt.cz ? game.tgt : null;
}
/* slow enough that a ship like yours, going as fast as it may here, would not see you */
function cruLow() { const K = game.cru; if (!K || !K.me) return false; return K.world.limit(s.p) > Kz.sightRatio({size: ship.size}, {size: ship.size}) * Math.max(1, game.cruise.v) }
/* where one is drawn: in its direction, from a few of its lengths off (close) to a couple of dozen (at the end of your reach) */
function cruShow(c, cam) {
	const d = sub(c.n.s.p, cam.p), D = len(d) || 1, L = c.n.ship.length, k = Math.min(1, D / Kz.reachOf(game.cruise.v));
	return add(cam.p, mul(d, Math.min(D, L * (CRU.near + (CRU.far - CRU.near) * Math.sqrt(k))) / D));
}
function cruDraw(items, glows, cam, sun) {
	if (game.wakes && game.wakes.length) wakeDraw(glows, cam);
	if (!game.cruise.on) return;
	/* a breaker's hold on a ship, seen by anyone near: a line of light between the two */
	for (const X of game.cru ? [...game.cru.C.contests || [], ...farSeen(game.cru)] : []) { if (X.over || X.mine || X.att.see != 'seen' || X.def.see != 'seen') continue; const a = cruShow(X.att, cam), b = cruShow(X.def, cam); for (let i = 1; i < 24; i++) { const k = (i / 24 + game.t * 0.4) % 1; glows.push({pos: add(a, mul(sub(b, a), k)), radius: X.def.n.ship.length * 0.028, col: X.held ? [1, 0.35, 0.3] : [1, 0.7, 0.35], alpha: 0.7, scale: 3, min: 0.0012}) } }
	for (const c of cruList()) {
		if (!c.see && c.n != game.tgt) continue;
		const n = c.n, at = n.show = cruShow(c, cam), L = n.ship.length;
		if (c.see == 'streak') { for (let i = 0; i < 26; i++) glows.push({pos: add(at, mul(c.f, L * (4 - i * 0.7))), radius: L * 0.07, col: [0.7, 0.85, 1], alpha: 0.4 * (1 - i / 26), scale: 3, min: 0.0018}); continue }   /* (item 5: someone, no more) */
		/* (the owner, 2026-12-29: "other ships that are cruising should appear as pulsing points of light with luminescent
		   contrails") no hull is drawn in cruise: a point of light that pulses, each ship in its own time, and a long trail
		   behind it along its course, both in the colour of how it stands to you (cruisers.js LIGHT), which is what a
		   contact's wireframe shows too. Steady, with Reduce flashing. */
		const fade = c.see ? 1 : Math.max(0, 1 - (game.t - (c.seenAt || 0)) / Kz.SIGHT.hold), calm = reduceFlash(), st0 = stanceOf(n), hx = n.role != 'riftborn' && H.COLORS[H.STANCE[st0]], col = /^#[0-9a-f]{6}$/i.test(hx || '') ? [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16) / 255) : Kz.lightCol(st0, n.role), k = Kz.pulse(game.t, n.id || c.id, calm);   /* (the HUD's colour for it, so a colour-blind palette holds here too) */
		n.light = {col, k};
		glows.push({pos: at, radius: L * 0.3 * k, col, alpha: fade * 0.5 * k, scale: 3, min: 0.0045 * k});                     /* its halo */
		glows.push({pos: at, radius: L * 0.11 * k, col: [1, 1, 1], alpha: fade * Math.min(1, 0.85 * k), scale: 3, min: 0.0018 * k});   /* its heart */
		const G = Kz.LIGHT.glows; for (let i = 1; i <= G; i++) { const a = Kz.trail(i, G, game.t, calm); glows.push({pos: add(at, mul(c.f, -L * Kz.LIGHT.len * i / G)), radius: L * 0.1 * (1 - 0.6 * i / G), col, alpha: fade * 0.5 * a, scale: 3, min: 0.0008 * (1 - 0.5 * i / G)}) }
	}
}
/* the HUD's markers for the others in sight (the target has its own), with their speed */
function cruMarks(cam, Tg) {
	if (!game.cruise.on) return null;
	return cruList().filter(c => c.see == 'seen' && c.n != Tg).map(c => { const p = project(cam, c.n.show || c.n.s.p), st0 = stanceOf(c.n); return {x: p.x, y: p.y, on: p.z > 0 && p.x > 0 && p.x < W && p.y > 0 && p.y < Hh, name: Mf.tier(st0, c.n).detail ? c.n.name : tr('Unidentified ship'), v: c.v, stance: st0} });
}
/* what the target display adds for one of them: its speed, and where the orrery is */
function cruCard(Tg, target) {
	const hint = mapHint();
	target.name = target.kind == 'contact' ? tr('Unidentified ship') : target.name; target.cruise = Tg.cz.v;
	if (target.dock) target.dock.line2 = hint; else target.note = hint;
	/* (Part 5) the cruisebreaker's three lights, and what else is in its way */
	const K = game.cru, me = K && K.me; if (!me || !me.breaker || !Tg.cz) return;
	const L = Kz.lights(me, Tg.cz, K.world), wait = breakerWait(), safe = safetyWith(Tg);
	if (me.X) { target.ident = null; return }   /* (one ring at a time) */
	target.cb = {range: L.range, los: L.los, speed: L.speed, all: L.all && !wait && !safe, share: L.share, ratio: L.ratio, secs: L.secs, note: safe ? tr(SAFE[safe]) : !L.size ? tr('Too big for a size {n} cruisebreaker', {n: me.breaker.size}) : wait ? tr('Cruisebreaker resting: {n} s', {n: Math.ceil(wait)}) : L.range && L.los && L.speed ? (L.nose ? inKey('breaker') + ': ' + tr('Cruisebreaker') : tr('Bring your nose within {n}°', {n: Kz.BREAK.cone})) : null};
}
/* ---- the cruisebreaker (Part 5) ---- */
/* (0.9.118) the breaker safety between two of the wing (item 28a): whose is on, when this ship is a wing mate's; else null */
const SAFE = {mine: 'Safety on', theirs: 'Their safety is on'};
const safetyWith = n => n && n.member != null ? Kz.safety(game.settings.wing.safety, !(wingOn() && game.wing.off.get(n.member))) : null;
function toggleSafety() { game.settings.wing.safety = !game.settings.wing.safety; persist(); safetySaid() }
function safetySaid() { const on = game.settings.wing.safety; say(tr(on ? 'Breaker safety on: no cruisebreaker between you and your wing' : 'Breaker safety off: a wing mate with theirs off may pull you out of cruise, and you them'), on ? '#9fb0cc' : '#f2a33a'); Snd.cue('tick') }
const breakerWait = () => Math.max(0, (game.breakerRest || 0) - game.t);
/* the drive rests after you were pulled out of cruise: a refusal, or null */
function driveRest(what) { const w = (game.driveRest || 0) - game.t; if (w <= 0) return false; say(tr(what == 'cruise' ? 'Drive resting after the drop: cruise in {n} s' : 'Drive resting after the drop: a jump in {n} s', {n: Math.ceil(w)}), '#f2a33a'); Snd.cue('refused'); return true }
/* there is law here, and this ship has done nothing to be stopped for */
const breakerCrime = n => !!(game.own && game.own.owner) && !game.star.rift && !isHostile(n) && !n.wanted && !(n.ship && n.role == 'pirate');
/* in cruise the gamepad's missile button and touch's start it, for a ship that has one */
function breakerPad() { const t = game.touch.msl; if (!game.cruise.on) return false; game.touch.msl = false; return !!ship.breaker && !cruX() && (t || RG.lastInput == 'pad' && RG.pressed('missile')) }
function breakerGo() {
	const no = t => { say(t, '#f2a33a'); Snd.cue('refused') }, Tg = game.tgt, K = game.cru, me = K && K.me;
	if (!ship.breaker) return no(tr('No cruisebreaker fitted: outfitters sell them'));
	if (!game.cruise.on) return no(tr('A cruisebreaker works only in cruise, on a ship in cruise'));
	if (!M.works(fit, 'power')) return no(tr('The cruisebreaker needs working power'));
	if (breakerWait()) return no(tr('Cruisebreaker resting: {n} s', {n: Math.ceil(breakerWait())}));
	if (!Tg || !Tg.cz || !me || Tg.cz.see != 'seen') return no(tr('Target a ship in cruise first'));
	{ const safe = safetyWith(Tg); if (safe) return no(tr(SAFE[safe])) }   /* (0.9.118) */
	if (game.wing && game.wing.ask) return;   /* (asked already: the answer is on its way) */
	if (me.X || Tg.cz.X) return no(tr('That ship is in a contest already'));
	const L = Kz.lights(cruMe(K), Tg.cz, K.world);
	if (!L.size) return no(tr('Too big to hold with a size {n} cruisebreaker', {n: ship.breaker.size}));
	if (!L.range) return no(tr('Out of range: within {n} s of flight at your speed', {n: Kz.BREAK.range[ship.breaker.grade]}));
	if (!L.los) return no(tr('Something is between you'));
	if (!L.speed) return no(tr('Too fast to hold: {a} times your speed, {b} at most', {a: L.share.toFixed(2), b: L.ratio.toFixed(2)}));
	if (!L.nose) return no(tr('Bring it within {n}° of your nose', {n: Kz.BREAK.cone}));
	if (Tg.cz.far && !wingKeeps()) return farAsk(Tg);   /* (0.9.118: the game that keeps the system starts it) */
	breakerCharge(Tg); breakerStart(Tg.cz);
}
function breakerCharge(Tg) {
	if (Tg.member != null) return;   /* (between two of a wing, both willing, it is no crime) */
	/* on a ship that has done nothing, where there is law, it is an assault on it; and whoever it is, it is after you now */
	if (breakerCrime(Tg)) { En.provoke(Tg, [Tg, ...game.npcs, ...cruList().map(c => c.n)]); say(tr('Cruisebreaker used on {ship}: a crime here, an assault. The patrol will come.', {ship: pname(Tg)}), '#e5484d') }
	else Tg.provoked = Tg.provokedByPlayer = true;
}
function breakerStart(c) { contestWith(game.cru, game.cru.me, c) }
/* ---- the contest (Part 6) ---- */
/* what you may call it: its name once it is identified */
const cruName = n => Mf.tier(stanceOf(n), n).detail ? pname(n) : tr('Unidentified ship');
const cruX = () => { const X = game.cru && game.cruise.on && game.cru.me && game.cru.me.X; return X && !X.over ? X : null };
function contestBegun(X) {
	const o = X.mine == 'att' ? X.def : X.att; game.ap = null; game.tgt = o.n; o.seenAt = game.t; game.radial = null; game.autoJumpAt = null;
	if (game.jump) { game.jump = null; say(tr('Held by a cruisebreaker: no jump'), '#f2a33a') }   /* (0.9.118) */
	if (bigOn()) { const Hs = helmState(); Hs.brk = null; Hs.go = null; say(X.mine == 'att' ? tr('Cruisebreaker on {ship}: the helm holds it. {k} lets go', {ship: cruName(o.n), k: inKey('cruise')}) : tr('Cruisebreaker on you, from {ship}: the helm is evading. Hold {k} to yield', {ship: cruName(o.n), k: inKey('cruise')}), X.mine == 'att' ? '#6cc9e8' : '#e5484d'); Snd.cue(X.mine == 'att' ? 'lock' : 'critical'); return }
	say(X.mine == 'att' ? tr('Cruisebreaker on {ship}: keep it in the ring', {ship: cruName(o.n)}) : tr('Cruisebreaker on you, from {ship}: steer the crosshair away. Hold {k} to yield', {ship: cruName(o.n), k: inKey('cruise')}), X.mine == 'att' ? '#6cc9e8' : '#e5484d'); Snd.cue(X.mine == 'att' ? 'lock' : 'critical');
}
/* one step of yours, in place of cruise's: you steer as ever in cruise, the throttles are held, and the breaker keeps the
   two ships together. Returns nothing: it drops you itself */
function cruContest(input, dt) {
	const K = game.cru, X = cruX(), me = K.me, att = X.mine == 'att', o = att ? X.def : X.att, p0 = s.p, cz = game.cruise;
	const env = Sc.cruiseStep(scene, s, cz, Object.assign({}, input, {throttle: 0.5}), dt, null, false);
	me.p = p0; me.f = Fl.forward(s);
	/* (the big ships' plan, Part 7, item 4) a commanded ship's side of it is flown by her helm, with the hand the computer's
	   pilots have (cruisers.js chase and slip) at HELMV.hand: the attacker keeps its nose on the line, the defender evades */
	if (bigOn() && !game.thrown) { me.f = att ? Kz.chase(X, me, HELMV.hand, dt) : Kz.slip(X, me, HELMV.hand, dt); const up = R.basis(s.q).u; s.q = Sc.lookRotation(me.f, Math.abs(dot(up, me.f)) > 0.95 ? R.basis(s.q).r : up); s.w = [0, 0, 0] }
	if (o.puppet) o.puppet(X, o, dt); else if (o.steer) o.steer(dt); else o.f = att ? Kz.slip(X, o, X.ds, dt) : Kz.chase(X, o, X.as, dt);
	Kz.together(X, dt, K.world); s.p = me.p; cz.v = me.v; s.v = mul(me.f, me.v); o.seenAt = game.t;
	if (X.net) return farContest(X, dt);   /* (0.9.118: another's game decides it) */
	/* too near a world, a port or the star: it throws both out, clean */
	if (env) { say(tr('Dropped out near {place}, the cruisebreaker with you', {place: Sc.nearest(scene, s.p).what.name}), '#f2a33a'); cruEnd(X, 'yield'); return null }
	/* the cruise key: held half a second, the defender gives in, in time; the attacker, pressing it, lets go */
	X.hold = RG.down('cruise') ? (X.hold || 0) + dt : 0; let gives = false;
	if (att) { if (X.tap || RG.pressed('cruise')) { say(tr('You let go of it'), '#9fb0cc'); cruEnd(X, 'escape'); return null } gives = o.steer ? !!o.yields : X.gives != null && X.m >= X.gives }
	else if (X.tap || X.hold >= 0.5) { if (Kz.canYield(X)) gives = true; else if (!X.late) { X.late = true; say(tr('Too late to yield'), '#e5484d'); Snd.cue('refused') } X.tap = false }
	const was = X.held, how = !att && o.lets ? 'escape' : Kz.contestStep(X, att ? me.f : o.f, att ? o.f : me.f, dt, gives);   /* (lets, 0.9.118: another pilot letting go) */
	contestCues(X, was, att);
	if (how) cruEnd(X, how);
	return null;
}
function contestCues(X, was, att) {
	if (X.held != was && att) Snd.cue('tick');
	if (!att && X.m > 0.4 && X.t >= (X.beep || 0)) { X.beep = X.t + (X.m > Kz.CONTEST.notch ? 0.6 : 1.2); Snd.cue('warning') }
}
/* thrown out of cruise: the ship tumbles and nothing answers, for a few seconds by the difficulty; the view blurs and
   darkens, and clears over the last of them. The flight assist is as it was after */
const thrownFor = () => Kz.CONTEST.thrown[Cr.diffOf ? Cr.diffOf(game.P) : 'pilot'] || Kz.CONTEST.thrown.pilot;
function tumble() { const r = Math.random, q = r() * 2 - 1, a = r() * 2 * Math.PI, z = Math.sqrt(1 - q * q), w = (Kz.CONTEST.spin[0] + r() * (Kz.CONTEST.spin[1] - Kz.CONTEST.spin[0])) * Math.PI / 180; return [z * Math.cos(a) * w, z * Math.sin(a) * w, q * w] }
function thrownStep() {
	const T0 = game.thrown; if (!T0) return; const left = T0.until - game.t;
	if (left <= 0) { game.thrown = null; s.fa = T0.fa; say(tr('Control regained'), '#7fd1a8'); Snd.cue('wake'); return }
	const k = Math.min(1, left / Kz.CONTEST.clear); game.vision = Object.assign({}, game.vision, {blur: Math.max(game.vision.blur || 0, 0.85 * k), dark: Math.max(game.vision.dark || 0, 0.7 * k)});
}
/* what the HUD draws of a contest */
function contestHud(cam) {
	const X = cruX(); if (!X) return null; const me = game.cru.me, att = X.mine == 'att', o = att ? X.def : X.att, k = project(cam, add(cam.p, mul(CBf(cam), 1e6))).k, ring = Math.tan(Kz.CONTEST.cone * Math.PI / 180) * k;
	const out = {att, m: X.m, left: Math.max(0, Kz.CONTEST.most - X.t), notch: Kz.CONTEST.notch, held: X.held, ring, them: cruName(o.n), stance: stanceOf(o.n), key: inKey('cruise'), yields: !att && Kz.canYield(X), hold: Math.min(1, (X.hold || 0) / 0.5)};
	if (att) { const p = project(cam, add(cam.p, mul(X.b, 1e6))); out.mark = {x: p.x, y: p.y, on: p.z > 0} }
	else { const e = sub(o.f, X.b), B = R.basis(cam.q), lim = Hh * 0.42; let x = dot(e, B.r) * k, y = -dot(e, B.u) * k; const L = Math.hypot(x, y); if (L > lim) { x *= lim / L; y *= lim / L } out.cross = {x: W / 2 + x, y: Hh / 2 + y} }
	return out;
}
const CBf = cam => R.basis(cam.q).f;
/* how it ended, for you and for those near you */
function cruEnd(X, how) { const D = Kz.finish(game.cru.C, X, how); farTold(game.cru, X, how, D); farDrops(game.cru, D); contestSaid(X, how); if (X.mine == 'def' && how == 'escape') { wakeOf(D); if (game.tgt == X.att.n && X.att.member == null) game.tgt = game.cru.tg = null }
	if (D.ships.some(k => k.c.me) || !game.cruise.on && len(sub(D.p, s.p)) < CRU.drop) cruDropped(D); return D }
function contestSaid(X, how) {
	/* (Part 8: each ending has its own sound: thrown out alone, slipping it, forced out together, or a clean yield) */
	if (X.mine == 'att' && how == 'escape') { game.breakerRest = game.t + Kz.BREAK.rest; say(tr('It slipped you: thrown out of cruise'), '#e5484d'); Snd.cue('castout') }
	else if (X.mine == 'def' && how == 'escape') { say(tr('You slipped it: {ship} is out of cruise', {ship: cruName(X.att.n)}), '#7fd1a8'); Snd.cue('slip') }
	else if (X.mine) { say(how == 'forced' ? tr('Forced out of cruise, both of you') : X.mine == 'att' ? tr('{ship} gave in: out of cruise together', {ship: cruName(X.def.n)}) : tr('You gave in: out of cruise together'), how == 'forced' ? '#e5484d' : '#6cc9e8'); Snd.cue(how == 'forced' ? 'thrown' : 'yielded') }
}
/* you, out of cruise where a contest put you. mine: {p, side, thrown}; secs: how long without control, if thrown */
function cruOut(mine, secs) {
	const cz = game.cruise; s.p = mine.p.slice(); Sc.dropOut(s, cz); cz.on = false; cz.charge = 0; game.ap = null; s.w = [0, 0, 0]; game.throttle = Math.min(1, len(s.v) / s.spec.vmax);
	if (mine.side == 'def') game.driveRest = game.t + CRU.driveRest;
	game.tgt = null;   /* (its sound: contestSaid) */
	if (mine.thrown) { game.thrown = {until: game.t + secs, fa: s.fa}; s.fa = false; s.w = tumble() }
}
/* out of cruise together: each where the drop put it. The one pulled out rests its drive; the two are after each other */
function cruDropped(D) {
	D.landed = true; const mine = D.ships.find(k => k.c.me), made = [];
	if (mine) cruOut(mine, thrownFor());
	for (const k of D.ships) if (!Kz.pilot(k.c) && k.c.n) {
		const n = cruLand(k.c, k.p, k.c.n.s.spec.vmax * 0.6); made.push({n, k}); game.cru.C.list = game.cru.C.list.filter(c => c != k.c);
		if (k.thrown && game.cru.C.t - D.t < thrownFor()) { n.thrownTill = game.t + thrownFor() - (game.cru.C.t - D.t); n.s.fa = false; n.s.w = tumble() }
		n.ai.mode = n.ai.base = 'trade'; if (k.side == 'def') n.restTill = game.t + CRU.driveRest;
		if (n.role == 'trader' && n.cs.load.guns.length + (n.cs.load.missiles ? 1 : 0) >= CRU.guns) { n.stand = true; n.ai.fleeAt = 0.3 }
	}
	const [a, b] = made; if (a && b) { a.n.rival = b.n; b.n.rival = a.n; C.warFit(a.n.cs); C.warFit(b.n.cs) }   /* (as a war's ships are fitted, and their hits on each other count for more: one against one, their shields came back between passes and neither could ever win) */ else if (a && mine && D.ships.length == 2) a.n.rival = ME;
	/* (0.9.118) with another of the wing: it goes for them; and you, for the one who came out with you, once their game has them there */
	const mate = D.ships.find(k => k.c.member != null); if (a && mate) { a.n.provoked = true; a.n.rival = game.npcs.find(n => n.member === mate.c.member) || null } else if (mine && mate) farWith(mate.c, D.gap, mine.side);
	if (mine && a) { game.tgt = a.n; say(cruName(a.n) + ' dropped out of cruise with you, ' + H.fmtDist(D.gap) + (mine.side == 'att' ? ' ahead' : ' behind'), '#6cc9e8') }
	return made.map(m => m.n);
}
/* and for the orrery: where it is (the scene's plane, in its own scale) and which way it heads */
function cruMark() {
	const c = game.cruise.on && game.tgt && game.tgt.cz; if (!c || !cruSeen().includes(game.tgt)) return null;
	return {p: c.p.slice(), f: c.f.slice(), name: Mf.tier(stanceOf(c.n), c.n).detail ? c.n.name : tr('Unidentified ship'), star: game.star.id};
}
function marshalsArrive() {
	game.marshalsAt = null;
	const w = En.marshalWing(); place(w);
	const want = En.marshalsWant(game.P, game.day);
	say('The Interstellar Marshals: ' + w.length + ' ships dropping in, ' + H.fmtDist(Math.min(...w.map(n => n.range))) + ' off. ' + (want && want.bounty >= En.MARSHALS.bounty ? 'Your bounties come to ' + want.bounty.toLocaleString('en-US') + ' SU.' : 'You have destroyed ' + (want ? want.kills : 0) + ' police ships in ' + En.MARSHALS.window + ' days.') + ' Their disruptors cut out shield generators and their tractor beams hold ships out of hyperspace: jump now if you can.', '#e5484d');
	Snd.cue('critical');
}
/* (0.9.104) your ship is out of normal space's fighting: docked, or in cruise, while a wing's pilots are still in it */
const outOfIt = () => game.docked || game.cruise.on || !!(game.air && game.air.down);   /* (down: your ship lost over a Flashpoint battle, the next not yet there) */
function combat(dt) {
	const P = game.P, pc = game.pcs;
	if (game.marshalsAt != null && game.t >= game.marshalsAt) marshalsArrive();
	warWaves(); fightStep();
	/* every ship's acceleration, for others' aim (combat.js track); the gimbal's reach from the field of view */
	C.track(s, dt); for (const n of game.npcs) if (!n.cs.dead) C.track(n.s, dt);
	pc.gimbalDeg = C.gimbalFor(fovNow());
	/* AI pilots: pick a foe now and then, fly, fire */
	for (const n of game.npcs) {
		if (n.cs.dead) continue;
		C.tick(n.cs, game.t, dt);
		if (n.remote) continue;   /* (0.5.2: the other pilot's ship, flown by them: duelNetStep) */
		/* (0.6.1) the host's hostile ships pick among the wing: the nearest not hidden or docked, now and then */
		if (wingKeeper() && n.foe && (n.foe == ME || n.foe.member != null) && game.t > (n.wingPick || 0)) { n.wingPick = game.t + 1; n.foe = wingFoe(n) }
		if (n.role == 'depot' || n.drone || n.still) continue;   /* (a drone of the prologue's: proZoneStep flies it; still: one of its Riftborn, not yet awake: proAmbStep) */
		/* (0.3.11) traffic on its autopilot, until someone fires on it; a forward base's turrets */
		if (n.traffic && !n.provoked && n.cs.lastHit < 0) { trafficFly(n, dt); continue }
		if (n.crew && rivalFly(n, dt)) continue;   /* (L4.7) */
		if (n.role == 'turret') { turretStep(n, dt); continue }
		if (n.warden) { wardenStep(n, dt); continue }   /* (L4.2b) */
		if (game.t >= n.next) {
			n.next = game.t + 0.7 + Math.random() * 0.6;
			let best = null, bd = 25000; n.foes = [];
			if (n.role != 'trader') {
				if (!outOfIt() && (n.duel || (game.air ? airFoe(n) : En.hostile(P, n)))) { const d = len(sub(s.p, n.s.p));   /* (0.6.2: a docked host isn't a target) */ if (d < bd || n.duel) { bd = d * 0.8; best = ME } }
				if (game.air && wingHost()) for (const m of game.npcs) if (m.member != null && !m.cs.dead && airSideOf(m) != airSideOf(n)) { const d = len(sub(m.s.p, n.s.p)); if (d < bd) { bd = d * 0.8; best = m } }   /* (over a Flashpoint battle: the pilots' enemies, wherever the lead is) */
				/* (0.7.8) against other ships, the nearest weighed by what's left of its shields, and the one it's on already
				   kept unless another is much better: a wing piles onto one whose shields are down, so they stay down (they
				   come back 2.5 s after the last hit) and it can be finished */
				for (const o of game.npcs) if (o != n && !o.cs.dead && o.role != 'depot' && En.enemies(n, o, P)) { if (len(sub(o.s.p, n.s.p)) < 8000) n.foes.push(o); const d = len(sub(o.s.p, n.s.p)) * (0.35 + 0.65 * (o.cs.shieldMax ? o.cs.shield / o.cs.shieldMax : 1)) * (o == n.foe ? 0.6 : 1) * (o.asn && o.asn.ship ? 2.5 : 1); if (d < bd) { bd = d; best = o } }
			} else if (n.provoked && !outOfIt()) best = ME;
			/* (0.9.89) pulled out of cruise together: each is after the other until one is gone (a merchant with guns enough stands and fights) */
			if (n.rival) { if (n.rival != ME && (n.rival.cs.dead || !game.npcs.includes(n.rival))) n.rival = null; else if (n.rival != ME || !outOfIt()) { best = n.rival; if (n.rival != ME && !n.foes.includes(n.rival)) n.foes.push(n.rival) } }
			n.foe = best;
			if (best && n.ai.mode == n.ai.base && n.ai.base != 'hold') n.ai.mode = n.role == 'trader' && !n.stand ? 'flee' : 'attack';
			if (!best && n.ai.mode == 'attack') n.ai.mode = n.ai.base;
			if (best == ME && !n.provokedByPlayer) { if (!n.wasHostile) hail(n); n.wasHostile = true }
		}
		/* (0.9.90) thrown out of cruise: tumbling, nothing answers, for the same few seconds as a pilot */
		if (n.thrownTill != null) {
			if (game.t < n.thrownTill) { n.s.grav = Sc.gravityAt(scene, n.s.p); Fl.step(n.s, {pitch: 0, yaw: 0, roll: 0, throttle: 0, strafe: [0, 0], thrust: 0}, dt, null); n.pos = n.s.p; n.thr = 0; continue }
			n.thrownTill = null; n.s.fa = true;
		}
		if (n.watch || n.leaving) guardStep(n);   /* (a carrier's patrols: patrols.js) */
		const f = n.foe, tgt = f == ME ? (cloaked() || outOfIt() ? null : {p: s.p, v: s.v, a: s.acc, heat: pc.heat, id: 'me'}) : f && !f.cs.dead ? {p: f.s.p, v: f.s.v, a: f.s.acc, heat: f.cs.heat, id: f.id, r: f.s.radius, ext: !!(f.ai && f.ai.ext)} : null;
		const c = C.think(n, tgt, n.home, game.t, null, game.duel ? 1 : Cr.skill(game.P), !!tgt && f != ME && !n.duel && f.member == null, n.duel ? null : senseOf(n, f));   /* (0.7.8: two ships neither the player's: a war fight) */   /* (0.5.6: how well they fight this pilot) */
		const bigN = npcBig(n), hm = bigN && tgt && !n.asn && n.ai.mode == 'attack' && !(n.watch || n.leaving) ? npcHelm(n, tgt) : null;   /* (the big ships' plan, Part 8: a big ship of the computer's is flown by its helm when it fights) */
		if (hm) { c.pitch = hm.pitch; c.yaw = hm.yaw; c.roll = hm.roll; c.throttle = hm.throttle; c.strafe = hm.strafe }
		if (n.asn && n.asn.ship) { c.roll = 0; if (game.as && Ob.guarding(game.as.G.held, n.asn.side, game.as.t)) c.fire = false }   /* (0.9.28: its point defence on the cannon's pulses) */
		if (n.ai.mode == 'flee' && npcJump(n, dt)) continue;   /* (0.7.8) */
		/* below a world's line: its gravity, its turning frame (as the player's), and 450 m kept off the ground */
		n.s.grav = Sc.gravityAt(scene, n.s.p);
		const nw = n.s.grav ? Sc.gravityWell(scene, n.s.p) : null, solid = nw && !nw.body.atmo && !(nw.body.src && nw.body.src.gas);
		const gk = solid ? (gr => C.groundKeep(n.s, gr.up, gr.alt, c))(Sc.groundAt(scene, nw.body, n.s.p, game.t)) : {strafe: hm ? c.strafe : [0, 0], throttle: c.throttle};
		n.thr = gk.throttle;   /* (0.8.0: its engine's sound) */
		Fl.step(n.s, {pitch: gk.pitch != null ? gk.pitch : c.pitch, yaw: gk.yaw != null ? gk.yaw : c.yaw, roll: c.roll, throttle: gk.throttle, strafe: gk.strafe, thrust: 0}, dt, nw ? Sc.worldFrame(nw.body) : null);
		holdOff(n.s);   /* (the same safety keeps them off the ground) */
		n.pos = n.s.p;
		if (tgt) {
			const d = len(sub(tgt.p, n.s.p));
			/* a Marshal's tractor beam on a wanted pilot */
			if (n.role == 'marshal' && f == ME && d < En.MARSHALS.tractor) { if (!held()) { say(n.name + ': tractor beam on you. Speed cut, hyperspace blocked: get clear of 3 km, or fight', '#e5484d'); Snd.cue('lock') } game.held = {by: n, until: game.t + 0.5} }
			/* the no-fire zone: only the Marshals fire inside it */
			if (n.role != 'marshal' && (inZone(n.s.p) || inZone(tgt.p))) continue;
			if (bigN) { if (n.ai.mode == 'attack' || c.fire) { const n0 = game.shots.length, k = npcWorked(n, f, tgt); if (f == ME && k) aimed(n0, 'me', n.name); if (k && d < 3000) gunSounds(n.cs, atOf(n.s.p, n.s.v)) } }
			else if (c.fire && d < (n.cs.load.turrets ? 4000 : 3500)) { const n0 = game.shots.length, k = C.fire(n.cs, n.s, game.t, tgt, game.shots, n.fight && f != ME ? C.heatWise(n.cs) : null); if (f == ME) aimed(n0, 'me', n.name); if (k && d < 3000) gunSounds(n.cs, atOf(n.s.p, n.s.v)) }
			/* their mass drivers: charged while they'd fire, let go at full charge */
			if (!bigN && C.railStep(n.cs, n.s, game.t, tgt, game.shots, c.fire && d < 4000 && !C.railReady(n.cs), dt) && d < 3000) Snd.cue('driver', null, atOf(n.s.p, n.s.v));
			if (C.updateLock(n.cs, n.s, tgt, dt) && c.missile && Math.random() < dt * 0.12) { if (C.launch(n.cs, n.s, tgt, game.shots) && tgt.id == 'me') { say('Missile launched at you by ' + n.name + ': B for flares', '#e5484d'); Snd.cue('incoming') } }
		}
		if (len(sub(n.s.p, s.p)) < 2000) gunPrep(n.cs, atOf(n.s.p, n.s.v));   /* (0.8.2: its gatlings' spool, its driver's charge) */
		/* (0.7.9) its turrets: each at the nearest enemy it can bear on (you too, if it's hostile to you), by themselves */
		if (bigN && !(n.role != 'marshal' && inZone(n.s.p))) { const o = (n.foes || []).filter(o => o !== f && !o.cs.dead && o.s).map(o => ({o, d: len(sub(o.s.p, n.s.p))})).sort((a, b) => a.d - b.d)[0]; if (o && npcWorked(n, o.o, null, true) && o.d < 3000) gunSounds(n.cs, atOf(n.s.p, n.s.v)) }   /* (the guns that cannot bear on its target take the nearest other enemy) */
		else if (C.hasTurrets(n.cs) && !(n.role != 'marshal' && inZone(n.s.p))) {
			const cands = (n.foes || []).filter(o => !o.cs.dead).map(o => ({p: o.s.p, v: o.s.v, a: o.s.acc, id: o.id, r: o.s.radius, d: len(sub(o.s.p, n.s.p))}));
			if (f == ME && tgt) cands.push({p: s.p, v: s.v, a: s.acc, id: 'me', r: s.radius, d: len(sub(s.p, n.s.p))});
			if (cands.length) { cands.sort((a, b) => a.d - b.d); if (C.fireTurrets(n.cs, n.s, game.t, cands, game.shots, g => g.kind != 'mining' && (!n.fight || !C.heatWise(n.cs) || C.heatWise(n.cs)(g))) && cands[0].d < 3000) gunSounds(n.cs, atOf(n.s.p, n.s.v)) }
		}
	}
	if (game.npcs.some(n => n.gone)) game.npcs = game.npcs.filter(n => !n.gone);
	if (!game.cruise.on) { asStep(dt); wreckStep(dt); turretsNear(); raidsStep() }   /* (0.6.6; 0.9.104: not from cruise, as ever) */
	/* your guns */
	for (const a of C.tick(pc, game.t, dt)) moduleAlert(a);
	/* (M6.1, "Heat") in a Core system's open space the gauge creeps up to a twentieth and the ship cools a little slower (core.js heat) */
	if (Core && Core.inCore(game.star) && !game.docked && !game.landed) pc.heat = Core.heat(pc.heat, dt, game.coreHeat || (game.coreHeat = {warm: 0})); else if (game.coreHeat) game.coreHeat.warm = 0;
	{ const cf = Cl.step(game.cloak, pc, game.P.ship.fit, dt); if (cf == 'failed') say('Cloaking field failed: overheated', '#e5484d'); else if (cf == 'lost') say('Cloaking field down: the device is gone', '#f2a33a') }   /* (0.5.9) */
	if (pc.hot && !game.wasHot) say('Weapons overheated: guns locked until they cool', '#f2a33a');
	game.wasHot = pc.hot;
	const tg = curTarget(), foe = tg && tg.kind == 'ship' && !tg.cs.dead ? {p: game.sub ? C.subPoint(tg.s, tg.ship ? tg.ship.length : 2 * tg.s.radius, game.sub) : tg.s.p, v: tg.s.v, id: tg.id} : null;   /* (0.8.2: at the sub-targeted module) */
	const hasMsl = pc.load.missiles > 0 || pc.load.guns.some(g => g.kind == 'torpedo' && g.ammo > 0);
	const wasLocked = game.locked; game.locked = hasMsl && !outOfIt() && (bigOn() ? helmMissileLock(pc) : C.updateLock(pc, s, foe, dt)); if (!hasMsl) pc.lock = {id: null, t: 0};
	if (game.locked && !wasLocked) Snd.cue('lock');
	/* the triggers (0.3.4): Fire (the left mouse button) the primary guns, Fire secondary (the right) the secondary; with
	   guns in only one group, either fires them; a gamepad's trigger fires every gun; (0.5.3) touch's FIRE the primary,
	   FIRE 2 the secondary */
	const shots0 = game.shots.length;   /* (what you fire from here on is aimed at your target: the damage box's misses) */
	const zoned = inZone(s.p), can = pilot.conscious && !game.thrown && !game.jump && !zoned && !outOfIt() && (!game.duel || duelLive());   /* (0.6.2: docked, the wing's world runs on without you) */
	if (bigOn()) helmFire(can, pc);   /* (a big ship's guns: its slots' groups that are on, at its active target, worked out: Part 6) */
	const allG = RG.lastInput == 'pad' && RG.down('fire'), t1 = RG.down('fire') || allG || game.touch.fire != null, t2 = RG.down('fire2') || allG || game.touch.fire2 != null;
	const oneGroup = new Set(pc.load.guns.filter(g => !C.WEAPONS[g.kind].homing).map(C.groupOf)).size < 2, heldG = g => oneGroup ? t1 || t2 : C.groupOf(g) == 1 ? t1 : t2, trigger = heldG;
	/* the mass drivers: held, they charge; let go, they fire (combat mode only; out of it, the charge is lost) */
	if (!can || game.mode == 'analysis') { for (const g of pc.load.guns) g.charge = 0 }
	else if (C.railStep(pc, s, game.t, foe, game.shots, trigger, dt)) Snd.cue('driver');
	if (zoned && (t1 || t2 || RG.pressed('missile')) && (!game.zoneSaid || game.t - game.zoneSaid > 4)) { game.zoneSaid = game.t; say('No-fire zone: the Interstellar Marshals\' anchorage. Your weapons are locked within ' + H.fmtDist(En.MARSHALS.zone) + ' of it.', '#f2a33a'); Snd.cue('refused') }
	if (can && (t1 || t2)) {
		if (!pc.load.guns.length) { if (!game.saidUnarmed) { game.saidUnarmed = true; say('The ' + ship.name + ' carries no weapons', '#f2a33a') } }
		else if (game.mode == 'analysis' && !pc.load.guns.some(g => g.kind == 'mining')) { if (!game.saidSafe2 || game.t - game.saidSafe2 > 4) { game.saidSafe2 = game.t; say('Analysis mode: weapons safe. No mining laser to fire (M for Combat mode)', '#9fb0cc') } }
		else { const tgA = game.mode == 'analysis' && tg && tg.kind == 'asteroid' ? {p: tg.pos, v: [0, 0, 0], r: tg.radius} : foe;   /* (0.7.9: a turreted mining laser on Manual turns to the targeted asteroid) */
			const k = C.fire(pc, s, game.t, tgA, game.shots, game.mode == 'analysis' ? g => g.kind == 'mining' : heldG); if (k) { gunSounds(pc, null); Cl.reveal(game.cloak, game.t) } }
	} else game.saidUnarmed = false;
	/* (0.7.9) turrets on Auto fire by themselves: at the nearest hostile ship each can bear on, in Combat mode; the
	   turreted mining lasers at the nearest asteroid, in Analysis mode */
	pc.turretMode = game.P.turretMode || 'manual';
	if (can && pc.turretMode == 'auto' && C.hasTurrets(pc) && !bigOn()) {
		const cands = game.mode == 'analysis' ? game.rocks.map(r => ({p: r.pos, v: [0, 0, 0], r: r.radius, d: len(sub(r.pos, s.p)) - r.radius})).filter(c => c.d < 900).sort((a, b) => a.d - b.d)
			: game.npcs.filter(n => !n.cs.dead && isHostile(n) && n.role != 'depot').map(n => ({p: n.s.p, v: n.s.v, a: n.s.acc, id: n.id, r: n.s.radius, d: len(sub(n.s.p, s.p))})).filter(c => c.d < 4500).sort((a, b) => a.d - b.d);
		const k = C.fireTurrets(pc, s, game.t, cands, game.shots, game.mode == 'analysis' ? g => g.kind == 'mining' : g => g.kind != 'mining');
		if (k && game.mode != 'analysis') { gunSounds(pc, null); Cl.reveal(game.cloak, game.t) }
	}
	if (foe && tg && tg.cs) aimed(shots0, tg.id, tg.name);
	gunPrep(pc, null);   /* (0.8.2: your gatlings' spool, your driver's charge) */
	if (outOfIt()) { /* (0.6.2) */ }
	else if (game.mode == 'analysis' && (RG.pressed('missile') || game.touch.msl)) { game.touch.msl = false; scanNow() }
	else if (can && (RG.pressed('missile') || game.touch.msl)) {
		game.touch.msl = false;
		const torp = pc.load.guns.some(g => g.kind == 'torpedo' && g.ammo > 0);
		if (!pc.load.missiles && !torp) { say('No missiles left: restock at a port', '#f2a33a'); Snd.cue('refused') }
		else if (!foe) { say('Target a ship first (T, or U for the nearest hostile)', '#f2a33a'); Snd.cue('refused') }
		else if (!game.locked) { say('No lock yet: hold ' + tg.name + ' in your sights for 2 s', '#f2a33a'); Snd.cue('refused') }
		else if (C.launch(pc, s, foe, game.shots)) { Cl.reveal(game.cloak, game.t); say('Missile away · ' + pc.load.missiles + ' left'); Snd.cue('missile'); if (!tg.duel && !En.hostile(P, tg)) provoke(tg) }
	}
	if (outOfIt()) { /* (0.6.2) */ }
	else if (game.mode == 'analysis' && (RG.pressed('flare') || game.touch.flare)) { game.touch.flare = false; pulse() }
	else if (RG.pressed('flare') || game.touch.flare) { game.touch.flare = false; if (pc.load.flares > 0) { const k = C.flare(pc, game.shots); say('Flare' + (k ? ': ' + k + (k == 1 ? ' missile' : ' missiles') + ' decoyed' : '') + ' · ' + pc.load.flares + ' left'); Snd.cue('flare') } else say('No flares left', '#f2a33a') }
	/* bolts against asteroids: mining lasers chip ore; anything else just stops */
	if (game.rocks.length) for (let i = game.shots.length - 1; i >= 0; i--) {
		const m = game.shots[i], rk = Mi.hitRock(game.rocks, m.p, m.ray ? add(m.p, mul(m.dir, m.range)) : add(m.p, mul(m.v, dt))); if (!rk) continue;
		if (m.ray) { const at = Math.max(0, dot(sub(rk.pos, m.p), m.dir) - rk.radius); game.beams.push({a: m.p, b: add(m.p, mul(m.dir, at)), kind: m.kind, t: game.t}); m.p = add(m.p, mul(m.dir, at)) }
		game.shots.splice(i, 1); game.booms.push({pos: m.p.slice(), t: game.t, r: 3, col: [0.7, 0.65, 0.55], life: 0.3});
		if (m.kind == 'mining') { const ch = Mi.chip(rk, m.owner == 'me' ? s.p : m.p, Math.random, game.P.mined = game.P.mined || {}); if (ch) { const c = Ca.make(ch.good, ch.p, ch.v, game.t); c.ore = ch.t; c.name = ch.good + ' ore'; game.cans.push(c); if (m.owner == 'me') say('Ore: ' + ch.t + ' t ' + ch.good + (rk.left <= 0 ? ' · the asteroid is spent' : ''), '#c9a46a') } }
	}
	/* everything in flight */
	if (cloaked()) for (const m of game.shots) if (m.target == 'me') m.target = null;   /* (0.5.9) hidden: missiles lose their lock */
	const ships = [...(outOfIt() ? [] : [{id: 'me', s, cs: pc}]), ...game.npcs.filter(n => !n.cs.dead).map(n => ({id: n.id, s: n.s, cs: n.cs, n}))];   /* (0.6.2: a docked host's ship is out of it) */
	const beams = [], gone = []; const hits = C.stepProjectiles(game.shots, ships, dt, beams, gone); for (const b of beams) { b.t = game.t; game.beams.push(b) }
	for (const m of gone) { if (m.owner == 'me' && m.aim != null && m.aim != 'me') dmgSay(true, m.aimName, m.kind, null, true); else if (m.aim == 'me' && m.owner != 'me') dmgSay(false, m.aimName, m.kind, null, true) }
	game.beams = game.beams.filter(b => game.t - b.t < (C.WEAPONS[b.kind].beam || 0.05));
	for (const h of hits) {
		const pr = h.proj, W = C.WEAPONS[pr.kind], big = pr.kind == 'missile' || pr.kind == 'torpedo';
		/* (0.8.2) the hit: a blue ripple on shields, orange sparks on a hull (as they stood before it) */
		{ const hc = h.ship.cs || (h.ship.n && h.ship.n.cs); Ar.impact(pr.p, game.t, !(hc && hc.shield > 0), big, game.booms) }
		if (duelGuest()) continue;   /* (0.5.2: the host's game decides the hits) */
		/* (0.6.1) a wing: shots from the network are only shown; an NPC's on a guest's ship goes to that guest; a
		   guest's on the host's NPCs is a claim, for the host's game; wing members don't hurt each other */
		if (pr.net && !game.duel) continue;   /* (a duel's host decides its guest's shots: duelNet) */
		if (game.air && h.ship.n && h.ship.n.member != null && pr.owner == 'me') { airShot(h.ship.n, pr); continue }   /* (a pilot of the other side) */
		if (h.ship.n && h.ship.n.member != null) { if (wingKeeper() && pr.owner != 'me' && !(game.npcs.find(k => k.id == pr.owner) || {}).member) { const e = {k: 'hit', dmg: Math.round(pr.dmg * 100) / 100, kind: pr.kind}; if (game.air) airHit(h.ship.n.member, e, null); else wingSendTo(h.ship.n.member, e) } continue }
		if (h.ship.n && h.ship.n.wingNpc) { if (wingGuest() && pr.owner == 'me') Snd.cue('hitmark', h.ship.n.cs && h.ship.n.cs.shield > 0 ? 'shield' : 'hull'); if (wingGuest() && pr.owner == 'me') game.wing.ev.push({e: 'hitN', i: h.ship.n.id, dmg: Math.round(pr.dmg * 100) / 100, kind: pr.kind}); continue }
		if (h.ship.id == 'me') { hitMe(pr); if (game.pcs !== pc) return; continue }
		const n = h.ship.n;
		const own = pr.owner == 'me' || (game.npcs.find(k => k.id == pr.owner) || {}).member != null, hull = n.asn && n.asn.ship && !own, was = n.cs.lastHit;   /* (0.9.28: an assault's capital ship: the computer's ships wear it only a little, and don't keep its shields down) */
		if (game.air && own && !airFoe(n)) continue;
		const done = C.damage(n.cs, hull ? pr.dmg * Ob.ORB.computer : n.rival && n.rival != ME && n.rival.id == pr.owner ? pr.dmg * CRU.rival : pr.dmg, pr.kind, game.t, null, pr.owner == 'me' && game.tgt == n ? game.sub : null); if (hull) n.cs.lastHit = was; if (game.air) airHurt(n, own ? done.hull : 0);   /* (0.8.2: a sub-target takes most of it) */
		if (pr.owner == 'me') dmgSay(true, n.name, pr.kind, done);
		if (pr.owner == 'me' && pr.kind != 'mining') Snd.cue('hitmark', done.hull > 0 ? 'hull' : 'shield');   /* (0.8.1: your hit, heard) */
		if (n.duel && pr.owner == 'me') duelHit(0, done.shield + done.hull);
		if (pr.owner == 'me' && !n.duel && !n.provoked && !En.hostile(P, n)) provoke(n);
		else if (pr.owner != 'me' && n.role != 'trader') { const src = game.npcs.find(o => o.id == pr.owner); if (src && n.foe != ME) { n.foe = src; n.next = game.t + 3 } }
		if (n.cs.dead) destroyed(n, pr.owner == 'me');
	}
	game.booms = game.booms.filter(b => game.t - b.t < b.life);
	const inc = game.shots.filter(m => m.target == 'me').length;
	if (inc > (game.incoming || 0)) Snd.cue('incoming');
	game.incoming = inc;
	En.tick(P, game.star.id, dt, false);
	if (game.t - (game.settledAt || 0) > 1) settle();
}
/* debug: a pirate wing a few kilometres ahead */
function debugPirates(k) {
	const gang = F.minors().find(m => m.type == 'criminal'), hulls = S.ships().filter(x => x.who.includes('pirate') && ['XS', 'S'].includes(x.size));
	place([...Array(k)].map((_, i) => ({role: 'pirate', faction: gang.id, ship: hulls[i % hulls.length], where: 'arrival', range: 2500 + i * 300, ai: 'attack', wing: 'p', provoked: false})));
	say(k + ' pirates ahead (debug)', '#e5484d');
}
if (DEBUG) window.RiftDebug = {get map() { return map }, enterStar: star => { enterSystem(star); const p = arrivalPoint(); s.p = p.p; s.q = p.q; s.v = [0, 0, 0]; s.w = [0, 0, 0]; populate(); return game.port }, get station() { return st }, liveryOf: n => liveryOf(n), get duel() { return game.duel }, duelBegin: () => duelBegin(), seesSites: () => seesSites(), navList: () => navList(), scanNow: () => scanNow(), shownFields: () => shownFields(), trafficEvent: (id, e) => trafficEvent(id, e), reboot: () => reboot(), sysDir: x => sysDir(x), navTarget: () => navTarget(), surfacePortAt: sp => surfacePortAt(sp), touchLayout: () => touchLayout(), toClient: (x, y) => { const a = view.toGame(0, 0), b = view.toGame(1000, 1000); return {x: (x - a.x) / (b.x - a.x) * 1000, y: (y - a.y) / (b.y - a.y) * 1000} }, get renderer() { return {software: R.software, antialias: R.antialias, renderer: R.renderer} }, meshIds: () => R.ids(), lose: how => lost(how || 'a test'), BUILD, game, pirates: debugPirates, get s() { return s }, get st() { return st }, lowPower: () => lowPower(), applySettings: w => applySettings(w), get quality() { return quality }, get ship() { return ship }, get fit() { return fit }, settle,
	/* jump straight to a star (no fuel or time), and dock at once where there's a port */
	go: star => { enterSystem(star); const p = arrivalPoint(); s.p = p.p; s.q = p.q; s.v = [0, 0, 0]; s.w = [0, 0, 0]; populate() }, dock: () => { if (st) docked() }, near: (b, k) => { s.p = add(b.pos, mul(norm(sub(s.p, b.pos)), b.radius * k)); s.v = [0, 0, 0]; game.tgt = b; game.cruise = {on: false, v: 0, charge: 0} },
	mapAct: a => mapAct(a), plot: (to, quiet) => plot(to, quiet), openMap: () => openMap(), closeMap: () => closeMap(),
	fovNow: () => fovNow(), toggleScope: () => toggleScope(), scopeZoomTo: m => scopeZoomTo(m), scopeWheel: (dy, m) => scopeWheel(dy, m), scopeClick: () => scopeClick(), scopeHud: () => scopeHud(), scopeAim: f => { game.scope.f = f.slice() },
	musicJeopardy: () => musicJeopardy(), musicMood: () => musicMood(),
	get drydock() { return dd }, drawn: () => game.dbgItems || [], pressJump: () => requestJump(), trafficEvent: (id, e) => trafficEvent(id, e), needsDry: h => needsDry(h), dockAt: () => dockAt(), apEngage: (m, q) => apEngage(m, q),
	refit: () => { ship = O.derive(baseShip, game.P.ship.fit); fit = M.fit(ship); arm() },
	get scene() { return scene }};
if (DEBUG) Object.assign(window.RiftDebug, {arriveBy: star => { game.jump = {leg: {kind: 'lane', star, d: 0}, charge: 0, tunnel: null, cost: 0}; arrive() }, orreryCourse: () => orreryCourse()});   /* (0.9.20: the orrery's course, arriving by a lane, no misjump) */
if (DEBUG) Object.defineProperty(window.RiftDebug, 'R', {get: () => R});   /* (0.9.64: the bench's meter) */
if (DEBUG) { Object.assign(window.RiftDebug, {persist: () => persist()}); Object.defineProperty(window.RiftDebug, 'GAL', {get: () => GAL}) }   /* (0.9.15: the galaxy's records, for the two games' test) */
if (DEBUG) Object.assign(window.RiftDebug, {useShip: (model, f) => { game.P.ship.model = model; game.P.ship.fit = f || null; baseShip = S.hull(model); if (!game.P.ship.fit || !O.valid(baseShip, game.P.ship.fit)) game.P.ship.fit = O.stock(baseShip); ship = O.derive(baseShip, game.P.ship.fit); fit = M.fit(ship); game.P.combat = C.refill(ship, {hull: 1}); arm(); R.upload('ship', Me.ship(ship.length, quality)) }, cycleTurrets: () => cycleTurrets(), instList: () => instList(), posOfInst: x => x.s ? x.s.p : posOf(x), hitMe: pr => hitMe(pr), refundLeft: () => refundLeft(), radialItems: () => radialMain().map(([id, n]) => id), radialDo: id => { const r = RADIAL.find(x => x[0] == id); if (r) r[2]() }, jumpRange: () => jumpRange()});   /* (0.7.9: the turrets' test) */
if (DEBUG) Object.assign(window.RiftDebug, {drawDue: (due, now) => drawDue(due, now), asView: () => asView(), asHud: () => asHud(), asShip: side => asShip(side), asStep: dt => asStep(dt), navList: () => navList()});   /* (0.9.28: the assault's test) */
if (DEBUG) Object.assign(window.RiftDebug, {stanceOf: n => stanceOf(n), paxOf: n => paxOf(n), utility: () => ship.utility});   /* (0.9.82: the target display's colours) */
if (DEBUG) Object.assign(window.RiftDebug, {toggleCruise: () => toggleCruise(), lockAt: (p, self) => lockAt(p || s.p, self || ME), place: l => place(l)});   /* (0.7.8: the mass lock's test) */   /* (0.5.5: the pilots' test saves now) */
if (DEBUG) Object.assign(window.RiftDebug, {get wing() { return game.wing }, wingJumped: leg => wingJumped(leg), requestDock: () => requestDock(), carrierOrder: st0 => carrierOrder(st0), carrierMoveStep: () => carrierMoveStep(), wingCarrierTell: n => wingCarrierTell(n), carrierHere: () => carrierHere(), wingMsg: (m, f) => wingMsg(m, f), wingCarrierTell: seat => wingCarrierTell(seat), wingCarrierAsk: (q, n) => wingCarrierAsk(q, n), carrierShift: () => carrierShift(), travelTime: d => travelTime(d), nowPlaying: (name, artist, age) => { game.nowPlay = name == null ? {n: Mu.state().n} : {n: Mu.state().n, name, artist, at: performance.now() / 1000, age}; return game.nowPlay }, arriveJump: star => { game.jump = {leg: {kind: 'jump', star, d: T.dist(at(game.star), at(star))}, charge: 0, tunnel: null, cost: 0}; arrive() }, carrierPad: n => carrierPad(n), carrierAtc: () => carrierAtc(), carrierStep: () => carrierStep(), pirates: k => debugPirates(k), get ME() { return ME }});   /* (0.6.1: the wing's test) */
if (DEBUG) Object.assign(window.RiftDebug, {siteFrame: () => siteFrame(), sitePad: n => sitePad(n), siteAsk: () => siteAsk(), siteStep: () => siteStep(), siteAtc: () => siteAtc(), siteLaunch: () => siteLaunch(), siteVel: p => siteVel(p), site: () => site()});   /* (the constructor's pads: plan-rifthelm-drydock-sectors.md Part 9) */
if (DEBUG) Object.defineProperties(window.RiftDebug, Object.getOwnPropertyDescriptors({get gsites() { return game.gsites }, gsAt: (g, c, pc) => gsAt(g, c, pc), gsParts: () => gsParts(), setTarget: x => setTarget(x), set gear(v) { game.gear = v }, get landed() { return game.landed }}));   /* (L4.2: the sites' test; getters kept as getters) */
if (DEBUG) Object.assign(window.RiftDebug, {destroyed: (n, byMe) => { n.cs.dead = true; destroyed(n, byMe) }, wingSendTo: (seat, m) => wingSendTo(seat, m), keeps: () => wingKeeps(), raidStart: (key, sp) => { game.raids = game.raids || {}; game.raids[key] = {port: sp.q.id, star: game.star.id, on: false}; raidStart(key, sp) }, surfacePortAt: sp => surfacePortAt(sp)});   /* (0.6.4: the roaming test's own kill; 0.6.5: the together test's) */
if (DEBUG) window.RiftDebug.ultra = {get parts() { return game.parts }, get partsShown() { return game.partsShown || 0 }, get lamps() { return game.lampsShown }, on: () => ultraOn(), measure: (fps, secs, floor) => ultraMeasure(fps, secs, floor), apply: () => { applySettings('graphics'); persist() }, get stats() { return R.stats }, get state() { return game.ultraSt }, float: () => R.floatFrames ? R.floatFrames() : false};   /* (Ultra worlds Part 7: for its tests) */
if (DEBUG) window.RiftDebug.step = (n, show) => { game.frozen = true; for (let i = 0; i < n; i++) { update(1 / 60); RG.frame() } if (show !== false) draw(); return game.t };
if (DEBUG) Object.defineProperty(window.RiftDebug, 'cru', {configurable: true, get: () => ({K: cruOf(), CRU, seen: cruSeen, list: cruList, X: cruX, begun: contestBegun, go: breakerGo, begin: breakerStart, dropped: cruDropped, end: cruEnd, crime: breakerCrime, depart: cruDepart, low: cruLow, mark: cruMark, wakeMark, wakeNav, wakeFollow, wakeLeft, highLeft, highMark, meet: wakeMeet, npcJump, wakesOf, cruiseTo, nextNav, radial: () => radialMain().map(x => x[0]), spawn: (o, ship0) => { const K = cruOf(), c = Kz.spawn(K.C, K.world, o); if (ship0) c.ship = S.ships().find(h => h.id == ship0); cruDress(c); return c }})});
function provoke(n) {
	if (game.air || n.drone || n.school) return;   /* (whose side everyone is on is settled; a target drone has none; the school's patrol has seen worse aim) */
	En.provoke(n, game.npcs); if (n.crew) rivalsWar(n.crew, null); if (n.asn && game.as) game.as.angry[n.asn.side] = true;
	say('You fired on ' + n.name + (n.role == 'trader' ? ': a crime. The patrol will come.' : '. They are returning fire.'), '#f2a33a');
}
/* a hit on you: shields, then the hull and its modules */
/* the sound of the guns that just fired */
/* (0.8.0) where a sound is, for the sound: from the camera, and how fast it moves against you (v: its velocity) */
const atOf = (p, v) => game.camP && s ? {rel: sub(p, game.camP), vel: v ? sub(v, s.v) : mul(s.v, -1)} : null;
/* (0.8.2) the sounds of the guns a ship fired this moment, each kind its own (a laser's pitched by the ship's heat);
   and, kept up every frame (gunPrep), a gatling's spool and wind-down and a mass driver's charge */
const KINDCUE = {pulse: 'pulse', needle: 'pulse', burst: 'burst', heavy: 'heavy', lance: 'heavy', gatling: 'gatling', gatlingM: 'gatling', gatlingL: 'gatling', driver: 'driver', mining: 'mining'};
function gunSounds(cs, at) { const done = new Set(); for (const g of cs.load.guns) { const k = KINDCUE[g.kind]; if (!k || done.has(k) || g.shotAt !== game.t) continue; done.add(k); Snd.cue(k, k == 'pulse' || k == 'burst' || k == 'heavy' ? cs.heat : null, at) } }
function gunPrep(cs, at) {
	for (const g of cs.load.guns) {
		if (C.isGatling(g.kind)) {
			if (g.askAt === game.t && !g.spoolSaid && game.t - g.spoolFrom < 0.05) { g.spoolSaid = true; g.spinning = true; Snd.cue('spool', null, at) }
			else if (g.spinning && g.askAt != null && game.t - g.askAt > C.GATLING.keep) { g.spinning = false; Snd.cue('spooldown', null, at) }
		} else if (C.WEAPONS[g.kind] && C.WEAPONS[g.kind].charge) {
			if (g.charge > 0 && !g.chargeSaid) { g.chargeSaid = true; Snd.cue('railCharge', C.WEAPONS[g.kind].charge, at) }
			if (!(g.charge > 0)) g.chargeSaid = false;
		}
	}
}
const gunCue = cs => cs.load.guns.some(g => g.kind == 'heavy' || g.kind == 'lance' || g.kind == 'gatlingL') ? 'heavy' : cs.load.guns.some(g => /^gatling/.test(g.kind)) ? 'gatling' : 'pulse';
/* the mass drivers' charge, 0-1 (and over 1 held past full), for the HUD */
const railCharge = cs => { const g = cs.load.guns.find(x => C.WEAPONS[x.kind].charge && x.charge > 0); return g ? g.charge / C.WEAPONS[g.kind].charge : 0 };
/* (0.5.6) the damage the pilot takes, by their difficulty (career.js); duels are always even */
const takenK = () => game.duel ? 1 : Cr.takenK(game.P);
/* (the damage box: damagelog.js; docs/plan-rifthelm-big-ships.md, Part 2) what you hit, what hit you, and what missed. A shot
   knows whom it was fired at (aimed, below) so that one that ends without hitting can be called a miss on that ship. */
const DLOG = Dl.create();
const dmgSay = (out, who, kind, d, miss) => { if (kind != 'mining' || !miss) Dl.add(DLOG, {t: game.t, out, who, kind, shield: d ? d.shield : 0, hull: d ? d.hull : 0, miss: !!miss}) };
const aimed = (n0, id, name) => { for (let i = n0; i < game.shots.length; i++) if (game.shots[i].aim == null) { game.shots[i].aim = id; game.shots[i].aimName = name } };
const byName = pr => { const o = game.npcs.find(k => k.id == pr.owner); return o ? o.name : tr('Another pilot') };
function dmgLines() {
	if (!game.settings.hud.damage || game.docked) return null;
	const L = Dl.lines(DLOG, game.t, !!game.settings.a11y.motion); if (!L.length) return null;
	return L.map(l => Object.assign(l, {with: l.kind == 'ram' ? tr('Collision') : tr((C.WEAPONS[l.kind] || {}).name || ''), missed: tr('miss')}));
}
function hitMe(pr) {
	if (game.pro && !proHits(pr)) return;
	const out = C.damage(game.pcs, pr.dmg * takenK(), pr.kind, game.t); dmgSay(false, byName(pr), pr.kind, out);
	game.hitAt = game.t; Cl.reveal(game.cloak, game.t);
	{ const dir = pr.dir || pr.v; Snd.cue(out.hull > 0 ? 'hullHit' : 'shieldHit', null, dir && game.camP ? {rel: sub(sub(s.p, mul(norm(dir), 30)), game.camP)} : null) }   /* (0.8.0: from the side the shot came from) */
	for (const a of out.alerts) moduleAlert(a);
	if (game.duel) { const src = game.npcs.find(o => o.id == pr.owner); if (src && src.duel) duelHit(1, out.shield + out.hull); if (game.pcs.dead) duelDown(0); return }
	if (game.pcs.dead) { const src = game.npcs.find(o => o.id == pr.owner); lost('destroyed by ' + (src ? src.name : 'gunfire')) }
}
function destroyed(n, byMe) {
	if (game.air && n.asn) return airFell(n, byMe);
	if (n.drone) return proDroneDown(n);
	if (n.asn) asFell(n, byMe);   /* (0.9.28) */
	if (!(n.asn && n.asn.ship)) game.booms.push({pos: n.s.p.slice(), t: game.t, r: n.s.radius * 4, col: [1, 0.72, 0.4], life: 1.8});
	if (n.duel) { Snd.cue('boom', 1); if (game.tgt == n) game.tgt = null; duelDown(1); return }
	if (n.raid && game.raids && game.raids[n.raid] && (byMe || n.byWing)) game.raids[n.raid].helped++;   /* (0.6.6: a raider downed by you or your wing) */
	if (n.warden) wardenFell(n);   /* (L4.2b) */
	shipFalls(n, byMe);   /* (L4.6) */
	for (const g of n.cargo || []) game.cans.push(Ca.make(g, n.s.p, n.s.v, game.t));
	Snd.cue('boom', Math.max(0.15, Math.min(1, 3000 / (len(sub(n.s.p, s.p)) + 1))), atOf(n.s.p, n.s.v));
	if (byMe) {
		const was = !!En.marshalsWant(game.P, game.day);
		const res = En.killed(game.P, n, {star: game.star, day: game.day, own: game.own, skip: wingGuest() && !wingKeeps() ? game.wing.taken : null});   /* (0.6.3: a guest's copies of shared missions, counted by the host's game; 0.6.4: away, by yours) */
		if (!was && En.marshalsWant(game.P, game.day) && !game.star.rift && game.marshalsAt == null && !game.npcs.some(x => x.role == 'marshal' && !x.cs.dead)) {
			game.marshalsAt = game.t + 30 + Math.random() * 30;
			say('The Interstellar Marshals have your name now. They are on their way.', '#e5484d');
		}
		say(n.name + ' destroyed', '#7fd1a8');
		for (const m of res.msg) say(m, /Crime/.test(m) ? '#e5484d' : '#7fd1a8');
		settle();
	} else say(n.name + ' destroyed', '#9fb0cc');
	if (game.tgt == n) game.tgt = null;
}
/* canisters: drifting, scooped through the open hatch, spilt through a jammed one */
function cargo(dt, cruising) {
	Ca.step(game.cans, game.t, dt, p => Sc.gravityAt(scene, p), restOnGround);
	if (!hasHatch()) return;
	const B = R.basis(s.q), down = mul(B.u, -1), back = mul(B.f, -1);
	if (!M.works(fit, 'hatch')) {
		const out = Ca.spill(game.P, s, back, game.t, dt, game.spill);
		if (out.length) { if (!cruising) game.cans.push(...out); if (!game.saidSpill || game.t - game.saidSpill > 30) { game.saidSpill = game.t; say('Cargo spilling through the jammed hatch: ' + out[0].good, '#f2a33a') } }
		return;
	}
	const handed = game.cans.filter(c => c.handed);   /* (what a collector drone has brought to the hatch comes aboard, hatch open or not) */
	if ((!game.hatch && !handed.length) || cruising) return;
	if (game.hatch && ship.tractor && M.works(fit, 'weapons')) Mi.tractor(game.cans, s, Ca.hatchAt(s, down, back), ship.tractor + (ship.tractorT || 0) * 0.5, dt, ship.tractorT ? Mi.MINE.tractor * 2 : 0);
	const loose = game.cans.filter(c => c.wreck), held = game.cans.filter(c => c.crash), mineOut = game.cans.filter(c => c.own);
	const scoopL = game.hatch ? game.cans : handed, scoopS = game.hatch ? s : Object.assign({}, s, {v: s.v});
	const r = Ca.scoop(scoopL, scoopS, down, back, game.P, ship.cargo, {refine: (g, t) => { const o = Fu.fuelOre(g, t, game.P.refineFuel); return Mi.refine(game.P, o.good, o.t, ship.refinery, ship.cargo) }});   /* (0.9.1: in fuel mode, Water and Coal make Fuel) */
	if (scoopL !== game.cans) game.cans = game.cans.filter(c => !c.handed || scoopL.includes(c));
	for (const c of handed) { c.handed = false; if (game.cans.includes(c)) Dr.refused(c, game.t) }
	if (r.got.length) for (const c of loose) if (!game.cans.includes(c)) { const m = game.P.mined = game.P.mined || {}, yard = String(c.wreck).startsWith('gw:'), k = yard ? Ca.yardKey(c.wreck, game.pilotId, game.day) : Ob.wreckKey(c.wreck); if (yard) Ca.yardPrune(m, game.day); m[k] = (m[k] || 0) + 1 }   /* (0.9.28: taken from a wreck) */
	if (r.got.length) for (const c of held) if (!game.cans.includes(c)) Wk.tookHold(game.P, game.star.id, c.crash.x, c.crash.i);   /* (L4.6: from a fresh wreck's hold) */
	if (r.got.length) for (const c of mineOut) if (!game.cans.includes(c)) ownTook(c);   /* (L4.6b: from the pilot's own wreck) */
	if (r.got.length) lawTaken(loose.concat(held).filter(c => !game.cans.includes(c)));
	for (const o of r.ore) { const fo = Fu.fuelOre(o.good, o.t, game.P.refineFuel); say('Refinery: ' + o.t + ' t ' + o.good + ' ore' + (fo.good != o.good ? ' into Fuel' : '') + ' · bin ' + ((game.P.refinery || {})[fo.good] || 0).toFixed(2) + ' t', '#c9a46a'); Snd.cue('scoop'); for (const g of o.made) say('Refined: 1 t ' + g + ' to the hold', '#7fd1a8') }
	if ((r.noRefinery || r.binsFull) && (!game.saidOre || game.t - game.saidOre > 4)) { game.saidOre = game.t; say(r.noRefinery ? 'No refinery: ore can\'t be taken aboard' : 'Refinery bins full: empty one at a port (Status)', '#f2a33a') }
	for (const g of r.got) { say('Scooped 1 t ' + g + ' · hold ' + Tr.held(game.P) + '/' + ship.cargo + ' t', '#7fd1a8'); Snd.cue('scoop') }
	if ((r.full || r.fast) && (!game.saidScoop || game.t - game.saidScoop > 3)) { game.saidScoop = game.t; say(r.full ? 'Hold full: nothing more fits' : 'Too fast to scoop: under 20 m/s relative to the canister', '#f2a33a') }
}
/* ---------------- an assault over a world (0.9.28; Flashpoint's plan, Part 5, items 3, 6, 7 and 8) ----------------
   A system under assault (assaults.js: this season's offensives) has a place to fight over the world: its two capital
   ships, escorts and fighters (encounters.js assaultFleet), and the ground battle below run beside them (orbit.js). game.as,
   the one here: {a (the assault), b (its world), S (where: orbit.js spot), h (the two hulls), c (the orbit's control), G (the
   ground battle), t, on (its ships are out), down (what's put out on each ship), sink, tgt (its navigation target)}. It
   is your own galaxy's, so in a wing it is the host's: the others see its ships as any of the host's, and its pulses, panel
   and the ship's end from what the host sends (game.asNet). The galaxy's record keeps it from the moment you come to
   it: what the fight does to the orbit (assaults.js push) as it happens, the hulls at each save and on leaving. */
const asStored = () => game.galaxy && game.galaxy.world ? (game.galaxy.world.assaults = game.galaxy.world.assaults || []) : [];
const asColonies = () => [...(game.P.colonies || []), ...(game.P.others || [])];
const asName = side => shortName(Ob.powerOf(game.as.a, side));
const asNews = (text, col, cue) => { say(text, col || '#f2d36a'); if (cue) Snd.cue(cue) };
/* into a system: the assault under way there, and the wrecks this season's left */
function asHere() {
	game.as = null; game.wrecks = []; game.asNet = null;
	if (!game.P || !game.galaxy || apart() || wingGuest() || game.star.rift || game.star.heart) return;
	const day = game.day, ev = game.P.warEvents = game.P.warEvents || [], kept = asStored(), cols = asColonies(), world = n => scene.bodies.find(b => b.kind == 'planet' && b.name == n);
	As.settle(kept, ev, day);
	const at = (id, b) => Ob.spot({id}, b, scene.bodies[0], st ? [{p: st.c, r: st.def.radius}] : [], En.ASSAULT.sep);
	for (const w of As.wrecks(game.star.id, day, ev, kept, cols)) { const b = world(w.world); if (b) asWreck(w, at(w.assault, b)) }
	const a = As.at(game.star.id, null, day, ev, kept, cols), b = a && world(a.world); if (!b) return;
	const S0 = at(a.id, b);
	/* (0.9.79) a battle fought on its ground in Flashpoint today, seen from its start: the hulls it began with */
	const tale = As.story ? As.story(a, day) : null, h = tale ? tale.h0.slice() : a.state.h.slice();
	game.as = {a, b, S: S0, h, c: a.state.orbit, G: Ob.ground(a.id + ':' + game.visits, a.state.orbit, tale, a.state.h), tale: !!tale, t: 0, on: false, next: 0, down: {att: {}, def: {}}, shown: {}, told: h.map(v => [0.1, 0.25, 0.5, 0.75].find(x => v <= x) || 1), angry: {}, sink: null, over: false, dirty: false,
		tgt: {kind: 'assault', name: 'Assault on ' + X.nameOf(game.P, game.star.id, a.world), pos: S0.c, radius: Ob.ORB.radius}};
}
function asWreck(w, S0) {
	const pose = Ob.wreckPose(S0, w.side, w.assault), hull = S.ships().find(x => x.id == w.cls);
	game.wrecks.push({kind: 'wreck', id: w.assault, name: 'Wreck · ' + shortName(w.power), pos: pose.pos, radius: hull.length / 2, length: hull.length, rot: R.basis(Sc.lookRotation(pose.f, pose.up)), at: -1e9, made: 0});
}
/* (docs/plan-rifthelm-materials.md, Part 2, item 5) into a system the fighting has left within the last 14 game days: its
   ship graveyards (canisters.js graveyards), each a field of the two sides' wrecks over one of its worlds, set out where
   an assault's ships would fly. They are wrecks as a sunk capital ship's is: targets, drawn, and salvaged by coming close
   with the hatch open; what each still holds falls as the days pass and as pilots take it. In the Rift too. A wing's
   guests see and salvage them in their own games (canisters are each game's own).
   (the Ultra worlds plan, Part 9, item 2) and a Wasteland system's standing graveyards, set out the same way: wrecks of both
   makes, a Riftborn one drawn as the broken hull it is, and what this pilot took from them back within 30 days. */
function gyHere() {
	game.gy = [];
	if (!game.P || apart() || game.star.heart || !Ca.graveyards) return;
	const list = Ca.graveyards(game.star, game.day, game.P.warEvents || []); if (!list.length) return;
	const hulls = S.ships().filter(x => x.length >= 20 && x.length <= 800).sort((a, b) => a.length - b.length), small = hulls.filter(x => x.length <= 200), large = hulls.filter(x => x.length >= 135), taken = [...(st ? [{p: st.c, r: st.def.radius}] : []), ...(game.as ? [{p: game.as.S.c, r: Ob.ORB.radius}] : [])];
	for (const f of list) {
		const b = scene.bodies.find(x => x.kind == 'planet' && x.name == f.world); if (!b) continue;
		const S0 = Ob.spot({id: f.id}, b, scene.bodies[0], taken, 0); taken.push({p: S0.c, r: Ca.GRAVE.spread[1]});
		for (const w of f.wrecks) {
			const of = w.big ? large : small, hull = of[Math.min(of.length - 1, Math.floor(w.pick * of.length))], a = 0.5 + 1.2 * w.turn[0], h = w.turn[1] * 6.283;
			const pos = add(S0.c, Ob.dirAt(S0, [Math.cos(w.ang) * w.rad, w.high, Math.sin(w.ang) * w.rad])), fw = norm(Ob.dirAt(S0, [Math.cos(h), w.turn[2] - 0.5, Math.sin(h)])), up = norm(Ob.dirAt(S0, [Math.sin(a) * Math.sin(h), Math.cos(a), -Math.sin(a) * Math.cos(h)]));
			game.wrecks.push({kind: 'wreck', gy: f, w, id: w.id, name: 'Graveyard wreck · ' + shortName(w.power), pos, radius: hull.length / 2, length: hull.length, rift: w.power == 'riftborn', rot: R.basis(Sc.lookRotation(fw, up)), at: -1e9, made: 0});
		}
		game.gy.push(f);
	}
	if (!game.gy.length) return;
	const over = l => [...new Set(l.map(f => X.nameOf(game.P, game.star.id, f.world)))].join(' and '), many = l => 'Ship graveyard' + (l.length > 1 ? 's' : '') + ' over ' + over(l), wars = game.gy.filter(f => !f.standing), old = game.gy.filter(f => f.standing);
	if (old.length) say(many(old) + ': wrecks of the living and of the Riftborn, from a battle nobody remembers. What is salvaged comes back within ' + Ca.YARD.back + ' days', '#c9a46a');
	if (!wars.length) return;
	const ago = Math.floor(wars[0].age), left = Math.max(1, Math.ceil(Math.max(...wars.map(f => f.left))));
	say(many(wars) + ': the fighting here ended ' + (ago < 1 ? 'today' : ago == 1 ? 'a day ago' : ago + ' days ago') + '. Their wrecks will be picked clean in ' + left + (left == 1 ? ' day' : ' days'), '#c9a46a');
}
/* what a wreck still holds, how much it held, and the good in its next canister: a graveyard's (canisters.js), else a sunk capital ship's (orbit.js) */
const wreckHolds = w => w.bare ? 0 /* (the prologue's: stripped long ago) */ : w.gy && w.gy.standing ? Ca.yardLeft(w.w, game.P.mined, game.pilotId, game.day) : w.gy ? Ca.graveLeft(w.w, game.day - w.gy.ended, (game.P.mined || {})[Ob.wreckKey(w.id)]) : Ob.wreckLeft(w.id, game.P.mined);
const asTargets = () => [...(game.as ? [game.as.tgt] : []), ...(game.air && game.air.mark ? [game.air.mark] : []), ...netFights('assault'), ...(game.wrecks || [])];
function asSay() {
	const V = game.as; if (!V || !wingKeeps()) return;
	asNews('Assault on ' + X.nameOf(game.P, game.star.id, V.a.world) + ' (' + keyOf('navTarget') + ' to target it)'); say(asName('att') + ' attacks ' + asName('def'), '#f2d36a');
}
/* what it has come to, into the galaxy's record */
function asRecord() {
	const V = game.as; if (!V || !V.dirty || !game.P || wingGuest() || game.air) return;
	/* (0.9.79) less what a battle's story has still to take: the record already has it */
	const owe = Ob.owed ? Ob.owed(V.G) : [0, 0];
	V.dirty = false; As.inOrbit(asStored(), game.P.warEvents, V.a, {day: game.day, h: V.h.map((v, i) => Math.max(0, v - owe[i])), x: ['att', 'def'].map(q => !!V.shown[q])});   /* (0.9.70: and whose shields are stripped, for Flashpoint's cannon) */
}
function asLeave() { asRecord(); game.as = null }
const asShip = side => game.npcs.find(n => n.asn && n.asn.ship && n.asn.side == side && !n.cs.dead) || null;
/* the orbit moved towards a side */
function asPush(side, by) {
	const V = game.as, was = V.c, c = As.push(asStored(), game.P.warEvents, V.a, {side: Ob.powerOf(V.a, side), by, day: game.day, who: game.pilotId}); if (c == null) return;
	V.c = c; const lost = x => ['att', 'def'].find(q => !As.effects(Ob.seen(q, x)).strikes) || null, l = lost(c);
	if (l != lost(was)) asNews(l ? asName(l) + ' has lost the orbit: no more strikes from it' : 'The orbit is contested again: both sides can call strikes', '#f2d36a');
}
function asStep(dt) {
	if (game.air) return airFight(dt);
	const V = game.as; if (!V || !wingKeeps() || wingGuest() || game.duel) return;
	const d = Math.min(len(sub(s.p, V.S.c)), ...game.npcs.filter(n => n.member != null && !n.cs.dead && !n.docked).map(n => len(sub(n.s.p, V.S.c))));
	if (!V.on) { if (d < Ob.ORB.near && !V.over) asBegin(); else if (!V.sink) return }
	else if (d > Ob.ORB.far) { asRecord(); for (const n of game.npcs) if (n.asn) { n.gone = true; if (game.tgt == n) game.tgt = null } V.on = false; if (V.over) game.as = null; return }
	V.t += dt;
	const low = lowPower();
	/* the two ships: their hulls (hit by pilots), shields and crews */
	for (const [i, side] of ['att', 'def'].entries()) {
		const n = asShip(side); if (!n) continue;
		const h = n.cs.hull / n.cs.hullMax; if (Math.abs(h - V.h[i]) > 1e-9) { V.h[i] = h; V.dirty = true }
		for (const e of Ob.crew(n.cs, V.down[side], V.t)) {
			if (e.out) { asNews(n.name + ': ' + (e.id == 'shields' ? 'shield generator' : 'turrets') + ' out', '#f2d36a', 'boom'); asPush(Ob.other(side), Ob.ORB.worth[e.id]) }
			else asNews(n.name + ': its crew has the ' + (e.id == 'shields' ? 'shield generator' : 'turrets') + ' working again', '#9fb0cc');
		}
		const x = Ob.stripped(n.cs); if (x && !V.shown[side]) asNews(n.name + ': shields down, open to the cannon', '#f2d36a'); if (!!V.shown[side] != x) V.dirty = true; V.shown[side] = x;
	}
	/* the ground below */
	for (const e of Ob.groundStep(V.G, dt, V.c, V.over)) {
		if (e.e == 'taken') asNews('Ground: ' + asName(e.side) + ' has taken the cannon', '#9fb0cc');
		else if (e.e == 'told') asNews('Ground: the mercenaries\' battle is over; the fight for the cannon goes on', '#9fb0cc');
		else if (e.e == 'hit') {
			const foe = Ob.other(e.side), n = asShip(foe), i = foe == 'att' ? 0 : 1; if (!n) continue;
			n.cs.hull = Math.max(0, n.cs.hull - (typeof e.take == 'number' ? e.take : As.hitShare(Ob.stripped(n.cs))) * n.cs.hullMax); V.h[i] = n.cs.hull / n.cs.hullMax; V.dirty = true;   /* (0.9.79: a battle's story's pulse takes its share) */
			game.booms.push({pos: add(n.s.p, mul(V.S.up, -n.ship.length * 0.06)), t: game.t, r: n.ship.length * 0.12, col: [0.6, 0.85, 1], life: 1.1}); Snd.cue('boom', 0.5, atOf(n.s.p, n.s.v));
			if (n.cs.hull < 0.5) { n.cs.dead = true; destroyed(n, false) }
		}
	}
	/* (0.9.32) orbital cover: the time the orbit is held past the mark for the mission's side */
	if (V.on && !V.over) for (const m of En.cover(game.P, V.a, V.c, dt)) { asNews('Orbital cover held over ' + X.nameOf(game.P, game.star.id, V.a.world) + ' for the ' + shortName(m.issuer), '#7fd1a8', 'clearance'); settle() }
	if (!V.over) ['att', 'def'].forEach((side, i) => { const m = [0.1, 0.25, 0.5, 0.75].find(x => V.h[i] <= x); if (m && m < V.told[i]) { V.told[i] = m; asNews(asName(side) + ' capital ship at ' + Math.ceil(V.h[i] * 100) + '% of its hull', m <= 0.25 ? '#f2a33a' : '#9fb0cc') } });
	asFlak(V, dt); asWaves(V);
	/* the ship going down */
	asSink(V, dt);
}
/* its point defence on the pulses climbing to it */
function asFlak(V, dt) {
	if (!V.over) for (const q of V.G.pulses) { const age = V.G.t - q.t0; if (q.landed || age < Ob.GND.climb - 2) continue; const n = asShip(Ob.other(q.side)); if (!n || Math.random() > dt * 14) continue;
		const a = add(n.s.p, mul(V.S.up, -n.ship.length * 0.07)), w = norm(add(norm(sub(asPulse(V.S.site, n.s.p, age), a)), [0, 0, 0].map(() => (Math.random() - 0.5) * 0.03))); game.beams.push({a, b: add(a, mul(w, 2600)), kind: 'burst', t: game.t}) }
}
/* more ships, while both capital ships stand */
function asWaves(V) {
	const low = lowPower();
	if (V.on && !V.over && V.t >= V.next) {
		const K = En.ASSAULT; V.next = V.t + K.every[0] + Math.random() * (K.every[1] - K.every[0]);
		const alive = {att: 0, def: 0}; for (const n of game.npcs) if (n.asn && !n.asn.ship && !n.cs.dead) alive[n.asn.side]++;
		const w = En.assaultWave(V.a, Math.random, alive, low);
		if (w.ships.length) { place(w.ships); for (const n of w.ships) game.booms.push({pos: n.s.p.slice(), t: game.t, r: n.s.radius * 3, col: [0.6, 0.75, 1], life: 1.2}); say('Reinforcements: ' + w.ships.length + ' ' + asName(w.side) + ' ship' + (w.ships.length > 1 ? 's' : '') + ' out of hyperspace', '#9fb0cc') }
	}
}
function asSink(V, dt) {
	const k = V.sink; if (k) { k.age += dt; while (k.booms < 6 && k.age > k.booms * 0.45) { k.booms++; Snd.cue('boom', 0.6, atOf(k.pos, [0, 0, 0])) }
		if (!k.wreck && k.age >= Ob.ORB.sink + 0.15) { k.wreck = true; Snd.cue('boom', 1, atOf(k.pos, [0, 0, 0])); asWreck({assault: V.a.id, power: Ob.powerOf(V.a, k.side), cls: V.a.ships[k.side].cls, side: k.side}, V.S) }
		if (k.age > Ob.ORB.sink + Ob.ORB.blast) V.sink = null }
}
/* you come to it: its ships out. The arrival's war wings, far off, are left to themselves */
function asBegin() {
	const V = game.as; V.on = true; V.next = V.t + En.ASSAULT.first; V.dirty = true;
	for (const n of game.npcs) if (n.fight && n.fight != 'assault' && len(sub(n.s.p, s.p)) > 2e5) n.gone = true;
	if (game.fight && len(sub(game.fight.centre, s.p)) > 2e5) game.fight = null;
	place(En.assaultFleet(V.a, Math.random, lowPower()));
	V.down = {att: {}, def: {}}; V.shown = {};
	if (V.tale && V.G.rec) asNews('Ground: the battle the mercenaries fought today, below as it was fought', '#9fb0cc');   /* (0.9.79) */
}
/* one of its ships destroyed */
function asFell(n, byMe) {
	const V = game.as; if (!V || n.asn.id != V.a.id || V.over) return;
	if (!n.asn.ship) { asPush(Ob.other(n.asn.side), Ob.worth(n.ship.size)); return }
	/* a capital ship: the assault is over, won by the other side; its escorts scatter */
	const side = n.asn.side, foe = Ob.other(side); V.h[side == 'att' ? 0 : 1] = 0; V.over = true; V.G.pulses = V.G.pulses.filter(q => q.landed); n.cargo = [];
	V.sink = {side, age: 0, booms: 0, pos: n.s.p.slice(), length: n.ship.length, B: R.basis(n.s.q), liv: liveryOf(n)};
	for (const o of game.npcs) if (o.asn && o.asn.side == side && o != n && !o.cs.dead) { o.ai.base = o.ai.mode = 'flee'; o.ai.fleeAt = 2; o.home = add(o.s.p, mul(norm(sub(o.s.p, V.S.c)), 1e6)) }
	V.dirty = true; asRecord(); V.tgt.name = 'Orbit of ' + X.nameOf(game.P, game.star.id, V.a.world);
	if (!wingGuest() && En.coverWon(game.P, V.a, Ob.powerOf(V.a, foe)).length) settle();   /* (0.9.32: the winner's orbital cover is held) */
	asNews(asName(foe) + ' has won the assault on ' + X.nameOf(game.P, game.star.id, V.a.world), '#7fd1a8'); say('The wreck stays in orbit for the season', '#9fb0cc');
	/* (0.9.62) a battle won for your commission, you in it and in its colours: a tenth of a war mission's worth more with it */
	const won = Ob.powerOf(V.a, foe); if (V.on && !wingGuest() && game.P.commission == won && window.RiftReputation.paintBonus) { const Rp = window.RiftReputation, pb = Rp.paintBonus(game.P, Rp.ACTIONS.warMission.rep); if (pb) say('+' + pb.rep + ' with the ' + shortName(pb.power) + ' for flying its colours', '#7fd1a8') }
	persist();
}
/* where a pulse is, `age` s after it was fired: up from the ground to the ship */
const asPulse = (from, to, age) => { const k = Math.max(0, Math.min(1, age / Ob.GND.climb)); return add(from, mul(sub(to, from), k)) };
/* the assault as it's seen: yours, or (a wing's guest) the host's */
function asView() {
	const V = game.as;
	if (V && (V.on || V.sink)) { const at = side => { const n = asShip(side); return n ? n.s.p : V.S[side] };
		return {w: X.nameOf(game.P, game.star.id, V.a.world), p: [V.a.attacker, V.a.defender], h: V.h, x: ['att', 'def'].map(q => !!V.shown[q]), c: V.c, held: V.over ? null : V.G.held, site: V.S.site, att: at('att'), def: at('def'), q: V.G.pulses.map(q => [q.side, V.G.t - q.t0]), k: V.sink ? {side: V.sink.side, age: V.sink.age, length: V.sink.length, f: V.sink.B.f, up: V.sink.B.u} : null} }
	const N = game.asNet; if (!N || !wingGuest() || N.star != game.star.id || game.t - N.at > 2 || len(sub(s.p, mul(add(N.V.att, N.V.def), 0.5))) > Ob.ORB.far) return null;
	const d = game.t - N.at; return Object.assign({}, N.V, {q: N.V.q.map(([x, t]) => [x, t + d]).filter(x => x[1] < Ob.GND.climb + 1), k: N.V.k ? Object.assign({}, N.V.k, {age: N.V.k.age + d}) : null});
}
/* its pulses, the ship going down, and the wrecks. Pulses and explosions are lamps: drawn over the world, hidden by what's
   in front of them, and in low-power mode too (fewer of them) */
function asDraw(items, sun, cam) {
	const low = lowPower(), dim = reduceFlash(), lamp = (pos, radius, col, alpha, min) => LAMPS.list.push({pos, radius, col, alpha, min});
	for (const w of game.wrecks || []) {
		if (len(sub(w.pos, cam.p)) > 4e5) continue;
		const id = (w.rift ? 'wreck:rift:' : 'wreck:') + w.length; if (!game.npcMeshes.has(id)) { game.npcMeshes.add(id); R.upload(id, Me.wreck(w.length, quality, 7, w.rift)) }
		items.push({id, pos: w.pos, rot: mat3(w.rot.r, w.rot.u, w.rot.f), light: norm(sub(sun.pos, w.pos)), amb: 0.22});
	}
	const V = asView(); if (!V) return;
	if (game.air) airMark(V, lamp);
	for (const [side, age] of V.q) {
		const to = V[Ob.other(side)], n = low ? 14 : 44, gone = Math.max(0, age - Ob.GND.climb), liv = liveryOf({faction: V.p[side == 'att' ? 0 : 1], ship: {length: 2}}), col = [0.7, 0.9, 1].map((x, i) => x * 0.75 + 0.25 * (liv ? liv.a[i] : x));
		if (!gone) { lamp(asPulse(V.site, to, age), 26, col, 1, 0.026); lamp(asPulse(V.site, to, age), 10, [1, 1, 1], 1, 0.011) }
		/* its trail: where it was over the last second and a half, closer together near its head, fading out once it has landed */
		for (let i = 1; i <= n; i++) { const back = 1.5 * (i / n) * (i / n), t = age - back; if (t < 0) break; if (t > Ob.GND.climb) continue; lamp(asPulse(V.site, to, t), 20 * (1 - 0.6 * i / n), [0.45, 0.75, 1], (1 - gone) * 0.75 * (1 - i / (n + 1)), 0.015 * (1 - 0.6 * i / n)) }
		if (age < 1.2) lamp(V.site, 500 + 1500 * age, [0.7, 0.88, 1], (1 - age / 1.2) * (dim ? 0.35 : 0.8), 0.006);
	}
	const k = V.k; if (!k) return;
	const f = k.f, u = k.up, r = cross(u, f), pos = V[k.side], id = 'npc:' + k.length;
	if (!game.npcMeshes.has(id)) { game.npcMeshes.add(id); R.upload(id, Me.ship(k.length, quality)) }
	if (k.age < Ob.ORB.sink + 0.15) items.push({id, pos, rot: mat3(r, u, f), light: norm(sub(sun.pos, pos)), amb: 0.15, skin: skinOfFaction(V.p[k.side == 'att' ? 0 : 1]), liv: liveryOf({faction: V.p[k.side == 'att' ? 0 : 1], ship: {length: k.length}})});
	for (const e of Ob.sinkFx(k.age, k.length, V.w, low, dim)) lamp(add(pos, add(add(mul(r, e.p[0]), mul(u, e.p[1])), mul(f, e.p[2]))), e.r, e.col, e.a, 0.004);
}
function asHud() {
	const V = asView(); if (!V) return null;
	const cm = game.as && !wingGuest() ? En.coverFor(game.P, game.as.a.id)[0] : null, cov = cm ? {at: As.coverSeen(game.as.a, cm.issuer, As.COVER.mark), left: Math.max(0, Math.ceil(As.COVER.hold - (cm.held || 0))), on: As.coverSeen(game.as.a, cm.issuer, V.c) >= As.COVER.mark - 1e-9} : null;   /* (0.9.32) */
	return {world: V.w, control: V.c, mark: As.EFFECT.lost, cover: cov, held: V.held ? shortName(V.p[V.held == 'att' ? 0 : 1]) : null,
		sides: V.p.map((p, i) => ({name: shortName(p), hull: V.h[i], stripped: V.x[i], lost: V.h[i] <= 0, hostile: window.RiftReputation.hostile(game.P, p) || !!(game.as && game.as.angry[i ? 'def' : 'att'])}))};
}
function asCard(Tg, target) {
	if (Tg.kind == 'wreck') { const left = wreckHolds(Tg), d = len(sub(s.p, Tg.pos)) - Tg.radius, old = !!(Tg.gy && Tg.gy.standing), days = Tg.gy && !old ? Math.max(1, Math.ceil(Tg.w.life - (game.day - Tg.gy.ended))) : 0; target.kind = 'wreck · ' + Math.round(Tg.length) + ' m'; target.dock = !left ? {line1: old ? 'Nothing left aboard: it comes back within ' + Ca.YARD.back + ' days' : Tg.gy ? 'Picked clean: nothing left aboard' : 'Salvaged: nothing left aboard', col: '#9fb0cc'} : {line1: left + ' t left to salvage' + (old ? ' · it comes back' : Tg.gy ? ' · picked clean in ' + days + (days == 1 ? ' day' : ' days') : ''), line2: d > Ob.ORB.reach ? 'Cargo works loose within ' + H.fmtDist(Ob.ORB.reach) : !hasHatch() ? 'No cargo hatch on this ship' : 'Scoop the canisters round it (I: the hatch)', col: '#c9a46a'}; if (old && Wo.recording(game.P, game.star.id, Tg.gy.id, Tg.w.id)) target.dock.line2 = 'To record: stay within ' + Wo.WORK.graveyard.near / 1000 + ' km for ' + Wo.WORK.graveyard.hold + ' s'; return }
	if (Tg.run) { target.kind = tr('A run for your squads'); target.dock = {line1: tr(Tg.there ? 'Nose on the battlefield' : 'Fly to the mark'), line2: tr('Hold it there for {n} s', {n: Af.RUN.hold}), col: '#7fd1a8'}; return }
	const V = game.as; target.kind = 'assault'; if (!V) return;
	target.dock = V.over ? {line1: 'The assault is over', col: '#9fb0cc'} : {line1: asName('att') + ' attacks ' + asName('def'), line2: 'Orbit: ' + (Math.abs(V.c) < 0.05 ? 'even' : asName(V.c > 0 ? 'att' : 'def') + ' ' + Math.round(Math.abs(V.c) * 100) + '%'), col: '#f2d36a'};
}
/* ---------------- (0.9.32) assaults on the map, the bulletin board and in the news (Flashpoint's plan, Part 5, item 8) ---------------- */
/* every assault of this season and the last, with its state (assaults.js all), worked out once a day */
function asList() {
	if (!game.P || !game.galaxy || wingGuest()) return [];
	const k = Math.floor(game.day * 24) + ':' + asStored().length + ':' + (game.P.warEvents || []).length;   /* (worked out again by the hour: the clock runs) */
	if (game.asAll && game.asAll.k == k) return game.asAll.list;
	game.asAll = {k, list: As.all(game.day, game.P.warEvents || [], asStored(), asColonies())};
	return game.asAll.list;
}
/* what the map marks: those under way, and those ended this season; where each is */
function asMarks() {
	const S0 = F.seasonOf(game.day), out = [];
	for (const a of asList()) {
		const st = a.state; if (!st.open && !(st.res && F.seasonOf(st.res.day) == S0 && st.res.day <= game.day)) continue;
		const w = F.wars().find(x => x.id == a.war), sy = w && w.systems.find(x => x.id == a.system); if (!sy) continue;
		out.push({id: a.id, star: sy.star, at: sy.at, system: a.system, sysName: a.sysName, world: X.nameOf(game.P, a.system, a.world), attacker: a.attacker, defender: a.defender, from: a.from, days: a.days, h: st.h.slice(), orbit: st.orbit, open: st.open, res: st.res ? {winner: st.res.winner, how: st.res.how, day: st.res.day} : null, cover: En.coverFor(game.P, a.id).length > 0});
	}
	return out;
}
/* the news, on arriving: the assaults that ended since day d0, in the wars of your own power or your commission's, near
   you (within 25 pc), or that someone took part in (the galaxy's record keeps them); three told, the rest counted */
const NEWS = {pc: 25, most: 3};
function asReport(d0) {
	if (!game.P || !game.galaxy || wingGuest() || !(game.day > d0)) return;
	const mine = [game.P.origin, game.P.commission].filter(Boolean), kept = new Set(asStored().map(a => a && a.id)), here = [game.star.x, game.star.y, game.star.z];
	const ends = asList().filter(a => a.state.res && a.state.res.day > d0 && a.state.res.day <= game.day && (kept.has(a.id) || mine.includes(a.attacker) || mine.includes(a.defender) || (sy => sy && T.dist(sy.at, here) <= NEWS.pc)((F.wars().find(x => x.id == a.war) || {systems: []}).systems.find(x => x.id == a.system))))
		.sort((x, y) => x.state.res.day - y.state.res.day);
	for (const a of ends.slice(0, NEWS.most)) say('News: ' + asEnd(a), '#f2d36a');
	if (ends.length > NEWS.most) say('News: ' + (ends.length - NEWS.most) + ' more assault' + (ends.length - NEWS.most == 1 ? '' : 's') + ' ended (the war office at a port lists them)', '#9fb0cc');
}
/* how an assault ended, in a line */
function asEnd(a) {
	const r = a.state.res, loser = r.winner == a.attacker ? a.defender : a.attacker, cls = (S.ships().find(x => x.id == a.ships[loser == a.attacker ? 'att' : 'def'].cls) || {name: 'capital ship'}).name;
	return 'the ' + shortName(r.winner) + ' won the assault on ' + X.nameOf(game.P, a.system, a.world) + ' (' + a.sysName + ')' + (r.how == 'sunk' ? ': the ' + shortName(loser) + '\'s ' + cls + ' sunk' : ', with more of its capital ship\'s hull left after ' + a.days + ' days');
}
if (DEBUG) Object.assign(window.RiftDebug, {gyHere: () => gyHere(), wreckHolds: w => wreckHolds(w), wreckCard: w => { const o = {}; asCard(w, o); return o }});
if (DEBUG) Object.assign(window.RiftDebug, {asList: () => asList(), asMarks: () => asMarks(), asReport: d0 => asReport(d0), asEnd: a => asEnd(a)});
/* a wreck close by: cargo works loose from it, a canister at a time, a few adrift at once; what's scooped is gone from it */
function wreckStep(dt) {
	for (const w of game.wrecks || []) {
		if (wingGuest() && !w.gy) continue;   /* (a graveyard's wrecks are each game's own: canisters.js) */
		if (w.gy && w.gy.standing) { const k = Wo.record(game.P, game.star.id, w.gy.id, w.id, len(sub(s.p, w.pos)) - w.radius, dt); if (k) { say('Wreck recorded for ' + k.m.by + ': ' + k.n + ' of ' + k.m.n, '#7fd1a8'); Snd.cue('scoop'); if (k.done) settle() } }   /* (wastework.js: a graveyard to record) */
		if (game.t < w.at || len(sub(s.p, w.pos)) - w.radius > Ob.ORB.reach) continue;
		const adrift = game.cans.filter(c => c.wreck == w.id).length, left = wreckHolds(w) - adrift; if (left <= 0 || adrift >= Ob.ORB.adrift) continue;
		w.at = game.t + (w.made < Ob.ORB.adrift ? 0.2 : Ob.ORB.loose);
		const B = w.rot, a = Math.random() * 6.283, d = 40 + 120 * Math.random(), c = Ca.make(w.gy && w.gy.standing ? Ca.yardGood(w.w, w.w.tons - left, game.day) : w.gy ? Ca.graveGood(w.w, w.w.tons - left, w.gy.rift) : Ob.salvageAt(w.id, Ob.ORB.wreck - left + adrift), add(w.pos, add(add(mul(B.r, Math.cos(a) * (w.length * 0.27 + d)), mul(B.u, Math.sin(a) * (w.length * 0.12 + d))), mul(B.f, (Math.random() - 0.6) * w.length * 0.25))), [0, 0, 0], game.t);
		c.v = mul(c.v, 0.25); c.wreck = w.id; w.made++; game.cans.push(c);
	}
}
/* ---------------- finding ship graveyards (yards.js; the materials plan, Part 2, item 5; the owner, 2026-12-28) ----------------
   Into a system with graveyards, they are visited: the star map marks it from then on, for as long as they are there. A
   wing's guest is in the host's galaxy, with its days and wars: nothing is noted, and nothing of the guest's own is lost */
const Yd = window.RiftYards;
function yardVisit() { if (!Yd || !game.P || apart() || wingGuest() || !(game.gy || []).length) return; if (Yd.visit(game.P, game.star, game.gy, game.day)) say(tr('The star map marks this system while the wrecks are here'), '#9fb0cc') }
const yardList = () => Yd && game.P && !wingGuest() ? Yd.marks(game.P, game.day, game.P.warEvents || []) : [];
if (DEBUG) Object.assign(window.RiftDebug, {crashFrom: g => crashFrom(g), crashCharts: () => crashCharts(), pulse: () => pulse(), kill: (n, me) => { n.cs.dead = true; destroyed(n, me) }, yardList: () => yardList(), openPort: () => openPort()});
/* ---------------- distress signals (distress.js; the owner, 2026-12-28) ----------------
   game.ds: the signals of the pilot's own distress missions in this system: [{kind: 'distress', m (the mission), pos, radius, name,
   up (its canisters are out), crew (who waited)}]. Beside a graveyard's wrecks (gyHere); a navigation target only once the
   telescope has identified it. In the game that keeps the system only: a wing's guest finds none, for the graveyards, the days
   and the ships there are the host's */
const Ds = window.RiftDistress;
const dsKey = () => !Ds || !game.P || (game.pro ? !proCalls() : apart()) || game.docked || wingGuest() ? '' : (game.P.missions || []).filter(m => m.kind == 'distress').map(m => m.id).join();
function dsHere() {
	game.ds = []; game.dsKey = dsKey(); if (!game.dsKey) return;
	for (const m of Ds.here(game.P, game.star.id)) {
		if (game.pro) { if (proYard()) game.ds.push({kind: 'distress', m, pos: proYard().c, radius: 40, name: tr('Distress signal'), up: false, crew: null}); continue }   /* (the school's graveyard: prologue.js yard) */
		const ws = (game.wrecks || []).filter(w => w.gy && w.gy.id == m.yard), b = ws.length && scene.bodies.find(x => x.kind == 'planet' && x.name == ws[0].gy.world); if (!b) continue;
		game.ds.push({kind: 'distress', m, pos: Ds.spot(m, ws.map(w => ({p: w.pos, r: w.radius})), b), radius: 40, name: tr('Distress signal'), up: false, crew: null});
	}
}
const dsTargets = () => (game.ds || []).filter(d => d.m.found && !d.m.done && !Ds.whole(d.m));
const dsSeek = () => (game.ds || []).some(d => !d.m.found);
function dsStep(cruising) {
	if (!Ds || !game.P) return; const k = dsKey(); if (k != game.dsKey && !game.docked) dsHere(); if (!k) return;
	/* the graveyards that have gone, looked at now and then */
	if (!(game.t < game.dsAt)) { game.dsAt = game.t + 30; const out = Ds.check(game.P, game.day, game.P.warEvents || [], game.star.id); for (const x of out) say(x.text, '#f2a33a'); if (out.length) persist() }
	if (cruising) return;
	for (const d of game.ds) {
		const m = d.m, D = len(sub(s.p, d.pos)); if (!m.found) continue;
		if (!d.up && D < Ds.DS.near) { d.up = true; for (let i = m.aboard; i < m.n; i++) dsCan(d, i) }
		if (!d.crew && !m.beat && D < Ds.DS.spring) dsCrew(d, false);
		if (m.danger == 3 && Ds.whole(m) && !m.waved) { m.waved = true; dsCrew(d, true) }
		if (d.crew && !d.crew.every(n => n.cs.dead) && !d.crew.some(n => game.npcs.includes(n))) d.crew = null;   /* (the pilot docked meanwhile: they are waiting again) */
		if (d.crew && !m.beat && d.crew.length && d.crew.every(n => n.cs.dead)) { m.beat = true; say('Nobody else is waiting at the signal', '#7fd1a8') }
	}
}
/* one of its canisters: it keeps its place, lasts, and goes to its mission when it is scooped */
function dsCan(d, i) {
	const m = d.m, pod = m.type == 'pods', c = Ca.make(pod ? 'Escape pod' : 'Black box', Ds.canAt(m, d.pos, i), [0, 0, 0], game.t);
	const wp = pod && Sa ? Sa.missionPod(m, i, lawHere()) : null;   /* (L4.6b: someone the holder of the system wants) */
	c.v = [0, 0, 0]; c.name = pod ? (wp ? 'Pod · ' + wp.n + ', WANTED' : 'Escape pod') : 'Black box'; c.mesh = pod ? 'pod' : 'blackbox'; c.radius = pod ? 3 : 2;
	if (wp) say('One of the escape pods answers with a name, ' + wp.n + ': wanted by the ' + shortName(wp.w.f) + '. It is a crime if their patrol sees you take it aboard', '#f2a33a');
	c.take = () => { Ds.take(m); if (wp) lawBreak(wp.n + ' aboard, who is wanted', m.id + ':' + i); if (Ds.whole(m)) { say('All aboard. ' + Ds.need(m) + ' by day ' + m.due + '. It can\'t be sold: it is the mission\'s.', '#f2d36a'); if (game.nav == d) game.nav = null } else say(m.aboard + ' of ' + m.n + ' aboard', '#9fb0cc'); persist() };
	game.cans.push(c);
}
/* those who wait, round the signal; or, once the cargo is aboard, those who come for it */
function dsCrew(d, wave) {
	const list = Ds.crew(d.m, wave, Math.random); place(list); const L = list.filter(n => n.cs); if (!wave) d.crew = L; if (!L.length) return;
	for (const n of L) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), r = wave ? 7000 + 1500 * Math.random() : Ds.DS.back[0] + (Ds.DS.back[1] - Ds.DS.back[0]) * Math.random(), p = add(wave ? s.p : d.pos, mul([q * Math.cos(a), q * Math.sin(a), u], r)); n.s.p = p; n.pos = n.s.p; n.home = d.pos.slice(); n.s.q = Sc.lookRotation(norm(sub(s.p, p)), [0, 0, 1]) }
	say(wave ? 'More of them drop out of hyperspace: ' + L.length + (L.length == 1 ? ' ship' : ' ships') : (d.m.rift ? 'The Riftborn were waiting at the signal: ' : 'Scavengers were waiting at the signal: ') + L.length + ' ships', '#e5484d'); Snd.cue('incoming');
}
/* its lamp: a slow blink, so that a small thing is seen (steady with Reduce flashing) */
function dsLamp(c) { const on = reduceFlash() || (game.t + c.angle * 0.01) % 1.4 < 0.7; if (on) LAMPS.list.push({pos: c.p, radius: 5, col: c.mesh == 'pod' ? [1, 1, 1] : [1, 0.45, 0.15], alpha: 0.9, min: 0.003, what: 'distress'}) }
/* docked where one is to be returned */
function dsDeliver(portId) { if (!Ds || !game.P || wingGuest()) return; for (const m of Ds.deliver(game.P, game.star.id, portId)) say('Handed over: ' + (m.type == 'pods' && m.n > 1 ? m.n + ' escape pods' : 'the ' + Ds.thing(m)), '#7fd1a8') }
function dsCard(Tg, target) {
	const m = Tg.m, d = len(sub(s.p, Tg.pos)), left = m.n - m.aboard; target.kind = 'distress signal · ' + (m.type == 'pods' ? left + (left == 1 ? ' escape pod' : ' escape pods') : 'black box');
	target.dock = {line1: !m.beat && !Tg.crew ? 'Danger: ' + Ds.crewWord(m) : m.type == 'pods' ? m.aboard + ' of ' + m.n + ' aboard' : 'Adrift by its lamp', line2: d > Ds.DS.spring ? 'Cruise here: it drops out ' + H.fmtDist(Sc.CRUISE.drop.fight) + ' off' : !hasHatch() ? 'No cargo hatch on this ship' : 'Scoop: hatch open (' + keyOf('hatch') + '), under 20 m/s', col: '#f2d36a'};
}
/* the telescope on them, every frame it is up: which is nearest the reticle, how clear it is, and the sound of it. (Several unidentified:
   the nearest is heard.) sc.S.ds: {near, glint, on (an identified one under the reticle), clear, way: 1 warmer, -1 colder} */
function dsTune(dt) {
	const sc = game.scope, S = sc && sc.S; if (!Ds || !S || !(game.ds || []).length || game.mapOpen || game.radial) { if (Ds) Snd.signal(null); return }
	const V = scopeView(), all = game.ds.filter(d => !Ds.whole(d.m)).map(d => Object.assign({d}, Ds.sight(d.pos, s.p, S.look, V))), near = Tl.nearest(all.filter(x => !x.d.m.found)), c = near ? near.glint ? 1 : Ds.clear(near.sep, V) : 0;
	/* warmer or colder: against how it was a moment ago */
	if (sc.dsC == null || !near) { sc.dsC = c; sc.dsWay = 0; sc.dsWayAt = -1e9 } else { sc.dsC += (c - sc.dsC) * Math.min(1, 2.5 * (dt || 0)); const v = c - sc.dsC; if (Math.abs(v) > 0.006) { sc.dsWay = Math.sign(v); sc.dsWayAt = game.t } else if (game.t - sc.dsWayAt > 1.2) sc.dsWay = 0 }
	S.ds = {all, near, glint: near && near.glint ? near : null, on: Tl.nearest(all.filter(x => x.d.m.found && x.cover > 0.3)), clear: c, way: sc.dsWay};
	if (near && !sc.dsSaid) { sc.dsSaid = true; say(tr('A distress signal is calling here: the static clears as the telescope nears it'), '#f2d36a') }
	if (RG.pressed('fire')) dsClick(S);   /* (the fire key or button identifies as a click does, for those who search without a mouse) */
	const L = Ds.levels(c); Snd.signal(near ? {static: L.static, morse: L.morse, key: Ds.keyed(game.t)} : null);
}
/* a click with a signal in the inner circle identifies it: a navigation target from then on. True: the click was for it */
function dsClick(S) {
	const x = S.ds; if (!x || !x.near) return false;
	if (!x.glint) { if (x.near.cover > 0.02 && !S.glint) { say(tr('Telescope: closer in. The inner circle must lie on the signal'), '#9fb0cc'); return true } return false }
	const d = x.glint.d, m = d.m; m.found = true; game.nav = d; Snd.cue('chart');
	say(tr('Distress signal identified: {what} over {world}', {what: dsWhat(m), world: X.nameOf(game.P, game.star.id, m.world)}), '#f2d36a'); if (!m.beat) say('Danger there: ' + Ds.crewWord(m), '#f2a33a'); persist(); return true;
}
const dsWhat = m => m.type == 'pods' ? tr('Escape pods: {n}', {n: m.n - m.aboard}) : tr('Black box');
/* what the telescope's screen shows of them, over what it shows of the worlds (scopeview.js) */
function dsHud(S, B, o) {
	const x = S.ds, sc0 = game.scope; if (!x) return o;
	for (const q of x.all) { const d = sub(q.d.pos, s.p), z = dot(d, B.f); if (z <= 0) continue; const mx = W / 2 + dot(d, B.r) / z * S.k, my = Hh / 2 - dot(d, B.u) / z * S.k, r = Math.tan(q.alpha) * S.k; if (mx < -r || mx > W + r || my < -r || my > Hh + r) continue; if (q.d.m.found || q.glint) o.marks.push({x: mx, y: my, r, glint: !q.d.m.found, seen: q.d.m.found, name: tr('Distress signal')}) }
	const n = x.near; if (n) {
		if (x.glint) Object.assign(o, {state: 'glint', cover: n.cover, prompt: tr(sc0.at && sc0.by == 'pad' ? 'A: identify' : sc0.at && sc0.by == 'touch' ? 'Tap to identify' : 'Click to identify'), rows: null, name: null, sub: null});
		else if (n.cover > 0.005 && o.state != 'glint') Object.assign(o, {state: 'near', cover: n.cover, prompt: tr('Magnify until the inner circle lies on the signal'), rows: null, name: null, sub: null});
		o.signal = {clear: x.clear, title: tr('Distress signal').toUpperCase(), word: tr(Ds.word(x.clear)), way: x.way, wayWord: tr(x.way > 0 ? 'warmer' : 'colder'), trace: Ds.trace(x.clear, game.t, 160, !!game.settings.a11y.motion || reduceFlash())} }
	else if (x.on && o.state != 'glint') { const m = x.on.d.m, c = Ds.crewOf(m);
		Object.assign(o, {state: 'seen', cover: 0, prompt: null, name: tr('Distress signal'), sub: tr('IDENTIFIED'), rows: [['Contents', dsWhat(m)], ['Over', X.nameOf(game.P, game.star.id, m.world)], ['Distance', H.fmtDist(x.on.dist)], ['Danger', m.beat ? '—' : tr('{n} ships, up to {s}', {n: c.length, s: c[0]}) + (m.danger == 3 ? ' +' : '')]].map(([k, v]) => [tr(k), v])}) }
	return o;
}
if (DEBUG) Object.assign(window.RiftDebug, {dsHere: () => dsHere(), dsTargets: () => dsTargets(), dsCard: d => { const o = {}; dsCard(d, o); return o }, dsDeliver: id => dsDeliver(id), lost: how => lost(how)});
/* ---------------- colonies ---------------- */
/* (0.9.98) an asteroid port sits in a field: the field's asteroids that would lie in it, or in the way to its mouth, are not there
   (the port's builders cleared them) */
/* (2026-12-26, the owner: "Asteroids should never obstruct the traffic lanes for a starport or drydock") the port's and its
   drydock's: none in either's hull, none in the space either's lanes take out to past their last lights (strobes.js inTheWay),
   whether the port is counted as in the field or only near it */
function clearOfPort(rocks) {
	const at = [st, dd].filter(Boolean); if (!at.length) return rocks;
	return rocks.filter(r => !at.some(o => Sb.inTheWay(o.def, Sc.toLocal(o, r.pos), r.radius)));
}
const distSeg = (p, a, b) => { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab))); return len(sub(p, add(a, mul(ab, t)))) };
/* ---------------- (0.9.100) the pilot's own fleet carrier, where it is parked (carriers.js; the carriers plan, Part 3) ---------------- */
const ownColour = () => { const m = game.P && F.byId(game.P.origin), c = m && (m.col || m.colour || m.color); return Array.isArray(c) ? c.slice(0, 3).map(x => x > 1 ? x / 255 : x) : [0.2, 0.55, 0.85] };
/* (a wing's guest sees the host's carrier, in the host's colour: wingCarrierIn) */
const carrierColour = () => { const fc = wingGuest() && game.wing.fc; return fc && fc.col ? fc.col : ownColour() };
function carrierHere() {
	const Cr = window.RiftCarriers, c = Cr && game.P && Cr.of(game.P); game.cs = null;
	/* (the carriers plan, Part 5, item 3: "Wing guests") a wing's guest is in the host's galaxy: the carrier there is the host's, where
	   the host says it is (wing.js packCarrier); the guest's own stays in their own galaxy, unseen until they leave the wing */
	if (wingGuest()) { const fc = game.wing.fc; if (!Cr || !fc || fc.star != game.star.id) return;
		const at = Cr.parkedPos({carrier: {name: fc.name, at: {star: fc.star, world: fc.world}}}, scene.bodies, G.hashStr); if (!at) return;
		game.cs = {kind: 'carrier', name: fc.name, pos: at.pos, radius: Cr.PARK.radius, at, rec: null, guest: true, owner: shownName(game.wing.names.get(0) || 'the wing\'s host')}; return }
	if (!c || !Cr.inSystem(game.P, game.star.id)) return;
	const at = Cr.parkedPos(game.P, scene.bodies, G.hashStr); if (!at) return;
	game.cs = {kind: 'carrier', name: c.name, pos: at.pos, radius: Cr.PARK.radius, at, rec: c};
}
/* ---------------- (the carriers plan, Part 4; the owner, 2026-12-26) moving the carrier ----------------
   Ordered from the star map (a star picked, "Move carrier here"); it makes ready for ten hours of the clock, jumps, and is there.
   Aboard when it jumps, the pilot goes with it; flying beside it, they are left; elsewhere, its arrival is told. */
/* (track C: Part 4's mark on the star map, and Part 5, item 3's "the host's carrier on a guest's orrery and star map") what the map is told of
   the carrier: the pilot's own; for a wing's guest the host's, as the host tells it (wing.js packCarrier), marked `guest` so that it is
   shown and not ordered about. p, moveP: where it is and where it is bound, in parsecs, for the star map's mark; atName: its system's name */
const mapCarrier = () => { const Cr = window.RiftCarriers, fc = wingGuest() ? game.wing.fc : null, c = wingGuest() ? null : Cr && game.P && Cr.of(game.P);   /* (a wing's guest: their own carrier is not in the host's galaxy, and is not ordered about from it) */
	if (!map) return;
	map.carrier = c ? {name: c.name, at: c.at.star, p: c.at.p.slice(), atName: c.at.name, world: c.at.world || null, move: c.move ? c.move.star : null, moveP: c.move ? c.move.p.slice() : null, local: !!(c.move && c.move.local), cross: !!(c.move && c.move.cross), moveWorld: c.move ? c.move.world || null : null,
			route: c.route ? c.route.stops.map(q => q.p.slice()) : null, routeTo: c.route && c.route.stops.length ? c.route.stops[c.route.stops.length - 1].star : null}   /* (world, local, moveWorld: for the orrery, its move within a system; route, routeTo: the stops still to come and the end of a route of several jumps) */
		: fc ? {name: fc.name, at: fc.star, p: fc.at.slice(), atName: (T.starAt(fc.star, fc.at) || {}).name || null, world: fc.world || null, move: fc.move ? fc.move.star : null, moveP: fc.move ? fc.move.at.slice() : null, local: !!(fc.move && fc.move.local), cross: !!(fc.move && fc.move.cross), moveWorld: fc.move ? fc.move.world || null : null, guest: true, owner: shownName(game.wing.names.get(0) || 'the wing\'s host')} : null };
function carrierOrder(star) {
	const Cr = window.RiftCarriers, c = Cr && Cr.of(game.P); if (!c) return;
	/* (Part 4, item 2: a route of several jumps) the same button on the star a route ends at gives the whole route up */
	const end = Cr.routeEnd(c);
	if ((c.move && c.move.star == star.id) || (end && end.star == star.id)) { const r = Cr.cancelMove(game.P); say(c.name + ': the order to ' + r.to + ' is withdrawn' + (r.route ? ', and its route with it' : '') + '. Its Fuel is back in the hold.', '#9fb0cc'); Snd.cue('tick'); persist(); mapCarrier(); if (Port.isOpen() && Port.refresh) Port.refresh(); return }
	/* where it parks there: by the world of your claim or colony, else by the port's world, else by the best world */
	const col = (game.P.colonies || []).find(x => x.id == star.id && x.stage != 'lapsed' && x.stage != 'lost'), pt = T.portFor(star, game.day), world = col ? col.world : pt && pt.world ? pt.world : Co.portWorld(star);
	/* (Part 4, item 2) a star within one jump is ordered as before; a farther one by a route of several, found now and flown one jump at a time */
	const r = Cr.orderRoute(game.P, star, world, game.day);
	say(!r.ok ? r.why : r.route ? c.name + ': a route of ' + r.jumps + ' jumps to ' + star.name + ' (' + r.d.toFixed(1) + ' pc, ' + r.fuel.toLocaleString('en') + ' t of Fuel in all). Making ready for the first, to ' + r.first.name + ': it jumps at ' + T.clock(r.at).text + ', and is at ' + star.name + ' by ' + T.clock(r.arrive).text + '. Be aboard to go with it.'
		: c.name + ': making ready to jump to ' + star.name + ' (' + r.d.toFixed(1) + ' pc, ' + r.fuel.toLocaleString('en') + ' t of Fuel). It jumps at ' + T.clock(r.at).text + '. Be aboard to go with it.', r.ok ? '#7fd1a8' : '#f2a33a'); Snd.cue(r.ok ? 'clearance' : 'refused');
	if (r.ok) { persist(); if (Port.isOpen() && Port.refresh) Port.refresh() }
	mapCarrier();
}
/* (the carriers plan, Part 4, item 1; the owner, 2026-12-26) a move within its system, ordered from the orrery: the body picked
   there, "Move carrier here"; the same button on the body it is bound for withdraws the order */
function carrierShift() {
	const Cr = window.RiftCarriers, c = Cr && Cr.of(game.P), t = map && map.orrery && map.orrery.target(); if (!c || wingGuest()) return;   /* (a guest's own carrier is not in the host's galaxy) */
	if (!t || !t.o) { say('Pick a body in the orrery first', '#f2a33a'); Snd.cue('refused'); return }
	const o = t.o, body = {name: o.name, kind: o.main || o.companion ? 'star' : o.kind, main: !!o.main}, world = body.main ? null : body.name;
	if (c.move && c.move.local && c.at.star == t.star.id && (c.move.world || null) == world) { const r = Cr.cancelMove(game.P); say(c.name + ': the order to ' + r.to + ' is withdrawn. Its Fuel is back in the hold.', '#9fb0cc'); Snd.cue('tick'); persist(); mapCarrier(); if (Port.isOpen() && Port.refresh) Port.refresh(); return }
	const r = Cr.orderShift(game.P, t.star.id, body, game.day);
	say(r.ok ? c.name + ': making ready to move to ' + o.name + ' (' + r.fuel.toLocaleString('en') + ' t of Fuel). It moves at ' + T.clock(r.at).text + '. Be aboard to go with it.' : r.why, r.ok ? '#7fd1a8' : '#f2a33a'); Snd.cue(r.ok ? 'clearance' : 'refused');
	if (r.ok) { persist(); if (Port.isOpen() && Port.refresh) Port.refresh() }
	mapCarrier();
}
/* (the carriers plan, Part 8) how it went, in words: a jump, or the Lorentzian Drive's crossing. to: the star, or its record's place */
const inRiftId = x => !!x && String(x.id != null ? x.id : x.star).startsWith('R:');
const carrierWent = (crossed, to) => crossed ? 'crossed ' + (inRiftId(to) ? 'into the Rift' : 'home to the galaxy') + ', to ' + to.name : 'jumped to ' + to.name;
/* the pilot aboard has crossed too, phaser or none: a route plotted in the galaxy left is no route here, and a crossing into the Rift is
   counted (and the first told) as one by a black hole is (phaseOut) */
function carriedAcross(to) {
	game.route = null; if (map) { map.route = null; map.here = game.star; map.sel = null; map.info = null; map.opened = false }   /* (opened next, the map is about you, not about where you were in the other galaxy) */
	if (!to.rift) return;
	const R0 = game.P.rift = game.P.rift || {first: null, crossings: 0}; R0.crossings++;
	if (R0.first == null) { R0.first = Math.floor(game.day); say('The Rift. The galaxy, turned over: every star you know, upside down, its worlds grown over with strange life or laid waste. What crews the ships here attacks everything.', '#c9a0ff') }
}
function carrierMoveStep() {
	const Cr = window.RiftCarriers, c = Cr && game.P && Cr.of(game.P); if (!c || !scene) return;
	/* (Part 4, item 2) on a route: the next jump is ordered when its drive has rested; one that cannot be ends the route where it is */
	if (!c.move && c.route) { const q = Cr.routeTick(game.P, game.day, (id, p0) => T.starAt(id, p0)); if (!q) return;
		say(q.ordered ? c.name + ': making ready for the next jump, to ' + q.to + (q.left ? ' (' + q.left + ' more to ' + q.end + ')' : ', the end of its route') + '. It jumps at ' + T.clock(q.at).text + '.' : c.name + ': its route to ' + q.end + ' ends here. ' + q.why, q.ordered ? '#7fd1a8' : '#f2a33a'); Snd.cue(q.ordered ? 'tick' : 'refused');
		persist(); mapCarrier(); wingCarrierTell(); if (Port.isOpen() && Port.refresh) Port.refresh(); return }
	if (!c.move) return;
	const r = Cr.moveTick(game.P, game.day); if (!r) return;
	/* (Part 4, item 5) arrived by a jump in a great power's space: the power's notice, and its fine where the pilot is hostile to it */
	if (r.jumped) { const nt = Cr.notice(game.P, r.to, game.day); if (nt) { say(nt.text, nt.fine ? '#e5484d' : '#9fb0cc'); if (nt.fine) Snd.cue('refused') } }
	if (wingGuest()) { persist(); return }   /* (a guest's own carrier, in their own galaxy: its record moves; nothing of it is here) */
	if (r.local) {   /* (within its system: it is by another body now; aboard, the pilot is with it; flying by it, left where they were) */
		const here = r.to.star == game.star.id, was = game.cs, with_ = here && game.aboard && game.docked, pad = was && was.pad, nav = game.nav && game.nav.kind == 'carrier', tgt = game.tgt && game.tgt.kind == 'carrier', where = r.to.world || game.star.name;
		if (here) { carrierHere(); carrierGuard(); if (game.cs) { if (nav) game.nav = game.cs; if (tgt) game.tgt = game.cs } }
		if (with_ && game.cs) { game.cs.pad = pad; s.p = add(game.cs.pos, mul(game.cs.at.up, 250)); s.v = [0, 0, 0]; s.w = [0, 0, 0]; if (Port.isOpen()) openCarrier(true); say(r.name + ' has moved to ' + where + ', and you with it.', '#7fd1a8'); Snd.cue('arrive') }
		else { if (here && game.clearance && game.clearance.port == CARRIER_ID) { if (game.ap && game.ap.mode == 'dock') game.ap = null; Atc.release(carrierAtc(), 'me'); game.clearance = null }
			say(r.name + ' has moved to ' + where + (here && was && len(sub(s.p, was.pos)) < 50000 ? ', without you.' : '.'), '#7fd1a8'); Snd.cue('clearance') }
		mapCarrier(); persist(); wingCarrierTell(); return;
	}
	const to = T.starAt(r.to.star, r.to.p);
	if (game.aboard && game.docked && to) {   /* (aboard: with it; a wing's host too, and the guests aboard are carried: wingCarrierTell) */
		enterSystem(to); if (game.cs) { s.p = add(game.cs.pos, mul(game.cs.at.up, 250)); s.v = [0, 0, 0]; s.w = [0, 0, 0] } populate();
		if (Port.isOpen()) Port.close(); if (game.cs) openCarrier();
		say(r.name + ' has ' + carrierWent(r.crossed, to) + ', and you with it' + (r.to.world ? ': parked by ' + r.to.world : '') + '.', '#7fd1a8'); Snd.cue('arrive'); if (r.crossed) carriedAcross(to);
	} else {
		const was = game.cs; carrierHere(); if (scene) carrierGuard(); if (!game.cs) { if (game.nav && game.nav.kind == 'carrier') game.nav = null; if (game.tgt && game.tgt.kind == 'carrier') game.tgt = null; if (game.clearance && game.clearance.port == CARRIER_ID) game.clearance = null; if (game.atc) delete game.atc[CARRIER_ID] }
		say(r.to.star == game.star.id ? r.name + ' has arrived here' + (r.to.world ? ': parked by ' + r.to.world : '') + '.' : was ? r.name + ' has ' + carrierWent(r.crossed, r.to) + ', without you.' : r.name + ' has ' + (r.crossed ? carrierWent(true, r.to) : 'arrived at ' + r.to.name) + '.', '#7fd1a8'); Snd.cue('clearance');
	}
	mapCarrier(); persist(); wingCarrierTell();
}
/* ---------------- (the carriers plan, Part 5, item 3; the owner, 2026-12-26: "Wing guests") the host's carrier, for the wing ----------------
   The host tells the wing of its carrier (wing.js packCarrier) when a pilot joins and whenever it changes; at once when it moves, so
   that a guest aboard goes with it before hearing where the host went. */
function wingCarrierTell(seat) {
	if (!wingHost()) return; const W = game.wing, Cr = window.RiftCarriers, c = Cr && Cr.of(game.P);
	/* (Part 5, item 3's rest) who of the wing may dock by the owner's list, what a guest may use aboard, and whether its stores are open */
	const more = c ? {dock: [...W.names.keys()].filter(k => k !== 0 && Cr.mayDock(c, {name: W.names.get(k), wing: true})), svc: Cr.guestServices(c), stores: Cr.storesOpen(c)} : null;
	const x = c ? Wg.packCarrier(c, ownColour(), scene && c.at.star == game.star.id ? scene.day : null, more) : null, sig = JSON.stringify(x);
	if (seat == null && sig === W.fcSig) return;
	/* (one who joins is told alone. If that is not what the wing was last told, the wing's word is out of date: it is sent whole at the next second, or a
	   change back within that second would look like none, and the one who joined would never hear of it) */
	if (seat == null) W.fcSig = sig; else if (sig !== W.fcSig) W.fcSig = null;
	const m = {k: 'fc', c: x}; if (seat == null) W.N.send(m); else W.N.sendTo(seat, m);
}
/* (a guest) the host's carrier as it is now: drawn where it is; aboard it when it went, carried with it; gone, the guest is put
   off where they were */
function wingCarrierIn(m) {
	const W = game.wing, was = W.fc || null, fc = m.c == null ? null : Wg.unpackCarrier(m.c); if (m.c != null && !fc) return;
	W.fc = fc; mapCarrier(); if (!scene) return;   /* (the map, open or not, has it where it is now) */
	if (fc && Wz.dayOk(fc.sd, game.day)) W.days0.set(fc.star, fc.sd);
	if (JSON.stringify(was && was.col) != JSON.stringify(fc && fc.col)) R.upload('owncarrier', Me.ownCarrier(1800, quality, carrierColour()));
	const aboard = game.aboard && game.docked && game.cs && game.cs.guest, pad = game.cs && game.cs.pad;
	if (aboard && !fc) { carrierPutOff(was.name + ' is no longer here: you are flying free.'); return }
	if (aboard && Wg.carrierMoved(was, fc)) {
		if (fc.star != game.star.id) { const to = T.starAt(fc.star, fc.at); if (!to) { carrierPutOff(fc.name + ' has gone where your charts do not reach: you are flying free.'); return } enterSystem(to); populate(); if (map) { map.here = game.star; map.sel = null; map.info = null } } else { carrierHere(); carrierGuard() }
		if (!game.cs) { carrierPutOff(fc.name + ' could not be found: you are flying free.'); return }
		game.cs.pad = pad; s.p = add(game.cs.pos, mul(game.cs.at.up, 250)); s.v = [0, 0, 0]; s.w = [0, 0, 0]; if (Port.isOpen()) Port.close(); openCarrier();
		const over9 = inRiftId(fc) != inRiftId(was); if (over9) carriedAcross(game.star);
		say(fc.star != was.star ? fc.name + ' has ' + carrierWent(over9, game.star) + ', and you with it' + (fc.world ? ': parked by ' + fc.world : '') + '.' : fc.name + ' has moved to ' + (fc.world || game.star.name) + ', and you with it.', '#7fd1a8'); Snd.cue('arrive'); persist(); return;
	}
	if (aboard) { if (Port.isOpen()) openCarrier(true); return }   /* (its orders, on its screen) */
	/* not aboard: where it is now, if it is here at all */
	const had = game.cs, nav = game.nav && game.nav.kind == 'carrier', tgt = game.tgt && game.tgt.kind == 'carrier', gone = !fc || !was || Wg.carrierMoved(was, fc) || was.name != fc.name;
	carrierHere();
	if (gone) carrierGuard();
	if (gone) { if (game.clearance && game.clearance.port == CARRIER_ID) { if (game.ap && game.ap.mode == 'dock') game.ap = null; game.clearance = null } if (game.atc) delete game.atc[CARRIER_ID] }
	game.nav = nav ? game.cs : game.nav; game.tgt = tgt ? game.cs : game.tgt;
	if (had && was && fc && Wg.carrierMoved(was, fc)) say(fc.star != was.star ? was.name + ' has ' + carrierWent(inRiftId(fc) != inRiftId(was), {star: fc.star, name: (T.starAt(fc.star, fc.at) || {}).name || 'another system'}) + ', without you.' : was.name + ' has moved to ' + (fc.world || game.star.name) + ', without you.', '#7fd1a8');
	else if (!had && game.cs) say(game.cs.owner + '\'s fleet carrier ' + game.cs.name + ' is here' + (fc.world ? ', by ' + fc.world : '') + '.', '#7fd1a8');
}
/* ---------------- (Part 5, item 3's rest; track C) a guest's use of the host's carrier ----------------
   Aboard, a guest may refuel and rearm from the owner's hold where the owner lets them: the guest's game asks ('fcq'), the host's
   game takes the tonnes out of its hold and answers ('fcr'), and only then are the guest's tanks or magazines filled. Repairs and
   cartographics are the guest's own business (port.js guestDeck): nothing of theirs travels. */
const FC_WHY = {nofit: n => n + ' has no such service fitted.', closed: n => n + '\'s Fuel and Munitions are kept for its owner.', none: n => 'No Fuel in ' + n + '\'s hold.', short: n => n + ' has too little Munitions aboard to fill your magazines.', full: () => 'Nothing is missing.', no: n => n + ': its owner has not opened that to you.'};
/* (a guest) ask for `n` tonnes of q ('fuel' or 'arm'); one question at a time, a lost one forgotten after five seconds */
function wingCarrierAsk(q, n) {
	const W = game.wing; if (!wingGuest() || !(game.aboard && game.docked && game.cs && game.cs.guest) || !(n > 0)) return false;
	const now = performance.now(); if (W.fcAsk && now - W.fcAsk.t < 5000) return false;
	W.fcAsk = {i: (W.fcN = (W.fcN || 0) + 1), q, n: Math.min(5000, n), t: now}; W.N.send({k: 'fcq', q, n: W.fcAsk.n, i: W.fcAsk.i});
	const i = W.fcAsk.i; setTimeout(() => { if (game.wing === W && W.fcAsk && W.fcAsk.i == i) { W.fcAsk = null; say('No answer from the carrier\'s owner: ask again.', '#f2a33a'); if (Port.isOpen() && Port.refresh && game.cs && game.cs.guest) Port.refresh() } }, 5200);
	return true;
}
/* (a guest) the host's answer: what was given is in the ship now */
function wingCarrierAns(m) {
	const W = game.wing, a = W.fcAsk; if (!Wg.ansOk(m) || !a || a.i != m.i || a.q != m.q) return; W.fcAsk = null;
	const name = (W.fc && W.fc.name) || 'The carrier';
	if (!m.ok) { say((FC_WHY[m.w] || FC_WHY.no)(name), '#f2a33a'); Snd.cue('refused') }
	else if (m.q == 'fuel') { const n = Math.min(m.n, a.n); game.fuelU = Math.min(fuelCap(), game.fuelU + n); say('Refuelled from ' + name + '\'s hold: ' + n.toLocaleString('en') + ' t of Fuel.', '#7fd1a8'); Snd.cue('clearance') }
	else { game.P.combat = C.refill(ship, game.P.combat); say('Rearmed from ' + name + '\'s hold: ' + m.n.toLocaleString('en') + ' t of Munitions.', '#7fd1a8'); Snd.cue('clearance') }
	persist(); if (Port.isOpen() && Port.refresh) Port.refresh();
}
/* (the host) a guest's question: answered from the hold, if they are aboard and the owner's list lets them */
function wingCarrierServe(m, f) {
	const W = game.wing, Cr = window.RiftCarriers, c = Cr && Cr.of(game.P); if (!Wg.askOk(m) || !Number.isInteger(f)) return;
	const ans = (ok, n, w) => W.N.sendTo(f, Object.assign({k: 'fcr', i: m.i, q: m.q, ok: ok ? 1 : 0, n: n || 0}, w ? {w} : {}));
	const who = W.names.get(f), mem = game.npcs.find(x => x.member === f);
	const aboard = !!c && (mem ? !!(game.cs && !game.cs.guest && mem.docked && mem.pad && mem.pad[0] == CARRIER_ID) : W.at.get(f) == c.at.star);   /* (seen here: on its deck; away from the host: in its system) */
	if (!aboard || !Cr.mayDock(c, {name: who, wing: true})) return ans(false, 0, 'no');
	const r = m.q == 'fuel' ? Cr.guestFuel(game.P, m.n) : Cr.guestArm(game.P, m.n); if (!r.ok) return ans(false, 0, r.code);
	const n = m.q == 'fuel' ? r.moved : r.tons; ans(true, n);
	say(shownName(who || 'A wing pilot') + (m.q == 'fuel' ? ' refuelled from ' : ' rearmed from ') + c.name + '\'s hold: ' + n.toLocaleString('en') + ' t of ' + (m.q == 'fuel' ? 'Fuel' : 'Munitions') + '.', '#9fb0cc');
	persist(); if (Port.isOpen() && Port.refresh) Port.refresh();
}
/* a guest aboard a carrier that is no more (sold, or the wing over): flying free where they were */
function carrierPutOff(text) {
	const aboard = game.aboard && game.docked && game.cs && game.cs.guest;
	if (aboard) { game.docked = false; game.aboard = false; if (Port.isOpen()) Port.close(); s.v = [0, 0, 0]; s.w = [0, 0, 0]; game.throttle = 0; hud.focus(); if (text) say(text, '#f2a33a') }
	if (game.clearance && game.clearance.port == CARRIER_ID) game.clearance = null; if (game.atc) delete game.atc[CARRIER_ID];
	if (scene) { carrierHere(); carrierGuard() } if (game.nav && game.nav.kind == 'carrier') game.nav = game.cs; if (game.tgt && game.tgt.kind == 'carrier') game.tgt = game.cs;
}
/* (2026-12-26; plan-rifthelm-drydock-sectors.md Part 9) its deck: two main pads for Large and X-Large hulls, four auxiliary pads for
   Medium ships and smaller (carriers.js, meshes.js DECK), a controller of its own with no traffic but the wing's, a pad always kept
   for its owner. N within 10 km asks for a pad; the ship is flown down onto it by hand: slow, level, inside it, a big hull along
   its berth; down, the clamps lock and the pilot is aboard */
const CARRIER_ID = 'carrier';
const carrierFrame = () => ({pos: game.cs.pos, right: game.cs.at.right, up: game.cs.at.up, fwd: game.cs.at.fwd});
const carrierAtc = () => { game.atc = game.atc || {}; return game.atc[CARRIER_ID] || (game.atc[CARRIER_ID] = Atc.make({id: CARRIER_ID, deck: 'carrier', name: game.cs.name}, null, {t: game.t, keep: Atc.classOf(baseShip)})) };
const carrierPad = n => window.RiftCarriers.padAt('carrier', n, carrierFrame());
const carrierMine = () => game.cs && game.clearance && game.clearance.port == CARRIER_ID && game.clearance.pad && !game.clearance.queued ? carrierPad(game.clearance.pad) : null;
function carrierAct() {
	const Cr = window.RiftCarriers, cs = game.cs, d = len(sub(s.p, cs.pos)) - cs.radius;
	/* (the owner's permission list: Part 5, item 3) a guest the list leaves out is given no pad */
	if (cs.guest && game.wing && !Wg.carrierLets(game.wing.fc, game.wing.N.id)) { game.tgt = cs; say(cs.name + ': its deck is not open to you. ' + cs.owner + ' decides who may dock.', '#f2a33a'); Snd.cue('refused'); return }
	if (d > Cr.DOCK.range) { game.tgt = cs; say('Ask ' + cs.name + ' for a pad within ' + H.fmtDist(Cr.DOCK.range) + ' (' + H.fmtDist(Math.max(0, d)) + ' now)', '#f2a33a'); Snd.cue('refused'); return }
	const cls = Atc.classOf(baseShip), C = carrierAtc(); C.keep = cls; const r = Atc.request(C, 'me', cls, game.t);   /* (the pad kept is one for the ship flown now) */
	if (r.why == 'size') { say(cs.name + ': no pad for a capital ship. The main pads take Large and X-Large hulls, the auxiliary pads Medium ships and smaller.', '#f2a33a'); Snd.cue('refused'); return }
	if (r.queued) { game.clearance = {port: CARRIER_ID, queued: r.queued, of: r.of}; say(cs.name + ': every pad that takes your ship is taken. You are ' + ord(r.queued) + ' in the queue.', '#6cc9e8'); Snd.cue('clearance'); return }
	const kind = Atc.padKind(r.size); game.clearance = {port: CARRIER_ID, pad: r.pad, size: r.size, until: r.until}; game.nav = cs;
	say(cs.name + ': ' + (r.again ? 'you have ' : 'clearance granted, ') + Cr.PAD_WORD[kind] + ' ' + r.pad + '. ' + (kind == 'main' ? 'Set her down along the berth, under ' : 'Set down inside the ring, under ') + Cr.DOCK.speed + ' m/s.', '#7fd1a8'); Snd.cue('clearance');
}
/* each step with a pad given: is the ship down on it? */
function carrierStep() {
	if (!game.cs || game.docked || game.landed) { if (game.cs) game.cs.touch = null; return }
	const pad = carrierMine(); if (!pad) { game.cs.touch = null; return }
	const B = R.basis(s.q), t = window.RiftCarriers.touch(pad, {p: s.p, v: s.v, up: B.u, fwd: B.f, length: ship.length}); game.cs.touch = t;
	if (t.down) carrierAboard(pad);
}
function carrierAboard(pad) {
	const Cr = window.RiftCarriers, cs = game.cs;
	cloakDown(); game.docked = true; game.aboard = true; s.v = [0, 0, 0]; s.w = [0, 0, 0]; game.ap = null; fit.o2 = fit.o2Max;
	Atc.docked(carrierAtc(), 'me'); if (game.clearance) game.clearance.until = Infinity; game.cs.pad = pad.n;
	Snd.cue('docked'); Snd.update({main: 0, rcs: 0, speed: 0, cruise: 0, strain: 0, conscious: true, docked: true});
	say('Down on ' + Cr.PAD_WORD[pad.kind] + ' ' + pad.n + ': the clamps lock. Aboard ' + cs.name + '.', '#7fd1a8'); persist(); openCarrier();
}
/* off the pad it came down on (lifted straight up, nose to the bow; from no pad, as a save loaded aboard: off the bow, as it was) */
function carrierLaunch() {
	const cs = game.cs, pad = cs.pad ? carrierPad(cs.pad) : null; game.docked = false; game.aboard = false;
	if (pad) { s.p = add(pad.pos, mul(pad.up, Math.max(160, ship.length * 0.45))); s.v = mul(pad.up, 15) } else { s.p = add(cs.pos, add(mul(cs.at.up, 700), mul(cs.at.fwd, 500))); s.v = mul(cs.at.fwd, 30) }
	s.w = [0, 0, 0]; s.q = Sc.lookRotation(cs.at.fwd, pad ? pad.up : cs.at.up); Atc.release(carrierAtc(), 'me'); game.clearance = null; cs.pad = null; cs.touch = null;
	game.throttle = 0.2; game.tgt = null; say('Launched from ' + cs.name + '. Fly safe.'); Snd.cue('launch'); persist(); hud.focus();
}
function openCarrier(keep) {
	const Cr = window.RiftCarriers;
	/* (a wing's guest, aboard the host's carrier: "Wing guests") a guest's screen: whose it is, its orders, and the way out */
	if (game.cs.guest) { const fc = (game.wing && game.wing.fc) || {};
		/* (Part 5, item 3's rest) the services open to a guest: svc (of those fitted), the stores, and the question put to the host's game */
		Port.openCarrier(shipEnv({carrier: true, guest: {owner: game.cs.owner, move: fc.move ? {name: fc.move.local ? fc.move.world || fc.move.name : fc.move.name, day: fc.move.day, local: fc.move.local, cross: !!fc.move.cross, rift: String(fc.move.star).startsWith('R:')} : null,
				svc: fc.svc || [], stores: !!fc.stores, busy: () => !!(game.wing && game.wing.fcAsk && performance.now() - game.wing.fcAsk.t < 5000), ask: (q, n) => wingCarrierAsk(q, n)},
			keep: !!keep, P: game.P, ship, hullShip: baseShip, fit, star: game.star, get day() { return game.day }, stationName: game.cs.name, parked: game.cs.at.world || game.star.name, patrol: () => window.RiftPatrols.report(game.star, game.day, game.port), port: {cls: 'carrier', id: Cr.BERTH, name: game.cs.name},
			say: t => say(t), cue: k => Snd.cue(k), onMenu: () => RG.pause(), onChange: () => persist(), onLaunch: () => carrierLaunch()}, () => openCarrier(true))); return }
	/* (the services aboard: the carriers plan, Part 3, item 4) the ship, for the port's own screens used aboard; the berth its
	   hangar keeps things at; the market of the port in this system, which the traders who work its orders go by */
	Port.openCarrier(shipEnv({carrier: true, keep: !!keep, P: game.P, ship, hullShip: baseShip, fit, star: game.star, get day() { return game.day }, stationName: game.cs.name, parked: game.cs.at.world || game.star.name, patrol: () => window.RiftPatrols.report(game.star, game.day, game.port),
		port: {cls: 'carrier', id: Cr.BERTH, name: game.cs.name}, place: Cr.berth(game.P), pilotId: game.pilotId, yard: () => game.settings.yard, savePrefs: () => persist(), reduceMotion: () => !!game.settings.a11y.motion || reduceFlash(), lowPower: () => lowPower(),
		refPrices: () => carrierRef(),
		wingPilots: () => wingHost() ? [...game.wing.names.entries()].filter(([k]) => k !== 0).map(([, n]) => String(n)) : [],   /* (the pilots flying with you now, for the list of who may dock) */
		say: t => say(t), cue: k => Snd.cue(k), onMenu: () => RG.pause(), onChange: () => persist(),
		onLaunch: () => carrierLaunch()}, () => openCarrier(true)));
}
/* the market the carrier's traders go by: the port's in the system it is parked in (none: nobody comes) */
function carrierRef() {
	const Cr = window.RiftCarriers, c = Cr && game.P && Cr.of(game.P); if (!c) return null;
	const star = c.at.star == game.star.id ? game.star : T.starAt(c.at.star, c.at.p), port = star && T.portFor(star, game.day);
	return port ? E.market(star, game.day, {port}).prices : null;
}
/* the day's turn at its market (carriers.js marketTick): what the traders bought and sold is told */
function carrierMarketTurn() {
	const Cr = window.RiftCarriers, c = Cr && game.P && Cr.of(game.P); if (!c || !c.market || wingGuest()) return;
	const r = Cr.marketTick(game.P, game.day, carrierRef()); if (!r) return;
	const list = o => Object.entries(o).map(([g, t]) => t.toLocaleString('en') + ' t of ' + g).join(', ');
	say(c.name + '\'s market: ' + [Object.keys(r.sold).length ? 'traders bought ' + list(r.sold) + ' for ' + Math.round(r.got).toLocaleString('en') + ' SU' : '', Object.keys(r.bought).length ? 'traders sold it ' + list(r.bought) + ' for ' + Math.round(r.paid).toLocaleString('en') + ' SU' : ''].filter(Boolean).join('; ') + '.', '#7fd1a8');
	persist(); if (Port.isOpen() && Port.refresh) Port.refresh();
}
/* the claim here: the beacon site (a world), or the constructor once the beacon is down */
function site() {
	const c = game.P && (Co.colonyAt(game.P, game.star.id) || siteOfHost());
	game.site = null;
	if (!c || (c.stage != 'claimed' && c.stage != 'building')) return;
	const w = scene.bodies.find(b => b.kind == 'planet' && b.name == c.world); if (!w) return;
	if (c.site && c.stage == 'building') { groundSite(c, w); return }
	const out = norm(add(mul(norm(w.pos), -1), [0.2, 0.3, 0.1]));
	game.site = {kind: 'site', colony: c, world: w, name: c.stage == 'building' ? 'Constructor · ' + c.star.name : 'Beacon site · ' + pname(w), pos: c.stage == 'building' ? add(w.pos, mul(out, w.radius * 3)) : w.pos, radius: c.stage == 'building' ? 300 : w.radius};
}
/* (plan-rifthelm-drydock-sectors.md Part 9, item 4; track rl, 2026-12-28) a wing's guest is in the host's galaxy, and the constructor
   of the host's colony is there for them too: seen, solid, and with its pads, each held by one of the wing at a time (wingPad). What
   goes into the build is its architect's: a guest hands nothing over */
const siteOfHost = () => { const c = wingGuest() ? Co.othersAt(game.P, game.star.id) : null; return c && c.host === true && c.stage == 'building' ? c : null };   /* (host: its own, not another pilot's of the same galaxy, whose constructor the host does not see either: worldOf) */
const siteGuest = () => !!(game.site && game.site.colony && game.site.colony.foreign);
const siteOwner = () => shownName((wingGuest() && game.wing.names.get(0)) || 'the wing\'s host');
/* (a guest) the host's records of this system have come: the constructor as they have it now; gone, or its work done, a ship moored
   to it is cast off */
function siteHeard() {
	if (!scene || !wingGuest()) return; const was = game.site, c = siteOfHost();
	if (was && c && was.colony.id == c.id && was.colony.stage == 'building') { was.colony = c; if (game.moored && Port.isOpen() && Port.refresh) Port.refresh(); return }
	if (was && was.colony.stage == 'building') { if (game.moored) siteLaunch('The constructor casts you off: its work here is over.'); siteClear() }
	site(); if (was) { if (game.nav == was) game.nav = game.site; if (game.tgt == was) game.tgt = game.site }
}
/* (the host) the wing in this system is told of the constructor whenever its build has gone on (looked at once a second: wingStep) */
function wingSiteTell() {
	const W = game.wing, c = Co.colonyAt(game.P, game.star.id), sig = c ? [c.id, c.stage, JSON.stringify(c.got || {}), c.due].join('|') : game.star.id;
	if (sig === W.siteSig) return; const first = W.siteSig == null || W.siteStar != game.star.id; W.siteSig = sig; W.siteStar = game.star.id; if (first) return;   /* (what stood when they came is in the wing's own message: wingTell) */
	W.N.send(Object.assign({k: 'world', star: game.star.id}, worldOf(game.star.id)));
}
/* (0.5.1) a claim on the ground, being built: its site levelled into the world, and the constructor holding 1.5 km
   over it, turning with the world */
const GROUND_SITE = {over: 1500};
function groundSite(c, w) {
	const Su = window.RiftSurface, kind = Co.PORTS[c.port].surface, q = Object.assign({surface: true, id: 'surface:' + c.world + ':colony', kind}, c.site);
	if (Su) Su.level(scene.bodies, [q]);
	const sp = {q, body: w, dir: Su ? Su.siteDir(q) : [1, 0, 0]};
	game.site = {kind: 'site', colony: c, world: w, ground: sp, name: 'Constructor · ' + c.star.name, radius: 300, get pos() { const at = surfacePortAt(sp); return add(at.pos, mul(at.up, GROUND_SITE.over)) }};
}
/* the ship's speed against what it's delivering to: the turning ground's, for a site on a world */
const siteSpeed = S0 => S0.ground ? len(sub(s.v, Fl.frameAt(Sc.worldFrame(S0.world), s.p).v)) : len(s.v);
/* N in a claimed system: drop the beacon near the world, or hand over goods at the constructor */
function colonyAct() {
	const w = game.site && game.site.world;
	if (siteGuest()) {   /* (the wing's host's constructor: its pads, and no more) */
		const K9 = window.RiftCarriers, d = len(sub(s.p, game.site.pos)) - game.site.radius; game.tgt = game.site;
		if (d > K9.DOCK.range) { say('Ask the constructor for a pad within ' + H.fmtDist(K9.DOCK.range) + ' (' + H.fmtDist(Math.max(0, d)) + ' now)', '#f2a33a'); Snd.cue('refused'); return }
		const a = siteAsk(); say(a.text, a.col); Snd.cue(a.cue); return;
	}
	const c = Co.colonyAt(game.P, game.star.id);
	if (!c || !w) { say('Nothing to build here', '#f2a33a'); return }
	if (c.stage == 'claimed') {
		const d = len(sub(s.p, w.pos)), need = w.radius * Co.COL.beaconRadii;
		if (d > need) { game.tgt = game.site; say('Drop the beacon within ' + H.fmtDist(need) + ' of ' + pname(w) + ' (' + H.fmtDist(d) + ' now)', '#f2a33a'); Snd.cue('refused'); return }
		const r = Co.beacon(game.P, c, game.day); if (!r.ok) { say(r.why, '#f2a33a'); return }
		site(); game.tgt = game.site;
		say('Beacon down: you are ' + c.star.name + '\'s architect. A constructor is on station. Bring the goods by day ' + c.due + '.', '#7fd1a8'); Snd.cue('docked'); persist(); return;
	}
	if (c.stage == 'building') {
		/* (plan-rifthelm-drydock-sectors.md, Part 9, item 5) the constructor has pads: within 10 km N asks for one; within 3 km and
		   slow it also hands the goods over as it always did (a ship need not set down to deliver) */
		const d = len(sub(s.p, game.site.pos)) - game.site.radius, Cr9 = window.RiftCarriers, near = d <= Co.COL.deliverRange && siteSpeed(game.site) <= 60;
		if (d > Cr9.DOCK.range) { game.tgt = game.site; say('Ask the constructor for a pad within ' + H.fmtDist(Cr9.DOCK.range) + ', or hand over within ' + H.fmtDist(Co.COL.deliverRange) + ' of it, under 60 m/s (' + H.fmtDist(Math.max(0, d)) + ' now)', '#f2a33a'); Snd.cue('refused'); return }
		const asked = siteAsk();
		if (!near) { game.tgt = game.site; say(asked.text + ' Or hand over from within ' + H.fmtDist(Co.COL.deliverRange) + ', under 60 m/s.', asked.col); Snd.cue(asked.cue); return }
		const g = siteGive();
		if (!g.ok) { say(g.text + (asked.fresh ? ' ' + asked.text : ''), '#f2a33a'); Snd.cue('refused'); return }
		say(g.text, '#7fd1a8'); Snd.cue('scoop'); if (g.done) siteBuilt(); else if (asked.fresh) say(asked.text, asked.col);
		persist();
	}
}
/* the goods the build still needs, handed over from the ship's hold, and from the pilot's own carrier's when it is parked here
   (0.9.100: it is the depot). {ok, text, done (the port is built)} */
function siteGive() {
	const c = game.site && game.site.colony; if (!c || c.stage != 'building') return {ok: false, text: 'Nothing is being built here'};
	if (siteGuest()) return {ok: false, text: 'The build is ' + siteOwner() + '\'s: only its architect hands goods over'};
	const r = Co.deliver(game.P, c, game.day), list = Object.entries(r.gave);
	const Cr = window.RiftCarriers, dep = Cr && game.cs && !game.cs.guest && c.stage == 'building' ? Co.deliver(Cr.holder(game.P), c, game.day) : {gave: {}}, list2 = Object.entries(dep.gave);
	if (!list.length && !list2.length) return {ok: false, text: 'Nothing in your hold' + (game.cs ? ', or ' + game.cs.name + '\'s,' : '') + ' the build needs: ' + Object.keys(Co.left(c)).join(', ')};
	const tell = L => L.map(([g, t]) => t.toLocaleString('en') + ' t ' + g).join(', ');
	return {ok: true, done: c.stage == 'done', text: 'Delivered ' + (list.length ? tell(list) : '') + (list2.length ? (list.length ? '; and ' : '') + 'from ' + game.cs.name + '\'s hold ' + tell(list2) : '') + ' · ' + Math.round(Co.progress(c) * 100) + '% built'};
}
/* the port is built: the constructor's work is done and it leaves; a ship moored to it is cast off first */
function siteBuilt() {
	const c = game.site && game.site.colony; if (!c) return;
	say(c.star.name + ': the ' + Co.PORTS[c.port].name.toLowerCase() + ' is built. It opens tomorrow (after your next jump).', '#7fd1a8'); Snd.cue('docked');
	if (game.moored) siteLaunch('The constructor casts you off: its work here is done.');
	siteClear(); game.site = null;
}
/* ---------------- (plan-rifthelm-drydock-sectors.md, Part 9; the owner, 2026-12-25: "Player-owned carriers and construction ships
   will be able to dock large or XL ships on their main pads, with auxiliary pad access for Medium ships and below") the
   constructor ship's pads, in the game ----------------
   A colony's constructor (the first port's build: game.site, stage 'building') has one main pad, a mooring alongside for a Large or
   an X-Large hull, and two auxiliary pads for Medium ships and smaller (meshes.js DECK.constructor; traffic.js DECK_PADS), with a
   controller of its own. N within 10 km asks for a pad; the ship is set down on it by hand (slow, inside it; level on an auxiliary
   pad, along the berth at the mooring), or by the autopilot with N again. Down, it is moored: the build's own screen (port.js
   openBuild), where the goods the build needs go over from the hold, and Cast off. Moored is not docked at a port: a save keeps
   the ship flying beside the constructor, as aboard a carrier. (SITE_ID is no plain word: game.atc is a plain object, and
   'constructor' is every object's own.) */
const SITE_ID = 'site-deck';
const siteNear = () => siteBuilding() && len(sub(s.p, game.site.pos)) - game.site.radius <= Co.COL.deliverRange && siteSpeed(game.site) <= 60;
const siteBuilding = () => !!(game.site && game.site.kind == 'site' && game.site.colony && game.site.colony.stage == 'building');
/* the constructor's own frame, as it is drawn: level with its world, its keel towards the ground it builds on */
function siteFrame() {
	const S0 = game.site, w = S0.world, pos = S0.pos, up = w && w.pos ? norm(sub(pos, w.pos)) : [0, 1, 0], f0 = Math.abs(up[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], r = norm(cross(up, f0)), f = cross(r, up);
	return {pos, right: r, up, fwd: f};
}
/* how it moves: with the turning ground, where it holds over a site on a world; still, in space */
const siteVel = at => game.site && game.site.ground ? Fl.frameAt(Sc.worldFrame(game.site.world), at || game.site.pos).v : [0, 0, 0];
/* (a pad is kept for its architect's ship; not in a wing: there is one mooring, and whoever of the wing asks first has it) */
const siteKeep = () => wingOn() ? null : Atc.classOf(baseShip);
const siteAtc = () => { game.atc = game.atc || {}; return Object.prototype.hasOwnProperty.call(game.atc, SITE_ID) ? game.atc[SITE_ID] : (game.atc[SITE_ID] = Atc.make({id: SITE_ID, deck: 'constructor', name: game.site.name}, null, {t: game.t, keep: siteKeep()})) };
const sitePad = n => window.RiftCarriers.padAt('constructor', n, siteFrame());
const siteMine = () => siteBuilding() && game.clearance && game.clearance.port == SITE_ID && game.clearance.pad && !game.clearance.queued ? sitePad(game.clearance.pad) : null;
const siteClear = () => { if (game.clearance && game.clearance.port == SITE_ID) game.clearance = null; if (game.atc && Object.prototype.hasOwnProperty.call(game.atc, SITE_ID)) delete game.atc[SITE_ID]; if (game.ap && game.ap.mode == 'dock') game.ap = null };
/* a pad asked of the constructor's controller: {text, col, cue, fresh (given now), pad} */
function siteAsk() {
	const Cr = window.RiftCarriers, S0 = game.site, cl = game.clearance, cls = Atc.classOf(baseShip);
	if (cl && cl.port == SITE_ID && cl.pad && !cl.queued) { const k = Atc.padKind(cl.size); return {text: 'Constructor: you have ' + Cr.PAD_WORD[k] + ' ' + cl.pad + '.', col: '#9fb0cc', cue: 'tick', fresh: false, pad: cl.pad} }
	const C = siteAtc(); C.keep = siteKeep(); const r = Atc.request(C, 'me', cls, game.t);
	if (r.why == 'size') return {text: 'Constructor: no pad for a capital ship. Its mooring takes a Large or an X-Large hull, its auxiliary pads Medium ships and smaller.', col: '#f2a33a', cue: 'refused', fresh: false};
	if (r.queued) { game.clearance = {port: SITE_ID, queued: r.queued, of: r.of}; return {text: 'Constructor: every pad that takes your ship is taken. You are ' + ord(r.queued) + ' in the queue.', col: '#6cc9e8', cue: 'clearance', fresh: false} }
	const kind = Atc.padKind(r.size); game.clearance = {port: SITE_ID, pad: r.pad, size: r.size, until: r.until}; game.tgt = S0;   /* (targeted: its card says how the ship stands to the pad) */
	return {text: 'Constructor: clearance granted, ' + Cr.PAD_WORD[kind] + ' ' + r.pad + '. ' + (kind == 'main' ? 'Lay her alongside the mooring, under ' : 'Set down inside the ring, under ') + Cr.DOCK.speed + ' m/s.', col: '#7fd1a8', cue: 'clearance', fresh: true, pad: r.pad};
}
/* each step with a pad given: is the ship down on it? Its speed is against the constructor's own (the ground's, over a site) */
function siteStep() {
	if (!siteBuilding()) { if (game.clearance && game.clearance.port == SITE_ID) siteClear(); return }
	if (game.docked || game.landed) { game.site.touch = null; return }
	const pad = siteMine(); if (!pad) { game.site.touch = null; return }
	const B = R.basis(s.q), t = window.RiftCarriers.touch(pad, {p: s.p, v: sub(s.v, siteVel(s.p)), up: B.u, fwd: B.f, length: ship.length}); game.site.touch = t;
	if (t.down) siteAboard(pad);
}
function siteAboard(pad) {
	const Cr = window.RiftCarriers;
	cloakDown(); game.docked = true; game.moored = true; s.v = siteVel(s.p); s.w = [0, 0, 0]; game.ap = null; fit.o2 = fit.o2Max;
	Atc.docked(siteAtc(), 'me'); if (game.clearance) game.clearance.until = Infinity; game.site.pad = pad.n; game.site.touch = null;
	Snd.cue('docked'); Snd.update({main: 0, rcs: 0, speed: 0, cruise: 0, strain: 0, conscious: true, docked: true});
	say((pad.kind == 'main' ? 'Alongside the mooring' : 'Down on ' + Cr.PAD_WORD[pad.kind] + ' ' + pad.n) + ': the clamps lock. Moored to the constructor.', '#7fd1a8'); persist(); openBuild();
}
/* cast off: lifted off the pad it came down on (from the mooring, out to the side it lies on), nose as the constructor's */
function siteLaunch(text) {
	const S0 = game.site, F0 = S0 ? siteFrame() : null, pad = S0 && S0.pad ? sitePad(S0.pad) : null; game.docked = false; game.moored = false;
	if (Port.isOpen()) Port.close();
	if (pad) { const out = pad.open ? mul(F0.right, dot(sub(pad.pos, F0.pos), F0.right) < 0 ? -1 : 1) : pad.up, v0 = siteVel(s.p); s.p = add(s.p, mul(out, Math.max(120, ship.length * 0.35))); s.v = add(v0, mul(out, 12)); s.q = Sc.lookRotation(F0.fwd, F0.up) }
	s.w = [0, 0, 0]; if (S0) { if (Object.prototype.hasOwnProperty.call(game.atc || {}, SITE_ID)) Atc.release(siteAtc(), 'me'); S0.pad = null; S0.touch = null }
	if (game.clearance && game.clearance.port == SITE_ID) game.clearance = null;
	game.throttle = 0; game.tgt = null; say(text || 'Cast off from the constructor. Fly safe.'); Snd.cue('launch'); persist(); hud.focus();
}
/* moored, the days go on: a build that ended while the ship lay there (the haulers finished it, or its time ran out) casts it off */
function siteMoored() { if (game.moored && !siteBuilding()) { const c = game.site && game.site.colony; siteLaunch(c && c.stage == 'done' ? 'The port is built: the constructor casts you off.' : 'The constructor has gone: you are flying free.'); siteClear() } }
/* the build's screen, moored to the constructor (port.js openBuild) */
function openBuild() {
	const S0 = game.site, c = S0.colony, pad = S0.pad ? sitePad(S0.pad) : null;
	Port.openBuild({build: true, P: game.P, ship, star: game.star, get day() { return game.day }, get colony() { return S0.colony }, guest: siteGuest() ? siteOwner() : null, stationName: game.site.name, world: game.site.world ? pname(game.site.world) : c.world, ground: !!game.site.ground,
		padWord: pad ? (pad.kind == 'main' ? 'the mooring' : window.RiftCarriers.PAD_WORD[pad.kind] + ' ' + pad.n) : '', carrier: game.cs && !game.cs.guest && !siteGuest() ? game.cs.name : null,
		give: () => { const g = siteGive(); if (g.ok) persist(); if (g.done) siteBuilt(); return g },
		say: (t, col) => say(t, col), cue: k => Snd.cue(k), onMenu: () => RG.pause(), onChange: () => persist(), onLaunch: () => siteLaunch()});
}
/* the day's turn for colonies: haulers, finished builds, lapses */
/* ---------------- (the owner, 2026-12-26) the clock: travel.js CLOCK ----------------
   The day runs on with play, a minute of play an hour, docked or flying; at each midnight the day's turn is taken (what a jump's
   arrival always did: insurance, missions, colonies, the assaults' news); the port's screens are told each minute. A wing's guest
   keeps the host's day (wingState), and runs on from it. */
function clockStep(dt) {
	if (!game.P || game.lostForGood) return;
	const d0 = game.day, m0 = Math.floor(d0 * 1440); game.day += dt * T.CLOCK.rate / 86400;
	if (Math.floor(game.day) > Math.floor(d0)) dayTurn(d0);
	if (Math.floor(game.day * 1440) != m0 && Port.isOpen() && Port.clock) Port.clock(game.day);
	carrierMoveStep(); siteMoored();
}
/* a day's turn, once for each day (a wing's guest, set to its host's clock, may see a midnight twice) */
function dayTurn(d0) { const d = Math.floor(game.day); if (!scene || apart() || (game.turned != null && d <= game.turned)) return; game.turned = d; settle(); colonyTurn(); carrierMarketTurn(); asReport(d0); if (!game.docked) say(T.clock(game.day).text, '#9fb0cc') }
/* the time a jump, a lane leg, a crossing or a phase takes. (The owner, 2026-12-26: "For sessions with guests, the clock doesn't
   shift whenever they jump, only when the host does. This is to simplify the formula before true online play and server support
   is implemented.") A wing's guest's own travel adds nothing: its clock is its host's (wingFromHost) */
/* the day a world's turning is reckoned from: the day the scene was built for (a world turns with the seconds of play, game.t;
   the clock's running day must not turn it too: its ports on the ground would run away from a ship setting down) */
const spinDay = () => scene && scene.day != null ? scene.day : game.day || 0;
function travelTime(days) { if (wingGuest()) return; game.day += days }
function colonyTurn() { for (const n of Co.turn(game.P, game.day)) { say(n.text, n.ok ? '#7fd1a8' : '#e5484d'); Snd.cue(n.ok ? 'clearance' : 'warning') } site() }
/* ---------------- outfitting in flight: arrival, languages, scanners ---------------- */
/* a populated system's nav beacon, near its main planet on the sunward side */
function beaconAt() {
	game.beacon = null;
	const pw = game.port ? game.port.world : ((game.ports || []).find(q => q.colony) || {}).world;   /* (0.5.1: a colony's port on the ground keeps a beacon too) */
	if (!pw || !scene) return;
	const w = scene.bodies.find(b => b.kind == 'planet' && b.name == pw) || scene.bodies.find(b => b.kind == 'planet'); if (!w) return;
	const sun = scene.bodies[0], d = norm(sub(sun.pos, w.pos));
	game.beacon = {kind: 'beacon', name: 'Nav beacon · ' + w.name, pos: add(w.pos, mul(d, w.radius * 8)), radius: 30, world: w, dir: d};
}
const navWorks = () => ship.utility.nav && M.works(fit, 'sensors') && M.works(fit, 'power');
/* where a ship comes out of hyperspace: the nav beacon, if it can find one; otherwise near the star, a safe way off */
function arrivalPoint() {
	if (game.beacon && navWorks()) {
		const b = game.beacon, p = add(b.pos, mul(b.dir, 3000)), f = norm(sub(b.world.pos, p));
		if (game.P && X.chartSystem(game.P, game.star, game.day, {wild: false})) say('System data from the nav beacon: ' + G.system(game.star).planets.length + ' planets charted', '#6cc9e8');
		game.sweep = 0;
		return {p, q: Sc.lookRotation(f, Math.abs(f[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])};
	}
	if (game.port && !ship.utility.nav) say('No nav beacon receiver: out near the star', '#9fb0cc');
	else if (game.port) say('Nav beacon not found (sensors down): out near the star', '#f2a33a');
	return Sc.arrival(scene);
}
/* comms from a faction: plain if you understand them, garbled if not */
function talk(fid, text, col) {
	if (!fid || O.understands(game.P, ship, fid)) { say(text, col); return }
	say(O.garble(text, fid) + ' [' + O.langName(O.langOf(fid)) + ', untranslated]', '#9fb0cc');
}
/* a ship hails you as it attacks */
const HAILS = {marshal: ['Interstellar Marshals. Your record precedes you: cut your drive and stand by.', 'Marshals. There is nowhere in this galaxy you can run from us.', 'Wanted pilot: by the Marshals\' warrant, stand down.'], pirate: ['Cut your engines and dump your cargo.', 'Nice ship. It\'s ours now.', 'Nobody\'s coming for you out here.'], patrol: ['You are wanted. Power down and submit.', 'Wanted vessel: you are ordered to stand down.'], navy: ['Enemy contact. Engaging.', 'You picked the wrong side, pilot.'], sentinel: []};
function hail(n) {
	const L = HAILS[n.role]; if (!L || !L.length) return;
	talk(n.role == 'marshal' ? null : n.faction, n.name + ': ' + L[Math.floor(Math.random() * L.length)], '#e5484d');
}
/* bounties on NPCs: pirates always, a few others; in the space's coin */
function wantedFor(n, k) {
	const o = game.own && game.own.owner ? F.byId(game.own.owner) : F.byId(game.P.origin), code = o && o.kind == 'major' ? o.currency.code : F.byId(game.P.origin).currency.code;
	return {code, amount: Math.round(Math.max(200, (n.ship.priceSU ? n.ship.priceSU[0] : 50000) * 0.01 * k) * E.rate(code, game.day))};
}
/* ---------------- (0.9.83) what a targeted ship tells you (manifest.js) ---------------- */
/* who is aboard a ship: the same people for everyone who looks, made when first asked */
const paxOf = n => n.member != null ? (n.about ? n.about.pax : []) : n.pax || (n.pax = Mf.passengers(n.ship, n.role, n.id + ':' + (n.ship.id || '') + ':' + game.star.id, wantedFor(n, 0).code));
/* a target's name as the pilot knows it: a ship not yet identified has none */
function tname(x) { return x && x.kind == 'ship' && x.cs && !Mf.tier(stanceOf(x), x).detail ? 'an unidentified ship' : pname(x) }
/* the manifest's tab: cargo, or passengers */
function manifestTab() { game.manTab = game.manTab == 'pax' ? 'cargo' : 'pax'; Snd.cue('tick') }
/* is the targeted ship inside the targeting circle (round the nose)? */
const inCircle = n => Math.acos(Math.max(-1, Math.min(1, dot(Fl.forward(s), norm(sub(n.s.p, s.p)))))) <= Mf.cone(fovNow());
function scanned(n) {
	n.scanned = {warrant: !!ship.utility.warrant, manifest: !!ship.utility.manifest}; n.known = true;   /* (0.9.83: an active scan identifies it too) */
	if (n.scanned.manifest) { const px = paxOf(n), w = px.filter(p => p.wanted).length; if (px.length) say('Passengers, ' + n.name + ': ' + px.length + (w ? ' · ' + w + ' wanted' : ''), w ? '#f2d36a' : '#9fb0cc') }
	if (n.scanned.warrant) say('Warrant scan, ' + n.name + ': ' + (n.wanted ? 'WANTED, ' + n.wanted.amount.toLocaleString('en') + ' ' + n.wanted.code : 'clean'), n.wanted ? '#f2d36a' : '#9fb0cc');
	if (n.scanned.manifest) { const by = {}; for (const g of n.cargo || []) by[g] = (by[g] || 0) + 1; say('Manifest, ' + n.name + ': ' + (Object.keys(by).length ? Object.entries(by).map(([g, t]) => t + ' t ' + g).join(', ') : 'empty hold'), '#9fb0cc') }
	Snd.cue('chart');
}
/* ---------------- proximity safety, and wormholes ---------------- */
/* a ship or a canister below a world's surface comes to rest on it (canisters) or is held off it (NPCs: the safety) */
function holdOff(x) {
	for (const b of scene.bodies) {
		const ground = b.kind == 'planet' && !b.atmo && len(sub(x.p, b.pos)) < b.radius + Te.bound(b) + 400 ? Sc.groundAt(scene, b, x.p, game.t) : null;   /* (over the terrain) */
		const lim = ground ? b.radius + ground.h + Sc.SAFE.ground : Sc.safeDist(b), d = sub(x.p, b.pos), L = len(d); if (L >= lim) continue; const n = mul(d, 1 / (L || 1)), vn = dot(x.v, n); x.p = add(b.pos, mul(n, lim)); if (vn < 0) x.v = sub(x.v, mul(n, vn))
	}
}
function restOnGround(c) {
	for (const b of scene.bodies) {
		if (b.kind != 'planet') continue;
		const d = sub(c.p, b.pos), L = len(d), air = b.atmo || (b.src && b.src.gas); if (L >= b.radius + (air ? 2 : Te.bound(b) + 2)) continue;
		/* (L4.4) an airless world's: on the ground itself, hill, valley or pit, and turning with it (it was the world's bare radius,
		   so what lay on low ground hung in the air over it, and what lay on high ground sank) */
		const n = mul(d, 1 / (L || 1)), lim = b.radius + 2 + (air ? 0 : Sc.groundAt(scene, b, c.p, game.t).h); if (L >= lim) continue;
		c.p = add(b.pos, mul(n, lim)); c.v = air ? [0, 0, 0] : Fl.frameAt(Sc.worldFrame(b), c.p).v; c.pos = c.p;
	}
}
/* ---------------- fuel (0.9.1, fuel.js) ---------------- */
const fuelCap = () => ship.cells || 1, fuelFrac = () => Math.max(0, Math.min(1, game.fuelU / fuelCap()));
const jumpRange = () => T.rangeIn(Fu.range(ship, game.P, game.fuelU), game.star, ship.phaser && M.works(fit, 'power'));   /* (in the Rift the phaser carries a jump three times as far: travel.js WORM) */
const cellsWord = u => { const r = Math.round(u * 10) / 10; return r + (r == 1 ? ' cell' : ' cells') };
/* Fuel from the hold into the tanks: whole units, never back */
function tankFromHold() {
	const have = (game.P.cargo && game.P.cargo.Fuel) || 0;
	if (!have) { say('No Fuel in the hold: buy it at a market, or refine it (the refinery\'s fuel mode)', '#f2a33a'); Snd.cue('refused'); return 0 }
	const r = Fu.transfer(game.P, game.fuelU, fuelCap());
	if (!r.moved) { say('The fuel tanks are full', '#9fb0cc'); return 0 }
	game.fuelU = r.fuelU; say('Fuel: ' + r.moved + ' t from the hold into the tanks · ' + cellsWord(game.fuelU) + ' of ' + fuelCap(), '#7fd1a8'); Snd.cue('scoop'); persist(); return r.moved;
}
function toggleRefineFuel() {
	if (!ship.refinery) { say('No refinery fitted', '#f2a33a'); Snd.cue('refused'); return }
	game.P.refineFuel = !game.P.refineFuel;
	say(game.P.refineFuel ? 'Refinery: fuel mode. Water ice and Coal make Fuel (2 t to a unit), mined or from the hold' : 'Refinery: ore mode. Ore makes its own goods', '#c9a46a'); Snd.cue('tick');
}
/* each frame in flight: the weight's hold on handling; a hydrogen scoop near a star, and the star's heat; a refinery in
   fuel mode working the hold's Water and Coal */
function fuelStep(dt) {
	if (game.fuelU > fuelCap()) game.fuelU = fuelCap();
	s.load = Fu.handling(ship, game.P, game.fuelU);
	let fill = 0, idle = false;
	if (scene && game.pcs) for (const b of scene.bodies) { if (b.kind != 'star') continue;
		/* (the owner, 2026-12-25) a scoop gathers only in cruise: in normal space the ship is told so, once each time it comes near */
		const rate = M.works(fit, 'power') ? ship.scoop : 0, f = Fu.star(b, len(sub(s.p, b.pos)), game.cruise.on ? rate : 0);
		if (f.heat) game.pcs.heat += f.heat * dt;
		if (f.can && rate && !game.cruise.on) idle = true;
		fill += f.fill }
	if (idle) { if (!game.scoopTold && game.fuelU < fuelCap() - 1e-6) { game.scoopTold = true; say(tr('Hydrogen scoop: it gathers only in cruise ({k})', {k: keyOf('cruise')}), '#f2a33a') } } else game.scoopTold = false;
	const was = game.scooping; game.scooping = 0;
	if (fill > 0 && game.fuelU < fuelCap() - 1e-6) {
		game.scooping = fill; game.fuelU = Math.min(fuelCap(), game.fuelU + fill * dt);
		if (!was) say('Hydrogen scoop: filling the fuel cells · ' + cellsWord(game.fuelU) + ' of ' + fuelCap(), '#7fd1a8');
		if (game.fuelU >= fuelCap() - 1e-6) { say('Fuel cells full', '#7fd1a8'); Snd.cue('clearance') }
	}
	if (game.P.refineFuel && ship.refinery && !game.docked) {
		const o = Fu.holdOre(game.P, dt, ship.refinery);
		if (o) { const r = Mi.refine(game.P, 'Fuel', o.t * Fu.FUEL.ratio, ship.refinery, ship.cargo);
			if (!r.ok) { game.P.cargo[o.good] = Math.round(((game.P.cargo[o.good] || 0) + o.t) * 100) / 100; game.P.refineFuel = false; say('Refinery bins full: fuel mode stopped (empty a bin at a port)', '#f2a33a') }
			else for (const g of r.made) say('Refined: 1 t Fuel to the hold (from ' + o.good + ')', '#7fd1a8') }
	}
}
function safety() {
	for (const b of scene.bodies) {
		/* with the gear down over ground that can be landed on, the safety lets go: contact decides (touch) */
		if (game.gear && b.kind == 'planet' && !b.atmo && Ld.landable(b.src).ok) continue;
		/* airless ground: held 300 m over the terrain itself (terrain.js), not the world's radius */
		const ground = b.kind == 'planet' && !b.atmo && len(sub(s.p, b.pos)) < b.radius + Te.bound(b) + 400 ? Sc.groundAt(scene, b, s.p, game.t) : null;
		const lim = ground ? b.radius + ground.h + Sc.SAFE.ground : Sc.safeDist(b), d = sub(s.p, b.pos), L = len(d); if (L >= lim) continue;
		const n = mul(d, 1 / (L || 1)), vn = dot(s.v, n);
		s.p = add(b.pos, mul(n, lim));
		if (vn < 0) s.v = sub(s.v, mul(n, vn));
		if (!game.saidSafe || game.t - game.saidSafe > 6) { game.saidSafe = game.t; say('Proximity safety: holding off ' + pname(b) + (b.bh ? ' (a black hole)' : b.kind == 'star' ? '' : b.atmo ? ': its atmosphere' : !Ld.landable(b.src).ok ? ': ' + Ld.landable(b.src).why.toLowerCase() : ': lower the landing gear (L) to land'), '#f2a33a'); Snd.cue('warning') }
	}
}
/* (M6.1) a black hole's disc lies near its system's plane, tilted 12 to 28 degrees by its own seed (the same every visit);
   the light is bent round it where a graphics card draws (not a software renderer, low quality or low power; ?lens=0 or 1
   says otherwise, for the tests) */
function holeAxis(b) { if (!b.axis) { const r = G.rng(G.hashStr('holeaxis:' + game.star.id)), t = (12 + 16 * r()) * Math.PI / 180, a = r() * 2 * Math.PI; b.axis = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)] } return b.axis }
const holeLens = () => Q.get('lens') != null ? Q.get('lens') == '1' && R.kind == 'webgl' : R.kind == 'webgl' && !R.software && quality != 'low' && !lowPower();
const PHASE = {range: 2.5e6, charge: 8};
/* within reach of a black hole's throat: 2,500 km, or (the Maw) a little past the safety's hold */
const phaseRange = b => Math.max(PHASE.range, Sc.bhSafe(b) * 1.25);
/* where the black hole here leads, for its target card */
function holeTo() { const l = phaseLaneNow(), w = l ? null : chartedNow(), o = l || w ? null : T.across(game.star); return l ? 'Phase lane, to ' + l.name : w ? Story.text('story.way.card', {name: w.name}) : o ? (o.rift ? 'Into the Rift, to ' : 'Home, to ') + o.name : 'Nobody can say where to' }
/* J near a black hole: phase through its wormhole, if the ship carries a dimensional phaser */
function requestPhase(b) {
	if (!ship.phaser) { say('A black hole\'s wormhole needs an alien dimensional phaser. Their blueprints lie in ruins.', '#f2a33a'); Snd.cue('refused'); return true }
	if (!M.works(fit, 'power')) { say('The phaser needs power', '#e5484d'); Snd.cue('refused'); return true }
	const d = len(sub(s.p, b.pos)); if (d > phaseRange(b)) { say('Phase within ' + H.fmtDist(phaseRange(b)) + ' of ' + b.name + ' (' + H.fmtDist(d) + ' now)', '#f2a33a'); Snd.cue('refused'); return true }
	shutHatch('the phase');
	game.jump = {phase: true, leg: {star: {name: 'somewhere'}, kind: 'phase', d: 0}, charge: PHASE.charge, tunnel: null, cost: 0};
	const lane = phaseLaneNow(), way = lane ? null : chartedNow(), over = lane ? null : T.across(game.star);
	say('Dimensional phaser: charging. ' + (lane ? 'Along the phase lane to ' + lane.name + '.' : way ? Story.text('story.way', {name: way.name}) : game.star.heart ? (game.star.rift ? 'The Maw leads home.' : 'The Maw leads into the Rift.') : over ? (game.star.rift ? 'This wormhole leads home, to ' + over.name + '.' : 'This wormhole leads into the Rift, to ' + over.name + '.') : 'Where the wormhole leads, nobody can say.'), '#c9a0ff'); Snd.cue('charge');
	return true;
}
/* out of the wormhole: a random star, anywhere the galaxy has stars (by its own density) */
/* the phase lane plotted from here, if there is one and it still holds */
const phaseLaneNow = () => { const r = game.route, l = r && r.ok && r.legs[0]; return l && l.kind == 'phase' && T.phaseLane(game.star, l.star).ok ? l.star : null };
/* (ending.js) where a black hole of the Core leads by the Steward's chart, for a pilot who has it; not on a route that crosses here into the
   Rift */
const chartedNow = () => { const r = game.route, l = r && r.ok && r.legs[0]; return l && l.kind == 'cross' ? null : T.charted(game.star) };
/* out of the wormhole (2026-12-26, plan Part 10): along a phase lane plotted in the Rift, to its black hole; else across, to the
   matching place in the other galaxy (the same star every time); the Maw to the Maw */
function phaseOut() {
	const lane = phaseLaneNow(), cross = !!game.star.heart && !lane, wasRift = !!game.star.rift;
	let to = lane || chartedNow() || T.across(game.star);
	if (!to) { const s0 = G.sampleGalaxy(1, Math.floor(Math.random() * 1e9))[0]; for (let R0 = 1; !to && R0 < 200; R0 *= 2) to = G.starsNear(s0.x, s0.y, s0.z, R0).find(x => x.kind == 'star' && x.id != game.star.id) }   /* (none found: anywhere, as it was) */
	const d0 = game.day; game.jump = null; travelTime(T.WORM.days);
	enterSystem(to);
	const p = arrivalPoint(); s.p = p.p; s.q = p.q; s.v = [0, 0, 0]; s.w = [0, 0, 0];
	/* (a route that goes on from here, through the Rift: plan Part 10, item 4) its crossing or phase is flown: the rest stands */
	const R9 = game.route, L9 = R9 && R9.ok && R9.legs[0], on9 = L9 && (L9.kind == 'cross' || L9.kind == 'phase') && L9.star.id == to.id && R9.legs.length > 1;
	game.cruise = {on: false, v: 0, charge: 0}; game.throttle = 0; game.route = on9 ? (R9.legs.shift(), R9) : null; if (map) map.route = game.route;
	settle(); colonyTurn(); populate(); asReport(d0);
	const home = Math.hypot(to.x - game.home.star.x, to.y - game.home.star.y, to.z - game.home.star.z);
	if (cross && to.rift) {
		const R0 = game.P.rift = game.P.rift || {first: null, crossings: 0}; R0.crossings++; storyTell({t: 'cross'});
		if (R0.first == null) { R0.first = Math.floor(game.day); say('The Rift. The galaxy, turned over: every star you know, upside down, its worlds grown over with strange life or laid waste. What crews the ships here attacks everything.', '#c9a0ff') }
		say('Through the Maw, into the Rift. The anchorage here at the Maw is a haven: fuel, repairs and trade. Out there, about 1,600 more lie scattered, far apart; nothing else is safe but what you build. The Maw leads home.', '#c9a0ff'); Snd.cue('arrive');
	} else if (cross) { say('Through the Maw: home, at the heart of the galaxy', '#c9a0ff'); Snd.cue('arrive') }
	else if (!wasRift && to.rift) { const R0 = game.P.rift = game.P.rift || {first: null, crossings: 0}; R0.crossings++; if (R0.first == null) { R0.first = Math.floor(game.day); say('The Rift. The galaxy, turned over: every star you know, upside down, its worlds grown over with strange life or laid waste. What crews the ships here attacks everything.', '#c9a0ff') }
		say('Through the wormhole, into the Rift: ' + to.name + ', ' + Math.round(Math.hypot(to.x, to.y, to.z)) + ' pc from its Maw. A black hole here leads back to the matching place at home; from one, a phase reaches another within ' + T.WORM.reach + ' pc.', '#c9a0ff') }
	else if (lane && to.rift) say('Along the phase lane: ' + to.name + ' (the Rift), ' + Math.round(Math.hypot(to.x, to.y, to.z)) + ' pc from the Maw', '#c9a0ff');
	else say('Through the wormhole: ' + to.name + (to.rift ? ' (the Rift)' : '') + ', ' + Math.round(Math.hypot(to.x, to.y, to.z)) + ' pc from the galaxy\'s centre' + (to.rift ? '' : ', ' + Math.round(home) + ' pc from home'), '#c9a0ff'); if (!cross) Snd.cue('arrive');
	persist();
	if (game.route) { const l = game.route.legs[0]; say('Next: ' + l.star.name + (l.kind == 'cross' ? ' (across, at the black hole here)' : l.kind == 'phase' ? ' (a phase, at the black hole here)' : '') + ' (' + game.route.legs.length + ' to go)', '#6cc9e8') }
}
/* ---------------- mining ---------------- */
function mine(dt) {
	/* the site you're at: its asteroids, the same every visit */
	/* (the nearest site within 25 km; a hotspot's minerals are there whether or not you can see it) */
	/* (L3.2) in a ring: its asteroids all round you, wherever you are in its bands (not only at its site) */
	const rf = game.duel ? null : game.fields.find(x => x.ring && !x.hotspot && Rg.sheetDist(x.ring, s.p) < RINGROCKS.reach);
	if (rf) {
		if (game.field != rf) { game.field = rf; game.rocks = []; game.rocksAt = null; game.hotHere = null; say('In ' + rf.name + ': a ' + Mi.KINDS[rf.fieldKind].name + ', ' + STREWN[rf.ring.density] + '. Its asteroids can be mined anywhere in its bands', '#c9a46a') }
		if (!game.rocksAt || len(sub(s.p, game.rocksAt)) > RINGROCKS.step) ringRocks(rf);
		const h = rf.ring.hotspots.find(x => len(sub(x.pos, s.p)) < x.radius), hid = h ? h.id : null;
		if (hid != game.hotHere) { game.hotHere = hid; if (h && seesHot()) say('Mineral hotspot: ' + h.good + ', in ' + rf.name + ' (the prospecting array marks it)', '#c9a46a') }
	}
	const f = rf || game.duel ? null : game.fields.filter(x => !x.ring && len(sub(x.pos, s.p)) < 25000).sort((a, b) => len(sub(a.pos, s.p)) - len(sub(b.pos, s.p)))[0];
	if (!rf && f && game.field != f) { game.field = f; game.rocks = clearOfPort(Mi.rocks(f, game.P.mined)); for (const r of game.rocks) rockMesh(r); if (f.hidden) { if (seesSites() && !charted(f)) { (game.P.charted = game.P.charted || {})[f.id] = 1; say('Charted ' + f.name + ': a dense ' + Mi.KINDS[f.fieldKind].name + ' site your resource scanner found, its asteroids rich', '#c9a46a'); Snd.cue('chart') } else if (charted(f)) say('Mining site: ' + f.name + ', ' + Mi.KINDS[f.fieldKind].name + ' (charted)', '#c9a46a') }
		else if (!f.hotspot) say('Mining site: ' + f.name + ', ' + Mi.KINDS[f.fieldKind].name, '#c9a46a'); else if (seesHot()) say('Mineral hotspot: ' + f.hotspot.good + ', in ' + f.name.split(' · ')[1] + ' (the prospecting array marks it)', '#c9a46a') }
	else if (!rf && !f && game.field && !game.duel) { game.field = null; game.rocks = []; game.rocksAt = null; game.hotHere = null }
	if (!game.rocks.length) return;
	/* bumping into rocks */
	/* (0.5.0: duel.js rockBump: the damage, from the speed, goes through shields and hull; for every ship near) */
	for (const r of game.rocks) {
		const b = Du.shipRock(s, ship.length, r); if (b && b.dmg > 0) { say('Collision with an asteroid at ' + Math.round(b.impact) + ' m/s', '#f2a33a'); Snd.cue('collide', b.impact, atOf(add(s.p, mul(norm(sub(r.pos, s.p)), s.radius)), [0, 0, 0])); bumped(b.impact, 1, 'a collision with an asteroid') }
	}
	for (const n of game.npcs) {
		if (n.cs.dead || n.remote || n.role == 'depot' || n.role == 'turret' || n.warden || len(sub(n.s.p, game.rocksAt || game.field.pos || s.p)) > 40000) continue;
		for (const r of game.rocks) { if (Math.abs(r.pos[0] - n.s.p[0]) > r.radius + n.s.radius) continue; const b = Du.shipRock(n.s, n.ship.length, r); if (b && b.dmg > 0) { C.damage(n.cs, b.dmg, 'ram', game.t); n.pos = n.s.p; if (n.cs.dead) destroyed(n, false) } }
	}
	/* the resource scanner: a targeted asteroid within 3 km, for 3 s */
	const Tg = curTarget();
	if (Tg && Tg.kind == 'asteroid' && !Tg.prospected && ship.utility.prospector && M.works(fit, 'sensors')) {
		if (len(sub(s.p, Tg.pos)) < Mi.MINE.scanRange) { Tg.scanT = (Tg.scanT || 0) + dt; if (Tg.scanT >= Mi.MINE.scanTime) { Tg.prospected = true; say('Prospected ' + Tg.name + ': ' + comp(Tg) + ' · ' + Tg.left + ' t left', '#c9a46a'); Snd.cue('chart') } }
		else Tg.scanT = 0;
	}
}
/* (L3.2) the ring's asteroids round the ship; those already loaded are kept as they are (hits, scans, targets) */
function ringRocks(f) {
	const old = {}; for (const r of game.rocks) old[r.id] = r;   /* (Map here is the star map's module) */
	game.rocksAt = s.p.slice(); game.rocks = clearOfPort(Rg.rocksAround(f.ring, s.p, RINGROCKS.radius, game.P.mined)).map(r => old[r.id] || r);
	for (const r of game.rocks) if (!r.mesh) rockMesh(r);
}
const comp = r => Object.entries(r.comp).sort((a, b) => b[1] - a[1]).map(([g, k]) => g + ' ' + Math.round(k * 100) + '%').join(', ');
function rockMesh(r) { const k = 'rock:' + r.radius + ':' + r.shape + ':' + game.field.fieldKind; r.mesh = k; if (!game.npcMeshes.has(k)) { game.npcMeshes.add(k); R.upload(k, Me.rock(r.radius, 11 + r.shape * 17 + r.radius, game.field.fieldKind)) } }
/* ---------------- exploration ---------------- */
const pname = b => b.kind == 'planet' ? X.nameOf(game.P, game.star.id, b.name) : b.name;
const TYPE = {EarthLike: 'Earth-like', Gas: 'gas giant'};
function explore(dt, cruising) {
	const P = game.P, sensors = M.works(fit, 'sensors') && M.works(fit, 'power'), carto = sensors && ship.utility.carto;
	/* the sweep: chart the system */
	if (game.sweep > 0 && carto) {
		game.sweep -= dt;
		if (game.sweep <= 0) {
			game.sweep = 0;
			const wild = !game.ports.length, isNew = X.chartSystem(P, game.star, game.day, {wild});
			/* (0.9.13) a wild system: the bodies within the sensor's reach (an A sensor's: all of them) */
			const got = wild ? X.see(P, game.star, X.inReach(scene, game.fields, s.p, ship.carto || 'C')) : null;
			if (isNew || (got && got.length)) {
				const names = new Set(got || []), pl = G.system(game.star).planets.filter(p => !wild || names.has(p.name)), by = {};
				for (const p of pl) by[TYPE[p.type] || p.type] = (by[TYPE[p.type] || p.type] || 0) + 1;
				say('System charted' + (wild && ship.carto != 'A' ? ' within ' + X.EXPLORE.reach[ship.carto || 'C'] + ' AU' : '') + ': ' + (pl.length ? Object.entries(by).map(([k, n]) => n + ' ' + k).join(', ') : 'no planets'), '#6cc9e8'); Snd.cue('chart');
			}
		}
	}
	/* (0.9.13) a wild system's bodies found by flying within reach (checked each second), or by a long sweep: holding
	   still for 30 s reaches twice as far, once from each place */
	if (carto && !game.sweep && game.P && X.isCharted(P, game.star.id) && !game.ports.length && X.seenOf(P, game.star.id) != 'all') {
		const g = ship.carto || 'C';
		if (game.t - game.reachT >= 1) { game.reachT = game.t; foundSay(X.see(P, game.star, X.inReach(scene, game.fields, s.p, g)), 'Found') }
		const still = !cruising && !game.landed && !game.docked && len(s.v) < X.EXPLORE.still && g != 'A' && !(game.longAt && len(sub(s.p, game.longAt)) < X.reachOf(g) / 4);
		if (still) {
			game.longT += dt;
			if (game.longT >= X.EXPLORE.longSweep) {
				game.longT = 0; game.longAt = s.p.slice();
				const got = X.see(P, game.star, X.inReach(scene, game.fields, s.p, g, X.EXPLORE.longK));
				if (got.length) foundSay(got, 'Long sweep'); else say('Long sweep: nothing more within ' + X.EXPLORE.reach[g] * X.EXPLORE.longK + ' AU', '#9fb0cc');
				Snd.cue('chart');
			}
		} else game.longT = 0;
	} else game.longT = 0;
	/* a survey: the targeted planet, within 6 radii */
	const Tg = navTarget();
	if (Tg && Tg.kind == 'planet' && carto && !cruising) {
		const key = X.keyOf(game.star.id, Tg.name), d = len(sub(s.p, Tg.pos));
		if (game.surveyKey != key) { game.surveyKey = key; game.surveyT = 0 }
		if (!X.surveyed(P, game.star.id, Tg.name) && d < Tg.radius * X.EXPLORE.surveyRadii) {
			game.surveyT += dt;
			if (game.surveyT >= X.EXPLORE.survey) surveyed(Tg);
		} else game.surveyT = Math.max(0, game.surveyT - dt * 0.5);
	}
	/* (0.9.83) the passive scan: a targeted ship that is neither of the wing nor friendly, held inside the targeting
	   circle for 4 s, is identified. Let out of the circle, or another target taken, it starts again.
	   The ship is the ship target (curTarget), not the navigation target the survey above reads: since the two were
	   parted, the scanners below had been reading the navigation target, which is never a ship, and so never ran. */
	const Ts = curTarget();
	if (game.idOn && game.idOn != Ts) game.idOn.idT = 0;
	game.idOn = Ts && Ts.kind == 'ship' && Ts.member == null && !Ts.known && !Ts.duel ? Ts : null;
	if (game.idOn && !['friend', 'wing'].includes(stanceOf(Ts)) && Mf.identify(Ts, dt, inCircle(Ts), sensors && (!cruising || !!Ts.cz && Ts.cz.see == 'seen'))) { say('Identified: ' + Ts.name + ' · ' + Ts.ship.size + ' ' + Ts.ship.role, '#6cc9e8'); Snd.cue('chart') }
	/* scanners: a targeted ship within 3 km, for 3 s */
	/* (the owner, 2026-12-29: a ship targeted in cruise tells what one in normal space does, by the same rules) in cruise too,
	   on a ship in cruise that is in sight: within ten seconds of your own flight (cruisers.js SCAN) */
	if (Ts && Ts.kind == 'ship' && Ts.member == null && sensors && (ship.utility.warrant || ship.utility.manifest) && !Ts.scanned) {
		const d = len(sub(s.p, Ts.s.p)), near = cruising ? !!Ts.cz && Ts.cz.see == 'seen' && Kz.scanIn(d, game.cruise.v) : !Ts.cz && d < 3000;
		if (near) { Ts.scanT = (Ts.scanT || 0) + dt; if (Ts.scanT >= Kz.SCAN.secs) scanned(Ts) } else Ts.scanT = 0;
	}
	/* ruins: old sentinels rise to meet you, once a visit */
	if (!cruising) for (const b of scene.bodies) {
		if (b.kind != 'planet' || !b.src.ruins || game.guarded[b.name]) continue;
		if (len(sub(s.p, b.pos)) < b.radius * 25) { game.guarded[b.name] = 1; sentinels(b) }
	}
}
/* (0.9.13) bodies just found, told: their names, a planet by its type (its moons go with it unnamed) */
function foundSay(names, what) {
	if (!names || !names.length) return;
	const pl = G.system(game.star).planets, list = names.map(n => { const p = pl.find(q => q.name == n); return p ? X.nameOf(game.P, game.star.id, n) + ' (' + (TYPE[p.type] || p.type) + ')' : /belt/.test(n) ? n : null }).filter(Boolean);
	if (list.length) say(what + ': ' + list.join(', '), '#6cc9e8');
}
function surveyed(b) {
	const P = game.P, p = b.src, r = X.survey(P, game.star, p, game.port, game.day);
	if (!r.new) return;
	const atmo = p.atmo ? Math.round(p.bars * 10) / 10 + ' bar' : 'no air', facts = [TYPE[p.type] || p.type, p.g.toFixed(2) + ' g', Math.round(p.Ts) + ' K', atmo, 'ESI ' + p.esi.toFixed(2)];
	say('Survey of ' + pname(b) + ': ' + facts.join(' · '), '#6cc9e8');
	if (p.type == 'Wasteland') say(tr('A wasteland: the Riftborn are said to have held this world and ruined it.'), '#c9a0ff');
	say((p.alive ? 'Life! ' : p.life ? 'Traces of life. ' : '') + (p.ruins ? 'Ruins of an earlier people. ' : '') + 'Resources: ' + (p.res || []).slice(0, 4).join(', ') + ' · data worth ' + Math.round(r.value) + ' SU', p.ruins || p.alive ? '#f2d36a' : '#9fb0cc');
	if (r.first) { say('First discovery: ' + pname(b) + ' is credited to you' + (p.alive || p.ruins ? '. Name it at a port\'s cartographers.' : '.'), '#7fd1a8'); Snd.cue('docked') } else Snd.cue('chart');
	X.surveyDone(P, game.star.id, p.name); settle();
	gsSurveyed(p);   /* (L4.2) the survey marks a ruin field on this world, or names the body its builders' waystation is on */
	/* a ruin's cache: artefacts drift up as canisters */
	if (p.ruins) {
		/* a Precursor ruin (in the Rift): their relics, and more often than not one of their blueprints */
		/* (0.7.1: seeded from the ruin, so the same ruin holds the same cache in every save; sites plan, open question 9) */
		const cr = G.rng(G.hashStr('cache:' + game.star.id + ':' + p.name)), pre = !!p.precursor, good = pre ? 'Precursor Relics' : 'Artefacts', k = pre ? 1 + Math.floor(cr() * 3) : 2 + Math.floor(cr() * 3), up = norm(sub(s.p, b.pos)), f = Fl.forward(s);
		for (let i = 0; i < k; i++) game.cans.push(Ca.make(good, add(add(s.p, mul(f, 400 + i * 40)), mul(up, -60)), add(s.v, mul(up, 3)), game.t));
		const bp = pre ? O.precursorFrom(cr) : O.blueprintFrom(cr);
		if (bp && O.learn(P, bp)) say('In the ruin\'s records: a blueprint for ' + (pre ? O.bpName(bp) : bp.id == 'alien' ? 'an alien relay booster (size ' + bp.size + ')' : 'an alien dimensional phaser') + '. An artificer can make it' + (pre ? ', with goods from both sides of the Maw.' : '.'), '#c9a0ff');
		say('The survey marks a cache: ' + k + ' canisters of ' + good + ' drift up ahead. Open the hatch (I) to scoop them.', '#f2d36a');
	}
	persist();
}
/* the old defences: two to four sentinels between you and the ruin */
function sentinels(b) {
	/* (a Precursor ruin's guardians: Riftborn-strong, and a heavier hull) */
	const pre = !!b.src.precursor, k = 2 + Math.floor(Math.random() * 3), hull0 = S.hull(pre ? 'shrike' : 'wisp'), hull = pre ? En.riftborn(hull0) : hull0, toward = norm(sub(b.pos, s.p));
	place([...Array(k)].map((_, i) => ({role: 'sentinel', faction: 'ancients', ship: hull, rift: pre, name: (pre ? 'Guardian ' : 'Sentinel ') + 'αβγδ'[i], where: 'arrival', range: 3000 + i * 400, ai: 'attack'})));
	for (const n of game.npcs.filter(n => n.role == 'sentinel')) n.home = add(s.p, mul(toward, 3000));
	say((pre ? 'Precursor guardians wake around ' : 'Old defences wake around ') + pname(b) + ': ' + k + (pre ? ' guardians' : ' sentinels'), '#e5484d'); Snd.cue('incoming');
}
/* war missions: pay what's done, fail what's late */
function settle() {
	if (game.pro) return;   /* (the test run is handed in at its board; nothing else is owed there) */
	rcCheck();
	game.settledAt = game.t;
	for (const r of Ins.tick(game.P, baseShip, game.P.ship.fit, game.day)) { say(r.text, r.ok ? '#9fb0cc' : '#f2a33a'); if (!r.ok) Snd.cue('warning') }
	for (const r of En.settle(game.P, game.day)) { say(r.text, r.ok ? '#7fd1a8' : '#e5484d'); Snd.cue(r.ok ? 'clearance' : 'warning') }
}
/* the ship is lost: a new one at the last port docked at */
function lost(how) {
	if (game.lostForGood) return;
	if (game.air) return airLost(how);
	if (game.pro) return proLost(how);
	if (!game.duel && Cr.diesForGood(game.P)) { say('Ship destroyed: ' + how, '#e5484d'); hardcoreLost(how); return }   /* (0.5.6: Hardcore) */
	say('Ship destroyed: ' + how, '#e5484d'); Snd.cue('destroyed');
	/* the cargo goes down with her. The insurer (insurance.js) says where you wake up, and in what: the ship as it
	   was if the policy's paid up, or a starter at home if not */
	const S0 = game.star, at = S0.rift ? [0, 0, 0] : [S0.x, S0.y, S0.z];
	ownLost();   /* (L4.6b: low over a world that can be landed on, it lies there for a week) */
	const c = Ins.claim(game.P, baseShip, game.P.ship.fit, at, {start: game.home.star, startHolder: game.home.id, stars: [game.lastPort, ...(game.P.colonies || []).map(k => k.star && T.starAt(k.star.id, k.star.at))].filter(Boolean)}, game.day);
	G.realm('normal');
	if (c.starter) {
		say(c.why == 'uninsured' ? 'Not insured: you start again at ' + game.home.star.name + ' in a starter ship' : 'Insurance: ' + Math.round(c.short).toLocaleString('en-US') + ' ' + c.code + ' short of what the policy is owed. You start again at ' + game.home.star.name + ' in a starter ship, with the starter\'s cover.', '#e5484d');
		/* (0.4.4: a starter ship comes with an Autopilot Computer; the gimballed guns are a new pilot's only) */
		baseShip = S.hull(c.model); game.P.ship.fit = O.starter(baseShip, {gimbal: false}); ship = O.derive(baseShip, game.P.ship.fit); R.upload('ship', Me.ship(ship.length, quality, baseShip));
	} else {
		for (const x of c.changed) say('The exchange changed ' + Math.round(x.amount).toLocaleString('en-US') + ' ' + x.from + ' into ' + Math.round(x.got).toLocaleString('en-US') + ' ' + c.code + ' for your policy', '#9fb0cc');
		say('Insurance: a new ' + ship.name + ', fitted as before' + (c.paid > 0 ? ', once ' + Math.round(c.paid).toLocaleString('en-US') + ' ' + c.code + ' owed was settled' : '') + '.', '#f2a33a');
	}
	vtLost(); twLost();
	if (Ds) { const L = Ds.lose(game.P); for (const x of L) say('The ' + Ds.thing(x.m, x.n) + ' went down with the ship', '#e5484d'); if (L.length) settle() }   /* (distress.js) */
	game.P.cargo = {}; game.P.cost = {}; game.P.combat = C.refill(ship, {hull: 1}); game.cans = [];
	fit = M.fit(ship); arm(); game.fuelU = ship.cells; game.route = null;
	enterSystem(c.star); game.lastPortId = c.portId || T.ORBITAL;
	launch(true);
	if (wingGuest() && game.wing.star != game.star.id) say('Your wing is at ' + (game.wing.starName || 'another system') + ': fly on your own, or Rejoin the wing from the Wing screen', '#6cc9e8');   /* (0.6.1) */
	say((c.starter ? 'A starter ' : 'A new ') + ship.name + ' waits at ' + (st ? st.name : game.star.name) + (c.why == 'exchange' ? ' (the nearest port whose exchange takes ' + c.code + ')' : c.why == 'currency' ? ' (the nearest port trading in ' + c.code + ')' : ''));
	persist();
}
/* the cartographer's charts (L2.2): docking marks the lone surface ports (no port above them) within 5 pc */
const CHARTS = {pc: 5, max: 3000};
function chartsNear() {
	const S0 = game.star, Su = window.RiftSurface; if (!S0 || S0.rift || !Su) return;
	const near = G.inRealm('normal', () => G.starsNear(S0.x, S0.y, S0.z, CHARTS.pc)).filter(x => x.kind == 'star' && !x.rift && !x.heart).slice(0, CHARTS.max);
	let n = 0;
	for (const x of near) { const q = Su.ports(x, null); if (!q.length || T.portFor(x, game.day)) continue; for (const p of q) if (X.find(game.P, x.id, p.id, game.day)) n++ }
	crashCharts();   /* (L4.6) */
	if (n) say('The cartographer\'s charts mark ' + n + (n == 1 ? ' surface outpost' : ' surface outposts') + ' within ' + CHARTS.pc + ' pc, with no port above (the star map shows them)', '#9fb0cc');
}
/* (0.6.2) docking: the system's ships and shots go, unless you host a wing some of which is out in it: then they're
   kept, and run on (update: combat) with your ship out of it, until you launch */
function dockedWorld() {
	game.wingKept = wingKeeper() && (game.npcs.some(n => n.member != null && !n.docked && !n.cs.dead) || farMates().length > 0);   /* (0.6.5: a keeper guest's too) */
	if (game.wingKept) game.shots = game.shots.filter(x => x.owner != 'me'); else { game.npcs = []; game.shots = []; game.booms = [] }
}
function docked() {
	cloakDown();   /* (0.5.9) */
	game.docked = true; portSeen(); s.v = [0, 0, 0]; s.w = [0, 0, 0]; game.ap = null; fit.o2 = fit.o2Max; game.lastPort = game.star; game.portId = game.lastPortId = game.port ? game.port.id : T.ORBITAL; game.dockPort = game.port;
	if (game.port) Atc.docked(atcOf(game.dockedAt == 'drydock' && dryPort() ? dryPort() : game.port), 'me');
	game.P.combat = C.keep(game.pcs); dockedWorld();   /* (0.6.2) */
	if (game.pro) return proDocked();
	dsDeliver(game.portId); rcDeliver(game.port); if (!wingGuest()) ownExpire();
	En.tick(game.P, game.star.id, 0, true); settle(); chartsNear();
	if (Story) { const r9 = Story.docked(game.P, game.port, game.day); Echo.settle(game.P, game.day); r9.forEach(storySay); const g9 = Ed && !wingGuest() ? Ed.greet(game.P, game.port, game.day) : null; if (g9) talk(game.port.owner, g9, '#7fd1a8') }   /* (M6.3: docking at a Precursor anchorage with a lodestone aboard begins the story, once it is open) */
	Snd.cue('docked'); Snd.update({main: 0, rcs: 0, speed: 0, cruise: 0, strain: 0, conscious: true, docked: true});
	persist();
	openPort();
}
/* (M6.3) what happened, told to the story (story.js event); what began or was done is said, and the journal has it */
function storySay(x) {
	const nm = Story.text('story.m.' + x.id), call = Td && Td.call(game.P, x.id, x.what); if (x.id == 'tide') storyWorld(); if (call) say(call, '#c9a0ff');
	if (x.what == 'began') say(Story.text('story.tell.began', {name: nm, text: (Story.journal(game.P).current.find(c => c.id == x.id) || {}).text || ''}), '#c9a0ff');
	else if (x.what == 'done') say(Story.text('story.tell.done', {name: nm}), '#c9a0ff');
	else if (x.what == 'step') say(Story.text('story.tell.step', {name: nm, n: x.n, need: x.need}), '#c9a0ff');
}
function storyTell(ev) { if (!Story || !game.P || game.pro) return []; const r = Echo.tell(game.P, ev, game.day); r.forEach(storySay); return r }
/* the Steward heard (the contact's button at a Precursor anchorage) */
function storyHear() { if (!Story) return []; const r = Story.hear(game.P, game.port, game.day); r.forEach(storySay); if (r.length) persist(); return r }
/* the journal's place steered for: a route plotted to its system from where you are (the star map shows it) */
function storyPlot(id) { const t = Story && ((id && ((Story.journal(game.P) || {current: []}).current.find(c => c.id == id) || {}).place) || Story.target(game.P)), st = t && (t.star == 'heart' ? G.HEART : X.starById(t.star)); if (!st) { say(Story.text('story.noplace'), '#9fb0cc'); return false } plot(st); return true }
/* the journal, for the pause screen (story.js journal): nothing before the story begins */
function storyPause() {
	const j = Story && game.P ? Story.journal(game.P) : null; if (!j) return '';
	return '<h2 id="ovJournal">' + esc(tr('Journal')) + ' · ' + esc(j.title) + ' · ' + esc(j.actName) + '</h2>' + (j.current.map(c => '<p><b>' + esc(c.name) + '</b>: ' + esc(c.text) + '</p>').join('') || (j.wait ? '' : '<p>' + esc(Story.text('story.none')) + '</p>')) + (j.wait ? '<p>' + esc(j.wait) + '</p>' : '');
}
/* (Act I, echoes.js) the story's contacts: a lodestone handed over, the Marshals asked, the port warned, the nearest vault
   asked for (marked, and a route plotted to it). Whether anything came of it */
function storyDo(act, who) {
	const P = game.P; if (!Echo) return false;
	if (act == 'storytell') { if (wingGuest() || !Vt) return false; const r = Vt.choose(P, who, game.day); vtSay(r); return r.events.length > 0 }
	if (act == 'storyset') { if (wingGuest() || !Ed) return false; const r = Ed.choose(P, who, game.day); storyWorld(); vtSay(r); return r.events.length > 0 }   /* (the Lock set: ending.js) */
	if (act == 'storywhere') { const w = Echo.where(P, game.star, game.day); for (const l of w.lines) say(l, '#c9a0ff'); if (w.vault) plot(w.vault.star, true); persist(); return !!w.vault }
	if (act == 'storywarn') { if (wingGuest() || !Echo.nearHere(P, game.star.id)) return false; return nsOver('warn') }
	const r = act == 'stewardread' ? Echo.read(P, game.port, game.day) : act == 'storymarshals' ? Echo.ask(P, game.port, game.day) : []; r.forEach(storySay); if (r.length) persist(); return r.length > 0;
}
/* the near side's Riftborn wing: game.ns, in its system while it is there: {kind: 'riftwing', name, pos, radius, crew (its ships,
   once come near)}. A navigation target. In the pilot's own galaxy only: a wing's guest finds none in the host's */
function nsHere() {
	if (!Echo || !game.P || !s || !st || apart() || game.docked || wingGuest() || !Echo.nearHere(game.P, game.star.id)) return null;
	const pos = Echo.spot(st.c || st.pos, scene.bodies.filter(b => b.kind == 'planet').map(b => ({pos: b.pos, hold: b.radius + Sc.lockAlt(b)})), game.star.id);
	say(Story.text('story.call.near'), '#c9a0ff'); return {kind: 'riftwing', name: Story.text('story.wing'), pos, radius: 60, crew: null};
}
const nsTargets = () => [game.ns, game.rv, game.tw].filter(N => N && !N.crew).concat(game.lk || []);
function nsStep(cruising) {
	if (!game.ns) { if (!Echo || !game.P || !Echo.nearHere(game.P, game.star.id)) return; game.ns = nsHere(); if (!game.ns) return }
	const N = game.ns; if (cruising || game.docked) return;
	if (N.crew && N.crew.every(n => n.cs.dead)) { nsOver('fight'); return }
	if (N.crew && !N.crew.some(n => game.npcs.includes(n))) N.crew = null;   /* (docked meanwhile, or the ship lost: they are back where they were) */
	if (N.crew || len(sub(s.p, N.pos)) > Echo.ACT.spring) return;
	const list = Echo.crew(Math.random); place(list); N.crew = list.filter(n => n.cs); if (!N.crew.length) { N.crew = null; return }
	for (const n of N.crew) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), B = Echo.ACT.back, p = add(N.pos, mul([q * Math.cos(a), q * Math.sin(a), u], B[0] + (B[1] - B[0]) * Math.random())); n.s.p = p; n.pos = n.s.p; n.home = N.pos.slice(); n.s.q = Sc.lookRotation(norm(sub(s.p, p)), [0, 0, 1]) }
	if (game.nav == N) game.nav = null; say(Story.text('story.wing.wakes', {n: N.crew.length}), '#e5484d'); Snd.cue('incoming');
}
function nsOver(how) {
	const r = Echo.settled(game.P, how, game.day); if (!r.line) return false;
	say(r.line, '#7fd1a8'); say(Story.text('story.call.' + how), '#c9a0ff'); r.events.forEach(storySay); if (game.nav == game.ns) game.nav = null; game.ns = null; persist(); return true;
}
function nsCard(Tg, target) { target.kind = Story.text('story.wing'); target.dock = {line1: Story.text('story.wing.card'), line2: Story.text('story.wing.how', {d: H.fmtDist(Echo.ACT.spring)}), col: '#e5484d'} }
if (DEBUG) Object.assign(window.RiftDebug, {nsCard: () => { const o = {}; nsCard(game.ns, o); return o }});
/* (Act II, vaults.js) the vaults and the rival. game.rv: its ships where they wait: {kind: 'rivalwing', name, pos, radius, crew (once
   they attack)}, a navigation target. In the pilot's own galaxy only, as the near side is */
const vtHere = () => !!(Vt && game.P && game.P.story && !game.duel && !game.air && !wingGuest());
function vtSay(r) { for (const l of r.lines) say(l, Story.speaks(l) ? '#c9a0ff' : '#7fd1a8'); r.events.forEach(storySay); if (r.events.length || r.lines.length) persist() }
/* a wing's ships put round a place, facing the pilot */
function wingRound(list, c, back) { for (const n of list) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), p = add(c, mul([q * Math.cos(a), q * Math.sin(a), u], back[0] + (back[1] - back[0]) * Math.random())); n.s.p = p; n.pos = n.s.p; n.home = c.slice(); n.s.q = Sc.lookRotation(norm(sub(s.p, p)), [0, 0, 1]) } }
function vtCrew(N) {
	const list = Vt.crew(game.P, game.star.id, Math.random); place(list); N.crew = list.filter(n => n.cs); if (!N.crew.length) { N.crew = null; return false }
	for (const n of N.crew) { n.ai.fleeAt = 0; if (n.command) n.name = Story.text('story.rival.base') + ' · ' + n.name }   /* (they came for the bearing: they stay) */
	if (game.nav == N) game.nav = null; say(Story.text('story.rival.wakes', {who: Vt.rival(game.P).name, n: N.crew.length}), '#e5484d'); Snd.cue('incoming'); return true;
}
function vtStep(cruising) {
	if (game.docked || !s || !vtHere()) return; const P = game.P, id = game.star.id;
	if (game.vtAt != id) { game.vtAt = id; vtSay(Vt.away(P, id, game.day)); vtSay({events: Vt.arrived(P, id, game.day), lines: []}) }   /* (a system reached: a bearing aboard is out of the rival's reach; the first vault's system) */
	if (!game.rv) {
		const w = Vt.waits(P, id); if (!w) return;
		const worlds = scene.bodies.filter(b => b.kind == 'planet'), b = w.base ? worlds[0] : worlds.find(x => x.name == Vt.site(w.k).world); if (!b) return;
		const bodies = worlds.map(x => ({pos: x.pos, hold: x.radius + Sc.lockAlt(x)})), out = norm(sub(b.pos, scene.bodies[0].pos)), pos = Echo.spot(add(b.pos, mul(out, b.radius + Sc.lockAlt(b))), bodies, id);
		game.rv = {kind: 'rivalwing', name: Vt.card(P, id, '').kind, pos, radius: 60, crew: null}; say(Vt.seen(P, id), '#c9a0ff');
	}
	const N = game.rv; if (cruising) return;
	if (N.crew && N.crew.every(n => n.cs.dead)) { if (game.nav == N) game.nav = null; game.rv = null; vtSay(Vt.beaten(P, id, game.day)); return }
	if (N.crew && !N.crew.some(n => game.npcs.includes(n))) N.crew = null;   /* (left behind: back where they were) */
	if (!N.crew && len(sub(s.p, N.pos)) < Echo.ACT.spring && vtCrew(N)) wingRound(N.crew, N.pos, Echo.ACT.back);
}
/* a site's vault opened: the story's? The rival's ships come down from orbit where they still wait. Whether it was one of the story's */
function vtOpened(g) {
	if (!vtHere() || g.x.story == null) return false; const r = Vt.opened(game.P, game.star.id, g.x.id, game.day); if (!r) return false; vtSay(r);
	if (r.come) { if (!game.rv) vtStep(false); const N = game.rv, up = gsAt(g, [0, 0]).up, K = Vt.ACT.near;
		if (N && !N.crew && vtCrew(N)) for (const n of N.crew) { const side = norm(cross(up, norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]))), p = add(s.p, mul(norm(add(up, mul(side, 0.9))), K[0] + (K[1] - K[0]) * Math.random())); n.s.p = p; n.pos = n.s.p; n.home = add(s.p, mul(up, 3000)); n.s.v = Fl.frameAt(Sc.worldFrame(g.body), p).v; n.s.q = Sc.lookRotation(norm(sub(s.p, p)), side) } }
	return true;
}
/* the ship lost while they were at it: they have the bearing */
function vtLost() { const N = game.rv; if (vtHere() && N && N.crew && N.crew.some(n => !n.cs.dead && game.npcs.includes(n))) vtSay(Vt.lost(game.P, game.star.id, game.day)) }
function vtCard(Tg, target) { const c = Vt.card(game.P, game.star.id, H.fmtDist(Echo.ACT.spring)); if (c) { target.kind = c.kind; target.dock = {line1: c.line1, line2: c.line2, col: '#e5484d'} } }
if (DEBUG) Object.assign(window.RiftDebug, {vtCard: () => { const o = {}; vtCard(game.rv, o); return o }, gsVault: g => gsVault(g, g.Lo.plazas.find(p => p.n == g.Lo.vault.plaza))});
/* (Act III, tide.js; the endings, ending.js) what the pilot's story does to the galaxy round it: the anchorages awake, the money, the Riftborn's peace,
   and the Core's black holes by the chart (the last two in the pilot's own galaxy only) */
function storyWorld() { const P = game.P, mine = !!(Ed && P && P.story && !wingGuest()); T.wakened(Story && P && P.story ? Story.awake(P, game.day) : []); E.shocked(Ed && P ? Ed.shocks(P) : []); En.calm(mine && Ed.bound(P, game.star)); T.chart(mine && !!Ed.setting(P)) }
/* the Riftborn off a woken anchorage: game.tw: {kind: 'tidewing', name, pos, radius, crew (once they attack)}, as the rival's ships are */
function twStep(cruising) {
	if (!Td || game.docked || !s || !vtHere()) return; const P = game.P, id = game.star.id;
	if (!game.tw) {
		if (!st || !Td.waveHere(P, id)) return;
		const pos = Echo.spot(st.c, scene.bodies.filter(b => b.kind == 'planet').map(x => ({pos: x.pos, hold: x.radius + Sc.lockAlt(x)})), id);
		game.tw = {kind: 'tidewing', name: Story.text('story.wave'), pos, radius: 60, crew: null}; say(Story.text('story.call.wave', Td.fill(P)), '#c9a0ff');
	}
	const N = game.tw; if (cruising) return;
	if (N.crew && N.crew.every(n => n.cs.dead)) { if (game.nav == N) game.nav = null; game.tw = null; vtSay(Td.held(P, id, game.day)); return }
	if (N.crew && !N.crew.some(n => game.npcs.includes(n))) N.crew = null;   /* (docked meanwhile: back where they were) */
	if (N.crew || len(sub(s.p, N.pos)) > Echo.ACT.spring) return;
	const list = Td.waveCrew(P, Math.random); place(list); N.crew = list.filter(n => n.cs); if (!N.crew.length) { N.crew = null; return }
	wingRound(N.crew, N.pos, Echo.ACT.back); if (game.nav == N) game.nav = null; say(Story.text('story.wave.wakes', {n: N.crew.length}), '#e5484d'); Snd.cue('incoming');
}
/* the ship lost to them: the anchorage closes its doors for a season */
function twLost() { const N = game.tw; if (Td && vtHere() && N && N.crew && N.crew.some(n => !n.cs.dead && game.npcs.includes(n))) vtSay(Td.fell(game.P, game.star.id, game.day)) }
/* the Lock, at the Maw on this side: game.lk: {kind: 'lock', name, pos (the nearest dark dock, near by; else the ring's middle), radius, L (where it
   is: tide.js at), came (its ships have come), hold (how long the ship has held at a dock, s), echo (the Echo and its shards), help, mendT, mendAt} */
function lkMake() {
	const b = scene.bodies.find(x => x.bh); if (!b) return null; const L = Td.at(b.radius, Sc.safeDist(b), holeAxis(b)); L.pos = add(L.pos, b.pos); for (const k of L.docks) k.pos = add(k.pos, b.pos);
	return {kind: 'lock', name: Story.text('story.lock'), radius: Td.ACT.dock, L, came: false, hold: 0, echo: null, help: null, mendT: 0, mendAt: -1e9, get pos() { const k = s && len(sub(s.p, L.pos)) < 9000 ? Td.dark(game.P, L, s.p) || (Ed && Ed.ready(game.P, game.day) ? Ed.dock(L, s.p) : null) : null; return k ? k.pos : L.pos }};
}
/* ships put on the Lock's outer side: back (m) from its middle, out (m) from its plane; across the ring from the pilot, who may be holding
   still at a dock */
function lkPlace(list, back, out) {
	const L = game.lk.L, me = sub(s.p, L.pos), a0 = Math.atan2(dot(me, L.y), dot(me, L.x)) + Math.PI; for (const n of list) if (n.cs) { const a = a0 + (Math.random() - 0.5) * 1.6, r = back[0] + (back[1] - back[0]) * Math.random(), p = add(add(L.pos, mul(L.n, out + r * 0.5)), add(mul(L.x, Math.cos(a) * r), mul(L.y, Math.sin(a) * r))); n.s.p = p; n.pos = n.s.p; n.home = add(L.pos, mul(L.n, 2500)); n.s.q = Sc.lookRotation(n.ally ? L.n : norm(sub(s.p, p)), L.x) }
	return list.filter(n => n.cs);
}
function lkCome() { const list = Td.lockCrew(game.P, Math.random); place(list); const l = lkPlace(list, [900, 1300], 300); if (l.length) { say(Story.text('story.lock.wakes', {n: l.length}), '#e5484d'); Snd.cue('incoming') } }
function lkEcho() {
	const K = game.lk, list = Td.echo(ship, game.npcs.filter(n => n.member != null && !n.cs.dead).length, Math.random); place(list); const l = list.filter(n => n.cs); if (!l.length) return;
	lkPlace(l, [600, 1200], 200); for (const n of l) { n.ai.fleeAt = 0; n.known = true; if (n.echo) n.rival = ME } /* (it is after the pilot, whoever else is there) */ K.echo = l; game.tgt = l[0];
	say(Story.text(l.length > 1 ? 'story.echo.wakes.n' : 'story.echo.wakes', {n: l.length - 1}), '#e5484d'); Snd.cue('incoming');
}
function lkStep(dt, cruising) {
	if (!Td || game.docked || !s || !vtHere() || !game.star.heart || game.star.rift || !Td.shown(game.P)) return; const P = game.P, A = Td.ACT;
	const on = id => P.story.m[id] == 1;
	if (!game.lk) { game.lk = lkMake(); if (!game.lk) return; if (on('lock') || on('echo')) say(Story.text(on('echo') ? 'story.call.echo' : 'story.call.lock'), '#c9a0ff'); else if (Ed && Ed.open(P, game.day)) say(Ed.openLine(game.day), '#c9a0ff') }
	const K = game.lk, L = K.L, D = len(sub(s.p, L.pos)); if (cruising || D > 4 * A.near) { K.hold = 0; return }
	/* solid */
	const h = Td.hit(L, s.p, window.RiftCarriers.hullBall(ship.length));
	if (h) { const impact = Math.max(0, -dot(s.v, h.normal)), dmg = Sc.resolve(s, {normal: h.normal, depth: h.depth, impact}); if (dmg > 0) { say(Story.text('story.lock.bump', {v: Math.round(impact)}), '#f2a33a'); Snd.cue('collide', impact); bumped(impact, 1, 'a collision with ' + Story.TEXT['story.lock.hit'] /* (part of an English sentence) */); if (game.lk != K) return } }
	/* the patron's ships, once a visit; and who comes through the ring */
	if (K.help && !K.help.some(n => game.npcs.includes(n) || n.cs.dead)) K.help = null;
	if (!K.help) { const l = Td.help(P, Math.random); if (l.length && wingKeeps()) { place(l); K.help = l.filter(n => n.cs); const war = l.filter(n => !n.mends), big = l.find(n => n.mends); lkPlace(war, [2500, 3500], 2500); if (big && big.cs) { big.s.p = add(add(L.pos, mul(L.n, 5000)), mul(L.x, 5500)); big.pos = big.s.p; big.home = big.s.p.slice(); big.s.q = Sc.lookRotation(L.y, L.n) } say(Td.helpLine(P, H.fmtDist(A.mend.reach)), '#7fd1a8') } }
	if (D < A.near && on('lock') && !K.came) { K.came = true; lkCome() }
	if (K.echo && !K.echo.some(n => game.npcs.includes(n) || n.cs.dead)) K.echo = null;   /* (left behind: it is in the ring again) */
	if (K.echo && K.echo.find(n => n.echo).cs.dead) { K.echo = null; vtSay(Td.echoDown(P, game.day)) }
	else if (on('echo') && !K.echo && D < A.near) lkEcho();
	/* a bearing goes in: held still at a dark dock */
	const gift = Ed && Ed.ready(P, game.day), k = gift ? Ed.dock(L, s.p) : Td.dark(P, L, s.p), at = k && k.d - s.radius < A.reach && len(s.v) < A.still; K.hold = at ? K.hold + dt : 0;
	if (gift && at && K.hold >= A.hold) { K.hold = 0; vtSay(Ed.take(P, game.day)); Snd.cue('docked') }   /* (the Deep Archive: ending.js) */
	else if (at && K.hold >= A.hold) { K.hold = 0; const r = Td.fit(P, k.i, game.day); vtSay(r); Snd.cue('docked'); if (on('lock')) lkCome() }
	/* mended and rearmed beside the patron's ship */
	const big = (K.help || []).find(n => n.mends && !n.cs.dead && game.npcs.includes(n)), M9 = A.mend, by = big && len(sub(s.p, big.s.p)) - big.s.radius < M9.reach && len(sub(s.v, big.s.v)) < M9.still && game.t > K.mendAt + M9.again; K.mendT = by ? K.mendT + dt : 0;
	if (by && K.mendT >= M9.hold) { K.mendT = 0; K.mendAt = game.t; M.repair(fit); M.apply(fit, s); const heat = game.pcs.heat; P.combat = C.refill(ship, {hull: 1}); arm(); game.pcs.heat = heat; say(Story.text('story.help.mended', Td.fill(P)), '#7fd1a8'); Snd.cue('clearance'); persist() }
}
function twCard(Tg, target) { const c = Td.waveCard(game.P, H.fmtDist(Echo.ACT.spring)); target.kind = c.kind; target.dock = {line1: c.line1, line2: c.line2, col: '#e5484d'} }
function lkCard(Tg, target) { const A = Td.ACT, set = Ed && Ed.setting(game.P), k = set ? Ed.dock(Tg.L, s.p) : Td.dark(game.P, Tg.L, s.p), far = k ? H.fmtDist(Math.max(0, k.d - s.radius)) : '', c = set ? Ed.card(game.P, game.day, {holding: Tg.hold > 0, near: k.d - s.radius < 3 * A.reach, reach: H.fmtDist(A.reach), away: far}) : Td.lockCard(game.P, {holding: Tg.hold > 0, near: k && k.d - s.radius < 3 * A.reach, reach: H.fmtDist(A.reach), dark: far}); target.kind = c.kind; target.dock = {line1: c.line1, line2: c.line2, col: Tg.hold > 0 ? '#7fd1a8' : '#c9a0ff'} }
/* the Lock as it is drawn: its ring, and a lamp in each dock's socket: steady where a bearing is, a slow blink where one is wanted (steady, and dimmer,
   with Reduce flashing) */
function lkDraw(items, sun, cam) {
	const K = game.lk; if (!K) return; const L = K.L, d = len(sub(L.pos, cam.p)), light = norm(sub(sun.pos, L.pos));
	if (d > LOD.stationLo) { items.push({id: 'lock:far', pos: L.pos, light, sprite: {radius: 500, col: [0.5, 0.36, 0.8]}}); return }
	items.push({id: 'lock', pos: L.pos, rot: mat3(L.x, L.y, L.n), light, amb: 0.6});
	for (const k of L.docks) { const has = Td.fittedAt(game.P, k.i), blink = has || reduceFlash() || game.t % 2 < 1.2; if (!blink) continue; const p = add(k.pos, mul(L.n, Td.ACT.dock * 0.6)), size = Math.max(9, Math.min(has ? 80 : 45, len(sub(p, cam.p)) * 0.02)); /* (small near by, so that it does not dazzle a ship that holds there) */ LAMPS.list.push({pos: p, radius: size, col: has ? [0.72, 0.5, 1] : [1, 0.75, 0.4], alpha: has ? 0.9 : reduceFlash() ? 0.5 : 0.8, min: 0.003, what: 'lock'}) }
}
if (DEBUG) Object.assign(window.RiftDebug, {twCard: () => { const o = {}; twCard(game.tw, o); return o }, lkCard: () => { const o = {}; lkCard(game.lk, o); return o }});
/* the starport, while docked */
function openPort() {
	const dp = game.dockPort || game.port, onGround = !!(dp && dp.surface);
	const env = {coreTarget: game.route && game.route.toStar ? game.route.toStar : null, P: game.P, ship, hullShip: baseShip, fit, reduceMotion: () => !!game.settings.a11y.motion || reduceFlash(), lowPower: () => lowPower(),   /* (0.9.52: the role profile's easing) */
		yard: () => game.settings.yard, savePrefs: () => persist(),   /* (0.9.53: the shipyard card's tab and size reference) */
		paintThumb: id => (game.paintThumbs || {})[id] || '', paintPreview: (el, id) => paintPreview(el, id),   /* (0.9.61: the paint shop) */
		star: game.star, port: dp, ports: game.ports, stationName: onGround ? dp.name : st.name, get day() { return game.day },
		onLaunch: () => { if (onGround) undockGround(); else { persist(); launch(false) } hud.focus(); proTell('launched') },
		onShip: id => { baseShip = S.hull(id); game.P.ship.fit = O.stock(baseShip); ship = O.derive(baseShip, game.P.ship.fit); fit = M.fit(ship); env.ship = ship; env.hullShip = baseShip; game.fuelU = ship.cells; game.P.combat = C.refill(ship, {hull: 1}); arm(); R.upload('ship', Me.ship(ship.length, quality)); openPortAgain(); persist() },
		/* (0.3.8) storage and transfers (hangar.js): where this port is, the ship's state to store with it, and taking
		   out a stored one */
		place: window.RiftHangar.placeOf(game.star, dp, onGround ? dp.name : st.name),
		world: onGround ? (typeof dp.world == 'string' ? dp.world : dp.world && dp.world.name) || null : st && st.world ? st.world.name : null,   /* (0.9.96: where a carrier bought here parks) */
		warEvents: () => game.P.warEvents || [], plotTo: x => { plot(x); return !!game.route },   /* (yards.js: the rumours of ship graveyards sold in the lounge) */
		assaults: () => asList(),   /* (0.9.32: orbital cover on the bulletin board, the assaults in the war office) */
		say: t => say(t), cue: k => Snd.cue(k), pilotId: game.pilotId, wingGuest: wingGuest(), onMenu: () => RG.pause()};   /* (pilotId: what contraband is bound to, 0.5.7; wingGuest, 0.6.4: no claims in the host's galaxy) */
	shipEnv(env, openPortAgain); env.storyHear = () => storyHear(); env.storyPlot = id => storyPlot(id); env.storyDo = (act, who) => { const r = storyDo(act, who); if (r && act == 'storyset') env.onRefit(); /* (the cloaking device may be aboard now) */ return r }; if (game.pro) env.school = proSchool(); Port.open(env);   /* (M6.3: the Steward heard, a route to the journal's place) */
}
/* what a port's screens and the carrier's both ask of the ship flown: its fuel, its fit changed, its state to store with it,
   and another taken out of storage (hangar.js). again: the screen opened again with the new ship */
function shipEnv(env, again) {
	env.fuel = () => fuelFrac(); env.setFuel = f => { game.fuelU = f * fuelCap(); persist() }; env.fuelU = () => game.fuelU; env.tankFromHold = () => tankFromHold();
	env.onRefit = () => { const old = fit; ship = O.derive(baseShip, game.P.ship.fit); fit = M.fit(ship); for (const m of fit.modules) { const o = old.modules.find(x => x.id == m.id); if (o) m.hp = Math.min(m.max, o.hp / o.max * m.max) } env.ship = ship; arm(); persist() };
	env.state = () => ({modules: Object.fromEntries(fit.modules.map(m => [m.id, m.hp])), fuel: fuelFrac(), o2: fit.o2});
	env.onSwap = r => {
		baseShip = S.hull(game.P.ship.model); if (!game.P.ship.fit || !O.valid(baseShip, game.P.ship.fit)) game.P.ship.fit = O.stock(baseShip);
		ship = O.derive(baseShip, game.P.ship.fit); fit = Sv.restoreModules(M.fit(ship), r.modules || {}); if (r.o2 != null) fit.o2 = Math.min(fit.o2Max, r.o2);
		game.fuelU = (r.fuel == null ? 1 : r.fuel) * fuelCap(); if (!game.P.combat) game.P.combat = C.refill(ship, {hull: 1});
		env.ship = ship; env.hullShip = baseShip; env.fit = fit; arm(); R.upload('ship', Me.ship(ship.length, quality, baseShip)); again(); persist();
	};
	return env;
}
/* after buying a ship, reopen with the new one (same screen) */
function openPortAgain() { const scr = document.querySelector('#port [aria-current="page"]'), k = scr && scr.dataset.screen; openPort(); if (k) { const b = document.querySelector('#port [data-screen="' + k + '"]'); if (b) b.click() } }
/* a new game: choose your origin among the great powers */
/* ---------------- (0.5.5) the pilots: up to six in one galaxy (save.js; docs/plan-rifthelm-pilots.md) ---------------- */
/* the names a slot's summary shows: the origin, its currency, the ship, the system */
function slotNames(P, star) {
	const m = P && F.byId(P.origin), h = P && P.ship && S.hull(P.ship.model);
	return {origin: m ? m.name.replace(/^The /, '') : (P && P.origin) || '', code: m ? m.currency.code : null, ship: h ? h.name : null, star: star ? star.name : null};
}
function migrateNames(raw) { try { return slotNames(raw.player, raw.star ? T.starAt(raw.star.id, raw.star.p) : null) } catch (e) { return null } }
/* every pilot and the galaxy cleared (the settings stay) */
async function savesReset() { for (let i = 1; i <= Sv.SLOTS; i++) await RG.save(null, 'pilot-' + i); for (let i = 1; i <= Sv.SLOTS; i++) await RG.save(null, 'merc-' + i); await GAL.reset() }
/* (0.5.8) the galaxy over ten records, and (0.9.15) its revision, so that Flashpoint open in another window and this
   game never undo each other's saves: galstore.js. What a merge brought in (the other game's war events, colonies,
   mercenaries) is taken into the galaxy and the pilot playing now */
const GAL = RiftGalStore.make({RG, Sv, me: () => ({pilot: game.pilotId}),
	onMerged: gv => { const g = Sv.unpackGalaxy(JSON.parse(JSON.stringify(gv))); if (!g || !game.galaxy) return; const cur = game.galaxy.cur; Object.assign(game.galaxy, g); if (game.pilotId && game.slot != null) game.galaxy.cur = cur; if (game.P && game.pilotId) Sv.absorb(game.P, g, game.pilotId) },
	onFull: () => { if (!game.galFull) { game.galFull = true; say('The galaxy is full: part of it (its colonies, discoveries and names in one region) can\'t be saved any more.', '#e5484d') } },
	onWarn: full => { if (!game.galWarned) { game.galWarned = true; say('The galaxy\'s save is ' + (full.total / 1048576).toFixed(1) + ' MB of its ' + Math.round(full.cap / 1048576) + ' MB: nearly full.', '#f2a33a') } }});
const galParts = () => GAL.parts();
const loadGalaxy = () => GAL.load();
async function saveGalaxy(gv) { const out = await GAL.save(gv); game.galFullness = GAL.fullness; return out }
/* the page's address with the pilots' screen asked for (or not), keeping its other settings but not a new game's */
function pilotsUrl(on) { const u = new URLSearchParams(location.search); for (const k of ['power', 'port', 'ship', 'day', 'duel', 'spawn', 'pilots', 'prologue']) u.delete(k); if (on) u.set('pilots', '1'); return u.toString() }
const saveGalaxyOnly = () => saveGalaxy(Sv.packGalaxy(game.galaxy, null, null, game.galaxy.day));
/* the pilots' screen: play a pilot, start a new one in a free slot, delete one, or wipe the galaxy; resolves to the slot */
function choosePilot() {
	return new Promise(res => {
		const ov = $('ov'), body = $('ovBody'), btns = $('ovBtns'), gal = game.galaxy;
		const draw = () => {
			btns.textContent = '';
			const row = (x, i) => x
				? '<div class="pt-slot' + (x.hc == 'on' ? ' hc' : '') + '"><b>' + esc(x.name || tr('Pilot {n}', {n: i + 1})) + '</b> <span>' + esc([x.origName || x.origin, x.shipName || x.ship, x.star].filter(Boolean).join(' · ')) + '<br>' + esc(careerLabel(x)) + '</span> <span class="small">'
					+ esc((x.cash ? x.cash.n.toLocaleString('en-US') + ' ' + x.cash.code + ' · ' : '') + tr('Day {d}', {d: x.day})) + '</span> <button class="primary" data-play="' + i + '">' + esc(tr('Play')) + '</button> <button data-del="' + i + '">' + esc(tr('Delete')) + '</button></div>'
				: '<div class="pt-slot"><b>' + esc(tr('Pilot {n}', {n: i + 1})) + '</b> <span class="small">' + esc(tr('Empty slot')) + '</span> <button data-new="' + i + '">' + esc(tr('New pilot')) + '</button></div>';
			body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">' + esc(tr('Your pilots')) + '</h1><p class="small">' + esc(tr('One galaxy, up to six pilots: what each pilot does stays in the galaxy for the others.')) + '</p>'
				+ (game.door.rec.pend ? '<p id="proWaits"><b>' + esc(Pw.text('door.waits', {lang: I18.lang()})) + '</b></p>' : '') + '<div class="pt-slots">' + gal.slots.map(row).join('') + '</div>' + doorHtml();
			const wipe = document.createElement('button'); wipe.textContent = tr('Wipe the galaxy'); wipe.id = 'wipeGalaxy';
			wipe.onclick = async () => { if (!wipe.dataset.sure) { wipe.dataset.sure = 1; wipe.textContent = tr('Wipe the galaxy: sure? (all pilots and mercenaries are lost)'); return }
				await savesReset(); Object.assign(gal, Sv.newGalaxy(+(Q.get('day') || 200))); game.galaxy = gal; draw() };
			btns.appendChild(wipe);
			const first = body.querySelector('button[data-play], button[data-new]'); if (first) first.focus();
		};
		body.onclick = async e => {
			const b = e.target.closest('button'); if (!b) return; if (b.dataset.pro) { doorOpen('pilots', b.dataset.pro == 'again'); return }
			if (b.dataset.play != null || b.dataset.new != null) { ov.hidden = true; body.onclick = null; res(+(b.dataset.play != null ? b.dataset.play : b.dataset.new)); return }
			if (b.dataset.del != null) {
				if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = tr('Delete this pilot: sure? (the galaxy keeps what they did)'); return }
				const i = +b.dataset.del, gone = gal.slots[i] && gal.slots[i].id; gal.slots[i] = null; if (gal.cur == i) gal.cur = null; if (gone) Sv.orphan(gal, gone);
				await RG.save(null, 'pilot-' + (i + 1)); await saveGalaxyOnly(); draw();
			}
		};
		ov.hidden = false; draw();
	});
}
/* (0.5.6) a pilot's difficulty and Hardcore, as words (a slot's summary or the pilot) */
const careerLabel = x => tr(Cr.DIFF[x.diff] ? Cr.DIFF[x.diff].name : 'Pilot') + (x.hc == 'on' ? ' · ' + tr('Hardcore') : x.hc == 'done' ? ' · ' + tr('Hardcore finished') : '');
const DIFF_TEXT = {rookie: 'Weaker enemies, less damage taken, cheaper insurance; rewards ×0.75.', pilot: 'The galaxy as it is.', admiral: 'Sharper enemies, more damage taken, dearer insurance; rewards ×1.25.'};
/* (0.5.6) the new pilot's name, difficulty and Hardcore (Hardcore only here, and it makes the pilot an Admiral) */
/* (q: the prologue's license, the same card in her words: {title, text, name, note, go, back, bad: what a name may be}; back resolves to null) */
function chooseCareer(home, q) {
	return new Promise(res => {
		const ov = $('ov'), body = $('ovBody'), btns = $('ovBtns'); btns.textContent = '';
		body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">' + esc(q ? q.title : tr('New pilot')) + '</h1><p class="small">' + esc(q ? q.text : home.name.replace(/^The /, '')) + '</p>' + (q && q.note ? '<p id="crNote">' + esc(q.note) + '</p>' : '')
			+ '<label class="cr-row">' + esc(tr('Name (optional)')) + ' <input id="crName" maxlength="24" autocomplete="off"></label>' + (q ? '<p class="small" id="crBad" role="alert"></p>' : '')
			+ '<h2 class="org-h">' + esc(tr('Difficulty')) + '</h2><div class="cr-diff">' + Cr.DIFFS.map(d => '<label><input type="radio" name="crDiff" value="' + d + '"' + (d == 'pilot' ? ' checked' : '') + '> <b>' + esc(tr(Cr.DIFF[d].name)) + '</b> <span>' + esc(tr(DIFF_TEXT[d])) + '</span></label>').join('') + '</div>'
			+ '<label class="cr-hc"><input type="checkbox" id="crHc"> <b>' + esc(tr('Hardcore')) + '</b> <span>' + esc(tr('Rewards ×1.5 and the Contraband Merchant. You fly as an Admiral, and if your ship is destroyed this pilot is lost for good. It can only be turned on now; once off, never again.')) + '</span></label>';
		const hc = $('crHc'), radios = [...body.querySelectorAll('input[name=crDiff]')];
		hc.onchange = () => { for (const r of radios) { r.disabled = hc.checked; if (hc.checked) r.checked = r.value == 'admiral' } };
		const go = document.createElement('button'); go.className = 'primary'; go.textContent = q ? q.go : tr('Start'); go.id = 'crStart';
		if (q) $('crName').value = q.name || '';
		go.onclick = () => { if (q && $('crName').value.trim() && !Cr.cleanName($('crName').value)) { $('crBad').textContent = q.bad; $('crName').focus(); return } ov.hidden = true; const d = (radios.find(r => r.checked) || {}).value; res({name: $('crName').value, diff: d, hardcore: hc.checked}) };
		btns.appendChild(go); if (q) { const b = document.createElement('button'); b.id = 'crBack'; b.textContent = q.back; b.dataset.back = 1; b.onclick = () => { ov.hidden = true; res(null) }; btns.appendChild(b); if (q.was) { hc.checked = q.was.hardcore; for (const r of radios) r.checked = r.value == q.was.diff; hc.onchange() } }
		ov.hidden = false; $('crName').focus();
	});
}
/* (0.5.6) the pilot's own screen (the pause menu's Your pilot): the difficulty, changed while docked (not while
   Hardcore holds it at Admiral), and Hardcore turned off for good */
function careerScreen(body, button, back) {
	const P = game.P, hc = Cr.hcOf(P), can = Cr.canChangeDiff(P, game.docked);
	body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">' + esc(P.name || tr('Your pilot')) + '</h1><p class="small">' + esc(careerLabel(P)) + '</p>'
		+ '<h2 class="org-h">' + esc(tr('Difficulty')) + '</h2><div class="cr-diff">' + Cr.DIFFS.map(d => '<label><input type="radio" name="crDiff" value="' + d + '"' + (P.diff == d ? ' checked' : '') + (can.ok ? '' : ' disabled') + '> <b>' + esc(tr(Cr.DIFF[d].name)) + '</b> <span>' + esc(tr(DIFF_TEXT[d])) + '</span></label>').join('') + '</div>'
		+ (can.ok ? '' : '<p class="small" id="crWhy">' + esc(tr(hc == 'on' ? 'A Hardcore pilot is an Admiral until Hardcore ends.' : 'The difficulty can be changed while docked.')) + '</p>')
		+ '<h2 class="org-h">' + esc(tr('Hardcore')) + '</h2><p class="small" id="crHcState">' + esc(tr(hc == 'on' ? 'Hardcore is on: rewards ×1.5 and the Contraband Merchant; if your ship is destroyed, this pilot is lost for good.' : hc == 'done' ? 'Hardcore finished: its rewards and the Contraband Merchant stay.' : hc == 'off' ? 'Hardcore is off for good.' : 'This pilot was made without Hardcore.')) + '</p>';
	for (const r of body.querySelectorAll('input[name=crDiff]')) r.onchange = () => { const x = Cr.setDiff(P, r.value, game.docked); if (x.ok) { persist(); say(tr('Difficulty') + ': ' + tr(Cr.DIFF[r.value].name), '#9fb0cc') } else say(x.why, '#f2a33a') };
	{ const b = button(tr('Done'), back, true); b.dataset.back = 1; b.focus() }
	if (hc == 'on') { const off = button(tr('Turn Hardcore off'), e => { if (!off.dataset.sure) { off.dataset.sure = 1; off.textContent = tr('Turn Hardcore off: sure? (it can never be turned on again)'); return } Cr.hcOff(P); persist(); say(tr('Hardcore is off for good.'), '#f2a33a'); overlay('career') }); off.id = 'crHcOff' }
}
/* (0.5.6) a Hardcore pilot's ship destroyed: the pilot is gone. Their save is cleared and their slot freed; the
   galaxy keeps what they did (their colonies independent) */
async function hardcoreLost(how) {
	if (game.wing && game.wing.N && !game.wing.N.ended) game.wing.N.leave();   /* (0.6.1: a Hardcore guest or host lost: out of the wing) */
	game.lostForGood = true; Snd.cue('destroyed');
	if (Port.isOpen()) Port.close();   /* (lost while the port's screens are up: they'd cover Pilot lost) */
	const gal = game.galaxy, id = game.pilotId, packed = Sv.packGalaxy(gal, game.P, id, game.day);
	Object.assign(gal, Sv.unpackGalaxy(packed) || gal); gal.slots[game.slot] = null; gal.cur = null; Sv.orphan(gal, id);
	try { await RG.save(null, 'pilot-' + (game.slot + 1)); await saveGalaxy(Sv.packGalaxy(gal, null, null, gal.day)) } catch (e) {}
	const ov = $('ov'), body = $('ovBody'), btns = $('ovBtns'); btns.textContent = '';
	body.innerHTML = '<h1 id="ovT">' + esc(tr('Pilot lost')) + '</h1><p>' + esc((game.P.name ? game.P.name + ': ' : '') + how) + '</p><p class="small">' + esc(tr('Your ship was destroyed with Hardcore on: this pilot is gone. The galaxy keeps what they did.')) + '</p>';
	const b = document.createElement('button'); b.className = 'primary'; b.textContent = tr('Pilots'); b.id = 'hcPilots'; b.onclick = () => { location.search = pilotsUrl(true) }; btns.appendChild(b);
	ov.hidden = false; RG.pause(); b.focus();
}
/* (q: asked by the prologue's controller: {title, say: her question, back: the button's words}; back resolves to null) */
function chooseOrigin(oldGalaxy, q) {
	return new Promise(res => {
		const ov = $('ov'), body = $('ovBody'), btns = $('ovBtns'), majors = F.majors();
		btns.textContent = '';
		const K = G.clusters();
		body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">' + esc(q ? q.title : tr('Choose your origin')) + '</h1>' + (q ? '<p id="proFrom">' + esc(q.say) + '</p>' : '<p class="small">An alpha: the galaxy, flight, trade, combat, exploration, mining, colonies, landing on worlds, the Rift, duels and co-op are in; the Core\'s story is still to come. Your save carries over to later builds where it can.</p>') + (oldGalaxy ? '<p class="small"><b>0.2.0 has a new galaxy</b> (4 million stars, twelve great powers): your earlier game\'s stars and powers are no longer there, so it can\'t continue. Your settings are kept.</p>' : '') + '<p>You start at your power\'s capital, with 20,000 SU in its currency and a ship from its yards. Its allies welcome you; its enemies won\'t let you dock.</p>' + (q ? '' : doorHtml())
			+ K.map(cl => '<h2 class="org-h">' + esc(cl.name) + '</h2><div class="org">' + majors.map((m, i) => [m, i]).filter(([m]) => m.cluster == cl.id).map(([m, i]) => {
				const al = majors.filter(x => x.id != m.id && F.relation(m.id, x.id) > 0).length, en = majors.filter(x => F.relation(m.id, x.id) < 0).length, sh = S.ships().find(x => x.id == Tr.newPlayer(m.id).ship.model);
				return '<button data-i="' + i + '"><b>' + window.RiftFlags.img(m, 20) + esc(m.name.replace(/^The /, '')) + '</b><span>' + esc(m.species.name) + ' · ' + esc(m.species.build) + ' build, ' + esc(m.species.sight) + ' sight</span><span>' + esc(m.currency.name) + ' (' + m.currency.code + ') · ' + esc(m.home.name) + '</span><span>' + al + ' allies, ' + en + ' enemies · starts in a ' + esc(sh.name) + '</span></button>' }).join('') + '</div>').join('');
		ov.hidden = false;
		const end = v => { ov.hidden = true; body.onclick = null; res(v) };
		if (q) { const b = document.createElement('button'); b.id = 'proFromBack'; b.textContent = q.back; b.dataset.back = 1; b.onclick = () => end(null); btns.appendChild(b) }
		body.onclick = e => { const d = e.target.closest('button[data-pro]'); if (d) { doorOpen(game.galaxy.slots.some(Boolean) ? 'pilots' : '', d.dataset.pro == 'again'); return } const b = e.target.closest('button[data-i]'); if (b) end(+b.dataset.i) };
		/* (the prologue has the focus only for somebody who has never had a pilot nor opened it) */
		const first = !q && game.door.first && body.querySelector('button[data-pro]') || body.querySelector('button[data-i]'); if (first) first.focus();
	});
}

/* ---------------- drawing ---------------- */
/* (0.9.4) running lights (strobes.js). An object's lights come on when it's dark where it is, and go out in daylight,
   over about a second (its k, kept on it); the Riftborn's own glow shows in daylight too, dimmer */
const LAMPS = {list: [], dt: 0, last: 0};
function lampK(o, pos, dt) { const want = Sb.dark(pos, scene.bodies, Sc.AU_S) ? 1 : 0; o.lampK = o.lampK == null ? want : o.lampK + Math.max(-dt * 1.5, Math.min(dt * 1.5, want - o.lampK)); return o.lampK }
/* a model's lights into the frame: each from its own frame (ex, ey, ez: the model's axes) to the world */
function lampsOf(list, pos, ex, ey, ez, k, t, ph0, far, camP) {
	if (k <= 0.01 && !list.some(L => L.day)) return;
	const d = len(sub(pos, camP)), fade = far ? Math.max(0, Math.min(1, 2 - 2 * d / far)) : 1; if (fade <= 0) return;
	for (const L of list) {
		/* (L.day: lit by day too, at least so bright: a port's lane lights. L.back: two-faced, strobes.js faceCol) */
		const a = Sb.level(L.kind, t, (L.ph || 0) + ph0) * Math.max(k, L.day || 0) * fade; if (a <= 0.02) continue;
		const at = [pos[0] + ex[0] * L.p[0] + ey[0] * L.p[1] + ez[0] * L.p[2], pos[1] + ex[1] * L.p[0] + ey[1] * L.p[1] + ez[1] * L.p[2], pos[2] + ex[2] * L.p[0] + ey[2] * L.p[1] + ez[2] * L.p[2]];
		LAMPS.list.push({pos: at, radius: L.r, col: L.back ? Sb.faceCol(L, at, camP, ez) : L.col, alpha: a, min: Sb.STROBE.min, what: L.what, kind: L.kind});
	}
}
/* (Ultra worlds Part 7 item 4, particles.js) at Ultra, with their switch on: the exhaust of ships under thrust (the pilot's own
   in the outside view; others within reach), sparks where something blows up, dust hanging near the port and ice (or grit) in a
   ring. All go in with the running lights. They move by the game's clock, so a pause holds them. */
const partEngines = {};
const enginesOf = (key, length, hull) => partEngines[key] || (partEngines[key] = Me.engines(Me.ship(length, quality, hull)));
function particles(cam, CB, po, inCz) {
	const PS = game.parts || (game.parts = Pa.create(1)), dt = Math.max(0, Math.min(0.1, game.t - (PS.at == null ? game.t : PS.at))); PS.at = game.t;
	const near = p => len(sub(p, cam.p)) < Pa.PART.exhaust.reach;
	Pa.step(PS, dt);   /* (2026-12-29: what there is moves first, and the new is made after, where the ship is now: made first, it was drawn a frame's flight ahead of its nozzle) */
	if (!inCz && !game.docked) {
		if (game.chase && !game.scope && !cloaked() && M.works(fit, 'engines')) Pa.exhaust(PS, {id: 'me', p: s.p, v: s.v, B: R.basis(s.q), engines: enginesOf('me:' + ship.id + ':' + ship.length, ship.length, baseShip), thr: Math.max(0, game.throttle || 0)}, dt);   /* (a throttle in reverse is not the main engines') */
		for (const n of game.npcs) { if (n.cs.dead || !n.s || n.warden || n.role == 'turret' || n.role == 'depot' || n.drone || n.role == 'riftborn' || n.cloak == 2 || (n.member != null && n.docked) || !near(n.s.p)) continue;
			Pa.exhaust(PS, {id: n.id, p: n.s.p, v: n.s.v, B: R.basis(n.s.q), engines: enginesOf(npcKey(n), n.ship.length, n.ship), thr: n.thr == null ? 0.4 : n.thr}, dt) }
	}
	/* sparks: once from each blast that is a fire's colour (an arrival's cool flash throws none) */
	for (const b of inCz ? [] : game.booms) { if (b.sparks) continue; b.sparks = true; if (b.col[0] > b.col[2] && len(sub(b.pos, cam.p)) < 20000) Pa.burst(PS, {p: b.pos, v: b.v, r: b.r, col: [1, 0.55 + 0.4 * b.col[1], 0.3 + 0.3 * b.col[2]]}) }
	const c = {p: cam.p, f: CB.f, k: 1 / Math.tan(fovNow() / 2 * Math.PI / 180)}, L = LAMPS.list, n0 = L.length;
	Pa.lamps(PS, c, L, po.dim);
	if (po.motes && !inCz && !game.docked) {
		const m0 = L.length;
		if (st) Pa.motes('dust', st.c, c, Pa.dustNear(len(sub(cam.p, st.c)), st.def.radius), game.t, po.dim, L);
		const rf = game.field && game.field.ring ? game.field : null; if (rf) Pa.motes(rf.fieldKind == 'Ice' ? 'ice' : 'grit', rf.ring.c, c, Math.max(0, 1 - Rg.sheetDist(rf.ring, cam.p) / 600), game.t, po.dim, L);   /* (in the ring's sheet, thinning out over 600 m from it) */
		const lit = ringLit(cam.p); if (lit < 0.999) for (let i = m0; i < L.length; i++) L[i].alpha *= lit;   /* (Part 5 item 5: motes shine by the star's light, so not in a ringed world's shadow) */
	}
	game.partsShown = L.length - n0;
}
const lampCache = {};
/* (0.9.55) a hull of its own shape has its lights where its own wingtips and top are (meshes.js m.lamps) */
const shipLamps = (length, rift, hull) => { const k = (rift ? 'r' : 's') + length + (hull && !rift ? ':' + hull.id : '');
	return lampCache[k] || (lampCache[k] = rift ? Sb.riftborn(length, Me.riftPoints(length)) : Sb.ship(length, hull && hull.role ? Me.ship(length, 'high', hull).lamps : null)) };
/* (0.9.2) a world's city lights for the renderer: [how thick, its seed], or null (lights.js; counted again each game
   day, as a colony grows) */
function cityOf(b) {
	const day = Math.floor(game.day);
	if (b.cityDay !== day) {
		b.cityDay = day;
		const col = Co.worldColonyAt(game.P, scene.star.id), d = Li.density(b.src, T.population(scene.star, game.day, col && col.pop || 0), col ? col.world : null);
		b.city = d > 0 ? [d, (b.seed || 1) % 4096] : null; b.cityC = d > 0 ? Li.look(b.src) : null;   /* (Ultra worlds Part 8: their colours by the world's materials, and whether it is locked) */
	}
	return b.city;
}
/* (Ultra worlds Part 5 item 5) a ringed world's shadows for the renderer: mode 1 the world (shaded by its rings, each band as
   dark as it is thick: none through a gap), mode 2 its rings (shaded by the world). The bands are the ring's own (rings.js),
   the same that are drawn and that hold its asteroids. */
const RING_SHADE = {dense: 0.9, moderate: 0.65, sparse: 0.4, world: 0.8, rings: 0.94};
function ringShadow(b, mode) {
	const B = b.ringSh || (b.ringSh = Rg.bands(b.seed).map(x => x.gap ? 0 : RING_SHADE[x.density] || 0.5));
	return {mode, inner: Rg.RING.inner, outer: Rg.RING.outer, k: mode == 1 ? RING_SHADE.world : RING_SHADE.rings, bands: B};
}
/* (the same item) and what is near a ringed world: its rings' asteroids, ships, containers, ports and wrecks on its ground take the
   shadow where they are, each as a whole (meshes.js nearRings), through their own light's colour, which the renderer draws
   in batches as before. ringedNow: this frame's ringed worlds, none but at Ultra */
let ringedNow = [];
const ringedOf = (cam, sun) => scene.bodies.filter(b => b.ring && b.kind == 'planet' && len(sub(b.pos, cam.p)) < b.radius * Me.NEAR.far[1] + 1e5).map(b => { const bf = Sc.bodyFrame(b, 0), L = norm(sub(sun.pos, b.pos)); return {b, bf, L: [dot(L, bf.x), dot(L, bf.y), dot(L, bf.z)], bands: ringShadow(b, 1).bands} });
function ringLit(p) {
	let k = 1;
	for (const {b, bf, L, bands} of ringedNow) { const d = sub(p, b.pos); if (len(d) >= b.radius * Me.NEAR.far[1]) continue;
		k *= Me.nearRings([dot(d, bf.x) / b.radius, dot(d, bf.y) / b.radius, dot(d, bf.z) / b.radius], L, bands, Rg.RING.inner, Rg.RING.outer, RING_SHADE, Rg.RING.thick / b.radius) }
	return k;
}
/* (not the worlds themselves (disc) nor another's ground: only what is small beside a world) */
function ringShade(items) {
	if (!ringedNow.length) return; let n = 0;
	for (const it of items) { if (it.rsh || it.lc || it.disc || it.sprite || !it.light || /^ter:/.test(it.id)) continue; const k = ringLit(it.pos); if (k < 0.999) { it.lc = [k, k, k]; n++ } }
	game.lod.shaded = n;
}
/* (Ultra worlds Part 4) the worlds near by that are drawn from maps. A companion star's worlds have ids of its own, as in galaxy.js */
const WMAPS = Mw5.keeper({maps: window.RiftMaps, hash: G.hashStr, id: b => G.worldId({id: game.star.id + (b.src.host ? ':' + b.src.host : '')}, b.src), age: () => game.star.age || 0, renderer: () => R, alive: b => !!scene && scene.bodies.includes(b)});
/* a planet's average colour, for its sprite and the Canvas fallback's disc */
function avgColour(b) {
	const pw = Me.plainWorld(b), f = pw ? pw.colour : Me.planetColour(b.type, b.seed), c = [0, 0, 0], r = G.rng(7); let n = 0;   /* (a world with a map: the map's colours, with or without it) */
	for (let k = 0; k < 200; k++) { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z), v = f([q * Math.cos(a), q * Math.sin(a), z]); c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; n++ }
	return c.map(x => x / n);
}
/* ---------------- terrain (landing L1.3) ----------------
   Within 400 km of an airless world the tiles of its terrain (terrain.js) are built, a few milliseconds a frame,
   nearest first; under 200 km, once the tiles in view are ready, they're drawn in place of the world's sphere. Tiles
   unused for 10 s are let go. On low quality the tiles are half as fine and the budget half as big. */
const TILES = {world: null, res: 0, built: new globalThis.Map(), used: new globalThis.Map(), sweep: 0};   /* (Map here is the star map) */
function terrainItems(b, items, bf, sun, rsh) {
	if (R.kind != 'webgl' || b.kind != 'planet' || b.atmo || (b.src && b.src.gas)) return false;
	const camD = sub(game.camP || s.p, b.pos), alt = len(camD) - b.radius;
	if (alt > Te.prebuildOf(b)) return false;
	const low = quality == 'low', res = low ? Te.TER.lowRes : Te.TER.res, budget = (low ? Te.TER.lowBudget : Te.TER.budget) * (game.dynTer || 1) * (lowPower() ? LOWPOWER.terBudget : 1);
	if (TILES.world != b.name || TILES.res != res) { for (const k of TILES.built.keys()) R.drop(k); TILES.built.clear(); TILES.used.clear(); TILES.world = b.name; TILES.res = res }
	const id = t => 'ter:' + res + ':' + Te.key(t), camL = [dot(camD, bf.x), dot(camD, bf.y), dot(camD, bf.z)];
	const sel = Te.select(b, camL, {res, budget, split: lowPower() ? LOWPOWER.split : undefined, built: k => TILES.built.has('ter:' + res + ':' + k)});
	/* build: what's drawn first (the six faces to start with), then the children wanted, nearest first, in about 2 ms */
	const need = sel.draw.filter(t => !TILES.built.has(id(t))).concat(sel.want), t0 = performance.now();
	for (const t of need) {
		if (TILES.built.has(id(t))) continue;
		if (performance.now() - t0 > 2) break;
		const m = Te.build(b, t, res); R.upload(id(t), m.mesh); TILES.built.set(id(t), {centre: m.centre, tris: m.tris});
	}
	/* let go of tiles unused for 10 s (once a second) */
	if (game.t - TILES.sweep > 1) { TILES.sweep = game.t; for (const [k, at] of TILES.used) if (game.t - at > 10) { R.drop(k); TILES.built.delete(k); TILES.used.delete(k) } }
	if (alt > Te.nearOf(b) || !sel.draw.every(t => TILES.built.has(id(t)))) return false;
	const rot = mat3(bf.x, bf.y, bf.z);
	let tris = 0;
	for (const t of sel.draw) {
		const k = id(t), T = TILES.built.get(k), c = T.centre, pos = add(b.pos, add(add(mul(bf.x, c[0]), mul(bf.y, c[1])), mul(bf.z, c[2])));
		items.push({id: k, pos, rot, light: norm(sub(sun.pos, pos)), amb: 0.03, rsh: rsh ? Object.assign({at: mul(c, 1 / b.radius), unit: 1 / b.radius}, rsh) : null}); TILES.used.set(k, game.t); tris += T.tris;
	}
	game.lod.terrain = {world: b.name, tiles: sel.draw.length, tris, built: TILES.built.size, deepest: Math.max(...sel.draw.map(t => t.L))};
	return true;
}
const mat3 = (x, y, z) => [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]];
/* (0.8.2) a ship's guns on their hardpoints (arms.js), aiming where they aim, as draw items; their muzzle flashes */
function armsItems(sh, cs, shipLen, items, glows) {
	const out = []; Ar.frame(sh, cs, shipLen, game.t, game.dtDraw || 1 / 60, out, glows);
	for (const it of out) items.push({id: it.id, pos: it.pos, rot: mat3(mul(it.r, it.scale), mul(it.u, it.scale), mul(it.f, it.scale)), light: norm(sub(scene.bodies[0].pos, it.pos)), amb: 0.18});
}
/* where a surface port stands now: on its world (turning), at its site's levelled ground; its axes x east, y north,
   z up (surface.js's model axes) */
const SURF_LOD = {far: 5e4, hi: 8000};
function surfacePortAt(sp) {
	const b = sp.body, d = sp.dir, bf = Sc.bodyFrame(b, Sc.turnOf(b, spinDay(), game.t)), W = v => add(add(mul(bf.x, v[0]), mul(bf.y, v[1])), mul(bf.z, v[2]));
	if (sp.h == null) sp.h = Te.height(b, d);
	const e0 = Math.hypot(d[0], d[1]) > 1e-6 ? [-d[1], d[0], 0] : [1, 0, 0], el = Math.hypot(...e0), e = e0.map(x => x / el), n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
	const up = W(d);
	return {pos: add(b.pos, mul(up, b.radius + sp.h)), up, rot: mat3(W(e), W(n), up)};
}
/* the 3D view's resolution: the screen's, times the Resolution setting, times the automatic resolution's scale */
function sizeCanvas() {
	const v = game.lastView; if (!v) return;
	const gl = $('gl'), d = (lowPower() ? Math.min(v.dpr, 1) * LOWPOWER.res : v.dpr) * game.settings.graphics.res / 100 * (game.dynRes || 1);
	gl.width = Math.max(64, Math.round(v.cw * d)); gl.height = Math.max(48, Math.round(v.ch * d));
}
/* automatic resolution: every 2 s, under 28 fps the scale steps down (to half the screen's resolution at most), and
   then, still under, the terrain's triangle budget (to a quarter at most: with antialiasing off, triangles cost as much
   as pixels on a software renderer). Above 52 the terrain comes back first, then the resolution (at most every 4 s,
   so it settles rather than swings) */
const DYN = {low: 28, high: 52, down: 0.85, up: 1.1, floor: 50, terFloor: 0.25, every: 2, upEvery: 4};
const ultraMeasure = (fps, secs, floor) => { if (Ux.offer(game.ultraSt || (game.ultraSt = {}), {fps, secs, ultra: ultraOn(), floor})) ultraOffer() };
function adaptRes() {
	const now = performance.now(), D = game.dyn || (game.dyn = {t0: now, n: 0, upAt: 0});
	if (!game.settings.graphics.autoRes && (game.dynRes || 1) != 1) { game.dynRes = 1; sizeCanvas() }   /* (switched off: whole again at once, not at the next look two seconds on) */
	D.n++; if (now - D.t0 < DYN.every * 1000) return;
	const secs = (now - D.t0) / 1000, fps = D.n / secs, set = game.settings.graphics.res; D.t0 = now; D.n = 0;
	/* (Ultra worlds Part 7 item 1) at Ultra, under 30 frames a second with nothing lower for the automatic resolution to go to
	   (or with it off): the offer to go back to High */
	ultraMeasure(fps, secs, !game.settings.graphics.autoRes || (game.dynRes || 1) <= Math.min(1, DYN.floor / set) + 1e-3);
	if (!game.settings.graphics.autoRes) { game.dynTer = 1; return }
	const k = game.dynRes || 1, min = Math.min(1, DYN.floor / set), t = game.dynTer || 1, terrain = !!game.lod.terrain;
	let next = k;
	if (fps < DYN.low && k > min) next = Math.max(min, k * DYN.down);
	else if (fps < DYN.low && terrain && t > DYN.terFloor) game.dynTer = Math.max(DYN.terFloor, t * DYN.down);
	else if (fps > DYN.high && now - D.upAt > DYN.upEvery * 1000 && (t < 1 || k < 1)) { D.upAt = now; if (t < 1) game.dynTer = Math.min(1, t * DYN.up); else next = Math.min(1, k * DYN.up) }
	if (Math.abs(next - k) > 1e-3) { game.dynRes = next; sizeCanvas() }
}
/* (0.9.28) low-power mode's clock: when the next frame is due (ms), or null if this one comes too soon. Kept in step from
   one due time to the next: counted from the last frame drawn, a browser giving 32 frames a second had every one drawn */
function drawDue(due, now) { const step = 1000 / LOWPOWER.fps; return due && now < due - 4 ? null : due && now < due + step ? due + step : now + step }
function draw() {
	chatStep(performance.now());   /* (0.9.112) */
	{ const now = performance.now(); LAMPS.dt = Math.min(0.1, Math.max(0, (now - (LAMPS.last || now)) / 1000)); LAMPS.last = now }   /* (0.9.4) */
	if (!s) return;
	/* docked, the port's screens cover the view: nothing to draw behind them */
	if (game.docked && Port.isOpen()) return;
	adaptRes();
	/* (0.5.3) low-power mode draws at most 30 frames a second, by the clock, whatever the screen's rate (the game itself
	   still steps 60 times a second; the automatic resolution, above, counts the browser's frames) */
	if (lowPower()) { const due = drawDue(game.drawAt, performance.now()); if (due == null) return; game.drawAt = due }
	{ const now = performance.now() / 1000; game.dtDraw = Math.min(0.1, Math.max(0.001, now - (game.armsAt || now - 1 / 60))); game.armsAt = now }   /* (0.8.2: the guns' turning, between frames drawn) */
	/* the cockpit, or (0.4.3) third person: a little above and behind the ship, looking where it looks */
	const B = R.basis(s.q), cam = bigOn() && !game.scope ? helmCam(B) : game.chase ? {p: add(add(s.p, mul(B.f, -ship.length * VIEW.back)), mul(B.u, ship.length * VIEW.up)), q: s.q} : {p: add(s.p, mul(B.f, ship.length * 0.3)), q: s.q};
	if (!bigOn()) cam.q = Tc.lookQ(s.q, game.touch);   /* (0.5.3: looking round, by a drag on a touch screen; a big ship's view is its own: helmCam) */
	if (game.scope) { cam.p = add(s.p, mul(B.f, ship.length * 0.3)); cam.q = Sc.lookRotation(game.scope.f, game.scope.up) }   /* (the telescope: from the nose, the way it looks) */
	const sun = scene.bodies[0], items = [], glows = [], CB = R.basis(cam.q), kpx = Hh / 2 / Math.tan(fovNow() / 2 * Math.PI / 180); let hole = null;
	/* how many pixels across a thing of radius r at p looks */
	/* (a thing behind the camera is out of sight, unless it's so close it reaches round: then in full) */
	const px = (p, r) => { const d = sub(p, cam.p), z = dot(d, CB.f); return z > 0 ? r / z * kpx : len(d) < 3 * r ? Infinity : 0 };
	game.lod = {sprites: 0, meshes: 0, station: '', terrain: null};
	game.cam = cam; game.camP = cam.p; game.camF = CB.f;   /* (0.8.2: the reticle's way) */
	/* (0.8.0) the sound's ears: the camera's facing; and the nearest ships' engines, from where they are */
	if (Snd.listen) {
		Snd.listen(CB.f, CB.u, game.chase);
		const near = []; for (const n of game.cruise.on ? [] : game.npcs) { if (n.cs.dead || !n.s || n.role == 'turret' || n.warden || n.role == 'depot' || n.drone) continue; const d = len(sub(n.s.p, cam.p)); if (d < 2500) near.push({n, d}) }
		near.sort((a, b) => a.d - b.d);
		Snd.ships(game.docked ? [] : near.slice(0, 4).map(({n}) => ({id: n.id, rel: sub(n.s.p, cam.p), vel: sub(n.s.v, s.v), thrust: n.thr == null ? 0.4 : n.thr, size: n.ship ? n.ship.length : 20})));
	}
	/* the airless world nearest the camera, within reach of its terrain */
	let ground = null, gd = Infinity; for (const b of scene.bodies) { if (b.kind != 'planet' || b.atmo) continue; const a = len(sub(cam.p, b.pos)) - b.radius; if (a < Te.prebuildOf(b) && a < gd) { gd = a; ground = b } }
	/* (Ultra worlds Part 6, clouds.js) and a world with air has its clouds, as they stand on this game day (with their switch on) */
	const cloudsOn = ultraOn() && game.settings.graphics.fx.clouds !== false, cloudOf = b => cloudsOn && b.src ? Cd.params(b.src, game.day, b.seed) : null;
	/* (Ultra worlds Parts 4 and 5, mapworld.js) and a world people could think of living on is drawn from its map, once that is read (noMaps: the tests', to compare) */
	/* (the owner, 2026-12-29) at High as well, from a map half as fine and without Ultra's clouds and effects; never at Low, in low-power mode or without a graphics card */
	const mapsOn = ultraOn() || game.settings.graphics.quality != 'low' && !lowPower() && R.kind == 'webgl';
	const mapOf = (b, near) => mapsOn && !game.noMaps && b.src ? WMAPS.of(b, near, ultraOn()) : null;
	const ringSh = ultraOn() && !game.noRingSh;   /* (Ultra worlds Part 5 item 5: at Ultra a ringed world and its rings shade each other; noRingSh: the tests', to compare) */
	ringedNow = ringSh ? ringedOf(cam, sun) : [];
	for (const b of scene.bodies) {
		const lightDir = norm(sub(sun.pos, b.pos)), bf = Sc.bodyFrame(b, Sc.turnOf(b, spinDay(), game.t)), rot = mat3(mul(bf.x, b.radius), mul(bf.y, b.radius), mul(bf.z, b.radius));
		const far = px(b.pos, b.radius * (b.ring ? 2.3 : 1)) < LOD.spritePx, atmo = b.atmo ? Me.atmosphere(b.type) : null;
		if (b.bh) {
			/* a black hole: a dark disc in a ring of glowing accretion, far bigger than its horizon */
			/* (the Maw is a hundred thousand times as wide: its glow stays close in, and up close it's drawn as a disc only) */
			/* (M6.1, docs/plan-rifthelm-core.md: "The Maw drawn right") once it is more than a point: its shadow at its true
			   size (2.6 radii from afar, 45 degrees each way from the safety's three), the photon ring, the disc from three
			   radii out, turning, the near side brighter (maw.js); with a graphics card the sky bent round it. The glow of
			   before fades as it grows, and is all there is from far off */
			const huge = b.radius > 1e8, sh = huge ? 1.5 : 3, hs = Mw ? Mw.seen({pos: b.pos, rs: b.radius}, cam.p, fovNow(), Hh) : null, far = hs && hs.draw ? hs.far : 1;
			if (hs && hs.draw) hole = {pos: b.pos, rs: b.radius, axis: holeAxis(b), t: game.t, lens: holeLens(), slow: !!game.settings.a11y.motion, out: huge ? Mw.MAW.out : 14};
			else items.push({id: b.name, pos: b.pos, rot, light: lightDir, amb: 0, disc: {radius: b.radius * sh, col: [0, 0, 0]}, sprite: {radius: b.radius * sh, col: [0, 0, 0]}});
			game.hole = hole ? {lens: hole.lens, px: hs.px, ro: hs.ro} : null;
			if (far > 0.01) { glows.push({pos: b.pos, radius: b.radius * (huge ? 4 : 60), col: [1, 0.55, 0.25], alpha: 0.85 * far, scale: 4, min: 0.03});
				glows.push({pos: b.pos, radius: b.radius * (huge ? 2.5 : 20), col: [0.75, 0.6, 1], alpha: (0.5 + 0.15 * Math.sin(game.t * 0.7)) * far, scale: 3, min: 0.012}) }
		} else if (b.kind == 'star') {
			const c = Me.starColour(b.T);
			items.push({id: b.name, pos: b.pos, rot, light: lightDir, amb: 1, disc: {radius: b.radius, col: c, glow: true}, sprite: far ? {radius: b.radius, col: c, glow: true} : null});
			glows.push({pos: b.pos, radius: b.radius, col: c, alpha: b.companion ? 0.5 : 0.9, scale: 7, min: b.companion ? 0.015 : 0.05});
		} else {
			const wm = mapOf(b, px(b.pos, b.radius) > Mw5.M.near), pal = wm && wm.pal || b.pal || (b.pal = avgColour(b)); b.mapNow = wm && !far ? wm.map : null;
			/* close to an airless world, its terrain's tiles stand in for the sphere */
			if (b == ground && terrainItems(b, items, bf, sun, ringSh && b.ring ? ringShadow(b, 1) : null)) { if (b.ring) items.push({id: b.name + ':rings', pos: b.pos, rot, light: lightDir, amb: 0.45, fade: RING_FADE, rsh: ringSh ? ringShadow(b, 2) : null}); game.lod.meshes++; continue }
			const cp = cloudOf(b); b.cloudNow = cp;
			items.push({id: b.name, pos: b.pos, rot, light: lightDir, atmo: atmo && ultraOn() && Mw5.airGlow(b.src) || atmo, map: b.mapNow, cloud: far ? null : cp, rsh: ringSh && b.ring && !far ? ringShadow(b, 1) : null, city: lowPower() && cityOf(b) ? cityOf(b).concat(1) : cityOf(b), cityC: b.cityC,   /* (0.9.10: in low-power mode, each region's glow without its lamps) */
				 disc: {radius: b.radius, col: pal}, sprite: far ? {radius: b.radius, col: Mw5.hazed(cp ? Cd.tinted(pal, cp) : pal, wm && wm.haze)} : null});   /* (from afar, its colour with its clouds over it, and a Wasteland's haze over both) */
			/* (M6.1, "Crowded light") mid-pass: the neighbour's light on the far side of every world, in its colour (the
			   starlight the renderer already puts opposite the sun, made that much stronger: no new light in the shader) */
			if (game.pass) { const pc = Me.starColour(game.pass.T), k = Core.CORE.pass.light * game.pass.k, it = items[items.length - 1]; it.lc = [1, 1, 1]; it.ac = [1 + pc[0] * k, 1 + pc[1] * k, 1 + pc[2] * k] }
			if (b.ring && !far) items.push({id: b.name + ':rings', pos: b.pos, rot, light: lightDir, amb: 0.45, fade: RING_FADE, rsh: ringSh ? ringShadow(b, 2) : null});   /* rings scatter light: lit even edge-on; (L3.2) their flat bands fade out up close, where their asteroids are */
		}
		game.lod[far ? 'sprites' : 'meshes']++;
	}
	if (st) {
		const sl = norm(sub(sun.pos, st.c)), sd = len(sub(st.c, cam.p));
		if (sd > LOD.stationLo) { items.push({id: 'station:far', pos: st.c, light: sl, sprite: {radius: st.def.radius * 0.4, col: [0.6, 0.62, 0.66]}}); game.lod.station = 'sprite' }
		else {
			const det = sd < LOD.stationHi ? 'hi' : 'lo'; game.lod.station = det;
			for (const sp of [1, -1, 0]) {
				const a = Sc.angleAt(st, game.t, sp), c = Math.cos(a), sn = Math.sin(a);
				items.push({id: 'station:' + det + ':' + sp, pos: st.c, rot: mat3(add(mul(st.x, c), mul(st.y, sn)), add(mul(st.x, -sn), mul(st.y, c)), st.axis), light: sl, amb: 0.12, skin: skinOfPort(game.port), prec: st.cls == 'anchorage' ? [1, game.t, st.precSeed || (st.precSeed = 1 + [...String(scene.star.id)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 3989, 7)), 5.5] : null});   /* (0.9.8: its stone, circuits and lights) */
				/* (0.9.4) its running lights, each turning with its part */
				if (!(game.port && (game.port.anchorage || game.port.maw && game.star.rift))) lampsOf((st.lamps || (st.lamps = Sb.station(st.def, st.parts))).filter(L => L.spin == sp), st.c, add(mul(st.x, c), mul(st.y, sn)), add(mul(st.x, -sn), mul(st.y, c)), st.axis, lampK(st, st.c, LAMPS.dt), game.t, 0, 0, cam.p);
			}
		}
	}
	/* (the drydock: drawn as the port is; it does not turn; its lights as a port's, the lane lights too) */
	if (dd) {
		const sl = norm(sub(sun.pos, dd.c)), sd = len(sub(dd.c, cam.p));
		if (sd > LOD.stationLo) items.push({id: 'drydock:far', pos: dd.c, light: sl, sprite: {radius: dd.def.radius * 0.4, col: [0.6, 0.62, 0.66]}});
		else { const det = sd < LOD.stationHi ? 'hi' : 'lo';
			items.push({id: 'drydock:' + det + ':0', pos: dd.c, rot: mat3(dd.x, dd.y, dd.axis), light: sl, amb: 0.12, skin: skinOfPort(game.port), prec: dd.def.prec ? [1, game.t, st.precSeed || 7, 5.5] : null});   /* (a Precursor one: their stone, circuits and lights) */
			if (!dd.def.prec && !(game.port && game.port.maw && game.star.rift)) lampsOf(dd.lamps || (dd.lamps = Sb.station(dd.def, dd.parts)), dd.c, dd.x, dd.y, dd.axis, lampK(dd, dd.c, LAMPS.dt), game.t, 0, 0, cam.p);
			else lampsOf(dd.glow || (dd.glow = Sb.precLane(dd.def)), dd.c, dd.x, dd.y, dd.axis, lampK(dd, dd.c, LAMPS.dt), reduceFlash() ? 0 : game.t, 0, 0, cam.p) }   /* (the anchorages': a faint lane of the Precursors' own glow, plan Part 6; still, where flashing is reduced) */
	}
	/* surface ports (L2.3): their models on their levelled sites, upright to the local up; within 50 km (beyond, the
	   world's sphere stands in), in full detail within 8 km */
	game.lod.ports = 0;
	for (const sp of game.surfacePorts || []) {
		const at = surfacePortAt(sp), d = len(sub(at.pos, cam.p)); if (d > SURF_LOD.far) continue;
		const det = d < SURF_LOD.hi ? 'hi' : 'lo', id = 'port:' + sp.q.id + ':' + det;
		if (!game.portMeshes.has(id)) { game.portMeshes.add(id); R.upload(id, window.RiftSurface.meshes(sp.layout || (sp.layout = window.RiftSurface.layout(sp.q.kind, sp.q.seed)), det)) }
		items.push({id, pos: at.pos, rot: at.rot, light: norm(sub(sun.pos, at.pos)), amb: 0.12, skin: skinOfPort(sp.q)}); game.lod.ports++;
		lampsOf(sp.lamps || (sp.lamps = Sb.surface(window.RiftSurface.parts(sp.layout))), at.pos, at.rot.slice(0, 3), at.rot.slice(3, 6), at.rot.slice(6, 9), lampK(sp, add(at.pos, mul(at.up, 30)), LAMPS.dt), game.t, 0, SURF_LOD.far, cam.p);   /* (0.9.4) */
		/* (L2.4) the pad you're cleared for: a ring of light in its size's colour, over the pad */
		const cl = game.clearance;
		if (cl && cl.pad && cl.port == sp.q.id) { const Ly = sp.layout, pd = Ly && Ly.pads.find(p => p.n == cl.pad), Su = window.RiftSurface;
			if (pd) { const ex = at.rot.slice(0, 3), ny = at.rot.slice(3, 6), col = (Su.PAD[pd.size] || Su.PAD.S).light, k = 0.6 + 0.4 * Math.sin(game.t * 4);
				for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; glows.push({pos: add(add(add(at.pos, mul(ex, pd.c[0] + Math.cos(a) * pd.r)), mul(ny, pd.c[1] + Math.sin(a) * pd.r)), mul(at.up, 3)), radius: Math.max(2, pd.r * 0.06), col, alpha: k, scale: 3, min: 0.004}) } } }
	}
	crashDraw(items, cam, sun);
	gsDraw(items, cam, sun); looseDraw(cam, sun);   /* (L4.2) the ruins on the ground; (L4.4) loose ground */
	if (game.chase && !game.scope) items.push(Object.assign({id: 'ship', pos: s.p, rot: mat3(B.r, B.u, B.f), light: norm(sub(sun.pos, s.p)), amb: 0.15, skin: baseShip && baseShip.precursor ? -1 : SKIN.own, ...(baseShip && !baseShip.precursor && paintItem(baseShip, game.P && game.P.ship && game.P.ship.paint) || {})}, cloaked() ? {fade: [Cl.CLOAK.alpha, -1]} : {}));   /* (0.5.9: under the cloaking field, a faint ghost) */
	if (game.chase && !game.scope && !cloaked()) lampsOf(shipLamps(ship.length, false, baseShip), s.p, B.r, B.u, B.f, baseShip && baseShip.precursor ? 0 : lampK(s, s.p, LAMPS.dt), game.t, 0, 0, cam.p);   /* (0.9.4) */
	if (game.chase && !game.scope && quality != 'low' && game.pcs) armsItems(s, game.pcs, ship.length, items, glows);   /* (0.8.2: your guns, seen from behind) */
	/* other ships, always in full; bolts and missiles as glows; explosions as growing glows */
	const inCz = game.cruise.on;   /* (0.9.87: from cruise, nothing of normal space but its places) */
	cruDraw(items, glows, cam, sun); if (DEBUG) game.dbgItems = items;   /* (for the tests: what was drawn) */
	for (const n of game.npcs) {
		if (n.cs.dead || inCz || n.drone) continue;   /* (a drone: proDraw) */
		const nb = R.basis(n.s.q);
		if (n.member != null && n.docked) continue;   /* (0.6.1: a wing pilot docked) */
		if (n.warden) continue;   /* (L4.2b: a warden is its tower, drawn with the site) */
		const rift = n.role == 'riftborn' && !n.echo && game.npcMeshes.has('rift:' + n.ship.length);   /* (0.9.6: its own hull, veined with light, each ship's veins its own) */
		items.push(Object.assign({id: rift ? 'rift:' + n.ship.length : npcKey(n), pos: n.s.p, rot: mat3(nb.r, nb.u, nb.f), light: norm(sub(sun.pos, n.s.p)), amb: 0.15, skin: skinOfShip(n), liv: liveryOf(n), ...(paintItem(n.ship, paintOf(n)) || {}), vein: rift || n.echo ? [1, game.t + (n.lampPh || 0) * 3.4, Math.floor((n.lampPh || 0) * 997) + 1, n.ship.length / 2] : null}, n.member != null && n.cloak == 2 ? {fade: [Cl.CLOAK.alpha * 1.6, -1]} : {}));   /* (a cloaked friend: a faint outline) */
		if (quality != 'low' && !rift && n.cs && len(sub(n.s.p, cam.p)) < (n.ship.length > 100 ? Ar.ARMS.farBig : Ar.ARMS.far)) armsItems(n.s, n.cs, n.ship.length, items, glows);   /* (0.8.2) */
		/* (0.9.4) its running lights (each ship's flashes at its own moment); a Riftborn hull's own glow; none on a cloaked ship or a Precursor craft */
		if (n.cloak != 2 && n.role != 'turret' && n.role != 'depot') { const rb = n.role == 'riftborn', pre = !rb && skinOfShip(n) == -1, dk = lampK(n, n.s.p, LAMPS.dt);
			if (!pre) lampsOf(shipLamps(n.ship.length, rb, n.ship), n.s.p, nb.r, nb.u, nb.f, rb ? Sb.STROBE.bioDay + (1 - Sb.STROBE.bioDay) * dk : dk, game.t, n.lampPh == null ? (n.lampPh = Math.random()) : n.lampPh, Sb.STROBE.shipFar * (n.ship.length > 100 ? 2 : 1), cam.p) }
	}
	/* (0.9.100) your own carrier where it is parked: its model, or a point of light from afar */
	if (game.cs) { const A = game.cs.at, sl = norm(sub(sun.pos, game.cs.pos));
		if (len(sub(game.cs.pos, cam.p)) > LOD.stationLo) items.push({id: 'owncarrier:far', pos: game.cs.pos, light: sl, sprite: {radius: 500, col: [0.6, 0.62, 0.66]}});
		else { items.push({id: 'owncarrier', pos: game.cs.pos, rot: mat3(A.right, A.up, A.fwd), light: sl, amb: 0.18});
			/* its pads' lamps (plan Part 9, item 6): at each pad's corners, green for a free pad, red for one taken; the pilot's own
			   pad pulses green */
			const C9 = game.atc && game.atc[CARRIER_ID], mine = game.clearance && game.clearance.port == CARRIER_ID ? game.clearance.pad : null, K9 = window.RiftCarriers, D9 = K9.deckOf('carrier');
			if (D9) for (const p0 of D9.pads) { const pad = carrierPad(p0.n), held = C9 && C9.pads.find(x => x.n == p0.n && x.who), me = mine == p0.n, col = me || !held ? [0.25, 0.95, 0.4] : [0.95, 0.2, 0.15], a = me ? 0.55 + 0.45 * Math.sin(game.t * 5) : 0.8;
				const hx = pad.kind == 'main' ? pad.hw : pad.r * 0.8, hz = pad.kind == 'main' ? pad.hl : pad.r * 0.8;
				for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) LAMPS.list.push({pos: add(pad.pos, add(add(mul(pad.right, sx * hx), mul(pad.fwd, sz * hz)), mul(pad.up, 3))), radius: pad.kind == 'main' ? 7 : 4, col, alpha: a, min: 0.004, what: 'pad', pad: p0.n}) }
			if (len(sub(game.cs.pos, cam.p)) < EDGE_FAR) edgeLamps('carrier', carrierFrame(), cam.p) } }
	lkDraw(items, sun, cam);   /* (tide.js) */
	if (game.site && game.site.kind == 'site' && game.site.colony.stage == 'building') {
		/* (0.9.97) level with its world: its keel towards the ground it builds on (it had lain as the galaxy's axes fell) */
		const F9 = siteFrame();
		items.push({id: 'constructor', pos: F9.pos, rot: mat3(F9.right, F9.up, F9.fwd), light: norm(sub(sun.pos, F9.pos)), amb: 0.2});
		/* (Part 9) its pads' lamps, near by: green where a pad is free, red where it is taken, the pilot's own pulsing */
		if (len(sub(F9.pos, cam.p)) < 12000) { const C9 = game.atc && Object.prototype.hasOwnProperty.call(game.atc, SITE_ID) ? game.atc[SITE_ID] : null, mine = game.clearance && game.clearance.port == SITE_ID ? game.clearance.pad : null, D9 = window.RiftCarriers.deckOf('constructor');
			if (D9) for (const p0 of D9.pads) { const pad = sitePad(p0.n), held = C9 && C9.pads.find(x => x.n == p0.n && x.who), me = mine == p0.n, col = me || !held ? [0.25, 0.95, 0.4] : [0.95, 0.2, 0.15], a = me ? 0.55 + 0.45 * Math.sin(game.t * 5) : 0.8;
				const hx = pad.kind == 'main' ? pad.hw : pad.r * 0.8, hz = pad.kind == 'main' ? pad.hl : pad.r * 0.8;
				for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) LAMPS.list.push({pos: add(pad.pos, add(add(mul(pad.right, sx * hx), mul(pad.fwd, sz * hz)), mul(pad.up, 3))), radius: pad.kind == 'main' ? 7 : 4, col, alpha: a, min: 0.004, what: 'sitepad', pad: p0.n}) }
			edgeLamps('constructor', F9, cam.p) }
	}
	const lowP = lowPower(), rockFar = r => !lowP ? LOWPOWER.rocksFar : r.radius < LOWPOWER.small ? LOWPOWER.smallRock : LOWPOWER.rocks;
	game.lod.rocks = 0;
	for (const r of inCz ? [] : game.rocks) { if (len(sub(r.pos, cam.p)) > rockFar(r)) continue; game.lod.rocks++; const a = r.radius * 0.001 + game.t * 0.02, co = Math.cos(a), si = Math.sin(a); items.push({id: r.mesh, pos: r.pos, rot: mat3([co, si, 0], [-si, co, 0], [0, 0, 1]), light: norm(sub(sun.pos, r.pos)), amb: 0.12}) }
	for (const c of inCz ? [] : game.cans) {
		if (len(sub(c.p, cam.p)) > 20000) continue;
		const ax = norm(c.spin), a = c.angle, co = Math.cos(a), si = Math.sin(a), rotAx = v => add(add(mul(v, co), mul(cross(ax, v), si)), mul(ax, dot(ax, v) * (1 - co)));
		if (c.pod) podLamp(c); else if (c.take) dsLamp(c); items.push({id: c.mesh || (c.ore ? 'ore' : 'can'), pos: c.p, rot: mat3(rotAx([1, 0, 0]), rotAx([0, 1, 0]), rotAx([0, 0, 1])), light: norm(sub(sun.pos, c.p)), amb: 0.2});
	}
	if (game.drones && !inCz) for (const d of game.drones.list) if (d.p && len(sub(d.p, cam.p)) < 20000) { items.push({id: 'drone', pos: d.p, rot: mat3([1, 0, 0], [0, 1, 0], [0, 0, 1]), light: norm(sub(sun.pos, d.p)), amb: 0.35}); if (reduceFlash() || (game.t * 2 + d.i * 0.37) % 1 < 0.5) glows.push({pos: d.p, radius: 1.2, col: [1, 0.8, 0.25], alpha: 0.9, scale: 3, min: 0.003}) }
	if (game.beacon) glows.push({pos: game.beacon.pos, radius: 12, col: [0.45, 0.8, 1], alpha: 0.6 + 0.4 * Math.sin(game.t * 3), scale: 6, min: 0.005});
	/* (0.8.2, arms.js) what's in flight: lasers' beams (a core in a halo), tracers, slugs' trails, missiles' exhaust */
	/* (0.9.28) glows are drawn behind everything solid: over an assault's world they'd be lost against it, so there they go
	   in with the lamps, which are drawn over the scene */
	const over = asView() && R.kind == 'webgl' && !lowPower() && game.settings.graphics.glow, fx = over ? [] : glows;
	if (!inCz) Ar.shots(game.shots, game.beams, game.t, fx); asDraw(items, sun, cam);
	for (const b of inCz ? [] : game.booms) { const k = (game.t - b.t) / b.life; fx.push({pos: b.pos, radius: b.r * (0.4 + k), col: b.col, alpha: Math.max(0, 1 - k), scale: 3, min: 0.01}) }
	if (over) for (const g of fx) LAMPS.list.push({pos: g.pos, radius: g.radius * g.scale / 3.2, col: g.col, alpha: g.alpha, min: g.min});
	glows.push({pos: add(cam.p, mul(game.coreDir, 1e18)), radius: 1e16, col: [1, 0.85, 0.6], alpha: 0.22, scale: 1, min: 0.6});
	/* (M6.1) in the Core: the backdrop's glow from every side, strongest towards the centre; the neighbours under 0.02 pc
	   as small discs in their own light; a star passing close, larger */
	if (game.coreSky) for (const d of Core.HAZE) glows.push({pos: add(cam.p, mul(d, 1e18)), radius: 1e16, col: [1, 0.86, 0.66], alpha: game.coreSky.haze * (1 + 0.8 * Math.max(0, dot(d, game.coreDir))), scale: 1, min: 1.5});
	for (const x of (game.nearStars || []).concat(game.pass ? [Object.assign({big: true, flux: 1e4}, game.pass)] : [])) {
		if (game.pass && !x.big && x.id == game.pass.id) continue;
		const c = Me.starColour(x.T), npx = x.big ? 5 + 4 * x.k : 1.6 + 0.5 * Math.log10(x.flux + 1), at = add(cam.p, mul(x.dir, 4e13)), r = 4e13 * npx / kpx;
		items.push({id: 'near:' + x.id, pos: at, light: x.dir, sprite: {radius: r, col: c, glow: true}});
		glows.push({pos: at, radius: r, col: c, alpha: x.big ? 0.9 : 0.5, scale: x.big ? 9 : 5, min: x.big ? 0.05 : 0.012});
	}
	const upost = ultraOn() ? Ux.post(game.settings.graphics, {flash: reduceFlash(), motion: !!game.settings.a11y.motion}, {lowPower: lowP, webgl: R.kind == 'webgl'}) : null;
	if (upost) { upost.t = game.t; upost.sun = sun && sun.kind == 'star' && !sun.bh ? {pos: sun.pos, radius: sun.radius, col: Me.starColour(sun.T)} : null }
	if (upost && upost.particles) particles(cam, CB, upost, inCz);
	/* the spotlights shine from the nose along it; night vision fades in and out over a quarter of a second */
	if (game.lights && !M.works(fit, 'power')) game.lights = false;
	if (game.nv && !M.works(fit, 'sensors')) game.nv = false;
	const fw = Fl.forward(s), spot = game.lights && !game.docked ? {pos: add(s.p, mul(fw, ship.length * 0.5)), dir: fw, strength: SPOT.strength, cos: Math.cos(SPOT.angle * Math.PI / 180), range: SPOT.range} : null;
	/* (0.9.4: the Canvas fallback has no lamps of its own: there they go in with the glows) */
	proDraw(items, cam, sun);
	ringShade(items);   /* (Ultra worlds Part 5 item 5) */
	const lamps = LAMPS.list; LAMPS.list = []; game.lampsShown = lamps;
	if (R.kind != 'webgl') for (const L of lamps) glows.push({pos: L.pos, radius: L.radius, col: L.col, alpha: L.alpha, scale: 3, min: 0.004});
	/* (Ultra worlds Part 7) at Ultra: the frame's effects (ultra.js post: each by its switch, calmer with Reduce flashing or
	   Reduce motion), the star they are worked out about, and the nebula */
	R.frame({cam, fov: fovNow(), items, glows: game.settings.graphics.glow && !lowP ? glows : [], lamps, spot, nightVision: game.nvK, hole, post: upost, nebula: upost ? 1 : 0});
	/* (the telescope) a world not yet observed is seen blurred: the more, the bigger it looks */
	const tb = scopeBlur(); game.scopeBlur = tb;
	gl.style.filter = game.vision && game.vision.blur > 0.01 && pilot.conscious ? 'blur(' + (game.vision.blur * 5).toFixed(1) + 'px)' : tb > 0.3 ? 'blur(' + tb.toFixed(1) + 'px)' : '';
	if (game.mapOpen) { const ctx = view.begin(); if (Math.floor(map.day * 24) != Math.floor(game.day * 24)) { map.assaults = asMarks(); map.yards = yardList() } map.day = game.day;   /* (the assaults' marks: made again by the hour, now that the clock runs) */ map.fuel = game.fuelU / Fu.stockUnits(ship); map.stock = Fu.stockUnits(ship); map.cruiser = cruMark(); map.wake = wakeMark(); map.high = highMark(); map.draw(ctx, W, Hh, game.t); if (game.pro) proMapMark(); return }
	hudDraw(cam);
}
/* (plan-rifthelm-drydock-sectors.md Part 9, item 6) the lights along a deck's edge: carriers.js edgeLights, by the side they are seen from */
const EDGE_FAR = 15000, EDGES = Object.create(null);
function edgeLamps(kind, F, eye) {
	const E9 = EDGES[kind] || (EDGES[kind] = window.RiftCarriers.edgeLights(kind)), K = Sb.COL, turn = v => add(add(mul(F.right, v[0]), mul(F.up, v[1])), mul(F.fwd, v[2]));
	for (const e of E9) { const pos = add(F.pos, turn(e.p)), out = turn(e.out), own = dot(sub(eye, pos), out) >= 0; if (!own && !e.two) continue; LAMPS.list.push({pos, radius: kind == 'carrier' ? 5 : 3, col: Sb.faceCol({col: K.green, back: K.red}, pos, eye, out), alpha: Sb.LANE.day, min: 0.003, what: 'edge'}) }
}
/* ---------------- (0.9.82) the target display's wireframe (wire.js; hud.js draws it) ----------------
   The target's own model, as the renderer has it, made into lines once and kept; each frame the lines are turned to
   the view. A port's spun and unspun parts each turn as they do in the scene. */
/* (a plain object: Map is the galaxy map here. 0.9.94: one with no prototype. The key 'constructor', a colony's constructor ship,
   found Object's own constructor in a {} and the HUD failed on every frame from the moment a beacon was dropped: since 0.9.82
   no colony could be built) */
let wireCache = Object.create(null), wireKept = 0, wireBuf = null, wirePart = null;
function wireKeep(k, make) {
	let e = wireCache[k];
	if (!e) { if (wireKept > 48) { wireCache = Object.create(null); wireKept = 0 } try { e = make() } catch (x) { e = null } if (!e || !e.length || !e.some(q => q.E && q.E.n)) e = [{E: Wi.marker()}]; wireCache[k] = e; wireKept++ }
	return e;
}
function wireParts(Tg) {
	if (isPort(Tg)) return wireKeep('st:' + Tg.def.name + ':' + Tg.def.size + ':' + Tg.def.radius, () => { const G = Me.station(Tg.def, Tg.parts, 'lo'), r = Math.max(...G.map(g => Wi.radius(g.mesh.p))), n = Math.max(1, G.length); return G.map(g => ({E: Wi.edges(g.mesh.p, {r, max: Math.ceil(Wi.WIRE.max * 1.4 / n)}), spin: g.spin})) });
	if (Tg.drone) return wireKeep('drone', () => [{E: Wi.edges(proDroneMesh().p)}]);
	if (Tg.kind == 'ship') { const rift = Tg.role == 'riftborn'; return wireKeep((rift ? 'rift:' : 'ship:') + (Tg.ship.id || '') + ':' + Tg.ship.length, () => [{E: Wi.edges((rift ? Me.riftborn(Tg.ship.length, 'low') : Me.ship(Tg.ship.length, 'low', Tg.ship)).p)}]) }
	if (Tg.kind == 'canister') return wireKeep('can', () => [{E: Wi.edges(Me.box([0, 0, 0], [0.8, 0.8, 1.3], [0, 0, 0, 0]).p)}]);
	if (Tg.kind == 'asteroid') return wireKeep('rock:' + Tg.radius + ':' + Tg.shape, () => [{E: Wi.edges(Me.rock(Tg.radius, 11 + (Tg.shape || 0) * 17 + Tg.radius, game.field ? game.field.fieldKind : 'rocky').p, {angle: 16})}]);
	if (Tg.kind == 'wreck') return wireKeep('wreck:' + (Tg.rift ? 'rift:' : '') + Tg.length, () => [{E: Wi.edges(Me.wreck(Tg.length, 'low', 7, Tg.rift).p)}]);
	if (Tg.kind == 'carrier') return wireKeep('owncarrier', () => [{E: Wi.edges(Me.ownCarrier(1800, 'low').p)}]);   /* (0.9.100) */
	if (Tg.kind == 'site' && Tg.colony && Tg.colony.stage == 'building') return wireKeep('constructor', () => [{E: Wi.edges(Me.constructorShip(600, 'low').p)}]);
	if (Tg.kind == 'planet' || Tg.kind == 'star' || Tg.bh) return wireKeep('sphere', () => [{E: Wi.sphere()}]);
	if (Tg.kind == 'ring' || Tg.kind == 'field') return wireKeep('rings', () => [{E: Wi.rings(0.55)}]);
	return wireKeep('marker', () => [{E: Wi.marker()}]);
}
function wireBasis(Tg, part) {
	if (isPort(Tg)) { const a = Sc.angleAt(Tg, game.t, part.spin || 0), c = Math.cos(a), sn = Math.sin(a); return {r: add(mul(Tg.x, c), mul(Tg.y, sn)), u: add(mul(Tg.x, -sn), mul(Tg.y, c)), f: Tg.axis} }
	if (Tg.kind == 'ship' && Tg.s && Tg.s.q) return R.basis(Tg.s.q);
	if (Tg.kind == 'canister' && Tg.spin) { const ax = norm(Tg.spin), a = Tg.angle || 0, co = Math.cos(a), si = Math.sin(a), rot = v => add(add(mul(v, co), mul(cross(ax, v), si)), mul(ax, dot(ax, v) * (1 - co))); return {r: rot([1, 0, 0]), u: rot([0, 1, 0]), f: rot([0, 0, 1])} }
	if (Tg.kind == 'asteroid') { const a = Tg.radius * 0.001 + game.t * 0.02, co = Math.cos(a), si = Math.sin(a); return {r: [co, si, 0], u: [-si, co, 0], f: [0, 0, 1]} }
	if (Tg.kind == 'wreck' && Tg.rot) return Tg.rot;
	if (Tg.kind == 'carrier') return {r: Tg.at.right, u: Tg.at.up, f: Tg.at.fwd};
	const b = Tg.kind == 'ring' ? Tg.body : Tg.kind == 'planet' || Tg.kind == 'star' ? Tg : null;
	if (b && b.pos) { const F = Sc.bodyFrame(b, Tg.kind == 'ring' ? 0 : Sc.turnOf(b, spinDay(), game.t)); return {r: F.x, u: F.y, f: F.z} }
	return Wi.ID;
}
/* the target's lines for this frame: {l: five numbers a line (hud.js's scope), n} */
function wireOf(Tg, cam) {
	if (!Wi) return null;
	const parts = wireParts(Tg), cb = R.basis(cam.q); let n = 0; for (const q of parts) n += q.E.n;
	if (!wireBuf || wireBuf.length < n * 5) wireBuf = new Float32Array(Math.max(n, 64) * 5);
	let o = 0;
	for (const q of parts) { if (!q.E.n) continue; if (parts.length == 1) { Wi.view(q.E, wireBasis(Tg, q), cb, wireBuf); o = q.E.n; break } wirePart = Wi.view(q.E, wireBasis(Tg, q), cb, wirePart); wireBuf.set(wirePart.subarray(0, q.E.n * 5), o * 5); o += q.E.n }
	return {l: wireBuf, n: o};
}
function project(cam, p) {
	const B = R.basis(cam.q), d = sub(p, cam.p), z = dot(d, B.f), fy = 1 / Math.tan(fovNow() / 2 * Math.PI / 180), k = fy * Hh / 2;
	return {x: W / 2 + dot(d, B.r) * k / z, y: Hh / 2 - dot(d, B.u) * k / z, z, dx: dot(d, B.r), dy: -dot(d, B.u), k};
}
/* the HUD's card for the system a jump goes to: where its star is, how far the nose is off it, and what the map knows
   of it (cached per system: ports and claims take a moment) */
function sysCard(leg, cam) {
	const x = leg.star, dir = sysDir(x), pr = project(cam, add(cam.p, mul(dir, 1e9))), off = sysOff(x);
	if (!game.sysInfo || game.sysInfo.id != x.id || game.sysInfo.day != Math.floor(game.day)) {
		const gv = T.government(x, game.day), col = Co.worldColonyAt(game.P, x.id), pop = T.population(x, game.day, col && col.pop || 0), d = leg.d;
		game.sysInfo = {id: x.id, day: Math.floor(game.day), rows: [
			[tr('DISTANCE'), d < 1000 ? d.toFixed(d < 10 ? 2 : 1) + ' pc' : Math.round(d).toLocaleString('en-US') + ' pc'],
			[tr('GOVERNMENT'), gv.anarchy ? tr('Anarchy') : gv.government],
			[tr('SUPERPOWER'), gv.superpower || tr('None'), gv.power || null],   /* (0.9.6: and its flag) */
			/* (0.3.7) the system's economy: its ports' (economy.js), none where it's wild */
			[tr('ECONOMY'), gv.wild ? tr('None') : E.econLabel(E.systemEconomy(x, game.day))],
			[tr('POPULATION'), pop > 0 ? T.fmtPop(pop) : tr('Uninhabited')],
			/* a wild system outside every power's space and every front: a colonial office will file a claim on it */
			...(T.colonisable(x, game.day) && !col ? [[tr('COLONY'), tr('Open to claim')]] : [])]};
		if (game.pro && proPort(x)) game.sysInfo.rows = [game.sysInfo.rows[0], [tr('GOVERNMENT'), proText('school')]];
	}
	return {name: x.name, x: pr.x, y: pr.y, dx: pr.dx, dy: pr.dy, on: pr.z > 0 && pr.x > 0 && pr.x < W && pr.y > 0 && pr.y < Hh, off, aligned: off <= JUMP.align, rows: game.sysInfo.rows,
		note: off <= JUMP.align ? tr('ALIGNED') : Math.round(off) + '°'};
}
function scopeBlur() {
	const sc = game.scope, S = sc && sc.S; if (!S || !S.near) return 0; const x = S.near, r = Math.tan(x.alpha) * S.k;
	if (S.on && S.on.sep <= x.sep) return 0;   /* (the reticle is on an observed world) */
	const inView = x.sep < scopeView().fov * 0.8 + x.alpha; return inView && r > 1.5 ? Math.min(Tl.SCOPE.blur, 1 + r * 0.12) * Hh / 760 : 0;
}
function hudDraw(cam) {
	if (game.scope && Tv && !game.radial) { const ctx = view.begin(); game.scopeShown = Tv.draw(ctx, W, Hh, scopeHud()); return }   /* (the radial menu is the HUD's) */
	{ const now = performance.now(); if (game.fpsAt) { const f = 1000 / Math.max(1, now - game.fpsAt); game.fps = game.fps == null ? f : game.fps * 0.95 + f * 0.05 } game.fpsAt = now 
	  /* (0.9.64, docs/plan-rifthelm-perf.md Part 1) and the slowest 1% of the last 300 frames' times, beside it */
	  if (game.settings.graphics.fps && window.RiftBench) { const r = game.frameRing || (game.frameRing = RiftBench.ring(300)); r.tick(now); if (++game.slowN >= 30 || game.fpsSlow == null) { game.slowN = 0; const st = r.stats(); game.fpsSlow = st && st.n >= 30 ? st.slow : null } } else if (game.frameRing) { game.frameRing.clear(); game.fpsSlow = null } }
	const ctx = view.begin(), Tg = curTarget(), cz = game.cruise;
	const frame = frameNear(), rel = Fl.relative(s, frame), speed = cz.on ? cz.v : len(rel.v);
	/* the target */
	const tp = posOf(Tg), pr = project(cam, Tg.cz && Tg.show || tp), dist = len(sub(tp, s.p)) - (isPort(Tg) ? 0 : radiusOf(Tg));
	const on = pr.z > 0 && pr.x > 0 && pr.x < W && pr.y > 0 && pr.y < Hh;
	const isShip = Tg.kind == 'ship', isCan = Tg.kind == 'canister';
	const target = {name: pname(Tg), kind: isPort(Tg) ? Tg.def.name + ' · ' + Tg.def.size : isShip ? Tg.ship.size + ' ' + Tg.ship.role + ' · ' + (game.air && Tg.member != null ? tr('Pilot').toLowerCase() : Tg.role) : isCan ? Tg.what || 'cargo canister · 1 t' : Tg.kind == 'planet' ? Tg.type + ' world' : Tg.kind == 'port' ? tr('Surface port') : 'star, class ' + (Tg.cls || ''), x: pr.x, y: pr.y, on, dist: Math.max(0, dist),
		size: on ? radiusOf(Tg) * pr.k / pr.z : 0, dx: pr.dx, dy: pr.dy, closing: dot(cz.on ? sub(mul(Fl.forward(s), cz.v), isShip ? Tg.s.v : [0, 0, 0]) : sub(s.v, isShip ? Tg.s.v : isCan ? Tg.v : [0, 0, 0]), norm(sub(tp, s.p)))};
	if (isPort(Tg)) target.dock = dockCues(rel, Tg);
	target.wire = wireOf(Tg, cam); target.nav = navTarget() == Tg;   /* (0.9.82) the target display */
	if (Tg.kind == 'asteroid') { const d = len(sub(s.p, Tg.pos)); target.kind = 'asteroid · ' + Tg.radius * 2 + ' m'; target.dock = Tg.prospected ? {line1: comp(Tg), line2: Tg.left > 0 ? Tg.left + ' t left · fire a mining laser within 600 m' : 'Spent', col: '#c9a46a'} : !ship.utility.prospector ? {line1: 'Composition unknown', line2: 'A resource scanner reads it', col: '#9fb0cc'} : {line1: d < Mi.MINE.scanRange ? 'Prospecting… ' + Math.round((Tg.scanT || 0) / Mi.MINE.scanTime * 100) + '%' : 'Prospect within 3 km', col: '#c9a46a'} }
	if (Tg.kind == 'wake') { target.name = Tg.ship; target.kind = tr('Low wake'); target.dock = {line1: tr('It fades in {t}', {t: fmtClock(Kz.wakeLeft(Tg, game.t))}), line2: mapHint(), col: '#6cc9e8'} }   /* (0.9.92) */
	if (Tg.kind == 'highwake') { target.name = Tg.ship; target.kind = tr('High wake'); target.dock = {line1: tr('Bound for {system}', {system: Tg.star.name}), line2: tr('It fades in {t}', {t: fmtClock(Kz.wakeLeft(Tg, game.t))}) + ' · ' + galHint(), col: '#6cc9e8'} }   /* (0.9.99) */
	if (Tg.kind == 'field') { target.kind = Tg.hotspot ? 'mineral hotspot · ' + Tg.hotspot.good + ' · 5 km across' : 'mining site · ' + Mi.KINDS[Tg.fieldKind].name + (Tg.hidden ? (charted(Tg) ? ' · charted' : ' · found by resource scanner') + ' · dense, rich' : ''); target.dock = {line1: 'Cruise here and drop out to mine', line2: (ship.mining ? ship.mining + ' mining laser' + (ship.mining > 1 ? 's' : '') : 'No mining laser') + ' · ' + (ship.refinery ? ship.refinery + ' refinery bins' : 'no refinery'), col: '#c9a46a'} }
	if (Tg.bh) { const d = len(sub(s.p, Tg.pos)), pr = phaseRange(Tg), maw = game.star.heart; target.kind = maw ? 'the Maw · ' + Math.round(game.star.M).toLocaleString('en-US') + ' suns · ' + (game.star.rift ? 'the way home' : 'the way into the Rift') : 'black hole · ' + (game.star.M || 0).toFixed(1) + ' suns · a wormhole'; target.dock = !ship.phaser ? {line1: 'No dimensional phaser: the wormhole is closed to you', line2: 'Blueprints lie in ruins; an artifact broker builds them', col: '#9fb0cc'} : {line1: d < pr ? 'Press J to phase through' : 'Phase within ' + H.fmtDist(pr), line2: maw ? (game.star.rift ? 'Home: the heart of the galaxy' : 'The Rift: the galaxy upside down') : holeTo(), col: d < pr ? '#c9a0ff' : '#9fb0cc'} }
	if (Tg.kind == 'ring') {
		const Lr = Rg.locate(Tg.ring, s.p), inside = Rg.sheetDist(Tg.ring, s.p) < 1000, B = Lr.band;
		target.kind = Mi.KINDS[Tg.ring.kind].name + ' · ' + STREWN[Tg.ring.density] + ' · ' + Tg.ring.bands.filter(b => !b.gap).length + ' bands';
		target.dock = inside && B && !B.gap ? {line1: 'In band ' + (B.i + 1) + ' of ' + Tg.ring.bands.length + ' · ' + STREWN[B.density], line2: (ship.mining ? 'Mine any asteroid here' : 'No mining laser') + ' · ' + game.rocks.length + ' within ' + H.fmtDist(RINGROCKS.radius), col: '#c9a46a'}
			: inside ? {line1: 'In a gap between bands: no asteroids', line2: 'The nearest band is ' + H.fmtDist(Math.max(0, len(sub(Tg.pos, s.p)))) + ' off', col: '#9fb0cc'}
			: {line1: 'Cruise here: it drops out ' + H.fmtDist(Sc.CRUISE.drop.ring) + ' off the ring', line2: 'Its asteroids can be mined anywhere in its bands', col: '#c9a46a'};
	}
	if (Tg.kind == 'deposit') { const dd = len(sub(posOf(Tg), s.p)); target.kind = 'deposit · ' + Tg.dep.res + ' · ' + Tg.dep.tons.toLocaleString('en-US') + ' t'; target.dock = depCard(Tg) }
	if (Tg.kind == 'fight') { const F0 = Tg.W; target.kind = tr(FIGHT[F0.f.size]) + ' · ' + fightCount(F0); target.dock = {line1: F0.f.sides.map((k, i) => powerWord(k) + (F0.alive ? ' ' + F0.alive[i] : '')).join(' – '), line2: F0.next < F0.f.waves.length ? tr('More ships may come') : '', col: '#f2d36a'} }
	if (Tg.kind == 'assault' || Tg.kind == 'wreck') asCard(Tg, target);   /* (0.9.28) */
	if (Tg.kind == 'distress') dsCard(Tg, target);
	if (Tg.kind == 'zone') { target.kind = proText('zone.kind'); target.dock = {line1: proText(proInZone() ? 'zone.in' : 'zone.line'), line2: '', col: '#6cc9e8'} }
	if (Tg.kind == 'riftwing') nsCard(Tg, target);
	if (Tg.kind == 'rivalwing') vtCard(Tg, target);
	if (Tg.kind == 'tidewing') twCard(Tg, target);
	if (Tg.kind == 'lock') lkCard(Tg, target);
	if (Tg.kind == 'beacon') { target.kind = 'navigation beacon'; target.dock = {line1: 'Hyperspace arrivals come out here', line2: navWorks() ? 'Receiver working' : ship.utility.nav ? 'Receiver offline' : 'No nav beacon receiver fitted', col: '#6cc9e8'} }
	if (Tg.kind == 'carrier') { const K = window.RiftCarriers, d = len(sub(s.p, Tg.pos)) - Tg.radius, pad = carrierMine(), t = Tg.touch, cl = game.clearance && game.clearance.port == CARRIER_ID ? game.clearance : null;
		target.kind = Tg.guest ? 'the wing\'s fleet carrier' : 'your fleet carrier'; const l2 = Tg.guest ? Tg.owner + '\'s' : 'Hold ' + K.held(Tg.rec).toLocaleString('en') + ' / ' + K.CARRIER.hold.toLocaleString('en') + ' t';
		target.dock = pad ? {line1: K.PAD_WORD[pad.kind].replace(/^./, c => c.toUpperCase()) + ' ' + pad.n + (t ? ' · ' + H.fmtDist(t.off) + ' off · ' + H.fmtDist(Math.abs(t.h)) + (t.h < 0 ? ' under' : ' up') : ''), line2: t && t.why ? K.TOUCH_SAY[t.why] : 'Set down slowly', col: t && !t.why ? '#7fd1a8' : t && (t.why == 'out' || t.why == 'high') ? '#6cc9e8' : '#f2a33a'}
			: cl && cl.queued ? {line1: 'In the queue: ' + ord(cl.queued), line2: l2, col: '#6cc9e8'}
			: {line1: d < K.DOCK.range ? 'Press N for a pad' : 'Ask for a pad within ' + H.fmtDist(K.DOCK.range), line2: l2, col: d < K.DOCK.range ? '#7fd1a8' : '#6cc9e8'} }
	if (Tg.kind == 'site') {
		const c = Tg.colony, d = len(sub(s.p, Tg.pos)) - (c.stage == 'building' ? Tg.radius : 0);
		target.kind = c.stage == 'building' ? 'constructor · ' + Co.PORTS[c.port].name.toLowerCase() : 'your claim · ' + Co.PORTS[c.port].name.toLowerCase();
		target.dock = c.stage == 'claimed' ? {line1: d < Tg.radius * Co.COL.beaconRadii ? 'Press N to drop the beacon' : 'Beacon: within ' + H.fmtDist(Tg.radius * Co.COL.beaconRadii), line2: 'Due by day ' + c.beaconBy, col: d < Tg.radius * Co.COL.beaconRadii ? '#7fd1a8' : '#f2a33a'}
			: (() => { const K = window.RiftCarriers, pad = siteMine(), t = Tg.touch, cl = game.clearance && game.clearance.port == SITE_ID ? game.clearance : null, head = Math.round(Co.progress(c) * 100) + '% built · due day ' + c.due;   /* (Part 9: its pads) */
				return pad ? {line1: (pad.kind == 'main' ? 'Mooring' : K.PAD_WORD[pad.kind].replace(/^./, x => x.toUpperCase()) + ' ' + pad.n) + (t ? ' · ' + H.fmtDist(t.off) + ' off · ' + H.fmtDist(Math.abs(t.h)) + (pad.open ? ' off its plane' : t.h < 0 ? ' under' : ' up') : ''), line2: t && t.why ? K.TOUCH_SAY[t.why] : d < Co.COL.deliverRange && !siteGuest() ? 'Set down slowly, or N hands over from here' : 'Set down slowly', col: t && !t.why ? '#7fd1a8' : t && (t.why == 'out' || t.why == 'high') ? '#6cc9e8' : '#f2a33a'}
					: cl && cl.queued ? {line1: head, line2: 'In the queue for a pad: ' + ord(cl.queued), col: '#6cc9e8'}
					: siteGuest() ? {line1: siteOwner() + '\'s · ' + head, line2: d < K.DOCK.range ? 'Press N for a pad' : 'A pad within ' + H.fmtDist(K.DOCK.range), col: d < K.DOCK.range ? '#7fd1a8' : '#6cc9e8'}
					: {line1: head, line2: d < Co.COL.deliverRange ? 'Press N to hand over goods' : d < K.DOCK.range ? 'Press N for a pad' : 'A pad within ' + H.fmtDist(K.DOCK.range) + ' · hand over within ' + H.fmtDist(Co.COL.deliverRange), col: d < K.DOCK.range ? '#7fd1a8' : '#6cc9e8'} })();
	}
	if (Tg.kind == 'groundsite' || Tg.kind == 'structure') gsCard(Tg, target);   /* (L4.2) */
	if (Tg.kind == 'planet') {
		const done = X.surveyed(game.P, game.star.id, Tg.name), p = Tg.src, near = len(sub(s.p, Tg.pos)) < Tg.radius * X.EXPLORE.surveyRadii;
		target.land = Ld.card(ship, p);   /* landing: can this ship set down there? */
		target.dock = done ? {line1: 'Surveyed · ' + p.g.toFixed(2) + ' g · ' + Math.round(p.Ts) + ' K · ESI ' + p.esi.toFixed(2), line2: [p.alive ? 'life' : p.life ? 'traces of life' : null, p.ruins ? 'ruins' : null, p.atmo ? 'air ' + Math.round(p.bars * 10) / 10 + ' bar' : 'no air'].filter(Boolean).join(' · '), col: p.ruins || p.alive ? '#f2d36a' : '#7fd1a8'}
			: !M.works(fit, 'sensors') ? {line1: 'Sensors down: no survey', col: '#e5484d'}
			: !ship.utility.carto ? {line1: 'No cartographic sensor: no survey', col: '#f2a33a'}
			: near ? {line1: 'Surveying… ' + Math.round(100 * game.surveyT / X.EXPLORE.survey) + '%', col: '#6cc9e8'}
			: {line1: 'Survey: fly within ' + H.fmtDist(Tg.radius * X.EXPLORE.surveyRadii) + ' of the centre', col: '#9fb0cc'};
	}
	if (isCan) { const rv = len(sub(s.v, Tg.v)); target.dock = {line1: !hasHatch() ? 'No cargo hatch on this ship' : !M.works(fit, 'hatch') ? 'Hatch jammed: can\'t scoop' : !game.hatch ? 'Open the cargo hatch (I) to scoop' : rv > Ca.CAN.speed ? 'Slow down: ' + Math.round(rv) + ' m/s, under ' + Ca.CAN.speed : 'Drift it under the belly', col: game.hatch && rv <= Ca.CAN.speed ? '#7fd1a8' : '#f2a33a'} }
	if (isShip) {
		target.hostile = isHostile(Tg); target.stance = stanceOf(Tg);   /* (0.9.82: its colour) */
		/* (0.9.83) how much of it is known: a contact (its wireframe, distance and closing speed alone), identified, or
		   in full (manifest.js) */
		const know = Mf.tier(target.stance, Tg), wingMate = target.stance == 'wing', ab = wingMate ? Tg.about : null;
		if (!know.detail) {
			const can = M.works(fit, 'sensors') && (!cz.on || !!Tg.cz), held = can && inCircle(Tg);
			target.name = 'Unidentified ship'; target.kind = 'contact';
			target.dock = {line1: !can ? 'Sensors can\'t identify it now' : held ? 'Identifying… ' + Math.round((Tg.idT || 0) / Mf.SCAN.passive * 100) + '%' : 'Hold it in the targeting circle to identify', col: held ? '#6cc9e8' : '#9fb0cc'};
			target.ident = {p: held ? (Tg.idT || 0) / Mf.SCAN.passive : 0, r: Mf.SCAN.fov * Hh, held};
		} else {
			const wanted = wingMate ? (ab && ab.wanted.length ? ab.wanted : null) : Tg.wanted ? [Tg.wanted] : null;
			const scan = know.bounty ? (wanted ? ' · WANTED ' + wanted.map(w => w.amount.toLocaleString('en') + ' ' + w.code).join(', ') : ' · CLEAN') : !Tg.scanned && (ship.utility.warrant || ship.utility.manifest) && Tg.scanT > 0 ? ' · SCANNING ' + Math.round(Tg.scanT / 3 * 100) + '%' : '';
			if (know.manifest) {
				const rows = Mf.cargoRows(wingMate ? (ab ? ab.cargo : []) : Tg.cargo || []), pax = paxOf(Tg);
				target.manifest = {tab: game.manTab == 'pax' ? 'pax' : 'cargo', cargo: rows, tons: rows.reduce((a, r) => a + r[1], 0), pax, key: keyOf('manifest')};
				target.cargoLine = (rows.length ? rows.map(([g, t]) => g + ' ' + t + ' t').join(', ') : 'empty hold') + (pax.length ? ' · ' + pax.length + ' aboard' + (pax.some(p => p.wanted) ? ', ' + pax.filter(p => p.wanted).length + ' wanted' : '') : '');   /* (a phone has no room for the panel: one line) */
			}
			target.bars = {what: (wingMate ? 'WING' : target.stance == 'wingfoe' ? 'HOSTILE TO THE WING' : target.hostile ? 'HOSTILE' : Tg.role == 'trader' ? 'CIVILIAN' : 'NEUTRAL') + scan, shield: Tg.cs.shield / Math.max(1, Tg.cs.shieldMax), hull: Tg.cs.hull / Tg.cs.hullMax};
			target.pool = {shield: Tg.cs.shieldMax > 0 ? target.bars.shield : null, armor: target.bars.hull};   /* (0.9.82) its half rings: shields, and the hull as its armour */
			/* (0.9.83) its three arrows in the view (wire.js arrows): in the ship's own frame, so they turn with it; never
			   smaller than can be seen (9 px long, 5 px off), however far it is */
			if (on && pr.z > 0) {
				const px = pr.k / pr.z, L = Tg.ship.length || 2 * Tg.s.radius, B = R.basis(Tg.s.q);
				const A = Wi.arrows(L, Math.max(Wi.MARK.len * L, 9 / px), Math.max(Wi.MARK.gap * L, 5 / px)).map(P4 => P4.map(v => { const q = project(cam, add(Tg.cz && Tg.show || Tg.s.p, add(add(mul(B.r, v[0]), mul(B.u, v[1])), mul(B.f, v[2])))); return q.z > 0 ? [q.x, q.y] : null }));
				if (A.every(P4 => P4.every(Boolean))) target.arrows = A;
			}
			/* (0.8.2) the sub-target: its name and state, and a mark where it sits */
			if (game.sub && M.get(Tg.cs.fit, game.sub)) { const mm = M.get(Tg.cs.fit, game.sub), sp = project(cam, C.subPoint(Tg.s, Tg.ship ? Tg.ship.length : 2 * Tg.s.radius, game.sub)); target.sub = {name: mm.name, hp: mm.hp / mm.max, x: sp.x, y: sp.y, on: sp.z > 0} }
		}
		if (Tg.cz) cruCard(Tg, target);   /* (0.9.87) */
		/* fixed guns: a point of aim for each shot speed fitted (a laser's is the target itself); gimballed: whether they
		   have it in their circle now, and where they point */
		const show = !cz.on && game.settings.hud.lead && game.mode != 'analysis' && dist < 6000, foeT = {p: Tg.s.p, v: Tg.s.v, a: Tg.s.acc, heat: Tg.cs.heat, id: Tg.id};
		const fixedSpeeds = [...new Set(game.pcs.load.guns.filter(x => x.mount != 'gimbal' && x.mount != 'turret' && !C.WEAPONS[x.kind].homing && !C.WEAPONS[x.kind].hitscan && C.WEAPONS[x.kind].speed).map(x => C.WEAPONS[x.kind].speed))].sort((a, b) => a - b);
		target.leads = fixedSpeeds.map((sp, i) => { const lp = project(cam, C.lead(s.p, s.v, Tg.s.p, Tg.s.v, sp, Tg.s.acc)); return {x: lp.x, y: lp.y, on: show && lp.z > 0, label: fixedSpeeds.length > 1 ? (i ? 'F' : 'S') : ''} });
		const gg = game.pcs.load.guns.find(x => x.mount == 'gimbal');
		if (gg && show) { const a = C.aimOf(game.pcs, s, gg, foeT); if (a.tracking) { const tp = project(cam, add(s.p, mul(a.dir, dist))); target.track = {x: tp.x, y: tp.y} } }
		const lk = game.pcs.lock; target.lock = lk.id == Tg.id ? Math.min(1, lk.t / C.COMBAT.lockTime) : 0; target.locked = !!game.locked;
	}
	/* the scanner: ships within 8 km, in the ship's frame */
	const SB = R.basis(s.q), blips = shipsHere().map(n => { const d = sub(n.s.p, s.p); return {x: dot(d, SB.r), y: dot(d, SB.u), z: dot(d, SB.f), col: isHostile(n) ? '#e5484d' : n.role == 'trader' ? '#9fb0cc' : n.faction == game.P.origin || F.relation(game.P.origin, n.faction) > 0 ? '#7fd1a8' : '#f2d36a', big: n.ship.length > 100, target: n == Tg} });
	for (const c of cz.on ? [] : game.cans) { const d = sub(c.p, s.p); blips.push({x: dot(d, SB.r), y: dot(d, SB.u), z: dot(d, SB.f), col: '#c9a46a', target: c == Tg}) }
	for (const m of cz.on ? [] : game.shots) if (m.kind == 'missile' || m.kind == 'torpedo') { const d = sub(m.p, s.p); blips.push({x: dot(d, SB.r), y: dot(d, SB.u), z: dot(d, SB.f), col: '#ffffff'}) }
	const pc = game.pcs, full = C.loadout(ship), ammoGuns = pc.load.guns.filter(g => g.ammo != null && g.kind != 'torpedo');
	const vm = speed > 2 ? project(cam, add(cam.p, mul(norm(cz.on ? Fl.forward(s) : rel.v), 1e6))) : null;
	const leg = nextLeg(), J = game.jump;
	/* the navigation target, marked where the card shows an instance target; and (0.3.6) the system the next jump goes
	   to: an open reticle round its star in the sky, with what's known of it on the right */
	const nv = navTarget(), navMark = nv && nv != Tg ? (() => { const p = project(cam, posOf(nv)); return {name: isWake(nv) ? wakeText(nv) : pname(nv), x: p.x, y: p.y, on: p.z > 0 && p.x > 0 && p.x < W && p.y > 0 && p.y < Hh, dist: Math.max(0, len(sub(posOf(nv), s.p)) - (nv == st ? 0 : radiusOf(nv) || 0))} })() : null;
	const system = leg && !game.docked ? sysCard(leg, cam) : null;
	H.draw(ctx, W, Hh, game.hudData = {
		orbits: orbitsNow(cam), damage: dmgLines(), helm: helmHud(cam),
		clock: T.clock(game.day).text, nowPlaying: nowPlaying(),
		navMark, navPick: navPickHud(), system, cruisers: cruMarks(cam, Tg), wakes: wakeMarks(cam), lowProfile: cz.on && cruLow(), contest: contestHud(cam), hint: hintHud(), thrown: game.thrown ? Math.max(0, game.thrown.until - game.t) : null, ap: game.ap ? tr(game.ap.mode == 'cruise' ? 'CRUISE ASSIST' : 'AUTOPILOT') : null, reboot: fit.reboot > 0 ? fit.reboot : 0,
		o2: fit.o2 < fit.o2Max - 0.5 ? {left: fit.o2, text: tr('O2') + ' ' + fmtClock(fit.o2), low: fit.o2 < 300} : null,
		speed, vmax: s.spec.vmax, throttle: game.throttle, fa: s.fa, cruise: cz.on, charging: cz.charge > 0 ? cz.charge * (game.lockK || 1) : 0, massLocked: !cz.on && (Sc.massLocked(scene, s.p) || lockAt(s.p, ME).blocked),
		target, prograde: vm && game.settings.hud.prograde ? {x: vm.x, y: vm.y, on: vm.z > 0} : null, alerts: M.alerts(fit), modules: fit.modules, showSystems: game.systems, shipName: ship.name,
		messages: game.msgs, vision: game.vision, gFelt: game.gFelt, reduceFlash: reduceFlash(), reduceMotion: game.settings.a11y.motion, thrustNote: s.fa ? null : tr('Thrust') + ' ' + Math.round(game.throttle * 100) + '%',
		sphereNote: game.cruise.on && scene ? (a => a ? tr('Slowed in the sphere of {name}', {name: a.body.name}) : null)(Sc.sphereAt(scene, s.p)) : null,   /* (cruise's cap is a body's here: whose) */
		gear: game.gear, landed: !!game.landed, loose: !!game.overLoose && !cz.on, lights: !!game.lights, nv: !!game.nv, cloak: game.cloak && game.cloak.on ? (cloaked() ? 'on' : Math.ceil(game.cloak.until - game.t)) : null, mode: game.mode || 'combat',
		radial: game.radial ? {sel: game.radial.sel, items: radialRing().map(([id, name]) => ({name: tr(name) + (id == 'turrets' ? ': ' + tr(TURRET_SHORT[game.P.turretMode || 'manual']) : ''), on: id == 'cloak' ? !!(game.cloak && game.cloak.on) : id == 'gear' ? game.gear : id == 'hatch' ? game.hatch : id == 'lights' ? game.lights : id == 'nightVision' ? game.nv : id == 'systems' ? game.systems : id == 'view' ? !!game.chase : id == 'autopilot' ? !!game.ap : id == 'reboot' ? fit.reboot > 0 : id == 'mouse' ? game.mouseFly : id == 'fa' ? s.fa : id == 'scope' ? !!game.scope : null}))} : null, fps: game.settings.graphics.fps ? game.fps : null, fpsSlow: game.settings.graphics.fps ? game.fpsSlow : null, captions: game.settings.a11y.captions ? game.captions.filter(c => game.t - c.t < 3) : null,
		fuel: fuelFrac(), fuelU: game.fuelU, cells: fuelCap(), scooping: game.scooping || 0, refineFuel: !!(game.P && game.P.refineFuel && ship.refinery), mstick: mouseLock.locked() && game.ptr ? {x: game.ptr.x, y: game.ptr.y} : null, jumpCharge: J && J.tunnel == null ? J.charge * (game.lockK || 1) : 0, lockK: (J && J.tunnel == null) || cz.charge > 0 ? game.lockK || 1 : 1, witch: J && J.tunnel != null ? 1 - J.tunnel / JUMP.tunnel : null, witchTo: J && J.leg.star.name,
		below: game.pro ? proBelow() : 0,
		nextLeg: leg ? tr('Next') + ': ' + leg.star.name + ' · ' + leg.d.toFixed(1) + ' pc' + (leg.kind != 'jump' ? ' (lane)' : '') + ' · J' : null,
		...touchHud(cam),
		sweep: game.sweep > 0 ? 1 - game.sweep / X.EXPLORE.sweep : 0, longSweep: game.longT > 0.5 ? game.longT / X.EXPLORE.longSweep : 0, gscan: game.gscan ? Math.min(1, game.gscan.t / GSCAN.time) : 0,
		refinery: Object.keys(game.P.refinery || {}).length ? Object.entries(game.P.refinery).map(([g, t]) => g + ' ' + t.toFixed(1)).join(' · ') : null,
		hatch: !hasHatch() ? null : !M.works(fit, 'hatch') ? 'jammed' : game.hatch ? 'open' : null,
		surface: !cz.on && game.well ? (() => { const ss = Sc.surfaceState(scene, s, game.t, ship); return ss ? {world: ss.world, alt: ss.alt, vz: ss.vz, vh: ss.vh, pitch: ss.pitch, bank: ss.bank, limit: Ld.TOUCH[Ld.padFor(ship.size)].vz, landable: ss.landable && ss.landable.ok} : null })() : null,
		scanner: M.works(fit, 'sensors') && game.settings.hud.scanner ? {range: cz.on ? Kz.reachOf(cz.v) : game.duel || game.air ? 25000 : game.t < (game.pulseUntil || 0) ? PULSE.range : 8000, blips} : null, well: game.well ? {g: game.well.g, alt: game.well.alt, name: game.well.body.name} : null, incoming: game.incoming > 0, hitAge: game.hitAt != null ? game.t - game.hitAt : null,
		/* the gimballed guns' circle: 40% of the screen's height across */
		gimbal: pc.load.guns.some(g => g.mount == 'gimbal') && game.mode != 'analysis' && !cz.on && !game.docked ? {r: 0.2 * Hh, charge: railCharge(pc)} : railCharge(pc) ? {r: 0, charge: railCharge(pc)} : null,
		combat: {shield: pc.shield / Math.max(1, pc.shieldMax), hull: pc.hull / pc.hullMax, heat: Math.min(1, pc.heat), hot: pc.hot, armed: pc.load.guns.length > 0,
			ammo: ammoGuns.length ? ammoGuns.reduce((t, g) => t + g.ammo, 0) : null, missiles: pc.load.missiles + pc.load.guns.filter(g => g.kind == 'torpedo').reduce((t, g) => t + g.ammo, 0),
			missileMax: full.missiles + full.guns.filter(g => g.kind == 'torpedo').length, flares: pc.load.flares},
		duel: duelHud() || airHud(), assault: asHud(), chat: chatLive()
	}, game.t);
}
function dockCues(rel, at) {
	const st = at || dockAt(), d = len(sub(s.p, st.c));   /* (the port targeted: the starport or its drydock) */
	if (dd && st != dockAt()) return needsDry() ? {line1: 'Too large for this entrance', line2: 'Dock at the Drydock, ' + H.fmtDist(len(sub(s.p, dd.c))) + ' off', col: '#f2a33a'} : {line1: 'The Drydock: for Large and X-Large ships', line2: 'Yours docks at the port itself', col: '#9fb0cc'};
	const cl = game.clearance && game.clearance.port == clearFor(st) ? game.clearance : null;
	if (cl && cl.queued) return {line1: 'Queued for a pad: ' + ord(cl.queued) + ' of ' + cl.of, line2: 'Hold within 10 km', col: '#6cc9e8'};
	if (!cl) return d < 10000 ? {line1: 'Press N for docking clearance', col: '#f2a33a'} : {line1: 'Docking: clearance within 10 km', col: '#9fb0cc'};
	const L = Sc.toLocal(st, s.p), off = Math.hypot(L[0], L[1]), nose = -dot(Fl.forward(s), st.axis), sp = len(rel.v), D = st.def.dock;
	const tips = [];
	/* (plan-rifthelm-drydock-sectors.md, Part 2, items 1 and 6) a drydock's: its mouth is wider than high and the hull fills much of it, so
	   how far off the axis is too far goes by both; its nose is there half a length before its middle; and it goes on in until a
	   quarter of its length is inside */
	if (D.deep) { const r = ship.length / 2, z = L[2] - D.z, room = k => (D.slot[k] / 2 - r * 0.3) * 0.6, wide = Math.abs(L[0]) > room(0) || Math.abs(L[1]) > room(1), deep = ship.length * D.deep;
		if (z < 0 && (wide || z < -40 - deep)) tips.push('get in front of the mouth');
		else { if (wide) tips.push('line up on the axis (' + Math.round(off) + ' m off)'); if (nose < Math.cos(Sc.DOCK.align * Math.PI / 180)) tips.push('nose into the mouth'); if (sp > Sc.DOCK.speed * 0.8 && z - r < 1000) tips.push('slow down') }
		return {line1: 'Berth ' + game.clearance.pad + ' · ' + (tips.length ? tips[0] : z - r < 0 ? 'on in, slowly' : 'cleared to enter'), line2: tips[1] || (z < 0 && tips.length ? '' : z - r > 0 ? 'Mouth ' + H.fmtDist(z - r) + ' ahead of the nose' : 'Clamps in ' + H.fmtDist(Math.max(0, z + deep))), col: tips.length ? '#f2a33a' : '#7fd1a8'} }
	if (L[2] < D.z) tips.push('get in front of the mouth');
	else { if (off > (D.iris || D.slot[1] / 2) * 0.6) tips.push('line up on the axis (' + Math.round(off) + ' m off)'); if (nose < Math.cos(Sc.DOCK.align * Math.PI / 180)) tips.push('nose into the mouth'); if (sp > Sc.DOCK.speed * 0.8 && L[2] - D.z < 1000) tips.push('slow down'); if (D.spins && !s.fa && len(rel.w) > Sc.DOCK.spin) tips.push('match spin (FA does it)') }
	return {line1: 'Pad ' + game.clearance.pad + ' · ' + (tips.length ? tips[0] : 'cleared to enter'), line2: tips[1] || (L[2] >= D.z ? 'Mouth ' + H.fmtDist(Math.max(0, L[2] - D.z)) + ' ahead' : ''), col: tips.length ? '#f2a33a' : '#7fd1a8'};
}

/* ---------------- touch and mouse ----------------
   (0.5.3) touch flight: touch.js lays the controls out and reads the fingers; here they're wired to the game. Shown
   by the Touch controls setting: Auto (on a touch screen, hidden while a keyboard, mouse or gamepad is in use), On,
   Off */
const touchShown = () => !!(game.settings && Tc.shown(game.settings.touch, game.touchAuto)) && !game.docked && !game.mapOpen;
/* (the stick, the sliders and the FIRE buttons are a small ship's: a commanded big ship is worked by taps on the view. Part 9) */
const touchFlight = () => touchShown() && !bigOn();
/* the safe area (a phone's notch and rounded corners), from index.html's CSS */
function safeInset() {
	try { const cs = getComputedStyle($('safe')), v = k => parseFloat(cs[k]) || 0; return {l: v('paddingLeft'), r: v('paddingRight'), t: v('paddingTop'), b: v('paddingBottom')} } catch (e) { return {} }
}
function touchLayout() {
	const S = game.settings.touch, chats = chatLive(), talks = !!(chat.voice && chat.voice.on && chat.voice.mic()), key = W + 'x' + Hh + ':' + S.size + ':' + S.left + ':' + (chats ? I18.lang() : '') + (talks ? ':t' : '');
	if (!game.touchU || game.touchU.key != key) { game.touchU = Tc.layout(W, Hh, {size: S.size, left: S.left, inset: safeInset(), chat: chats, talk: talks}); game.touchU.key = key; for (const b of game.touchU.buttons) if (b.act == 'chat' || b.act == 'talk') b.label = tr(b.act == 'chat' ? 'CHAT' : 'TALK') }
	{ const m = game.touchU.buttons.find(b => b.act == 'missile'); if (m) m.label = game.cruise.on && ship.breaker ? tr('BREAK') : Tc.BUTTONS.missile }   /* (cruise plan, Part 8) */
	return game.touchU;
}
/* the touch radial menu: the keyboard's, with what touch has no button for, and without mouse flight */
const RADIAL_TOUCH = [['hostile', 'Nearest hostile', () => game.mode == 'analysis' ? nearestInterest() : nearestHostile()], ['flare', 'Flare', () => { game.touch.flare = true }], ['jump', 'Jump', () => requestJump()], ['mode', 'Combat / analysis mode', () => toggleMode()]];
/* (a big ship: lights, night vision, the cloak and the cruisebreaker are on the wheel as they are for every ship, and only there, their keys being its slots'; what is a small ship's alone is left off) */
const RADIAL_SMALL = ['mouse', 'fa', 'turrets', 'gear'];
const radialMain = () => (bigOn() ? RADIAL.filter(([id]) => !RADIAL_SMALL.includes(id)) : RADIAL).filter(([id]) => (id != 'drones' || !!droneBay()) && (id != 'cloak' || Cl.owned(game.P)) && (id != 'turrets' || (game.pcs && C.hasTurrets(game.pcs))) && (id != 'fuel' || (game.P.cargo && game.P.cargo.Fuel > 0)) && (id != 'refine' || ship.refinery > 0) && (id != 'breaker' || !!ship.breaker) && (id != 'breakerSafety' || wingOn()) && (id != 'wake' || wakesOf().length > 0) && (id != 'highwake' || wakesOf(true).length > 0) && (id != 'scope' || game.cruise.on || !!game.scope));   /* (0.7.9: turrets, for a ship that has any) */   /* (0.5.9: the cloaking device, for a pilot who has one) */
/* (a controller's: first what it has no button for) */
const RADIAL_PAD = [['mode', 'Combat / analysis mode', () => toggleMode()], ['hostile', 'Nearest hostile', () => game.mode == 'analysis' ? nearestInterest() : nearestHostile()]];
const radialRing = () => game.radial && game.radial.pad ? [...RADIAL_PAD, ...radialMain()] : radialMain();
const radialList = () => game.radial && game.radial.touch ? [...RADIAL_TOUCH, ...radialMain().filter(([id]) => id != 'mouse' && id != 'flare' && id != 'fa' && id != 'gear')] : radialMain();
function radialOn(id) { return id == 'cloak' ? !!(game.cloak && game.cloak.on) : id == 'gear' ? game.gear : id == 'hatch' ? game.hatch : id == 'lights' ? game.lights : id == 'nightVision' ? game.nv : id == 'systems' ? game.systems : id == 'view' ? !!game.chase : id == 'autopilot' ? !!game.ap : id == 'reboot' ? fit.reboot > 0 : id == 'mouse' ? game.mouseFly : id == 'fa' ? s.fa : id == 'refine' ? !!game.P.refineFuel : id == 'breakerSafety' ? game.settings.wing.safety : id == 'scope' ? !!game.scope : null }
function touchRadial() { if (game.radial) { game.radial = null; return } game.radial = {sel: -1, at: game.t, touch: true}; Tc.release(game.touch); Snd.cue('tick') }
/* TARGET by touch: what's nearest the crosshair (within 20°), ships first; or the next target if nothing's there */
function targetAhead() {
	const f = Fl.forward(s), ang = x => { const d = sub(posOf(x), s.p), l = len(d); return l > 1 ? Math.acos(Math.max(-1, Math.min(1, dot(d, f) / l))) : 0 };
	const L = [...instList().map(x => ({x, a: ang(x), nav: false})).filter(o => o.a < 20 * Math.PI / 180), ...navList().map(x => ({x, a: ang(x), nav: true})).filter(o => o.a < 8 * Math.PI / 180)].sort((a, b) => a.a - b.a);
	if (!L.length) { game.mode == 'analysis' ? nextTarget(true) : nextTarget(); return }
	if (L[0].nav) { game.tgt = null; if (game.wakes.includes(L[0].x)) { wakeNav(L[0].x); return } game.nav = L[0].x; say('Navigation target: ' + pname(game.nav)) } else { game.tgt = L[0].x; say('Target: ' + tname(game.tgt)) }
	Snd.cue('tick');
}
/* what the HUD needs of it */
function touchHud(cam) {
	const on = touchFlight(), T = game.touch, out = {touch: on, touchUI: on ? touchLayout() : null};
	if (on) { out.touchState = T; out.touchOpacity = game.settings.touch.opacity; out.touchOn = {cruise: game.cruise.on, gear: game.gear, fa: s.fa, missile: game.locked, radial: !!game.radial, dock: !!game.clearance, talk: !!(chat.voice && chat.talkId != null)} }
	if (T.lookYaw || T.lookPitch) { const p = project(cam, add(cam.p, mul(Fl.forward(s), 1e6))); out.nose = {x: p.x, y: p.y, on: p.z > 0} }
	if (game.radial && game.radial.touch) { const L = radialList(); out.radial = {touch: true, rects: Tc.radialRects(W, Hh, L.length), items: L.map(([id, name]) => { const v = radialOn(id); return {name: tr(name), on: v, onText: v == null ? '' : tr(v ? 'On' : 'Off')} })} }
	return out;
}
function touchAct(act, id) {
	if (act == 'talk') { chat.talkId = id; chat.voice.hold('finger', true); return }   /* (held: let go in up(), below) */
	if (act == 'chat') { chat.tap = true; return }   /* (0.9.112: opened as the finger lifts, when a browser shows its keyboard) */
	if ((!pilot.conscious || game.thrown) && act != 'pause' && act != 'map') return;
	const busy = game.docked || (game.jump && game.jump.tunnel != null);
	if (busy && !['pause', 'map', 'radial'].includes(act)) return;
	({missile: () => { game.touch.msl = true }, target: targetAhead, dock: requestDock, cruise: toggleCruise, gear: toggleGear, fa: toggleFA, radial: touchRadial, map: openMap, pause: () => RG.pause(), fire: () => {}, fire2: () => {}})[act]();
}
function pointers() {
	const pt = e => { const p = view.toGame(e.clientX, e.clientY); return {x: p.x, y: p.y, touch: e.pointerType == 'touch', id: e.pointerId} };
	const Tt = game.touch;
	/* (0.5.3, from #97) with the controls set to On, any pointer works them: on Rudolf OS's first phone (X11) a touch
	   reaches the game as the mouse. Auto and Off keep the mouse as the mouse */
	const asTouch = e => e.pointerType == 'touch' || (game.settings.touch.show == 'on' && touchShown());
	hud.addEventListener('pointermove', e => { if (mouseLock.move(e)) return; game.ptr = pt(e); if (helmMove(e)) return; if (game.mapOpen) { map.move(game.ptr); return } if (scopeTouch.F.size && scopeTouch.on(e)) { scopeTouch.move(game.ptr, e.pointerId); return } if (game.scope && !asTouch(e) && (e.movementX || e.movementY)) game.scope.at = null;   /* (the mouse moved: the reticle is its own again) */ if (asTouch(e) && game.touchU) Tc.move(Tt, game.touchU, game.ptr, e.pointerId, game.settings.touch.sens) });
	hud.addEventListener('pointerdown', e => {
		if (helmLive() && helmDown(e)) return;
		/* (0.9.112) a press on the view closes chat's line; by the mouse it does nothing else */
		if (chatOpen()) { chat.ui.close(); if (!asTouch(e)) { chat.click = performance.now(); return } }
		const p = mouseLock.locked() && game.ptr ? game.ptr : pt(e); game.ptr = p; hud.focus();   /* (0.7.8: locked, the pointer's place is the virtual one; the event's is meaningless) */
		RG.lastInput = e.pointerType == 'touch' ? 'touch' : 'mouse'; game.touchAuto = e.pointerType == 'touch';
		{ const B = H.hintAt; if (B && game.hint && asTouch(e) && !game.mapOpen && !game.docked && !game.radial && !game.scope && p.x >= B.x && p.x <= B.x + B.w && p.y >= B.y && p.y <= B.y + B.h) { hintDone(); e.preventDefault(); return } }   /* (a tap on a first-time hint puts it away: on a phone it lies over the target's panel) */
		try { hud.setPointerCapture(e.pointerId) } catch (x) {}
		if (e.pointerType == 'touch') e.preventDefault();   /* (no mouse events after it: a tap is not a click of the left button, which fires) */
		if (game.mapOpen) { const act = map.down(p); if (act) mapAct(act); return }
		if (scopeTouch.on(e)) { if (e.pointerType != 'touch') game.ptrTouchAt = performance.now(); scopeTouch.down(p, e.pointerId); return }
		if (!asTouch(e) || !touchShown()) return;   /* (mouse buttons: mousedown, below) */
		if (e.pointerType != 'touch') game.ptrTouchAt = performance.now();   /* (a mouse press taken as a touch: not a click as well) */
		/* the touch radial menu: an item tapped runs it; anywhere else closes it */
		if (game.radial && game.radial.touch) { const L = radialList(), i = Tc.radialHit(Tc.radialRects(W, Hh, L.length), p); game.radial = null; if (i >= 0) L[i][2](); return }
		if (bigOn()) return;
		const r = Tc.down(Tt, touchLayout(), p, e.pointerId);
		if (r.act) touchAct(r.act, e.pointerId);
	});
	const up = e => { helmUp(e); Tc.up(Tt, e.pointerId); if (scopeTouch.F.size) scopeTouch.up(pt(e), e.pointerId, e.type != 'pointerup'); if (chat.talkId === e.pointerId) { chat.talkId = null; chat.voice.hold('finger', false) } if (chat.tap) { chat.tap = false; if (e.type == 'pointerup') { chat.ui.open(); return } } if (game.mapOpen) { map.up(pt(e)); return } };
	hud.addEventListener('pointerup', up); hud.addEventListener('pointercancel', up);
	/* a key or a gamepad in use hides the touch controls (Auto); the page hidden lets go of everything */
	addEventListener('keydown', () => { if (!chatOpen()) game.touchAuto = false }, true);   /* (0.9.112: not a phone's own keyboard, writing a line) */
	addEventListener('gamepadconnected', () => { game.touchAuto = false });
	document.addEventListener('visibilitychange', () => { if (document.hidden) Tc.release(Tt) });
	/* a phone held so its screen is coarse, before any input: shown from the start */
	try { game.touchAuto = matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints || 0) > 0 } catch (e) {}
}

/* ---------------- overlays ---------------- */
/* ---------------- duels (0.5.0: duel.js) ----------------
   Their own game (?duel): a temporary pilot, nothing saved but the settings. A system with no port, the arena far out
   from its star; you and your rival 20 km apart in its asteroids, best of three rounds of 300 s */
function duelStar() { const h = game.home.star; return G.starsNear(h.x, h.y, h.z, 12).find(x => x.kind == 'star' && !x.rift && !T.portsAt(x, game.day).length) || h }
function duelArena() {
	const D = game.duel, sun = scene.bodies[0], far = Math.max(...scene.bodies.map(b => len(sub(b.pos, sun.pos)) + b.radius));
	D.c = add(sun.pos, mul(norm([0.3, 1, 0.2]), far * 1.4 + 5e8));
	D.A = Du.arena(D.seed);
	const fields = D.A.fields.map(f => Object.assign({}, f, {pos: add(D.c, f.pos), kind: 'field', radius: 500}));
	game.fields = []; game.field = fields[1]; game.rocksAt = D.c; game.mines = []; game.ringNav = []; game.sweep = 0;
	game.rocks = fields.flatMap(f => Mi.rocks(Object.assign({}, f, {kind: f.fieldKind}), {})); for (const r of game.rocks) rockMesh(r);
	duelPlace();
}
const duelLive = () => !game.duel.m || game.duel.m.phase == 'fight' || game.duel.m.phase == 'sudden';
/* the two ships at their starts: fresh, repaired, rearmed */
function duelPlace() {
	const D = game.duel, A = D.A, at = i => (j => ({p: add(D.c, A.starts[j].p), q: Sc.lookRotation(A.starts[j].face, [0, 0, 1]), v: [0, 0, 0]}))(duelSide(i));
	if (D.m) { const b = Du.build(D.m.ships[0]); baseShip = b.hull; game.P.ship.model = b.hull.id; game.P.ship.fit = b.fit; ship = b.ship; R.upload('ship', Me.ship(ship.length, quality, baseShip)) }
	s = Fl.create(ship, at(0)); s.radius = Math.max(2, ship.length / 2); s.mass = ship.mass;
	fit = M.fit(ship); pilot = Pi.create(); M.apply(fit, s); game.pcs = C.state(ship, fit); game.pcs.id = 'me'; game.cloak = Cl.state();
	game.cruise = {on: false, v: 0, charge: 0}; game.throttle = 0; game.ap = null; game.jump = null; game.tgt = null; game.nav = null;
	game.npcs = []; game.shots = []; game.beams = []; game.booms = []; game.cans = []; game.marshalsAt = null; game.fight = null;
	if (!D.m) return;
	const ob = Du.build(D.m.ships[1]), n = {id: 'duelist', role: 'duelist', duel: true, faction: 'duel', ship: ob.ship, name: 'Rival ' + ob.ship.name, cargo: [], wanted: null, scanned: null, scanT: 0, wasHostile: true, provoked: true};
	n.s = Fl.create(ob.ship, at(1)); n.s.radius = Math.max(2, ob.ship.length / 2); n.s.mass = ob.ship.mass;
	n.cs = C.state(ob.ship); n.cs.id = n.id; n.ai = {mode: 'attack', base: 'attack', fleeAt: 0};
	n.home = n.s.p; n.pos = n.s.p; n.radius = n.s.radius; n.kind = 'ship'; n.next = 0; n.foe = null;
	npcMesh(n); game.npcs.push(n); game.tgt = n;
	if (D.net) duelNetPlace(n);
}
function duelBegin() {
	const D = game.duel, others = Du.ROSTER.map(r => r.id);
	D.opp = D.opp || others[Math.floor(Math.random() * others.length)];
	D.m = Du.match(D.seed, [D.pick, D.opp]); D.banner = null;
	duelPlace();
	say('Round 1 of 3: the ' + Du.byId(D.opp).role.toLowerCase() + ', the rival ' + Du.build(D.opp).ship.name + ', is 20 km ahead. Destroy it, or do more damage in 5:00', '#e5484d'); Snd.cue('launch');
}
function duelStep(dt) {
	const D = game.duel; if (D.net) duelNetStep(dt);
	const m = D.m; if (!m || duelGuest()) return;
	const ev = Du.step(m, dt);
	if (ev == 'sudden' || ev == 'next') duelNetEvent({e: ev});
	duelEvent(ev, m);
}
function duelEvent(ev, m) {
	const D = game.duel;
	if (ev == 'sudden') { say('Level at 5:00: sudden death. The next hit wins the round', '#e5484d'); Snd.cue('critical'); D.banner = {text: 'SUDDEN DEATH', sub: 'The next hit wins the round', until: game.t + 4, col: '#e5484d'} }
	else if (ev == 'time') duelSaid(m.last);
	else if (ev == 'next') { duelPlace(); say('Round ' + m.round + ' of 3', '#e5484d'); D.banner = {text: 'ROUND ' + m.round, sub: 'You ' + m.wins[0] + ' · Rival ' + m.wins[1], until: game.t + 3, col: '#f2d36a'}; Snd.cue('launch') }
}
function duelHit(by, amount) { const D = game.duel; if (!D || !D.m || duelGuest()) return; const r = Du.hit(D.m, by, amount); if (r) duelSaid(r) }
function duelDown(who) {
	const D = game.duel; if (!D || !D.m || duelGuest()) return;
	if (who == 0) { game.booms.push({pos: s.p.slice(), t: game.t, r: s.radius * 4, col: [1, 0.72, 0.4], life: 1.8}); Snd.cue('destroyed') }
	const both = who == 0 ? game.npcs.some(n => n.duel && n.cs.dead) : game.pcs.dead, r = Du.killed(D.m, who, both); if (r) duelSaid(r);
}
function duelSaid(r) {
	const D = game.duel, m = D.m, mine = r.winner == 0, why = r.how == 'kill' ? (mine ? 'rival destroyed' : 'you were destroyed') : r.how == 'sudden' ? 'sudden death' : 'more damage at 5:00 (' + Math.round(r.dealt[0]) + ' to ' + Math.round(r.dealt[1]) + ')';
	say((mine ? 'You take round ' : 'The rival takes round ') + r.round + ': ' + why + ' · ' + m.wins[0] + '–' + m.wins[1], mine ? '#7fd1a8' : '#e5484d');
	D.banner = {text: m.phase == 'over' ? (m.wins[0] > m.wins[1] ? 'YOU WIN THE DUEL' : 'THE RIVAL WINS THE DUEL') : mine ? 'ROUND ' + r.round + ' TO YOU' : 'ROUND ' + r.round + ' TO THE RIVAL', sub: why + ' · ' + m.wins[0] + '–' + m.wins[1], until: game.t + Du.DUEL.between, col: mine ? '#7fd1a8' : '#e5484d'};
	Snd.cue(mine ? 'clearance' : 'warning');
	duelNetEvent({e: 'said', r});
	if (m.phase == 'over') setTimeout(() => { if (game.duel.m == m) overlay('duelOver') }, 3500);
}
const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function duelHud() {
	const D = game.duel; if (!D || !D.m) return null; const m = D.m;
	return {clock: m.phase == 'sudden' ? 'SUDDEN DEATH' : m.phase == 'over' ? 'FINAL' : clock(Math.ceil(Du.left(m))), urgent: m.phase == 'sudden' || (m.phase == 'fight' && Du.left(m) < 30), round: 'Round ' + m.round + ' of 3 · You ' + m.wins[0] + ' – ' + m.wins[1] + ' Rival',
		dealt: 'Damage ' + Math.round(m.dealt[0]) + ' – ' + Math.round(m.dealt[1]) + duelNetHud(), banner: D.banner && game.t < D.banner.until ? D.banner : null};
}
/* the duel's screens: picking a ship (and how to play: the AI now; online and LAN come next), and the result */
function duelPick(body, button, close) {
	RG.pause();
	const D = game.duel, row = r => { const b = Du.build(r.id), x = Du.rating(b.ship); return '<label class="duel-ship"><input type="radio" name="duelShip" value="' + r.id + '"' + (r.id == D.pick ? ' checked' : '') + '> <b>' + esc(b.ship.name) + '</b> · ' + esc(r.role) + '<br><span>' + esc(r.text) + '</span><br><span class="duel-num">hull ' + b.ship.hull + ' · shields ' + b.ship.shield + ' · ' + x.dps.toFixed(0) + ' damage a second' + (x.msl ? ' · missiles' : '') + ' · ' + b.ship.speed + ' m/s · turn ' + b.ship.agility + '</span></label>' };
	body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">Duel</h1><p>Two pilots, an asteroid field, 20 km apart. Best of three rounds of 5:00: destroy the other ship, or do more damage by the end; level, and the next hit wins. Rocks and rams hurt in proportion to your speed.</p>'
		+ '<h2>Your ship</h2><div class="duel-ships">' + Du.ROSTER.map(row).join('') + '</div>'
		+ '<h2>Opponent</h2>' + duelNetChoices();
	duelNetWire(body);
	button(D.net ? 'Ready' : 'Start', () => { const c = body.querySelector('input[name=duelShip]:checked'); D.pick = c ? c.value : D.pick; if (duelNetGo(body, close)) return; D.opp = null; close(); duelBegin() }, true).focus();
	button('Leave duels', () => { location.href = location.pathname });
}
function duelOver(body, button, close) {
	RG.pause();
	if (game.duel.net) return duelNetOver(body, button, close);
	const D = game.duel, m = D.m, won = m.wins[0] > m.wins[1];
	body.innerHTML = '<p class="build">Rifthelm · duel</p><h1 id="ovT">' + (won ? 'You win the duel' : 'The rival wins the duel') + ' · ' + m.wins[0] + '–' + m.wins[1] + '</h1><p>Your ' + esc(Du.build(m.ships[0]).ship.name) + ' against the rival\'s ' + esc(Du.build(m.ships[1]).ship.name) + '.</p>';
	button('Rematch', () => { D.opp = m.ships[1]; close(); duelBegin() }, true).focus();
	button('Choose ship', () => overlay('duel'));
	button('Leave duels', () => { location.href = location.pathname });
}
/* ---------------- duels over a network (0.5.2: net.js) ----------------
   Against a pilot on this network (LAN: Rudolf OS's duel service, asked for through the game kit) or online (the duel
   relay, with room codes and quick match). The host's game decides (duel.js's match, as against the AI: its hits on
   the other's ship, the other's shots on it, the clock); the guest flies its own ship at once and takes its shields,
   hull and the match from the host. The other's ship is a duelist like the AI's, flown from the network (n.remote,
   smoothed: net.js ghost); its shots arrive and fly as the AI's do. Their own functions, to keep play.js's hooks small */
const duelGuest = () => !!(game.duel && game.duel.net && game.duel.net.role == 'guest');
const duelSide = i => duelGuest() ? 1 - i : i;
const duelNetLive = () => !!(game.duel && game.duel.net && game.duel.net.state == 'ready');
/* (the duel goes on while the window is hidden or the menu is up: the other pilot's doesn't stop) */
const DUEL_LOOP = {get whilePaused() { return duelNetLive() || wingOn() || airOn() }};   /* (0.6.1: a wing doesn't stop either) */
const RELAY = Ne.relayUrl(location.search);
const netNow = () => performance.now() / 1000;
const r2 = x => Math.round(x * 100) / 100;
const duelNetHud = () => { const N = game.duel && game.duel.net; return N && N.rtt != null ? ' · ' + Math.round(N.rtt * 1000) + ' ms' : '' };
const lanOk = () => !!(RG.lan && RG.inDesktop);
const howName = () => game.duel.netHow == 'lan' ? 'on this network' : 'online';
/* the duel screen's opponents: the AI; LAN (host, or join one found on the network); online (quick match, host with a
   code, join with one: "not set up yet" while there's no relay) */
function duelNetChoices() {
	const D = game.duel, N = D.net, ws = !!RELAY, lan = lanOk();
	if (N && N.state == 'ready') return '<p class="duel-opp">Against the other pilot ' + howName() + ' (connected). Pick your ship and press Ready: the next duel starts when you both are.</p>';
	return '<div class="duel-opp">'
		+ '<label><input type="radio" name="duelOpp" value="ai" checked> AI pilot (practice)</label>'
		+ '<label' + (lan ? '' : ' class="muted"') + '><input type="radio" name="duelOpp" value="lan"' + (lan ? '' : ' disabled') + '> LAN: a pilot on this network' + (lan ? '' : ' (needs Rudolf OS 1.6.1: its duel service)') + '</label>'
		+ (lan ? '<div class="duel-sub" data-for="lan"><label><input type="radio" name="duelLan" value="host" checked> Host a duel on this computer</label><div id="duelLanList" class="duel-found"></div><button type="button" id="duelLanFind">Look for duels on this network</button></div>' : '')
		+ '<label' + (ws ? '' : ' class="muted"') + '><input type="radio" name="duelOpp" value="ws"' + (ws ? '' : ' disabled') + '> Online (WebSocket)' + (ws ? '' : ': not set up yet') + '</label>'
		+ (ws ? '<div class="duel-sub" data-for="ws"><label><input type="radio" name="duelWs" value="quick" checked> Quick match: the next pilot looking</label><label><input type="radio" name="duelWs" value="host"> Host: get a code to give a friend</label><label><input type="radio" name="duelWs" value="join"> Join with a code <input id="duelCode" maxlength="8" placeholder="ABC123" autocomplete="off" spellcheck="false"></label></div>' : '')
		+ '<p class="small" id="duelNetNote"></p></div>';
}
function duelNetWire(body) {
	const sub = () => { const v = (body.querySelector('input[name=duelOpp]:checked') || {}).value; for (const d of body.querySelectorAll('.duel-sub')) d.hidden = d.dataset.for != v };
	for (const r of body.querySelectorAll('input[name=duelOpp]')) r.onchange = () => { sub(); if (r.value == 'lan' && r.checked) duelLanFind(body) };
	const f = body.querySelector('#duelLanFind'); if (f) f.onclick = () => duelLanFind(body);
	const c = body.querySelector('#duelCode');
	if (c) { c.oninput = () => { c.value = Ne.normCode(c.value).slice(0, Ne.NET.codeLen); const j = body.querySelector('input[name=duelWs][value=join]'); if (j) j.checked = true }; c.onkeydown = e => e.stopPropagation(); c.onkeyup = e => e.stopPropagation() }
	sub();
}
/* the duels hosted on this network (the duel service's mDNS search, through the game kit) */
async function duelLanFind(body) {
	const D = game.duel, list = body.querySelector('#duelLanList'); if (!list) return;
	list.textContent = 'Looking for duels on this network…';
	const r = RG.lan ? await RG.lan.find() : null;
	if (!list.isConnected) return;
	list.textContent = '';
	if (!r || r.error) { list.textContent = !r ? 'This computer did not answer: LAN duels need Rudolf OS 1.6.1 or later.' : 'Could not look: ' + r.error; return }
	D.lanGames = r.games;
	if (!r.games.length) { list.textContent = 'No duels hosted on this network yet: host one, or look again once the other pilot has.'; return }
	r.games.forEach((g, i) => {
		const l = document.createElement('label'), x = document.createElement('input'), same = g.ver == BUILD.version;
		x.type = 'radio'; x.name = 'duelLan'; x.value = 'join:' + i; x.disabled = !same; if (same && !list.querySelector('input:not([disabled])')) x.checked = true;
		l.append(x, ' Join the duel on ' + g.name + (same ? '' : ' (Rifthelm ' + g.ver + ': both need the same version)'));
		list.appendChild(l);
	});
}
/* Start (or Ready) on the duel screen: true if it's a duel over a network (handled here) */
function duelNetGo(body, close) {
	const D = game.duel, N = D.net;
	if (N && N.state == 'ready') { close(); duelNetAgain(); return true }
	const opp = (body.querySelector('input[name=duelOpp]:checked') || {}).value;
	if (!opp || opp == 'ai') return false;
	const note = t => { const n = body.querySelector('#duelNetNote'); if (n) n.textContent = t; return true };
	if (opp == 'ws') {
		const how = (body.querySelector('input[name=duelWs]:checked') || {}).value || 'quick', code = Ne.normCode((body.querySelector('#duelCode') || {}).value);
		if (how == 'join' && !Ne.validCode(code)) return note('Type the six-letter code the other pilot was given.');
		duelNetConnect(RELAY, {want: how, code: how == 'join' ? code : undefined, how: 'ws'}); return true;
	}
	if (!lanOk()) return note('LAN duels need Rudolf OS 1.6.1 or later.');
	const lan = (body.querySelector('input[name=duelLan]:checked') || {}).value || 'host';
	if (lan == 'host') { duelLanHost(); return true }
	const g = (D.lanGames || [])[+lan.split(':')[1]]; if (!g) return note('Pick a duel to join, or host one.');
	duelNetConnect(g.url, {want: 'join', code: g.code, how: 'lan'}); return true;
}
/* hosting on this network: Rudolf OS starts its duel service (for this match only), and this game joins it first */
async function duelLanHost() {
	const D = game.duel; D.netHow = 'lan'; D.netWait = {text: 'Starting this computer\'s duel service…'}; overlay('duelWait');
	const w = D.netWait, r = await RG.lan.host({ver: BUILD.version});
	if (w.cancelled || D.net) { if (r && r.url) RG.lan.stop(); return }
	if (!r || r.error || !r.url) { D.netWait = {text: !r ? 'This computer did not answer: LAN duels need Rudolf OS 1.6.1 or later.' : 'The duel service could not start: ' + r.error, failed: true}; overlay('duelWait'); return }
	D.lanHosting = true;
	duelNetConnect(r.url, {want: 'host', how: 'lan', code: r.code});
}
function duelNetConnect(url, o) {
	const D = game.duel;
	D.netHow = o.how; D.netWait = {text: 'Connecting…'}; D.again = null; D.netOut = []; D.netEv = []; D.netAcc = 0; D.netN = 0;
	const N = Ne.session(Ne.ws(Ne.helloUrl(url, {want: o.want, ver: BUILD.version, code: o.code})), {ver: BUILD.version, want: o.want, code: o.code, ship: D.pick, chat: true, voice: true});
	D.net = N; chatRoom(N, 'duel');   /* (0.9.112) */
	N.on('room', code => { D.netWait = o.how == 'lan' ? {text: 'Hosting a duel on this network: waiting for the other pilot to join…'} : {code, text: 'Waiting for the other pilot to join with it…'}; overlay('duelWait') })
		.on('waiting', () => { D.netWait = {text: 'Looking for a pilot running Rifthelm ' + BUILD.version + '…'}; overlay('duelWait') })
		.on('paired', () => { D.netWait = {text: 'Found the other pilot…'}; overlay('duelWait') })
		.on('ready', peer => { D.peerShip = Du.byId(peer.ship).id; if (N.role == 'host') duelNetStart(); else { D.netWait = {text: 'Connected: the host starts the duel…'}; overlay('duelWait') } })
		.on('msg', duelNetMsg)
		.on('end', duelNetEnded);
	overlay('duelWait');
	duelNetBg();
}
/* the host starts a match (the first, or once both are ready for another) */
function duelNetStart() {
	const D = game.duel, ships = [D.pick, D.peerShip];
	D.again = null;
	D.net.send({k: 'start', seed: D.seed, ships});
	duelNetBegin(D.seed, ships);
}
/* a match over the network begins: ships = [yours, theirs]; the arena the host's seed made */
function duelNetBegin(seed, ships) {
	const D = game.duel;
	D.again = null; D.netOut = []; D.netEv = []; D.netAcc = 0; D.myFlares = null;
	if (D.seed != seed || !D.A) { D.seed = seed; D.m = null; duelArena() }
	D.pick = ships[0]; D.opp = ships[1];
	$('ov').hidden = true; RG.resume(); hud.focus();
	duelBegin();
}
/* (duelPlace) the other pilot's ship: flown from the network; your shots go to them as they're fired */
function duelNetPlace(n) {
	const D = game.duel;
	n.remote = true; n.ghost = Ne.ghost(); n.vAfter = n.s.v.slice(); n.name = 'Rival ' + n.ship.name;
	D.lastCond = Ne.packCond(n.cs); D.myFlares = game.pcs.load.flares;
	game.shots.push = function (...xs) { const G = game.duel; for (const x of xs) if (x.owner == 'me' && G.net && G.netOut.length < 200) G.netOut.push(Ne.packShot(x, G.c, 'duelist')); return Array.prototype.push.apply(this, xs) };
}
/* every step: the other ship smoothed; what happened to send; 30 times a second, a message */
function duelNetStep(dt) {
	const D = game.duel, N = D.net; N.tick(); if (!D.net || N.state != 'ready' || !D.m) return;
	const host = N.role == 'host', n = game.npcs.find(x => x.remote);
	if (n) {
		/* (the host: a ram bounced the other's ship; and the damage they took, for their screen) */
		if (host && !n.cs.dead) { const dv = sub(n.s.v, n.vAfter); if (len(dv) > 0.01) D.netEv.push({e: 'kick', dv: dv.map(r2)}) }
		Ne.ghostStep(n.ghost, n.s, dt, netNow()); n.pos = n.s.p; n.vAfter = n.s.v.slice();
		if (host) { const c = Ne.packCond(n.cs), l = D.lastCond; if (l && (c.sh < l.sh - 0.01 || c.hu < l.hu - 0.01)) D.netEv.push({e: 'hit', sh: r2(Math.max(0, l.sh - c.sh)), hu: r2(Math.max(0, l.hu - c.hu))}); D.lastCond = c }
	}
	const fl = game.pcs.load.flares; if (D.myFlares != null && fl < D.myFlares) D.netEv.push({e: 'flare'}); D.myFlares = fl;
	D.netAcc += dt; if (D.netAcc < 1 / Ne.NET.rate - 1e-6) return; D.netAcc = 0;
	const out = {k: host ? 'st' : 'in', n: ++D.netN, me: Ne.packShip(s, D.c), c: {thr: r2(game.throttle || 0)}, sh: D.netOut.splice(0, Ne.NET.shots), ev: D.netEv.splice(0, 32)};
	if (host) { out.m = Ne.packMatch(D.m); out.cond = [Ne.packCond(game.pcs), n ? Ne.packCond(n.cs) : null] }
	N.send(out);
}
/* a message from the other pilot's game */
function duelNetMsg(m) {
	const D = game.duel, N = D.net; if (!N) return;
	const host = N.role == 'host';
	if (m.k == 'start' && !host) { if (!Number.isInteger(m.seed) || !Array.isArray(m.ships) || m.ships.length != 2) return; const ids = m.ships.map(x => Du.byId(x).id); D.peerShip = ids[0]; return duelNetBegin(m.seed, [ids[1], ids[0]]) }
	if (m.k == 'again') {
		D.peerShip = Du.byId(m.ship).id; D.again = Object.assign(D.again || {}, {peer: true});
		if (host && D.again.me) return duelNetStart();
		say('The other pilot is ready for another duel', '#9fb0cc'); return;
	}
	if (m.k != (host ? 'in' : 'st') || !D.m) return;
	const n = game.npcs.find(x => x.remote);
	if (n) Ne.ghostSet(n.ghost, Ne.unpackShip(m.me, D.c), netNow());
	for (const o of Array.isArray(m.sh) ? m.sh.slice(0, 64) : []) { const x = Ne.unpackShot(o, D.c, 'duelist', 'me'); if (x) Array.prototype.push.call(game.shots, x) }
	if (!host) duelNetState(m, n);
	for (const e of Array.isArray(m.ev) ? m.ev.slice(0, 32) : []) duelNetEv(e, n, host);
}
/* (the guest) the match, and both ships' shields and hull, as the host has them */
function duelNetState(m, n) {
	const D = game.duel, mm = Ne.mirror(m.m);
	if (mm && mm.seed === D.m.seed) Object.assign(D.m, mm);
	const c = Array.isArray(m.cond) ? m.cond : [], boom = x => game.booms.push({pos: x.p.slice(), t: game.t, r: x.radius * 4, col: [1, 0.72, 0.4], life: 1.8});
	if (Ne.condOk(c[1])) { const pc = game.pcs; pc.shield = Math.min(pc.shieldMax, c[1].sh); pc.hull = Math.min(pc.hullMax, c[1].hu); if (c[1].dead && !pc.dead) { pc.dead = true; boom(s); Snd.cue('destroyed') } else if (!c[1].dead) pc.dead = false }
	if (n && Ne.condOk(c[0])) { n.cs.shield = Math.min(n.cs.shieldMax, c[0].sh); n.cs.hull = Math.min(n.cs.hullMax, c[0].hu); if (c[0].dead && !n.cs.dead) { n.cs.dead = true; boom(n.s); Snd.cue('boom', 1, atOf(n.s.p, n.s.v)); if (game.tgt == n) game.tgt = null } }
}
const fin = x => typeof x == 'number' && isFinite(x);
function duelNetEv(e, n, host) {
	if (!e || typeof e.e != 'string') return;
	const D = game.duel;
	/* their flare: the missiles chasing them may lose them */
	if (e.e == 'flare') { for (const x of game.shots) if (x.target == 'duelist' && Math.random() < C.COMBAT.flareChance) x.target = null; return }
	if (host) {
		/* the guest hit a rock (its own game felt it): the damage, here */
		if (e.e == 'rock' && n && !n.cs.dead && fin(e.v) && e.v > 0 && e.v < 1e4) { C.crash(n.cs, e.v, 1, 1, game.t);   /* (0.9.9: the speed, the host's own rule) */ D.lastCond = Ne.packCond(n.cs); n.cs.lastHit = game.t; if (n.cs.dead) destroyed(n, false) }
		return;
	}
	if (e.e == 'said' && e.r && (e.r.winner === 0 || e.r.winner === 1) && Array.isArray(e.r.dealt)) return duelSaid({winner: 1 - e.r.winner, how: String(e.r.how), round: e.r.round, dealt: [e.r.dealt[1], e.r.dealt[0]], t: e.r.t});
	if (e.e == 'sudden' || e.e == 'next') return duelEvent(e.e, D.m);
	/* a hit on you, as the host had it: the flash, the sound and the modules (the shields and hull come with the state) */
	if (e.e == 'hit' && fin(e.sh) && fin(e.hu)) {
		game.hitAt = game.t; Snd.cue(e.hu > 0 ? 'hullHit' : 'shieldHit');
		for (let k = Math.min(500, e.hu) * C.COMBAT.moduleShare; k > 0; k -= 6) { const r = M.hit(game.pcs.fit, Math.min(k, 6), Math.random()); if (r.alert) moduleAlert(r.alert) }
		return;
	}
	if (e.e == 'kick' && Array.isArray(e.dv) && e.dv.length == 3 && e.dv.every(v => fin(v) && Math.abs(v) < 2000)) { s.v = add(s.v, e.dv); if (n) { say('Collision with ' + n.name, '#f2a33a'); Snd.cue('collide', len(e.dv)) } }
}
/* (bumped) a rock you hit, as the guest: the host's game takes the damage */
function duelNetRock(v) { const D = game.duel; if (duelNetLive() && D.m && v > 0) D.netEv.push({e: 'rock', v: r2(v)}) }
/* (duelSaid, duelStep) what the host's match did, for the guest's screen */
function duelNetEvent(e) { const D = game.duel; if (D && D.net && D.net.role == 'host' && D.netEv) D.netEv.push(e.r ? {e: e.e, r: {winner: e.r.winner, how: e.r.how, round: e.r.round, dealt: e.r.dealt.map(r2), t: r2(e.r.t)}} : e) }
/* ready for another duel (Rematch, or Ready after choosing a ship): the host starts it once both are */
function duelNetAgain() {
	const D = game.duel, N = D.net; if (!N || N.state != 'ready') return;
	D.again = Object.assign(D.again || {}, {me: true});
	N.send({k: 'again', ship: D.pick});
	if (N.role == 'host' && D.again.peer) return duelNetStart();
	D.netWait = {text: N.role == 'host' ? 'Waiting for the other pilot to be ready…' : D.again.peer ? 'Both ready: the host starts the duel…' : 'Waiting for the other pilot to be ready…'}; overlay('duelWait');
}
/* the duel ended: the connection closed, the other left, the versions differ, or you left */
function duelNetEnded(e) {
	const D = game.duel; if (!D) return;
	D.net = null; D.netEnd = e; D.netWait = null;
	if (D.lanHosting) { D.lanHosting = false; if (RG.lan) RG.lan.stop() }
	game.npcs = game.npcs.filter(n => !n.remote); if (game.tgt && game.tgt.remote) game.tgt = null;
	game.shots = []; D.m = null; D.banner = null;
	if (e.why == 'mine') { overlay('duel'); return }
	say(e.text, '#f2a33a'); Snd.cue('warning');
	overlay('duelEnd');
}
/* the screens: waiting (connecting, your code, the queue), the result, and the end */
function duelNetWait(body, button) {
	const D = game.duel, w = D.netWait || {text: ''};
	body.innerHTML = '<p class="build">Rifthelm · duel ' + howName() + '</p><h1 id="ovT">' + (w.code ? 'Your code: <span class="duel-code">' + esc(w.code) + '</span>' : 'Duel ' + howName()) + '</h1><p id="duelWaitText">' + esc(w.text) + '</p>'
		+ (w.code ? '<p class="small">Give the other pilot this code: on the duel screen they choose Online, Join with a code, and type it.</p>' : '');
	if (w.failed) { const b = button('Back', () => overlay('duel'), true); b.dataset.back = 1; b.focus(); return }
	const no = button('Cancel', () => { w.cancelled = true; if (D.net) D.net.leave(); else overlay('duel') }, true); no.dataset.back = 1; no.focus();
}
function duelNetOver(body, button, close) {
	const D = game.duel, m = D.m, won = m.wins[0] > m.wins[1];
	body.innerHTML = '<p class="build">Rifthelm · duel ' + howName() + '</p><h1 id="ovT">' + (won ? 'You win the duel' : 'The other pilot wins the duel') + ' · ' + m.wins[0] + '–' + m.wins[1] + '</h1><p>Your ' + esc(Du.build(m.ships[0]).ship.name) + ' against their ' + esc(Du.build(m.ships[1]).ship.name) + '.' + (D.again && D.again.peer ? ' The other pilot is ready for another.' : '') + '</p>';
	button('Rematch', () => { close(); duelNetAgain() }, true).focus();
	button('Choose ship', () => overlay('duel'));
	button('Leave', () => { if (D.net) D.net.leave() });
}
function duelNetEnd(body, button) {
	const e = game.duel.netEnd || {text: ''};
	body.innerHTML = '<p class="build">Rifthelm · duel</p><h1 id="ovT">The duel is over</h1><p>' + esc(e.text) + '</p>';
	button('Back to duels', () => overlay('duel'), true).focus();
	button('Leave duels', () => { location.href = location.pathname });
}
/* while the window is hidden (no frames drawn), the duel goes on: a timer steps it; and leaving the page says so */
let netBg = null;
function duelNetBg() {
	if (netBg) return;
	let last = performance.now();
	netBg = setInterval(() => {
		const t = performance.now();
		if (!document.hidden || !duelNetLive()) { last = t; return }
		let k = Math.min(240, Math.floor((t - last) / 1000 * 60)); last += k * 1000 / 60;
		while (k-- > 0) { update(1 / 60); RG.frame() }
	}, 100);
	addEventListener('pagehide', () => { const N = game.duel && game.duel.net; if (N) N.leave() });
}
/* ---------------- (0.6.1) the co-op wing (wing.js, net.js room()) ----------------
   Up to four pilots in the host's galaxy (docs/plan-rifthelm-pilots.md P5b). The host's game is the world (its
   system, day and NPCs); each pilot flies their own ship and sends it; hits go through the host. A guest saves only
   their pilot, on the host's day while in the wing, back on their own galaxy's day after. Docking and the markets in a
   wing came with 0.6.2 (P5b-2), the missions the host shares with 0.6.3 (P5c). Their own functions, to keep play.js's
   hooks small */
const wingOn = () => !!(game.wing && game.wing.N && game.wing.N.state == 'ready');
const wingGuest = () => wingOn() && game.wing.N.role == 'guest' && !!game.wing.days;
const wingHost = () => wingOn() && game.wing.N.role == 'host';
const wingAway = () => wingGuest() && game.wing.star && game.wing.star != game.star.id;
/* (0.6.4) does this game keep its system (its ships, traffic, missions' ships)? The host's always; a guest's when
   it's away from the host, roaming on its own */
const wingKeeps = () => !wingGuest() || (wingAway() && (!game.wing.keep.has(game.star.id) || game.wing.keep.get(game.star.id) == game.wing.N.id));   /* (0.6.5: away with others of the wing there, the first there keeps it) */
/* (0.6.5) a game keeping a system the wing is in: the host's, or a guest's away from it with others there */
const wingKeeper = () => wingHost() || (wingGuest() && wingKeeps());
/* (0.6.5) to one of the wing in your system: the host's straight, a keeper guest's through the host */
function wingSendTo(seat, m) { const N = game.wing.N; if (N.role == 'host') N.sendTo(seat, m); else N.send({k: 'fw', to: seat, m}) }
const r0 = v => v.map(x => Math.round(x));
/* a member's ship here, flown from the network (seat: 0 the host, 1-3 guests) */
function wingMember(seat, model, name) {
	const id = 'w' + seat, had = game.npcs.find(n => n.id == id);
	const def = S.ships().find(x => x.id == model) || S.hull(model) || S.ships()[0];
	if (had && had.model == def.id) return had;
	if (had) game.npcs = game.npcs.filter(n => n != had);   /* (0.9.118: they have changed ships at a port: the old hull stayed on the others' screens, and a contest goes by the hull) */
	const n = {id, member: seat, remote: true, ghost: Ne.ghost(), role: 'wing', faction: null, ship: def, name, kind: 'ship', model: def.id, cloak: 0, docked: false, seenAt: game.t, known: !!game.air /* (over a battle: named in the room, whichever side) */};
	n.s = Fl.create(def, {p: s.p.slice(), q: s.q.slice(), v: [0, 0, 0]}); n.s.radius = Math.max(2, def.length / 2);
	n.cs = C.state(game.air && Af.shipOf(def.id) || O.derive(def)); n.cs.id = id; n.pos = n.s.p; n.radius = n.s.radius; n.ai = {mode: 'hold', base: 'hold', fleeAt: 0}; n.home = n.s.p; n.next = 0; n.foe = null; n.cargo = [];
	npcMesh(n); game.npcs.push(n); if (had && game.tgt == had) game.tgt = n;
	return n;
}
/* (a guest) one of the host's NPCs, flown from the network */
function wingNpc(u, far) {
	const was = !far && farOutOf(u.id, u.me); if (was) return was;   /* (0.9.104: out of cruise, the same ship) */
	const def = S.ships().find(x => x.id == u.full.ship); if (!def) return null;
	const n = {id: u.id, remote: true, wingNpc: true, ghost: Ne.ghost(), role: u.full.role, faction: u.full.faction, ship: def, name: u.full.name, kind: 'ship', wanted: u.full.wanted, seenAt: game.t, provoked: false};
	n.s = Fl.create(def, {p: u.me.p.slice(), q: u.me.q.slice(), v: u.me.v.slice()}); n.s.radius = Math.max(2, def.length / 2);
	n.cs = C.state(def.marshal ? def : O.derive(def)); n.cs.id = n.id; n.pos = n.s.p; n.radius = n.s.radius; n.ai = {mode: 'hold', base: 'hold', fleeAt: 0}; n.home = n.s.p; n.next = 0; n.foe = null;
	n.cargo = Ca.wreck(n.role, def); n.scanned = null; n.scanT = 0;
	npcMesh(n); if (!far) game.npcs.push(n);
	return n;
}
/* (0.6.3) the Wing screen's missions: the host's own, to share; a guest's, the ones shared */
function wingMissionsHtml() {
	const W = game.wing, P = game.P, pay = m => Number(m.reward).toLocaleString('en') + ' ' + esc(m.currency);
	const row = (m, b) => '<li><b>' + esc(m.text) + '</b>' + b + '<br><span class="small">' + esc(En.need(m)) + ' · due day ' + Math.floor(m.due) + ' · ' + pay(m) + '</span></li>';
	if (wingHost()) {
		const ms = (P.missions || []).filter(x => !x.done);
		return '<h2 class="small">Your missions</h2>' + (ms.length ? '<ul id="wingMs">' + ms.map((m, i) => row(m, W.shared.includes(m) ? ' <span class="small">· shared with the wing</span>' : m.kind == 'distress' ? ' <span class="small">· your own: what it brings back goes in your hold</span>' : m.kind == 'recovery' ? ' <span class="small">· your own: its recorder is kept with your records</span>' : ' <button class="small" data-wshare="' + i + '">Share with the wing</button>')).join('') + '</ul>'
			: '<p class="muted small" id="wingMs">None in hand. Take work at a bulletin board, and share it here.</p>')
			+ '<p class="muted small">A mission you share: each of the wing may take it as their own. Its ships come to your game, and the work counts for everyone who took it, whoever does it; each is paid, in their own game, when it\'s done.</p>';
	}
	const held = new Set((P.missions || []).filter(x => !x.done).map(x => x.id));
	return '<h2 class="small">Shared by the host</h2>' + (W.offers.length ? '<ul id="wingMs">' + W.offers.map((u, i) => row(Object.assign({}, u.m, {kills: u.p.k, stay: u.p.s, depot: !!u.p.d, delivered: !!u.p.v, surveyed: !!u.p.u}), W.taken.has(u.m.id) ? ' <span class="small">· yours, with the wing</span>' : W.over.has(u.m.id) ? ' <span class="small">· done</span>' : ' <button class="small" data-wtake="' + i + '">' + (held.has(u.m.id) ? 'With the wing again' : 'Take it') + '</button>')).join('') + '</ul>'
		: '<p class="muted small" id="wingMs">None yet: the host shares missions from this screen.</p>');
}
/* the wing's screen: host (online or on this network) or join (a code, or one found on this network); in a wing, who's
   in it, the code, Rejoin when away, and Leave */
function wingScreen(body, button, close) {
	const W = game.wing, N = W && W.N, ws = !!RELAY, lan = lanOk();
	if (N && (N.state == 'ready' || N.state == 'paired' || N.state == 'relay' || N.state == 'connecting')) {
		const wh = seat => { const x = seat == 0 && N.role == 'host' ? placeShown(game.star.name, game.star.id) : seat == 0 && W.starName ? placeShown(W.starName, W.star) /* (the wing is where its host is: a guest elsewhere hears nothing else of it) */ : W.where && placeShown(W.where.get(seat), W.at && W.at.get(seat)); return (x ? ' · at ' + x : '') + ' · ' + tr(W.off.get(seat) ? 'breaker safety off' : 'breaker safety on') };   /* (0.9.118: the safety) */   /* (0.6.4: where each is) */
		const who = [W.myName + ' (you' + (N.role == 'host' ? ', the host' : '') + ') · at ' + placeShown(game.star.name, game.star.id) + ' · ' + tr(game.settings.wing.safety ? 'breaker safety on' : 'breaker safety off'), ...[...(W.names || new globalThis.Map()).entries()].filter(([seat]) => seat != (N.role == 'host' ? 0 : N.id)).map(([seat, nm]) => shownName(nm) + (seat == 0 ? ' (the host)' : '') + wh(seat))];
		body.innerHTML = '<h1 id="ovT">Wing</h1>' + (N.state != 'ready' ? '<p id="wingWait">' + esc(W.wait || 'Connecting…') + '</p>' : '')
			+ (W.code && N.role == 'host' ? '<p>Wing code: <b id="wingCode" class="duel-code">' + esc(W.code) + '</b>' + (W.how == 'lan' ? ' (on this network)' : ' (give it to up to three friends)') + '</p>' : '')
			+ (N.state == 'ready' ? '<p class="small">In the wing:</p><ul id="wingWho">' + who.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '')
			+ (wingAway() ? '<p class="small" id="wingAway">Your wing is at ' + esc(placeShown(W.starName, W.star) || 'another system') + '. Away from it you fly on your own, still in the host\'s galaxy: its markets and colonies wherever you go (your trades go into them), the ships in your system your game\'s.</p>' : '')
			+ (N.state == 'ready' ? wingMissionsHtml() : '')
			+ '<p class="muted small">In a wing, the host\'s galaxy is the world: its markets (your trades go into them) and its colonies. Each of you keeps your own ship, money, cargo and missions; a guest\'s own galaxy waits, untouched, until they leave.</p>';
		if (N.state == 'ready') chatActs(body, N);   /* (0.9.112: mute and block, and the host's silencing) */
		body.querySelectorAll('[data-wshare]').forEach(b => { b.onclick = () => { wingShare(+b.dataset.wshare); overlay('wing') } });   /* (0.6.3) */
		body.querySelectorAll('[data-wtake]').forEach(b => { b.onclick = () => { wingTake(+b.dataset.wtake); overlay('wing') } });
		if (wingAway()) button('Rejoin the wing', () => { close(); wingRejoin() });   /* (0.6.4: or fly on alone: away, your game keeps your system, in the host's galaxy) */
		button('Leave the wing', () => { close(); N.leave() });
		return;
	}
	const hc = Cr.hcOf(game.P) == 'on';
	body.innerHTML = '<h1 id="ovT">Wing</h1><p class="small">Fly together, up to four pilots, in the host\'s galaxy: their system, their day, their pirates. Each of you keeps your own ship, money and pilot.' + (hc ? ' You fly Hardcore: as the host you take only Hardcore pilots; as a guest, only a Hardcore host\'s wing would be yours to choose.' : '') + '</p>'
		+ (W && W.end ? '<p id="wingEnd" class="small">' + esc(W.end.text) + '</p>' : '')
		+ '<div class="duel-opp">'
		+ '<label' + (ws ? '' : ' class="muted"') + '><input type="radio" name="wingHow" value="host"' + (ws ? ' checked' : ' disabled') + '> Host a wing online' + (ws ? '' : ': not set up yet') + '</label>'
		+ '<label' + (ws ? '' : ' class="muted"') + '><input type="radio" name="wingHow" value="join"' + (ws ? '' : ' disabled') + '> Join a wing online, with its code <input id="wingCodeIn" maxlength="6" autocomplete="off" spellcheck="false"></label>'
		+ '<label' + (lan ? '' : ' class="muted"') + '><input type="radio" name="wingHow" value="lanhost"' + (lan ? (ws ? '' : ' checked') : ' disabled') + '> Host a wing on this network' + (lan ? '' : ' (needs Rudolf OS 1.6.2)') + '</label>'
		+ (lan ? '<label><input type="radio" name="wingHow" value="lanjoin"> Join a wing on this network</label><div id="wingLanList" class="duel-found"></div>' : '')
		+ '</div><p class="small" id="wingNote"></p>';
	const ci = body.querySelector('#wingCodeIn');
	if (ci) { ci.oninput = () => { ci.value = Ne.normCode(ci.value).slice(0, Ne.NET.codeLen); body.querySelector('input[name=wingHow][value=join]').checked = true }; ci.onkeydown = e => e.stopPropagation(); ci.onkeyup = e => e.stopPropagation() }
	const lj = body.querySelector('input[name=wingHow][value=lanjoin]'); if (lj) lj.onchange = () => wingLanFind(body);
	button('Start', () => {
		const how = (body.querySelector('input[name=wingHow]:checked') || {}).value, note = t => { body.querySelector('#wingNote').textContent = t };
		if (game.duel) return note('Leave duels first.');
		if (how != 'host' && how != 'lanhost' && (game.docked || game.landed)) return note('Launch first: a guest joins the wing in space.');
		if (how == 'host') return wingConnect(RELAY, {want: 'host', how: 'ws'}), close();
		if (how == 'join') { const code = Ne.normCode(ci.value); if (!Ne.validCode(code)) return note('Type the six-letter code the host was given.'); wingConnect(RELAY, {want: 'join', code, how: 'ws'}); return close() }
		if (how == 'lanhost') return wingLanHost(), close();
		if (how == 'lanjoin') { const pick = body.querySelector('input[name=wingLan]:checked'), g = pick && (W && W.lanGames || game.wingLan || [])[+pick.value]; if (!g) return note('Pick a wing to join.'); wingConnect(g.url, {want: 'join', code: g.code, how: 'lan'}); return close() }
		note('Pick how to fly.');
	});
}
async function wingLanFind(body) {
	const list = body.querySelector('#wingLanList'); if (!list) return;
	list.textContent = 'Looking on this network…';
	const r = RG.lan ? await RG.lan.find() : null; if (!list.isConnected) return;
	list.textContent = ''; game.wingLan = r && r.games || [];
	if (!r || r.error) { list.textContent = !r ? 'This computer did not answer.' : 'Could not look: ' + r.error; return }
	if (!r.games.length) { list.textContent = 'No game hosted on this network yet.'; return }
	r.games.forEach((g, i) => { const l = document.createElement('label'), x = document.createElement('input'), same = g.ver == BUILD.version; x.type = 'radio'; x.name = 'wingLan'; x.value = i; x.disabled = !same; l.append(x, ' Join ' + g.name + (same ? '' : ' (Rifthelm ' + g.ver + ': all need the same version)')); list.appendChild(l) });
}
async function wingLanHost() {
	const r = await RG.lan.host({ver: BUILD.version});
	if (!r || r.error || !r.url) { say(!r ? 'This computer did not answer: LAN wings need Rudolf OS 1.6.2' : 'The game service could not start: ' + r.error, '#f2a33a'); return }
	wingConnect(r.url, {want: 'host', how: 'lan', code: r.code, lan: true});
}
/* what the game keeps of a wing, as it begins. N: net.js room() (or airfight.js link()) */
function wingState(N, o, name) {
	return {N, how: o.how, lan: !!o.lan, code: o.code || null, wait: 'Connecting…', names: new globalThis.Map(), myName: name || 'You', called: name || 'A pilot',   /* (called: by the others. A pilot without a name was "You" on everyone's screen) */
		acc: 0, n: 0, full: new Set(), fullAt: 0, ev: [], star: null, days: null, shared: [], sharesSent: '', taken: new globalThis.Map(), offers: [], seen: new Set(), over: new Set(), sent: new globalThis.Map(), mAcc: 0, at: new globalThis.Map(), where: new globalThis.Map(), asked: null, kept: null, spots: new globalThis.Map(), days0: new globalThis.Map(), hopped: new globalThis.Map(), stN: 0, crAt: -9, keep: new globalThis.Map(), since: new globalThis.Map(), keepOf: new globalThis.Map(), whAt: 0, keeperSeen: 0,
		off: new globalThis.Map(), offIn: new globalThis.Map(), asks: new globalThis.Map(), rest: new globalThis.Map(), ask: null, askN: 0, xn: 0, overs: [], half: false};   /* (off … half: 0.9.118, the breaker safety and the contest) */   /* (keep … keeperSeen: 0.6.5) */   /* (at … kept: 0.6.4, roaming) */   /* (shared … mAcc: 0.6.3, the missions shared) */
}
function wingConnect(url, o) {
	if (game.wing && game.wing.N && !game.wing.N.ended) game.wing.N.leave();
	const P = game.P, hc = Cr.hcOf(P);
	const N = Ne.room(Ne.ws(Ne.helloUrl(url, {want: o.want, ver: BUILD.version, code: o.code})), {ver: BUILD.version, want: o.want, code: o.code, size: Wg.WING.seats, chat: true, voice: true, pilot: {name: P.name || 'A pilot', hc, diff: Cr.diffOf(P)},
		admit: p => hc == 'on' && p.hc != 'on' ? {why: 'hardcore'} : null});
	const W = game.wing = wingState(N, o, P.name);
	if (o.want == 'host') W.names.set(0, W.called);
	chatRoom(N, 'wing');   /* (0.9.112) */
	/* (0.6.2) a market's change: the host passes it on to the wing; a guest's own trade goes to the host, to record */
	E.onRecord = (P, key, good, qty, sold, day) => {
		if (P !== game.P || !game.wing || game.wing.N !== N || N.state != 'ready') return;
		if (N.role == 'host') N.send({k: 'mkt', key, e: P.markets && P.markets[key] || null});
		else if (game.wing.days) N.send({k: 'trade', key, good, qty, sold: !!sold, day});
	};
	N.on('room', code => { W.code = code; W.wait = null; say(o.how == 'lan' ? 'Hosting a wing on this network' : 'Hosting a wing: its code is ' + code, '#7fd1a8'); wingBg() })
		.on('paired', () => { W.wait = 'Waiting for the host to welcome you…' })
		.on('ready', () => { W.wait = 'Joining the wing…'; wingBg() })
		.on('joined', (id, p) => { W.names.set(id, String(p.name || 'Wing pilot').slice(0, 40)); say(shownName(W.names.get(id)) + ' joined the wing', '#7fd1a8'); wingTell(id); N.send({k: 'names', names: [...W.names.entries()]}); wingShares(id) })
		.on('left', id => { const nm = W.names.get(id); W.names.delete(id); W.where.delete(id); W.at.delete(id); W.since.delete(id); W.spots.delete(id); for (const M of [W.off, W.offIn, W.asks, W.rest]) M.delete(id); farGone('w' + id); game.npcs = game.npcs.filter(n => n.member !== id); if (nm) { say(shownName(nm) + ' left the wing', '#9fb0cc'); N.send({k: 'names', names: [...W.names.entries()]}) } })
		.on('msg', wingMsg)
		.on('end', wingEnded);
}
/* (0.6.2) your pad at a port of this system ([port, pad]), for the wing; and the pads the others hold, taken in your
   controllers too, so two of the wing are never given the same one */
function myPad() { for (const [id, C] of Object.entries(game.atc || {})) { const x = Atc.status(C, 'me'); if (x && x.pad) return [id, x.pad] } return null }
function wingPad(seat, pad) {
	const who = 'w' + seat;
	/* (the owner's permission list: Part 5, item 3) the host's deck holds no pad for a pilot the list leaves out (one already down keeps theirs) */
	if (pad && pad[0] == CARRIER_ID && wingHost()) { const Cr = window.RiftCarriers, c = Cr && Cr.of(game.P), C0 = game.atc && game.atc[CARRIER_ID]; if (c && !Cr.mayDock(c, {name: game.wing.names.get(seat), wing: true}) && !(C0 && C0.pads.some(x => x.who == who))) pad = null }
	if (pad && pad[0] == CARRIER_ID && game.cs && !(game.atc && game.atc[CARRIER_ID])) carrierAtc();   /* (a pad on the host's carrier's deck: "Wing guests") */
	if (pad && pad[0] == SITE_ID && siteBuilding()) siteAtc();   /* (a pad of the constructor's) */
	if (pad && !(game.atc && game.atc[pad[0]])) { const q = (game.ports || []).find(x => x.id == pad[0]) || ((game.surfacePorts || []).find(x => x.q.id == pad[0]) || {}).q; if (q) atcOf(q) }
	for (const [id, C] of Object.entries(game.atc || {})) { if (pad && id == pad[0]) Atc.claim(C, who, pad[1]); else if (C.pads.some(x => x.who == who)) Atc.release(C, who) }
}
/* (0.6.2, a guest) the host's galaxy for this system, in place of your own while you're in the wing (in memory only:
   leaving rejoins your galaxy as it was saved): its market records here, and its colonies here */
function wingWorld(m, first) {
	const P = game.P;
	if (first) { P.markets = {}; P.colonies = []; P.others = []; P.mined = {}; P.warEvents = [] }
	if (Wg.marketsOk(m.mk, E.recordOk)) for (const [k, e] of Object.entries(m.mk)) { if (e) P.markets[k] = e; else delete P.markets[k] }
	if (Wg.coloniesOk(m.cl, m.star)) P.others = [...(P.others || []).filter(c => !c.star || c.star.id != m.star), ...m.cl.map(c => Object.assign({}, c, {foreign: true}))];
	if (!first && m.star == game.star.id) siteHeard();
}
/* (the host) where the wing is, for one guest (seat) or for all */
/* (the host) your galaxy's records at a star: its market records and colonies there (0.6.4: for any star, a guest
   roaming there asking) */
function worldOf(starId) {
	const P = game.P, here = starId + ':';
	const mk = Object.fromEntries(Object.entries(P.markets || {}).filter(([k]) => k.startsWith(here)).slice(0, 24));
	const cl = [...(P.colonies || []), ...(P.others || [])].filter(c => c.star && c.star.id == starId).slice(0, 8).map(c => { const o = Object.assign({}, c, {host: (P.colonies || []).includes(c)}); delete o.foreign; return o });
	return {mk, cl};
}
function wingTell(seat) {
	const W = game.wing, {mk, cl} = worldOf(game.star.id);
	const m = {k: 'wing', star: game.star.id, at: at(game.star), name: game.star.name, day: game.day, sd: scene.day, o: r0(s.p), names: [...W.names.entries()], mk, cl};   /* (mk, cl: 0.6.2) */
	if (seat == null) W.N.send(m); else W.N.sendTo(seat, m);
	W.told = game.star.id;
	if (seat != null) wingCarrierTell(seat);   /* (one who joined: the host's carrier, where it is) */
}
/* (a guest) into the host's system, next to the host's ship */
function wingPlace(m) {
	const star = T.starAt(m.star, m.at); if (!star) { say('The wing\'s system could not be found', '#f2a33a'); return false }
	enterSystem(star);
	const off = [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1].map(x => x * 900);
	s.p = add(m.o, add(off, [1500, 0, 0])); s.v = [0, 0, 0]; s.w = [0, 0, 0];
	game.cruise = {on: false, v: 0, charge: 0}; game.throttle = 0; game.route = null; game.jump = null;
	if (map) { map.here = game.star; map.sel = null; map.info = null }
	return true;
}
function wingRejoin() { const W = game.wing; if (!wingGuest() || !W.last) return; if (wingPlace(W.last)) { say('Back with the wing at ' + game.star.name, '#7fd1a8'); persist() } }
/* every frame (before the docked return): the network, the others' ships smoothed, and 15 times a second a message */
function wingStep(dt) {
	const W = game.wing, N = W.N; N.tick(); if (!game.wing || N.state != 'ready') return;
	const now = netNow();
	for (const n of game.npcs) if (n.remote && n.ghost && (n.member != null || n.wingNpc)) { Ne.ghostStep(n.ghost, n.s, dt, now); n.pos = n.s.p }
	/* (a guest) the host's NPCs not heard of for a while are gone */
	if (wingGuest()) game.npcs = game.npcs.filter(n => !(n.wingNpc || n.member != null) || game.t - n.seenAt < Wg.WING.gone || game.docked);
	if (wingHost() && W.told != game.star.id) wingTell();
	W.mAcc += dt; if (W.mAcc >= 1) { W.mAcc = 0; wingMissions(); wingCarrierTell(); if (wingHost()) wingSiteTell() }   /* (0.6.3; the host's carrier, when it has changed) */
	/* (0.6.4) the host gone from the system you're in (0.6.5: or its keeper): yours to keep now, its ships your game's */
	if (wingGuest() && wingKeeps() && W.kept != game.star.id && !game.docked && !game.landed && !game.jump && game.t - W.keeperSeen > Wg.WING.gone) { W.kept = game.star.id; populate() }
	/* (0.6.5) another keeps the system you kept (the host come, or one of the wing there first): your own ships give way */
	if (wingGuest() && W.kept == game.star.id && !wingKeeps()) { W.kept = null; farYield(); game.npcs = game.npcs.filter(n => n.remote); game.shots = game.shots.filter(x => x.net); if (game.tgt && !game.tgt.remote) game.tgt = null; say(wingAway() ? 'Another of the wing keeps this system: its ships are theirs' : 'The wing\'s host is here: the system is theirs again', '#7fd1a8') }
	if (wingGuest() && W.asked != game.star.id) { W.asked = game.star.id; N.send({k: 'world?', star: game.star.id}) }   /* (0.6.4: the host's galaxy's records here, wherever you are) */
	W.acc += dt;
	/* (0.9.118) in a contest the host decides, your nose goes to it 30 times a second: with your state, and once between. (Away
	   from the host, with your state only: the host passes those on, and the relay closes a connection of 90 messages a second) */
	if (wingGuest() && !wingAway() && !W.half && W.acc >= 0.5 / Wg.WING.rate - 1e-6) { W.half = true; const x = contestTell(); if (x) N.send({k: 'cs', star: game.star.id, cs: x}) }
	if (W.acc < 1 / Wg.WING.rate - 1e-6) return; W.acc = 0; W.half = false;
	const o = r0(s.p), here = wingSpace(), mine = {model: baseShip.id, name: W.called, cs: game.pcs, cloak: game.cloak && game.cloak.on ? (cloaked() ? 2 : 1) : 0, docked: game.docked, pad: myPad()};
	/* (0.9.83) every 3 s: what a pilot's ship carries and owes, for the wing's target displays. A guest tells of its own;
	   the host tells of one pilot a time in turn (itself, then each member), so the wing's state never carries more
	   than one such record. */
	const tell = game.t - (W.abAt == null ? -9 : W.abAt) >= 3; if (tell) W.abAt = game.t;
	if (tell) mine.about = Mf.about(game.P);
	/* the shots not sent yet: the host's (its own and its NPCs'), a guest's own; and the ones the host passes on */
	const shots = [];
	for (const x of game.shots) {
		if (x.wsent || x.ttl <= 0 || shots.length >= Wg.WING.shots) continue;
		if (x.net && x.relay == null) continue;
		if (!wingKeeper() && x.owner != 'me') continue;
		x.wsent = true; const oc = Wg.centre(x.p, o), p = Ne.packShot(x, oc, null); if (oc != o) p.o = oc; p.tg = x.target == 'me' ? (wingHost() ? 0 : N.id) : typeof x.target == 'string' && /^w\d$/.test(x.target) ? +x.target[1] : -1; if (x.relay != null) p.fr = x.relay; shots.push(p);
	}
	const members = game.npcs.filter(n => n.member != null && !n.cs.dead);
	/* the host's state to the wing; (0.6.5) a keeper guest's to the others there, through the host */
	if (wingHost()) wingSpot(0, {star: game.star.id, p: s.p.slice(), f: Fl.forward(s), sd: scene.day}, game.leapt != null ? {id: game.star.id, at: at(game.star)} : null);   /* (0.9.104) */
	if (wingHost() || (wingKeeper() && (members.length || farMates().length))) {
		let wh = null; if (game.t - W.fullAt > Wg.WING.full) { W.full.clear(); W.fullAt = game.t }
		if (wingHost() && game.t - W.whAt >= 1) { W.whAt = game.t; wh = wingWhereAll() }   /* (wh, 0.6.4: where each of the wing is; 0.6.5: and who keeps each system, every second) */
		const me0 = wingHost() ? 0 : N.id, at0 = [...(here ? [] : [s.p]), ...members.map(n => n.s.p)];
		const np = Wg.nearNpcs(game.npcs, at0).map(n => { const full = !W.full.has(n.id); W.full.add(n.id); return Wg.packNpc(n, Wg.centre(n.s.p, o), full, isHostile(n) || !!(n.foe && n.foe.member != null), n.foe == ME ? 0 : n.foe && n.foe.member != null ? n.foe.member : null, o) });
		const turn = tell ? (W.abI = ((W.abI || 0) + 1) % (members.length + 1)) : -1;   /* (whose record goes with this one: 0 its own) */
		const ps = [...(here ? [] : [Wg.packMember(me0, s, o, turn == 0 ? mine : Object.assign({}, mine, {about: null}))]), ...members.map((n, i) => Wg.packMember(n.member, n.s, Wg.centre(n.s.p, o), {o,   /* (0.9.104: yours only in normal space; one far from you with a centre of its own) */
			model: n.model, name: n.name, cs: n.cs, cloak: n.cloak, docked: n.docked, pad: n.pad, about: turn == i + 1 && n.about ? Mf.aboutRaw(n.about) : null}))];
		const cr = wingCruise(here, members), ct = farTelling();
		const m = Wg.fit({k: 'st', n: ++W.n, star: game.star.id, at: at(game.star), name: game.star.name, day: game.day, sd: scene.day, o, ps, np, sh: shots, ...(game.air ? airTold() : {}), ...(cr ? {cr} : {}), ...(ct ? {ct} : {})}); if (m && wh) m.wh = wh; if (m && wingHost()) { const V = asView(); if (V) m.as = Ob.pack(V, o) }   /* (0.9.28) */ if (m) { const fg = fightsTell(); if (fg) m.fg = fg }
		if (m) { if (wingHost()) N.send(m); else N.send({k: 'fw', to: null, m}) }
	}
	if (wingGuest()) {
		N.send({k: 'in', n: ++W.n, star: game.star.id, sn: game.star.name, sd: scene.day, o, me: Ne.packShip(here ? Object.assign({}, s, {v: [0, 0, 0]}) : s, o), ...(here ? {sp: here} : {}), ...(here == Wz.CRUISE ? {cz: Math.round(game.cruise.v)} : {}), ...farTell(), ...contestIn(), m: mine.model, nm: mine.name, c: Ne.packCond(game.pcs), ck: mine.cloak, d: game.docked ? 1 : 0, pd: mine.pad, sh: shots, ev: W.ev.splice(0, 32), ...(mine.about ? {ab: mine.about} : {})});
	}
}
/* a message from the wing (f: who, for the host; 0, the host, for a guest) */
function wingMsg(m, f) {
	const W = game.wing; if (!W) return;
	if (W.N.role == 'host') return wingFromGuest(m, f);
	if (m.k == 'wing') return wingWhere(m);
	if (m.k == 'names') return wingNames(m.names);   /* (0.9.112: someone came or went) */
	if (!W.days) return;   /* (not in the host's system yet) */
	if (m.k == 'fc') return wingCarrierIn(m);   /* (the host's fleet carrier: "Wing guests") */
	if (m.k == 'fcr') return wingCarrierAns(m);   /* (its answer to a guest aboard: Fuel or Munitions from its hold) */
	if (m.k == 'st' && Wg.stOk(m)) return wingFromHost(m);
	if (m.k == 'kst' && Wg.kstOk(m)) return wingFromKeeper(m);   /* (0.6.5) */
	if (m.k == 'kin' && wingKeeps() && wingAway()) return wingKin(m);   /* (0.6.5) */
	if (m.k == 'hit' && fin(m.dmg) && m.dmg > 0 && m.dmg < 5000 && typeof m.kind == 'string' && C.WEAPONS[m.kind] && !game.pcs.dead && !game.docked) { hitMe({dmg: m.dmg, kind: m.kind, p: s.p, owner: 'net'}); return }   /* (hitMe: at your own difficulty's damage; the loss, your own pilot's rules) */
	if (m.k == 'mkt' && typeof m.key == 'string' && m.key.length <= 80 && E.recordOk(m.e)) { const P = game.P; P.markets = P.markets || {}; if (m.e) P.markets[m.key] = m.e; else delete P.markets[m.key]; return }   /* (0.6.2: the host's market changed) */
	if (m.k == 'hw' && m.star == game.star.id) { const w = Wz.unpackWake(m.h); if (w) farHigh(w); return }   /* (0.9.104: one of the wing jumped away) */
	if (m.k == 'shares' && Array.isArray(m.ms)) return wingSharesIn(m.ms);   /* (0.6.3) */
	if (m.k == 'world' && m.star == game.star.id) return wingWorld(m, false);   /* (0.6.4: the host's records where you are) */
	if (m.k == 'kill' && typeof m.i == 'string') { const n = game.npcs.find(x => x.wingNpc && x.id == m.i); if (n && !n.cs.dead) { n.cs.dead = true; destroyed(n, true) } return }
	if (m.k == 'jump' && typeof m.to == 'string' && Array.isArray(m.at) && m.to != game.star.id) {
		if (m.to.length <= 60 && Wz.dayOk(m.sd, game.day)) W.days0.set(m.to, m.sd);
		const nm = String(m.name || '').slice(0, 60);
		if (wingAway()) { say('The wing\'s host is jumping to ' + nm, '#9fb0cc'); return }   /* (0.6.4: roaming, your own route stays yours) */
		W.follow = {id: m.to, at: m.at, name: nm}; say('The wing\'s host is jumping to ' + W.follow.name + ': press J to follow', '#6cc9e8');
	}
}
/* (a guest) who is in the wing, whole each time, from the host: names were only ever added before 0.9.112, and those who joined later
   were not told of, so somebody who had left stayed on the Wing screen */
function wingNames(L) {
	const W = game.wing; if (!Array.isArray(L)) return;
	W.names = new globalThis.Map(L.slice(0, Wg.WING.seats).filter(x => Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < Wg.WING.seats && typeof x[1] == 'string').map(([seat, nm]) => [seat, nm.slice(0, 40)]));
}
/* (a guest) where the wing is: the first time, into it (onto the host's day); later, where it went */
function wingWhere(m) {
	const W = game.wing;
	if (typeof m.star != 'string' || !Array.isArray(m.at) || !fin(m.day) || !Array.isArray(m.o) || m.o.length != 3 || !m.o.every(fin)) return;
	W.last = m; W.star = m.star; if (Wz.dayOk(m.sd, m.day)) W.days0.set(m.star, m.sd); W.starName = String(m.name || '').slice(0, 60); starMet(m.star);
	wingNames(m.names);
	if (!W.days) {
		W.days = Wg.joinDays(game.P, game.day, m.day, Sv.shiftDays); game.day = m.day; wingWorld(m, true);   /* (0.6.2) */
		if (!wingPlace(m)) return;
		W.wait = null; say('Joined the wing at ' + game.star.name + (W.names.get(0) ? ', with ' + W.names.get(0) : ''), '#7fd1a8'); Snd.cue('arrive'); persist();
	} else { wingWorld(m, false); if (m.star != game.star.id && !game.jump) say('Your wing is at ' + W.starName + ': Rejoin the wing from the Wing screen, or follow its jumps', '#6cc9e8'); }
}
/* (a guest) the host's state */
function wingFromHost(m) {
	const W = game.wing, now = netNow(); W.star = m.star; W.starName = String(m.name || W.starName || ''); starMet(m.star); W.last = Object.assign({}, W.last || {}, {star: m.star, at: m.at, name: m.name, day: m.day, o: m.o});
	if (Wz.dayOk(m.sd, m.day)) W.days0.set(m.star, m.sd);
	if (typeof m.day == 'number' && isFinite(m.day)) game.day = m.day;   /* (2026-12-26: the wing's clock is its host's: a guest runs on from it between the host's reports, and is set to it at each) */
	if (Array.isArray(m.wh)) {   /* (0.6.4: where each is; 0.6.5: who keeps each system) */
		const wh = m.wh.slice(0, Wg.WING.seats).filter(Wg.whOk);
		W.where = new globalThis.Map(wh.map(x => [x[0], x[1].slice(0, 60)]));
		for (const x of wh) if (x[2] && x[2] != m.star && Wz.dayOk(x[4], m.day)) W.days0.set(x[2], x[4]);   /* (0.9.104) */
		for (const x of wh) offHeard(x[0], x[5] === 1);   /* (0.9.118) */
		W.keep = new globalThis.Map(wh.filter(x => x[3] === 1 && x[2] && x[0] != 0).map(x => [x[2], x[0]]));
	}
	if (m.star != game.star.id) return;
	W.keeperSeen = game.t;
	if (W.follow && W.follow.id == game.star.id) W.follow = null;
	wingShips(m);
}
/* (a guest) the ships of the wing's system as its keeper (the host, or 0.6.5 a guest keeping it) sends them */
function wingShips(m) {
	const W = game.wing, now = netNow();
	if (Array.isArray(m.ct)) for (const x of m.ct.slice(0, Wz.BRK.most)) { const u = Wz.unpackContest(x); if (u) contestHeard(u) }   /* (0.9.118; first: how a contest ended comes with the state that has its loser out of cruise) */
	if (Array.isArray(m.fg)) fightsHeard(m.fg);
	{ const V = Ob.unpack(m.as, m.o); game.asNet = V ? {V, at: game.t, star: game.star.id} : null }   /* (0.9.28) */
	for (const x of Array.isArray(m.ps) ? m.ps.slice(0, Wg.WING.seats) : []) {
		const u = Wg.unpackMember(x, Wg.centreIn(x, m.o)); if (!u || u.id == W.N.id) continue;
		farDrop('w' + u.id, u.me.p);   /* (0.9.104: back from cruise, if it was there) */
		const n = wingMember(u.id, u.model, u.name); n.name = u.name; n.cloak = u.cloak; n.docked = u.docked; n.seenAt = game.t; n.pad = u.pad; wingPad(u.id, u.pad); if (u.about) n.about = u.about;
		Ne.ghostSet(n.ghost, u.me, now); n.cs.shield = Math.min(n.cs.shieldMax, u.cond.sh); n.cs.hull = Math.min(n.cs.hullMax, u.cond.hu); n.cs.dead = !!u.cond.dead;
	}
	for (const x of Array.isArray(m.np) ? m.np.slice(0, Wg.WING.npcs * 2) : []) {
		const u = Wg.unpackNpc(x, Wg.centreIn(x, m.o)); if (!u) continue;
		let n = game.npcs.find(k => k.wingNpc && k.id == u.id);
		if (!n && u.full) n = wingNpc(u);
		if (!n) continue;
		if (game.asNet && n.ship.size == 'Capital' && game.asNet.V.p.includes(n.faction) && n.cs.shieldMax != Ob.ORB.shield) Ob.ready(n.cs, 1);   /* (0.9.28: an assault's, with the host's shields) */
		n.seenAt = game.t; n.wingHostile = u.hostile; n.wingOn = u.on; Ne.ghostSet(n.ghost, u.me, now);
		if (!n.cs.dead) { n.cs.shield = Math.min(n.cs.shieldMax, u.cond.sh); n.cs.hull = Math.min(n.cs.hullMax, u.cond.hu); if (u.cond.dead) { n.cs.dead = true; game.booms.push({pos: n.s.p.slice(), t: game.t, r: n.s.radius * 4, col: [1, 0.72, 0.4], life: 1.8}); if (game.tgt == n) game.tgt = null } }
	}
	for (const o of Array.isArray(m.sh) ? m.sh.slice(0, 64) : []) {
		if (o.fr === W.N.id) continue;   /* (yours, passed on) */
		const x = Ne.unpackShot(o, Wg.centreIn(o, m.o), 'net', null); if (!x) continue;
		x.target = o.tg === W.N.id ? 'me' : Number.isInteger(o.tg) && o.tg >= 0 ? 'w' + o.tg : null; x.wsent = true;
		Array.prototype.push.call(game.shots, x);
	}
	if (m.cr) farIn(Wz.unpack(m.cr));   /* (0.9.104) */
}
/* (the host) a guest's state, shots and claims */
function wingFromGuest(m, f) {
	const W = game.wing;
	/* (0.6.2) a guest's trade at a port of this system: recorded in your market there (and passed on to the wing) */
	if (m.k == 'world?') { if (typeof m.star == 'string' && m.star.length <= 60 && Number.isInteger(f)) { if (W.at.get(f) !== m.star) W.since.set(f, game.t); /* (0.9.119: there since now; with the time of the system before, it was taken for the first there, and the keeper's ships vanished) */ W.at.set(f, m.star); W.N.sendTo(f, Object.assign({k: 'world', star: m.star}, worldOf(m.star))) } return }   /* (0.6.4: a guest's system, wherever it is) */
	if (m.k == 'fcq') return wingCarrierServe(m, f);   /* (a guest aboard your carrier asks for Fuel or Munitions from its hold) */
	if (m.k == 'trade') { if (typeof m.key == 'string' && (m.key.startsWith(game.star.id + ':') || (W.at.has(f) && m.key.startsWith(W.at.get(f) + ':'))) && m.key.length <= 80 && typeof m.good == 'string' && m.good.length <= 40 && fin(m.qty) && m.qty > 0 && m.qty <= 1e5) E.record(game.P, {key: m.key}, m.good, Math.floor(m.qty), !!m.sold, game.day); return }
	/* (0.6.3) work a guest did on a mission you share: into yours (and so on to the wing) */
	if (m.k == 'mp') { const x = W.shared.find(k => k.id == m.id && !k.done); if (x && Wg.progOk(m.p)) Wg.mergeProg(x, m.p, game.star.id != x.star.id); return }   /* (0.6.4: its kills too where you aren't: a roaming guest's game keeps that system) */
	/* (0.6.5) a keeper's message for the others in its system: passed on to them */
	if (m.k == 'fw') {
		const star = W.at.get(f); if (!Wg.fwOk(m) || !star || W.keepOf.get(star) !== f || Ne.bytes(JSON.stringify(m.m)) > Wg.WING.max + 400) return;   /* (0.9.83: in bytes) */
		const out = Object.assign({}, m.m, {k: m.m.k == 'st' ? 'kst' : m.m.k, kp: f});
		for (const [seat, at0] of W.at) if (seat != f && at0 == star && (m.to == null || m.to == seat)) W.N.sendTo(seat, out);
		return;
	}
	if (m.k == 'cs') { if (m.star == game.star.id) farSteer(f, Wz.steerIn(m.cs)); return }   /* (0.9.118) */
	if (m.k != 'in' || !Wg.inOk(m) || !Number.isInteger(f)) return;
	offHeard(f, Wz.offIn(m));   /* (0.9.118) */
	if ((W.spots.get(f) || {}).star != m.star) W.since.set(f, game.t);   /* (0.6.5: since when they're there; 0.9.104: by their own state, as 'world?' comes first and had already set W.at) */
	{ const me = Ne.unpackShip(m.me, m.o); if (me) wingSpot(f, {star: m.star, p: me.p, f: Fl.forward(me), sd: Wz.dayOk(m.sd, game.day) ? m.sd : null}, Wz.starIn(m)) }   /* (0.9.104) */
	W.at.set(f, m.star); starMet(m.star); if (typeof m.sn == 'string') W.where.set(f, m.sn.replace(/[<>]/g, '').slice(0, 60));   /* (0.6.4) */
	if (m.star != game.star.id) {   /* (not here: away from the wing) */
		farGone('w' + f); game.npcs = game.npcs.filter(n => n.member !== f); wingPad(f, null);
		const k = W.keepOf.get(m.star); if (k != null && k !== f) W.N.sendTo(k, Object.assign({}, m, {k: 'kin', fs: f}));   /* (0.6.5: to the one keeping their system) */
		return;
	}
	wingMemberIn(m, f);
}
/* one of the wing in the system you keep (the host's, or 0.6.5 a guest's): their ship, shots and claims */
function wingMemberIn(m, f) {
	const W = game.wing;
	if (m.star != game.star.id || Wz.spaceOf(m) == Wz.TUNNEL) { farGone('w' + f); game.npcs = game.npcs.filter(n => n.member !== f); wingPad(f, null); return }
	const me = Ne.unpackShip(m.me, m.o); if (!me || !Ne.condOk(m.c)) return;
	if (Wz.spaceOf(m) == Wz.CRUISE) { const z = Wz.cruiseIn(m, me); if (z) farPilot(f, Object.assign(z, {model: typeof m.m == 'string' ? m.m.slice(0, 40) : '', name: W.names.get(f) || 'Wing pilot', cond: m.c, cloak: [0, 1, 2].includes(m.ck) ? m.ck : 0})); W.offIn.set(f, Wz.offIn(m)); farSteer(f, Wz.steerIn(m.cs)); farAsks(f, Wz.askIn(m.cb)); return }   /* (0.9.104: in cruise, out of this space and into that) */
	farDrop('w' + f, me.p);
	const n = wingMember(f, String(m.m || ''), W.names.get(f) || 'Wing pilot');
	n.seenAt = game.t; n.cloak = [0, 1, 2].includes(m.ck) ? m.ck : 0; n.docked = m.d === 1; n.pad = Wg.padOk(m.pd) ? m.pd : null; wingPad(f, n.pad);
	if (m.wk !== undefined) farAsked(m.wk, me.p);   /* (0.9.118: once they are here, for the ship that is after them) */
	if (m.ab !== undefined) { const a = Mf.aboutOk(m.ab); if (a) n.about = a }   /* (0.9.83: checked; a pilot's own ship only) */
	Ne.ghostSet(n.ghost, me, netNow()); n.cs.shield = Math.min(n.cs.shieldMax, m.c.sh); n.cs.hull = Math.min(n.cs.hullMax, m.c.hu); n.cs.dead = !!m.c.dead;
	if (game.air) airSays(n, m.ev);
	for (const o of Array.isArray(m.sh) && !(game.air && n.cs.dead) ? m.sh.slice(0, 32) : []) { const x = Ne.unpackShot(o, m.o, n.id, null); if (!x) continue; x.relay = f; x.target = game.air && Number.isInteger(o.tg) ? o.tg === 0 ? 'me' : o.tg > 0 && o.tg < Wg.WING.seats && o.tg !== f ? 'w' + o.tg : null : null; Array.prototype.push.call(game.shots, x) }
	for (const e of Array.isArray(m.ev) && !(game.air && n.cs.dead) ? m.ev.slice(0, 32) : []) {
		if (!Wg.claimOk(e)) continue;
		if (game.air && !airClaim(n, me, e)) continue;   /* (looked at; one on a pilot is dealt with there) */
		const t = game.npcs.find(k => k.id == e.i && !k.remote); if (!t || t.cs.dead) continue;
		{ const d = C.damage(t.cs, e.dmg, e.kind, game.t); if (game.air) airHurt(t, d.hull) } t.cs.lastHit = game.t;
		if (game.air) { if (t.foe == null || t.foe == ME && Math.random() < 0.3) t.foe = n } else if (!isHostile(t) && !t.provoked && t.role != 'wing') { t.provoked = true; t.foe = n; t.next = game.t + 2 } else if (t.foe == ME && Math.random() < 0.3) t.foe = n;
		if (t.cs.dead) { t.byWing = true; destroyed(t, false); wingSendTo(f, {k: 'kill', i: t.id}); const mine = wingHost() ? W.shared : [...W.taken.values()]; En.credit(game.P, t, game.star.id, x => mine.includes(x)) }   /* (0.6.3: it counts for the missions you share; 0.6.5: a keeper guest, the shared ones it took) */
	}
}
/* ---------- (0.9.104) cruise across the wing (wingcruise.js; docs/plan-rifthelm-cruise.md, Part 7) ----------
   Ships in cruise that another game flies, in K.far: the wing's pilots, and for a guest the keeper's ships. Each is a point
   as the computer's are (cruisers.js), its ship in c.n, so all of cruise's sight, marks, targeting and orrery is theirs too.
   One is in cruise or in normal space (game.npcs), never both. */
/* which space you are in, for the wing: 0 normal, 1 cruise, 2 the tunnel of a jump */
const wingSpace = () => game.jump && game.jump.tunnel != null ? Wz.TUNNEL : game.cruise.on && !game.docked ? Wz.CRUISE : Wz.NORMAL;
/* the day a system's worlds stand at (its scene's): that of whoever of the wing is there, or on the way there; else your own */
function wingSceneDay(id, day) {
	const own = day == null ? game.day : day; if (!wingOn()) return own;
	const W = game.wing, d = wingHost() ? [...W.spots].filter(([seat, x]) => seat != 0 && x.star == id && x.sd != null).map(([, x]) => x.sd)[0] : W.days0.get(id);
	return d != null && Wz.dayOk(d, own) ? d : own;
}
const farMates = () => game.cru && game.cru.scene === scene ? [...game.cru.far.values()].filter(c => c.member != null) : [];
/* is one of the wing in normal space this near? */
const mateNear = (p, r) => wingOn() && game.npcs.some(n => n.member != null && !n.cs.dead && !n.docked && len(sub(n.s.p, p)) < r);
/* a ship into cruise, or its next place there. n: the ship */
function farShip(K, id, n, u, seat) {
	let c = K.far.get(id);
	if (!c) {
		c = {id, far: true, member: seat, role: seat != null ? 'wing' : n.role, f: u.f.slice(), v: u.v, p: u.p.slice(), to: {}, hunter: false, breaker: null, low: 0};
		if (game.tgt == n && !game.cruise.on) { game.tgt = null; say(tr('{ship} went into cruise', {ship: cruName(n)}), '#9fb0cc') }
		game.npcs = game.npcs.filter(x => x != n); K.far.set(id, c); cruTake(c, n);
	}
	Wz.farSet(c, u, netNow()); c.heard = game.t; c.n.seenAt = game.t; return c;
}
function farPilot(seat, u) {
	const K = cruOf(), id = 'w' + seat, had = K.far.get(id), n = had ? had.n : wingMember(seat, u.model, u.name);
	n.name = u.name; n.cloak = u.cloak; n.docked = false; n.pad = null; wingPad(seat, null);
	n.cs.shield = Math.min(n.cs.shieldMax, u.cond.sh); n.cs.hull = Math.min(n.cs.hullMax, u.cond.hu); n.cs.dead = !!u.cond.dead;
	if (n.cs.dead) { farGone(id); return null }
	return farShip(K, id, n, u, seat);
}
/* gone from cruise with nothing left behind: out of the system, or not heard of */
function farGone(id) { const K = game.cru, c = K && K.far.get(id); if (!c) return null; if (c.X) farOver(K, c.X, 'gone', c); K.far.delete(id); if (c.n) { c.n.cz = null; c.n.show = null } return c }
/* out of cruise at p: if you had it targeted, its low wake is yours. Its ship, for normal space */
function farDrop(id, p) {
	const c = farGone(id); if (!c || !c.n) return null; const n = c.n, K = game.cru; n.ghost = Ne.ghost(); n.s.p = p.slice(); n.pos = n.s.p; n.s.v = [0, 0, 0];
	if (game.cruise.on && game.tgt == n) {
		say(tr('{ship} dropped out of cruise', {ship: cruName(n)}), '#9fb0cc'); wakeLeft(c, p); game.tgt = K.tg = null;
	}
	if (c.member != null) { game.npcs.push(n); if (game.wkAsk && game.wkAsk.id == id && game.t < game.wkAsk.until) { if (!game.cruise.on && !game.tgt) game.tgt = n; game.wkAsk = null } } else { K.out.set(id, n); if (K.out.size > 24) K.out.delete(K.out.keys().next().value) }
	return n;
}
/* (a guest) one of the keeper's ships heard of in normal space: was it in cruise a moment ago? The same ship then, as you know it */
function farOutOf(id, me) {
	const K = game.cru; if (!K || K.scene !== scene) return null; if (K.far.has(id)) farDrop(id, me.p); const n = K.out.get(id); if (!n) return null;
	K.out.delete(id); n.ghost = Ne.ghost(); n.s.p = me.p.slice(); n.pos = n.s.p; n.s.v = me.v.slice(); n.s.q = me.q.slice(); game.npcs.push(n);
	if (game.wkAsk && game.wkAsk.id == id) { if (!game.cruise.on && !game.tgt) game.tgt = n; game.wkAsk = null }
	return n;
}
/* every step: they fly on; those not heard of are gone; what another's game flew is let go once the system is yours */
function farAll(K, dt, keeps) {
	const now = netNow();
	for (const c of [...K.far.values()]) {
		if (!wingOn() || game.t - c.heard > Wg.WING.gone || keeps && c.member == null) { farGone(c.id); continue }
		if (!c.X) Wz.farStep(c, dt, now);   /* (0.9.118: in a contest, the contest has them) */
	}
	contestsAll(K);
	if (K.left.length) K.left = K.left.filter(L => game.t - L.t < Kz.WAKE.life);
}
/* (a guest) the system another's to keep: your own ships in cruise give way, a contest with one of them with it */
function farYield() { const K = game.cru; if (!K) return; K.C.list = []; K.C.contests = []; K.C.drops = []; K.C.first = true; K.left = []; for (const c of [K.me, ...K.far.values()]) if (c && c.X) Kz.release(c.X); if (game.tgt && game.tgt.cz && !game.tgt.cz.far) game.tgt = K.tg = null }
/* (the keeper) one of your ships out of cruise: told to the wing, and kept for one of them who comes for it */
function farLeft(K, c, p, D) { if (wingOn() && c.n) K.left.push({id: c.n.id, p: p.slice(), t: game.t, c, D}) }
function farDrops(K, D) { if (D) for (const k of D.ships) if (!Kz.pilot(k.c)) farLeft(K, k.c, k.p, D) }
/* (the keeper) one of the wing, at p, has come to a low wake: its ship is there, if it did drop there */
function farAsked(id, p) {
	const K = game.cru, L = K && K.scene === scene && wingKeeps() ? Wz.askOk(K.left, id, p, game.t) : null; if (!L || !L.c.n) return;
	if (L.D) { if (!L.D.landed) cruDropped(L.D) } else cruArrive(L.c);
}
/* you, at a low wake of a ship another's game flew: a pilot is there or has gone on; the keeper is asked for the computer's */
function farLand(w) {
	const n = game.npcs.find(x => x == w.n || x.id == w.n.id); if (n) return n.cs.dead || n.docked ? null : n;
	if (w.c.member != null) return null;
	if (wingKeeps()) { if (w.n.cz) return null; farOwn(w.n); w.c.far = false; return cruArrive(w.c) }   /* (the system yours to keep since) */
	game.wkAsk = {id: w.n.id, until: game.t + 10}; return null;
}
function farTell() { const a = game.wkAsk; if (a && game.t > a.until) game.wkAsk = null; return Object.assign(game.wkAsk && !game.cruise.on ? {wk: a.id} : {}, game.leapt != null && game.t - game.leapt < 3 ? {sa: at(game.star)} : {}) }
/* a ship another's game flew, now yours */
function farOwn(n) { if (!n.wingNpc) return; n.remote = n.wingNpc = false; n.wingHostile = false; n.wingOn = null; n.ghost = null; n.next = 0 }
/* ---------- (0.9.118) the cruisebreaker across the wing (wingcruise.js; Part 7, item 37) ----------
   The game that keeps the system decides: it starts a contest one of the wing asks for (farAsks), runs it (cruisers.js step,
   or cruContest when you are in it), turns their ships as their own games say (farSteer), and tells how it stands
   (farTelling). A pilot in one that another's game decides flies a copy (X.net: contestHeard, farContest), and is dropped by
   their own game when told the end (farEnds). */
const conId = c => c.me ? 'w' + game.wing.N.id : c.member != null ? 'w' + c.member : c.n.id;
/* another of the wing, or a keeper's ship, flown by its own game: its nose goes round to where that last said */
function farHand(c) { c.aim = c.f.slice(); c.lets = c.yields = false; const t = Wz.turnOf(c.n.s.spec && c.n.s.spec.rates); c.steer = dt => { c.f = Wz.steerTo(c.f, c.aim, t, dt) } }
/* whether one of the wing has the breaker safety off: from the pilot (the host) or the host (a guest). A change is told */
function offHeard(seat, off) {
	const W = game.wing, N = W.N; if (seat === (N.role == 'host' ? 0 : N.id) || off == !!W.off.get(seat)) return;
	W.off.set(seat, off); say(tr(off ? '{name} turned the breaker safety off' : '{name} turned the breaker safety on', {name: shownName(W.names.get(seat) || 'Wing pilot')}), off ? '#f2a33a' : '#9fb0cc');
}
/* (a guest) you ask for one on Tg */
function farAsk(Tg) { const W = game.wing; W.ask = {n: ++W.askN, on: Tg.cz.id, breaker: ship.breaker, until: game.t + Wz.BRK.ask} }
/* what your state says of it: your safety, your asking, your part in one */
function contestIn() { const W = game.wing, x = contestTell(); return Object.assign(game.settings.wing.safety ? {} : {so: 1}, W.ask && game.t < W.ask.until ? {cb: Wz.packAsk(W.ask)} : {}, x ? {cs: x} : {}) }
function contestTell() { const X = cruX(); return X && X.net ? Wz.packSteer({id: X.id, f: Fl.forward(s), yields: X.yields && Kz.canYield(X), lets: X.lets}) : null }
/* (the keeper) one of the wing asks */
function farAsks(seat, a) {
	const W = game.wing, K = game.cru, c = a && K && K.far.get('w' + seat); if (!c || !wingKeeps() || a.n <= (W.asks.get(seat) || 0)) return;
	const me = game.cruise.on ? cruMe(K) : null, o = a.on == 'w' + W.N.id ? me : K.far.get(a.on) || K.C.list.find(x => x.n && x.n.id == a.on); if (!o || o == c) return;
	const pilots = Kz.pilot(o), was = c.breaker; c.breaker = a.breaker;
	const no = Wz.mayHold(c, o, K.world, {pilots, offA: !!W.offIn.get(seat), offD: o.me ? !game.settings.wing.safety : !!W.offIn.get(o.member), slots: O.layout(c.n.ship).internal, rest: (W.rest.get(seat) || 0) - game.t});
	if (no) { c.breaker = was; return }   /* (they ask again until it does, for a second and a half) */
	W.asks.set(seat, a.n); if (!pilots) o.n.provoked = true;
	contestWith(K, c, o);
}
function contestWith(K, att, def) {
	for (const c of [att, def]) if (c.member != null) farHand(c);
	const X = Kz.begin(K.C, att, def, {skill: Cr.skill(game.P)}); if (X.mine) contestBegun(X); else if (att.see == 'seen' || def.see == 'seen') say(tr('A cruisebreaker at work: {a} on {b}', {a: cruName(att.n), b: cruName(def.n)}), '#f2a33a');
	return X;
}
/* (the keeper) what one of the wing does in it */
function farSteer(seat, u) { const c = u && game.cru && game.cru.far.get('w' + seat), X = c && c.X; if (!X || X.net || X.id !== u.id) return; c.aim = u.f; if (X.att == c) c.lets = c.lets || u.lets; else c.yields = u.yields }
/* (the keeper) an ending, for the wing to be told; and a loser's module rests */
function farTold(K, X, how, D) {
	if (!wingOn() || X.net) return; const W = game.wing; if (how == 'escape' && X.att.member != null) W.rest.set(X.att.member, game.t + Kz.BREAK.rest);
	if (X.id != null) W.overs.push({m: Wz.packEnd(X, conId, how, D, thrownFor()), until: game.t + Wz.BRK.tell});
}
/* one over with no ending: c (one of the two) has gone, or you are out of cruise */
function farOver(K, X, how, c) {
	if (X.over) return; const att = c ? c == X.att : X.mine == 'att'; Kz.release(X);
	if (!X.net) { farTold(K, X, how, null); if (wingOn() && c && att && c.member != null) game.wing.rest.set(c.member, game.t + Kz.BREAK.rest) } else if (game.wing && game.wing.N) game.wing.done = X.id;
	if (X.mine && game.cruise.on) say(tr('The cruisebreaker lost its hold'), '#9fb0cc');
}
/* (the keeper) what your state carries of them: those going on, a pilot's first, and those just over */
function farTelling() {
	const W = game.wing, K = game.cru; W.overs = W.overs.filter(x => game.t < x.until); if (!K || K.scene !== scene) return null;
	const L = (K.C.contests || []).filter(X => !X.over && (X.att.me || X.att.n) && (X.def.me || X.def.n)); for (const X of L) if (X.id == null) X.id = W.N.id + ':' + ++W.xn;
	const pil = X => Kz.pilot(X.att) || Kz.pilot(X.def) ? 0 : 1, all = [...W.overs.map(x => x.m), ...L.sort((a, b) => pil(a) - pil(b)).map(X => Wz.packContest(X, conId))];
	return all.length ? all.slice(0, Wz.BRK.most) : null;
}
/* (a guest) told of one: yours, or another's, seen from outside */
function contestHeard(u) {
	const W = game.wing, K = cruOf(), me = 'w' + W.N.id, X = K.me && K.me.X;
	if (u.att != me && u.def != me) { const L = K.xs || (K.xs = new globalThis.Map()), had = L.get(u.id); if (u.how) { L.delete(u.id); return } const a = K.far.get(u.att), d = K.far.get(u.def); if (!a || !d) return;
		if (!had && (a.see == 'seen' || d.see == 'seen')) say(tr('A cruisebreaker at work: {a} on {b}', {a: cruName(a.n), b: cruName(d.n)}), '#f2a33a'); L.set(u.id, {att: a, def: d, held: Kz.angle(u.fa, u.b) * 180 / Math.PI <= Kz.CONTEST.cone, at: game.t}); return }
	if (X && X.net && X.id == u.id) { if (u.how) { farEnds(K, X, u); return } X.net = u; X.netAt = netNow(); (X.mine == 'att' ? X.def : X.att).aim = X.mine == 'att' ? u.fd : u.fa; return }
	if (X || u.how || W.done == u.id || !game.cruise.on) return;
	const part = Wz.mine(u, me, W.ask, !game.settings.wing.safety), o = K.far.get(u.att == me ? u.def : u.att); if (!part || !o || !o.n) return;
	const m = cruMe(K), att = part == 'att' ? m : o, def = part == 'att' ? o : m, Y = Kz.contest(att, def, u.id); W.ask = null;
	Object.assign(Y, {id: u.id, att, def, mine: part, net: u, netAt: netNow(), m: u.m, b: u.b, d0: u.d0, v: u.v, gives: null}); m.X = o.X = Y; farHand(o); o.aim = part == 'att' ? u.fd : u.fa;
	if (part == 'att') breakerCharge(o.n); contestBegun(Y);
}
const farSeen = K => K.xs ? [...K.xs.values()].filter(x => game.t - x.at < 1 && x.att.n && x.def.n) : [];
/* every step: an asking with no answer, and one no longer heard of */
function contestsAll(K) {
	const W = game.wing; if (!wingOn()) return; const X = K.me && K.me.X;
	if (W.ask && game.t > W.ask.until + 0.7) { W.ask = null; if (game.cruise.on) { say(tr('The cruisebreaker did not take hold'), '#f2a33a'); Snd.cue('refused') } }
	if (X && X.net && netNow() - X.netAt > Wz.BRK.lost) farOver(K, X, 'gone');
}
/* one step of your copy of it (cruContest has flown the ships): what you do goes to the keeper, and how it stands comes back */
function farContest(X, dt) {
	const att = X.mine == 'att', was = X.held; X.t += dt; Kz.sway(X, X.att.f, X.def.f, dt); X.m = Math.max(-1, Math.min(1, X.m + (X.held ? X.k : -1) * dt / Kz.CONTEST.win));
	Wz.follow(X, X.net, netNow() - X.netAt, dt); s.p = game.cru.me.p;
	X.hold = RG.down('cruise') ? (X.hold || 0) + dt : 0;
	if (att) { if ((X.tap || RG.pressed('cruise')) && !X.lets) { X.lets = true; say(tr('You let go of it'), '#9fb0cc') } }
	else if (X.tap || X.hold >= 0.5) { if (Kz.canYield(X)) X.yields = true; else if (!X.late) { X.late = true; say(tr('Too late to yield'), '#e5484d'); Snd.cue('refused') } X.tap = false }
	contestCues(X, was, att); return null;
}
/* and its end, as the keeper has it */
function farEnds(K, X, u) {
	const W = game.wing, E = Kz.ENDINGS[u.how], o = X.mine == 'att' ? X.def : X.att; W.done = u.id; if (!E) { farOver(K, X, 'gone'); return }
	Kz.release(X); X.over = u.how; contestSaid(X, u.how); if (!E[X.mine]) return;   /* (slipped: you go on, and its wake is yours as any other's you had targeted) */
	const pair = E.def, gap = pair ? len(sub(u.pd, u.pa)) : 0; cruOut({p: Wz.placeIn(X.mine == 'att' ? u.pa : u.pd, s.p, u), side: X.mine, thrown: E.thrown}, u.secs);
	if (pair) farWith(o, gap, X.mine);
}
/* the one who came out of cruise with you, flown by another's game: your target again as soon as they are there */
function farWith(o, gap, side) { game.wkAsk = {id: o.id, until: game.t + 10}; say(tr(side == 'att' ? '{ship} dropped out of cruise with you, {d} ahead' : '{ship} dropped out of cruise with you, {d} behind', {ship: cruName(o.n), d: H.fmtDist(gap)}), '#6cc9e8') }
/* what your state carries of cruise, every third time: null else, or when nobody of the wing is in the system */
function wingCruise(here, members) {
	const W = game.wing; if (++W.stN % Wz.LIM.every || !(members.length || farMates().length)) return null;
	const K = cruOf(), full = game.t - W.crAt > Wz.LIM.full; if (full) W.crAt = game.t; if (full || !W.crFull) W.crFull = new Set();
	const more = id => { const f = !W.crFull.has(id); W.crFull.add(id); return f };
	const pilot = (id, seat, n, c) => ({id, p: c.p, f: c.f, v: c.v, seat, model: n.model, name: n.name, cond: n.cs, cloak: n.cloak});
	return Wz.pack({
		ships: [...(here == Wz.CRUISE ? [pilot('w' + W.N.id, W.N.id, {model: baseShip.id, name: W.called, cs: game.pcs, cloak: game.cloak && game.cloak.on ? (cloaked() ? 2 : 1) : 0}, {p: s.p, f: Fl.forward(s), v: game.cruise.v})] : []),
			...farMates().map(c => pilot(c.id, c.member, c.n, c)),
			...K.C.list.filter(c => c.n).map(c => ({id: c.n.id, p: c.p, f: c.f, v: c.v, full: more(c.n.id) ? {ship: c.n.ship.id, role: c.n.role, faction: c.n.faction, name: c.n.name, wanted: c.n.wanted} : null}))],
		drops: K.left.filter(L => game.t - L.t < Wz.LIM.tell),
		wakes: game.wakes.filter(w => w.kind == 'highwake' && w.wid && more(w.wid)).map(w => ({wid: w.wid, ship: w.n ? w.n.id : w.by, p: w.p, f: w.f, role: w.role, left: Kz.wakeLeft(w, game.t), star: {id: w.star.id, at: at(w.star), name: w.star.name}})).filter(w => w.ship)
	});
}
/* (a guest) and what it brings */
function farIn(cr) {
	if (!cr) return; const K = cruOf(), me = game.wing.N.id;
	for (const u of cr.ships) {
		if (u.seat != null) { if (u.seat != me) farPilot(u.seat, u); continue }
		const c = K.far.get(u.id); let n = c ? c.n : game.npcs.find(x => x.wingNpc && x.id == u.id);
		if (!n && u.full) n = wingNpc({id: u.id, full: u.full, me: {p: u.p, q: Sc.lookRotation(u.f, Math.abs(u.f[2]) < 0.95 ? [0, 0, 1] : [1, 0, 0]), v: [0, 0, 0]}}, true);
		if (n) farShip(K, u.id, n, u, null);
	}
	for (const d of cr.drops) if (K.far.has(d.id)) farDrop(d.id, d.p);
	for (const w of cr.wakes) farHigh(w);
}
/* a high wake told of by another's game: once, and only of a star that is there */
function farHigh(u) {
	if (game.wakes.some(w => w.wid == u.wid) || u.ship == 'w' + game.wing.N.id) return null;
	const star = T.starAt(u.star.id, u.star.at); if (!star || star.id != u.star.id || star.id == game.star.id) return null;
	const K = cruOf(), seat = /^w(\d)$/.exec(u.ship), c = K.far.get(u.ship), n = c ? c.n : game.npcs.find(x => x.id == u.ship) || K.out.get(u.ship) || null, was = !!n && game.tgt == n, now = u.left > Kz.WAKE.life - 5;   /* (now: it jumped just now; else you came after, and it is only there to be read) */
	const ship = n ? cruName(n) : seat ? game.wing.names.get(+seat[1]) || 'Wing pilot' : tr('Unidentified ship');
	if (now && (n || seat)) { farGone(u.ship); game.npcs = game.npcs.filter(x => x != n); if (was) game.tgt = K.tg = null; if (was || seat || len(sub(u.p, s.p)) < Kz.HIGH.near) say(tr('{ship} jumped out to hyperspace', {ship}), '#9fb0cc') }
	if (n && n.member == null) farOwn(n);
	const w = highMade({n, role: u.role, ship, star: Object.assign(star, {d: T.dist(at(game.star), at(star))}), p: u.p, f: u.f, wid: u.wid}, now && (was || !!seat), u.left); w.by = u.ship; return w;
}
/* (the host) where one of the wing is now (seat 0: you). Gone to another system by a jump (star: where to), they leave a high
   wake for those of the wing still in the one they left, if any are (the plan's item 23) */
function wingSpot(seat, x, star) {
	const W = game.wing, mv = Wz.moved(W.spots, seat, x), now = netNow(); if (!mv || !star || !Wz.mayHop(seat, mv, W.hopped, now)) return;
	const to = T.starAt(star.id, star.at); if (!to || to.id != x.star) { W.hopped.set(seat, now); return }
	const w = Wz.pilotWake(seat, mv, {id: to.id, at: at(to), name: to.name}, W.hopped, now); if (!w) return;
	for (const k of mv.left) if (k != 0) W.N.sendTo(k, {k: 'hw', star: mv.star, h: Wz.packWake(w)}); else if (game.star.id == mv.star) farHigh(w);
}
/* ---------- (0.6.3) missions the host shares (wing.js) ---------- */
/* (the host) one of your missions to the wing */
function wingShare(i) {
	const W = game.wing, m = (game.P.missions || []).filter(x => !x.done)[i];
	if (!wingHost() || !m || W.shared.includes(m)) return;
	W.shared.push(m); say('Shared with the wing: ' + m.text, '#7fd1a8'); wingMissions();
}
/* (the host) the missions you share and the work done on them, to one seat or (when it changed) to all; a finished or
   failed one goes out once more, as over */
function wingShares(seat) {
	const W = game.wing; if (!wingHost()) return;
	if (seat != null) { W.N.sendTo(seat, {k: 'shares', ms: W.shared.filter(m => !m.done).map(Wg.packMission)}); return }
	const ms = W.shared.map(Wg.packMission), t = JSON.stringify(ms);
	if (t != W.sharesSent) { W.N.send({k: 'shares', ms}); W.sharesSent = t }
	W.shared = W.shared.filter(m => !m.done);
}
/* once a second: the host's shares out; a guest's work on the ones taken, to the host */
function wingMissions() {
	const W = game.wing;
	if (wingHost()) return wingShares();
	if (!wingGuest()) return;
	for (const [id, m] of [...W.taken]) {
		const p = Wg.progOf(m), t = JSON.stringify(p);
		if (W.sent.get(id) != t) { W.N.send({k: 'mp', id, p}); W.sent.set(id, t) }
		if (m.done) { W.taken.delete(id); W.over.add(id) }   /* (paid or failed: its last work sent, and not to be taken again) */
	}
}
/* (a guest) the host's shares: offered to you; the work done, into the copies you took */
function wingSharesIn(ms) {
	const W = game.wing, P = game.P, host = W.names.get(0) || 'The host'; W.offers = [];
	for (const x of ms.slice(0, 6)) {
		const u = Wg.unpackMission(x); if (!u) continue;
		if (W.taken.has(u.m.id)) { const c = W.taken.get(u.m.id); if (!c.done) Wg.mergeProg(c, u.p, true) }
		if (u.done) continue;
		W.offers.push(u);
		if (!W.seen.has(u.m.id)) { W.seen.add(u.m.id); if (!W.taken.has(u.m.id)) say(host + ' shares a mission: ' + u.m.text + ' · take it on the Wing screen', '#6cc9e8') }
	}
}
/* (a guest) taking one: a copy of your own, the work done so far with it */
function wingTake(i) {
	const W = game.wing, u = W.offers[i]; if (!wingGuest() || !u || W.over.has(u.m.id)) return;
	const r = Wg.takeShared(game.P, u, En.ENC.maxMissions);
	if (!r.ok) { say(r.why, '#f2a33a'); return }
	W.taken.set(u.m.id, r.mission); W.sent.delete(u.m.id); say((r.again ? 'With the wing again on: ' : 'Mission taken with the wing: ') + u.m.text, '#7fd1a8'); settle(); persist();
}
/* (0.6.5, the host) where each of the wing is and who keeps each system away from you: [seat, name, system, keeps] */
function wingWhereAll() {
	const W = game.wing;
	for (const seat of [...W.at.keys()]) if (!W.names.has(seat)) { W.at.delete(seat); W.since.delete(seat) }
	W.keepOf = Wg.keepers(W.at, W.since, game.star.id);
	const keeps = new Set(W.keepOf.values());
	return [[0, game.star.name, game.star.id, 1, scene.day, game.settings.wing.safety ? 0 : 1], ...[...W.where.entries()].filter(([seat]) => W.names.has(seat)).map(([seat, nm]) => [seat, nm, W.at.get(seat) || null, keeps.has(seat) ? 1 : 0, (W.spots.get(seat) || {}).sd, W.off.get(seat) ? 1 : 0])];   /* (0.9.118: the breaker safety off) */
}
/* (a guest that keeps its system) one of the wing here, passed on by the host: as the host takes its guests */
function wingKin(m) {
	if (!Number.isInteger(m.fs) || m.fs < 1 || m.fs >= Wg.WING.seats || m.fs == game.wing.N.id) return;
	wingMemberIn(Object.assign({}, m, {k: 'in'}), m.fs);
}
/* (a guest) a keeper's state, passed on by the host: its ships and the others', as the host's own */
function wingFromKeeper(m) {
	const W = game.wing; if (m.star != game.star.id || wingKeeps()) return;
	W.keeperSeen = game.t;
	wingShips(m);
}
/* (the host) a hostile ship's target among the wing: the nearest not hidden or docked */
function wingFoe(n) {
	const c = [...(cloaked() || outOfIt() || (game.air && !airFoe(n)) ? [] : [{f: ME, p: s.p}]), ...game.npcs.filter(k => k.member != null && !k.cs.dead && !k.docked && k.cloak != 2 && !(game.air && airSideOf(k) == airSideOf(n))).map(k => ({f: k, p: k.s.p}))];
	if (!c.length) return n.foe && n.foe.cz ? null : n.foe;   /* (0.9.104: gone into cruise) */
	return c.map(x => [len(sub(x.p, n.s.p)), x.f]).sort((a, b) => a[0] - b[0])[0][1];
}
/* (the host) a jump begun: the guests are told, to follow */
function wingJumped(leg) { if (wingHost() && leg && leg.star && leg.star.id) game.wing.N.send({k: 'jump', sd: wingSceneDay(leg.star.id, game.day + (leg.kind == 'jump' ? T.TRAVEL.jumpDays : T.TRAVEL.laneDays)), to: leg.star.id, at: at(leg.star), name: leg.star.name}) }
/* the wing over: you left, the host left, or the connection went. A guest goes back onto their own galaxy's day, with
   their galaxy as it was saved (nothing of the host's written to it) */
async function wingEnded(e) {
	const W = game.wing; if (!W) return;
	game.wing = {end: e}; E.onRecord = null; for (const C of Object.values(game.atc || {})) for (const x of C.pads) if (/^w\d$/.test(x.who || '')) { x.who = null; x.docked = false }   /* (0.6.2) */
	if (W.lan && W.N.role == 'host' && RG.lan) RG.lan.stop();
	/* (the host's carrier is not in a guest's own galaxy: aboard it, the guest is put off; their own, if it is here, is back) */
	if (W.N.role == 'guest' && (W.fc || (game.cs && game.cs.guest))) { carrierPutOff('The wing is over: you are flying free.'); if (W.fc && W.fc.col) R.upload('owncarrier', Me.ownCarrier(1800, quality, carrierColour())) }
	if (W.N.role == 'guest' && siteGuest()) { if (game.moored) siteLaunch('The wing is over: you are flying free.'); siteClear(); if (game.nav == game.site) game.nav = null; if (game.tgt == game.site) game.tgt = null; game.site = null }
	{ const X = game.cru && game.cru.me && game.cru.me.X; if (X && (X.net || X.att.member != null || X.def.member != null)) Kz.release(X) }   /* (0.9.118: a contest with one of them) */
	if (game.cru) { game.cru.far.clear(); game.cru.out.clear() } game.wkAsk = null;   /* (0.9.104) */
	game.npcs = game.npcs.filter(n => !(n.member != null || n.wingNpc)); game.shots = game.shots.filter(x => !x.net); if (game.tgt && (game.tgt.member != null || game.tgt.wingNpc)) game.tgt = null;
	if (W.days && !game.lostForGood) {
		/* the pilot's own deadlines back onto their galaxy's day (plus the days lived in the wing); then their galaxy's part
		   (markets, mined rocks, colonies, the others' firsts) as it was saved before the wing */
		const back = Wg.leaveDays(game.P, W.days, game.day, Sv.shiftDays);
		try { const gal = Sv.unpackGalaxy(await loadGalaxy()); if (gal) { gal.day = Math.max(gal.day || 0, back); game.galaxy = gal; Sv.joinGalaxy(game.P, gal, game.pilotId) } } catch (x) {}
		game.day = back;
		if (!game.docked && !game.landed) populate();
		persist();
	}
	if (e && e.why != 'mine' && e.why != 'wmine') say(e.text, '#f2a33a'); else say('You left the wing', '#9fb0cc');
}
let wingBgT = null;
function wingBg() {
	if (wingBgT) return;
	let last = performance.now();
	wingBgT = setInterval(() => {
		const t = performance.now();
		if (!document.hidden || !(wingOn() || airOn())) { last = t; return }
		let k = Math.min(240, Math.floor((t - last) / 1000 * 60)); last += k * 1000 / 60;
		while (k-- > 0) { update(1 / 60); RG.frame() }
	}, 100);
	addEventListener('pagehide', () => { const N = game.wing && game.wing.N; if (N && !N.ended) N.leave(); if (airOn()) game.air.P.leave() });
}
/* ---------------- over a Flashpoint battle (airfight.js; docs/plan-flashpoint-stage-d.md Part D8) ----------------
   Its own page (?orbit): pilots join a Flashpoint room by its code and fly the assault over its battle, up to four a side. game.air: {P (the
   room: flashpoint/fp-room.js pilot()), on (in the fight), b (the battle's brief), of, side ('att' or 'def': ours), g (the last word from the
   ground), pick (the ship), K (what each side has lost while this game runs the orbit), fleet (its ships are out), down (when a lost ship is
   replaced), kills, lost, banner, over, end, run (the run being flown: {q: what is asked, at: its mark, held: s lined up, L: airfight.js lined()}),
   mark (its navigation target), done (runs flown, when), acc, claim (the lead's: each pilot's account and the looking at their hits, by seat), news (the lead's: what its next state tells of hits, flares and kills between pilots)}. The fight is game.as, as an assault come to alone is, but that the ground is the room's; the other
   pilots are game.wing, over the orbit's own line. A lent ship, and nothing is saved (persist) */
const airOn = () => !!(game.air && game.air.P && !game.air.P.gone());
const airStay = () => { if (game.t - (game.air.stayed || -9) < 2) return; game.air.stayed = game.t; say(tr('Over a battle there is no cruise, no jump and no dock: stay with your side'), '#f2a33a'); Snd.cue('refused') };
const airQuit = () => { if (airOn()) game.air.P.leave(); location.href = location.pathname };
/* whose side a ship is on: a pilot's by the room's list, the computer's by its own; and is it the other one's */
const airSideOf = n => { const A = game.air; if (n.member == null) return n.asn ? n.asn.side : null; const W = game.wing, q = W && A.P && A.P.flyers().find(x => x.id === Af.idOf(n.member, W.N.lead)); return q && A.of ? A.of[q.side] : null };
const airFoe = n => { const q = airSideOf(n); return q != null && q != game.air.side };
/* everyone in the room by seat, but yourself: for chat and voice */
const airNames = () => { const P = game.air && game.air.P; return new globalThis.Map(P ? [...P.list(), ...P.flyers()].filter(q => q.id !== P.id).map(q => [q.id, q.name]) : []) };
/* the ship lent, whole and armed, at p (or where a jump would arrive) */
function airShip(p) {
	const b = Du.build(game.air.pick), was = s; baseShip = b.hull; game.P.ship.model = b.hull.id; game.P.ship.fit = b.fit; ship = b.ship; R.upload('ship', Me.ship(ship.length, quality, baseShip));
	s = Fl.create(ship, p || Sc.arrival(scene)); s.radius = Math.max(2, ship.length / 2); s.mass = ship.mass; if (was) s.fa = was.fa; airReady();
	game.cruise = {on: false, v: 0, charge: 0}; game.throttle = 0; game.ap = null; game.jump = null; game.hatch = false; game.gear = false; game.landed = null; game.docked = false;
}
function airReady() { fit = M.fit(ship); pilot = Pi.create(); M.apply(fit, s); game.pcs = C.state(ship, fit); game.pcs.id = 'me'; game.cloak = Cl.state(); game.fuelU = ship.cells }
/* at our capital ship, facing the enemy's */
function airPlace() { const A = game.air, V = game.as, N = A.P, p = Ob.placeAt(V.S, Af.start(A.side, N.id - Af.AF.FIRST, En.ASSAULT.sep)); airShip({p, q: Sc.lookRotation(norm(sub(V.S[Ob.other(A.side)], p)), V.S.up), v: [0, 0, 0]}); game.throttle = 0.3; A.down = 0; A.dock = 0 }
/* the room says there is a battle with an orbit: to its world, with the ground as it stands. false: no war this galaxy knows */
function airBegin() {
	const A = game.air, P = A.P, b = A.b = P.brief, q = Af.assault(b), star = q && T.starAt(b.star); A.on = false; if (!star) return false;
	const foe = q.of[P.side() == 'A' ? 'B' : 'A']; A.of = q.of; A.side = Ob.other(foe); A.g = null; A.K = Af.count(); A.fleet = false; A.kills = A.lost = A.runs = 0; A.over = 0; A.said = {}; A.banner = null; A.run = A.mark = null; A.done = {}; A.acc = new globalThis.Map(); A.claim = new globalThis.Map();
	const old = game.P; game.P = Tr.newPlayer(Ob.powerOf(q.a, A.side)); game.P.turretMode = old && old.turretMode; game.P.warEvents = []; Cr.make(game.P, {name: A.name}); game.day = b.day; game.wing = null; game.as = null; X.seeAll(game.P, star); enterSystem(star); game.sweep = 0; game.fields = []; game.ringNav = []; game.mines = [];
	const w = scene.bodies.find(x => x.kind == 'planet' && x.name == b.world); if (!w) return false;
	game.as = {a: q.a, b: w, S: Ob.spot({id: q.a.id}, w, scene.bodies[0], st ? [{p: st.c, r: st.def.radius}] : [], En.ASSAULT.sep), h: [1, 1], c: 0, G: Af.quiet(), t: 0, on: true, next: En.ASSAULT.first, down: {att: {}, def: {}}, shown: {}, told: [1, 1], angry: {[foe]: true}, sink: null, over: false, dirty: false};
	game.as.tgt = {kind: 'assault', name: 'Assault on ' + b.world, pos: game.as.S.c, radius: Ob.ORB.radius};
	A.on = true; airPlace(); game.nav = game.as.tgt; $('ov').hidden = true; RG.resume(); hud.focus(); airSay('OVER {world}', {world: b.world}, 'Hold the orbit for the {side}', {side: shortName(Ob.powerOf(q.a, A.side))}, '#6cc9e8', 6); Snd.cue('launch'); P.ready(true); return true }
const airSay = (t, v, t2, v2, col, secs) => { game.air.banner = {text: tr(t, v).toUpperCase(), sub: t2 ? tr(t2, v2) : '', until: game.t + (secs || 4), col} };
/* back to the room's screen (the battle over, or the room gone) */
function airIdle() { const A = game.air; A.on = false; A.fleet = false; A.down = 0; game.wing = null; game.as = null; game.npcs = []; game.shots = []; game.tgt = null; game.asNet = null; A.banner = null; A.run = A.mark = null }
/* whose game runs the orbit, and so who is whose wing. A change: the others' ships are made anew (their seats go by the lead) */
function airRole() {
	const A = game.air, P = A.P, lead = P.room.lead, had = game.wing; if (lead == null || P.id == null || (had && had.N.lead === lead)) return;
	const N = Af.link(P, P.id, lead), W = wingState(N, {how: 'orbit'}, A.name); W.days = {home: game.day, joined: game.day}; W.star = W.told = W.asked = game.star.id; W.starName = game.star.name; W.wait = null; W.sharesSent = '[]'; game.wing = W;
	game.npcs = game.npcs.filter(n => n.member == null); game.shots = game.shots.filter(x => !x.net);
	A.acc = new globalThis.Map(); A.claim = new globalThis.Map(); A.news = Af.news();
	if (N.role == 'host') { A.K = Af.count(); A.fleet = false; if (had) say(tr('Your game runs the orbit now'), '#9fb0cc') } else { A.fleet = false; game.npcs = game.npcs.filter(n => n.remote) } }
/* this game has the orbit: the ships there go on from where they were last seen; with none, a fleet of each side's */
function airTake() {
	const A = game.air, V = game.as; A.fleet = true; V.next = V.t + En.ASSAULT.first; V.down = {att: {}, def: {}};
	const L = game.npcs.filter(n => n.wingNpc && !n.cs.dead && n.asn), both = ['att', 'def'].every((q, i) => V.h[i] <= 0 || L.some(n => n.asn.ship && n.asn.side == q));
	if (!L.length || !both) { game.npcs = []; game.tgt = null; place(En.assaultFleet(V.a, Math.random, lowPower())) }
	else for (const n of L) { farOwn(n); Object.assign(n, {fight: 'assault', war: V.a.war, wing: n.faction, home: V.S.c, foes: [], provokedByPlayer: n.provoked, ai: {mode: n.asn.ship ? 'hold' : 'attack', base: n.asn.ship ? 'hold' : 'attack', fleeAt: n.asn.ship ? 0 : 0.15}}); C.warFit(n.cs); n.cargo = [] }
	for (const [i, q] of ['att', 'def'].entries()) { const n = asShip(q); if (!n) continue; if (V.h[i] <= 0) { n.gone = true; continue } if (L.includes(n) && both) { const sh = n.cs.shield; Ob.ready(n.cs, V.h[i]); n.cs.shield = Math.min(sh, n.cs.shield) }
		/* a ship the last lead's pilots had stripped still is */
		if (A.g.stripped[A.of.A == q ? 'A' : 'B']) { const m = n.cs.fit.modules.find(x => x.id == 'shields'); if (m) m.hp = 0; n.cs.shield = 0; V.down[q].shields = V.t; V.shown[q] = true } } }
/* the pilots flying now, by their seats in the room: this one, and whoever has been heard of just now */
const airFlying = () => { const W = game.wing; return [game.air.P.id, ...game.npcs.filter(n => n.member != null && game.t - n.seenAt < Af.AF.heard).map(n => Af.idOf(n.member, W.N.lead))] };
function airStep(dt) {
	const A = game.air, P = A.P; if (!P) return; P.tick(); if (A.P !== P) return;
	if (P.phase != 'battle' || !P.brief || !window.RiftFpAir.has(P.brief)) { if (A.on && !A.over) { airIdle(); overlay('air') } return }
	if (P.brief !== A.b && P.side() && P.room.lead != null) { if (!airBegin()) { A.end = tr('This game does not know the war that battle is part of.'); P.leave(); return } }
	if (!A.on) return; const V = game.as; if (P.ground && P.ground !== A.g) airHeard(Af.below(V, A.g = P.ground, A.of));
	airRole(); const W = game.wing; if (!W) return; W.names = new globalThis.Map(P.flyers().filter(q => q.id !== P.id).map(q => [Af.seatOf(q.id, W.N.lead), q.name])); if (W.N.role == 'host') W.names.set(0, A.name);
	game.npcs = game.npcs.filter(n => n.member == null || W.names.has(n.member)); for (const M of [A.acc, A.claim]) for (const seat of [...M.keys()]) if (!W.names.has(seat)) M.delete(seat);
	if (W.N.role == 'host') airAccounts(dt); airFlares();
	if (W.N.role == 'host' && A.g && !A.over) { if (!A.fleet) airTake(); P.report(Af.sum(A.K, A.of, airFlying(), V.shown)) }
	airRun(dt);
	/* a ship lost, and its next; too far from the fight; beside our capital ship */
	const k = Af.AF; if (A.down) { s.v = [0, 0, 0]; s.w = [0, 0, 0]; if (game.t >= A.down && !A.over) { airPlace(); A.banner = null; say(tr('A new ship, from {ship}', {ship: airCap()}), '#7fd1a8'); Snd.cue('launch') } return }
	const d = len(sub(s.p, V.S.c)); if (d > k.far) { airPlace(); say(tr('Too far from the battle: brought back to your side'), '#f2a33a'); return } if (d > k.edge && !(game.t - A.warned < 6)) { A.warned = game.t; say(tr('You are leaving the battle: turn back'), '#f2a33a'); Snd.cue('warning') }
	const c = asShip(A.side), by = c && !c.cs.dead && len(sub(s.p, c.s.p)) < k.dock && len(sub(s.v, c.s.v)) < k.slow && game.t - (game.hitAt == null ? -99 : game.hitAt) > k.calm && airWorn(); A.dock = by ? (A.dock || 0) + dt : 0;
	if (A.dock > k.for) { A.dock = 0; airReady(); say(tr('Repaired and rearmed by {ship}', {ship: airCap()}), '#7fd1a8'); Snd.cue('clearance') } }
const airWorn = () => { const p = game.pcs, L = C.loadout(ship); return p.hull < p.hullMax * 0.98 || p.load.missiles < L.missiles || p.load.flares < L.flares || p.load.guns.some((g, i) => g.ammo != null && g.ammo < L.guns[i].ammo) || fit.modules.some(m => m.hp < m.max * 0.9) };
const airCap = () => { const c = asShip(game.air.side); return c ? c.name : shortName(Ob.powerOf(game.as.a, game.air.side)) };
/* what is new below */
const CALL = {strike: 'Your squads call a strike from orbit', drop: 'Your squads call a supply drop', strafe: 'Your squads call a strafing run'};
function airHeard(L) {
	const A = game.air, V = game.as; for (const e of L) { if (e.e == 'taken') asNews(tr('Ground: {side} has taken the cannon', {side: asName(e.side)}), '#9fb0cc'); else if (e.e == 'call' && e.side == A.side) asNews(tr(CALL[e.kind]), '#7fd1a8', 'tick') }
	if (!A.g.over || A.over) return; A.over = game.t + 7; V.over = true; V.G.pulses = V.G.pulses.filter(q => q.landed);
	['att', 'def'].forEach((q, i) => { if (V.h[i] > 0) return; const n = asShip(q); V.sink = {side: q, age: 0, booms: 0, pos: n ? n.s.p.slice() : V.S[q].slice(), length: n ? n.ship.length : S.ships().find(x => x.id == V.a.ships[q].cls).length, B: n ? R.basis(n.s.q) : R.basis(Sc.lookRotation(V.S.ax, V.S.up))}; if (n) { n.cs.dead = true; n.gone = true; if (game.tgt == n) game.tgt = null } });
	A.won = A.g.winner ? A.of[A.g.winner] == A.side : null; airSay(A.won == null ? 'THE BATTLE IS OVER' : A.won ? 'THE BATTLE IS WON' : 'THE BATTLE IS LOST', null, A.won == null ? null : '{side} has won on the ground', {side: asName(A.of[A.g.winner])}, A.won === false ? '#e5484d' : '#7fd1a8', 7); Snd.cue(A.won === false ? 'warning' : 'clearance');
	setTimeout(() => { if (game.air === A && A.over && A.on) { airIdle(); overlay('airOver') } }, 7000) }
/* a step of the fight, in asStep's place (combat). The two hulls are the ground's to say; what pilots and the ships here do to them is only counted */
function airFight(dt) {
	const A = game.air, V = game.as; if (!V || !A.on || !game.wing) return; const host = wingHost(); V.t += dt;
	if (!host) for (const n of game.npcs) if (n.wingNpc && !n.asn) { const q = Ob.sideOf(V.a, n.faction); if (q) { n.asn = {id: V.a.id, side: q, ship: n.ship.size == 'Capital'}; n.provoked = q != A.side } }
	for (const [i, q] of ['att', 'def'].entries()) {
		const n = asShip(q), was = !!V.shown[q]; if (n) n.cs.hull = Math.max(1, V.h[i] * n.cs.hullMax);
		if (host && n) { for (const e of Ob.crew(n.cs, V.down[q], V.t)) { const v = {ship: n.name}; if (e.out) { A.K.lost[q][e.id == 'shields' ? 2 : 3]++; asNews(tr(e.id == 'shields' ? '{ship}: shield generator out' : '{ship}: turrets out', v), '#f2d36a', 'boom') } else asNews(tr(e.id == 'shields' ? '{ship}: its crew has the shield generator working again' : '{ship}: its crew has the turrets working again', v), '#9fb0cc') } V.shown[q] = Ob.stripped(n.cs) }
		else if (!host && A.g) V.shown[q] = A.g.stripped[A.of.A == q ? 'A' : 'B'];
		if (n && V.shown[q] && !was) asNews(tr('{ship}: shields down, open to the cannon', {ship: n.name}), '#f2d36a');
		if (!V.over) { const m = [0.1, 0.25, 0.5, 0.75].find(x => V.h[i] <= x); if (m && m < V.told[i]) { V.told[i] = m; asNews(tr('{side}\'s capital ship at {n}% of its hull', {side: asName(q), n: Math.ceil(V.h[i] * 100)}), m <= 0.25 ? '#f2a33a' : '#9fb0cc') } } }
	for (const q of Af.fall(V.G, dt)) { const n = asShip(Ob.other(q)); if (n) { game.booms.push({pos: add(n.s.p, mul(V.S.up, -n.ship.length * 0.06)), t: game.t, r: n.ship.length * 0.12, col: [0.6, 0.85, 1], life: 1.1}); Snd.cue('boom', 0.5, atOf(n.s.p, n.s.v)) } }
	asFlak(V, dt); if (host && A.fleet) asWaves(V); asSink(V, dt) }
/* what a capital ship took: people's part of it counted, and its hull left as the ground has it */
function airHurt(n, hull) { if (!n.asn || !n.asn.ship || !game.as) return; const q = n.asn.side; if (hull > 0) game.air.K.hull[q] += hull / n.cs.hullMax; n.cs.hull = Math.max(1, game.as.h[q == 'att' ? 0 : 1] * n.cs.hullMax); n.cs.dead = false }
function airFell(n, byMe) {
	const A = game.air; if (n.asn.ship) return airHurt(n, 0); if (wingHost()) A.K.lost[n.asn.side][Af.kindOf(n.ship.size)]++;
	game.booms.push({pos: n.s.p.slice(), t: game.t, r: n.s.radius * 4, col: [1, 0.72, 0.4], life: 1.8}); Snd.cue('boom', Math.max(0.15, Math.min(1, 3000 / (len(sub(n.s.p, s.p)) + 1))), atOf(n.s.p, n.s.v)); if (game.tgt == n) game.tgt = null;
	if (byMe) { A.kills++; say(tr('{ship} destroyed', {ship: n.name}), '#7fd1a8') } }
/* your ship lost: another in a few seconds */
function airLost() {
	const A = game.air; if (A.down || !A.on) return; game.pcs.dead = true; game.pcs.hull = 0; A.lost++; if (wingHost()) airDown(0, A.side, A.by && game.t - A.by.t < Af.PVP.credit ? A.by.seat : null); A.by = null; A.down = game.t + Af.AF.back; game.booms.push({pos: s.p.slice(), t: game.t, r: s.radius * 4, col: [1, 0.72, 0.4], life: 1.8}); Snd.cue('destroyed'); s.v = [0, 0, 0]; game.tgt = null; game.throttle = 0;
	airSay('SHIP LOST', null, 'Another is made ready aboard {ship}', {ship: airCap()}, '#e5484d', Af.AF.back) }
/* ---------- pilot against pilot (airfight.js): the lead's game decides ---------- */
/* my shot has hit a pilot: the lead's game hears of it, or this one is the lead's */
function airShot(n, pr) {
	if (!airFoe(n) || n.cs.dead) return; Snd.cue('hitmark', n.cs.shield > 0 ? 'shield' : 'hull'); const e = {dmg: Math.round(pr.dmg * 100) / 100, kind: pr.kind};
	if (wingHost()) airHit(n.member, e, 0); else game.wing.ev.push({e: 'hitN', i: n.id, dmg: e.dmg, kind: e.kind}) }
/* (the lead) a pilot is hit, by the pilot in seat `by` (null: a computer's ship) */
function airHit(seat, e, by) {
	const A = game.air; if (seat === 0) { if (A.down || game.pcs.dead) return; if (by != null) A.by = {seat: by, t: game.t}; hitMe({dmg: e.dmg, kind: e.kind, p: s.p, owner: by == null ? 'net' : 'w' + by}); return }
	const a = airAcc(seat); if (a) a.hit(e.dmg, e.kind, game.t, by); A.news.hit(seat, e.kind, e.dmg) }
const airTold = () => { const pv = game.air.news && game.air.news.take(); return pv ? {pv} : {} };
/* (the lead) its account of the pilot in this seat, begun with their ship */
function airAcc(seat) { const A = game.air, n = game.npcs.find(x => x.member === seat); let a = A.acc.get(seat); if (n && (!a || a.model != n.model)) { A.acc.set(seat, a = Af.account(n.model)); A.claim.set(seat, Af.claims(n.model)) } return a || null }
/* (the lead) a hit claimed by the pilot of n, whose ship is at me. True: on a ship of the computer's, to be dealt with by the caller */
function airClaim(n, me, e) {
	const A = game.air, W = game.wing, to = /^w\d$/.test(e.i) ? +e.i[1] : null, t = to == null ? game.npcs.find(k => k.id == e.i && !k.remote) : to === 0 ? null : game.npcs.find(k => k.member === to);
	if (!airAcc(n.member) || (to !== 0 && (!t || t.cs.dead)) || (to === 0 && outOfIt())) return false;
	if ((to === 0 ? A.side : airSideOf(t)) == airSideOf(n) || !A.claim.get(n.member)(e, {p: me.p, f: Fl.forward(me)}, to === 0 ? s.p : t.s.p, game.t)) return false;
	if (to == null) return true; if (W.names.has(to)) airHit(to, e, n.member); return false }
/* (the lead) what a pilot's own game says of their ship, and what else it has to say: flares let go, a run flown */
function airSays(n, ev) {
	const A = game.air, a = airAcc(n.member); if (!a) return;
	if (a.said(n.cs.dead, game.t)) airDown(n.member, airSideOf(n), a.killer(game.t)); if (a.out()) n.cs.dead = true; if (n.cs.dead) return;
	const c = asShip(airSideOf(n)); if (c && len(sub(n.s.p, c.s.p)) < Af.AF.dock * 1.3) a.whole();
	for (const e of Array.isArray(ev) ? ev.slice(0, 32) : []) if (e && e.e == 'flare') airFlare(n.member); else if (e && e.e == 'run' && Number.isInteger(e.n)) airFlew(n.member, e.n, n.ghost && n.ghost.snap || n.s) }
function airAccounts(dt) { for (const [, a] of game.air.acc) a.step(game.t, dt) }
/* (the lead) a pilot's ship is gone: a fighter lost to their side, and a kill to whoever did it */
function airDown(seat, side, by) {
	const A = game.air; if (side) A.K.lost[side][0]++; if (by == null || by === seat) return; if (by === 0) airKilled('w' + seat); else A.news.kill(by, seat) }
function airKilled(id) { const n = game.npcs.find(x => x.id == id); game.air.kills++; say(tr('{pilot} shot down', {pilot: n ? shownName(n.name) : tr('A pilot')}), '#7fd1a8'); Snd.cue('clearance') }
/* flares: a missile after whoever let one go may lose them, in the game that flies it. The lead tells the others' */
function airFlare(seat) {
	const A = game.air, a = seat && A.acc.get(seat); if (a) { if (game.t - (a.flareAt == null ? -9 : a.flareAt) < 0.2) return; a.flareAt = game.t }
	for (const x of game.shots) if (x.target == 'w' + seat && !x.net && Math.random() < C.COMBAT.flareChance) x.target = null; if (wingHost()) A.news.flare(seat) }
function airFlares() { const A = game.air, n = game.pcs.load.flares, was = A.flares; A.flares = n; if (was == null || n >= was || A.down) return; if (wingHost()) airFlare(0); else if (game.wing) game.wing.ev.push({e: 'flare'}) }
/* a message of the orbit's, a wing's; and with the lead's state, what happened between pilots */
function airMsg(m, seat) {
	wingMsg(m, seat); const W = game.wing; if (m.k != 'st' || !m.pv || !W || W.N.role != 'guest') return; const L = Af.newsIn(m.pv), me = W.N.id;
	for (const f of L.f) if (f !== me) airFlare(f); for (const [by, who] of L.k) if (by === me) airKilled('w' + who);
	for (const [to, kind, dmg] of L.h) if (to === me && !game.pcs.dead && !game.air.down) hitMe({dmg, kind, p: s.p, owner: 'net'}) }

/* ---------- runs for the squads below (airfight.js RUN) ---------- */
const RUNS = {strafe: 'Strafing run', drop: 'Supply drop', dread: 'The strike on the Dreadnought'};
/* the one to fly now, its mark, and whether we are there: held lined up long enough, it is flown */
function airRun(dt) {
	const A = game.air, V = game.as, q = A.g && !A.over ? Af.pick(A.g.asks, A.of.A == A.side ? 'A' : 'B', A.done, game.t) : null; let r = A.run;
	if (!q) { if (r) { if (game.nav == A.mark) game.nav = V.tgt; A.run = A.mark = null } return }
	if (!r || r.q.n != q.n) {
		r = A.run = {at: Ob.placeAt(V.S, Af.gate(A.side, q.n)), held: 0}; const was = A.mark, m = A.mark = {kind: 'assault', run: true, name: tr(RUNS[q.kind]), pos: r.at, radius: Af.RUN.ring, there: false}; if (!game.nav || game.nav == V.tgt || game.nav == was) game.nav = m;
		asNews(tr(ASK[q.kind]), '#f2d36a', 'lock') }
	r.q = q; if (A.down) { r.held = 0; r.L = null; return } r.L = Af.lined(s.p, Fl.forward(s), r.at, V.S.site); r.held = r.L.in && r.L.on ? r.held + dt : 0;
	/* there: its mark is the battlefield now, to turn to; well off it again, the place to fly to */
	{ const m = A.mark, in_ = m.there ? r.L.d < Af.RUN.ring * 1.25 : r.L.in; if (in_ != m.there) { m.there = in_; m.pos = in_ ? V.S.site : r.at; m.name = in_ ? tr('The battlefield') : tr(RUNS[q.kind]); if (in_) Snd.cue('lock') } }
	if (r.held < Af.RUN.hold) return; A.done[q.n] = game.t; r.held = 0; A.runs = (A.runs || 0) + 1; say(tr(SENT[q.kind]), '#7fd1a8'); Snd.cue('clearance'); game.beams.push({a: s.p.slice(), b: add(s.p, mul(norm(sub(V.S.site, s.p)), 9000)), kind: 'heavy', t: game.t});
	if (wingHost()) A.K.runs.push([q.n, A.P.id]); else game.wing.ev.push({e: 'run', n: q.n}) }
const ASK = {strafe: 'Your squads ask for a strafing run', drop: 'Your squads ask for supplies', dread: 'The strike is nearly charged: a pilot can fire it now'}, SENT = {strafe: 'Strafing run away', drop: 'Supplies away', dread: 'Strike fired'};
/* (the lead) another says they have flown one: their ship is where it is flown from */
function airFlew(seat, n, at) {
	const A = game.air, V = game.as, side = airSideOf({member: seat}), id = Af.idOf(seat, game.wing.N.lead); if (!side || !A.g || !A.g.asks.some(q => q.n === n && A.of[q.side] == side) || A.K.runs.some(x => x[0] === n && x[1] === id)) return;
	if (Af.flew(at.p, Fl.forward(at), Ob.placeAt(V.S, Af.gate(side, n)), V.S.site)) A.K.runs.push([n, id]) }
/* its mark: a ring of lights, across the way down, and a light on the battlefield */
function airMark(V, lamp) {
	const A = game.air, r = A.run; if (!r || A.down) return; const S0 = game.as.S, n = lowPower() ? 10 : 20, on = r.L && r.L.in, col = r.L && r.L.in && r.L.on ? [0.5, 1, 0.65] : on ? [1, 0.85, 0.4] : [0.55, 0.85, 1];
	for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (reduceFlash() ? 0 : game.t * 0.15); lamp(add(r.at, add(mul(S0.ax, Math.cos(a) * Af.RUN.ring), mul(S0.z, Math.sin(a) * Af.RUN.ring))), 22, col, 0.9, 0.0035) }
	lamp(V.site, 700, col, 0.75, 0.008); lamp(V.site, 260, [1, 1, 1], 0.9, 0.003) }
/* what the HUD says of it */
function airRunLine() {
	const A = game.air, r = A.run; if (!r || A.down || !r.L) return null; const nm = tr(RUNS[r.q.kind]), left = r.q.left == null ? '' : ' · ' + tr('{n} s', {n: Math.max(0, Math.ceil(r.q.left))});
	return !r.L.in ? tr('{run}: fly to the mark', {run: nm}) + left : !r.L.on ? tr('{run}: turn to the battlefield', {run: nm}) + left : tr('{run}: hold it… {n}', {run: nm, n: Math.max(0, Af.RUN.hold - r.held).toFixed(1)}) }
/* over the middle of the screen: the battle's clock, who flies, and what our squads have called */
function airHud() {
	const A = game.air; if (!A || !A.on || !A.g) return null; const V = game.as, L = (V.G.calls || []).filter(m => m.side == A.side && m.at > V.G.t - 1).sort((a, b) => a.at - b.at)[0], own = A.of.A == A.side ? 'A' : 'B', all = A.P.flyers(), n = all.filter(q => q.side == own).length, foes = all.length - n;
	return {clock: clock(Math.floor(V.G.t)), urgent: false, round: airRunLine() || (L ? tr({strike: 'Strike', drop: 'Supply drop', strafe: 'Strafing run'}[L.kind]) + ' · ' + tr('{n} s', {n: Math.max(0, Math.ceil(L.at - V.G.t))}) : foes ? tr('Pilots: {n} with you, {m} against', {n, m: foes}) : tr('Pilots here: {n}', {n})), dealt: tr('Shot down {n} · lost {m}', {n: A.kills, m: A.lost}), banner: A.banner && game.t < A.banner.until ? A.banner : null} }

/* ---------- its screens ---------- */
/* Flashpoint's part of it, asked for when it is first needed (this page only) */
let airParts = null;
const airLoad = () => airParts || (airParts = Af.FILES.reduce((p, f) => p.then(() => new Promise((ok, no) => { const e = document.createElement('script'); e.src = f; e.onload = ok; e.onerror = () => no(new Error(f)); document.head.append(e) })), Promise.resolve()).catch(e => { airParts = null; throw e }));
const AIRWHY = {bfull: 'That battle has all the pilots it takes.', bair: 'That battle takes no pilots now: it needs an orbit (king of the hill or a Dreadnought, on a world under assault).', bnoair: 'The game service there does not carry pilots yet: it needs a later Rudolf OS.', broom: 'There is no battle with that code (it may have ended).', bleft: 'The host left: the battle is over.', blost: 'The connection to the battle\'s host was lost.', bremoved: 'The host removed you from this battle.', bunreachable: 'Could not reach the relay.', busy: 'The relay is busy: try again in a minute.', bmine: ''};
const airWhy = e => !e ? '' : typeof e == 'string' ? e : e.why == 'bversion' ? tr('The host runs version {a} and you run {b}: both need the same version.', {a: e.theirs || '?', b: Af.BUILD.version}) : e.why in AIRWHY ? AIRWHY[e.why] && tr(AIRWHY[e.why]) : tr('The relay closed the connection.');
function airScreen(body, button, close) {
	RG.pause(); const A = game.air; if (airOn()) return airRoom(body, button);
	const ws = !!RELAY, lan = lanOk(), row = q => { const b = Du.build(q.id), x = Du.rating(b.ship); return '<label class="duel-ship"><input type="radio" name="airShip" value="' + q.id + '"' + (q.id == A.pick ? ' checked' : '') + '> <b>' + esc(b.ship.name) + '</b> · ' + esc(tr(q.role)) + '<br><span class="duel-num">' + esc(tr('hull {a} · shields {b} · {c} damage a second · {d} m/s', {a: b.ship.hull, b: b.ship.shield, c: x.dps.toFixed(0), d: b.ship.speed})) + '</span></label>' };
	body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">' + esc(tr('Fly over a battle')) + '</h1><p>' + esc(tr('People fight on the ground in Flashpoint; up to four pilots a side fight for the orbit over them, with those the computer flies. Shoot down enemy ships and the strikes your side calls come sooner; strip their capital ship of its shields and the cannon hurts it more. Fly the runs your squads ask for.')) + '</p><p class="small">' + esc(tr('The ship is lent to you: your own pilot, ship and money are not touched, and nothing is earned or lost.')) + '</p>'
		+ (A.end ? '<p id="airEnd" class="gold" role="status">' + esc(airWhy(A.end)) + '</p>' : '')
		+ '<div class="duel-opp air-in">' + (ws ? '<label>' + esc(tr('The code its host gave you')) + ' <input id="airCode" class="duel-code" maxlength="6" size="8" autocomplete="off" spellcheck="false"></label>' : '<p class="muted" id="airOff">' + esc(tr('Playing online is not set up yet: no relay is running.')) + '</p>')
		+ (lan ? '<p><button type="button" id="airFind">' + esc(tr('Look for battles on this network')) + '</button></p><div id="airLan" class="duel-found"></div>' : ws ? '' : '<p class="muted">' + esc(tr('On a home network it needs the game in Rudolf OS.')) + '</p>') + '</div><p class="small gold" id="airNote" role="status"></p><h2>' + esc(tr('Your ship')) + '</h2><div class="duel-ships">' + Du.ROSTER.map(row).join('') + '</div>';
	const note = t => { const n = $('airNote'); if (n) n.textContent = t }, ci = $('airCode'); body.querySelectorAll('input[name=airShip]').forEach(x => { x.onchange = () => { A.pick = x.value } });
	const go = (url, code) => { note(tr('Connecting…')); A.end = null; airJoin(url, code).catch(e => { console.error(e); note(tr('Part of the game did not load: try again.')) }) }, join = () => { const code = Ne.normCode(ci && ci.value); if (!Ne.validCode(code)) return note(tr('Type the six letters and digits of the code.')); go(RELAY, code) };
	if (ci) { ci.oninput = () => { ci.value = Ne.normCode(ci.value).slice(0, Ne.NET.codeLen) }; ci.onkeydown = e => { e.stopPropagation(); if (e.key == 'Enter') join() }; ci.onkeyup = e => e.stopPropagation() }
	if (lan) $('airFind').onclick = async () => { const L = $('airLan'); L.textContent = tr('Looking on this network…'); const r = await RG.lan.find({room: 'flashpoint'}); if (!L.isConnected) return; L.textContent = ''; if (!r || r.error) { L.textContent = tr('Could not look on this network.'); return } if (!r.games.length) L.textContent = tr('No battle is hosted on this network yet.');
		for (const g of r.games) { const b = document.createElement('button'), same = g.ver == Af.BUILD.version; b.type = 'button'; b.disabled = !same; b.textContent = g.name + (same ? '' : ' · ' + tr('It runs version {v}: both need the same version.', {v: g.ver})); b.onclick = () => go(g.url, g.code); L.append(b) } };
	if (ws) button(tr('Join'), join, true); button(tr('Back to your own game'), airQuit); (ci || $('ovBtns').querySelector('button')).focus() }
/* into a room, by its relay's address and its code */
async function airJoin(url, code) {
	await airLoad(); const A = game.air, Rm = window.RiftFpRoom, v = Af.BUILD.version; if (airOn()) return;
	const P = A.P = Rm.pilot({tr: Ne.ws(Ne.helloUrl(url, {want: 'join', ver: v, code, proto: 3})), ver: v, code, name: A.name || tr('A pilot'), on: (w, a, seat) => { if (A.P !== P && w != 'end') return;
		if (w == 'air') { const W = game.wing; if (A.on && W && Af.heard(W.N.role, a) && (W.N.role == 'host' || seat === W.N.lead)) airMsg(a, Af.seatOf(seat, W.N.lead)) }
		else if (w == 'end') { A.end = A.end || a; A.P = null; A.b = null; const over = A.over; airIdle(); A.over = 0; if (!over || $('ov').hidden || game.ovKind != 'airOver') overlay('air') }
		else if (w == 'paired') overlay('air'); else if (w == 'list' || w == 'battle') airPaint() }});
	A.b = null; A.over = 0; chatRoom(P.room, 'battle'); wingBg() }
/* the room, while no battle is on */
function airRoom(body, button) {
	const A = game.air, P = A.P; body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">' + esc(tr('In the room')) + '</h1><p id="airWait" role="status"></p><p class="small" id="airPlan"></p><p class="small" id="airWho"></p><p class="small" id="airBelow"></p>';
	button('', () => { const o = P.side() == 'A' ? 'B' : 'A'; P.choose(o) }).id = 'airSide'; button(tr('Leave the room'), () => P.leave()).id = 'airLeave'; airPaint(); (airPaint.may ? $('airSide') : $('airLeave')).focus() }
function airPaint() {
	const P = game.air.P; if (!P || !$('airWait')) return; const b = P.plan, mine = P.side(), named = q => shownName(q.name), power = x => b && F.byId(x == 'A' ? b.side : b.foe) ? shortName(x == 'A' ? b.side : b.foe) : tr(x == 'A' ? 'the first side' : 'the second side');
	$('airWait').textContent = P.phase == 'joining' ? tr('Joining…') : tr(P.phase == 'battle' && !window.RiftFpAir.has(P.brief) ? 'The battle being fought now has no orbit: its world is not under assault. Yours may be the next.' : 'You are in. The fight begins with the battle, when its host starts it.'); $('airPlan').textContent = b ? b.world + (b.system ? ' · ' + b.system : '') : '';
	const L = P.flyers(), on = x => L.filter(q => q.side == x); $('airWho').textContent = [mine, mine == 'A' ? 'B' : 'A'].filter(x => mine && on(x).length).map(x => tr('Pilots for {side}:', {side: power(x)}) + ' ' + on(x).map(named).join(', ')).join(' · '); $('airBelow').textContent = P.list().length ? tr('On the ground:') + ' ' + P.list().map(named).join(', ') : '';
	const t = $('airSide'); airPaint.may = !!mine && on(mine == 'A' ? 'B' : 'A').length < 4; if (t) { t.hidden = !airPaint.may; t.textContent = mine ? tr('Fly for {side} instead', {side: power(mine == 'A' ? 'B' : 'A')}) : '' } }
/* a battle over */
function airOver(body, button) {
	RG.pause(); const A = game.air; A.over = 0; body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">' + esc(tr(A.won == null ? 'The battle is over' : A.won ? 'The battle is won' : 'The battle is lost')) + '</h1><p id="airSum">' + esc(tr('Ships you shot down: {n}. Ships you lost: {m}.', {n: A.kills, m: A.lost}) + (A.runs ? ' ' + tr('Runs you flew for your squads: {n}.', {n: A.runs}) : '')) + '</p><p class="small">' + esc(tr('What the pilots did to the orbit goes into the war in the galaxy of its host, with the rest of the battle.')) + '</p>';
	if (airOn()) button(tr('Back to the room'), () => overlay('air'), true); button(tr('Back to your own game'), airQuit); $('ovBtns').querySelector('button').focus() }
if (DEBUG) Object.assign(window.RiftDebug, {airJoin: (u, c) => airJoin(u, c), airHud: () => airHud(), airLost: () => airLost(), airRunLine: () => airRunLine(), airSideOf: n => airSideOf(n), Af, asWaves: () => asWaves(game.as)});
/* ---------------- (0.9.112) typed chat (chatui.js, chat.js; docs/plan-flashpoint-stage-d.md Part D11) ----------------
   In a wing (System: those of it in your star system; Team: all of it) and in a duel (the other pilot), once the relay says it carries
   chat (an older Rudolf OS's or relay's does not, and nothing shows). The last lines stand over the HUD, the starport and the map; / opens
   the line, \ opens it on the other channel, and so does the CHAT button on touch. The ship flies on behind it, on what it was doing */
const chat = {ui: null, room: null, at: 0, voice: null, talkId: null};
const chatLive = () => !!(chat.ui && chat.ui.live());
const chatOpen = () => !!(chat.ui && chat.ui.isOpen());
/* a pilot's name as this player should see it: the filter hides rude ones too */
const shownName = n => game.settings.chat.filter ? ChB.filter(n, I18.lang()) : String(n);
/* over the flight, the starport and the map; and between a duel's rounds, but over no other card */
const chatMay = () => $('ov').hidden || game.ovKind == 'duelOver' || (game.ovKind == 'duelWait' && duelNetLive());
/* ('room' is the star system, or in a Flashpoint battle's room everyone in it) */
const chatWords = {get room() { return chat.kind == 'battle' ? 'Instance' : 'System' }, team: 'Team'};
function chatMake() {
	chat.ui = ChU.create($('chat'), {T: tr, lang: () => I18.lang(), settings: () => game.settings.chat, save: L => { game.settings.chat.blocked = L; persist() }, cue: () => Snd.cue('tick'), want: on => RG.wantKeys(on),
		opened: () => { game.radial = null; Tc.release(game.touch); chatPlace(); chat.voice.draw(true); mouseLock.sync() },
		closed: focus => { if (focus) { const b = $('ov').hidden ? null : $('ovBtns').querySelector('button'); if (b) b.focus(); else if (Port.isOpen()) Port.focus(); else hud.focus() } chatPlace(); chat.voice.draw(true); mouseLock.sync() },
		may: chatMay, labels: chatWords,
		who: (kind, ch) => kind == 'battle' ? ch == 'team' ? 'Read by your own side only.' : 'Read by everyone in the room, on both sides.' : kind == 'duel' ? 'Read by the other pilot.' : ch == 'team' ? 'Read by your whole wing, wherever they are.' : game.star ? ['Read by the pilots of your wing in this star system: {name}.', {name: placeShown(game.star.name, game.star.id)}] : 'Read by the pilots of your wing in this star system.',   /* (plan-rifthelm-drydock-sectors.md, Part 3, item 3: the system by the name it is shown by) */
		nameless: seat => chat.kind == 'duel' ? tr('The other pilot') : tr('Pilot {n}', {n: seat + 1})});
	/* and voice beside it (voiceui.js): the same channels and names; the game's sound a little lower while others speak */
	chat.voice = VoU.create({T: tr, RG, chat: chat.ui, settings: () => game.settings.voice, save: persist, codes: a => RG.bindings()[a] || [], keyName: St.keyName, deaf: () => !$('ov').hidden && !!document.querySelector('#ovBody .st-page'), duck: k => Snd.duck(k), coarse: () => !!game.phone || matchMedia('(pointer: coarse)').matches, labels: chatWords,
		who: {battle: 'With voice on you hear the others who have it on. Team is heard by your own side only, Instance by everyone in the room, on both sides.', wing: 'With voice on you hear the others who have it on. Team is heard by your whole wing, System by those of it in this star system.', duel: 'With voice on you and the other pilot hear each other, once both have it on.'}});
	/* the key, as it is pressed: what is typed right after it is the line's already, not the ship's */
	RG.on('key', e => { if (e.repeat || !chatLive() || !chatMay()) return; const B = RG.bindings(), next = (B.chatChannel || []).includes(e.code); if ((next || (B.chat || []).includes(e.code)) && chat.ui.open(next)) chat.byKey = true });
}
function chatRoom(N, kind) {
	if (!chat.ui) chatMake();
	chat.room = N; chat.kind = kind; chat.said = false; chat.star = null;
	const me = () => N.role == 'host' ? 0 : kind == 'duel' ? 1 : N.id, names = () => kind == 'battle' ? airNames() : kind == 'duel' ? new globalThis.Map([[N.role == 'host' ? 1 : 0, '']]) : game.wing && game.wing.N === N && game.wing.names || new globalThis.Map();
	chat.ui.room({N, kind, me, names}); chat.voice.room({N, kind, names});
}
/* a mouse button or the wheel bound to chat; true while the line is open, when no action's key is the ship's */
function chatKeys() {
	if (chat.byKey) { chat.byKey = false; return true }
	if (chatOpen()) return true;
	if (chatLive() && chatMay()) for (const [a, next] of [['chat', false], ['chatChannel', true]]) if (RG.pressed(a) && chat.ui.open(next)) return true;
	return false;
}
/* each frame: which system you are in (the relay compares), where the lines stand, and what has run out */
function chatStep(now) {
	const N = chat.room; if (!N) return;
	if (N.ended) { chat.room = null; chat.voice.room(null); chat.ui.room(null); return }
	if (N.place && N.state == 'ready' && game.star && chat.star !== game.star.id) { chat.star = game.star.id; N.place(ChU.placeOf(game.star.id)) }
	if (now - chat.at < 200) return; chat.at = now;
	if (chatLive() && !chat.said) { chat.said = true; const k = RG.bindings().chat || []; if (k.length && !touchShown() && !game.phone) chat.ui.note(chat.voice.can() ? 'Chat is on: {k} to write, or to turn voice on.' : 'Chat is on: {k} to write.', {k: St.keyName(k[0])}) }
	chatPlace(); chat.ui.step(); chat.voice.draw();
}
function chatPlace() {
	const open = chatOpen(), small = W < 700 || Hh < 500, card = !$('ov').hidden, k = game.settings.hud.size / 100, px = v => Math.round(v) + 'px', edge = game.docked || game.mapOpen || card, A = H.chatAt, ui = chat.ui;
	const size = {'font-size': px(13 * Math.max(1, Math.min(1.3, k)))}, o = {button: chatMay() && (edge || !touchShown() && !!game.phone), max: small ? 2 : 6};
	if (card) size['z-index'] = chatMay() ? 12 : 6;
	if (open && small) return ui.place(Object.assign({top: 'env(safe-area-inset-top,0px)', left: 'env(safe-area-inset-left,0px)', right: 'env(safe-area-inset-right,0px)'}, size), o);
	if (edge || !A) return ui.place(Object.assign({right: '12px', bottom: game.docked && !card ? '84px' : '12px', width: 'min(' + (open ? 440 : 340) + 'px,calc(100vw - 24px))'}, size), o);
	if (A.bottom == null) return ui.place(Object.assign({left: px(A.x), top: px(A.y), width: px(A.w), height: px(A.h), overflow: 'hidden', 'justify-content': 'flex-end'}, size, {'font-size': '12px'}), o);
	const V = !open && A.over || A, nl = H.navPickAt;   /* (beside the navigation list, while it is up) */ ui.place(Object.assign({left: px(nl ? (nl.lx + nl.w + 14) * k : A.x), bottom: px(V.bottom), width: px(open ? Math.max(420, A.w) : A.w), 'max-height': px(V.h)}, size), o);
}
/* the Wing screen's names: mute, block, and the host's silencing of one for everyone */
function chatActs(body, N) {
	if (!chatLive()) return;
	const P = new globalThis.Map(chat.ui.people().map(p => [p.seat, p])), L = body.querySelectorAll('#wingWho li'), seats = [...game.wing.names.keys()].filter(seat => seat != (N.role == 'host' ? 0 : N.id));
	seats.forEach((seat, i) => {
		const p = P.get(seat), li = L[i + 1]; if (!p || !li) return;
		const row = document.createElement('span'); row.className = 'wing-acts';
		const act = (text, id, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = tr(text); b.dataset.chact = id + seat; b.onclick = () => { fn(); overlay('wing'); const x = $('ovBody').querySelector('[data-chact="' + id + seat + '"]'); if (x) x.focus() }; row.append(b) };
		if (!p.blocked) act(p.muted ? 'Unmute' : 'Mute', 'mute', () => chat.ui.mute(seat, !p.muted));
		if (p.named) act(p.blocked ? 'Unblock' : 'Block', 'block', () => chat.ui.block(seat, !p.blocked));
		if (N.role == 'host') { const m = N.members.get(seat); if (m) act(m.silent ? 'Let them write' : 'Silence for everyone', 'silence', () => N.silence(seat, !m.silent)) }
		li.append(row);
	});
	const p = document.createElement('p'); p.className = 'muted small'; p.textContent = tr('Mute hides what they write until they leave; Block, always, by their name. Only on your screen: they are not told.'); if (P.size) body.querySelector('#wingWho').after(p);
}
/* ---------------- the tutorial and prologue (prologue.js, prologuewords.js, prologueview.js; docs/plan-rifthelm-prologue.md) ----------------
   Its own page (?prologue), as duels are. game.pro: {rec (the record 'prologue'), S (the session: chapter, lesson, her lines), V (the panel),
   sets (the settings may be saved: null where an old save stands in their place), signed (the day the pilot signed for the ship), paid (the test run is handed in), gain (SU made
   at the depot; null: nothing sold), zone (the testing zone, as a navigation target; zoneOf: for which scene), broke (she has broken the small jets), kept2 (the purse and what the hold cost, a step ago), yard (the graveyard's places; yardOf: for which scene), amb (the ambush: {t, on, stage, hunter, big, guards,
   struck}), aimed (the telescope she has pointed), boxPaid (the black box is handed over), card (the license as filled in so far), full (all six places for pilots are taken)}. The game tells the session what
   happened (proTell, and proStep for the flight); it answers with what she says. Nothing is saved but the record and the settings */
async function proLoad(setsKept, full) {
	let rec = null; try { rec = await RG.load('prologue') } catch (e) {}
	if (window.RiftSectors) RiftSectors.hold([Pro.PLACE.star, Pro.PLACE.next].map(id => G.byId(id)));   /* (Voria and Ixarmos, by their names) */
	game.pro = {rec: Pro.sound(rec), S: null, V: null, sets: setsKept ? JSON.stringify(game.settings) : null, full, saving: Promise.resolve()};
	if (Q.get('ch') == '1') { game.pro.rec.ch = 1; const u = new URLSearchParams(location.search); u.delete('ch'); try { history.replaceState(null, '', location.pathname + '?' + u) } catch (e) {} }   /* (Start it again) */
}
/* the ports that Core Security keeps there: only the prologue has them */
const proPort = star => star.id == Pro.PLACE.star ? Object.assign({}, Pro.PLACE.port) : star.id == Pro.PLACE.next ? Object.assign({}, Pro.PLACE.depot) : undefined;
function proSave() {
	const q = game.pro, set = JSON.stringify(game.settings), rec = JSON.stringify(q.rec), L = [];
	if (q.kept !== rec) { q.kept = rec; L.push(['prologue', q.rec]) }
	if (q.sets != null && q.sets !== set) { q.sets = set; L.push([undefined, {settingsOnly: true, settings: game.settings}]) }
	if (L.length) q.saving = q.saving.then(() => Promise.all(L.map(([slot, v]) => RG.save(v, slot)))).catch(e => { if (!game.saveWarned) { game.saveWarned = true; say('Could not save: ' + e.message, '#f2a33a') } });
	return q.saving;
}
/* the keyboard: in the field for the name while she asks it, else the flight's */
function proFocus() { const i = $('proNameIn'); if (i && i.offsetParent && !game.phone) i.focus(); else hud.focus() }
/* what does an action on the device in hand: its key, button or touch control; a stick or a slider has a wording of its own */
/* (the touch controls are away while the map is open; the finger is not) */
const proHand = () => game.mapOpen && Tc.shown(game.settings.touch, game.touchAuto) ? 'touch' : inHand();
const PRO_TOUCH = {map: 'MAP', cruise: 'CRUISE', dock: 'DOCK', fa: 'FA', gear: 'GEAR', target: 'TARGET', missile: 'MSL', fire: 'FIRE', fire2: 'FIRE 2'};
function proKey(a) {
	const by = proHand(); if (by == 'touch' && PRO_TOUCH[a]) return PRO_TOUCH[a]; if (by == 'pad' && a == 'dock') return St.keyName('pad:0');   /* (padA) */
	const k = inKey(a); return k == tr('Unbound') ? proText('nokey') : k;
}
const proText = (id, fill) => Pw.text(id, {lang: I18.lang(), by: proHand(), key: proKey, fill: Object.assign({name: (game.pro && game.pro.rec.name) || Pw.text('nameless', {lang: I18.lang()}), place: game.star ? game.star.name : '', goal: proGoal() ? proGoal().name : '', gain: Math.abs(Math.round(game.pro && game.pro.gain || 0))}, fill)});
/* the system the lesson goes to, or null */
const proGoal = () => { const id = game.pro && Pro.bound(game.pro.S); return id ? G.byId(id) : null };
const proSimple = () => game.settings.controls.scheme == 'simple';
function proStart() {
	const q = game.pro; q.V = Pv.create({document, keys: on => RG.wantKeys(on), back: () => { if ($('ov').hidden) Port.isOpen() ? Port.focus() : hud.focus() },
		on: {name: v => { if (Pro.lesson(q.S)) { q.rec.name = Pro.nameOf(v); proTell('named', q.rec.name) } }, again: () => { Pro.again(q.S); Snd.cue('radio'); proShow(); q.V.repeat() }, skip: () => proSkip(), leave: () => proLeave()}});
	game.msgs = []; proBegin(q.rec.ch, true);
}
/* a chapter from its own fixed state (fixed), or straight on from the one before, with what was still being said (first) */
function proBegin(n, fixed, first) {
	const q = game.pro, at = Pro.chapter(n).start; Cr.make(game.P, {name: q.rec.name}); if (n == 10) q.rec.led = false;
	if (fixed) {
		proPurse(at); q.broke = false; if (Port.isOpen()) Port.close(); game.scope = null; game.mapOpen = false; game.radial = null; game.route = null; game.course = null; game.autoJumpAt = null; if (map) map.route = null; if (game.star.id != Pro.PLACE.star) enterSystem(G.byId(Pro.PLACE.star));
		fit = M.fit(ship); game.P.combat = C.refill(ship, {hull: 1}); arm(); launch(true); game.fuelU = at.fuel; game.nav = null; game.ap = null; game.vision = null; if (at.next || at.home) proJumpTo(at.next ? Pro.PLACE.next : Pro.PLACE.star); if (at.zone) proToZone(); if (at.yard) proToYard(0); game.msgs = []; if (at.hurt && !q.rec.led) { M.get(fit, 'rcs').hp *= Pro.AMBUSH.jets; game.pcs.hull = game.pcs.hullMax * Pro.AMBUSH.hull } if (at.docked) { q.S = null; docked() } }
	if (n == 11) proHandOver();
	q.S = Pro.begin(n, {simple: proSimple(), first, led: q.rec.led}); q.rec.ch = n; q.rec.top = Math.max(q.rec.top, n); proYardSet(); if (game.docked && !Port.isOpen()) openPort(); proNext(); persist();
}
/* what a chapter begun anew finds in the pilot's pockets: the school's money, an empty hold, no job, nothing signed, the market as it was,
   and only Voria seen. laden: the starport's lessons are behind the pilot: the goods bought, the job taken, the ship signed for.
   done: so is Ixarmos: the run paid, the hold empty, both systems known. box: the second job is taken; yard: and the black box aboard; handed: and handed over */
function proPurse({laden, done, box, yard, handed}) {
	const P = game.P, q = game.pro, home = G.byId(Pro.PLACE.star); P.wallet = {SU: Pro.TUNE.money}; P.cargo = {}; P.cost = {}; P.missions = []; P.markets = {}; q.signed = null; q.paid = q.boxPaid = false; q.gain = null; q.kept2 = null; delete P.explore;
	if (!laden && !done) return; X.seeAll(P, home); proSign();
	if (done) { const far = G.byId(Pro.PLACE.next); X.seeAll(P, far); P.wallet.SU += Pro.TUNE.run.pay; q.paid = true; if (box || handed) proTakeBox(); if (yard) { const m = proJob(); m.found = true; Ds.take(m) } return }
	proTake();
	const g = Pro.TUNE.good, n = Pro.TUNE.load; if (!Tr.buy(P, ship, E.market(home, game.day, {port: T.portsAt(home, game.day, proPort(home))[0], P}), g, n, game.day).ok) { P.cargo[g] = n; P.cost[g] = E.GOODS[g] }
}
/* in the other system at once, as a jump arrives there (a chapter begun, or a jump passed over) */
function proJumpTo(id) { const star = G.byId(id), d = T.dist(at(game.star), at(star)); game.jump = {leg: {kind: 'jump', star, d}, cost: T.jumpCost(d, ship.jump)}; arrive(); game.route = null; if (map) map.route = null }
/* ---- the school's port (Part 3): what port.js asks of it, and what is done there ---- */
const proHeld = () => (game.P.missions || []).some(m => m.id == Pro.TUNE.run.id);
const proRun = () => Pro.testRun(G.byId(Pro.PLACE.next), game.day, proText('run.text'), proText('run.need'));
function proSchool() {
	const q = game.pro, a = G.byId(Pro.PLACE.star), b = G.byId(Pro.PLACE.next);
	const far = game.star.id == b.id;
	return {text: id => proText(far && id == 'holder' ? 'holder.depot' : id, {n: Pro.TUNE.money}), board: () => Pv.board(proText, proRun(), proHeld(), Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), Pro.TUNE.run.days, far ? q.paid ? 'paid' : 'hand' : q.paid ? 'paid' : null, !far && q.S && q.S.ch > 6 ? {m: proBox(), taken: proHeldBox(), days: Pro.TUNE.box.days, paid: q.boxPaid} : null), desk: () => Pv.desk(proText, q.signed, q.S && q.S.ch == 11),
		may: act => { const no = q.S && Pro.may(q.S, act); if (no) { if (Pro.aside(q.S, 'later.' + no)) proShow(); Snd.cue('refused') } return !no },
		act: act => { if (act == 'proaccept') proTake(); else if (act == 'prosign') proSign(); else if (act == 'prohand') proHandIn(); else if (act == 'probox') proTakeBox(); else if (act == 'prolicense') { setTimeout(() => overlay('proCard'), 0); return /* (once the port has drawn itself anew: it takes the focus) */ } else return; Snd.cue('clearance') }};
}
function proTake() { if (!proHeld()) game.P.missions.push(proRun()) }
/* the second job (Part 5): the school's own distress mission */
const proHeldBox = () => (game.P.missions || []).some(m => m.id == Pro.TUNE.box.id);
const proBox = () => Pro.boxRun(G.byId(Pro.PLACE.star), game.day, proText('box.text'), {id: T.ORBITAL, name: st ? st.name : ''});
function proTakeBox() { if (!proHeldBox()) game.P.missions.push(proBox()) }
function proSign() { if (game.pro.signed == null) game.pro.signed = Math.floor(game.day) }
/* the test run handed in, and paid, in the school's money (once: q.paid) */
function proHandIn() { const q = game.pro, P = game.P; if (q.paid) return; P.missions = (P.missions || []).filter(m => m.id != Pro.TUNE.run.id); Tr.receive(P, Pro.TUNE.run.pay, 'SU', game.day); q.paid = true }
/* the black box off the pilot's hands, as any distress mission's is on docking; and enough of the school's money in the purse for whatever repair the ship needs ("it's on us") */
function proHandOver() {
	const q = game.pro, P = game.P; if (!q.boxPaid) { P.missions = (P.missions || []).filter(m => m.id != Pro.TUNE.box.id); Tr.receive(P, Pro.TUNE.box.pay, 'SU', game.day); q.boxPaid = true }
	P.wallet.SU = Math.max(P.wallet.SU || 0, proBill() + 100);
}
const proBill = () => Tr.repairCost(ship, fit, {currency: 'SU'}, game.day, game.P.combat && game.P.combat.hull != null ? game.P.combat.hull : 1);
/* what stands now, for prologue.js dock() */
const proMarket = () => E.market(game.star, game.day, {port: game.port, P: game.P});
const proWanted = () => { const m = proMarket(); return Object.keys(game.P.cargo || {}).filter(g => Tr.canSell(game.P, m, g) > 0) };
function proSees() {
	const q = game.pro, L = Pro.lesson(q.S), here = game.star.id;
	return {fuel: game.fuelU, cells: ship.cells, job: proHeld(), held: Tr.held(game.P), signed: q.signed != null, docked: game.docked, star: here, clear: !game.docked && !Sc.massLocked(scene, s.p), map: game.mapOpen, route: game.route && game.route.to, scope: !!game.scope,
		seen: scene.bodies.filter(b => b.kind == 'planet' && (game.docked || X.observed(game.P, here, b.name))).length, wanted: L && L.id == 'sell' && game.docked ? proWanted().length : 0, paid: q.paid,
		box: proHeldBox(), zone: !game.docked && !game.cruise.on && proInZone(), systems: !!game.systems, mended: !!q.broke && M.works(fit, 'rcs'),
		found: !!(proJob() || {}).found, yard: proAtYard(), boxed: ((proJob() || {}).aboard || 0) > 0, free: proHour() == 'hunt' && !shipLock(), cruise: game.cruise.on, near: !game.docked && !game.cruise.on && here == Pro.PLACE.star && !!st && len(sub(s.p, st.c)) < Pro.TUNE.yard.port,
		whole: q.S.ch == 11 && game.docked && proBill() < 0.005, heard: q.S.lines.length < 2 && q.S.idle >= Pro.secs(proText(Pro.shown(q.S)))};
}
/* what a sale made: the purse's gain less what the goods had cost */
function proSold() {
	const q = game.pro, P = game.P, L = Pro.lesson(q.S), now = {su: P.wallet.SU || 0, held: Tr.held(P), cost: Object.entries(P.cargo).reduce((t, [g, n]) => t + n * (P.cost[g] || 0), 0)}, was = q.kept2; q.kept2 = now;
	if (was && L && L.id == 'sell' && now.held < was.held) q.gain = (q.gain || 0) + now.su - was.su + now.cost - was.cost;
}
/* each step while docked: her lines go on, and the lesson is done when what it asks for stands */
function proDock(dt) {
	const q = game.pro; if (!q.S || !Pro.lesson(q.S)) return; Pro.step(q.S, dt, proText); proSold();
	for (const ev of Pro.dock(q.S, proSees())) proTell(ev, ev == 'sold' ? q.gain : undefined);
	proShow();
}
/* a lesson at the port passed over: done for the pilot, with the school's money */
function proDockSkip(L) {
	if (L.id == 'launch' || L.id == 'sortie') { Port.close(); launch(false); hud.focus(); proTell('launched'); return }
	if (['clear', 'route', 'jump', 'scope', 'worlds', 'home', 'tozone', 'still', 'moving', 'pair', 'drill', 'reboot', 'signal', 'reach', 'pulse', 'scoop'].includes(L.id)) { Port.close(); launch(L.id == 'clear'); hud.focus(); proSkip(); return }   /* (docked in between: out again first) */
	if (L.id == 'sell') { const P = game.P; for (const g of proWanted()) Tr.sell(P, proMarket(), g, Tr.canSell(P, proMarket(), g), game.day); openPortAgain(); proDock(0); if (Pro.lesson(game.pro.S) == L) proAfter(Pro.skip(game.pro.S)); return }
	const P = game.P, g = Pro.TUNE.good, n = Pro.TUNE.load - Tr.held(P);
	if (L.id == 'refuel') game.fuelU = ship.cells; else if (L.id == 'job') proTake(); else if (L.id == 'desk') proSign(); else if (L.id == 'handin') proHandIn(); else if (L.id == 'box') proTakeBox(); else if (L.id == 'mend') { M.repair(fit); P.combat = Object.assign(P.combat || {}, {hull: 1}) } else if (L.id == 'sign') { overlay('proCard'); return }
	else if (L.id == 'load' && n > 0 && !Tr.buy(P, ship, E.market(game.star, game.day, {port: game.port, P}), g, n, game.day).ok) { P.cargo[g] = (P.cargo[g] || 0) + n; P.cost[g] = E.GOODS[g] }   /* (the money gone: the school's own) */
	openPortAgain(); proAfter(Pro.skip(game.pro.S));
}
/* a new lesson, or the first: what it needs put there */
function proNext() {
	const q = game.pro, L = Pro.lesson(q.S); if (L && L.id == 'gates' && !q.S.gates) q.S.gates = Pro.lay(s.p, Fl.forward(s), R.basis(s.q).u, st ? st.c : null);
	if (L && L.id == 'tozone' && proZone()) game.nav = q.zone;
	if (L && (L.id == 'drill' || L.id == 'reboot') && !q.broke) proBreak();
	if (L && ((L.id == 'signal' && game.nav && game.nav.kind == 'zone') || L.id == 'flee' || L.id == 'haven') && st) game.nav = st;   /* (cruise assist would hold the ship at the zone it is in; and from the ambush it leads home) */
	if (L && L.id == 'haven') proAmbOff();
	q.line = null; proShow();
}
function proAfter(r) {
	if (!r) return; const q = game.pro; if (!r.done) { if (r.back) proNext(); else { Snd.cue('tick'); proShow() } return }
	if (r.id == 'reboot') M.repair(fit, 'rcs');   /* (a reboot leaves a tenth: the rest she puts right herself, and says so) */
	if (!r.over) { proNext(); return }
	const done = q.S.ch; Pro.reached(q.rec, done); if (done == 10) q.rec.tries = 0;
	if (done < Pro.BUILT) proBegin(done + 1, false, q.S.lines.map(x => x.id)); else { q.V.mark(null); persist() }
}
function proTell(ev, v) { const q = game.pro; if (q && q.S) proAfter(Pro.tell(q.S, ev, v)) }
/* a lesson passed over: what it would have left is put right */
function proSkip() {
	const q = game.pro, L = Pro.lesson(q.S); if (!L) return; if (game.docked) { proDockSkip(L); return }
	if (L.id == 'assist' && !s.fa) toggleFA();
	if (L.id == 'ask') { if (!st || len(sub(s.p, st.c)) > Atc.ATC.range * 0.9) launch(true); requestDock(); if (Pro.lesson(q.S) != L) return }   /* (Control gives the pad) */
	if (L.id == 'dock' || L.id == 'depot' || L.id == 'back') { game.scope = null; game.cruise = {on: false, v: 0, charge: 0}; docked(); return }
	if (L.id == 'clear') { launch(true); s.p = add(st.c, mul(st.axis, Pro.TUNE.out)); game.throttle = 0 }
	if (L.id == 'route') { const x = proGoal(), d = T.dist(at(game.star), at(x)); map.sel = x; map.info = null; map.route = game.route = {ok: true, legs: [{kind: 'jump', star: x, d}], jumps: 1, fuel: T.jumpCost(d, ship.jump), by: 'jumps', to: x.id, toStar: x} }
	if (L.id == 'jump' || L.id == 'home') { game.mapOpen = false; game.ap = null; const x = proGoal(); proJumpTo(x.id) }
	if (L.id == 'worlds') { for (const b of scene.bodies) if (b.kind == 'planet') X.observe(game.P, game.star, b.name) }
	if (L.id == 'tozone') proToZone();
	if (L.guns) proDronesOff();
	if (L.id == 'reboot') fit.reboot = 0;
	if (q.S.ch > 8 && proYardSkip(L)) return;
	proAfter(Pro.skip(q.S));
}
/* before its lesson a thing waits: she says so */
function proHolds(what) { const q = game.pro; if (!q || !q.S || !Pro.holds(q.S, what)) return false; if (Pro.aside(q.S, 'later.' + what)) proShow(); Snd.cue('refused'); return true }
/* a jump to where the lesson does not go: she says so */
function proAstray() {
	const q = game.pro; if (!q || !q.S || !Pro.lesson(q.S) || game.jump) return false; const to = Pro.bound(q.S), leg = nextLeg(); if (to === undefined || !leg || leg.star.id == to) return false;
	if (Pro.aside(q.S, to ? 'later.astray' : q.S.ch > 6 ? 'later.stay' : 'later.away')) proShow(); Snd.cue('refused'); return true;
}
/* the star map opened: close in on here and where the lesson goes, side by side; and what it says of the school's two ports */
function proMap() {
	map.held = x => proPort(x) ? {owner: proText('school'), port: 'Port: ' + (x.id == Pro.PLACE.star ? 'Bloom' : 'Trefoil outpost') + ' at ' + proPort(x).world} : null;
	const to = proGoal(); if (to && to.id != game.star.id) map.showBoth(game.star, to);
}
/* on the map the lesson's star is ringed, until the route there is plotted */
function proMapMark() {
	const q = game.pro, to = proGoal(), V = q.V, p = to && to.id != game.star.id && Pro.lesson(q.S) && $('ov').hidden && !(game.route && game.route.to == to.id) && map.where(to); if (!V) return; if (!p) { V.mark(null); return }
	V.mark(Object.assign(Pv.place({x: p[0], y: p[1], z: p[2], dx: p[0] - W / 2, dy: p[1] - Hh / 2, k: p[3]}, 0, W, Hh, map.top || 0), {text: to.name}));
}
/* the lower edge of her panel in flight, for what the HUD has under it at the right */
const proBelow = () => { const b = game.pro.V && game.pro.V.box; return b && !b.hidden && !touchShown() ? b.getBoundingClientRect().bottom + 8 : 0 };
function proStep(dt, input, r) {
	const q = game.pro; if (!q || !q.S || !Pro.lesson(q.S)) return;
	/* (a controller has no way to the panel's field: A sends what stands in it) */
	if (Pro.lesson(q.S).id == 'name' && RG.lastInput == 'pad') { const a = padButton(0); if (a && !q.a) { q.a = a; game.padAGear = true; q.rec.name = Pro.nameOf(q.V.typed()); proTell('named', q.rec.name); return } q.a = a }   /* (padAGear: letting it go asks for no docking) */
	q.S.simple = proSimple(); if (q.S.simple && Pro.lesson(q.S).full && s.fa) { proAfter(Pro.skip(q.S)); return }
	proZoneStep(); proYardStep(dt); if (!Pro.lesson(q.S)) return;
	const rel = Fl.relative(s, frameNear());
	for (const ev of Pro.fly(q.S, {w: s.w, v: len(rel.v), vmax: s.spec.vmax, strafe: input.strafe, fa: s.fa, p: s.p, auto: !!game.ap}, dt)) proTell(ev);
	for (const ev of Pro.dock(q.S, proSees())) proTell(ev); if (!Pro.lesson(q.S)) return;
	if (Pro.step(q.S, dt, proText)) proShow();
}
/* her panel as it stands: called when something changed, and each frame drawn (the device in hand, the screen's size) */
function proShow() {
	const q = game.pro, V = q.V, S = q.S, L = S && Pro.lesson(S); if (!V) return; const port = Port.isOpen(); if (!L || !$('ov').hidden || (game.radial && game.radial.touch)) { V.show(null); V.dock(null); return }   /* (touch's menu fills the middle of the screen: she would lie over some of it, and take the taps) */
	const id = Pro.shown(S), [n, of] = Pro.count(S), hs = game.settings.hud.size / 100, maps = game.mapOpen, tele = !!game.scope && !maps, small = !!((port || maps || touchShown()) && (W < 700 || Hh < 500)), ins = small ? safeInset() : {t: 0};
	if (q.line !== id) { q.line = id; Snd.cue('radio') }
	/* (at the right, clear of the messages, the crosshair and the target's card, and under the touch buttons there. On a phone: upright, under
	   the target's card; on its side, in the top left corner, over that card. Its buttons are in the menu there: no room for both) */
	const land = W > Hh, row = !small && touchShown() ? Math.max(0, ...touchLayout().buttons.filter(b => b.y < 60 && b.x > W / 2).map(b => b.y + b.h + 8)) : 0;
	const sz = small ? 12.5 : port ? 14 : 14 * Math.max(0.85, Math.min(1.5, hs)), wide = Math.round(small ? land ? Math.min(330, W / 2 - 90) : Math.min(W - 24, 420) : Math.max(280, Math.min(W * 0.31, 390 * Math.max(1, hs))));
	/* (the internal systems open at the right too: beside them, and in the other top corner where there is no room for both) */
	const list = game.systems && !small && !maps && !tele && !port ? 276 * hs : 0, room = W / 2 - 40 - 16 - list, corner = list > 0 && room < 280, width = list && !corner ? Math.min(wide, Math.round(room)) : wide;
	V.show({who: proText(id == 'last.1' ? 'harrow' : 'who'), tape: id == 'last.1', chapter: proText('chapter', {n: S.ch, name: proText('ch.' + Pro.chapter(S.ch).id)}), say: proText(id), tw: proText('task'), task: proText(proHush(L) ? 'flee.hush' : L.task, {n, of}), count: L.need.n || L.id == 'worlds' || of < 2 ? '' : proText('of', {n, of}),
		name: L.id == 'name' ? {label: proText('nameLabel'), max: Pro.TUNE.name, send: proText('send'), was: q.rec.name} : null, again: proText('again'), skip: proText(proLeads() ? 'lead' : 'skip'), leave: proText('leave'),
		clear: maps || tele, size: sz, port, solid: small || port || !!game.settings.a11y.contrast, small, coarse: proHand() == 'touch', width: tele && small && land ? Math.min(width, game.ds && game.ds.length ? W / 2 - 186 /* (beside the signal's line) */ : 270) : width, bottom: tele && !(small && !land) ? 16 : null, top: maps ? (map.top || 68) : tele ? (ins.t || 0) + 150 : small ? (ins.t || 0) + (land ? 10 : 68 + 118 * hs) : Math.max(34, row), left: tele && !small ? 16 : maps && land ? W - width - 16 : small ? land ? (ins.l || 0) + 10 : null : corner ? 16 : W - width - 16 - Math.round(list)});
	V.dock(port ? $('port') : null, has => Pro.ringAt(L, has, L.id == 'sell' ? proWanted()[0] : null)); if (port) V.mark(null);
}
/* each frame drawn: the panel, the ring about what is meant, and the gates (sixteen buoys on a hoop, their lamps amber, green once through) */
function proGateMesh() { const m = Me.box([Pro.TUNE.gate.r, 0, 0], [2.2, 2.2, 2.2], [0.8, 0.62, 0.3, 0.15]); for (let i = 1; i < 16; i++) { const a = i / 16 * 2 * Math.PI; m.add(Me.box([Math.cos(a) * Pro.TUNE.gate.r, Math.sin(a) * Pro.TUNE.gate.r, 0], [2.2, 2.2, 2.2], [0.8, 0.62, 0.3, 0.15])) } return m }
/* ---- the testing zone (Part 5): its place off Voria h, the four drones, and the drill ---- */
function proZone() {
	const q = game.pro; if (!q || !scene) return null; if (q.zoneOf === scene) return q.zone;
	const b = scene.bodies.find(x => x.name == Pro.TUNE.zone.world), F = b && game.fields.find(f => f.ring && f.body == b.name); q.zoneOf = scene;
	return q.zone = b ? Object.assign({kind: 'zone', name: proText('zone'), radius: 1}, (Z => ({Z, pos: Z.c}))(Pro.zone(b, F ? F.ring.ax : [0, 0, 1], scene.bodies[0].pos))) : null;
}
const proTargets = () => game.pro && game.pro.S && game.pro.S.ch > 7 && proZone() ? [proZone()] : [];
const proInZone = (d) => !!proZone() && len(sub(s.p, proZone().pos)) < (d || Pro.TUNE.zone.there);
/* at the zone's edge at once, the buoy ahead (its lesson passed over) */
function proToZone() { const z = proZone(); if (!z) return; game.scope = null; game.jump = null; game.ap = null; game.cruise = {on: false, v: 0, charge: 0}; game.throttle = 0; s.p = add(z.pos, mul(z.Z.f, -Pro.TUNE.zone.drop)); s.v = [0, 0, 0]; s.w = [0, 0, 0]; s.q = Sc.lookRotation(z.Z.f, z.Z.u); game.nav = z }
const proDrones = () => game.npcs.filter(n => n.drone && !n.cs.dead);
function proDronesOff() { game.npcs = game.npcs.filter(n => !n.drone); if (game.tgt && game.tgt.drone) game.tgt = null }
/* a drone: among the ships, so that it is targeted, shot at and seen on the scanner as one; nobody's, unarmed, flown by proZoneStep */
function proDroneOut(id, i) {
	const at = Pro.droneAt(proZone().Z, id, i, game.t), n = {id: 'pro' + game.visits++, role: 'drone', faction: null, ship: Pro.DRONE, ai: 'hold', drone: {id, i}, kind: 'ship', next: 0, foe: null, cargo: [], wanted: null};
	npcHull(n, at.p, Sc.lookRotation(at.f, proZone().Z.u)); npcWho(n); n.known = true; n.name = proText('drone'); n.pos = n.s.p; n.radius = n.s.radius; n.home = n.s.p; n.thr = 0; game.npcs.push(n);
}
function proZoneStep() {
	const q = game.pro, L = Pro.lesson(q.S); if (q.S.ch < 8) return;
	if (L.id == 'tozone' && game.cruise.charge > 0 && proZone()) game.nav = q.zone;   /* (whoever looked at other targets on the way: cruise ends at the zone all the same) */
	if (!L.guns) { if (proDrones().length) proDronesOff(); return }
	/* (docked in between, or far away and back: those not yet down are out again) */
	if (!game.cruise.on && proInZone(Pro.TUNE.zone.keep) && !proDrones().length) for (let i = q.S.got.length; i < Pro.DRONES[L.id]; i++) proDroneOut(L.id, i);
	for (const n of proDrones()) { const a = Pro.droneAt(proZone().Z, n.drone.id, n.drone.i, game.t); n.s.p = a.p; n.s.v = a.v; n.s.q = Sc.lookRotation(a.f, proZone().Z.u); n.pos = n.s.p }
	if (game.mode == 'analysis' && (RG.down('fire') || game.touch.fire != null) && Pro.aside(q.S, 'later.safe')) proShow();
}
function proDroneDown(n) {
	game.booms.push({pos: n.s.p.slice(), t: game.t, r: n.s.radius * 5, col: [1, 0.72, 0.4], life: 1.4}); Snd.cue('boom', 0.5, atOf(n.s.p, n.s.v));
	if (game.tgt == n) game.tgt = null; proTell('drone');
}
/* she breaks the small jets, as a hit would */
function proBreak() { const m = M.get(fit, 'rcs'); game.pro.broke = true; if (m) { m.hp = 0; moduleAlert(M.alertFor(m)) } }
const proBuoyMesh = () => { const m = Me.box([0, 0, 0], [9, 9, 5], [0.42, 0.45, 0.5, 0]); for (const [c, h, k] of [[[0, 0, 0], [2, 2, 26], [0.6, 0.62, 0.66, 0]], [[0, 0, 8], [10, 10, 1], [0.95, 0.6, 0.15, 0.2]], [[14, 0, 0], [5, 8, 0.5], [0.12, 0.16, 0.3, 0]], [[-14, 0, 0], [5, 8, 0.5], [0.12, 0.16, 0.3, 0]]]) m.add(Me.box(c, h, k)); return m };
/* (a barrel on a frame of three bars, white with an amber band; a dish at its nose) */
const proDroneMesh = () => { const m = Me.box([0, 0, 0], [1.5, 1.5, 3], [0.85, 0.86, 0.88, 0]); for (const [c, h, k] of [[[0, 0, 0.6], [1.7, 1.7, 0.7], [1, 0.55, 0.1, 0.25]], [[0, 0, -2], [4, 0.3, 0.7], [0.4, 0.43, 0.48, 0]], [[0, 0, -2], [0.3, 4, 0.7], [0.4, 0.43, 0.48, 0]], [[4, 0, -1.6], [0.35, 1.1, 1.6], [1, 0.55, 0.1, 0.1]], [[-4, 0, -1.6], [0.35, 1.1, 1.6], [1, 0.55, 0.1, 0.1]], [[0, 0, 3.4], [0.8, 0.8, 0.4], [0.3, 0.33, 0.38, 0]]]) m.add(Me.box(c, h, k)); return m };
/* its beacons (amber, one after the other round the square), the buoy, and the drones */
function proZoneDraw(items, sun, cam) {
	const z = proTargets()[0]; if (!z || game.scope) return; const Z = z.Z, still = reduceFlash(), far = len(sub(z.pos, cam.p)) > 4e5; if (far) return;
	const rot = mat3(Z.r, Z.f, Z.u) /* (its mast upright) */, light = norm(sub(sun.pos, z.pos)); [Z.c, ...Z.beacons].forEach((p, i) => {
		items.push({id: 'probuoy', pos: p, rot, light, amb: 0.2}); const k = still ? 0.8 : Math.max(0.25, 1 - ((game.t * 0.6 - i * 0.25) % 1 + 1) % 1);
		LAMPS.list.push({pos: add(p, mul(Z.u, 27)), radius: 3.5, col: i ? [1, 0.6, 0.15] : [0.9, 0.95, 1], alpha: i ? k : 0.9, min: 0.004, what: 'zone'}) });
	for (const n of game.cruise.on ? [] : proDrones()) { const B = R.basis(n.s.q); items.push({id: 'prodrone', pos: n.s.p, rot: mat3(B.r, B.u, B.f), light, amb: 0.3}); LAMPS.list.push({pos: add(n.s.p, mul(B.u, 4.6)), radius: 0.45, col: [1, 0.35, 0.2], alpha: 0.9, min: 0.0022, what: 'drone'}) }
}
/* ---- the graveyard and the ambush (Part 5, chapters 9 and 10): prologue.js yard, AMBUSH ---- */
/* its places (over Voria h, 60 km on from the zone), or null; whether the recorder calls: from chapter 9 on */
function proYard() { const q = game.pro; if (!q || !scene || !st || !proZone()) return null; if (q.yardOf !== scene) { q.yardOf = scene; q.yard = Pro.yard(proZone().Z, st.c) } return q.yard }
const proCalls = () => !!(game.pro.S && game.pro.S.ch > 8);
const proJob = () => (game.P.missions || []).find(m => m.id == Pro.TUNE.box.id) || null;
const proAtYard = () => !game.docked && !game.cruise.on && proCalls() && !!proYard() && len(sub(s.p, proYard().c)) < Pro.TUNE.yard.there;
/* a chapter begins: the hulks where they lie, the signal and its box as they stand, the ambush not begun. (Bare: nothing is left in them to
   scoop, or a hold of 3 t would be full before the box) */
function proYardSet() {
	const q = game.pro, Y = q.S.ch > 8 && q.S.ch < 11 ? proYard() : null, wreck = (w, name, more) => Object.assign({kind: 'wreck', id: 'pro:' + game.visits++, name, pos: w.p, radius: w.length / 2, length: w.length, rot: R.basis(Sc.lookRotation(w.f, w.u)), at: -1e9, made: 0, bare: true}, more);
	proAmbOff(); q.amb = null; q.aimed = null; game.cans = game.cans.filter(c => !c.take); game.wrecks = Y ? [...Y.hulks.map(w => wreck(w, proText('hulk'))), ...Y.cold.map((w, i) => wreck(w, proText('cold'), {rift: true, cold: i}))] : [];
	game.dsKey = null; dsHere();
}
/* beside the recorder (or `off` metres short of it), at rest, looking at the nearer of the two */
function proToYard(off) { const Y = proYard(); if (!Y) return; const f = norm(sub(off ? Y.c : Y.cold[0].p, off ? add(Y.c, mul(Y.h, off)) : Y.c)); game.scope = null; game.jump = null; game.ap = null; game.cruise = {on: false, v: 0, charge: 0}; game.throttle = 0; s.p = add(Y.c, mul(Y.h, off || 0)); s.v = [0, 0, 0]; s.w = [0, 0, 0]; s.q = Sc.lookRotation(f, Y.u) }
/* (until the two are awake the lesson keeps to itself what it is about: no task, no way home shown) */
const proHush = L => L.id == 'flee' && !['turn', 'hunt'].includes(proHour());
const proLeads = () => !!(game.pro.S && game.pro.S.ch == 10 && game.pro.rec.tries >= Pro.AMBUSH.led);
/* a lesson there passed over; true: all is done with it */
function proYardSkip(L) {
	const q = game.pro, m = proJob(), d = (game.ds || [])[0];
	if (q.S.ch == 10) { q.rec.led = true; proAmbOff(); while (Pro.lesson(q.S).id != 'pad') Pro.skip(q.S); game.scope = null; game.cruise = {on: false, v: 0, charge: 0}; docked(); return true }   /* (Control brings the pilot in) */
	if (m) m.found = true; if (L.id == 'signal') { game.scope = null; if (d) game.nav = d }
	if (L.id == 'reach' || (L.id != 'signal' && !proAtYard())) proToYard(4500);
	if (L.id == 'scoop' && m && !Ds.whole(m)) { Ds.take(m); game.cans = game.cans.filter(c => !c.take); proToYard(0); if (game.nav == d) game.nav = null }
	return false;
}
function proYardStep(dt) {
	const q = game.pro, L = Pro.lesson(q.S); if (q.S.ch < 9 || !proYard()) return;
	/* (the telescope opened: roughly the right way, about 20 degrees off; once for each time it is up) */
	if (L.id == 'signal' && game.scope && q.aimed !== game.scope) { q.aimed = game.scope; const d = norm(sub(proYard().c, s.p)), B = Tl.basis(d, game.scope.up); game.scope.f = norm(add(d, add(mul(B.r, 0.33), mul(B.u, 0.12)))) }
	/* (a hold full of something else: the box would never come aboard) */
	if (L.id == 'scoop' && proAtYard() && Tr.held(game.P) + 1 > ship.cargo) { const g = Object.keys(game.P.cargo).find(k => game.P.cargo[k] > 0); if (g) { if (--game.P.cargo[g] <= 0) { delete game.P.cargo[g]; delete game.P.cost[g] } if (Pro.aside(q.S, 'later.full')) proShow() } }
	if (q.S.ch == 10) proAmbStep(dt, L);
}
/* the ambush. Its clock runs from the recorder's first word (what she was still saying of the box comes before) */
const proHour = () => game.pro.amb && game.pro.amb.on ? Pro.hour(game.pro.amb.t) : null;
/* before they are awake the drive will not catch, and nobody says why */
function proCold() { const q = game.pro; if (!q || !q.S || q.S.ch != 10 || proHour() == 'hunt' || game.cruise.on || (Pro.lesson(q.S) || {}).id != 'flee') return false; say(proText('later.cold'), '#f2a33a'); Snd.cue('refused'); return true }
function proShip(o, p, q0) {
	const n = Object.assign({id: 'pro' + game.visits++, kind: 'ship', where: 'arrival', next: 0, foe: null, cargo: [], wanted: null, ai: 'attack', amb: true}, o);
	npcHull(n, p, q0); npcWho(n); n.known = true; n.pos = n.s.p; n.radius = n.s.radius; n.home = p.slice(); n.thr = 0; npcMesh(n); game.npcs.push(n); return n;
}
function proAmbOff() { if (game.tgt && game.tgt.amb) game.tgt = null; game.npcs = game.npcs.filter(n => !n.amb); game.shots = game.shots.filter(x => x.owner == 'me') }
function proAmbStep(dt, L) {
	const q = game.pro, A = Pro.AMBUSH, V = q.amb || (q.amb = {t: 0, on: false, stage: 'rest', hunter: null, big: null, guards: [], struck: false, hatch: false}); if (L.id == 'haven' || L.id == 'pad') return;
	if (!V.on) { V.on = q.S.lines.length > 0 && !q.S.lines.some(x => x.id == 'scooped'); if (!V.on) return }
	V.t += dt; const was = V.stage, now = V.stage = Pro.hour(V.t);
	if (now != 'hunt' && game.cruise.charge > 0) { game.cruise.charge = 0; proCold() }
	/* the two hulls are ships: their lamps, then their engines and the turn towards the pilot */
	if (now != 'rest' && !V.hunter) {
		const wake = (i, id) => { const w = game.wrecks.find(x => x.cold === i), hull = En.riftborn(S.hull(id)); game.wrecks = game.wrecks.filter(x => x != w); if (game.tgt == w) game.tgt = null; if (game.nav == w) game.nav = st; return proShip({role: 'riftborn', faction: 'riftborn', name: shortName('riftborn') + ' ' + hull.name, ship: i ? hull : Pro.chaser(hull, q.rec.tries), still: true}, proYard().cold[i].p.slice(), Sc.lookRotation(proYard().cold[i].f, proYard().u)) };
		V.hunter = wake(0, A.hunter); V.big = wake(1, A.big); Snd.cue('incoming');
	}
	if (now == 'turn' && was != 'turn') game.tgt = V.hunter;
	if (now == 'turn') for (const n of [V.hunter, V.big]) { n.thr = 0.4; const f = Fl.forward(n.s), to = norm(sub(s.p, n.s.p)); n.s.q = Sc.lookRotation(norm(add(mul(f, 1 - Math.min(1, 2 * dt)), mul(add(to, mul(proYard().u, 1e-3)), Math.min(1, 2 * dt)))), R.basis(n.s.q).u) }
	if (now != 'hunt') return;
	if (was != 'hunt') {
		/* the hunter is after the pilot and nobody else; the other has the school's patrol about it, out of cruise that moment, and they hold it */
		V.hunter.still = V.big.still = false; V.hunter.rival = ME; game.tgt = V.hunter; const g = S.hull(A.guard), mid = add(V.big.s.p, mul(proYard().h, 1300));
		V.guards = [-1, 1].map(k => { const p = add(mid, mul(proYard().u, 350 * k)), n = proShip({role: 'patrol', faction: null, name: proText('guard'), ship: g, school: true}, p, Sc.lookRotation(norm(sub(V.big.s.p, p)), proYard().u)); n.rival = V.big; game.booms.push({pos: p, t: game.t, r: n.s.radius * 3, col: [0.6, 0.75, 1], life: 1.2}); return n });
		V.big.rival = V.guards[0]; V.at = V.t;
	}
	for (const n of [V.big, ...V.guards]) { n.cs.hull = n.cs.hullMax; n.cs.shield = Math.max(n.cs.shield, n.cs.shieldMax * 0.3); if (!n.cs.dead) M.repair(n.cs.fit) }   /* (that fight lasts as long as the scene) */
	if (!V.struck && V.t - V.at > A.blow) {   /* its first shot goes home, whatever the pilot does: the repair at the port is a real one */
		V.struck = true; const m = M.get(fit, 'rcs'), pc = game.pcs; game.beams.push({a: V.hunter.s.p.slice(), b: s.p.slice(), kind: 'pulse', t: game.t}); if (m) m.hp = Math.min(m.hp, m.max * A.jets); pc.shield *= 0.5; pc.hull = Math.min(pc.hull, pc.hullMax * A.hull); pc.lastHit = game.t; game.hitAt = game.t; Snd.cue('hullHit');
	}
	for (const id of A.whole) { const m = M.get(fit, id); if (m) m.hp = Math.max(m.hp, m.max * A.keep) }   /* (what gets the pilot home) */
	if (L.id == 'flee' && !V.told && V.t - V.at > 7) { V.told = true; if (Pro.aside(q.S, 'flee.guard')) proShow() }
	if (L.id == 'flee' && !V.hatch && hatchOpen() && V.t - V.at > 10) { V.hatch = true; if (Pro.aside(q.S, 'flee.hatch')) proShow() }
	if (L.id == 'spool' && game.cruise.charge > 0 && !V.charged) { V.charged = true; if (Pro.aside(q.S, 'spool.charge')) proShow() }
}
/* whether a shot that has struck the pilot counts: not one of those meant for somebody else */
const proHits = pr => { const o = game.npcs.find(k => k.id == pr.owner); return !(o && o.amb && o != (game.pro.amb || {}).hunter) };
/* their lamps as they come on: seen from as far as they lie */
function proAmbDraw() {
	const V = game.pro.amb, h = proHour(); if (!V || !V.hunter || game.cruise.on || h == 'hunt' && V.t - V.at > 4) return; const A = Pro.AMBUSH, k = Math.min(1, (V.t - A.entry) / A.lamps), b = reduceFlash() ? 1 : 0.8 + 0.2 * Math.sin(game.t * 9);
	for (const n of [V.hunter, V.big]) for (const a of [-0.35, 0, 0.35]) LAMPS.list.push({pos: add(n.s.p, mul(R.basis(n.s.q).f, a * n.ship.length)), radius: 4, col: [0.72, 0.35, 1], alpha: k * b, min: 0.03, what: 'ambush'});
}
/* what is ringed: the signal, then the box */
function proYardMark(L) {
	const Y = game.pro.S.ch == 9 ? proYard() : null; if (!Y) return null; const c = L.id == 'scoop' && game.cans.find(x => x.take);
	return c ? {p: c.p, r: 6, name: proText('blackbox')} : L.id == 'reach' ? {p: Y.c, r: 400, name: proText('signal')} : null;
}
/* what is ringed there: the zone from afar, inside it the nearest drone */
function proZoneMark(L) {
	const z = proTargets()[0]; if (!z || !(L.id == 'tozone' || L.guns)) return null;
	const n = L.guns && !game.cruise.on && proDrones().sort((a, b) => len(sub(a.s.p, s.p)) - len(sub(b.s.p, s.p)))[0]; return n ? {p: n.s.p, r: 9, name: proText('drone')} : {p: z.pos, r: Pro.TUNE.zone.beacon, name: proText('zone')};
}
function proDraw(items, cam, sun) {
	const q = game.pro; if (!q || !q.S || !q.V) return; proShow();
	proZoneDraw(items, sun, cam); proAmbDraw(); const S = q.S, L = Pro.lesson(S), next = L && L.id == 'gates' ? Pro.gateNext(S) : null;
	for (const g of L && S.gates || []) {
		const r = cross(g.u, g.f), done = S.through.includes(g.n) || L.id != 'gates', col = done ? [0.35, 0.9, 0.55] : [1, 0.66, 0.2], al = g == next ? 1 : done ? 0.35 : 0.6;
		items.push({id: 'progate', pos: g.p, rot: mat3(r, g.u, g.f), light: norm(sub(sun.pos, g.p)), amb: 0.25});
		for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI; LAMPS.list.push({pos: add(g.p, add(mul(r, Math.cos(a) * g.r), mul(g.u, Math.sin(a) * g.r))), radius: 5, col, alpha: al, min: 0.0016, what: 'gate'}) }
	}
	const to = next ? {p: next.p, r: next.r, name: proText('gate', {n: next.n})} : L && ['ask', 'dock', 'depot', 'back', 'flee', 'spool', 'haven', 'pad'].includes(L.id) && st && !proHush(L) && (!game.ap || L.id == 'haven') ? {p: st.c, r: st.def.radius, name: proText(L.id == 'depot' ? 'depot' : 'port')} : L && (L.id == 'clear' || L.id == 'home' || L.id == 'tozone') && st && !game.cruise.on && !game.jump && Sc.massLocked(scene, s.p) ? {p: add(st.c, mul(st.axis, Pro.TUNE.out)), r: 200, name: proText('space')} : L ? proZoneMark(L) || proYardMark(L) : null;
	if (!to || !$('ov').hidden || game.mapOpen || game.radial || game.scope) { q.V.mark(null); return }
	const box = q.V.box.getBoundingClientRect(), at = Pv.place(project(cam, to.p), to.r, W, Hh, box.bottom); q.V.mark(Object.assign(at, {text: to.name + ' · ' + H.fmtDist(Math.max(0, len(sub(to.p, s.p))))}));
}
/* the ship lost: put back where the chapter begins, and nothing is held against anybody */
function proLost(how) { const q = game.pro; say('Ship destroyed: ' + how, '#e5484d'); Snd.cue('destroyed'); if (!q.S) return;
	if (q.S.ch == 10) { q.rec.tries++; proBegin(10, true); overlay('proLost'); return }   /* (the ambush: from the recorder's words again) */
	proBegin(q.S.ch, true, ['lost']) }
function proDocked() { Snd.cue('docked'); Snd.update({main: 0, rcs: 0, speed: 0, cruise: 0, strain: 0, conscious: true, docked: true}); proTell('docked'); if (game.pro.S && Pro.lesson(game.pro.S) && game.docked && !Port.isOpen()) openPort() }
function proLeave(pilots) { persist(); game.pro.saving.then(() => { const u = RiftChoice.url('rifthelm', 'rifthelm'); location.href = u + (pilots === true || Q.get('prologue') == 'pilots' ? (u.includes('?') ? '&' : '?') + 'pilots=1' : '') }) }   /* (back to where it was opened from) */
/* the pause menu's own buttons there (the panel's too, for a keyboard alone: Tab is a flight key) */
function proMenu(button, close) {
	const q = game.pro, on = Pro.lesson(q.S), p = document.createElement('p'); p.className = 'small'; p.id = 'proLeft'; p.textContent = proText('left'); $('ovBody').querySelector('h1').after(p);
	if (on) { button(proText('again'), () => { close(); Pro.again(q.S); proShow() }).id = 'proMenuAgain'; button(proText(proLeads() ? 'lead' : 'skip'), () => { close(); proSkip() }).id = 'proMenuSkip'; button(proText('restart'), () => { close(); proBegin(q.S.ch, true) }).id = 'proRestart' }
	button(proText('chapters'), () => overlay('proChapters')).id = 'proChapters'; button(proText('leaveAll'), () => proLeave()).id = 'proMenuLeave'; proShow();
}
/* the ship lost to the Riftborn: once more, a little easier; or, after a second time, brought in */
function proLostCard(body, button, close) {
	RG.pause(); proShow(); body.innerHTML = '<p class="build"></p><h1 id="ovT"></h1><p id="proLostText"></p><p class="small muted" id="proLostNote"></p>'; body.firstChild.textContent = proText('who'); $('ovT').textContent = proText('ch.ambush'); $('proLostText').textContent = proText('lost.10'); $('proLostNote').textContent = proText('lost.note');
	const b = button(proText('try'), close, true); b.id = 'proTry'; b.dataset.back = 1; b.focus(); if (proLeads()) button(proText('lead'), () => { close(); proSkip() }).id = 'proLead'; button(proText('leaveAll'), () => proLeave());
}
/* the chapters gone through, each to be played again from its start; finished once, all of them */
function proChapters(body, button, close) {
	const q = game.pro; RG.pause(); proShow(); body.innerHTML = '<p class="build"></p><h1 id="ovT"></h1><p class="small" id="proChText"></p><div class="org" id="proChList"></div>'; body.firstChild.textContent = proText('who'); $('ovT').textContent = proText('chapters'); $('proChText').textContent = proText('chapters.text');
	Pro.CHAPTERS.forEach((c, i) => { const b = document.createElement('button'), t = document.createElement('b'); t.textContent = proText('chapter', {n: i + 1, name: proText('ch.' + c.id)}); b.append(t); b.dataset.ch = i + 1; b.disabled = i + 1 > q.rec.top; if (b.disabled) b.style.opacity = 0.45; if (q.S && q.S.ch == i + 1) b.setAttribute('aria-current', 'true'); b.onclick = () => { close(); proBegin(i + 1, true) }; $('proChList').append(b) });
	const b = button(proText('back'), () => overlay('pause'), true); b.dataset.back = 1; (body.querySelector('[aria-current]') || b).focus();
}
/* chapter 11: the license is filled in (the new pilot's own card), then the last question, which is the game's choice of an origin, and home. Either can
   be gone back from; nothing is written before a power is chosen */
async function proCard() {
	const q = game.pro; RG.pause(); proShow();
	const shut = () => { $('ov').hidden = true; RG.resume(); if (Port.isOpen()) Port.focus() }, tidy = String(q.rec.name || '').replace(/[^\p{L}\p{N} '\-]/gu, '').trim();
	for (;;) {
		const c = await chooseCareer(null, {title: proText('license'), text: proText('card.text'), note: q.full ? proText('card.full') : '', name: q.card ? q.card.name : tidy, was: q.card, bad: proText('card.name'), go: proText('card.go'), back: proText('card.later')}); if (!c) { shut(); return }
		q.card = c; q.rec.name = Pro.nameOf(c.name);
		const i = await chooseOrigin(false, {title: proText('ch.license'), say: proText('from'), back: proText('from.back')}); if (i != null) { proHome(F.majors()[i]); return }
	}
}
/* a power chosen: the license is written down, she says goodbye while the page changes, and the ordinary game makes the pilot of it (start, doorMade) */
async function proHome(m) {
	const q = game.pro, was = JSON.stringify(q.rec), ov = $('ov'), body = $('ovBody'), btns = $('ovBtns'); let gone = false, bad = null; const c = q.card, bye = proText(q.rec.led ? 'bye.led' : 'bye', {power: m.name.replace(/^The /, '')});
	const card = (text, label, fn) => { body.innerHTML = '<p class="build"></p><h1 id="ovT"></h1><p id="proBye" role="status"></p>'; body.firstChild.textContent = proText('who'); $('ovT').textContent = proText('license'); $('proBye').textContent = text; btns.textContent = ''; const b = document.createElement('button'); b.className = 'primary'; b.id = 'proGo'; b.textContent = label; b.onclick = fn; btns.appendChild(b); ov.hidden = false; b.focus() };
	Pro.graduate(q.rec, {name: c.name, diff: c.diff, hardcore: c.hardcore, power: m.id});
	try { await q.saving; await RG.save(q.rec, 'prologue'); q.kept = JSON.stringify(q.rec); await RG.save({game: 'rifthelm'}, 'app').catch(() => {}) } catch (e) { bad = e }
	if (bad) { q.rec = Pro.sound(JSON.parse(was)); card(proText('bye.fail', {why: bad.message || String(bad)}), proText('bye.again'), () => proHome(m)); return }
	const go = () => { if (gone) return; gone = true; proLeave(q.full) }; card(bye + (q.full ? ' ' + proText('card.full') : ''), proText('bye.go'), go); Snd.cue('radio'); setTimeout(go, Pro.secs(bye) * 1000);
}
/* ---- the doors: the ordinary game's side of it. game.door: {rec: the record as it was when the page opened, first: nobody has had a pilot here nor opened the prologue} ---- */
async function doorLoad(gal) {
	let r = null; try { r = await RG.load('prologue') } catch (e) {}
	const rec = Pro.sound(r), D = game.door = {rec, first: !r && !gal.slots.some(Boolean) && !(gal.seq > 0)}; if (Pro.used(rec, gal.slots)) { rec.pend = null; await doorSave() } return D;   /* (the pilot was made and kept, and the page closed before the record said so) */
}
const doorSave = () => RG.save(game.door.rec, 'prologue').catch(() => {});
const doorHtml = () => Pro.open ? Pv.doorHtml(game.door.rec, Pro.door(game.door.rec)) : '';
/* off to the prologue; from: '' or 'pilots', the screen that Leave goes back to */
function doorOpen(from, again) { const u = new URLSearchParams(location.search); for (const k of ['power', 'port', 'ship', 'day', 'duel', 'orbit', 'spawn', 'pilots', 'game', 'name', 'diff', 'hardcore']) u.delete(k); u.set('prologue', from); if (again) u.set('ch', '1'); location.search = u.toString() }
/* a pilot is being made of the license: which, so that it is never made twice */
async function doorMaking(lic) { lic.id = game.pilotId; await doorSave() }
/* and once that pilot and the galaxy are kept, the license is used up */
function doorMade() { game.onSaved = () => { game.door.rec.pend = null; doorSave() }; persist() }
if (DEBUG) Object.assign(window.RiftDebug, {pro: {begin: (n, f) => proBegin(n, f !== false), tell: (e, v) => proTell(e, v), skip: () => proSkip(), text: (i, f) => proText(i, f), docked: () => docked(), lost: () => proLost('a test'), apart: () => apart()}});
function overlay(kind) {
	const ov = $('ov'), body = $('ovBody'), btns = $('ovBtns');
	const close = () => { ov.hidden = true; RG.resume(); if (Port.isOpen()) Port.focus(); else hud.focus() };   /* (0.9.23: back to the port when it's open) */
	btns.textContent = ''; game.ovKind = kind;
	const button = (label, fn, primary) => { const b = document.createElement('button'); b.textContent = label; if (primary) b.className = 'primary'; b.onclick = fn; btns.appendChild(b); return b }, home = b => { b.dataset.back = b.dataset.close = 1; return b };   /* (a controller's B and Start: padnav.js) */
	ov.hidden = false;   /* before pausing, so the pause handler sees the dialog is up */
	const o = owner(), where = game.star.name + (o ? ' · ' + o.name.replace(/^The /, '') : ' · ' + (game.pro ? proText('school') : 'unclaimed space'));
	if (kind == 'help' || kind == 'pause') {
		RG.pause();
		body.innerHTML = '<p class="build">' + BUILD.name + ' ' + BUILD.version + '</p><h1 id="ovT">' + esc(tr(kind == 'pause' ? 'Paused' : 'Controls')) + '</h1><p>' + esc(ship.name) + ' · ' + esc(where) + ' · day ' + Math.floor(game.day) + ' · fuel ' + cellsWord(game.fuelU) + '. ' + (R.kind == 'webgl' ? 'WebGL 2.' : 'Canvas 2D fallback.') + '</p>' + (kind == 'pause' ? storyPause() : '') + '<table>' + helpRows().map(([k, v]) => '<tr><td>' + esc(k) + '</td><td>' + esc(v) + '</td></tr>').join('') + '</table>' + (bigOn() ? BIGHELP.map(t => '<p class="small bighelp">' + esc(tr(t)) + '</p>').join('') + '<p class="small" hidden>' : '<p class="small">') + esc(tr('Mouse: the left button fires; with mouse flight on, point away from the centre to steer.')) + ' ' + esc(tr('Gamepad sticks: the left pitches and rolls, the right yaws and sets the throttle.')) + ' ' + esc(tr('Gamepad: the d-pad strafes (up and down are the vertical thrusters). A asks for docking; held half a second, it moves the landing gear.')) + ' ' + esc(tr('Gamepad: the camera button held opens the radial menu: point with the left stick, and let go. In a menu or a starport, the D-pad moves, A chooses, B goes back.')) + ' ' + esc(tr('Touch: the stick pitches and rolls, the YAW slider under it yaws, and THR sets the throttle. FIRE and FIRE 2 fire the primary and secondary guns, TARGET picks what is nearest the crosshair, and MENU opens the radial menu. Drag anywhere else to look around.')) + ' ' + esc(tr('Touch: the VERT slider beside the throttle works the vertical thrusters, and GEAR moves the landing gear.')) + '</p><p class="small">' + esc(tr('Landing: target a world you can land on and cruise to it, and you drop out above it. Below its Kármán line its gravity pulls, and flight assist holds you up. Lower the gear, let down on the vertical thrusters (strafe up and down), and touch down slowly on level ground.')) + '</p>' + (game.duel ? '' : Cw.HELP.map(([h, t]) => '<p class="small"><b>' + esc(tr(h)) + '.</b> ' + esc(tr(t, {k: inKey('navTarget'), b: inKey('breaker'), c: inKey('cruise')})) + '</p>').join(''));
		home(button(tr('Resume'), close, true)).focus();
		button(tr('Settings'), () => openSettings(() => overlay(kind)));
		/* (0.5.0) duels: their own page; nothing of the game is touched */
		if (game.pro) { proMenu(button, close); return }
		if (game.air) { button(tr('Leave the battle'), () => airQuit()); ov.hidden = false; return }
		if (game.duel) { if (!game.duel.net) button('Choose ship', () => overlay('duel')); button('Leave duels', () => { location.href = location.pathname }); ov.hidden = false; return }
		button(tr('Wing'), () => overlay('wing'));   /* (0.6.1) */
		if (!wingOn()) button('Duels', () => { persist(); setTimeout(() => { location.href = location.pathname + '?duel' }, 300) });
		if (!wingOn() && Pro.open) button(Pw.text('door.menu', {lang: I18.lang()}), () => { persist(); setTimeout(() => doorOpen('', false), 1300) }).id = 'playPrologue';
		if (!wingOn()) button(tr('Fly over a battle'), () => { persist(); setTimeout(() => { location.href = location.pathname + '?orbit' }, 300) });
		button(tr('Save to a file'), () => { persist(); setTimeout(() => RG.exportSave(['galaxy', ...galParts(), 'galaxy-rev', 'prologue', ...Array.from({length: Sv.SLOTS}, (_, i) => 'pilot-' + (i + 1)), ...Array.from({length: Sv.SLOTS}, (_, i) => 'merc-' + (i + 1))]), 1300) });   /* (0.5.5: the galaxy and every pilot; 0.9.15: and every mercenary) */
		button(tr('Load from a file'), () => RG.importSave().then(() => location.reload(), e => say(e.message, '#f2a33a')));
		/* (0.5.5) the pilots' screen (a new pilot, another pilot, or wiping the galaxy) */
		button(tr('Your pilot'), () => overlay('career'));
		button(tr('Pilots'), () => { if (wingOn()) { say('Leave the wing first (Wing)', '#f2a33a'); return } persist(); setTimeout(() => { location.search = pilotsUrl(true) }, 1300) });
		/* (0.9.15) the app's other game, Flashpoint (chooser.js), in the same galaxy */
		button(tr('Play Flashpoint'), () => { if (wingOn()) { say('Leave the wing first (Wing)', '#f2a33a'); return } persist(); setTimeout(() => RiftChoice.go(RG, 'flashpoint', 'rifthelm'), 1300) }).id = 'playFlashpoint';
	}
	if (kind == 'career') { RG.pause(); careerScreen(body, button, () => overlay('pause')) }
	if (kind == 'wing') { RG.pause(); wingScreen(body, button, close) }   /* (0.6.1) */
	if (kind == 'duel') duelPick(body, button, close);
	if (kind == 'air') airScreen(body, button, close);
	if (kind == 'airOver') airOver(body, button, close);
	if (kind == 'proChapters') proChapters(body, button, close);
	if (kind == 'proCard') { proCard(); return }
	if (kind == 'proLost') proLostCard(body, button, close);
	if (kind == 'duelOver') duelOver(body, button, close);
	if (kind == 'duelWait') duelNetWait(body, button, close);
	if (kind == 'duelEnd') duelNetEnd(body, button, close);
	ov.hidden = false;
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

start().catch(e => { console.error(e); const l = $('load'); if (l) l.textContent = '> could not start: ' + e.message });
})();
