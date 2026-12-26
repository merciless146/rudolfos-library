/* Rifthelm: Flashpoint 0.9.0's settings, without a browser (fp-settings.js; the owner, 2026-12-17: "Add graphics/audio/controls
   settings to Flashpoint's escape menu similar to how they appear in Rifthelm's, but designed for Flashpoint's own gameplay.
   Keep setting selections for Rifthelm and Flashpoint separate."): what is kept is whole and valid whatever was read; the first
   settings made from the mercenary's own and Rifthelm's language; keys rebound and taken from elsewhere; what the keys are; the
   sound's volumes; every string shown in Rudolf OS's nine languages.
     node tests/flashpoint_settings_t.js */
global.window = global;
const path = require('path'), fs = require('fs');
const W = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Fs = require(W + '/flashpoint/fp-settings.js'), I = require(W + '/i18n.js'), STR = Object.assign({}, require(W + '/chatui.js').WORDS /* (chat's, shared with Rifthelm) */, require(W + '/voiceui.js').WORDS /* (and voice's) */, require(W + '/flashpoint/fp-strings.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const LANGS = I.LANGS.map(l => l[0]);

const D = Fs.DEFAULTS();
ok('1. nothing, or junk, read: the defaults, whole', JSON.stringify(Fs.sanitise(null, LANGS)) == JSON.stringify(D) && JSON.stringify(Fs.sanitise({graphics: 7, audio: 'x', controls: [], lang: 5}, LANGS)) == JSON.stringify(D));
const S1 = Fs.sanitise({graphics: {quality: 'ultra', res: 20, fov: 200, aa: 'on'}, audio: {on: false, master: 140, voices: -3, radio: 55.4}, hud: {reticle: 'heart', radio: 99, size: 120},
	controls: {mouseSens: 9999, deadzone: -4, crouch: 'toggle', aim: 'sometimes', keys: {jump: ['KeyF', 'Escape'], fire: ['KeyF', 'mouse:0'], bash: ['<script>', 'wheel:up', 'KeyB']}, pad: {jump: 3, swap: 3, fire: 99, use: 2}},
	lang: 'xx', a11y: {palette: 'rg', flash: 'never', captions: true}}, LANGS);
ok('2. values held to their ranges and lists; an unknown language follows Rudolf OS',
	S1.graphics.quality == 'high' && S1.graphics.res == 50 && S1.graphics.fov == 90 && S1.graphics.aa == 'on' && S1.audio.on === false && S1.audio.master == 100 && S1.audio.voices == 0 && S1.audio.radio == 55
	&& S1.hud.reticle == 'cross' && S1.hud.radio == 8 && S1.hud.size == 120 && S1.controls.mouseSens == 300 && S1.controls.deadzone == 0 && S1.controls.crouch == 'toggle' && S1.controls.aim == 'hold'
	&& S1.lang == 'os' && S1.a11y.palette == 'rg' && S1.a11y.flash == 'os' && S1.a11y.captions === true, S1);
ok('3. keys: Esc never bound (it always pauses), a key on one action only, nothing that isn\'t a key; a gamepad button on one action only',
	JSON.stringify(S1.controls.keys.jump) == '["KeyF",null]' && JSON.stringify(S1.controls.keys.fire) == '[null,"mouse:0"]' && JSON.stringify(S1.controls.keys.bash) == '[null,"wheel:up"]'
	&& S1.controls.pad.jump == 3 && !('swap' in S1.controls.pad) && !('fire' in S1.controls.pad) && S1.controls.pad.use == 2, S1.controls);
const M = Fs.migrate({sens: 1.5, vol: 0.6, shoulder: -1, fp: false}, 'de', LANGS), M2 = Fs.migrate({sens: 0.4, vol: 0, shoulder: 1, fp: true}, 'os', LANGS), M3 = Fs.migrate(null, 'nope', LANGS);
ok('4. the first settings: the mercenary\'s turning speed, volume and view, and Rifthelm\'s language',
	M.controls.mouseSens == 150 && M.controls.padSens == 150 && M.touch.sens == 150 && M.audio.master == 60 && M.controls.view == 'left' && M.lang == 'de'
	&& M2.controls.mouseSens == 40 && M2.audio.master == 0 && M2.controls.view == 'first' && M2.lang == 'os' && M3.lang == 'os' && M3.audio.master == 80, {M, M2});
const km = Fs.keyMap(D);
ok('5. the default keys as 0.8.0 had them, and Esc and P pause; crouching on C and Z, no longer on Ctrl (Ctrl+W closes a browser\'s window)',
	km.KeyW == 'forward' && km.ArrowUp == 'forward' && km.KeyS == 'back' && km.KeyA == 'left' && km.KeyD == 'right' && km.ShiftLeft == 'sprint' && km.Space == 'jump' && km['mouse:0'] == 'fire' && km['mouse:2'] == 'ads'
	&& km['mouse:1'] == 'bash' && km.KeyX == 'bash' && km.KeyR == 'reload' && km.KeyQ == 'swap' && km.Digit1 == 'w1' && km.Digit3 == 'w3' && km.KeyG == 'nade' && km.KeyE == 'use' && km.KeyF == 'use'
	&& km.KeyV == 'shoulder' && km.KeyT == 'view' && km.KeyL == 'lamp' && km.KeyN == 'nv' && km.Tab == 'scores' && km.Escape == 'pause' && km.KeyP == 'pause'
	&& km.KeyC == 'crouch' && km.KeyZ == 'crouch' && !km.ControlLeft && !km.ControlRight, km);
const pm = Fs.padMap(D);
ok('6. the gamepad\'s buttons as 0.8.0 had them; the injector on the reload button (held) until it has its own',
	pm.fire == 7 && pm.ads == 6 && pm.jump == 0 && pm.crouch == 1 && pm.reload == 2 && pm.swap == 3 && pm.nade == 5 && pm.bash == 4 && pm.sprint == 10 && pm.view == 11 && pm.scores == 8 && pm.pause == 9 && pm.lamp == 12 && pm.nv == 13 && !('use' in pm), pm);
const S2 = Fs.DEFAULTS(), took = Fs.rebind(S2, 'jump', 0, 'KeyF'), k2 = Fs.keyMap(S2);
ok('7. a key rebound: taken from the action that had it (F from Inject and repair), which keeps its other key',
	took.join() == 'use' && k2.KeyF == 'jump' && k2.KeyE == 'use' && !k2.Space && JSON.stringify(Fs.keysOf(S2, 'use')) == '["KeyE",null]', {took, k2});
const t2 = Fs.rebind(S2, 'jump', 1, 'mouse:4'), t3 = Fs.rebind(S2, 'swap', 0, 'wheel:down'), t4 = Fs.rebind(S2, 'use', 2, 0), t5 = Fs.rebind(S2, 'nade', 1, null);
const k3 = Fs.keyMap(S2), p3 = Fs.padMap(S2);
ok('8. a mouse button, the wheel; a gamepad button taken from another action (A from jump to the injector); unbinding', k3['mouse:4'] == 'jump' && k3['wheel:down'] == 'swap' && !k3.KeyQ
	&& p3.use == 0 && !('jump' in p3) && t4.join() == 'jump' && JSON.stringify(Fs.keysOf(S2, 'nade')) == '["KeyG",null]' && t2.join() == 'talkRoom' /* (Mouse 5 talks to everyone, until it is given to something else) */ && !t3.length && !t5.length, {k3, p3});
{ const R2 = Fs.sanitise(JSON.parse(JSON.stringify(S2)), LANGS), srt = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
	ok('9. what was rebound survives being kept and read again', srt(Fs.keyMap(R2)) == srt(Fs.keyMap(S2)) && srt(Fs.padMap(R2)) == srt(Fs.padMap(S2)), R2.controls) }
ok('10. keys as they read', Fs.keyName('KeyW') == 'W' && Fs.keyName('Digit2') == '2' && Fs.keyName('ShiftLeft') == 'L Shift' && Fs.keyName('mouse:0') == '🖱 Left click' && Fs.keyName('mouse:0', null, true) == 'Left click'
	&& Fs.keyName(7) == '🎮 RT' && Fs.keyName(0, null, true) == 'A' && Fs.keyName(null) == 'Unbound' && Fs.keyName('wheel:up') == '🖱 Wheel up');
const S3 = Fs.DEFAULTS(); S3.audio.master = 50; S3.audio.voices = 40;
ok('11. each sound at the master volume times its own; none with the sound off', Math.abs(Fs.vol(S3, 'voices') - 0.2) < 1e-9 && Math.abs(Fs.vol(S3, 'arms') - 0.4) < 1e-9 && Math.abs(Fs.vol(S3) - 0.5) < 1e-9 && (S3.audio.on = false, Fs.vol(S3, 'arms') === 0));
const S4 = Fs.DEFAULTS();
ok('12. low-power mode (Auto: on a phone), reduced flashing (Follow Rudolf OS), the view a battle starts in',
	!Fs.lowPower(S4, false) && Fs.lowPower(S4, true) && (S4.graphics.power = 'on', Fs.lowPower(S4, false)) && (S4.graphics.power = 'off', !Fs.lowPower(S4, true))
	&& Fs.reduceFlash(S4, true) && !Fs.reduceFlash(S4, false) && (S4.a11y.flash = 'on', Fs.reduceFlash(S4, false)) && JSON.stringify(Fs.viewOf(S4)) == '{"side":1,"fp":false}' && (S4.controls.view = 'left', Fs.viewOf(S4).side == -1) && (S4.controls.view = 'first', Fs.viewOf(S4).fp));
/* the strings: every one the settings and the new prompts and captions show */
const src = f => fs.readFileSync(W + '/flashpoint/' + f, 'utf8'), want = new Set();
const grab = (s, re) => { for (const m of s.matchAll(re)) want.add(m[1].replace(/\\'/g, "'")) };
grab(src('fp-settings.js'), /\b(?:T|row|head|noteP)\('((?:[^'\\]|\\.)+)'/g);
for (const a of Object.values(Fs.ACTIONS)) want.add(a[0]); for (const g of Fs.GROUPS) want.add(g[0]);
grab(src('fp-game.js'), /(?:revive|repair|mend|giveup): '(Hold \{k\}(?:[^'\\]|\\.)+)'/g); grab(src('fp-game.js'), /cap\('\w+', '((?:[^'\\]|\\.)+)'/g); grab(src('fp-hud.js'), /tr\('(\{n\} frames a second)'/g);
['Right: move · left: look · the buttons fire, aim, jump and more', 'ahead', 'behind', 'to the right', 'to the left', 'Settings', 'Back', 'Graphics, audio and HUD', 'Controls', 'Language and accessibility'].forEach(x => want.add(x));
const gaps = [];
for (const s of want) { if (!/[A-Za-z]/.test(s)) continue; const i = I.EN.indexOf(s);
	for (const l of LANGS.slice(1)) if (!(STR[s] && STR[s][l]) && !(i >= 0 && I.TR[l] && I.TR[l][i])) gaps.push(s + ' [' + l + ']') }
ok('13. every string the settings, the prompts and the captions show has its eight translations (' + want.size + ' strings)', want.size > 100 && !gaps.length, gaps.slice(0, 12));
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
