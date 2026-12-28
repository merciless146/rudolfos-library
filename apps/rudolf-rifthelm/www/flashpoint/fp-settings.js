/* ===== Rifthelm: Flashpoint: settings (0.9.0; the owner, 2026-12-17: "Add graphics/audio/controls settings to Flashpoint's
   escape menu similar to how they appear in Rifthelm's, but designed for Flashpoint's own gameplay. Keep setting selections
   for Rifthelm and Flashpoint separate.") =====
   Three pages, as Rifthelm's (settings.js), opened from the battle's pause menu and the mercenary's screen:
   - Graphics, audio and HUD: quality, resolution (and automatic resolution), field of view, antialiasing, low-power mode,
     the frame rate; the sound by what makes it (weapons; explosions, the cannon and footsteps; voices; the radio; the
     weather; the alerts); the HUD's size and opacity, the sights' shape and colour, the hit marks, where hits come from,
     the radio's lines, the kill feed, allies' names, the hints.
   - Controls: hold or toggle to crouch, aim and sprint; the view a battle starts in; every action's two keys (or mouse
     buttons, or the wheel) and gamepad button, rebound by pressing what you want (taken from another action, the menu
     says which); mouse and aiming sensitivity, the gamepad's look speed and dead zone, either inverted; the touch controls.
   - Language and accessibility: Flashpoint's own language; reduced flashing, reduced motion, a colour-blind palette for
     the two sides, a high-contrast HUD, and captions for the battle's sounds.
   Flashpoint's settings are its own, kept in their own save (the slot "fp-settings"): Rifthelm's are in Rifthelm's save,
   and neither changes the other. Until there are any, the first ones are made from what the mercenary had (turning speed,
   volume, the shoulder) and Rifthelm's language. sanitise() makes anything read into a whole, valid set.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const Vu = root.RiftVoiceUI || (typeof module != 'undefined' ? require('../voiceui.js') : null);
const V = 1;
const DEFAULTS = () => ({v: V,
	graphics: {quality: 'high', res: 100, autoRes: true, sharp: 'auto', fov: 62, aa: 'auto', power: 'auto', fps: false},
	audio: {on: true, master: 80, arms: 80, battle: 80, voices: 90, radio: 90, world: 70, alerts: 90},
	hud: {size: 100, opacity: 100, reticle: 'cross', retCol: 'white', hitMarks: true, hurtArcs: true, radio: 4, feed: true, names: true, people: true, hints: true},
	controls: {keys: {}, pad: {}, mouseSens: 100, adsSens: 100, invertMouse: false, padSens: 100, invertPad: false, deadzone: 15, crouch: 'hold', aim: 'hold', sprint: 'hold', view: 'right', readout: false},
	touch: {show: 'auto', size: 100, opacity: 100, left: false, sens: 100},
	chat: {filter: true, quick: false, blocked: []},   /* (Stage D, Part D11) the profanity filter, chat in quick matches, and the names blocked (chat.js) */
	voice: Vu.DEFAULTS(),   /* (voiceui.js) how one talks, others' loudness together, and each one's own by name */
	lang: 'os',
	a11y: {flash: 'os', motion: false, palette: 'off', contrast: false, captions: false}});
/* the actions: their names, their keys (two; mouse buttons and the wheel too) and their gamepad button (the standard
   layout's numbers; the sticks move and look, and are not rebound). A gamepad's reload is also the injector, held,
   until the injector has a button of its own. Esc always pauses, whatever is bound. (0.9.0: crouching is no longer on
   Ctrl as 0.1.0 had it: a browser keeps Ctrl+W, Ctrl+T and Ctrl+N to itself, so crouch-walking forward closed the
   window; Z takes its place, and the menu warns when Ctrl is bound.) */
const ACTIONS = {
	forward: ['Move forward', ['KeyW', 'ArrowUp']], back: ['Move back', ['KeyS', 'ArrowDown']], left: ['Move left', ['KeyA', 'ArrowLeft']], right: ['Move right', ['KeyD', 'ArrowRight']],
	sprint: ['Sprint', ['ShiftLeft', 'ShiftRight'], 10], crouch: ['Crouch', ['KeyC', 'KeyZ'], 1], jump: ['Jump', ['Space'], 0],
	fire: ['Fire', ['mouse:0'], 7], ads: ['Aim down the sights', ['mouse:2'], 6], reload: ['Reload', ['KeyR'], 2], swap: ['Change weapon', ['KeyQ'], 3],
	w1: ['Primary weapon', ['Digit1']], w2: ['Sidearm', ['Digit2']], w3: ['Heavy weapon', ['Digit3']], nade: ['Grenade', ['KeyG'], 5], bash: ['Bash', ['KeyX', 'mouse:1'], 4],
	/* (0.32.0, Part 3d item 1) a weapon's way of firing (the Retro Carbine's automatic or single shots): M (B, the plan's choice, is the
	   orbital strike's); on a gamepad, the weapon button held, until it has a button of its own */
	mode: ['Fire mode', ['KeyM']],
	use: ['Inject and repair', ['KeyE', 'KeyF']], lamp: ['Suit lamp', ['KeyL'], 12], nv: ['Night vision', ['KeyN'], 13],
	/* (0.25.0) a squad leader's calls in a battle under an assault's orbit, on the point the sights are on: the D-pad's left and right */
	strike: ['Orbital strike', ['KeyB'], 14], drop: ['Supply drop', ['KeyH'], 15],
	/* (0.26.0) the strafing run, for the side holding the orbit: J; on a gamepad, the strike's button while aiming down the sights */
	strafe: ['Strafing run', ['KeyJ']],
	shoulder: ['Change shoulder', ['KeyV']], view: ['Change view', ['KeyT'], 11], scores: ['Scores', ['Tab'], 8],
	/* (Stage D, Part D11) in a room: the line to write in, and the same on the other channel */
	chat: ['Chat: write a line', ['Slash']], chatChannel: ['Chat: change channel', ['Backslash']],
	/* held to talk, while voice is on (voiceui.js hears them, not fp-input.js) */
	talk: ['Talk to your team (hold)', ['BracketRight', 'mouse:3']], talkRoom: ['Talk to the instance (hold)', ['Insert', 'mouse:4']],
	pause: ['Pause', ['KeyP'], 9]};
const GROUPS = [['Moving', ['forward', 'back', 'left', 'right', 'sprint', 'crouch', 'jump']], ['Fighting', ['fire', 'ads', 'reload', 'swap', 'mode', 'w1', 'w2', 'w3', 'nade', 'bash']],
	['Suit and squad', ['use', 'lamp', 'nv', 'strike', 'drop', 'strafe']], ['View and menus', ['shoulder', 'view', 'scores', 'chat', 'chatChannel', 'talk', 'talkRoom', 'pause']]];
/* actions that came after players had bound keys of their own: a default of theirs that is taken stays with what the player gave it */
const NEWER = ['chat', 'chatChannel', 'talk', 'talkRoom'];
const PADDABLE = Object.keys(ACTIONS).filter(a => ACTIONS[a][2] != null).concat(['use', 'mode', 'talk', 'talkRoom']);
/* the two sides' colours for colour-blind players (in place of their powers' own): told apart by lightness and hue */
const PALETTES = {rg: {A: [0.3, 0.62, 1], B: [1, 0.62, 0.12]}, by: {A: [0.98, 0.36, 0.58], B: [0.16, 0.82, 0.86]}};
const RETCOL = {white: 'rgba(230,240,230,.9)', green: '#7dff9a', yellow: '#ffe45c', cyan: '#5cf2ff', magenta: '#ff6cf0'};

const num = (v, lo, hi, d) => typeof v == 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;
const bool = (v, d) => typeof v == 'boolean' ? v : d;
const one = (v, list, d) => list.includes(v) ? v : d;
const CODE = /^(mouse:[0-4]|wheel:(up|down)|[A-Za-z0-9]{1,24})$/;
const obj = v => v && typeof v == 'object' && !Array.isArray(v);
function sanitise(x, langs) {
	const D = DEFAULTS(); if (!obj(x)) return D;
	const g = obj(x.graphics) ? x.graphics : {}, a = obj(x.audio) ? x.audio : {}, h = obj(x.hud) ? x.hud : {}, c = obj(x.controls) ? x.controls : {}, t = obj(x.touch) ? x.touch : {}, y = obj(x.a11y) ? x.a11y : {};
	const S = {v: V,
		graphics: {quality: one(g.quality, ['high', 'low'], 'high'), res: num(g.res, 50, 150, 100), autoRes: bool(g.autoRes, true), sharp: one(g.sharp, ['auto', 'off', 'low', 'high'], 'auto'), fov: num(g.fov, 50, 90, 62), aa: one(g.aa, ['auto', 'on', 'off'], 'auto'), power: one(g.power, ['auto', 'on', 'off'], 'auto'), fps: bool(g.fps, false)},
		audio: {on: bool(a.on, true)},
		hud: {size: num(h.size, 75, 150, 100), opacity: num(h.opacity, 30, 100, 100), reticle: one(h.reticle, ['cross', 'dot', 'circle'], 'cross'), retCol: one(h.retCol, Object.keys(RETCOL), 'white'), hitMarks: bool(h.hitMarks, true), hurtArcs: bool(h.hurtArcs, true),
			radio: num(h.radio, 0, 8, 4), feed: bool(h.feed, true), names: bool(h.names, true), people: bool(h.people, true), hints: bool(h.hints, true)},
		controls: {keys: {}, pad: {}, mouseSens: num(c.mouseSens, 25, 300, 100), adsSens: num(c.adsSens, 40, 150, 100), invertMouse: bool(c.invertMouse, false), padSens: num(c.padSens, 25, 300, 100), invertPad: bool(c.invertPad, false), deadzone: num(c.deadzone, 0, 40, 15),
			crouch: one(c.crouch, ['hold', 'toggle'], 'hold'), aim: one(c.aim, ['hold', 'toggle'], 'hold'), sprint: one(c.sprint, ['hold', 'toggle'], 'hold'), view: one(c.view, ['right', 'left', 'first'], 'right'), readout: bool(c.readout, false)},
		touch: {show: one(t.show, ['auto', 'on', 'off'], 'auto'), size: num(t.size, 75, 150, 100), opacity: num(t.opacity, 20, 100, 100), left: bool(t.left, false), sens: num(t.sens, 25, 300, 100)},
		chat: {filter: bool(obj(x.chat) ? x.chat.filter : null, true), quick: bool(obj(x.chat) ? x.chat.quick : null, false), blocked: (obj(x.chat) && Array.isArray(x.chat.blocked) ? x.chat.blocked : []).filter(n => typeof n == 'string' && n && n.length <= 60).slice(-200)},
		voice: Vu.sanitise(x.voice),
		lang: typeof x.lang == 'string' && (x.lang == 'os' || (langs || []).includes(x.lang)) ? x.lang : 'os',
		a11y: {flash: one(y.flash, ['os', 'on', 'off'], 'os'), motion: bool(y.motion, false), palette: one(y.palette, ['off', 'rg', 'by'], 'off'), contrast: bool(y.contrast, false), captions: bool(y.captions, false)}};
	for (const k of Object.keys(D.audio)) if (k != 'on') S.audio[k] = num(a[k], 0, 100, D.audio[k]);
	/* keys: two per action, each a known form, no code on two actions; a gamepad button on one action only */
	const seen = new Set();
	if (obj(c.keys)) for (const act of Object.keys(ACTIONS)) { const k = c.keys[act]; if (!Array.isArray(k)) continue;
		S.controls.keys[act] = k.slice(0, 2).map(z => typeof z == 'string' && CODE.test(z) && z != 'Escape' && !seen.has(z) ? (seen.add(z), z) : null); while (S.controls.keys[act].length < 2) S.controls.keys[act].push(null) }
	for (const a of NEWER) if (!S.controls.keys[a] && ACTIONS[a][1].some(c => seen.has(c))) S.controls.keys[a] = ACTIONS[a][1].map(c => seen.has(c) ? null : c).concat([null, null]).slice(0, 2);
	const pseen = new Set();
	if (obj(c.pad)) for (const act of PADDABLE) { const p = c.pad[act]; if (p === null) S.controls.pad[act] = null; else if (Number.isInteger(p) && p >= 0 && p < 17 && !pseen.has(p)) { pseen.add(p); S.controls.pad[act] = p } }
	return S;
}
/* the first settings: from the mercenary's own (0.1.0's {sens, vol, shoulder, fp}) and Rifthelm's language */
function migrate(opts, riftLang, langs) {
	const S = DEFAULTS();
	if (obj(opts)) { if (typeof opts.sens == 'number' && isFinite(opts.sens)) S.controls.mouseSens = S.controls.padSens = S.touch.sens = num(opts.sens * 100, 25, 300, 100);
		if (typeof opts.vol == 'number' && isFinite(opts.vol)) S.audio.master = num(opts.vol * 100, 0, 100, 80);
		S.controls.view = opts.fp ? 'first' : opts.shoulder == -1 ? 'left' : 'right' }
	if (typeof riftLang == 'string' && (riftLang == 'os' || (langs || []).includes(riftLang))) S.lang = riftLang;
	return S;
}
/* every action's keys and gamepad button as they are now (the defaults where none were chosen) */
function keysOf(S, act) { const k = S.controls.keys[act]; return k ? k.slice() : (ACTIONS[act][1] || []).slice(0, 2).concat([null, null]).slice(0, 2) }
function padOf(S, act) { const p = S.controls.pad[act]; return p !== undefined ? p : ACTIONS[act][2] != null ? ACTIONS[act][2] : null }
function keyMap(S) { const m = {}; for (const a of Object.keys(ACTIONS)) for (const c of keysOf(S, a)) if (c) m[c] = a; m.Escape = 'pause'; return m }
function padMap(S) { const m = {}; for (const a of PADDABLE) { const p = padOf(S, a); if (p != null) m[a] = p } return m }
/* a key, mouse button or the wheel (slot 0, 1) or a gamepad button (slot 2) for an action: taken from wherever it was;
   returns the actions it was taken from. null unbinds. */
function rebind(S, act, slot, code) {
	const took = [];
	if (slot == 2) { for (const a of PADDABLE) if (a != act && padOf(S, a) === code && code != null) { S.controls.pad[a] = null; took.push(a) } S.controls.pad[act] = code; return took }
	for (const a of Object.keys(ACTIONS)) { const k = keysOf(S, a); let ch = false; for (let i = 0; i < 2; i++) if (code != null && k[i] === code && !(a == act && i == slot)) { k[i] = null; ch = true } if (ch) { S.controls.keys[a] = k; if (a != act) took.push(a) } }
	const k = keysOf(S, act); k[slot] = code; S.controls.keys[act] = k; return took;
}
/* what the settings mean in the battle */
const lowPower = (S, phone) => S.graphics.power == 'on' || (S.graphics.power == 'auto' && !!phone);
const reduceFlash = (S, osFlash) => S.a11y.flash == 'os' ? !!osFlash : S.a11y.flash == 'on';
const vol = (S, cat) => S.audio.on ? S.audio.master / 100 * (cat ? S.audio[cat] / 100 : 1) : 0;
const viewOf = S => ({side: S.controls.view == 'left' ? -1 : 1, fp: S.controls.view == 'first'});

/* how a key, mouse button, the wheel or a gamepad button reads */
const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L-stick', 'R-stick', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'Home'];
const NAMED = {ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl', AltLeft: 'L Alt', AltRight: 'R Alt',
	Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Backquote: '`', Equal: '=', Minus: '-', Escape: 'Esc', Backspace: 'Backspace', Enter: 'Enter', Tab: 'Tab',
	CapsLock: 'Caps', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', Insert: 'Ins', Delete: 'Del'};
const MOUSE = ['Left click', 'Middle click', 'Right click', 'Mouse 4', 'Mouse 5'];
function keyName(c, T, plain) {
	T = T || (s => s); const pad = plain ? '' : '🎮 ', mouse = plain ? '' : '🖱 ';   /* (plain: on the HUD, whose fonts may lack the signs) */
	if (c == null) return T('Unbound');
	if (typeof c == 'number') return pad + (PAD[c] || 'B' + c);
	if (c.startsWith('mouse:')) return mouse + T(MOUSE[+c.slice(6)] || 'Mouse');
	if (c == 'wheel:up') return mouse + T('Wheel up');
	if (c == 'wheel:down') return mouse + T('Wheel down');
	if (NAMED[c]) return NAMED[c];
	if (/^Key[A-Z]$/.test(c)) return c.slice(3);
	if (/^Digit\d$/.test(c)) return c.slice(5);
	if (/^Numpad/.test(c)) return 'Num ' + c.slice(6);
	return c;
}

/* ---------- the pages (in el; env: {T, apply(section), langs ([[code, name]]), langName(code)}) ---------- */
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function open(el, S, env) {
	const T = env.T || (s => s);
	let tab = env.tab || 0, wait = null, note = '';
	const set = (path, v, quiet) => { const [a, b] = path.split('.'); if (b) S[a][b] = v; else S[a] = v; env.apply(a); if (!quiet) draw() };
	const onOff = (path, v) => pick(path, v ? 1 : 0, [[1, T('On')], [0, T('Off')]]);
	const range = (path, v, lo, hi, step, unit) => '<span class="st-r"><input type="range" data-set="' + path + '" min="' + lo + '" max="' + hi + '" step="' + step + '" value="' + v + '"><output>' + v + (unit || '') + '</output></span>';
	const pick = (path, v, opts) => '<select data-set="' + path + '">' + opts.map(([k, l]) => '<option value="' + k + '"' + (k == v ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
	/* (0.38.1) the control named as its row is, for a screen reader: a slider was "graphics.res", a list had no name at all */
	const row = (label, ctl) => '<div class="st-row"><label>' + esc(T(label)) + '</label>' + ctl.replace(' data-set="', ' aria-label="' + esc(T(label)) + '" data-set="') + '</div>';
	const head = t => '<h3>' + esc(T(t)) + '</h3>', noteP = t => '<p class="st-note">' + esc(T(t)) + '</p>';
	/* (0.23.1, docs/plan-rifthelm-perf.md Part 1) what draws the game (bench.js): the graphics chip's name, or that it is drawn in software */
	const drawnBy = () => { const B = typeof window != 'undefined' && window.RiftBench, r = B && B.renderer(); if (!r || !r.renderer) return '';
		return '<p class="st-note" id="fpRenderer">' + esc(T('Drawn by: {r}', {r: B.shortName(r.renderer)})) + (r.software ? ' <b>' + esc(T('That is drawing in software, without the graphics chip: expect a low frame rate.')) + '</b>' : '') + '</p>' };
	const hold = path => pick(path, path.split('.').reduce((o, k) => o[k], S), [['hold', T('Hold')], ['toggle', T('Toggle')]]);
	function page0() {
		const g = S.graphics, a = S.audio, h = S.hud;
		return head('Graphics') + row('Quality', pick('graphics.quality', g.quality, [['high', T('High')], ['low', T('Low')]])) + noteP('Low draws half the rain and snow, fewer bullet trails and stars, and the battle at three quarters of the resolution.')
			+ row('Resolution', range('graphics.res', g.res, 50, 150, 5, '%')) + noteP('Over 100%, the battle is drawn larger than the screen and brought down to it: sharper edges, for a faster graphics card.')
			+ row('Automatic resolution', onOff('graphics.autoRes', g.autoRes)) + noteP('Automatic resolution lowers the resolution while the battle runs under 30 frames a second (to no less than 70% of yours), and raises it again when there is room.')
			+ row('Sharpening', pick('graphics.sharp', g.sharp, [['auto', T('Auto')], ['off', T('Off')], ['low', T('Low')], ['high', T('High')]])) + noteP('Sharpening keeps edges and small details crisp, most of all when the battle is drawn under the screen\'s size. Auto sharpens more the lower the resolution.')
			+ row('Field of view', range('graphics.fov', g.fov, 50, 90, 1, '°')) + noteP('Over the shoulder; first person sees 8° more. Sights and scopes narrow it as before.')
			+ row('Antialiasing', pick('graphics.aa', g.aa, [['auto', T('Auto')], ['on', T('On')], ['off', T('Off')]])) + noteP('Antialiasing changes from the next battle.')
			+ row('Low-power mode', pick('graphics.power', g.power, [['auto', T('Auto')], ['on', T('On')], ['off', T('Off')]])) + noteP('Low-power mode draws at low quality, at most 60% resolution and 30 frames a second. Auto turns it on for phones.')
			+ row('Show frame rate', onOff('graphics.fps', g.fps)) + drawnBy()
			+ head('Audio') + row('Sound', onOff('audio.on', a.on)) + row('Master volume', range('audio.master', a.master, 0, 100, 5, '%')) + row('Weapons', range('audio.arms', a.arms, 0, 100, 5, '%'))
			+ row('Explosions, the cannon and footsteps', range('audio.battle', a.battle, 0, 100, 5, '%')) + row('Voices', range('audio.voices', a.voices, 0, 100, 5, '%')) + row('Radio', range('audio.radio', a.radio, 0, 100, 5, '%'))
			+ row('Weather and thunder', range('audio.world', a.world, 0, 100, 5, '%')) + row('Alerts: hits, the ring and the suit', range('audio.alerts', a.alerts, 0, 100, 5, '%'))
			+ head('HUD') + row('HUD size', range('hud.size', h.size, 75, 150, 5, '%')) + row('HUD opacity', range('hud.opacity', h.opacity, 30, 100, 5, '%'))
			+ row('Sights', pick('hud.reticle', h.reticle, [['cross', T('Cross')], ['dot', T('Dot')], ['circle', T('Circle')]])) + row('Sights colour', pick('hud.retCol', h.retCol, [['white', T('White')], ['green', T('Green')], ['yellow', T('Yellow')], ['cyan', T('Cyan')], ['magenta', T('Magenta')]]))
			+ noteP('The sights\' shape is for firing from the hip; aiming down the sights shows the sight on the weapon.')
			+ row('Hit marks', onOff('hud.hitMarks', h.hitMarks)) + row('Where hits come from', onOff('hud.hurtArcs', h.hurtArcs)) + row('Radio lines shown', range('hud.radio', h.radio, 0, 8, 1))
			+ row('Kill feed', onOff('hud.feed', h.feed)) + row('Names over allies', onOff('hud.names', h.names)) + row('Other players\' names', onOff('hud.people', h.people)) + noteP('Off: the other people in a battle are shown as Player and their place, not by the names they chose.') + row('Hints at the start', onOff('hud.hints', h.hints));
	}
	function page1() {
		const c = S.controls;
		let out = head('How the keys work') + row('Crouch', hold('controls.crouch')) + row('Aim down the sights', hold('controls.aim')) + row('Sprint', hold('controls.sprint'))
			+ noteP('Toggle: press once to start, again to stop. A toggled sprint stops when you stop moving forward or aim.')
			+ row('Starting view', pick('controls.view', c.view, [['right', T('Right shoulder')], ['left', T('Left shoulder')], ['first', T('First person')]]))
			+ head('Keyboard and gamepad') + (wait ? '<p class="st-wait">' + esc(T(wait.slot == 2 ? 'Press a gamepad button (Esc cancels)' : 'Press a key, a mouse button or the wheel (Esc cancels)')) + '</p>' : '') + (note ? noteP(note) : '') + noteP('Esc always pauses. Backspace or Delete unbinds a key.');
		for (const [g, acts] of GROUPS) {
			out += '<h4>' + esc(T(g)) + '</h4><table class="st-keys"><tr><th></th><th>' + esc(T('Key')) + '</th><th>' + esc(T('Key')) + '</th><th>' + esc(T('Gamepad')) + '</th></tr>';
			for (const a of acts) { const k = keysOf(S, a), cell = (slot, code) => '<td><button class="st-key' + (wait && wait.a == a && wait.slot == slot ? ' on' : '') + '" data-bind="' + a + '" data-kslot="' + slot + '">' + esc(keyName(code, T)) + '</button></td>';
				out += '<tr><td>' + esc(T(ACTIONS[a][0])) + '</td>' + cell(0, k[0]) + cell(1, k[1]) + (PADDABLE.includes(a) ? cell(2, padOf(S, a)) : '<td class="st-none">—</td>') + '</tr>' }
			out += '</table>';
		}
		return out + noteP('The gamepad\'s left stick moves and its right stick looks. Its reload button, held, injects and repairs while Inject and repair has no button of its own.')
			+ head('Mouse') + row('Mouse sensitivity', range('controls.mouseSens', c.mouseSens, 25, 300, 5, '%')) + row('Aiming sensitivity', range('controls.adsSens', c.adsSens, 40, 150, 5, '%')) + noteP('Aiming sensitivity: how quickly the view turns while aiming down the sights, on every device.')
			+ row('Invert mouse pitch', onOff('controls.invertMouse', c.invertMouse))
			+ row('Show the input readout (F8)', onOff('controls.readout', c.readout))   /* (0.21.1: the readout on for every battle, where F8 doesn't reach the page) */
			+ head('Gamepad') + row('Gamepad look speed', range('controls.padSens', c.padSens, 25, 300, 5, '%')) + row('Invert gamepad pitch', onOff('controls.invertPad', c.invertPad)) + row('Gamepad dead zone', range('controls.deadzone', c.deadzone, 0, 40, 1, '%'))
			+ head('Touch controls') + row('Show touch controls', pick('touch.show', S.touch.show, [['auto', T('Auto')], ['on', T('On')], ['off', T('Off')]])) + noteP('Auto shows them on a touch screen.')
			+ row('Touch control size', range('touch.size', S.touch.size, 75, 150, 5, '%')) + row('Touch control opacity', range('touch.opacity', S.touch.opacity, 20, 100, 5, '%')) + row('Left-handed layout', onOff('touch.left', S.touch.left))
			+ row('Touch sensitivity', range('touch.sens', S.touch.sens, 25, 300, 5, '%'))
			+ '<p><button class="st-reset" data-reset="1">' + esc(T('Reset controls')) + '</button></p>';
	}
	function page2() {
		const y = S.a11y, L = env.langs || [['en', 'English']];
		return head('Language') + row('Language', pick('lang', S.lang, [['os', T('Follow Rudolf OS') + (env.osName ? ' · ' + env.osName() : '')]].concat(L))) + noteP('Flashpoint\'s language is its own: Rifthelm keeps its own setting.')
			+ head('Accessibility') + row('Reduce flashing', pick('a11y.flash', y.flash, [['os', T('Follow Rudolf OS')], ['on', T('On')], ['off', T('Off')]])) + noteP('No lightning flashes, and the HUD\'s warnings steady instead of flashing.')
			+ row('Reduce motion', onOff('a11y.motion', y.motion)) + noteP('The view doesn\'t jolt when you bash or when a capacitor rifle surges (recoil stays as it is: it is where the shots go).')
			+ row('Colour-blind palette', pick('a11y.palette', y.palette, [['off', T('Off')], ['rg', T('Red–green')], ['by', T('Blue–yellow')]])) + noteP('The two sides in colours everyone can tell apart: their lights and bolts, the ring and the HUD.')
			+ row('High-contrast HUD', onOff('a11y.contrast', y.contrast)) + row('Sound captions', onOff('a11y.captions', y.captions)) + noteP('Captions name the battle\'s sounds and where they come from: gunfire, explosions, the cannon, drop pods, thunder.')
			+ chatPart();
	}
	/* (Stage D, Part D11) chat: the filter's checkbox, the quick matches', and the names blocked */
	function chatPart() {
		const c = S.chat, name = n => root.RiftChat && c.filter ? root.RiftChat.filter(n, root.RiftI18n ? root.RiftI18n.lang() : 'en') : n;
		return head('Chat') + '<div class="st-row st-check"><label for="fpFilter">' + esc(T('Filter profanity in chat')) + '</label><input type="checkbox" id="fpFilter" aria-label="' + esc(T('Filter profanity in chat')) + '" data-set="chat.filter"' + (c.filter ? ' checked' : '') + '></div>'
			+ noteP('Hides rude words and names on your screen only, in all nine languages. What others see does not change.')
			+ '<div class="st-row st-check"><label for="fpQChat">' + esc(T('Typed chat in quick matches')) + '</label><input type="checkbox" id="fpQChat" aria-label="' + esc(T('Typed chat in quick matches')) + '" data-set="chat.quick"' + (c.quick ? ' checked' : '') + '></div>'
			+ noteP('The others in a quick match may be strangers. With this on, those who have it on too read what you write there, under your mercenary\'s name, and you read what they write.')
			+ '<h4>' + esc(T('Blocked players')) + '</h4>' + (c.blocked.length ? c.blocked.map((n, i) => '<div class="st-row"><label><bdi>' + esc(name(n)) + '</bdi></label><button class="st-key" data-unblock="' + i + '">' + esc(T('Unblock')) + '</button></div>').join('') : noteP('Nobody. Block someone by their name in the chat.'))
			+ head('Voice') + row('How to talk', pick('voice.mode', S.voice.mode, [['push', T('Hold a key')], ['open', T('Open microphone')]])) + row('Voice chat volume', range('voice.vol', S.voice.vol, 0, 100, 5, '%'))
			+ noteP('Voice is off until you turn it on in the open chat, and off again when you leave. With the microphone open, your team hears you whenever you speak.');
	}
	function draw() {
		const tabs = ['Graphics, audio and HUD', 'Controls', 'Language and accessibility'], top = el.scrollTop;
		el.innerHTML = '<div class="st-tabs" role="tablist">' + tabs.map((t, i) => '<button role="tab" aria-selected="' + (i == tab) + '" data-tab="' + i + '"' + (i == tab ? ' class="on"' : '') + '>' + esc(T(t)) + '</button>').join('') + '</div><div class="st-page" id="fpSetPage">' + [page0, page1, page2][tab]() + '</div><p class="st-note">' + esc(T('Flashpoint\'s settings are its own: Rifthelm\'s stay as they are.')) + '</p>';
		el.scrollTop = top;
	}
	el.onclick = e => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.tab) { tab = +b.dataset.tab; stop(); draw(); return }
		if (b.dataset.bind) { stop(); wait = {a: b.dataset.bind, slot: +b.dataset.kslot}; note = ''; draw(); listen(); return }
		if (b.dataset.unblock) { const n = S.chat.blocked[+b.dataset.unblock]; S.chat.blocked = S.chat.blocked.filter(x => x !== n); if (env.unblock) env.unblock(n); env.apply('chat'); draw(); return }
		if (b.dataset.reset) { stop(); S.controls = DEFAULTS().controls; note = ''; env.apply('controls'); draw() }
	};
	el.oninput = e => { const t = e.target; if (t.type == 'range') { const o = t.nextElementSibling; o.textContent = t.value + o.textContent.replace(/^[\d.]+/, ''); set(t.dataset.set, +t.value, true) } };
	el.onchange = e => { const t = e.target; if (t.type == 'checkbox') { set(t.dataset.set, t.checked, true); return } if (t.tagName != 'SELECT') return; const v = t.value; set(t.dataset.set, v == '1' ? true : v == '0' ? false : v) };
	/* rebinding: the next key (Esc cancels; Backspace or Delete unbinds), mouse button or wheel, or gamepad button */
	let raf = 0;
	function stop() { removeEventListener('keydown', onKey, true); removeEventListener('mousedown', onMouse, true); removeEventListener('wheel', onWheel, true); removeEventListener('contextmenu', noMenu, true); cancelAnimationFrame(raf); wait = null }
	function finish(code) {
		const w = wait; stop();
		if (code !== undefined && w) { const took = rebind(S, w.a, w.slot, code); note = took.length ? T('Taken from {a}', {a: took.map(a => T(ACTIONS[a][0])).join(', ')}) : '';
			if (/^(Control|Meta|Alt)/.test(code || '')) note = (note ? note + ' ' : '') + T('A browser keeps some keys pressed with Ctrl, Alt or the system key to itself (Ctrl+W closes the window): a game\'s key there may not work.'); env.apply('controls') }
		draw();
	}
	function onKey(e) { if (!wait) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.code == 'Escape') return finish(); if ((e.code == 'Backspace' || e.code == 'Delete')) return finish(null); if (wait.slot == 2) return; finish(e.code) }
	function onMouse(e) { if (!wait || wait.slot == 2) return; e.preventDefault(); e.stopImmediatePropagation(); finish('mouse:' + e.button) }
	function onWheel(e) { if (!wait || wait.slot == 2 || !e.deltaY || /^talk/.test(wait.a)) return;   /* (a wheel cannot be held) */ e.preventDefault(); e.stopImmediatePropagation(); finish(e.deltaY < 0 ? 'wheel:up' : 'wheel:down') }
	function noMenu(e) { e.preventDefault() }
	function listen() {
		/* (the click that asked is still going on: the mouse is listened for from the next moment) */
		addEventListener('keydown', onKey, true); setTimeout(() => { if (wait) { addEventListener('mousedown', onMouse, true); addEventListener('wheel', onWheel, {capture: true, passive: false}); addEventListener('contextmenu', noMenu, true) } }, 0);
		const held = new Set(); let first = true;
		const poll = () => {
			let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) } catch (e) {}
			if (g) g.buttons.forEach((b, i) => { const on = b && (b.pressed || b.value > 0.5); if (on && !first && !held.has(i) && wait && wait.slot == 2) return finish(i); on ? held.add(i) : held.delete(i) });
			first = false; if (wait) raf = requestAnimationFrame(poll);
		};
		raf = requestAnimationFrame(poll);
	}
	draw();
	return {redraw: draw, close: stop, busy: () => !!wait, get tab() { return tab }};
}

const RiftFpSettings = {V, DEFAULTS, ACTIONS, GROUPS, PADDABLE, PALETTES, RETCOL, sanitise, migrate, keysOf, padOf, keyMap, padMap, rebind, lowPower, reduceFlash, vol, viewOf, keyName, open};
if (typeof module != 'undefined') module.exports = RiftFpSettings; else root.RiftFpSettings = RiftFpSettings;
})(typeof window != 'undefined' ? window : globalThis);
