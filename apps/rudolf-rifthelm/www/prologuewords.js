/* ===== Rifthelm: the prologue's words (docs/plan-rifthelm-prologue.md, "Her lines") =====
   Every line by its id, English first (the other languages: the plan's Part 7). A line may have a wording of its own for a
   controller ('.pad') or a touch screen ('.touch'), where what does it there is a stick or a slider and no key. {name} the pilot's
   name; {n} and {of} how far; {keyFire} what fires on the device in hand (play.js proKey). tests/rifthelm_prologue_t.js.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const EN = {
	/* ---- the panel ---- */
	who: 'Voria Control', chapter: 'Chapter {n}: {name}', task: 'Task', again: 'Again', skip: 'Skip this lesson', leave: 'Leave', send: 'Tell her', nameless: 'pilot', nameLabel: 'Your name', nokey: 'a key of your choice (Settings, Controls)', of: '{n} of {of}', gate: 'Gate {n}', port: 'Starport',
	'ch.hold': 'Hold position', 'ch.handling': 'Handling', 'ch.coming': 'Coming in',
	/* ---- the menu ---- */
	restart: 'Start this chapter again', leaveAll: 'Leave the prologue', left: 'You can leave at any time: it goes on from the start of the chapter you are in.', end: 'Docked at Voria', end1: 'That is as far as the prologue goes in this version. The rest of the flying test comes in a later one, and goes on from here.', from1: 'Start it again',
	/* ---- 1. Hold position ---- */
	'hold.1': 'Dodo at two and a half kilometres, this is Voria Control. You\'re holding very nicely. That is because the engine is off.',
	'hold.2': 'I\'m Controller Marr. I\'ll be taking you through your flying test today. Core Security runs the test, I run Core Security\'s patience. Who am I speaking to?',
	'hold.task': 'Give your name.',
	'hold.other': 'A name, for the form. You can leave it empty; I have a word for that too.',
	'hold.named': '{name}. Good, that\'s going on the form.',
	'hold.nameless': 'No name. I\'ll put down "pilot". We can both live up to it.',
	/* ---- 2. Handling ---- */
	look: 'First, the view. Nose up and down: {keyPitchUp}, {keyPitchDown}. Turn: {keyYawLeft}, {keyYawRight}. Roll: {keyRollLeft}, {keyRollRight}. There\'s no up out here, so pick one you like.',
	'look.pad': 'First, the view. The left stick puts the nose up and down, and rolls you. The right stick, left and right, turns you. There\'s no up out here, so pick one you like.',
	'look.touch': 'First, the view. The stick puts the nose up and down, and rolls you. The YAW slider under it turns you. There\'s no up out here, so pick one you like.',
	'look.task': 'Turn the ship each way: nose up or down, left or right, and a roll.',
	'look.other': 'All three, please, and hold each a moment: {keyPitchUp} or {keyPitchDown}, {keyYawLeft} or {keyYawRight}, {keyRollLeft} or {keyRollRight}.',
	'look.other.pad': 'All three, please, and hold each a moment: the left stick up or down, the left stick to a side, the right stick to a side.',
	'look.other.touch': 'All three, please, and hold each a moment: the stick up or down, the stick to a side, and the YAW slider.',
	speed: 'Now throttle. {keyFaster} for more, {keySlower} for less, {keyStop} for none. Show me some, then show me none.',
	'speed.pad': 'Now throttle. The right stick, up for more, down for less. Show me some, then show me none.',
	'speed.touch': 'Now throttle. The THR slider: up for more, all the way down for none. Show me some, then show me none.',
	'speed.task': 'Speed up, then stop.',
	'speed.other': 'Hold {keyFaster} until you\'re moving properly, then {keyStop}. She stops by herself.',
	'speed.other.pad': 'Hold the right stick up until you\'re moving properly, then down until the throttle reads nothing. She stops by herself.',
	'speed.other.touch': 'Push the THR slider up until you\'re moving properly, then all the way down. She stops by herself.',
	slide: 'The small jets push you sideways without turning: {keyStrafeL}, {keyStrafeR}, {keyStrafeU}, {keyStrafeD}. You\'ll want them near anything you can\'t afford.',
	'slide.touch': 'The small jets push you up and down without turning: the VERT slider beside the throttle. You\'ll want them near anything you can\'t afford.',
	'slide.task': 'Slide, without turning.',
	'slide.other': 'Any of the four will do: {keyStrafeL}, {keyStrafeR}, {keyStrafeU} or {keyStrafeD}. Hold it a moment.',
	'slide.other.touch': 'The VERT slider, up or down. Hold it a moment.',
	assist: 'Flight assist is what makes you stop when you ask. {keyFa} turns it off. Try it, and notice how much you miss it.',
	'assist.task': 'Flight assist off, then on again.',
	'assist.other': '{keyFa} once for off, and {keyFa} again for on. In that order, if you\'d like to stop today.',
	gates: 'Four gates ahead. Through all of them, any speed. Nobody has failed this part. One person did apologise to a gate.',
	'gates.task': '{n} of {of} gates.',
	'gates.other': 'The next gate has a ring round it on your glass. If it isn\'t in front of you, the arrow says which way to turn.',
	/* ---- 3. Coming in ---- */
	ask: 'That\'s flying. Now the hard part, which is stopping indoors. {keyNavTarget} until your target is the port, then {keyDock} and ask me for a pad.',
	'ask.pad': 'That\'s flying. Now the hard part, which is stopping indoors. Your target is the port already. {keyDock}, a short press, and ask me for a pad.',
	'ask.touch': 'That\'s flying. Now the hard part, which is stopping indoors. Your target is the port already. Tap {keyDock}, and I\'ll find you a pad.',
	'ask.task': 'Ask for docking.',
	'ask.other': '{keyDock} is how you ask. Within ten kilometres of the port, or I have to pretend I can\'t hear you.',
	'ask.done': 'Voria Control, clearance granted. I do enjoy saying that. You have five minutes; keep right in the lane.',
	dock: 'Your Dodo has an Autopilot Computer. Leave the stick alone and it will bring you in. Touch the throttle and it\'s all yours.',
	'dock.task': 'Dock.',
	'dock.other': 'By hand: slowly, nose along the lane, under sixty metres a second, and turn with the port. Or {keyDock}, and the computer has it again.',
	'dock.revoked': 'That was your five minutes, and the pad has gone back on the shelf. {keyDock} and ask again. I have all day; the form doesn\'t.',
	/* ---- in between ---- */
	'later.dock': 'Not yet. You may come in when I\'ve seen you fly.',
	'later.map': 'The map comes later. You\'d only want to go somewhere.',
	'later.cruise': 'No cruise on my doorstep, please. That comes later in the test.',
	'later.jump': 'You\'d like to leave already? The drive stays cold until I say so.',
	lost: 'That was a wall, {name}. The form has a box for it, and I haven\'t ticked it. From the start of this part, please.'};
const LINES = {en: EN};
/* the table to read an id from: the language's own, or English */
const has = (id, lang) => (LINES[lang] && LINES[lang][id] != null ? LINES[lang] : EN)[id];
/* a line's text. o: {lang, by ('keys', 'pad' or 'touch'), key (an action's name on that device), fill} */
function text(id, o) {
	o = o || {}; const own = o.by && o.by != 'keys' ? has(id + '.' + o.by, o.lang) : null, q = own != null ? own : has(id, o.lang); if (q == null) return id;
	return q.replace(/\{key([A-Z]\w*)\}/g, (m, a) => o.key ? o.key(a[0].toLowerCase() + a.slice(1)) : m).replace(/\{(\w+)\}/g, (m, k) => o.fill && o.fill[k] != null ? String(o.fill[k]) : m);
}
const RiftPrologueWords = {EN, LINES, text};
if (typeof module != 'undefined' && module.exports) module.exports = RiftPrologueWords; else root.RiftPrologueWords = RiftPrologueWords;
})(typeof window != 'undefined' ? window : globalThis);
