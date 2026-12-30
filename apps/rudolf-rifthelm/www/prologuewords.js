/* ===== Rifthelm: the prologue's words (docs/plan-rifthelm-prologue.md, "Her lines") =====
   Every line by its id, English first (the other languages: the plan's Part 7). A line may have a wording of its own for a
   controller ('.pad') or a touch screen ('.touch'), where what does it there is a stick or a slider and no key. {name} the pilot's
   name; {n} and {of} how far; {keyFire} what fires on the device in hand (play.js proKey). tests/rifthelm_prologue_t.js.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const EN = {
	/* ---- the panel ---- */
	who: 'Voria Control', chapter: 'Chapter {n}: {name}', task: 'Task', again: 'Again', skip: 'Skip this lesson', leave: 'Leave', send: 'Tell her', nameless: 'pilot', nameLabel: 'Your name', nokey: 'a key of your choice (Settings, Controls)', of: '{n} of {of}', gate: 'Gate {n}', port: 'Starport', depot: 'Depot', space: 'Open space',
	'ch.hold': 'Hold position', 'ch.handling': 'Handling', 'ch.coming': 'Coming in', 'ch.starport': 'The starport', 'ch.between': 'Between stars', 'ch.ixarmos': 'Ixarmos',
	/* ---- the menu ---- */
	restart: 'Start this chapter again', leaveAll: 'Leave the prologue', left: 'You can leave at any time: it goes on from the start of the chapter you are in.', end: 'Back at Voria', end1: 'That is as far as the prologue goes in this version. The rest of the flying test comes in a later one, and goes on from here.', from1: 'Start it again',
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
	/* ---- 4. The starport ---- */
	'port.1': 'Welcome aboard. Everything a port does is on the bar at the bottom, one screen each. What it does for the ship is the row at the top.',
	'port.2': 'You\'re low on fuel, and that\'s deliberate. Top left: Refuel. The school pays, so don\'t be shy.',
	'refuel.task': 'Refuel.',
	'refuel.other': 'The Refuel button, top left. It says what you have, which isn\'t enough to go anywhere worth going.',
	job: 'Bulletin board. That\'s where the work is. There\'s one job on it with your name on, because I put it there. Take it.',
	'job.task': 'Accept the test run.',
	'job.other': 'Bulletin, on the bar at the bottom. One job, one button. Real boards make you choose.',
	load: 'The job wants you at our depot at Ixarmos, and an empty hold earns nothing. Market: a good that\'s cheap here and dear there. Machinery is a safe bet. Two tonnes.',
	'load.task': 'Buy 2 t of anything.',
	'load.other': 'Market, on the bar. Pick a good in the list, then Buy. Not everything in the list is for sale: where it says "wants", they\'d rather have it from you.',
	desk: 'Last, Contacts: the people behind the port. Insurance lives there, and the authorities, and now and then someone more interesting. See the licensing desk and sign for the ship.',
	'desk.task': 'Sign at the licensing desk.',
	'desk.other': 'Contacts, on the bar, then the licensing desk. It\'s the one with the queue. You are the queue.',
	'desk.done': 'Signed. If you scratch it now, it\'s your handwriting they\'ll show me.',
	launch: 'Shipyard, Outfitting, Cartographics, Status: have a look, they don\'t bite. When you\'re ready, Launch.',
	'launch.task': 'Launch.',
	'launch.other': 'No hurry. Status has your ship and your jobs on one page. Launch is the first button on the bar, and then once more to mean it.',
	/* ---- 5. Between stars ---- */
	clear: 'A port holds your drive down for ten kilometres. Fly out past that, and open the star map on the way: {keyMap}.',
	'clear.task': 'Fly 10 km out, and open the star map.',
	'clear.other': 'Straight out, throttle all the way up: the ring says which way. {keyMap} for the map; it can be read while you fly, there is nothing out here to hit.',
	route: 'Four million stars, and yes, that is all of them. Ixarmos is the ringed one. Pick it, then plot the route: {keyRoute}.',
	'route.pad': 'Four million stars, and yes, that is all of them. Ixarmos is the ringed one. The D-pad goes from star to star; when it\'s picked, {keyRoute} plots the route.',
	'route.touch': 'Four million stars, and yes, that is all of them. Ixarmos is the ringed one. Tap it, then tap Route at the top.',
	'route.task': 'Plot a route to Ixarmos.',
	'route.other': 'The star map ({keyMap}), the star with the ring round it, a click on it, then {keyRoute}. If you\'ve turned the map inside out, the You button brings you back.',
	'route.other.pad': 'The star map ({keyMap}), then the D-pad towards the star with the ring round it, then {keyRoute}. The left stick turns the map, the right stick brings it closer.',
	'route.other.touch': 'The star map ({keyMap}), a tap on the star with the ring round it, then Route. If you\'ve turned the map inside out, the You button brings you back.',
	jump: 'Close the map. {keyJump} to jump: the ship lines itself up with the star, charges, and goes. Closer to the Maw a drive can catch on the wrong star. Not today, I\'ve checked.',
	'jump.touch': 'Close the map. MENU, then Jump: the ship lines itself up with the star, charges, and goes. Closer to the Maw a drive can catch on the wrong star. Not today, I\'ve checked.',
	'jump.task': 'Jump to Ixarmos.',
	'jump.other': '{keyJump}, more than ten kilometres from the port, and then hands off the stick: touch it and the ship thinks you\'ve changed your mind.',
	'jump.other.touch': 'MENU, then Jump, more than ten kilometres from the port, and then hands off the stick: touch it and the ship thinks you\'ve changed your mind.',
	/* ---- 6. Ixarmos ---- */
	'scope.1': 'Still with me? Relays. I can hear you anywhere, I\'m afraid.',
	'scope.2': 'You\'ve come out in cruise, at its slowest. That\'s the one speed the telescope works at: {keyScope}.',
	'scope.2.pad': 'You\'ve come out in cruise, at its slowest. That\'s the one speed the telescope works at. Hold {keyView}, point at Telescope with the left stick, and let go.',
	'scope.2.touch': 'You\'ve come out in cruise, at its slowest. That\'s the one speed the telescope works at: MENU, then Telescope.',
	'scope.task': 'Open the telescope.',
	'scope.other': 'In cruise, throttle at nothing, then {keyScope}. If you\'ve dropped out, {keyCruise} starts cruise again.',
	'scope.other.pad': 'In cruise, throttle at nothing, then {keyView} held, and Telescope. If you\'ve dropped out, {keyCruise} starts cruise again.',
	'scope.other.touch': 'In cruise, throttle at nothing, then MENU, and Telescope. If you\'ve dropped out, {keyCruise} starts cruise again.',
	worlds: 'Two worlds here. Listen: the ping rises as you get warmer. Magnify until the inner circle sits on the world, then click to observe it.',
	'worlds.pad': 'Two worlds here. Listen: the ping rises as you get warmer. Magnify with the right stick until the inner circle sits on the world, then A observes it.',
	'worlds.touch': 'Two worlds here. Listen: the ping rises as you get warmer. Two fingers magnify; when the inner circle sits on the world, tap to observe it.',
	'worlds.task': '{n} of {of} worlds observed.',
	'worlds.other': 'Sweep slowly, and don\'t magnify until the ping is high. The edge of the view turns the telescope. The circle turns blue when a world is close, and gold when you have it.',
	'worlds.done': 'Both of them. You could sell that to a cartographer.',
	'depot.1': 'Now stow the telescope, point her at the depot and throttle up. Cruise slows by itself as you arrive; {keyCruise} starts and stops it.',
	'depot.2': 'It drops you out just short. Then it\'s {keyDock} for a pad, as you did with me. They\'re less charming.',
	'depot.task': 'Cruise to the depot, and dock.',
	'depot.other': 'The ring is the depot. Nose on it, throttle up, and let the drive do the slowing. Out of cruise, inside ten kilometres: {keyDock}.',
	sell: 'You\'re down. Sell what you brought: Market, pick it in the list, Sell all.',
	'sell.task': 'Sell your cargo.',
	'sell.other': 'Market, on the bar. What you hold has a number under "Held". Pick that row, then Sell all.',
	'sell.up': '{gain} SU up. That\'s a living, that is.',
	'sell.down': '{gain} SU down. Now you know what the price column is for.',
	'sell.none': 'Nothing aboard that they want. That happens to better pilots than you, and to me twice.',
	handin: 'Now the job. Bulletin board, and hand it in. Nobody is paid for arriving; they\'re paid for saying so.',
	'handin.task': 'Hand in the test run.',
	'handin.other': 'Bulletin, on the bar. Your job is on it, with a button that says Hand it in.',
	'handin.done': 'Paid, as agreed. The school is generous to a fault, and this is the fault.',
	home: 'Home, please. Same way you came: launch, ten kilometres, the map, and Voria is the ringed one.',
	'home.task': 'Jump back to Voria.',
	'home.other': 'Launch, and fly out until nothing holds the drive. {keyMap}: pick Voria, {keyRoute} for the route, close the map, {keyJump}.',
	'home.other.pad': 'Launch, and fly out until nothing holds the drive. {keyMap}: the D-pad to Voria, {keyRoute} for the route, {keyMap} again, and {keyJump}.',
	'home.other.touch': 'Launch, and fly out until nothing holds the drive. {keyMap}: tap Voria, tap Route, close the map, then MENU and Jump.',
	/* ---- the school's port: its board, its desk, and what stands where a power's would ---- */
	school: 'Core Security', holder: 'Core Security, who keep it as a flying school', keeps: 'A port of Core Security', 'holder.depot': 'Core Security, who keep it as a depot', trade: 'SU', market: 'Core Security\'s port deals in SU, the standard unit', origin: 'the form has a line for it, for later', jobs: 'Jobs in hand', rep: 'No power has heard of you yet. Give it time.',
	board: 'Bulletin board', boardSub: 'Core Security, {place}', 'run.tag': 'test run', 'run.text': 'Fly to the depot at Ixarmos and report there', 'run.line': '{pc} pc · for {name} · due in {days} days', 'run.need': 'Dock at the depot at Ixarmos, and hand it in on the bulletin board', accept: 'Accept', taken: 'Yours', hand: 'Hand it in', paid: 'Paid', boardNote: 'Nothing else is posted at a school. At the powers\' own ports this board has their war office\'s contracts, surveys, salvage and deliveries, new ones every day. A job you have taken is on the Status screen.',
	'desk.head': 'Licensing desk', 'desk.text': 'Pilot: {name}, learner. Ship: a Dodo, property of the school. To be brought back in the number of pieces it left in.', 'desk.sign': 'Sign for the ship', 'desk.signed': 'Signed for, day {day}.', contacts: 'Core Security\'s offices, and free traders',
	insurance: 'The Dodo is the school\'s, and so is its insurance: lose it, and you begin the lesson again. A ship of your own is insured here, by the week, with one of the powers.', claims: 'Core Security keeps the peace here. It holds no ground of its own and files no claims.', money: 'You have been lent {n} SU of the school\'s, and every power\'s port has its own coin besides. Where the powers hold a port, money is changed here.',
	/* ---- in between ---- */
	'later.launch': 'Not yet. There\'s a form, and you\'re halfway down it.',
	'later.yard': 'Look as long as you like, but that\'s the school\'s ship and the school\'s money. Not today.',
	'later.dock': 'Not yet. You may come in when I\'ve seen you fly.',
	'later.map': 'The map comes later. You\'d only want to go somewhere.',
	'later.cruise': 'No cruise on my doorstep, please. That comes later in the test.',
	'later.jump': 'You\'d like to leave already? The drive stays cold until I say so.',
	'later.astray': 'Not that one. The test goes to {goal}, and so does the insurance.',
	'later.away': 'You\'ve only just arrived. The form first, then home.',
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
