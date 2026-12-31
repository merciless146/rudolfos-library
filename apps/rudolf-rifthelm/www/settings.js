/* ===== Rifthelm: settings =====
   Three pages, opened from the pause screen:
   - Graphics, audio and HUD: quality, (0.5.3) low-power mode, resolution, field of view, glow, the frame rate; master, engines and ambience,
     effects, alerts; the HUD's size and opacity, how many messages and for how long, the scanner and markers.
   - Controls: every action's two keys and gamepad button, rebound by pressing what you want (a key taken from
     another action is moved, and the menu says from which); mouse sensitivity, mouse left and right to yaw or to roll
     (0.7.5: yaw by default) and inverted mouse pitch, gamepad pitch and dead zone; a reset.
     (0.5.3) The touch controls: shown (Auto, On, Off), their size, a left-handed layout, opacity and sensitivity.
   - Language and accessibility: the languages Rudolf OS offers (i18n.js); reduced flashing (or as Rudolf OS
     says), reduced motion, a colour-blind palette, a high-contrast HUD, and captions for the sounds.
   The settings are kept in the save (save.js keeps them through a new game) and sanitised there with sanitise().
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const I = root.RiftI18n || (typeof module != 'undefined' ? require('./i18n.js') : null), T = (s, v) => I ? I.T(s, v) : s;
/* (0.5.3) the touch controls' own settings: touch.js */
const Tc = root.RiftTouch || (typeof module != 'undefined' ? require('./touch.js') : null);
const Vu = root.RiftVoiceUI || (typeof module != 'undefined' ? require('./voiceui.js') : null);
/* (Ultra worlds Part 7) the Ultra quality's effects, each with its own switch: ultra.js */
const Ux = root.RiftUltra || (typeof module != 'undefined' ? require('./ultra.js') : null);

const DEFAULTS = () => ({
	graphics: {quality: 'high', res: 100, fov: 70, glow: true, fps: false, aa: 'auto', autoRes: true, power: 'auto', fx: Ux.DEFAULTS()},   /* (quality: high, low or ultra; Ultra is never the default. fx: Ultra's effects) */
	audio: {on: true, master: 80, engines: 80, effects: 80, alerts: 100, space: 'speakers', music: true, musicVol: 60, ambient: 100, combat: 100},   /* (music.js: the music, its volume, and the quiet and the fighting pieces' own; space, 0.8.0: 3D sound for headphones, speakers, or off) */
	hud: {size: 100, opacity: 100, messages: 3, msgTime: 8, scanner: true, prograde: true, lead: true, orbits: true, damage: true},
	/* the control scheme (Simple: the core keys, the rest in the radial menu, and the assists on; Full: every key) and
	   the assists, each on or off whatever the scheme */
	controls: {keys: {}, mice: 1, mouseSens: 100, mouseRoll: false, invertMouse: false, invertPad: false, deadzone: 12, scheme: 'simple', autoGear: true, autoLights: true, landAssist: true, routeBy: 'jumps', autoRoute: true, routeRift: true},
	lang: 'os',   /* follow Rudolf OS (or the browser) */
	touch: Tc.DEFAULTS(),   /* (0.5.3) shown (auto, on, off), size, left-handed, opacity, sensitivity */
	a11y: {flash: 'os', motion: false, palette: 'off', contrast: false, captions: false},
	chat: {filter: true, blocked: []},   /* (0.9.112) the profanity filter, and the names blocked (chat.js) */
	voice: Vu.DEFAULTS(),   /* (voiceui.js) how one talks, others' loudness together, and each one's own by name */
	hints: {on: true, seen: []},   /* the first-time hints (cruisewords.js), and those shown already */
	mapGrid: false,   /* (the star map's sector grid: sectors.js) */
	drones: {auto: false},   /* (collector drones go out by themselves: drones.js) */
	wing: {safety: true},   /* (0.9.118) the breaker safety: on, no cruisebreaker works between you and the wing's other pilots (wingcruise.js) */
	yard: {tab: 'role', ref: 'auto', scale: 'class'}});   /* (0.9.53) the shipyard card's profile tab and its size reference */

/* the actions on the Controls page, in groups (the debug keys aren't listed) */
const GROUPS = [
	['Flight', ['pitchDown', 'pitchUp', 'rollLeft', 'rollRight', 'yawLeft', 'yawRight', 'faster', 'slower', 'stop', 'strafeL', 'strafeR', 'strafeU', 'strafeD', 'fa', 'gear']],
	['Combat and analysis', ['mode', 'fire', 'fire2', 'missile', 'flare', 'target', 'navTarget', 'hostile', 'manifest', 'breaker']],
	['Navigation', ['navList', 'cruise', 'jump', 'dock', 'map', 'route', 'home', 'showOrrery', 'scope', 'orbits']],
	['Ship', ['hatch', 'lights', 'nightVision', 'cloak', 'systems']],
	['Interface', ['radial', 'view', 'mouse', 'chat', 'chatChannel', 'talk', 'talkRoom', 'help', 'pause']]];
/* (the owner, 2026-12-29: "Controls in settings will have a separate category for L/XL ships that only applies to gameplay for
   them", the two named "XS/S/M Ship Controls" and "L/XL/Capital Controls"; docs/plan-rifthelm-big-ships.md, Part 4.) A big ship is
   commanded, not flown (helm.js), so it has its own actions and its own keys:
   - BIG_GROUPS: the big ships' actions. A key may be used once here and once among the small ships' (Q strafes a fighter and
     tells a cruiser to approach): only the side of the ship being flown is live (effective).
   - SHARED: what works the same in every ship (the map, the telescope, chat, pause): a key of these is taken on both sides.
   Every other action of GROUPS is the small ships' alone. */
const BIG_GROUPS = [
	['Orders', ['bigApproach', 'bigOrbit', 'bigRange', 'bigAlign', 'bigStop']],
	['Speed', ['bigFaster', 'bigSlower']],
	['Targets', ['bigLock', 'bigUnlock', 'bigNext', 'bigOverview']],
	['Weapons and modules', ['bigSlot1', 'bigSlot2', 'bigSlot3', 'bigSlot4', 'bigSlot5', 'bigSlot6', 'bigSlot7', 'bigSlot8', 'bigSlot9', 'bigSlot0']]];
const SHARED = ['cruise', 'jump', 'dock', 'mode', 'map', 'route', 'home', 'showOrrery', 'scope', 'orbits', 'manifest', 'systems', 'hatch', 'radial', 'view', 'mouse', 'chat', 'chatChannel', 'talk', 'talkRoom', 'help', 'pause'];
const BIG = BIG_GROUPS.flatMap(g => g[1]);
const CATEGORY = {small: 'XS/S/M Ship Controls', big: 'L/XL/Capital Controls', both: 'All ships'};
const sideOf = a => BIG.includes(a) ? 'big' : SHARED.includes(a) ? 'both' : 'small';
const clash = (a, b) => { const x = sideOf(a), y = sideOf(b); return x == 'both' || y == 'both' || x == y };
/* the Simple scheme lists only these; the rest are in the radial menu (~), and still work if bound */
const SIMPLE = ['pitchDown', 'pitchUp', 'rollLeft', 'rollRight', 'yawLeft', 'yawRight', 'faster', 'slower', 'stop', 'strafeL', 'strafeR', 'strafeU', 'strafeD',
	'mode', 'fire', 'fire2', 'missile', 'target', 'navTarget', 'navList', 'hostile', 'breaker', 'cruise', 'jump', 'dock', 'map', 'route', 'scope', 'radial', 'view', 'chat', 'chatChannel', 'talk', 'talkRoom', 'help', 'pause'];
/* picking a scheme sets the assists to its defaults (each can be changed after) */
function applyScheme(S, scheme) { const on = scheme == 'simple'; Object.assign(S.controls, {scheme, autoGear: true, autoLights: on, landAssist: on, autoRoute: on}) }
const ACTION = {pitchDown: 'Pitch down', pitchUp: 'Pitch up', rollLeft: 'Roll left', rollRight: 'Roll right', yawLeft: 'Yaw left', yawRight: 'Yaw right', faster: 'Throttle up', slower: 'Throttle down', stop: 'Throttle to zero',
	strafeL: 'Strafe left', strafeR: 'Strafe right', strafeU: 'Strafe up', strafeD: 'Strafe down', fa: 'Flight assist', gear: 'Landing gear', lights: 'Spotlights', nightVision: 'Night vision', cloak: 'Cloaking device', mode: 'Combat / analysis mode', radial: 'Radial menu', fire: 'Fire', fire2: 'Fire secondary', missile: 'Missile', flare: 'Flare', target: 'Target in reticle (hold + wheel: module)', hostile: 'Nearest hostile',
	bigApproach: 'Approach', bigOrbit: 'Orbit', bigRange: 'Keep at range', bigAlign: 'Align', bigStop: 'Stop', bigFaster: 'Speed up', bigSlower: 'Speed down', bigLock: 'Lock target', bigUnlock: 'Unlock target', bigNext: 'Next locked target', bigOverview: 'Overview',
	bigSlot1: 'Slot 1', bigSlot2: 'Slot 2', bigSlot3: 'Slot 3', bigSlot4: 'Slot 4', bigSlot5: 'Slot 5', bigSlot6: 'Slot 6', bigSlot7: 'Slot 7', bigSlot8: 'Slot 8', bigSlot9: 'Slot 9', bigSlot0: 'Slot 10',
	navTarget: 'Next navigation target', navList: 'Navigation list (hold + wheel)', scope: 'Telescope (in cruise, at the lowest speed)', orbits: 'Orbital lines', cruise: 'Cruise', jump: 'Jump', dock: 'Request docking', map: 'Star map', route: 'Plot route', home: 'Map: back to you', showOrrery: 'Map: show in orrery', manifest: 'Manifest: cargo or passengers', breaker: 'Cruisebreaker', hatch: 'Cargo hatch', systems: 'Internal systems', view: 'Camera view', mouse: 'Mouse flight', chat: 'Chat: write a line', chatChannel: 'Chat: change channel', talk: 'Talk to your team (hold)', talkRoom: 'Talk to the system (hold)', help: 'Controls help', pause: 'Pause'};

/* how a key or gamepad button reads */
const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L-stick', 'R-stick', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →'];
const NAMED = {ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl', AltLeft: 'L Alt', AltRight: 'R Alt',
	Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Backquote: '`', Equal: '=', Minus: '-', Escape: 'Esc', Backspace: 'Backspace', Enter: 'Enter', Tab: 'Tab',
	NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadEnter: 'Num Enter', NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', Insert: 'Ins', Delete: 'Del', CapsLock: 'Caps'};
/* mouse buttons and the wheel (0.3.4, gamekit 1.2.0) */
const MOUSE = ['Left click', 'Middle click', 'Right click', 'Mouse 4', 'Mouse 5'];
function keyName(c) {
	if (!c) return '—';
	if (c.startsWith('mouse:')) { const n = +c.slice(6); return '🖱 ' + (MOUSE[n] ? T(MOUSE[n]) : 'Mouse ' + (n + 1)) }
	if (c == 'wheel:up') return '🖱 ' + T('Wheel up');
	if (c == 'wheel:down') return '🖱 ' + T('Wheel down');
	if (c.startsWith('pad:')) { const n = c.slice(4); return '🎮 ' + (/^\d+$/.test(n) ? PAD[+n] || 'B' + n : n.replace('axis', 'Axis ')) }
	if (NAMED[c]) return NAMED[c];
	if (/^Key[A-Z]$/.test(c)) return c.slice(3);
	if (/^Digit\d$/.test(c)) return c.slice(5);
	if (/^Numpad\d$/.test(c)) return 'Num ' + c.slice(6);
	return c;
}

/* ---------- keeping it sane ---------- */
const num = (v, lo, hi, d) => typeof v == 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
const bool = (v, d) => typeof v == 'boolean' ? v : d;
const one = (v, list, d) => list.includes(v) ? v : d;
const CODE = /^(pad:(\d{1,2}|axis\d[+-])|mouse:\d|wheel:(up|down)|[A-Za-z0-9]{1,24})$/;
/* old saves kept {quality, sound}: they carry over */
function sanitise(x, actions, langs) {
	const D = DEFAULTS(); if (!x || typeof x != 'object') return D;
	const g = x.graphics || {}, a = x.audio || {}, h = x.hud || {}, c = x.controls || {}, y = x.a11y || {};
	const keys = {};
	if (c.keys && typeof c.keys == 'object') for (const [k, v] of Object.entries(c.keys)) if ((!actions || actions.includes(k)) && Array.isArray(v)) keys[k] = v.filter(z => typeof z == 'string' && CODE.test(z)).slice(0, 3);
	/* (before 0.3.4 the left mouse button always fired: a Fire the player rebound gets it, unless something else has it) */
	if (c.mice !== 1 && keys.fire && !Object.values(keys).some(v => v.includes('mouse:0'))) keys.fire = [...keys.fire.filter(z => !z.startsWith('pad:')).slice(0, 1), 'mouse:0', ...keys.fire.filter(z => z.startsWith('pad:'))];
	return {
		graphics: {quality: one(g.quality || x.quality, ['high', 'low', 'ultra'], 'high'), res: num(g.res, 50, 100, 100), fov: num(g.fov, 50, 100, 70), glow: bool(g.glow, true), fps: bool(g.fps, false), aa: one(g.aa, ['auto', 'on', 'off'], 'auto'), autoRes: bool(g.autoRes, true), power: one(g.power, ['auto', 'on', 'off'], 'auto'), fx: Ux.sanitise(g.fx)},
		audio: {on: bool(a.on, x.sound === undefined ? true : x.sound !== false), master: num(a.master, 0, 100, 80), engines: num(a.engines, 0, 100, 80), effects: num(a.effects, 0, 100, 80), alerts: num(a.alerts, 0, 100, 100), music: bool(a.music, true), musicVol: num(a.musicVol, 0, 100, 60), ambient: num(a.ambient, 0, 100, 100), combat: num(a.combat, 0, 100, 100), space: ['headphones', 'speakers', 'off'].includes(a.space) ? a.space : 'speakers'},
		hud: {size: num(h.size, 75, 150, 100), opacity: num(h.opacity, 30, 100, 100), messages: num(h.messages, 0, 8, 3), msgTime: num(h.msgTime, 3, 20, 8), scanner: bool(h.scanner, true), prograde: bool(h.prograde, true), lead: bool(h.lead, true), orbits: bool(h.orbits, true), damage: bool(h.damage, true)},
		controls: (() => {
			/* (a player from before the schemes keeps Full, the keys they know; a new one starts Simple) */
			const scheme = one(c.scheme, ['simple', 'full'], x.controls ? 'full' : 'simple'), on = scheme == 'simple';
			return {keys, mice: 1, mouseSens: num(c.mouseSens, 25, 300, 100), mouseRoll: bool(c.mouseRoll, false), invertMouse: bool(c.invertMouse, false), invertPad: bool(c.invertPad, false), deadzone: num(c.deadzone, 0, 40, 12),
				scheme, autoGear: bool(c.autoGear, true), autoLights: bool(c.autoLights, on), landAssist: bool(c.landAssist, on), autoRoute: bool(c.autoRoute, on), routeBy: one(c.routeBy, ['jumps', 'fuel'], 'jumps'), routeRift: bool(c.routeRift, true)};   /* (routeRift: routes may go through the Rift, with a phaser: travel.js riftRoute) */
		})(),
		touch: Tc.sanitise(x.touch),
		lang: x.lang == 'os' || (langs || ['en']).includes(x.lang) ? x.lang : D.lang,
		a11y: {flash: one(y.flash, ['os', 'on', 'off'], 'os'), motion: bool(y.motion, false), palette: one(y.palette, ['off', 'rg', 'by'], 'off'), contrast: bool(y.contrast, false), captions: bool(y.captions, false)},
		chat: (h => ({filter: bool(h.filter, true), blocked: (Array.isArray(h.blocked) ? h.blocked : []).filter(n => typeof n == 'string' && n && n.length <= 60).slice(-200)}))(x.chat || {}),
		voice: Vu.sanitise(x.voice),
		hints: (h => ({on: bool(h.on, true), seen: [...new Set((Array.isArray(h.seen) ? h.seen : []).filter(n => typeof n == 'string' && /^[a-z]{2,12}$/.test(n)))].slice(0, 40)}))(x.hints || {}),
		mapGrid: bool(x.mapGrid, false),
		drones: {auto: bool((x.drones || {}).auto, false)},
		wing: {safety: bool((x.wing || {}).safety, true)},
		yard: (yd => ({tab: one(yd.tab, ['role', 'size', 'paint'], 'role'), ref: typeof yd.ref == 'string' && /^[a-z]{2,12}$/.test(yd.ref) ? yd.ref : 'auto', scale: one(yd.scale, ['class', 'all'], 'class')}))(x.yard || {})};
}
/* what a save keeps of them: the newer groups only once something in one was changed. sanitise() gives a group left out as it
   begins, so they come back the same, and a new setting does not make every pilot's save longer */
const SPARE = ['chat', 'voice', 'hints', 'wing', 'yard'];
function slim(S) { const D = DEFAULTS(), out = Object.assign({}, S); for (const k of SPARE) if (JSON.stringify(out[k]) == JSON.stringify(D[k])) delete out[k];
	/* (Ultra's switches likewise: kept only once one of them is off) */
	if (out.graphics && JSON.stringify(out.graphics.fx) == JSON.stringify(D.graphics.fx)) { out.graphics = Object.assign({}, out.graphics); delete out.graphics.fx }
	return out }
const NEWER = ['chat', 'chatChannel', 'talk', 'talkRoom', 'breaker'];
/* the bindings in force: the defaults, with the player's changes over them */
function bindings(defaults, S) {
	const out = {}; for (const a in defaults) out[a] = (S.controls.keys[a] || defaults[a]).slice();
	/* (0.9.112) an action newer than the player's own keys does not take a key they had already given to another */
	for (const a of [...NEWER, ...BIG]) if (out[a] && !S.controls.keys[a]) out[a] = out[a].filter(c => !Object.keys(S.controls.keys).some(b => b != a && clash(a, b) && S.controls.keys[b].includes(c)));
	return out;
}
/* the keys that are live in the ship being flown: the other side's actions have none (so nothing else need ask which ship it is) */
function effective(defaults, S, big) { const B = bindings(defaults, S); for (const a in B) { const side = sideOf(a); if (side == (big ? 'small' : 'big')) B[a] = [] } return B }
/* bind a code to an action's slot (0, 1: keys; 2: the gamepad), taking it from any other action that had it on the same side
   (clash: a small ship's action and a big ship's may share a key) */
function rebind(defaults, S, action, slot, code) {
	const B = bindings(defaults, S), took = [];
	for (const a in B) if (a != action && clash(a, action) && B[a].includes(code)) { B[a] = B[a].filter(z => z != code); took.push(a); S.controls.keys[a] = B[a] }
	const keys = B[action].filter(z => !z.startsWith('pad:')), pads = B[action].filter(z => z.startsWith('pad:'));
	if (slot == 2) { pads.splice(0, 1, ...(code ? [code] : [])) } else { if (code) keys[slot] = code; else keys.splice(slot, 1) }
	S.controls.keys[action] = [...new Set([...keys.filter(Boolean), ...pads])];
	return took;
}

/* ---------- the menu ----------
   open(el, S, env): draws the settings into el (the pause screen's card). env: {defaults (the key map), apply(what),
   close(), langs, osLang() (Rudolf OS's shared language or null), nav (the browser's language)}. apply is told what changed ('graphics', 'audio', 'hud', 'controls', 'lang', 'a11y'). */
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function open(el, S, env) {
	let tab = 0, wait = null, note = '';
	const set = (path, v, quiet) => { const [a, b, c] = path.split('.'); if (path == 'controls.scheme') applyScheme(S, v); else if (c) S[a][b][c] = v; else if (b) S[a][b] = v; else S[a] = v; env.apply(a); if (!quiet) draw() };
	const onOff = (path, v) => '<select data-set="' + path + '"><option value="1"' + (v ? ' selected' : '') + '>' + esc(T('On')) + '</option><option value="0"' + (v ? '' : ' selected') + '>' + esc(T('Off')) + '</option></select>';
	const range = (path, v, lo, hi, step, unit) => '<span class="st-r"><input type="range" data-set="' + path + '" min="' + lo + '" max="' + hi + '" step="' + step + '" value="' + v + '"><output>' + v + (unit || '') + '</output></span>';
	const pick = (path, v, opts) => '<select data-set="' + path + '">' + opts.map(([k, l]) => '<option value="' + k + '"' + (k == v ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
	const row = (label, ctl, id) => '<div class="st-row"' + (id ? ' id="' + id + '"' : '') + '><label>' + esc(T(label)) + '</label>' + ctl + '</div>';
	const head = t => '<h3>' + esc(T(t)) + '</h3>';
	/* (0.9.64, docs/plan-rifthelm-perf.md Part 1) what draws the game (bench.js): the graphics chip's name, or that it is drawn in
	   software, which no setting makes fast */
	const drawnBy = () => { const B = root.RiftBench, r = B && B.renderer(); if (!r || !r.renderer) return '';
		return '<p class="st-note" id="stRenderer">' + esc(T('Drawn by: {r}', {r: B.shortName(r.renderer)})) + (r.software ? ' <span class="st-wait">' + esc(T('That is drawing in software, without the graphics chip: expect a low frame rate.')) + '</span>' : '') + '</p>' };
	function page0() {
		const g = S.graphics, a = S.audio, h = S.hud;
		/* (Ultra worlds Part 7) Ultra: chosen here and nowhere else; its effects, each with a switch, listed while it is chosen */
		const ultra = '<p class="st-note" id="stUltraNote">' + esc(T('Ultra adds effects over the finished frame, a nebula and a denser starfield. It needs a graphics chip, and low-power mode turns it off.')) + '</p>'
			+ (g.quality == 'ultra' ? '<h4 id="stUltraFx">' + esc(T('Ultra effects')) + '</h4>' + Ux.FX.map(k => row(Ux.LABEL[k], onOff('graphics.fx.' + k, g.fx[k]))).join('') + '<p class="st-note">' + esc(T('Reduce flashing and Reduce motion turn off the flicker of the flare and the film grain.')) + '</p>'
				+ (root.RiftMaps ? '<p class="st-note" id="stMaps" hidden>' + esc(T(root.RiftMaps.NONE)) + '</p>' : '') : '');
		return head('Graphics') + row('Quality', pick('graphics.quality', g.quality, [['low', T('Low')], ['high', T('High')], ['ultra', T('Ultra')]])) + ultra + row('Resolution', range('graphics.res', g.res, 50, 100, 5, '%')) + row('Field of view', range('graphics.fov', g.fov, 50, 100, 1, '°'))
			+ row('Automatic resolution', onOff('graphics.autoRes', g.autoRes)) + row('Antialiasing', pick('graphics.aa', g.aa, [['auto', T('Auto')], ['on', T('On')], ['off', T('Off')]])) + '<p class="st-note">' + esc(T('Automatic resolution lowers the resolution while the frame rate is under 30, and raises it again when there is room. Antialiasing changes take effect when the game next starts.')) + '</p>'
			+ row('Low-power mode', pick('graphics.power', g.power, [['auto', T('Auto')], ['on', T('On')], ['off', T('Off')]])) + '<p class="st-note">' + esc(T('Low-power mode draws fewer pixels and frames, low-detail models, nearer asteroids and less distant terrain detail. Auto turns it on for phones.')) + '</p>'
			+ row('Glow effects', onOff('graphics.glow', g.glow)) + row('Show frame rate', onOff('graphics.fps', g.fps)) + drawnBy()
			+ head('Audio') + row('Sound', onOff('audio.on', a.on)) + row('Master volume', range('audio.master', a.master, 0, 100, 5, '%')) + row('Engines and ambience', range('audio.engines', a.engines, 0, 100, 5, '%'))
			+ row('Effects', range('audio.effects', a.effects, 0, 100, 5, '%')) + row('Alerts and warnings', range('audio.alerts', a.alerts, 0, 100, 5, '%'))
			+ '<div class="st-row st-check"><label for="stMusic">' + esc(T('Music')) + '</label><input type="checkbox" id="stMusic" data-set="audio.music"' + (a.music ? ' checked' : '') + '></div>'
			+ row('Music volume', range('audio.musicVol', a.musicVol, 0, 100, 5, '%')) + row('Ambient music', range('audio.ambient', a.ambient, 0, 100, 5, '%')) + row('Combat music', range('audio.combat', a.combat, 0, 100, 5, '%'))
			+ row('3D sound', pick('audio.space', a.space, [['headphones', T('Headphones (all round)')], ['speakers', T('Speakers (left and right)')], ['off', T('Off')]]))
			+ head('HUD') + row('HUD size', range('hud.size', h.size, 75, 150, 5, '%')) + row('HUD opacity', range('hud.opacity', h.opacity, 30, 100, 5, '%')) + row('Messages shown', range('hud.messages', h.messages, 0, 8, 1))
			+ row('Message time', range('hud.msgTime', h.msgTime, 3, 20, 1, ' s')) + row('Scanner', onOff('hud.scanner', h.scanner)) + row('Velocity marker', onOff('hud.prograde', h.prograde)) + row('Lead marker', onOff('hud.lead', h.lead)) + row('Orbital lines', onOff('hud.orbits', h.orbits)) + row('Damage box', onOff('hud.damage', h.damage))
			+ row('First-time hints', onOff('hints.on', S.hints.on)) + '<p class="st-note">' + esc(T('A short note the first time you meet something new in flight. Turned off and on again, they are all shown once more.')) + '</p>';
	}
	function page1() {
		const B = bindings(env.defaults, S), c = S.controls, simple = c.scheme == 'simple';
		let out = head('Control scheme') + row('Control scheme', pick('controls.scheme', c.scheme, [['simple', T('Simple')], ['full', T('Full')]]))
			+ '<p class="st-note">' + esc(T(simple ? 'Simple: the core keys only, flight assist always on, and the assists below on. Everything else is in the radial menu (~).' : 'Full: every key, and flight assist yours to switch off.')) + '</p>'
			+ head('Assists') + row('Automatic landing gear', onOff('controls.autoGear', c.autoGear)) + row('Automatic spotlights', onOff('controls.autoLights', c.autoLights))
			+ row('Landing assist', onOff('controls.landAssist', c.landAssist)) + row('Automatic jumps along a route', onOff('controls.autoRoute', c.autoRoute)) + row('Routes plotted by', pick('controls.routeBy', c.routeBy, [['jumps', T('Fewest jumps')], ['fuel', T('Least fuel')]])) + row('Routes through the Rift (with a phaser)', onOff('controls.routeRift', c.routeRift))
			+ (env.big ? head('Collector drones') + row('Collector drones: automatic', onOff('drones.auto', S.drones.auto)) + '<p class="st-note">' + esc(T('On, the drones of a big ship go out by themselves when something on their list is in reach and there is room aboard.')) + '</p>' : '')
			+ head('Wing') + row('Breaker safety', onOff('wing.safety', S.wing.safety)) + '<p class="st-note">' + esc(T('While it is on, no cruisebreaker works between you and your wing. A contest between two of a wing needs both to have it off. It changes nothing about other ships.')) + '</p>'
			+ head('Keyboard and gamepad') + (wait ? '<p class="st-wait">' + esc(T(wait.slot == 2 ? 'Press a key or gamepad button (Esc cancels)' : 'Press a key, a mouse button or the wheel (Esc cancels)')) + '</p>' : '') + (note ? '<p class="st-note">' + esc(note) + '</p>' : '');
		/* three categories: the small ships' own, the big ships' own, and what every ship has */
		const cats = [['small', GROUPS.map(([g, acts]) => [g, acts.filter(a => sideOf(a) == 'small')]), simple], ['big', BIG_GROUPS, false], ['both', GROUPS.map(([g, acts]) => [g, acts.filter(a => sideOf(a) == 'both')]), simple]];
		/* (env.big: the big ships' way of flying is on. Until it is, docs/plan-rifthelm-big-ships.md Part 7, the page is as it was: no headings, no big ships' keys) */
		for (const [cat, groups, only] of cats) { if (cat == 'big' && !env.big) continue; if (env.big) out += '<h3 class="st-cat" data-cat="' + cat + '">' + esc(T(CATEGORY[cat])) + '</h3>' + (cat == 'big' ? '<p class="st-note">' + esc(T('A big ship is commanded with the pointer: these keys give its orders. A key may be used once here and once among the keys of the small ships.')) + '</p>' : '');
		for (const [g, acts] of groups) {
			if (!acts.some(a => B[a] && (!only || SIMPLE.includes(a)))) continue;
			out += '<h4>' + esc(T(g)) + '</h4><table class="st-keys"><tr><th></th><th>' + esc(T('Key')) + '</th><th>' + esc(T('Key')) + '</th><th>' + esc(T('Gamepad')) + '</th></tr>';
			for (const a of acts) {
				if (!B[a] || (only && !SIMPLE.includes(a))) continue;
				const ks = B[a].filter(z => !z.startsWith('pad:')), pd = B[a].find(z => z.startsWith('pad:'));
				const cell = (slot, code) => '<td><button class="st-key' + (wait && wait.a == a && wait.slot == slot ? ' on' : '') + '" data-bind="' + a + '" data-slot="' + slot + '">' + esc(code ? keyName(code) : T('Unbound')) + '</button></td>';
				out += '<tr><td>' + esc(T(ACTION[a])) + '</td>' + cell(0, ks[0]) + cell(1, ks[1]) + cell(2, pd) + '</tr>';
			}
			out += '</table>';
		} }
		return out + head('Controls') + row('Mouse sensitivity', range('controls.mouseSens', c.mouseSens, 25, 300, 5, '%')) + row('Mouse left and right', pick('controls.mouseRoll', c.mouseRoll ? 1 : 0, [[0, T('Yaw')], [1, T('Roll')]])) + row('Invert mouse pitch', onOff('controls.invertMouse', c.invertMouse))
			+ row('Invert gamepad pitch', onOff('controls.invertPad', c.invertPad)) + row('Gamepad dead zone', range('controls.deadzone', c.deadzone, 0, 40, 1, '%'))
			+ head('Touch controls') + row('Show touch controls', pick('touch.show', S.touch.show, [['auto', T('Auto')], ['on', T('On')], ['off', T('Off')]])) + '<p class="st-note">' + esc(T('Auto shows them on a touch screen, and hides them while a keyboard, mouse or gamepad is in use.')) + '</p>'
			+ row('Touch control size', range('touch.size', S.touch.size, 75, 150, 5, '%')) + row('Left-handed layout', onOff('touch.left', S.touch.left)) + row('Touch control opacity', range('touch.opacity', S.touch.opacity, 20, 100, 5, '%'))
			+ row('Touch sensitivity', range('touch.sens', S.touch.sens, 25, 300, 5, '%'))
			+ '<p><button class="st-reset" data-reset="1">' + esc(T('Reset controls')) + '</button></p>';
	}
	function page2() {
		const y = S.a11y;
		return head('Language') + row('Language', pick('lang', S.lang, [['os', T('Follow Rudolf OS') + (I ? ' · ' + I.nameOf(I.resolve('os', env.osLang && env.osLang(), env.nav)) : '')]].concat((I ? I.LANGS : [['en', 'English']]).map(l => [l[0], l[1]])))) + '<p class="st-note">' + esc(T('The menus, the HUD and the controls are translated. The starport and flight messages are still in English.')) + '</p>'
			+ head('Accessibility') + row('Reduce flashing', pick('a11y.flash', y.flash, [['os', T('Follow Rudolf OS')], ['on', T('On')], ['off', T('Off')]])) + row('Reduce motion', onOff('a11y.motion', y.motion))
			+ row('Colour-blind palette', pick('a11y.palette', y.palette, [['off', T('Off')], ['rg', T('Red–green')], ['by', T('Blue–yellow')]])) + row('High-contrast HUD', onOff('a11y.contrast', y.contrast)) + row('Sound captions', onOff('a11y.captions', y.captions))
			+ chatPart();
	}
	/* (0.9.112) chat: the filter's checkbox, and the names blocked */
	function chatPart() {
		const c = S.chat, name = n => { const h = root.RiftChat; return h && c.filter ? h.filter(n, I ? I.lang() : 'en') : n };
		return head('Chat') + '<div class="st-row st-check"><label for="stFilter">' + esc(T('Filter profanity in chat')) + '</label><input type="checkbox" id="stFilter" data-set="chat.filter"' + (c.filter ? ' checked' : '') + '></div>'
			+ '<p class="st-note">' + esc(T('Hides rude words and names on your screen only, in all nine languages. What others see does not change.')) + '</p>'
			+ '<h4>' + esc(T('Blocked players')) + '</h4>' + (c.blocked.length ? c.blocked.map((n, i) => '<div class="st-row"><label><bdi>' + esc(name(n)) + '</bdi></label><button class="st-key" data-unblock="' + i + '">' + esc(T('Unblock')) + '</button></div>').join('') : '<p class="st-note">' + esc(T('Nobody. Block someone by their name in the chat.')) + '</p>')
			+ head('Voice') + row('How to talk', pick('voice.mode', S.voice.mode, [['push', T('Hold a key')], ['open', T('Open microphone')]])) + row('Voice chat volume', range('voice.vol', S.voice.vol, 0, 100, 5, '%'))
			+ '<p class="st-note">' + esc(T('Voice is off until you turn it on in the open chat, and off again when you leave. With the microphone open, your team hears you whenever you speak.')) + '</p>';
	}
	function draw() {
		const tabs = ['Graphics, audio and HUD', 'Controls', 'Language and accessibility'];
		el.innerHTML = '<h1 id="ovT">' + esc(T('Settings')) + '</h1><div class="st-tabs" role="tablist">' + tabs.map((t, i) => '<button role="tab" aria-selected="' + (i == tab) + '" data-tab="' + i + '"' + (i == tab ? ' class="on"' : '') + '>' + esc(T(t)) + '</button>').join('') + '</div><div class="st-page">' + [page0, page1, page2][tab]() + '</div>';
		/* (Ultra worlds Part 3, worldmaps.js) at Ultra on a computer without the maps' package, once worlds are drawn from it: that it is missing, and where it is had */
		const M = root.RiftMaps; if (M && M.USED && el.querySelector('#stMaps')) M.list().then(L => { const n = el.querySelector('#stMaps'); if (n) n.hidden = !!L });
	}
	el.onclick = e => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.tab) { tab = +b.dataset.tab; wait = null; note = ''; draw(); return }
		if (b.dataset.bind) { wait = {a: b.dataset.bind, slot: +b.dataset.slot}; note = ''; draw(); listen(); return }
		if (b.dataset.unblock) { const n = S.chat.blocked[+b.dataset.unblock]; S.chat.blocked = S.chat.blocked.filter(x => x !== n); if (env.unblock) env.unblock(n); env.apply('chat'); draw(); return }
		if (b.dataset.reset) { S.controls = DEFAULTS().controls; note = ''; env.apply('controls'); draw() }
	};
	el.oninput = e => { const t = e.target; if (t.type == 'range') { t.nextElementSibling.textContent = t.value + (t.nextElementSibling.textContent.replace(/^[\d.]+/, '')); set(t.dataset.set, +t.value, true) } };
	el.onchange = e => { const t = e.target; if (t.type == 'checkbox') return set(t.dataset.set, t.checked, true); if (t.tagName != 'SELECT') return; const v = t.value; set(t.dataset.set, v == '1' ? true : v == '0' ? false : v) };
	/* rebinding: the next key (Esc cancels, Backspace or Delete unbinds) or gamepad button */
	let raf = 0;
	function finish(code) {
		removeEventListener('keydown', onKey, true); removeEventListener('mousedown', onMouse, true); removeEventListener('wheel', onWheel, true); removeEventListener('contextmenu', noMenu, true); cancelAnimationFrame(raf);
		if (code !== undefined && wait) { const took = rebind(env.defaults, S, wait.a, wait.slot, code); note = took.length ? T('Taken from {a}', {a: took.map(a => T(ACTION[a] || a)).join(', ')}) : ''; env.apply('controls') }
		wait = null; draw();
	}
	function onKey(e) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code == 'Escape') return finish(); if ((e.code == 'Backspace' || e.code == 'Delete') && wait.slot < 2) return finish(null); if (wait.slot == 2) return; finish(e.code) }
	/* (a mouse button or the wheel, for a keyboard slot; the click that asked for it is already over) */
	function onMouse(e) { if (!wait || wait.slot == 2) return; e.preventDefault(); e.stopImmediatePropagation(); finish('mouse:' + e.button) }
	function onWheel(e) { if (!wait || wait.slot == 2 || !e.deltaY || /^talk/.test(wait.a)) return;   /* (a wheel cannot be held) */ e.preventDefault(); e.stopImmediatePropagation(); finish(e.deltaY < 0 ? 'wheel:up' : 'wheel:down') }
	function noMenu(e) { e.preventDefault() }
	function listen() {
		addEventListener('keydown', onKey, true); addEventListener('mousedown', onMouse, true); addEventListener('wheel', onWheel, {capture: true, passive: false}); addEventListener('contextmenu', noMenu, true);
		const held = new Set(); let first = true;
		const poll = () => {
			let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) } catch (e) {}
			if (g) g.buttons.forEach((b, i) => { const on = b && (b.pressed || b.value > 0.5); if (on && !first && !held.has(i)) { if (wait && wait.slot == 2) return finish('pad:' + i) } on ? held.add(i) : held.delete(i) });
			first = false; if (wait) raf = requestAnimationFrame(poll);
		};
		raf = requestAnimationFrame(poll);
	}
	draw();
	return {redraw: draw};
}

const RiftSettings = {BIG_GROUPS, SHARED, BIG, CATEGORY, sideOf, effective, SIMPLE, applyScheme, DEFAULTS, GROUPS, ACTION, keyName, sanitise, slim, bindings, rebind, open};
if (typeof module != 'undefined') module.exports = RiftSettings; else root.RiftSettings = RiftSettings;
})(typeof window != 'undefined' ? window : globalThis);
