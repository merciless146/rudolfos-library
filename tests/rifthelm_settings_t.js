/* Rifthelm's settings (settings.js) and languages (i18n.js), in node.
     node tests/rifthelm_settings_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const St = require(path.join(DIR, 'settings.js')), I = require(path.join(DIR, 'i18n.js')), Sv = require(path.join(DIR, 'save.js')), Tr = require(path.join(DIR, 'trade.js')), F = require(path.join(DIR, 'factions.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
try {
	/* the languages: Rudolf OS's own list */
	const OS = [['en', 'English', 'en-US'], ['es', 'Español (Spanish)', 'es-ES'], ['pt', 'Português (Portuguese)', 'pt-BR'], ['fr', 'Français (French)', 'fr-FR'], ['de', 'Deutsch (German)', 'de-DE'], ['ru', 'Русский (Russian)', 'ru-RU'], ['zh', '中文 (Chinese)', 'zh-CN'], ['ja', '日本語 (Japanese)', 'ja-JP'], ['ko', '한국어 (Korean)', 'ko-KR']];
	ok('1. the languages are the ones Rudolf OS offers in its settings, with its names and locales', JSON.stringify(I.LANGS) == JSON.stringify(OS));
	ok('2. every language has every string (and no blanks)', Object.keys(I.TR).length == 8 && Object.values(I.TR).every(l => l.length == I.EN.length && l.every(x => typeof x == 'string' && x.trim())));
	I.setLang('de'); const de = I.T('Settings'); I.setLang('ja'); const ja = I.T('Landing gear'); I.setLang('xx'); const back = I.lang();
	ok('3. T() gives the chosen language, English for anything untranslated, and an unknown language falls back to English', de == 'Einstellungen' && ja == '着陸脚' && back == 'en' && I.T('Unlisted string') == 'Unlisted string');
	I.setLang('fr');
	ok('4. holes are filled: "Taken from {a}"', I.T('Taken from {a}', {a: 'Tirer'}) == 'Retirée de Tirer');
	I.setLang('en');
	ok('5. a new pilot starts in the browser\'s language if Rudolf OS offers it, else English', I.guess('pt-BR') == 'pt' && I.guess('ko') == 'ko' && I.guess('it-IT') == 'en' && I.guess('') == 'en');
	/* every string the game asks for is in the list */
	const src = ['play.js', 'hud.js', 'settings.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
	const asked = new Set([...src.matchAll(/\b(?:tr|TT|T)\('([^']+)'/g)].map(m => m[1]));
	for (const v of Object.values(St.ACTION)) asked.add(v); for (const [g] of St.GROUPS) asked.add(g);
	const PLAY = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8'), cap = /const CAPTION = \{([\s\S]*?)\};/.exec(PLAY)[1];
	for (const m of cap.matchAll(/'([^']+)'/g)) asked.add(m[1]);
	/* (what's asked: anything that starts with a capital, as every string shown does; not ids like 'high' or 'audio.on') */
	/* (0.9.15: or among the keyed strings added beside the list, chooser.js's, in every language) */
	const CH = Object.assign({}, require(path.join(DIR, 'chooser.js')).STR, require(path.join(DIR, 'hud.js')).WORDS, require(path.join(DIR, 'manifest.js')).WORDS, require(path.join(DIR, 'cruisers.js')).WORDS, require(path.join(DIR, 'wingcruise.js')).WORDS, require(path.join(DIR, 'cruisewords.js')).WORDS, require(path.join(DIR, 'travelwords.js')).WORDS, require(path.join(DIR, 'story.js')).WORDS, require(path.join(DIR, 'navpick.js')).WORDS, require(path.join(DIR, 'navicons.js')).WORDS, require(path.join(DIR, 'chatui.js')).WORDS, require(path.join(DIR, 'voiceui.js')).WORDS, require(path.join(DIR, 'airwords.js')).WORDS, require(path.join(DIR, 'ultra.js')).WORDS, require(path.join(DIR, 'worldmaps.js')).WORDS),   /* (0.9.87: and those of these three) */
		 keyed = x => CH[x] && I.LANGS.slice(1).every(l => CH[x][l[0]]);
	const missing = [...asked].filter(x => /^[A-Z]/.test(x) && !I.EN.includes(x) && !keyed(x));
	ok('6. every menu, HUD, control and caption string the game asks for has its translations', !missing.length, missing);
	/* settings */
	const D = St.DEFAULTS(), acts = Object.keys(St.ACTION);
	ok('7. defaults: high quality, full resolution, 70° view, sound on, HUD at 100%, three messages for 8 s, flashing as Rudolf OS says', D.graphics.quality == 'high' && D.graphics.res == 100 && D.graphics.fov == 70 && D.audio.on && D.hud.size == 100 && D.hud.messages == 3 && D.hud.msgTime == 8 && D.a11y.flash == 'os');
	const bad = St.sanitise({graphics: {quality: 'extreme', res: 5, fov: 400, glow: 'yes'}, audio: {master: -3, effects: 250}, hud: {size: 900, messages: 50}, controls: {keys: {fire: ['KeyF', 42, '<script>'], bogus: ['KeyA']}, deadzone: 99}, lang: 'tlh', a11y: {palette: 'neon', flash: 'maybe'}}, acts, I.LANGS.map(l => l[0]));
	ok('8. anything out of range or unknown is clamped or dropped (a hand-edited save can\'t break it)', bad.graphics.quality == 'high' && bad.graphics.res == 50 && bad.graphics.fov == 100 && bad.graphics.glow === true && bad.audio.master == 0 && bad.audio.effects == 100 && bad.hud.size == 150 && bad.hud.messages == 8
		&& JSON.stringify(bad.controls.keys) == '{"fire":["KeyF","mouse:0"]}' && bad.controls.deadzone == 40 && bad.lang == 'os' && bad.a11y.palette == 'off' && bad.a11y.flash == 'os', bad);
	const old = St.sanitise({quality: 'low', sound: false});
	ok('9. older saves\' settings carry over (quality, sound)', old.graphics.quality == 'low' && old.audio.on === false);
	/* keys */
	const KEYS = {fire: ['Semicolon', 'pad:7'], gear: ['KeyL'], fa: ['KeyZ', 'pad:1'], missile: ['KeyK', 'pad:6']};
	const S = St.DEFAULTS();
	ok('10. the gear is on L, fire on ; and the left mouse button, fire secondary on \' and the right, by default (the game\'s own map)', /gear: \['KeyL'\]/.test(PLAY) && /fire: \['Semicolon', 'pad:7', 'mouse:0'\]/.test(PLAY) && /fire2: \['Quote', 'mouse:2'\]/.test(PLAY));
	/* 0.3.4: mouse buttons and the wheel as bindings */
	const mz = St.sanitise({controls: {mice: 1, keys: {fire2: ['mouse:1', 'wheel:up', 'mouse:x', 'wheel:sideways'], fire: ['KeyF']}}}, acts, ['en']);
	ok('10a. mouse buttons and the wheel can be bound and are kept (anything else like them dropped); a save from 0.3.4 on is not changed', JSON.stringify(mz.controls.keys) == '{"fire2":["mouse:1","wheel:up"],"fire":["KeyF"]}', mz.controls.keys);
	ok('10b. they read as Left click, Right click, Middle click, Wheel up and Wheel down; Fire secondary is on the Controls page (both schemes)', St.keyName('mouse:0') == '🖱 Left click' && St.keyName('mouse:2') == '🖱 Right click' && St.keyName('mouse:1') == '🖱 Middle click' && St.keyName('wheel:up') == '🖱 Wheel up' && St.keyName('wheel:down') == '🖱 Wheel down' && St.GROUPS.some(g => g[1].includes('fire2')) && St.SIMPLE.includes('fire2') && St.ACTION.fire2 == 'Fire secondary');
	const D2m = St.DEFAULTS(), S2m = JSON.parse(JSON.stringify(D2m)), defs = {fire: ['Semicolon', 'pad:7', 'mouse:0'], fire2: ['Quote', 'mouse:2'], strafeU: ['Space', 'pad:12']};
	const tookM = St.rebind(defs, S2m, 'strafeU', 1, 'mouse:2');
	ok('10c. binding a mouse button takes it from the action that had it', tookM.join() == 'fire2' && S2m.controls.keys.strafeU.includes('mouse:2') && !S2m.controls.keys.fire2.includes('mouse:2'), S2m.controls.keys);
	let took = St.rebind(KEYS, S, 'fire', 1, 'KeyL'), B = St.bindings(KEYS, S);
	ok('11. binding a key that\'s taken moves it, and says from which action', took.join() == 'gear' && B.fire.join() == 'Semicolon,KeyL,pad:7' && B.gear.length == 0);
	St.rebind(KEYS, S, 'missile', 2, 'pad:7'); B = St.bindings(KEYS, S);
	ok('12. gamepad buttons rebind the same way (one per action)', B.missile.join() == 'KeyK,pad:7' && !B.fire.includes('pad:7'));
	St.rebind(KEYS, S, 'fa', 0, null); B = St.bindings(KEYS, S);
	ok('13. a key can be unbound', B.fa.join() == 'pad:1');
	ok('14. the changes are only the player\'s: the defaults are untouched', KEYS.fire.join() == 'Semicolon,pad:7' && KEYS.gear.join() == 'KeyL');
	ok('15. keys read as people know them', ['KeyL', 'Semicolon', 'ArrowUp', 'ShiftLeft', 'Digit1', 'pad:7', 'pad:12', 'NumpadAdd'].map(St.keyName).join('|') == 'L|;|↑|L Shift|1|🎮 RT|🎮 D-pad ↑|Num +');
	/* through the save */
	const g = {power: 1, ship: 'wren', day: 200, t: 5, docked: false, s: {p: [0, 0, 0], v: [0, 0, 0], q: [1, 0, 0, 0], w: [0, 0, 0], fa: true}, throttle: 0, fit: {modules: [{id: 'power', hp: 1}]}, settings: Object.assign(S, {lang: 'ko'}), star: {id: 'abc', x: 1, y: 2, z: 3}, fuel: 1, player: Tr.newPlayer(F.majors()[0].id)};
	const round = Sv.unpack(JSON.parse(JSON.stringify(Sv.pack(g))), {});
	ok('16. the save keeps the settings: keys, language, everything', round && round.settings.lang == 'ko' && round.settings.controls.keys.fire.join() == 'Semicolon,KeyL' && round.settings.controls.keys.missile.join() == 'KeyK,pad:7');
	const keep = Sv.unpack({settingsOnly: true, settings: {lang: 'ja', hud: {size: 125}}}, {});
	ok('17. a new game keeps them (the save holds only the settings until the first real one)', keep && !keep.ship && keep.settings.lang == 'ja' && keep.settings.hud.size == 125);
	/* following Rudolf OS's language (shared by Rudolf OS 1.5.9's Settings › Date, time and language) */
	ok('18. a new pilot follows Rudolf OS\'s language; a chosen one, or "os", survives the save', D.lang == 'os' && St.sanitise({lang: 'os'}).lang == 'os' && St.sanitise({lang: 'de'}, null, I.LANGS.map(l => l[0])).lang == 'de' && St.sanitise({lang: 'xx'}).lang == 'os');
	ok('19. "os": Rudolf OS\'s shared language; not shared (or not one the game has), the browser\'s; a chosen one stays',
		I.resolve('os', 'ja', 'fr-FR') == 'ja' && I.resolve('os', null, 'fr-FR') == 'fr' && I.resolve('os', 'it', 'it-IT') == 'en' && I.resolve('de', 'ja', 'fr') == 'de' && I.resolve('xx', 'ja') == 'en');
	const KIT = fs.readFileSync(path.join(DIR, '../../../lib/gamekit/gamekit.js'), 'utf8');
	ok('20. the game kit keeps the shared language from the hello and the settings messages, null when it isn\'t sent', /takeLang\(r\)/.test(KIT) && /takeLang\(m\)/.test(KIT) && /RG\.lang = typeof m\.lang == 'string'/.test(KIT)
		&& /osLang: \(\) => RG\.lang/.test(PLAY) && /I18\.resolve\(S\.lang, RG\.lang, navigator\.language\)/.test(PLAY) && /RG\.on\('settings', \(\) => \{ if \(game\.settings\.lang == 'os'\)/.test(PLAY));
	/* control schemes and assists */
	const fresh = St.sanitise(undefined), prior = St.sanitise({controls: {keys: {}}, lang: 'en'});
	ok('21. a new pilot starts on Simple controls with every assist on; one from before the schemes keeps Full, the keys they know, with the assists off but the gear', fresh.controls.scheme == 'simple' && fresh.controls.autoLights && fresh.controls.landAssist && fresh.controls.autoRoute && prior.controls.scheme == 'full' && prior.controls.autoGear && !prior.controls.autoLights && !prior.controls.landAssist && !prior.controls.autoRoute);
	const S2 = St.sanitise(undefined); St.applyScheme(S2, 'full'); const f1 = Object.assign({}, S2.controls); St.applyScheme(S2, 'simple');
	ok('22. picking a scheme sets the assists to its defaults; each can be changed after', !f1.autoLights && !f1.autoRoute && S2.controls.autoLights && S2.controls.autoRoute && St.sanitise(Object.assign({}, S2, {controls: Object.assign({}, S2.controls, {autoRoute: false})})).controls.autoRoute === false);
	ok('23. Simple lists the core keys (with M for the mode and ~ for the radial menu); the rest live in the radial menu', ['mode', 'radial', 'fire', 'jump', 'dock'].every(a => St.SIMPLE.includes(a)) && ['fa', 'gear', 'hatch', 'lights', 'nightVision', 'systems', 'mouse', 'flare'].every(a => !St.SIMPLE.includes(a))
		&& /mode: \['KeyM'\]/.test(PLAY) && /radial: \['Backquote'\]/.test(PLAY) && /mouse: \[\]/.test(PLAY));
	const gfx = St.sanitise(undefined).graphics, gfx2 = St.sanitise({graphics: {aa: 'bogus', autoRes: 'x'}}).graphics;
	ok('24. antialiasing on Auto and automatic resolution on by default; nonsense falls back to them', gfx.aa == 'auto' && gfx.autoRes === true && gfx2.aa == 'auto' && gfx2.autoRes === true && St.sanitise({graphics: {aa: 'off', autoRes: false}}).graphics.aa == 'off');
	/* (0.7.5) mouse flight: left and right yaw by default, or roll if chosen; pitch inverted if chosen */
	const mc = St.sanitise({controls: {mouseRoll: true}}).controls, md = St.sanitise({controls: {mouseRoll: 'yes'}}).controls, PL = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8');
	ok('25. (0.7.5) mouse flight steers with yaw by default (roll if the pilot chooses it, saved; nonsense back to yaw), pitch inverted if chosen; in the settings, with its words in every language', D.controls.mouseRoll === false && mc.mouseRoll === true && md.mouseRoll === false && D.controls.invertMouse === false
		&& /if \(game\.settings\.controls\.mouseRoll\) roll -= dz\(mx\) \* k; else yaw \+= dz\(mx\) \* k; pitch \+= dz\(my\) \* k \* \(game\.settings\.controls\.invertMouse \? -1 : 1\)/.test(PL)
		&& ['Mouse left and right', 'Yaw', 'Roll'].every(x => I.EN.includes(x)));
	/* (0.9.112) chat */
	const c0 = St.sanitise(undefined).chat, c1 = St.sanitise({chat: {filter: false, blocked: ['Rook', 5, '', 'x'.repeat(61), 'Ada']}}).chat, c2 = St.sanitise({chat: {filter: 'no', blocked: 'all'}}).chat;
	ok('26. (0.9.112) chat: the filter is on at first; turned off, and the names blocked, are kept; nonsense is dropped', c0.filter === true && !c0.blocked.length && c1.filter === false && c1.blocked.join() == 'Rook,Ada' && c2.filter === true && !c2.blocked.length, [c0, c1, c2]);
	const KC = {chat: ['Slash'], chatChannel: ['Backslash'], fire: ['Semicolon'], gear: ['KeyL']}, S3 = St.DEFAULTS(); S3.controls.keys.fire = ['Slash'];
	ok('27. (0.9.112) chat\'s keys are / and \\, on the Controls page in both schemes; a key the player had given to something else before stays that action\'s alone', /chat: \['Slash'\], chatChannel: \['Backslash'\]/.test(PLAY) && ['chat', 'chatChannel'].every(a => St.SIMPLE.includes(a) && St.GROUPS.some(g => g[1].includes(a))) && !St.bindings(KC, S3).chat.length && St.bindings(KC, S3).fire.join() == 'Slash' && St.bindings(KC, S3).chatChannel.join() == 'Backslash' && St.bindings(KC, St.DEFAULTS()).chat.join() == 'Slash');
	/* (the owner, 2026-12-29; docs/plan-rifthelm-big-ships.md, Part 4) the two categories of controls, each with its own keys */
	{ const K2 = {strafeL: ['KeyQ'], bigApproach: ['KeyQ'], bigOrbit: ['KeyW'], pitchDown: ['KeyW'], map: ['Comma'], fire: ['Semicolon'], bigStop: ['KeyX'], stop: ['KeyX']}, S4 = St.DEFAULTS();
		const small = St.effective(K2, S4, false), big = St.effective(K2, S4, true);
		ok('28. the two categories are named as the owner named them, and a third holds what every ship has', St.CATEGORY.small == 'XS/S/M Ship Controls' && St.CATEGORY.big == 'L/XL/Capital Controls' && St.sideOf('pitchDown') == 'small' && St.sideOf('fire') == 'small' && St.sideOf('bigApproach') == 'big' && St.sideOf('map') == 'both' && St.sideOf('pause') == 'both' && St.BIG.every(a => St.ACTION[a]) && /orbits: \['F2'\], dock/.test(PLAY) && St.BIG.every(a => new RegExp(a + ': \\[').test(PLAY)));
		ok('29. only the keys of the ship in hand are live: a small ship\'s in a small ship, a big ship\'s in a big one, the shared ones in both', small.strafeL.join() == 'KeyQ' && !small.bigApproach.length && !small.bigStop.length && small.map.join() == 'Comma' && big.bigApproach.join() == 'KeyQ' && !big.strafeL.length && !big.fire.length && !big.pitchDown.length && big.map.join() == 'Comma');
		const t1 = St.rebind(K2, S4, 'bigOrbit', 0, 'KeyQ'), B1 = St.bindings(K2, S4);
		ok('30. a key given to a big ship\'s action is taken from another of the big ships\', never from a small ship\'s', t1.join() == 'bigApproach' && B1.bigOrbit.includes('KeyQ') && !B1.bigApproach.includes('KeyQ') && B1.strafeL.join() == 'KeyQ');
		const t2 = St.rebind(K2, S4, 'map', 0, 'KeyX'), B2 = St.bindings(K2, S4);
		ok('31. and one given to what every ship has is taken from both sides', t2.sort().join() == 'bigStop,stop' && B2.map.includes('KeyX') && !B2.stop.length && !B2.bigStop.length);
		const S5 = St.DEFAULTS(); S5.controls.keys.fire = ['KeyQ']; S5.controls.keys.map = ['KeyW']; const B3 = St.bindings(K2, S5);
		ok('32. a big ship\'s action, new to a player who has keys of their own, keeps its key against a small ship\'s use of it, and gives way to a shared one', B3.bigApproach.join() == 'KeyQ' && !B3.bigOrbit.length);
		const SRC = fs.readFileSync(path.join(DIR, 'settings.js'), 'utf8');
		ok('33. the Controls page reads as the source says: the three headings in their order, the big ships\' note', /\['small', GROUPS\.map/.test(SRC) && SRC.indexOf("['small', GROUPS") < SRC.indexOf("['big', BIG_GROUPS") && SRC.indexOf("['big', BIG_GROUPS") < SRC.indexOf("['both', GROUPS") && /class="st-cat" data-cat="/.test(SRC)); }
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
