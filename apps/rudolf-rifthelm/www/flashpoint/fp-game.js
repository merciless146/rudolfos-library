/* ===== Rifthelm: Flashpoint: a battle, played (docs/plan-flashpoint.md Stage A, items 2 to 4) =====
   Runs one battle on the page: the renderer (render.js) and the view (fp-view.js) on one canvas, the HUD (fp-hud.js)
   on another over it, the controls (fp-input.js), the sound (fp-sound.js), the battle itself (fp-battle.js) stepped
   thirty times a second. The player's aim: the camera's centre line decides what the sights are on, and the shot
   goes from the eye to it. The view over either shoulder, or first person, by the player's choice (kept). Recoil (Part 3b, item 1): each shot kicks the view up (40% less aiming down the sights),
   most of it settling back, and drifts it a little sideways; the sights' spread blooms with quick fire.
   run(opts) resolves when the battle ends ({S, left: false}) or is left ({S, left: true}).
   opts: {host (an element to fill), cols ({A, B}: {field, second, visor}), names ({A, B}: the powers' short names),
   battle (fp-battle.js make's options), tr, settings (0.9.0: Flashpoint's own, fp-settings.js), onSettings(section) (they
   changed: kept, and the language applied), osFlash() (Rudolf OS's reduced flashing), card (flashpoint.js's dialog), sky
   ({P (fp-sky.js place), day (the battle's start, the galaxy's day), W (its weather)}: 0.2.0)}
   (0.9.0) The pause menu: going on, the settings (the three pages of fp-settings.js, applied at once), or leaving. Presses
   (jump, reload, a weapon, a grenade, a bash) and a click of the trigger are kept until the battle's next step takes them:
   the battle steps 30 times a second, and a press seen in a frame between two steps was lost (the owner, 2026-12-17: firing
   and keys not working properly; at 60 frames a second, five presses in six were lost).
   (0.10.0, Part 4c) Team deathmatch in a confined place: its radio, its walls between the player and what they hear, the
   others' footsteps; and, in any battle, the next clone's fitting chosen on the respawn screen (opts.fits: their names; Part 1b,
   item 11).
   (0.14.0, Part 4b) Bulwark: its radio and sounds, the Riftborn's captions, and the quartermaster: at its console between waves, Use
   opens it (the battle waits): the fitting's modules one tier up for the mission, for Rift residue, and Ready to bring the next wave.
   (0.38.0, docs/plan-flashpoint-stage-d.md Part D4) A battle with other people (opts.net: {room (fp-room.js host() or guest()), tick(f):
   f called 30 times a second whatever the page does, rtt()}): the host's game steps the battle for everyone, a guest's draws its copy
   of it (room.copy, fp-net.js), and the player may be on either side: "ours" is me.side throughout. Nothing pauses it: the menu, the
   settings and the quartermaster lie over a battle that goes on, the soldier standing still; a page not in view goes on stepping by
   the room's clock. What a player asks of a mode goes to the host with their controls (orders), never straight to its rules.
   run() then resolves too when the room is gone ({S, left: false, gone: {why, text}}).
   (0.39.0) secs in run()'s answer: how long the player fought, themselves, on this computer's clock. The host's menu has the people in
   the battle, to remove one; the others' names can be hidden (the settings' HUD page); friendly fire is said to whoever did it.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const Sr = root.RiftFpStrike;   /* (0.25.0) */
const Ar = root.RiftFpArms;   /* (0.32.0: the Retro Carbine's rolling recoil) */
const Fs = root.RiftFpSettings, Dm = root.RiftFpDamage, Drp = root.RiftFpDrop, Sk = root.RiftFpSky, B = root.RiftFpBattle, Vw = root.RiftFpView, Vo = root.RiftFpVoice, Hd = root.RiftFpHud, In = root.RiftFpInput, Snd = root.RiftFpSound, Hl = root.RiftFpHalls, Rn = root.RiftRender;
/* (0.38.1) each key once: Bulwark's "lost" and a raid's "wave" were written here a second time and spoke for the others too, so a cannon
   lost was told as "The beacon is lost. Fall back.", and Bulwark's waves as a raid's (tests/flashpoint_words_t.js looks) */
const RADIO = {taken: 'The cannon is ours. Hold the ring.', lost: 'We\'ve lost the cannon. Take it back.', hit: 'A hit on their carrier: {p}% of its hull left.', struck: 'We\'re hit: {p}% of our hull left.',
	lead: 'We\'ve taken the lead.', behind: 'They\'ve taken the lead.', ten: 'Ten more and it\'s ours.', tenfoe: 'They\'re ten kills from winning.', minute: 'One minute left.', tie: 'All even: one more minute.', wonkills: 'That\'s it. The fight is ours.', lostkills: 'We\'ve lost this one. Fall back.', draw: 'All even. It stands as a draw.',
	/* (0.14.0) Bulwark's */
	wave: 'Wave {n} of {of}: the Riftborn are coming.', boss: 'The last wave: a Hivewalker is coming. Bring it down before it reaches the beacon.', carapace: 'A Carapace leads this wave: gatlings, slugs and blasts crack its plates.',
	held: 'Wave {n} held. Spend your residue at the quartermaster.', again: 'The seed is planted: we\'ve lost the wave. Regroup: it comes again ({left} more and the beacon is lost).', won: 'The beacon holds. The Riftborn are beaten back.',
	beaconlost: 'The beacon is lost. Fall back.', walker: 'A Hivewalker! It can\'t be stopped, only killed.', walkerdown: 'The Hivewalker is down!', planting: 'They\'re planting the seed at the beacon! Stop them!',
	surge: 'A keening from the tear: a Rift surge! They\'re running, and a Harrow comes with them.', pilfer: 'A Pilferer has taken something: stop it before it reaches the tear!', stolen: 'The Pilferer got away with it.', sentry: 'A sentry is down.',
	/* (0.35.0) the gates and the wall */
	gatehit: 'A Carapace is battering a gate!', gatedown: 'A gate is down: they can come through it.', breach: 'The wall is breached: they can come through it.', crash: 'The Hivewalker has smashed a gate!',
	mend: 'The gates and the wall can be repaired at the quartermaster.',
	planted: 'The seed is planted.', near: 'The seed is close to the beacon!', dropped: 'The seed is down: keep them from taking it up.', cracked: 'Its plates are cracked: hit it with everything.',
	/* (0.16.0) Dreadnought's, each side its own */
	arrived: 'The Dreadnought is at their cannon. The siege gun is firing.', atcannon: 'The Dreadnought has reached the cannon! Bring it down before the siege gun wrecks it!', siege: 'The cannon is hit: {n} more and it\'s gone.',
	phase: 'The convoy is through: phase {n}.', fallback: 'Fall back to the next line: phase {n}.', uplink: 'Uplink {b} is ours: the strike is charging.', uplinklost: 'They\'ve taken uplink {b}. Shut it down!',
	shut: 'Uplink {b} is shut.', uplinkshut: 'They\'ve shut uplink {b}. Take it back!', shieldup: 'Its shield is back up.', shieldback: 'Our shield is back up.',
	window: 'Its shield is down! Heavy weapons and charges on the hull, now!', shielddown: 'Our shield is down! Guard the Dreadnought!', charging: 'The orbital strike is {p}% charged.',
	strike: 'Orbital strike called! Get ready for the window.', strikecoming: 'An orbital strike is coming down on us!', hull: 'Its hull is at {p}%.', hullours: 'The Dreadnought\'s hull is at {p}%.',
	carrierkill: 'One of their carriers is down.', carrierlost: 'We\'ve lost a carrier: spawning behind the convoy.', carrierback: 'Our carrier is back in the convoy.',
	destroyed: 'The Dreadnought is down! It\'s burning!', dreadlost: 'We\'ve lost the Dreadnought.', cannonwrecked: 'Their cannon is wrecked. Well done.', cannonlost: 'The cannon is lost.',
	spentwon: 'They\'ve no one left. The road is ours.', spent: 'We\'re out of reinforcements.',
	/* (0.20.0) a colony's defence, each side its own */
	raidin: 'Raiders landing on the field! Hold the stockpile!', raidwave: 'Wave {n} of {of} coming down!', lastwave: 'Their last wave is landing! Hold on!', landed: 'Down. Go for the stockpile!',
	wavedown: 'Wave {n} is down. More coming.', loading: 'They\'re at the stockpile! Get them off it!', atstock: 'At the stockpile. Load it up!', loaded: 'They\'ve loaded {p}% of the stockpile!',
	loadedus: '{p}% loaded. Keep going!', heldout: 'They\'ve given up. The stockpile is safe.', driven: 'That\'s the last of them. The raid is driven off!', beaten: 'Pull out! We\'re beaten!',
	looted: 'They\'ve got away with the stockpile.', away: 'Loaded. We\'re away!',
	/* (0.21.0) a big raid's three points */
	ptours: '{pt} is ours.', ptlost: 'We\'ve lost {pt}!', ptgoing: 'They\'re taking {pt}!', ptnear: 'We\'re {p}% of the way to driving them off.', ptthem: 'They\'ve stripped {p}% of what they came for!',
	/* (0.25.0) the squad leaders' calls under an assault's orbit (fp-strike.js), each side its own */
	ostrike: 'Orbital strike marked. It lands in three seconds.', ostrikefoe: 'They\'ve called an orbital strike! Get out of the circle!', odrop: 'Supply drop on its way.',
	/* (0.26.0) the strafing runs, for the side holding the orbit */
	ostrafe: 'Strafing run on the marked line. Fighter inbound.', ostrafefoe: 'Fighter on a strafing run! Get off the line!',
	/* (Stage D, Part D8) people flying above, and the runs asked of them */
	opilots: 'We have pilots overhead. Mark a run, ready or not, and they may fly it.', oask: 'Pilots, we need a strafing run on my mark.', oaskdrop: 'Pilots, we need supplies on my mark.', oaskdread: 'Pilots, the strike is nearly charged. Line up and fire it early.',
	oflown: '{p} has the run. Inbound.', oflowndrop: '{p} has sent the supplies. Coming down.', oflowndread: '{p} has fired the strike! Get ready for the window.', oaskgone: 'No pilot could make that run.',
	/* (Stage D, Part D10) the turrets on the bunkers */
	gunours: 'A turret is ours.', gunfoe: 'They\'ve taken a turret!', gunlost: 'They\'ve turned one of our turrets on us!', gundown: 'One of our turrets is gone.', gunkill: 'One of their turrets is down.',
	theirs: 'Their carrier is down to {p}%.', ours: 'Our carrier is down to {p}%.', sunk: 'Their carrier is going down!', gone: 'Our carrier is lost.', time: 'Time. It\'s decided on the hulls.'};
/* the sky at the start of a battle: how dark the night is decides how far soldiers see unlit (fp-battle.js); and the battle's options
   with it, which a guest's copy is made from as the host's battle is */
function skyAt(SKY) { const wx0 = SKY ? Sk.wxAt(SKY.W, 0) : null, st0 = SKY ? Sk.at(SKY.P, SKY.day, 0, wx0) : null; return {wx0, st0, dark: st0 ? Math.max(0, Math.min(1, 1 - Math.max(st0.light.day * st0.light.shine, st0.light.moonlight * 0.6) * (1 - 0.4 * wx0.cloud))) : 0} }
const fieldOf = id => id ? Hl.field(id) || (root.RiftFpRoad && root.RiftFpRoad.field(id)) : null;
function battleOf(battle, SKY) { const q = skyAt(SKY), F = fieldOf(battle.field); return Object.assign({}, battle, SKY ? {wx: SKY.W, dark: F && !F.ROAD_FIELD ? 0 : q.dark, air: Math.max(0, Math.min(8, q.st0.sky.air || 0))} : {}) }
function run(o) {
	return new Promise(resolve => {
		const tr = o.tr, host = o.host; host.textContent = '';
		const NET = o.net || null, ROOM = NET && NET.room, N = ROOM && ROOM.role == 'guest' ? ROOM.copy : null;
		const gl = document.createElement('canvas'), hud = document.createElement('canvas'); gl.id = 'fpGL'; hud.id = 'fpHUD'; host.appendChild(gl); host.appendChild(hud);
		const spawnBox = document.createElement('div'); spawnBox.id = 'fpSpawn'; spawnBox.hidden = true; host.appendChild(spawnBox);
		const touch = document.createElement('div'); touch.id = 'fpTouch'; host.appendChild(touch); const topBox = document.createElement('div'); topBox.id = 'fpTop'; touch.appendChild(topBox); const TOPS = ['scores', 'pause', 'lamp', 'nv'];
		/* (0.2.0) the sky at the start (skyAt) */
		const SKY = o.sky, {wx0, st0, dark} = skyAt(SKY);
		const FS = o.settings, phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
		const lowP = () => Fs.lowPower(FS, phone), lite = () => R.software || lowP() || FS.graphics.quality == 'low', noFlash = () => Fs.reduceFlash(FS, o.osFlash ? o.osFlash() : false);
		const R = Rn.create(gl, {antialias: lowP() ? 'off' : FS.graphics.aa}), FIELD = fieldOf(o.battle.field), BWK = o.battle.mode == 'bulwark', DRD = o.battle.mode == 'dread', RAD = o.battle.mode == 'raid', TDM = o.battle.mode == 'tdm' || BWK || DRD || RAD, V = Vw.create(R, {cols: o.cols, field: FIELD, night: dark, lite: R.software || lowP() || FS.graphics.quality == 'low', palette: null}), S = N ? N.S : B.make(battleOf(o.battle, SKY)), me = B.player(S);
		if (NET && !N) ROOM.begin(S);
		/* (0.38.0) the player's side and the other; a colour-blind palette's first colour is one's own side's */
		const MY = me.side, FOE = MY == 'A' ? 'B' : 'A', palette = () => { const P = Fs.PALETTES[FS.a11y.palette]; return P ? {[MY]: P.A, [FOE]: P.B} : null }; if (palette()) V.setPalette(palette());
		const starList = SKY ? Sk.stars(SKY.P, lite() ? -5.6 : -6.3) : null, skyGlow = SKY ? Sk.glow(SKY.P) : null;
		let st = st0, wx = wx0, stT = 0, nv = false, lamp = dark > 0.6 && !(FIELD && !FIELD.ROAD_FIELD), flash = 0, nextBolt = 6 + Math.random() * 12;
		const IN = In.create(gl, {cfg: () => FS, onUnlock: () => { if (!S.over && !paused && !document.hidden && matchMedia('(pointer: fine)').matches) pause() }});
		/* (Stage D, Part D11) chat, in a battle with other people (fp-chat.js): the keys and the mouse while its line is open, a soft click for a line */
		const CH = NET && o.chat || null; if (CH) CH.battle = {typing: IN.typing, active: IN.active, cue: () => SND.click(), duck: k => SND.duck(k)};
		const SND = Snd.create({volume: c => Fs.vol(FS, c)});
		const H = {ctx: hud.getContext('2d'), tr, cols: {A: V.glow.A, B: V.glow.B}, names: o.names, opt: null};
		/* touch's buttons */
		const coarse = matchMedia('(pointer: coarse)').matches;
		for (const [k, label] of [['fire', 'Fire'], ['ads', 'Aim'], ['jump', 'Jump'], ['crouch', 'Crouch'], ['reload', 'Reload'], ['nade', 'Grenade'], ['bash', 'Bash'], ['use', 'Inject'], ['swap', 'Weapon'], ['scores', 'Scores'], ['pause', 'Pause'], ['lamp', 'Lamp'], ['nv', 'Night vision']]) {
			const b = document.createElement('button'); b.dataset.tb = k; b.textContent = tr(label); b.setAttribute('aria-label', tr(label)); (TOPS.includes(k) ? topBox : touch).appendChild(b); IN.button(b, k) }
		/* (0.32.0, Part 3d item 1) the fire mode's button, shown while the weapon in hand has two ways to fire */
		const modeB = document.createElement('button'); modeB.dataset.tb = 'mode'; modeB.textContent = tr('Mode'); modeB.setAttribute('aria-label', tr('Fire mode')); modeB.hidden = true; touch.appendChild(modeB); IN.button(modeB, 'mode');
		/* (0.25.0) under an assault's orbit, the squad leader's calls */
		if (S.calls) for (const [k, label, aria] of [['strike', 'Strike', 'Orbital strike'], ['drop', 'Drop', 'Supply drop'], ['strafe', 'Strafe', 'Strafing run']]) { const b = document.createElement('button'); b.dataset.tb = k; b.textContent = tr(label); b.setAttribute('aria-label', tr(aria)); topBox.appendChild(b); IN.button(b, k) }   /* (0.26.0: and the strafing run) */
		/* chat's button, while the room carries it: opened as the finger lifts, when a browser shows its keyboard */
		const chatB = document.createElement('button'); chatB.dataset.tb = 'chat'; chatB.textContent = tr('Chat'); chatB.setAttribute('aria-label', tr('Chat: write a line')); chatB.hidden = true; chatB.onclick = () => { if (CH) CH.open() }; touch.appendChild(chatB);
		/* and to talk, held, while voice is on (../voiceui.js): on the channel typed chat is on */
		const talkB = document.createElement('button'); talkB.dataset.tb = 'talk'; talkB.textContent = tr('TALK'); talkB.setAttribute('aria-label', tr('Hold to talk: {k}', {k: tr('TALK')})); talkB.hidden = true; touch.appendChild(talkB);
		talkB.onpointerdown = e => { e.preventDefault(); try { talkB.setPointerCapture(e.pointerId) } catch (x) {} if (CH) CH.hold(true); talkB.classList.add('on') }; talkB.onpointerup = talkB.onpointercancel = talkB.onlostpointercapture = () => { if (CH) CH.hold(false); talkB.classList.remove('on') }; talkB.oncontextmenu = e => e.preventDefault();
		/* (0.9.0) the touch controls: shown as chosen, their size, opacity and side */
		const touchLook = () => { const T = FS.touch; touch.hidden = T.show == 'off' || (T.show == 'auto' && !coarse); touch.style.opacity = T.opacity / 100; touch.style.zoom = T.size / 100; touch.classList.toggle('lh', T.left) };
		touchLook();
		/* the canvases at the screen's size; (0.9.0) the player's resolution, low quality's three quarters, low-power mode's 60% at
		   most, and automatic resolution's step. (0.19.2, the owner's report of 2026-12-19: soft even at 100%) On a graphics card
		   the GL canvas is the screen's own pixels and the scene is drawn at the resolution's share of them, then sharpened onto
		   it (render.js F.scale, F.sharpen), where the browser stretched a canvas capped at 1,600 pixels across; over 100%, drawn
		   larger and brought down. A software renderer keeps the small canvas, stretched (no pass it can afford) */
		let scale = 1, autoK = 1, topT = 0;
		const SHARP = {off: 0, low: 0.35, high: 0.8};
		const fit = () => { const dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight, res = Math.min(FS.graphics.res, lowP() ? 60 : 150) / 100, auto = FS.graphics.autoRes ? autoK : 1;
			hud.width = Math.round(w * dpr); hud.height = Math.round(h * dpr);
			if ((R.software && !/[?&]debug\b.*[?&]gpu\b|[?&]gpu\b.*[?&]debug\b/.test(location.search)) || R.kind != 'webgl') {   /* (the tests: ?debug&gpu, a software renderer taken as a card's) */ scale = Math.min(1, 1600 / (w * dpr)) * (R.software ? 0.6 : 1) * Math.min(1, res) * auto; gl.width = Math.round(w * dpr * scale); gl.height = Math.round(h * dpr * scale); V.tall = gl.height; V.scale = V.sharpen = undefined; return }
			const cw = Math.min(3840, Math.round(w * dpr)), ch = Math.round(cw * h / w); gl.width = cw; gl.height = ch;
			scale = Math.min(3840 / cw, res * (FS.graphics.quality == 'low' ? 0.75 : 1) * auto);
			const sp = FS.graphics.sharp || 'auto'; V.scale = Math.abs(scale - 1) < 0.01 ? 1 : scale; V.tall = ch * V.scale; V.sharpen = sp == 'auto' ? (scale < 0.99 ? Math.min(0.8, 0.2 + (1 - scale) * 1.2) : 0.2) : SHARP[sp] };
		fit(); addEventListener('resize', fit);
		const v0 = Fs.viewOf(FS), cam = {yaw: me.yaw, pitch: 0, ads: 0, side: v0.side, fp: v0.fp, kick: 0, fov: FS.graphics.fov};
		const g = {radio: [], spotted: {}, hurtFrom: [], hitAt: -9, bloom: 0, ads: false, moving: false, yaw: cam.yaw, scores: false, paused: false, nearDowned: false, hints: null, caps: [], fps: null};
		hudOpts();
		/* (0.9.0) the sounds' captions, where they come from (a kind at most every 1.5 s, or every so many: what goes on and on would push the rest off) */
		const capAt = {};
		const where = (x, z) => { const a = ((Math.atan2(x - me.x, z - me.z) - cam.yaw) % 6.2832 + 9.4248) % 6.2832 - 3.1416; return Math.abs(a) < 0.6 ? 'ahead' : Math.abs(a) > 2.5 ? 'behind' : a > 0 ? 'to the right' : 'to the left' };
		const cap = (kind, text, x, z, every) => { if (!FS.a11y.captions || (capAt[kind] || -9) > S.t - (every || 1.5)) return; capAt[kind] = S.t; g.caps.push({t: S.t, text: tr(text, x == null ? null : {d: tr(where(x, z))})}); if (g.caps.length > 3) g.caps.shift() };
		const keys = () => IN.last();
		/* (0.9.0) the keys named as they are bound (fp-settings.js) */
		const keyOf = a => { const k = Fs.keysOf(FS, a).find(Boolean); return k ? Fs.keyName(k, tr, true) : tr('Unbound') }, padName = a => { const p = Fs.padOf(FS, a); return p == null ? tr('Unbound') : Fs.keyName(p, tr, true) };
		const injName = d => d == 'pad' ? (Fs.padOf(FS, 'use') != null ? padName('use') : padName('reload')) : keyOf('use');
		g.hint = what => { const d = keys(); if (d == 'touch') return tr({revive: 'Hold Inject', repair: 'Hold Inject to repair', mend: 'Hold Inject to repair your suit', giveup: 'Hold Inject to give up', turret: 'Hold Inject to take the turret'}[what]);
			return tr({revive: 'Hold {k} to inject', repair: 'Hold {k} to repair', mend: 'Hold {k} to repair your suit', giveup: 'Hold {k} to give up', turret: 'Hold {k} to take the turret'}[what], {k: injName(d)}) };
		const AIM = RAD ? (o.battle.raiders >= 3 ? 'Hold the port\'s three points with the colony\'s militia: each held adds to our score, and at its goal the raid is driven off.' : 'Hold the stockpile with the colony\'s militia: every raider down, wave after wave, before they can load it.') : DRD ? (!!o.battle.attack == (MY == 'A') ? 'Escort the Dreadnought to their cannon: keep them off the uplinks, guard it when its shield is down.' : 'Hold the uplinks to call orbital strikes; when its shield is down, hit the Dreadnought\'s hull with heavy weapons and charges.') : BWK ? 'Keep the Riftborn from planting their seed at the beacon: six waves, the last a Hivewalker. Between waves, Use at the quartermaster\'s console.' : TDM ? 'Each enemy brought down is a point for your side: the first to 75 wins.' : 'Take the ring round the cannon and hold it: the cannon fires on their carrier.';
		const listed = (d, groups) => groups.map(acts => acts.map(a => (d == 'pad' ? padName(a) : keyOf(a)) + ': ' + tr(Fs.ACTIONS[a][0])).join(' · ')).concat([tr(AIM)]);
		/* (0.25.0) under an assault's orbit, a line for the squad leader's calls before the aim */
		const hintsFor = d => { const h = hintsFor0(d); if (S.calls && d != 'touch') h.splice(h.length - 1, 0, [['strike', 'Orbital strike'], ['drop', 'Supply drop'], ['strafe', 'Strafing run']].map(([a, n]) => (d == 'pad' ? padName(a) : keyOf(a)) + ': ' + tr(n)).join(' · ') + ' · ' + tr('on the point your sights are on')); return h };
		const hintsFor0 = d => d == 'pad' && Object.keys(FS.controls.pad).length ? listed('pad', [['fire', 'ads', 'jump', 'crouch', 'reload'], ['swap', 'nade', 'bash', 'sprint', 'view'], ['lamp', 'nv', 'scores', 'pause']])
			: d == 'keys' && Object.keys(FS.controls.keys).length ? listed('keys', [['forward', 'left', 'back', 'right', 'sprint', 'fire', 'ads'], ['crouch', 'jump', 'reload', 'swap', 'nade', 'use', 'bash'], ['shoulder', 'view', 'lamp', 'nv', 'scores']])
			: d == 'pad' ? ['Left stick: move · right stick: look · RT: fire · LT: aim', 'A: jump · B: crouch · X: reload (hold: inject) · Y: weapon · RB: grenade', 'LB: bash · D-pad up: lamp, down: night vision', AIM]
			: d == 'touch' ? [FS.touch.left ? 'Right: move · left: look · the buttons fire, aim, jump and more' : 'Left: move · right: look · the buttons fire, aim, jump and more', AIM]
			: ['W A S D: move · mouse: look · left button: fire · right: aim · Shift: sprint', 'C / Z: crouch · Space: jump · R: reload · Q: weapon · G: grenade · E: inject · V: shoulder · T: first person · Tab: scores', 'X: bash · L: lamp · N: night vision', AIM];
		/* the clone's choice, when terminated */
		let spawnPick = 'relay', fitPick = o.battle.fit || 0;
		const fits = o.fits && o.fits.length > 1 ? o.fits : [], escT = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
		/* (0.10.0) the fitting the next clone wears: 1, 2, 3 in a confined place, where the relay isn't chosen */
		const drawFits = () => !fits.length ? '' : '<p>' + tr('What your clone wears') + '</p>' + fits.map((f, i) => '<button data-fit="' + f.i + '" class="' + (fitPick == f.i ? 'on' : '') + '">' + (TDM && i < 3 ? (i + 1) + ' · ' : '') + escT(f.name) + '</button>').join('');
		const drawSpawn = () => { const fwd = S.ring.held == MY; if (RAD) { spawnBox.innerHTML = '<p>' + tr('Your clone comes back at the colony\'s buildings.') + '</p>'; return } if (DRD) { spawnBox.innerHTML = '<p>' + tr(S.dr.att == MY ? 'Your clone comes back at an escort carrier, or behind the convoy.' : 'Your clone comes back ahead of the convoy, while reinforcements last.') + '</p>'; return } if (BWK) { spawnBox.innerHTML = '<p>' + tr('Your clone comes back at the relay farthest from the Riftborn.') + '</p>'; return } if (TDM) { spawnBox.innerHTML = drawFits() || '<p>' + tr('Your clone comes back at the relay farthest from the enemy.') + '</p>'; return }
			spawnBox.innerHTML = drawFits() + '<p>' + tr('Where your clone comes back') + '</p><button data-sp="relay" class="' + (spawnPick == 'relay' ? 'on' : '') + '">1 · ' + tr(fwd ? 'The forward relay, at the cannon' : 'The base relay') + '</button><button data-sp="pod" class="' + (spawnPick == 'pod' ? 'on' : '') + '">2 · ' + tr('A drop pod, at the base') + '</button>' };
		spawnBox.onclick = e => { const b = e.target.closest('button[data-sp],button[data-fit]'); if (!b) return; if (b.dataset.fit != null) fitPick = +b.dataset.fit; else spawnPick = b.dataset.sp; drawSpawn(); SND.click() };
		/* pausing: the card with the settings, going on, or leaving (no pay; a loss for standing) */
		const shown = n => o.chat ? o.chat.shown(n) : n;   /* (rude names hidden, by the filter's checkbox) */
		let paused = false, done = false, fought = 0; g.crowd = 0;   /* (Part D7: how long enough people were in it while this player fought, for a Contraband drop) */
		let setUI = null;
		function pause() { if (paused || S.over) return; paused = true; g.paused = !NET; IN.setActive(false); pend = {}; menu(); addEventListener('keydown', pausedKey) }
		function menu() { if (setUI) { setUI.close(); setUI = null }
			o.card('<h1 id="ovT">' + tr(NET ? 'Menu' : 'Paused') + '</h1><p class="small">' + tr(NET ? 'The battle goes on while you\'re here: your soldier stands still.' : 'The battle waits while you\'re here.') + '</p>', [[tr('Go on'), resume, true, 'fpResume'], [tr('Settings'), settings, false, 'fpSettings']].concat(NET && !N && ROOM.list().length > 1 ? [[tr('Players'), players, false, 'fpPlayers']] : [], [[tr('Leave the battle'), leave, false, 'fpLeave']]));
			const b = document.getElementById('fpResume'); if (b) b.focus() }
		/* (0.39.0) the people in the host's battle: one may be removed, and cannot come back to this room */
		function players() { const L = ROOM.list().filter(p => p.id);
			o.card('<h1 id="ovT">' + escT(tr('Players')) + '</h1><p class="small">' + escT(tr('Someone removed cannot come back to this room.')) + '</p><div class="fp-slots" id="fpPeople">' + L.map(p => '<div class="fp-slot"><b>' + escT(FS.hud.people ? shown(p.name) : tr('Player {n}', {n: p.id + 1})) + '</b><span>' + escT(o.names[p.side] || '') + '</span><button data-out="' + p.id + '">' + escT(tr('Remove')) + '</button></div>').join('') + '</div>', [[tr('Back'), menu, true, 'fpPeopleBack']]);
			document.getElementById('fpPeople').onclick = e => { const b = e.target.closest('button[data-out]'); if (!b) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = tr('Remove: sure?'); return } ROOM.remove(+b.dataset.out); if (ROOM.list().length > 1) players(); else menu() };
			document.getElementById('fpPeopleBack').focus() }
		/* the settings, over the battle: each change applied at once (env.apply) and kept */
		function settings(tab) { o.card('<h1 id="ovT">' + tr('Settings') + '</h1><div id="fpSet"></div>', [[tr('Back'), menu, true, 'fpSetBack']]);
			setUI = Fs.open(document.getElementById('fpSet'), FS, {T: tr, tab: typeof tab == 'number' ? tab : 0, langs: o.langs ? o.langs() : null, osName: o.osLangName, unblock: n => { if (o.chat) o.chat.unblock(n) }, apply: a => { apply(a); if (o.onSettings) o.onSettings(a); if (a == 'lang' && setUI) { const t = setUI.tab; settings(t) } }}) }
		/* Esc: from the settings back to the menu, from the menu back to the battle (a key being bound takes Esc itself) */
		function pausedKey(e) { if (!paused || e.code != 'Escape' || e.repeat) return; e.preventDefault(); if (setUI) { if (!setUI.busy()) menu() } else resume() }
		function resume() { if (setUI) { setUI.close(); setUI = null } removeEventListener('keydown', pausedKey); o.hideCard(); paused = g.paused = false; IN.setActive(true); last = performance.now(); if (matchMedia('(pointer: fine)').matches) IN.lock() }
		/* (0.9.0) a change of the settings in the battle */
		function apply(a) {
			if (a == 'controls') { IN.config(); const v = Fs.viewOf(FS); cam.side = v.side; cam.fp = v.fp; g.hints = null }
			if (a == 'graphics') { cam.fov = FS.graphics.fov; V.lite = lite(); V.fallKind = null; autoK = 1; fit() }
			if (a == 'touch') touchLook();
			if (a == 'hud' || a == 'a11y') hudOpts();
			if (a == 'a11y') { V.setPalette(palette()); H.cols = {A: V.glow.A, B: V.glow.B} }
			if (a == 'audio' && SND.weather && wx) SND.weather(wx.fall, wx.wind, wx.fallK || 0) }
		function hudOpts() { H.opt = Object.assign({}, FS.hud, {contrast: FS.a11y.contrast, noFlash: noFlash()}); g.scale = FS.hud.size / 100; hud.style.opacity = FS.hud.opacity / 100; V.noFlash = noFlash() }
		/* (0.14.0) the quartermaster: the fitting's modules, each one tier up for its price in residue; Ready; Back. The battle waits */
		const QMN = {frame: 'Frame', core: 'Core', internal: 'Internal', utility: 'Utility', mount: 'Weapon'};
		function qm() { if (paused || S.over) return; paused = true; g.paused = !NET; qmOpen = true; IN.setActive(false); pend = {}; addEventListener('keydown', qmKey); qmCard() }
		let qmOpen = false, qmWas = '';
		/* (0.38.0) in a room, what is bought and mended is the host's to say: the card drawn again once it has */
		const qmNow = () => JSON.stringify([Math.floor(me.res), me.fitting, me.sentryTier, (S.bw.walls || []).map(w => [Math.ceil(w.hp), w.broken])]), order = x => { (pend.orders || (pend.orders = [])).push(x) };
		function qmCard() { if (NET) qmWas = qmNow(); const G = root.RiftFpGear, list = B.Bw.offers(me), name = id => { const it = G && G.byId(id); return it ? tr(it.name) : id };
			/* (0.35.0) the gates and the wall to mend first: as much as the residue pays for, a residue for each 50 points */
			const mend = B.Bw.repairs ? B.Bw.repairs(S) : [], mendRows = mend.map(w => '<button class="fp-mend" data-wall="' + escT(w.id) + '"' + (me.res < 1 ? ' disabled' : '') + '><b>' + escT(tr('Repair: {w}', {w: tr(w.name)})) + '</b> <span>' + escT(w.broken ? tr('broken') : tr('{h} of {m}', {h: Math.ceil(w.hp), m: w.max})) + '</span> <span class="pay">' + Math.min(w.cost, Math.floor(me.res)) + (me.res < w.cost ? ' / ' + w.cost : '') + '</span></button>').join('');
			o.card('<h1 id="ovT">' + tr('Quartermaster') + '</h1><p class="small">' + tr('Rift residue: {n}. What you buy here is for this mission only.', {n: Math.floor(me.res)}) + '</p><div class="fp-qm" id="fpQm">' + mendRows
				+ list.map(x => '<button data-slot="' + escT(x.slot) + '"' + (x.cost > me.res ? ' disabled' : '') + '><b>' + escT(x.slot == 'sentry' ? tr('Sentry turret') : name(x.id)) + '</b> <span>' + escT(x.slot == 'sentry' ? (x.tier ? tr('Sentry {n}', {n: x.tier}) + ' → ' + tr('Sentry {n}', {n: x.to}) : tr('for the support frame: set down with Use')) : tr(QMN[x.slot.split('.')[0]]) + ' · ' + tr(G.TIERS[x.tier].name) + ' → ' + tr(G.TIERS[x.to].name)) + '</span> <span class="pay">' + x.cost + '</span></button>').join('')
				+ (list.length ? '' : '<p class="small">' + tr('Everything you wear is Prototype already.') + '</p>') + '</div>',
				[[tr('Ready: bring the next wave'), () => { if (NET) order({k: 'ready'}); else S.bw.ready[me.id] = true; qmClose() }, true, 'fpReady'], [tr('Back'), qmClose, false, 'fpQmBack']]);
			const box = document.getElementById('fpQm'); if (box) box.onclick = e => { const m = e.target.closest('button[data-wall]'); if (m && !m.disabled) { if (NET) { order({k: 'mend', id: m.dataset.wall}); SND.click() } else if (B.Bw.repair(S, me, m.dataset.wall, S.api)) { SND.click(); qmCard() } return } const b = e.target.closest('button[data-slot]'); if (!b || b.disabled) return; if (NET) { order({k: 'buy', slot: b.dataset.slot}); SND.click() } else if (B.Bw.buy(S, me, b.dataset.slot, S.api)) { SND.click(); qmCard() } };
			const f = document.getElementById('fpReady'); if (f) f.focus() }
		function qmKey(e) { if (e.code == 'Escape' && !e.repeat) { e.preventDefault(); qmClose() } }
		function qmClose() { qmOpen = false; removeEventListener('keydown', qmKey); o.hideCard(); paused = g.paused = false; IN.setActive(true); last = performance.now(); if (matchMedia('(pointer: fine)').matches) IN.lock() }
		g.useKey = () => injName(keys());
		/* (0.19.1) the input readout (F8): the input module's lines, with how the mercenary is moving */
		g.readout = () => { const r = IN.readout(); if (!r) return null; const me = B.player(S); return me ? r.slice(0, 3).concat(['moving ' + Math.hypot(me.vx, me.vz).toFixed(1) + ' m/s · ' + me.state + (me.onGround ? '' : ' · in the air')], r.slice(3)) : r };
		g.nearQm = () => BWK && S.bw.phase == 'break' && me.state == 'alive' && Math.hypot(me.x - S.F.QM.x, me.z - (S.F.QM.z - 1.5)) < 3;
		function leave() { const b = document.getElementById('fpLeave'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = tr(NET && !N ? 'Leave: the battle ends for everyone?' : 'Leave: no pay, and a loss for your standing?'); return } o.hideCard(); finish(true) }
		function finish(left, gone) { if (done) return; done = true; if (NET) NET.tick(null); if (paused) o.hideCard(); removeEventListener('keydown', qmKey); if (setUI) setUI.close(); removeEventListener('keydown', pausedKey); IN.destroy(); SND.quiet(); removeEventListener('resize', fit); try { R.clear() } catch (e) {} if (CH) CH.battle = null; resolve(Object.assign({S, left, secs: fought, crowd: g.crowd}, gone ? {gone} : null)) }
		/* sounds and the HUD's marks from the battle's events */
		let seq = 0, lastHurt = -9, stepT = 0;
		/* (0.8.0, Part 2b item 5) the voices: who says what (fp-voice.js), played from where they are; a call captioned on the radio's
		   lines with its caller's name */
		const DV = Vo.director(Math.random), unit = id => B.byId(S, id);
		/* (0.39.0) what someone is called here: a person's name only where the player wants to see them */
		const who = g.who = u => !u.bot && u.id != me.id && !FS.hud.people ? tr('Player {n}', {n: u.id}) : !u.bot && u.id != me.id ? shown(u.name) : u.name;
		function speak(list) { for (const q of list) { const pan = q.d > 0 ? panOf(q.x, q.z) : 0; g.said = (g.said || 0) + 1; g.lastSaid = q;
			if (q.tone == 'shield') { const u = unit(q.id); SND.shield(q.d, pan, u ? u.sh / (u.suit.sh || 1) : 0); continue }
			SND.voice(q, pan); if (q.set == 'taken') g.caller = unit(q.id) ? who(unit(q.id)) : null; if (q.text) { const u = unit(q.id); g.radio.push({t: S.t, text: (u ? who(u) + ': ' : '') + tr(q.text, q.v)}); if (g.radio.length > 12) g.radio.shift() } } }
		const dist = e => Math.hypot((e.x == null ? me.x : e.x) - me.x, (e.z == null ? me.z : e.z) - me.z);
		const panOf = (x, z) => { const a = Math.atan2(x - me.x, z - me.z) - cam.yaw; return Math.sin(a) };
		/* (0.10.0, Part 4c item 5) whether something solid stands between the player's ears and what's heard, in a confined place */
		const walled = q => { if (!S.F.CLOSE) return false; const u = q.id != null ? unit(q.id) : null, x = q.x != null ? q.x : u ? u.x : null, z = q.z != null ? q.z : u ? u.z : null; if (x == null || u == me) return false; return !!S.F.blocked(me.x, me.y + B.eyeH(me), me.z, x, (q.y != null ? q.y + 0.3 : u ? u.y + 1.3 : me.y + 1.3), z) };
		/* the others' feet, within 14 m: one at a time, the nearest's */
		function feet() { if (!S.F.CLOSE || me.state != 'alive') return; let best = null, bd = 14; for (const u of S.units) { if (u == me || u.state != 'alive') continue; const n = Math.floor(u.walk / Math.PI); if (u.stepN == null) u.stepN = n; if (n == u.stepN) continue; u.stepN = n; if (u.crouch || Math.hypot(u.vx, u.vz) < 2.5) continue; const d = Math.hypot(u.x - me.x, (u.y - me.y) * 2, u.z - me.z); if (d < bd) { bd = d; best = u } }
			if (best) { SND.behind(walled({id: best.id})); SND.footfall(bd, panOf(best.x, best.z)); SND.behind(false); if (best.side != me.side) cap('feet', 'Footsteps {d}', best.x, best.z) } }
		function events() { SND.behind(false); feet();
			for (const e of S.events) { if (e.n <= seq) continue; seq = e.n; if (NET && S.t - e.t > 1.5) continue;   /* (what went on while the page was not in view) */ SND.behind(e.type != 'down' && walled(e));
				speak(DV.on(S, e, me));
				if (e.type == 'shot') { const mine = e.id == me.id; if (mine) { const W = B.WEAPONS[e.w], k = (g.ads ? 0.6 : 1) * (W.charge ? 0.4 + 0.6 * e.k : 1) * (W.modes && B.modeOf(me, e.w) == 'semi' ? W.semi.kick : 1); if (W.charge) g.charged1 = true;
						/* (0.32.0, Part 3d item 4) a rolling recoil: the kick let into the view as fp-arms.js rollAt has it, frame by frame (g.rolls) */
						if (W.roll) { (g.rolls || (g.rolls = [])).push({t: S.t, w: e.w, a: W.kick * k, was: 0}); if (g.rolls.length > 8) g.rolls.shift() } else { cam.pitch += W.kick * k * 0.35; cam.kick += W.kick * k * 0.65 } cam.yaw += (S.R() - 0.5) * W.drift * 2 * k; g.bloom = Math.min(1, g.bloom + W.bloom) } SND.shot(e.w, mine ? 0 : dist(e), mine ? 0 : panOf(e.x, e.z), mine, e.k); if (!mine && dist(e) < 150) cap('shot', 'Gunfire {d}', e.x, e.z) }
				else if (e.type == 'hit') { if (e.by == me.id && !(S.ff && (unit(e.id) || {}).side == MY)) { g.hitAt = S.t; g.hitHead = e.head; SND.hit(e.head) } if (e.id == me.id) { const a = B.byId(S, e.by) || (e.fx != null ? {x: e.fx, z: e.fz} : null); if (a) g.hurtFrom.push({t: S.t, x: a.x, z: a.z}); if (g.hurtFrom.length > 8) g.hurtFrom.shift() } }
				else if (e.type == 'struck') { if (e.id == me.id && e.loss > 0) SND.hurt() }
				else if (e.type == 'bash') { SND.bash(e.id == me.id ? 0 : dist(unit(e.id) || me), 0); if (e.id == me.id && !FS.a11y.motion) cam.kick += 0.02 }
				else if (e.type == 'bashed') SND.thud(e.by == me.id || e.id == me.id ? 0 : dist(e), panOf(e.x, e.z))
				else if (e.type == 'jump' && e.id == me.id) { if (Dm.works(me, 'jets')) SND.jets() }
				else if (e.type == 'down') { if (e.id == me.id) { SND.down(); spawnPick = 'relay' } else if (e.by == me.id) SND.hit(true) }
				else if (e.type == 'execute') { if (e.id == me.id) SND.down() }
				else if (e.type == 'boom') { SND.boom(dist(e), panOf(e.x, e.z)); cap('boom', 'Explosion {d}', e.x, e.z) }
				else if (e.type == 'cannon') { SND.pulse(Math.hypot(me.x, me.z)); cap('cannon', 'The cannon fires') }
				else if (e.type == 'ring') SND.ring(e.held == MY);
				else if (e.type == 'lead') { SND.ring(e.side == MY) }
				else if (e.type == 'phasein') { if (e.id == me.id) SND.phase() }
				/* (0.38.0) people coming and going */
				else if (e.type == 'joined') { const u = unit(e.id); if (e.id == me.id) cam.yaw = me.yaw; else note(tr(u && u.side == MY ? '{n} has joined your side.' : '{n} has joined the enemy.', {n: u ? who(u) : e.name})) }
				else if (e.type == 'leftseat') note(tr('{n} has left: a bot takes their place.', {n: who({id: e.id, name: e.name, bot: false})}));
				/* (0.39.0) friendly fire */
				else if (e.type == 'friendly') { const u = unit(e.id), k = unit(e.by); if (e.by == me.id) { SND.click(); note(tr('Friendly fire: you brought down {n}. A fine of {f} SU.', {n: u ? who(u) : '', f: B.FINE})) } else if (e.id == me.id && k) note(tr('Friendly fire: {n} brought you down.', {n: who(k)})) }
				else if (e.type == 'pod') { if (dist(e) < 60) setTimeout(() => { SND.pod(dist(e), panOf(e.x, e.z)); cap('pod', 'A drop pod lands {d}', e.x, e.z) }, 3600) }
				else if (e.type == 'injstart' && e.id == me.id) SND.inject();
				else if (e.type == 'revive' && (e.by == me.id || e.id == me.id)) SND.revived();
				else if (e.type == 'reload' && e.id == me.id) SND.reload(e.w, e);
				/* (0.32.0, Part 3d items 10 to 15) the Retro Carbine's: the charging handle, the selector, the disconnector, the hammer on nothing */
				else if (e.type == 'rack' && e.id == me.id) SND.rack();
				else if (e.type == 'mode' && e.id == me.id) { SND.selector(); g.modeAt = S.t }
				else if (e.type == 'reset' && e.id == me.id) SND.reset();
				else if (e.type == 'dry' && e.id == me.id) SND.dry();
				else if (e.type == 'round' && e.id == me.id) SND.round(e.w);
				else if (e.type == 'bounce') { if (e.w) SND.clink(dist(e), panOf(e.x, e.z)); else SND.land(dist(e), panOf(e.x, e.z), e.v || 0); if (dist(e) < 25) cap('bounce', 'A grenade lands {d}', e.x, e.z) }   /* (0.29.0: a launched grenade, not yet armed, bouncing) */   /* (0.28.0: a shell in through the breech; the action shut) */
				/* (Stage D, Part D10) a weapon changed; a grenade thrown and a ledge climbed, one's own or near by */
				else if (e.type == 'swap' && e.id == me.id) SND.swap((B.WEAPONS[e.w] || {}).mount);
				else if (e.type == 'throw' || e.type == 'mantle') { const u = unit(e.id), own = e.id == me.id, d = own ? 0 : u ? dist(u) : 99, p = own || !u ? 0 : panOf(u.x, u.z); if (d < 20) { if (e.type == 'throw') SND.toss(d, p, own); else SND.climb(d, p) } }
				else if (e.type == 'loaded' && e.id == me.id) SND.shut();
				else if (e.type == 'charged' && e.id == me.id) SND.blip();
				else if ((e.type == 'locking' || e.type == 'locked') && e.id == me.id) SND.lock(e.type == 'locked');   /* (Stage D, Part D10: the rocket tube's lock; the HUD says it in words) */
				else if (e.type == 'coiled') { if (e.id == me.id || dist(e) < 70) { SND.coiled(e.id == me.id ? 0 : dist(e), e.id == me.id ? 0 : panOf(e.x, e.z)); if (e.id != me.id) cap('coiled', 'A neutron lancer is charged {d}', e.x, e.z) } }   /* (0.30.0: a neutron lancer charged, heard near by) */
				else if (e.type == 'surge' && e.id == me.id) { SND.surge(); if (!FS.a11y.motion) cam.kick += 0.05; g.charged1 = true }
				else if (e.type == 'vent' && e.id == me.id) SND.vent(B.WEAPONS.capacitor.heat.vent);
				else if (e.type == 'stockout' && e.id == me.id) { g.radio.push({t: S.t, text: tr('Your stock has run out: this clone wears Standard gear.')}); SND.radio() }
				else if (e.type == 'broke' && e.id == me.id) SND.broke();
				else if (e.type == 'mended' && e.id == me.id) SND.mended();
				else if (e.type == 'air' && e.id == me.id) SND.air(e.left);
				else if ((e.type == 'cloak' || e.type == 'uncloak') && e.id == me.id) SND.click();
				else if (e.type == 'land' && e.id == me.id && !e.pod) SND.step(true)
				/* (0.14.0) Bulwark's */
				else if (e.type == 'riftshot') { SND.rift('shot', dist(e), panOf(e.x, e.z)); if (dist(e) < 60) cap('riftshot', 'Riftborn fire {d}', e.x, e.z) }
				else if (e.type == 'claw') { if (dist(e) < 30) { SND.rift(e.kind == 'skitter' || e.kind == 'runner' ? 'chitter' : 'slam', dist(e), panOf(e.x, e.z)); cap('claw', 'Claws strike {d}', e.x, e.z, 5) } }
				else if (e.type == 'riftin') { if (e.kind == 'carapace' || e.kind == 'hivewalker') { SND.rift('screech', dist(e), panOf(e.x, e.z)); cap('giant', e.kind == 'hivewalker' ? 'A Hivewalker screams {d}' : 'A Carapace roars {d}', e.x, e.z) } }
				else if (e.type == 'burst') { SND.boom(dist(e), panOf(e.x, e.z)); cap('burst', 'A Swellback bursts {d}', e.x, e.z) }
				else if (e.type == 'deflect' || e.type == 'glance') { if (dist(e) < 50) SND.rift('glance', dist(e), panOf(e.x, e.z)) }
				else if (e.type == 'shell' || e.type == 'cracked') SND.rift('crack', dist(e), panOf(e.x, e.z));
				else if (e.type == 'residue' && e.id == me.id) SND.rift('residue', 0, 0);
				else if (e.type == 'wave' || e.type == 'planting' || e.type == 'seeddrop') { SND.rift(e.type == 'planting' ? 'alarm' : 'horn', 0, 0); if (e.type == 'planting') cap('planting', 'The seed is being planted') }
				/* (0.35.0) the gates and the wall: a blow on plate, worn a step, broken */
				else if (e.type == 'batter') { SND.rift('slam', dist(e), panOf(e.x, e.z)); cap('batter', 'A gate is battered {d}', e.x, e.z) }
				else if (e.type == 'wallworn') SND.rift('crack', dist(e), panOf(e.x, e.z));
				else if (e.type == 'wallbroken') { SND.boom(dist(e), panOf(e.x, e.z)); if (!FS.a11y.motion) cam.kick += Math.max(0, 0.12 - dist(e) * 0.002); cap('wallbroken', e.kind == 'gate' ? 'A gate gives way {d}' : 'The wall gives way {d}', e.x, e.z) }
				else if (e.type == 'repaired' && e.id == me.id) SND.mended();
				else if (e.type == 'brood') cap('brood', 'Skitters drop from the Hivewalker {d}', e.x, e.z);
				else if (e.type == 'upgrade' && e.id == me.id) SND.mended()
				/* (0.15.0) */
				else if (e.type == 'charge') { SND.rift('charge', dist(e), panOf(e.x, e.z)); if (dist(e) < 80) cap('charge', 'A Lancer\'s lance charging {d}', e.x, e.z) }
				else if (e.type == 'lance') { SND.rift('lance', dist(e), panOf(e.x, e.z)); if (dist(e) < 80) cap('lance', 'A lance is loosed {d}', e.x, e.z) }
				else if (e.type == 'lob') { if (dist(e) < 50) SND.rift('lob', dist(e), panOf(e.x, e.z)) }
				else if (e.type == 'splash') { if (dist(e) < 40) { SND.rift('splash', dist(e), panOf(e.x, e.z)); cap('splash', 'A spore glob bursts {d}', e.x, e.z) } }
				else if (e.type == 'keen') { SND.rift('keen', 0, 0); cap('keen', 'A keening from the tear') }
				else if (e.type == 'brace') { SND.rift('screech', dist(e), panOf(e.x, e.z)); cap('brace', 'A Harrow braces to scream {d}', e.x, e.z) }
				else if (e.type == 'scream') { SND.rift('scream', dist(e), panOf(e.x, e.z)); cap('scream', 'A Harrow screams {d}', e.x, e.z) }
				else if (e.type == 'leap') { if (dist(e) < 30) SND.rift('chitter', dist(e), panOf(e.x, e.z)) }
				else if (e.type == 'sentryshot') { if (dist(e) < 60) { SND.shot('rotary', dist(e), panOf(e.x, e.z)); cap('sentry', 'A sentry turret fires {d}', e.x, e.z, 5) } }
				else if (e.type == 'seedtaken') { const u = unit(e.id); if (u) { SND.rift('seed', dist(u), panOf(u.x, u.z)); cap('seedtaken', 'The Riftborn take up the seed {d}', u.x, u.z) } }
				else if (e.type == 'sentrydown' || e.type == 'sentryup' || e.type == 'recovered' || e.type == 'lootdrop') SND.click()
				/* (0.16.0) Dreadnought's */
				else if (e.type == 'strike') { SND.boom(dist(e) * 0.3, panOf(e.x, e.z)); cap('strike', 'The orbital strike lands {d}', e.x, e.z) }
				else if (e.type == 'strikecall') SND.rift('horn', 0, 0);
				else if (e.type == 'siege') { SND.boom(dist(e) * 0.4, panOf(e.x, e.z)); cap('siege', 'The siege gun fires {d}', e.x, e.z) }
				else if (e.type == 'turret') { if (dist(e) < 120) { SND.shot('rotary', dist(e), panOf(e.x, e.z)); cap('turret', 'The Dreadnought\'s turrets fire {d}', e.x, e.z, 5) } }
				/* (Stage D, Part D10) the turrets on the bunkers */
				else if (e.type == 'gunshot') { if (dist(e) < 120) { SND.shot('rotary', dist(e), panOf(e.x, e.z)); cap('gunshot', 'A turret fires {d}', e.x, e.z, 5) } }
				else if (e.type == 'guntaken') { if (e.id == me.id) SND.mended(); else if (dist(e) < 60) SND.click() }
				else if (e.type == 'shieldhit') { if (dist(e) < 120) { SND.ward(dist(e), panOf(e.x, e.z)); cap('shieldhit', 'The Dreadnought\'s shield stops the shots {d}', e.x, e.z, 5) } }
				else if (e.type == 'carrierdown') { SND.boom(dist(e), panOf(e.x, e.z)); cap('carrier', 'A carrier explodes {d}', e.x, e.z) }
				else if (e.type == 'plant') SND.click();
				else if (e.type == 'wave') SND.rift('horn', 0, 0);   /* (0.20.0: a raid's wave landing) */
				else if (e.type == 'shield') { if (e.up) SND.blip(); else SND.surge() }
				/* (0.25.0) the strikes and supply drops called from orbit */
				else if (e.type == 'orbmark') { if (e.side == me.side) SND.blip(); else if (dist(e) < 40) SND.rift('alarm', 0, 0); cap('orbmark', 'An orbital strike is marked {d}', e.x, e.z) }
				else if (e.type == 'orbstrike') { SND.boom(dist(e) * 0.3, panOf(e.x, e.z)); if (dist(e) < 45 && !FS.a11y.motion) cam.kick += 0.03; cap('orbstrike', 'An orbital strike lands {d}', e.x, e.z) }
				else if (e.type == 'dropland') { SND.pod(dist(e), panOf(e.x, e.z)); cap('dropland', 'A supply pod lands {d}', e.x, e.z) }
				else if (e.type == 'resupply' && e.id == me.id) { SND.mended(); g.radio.push({t: S.t, text: tr(e.inj ? 'Resupplied: ammunition, a shield charge and an injector dose.' : 'Resupplied: ammunition and a shield charge.')}) }
				/* (0.26.0) the strafing runs, and a carrier going down overhead */
				else if (e.type == 'strafemark') { if (e.side == me.side) SND.blip(); else if (me.state == 'alive' && Sr.against(Object.assign({}, e), me.x, me.z).off < Sr.CALL.WIDE + 6) SND.rift('alarm', 0, 0); cap('strafemark', 'A strafing run is marked {d}', e.x, e.z) }
				else if (e.type == 'strafe') { SND.flyby(dist(e), panOf(e.x, e.z)); cap('strafe', 'A fighter strafes {d}', e.x, e.z) }
				else if (e.type == 'sunk') { SND.boom(400, 0); cap('sunk', e.side == me.side ? 'Our carrier is breaking up overhead' : 'Their carrier is breaking up overhead') }
				else if (e.type == 'shipblast') { SND.boom(250, 0); if (!FS.a11y.motion) cam.kick += 0.02; cap('shipblast', 'The carrier explodes overhead') }
				else if (e.type == 'callno' && e.id == me.id) { SND.click(); g.radio.push({t: S.t, text: e.why == 'flown' ? tr('Our pilots can fly another run in {s} s.', {s: Math.ceil(e.s || 0)}) : e.why == 'orbit' ? tr('No strafing run: we need more of the orbit.') : e.why == 'lost' ? tr('No strikes: we\'ve lost the orbit.') : e.why == 'range' ? tr('Out of range: mark a point on the ground within {m} m.', {m: Sr.CALL.RANGE}) : tr(e.kind == 'strike' ? 'The orbital strike isn\'t ready: {s} s.' : e.kind == 'strafe' ? 'The strafing run isn\'t ready: {s} s.' : 'The supply drop isn\'t ready: {s} s.', {s: Math.ceil(e.s || 0)})}) } }
			SND.behind(false);
			for (const r of S.radio) if (r.side == MY && !r.shown) { r.shown = true; if (NET && S.t - r.t > 3) continue; g.radio.push({t: S.t, text: (r.key == 'taken' && g.caller ? g.caller + ': ' : '') + tr(RADIO[r.key], r.v && r.v.pt ? Object.assign({}, r.v, {pt: tr(r.v.pt)}) : r.v)}); SND.radio(); if (g.radio.length > 12) g.radio.shift() }
			/* (Stage D, Part D10) the battle's end, however it ended, once */
			if (S.over && !g.ended) { g.ended = true; SND.end(!S.winner ? 'draw' : S.winner == MY ? 'won' : 'lost') }
			speak(DV.tick(S, me));
			/* a charge before the pulse: heard three seconds ahead */
			if (S.ring.held && !S.over) { const next = B.PULSE - (S.t - S.ring.lastShot); if (next < 2.9 && next > 2.8 - 1 / 25 && g.charged != S.ring.lastShot) { g.charged = S.ring.lastShot; SND.charge(); cap('charge', 'The cannon charges') } }
		}
		/* (0.25.0) where a call lands: the ground (or what stands on it) the sights' line meets within reach, as [x, z]; null if none */
		const markAt = () => { if (!C) return null; const L = Sr.CALL.RANGE + 40, far = [C.p[0] + C.f[0] * L, C.p[1] + C.f[1] * L, C.p[2] + C.f[2] * L], b = S.F.blocked(C.p[0], C.p[1], C.p[2], far[0], far[1], far[2]);
			return b && Math.hypot(b.x - me.x, b.z - me.z) <= Sr.CALL.RANGE ? [b.x, b.z] : null };
		/* enemies in sight, looked for four times a second */
		let spotT = 0;
		/* (0.3.0) a motion scanner marks enemies on the move within its range, through cover */
		function spot() { const eye = [me.x, me.y + B.eyeH(me), me.z], sc = me.state == 'alive' && Dm.works(me, 'scanner') ? me.suit.scan : 0; for (const e of S.units) { if (e.side == MY || e.state != 'alive') continue; const d = Math.hypot(e.x - me.x, e.z - me.z); if (d > 90) continue; if (sc && d < sc && (!S.F.CLOSE || Math.abs(e.y - me.y) < 2.5) && Math.hypot(e.vx, e.vz) > 1.2 && !e.cloaked) { g.spotted[e.id] = S.t + 1.5; continue } if (!S.F.blocked(eye[0], eye[1], eye[2], e.x, e.y + B.chestH(e), e.z)) g.spotted[e.id] = S.t + 1.5 } }
		/* the loop */
		const note = t => { g.radio.push({t: S.t, text: t}); if (g.radio.length > 12) g.radio.shift() };
		let last = performance.now(), C = null, endAt = null, stepAcc = 0, pend = {}, ran = 0, fpsT = performance.now(), fpsN = 0;
		IN.setActive(true);
		if (Vw.prepare) Vw.prepare(V, S);   /* (0.11.1) the soldiers' bodies made now, not in the battle's first frames */
		const startAudio = () => { SND.start(); SND.ready(S.units.map(u => u.build)) }; addEventListener('pointerdown', startAudio, {once: true}); addEventListener('keydown', startAudio, {once: true}); addEventListener('touchstart', startAudio, {once: true});
		function loop(now) {
			if (done) return; requestAnimationFrame(loop);
			/* (0.9.0) low-power mode: at most 30 frames a second */
			if (lowP() && now - ran < 31) return; ran = now;
			/* the frame rate, shown when asked; automatic resolution's step down under 30, up over 50 (every 2 s) */
			fpsN++; if (now - fpsT >= 2000) { const fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; g.fpsNow = fps;
				if (FS.graphics.autoRes && !paused) { const k0 = autoK; if (fps < 30 && autoK > 0.7) autoK = Math.round((autoK - 0.1) * 10) / 10; else if (fps > 50 && autoK < 1) autoK = Math.round((autoK + 0.1) * 10) / 10; if (autoK != k0) fit() } }
			/* (0.23.1, docs/plan-rifthelm-perf.md Part 1) and the slowest 1% of the last 300 frames' times (bench.js), not while paused */
			if (FS.graphics.fps && root.RiftBench && !paused) { const r = g.ring || (g.ring = root.RiftBench.ring(300)); r.tick(now); if (fpsN == 1) { const st = r.stats(); g.slowNow = st && st.n >= 30 ? Math.round(st.slow) : null } } else if (g.ring) g.ring.gap();
			g.fps = FS.graphics.fps ? (g.fpsNow || null) : null; g.slow = FS.graphics.fps ? (g.slowNow || null) : null; g.resNow = Math.round(scale * 100);
			let dt = Math.min(0.1, (now - last) / 1000); last = now; if (paused && !NET) { dt = 0 }
			const In0 = NET && paused ? NONE : IN.read(dt || 1 / 60);
			if (In0.pause && !paused && !S.over) { pause(); return }
			chatB.hidden = !(CH && CH.live()); talkB.hidden = !(CH && CH.speaks()); if (CH && (In0.chat || In0.chatChannel)) CH.open(!!In0.chatChannel);   /* (a mouse button or the wheel bound to it: a key is fp-chat.js's own to hear) */
			if (!g.hints && In0.dev) { g.hints = hintsFor(In0.dev).map(h => tr(h)) }
			/* looking (turned at a lower speed aiming down the sights) */
			const adsK = g.ads ? 0.6 * Math.min(1, (C ? C.fov : 56) / (C && C.fp ? 56 : 52)) * FS.controls.adsSens / 100 : 1; cam.yaw += In0.dyaw * adsK; cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + In0.dpitch * adsK));
			if (In0.shoulder) { cam.fp = false; cam.side = -cam.side }
			if (In0.view) cam.fp = !cam.fp;
			if (In0.cycle) { if (cam.fp) { cam.fp = false; cam.side = 1 } else if (cam.side == 1) cam.side = -1; else cam.fp = true }
			if (In0.shoulder || In0.view || In0.cycle) { FS.controls.view = cam.fp ? 'first' : cam.side == -1 ? 'left' : 'right'; if (o.onSettings) o.onSettings('controls') }
			/* (0.9.0: aiming stopped only by a sprint that runs: the sprint key held standing still no longer kept the sights down) */
			g.scores = In0.scores; g.ads = In0.ads && me.state == 'alive' && !(In0.sprint && In0.mz > 0.3); cam.ads += ((g.ads ? 1 : 0) - cam.ads) * Math.min(1, dt * 2.2 / (g.ads ? me.suit.w[me.weapon].raise || 0.18 : 0.18));   /* (0.7.0: as quick to the eye as its sight is) */
			const W = B.WEAPONS[me.weapon]; cam.kick *= Math.exp(-W.settle * dt); g.bloom *= Math.exp(-4 * dt);
			if (g.rolls) { for (const r of g.rolls) { const now = Ar.rollAt(r.w, S.t - r.t), d = (now - r.was) * r.a; r.was = now; cam.pitch += d * 0.35; cam.kick += d * 0.65 } g.rolls = g.rolls.filter(r => S.t - r.t < 0.2) }
			modeB.hidden = !W.modes; g.mode = W.modes ? B.modeOf(me) : null;
			if (me.state != 'alive') cam.ads = 0;
			/* the shot's direction: from the eye to what the sights are on */
			let shotYaw = cam.yaw, shotPitch = cam.pitch + cam.kick;
			if (C && me.state == 'alive') { const ap = Vw.aimPoint(S, C, me), ex = me.x, ey = me.y + B.eyeH(me), ez = me.z, dx = ap[0] - ex, dy = ap[1] - ey, dz = ap[2] - ez; shotYaw = Math.atan2(dx, dz); shotPitch = Math.atan2(dy, Math.hypot(dx, dz)) }
			/* (0.14.0) Use at the quartermaster's console, between waves */
			if (g.nearQm() && In0.use && !g.useWas && !paused) { g.useWas = true; qm(); return }
			/* (0.15.0) elsewhere, Use sets your sentry down where you stand, or picks it up again beside it */
			if (BWK && In0.use && !g.useWas && me.sentryTier && me.state == 'alive' && !g.nearQm()) { if (NET) order({k: 'place'}); else if (B.Bw.place(S, me, S.api)) SND.click() }
			if (DRD && In0.use && !g.useWas && me.state == 'alive') { if (NET) order({k: 'plant'}); else if (B.Dr.plant(S, me, S.api)) SND.click() }   /* (0.16.0: a charge on the Dreadnought's hull) */
			g.useWas = !!In0.use;
			if (me.state == 'dead') { spawnBox.hidden = false; if (TDM && !BWK) { [In0.w1, In0.w2, In0.w3].forEach((w, i) => { if (w && fits[i]) { fitPick = fits[i].i; drawSpawn() } }) } else { if (In0.w1) { spawnPick = 'relay'; drawSpawn() } if (In0.w2) { spawnPick = 'pod'; drawSpawn() } } if (!spawnBox.dataset.shown) { spawnBox.dataset.shown = 1; drawSpawn() } } else { spawnBox.hidden = true; delete spawnBox.dataset.shown }
			if (In0.lamp) { lamp = !lamp; SND.click() } if (In0.nv) { nv = !nv; SND.click() }
			/* (0.25.0) a strike or a supply drop called on the ground the sights are on (none in reach: said so) */
			if (S.calls && (In0.strike || In0.drop || In0.strafe) && me.state == 'alive' && !S.over) { const kind = In0.strafe ? 'strafe' : In0.strike ? 'strike' : 'drop', at = markAt();   /* (0.26.0: a strafing run along the way the view faces) */
				if (at) pend.call = {kind, x: at[0], z: at[1], yaw: cam.yaw}; else { SND.click(); g.radio.push({t: S.t, text: tr('Out of range: mark a point on the ground within {m} m.', {m: Sr.CALL.RANGE})}) } }
			/* (0.9.0) presses and a click of the trigger kept until a step takes them (none while not alive) */
			if (me.state == 'alive') { for (const k of ['jump', 'reload', 'swap', 'mode', 'nade', 'bash']) if (In0[k]) pend[k] = true; const pk = In0.w1 ? 'medium' : In0.w2 ? 'small' : In0.w3 ? 'large' : null; if (pk) pend.pick = pk; if (In0.firePress) pend.fire = true } else pend = pend.orders ? {orders: pend.orders} : {};
			if (qmOpen && NET && qmNow() != qmWas) qmCard();
			const step = {lamp, mx: In0.mx, mz: In0.mz, yaw: cam.yaw, pitch: cam.pitch, shotYaw, shotPitch, fire: In0.fire, ads: g.ads, sprint: In0.sprint, crouch: In0.crouch, jump: !!pend.jump, reload: !!pend.reload,
				swap: !!pend.swap, mode: !!pend.mode, pick: pend.pick || null, nade: !!pend.nade, bash: !!pend.bash, use: In0.use, giveUp: In0.use, spawn: spawnPick, fit: fits.length ? fitPick : null, call: pend.call || null};
			if (NET) { step.click = !!pend.fire; step.orders = pend.orders || null }
			g.moving = Math.hypot(In0.mx, In0.mz) > 0.2;
			/* the battle, in its fixed steps (a press counts in the first step only) */
			if (NET) { const t0 = S.t; go(now, step); steps(S.t - t0) }
			else stepAcc += dt; let first = true;
			while (!NET && stepAcc >= B.DT) { stepAcc -= B.DT; B.step(S, first ? Object.assign({}, step, {fire: step.fire || !!pend.fire}) : Object.assign({}, step, {jump: false, reload: false, swap: false, mode: false, pick: null, nade: false, bash: false, call: null})); if (first) pend = {}; first = false; stepT += B.DT;
				if (me.state == 'alive' && Math.hypot(me.vx, me.vz) > 1 && me.onGround && Math.floor(me.walk / Math.PI) != g.stepN) { g.stepN = Math.floor(me.walk / Math.PI); SND.step(Math.hypot(me.vx, me.vz) > 5.5) } }
			if (NET) netLook(now);
			if (me.state == 'alive' && !g.ads) cam.yaw = cam.yaw;   /* (the body turns with the view: fp-battle takes yaw each step) */
			g.yaw = cam.yaw;
			g.nearDowned = me.state == 'alive' && S.units.some(e => e.side == MY && e.state == 'downed' && Math.hypot(e.x - me.x, e.z - me.z) < 2.2);
			const tool = me.state == 'alive' && !!me.suit.repair && Dm.works(me, 'repair'); g.ownHurt = tool && Dm.broken(me).length > 0;
			g.nearHurt = tool && S.units.some(e => e != me && e.side == MY && e.state == 'alive' && (e.hp < e.suit.hp || Dm.damaged(e)) && Math.hypot(e.x - me.x, e.z - me.z) < 2.2);
			if ((spotT -= dt) <= 0) { spotT = 0.25; spot() }
			events();
			{ const W2 = B.WEAPONS[me.weapon], up = me.state == 'alive' && !paused && !S.over; SND.whirr(up && W2.spin ? me.spin : 0, W2.mount == 'large'); SND.hum(up && W2.charge ? me.charge : 0, W2.charge ? W2.charge.full : 1, !!W2.heat);
				const ck = up && W2.pierce ? B.coilK(me) : 0; SND.whine(ck >= 1 ? 0 : ck, up && W2.pierce && ck >= 1) }   /* (0.30.0: the lancer's coils) */
			/* (0.2.0) the sky moves on (twice a second), the weather with it; lightning in a storm, its thunder after */
			if (SKY && (stT -= dt) <= 0) { stT = 0.5; wx = Sk.wxAt(SKY.W, S.t); st = Sk.at(SKY.P, SKY.day, S.t, wx); SND.weather(wx.fall, wx.wind, wx.fallK || 0) }
			if (wx && wx.lightning && !paused && (nextBolt -= dt) <= 0) { nextBolt = 7 + Math.random() * 18; flash = noFlash() ? 0 : 1; const d = 300 + Math.random() * 2500; setTimeout(() => { SND.thunder(d); cap('thunder', 'Thunder') }, d / 0.343) }
			flash = Math.max(0, flash - dt * 6);
			g.sky = st ? {hour: st.hour, wx: wx.kind, lamp, nv} : null;
			g.needClick = IN.wantsClick() && me.state == 'alive' && !paused && !S.over;   /* (0.4.1: the mouse not yet held) */
			/* (Stage D, Part D10) a long sight's sway, as the battle has it (between two of its steps too, so it moves evenly) */
			cam.sway = me.state == 'alive' ? B.swayOf(me, S.t + (NET ? 0 : stepAcc)) : null;
			const pic = () => Vw.frame(V, S, me, cam, {env: st ? {st, wx, stars: starList, glow: skyGlow, nv, flash: flash > 0.5 || (flash > 0.2 && flash < 0.3) ? flash : 0, t: S.t} : null}); C = N ? N.draw(pic) : pic();
			if ((topT -= dt) <= 0) { topT = 0.25; g.touch = Hd.touchTop(touch, topBox, {scale: g.scale, size: FS.touch.size / 100, lh: FS.touch.left}) }   /* (where the buttons are, for what stands round them) */
			Hd.draw(H, S, me, C, g);
			/* (0.11.1) the voices' takes made in the frame's spare time: at most 3 ms a frame (2 in low-power mode) */
			if (SND.pump) SND.pump(lowP() ? 2 : 3);
			ended(now)
		}
		function ended(now) {
			if (S.over && endAt == null) { endAt = now; IN.setActive(false) }
			if (endAt != null && now - endAt > (DRD && S.how == 'destroyed' ? 9000 : S.how == 'sunk' ? 8000 : 5000)) finish(false);   /* (0.16.0: the Dreadnought's cascade, its last blast and its wreck seen; 0.26.0: a carrier's going down overhead) */
		}
		/* ---------- (0.38.0) a battle with other people: its time is the room's, not this page's frames ---------- */
		const NONE = {mx: 0, mz: 0, dyaw: 0, dpitch: 0};
		let netAt = performance.now(), held = null, heldAt = 0, netAcc = 0;
		/* from the time stepped to till now, with these controls: the host's battle stepped (a second at most: a computer that slept
		   does not run it all at once), or a guest's copy moved on. A press counts in one step only */
		function go(now, c) { const d = Math.max(0, Math.min(1, (now - netAt) / 1000)); if (!me.bot && !S.over) { fought += d; if (Drp.crowd(S)) g.crowd += d } netAt = Math.max(netAt, now); held = c; heldAt = now;
			const c1 = c.click ? Object.assign({}, c, {fire: true}) : c; if (N) { N.frame(d, c1); pend = {}; return }
			netAcc += d; let first = true; while (netAcc >= B.DT) { netAcc -= B.DT; ROOM.step(first ? c1 : quiet(c)); if (first) pend = {}; first = false } }
		const quiet = c => Object.assign({}, c, {jump: false, reload: false, swap: false, mode: false, pick: null, nade: false, bash: false, call: null, orders: null, click: false});
		/* the room's clock: the battle goes on by it whenever no frame has been drawn for a tenth of a second. A page not in view, or
		   one whose frames stopped a second ago, leaves its soldier standing */
		function beat() { if (done) return; const now = performance.now(), gone = ROOM.gone(); if (gone && !S.over) { finish(false, gone); return }
			if (now - netAt < 100) return; const at = heldAt, c = held && !document.hidden && now - at < 1000 ? Object.assign(quiet(held), pend, {fire: held.fire, click: !!pend.fire}) : Object.assign({}, NONE, {lamp, yaw: cam.yaw, pitch: 0, spawn: spawnPick, fit: fits.length ? fitPick : null});
			/* (what was pressed or bought between two frames goes with it; it was lost on a computer that draws slowly) */
			c.orders = pend.orders || null; go(now, c); heldAt = at; ended(now) }
		/* one's own feet */
		function steps(d) { stepT += d; if (me.state == 'alive' && Math.hypot(me.vx, me.vz) > 1 && me.onGround && Math.floor(me.walk / Math.PI) != g.stepN) { g.stepN = Math.floor(me.walk / Math.PI); SND.step(Math.hypot(me.vx, me.vz) > 5.5) } }
		/* what the HUD says of the connection */
		function netLook(now) { const r = NET.rtt ? NET.rtt() : null; g.net = {rtt: r == null ? null : Math.round(r * 1000), quiet: N && ROOM.quiet() > 1.5, lost: !N && !!ROOM.lost, wait: !!me.bot} }
		if (NET) NET.tick(beat);
		requestAnimationFrame(loop);
		if (o.debug) o.debug({S, me, cam, g, pause, resume, finish, IN, R, SND, V, sky: () => ({st, wx, dark, lamp, nv})});
	});
}
const RiftFpGame = {run, RADIO, battleOf};
root.RiftFpGame = RiftFpGame;
})(window);
